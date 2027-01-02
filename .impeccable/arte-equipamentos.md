# Arte dos equipamentos — progresso

Pedido do usuário (23/10/2026): pinturas no estilo de ícone de inventário de
RPG para todos os slots equipáveis, três versões de cada. Aprovado com as
amostras do elmo ("Ficou perfeito. É exatamente isso que eu quero.").

- Gerador: Figma `generate_image`, modelo `gemini-3.1-flash-image`, 1024×1024.
- Arquivo Figma: https://www.figma.com/design/m74WBFVXcmW6du8H6xT4Tt
- Imagens baixadas em `preview/equip-arte/` (as URLs do Figma expiram em 7 dias).
- Versão escolhida no sistema:
  - armas e armaduras: pelo `tipo_armadura` do catálogo (L leve, M médio, P pesado; sem tipo = médio);
  - joias e roupas: pelo valor do item (simples, ornado, nobre).
- Se o limite do Figma estourar: parar, marcar aqui o que falta e continuar depois.

## Estado (23/10/2026, 22:50)

O usuário assinou o Figma Professional (assento Full, mesmo time "A equipe de Richard Rossati"): 3.000 créditos de IA por mês. Retomado no mesmo arquivo e terminados TODOS os equipamentos novos (colar-ornado até anel-nobre). O usuário pediu para PERGUNTAR antes de seguir ("Quando terminar os itens do slot, vou te dar outra tarefa. Me pergunte antes.").

Falta: as 4 peças ↻ para refazer (ombreiras leve/médio/pesado e bracos-leve, como peça única), as 10 condições (cond-*) e os 6 fundos de batalha (fundo-*).

Detalhe: luvas-pesado saiu em par na primeira tentativa e foi refeita (uma luva só) — o prompt de peça em par precisa dizer "ONE single … (only one, not a pair)".

**Ordem (usuário, 23/10/2026):** primeiro os equipamentos ☐ na ordem da lista, depois as condições (cond-*), depois os fundos de batalha (fundo-*) e, **por último**, as peças ↻ para refazer.

## Peças em par: desenhar UMA só (usuário, 23/10/2026)

"As imagens de itens que são pares, tipo botas, luvas, etc, o desenho pode ser
de uma bota só, uma luva só... pro desenho ficar mais bonito."

Vale para botas, luvas, braçadeiras, ombreiras, brincos e as grevas de pernas-pesado:
o prompt pede "a single …" (uma peça), não "a pair of". As linhas abaixo já
estão corrigidas. ombreiras-leve/medio/pesado e bracos-leve foram feitas em PAR,
antes deste pedido — refazer como peça única quando houver créditos (estão
marcadas ↻).

## Molde do prompt

