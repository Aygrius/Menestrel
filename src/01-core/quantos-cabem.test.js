/* quantosCabemNosRecipientes (04/12/2026) — "Se eu tenho 3 frascos, e a soma
   de espaço vazio deles dá 0,9 peso. E eu adicionar 10 águas, as 9 águas vão
   ser adicionadas e 1 não será." */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import './inventario-helpers.jsx';

const CAT = {
  frasco: { slug: 'frasco', tipo: 'L', armazena: 0.5, porte: 'pequeno', tipo_item: 'Consumíveis' },
  mochila: { slug: 'mochila', tipo: 'S', armazena: 20, porte: 'grande' },
  agua: { slug: 'agua', grupo: 'Consumíveis', tipo: 'L', ocupa: 0.1 },
  oleo: { slug: 'oleo', grupo: 'Consumíveis', tipo: 'L', ocupa: 0.1 },
  pena: { slug: 'pena', grupo: 'Itens', tipo: 'S', ocupa: 0 },
};
const i_ = (instanceId, slug, extra) => ({ instanceId, slug, quantidade: 1, containerId: null, ...extra });
const Q = (itens, slug) => window.quantosCabemNosRecipientes(itens, slug, CAT);

describe('quantosCabemNosRecipientes', () => {
  const tresFrascos = [
    i_('f1', 'frasco'), i_('f2', 'frasco'), i_('f3', 'frasco'),
    i_('a1', 'agua', { quantidade: 2, containerId: 'f1' }),
    i_('a2', 'agua', { quantidade: 2, containerId: 'f2' }),
    i_('a3', 'agua', { quantidade: 2, containerId: 'f3' }),
  ];
  it('três frascos com 0,3 livres cada: cabem 9 águas', () => {
    expect(Q(tresFrascos, 'agua')).toBe(9);
  });
  it('o frasco com óleo não recebe água', () => {
    expect(Q([i_('f1', 'frasco'), i_('f2', 'frasco'), i_('o', 'oleo', { containerId: 'f2' })], 'agua')).toBe(5);
  });
  it('líquido não vai para a mochila (sólidos)', () => {
    expect(Q([i_('m', 'mochila')], 'agua')).toBe(0);
  });
  it('sem recipiente nenhum: 0; item sem peso: sem limite', () => {
    expect(Q([], 'agua')).toBe(0);
    expect(Q([i_('m', 'mochila')], 'pena')).toBe(Infinity);
  });
});

describe('darItem entrega só o que cabe (fonte)', () => {
  const fonte = fs.readFileSync(path.resolve(__dirname, '../07-inventario/inventario.jsx'), 'utf8');
  const c = fonte.slice(fonte.indexOf('const darItem = (slug, qtd, extra) => {'), fonte.indexOf('const darItem = (slug, qtd, extra) => {') + 3600);
  it('confere quantos cabem e avisa a sobra', () => {
    expect(c).toMatch(/quantosCabemNosRecipientes/);
    expect(c).toMatch(/if \(cabem > 0 && cabem < pedido\) n = cabem;/);
    expect(c).toMatch(/não couberam/);
  });
});
