/* ============================================================
   mecanicas-novas-painel-2026-12-05.test.jsx — a aba Técnica, renderizada
   ============================================================
   Irmão de mecanicas-novas-2026-12-05.test.js (as funções puras). Aqui o
   AcaoPanel de verdade, para o que só a tela prova (05/12/2026, "Aprovo
   todas."):

     N2. a técnica de alvo inimigo com mais de um alvo abre a multisseleção
         (a mesma dos aliados), com teto, e manda todos os escolhidos;
     N3. o alvo fora do alcance da técnica aparece com a distância, não pode
         ser escolhido e trava o confirmar com o aviso de alcance.
   ============================================================ */
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import '../01-core/copy.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../01-core/tecnicas-efeito.jsx';
import '../02-shell/dado-d20.jsx';
import './batalha.jsx';
import './tabuleiro.jsx';

let AcaoPanel;
/* A técnica de vários inimigos SEM dado é inventada: as de verdade (Intimidar,
   Rugido Aterrador, Canto) rolam o d20, e o que se afirma aqui é a escolha
   dos alvos, não o dado. Fixture real quebraria no dia em que o número dela
   mudasse. */
const URRO = 'urro_de_teste_multialvo';
beforeAll(() => {
  AcaoPanel = window.AcaoPanel;
  expect(AcaoPanel).toBeDefined();
  window.TECNICA_EFEITO_MAP[URRO] = { modo: 'total', alvo: 'inimigo', rodadas: 1, icone: '📣', maxAlvos: 2,
    efeitos: [{ tipo: 'mod_ataque', sinal: -1 }] };
});
afterAll(() => { delete window.TECNICA_EFEITO_MAP[URRO]; });
afterEach(cleanup);

const CATALOGO = {
  espada_longa: { slug: 'espada_longa', nome: 'Espada Longa', dano: 15, dano_l: 0, dano_m: 1, dano_p: 3,
    ajuste_atributo: 'FOR', grupo_armas: 'CM', alcance: 0 },
};
const TECNICAS = {
  // Sem alcance na linha: vale o da arma (espada, corte: 2 casas).
  resguardar: { key: 'resguardar', nome: 'Resguardar', custo: 2, uso: 'Intermitente', grupo_armas: 'Livre', grupo_armaduras: 'Livre', ajuste: 'agilidade',
    alcance: null, efeito: 'Seu total de Resguardar é subtraído da coluna de ataque do adversário por 2 rodadas.' },
  // 5 metros na linha.
  [URRO]: { key: URRO, nome: 'Urro', custo: 2, uso: 'Intermitente', grupo_armas: 'Livre', grupo_armaduras: 'Livre', ajuste: 'fisico',
    alcance: '5 metros', alvos: 2, efeito: 'Seu total de Urro é subtraído da coluna de ataque de 2 alvos por 1 rodada.' },
};
const PJ = {
  id: 7, nome: 'Duelista', raca: 'Humano', reino: 'Verrogar', profissao: 'Guerreiro',
  intelecto_base: 2, aura_base: 2, carisma_base: 0, forca_base: 2, fisico_base: 2, agilidade_base: 3, percepcao_base: 4,
  experiencia: 60, habilidades: {}, habilidades_bonus: {},
  tecnicas: { resguardar: 3, [URRO]: 3 },
  aprimoramentos: {}, caracterizacao: {}, grupos_armas: { CM: 2 },
  estado_atual: { bonusArmas: {}, condicoes: {} },
  inventario: { itens: [{ slug: 'espada_longa', slot: 'mao_d', equipado: true }] },
};
const ATOR = {
  tipo: 'pj', ref_id: 7, inst_id: 'pj:7', nome: 'Duelista', ordem: 1, status: 'ativo', atual: true, vb: 20,
  pa_max: 2, pa_rest: 2, mov_rest: 5, ef: 30, ef_max: 30, eh: 20, eh_max: 20, ar: 0, ar_max: 0, karma: 0, karma_max: 0,
  rf: 8, rm: 6, defesa_sigla: 'L', defesa_valor: 12, status_temp: [], tecnicas_usadas: [], condicoes: {}, pos: { x: 0, y: 0 },
};
const bicho = (nome, x, ordem) => ({
  tipo: 'criatura', ref_id: nome, inst_id: 'criatura:' + nome, nome, ordem, status: 'ativo', atual: false, vb: 18,
  pa_max: 1, pa_rest: 1, ef: 30, ef_max: 30, eh: 12, eh_max: 12, ar: 0, ar_max: 0, defesa_sigla: 'L', defesa_valor: 11,
  rf: 10, rm: 8, status_temp: [], tecnicas_usadas: [], pos: { x, y: 0 },
});
// Tokens de 2 casas: x=2 encosta (1 m), x=6 fica a 5 m, x=20 a 19 m.
const LOBO = bicho('Lobo', 2, 2);
const URSO = bicho('Urso', 6, 3);
const JAVALI = bicho('Javali', 20, 4);
const CATALOGOS = { pjById: { 7: PJ }, catalogoBySlug: CATALOGO, magiasByKey: {}, tecnicasByKey: TECNICAS };

