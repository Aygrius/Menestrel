/* obstaculos.test.js — 02/01/2027
   "Vamos manter os obstáculos, mas eles serão predeterminado de acordo com o
   mapa desenhado e fixos por mapa." */
import { describe, it, expect, afterEach } from 'vitest';
import './batalha.jsx';
import './tabuleiro.jsx';

const W = window;
const T = W.MotorTabuleiro;
const p = (inst, x, y) => ({ inst_id: inst, tipo: 'pj', ref_id: inst, status: 'ativo', pos: { x, y } });
const rocha = { pts: [[14, 10], [16, 10], [16, 12], [14, 12]] };
afterEach(() => { W.definirObstaculos([]); delete T.OBSTACULOS_DO_MAPA.teste; });

describe('os obstáculos do mapa', () => {
  it('são os do mapa escolhido, sempre os mesmos; sem mapa, campo aberto', () => {
    T.OBSTACULOS_DO_MAPA.teste = [rocha];
    expect(W.obstaculosDoMapa('teste')).toBe(W.obstaculosDoMapa('teste'));
    expect(W.obstaculosDoMapa('teste')).toEqual([rocha]);
    ['', null, undefined, 'nao_existe', 'toString'].forEach((m) => expect(W.obstaculosDoMapa(m)).toEqual([]));
  });
  it('nada sorteia', () => expect(W.gerarObstaculos).toBeUndefined());
  it('todo obstáculo cadastrado cabe no campo e bloqueia alguma casa', () => {
    Object.entries(T.OBSTACULOS_DO_MAPA).forEach(([mapa, lista]) => lista.forEach((o, i) => {
      o.pts.forEach(([x, y]) => expect(x >= 0 && x <= T.TAB_COLS && y >= 0 && y <= T.TAB_ROWS, mapa + ' ' + i).toBe(true));
      expect(T.celulasDoObstaculo(o).length, mapa + ' ' + i).toBeGreaterThan(0);
    }));
  });
});

describe('a cobertura', () => {
  it('o obstáculo ocupa: ninguém pisa nele', () => {
    W.definirObstaculos([rocha]);
    expect(W.celulaOcupada({ x: 14, y: 10 }, [], null)).toBe(true);
    expect(W.celulaOcupada({ x: 20, y: 10 }, [], null)).toBe(false);
  });
  it('a reta que passa pela rocha protege o alvo do ataque, não do apoio', () => {
    W.definirObstaculos([rocha]);
    const a = p('a', 10, 10), b = p('b', 18, 10), c = p('c', 10, 18);
    expect(W.alvoNoAlcance(a, b, 20)).toBe(false);
    expect(W.alvoNoAlcance(a, b, 20, { ignoraCobertura: true })).toBe(true);
    expect(W.alvoNoAlcance(a, c, 20)).toBe(true);
  });
  it('sem obstáculo, o campo é aberto', () => {
    expect(W.alvoNoAlcance(p('a', 10, 10), p('b', 18, 10), 20)).toBe(true);
  });
});
