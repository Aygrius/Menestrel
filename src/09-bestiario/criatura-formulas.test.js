/* ============================================================
   criatura-formulas.test.js — as fórmulas derivadas de criatura
   ============================================================
   Reforma de 14/09/2026 (usuário):
     EF: 2*(SQRT(Peso))+Físico
     EH: (12+Aura)*(Estágio)
     RF: Estágio+Físico
     RM: Estágio+Aura
     VB: (Físico+Agilidade)*Estágio
   e Ataque, Tipo de Armadura, Absorção, Defesa, L, M, P e Dano 100% vindos do
   EQUIPAMENTO, com a conta do personagem.

   A fixture de EF são os dragões reais do banco (a fórmula de EF não mudou e
   batia em todos). As peças de equipamento são cópias de linhas reais de
   `itens` (leitura de 14/09/2026).
   ============================================================ */
import { describe, it, expect, beforeAll } from 'vitest';
import '../01-core/inventario-helpers.jsx';   // BONUS_CONJUNTO (08/11/2026)
import './criatura-formulas.jsx';

let F;
beforeAll(() => { F = window.CriaturaFormulas; expect(F).toBeDefined(); });

// nome, estagio, peso, fisico e energia_fisica REAIS do banco.
const DRAGOES = [
  { nome: 'Dradenar',        estagio: 15, peso:   6000, fisico: 4, ef: 159 },
  { nome: 'Hydra',           estagio: 21, peso:   7000, fisico: 5, ef: 173 },
  { nome: 'Draquae',         estagio: 18, peso:   7200, fisico: 5, ef: 175 },
  { nome: 'Wyvern',          estagio: 22, peso:   8500, fisico: 5, ef: 190 },
  { nome: 'Drake',           estagio: 19, peso:   9000, fisico: 4, ef: 194 },
  { nome: 'Dragão',          estagio: 25, peso:  42000, fisico: 5, ef: 415 },
  { nome: 'Dragão Imperial', estagio: 30, peso:  64000, fisico: 5, ef: 511 },
  { nome: 'Leviatã',         estagio: 50, peso: 100000, fisico: 5, ef: 638 },
];

// Linhas reais de `itens`, só com as colunas que a conta lê.
const CAT = {
  espada_longa:     { slug: 'espada_longa', nome: 'Espada Longa', grupo: 'Armas', slot_equip: 'maos', dano: 28, dano_l: -4, dano_m: 0, dano_p: 4, ajuste_atributo: 'FOR', maos_outras: 1 },
  arco:             { slug: 'arco', nome: 'Arco', grupo: 'Armas', slot_equip: 'maos', dano: 18, dano_l: -2, dano_m: 0, dano_p: -2, ajuste_atributo: 'PER', maos_outras: 2 },
  adaga:            { slug: 'adaga', nome: 'Adaga', grupo: 'Armas', slot_equip: 'maos', dano: 10, dano_l: 0, dano_m: -2, dano_p: -4, ajuste_atributo: 'AGI', maos_outras: 1 },
  escudo_broquel:   { slug: 'escudo_broquel', nome: 'Escudo Broquel', grupo: 'Armaduras', slot_equip: 'maos', categoria_equip: 'arma', absorcao: 2, defesa: 1, tipo_armadura: 'L' },
  peitoral_de_aco:  { slug: 'peitoral_de_aco', nome: 'Peitoral de Aço', grupo: 'Armaduras', slot_equip: 'peito', absorcao: 8, defesa: 3, tipo_armadura: 'P' },
  calca_de_couro:   { slug: 'calca_de_couro', nome: 'Calça de Couro', grupo: 'Armaduras', slot_equip: 'pernas', absorcao: 2, defesa: 1, tipo_armadura: 'L' },
  elmo_armet:       { slug: 'elmo_armet', nome: 'Elmo Armet', grupo: 'Armaduras', slot_equip: 'cabeca', absorcao: 4, defesa: 2, tipo_armadura: 'P' },
};

