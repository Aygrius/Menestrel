/* A PÁGINA DE COLUNAS (09/12/2026, usuário: "Eu quero que as tabelas de
   'Ambientação' e de 'Compêndio' sejam iguais as tabelas de 'Identificação,
   Habilidades, Combate' [...] Apenas os menus 'Nova ambientação' e 'Novo
   compêndio' vão continuar na lista suspensa."). */
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup, fireEvent, act } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import '../01-core/helpers.jsx';
import '../01-core/quadro-linhas.jsx';
import '../01-core/quadro-tabela.jsx';
import '../01-core/quadro-indice.jsx';
import './pagina-colunas.jsx';

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
}
afterEach(cleanup);

function Lista({ nomes, onAbrir }) {
  return <window.QuadroIndice lang="pt" titulo="X" linhas={nomes.map((n) => ({ chave: n, nome: n }))} onAbrir={onAbrir} />;
}

describe('a página de colunas', () => {
  it('uma coluna por lista, só os nomes, e o clique chega à lista de origem', () => {
    let aberto = null;
    render(<window.PaginaDeColunas lang="pt" colunas={[
      { chave: 'lugares', titulo: 'Reinos', el: <Lista nomes={['Verrogar', 'Abadom']} onAbrir={(k) => { aberto = k; }} /> },
      { chave: 'grupos', titulo: 'Grupos', el: <Lista nomes={[]} /> },
    ]} />);
    const tits = [...document.querySelectorAll('.pg-colunas .pc-tabela-tit')].map((h) => h.textContent);
    expect(tits).toEqual(['Reinos', 'Grupos']);
    const nomes = [...document.querySelectorAll('[data-coluna="lugares"] .mn-linha-nome')].map((n) => n.textContent);
    expect(nomes).toEqual(['Abadom', 'Verrogar']);
    expect(document.querySelector('.pg-colunas-fonte table')).toBeNull();
    fireEvent.click(document.querySelector('[data-coluna="lugares"] .mn-linha'));
    expect(aberto).toBe('Abadom');
    expect(document.querySelector('[data-coluna="grupos"]').textContent).toContain('—');
  });
  it('a busca filtra todas as colunas', () => {
    render(<window.PaginaDeColunas lang="pt" colunas={[
      { chave: 'a', titulo: 'A', el: <Lista nomes={['Brann', 'Lagoa']} /> },
      { chave: 'b', titulo: 'B', el: <Lista nomes={['Abraão', 'Kira']} /> },
    ]} />);
    act(() => { fireEvent.change(document.querySelector('.pg-colunas-pagina input[type="search"]'), { target: { value: 'bra' } }); });
    const nomes = [...document.querySelectorAll('.pg-colunas .mn-linha-nome')].map((n) => n.textContent);
    expect(nomes).toEqual(['Brann', 'Abraão']);
  });
  it('as janelas zeram o contexto: a tabela dentro delas segue tabela', () => {
    const fonte = readFileSync(resolve(__dirname, 'shell.jsx'), 'utf8');
    expect(fonte).toMatch(/<_SemCol>\s*<div className="menestrel-ui ms-backdrop"/);
    expect(readFileSync(resolve(__dirname, '../09-bestiario/bestiario.jsx'), 'utf8')).toMatch(/<_SemCol>\{filhos\}<\/_SemCol>/);
  });
  it('o shell: as folhas das colunas abrem a página, e saem da lista do topo', () => {
    const fonte = readFileSync(resolve(__dirname, 'shell.jsx'), 'utf8');
    expect(fonte).toContain("const COLUNAS_DA_AMBIENTACAO = ['lugares', 'cidades', 'locais', 'npcs', 'entidades', 'grupos'];");
    expect(fonte).toContain("const COLUNAS_DO_COMPENDIO = ['criaturas', 'itens', 'magias', 'tecnicas', 'habilidades'];");
    expect(fonte).toMatch(/<window\.PaginaDeColunas lang=\{lang\}/);
  });
});
