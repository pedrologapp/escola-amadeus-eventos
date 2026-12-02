"use client";

import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Cena, RoteiroTv } from "@/lib/tv";
import { videoTv } from "@/lib/tv-videos";
import { daVolta } from "./player";
import "./canal-a.css";

/**
 * Canal A: o visual novo da TV (Pedro, 01/12/2026: "Amei!", sobre a proposta V2-B). Guia visual: docs/tv-canal-a.md.
 * Mesmo roteiro, mesma ordem e mesmo sorteio da TV de sempre (daVolta, em player.tsx); aqui muda só o desenho:
 * cartazes de cor cheia, um rótulo pequeno, uma frase ou número grande e um apoio; fotos da escola em azul; os raios
 * do brasão no fundo; nada no alto; e as passagens (o facho que sai da logo, o mergulho, a régua).
 * Liga com ?visual=canal-a. Enquanto o Pedro não aprovar, o visual antigo (player.tsx) continua o padrão.
 */

type D = Record<string, unknown>;
const DIAS = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
const SEMANA = ["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira"];
const RODAPE_PADRAO = ["Centro Educacional Amadeus: 30 anos educando para a vida"];
const FOTO = (nome: string) => `/tv/canal-a/foto-${nome}.jpg`;

const hojeLocal = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};
const diasAte = (iso: string) => Math.max(0, Math.round((new Date(`${iso}T00:00:00`).getTime() - hojeLocal().getTime()) / 864e5));
const dataLonga = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "long" });
/** sempre com o dia da semana por extenso: "Sexta-feira, 4 de dezembro" */
const dataCompleta = (iso: string) => `${DIAS[new Date(`${iso}T12:00:00`).getDay()]}, ${dataLonga(iso)}`;
const st = (d: number) => ({ "--d": d }) as React.CSSProperties;
const limpo = (t: string) => t.replace(/\*/g, "");

/**
 * O tamanho da letra grande: o maior que couber na largura, em até N linhas (nada encosta em nada, nada é cortado).
 * A letra forte (Ralton) ocupa, em média, pouco mais de metade do tamanho por letra.
 */
function cabe(texto: string, largura: number, linhas: number, base: number) {
  const t = limpo(texto).trim();
  const maior = Math.max(...t.split(/\s+/).map((p) => p.length), 1);
  const porLinhas = (largura * linhas * 0.86) / (0.56 * Math.max(t.length, 1));
  const porPalavra = largura / (0.6 * maior);
  return Math.round(Math.max(54, Math.min(base, porLinhas, porPalavra)));
}

/** *trecho* sai na cor de destaque da tela. */
function Destaque({ texto }: { texto: string }) {
  return <>{texto.split(/(\*[^*]+\*)/).filter(Boolean).map((p, i) => (p.startsWith("*") && p.endsWith("*") ? <b key={i}>{p.slice(1, -1)}</b> : <Fragment key={i}>{p}</Fragment>))}</>;
}
const Selo = ({ children }: { children: React.ReactNode }) => <div className="ca-selo ca-sobe" style={st(0.1)}>{children}</div>;
/** A frase grande da tela. */
function G({ texto, larg = 1728, linhas = 2, base = 170, d = 0.3, classe = "", cor }: { texto: string; larg?: number; linhas?: number; base?: number; d?: number; classe?: string; cor?: string }) {
  return <div className={`ca-g ca-chega ${classe}`} style={{ ...st(d), fontSize: cabe(texto, larg, linhas, base), maxWidth: larg, color: cor }}><Destaque texto={texto} /></div>;
}
const Apoio = ({ children, d = 1.3, tam }: { children: React.ReactNode; d?: number; tam?: number }) => <p className="ca-apoio ca-sobe" style={{ ...st(d), fontSize: tam }}>{children}</p>;
const Nota = ({ children, d = 1.9 }: { children: React.ReactNode; d?: number }) => <div className="ca-nota ca-sobe" style={st(d)}>{children}</div>;
const Traco = ({ d = 1 }: { d?: number }) => <div className="ca-traco" style={st(d)} />;
const Foto = ({ src, classe = "" }: { src: string; classe?: string }) => <div className={`ca-foto ca-surge ${classe}`} style={{ ...st(0), backgroundImage: `url(${src})` }} />;
const Qr = ({ svg }: { svg: string }) => <div className="caixa" dangerouslySetInnerHTML={{ __html: svg }} />;

