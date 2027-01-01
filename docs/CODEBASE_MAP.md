---
last_mapped: 2026-10-27T00:11:07Z
total_files: 480
total_tokens: 1659736
---

# Mapa da base de código — Menestrel

> Gerado pelo Cartographer em 27/10/2026, a partir da leitura de `src/` inteiro
> (sem os `*.test.*`, que são 1,1 M dos 1,66 M de tokens do repositório).

O Menestrel é um SaaS para mesas de RPG do sistema **Tagmar**: o Mestre conduz
uma história com relógio, clima, loja e batalha; o Jogador tem uma ficha viva,
inventário, diário e companheiros. Vite + React 19 + Tailwind v4 + Supabase.

---

## 1. A regra que explica o resto: fases no `window`

**Não há `import`/`export` entre as fases.** Cada arquivo `src/NN-*/…jsx`
declara funções no escopo do módulo e as publica em `window` com um
`Object.assign(window, { … })` no fim. Quem consome lê do `window`, quase
sempre no padrão defensivo:

```js
const f = (typeof decaimentoPorHoras === 'function' ? decaimentoPorHoras : null)
  || window.decaimentoPorHoras;
```

Esse padrão existe por duas razões: o módulo continua testável sozinho, e a
ordem de carga deixa de ser uma amarra rígida para virar uma preferência.

**A ordem de carga é regra de negócio, não acidente.** Ela está em
`src/main.tsx` e é a espinha dorsal da arquitetura — mover uma linha ali pode
deixar uma função `undefined` no `window` e o erro só aparece em runtime,
dentro de um `onClick`, em silêncio.

```mermaid
graph TB
    boot["bootstrap-globals<br/>(React, ReactDOM, THREE, supabase)"]
    css["index.css"]
    ui["components/ui-bridge → window.UI (shadcn)"]

    subgraph core["01-core — vocabulário e regras puras"]
        c1["copy · constants · helpers"]
        c2["inventario-helpers<br/>(+ concorrencia, casas)"]
        c3["bases-item · fabricacao · forca-minima<br/>efeito-temporario · grupo-afetado"]
        c4["animal-condicao · animal-experiencia · forma-raca"]
        c5["supabase · clima-desgaste"]
        c6["game-data · tecnicas-efeito<br/>magias-efeito · status-efeito"]
    end

    best["09-bestiario (fórmulas + editor de catálogo)"]
    shell2["02-shell (shaders, dados, tweaks)"]
    telas["04-auth · 05-convites · 06-historias"]
    inv["07-inventario (inventário, loja, fabricar)"]
    pj["08-personagens"]
    best2["09-bestiario (listas, fichas, lore)"]
    shell["10-shell (AdminConsole, relógio da mesa)"]
    ficha["11-ficha (a ficha do personagem)"]
    bat["12-batalha (motor + tabuleiro)"]
    dia["13-diario"]
    data["data/bridge (React Query)"]

    boot --> css --> ui --> core
    core --> best --> shell2 --> telas --> inv --> pj --> best2
    best2 --> shell --> ficha --> bat --> dia --> data
```

**A ordem exata** (`src/main.tsx`), que vale como índice do projeto:

```
01-core/copy · constants · helpers · inventario-helpers
01-core/bases-item · fabricacao · forca-minima · efeito-temporario · grupo-afetado
01-core/animal-condicao · animal-experiencia · forma-raca   ← registra Vampiro/Lobisomem
01-core/select-pill · quadro-linhas · quadro-tabela · quadro-indice · abas-formulario · supabase · clima-desgaste · game-data
01-core/tecnicas-efeito · magias-efeito · status-efeito
09-bestiario/ataques-criatura · criatura-formulas · catalogo-descritores · catalogo-editor
02-shell/shaders · dado-3d · dado-d20 · dado-d10 · tweaks-panel
04-auth/auth · 05-convites/convites · 06-historias/historias · inicio
07-inventario/inventario · inventario-janela · loja · fabricar · 06-historias/estoque-mestre
08-personagens/personagens · guia_personagem
09-bestiario/conhecido-jogador · painel-modal · bestiario · sugestoes-magias · itens-campanha
10-shell/shell · novo-padrao · galeria-imagens · testes-combate · diagrama-confeccao · contas · assinatura
11-ficha/atalhos-ficha · paginas-ficha · ficha   →   ../app.jsx (raiz do repo)
12-batalha/batalha · tabuleiro · arena       →   13-diario/diario
data/bridge   →   mount com <QueryClientProvider><App/></QueryClientProvider>
```

Dois arquivos de 01-core **não** aparecem nessa lista: `inventario-concorrencia`
e `inventario-casas` entram por `import` ES de dentro de `inventario-helpers`, e
`sessao-retry` de dentro de `supabase`. Não existe fase `03-*`.

---

## 2. Estrutura de diretórios

