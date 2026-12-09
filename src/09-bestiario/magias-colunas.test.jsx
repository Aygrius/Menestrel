/* ============================================================
   magias-colunas.test.jsx — Evocação, Alcance e Duração da magia
   ============================================================
   22/10/2026: "Na tabela de magias, adicione a coluna evocação, alcance e
   duração." O alcance sai abreviado como na janela da magia ("20 metros" →
   "20 m").

   03/12/2026: os cartões viraram a linha da Nova batalha (custo + nome).
   15/11/2026: o Compêndio ficou igual à Ambientação (cartões, sem tabela).
   Os três valores moram na segunda linha do cartão, nesta ordem, e o que
   está vazio simplesmente não aparece. A primeira linha é classe e tipo.

   05/12/2026: a tabela do Compêndio ("Troque pelo artifact.") — os três
   valores voltam a ser colunas, com Classe e o custo de aprender.
   ============================================================ */
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../10-shell/shell.jsx';
import './ataques-criatura.jsx';
import './criatura-formulas.jsx';
import './conhecido-jogador.jsx';
import './catalogo-descritores.jsx';
import './catalogo-editor.jsx';
import './bestiario.jsx';
import { linhaEmQualquerGrupo } from '../test/compendio-tabela.js';

const MAGIAS = [
  { id: 1, key: 'bola', nome: 'Bola de Fogo', custo: 2, tipo: 'Básica', evocacao: '10 rodadas', alcance: '20 metros', duracao: 'Instantânea' },
  { id: 2, key: 'cura', nome: 'Cura', tipo: 'Básica', evocacao: '2 rodadas', alcance: 'Toque', duracao: '1 hora' },
  { id: 3, key: 'voo', nome: 'Vôo', tipo: 'Perdida', evocacao: 'Ritual', alcance: null, duracao: '' },
];

beforeAll(() => {
  window.UI = { Table: 'table', TableHeader: 'thead', TableBody: 'tbody', TableRow: 'tr', TableHead: 'th', TableCell: 'td', Badge: 'span', Input: 'input' };
  window.supabaseClient = {
    from: () => {
      const resposta = () => Promise.resolve({ data: MAGIAS, error: null });
      const box = { select: () => box, eq: () => box, order: () => box, range: () => resposta(),
        like: () => Promise.resolve({ data: [], error: null }), then: (ok, f) => resposta().then(ok, f) };
      return box;
    },
    rpc: async () => ({ data: false, error: null }),
    auth: { getUser: async () => ({ data: { user: { id: 'u1' } }, error: null }) },
  };
  window.useConhecidoDoJogador = () => ({ carregando: false, erro: null,
    conhecido: { magias: new Map(), tecnicas: new Set(), habilidades: new Set(), itens: new Set(), criaturas: new Set() } });
});
afterEach(cleanup);

const montar = async () => {
  render(<div className="menestrel-ui"><window.MagiasList ac={{}} lang="pt" /></div>);
  await vi.waitFor(() => expect(document.querySelector('.mn-tabela tbody tr')).toBeTruthy());
};
const cartao = (nome) => linhaEmQualquerGrupo(nome);
const cabecalho = () => [...document.querySelectorAll('.mn-tabela thead th')].map((t) => t.textContent.trim());

/* 09/12/2026 (padrão de janelas, usuário: "Listas → Só nome e grupo"): as
   colunas de 22/10 e de 05/12 saíram da lista. Evocação, Alcance, Duração e o
   custo de aprender moram na janela da magia. */
describe('tabela de magias', () => {
  it('uma tabela, só com o nome e o grupo', async () => {
    await montar();
    expect(document.querySelectorAll('table.mn-tabela')).toHaveLength(1);
    expect(cabecalho()).toEqual(['Nome', 'Grupo']);
    expect(cartao('Bola de Fogo').querySelector('[data-col="evocacao"], [data-col="alcance"], [data-col="custo"]')).toBeNull();
  });

  it('dentro de um grupo, só o nome', async () => {
    await montar();
    fireEvent.change(document.querySelector('.best-search input'), { target: { value: 'perdida' } });
    await vi.waitFor(() => expect(cartao('Bola de Fogo')).toBeFalsy());
    expect(cartao('Vôo')).toBeTruthy();
    expect(cabecalho()).toEqual(['Nome']);
  });
});