/** O número que desce como contador até parar no valor certo. */
function Contador({ ate, d = 0.4 }: { ate: number; d?: number }) {
  const [n, setN] = useState(ate + 9);
  useEffect(() => {
    let k = 9;
    let t: ReturnType<typeof setTimeout>;
    const passo = () => {
      k -= 1;
      setN(ate + k);
      if (k > 0) t = setTimeout(passo, 70 + (9 - k) * 30);
    };
    t = setTimeout(passo, d * 1000 + 700);
    return () => clearTimeout(t);
  }, [ate, d]);
  return <div className="ca-num ca-chega" style={st(d)}><span key={n} className="ca-pulo" style={{ display: "inline-block" }}>{n}</span></div>;
}

// o confete: posições fixas (fora do render, para o React não reclamar), em branco, marinho, azul e amarelo-claro
const CONFETE = Array.from({ length: 30 }, (_, i) => ({ l: 40 + ((i * 617) % 1840), cor: ["#F7F3EE", "#0A2A6B", "#0A5FC4", "#FFE08A"][i % 4], q: i % 3 === 0, s: 2.6 + ((i * 37) % 22) / 10, d: 0.9 + ((i * 53) % 12) / 10 }));
const Confete = () => (
  <>{CONFETE.map((c, i) => <i key={i} className="ca-confete" style={{ left: c.l, background: c.cor, animationDuration: `${c.s}s`, animationDelay: `${c.d}s`, ...(c.q ? { width: 18, height: 18 } : {}) }} />)}</>
);

/** O álbum de um evento: as fotos na TV inteira, uma a cada 4 s; a legenda (e a turma, que troca junto) embaixo. */
function Album({ legenda, imagens, sobre, turmas }: { legenda: string; imagens: string[]; sobre?: string; turmas?: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (imagens.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % imagens.length), 4000);
    return () => clearInterval(t);
  }, [imagens.length]);
  const grande = turmas?.[i] || legenda;
  return (
    <>
      <div className="ca-album">{imagens.map((src, k) => <i key={src + k} className={k === i ? "vez" : ""} style={{ backgroundImage: `url(${src})` }} />)}</div>
      {legenda ? (
        <div className="ca-legenda">
          <div className="ca-selo ca-sobe" style={st(0.5)}>{turmas?.[i] ? legenda : sobre || (imagens.length > 1 ? "Fotos do evento" : "Fotos da escola")}</div>
          <div key={grande}><G texto={grande} base={130} linhas={1} d={turmas && i ? 0.1 : 0.8} /></div>
        </div>
      ) : null}
    </>
  );
}

/** Evento e contagem: o número gigante que desce, o nome, o dia por extenso e o lugar. */
function Quando({ rotulo, nome, data, local, foto }: { rotulo: string; nome: string; data: string; local?: string; foto?: string }) {
  const falta = diasAte(data);
  const larg = foto ? (falta > 1 ? 660 : 1100) : falta > 1 ? 1130 : 1728;
  const info = (
    <div>
      <G texto={nome} larg={larg} linhas={3} base={falta > 1 ? 124 : 150} d={falta > 1 ? 1.5 : 0.9} />
      <Traco d={falta > 1 ? 2 : 1.4} />
      <Apoio d={falta > 1 ? 2.3 : 1.7} tam={58}>{dataCompleta(data)}</Apoio>
      {local ? <Nota d={falta > 1 ? 2.6 : 2}>{local}</Nota> : null}
    </div>
  );
  return (
    <>
      <Selo>{rotulo}</Selo>
      {foto ? <Foto src={foto} classe="estreita" /> : null}
      <div className="ca-col" style={foto ? { width: 1140 } : undefined}>
        {falta > 1 ? (
          <div className="ca-linha">
            <div>
              <div className="ca-g ca-chega" style={{ ...st(0.2), fontSize: 92 }}>Faltam</div>
              <Contador ate={falta} />
              <div className="ca-g ca-chega" style={{ ...st(1.3), fontSize: 92 }}>dias</div>
            </div>
            {info}
          </div>
        ) : (
          <>
            <G texto={falta === 0 ? "É hoje!" : "É amanhã!"} base={230} linhas={1} classe="acento" d={0.2} />
            <div style={{ marginTop: 30 }}>{info}</div>
          </>
        )}
      </div>
    </>
  );
}

