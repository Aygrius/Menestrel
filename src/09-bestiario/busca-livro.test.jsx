/* ============================================================
   busca-livro.test.jsx — Ctrl+K no Livro de Regras (22/10/2026)
   ============================================================
   1. A ordem: começo do nome antes de começo de palavra, antes de meio;
      sem acento e sem caixa.
   2. O Jogador só acha o que o personagem conhece — a busca não pode furar
      a regra das listas.
   3. Escolher chama quem abriu com a seção e a chave da entrada.
   ============================================================ */
import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import { render, cleanup, fireEvent, screen, act } from '@testing-library/react';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import './conhecido-jogador.jsx';
import './bestiario.jsx';

const TABELAS = {
  criaturas: [{ id: 'c1', nome: 'Dragão de Fogo', tipo: 'Dragão, Mágico' }, { id: 'c2', nome: 'Lobo', tipo: 'Animal' }],
  itens: [{ slug: 'fogo-vivo', nome: 'Fogo Vivo' }, { slug: 'perg', nome: 'Pergaminho Bola de Fogo' }],
  magias: [{ key: 'bola_de_fogo', nome: 'Bola de Fogo' }, { key: 'luz', nome: 'Luz' }],
  tecnicas: [{ key: 'golpe', nome: 'Golpe Firme' }],
  habilidades: [{ key: 'furtividade', nome: 'Furtividade' }],
};
beforeAll(() => {
  const tabela = (nome) => {
    const q = {
      select: () => q, order: () => q, eq: () => q,
      range: () => Promise.resolve({ data: TABELAS[nome], error: null }),
      then: (ok, f) => Promise.resolve({ data: TABELAS[nome], error: null }).then(ok, f),
    };
    return q;
  };
  // eh_admin: quem cria no catálogo vê o "+ Nova …" no tipo (23/10/2026).
  window.supabaseClient = { from: tabela, rpc: (nome) => Promise.resolve({ data: nome === 'eh_admin' ? !!window.__ehAdmin : null, error: null }) };
  globalThis.supabaseClient = window.supabaseClient;
});
afterEach(cleanup);

describe('buscarNoLivro — ordem', () => {
  const indice = [
    { secao: 'itens', chave: 'a', nome: 'Pergaminho Bola de Fogo' },
    { secao: 'magias', chave: 'b', nome: 'Bola de Fogo' },
    { secao: 'itens', chave: 'c', nome: 'Fogo Vivo' },
    { secao: 'criaturas', chave: 'd', nome: 'Dragão de Fogo' },
  ];
  it('começo do nome primeiro, depois começo de palavra', () => {
    expect(window.buscarNoLivro(indice, 'fogo').map((r) => r.chave)).toEqual(['c', 'b', 'd', 'a']);
  });
  it('ignora acento e caixa', () => {
    expect(window.buscarNoLivro(indice, 'DRAGAO').map((r) => r.chave)).toEqual(['d']);
  });
  it('vazio não lista nada', () => {
    expect(window.buscarNoLivro(indice, '  ')).toEqual([]);
  });
});

async function abrir(props) {
  render(<div id="root"><div className="menestrel-ui"><window.BuscaLivro lang="pt" onClose={() => {}} onEscolher={() => {}} {...props} /></div></div>);
  await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
  const input = screen.getByRole('combobox');
  return {
    input,
    digitar: async (t) => { fireEvent.change(input, { target: { value: t } }); await act(async () => {}); },
    nomes: () => [...document.querySelectorAll('.busca-livro-nome')].map((n) => n.textContent),
  };
}

