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

// 29/11/2026: "Magias que funcionam em área por mais rodadas, como Aura Divina,
// devem mostrar a animação ao redor do evocador" — a marca leva o raio e o tom.
describe('a aura viva no tabuleiro', () => {
  let M;
  beforeAll(() => { M = window.MotorBatalha; });
  it('a marca guarda o raio e se é hostil', () => {
    const g = M.comAuraAtiva(galadar, { key: 'aura_divina', nome: 'Aura Divina', nivel: 1, rodadas: 30 }, { raio: 4, hostil: true });
    const s = g.status_temp.find((x) => x.id === 'aura_aura_divina');
    expect(s.efeito).toMatchObject({ tipo: 'aura_ativa', raio: 4, hostil: true });
  });
  it('o tabuleiro desenha um anel por marca, ao redor de quem evocou', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const fonte = fs.readFileSync(path.resolve(__dirname, './tabuleiro.jsx'), 'utf8');
    expect(fonte).toMatch(/className: 'batalha-aura-viva'/);
    expect(fonte).toMatch(/const x0 = \(p\.pos\.x - r\) \* cel, y0 = \(p\.pos\.y - r\) \* cel/);
    // 30/11/2026: o círculo é recortado na borda do campo.
    expect(fonte).toMatch(/clipPath: `inset\(/);
  });
});

// 30/11/2026: "O efeito da magia 'Aura Divina' deve ser circular a partir do personagem."
describe('a aura é um círculo', () => {
  let M;
  beforeAll(() => { M = window.MotorBatalha; });
  it('na reta alcança o raio; na diagonal, o canto do quadrado fica de fora', () => {
    const c = { x: 10, y: 10 };
    expect(M.dentroDoCirculo(c, { x: 16, y: 10 }, 4)).toBe(true);    // borda a 4 casas na reta
    expect(M.dentroDoCirculo(c, { x: 17, y: 10 }, 4)).toBe(false);   // 5 casas
    expect(M.dentroDoCirculo(c, { x: 16, y: 16 }, 4)).toBe(false);   // diagonal: no quadrado, fora do círculo
    expect(M.dentroDoCirculo(c, { x: 14, y: 14 }, 4)).toBe(true);    // diagonal perto
  });
});