| Caminho | O que é |
|---|---|
| `src/01-core/` | Dados de Tagmar e **todas** as regras puras. Sem React, sem telas. |
| `src/02-shell/` | Shaders de fundo, dados d20/d10, painel de tweaks. `dado-3d.jsx` (17/11/2026): o d20 e o d10 em 3D (three + cannon-es, este baixado sob demanda) que rola por cima da tela e pousa no valor pedido; o `DadoD20` e o `DadoD10` o chamam e caem no 2D sem WebGL, com "reduzir movimento", nos testes e com a mesa no automático. |
| `src/04-auth/` | Login por Google e a primeira entrada ("vou mestrar"/"vou jogar"). |
| `src/05-convites/` | Convite de mesa (códigos, aceite, aventuras do jogador). |
| `src/06-historias/` | Histórias/mesas do Mestre, loja por cidade, estoque; `inicio.jsx` é a página do Mestre sem mesa (novidades do sistema, no lugar dos cards). |
| `src/07-inventario/` | Inventário, loja do jogador, bancada de fabricação. |
| `src/08-personagens/` | Lista de PJs, wizard de criação/evolução, guia das regras. |
| `src/09-bestiario/` | Catálogo (criaturas, itens, magias, técnicas, habilidades) e seu editor genérico. |
| `src/10-shell/` | O console: menu no topo, navegação, trilho da cena, relógio da mesa. |
| `src/11-ficha/` | A ficha do personagem e a do companheiro. |
| `src/12-batalha/` | O motor de combate e o tabuleiro. |
| `src/13-diario/` | Diário do jogador, lore da mesa, Jornal de Aventuras. |
| `src/data/` | React Query: `queryClient`, schemas Zod, hooks-ponte. |
| `src/components/` | Kit shadcn + a ponte `window.UI`. |
| `src/index.css` | 15 000 linhas, 1 MB: tokens, design system e o diário datado da UI. |
| `scripts/sql/` | As migrações, uma por pedido, com conferência no rodapé. |
| `docs/superpowers/` | Specs e planos das features grandes. |

---

## 3. Guia por módulo

### 01-core — o vocabulário

**Propósito.** Dados estáticos de Tagmar e as fórmulas que os leem. Nenhum
arquivo daqui conhece tela.

| Arquivo | Papel |
|---|---|
| `copy.jsx` | i18n PT/EN (`COPY`) de seis domínios de tela. |
| `constants.jsx` | Calendário fantasy (361 dias), copy do admin e as **árvores de navegação** (`ADMIN_MENU`, `NAV_MESA`, `ADMIN_SECTIONS`, `PARTES_DA_FICHA`). |
| `condicoes.jsx` | As **nove condições** (01/12/2026): ícone, valor com sinal (verde/roxo) e rodadas. `normalizarCondicoes`, `statusDaCondicao`, `condicaoDoStatus` (o desenho de qualquer status) e `CondicaoIcone`/`CondicoesLista`. Magia, técnica e item guardam até 2 em `condicoes` (jsonb); o motor as aplica em `aplicarCondicoesNoParticipante` (12-batalha). Carrega logo depois de `constants.jsx`. |
| `entidades.jsx` | Vocabulário das entidades (`ENTIDADE_CLASSES`, `classeDaEntidade`, `feriadosDasEntidades(lista)`). O texto mora no banco (`catalogo_mundo`, ver 13-diario/catalogo-mundo.jsx). Carrega logo depois de `constants.jsx`. |
| `grupos.jsx` | Vocabulário dos grupos (`GRUPO_TIPOS`, `tipoDoGrupo`). O texto mora no banco (`catalogo_mundo`). |
| `helpers.jsx` | Hooks React globais, conversão de data fantasy ↔ dia absoluto, tooltip, pilha de modais, `QuantidadeStepper`. |
| `inventario-helpers.jsx` | O hub de domínio (~1 430 linhas): moedas, slots, containers, armadura, `gerarAtaques`, o parser de efeitos de item, munição/veneno, ritual. |
| `inventario-concorrencia.jsx` | Compare-and-swap de `personagens.inventario` (ver §6). |
| `inventario-casas.jsx` | Posição dos itens na grade do baú. |
| `bases-item.jsx` | A **base** do item (o que ele é) separada do **exemplar** (como se chama). |
| `arte-criatura.jsx` | O rosto pintado de cada **tipo** de criatura (`arteDaCriatura`, nome → `public/criaturas/*.webp`). |
| `game-data.jsx` | `GAME_DATA` + `calcularFicha` — a função central do sistema. |
| `magias-efeito.jsx` | O parser de prosa das magias (~2 180 linhas) e o registro de semântica. |
| `tecnicas-efeito.jsx` | O registro das técnicas e a auditoria texto-do-banco × número-do-código. A técnica com `condicoes` ganha uma entrada sintética (`registrarCondicoesDeTecnicas`, chamada por quem carrega a tabela). |
| `status-efeito.jsx` | Status que sobrevive à batalha, com vencimento no calendário. |
| `clima-desgaste.jsx` | Fome, sede, sono e temperatura por hora de relógio; atividades e treino. |
| `efeito-temporario.jsx` | Bônus de item com prazo, que pode passar do teto e vence sozinho. |
| `fabricacao.jsx` | A bancada: receita (item de loja), teste, consumo de material, horas de construção, rendimento. |
| `forma-raca.jsx` | Vampiro e Lobisomem como **camada de leitura** sobre a raça. |
| `nomes-criatura.jsx` | O nome próprio da criatura na batalha (`batizarCriaturas`): listas por raça; a espécie segue em `especie`. Raça sem lista e animal ficam com o nome do bestiário. |
| `animal-experiencia.jsx` | O quinto de XP do dono e a evolução do bicho. |
| `animal-condicao.jsx` | O clima desgasta o animal; as barras dele abatem **atributo**. |
| `forca-minima.jsx` | Quem limita a arma é a Força, não a linhagem. |
| `grupo-afetado.jsx` | Qual recorte de PJs o relógio e o seletor de local alcançam. |
| `select-pill.jsx` | O dropdown único do sistema (lista por portal). |
| `quadro-linhas.jsx` | A tabela de linhas da Nova batalha em toda página (03/12/2026): `QuadroDeLinhas` (casinha do número + nome) e `ordenarPorGrupo`. Em uso: `QuadroDeLinhas` na Nova batalha, nas páginas da Ficha (Habilidades, Técnicas, Magias — sem a caixa em volta desde 05/12/2026) e em duas janelas do Inventário; `ordenarPorGrupo` nas listas do Compêndio. A grade de 6 colunas (`QuadroPorGrupo`/`GradeQueCabe`) ficou sem tela em 05/12/2026 e foi apagada em 09/12/2026. |
| `quadro-tabela.jsx` | A tabela do Compêndio (05/12/2026, "Troque pelo artifact."): `QuadroTabela` — o grupo é um filtro (chip com a contagem, lembrado no localStorage), as colunas são as do grupo (`colunasDe`; a coluna sem dado some), o cabeçalho ordena, o nome quebra em duas linhas, página só acima de 100 linhas; abaixo de 900px vira lista. Supera, nas cinco listas do Compêndio, as 6 colunas de 03/12. As colunas de cada lista moram em `09-bestiario/bestiario.jsx` (`colunasDoItem`, `colunasDaCriatura`…). |
| `quadro-indice.jsx` | O índice da Ambientação (05/12/2026, "Troque pelo artifact.", segunda etapa): `QuadroIndice` — o título do grupo uma vez, com a contagem e a régua forte; os nomes em colunas `auto-fill` (cinco em 1440, duas no celular), inteiros; à direita um `dado` curto, ou `oculto` por extenso no lugar dele; `canto` para a marca do diário do Jogador; a linha é um botão, a escolhida fica em ouro; a página rola e só há folhas acima de 300 nomes. Supera, na Ambientação, as 6 colunas de 03/12. Quem chama: `GerenciarLoreView` e `DiarioView` (13-diario/diario.jsx), `EntidadesView`, `GruposView`. |
| `abas-formulario.jsx` | As abas dos editores longos (`AbasDoFormulario`, `useAbaDoFormulario`): Compêndio, Entidades/Grupos, Lugares/Pessoas. |
| `supabase.jsx` + `sessao-retry.js` | O cliente, com renovação de JWT e um retry. |