describe('energiaFisica — 2·√Peso + Físico', () => {
  it('bate com os 8 dragões do banco', () => {
    // O banco guardava a EF sem o estágio; desde 29/11/2026 ele se soma.
    for (const d of DRAGOES) expect(F.energiaFisica(d), d.nome).toBe(d.ef + d.estagio);
  });
  it('arredonda pra cima', () => {
    expect(F.energiaFisica({ peso: 2, fisico: 0 })).toBe(3);   // 2·1,414 = 2,83
  });
  it('peso zero ou ausente não quebra', () => {
    expect(F.energiaFisica({ fisico: 3 })).toBe(3);
    expect(F.energiaFisica({ peso: -5, fisico: 1 })).toBe(1);
  });
});

describe('energiaHeroica — (12 + Aura) × Estágio', () => {
  it('não depende mais do coletivo', () => {
    expect(F.energiaHeroica({ aura: 3, estagio: 15 })).toBe(225);
    expect(F.energiaHeroica({ aura: 3, estagio: 15, coletivo: 'Solitário' })).toBe(225);
    expect(F.energiaHeroica({ aura: -2, estagio: 4 })).toBe(40);
  });
});

describe('RF, RM e VB', () => {
  it('RF = Estágio + Físico · RM = Estágio + Aura', () => {
    expect(F.resistenciaFisica({ estagio: 10, fisico: 3 })).toBe(13);
    expect(F.resistenciaMagica({ estagio: 10, aura: -1 })).toBe(9);
  });
  // 08/11/2026: o estágio deixou de multiplicar (ver criatura-formulas.jsx).
  // 29/11/2026: a mesma conta do personagem — ⌊11 × altura⌋ + Agilidade.
  it('VB = ⌊11 × altura⌋ + Agilidade (a do personagem)', () => {
    expect(F.velocidade({ altura: 1.8, agilidade: 3, fisico: 9, estagio: 30 })).toBe(22);   // 19 + 3; Físico e estágio não entram
    expect(F.velocidade({ altura: 0.55, agilidade: 4 })).toBe(10);                        // o lobo: 6 + 4
    expect(F.velocidade({ altura: null, agilidade: 2 })).toBe(20);                        // sem altura: 1,70 m → 18 + 2
  });
  it('VB nunca fica negativa', () => {
    expect(F.velocidade({ altura: 0.2, agilidade: -5 })).toBe(0);
  });
});

describe('slotParaPeca — onde a peça entra', () => {
  /* "Para as criaturas, não haverá limitação de equipamentos de ataque."
     (usuário, 15/09/2026) — criatura não tem duas mãos. */
  it('arma não tem limite: duas mãos, arco de duas mãos, e mais', () => {
    const tres = [{ slug: 'adaga', slot: 'arma' }, { slug: 'espada_longa', slot: 'arma' }];
    expect(F.slotParaPeca(CAT.adaga, [], CAT)).toEqual({ slot: 'arma' });
    expect(F.slotParaPeca(CAT.arco, tres, CAT)).toEqual({ slot: 'arma' });
    expect(F.slotParaPeca(CAT.arco, [{ slug: 'adaga', slot: 'mao_d' }, { slug: 'espada_longa', slot: 'mao_e' }], CAT))
      .toEqual({ slot: 'arma' });
  });
  it('a mesma arma não entra duas vezes', () => {
    expect(F.slotParaPeca(CAT.adaga, [{ slug: 'adaga', slot: 'arma' }], CAT)).toEqual({ motivo: 'ja_equipada' });
  });
  it('escudo: um só, mesmo com armas equipadas — e o gravado em mão conta', () => {
    const armas = [{ slug: 'adaga', slot: 'arma' }, { slug: 'arco', slot: 'arma' }];
    expect(F.slotParaPeca(CAT.escudo_broquel, armas, CAT)).toEqual({ slot: 'escudo' });
    expect(F.slotParaPeca(CAT.escudo_broquel, [{ slug: 'escudo_broquel', slot: 'escudo' }], CAT)).toEqual({ motivo: 'slot_ocupado' });
    expect(F.slotParaPeca(CAT.escudo_broquel, [{ slug: 'escudo_broquel', slot: 'mao_e' }], CAT)).toEqual({ motivo: 'slot_ocupado' });
  });
  it('armadura vai no próprio slot, uma por slot', () => {
    expect(F.slotParaPeca(CAT.peitoral_de_aco, [], CAT)).toEqual({ slot: 'peito' });
    expect(F.slotParaPeca(CAT.peitoral_de_aco, [{ slug: 'peitoral_de_aco', slot: 'peito' }], CAT))
      .toEqual({ motivo: 'slot_ocupado' });
  });
});

