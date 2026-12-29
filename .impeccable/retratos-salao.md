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
✔ meio-orc-masculino-ladino (28/12) — Ladino Orc no Porto Nebuloso.png
(descartado em 28/12: Orc Monge Oferecendo Pão Artesanal.png — monge de hábito; o usuário quer o sacerdote meio-orc como "uma espécie de shaman e bruxo")
✔ meio-orc-masculino-sacerdote (28/12) — Xamã Orca no Ritual do Pântano.png
Meio-orc, direção do usuário (28/12): "O meio-orc sacerdote será uma espécie de shaman e bruxo", "Pois os meio-orcs são levemente menos civilizados" — figurino e cenário rústicos/tribais, equipamento gasto, sujeira sutil.
✔ meio-orc-masculino-mago (28/12) — Orc Xamã com Orbe de Raios.png
✔ meio-orc-masculino-rastreador (28/12) — Guerreiro Orc ao Amanhecer Montanhoso.png
✔ meio-orc-masculino-bardo (28/12) — Músico orc em taverna iluminada pelo fogo.png
✔ meio-orc-feminino-guerreiro (28/12, aprovado) — Guerreira Orc no Acampamento ao Pôr do Sol.png
Meio-orc, direção do usuário (28/12, depois): "O meio orc ladino, pode ser estilo assassino." e "O mago é tipo um bruxo necromante." — vale para os dois gêneros; REFAZER meio-orc-masculino-ladino e meio-orc-masculino-mago nesse tom (os registrados são ladrão de cais e feiticeiro de relâmpago).
✔ meio-orc-feminino-ladino (28/12) — Assassina Orca no Beco Sombrio.png
✔ meio-orc-feminino-sacerdote (28/12) — Xamã Orca e o Caldeirão Espectral.png
✔ meio-orc-feminino-mago (28/12) — Necromante Orca no Cemitério Sombrio.png
✔ meio-orc-feminino-rastreador (28/12) — Caçadora Orca na Floresta ao Amanhecer.png
✔ meio-orc-feminino-bardo (28/12) — Barda orc em taverna medieval.png
✔ meio-orc-masculino-ladino (28/12) — Assassino Orc no Beco Medieval.png
✔ meio-orc-masculino-mago (28/12) — Xamã Orque na Cripta Assombrada.png
Meio-orc COMPLETO (12) em 28/12: ladino e mago masculinos refeitos (assassino, necromante); as versões antigas (Ladino Orc no Porto Nebuloso, Orc Xamã com Orbe de Raios) foram substituídas. Faltam: elfo dourado, elfo sombrio, pequenino — primeiro de cada raça/gênero vai para aprovação.

## Elfo sombrio (estilo novo)

