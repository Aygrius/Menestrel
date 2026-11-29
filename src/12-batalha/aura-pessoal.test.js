/* aura-pessoal.test.js — 29/11/2026
   "a magia Aura Divina repele inimigos a partir do personagem" (usuário).
   A aura que mira inimigos sai do conjurador: mora no card DELE (escopo
   'pessoal'), não no do aliado. As demais magias contra inimigo continuam
   fora dos escopos de apoio. */
import { describe, it, expect, beforeAll } from 'vitest';
import '../01-core/helpers.jsx';
import '../01-core/game-data.jsx';
import './batalha.jsx';
import './tabuleiro.jsx';

let M;
beforeAll(() => { M = window.MotorBatalha; });

describe('apoioNoEscopo e a aura hostil', () => {
  const aura = { alvo: 'inimigo', area: 'aura' };
  const medo = { alvo: 'inimigo', area: null };
  it('a aura contra inimigos aparece no próprio card', () => {
    expect(M.apoioNoEscopo(aura, 'pessoal')).toBe(true);
  });
  it('mas não no card do aliado', () => {
    expect(M.apoioNoEscopo(aura, 'aliado')).toBe(false);
  });
  it('a magia de alvo inimigo sem aura segue fora dos dois', () => {
    expect(M.apoioNoEscopo(medo, 'pessoal')).toBe(false);
    expect(M.apoioNoEscopo(medo, 'aliado')).toBe(false);
  });
});
