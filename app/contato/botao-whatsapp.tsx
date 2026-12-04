"use client";

import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { CONTATO } from "@/lib/folder-config";

const LINK = `https://wa.me/${CONTATO.whatsapp}?text=${encodeURIComponent("Olá! Vim pelo Instagram e gostaria de falar com a escola.")}`;

/** Botão do WhatsApp que aparece quando a pessoa sai da capa do folder e fica no pé da tela enquanto ela rola. */
export function BotaoWhatsApp() {
  const [visivel, setVisivel] = useState(false);
  useEffect(() => {
    const ver = () => setVisivel(window.scrollY > window.innerHeight * 0.6);
    ver();
    window.addEventListener("scroll", ver, { passive: true });
    return () => window.removeEventListener("scroll", ver);
  }, []);
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 transition-all duration-300"
      style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom))", opacity: visivel ? 1 : 0, transform: visivel ? "translateY(0)" : "translateY(24px)" }}
      aria-hidden={!visivel}
    >
      <a
        href={LINK}
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={visivel ? 0 : -1}
        className={`${visivel ? "pointer-events-auto" : ""} flex w-full max-w-sm items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 py-3.5 text-base font-bold text-white shadow-[0_8px_24px_rgba(0,0,0,0.35)]`}
      >
        <MessageCircle className="size-5" /> Falar com a gente no WhatsApp
      </a>
    </div>
  );
}
