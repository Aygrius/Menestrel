import { describe, it, expect, beforeAll } from 'vitest';

// 01/01/2027 — a batalha aberta em 04/12 guardava /criaturas/enviado.webp, pintura que saiu em 31/12.
beforeAll(async () => {
  await import('../01-core/arte-criatura.jsx');
  await import('./batalha.jsx');
});

describe('o retrato da criatura é a pintura de hoje', () => {
  it('o caminho guardado que saiu do ar dá lugar à pintura atual da espécie', () => {
    const p = { tipo: 'criatura', ref_id: 13, nome: 'Camael', especie: 'Enviado IV', raca: 'Celestial', subtipo: 'Enviado', foto_url: '/criaturas/enviado.webp' };
    expect(window.fotoDoCombatente(p, null)).toBe('/criaturas/enviado_4.webp');
  });
  it('a pintura do bestiário de hoje vence a guardada; sem nenhuma atual, fica a guardada', () => {
    const p = { tipo: 'criatura', ref_id: 7, nome: 'Coisa sem pintura', foto_url: '/criaturas/velha.webp' };
    expect(window.fotoDoCombatente(p, { 'criatura:7': { foto_url: '/criaturas/nova.webp' } })).toBe('/criaturas/nova.webp');
    expect(window.fotoDoCombatente(p, null)).toBe('/criaturas/velha.webp');
  });
  it('foto própria (fora de /criaturas/) e retrato de personagem não mudam', () => {
    expect(window.fotoDoCombatente({ tipo: 'criatura', ref_id: 1, especie: 'Enviado IV', foto_url: 'https://x/y.png' }, null)).toBe('https://x/y.png');
    expect(window.fotoDoCombatente({ tipo: 'pj', ref_id: 2, foto_url: '/a.png' }, { 'pj:2': { foto_url: '/b.png' } })).toBe('/a.png');
  });
});
