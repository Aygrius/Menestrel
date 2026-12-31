/* A PINTURA DA CRIATURA (28/11/2026). Usuário: "quero apenas o rosto dos
   animais em destaque […] eu quero uma imagem para cada tipo de criatura. Ou
   seja, para todos os tipos de enviados, será uma única imagem."

   Uma pintura por TIPO, não por ficha: Enviado Menor, I, II… V dividem a
   mesma. A regra casa o NOME normalizado (sem acento, minúsculo), na ordem —
   a primeira que casar vence; o terceiro campo é o nome na galeria (menu
   Imagens). Pelo nome e não pelo subtipo porque o subtipo
   mistura planos: "Águia" é tanto a Águia Real celestial quanto a
   Águia-careca do plano material, e cada uma tem o seu rosto.

   Arquivos em public/criaturas/<arquivo>.webp (320px, rosto em close sobre o
   fundo #17110A das outras pinturas). Progresso em .impeccable/arte-equipamentos.md. */

const ARTE_CRIATURA = [
  // Celestiais (28/11/2026)
  /* UM ROSTO PARA CADA ENVIADO E CADA DEMÔNIO (31/12/2026, usuário: "Enviados (1
     imagem para cada) [...] Demônio (1 imagem para cada)"). Supera o "para todos os
     tipos de enviados, será uma única imagem" de 28/11. O Menor é criança; os
     arquivos novos têm 640px, para a página Imagens ampliar. */
  [/^enviado menor$/, 'enviado_menor', 'Enviado Menor'],
  [/^enviado i$/, 'enviado_1', 'Enviado I'],
  [/^enviado ii$/, 'enviado_2', 'Enviado II'],
  [/^enviado iii$/, 'enviado_3', 'Enviado III'],
  [/^enviado iv$/, 'enviado_4', 'Enviado IV'],
  [/^enviado v$/, 'enviado_5', 'Enviado V'],
  [/^pegaso\b/, 'pegaso', 'Pégaso'],
  [/^planindea\b/, 'planindea', 'Planindea'],
  [/^aguia real$/, 'aguia_real', 'Águia Real'],
  [/^cronomante\b/, 'cronomante', 'Cronomante'],
  // Infernais (28/11/2026). O Simbionte é subtipo Demônio no banco, mas tem rosto próprio.
  [/^demonio menor$/, 'demonio_menor', 'Demônio Menor'],
  [/^demonio i$/, 'demonio_1', 'Demônio I'],
  [/^demonio ii$/, 'demonio_2', 'Demônio II'],
  [/^demonio iii$/, 'demonio_3', 'Demônio III'],
  [/^demonio iv$/, 'demonio_4', 'Demônio IV'],
  [/^demonio v$/, 'demonio_5', 'Demônio V'],
  [/^simbionte\b/, 'simbionte', 'Simbionte (e I a III)'],
  [/^cerberus\b/, 'cerberus', 'Cérberus'],
  [/^bulgae\b/, 'bulgae', 'Bulgae'],
  [/^cavalum\b/, 'cavalum', 'Cavalum'],
  [/^haalin\b/, 'haalin', 'Haalin'],
  // Civilizados (28/11/2026)
  [/^orc\b/, 'orc', 'Orc (Capitão, Rei)'],
  [/^goblin\b/, 'goblin', 'Goblin (Líder, Rei)'],
  [/^ogro\b/, 'ogro', 'Ogro (Líder, Rei)'],
  [/^gigante\b/, 'gigante', 'Gigante (da Colina, do Deserto, da Neve)'],
  [/^dragoniano\b/, 'dragoniano', 'Dragoniano (Jovem, Guerreiro, Líder)'],
  // Místicos, parcela 1 (28/11/2026) — já no quadro inteiro, sem pescoço recortado.
  [/^basilisco\b/, 'basilisco', 'Basilisco'],
  [/^centauro\b/, 'centauro', 'Centauro'],
  [/^ciclope\b/, 'ciclope', 'Ciclope'],
  [/^duende\b/, 'duende', 'Duende'],
  [/^ent$/, 'ent', 'Ent'],
  [/^esfinge\b/, 'esfinge', 'Esfinge'],
  [/^estatua animada\b/, 'estatua_animada', 'Estátua Animada'],
  [/^fada\b/, 'fada', 'Fada'],
  [/^fenix\b/, 'fenix', 'Fênix'],
  [/^feratus\b/, 'feratus', 'Feratus'],
  // Místicos, parcela 2 (25/12/2026)
  [/^gargula\b/, 'gargula', 'Gárgula'],
  [/^djin\b/, 'djin', 'Djin'],
  [/^ifrit\b/, 'ifrit', 'Ifrit'],
  [/^gnomo\b/, 'gnomo', 'Gnomo'],
  [/^grifo\b/, 'grifo', 'Grifo'],
  [/^harpia\b/, 'harpia', 'Harpia'],
  [/^laracna\b/, 'laracna', 'Laracna'],
  [/^lobisomem\b/, 'lobisomem', 'Lobisomem'],
  [/^medusa\b/, 'medusa', 'Medusa'],
  [/^megalodonte\b/, 'megalodonte', 'Megalodonte'],
  [/^minotauro\b/, 'minotauro', 'Minotauro'],
  [/^quimera\b/, 'quimera', 'Quimera'],
  [/^sereia\b/, 'sereia', 'Sereia'],
  [/^shai-hulud\b/, 'shai_hulud', 'Shai-Hulud'],
  [/^trol\b/, 'trol', 'Trol'],
  [/^unicornio\b/, 'unicornio', 'Unicórnio'],
  // Elementais: um rosto por elemento, do Menor ao III (24/12/2026)
  [/^elemental da agua\b/, 'elemental_agua', 'Elemental da Água (Menor, I a III)'],
  [/^elemental da terra\b/, 'elemental_terra', 'Elemental da Terra (Menor, I a III)'],
  [/^elemental do ar\b/, 'elemental_ar', 'Elemental do Ar (Menor, I a III)'],
  [/^elemental do fogo\b/, 'elemental_fogo', 'Elemental do Fogo (Menor, I a III)'],
  [/^paraelemental eletrico\b/, 'paraelemental_eletrico', 'Paraelemental Elétrico'],
  [/^paraelemental etereo\b/, 'paraelemental_etereo', 'Paraelemental Etéreo'],
  [/^paraelemental viscoso\b/, 'paraelemental_viscoso', 'Paraelemental Viscoso'],
  [/^paraelemental vulcanico\b/, 'paraelemental_vulcanico', 'Paraelemental Vulcânico'],
  // Dragões (24/12/2026)
  [/^dragao\b/, 'dragao', 'Dragão (Jovem, Ancião)'],
  [/^drake\b/, 'drake', 'Drake (Jovem, Ancião)'],
  [/^draquae\b/, 'draquae', 'Draquae (Jovem, Ancião)'],
  [/^dradenar\b/, 'dradenar', 'Dradenar (Jovem, Ancião)'],
  // Mortos (25/12/2026)
  [/^abominacao\b/, 'abominacao', 'Abominação'],
  [/^aparicao\b/, 'aparicao', 'Aparição'],
  [/^assombracao\b/, 'assombracao', 'Assombração'],
  [/^esqueleto\b/, 'esqueleto', 'Esqueleto'],
  [/^fantasma\b/, 'fantasma', 'Fantasma'],
  [/^mumia\b/, 'mumia', 'Múmia'],
  [/^necroarcano\b/, 'necroarcano', 'Necroarcano'],
  [/^sombra\b/, 'sombra', 'Sombra'],
  [/^(vampiro|vladimir)\b/, 'vampiro', 'Vampiro (Vladimir)'],
  [/^vingador\b/, 'vingador', 'Vingador'],
  [/^(zumbi|reanimado)\b/, 'zumbi', 'Zumbi (Reanimado)'],
  // Animais com rosto próprio, fora o do subtipo (25/12/2026, usuário: "dente de sabre e urso polar")
  [/^tigre-dente-de-sabre\b/, 'tigre_dente_de_sabre', 'Tigre-dente-de-sabre'],
  [/^urso polar\b/, 'urso_polar', 'Urso Polar'],
];

