import type { RoteiroTv } from "@/lib/tv";

/**
 * Roteiro de exemplo do Canal A: as telas que nem todo dia aparecem (tempo, aniversariantes, avisos, recados, agenda,
 * fotos, conquistas, equipe, programação, QR), com dados inventados, só para conferir o desenho no PC.
 * Abre com /tv?visual=canal-a&exemplo=1 e nunca funciona no ar (a página só aceita fora de produção).
 */
const QR = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9" shape-rendering="crispEdges"><path fill="#0A2A6B" d="M0 0h3v3H0zM6 0h3v3H6zM0 6h3v3H0zM4 1h1v2H4zM3 4h2v1H3zM6 4h1v2H6zM4 6h2v1H4zM7 7h2v2H7zM5 8h1v1H5z"/></svg>`;
const dia = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function roteiroExemplo(): RoteiroTv {
  const seg = new Date();
  const ate2a = (seg.getDay() + 6) % 7; // quantos dias desde a segunda-feira
  const cenas: [string, Record<string, unknown>, number?][] = [
    ["saudacao", { comemoracao: { titulo: "Dia Nacional do Samba", icone: null }, evento: false }],
    ["saudacao", { comemoracao: { titulo: "Feira de Conhecimentos", icone: null, texto: "Hoje a escola inteira mostra o que aprendeu." }, evento: true }],
    ["tempo", { ceu: "Sol com algumas nuvens", icone: "sol", max: 31, min: 25, chuva: 30, dica: "Dia quente: leve a garrafinha de água!" }],
    ["aniversariantes", { pessoa: { nome: "Maria Clara Fernandes", turma: "3º ano", quando: null } }],
    ["aniversariantes", { pessoa: { nome: "João Pedro Medeiros de Albuquerque", turma: "5º ano", quando: "sábado" } }],
    ["avisos", { titulo: "Reunião de pais e mestres", texto: "Quinta-feira, às 18h30, no auditório. Contamos com *todas as famílias*." }],
    ["recados", { lista: [{ texto: "Sexta-feira é dia de *fardamento completo*", icone: null }, { texto: "Tragam a garrafinha de água todos os dias", icone: null }, { texto: "A biblioteca abre no recreio", icone: null }] }],
    ["recados", { lista: [{ texto: "Amanhã é dia de trazer o livro da biblioteca", icone: null }] }],
    ["evento", { nome: "Cantata de Natal", data: dia(3), local: "Quadra da escola" }],
    ["evento", { nome: "Feira de Conhecimentos", data: dia(0), local: "Em todas as salas" }],
    ["contagem", { nome: "Férias de fim de ano", data: dia(17) }],
    ["promo", { prazo: dia(9), qr: QR }],
    ["agenda", { dias: [0, 1, 2, 3, 4].map((k) => ({ data: dia(k - ate2a), itens: [["Simulado do 9º ano"], ["Aula de campo do 4º ano", "Reunião de pais"], [], ["Ensaio da Cantata"], ["Cantata de Natal", "Entrega dos boletins"]][k] })) }],
    ["sabia", { texto: "Qual é o único pássaro que voa para trás? O beija-flor." }],
    ["sabia", { texto: "A feira tem *42 trabalhos* feitos pelos alunos.", evento: true }],
    ["tela", { formato: "programacao", titulo: "Feira de Conhecimentos", linhas: [{ hora: "8h", texto: "Abertura" }, { hora: "9h", texto: "Visita às salas" }, { hora: "10h30", texto: "Apresentações" }] }, 12],
    ["fotos", { legenda: "Dia das Crianças", imagens: ["/tv/fundos/matriculas.jpg", "/tv/videos/amadeus-manifesto.jpg"], turmas: ["4º ano", "Infantil"] }, 9],
    ["conquistas", { titulo: "Campeões do torneio de caratê", texto: "Nossos alunos trouxeram *oito medalhas* para casa.", imagem: "/tv/videos/amadeus-manifesto.jpg" }],
    ["conquistas", { titulo: "1º lugar na Olimpíada de Matemática", texto: "Parabéns ao 7º ano!", imagem: null }],
    ["equipe", { nome: "Ana Lúcia Costa", funcao: "Professora do Infantil", imagem: "/tv/canal-a/foto-sala.jpg" }],
    ["qr", { folder: QR, pesquisa: QR }],
    ["promo", { prazo: null, qr: QR }],
  ];
  return {
    hoje: dia(0),
    atualizado: "exemplo",
    rodape: ["Matrículas 2027 abertas", "30 anos educando para a vida"],
    cenas: cenas.map(([id, dados, s], i) => ({ id, chave: `exemplo:${i}`, segundos: s ?? 12, dados })),
  };
}