Direção do usuário (28/12): "Faça o elfo-sombrio de forma mais misteriosa, um ser da noite, de pele azul escuro e cinza escuro, cabelo e olhos negro."
⬇ elfo-sombrio-masculino-guerreiro (28/12) — Elfo Negro sob a Lua Azul.png — baixado, NÃO registrado: espera o "sim" do usuário; conversa "Retrato de elfo sombrio".
Usuário (28/12) sobre o elfo sombrio: "Use roupas desgastadas, velhas e surradas."
⬇ elfo-sombrio-masculino-guerreiro 2ª versão (surrada) — Elfo Sombrio nas Ruínas Lunares.png — baixado, NÃO registrado: espera o "sim".
Usuário (28/12): "Os elfos-sombrios não possuem jóias, e sua pele é um pouco mais escura e com tatuagens tribais."
⬇ elfo-sombrio-masculino-guerreiro 3ª versão (sem joias, pele mais escura, tatuagens) — Guerreiro Elfo Negro entre Ruínas Lunares.png — baixado, NÃO registrado: espera o "sim".
✔ elfo-sombrio-masculino-guerreiro (28/12, aprovado, 3ª versão) — Guerreiro Elfo Negro entre Ruínas Lunares.png
Usuário (28/12): "Na versão feminina, quero ela com cabelos brancos e prateados."
Modelo elfo sombrio: pele azul-ardósia bem escura, olhos negros, cabelo negro (homens) / branco-prateado (mulheres), tatuagens tribais abstratas (linhas curvas e pontos), NENHUMA joia, roupas velhas e surradas, cena noturna.
✔ elfo-sombrio-masculino-ladino (28/12) — Ladino Élfico sob a Lua Cheia.png
✔ elfo-sombrio-masculino-sacerdote (28/12) — Guardião Élfico à Luz da Lua.png
✔ elfo-sombrio-masculino-mago (28/12) — Elfo Sombrio e o Orbe Cósmico.png
✔ elfo-sombrio-masculino-rastreador (28/12) — Arqueiro Élfico sob a Lua Cheia.png
✔ elfo-sombrio-masculino-bardo (28/12) — Elfo Sombrio Tocando Harpa sob a Lua.png
Elfo sombrio masculino COMPLETO (6) em 28/12.
✔ elfo-sombrio-feminino-guerreiro (28/12, aprovado) — Guerreira Élfica sob a Lua Azul.png
Pequenino, direção do usuário (28/12): "Eles são semelhantes aos Hobbits de O Senhor dos Anéis." — gente pequena, pés grandes e peludos, cabelo cacheado, vida rural; personagens ORIGINAIS (nada de personagem/ator dos filmes). Primeiro de cada gênero vai para aprovação.
✔ elfo-sombrio-feminino-ladino (28/12) — Ladra Élfica Sob a Lua_gbc.png
✔ elfo-sombrio-feminino-sacerdote (28/12) — Sacerdotisa Élfica sob a Lua.png
✔ elfo-sombrio-feminino-mago (28/12) — Feiticeira Élfica e o Orbe Cósmico.png
✔ elfo-sombrio-feminino-rastreador (28/12) — Arqueira Élfica sob a Lua Cheia.png
✔ elfo-sombrio-feminino-bardo (28/12) — Elfa tocando alaúde sob a lua cheia.png
Elfo sombrio COMPLETO (12) em 28/12. Faltam: pequenino (12) e elfo dourado (12).

## Pequenino (estilo novo)

✔ pequenino-masculino-guerreiro (28/12, aprovado) — Hobbit Aventureiro com Espada e Escudo.png
Usuário (28/12): "Pode fazer todos os pequeninos, inclusive as femininas." (sem parar para aprovar a 1ª mulher). Elfo dourado: "é o mais belo de todos, seus cabelos são loiros ou ruivos e possuem muitas joias." — primeiro vai para aprovação.
✔ pequenino-masculino-ladino (28/12) — Halfling Ladino entre Barris.png
✔ pequenino-masculino-sacerdote (28/12) — Banquete Rústico do Condado.png
✔ pequenino-masculino-mago (28/12) — Feiticeiro do Estudo Encantado.png
✔ pequenino-masculino-rastreador (28/12) — Aventureiro Halfling com Cão na Floresta.png
✔ pequenino-masculino-bardo (28/12) — Músico Hobbit na Taverna Dourada.png
✔ pequenino-feminino-guerreiro (28/12) — Aventureira Halfling no Vilarejo Rústico.png
✔ pequenino-feminino-ladino (28/12) — Ladra Halfling no Mercado Medieval.png
✔ pequenino-feminino-sacerdote (28/12) — Anfitriã do Chalé das Ervas.png
✔ pequenino-feminino-mago (28/12) — Bruxa Halfling e Orbe Encantado.png
✔ pequenino-feminino-rastreador (28/12) — Guardião dos Campos Dourados.png
✔ pequenino-feminino-bardo (28/12) — Barda Ruiva no Festival Hobbit.png
Pequenino COMPLETO (12) em 28/12. Falta só o elfo dourado (12).

## Elfo dourado (estilo novo)

Modelo aprovado pelo usuário em 28/12 ("Guerreiro elfo-dourado aprovado"): pele clara levemente dourada, olhos âmbar, cabelo loiro (ou ruivo) liso e comprido, muitas joias de ouro com pedras âmbar (diadema, brincos, colar, anéis, braceletes), tudo novo e rico, cidade de torres brancas e cúpulas douradas, luz de sol.

