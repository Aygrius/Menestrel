/* ============================================================
   magia-afeta.test.js — o campo que a magia afeta (02/12/2026)
   ============================================================
   Usuário: "Eu preciso de um novo campo em magia, entre 'valor base' e 'área'
   para dizer qual campo aquela magia vai afetar [...] Atualmente eu não
   consigo dizer que uma magia Curas Físicas 3 é melhor que Curas Físicas 1".
   Valor base + Multiplicador (por nível) no campo de Afeta, na Direta e na
   Indireta; o benefício não se resiste.
   ============================================================ */
import { describe, it, expect, beforeAll } from 'vitest';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../01-core/condicoes.jsx';
import './batalha.jsx';
import './tabuleiro.jsx';

let M;
beforeAll(() => { M = window.MotorBatalha; });

const CURAS = { key: 'curas_fisicas', nome: 'Curas Físicas', forma: 'Indireta', elemento: 'celestial',
  dano_base: 4, multiplicador: 4, afeta: 'energia_fisica', duracao: 'Instantânea', alvos: 1 };
const HEROICAS = { ...CURAS, key: 'curas_heroicas', nome: 'Curas Heroicas', dano_base: 8, afeta: 'energia_heroica' };
const lutador = (extra) => ({
  tipo: 'pj', ref_id: 'A', inst_id: 'A', nome: 'A', ordem: 1, status: 'ativo', vb: 20,
  pa_max: 2, pa_rest: 2, ef: 2, ef_max: 40, eh: 0, eh_max: 40, ar: 0, ar_max: 0,
  karma: 0, karma_max: 0, res: 0, res_max: 0, status_temp: [], ...extra,
});

describe('Afeta', () => {
  it('Curas Físicas cura mais a cada nível: 4, 8, 12, 16, 20', () => {
    expect([1, 3, 5, 7, 9].map((n) => M.aplicarEfeitoMagia(lutador(), CURAS, n).ef - 2)).toEqual([4, 8, 12, 16, 20]);
  });
  it('Curas Heroicas vai para a energia heroica', () => {
    const p = M.aplicarEfeitoMagia(lutador(), HEROICAS, 3);
    expect(p.eh).toBe(12);
    expect(p.ef).toBe(2);
  });
  it('o benefício não se resiste; o prejuízo indireto, sim', () => {
    expect(M.exigeResistencia(CURAS)).toBeNull();
    expect(M.exigeResistencia({ ...CURAS, dano_base: -4 })).toBe('rm');
  });
  it('a cura mira o aliado; o valor negativo, o inimigo', () => {
    expect(M.alvoDaMagiaPorCampos(CURAS)).toBe('aliado');
    expect(M.alvoDaMagiaPorCampos({ ...CURAS, dano_base: -4 })).toBe('inimigo');
  });
  it('velocidade: o valor vira condição pela Duração', () => {
    const lenta = { ...CURAS, forma: 'Direta', dano_base: -4, multiplicador: 2, afeta: 'velocidade', duracao: '3 rodadas' };
    expect(M.danoMagiaNoNivel(lenta, 3)).toBe(0);   // não é golpe
    const p = M.aplicarEfeitoMagia(lutador(), lenta, 3);
    const st = p.status_temp.find((s) => s.condicao === 'velocidade');
    expect(st.valor).toBe(-6);
    expect(st.rodadas_rest).toBe(3);
  });
  it('sem Afeta gravado, a direta segue golpeando a energia física', () => {
    const bola = { key: 'b', nome: 'B', forma: 'Direta', dano_base: -12, multiplicador: 6 };
    expect(M.afetaDaMagia(bola)).toBe('energia_fisica');
    expect(M.danoMagiaNoNivel(bola, 3)).toBe(18);
  });
});