let payloads;
function montar(extra = {}) {
  payloads = [];
  return render(
    <div className="menestrel-ui">
      <AcaoPanel ator={ATOR} participantes={[ATOR, LOBO, URSO, JAVALI]} catalogos={CATALOGOS} lang="pt"
        onAplicar={() => {}} onAplicarTeste={(p) => { payloads.push(p); }}
        onAplicarItem={() => {}} onAplicarApoio={() => {}} onCancel={() => {}}
        onRolagemPendenteChange={() => {}} rolagemSalva={null} onRolagemSalvaChange={() => {}}
        abaInicial="tecnica_teste" abaUnica="tecnica_teste"
        {...extra} />
    </div>
  );
}
// As opções do seletor que contém `nome` (abre e fecha cada pílula até achar).
const opcoesCom = (nome) => {
  for (const pill of Array.from(document.querySelectorAll('.select-pill-btn'))) {
    fireEvent.click(pill);
    const nomes = Array.from(document.querySelectorAll('.select-pill-drop li')).map((el) => (el.textContent || '').trim());
    fireEvent.click(pill);
    if (nomes.includes(nome)) return nomes;
  }
  return [];
};
const escolher = (nome) => {
  for (const pill of Array.from(document.querySelectorAll('.select-pill-btn'))) {
    fireEvent.click(pill);
    const li = Array.from(document.querySelectorAll('.select-pill-drop li')).find((el) => (el.textContent || '').trim() === nome);
    if (li) { fireEvent.click(li); return; }
    fireEvent.click(pill);
  }
  throw new Error('opção não encontrada: ' + nome);
};
const confirmar = () => document.querySelector('.atacar-confirmar');
const texto = (re) => re.test(document.body.textContent || '');
const pilulas = () => Array.from(document.querySelectorAll('.mn-janela-pilula.acao-aliado'));
const pilula = (re) => pilulas().find((b) => re.test(b.textContent || ''));

describe('N3. o alcance na aba Técnica (alvo único)', () => {
  it('o alvo longe aparece com a distância, como na aba Arma', () => {
    montar();
    escolher('Resguardar');
    expect(opcoesCom('Lobo')).toEqual(['Lobo', 'Urso · 5 m', 'Javali · 19 m']);
  });
  it('ao alcance da arma (2 casas): confirma e manda o alvo', () => {
    montar();
    escolher('Resguardar');
    expect(confirmar().disabled).toBe(false);
    expect(texto(/Alvo fora de alcance/)).toBe(false);
    fireEvent.click(confirmar());
    expect(payloads).toHaveLength(1);
    expect(payloads[0]).toMatchObject({ tipo_teste: 'tecnica', chave: 'resguardar', sem_dado: true });
    expect(payloads[0].alvos_efeito.map((p) => p.nome)).toEqual(['Lobo']);
  });
  it('fora do alcance: o confirmar trava, com o aviso de alcance', () => {
    montar();
    escolher('Resguardar');
    escolher('Urso · 5 m');
    expect(confirmar().disabled).toBe(true);
    expect(texto(/Alvo fora de alcance \(5 m - a arma alcança 2 m\)/)).toBe(true);
    fireEvent.click(confirmar());
    expect(payloads).toHaveLength(0);
  });
});

describe('N2. a técnica de vários inimigos', () => {
  it('abre a multisseleção com o rótulo de alvos e o teto do registro', () => {
    montar({ alvoInicialId: null });
    escolher('Urro');
    expect(texto(/Alvos \(0\/2\)/)).toBe(true);
    expect(texto(/Aliados \(/)).toBe(false);
    expect(pilulas().map((b) => (b.textContent || '').trim())).toEqual(['Lobo', 'Urso', 'Javali · 19 m']);
    // Sem alvo escolhido não confirma.
    expect(confirmar().disabled).toBe(true);
  });
  it('o da linha (5 metros) alcança o Urso; o Javali, longe, não se escolhe', () => {
    montar({ alvoInicialId: null });
    escolher('Urro');
    expect(pilula(/^Urso/).disabled).toBe(false);
    expect(pilula(/^Javali/).disabled).toBe(true);
  });
  it('escolhe dois, lota o teto e manda os dois', () => {
    montar({ alvoInicialId: null });
    escolher('Urro');
    fireEvent.click(pilula(/^Lobo/));
    fireEvent.click(pilula(/^Urso/));
    expect(texto(/Alvos \(2\/2\)/)).toBe(true);
    expect(pilula(/^Lobo/).getAttribute('aria-pressed')).toBe('true');
    expect(confirmar().disabled).toBe(false);
    fireEvent.click(confirmar());
    expect(payloads).toHaveLength(1);
    expect(payloads[0].chave).toBe(URRO);
    expect(payloads[0].alvos_efeito.map((p) => p.nome)).toEqual(['Lobo', 'Urso']);
  });
  it('do tabuleiro, o alvo clicado já vem marcado (é o caminho do automático)', () => {
    montar({ alvoInicialId: URSO.inst_id });
    escolher('Urro');
    expect(texto(/Alvos \(1\/2\)/)).toBe(true);
    expect(pilula(/^Urso/).getAttribute('aria-pressed')).toBe('true');
  });
  it('a técnica de um inimigo só segue no seletor único', () => {
    montar();
    escolher('Resguardar');
    expect(pilulas()).toHaveLength(0);
  });
});
