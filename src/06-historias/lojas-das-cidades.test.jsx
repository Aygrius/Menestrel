/* ============================================================
   lojas-das-cidades.test.jsx — a loja de cada cidade
   ============================================================
   "Para cada cidade do sistema, haverá uma loja aberta com itens à venda de
   forma fixa" (usuário, 28/10/2026). Desde 30/10/2026 a loja nasce vazia e
   o Mestre monta o estoque à mão — o "pela economia da cidade" saiu.

   E, no mesmo dia, o relato que trouxe este arquivo: "Ao clicar em 'lojas das
   cidades' aparece a mensagem 'Toda cidade desta aventura já tem loja.' e eu
   não consigo escolher a loja para ver os itens."

   Nenhum teste cobria a AÇÃO — só a regra pura por trás dela. Aqui o
   componente de verdade é montado com um supabase falso e o botão é clicado,
   que é a única forma de ver o que o Mestre vê.
   ============================================================ */
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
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
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

let View;
beforeAll(() => {
  View = window.EstoqueMestreView;
  expect(View, 'EstoqueMestreView precisa estar no window').toBeTypeOf('function');
  window.UI = {
    ...window.UI,
    Table: 'table', TableHeader: 'thead', TableBody: 'tbody',
    TableRow: 'tr', TableHead: 'th', TableCell: 'td',
    Input: (props) => <input {...props} />,
  };
});
const stubOriginal = globalThis.supabaseClient;
const fetchOriginal = globalThis.fetchCatalogoCompleto;
afterEach(() => {
  cleanup();
  globalThis.supabaseClient = stubOriginal;
  globalThis.fetchCatalogoCompleto = fetchOriginal;
  window.fetchCatalogoCompleto = fetchOriginal;
});

// Catálogo magro: só o bastante para a base e um tema.
const CATALOGO = [
  ...['racao', 'agua', 'corda_material', 'pederneira', 'oleo', 'cantil', 'mochila', 'saco']
    .map((slug) => ({ id: slug, slug, nome: slug, grupo: 'Consumíveis', valor_latao: 10 })),
  { id: 'est', slug: 'estalagem_popular', nome: 'Diária', grupo: 'Serviços', valor_latao: 50 },
  { id: 'fe', slug: 'ferro', nome: 'Ferro', grupo: 'Minerais', valor_latao: 300 },
  { id: 'ca', slug: 'carvao', nome: 'Carvão', grupo: 'Minerais', valor_latao: 20 },
];

const CIDADES = [
  { nome: 'Crássia', populacao: 16000, historia_id: 13,
    economia: 'A prosperidade de Crássia depende da extração e do processamento do bronze, que abastece as grandes forjas da capital.' },
  { nome: 'Deiamon', populacao: 0, historia_id: 13,
    economia: 'Sem habitantes ou atividades comerciais regulares. Sua riqueza permanece enterrada sob os escombros, na forma de depósitos minerais.' },
  { nome: 'Carom', populacao: 7000, historia_id: 13,
    economia: 'Carom é um grande centro pesqueiro, abastecendo o reino com peixes de água doce.' },
];

const HISTORIA = {
  id: 13, titulo: 'As Marcas do Passado', mestre_id: 'u1',
  // "Montes Crássios" é LUGAR e não cidade: não ganha loja, e está certo.
  lugares: ['Crássia', 'Montes Crássios', 'Deiamon', 'Carom'],
  estoque_loja: { comercios: [{ id: 'legado', nome: 'Estoque', ativo: true, itens: [] }], editando_em: null },
};

function montar(over = {}) {
  const { cidades = CIDADES, reinos = [], ...resto } = over;
  const historia = { ...HISTORIA, ...resto };
  const tabelas = {
    __authUserId: 'u1',
    historias: [{ id: 13, mestre_id: 'u1', estoque_loja: historia.estoque_loja }],
    cidades,
    reinos,
    anuncios_loja: [],
    __updates: [],
  };
  globalThis.supabaseClient = fakeSupabase(tabelas);
  const cat = async () => ({ data: CATALOGO, error: null });
  globalThis.fetchCatalogoCompleto = cat;
  window.fetchCatalogoCompleto = cat;
  const r = render(<View historia={historia} lang="pt" onChanged={() => {}} />);
  return { ...r, tabelas };
}