/** A cor do cartaz de cada tela (cor cheia; uma por tela). */
const COR: Record<string, string> = {
  saudacao: "royal", tempo: "branco", aniversariantes: "amarelo", avisos: "marinho", recados: "branco", evento: "branco", promo: "marinho", agenda: "marinho",
  sabia: "amarelo", frase: "royal", qr: "branco", formatura: "noite", fim: "marinho", contagem: "branco", desafio: "marinho", palavra: "branco",
  inteligencia: "marinho", fotos: "noite", conquistas: "marinho", equipe: "royal", inspira: "noite", programacao: "marinho", video: "noite",
};
/** o tipo de desenho da cena (as telas criadas pela escola usam o desenho do formato) */
function tipoDe(c: Cena) {
  if (c.id !== "tela") return c.id;
  const f = String((c.dados as D).formato);
  return ({ aviso: "avisos", recado: "recados", celebracao: "formatura" } as Record<string, string>)[f] ?? f;
}

function conteudo(c: Cena, hora: number): React.ReactNode {
  const d = c.dados as D;
  switch (tipoDe(c)) {
    case "saudacao": {
      const com = d.comemoracao as { titulo: string; icone: string | null; texto?: string } | null;
      const oi = hora < 12 ? "Bom dia!" : hora < 18 ? "Boa tarde!" : "Boa noite!";
      const h = hojeLocal();
      const hoje = `${DIAS[h.getDay()]}, ${h.toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}`;
      if (d.evento && com)
        return (
          <>
            <Selo>{oi}</Selo>
            <Foto src={FOTO("alunos")} />
            <div className="ca-col com-foto">
              <Apoio d={0.2} tam={72}>Bem-vindos à</Apoio>
              <G texto={`*${limpo(com.titulo)}!*`} larg={1010} linhas={3} base={170} d={0.5} />
              {com.texto ? <Apoio d={1.5} tam={54}><Destaque texto={com.texto} /></Apoio> : null}
            </div>
          </>
        );
      return (
        <>
          <Selo>Centro Educacional Amadeus</Selo>
          <Foto src={FOTO("alunos")} />
          <div className="ca-col com-foto">
            <G texto={oi} larg={1010} linhas={1} base={260} d={0.2} />
            <Apoio d={1} tam={hoje.length > 26 ? 70 : 80}>{hoje}</Apoio>
            {com ? <Nota d={1.6}>Hoje é {com.titulo}</Nota> : null}
          </div>
        </>
      );
    }
    case "tempo":
      return (
        <>
          <Selo>O tempo em São Gonçalo do Amarante</Selo>
          <div className="ca-col">
            <div className="ca-linha">
              <div className="ca-num ca-chega" style={st(0.3)}>{String(d.max)}°</div>
              <div>
                <G texto={String(d.ceu)} larg={1000} linhas={2} base={130} d={0.8} />
                <Traco d={1.3} />
                <Apoio d={1.6} tam={60}>Mínima de {String(d.min)}°{Number(d.chuva) >= 20 ? ` · chance de chuva: ${String(d.chuva)}%` : ""}</Apoio>
                <Nota d={2.1}>{String(d.dica)}</Nota>
              </div>
            </div>
          </div>
        </>
      );
    case "aniversariantes": {
      // um por tela: o holofote do farol vira para o nome, a velinha acende e cai confete
      if (d.pessoa) {
        const p = d.pessoa as { nome: string; turma: string; quando: string | null };
        return (
          <>
            <Selo>{p.quando ? `Fez aniversário no ${p.quando}` : "Aniversariante de hoje"}</Selo>
            <div className="ca-holo" />
            <div className="ca-vela"><b /></div>
            <Confete />
            <div className="ca-col centro">
              <div className="ca-parabens ca-sobe" style={st(0.2)}>Parabéns!</div>
              <G texto={p.nome} larg={1640} linhas={2} base={210} d={0.6} />
              <Apoio d={1.5} tam={72}>{p.turma}</Apoio>
            </div>
          </>
        );
      }
      const lista = d.lista as { nome: string; turma: string; quando: string | null }[];
      return (
        <>
          <Selo>Aniversariantes</Selo>
          <Confete />
          <div className="ca-col">
            <div className="ca-parabens ca-sobe" style={st(0.2)}>Parabéns!</div>
            <ul className="ca-lista">
              {lista.slice(0, 5).map((p, i) => <li key={i} className="ca-sobe" style={st(0.8 + i * 0.3)}><i /><span>{p.nome} · {p.turma}{p.quando ? ` · fez no ${p.quando}` : ""}</span></li>)}
            </ul>
          </div>
        </>
      );
    }
    case "avisos":
      return (
        <>
          <Selo>Aviso</Selo>
          <div className="ca-col">
            <G texto={String(d.titulo)} linhas={2} base={180} classe="acento" />
            {d.texto ? <Apoio tam={String(d.texto).length > 90 ? 54 : 66}><Destaque texto={String(d.texto)} /></Apoio> : null}
          </div>
          <div className="ca-regua" />
        </>
      );
    case "recados": {
      const lista = (d.lista as { texto: string; icone: string | null }[] | undefined) ?? ((d.linhas as { texto: string }[] | undefined) ?? []).filter((l) => l.texto).slice(0, 4).map((l) => ({ texto: l.texto, icone: null }));
      return (
        <>
          <Selo>{lista.length === 1 ? "Lembrete rápido" : "Recados da coordenação"}</Selo>
          <div className="ca-col">
            {lista.length === 1 ? <G texto={lista[0].texto} linhas={3} base={150} /> : (
              <ul className="ca-lista" style={{ marginTop: 0 }}>
                {lista.map((r, i) => <li key={i} className="ca-sobe" style={st(0.4 + i * 0.45)}><i /><span><Destaque texto={r.texto} /></span></li>)}
              </ul>
            )}
          </div>
        </>
      );
    }
    case "evento":
      return <Quando rotulo="Próximo evento" nome={String(d.nome)} data={String(d.data)} local={d.local ? String(d.local) : undefined} foto={d.ilustracao ? String(d.ilustracao) : FOTO("palco")} />;
    case "contagem":
      if (!d.data) return null;
      return <Quando rotulo="Contagem regressiva" nome={String(d.nome)} data={String(d.data)} />;
    case "promo": {
      const falta = d.prazo ? diasAte(String(d.prazo)) : 0;
      return (
        <>
          <Selo>Matrículas 2027</Selo>
          <div className="ca-col" style={{ width: 1180 }}>
            {d.prazo ? (
              <>
                <G texto="Matrícula *antecipada* tem condição especial" larg={1180} linhas={3} base={140} />
                <Apoio tam={58}>Desconto para quem garante a vaga até <b>{dataLonga(String(d.prazo))}</b>.</Apoio>
                <Nota>{falta === 0 ? "É o último dia!" : `Faltam ${falta} dias`}</Nota>
              </>
            ) : (
              <>
                <G texto="Matrículas *2027* abertas!" larg={1180} linhas={2} base={190} />
                <Traco d={1.1} />
                <Apoio d={1.4} tam={58}>Agende uma visita pelo WhatsApp <b>(84) 9 8145-0229</b>.</Apoio>
              </>
            )}
          </div>
          <div className="ca-qr ca-surge" style={st(0.9)}><Qr svg={String(d.qr)} /><p>{d.prazo ? "Aponte a câmera e veja o folder" : "Aponte a câmera e conheça a escola"}</p></div>
        </>
      );
    }
    case "agenda": {
      const dias = d.dias as { data: string; itens: string[] }[];
      const hoje = hojeLocal();
      const hojeIso = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;
      return (
        <>
          <Selo>Agenda da semana</Selo>
          <div className="ca-col" style={{ justifyContent: "flex-start", top: 200 }}>
            <div className="ca-semana ca-sobe" style={st(0.2)}>
              {dias.map((dia, i) => (
                <div key={dia.data} className={`ca-dia ca-sobe ${dia.data === hojeIso ? "hoje" : dia.data < hojeIso ? "passou" : ""}`} style={st(0.5 + i * 0.18)}>
                  <small>{SEMANA[i]}</small>
                  <b>{dia.data.slice(8)}/{dia.data.slice(5, 7)}</b>
                  {dia.itens.length > 0 && <ul>{dia.itens.slice(0, 4).map((t, j) => <li key={j}>{t}</li>)}</ul>}
                </div>
              ))}
            </div>
          </div>
        </>
      );
    }
    case "sabia": {
      // "pergunta? resposta": a pergunta primeiro e, logo depois, a resposta
      const t = String(d.texto);
      const q = t.indexOf("?");
      const pergunta = q > 0 && t.slice(q + 1).trim() ? t.slice(0, q + 1) : t;
      const resposta = pergunta !== t ? t.slice(q + 1).trim() : undefined;
      return (
        <>
          <Selo>{d.evento ? "Hoje na escola" : "Você sabia?"}</Selo>
          <div className="ca-col">
            <G texto={pergunta} linhas={resposta ? 2 : 3} base={resposta ? 130 : 150} />
            {resposta ? (
              <>
                <div className="ca-tempo" style={{ ...st(1), animationDuration: "2.6s", background: "var(--marinho)" }} />
                <G texto={limpo(resposta)} linhas={2} base={150} classe="acento" d={3.8} />
              </>
            ) : null}
          </div>
          <div className="ca-regua" />
        </>
      );
    }
    case "desafio":
      // o tempo encolhe como uma régua; quando acaba, o facho do farol acende a resposta
      return (
        <>
          <Selo>Desafio Amadeus</Selo>
          <div className="ca-luz" style={st(6)} />
          <div className="ca-col">
            <G texto={String(d.pergunta)} linhas={2} base={140} />
            <div className="ca-tempo" style={{ ...st(1), animationDuration: "5s" }} />
            <div style={{ marginTop: 36 }}><G texto={limpo(String(d.resposta))} linhas={2} base={230} classe="acento" d={6.2} /></div>
          </div>
          <div className="ca-regua" />
        </>
      );
    case "palavra":
      return (
        <>
          <Selo>Palavra do dia em inglês</Selo>
          <Foto src={FOTO("sala")} />
          <div className="ca-col com-foto">
            <G texto={String(d.en)} larg={1010} linhas={1} base={340} />
            <Nota d={1.1}>quer dizer {String(d.pt)}</Nota>
            <Apoio d={1.7} tam={76}>{String(d.ex)}</Apoio>
          </div>
        </>
      );
    case "inteligencia":
      return (
        <>
          <Selo>Inteligência do dia</Selo>
          <div className="ca-col">
            <G texto={String(d.nome)} linhas={1} base={200} cor={d.cor ? String(d.cor) : undefined} />
            <Traco d={1} />
            <Apoio d={1.3} tam={58}>{String(d.oque)}</Apoio>
            <Apoio d={2.4} tam={58}><b>Experimente hoje:</b> {String(d.hoje)}</Apoio>
          </div>
        </>
      );
    case "frase":
      return (
        <>
          <Selo>Frase do dia</Selo>
          <div className="ca-col"><G texto={String(d.texto)} linhas={3} base={190} /></div>
        </>
      );
    case "qr":
      return (
        <>
          <Selo>Para os pais</Selo>
          <div className="ca-col">
            <G texto="Aponte a *câmera* do celular" linhas={1} base={130} />
            <div className="ca-codigos">
              <div className="ca-codigo ca-sobe" style={st(1)}><Qr svg={String(d.folder)} /><div><b>Folder 2027</b><small>tudo sobre o próximo ano</small></div></div>
              <div className="ca-codigo ca-sobe" style={st(1.4)}><Qr svg={String(d.pesquisa)} /><div><b>Sua opinião</b><small>pesquisa de satisfação</small></div></div>
            </div>
          </div>
        </>
      );
    case "formatura":
      return (
        <>
          <Selo>{String(d.pre ?? "O voo mais bonito do ano")}</Selo>
          <div className="ca-holo" />
          <Confete />
          <div className="ca-col centro">
            <G texto={String(d.titulo ?? "Formatura")} larg={1640} linhas={2} base={230} classe="acento" d={0.6} />
            {d.linha ? <Apoio d={1.5} tam={76}>{String(d.linha)}</Apoio> : null}
          </div>
        </>
      );
    case "fim":
      return (
        <div className="ca-col centro ca-fim" style={{ top: 60 }}>
          <Apoio d={0.2} tam={84}>Até daqui a pouco!</Apoio>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="ca-chega" style={st(0.7)} src="/logo-amadeus-negativa.png" alt="Centro Educacional Amadeus" />
          <Nota d={1.6}>30 anos educando para a vida</Nota>
        </div>
      );
    case "fotos":
      return <Album legenda={String(d.legenda ?? "")} sobre={d.sobre ? String(d.sobre) : undefined} turmas={d.turmas as string[] | undefined} imagens={(d.imagens as string[] | undefined) ?? (d.imagem ? [String(d.imagem)] : [])} />;
    case "conquistas":
      return (
        <>
          <Selo>Orgulho Amadeus</Selo>
          {/* a foto inteira, sem cortar */}
          {d.imagem ? <Foto src={String(d.imagem)} classe="inteira" /> : null}
          <div className="ca-col" style={d.imagem ? { width: 900 } : undefined}>
            <G texto={String(d.titulo)} larg={d.imagem ? 900 : 1728} linhas={3} base={150} classe="acento" />
            {d.texto ? <Apoio tam={56}><Destaque texto={String(d.texto)} /></Apoio> : null}
          </div>
        </>
      );
    case "inspira": {
      const frase = String(d.frase);
      return (
        <>
          <div className="ca-foto esq pb ca-surge ca-esq" style={{ ...st(0), backgroundImage: `url(${String(d.imagem)})` }} />
          <div className="ca-selo ca-sobe" style={{ ...st(0.1), left: 800 }}>Quem mudou o mundo</div>
          <div className="ca-col" style={{ left: 800, width: 1024 }}>
            <div className="ca-aspas ca-chega" style={st(0.3)}>“</div>
            <p className="ca-frase ca-sobe" style={{ ...st(0.8), fontSize: frase.length > 120 ? 56 : frase.length > 80 ? 66 : 80 }}>{frase}</p>
            <div className="ca-traco" style={{ ...st(1.8), width: 140, height: 8 }} />
            <div style={{ marginTop: 22 }}><G texto={String(d.nome)} larg={1024} linhas={1} base={84} classe="acento" d={2} /></div>
          </div>
        </>
      );
    }
    case "equipe":
      return (
        <>
          <Selo>Nossa equipe</Selo>
          <Foto src={String(d.imagem)} />
          <div className="ca-col com-foto">
            <G texto={String(d.nome)} larg={1010} linhas={3} base={170} />
            <Traco d={1.1} />
            {d.funcao ? <Apoio d={1.4} tam={68}>{String(d.funcao)}</Apoio> : null}
          </div>
        </>
      );
    case "programacao": {
      const linhas = ((d.linhas as { hora: string; texto: string }[] | undefined) ?? []).filter((l) => l.hora || l.texto).slice(0, 5);
      return (
        <>
          <Selo>Hoje na escola</Selo>
          <div className="ca-col">
            <G texto={String(d.titulo || "Programação")} linhas={1} base={120} classe="acento" d={0.2} />
            <ul className="ca-lista" style={{ marginTop: 20 }}>
              {linhas.map((l, i) => <li key={i} className="ca-sobe" style={{ ...st(0.9 + i * 0.4), fontSize: linhas.length > 3 ? 54 : 68, padding: linhas.length > 3 ? "14px 0" : "22px 0" }}><i className="hora" style={linhas.length > 3 ? { fontSize: 76 } : undefined}>{l.hora}</i><span><Destaque texto={l.texto} /></span></li>)}
            </ul>
          </div>
        </>
      );
    }
    case "video": {
      // o vídeo ocupa a TV inteira, sem som (assim o navegador deixa tocar sozinho); o rodapé fica por cima
      const v = videoTv(d.video);
      return v ? <video className="ca-video" src={v.src} poster={v.capa} muted autoPlay playsInline preload="auto" /> : null;
    }
    default:
      return null;
  }
}

