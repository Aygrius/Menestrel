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
  // 31/12/2026, usuário: "Simbionte (1 imagem para cada)".
  [/^simbionte iii$/, 'simbionte_3', 'Simbionte III'],
  [/^simbionte ii$/, 'simbionte_2', 'Simbionte II'],
  [/^simbionte i$/, 'simbionte_1', 'Simbionte I'],
  [/^simbionte\b/, 'simbionte', 'Simbionte'],
  [/^cerberus\b/, 'cerberus', 'Cérberus'],
  [/^bulgae\b/, 'bulgae', 'Bulgae'],
  [/^cavalum\b/, 'cavalum', 'Cavalum'],
  [/^haalin\b/, 'haalin', 'Haalin'],
  // Civilizados (28/11/2026)
  // 31/12/2026, usuário: "Orcs (1 imagem para cada)", idem Ogros e Goblins.
  [/^orc capitao$/, 'orc_capitao', 'Orc Capitão'],
  [/^orc rei$/, 'orc_rei', 'Orc Rei'],
  [/^orc\b/, 'orc', 'Orc'],
  [/^goblin lider$/, 'goblin_lider', 'Goblin Líder'],
  [/^goblin rei$/, 'goblin_rei', 'Goblin Rei'],
  [/^goblin\b/, 'goblin', 'Goblin'],
  [/^ogro lider$/, 'ogro_lider', 'Ogro Líder'],
  [/^ogro rei$/, 'ogro_rei', 'Ogro Rei'],
  [/^ogro\b/, 'ogro', 'Ogro'],
  [/^gigante\b/, 'gigante', 'Gigante (da Colina, do Deserto, da Neve)'],
  // 31/12/2026, usuário: "Dragoniano (1 imagem de cada)".
  [/^dragoniano jovem$/, 'dragoniano_jovem', 'Dragoniano Jovem'],
  [/^dragoniano guerreiro$/, 'dragoniano_guerreiro', 'Dragoniano Guerreiro'],
  [/^dragoniano lider$/, 'dragoniano_lider', 'Dragoniano Líder'],
  [/^dragoniano\b/, 'dragoniano', 'Dragoniano'],
  // Místicos, parcela 1 (28/11/2026) — já no quadro inteiro, sem pescoço recortado.
  [/^basilisco\b/, 'basilisco', 'Basilisco'],
  // 31/12/2026, usuário: "Centauro (1 imagem de cada) crie o capitão e o rei".
  [/^centauro capitao$/, 'centauro_capitao', 'Centauro Capitão'],
  [/^centauro rei$/, 'centauro_rei', 'Centauro Rei'],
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
  // Elementais: um rosto para cada (31/12/2026, usuário: "Elementais (1 imagem para cada)")
  [/^elemental da agua menor$/, 'elemental_agua_menor', 'Elemental da Água Menor'],
  [/^elemental da agua iii$/, 'elemental_agua_3', 'Elemental da Água III'],
  [/^elemental da agua ii$/, 'elemental_agua_2', 'Elemental da Água II'],
  [/^elemental da agua i$/, 'elemental_agua_1', 'Elemental da Água I'],
  [/^elemental da terra menor$/, 'elemental_terra_menor', 'Elemental da Terra Menor'],
  [/^elemental da terra iii$/, 'elemental_terra_3', 'Elemental da Terra III'],
  [/^elemental da terra ii$/, 'elemental_terra_2', 'Elemental da Terra II'],
  [/^elemental da terra i$/, 'elemental_terra_1', 'Elemental da Terra I'],
  [/^elemental do ar menor$/, 'elemental_ar_menor', 'Elemental do Ar Menor'],
  [/^elemental do ar iii$/, 'elemental_ar_3', 'Elemental do Ar III'],
  [/^elemental do ar ii$/, 'elemental_ar_2', 'Elemental do Ar II'],
  [/^elemental do ar i$/, 'elemental_ar_1', 'Elemental do Ar I'],
  [/^elemental do fogo menor$/, 'elemental_fogo_menor', 'Elemental do Fogo Menor'],
  [/^elemental do fogo iii$/, 'elemental_fogo_3', 'Elemental do Fogo III'],
  [/^elemental do fogo ii$/, 'elemental_fogo_2', 'Elemental do Fogo II'],
  [/^elemental do fogo i$/, 'elemental_fogo_1', 'Elemental do Fogo I'],
  [/^paraelemental eletrico\b/, 'paraelemental_eletrico', 'Paraelemental Elétrico'],
  [/^paraelemental etereo\b/, 'paraelemental_etereo', 'Paraelemental Etéreo'],
  [/^paraelemental viscoso\b/, 'paraelemental_viscoso', 'Paraelemental Viscoso'],
  [/^paraelemental vulcanico\b/, 'paraelemental_vulcanico', 'Paraelemental Vulcânico'],
  // Dragões: um rosto para cada (31/12/2026, usuário: "Dragões (1 imagem para cada)")
  [/^dragao jovem$/, 'dragao_jovem', 'Dragão Jovem'],
  [/^dragao anciao$/, 'dragao_anciao', 'Dragão Ancião'],
  [/^dragao\b/, 'dragao', 'Dragão'],
  [/^drake jovem$/, 'drake_jovem', 'Drake Jovem'],
  [/^drake anciao$/, 'drake_anciao', 'Drake Ancião'],
  [/^drake\b/, 'drake', 'Drake'],
  [/^draquae jovem$/, 'draquae_jovem', 'Draquae Jovem'],
  [/^draquae anciao$/, 'draquae_anciao', 'Draquae Ancião'],
  [/^draquae\b/, 'draquae', 'Draquae'],
  [/^dradenar jovem$/, 'dradenar_jovem', 'Dradenar Jovem'],
  [/^dradenar anciao$/, 'dradenar_anciao', 'Dradenar Ancião'],
  [/^dradenar\b/, 'dradenar', 'Dradenar'],
  // Mortos (25/12/2026)
  [/^abominacao\b/, 'abominacao', 'Abominação'],
  [/^aparicao\b/, 'aparicao', 'Aparição'],
  [/^assombracao\b/, 'assombracao', 'Assombração'],
  [/^esqueleto\b/, 'esqueleto', 'Esqueleto'],
  [/^fantasma\b/, 'fantasma', 'Fantasma'],
  [/^mumia\b/, 'mumia', 'Múmia'],
  [/^necroarcano\b/, 'necroarcano', 'Necroarcano'],
  [/^sombra\b/, 'sombra', 'Sombra'],
  // 31/12/2026, usuário: "crie níveis de vampiro (vampiro tipo I, tipo II, tipo III)".
  [/^vampiro iii$/, 'vampiro_3', 'Vampiro III'],
  [/^vampiro ii$/, 'vampiro_2', 'Vampiro II'],
  [/^vampiro i$/, 'vampiro_1', 'Vampiro I'],
  [/^(vampiro|vladimir)\b/, 'vampiro', 'Vampiro (Vladimir)'],
  [/^vingador\b/, 'vingador', 'Vingador'],
  [/^(zumbi|reanimado)\b/, 'zumbi', 'Zumbi (Reanimado)'],
  // Animais com rosto próprio, fora o do subtipo (25/12/2026, usuário: "dente de sabre e urso polar")
  [/^tigre-dente-de-sabre\b/, 'tigre_dente_de_sabre', 'Tigre-dente-de-sabre'],
  [/^urso polar\b/, 'urso_polar', 'Urso Polar'],
  // 31/12/2026, usuário: "Baleia (1 imagem para cada)" e "Cavalo (1 imagem para
  // cada)": supera a pintura única por subtipo de 28/11 para estes dois.
  // 31/12/2026, usuário: "Búfalo (1 imagem para cada)".
  [/^bufalo lanoso$/, 'bufalo_lanoso', 'Búfalo Lanoso'],
  [/^bufalo mediterraneo$/, 'bufalo_mediterraneo', 'Búfalo Mediterrâneo'],
  [/^baleia orca$/, 'baleia_orca', 'Baleia Orca'],
  [/^baleia tagmariana$/, 'baleia_tagmariana', 'Baleia Tagmariana'],
  [/^andaluz$/, 'cavalo_andaluz', 'Andaluz'],
  [/^ardennes$/, 'cavalo_ardennes', 'Ardennes'],
  [/^cavalo selvagem$/, 'cavalo_selvagem', 'Cavalo Selvagem'],
  [/^cavalo do rei$/, 'cavalo_do_rei', 'Cavalo do Rei'],
  [/^cavalo puro.sangue elfico$/, 'cavalo_elfico', 'Cavalo Puro-Sangue Élfico'],
  /* OS CIVILIZADOS, UM ROSTO PARA CADA POSTO (02/01/2027, usuário: "Faça os civilizados
     e peixes"): oito raças × Jovem, Guerreiro, Capitão e General. 640px. */
  [/^anao jovem$/, 'anao_jovem', 'Anão Jovem'],
  [/^anao guerreiro$/, 'anao_guerreiro', 'Anão Guerreiro'],
  [/^anao capitao$/, 'anao_capitao', 'Anão Capitão'],
  [/^anao general$/, 'anao_general', 'Anão General'],
  [/^elfo[- ]dourado jovem$/, 'elfo_dourado_jovem', 'Elfo-dourado Jovem'],
  [/^elfo[- ]dourado guerreiro$/, 'elfo_dourado_guerreiro', 'Elfo-dourado Guerreiro'],
  [/^elfo[- ]dourado capitao$/, 'elfo_dourado_capitao', 'Elfo-dourado Capitão'],
  [/^elfo[- ]dourado general$/, 'elfo_dourado_general', 'Elfo-dourado General'],
  [/^elfo[- ]florestal jovem$/, 'elfo_florestal_jovem', 'Elfo-florestal Jovem'],
  [/^elfo[- ]florestal guerreiro$/, 'elfo_florestal_guerreiro', 'Elfo-florestal Guerreiro'],
  [/^elfo[- ]florestal capitao$/, 'elfo_florestal_capitao', 'Elfo-florestal Capitão'],
  [/^elfo[- ]florestal general$/, 'elfo_florestal_general', 'Elfo-florestal General'],
  [/^elfo[- ]sombrio jovem$/, 'elfo_sombrio_jovem', 'Elfo-sombrio Jovem'],
  [/^elfo[- ]sombrio guerreiro$/, 'elfo_sombrio_guerreiro', 'Elfo-sombrio Guerreiro'],
  [/^elfo[- ]sombrio capitao$/, 'elfo_sombrio_capitao', 'Elfo-sombrio Capitão'],
  [/^elfo[- ]sombrio general$/, 'elfo_sombrio_general', 'Elfo-sombrio General'],
  [/^humano jovem$/, 'humano_jovem', 'Humano Jovem'],
  [/^humano guerreiro$/, 'humano_guerreiro', 'Humano Guerreiro'],
  [/^humano capitao$/, 'humano_capitao', 'Humano Capitão'],
  [/^humano general$/, 'humano_general', 'Humano General'],
  [/^meio[- ]elfo jovem$/, 'meio_elfo_jovem', 'Meio-elfo Jovem'],
  [/^meio[- ]elfo guerreiro$/, 'meio_elfo_guerreiro', 'Meio-elfo Guerreiro'],
  [/^meio[- ]elfo capitao$/, 'meio_elfo_capitao', 'Meio-elfo Capitão'],
  [/^meio[- ]elfo general$/, 'meio_elfo_general', 'Meio-elfo General'],
  [/^meio[- ]orc jovem$/, 'meio_orc_jovem', 'Meio-orc Jovem'],
  [/^meio[- ]orc guerreiro$/, 'meio_orc_guerreiro', 'Meio-orc Guerreiro'],
  [/^meio[- ]orc capitao$/, 'meio_orc_capitao', 'Meio-orc Capitão'],
  [/^meio[- ]orc general$/, 'meio_orc_general', 'Meio-orc General'],
  [/^pequenino jovem$/, 'pequenino_jovem', 'Pequenino Jovem'],
  [/^pequenino guerreiro$/, 'pequenino_guerreiro', 'Pequenino Guerreiro'],
  [/^pequenino capitao$/, 'pequenino_capitao', 'Pequenino Capitão'],
  [/^pequenino general$/, 'pequenino_general', 'Pequenino General'],
];