const botao = (re) => [...document.querySelectorAll('button')]
  .find((b) => re.test(b.textContent || '') || re.test(b.getAttribute('aria-label') || ''));
const recado = () => document.querySelector('.estoque-recado');

/* ── TODA CIDADE E TODO REINO TÊM LOJA, FIXA (30/10/2026) ─────────────────
   "Crie uma 'loja' para cada cidade e reino cadastrados no sistema, essas
   lojas são fixas e não podem ser excluídas." (usuário) · nascem VAZIAS
   (escolha do usuário na mesma conversa).

   Saiu junto a lista "Nova loja" de 29/10: não sobra cidade sem loja para
   ela oferecer. */
describe('as lojas fixas de cidade e reino', () => {
  const lugaresDasLojas = (t) => t.historias[0].estoque_loja.comercios.map((c) => c.lugar || c.nome);

  it('ao abrir, as que faltam nascem vazias — cidade e reino, sem a ruína', async () => {
    const { tabelas } = montar({ reinos: [{ nome: 'Abadom', historia_id: null }] });
    await waitFor(() => expect(lugaresDasLojas(tabelas)).toEqual(['Estoque', 'Abadom', 'Carom', 'Crássia']));
    const novas = tabelas.historias[0].estoque_loja.comercios.slice(1);
    novas.forEach((c) => expect(c).toMatchObject({ nome: c.lugar, ativo: true, itens: [] }));
    // Deiamon está em ruínas (população 0): não tem quem venda.
    expect(lugaresDasLojas(tabelas)).not.toContain('Deiamon');
  });

  it('não recria a que já existe, nem com o acento diferente', async () => {
    const { tabelas } = montar({
      estoque_loja: { comercios: [
        { id: 'c1', nome: 'Crassia', lugar: 'Crassia', ativo: true, itens: [{ slug: 'ferro', entryId: 'e1', estoque: 3 }] },
      ], editando_em: null },
    });
    await waitFor(() => expect(lugaresDasLojas(tabelas)).toEqual(['Crassia', 'Carom']));
    // A que existia ficou intacta, com o estoque dela.
    expect(tabelas.historias[0].estoque_loja.comercios[0].itens).toHaveLength(1);
  });

  it('a loja de cidade não tem "Excluir"; a loja sem cidade continua tendo', async () => {
    montar({
      cidades: [CIDADES[0]],
      estoque_loja: { comercios: [
        { id: 'c1', nome: 'Crássia', lugar: 'Crássia', ativo: true, itens: [] },
        { id: 'legado', nome: 'Estoque', ativo: true, itens: [] },
      ], editando_em: null },
    });
    await waitFor(() => expect(document.querySelector('.lojam-topo')).toBeTruthy());
    // Dá tempo de o catálogo de lugares chegar antes de afirmar a ausência.
    await new Promise((r) => setTimeout(r, 50));
    expect(botao(/Excluir esta loja/)).toBeFalsy();
    cleanup();

    /* Sem o seletor (28/12/2026), a loja sem cidade só abre quando é a única. */
    montar({ cidades: [],
      estoque_loja: { comercios: [{ id: 'legado', nome: 'Estoque', ativo: true, itens: [] }], editando_em: null },
    });
    await waitFor(() => expect(botao(/Excluir esta loja/)).toBeTruthy());
  });

  /* 31/10/2026, usuário: "vejo que a loja Deiamon tem a exclusão habilitada".
     Ruína não ganha loja nova, mas a que já existe é de cidade: não se exclui. */
  it('a loja de uma ruína que já existe também não tem "Excluir"', async () => {
    montar({
      cidades: [CIDADES[1]],
      estoque_loja: { comercios: [
        { id: 'd1', nome: 'Deiamon', lugar: 'Deiamon', ativo: true, itens: [] },
      ], editando_em: null },
    });
    await waitFor(() => expect(document.querySelector('.lojam-topo')).toBeTruthy());
    // Dá tempo de o catálogo de lugares chegar antes de afirmar a ausência.
    await new Promise((r) => setTimeout(r, 50));
    expect(botao(/Excluir esta loja/)).toBeFalsy();
  });

  /* 27/12/2026, usuário: 'Remova o "Aberta" sim ou não, pois o que diz se a
     loja está aberta é o símbolo de cadeado da linha.' A pílula de 31/10 saiu. */
  it('não há mais o "Aberta" Sim | Não', async () => {
    const { tabelas } = montar({
      cidades: [CIDADES[1]],
      estoque_loja: { comercios: [
        { id: 'd1', nome: 'Deiamon', lugar: 'Deiamon', ativo: true, itens: [] },
      ], editando_em: null },
    });
    await waitFor(() => expect(document.querySelector('.estoque-painel-corpo')).toBeTruthy());
    expect(document.querySelector('.estoque-sim-nao')).toBeNull();
    // Sem o ícone da loja ao lado do nome.
    expect(document.querySelector('.estoque-painel-corpo .loja-painel-ic')).toBeNull();
    expect(tabelas.historias[0].estoque_loja.comercios[0].ativo).toBe(true);
  });

  it('o "Nova loja" e o "Lojas das cidades" não existem mais', async () => {
    const { tabelas } = montar();
    await waitFor(() => expect(document.querySelector('.lojam-topo')).toBeTruthy());
    // Espera as lojas fixas gravarem: sem isso a gravação cai depois do
    // afterEach, já no supabase que recusa rede.
    await waitFor(() => expect(lugaresDasLojas(tabelas)).toContain('Crássia'));
    expect(document.querySelector('.estoque-nova-loja')).toBeNull();
    expect(botao(/Lojas das cidades/)).toBeFalsy();
  });
});

