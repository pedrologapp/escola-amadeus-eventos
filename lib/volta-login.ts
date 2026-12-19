/**
 * A página que a pessoa queria abrir quando o login apareceu (Pedro, 19/12/2026: "quando coloco a senha, vai para a página
 * inicial, não para a página que você mandou"). O proxy põe o caminho em ?volta= e o login devolve a pessoa para lá.
 * Só aceita páginas internas do admin e do painel, nunca outro site nem o próprio login.
 */
export function voltaSegura(v: unknown): string | null {
  if (typeof v !== "string" || v.length > 500) return null;
  if (!/^\/(admin|painel)(?=[/?]|$)/.test(v) || /[\\\s]/.test(v)) return null;
  const u = new URL(v, "https://interno.invalid");
  if (u.host !== "interno.invalid" || !/^\/(admin|painel)(\/|$)/.test(u.pathname)) return null;
  if (/^\/(admin|painel)\/login(\/|$)/.test(u.pathname)) return null;
  return u.pathname + u.search;
}
