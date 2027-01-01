import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// 01/01/2027 — usuário, diante de três sugestões para os editores: "Eu gosto mais da opção 3".
const aqui = dirname(fileURLToPath(import.meta.url));
beforeAll(async () => { await import('./catalogo-editor.jsx'); });

describe('o editor do Compêndio com a ficha ao lado', () => {
  it('o formulário vira a linha que a ficha lê: o calculado entra e Sim/Não volta a ser booleano', () => {
    const descritor = { tabela: 'itens', campos: [{ col: 'montaria', booleano: true }] };
    const r = window.linhaDaFichaViva({ nome: 'Chá', magico: 'Sim', montaria: 'Não', peso: '0.2' }, { ef: 17 }, descritor);
    expect(r).toMatchObject({ nome: 'Chá', magico: true, montaria: false, peso: '0.2', ef: 17 });
    expect(window.linhaDaFichaViva(null, null, null)).toEqual({});
  });
  it('a ficha é a mesma da consulta, fica ao lado da grade e não derruba o editor se falhar', () => {
    const fonte = readFileSync(join(aqui, 'catalogo-editor.jsx'), 'utf8');
    expect(fonte).toMatch(/<CatalogoFichaViva tabela=\{descritor\.tabela\} row=\{linhaDaFichaViva\(form, derivados, descritor\)\} lang=\{lang\} \/>/);
    for (const peca of ['CriaturaCorpo', 'BestItemFicha', 'BestMagiaFicha', 'BestTecnicaFicha', 'BestHabilidadeFicha']) expect(fonte).toContain("peca('" + peca + "')");
    expect(fonte).toMatch(/static getDerivedStateFromError\(\)/);
    const css = readFileSync(join(aqui, '..', 'index.css'), 'utf8');
    expect(css).toMatch(/\.catalogo-duas \{ display: grid; grid-template-columns: minmax\(0, 1fr\) var\(--ficha-viva, 380px\);/);
    expect(css).toMatch(/@media \(max-width: 1279px\) \{\r?\n  #root \.menestrel-ui \.ms-modal\.modal-catalogo \{ --ficha-viva: 0px; \}/);
  });
});
