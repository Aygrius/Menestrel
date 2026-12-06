/* ============================================================
   quadro-tabela.test.jsx — o quadro de tabela do Compêndio
   ============================================================
   "Troque pelo artifact." (usuário, 05/12/2026) — colunas do grupo, ordenar
   no cabeçalho, nome inteiro, número à direita.
   06/12/2026 (usuário): "o botão de filtro não está bom, ao invés dele,
   porque não usamos o filtro dentro do buscar, apenas digitando o grupo que
   queremos filtrar?" e "Coloque quantos itens couberem." — sem chips; o grupo
   vem da busca (grupoNaBusca); a página tem as linhas que cabem.
   As listas do Compêndio ficam em
   09-bestiario/compendio-tabela-2026-12-05.test.jsx.
   ============================================================ */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import './quadro-tabela.jsx';

const ARMAS = [
  { slug: 'montante', nome: 'Montante', grupo: 'Armas', dano: 30, alcance: null, valor: 2800 },
  { slug: 'adaga', nome: 'Adaga', grupo: 'Armas', dano: 10, alcance: 10, valor: 400 },
  { slug: 'espada', nome: 'Espada Longa', grupo: 'Armas', dano: 28, alcance: null, valor: 1200 },
  { slug: 'agua', nome: 'Água Benta', grupo: 'Consumíveis', dano: null, valor: 50 },
  { slug: 'elixir', nome: 'Elixir da Cura', grupo: 'Consumíveis', dano: null, valor: 375 },
  { slug: 'andaluz', nome: 'Andaluz', grupo: 'Animais', dano: null, valor: 4000 },
  { slug: 'cota', nome: 'Cota de Malha', grupo: 'Armaduras', dano: null, valor: 900 },
];
const colunasDe = (grupo) => (grupo === 'Armas'
  ? [{ chave: 'dano', rotulo: 'Dano', tipo: 'lider', valor: (l) => l.dano },
     { chave: 'alcance', rotulo: 'Alcance', tipo: 'n', valor: (l) => l.alcance, mostra: (l, v) => v + ' m' },
     { chave: 'forca', rotulo: 'Força', tipo: 'n', valor: () => null },
     { chave: 'preco', rotulo: 'Preço', tipo: 'n', valor: (l) => l.valor }]
  : [{ chave: 'preco', rotulo: 'Preço', tipo: 'n', valor: (l) => l.valor }]);

const doGrupo = (g) => (g ? ARMAS.filter((l) => l.grupo === g) : ARMAS);
const props = (extra = {}) => ({ linhas: doGrupo(extra.grupo), chaveDe: (l) => l.slug, nomeDe: (l) => l.nome, grupoDe: (l) => l.grupo,
  colunasDe, onAbrir: () => {}, ...extra });
const montar = (extra) => render(<window.QuadroTabela {...props(extra)} />);
const nomes = () => [...document.querySelectorAll('.mn-tabela tbody .mn-tabela-nome')].map((n) => n.textContent.trim());
const cabecalhos = () => [...document.querySelectorAll('.mn-tabela thead th')].map((t) => t.textContent.trim());
const th = (rotulo) => [...document.querySelectorAll('.mn-tabela thead th')].find((t) => t.textContent.trim() === rotulo);

afterEach(cleanup);

describe('o grupo dentro da busca (grupoNaBusca)', () => {
  const g = (busca) => window.grupoNaBusca(busca, ARMAS, (l) => l.grupo);
  it('o nome do grupo, sem acento nem caixa, no plural ou no singular', () => {
    expect(g('armas')).toEqual({ grupo: 'Armas', resto: '' });
    expect(g('Arma')).toEqual({ grupo: 'Armas', resto: '' });
    expect(g('consumivel')).toEqual({ grupo: 'Consumíveis', resto: '' });
  });
  it('o resto do texto busca dentro do grupo', () => {
    expect(g('armas longa')).toEqual({ grupo: 'Armas', resto: 'longa' });
    expect(g('longa arma')).toEqual({ grupo: 'Armas', resto: 'longa' });
  });
  it('o nome mais longo vence: "armaduras" não é "armas"', () => {
    expect(g('armaduras').grupo).toBe('Armaduras');
  });
  it('pedaço de palavra não é grupo; sem grupo, o texto volta inteiro', () => {
    expect(g('arm')).toEqual({ grupo: null, resto: 'arm' });
    expect(g('Espada')).toEqual({ grupo: null, resto: 'Espada' });
    expect(g('  ')).toEqual({ grupo: null, resto: '' });
  });
  it('grupo de várias palavras e linha de vários grupos', () => {
    const linhas = [{ tipos: ['Morto-vivo', 'Dragão'] }, { tipos: ['Fera Mágica'] }];
    const gt = (busca) => window.grupoNaBusca(busca, linhas, (l) => l.tipos);
    expect(gt('fera magica lobo')).toEqual({ grupo: 'Fera Mágica', resto: 'lobo' });
    expect(gt('dragao').grupo).toBe('Dragão');
    expect(window.linhaNoGrupo(linhas[0], (l) => l.tipos, 'Dragão')).toBe(true);
    expect(window.linhaNoGrupo(linhas[1], (l) => l.tipos, 'Dragão')).toBe(false);
  });
});

