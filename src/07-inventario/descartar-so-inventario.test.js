/* 09/12/2026, usuário: "Na página 'Ficha', ao clicar sob um item, não mostre o
   botão 'descartar', isso será possível apenas no inventário." */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
describe('Descartar só no Inventário', () => {
  it('a janela do item em contexto "ficha" não tem a ação descartar', () => {
    const f = readFileSync(resolve(__dirname, 'inventario.jsx'), 'utf8');
    expect(f).toMatch(/contexto !== 'ficha' && \{\r?\n\s*chave: 'descartar'/);
  });
});
