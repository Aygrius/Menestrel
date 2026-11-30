/* 29/11/2026 — "A magia 'Meteoros' causa dano a cada fragmento, porque o dano
   não está sendo multiplicado? A magia bola de fogo causa dano extra na EF." */
import { describe, it, expect } from 'vitest';
import './magias-efeito.jsx';

const BOLA = { key: 'bola_de_fogo', nivel_1: 'Causa 12 de dano elemental de fogo.',
  nivel_3: 'Causa 18 de dano elemental de fogo no impacto, e mais 1 de dano na energia física.' };
const METEOROS = { key: 'meteoros', descricao: 'Com esta magia, você arremessa cinco fragmentos de rocha líquida.',
  nivel_1: 'Cada fragmento causa 12 de dano elemental da terra.' };

describe('o texto do nível', () => {
  it('Bola de Fogo: o extra na EF não sobrescreve o dano do impacto', () => {
    expect(window.efeitosNoNivel(BOLA, 3)).toEqual({ dano: 18, dano_ef_extra: 1 });
    expect(window.efeitosNoNivel(BOLA, 1)).toEqual({ dano: 12 });
  });
  it('Meteoros: o dano é de um fragmento, e a descrição diz quantos', () => {
    expect(window.efeitosNoNivel(METEOROS, 1)).toEqual({ dano: 12, fragmentos: 5 });
    expect(window.fragmentosDaMagia({ descricao: 'lança 3 fragmentos' })).toBe(3);
    expect(window.fragmentosDaMagia({ descricao: 'sem número' })).toBe(1);
  });
});

describe('os fragmentos repartidos entre os alvos', () => {
  it('um alvo leva os cinco; dois levam 3 e 2; cinco levam um cada', async () => {
    await import('../12-batalha/batalha.jsx');
    const F = window.MotorBatalha.fragmentosPorAlvo;
    const m = { fragmentos: 5 };
    expect(F(m, 1)).toEqual([5]);
    expect(F(m, 2)).toEqual([3, 2]);
    expect(F(m, 5)).toEqual([1, 1, 1, 1, 1]);
    expect(F({}, 3)).toEqual([1, 1, 1]);
  });
});

// 29/11/2026: "O evocador escolhe se os dardos atingem 1 único alvo, ou 3 alvos."
describe('os dardos se repartem como os fragmentos', () => {
  const GELO = { key: 'dardos_de_gelo', descricao: 'Você cria três dardos de gelo no ar que podem ser arremessados em até três alvos escolhidos.',
    nivel_1: 'Cada dardo causa 4 de dano elemental água.' };
  const RAIO = { key: 'raio_eletrico', descricao: 'pode lançá-la contra até dois alvos a sua escolha.',
    nivel_1: 'Cada raio causa 12 de dano elemental de ar.' };
  it('três dardos; o raio sem número fica 1 por alvo', () => {
    expect(window.efeitosNoNivel(GELO, 1)).toEqual({ dano: 4, fragmentos: 3 });
    expect(window.efeitosNoNivel(RAIO, 1)).toEqual({ dano: 12, fragmentos: 1 });
  });
  it('um alvo leva os três; três alvos, um cada', async () => {
    await import('../12-batalha/batalha.jsx');
    const F = window.MotorBatalha.fragmentosPorAlvo;
    expect(F({ fragmentos: 3 }, 1)).toEqual([3]);
    expect(F({ fragmentos: 3 }, 2)).toEqual([2, 1]);
    expect(F({ fragmentos: 3 }, 3)).toEqual([1, 1, 1]);
  });
});