describe('derivadosDoEquipamento — a conta do personagem', () => {
  const at = { forca: 4, agilidade: 2, percepcao: 3, aura: 1 };

  it('sem nada equipado: sem ataque, Absorção 0, Defesa = Agilidade, Leve', () => {
    expect(F.derivadosDoEquipamento({ equipamento: [], catalogoBySlug: CAT, atributos: at })).toEqual({
      ataque: null, armadura: 'L', absorcao: 0, defesa: 2,
      dano_l: null, dano_m: null, dano_p: null, dano_100: null, danos_100: [],
    });
  });

  it('arma: L/M/P da arma + atributo de ajuste × 2; Dano 100% = dano + Força', () => {
    const r = F.derivadosDoEquipamento({ equipamento: [{ slug: 'espada_longa', slot: 'mao_d' }], catalogoBySlug: CAT, atributos: at });
    expect(r).toMatchObject({ ataque: 'Espada Longa', dano_l: 4, dano_m: 8, dano_p: 12, dano_100: 47 });   // FOR 4 × 2; dano 28 × (1 + 4÷6) = 47 (03/12/2026)
    const arco = F.derivadosDoEquipamento({ equipamento: [{ slug: 'arco', slot: 'mao_d' }], catalogoBySlug: CAT, atributos: at });
    expect(arco).toMatchObject({ ataque: 'Arco', dano_l: 4, dano_m: 6, dano_p: 4, dano_100: 30 });   // PER 3 × 2
  });

  it('a mão direita manda no ataque; escudo não é ataque', () => {
    const r = F.derivadosDoEquipamento({
      equipamento: [{ slug: 'escudo_broquel', slot: 'mao_d' }, { slug: 'adaga', slot: 'mao_e' }],
      catalogoBySlug: CAT, atributos: at,
    });
    expect(r.ataque).toBe('Adaga');
  });

  it('armadura: soma absorção e defesa de todas as peças; tipo do peitoral', () => {
    const r = F.derivadosDoEquipamento({
      equipamento: [
        { slug: 'peitoral_de_aco', slot: 'peito' },
        { slug: 'calca_de_couro', slot: 'pernas' },
        { slug: 'escudo_broquel', slot: 'mao_e' },
      ],
      catalogoBySlug: CAT, atributos: at,
    });
    expect(r).toMatchObject({ armadura: 'P', absorcao: 12, defesa: 2 + 5 });
  });

  it('sem peitoral o tipo é Leve, mesmo com elmo pesado', () => {
    const r = F.derivadosDoEquipamento({ equipamento: [{ slug: 'elmo_armet', slot: 'cabeca' }], catalogoBySlug: CAT, atributos: at });
    expect(r).toMatchObject({ armadura: 'L', absorcao: 4, defesa: 4 });
  });

  // "o 'dano 100%' deve aparecer para todos os tipos de equipamentos de
  // ataque que a criatura tiver" (usuário, 14/09/2026)
  it('Dano 100% de cada arma, a direita primeiro; escudo fica de fora', () => {
    const r = F.derivadosDoEquipamento({
      equipamento: [{ slug: 'adaga', slot: 'mao_e' }, { slug: 'espada_longa', slot: 'mao_d' }],
      catalogoBySlug: CAT, atributos: at,
    });
    expect(r.danos_100.map((d) => d.slug)).toEqual(['espada_longa', 'adaga']);
    expect(r.danos_100[0].dano_100).toBe(r.dano_100);
    expect(r.danos_100[1].dano_100).toBe(17);
    const comEscudo = F.derivadosDoEquipamento({
      equipamento: [{ slug: 'escudo_broquel', slot: 'mao_d' }, { slug: 'adaga', slot: 'mao_e' }],
      catalogoBySlug: CAT, atributos: at,
    });
    expect(comEscudo.danos_100.map((d) => d.slug)).toEqual(['adaga']);
  });

  it('armas sem limite: depois das mãos antigas, as de slot "arma" na ordem equipada', () => {
    const r = F.derivadosDoEquipamento({
      equipamento: [{ slug: 'arco', slot: 'arma' }, { slug: 'adaga', slot: 'mao_e' },
        { slug: 'espada_longa', slot: 'arma' }],
      catalogoBySlug: CAT, atributos: at,
    });
    expect(r.danos_100.map((d) => d.slug)).toEqual(['adaga', 'arco', 'espada_longa']);
    expect(r.ataque).toBe('Adaga');
  });

  /* 06/11/2026, usuário: "O mesmo cálculo dos personagens" — o nível no
     grupo de armas da criatura é o estágio. O dano 100% não muda. */
  it('o estágio entra no L/M/P como o grupo de armas do personagem', () => {
    const r = F.derivadosDoEquipamento({ equipamento: [{ slug: 'espada_longa', slot: 'mao_d' }],
      catalogoBySlug: CAT, atributos: { ...at, estagio: 7 } });
    expect(r).toMatchObject({ dano_l: 11, dano_m: 15, dano_p: 19, dano_100: 47 });
    expect(r.danos_100[0].dano_100).toBe(47);
  });

  it('peça fora do catálogo é ignorada', () => {
    const r = F.derivadosDoEquipamento({ equipamento: [{ slug: 'sumiu', slot: 'mao_d' }], catalogoBySlug: CAT, atributos: at });
    expect(r.ataque).toBeNull();
  });
});