/* OS ANIMAIS VÃO PELO SUBTIPO (28/11/2026, usuário: "para todos os tipos de
   cavalos, será uma única imagem"). O nome do animal quase nunca diz a
   espécie — Andaluz, Ardennes, Labrador, Sucuri —, e o subtipo da ficha diz.
   Vale só para tipo Animal: o Bulgae também é subtipo Cão, mas é Infernal e
   tem o seu rosto pela regra do nome. Chave: o subtipo normalizado. */
const ARTE_ANIMAL = [
  ['aguia', 'aguia', 'Águia (Águia-careca)'],
  ['avestruz', 'avestruz', 'Avestruz'],
  ['baleia', 'baleia', 'Baleia (Orca, Tagmariana)'],
  ['bufalo', 'bufalo', 'Búfalo (Lanoso, Mediterrâneo)'],
  ['camelo', 'camelo', 'Camelo'],
  ['canario', 'canario', 'Canário'],
  ['cao', 'cao', 'Cão (Labrador)'],
  ['cavalo', 'cavalo', 'Cavalo (Andaluz, Ardennes, do Rei, Élfico, Selvagem)'],
  ['cobra', 'cobra', 'Cobra (Sucuri)'],
  ['coruja', 'coruja', 'Coruja'],
  // Parcela 2 (28/11/2026)
  ['corvo', 'corvo', 'Corvo'],
  ['crocodilo', 'crocodilo', 'Crocodilo (Sobek)'],
  ['elefante', 'elefante', 'Elefante'],
  ['falcao', 'falcao', 'Falcão'],
  ['gato', 'gato', 'Gato'],
  ['gaviao', 'gaviao', 'Gavião'],
  ['gorila', 'gorila', 'Gorila (das Montanhas, Ocidental)'],
  ['jaguar', 'jaguar', 'Jaguar (Onça-pintada)'],
  ['jaguatirica', 'jaguatirica', 'Jaguatirica'],
  ['javali', 'javali', 'Javali'],
  // Parcela 3 (25/12/2026)
  ['leao', 'leao', 'Leão'],
  ['lince', 'lince', 'Lince'],
  ['lobo', 'lobo', 'Lobo'],
  ['mamute', 'mamute', 'Mamute'],
  ['morcego', 'morcego', 'Morcego'],
  ['mula', 'mula', 'Mula'],
  ['pombo', 'pombo', 'Pombo'],
  ['ponei', 'ponei', 'Pônei'],
  ['puma', 'puma', 'Puma (Onça-parda)'],
  ['raposa', 'raposa', 'Raposa'],
  ['rinoceronte', 'rinoceronte', 'Rinoceronte'],
  ['serpente', 'serpente', 'Serpente (Cascavel)'],
  ['tigre', 'tigre', 'Tigre (de-bengala)'],
  ['touro', 'touro', 'Touro'],
  ['tubarao', 'tubarao', 'Tubarão (Branco, Tigre)'],
  ['urso', 'urso', 'Urso (Negro, Pardo)'],
  ['vaca', 'vaca', 'Vaca'],
];

