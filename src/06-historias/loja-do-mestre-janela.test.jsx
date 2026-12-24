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

function montar({ pequena = false, itens = 12 } = {}) {
  window.UI = { ...window.UI, Input: (p) => <input {...p} /> };
  window.matchMedia = (q) => ({ matches: pequena && /899/.test(q), addEventListener() {}, removeEventListener() {} });
  window.useInvalidar = () => () => {};
  const cat = [{ id: 'es', slug: 'espada', nome: 'Espada', grupo: 'Armas', valor_latao: 400 }, { id: 'to', slug: 'tocha', nome: 'Tocha', grupo: 'Itens', valor_latao: 2 }];
  globalThis.fetchCatalogoCompleto = window.fetchCatalogoCompleto = async () => ({ data: cat, error: null });
  const tabelas = {
    __authUserId: 'u1', cidades: [], reinos: [], anuncios_loja: [], __updates: [],
    historias: [{ id: 13, mestre_id: 'u1', data_jogo_atual: { local: 'Crássia' }, estoque_loja: { editando_em: null, comercios: [
      { id: 'c1', nome: 'Crássia', lugar: 'Crássia', ativo: true, itens: Array.from({ length: itens }, (_, i) => ({ entryId: 'e' + i, slug: 'espada', estoque: 3, preco_latao_override: null })) }] } }],
  };
  globalThis.supabaseClient = fakeSupabase(tabelas);
  const onClose = vi.fn();
  render(<window.LojaDoMestre historiaId={13} lang="pt" onClose={onClose} />);
  return { tabelas, onClose, itens: () => tabelas.historias[0].estoque_loja.comercios[0].itens };
}
const pronta = () => waitFor(() => expect(document.querySelectorAll('.loja-casa').length).toBeGreaterThan(0));
const botao = (re) => [...document.querySelectorAll('button')].find((b) => re.test(b.textContent));

describe('o tamanho das casas', () => {
  it('cabe sem rolar e nunca passa da largura', () => {
    for (const [largura, altura] of [[1298, 950], [1000, 676], [1298, 800]]) {
      const m = ajustarEstoque({ largura, altura, linhas: 5 });
      expect(m.rola).toBe(false);
      expect(28 + 5 * (m.pintura + 73) + 4 * 10).toBeLessThanOrEqual(altura);
      expect(36 + 38 + 10 * m.casa + 9 * 6).toBeLessThanOrEqual(largura);
      expect(m.pintura).toBeLessThanOrEqual(m.casa);
    }
  });
  it('loja grande demais rola, com a pintura legível', () => {
    expect(ajustarEstoque({ largura: 1000, altura: 676, linhas: 12 })).toMatchObject({ rola: true, pintura: 64 });
  });
});

describe('a janela', () => {
  it('abre com nome, quantidade e preço em cada casa, e fecha no X', async () => {
    const { onClose } = montar();
    await pronta();
    expect(document.querySelector('.ms-modal.modal-loja-mestre')).toBeTruthy();
    const casa = document.querySelector('.loja-casa');
    expect(casa.querySelector('.lojam-nome').textContent).toBe('Espada');
    expect(casa.querySelector('.lojam-qtd').textContent).toBe('3');
    expect(casa.getAttribute('aria-label')).toMatch(/^Espada, 3, /);
    fireEvent.click(document.querySelector('.ms-close'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Aberta e Propostas continuam à vista com um item escolhido', async () => {
    montar();
    await pronta();
    fireEvent.click(document.querySelector('.loja-casa'));
    await waitFor(() => expect(document.querySelector('.lojam-lado .loja-painel-nome').textContent).toBe('Espada'));
    expect(document.querySelector('.lojam-lado .estoque-sim-nao')).toBeTruthy();
    fireEvent.click(botao(/^\s*Propostas/));
    await waitFor(() => expect(document.querySelector('.estoque-props')).toBeTruthy());
    fireEvent.click(botao(/Voltar à loja/));
    await pronta();
  });

  it('em tela pequena, uma seção por fileira e o item numa janela por cima', async () => {
    const { itens } = montar({ pequena: true });
    await pronta();
    expect([...document.querySelectorAll('.lojam-secao-topo')].map((x) => x.textContent.trim())).toEqual(['Itens 1–10Aberta', 'Itens 11–20Aberta']);
    fireEvent.click(document.querySelector('.loja-casa'));
    await waitFor(() => expect(document.querySelector('.modal-loja-item')).toBeTruthy());
    fireEvent.click(botao(/Tirar da loja/));
    await waitFor(() => expect(itens().length).toBe(11));
    await waitFor(() => expect(document.querySelector('.modal-loja-item')).toBeFalsy());
  });
});