**`calcularFicha(p, catalogoBySlug, condicoes, ventoDegrau, subraca, dataJogo)`**
é o centro: deriva atributos, EF/EH/RF/RM/Karma/Velocidade/Defesa/Absorção a
partir de atributos, raça, profissão, gênero, equipamento, condições, clima e
bônus temporário. Quase toda tela a chama.

### 09-bestiario — o catálogo e o editor que se descreve

**O padrão mais reutilizável do projeto** mora aqui, num par:

- `catalogo-descritores.jsx` é **dado**: para cada tabela editável declara
  `campos: [{ col, tipo, rotuloKey, opcoes?, derivado?, … }]`.
- `catalogo-editor.jsx` é **um formulário só**, que desenha qualquer uma das
  cinco tabelas a partir dessa descrição.

Quem quiser um sexto editor declara um descritor; não escreve JSX novo. Desde 01/01/2027 o editor tem duas colunas: a grade à esquerda e, à direita, a ficha do Compêndio refeita a cada tecla (`CatalogoFichaViva`, que reusa `CriaturaCorpo` e as `Best*Ficha`; `linhaDaFichaViva` converte o formulário na linha). Abaixo de 1280px a ficha desce.

`criatura-formulas.jsx` guarda as fórmulas puras da criatura — EF = `⌈2√Peso +
Físico⌉`, EH = `(12+Aura)×Estágio`, VB = `(Físico+Agilidade)×Estágio`, RF/RM =
`Estágio + Físico/Aura` — e o editor as recalcula a cada tecla: o Mestre nunca
escreve um derivado à mão.

`bestiario.jsx` (~55 k tokens) tem as cinco listas (em tabela, um grupo por vez — `QuadroTabela`), a busca global do
Livro de Regras e a **ficha de item** (`BestDetalheModal` + `BestItemFicha`) que
o inventário e a loja reaproveitam — mudar o desenho dela aqui muda nas três.

### 07-inventario — instância × catálogo

**O Inventário é uma janela** (23/12/2026). `inventario-janela.jsx` só desenha
(`InventarioJanela`, e a pura `separarInventario`: em uso, recipientes, soltos e
blocos); dados, regras e janelas do item seguem no `InventarioList`, montado pela
ficha com `janela={{ onClose }}`. **A Loja também** (`LojaJogador`, `loja.jsx`): a
`VitrineDaLoja` desenha e a pura `ajustarVitrine` escolhe colunas e pintura. Na
ficha, `inventario` e `loja` não são mais `fpTab`: são `janelaAberta`, e `onAba`
avisa o shell enquanto uma está aberta. As duas guardam cópia própria da mochila
e nunca ficam montadas juntas. **A Loja do Mestre** idem: `LojaDoMestre`
(`06-historias/estoque-mestre.jsx`) busca a mesa e monta `EstoqueMestreView`; o
shell a abre em `ir('loja_mesa')` (estado `lojaDoMestre`), que não é mais seção.
Desde 27/12/2026 ela **só grava no Salvar** do topo: `alterar` enfileira a mudança
e muda a cópia da tela; `salvar` relê o estoque, refaz a fila e grava uma vez
(fechar com fila pendente salva antes). As propostas moram na mesma janela
(`.lojam-props`), e o "Aberta" da loja saiu: quem abre e fecha é a língueta da fileira.

`public.itens` é **global**: a linha "Casa" é a mesma para todas as mesas.
`personagens.inventario.itens[]` é a **instância**, e é nela que mora tudo que é
de uma unidade possuída:

| Campo | Por que não é do catálogo |
|---|---|
| `equipado` / `slot` | Peça em uso, por personagem. |
| `vestido` / `vesteSlot` | Sistema **paralelo** ao de equipamento, para não colidir no `slot`. |
| `containerId` / `casa` | Dentro de qual recipiente, e em que casa da grade. |
| `quantidade` | Pilha — a política de empilhar depende do grupo e do lugar. |
| `anuncio_id` | Travado por estar à venda. |
| `montado` | Qual montaria está em uso — uma por vez. |
| `animal_id` / `slot_animal` | Peça posta **no bicho**: não pesa nas costas do dono. |
| `nome` | O dono batiza o companheiro; a raça é do catálogo. |
| `vitalidade` / `condicoes` / `xp` / `elo` | A ficha de vida daquele bicho. |
| `cidade` | O endereço de uma propriedade comprada. |
| `bonus` | Sagração daquela peça. |

