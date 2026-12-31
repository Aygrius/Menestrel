/* O FRASCO MOSTRA O QUE TEM DENTRO (29/12/2026). Usuário: "teremos 3 imagens
   (cheio, metade, vazio), e o líquido nas cores azul (agua), dourado (cerveja),
   vermelho (sangue), bordô (vinho)". */
import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

beforeAll(async () => {
  await import('../01-core/inventario-helpers.jsx');
  await import('../01-core/bases-item.jsx');
  await import('./ficha.jsx');
});

const frasco = { slug: 'frasco', nome: 'Frasco', base: 'frasco', tipo: 'L', armazena: 0.5 };

/* 31/12/2026, usuário: "Crie os itens de frasco já com o líquido dentro". */
describe('o frasco vendido cheio', () => {
  it('mostra o vidro cheio na cor do líquido', () => {
    const arte = (slug) => window.arteDoItem({ slug, nome: 'Frasco', base: 'frasco', tipo: 'L', armazena: 0.5, grupo: 'Recipientes' });
    expect(arte('frasco_cheio_agua')).toBe('/itens/frasco_azul_cheio.webp');
    expect(arte('frasco_cheio_agua_suja')).toBe('/itens/frasco_azul_cheio.webp');
    expect(arte('frasco_cheio_cerveja')).toBe('/itens/frasco_dourado_cheio.webp');
    expect(arte('frasco_cheio_oleo_celestial')).toBe('/itens/frasco_dourado_cheio.webp');
    expect(arte('frasco_cheio_sangue_draconico')).toBe('/itens/frasco_vermelho_cheio.webp');
    expect(arte('frasco_cheio_vinho_elfico')).toBe('/itens/frasco_bordo_cheio.webp');
    expect(arte('frasco_cheio_suco')).toBe('/itens/frasco_bordo_cheio.webp');
  });
  it('o frasco vazio segue com a pintura de sempre', () => {
    expect(window.arteDoItem(frasco)).toBe('/itens/frasco.webp');
  });
});
const cat = {
  frasco,
  agua: { nome: 'Água', base: 'agua', ocupa: 0.1 },
  agua_suja: { nome: 'Água Suja', base: 'agua_suja', ocupa: 0.1 },
  cerveja: { nome: 'Cerveja', base: 'cerveja', ocupa: 0.1 },
  oleo: { nome: 'Óleo Animal', ocupa: 0.1 },
  licor: { nome: 'Licor Élfico', base: 'hidromel', ocupa: 0.1 },
  sangue_draconico: { nome: 'Sangue Titânico', ocupa: 0.1 },
  vinho: { nome: 'Vinho', base: 'hidromel', ocupa: 0.1 },
  suco: { nome: 'Suco', base: 'hidromel', ocupa: 0.1 },
};
const com = (slug, quantidade) => window.arteDoFrasco(
  { instanceId: 'f1', slug: 'frasco' }, frasco,
  [{ instanceId: 'f1', slug: 'frasco' }, { instanceId: 'l1', slug, quantidade, containerId: 'f1' }], cat);

/* EM ESPERA (29/12/2026): as oito pinturas ainda não existem (limite diário de
   imagens). Quando chegarem e entrarem em ARTE_ITEM_SLUG, trocar describe.skip
   por describe. */
describe('a pintura do frasco segue o líquido e o nível', () => {
  it('vazio fica com a pintura de sempre', () => {
    expect(window.arteDoFrasco({ instanceId: 'f1', slug: 'frasco' }, frasco, [{ instanceId: 'f1', slug: 'frasco' }], cat)).toBe(null);
  });
  it('as quatro cores e a mais próxima para os outros líquidos', () => {
    expect(com('agua', 5)).toBe('/itens/frasco_azul_cheio.webp');
    expect(com('agua_suja', 5)).toBe('/itens/frasco_azul_cheio.webp');
    expect(com('cerveja', 5)).toBe('/itens/frasco_dourado_cheio.webp');
    expect(com('oleo', 5)).toBe('/itens/frasco_dourado_cheio.webp');
    expect(com('licor', 5)).toBe('/itens/frasco_dourado_cheio.webp');
    expect(com('sangue_draconico', 5)).toBe('/itens/frasco_vermelho_cheio.webp');
    expect(com('vinho', 5)).toBe('/itens/frasco_bordo_cheio.webp');
    expect(com('suco', 5)).toBe('/itens/frasco_bordo_cheio.webp');
  });
  it('cheio é de três quartos para cima; abaixo disso, metade', () => {
    expect(com('agua', 4)).toBe('/itens/frasco_azul_cheio.webp');
    expect(com('agua', 3)).toBe('/itens/frasco_azul_meio.webp');
    expect(com('agua', 1)).toBe('/itens/frasco_azul_meio.webp');
  });
  it('o frasco alquímico (consumível, sem volume) não muda', () => {
    expect(window.arteDoFrasco({ instanceId: 'x' }, { nome: 'Frasco Cáustico', base: 'frasco', tipo: 'L' }, [], cat)).toBe(null);
  });
  it('cada pintura apontada existe em public/itens', () => {
    for (const cor of ['azul', 'dourado', 'vermelho', 'bordo']) for (const n of ['meio', 'cheio']) {
      expect(fs.existsSync(path.resolve('public/itens/frasco_' + cor + '_' + n + '.webp')), cor + ' ' + n).toBe(true);
    }
  });
});
