import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import QRCode from "qrcode";
import { createAdminClient } from "@/lib/supabase/admin";
import { amigoDaCrianca } from "@/lib/amigomagico/amigos";
import { ALUNO_TESTE, EVENTO_FORMATURA, lerIdDeTeste, lerLinkDaSenha } from "@/lib/formatura-senhas";

/**
 * A imagem de UMA senha da Formatura do Grupo V (1080 × 1350), para o WhatsApp. Arte aprovada pelo Pedro em 18/12/2026
 * (OneDrive: formaturainfantil2026/senhas/senha.html): linho azul, cartão marfim com filete dourado (o fundo vem pronto em
 * public/formatura-senha/fundo.jpg), Pinyon Script, Bodoni Moda e Cormorant. O QR leva só o token, como as outras senhas.
 * Só abre com o link assinado (lib/formatura-senhas).
 */

const W = 1080;
const H = 1350;
const AZUL = "#1B2A5C";
const AZUL_T = "#22336E";
const SEPIA = "#7A6440";
const OURO = "#C9A04A";

async function fonte(origem: string, arquivo: string) {
  const r = await fetch(new URL(`/fonts/${arquivo}`, origem));
  return r.arrayBuffer();
}

/** "Benicio Luan ... De Araújo" → "... de Araújo" */
const nomeLimpo = (n: string) => n.trim().replace(/\s+/g, " ").replace(/ (De|Da|Do|Dos|Das|E) /g, (m) => m.toLowerCase());