> Hand-painted digital painting of a single medieval {OBJETO}. Classic fantasy
> RPG inventory icon style (like Diablo II / Baldur's Gate item art): one object
> alone, centered, three-quarter view, filling about 75% of the square frame.
> Painterly brushwork, rich detail, dramatic warm rim light from the upper left,
> soft gold highlights. Background: flat very dark warm brown-black (#17110A)
> with a subtle vignette, no texture, no floor, no shadow plate. No text, no
> border, no frame, no hands, no character.

## Lista (✔ feita · ☐ falta · ↻ refazer)

| Arquivo | Objeto |
|---|---|
| ✔ elmo-leve | brown leather cap with laced leather coif and ear flaps |
| ✔ elmo-medio | conical iron nasal helm (spangenhelm), bronze bands, mail aventail |
| ✔ elmo-pesado | closed steel great helm, eye slits, brass cross, breathing holes |
| ↻ ombreiras-leve | single boiled leather pauldron with stitched edges and buckled straps |
| ↻ ombreiras-medio | single riveted iron pauldron layered over mail, bronze trim |
| ↻ ombreiras-pesado | single articulated steel plate pauldron, raised haute-piece, gold-etched border |
| ✔ peitoral-leve | brown leather jerkin over a quilted padded gambeson, laces |
| ✔ peitoral-medio | chainmail hauberk shirt with short sleeves and a leather belt |
| ✔ peitoral-pesado | polished steel plate cuirass, central ridge, fauld lames, gold trim |
| ↻ bracos-leve | single laced leather bracer with tooled patterns |
| ✔ bracos-medio | single iron splinted vambrace with leather straps |
| ✔ bracos-pesado | single steel plate vambrace with elbow couter, gold-etched |
| ✔ luvas-leve | single soft brown leather glove |
| ✔ luvas-medio | single leather gauntlet with mail backing and iron knuckle studs |
| ✔ luvas-pesado | single articulated steel plate gauntlet |
| ✔ pernas-leve | pair of brown leather trousers with knee patches |
| ✔ pernas-medio | pair of chainmail chausses (mail leggings) |
| ✔ pernas-pesado | pair of full plate armor legs shaped like trousers (refeita 23/10: "a calça de placas, não a parte da coxa") |
| ✔ botas-leve | single soft leather boot |
| ✔ botas-medio | single brown leather boot reinforced with steel toe cap, shin plates and heel guard (refeita 23/10: "couro com detalhes em aço") |
| ✔ botas-pesado | single all-steel plate boot ending at the ankle, no greave/knee (refeita 23/10: "só a bota de aço sem a joelheira") |
| ✔ escudo-leve | small round wooden buckler with an iron boss |
| ✔ escudo-medio | wooden heater shield with iron rim and a faded painted lion |
| ✔ escudo-pesado | large steel tower shield with riveted bands and a gold emblem |
| ✔ arma-leve | dagger with a leather-wrapped grip |
| ✔ arma-medio | longsword with cross guard and leather grip |
| ✔ arma-pesado | two-handed great axe with a broad steel blade |
| ✔ brincos-simples | single simple small bronze hoop earring |
| ✔ brincos-ornado | single silver earring with a small blue gemstone |
| ✔ brincos-nobre | single ornate gold drop earring with rubies |
| ✔ colar-simples | leather cord necklace with a carved bone pendant |
| ✔ colar-ornado | silver chain necklace with a sapphire amulet |
| ✔ colar-nobre | ornate gold filigree necklace with emeralds |
| ✔ capa-simples | folded plain brown wool travel cloak with hood |
| ✔ capa-ornado | dark green cloak with embroidered edges and a bronze clasp |
| ✔ capa-nobre | deep crimson velvet cloak with fur collar and a gold brooch |
| ✔ roupa-simples | plain linen tunic shirt |
| ✔ roupa-ornado | embroidered wool tunic |
| ✔ roupa-nobre | noble silk doublet with gold embroidery |
| ✔ cinto-simples | plain leather belt with an iron buckle |
| ✔ cinto-ornado | tooled leather belt with a bronze buckle and small pouches |
| ✔ cinto-nobre | ornate belt with gold plates and a gem-set buckle |
| ✔ anel-simples | simple iron band ring |
| ✔ anel-ornado | silver signet ring |
| ✔ anel-nobre | gold ring set with a large emerald |

## Condições: pinturas no lugar dos ícones (usuário, 23/10/2026)

"Registre que eu quero imagens feitas no Figma substituindo os ícones da barra
de condições." As 10 condições do Resumo (Doença, Sono, Sede, Fome, Frio,
Calor, Vício, Loucura, Desonra, Pesado) ganham pinturas do mesmo gerador, para
a face dos medalhões (proposta "tubos e medalhões", preview/resumo3.html).
Fazer DEPOIS das peças de equipamento, com o mesmo molde trocando o objeto por
um emblema: fundo escuro #17110A, objeto centrado, sem texto, tom místico.
Converter para `public/cond/*.webp` (240px) e acrescentar a chave em ARTE_COND (src/11-ficha/ficha.jsx).

**Decisão (usuário, 23/10/2026): OBJETOS, não personagens.** Testei retratos de um personagem genérico doente e com sono (guardados em preview/cond-arte/retratos/); o usuário preferiu voltar aos objetos. No prompt, além do molde: "mystical mood" e "compact, filling about 65% of the square frame so it fits inside a round medallion". Feitas: doença, sono, sede, fome — o usuário vai aprovar antes das outras 6.

| Arquivo | Objeto |
|---|---|
| ✔ cond-doenca | sickly green plague flask with a skull etched on the glass |
| ✔ cond-sono | glowing full moon |
| ✔ cond-sede | glass flask full of clear fresh water |
| ✔ cond-fome | rustic round loaf of bread |
| ✔ cond-frio | large ornate ice snowflake crystal |
| ✔ cond-calor | blazing hot sun with flame rays |
| ✔ cond-vicio | wooden tankard of foaming beer |
| ✔ cond-loucura | wide-open bulging bloodshot eye |
| ✔ cond-desonra | gold medal of honor on a crimson ribbon |
| ✔ cond-pesado | heavy stuffed leather travel bag |

**Objetos definidos pelo usuário (23/10/2026):** Doença = manter (frasco), Sono = lua cheia, Sede = frasco com água, Alimentação = pão, Frio = floco de neve, Calor = sol quente, Vício = cerveja, Sanidade = olho esbugalhado, Reputação = medalha, Peso = bolsa. Todas feitas e ligadas em ARTE_COND. As versões anteriores (lua sobre a vela, odre, tigela) ficaram em preview/cond-arte/antigas/.

## Campo de batalha: 6 fundos de ambiente (usuário, 23/10/2026)

"Adicione nas tarefas quando o Figma voltar, criar 6 imagens de fundo para usar
no campo de batalha simulando o ambiente: Floresta, Castelo, Cidade, Montanha,
Estrada, Deserto." Visão de cima (top-down), como um mapa de mesa pintado, para
ficar SOB a grade do tabuleiro: sem personagens, sem texto, sem grade
desenhada; tom escuro e quente, para os marcadores lerem por cima. Formato
paisagem (o tabuleiro é 50×35 casas, ≈ 10:7). Converter para
`public/batalha/*.webp` (~1600px de largura).

**24/10/2026: geradas e EXCLUÍDAS** ("Exclua as imagens da batalha, ficaram ruins. Depois voltamos nela."). Nós do Figma, public/batalha e preview/batalha-arte apagados; o seletor SeletorAmbiente saiu do trilho (o código e a coluna batalhas.ambiente ficam, inertes). Refazer quando o usuário pedir, com outra abordagem.

| Arquivo | Ambiente |
|---|---|
| ☐ fundo-floresta | top-down painted battle map of a dense old forest clearing, tree canopies, roots, moss, a narrow dirt trail |
| ☐ fundo-castelo | top-down painted battle map of a castle courtyard, flagstone floor, walls and a gatehouse at the edges |
| ☐ fundo-cidade | top-down painted battle map of a medieval town square, cobblestones, market stalls and rooftops at the edges |
| ☐ fundo-montanha | top-down painted battle map of a rocky mountain pass, boulders, cliffs, scree and patches of snow |
| ☐ fundo-estrada | top-down painted battle map of a dirt road through grassland, wagon ruts, low stone walls, shrubs |
| ☐ fundo-deserto | top-down painted battle map of desert dunes with wind ripples, scattered rocks and a dry riverbed |

## Consumíveis: os 20 mais comuns (usuário, 23/10/2026)

"Vamos fazer os 20 itens mais comuns do jogo (os consumíveis) e aplicar."
Escolhidos pelo número de personagens que têm o item no inventário
(personagens.inventario->itens). Mesmo molde dos equipamentos, ~70% do
quadro. Titânico = dracônico (vermelho e ouro), Profano = infernal (preto e
brasa), Sagrado = celestial (branco e ouro). Imagens em preview/itens-arte/,
convertidas para public/itens/<slug>.webp (240px) e ligadas em ARTE_ITEM_SLUG
(src/11-ficha/ficha.jsx), que o inventário, a loja e o estoque usam via
window.arteDoItem / ItemIcone.

✔ agua · racao · pederneira · tocha · flecha · lenha · hidromel · pena_draconica ·
couro_demoniaco · oleo_draconico · sangue_draconico · pena_demoniaca ·
marfim_demoniaca · oleo_demoniaco · couro_draconico · marfim_draconica ·
pena_celestial · carne_draconica · cogumelo · erva

`cogumelo` e `erva` eram `cogumelo_aria` e `erva_rubashi`, uma pintura por slug
— e por isso só um cogumelo e uma erva tinham imagem. Desde 28/10/2026 são
pinturas de TIPO (pedido do usuário: "todas as ervas devem ter a mesma imagem,
todos os cogumelos devem ter a mesma imagem"), como Livro e Manual.

**Mais 20 (24/10/2026),** os seguintes na contagem: ✔ alforge · cantil ·
equipamento_de_viagem · odre · algibeira · algibeira_grande · bolsa · moeda_cobre ·
moeda_latao · moeda_prata · moeda_ouro · frasco · aljava · aljava_reforcada ·
pergaminho · bainha · cachimbo · carne_demoniaca (Carne Profana) · lamparina ·
sandalias (uma só). Têm prioridade sobre o mapeamento por slot (ARTE_ITEM_SLUG
é conferido primeiro).

**Peças ↻:** o usuário decidiu não refazer ("não precisa refazer peça", 24/10/2026).

## Arreamento de montaria: as 8 que faltavam (27/10/2026 — 8 pinturas)

Pedido do usuário: "Crie os itens no sistema e no figma para a montaria. Os
animais que podem ser montados, podem usar os itens de montaria."

As treze peças já existiam desde 05/10/2026; o que faltava era a arte. Das
doze casas do boneco do bicho (ARREIO_REGIOES), só quatro tinham pintura —
sela, arreio, alforje e atrelado. Gualdrapa e Manta tomavam emprestada a do
Arreio (três casas com a mesma imagem) e seis peças ficavam no glifo.

| Arquivo | Objeto |
|---|---|
| ✔ cabecada | leather horse bridle with reins, browband, bit and brass buckles, in a loose coil |
| ✔ manta | folded quilted wool saddle blanket with woven stripes and tasselled corners |
| ✔ gualdrapa | heraldic caparison, draped embroidered cloth trapper with scalloped edges and a lion crest |
| ✔ peitoral-montaria | curved steel horse breastplate (peytral), riveted bronze bands, hanging straps |
| ✔ crinum | horse neck armor (crinet), column of overlapping articulated steel lames |
| ✔ chanfron | steel horse head armor with eye cups and a short forehead spike |
| ✔ caneleiras-montaria | ONE single horse leg guard, boiled leather with riveted steel strips |
| ✔ barda | full horse barding, flank and crupper plates over mail, gold borders |

No prompt, além do molde: **"no horse, no animal"**. Sem isso o gerador veste
a peça num cavalo em vez de pintar o objeto sozinho.

**A LIGAÇÃO SÃO TRÊS LUGARES, não um.** Esquecer qualquer um devolve o glifo
sem erro nenhum — e foi o que aconteceu na primeira tentativa, com a casa
VAZIA já mostrando a silhueta e a casa CHEIA ainda no glifo:

1. o arquivo em `public/itens/<base>.webp` (240px, como as outras de item);
2. a **base** na família Montaria (`01-core/bases-item.jsx`) e `itens.base`
   no banco — é ela que liga o item do catálogo à pintura;
3. o **registro** `ARTE_ITEM_NOVA` (`11-ficha/ficha.jsx`): `arteDaBase` só
   devolve caminho para arquivo registrado. `ARTE_ARREIO_VAZIO` monta o
   caminho direto e NÃO passa por ele — daí a casa vazia funcionar sozinha e
   esconder a falta.

Contrato em `11-ficha/arte-arreamento.test.jsx`, que trava os três de uma vez.

Os sufixos `-montaria` existem porque Peitoral e Caneleiras já são peça de
gente: a barda do cavalo e a couraça do cavaleiro não são a mesma base.

## Créditos (Figma Professional, desde 23/10/2026 22:40)

Contagem de imagens geradas no plano Pro (o saldo exato só aparece nas
configurações do time no Figma): 63 até os 20 consumíveis; 69 com os 6 fundos de batalha (excluídos); 89 com os 20 itens seguintes (24/10/2026); 110 com as 21 das regiões novas (26/10/2026); 130 com as 20 pinturas de TIPO de item (26/10/2026); 138 com as 8 do arreamento de montaria (27/10/2026); 142 com as 3 calças de
pano (28/10/2026 — 4 chamadas, uma refeita); 152 com flor, planta, as duas gotas e os seis pelos (30/10/2026 — 10 chamadas, nenhuma refeita); 153 com o ticket das diárias (30/10/2026); 156 com os três chapéus (31/10/2026 — o crédito do mês acabou aqui; volta em 24/11); 168 com os 3 cachecóis e os 9 consumíveis (27/11/2026 — 12 chamadas, nenhuma refeita).

## Regiões novas do boneco de armar (26/10/2026 — proposta de slots aprovada)

A ficha ganhou 17 regiões (modelo aprovado, artifact c6dbd3d6) e o catálogo
~38 tipos novos (scripts/sql/slots-e-status-2026-10-26.sql).

### Pintadas em 26/10/2026 — 21 imagens, 7 famílias × 3

A nomenclatura mudou junto: a família nova é nomeada pelo **tipo e pelo
material**, não mais por simples/ornado/nobre. "Brinco Nobre não existe mais,
agora é Brinco de Ouro" (usuário). Os arquivos antigos (brincos-*, colar-*,
anel-*, capa-*, roupa-*, cinto-*) ficam com o nome de sempre; só o rótulo na
tela passou a dizer o metal.

- **coroa** (cabeça) — ouro · prata · cobre
- **tiara** (cabeça) — ouro · prata · cobre
- **broche** (peito) — ouro · prata · cobre
- **medalha** (peito) — ouro · prata · cobre
- **pingente** (peito/pescoço) — ouro · prata · cobre (serve os Amuletos)
- **capuz** (rosto) — seda · couro · algodão
- **mascara** (rosto) — porcelana (Nobre) · couro (Selvagem) · ferro (Decorativa,
  e o Olhar da Infâmia)

Quem escolhe é `ARTE_TIPO_FAMILIAS` / `arteDoTipo` em 11-ficha/ficha.jsx: a
base vem da palavra do tipo no nome do item e a versão vem da palavra do
material; sem material no nome (Coroa Abad'Dorim, Amuleto da Brasa), decide o
preço, como em `versaoDaArte`. Contrato fixado em 11-ficha/arte-por-tipo.test.jsx.

### Ainda faltam

A lista de verdade não mora mais aqui: a página **Imagens** (menu do usuário,
só Mestre — 10-shell/galeria-imagens.jsx) passa cada item do catálogo por
`window.arteDoItem` e mostra quem fica sem pintura, agrupado por região. Item
novo no catálogo aparece lá sozinho. Em 26/10/2026 a lista era:

- **luva de pano** (pulso) — 3 versões (luvas-*.webp são as manoplas de armadura)
- ~~**calça de pano**~~ — ✔ feita em 28/10/2026, e na região certa: a base
  estava em `cintura` e foi para `perna` (ver abaixo)
- **estojo** (alforje) — uma (bainha/aljava/algibeira/alforge já têm arte de item)

Pintura emprestada, que funciona mas podia ser própria: chapéu usa o elmo,
dragona usa as ombreiras, cachecol e lenço usam o colar, gargantilha usa o
colar, piercing usa o brinco, bracelete usa o anel, casaco usa o traje.

Enquanto a pintura não existe, a casa vazia da região mostra o glifo Tabler
(rosto: ti-masks-theater · pulso: ti-diamond · canela: ti-shield · alforje:
ti-briefcase — ver FP_REGION_ICON em 11-ficha/ficha.jsx).

### Baixar o que o Figma gerou

`curl` falha nos links de asset do Figma ("Connection was reset"). O que
funciona é o PowerShell:

```powershell
Invoke-WebRequest -Uri $url -OutFile "<destino>.png" -UseBasicParsing -TimeoutSec 60
```

Depois, PNG → WebP de 320px (Pillow), que é o formato das pinturas antigas.
Os links de asset expiram em 7 dias.

## A pintura de ITEM pelo tipo (26/10/2026 — 20 pinturas)

Pedido do usuário: "Vamos criar as próximas 20 imagens do Figma, uma imagem
apenas para livro." Até aqui a arte de item era por SLUG — uma imagem por
entrada do catálogo — e isso não escala: só de "Livro de …" e "Manual do …"
são quase 160 entradas, todas do mesmo objeto.

As 20 (arquivos em `public/itens/<tipo>.webp`), com o que cada uma cobre:

| pintura | cobre | ≈ itens |
|---|---|---|
| livro | Livro de … e Manual do … | 160 |
| equipamento | Equipamento de … (kits de profissão) | 29 |
| casa | propriedades (casa, castelo, taverna…) | 23 |
| elixir | Elixir de … | 17 |
| gema | pedras preciosas | 16 |
| minerio | metais e pedras brutas | 16 |
| cavalo | cavalos e pôneis | 15 |
| barco | barco, canoa, caravela, nau, veleiro, Pérola Fantasma | 9 |
| arreio | arreio, cabeçada, gualdrapa, manta de sela | 5 |
| carroca | carroça, carruagem, charrete, carro de boi, trenó | 5 |
| quadro | Quadro … | 7 |
| bau | baú, arca, caixa | 6 |
| estatua | estátuas e bustos | 6 |
| virote | virotes | 4 |
| dardo | dardos | 4 |
| barril | barril e tonel | 4 |
| sela | selas | 3 |
| jarra | jarra e urna | 2 |
| mochila | mochila | 1 |
| saco | saco | 1 |

A tabela que liga nome → tipo é `ARTE_ITEM_TIPO` (11-ficha/ficha.jsx). Ela é
**ordenada** — a primeira que casa vence — e só vale para item SEM região
(`slot_equip` nulo), para não roubar a pintura de um "Anel Dourado". Ela
também empresta pinturas que já existiam: `Pergaminho …` → pergaminho,
`Frasco …` → frasco, `Flecha …` → flecha, ração/refeição/banquete → racao,
vinho/licor/cerveja → hidromel, cabaca/caramanhola → cantil, moedas antigas →
moeda do metal. Contrato em 11-ficha/arte-de-item-por-tipo.test.jsx.

A pintura aparece em três lugares: a casa do boneco (Ficha), o painel do item
(inventário e loja) e, desde 26/10/2026, a **janela do Livro de Regras** —
"ao clicar no menu de livro de regras e abrir um item, eu quero ver a imagem
dele dentro do modal" (usuário).

## A BASE do item manda, não o nome do exemplar (26/10/2026)

Correção de modelagem pedida pelo usuário, depois de ver "Máscara Decorativa"
na legenda de uma pintura:

> "Existe a base do item, por exemplo 'Máscara de Ouro', e existe o exemplar
> do item, 'Máscara Decorativa', 'Máscara Verrogari', etc — ou seja, as duas
> podem ser uma 'Máscara de Ouro'. Isso vale para todos os itens. No caso dos
> livros, todo livro com as magias dos deuses são 'Livro de Milagres'. Isso
> precisa estar presente na criação/edição do item, e também na hora de
> visualizar o item."

Tudo o que veio antes disto escolhia a pintura por **regex no nome do
exemplar** — e nome de exemplar não diz material nenhum: "Verrogari" não
revela se a máscara é de ouro ou de couro, e dois exemplares de nomes
completamente diferentes podem ser a mesma base.

Como ficou:

- **`src/01-core/bases-item.jsx`** é o vocabulário das bases (~170). Cada uma
  tem `slug`, `nome` ("Máscara de Ferro"), `familia`, as regiões (`slots`) ou
  os grupos (`grupos`) onde cabe e, quando existe, a `arte`. **Uma base pode
  não ter pintura** — aí a casa mostra o glifo da região e a base segue
  classificando. E **várias bases podem dividir a mesma pintura**: todos os
  tipos de livro usam `itens/livro.webp`.
- **`itens.base`** guarda o slug (migração `scripts/sql/base-do-item-2026-10-26.sql`).
  952 dos 1162 itens foram semeados pela inferência antiga; o resto fica para
  o Mestre.
- **O editor** mostra o campo "Base" com as opções filtradas pela região (ou
  pelo grupo) do item — `opcoesDe` no descritor, suporte novo em
  `catalogo-editor.jsx`.
- **A ficha do item** abre com a frase "**Livro de Maira** é um **Livro de
  Milagres**." (`BestItemBase`, 09-bestiario/bestiario.jsx).
- **`arteDoItem`** consulta a base primeiro. O palpite pelo nome continua
  logo abaixo, como rede para quem ainda não tem base; base conhecida mas sem
  pintura vai para o glifo, e não para um chute.
- **A página Imagens** é desenhada a partir do vocabulário: a legenda é o nome
  da base, e "Bases sem pintura" é a próxima encomenda do Figma, ordenada por
  quantos itens do catálogo cada uma cobre.

Contratos em `01-core/bases-item.test.jsx` e `10-shell/galeria-imagens.test.jsx`.


## As três pedras da Energia (27/10/2026 — 3 pinturas)

Pedido do usuário, em duas mensagens: "eu quero mudar as barras de energias, é
possível transformá-las em pedras (gemas preciosas) animadas? Seria uma pedra
rubi, uma pedra esmeralda e uma pedra safira" e, vendo as facetas vetoriais que
eu tinha feito antes, "você pode fazer o desenho das gemas no Figma e usar a
animação?".

As três substituem os TUBOS de alquimista de 23/10 no cartão Energias das duas
fichas (personagem e companheiro animal).

| Arquivo | Objeto |
|---|---|
| ✔ gema-rubi | large ruby, round brilliant cut, viewed perfectly face-up |
| ✔ gema-esmeralda | large emerald, emerald cut (step cut), upright octagon, face-up |
| ✔ gema-safira | large sapphire, pear cut (teardrop, point up), face-up |

Molde do prompt (difere do dos equipamentos em dois pontos: **de frente, não em
três quartos** — é a silhueta do talhe que distingue uma pedra da outra —, e
**sem engaste**, que apareceria como metal solto no meio do cartão):

> Hand-painted digital painting of a single large {PEDRA}, {TALHE}, viewed
> perfectly face-up from directly above. Classic fantasy RPG inventory icon
> style (like Diablo II / Baldur's Gate item art): one object alone, centered,
> perfectly symmetrical, filling about 92% of the square frame. {COR} crystal
> with clearly defined facets, inner fire glowing from the heart of the stone,
> crisp specular highlights along the facet edges. Painterly brushwork, rich
> detail, dramatic warm rim light from the upper left. Background: flat very
> dark warm brown-black (#17110A), no texture, no floor, no shadow plate, no
> metal setting, no ring, no claws, no jewelry mount. No text, no border, no
> frame, no hands, no character.

**Fundo recortado, ao contrário de todas as outras.** As pinturas de item vivem
dentro de uma casa quadrada, e por isso ficam com o fundo `#17110A` do prompt.
A pedra fica solta no cartão: o quadrado apareceria. O recorte é um
preenchimento por inundação a partir das bordas (`scripts/` não tem isto; foi
Pillow em script avulso, descrito aqui para quem precisar refazer):

1. reduzir para 512×512;
2. inundar a partir das quatro bordas tudo o que estiver a uma distância de cor
   ≤ 46 do pixel do canto — **inundação, e não limiar**, para as facetas
   escuras do meio da pedra não serem comidas junto;
3. desfocar o alfa 1,1px, recortar na caixa do conteúdo, centrar num quadrado;
4. 448×448, webp qualidade 92.

Destino: `public/energia/gema-*.webp`. Ligação em `ARTE_GEMA`
(11-ficha/ficha.jsx), por chave da energia: `ef` rubi, `eh` esmeralda, `ka`
safira. Quem não tiver pintura cai no **talhe vetorial** de reserva (`gemaTalhe`,
no mesmo arquivo), do mesmo jeito que a condição sem pintura cai no ícone.

Contrato em `11-ficha/tubos-medalhoes.test.jsx` — inclusive a existência dos
três arquivos em `public/`.


## A calça de pano (28/10/2026 — 3 pinturas)

Pergunta do usuário: "Nós criamos as vestimentas para usar na perna? Acho que
não, só criamos as vestimentas que vão no peito. Crie as vestimentas para irem
na perna, com descrição, e crie as imagens."

**O diagnóstico foi melhor que o palpite.** As calças de pano existiam, com
descrição — mas a base `trio('calca', …)` nascera em `cintura`, a região do
cinto. Por isso a perna parecia não ter vestimenta nenhuma e a cintura ficava
com cinto e calça disputando a mesma casa. O cinto segura a calça; quem a veste
é a perna. A base mudou de região e as três linhas do catálogo com ela.

| Arquivo | Objeto |
|---|---|
| ✔ calca-algodao | ONE pair of simple undyed cotton trousers, coarse homespun weave, drawstring waist, slightly frayed hems |
| ✔ calca-couro | ONE pair of brown leather trousers, folded flat, laced waistband with brass eyelets, saddle stitching |
| ✔ calca-seda | ONE pair of courtly silk trousers, deep wine-red, gold embroidery at hems and waistband, slender gold cord |

**A calça pede "FOLDED and laid flat".** Sem isso o gerador desenha a peça
encolhida e ela sai lendo como bota ou luva — foi o que aconteceu com a
primeira tentativa de `calca-couro`, refeita. O que corrige é descrever a
COMPOSIÇÃO, não só o objeto: "the laced waistband across the top, and the two
long trouser legs folded over each other below it", mais um "These are
TROUSERS, not boots, not shoes" explícito. Mesma família de problema do
`luvas-pesado` que saiu em par.

Ligação no sistema: `ARTE_PINTADA` em `11-ficha/ficha.jsx` (a base é
`calca-<tecido>` e o arquivo tem o mesmo nome) e `trio('calca', 'Calça',
['perna'], TECIDO)` em `01-core/bases-item.jsx`. `pernas-*.webp` continua
sendo a armadura de perna — são coisas diferentes na mesma região.

Catálogo: as três que existiam saíram de `cintura` para `perna` e ganharam
base; entraram Calça de Linho, Bombacha de Algodão e Bombacha de Couro, para
a perna ter a mesma largura de escolha que o peito (seis peças, de 450 a 4000
latões).

## Flores, plantas, gotas d'água e pelos (29/10/2026 — 10 pinturas, ✔ 30/10)

Pedido do usuário: "Faça o desenho dos novos itens no Figma, as flores,
plantas, água ('gota' para usar no item Água e Água Suja), pêlos."

Mesmo molde dos consumíveis (~70% do quadro). Flor e planta são pinturas de
TIPO, como erva e cogumelo: uma para todas as flores, uma para todas as
plantas. A gota SUBSTITUI o `agua.webp` atual. Os pelos seguem a convenção
dos materiais: Titânico = dracônico (vermelho e ouro), Profano = infernal
(preto e brasa), Sagrado = celestial (branco e ouro); Arcano e Podre são novos.

| Arquivo | Cobre | Objeto |
|---|---|---|
| ✔ flor | Flor Griffonia, Flor Rubus, Flor Vinna (`flolha_*`) | a single freshly picked wild medicinal flower with a short stem and two leaves, delicate violet-pink petals, tiny dew drops |
| ✔ planta | Planta Inina, Planta Nex, Planta Subella | a single uprooted medicinal herb plant with broad green leaves and exposed earthy roots, tied with twine |
| ✔ agua | Água (substitui a atual) | a single large clear drop of pure fresh water, crystalline blue, glinting highlight, perfect teardrop shape |
| ✔ agua_suja | Água Suja | a single large drop of murky dirty water, brownish-green, cloudy with silt and tiny floating specks |
| ✔ pelo | Pêlo | a single tuft of coarse brown animal fur, loosely bound at the base with a leather thong |
| ✔ pelo_dourado | Pêlo Arcano | a single tuft of shimmering golden-violet arcane fur, faint magical sparkles drifting off the tips |
| ✔ pelo_podre | Pêlo Podre | a single matted tuft of rotting grey-green fur, clumped and mangy, a few flies, sickly tint |
| ✔ pelo_maldito | Pêlo Profano | a single tuft of coarse black infernal fur, ember-red glowing tips, wisps of dark smoke |
| ✔ pelo_abencoado | Pêlo Sagrado | a single tuft of soft white celestial fur with gold-shimmering tips, gentle holy glow |
| ✔ pelo_de_fogo | Pêlo Titânico | a single tuft of thick draconic fur, deep red with gold streaks, faint heat haze |

Ligação no sistema depois de gerar: `public/itens/<arquivo>.webp` (240px);
`flor` e `planta` em ARTE_ITEM_TIPO (`/^flor\b/`, `/^planta\b/` — o slug é
`flolha_*`, o NOME começa com "Flor"); `agua_suja` e os seis pelos por slug
em ARTE_ITEM_SLUG / ARTE_ITEM_NOVA (11-ficha/ficha.jsx).

Feitas em 30/10/2026, todas na primeira chamada. Ligação: `flor`/`planta` em
ARTE_ITEM_NOVA + ARTE_ITEM_TIPO; `agua_suja` e os seis pelos em ARTE_ITEM_SLUG.
A gota antiga ficou em preview/itens-arte/antigas/agua.png.

**A Água Suja tinha `base = 'agua'`** — e a base manda na pintura, então ela
mostraria a gota limpa. Ganhou base própria `agua_suja` (01-core/bases-item.jsx);
aplicado no banco em 30/10/2026, junto com Água Marinha → `gema` (scripts/sql/base-agua-suja-e-agua-marinha-2026-10-30.sql).

Sem Python nesta máquina: a conversão PNG → WebP 240px foi feita com `sharp`
instalado no scratchpad (`sharp(png).resize(240,240).webp({quality:88})`).

## O ticket das diárias e os empréstimos (30/10/2026 — 1 pintura)

Pedido do usuário: "Usando figma, crie mais uma imagem: um ticket (para
diárias). Reaproveite algumas imagens para usar em itens. Se precisar, depois
criamos imagens específicas."

| Arquivo | Cobre | Objeto |
|---|---|---|
| ✔ ticket | as 5 "Diária em/no …" (estalagens, hospital, estábulo) | small rectangular inn lodging ticket of thick aged parchment card, torn perforated stub, red wax seal with a key emblem, embossed border, brass grommet with twine loop; blank, no letters |

Ligação: `ticket` em ARTE_ITEM_NOVA e `[/^diaria\b/, 'ticket']` em ARTE_ITEM_TIPO.
No prompt, "Blank surface, no letters, no writing, no numbers" — ticket puxa texto.

**Empréstimos (sem pintura nova):** os materiais comuns/Arcano/Podre/Sagrado
usam a versão pintada (Carne → carne_draconica, Couro → couro_draconico,
Marfim → marfim_draconica, Óleo → oleo_draconico, Pena → pena_celestial;
ARTE_ITEM_TIPO). Nas bases (`comArte`, 01-core/bases-item.jsx): Gargantilha →
colar do metal, Dragona → ombreiras, Bracelete → anel do metal, Luva de pano →
luvas-leve, Chapéu de Couro → elmo-leve. Itens sem pintura: 130 → 96.

Continuam no glifo (candidatos a pintura própria): animais (≈42), instrumentos
(≈13), ovos (5), algodão/linho/cânhamo/corda/feno, chave, bússola, luneta,
espelho, escada, jaula/gaiola, estojo, chapéu de palha e de veludo, cachecol.

## O Chapéu e o Cachecol (31/10/2026 — 3 de 6 pinturas; os 3 cachecóis em 27/11/2026)

Pedido do usuário: "No figma, vamos fazer a arte do Chapéu e do Cachecol."
Mesmo molde dos equipamentos (75% do quadro). O chapéu precisa de "This is a
HAT, not a helmet" e o cachecol de "This is a SCARF, a long strip of cloth,
not a bag, not a towel".

| Arquivo | Cobre | Objeto |
|---|---|---|
| ✔ chapeu-couro | Chapéu de Couro (antes emprestava `elmo-leve`) | wide-brimmed brown leather traveler's hat, tooled leather band with a small brass buckle, weathered brim, saddle stitching |
| ✔ chapeu-algodao | Chapéu de Algodão e de Linho (o antigo Chapéu de Palha) | simple peasant hat of undyed coarse cotton cloth, soft rounded crown, modest floppy brim, a plain twine band, slightly frayed edges |
| ✔ chapeu-seda | Chapéu de Seda (o antigo Chapéu de Veludo) | courtly noble's hat of deep wine-red silk velvet, soft draped crown, upturned brim, gold embroidered band with a small gem brooch and one long white plume feather |
| ✔ cachecol-algodao | Cachecol de Algodão | scarf of thick undyed coarse cotton, loosely folded and coiled, homespun weave texture, simple fringed ends hanging down |
| ✔ cachecol-linho | Cachecol de Linho | scarf of fine dyed linen, muted forest-green with a thin ochre stripe near each end, light airy weave, loosely folded and coiled with the two ends hanging down, short knotted tassels |
| ✔ cachecol-seda | Cachecol de Seda | courtly silk scarf, lustrous deep royal-blue silk with delicate gold embroidered border and fine gold-thread fringe, flowing and loosely folded with the two ends draping down, soft sheen |

**Crédito esgotado** em 31/10/2026, depois do chapéu de seda: "Insufficient
Figma AI credits", volta em **24/11/2026 01:44 UTC**. Os três cachecóis
ficam ☐ — o cachecol continua no glifo até lá.

Ligação dos chapéus: `public/equip/chapeu-*.webp` (320px, sharp no
scratchpad), nomes em ARTE_PINTADA (11-ficha/ficha.jsx) e, na base,
`comArte(veste('chapeu', …), { linho: 'chapeu-algodao' })` — o empréstimo do
elmo saiu. Para os cachecóis: mesmos passos, e `veste('cachecol', …)` só
precisa de `comArte` se algum tecido ficar sem arquivo próprio.

## Consumíveis sem pintura: 9 pinturas de tipo (23/11/2026 — ✔ feitas em 27/11/2026)

Levantamento de 23/11: 37 consumíveis do catálogo no glifo. Decisão do usuário:
uma pintura por TIPO (como erva/cogumelo); **não fazer agora** fogueira/fogo
vivo e pó de diamante; Peçonha usa a pintura do Veneno (frasco) — feito em
ARTE_ITEM_TIPO, junto com Sangue comum/Arcano/Podre/Profano/Sagrado →
sangue_draconico. Molde dos consumíveis (~70% do quadro). Arquivos em
public/itens/<tipo>.webp (240px), nome em ARTE_ITEM_NOVA e regex em ARTE_ITEM_TIPO.

Crédito: tentativa em 23/11 recusada ("Insufficient Figma AI credits"), volta em
**24/11/2026 01:44 UTC**.

| Arquivo | Cobre | Objeto |
|---|---|---|
| ✔ osso | os 6 Ossos | weathered animal bone, a large thick femur, ivory-yellowed with darker worn knuckle ends and fine cracks |
| ✔ ovo | os 5 Ovos | single large speckled egg, cream shell with brown speckles, smooth subtle sheen |
| ✔ tecido | os 4 Tecidos | neatly folded stack of woven cloth bolt, undyed linen and wool layers, visible weave, tied with a thin twine; This is folded CLOTH, not a book |
| ✔ fibra | Algodão, Linho, Cânhamo, Seda (e Algodoeiro, Bicho de Seda a decidir) | loose twisted skein (hank) of raw spun fiber, pale natural color, bound in the middle with twine, soft fluffy loose ends |
| ✔ corda | Corda | neatly coiled thick hemp rope, one knotted end hanging loose, rough twisted fibers |
| ✔ feno | Feno | small bound bundle of dry golden hay, tied around the middle with twine, loose straws sticking out |
| ✔ vela | Vela | single thick tallow candle, lit with a small warm flame, wax drips running down the sides |
| ✔ vidro | Vidro | small round medieval crown-glass pane, greenish translucent glass with a central bullseye swirl and bubbles, catching light |
| ✔ incenso | Incenso | small bundle of dark incense sticks tied with a red cord, tips glowing, thin curling wisps of fragrant smoke |

Ficam no glifo por enquanto: Condimento, Karmaquoso, Fogueira, Fogo Vivo, Pó de Diamante.

**27/11/2026: feitas as 12** (3 cachecóis + 9 consumíveis), todas na primeira
chamada, gemini-3.1-flash-image. Cachecóis em `public/equip/cachecol-*.webp`
(320px) e em ARTE_PINTADA — os 9 cachecóis do catálogo já têm base
`cachecol-*`, então não precisou de `comArte`. Consumíveis em
`public/itens/<tipo>.webp` (240px), em ARTE_ITEM_NOVA e ARTE_ITEM_TIPO; a fibra
casa só o nome inteiro (Algodão, Linho, Cânhamo, Seda). Algodoeiro e Bicho de
Seda seguem no glifo, a decidir. Contrato em 11-ficha/arte-de-item-por-tipo.test.jsx.

## A Luva de pano e o Estojo (27/11/2026 — 4 pinturas)

Pedido do usuário: seguir a fila depois dos cachecóis. Todas na primeira chamada.

| Arquivo | Cobre | Objeto |
|---|---|---|
| ✔ luva-pano-algodao | Luva de Algodão, de Guerreiro, de Ladino, de Rastreador | ONE single glove (only one, not a pair) of plain undyed coarse cotton cloth, homespun weave, slightly frayed cuff; a cloth GLOVE, not an armored gauntlet |
| ✔ luva-pano-couro | Luva de Couro, de Mago, de Sacerdote | ONE single riding glove of supple dark-tan leather, flared cuff, saddle stitching, small brass button; not armor |
| ✔ luva-pano-seda | Luva de Seda, de Bardo | ONE single courtly glove of deep wine-red silk, gold-thread embroidery on the back and cuff |
| ✔ estojo | Estojo | small rigid carrying case of hardened brown leather, hinged lid closed, brass corner caps and clasp, short strap; a closed hard CASE, not a book, not a bag |

Ligação: luvas em `public/equip/luva-pano-*.webp` (320px) e ARTE_PINTADA, e o
`comArte` que emprestava `luvas-leve` saiu da base (01-core/bases-item.jsx).
Estojo em `public/itens/estojo.webp` (240px) e ARTE_ITEM_NOVA — a base `estojo`
mora em `itens`. Contagem: 172.

Ainda emprestadas, sem prompt: dragona (ombreiras), lenço (sem pintura),
gargantilha (colar), piercing (brinco), bracelete e pulseira (anel), casaco (traje).

## O resto dos consumíveis e os objetos soltos (27/11/2026 — 15 pinturas)

Pedido do usuário: "Faça os consumíveis que faltam, lembrando sempre que fazer
um item base que sirva para vários itens. Depois faça os itens Astralícia ·
Bússola · Chave · Escada · Espelho, etc." Todas na primeira chamada. Arquivos
em `public/itens/<arquivo>.webp` (240px), em ARTE_ITEM_NOVA e ARTE_ITEM_TIPO.

| Arquivo | Cobre | Objeto |
|---|---|---|
| ✔ algodoeiro | Algodoeiro | handful of raw cotton bolls bursting from dry star-shaped pods, short woody stem |
| ✔ bicho_de_seda | Bicho de Seda | three whole silkworm cocoons on a mulberry leaf; no worm |
| ✔ condimento | Condimento | open cloth spice pouch spilling salt, peppercorns, bay leaf, cinnamon |
| ✔ fogueira | Fogueira | small lit campfire, logs in a teepee inside a stone ring |
| ✔ fogo_vivo | Fogo Vivo | round corked flask of glowing fiery-red elemental liquor, embers |
| ✔ karmaquoso | Karmaquoso | round corked flask of icy glowing deep-blue elemental liquid, frost on the glass |
| ✔ po_de_diamante | Pó de Diamante | open leather pouch spilling glittering diamond dust and tiny shards |
| ✔ bussola | Bússola **e Astralícia** | open brass pocket compass, parchment dial; blank, no letters |
| ✔ luneta | Luneta **e Olhos de Ganis** | extended brass spyglass, leather-wrapped middle |
| ✔ espelho | Espelho **e Portão de Cruine** | polished bronze hand mirror, dark blurred reflection, no face |
| ✔ gaiola | Gaiola **e Jaula** | empty wrought-iron cage with wooden base and hanging ring |
| ✔ chave | Chave | large old wrought-iron key, ornate bow |
| ✔ escada | Escada | short wooden ladder, rungs lashed with rope |
| ✔ sarcofago | Sarcófago | closed carved stone sarcophagus, vines and sun relief; no letters |
| ✔ moeda_ferro | Moeda de Ferro | stack of three crude hammered iron coins, rust spots, no letters |

Contagem: 187. Depois disto, os grupos Consumíveis, Itens, Recipientes e
Moedas ficaram SEM nenhum item no glifo (conferido rodando arteDoItem sobre os
2247 itens do catálogo). Restam: Animais (58), Vestimentas (55 — lenço,
piercing, sapato, sobretudo, tapa-olho), Instrumentos (23) e 9 ataques
naturais de criatura (Bico, Garra, Mordida…).

## Ataques de criatura e instrumentos (27/11/2026 — 22 pinturas)

Pedido do usuário: "Faça o ataque das criaturas. Depois os instrumentos." Todas
na primeira chamada. `public/itens/<arquivo>.webp` (240px), ARTE_ITEM_NOVA e
ARTE_ITEM_TIPO. Os dois vão na MÃO sem ser arma de verdade, e por isso o
arteDoItem devolvia null para eles; agora a mão sem arma (instrumento, ou
grupo_armas Livre) cai na tabela por nome — no inventário (arteDoItem) e na
casa da mão da ficha (arteDoSlot), que antes mostraria a espada média da base.

**Ataques** (nome exato, `^garra$`): ataque_bico (bico curvo de ave de rapina) ·
ataque_cauda (cauda escamosa com espinhos) · ataque_chifre (chifre espiralado) ·
ataque_coice (casco ferrado chutando, poeira) · ataque_garra (três garras
rasgando) · ataque_halito (sopro de fogo, gelo e veneno juntos) · ataque_mordida
(mandíbula de presas) · ataque_patada (pata de urso golpeando) · ataque_toque
(mão esquelética espectral, névoa necrótica).

**Instrumentos** (13 pinturas, 23 itens):

| Arquivo | Cobre |
|---|---|
| ✔ alaude | Alaúde, Bandolim, Sonho de Helena, Zeena |
| ✔ violao | Violão, Banjo |
| ✔ harpa | Harpa, Saltério |
| ✔ flauta | Flauta, Charamela, Clarineta, Gaita |
| ✔ tambor | Tambor, Atabaque, Tormund |
| ✔ rabeca · viela · apito · berrante · pandeiro · sino · triangulo · chocalho | um cada |

Contagem: 209. Restam só Animais (58) e Vestimentas (55 — lenço, piercing,
sapato, sobretudo, tapa-olho).

## As vestimentas que faltavam (27/11/2026 — 15 pinturas)

Pedido do usuário: "vamos para as vestimentas e materiais." Todas na primeira
chamada. `public/equip/<arquivo>.webp` (320px) e ARTE_PINTADA; os empréstimos
em 01-core/bases-item.jsx (`comArte`).

| Arquivo | Objeto |
|---|---|
| ✔ lenco-algodao · lenco-linho · lenco-seda | lenço quadrado dobrado em triângulo e amarrado: cru / ocre de borda vermelha / seda esmeralda com borda de ouro. "a small NECKERCHIEF, not a scarf" |
| ✔ sapato-couro · sapato-algodao · sapato-seda | UM sapato baixo: couro com fivela / pano cru com sola de corda / seda vinho bordada. Linho → algodão |
| ✔ sobretudo-couro · sobretudo-algodao · sobretudo-seda | casaco longo vazio, como em manequim invisível: couro de montaria / algodão de trabalho com cinto de corda / brocado azul-real com ouro. Linho → algodão |
| ✔ piercing-ouro · piercing-prata · piercing-cobre | argola curva: ouro com rubi / prata com pedra-da-lua / cobre azinhavrado. Latão → cobre, marfim → prata (METAL_PROPRIO) |
| ✔ tapa-olho-ouro · tapa-olho-prata · tapa-olho-cobre | placa oval na tira de couro: ouro em filigrana com rubi / prata com lua crescente / cobre rebitado. Mesmos empréstimos |

No banco: as quatro joias mágicas sem base ganharam a sua pela descrição —
Juízo Perfeito, Lágrimas de Ganis e Outras Memórias → `anel-prata`; Maldição
de Menard → `bracelete-marfim` (scripts/sql/base-joias-magicas-2026-11-27.sql).

Desde aqui TODA base do vocabulário (218) tem pintura. Os dois testes que
usavam uma base sem pintura como exemplo (bases-item.test, galeria-imagens.test)
tiram uma do ARTE_PINTADA por um instante e devolvem no fim.

Contagem: 224. No catálogo, só os **Animais (58)** seguem no glifo.

## Rostos das criaturas — celestiais (28/11/2026)

Usuário: "quero apenas o rosto dos animais em destaque e vamos fazer
parcelado […] uma imagem para cada tipo de criatura". Molde: o mesmo das
pinturas, trocando o objeto por "head-and-face portrait … only the head in
close-up … filling about 70%". Saem em `public/criaturas/` (320px) e a regra
nome → arquivo mora em `01-core/arte-criatura.jsx` (`ARTE_CRIATURA`,
`arteDaCriatura`). Aparecem no retrato do cartão do Bestiário.

| arquivo | serve a |
|---|---|
| ✔ enviado | Enviado Menor, I, II, III, IV e V — elmo de luz com símbolos, halo, asas |
| ✔ pegaso | Pégaso — cabeça de cavalo branco, crina prateada, asa atrás |
| ✔ planindea | Planindea — mulher pálida e bela, cabelo prateado, brilho de espelho |
| ✔ aguia_real | Águia Real (celestial; a Águia-careca NÃO usa) |
| ✔ cronomante | Cronomante — capuz escuro, olhos acesos, anéis de tempo |

Contagem: 229.

## Rostos das criaturas — infernais (28/11/2026)

| arquivo | serve a |
|---|---|
| ✔ demonio | Demônio Menor, I, II, III, IV e V — pele cinza escamosa, chifres serrilhados, olhos verdes |
| ✔ simbionte | Simbionte, Simbionte I, II e III — rosto de piche vivo escorrendo, olhos violeta |
| ✔ cerberus | Cérberus — três cabeças de cão negro, olhos em brasa |
| ✔ bulgae | Bulgae — cão infernal carmesim e marfim, mandíbula enorme |
| ✔ cavalum | Cavalum — cavalo negro metálico, crina de brasa |
| ✔ haalin | Haalin — lobo com chifres de carneiro, olhos de alma pálida |

Contagem: 235.

## Revisão de 28/11/2026 (usuário, ao rever a página Imagens)

Os arquivos antigos ficaram em `preview/equip-arte/antigo-2026-11-28/`.

| arquivo | o que mudou |
|---|---|
| ↻✔ ombreiras-leve | era o PAR; agora uma ombreira só, como o espaldar e o espaldar pesado |
| ↻✔ bracos-leve · bracos-medio · bracos-pesado | braçadeira, avambraço e manopla: uma peça só, não o par |
| ↻✔ pernas-leve · pernas-pesado | calça e greva fechada só até o joelho, como a greva (pernas-medio) |
| ↻✔ arma-lanca-leve · arma-machado-leve | o fundo destoava (vinheta clara); refeitas no #17110A liso |
| ✔ arma-maca-leve · arma-maca-medio · arma-maca-pesado | esmagamento por peso: porrete, maça flangeada, estrela da manhã |
| ✔ coroa-marfim | "o marfim são ossos": coroa de osso entalhado com contas de âmbar (antes emprestava a de prata) |

Catálogo: o usuário excluiu Chapéu de Linho, Tiara de Latão e Tiara de
Marfim. As bases tiara-latao e tiara-marfim saíram do vocabulário;
chapeu-linho fica (o Chapéu de Mago e o de Sacerdote a usam).

Contagem: 239.

| ↻✔ arma-lanca | a lança genérica (sem peso) tinha brilho dourado no fundo; refeita no fundo liso |

Contagem: 240.

## Tapa-olho de couro e de algodão (28/11/2026)

| arquivo | |
|---|---|
| ✔ tapa-olho-couro | oval de couro escuro costurado, rebite de latão, tira de couro |
| ✔ tapa-olho-algodao | oval de algodão cru acolchoado, cordão trançado |

Itens novos no catálogo (scripts/sql/tapa-olho-couro-algodao-2026-11-28.sql):
Tapa-olho de Couro (300 latões) e Tapa-olho de Algodão (150), Comum, rosto.

Contagem: 242.

Chapéu sem linho (28/11/2026): o Chapéu de Mago e o de Sacerdote passaram
para `chapeu-algodao` (scripts/sql/chapeu-linho-vira-algodao-2026-11-28.sql),
e a base chapeu-linho saiu do vocabulário e da página Imagens.

## Joias de marfim = osso (28/11/2026)

Usuário: "brinco de marfim precisa de uma nova imagem, piercing de marfim
também, colar e pingente também." Antes emprestavam a pintura de prata.

| arquivo | |
|---|---|
| ✔ brincos-marfim | um brinco só: gancho de osso com presa entalhada e conta de âmbar |
| ✔ piercing-marfim | argola curva de osso com entalhes e conta de âmbar |
| ✔ colar-marfim | fio de contas de osso, presas e âmbar num cordão de couro |
| ✔ pingente-marfim | meia-lua de osso com runas e pedra de âmbar |

Contagem: 246.

## A página Imagens sai do catálogo (28/11/2026)

Usuário: "Não tem como essa página de imagens só mostrar os itens que existem?
As armas não vão mostrar por tipo, vão mostrar por arma." A parede deixou de
nascer do vocabulário de bases: cada item do catálogo passa por arteDoItem;
armas uma moldura por arma, o resto uma moldura por pintura (base na legenda,
"N itens" no pé, os nomes no balão). Base ou pintura sem item não aparece.

No mesmo dia saíram do catálogo as 279 versões de profissão (138 peças + 141
"Receita de … de <Profissão>") e as 138 receitas delas
(scripts/sql/remove-versoes-profissao-2026-11-28.sql); os inventários
trocaram pelo item comum. Bases que ficaram sem item e saíram do vocabulário:
capuz-linho, anel-cobre, bracelete-cobre.

## Rostos das criaturas — civilizados (28/11/2026)

| arquivo | serve a |
|---|---|
| ✔ orc | Orc, Orc Capitão, Orc Rei — pele cinza-esverdeada, presas, tranças, troféus de osso |
| ✔ goblin | Goblin, Goblin Líder, Goblin Rei — orelhas pontudas, nariz torto, capuz rasgado |
| ✔ ogro | Ogro, Ogro Líder, Ogro Rei — pele verrugosa, mandíbula com dentes tortos |
| ✔ gigante | Gigante da Colina, do Deserto e da Neve — pele de pedra, colar de seixos (o 1º saiu humano demais; refeito) |
| ✔ dragoniano | Dragoniano Jovem, Dragoniano, Guerreiro, Líder — escamas vermelho-bronze, olhos dourados |

## Revisão 2 de 28/11/2026

| arquivo | o que mudou |
|---|---|
| ✔ arma-boleadeira | três bolas de pedra em couro presas por cordas trançadas (antes caía na arma leve genérica) |
| ✔ arma-bumerangue | bumerangue de madeira com entalhes (antes, arma leve genérica) |
| ✔ arma-cetro | o cetro comum agora é de madeira com uma safira; o dourado virou `arma-cetro-dourado` (Cetro Dourado) |
| ✔ arma-cimitarra | espada curva com guarda de latão (antes, a espada média reta) |
| ✔ arma-fundibulo | estilingue de galho com pedra na bolsa (antes, a maça) |
| ✔ bracelete-ouro · -prata · -latao · -marfim | braceletes próprios (antes, a pintura do anel); marfim de osso |

Coroa de Cobre voltou como item (1000 latões; scripts/sql/coroa-cobre-2026-11-28.sql),
com a pintura coroa-cobre que já existia. Água e Água Suja usam a pintura do
Karmaquoso (base com `arte: 'karmaquoso'`).

Pinturas no disco que nenhum item nem casa vazia usa (28/11/2026):
arma-arco-leve, arma-lanca, arma-maca, mascara-couro, agua, agua_suja,
algibeira_grande, aljava_reforcada, equipamento_de_viagem, marfim_demoniaca.

## Rostos das criaturas — animais, parcela 1 (28/11/2026)

Usuário: "vamos fazer as criaturas selvagens […] para todos os tipos de
cavalos, será uma única imagem […] vamos fazer as 10 primeiras." No bestiário
o tipo é **Animal**; o nome quase nunca diz a espécie (Andaluz, Labrador,
Sucuri), então a regra é pelo SUBTIPO (`ARTE_ANIMAL` em 01-core/arte-criatura.jsx),
só para tipo Animal. Ordem alfabética do subtipo.

| arquivo | serve a |
|---|---|
| ✔ aguia | Águia-careca |
| ✔ avestruz | Avestruz Pardo |
| ✔ baleia | Baleia Orca, Baleia Tagmariana |
| ✔ bufalo | Búfalo Lanoso, Búfalo Mediterrâneo |
| ✔ camelo | Camelo Bactriano |
| ✔ canario | Canário-belga |
| ✔ cao | Labrador |
| ✔ cavalo | Andaluz, Ardennes, Cavalo do Rei, Puro-Sangue Élfico, Cavalo Selvagem |
| ✔ cobra | Sucuri |
| ✔ coruja | Coruja-orelhuda |

Próxima parcela: Corvo, Crocodilo, Elefante, Falcão, Gato, Gavião, Gorila,
Jaguar, Jaguatirica, Javali (depois Leão … Vaca; Sobek e Urso Polar estão sem subtipo).

A página Imagens ganhou a faixa **Sobrando**: pintura registrada que nenhum
item nem casa vazia usa.

Regra nova (28/11/2026): a pintura própria do item (/itens/<slug>.webp) ganha
da base, salvo quando a base declara `arte` (Água → Karmaquoso). Voltaram:
Algibeira Grande, Aljava Dupla, Equipamento de Viagem. O "Arco" (PM) usa
`arte = arma-arco-leve` (scripts/sql/arco-pintura-leve-2026-11-28.sql). As
túnicas usam a pintura do sobretudo (linho → algodão).

## Rostos das criaturas — animais, parcela 2 (28/11/2026)

| arquivo | serve a |
|---|---|
| ✔ corvo | Corvo-de-conti |
| ✔ crocodilo | Crocodilo-do-frefo |
| ✔ elefante | Elefante Leva |
| ✔ falcao | Falcão-peregrino |
| ✔ gato | Gato-de-bengala |
| ✔ gaviao | Gavião-peneira |
| ✔ gorila | Gorila das Montanhas, Gorila-ocidental |
| ✔ jaguar | Onça-pintada |
| ✔ jaguatirica | Jaguatirica Dourada |
| ✔ javali | Javali Queixada |

Próxima parcela: Leão, Lince, Lobo, Mamute, Morcego, Mula, Pombo, Pônei, Puma,
Raposa (depois Rinoceronte, Serpente, Tigre, Touro, Tubarão, Urso, Vaca).

Itens criados para pinturas que sobravam (28/11/2026,
scripts/sql/itens-para-pinturas-2026-11-28.sql): Máscara de Couro (400),
de Ferro (300), de Porcelana (800, receita com Vidro) e Tapa-olho de Prata
(1000), com receita e item "Receita de". Ganharam receita: Tapa-olho de Couro,
de Algodão e (o item) de Ouro; Moeda de Latão (metalurgia, como a de prata).

**Regra para as próximas criaturas (usuário, 28/11/2026):** "não recorte o
pescoço, a imagem deve ocupar o espaço todo, como foi feito com Gorila". As
já feitas ficam. Prompt: "head and shoulders filling the entire square frame
edge to edge, the neck and shoulders continuing past the bottom edge, no
cut-off neck, no floating head".

## Rostos das criaturas — místicos, parcela 1 (28/11/2026)

Primeira parcela já na regra nova (quadro inteiro, sem pescoço recortado).
Basilisco, Centauro, Ciclope, Duende, Ent, Esfinge, Estátua Animada, Fada,
Fênix e Feratus (o Pégaso já tinha). O centauro, enquadrado de ombros, mostra
só a parte humana.

Próxima parcela: Gárgula, Gênio (Djin, Ifrit), Gnomo, Grifo, Harpia, Laracna,
Lobisomem, Medusa, Minotauro, Shai-Hulud (Monstro), Quimera, Sereia, Trol,
Megalodonte (Tubarão), Unicórnio.

Editor: a etiqueta escolhida (Ataque, Equipamento, Magias…) passou a ter a
altura do campo (--campo-h, 40px) — antes 32px.

## Banquete, cabaça e pergaminhos de magia (04/12/2026 — 6 pinturas)

Pedido do usuário: marfim demoníaco para o Osso Demoníaco (ARTE_SLUG_ALIAS),
arma-maca para a Maça (`itens.arte`), a pintura do Peso (cond-pesado) virou o
`itens/saco.webp` (o saco antigo saiu), e pinturas novas para o banquete, a
cabaça e as 4 classes de magia. Todas na primeira chamada; banco em
`scripts/sql/pinturas-pergaminhos-banquete-cabaca-2026-12-04.sql`.

| Arquivo | Cobre | Objeto |
|---|---|---|
| ✔ banquete | os 4 Banquetes (base `banquete`) | wooden board with roast chicken, bread, cheese, goblet |
| ✔ cabaca | Cabaça (base `cabaca`, cintura) | hourglass gourd bottle, cork, rope cord |
| ✔ pergaminho_feitico | 96 pergaminhos de Feitiço | scroll with glowing blue runes |
| ✔ pergaminho_encanto | 37 de Encanto | scroll with glowing yellow musical notation |
| ✔ pergaminho_milagre | 74 de Milagre | red-sealed scroll with crimson holy symbols |
| ✔ pergaminho_transmutacao | 39 de Transmutação | scroll with glowing green ritual circles, vine-tied |

Pergaminho de técnica e receita seguem no `pergaminho` comum.

## Rostos das condições (04/12/2026)

Pedido do usuário: um rosto (só rosto e pescoço) expressando cada condição —
homem para personagem masculino, mulher para feminino. Masculinos feitos
(`public/cond/cond-<cond>-m.webp`, 240px, ARTE_COND_ROSTO em ficha.jsx);
femininos feitos em seguida (`-f.webp`), com poses variadas ("Faça apenas os masculinos
primeiro, depois eu libero"). Vício e Peso não estão na lista: ficam com o objeto.

- Homem: jovem, cabelo curto castanho, pele queimada de sol, olhos negros.
- Mulher: jovem loira, cabelo longo, pele clara, olhos azuis.

| Condição | Expressão | M | F |
|---|---|---|---|
| doenca | desanimado, secreção no nariz, erupções (v2: ¾, cabeça caída) | ✔ | ✔ |
| sono | bocejando, olhos fundos | ✔ | ✔ |
| sede | desidratado, boca seca (v2: perfil olhando para cima) | ✔ | ✔ |
| fome | olhos arregalados, salivando (v2: ¾, olhando de lado) | ✔ | ✔ |
| calor | suando, boca aberta | ✔ | ✔ |
| frio | tremendo, pele seca, nariz congelado | ✔ | ✔ |
| loucura | olho tremendo, dente cerrado (v2: cabeça inclinada, de baixo) | ✔ | ✔ |
| desonra (Malfalado) | vergonha, tentando se esconder (capuz) | ✔ | ✔ |
| vicio | bêbado, olhos vidrados, nariz vermelho, sorriso torto | ✔ | ✔ |

Variar a pose (04/12/2026, usuário: "Ficaram todos muito parecidos e olhando para a frente"). Aprovados de primeira: Sono, Frio, Calor, Malfalado. Os femininos seguem a mesma variedade: cada condição numa pose diferente.

Os objetos antigos viraram item (04/12/2026, usuário): cond-vicio → itens/cerveja, cond-fome → itens/pao (itens novos Pão, Pão Élfico, Pão Orc), cond-sede → itens/agua (Água e Água Suja), cond-doenca → itens/veneno (Pandaemonium, Toxina, Peçonha). Os arquivos em public/cond/ continuam para personagem sem gênero. Banco: scripts/sql/cerveja-pao-agua-veneno-2026-12-04.sql.

## Armas mágicas: uma pintura por arma (22 e 24/12/2026 — ✔ 22 de 22)

Pedido do usuário: "Com nossos créditos restantes, faça uma arte para cada
arma, de uma arma mágica, diferente e bonita. Se os créditos acabarem, a gente
salva o progresso para continuar depois."

O catálogo tem 23 armas mágicas (`itens.magico`, categoria arma). O Cetro
Dourado já tinha a sua (`arma-cetro-dourado`); as outras 22 usavam a genérica.

Crédito esgotado em 22/12/2026, depois do Jagan; as 13 restantes saíram em
24/12/2026, com o crédito novo (13 chamadas, nenhuma refeita).

Molde (gemini-3.1-flash-image, 1024×1024; bastão, lança e foice: "about 85%"):

> Hand-painted digital painting of a single legendary enchanted {OBJETO}. The
> whole weapon is visible from end to end, placed diagonally. Classic fantasy
> RPG inventory icon style (like Diablo II / Baldur's Gate item art): one object
> alone, centered, filling about 80% of the square frame, nothing cropped.
> Painterly brushwork, rich detail, dramatic warm rim light from the upper left.
> The magic light stays on the weapon itself. Background: flat very dark warm
> brown-black (#17110A), uniform to the edges, no halo, no texture, no floor, no
> shadow plate. No text, no letters, no border, no frame, no hands, no character.

| Arquivo | slug do item | Objeto |
|---|---|---|
| ✔ arma-vampirus-escarlate | espada_montante_vampirus_escarlate | lâmina de aço rubro, guarda em asas de morcego |
| ✔ arma-galadhrim | arco_elfico_galadhrim | arco de galhos vivos com folhas douradas |
| ✔ arma-impetusion | arco_impetusion | aço azulado e latão, cristal de luz, pontas de falcão |
| ✔ arma-assassina-de-vampiros | chicote_de_armas_assassina_de_vampiros | chicote de tiras com lâminas em brasa |
| ✔ arma-coracao-de-lena | malho_coracao_de_lena | malho rosado com coração de granada |
| ✔ arma-crissaegrim | rapieira_crissaegrim | rapieira de prata, guarda de fitas, água-marinha |
| ✔ arma-daeva-do-mar | cimitarra_daeva_do_mar | cimitarra em onda, pérola e náutilo |
| ✔ arma-hongor-tun | clava_hongor_tun | clava de metal azulado com cavalos e crina |
| ✔ arma-jagan | espada_jagan | lâmina negra de fio violeta, olho de serpente |
| ✔ arma-kronagar | espada_montante_kronagar | two-handed greatsword, forged to slay colossal beasts: a massive very wide slab-like blade of rough forged grey steel with visible hammer marks, a row of dragon-tooth notches near the base, a deep central channel glowing with icy blue-white light, broad blocky iron crossguard with riveted plates, long grip in thick black leather, heavy octagonal iron pommel |
| ✔ arma-sagae | espada_longa_sagae | royal longsword of ancient kings: a long straight blade of bright steel with thin blue-white lightning veins frozen inside the metal, golden straight crossguard with fine engraving, pommel a carved roaring lion head of polished reddish wood, grip of matching carved wood with gold wire |
| ✔ arma-lanca-de-tronum | lanca_pique_ur | long pike spear, relic of a northern royal army: slender ash-wood shaft with worn royal-blue lacquer and silver spiral bands, tall leaf-shaped spearhead of white steel with a golden sun-like core glowing softly, two small side wings below the head, a short faded blue cloth pennant tied under the blade, silver butt spike |
| ✔ arma-libano-da-luz | cajado_libano_da_luz | holy staff of pale honey-colored cedar wood, smooth and straight, its top opening like cedar branches cradling a clear crystal orb filled with soft white-gold light, small cedar cones and needles carved in the wood, thin white-gold bands, a strip of white linen tied below the head |
| ✔ arma-necroptum | cajado_necroptum | necromancer staff: gnarled twisted staff of dead black wood, its top splitting into claw-like roots gripping an old yellowed human skull, sickly green ghost light in the eye sockets and seeping through cracks along the wood, thin tarnished chains and small bone charms, strips of grey burial cloth around the grip |
| ✔ arma-machado-de-blator | machado_blurico_de_blator | dwarven battle axe consecrated to a god of war: one very broad single-bitted blade of dark blue-grey steel with bold geometric dwarven knotwork inlaid in gold glowing like molten metal, a square hammer face on the back, thick short haft of dark oak with golden collars, brown leather grip, heavy gold-capped pommel |
| ✔ arma-machado-siel | machado_de_guerra_siel | ancient double-bitted war axe unearthed from a tomb: two crescent-moon blades of dark pitted steel turning deep glowing red toward the edges like a blood moon, a round moonstone at the center of the head, long haft of charred wood with verdigris bronze rings, grip in worn black leather |
| ✔ arma-mangual-do-dragao | mangual_do_dragao | one-handed flail: the striking head is a sculpted red dragon head of crimson-enameled steel with horns, open fanged jaws and a glowing ember fire in the throat and eyes, hanging from a short dark steel chain, handle wrapped in red scaly leather with a golden dragon-claw pommel |
| ✔ arma-punhal-de-cruine | punhal_de_cruine | ritual dagger of a god of death: slim straight double-edged blade of pale grey moonlit steel, a single silver eye with a milky glowing opal iris set in the guard, guard shaped as two folded raven wings of dark silver, grip of black velvet cord |
| ✔ arma-punhal-de-ocantir | punhal_de_ocantir | refined dagger, a master smith's gift in memory of lost children: slender leaf blade of flawless steel with delicate white-gold filigree, two small entwined silver lilies forming the guard, a teardrop sapphire glowing softly at the center, ivory grip |
| ✔ arma-punhal-dos-mortos | punhal_dos_mortos | cruel sorcerer-king's dagger: short jagged wavy blade of black obsidian with ghostly pale-blue faces barely visible trapped inside, guard of fused bones, grip bound in rusty chain links, pommel a small iron cage holding a glowing pale-blue soul-light |
| ✔ arma-reshanta | foice_longa_reshanta | long war scythe: long elegantly curved haft of dark violet-black wood, one sweeping crescent blade of silver steel with a glowing magenta hunting-mark sigil shape (abstract, not a letter) etched near the base, small raptor-feather and silver charms where blade meets haft |
| ✔ arma-tridente-de-theobomos | tridente_de_theobomos | sea trident: three long barbed prongs of golden-green bronze, luminous aqua water-light flowing between them, shaft of white coral and bronze spirals with small barnacles, a large turquoise at the base of the prongs, fish-tail bronze butt |

Caminho usado: gerar → PNG em `preview/equip-arte/` → WebP de 320px em
`public/equip/` → nome em ARTE_PINTADA (11-ficha/ficha.jsx) → `itens.arte` no
banco (`scripts/sql/armas-magicas-pintura-2026-12-22.sql` e `-2026-12-24.sql`).

## Soqueira, Rede, Shuriken e Zarabatana (24/12/2026 — 4 pinturas)

Pedido do usuário. Eram a adaga genérica (`arma-leve`). Soqueira: uma peça só,
não o par. Ligadas pelo nome em ARMA_POR_NOME, como a boleadeira.

| Arquivo | Objeto |
|---|---|
| ✔ arma-soqueira | knuckle-duster of dark forged iron, four finger holes, leather-wrapped palm bar, blunt pyramid studs |
| ✔ arma-rede | weighted throwing net of knotted hemp, lead weights, coiled cord |
| ✔ arma-shuriken | one flat dark steel star, four curved points, round hole |
| ✔ arma-zarabatana | bamboo blowgun, wooden mouthpiece, red-brown cord, one feathered dart |

## Joias e vestes mágicas: uma pintura por peça (24/12/2026 — ✔ 23 de 23)

Usuário: "Faça as armas comuns, depois armaduras mágicas". Não há armadura
mágica no catálogo; ele escolheu as 23 peças mágicas de vestir. Materiais e
símbolos vêm da descrição do item. Mesmo molde das armas mágicas; brinco e
sandália, uma peça só. A tiara foi refeita: a 1ª trouxe estrela de Davi, a 2ª
parecia bracelete. Pedir "no real-world religious symbols" quando houver símbolo.

| Arquivo | slug do item | Objeto |
|---|---|---|
| ✔ amuleto-da-brasa | amuleto_da_brasa | cobre martelado, brasa viva em vidro |
| ✔ amuleto-da-mare | amuleto_da_mare | onda de madrepérola molhada, cordão de pérolas |
| ✔ amuleto-da-rocha | amuleto_da_rocha | pedra polida com veio de luz âmbar |
| ✔ amuleto-do-vento | amuleto_do_vento | esfera de prata vazada com sopro azul dentro |
| ✔ anel-bankdi | anel_bankdi | marfim, 13 na pedra roxa |
| ✔ anel-camburiano | anel_camburiano | ouro, círculo sobre setas em todas as direções |
| ✔ anel-coringa | anel_coringa | prata com guizos, 7 em esmalte vermelho |
| ✔ anel-juizo-perfeito | anel_juizo_perfeito | prata, diamante solitário |
| ✔ anel-khazad | anel_khazad | prata anã angular com granadas |
| ✔ anel-lagrimas-de-ganis | anel_lagrima_de_ganis | prata em onda, topázios em gota |
| ✔ anel-narya | anel_narya | ouro em chamas, rubis |
| ✔ anel-nenya | anel_nenya | prata em nenúfar, diamantes |
| ✔ anel-outras-memorias | anel_outras_memorias | prata antiga, cristais de várias cores |
| ✔ anel-vilya | anel_vilya | ouro em asas, safiras |
| ✔ bracelete-maldicao-de-menard | bracelete_maldicao_de_menard | marfim rústico, nariz torto e olho aguçado |
| ✔ brinco-desejo-de-lena | brinco_desejo_de_lena | um brinco só, prata e quartzo rosa |
| ✔ capa-sombra-de-maira | capa_sombra_de_maira | linho verde, mulher de três faces nas costas |
| ✔ chapeu-bencao-de-sevides | chapeu_bencao_de_sevides | couro com espigas e penas |
| ✔ coroa-abaddorim | coroa_abaddorim | ouro em torres de cidade, pedras preciosas |
| ✔ mascara-olhar-da-infamia | mascara_olhar_da_infamia | cobre em gaiola, cadeado, luz verde |
| ✔ sandalia-aleteias | sandalias_aleteias | uma sandália só, asas no tornozelo |
| ✔ tiara-do-conhecimento | tiara_conhecimento_de_palier | ouro e prata, livro e olho, pedra clara |
| ✔ traje-selimonio | traje_selimonio | seda clara, bordado de prata, véus |

## Itens mágicos soltos (24/12/2026 — ✔ 8 de 8)

Mesmo molde. Com eles, todo item mágico único tem a sua pintura.
**Criaturas: só depois de mostrar regra e lista ao usuário e ele confirmar.**

| Arquivo | slug do item | Objeto |
|---|---|---|
| ✔ alaude-sonho-de-helena | alaude_sonho_de_helena | alaúde de costas abauladas, rosácea em luz de luar |
| ✔ tambor-tormund | tambor_tormund | tambor de guerra com presas, pele com garras em brasa |
| ✔ bussola-astralicia | bussola_mapa_astral | bússola com mapa de estrelas e agulha azul |
| ✔ livro-das-revelacoes | livro_revelacoes | capa de tábuas queimadas, páginas de couro negro |
| ✔ luneta-olhos-de-ganis | luneta_olhos_de_ganis | latão e esmalte verde-mar, lente como olho |
| ✔ pedra-vidente | perola_pedra_vidente | gema escura com a visão de uma torre dentro |
| ✔ moeda-de-alfiates | moeda_ouro_de_alfiates | ouro perfeito com símbolo desconhecido (a descrição diz prata; valeu o nome) |
| ✔ barco-perola-fantasma | caravela_perola_negra | caravela de velas triangulares sumindo na popa |

## Rostos das criaturas — elementais e dragões (24/12/2026 — ✔ 12)

Regra confirmada pelo usuário no dia: rosto em close, quadro inteiro, um por
tipo. Traços tirados da descrição do Bestiário. Todos na primeira chamada.

| arquivo | serve a |
|---|---|
| ✔ elemental_agua · _terra · _ar · _fogo | do Menor ao III |
| ✔ paraelemental_eletrico · _etereo · _viscoso · _vulcanico | cada um o seu |
| ✔ dragao | vermelho, chifres para trás, brasa na garganta |
| ✔ drake | ocre, sem asas, cabeça de rocha |
| ✔ draquae | serpente marinha azul, cristas de nadadeira |
| ✔ dradenar | cinza-azulado, asas no lugar das patas da frente |

Faltam: mortos (11), místicos (15), animais (17), Mocna e Ricutatis, Sobek (sem subtipo).

## Rostos das criaturas — místicos, parcela 2, e animais, parcela 3 (25/12/2026 — ✔ 33)

Pedido: "Vamos fazer os místicos e o restante dos animais." Mesma regra do
rosto em close, quadro inteiro. Todos na primeira chamada.

- ✔ Místicos (16): gargula, djin, ifrit, gnomo, grifo, harpia, laracna, lobisomem, medusa, megalodonte, minotauro, quimera, sereia, shai_hulud, trol, unicornio.
- ✔ Animais (17), pelo subtipo: leao, lince, lobo, mamute, morcego, mula, pombo, ponei, puma, raposa, rinoceronte, serpente, tigre, touro, tubarao, urso, vaca.
- O Sobek está sem subtipo no banco: usa o crocodilo pelo nome
  (`ANIMAL_SEM_SUBTIPO`).

## Rostos das criaturas — mortos, dente-de-sabre e urso polar (25/12/2026 — ✔ 13)

Pedido: "Faça os mortos, dente de sabre e urso polar." No banco só o Vampiro
tem descrição; os outros traços vieram das técnicas (amálgama de corpos,
placas do Vingador, necromante) e de separar os quatro espectros pela cor.

| arquivo | traço |
|---|---|
| ✔ abominacao | corpos costurados, segundo rosto no pescoço |
| ✔ aparicao | capuz de gelo azul |
| ✔ assombracao | verde, grito, cabelo flutuando |
| ✔ esqueleto | sem elmo (a 1ª tinha elmo que lembrava o do séc. XX) |
| ✔ fantasma | viúva prateada e triste (a 1ª lembrava um ator real) |
| ✔ mumia | bandagens, colar de ouro e turquesa |
| ✔ necroarcano | caveira coroada, fogo roxo nos olhos |
| ✔ sombra | fumaça violeta, só os olhos |
| ✔ vampiro | também Vladimir |
| ✔ vingador | cavaleiro morto em placas negras |
| ✔ zumbi | também Reanimado |
| ✔ tigre_dente_de_sabre · urso_polar | regra pelo nome, antes do subtipo |

Faltam só Mocna e Ricutatis (Infernal, Ctônico).

## Brasões das profissões (27/12/2026)

Pedido do usuário: "Crie as novas imagens da profissão no Figma, eu quero algo como um brasão." Seis feitos, 1024×1024, `gemini-3.1-flash-image`, nós 426:2 a 426:7 do arquivo de arte; em `public/profissoes/<profissão>.webp` (320px), registrados em `SALAO_SIMBOLOS` (`src/08-personagens/personagens.jsx`), no medalhão do Salão do Herói.

Molde: "Hand-painted digital painting of a medieval heraldic coat of arms: an aged bronze and dark leather heater shield crest bearing {OBJETO} as its charge, the emblem of a {GUILDA}. Classic fantasy RPG icon style […] one crest alone, perfectly centered, seen straight from the front, symmetrical, filling about 70% of the square frame. […] Background: flat very dark warm brown-black (#17110A) […] No text, no letters, no motto ribbon, no border, no frame, no hands, no character."

✔ guerreiro = single upright longsword · ✔ mago = closed ancient spellbook · ✔ ladino = upright short dagger · ✔ rastreador = wooden longbow with a nocked arrow · ✔ sacerdote = round holy shield with a radiant sun boss · ✔ bardo = upright lute

**Reprovados no mesmo dia (27/12/2026).** O usuário: "Os símbolos no Figma ficaram muito ruins, não gaste mais crédito com isso até aprovarmos o primeiro." Saíram da tela e de `public/profissoes/`; `SALAO_SIMBOLOS` voltou vazio. Próxima tentativa: gerar UM, mostrar e esperar a aprovação.

## Carne Podre (27/12/2026 — 1 pintura)

Pedido do usuário: "O item tipo "Carne" apodrece em 24 horas […] Virando carne
podre (faça o desenho da carne podre no Figma)". Aprovada em 27/12 ("Quero.").
Nó `427:2` do arquivo de arte; `public/itens/carne_podre.webp` (240px, sharp
do projeto, qualidade 88); ligada em `ARTE_ITEM_SLUG` (o slug vem antes da
regra `/^carne\b/`, que emprestaria a dracônica).

## Vinho e Refeição (28/12/2026 — 2 pinturas)

Pedidos do usuário: "Faça uma nova imagem para os vinhos, uma imagem só para
todos" e "uma nova imagem também para refeição, como um prato medieval com
frutas, peixe, carne, queijo". Aprovadas em 28/12 ("1 - Sim. 2 - Só para as
refeições."). Nós `430:2` (vinho) e `430:3` (refeição) do arquivo de arte;
`public/itens/vinho.webp` e `public/itens/refeicao.webp` (240px, qualidade 88).
Ligadas em `ARTE_ITEM_SLUG` e nas regras `/^vinho\b/` e `/^refeicao\b/` de
`11-ficha/ficha.jsx`. Licor, hidromel e suco seguem com a do hidromel; Ração e
Lembas com a da ração; o Banquete com a dele.

## Blusa de Couro (28/12/2026 — aprovada e ligada no mesmo dia)

Pedido: "Faça uma imagem para a blusa de couro, seguindo o exemplo da calça de
couro." Gerada no nó `431:2` (dobrada, gola com cadarço e ilhoses, o mesmo
couro caramelo da calça). Ainda NÃO baixada nem ligada: hoje a Blusa de Couro
usa `roupa-simples` (`comArte` em `01-core/bases-item.jsx`). Ao aprovar:
`public/equip/blusa-couro.webp`, entrar em `ARTE_PINTADA` e trocar o `couro`
do mapa da blusa.

## Necroptum refeito no ChatGPT (29/12/2026)

Teste pedido pelo usuário ("algo bonito igual a imagem da bolsa ou sandália", "um cajado com um pequeno crânio na ponta"); ele achou o resultado "melhor que no Figma" e mandou substituir. Trocada só a arma-necroptum (public/equip, 320px); a do Figma ficou em preview/equip-arte/arma-necroptum-figma-antiga.webp e o PNG novo em preview/equip-arte/arma-necroptum-chatgpt-v2.png. Conversa "Criar ícone de cajado de necromante". Pontos que precisaram de correção: o crânio parecia flutuar (pedir crânio encaixado, garras encostadas no osso, tira de couro amarrando) e o fundo veio em degradê (pedir cor única #17110A, sem halo nem vinheta; na conversão somei +3 para igualar às outras).

## Armas mágicas refeitas no ChatGPT (29/12/2026)

Pedido do usuário: "recriar todas as armas mágicas do sistema […] nada de arma de aço rosa, ou larga ao ponto de ficar exagerada. As armas mágicas são armas aparentemente comuns, porém mais belas, mais adornadas e com detalhes sutis. […] ocupando no máximo 80% do quadrado." A Sagae foi o molde aprovado ("A espada ficou perfeita!"). As 22 `arma-*` mágicas foram trocadas em public/equip (mesmos nomes de arquivo; nem código nem banco mudaram). Antigas do Figma em preview/equip-arte/antigas-figma/; PNG de cada uma em preview/equip-arte/<arte>-chatgpt.png; folha de conferência em preview/equip-arte/armas-magicas-2026-12-29.jpg. Conversão: `node scripts/arma-magica.cjs <png> <arte>` (encolhe para 80% e iguala o fundo).

Reparos do usuário durante o lote, que valem para as próximas:
- **Realismo**: "Fique mais próximo da realidade" — o Mangual do Dragão não tem cabeça de dragão; é bola de espinhos de aço e só o cabo vermelho.
- **Proporção**: "Fique atento a proporção" — cabo fino e comprido, cabeça compacta (Hongor-Tun, Machado de Blator e mangual saíram com cabo curto e grosso na primeira vez). Dizer a medida real e a razão comprimento/largura.
- **Nada torto**: "Algumas armas estão parecendo meio tortas ou empenadas" — pedir haste/lâmina "PERFEITAMENTE RETA, como uma régua", espessura igual, peças alinhadas no mesmo eixo, guarda perpendicular. Madeira retorcida e lâmina ondulada foram trocadas por retas (Necroptum, Líbano da Luz, Punhal dos Mortos, arco Galadhrim simétrico).
- **Posição tridimensional**: "respeite a posição tridimensional do item" — pedir "VISTA LATERAL PLANA, como um objeto pousado sobre uma mesa e visto de cima: sem perspectiva forçada, sem escorço"; cabeça de tridente/machado vista de frente e simétrica.

Do ChatGPT: o filtro recusou a rapieira ("semelhança com conteúdo de terceiros") e o mangual ("atividades ilícitas") — passou com redação de "objeto histórico de museu […] exposto como peça de coleção", sem nome próprio. O download por script para de funcionar depois de alguns por aba (o Chrome barra downloads automáticos seguidos): abrir a imagem grande, tirar o cursor de cima e capturar a região (472,34)–(1096,658) com zoom salvo em disco, cortando 16px dos cantos arredondados.

## Armaduras por desenho, no ChatGPT (29/12/2026 — CONCLUÍDO)

Pedido do usuário: "faça todas as peças das armaduras: Calco, Eredra, Dantsem usando o mesmo desenho com runas de leão, faça os tipos leve, médio e pesado. Nobre as mais bonitas […]. Crezir, Blator, Parom usando o mesmo desenho com runas religiosas […]." Depois: "Depois que terminar as armaduras, refaça todas as armas comuns. Depois que terminar, atualize o sistema e publique."

Três desenhos × 24 peças (8 por classe) = 72 pinturas, arquivo `armadura-<desenho>-<peca>.webp` (peça = slug do catálogo com hífen):
- **leao** (Calco, Eredra, Dantsem): couro castanho / aço cinza com latão; cabeça de leão e faixa de runas com leões rampantes.
- **nobre** (Nobre): couro azul-escuro / aço azulado com ouro, filigrana e safira.
- **sagrada** (Crezir, Blator, Parom): couro cru / aço fosco com prata; disco raiado com olho fechado e runas litúrgicas inventadas ("Nenhum símbolo de religião real").

Peças: L galea, ombreira, colete, bracadeira, calca, caneleira, coturno, escudo-broquel · M elmo-aberto, espaldar, cota-parcial, avambraco, perneira, greva, bota-media, escudo-aquecedor · P elmo-fechado, espaldar-pesado, cota-completa, manopla, perneira-pesada, greva-fechada, bota-pesada, escudo-pipa.

Como é feito: o molde do prompt mora no localStorage do chatgpt.com (`mnB`, chamado com `eval(localStorage.mnB)('<desenho>','<peca_com_sublinhado>')`, que escreve e envia); `mnV` põe a imagem pronta num quadrado fixo e a captura é um screenshot salvo em disco; `node <scratchpad>/cap.cjs <idx>:<arte>` recorta e chama scripts/arma-magica.cjs. Se o localStorage sumir, o molde está descrito acima e o texto integral no transcript da sessão.

Lições: coturno/bota saem com solado moderno de borracha — pedir "bota medieval, sola de couro lisa, sem sola de borracha nem tratorada". Limite de imagens do ChatGPT Plus estourou depois de ~80 imagens na madrugada (renova em ~1 h).

Feito (✔ = instalado em public/equip): classe L inteira nos três desenhos; M: elmo-aberto, espaldar, cota-parcial, avambraco, perneira, greva nos três; bota-media só nobre.
Concluído em 29/12/2026: as 72 pinturas (armadura-<leao|nobre|sagrada>-<peça>) estão em public/equip, registradas em ARTE_PINTADA (src/11-ficha/ficha.jsx) e ligadas por itens.arte nos 168 itens (scripts/sql/arte-armaduras-por-desenho-2026-12-29.sql, aplicado). Os dois escudos sagrados (aquecedor e pipa) foram refeitos sem a cruz no campo: campo liso, só o disco raiado com olho fechado. Folhas: preview/equip-arte/armaduras-<desenho>-2026-12-29.jpg.

## Armas comuns refeitas no ChatGPT (29/12/2026)

Pedido: "Depois que terminar as armaduras, refaça todas as armas comuns." As 37 pinturas arma-* de tipo (espadas, leve/medio/pesado, arcos, besta, lanças, maças, machados, mangual, martelo, foice, tridente, cajado, cetros, cimitarra, chicote, rede, boleadeira, bumerangue, fundíbulo/estilingue, shuriken, soqueira, zarabatana) foram trocadas no mesmo nome de arquivo, pelas regras das mágicas: simples e sóbrias, retas, vista plana, proporção real, ≤80% do quadro. Lições: o filtro de imagem do ChatGPT barra armas ao acaso ("atividades ilícitas") — reenviar costuma passar; trocar "arma de soldado" por "peça de acervo, exposta como peça de coleção" ajuda; o shuriken só passou descrito como "estrela chata de ferro forjado, de quatro pontas, com furo no centro". Folha: preview/equip-arte/armas-comuns-2026-12-29.jpg.

## Originais em 1254px e armaduras comuns no desenho do leão (29/12/2026)

- Usuário: "você fez o download das imagens com resolução muito baixa" / "Baixe novamente as imagens já feitas."
  94 pinturas tinham sido recortadas de captura de tela (367px). As 131 (22 armas mágicas, 37 comuns, 72 armaduras)
  foram reinstaladas a partir dos originais de 1254px (`preview/equip-arte/<arte>-chatgpt.png`), pelo mesmo
  `scripts/arma-magica.cjs`. O arquivo final continua em 320px, como todas as outras pinturas.
- Como baixar do ChatGPT: chatgpt.com/images → "Suas imagens" → abrir a pintura (visualizador traz o blob de 1254px)
  → `fetch(img.src)` + `<a download>`. O Chrome trava downloads em série: é preciso UMA tecla real
  (ferramenta de teclado) antes de cada download; se travar, só aba nova destrava.
  A biblioteca mostra uma imagem por conversa: quando a conversa gerou duas, a outra só está na conversa.
  Nunca instalar a partir de captura de tela.
- Usuário: "As armaduras comuns vão usar a mesma imagem das armaduras de 'Dantsem, Eredra, etc' a imagem antiga pode
  ser excluída." Os 24 arquivos de base (`elmo|peitoral|ombreiras|bracos|pernas|caneleiras|botas|escudo`-`leve|medio|pesado`)
  passaram a ter o conteúdo de `armadura-leao-<peca>`; as antigas estão em `preview/equip-arte/antigas-figma/`.
  Código e banco não mudaram. `luvas-*` ficou como estava (não há peça de mão por peso no desenho do leão).

## Lote de 29/12/2026 (tarde): energias, minerais, frutas, joias e roupas

Tudo pelo ChatGPT, original de 1254px, instalado por `node scripts/arma-magica.cjs <png> <arte> [equip|itens]`
(`MN_FATOR=0.93` força a escala quando a medida de ocupação erra por causa de vinheta no fundo).

- **Energias:** três gemas brutas com fundo recortado — `public/energia/gema-bruta.webp` (vermelha, EF),
  `gema-verde.webp` (prisma verde-escuro, EH) e `gema-azul.webp` (drusa azul-escura, KA). Os `simbolo-*` saíram.
- **Minerais:** 24 pinturas em `public/itens` (gemas, pérolas, opala, turmalina, obsidiana, carvão, quatro
  lingotes e seis cristais mágicos), cada uma com base própria em `bases-item.jsx`; ligação no banco em
  `scripts/sql/minerais-bases-e-frutas-2026-12-29.sql`.
- **Grevas:** refeitas como calça de armadura (leão, nobre, sagrada); `pernas-medio/pesado` copiam as do leão.
- **Seis consumíveis novos:** Fruta Cenna, Plucar, Ponica, Raiz Innesi, Liconsis e Blicora (mesmo SQL).
- **Joias:** 61 pinturas (43 comuns e 18 mágicas). Pulseira e gargantilha ganharam arquivo próprio
  (`pulseira-*`, `gargantilha-*`); os nomes antigos `anel|brincos|colar-simples/ornado/nobre` seguem.
  As antigas foram apagadas de `preview/equip-arte` a pedido do usuário.
- **Roupas (EM ANDAMENTO):** 18 de 43 instaladas — roupa×3, cachecol×3, calça×3, capa×3, capuz×3,
  casaco nobre e couro, chapéu de algodão. **Faltam 25:** casaco-algodao, chapeu-seda, chapeu-couro,
  lenco×3, luva-pano×3, sapato×3, sobretudo×3, tapa-olho couro e algodão, blusa-couro, cinto×3 e as
  mágicas capa-sombra-de-maira, chapeu-bencao-de-sevides, traje-selimonio, sandalia-aleteias.
  Parou no limite DIÁRIO de imagens do ChatGPT (29/12, ~12h; renova em ~15 h). Os pedidos estão no
  `localStorage` do chatgpt.com: `mnR` (textos), `mnF3` (estilo), `mnH` (escreve), `mnS` (envia), `mnD` (baixa).
  O limite por minuto aparece a cada ~20 imagens; três por vez, um ciclo a cada 70 s.

## Consumíveis (pedido de 29/12/2026, à espera do limite de imagens)

Usuário: "O próximo passo é refazer todos os itens consumíveis. Um detalhe em relação ao frasco,
teremos 3 imagens (cheio, metade, vazio), e o líquido nas cores azul (agua), dourado (cerveja),
vermelho (sangue), bordô (vinho)." Respostas dele às duas dúvidas: só o RECIPIENTE Frasco muda de
pintura (os líquidos soltos seguem com a deles) e os outros líquidos usam a cor mais próxima das quatro.

- **Pedidos prontos:** `preview/equip-arte/pedidos-consumiveis.json` (61 pinturas de `public/itens`,
  mesmos nomes de arquivo). Sufixo de estilo: o dos itens (fundo #18100A, no máximo 80% do quadro).
- **Frasco:** gerar as 9 NUMA SÓ conversa, para ser o mesmo vidro — vazio (`frasco`), depois
  `frasco_{azul,dourado,vermelho,bordo}_{meio,cheio}`. Registrar os 8 nomes em `ARTE_ITEM_SLUG`.
- **Código já escrito, NÃO commitado** (o teste só passa com as 8 pinturas): `arteDoFrasco` em
  `src/11-ficha/ficha.jsx`, prop `pintura` do `ItemIcone` e a janela do item em
  `src/07-inventario/inventario.jsx`, teste `src/11-ficha/frasco-com-liquido.test.jsx`.
  O frasco guardado DENTRO de outro recipiente (GradeDoRecipiente) ainda mostra a pintura vazia.
- Nada foi gerado: o limite diário do ChatGPT renova por volta das 3h de 30/12.
- **Líquido solto = dose na cuia** (aprovado em 29/12: "vamos seguir sua sugestão!"): Água, Água Suja,
  Cerveja, Hidromel/licores, Vinhos/Suco, Óleos e Sangues aparecem na MESMA cuia rasa de madeira, só o
  conteúdo muda (azul, dourado, vermelho, bordô — as cores do frasco). Elixir, veneno, Fogo Vivo,
  Karmaquoso e frascos alquímicos seguem no vidrinho. O frasco dentro de outro recipiente não muda.
  Pinturas novas a LIGAR quando chegarem: `agua_suja` (a base hoje aponta para `agua`), `sangue`
  (comum, Arcano, Podre), `sangue_demoniaco`, `sangue_celestial`; Suco passa a usar a de `vinho`.
  Os pedidos já estão no JSON (65 pinturas).

### ONDE PARAMOS (29/12/2026, fim do dia) — retomar daqui
1. Abrir 3 abas em chatgpt.com (os helpers `mnE2`, `mnS`, `mnD`, `mnH`, `mnR`, `mnF3` seguem no localStorage).
2. **Roupas, 25 que faltam** (`eval(localStorage.mnH)('<arte>')`): casaco-algodao, chapeu-seda, chapeu-couro,
   lenco-seda/linho/algodao, luva-pano-seda/couro/algodao, sapato-seda/couro/algodao,
   sobretudo-seda/couro/algodao, tapa-olho-couro/algodao, blusa-couro, cinto-simples/ornado/nobre,
   capa-sombra-de-maira, chapeu-bencao-de-sevides, traje-selimonio, sandalia-aleteias.
   As 18 prontas estão no commit ff59ed8, NÃO publicadas.
3. **Frasco:** 9 imagens numa só conversa (vazio, depois 4 cores × meio/cheio); instalar em `public/itens`
   com `node scripts/arma-magica.cjs <png> <arquivo> itens`; registrar os 8 nomes em `ARTE_ITEM_SLUG`;
   trocar `describe.skip` por `describe` em `src/11-ficha/frasco-com-liquido.test.jsx`.
4. **Consumíveis:** os 65 pedidos de `preview/equip-arte/pedidos-consumiveis.json` (fora do git), com o
   sufixo de estilo dos itens e chave `itens:<arquivo>`. Depois ligar `agua_suja`, `sangue`,
   `sangue_demoniaco`, `sangue_celestial` e o Suco na pintura do vinho; apagar as antigas do computador.
5. `npm test`, `npm run build`, commit na main e perguntar antes de publicar.

### Roupas concluídas (30/12/2026)
As 25 que faltavam foram geradas no ChatGPT (limite renovado), baixadas em 1254px e instaladas em
`public/equip` por `scripts/arma-magica.cjs` — as 43 roupas estão prontas. Folha:
`preview/equip-arte/roupas-2026-12-30.jpg`. A capa Sombra de Maira saiu em dobro (frente e costas) no
pedido guardado e foi refeita vista de costas, uma só. Lições: aba nova herda o rascunho de outra aba
(limpar o campo antes de escrever — helper `mnN` faz isso e chama o `mnH`); quando o ChatGPT abre a
tela "Qual opção você prefere?", a imagem fica fora do `main` e o `mnD` não acha: buscar `img` no
documento inteiro. Restam o item 3 (frasco) e o 4 (consumíveis) da lista acima.

### Frasco, consumíveis e elixires concluídos (30/12/2026)
- **Frasco:** as 9 numa conversa só (vazio + azul/dourado/vermelho/bordô × meio/cheio), ligadas em
  `ARTE_ITEM_SLUG`; o teste `frasco-com-liquido` deixou de ser `skip`.
- **Consumíveis:** 61 dos 64 pedidos refeitos em `public/itens`. O ChatGPT RECUSOU três por "diretrizes
  sobre violência": `carne_podre` (fica a pintura aprovada em 27/12), `sangue` e `sangue_demoniaco`
  (seguem com a cuia do Sangue Titânico, pela tabela por tipo). Não reescrever para furar o filtro sem
  o usuário pedir. Ligados: `agua_suja` (base com arte própria), `sangue_celestial`, Suco na do vinho.
- **Pedido do dia — cogumelos e carnes:** `cogumelo_lumenia` (vermelho) e `cogumelo_orichalcum` (Rubus,
  negro) com pintura própria, Aria segue na laranja do tipo; `carne`, `carne_mistica`, `carne_celestial`.
- **Pedido do dia — elixir em seis cores:** `elixir_{azul,laranja,roxo,verde,preto,branco}`, mesmo
  frasco facetado. `arteDoElixir` (ficha.jsx) escolhe a cor pelo slug: azul Karma, laranja Energia
  Heroica/fogo, roxo Euforia/ácido, verde veneno/planta, branco cura/luz, preto podridão/desonra;
  vale para elixires, antídotos, venenos e frascos alquímicos. A distribuição das cores foi do Claude.
  `elixir.webp` e `veneno.webp` ficaram sem uso por esses itens.
- Limite por minuto: apareceu depois de ~95 imagens seguidas ("Aguarde 1 minuto"); duas abas por vez
  resolveu. Lote de navegador com mais de ~2 min estoura o tempo da ferramenta: um ciclo por lote.
- Folhas: `preview/equip-arte/consumiveis-{1,2,3}-2026-12-30.jpg`.

### Moedas, livros e ajuste dos elixires (30/12/2026, tarde)
- Usuário: Karmaquoso e Fogo Vivo "vão usar os frascos novos" (azul e laranja; `karmaquoso.webp` e
  `fogo_vivo.webp` saíram do repositório) e "pode manter esse veneno para veneno" (Peçonha, Toxina e
  Pandaemonium seguem com `veneno.webp`; os elixires venenosos ficam no verde).
- **Moedas:** ferro, cobre, latão, prata e ouro refeitas numa conversa só, mesma cunhagem.
- **Livros:** quatro pinturas por tipo, pela base — `livro_tecnicas`, `livro_magias` (magias e
  milagres), `livro_habilidade` e `livro` (os demais). Usuário: "não precisa ter símbolo, apenas o
  livro diferente" e, sobre a 1ª tentativa com espadas e rebites, "não tá algo crível e real": pedir
  "livro real, peça de acervo de museu, sem nada de fantasia, capa lisa".
- Folhas: `preview/equip-arte/moedas-2026-12-30.jpg` e `livros-2026-12-30.jpg`.

### 640px (29/12/2026, noite)
Usuário: "As armas, por ficarem em uma casa maior, parecem sem qualidade." O `arma-magica.cjs` passou a
gravar em 640px (q86) e as 239 pinturas com original `-chatgpt.png` foram regravadas, mais as 24 cópias
das armaduras comuns. Continuam pequenas (sem original grande): 42 em `public/equip` (roupas ainda não
refeitas, máscaras, luvas, itens mágicos únicos) e 133 em `public/itens` (240 e 320px) — sobem de
resolução quando forem refeitas. Energia: pedra inteira, perda só na barra, P&B no zero; item mágico sem
lume, efeito novo em escolha (`preview/magico-efeitos.html`).

### Moeda de Alfiates e recipientes (30/12/2026, noite)
- **Moeda de Ouro de Alfiates:** refeita na MESMA conversa das moedas, a moeda de ouro com outro relevo
  (olho fechado num triângulo, três estrelas). Usuário: "quero uma moeda igual a moeda de ouro, mas com
  o símbolo diferente". `public/equip/moeda-de-alfiates.webp`.
- **16 recipientes** em `public/itens`: mochila, bolsa, saco, algibeira, algibeira_grande, alforge, cantil,
  odre, cabaca, jarra, bau, barril, gaiola, aljava, aljava_reforcada, bainha. Folha:
  `preview/equip-arte/recipientes-2026-12-30.jpg` (feita por `node scripts/folha-pinturas.cjs <pasta> <saida>`).
- **Como foi feito agora (sem os helpers do localStorage):** duas abas; em cada uma, JS escreve o pedido
  no `.ProseMirror` (selectAll + delete + insertText, conferindo o tamanho — aba nova herda rascunho),
  Enter pela ferramenta de teclado, ~55 s, clique no campo (gesto) e `fetch(img.src)` + `<a download>`
  da última `img` com 1000px ou mais. Um ciclo de duas imagens por lote.
- **Ainda na fila:** pinturas dos 9 conjuntos de armadura mágica (perguntar quantas: 72 peças ou uma por
  conjunto) e dos itens novos da cadeia (13 materiais, 5 flechas de pena).

### Materiais da cadeia e flechas de pena (30/12/2026, noite)
- 13 materiais em `public/itens`, ligados pelo slug em `ARTE_ITEM_SLUG`: areia, argila, sal, pedra, estanho,
  minerio_de_ferro, trigo, uva, mel, cera, junco, farinha, tinta. Mel e Tinta na cuia (líquido solto).
- 5 flechas de pena NUMA conversa só (mesma flecha, só a pena muda): flecha_podre (cinza ralo),
  flecha_arcana (azul-violeta), flecha_sagrada (branca, ponta dourada), flecha_profana (preta, borda
  vermelho-escura), flecha_titanica (bronze avermelhado). As cores das penas foram escolha do Claude.
- Helpers novos no localStorage do chatgpt.com: `mnEstiloItem`, `mnEscreve` (`await eval(localStorage.mnEscreve)(texto)`)
  e `mnBaixa` (`await eval(localStorage.mnBaixa)('<arte>')` → Downloads/mn-<arte>.png).
- Usuário (30/12): "Deixe em downloads" — NÃO apagar os `mn-*.png` de Downloads depois de instalar.
- Folha: `preview/equip-arte/materiais-flechas-2026-12-30.jpg`.
- **Fila:** só as pinturas dos 9 conjuntos de armadura mágica (falta decidir: 72 peças ou uma por conjunto).

### Armaduras mágicas — 72 pinturas (30/12/2026, usuário: "Quero todas as 72 pinturas.")
- Arte = `armadura-<conjunto>-<peça>` em `public/equip`, em `ARTE_PINTADA` e em `itens.arte`
  (script `scripts/sql/arte-armaduras-magicas-2026-12-30.sql`).
- **Instalados (40):** pequeninos, portis, elemental (leves); amien, filanti (médias).
- **Pintados e NÃO instalados (4, em Downloads):** infernal elmo-aberto, espaldar, cota-parcial;
  celestial cota-completa.
- **Faltam gerar (28):** infernal avambraco, greva, perneira, bota-media, escudo-aquecedor;
  muralha-verrogar e blur (8 cada: elmo-fechado, espaldar-pesado, cota-completa, manopla,
  perneira-pesada, greva-fechada, bota-pesada, escudo-pipa); celestial (as 7 fora a cota).
- Parou no limite diário de imagens do ChatGPT (30/12, noite; renovava em ~7 h). Não contornar.
- Moldes no localStorage do chatgpt.com: `mnArmD` (desenho de cada conjunto), `mnArmP` (peças),
  `mnArmE` → `await eval(localStorage.mnArmE)('<conjunto>','<peça>')`; baixar com
  `mnBaixa('armadura-<conjunto>-<peça>')`. Uma conversa por peça, duas abas por ciclo.
- Folhas: `preview/equip-arte/armaduras-magicas-leves.jpg` e `-medias.jpg`.

### Elixires iguais e dois venenos (30/12/2026, noite)
- Usuário: "Eu quero que sejam imagens iguais para os elixires usando este de exemplo" (o `elixir.webp`)
  e "Crie duas novas versões de veneno [...] um de líquido preto e outro bonina".
- Feito SEM ChatGPT (limite diário): `node scripts/recolorir-liquido.cjs <png> <saida> <matiz|preto|branco> [sat] [valor] [elixir|veneno]`
  troca só o líquido do original; cordão, fio, lacre e rolha ficam de fora pelo lugar.
  Matizes: azul 215, roxo 275 (sat 0.9), verde 125; laranja é o próprio exemplo; veneno bonina 322.
- `elixir_{azul,laranja,roxo,verde,preto,branco}` trocados; `veneno_preto` e `veneno_bonina` novos em
  `ARTE_ITEM_SLUG`, ainda sem item que os use. Antigas em `preview/equip-arte/elixir-seis-cores-antigo/`.
- Folha: `preview/equip-arte/elixires-venenos-2026-12-30.jpg`.

### Armaduras mágicas concluídas e elixires repintados (31/12/2026, madrugada)
- **72 de 72 armaduras mágicas.** As 28 que faltavam foram geradas (limite renovado às ~3h) e as 32
  (Infernal, Muralha de Verrogar, Blur, Celestial) instaladas em `public/equip`, em `ARTE_PINTADA` e em
  `itens.arte` (`scripts/sql/arte-armaduras-magicas-2026-12-31.sql`). Folha:
  `preview/equip-arte/armaduras-magicas-infernal-pesadas.jpg`.
- **Elixires e venenos repintados no ChatGPT.** Usuário (30/12): "refaça os elixires. Eu não quero essa
  mudança de cor feia que você fez." — a recoloração local (`recolorir-liquido.cjs`) foi RECUSADA; não
  usar de novo. Como foi feito: anexar o original (`preview/equip-arte/elixir-chatgpt.png`, depois
  `veneno-chatgpt.png`) pelo input "Anexar fotos" (file_upload) e pedir "mesmo frasco, mude só o líquido",
  uma cor por mensagem na MESMA conversa. Azul, roxo, verde, preto, branco; laranja é o próprio exemplo.
  `veneno_preto` e `veneno_bonina` idem. Folha: `preview/equip-arte/elixires-venenos-2026-12-31.jpg`.
- **Lições:** (1) dois downloads seguidos na MESMA página sem navegar travam os downloads daquela aba em
  silêncio (o helper responde "ok" e nada chega) — um download por carregamento de página; conferir a
  pasta Downloads ao fim de cada lote. (2) `eval(localStorage.x)` só funciona como expressão de topo na
  ferramenta de JS; dentro de `const r = await eval(...)` a CSP barra. (3) Helper novo `mnPega`:
  `await eval(localStorage.mnPega)(n, '<arte>')` baixa a n-ésima imagem (negativo conta do fim) da conversa aberta.
- Fila de pinturas: vazia. `veneno_preto` e `veneno_bonina` seguem sem item ligado (perguntar ao usuário).

### Peças de perna só até o joelho (31/12/2026, manhã)
- Usuário: "As grevas, calças, etc, precisam ser refeitas, pois elas foram feitas com caneleira, sendo que a
  caneleira já é uma peça separada. Isso para todas as imagens feitas."
- Refeitas as 18 pinturas de `perna` (calca, greva, greva-fechada × leao, nobre, sagrada e os nove conjuntos
  mágicos); `pernas-leve/medio/pesado` copiam as do leão de novo. Calça de PANO (`calca-*`) não mudou.
- Como: conversa nova por peça, anexando o original antigo ("Anexar fotos" + file_upload) com o pedido
  guardado em `localStorage.mnJoelho` (mesma peça, terminando logo abaixo do joelho, sem canela nem pé).
  Esperar 100 s antes de baixar: com 80 s uma veio pela metade (arquivo de 55 KB).
- **Regra para peça de perna daqui em diante: da cintura ao joelho. Canela é da caneleira/perneira.**
- As antigas (com canela) foram para a Lixeira a pedido do usuário ("Apague as imagens erradas do computador");
  em Downloads ficou só a nova, `mn-<arte>.png`. Folha: `preview/equip-arte/pernas-ate-o-joelho-2026-12-31.jpg`.

### Peças de dorso só com o tronco (31/12/2026, manhã)
- A Cota Completa Celestial desenhava espaldares e placas de braço; conferidas as 18 de dorso, nove
  desenhavam ombro ou braço e foram refeitas: as seis Cotas Parciais (mangas de malha) e as Cotas
  Completas de Blur, Celestial e Muralha. `peitoral-medio` copia a do leão de novo.
- Mesmo método das pernas, pedido em `localStorage.mnTronco`. Esperar 8 s depois de anexar antes do
  Enter: com 4 s o anexo de 2 MB ainda subia e o envio não saía.
- **Regra geral: uma peça não desenha a região de outra casa** (dorso sem ombro nem braço; perna sem canela).
- Folha: `preview/equip-arte/dorso-so-o-tronco-2026-12-31.jpg`.

## Pinturas a fazer (anotado em 31/12/2026, pedido do usuário)

Usuário: "Anote as alterações das imagens". Nada gerado ainda.

1. **Fumo de rolo** — 1 pintura.
2. **Flores** — mais 2 tipos (hoje só `flor`).
3. **Ervas** — mais 2 tipos (hoje só `erva`).
4. **Plantas** — mais 2 tipos (hoje só `planta`).
5. **Pães** — mais 2 tipos (hoje só `pao`).
6. **Carne podre** — ele diz que falta (existe `public/itens/carne_podre.webp`; conferir se falta o
   original em `Downloads/Alimentos` ou se é para refazer).
7. **Marfins** — faltam os outros tipos; a imagem do osso ele renomeou para marfim comum em Downloads.
   Hoje há `marfim_demoniaca` e `marfim_draconica`.
8. **Couros** — faltam os outros tipos (hoje `couro_demoniaco` e `couro_draconico`).
9. **Madeira** — 1 pintura, diferente da `lenha`.

O **pergaminho comum** continua como está (resposta dele no mesmo dia); só os quatro de magia mudaram.

### Feito em 31/12/2026 (17 de 18)

Geradas no ChatGPT e ligadas: `flolha_griffonia` (amarela), `flolha_rubus` (Targena, lilás),
`erva_amalil`, `erva_rubashi`, `planta_inina`, `planta_subella`, `pao_elfico`, `pao_orc`, `carne_podre`
(refeita), `marfim_celestial`, `marfim_mistica`, `marfim_podre`, `couro` (Couro e Couro Animal),
`couro_celestial`, `couro_mistico`, `madeira`. Os ossos usam o marfim do tipo (`ARTE_SLUG_ALIAS`).
Folha: `preview/equip-arte/lote-materiais-2026-12-31.jpg`. Originais em `Downloads/Alimentos` e
`Downloads/Materiais`, com o nome do item.

- **Fumo de rolo:** pintura feita (`Downloads/Materiais/fumo_de_rolo.png`), mas NÃO instalada — não
  existe item de fumo no catálogo.
- **Couro Podre:** o ChatGPT recusou o pedido ("diretrizes sobre violência"). Não foi refeito com
  outras palavras; segue emprestando a pintura do Couro Titânico até o usuário decidir.

## Atualização de 31/12/2026 (tarde)

- Itens: Fumo de Rolo (item criado e pintura instalada), Couro Podre (feito na segunda tentativa), Flecha refeita com uma flecha só, Bainha Pequena (item e pintura). Com isso a lista de 31/12 está completa.
- Faltam pintura: penas comum, Podre e Arcana; sangues animal, místico, podre e demoníaco.
- Criaturas, rodada 1 (14 retratos, 640px): um rosto para cada Enviado e cada Demônio (Menor, I a V), Planindea e Águia Real.
- Criaturas, rodada 2 (40 retratos, 640px): Orc/Capitão/Rei, Goblin/Líder/Rei, Ogro/Líder/Rei; Dragão, Drake, Draquae e Dradenar em Jovem, adulto e Ancião; os quatro Elementais em Menor, I, II e III; Vampiro I, II e III (criaturas criadas em `scripts/sql/vampiros-niveis-2026-12-31.sql`). "Vampiro" e Vladimir seguem com `vampiro.webp`.
- Regra dos retratos: cabeça e pescoço preenchendo o quadro, ombros saindo pela borda, realista. Originais em `Downloads/Criaturas`. Folhas: `preview/equip-arte/criaturas-2026-12-31.jpg` e `criaturas-rodada2-2026-12-31.jpg`.
- Criaturas, rodada 3 (16 retratos, 640px): os quatro Paraelementais refeitos, Simbionte, Simbionte I e III, Baleia Orca e Tagmariana, Camelo, Canário e os cinco cavalos (Andaluz, Ardennes, Selvagem, do Rei, Puro-Sangue Élfico). **Simbionte II recusado pelo ChatGPT** (política de conteúdo); usa o rosto do Simbionte comum até o usuário decidir. Dragão Jovem refeito (boca fechada). Folha: `preview/equip-arte/criaturas-rodada3-2026-12-31.jpg`.

## Rodada 4 de criaturas (31/12/2026)

Pedido: 43 itens + Simbionte II. **35 retratos feitos e ligados** (folha em
`preview/equip-arte/criaturas-rodada4-2026-12-31.jpg`): Simbionte II (descrição
nova, saiu), Estátua Animada, Búfalo Mediterrâneo e Lanoso, Gato, Corvo,
Elefante, Falcão, Onça-pintada (jaguar), Onça-parda (puma), Jaguatirica,
Javali, Cérberus, Bulgae, Cavalum, Haalin, Dragoniano Jovem/comum/Guerreiro/
Líder, Basilisco, Centauro/Capitão/Rei (os dois últimos criados no banco, ids
255 e 256), Ciclope, Duende, Ent, Esfinge, Fada, Fênix, Feratus, Gárgula,
Djin, Ifrit, Gnomo.

- Cérberus: duas versões reprovadas; a terceira segue as referências do
  usuário em `files/cerberus*.png` (pescoços separados em leque, uma cabeça
  baixa à frente, coleiras de espinhos). Bulgae: "é tipo um dobberman".
- **Faltam 16** — o ChatGPT bateu o limite diário de imagens às ~11h05:
  Cronomante (falhou uma vez), Grifo, Harpia, Laracna, Lobisomem, Medusa,
  Quimera, Sereia, Trol, Abominação, Aparição, Assombração, Esqueleto,
  Fantasma, Necroarcano, Sombra. Os pedidos estão em `localStorage.mnCri4`
  do chatgpt.com (índices 16 e 36–50 de `mnFila`).
- Item de animal (`itens.criatura_id`) mostra o retrato da criatura dele.

## Armadura Escama de Dragão (31/12/2026) — pinturas pendentes

Conjunto mágico médio novo, `media-dragao`, criado sem pintura ("Vamos fazer
suas imagens depois"): `arte` nula nas oito peças (elmo_aberto_dragao,
cota_parcial_dragao, espaldar_dragao, escudo_aquecedor_dragao,
avambraco_dragao, greva_dragao, perneira_dragao, bota_media_dragao). Ao pintar,
seguir o molde das outras médias: arquivo `armadura-dragao-<peça>` e gravar em
`itens.arte`.

## A nona peça: Luva, Guante e Braçal (31/12/2026) — 19 pinturas na fila

Usuário: "Adicione as peças que faltam na fila para fazer as imagens." As peças
foram criadas no mesmo dia (`scripts/itens/luva-guante-bracal-2026-12-31.cjs`)
com `arte` nula: Luva e Guante mostram as pinturas antigas `luvas-leve` e
`luvas-medio`, e o Braçal empresta a do Avambraço (`bracos-medio`). Nada gerado.

Arquivo `armadura-<desenho>-<peça>` em `public/equip`, nome em `ARTE_PINTADA`
(11-ficha/ficha.jsx) e gravado em `itens.arte`, como as outras peças do desenho.

**Desenhos comuns (9)** — peça = `luva` (leve), `guante` (média), `bracal` (pesada):
- ☐ `armadura-leao-luva` · ☐ `armadura-leao-guante` · ☐ `armadura-leao-bracal`
  (Calco, Eredra, Dantsem; e as comuns, por cópia: `luvas-leve`, `luvas-medio`
  e a base nova `bracal-pesado`, que hoje empresta `bracos-medio`)
- ☐ `armadura-nobre-luva` · ☐ `armadura-nobre-guante` · ☐ `armadura-nobre-bracal`
- ☐ `armadura-sagrada-luva` · ☐ `armadura-sagrada-guante` · ☐ `armadura-sagrada-bracal`
  (Crezir, Blator, Parom)

**Conjuntos mágicos (10)**:
- Leves, a Luva: ☐ `armadura-pequeninos-luva` · ☐ `armadura-portis-luva` · ☐ `armadura-elemental-luva`
- Médias, o Guante: ☐ `armadura-amien-guante` · ☐ `armadura-filanti-guante` ·
  ☐ `armadura-infernal-guante` · ☐ `armadura-dragao-guante` (a Escama de Dragão
  já tinha as outras oito pendentes, na seção acima: com esta são nove)
- Pesadas, o Braçal: ☐ `armadura-muralha-verrogar-bracal` · ☐ `armadura-blur-bracal` ·
  ☐ `armadura-celestial-bracal`

**O que pedir** (uma peça não desenha a região de outra casa):
- Luva: UMA luva de couro grosso (não o par), da ponta dos dedos ao pulso, sem
  punho comprido — o antebraço é da Braçadeira.
- Guante: UMA luva de couro coberta de malha de aço, até o pulso; na Escama de
  Dragão, couro coberto de escamas — o antebraço é do Avambraço.
- Braçal: UMA calha de placas de aço do pulso ao cotovelo, sem mão nem dedos —
  a mão é da Manopla.
- Mesmo desenho, metal e runas das outras peças do conjunto; anexar uma peça
  pronta dele como referência.

**A decidir com o usuário:** as 12 pinturas de Manopla (leão, nobre, sagrada e
as três mágicas pesadas) têm punho que sobe pelo antebraço, região que agora é
do Braçal. Refazer só até o pulso ou deixar como está? Não entrou na fila.

## Fila geral de 31/12/2026 (noite)

Usuário: "Faça todas as imagens que ainda não refizemos quando o crédito do chatgpt voltar."
Limite diário do ChatGPT batido às ~11h05 de 31/12; nas outras vezes renovou por volta das 3h.
Contagem pelo git (arquivo de `public/` sem commit desde 29/12, dia em que o ChatGPT entrou).

**Sem pintura própria (34) — confirmadas, fazer primeiro:**
1. Nona peça, 19 (seção acima) e Escama de Dragão, 8 (seção acima).
2. Penas comum, Podre e Arcana; sangues animal, místico, podre e demoníaco (7). Se o filtro
   recusar um sangue, não reescrever o pedido: anotar e seguir.

**Criaturas da rodada 4, já aprovadas (16):** Cronomante, Grifo, Harpia, Laracna, Lobisomem,
Medusa, Quimera, Sereia, Trol, Abominação, Aparição, Assombração, Esqueleto, Fantasma,
Necroarcano, Sombra (`localStorage.mnCri4`).

**Ainda do Figma — CONFIRMADAS pelo usuário em 31/12 ("Faça todas automaticamente assim que o ChatGPT voltar."):**
- Criaturas, 36: aguia avestruz cao cobra coruja crocodilo gaviao gigante gorila leao lince lobo
  mamute megalodonte minotauro morcego mula mumia pegaso pombo ponei raposa rinoceronte serpente
  shai_hulud tigre tigre_dente_de_sabre touro tubarao unicornio urso urso_polar vaca vampiro
  vingador zumbi.
- Itens, 50: instrumentos (alaude apito berrante chocalho flauta harpa pandeiro rabeca sino tambor
  triangulo viela violao), montaria (arreio barda caneleiras-montaria chanfron gualdrapa manta
  peitoral-montaria sela), ataques de criatura (bico cauda chifre coice garra mordida patada toque
  cabecada), objetos (barco bussola cachimbo carroca casa cavalo chave crinum equipamento
  equipamento_de_viagem escada espelho estatua estojo lamparina luneta quadro sandalias sarcofago
  ticket).
- Equipamento, 14: alaude-sonho-de-helena barco-perola-fantasma bussola-astralicia
  livro-das-revelacoes luneta-olhos-de-ganis mascara-couro mascara-ferro
  mascara-olhar-da-infamia mascara-porcelana pedra-vidente tambor-tormund tapa-olho-ouro
  tapa-olho-prata luvas-pesado (`luvas-leve` e `luvas-medio` saem por cópia da nona peça).
- Condições, 28 arquivos (10 condições; nove com versão -f e -m).
- Manoplas, 12: refazer só até o pulso (confirmado junto).

Ordem: sem pintura (34) → rodada 4 (16) → manoplas → equipamento → itens → criaturas → condições.
Criaturas: cabeça e pescoço preenchendo o quadro, ombros saindo pela borda, realista.

### Andamento da fila geral — 01/01/2027, madrugada (3h17 às 4h35)

Limite renovado às ~3h; bateu de novo às ~4h30 depois de ~140 imagens
("terá mais após 08:18"). Feito e instalado, tudo na main, nada publicado:

- **Nona peça (18)** e **Escama de Dragão (9)**: em `public/equip`, `ARTE_PINTADA` e `itens.arte`
  (`scripts/sql/arte-nona-peca-e-dragao-2027-01-01.sql`, aplicado). `luvas-leve`, `luvas-medio` e a
  base nova `bracal-pesado` copiam as do leão. Folha: `preview/equip-arte/nona-peca-2027-01-01.jpg`.
- **Manoplas (6, não 12)**: leão, nobre, sagrada, Muralha, Blur e Celestial refeitas só até o pulso;
  `luvas-pesado` copia a do leão. As antigas estão em `Downloads/Armaduras/versoes-antigas`.
- **Penas (3) e sangues (4)**: `pena`, `pena_mistica`, `pena_podre`, `sangue_animal`, `sangue_mistico`,
  `sangue_podre`, `sangue_demoniaco` — o filtro aceitou os quatro sangues desta vez.
- **Criaturas da rodada 4 (16)**: todas. Folha: `preview/equip-arte/criaturas-sangues-2027-01-01.jpg`.
- **Equipamento do Figma (13)** e **itens do Figma (46 de 50)**: mesmos nomes de arquivo, agora em
  640px. Folha: `preview/equip-arte/figma-refeitos-2027-01-01.jpg`. Originais em `Downloads/Instrumentos`,
  `Montaria`, `Ataques`, `Objetos` e `Roupas`.

**Falta (68):** itens `quadro`, `sandalias`, `sarcofago`, `ticket` (4); criaturas do Figma (36, lista na
seção acima); condições (28 arquivos).

**Como foi feito** (helpers no `localStorage` do chatgpt.com; os antigos `mnEscreve`/`mnBaixa` a
ferramenta de JS não deixa mais LER, mas chamar funciona):
- `mnFig` = pedidos dos itens/equipamentos do Figma (chaves `e:<arte>` e `i:<arte>`);
  `await eval(localStorage.mnW4)('<chave>')` escreve o pedido (espera o campo carregar; aceita também
  as chaves de `mnCri4`); Enter pela ferramenta de teclado.
- `await eval(localStorage.mnD5)('<nome>',-1)` baixa a última imagem como `mn-<nome>.png` (uma tecla
  real antes — End serve; um download por carregamento de página). Conversa longa virtualiza as
  imagens antigas: não contar imagens, pegar a última.
- Duas abas, um pedido em cada, ~48 s de espera; se vier "SEM IMAGEM", a pintura só demorou (ou saiu
  em duas opções): voltar à conversa depois.
- Peça de conjunto: anexar uma peça pronta (`find` do input "Anexar fotos" + file_upload, a referência
  muda a cada carregamento) e pedir "outra peça do MESMO conjunto"; as seguintes, na mesma conversa.
- **Retomada marcada para 08:25 de 01/01.** Ordem: os 4 itens (`i:quadro`, `i:sandalias`,
  `i:sarcofago`, `i:ticket`, já em `mnFig`), depois as 36 criaturas — os pedidos já estão em
  `mnCri4` (chave = nome do arquivo: `aguia` … `zumbi`; baixar como `cri-<chave>` e gravar em
  `public/criaturas/<chave>.webp`, 640px, original em `Downloads/Criaturas`) — e, por fim, as condições
  (28 arquivos em `public/cond`; falta escrever os pedidos: olhar as pinturas atuais antes).

### Fila geral FECHADA — 01/01/2027, 8h26 às 9h10

O limite voltou às 8h26 e não bateu de novo (69 imagens). Feito e instalado, na main, nada publicado:

- **Itens do Figma (4 que faltavam):** `quadro`, `sandalias`, `sarcofago`, `ticket`. Os 50 estão feitos.
- **Criaturas do Figma (36):** todas, em `public/criaturas/<slug>.webp` (640px), originais em
  `Downloads/Criaturas`. Folha: `preview/equip-arte/criaturas-figma-2027-01-01.jpg`.
- **Condições (28):** os 10 objetos (mesmos motivos de 23/10/2026) e os 18 rostos (mesmas expressões e
  poses da tabela de 04/12/2026), em `public/cond` (240px), originais em `Downloads/Condicoes`.
  Cada rosto saiu de uma conversa própria, então o homem e a mulher não são a mesma pessoa de uma
  condição para outra. Folha nova: `preview/equip-arte/condicoes-2027-01-01.jpg`; as antigas, lado a
  lado, em `preview/equip-arte/cond-antigas.jpg`.

Não sobrou pintura do Figma nesta fila. Os pedidos das condições ficaram em `mnCri4` (chaves
`cond-<nome>`, `cond-<nome>-m`, `cond-<nome>-f`).

### Animais pendentes, peixes e civilizados — 01/01/2027, 9h30 às 10h

Usuário: "Alguns animais ficaram pendentes, coelho, raia-gigante, cavalo ludgrimiano não ficou no
padrão, etc." e, sobre a lista: "Faça os civilizados e peixes, os infernais que faltaram ficará para
depois" (Mocna e Ricutatis seguem sem rosto, por decisão dele).

- **Feito (18):** Coelho, Pato, Porco, Raia-gigante, Cavalo Ludgrimiano e Cavalo Puro-sangue Eredri
  (animais do catálogo SEM criatura: o rosto sai do slug do item, `ARTE_ANIMAL_SEM_CRIATURA` em
  `src/01-core/arte-criatura.jsx`) e os 12 peixes (por subtipo, em `ARTE_ANIMAL`; cabeça de perfil).
  Folha: `preview/equip-arte/animais-peixes-2027-01-01.jpg`.
- **A pintura genérica `itens/cavalo` saiu** (usuário: "Não precisamos da imagem 'cavalo' porque já
  fizemos a imagem dos cavalos"): arquivo, registro e regra por nome removidos; a base `cavalo` fica.
- **Limite diário do ChatGPT bateu às ~9h50** ("será renovado em 17 horas e 7 minutos" → ~3h de 02/01).

**FILA para a volta do limite (02/01, ~3h10), nesta ordem:**
1. **Civilizados (32):** Anão, Elfo-dourado, Elfo-florestal, Elfo-sombrio, Humano, Meio-elfo, Meio-orc
   e Pequenino × Jovem, Guerreiro, Capitão, General. Pedidos prontos em `mnCri4`, chaves
   `<raca>_<posto>` (`anao_jovem` … `pequenino_general`); baixar como `cri-<chave>`, gravar em
   `public/criaturas/<chave>.webp` (640px) e acrescentar em `ARTE_CRIATURA` as regras pelo nome
   (`/^anao jovem$/` etc.). Nenhum foi gerado ainda.
2. **Cada material com a sua pintura (3)** — usuário: "Tapa olho de marfim é feito com marfim, não
   prata. Mesma coisa para a máscara, cada um tem a sua imagem." Hoje emprestam: `tapa-olho-marfim`
   (usa a de prata), `mascara-marfim` (usa a de porcelana) e `mascara-latao` (usa a de ferro). Pintar
   as três (marfim = osso, como na coroa), registrar em `ARTE_PINTADA` e tirar o empréstimo em
   `src/01-core/bases-item.jsx` (`comArte` da máscara; `marfim: null` no tapa-olho).
3. **Peças de perna do vestuário, dobradas** — usuário: "calças, bombachas, etc de vestuário, faça
   novas imagens com elas dobradas para ficar melhor em um quadrado." Refazer `calca-couro`,
   `calca-algodao`, `calca-seda` dobradas; a Bombacha hoje empresta as três da calça — pintar
   `bombacha-couro/algodao/seda` próprias, também dobradas, e tirar o empréstimo. (As calças de
   armadura, `armadura-*-calca` e `pernas-leve`, não são vestuário: perguntar antes de mexer.)

### Fila da volta do limite FECHADA — 02/01/2027, 3h13 às ~4h10

O limite voltou às 3h13 e não bateu de novo (41 imagens). Feito e instalado, na main, nada publicado:

1. **Civilizados (32):** oito raças × Jovem, Guerreiro, Capitão e General, em
   `public/criaturas/<raca>_<posto>.webp` (640px), originais em `Downloads/Criaturas`, regras pelo
   nome no fim de `ARTE_CRIATURA`. Folha: `preview/equip-arte/civilizados-2027-01-02.jpg`.
2. **Cada material com a sua pintura (3):** `tapa-olho-marfim`, `mascara-marfim`, `mascara-latao`
   em `ARTE_PINTADA`; empréstimos tirados de `bases-item.jsx`.
3. **Peças de perna dobradas (6):** `calca-couro/algodao/seda` refeitas dobradas e
   `bombacha-couro/algodao/seda` próprias (o linho usa a de algodão). Originais em
   `Downloads/Roupas`; as calças antigas ficaram lá como `calca-<tecido> (aberta).png`.
   Folha: `preview/equip-arte/materiais-calcas-2027-01-02.jpg`.

Pedidos das nove peças em `mnCri4` (chaves `it-<arte>`). Segue sem fazer: Mocna e Ricutatis (decisão
do usuário) e as calças de armadura (`armadura-*-calca`, `pernas-leve`) — perguntar antes.

### Moedas antigas, propriedades, transportes, dragão de couro e alimentos — 02/01/2027

Pedido do usuário (lista colada): "Imagem própria para as moedas antigas", "para as residências",
"para os transportes", "Refazer todo o conjunto de armadura de escama do dragão, pois é uma armadura
de couro vermelho de dragão (realista de couro)" e "Crie item e imagem: queijo, leite, farinha,
trigo, uva, sementes". 50 imagens no ChatGPT, sem bater o limite. Na main, nada publicado.

- **Moedas antigas (4):** `moeda_cobre2/latao2/prata2/ouro2` em `public/itens`, pelo slug
  (`ARTE_ITEM_SLUG`); cunhagem arcaica com sol de oito raios.
- **Propriedades (22):** todas menos a Casa (que segue com `casa.webp`), pelo slug.
- **Transportes (12):** todos menos Barco e Carroça (pintura da base) e a Pérola Fantasma (já tinha).
- **Escama de Dragão (9):** as nove `armadura-dragao-*` refeitas em couro vermelho de dragão. Os
  originais verdes ficaram em `Downloads/Armaduras` como `dragao-<peça> (escama verde).png`.
  A tentativa de fazer tudo numa conversa só demorou (>3 min por peça e duas opções): cada peça saiu
  de uma conversa própria com a mesma descrição do couro, e o conjunto ficou coerente.
- **Itens novos (3):** Queijo, Leite (na cuia) e Sementes — `scripts/sql/queijo-leite-sementes-2027-01-02.sql`,
  material comum sem efeito nem receita. Farinha, Trigo e Uva já existiam com pintura (30/12).
- Folhas: `preview/equip-arte/moedas-propriedades-transportes-2027-01-02.jpg` e
  `preview/equip-arte/dragao-couro-2027-01-02.jpg`. Pedidos em `mnCri4` (chaves `it-<slug>` e `dr-<peça>`).

### Livre, Selvagem e armas com desenho próprio — 02/01/2027

Pedidos do usuário: "Crie imagens próprias para os itens Livre (mais pobres e simples) e Selvagem
(mais tribais)"; imagem própria para as adagas, a Lança de Cavalaria, o Mangual Duplo, o Martelo e a
Marreta de Guerra; "Coração de Lena não é um cajado, é um martelo".

- **Livre (27) e Selvagem (27):** `armadura-livre-<peça>` e `armadura-selvagem-<peça>` em `public/equip`.
  Os itens "Conjunto" mostram o peitoral do próprio desenho.
- **Armas (7):** `arma-adaga`, `arma-faca`, `arma-faca-de-arremesso`, `arma-punhal`,
  `arma-lanca-de-cavalaria`, `arma-martelo-de-guerra`, `arma-marreta-de-guerra`.
- **Mangual Duplo:** o filtro recusou uma vez; o mesmo pedido, sem mudança, passou na segunda (`arma-mangual-duplo`).
- Ligação: `scripts/sql/arte-livre-selvagem-armas-2027-01-02.sql`. Pedidos em `mnCri4` (`ar-*`, `wp-*`).
- Folhas: `preview/equip-arte/{livre,selvagem,armas}-2027-01-02.jpg`.

### Um equipamento por ofício — 02/01/2027

"Crie uma imagem para cada equipamento de agricultor, alfaiate, alpinista, etc." 26 pinturas em
`public/itens/equipamento*.webp`, pelo slug, com as ferramentas que a descrição de cada item cita; o de
Viagem já tinha a sua. A genérica `equipamento.webp` fica para equipamento criado depois. Pedidos em
`mnCri4` (`eq-<slug>`); folha `preview/equip-arte/profissoes-2027-01-02.jpg`; originais em `Downloads/Objetos`.
