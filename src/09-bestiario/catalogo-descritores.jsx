/* ============================================================
   DESCRITORES DE CATÁLOGO — o que o editor de admin sabe sobre cada tabela
   ============================================================
   DADO, não código: cada tabela declara seus campos, e o editor genérico
   (catalogo-editor.jsx) monta a tela a partir daqui. Escrever cinco
   formulários à mão pra 115 colunas seria muito mais código, e cada coluna
   nova no banco exigiria mexer em JSX.

   O tipo `opcoes` é o que dá valor real: ele fecha a porta pela qual entrou
   o `tecnicas.grupo_armas = 'Intermitente'` que achamos em 09/09/2026 —
   aquele valor pertence à lista de `uso`, e um campo de lista fechada nunca
   o teria oferecido.

   `rotuloKey` aponta pra uma chave do objeto de tradução (01-core/constants.jsx,
   ADMIN_COPY — é lá que o bloco vive de fato, não em copy.jsx), NUNCA pro
   texto direto: o app é bilíngue e a feature anterior já teve que corrigir
   strings embutidas no JSX.

   `id` e `created_at` não entram: são do banco. `atualizado_em` também não:
   quem preenche é o editor no salvar, não o admin.
   ============================================================ */

// GRUPOS_ARMAS é um ARRAY de objetos { sigla, nome, ... } (game-data.jsx),
// não um objeto com siglas por chave — Object.keys() nele devolveria índices
// numéricos ('0', '1', ...) em vez das siglas reais (CD, CL, CM...).
// .map() preserva a ordem canônica do catálogo sem depender de um derivado.
const GRUPOS_ARMAS_SIGLAS = Array.isArray(GRUPOS_ARMAS)
  ? GRUPOS_ARMAS.map((g) => g.sigla) : [];
const OPCOES_GRUPO_ARMAS = ['Livre', ...GRUPOS_ARMAS_SIGLAS];
/* Na técnica, o grupo por extenso (01/12/2026, usuário: "No grupo de armas, eu
   quero o nome por extenso"): a sigla segue no banco ("CM, CL"), a tela mostra
   "Corte Médio". */
const OPCOES_GRUPO_ARMAS_EXTENSO = ['Livre', ...(Array.isArray(GRUPOS_ARMAS)
  ? GRUPOS_ARMAS.map((g) => ({ value: g.sigla, label: g.nome || g.sigla })) : [])];
// Sigla no banco, palavra na tela (26/09/2026: "'L' vira 'Armaduras leves'").
const OPCOES_GRUPO_ARMADURAS = ['Livre', { value: 'L', label: 'Armaduras leves' },
  { value: 'M', label: 'Armaduras médias' }, { value: 'P', label: 'Armaduras pesadas' }];
/* A grade de efeitos lê a prosa do item inteira? (30/10/2026) — decide se o
   editor mostra a grade ou as duas prosas. Ver efeitosCabemNaGrade (01-core).
   Sem o helper carregado, a grade não aparece e as prosas ficam: é o lado
   que não perde texto. */
const gradeCobre = (form) => {
  const f = (typeof window !== 'undefined' && window.efeitosCabemNaGrade) || null;
  return f ? f(form || {}) : false;
};

/* Listas fechadas do editor de magias (26/09/2026, pedido do usuário). */
const OPCOES_TIPO_MAGIA = ['Básica', 'Perdida', 'Ancestral'];
const RODADAS_MAGIA = ['1 rodada', '2 rodadas', '3 rodadas', '4 rodadas', '5 rodadas',
  '10 rodadas', '15 rodadas', '30 rodadas'];
const OPCOES_EVOCACAO = ['Instantânea', ...RODADAS_MAGIA, 'Ritual'];
const OPCOES_ALCANCE = ['Pessoal', 'Toque', '2 metros', '5 metros', '10 metros', '15 metros',
  '20 metros', '50 metros', '100 metros', '1 quilômetro'];
const OPCOES_DURACAO = ['Variável', 'Instantânea', ...RODADAS_MAGIA];
// Os seis elementos do sistema (os de bonusElemental e de MAGIA_ELEMENTOS_VALIDOS).
const OPCOES_ELEMENTO_MAGIA = [{ value: 'fogo', label: 'Fogo' }, { value: 'agua', label: 'Água' },
  { value: 'ar', label: 'Ar' }, { value: 'terra', label: 'Terra' },
  { value: 'celestial', label: 'Celestial' }, { value: 'infernal', label: 'Infernal' }];
// O campo que a magia afeta (02/12/2026): as nove condições, na ordem delas.
const OPCOES_AFETA_MAGIA = [
  { value: 'energia_fisica', label: 'Energia física' }, { value: 'energia_heroica', label: 'Energia heroica' },
  { value: 'karma', label: 'Karma' }, { value: 'velocidade', label: 'Velocidade' },
  { value: 'ataque', label: 'Coluna de ataque' }, { value: 'defesa', label: 'Coluna de defesa' },
  { value: 'acao', label: 'Ação' }, { value: 'dano', label: 'Dano' }, { value: 'atencao', label: 'Atenção' },
  // As resistências (03/12/2026, usuário): mod_rf / mod_rm enquanto durar.
  { value: 'resistencia_fisica', label: 'Resistência física' }, { value: 'resistencia_magica', label: 'Resistência mágica' },
];

/* Raças e reinos do GAME_DATA — vantagem/desvantagem das habilidades.
   SEM AS FORMAS (26/10/2026): Vampiro e Lobisomem estão em GAME_DATA.racas
   para a ficha saber calculá-los, mas uma habilidade com vantagem "para
   Vampiro" não é vantagem de raça — é de estado. `racasJogaveis` é o mesmo
   filtro que o wizard de personagem usa; o recuo vale para quem monte este
   módulo sem a fase 01-core/forma-raca carregada. */
const OPCOES_RACA_REINO = (typeof GAME_DATA !== 'undefined')
  ? [...((typeof window !== 'undefined' && window.racasJogaveis)
      ? window.racasJogaveis() : Object.keys(GAME_DATA.racas || {})),
    ...(GAME_DATA.reinos || [])] : [];

// Tipo da técnica (22/10/2026), no lugar da permissão — ver categoriaTecnica.
const OPCOES_TIPO_TECNICA = ['Básica', 'Especializada'];
/* Chave no banco ('agilidade'), nome na tela ('Agilidade') — 14/09/2026: "No
   input 'ajuste', deve mostrar o atributo com a primeira letra maiúscula."
   O nome vem de ATRIBUTOS_LABEL (game-data.jsx), com acento: Força, Físico,
   Percepção. */
const OPCOES_ATRIBUTO = (typeof ATRIBUTOS_KEYS !== 'undefined')
  ? ATRIBUTOS_KEYS.map((k) => ({
      value: k,
      label: (typeof ATRIBUTOS_LABEL !== 'undefined' && ATRIBUTOS_LABEL[k]) || (k.charAt(0).toUpperCase() + k.slice(1)),
    }))
  : [];

