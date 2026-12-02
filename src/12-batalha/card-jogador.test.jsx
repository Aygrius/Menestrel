/* ============================================================
   card-jogador.test.jsx — o card do Jogador segue o do Mestre
   ============================================================
   A limpeza do card de combate (01/09/2026) foi pedida olhando a tela do
   MESTRE, mas as duas telas mostram o mesmo card e não podem divergir. Como
   não dá pra entrar como jogador no navegador (exige a sessão dele), a
   verificação do lado do Jogador é esta: renderiza a view de verdade e olha
   o DOM.

   O que se exige aqui:
     • as ações do turno são os botões do Mestre, com nome escrito
       (BotoesDoTurno, desde 08/11/2026 — eram círculos só com ícone);
     • o estado dos OUTROS combatentes é um círculo com ícone no fim da linha
       de stats, na mesma posição que o seletor ocupa no card do Mestre. Era
       um pill com o nome escrito ("Desmaiado"), que destoava.
   ============================================================ */
import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import { render, cleanup, waitFor, fireEvent } from '@testing-library/react';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
// higiene 8 (revisão final): AcaoPanel chama tecnicaEfeitoDe por nome nu
// assim que alguma fixture tiver técnica selecionada — sem este import a
// primeira que tivesse derrubava o teste com ReferenceError.
import '../01-core/tecnicas-efeito.jsx';
import '../10-shell/shell.jsx';   // ModalShell da janela de consulta (08/11/2026)
import './batalha.jsx';
import './tabuleiro.jsx';
import { fakeSupabase } from '../test/fake-supabase.js';

let BatalhaJogadorView;
beforeAll(() => {
  BatalhaJogadorView = window.BatalhaJogadorView;
  expect(BatalhaJogadorView, 'BatalhaJogadorView precisa estar no window').toBeDefined();
});

const stubOriginal = globalThis.supabaseClient;
afterEach(() => { cleanup(); globalThis.supabaseClient = stubOriginal; });

const EU = 64;

const lutador = (over) => ({
  tipo: 'pj', ref_id: EU, inst_id: 'eu', nome: 'Yuldrous', ordem: 1,
  status: 'ativo', atual: true, vb: 20, pa_max: 2, pa_rest: 2,
  mov_rest: 5, moveu_na_rodada: false, pos: { x: 10, y: 10 },
  ef: 10, ef_max: 10, eh: 5, eh_max: 5, ar: 0, ar_max: 0, karma: 0, karma_max: 0,
  status_temp: [], ...over,
});

const batalha = (parts) => ({
  id: 1, estado: 'ativa', rodada: 3, historia_id: 9,
  participantes: parts, log: [], rolagem_pendente: null,
});

function montar(parts) {
  globalThis.supabaseClient = fakeSupabase({
    personagens: [], itens: [], magias: [], tecnicas: [], habilidades: [], criaturas: [],
  });
  return render(
    <BatalhaJogadorView batalha={batalha(parts)} pjAtivoId={EU} lang="pt" onVoltar={() => {}} />
  );
}

// O card só existe dentro do menu do token, que abre no clique. Aqui basta
// olhar o markup renderizado: o menuDe é chamado pelo tabuleiro.
const abrirCardDe = async (container, nome) => {
  // A view mostra "Carregando batalha…" até os catálogos chegarem (efeito
  // assíncrono); o tabuleiro — e portanto o token — só existe depois disso.
  await waitFor(() => expect(container.querySelector('[class*="token"]')).toBeTruthy());
  const tokens = [...container.querySelectorAll('.batalha-token')];
  const alvo = tokens.find((t) => (t.textContent || '').includes(nome)) || tokens[0];
  expect(alvo, `token de ${nome} não encontrado`).toBeTruthy();
  alvo.click();
  // O menu nasce por PORTAL e só depois do React processar o clique — daí o
  // segundo waitFor. Consultar o DOM logo após .click() devolve null.
  await waitFor(() => expect(document.querySelector('.batalha-mesa-painel .batalha-fighter')).toBeTruthy());
  return document.querySelector('.batalha-mesa-painel .batalha-fighter');
};

/* A MESA DO JOGADOR (08/11/2026): os botões do turno são os do Mestre, com
   nome escrito (BotoesDoTurno) — os círculos só com ícone eram do card
   flutuante. O Desistir segue fora do card do jogador (14/09/2026). */
