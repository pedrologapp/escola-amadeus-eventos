"use client";

import { useMemo, useState, useTransition } from "react";
import { CheckCircle, Send, RotateCw, AlertCircle, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { formatarTelefone } from "@/lib/validators";
import { gerarEEnviar, reenviar } from "./actions";

export interface Registro {
  id: string;
  aluno: string;
  responsavel: string;
  telefone: string;
  quantidade: number;
  usadas: number;
  quando: string;
  enviadoEm: string | null;
  erro: string | null;
  imagens: string[];
}

interface FormandoOpcao { id: string; nome: string; turma: string }

const hora = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Fortaleza", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

export function PainelSenhas({ formandos, registros }: { formandos: FormandoOpcao[]; registros: Registro[] }) {
  const [alunoId, setAlunoId] = useState("");
  const [responsavel, setResponsavel] = useState("");
  const [telefone, setTelefone] = useState("");
  const [quantidade, setQuantidade] = useState(1);
  const [conferindo, setConferindo] = useState(false);
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendente, iniciar] = useTransition();
  const [reenviando, setReenviando] = useState<string | null>(null);

  const aluno = formandos.find((a) => a.id === alunoId);
  const jaTem = useMemo(() => new Set(registros.map((r) => r.aluno.replace(/ \([AB]\)$/, ""))), [registros]);
  const digitos = telefone.replace(/\D/g, "");
  const valido = !!aluno && responsavel.trim().length >= 2 && (digitos.length === 10 || digitos.length === 11) && quantidade >= 1;

  function enviar() {
    if (!valido) return;
    setAviso(null);
    iniciar(async () => {
      const r = await gerarEEnviar({ alunoId, responsavel, telefone, quantidade });
      setConferindo(false);
      if (r.ok) {
        setAviso({ ok: true, texto: r.mensagem });
        setAlunoId(""); setResponsavel(""); setTelefone(""); setQuantidade(1);
      } else setAviso({ ok: false, texto: r.erro });
    });
  }

  async function denovo(id: string) {
    setReenviando(id);
    setAviso(null);
    const r = await reenviar(id);
    setReenviando(null);
    setAviso(r.ok ? { ok: true, texto: r.mensagem } : { ok: false, texto: r.erro });
  }

  const total = registros.reduce((s, r) => s + r.quantidade, 0);

  return (
    <div className="mt-8 grid gap-8">
      <Card>
        <CardContent className="grid gap-5 p-6">
          <div className="grid gap-2">
            <Label htmlFor="aluno">Formando</Label>
            <Select id="aluno" value={alunoId} onChange={(e) => { setAlunoId(e.target.value); setConferindo(false); }}>
              <option value="">Escolha o formando</option>
              {(["A", "B"] as const).map((t) => (
                <optgroup key={t} label={`Grupo V ${t}`}>
                  {formandos.filter((a) => a.turma === t).map((a) => (
                    <option key={a.id} value={a.id}>{a.nome}{jaTem.has(a.nome) ? " (já enviado)" : ""}</option>
                  ))}
                </optgroup>
              ))}
            </Select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="resp">Responsável</Label>
              <Input id="resp" value={responsavel} onChange={(e) => { setResponsavel(e.target.value); setConferindo(false); }} placeholder="Nome de quem recebe" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="tel">WhatsApp</Label>
              <Input id="tel" inputMode="tel" value={telefone} onChange={(e) => { setTelefone(formatarTelefone(e.target.value)); setConferindo(false); }} placeholder="(84) 99999-9999" />
            </div>
          </div>
          <div className="grid gap-2">
            <Label>Quantidade de senhas</Label>
            <div className="flex items-center gap-3">
              <Button type="button" variant="outline" size="icon" onClick={() => { setQuantidade((q) => Math.max(1, q - 1)); setConferindo(false); }} aria-label="Menos uma">
                <Minus />
              </Button>
              <span className="w-12 text-center text-2xl font-extrabold text-amadeus-blue">{quantidade}</span>
              <Button type="button" variant="outline" size="icon" onClick={() => { setQuantidade((q) => Math.min(30, q + 1)); setConferindo(false); }} aria-label="Mais uma">
                <Plus />
              </Button>
            </div>
          </div>

          {!conferindo ? (
            <Button type="button" disabled={!valido} onClick={() => setConferindo(true)} className="h-12">
              <Send /> Gerar e enviar
            </Button>
          ) : (
            <div className="grid gap-3 rounded-xl border border-amadeus-blue/30 bg-amadeus-blue/5 p-4">
              <p className="text-sm">
                Enviar <strong>{quantidade === 1 ? "1 senha" : `${quantidade} senhas`}</strong> de <strong>{aluno?.nome}</strong> para{" "}
                <strong>{responsavel.trim()}</strong>, no WhatsApp <strong>{telefone}</strong>?
              </p>
              <div className="flex flex-wrap gap-2">
                <Button type="button" onClick={enviar} disabled={pendente}>
                  <Send /> {pendente ? "Enviando..." : "Confirmar e enviar"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setConferindo(false)} disabled={pendente}>Voltar</Button>
              </div>
            </div>
          )}

          {aviso && (
            <p className={`flex items-start gap-2 rounded-xl p-3 text-sm ${aviso.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
              {aviso.ok ? <CheckCircle className="mt-0.5 size-4 shrink-0" /> : <AlertCircle className="mt-0.5 size-4 shrink-0" />}
              {aviso.texto}
            </p>
          )}
        </CardContent>
      </Card>

      <section>
        <h2 className="text-lg font-extrabold text-amadeus-blue">
          Enviadas <span className="font-semibold text-muted-foreground">· {registros.length} famílias, {total} senhas</span>
        </h2>
        {registros.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Nenhuma senha enviada ainda.</p>
        ) : (
          <ul className="mt-3 grid gap-2">
            {registros.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 bg-white p-4">
                <div className="min-w-0">
                  <p className="font-bold">{r.aluno}</p>
                  <p className="text-sm text-muted-foreground">
                    {r.responsavel} · {formatarTelefone(r.telefone)} · {r.quantidade === 1 ? "1 senha" : `${r.quantidade} senhas`}
                    {r.usadas > 0 ? ` · ${r.usadas} já entraram` : ""}
                  </p>
                  <p className={`text-xs ${r.enviadoEm ? "text-emerald-700" : "text-red-600"}`}>
                    {r.enviadoEm ? `Enviado em ${hora(r.enviadoEm)}` : `Não enviado${r.erro ? `: ${r.erro}` : ""}`}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {r.imagens[0] && (
                    <Button asChild variant="outline" size="sm">
                      <a href={r.imagens[0]} target="_blank" rel="noopener noreferrer">Ver senha</a>
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={() => denovo(r.id)} disabled={reenviando === r.id}>
                    <RotateCw /> {reenviando === r.id ? "Reenviando..." : "Reenviar"}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