describe('derivadosDaCriatura — tudo junto', () => {
  it('atributos + equipamento → as colunas, com os tiers do Dano 100%', () => {
    const c = {
      estagio: 5, peso: 100, fisico: 2, aura: 1, agilidade: 3, forca: 4, percepcao: 1,
      equipamento: [{ slug: 'espada_longa', slot: 'mao_d' }, { slug: 'peitoral_de_aco', slot: 'peito' }],
    };
    expect(F.derivadosDaCriatura(c, CAT)).toEqual({
      energia_fisica: 27, energia_heroica: 65, resistencia_fisica: 7, resistencia_magica: 6, velocidade: 21,   // VB: sem altura → ⌊11×1,70⌋ + 3 (29/11/2026)
      ataque: 'Espada Longa', armadura: 'P', absorcao: 8, defesa: 6,
      // L/M/P: −4/0/4 da arma + Força 4 × 2 (07/11/2026) + estágio 5 (06/11/2026).
      dano_l: 9, dano_m: 13, dano_p: 17, dano_100: 47, dano_25: 12, dano_50: 24, dano_75: 36,
      danos_100: [{ slug: 'espada_longa', nome: 'Espada Longa', dano_100: 47 }],
    });
  });

  it('sem arma, os tiers também ficam vazios', () => {
    const r = F.derivadosDaCriatura({ estagio: 1, peso: 1, equipamento: [] }, CAT);
    expect([r.dano_100, r.dano_25, r.dano_50, r.dano_75]).toEqual([null, null, null, null]);
  });
});

/* ataquesDaCriatura (14/09/2026) — a ficha dos animais do PJ mostra TODOS os
   ataques, um por arma, com a mesma conta de derivadosDoEquipamento. */
