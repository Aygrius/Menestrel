import { describe, it, expect } from 'vitest';
import { arteDaCriatura } from './arte-criatura.jsx';

describe('arteDaCriatura — um rosto por tipo (28/11/2026)', () => {
  // 31/12/2026, usuário: "Enviados (1 imagem para cada)".
  it('cada Enviado tem a sua pintura', () => {
    const arq = { 'Enviado Menor': 'enviado_menor', 'Enviado I': 'enviado_1', 'Enviado II': 'enviado_2', 'Enviado III': 'enviado_3', 'Enviado IV': 'enviado_4', 'Enviado V': 'enviado_5' };
    for (const nome of Object.keys(arq)) expect(arteDaCriatura({ nome })).toBe('/criaturas/' + arq[nome] + '.webp');
  });

  it('cada celestial tem o seu rosto, com ou sem acento', () => {
    expect(arteDaCriatura({ nome: 'Pégaso' })).toBe('/criaturas/pegaso.webp');
    expect(arteDaCriatura({ nome: 'Planindea' })).toBe('/criaturas/planindea.webp');
    expect(arteDaCriatura({ nome: 'Águia Real' })).toBe('/criaturas/aguia_real.webp');
    expect(arteDaCriatura({ nome: 'Cronomante' })).toBe('/criaturas/cronomante.webp');
  });

  // 31/12/2026, usuário: "Demônio (1 imagem para cada)".
  it('infernais: cada Demônio e cada Simbionte com a sua pintura', () => {
    const arq = { 'Demônio Menor': 'demonio_menor', 'Demônio I': 'demonio_1', 'Demônio II': 'demonio_2', 'Demônio III': 'demonio_3', 'Demônio IV': 'demonio_4', 'Demônio V': 'demonio_5' };
    for (const nome of Object.keys(arq)) expect(arteDaCriatura({ nome })).toBe('/criaturas/' + arq[nome] + '.webp');
    // 31/12/2026: "Simbionte (1 imagem para cada)".
    const simb = { 'Simbionte': 'simbionte', 'Simbionte I': 'simbionte_1', 'Simbionte II': 'simbionte_2', 'Simbionte III': 'simbionte_3' };
    for (const nome of Object.keys(simb)) expect(arteDaCriatura({ nome })).toBe('/criaturas/' + simb[nome] + '.webp');
    expect(arteDaCriatura({ nome: 'Cérberus' })).toBe('/criaturas/cerberus.webp');
    expect(arteDaCriatura({ nome: 'Bulgae' })).toBe('/criaturas/bulgae.webp');
    expect(arteDaCriatura({ nome: 'Cavalum' })).toBe('/criaturas/cavalum.webp');
    expect(arteDaCriatura({ nome: 'Haalin' })).toBe('/criaturas/haalin.webp');
  });

  // 31/12/2026, usuário: "Orcs (1 imagem para cada)", idem Ogros e Goblins.
  it('orcs, goblins e ogros: cada posto com a sua pintura', () => {
    const arq = { 'Orc': 'orc', 'Orc Capitão': 'orc_capitao', 'Orc Rei': 'orc_rei', 'Goblin': 'goblin', 'Goblin Líder': 'goblin_lider', 'Goblin Rei': 'goblin_rei', 'Ogro': 'ogro', 'Ogro Líder': 'ogro_lider', 'Ogro Rei': 'ogro_rei' };
    for (const nome of Object.keys(arq)) expect(arteDaCriatura({ nome })).toBe('/criaturas/' + arq[nome] + '.webp');
  });

  it('civilizados: uma pintura por tipo, qualquer posto', () => {
    const casos = {
      gigante: ['Gigante da Colina', 'Gigante do Deserto', 'Gigante da Neve'],
    };
    for (const [arq, nomes] of Object.entries(casos)) {
      for (const nome of nomes) expect(arteDaCriatura({ nome })).toBe('/criaturas/' + arq + '.webp');
    }
  });

  // 31/12/2026, usuário: "Dragoniano (1 imagem de cada)", "Centauro (1 imagem
  // de cada) crie o capitão e o rei", "Búfalo (1 imagem para cada)".
  it('dragonianos, centauros e búfalos: um retrato para cada', () => {
    const arq = { 'Dragoniano Jovem': 'dragoniano_jovem', 'Dragoniano': 'dragoniano', 'Dragoniano Guerreiro': 'dragoniano_guerreiro', 'Dragoniano Líder': 'dragoniano_lider', 'Centauro': 'centauro', 'Centauro Capitão': 'centauro_capitao', 'Centauro Rei': 'centauro_rei', 'Búfalo Lanoso': 'bufalo_lanoso', 'Búfalo Mediterrâneo': 'bufalo_mediterraneo' };
    for (const nome of Object.keys(arq)) expect(arteDaCriatura({ nome, tipo: 'Animal', subtipo: 'Búfalo' })).toBe('/criaturas/' + arq[nome] + '.webp');
  });

  // 02/01/2027, usuário: "Faça os civilizados e peixes" — oito raças × quatro postos, cada um com o seu rosto.
  it('civilizados: um retrato por raça e posto, e o arquivo existe', async () => {
    const { existsSync } = await import('node:fs');
    const racas = { 'Anão': 'anao', 'Elfo-dourado': 'elfo_dourado', 'Elfo-florestal': 'elfo_florestal', 'Elfo-sombrio': 'elfo_sombrio', 'Humano': 'humano', 'Meio-elfo': 'meio_elfo', 'Meio-orc': 'meio_orc', 'Pequenino': 'pequenino' };
    const postos = { 'Jovem': 'jovem', 'Guerreiro': 'guerreiro', 'Capitão': 'capitao', 'General': 'general' };
    for (const [r, ra] of Object.entries(racas)) for (const [p, pa] of Object.entries(postos)) {
      expect(arteDaCriatura({ nome: r + ' ' + p, tipo: 'Civilizado', subtipo: r })).toBe('/criaturas/' + ra + '_' + pa + '.webp');
      expect(existsSync('public/criaturas/' + ra + '_' + pa + '.webp')).toBe(true);
    }
  });

  it('a Águia-careca (animal) não pega o rosto da Águia Real', () => {
    expect(arteDaCriatura({ nome: 'Águia-careca' })).not.toBe('/criaturas/aguia_real.webp');
  });

  it('sem pintura ou sem criatura, null', () => {
    expect(arteDaCriatura({ nome: 'Lobo Alfa' })).toBeNull();
    expect(arteDaCriatura(null)).toBeNull();
  });
});

