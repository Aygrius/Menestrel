/* ============================================================
   quadro-tabela.test.jsx — o quadro de tabela do Compêndio (05/12/2026)
   ============================================================
   "Troque pelo artifact." (usuário, 05/12/2026) — o grupo no lugar da página,
   colunas do grupo, ordenar no cabeçalho, nome inteiro, número à direita.
   Aqui o comportamento do componente sozinho; as listas do Compêndio ficam em
   09-bestiario/compendio-tabela-2026-12-05.test.jsx.
   ============================================================ */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import './quadro-tabela.jsx';

const ARMAS = [
  { slug: 'montante', nome: 'Montante', grupo: 'Armas', dano: 30, alcance: null, valor: 2800 },
  { slug: 'adaga', nome: 'Adaga', grupo: 'Armas', dano: 10, alcance: 10, valor: 400 },
  { slug: 'espada', nome: 'Espada Longa', grupo: 'Armas', dano: 28, alcance: null, valor: 1200 },
  { slug: 'agua', nome: 'Água Benta', grupo: 'Consumíveis', dano: null, valor: 50 },
  { slug: 'elixir', nome: 'Elixir da Cura', grupo: 'Consumíveis', dano: null, valor: 375 },
  { slug: 'andaluz', nome: 'Andaluz', grupo: 'Animais', dano: null, valor: 4000 },
];
const colunasDe = (grupo) => (grupo === 'Armas'
  ? [{ chave: 'dano', rotulo: 'Dano', tipo: 'lider', valor: (l) => l.dano },
     { chave: 'alcance', rotulo: 'Alcance', tipo: 'n', valor: (l) => l.alcance, mostra: (l, v) => v + ' m' },
     { chave: 'forca', rotulo: 'Força', tipo: 'n', valor: () => null },
     { chave: 'preco', rotulo: 'Preço', tipo: 'n', valor: (l) => l.valor }]
  : [{ chave: 'preco', rotulo: 'Preço', tipo: 'n', valor: (l) => l.valor }]);

const montar = (props = {}) => render(
  <window.QuadroTabela linhas={ARMAS} chaveDe={(l) => l.slug} nomeDe={(l) => l.nome} grupoDe={(l) => l.grupo}
    colunasDe={colunasDe} onAbrir={() => {}} {...props} />);
const chips = () => [...document.querySelectorAll('.mn-tabela-chip')];
const chip = (nome) => chips().find((c) => c.textContent.startsWith(nome));
const nomes = () => [...document.querySelectorAll('.mn-tabela tbody .mn-tabela-nome')].map((n) => n.textContent.trim());
const cabecalhos = () => [...document.querySelectorAll('.mn-tabela thead th')].map((t) => t.textContent.trim());
const th = (rotulo) => [...document.querySelectorAll('.mn-tabela thead th')].find((t) => t.textContent.trim() === rotulo);

beforeEach(() => { try { localStorage.clear(); } catch (e) { /* sem storage */ } });
afterEach(cleanup);