describe('sem chips: todos os grupos, ou o grupo da busca', () => {
  it('não há fileira de chips nem seletor de grupo', () => {
    montar();
    expect(document.querySelector('.mn-tabela-chips, .mn-tabela-chip, .mn-tabela-seletor')).toBeNull();
  });
  it('sem grupo, todas as linhas e a coluna Grupo', () => {
    montar();
    expect(nomes()).toHaveLength(ARMAS.length);
    expect(cabecalhos()).toEqual(['Nome', 'Grupo', 'Preço']);
    const linha = [...document.querySelectorAll('.mn-tabela tbody tr')].find((t) => t.textContent.includes('Adaga'));
    expect(linha.querySelector('[data-col="_grupo"]').textContent).toBe('Armas');
  });
  it('a coluna que já diz o grupo (ehGrupo) dispensa a da tabela', () => {
    montar({ colunasDe: () => [{ chave: 'g', rotulo: 'Tipo', ehGrupo: true, soSeVaria: true, valor: (l) => l.grupo }] });
    expect(cabecalhos()).toEqual(['Nome', 'Tipo']);
  });
  it('com grupo, as colunas dele e sem a coluna Grupo', () => {
    montar({ grupo: 'Armas' });
    expect(nomes()).toEqual(['Adaga', 'Espada Longa', 'Montante']);
    expect(cabecalhos()).toEqual(['Nome', 'Dano', 'Alcance', 'Preço']);
  });
  it('sem linhas, nada se desenha (a página mostra o vazio)', () => {
    const { container } = montar({ linhas: [] });
    expect(container.innerHTML).toBe('');
  });
});

describe('colunas do grupo', () => {
  it('tabela de verdade: cabeçalho de coluna com escopo, nome primeiro', () => {
    montar({ grupo: 'Armas' });
    expect(document.querySelector('table.mn-tabela')).toBeTruthy();
    expect([...document.querySelectorAll('.mn-tabela thead th')].every((t) => t.getAttribute('scope') === 'col')).toBe(true);
    expect(cabecalhos()[0]).toBe('Nome');
  });
  it('a célula vazia mostra o travessão; a cheia, o valor desenhado', () => {
    montar({ grupo: 'Armas' });
    const linha = (n) => [...document.querySelectorAll('.mn-tabela tbody tr')].find((t) => t.textContent.includes(n));
    expect(linha('Adaga').querySelector('[data-col="alcance"]').textContent).toBe('10 m');
    expect(linha('Montante').querySelector('[data-col="alcance"]').textContent).toBe('—');
  });
  it('o número que define o item vem marcado como líder', () => {
    montar({ grupo: 'Armas' });
    expect(document.querySelector('.mn-tabela tbody td[data-col="dano"]').classList.contains('is-lider')).toBe(true);
  });
  it('a coluna só-se-varia some quando todas as linhas dizem o mesmo', () => {
    const cols = () => [{ chave: 'tipo', rotulo: 'Tipo', soSeVaria: true, valor: (l) => l.tipo }];
    const base = { chaveDe: (l) => l.id, nomeDe: (l) => l.nome, grupoDe: (l) => l.g, colunasDe: cols, onAbrir: () => {} };
    const { rerender } = render(<window.QuadroTabela {...base} grupo="X" linhas={[{ id: 1, nome: 'A', g: 'X', tipo: 'Sólido' }, { id: 2, nome: 'B', g: 'X', tipo: 'Sólido' }]} />);
    expect(cabecalhos()).toEqual(['Nome']);
    rerender(<window.QuadroTabela {...base} grupo="Y" linhas={[{ id: 3, nome: 'C', g: 'Y', tipo: 'Sólido' }, { id: 4, nome: 'D', g: 'Y', tipo: 'Líquido' }]} />);
    expect(cabecalhos()).toEqual(['Nome', 'Tipo']);
  });
});

