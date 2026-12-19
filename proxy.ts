import { NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { voltaSegura } from "@/lib/volta-login";
import { marcaValida, ehUso, marcarUso, encerrar } from "@/lib/supabase/sessao-painel";

/**
 * Proxy (Next.js 16) — sucessor do middleware.
 *
 * Responsabilidades:
 *  1. Roteamento por subdomínio (admin.* → /admin/*)
 *  2. Auth gate em /admin/* (redireciona não autenticados pra /admin/login)
 *  3. Bloqueia /admin/* no domínio principal em produção
 */
export async function proxy(request: NextRequest) {
  const host = (request.headers.get("host") || "").toLowerCase();
  const pathname = request.nextUrl.pathname;
  const isDev = process.env.NODE_ENV !== "production";

  const isAdminSubdomain = host.startsWith("admin.");
  const isAdminPath = pathname.startsWith("/admin");

  // Subdomínio da pesquisa (pesquisa.escolaamadeus.com) → enquete pública.
  // Sem auth: a enquete é aberta. Mapeia a raiz e subcaminhos para /enquete.
  if (host.startsWith("pesquisa.")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname === "/" ? "/enquete" : `/enquete${pathname}`;
    return NextResponse.rewrite(url);
  }

  // Subdomínio do fardamento (fardamento.escolaamadeus.com) → /fardamento.
  if (host.startsWith("fardamento.")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname === "/" ? "/fardamento" : `/fardamento${pathname}`;
    return NextResponse.rewrite(url);
  }

  // Painel novo da escola (admin.escolaamadeus.com, Pedro 24/10/2026): mora em /painel/*, com login.
  // As páginas antigas (/admin/*) também abrem neste endereço, com a mesma sessão (seguem o bloco do admin).
  const isPainelHost = host === "admin.escolaamadeus.com";
  const isPainelPath = pathname === "/painel" || pathname.startsWith("/painel/");
  // No endereço novo, a "Visão geral" (e o logo) das telas antigas leva para o "Hoje" do painel novo.
  if (isPainelHost && (pathname === "/admin" || pathname === "/admin/dashboard" || pathname === "/dashboard")) {
    return NextResponse.redirect(new URL("/painel", request.url));
  }
  if ((isPainelHost && !isAdminPath) || (isDev && isPainelPath)) {
    const interno = isPainelPath ? pathname : `/painel${pathname === "/" ? "" : pathname}`;
    const { response, user } = await updateSession(request);
    const naLogin = interno === "/painel/login";
    const loginDoPainel = comVolta(new URL("/painel/login", request.url), request, interno);
    // (28/10) navegador fechado ou 2 h sem uso: sai do login e volta para a tela de entrada (lib/supabase/sessao-painel.ts)
    if (user && !marcaValida(request)) return encerrar(request, naLogin ? response : withCookies(NextResponse.redirect(loginDoPainel), response));
    const fim = (r: NextResponse) => { if (user && ehUso(request)) marcarUso(r); return r; };
    if (!user && !naLogin) return withCookies(NextResponse.redirect(loginDoPainel), response);
    if (user && naLogin) return fim(withCookies(NextResponse.redirect(new URL(voltaSegura(request.nextUrl.searchParams.get("volta")) ?? "/painel", request.url)), response));
    if (interno === pathname) return fim(response);
    const url = request.nextUrl.clone();
    url.pathname = interno;
    return fim(withCookies(NextResponse.rewrite(url), response));
  }
  // /painel só existe no endereço novo (e em desenvolvimento).
  if (isPainelPath && !isDev) return new NextResponse("Página não encontrada", { status: 404 });

  // Domínio principal (escolaamadeus.com / www) → Portal da Família na raiz.
  // O resto dos caminhos (eventos, folder…) funciona igual em qualquer domínio.
  if ((host === "escolaamadeus.com" || host === "www.escolaamadeus.com") && pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = "/familia";
    return NextResponse.rewrite(url);
  }

  // Em produção, /admin/* só via subdomínio
  if (!isAdminSubdomain && isAdminPath && !isDev) {
    return new NextResponse("Página não encontrada", { status: 404 });
  }

  // Não é área admin? Passa direto.
  if (!isAdminSubdomain && !isAdminPath) {
    return NextResponse.next();
  }

  // === Daqui pra baixo é área admin ===

  // Caminho "interno" (/admin/*) que esse request realmente atinge
  const internalPath = isAdminSubdomain && !isAdminPath
    ? `/admin${pathname === "/" ? "" : pathname}`
    : pathname;

  // Atualiza/valida sessão Supabase (lê e escreve cookies)
  const { response, user } = await updateSession(request);

  const isLoginPage = internalPath === "/admin/login";
  const loginDoAdmin = comVolta(new URL(isAdminSubdomain ? "/login" : "/admin/login", request.url), request, internalPath);

  // (28/10) a mesma regra do painel: navegador fechado ou 2 h sem uso, sai e volta para o login
  if (user && !marcaValida(request)) return encerrar(request, isLoginPage ? response : withCookies(NextResponse.redirect(loginDoAdmin), response));
  if (user && ehUso(request)) marcarUso(response);

  // Não autenticado → manda pro login (a não ser que já esteja lá)
  if (!user && !isLoginPage) {
    return withCookies(
      NextResponse.redirect(loginDoAdmin),
      response,
    );
  }

  // Autenticado tentando ver login → manda pro dashboard
  if (user && isLoginPage) {
    const dashUrl = voltaSegura(request.nextUrl.searchParams.get("volta")) ?? (isAdminSubdomain ? "/dashboard" : "/admin/dashboard");
    return withCookies(
      NextResponse.redirect(new URL(dashUrl, request.url)),
      response,
    );
  }

  // Rewrites por subdomínio (admin.x.com/dashboard → /admin/dashboard internamente)
  if (isAdminSubdomain && !isAdminPath) {
    const url = request.nextUrl.clone();
    url.pathname = pathname === "/" ? "/admin" : `/admin${pathname}`;
    return withCookies(NextResponse.rewrite(url), response);
  }

  return response;
}

/** Guarda no endereço do login a página que a pessoa queria abrir (?volta=), para o login devolver ela para lá. */
function comVolta(login: URL, request: NextRequest, interno: string) {
  if (request.method !== "GET") return login;
  const busca = new URLSearchParams(request.nextUrl.searchParams);
  busca.delete("_rsc");
  const volta = voltaSegura(busca.size ? `${interno}?${busca}` : interno);
  if (volta) login.searchParams.set("volta", volta);
  return login;
}

/**
 * Copia cookies setadas pelo Supabase para uma nova response (redirect/rewrite).
 * Sem isso a sessão se perde entre o updateSession e o redirect.
 */
function withCookies(target: NextResponse, source: NextResponse) {
  for (const cookie of source.cookies.getAll()) {
    target.cookies.set(cookie);
  }
  return target;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\..*).*)",
  ],
};
