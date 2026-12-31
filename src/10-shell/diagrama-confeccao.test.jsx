// A Confecção: o grafo da cadeia, o lugar da página na ficha e a bancada (30/12/2026).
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
  const ficha = readFileSync('src/11-ficha/ficha.jsx', 'utf8');
  it('saiu do menu da conta e da rota do shell', () => {
    expect(shell).not.toMatch(/Diagrama de Confecção|diagrama_confeccao|onDiagrama/);
  });
  it('é a página Confecção da ficha, logo depois da Loja', () => {
    expect(ficha).toMatch(/\{botaoPagina\('loja', 'ti-building-store', 'Loja', 'Shop'\)\}[\s\S]{0,400}\{botaoPagina\('confeccao', 'ti-binary-tree-2', 'Confecção', 'Crafting'\)\}/);
    // Janela de tamanho fixo desde 30/12/2026 ("Confecção será um modal").
    expect(ficha).toMatch(/aba === 'info' \|\| aba === 'confeccao';/);
    // A vista monta a própria janela: título = item em foco, botões no rodapé.
    expect(ficha).toMatch(/\{confeccaoAberta && _Confeccao && \(\r?\n\s+<_Confeccao lang=\{lang\} janela=\{\{ onClose: fecharJanela \}\}/);
    const vista = readFileSync('src/10-shell/diagrama-confeccao.jsx', 'utf8');
    expect(vista).toMatch(/<Janela title=\{noFoco \? noFoco\.cat\.nome : [^\n]*\r?\n\s+extraClass="modal-confeccao" onClose=\{janela\.onClose\}\r?\n\s+footerLeft=\{botaoVoltar \|\| null\} footerBeforeConfirm=/);
    expect(readFileSync('src/index.css', 'utf8')).toMatch(/\.ms-modal\.modal-confeccao \{\r?\n\s+width: 1380px !important;/);
  });
  it('a ficha entrega a bancada: mochila, habilidades e quem rola o dado', () => {
    expect(ficha).toMatch(/onFabricar: podeEditarInv && podeEscolherAtividade \? pedirFabricacao : null,/);
  });
  it('carrega antes de o app montar', () => {
    expect(readFileSync('src/main.tsx', 'utf8')).toMatch(/import '\.\/10-shell\/diagrama-confeccao\.jsx'/);
  });
});

describe('a bancada no diagrama', () => {
  const src = readFileSync('src/10-shell/diagrama-confeccao.jsx', 'utf8');
  it('o botão rola o dado da receita em foco, com a classe do material', () => {
    expect(src).toMatch(/onClick=\{\(\) => bancada\.onFabricar\(receita, contra\)\}/);
    expect(src).toMatch(/disabled=\{!estado\.ok \|\| !bancada\.onFabricar\}/);
  });
  it('sem bancada a página só mostra', () => {
    expect(src).toMatch(/\{receita && bancada && \(/);
  });
});