describe('os animais vão pelo subtipo (28/11/2026)', () => {
  // 31/12/2026, usuário: "Cavalo (1 imagem para cada)" e "Baleia (1 imagem para cada)".
  it('cada cavalo e cada baleia tem a sua pintura; os outros animais vão pelo subtipo', () => {
    const arq = { 'Andaluz': 'cavalo_andaluz', 'Ardennes': 'cavalo_ardennes', 'Cavalo do Rei': 'cavalo_do_rei', 'Cavalo Puro-Sangue Élfico': 'cavalo_elfico', 'Cavalo Selvagem': 'cavalo_selvagem' };
    for (const nome of Object.keys(arq)) {
      expect(arteDaCriatura({ nome, tipo: 'Animal', subtipo: 'Cavalo' })).toBe('/criaturas/' + arq[nome] + '.webp');
    }
    expect(arteDaCriatura({ nome: 'Baleia Orca', tipo: 'Animal', subtipo: 'Baleia' })).toBe('/criaturas/baleia_orca.webp');
    expect(arteDaCriatura({ nome: 'Baleia Tagmariana', tipo: 'Animal', subtipo: 'Baleia' })).toBe('/criaturas/baleia_tagmariana.webp');
    expect(arteDaCriatura({ nome: 'Labrador', tipo: 'Animal', subtipo: 'Cão' })).toBe('/criaturas/cao.webp');
    expect(arteDaCriatura({ nome: 'Sucuri', tipo: 'Animal', subtipo: 'Cobra' })).toBe('/criaturas/cobra.webp');
    expect(arteDaCriatura({ nome: 'Águia-careca', tipo: 'Animal', subtipo: 'Águia' })).toBe('/criaturas/aguia.webp');
  });
  it('o subtipo só vale para Animal: o Bulgae (Infernal, Cão) segue com o rosto dele', () => {
    expect(arteDaCriatura({ nome: 'Bulgae', tipo: 'Infernal', subtipo: 'Cão' })).toBe('/criaturas/bulgae.webp');
    expect(arteDaCriatura({ nome: 'Águia Real', tipo: 'Celestial', subtipo: 'Águia' })).toBe('/criaturas/aguia_real.webp');
  });
});