describe('ações do turno — os botões do Mestre, com nome', () => {
  // Apoio entra em Magia (08/11/2026): as magias de apoio são magias.
  // O próprio card é de uso pessoal (10/11/2026): Atacar mora no card do inimigo.
  it('Magia, Técnica, Habilidade, Item, Mover e Encerrar a vez — sem Atacar', async () => {
    const { container } = montar([lutador()]);
    const menu = await abrirCardDe(container, 'Yuldrous');
    const botoes = [...menu.querySelectorAll('.batalha-turno button')];
    expect(botoes.map((b) => b.getAttribute('aria-label')))
      .toEqual(['Magia', 'Técnica', 'Habilidade', 'Item', 'Mover', 'Encerrar a vez']);
    // O nome à vista, e só um dourado: Encerrar a vez.
    botoes.forEach((b) => expect(b.textContent.trim()).toBe(b.getAttribute('aria-label')));
    expect(menu.querySelectorAll('.batalha-turno .batalha-acao-encerrar')).toHaveLength(1);
    expect(menu.querySelector('.btn-desistir')).toBeNull();
  });

  it('sem magia: o botão nasce apagado e diz por quê', async () => {
    const { container } = montar([lutador()]);
    const menu = await abrirCardDe(container, 'Yuldrous');
    const atacar = [...menu.querySelectorAll('.batalha-turno button')].find((b) => b.getAttribute('aria-label') === 'Magia');
    expect(atacar.disabled).toBe(true);
    // E diz mesmo (08/11/2026): o BotaoAcaoMenu sobrescrevia o próprio
    // onMouseEnter com undefined e o balão do motivo nunca abria.
    fireEvent.pointerOver(atacar);
    await waitFor(() => expect(document.querySelector('.mn-tip')?.textContent || '').toMatch(/magia/i));
    fireEvent.pointerOut(atacar);
    // A Habilidade não depende de nada: segue acesa.
    const teste = [...menu.querySelectorAll('.batalha-turno button')].find((b) => b.getAttribute('aria-label') === 'Habilidade');
    expect(teste.disabled).toBe(false);
  });
});

describe('estado dos outros — círculo com ícone, não texto', () => {
  const outro = lutador({
    ref_id: 99, inst_id: 'outro', nome: 'Aliado', ordem: 2,
    atual: false, status: 'desmaiado',
  });

  // Por último na linha do nome, junto das pools, desde 14/09/2026.
  it('o estado alheio aparece como ícone no fim da linha do nome', async () => {
    const { container } = montar([lutador(), outro]);
    const menu = await abrirCardDe(container, 'Aliado');
    const pill = menu.querySelector('.batalha-card-pools-nome .batalha-stat-estado');
    expect(pill, 'o estado do outro combatente precisa estar na linha do nome').toBeTruthy();
    expect(pill.parentElement.lastElementChild).toBe(pill);
    expect(pill.querySelector('i')).toBeTruthy();
    expect(pill.textContent.trim(), 'o nome do estado foi pro tooltip').toBe('');
    expect(pill.getAttribute('aria-label')).toBeTruthy();
  });

  it('o ícone é o do estado — desmaiado usa o mesmo do mapa único', async () => {
    const { container } = montar([lutador(), outro]);
    const menu = await abrirCardDe(container, 'Aliado');
    const ic = menu.querySelector('.batalha-card-pools-nome .batalha-stat-estado i');
    // Desmaiado é a Ação negativa: o ti-sparkles roxo (01/12/2026, "só os ícones").
    expect(ic.className).toContain('ti-sparkles');
  });

  it('no PRÓPRIO card não há pill de estado — o card inteiro já é do jogador', async () => {
    const { container } = montar([lutador()]);
    const menu = await abrirCardDe(container, 'Yuldrous');
    expect(menu.querySelector('.batalha-stat-estado')).toBeNull();
  });
});

/* 08/11/2026: "Eu quero que o menu lateral direito do personagem, apareça para
   ele mesmo fora de sua vez, sem as ações" — e ele aparecia vazio. */
