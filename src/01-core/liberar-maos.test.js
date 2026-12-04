/* liberarMaosPara (03/12/2026) — "Se um personagem está equipado com um
   escudo e uma adaga, ao clicar em um arco e mandar equipar, o arco vai ser
   equipado e as outras armas vão ficar em seu inventário dentro dos
   recipientes." A arma que sai da mão fica solta; o banco a guarda. */
import { describe, it, expect } from 'vitest';
import './inventario-helpers.jsx';

const CAT = {
  adaga:   { slug: 'adaga', categoria_equip: 'arma', maos_outras: 1 },
  escudo:  { slug: 'escudo', categoria_equip: 'arma', maos_outras: 1 },
  espada:  { slug: 'espada', categoria_equip: 'arma', maos_outras: 1 },
  arco:    { slug: 'arco', categoria_equip: 'arma', maos_outras: 2 },
  rede:    { slug: 'rede', categoria_equip: 'arma', maos_outras: null },
};
const na = (id, slug, slot) => ({ instanceId: id, slug, quantidade: 1, equipado: true, slot, containerId: null });
const solto = (id, slug) => ({ instanceId: id, slug, quantidade: 1, equipado: false, slot: null, containerId: 'mochila' });
const L = (itens, slug) => window.liberarMaosPara(itens, CAT[slug], CAT, 'Humano');

describe('liberarMaosPara', () => {
  it('adaga e escudo nas mãos: o arco tira os dois e entra na direita', () => {
    const r = L([na('a', 'adaga', 'mao_d'), na('e', 'escudo', 'mao_e'), solto('x', 'arco')], 'arco');
    expect(r.slot).toBe('mao_d');
    expect(r.soltas.sort()).toEqual(['a', 'e']);
    for (const id of ['a', 'e']) {
      expect(r.itens.find((i) => i.instanceId === id)).toMatchObject({ equipado: false, slot: null, containerId: null });
    }
  });
  it('mãos cheias e arma de uma mão: sai só a da direita', () => {
    const r = L([na('a', 'adaga', 'mao_d'), na('e', 'escudo', 'mao_e')], 'espada');
    expect(r.slot).toBe('mao_d');
    expect(r.soltas).toEqual(['a']);
    expect(r.itens.find((i) => i.instanceId === 'e').equipado).toBe(true);
  });
  it('com o arco empunhado, a espada tira o arco', () => {
    const r = L([na('k', 'arco', 'mao_d')], 'espada');
    expect(r).toMatchObject({ slot: 'mao_d', soltas: ['k'] });
  });
  it('mão livre: nada sai', () => {
    const itens = [na('e', 'escudo', 'mao_e')];
    expect(L(itens, 'adaga')).toEqual({ slot: 'mao_d', itens, soltas: [] });
    expect(L([na('a', 'adaga', 'mao_d')], 'escudo').slot).toBe('mao_e');
  });
  it('arma que a raça não usa: null', () => {
    expect(L([], 'rede')).toBeNull();
  });
});
