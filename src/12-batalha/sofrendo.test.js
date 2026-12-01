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
  it('golpe que chega à EF põe Sofrendo: −3 de EH por rodada, 5 rodadas', () => {
    const arr = [lutador('A'), lutador('B')];
    const out = M.aplicarGolpeEmAlvo(arr, 0, 1, 6, false);
    expect(out[1].ef).toBeLessThan(20);
    const s = sofrendo(out[1]);
    expect(s).toHaveLength(1);
    expect(s[0].nome).toBe('Sofrendo');
    expect(s[0].rodadas_rest).toBe(5);
    // O efeito mudou no mesmo dia: −3 de EH por rodada (lista de condições).
    expect(s[0].efeito).toEqual({ tipo: 'dano_eh_por_rodada', valor: 3 });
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
    expect(s[0].efeito.valor).toBe(3);
  });

  it('morto não recebe a condição', () => {
    expect(sofrendo(M.comSofrendo(lutador('B', { status: 'morto' })))).toHaveLength(0);
  });
});

/* As condições da lista do usuário (01/12/2026). */
describe('condições de 01/12/2026', () => {
  it('Sofrendo tira 3 de EH na virada, sem tocar a EF nem passar de zero', () => {
    const p = M.comSofrendo(lutador('B', { eh: 5, eh_max: 10 }));
    const r1 = M.processarDanoPorRodada(p);
    expect(r1.participante.eh).toBe(2);
    expect(r1.participante.ef).toBe(20);
    expect(r1.total).toBe(0);          // o "dano" do log é o da EF
    expect(r1.totalEh).toBe(3);
    expect(M.processarDanoPorRodada(r1.participante).participante.eh).toBe(0);
  });

  it('Silenciado não conhece magia nenhuma enquanto durar', () => {
    const st = window.statusAplicadoPeloMestre('silenciado', null, 3, {});
    expect(st.id).toMatch(/^silenciado:/);
    expect(st.rodadas_rest).toBe(3);
    expect(st.efeito).toEqual({ tipo: 'silenciado' });
    const cat = { pjById: {}, magiasByKey: {} };
    expect(M.magiasConhecidasDoAtor({ ...lutador('B'), tipo: 'criatura', status_temp: [st] }, cat)).toEqual([]);
  });

  it('Envenenado −2 e Ferido 1 na EF; Distraído −7 colunas; Caído 1 rodada; Desmaiado 5', () => {
    const S = window.statusAplicadoPeloMestre;
    expect(S('veneno', 9, 2, {}).efeito).toEqual({ tipo: 'dano_por_rodada', valor: 2 });
    expect(S('ferido', 9, 2, {}).efeito).toEqual({ tipo: 'dano_por_rodada', valor: 1 });
    expect(S('distraido', 9, 2, {}).efeito).toEqual({ tipo: 'mod_coluna', valor: -7 });
    expect(S('caido', 0, 4, {}).rodadas_rest).toBe(1);
    expect(S('desmaiado', null, 1, {}).rodadas_rest).toBe(5);
  });

  it('cada condição tem o seu rosto', () => {
    const I = window.ICONE_STATUS;
    expect(I).toMatchObject({
      ativo: 'ti-mood-happy', sofrendo: 'ti-mood-surprised', envenenado: 'ti-mood-look-down',
      desmaiado: 'ti-mood-sad-2', ferido: 'ti-mood-nervous', caido: 'ti-mood-look-left',
      silenciado: 'ti-mood-neutral', morto: 'ti-mood-sad-dizzy', desistiu: 'ti-mood-tongue',
      distraido: 'ti-mood-unamused',
    });
  });
});
