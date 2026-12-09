/* ============================================================
   ambientacao-indice-2026-12-05.test.jsx — a Ambientação em índice
   ============================================================
   "Troque pelo artifact." (usuário, 05/12/2026) — a proposta "Quadros que
   respondem à pergunta", seção "Ambientação: um índice que usa o cartão".
   As listas do Mestre (GerenciarLoreView), do Jogador (DiarioView), as
   Entidades e os Grupos saem da grade de 6 colunas de 03/12 e passam ao
   QuadroIndice: o título do grupo uma vez, com a contagem; um dado ao lado do
   nome; a visibilidade só em quem está oculto, por extenso.

   O componente sozinho está em 01-core/quadro-indice.test.jsx; aqui é o que
   cada página entrega com os dados dela.
   ============================================================ */
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import { render, cleanup, waitFor, fireEvent } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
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

const PROTAGONISTAS = [{ id: 42, nome: 'Thalia' }, { id: 87, nome: 'Yuldrous' }];
const HISTORIA = {
  id: 13, titulo: 'As Marcas do Passado', protagonista_ids: [42, 87],
  reino_ids: ['verrogar', 'calco', 'lar'],     // Portis fica de fora: oculto
  cidade_ids: ['brann', 'saravossa', 'vau'], npc_ids: ['arissia', 'borin', 'cael'], local_ids: [], criatura_ids: [],
  lore_acesso_pj: { 'reino:calco': [42] },     // Calco: só a Thalia vê
};
const MUNDO = {
  reino: [
    { id: 'verrogar', nome: 'Verrogar das Montanhas Geladas', atributos: { capital_cidade: 'brann' } },
    { id: 'calco', nome: 'Calco', atributos: {} },
    { id: 'portis', nome: 'Portis', atributos: {} },
    { id: 'lar', nome: 'Lar', atributos: {} },
  ],
  cidade: [
    { id: 'brann', nome: 'Brann', atributos: { reino: 'verrogar', capital: 'true' } },
    { id: 'saravossa', nome: 'Saravossa', atributos: { reino: 'verrogar' } },
    { id: 'vau', nome: 'Vau do Corvo', atributos: { reino: 'calco' } },
    { id: 'porto', nome: 'Porto das Brumas', atributos: { reino: 'portis' } },
  ],
  local: [{ id: 'torre', nome: 'Torre Negra', atributos: { reino: 'verrogar' } }],
  npc: [
    { id: 'arissia', nome: 'Arissia', atributos: { reino: 'verrogar', cidade: 'brann' } },
    { id: 'borin', nome: 'Borin', atributos: { reino: 'verrogar' } },
    { id: 'cael', nome: 'Cael', atributos: { reino: 'calco', cidade: 'vau' } },
    { id: 'dora', nome: 'Dora', atributos: {} },
  ],
};

const stubOriginal = globalThis.supabaseClient;
afterEach(() => { cleanup(); globalThis.supabaseClient = stubOriginal; });

function stubMestre() {
  globalThis.supabaseClient = {
    rpc: async (nome, args) => {
      if (nome === 'listar_lore_historia') return { data: { ok: true, entradas: [] }, error: null };
      if (nome === 'eh_admin') return { data: false, error: null };
      if (nome === 'listar_catalogo_global') return { data: { ok: true, entradas: MUNDO[args?.p_tipo] || [] }, error: null };
      return { data: { ok: true }, error: null };
    },
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: async () => ({ data: HISTORIA, error: null }) }),
        in: () => ({ order: async () => ({ data: PROTAGONISTAS, error: null }) }),
        order: async () => ({ data: [], error: null }),
      }),
    }),
  };
}

beforeAll(() => {
  window.UI = { ...window.UI, Table: 'table', TableHeader: 'thead', TableBody: 'tbody', TableRow: 'tr', TableHead: 'th', TableCell: 'td', Badge: 'span', Input: (p) => <input {...p} /> };
});

/* A MESMA LISTA DO COMPÊNDIO (09/12/2026, usuário: "No compêndio e diário, a
   lista de entradas deve ser igual"): o índice desenha a tabela do Compêndio —
   Nome e Grupo (a coluna some quando todos são do mesmo grupo). O título de
   grupo com a contagem e o dado ao lado do nome, de 05/12, saíram; fica ao lado
   do nome só o "oculto da mesa" e a marca do diário. */
