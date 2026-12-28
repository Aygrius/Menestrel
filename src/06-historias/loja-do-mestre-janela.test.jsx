/* ============================================================
   loja-do-mestre-janela.test.jsx — a Loja do Mestre em janela
   ============================================================
   Pedido do usuário (23/12/2026): 'A página "loja mesa" precisa de uma
   reformulação, para ser também um modal para o mestre controlar os itens da
   loja.' Substitui o teste das oito fileiras fixas (04/11/2026).
   ============================================================ */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, cleanup, waitFor, fireEvent } from '@testing-library/react';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/select-pill.jsx';
import '../01-core/game-data.jsx';
import '../10-shell/shell.jsx';
import '../07-inventario/inventario.jsx';
import './historias.jsx';
import './estoque-mestre.jsx';
import { fakeSupabase } from '../test/fake-supabase.js';

const { ajustarEstoque } = window;
const antes = { sb: globalThis.supabaseClient, cat: globalThis.fetchCatalogoCompleto, mm: window.matchMedia, inv: window.useInvalidar };
afterEach(() => {
  cleanup();
  globalThis.supabaseClient = antes.sb;
  globalThis.fetchCatalogoCompleto = window.fetchCatalogoCompleto = antes.cat;
  window.matchMedia = antes.mm; window.useInvalidar = antes.inv;
});

function montar({ pequena = false, itens = 12, anuncios = [] } = {}) {
  window.UI = { ...window.UI, Input: (p) => <input {...p} /> };
  window.matchMedia = (q) => ({ matches: pequena && /899/.test(q), addEventListener() {}, removeEventListener() {} });
  window.useInvalidar = () => () => {};
  const cat = [{ id: 'es', slug: 'espada', nome: 'Espada', grupo: 'Armas', valor_latao: 400 }, { id: 'to', slug: 'tocha', nome: 'Tocha', grupo: 'Itens', valor_latao: 2 }];
  globalThis.fetchCatalogoCompleto = window.fetchCatalogoCompleto = async () => ({ data: cat, error: null });
  const tabelas = {
    __authUserId: 'u1', cidades: [], reinos: [], anuncios_loja: anuncios, __updates: [],
    historias: [{ id: 13, mestre_id: 'u1', data_jogo_atual: { local: 'Crássia' }, estoque_loja: { editando_em: null, comercios: [
      { id: 'c1', nome: 'Crássia', lugar: 'Crássia', ativo: true, itens: Array.from({ length: itens }, (_, i) => ({ entryId: 'e' + i, slug: 'espada', estoque: 3, preco_latao_override: null })) }] } }],
  };
  globalThis.supabaseClient = fakeSupabase(tabelas);
  const onClose = vi.fn();
  render(<window.LojaDoMestre historiaId={13} lang="pt" onClose={onClose} />);
  return { tabelas, onClose, itens: () => tabelas.historias[0].estoque_loja.comercios[0].itens };
}
/* 27/12/2026: a loja só grava no Salvar do topo. */
const salvarLoja = async () => {
  const b = await waitFor(() => { const x = document.querySelector('.lojam-salvar'); expect(x && !x.disabled).toBe(true); return x; });
  fireEvent.click(b);
};
const pronta = () => waitFor(() => expect(document.querySelectorAll('.loja-casa').length).toBeGreaterThan(0));
const botao = (re) => [...document.querySelectorAll('button')].find((b) => re.test(b.textContent));

describe('o tamanho das casas', () => {
  it('cabe sem rolar e nunca passa da largura', () => {
    for (const [largura, altura] of [[1298, 950], [1000, 676], [1298, 800]]) {
      const m = ajustarEstoque({ largura, altura, linhas: 5 });
      expect(m.rola).toBe(false);
      expect(28 + 5 * m.pintura + 4 * 6).toBeLessThanOrEqual(altura);
      expect(36 + 38 + 10 * m.casa + 9 * 6).toBeLessThanOrEqual(largura);
      expect(m.pintura).toBeLessThanOrEqual(m.casa);
    }
  });
  it('loja grande demais rola, com a pintura legível', () => {
    expect(ajustarEstoque({ largura: 1000, altura: 676, linhas: 16 })).toMatchObject({ rola: true, pintura: 64 });
  });
});