export async function GET(req: NextRequest) {
  const { searchParams, origin } = req.nextUrl;
  const id = lerLinkDaSenha(searchParams.get("p"), searchParams.get("s"));
  if (!id) return new Response("Link inválido ou vencido.", { status: 404 });
  const db = createAdminClient();
  const teste = lerIdDeTeste(id);
  const { data: t } = teste
    ? { data: { token: `AMZ-FORMATUR-TESTE-${teste.ordem}`, ordem: teste.ordem, aluno_nome: ALUNO_TESTE, inscricao_id: id, evento_id: EVENTO_FORMATURA, status: "ativo" } }
    : await db.from("tickets").select("token, ordem, aluno_nome, inscricao_id, evento_id, status").eq("id", id).maybeSingle();
  if (!t || t.evento_id !== EVENTO_FORMATURA || t.status === "cancelado") return new Response("Senha não encontrada.", { status: 404 });
  const { count } = teste ? { count: teste.total } : await db.from("tickets").select("id", { count: "exact", head: true }).eq("inscricao_id", t.inscricao_id).neq("status", "cancelado");
  const total = count ?? 1;
  const nome = nomeLimpo(String(t.aluno_nome ?? ""));
  const formanda = amigoDaCrianca(nome)?.artigo === "a";
  // Pinyon Script no Satori: uns 0,42 da altura por letra; o nome inteiro numa linha de até 760 px
  const tamNome = Math.max(46, Math.min(78, Math.floor(760 / (Math.max(nome.length, 1) * 0.42))));

  const qr = await QRCode.toString(String(t.token), { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: AZUL, light: "#FFFFFF" } });
  const qrUri = `data:image/svg+xml;base64,${Buffer.from(qr).toString("base64")}`;

  const [pinyon, bodoni4, bodoni5, sc5, sc6, garamond] = await Promise.all([
    fonte(origin, "PinyonScript-400.ttf"),
    fonte(origin, "BodoniModa-400.ttf"),
    fonte(origin, "BodoniModa-500.ttf"),
    fonte(origin, "CormorantSC-500.ttf"),
    fonte(origin, "CormorantSC-600.ttf"),
    fonte(origin, "CormorantGaramond-500-italic.ttf"),
  ]);
  const linha = (w: number) => <div style={{ display: "flex", width: w, height: 2, background: `linear-gradient(90deg, rgba(201,160,74,0), ${OURO}, rgba(201,160,74,0))` }} />;
  const rot = (txt: string) => <div style={{ display: "flex", fontFamily: "SC", fontWeight: 600, fontSize: 19, letterSpacing: 5, color: "#8A6E3E" }}>{txt}</div>;

  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", position: "relative", fontFamily: "Bodoni", color: AZUL }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={new URL("/formatura-senha/fundo.jpg", origin).toString()} width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }} alt="" />
        <div style={{ position: "absolute", left: 130, right: 130, top: 124, bottom: 118, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
          <div style={{ display: "flex", fontFamily: "SC", fontWeight: 500, fontSize: 25, letterSpacing: 7, color: SEPIA }}>Meu Mundo da Imaginação</div>
          <div style={{ display: "flex", marginTop: 6, fontFamily: "Pinyon", fontSize: 86, lineHeight: 1.05, color: AZUL }}>Formatura do Grupo V</div>
          <div style={{ display: "flex", margin: "18px 0 14px" }}>{linha(190)}</div>
          <div style={{ display: "flex", fontFamily: "SC", fontWeight: 500, fontSize: 21, letterSpacing: 4, color: SEPIA }}>{formanda ? "Formanda" : "Formando"}</div>
          <div style={{ display: "flex", fontFamily: "Pinyon", fontSize: tamNome, lineHeight: 1.05, color: AZUL, height: 84, alignItems: "center", whiteSpace: "nowrap" }}>{nome}</div>
          <div style={{ display: "flex", marginTop: 18, padding: 8, border: "1.5px solid rgba(201,160,74,.75)" }}>
            <div style={{ display: "flex", padding: 14, background: "#FFFFFF", border: `3px solid ${OURO}` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrUri} width={390} height={390} alt="" />
            </div>
          </div>
          <div style={{ display: "flex", marginTop: 22, fontFamily: "SC", fontWeight: 500, fontSize: 30, letterSpacing: 5, color: AZUL }}>
            {total > 1 ? `Senha ${t.ordem} de ${total}` : "Senha única"}
          </div>
          <div style={{ display: "flex", marginTop: 4, fontFamily: "Garamond", fontStyle: "italic", fontSize: 27, color: AZUL_T }}>
            Apresente este QR Code na entrada. Vale para uma pessoa.
          </div>
          <div style={{ display: "flex", flexDirection: "column", width: "100%", marginTop: "auto", paddingTop: 20, borderTop: "2px solid rgba(201,160,74,.7)" }}>
            <div style={{ display: "flex", width: "100%" }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "50%" }}>
                {rot("Data")}
                <div style={{ display: "flex", marginTop: 4, fontWeight: 500, fontSize: 34 }}>20 de dezembro</div>
                <div style={{ display: "flex", fontFamily: "Garamond", fontStyle: "italic", fontSize: 24, color: AZUL_T }}>domingo</div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "50%" }}>
                {rot("Horário")}
                <div style={{ display: "flex", marginTop: 4, fontWeight: 500, fontSize: 34 }}>17h</div>
                <div style={{ display: "flex", fontFamily: "Garamond", fontStyle: "italic", fontSize: 24, color: AZUL_T }}>abertura do salão</div>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 14 }}>
              {rot("Local")}
              <div style={{ display: "flex", marginTop: 4, fontWeight: 500, fontSize: 34 }}>La Mouette Recepções</div>
              <div style={{ display: "flex", fontFamily: "Garamond", fontStyle: "italic", fontSize: 24, color: AZUL_T }}>R. Jaguarari, 2630, Candelária, Natal</div>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: W,
      height: H,
      fonts: [
        { name: "Pinyon", data: pinyon, weight: 400, style: "normal" },
        { name: "Bodoni", data: bodoni4, weight: 400, style: "normal" },
        { name: "Bodoni", data: bodoni5, weight: 500, style: "normal" },
        { name: "SC", data: sc5, weight: 500, style: "normal" },
        { name: "SC", data: sc6, weight: 600, style: "normal" },
        { name: "Garamond", data: garamond, weight: 500, style: "italic" },
      ],
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}