/** As passagens: o facho que sai da logo e varre (o padrão), o mergulho (depois de um número) e a régua (antes de lista). */
type Passagem = "facho" | "mergulho" | "regua";
const DEPOIS_DE_NUMERO = new Set(["desafio", "contagem", "evento", "tempo"]);
const ANTES_DE_LISTA = new Set(["agenda", "programacao", "recados"]);
const passagemDe = (sai: Cena | undefined, entra: Cena): Passagem => (sai && DEPOIS_DE_NUMERO.has(tipoDe(sai)) ? "mergulho" : ANTES_DE_LISTA.has(tipoDe(entra)) ? "regua" : "facho");
const leque = (a1: number, a2: number) => {
  const p = ["1700px 960px"];
  for (let k = 0; k <= 8; k++) {
    const a = ((a1 + ((a2 - a1) * k) / 8) * Math.PI) / 180;
    p.push(`${Math.round(1700 + 3200 * Math.sin(a))}px ${Math.round(960 - 3200 * Math.cos(a))}px`);
  }
  return `polygon(${p.join(",")})`;
};

function CenaCanalA({ cena, hora, entra, sai, saiMergulho }: { cena: Cena; hora: number; entra: Passagem | null; sai: boolean; saiMergulho: boolean }) {
  const el = useRef<HTMLElement>(null);
  const regua = useRef<HTMLDivElement>(null);
  // a cena nova chega recortada (por cima da que sai) e o recorte abre até a tela inteira
  useLayoutEffect(() => {
    const s = el.current;
    if (!s || !entra) return;
    const corta = (c: string) => { s.style.clipPath = c; s.style.setProperty("-webkit-clip-path", c); };
    if (entra === "facho") {
      let raf = 0;
      const t0 = performance.now();
      const passo = (t: number) => {
        const p = Math.min(1, (t - t0) / 1200);
        const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        corta(p < 1 ? leque(-96, -96 + 192 * e) : "none");
        if (p < 1) raf = requestAnimationFrame(passo);
      };
      corta(leque(-96, -96));
      raf = requestAnimationFrame(passo);
      return () => cancelAnimationFrame(raf);
    }
    const quadros = entra === "mergulho"
      ? [{ clipPath: "circle(0px at 576px 528px)" }, { clipPath: "circle(2300px at 576px 528px)" }]
      : [{ clipPath: "inset(0 1975px 0 0)" }, { clipPath: "inset(0 -55px 0 0)" }];
    const op = { duration: entra === "mergulho" ? 1000 : 1100, easing: entra === "mergulho" ? "cubic-bezier(.75,0,.9,.55)" : "cubic-bezier(.6,0,.3,1)" };
    const a = s.animate(quadros, op);
    const b = regua.current?.animate([{ transform: "translateX(-110px)" }, { transform: "translateX(1920px)" }], { ...op, fill: "both" });
    return () => { a.cancel(); b?.cancel(); };
  }, [entra]);
  const tipo = tipoDe(cena);
  return (
    <>
      <section ref={el} className={`ca-cena cor-${COR[tipo] ?? "marinho"} cena-${tipo} ${sai ? "sai" : ""} ${saiMergulho ? "sai-mergulho" : ""}`}>
        <div className="ca-raios"><i /><i /></div>
        {conteudo(cena, hora)}
      </section>
      {entra === "regua" ? <div ref={regua} className="ca-passa" style={{ transform: "translateX(-110px)" }} /> : null}
    </>
  );
}

