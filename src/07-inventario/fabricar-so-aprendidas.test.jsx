/* ============================================================
   fabricar-so-aprendidas.test.jsx — a bancada é o caderno do personagem
   ============================================================
   Pedidos do usuário:
     31/10/2026: "Porque está aparecendo todas as receitas para o personagem
       se ele não aprendeu?" — só as receitas de personagens.receitas_aprendidas.
     02/11/2026: "Não precisamos de uma página 'fabricar', pois ao clicar na
       atividade fabricar, ao lado deve aparecer as receitas que o personagem
       sabe, e escolher uma para iniciar a atividade. Não será possível
       iniciar a atividade sem selecionar a receita."
     30/12/2026: 'Remova completamente o sistema de "receitas"' — sem receita
       aprendida, a lista do modal é a do ofício: o que as habilidades do
       personagem deixam tentar.
   ============================================================ */
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../01-core/clima-desgaste.jsx';
import '../01-core/fabricacao.jsx';
import '../10-shell/shell.jsx';
import './inventario.jsx';
import './fabricar.jsx';
import '../11-ficha/paginas-ficha.jsx';

// A grade mede o espaço (useGridDimensions); o jsdom não tem ResizeObserver.
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
}
// O painel só aparece na tela larga (matchMedia ≥ 1180px).
window.matchMedia = window.matchMedia || ((q) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {} }));

afterEach(cleanup);

const CAT = {
  anel_de_cobre: { slug: 'anel_de_cobre', nome: 'Anel de Cobre', grupo: 'Joias' },
  avambraco: { slug: 'avambraco', nome: 'Avambraço', grupo: 'Armaduras' },
  cobre: { slug: 'cobre', nome: 'Cobre', grupo: 'Materiais' },
};
const RECEITAS = [
  { resultado_slug: 'anel_de_cobre', habilidade_key: 'metalurgia', dificuldade: 'D', materiais: [{ slug: 'cobre', qtd: 1 }] },
  { resultado_slug: 'avambraco', habilidade_key: 'metalurgia', dificuldade: 'D', materiais: [{ slug: 'cobre', qtd: 5 }] },
];

// Desde 29/11/2026 a bancada mora no modal de Fabricar (FichaAtividadesMenu):
// as pílulas são a BancadaReceitas, e o que trava o Fabricar é bancadaDoPersonagem.
const montar = (habs, sel = null) => render(
  <window.BancadaReceitas lang="pt" receitas={RECEITAS} catalogoBySlug={CAT}
    itens={[]} pjHabilidades={habs} habsByKey={{}} receitaSel={sel} onSel={() => {}} />,
);
const receitas = () => Array.from(document.querySelectorAll('button[data-receita]')).map((b) => b.dataset.receita);
const bancada = (habs, sel) => window.bancadaDoPersonagem(
  { receitas: RECEITAS, catalogoBySlug: CAT, itens: [], pjHabilidades: habs, en: false }, sel);

describe('a atividade Fabricar mostra o que o ofício do personagem alcança', () => {
  it('sem a habilidade, nenhuma', () => {
    montar({});
    expect(receitas()).toEqual([]);
  });

  it('com a habilidade, todas as dela — sem receita para aprender', () => {
    montar({ metalurgia: 1 });
    expect(receitas()).toEqual(['anel_de_cobre', 'avambraco']);
  });
});

describe('não se fabrica sem escolher a receita', () => {
  it('sem receita escolhida, o Fabricar está travado', () => {
    expect(bancada({ metalurgia: 1 }, null).trava).toBe('Escolha uma receita primeiro.');
  });
  it('sem habilidade de ofício, também', () => {
    expect(bancada({}, null).trava).toBe('Nenhuma habilidade de ofício.');
  });
});