/* OS ANIMAIS VÃO PELO SUBTIPO (28/11/2026, usuário: "para todos os tipos de
   cavalos, será uma única imagem"). O nome do animal quase nunca diz a
   espécie — Andaluz, Ardennes, Labrador, Sucuri —, e o subtipo da ficha diz.
   Vale só para tipo Animal: o Bulgae também é subtipo Cão, mas é Infernal e
   tem o seu rosto pela regra do nome. Chave: o subtipo normalizado. */
const ARTE_ANIMAL = [
  ['aguia', 'aguia', 'Águia (Águia-careca)'],
  ['avestruz', 'avestruz', 'Avestruz'],
  ['camelo', 'camelo', 'Camelo'],
  ['canario', 'canario', 'Canário'],
  ['cao', 'cao', 'Cão (Labrador)'],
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
  // Peixes (01/01/2027, usuário: "Faça os civilizados e peixes"): a cabeça de perfil.
  ['atum', 'atum', 'Atum'],
  ['bacalhau', 'bacalhau', 'Bacalhau'],
  ['bagre', 'bagre', 'Bagre'],
  ['barracuda', 'barracuda', 'Barracuda'],
  ['carpa', 'carpa', 'Carpa'],
  ['lambari', 'lambari', 'Lambari'],
  ['lucio', 'lucio', 'Lúcio'],
  ['moreia', 'moreia', 'Moreia'],
  ['peixe-espada', 'peixe_espada', 'Peixe-espada'],
  ['piranha', 'piranha', 'Piranha'],
  ['pirarucu', 'pirarucu', 'Pirarucu'],
  ['sardinha', 'sardinha', 'Sardinha'],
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

/* O ANIMAL DO CATÁLOGO USA O ROSTO DA CRIATURA DELE (31/12/2026, usuário: "Os
   'Animais' devem usar a mesma imagem das criaturas ao qual elas pertencem").
   O item só traz `criatura_id`; o nome, o tipo e o subtipo — de onde sai a
   pintura — estão na criatura. Quem já tem a lista do bestiário a registra
   aqui; quem não tem pede uma carga só (id, nome, tipo, subtipo), uma vez por
   aba. Sem a criatura registrada devolve null, e o item segue com a pintura
   que tinha. */
/* O ANIMAL DO CATÁLOGO SEM CRIATURA (01/01/2027, usuário: "Alguns animais
   ficaram pendentes, coelho, raia-gigante, cavalo ludgrimiano não ficou no
   padrão"). Sem ficha no bestiário não há nome nem subtipo de onde tirar o
   rosto: a pintura sai do slug do item. Chave: itens.slug; valor: o arquivo
   em public/criaturas. */
const ARTE_ANIMAL_SEM_CRIATURA = {
  coelho: 'coelho',
  pato: 'pato',
  porco: 'porco',
  raia_gigante: 'raia_gigante',
  cavalo_elfico: 'cavalo_ludgrimiano',
  cavalo_puro_sangue_eredri: 'cavalo_eredri',
};
const _criaturaDaArte = {};
function registrarCriaturasDaArte(lista) {
  (Array.isArray(lista) ? lista : []).forEach((c) => {
    if (c && c.id != null) _criaturaDaArte[String(c.id)] = { nome: c.nome, tipo: c.tipo, subtipo: c.subtipo };
  });
}
function arteDoAnimalDoCatalogo(cat) {
  if (!cat) return null;
  if (cat.criatura_id == null) {
    const solto = ARTE_ANIMAL_SEM_CRIATURA[String(cat.slug || '')];
    return solto ? '/criaturas/' + solto + '.webp' : null;
  }
  return arteDaCriatura(_criaturaDaArte[String(cat.criatura_id)] || null);
}
let _cargaDaArte = null;
function carregarCriaturasDaArte() {
  if (_cargaDaArte) return _cargaDaArte;
  const sb = typeof supabaseClient !== 'undefined' ? supabaseClient
    : (typeof window !== 'undefined' ? window.supabaseClient : null);
  if (!sb || !sb.from) return Promise.resolve(false);
  _cargaDaArte = Promise.resolve(sb.from('criaturas').select('id, nome, tipo, subtipo'))
    .then(({ data, error }) => {
      if (error || !data) { _cargaDaArte = null; return false; }
      registrarCriaturasDaArte(data);
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('mn:arte-criaturas'));
      return true;
    })
    .catch(() => { _cargaDaArte = null; return false; });
  return _cargaDaArte;
}

Object.assign(window, {
  ARTE_CRIATURA, ARTE_ANIMAL, ARTE_ANIMAL_SEM_CRIATURA, arteDaCriatura, rostosDeCriatura,
  registrarCriaturasDaArte, arteDoAnimalDoCatalogo, carregarCriaturasDaArte,
});
export {
  ARTE_CRIATURA, ARTE_ANIMAL, ARTE_ANIMAL_SEM_CRIATURA, arteDaCriatura, rostosDeCriatura,
  registrarCriaturasDaArte, arteDoAnimalDoCatalogo, carregarCriaturasDaArte,
};