/** embutida: dentro de uma caixa numa página (o Portal da Família, www.escolaamadeus.com); clicar abre em tela cheia. */
export function PlayerCanalA({ roteiro, previa, congelada = null, embutida = false }: { roteiro: RoteiroTv; previa: boolean; congelada?: { cena: number; t: number } | null; embutida?: boolean }) {
  const router = useRouter();
  // a volta: começa pela hora do dia e anda a cada volta (igual à TV de sempre)
  const [volta, setVolta] = useState(0);
  useEffect(() => {
    if (congelada || previa) return;
    const t = setTimeout(() => setVolta(Math.floor(Date.now() / 300000)), 0);
    return () => clearTimeout(t);
  }, [congelada, previa]);
  const cenas = useMemo(() => daVolta(roteiro, volta, previa || !!congelada), [roteiro, volta, previa, congelada]);
  const [atual, setAtual] = useState(congelada ? Math.min(congelada.cena, Math.max(0, cenas.length - 1)) : 0);
  const [saindo, setSaindo] = useState<number | null>(null);
  const [agora, setAgora] = useState<Date | null>(null);
  const [escala, setEscala] = useState(0);
  const [cheia, setCheia] = useState(false);
  const [frase, setFrase] = useState(0);
  const raiz = useRef<HTMLDivElement>(null);

  // o palco de 1920x1080 encolhe para caber na tela
  useLayoutEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const ajusta = () => setEscala(Math.min(el.clientWidth / 1920, el.clientHeight / 1080));
    ajusta();
    const ro = new ResizeObserver(ajusta);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const tique = () => setAgora(new Date());
    tique();
    const t = setInterval(tique, 15000);
    return () => clearInterval(t);
  }, []);

  // as frases do rodapé (as mesmas da faixa de notícias do gerenciador) se revezam, uma a cada 8 s
  const frases = roteiro.rodape?.length ? roteiro.rodape : RODAPE_PADRAO;
  useEffect(() => {
    if (frases.length < 2) return;
    const t = setInterval(() => setFrase((f) => f + 1), 8000);
    return () => clearInterval(t);
  }, [frases.length]);

  // congelada (?cena=3&t=5): para a cena 3 no segundo 5, para conferir
  useEffect(() => {
    if (!congelada) return;
    const r = setTimeout(() => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = congelada.t * 1000; }), 300);
    return () => clearTimeout(r);
  }, [congelada, atual]);

  // sem nenhuma cena (banco estava fora do ar): pede o roteiro de novo a cada minuto
  useEffect(() => {
    if (cenas.length || congelada) return;
    const t = setInterval(() => router.refresh(), 60000);
    return () => clearInterval(t);
  }, [cenas.length, router, congelada]);

  // anda o roteiro; no fim da volta pede o roteiro novo
  useEffect(() => {
    if (!cenas.length || congelada) return;
    const c = cenas[Math.min(atual, cenas.length - 1)];
    const t = setTimeout(() => {
      setSaindo(atual);
      setTimeout(() => setSaindo(null), 1300);
      if (atual + 1 >= cenas.length) {
        router.refresh();
        setAtual(0);
        setVolta((v) => v + 1);
      } else setAtual(atual + 1);
    }, c.segundos * 1000);
    return () => clearTimeout(t);
  }, [atual, cenas, router, congelada]);

  const hora = agora?.getHours() ?? 8;
  const cenaSaindo = saindo !== null ? cenas[saindo] : undefined;
  const entra = saindo !== null && cenas[atual] ? passagemDe(cenaSaindo, cenas[atual]) : null;

  return (
    <div
      ref={raiz}
      className={`ca-tela ${cheia ? "cheia" : ""} ${previa ? "previa" : ""} ${embutida ? "embutida" : ""}`}
      onClick={() => {
        if (previa) return;
        const alvo = embutida ? raiz.current : document.documentElement;
        alvo?.requestFullscreen?.().then(() => setCheia(!embutida)).catch(() => null);
      }}
    >
      {escala > 0 && (
        <div id="ca-palco" style={{ left: "50%", top: "50%", transformOrigin: "center", transform: `translate(-50%, -50%) scale(${escala})` }}>
          {cenas.map((c, i) => (i === atual || i === saindo ? (
            <CenaCanalA key={`${roteiro.atualizado}:${c.chave}:${i === atual ? volta : "sai"}`} cena={c} hora={hora} entra={i === atual ? entra : null} sai={i === saindo} saiMergulho={i === saindo && entra === "mergulho"} />
          ) : null))}
          {/* sem as barrinhas do alto (Pedro, 01/12/2026: "não gosto desses traços em cima") */}
          <footer id="ca-rodape">
            <div className="h">{agora ? agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : ""}</div>
            <div className="d">
              {agora ? `${DIAS[agora.getDay()]}, ${agora.toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}` : ""}
              <small key={frase}>{frases[frase % frases.length]}</small>
            </div>
            <div id="ca-marca">
              CANAL A
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-amadeus-negativa.png" alt="Centro Educacional Amadeus" />
            </div>
          </footer>
        </div>
      )}
    </div>
  );
}