const pronta = () => waitFor(() => expect(document.querySelector('.mn-indice') || document.querySelector('.best-empty')).toBeTruthy());
const linhas = () => [...document.querySelectorAll('.mn-indice .mn-tabela tbody tr')];
const linha = (nome) => linhas().find((l) => l.querySelector('.mn-tabela-nome').textContent === nome);
const oculto = (nome) => { const d = linha(nome).querySelector('.mn-indice-dado.is-oculto'); return d ? d.textContent : null; };
const grupoDe = (nome) => { const td = linha(nome).querySelector('td[data-col="_grupo"]'); return td ? td.textContent : null; };
const cabecalho = () => [...document.querySelectorAll('.mn-indice .mn-tabela thead th')].map((t) => t.textContent.trim());
const nomes = () => linhas().map((l) => l.querySelector('.mn-tabela-nome').textContent);
const montarMestre = async (tipoFixo, historia = HISTORIA) => {
  stubMestre();
  render(<window.GerenciarLoreView historia={historia} lang="pt" tipoFixo={tipoFixo} />);
  await pronta();
  await waitFor(() => expect(linhas().length).toBeGreaterThan(0));
};
const buscar = (texto) => fireEvent.change(document.querySelector('.cartoes-barra input'), { target: { value: texto } });

describe('Mestre — Reinos: a tabela do Compêndio, só o nome', () => {
  it('sem grupo: Nome e Capital (09/12); nada de título, 6 colunas nem páginas', async () => {
    await montarMestre('reino');
    expect(cabecalho()).toEqual(['Nome', 'Capital']);
    expect(document.querySelector('.mn-indice-tit')).toBeNull();
    expect(document.querySelector('.mn-grupos')).toBeNull();
    expect(document.querySelector('.mn-linhas')).toBeNull();
    expect(nomes().length).toBe(4);
  });

  // 05/12 punha "2 cidades" ao lado do nome; o pedido de 09/12/2026 (só nome e grupo) o tirou.
  it('sem o dado ao lado do nome', async () => {
    await montarMestre('reino');
    expect(linha('Verrogar das Montanhas Geladas').textContent).not.toMatch(/cidade/);
    expect(linha('Lar').querySelector('.mn-tabela-nome').textContent).toBe('Lar');
  });

  it('a visibilidade só em quem está oculto, por extenso, ao lado do nome', async () => {
    await montarMestre('reino');
    expect(oculto('Portis')).toBe('oculto da mesa');
    // EM ÍCONE desde 09/12/2026 ('Remova o texto "Oculto da mesa", etc. Use
    // ícones.'): o texto por extenso fica só para o leitor de tela.
    expect(oculto('Calco')).toBe('1/2visível a 1 de 2');      // só a Thalia vê
    expect(oculto('Verrogar das Montanhas Geladas')).toBeNull();
    expect(document.querySelector('.mn-indice .diario-vis-ic')).toBeNull();
    expect(document.querySelectorAll('.mn-indice .is-oculto .ti-eye-off').length).toBeGreaterThan(0);
    expect(document.querySelectorAll('.mn-indice .is-oculto .ti-eye').length).toBeGreaterThan(0);
  });

  it('sem mesa não há visibilidade', async () => {
    stubMestre();
    render(<window.GerenciarLoreView historia={null} lang="pt" tipoFixo="reino" />);
    await pronta();
    await waitFor(() => expect(linhas().length).toBe(4));
    expect(document.querySelector('.mn-indice-dado.is-oculto')).toBeNull();
  });
});

describe('Mestre — listas com grupo: a coluna Grupo', () => {
  it('Pessoas: o reino na coluna Localização (09/12), "Sem reino" para quem não tem', async () => {
    await montarMestre('npc');
    expect(cabecalho()).toEqual(['Nome', 'Localização']);
    expect(grupoDe('Arissia')).toBe('Verrogar das Montanhas Geladas');
    expect(document.querySelector('.mn-indice-tit')).toBeNull();
    expect(oculto('Dora')).toBe('oculto da mesa');
  });

  it('Cidades: o reino na coluna Reino (09/12); sem o "capital" ao lado', async () => {
    await montarMestre('cidade');
    expect(cabecalho()).toEqual(['Nome', 'Reino']);
    expect(grupoDe('Brann')).toBe('Verrogar das Montanhas Geladas');
    expect(linha('Brann').textContent).not.toMatch(/capital/);
  });

  it('Locais: um reino só, e a coluna Grupo some', async () => {
    await montarMestre('local', { ...HISTORIA, local_ids: ['torre'] });
    expect(cabecalho()).toEqual(['Nome']);
    expect(nomes()).toEqual(['Torre Negra']);
  });
});