✔ elfo-dourado-masculino-guerreiro (28/12) — Guerreiro Élfico Dourado com Espada Cerimonial.png
✔ elfo-dourado-masculino-ladino (28/12) — Príncipe Élfico com Joia Rubra.png
✔ elfo-dourado-masculino-sacerdote (28/12) — Sacerdote Solar Élfico no Jardim Templo.png
✔ elfo-dourado-masculino-mago (28/12) — Mago Élfico ao Pôr do Sol.png
✔ elfo-dourado-masculino-rastreador (28/12) — Caçador Élfico com Águia Dourada.png
✔ elfo-dourado-masculino-bardo (28/12) — Bardo Élfico no Baile Dourado.png
✔ elfo-dourado-feminino-guerreiro (28/12, aprovado) — Guerreira Élfica à Luz Dourada.png

## Refazer (pedido do usuário em 28/12)

Conferir SEMPRE as mãos (5 dedos, uma direita e uma esquerda) com zoom antes de registrar.

- [x] meio-elfo-masculino-rastreador — a flecha na mão ficou estranha
- [x] meio-elfo-masculino-mago — só 4 dedos na mão
- [x] meio-orc-masculino-ladino — mudar o fundo para uma floresta
- [x] elfo-florestal-masculino-rastreador — arco e flecha cortados
- [x] anao-masculino-sacerdote — mãos com 4 dedos e martelo minúsculo
- [x] humano-feminino-mago — 4 dedos na mão
- [x] meio-elfo-feminino-ladino — duas mãos direitas
- [x] meio-orc-feminino-bardo — mãos com 4 dedos
- [x] meio-orc-feminino-ladino — mãos com 4 dedos; versão num porto ou navio
- [x] meio-orc-feminino-mago — mão com 4 dedos
- [x] elfo-florestal-feminino-mago — mãos com 4 dedos
- [x] anao-feminino-rastreador — lança pequena e desproporcional
✔ elfo-dourado-feminino-ladino (28/12) — Elfa Dourada no Baile de Máscaras.png
✔ elfo-dourado-feminino-sacerdote (28/12) — Sacerdotisa Élfica Dourada com Taça Ritual.png
✔ elfo-dourado-feminino-mago (28/12) — Feiticeira Élfica ao Pôr do Sol.png
✔ elfo-dourado-feminino-rastreador (28/12) — Elfa Guardiã e Seu Lobo Branco.png
✔ elfo-dourado-feminino-bardo (28/12) — Elfa Dourada Tocando Alaúde no Palácio.png
Elfo dourado COMPLETO (12) em 29/12. Os 96 retratos estão registrados; falta refazer os 12 da lista "Refazer".
✔ meio-elfo-masculino-rastreador (28/12) — Caçador Élfico ao Pôr do Sol (1).png
✔ meio-elfo-masculino-mago (28/12) — Feiticeiro Celestial com Orbe Azul.png
✔ meio-orc-masculino-ladino (28/12) — Assassino Orc na Floresta Nebulosa.png
✔ elfo-florestal-masculino-rastreador (28/12) — Arqueiro Élfico na Floresta Chuvosa (1).png
✔ anao-masculino-sacerdote (28/12) — Anão Ferreiro com Martelo e Medalhão.png
✔ humano-feminino-mago (29/12) — Feiticeira do Orbe Violeta.png
✔ meio-elfo-feminino-ladino (29/12) — Ladra Élfica sob o Luar (1).png
29/12: o PC reiniciou; o Chrome DESTA máquina passou a ser o Browser 1 (o Browser 2 baixa em outro computador).
✔ meio-orc-feminino-bardo (29/12) — Barda Orca Tocando Lira na Taverna.png
✔ meio-orc-feminino-ladino (29/12) — Orc Assassina no Cais Nebuloso.png
✔ anao-feminino-rastreador (29/12) — Caçadora Anã na Floresta Enevoada.png
✔ elfo-florestal-feminino-mago (29/12) — Elfa Âmbar no Círculo de Pedras.png
✔ meio-orc-feminino-mago (29/12) — Xamã orc no cemitério enevoado.png
Lista "Refazer" COMPLETA (12) em 29/12: os 96 retratos estão registrados e conferidos. Registro dos refeitos: node scripts/retrato-refeito.cjs "<png>" <chave>.
Lição: palma aberta sai com 4 dedos (falhou na necromante e na elfa maga, 2 vezes); pedir as mãos FECHADAS em volta de um objeto (cajado, arma, tocha) e o efeito mágico flutuando ou no topo do cajado. Pintura de rosto: pedir "três pontos em linha", senão vira cruz de pontos.
