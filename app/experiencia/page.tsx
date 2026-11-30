import type { Metadata } from "next";
import Image from "next/image";
import localFont from "next/font/local";
import { BookOpen, MapPin, MessageCircle } from "lucide-react";
import { CONTATO } from "@/lib/folder-config";

const letra = localFont({ src: [{ path: "../../lib/fontes/arquivos/caveat-600-700.woff2", weight: "600 700", style: "normal" }] }); // Caveat, guardada aqui (antes vinha do Google na publicação)
const serifa = localFont({ src: [{ path: "../../lib/fontes/arquivos/fraunces-600-700-italic.woff2", weight: "600 700", style: "italic" }, { path: "../../lib/fontes/arquivos/fraunces-600-700.woff2", weight: "600 700", style: "normal" }] }); // Fraunces, guardada aqui (antes vinha do Google na publicação)

export const metadata: Metadata = {
  title: "Centro Educacional Amadeus",
  description: "Conheça a escola por dentro: as etapas, o material, os projetos e os espaços.",
  openGraph: {
    title: "Centro Educacional Amadeus",
    description: "Conheça a escola por dentro: as etapas, o material, os projetos e os espaços.",
    images: [{ url: "https://eventos.escolaamadeus.com/logo-amadeus.png" }],
    type: "website",
  },
};

/**
 * Experiência Amadeus (06/10/2026): página de inscrição divulgada no post das redes sociais.
 * 30/11/2026 (pedido do Pedro): edições ENCERRADAS; a página não convida mais (sem data, sem inscrição, prévia neutra). A inscrição está em ./inscricao.tsx.
 * Link: eventos.escolaamadeus.com/experiencia. As inscrições caem na lista da Experiência
 * (admin → Rematrícula 2027 → Experiência Amadeus), com origem "inscrição pelo site".
 */
export default function ExperienciaPage() {
  return (
    <main className="min-h-screen overflow-x-hidden bg-[#FAF7F0] px-4 pb-12 pt-5">
      <div className="mx-auto max-w-md">
        <div className="flex items-center gap-3">
          <Image src="/folder/marca-30-anos.png" alt="Centro Educacional Amadeus, 30 anos" width={52} height={57} priority />
          <div>
            <h1 className={`${serifa.className} text-[26px] font-bold leading-tight text-[#1B3B7C]`}>Experiência <i>Amadeus</i></h1>
          </div>
        </div>
        <p className={`${letra.className} mt-3 text-[24px] font-bold leading-tight text-[#1B3B7C]`}>As inscrições foram encerradas.</p>
        <p className="mt-2 text-[15px] leading-relaxed text-[#3E4A61]">
          Obrigado a todas as famílias que vieram viver a Experiência Amadeus com a gente. Quer conhecer a escola? Fale com a gente pelo WhatsApp.
        </p>

        {/* o folder da escola, sem os valores (/conheca) */}
        <a href="/conheca" target="_blank" className="mt-6 flex items-center gap-4 rounded-3xl bg-[#1B3B7C] p-5 text-white shadow-sm">
          <BookOpen className="size-8 shrink-0 text-[#FFC21C]" />
          <span>
            <b className="block text-lg">Conheça a escola por dentro</b>
            <span className="text-sm text-white/80">As etapas, o material, os projetos, os esportes e os espaços.</span>
          </span>
        </a>

        <a href="/comochegar" target="_blank" className="mt-6 flex items-center gap-3 rounded-3xl border-2 border-dashed border-[#1B3B7C]/40 p-5">
          <MapPin className="size-6 shrink-0 text-[#1B3B7C]" />
          <span className="text-sm text-[#3E4A61]">
            <b className="block text-[#1B3B7C]">Centro Educacional Amadeus</b>
            Av. Benedito Santana, 09 · Amarante, São Gonçalo do Amarante
            <span className="mt-1 block font-bold text-[#1B3B7C] underline">Como chegar</span>
          </span>
        </a>
        <a
          href={`https://wa.me/${CONTATO.whatsapp}?text=${encodeURIComponent("Olá! Gostaria de conhecer a escola.")}`}
          target="_blank"
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] py-4 text-base font-bold text-white shadow-sm"
        >
          <MessageCircle className="size-5" /> Falar com a escola pelo WhatsApp
        </a>
      </div>
    </main>
  );
}
