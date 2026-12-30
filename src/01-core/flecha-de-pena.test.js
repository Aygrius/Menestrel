// A flecha de pena bate mais forte numa classe de criatura (30/12/2026).
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';

beforeAll(async () => {
  await import('./game-data.jsx');
  await import('./inventario-helpers.jsx');
});

describe('bonusContraTipo', () => {
  it('10% quando a classe da criatura é a da flecha', () => {
    expect(window.bonusContraTipo('Morto', { tipo: 'criatura', raca: 'Morto' })).toBe(10);
    expect(window.bonusContraTipo('Místico', { tipo: 'criatura', raca: 'Místico, Dragão' })).toBe(10);
  });
  it('nada contra outra classe, contra personagem ou sem flecha de pena', () => {
    expect(window.bonusContraTipo('Morto', { tipo: 'criatura', raca: 'Animal' })).toBe(0);
    expect(window.bonusContraTipo('Civilizado', { tipo: 'pj', raca: 'Humano' })).toBe(0);
    expect(window.bonusContraTipo(null, { tipo: 'criatura', raca: 'Morto' })).toBe(0);
  });
  it('o nome para a janela do item', () => {
    expect(window.nomeContraTipo('Morto', false)).toBe('mortos-vivos');
    expect(window.nomeContraTipo('Celestial', false)).toBe('criaturas celestiais');
  });
});

describe('a flecha leva a classe até o disparo', () => {
  it('flechasNoInventario devolve `contra`', () => {
    const cat = {
      flecha: { slug: 'flecha', nome: 'Flecha' },
      flecha_arcana: { slug: 'flecha_arcana', nome: 'Flecha Arcana', contra_tipo: 'Morto' },
    };
    const l = window.flechasNoInventario([{ slug: 'flecha', quantidade: 3 }, { slug: 'flecha_arcana', quantidade: 2 }], cat);
    expect(l.find((f) => f.slug === 'flecha').contra).toBeNull();
    expect(l.find((f) => f.slug === 'flecha_arcana').contra).toBe('Morto');
  });
  it('a batalha passa a classe ao dano final', () => {
    const src = readFileSync('src/12-batalha/batalha.jsx', 'utf8');
    expect(src).toMatch(/function danoFinal\(danoBase, atacante, alvo, elemento, contraTipo\)/);
    expect(src).toMatch(/somaDanoPct\(atacante\) \+ pctElemental \+ pctContra/);
    expect(src.match(/extraEfGolpe, contraDoGolpe\)/g).length).toBe(6);
  });
});

describe('a arma e a defesa feitas com o material da classe', () => {
  it('a defesa apara 10% do golpe da criatura da classe, e só dela', () => {
    const pj = { tipo: 'pj', contra_defesa: ['Morto'] };
    expect(window.protecaoContraTipo(pj, { tipo: 'criatura', raca: 'Morto' })).toBe(10);
    expect(window.protecaoContraTipo(pj, { tipo: 'criatura', raca: 'Animal' })).toBe(0);
    expect(window.protecaoContraTipo(pj, { tipo: 'pj', raca: 'Humano' })).toBe(0);
    expect(window.protecaoContraTipo({ tipo: 'pj' }, { tipo: 'criatura', raca: 'Morto' })).toBe(0);
  });
  it('as peças somam: três da mesma classe aparam 30%', () => {
    const pj = { tipo: 'pj', contra_defesa: ['Morto', 'Morto', 'Infernal', 'Morto'] };
    expect(window.protecaoContraTipo(pj, { tipo: 'criatura', raca: 'Morto' })).toBe(30);
    expect(window.protecaoContraTipo(pj, { tipo: 'criatura', raca: 'Infernal' })).toBe(10);
    const cat = { elmo: { slug: 'elmo', defesa: 2 } };
    const itens = [{ slug: 'elmo', contra: 'Morto', vestido: true }, { slug: 'elmo', contra: 'Morto', vestido: true }];
    expect(window.contraDasDefesas(itens, cat)).toEqual(['Morto', 'Morto']);
  });
  it('só peça de defesa em uso entra na lista', () => {
    const cat = { elmo: { slug: 'elmo', defesa: 2 }, espada: { slug: 'espada', dano: 5, defesa: 1 }, bolsa: { slug: 'bolsa' } };
    const itens = [
      { slug: 'elmo', contra: 'Morto', vestido: true }, { slug: 'elmo', contra: 'Infernal' },
      { slug: 'espada', contra: 'Celestial', equipado: true }, { slug: 'bolsa', contra: 'Místico', equipado: true },
    ];
    expect(window.contraDasDefesas(itens, cat)).toEqual(['Morto']);
  });
  it('a arma leva a classe ao golpe', () => {
    const src = readFileSync('src/12-batalha/batalha.jsx', 'utf8');
    expect(src.match(/\(arma\.flecha && arma\.flecha\.contra\) \|\| arma\.contra/g).length).toBe(2);
    expect(src).toMatch(/somaDanoRecebidoPct\(alvo\) - pctProtecao/);
  });
});
