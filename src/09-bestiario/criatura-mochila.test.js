/* ============================================================
   criatura-mochila.test.js — Ataque, peças vestidas e mochila
   ============================================================
   Pedido do usuário (25/09/2026): "Adicione um novo campo abaixo de
   equipamento, que vai se chamar Ataque, para englobar as armas de ataque. E
   em Equipamento ficará apenas os demais itens que a criatura possui
   (inclusive itens comuns disponíveis no catálogo)."

   Tudo continua em criaturas.equipamento. Três partes:
     ataque   armas (slot 'arma' e as antigas 'mao_d'/'mao_e')
     vestido  armaduras e escudo, uma por parte do corpo
     mochila  qualquer item, com quantidade — { slug, slot: 'mochila', qtd }
   A mochila não entra em conta nenhuma (absorção, defesa, ataque).
   ============================================================ */
import { describe, it, expect, beforeAll } from 'vitest';
import './criatura-formulas.jsx';

let F;
beforeAll(() => { F = window.CriaturaFormulas; expect(F).toBeDefined(); });

const ESPADA = { slug: 'espada', nome: 'Espada', grupo: 'Armas', slot_equip: 'maos', dano: 28, dano_l: -4, dano_m: 0, dano_p: 4, ajuste_atributo: 'FOR' };
const ARCO = { slug: 'arco', nome: 'Arco', grupo: 'Armas', slot_equip: 'maos', dano: 18, dano_l: 0, dano_m: 0, dano_p: 0, ajuste_atributo: 'PER' };
const ESCUDO = { slug: 'escudo', nome: 'Escudo', grupo: 'Armaduras', slot_equip: 'maos', absorcao: 2, defesa: 1 };
const PEITORAL = { slug: 'peitoral', nome: 'Peitoral', grupo: 'Armaduras', slot_equip: 'peito', absorcao: 8, defesa: 3, tipo_armadura: 'P' };
const PEITORAL2 = { slug: 'peitoral2', nome: 'Peitoral Extra', grupo: 'Armaduras', slot_equip: 'peito', absorcao: 5, defesa: 2, tipo_armadura: 'M' };
const CORDA = { slug: 'corda', nome: 'Corda', grupo: 'Itens' };
const RACAO = { slug: 'racao', nome: 'Ração', grupo: 'Consumíveis' };
const MOCHILA = { slug: 'mochila', nome: 'Mochila', grupo: 'Recipientes', tipo: 'S', armazena: 20 };
const ODRE = { slug: 'odre', nome: 'Odre', grupo: 'Recipientes', tipo: 'L', armazena: 3, tipo_item: 'Consumíveis' };
const ALGIBEIRA = { slug: 'algibeira', nome: 'Algibeira', grupo: 'Vestimentas', tipo: 'S', armazena: 2, tipo_item: 'Moedas, Minerais' };
const AGUA = { slug: 'agua', nome: 'Água', grupo: 'Consumíveis', tipo: 'L', ocupa: 0.1 };
const VINHO = { slug: 'vinho', nome: 'Vinho', grupo: 'Consumíveis', tipo: 'L', ocupa: 0.1 };
const MOEDA = { slug: 'moeda_cobre', nome: 'Moeda de Cobre', grupo: 'Moedas', tipo: 'S', ocupa: 0.1 };
const CARNE = { slug: 'carne_animal', nome: 'Carne', grupo: 'Consumíveis', tipo: 'S', ocupa: 1 };
const CAT = { espada: ESPADA, arco: ARCO, escudo: ESCUDO, peitoral: PEITORAL, peitoral2: PEITORAL2, corda: CORDA, racao: RACAO,
  mochila: MOCHILA, odre: ODRE, algibeira: ALGIBEIRA, agua: AGUA, vinho: VINHO, moeda_cobre: MOEDA, carne_animal: CARNE };

describe('partesDoEquipamento', () => {
  it('separa ataque, vestido e mochila — inclusive arma antiga em mão', () => {
    const eq = [
      { slug: 'espada', slot: 'mao_d' }, { slug: 'arco', slot: 'arma' },
      { slug: 'escudo', slot: 'mao_e' }, { slug: 'peitoral', slot: 'peito' },
      { slug: 'corda', slot: 'mochila', qtd: 2 },
    ];
    const p = F.partesDoEquipamento(eq, CAT);
    expect(p.ataque.map((e) => e.slug)).toEqual(['espada', 'arco']);
    expect(p.vestido.map((e) => e.slug)).toEqual(['escudo', 'peitoral']);
    expect(p.mochila).toEqual([{ slug: 'corda', slot: 'mochila', qtd: 2 }]);
  });
});

