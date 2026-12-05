/* ============================================================
   automatico-milagre.test.js — o Enviado parado (30/11/2026)
   ============================================================
   Usuário: "O enviado não está agindo, porque?" Duas causas, no mesmo turno:
   1. a jogada escolhia um MILAGRE de dano (Flecha Divina) contra um Vampiro,
      que não recebe milagre — o painel recusava e a vez passava vazia;
   2. sem magia, a arma (Toque) não alcançava, e andar em linha reta até o
      alvo esbarrava no aliado do meio (sem sobreposição de avatares).
   ============================================================ */
import { describe, it, expect, beforeAll } from 'vitest';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../01-core/magias-efeito.jsx';
import '../01-core/tecnicas-efeito.jsx';
import './batalha.jsx';
import './tabuleiro.jsx';

let M;
beforeAll(() => { M = window.MotorBatalha; window.definirObstaculos([]); });

const base = { status: 'ativo', status_temp: [], tecnicas_usadas: [], pa_max: 1, pa_rest: 1, mov_passo: 5, mov_rest: 5, movimentos_na_rodada: 0 };
const vampiro = { ...base, tipo: 'criatura', ref_id: 119, inst_id: 'cri:119', nome: 'Vampiro', subtipo: 'Vampiro', raca: 'Morto', ordem: 1, pos: { x: 40, y: 19 }, pa_rest: 0, ef: 39, ef_max: 39, eh: 192, eh_max: 192 };
const enviado = { ...base, tipo: 'criatura', ref_id: 11, inst_id: 'inv:11', nome: 'Abaddon', ordem: 2, atual: true, auto: true, lado: 'aliados', pos: { x: 36, y: 17 }, ef: 10, ef_max: 10, eh: 112, eh_max: 112, karma: 60, karma_max: 60, estagio: 7, perfil_auto: 'padrao' };
const yuldrous = { ...base, tipo: 'pj', ref_id: 64, inst_id: 'pj:64', nome: 'Yuldrous', ordem: 3, pos: { x: 38, y: 19 }, ef: 24, ef_max: 25, eh: 39, eh_max: 52 };
const FLECHA = { key: 'flecha_divina', nome: 'Flecha Divina', tipo: 'Perdida', custo: 2, classe: 'Milagre', alcance: '100 metros', evocacao: 'Instantânea',
  nivel_1: 'Cause 20 de dano base.', nivel_3: 'Cause 24 de dano base.', nivel_5: 'Cause 28 de dano base.', nivel_7: 'Cause 32 de dano base.' };
const CAT = {
  criById: { 11: { id: 11, nome: 'Enviado II', estagio: 7, ataque: 'Toque', dano_l: 12, dano_m: 12, dano_p: 12, dano_100: 10, magia: 'Flecha Divina', magia_n: 3 } },
  pjById: {}, catalogoBySlug: {}, tecnicasByKey: {}, magiasByKey: { flecha_divina: FLECHA },
};

describe('o automático contra quem não recebe milagre', () => {
  it('não escolhe o milagre de dano contra o vampiro; anda até ele', () => {
    const j = M.decidirJogadaAutomatica(enviado, [vampiro, enviado, yuldrous], CAT, [], []);
    expect(j.tipo).toBe('mover');
  });
  it('a casa de destino é livre e encosta no vampiro', () => {
    const j = M.decidirJogadaAutomatica(enviado, [vampiro, enviado, yuldrous], CAT, [], []);
    const T = window.MotorTabuleiro;
    expect(T.celulaOcupada(j.destino, [vampiro, enviado, yuldrous], enviado)).toBe(false);
    const depois = { ...enviado, pos: j.destino, mov_rest: 3, movimentos_na_rodada: 1 };
    expect(M.decidirJogadaAutomatica(depois, [vampiro, depois, yuldrous], CAT, [], []))
      .toMatchObject({ tipo: 'acao', aba: 'arma', armaNome: 'Toque', alvoId: 'cri:119' });
  });
  /* A Flecha Divina só fere demônios e mortos-vivos (05/12/2026): o alvo
     que a recebe passou de um goblin para um diabrete (tipo Infernal). */
  it('contra quem recebe milagre, a Flecha Divina continua valendo', () => {
    const diabrete = { ...vampiro, nome: 'Diabrete', subtipo: 'Diabrete', raca: 'Infernal' };
    expect(M.decidirJogadaAutomatica(enviado, [diabrete, enviado, yuldrous], CAT, [], []))
      .toMatchObject({ aba: 'magia', magiaKey: 'flecha_divina' });
  });
  it('contra o vivo que não é demônio, o Enviado não escolhe a Flecha Divina', () => {
    const goblin = { ...vampiro, nome: 'Goblin', subtipo: 'Goblin', raca: 'Civilizado' };
    const j = M.decidirJogadaAutomatica(enviado, [goblin, enviado, yuldrous], CAT, [], []);
    expect(j.aba).not.toBe('magia');
  });
});
