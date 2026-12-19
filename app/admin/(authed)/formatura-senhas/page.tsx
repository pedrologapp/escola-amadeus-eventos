import { createAdminClient } from "@/lib/supabase/admin";
import { EVENTO_FORMATURA, contatosDosFormandos, formandos, linkDaSenha, origemDoSite } from "@/lib/formatura-senhas";
import { ListaSenhas, type Linha } from "./painel";

/**
 * Senhas da Formatura do Grupo V 2026. (Pedro, 19/12/2026: "eu queria uma lista com todos os formandos, você já traria o
 * responsável, o WhatsApp dele; a pessoa só ia colocar a quantidade de senhas e enviar. Aí apareceria enviado".)
 * Uma linha por formando; cada senha vira um ticket (a portaria lê) e uma imagem no WhatsApp. Sem venda.
 */
export const metadata = { title: "Senhas da formatura do Grupo V · Admin Amadeus" };
export const dynamic = "force-dynamic";
export const maxDuration = 300; // o envio é uma imagem por senha, em sequência

export default async function SenhasFormatura() {
  const lista = await formandos();
  const db = createAdminClient();
  const [contatos, { data: ins }, { data: tks }] = await Promise.all([
    contatosDosFormandos(lista.map((a) => a.id)),
    db.from("inscricoes").select("id, aluno_id, responsavel_nome, telefone, qrcode_enviado_em, qrcode_erro").eq("evento_id", EVENTO_FORMATURA).order("created_at"),
    db.from("tickets").select("id, inscricao_id, status").eq("evento_id", EVENTO_FORMATURA).neq("status", "cancelado").order("ordem"),
  ]);
  const origem = origemDoSite();
  const linhas: Linha[] = lista.map((a) => ({
    id: a.id,
    nome: a.nome,
    turma: a.turma,
    contatos: contatos.get(a.id) ?? [],
    envios: (ins ?? []).filter((i) => i.aluno_id === a.id).map((i) => {
      const meus = (tks ?? []).filter((t) => t.inscricao_id === i.id);
      return {
        id: String(i.id),
        responsavel: String(i.responsavel_nome ?? ""),
        telefone: String(i.telefone ?? ""),
        quantidade: meus.length,
        usadas: meus.filter((t) => t.status === "usado").length,
        enviadoEm: i.qrcode_enviado_em ? String(i.qrcode_enviado_em) : null,
        erro: i.qrcode_erro ? String(i.qrcode_erro) : null,
        imagem: meus[0] ? linkDaSenha(origem, meus[0].id) : null,
      };
    }),
  }));

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-extrabold tracking-tight text-amadeus-blue sm:text-3xl">Senhas da formatura do Grupo V</h1>
      <p className="mt-1 text-sm text-muted-foreground">Coloque a quantidade de senhas da família e toque em Enviar.</p>
      <ListaSenhas linhas={linhas} />
    </div>
  );
}
