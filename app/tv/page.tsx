import { roteiroDoDia } from "@/lib/tv";
import { PlayerTv } from "../admin/tv/player";
import { PlayerCanalA } from "../admin/tv/canal-a";
import { roteiroExemplo } from "../admin/tv/canal-a-exemplo";

/**
 * TV Amadeus aberta (www.escolaamadeus.com/tv, Pedro 12/11/2026): a TV da recepção abre direto, sem login,
 * já ocupando a tela inteira.
 * (12/11/2026, à noite) Pedro: "deixe com os aniversariantes por enquanto, vou ajustar isso depois". A recepção passa
 * o roteiro completo, com os aniversariantes (nome e turma), mesmo o endereço sendo aberto. Pendente: trocar por um
 * link com chave só para a TV da recepção. O Portal da Família (escolaamadeus.com) continua sem nomes (roteiroPublico).
 *
 * (01/12/2026) O visual novo, Canal A (docs/tv-canal-a.md), liga com ?visual=canal-a; sem isso, passa a TV de sempre.
 * Quando o Pedro aprovar, a troca é só tornar o Canal A o padrão aqui. Fora do ar (no PC), ?cena=3&t=5 congela a
 * cena 3 no segundo 5, para conferir, e ?exemplo=1 passa as telas que nem todo dia aparecem, com dados inventados.
 */
export const metadata = { title: "TV Amadeus", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function TvPublica({ searchParams }: { searchParams: Promise<{ visual?: string; cena?: string; t?: string; exemplo?: string }> }) {
  const { visual, cena, t, exemplo } = await searchParams;
  const noPc = process.env.NODE_ENV !== "production";
  const roteiro = noPc && exemplo && visual === "canal-a" ? roteiroExemplo() : await roteiroDoDia();
  if (visual !== "canal-a") return <PlayerTv roteiro={roteiro} previa={false} />;
  const congelada = cena && noPc ? { cena: Math.max(0, Number(cena) - 1), t: Number(t ?? 6) } : null;
  return <PlayerCanalA roteiro={roteiro} previa={false} congelada={congelada} />;
}
