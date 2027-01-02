/* ============================================================
   inventario-janela.test.jsx — o Inventário em janela (23/12/2026)
   "Em uso" de um lado, "Guardados" do outro, com as casas por recipiente.
   ============================================================ */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/inventario-casas.jsx';
import '../01-core/abas-formulario.jsx';
import '../10-shell/shell.jsx';
import './inventario.jsx';
import './inventario-janela.jsx';

const CAT = Object.fromEntries([
  { slug: 'espada', nome: 'Espada', grupo: 'Armas' },
  { slug: 'elmo', nome: 'Elmo', grupo: 'Armaduras' },
  { slug: 'mochila', nome: 'Mochila', grupo: 'Recipientes', tipo: 'S', armazena: 40, porte: 'muito_grande' },
  { slug: 'cinto', nome: 'Cinto', grupo: 'Recipientes', tipo: 'S', armazena: 5, porte: 'pequeno' },
  { slug: 'corda', nome: 'Corda', grupo: 'Itens', ocupa: 1 },
  { slug: 'racao', nome: 'Ração', grupo: 'Itens', ocupa: 1 },
  { slug: 'cavalo', nome: 'Cavalo', grupo: 'Animais' },
  { slug: 'casa', nome: 'Casa', grupo: 'Propriedades', tipo: 'S', armazena: 900, porte: 'imovel' },
].map((c) => [c.slug, c]));
const it_ = (slug, x = {}) => ({ instanceId: slug, slug, quantidade: 1, containerId: null, ...x });
const ITENS = [
  it_('corda', { containerId: 'mochila', casa: 40 }), it_('racao', { containerId: 'cinto', casa: 0, quantidade: 5 }),
  it_('mochila', { casa: 0 }), it_('cinto', { vestido: true, vesteSlot: 'cintura' }),
  it_('elmo', { equipado: true, slot: 'cabeca' }), it_('espada', { equipado: true, slot: 'mao_d' }),
  it_('cavalo', { montado: true, equipado: true }), it_('casa'),
];
const separar = (itens) => window.separarInventario(itens, CAT);

describe('separarInventario', () => {
  it('cada item aparece uma vez só, no lugar dele', () => {
    const p = separar(ITENS);
    expect(p.emUso.map((i) => i.slug)).toEqual(['espada', 'elmo', 'cinto']);      // mãos, cabeça … cintura
    expect(p.recipientes.map((r) => [r.inst.slug, r.casas, r.filhos.map((f) => f.slug)]))
      .toEqual([['cinto', 3, ['racao']], ['mochila', 15, ['corda']], ['casa', 14, []]]);   // o vestido vem antes; o imóvel mostra as 14 casas (27/12/2026)
    expect(p.soltos).toEqual([]);
    expect(p.blocos.map((b) => [b.chave, b.itens.map((i) => i.slug)]))
      .toEqual([['animais', ['cavalo']]]);                                        // montado segue no bloco; a Casa virou seção de recipiente
  });
  it('a mochila dentro do alforje também mostra o que guarda (dado antigo do Nihil)', () => {
    const p = separar([it_('mochila', { vestido: true }), it_('cinto', { containerId: 'mochila', casa: 0 }), it_('racao', { containerId: 'cinto', casa: 0 })]);
    expect(p.recipientes.map((r) => [r.inst.slug, r.filhos.map((f) => f.slug)])).toEqual([['mochila', ['cinto']], ['cinto', ['racao']]]);
    // Um dentro do outro em círculo não trava a tela.
    expect(separar([it_('mochila'), it_('cinto', { containerId: 'cinto' })]).recipientes.length).toBe(1);
  });
  it('o que sobrou solto não some da tela', () => {
    expect(separar([it_('corda')]).soltos.map((i) => i.slug)).toEqual(['corda']);
    expect(separar(null)).toEqual({ emUso: [], recipientes: [], soltos: [], blocos: [] });
  });
});

describe('ajustarJanela — a maior casa que cabe sem rolar', () => {
  const PESADO = [9, 9, 9, 9, 6, 3, 3, 3, 1, 1, 1];                            // o maior conjunto do banco em 23/12/2026
  it('o maior conjunto fica com casas grandes em 1920 × 1080, e ainda cabe num notebook', () => {
    expect(window.ajustarJanela({ larguraMax: 1638, altura: 790, secoes: PESADO }).casa).toBeGreaterThanOrEqual(80);
    expect(window.ajustarJanela({ larguraMax: 1298, altura: 511, secoes: PESADO }).casa).toBeGreaterThan(44);
  });
  /* 27/12/2026: cada recipiente na largura exata das casas dele. A última da
     fileira ia até a borda (usuário: "parece que o frasco está ocupando 4
     espaços"), e o mínimo de duas também saiu ('O item "frasco" só possui 1
     casa, mas no inventário ele está ocupando 2'). */
  it('a janela fecha na grade: nenhuma fileira passa das colunas, cada recipiente na sua largura, e nenhuma seção se perde', () => {
    [[1638, 790], [1298, 511], [718, 920]].forEach(([larguraMax, altura]) => [PESADO, [9, 9, 9, 3, 3, 1, 1, 1, 1], [6], [15, 1]].forEach((secoes) => {
      const r = window.ajustarJanela({ larguraMax, altura, secoes });
      r.fileiras.forEach((x) => expect(x.reduce((t, [, w]) => t + w, 0)).toBeLessThanOrEqual(r.cols));
      r.fileiras.flat().forEach(([i, w]) => expect(w).toBe(Math.min(secoes[i], r.cols)));
      expect(r.fileiras.flat().map(([i]) => i).sort((a, b) => a - b)).toEqual(secoes.map((_, i) => i));
      expect(r.largura).toBeLessThanOrEqual(larguraMax);
      expect(r.largura).toBe(r.larguraUso + 36 + r.cols * (r.casa + 6) - 6 + (r.rola ? 12 : 0));
    }));
  });
  /* "Você diminuiu a quantidade de colunas de 8 para 6, porque?" (usuário,
     27/12/2026): Algibeira Grande (4), dois Frascos (1) e Mochila (8) ficam em
     oito colunas, com a Mochila inteira numa linha. */
  it('o recipiente de 8 casas não quebra para a janela ficar em 6 colunas', () => {
    const r = window.ajustarJanela({ larguraMax: 1638, altura: 790, secoes: [4, 1, 1, 8] });
    expect(r.cols).toBe(8);
    expect(r.fileiras).toEqual([[[0, 4], [1, 1], [2, 1]], [[3, 8]]]);
  });
  it('com pouca coisa, a casa cheia; sem espaço, avisa que rola', () => {
    expect(window.ajustarJanela({ larguraMax: 1638, altura: 780, secoes: [6] }).casa).toBe(104);
    expect(window.ajustarJanela({ larguraMax: 700, altura: 200, secoes: PESADO })).toMatchObject({ rola: true });
    expect(window.ajustarJanela({ larguraMax: 1300, altura: 700, secoes: [] }).casa).toBe(104);
  });
});