describe('Mestre — a busca da página filtra na hora', () => {
  it('a tabela mostra só o que casa, e volta inteira sem busca', async () => {
    await montarMestre('npc');
    const total = nomes().length;
    buscar('ar');
    expect(nomes()).toEqual(['Arissia']);
    buscar('');
    expect(nomes().length).toBe(total);
  });
});

describe('Mestre — a linha abre a mesma janela', () => {
  const ficha = () => document.querySelector('.ms-backdrop [role="dialog"]');

  it('a linha é da tabela; o clique abre a ficha e a linha fica marcada', async () => {
    await montarMestre('npc');
    expect(linha('Arissia').tagName).toBe('TR');
    expect(ficha()).toBeNull();
    fireEvent.click(linha('Arissia'));
    expect(ficha()).toBeTruthy();
    expect(ficha().closest('.mn-indice'), 'a janela não mora dentro do índice').toBeNull();
    expect(linha('Arissia').getAttribute('aria-selected')).toBe('true');
  });

  it('quem muda a visibilidade segue sendo o olho no alto da janela', async () => {
    await montarMestre('reino');
    fireEvent.click(linha('Portis'));
    const olho = document.querySelector('.ms-backdrop .ms-acao .ti-eye');
    expect(olho).toBeTruthy();
    fireEvent.click(olho.closest('button'));
    expect(document.body.textContent).toMatch(/Quem pode ver|Portis/);
  });
});

