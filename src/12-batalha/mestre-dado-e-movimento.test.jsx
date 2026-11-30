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
