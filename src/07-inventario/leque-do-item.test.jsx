/* ============================================================
   leque-do-item.test.jsx — clicar num item abre o leque
   ============================================================
   "Você pode criar uma animação que ao clicar em um item, abre vários
   círculos ao redor do item com as opções do item" · "Ficou muito bom, pode
   aplicar." · "tem que funcionar sempre que clicar nos itens. Seja no
   inventário, na loja, na ficha." (usuário, 30/10/2026)

   O leque não recalcula as ações: é a DetalhesItemModal em modo leque. Aqui
   se trava o que o clique faz: abre bolhas (não a janela), Detalhes abre a
   janela, as que pedem escolha abrem a janela já na etapa, e o ângulo das
   bolhas cabe na tela.
   ============================================================ */
import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import { render, cleanup, waitFor, screen, fireEvent } from '@testing-library/react';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../10-shell/shell.jsx';
import '../01-core/select-pill.jsx';
import '../07-inventario/inventario.jsx';
import '../09-bestiario/ataques-criatura.jsx';
import '../09-bestiario/criatura-formulas.jsx';
import '../09-bestiario/conhecido-jogador.jsx';
import '../09-bestiario/catalogo-descritores.jsx';
import '../09-bestiario/catalogo-editor.jsx';
import '../09-bestiario/bestiario.jsx';
import { fakeSupabase } from '../test/fake-supabase.js';

window.UI = { ...window.UI, Input: (props) => <input {...props} /> };
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
}

let InventarioList;
beforeAll(() => { InventarioList = window.InventarioList; });
const stubOriginal = globalThis.supabaseClient;
afterEach(() => { cleanup(); globalThis.supabaseClient = stubOriginal; document.body.classList.remove('inv-leque-aberto'); });

const USER = 'user-1';
const PJ_ID = 64;
const CATALOGO = [{ slug: 'pocao', nome: 'Poção', grupo: 'Consumíveis', ocupa: 1 }];

function montar(quantidade) {
  globalThis.supabaseClient = fakeSupabase({
    personagens: [{
      id: PJ_ID, user_id: USER, nome: 'Yuldrous', raca: 'Humano', profissao: 'Guerreiro', forca_base: 3, fisico_base: 3,
      inventario: {
        moedas: { ouro: 0, prata: 0, cobre: 0, latao: 0 },
        itens: [{ instanceId: 'p1', slug: 'pocao', quantidade, equipado: false, slot: null, vestido: false, containerId: null }],
      },
      estado_atual: {},
    }],
    itens: CATALOGO,
    historias: [{ id: 9, protagonista_ids: [PJ_ID] }],
    __authUserId: USER,
    __rpc: { get_pjs_historia: [], get_loja_pj: { ok: true, historia_titulo: 'Mesa' } },
  });
  return render(
    <InventarioList ac={{}} lang="pt" currentUserId={USER} pjIdFixo={PJ_ID}
      maximos={{ ef: 20, eh: 14, ka: 0, ar: 0 }} />
  );
}

const bolha = (chave) => document.querySelector(`[data-acao-leque="${chave}"]`);

/* O CLIQUE ABRE A JANELA (06/12/2026, usuário: "No menu loja/inventário, não
   teremos mais a visualização lateral direita, ao clicar deve abrir um modal
   com as opções em forma de botão, assim como o texto, descrição,
   características, etc."). O leque saiu do inventário. */
describe('o clique no item do inventário', () => {
  const abrir = async (container) => {
    await waitFor(() => expect(container.querySelector('.inv-grid-wrap .inv-card')).toBeTruthy());
    fireEvent.click(container.querySelector('.inv-grid-wrap .inv-card'));
  };
  it('abre a janela do item, e não o leque', async () => {
    const { container } = montar(3);
    await abrir(container);
    await screen.findByText('Poção');
    expect(document.querySelector('.inv-leque-roda')).toBeNull();
  });
  it('a janela traz as ações em botões, com Descartar por último', async () => {
    const { container } = montar(3);
    await abrir(container);
    await screen.findByText('Poção');
    const chaves = [...document.querySelectorAll('[role="dialog"] [data-acao]')].map((b) => b.dataset.acao);
    expect(chaves).toContain('descartar');
    expect(chaves[chaves.length - 1]).toBe('descartar');
  });
});

