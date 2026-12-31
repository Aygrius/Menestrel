/* Povos civilizados e peixes (31/12/2026).

   Usuário: "Adicione ao grupo de Civilizado, as criaturas: Elfos-dourados,
   Elfos-sombrios, Elfos-florestais, Meio-elfos, Anões, Pequeninos, Humanos,
   Meio-orcs. E crie as versões jovem, guerreiro, capitão, general." e
   "Crie 12 tipos de peixes, do estágio 1 ao estágio 5, e coloque nos mares e
   rios para cada espécie."

   Os atributos dos povos saem das raças do jogador (GAME_DATA.racas) mais o
   que o posto soma; energia, velocidade, defesa, absorção e dano saem das
   MESMAS fórmulas do editor (09-bestiario/criatura-formulas.jsx), a partir do
   equipamento. Só insere quem ainda não existe pelo nome.

   node scripts/criaturas/povos-e-peixes-2026-12-31.cjs            confere
   node scripts/criaturas/povos-e-peixes-2026-12-31.cjs --aplicar  grava */
const fs = require('fs');
const vm = require('vm');
const { createClient } = require('@supabase/supabase-js');

const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)
  .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^["']|["']$/g, '')]));
const sb = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

const w = { BONUS_CONJUNTO: { L: { abs: 2, def: 2 }, M: { abs: 3, def: 1 }, P: { abs: 4, def: 0 } } };
vm.runInContext(fs.readFileSync('src/09-bestiario/criatura-formulas.jsx', 'utf8'), vm.createContext({ window: w, console }));
const F = w.CriaturaFormulas;

/* ── POVOS ─────────────────────────────────────────────────────────── */
// mods e altura: GAME_DATA.racas (01-core/game-data.jsx)
const POVOS = {
  'Humano': { mods: [0, 0, 0, 0, 0, 0, 0], altura: 1.77, peso: 75, coletivo: 'Grupo Grande', habitat: 'Pradaria, Floresta, Montanha',
    armas: [['espada_curta'], ['espada'], ['espada_longa'], ['espada_montante']], escudo: true, peso_arm: 'P',
    hab: 'Sobrevivência', tec: 'Aparar',
    base: 'O humano é o povo mais numeroso de Tagmar e o que mais reinos ergueu. Não tem a vida longa do elfo nem a resistência do anão, e compensa as duas faltas com pressa: em poucas gerações levanta uma cidade, muda de rei e esquece o motivo da última guerra.\n\nVive em toda parte, da tundra aos portos do norte, e por isso não há um costume que valha para todos. O que os reinos humanos têm em comum é a tropa: homens de armas pagos ou convocados, que guardam estradas, muralhas e fronteiras.' },
  'Meio-elfo': { mods: [0, 0, 1, 0, -1, 1, 0], altura: 1.68, peso: 65, coletivo: 'Grupo Pequeno', habitat: 'Floresta, Pradaria',
    armas: [['espada_curta'], ['espada', 'arco'], ['espada_longa', 'arco'], ['espada_longa', 'arco_composto']], escudo: false, peso_arm: 'M',
    hab: 'Furtividade', tec: 'Imprevisibilidade',
    base: 'O meio-elfo nasce de pai humano e mãe elfa, ou o contrário, e traz dos dois: o corpo mais leve e as orelhas afiladas de um, a barba rala e a vida mais curta do outro. Os elfos antigos o chamavam mestiço, e a palavra ainda fere.\n\nOs primeiros nasceram no sul, das vilas humanas que se uniram a elfos renegados, e é em Ludgrim que hoje são mais numerosos. Fora dali andam em grupos pequenos, bem recebidos por poucos e de casa em lugar nenhum.' },
  'Meio-orc': { mods: [-2, 0, -2, 2, 2, 0, 0], altura: 1.89, peso: 95, coletivo: 'Grupo Pequeno', habitat: 'Montanha, Pradaria',
    armas: [['clava'], ['machado'], ['machado_de_guerra'], ['espada_montante']], escudo: false, peso_arm: 'M',
    hab: 'Esforçar', tec: 'Fúria',
    base: 'O meio-orc tem a altura e o ombro largo do orc, a pele acinzentada e as presas curtas que mal lhe passam do lábio. Nasce quase sempre nas terras de fronteira, onde as hordas chegam e os reinos não alcançam.\n\nNão é aceito entre os orcs, que o têm por fraco, nem entre os homens, que o têm por orc. Cresce brigando e aprende cedo que a força é a única moeda que os dois lados respeitam. Junta-se a outros como ele em bandos pequenos, que se alugam como guardas, batedores ou cobradores.' },
  'Elfo-florestal': { mods: [0, 0, 0, -1, -1, 1, 2], altura: 1.71, peso: 62, coletivo: 'Grupo Médio', habitat: 'Floresta',
    armas: [['arco'], ['arco_elfico', 'espada_curta'], ['arco_elfico', 'espada_elfica'], ['arco_elfico', 'espada_elfica']], escudo: false, peso_arm: 'L',
    hab: 'Furtividade', tec: 'Imprevisibilidade',
    base: 'O elfo florestal é esguio, de pele queimada de sol e cabelos castanhos ou cor de cobre, e veste os tons da mata em que vive. Enxerga longe, ouve o que os outros não ouvem e anda sobre folhas secas sem ruído.\n\nMora nas florestas antigas, em aldeias erguidas entre os troncos, e trata as árvores como parentes. Não cava a terra nem derruba mais do que precisa. Quem entra em sua mata sem ser chamado costuma ser visto muito antes de ver alguém, e a primeira flecha cai aos pés, como aviso.' },
  'Elfo-dourado': { mods: [1, 2, 0, -2, -1, 0, 1], altura: 1.63, peso: 58, coletivo: 'Grupo Médio', habitat: 'Floresta, Pradaria',
    armas: [['espada_curta'], ['espada_elfica'], ['espada_elfica', 'arco_elfico'], ['lanca_elfica', 'espada_elfica']], escudo: true, peso_arm: 'M',
    hab: 'Sabedoria', tec: 'Aparar',
    base: 'O elfo dourado tem a pele clara, os cabelos cor de trigo ou de ouro velho e um porte que os outros povos tomam por orgulho. É o mais dado ao estudo e à magia entre os elfos, e o menos dado ao trabalho braçal.\n\nSeu grande reino é Âmien, no coração do continente, próspero e fechado em si mesmo. Diz-se que aquelas terras guardam vastas riquezas minerais, mas os elfos jamais curvaram as mãos à escavação. Recebem poucos estrangeiros e não esquecem ofensa, ainda que ela tenha a idade de um avô humano.' },
  'Elfo-sombrio': { mods: [0, 1, -1, 0, -1, 1, 1], altura: 1.65, peso: 60, coletivo: 'Grupo Médio', habitat: 'Floresta, Montanha',
    armas: [['punhal'], ['sabre'], ['cimitarra'], ['cimitarra', 'besta']], escudo: false, peso_arm: 'M',
    hab: 'Furtividade', tec: 'Sangramento',
    base: 'O elfo sombrio tem a pele cinzenta, os cabelos brancos ou negros e olhos feitos à pouca luz. Vive em Caridrândia, numa floresta sem sol e em cânions negros entre as Geleiras e o Mar de Suz.\n\nOs outros povos o conhecem como caçador de escravos: quem entra em suas terras encontra a morte ou a corrente. Ele conta a história de outro modo, e diz que foram os seus os únicos a ver que homens e anões consumiam o mundo. Ataca de noite, em silêncio, e leva vivos os que pode.' },
  'Anão': { mods: [0, -1, -1, 2, 2, -2, 0], altura: 1.39, peso: 70, coletivo: 'Grupo Grande', habitat: 'Montanha',
    armas: [['machadinha'], ['machado'], ['machado_blurico'], ['martelo_de_guerra']], escudo: true, peso_arm: 'P',
    hab: 'Esforçar', tec: 'Desequilibrar',
    base: 'O anão é baixo, largo de peito e de mãos grossas, e usa a barba longa como sinal de idade e de honra. Aguenta o peso, o frio e a fadiga melhor que qualquer outro povo, e guarda rancor com a mesma firmeza.\n\nSeu grande império é Blur, fortaleza talhada nas entranhas da rocha, e muitos vivem também em Acordo, entre os homens, onde trabalham as minas. Contam que Blator fez três casais, pais dos três clãs: Turbom, Vurbom e Rurbom. É mineiro, ferreiro e soldado, e a palavra dada vale para ele mais que o ouro.' },
  'Pequenino': { mods: [0, -2, 1, -2, 0, 2, 1], altura: 1.14, peso: 30, coletivo: 'Grupo Médio', habitat: 'Pradaria, Floresta',
    armas: [['faca'], ['espada_curta', 'fundibulo'], ['rapieira', 'fundibulo'], ['rapieira', 'fundibulo']], escudo: false, peso_arm: 'L',
    hab: 'Furtividade', tec: 'Imprevisibilidade',
    base: 'O pequenino mal passa da cintura de um homem. Tem os pés largos, o rosto redondo e um riso fácil, e é mais ligeiro e certeiro do que o tamanho deixa supor.\n\nSeu principal lar é Marana, e há aldeias suas espalhadas por Verrogar, sobretudo perto do lago Denégrio. Prefere a mesa farta e a casa arrumada à glória das armas, mas defende a aldeia com teimosia: pedra de funda, estaca escondida e um vizinho atrás de cada cerca.' },
};
const ORDEM_MODS = ['intelecto', 'aura', 'carisma', 'forca', 'fisico', 'agilidade', 'percepcao'];
const POSTOS = [
  { nome: 'Jovem', estagio: 1, soma: [0, 0, 0, 0, 0, 0, 0], peso: 0.85, altura: -0.06,
    tec: [], hab: ['Sentidos'],
    texto: (p) => `O ${p} jovem acaba de pegar em armas. Serve de vigia, mensageiro ou carregador, aprende com os mais velhos e ainda não viu batalha de verdade.` },
  { nome: 'Guerreiro', estagio: 4, soma: [0, 0, 0, 1, 1, 1, 1], peso: 1, altura: 0,
    tec: ['Ataque Oportuno'], hab: ['Sentidos', 'Militarismo'],
    texto: (p) => `O ${p} guerreiro vive do ofício das armas. Conhece a formação, o turno de guarda e a marcha, e luta ao lado dos mesmos companheiros há anos.` },
  { nome: 'Capitão', estagio: 7, soma: [1, 0, 1, 2, 2, 1, 2], peso: 1.05, altura: 0.02,
    tec: ['Ataque Oportuno', 'Voz de Comando'], hab: ['Sentidos', 'Militarismo', 'Liderar'],
    texto: (p) => `O ${p} capitão comanda uma companhia. Chegou ao posto pelo que fez em campo, escolhe o terreno e a hora do combate, e os seus o seguem porque já o viram voltar.` },
  { nome: 'General', estagio: 11, soma: [2, 1, 2, 3, 3, 2, 2], peso: 1.1, altura: 0.03,
    tec: ['Ataque Oportuno', 'Voz de Comando', 'Intimidar'], hab: ['Sentidos', 'Militarismo', 'Liderar', 'Interrogar'],
    texto: (p) => `O ${p} general conduz um exército inteiro e responde por ele ao seu senhor. Poucos chegam a tanto. Onde ele está, estão o estandarte, os melhores soldados e a decisão da guerra.` },
];
// peças por peso da armadura e por posto (0 jovem … 3 general)
const L1 = [['dorso', 'peca_colete'], ['perna', 'peca_calca']];
const L2 = [...L1, ['cabeca', 'peca_galea'], ['ombro', 'peca_ombreira'], ['pe', 'peca_coturno']];
const L3 = [...L2, ['braco', 'peca_bracadeira'], ['canela', 'peca_caneleira']];
const M3 = [['dorso', 'peca_cota_parcial'], ['perna', 'peca_greva'], ['cabeca', 'peca_elmo_aberto'], ['ombro', 'peca_espaldar'], ['pe', 'peca_bota'], ['braco', 'peca_avambraco'], ['canela', 'peca_perneira']];
const M2 = [['dorso', 'peca_cota_parcial'], ['perna', 'peca_calca'], ['cabeca', 'peca_elmo_aberto'], ['ombro', 'peca_ombreira'], ['pe', 'peca_coturno']];
const P3 = [['dorso', 'peca_cota_completa'], ['perna', 'peca_greva_fechada'], ['cabeca', 'peca_elmo_fechado'], ['ombro', 'peca_espaldar_pesado'], ['pe', 'peca_bota_pesada'], ['braco', 'peca_manopla'], ['canela', 'peca_perneira_pesada']];
const ARMADURA = { L: [L1, L2, L3, L3], M: [L1, L2, M2, M3], P: [L1, L2, M3, P3] };
const ESCUDO = [null, 'peca_escudo_broquel', 'peca_escudo_aquecedor', 'peca_escudo_aquecedor'];
const BOLSA = [
  { moedas: [['moeda_cobre', 2]], bebida: null, racao: 1, extras: [] },
  { moedas: [['moeda_cobre', 6]], bebida: 'cerveja', racao: 2, extras: [['pederneira', 1], ['tocha', 1]] },
  { moedas: [['moeda_prata', 3]], bebida: 'vinho', racao: 2, extras: [['pederneira', 1], ['tocha', 1], ['corda_material', 1]], gema: ['quartzo', 20] },
  { moedas: [['moeda_ouro', 1], ['moeda_prata', 5]], bebida: 'vinho', racao: 3, extras: [['pederneira', 1], ['tocha', 1]], gema: ['ametista', 25], joia: ['anel_ouro', 30] },
];

function equipamentoDoPovo(povo, i) {
  const eq = povo.armas[i].map((slug) => ({ slot: 'arma', slug }));
  ARMADURA[povo.peso_arm][i].forEach(([slot, slug]) => eq.push({ slot, slug }));
  if (povo.escudo && ESCUDO[i] && i < 3) eq.push({ slot: 'mao', slug: ESCUDO[i] });
  if (povo.armas[i].some((a) => /^arco|^besta/.test(a))) eq.push({ qtd: 12, slot: 'mochila', slug: /besta/.test(povo.armas[i].join()) ? 'virote' : 'flecha' });
  const b = BOLSA[i];
  eq.push({ qtd: 1, slot: 'mochila', slug: 'mochila', recipiente: 'r1' });
  b.extras.forEach(([slug, qtd]) => eq.push({ qtd, slot: 'mochila', slug, dentro: 'r1' }));
  eq.push({ qtd: b.racao, slot: 'mochila', slug: 'racao', dentro: 'r1' });
  eq.push({ qtd: 1, slot: 'mochila', slug: 'algibeira', recipiente: 'r2' });
  b.moedas.forEach(([slug, qtd]) => eq.push({ qtd, slot: 'mochila', slug, dentro: 'r2' }));
  eq.push({ qtd: 1, slot: 'mochila', slug: 'odre', recipiente: 'r3' });
  eq.push({ qtd: 2, slot: 'mochila', slug: 'agua', dentro: 'r3' });
  if (b.bebida) { eq.push({ qtd: 1, slot: 'mochila', slug: 'odre', recipiente: 'r4' }); eq.push({ qtd: 1, slot: 'mochila', slug: b.bebida, dentro: 'r4' }); }
  if (b.gema) eq.push({ qtd: 1, slot: 'mochila', slug: b.gema[0], chance: b.gema[1], dentro: 'r2' });
  if (b.joia) eq.push({ qtd: 1, slot: 'mochila', slug: b.joia[0], chance: b.joia[1], dentro: 'r1' });
  return eq;
}

/* ── PEIXES ────────────────────────────────────────────────────────── */
// Os miúdos não mordem gente: usam o ataque natural mais fraco do catálogo (bico, dano 4).
// [nome, habitat, estágio, coletivo, peso kg, comprimento m, [for, fis, agi, per], arma, técnicas, texto]
const PEIXES = [
  ['Lambari', 'Rio', 1, 'Grupo Grande', 1, 0.12, [-2, -2, 2, 1], 'bico', 'Imprevisibilidade',
    'O lambari é um peixe miúdo de rio, de escamas prateadas e cauda amarelada, que cabe inteiro na mão de uma criança. Anda em cardumes grandes, junto às margens e às raízes, e foge em todas as direções ao menor movimento.\n\nÉ o primeiro peixe que se aprende a pescar e o que nunca falta: frita-se inteiro, e serve de isca para tudo o que é maior que ele.'],
  ['Carpa', 'Rio', 2, 'Grupo Médio', 6, 0.6, [-1, 0, 0, 1], 'bico', 'Imprevisibilidade',
    'A carpa é um peixe de água mansa, de corpo alto, escamas largas cor de bronze e dois barbilhões no canto da boca. Vive em lagos, remansos e açudes, revolvendo o lodo do fundo atrás de raízes e vermes.\n\nÉ criada em tanques por monges e senhores de terra, pois engorda com pouco e suporta água ruim. Chega a viver mais que o homem que a criou.'],
  ['Piranha', 'Rio', 2, 'Grupo Grande', 2, 0.3, [0, -1, 2, 2], 'mordida', 'Retalhar, Fúria',
    'A piranha é um peixe de rio de corpo curto e achatado, ventre avermelhado e uma boca armada de dentes triangulares que se encaixam como lâminas. Sozinha, foge; em cardume, não.\n\nO sangue na água a atrai de longe, e um bando faminto descarna um boi no tempo de atravessar o vau. Os barqueiros sabem em que trechos ela vive e não lavam ali as mãos sujas de caça.'],
  ['Lúcio', 'Rio', 3, 'Solitário', 9, 1, [0, 0, 2, 2], 'mordida', 'Bote Selvagem',
    'O lúcio é um peixe comprido, de focinho chato como bico de pato e dorso verde malhado, que some entre os juncos. Vive só, parado junto ao fundo, e dispara sobre a presa num bote curto.\n\nCome peixes, rãs e filhotes de ave d\'água, e não poupa os da própria espécie. Sua carne é boa e cheia de espinhas, e sua cabeça, seca, é pregada à porta dos pescadores que o tiraram.'],
  ['Bagre', 'Rio', 4, 'Solitário', 40, 1.6, [1, 1, 0, 2], 'mordida', 'Prender',
    'O bagre é um peixe de couro, sem escamas, de cabeça larga e longos barbilhões com que tateia o fundo dos rios barrentos. Passa o dia entocado e sai à noite para comer o que encontrar, vivo ou morto.\n\nOs grandes chegam ao peso de um homem e arrastam a linha, a vara e o pescador descuidado. Nas vilas ribeirinhas, atribui-se a ele todo animal que some ao beber água.'],
  ['Pirarucu', 'Rio', 5, 'Solitário', 130, 2.5, [3, 2, 1, 1], 'mordida', 'Bote Selvagem, Desequilibrar',
    'O pirarucu é o maior peixe dos rios, do comprimento de uma canoa, de escamas grossas como unhas e cauda orlada de vermelho. Sobe à tona para respirar com um estalo que se ouve da margem.\n\nÉ caçado com arpão, nesse instante em que respira. Um só alimenta uma aldeia; a carne é salgada em mantas, a língua seca serve de ralo e as escamas, de lixa.'],
  ['Sardinha', 'Mar', 1, 'Grupo Grande', 1, 0.2, [-2, -2, 2, 1], 'bico', 'Imprevisibilidade',
    'A sardinha é um peixe pequeno de mar, de dorso azul-esverdeado e flancos de prata, que anda em cardumes tão cerrados que escurecem a água. Onde ela passa, seguem as aves, os atuns e os barcos.\n\nÉ o pão do litoral: come-se fresca na brasa, ou salgada e prensada em barris, que seguem para o interior nas carroças dos mercadores.'],
  ['Bacalhau', 'Mar', 2, 'Grupo Grande', 12, 1, [0, 0, 0, 1], 'bico', 'Imprevisibilidade',
    'O bacalhau é um peixe de águas frias, de dorso pardo manchado, ventre claro e um só barbilhão no queixo. Vive em cardumes junto ao fundo, nos mares do norte.\n\nAberto, salgado e seco ao vento, dura mais de um ano sem estragar, e por isso abastece navios, quartéis e mosteiros. Do fígado tira-se um óleo que as amas dão às crianças fracas.'],
  ['Atum', 'Mar', 3, 'Grupo Médio', 180, 2, [2, 2, 3, 1], 'mordida', 'Imprevisibilidade',
    'O atum é um peixe grande de mar aberto, de corpo roliço, dorso azul-escuro e cauda em meia-lua, feito para nadar sem descanso. Cruza os mares em cardumes, atrás das sardinhas.\n\nÉ pescado em armações de rede junto à costa, onde o cardume é cercado e morto a golpes de arpão. Sua carne vermelha, posta em azeite ou em sal, vale bom preço nos portos.'],
  ['Moreia', 'Mar', 3, 'Solitário', 15, 1.5, [1, 0, 2, 2], 'mordida', 'Bote Selvagem, Prender',
    'A moreia é um peixe em forma de serpente, sem escamas, de pele grossa e malhada, que vive entocada nas fendas dos recifes. Só a cabeça fica de fora, com a boca entreaberta cheia de dentes finos.\n\nMorde o que entra em sua toca e não solta. Os mergulhadores de coral a temem mais que ao tubarão, e trazem nas mãos as marcas de tê-la encontrado.'],
  ['Barracuda', 'Mar', 4, 'Grupo Pequeno', 25, 1.7, [2, 1, 4, 3], 'mordida', 'Bote Selvagem, Retalhar',
    'A barracuda é um peixe longo e estreito como uma lança, de flancos prateados e queixo saliente, com dentes desiguais que aparecem mesmo de boca fechada. Caça em águas claras, junto aos recifes.\n\nAtaca em arrancadas tão rápidas que a presa é cortada em duas antes de fugir. É atraída pelo brilho, e os marinheiros tiram os anéis antes de entrar na água onde ela vive.'],
  ['Peixe-espada', 'Mar', 5, 'Solitário', 250, 3, [4, 3, 4, 2], 'chifre', 'Bote Selvagem, Desequilibrar',
    'O peixe-espada é um grande peixe de mar alto, de dorso escuro e sem escamas, cujo focinho se prolonga numa lâmina óssea, chata e afiada, de um terço do seu comprimento. Vive só e nada mais depressa que qualquer navio.\n\nGolpeia os cardumes de lado, com a espada, e volta para comer os peixes feridos. Arpoado, investe contra o barco, e há cascos de carvalho no fundo dos portos com a ponta dele ainda cravada.'],
];

(async () => {
  const tudo = async (t, cols) => { let o = [], de = 0; for (;;) { const { data, error } = await sb.from(t).select(cols).range(de, de + 999); if (error) throw error; o = o.concat(data); if (data.length < 1000) break; de += 1000; } return o; };
  const itens = await tudo('itens', 'slug,nome,grupo,tipo,armazena,tipo_item,slot_equip,dano,dano_l,dano_m,dano_p,ajuste_atributo,defesa,absorcao,tipo_armadura,conjunto');
  const cat = Object.fromEntries(itens.map((i) => [i.slug, i]));
  const existentes = new Set((await tudo('criaturas', 'nome')).map((c) => c.nome));
  const faltam = new Set();
  const montar = (c) => {
    c.equipamento.forEach((e) => { if (!cat[e.slug]) faltam.add(e.slug); });
    const d = F.derivadosDaCriatura(c, cat);
    return { ...c, intelecto: String(c.intelecto), energia_fisica: d.energia_fisica, energia_heroica: d.energia_heroica, velocidade: d.velocidade,
      ataque: d.ataque, armadura: d.armadura, absorcao: d.absorcao, defesa: d.defesa,
      dano_l: d.dano_l, dano_m: d.dano_m, dano_p: d.dano_p, dano_25: d.dano_25, dano_50: d.dano_50, dano_75: d.dano_75, dano_100: d.dano_100,
      plano: 'Material', montaria: false };
  };
  const novas = [];
  Object.entries(POVOS).forEach(([raca, povo]) => POSTOS.forEach((posto, i) => {
    const at = Object.fromEntries(ORDEM_MODS.map((k, n) => [k, povo.mods[n] + posto.soma[n]]));
    novas.push(montar({
      nome: `${raca} ${posto.nome}`, tipo: 'Civilizado', subtipo: raca, coletivo: povo.coletivo, habitat: povo.habitat,
      estagio: posto.estagio, ...at, peso: Math.round(povo.peso * posto.peso), altura: Math.round((povo.altura + posto.altura) * 100) / 100,
      tecnicas_especiais: [...new Set([povo.tec, ...posto.tec])].join(', '), habilidades: [...new Set([...posto.hab, povo.hab])].join(', '),
      descricao: povo.base + '\n\n' + posto.texto(raca.toLowerCase()),
      equipamento: equipamentoDoPovo(povo, i),
    }));
  }));
  PEIXES.forEach(([nome, habitat, estagio, coletivo, peso, altura, [forca, fisico, agilidade, percepcao], arma, tec, descricao]) => {
    const eq = [{ slot: 'arma', slug: arma }, { qtd: Math.max(1, Math.round(peso * 0.15)), slot: 'mochila', slug: 'carne' }];
    if (peso >= 6) eq.push({ qtd: Math.max(1, Math.round(peso * 0.03)), slot: 'mochila', slug: 'osso_animal' });
    if (peso >= 12) eq.push({ qtd: Math.max(1, Math.round(peso * 0.02)), slot: 'mochila', slug: 'oleo' });
    novas.push(montar({ nome, tipo: 'Animal', subtipo: nome, coletivo, habitat, estagio, intelecto: -3, aura: 0, carisma: 0, forca, fisico, agilidade, percepcao,
      peso, altura, elemento: 'Água', tecnicas_especiais: tec, habilidades: 'Nadar, Sentidos', descricao, equipamento: eq }));
  });
  console.log('item que não existe:', [...faltam].join(', ') || 'nenhum');
  novas.forEach((c) => console.log(`${existentes.has(c.nome) ? '=' : '+'} ${c.nome.padEnd(26)} e${String(c.estagio).padStart(2)} EF ${String(c.energia_fisica).padStart(3)} EH ${String(c.energia_heroica).padStart(3)} VB ${String(c.velocidade).padStart(2)} def ${String(c.defesa).padStart(2)} abs ${String(c.absorcao).padStart(2)} ${c.armadura} ${c.ataque} L${c.dano_l} M${c.dano_m} P${c.dano_p} 100%=${c.dano_100}`));
  const inserir = novas.filter((c) => !existentes.has(c.nome));
  console.log('a inserir:', inserir.length, 'de', novas.length);
  if (process.argv[2] !== '--aplicar') return;
  if (faltam.size) throw new Error('há item que não existe: não aplico');
  if (!inserir.length) return;
  const { error } = await sb.from('criaturas').insert(inserir);
  if (error) throw error;
  console.log('inseridas:', inserir.length);
})().catch((e) => { console.error(e.message || e); process.exitCode = 1; });
