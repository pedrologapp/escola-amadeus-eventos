# Canal A: o guia visual da TV do Amadeus

Aprovado pelo Pedro em 01/12/2026 ("Amei!"), a partir da proposta V2-B (`TV Arboria/testes/tv-reels/v2-b.html`).
Toda tela nova da TV segue este guia, sem precisar perguntar. O código fica em `app/admin/tv/canal-a.tsx` e `canal-a.css`.

## A ideia em uma frase
A TV é um Reels da escola, e não um slide: cartazes de cor cheia, uma ideia por tela, letra gigante, e um assunto que vira o outro.

## 1. Assinatura
- O nome da TV é **Canal A**. Ele aparece sempre **ao lado da logo oficial** do Centro Educacional Amadeus (`/logo-amadeus-negativa.png`).
- A logo da escola não muda, não é redesenhada e não é cortada. O Canal A nunca aparece sozinho.

## 2. A grade de toda tela (1920 x 1080)
- **No alto:** nada. Sem barrinhas de Stories nem traços (Pedro, 01/12/2026: "não gosto desses traços em cima").
- **Rótulo:** pequeno, na letra larga, com um traço embaixo, no canto de cima à esquerda ("Você sabia?", "Próximo evento").
- **Uma frase ou um número grande:** é o que a pessoa lê de longe. Só um por tela.
- **Um apoio:** uma linha na letra fina (a data, a turma, o lugar). No máximo mais uma nota curta.
- **Rodapé (120 px, sempre igual):** a hora grande à esquerda; a data e a frase da escola ("Matrículas 2027 abertas", que gira); Canal A e a logo à direita.
- Quem passa pela recepção tem de entender a tela em 2 segundos.

## 3. Cores
Cada tela tem **uma cor cheia** de fundo. Telas vizinhas, de preferência, com cores diferentes.

| Cor | Código | Quando usar |
|---|---|---|
| Marinho | `#0A2A6B` | A base: avisos, desafio, agenda, programação, matrículas, encerramento |
| Amarelo | `#FBB10E` | O que é quente e alegre: aniversário, "Você sabia?" |
| Branco | `#F7F3EE` | Datas e informação: evento, contagem, tempo, recados, palavra do dia |
| Azul vivo | `#0A5FC4` | Boas-vindas e gente: saudação, frase do dia, nossa equipe |
| Noite | `#06122E` | Rodapé, formatura, "quem mudou o mundo", fotos e vídeos |
| Céu | `#8EC5FF` | Só no texto de apoio, em cima de marinho ou noite |

- **O destaque** é sempre por cor: amarelo em fundo escuro, azul vivo em fundo branco, branco em fundo amarelo.
- Amarelo quer dizer "olhe aqui": a resposta, o número, a palavra que importa.

## 4. Letras
| Letra | Arquivo | Papel |
|---|---|---|
| A forte (Ralton) | `/fonts/marca/ralton-black.otf` | A frase grande e os números |
| A larga (Scrib Sans) | `/fonts/marca/scrib-sans.otf` | Rótulos, notas curtas e "Canal A" |
| A fina (Fraunces itálica) | `/fonts/Fraunces-500-italic.woff` | O apoio, as frases de pessoas e o "Parabéns!" |
| A de texto (DM Sans) | `/fonts/tv/dm-sans-var.woff2` | Listas e a frase do rodapé |

- No máximo três letras por tela.
- **Tamanho mínimo:** frase grande com 100 px ou mais (nunca menos de 54); apoio com 54 px ou mais; rótulo com 28 px; item de lista com 40 px ou mais.
- Se a frase não couber, a letra diminui sozinha até caber. Nada é cortado e nada encosta em nada.

## 5. Fotos
- **Fotos da escola** (alunos, sala, palco): em **azul** (dois tons, do noite ao azul-claro), ocupando a lateral direita da tela, ao lado do texto. Nunca atrás do texto. Ficam em `public/tv/canal-a/`.
- **Pessoas famosas** ("quem mudou o mundo"): em **preto e branco**, na lateral esquerda.
- **Fotos de evento e conquistas** que a equipe envia: com as cores de verdade. O álbum ocupa a tela inteira; a conquista aparece inteira, sem cortar.
- Nada de foto que mostre bairro simples demais ou luxo.

## 6. Fundos
- Nunca só a cor lisa: toda tela tem os **raios do brasão**, tom sobre tom, saindo do canto da logo (embaixo, à direita).
- Elementos de escola entram como desenho de apoio: a régua com tracinhos (embaixo da tela, na agenda, no tempo do desafio).

## 7. Passagens (de uma tela para a outra)
- **O facho** (a padrão): a luz sai da logo e varre a tela, acendendo a cor nova.
- **O mergulho:** depois de uma tela de número (desafio, contagem, evento, tempo), a câmera entra na tela e a cor nova toma tudo.
- **A régua:** antes de uma lista (agenda, programação, recados), uma régua amarela atravessa a tela.
- Dentro da tela, nada entra pronto: a frase chega, o número desce como contador, o traço se risca.

## 8. O farol é tempero
Só em momento de revelação, nunca em toda tela:
- **acende a resposta** do Desafio (a luz sai da logo quando o tempo acaba);
- vira **holofote** no Parabéns e na Formatura, com confete e a velinha que acende.

## 9. Proibido
- Fundo, pílula ou círculo atrás de palavra. Destaque é com cor e traço.
- Linhas de caderno atrás de texto. Se houver linha, a palavra fica em cima dela.
- Contorno fraco de letra competindo com o texto, e palavra pela metade parada na tela.
- "Slide" que só entra e sai. Toda troca é uma das três passagens.
- Mais de uma ideia por tela, texto longo ou rolagem.
- Data sem o dia por extenso: sempre "Terça-feira, 1 de dezembro", nunca "Terça" nem "01/12" sozinho (na agenda, o dia da semana vem junto).
- Nome de aluno só com o primeiro nome: sempre nome e sobrenome.
- Efeito pesado: a TV é modesta. Só mexer, crescer, aparecer e recortar; sem 3D e sem desfoque em tela cheia.
- Tailwind e CSS muito novo na tela da TV (o navegador dela pode ser antigo).

## Como ver
- No ar, o visual novo abre com `/tv?visual=canal-a`. Sem isso, passa a TV de sempre, até o Pedro aprovar a troca.
- No PC: `?cena=3&t=5` para a cena 3 no segundo 5, e `?exemplo=1` passa as telas que nem todo dia aparecem, com dados inventados.
