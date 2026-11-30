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

// 30/11/2026: o terreno em polígonos — a casa bloqueada é a do centro dentro da forma.
describe('o terreno em polígonos', () => {
  it('a forma bloqueia as casas de dentro e o desenho é um caminho fechado', () => {
    const T = window.MotorTabuleiro;
    const tri = { tipo: 'rocha', liso: false, pts: [[10, 10], [16, 10], [13, 16]] };
    const cels = T.celulasDoObstaculo(tri);
    expect(cels).toContain('13,11');
    expect(cels).not.toContain('10,15');
    expect(T.caminhoDoObstaculo(tri)).toMatch(/^M10 10 L16 10 L13 16Z$/);
    expect(T.caminhoDoObstaculo({ ...tri, liso: true })).toMatch(/^M.* C.*Z$/);
    expect(W.tocaObstaculo({ x: 12, y: 10 }, [tri])).toBe(true);
    expect(W.tocaObstaculo({ x: 20, y: 10 }, [tri])).toBe(false);
  });
  it('o grande do sorteio é uma formação de pelo menos 12×8 casas aproximadas', () => {
    let s = 3; const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const obs = W.gerarObstaculos([], { aleatorio: rnd });
    const g = obs.find((o) => o.grande);
    expect(g.tipo).toBe('formacao');
    expect(window.MotorTabuleiro.celulasDoObstaculo(g).length).toBeGreaterThan(50);
  });
});
