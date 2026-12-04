import type { Metadata } from "next";
import Image from "next/image";
import localFont from "next/font/local";
import { BookOpen, CalendarCheck, MapPin, MessageCircle } from "lucide-react";
import { CONTATO, ESPORTES, PROGRAMAS, SEGMENTOS } from "@/lib/folder-config";

const letra = localFont({ src: [{ path: "../../lib/fontes/arquivos/caveat-600-700.woff2", weight: "600 700", style: "normal" }] });
const serifa = localFont({ src: [{ path: "../../lib/fontes/arquivos/fraunces-600-700-italic.woff2", weight: "600 700", style: "italic" }, { path: "../../lib/fontes/arquivos/fraunces-600-700.woff2", weight: "600 700", style: "normal" }] });

export const metadata: Metadata = {
  title: "Centro Educacional Amadeus · fale com a escola",
  description: "30 anos de escola em São Gonçalo do Amarante. Educação Infantil, Fundamental 1 e 2. Fale com a gente pelo WhatsApp.",
  openGraph: {
    title: "Centro Educacional Amadeus · fale com a escola",
    description: "30 anos de escola. Educação Infantil, Fundamental 1 e 2. Fale com a gente pelo WhatsApp.",
    images: [{ url: "https://eventos.escolaamadeus.com/logo-amadeus.png" }],
    type: "website",
  },
};

/**
 * Link da bio do Instagram (04/12/2026, Pedro): "um site de link para as pessoas entrarem em contato direto com a Amadeus",
 * com o folder digital resumido. Antes a bio levava a /experiencia, que agora redireciona para cá.
 * O folder completo, sem valores, continua em /conheca. Nada de valores nem nome de aluno aqui.
 */
const wa = (texto: string) => `https://wa.me/${CONTATO.whatsapp}?text=${encodeURIComponent(texto)}`;
const NOMES_PROGRAMAS: Record<string, string> = { "Bilíngue - Evolutive English at School": "Bilíngue (Evolutive)" };

export default function ContatoPage() {
  return (
    <main className="min-h-screen overflow-x-hidden bg-[#FAF7F0] px-4 pb-12 pt-6">
      <div className="mx-auto max-w-md">
        <div className="flex flex-col items-center text-center">
          <Image src="/folder/marca-30-anos.png" alt="Centro Educacional Amadeus, 30 anos" width={84} height={92} priority />
          <h1 className={`${serifa.className} mt-3 text-[28px] font-bold leading-tight text-[#1B3B7C]`}>
            Centro Educacional <i>Amadeus</i>
          </h1>
          <p className={`${letra.className} mt-1 text-[22px] font-bold leading-tight text-[#1B3B7C]`}>
            <span className="bg-[linear-gradient(transparent_55%,#FFD66B_55%)]">30 anos de escola</span> em São Gonçalo do Amarante
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-3">
          <a href={wa("Olá! Vim pelo Instagram e gostaria de falar com a escola.")} target="_blank" rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-2xl bg-[#25D366] py-4 text-base font-bold text-white shadow-sm">
            <MessageCircle className="size-5" /> Falar com a escola pelo WhatsApp
          </a>
          <a href={wa("Olá! Vim pelo Instagram e gostaria de agendar uma visita para conhecer a escola.")} target="_blank" rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-2xl border-2 border-[#1B3B7C] bg-white py-3.5 text-base font-bold text-[#1B3B7C]">
            <CalendarCheck className="size-5" /> Agendar uma visita
          </a>
        </div>

        <section className="mt-9">
          <p className="text-[11px] font-bold tracking-[0.2em] text-[#B07A12]">QUEM SOMOS</p>
          <p className="mt-2 text-[15px] leading-relaxed text-[#3E4A61]">
            Uma escola com três décadas de história, que acompanha cada criança <b className="text-[#1B3B7C]">dos 2 aos 14 anos</b>, do primeiro dia na Educação Infantil até o 9º ano.
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {SEGMENTOS.map((s) => (
              <div key={s.id} className="rounded-2xl bg-white p-3 text-center shadow-sm">
                <b className="block text-[13px] leading-tight text-[#1B3B7C]">{s.nome}</b>
                <span className="mt-1 block text-xs text-[#5b6478]">{s.idade}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-8">
          <p className="text-[11px] font-bold tracking-[0.2em] text-[#B07A12]">O QUE A CRIANÇA VIVE AQUI</p>
          <div className="mt-3 flex flex-col gap-2.5">
            {PROGRAMAS.map((p) => (
              <div key={p.nome} className="flex items-center gap-3 rounded-2xl bg-white p-2.5 shadow-sm">
                {p.foto && <Image src={p.foto.src} alt="" width={64} height={64} className="size-16 shrink-0 rounded-xl object-cover" />}
                <div>
                  <b className="block text-[15px] text-[#1B3B7C]">{NOMES_PROGRAMAS[p.nome] ?? p.nome}</b>
                  <span className="text-xs text-[#5b6478]">{p.nota}</span>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[15px] leading-relaxed text-[#3E4A61]">
            E esporte na escola: <b className="text-[#1B3B7C]">{ESPORTES.map((e) => e.nome).join(", ").replace(/, ([^,]*)$/, " e $1")}</b>.
          </p>
        </section>

        <a href="/conheca" target="_blank" className="mt-8 flex items-center gap-4 rounded-3xl bg-[#1B3B7C] p-5 text-white shadow-sm">
          <BookOpen className="size-8 shrink-0 text-[#FFC21C]" />
          <span>
            <b className="block text-lg">Ver o folder completo</b>
            <span className="text-sm text-white/80">As etapas, o material, os projetos, os esportes e os espaços.</span>
          </span>
        </a>

        <a href="/comochegar" target="_blank" className="mt-4 flex items-center gap-3 rounded-3xl border-2 border-dashed border-[#1B3B7C]/40 p-5">
          <MapPin className="size-6 shrink-0 text-[#1B3B7C]" />
          <span className="text-sm text-[#3E4A61]">
            <b className="block text-[#1B3B7C]">Centro Educacional Amadeus</b>
            Av. Benedito Santana, 09 · Amarante, São Gonçalo do Amarante
            <span className="mt-1 block font-bold text-[#1B3B7C] underline">Como chegar</span>
          </span>
        </a>
      </div>
    </main>
  );
}
