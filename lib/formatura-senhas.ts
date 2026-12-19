import "server-only";

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { nomeBonito } from "@/lib/fotos-infancia";
import { responsaveisDoAluno } from "@/lib/rematricula-2027-dados";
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

/** Senhas de exemplo do envio de teste: não existem em tickets, então a portaria não aceita. O id leva "senha i de n". */
export const ALUNO_TESTE = "Aluno Teste";
const PREFIXO_TESTE = "00000000-0000-4000-8000-00000000";
const idDeTeste = (i: number, n: number) => PREFIXO_TESTE + String(i).padStart(2, "0") + String(n).padStart(2, "0");
export const lerIdDeTeste = (id: string) => (id.startsWith(PREFIXO_TESTE) ? { ordem: Number(id.slice(-4, -2)), total: Number(id.slice(-2)) } : null);

const mensagem = (responsavel: string, crianca: string, n: number) => {
  const primeiro = responsavel.trim().split(/\s+/)[0] ?? "";
  return (
    `Olá${primeiro ? `, ${primeiro}` : ""}! Aqui é o Centro Educacional Amadeus.\n\n` +
    `${n === 1 ? "Segue a senha" : "Seguem as senhas"} da *Formatura do Grupo V* de *${crianca}*: ${n === 1 ? "1 senha" : `${n} senhas, uma imagem para cada pessoa`}. ` +
    `Na entrada, é só apresentar o QR Code.\n\n` +
    `*Domingo, 20 de dezembro, às 17h*\nLa Mouette Recepções, R. Jaguarari, 2630, Candelária, Natal`
  );
};

/** Uma imagem pelo WhatsApp da escola, registrada em whatsapp_respostas. Devolve "" se foi, ou o motivo da falha. */
async function enviarImagem(numero: string, texto: string, arquivo: { url: string; nome: string; tipo: string }, enviadoPor: string | null): Promise<string> {
  const chave = process.env.WEBHOOK_CONFIRM_SECRET;
  if (!chave) return "WEBHOOK_CONFIRM_SECRET não configurada no servidor";
  let falha = "";
  try {
    const r = await fetch(WEBHOOK, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-amadeus-chave": chave },
      body: JSON.stringify({ chatId: "", telefone: numero, texto, tipo: "imagem", arquivo }),
      signal: AbortSignal.timeout(60_000),
    });
    const j = (await r.json().catch(() => ({}))) as { ok?: boolean; detalhe?: string; status?: string };
    if (!(r.ok && j.ok)) falha = j.status === "sem_whatsapp" ? "esse número não tem WhatsApp" : j.detalhe || (r.ok ? "erro no envio" : `HTTP ${r.status}`);
  } catch (e) {
    falha = (e as Error).message;
  }
  await createAdminClient().from("whatsapp_respostas").insert({
    chat_id: `${numero}@c.us`, texto, arquivo_nome: arquivo.nome, status: falha ? "erro" : "enviado", detalhe: falha || null, enviado_por: enviadoPor,
  });
  return falha;
}

/**
 * (Pedro, 19/12: "a primeira senha está ficando junto com o texto; poderiam vir as senhas separadas") primeiro a imagem de
 * abertura "Formatura Grupo V 2026" com o texto, depois cada senha sozinha, "Senha 1 de 4"... Devolve "" ou onde parou.
 */
async function enviarSequencia(telefone: string, texto: string, tickets: { id: string; ordem: number }[], enviadoPor: string | null): Promise<string> {
  const numero = numeroWhats(telefone);
  const capa = { url: `${origemDoSite()}/formatura-senha/capa.jpg`, nome: "formatura-grupo-v-2026.jpg", tipo: "image/jpeg" };
  const falhaCapa = await enviarImagem(numero, texto, capa, enviadoPor);
  if (falhaCapa) return falhaCapa;
  for (const t of tickets) {
    const arquivo = { url: linkDaSenha(origemDoSite(), t.id), nome: `senha-${t.ordem}-formatura.png`, tipo: "image/png" };
    const falha = await enviarImagem(numero, `Senha ${t.ordem} de ${tickets.length}`, arquivo, enviadoPor);
    if (falha) return `parou na senha ${t.ordem} de ${tickets.length}: ${falha}`;
  }
  return "";
}

/** (Pedro, 19/12) senhas de exemplo do "Aluno Teste" para o telefone de teste, iguais às de verdade; não geram tickets. */
export async function enviarSenhasTeste(telefone: string, n: number, enviadoPor: string | null): Promise<{ ok: true } | { ok: false; erro: string }> {
  const tickets = Array.from({ length: n }, (_, i) => ({ id: idDeTeste(i + 1, n), ordem: i + 1 }));
  const falha = await enviarSequencia(telefone, mensagem("", ALUNO_TESTE, n), tickets, enviadoPor);
  return falha ? { ok: false, erro: `Não foi enviado (${falha.slice(0, 160)}).` } : { ok: true };
}

/**
 * Manda a abertura e as senhas de uma inscrição.
 * Marca qrcode_enviado_em (ou qrcode_erro) na inscrição.
 */
export async function enviarSenhas(inscricaoId: string, enviadoPor: string | null): Promise<{ ok: true } | { ok: false; erro: string }> {
  const db = createAdminClient();
  const { data: ins } = await db.from("inscricoes").select("id, responsavel_nome, telefone, evento_id").eq("id", inscricaoId).maybeSingle();
  if (!ins || ins.evento_id !== EVENTO_FORMATURA) return { ok: false, erro: "Registro não encontrado." };
  const { data } = await db.from("tickets").select("id, ordem, aluno_nome").eq("inscricao_id", inscricaoId).neq("status", "cancelado").order("ordem");
  const tickets = data ?? [];
  if (!tickets.length) return { ok: false, erro: "Esse registro não tem senhas." };
  const numero = numeroWhats(String(ins.telefone ?? ""));
  if (numero.length < 12) return { ok: false, erro: "Número de WhatsApp inválido." };

  const texto = mensagem(String(ins.responsavel_nome ?? ""), String(tickets[0].aluno_nome ?? ""), tickets.length);
  const falha = await enviarSequencia(String(ins.telefone), texto, tickets, enviadoPor);
  if (falha) {
    await db.from("inscricoes").update({ qrcode_erro: falha.slice(0, 300) }).eq("id", inscricaoId);
    return { ok: false, erro: `Não foi enviado (${falha.slice(0, 160)}).` };
  }
  await db.from("inscricoes").update({ qrcode_enviado_em: new Date().toISOString(), qrcode_erro: null }).eq("id", inscricaoId);
  return { ok: true };
}

export interface Contato { nome: string; telefone: string }

/** Responsáveis com celular de cada formando, do Activesoft (pelo id do aluno lá). Sem resposta, a lista vem vazia e a tela aceita digitar. */
export async function contatosDosFormandos(ids: string[]): Promise<Map<string, Contato[]>> {
  const { data } = await createAdminClient().from("alunos").select("id, erp_aluno_id").in("id", ids);
  const pares = await Promise.all((data ?? []).map(async (a) => {
    const erp = Number(a.erp_aluno_id);
    const r = erp ? await responsaveisDoAluno(erp).catch(() => []) : [];
    return [String(a.id), r.map((x) => ({ nome: nomeBonito(x.nome), telefone: x.telefone }))] as const;
  }));
  return new Map(pares);
}
