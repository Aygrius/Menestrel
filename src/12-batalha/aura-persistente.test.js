/* aura-persistente.test.js — 29/11/2026
   "Se o Galadar evoca a magia Aura Divina agora, e daqui 2 rodadas aparece
   uma criatura nova na batalha, o efeito não atinge ela." (usuário) */
import { describe, it, expect, beforeAll } from 'vitest';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/game-data.jsx';
import '../01-core/magias-efeito.jsx';
import './batalha.jsx';
import './tabuleiro.jsx';

let M;
beforeAll(() => { M = window.MotorBatalha; });

const AURA = { key: 'aura_divina', nome: 'Aura Divina', alcance: '20 metros', duracao: '30 rodadas',
  nivel_1: 'A área reduz 1 coluna de ataque.' };
const cat = { magiasByKey: { aura_divina: AURA }, criById: {}, pjById: {} };
const base = { status: 'ativo', status_temp: [], ef: 10, ef_max: 10, eh: 0, eh_max: 0 };
const galadar = { ...base, tipo: 'pj', ref_id: 57, inst_id: 'pj:57', nome: 'Galadar', raca: 'Anão', pos: { x: 5, y: 5 } };
const demonio = (id, x) => ({ ...base, tipo: 'criatura', ref_id: id, inst_id: 'cri:' + id, nome: 'Demônio ' + id, raca: 'Morto', estagio: 1, pos: { x, y: 5 } });

describe('a aura que fica', () => {
  it('a marca no conjurador conta rodadas como status', () => {
    const g = M.comAuraAtiva(galadar, { key: 'aura_divina', nome: 'Aura Divina', nivel: 1, rodadas: 30 });
    const s = g.status_temp.find((x) => x.id === 'aura_aura_divina');
    expect(s).toMatchObject({ rodadas_rest: 30, efeito: { tipo: 'aura_ativa', magia_key: 'aura_divina', nivel: 1 } });
  });
  it('quem chega no raio depois recebe o efeito; sem novos, a lista é a mesma', () => {
    const g = M.comAuraAtiva(galadar, { key: 'aura_divina', nome: 'Aura Divina', nivel: 1, rodadas: 30 });
    const lista = [g, demonio(1, 6)];
    const depois = M.aplicarAurasAtivas(lista, cat);
    const d = depois.find((p) => p.inst_id === 'cri:1');
    expect(d.status_temp.some((s) => s.id === 'mag_aura_divina')).toBe(true);
    expect(M.aplicarAurasAtivas(depois, cat)).toBe(depois);
  });
});
