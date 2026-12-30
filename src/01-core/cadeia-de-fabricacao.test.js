// O nível do item na cadeia e a ferramenta que não se gasta (30/12/2026).
import { describe, it, expect, beforeAll } from 'vitest';

beforeAll(async () => { await import('./fabricacao.jsx'); });

const R = [
  { resultado_slug: 'lenha', materiais: [{ slug: 'madeira', qtd: 10 }, { slugs: ['machado', 'espada'], qtd: 1, ferramenta: true, sem_desgaste: true, nome: 'Arma de corte' }] },
  { resultado_slug: 'flecha', materiais: [{ slug: 'lenha', qtd: 1 }, { slugs: ['pena', 'pena_mistica'], qtd: 2, nome: 'Penas' }, { slug: 'ferro', qtd: 1 }] },
  { resultado_slug: 'ferro', materiais: [{ slug: 'minerio', qtd: 10 }, { slug: 'forja', qtd: 1, ferramenta: true }] },
];

describe('a cadeia de fabricação', () => {
  it('madeira é primário, lenha secundário, flecha terciário', () => {
    expect(window.nivelNaCadeia('madeira', R)).toBe(1);
    expect(window.nivelNaCadeia('lenha', R)).toBe(2);
    expect(window.nivelNaCadeia('flecha', R)).toBe(3);
    expect(window.nomeDoNivel(1)).toBe('Primário');
    expect(window.nomeDoNivel(3)).toBe('Terciário');
  });

  it('a ferramenta não sobe o nível', () => {
    expect(window.nivelNaCadeia('ferro', R)).toBe(2);
  });

  it('a arma de corte serve empunhada e não perde uso', () => {
    const itens = [
      { instanceId: 'a', slug: 'madeira', quantidade: 10 },
      { instanceId: 'b', slug: 'machado', quantidade: 1, equipado: true },
    ];
    expect(window.conferirMateriais(R[0], itens).ok).toBe(true);
    const depois = window.consumirMateriais(itens, R[0]);
    const machado = depois.find((i) => i.slug === 'machado');
    expect(machado).toEqual(itens[1]);
    expect(depois.find((i) => i.slug === 'madeira')).toBeUndefined();
  });

  it('sem a arma, não fabrica', () => {
    expect(window.conferirMateriais(R[0], [{ instanceId: 'a', slug: 'madeira', quantidade: 10 }]).ok).toBe(false);
  });
});

describe('o nível guardado para as janelas', () => {
  it('só tem nível o item que está na cadeia', () => {
    window.guardarCadeia(R);
    expect(window.nivelGuardado('madeira')).toBe(1);
    expect(window.nivelGuardado('pena_mistica')).toBe(1);
    expect(window.nivelGuardado('flecha')).toBe(3);
    expect(window.nivelGuardado('machado')).toBeNull();
    expect(window.nivelGuardado('quadro')).toBeNull();
  });
});
