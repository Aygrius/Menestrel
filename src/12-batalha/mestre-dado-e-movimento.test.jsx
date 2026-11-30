/* ============================================================
   mestre-dado-e-movimento.test.jsx — 30/11/2026
   ============================================================
   Usuário: "1 - Tirar animação do dado para o mestre. 2 - Movimentação extra
   pós-ataque, todos os combatentes terão."
   ============================================================ */
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import { render, cleanup, act } from '@testing-library/react';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../02-shell/dado-d20.jsx';
import './batalha.jsx';
import './tabuleiro.jsx';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('o dado sem animação', () => {
  it('com instantaneo, roll() entrega o número na hora, sem esperar o giro', () => {
    const ref = { current: null };
    const onRoll = vi.fn();
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    render(<div className="menestrel-ui">{React.createElement(window.DadoD20, { ref, instantaneo: true, onRoll })}</div>);
    act(() => { ref.current.roll(); });
    expect(onRoll).toHaveBeenCalledTimes(1);
    expect(onRoll.mock.calls[0][0]).toBeGreaterThanOrEqual(1);
  });
  it('sem instantaneo, o número só chega depois do giro', () => {
    vi.useFakeTimers();
    const ref = { current: null };
    const onRoll = vi.fn();
    render(<div className="menestrel-ui">{React.createElement(window.DadoD20, { ref, onRoll })}</div>);
    act(() => { ref.current.roll(); });
    expect(onRoll).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(900); });
    expect(onRoll).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
  it('a tela do Mestre liga o contexto; a do Jogador, não', () => {
    const fonte = require('node:fs').readFileSync(require('node:path').resolve(__dirname, './batalha.jsx'), 'utf8');
    expect((fonte.match(/<DadoSemAnimacaoCtx\.Provider value=\{true\}>/g) || []).length).toBe(1);
  });
});

describe('o movimento depois de agir, para todos', () => {
  const base = { status: 'ativo', status_temp: [], pa_max: 1, pa_rest: 0, mov_passo: 5, mov_rest: 5, movimentos_na_rodada: 0 };
  const pj = (over = {}) => ({ ...base, tipo: 'pj', ref_id: 7, inst_id: 'pj:7', nome: 'Lirael', pos: { x: 10, y: 10 }, ...over });
  it('o personagem que agiu sem ter andado segura a vez para andar', () => {
    expect(window.MotorBatalha.querRecuarDepoisDoAtaque(pj(), [pj()])).toBe(true);
  });
  it('já andou, está fora do tabuleiro ou está evocando: a vez passa', () => {
    const Q = window.MotorBatalha.querRecuarDepoisDoAtaque;
    expect(Q(pj({ movimentos_na_rodada: 1 }), [])).toBe(false);
    expect(Q(pj({ pos: null }), [])).toBe(false);
    expect(Q(pj({ magia_pendente: { magia_key: 'x' } }), [])).toBe(false);
    expect(Q(pj({ status: 'desmaiado' }), [])).toBe(false);
  });
});

// 30/11/2026: 'Criar um botão no alvo chamado "Aproximar"' e "Evocações que chamam outro combatente […] devem ter a aprovação do mestre."
describe('aproximar e a invocação com aprovação', () => {
  const base = { status: 'ativo', status_temp: [], pa_max: 1, pa_rest: 1, mov_passo: 5, mov_rest: 5, movimentos_na_rodada: 0 };
  it('Aproximar leva quem está na vez para mais perto do alvo, numa casa livre', () => {
    window.definirObstaculos([]);
    const ator = { ...base, tipo: 'pj', ref_id: 1, inst_id: 'pj:1', pos: { x: 10, y: 10 } };
    const alvo = { ...base, tipo: 'criatura', ref_id: 2, inst_id: 'cri:2', pos: { x: 18, y: 10 } };
    const d = window.MotorBatalha.destinoDeAproximar(ator, alvo, [ator, alvo]);
    const T = window.MotorTabuleiro;
    expect(T.distanciaEntre({ pos: d }, alvo)).toBeLessThan(T.distanciaEntre(ator, alvo));
    expect(T.celulaOcupada(d, [ator, alvo], ator)).toBe(false);
  });
  it('sem passo ou já encostado, não há Aproximar', () => {
    const ator = { ...base, tipo: 'pj', ref_id: 1, inst_id: 'pj:1', pos: { x: 10, y: 10 }, movimentos_na_rodada: 2 };
    const alvo = { ...base, tipo: 'criatura', ref_id: 2, inst_id: 'cri:2', pos: { x: 18, y: 10 } };
    expect(window.MotorBatalha.destinoDeAproximar(ator, alvo, [ator, alvo])).toBeNull();
  });
  it('a invocação de personagem pede aprovação; a da criatura do Mestre, não', () => {
    const Q = window.MotorBatalha.invocacaoPedeAprovacao;
    expect(Q({ tipo: 'pj' })).toBe(true);
    expect(Q({ tipo: 'criatura', dono_pj: 5 })).toBe(true);
    expect(Q({ tipo: 'criatura', invocado_por: 'pj:64:boot' })).toBe(true);
    expect(Q({ tipo: 'criatura' })).toBe(false);
  });
});

// 30/11/2026: "Sempre que um ataque tenha resultado 'rotineiro', o combatente 'encerra sua vez'" e a Resistência à Dor.
describe('rotineiro encerra a vez e a Resistência à Dor', () => {
  const M = () => window.MotorBatalha;
  it('rotineiro zera ações e movimento: a vez não espera nada', () => {
    const p = M().encerrarPorRotineiro({ tipo: 'pj', status: 'ativo', status_temp: [], pa_rest: 2, pa_ataque_extra: 1, mov_rest: 5, movimentos_na_rodada: 0, pos: { x: 3, y: 3 } });
    expect(M().temAcaoRestante(p)).toBe(false);
    expect(M().querRecuarDepoisDoAtaque(p, [p])).toBe(false);
  });
  it('quem tem Resistência à Dor fica de pé com a escolha; sem ela, desmaia', () => {
    const base = { tipo: 'pj', status: 'ativo', status_temp: [], eh: 0, eh_max: 0, ar: 0, res: 0, ef: 3, ef_max: 10, tecnicas_usadas: [] };
    const com = M().aplicarDanoCascata(5, { ...base, resistencia_dor: true });
    expect(com).toMatchObject({ status: 'ativo', escolha_dor: true, ef: -2 });
    const sem = M().aplicarDanoCascata(5, { ...base, resistencia_dor: false });
    expect(sem.status).toBe('desmaiado');
    const gasta = M().aplicarDanoCascata(5, { ...base, resistencia_dor: true, tecnicas_usadas: ['resistencia_a_dor'] });
    expect(gasta.status).toBe('desmaiado');
  });
  it('usar segue lutando e gasta a técnica; não usar desmaia', () => {
    const p = { tipo: 'pj', status: 'ativo', status_temp: [], ef: -2, escolha_dor: true, resistencia_dor: true, tecnicas_usadas: [] };
    const u = M().usarResistenciaADor(p, null);
    expect(u.escolha_dor).toBeUndefined();
    expect(u.desmaio_cumprido).toBe(true);
    expect(u.tecnicas_usadas).toContain('resistencia_a_dor');
    expect(M().desmaiarSemDor(p).status).toBe('desmaiado');
    expect(M().temResistenciaADor({ resistencia_a_dor: 2 })).toBe(true);
    expect(M().temResistenciaADor('Escolta, Resistência à Dor')).toBe(true);
  });
});