describe('Jogador — só o que ele pode ver, sem "oculto"', () => {
  const RPC = {
    listar_diario_lore: { ok: true, historia_id: 1, historia_nome: 'A Noite', entradas: [
      { tipo: 'npc', slug: 'arissia', nome: 'Arissia', criado_por_personagem_id: 7, atributos: { reino: 'norte', cidade: 'brann' } },
    ] },
    // O banco só devolve o que o Mestre liberou: o que está oculto não vem.
    listar_diario_disponivel: { ok: true, criaturas: [], colecao: [], memorias: [], lore: [
      { tipo: 'npc', slug: 'cael', nome: 'Cael', atributos: { reino: 'norte' } },
      { tipo: 'reino', slug: 'norte', nome: 'Reino do Norte' },
      { tipo: 'cidade', slug: 'brann', nome: 'Brann', atributos: { reino: 'norte', capital: 'true' } },
    ] },
  };
  const montarJogador = async (tipoFixo) => {
    globalThis.supabaseClient = {
      rpc: async (nome) => ({ data: RPC[nome] ?? { ok: true }, error: null }),
      from: () => { throw new Error('a lista não deveria consultar tabela ao montar'); },
    };
    render(<div className="menestrel-ui"><window.DiarioView pj={{ id: 7, user_id: 'u1' }} lang="pt" currentUserId="u1" isMestre={false} tipoFixo={tipoFixo} /></div>);
    await vi.waitFor(() => expect(document.querySelector('.mn-indice')).toBeTruthy());
  };

  it('Pessoas: as duas, por nome; um reino só, sem a coluna Grupo; ninguém aparece como oculto', async () => {
    await montarJogador('npc');
    expect(nomes()).toEqual(['Arissia', 'Cael']);
    expect(cabecalho()).toEqual(['Nome']);
    expect(document.querySelector('.mn-indice-dado.is-oculto')).toBeNull();
    expect(document.body.textContent).not.toMatch(/oculto da mesa/);
  });

  it('a marca do diário continua ao lado do nome', async () => {
    await montarJogador('reino');
    expect(nomes()).toEqual(['Reino do Norte']);
    cleanup();
    await montarJogador('npc');
    expect(linha('Arissia').querySelector('.mn-indice-marca').getAttribute('aria-label')).toBe('Escrito por você');
  });

  it('a filtragem do que o Jogador vê não mudou de mãos: é a lista que o banco devolve', () => {
    const fonte = readFileSync(resolve(__dirname, 'diario.jsx'), 'utf8');
    expect(fonte).toMatch(/linhas` já vem filtrada pelo banco/);
  });
});

describe('Entidades e Grupos', () => {
  const ENTIDADES = [
    { slug: 'blator', nome: 'Blator', classe: 'deus', titulo: 'Guerra', descricao: 'x' },
    { slug: 'cruine', nome: 'Cruine', classe: 'deus', titulo: 'Morte e Vida', descricao: 'x' },
    { slug: 'ganis', nome: 'Ganis', classe: 'deus', descricao: 'x' },
  ];

  it('Entidades: a tabela por nome; sem o domínio ao lado', () => {
    render(<window.EntidadesView lang="pt" entidades={ENTIDADES} />);
    expect(nomes()).toEqual(['Blator', 'Cruine', 'Ganis']);
    expect(linha('Blator').textContent).not.toMatch(/Guerra/);
  });

  it('Entidades: o que o personagem não conhece fica apagado e não abre', () => {
    render(<window.EntidadesView lang="pt" entidades={ENTIDADES} conhece={(e) => e.slug !== 'cruine'} />);
    expect(linha('Cruine').getAttribute('aria-disabled')).toBe('true');
    expect(linha('Cruine').classList.contains('is-apagada')).toBe(true);
    fireEvent.click(linha('Cruine'));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    fireEvent.click(linha('Blator'));
    expect(document.querySelector('[role="dialog"]')).toBeTruthy();
  });

  it('Grupos: os dois colégios por nome, sem o tema ao lado', () => {
    render(<window.GruposView lang="pt" grupos={[
      { slug: 'alquimico', nome: 'Colégio Alquímico', tipo: 'colegio', titulo: 'Transformação', historia: 'x' },
      { slug: 'ilusoes', nome: 'Colégio das Ilusões', tipo: 'colegio', titulo: 'O Véu dos Sonhos', historia: 'x' },
    ]} />);
    expect(nomes()).toEqual(['Colégio Alquímico', 'Colégio das Ilusões']);
    expect(linha('Colégio Alquímico').textContent).not.toMatch(/Transformação/);
  });
});

describe('o desenho, no CSS', () => {
  const css = readFileSync(resolve(__dirname, '../index.css'), 'utf8');
  const regra = (sel) => { const m = css.match(new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \\{([^}]*)\\}')); return m ? m[1] : ''; };

  it('o bloco cita o pedido', () => {
    expect(css).toMatch(/O QUADRO DE ÍNDICE E A FICHA SEM CAIXA \(05\/12\/2026\)[^]*?"Troque pelo\r?\n\s+artifact\."/);
  });

  it('colunas que se ajustam ao cartão, régua forte no título, fina nas linhas, sem caixa', () => {
    expect(regra('#root .menestrel-ui .mn-indice-lista')).toMatch(/grid-template-columns: repeat\(auto-fill, minmax\(\d+px, 1fr\)\)/);
    expect(regra('#root .menestrel-ui .mn-indice-tit')).toMatch(/border-bottom: 1px solid var\(--regua-forte\)/);
    expect(regra('#root .menestrel-ui .mn-indice-casa')).toMatch(/border-bottom: 1px solid var\(--regua\)/);
    expect(regra('#root .menestrel-ui .mn-indice-lista')).not.toMatch(/border-radius|border:/);
  });

  it('nome inteiro: sem reticências', () => {
    expect(regra('#root .menestrel-ui .mn-indice-nome')).not.toMatch(/ellipsis|nowrap/);
  });

  it('a Ficha: o bloco perde a caixa e as colunas dividem a largura', () => {
    expect(css).toMatch(/\.pc-tabela,\r?\n#root \.menestrel-ui \.fp-info-tabela \{ grid-template-columns: repeat\(auto-fit, minmax\(\d+px, 1fr\)\);/);
    expect(css).toMatch(/\.pc-tabela \.mn-linhas,\r?\n#root \.menestrel-ui \.fp-info-tabela \.mn-linhas \{\r?\n\s+border: 0; border-radius: 0; background: none;/);
  });
});
