"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { EVENTO_FORMATURA, TIPO_SENHA, enviarSenhas, enviarSenhasTeste, formandos, novoToken } from "@/lib/formatura-senhas";

export type Resultado = { ok: true; mensagem: string } | { ok: false; erro: string };

async function quem(): Promise<string | null> {
  const { data: { user } } = await (await createClient()).auth.getUser();
  return user ? (user.email ?? "admin") : null;
}

/** Gera as senhas do formando (uma linha em tickets por senha) e manda as imagens no WhatsApp do responsável. */
export async function gerarEEnviar(dados: { alunoId: string; responsavel: string; telefone: string; quantidade: number; mais?: boolean }): Promise<Resultado> {
  const email = await quem();
  if (!email) return { ok: false, erro: "Sua sessão expirou. Entre de novo." };
  const responsavel = String(dados.responsavel ?? "").trim().replace(/\s+/g, " ");
  const telefone = String(dados.telefone ?? "").replace(/\D/g, "");
  const quantidade = Math.floor(Number(dados.quantidade));
  if (responsavel.length < 2) return { ok: false, erro: "Escreva o nome do responsável." };
  if (telefone.length !== 10 && telefone.length !== 11) return { ok: false, erro: "WhatsApp com DDD, só números (ex.: 84 99999-9999)." };
  if (!(quantidade >= 1 && quantidade <= 30)) return { ok: false, erro: "Quantidade de senhas entre 1 e 30." };
  const aluno = (await formandos()).find((a) => a.id === dados.alunoId);
  if (!aluno) return { ok: false, erro: "Escolha um formando da lista." };

  const db = createAdminClient();
  // Duas pessoas na tela ao mesmo tempo: quem já recebeu só recebe outra leva pelo "Mais senhas".
  if (!dados.mais) {
    const { data: ja } = await db.from("inscricoes").select("id").eq("evento_id", EVENTO_FORMATURA).eq("aluno_id", aluno.id).limit(1);
    if (ja?.length) return { ok: false, erro: "Esse formando já tem senhas geradas. Atualize a página para ver." };
  }
  const { data: ins, error } = await db
    .from("inscricoes")
    .insert({
      evento_id: EVENTO_FORMATURA,
      aluno_id: aluno.id,
      responsavel_nome: responsavel,
      cpf: "",
      email: "",
      telefone,
      itens: [{ tipo_id: TIPO_SENHA, nome: "Senha da formatura", qtd: quantidade, preco_unitario: 0 }],
      valor_base: 0,
      valor_total: 0,
      metodo_pagamento: "dinheiro",
      parcelas: 1,
      status_pagamento: "pago",
      registrado_por: email,
    })
    .select("id")
    .single();
  if (error || !ins) return { ok: false, erro: `Não consegui registrar (${error?.message ?? "erro"}).` };

  const linhas = Array.from({ length: quantidade }, (_, i) => ({
    inscricao_id: ins.id,
    evento_id: EVENTO_FORMATURA,
    tipo_ingresso_id: TIPO_SENHA,
    nome_tipo: "Senha da formatura",
    preco_unitario: 0,
    ordem: i + 1,
    token: novoToken(),
    status: "ativo",
    aluno_nome: aluno.nome,
  }));
  const { error: eT } = await db.from("tickets").insert(linhas);
  if (eT) {
    await db.from("inscricoes").delete().eq("id", ins.id);
    return { ok: false, erro: `Não consegui gerar as senhas (${eT.message}).` };
  }

  const envio = await enviarSenhas(ins.id, email);
  revalidatePath("/admin/formatura-senhas");
  if (!envio.ok) return { ok: false, erro: `As ${quantidade} senhas foram geradas, mas o WhatsApp falhou: ${envio.erro} Use "Reenviar".` };
  return { ok: true, mensagem: `${quantidade === 1 ? "1 senha enviada" : `${quantidade} senhas enviadas`} para ${responsavel}.` };
}

/** Manda de novo as mesmas senhas; com `contato`, troca antes o responsável e o número (número errado não gera senha a mais). */
export async function reenviar(inscricaoId: string, contato?: { nome: string; telefone: string }): Promise<Resultado> {
  const email = await quem();
  if (!email) return { ok: false, erro: "Sua sessão expirou. Entre de novo." };
  if (contato) {
    const nome = String(contato.nome ?? "").trim().replace(/\s+/g, " ");
    const telefone = String(contato.telefone ?? "").replace(/\D/g, "");
    if (nome.length < 2 || (telefone.length !== 10 && telefone.length !== 11)) return { ok: false, erro: "Confira o nome e o WhatsApp com DDD." };
    const { error } = await createAdminClient().from("inscricoes").update({ responsavel_nome: nome, telefone }).eq("id", inscricaoId).eq("evento_id", EVENTO_FORMATURA);
    if (error) return { ok: false, erro: `Não consegui trocar o número (${error.message}).` };
  }
  const r = await enviarSenhas(inscricaoId, email);
  revalidatePath("/admin/formatura-senhas");
  return r.ok ? { ok: true, mensagem: "Senhas reenviadas." } : { ok: false, erro: r.erro };
}

/** Senhas de exemplo do "Aluno Teste" para o telefone de teste (não valem na entrada). */
export async function enviarTeste(telefone: string, quantidade: number): Promise<Resultado> {
  const email = await quem();
  if (!email) return { ok: false, erro: "Sua sessão expirou. Entre de novo." };
  const tel = String(telefone ?? "").replace(/\D/g, "");
  if (tel.length !== 10 && tel.length !== 11) return { ok: false, erro: "Número com DDD, ex.: (84) 99999-9999." };
  const n = Math.floor(Number(quantidade));
  if (!(n >= 1 && n <= 10)) return { ok: false, erro: "No teste, de 1 a 10 senhas." };
  const r = await enviarSenhasTeste(tel, n, email);
  return r.ok ? { ok: true, mensagem: `Enviado · ${n === 1 ? "1 senha" : `${n} senhas`} de teste` } : r;
}