describe('lequeAngulos', () => {
  const ang = (...a) => window.lequeAngulos(...a);

  it('com muitas ações, a roda inteira, começando no alto', () => {
    const a = ang(9, 500, 400, 1000, 800);
    expect(a).toHaveLength(9);
    expect(a[0]).toBe(-90);
  });

  it('com poucas, longe das bordas, o leque abre para cima', () => {
    const a = ang(3, 500, 400, 1000, 800);
    const meio = (a[0] + a[2]) / 2;
    expect(meio).toBe(-90);
  });

  it('colado na borda de cima, o leque vira para baixo e cabe na tela', () => {
    const a = ang(4, 500, 30, 1000, 800);
    for (const g of a) {
      const y = 30 + Math.sin(g * Math.PI / 180) * 68;
      expect(y).toBeGreaterThan(0);
    }
  });
});

/* A peça com Sagração é mágica (30/10/2026, usuário: "Itens alvos da magia
   sagração ou que tenham bônus +1, +3, etc também são mágicos
   automaticamente, remover o campo mágico remove o bônus."). */
describe('itemEhMagico', () => {
  const m = (...a) => window.itemEhMagico(...a);
  it('o catálogo decide o item comum', () => {
    expect(m({ magico: true }, {})).toBe(true);
    expect(m({ magico: false }, {})).toBe(false);
  });
  it('bônus de Sagração torna a peça mágica, e voltar a 0 tira', () => {
    expect(m({ magico: false }, { bonus: 3 })).toBe(true);
    expect(m({ magico: false }, { bonus: 0 })).toBe(false);
    expect(m({ magico: false }, {})).toBe(false);
  });
});

/* O BAÚ TEM 80 CASAS, FIXAS (30/10/2026, usuário: "O inventário do
   personagem deve ter 80 casas fixas no máximo"). */
describe('o baú', () => {
  /* 06/12/2026: o baú com 70 (10 × 7) e três blocos de 7 — Animais, Imóveis
     e Transportes —, uma casa por linha. */
  it('o baú tem 70 casas e cada bloco tem 7', async () => {
    const { container } = montar(1);
    await waitFor(() => expect(container.querySelector('.inv-grid-wrap .inv-card')).toBeTruthy());
    expect(container.querySelectorAll('.inv-baus > .inv-bag-grid--slots:not(.inv-bloco) > [data-slot-idx]').length).toBe(70);
    const blocos = [...container.querySelectorAll('.inv-bloco')];
    expect(blocos.map((b) => b.getAttribute('data-bloco'))).toEqual(['animais', 'imoveis', 'transportes', 'instrumentos']);
    blocos.forEach((b) => expect(b.querySelectorAll(':scope > [data-slot-idx]').length).toBe(7));
    expect(container.querySelector('.inv-bloco .ti')).toBeNull();
  });
});

/* 31/12/2026, usuário: "Ao clicar sobre um item da ficha, e abrir o leque de
   opções, dê a opção de descartar o item." O corte de 09/12 saiu. */
describe('Descartar no leque da ficha', () => {
  it('a ação de descartar não depende mais do contexto', async () => {
    const fs = await import('node:fs');
    const fonte = fs.readFileSync('src/07-inventario/inventario.jsx', 'utf8');
    expect(fonte).not.toMatch(/contexto !== 'ficha' && \{\r?\n\s+chave: 'descartar'/);
    expect(fonte).toMatch(/\{\r?\n\s+chave: 'descartar', icone: 'ti-trash', perigo: true/);
  });
});