describe('animais, parcela 2 (28/11/2026)', () => {
  it.each([
    ['Corvo-de-conti', 'Corvo', 'corvo'], ['Crocodilo-do-frefo', 'Crocodilo', 'crocodilo'],
    ['Elefante Leva', 'Elefante', 'elefante'], ['Falcão-peregrino', 'Falcão', 'falcao'],
    ['Gato-de-bengala', 'Gato', 'gato'], ['Gavião-peneira', 'Gavião', 'gaviao'],
    ['Gorila das Montanhas', 'Gorila', 'gorila'], ['Gorila-ocidental', 'Gorila', 'gorila'],
    ['Onça-pintada', 'Jaguar', 'jaguar'], ['Jaguatirica Dourada', 'Jaguatirica', 'jaguatirica'],
    ['Javali Queixada', 'Javali', 'javali'],
  ])('%s (%s) → %s', (nome, subtipo, arq) => {
    expect(arteDaCriatura({ nome, tipo: 'Animal', subtipo })).toBe('/criaturas/' + arq + '.webp');
  });
});

describe('místicos, parcela 1 (28/11/2026)', () => {
  it.each([
    ['Basilisco', 'basilisco'], ['Centauro', 'centauro'], ['Ciclope', 'ciclope'], ['Duende', 'duende'],
    ['Ent', 'ent'], ['Esfinge', 'esfinge'], ['Estátua Animada', 'estatua_animada'], ['Fada', 'fada'],
    ['Fênix', 'fenix'], ['Feratus', 'feratus'],
  ])('%s → %s', (nome, arq) => {
    expect(arteDaCriatura({ nome, tipo: 'Místico', subtipo: nome })).toBe('/criaturas/' + arq + '.webp');
  });
});

describe('elementais e dragões (um rosto para cada, 31/12/2026)', () => {
  it.each([
    ['Elemental da Água', 'elemental_agua'], ['Elemental da Terra', 'elemental_terra'],
    ['Elemental do Ar', 'elemental_ar'], ['Elemental do Fogo', 'elemental_fogo'],
  ])('%s: um rosto para cada grau', (nome, arq) => {
    const sufixo = { Menor: 'menor', I: '1', II: '2', III: '3' };
    for (const grau of Object.keys(sufixo)) {
      expect(arteDaCriatura({ nome: nome + ' ' + grau })).toBe('/criaturas/' + arq + '_' + sufixo[grau] + '.webp');
    }
  });
  it.each([['Elétrico', 'eletrico'], ['Etéreo', 'etereo'], ['Viscoso', 'viscoso'], ['Vulcânico', 'vulcanico']])(
    'Paraelemental %s', (nome, arq) => {
      expect(arteDaCriatura({ nome: 'Paraelemental ' + nome })).toBe('/criaturas/paraelemental_' + arq + '.webp');
    });
  it.each([['Dragão', 'dragao'], ['Drake', 'drake'], ['Draquae', 'draquae'], ['Dradenar', 'dradenar']])(
    '%s: jovem, adulto e ancião têm cada um o seu rosto', (nome, arq) => {
      expect(arteDaCriatura({ nome })).toBe('/criaturas/' + arq + '.webp');
      expect(arteDaCriatura({ nome: nome + ' Jovem' })).toBe('/criaturas/' + arq + '_jovem.webp');
      expect(arteDaCriatura({ nome: nome + ' Ancião' })).toBe('/criaturas/' + arq + '_anciao.webp');
    });
});

describe('místicos, parcela 2 (25/12/2026)', () => {
  it.each([
    ['Gárgula', 'gargula'],
    ['Djin', 'djin'],
    ['Ifrit', 'ifrit'],
    ['Gnomo', 'gnomo'],
    ['Grifo', 'grifo'],
    ['Harpia', 'harpia'],
    ['Laracna', 'laracna'],
    ['Lobisomem', 'lobisomem'],
    ['Medusa', 'medusa'],
    ['Megalodonte', 'megalodonte'],
    ['Minotauro', 'minotauro'],
    ['Quimera', 'quimera'],
    ['Sereia', 'sereia'],
    ['Shai-Hulud', 'shai_hulud'],
    ['Trol', 'trol'],
    ['Unicórnio', 'unicornio'],
  ])('%s → %s', (nome, arq) => {
    expect(arteDaCriatura({ nome, tipo: 'Místico' })).toBe('/criaturas/' + arq + '.webp');
  });
  it('o Megalodonte (Místico, subtipo Tubarão) não pega o rosto do tubarão', () => {
    expect(arteDaCriatura({ nome: 'Megalodonte', tipo: 'Místico', subtipo: 'Tubarão' })).toBe('/criaturas/megalodonte.webp');
  });
});

