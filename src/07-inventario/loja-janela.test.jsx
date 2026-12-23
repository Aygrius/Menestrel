/* ============================================================
   loja-janela.test.jsx — a Loja em janela (23/12/2026)
   Vitrine: pintura, nome e preço; cabe na janela sem rolar.
   ============================================================ */
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup, fireEvent, waitFor } from '@testing-library/react';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../10-shell/shell.jsx';
import '../01-core/select-pill.jsx';
import './inventario.jsx';
import '../09-bestiario/ataques-criatura.jsx';
import '../09-bestiario/criatura-formulas.jsx';
import '../09-bestiario/conhecido-jogador.jsx';
import '../09-bestiario/catalogo-descritores.jsx';
import '../09-bestiario/catalogo-editor.jsx';
import '../09-bestiario/bestiario.jsx';
import './loja.jsx';
import { fakeSupabase } from '../test/fake-supabase.js';

const stubOriginal = globalThis.supabaseClient;
afterEach(() => { cleanup(); globalThis.supabaseClient = stubOriginal; });

const ajustar = (largura, altura, n) => window.ajustarVitrine({ largura, altura, n });
describe('ajustarVitrine — a maior pintura que cabe sem rolar', () => {
  it('a maior loja do banco (46 itens) cabe em 1920 × 1080', () => {
    const m = ajustar(1638, 797, 46);
    expect(m.rola).toBe(false);
    expect(m.pintura).toBeGreaterThanOrEqual(88);
  });
  it('o que ele escolhe cabe de verdade, na largura e na altura', () => {
    for (const [l, a] of [[1638, 980], [1638, 797], [1298, 530], [718, 930]]) {
      for (let n = 1; n <= 80; n++) {
        const m = ajustar(l, a, n);
        expect(m.cols).toBeGreaterThan(0);
        expect(m.cols * m.pintura + (m.cols - 1) * 10).toBeLessThanOrEqual(l - 36);
        if (m.rola) continue;
        const linhas = Math.ceil(n / m.cols);
        expect(linhas * (m.pintura + 80) + (linhas - 1) * 16 + 28).toBeLessThanOrEqual(a);
      }
    }
  });
  it('sem lugar, rola com pinturas grandes em vez de encolher', () => {
    expect(ajustar(1298, 530, 80)).toMatchObject({ rola: true, pintura: 112 });
  });
});

const IT = [
  { slug: 'espada', nome: 'Espada', grupo: 'Armas', valor_latao: 4200 },
  { slug: 'lenha', nome: 'Lenha', grupo: 'Itens', valor_latao: 10 },
  { slug: 'agua', nome: 'Água', grupo: 'Itens', valor_latao: 1 },
  { slug: 'moeda', nome: 'Moeda de Prata', grupo: 'Moedas', valor_latao: 100 },
];
const e = (slug, x = {}) => ({ entryId: 'e-' + slug, slug, estoque: 3, preco_latao_override: null, ...x });
function montar({ estoque, anuncios = [], historia = {}, onClose = () => {} }) {
  globalThis.supabaseClient = fakeSupabase({
    personagens: [{ id: 1, user_id: 'u1', nome: 'Aldren', inventario: { itens: [{ instanceId: 'm', slug: 'moeda', quantidade: 2 }] } }],
    itens: IT, anuncios_loja: anuncios, historias: [{ id: 9, protagonista_ids: [1], ...historia }],
    __rpc: { get_loja_pj: { ok: true, historia_id: 9, historia_titulo: 'Mesa', estoque } },
  });
  const Loja = window.LojaJogador;
  render(<div className="menestrel-ui"><Loja lang="pt" currentUserId="u1" pjIdFixo={1} onClose={onClose} /></div>);
}
const itens = () => [...document.querySelectorAll('.modal-vitrine .vitrine-item')];

describe('a vitrine', () => {
  it('mostra nome e preço; o que a bolsa não alcança fica marcado; o gratuito não tem preço', async () => {
    montar({ estoque: [e('espada'), e('lenha'), e('agua', { preco_latao_override: 0 })] });
    await waitFor(() => expect(itens().length).toBe(3));
    const [espada, lenha, agua] = itens();
    expect(espada.className).toContain('is-caro');
    expect(espada.getAttribute('aria-label')).toMatch(/^Espada, .*a bolsa não alcança$/);
    expect(lenha.className).not.toContain('is-caro');
    expect(lenha.querySelector('.vitrine-preco')).toBeTruthy();
    expect(agua.querySelector('.vitrine-preco')).toBeNull();
  });
  it('esgotado não aparece, e o anúncio do aventureiro vem no fim, com a etiqueta', async () => {
    montar({ estoque: [e('espada', { estoque: 0 }), e('lenha', { estoque: null })],
      anuncios: [{ id: 5, historia_id: 9, status: 'aberto', vendedor_user_id: 'x', vendedor_nome: 'Borin', slug: 'agua', item_nome: 'Água', quantidade: 1, preco_latao: 5, item: {} }] });
    await waitFor(() => expect(itens().length).toBe(2));
    expect(itens().map((x) => !!x.querySelector('.vitrine-tag'))).toEqual([false, true]);
  });
  it('o clique abre a compra por cima, e o X fecha só a Loja', async () => {
    let fechou = 0;
    montar({ estoque: [e('lenha')], onClose: () => { fechou++; } });
    await waitFor(() => expect(itens().length).toBe(1));
    fireEvent.click(itens()[0]);
    await waitFor(() => expect(document.querySelectorAll('.ms-modal').length).toBe(2));
    expect(fechou).toBe(0);
    fireEvent.click(document.querySelector('.modal-vitrine .ms-close'));
    expect(fechou).toBe(1);
  });
  it('fecha a vitrine enquanto o Mestre edita, e avisa quando não há nada', async () => {
    montar({ estoque: [e('lenha')], historia: { estoque_loja: { editando_em: new Date().toISOString() } } });
    await waitFor(() => expect(document.querySelector('.loja-warn-empty')?.textContent).toMatch(/está fechada/));
    expect(itens().length).toBe(0);
    cleanup();
    montar({ estoque: [] });
    await waitFor(() => expect(document.querySelector('.loja-warn-empty')?.textContent).toMatch(/ainda não disponibilizou/));
  });
});