Funções que valem conhecer: `normalizarPilhas` (devolve **o mesmo array** quando
nada muda — é o que impede o autosave de entrar em laço), `calcCarga`,
`guardarNoRecipiente`, `equiparNoAnimal`, `vitalidadeDoAnimal`,
`alimentarAnimal`, `acessoAPropriedade`.

### 11-ficha — a ficha, e a cadeia da pintura

`FichaPersonagem` é o maior componente do projeto (~6 200 linhas). Desenha o
**boneco de armar** (`fp3-*`): dois trilhos de 8 regiões ao redor do retrato e,
na base, o par Mão ⇄ Saque rápido de cada lado.

A **pintura de uma peça** é resolvida numa escada, do específico ao genérico:

```mermaid
flowchart LR
    A["itens.base<br/>(arteDaBase)"] --> B["tipo da família<br/>(arteDoTipo)"]
    B --> C["tipo da arma pelo nome<br/>(ARMA_POR_NOME)"]
    C --> D["região + versão<br/>(peso ou material)"]
    D --> E["glifo da região<br/>(FP_REGION_ICON)"]
```

`ARTE_PINTADA` é a fonte de verdade do que já foi pintado: mesmo que a escada
calcule um nome de arquivo válido, sem entrada no Set a função devolve `null` e
cai no degrau seguinte. A arma é a exceção da base — a base dela é só a classe
de peso, e a mão desenha o tipo, que sabe mais.

`FichaAnimaisView` é a ficha de **um** companheiro, no mesmo andaime da ficha do
personagem (`fp2-sheet > fp2-frame > fp2-columns--duas`), com as 12 casas do
arreamento no lugar das 16 regiões de gente.

### 12-batalha — o motor

`window.MotorBatalha` reúne ~150 funções **puras** do combate. A ficha e o
bestiário chamam as mesmas (`habilidadesDeCriatura`, `tecnicasDoAtor`,
`magiasConhecidasDoAtor`) — é o que impede a mesa de dizer um número e a ficha
outro.

O turno, em funções:

```mermaid
sequenceDiagram
    participant M as Mesa
    participant R as processarViradaDeRodada
    participant A as AcaoPanel
    participant G as aplicarGolpeEmAlvo
    participant D as aplicarDanoCascata

    M->>R: nova rodada
    R-->>M: PA, movimento, veneno por rodada, status decrementados
    M->>A: a vez de alguém
    A->>A: colunaAtaque → d20 → danoNoTier
    A->>G: golpe no alvo
    G->>D: dano final
    D-->>G: EH → AR (limiar) → EF (piso −15)
    G-->>M: log, status, munição gasta
```

A **cascata de dano** é a área com mais correções do projeto: a absorção
**desconta** do golpe (desde 30/10/2026 — golpe até `ar` é segurado sem custo;
acima, o excedente vai à EF e a armadura paga 1 de desgaste), o desgaste é por
peça e cada peça quebra sozinha (`it.quebrada`, gravada no item ao fim da
luta), e a ordem das operações em `danoFinal` muda o número.

`tabuleiro.jsx` é um caso à parte: foi **reconstruído a partir do bundle de
produção** porque o fonte original nunca foi commitado. A geometria e o CSS são
fiéis valor por valor; os nomes internos de função são invenção do reconstrutor.
Desde 29/11/2026 ele guarda os **obstáculos** (`batalhas.obstaculos`,
`[{x,y,w,h,tipo}]`, sorteados no `iniciar()` por `gerarObstaculos`): o registro
do módulo (`definirObstaculos`, chamado a cada render pelas duas telas) faz
`celulaOcupada` recusar a casa e `alvoNoAlcance` recusar o alvo atrás de
cobertura (`atrasDeCobertura`); o apoio passa com `{ ignoraCobertura: true }`.

`arena.jsx` (01/12/2026) é a **Arena** do Jogador (Mesa › Arena): o personagem
ativo luta contra (ou ao lado de) colegas da mesa. É uma batalha de treino
(`treinamento`) com a marca `batalhas.arena`, criada já ativa pelo próprio
jogador — `mestre_id` é ele, e ele a conduz pela `ConduzirBatalhaView`, que no
modo arena esconde as ferramentas do Mestre, nasce sem cortina e passa a vez de
quem fica sem ação. Os escolhidos entram com `auto`. Todos entram em forma
(`pjEmForma`: pools cheias, condições neutras, sem status, armadura inteira),
pelas fichas da RPC `arena_personagens`; as notificações levam
`meta.arena_dono` e só o dono as lê; a busca "batalha do meu PJ"
(08-personagens) e a lista do Mestre ignoram a arena.
(scripts/sql/arena-2026-12-01.sql)

`estatisticas-batalha.jsx` (29/11/2026) é o placar do fim da luta:
`estatisticasDaBatalha(log, participantes)` é pura e lê só o log (inclui quem
saiu do campo); o `finalizarEncerramento` a calcula antes do RPC apagar a
batalha, grava em `mesa_log.meta.estatisticas` e abre a janela pelo evento
`menestrel:estatisticas-batalha` (anfitrião montado no 10-shell).

`efeitos-da-vez.jsx` (+ `.css`, 10/11/2026) é a **cortina**: o Mestre aprova
cada troca de vez. A coluna `batalhas.cortina` (`{vez, nome, log_desde, vista,
revelado}`) é gravada só pelo Mestre; com a vez mudada e a cortina da anterior,
ninguém age até ele clicar "Revelar". O jogador vê os outros pela `vista` (pools
e status de quando a vez abriu) e recebe as notificações da batalha só na
revelação (o 10-shell as segura via `window.__menestrelCortinas`); o Mestre as
lê na hora. Na revelação, cada tela toca um efeito por ação sobre o avatar do
alvo (`data-fx-chave` no token). Sem a coluna, a aprovação se desliga sozinha.

