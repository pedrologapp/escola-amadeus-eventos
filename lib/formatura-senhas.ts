import "server-only";

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { listarAlunos } from "@/lib/formatura-diario";
import { amigoDaCrianca } from "@/lib/amigomagico/amigos";

/**
 * Senhas da Formatura do Grupo V 2026 (Pedro, 18/12/2026): não há venda. As famílias já compraram as senhas com a escola;
 * a escola diz quantas cada formando tem em /admin/formatura-senhas e o sistema gera um QR Code por senha (tabela tickets,
 * a mesma que a portaria lê) e manda pelo WhatsApp da escola uma imagem por senha, no estilo do convite aprovado
 * (OneDrive: Comunicação/Eventos/formaturainfantil2026/senhas). Não passa pelo n8n dos pagamentos.
 */

export const EVENTO_FORMATURA = "8fb713f8-41a0-47d4-8418-26c4cb5cfbaa"; // "Formatura Grupo V 2026"
export const TIPO_SENHA = "e7be5da5-6ebc-4691-9c13-21caaef01c9a"; // "Senha da formatura", R$ 0
const WEBHOOK = "https://n8n.escolaamadeus.com/webhook/whatsapp-responder";
const VALIDADE_MS = 30 * 24 * 60 * 60 * 1000;
export const origemDoSite = () => process.env.NEXT_PUBLIC_SITE_URL ?? "https://eventos.escolaamadeus.com";

export interface Formando { id: string; nome: string; turma: string; formanda: boolean }

/** Os formandos (a mesma lista do Diário) com "Formando"/"Formanda" pelo artigo da lista dos amigos mágicos. */
export async function formandos(): Promise<Formando[]> {
  const lista = await listarAlunos(undefined, "formandos");
  return lista.map((a) => ({ id: a.id, nome: a.nome, turma: a.turma, formanda: amigoDaCrianca(a.nome)?.artigo === "a" }));
}

function segredo() {
  const s = process.env.WEBHOOK_CONFIRM_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!s) throw new Error("Sem segredo para assinar o link da senha.");
  return s;
}
const assinar = (p: string) => createHmac("sha256", segredo()).update(`senha-formatura:${p}`).digest("base64url");

/** Link assinado da imagem de uma senha (vence em 30 dias: o tempo de o WhatsApp baixar e de reenviar se preciso). */
export function linkDaSenha(origem: string, ticketId: string): string {
  const p = Buffer.from(JSON.stringify({ id: ticketId, e: Date.now() + VALIDADE_MS })).toString("base64url");
  return `${origem}/api/formatura/senha?p=${p}&s=${assinar(p)}`;
}

export function lerLinkDaSenha(p: string | null, s: string | null): string | null {
  if (!p || !s) return null;
  const esperado = Buffer.from(assinar(p));
  const recebido = Buffer.from(s);
  if (esperado.length !== recebido.length || !timingSafeEqual(esperado, recebido)) return null;
  try {
    const d = JSON.parse(Buffer.from(p, "base64url").toString()) as { id: string; e: number };
    return d.e > Date.now() && /^[0-9a-f-]{36}$/i.test(d.id) ? d.id : null;
  } catch {
    return null;
  }
}

/** Código do QR no formato das outras senhas ("AMZ-..."): a portaria lê o token inteiro. */
export function novoToken(): string {
  const parte = (n: number) => randomBytes(n).toString("base64").replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, n);
  return `AMZ-FORMATUR-${parte(8).padEnd(8, "X")}-${parte(6).padEnd(6, "X")}`;
}

const numeroWhats = (tel: string) => {
  const d = tel.replace(/\D/g, "");
  return d.length === 10 || d.length === 11 ? `55${d}` : d;
};

/**
 * Manda as senhas de uma inscrição: a primeira imagem leva o texto, as outras só "Senha 2 de 3".
 * Marca qrcode_enviado_em (ou qrcode_erro) na inscrição e registra cada envio em whatsapp_respostas.
 */
export async function enviarSenhas(inscricaoId: string, enviadoPor: string | null): Promise<{ ok: true } | { ok: false; erro: string }> {
  const chave = process.env.WEBHOOK_CONFIRM_SECRET;
  if (!chave) return { ok: false, erro: "WEBHOOK_CONFIRM_SECRET não configurada no servidor." };
  const db = createAdminClient();
  const { data: ins } = await db.from("inscricoes").select("id, responsavel_nome, telefone, evento_id").eq("id", inscricaoId).maybeSingle();
  if (!ins || ins.evento_id !== EVENTO_FORMATURA) return { ok: false, erro: "Registro não encontrado." };
  const { data: tks } = await db.from("tickets").select("id, ordem, aluno_nome").eq("inscricao_id", inscricaoId).neq("status", "cancelado").order("ordem");
  const tickets = tks ?? [];
  if (!tickets.length) return { ok: false, erro: "Esse registro não tem senhas." };
  const numero = numeroWhats(String(ins.telefone ?? ""));
  if (numero.length < 12) return { ok: false, erro: "Número de WhatsApp inválido." };

  const primeiro = String(ins.responsavel_nome ?? "").trim().split(/\s+/)[0] ?? "";
  const crianca = String(tickets[0].aluno_nome ?? "");
  const n = tickets.length;
  const abertura =
    `Olá${primeiro ? `, ${primeiro}` : ""}! Aqui é o Centro Educacional Amadeus.\n\n` +
    `Seguem as senhas da *Formatura do Grupo V* de *${crianca}*: ${n === 1 ? "1 senha" : `${n} senhas, uma imagem para cada pessoa`}. ` +
    `Na entrada, é só apresentar o QR Code.\n\n` +
    `*Domingo, 20 de dezembro, às 17h*\nLa Mouette Recepções, R. Jaguarari, 2630, Candelária, Natal`;

  const origem = origemDoSite();
  let falha = "";
  for (const [i, t] of tickets.entries()) {
    const texto = i === 0 ? abertura : n > 1 ? `Senha ${t.ordem} de ${n}` : "";
    let ok = false;
    let detalhe = "";
    try {
      const r = await fetch(WEBHOOK, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-amadeus-chave": chave },
        body: JSON.stringify({
          chatId: "", telefone: numero, texto, tipo: "imagem",
          arquivo: { url: linkDaSenha(origem, t.id), nome: `senha-${t.ordem}-formatura.png`, tipo: "image/png" },
        }),
        signal: AbortSignal.timeout(60_000),
      });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; detalhe?: string; status?: string };
      ok = r.ok && !!j.ok;
      detalhe = j.status === "sem_whatsapp" ? "esse número não tem WhatsApp" : j.detalhe || (r.ok ? "" : `HTTP ${r.status}`);
    } catch (e) {
      detalhe = (e as Error).message;
    }
    await db.from("whatsapp_respostas").insert({
      chat_id: `${numero}@c.us`, texto, arquivo_nome: `senha-${t.ordem}-formatura.png`, status: ok ? "enviado" : "erro", detalhe: detalhe || null, enviado_por: enviadoPor,
    });
    if (!ok) { falha = detalhe || "erro no envio"; break; }
  }
  if (falha) {
    await db.from("inscricoes").update({ qrcode_erro: falha.slice(0, 300) }).eq("id", inscricaoId);
    return { ok: false, erro: `Não foi enviado (${falha.slice(0, 120)}).` };
  }
  await db.from("inscricoes").update({ qrcode_enviado_em: new Date().toISOString(), qrcode_erro: null }).eq("id", inscricaoId);
  return { ok: true };
}