describe('slotParaPeca por parte', () => {
  it('Ataque aceita só arma', () => {
    expect(F.slotParaPeca(ESPADA, [], CAT, 'ataque')).toEqual({ slot: 'arma' });
    expect(F.slotParaPeca(PEITORAL, [], CAT, 'ataque')).toEqual({ motivo: 'nao_e_arma' });
    expect(F.slotParaPeca(CORDA, [], CAT, 'ataque')).toEqual({ motivo: 'nao_e_arma' });
  });

  /* 29/11/2026: Armadura, Arma e Pertences. Armadura veste (e recusa o que
     não se veste, ou o lugar ocupado); Pertences guarda tudo na mochila. */
  it('Armadura veste a peça no lugar livre', () => {
    expect(F.slotParaPeca(PEITORAL, [], CAT, 'armadura')).toEqual({ slot: 'peito' });
    expect(F.slotParaPeca(ESCUDO, [], CAT, 'armadura')).toEqual({ slot: 'escudo' });
  });

  it('Armadura recusa o lugar ocupado e o que não se veste', () => {
    const eq = [{ slug: 'peitoral', slot: 'peito' }];
    expect(F.slotParaPeca(PEITORAL2, eq, CAT, 'armadura')).toEqual({ motivo: 'slot_ocupado' });
    expect(F.slotParaPeca(CORDA, [], CAT, 'armadura')).toEqual({ motivo: 'nao_e_armadura' });
    expect(F.slotParaPeca(ESPADA, [], CAT, 'armadura')).toEqual({ motivo: 'nao_e_armadura' });
  });

  /* 29/11/2026: "Anel, Amuleto, Roupas, não são armaduras. Armadura é tudo
     aquilo que tem defesa e absorção." */
  it('anel, amuleto e roupa não são armadura: vão em Pertences', () => {
    const ANEL = { slug: 'anel', nome: 'Anel', grupo: 'Joias', slot_equip: 'dedo' };
    const AMULETO = { slug: 'amuleto', nome: 'Amuleto', grupo: 'Joias', slot_equip: 'pescoco', defesa: 0, absorcao: 0 };
    const ROUPA = { slug: 'roupa', nome: 'Roupa', grupo: 'Vestimentas', slot_equip: 'dorso' };
    [ANEL, AMULETO, ROUPA].forEach((it) => {
      expect(F.ehPecaDeVestir(it), it.nome).toBe(false);
      expect(F.slotParaPeca(it, [], CAT, 'armadura'), it.nome).toEqual({ motivo: 'nao_e_armadura' });
    });
    expect(F.ehPecaDeVestir(PEITORAL)).toBe(true);
    expect(F.ehPecaDeVestir(ESCUDO)).toBe(true);
  });

  /* 09/12/2026: "Os itens das criaturas, em pertences, não devem ficar
     soltos." Sem recipiente que aceite, o item é recusado; com ele, tudo
     entra — até armadura e arma. */
  it('Pertences: sem recipiente, recusa; com recipiente, tudo vai para a mochila', () => {
    expect(F.slotParaPeca(CORDA, [], CAT, 'itens')).toEqual({ motivo: 'sem_recipiente' });
    const comMochila = [{ slug: 'mochila', slot: 'mochila', qtd: 1, recipiente: 'r1' }];
    expect(F.slotParaPeca(CORDA, comMochila, CAT, 'itens')).toEqual({ slot: 'mochila' });
    expect(F.slotParaPeca(ESPADA, comMochila, CAT, 'itens')).toEqual({ slot: 'mochila' });
    expect(F.slotParaPeca(PEITORAL, comMochila, CAT, 'itens')).toEqual({ slot: 'mochila' });
  });

  it('sem parte, a regra antiga segue igual', () => {
    expect(F.slotParaPeca(CORDA, [], CAT)).toEqual({ motivo: 'sem_slot' });
    expect(F.slotParaPeca(ESPADA, [], CAT)).toEqual({ slot: 'arma' });
  });
});