describe('grupo no lugar de página', () => {
  it('um chip por grupo, em ordem alfabética, com a contagem', () => {
    montar();
    expect(chips().map((c) => c.textContent.replace(/\s+/g, ' ').trim())).toEqual(['Animais 1', 'Armas 3', 'Consumíveis 2']);
  });

  it('mostra um grupo por vez: abre no primeiro, ou no grupo padrão', () => {
    montar();
    expect(chip('Animais').getAttribute('aria-pressed')).toBe('true');
    expect(nomes()).toEqual(['Andaluz']);
    cleanup();
    montar({ grupoPadrao: 'Armas' });
    expect(chip('Armas').getAttribute('aria-pressed')).toBe('true');
    expect(nomes()).toEqual(['Adaga', 'Espada Longa', 'Montante']);
  });

  it('o clique no chip troca o grupo', () => {
    montar({ grupoPadrao: 'Armas' });
    fireEvent.click(chip('Consumíveis'));
    expect(nomes()).toEqual(['Água Benta', 'Elixir da Cura']);
    expect(chip('Armas').getAttribute('aria-pressed')).toBe('false');
  });

  it('a ordem dos grupos pode vir de fora', () => {
    montar({ ordemGrupos: ['Consumíveis', 'Armas'] });
    expect(chips().map((c) => c.textContent.replace(/\s*\d+$/, '').trim())).toEqual(['Consumíveis', 'Armas', 'Animais']);
  });

  it('a linha de vários grupos aparece em cada um', () => {
    render(<window.QuadroTabela linhas={[{ id: 1, nome: 'Dragão Místico', tipos: ['Místico', 'Dragão'] }, { id: 2, nome: 'Fada', tipos: ['Místico'] }]}
      chaveDe={(l) => l.id} nomeDe={(l) => l.nome} grupoDe={(l) => l.tipos} colunasDe={() => []} onAbrir={() => {}} />);
    expect(chips().map((c) => c.textContent.replace(/\s+/g, ' ').trim())).toEqual(['Dragão 1', 'Místico 2']);
  });

  it('lembra o último grupo visto, e funciona sem storage', () => {
    montar({ grupoPadrao: 'Armas', memoria: 'teste.grupo' });
    fireEvent.click(chip('Consumíveis'));
    expect(localStorage.getItem('teste.grupo')).toBe('Consumíveis');
    cleanup();
    montar({ grupoPadrao: 'Armas', memoria: 'teste.grupo' });
    expect(chip('Consumíveis').getAttribute('aria-pressed')).toBe('true');
    cleanup();
    const espia = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('bloqueado'); });
    const grava = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('bloqueado'); });
    montar({ grupoPadrao: 'Armas', memoria: 'teste.grupo' });
    expect(chip('Armas').getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(chip('Animais'));
    expect(nomes()).toEqual(['Andaluz']);
    espia.mockRestore(); grava.mockRestore();
  });

  it('grupo lembrado que não existe mais cai no padrão', () => {
    localStorage.setItem('teste.grupo', 'Sumiu');
    montar({ grupoPadrao: 'Armas', memoria: 'teste.grupo' });
    expect(chip('Armas').getAttribute('aria-pressed')).toBe('true');
  });
});

describe('colunas do grupo', () => {
  it('tabela de verdade: cabeçalho de coluna com escopo, nome primeiro', () => {
    montar({ grupoPadrao: 'Armas' });
    expect(document.querySelector('table.mn-tabela')).toBeTruthy();
    expect([...document.querySelectorAll('.mn-tabela thead th')].every((t) => t.getAttribute('scope') === 'col')).toBe(true);
    expect(cabecalhos()[0]).toBe('Nome');
  });

  it('a coluna sem dado em nenhuma linha do grupo não aparece', () => {
    montar({ grupoPadrao: 'Armas' });
    expect(cabecalhos()).toEqual(['Nome', 'Dano', 'Alcance', 'Preço']);
  });

  it('a célula vazia mostra o travessão; a cheia, o valor desenhado', () => {
    montar({ grupoPadrao: 'Armas' });
    const linha = (n) => [...document.querySelectorAll('.mn-tabela tbody tr')].find((t) => t.textContent.includes(n));
    expect(linha('Adaga').querySelector('[data-col="alcance"]').textContent).toBe('10 m');
    expect(linha('Montante').querySelector('[data-col="alcance"]').textContent).toBe('—');
  });

  it('cada grupo tem as suas colunas', () => {
    montar({ grupoPadrao: 'Armas' });
    fireEvent.click(chip('Consumíveis'));
    expect(cabecalhos()).toEqual(['Nome', 'Preço']);
  });

  it('o número que define o item vem marcado como líder', () => {
    montar({ grupoPadrao: 'Armas' });
    expect(document.querySelector('.mn-tabela tbody td[data-col="dano"]').classList.contains('is-lider')).toBe(true);
  });

  it('a coluna só-se-varia some quando todas as linhas dizem o mesmo', () => {
    const cols = () => [{ chave: 'tipo', rotulo: 'Tipo', soSeVaria: true, valor: (l) => l.tipo }];
    render(<window.QuadroTabela linhas={[{ id: 1, nome: 'A', g: 'X', tipo: 'Sólido' }, { id: 2, nome: 'B', g: 'X', tipo: 'Sólido' },
      { id: 3, nome: 'C', g: 'Y', tipo: 'Sólido' }, { id: 4, nome: 'D', g: 'Y', tipo: 'Líquido' }]}
      chaveDe={(l) => l.id} nomeDe={(l) => l.nome} grupoDe={(l) => l.g} colunasDe={cols} onAbrir={() => {}} />);
    expect(cabecalhos()).toEqual(['Nome']);
    fireEvent.click(chip('Y'));
    expect(cabecalhos()).toEqual(['Nome', 'Tipo']);
  });
});

