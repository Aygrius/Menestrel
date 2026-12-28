# Retratos do Salão do Herói (ChatGPT)

Pedido do usuário (27/12/2026): "Faça você mesmo, e salve o progresso para continuar
outro dia se o crédito do chatgpt acabar." Meta: 72 retratos (6 raças × 2 gêneros ×
6 profissões), 2:3, gerados no ChatGPT do usuário pelo Chrome. Rodada atual: os 12
humanos. As outras raças só depois, com lista mostrada antes.

## Como continuar

1. Abrir https://chatgpt.com/ numa conversa nova (uma por retrato).
2. Enviar o texto-base com [QUEM] e [FIGURINO] do próximo item ☐ da lista.
3. Conferir: vertical 2:3, cintura para cima, rosto para quem olha, fundo escuro liso,
   sem texto nem moldura. Até 3 correções; se não acertar, marcar ↻ e seguir.
4. Abrir a imagem e baixar (seta no alto à direita; vai para Downloads).
5. Rodar `node scripts/retrato-salao.cjs "<png baixado>" <raça>-<gênero>-<profissão>`:
   converte para `public/retratos/` (1024×1536, webp 86), acrescenta a chave em
   `SALAO_RETRATOS` (`src/08-personagens/personagens.jsx`) e marca ✔ aqui.
6. Se o ChatGPT avisar que o limite de imagens acabou, PARAR e anotar
   a data e o item em que parou.

## Texto-base

Crie uma imagem. Pintura a óleo realista, retrato de personagem de RPG de fantasia
medieval, formato vertical 2:3. [QUEM], por volta dos 30 anos, enquadrado da cintura
para cima, corpo levemente em três quartos e o rosto voltado para quem olha, expressão
firme e serena. [FIGURINO]. Luz quente de vela ou fogueira vinda do alto à esquerda,
sombras profundas, pinceladas visíveis, paleta de couro, bronze e ouro velho. Fundo
escuro, liso e uniforme, quase preto acastanhado, sem cenário e sem manchas claras,
escurecendo até as bordas. A cabeça ocupa o terço superior, com uma pequena folga
acima; a figura fica centralizada. Sem texto, sem moldura, sem assinatura, sem marca
d'água.

[QUEM]: "Um homem humano, ladino" / "Uma mulher humana, guerreira" (com "enquadrada").

## Figurinos

- Guerreiro: Veste armadura de couro e cota de malha gastas pelo uso, com um manto escuro sobre um ombro; o punho de uma espada aparece junto à cintura
- Ladino: Veste couro escuro justo, com o capuz baixado sobre os ombros; o punho de uma adaga aparece junto à cintura
- Sacerdote: Veste túnica clara com sobreveste bordada e um símbolo sagrado de bronze ao peito
- Mago: Veste um manto longo de lã escura com bordas bordadas; um livro antigo vai preso ao cinto
- Rastreador: Veste gibão de couro e capa verde-musgo, com uma aljava ao ombro e a ponta de um arco aparecendo atrás
- Bardo: Veste gibão de veludo vinho com a gola aberta e leva um alaúde a tiracolo

## Lista (✔ feito · ⬇ gerado, falta converter · ☐ falta · ↻ refazer)

✔ humano-masculino-guerreiro (27/12, aprovado pelo usuário)
✔ humano-masculino-ladino (27/12)
✔ humano-masculino-sacerdote (27/12)
✔ humano-masculino-mago (28/12)
✔ humano-masculino-rastreador (28/12)
✔ humano-masculino-bardo (28/12)
✔ humano-feminino-guerreiro (28/12)
✔ humano-feminino-ladino (28/12)
✔ humano-feminino-sacerdote (28/12)
✔ humano-feminino-mago (28/12)
✔ humano-feminino-rastreador (28/12)
✔ humano-feminino-bardo (28/12)

## Diário