describe('animais, parcela 3 (25/12/2026)', () => {
  it.each([
    ['Leão do Império', 'Leão', 'leao'],
    ['Lince Abadrim', 'Lince', 'lince'],
    ['Lobo-cinzento', 'Lobo', 'lobo'],
    ['Mamute das Geleiras', 'Mamute', 'mamute'],
    ['Morcego-negro', 'Morcego', 'morcego'],
    ['Mula-somali', 'Mula', 'mula'],
    ['Pombo-das-rochas', 'Pombo', 'pombo'],
    ['Pônei-de-telas', 'Pônei', 'ponei'],
    ['Onça-parda', 'Puma', 'puma'],
    ['Raposa-vermelha', 'Raposa', 'raposa'],
    ['Rinoceronte-branco', 'Rinoceronte', 'rinoceronte'],
    ['Cascavel', 'Serpente', 'serpente'],
    ['Tigre-de-bengala', 'Tigre', 'tigre'],
    ['Tigre-dente-de-sabre', 'Tigre', 'tigre_dente_de_sabre'],
    ['Touro Angus', 'Touro', 'touro'],
    ['Tubarão-tigre', 'Tubarão', 'tubarao'],
    ['Urso Negro', 'Urso', 'urso'],
    ['Vaca-Abrasileira', 'Vaca', 'vaca'],
    ['Sobek', null, 'crocodilo'],
    ['Urso Polar', null, 'urso_polar'],
  ])('%s (%s) → %s', (nome, subtipo, arq) => {
    expect(arteDaCriatura({ nome, tipo: 'Animal', subtipo })).toBe('/criaturas/' + arq + '.webp');
  });
});

describe('mortos (25/12/2026)', () => {
  it.each([
    ['Abominação', 'abominacao'],
    ['Aparição', 'aparicao'],
    ['Assombração', 'assombracao'],
    ['Esqueleto', 'esqueleto'],
    ['Fantasma', 'fantasma'],
    ['Múmia', 'mumia'],
    ['Necroarcano', 'necroarcano'],
    ['Sombra', 'sombra'],
    ['Vampiro', 'vampiro'],
    ['Vladimir', 'vampiro'],
    ['Vampiro I', 'vampiro_1'],
    ['Vampiro II', 'vampiro_2'],
    ['Vampiro III', 'vampiro_3'],
    ['Vingador', 'vingador'],
    ['Zumbi', 'zumbi'],
    ['Reanimado', 'zumbi'],
  ])('%s → %s', (nome, arq) => {
    expect(arteDaCriatura({ nome, tipo: 'Morto' })).toBe('/criaturas/' + arq + '.webp');
  });
});

// 31/12/2026, usuário: "Os 'Animais' devem usar a mesma imagem das criaturas ao qual elas pertencem."
describe('o animal do catálogo usa o rosto da criatura dele', () => {
  it('sem a criatura registrada, null; com ela, o rosto da criatura', async () => {
    const { registrarCriaturasDaArte, arteDoAnimalDoCatalogo } = await import('./arte-criatura.jsx');
    expect(arteDoAnimalDoCatalogo({ slug: 'lobo_alfa', criatura_id: 74 })).toBeNull();
    registrarCriaturasDaArte([
      { id: 74, nome: 'Lobo-cinzento', tipo: 'Animal', subtipo: 'Lobo' },
      { id: 160, nome: 'Andaluz', tipo: 'Animal', subtipo: 'Cavalo' },
    ]);
    expect(arteDoAnimalDoCatalogo({ slug: 'lobo_alfa', criatura_id: 74 })).toBe('/criaturas/lobo.webp');
    expect(arteDoAnimalDoCatalogo({ slug: 'cavalo_andaluz_de_guerra', criatura_id: 160 })).toBe('/criaturas/cavalo_andaluz.webp');
    // O animal sem criatura tem o rosto pelo slug (01/01/2027); sem pintura, null.
    expect(arteDoAnimalDoCatalogo({ slug: 'coelho', criatura_id: null })).toBe('/criaturas/coelho.webp');
    expect(arteDoAnimalDoCatalogo({ slug: 'cavalo_elfico', criatura_id: null })).toBe('/criaturas/cavalo_ludgrimiano.webp');
    expect(arteDoAnimalDoCatalogo({ slug: 'ganso', criatura_id: null })).toBeNull();
  });
});