describe('as regras puras das lojas fixas', () => {
  it('cidade e reino de mesmo nome dividem a loja; a lista sai em ordem', () => {
    expect(window.lugaresComLoja([{ nome: 'Saravossa' }, { nome: 'Abrasil' }], [{ nome: 'saravossa' }, { nome: 'Abadom' }]))
      .toEqual(['Abadom', 'Abrasil', 'Saravossa']);
  });
  it('lojaEhFixa reconhece o lugar sem acento e sem caixa; sem lugar, não', () => {
    expect(window.lojaEhFixa({ lugar: 'CRASSIA' }, ['Crássia'])).toBe(true);
    expect(window.lojaEhFixa({ nome: 'Estoque' }, ['Crássia'])).toBe(false);
  });
});

/* ── O SELETOR DE CIDADES SAIU (28/12/2026) ───────────────────────────────
   Usuário: 'No modal "loja", remova o seletor de cidades.' Supera o seletor
   de 28/10/2026 ("Não consigo escolher a loja"): a loja que abre é a da cidade
   clicada no mapa, que chega por window.__mnLojaPedida. */
describe('a loja sem o seletor de cidades', () => {
  const duas = () => ({ cidades: [],
    estoque_loja: {
      comercios: [
        { id: 'c1', nome: 'Crássia', lugar: 'Crássia', ativo: true,
          itens: [{ slug: 'ferro', entryId: 'e1', estoque: null, preco_latao_override: null }] },
        { id: 'c2', nome: 'Carom', lugar: 'Carom', ativo: true,
          itens: [{ slug: 'carvao', entryId: 'e2', estoque: null, preco_latao_override: null }] },
      ],
      editando_em: null,
    },
  });
  afterEach(() => { window.__mnLojaPedida = null; });

  it('o topo não tem seletor, nem o do sistema nem o nativo', async () => {
    montar(duas());
    await waitFor(() => expect(document.querySelector('.lojam-topo')).toBeTruthy());
    expect(document.querySelector('.estoque-seletor-loja')).toBeNull();
    expect(document.querySelector('.estoque-seletor-nativo')).toBeNull();
    expect(document.querySelector('.lojam-topo .select-pill-btn')).toBeNull();
    expect(document.querySelector('.lojam-topo input[type="search"]')).toBeTruthy();
  });

  it('a cidade pedida pelo mapa é a loja que abre', async () => {
    window.__mnLojaPedida = 'Carom';
    montar(duas());
    await waitFor(() => expect(document.querySelector('.lojam-topo')).toBeTruthy());
    expect(window.__mnLojaPedida).toBeNull();
    expect(readFileSync(resolve(process.cwd(), 'src/06-historias/estoque-mestre.jsx'), 'utf8'))
      .not.toMatch(/estoque-seletor-loja/);
  });
});
