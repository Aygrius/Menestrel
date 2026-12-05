/* ============================================================
   armadura-sem-penalidade.test.js — a armadura que não pesa (04/12/2026)
   ============================================================
   Usuário: "As profissões Rastreador e Sacerdote não sofrem penalidade de
   armaduras leves e médias" e "As profissões Bardos e Guerreiro não sofrem
   penalidade de armaduras leves". Três penalidades: velocidade, karma e o
   grau a mais da habilidade com restrição.
   ============================================================ */
import { describe, it, expect, beforeAll } from 'vitest';
import './copy.jsx';
import './constants.jsx';
import './helpers.jsx';
import './inventario-helpers.jsx';
import './game-data.jsx';

let W;
beforeAll(() => { W = window; });

const peca = (tipo) => ({ slug: 'p_' + tipo, nome: 'Peça ' + tipo, grupo: 'Armaduras', categoria_equip: 'armadura',
  slot_equip: 'dorso', tipo_armadura: tipo, defesa: 0, absorcao: 1, resistencia: 1, mod_vel: -2, mod_kar: -2 });
const CAT = { p_L: peca('L'), p_M: peca('M'), p_P: peca('P') };
const veste = (tipo) => [{ instanceId: 'x', slug: 'p_' + tipo, quantidade: 1, equipado: true, slot: 'dorso' }];

const PJ = (profissao, itens) => ({
  nome: 'T', raca: 'Humano', profissao, experiencia: 0,
  atributos: { intelecto: 2, aura: 2, carisma: 0, forca: 0, fisico: 0, agilidade: 0, percepcao: 0 },
  habilidades: {}, inventario: { itens },
});

const delta = (profissao, tipo) => {
  const sem = W.calcularFicha(PJ(profissao, []), CAT).derivadas;
  const com = W.calcularFicha(PJ(profissao, veste(tipo)), CAT).derivadas;
  return { vel: com.velocidade - sem.velocidade, kar: com.karma - sem.karma };
};

describe('quem ignora qual armadura', () => {
  it('Rastreador e Sacerdote: leve e média', () => {
    for (const p of ['Rastreador', 'Sacerdote']) {
      expect(W.profissaoIgnoraArmadura(p, 'L'), p).toBe(true);
      expect(W.profissaoIgnoraArmadura(p, 'M'), p).toBe(true);
      expect(W.profissaoIgnoraArmadura(p, 'P'), p).toBe(false);
    }
  });
  it('Bardo e Guerreiro: só leve', () => {
    for (const p of ['Bardo', 'Guerreiro']) {
      expect(W.profissaoIgnoraArmadura(p, 'L'), p).toBe(true);
      expect(W.profissaoIgnoraArmadura(p, 'M'), p).toBe(false);
    }
  });
  it('Ladino e Mago: nenhuma', () => {
    for (const p of ['Ladino', 'Mago']) expect(W.profissaoIgnoraArmadura(p, 'L'), p).toBe(false);
  });
});

describe('velocidade e karma', () => {
  it('Rastreador de armadura média não perde nada', () => {
    expect(delta('Rastreador', 'M').vel).toBe(0);
    expect(delta('Rastreador', 'M').kar).toBe(0);
  });
  it('Rastreador de armadura pesada perde velocidade', () => {
    expect(delta('Rastreador', 'P').vel).toBe(-2);
  });
  it('Guerreiro: leve não pesa, média pesa', () => {
    expect(delta('Guerreiro', 'L').vel).toBe(0);
    expect(delta('Guerreiro', 'M').vel).toBe(-2);
  });
  it('Mago perde velocidade até na leve', () => {
    expect(delta('Mago', 'L').vel).toBe(-2);
  });
});

describe('o grau a mais da habilidade', () => {
  it('a classe que pesa some quando a profissão a ignora', () => {
    expect(W.classeDaArmaduraQuePesa(veste('M'), CAT, 'Sacerdote')).toBeNull();
    expect(W.classeDaArmaduraQuePesa(veste('P'), CAT, 'Sacerdote')).toBe('P');
    expect(W.classeDaArmaduraQuePesa(veste('L'), CAT, 'Bardo')).toBeNull();
    expect(W.classeDaArmaduraQuePesa(veste('M'), CAT, 'Bardo')).toBe('M');
    expect(W.classeDaArmaduraQuePesa(veste('L'), CAT, 'Ladino')).toBe('L');
  });
});