- 27/12/2026: guerreiro, ladino e sacerdote feitos. Depois do sacerdote o ChatGPT (conta
  gratuita) avisou: limite de criação de imagens atingido, volta em **28/12 às 12:19**.
  Saíram 3 imagens no dia. Próximo: **humano-masculino-mago**.
- 28/12/2026: mago, rastreador e bardo gerados (conversas "Criar retrato de mago / de rastreador /
  de bardo" no ChatGPT). O usuário escolheu o Browser 1, que fica em OUTRO computador: os três PNG
  estão na pasta Downloads de lá, não nesta máquina. Falta trazê-los (ou baixar de novo das
  conversas, pelo navegador desta máquina) e rodar `node scripts/retrato-salao.cjs` para cada um.
  Depois do bardo o limite bateu de novo: volta em **29/12 às 15:57**. Saíram 3 imagens no dia.
  Próximo: **humano-feminino-guerreiro** (o pedido já foi enviado e recusado pelo limite; reenviar).

## Elfo florestal (estilo novo, 28/12)

✔ elfo-florestal-masculino-guerreiro (28/12)
✔ elfo-florestal-masculino-ladino (28/12)
✔ elfo-florestal-masculino-sacerdote (28/12) — Druida elfo no santuário florestal.png
✔ elfo-florestal-masculino-mago (28/12) — Mago Élfico na Biblioteca Encantada.png
✔ elfo-florestal-masculino-rastreador (28/12) — Arqueiro Élfico na Floresta Chuvosa.png
✔ elfo-florestal-masculino-bardo (28/12) — Bardo Élfico ao Som da Flauta.png
✔ elfo-florestal-feminino-guerreiro (28/12) — Guerreira élfica entre névoa e folhagens.png
✔ elfo-florestal-feminino-ladino (28/12) — Elfa Ladina no Mercado ao Entardecer.png
✔ elfo-florestal-feminino-sacerdote (28/12) — Elfa Sacerdotisa sob Vitrais Dourados.png
✔ elfo-florestal-feminino-mago (28/12) — Feiticeira Élfica e o Arco de Âmbar.png
✔ elfo-florestal-feminino-rastreador (28/12) — Batedora Élfica na Floresta Nevada.png
✔ elfo-florestal-feminino-bardo (28/12) — Elfa Barda ao Luar no Lago.png

## Anão (estilo novo, 28/12)

✔ anao-masculino-guerreiro (28/12) — Guerreiro Anão com Fivela Octogonal.png
✔ anao-masculino-ladino (28/12) — Anão Arrombador no Cofre Dourado.png
✔ anao-masculino-sacerdote (28/12) — Sacerdote Anão do Martelo Dourado.png
✔ anao-masculino-mago (28/12) — Mago Anão e a Runa Luminosa.png
✔ anao-masculino-rastreador (28/12) — Batedor Anão nas Montanhas Nevadas.png
✔ anao-masculino-bardo (28/12) — Bardo anão brindando na taverna encantada.png
✔ anao-feminino-guerreiro (28/12) — Guerreira anã diante da fortaleza nevada.png
✔ anao-feminino-ladino (28/12) — A Ladina da Taverna.png
✔ anao-feminino-sacerdote (28/12) — Paladina anã oferecendo ajuda.png
✔ anao-feminino-mago (28/12) — Anã dos Cristais Flamejantes.png
✔ anao-feminino-rastreador (28/12) — Anã Guardiã da Floresta Crepuscular.png
✔ anao-feminino-bardo (28/12) — Barda Anã na Taverna Dourada.png
✔ anao-feminino-rastreador e anao-feminino-bardo (28/12) — linhas acima; anão completo (12).

## Estilo novo (28/12) — como continuar depois de uma queda

O texto-base e a lista do alto do arquivo são do estilo antigo (óleo, fundo liso) e NÃO valem mais.
São 96 retratos (8 raças × 2 gêneros × 6 profissões). Prontos: humano, elfo florestal e anão (36).
Faltam: meio-elfo, meio-orc, elfo dourado, elfo sombrio, pequenino (e a 8ª raça de `SALAO_RETRATOS`).
O primeiro de cada raça/gênero vai para o usuário aprovar antes de registrar; o resto segue o modelo.

Molde do pedido (um por conversa nova em https://chatgpt.com/, ChatGPT Plus):
"Crie uma imagem. Retrato de personagem de RPG de fantasia medieval, realismo cinematográfico, quase
fotográfico, com textura fina de pele, cabelo e tecido, formato vertical 2:3. [QUEM: raça, idade,
corpo, rosto, cabelo]; enquadrado da cintura para cima, em três quartos, [POSE E OBJETOS]; [OLHAR];
expressão [IDEIA DA PROFISSÃO]. Veste [FIGURINO]. Pequenos detalhes que dão identidade: [4 DETALHES].
Ao fundo, bem desfocado, [CENÁRIO DA PROFISSÃO]. [LUZ], o rosto bem iluminado; cores naturais. Pouca
profundidade de campo, a figura nítida e centralizada, o rosto grande e legível no terço superior com
uma pequena folga acima. Personagem original, sem semelhança com ator ou pessoa real. Uma única
imagem. Sem texto, sem moldura, sem assinatura, sem marca d'água, sem símbolos em forma de cruz ou
cata-vento."

Ideias: Guerreiro corajoso/valente · Ladino suspeito/furtivo · Sacerdote religioso/caridoso (alterna
traje cerimonial e cavaleiro de armadura pesada) · Rastreador caçador/bárbaro · Bardo
inteligente/famoso · Mago poderoso/feiticeiro. Variar olhar, tons e pose entre masculino e feminino.

Depois de gerar: clicar na imagem, conferir símbolos (fivelas, runas, bordados), baixar pela seta do
alto à direita e rodar `node scripts/retrato-salao.cjs "<png de Downloads>" <chave>`, anotando aqui.
Os pedidos já enviados ficam nas conversas do ChatGPT ("Retrato de ...").

## Meio-elfo (estilo novo)

✔ meio-elfo-masculino-guerreiro (28/12, aprovado) — Guerreiro Élfico ao Amanhecer.png
✔ meio-elfo-masculino-ladino (28/12) — Ladino na Aléia Medieval Nebulosa.png
✔ meio-elfo-masculino-sacerdote (28/12) — Cavaleiro Élfico no Pátio do Mosteiro.png (2ª versão: orelha e rebites corrigidos)
✔ meio-elfo-masculino-mago (28/12) — Mago Élfico e Orbe Celestial.png
✔ meio-elfo-masculino-rastreador (28/12) — Caçador Élfico ao Pôr do Sol.png
✔ meio-elfo-masculino-bardo (28/12) — Bardo Renascentista com Alaúde e Pena.png
✔ meio-elfo-feminino-guerreiro (28/12, aprovado) — Cavaleira Élfica sob Céus de Batalha.png
✔ meio-elfo-feminino-ladino (28/12) — Ladra Élfica sob o Luar.png
✔ meio-elfo-feminino-sacerdote (28/12) — Sacerdotisa do Luar e da Luz Dourada.png
✔ meio-elfo-feminino-mago (28/12) — Maga do Fogo sob a Tempestade.png
✔ meio-elfo-feminino-bardo (28/12) — Barda Élfica no Festival da Vila.png
✔ meio-elfo-feminino-rastreador (28/12) — Caçadora Élfica na Floresta Outonal.png

## Meio-orc (estilo novo)

✔ meio-orc-masculino-guerreiro (28/12, aprovado) — Guerreiro orc ao amanhecer savait.png
Pedido do usuário para os próximos meio-orcs: "armaduras e armas mais gastas, e com mais aspecto de sujo, algo sutil."