`efeitos-catalogo.jsx` (17/11/2026) é o **desenho** de cada efeito
(`window.tocarEfeitoFx`, Web Animations), portado do protótipo aprovado:
golpe por tipo (corte, perfuração — o projétil também —, esmagamento,
desarmado, garra), o desfecho (errou, falha crítica, esquivou, aparou,
desviou, escudo, EH, armadura, furou até a EF, peça quebrou, crítico), uma
imagem por escola de magia (`VISUAL_DA_MAGIA` em efeitos-da-vez: gelo, vento,
raio, luz, trevas, veneno, mente, natureza, dreno, além dos seis elementos —
o elemento do jogo não muda), apoio e condições (veneno e sangramento na
virada, caído, desmaiado, morto). O desfecho vem do log: `fx_alvos[chave]`,
gravado por `fxDoGolpeNoAlvo` (batalha.jsx) logo depois de
`aplicarGolpeEmAlvo`, e `fx_virada` em `entradaLogViradaRodada`. O token só
se mexe por `translate`/`rotate`/`scale` soltos, nunca `transform`. Todo texto
do efeito tem uma fonte e um tamanho (`--fx-texto`); só o tom muda.

### 10-shell — o console e o relógio

`AdminConsole` monta o menu a partir de `NAV_MESA` e escolhe a página num
`if/else` longo por seção. Desde 28/11/2026 o menu é uma faixa de 60px no
topo (no computador; no celular segue a folha + barra inferior): marca,
seletor da mesa/personagem, destinos, "Mais" abaixo de 1280px, busca, sino e
conta. A faixa e o conteúdo usam a mesma coluna (`--mc-coluna`, até 1680px);
a Ficha (`.fp-ficha`/`.mc-content--ficha`) mantém a largura de
antes. É o DOM da antiga `.mc-sidebar`, reordenado por CSS ("O MENU NO TOPO"
no fim do `index.css`). O Mestre navega pela **mesa ativa**; o Jogador, pelo **personagem ativo**.

**Ambientação, Diário e Compêndio não são páginas (23/12/2026): moram no Ctrl+K.**
A `BuscaLivro` (09-bestiario) lista os dois grupos e o "Novo …" de cada tipo; o
índice do mundo vem de `mundoDaBusca` (13-diario/mundo-da-busca.jsx), com a
mesma chave das listas. Escolher monta a lista do tipo fora da vista
(`livroFlutuante`, no shell) e ela abre só a janela: o Compêndio por
`useAbrirDoLivro`, o mundo por `usePedidoDaBusca` (novo-padrao). As seções
estão em `SECOES_DA_BUSCA`; `ir()` com uma delas abre a lista em vez de navegar.
Habilidades e Combate também saíram do trilho da ficha.

`novo-padrao.jsx` (02/12/2026) é o pedido de criação: `TIPOS_DE_NOVO`, `pedirNovo(secao)` (evento `menestrel:novo` +
carimbo `window.__novoPedido`, para a página que ainda vai montar),
`useNovoPedido(secao, abrir)` — que cada lista de Ambientação e do Compêndio
chama para abrir o editor vazio (o + da busca saiu) — e `SeletorTipoNovo`, o
campo Tipo no topo do editor de criação. O Personagens do Mestre também virou
lista (pjsDoMenu, do cache de `usePersonagensData`), com "Novo personagem" no fim.

`assinatura.jsx` (17/11/2026) é a janela **Assinatura** do menu da conta: monta o
BR Code do Pix estático (`payloadPix`, CRC16) para a conta simples (Nobre,
R$ 5,99/mês) e a de fundador (Conselheiro, R$ 199,00), com QR pela lib `qrcode`.
Recebedor em `VITE_PIX_CHAVE`/`VITE_PIX_NOME`/`VITE_PIX_CIDADE`. Não confirma
pagamento: o Imperador confere o extrato e promove em Configurações → Contas.

`CardDataJogoAtual` é o trilho do topo: data, local, clima, sino. Mexer nele
cobra horas:

```mermaid
sequenceDiagram
    participant Me as Mestre
    participant C as CardDataJogoAtual
    participant H as historias.data_jogo_atual
    participant P as personagens
    participant I as alterarInventario

    Me->>C: avança a hora
    C->>H: grava hora + decaimento_em (a âncora)
    C->>P: decaimentoPorHoras nas condições de cada PJ
    C->>I: comDesgasteNosAnimais nos bichos de cada PJ
```

A **âncora** (`decaimento_em`) é até onde o desgaste já foi cobrado — não o
relógio anterior. Se uma escrita falhar, as horas ficam devendo em vez de sumir.

### 13-diario — o caderno de descobertas

O Mestre disponibiliza criaturas e lore (Reinos, Cidades, Locais, Pessoas) para
a história; o Jogador importa para o diário do PJ e comenta. Memórias são texto
livre. Reinos/cidades/pessoas são catálogo **global** com cópia por história —
editar um global dispara fork automático. Desde 14/11/2026 o admin cria e edita
**só no mundo**, mesmo de dentro de uma mesa (uma versão para todas as
histórias); cópia por mesa ficou para Mestre não-admin e para entrada criada
por personagem (`scripts/sql/lore-uma-versao-so-2026-11-14.sql`). A visibilidade por PJ mora em
`historias.lore_acesso_pj`: chave ausente ou lista vazia = todos veem. Desde 30/12/2026 todo personagem de jogador é também uma Pessoa global (`npcs.personagem_id`), criada e mantida pelo gatilho `personagens_pessoa_no_compendio` — só nome, raça, profissão, deus, reino, idade, retrato e cidade; o resto da ficha da pessoa é do Mestre (`scripts/sql/npc-personagens-no-compendio-2026-12-30.sql`).

