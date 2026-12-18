import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { EVENTO_FORMATURA, formandos, linkDaSenha, origemDoSite, type Formando } from "@/lib/formatura-senhas";
import { PainelSenhas, type Registro } from "./painel";

/**
 * Senhas da Formatura do Grupo V 2026 (Pedro, 18/12/2026): a escola escolhe o formando, diz quantas senhas a família tem e
 * envia. O sistema gera um QR Code por senha (a portaria lê no evento "Formatura Grupo V 2026") e manda as imagens no
 * WhatsApp do responsável. Sem venda: as famílias já compraram com a escola.
 */
export const metadata = { title: "Senhas da formatura do Grupo V · Admin Amadeus" };
export const dynamic = "force-dynamic";

export default async function SenhasFormatura() {
  let lista: Formando[] = [];
  let erro: string | null = null;
  try {
    lista = await formandos();
  } catch (e) {
    erro = `Não consegui ler os formandos (${(e as Error).message}).`;
  }
  const db = createAdminClient();
  const { data: ins } = await db
    .from("inscricoes")
    .select("id, aluno_id, responsavel_nome, telefone, created_at, qrcode_enviado_em, qrcode_erro, registrado_por")
    .eq("evento_id", EVENTO_FORMATURA)
    .order("created_at", { ascending: false });
  const ids = (ins ?? []).map((i) => i.id);
  const { data: tks } = ids.length
    ? await db.from("tickets").select("id, inscricao_id, ordem, status").in("inscricao_id", ids).neq("status", "cancelado").order("ordem")
    : { data: [] };
  const origem = origemDoSite();
  const nomePorId = new Map(lista.map((a) => [a.id, `${a.nome} (${a.turma})`]));
  const registros: Registro[] = (ins ?? []).map((i) => {
    const meus = (tks ?? []).filter((t) => t.inscricao_id === i.id);
    return {
      id: i.id,
      aluno: nomePorId.get(String(i.aluno_id)) ?? "Formando",
      responsavel: String(i.responsavel_nome ?? ""),
      telefone: String(i.telefone ?? ""),
      quantidade: meus.length,
      usadas: meus.filter((t) => t.status === "usado").length,
      quando: String(i.created_at),
      enviadoEm: i.qrcode_enviado_em ? String(i.qrcode_enviado_em) : null,
      erro: i.qrcode_erro ? String(i.qrcode_erro) : null,
      imagens: meus.map((t) => linkDaSenha(origem, t.id)),
    };
  });

  return (
    <div className="container mx-auto max-w-3xl px-4 py-10">
      <Link href="/admin/campanhas" className="inline-flex items-center gap-1 text-sm font-semibold text-amadeus-blue hover:underline">
        <ChevronLeft className="size-4" />
        Campanhas
      </Link>
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-amadeus-blue sm:text-4xl">Senhas da formatura do Grupo V</h1>
      <p className="mt-1 text-muted-foreground">
        Domingo, 20 de dezembro, 17h, La Mouette. Escolha o formando, diga quantas senhas a família tem e envie: cada senha vira
        uma imagem com QR Code no WhatsApp do responsável. Na entrada, a portaria lê o QR Code.
      </p>
      {erro && <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">{erro}</p>}
      <PainelSenhas formandos={lista.map((a) => ({ id: a.id, nome: a.nome, turma: a.turma }))} registros={registros} />
    </div>
  );
}
