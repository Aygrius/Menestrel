/* falas-batalha.test.js — 29/11/2026
   "1 vez a cada 3 rodadas, uma mensagem … dos combatentes em batalha, seja dos
   aliados ou dos inimigos, controlados pelo mestre." */
import { describe, it, expect } from 'vitest';
import './falas-batalha.jsx';

const W = window;
const orc = { inst_id: 'cri:1', tipo: 'criatura', ref_id: 1, nome: 'Orc', status: 'ativo', ef: 20, ef_max: 20 };
const lobo = { inst_id: 'cri:2', tipo: 'criatura', ref_id: 2, nome: 'Lobo', raca: 'Animal', status: 'ativo', ef: 20, ef_max: 20 };
const pj = { inst_id: 'pj:1', tipo: 'pj', ref_id: 1, nome: 'Aldren', status: 'ativo' };
const animalDoPj = { ...lobo, inst_id: 'cri:3', dono_pj: 1 };

describe('falaDaRodada', () => {
  it('só nas rodadas 3, 6, 9…', () => {
    expect(W.falaDaRodada([orc], 2)).toBeNull();
    expect(W.falaDaRodada([orc], 3)).not.toBeNull();
    expect(W.falaDaRodada([orc], 6)).not.toBeNull();
  });
  it('só fala quem o Mestre controla: nem o PJ, nem o animal do PJ, nem o caído', () => {
    expect(W.falaDaRodada([pj, animalDoPj], 3)).toBeNull();
    expect(W.falaDaRodada([{ ...orc, status: 'morto' }], 3)).toBeNull();
  });
  it('o inimigo ameaça; o ferido muda de tom; o aliado do Mestre encoraja', () => {
    const f = W.falaDaRodada([orc], 3, () => 0);
    expect(f.texto).toBe('Orc: “Eu matarei todos vocês, vermes!”');
    expect(W.FALAS_DE_BATALHA.inimigo_ferido.some((x) => W.falaDaRodada([{ ...orc, ef: 5 }], 3, () => 0).texto.includes(x))).toBe(true);
    const aliado = W.falaDaRodada([{ ...orc, lado: 'aliados' }], 3, () => 0);
    expect(W.FALAS_DE_BATALHA.aliado.some((x) => aliado.texto.includes(x))).toBe(true);
  });
  it('bicho não fala: faz um gesto', () => {
    const f = W.falaDaRodada([lobo], 3, () => 0);
    expect(f.gesto).toBe(true);
    expect(f.texto).toBe('Lobo rosna e mostra os dentes.');
  });
});