describe('a janela', () => {
  let largura = 1366;
  beforeEach(() => {
    globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
    window.matchMedia = (q) => {
      const m = /max-width: *(\d+)/.exec(q);
      return { matches: !!m && largura <= Number(m[1]), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} };
    };
  });
  afterEach(() => { cleanup(); delete window.matchMedia; largura = 1366; });
  const montar = (props = {}) => {
    const J = window.InventarioJanela;
    return render(<div id="root"><div className="menestrel-ui"><J itens={ITENS} catalogoBySlug={CAT} lang="pt" carga={{ usado: 1, max: 10 }}
      onAbrir={() => {}} onMoverCasa={() => {}} onGuardarEm={() => {}} onClose={() => {}} {...props} /></div></div>);
  };
  const abas = () => [...document.querySelectorAll('.modal-inventario [role="tab"]')].map((t) => t.textContent.trim());

  it('o frasco com líquido mostra o líquido (02/01/2027)', () => {
    window.arteDoFrasco = vi.fn((inst, cat, todos) => (todos.some((x) => x.containerId === inst.instanceId && x.slug === 'racao') ? '/itens/frasco_azul_cheio.webp' : null));
    try {
      montar();
      expect(document.querySelector('.invj-linha[data-item="cinto"] img, [data-item="cinto"] img').getAttribute('src')).toBe('/itens/frasco_azul_cheio.webp');
    } finally { delete window.arteDoFrasco; }
  });
  it('desenha as casas do porte, e o item gravado além delas aparece numa livre', () => {
    montar();
    const mochila = document.querySelector('.invj-recipiente[data-recipiente-id="mochila"]');
    expect(mochila.querySelector('.invj-topo').textContent).toBe('Mochila1/15');
    expect(mochila.querySelectorAll('[data-slot-idx]').length).toBe(15);
    expect(mochila.querySelectorAll('.inv-card').length).toBe(1);
    // Sem aba para Imóveis e os outros: são seções da mesma janela.
    expect(abas()).toEqual([]);
    expect([...document.querySelectorAll('[data-secao]')].map((x) => [x.dataset.secao, x.querySelectorAll('.inv-card').length]).sort())
      .toEqual([['animais', 1], ['casa', 0], ['cinto', 1], ['mochila', 1]]);      // a ordem é a do encaixe nas fileiras
    /* "Os itens tipo imóveis terão 14 casas para armazenamento, porque não vejo
       os slots do imóvel do nihil?" (usuário, 27/12/2026). */
    const casa = document.querySelector('.invj-recipiente[data-recipiente-id="casa"]');
    expect(casa.querySelector('.invj-topo').textContent).toBe('Casa0/14');
    expect(casa.querySelectorAll('[data-slot-idx]').length).toBe(14);
  });
  it('a linha e o nome do recipiente abrem o item', () => {
    const onAbrir = vi.fn();
    montar({ onAbrir });
    fireEvent.click(document.querySelector('.invj-linha[data-item="elmo"]'));
    fireEvent.click(document.querySelector('.invj-recipiente[data-recipiente-id="mochila"] .invj-topo'));
    expect(onAbrir.mock.calls.map((c) => c[0])).toEqual(['elmo', 'mochila']);
  });
  it('sem nada nos blocos, a seção deles não aparece', () => {
    montar({ itens: ITENS.filter((i) => !['cavalo', 'casa'].includes(i.slug)) });
    expect([...document.querySelectorAll('[data-secao]')].map((x) => x.dataset.secao).sort()).toEqual(['cinto', 'mochila']);
  });
  it('no celular são duas abas, Em uso e Guardados, e tudo é linha', () => {
    largura = 390;
    montar();
    expect(abas()).toEqual(['Em uso', 'Guardados']);
    expect(document.querySelectorAll('.invj-uso .invj-linha').length).toBe(3);
    fireEvent.click([...document.querySelectorAll('.modal-inventario [role="tab"]')][1]);
    expect(document.querySelector('[data-slot-idx]')).toBeNull();
    expect(document.querySelector('.invj-linha[data-item="racao"]').textContent).toBe('Ração×5');
    expect(document.querySelector('[data-recipiente-id="casa"]')).toBeTruthy();
  });
});