describe('pertences em recipientes (09/12/2026)', () => {
  it('o recipiente entra com identificador; o que vem depois entra nele', () => {
    let eq = F.guardarPertence([], MOCHILA, CAT);
    eq = F.guardarPertence(eq, RACAO, CAT);
    eq = F.guardarPertence(eq, RACAO, CAT);
    expect(eq).toEqual([
      { slug: 'mochila', slot: 'mochila', qtd: 1, recipiente: 'r1' },
      { slug: 'racao', slot: 'mochila', qtd: 2, dentro: 'r1' },
    ]);
  });
  it('líquido não vai para a mochila, e o odre guarda um líquido só', () => {
    let eq = F.guardarPertence([], MOCHILA, CAT);
    expect(F.slotParaPeca(AGUA, eq, CAT, 'itens')).toEqual({ motivo: 'sem_recipiente' });
    eq = F.guardarPertence(eq, ODRE, CAT);
    eq = F.guardarPertence(eq, AGUA, CAT);
    expect(eq[2]).toEqual({ slug: 'agua', slot: 'mochila', qtd: 1, dentro: 'r2' });
    expect(F.slotParaPeca(VINHO, eq, CAT, 'itens')).toEqual({ motivo: 'sem_recipiente' });
  });
  it('a algibeira só aceita moedas', () => {
    const eq = F.guardarPertence([], ALGIBEIRA, CAT);
    expect(F.slotParaPeca(RACAO, eq, CAT, 'itens')).toEqual({ motivo: 'sem_recipiente' });
    expect(F.guardarPertence(eq, MOEDA, CAT)[1]).toEqual({ slug: 'moeda_cobre', slot: 'mochila', qtd: 1, dentro: 'r1' });
  });
  it('parte do corpo fica solta, sem precisar de recipiente', () => {
    expect(F.ehParteDoCorpo('carne_animal')).toBe(true);
    expect(F.ehParteDoCorpo('fogo_vivo')).toBe(true);
    expect(F.ehParteDoCorpo('racao')).toBe(false);
    expect(F.guardarPertence([], CARNE, CAT)).toEqual([{ slug: 'carne_animal', slot: 'mochila', qtd: 1 }]);
  });
  it('tirar o recipiente leva junto o que está dentro', () => {
    let eq = F.guardarPertence([], MOCHILA, CAT);
    eq = F.guardarPertence(eq, RACAO, CAT);
    eq = F.guardarPertence(eq, CARNE, CAT);
    expect(F.tirarPertence(eq, 0)).toEqual([{ slug: 'carne_animal', slot: 'mochila', qtd: 1 }]);
  });
});

describe('guardarNaMochila', () => {
  it('soma na pilha que já existe', () => {
    const eq = [{ slug: 'corda', slot: 'mochila', qtd: 2 }];
    expect(F.guardarNaMochila(eq, 'corda', 3)).toEqual([{ slug: 'corda', slot: 'mochila', qtd: 5 }]);
  });
  it('cria a pilha quando não existe', () => {
    expect(F.guardarNaMochila([], 'racao', 1)).toEqual([{ slug: 'racao', slot: 'mochila', qtd: 1 }]);
  });
});

describe('a mochila não entra na conta', () => {
  it('absorção, defesa e ataque ignoram a mochila', () => {
    const base = { forca: 2, agilidade: 1, equipamento: [{ slug: 'peitoral', slot: 'peito' }] };
    const comMochila = { ...base, equipamento: [...base.equipamento,
      { slug: 'peitoral2', slot: 'mochila', qtd: 1 }, { slug: 'espada', slot: 'mochila', qtd: 1 }] };
    const a = F.derivadosDaCriatura(base, CAT);
    const b = F.derivadosDaCriatura(comMochila, CAT);
    expect(b.absorcao).toBe(a.absorcao);
    expect(b.defesa).toBe(a.defesa);
    expect(b.armadura).toBe('P');
    expect(b.ataque).toBeNull();
    expect(F.ataquesDaCriatura(comMochila, CAT)).toEqual(F.ataquesDaCriatura(base, CAT));
  });
});

describe('saque: o que sobra na criatura derrotada', () => {
  const eq = [
    { slug: 'espada', slot: 'arma' }, { slug: 'peitoral', slot: 'peito' },
    { slug: 'corda', slot: 'mochila', qtd: 3 }, { slug: 'espada', slot: 'mochila', qtd: 1 },
  ];
  it('junta por item: a espada empunhada e a de reserva são 2 Espadas', () => {
    expect(F.saqueDisponivel(eq, {})).toEqual([
      { slug: 'espada', qtd: 2 }, { slug: 'peitoral', qtd: 1 }, { slug: 'corda', qtd: 3 },
    ]);
  });
  it('desconta o que já foi saqueado, e some o que acabou', () => {
    expect(F.saqueDisponivel(eq, { espada: 2, corda: 1 })).toEqual([
      { slug: 'peitoral', qtd: 1 }, { slug: 'corda', qtd: 2 },
    ]);
  });
});