describe('ordenar no cabeçalho', () => {
  it('o padrão é o nome, crescente, com acento no lugar', () => {
    montar({ grupo: 'Consumíveis' });
    expect(nomes()).toEqual(['Água Benta', 'Elixir da Cura']);
    expect(th('Nome').getAttribute('aria-sort')).toBe('ascending');
  });
  it('o clique ordena pela coluna e o segundo clique inverte', () => {
    montar({ grupo: 'Armas' });
    fireEvent.click(th('Dano').querySelector('button'));
    expect(nomes()).toEqual(['Adaga', 'Espada Longa', 'Montante']);
    expect(th('Dano').getAttribute('aria-sort')).toBe('ascending');
    expect(th('Nome').getAttribute('aria-sort')).toBeNull();
    fireEvent.click(th('Dano').querySelector('button'));
    expect(nomes()).toEqual(['Montante', 'Espada Longa', 'Adaga']);
    expect(th('Dano').getAttribute('aria-sort')).toBe('descending');
  });
  it('número ordena como número, não como texto', () => {
    montar({ grupo: 'Armas' });
    fireEvent.click(th('Preço').querySelector('button'));
    expect(nomes()).toEqual(['Adaga', 'Espada Longa', 'Montante']);
  });
  it('o vazio fica no fim nos dois sentidos', () => {
    montar({ grupo: 'Armas' });
    fireEvent.click(th('Alcance').querySelector('button'));
    expect(nomes()[0]).toBe('Adaga');
    fireEvent.click(th('Alcance').querySelector('button'));
    expect(nomes()[0]).toBe('Adaga');
  });
  it('trocar de grupo na busca volta a ordenar pelo nome', () => {
    const { rerender } = montar({ grupo: 'Armas' });
    fireEvent.click(th('Dano').querySelector('button'));
    rerender(<window.QuadroTabela {...props({ grupo: 'Consumíveis' })} />);
    expect(th('Nome').getAttribute('aria-sort')).toBe('ascending');
  });
});

describe('a linha abre', () => {
  it('clique, Enter e Espaço chamam onAbrir com a chave', () => {
    const onAbrir = vi.fn();
    montar({ grupo: 'Armas', onAbrir });
    const tr = document.querySelector('.mn-tabela tbody tr');
    expect(tr.getAttribute('tabindex')).toBe('0');
    fireEvent.click(tr);
    fireEvent.keyDown(tr, { key: 'Enter' });
    fireEvent.keyDown(tr, { key: ' ' });
    expect(onAbrir.mock.calls.map((c) => c[0])).toEqual(['adaga', 'adaga', 'adaga']);
  });
  it('a linha escolhida leva aria-selected', () => {
    montar({ grupo: 'Armas', sel: 'espada' });
    const marcadas = [...document.querySelectorAll('.mn-tabela tbody tr[aria-selected="true"]')];
    expect(marcadas).toHaveLength(1);
    expect(marcadas[0].textContent).toContain('Espada Longa');
  });
  it('a última linha aberta continua marcada depois que a janela fecha', () => {
    const { rerender } = montar({ grupo: 'Armas', sel: null });
    fireEvent.click(document.querySelector('.mn-tabela tbody tr'));
    rerender(<window.QuadroTabela {...props({ grupo: 'Armas', sel: null })} />);
    expect(document.querySelector('.mn-tabela tbody tr[aria-selected="true"]').textContent).toContain('Adaga');
  });
});

describe('quantos couberem, sem rolagem', () => {
  const muitas = (n) => Array.from({ length: n }, (_, i) => ({ slug: 'i' + i, nome: 'Item ' + String(i).padStart(3, '0'), grupo: 'Itens', valor: i }));
  const comPaginacao = () => {
    window.BestPagination = ({ totalPages, safePage, setPage }) => (
      <div className="best-pag" data-total={totalPages} data-pagina={safePage}><button type="button" className="proxima" onClick={() => setPage(safePage + 1)}>›</button></div>);
  };
  afterEach(() => { delete window.BestPagination; });

  it('sem layout para medir (os testes), 100 por página', () => {
    comPaginacao();
    montar({ linhas: muitas(101), grupo: 'Itens' });
    expect(nomes()).toHaveLength(100);
    expect(document.querySelector('.best-pag').getAttribute('data-total')).toBe('2');
    fireEvent.click(document.querySelector('.best-pag .proxima'));
    expect(nomes()).toEqual(['Item 100']);
  });

  it('com layout, corta na última linha que termina acima do pé da tela', () => {
    comPaginacao();
    const alto = window.innerHeight;
    // Cada linha mede 50px, a primeira começa em 100px.
    const rect = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function () {
      if (this.tagName === 'TR' && this.parentElement && this.parentElement.tagName === 'TBODY') {
        const i = [...this.parentElement.children].indexOf(this);
        return { top: 100 + i * 50, bottom: 150 + i * 50, height: 50, left: 0, right: 0, width: 0 };
      }
      return { top: 0, bottom: 0, height: 0, left: 0, right: 0, width: 0 };
    });
    montar({ linhas: muitas(200), grupo: 'Itens' });
    const cabem = Math.floor((alto - 60 - 100) / 50);
    expect(nomes()).toHaveLength(cabem);
    expect(Number(document.querySelector('.best-pag').getAttribute('data-total'))).toBe(Math.ceil(200 / cabem));
    rect.mockRestore();
  });

  it('sem chips nem número fixo de linhas no celular', () => {
    const fonte = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'quadro-tabela.jsx'), 'utf8');
    expect(fonte).not.toMatch(/TABELA_POR_FOLHA_CELULAR|mn-tabela-chip/);
    expect(fonte).toMatch(/function useLinhasQueCabem/);
  });
});