As listas (Reinos, Cidades, Locais, Pessoas, Memórias, Entidades, Grupos) são
um **índice** desde 05/12/2026 (`QuadroIndice`, 01-core): o grupo é o título
(o reino, a classe da entidade, a profissão do grupo), com a contagem, e ao
lado do nome vai um dado que a página já tem em memória — `dadoDaEntradaLore`
(cidades do reino, "capital", a Localização da pessoa, o estágio da criatura)
e o `titulo` de entidades e grupos. Para o Mestre, quem está oculto diz isso
por extenso no lugar do dado ("oculto da mesa", "visível a 1 de 4"); quem
todos veem não leva sinal. O olho da linha saiu — nunca foi botão: a
visibilidade muda no olho do alto da janela da entrada
(`PermissaoEntradaModal`). O Jogador só recebe do banco o que pode ver.

`entidades.jsx` (08/11/2026) é a lista **Entidades** da Ambientação/Diário (aberta pelo Ctrl+K):
lê o catálogo do banco (ver
`catalogo-mundo.jsx`), igual para Mestre e Jogador, sem mesa nem PJ. A ficha abre no `BestDetalheModal`, uma aba por tópico (Prefácio,
Descrição, Relações, Locais, Feriados, Itens). O texto é escrito com a skill
de projeto `cronista-de-tagmar` (`.claude/skills/`), a partir de `tagmar/*.pdf`.

`catalogo-mundo.jsx` (15/11/2026): Entidades e Grupos moram **no banco**
(tabela `catalogo_mundo`), a única fonte — o texto que estava em 01-core
subiu e saiu do código; lá ficou só o vocabulário (classes, tipos, contas dos
feriados). O admin cria, edita e exclui pela tela, numa versão só para todas as
mesas; lote escrito fora da tela sobe por `scripts/mundo/subir-catalogo.mjs`.
Reinos, cidades, locais e pessoas (tabelas próprias) sobem em lotes SQL salvos
em `scripts/sql/lore-*.sql` e aplicados por `scripts/mundo/aplicar-sql-lore.mjs`
(16/11/2026), que lê o arquivo e grava pela API com a service key — só entende
`INSERT … ON CONFLICT (slug) DO NOTHING` e `UPDATE … WHERE slug = … [AND col IS NULL]`.
A cada mudança o calendário refaz os feriados das entidades
(`refazerFeriadosDoCalendario`, 10-shell). Banco:
`scripts/sql/catalogo-mundo-2026-11-15.sql`. Carrega antes de `entidades.jsx`.

`grupos.jsx` (13/11/2026) é a página **Grupos**, irmã de Entidades: a mesma
página e a mesma janela, lendo o catálogo do banco — por ora os seis colégios
de magia (`tagmar/colegios.pdf`). As listas reusam `EntidadeLista`; carrega
depois de `13-diario/entidades.jsx`.

`mapa.jsx` + `mapa.css` (15/11/2026) é a página **Mapa**, última folha da
Ambientação/Diário: o mapa de Tagmar DA MESA. O chão, desde 21/11/2026, é o
mapa VETORIAL de Tagmar inteiro (`public/mapa/tagmar.svg`, ~0,6 MB
comprimido), com os textos do mapa por cima (mares, serras, rios,
florestas, desertos): desde 21/11/2026 são LOCAIS do mundo com `estilo` (tipo da
geografia, faixa de zoom, cor/negrito/itálico/maiúsculas/contorno/tamanho), editados
pela ferramenta Nomes do Imperador (`scripts/mapa/textos-em-locais.mjs` e
`estilo-dos-locais.mjs`; `tagmar-rotulos.json` fica só para os scripts). O plano
infernal tem chão próprio desde 23/11/2026 (`public/mapa/infernal.svg`, `MAPA_CHAO_PLANO`),
em escala real no meio da tela, cercado de rocha; a tela abre no `MAPA_RECORTE` dele
(gerado por `scripts/mapa/infernal-continente.mjs` + `infernal-app.mjs`). Na tela ele vai em 10×8 ladrilhos SVG (`public/mapa/infernal/`, `MAPA_LADRILHOS`) sobre um fundo WebP de 2048 px, cortados por `scripts/mapa/infernal-ladrilhos.mjs` — rodar depois do infernal-app; no zoom mais longe cobre a janela. O celestial segue sem chão. Antes eram ladrilhos PNG da pintura oriental
(bucket público `mapas` do Storage). Por cima, o que o Mestre desenha — cidades, pontos
e onde está cada personagem — em `mapas_mesa.dados`, uma
linha por história, com tempo real para o Jogador. Os CAMINHOS (estradas; desde 21/11/2026 são do mundo, e a rota de origem a destino virá por cima deles) moram em `catalogo_mundo` mapa/mundo `dados.linhas`; só o Imperador traça; as pontas grudam umas nas outras; desenho de estrada do Google, com a largura na tela pelo zoom (`mapaCaminhoNaTela`). A ferramenta Rota (de todos) escolhe destino e origem, com paradas opcionais, e sugere trajetos: pela estrada (fora dela pesa 3×), estrada e barco (`public/mapa/agua.json`, grade de água gerada por `scripts/mapa/agua.mjs` — rodar de novo a cada exportação do Corel); desde 01/01/2027 há também a grade de TERRENO (`public/mapa/terreno.json`, 4 bits por célula de 20, gerada por `scripts/mapa/terreno.mjs` a partir das cores do desenho — rodar junto), que diz o chão de cada ponto às criaturas escritas no mapa (`mapaChaoDoPonto`; mar × rio por `mapaMarDaGrade`; norte urbano, sul místico por `mapaFatorDoSul`), pelos lagos do caminho e uma alternativa por terra (`mapaSugestoesDeRota`, `mapaItinerario`, `mapaNavegacao`); o card mostra caminhando, cavalgando, voando e navegando e de longe ela some (`scripts/sql/rotas-do-mundo-2026-11-21.sql`). O Jogador mede distâncias
e guarda marcas em `mapa_marcas` (por personagem). Tudo em **unidades do
mapa** = o viewBox do SVG (5905,5 × 4695,1; 365 unidades = 400 km), não em
pixels. O que estava nas unidades da pintura antiga (1200 × 2000) foi levado
para as novas por `scripts/mapa/migrar-vetorial.mjs` (conversão em
`converter-vetorial.mjs`, ancorada nas cidades com o mesmo nome nos dois
mapas; SQL em `scripts/sql/mapa-vetorial-2026-11-21.sql`). O desenho é um motor imperativo
(`criarMotorMapa`) dentro da moldura que o React monta — arrastar e
aproximar repintam a cada quadro. Banco: `scripts/sql/mapa-da-mesa-2026-11-15.sql`.
Prévia sem login: `/preview/?tela=mapa` (`&papel=jogador`, `&vazio=1`).

