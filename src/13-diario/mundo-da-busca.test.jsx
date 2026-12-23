/* ============================================================
   mundo-da-busca.test.jsx — a Ambientação dentro do Ctrl+K (23/12/2026)
   ============================================================
   Usuário: "Ambientação e Compêndio também vão para o control+k, assim como o
   botão de nova criatura, novo item, etc."

   O que não pode quebrar: a CHAVE que a busca entrega é a que a lista de
   verdade usa para abrir a janela. Aqui as duas pontas rodam juntas.
   ============================================================ */
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import { render, cleanup, waitFor } from '@testing-library/react';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../01-core/entidades.jsx';
import '../01-core/grupos.jsx';
import '../10-shell/shell.jsx';
import '../10-shell/novo-padrao.jsx';
import '../09-bestiario/ataques-criatura.jsx';
import '../09-bestiario/criatura-formulas.jsx';
import '../09-bestiario/conhecido-jogador.jsx';
import '../09-bestiario/catalogo-descritores.jsx';
import '../09-bestiario/catalogo-editor.jsx';
import '../09-bestiario/bestiario.jsx';
import './diario.jsx';
import './entidades.jsx';
import './grupos.jsx';
import './catalogo-mundo.jsx';
import './mundo-da-busca.jsx';

const HISTORIA = { id: 13, titulo: 'Mesa', protagonista_ids: [], reino_ids: [], cidade_ids: [], npc_ids: [], local_ids: [], criatura_ids: [], lore_acesso_pj: {} };
let falha = null, admin = false;
const R = {
  listar_lore_historia: () => ({ ok: true, entradas: [{ id: 'verrogar-13', tipo: 'reino', nome: 'Verrogar da Mesa', atributos: {} }] }),
  listar_catalogo_global: (a) => ({ ok: true, entradas: { reino: [{ id: 'verrogar', nome: 'Verrogar', atributos: {} }], npc: [{ id: 'kira', nome: 'Kira', atributos: {} }] }[a.p_tipo] || [] }),
  listar_diario_lore: () => ({ ok: true, historia_id: 13, entradas: [{ id: 7, slug: 'calco', tipo: 'reino', nome: 'Calco', atributos: {}, criado_por_personagem_id: 64 }] }),
  listar_diario_disponivel: () => ({ ok: true, criaturas: [], colecao: [],
    lore: [{ id: 'calco', slug: 'calco', tipo: 'reino', nome: 'Calco', atributos: {} }, { id: 'brann', tipo: 'cidade', nome: 'Brann', atributos: {} }],
    memorias: [{ id: 1, titulo: 'O Julgamento', autor_id: 64 }, { id: 2, titulo: 'De outro', autor_id: 99 }] }),
  eh_admin: () => admin,
};
const original = globalThis.supabaseClient;
beforeAll(() => { window.UI = { ...window.UI, Table: 'table', TableHeader: 'thead', TableBody: 'tbody', TableRow: 'tr', TableHead: 'th', TableCell: 'td', Badge: 'span', Input: (p) => <input {...p} /> }; });
beforeEach(() => {
  falha = null; admin = false;
  const q = () => { const o = { select: () => o, eq: () => o, in: () => o, order: async () => ({ data: [], error: null }), maybeSingle: async () => ({ data: HISTORIA, error: null }) }; return o; };
  globalThis.supabaseClient = window.supabaseClient = {
    from: q, rpc: async (n, a) => (n === falha ? { data: null, error: { message: 'caiu' } } : { data: R[n] ? R[n](a || {}) : null, error: null }),
  };
  window.definirCatalogoMundo([
    { tipo: 'entidade', slug: 'crezir', dados: { nome: 'Crezir' } }, { tipo: 'entidade', slug: 'cruine', dados: { nome: 'Cruine' } },
    { tipo: 'grupo', slug: 'alquimico', dados: { nome: 'Colégio Alquímico' } }]);
});
afterEach(() => { cleanup(); globalThis.supabaseClient = original; });
const ler = async (ctx) => (await window.mundoDaBusca(ctx).chegada);
const chaves = (l) => l.map((r) => r.secao + ' ' + r.chave);
const titulo = () => [...document.querySelectorAll('.ms-title')].map((x) => x.textContent).join('|');
let token = 0;
const pedir = (x) => ({ chave: null, novo: false, token: ++token, ...x });

