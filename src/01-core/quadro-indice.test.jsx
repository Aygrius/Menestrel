/* ============================================================
   quadro-indice.test.jsx — o quadro de índice da Ambientação (05/12/2026)
   ============================================================
   "Troque pelo artifact." (usuário, 05/12/2026) — seção "Ambientação: um
   índice que usa o cartão": o título do grupo uma vez, com a contagem; o
   nome inteiro; um dado ao lado; a visibilidade só em quem está oculto, por
   extenso. Aqui o componente sozinho; as páginas ficam em
   13-diario/ambientacao-indice-2026-12-05.test.jsx.

   09/12/2026, usuário: "No compêndio e diário, a lista de entradas deve ser
   igual." Com o QuadroTabela carregado, o índice desenha a tabela do
   Compêndio — Nome e Grupo, sem título de grupo nem dado. O desenho de
   05/12 (abaixo, "sem QuadroTabela") fica só de reserva.
   ============================================================ */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import './quadro-tabela.jsx';
import './quadro-indice.jsx';

const REINOS = [
  { chave: 'abadom', nome: 'Abadom', dado: '12 cidades' },
  { chave: 'ambar', nome: 'Ambar', dado: '4 cidades' },
  { chave: 'portis', nome: 'Portis', dado: '3 cidades', oculto: true },
  { chave: 'verrogar', nome: 'Verrogar das Montanhas Geladas' },
];
const PESSOAS = [
  { chave: 'a', nome: 'Aldric', reino: 'Calco', dado: 'Brann' },
  { chave: 'b', nome: 'Bera', reino: 'Abadom' },
  { chave: 'c', nome: 'Caio', reino: 'Calco' },
  { chave: 'd', nome: 'Dora', reino: null },
];

const montar = (props = {}) => render(<window.QuadroIndice linhas={REINOS} titulo="Reinos" onAbrir={() => {}} {...props} />);
const titulos = () => [...document.querySelectorAll('.mn-indice-tit')].map((t) => t.textContent.replace(/\s+/g, ' ').trim());
const linha = (nome) => [...document.querySelectorAll('.mn-indice-linha')].find((l) => l.querySelector('.mn-indice-nome').textContent === nome);
const nomes = () => [...document.querySelectorAll('.mn-indice-nome')].map((n) => n.textContent);

afterEach(cleanup);

/* ── A TABELA DO COMPÊNDIO (09/12/2026) ──────────────────────────────────── */
const tr = (nome) => [...document.querySelectorAll('.mn-tabela tbody tr')].find((t) => t.querySelector('.mn-tabela-nome').textContent === nome);
const nomesT = () => [...document.querySelectorAll('.mn-tabela-nome')].map((n) => n.textContent);
const cabecalho = () => [...document.querySelectorAll('.mn-tabela thead th')].map((t) => t.textContent.trim());