---

## 4. Convenções

- **Comentário é documentação de produto.** Quase todo bloco não óbvio começa
  com a frase do usuário que o pediu, com data. É a melhor fonte de "por que
  isto é assim" — e, quando for mudar, o lugar de registrar a nova decisão.
- **Vencimento preguiçoso.** Nada no projeto avança a data do jogo sozinho, e
  nenhuma rotina de fundo expira nada: `statusVigentes`, `magiasAtivasVigentes`,
  `formaVigente`, `efeitosTemporariosVigentes` e `itensComConstrucaoPronta`
  filtram contra a data **na leitura**.
- **A mesma lista devolvida quando nada muda.** Funções puras de inventário
  devolvem a referência original para não disparar gravação à toa.
- **Nome do arquivo = fase + assunto.** `src/NN-area/assunto.jsx`.
- **SQL por pedido.** Cada `scripts/sql/*-AAAA-MM-DD.sql` é idempotente e traz
  no rodapé as consultas de conferência.
- **Prefixos de CSS por geração**: `fp-` (213 classes) → `fp2-` (71) → `fp3-`
  (34) na ficha; `mn-` (56) é o design system atual, o Quadro de Iniciativa.
  Também `mc-` (console), `inv-` (inventário), `best-` (bestiário), `diario-`,
  `wiz-` (criação), `cdj-` (trilho da cena), `ms-` (ModalShell), `bau-`.
- **Tokens** em `.menestrel-ui`: `--fs-*` (13→32px), `--tinta`/`--tinta-2`/
  `--tinta-3`, `--vivo` (ouro: só o que está vivo), `--alerta` (brasa: só o que
  mudou ou bloqueia), `--regua`, `--inv-casa`, `--fp2-col-inset`.

### Testes que leem a fonte

Mais de 60 arquivos de teste fazem `readFileSync` no `.jsx`/`.css` e casam
regex contra o texto. O motivo está escrito neles: o bug que eles pegam **não
quebra nada em runtime** — ler um campo inexistente não lança erro em JS, só
produz um resultado silenciosamente errado.

Consequência para quem edita: reformatar uma linha pode quebrar um teste sem
mudar comportamento nenhum. Rode a suíte antes de mover código.

---

## 5. Fluxos principais

**Entrar e jogar**

```mermaid
sequenceDiagram
    participant U as Usuário
    participant A as auth.jsx
    participant S as AdminConsole
    participant F as FichaPersonagem

    U->>A: Continuar com Google
    A->>S: sessão + profiles (perfil_tipo, pj_ativo_id)
    S->>S: resolve a mesa ativa (Mestre escolhe, Jogador herda do PJ)
    S->>F: seção "ficha" do PJ ativo
    F->>F: calcularFicha + gerarAtaques + getSlotsState
```

**Usar um item** — `efeitosDoItem` (o parser de prosa) → `aplicarEfeitosItem`
→ `gravarEstadoAtual`. Dentro de combate o caminho é
`aplicarEfeitoItemSnapshot`, e as duas precisam dar o mesmo número: partilham o
parser de propósito.

**Confecção** (30/12/2026) — `10-shell/diagrama-confeccao.jsx`, JANELA da Ficha ao lado da Loja (`janelaAberta === 'confeccao'`, ModalShell `.modal-confeccao`: 1380×820 no computador, 860×900 no tablet, tela inteira no celular; abre sempre em um grupo, sem busca; saiu do menu da conta no mesmo dia). A ficha entrega a `bancada` (mochila, habilidades, `onFabricar = pedirFabricacao`): o item em foco mostra tem/precisa de cada material e o botão Fabricar rola o d20. Uma coluna por nível da cadeia (`niveisDaCadeia`, 01-core/fabricacao.jsx: sem receita = 1; com receita = maior material + 1; ferramenta não conta). Passar o ponteiro acende a cadeia; clicar foca e desenha os fios (SVG medido depois do layout). Sozinha só lê `receitas`, `itens` e `habilidades`.

**Fabricar** — a aba Fabricar só devolve a intenção; quem rola o d20, paga o
material e grava é a Ficha. Um escritor só do inventário. O item entra na
bancada com as horas do grupo (`horasDeFabricacao`) e só anda quando o Mestre
avança o relógio com o PJ na atividade Fabricar (`fabricando`): o shell chama
`avancarFabricacao` por `alterarInventario`, como a fila de treino. Não há receita
para aprender desde 30/12/2026 (saíram o item "Receita de …", o Aprender,
`receitas_aprendidas` e o `aprende_com`): fabrica quem tem a habilidade do
teste e o material. `public.receitas` segue sendo o dado da confecção
(`receitas.minutos` dá o prazo, em fração de hora se preciso);
`receitas.rende` diz quantas unidades
saem (Porcelana: 5 por Quartzo). Armadura e arma têm `receitas.testes` (leve: Artesanato;
média: Metalurgia; pesada: os dois, em sequência): a ficha rola um dado por
teste e decide no "Concluir" (`fecharRolagem`), com o PIOR resultado como
grau da peça (`fabricado: { por, grau }` na instância). O grau soma em
Defesa/Absorção/Resistência/Dano por `ajusteDeFabrica` (inventario-helpers),
e o nome vira "Avambraço de Aldren" (`nomeDaPecaFabricada`). A receita de
armadura é por PEÇA (`peca_<nome>`, sem cultura).