describe('mundoDaBusca', () => {
  it('Mestre: o mundo, as cópias da mesa, entidades e grupos', async () => {
    const { linhas, falhou } = await ler({ historiaId: 13 });
    expect(falhou).toBe(false);
    expect(chaves(linhas)).toEqual(['lugares g:reino:verrogar', 'npcs g:npc:kira', 'lugares c:reino:verrogar-13',
      'entidades crezir', 'entidades cruine', 'grupos alquimico']);
  });
  it('Jogador: sem repetir, só as memórias dele, só o que conhece do mundo', async () => {
    const { linhas } = await ler({ jogador: true, pjId: 64, conheceEntidade: (e) => e.nome === 'Crezir', conheceGrupo: () => false });
    expect(chaves(linhas)).toEqual(['lugares reino:calco', 'cidades cidade:brann', 'memorias 1', 'entidades crezir']);
  });
  it('uma leitura que cai não derruba as outras, e a busca fica sabendo', async () => {
    falha = 'listar_lore_historia';
    const { linhas, falhou } = await ler({ historiaId: 13 });
    expect(falhou).toBe(true);
    expect(chaves(linhas)).toContain('lugares g:reino:verrogar');
  });
  it('a segunda abertura já traz o que a primeira leu; outra mesa, não', async () => {
    await ler({ historiaId: 13 });
    expect(window.mundoDaBusca({ historiaId: 13 }).agora.length).toBeGreaterThan(0);
    expect(window.mundoDaBusca({ historiaId: 14 }).agora).toBeNull();
  });
});

describe('a chave da busca abre a janela da lista', () => {
  it('Mestre: o reino do mundo e o da mesa', async () => {
    const { linhas } = await ler({ historiaId: 13 });
    for (const r of linhas.filter((x) => x.secao === 'lugares')) {
      render(<window.LoreDaMesa historiaId={13} lang="pt" tipoFixo="reino" pedido={pedir({ chave: r.chave })} />);
      await waitFor(() => expect(titulo()).toContain(r.nome));
      cleanup();
    }
  });
  it('Jogador: o reino, a cidade e a memória', async () => {
    const { linhas } = await ler({ jogador: true, pjId: 64 });
    const tipo = { lugares: 'reino', cidades: 'cidade', memorias: 'memoria' };
    for (const r of linhas.filter((x) => tipo[x.secao])) {
      render(<window.DiarioView pj={{ id: 64 }} lang="pt" isMestre={false} tipoFixo={tipo[r.secao]} pedido={pedir({ chave: r.chave })} />);
      await waitFor(() => expect(document.querySelector('.ms-modal'), r.nome).toBeTruthy());
      cleanup();
    }
  });
  it('entidade e grupo', async () => {
    render(<window.EntidadesView lang="pt" pedido={pedir({ chave: 'crezir' })} />);
    await waitFor(() => expect(titulo()).toContain('Crezir'));
    cleanup();
    render(<window.GruposView lang="pt" pedido={pedir({ chave: 'alquimico' })} />);
    await waitFor(() => expect(titulo()).toContain('Colégio Alquímico'));
  });
  it('a entrada que sumiu avisa em vez de não fazer nada', async () => {
    const avisos = [];
    const ouvir = (e) => avisos.push(e.detail.texto);
    window.addEventListener('menestrel:aviso-local', ouvir);
    try {
      render(<window.EntidadesView lang="pt" pedido={pedir({ chave: 'nada' })} />);
      await waitFor(() => expect(avisos).toEqual(['Esta entrada não está mais disponível.']));
    } finally { window.removeEventListener('menestrel:aviso-local', ouvir); }
  });
});

describe('o "Novo …" abre o editor vazio', () => {
  it('Mestre: reino; Jogador: memória e cidade', async () => {
    render(<window.LoreDaMesa historiaId={13} lang="pt" tipoFixo="reino" pedido={pedir({ novo: true })} />);
    await waitFor(() => expect(document.querySelector('.ms-modal')).toBeTruthy());
    cleanup();
    for (const t of ['memoria', 'cidade']) {
      render(<window.DiarioView pj={{ id: 64 }} lang="pt" isMestre={false} tipoFixo={t} pedido={pedir({ novo: true })} />);
      await waitFor(() => expect(document.querySelector('.ms-modal'), t).toBeTruthy());
      cleanup();
    }
  });
  it('entidade: espera a conta de admin chegar', async () => {
    admin = true;
    render(<window.EntidadesView lang="pt" pedido={pedir({ novo: true })} />);
    await waitFor(() => expect(document.querySelector('.ms-modal')).toBeTruthy());
  });
});
