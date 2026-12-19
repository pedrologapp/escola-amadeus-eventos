"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { formatarTelefone } from "@/lib/validators";
import { enviarTeste, gerarEEnviar, reenviar, type Resultado } from "./actions";

export interface Envio {
  id: string; responsavel: string; telefone: string; quantidade: number; usadas: number;
  enviadoEm: string | null; erro: string | null; imagem: string | null;
}
export interface Linha {
  id: string; nome: string; turma: string;
  contatos: { nome: string; telefone: string }[];
  envios: Envio[];
}

const OUTRO = "outro";
const senhas = (n: number) => (n === 1 ? "1 senha" : `${n} senhas`);
const digitos = (t: string) => t.replace(/\D/g, "");
const telefoneOk = (t: string) => [10, 11].includes(digitos(t).length);
const hora = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Fortaleza", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** Uma ação do servidor; queda de internet vira mensagem, não tela quebrada. */
async function tentar(acao: () => Promise<Resultado>): Promise<Resultado> {
  try {
    return await acao();
  } catch {
    return { ok: false, erro: "A conexão caiu no meio do envio. Atualize a página antes de tentar de novo." };
  }
}

export function ListaSenhas({ linhas }: { linhas: Linha[] }) {
  const feitos = linhas.filter((l) => l.envios.some((e) => e.enviadoEm)).length;
  const total = linhas.reduce((s, l) => s + l.envios.reduce((x, e) => x + e.quantidade, 0), 0);
  return (
    <>
      <Teste />
      <p className="mt-6 text-sm font-bold text-amadeus-blue">{feitos} de {linhas.length} famílias enviadas · {senhas(total)}</p>
      {["A", "B"].map((t) => (
        <section key={t} className="mt-4">
          <h2 className="text-lg font-extrabold text-amadeus-blue">Grupo V {t}</h2>
          <ul className="mt-2 grid gap-2">
            {linhas.filter((l) => l.turma === t).map((l) => <LinhaFormando key={l.id} l={l} />)}
          </ul>
        </section>
      ))}
    </>
  );
}