describe('ataquesDaCriatura — um ataque por arma', () => {
  it('lista as duas mãos, a direita primeiro, com L/M/P e tiers de cada', () => {
    const c = { forca: 3, agilidade: 2, equipamento: [
      { slug: 'adaga', slot: 'mao_e' }, { slug: 'espada_longa', slot: 'mao_d' },
    ] };
    const r = F.ataquesDaCriatura(c, CAT);
    expect(r.map((a) => a.nome)).toEqual(['Espada Longa', 'Adaga']);
    expect(r[0]).toMatchObject({ dano_l: 2, dano_m: 6, dano_p: 10, dano_100: 42, dano_75: 32, dano_50: 21, dano_25: 11 });
    expect(r[1]).toMatchObject({ dano_l: 4, dano_m: 2, dano_p: 0, dano_100: 15 });
  });

  it('cada ataque soma o estágio no L/M/P, igual a derivadosDoEquipamento', () => {
    const c = { forca: 3, agilidade: 2, estagio: 4, equipamento: [{ slug: 'espada_longa', slot: 'mao_d' }] };
    const [a] = F.ataquesDaCriatura(c, CAT);
    expect(a).toMatchObject({ dano_l: 6, dano_m: 10, dano_p: 14, dano_100: 42 });
    const d = F.derivadosDaCriatura({ ...c, peso: 1 }, CAT);
    expect([d.dano_l, d.dano_m, d.dano_p]).toEqual([a.dano_l, a.dano_m, a.dano_p]);
  });

  it('escudo e armadura não viram ataque', () => {
    const c = { forca: 0, equipamento: [{ slug: 'escudo_broquel', slot: 'mao_e' }, { slug: 'peitoral_de_aco', slot: 'peito' }] };
    expect(F.ataquesDaCriatura(c, CAT)).toEqual([]);
  });

  it('criatura antiga sem equipamento cai no ataque das colunas', () => {
    const c = { ataque: 'Coice', dano_l: 5, dano_m: 6, dano_p: 7, dano_100: 20, dano_75: 15, dano_50: 10, dano_25: 5 };
    expect(F.ataquesDaCriatura(c, CAT)).toEqual([{ slug: null, nome: 'Coice',
      dano_l: 5, dano_m: 6, dano_p: 7, dano_100: 20, dano_75: 15, dano_50: 10, dano_25: 5 }]);
  });
});

/* ARMADURA NAS CRIATURAS (06/11/2026, usuário: "Dê armadura para as
   criaturas, um orc capitão tem mais armadura que um orc comum").
   As peças do catálogo moram no slot da própria região — o peitoral em
   'dorso', como no personagem — e o tipo sai dele. */
describe('armadura vestida pela criatura', () => {
  const PECAS = {
    peca_colete: { slug: 'peca_colete', grupo: 'Armaduras', slot_equip: 'dorso', tipo_armadura: 'L', defesa: 3, absorcao: 2 },
    peca_galea: { slug: 'peca_galea', grupo: 'Armaduras', slot_equip: 'cabeca', tipo_armadura: 'L', defesa: 3, absorcao: 1 },
    peca_cota_parcial: { slug: 'peca_cota_parcial', grupo: 'Armaduras', slot_equip: 'dorso', tipo_armadura: 'M', defesa: 2, absorcao: 3 },
  };
  const F = window.CriaturaFormulas;
  const de = (equipamento, agilidade = 1) => F.derivadosDoEquipamento({ equipamento, catalogoBySlug: PECAS, atributos: { agilidade } });
  it('defesa = peças + Agilidade; absorção = peças', () => {
    const r = de([{ slug: 'peca_colete', slot: 'dorso' }, { slug: 'peca_galea', slot: 'cabeca' }]);
    expect(r.defesa).toBe(7);
    expect(r.absorcao).toBe(3);
  });
  it('o tipo sai do peitoral no dorso', () => {
    expect(de([{ slug: 'peca_cota_parcial', slot: 'dorso' }]).armadura).toBe('M');
    expect(de([{ slug: 'peca_galea', slot: 'cabeca' }]).armadura).toBe('L');
  });
  it('mais peças, mais armadura (Orc × Orc Capitão)', () => {
    const orc = de([{ slug: 'peca_colete', slot: 'dorso' }]);
    const capitao = de([{ slug: 'peca_colete', slot: 'dorso' }, { slug: 'peca_galea', slot: 'cabeca' }]);
    expect(capitao.defesa).toBeGreaterThan(orc.defesa);
    expect(capitao.absorcao).toBeGreaterThan(orc.absorcao);
  });
});