describe('BuscaLivro', () => {
  it('acha nas cinco listas e Enter escolhe a primeira', async () => {
    let escolhido = null;
    const b = await abrir({ onEscolher: (r) => { escolhido = r; } });
    await b.digitar('fogo');
    // Agrupados por tipo desde 23/10/2026, na ordem do melhor de cada grupo:
    // Itens (Fogo Vivo é o melhor de todos), depois Magias, depois Criaturas.
    expect(b.nomes()).toEqual(['Fogo Vivo', 'Pergaminho Bola de Fogo', 'Bola de Fogo', 'Dragão de Fogo']);
    fireEvent.keyDown(b.input, { key: 'Enter' });
    expect(escolhido).toMatchObject({ secao: 'itens', chave: 'fogo-vivo' });
  });

  it('seta para baixo muda a escolha', async () => {
    let escolhido = null;
    const b = await abrir({ onEscolher: (r) => { escolhido = r; } });
    await b.digitar('fogo');
    fireEvent.keyDown(b.input, { key: 'ArrowDown' });
    fireEvent.keyDown(b.input, { key: 'ArrowDown' });
    fireEvent.keyDown(b.input, { key: 'Enter' });
    expect(escolhido).toMatchObject({ secao: 'magias', chave: 'bola_de_fogo' });
  });

  /* 23/10/2026: "ao clicar, não vai abrir uma tabela com os itens, vai
     mostrar como se eu tivesse pesquisando". O tipo lista as entradas ali. */
  it('o tipo abre dentro da paleta, com todas as entradas dele', async () => {
    let escolhido = null;
    const b = await abrir({ onEscolher: (r) => { escolhido = r; } });
    // Paleta vazia: os cinco tipos, na MESMA linha dos resultados.
    expect(b.nomes()).toEqual(['Criaturas', 'Itens', 'Magias', 'Técnicas', 'Habilidades']);
    fireEvent.click(screen.getByText('Magias'));
    await act(async () => {});
    expect(b.nomes()).toEqual(['Bola de Fogo', 'Luz']);
    expect(escolhido, 'escolher o tipo não sai da paleta').toBeNull();
    // Digitar filtra dentro do tipo.
    await b.digitar('luz');
    expect(b.nomes()).toEqual(['Luz']);
    // A seta do grupo volta aos tipos.
    await b.digitar('');
    fireEvent.click(screen.getByLabelText('Voltar aos tipos'));
    expect(b.nomes()).toHaveLength(5);
  });

  /* 28/12/2026, usuário: "Agrupe por grupos, por exemplo ao clicar em
     Criaturas, quero navegar nos grupos". Tipo com dois grupos ou mais abre
     neles; a seta sobe um nível por vez. */
  it('o tipo com grupos abre nos grupos, e o grupo abre as entradas dele', async () => {
    let escolhido = null;
    const b = await abrir({ onEscolher: (r) => { escolhido = r; } });
    fireEvent.click(screen.getByText('Criaturas'));
    await act(async () => {});
    expect(b.nomes()).toEqual(['Animal', 'Dragão', 'Mágico']);
    // Digitar no tipo, sem grupo aberto, busca no tipo inteiro.
    await b.digitar('lobo');
    expect(b.nomes()).toEqual(['Lobo']);
    await b.digitar('');
    fireEvent.click(screen.getByText('Mágico'));
    await act(async () => {});
    expect(b.nomes()).toEqual(['Dragão de Fogo']);
    expect(document.querySelector('.busca-livro-grupo').textContent).toBe('Criaturas · Mágico · 1');
    expect(escolhido).toBeNull();
    fireEvent.click(screen.getByLabelText('Voltar aos grupos'));
    expect(b.nomes()).toEqual(['Animal', 'Dragão', 'Mágico']);
    // Enter abre o primeiro grupo, e nele a primeira entrada.
    fireEvent.keyDown(b.input, { key: 'Enter' });
    await act(async () => {});
    expect(b.nomes()).toEqual(['Lobo']);
    fireEvent.keyDown(b.input, { key: 'Enter' });
    expect(escolhido).toMatchObject({ secao: 'criaturas', chave: 'c2' });
    // Apagar com o campo vazio sobe: grupo → grupos → tipos.
    fireEvent.keyDown(b.input, { key: 'Backspace' });
    expect(b.nomes()).toEqual(['Animal', 'Dragão', 'Mágico']);
    fireEvent.keyDown(b.input, { key: 'Backspace' });
    expect(b.nomes()).toHaveLength(5);
  });

  /* 23/12/2026, usuário: "Ambientação e Compêndio também vão para o control+k,
     assim como o botão de nova criatura, novo item, etc." — volta atrás do
     15/11/2026 ("vamos remover apenas o '+ novo item'"). */
  const MUNDO = [
    { secao: 'lugares', chave: 'g:reino:verrogar', nome: 'Verrogar' },
    { secao: 'npcs', chave: 'g:npc:lobo', nome: 'Lobo Velho' },
    { secao: 'entidades', chave: 'crezir', nome: 'Crezir' },
  ];
  const mundoPronto = () => ({ agora: null, chegada: Promise.resolve({ linhas: MUNDO, falhou: false }) });
  it('com o mundo: dois grupos de tipos; Memórias só para o Jogador', async () => {
    const b = await abrir({ abrirMundo: mundoPronto });
    expect([...document.querySelectorAll('.busca-livro-grupo')].map((g) => g.textContent)).toEqual(['Compêndio', 'Ambientação']);
    expect(b.nomes()).toEqual(['Criaturas', 'Itens', 'Magias', 'Técnicas', 'Habilidades', 'Reinos', 'Cidades', 'Locais', 'Pessoas', 'Entidades', 'Grupos']);
  });
  it('acha no mundo e no livro de uma vez, e escolhe a entrada', async () => {
    let escolhido = null;
    const b = await abrir({ abrirMundo: mundoPronto, onEscolher: (r) => { escolhido = r; } });
    await b.digitar('lobo');
    expect(b.nomes()).toEqual(['Lobo', 'Lobo Velho']);
    await b.digitar('verr');
    fireEvent.keyDown(b.input, { key: 'Enter' });
    expect(escolhido).toMatchObject({ secao: 'lugares', chave: 'g:reino:verrogar' });
  });
  it('enquanto o mundo não chega diz que carrega; se falha, diz que falta parte', async () => {
    const b = await abrir({ abrirMundo: () => ({ agora: null, chegada: new Promise(() => {}) }) });
    await b.digitar('verr');
    expect(document.body.textContent).toContain('Carregando a ambientação');
    expect(document.body.textContent).not.toContain('Nada com');
    cleanup();
    const c = await abrir({ abrirMundo: () => ({ agora: null, chegada: Promise.resolve({ linhas: [], falhou: true }) }) });
    await c.digitar('verr');
    expect(document.body.textContent).toContain('Parte da ambientação não carregou');
  });
  it('o "Novo …" é a primeira linha do tipo; o Enter ainda abre a primeira entrada', async () => {
    let escolhido = null;
    const b = await abrir({ criaveis: ['magias', 'lugares'], abrirMundo: mundoPronto, onEscolher: (r) => { escolhido = r; } });
    fireEvent.click(screen.getByText('Magias'));
    await act(async () => {});
    expect(b.nomes()).toEqual(['Nova magia', 'Bola de Fogo', 'Luz']);
    fireEvent.keyDown(b.input, { key: 'Enter' });
    expect(escolhido).toMatchObject({ secao: 'magias', chave: 'bola_de_fogo' });
    fireEvent.keyDown(b.input, { key: 'ArrowUp' });
    fireEvent.keyDown(b.input, { key: 'Enter' });
    expect(escolhido).toEqual({ secao: 'magias', novo: true });
  });
  it('digitar o nome do "Novo …" o acha na busca em tudo, depois das entradas', async () => {
    let escolhido = null;
    const b = await abrir({ criaveis: ['magias', 'lugares'], abrirMundo: mundoPronto, onEscolher: (r) => { escolhido = r; } });
    await b.digitar('novo re');
    expect(b.nomes()).toEqual(['Novo reino']);
    fireEvent.keyDown(b.input, { key: 'Enter' });
    expect(escolhido).toEqual({ secao: 'lugares', novo: true });
  });
  it('quem não pode criar não vê o "Novo …"', async () => {
    const b = await abrir({ abrirMundo: mundoPronto });
    fireEvent.click(screen.getByText('Magias'));
    await act(async () => {});
    expect(b.nomes()).toEqual(['Bola de Fogo', 'Luz']);
  });

  it('o Jogador só acha o que conhece', async () => {
    const antes = window.useConhecidoDoJogador;
    window.useConhecidoDoJogador = () => ({ carregando: false, erro: null, conhecido: {
      criaturas: new Set(), itens: new Set(['fogo-vivo']), magias: new Set(), tecnicas: new Set(), habilidades: new Set(),
    } });
    try {
      const b = await abrir({ modoJogador: true });
      await b.digitar('fogo');
      expect(b.nomes()).toEqual(['Fogo Vivo']);
    } finally { window.useConhecidoDoJogador = antes; }
  });

  /* 23/12/2026, usuário: "mesmo as habilidades que o personagem não tenha
     comprado, mas ele pode usar, deve aparecer para ele usar". Combate e
     Habilidades saíram do trilho: a busca tem de achar o que elas mostravam. */
  it('com `paraUsar`: toda habilidade, a magia do item em uso e o conhecimento roubado', async () => {
    const antes = window.useConhecidoDoJogador, motor = window.MotorBatalha;
    const visto = [];
    window.MotorBatalha = { magiasDeItensDoAtor: (ator, cats) => { visto.push([ator, cats]); return [{ key: 'luz' }]; } };
    window.useConhecidoDoJogador = () => ({ carregando: false, erro: null, conhecido: {
      criaturas: new Set(), itens: new Set(), magias: new Set(), tecnicas: new Set(), habilidades: new Set(),
      paraUsar: { id: 64, inventario: { itens: [] }, magias: {}, tecnicas: { golpe: 1 } },
    } });
    try {
      const b = await abrir({ modoJogador: true });
      await b.digitar('furtividade'); expect(b.nomes()).toEqual(['Furtividade']);
      await b.digitar('luz'); expect(b.nomes()).toEqual(['Luz']);
      await b.digitar('golpe'); expect(b.nomes()).toEqual(['Golpe Firme']);
      await b.digitar('bola'); expect(b.nomes()).toEqual([]);
      expect(visto[0][0]).toEqual({ tipo: 'pj', ref_id: 64 });
      expect(visto[0][1].magiasByKey.luz.nome).toBe('Luz');
      expect(visto[0][1].catalogoBySlug['fogo-vivo'].nome).toBe('Fogo Vivo');
    } finally { window.useConhecidoDoJogador = antes; window.MotorBatalha = motor; }
  });
});