describe('com o QuadroTabela: a mesma lista do Compêndio', () => {
  it('lista sem grupo: só a coluna Nome, sem título nem contagem', () => {
    montar();
    expect(document.querySelector('.mn-indice.mn-indice--tabela table.mn-tabela')).toBeTruthy();
    expect(cabecalho()).toEqual(['Nome']);
    expect(document.querySelector('.mn-indice-tit')).toBeNull();
    expect(nomesT()).toEqual(['Abadom', 'Ambar', 'Portis', 'Verrogar das Montanhas Geladas']);
  });

  it('lista com grupos: o grupo é a coluna Grupo, não um título', () => {
    montar({ linhas: PESSOAS, grupoDe: (l) => l.reino, titulo: 'Sem reino' });
    expect(cabecalho()).toEqual(['Nome', 'Grupo']);
    expect(tr('Aldric').querySelector('td[data-col="_grupo"]').textContent).toBe('Calco');
    expect(tr('Bera').querySelector('td[data-col="_grupo"]').textContent).toBe('Abadom');
    expect(document.querySelector('.mn-indice-tit, .mn-indice-grupo')).toBeNull();
  });

  it('sem o dado ao lado do nome (Listas → só nome e grupo)', () => {
    montar();
    expect(tr('Abadom').textContent).not.toContain('12 cidades');
  });

  it('o oculto segue ao lado do nome, por extenso; em inglês, inglês; texto próprio vale mais', () => {
    montar();
    const oculto = tr('Portis').querySelector('span.mn-indice-dado.is-oculto');
    expect(oculto.textContent).toBe('oculto da mesa');
    expect(document.querySelectorAll('.mn-indice-dado.is-oculto').length).toBe(1);
    cleanup();
    montar({ lang: 'en' });
    expect(tr('Portis').querySelector('.is-oculto').textContent).toBe('hidden from the table');
    // Em ícone desde 09/12/2026: olho fechado (ninguém) ou olho com a conta (parte).
    expect(tr('Portis').querySelector('.is-oculto .ti-eye-off')).toBeTruthy();
    cleanup();
    montar({ linhas: [{ chave: 'x', nome: 'Xis', oculto: { veem: 1, de: 4, texto: 'visível a 1 de 4' } }] });
    expect(tr('Xis').querySelector('.is-oculto .ti-eye')).toBeTruthy();
    expect(tr('Xis').querySelector('.mn-indice-oculto-n').textContent).toBe('1/4');
    expect(tr('Xis').querySelector('.is-oculto .mn-so-leitor').textContent).toBe('visível a 1 de 4');
  });

  it('a linha abre pelo clique e pelo Enter; a escolhida fica marcada', () => {
    const onAbrir = vi.fn();
    montar({ onAbrir, sel: 'ambar' });
    expect(tr('Ambar').getAttribute('aria-selected')).toBe('true');
    expect(tr('Abadom').getAttribute('aria-selected')).toBe('false');
    fireEvent.click(tr('Ambar'));
    expect(onAbrir).toHaveBeenCalledWith('ambar');
    fireEvent.keyDown(tr('Abadom'), { key: 'Enter' });
    expect(onAbrir).toHaveBeenCalledWith('abadom');
  });

  it('a apagada não abre e diz o porquê ao leitor de tela', () => {
    const onAbrir = vi.fn();
    montar({ onAbrir, linhas: [{ chave: 'z', nome: 'Zum', apagada: true, titulo: 'Seu personagem não conhece' }] });
    fireEvent.click(tr('Zum'));
    expect(onAbrir).not.toHaveBeenCalled();
    expect(tr('Zum').classList.contains('is-apagada')).toBe(true);
    expect(tr('Zum').getAttribute('aria-disabled')).toBe('true');
    expect(document.querySelector('.mn-so-leitor:not(caption)').textContent).toBe('Seu personagem não conhece');
  });

  it('sem linha nenhuma não desenha a tabela', () => {
    const { container } = montar({ linhas: [] });
    expect(container.querySelector('table')).toBeNull();
  });
});

