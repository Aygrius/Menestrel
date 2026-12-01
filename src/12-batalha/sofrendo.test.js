/* ============================================================
   sofrendo.test.js — o golpe que chega à EF deixa "Sofrendo"
   ============================================================
   "Adicione a condição 'Sofrendo', todo golpe que atinja a energia física
   causa essa condição. A condição diminui 5 colunas em todas as ações por 5
   rodadas. As rodadas não se somam, mas a cada novo ataque o tempo volta a
   ser 5 rodadas restantes." (usuário, 01/12/2026)
   ============================================================ */
import { describe, it, expect, beforeAll } from 'vitest';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import './batalha.jsx';
import './tabuleiro.jsx';

let M;
beforeAll(() => { M = window.MotorBatalha; expect(M.comSofrendo).toBeTypeOf('function'); });

const lutador = (nome, extra) => ({
  tipo: 'pj', ref_id: nome, inst_id: nome, nome, ordem: 1,
  status: 'ativo', atual: false, vb: 20,
  pa_max: 2, pa_rest: 2, mov_rest: 5, moveu_na_rodada: false,
  ef: 20, ef_max: 20, eh: 0, eh_max: 0, ar: 0, ar_max: 0, karma: 0, karma_max: 0,
  res: 0, res_max: 0, status_temp: [], ...extra,
});
const sofrendo = (p) => (p.status_temp || []).filter((s) => String(s.id).startsWith('sofrendo:'));

describe('Sofrendo', () => {
  it('golpe que chega à EF põe Sofrendo: −5 colunas por 5 rodadas', () => {
    const arr = [lutador('A'), lutador('B')];
    const out = M.aplicarGolpeEmAlvo(arr, 0, 1, 6, false);
    expect(out[1].ef).toBeLessThan(20);
    const s = sofrendo(out[1]);
    expect(s).toHaveLength(1);
    expect(s[0].nome).toBe('Sofrendo');
    expect(s[0].rodadas_rest).toBe(5);
    expect(s[0].efeito).toEqual({ tipo: 'mod_coluna', valor: -5 });
  });

  it('golpe que a EH segura inteiro não põe Sofrendo', () => {
    const arr = [lutador('A'), lutador('B', { eh: 50, eh_max: 50 })];
    const out = M.aplicarGolpeEmAlvo(arr, 0, 1, 6, false);
    expect(out[1].ef).toBe(20);
    expect(sofrendo(out[1])).toHaveLength(0);
  });

  it('novo golpe não soma: fica um só, de volta a 5 rodadas', () => {
    const ferido = { ...M.comSofrendo(lutador('B')) };
    ferido.status_temp = ferido.status_temp.map((s) => ({ ...s, rodadas_rest: 2 }));
    const out = M.aplicarGolpeEmAlvo([lutador('A'), ferido], 0, 1, 6, false);
    const s = sofrendo(out[1]);
    expect(s).toHaveLength(1);
    expect(s[0].rodadas_rest).toBe(5);
    expect(s[0].efeito.valor).toBe(-5);
  });

  it('morto não recebe a condição', () => {
    expect(sofrendo(M.comSofrendo(lutador('B', { status: 'morto' })))).toHaveLength(0);
  });
});
