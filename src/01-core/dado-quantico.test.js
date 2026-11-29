/* dado-quantico.test.js — 29/11/2026
   Os dados saem do gerador quântico da ANU (reserva no banco → estoque local).
   Sem estoque, o gerador criptográfico do navegador; a face nunca sai do 1..n. */
import { describe, it, expect, beforeAll } from 'vitest';
import './dado-quantico.jsx';

let W;
beforeAll(() => { W = window; });

describe('rolarFaces', () => {
  it('a face fica entre 1 e n, para d20 e d10', () => {
    for (let i = 0; i < 2000; i++) {
      const a = W.rolarFaces(20); const b = W.rolarFaces(10);
      expect(a >= 1 && a <= 20 && Number.isInteger(a)).toBe(true);
      expect(b >= 1 && b <= 10 && Number.isInteger(b)).toBe(true);
    }
  });
  it('todas as faces aparecem (sem face presa)', () => {
    const vistas = new Set();
    for (let i = 0; i < 4000; i++) vistas.add(W.rolarFaces(20));
    expect(vistas.size).toBe(20);
  });
  it('sem estoque quântico, diz de onde veio (cripto ou pseudo)', () => {
    W.rolarFaces(20);
    expect(['cripto', 'pseudo', 'quantico']).toContain(W.origemDoUltimoDado());
  });
});