/* Animais sem subtipo na ficha: a espécie sai do nome (25/12/2026). */
const ANIMAL_SEM_SUBTIPO = { sobek: 'crocodilo' };

const _normal = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

function arteDaCriatura(criatura) {
  if (!criatura) return null;
  const n = _normal(criatura.nome);
  if (n) {
    for (const [re, arquivo] of ARTE_CRIATURA) {
      if (re.test(n)) return '/criaturas/' + arquivo + '.webp';
    }
  }
  if (_normal(criatura.tipo) === 'animal') {
    const sub = _normal(criatura.subtipo) || ANIMAL_SEM_SUBTIPO[n];
    const achou = sub && ARTE_ANIMAL.find(([chave]) => chave === sub);
    if (achou) return '/criaturas/' + achou[1] + '.webp';
  }
  return null;
}

// Todos os rostos pintados, para a galeria: [{ arq, nome }].
function rostosDeCriatura() {
  return [
    ...ARTE_CRIATURA.map(([, arq, nome]) => ({ arq, nome })),
    ...ARTE_ANIMAL.map(([, arq, nome]) => ({ arq, nome })),
  ];
}

Object.assign(window, { ARTE_CRIATURA, ARTE_ANIMAL, arteDaCriatura, rostosDeCriatura });
export { ARTE_CRIATURA, ARTE_ANIMAL, arteDaCriatura, rostosDeCriatura };