/* ── SEM QuadroTabela: o índice de 05/12, de reserva ──────────────────────── */
describe('sem QuadroTabela: o desenho de 05/12', () => {
  let guardada;
  beforeEach(() => { guardada = window.QuadroTabela; delete window.QuadroTabela; });
  afterEach(() => { window.QuadroTabela = guardada; });

  describe('o título do grupo, uma vez, com a contagem', () => {
    it('lista sem grupo: um título só, com o total', () => {
      montar();
      expect(titulos()).toEqual(['Reinos 4']);
      expect(nomes()).toEqual(['Abadom', 'Ambar', 'Portis', 'Verrogar das Montanhas Geladas']);
    });

    it('lista com grupos: um título por grupo, em sequência, cada um com a sua contagem', () => {
      montar({ linhas: PESSOAS, grupoDe: (l) => l.reino, titulo: 'Sem reino' });
      expect(titulos()).toEqual(['Abadom 1', 'Calco 2', 'Sem reino 1']);
      expect(document.querySelectorAll('.mn-indice-grupo').length).toBe(3);
      // Sem chips: o índice é contínuo.
      expect(document.querySelector('.mn-tabela-chip')).toBeNull();
    });

    it('ordemGrupos manda na ordem; quem fica de fora vai depois, pelo alfabeto', () => {
      montar({ linhas: PESSOAS, grupoDe: (l) => l.reino || 'Sem reino', ordemGrupos: ['Calco'] });
      expect(titulos()).toEqual(['Calco 2', 'Abadom 1', 'Sem reino 1']);
    });

    it('a contagem é a do que chegou (a busca é de quem chama): grupo sem linha não aparece', () => {
      montar({ linhas: PESSOAS.filter((p) => p.nome.startsWith('A')), grupoDe: (l) => l.reino });
      expect(titulos()).toEqual(['Calco 1']);
    });

    it('sem linha nenhuma não desenha nada', () => {
      const { container } = montar({ linhas: [] });
      expect(container.firstChild).toBeNull();
    });
  });

  describe('o dado ao lado do nome', () => {
    it('quem tem dado mostra; quem não tem não leva nada (nem travessão)', () => {
      montar();
      expect(linha('Abadom').querySelector('.mn-indice-dado').textContent).toBe('12 cidades');
      expect(linha('Verrogar das Montanhas Geladas').querySelector('.mn-indice-dado')).toBeNull();
      expect(linha('Verrogar das Montanhas Geladas').textContent).toBe('Verrogar das Montanhas Geladas');
    });

    it('a visibilidade só em quem está oculto, por extenso, no lugar do dado', () => {
      montar();
      const oculto = linha('Portis').querySelector('.mn-indice-dado');
      expect(oculto.textContent).toBe('oculto da mesa');
      expect(oculto.className).toContain('is-oculto');
      expect(linha('Portis').textContent).not.toContain('3 cidades');
      // Quem está visível não leva sinal nenhum.
      expect(document.querySelectorAll('.mn-indice-dado.is-oculto').length).toBe(1);
      expect(document.querySelector('.ti-eye, .ti-eye-off')).toBeNull();
    });

    it('em inglês o oculto fala inglês; um texto próprio vale mais', () => {
      montar({ lang: 'en' });
      expect(linha('Portis').querySelector('.mn-indice-dado').textContent).toBe('hidden from the table');
      cleanup();
      montar({ linhas: [{ chave: 'x', nome: 'Xis', oculto: 'visível a 1 de 4' }] });
      expect(linha('Xis').querySelector('.mn-indice-dado').textContent).toBe('visível a 1 de 4');
    });
  });

  describe('a linha abre', () => {
    it('é um botão (foco e Enter de graça) e o clique devolve a chave', () => {
      const onAbrir = vi.fn();
      montar({ onAbrir });
      expect(linha('Ambar').tagName).toBe('BUTTON');
      fireEvent.click(linha('Ambar'));
      expect(onAbrir).toHaveBeenCalledWith('ambar');
    });

    it('a escolhida acende (sel) e a última aberta fica marcada', () => {
      const { rerender } = montar({ sel: 'ambar' });
      expect(linha('Ambar').getAttribute('aria-current')).toBe('true');
      expect(linha('Abadom').getAttribute('aria-current')).toBeNull();
      rerender(<window.QuadroIndice linhas={REINOS} titulo="Reinos" onAbrir={() => {}} sel={null} />);
      fireEvent.click(linha('Abadom'));
      expect(linha('Abadom').className).toContain('is-sel');
    });

    it('a apagada não abre e diz o porquê ao leitor de tela', () => {
      const onAbrir = vi.fn();
      montar({ onAbrir, linhas: [{ chave: 'z', nome: 'Zum', apagada: true, titulo: 'Seu personagem não conhece' }] });
      fireEvent.click(linha('Zum'));
      expect(onAbrir).not.toHaveBeenCalled();
      expect(linha('Zum').getAttribute('aria-disabled')).toBe('true');
      expect(document.querySelector('.mn-so-leitor').textContent).toBe('Seu personagem não conhece');
    });
  });

  describe('sem paginação até 300 nomes', () => {
    const muitas = (n) => Array.from({ length: n }, (_, i) => ({ chave: 'k' + i, nome: 'Nome ' + String(i).padStart(4, '0'), g: i % 2 ? 'B' : 'A' }));

    it('300 nomes vêm todos de uma vez', () => {
      window.BestPagination = () => <nav className="pag-falsa" />;
      montar({ linhas: muitas(300), grupoDe: (l) => l.g });
      expect(nomes().length).toBe(300);
      expect(document.querySelector('.pag-falsa')).toBeNull();
      delete window.BestPagination;
    });

    it('acima disso entram as folhas, e o título segue dizendo o total do grupo', () => {
      window.BestPagination = ({ totalPages }) => <nav className="pag-falsa">{totalPages}</nav>;
      montar({ linhas: muitas(700), grupoDe: (l) => l.g });
      expect(nomes().length).toBe(300);
      expect(document.querySelector('.pag-falsa').textContent).toBe('3');
      expect(titulos()).toEqual(['A 350']);
      delete window.BestPagination;
    });
  });
});
