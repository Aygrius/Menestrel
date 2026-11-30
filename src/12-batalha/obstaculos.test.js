/* obstaculos.test.js — 29/11/2026
   "Adicione aleatoriamente obstáculos no campo de batalha, servindo de
   barreiras naturais contra ataques, sendo necessário que o combatente use
   como cobertura." */
import { describe, it, expect, afterEach } from 'vitest';
import './batalha.jsx';
import './tabuleiro.jsx';

const W = window;
const p = (inst, x, y) => ({ inst_id: inst, tipo: 'pj', ref_id: inst, status: 'ativo', pos: { x, y } });
afterEach(() => W.definirObstaculos([]));

describe('o sorteio', () => {
  it('não põe obstáculo em cima de ninguém, nem colado em outro', () => {
    let s = 7;
    const aleatorio = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const tokens = [p('a', 10, 10), p('b', 30, 20)];
    const obs = W.gerarObstaculos(tokens, { quantos: 12, aleatorio });
    expect(obs.length).toBeGreaterThan(5);
    obs.forEach((o) => {
      expect(W.tocaObstaculo({ x: 10, y: 10 }, [o])).toBe(false);
      expect(W.tocaObstaculo({ x: 30, y: 20 }, [o])).toBe(false);
    });
  });
});

describe('a cobertura', () => {
  const rocha = { x: 14, y: 10, w: 2, h: 2, tipo: 'rocha' };
  it('o obstáculo ocupa: ninguém pisa nele', () => {
    W.definirObstaculos([rocha]);
    expect(W.celulaOcupada({ x: 14, y: 10 }, [], null)).toBe(true);
    expect(W.celulaOcupada({ x: 20, y: 10 }, [], null)).toBe(false);
  });
  it('a reta que passa pela rocha protege o alvo do ataque, não do apoio', () => {
    W.definirObstaculos([rocha]);
    const a = p('a', 10, 10), b = p('b', 18, 10), c = p('c', 10, 18);
    expect(W.atrasDeCobertura(a, b)).toBe(true);
    expect(W.alvoNoAlcance(a, b, 20)).toBe(false);
    expect(W.alvoNoAlcance(a, b, 20, { ignoraCobertura: true })).toBe(true);
    expect(W.atrasDeCobertura(a, c)).toBe(false);
    expect(W.alvoNoAlcance(a, c, 20)).toBe(true);
  });
  it('sem obstáculo, o campo é aberto como sempre', () => {
    expect(W.alvoNoAlcance(p('a', 10, 10), p('b', 18, 10), 20)).toBe(true);
  });
});

// 30/11/2026: "Crie pelo menos 1 grande obstáculo sempre."
describe('sempre um grande', () => {
  it('cada sorteio traz ao menos um obstáculo grande, longe de quem está no campo', () => {
    for (let semente = 1; semente <= 20; semente++) {
      let s = semente;
      const aleatorio = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
      const obs = W.gerarObstaculos([p('a', 10, 10), p('b', 50, 30)], { aleatorio });
      const grande = obs.filter((o) => o.grande);
      expect(grande.length, 'semente ' + semente).toBeGreaterThanOrEqual(1);
      expect(W.tocaObstaculo({ x: 10, y: 10 }, grande)).toBe(false);
    }
  });
});

// 30/11/2026: "formas menos geométricas e variadas. Como se fossem terrenos."
describe('a forma de terreno', () => {
  it('é uma curva fechada, a mesma para o mesmo obstáculo e diferente entre obstáculos', () => {
    const F = window.MotorTabuleiro.formaDoObstaculo;
    const a = { x: 10, y: 5, w: 3, h: 3, tipo: 'arvore' };
    expect(F(a)).toMatch(/^M[\d. ]+ C.*Z$/);
    expect(F(a)).toBe(F({ ...a }));
    expect(F(a)).not.toBe(F({ ...a, x: 11 }));
  });
});