describe('a janela', () => {
  /* 27/12/2026: a casa é só a pintura, com a quantidade no centro; nome e
     preço vão no balão (e no aria-label). */
  it('abre com a pintura e a quantidade em cada casa, sem texto, e fecha no X', async () => {
    const { onClose } = montar();
    await pronta();
    expect(document.querySelector('.ms-modal.modal-loja-mestre')).toBeTruthy();
    const casa = document.querySelector('.loja-casa');
    expect(casa.querySelector('.lojam-nome, .lojam-preco')).toBeNull();
    expect(casa.querySelector('.lojam-pintura .lojam-qtd').textContent).toBe('3');
    expect(casa.getAttribute('aria-label')).toMatch(/^Espada, 3, /);
    fireEvent.click(document.querySelector('.ms-close:not(.ms-acao)'));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it('as Propostas ficam na mesma janela, e o "Aberta" saiu', async () => {
    montar();
    await pronta();
    fireEvent.click(document.querySelector('.loja-casa'));
    await waitFor(() => expect(document.querySelector('.lojam-lado .loja-painel-nome').textContent).toBe('Espada'));
    expect(document.querySelector('.estoque-sim-nao')).toBeNull();
    const bloco = document.querySelector('.lojam-lado .lojam-props');
    expect(bloco.querySelector('.lojam-props-topo').textContent.trim()).toBe('Propostas');
    expect(bloco.querySelector('.lojam-props-topo .ti-scale')).toBeTruthy();
    await waitFor(() => expect(bloco.textContent).toMatch(/Nenhuma proposta\./));
  });

  it('escolher uma proposta põe a proposta no painel; escolher um item devolve o item', async () => {
    montar({ anuncios: [{ id: 'a1', historia_id: 13, status: 'proposta', slug: 'tocha', item_nome: 'Tocha', quantidade: 2, preco_latao: 3, vendedor_nome: 'Eco Sombra', lugar: 'Crássia' }] });
    await pronta();
    await waitFor(() => expect(document.querySelector('.lojam-props .estoque-prop-linha')).toBeTruthy());
    expect(document.querySelector('.lojam-props-topo .estoque-num').textContent).toBe('1');
    expect(document.querySelector('.lojam-lado > .estoque-prop-painel')).toBeNull();
    fireEvent.click(document.querySelector('.lojam-props .estoque-prop-linha'));
    await waitFor(() => expect(document.querySelector('.lojam-lado > .estoque-prop-painel .loja-painel-nome').textContent).toBe('Tocha'));
    expect(botao(/^Aceitar$/)).toBeTruthy();
    fireEvent.click(document.querySelector('.loja-casa'));
    await waitFor(() => expect(document.querySelector('.lojam-lado > .estoque-painel-corpo .loja-painel-nome').textContent).toBe('Espada'));
    expect(document.querySelector('.lojam-lado > .estoque-prop-painel')).toBeNull();
  });

  /* 27/12/2026, usuário: 'Coloque um botão no topo ao lado de "buscar" para
     salvar os itens da loja, ou seja, não terá salvamento a cada alteração.' */
  it('a mudança fica na tela até o Salvar, que grava tudo de uma vez', async () => {
    const { tabelas, itens } = montar();
    await pronta();
    const botaoSalvar = document.querySelector('.lojam-topo .lojam-salvar');
    expect(botaoSalvar.disabled).toBe(true);
    fireEvent.click(document.querySelector('.estoque-lingueta'));
    await waitFor(() => expect(document.querySelector('.estoque-lingueta.is-fechada')).toBeTruthy());
    fireEvent.click(document.querySelector('.estoque-lingueta.is-fechada'));
    await waitFor(() => expect(document.querySelector('.estoque-lingueta.is-fechada')).toBeFalsy());
    fireEvent.click(document.querySelector('.estoque-lingueta'));
    await waitFor(() => expect(document.querySelector('.estoque-lingueta.is-fechada')).toBeTruthy());
    expect(tabelas.historias[0].estoque_loja.comercios[0].fileiras).toBeUndefined();
    await salvarLoja();
    await waitFor(() => expect(tabelas.historias[0].estoque_loja.comercios[0].fileiras).toEqual([false]));
    expect(itens().length).toBe(12);
    await waitFor(() => expect(document.querySelector('.lojam-salvar').disabled).toBe(true));
  });

  it('em tela pequena, uma seção por fileira e o item numa janela por cima', async () => {
    const { itens } = montar({ pequena: true });
    await pronta();
    expect([...document.querySelectorAll('.lojam-secao-topo')].map((x) => x.textContent.trim())).toEqual(['Itens 1–10Aberta', 'Itens 11–20Aberta']);
    fireEvent.click(document.querySelector('.loja-casa'));
    await waitFor(() => expect(document.querySelector('.modal-loja-item')).toBeTruthy());
    fireEvent.click(botao(/Tirar da loja/));
    await salvarLoja();
    await waitFor(() => expect(itens().length).toBe(11));
    await waitFor(() => expect(document.querySelector('.modal-loja-item')).toBeFalsy());
  });
});
