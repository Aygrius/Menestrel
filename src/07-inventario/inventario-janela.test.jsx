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
  { slug: 'casa', nome: 'Casa', grupo: 'Propriedades', tipo: 'S', armazena: 900 },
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
      .toEqual([['cinto', 3, ['racao']], ['mochila', 15, ['corda']]]);            // o vestido vem antes
    expect(p.soltos).toEqual([]);
    expect(p.blocos.map((b) => [b.chave, b.itens.map((i) => i.slug)]))
      .toEqual([['animais', ['cavalo']], ['imoveis', ['casa']]]);                 // montado segue no bloco; a Casa não é bolsa
  });
  it('o que sobrou solto não some da tela', () => {
    expect(separar([it_('corda')]).soltos.map((i) => i.slug)).toEqual(['corda']);
    expect(separar(null)).toEqual({ emUso: [], recipientes: [], soltos: [], blocos: [] });
  });
});

describe('ajustarJanela — a maior imagem que cabe sem rolar', () => {
  const PESADO = { emUso: 31, secoes: [9, 9, 9, 3, 3, 1, 1, 1, 1] };             // o maior inventário do banco em 23/12/2026
  const cabe = (o, r) => Math.ceil(o.emUso / r.colunasUso) * (r.pintura + 7) + 62 <= o.altura;
  it('o maior inventário cabe em 1920 × 1080 com casas de 80px para cima', () => {
    const o = { largura: 1638, altura: 780, ...PESADO }, r = window.ajustarJanela(o);
    expect(cabe(o, r)).toBe(true);
    expect(r.casa).toBeGreaterThanOrEqual(80);
    expect(r.pintura).toBeGreaterThanOrEqual(48);
  });
  it('caber vem antes de tamanho: num notebook ele divide o Em uso em vez de rolar', () => {
    const o = { largura: 1298, altura: 511, ...PESADO };
    expect(cabe(o, window.ajustarJanela(o))).toBe(true);
  });
  it('com pouca coisa, tudo no tamanho cheio; sem espaço, para no mínimo', () => {
    expect(window.ajustarJanela({ largura: 1638, altura: 780, emUso: 4, secoes: [6] })).toMatchObject({ colunasUso: 1, pintura: 56, casa: 104 });
    expect(window.ajustarJanela({ largura: 700, altura: 200, ...PESADO })).toMatchObject({ pintura: 32, casa: 44 });
    expect(window.ajustarJanela({ largura: 1300, altura: 700, emUso: 0, secoes: [] }).colunasUso).toBe(1);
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

  it('desenha as casas do porte, e o item gravado além delas aparece numa livre', () => {
    montar();
    const mochila = document.querySelector('.invj-recipiente[data-recipiente-id="mochila"]');
    expect(mochila.querySelector('.invj-topo').textContent).toBe('Mochila1/15');
    expect(mochila.querySelectorAll('[data-slot-idx]').length).toBe(15);
    expect(mochila.querySelectorAll('.inv-card').length).toBe(1);
    // Sem aba para Imóveis e os outros: são seções da mesma janela.
    expect(abas()).toEqual([]);
    expect([...document.querySelectorAll('[data-secao]')].map((x) => [x.dataset.secao, x.querySelectorAll('.inv-card').length]))
      .toEqual([['cinto', 1], ['mochila', 1], ['animais', 1], ['imoveis', 1]]);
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
    expect([...document.querySelectorAll('[data-secao]')].map((x) => x.dataset.secao)).toEqual(['cinto', 'mochila']);
  });
  it('no celular são duas abas, Em uso e Guardados, e tudo é linha', () => {
    largura = 390;
    montar();
    expect(abas()).toEqual(['Em uso', 'Guardados']);
    expect(document.querySelectorAll('.invj-uso .invj-linha').length).toBe(3);
    fireEvent.click([...document.querySelectorAll('.modal-inventario [role="tab"]')][1]);
    expect(document.querySelector('[data-slot-idx]')).toBeNull();
    expect(document.querySelector('.invj-linha[data-item="racao"]').textContent).toBe('Ração×5');
    expect(document.querySelector('.invj-linha[data-item="casa"]')).toBeTruthy();
  });
});
