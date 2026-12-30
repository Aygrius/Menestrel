// O Diagrama de Confecção: o grafo da cadeia e o lugar da página no menu (30/12/2026).
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';

beforeAll(async () => {
  globalThis.React = (await import('react')).default;
  await import('../01-core/fabricacao.jsx');
  await import('./diagrama-confeccao.jsx');
});

const R = [
  { resultado_slug: 'lenha', materiais: [{ slug: 'madeira', qtd: 10 }, { slug: 'equipamento_de_lenhador', qtd: 1, ferramenta: true }] },
  { resultado_slug: 'flecha', materiais: [{ slug: 'lenha', qtd: 1 }, { slugs: ['pena', 'pena_mistica'], qtd: 2, nome: 'Penas' }, { slug: 'ferro', qtd: 1 }] },
  { resultado_slug: 'flecha_envenenada', materiais: [{ slug: 'flecha', qtd: 1 }, { slug: 'veneno', qtd: 1 }] },
  { resultado_slug: 'pao', materiais: [{ slug: 'farinha', qtd: 2 }] },
];

describe('o grafo do Diagrama de Confecção', () => {
  it('a ferramenta não vira aresta; o material à escolha vira uma por alternativa', () => {
    const g = window.grafoDaCadeia(R);
    expect(g.arestas.some((a) => a.de === 'equipamento_de_lenhador')).toBe(false);
    expect(g.arestas.filter((a) => a.para === 'flecha' && a.alt).map((a) => a.de)).toEqual(['pena', 'pena_mistica']);
    expect(g.arestas.find((a) => a.de === 'madeira').qtd).toBe(10);
  });

  it('a cadeia do item vai até o primário e até o último produto, e não pega o vizinho', () => {
    const g = window.grafoDaCadeia(R);
    const c = window.cadeiaDoItem(g, 'flecha');
    expect([...c].sort()).toEqual(['ferro', 'flecha', 'flecha_envenenada', 'lenha', 'madeira', 'pena', 'pena_mistica']);
    expect(c.has('veneno')).toBe(false);   // entra na envenenada, não na flecha
    expect(c.has('pao')).toBe(false);
  });

  it('os livros têm grupo próprio', () => {
    expect(window.grupoNoDiagrama({ grupo: 'Itens', base: 'livro-magias' }, false)).toBe('Livros');
    expect(window.grupoNoDiagrama({ grupo: 'Armas', base: 'espada' }, false)).toBe('Armas');
  });
});

describe('o lugar da página', () => {
  const shell = readFileSync('src/10-shell/shell.jsx', 'utf8');
  it('fica entre Configurações e Jogadores no menu da conta', () => {
    const c = shell.indexOf("'Settings' : 'Configurações'");
    const d = shell.indexOf("'Crafting Diagram' : 'Diagrama de Confecção'");
    const j = shell.indexOf("'Players' : 'Jogadores'", c);
    expect(c).toBeGreaterThan(-1);
    expect(d).toBeGreaterThan(c);
    expect(j).toBeGreaterThan(d);
  });
  it('carrega antes de o app montar', () => {
    expect(readFileSync('src/main.tsx', 'utf8')).toMatch(/import '\.\/10-shell\/diagrama-confeccao\.jsx'/);
  });
});

describe('a página abre', () => {
  it('é seção especial: o shell não a devolve à primeira seção', async () => {
    const { readFileSync } = await import('node:fs');
    const src = readFileSync('src/10-shell/shell.jsx', 'utf8');
    expect(src).toMatch(/SECTIONS_ESPECIAIS = \[[^\]]*'diagrama_confeccao'[^\]]*\]/);
  });
});
