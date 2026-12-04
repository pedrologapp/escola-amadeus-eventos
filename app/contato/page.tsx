import type { Metadata } from "next";

import EmBreve from "@/components/em-breve";
import { METADATA_EM_BREVE, PAGINAS_LIBERADAS } from "@/lib/liberacao";

import FolderCliente from "../folder/folder-cliente";
import { BotaoWhatsApp } from "./botao-whatsapp";

/**
 * Link da bio do Instagram (04/12/2026, Pedro): abre direto o folder completo, sem valores (o mesmo de /conheca),
 * e quando a pessoa sai da capa aparece no pé da tela o botão "Falar com a gente no WhatsApp".
 * Antes a bio levava a /experiencia, que agora redireciona para cá.
 */
const METADATA_CONTATO: Metadata = {
  title: "O que nós somos! · Centro Educacional Amadeus",
  description: "Conheça o Amadeus em cinco minutos e fale com a escola pelo WhatsApp.",
  openGraph: {
    title: "O que nós somos! · Centro Educacional Amadeus",
    description: "Trinta anos de escola em um folder digital. Conheça e fale com a gente pelo WhatsApp.",
    type: "website",
  },
};

export const metadata: Metadata = PAGINAS_LIBERADAS ? METADATA_CONTATO : METADATA_EM_BREVE;

export const revalidate = 3600;

export default function ContatoPage() {
  if (!PAGINAS_LIBERADAS) return <EmBreve />;
  return (
    <>
      <FolderCliente semValores />
      {/* espaço no fim para o botão fixo não cobrir o último bloco do folder */}
      <div className="h-24 bg-[#05060C]" aria-hidden />
      <BotaoWhatsApp />
    </>
  );
}