const CATALOGO_DESCRITORES = {
  tecnicas: {
    tabela: 'tecnicas',
    rotuloKey: 'tabTecnicas',
    chave: 'key',
    campos: [
      { col: 'key',   tipo: 'texto',  rotuloKey: 'campoChave', obrigatorio: true, somenteNovo: true, autoDeNome: true },
      { col: 'nome',  tipo: 'texto',  rotuloKey: 'campoNome',  obrigatorio: true },
      { col: 'custo', tipo: 'numero', rotuloKey: 'campoCusto', obrigatorio: true, min: 1, max: 2 },
      { col: 'tipo',  tipo: 'opcoes', rotuloKey: 'campoTipo',  opcoes: OPCOES_TIPO_TECNICA },
      { col: 'uso',   tipo: 'opcoes', rotuloKey: 'campoUso',   opcoes: ['Único', 'Intermitente', 'Livre'] },
      /* ALVO (01/12/2026, usuário: "Adicione um campo 'Alvo' nas técnicas,
         magias, habilidades, para dizer até quantos alvos podem ser afetados").
         Vazio = não informado. Ver scripts/sql/alvos-2026-12-01.sql. */
      { col: 'alvos', tipo: 'numero', rotuloKey: 'campoAlvo', min: 1 },
      /* Alcance, Duração e Dificuldade da técnica (01/12/2026, pedidos do
         usuário, com as listas dele). Ver scripts/sql/tecnicas-alcance-duracao-dificuldade-2026-12-01.sql. */
      { col: 'alcance',     tipo: 'opcoes', rotuloKey: 'campoAlcance',     opcoes: ['Pessoal', '5 metros', '10 metros', '20 metros', '50 metros'], largura: 'meia' },
      /* EXECUÇÃO E RODADAS (01/12/2026, usuário): "Execução será a quantidade de
         rodadas para finalizar a técnica, com opções Instantânea, 1 rodada, 2
         rodadas"; as Rodadas são quanto duram as condições — as três. Ver
         scripts/sql/tecnicas-execucao-rodadas-2026-12-01.sql. */
      { col: 'execucao', tipo: 'opcoes', rotuloKey: 'campoExecucao', opcoes: ['Instantânea', '1 rodada', '2 rodadas'] },
      { col: 'rodadas',  tipo: 'numero', rotuloKey: 'campoRodadas', min: 1 },
      // A Duração saiu da técnica (01/12/2026, usuário: "Remova o campo 'duração' da técnica, pois agora temos a duração dos efeitos"): cada condição tem as rodadas dela. A coluna segue no banco.
      { col: 'dificuldade', tipo: 'opcoes', rotuloKey: 'campoDificuldade', opcoes: ['Médio', 'Difícil', 'Muito Difícil', 'Absurdo'] },
      { col: 'ajuste',          tipo: 'opcoes', rotuloKey: 'campoAjuste',    opcoes: OPCOES_ATRIBUTO },
      /* VÁRIOS grupos (26/09/2026: "no modal de editar técnicas, deve ser
         possível selecionar mais de um grupo de arma"). O banco já guardava
         "PL, PM, PP" — o dropdown de escolha única mostrava um e, ao salvar,
         apagava os outros. "Livre" (serve com qualquer arma) é exclusivo. */
      /* Armas e armaduras NA MESMA LINHA (26/09/2026) — `largura: 'meia'`. */
      { col: 'grupo_armas',     tipo: 'multiopcoes', rotuloKey: 'campoArmas', opcoes: OPCOES_GRUPO_ARMAS_EXTENSO, exclusiva: 'Livre', largura: 'meia' },
      /* Vários grupos de armadura também (01/12/2026, usuário: "deve ser possível
         selecionar mais de um grupo"): "L, M". O motor já lê a lista (gruposDeArma). */
      { col: 'grupo_armaduras', tipo: 'multiopcoes', rotuloKey: 'campoArmaduras', opcoes: OPCOES_GRUPO_ARMADURAS, exclusiva: 'Livre', largura: 'meia' },
      /* CONDIÇÕES (01/12/2026, usuário: "Vamos incluir em magia, item, técnica,
         um campo para dizer a condição e valor"). Até 2: ícone, valor com
         sinal e rodadas. Ver 01-core/condicoes.jsx e
         scripts/sql/condicoes-2026-12-01.sql. */
      /* Na técnica são TRÊS, só condição e valor (01/12/2026): as rodadas
         são o campo Rodadas da própria técnica. */
      { col: 'condicoes', tipo: 'condicoes', rotuloKey: 'campoCondicoes', max: 3, semRodadas: true },
      { col: 'descricao', tipo: 'area',  rotuloKey: 'campoDescricao', linhas: 3 },
      // O Efeito em texto saiu (01/12/2026): os campos dizem o que a técnica faz. A coluna segue no banco.
    ],
  },

  habilidades: {
    tabela: 'habilidades',
    rotuloKey: 'tabHabilidades',
    chave: 'key',
    campos: [
      { col: 'key',   tipo: 'texto',  rotuloKey: 'campoChave', obrigatorio: true, somenteNovo: true, autoDeNome: true },
      { col: 'nome',  tipo: 'texto',  rotuloKey: 'campoNome',  obrigatorio: true },
      { col: 'grupo', tipo: 'opcoes', rotuloKey: 'campoGrupo', obrigatorio: true,
        opcoes: ['Conhecimento', 'Geral', 'Influência', 'Manobra', 'Profissional', 'Subterfúgio'] },
      { col: 'ajuste', tipo: 'opcoes', rotuloKey: 'campoAjuste', obrigatorio: true, opcoes: OPCOES_ATRIBUTO },
      { col: 'custo',  tipo: 'numero', rotuloKey: 'campoCusto', obrigatorio: true, min: 1, max: 9 },
      { col: 'alvos',  tipo: 'numero', rotuloKey: 'campoAlvo', min: 1 },   // Alvo (01/12/2026)
      /* nivel_inicial saiu do formulário em 14/09/2026 (pedido do usuário). A
         coluna fica no banco com default 0 — é o valor das 42 habilidades — e o
         criador de personagem continua lendo (h.nivel_inicial ?? 0). */
      /* Vantagem e Desvantagem: seletor de Raça e Reino (26/09/2026, pedido do
         usuário). Grava a mesma CSV de antes ("Anão, Portis"), que é o que
         calcBonusHabilidadesRacaReino lê. Valor antigo fora da lista (há
         profissões gravadas, que nunca deram bônus) aparece marcado. */
      { col: 'vantagem',    tipo: 'multiopcoes', rotuloKey: 'campoVantagem',    opcoes: OPCOES_RACA_REINO, largura: 'meia' },
      { col: 'desvantagem', tipo: 'multiopcoes', rotuloKey: 'campoDesvantagem', opcoes: OPCOES_RACA_REINO, largura: 'meia' },
      // restricao também saiu do formulário (14/09/2026, pedido do usuário); a
      // coluna fica no banco, e campo fora do descritor nunca vai no payload.
      /* RESTRIÇÃO DE ARMA (09/12/2026, usuário: "Se não existe, vamos criar."):
         a coluna restricao_armas, nas siglas dos grupos, como a técnica. Vazio =
         nenhuma; por isso sem o "Livre" da técnica. */
      { col: 'restricao_armas', tipo: 'multiopcoes', rotuloKey: 'campoRestricaoArmas', opcoes: OPCOES_GRUPO_ARMAS_EXTENSO.filter((o) => o !== 'Livre') },
      { col: 'descricao',   tipo: 'area', rotuloKey: 'campoDescricao',   linhas: 3 },
    ],
  },

  magias: {
    tabela: 'magias',
    rotuloKey: 'tabMagias',
    chave: 'key',
    campos: [
      { col: 'key',      tipo: 'texto', rotuloKey: 'campoChave', obrigatorio: true, somenteNovo: true, autoDeNome: true },
      { col: 'nome',     tipo: 'texto', rotuloKey: 'campoNome',  obrigatorio: true },
      /* Tipo, Evocação, Alcance, Duração e Custo viraram DROPDOWN (26/09/2026),
         com as listas do usuário. Valor já gravado fora da lista ("Pessoal",
         "Ritual", "1 hora"…) não se perde: o editor o mostra como primeira
         opção, marcado "fora da lista" (ver CatalogoCampo, tipo 'opcoes'). */
      { col: 'tipo',     tipo: 'opcoes', rotuloKey: 'campoTipo', opcoes: OPCOES_TIPO_MAGIA },
      // Classe (22/10/2026): Feitiço (arcana), Milagre (divina), Encanto (artística), Transmutação (espiritual).
      { col: 'classe',   tipo: 'opcoes', rotuloKey: 'campoClasse', obrigatorio: true, opcoes: ['Feitiço', 'Milagre', 'Encanto', 'Transmutação'] },
      { col: 'evocacao', tipo: 'opcoes', rotuloKey: 'campoEvocacao', opcoes: OPCOES_EVOCACAO },
      { col: 'alcance',  tipo: 'opcoes', rotuloKey: 'campoAlcance', opcoes: OPCOES_ALCANCE },
      // Alvo de 1 a 5 (01/12/2026, usuário: "alvo será uma lista de 1 a 5").
      { col: 'alvos',    tipo: 'opcoes', rotuloKey: 'campoAlvo', opcoes: [1, 2, 3, 4, 5].map((n) => ({ value: n, label: String(n) })) },
      { col: 'duracao',  tipo: 'opcoes', rotuloKey: 'campoDuracao', opcoes: OPCOES_DURACAO },
      // custo é texto no banco; as opções são as strings '1'…'4'.
      { col: 'custo',     tipo: 'opcoes', rotuloKey: 'campoCusto', opcoes: ['1', '2', '3', '4'] },
      /* Dano saiu do editor em 29/09/2026 ("Eu quero que você remova este
         campo"): o dano vem do texto de cada nível (efeitosNoNivel). A coluna
         segue no banco e o motor ainda a lê como reserva — danoMagiaNoNivel. */
      /* Permissão saiu das magias em 22/10/2026: qualquer profissão aprende
         pelo item (livro ou pergaminho). Técnicas continuam com a delas. */
      /* Itens do ritual (26/09/2026): "fica em um input próprio, com dropdown
         para selecionar quais itens do catálogo". Era a última frase da
         descrição — ver scripts/sql/magias-itens-necessarios-2026-09-26.sql.
         Grava "Vela (7), Hidromel (1)"; `quantidade` põe o (n) em cada um.
         Logo abaixo de Permissão desde 26/09/2026. */
      // Só em Ritual (22/10/2026): "O campo 'itens necessários' da magia só aparece quando ela é do tipo ritual."
      { col: 'itens_necessarios', tipo: 'lista', rotuloKey: 'campoItensNecessarios', fonte: 'itens', quantidade: true,
        quando: { col: 'evocacao', valor: 'Ritual' } },
      // As condições da magia (01/12/2026) — ver a nota nas técnicas.
      /* Sem rodadas (02/12/2026, usuário: "Remova o campo de 'rodadas' das
         condições, pois já temos o campo 'duração' que vale para todas"). */
      { col: 'condicoes', tipo: 'condicoes', rotuloKey: 'campoCondicoes', semRodadas: true },
      /* A MAGIA POR CAMPOS (01/12/2026, usuário): "Magia direta é aquela que
         não se pode resistir, são magias de ataque. Magia indireta, é aquelas
         que podem ser resistidas, magias de interpretação." Na terceira linha:
         a Forma; com Direta, Elemento, Dano base, Área (metros) e
         Multiplicador (o dano base sobe tanto a cada nível: 1, 3, 5, 7, 9);
         com Indireta, só o Elemento. Os textos dos níveis saíram do editor —
         "não vamos precisar mais dos textos". As colunas nivel_N seguem no
         banco para as magias que ainda não cabem em campos (invocações…).
         Ver scripts/sql/magias-forma-2026-12-01.sql. */
      /* INVOCAÇÃO (01/12/2026, usuário): a terceira forma — Elemento e Criatura:
         "magia nível 1 invoca a criatura mais fraca, assim por diante". As
         criaturas do bestiário, gravadas da mais fraca para a mais forte (o
         salvar ordena pelo estágio: `ordenarPelaFonte`). */
      { col: 'forma', tipo: 'opcoes', rotuloKey: 'campoForma', opcoes: ['Direta', 'Indireta', 'Invocação'] },
      { col: 'elemento', tipo: 'opcoes', rotuloKey: 'campoElemento', opcoes: OPCOES_ELEMENTO_MAGIA,
        ocultoSe: (f) => !f || !f.forma },
      /* Listas suspensas (02/12/2026, usuário: "Dano base (4, 8, 16, 20, 28, 32,
         40, 44, 52, 56, 64, 68), Área (1, 2, 5, 10, 15, 20, 50, 100),
         Multiplicador (2, 4, 6, 8, 10)"). Valor gravado fora da lista aparece
         marcado, como em todo campo de opções. */
      /* VALOR BASE (02/12/2026, usuário: "Dano base" vira "Valor base", "poderá
         ser positivo ou negativo. Para englobar magia de cura"; "Negativo =
         dano"). A coluna segue dano_base. */
      /* Valor base, Afeta e Multiplicador também na Indireta (02/12/2026): as
         Curas são indiretas, e sem o multiplicador a Curas Físicas 3 curava o
         mesmo que a 1. A Área continua só da Direta. */
      { col: 'dano_base', tipo: 'opcoes', rotuloKey: 'campoDanoBase', opcoes: [-68,-64,-56,-52,-44,-40,-32,-28,-20,-16,-8,-4,4,8,16,20,28,32,40,44,52,56,64,68].map((n) => ({ value: n, label: n > 0 ? '+' + n : '−' + Math.abs(n) })), ocultoSe: (f) => !f || (f.forma !== 'Direta' && f.forma !== 'Indireta') },
      /* AFETA (02/12/2026, usuário: "um novo campo em magia, entre 'valor base'
         e 'área' para dizer qual campo aquela magia vai afetar, energia física,
         energia heroica, velocidade, etc."). As nove condições; o Valor base
         (com o Multiplicador por nível) vai para ele. */
      { col: 'afeta', tipo: 'opcoes', rotuloKey: 'campoAfeta', opcoes: OPCOES_AFETA_MAGIA,
        ocultoSe: (f) => !f || (f.forma !== 'Direta' && f.forma !== 'Indireta') },
      { col: 'area', tipo: 'opcoes', rotuloKey: 'campoArea', opcoes: [1, 2, 5, 10, 15, 20, 50, 100].map((n) => ({ value: n, label: String(n) })), ocultoSe: (f) => !f || f.forma !== 'Direta' },
      { col: 'multiplicador', tipo: 'opcoes', rotuloKey: 'campoMultiplicador', opcoes: [2, 4, 6, 8, 10].map((n) => ({ value: n, label: String(n) })), ocultoSe: (f) => !f || (f.forma !== 'Direta' && f.forma !== 'Indireta') },
      /* Espécie, não lista (02/12/2026): escolhe-se "Enviado" e a coluna recebe as do subtipo pelo estágio. */
      { col: 'criaturas_invocadas', tipo: 'especie', rotuloKey: 'campoCriaturasInvocadas', fonte: 'criaturas', ordenarPelaFonte: true,
        ocultoSe: (f) => !f || f.forma !== 'Invocação' },
      { col: 'descricao', tipo: 'area',   rotuloKey: 'campoDescricao', linhas: 3 },
    ],
  },

  criaturas: {
    tabela: 'criaturas',
    rotuloKey: 'tabCriaturas',
    // Sem chave própria: a criatura é identificada pelo id do banco, e
    // `nome` continua editável depois de criada.
    chave: null,
    /* Ordem de 14/09/2026: "'estágio' fica inline com 'nome', 'tipo', etc."
       A grade tem 4 colunas; a descrição (largura cheia) partia a primeira
       linha em Nome · Tipo · Subtipo, e o Estágio caía lá embaixo. Agora a
       primeira linha é Nome · Tipo · Subtipo · Estágio, e o texto livre vem
       depois dos atributos. */
    campos: [
      { col: 'nome',     tipo: 'texto', rotuloKey: 'campoNome', obrigatorio: true },
      /* Tipo, Subtipo e Plano viraram listas fechadas em 14/09/2026 (pedido
         do usuário). Valor gravado que não está na lista (ex.: tipo "Demônio",
         subtipo "Lobo", plano "Astral") continua aparecendo, marcado como fora
         da lista, e só muda se alguém escolher outro — ver CatalogoCampo. */
      /* ⚠️ SUBTIPO É ESPÉCIE, não elemento (levantado em 18/09/2026). A lista
         fechada aqui declarava elementos e os dados nunca a obedeceram: das
         ~218 criaturas, ~147 guardavam espécie (Cavalo, Goblin, Esqueleto,
         Gárgula…) e só 15 um elemento. O elemento ganhou COLUNA PRÓPRIA
         (`elemento`, logo abaixo) e aqueles 15 valores mudaram de lugar —
         ver scripts/sql/criaturas-elemento-2026-09-18.sql.
         Sem `opcoes`: espécie é texto livre, e uma lista fechada aqui foi
         justamente o que produziu a confusão. */
      { col: 'subtipo',  tipo: 'texto', rotuloKey: 'campoSubtipo' },
      /* UMA LINHA SÓ (25/09/2026): "Nome, Subtipo, Estágio, Montaria, Peso e
         Altura devem ficar inline, sendo Estágio, Montaria, Peso e Altura,
         inputs menores." `largura: 'curta'` = meia coluna da grade do editor
         (.catalogo-campo-curto, catalogo-editor.jsx). */
      { col: 'estagio', tipo: 'numero', rotuloKey: 'campoEstagio', min: 1, max: 60, largura: 'curta' },
      /* Montaria (14/09/2026): "uma nova característica das criaturas". É
         boolean no banco; `booleano` faz o editor mostrar Sim/Não e gravar
         true/false (linhaParaForm e salvar, catalogo-editor.jsx). A batalha
         (ehMontaria) e o inventário (botão Montar no animal) leem daqui. */
      { col: 'montaria', tipo: 'opcoes', rotuloKey: 'campoMontaria',
        opcoes: ['Sim', 'Não'], booleano: true, largura: 'curta' },
      { col: 'peso',    tipo: 'numero', rotuloKey: 'campoPeso',    min: 0, largura: 'curta' },
      /* Altura (17/09/2026): a ficha do bestiário passou a listá-la em
         Características, e a coluna não existia — ver
         scripts/sql/criaturas-altura-2026-09-17.sql. Em METROS, com casas
         decimais (0,80 da Águia), por isso `passo`: um campo de inteiros
         arredondaria toda criatura pequena para 0 ou 1. Nasce vazia nas ~200
         criaturas do catálogo e a ficha mostra "—" até alguém preencher. */
      { col: 'altura',  tipo: 'numero', rotuloKey: 'campoAltura',  min: 0, passo: 0.01, largura: 'curta' },
      /* NOME · SUBTIPO · ESTÁGIO NA MESMA LINHA (25/09/2026): desde que o Tipo
         virou fileira de botões (largura cheia) ele partia a primeira linha;
         agora vem logo depois dela.

         `botoes` (25/09/2026): "transforme o plano, tipo, grupo e atributos
         como você fez com elemento. As opções viram botões seletores." Uma
         escolha só, como antes — muda a forma, não a regra.

         MENOS TIPOS (25/09/2026): "Gigante vai virar Civilizado. Construído e
         Monstro vão virar Místico." As criaturas foram migradas no banco —
         ver scripts/sql/criaturas-tipos-intelecto-2026-09-25.sql. */
      /* DROPDOWN DE MÚLTIPLA ESCOLHA (26/09/2026): "use dropdown menu, dando
         opção de selecionar mais de um campo nas criaturas" — Classe, Plano e
         Grupo, decididos pelo usuário no mesmo dia. Grava "Místico, Dragão"
         na mesma coluna de texto; valor antigo de um só segue válido. Quem lê
         a classe (submenu, ícone do token, item Animal) separa pela vírgula. */
      /* Classe, Plano, Elemento e Grupo NA MESMA LINHA (26/09/2026) — `largura:
         'quarto'`, um quarto da linha cada. */
      { col: 'tipo',     tipo: 'multiopcoes', rotuloKey: 'campoTipo', largura: 'quarto',
        opcoes: ['Animal', 'Celestial', 'Infernal', 'Místico', 'Dragão',
                 'Elemental', 'Morto', 'Civilizado'] },
      { col: 'plano',    tipo: 'multiopcoes', rotuloKey: 'campoPlano', largura: 'quarto',
        opcoes: ['Material', 'Infernal', 'Celestial', 'Elemental'] },
      /* Elemento (18/09/2026). Fica DEPOIS de plano, e não junto de subtipo,
         por causa da grade de 4 colunas do editor: a primeira linha é
         Nome · Tipo · Subtipo · Estágio desde 14/09/2026 ("'estágio' fica
         inline com 'nome', 'tipo', etc."), e enfiar um campo no meio empurrava
         o Estágio para a linha de baixo. Aqui ele fica ao lado de plano, que é
         a outra classificação cosmológica da criatura.

         São os quatro que a ficha do bestiário desenha com ícone (ti-flame,
         ti-tornado, ti-droplet, ti-frustum). Valor fora da lista continua
         aparecendo e cai na palavra, como em qualquer campo de opções. */
      /* Luz e Escuridão entraram em 25/09/2026 (pedido do usuário), e no
         mesmo dia o campo virou MÚLTIPLA escolha: "permita selecionar mais de
         uma opção". Grava na mesma coluna de texto, separado por vírgula
         ("Fogo, Luz") — valor antigo de um elemento só segue válido. */
      { col: 'elemento', tipo: 'multiopcoes', rotuloKey: 'campoElemento', largura: 'quarto',
        opcoes: ['Fogo', 'Ar', 'Água', 'Terra', 'Luz', 'Escuridão'] },
      { col: 'coletivo', tipo: 'multiopcoes', rotuloKey: 'campoColetivo', largura: 'quarto',
        opcoes: ['Grupo Grande', 'Grupo Médio', 'Grupo Pequeno', 'Solitário'] },
      /* Onde a criatura vive (31/12/2026): é o que o Mapa lê para listar as
         criaturas de uma floresta, rio ou serra — só as do plano Material. */
      { col: 'habitat',  tipo: 'multiopcoes', rotuloKey: 'campoHabitat', largura: 'quarto',
        opcoes: ['Floresta', 'Rio', 'Mar', 'Pradaria', 'Montanha', 'Deserto', 'Gelo'] },
      /* AO LADO DO HABITAT (01/01/2027, usuário: 'Coloque o "Perfil no automático" ao
         lado de "Habitat"'); ficava no fim do formulário, com largura 'meia' — hoje a
         dos outros seletores ('O campo "Perfil no automático" também está fora de padrão'). */
      { col: 'perfil_auto', tipo: 'opcoes', rotuloKey: 'campoPerfilAuto', largura: 'quarto',
        opcoes: ['Padrão', 'Agressivo', 'Cauteloso', 'Protetor'] },
      /* ATRIBUTOS (25/09/2026): "os atributos podem variar entre -2 e 8 (no
         caso das criaturas)". `escala` = [mín, máx]: desde 26/09/2026 o
         editor desenha um DROPDOWN com os valores (eram botões redondos). intelecto é TEXT no banco, diferente dos outros
         seis — o editor grava texto nele, número nos demais. */
      { col: 'intelecto', tipo: 'texto',  rotuloKey: 'campoIntelecto', escala: [-2, 8] },
      { col: 'aura',       tipo: 'numero', rotuloKey: 'campoAura',       min: -2, max: 8, escala: [-2, 8] },
      { col: 'carisma',    tipo: 'numero', rotuloKey: 'campoCarisma',    min: -2, max: 8, escala: [-2, 8] },
      { col: 'forca',      tipo: 'numero', rotuloKey: 'campoForca',      min: -2, max: 8, escala: [-2, 8] },
      { col: 'fisico',     tipo: 'numero', rotuloKey: 'campoFisico',     min: -2, max: 8, escala: [-2, 8] },
      { col: 'agilidade',  tipo: 'numero', rotuloKey: 'campoAgilidade',  min: -2, max: 8, escala: [-2, 8] },
      { col: 'percepcao',  tipo: 'numero', rotuloKey: 'campoPercepcao',  min: -2, max: 8, escala: [-2, 8] },
      { col: 'descricao', tipo: 'area', rotuloKey: 'campoDescricao', linhas: 3 },
      /* Armas e armaduras do catálogo de itens (14/09/2026). É delas que saem
         Ataque, L/M/P, Dano 100%, Absorção, Defesa e Tipo de Armadura — ver
         derivadosDoEquipamento em criatura-formulas.jsx. As armas naturais
         (Presas, Garras…) são itens do catálogo como as outras. */
      /* Dois campos na MESMA coluna desde 25/09/2026: "Adicione um novo campo
         abaixo de equipamento, que vai se chamar Ataque, para englobar as
         armas de ataque. E em Equipamento ficará apenas os demais itens."
         `parte` diz o que cada um mostra e aceita — ver partesDoEquipamento e
         slotParaPeca em criatura-formulas.jsx. */
      /* TRÊS CAMPOS (29/11/2026, usuário: "adicione um campo específico para
         escolher armadura, um campo específico para escolher arma, e o campo
         'equipamento' será um campo para escolher pertences"). Armadura é o que
         a criatura veste (e o escudo); Arma, os ataques; Pertences, a mochila. */
      { col: 'equipamento', tipo: 'equipamento', parte: 'armadura', rotuloKey: 'campoArmadura' },
      { col: 'equipamento', tipo: 'equipamento', parte: 'ataque',   rotuloKey: 'campoArmasAtaque' },
      { col: 'equipamento', tipo: 'equipamento', parte: 'itens',    rotuloKey: 'campoEquipamento' },
      /* Escolhidas na lista do catálogo (13/09/2026): "Quero poder escolher
         quais técnicas, habilidades e magias a criatura possui, escolhendo na
         lista que temos disponíveis." Grava o MESMO texto separado por
         vírgula de antes — batalha (resolverNomesDeMagia) e Diário leem assim.
         `fonte` é a tabela de onde saem os nomes. */
      /* Sem campo de nível (13/09/2026): "O nível das habilidades, técnicas e
         magias é com base no nível e atributos da criatura." Magia conjura no
         estágio (nivelMagiaDeCriatura); `magia_n` fica no banco, sem uso. */
      { col: 'magia',   tipo: 'lista',  rotuloKey: 'campoMagia', fonte: 'magias' },
      { col: 'tecnicas_especiais', tipo: 'lista', rotuloKey: 'campoTecnicasEspeciais', fonte: 'tecnicas' },
      { col: 'habilidades',        tipo: 'lista', rotuloKey: 'campoHabilidades',        fonte: 'habilidades' },
      /* O PERFIL NO AUTOMÁTICO (18/11/2026): como a criatura luta quando o
         Mestre a põe no automático. É o padrão; na luta ele troca no card. */
      /* CALCULADOS (14/09/2026) — só leitura, sempre da conta. Antes eram
         sugestões sobrescrevíveis; agora "são calculados automaticamente com
         base nas informações inseridas". `texto`: o valor é texto (o nome da
         arma, a sigla da armadura). `semColuna`: não existe no banco — RF e RM
         a batalha deriva na hora (resistenciasBase); o editor só mostra. */
      { col: 'ataque', tipo: 'derivado', rotuloKey: 'campoAtaque', derivado: true, texto: true },
      { col: 'energia_fisica',  tipo: 'derivado', rotuloKey: 'campoEnergiaFisica',  derivado: true },
      { col: 'energia_heroica', tipo: 'derivado', rotuloKey: 'campoEnergiaHeroica', derivado: true },
      { col: 'resistencia_fisica', tipo: 'derivado', rotuloKey: 'campoResistenciaFisica', derivado: true, semColuna: true },
      { col: 'resistencia_magica', tipo: 'derivado', rotuloKey: 'campoResistenciaMagica', derivado: true, semColuna: true },
      /* Tipo de armadura: a sigla que a batalha lê (siglaArmadura). Sai do
         peitoral equipado; `tipo_armadura` (a coluna irmã, vazia) segue fora. */
      { col: 'armadura', tipo: 'derivado', rotuloKey: 'campoTipoArmadura', derivado: true, texto: true,
        rotulos: { L: 'Leve', M: 'Médio', P: 'Pesado' } },
      { col: 'absorcao', tipo: 'derivado', rotuloKey: 'campoAbsorcao', derivado: true },
      { col: 'defesa',   tipo: 'derivado', rotuloKey: 'campoDefesa',   derivado: true },
      { col: 'velocidade', tipo: 'derivado', rotuloKey: 'campoVelocidade', derivado: true },
      { col: 'dano_l', tipo: 'derivado', rotuloKey: 'campoDanoL', derivado: true },
      { col: 'dano_m', tipo: 'derivado', rotuloKey: 'campoDanoM', derivado: true },
      { col: 'dano_p', tipo: 'derivado', rotuloKey: 'campoDanoP', derivado: true },
      { col: 'dano_100', tipo: 'derivado', rotuloKey: 'campoDano100', derivado: true },
      /* 25/50/75% não aparecem (13/09/2026): "não precisa mostrar dano 75,50,25
         do dano, só 100, é óbvio." Continuam gravados — a batalha os lê. */
      { col: 'dano_25', tipo: 'derivado', rotuloKey: 'campoDano25', derivado: true, oculto: true },
      { col: 'dano_50', tipo: 'derivado', rotuloKey: 'campoDano50', derivado: true, oculto: true },
      { col: 'dano_75', tipo: 'derivado', rotuloKey: 'campoDano75', derivado: true, oculto: true },
    ],
  },

  itens: {
    tabela: 'itens',
    rotuloKey: 'tabItens',
    chave: 'slug',
    /* CAMPOS POR GRUPO (26/09/2026): "cada tipo de item possui seus campos
       próprios. Ou seja, um item tipo 'consumíveis' não precisa mostrar no
       modal de editar campos tipo 'dano'." Campo com `grupos` só aparece
       para esses grupos; sem `grupos`, em todos. O mapa saiu do próprio
       catálogo (quais colunas cada grupo preenche, conferido no banco no mesmo
       dia). Valor já gravado aparece mesmo fora do grupo — nada some da tela
       sem alguém ver (ver campoDoGrupo em catalogo-editor.jsx).

       ORDEM (23/10/2026, "reajuste a ordem dos campos"): quem o item é (nome,
       grupo, origem, ícone) → valor e espaço → arma → armadura → como se
       equipa → magia → efeitos → vínculos → a descrição, por último (decisão
       anterior do usuário, guardada em catalogo-descritores.test.js). */
    campos: [
      { col: 'slug', tipo: 'texto', rotuloKey: 'campoSlug', obrigatorio: true, somenteNovo: true, autoDeNome: true },
      { col: 'nome', tipo: 'texto', rotuloKey: 'campoNome', obrigatorio: true },
      { col: 'grupo', tipo: 'opcoes', rotuloKey: 'campoGrupo',
        opcoes: ['Animais', 'Armaduras', 'Armas', 'Consumíveis', 'Diario', 'Instrumentos', 'Itens',
          'Minerais', 'Moedas', 'Propriedades', 'Recipientes', 'Serviços', 'Transportes', 'Vestimentas'] },
      // Os três valores vêm de um SELECT DISTINCT em 11/09/2026: Comum 489,
      // Raro 105, Mágico 78. Os 75 vazios foram preenchidos com Comum pelo
      // script scripts/sql/itens-origem-tipo-armadura-fix.sql. "Alquímico" entrou
      // em 28/09/2026, com os frascos (scripts/sql/frascos-amuletos-venenos-2026-09-28.sql).
      { col: 'origem',    tipo: 'opcoes', rotuloKey: 'campoOrigem',
        opcoes: ['Comum', 'Raro', 'Mágico', 'Alquímico'] },
      /* A BASE do item (26/10/2026, pedido do usuário): "existe a base do
         item, por exemplo 'Máscara de Ouro', e existe o exemplar do item,
         'Máscara Decorativa', 'Máscara Verrogari' — ou seja, as duas podem
         ser uma 'Máscara de Ouro'. Isso vale para todos os itens."

         O NOME é o exemplar; a base é o que ele é. É ela que escolhe a
         pintura e que a ficha do item mostra em uma frase. As opções saem de
         opcoesDeBase (01-core/bases-item.jsx), filtradas pela região do item
         quando ele é vestível e pelo grupo do catálogo quando não é — por
         isso `opcoesDe`, e não uma lista fixa.

         ARMA é o caso em que a lista tem UMA opção: "o arco também é uma arma,
         então a base é a mesma, a diferença é o grupo de armas" (usuário,
         26/10/2026). A base dela é a classe de peso tirada da sigla do grupo
         (baseDaArma), então não há o que escolher — mudar o Grupo de Armas
         muda a base. */
      { col: 'base', tipo: 'opcoes', rotuloKey: 'campoBase',
        opcoesDe: (linha) => (typeof window !== 'undefined' && window.opcoesDeBase
          ? window.opcoesDeBase(linha) : []) },
      /* A PINTURA DO EXEMPLAR (30/10/2026): o arquivo de public/equip que ganha
         da pintura da base — a Blusa de Bardo e a de Ladino são da mesma base
         (algodão) e não se parecem. Vazio = a da base. */
      { col: 'arte', grupos: ['Vestimentas', 'Armaduras'], tipo: 'texto', rotuloKey: 'campoArte' },
      /* O banco só aceita "ti-nome" (itens_icone_formato_chk: ^ti-[a-z0-9-]+$).
         Texto livre fazia o insert falhar com o erro do Postgres (14/09/2026).
         formato: 'icone' → o editor aceita "ti-paw", "ti ti-paw", o <i> colado
         do site do Tabler ou só "paw", grava "ti-paw" e mostra a prévia. */
      /* O CAMPO ÍCONE SAIU DO EDITOR (01/01/2027, usuário: 'Remova o campo "ícone" dos
         itens, não usamos mais isso'). A coluna itens.icone continua no banco, com o
         que já havia; o editor só não a mostra nem a grava mais. */
      { col: 'valor_latao', tipo: 'numero', rotuloKey: 'campoValorLatao', min: 0 },
      { col: 'ocupa', grupos: ['Armas', 'Armaduras', 'Vestimentas', 'Consumíveis', 'Instrumentos', 'Itens', 'Minerais', 'Moedas', 'Recipientes', 'Diario'],       tipo: 'numero', rotuloKey: 'campoOcupa',      min: 0 },
      // O banco guarda a SIGLA (S/L); a tela mostra a palavra. Ver
      // opcoesNormalizadas no fim do arquivo.
      { col: 'tipo',      tipo: 'opcoes', rotuloKey: 'campoTipo',
        opcoes: [{ value: 'S', label: 'Sólido' }, { value: 'L', label: 'Líquido' }] },
      { col: 'armazena', grupos: ['Vestimentas', 'Itens', 'Propriedades', 'Recipientes', 'Transportes'],    tipo: 'numero', rotuloKey: 'campoArmazena',   min: 0 },
      /* O PORTE do recipiente (29/10/2026, usuário: "vamos definir 4 tipos de
         quantidades de slots para os itens: pequenos 3, médios 6, grandes 9,
         muito grandes 15"). Ele diz quantas CASAS o recipiente mostra; o
         `armazena` acima continua sendo o PESO, e o que estourar primeiro
         trava. Vazio, o porte sai da escada de peso (porteDoRecipiente,
         01-core) — então nenhum recipiente antigo fica sem casas. */
      { col: 'porte', grupos: ['Vestimentas', 'Itens', 'Propriedades', 'Recipientes', 'Transportes'],
        tipo: 'opcoes', rotuloKey: 'campoPorte', largura: 'meia',
        opcoes: [
          { value: 'unico',        label: 'Único — 1 casa' },
          { value: 'pequeno',      label: 'Pequeno — 3 casas' },
          { value: 'bolsa',        label: 'Bolsa — 4 casas' },
          { value: 'medio',        label: 'Médio — 6 casas' },
          { value: 'grande',       label: 'Grande — 8 casas' },
          { value: 'muito_grande', label: 'Muito grande — 15 casas' },
          { value: 'colossal',     label: 'Colossal — 30 casas' },
          { value: 'imovel',       label: 'Imóvel — 14 casas' },
        ] },
      /* O que o recipiente (ou a vestimenta com bolso) ACEITA guardar — virou
         LISTA em 27/09/2026 ("'tipo de item' deve permitir selecionar
         consumíveis"). Era texto livre: tinha que se digitar "Consumíveis"
         exatamente, com acento, para a regra de recipientePodeGuardar casar.
         As opções são os grupos do catálogo; vazio = aceita qualquer um.
         MAIS DE UM desde 27/09/2026 ("deve permitir selecionar até mais de um
         tipo de item"): "Consumíveis, Moedas", pela vírgula, como os outros
         campos multiopcoes. A regra lê a lista (tiposAceitos, 01-core). */
      { col: 'tipo_item', grupos: ['Recipientes', 'Vestimentas'], tipo: 'multiopcoes', rotuloKey: 'campoTipoItem',
        opcoes: ['Animais', 'Armaduras', 'Armas', 'Consumíveis', 'Diario', 'Instrumentos', 'Itens',
          'Minerais', 'Moedas', 'Propriedades', 'Recipientes', 'Serviços', 'Transportes', 'Vestimentas'] },
      { col: 'dano', grupos: ['Armas'], so: true, tipo: 'numero', rotuloKey: 'campoDano',    min: 0 },   // só em Armas (01/01/2027)
      { col: 'alcance', grupos: ['Armas'],     tipo: 'numero', rotuloKey: 'campoAlcance',    min: 0 },
      // Mesmo AJUSTE_KEY de 01-core/inventario-helpers.jsx (FIS desde 14/09/2026,
      // com as armas naturais). Sigla no banco, nome na tela.
      { col: 'ajuste_atributo', grupos: ['Armas'], tipo: 'opcoes', rotuloKey: 'campoAjusteAtributo',
        opcoes: [{ value: 'AGI', label: 'Agilidade' }, { value: 'AUR', label: 'Aura' },
                 { value: 'FIS', label: 'Físico' }, { value: 'FOR', label: 'Força' },
                 { value: 'PER', label: 'Percepção' }] },
      { col: 'grupo_armas', grupos: ['Armas'],   tipo: 'opcoes', rotuloKey: 'campoArmas',        opcoes: OPCOES_GRUPO_ARMAS },
      { col: 'dano_l', grupos: ['Armas'], tipo: 'numero', rotuloKey: 'campoDanoL', min: 0 },
      { col: 'dano_m', grupos: ['Armas'], tipo: 'numero', rotuloKey: 'campoDanoM', min: 0 },
      { col: 'dano_p', grupos: ['Armas'], tipo: 'numero', rotuloKey: 'campoDanoP', min: 0 },
      { col: 'forca_req', grupos: ['Armas', 'Armaduras'],   tipo: 'numero', rotuloKey: 'campoForcaReq',   min: 0 },
      { col: 'defesa', grupos: ['Armaduras'],      tipo: 'numero', rotuloKey: 'campoDefesa',     min: 0 },
      { col: 'absorcao', grupos: ['Armaduras'],    tipo: 'numero', rotuloKey: 'campoAbsorcao',   min: 0 },
      /* Sigla no banco, palavra na tela — mesmo tratamento de `tipo`.
         NÃO usa OPCOES_GRUPO_ARMADURAS (que tem 'Livre'): 'Livre' faz sentido
         em tecnicas.grupo_armaduras, onde significa "serve com qualquer
         armadura", e nenhum sentido aqui, onde a coluna diz QUE armadura a
         peça É. */
      /* SÓ EM ARMADURAS (01/01/2027, usuário: 'O campo "Tipo de Armadura" só vai
         aparecer se o "Grupo" for "Armadura"'). Armas saiu dos grupos, e `so`
         tira o campo até das 72 armas que têm a coluna preenchida. */
      { col: 'tipo_armadura', grupos: ['Armaduras'], so: true, tipo: 'opcoes', rotuloKey: 'campoTipoArmadura',
        opcoes: [{ value: 'L', label: 'Leve' },
                 { value: 'M', label: 'Médio' },
                 { value: 'P', label: 'Pesado' }] },
      /* O CONJUNTO (30/10/2026): as peças idênticas de uma armadura dividem o
         mesmo valor ("leve-crizagom"), e o kit também. Com todas no corpo,
         inteiras, vale o bônus de conjunto (bonusDeConjunto). */
      { col: 'conjunto', grupos: ['Armaduras'], tipo: 'texto', rotuloKey: 'campoConjunto' },
      /* Listas fechadas iguais às CHECK do banco (itens_categoria_equip_chk e
         itens_slot_equip_chk) — eram texto livre e qualquer outro valor
         derrubava o salvar. Sigla no banco, palavra na tela. */
      { col: 'categoria_equip', grupos: ['Armas', 'Armaduras'],    tipo: 'opcoes', rotuloKey: 'campoCategoriaEquip',
        opcoes: [{ value: 'arma', label: 'Arma' }, { value: 'escudo', label: 'Escudo' },
                 { value: 'armadura', label: 'Armadura' }] },
      /* AS 17 REGIÕES, E NÃO O VOCABULÁRIO ANTIGO (29/10/2026) ──────────────
         A migração de 26/10 (scripts/sql/slots-e-status-2026-10-26.sql) trocou
         os nomes no catálogo: `maos`→`mao`, `peito`→`dorso`, `corpo`→`peito`,
         `bracos`→`braco`, e entraram `rosto`, `pulso`, `canela` e `alforje`.
         Medido no banco em 29/10: dos 216 itens com slot, 204 estão numa
         região que esta lista não oferecia — apareciam como "(fora da lista)"
         e o Mestre não tinha como escolher nenhuma delas. Pior, as únicas
         escolhas possíveis eram os nomes que a migração acabou de remover: um
         item editado voltava ao vocabulário velho.

         A `itens_slot_equip_chk` ainda ACEITA os oito nomes antigos — é a
         transição que deixa as instâncias já gravadas validarem —, mas a lista
         da tela é só o lado canônico: a CHECK diz o que o banco tolera, o
         dropdown diz o que se deve escrever. Ordem da cabeça aos pés, a mesma
         de REGIOES_EQUIP (01-core/inventario-helpers.jsx); os rótulos são os
         de SLOT_LABELS, para o editor e a ficha chamarem a casa pelo mesmo
         nome. */
      { col: 'slot_equip', grupos: ['Armas', 'Armaduras', 'Vestimentas', 'Instrumentos'],         tipo: 'opcoes', rotuloKey: 'campoSlotEquip',
        opcoes: [{ value: 'cabeca', label: 'Cabeça' }, { value: 'orelha', label: 'Orelha' },
                 { value: 'rosto', label: 'Rosto' }, { value: 'pescoco', label: 'Pescoço' },
                 { value: 'ombro', label: 'Ombro' }, { value: 'costas', label: 'Costas' },
                 { value: 'dorso', label: 'Dorso' }, { value: 'peito', label: 'Peito' },
                 { value: 'braco', label: 'Braço' }, { value: 'dedo', label: 'Joias' },
                 { value: 'luva', label: 'Mão' }, { value: 'mao', label: 'Punhos' },
                 { value: 'perna', label: 'Perna' }, { value: 'cintura', label: 'Cintura' },
                 { value: 'canela', label: 'Canela' }, { value: 'pe', label: 'Pé' },
                 { value: 'alforje', label: 'Alforje' }] },
      { col: 'resistencia', grupos: ['Armas', 'Armaduras', 'Vestimentas'], tipo: 'numero', rotuloKey: 'campoResistencia', min: 0 },
      /* MÃOS SÓ NO QUE VAI NA MÃO (30/10/2026, usuário: "quando o grupo for
         armaduras, não precisa trazer os campos mãos"). Armaduras saiu dos
         grupos; o `quando` mantém os ESCUDOS, que são Armaduras com encaixe
         na mão e ocupam uma ou duas. */
      /* UM VALOR SÓ, PARA TODA RAÇA (01/01/2027, usuário: "Vamos remover completamente
         o sistema de limite de mãos por raça, isso quer dizer que um item só terá um
         valor fixo para uso de mãos para todas as raças, a restrição será de 'Força
         requerida'"). Saem os campos de Pequenino e de Anão; fica maos_outras, a
         coluna que a regra já lia para todos desde 06/10/2026 (getMaosRequeridas),
         com o rótulo "Mãos". As duas colunas antigas seguem no banco, sem uso. */
      { col: 'maos_outras', grupos: ['Armas', 'Instrumentos'], quando: { col: 'slot_equip', valor: 'mao' },    tipo: 'numero', rotuloKey: 'campoMaosOutras',    min: 0, max: 2 },
      /* DROPDOWN com as magias do sistema (28/09/2026: "no campo magia, mostrar
         um dropdown com as magias do sistema"). O banco guarda o NOME da magia
         (magiaDoItem casa pelo nome); a lista vem da tabela `fonte` quando o
         editor abre e entra depois do "nenhuma" daqui. */
      /* SÓ COM ORIGEM MÁGICO (01/01/2027, usuário: 'O campo "Magia" só vai aparecer
         se a origem for "Mágico"'; e, no mesmo dia, avisado dos 279 itens de outra
         origem que carregam magia: 'Quero que o campo magia apareça nos itens que
         carregam magia'). Por isso SEM `so`: a magia já gravada segura o campo. */
      { col: 'magia',  tipo: 'opcoes', rotuloKey: 'campoMagia', fonte: 'magias', comNivel: 'nivel_magia',
        quando: { col: 'origem', valor: 'Mágico' },
        opcoes: [{ value: '', label: '—' }] },
      /* Fora da tela desde 23/10/2026: o nível vem junto com a magia escolhida
         (campo magia, comNivel). Continua no payload — é o que se grava. */
      { col: 'nivel_magia', tipo: 'numero', rotuloKey: 'campoNivelMagia', min: 0, oculto: true },
      /* O CAMPO MÁGICO SAIU (01/01/2027, usuário: 'O campo "mágico" não precisa existir,
         uma vez que temos o campo "origem"'). O item é mágico pela origem Mágico ou
         pela magia que carrega (catalogoEhMagico, 01-core); o editor grava
         itens.magico com essa regra ao salvar. Era um Sim/Não desde 30/10/2026. */
      /* Técnica que o pergaminho ensina (22/10/2026): mesmo molde do campo
         Magia — o banco guarda o NOME; só os Consumíveis (pergaminhos). */
      { col: 'tecnica', tipo: 'opcoes', rotuloKey: 'campoTecnica', fonte: 'tecnicas',
        grupos: ['Consumíveis'], opcoes: [{ value: '', label: '—' }] },
      /* Livro → pergaminhos (22/10/2026): "Dentro desses livros, estarão
         vinculadas os itens para aprendizado das magias". Não é coluna de
         itens: vive em livro_pergaminhos, e o editor grava depois de salvar. */
      { col: 'pergaminhos_do_livro', tipo: 'vinculo', rotuloKey: 'campoPergaminhosLivro', semColuna: true,
        grupos: ['Itens'],
        vinculo: { tabela: 'livro_pergaminhos', dono: 'livro_slug', alvo: 'pergaminho_slug', prefixo: 'pergaminho_' } },
      /* 'efeito' SAIU dos itens em 25/09/2026: vazio nos 1003 itens, e nenhuma
         regra o lia — o que o jogo aplica é efeito_positivo/efeito_negativo.
         A coluna segue no banco, vazia. */
      /* A GRADE DE EFEITOS (26/10/2026, pedido do usuário: "quando for
         consumível, adicione um campo para cada campo que aquele item
         consumível pode alterar [...] um valor positivo ou negativo").
         `semColuna`: ela não é coluna nenhuma — escreve nas duas prosas
         abaixo, que continuam sendo o armazenamento. Ver efeitosEmNumeros /
         efeitosParaTexto (01-core/inventario-helpers.jsx). */
      /* POSITIVO E NEGATIVO VIRAM UMA COISA SÓ (30/10/2026, usuário: "ao
         editar/criar itens, os efeitos positivos e negativos virem uma coisa
         só, ou seja, teremos um campo para cada tipo de status que iremos
         atuar e um número positivo ou negativo para alterar"). A grade, que
         era só dos Consumíveis, vale para todo grupo que tem efeito; as duas
         prosas saem da tela (`oculto`) mas continuam sendo o que se grava —
         a grade escreve nelas a cada tecla. */
      /* EXCEÇÃO: o item cuja prosa a grade não lê inteira (venenos "por
         rodada, durante N rodadas", "4 de Montar", "1 de Resistência Física")
         fica com as PROSAS e sem a grade — a grade reescreveria o texto e
         apagaria o que não entende. Ver efeitosCabemNaGrade (01-core). */
      { col: '__efeitos', grupos: ['Consumíveis', 'Serviços', 'Vestimentas', 'Itens'], tipo: 'efeitos', semColuna: true, rotuloKey: 'campoEfeitos',
        ocultoSe: (form) => !gradeCobre(form) },
      { col: 'efeito_positivo', grupos: ['Consumíveis', 'Serviços', 'Vestimentas', 'Itens'], tipo: 'area', rotuloKey: 'campoEfeitoPositivo',  linhas: 2,
        ocultoSe: (form) => gradeCobre(form) },
      { col: 'efeito_negativo', grupos: ['Consumíveis', 'Serviços', 'Vestimentas', 'Itens'], tipo: 'area', rotuloKey: 'campoEfeitoNegativo',  linhas: 2,
        ocultoSe: (form) => gradeCobre(form) },
      /* A FORÇA DE ATAQUE DO VENENO (18/11/2026): o número que enfrenta a RF
         de quem é atingido (Tabela de Resistência). Aparece no item que tira
         Energia Física — os venenos e as flechas envenenadas. */
      { col: 'forca_ataque', grupos: ['Consumíveis', 'Itens', 'Armas'], tipo: 'numero', rotuloKey: 'campoForcaAtaque', min: 1, max: 20, largura: 'quarto',
        ocultoSe: (form) => !/energias+f[ií]sica/i.test(String((form && form.efeito_negativo) || '')) },
      /* 'consumiveis' e 'consumiveis_peso' SAÍRAM em 28/09/2026: a carne do
         abate sai do tipo e do peso da CRIATURA ligada (RPC abater_animal) —
         "não precisa de um dropdown para isso, a conversão é automática". As
         colunas seguem no banco, sem uso. */
      /* Vínculo com a criatura (14/09/2026). O animal à venda É a criatura do
         bestiário: as características (montaria inclusive) ficam SÓ nela e o
         item herda por aqui. scripts/sql/itens-criatura-vinculo-2026-09-14.sql */
      { col: 'criatura_id', grupos: ['Animais'], tipo: 'referencia', rotuloKey: 'campoCriatura', fonte: 'criaturas' },
      { col: 'doc_url', grupos: ['Itens', 'Diario'],   tipo: 'texto', rotuloKey: 'campoDocUrl' },
      // As condições do item (01/12/2026) — ver a nota nas técnicas.
      { col: 'condicoes', tipo: 'condicoes', rotuloKey: 'campoCondicoes' },
      // A descrição fica POR ÚLTIMO no editor de itens (26/09/2026).
      { col: 'descricao', tipo: 'area', rotuloKey: 'campoDescricao', linhas: 3 },
    ],
  },
};

