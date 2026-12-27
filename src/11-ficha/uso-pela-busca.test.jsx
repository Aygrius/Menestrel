/* ============================================================
   uso-pela-busca.test.jsx — Ctrl+K abre a janela de USAR (23/12/2026)
   ============================================================
   Usuário: "Quando um personagem aperta control+k e digita o nome de uma
   habilidade, magia, etc, deve abrir o mesmo modal que abre quando ele vai em
   suas habilidades, magias, etc, com opção de usar a magia, habilidade, etc."

   Monta a FichaPersonagem de verdade, dos dois jeitos em que a busca a usa:
   aberta na página (evento menestrel:usar-da-ficha) e só como janela, por cima
   de outra página (soJanela + pedidoUso).
   ============================================================ */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, cleanup, waitFor, act, configure } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/select-pill.jsx';
import '../01-core/clima-desgaste.jsx';
import '../01-core/game-data.jsx';
import '../01-core/forma-raca.jsx';
import '../01-core/tecnicas-efeito.jsx';
import '../01-core/magias-efeito.jsx';
import '../01-core/condicoes.jsx';
import '../01-core/status-efeito.jsx';
import '../01-core/efeito-temporario.jsx';
import '../01-core/fabricacao.jsx';
import '../09-bestiario/criatura-formulas.jsx';
import '../09-bestiario/conhecido-jogador.jsx';
import '../09-bestiario/bestiario.jsx';
import '../12-batalha/batalha.jsx';
import '../10-shell/shell.jsx';
import '../01-core/abas-formulario.jsx';
import '../01-core/inventario-casas.jsx';
import '../07-inventario/inventario.jsx';
import '../07-inventario/inventario-janela.jsx';
import '../07-inventario/loja.jsx';
import './atalhos-ficha.jsx';
import './paginas-ficha.jsx';
import './ficha.jsx';

// Monta a ficha inteira: com a suíte toda rodando, 1s de espera não basta.
configure({ asyncUtilTimeout: 5000 });
vi.setConfig({ testTimeout: 20000 });

const PJ = {
  id: 64, user_id: 'u1', nome: 'Yuldrous', sobrenome: 'Ferro',
  raca: 'Anão', genero: 'Masculino', profissao: 'Guerreiro', experiencia: 40,
  intelecto_base: 0, aura_base: 1, carisma_base: 1,
  forca_base: 2, fisico_base: 2, percepcao_base: 0, agilidade_base: 0,
  habilidades: { escalar: 1 }, magias: { luz: 1 }, tecnicas: { golpe: 1 }, grupos_armas: {},
  inventario: { itens: [{ instanceId: 'i1', slug: 'pocao', quantidade: 2 }] }, inventario_versao: 1,
  estado_atual: {}, localizacao: 'Haafel', data_nasc: { dia: 1, mes: 1, ano: 1480 }, caracterizacao: {},
};
const HISTORIA = { id: 24, protagonista_ids: [64], data_jogo_atual: { dia: 11, mes: 11, ano: 1500, hora: 10 } };
const TABELAS = {
  personagens: [PJ],
  habilidades: [{ key: 'escalar', nome: 'Escalar', grupo: 'Manobra', ajuste: 'AGI' }, { key: 'nadar', nome: 'Nadar', grupo: 'Manobra', ajuste: 'FIS' }],
  magias: [{ key: 'luz', nome: 'Luz', classe: 'Feitiço', tipo: 'Básica', alcance: 'Pessoal', duracao: '1 hora', nivel_1: 'Ilumina.' },
    { key: 'fogo', nome: 'Fogo', classe: 'Feitiço', nivel_1: 'Queima.' }],
  tecnicas: [{ key: 'golpe', nome: 'Golpe Firme', tipo: 'Básica', descricao: 'Bate forte.' }],
  // Com efeito: consumível sem efeito não tem Usar desde 27/12/2026.
  itens: [{ slug: 'pocao', nome: 'Poção de Cura', grupo: 'Consumíveis', tipo: 'L', efeito_positivo: 'Aumenta 5 de Energia Física.' }],
};