describe('ordenar no cabeçalho', () => {
  it('o padrão é o nome, crescente, com acento no lugar', () => {
    montar({ grupoPadrao: 'Consumíveis' });
    expect(nomes()).toEqual(['Água Benta', 'Elixir da Cura']);
    expect(th('Nome').getAttribute('aria-sort')).toBe('ascending');
  });

  it('o clique ordena pela coluna e o segundo clique inverte', () => {
    montar({ grupoPadrao: 'Armas' });
    fireEvent.click(th('Dano').querySelector('button'));
    expect(nomes()).toEqual(['Adaga', 'Espada Longa', 'Montante']);
    expect(th('Dano').getAttribute('aria-sort')).toBe('ascending');
    expect(th('Nome').getAttribute('aria-sort')).toBeNull();
    fireEvent.click(th('Dano').querySelector('button'));
    expect(nomes()).toEqual(['Montante', 'Espada Longa', 'Adaga']);
    expect(th('Dano').getAttribute('aria-sort')).toBe('descending');
  });

  it('número ordena como número, não como texto', () => {
    montar({ grupoPadrao: 'Armas' });
    fireEvent.click(th('Preço').querySelector('button'));
    expect(nomes()).toEqual(['Adaga', 'Espada Longa', 'Montante']); // 400, 1200, 2800 ("1200" < "400" em texto)
  });

  it('o vazio fica no fim nos dois sentidos', () => {
    montar({ grupoPadrao: 'Armas' });
    fireEvent.click(th('Alcance').querySelector('button'));
    expect(nomes()[0]).toBe('Adaga');
    fireEvent.click(th('Alcance').querySelector('button'));
    expect(nomes()[0]).toBe('Adaga');
  });

  it('trocar de grupo volta a ordenar pelo nome', () => {
    montar({ grupoPadrao: 'Armas' });
    fireEvent.click(th('Dano').querySelector('button'));
    fireEvent.click(chip('Consumíveis'));
    expect(th('Nome').getAttribute('aria-sort')).toBe('ascending');
  });
});

describe('a linha abre', () => {
  it('clique, Enter e Espaço chamam onAbrir com a chave', () => {
    const onAbrir = vi.fn();
    montar({ grupoPadrao: 'Armas', onAbrir });
    const tr = document.querySelector('.mn-tabela tbody tr');
    expect(tr.getAttribute('tabindex')).toBe('0');
    fireEvent.click(tr);
    fireEvent.keyDown(tr, { key: 'Enter' });
    fireEvent.keyDown(tr, { key: ' ' });
    expect(onAbrir.mock.calls.map((c) => c[0])).toEqual(['adaga', 'adaga', 'adaga']);
  });

  it('a linha escolhida leva aria-selected', () => {
    montar({ grupoPadrao: 'Armas', sel: 'espada' });
    const marcadas = [...document.querySelectorAll('.mn-tabela tbody tr[aria-selected="true"]')];
    expect(marcadas).toHaveLength(1);
    expect(marcadas[0].textContent).toContain('Espada Longa');
  });

  it('a última linha aberta continua marcada depois que a janela fecha', () => {
    const { rerender } = montar({ grupoPadrao: 'Armas', sel: null });
    fireEvent.click(document.querySelector('.mn-tabela tbody tr'));
    rerender(<window.QuadroTabela linhas={ARMAS} chaveDe={(l) => l.slug} nomeDe={(l) => l.nome} grupoDe={(l) => l.grupo}
      colunasDe={colunasDe} onAbrir={() => {}} grupoPadrao="Armas" sel={null} />);
    expect(document.querySelector('.mn-tabela tbody tr[aria-selected="true"]').textContent).toContain('Adaga');
  });
});

describe('busca cruzando grupos', () => {
  it('com a busca, o grupo sem resultado cede a vez ao primeiro que tem', () => {
    // A página já filtrou: sobraram só consumíveis. O grupo lembrado era Armas.
    const so = ARMAS.filter((l) => l.grupo === 'Consumíveis');
    montar({ linhas: so, grupoPadrao: 'Armas', buscando: true, memoria: 'teste.grupo' });
    expect(nomes()).toEqual(['Água Benta', 'Elixir da Cura']);
    expect(chips().map((c) => c.textContent.replace(/\s+/g, ' ').trim())).toEqual(['Consumíveis 2']);
    // …sem esquecer o grupo de antes: a busca é passageira.
    expect(localStorage.getItem('teste.grupo')).toBeNull();
  });

  it('a busca acaba e o grupo de antes volta', () => {
    const so = ARMAS.filter((l) => l.grupo === 'Consumíveis');
    const { rerender } = montar({ linhas: so, grupoPadrao: 'Armas', buscando: true });
    rerender(<window.QuadroTabela linhas={ARMAS} chaveDe={(l) => l.slug} nomeDe={(l) => l.nome} grupoDe={(l) => l.grupo}
      colunasDe={colunasDe} onAbrir={() => {}} grupoPadrao="Armas" buscando={false} />);
    expect(chip('Armas').getAttribute('aria-pressed')).toBe('true');
  });
});