/** (Pedro, 19/12) antes de enviar, uma janela mostra a quantidade para a pessoa confirmar. */
function Confirmar({ n, aluno, quem, telefone, aoConfirmar, aoFechar }: {
  n: number; aluno: string; quem: string; telefone: string; aoConfirmar: () => void; aoFechar: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={aoFechar} onClick={(e) => { if (e.target === ref.current) aoFechar(); }} aria-label="Confirmar o envio"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-[#0b1222]/60">
      <div className="p-6 text-center">
        <p className="text-sm font-semibold text-muted-foreground">Você vai enviar</p>
        <p className="mt-1 text-6xl font-extrabold leading-none text-amadeus-blue">{n}</p>
        <p className="mt-1 text-xl font-extrabold text-amadeus-blue">{n === 1 ? "senha" : "senhas"}</p>
        <p className="mt-4 font-bold leading-snug">{aluno}</p>
        <p className="mt-1 text-sm text-muted-foreground">{quem ? `${quem} · ` : ""}{formatarTelefone(telefone)}</p>
        <div className="mt-6 grid grid-cols-2 gap-2">
          <Button type="button" variant="outline" onClick={aoFechar}>Corrigir</Button>
          <Button type="button" onClick={aoConfirmar}>Confirmar</Button>
        </div>
      </div>
    </dialog>
  );
}

function Teste() {
  const [telefone, setTelefone] = useState("");
  const [qtd, setQtd] = useState("");
  const n = Number(qtd);
  const [enviando, setEnviando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [r, setR] = useState<Resultado | null>(null);
  async function enviar() {
    setConfirmando(false);
    setEnviando(true);
    setR(null);
    setR(await tentar(() => enviarTeste(telefone, n)));
    setEnviando(false);
  }
  return (
    <div className="mt-5 rounded-xl border border-dashed border-amadeus-blue/40 bg-amadeus-blue/5 p-4">
      <p className="text-sm font-bold text-amadeus-blue">Aluno Teste</p>
        <Input aria-label="Telefone de teste" inputMode="tel" placeholder="Telefone de teste" value={telefone} disabled={enviando} className="mt-2 bg-white text-base"
          onChange={(e) => { setTelefone(formatarTelefone(e.target.value)); setR(null); }} />
      <div className="mt-2 flex gap-2">
        <Input aria-label="Quantidade de senhas de teste" inputMode="numeric" placeholder="Quantas senhas" value={qtd} disabled={enviando} className="min-w-0 flex-1 bg-white text-base"
          onChange={(e) => { setQtd(digitos(e.target.value).slice(0, 2)); setR(null); }} />
        <Button type="button" variant="outline" onClick={() => setConfirmando(true)} disabled={enviando || !telefoneOk(telefone) || n < 1 || n > 10}>{enviando ? "Enviando..." : "Enviar teste"}</Button>
      </div>
      {confirmando && <Confirmar n={n} aluno="Aluno Teste" quem="" telefone={telefone} aoConfirmar={enviar} aoFechar={() => setConfirmando(false)} />}
      {r?.ok ? <Enviado texto={r.mensagem} /> : <p className={`mt-2 text-xs ${r ? "text-red-700" : "text-muted-foreground"}`}>{r ? r.erro : "Chega igual ao das famílias (até 10 senhas), mas não vale na entrada."}</p>}
    </div>
  );
}

const Enviado = ({ texto }: { texto: string }) => (
  <p className="mt-2 flex items-center gap-1.5 text-sm font-bold text-emerald-700"><CheckCircle className="size-4 shrink-0" />{texto}</p>
);

function LinhaFormando({ l }: { l: Linha }) {
  const router = useRouter();
  // O envio que não saiu abre com o contato usado nele, para trocar o número e mandar as mesmas senhas.
  const falho = l.envios.find((e) => !e.enviadoEm);
  const usado = falho ? l.contatos.findIndex((c) => c.telefone === falho.telefone) : l.contatos.length ? 0 : -1;
  const [escolha, setEscolha] = useState(usado >= 0 ? String(usado) : OUTRO);
  const [nome, setNome] = useState(usado < 0 && falho ? falho.responsavel : "");
  const [telefone, setTelefone] = useState(usado < 0 && falho ? formatarTelefone(falho.telefone) : "");
  const [qtd, setQtd] = useState("");
  const [mais, setMais] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const contato = escolha === OUTRO ? { nome, telefone } : l.contatos[Number(escolha)];
  const n = Number(qtd);
  const contatoOk = contato.nome.trim().length >= 2 && telefoneOk(contato.telefone);
  const valido = contatoOk && n >= 1 && n <= 30;
  const aberto = l.envios.length === 0 || mais;

  async function fazer(chave: string, acao: () => Promise<Resultado>) {
    setOcupado(chave);
    setErro(null);
    const r = await tentar(acao);
    if (r.ok) { setQtd(""); setMais(false); } else setErro(r.erro);
    setOcupado(null);
    router.refresh();
  }

  const quemRecebe = (
    <>
      <Select aria-label={`Responsável de ${l.nome}`} value={escolha} disabled={!!ocupado} onChange={(e) => setEscolha(e.target.value)}>
        {l.contatos.map((c, i) => <option key={c.telefone} value={i}>{c.nome.split(" ").slice(0, 2).join(" ")} · {formatarTelefone(c.telefone)}</option>)}
        <option value={OUTRO}>Outro número</option>
      </Select>
      {escolha === OUTRO && (
        <div className="grid gap-2 sm:grid-cols-2">
          <Input aria-label="Nome do responsável" placeholder="Nome do responsável" value={nome} onChange={(e) => setNome(e.target.value)} className="text-base" />
          <Input aria-label="WhatsApp" inputMode="tel" placeholder="(84) 99999-9999" value={telefone} onChange={(e) => setTelefone(formatarTelefone(e.target.value))} className="text-base" />
        </div>
      )}
    </>
  );

  return (
    <li className="rounded-xl border border-border/60 bg-white p-4">
      <p className="font-bold leading-snug">{l.nome}</p>

      {l.envios.map((e) => (
        <div key={e.id} className="mt-1">
          {e.enviadoEm && <p className="text-sm text-muted-foreground">{e.responsavel} · {formatarTelefone(e.telefone)}</p>}
          {e.enviadoEm && <Enviado texto={`Enviado · ${senhas(e.quantidade)} · ${hora(e.enviadoEm)}`} />}
          {(e.erro || !e.enviadoEm) && <p className="mt-2 text-sm font-semibold text-red-700">{senhas(e.quantidade)} sem enviar{e.erro ? `: ${e.erro}` : ""}</p>}
          {e.usadas > 0 && <p className="text-xs text-muted-foreground">{e.usadas} de {e.quantidade} já entraram</p>}
          {!e.enviadoEm && <div className="mt-2 grid gap-2">{quemRecebe}</div>}
          <div className="mt-2 flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" disabled={!!ocupado || (!e.enviadoEm && !contatoOk)} onClick={() => fazer(e.id, () => reenviar(e.id, e.enviadoEm ? undefined : contato))}>{ocupado === e.id ? "Enviando..." : "Reenviar"}</Button>
            {e.imagem && <Button asChild size="sm" variant="outline"><a href={e.imagem} target="_blank" rel="noopener noreferrer">Ver senha</a></Button>}
          </div>
        </div>
      ))}

      {aberto ? (
        <form className="mt-2 grid gap-2" onSubmit={(ev) => {
          ev.preventDefault();
          if (valido && !ocupado) setConfirmando(true);
        }}>
          {quemRecebe}
          <div className="flex gap-2">
            <Input aria-label={`Quantidade de senhas de ${l.nome}`} inputMode="numeric" placeholder="Quantas senhas" value={qtd} disabled={!!ocupado}
              onChange={(e) => setQtd(digitos(e.target.value).slice(0, 2))} className="min-w-0 flex-1 text-base" />
            <Button type="submit" disabled={!valido || !!ocupado}><Send />{ocupado === "novo" ? "Enviando..." : "Enviar"}</Button>
          </div>
          {n > 30 && <p className="text-xs text-red-700">No máximo 30 senhas por envio.</p>}
        </form>
      ) : !falho && (
        <button type="button" className="mt-3 text-sm font-semibold text-amadeus-blue underline-offset-2 hover:underline" onClick={() => setMais(true)}>Mais senhas</button>
      )}
      {confirmando && (
        <Confirmar n={n} aluno={l.nome} quem={contato.nome} telefone={contato.telefone} aoFechar={() => setConfirmando(false)} aoConfirmar={() => {
          setConfirmando(false);
          fazer("novo", () => gerarEEnviar({ alunoId: l.id, responsavel: contato.nome, telefone: contato.telefone, quantidade: n, mais }));
        }} />
      )}
      {erro && <p className="mt-2 text-sm text-red-700">{erro}</p>}
    </li>
  );
}