beforeEach(() => {
  globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };   // a grade do inventário mede a largura
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const tabela = (nome) => {
    const dados = () => ({ data: TABELAS[nome] || [], error: null });
    const b = {
      maybeSingle: async () => ({ data: nome === 'personagens' ? PJ : nome === 'historias' ? HISTORIA : null, error: null }),
      single: async () => ({ data: nome === 'personagens' ? PJ : null, error: null }),
      range: async () => dados(),
      then: (ok, falha) => Promise.resolve(dados()).then(ok, falha),
    };
    ['select', 'eq', 'neq', 'in', 'is', 'or', 'order', 'limit', 'contains', 'overlaps', 'update', 'gte', 'not'].forEach((m) => { b[m] = () => b; });
    return b;
  };
  globalThis.supabaseClient = window.supabaseClient = {
    from: tabela,
    rpc: async () => ({ data: null, error: null }),
    channel: () => { const ch = { on: () => ch, subscribe: () => ch }; return ch; },
    removeChannel: () => {},
    auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) },
  };
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const montar = (props) => {
  const Ficha = window.FichaPersonagem;
  return render(<div id="root"><div className="menestrel-ui"><Ficha lang="pt" currentUserId="u1" pjAtivoId={64} onVoltar={() => {}} {...props} /></div></div>);
};
const janela = () => document.querySelector('.ms-modal');
const tituloDaJanela = () => { const t = janela() && janela().querySelector('.ms-title'); return t ? t.textContent : null; };
const botoes = () => [...janela().querySelectorAll('button')].map((b) => b.textContent.trim());
const pedir = (secao, chave) => {
  const ev = new CustomEvent('menestrel:usar-da-ficha', { cancelable: true, detail: { secao, chave, pjId: 64 } });
  act(() => { window.dispatchEvent(ev); });
  return ev.defaultPrevented;
};

describe('só a janela, por cima de outra página', () => {
  it.each([
    ['habilidades', 'escalar', 'Escalar', 'Rolar'],
    ['magias', 'luz', 'Luz', 'Evocar'],
    ['tecnicas', 'golpe', 'Golpe Firme', null],
    ['itens', 'pocao', 'Poção de Cura', 'Usar'],
  ])('%s: abre a janela da ficha, sem desenhar a ficha', async (secao, chave, nome, verbo) => {
    const semUso = vi.fn();
    montar({ soJanela: true, pedidoUso: { secao, chave }, onSemUso: semUso });
    await waitFor(() => expect(tituloDaJanela()).toContain(nome));
    if (verbo) expect(botoes()).toContain(verbo);
    expect(document.querySelector('.fp-page')).toBeNull();
    expect(document.querySelector('.inv-bag-grid')).toBeNull();
    expect(semUso).not.toHaveBeenCalled();
  });

  it('o que o personagem não tem volta para quem pediu (a consulta do Compêndio)', async () => {
    const semUso = vi.fn();
    montar({ soJanela: true, pedidoUso: { secao: 'magias', chave: 'fogo' }, onSemUso: semUso });
    await waitFor(() => expect(semUso).toHaveBeenCalledTimes(1));
    expect(janela()).toBeNull();
  });
});

describe('com a ficha aberta na página', () => {
  it('a própria ficha atende, sem trocar de aba', async () => {
    const abas = [];
    montar({ onAba: (a) => abas.push(a) });
    await waitFor(() => expect(document.querySelector('.fp-page')).toBeTruthy());
    expect(pedir('magias', 'luz')).toBe(true);
    await waitFor(() => expect(tituloDaJanela()).toContain('Luz'));
    expect(botoes()).toContain('Evocar');
    expect(new Set(abas)).toEqual(new Set(['ficha']));
  });
  it('o que ela não tem, e o pedido de outro personagem, ela não atende', async () => {
    montar();
    await waitFor(() => expect(document.querySelector('.fp-page')).toBeTruthy());
    expect(pedir('magias', 'fogo')).toBe(false);
    expect(pedir('criaturas', 'lobo')).toBe(false);
  });
  it('na ficha que o Mestre abre, ninguém atende', async () => {
    montar({ isMestre: true });
    await waitFor(() => expect(document.querySelector('.fp-page')).toBeTruthy());
    expect(pedir('magias', 'luz')).toBe(false);
  });
});

/* 23/12/2026, usuário: "não precisa mostrar para o personagem os botões
   'combate' e 'habilidades' no trilho"; depois: "O mestre não precisa ficar com
   os dois botões." */
describe('o trilho da ficha', () => {
  const botoesDoTrilho = () => [...document.querySelectorAll('[data-acao-ficha]')].map((b) => b.getAttribute('data-acao-ficha'));
  const barra = () => { const d = document.createElement('div'); d.id = 'mc-acoes-ficha'; document.body.appendChild(d); return d; };
  it('sem Habilidades e sem Combate, para o Jogador e para o Mestre', async () => {
    const d = barra();
    try {
      montar({ onAba: () => {} });
      await waitFor(() => expect(botoesDoTrilho()).toContain('inventario'));
      expect(botoesDoTrilho()).not.toContain('habilidades');
      expect(botoesDoTrilho()).not.toContain('combate');
      cleanup();
      montar({ isMestre: true });
      await waitFor(() => expect(botoesDoTrilho()).toContain('inventario'));
      expect(botoesDoTrilho()).not.toContain('habilidades');
      expect(botoesDoTrilho()).not.toContain('combate');
    } finally { d.remove(); }
  });
  it('do Inventário, o pedido vai para a Ficha, não para uma página sem botão', async () => {
    const abas = [];
    montar({ abaPedida: 'inventario', onAba: (a) => abas.push(a) });
    await waitFor(() => expect(document.querySelector('.fp-page')).toBeTruthy());
    expect(pedir('magias', 'luz')).toBe(true);
    await waitFor(() => expect(tituloDaJanela()).toContain('Luz'));
    expect(abas[abas.length - 1]).toBe('ficha');
  });
  it('a habilidade não comprada também se rola', async () => {
    montar();
    await waitFor(() => expect(document.querySelector('.fp-page')).toBeTruthy());
    expect(pedir('habilidades', 'nadar')).toBe(true);
    await waitFor(() => expect(tituloDaJanela()).toContain('Nadar'));
    expect(botoes()).toContain('Rolar');
  });
});

