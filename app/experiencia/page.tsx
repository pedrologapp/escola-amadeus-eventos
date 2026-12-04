import { redirect } from "next/navigation";

/**
 * Experiência Amadeus: edições encerradas (30/11/2026). Desde 04/12/2026 o link da bio do Instagram é /contato
 * (pedido do Pedro); quem abre o link antigo cai lá. O formulário antigo continua em ./inscricao.tsx, sem uso.
 */
export default function ExperienciaPage() {
  redirect("/contato");
}
