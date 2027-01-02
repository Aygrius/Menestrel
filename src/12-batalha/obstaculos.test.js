/* obstaculos.test.js — 02/01/2027
   Os obstáculos sorteados e a cobertura (29/11/2026) saíram: "Pode remover."
   O campo é aberto, e batalha antiga com obstáculo gravado não trava ninguém. */
import { describe, it, expect } from 'vitest';
import './batalha.jsx';
import './tabuleiro.jsx';

const W = window;
const p = (inst, x, y) => ({ inst_id: inst, tipo: 'pj', ref_id: inst, status: 'ativo', pos: { x, y } });

describe('o campo sem obstáculos', () => {
  it('nada sorteia nem registra obstáculo', () => {
    ['gerarObstaculos', 'definirObstaculos', 'tocaObstaculo', 'atrasDeCobertura'].forEach((n) => {
      expect(W[n], n).toBeUndefined();
      expect(W.MotorTabuleiro[n], n).toBeUndefined();
    });
  });
  it('casa vazia é livre, e o alcance depende só da distância', () => {
    expect(W.celulaOcupada({ x: 14, y: 10 }, [], null)).toBe(false);
    expect(W.alvoNoAlcance(p('a', 10, 10), p('b', 18, 10), 20)).toBe(true);
    expect(W.alvoNoAlcance(p('a', 10, 10), p('b', 40, 10), 20)).toBe(false);
  });
});