---

## 6. Armadilhas

1. **`personagens.inventario` nunca por `update` direto.** É um jsonb gravado
   inteiro por três telas. Toda escrita passa por `window.alterarInventario`
   (compare-and-swap em `inventario_versao`) ou pelo gravador de três vias
   `gravarInventario`/`criarGravadorInventario`. Um update direto apaga em
   silêncio o que outra tela gravou entre a leitura e a escrita.
2. **`core.autocrlf=true`.** Regex multilinha sobre a fonte precisa de `\r?\n`.
   Um `\n` literal nunca casa, e o teste acusa zero com o código certo na frente.
3. **O `zoom` do `.fp-card`** cria contexto de empilhamento. Qualquer modal ou
   tooltip que precise ficar por cima da ficha vai por
   `ReactDOM.createPortal` para `document.querySelector('#root .menestrel-ui')`
   — nunca para `document.body` puro, porque todo o CSS é escopado em `#root` e
   o portal sairia sem pele.
4. **Hooks antes dos returns de carregamento.** `FichaPersonagem` tem returns de
   loading no meio do corpo; um hook declarado depois deles muda a contagem
   entre renders e a ficha inteira morre com "Rendered more hooks than during
   the previous render". Travado por `ficha-hooks-antes-dos-returns.test.js`.
5. **`function` de topo não vaza entre fases.** São módulos ES. Todo nome que
   outra fase chama precisa estar explicitamente no `Object.assign(window, …)`.
   O erro acontece dentro de um `onClick` e morre calado no console.
6. **`null` ≠ `undefined` em `proximaMesaAtiva`.** `undefined` é "não mexa"
   (lista carregando); `null` é "a mesa salva sumiu". Confundir os dois faz o
   console reentrar na mesa depois de sair.
7. **Nunca gravar `perfil_tipo` antes de saber o do servidor.** O palpite de
   montagem (`player`) vazava para o banco e rebaixava o Mestre em dispositivo
   novo, de forma persistente.
8. **`PJ_COLS` é uma lista única.** Um `select` que esqueça uma coluna e faça
   `setPjs(resultado)` apaga essa coluna do cache local de todos os PJs.
9. **Pilha que se parte.** `equiparNoAnimal` e `comEloNoAnimal` sempre tiram
   **uma unidade** e criam instância nova: código que assuma que mover um item
   de quantidade > 1 afeta a pilha inteira está errado.
10. **A ficha de item é compartilhada.** Mexer em `BestItemFicha` no bestiário
    muda o inventário e a loja junto. É intencional, mas surpreende.
11. **Escala do animal é outra.** O PJ perde até 6 pontos de um poço de dezenas;
    o atributo da criatura vive entre −2 e +6. `floor`, não `round`.
12. **`ehVestimenta` recusa quem tem `slot_arreio`.** É a porta que impede o
    inventário de oferecer "vestir uma sela" no personagem.
13. **O `supabaseClient` dos testes é um Proxy que lança em qualquer acesso.**
    Quem precisa de dados troca pelo `fake-supabase.js`.
14. **`estoque_loja` não é `inventario`.** Tem padrão de concorrência próprio
    (reler, aplicar, gravar), sem coluna de versão.

---

## 7. Guia de navegação

| Para… | Mexa em |
|---|---|
| mudar uma regra de ficha (EF, Karma, Velocidade) | `01-core/game-data.jsx` → `calcularFicha` |
| mudar uma regra de combate | `12-batalha/batalha.jsx` (`MotorBatalha`) + os testes da pasta |
| adicionar um campo editável no catálogo | `09-bestiario/catalogo-descritores.jsx` (só o descritor) |
| adicionar uma pintura | gerar no Figma pelo molde de `.impeccable/rotina-figma.md`, salvar em `public/equip` ou `public/itens`, registrar em `ARTE_PINTADA` (`11-ficha/ficha.jsx`) e, se for um tipo novo, em `01-core/bases-item.jsx` |
| adicionar um destino no menu | `01-core/constants.jsx` (`NAV_MESA` + `ADMIN_SECTIONS`) e o switch de `10-shell/shell.jsx` |
| mexer no que o relógio cobra | `01-core/clima-desgaste.jsx` (as regras) e `10-shell/shell.jsx` (a ida ao banco) |
| mexer no inventário | `01-core/inventario-helpers.jsx` (regras) e `07-inventario/inventario.jsx` (dados, grade e janelas do item) e `inventario-janela.jsx` (o desenho da janela) |
| publicar uma novidade na página inicial do Mestre | uma linha no topo de `NOTICIAS_DO_SISTEMA` (`06-historias/inicio.jsx`) |
| trocar o desenho do mapa | `tagmar/mapa.cdr` (CorelDRAW) → exportar de novo `public/mapa/tagmar.svg` com o mesmo enquadramento (o viewBox é a unidade do mapa: mudar o quadro exige converter as coordenadas gravadas) |
| adicionar uma coluna no banco | um `scripts/sql/<assunto>-<data>.sql` idempotente, com conferência no rodapé |
| mudar a identidade visual | `src/index.css` (tokens em `.menestrel-ui`) e a skill `impeccable` |