// Lookup tolerante: tabela sem descritor devolve null e o chamador esconde o
// controle de edição, em vez de quebrar.
function descritorDe(tabela) {
  if (!tabela || typeof tabela !== 'string') return null;
  return CATALOGO_DESCRITORES[tabela] || null;
}

/* ── As opções de um campo, sempre como { value, label } ───────────
   Até 11/09/2026 `opcoes` era só uma lista de strings, e o editor mapeava
   `{ value: o, label: o }` — o rótulo IA PARA O BANCO. Isso impede mostrar
   "Sólido" e gravar "S", que é o que itens.tipo e itens.tipo_armadura pedem
   (as colunas guardam sigla de um caractere).

   A lista passa a aceitar as duas formas, e normalizar num lugar só evita que
   cada consumidor precise saber disso. String continua valendo exatamente
   como antes — valor igual ao rótulo —, então os descritores que não mudaram
   não mudam de comportamento. */
function opcoesNormalizadas(campo) {
  const lista = (campo && campo.opcoes) || [];
  return lista.map((o) => (
    // `recuo`: especialização abaixo da profissão, na lista de permissão (26/09/2026).
    (o && typeof o === 'object') ? { value: o.value, label: o.label, ...(o.recuo ? { recuo: true } : {}) } : { value: o, label: o }
  ));
}