/* 23/12/2026, usuário: "A página 'inventário' vai ser a partir de agora um modal". */
describe('o Inventário é janela, por cima da página', () => {
  const doInventario = () => document.querySelector('.ms-modal.modal-inventario');
  it('abre sem trocar a página, avisa o shell e fecha voltando a ela', async () => {
    const abas = [];
    montar({ abaPedida: 'inventario', onAba: (a) => abas.push(a) });
    await waitFor(() => expect(doInventario()?.textContent).toContain('Inventário'));
    expect(document.querySelector('.fp-page')).toBeTruthy();
    expect(document.querySelectorAll('.modal-inventario').length).toBe(1);
    await waitFor(() => expect(document.querySelector('.modal-inventario .ms-footer')).toBeTruthy());
    expect(abas[abas.length - 1]).toBe('inventario');
    act(() => { doInventario().querySelector('.ms-close').click(); });
    await waitFor(() => expect(doInventario()).toBeNull());
    expect(document.querySelector('.fp-page')).toBeTruthy();
    expect(abas[abas.length - 1]).toBe('ficha');
  });
  it('o item da busca abre na janela que já está aberta: uma mochila só', async () => {
    montar({ abaPedida: 'inventario' });
    await waitFor(() => expect(document.querySelector('.modal-inventario .ms-footer')).toBeTruthy());
    expect(pedir('itens', 'pocao')).toBe(true);
    await waitFor(() => expect([...document.querySelectorAll('.ms-title')].map((t) => t.textContent).join('|')).toContain('Poção de Cura'));
    expect(document.querySelectorAll('.modal-inventario').length).toBe(1);
  });
  it('o Mestre tem o Dar item no cabeçalho; o Jogador, não', async () => {
    montar({ abaPedida: 'inventario', isMestre: true });
    await waitFor(() => expect(document.querySelector('.modal-inventario .inv-dar-acao')).toBeTruthy());
    cleanup();
    montar({ abaPedida: 'inventario' });
    await waitFor(() => expect(document.querySelector('.modal-inventario .ms-footer')).toBeTruthy());
    expect(document.querySelector('.inv-dar-acao')).toBeNull();
  });
});

/* 23/12/2026, usuário: "A página 'Loja' seguirá o mesmo padrão do inventário". */
describe('a Loja é janela, por cima da página', () => {
  it('abre sem trocar a página, avisa o shell e fecha voltando a ela', async () => {
    const abas = [];
    montar({ abaPedida: 'loja', onAba: (a) => abas.push(a) });
    await waitFor(() => expect(document.querySelector('.modal-vitrine .ms-footer')).toBeTruthy());
    expect(document.querySelector('.fp2-sheet')).toBeTruthy();
    expect(document.querySelector('.modal-inventario')).toBeNull();
    expect(abas[abas.length - 1]).toBe('loja');
    act(() => { document.querySelector('.modal-vitrine .ms-close').click(); });
    await waitFor(() => expect(document.querySelector('.modal-vitrine')).toBeNull());
    expect(abas[abas.length - 1]).toBe('ficha');
  });
  it('usar pela busca fecha a Loja antes: uma mochila só', async () => {
    montar({ abaPedida: 'loja' });
    await waitFor(() => expect(document.querySelector('.modal-vitrine .ms-footer')).toBeTruthy());
    expect(pedir('itens', 'pocao')).toBe(true);
    await waitFor(() => expect(document.querySelector('.modal-vitrine')).toBeNull());
  });
});

describe('o shell', () => {
  const fonte = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../10-shell/shell.jsx'), 'utf8');
  it('a busca do Jogador pede à ficha antes de abrir o Compêndio', () => {
    expect(fonte).toMatch(/profile === 'player' && pjAtivo[\s\S]{0,900}menestrel:usar-da-ficha/);
    expect(fonte).toMatch(/<window\.FichaPersonagem[\s\S]{0,300}soJanela/);
  });
});