describe('página só quando o grupo passa de 100 linhas', () => {
  const muitas = (n) => Array.from({ length: n }, (_, i) => ({ slug: 'i' + i, nome: 'Item ' + String(i).padStart(3, '0'), grupo: 'Itens', valor: i }));
  beforeEach(() => {
    window.BestPagination = ({ totalPages, safePage, setPage }) => (
      <div className="best-pag" data-total={totalPages} data-pagina={safePage}><button type="button" className="proxima" onClick={() => setPage(safePage + 1)}>›</button></div>);
  });
  afterEach(() => { delete window.BestPagination; });

  it('100 linhas: sem paginação', () => {
    montar({ linhas: muitas(100) });
    expect(nomes()).toHaveLength(100);
    expect(document.querySelector('.best-pag')).toBeNull();
  });

  it('101 linhas: 100 na primeira folha e a paginação aparece', () => {
    montar({ linhas: muitas(101) });
    expect(nomes()).toHaveLength(100);
    expect(document.querySelector('.best-pag').getAttribute('data-total')).toBe('2');
    fireEvent.click(document.querySelector('.best-pag .proxima'));
    expect(nomes()).toEqual(['Item 100']);
  });

  it('ordenar volta à primeira folha', () => {
    montar({ linhas: muitas(101) });
    fireEvent.click(document.querySelector('.best-pag .proxima'));
    fireEvent.click(th('Preço').querySelector('button'));
    expect(document.querySelector('.best-pag').getAttribute('data-pagina')).toBe('1');
  });
});

/* "na tela pequena os cards de filtros ficam cortando. E a linha fica gigante,
    fazendo com que use uma barra de rolagem, ao invés de usar o menu de
    navegação." (usuário, 05/12/2026) */
describe('na tela pequena: grupos num seletor e a lista em páginas', () => {
  const muitas = (n) => Array.from({ length: n }, (_, i) => ({ slug: 'i' + i, nome: 'Item ' + String(i).padStart(3, '0'), grupo: i % 2 ? 'Itens' : 'Armas', valor: i }));
  const tela = (largura) => {
    window.matchMedia = (q) => {
      const max = Number((/max-width:\s*(\d+)px/.exec(q) || [])[1]);
      return { matches: largura <= max, media: q, addEventListener() {}, removeEventListener() {} };
    };
  };
  let antes;
  beforeEach(() => {
    antes = window.matchMedia;
    window.BestPagination = ({ totalPages, safePage, setPage }) => (
      <div className="best-pag" data-total={totalPages} data-pagina={safePage}><button type="button" className="proxima" onClick={() => setPage(safePage + 1)}>›</button></div>);
    window.SelectPill = ({ options, value, onChange }) => (
      <select className="falso-select" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>);
  });
  afterEach(() => { window.matchMedia = antes; delete window.BestPagination; delete window.SelectPill; });

  it('no celular, 5 linhas por página e a paginação aparece', () => {
    tela(390);
    montar({ linhas: muitas(40) });
    expect(nomes()).toHaveLength(5);
    expect(document.querySelector('.best-pag').getAttribute('data-total')).toBe('4');
  });

  it('no tablet, 10 linhas por página', () => {
    tela(768);
    montar({ linhas: muitas(40) });
    expect(nomes()).toHaveLength(10);
    expect(document.querySelector('.best-pag').getAttribute('data-total')).toBe('2');
  });

  it('na tela larga nada muda: a lista inteira, sem paginação', () => {
    tela(1440);
    montar({ linhas: muitas(40) });
    expect(nomes()).toHaveLength(20);
    expect(document.querySelector('.best-pag')).toBeNull();
    expect(document.querySelector('.mn-tabela-seletor')).toBeNull();
  });

  it('no celular os grupos vêm num seletor, com a contagem, e ele troca o grupo', () => {
    tela(390);
    montar({ linhas: muitas(40) });
    const sel = document.querySelector('.mn-tabela-seletor select');
    expect([...sel.options].map((o) => o.textContent)).toEqual(['Armas · 20', 'Itens · 20']);
    fireEvent.change(sel, { target: { value: 'Itens' } });
    expect(nomes()[0]).toBe('Item 001');
    expect(document.querySelector('.mn-tabela-chips')).toBeNull();
  });
});