/* ── Ícone no formato que o banco aceita (14/09/2026) ──────────────
   itens_icone_formato_chk exige ^ti-[a-z0-9-]+$. Aceita o que o admin
   costuma colar e devolve { valor, valido }:
     ""                          → { valor: null, valido: true }  (sem ícone)
     "ti-paw" / "ti ti-paw"      → "ti-paw"
     '<i class="ti ti-paw"></i>' → "ti-paw"
     "paw" / "Paw Print"         → "ti-paw" / "ti-paw-print"
     "garras!"                   → { valido: false } */
const RE_ICONE = /^ti-[a-z0-9-]+$/;
function normalizarIcone(texto) {
  const bruto = String(texto == null ? '' : texto).trim();
  if (!bruto) return { valor: null, valido: true };
  const achado = bruto.toLowerCase().match(/ti-[a-z0-9-]+/g);
  const escolhido = achado
    ? achado[achado.length - 1]
    : 'ti-' + bruto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim().replace(/\s+/g, '-');
  const valor = escolhido.replace(/-+$/, '');
  return RE_ICONE.test(valor) ? { valor, valido: true } : { valor: null, valido: false };
}

Object.assign(window, { CATALOGO_DESCRITORES, descritorDe, opcoesNormalizadas, normalizarIcone });