describe('fora da vez: o painel mostra o próprio personagem, sem ações', () => {
  it('a vez é do Orc: o painel é o meu card, sem botões do turno', async () => {
    const orc = lutador({ ref_id: 99, inst_id: 'orc', nome: 'Orc', tipo: 'criatura', ordem: 0, atual: true, pos: { x: 20, y: 10 } });
    // O reforço chegando vem PRIMEIRO na lista e não está no tabuleiro.
    const chegando = lutador({ ref_id: 98, inst_id: 'chega', nome: 'Goblin', tipo: 'criatura', atual: false, status: 'chegando' });
    const { container } = montar([chegando, lutador({ atual: false }), orc]);
    await waitFor(() => expect(container.querySelector('.batalha-token')).toBeTruthy());
    await waitFor(() => expect(document.querySelector('.batalha-mesa-painel .batalha-fighter-nome')).toBeTruthy());
    expect(document.querySelector('.batalha-mesa-painel .batalha-fighter-nome').textContent).toBe('Yuldrous');
    expect(document.querySelector('.batalha-mesa-painel .batalha-turno')).toBeNull();
  });
  it('o id do personagem como texto também acha o personagem', async () => {
    globalThis.supabaseClient = fakeSupabase({ personagens: [], itens: [], magias: [], tecnicas: [], habilidades: [], criaturas: [] });
    const orc = lutador({ ref_id: 99, inst_id: 'orc', nome: 'Orc', tipo: 'criatura', ordem: 0, atual: true, pos: { x: 20, y: 10 } });
    render(<BatalhaJogadorView batalha={batalha([orc, lutador({ atual: false })])} pjAtivoId={String(EU)} lang="pt" onVoltar={() => {}} />);
    await waitFor(() => expect(document.querySelector('.batalha-mesa-painel .batalha-fighter-nome')).toBeTruthy());
    expect(document.querySelector('.batalha-mesa-painel .batalha-fighter-nome').textContent).toBe('Yuldrous');
  });
});

/* 08/11/2026: fora da vez, o jogador CONSULTA suas magias, técnicas e
   habilidades — só ver. */
describe('fora da vez: consultar', () => {
  it('o card do próprio personagem oferece Habilidades e abre a leitura', async () => {
    globalThis.supabaseClient = fakeSupabase({
      personagens: [{ id: EU, nome: 'Yuldrous', raca: 'Anão', profissao: 'Guerreiro', experiencia: 0,
        habilidades: { correr: 2 }, magias: {}, tecnicas: {}, inventario: { itens: [] } }],
      itens: [], magias: [], tecnicas: [], criaturas: [],
      habilidades: [{ key: 'correr', nome: 'Correr', grupo: 'Manobra', nivel_inicial: 0, custo: 1, descricao: 'Corre mais rápido.' }],
    });
    const orc = lutador({ ref_id: 99, inst_id: 'orc', nome: 'Orc', tipo: 'criatura', ordem: 0, atual: true, pos: { x: 20, y: 10 } });
    render(<BatalhaJogadorView batalha={batalha([orc, lutador({ atual: false })])} pjAtivoId={EU} lang="pt" onVoltar={() => {}} />);
    await waitFor(() => expect(document.querySelector('.batalha-consulta-habilidade')).toBeTruthy());
    expect(document.querySelector('.batalha-mesa-painel .batalha-turno')).toBeNull();
    fireEvent.click(document.querySelector('.batalha-consulta-habilidade'));
    await waitFor(() => expect(document.querySelector('.consulta-modal')).toBeTruthy());
    expect(document.querySelector('.consulta-nome').textContent).toBe('Correr');
    expect(document.querySelector('.consulta-texto').textContent).toBe('Corre mais rápido.');
  });
});

/* 08/11/2026: "Quando for a vez do jogador, sinalize para ele." */
describe('a vez chegou: o aviso', () => {
  it('na minha vez, aparece "É sua vez de atacar!" (10/11/2026); fora dela, não', async () => {
    montar([lutador({ atual: true })]);
    await waitFor(() => expect(document.querySelector('.batalha-aviso-vez')).toBeTruthy());
    expect(document.querySelector('.batalha-aviso-vez').textContent).toMatch(/É sua vez de atacar!/);
    cleanup();
    const orc = lutador({ ref_id: 99, inst_id: 'orc', nome: 'Orc', tipo: 'criatura', ordem: 0, atual: true, pos: { x: 20, y: 10 } });
    montar([orc, lutador({ atual: false })]);
    await waitFor(() => expect(document.querySelector('.batalha-token')).toBeTruthy());
    expect(document.querySelector('.batalha-aviso-vez')).toBeNull();
  });
});