/* "Eu acabei de colocar o kit de armadura completa na criatura Nenrode,
   porque ele está aparecendo sem defesa e sem absorção?" (08/11/2026) — o kit
   caía na mochila. Peças literais do banco (conjunto media-mercenario). */
describe('kit de armadura na criatura — veste as peças', () => {
  const A = (slug, slot_equip, absorcao, defesa) => ({ slug, nome: slug, grupo: 'Armaduras', slot_equip, conjunto: 'media-mercenario', tipo_armadura: 'M', absorcao, defesa });
  const cats = {};
  [
    { slug: 'conjunto_media_mercenario', nome: 'Kit', grupo: 'Armaduras', slot_equip: null, conjunto: 'media-mercenario', tipo_armadura: 'M' },
    A('avambraco_mercenario', 'braco', 1, 0), A('elmo_aberto_mercenario', 'cabeca', 2, 1),
    A('perneira_mercenario', 'canela', 1, 0), A('cota_parcial_mercenario', 'dorso', 3, 1),
    A('espaldar_mercenario', 'ombro', 1, 0), A('bota_media_mercenario', 'pe', 1, 0),
    A('greva_mercenario', 'perna', 2, 0), A('escudo_aquecedor_mercenario', 'mao', 5, 1),
    { slug: 'machado_de_guerra', nome: 'Machado', grupo: 'Armas', slot_equip: 'mao', dano: 10 },
  ].forEach((c) => { cats[c.slug] = c; });
  const kit = cats.conjunto_media_mercenario;

  // Desde 29/11/2026 quem veste é o campo Armadura; Pertences guarda tudo na mochila.
  it('o campo Armadura reconhece o kit (não manda para a mochila)', () => {
    expect(window.CriaturaFormulas.slotParaPeca(kit, [], cats, 'armadura').slot).toBe('kit');
  });
  it('vestir: cada peça no seu lugar, e a conta passa a ver defesa e absorção', () => {
    const F = window.CriaturaFormulas;
    const eq = F.vestirKit([{ slot: 'arma', slug: 'machado_de_guerra' }], kit, cats);
    expect(eq.filter((e) => e.slot === 'mochila')).toEqual([]);
    expect(eq.map((e) => e.slot).sort()).toEqual(['arma', 'braco', 'cabeca', 'canela', 'dorso', 'mao', 'ombro', 'pe', 'perna']);
    const d = F.derivadosDoEquipamento({ equipamento: eq, catalogoBySlug: cats, atributos: { agilidade: 2 } });
    // 16 das peças + 3 do conjunto médio completo; defesa: 3 das peças + 1 do conjunto + 2 da Agilidade.
    expect(d.absorcao).toBe(16 + 3);
    expect(d.defesa).toBe(3 + 1 + 2);
    expect(d.armadura).toBe('M');
  });
  it('lugar ocupado: a peça repetida vai para a mochila', () => {
    const F = window.CriaturaFormulas;
    const eq = F.vestirKit([{ slot: 'cabeca', slug: 'outro_elmo' }], kit, cats);
    expect(eq.find((e) => e.slug === 'elmo_aberto_mercenario').slot).toBe('mochila');
  });
});

describe('bônus de conjunto só com o conjunto inteiro', () => {
  it('faltando uma peça, sem bônus', () => {
    const F = window.CriaturaFormulas;
    const A = (slug, slot_equip, absorcao) => ({ slug, grupo: 'Armaduras', slot_equip, conjunto: 'x', tipo_armadura: 'M', absorcao, defesa: 0 });
    const cats = { a: A('a', 'cabeca', 1), b: A('b', 'dorso', 1) };
    expect(F.derivadosDoEquipamento({ equipamento: [{ slug: 'a', slot: 'cabeca' }], catalogoBySlug: cats }).absorcao).toBe(1);
    expect(F.derivadosDoEquipamento({ equipamento: [{ slug: 'a', slot: 'cabeca' }, { slug: 'b', slot: 'dorso' }], catalogoBySlug: cats }).absorcao).toBe(2 + 3);
  });
});
