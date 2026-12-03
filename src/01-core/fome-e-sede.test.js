/* ============================================================
   fome-e-sede.test.js — a regra da fome e da sede (03/12/2026)
   ============================================================
   Usuário: "A cada 24 horas, a barra de fome do personagem chega a 50%, e a
   barra de sede chega a 75%, automaticamente." "Se o mestre passar o tempo
   da mesa, os itens consumíveis que diminuem a fome e a sede serão
   consumidos." "Para cada semana com a fome maior que 50%, perde 1kg, para
   cada semana com a fome 0%, ganha 1 kg." "No máximo 25% de seu peso atual
   [...], 90% de sua energia física, 100% do seu karma e 100% de sua energia
   heroica." Respostas: come a 50% e bebe a 75%; a perda cresce de 50% a 100%
   da barra, a pior das duas; a semana olha a fome no instante em que vira.
   ============================================================ */
import { describe, it, expect } from 'vitest';
import './constants.jsx';
import './helpers.jsx';
import './clima-desgaste.jsx';
import './inventario-helpers.jsx';

const W = globalThis;
const AMENO = { agua: 'fresco', vento: 'sem_vento', temperatura: 'agradavel' };
const CAT = {
  racao: { slug: 'racao', nome: 'Ração', efeito_positivo: 'Reduz 40 de Fome.' },
  agua: { slug: 'agua', nome: 'Água', efeito_positivo: 'Reduz 50 de Sede.' },
  espada: { slug: 'espada', nome: 'Espada' },
};
const rodar = (o) => W.desgasteComRefeicoes({ condicoes: { nutricao: 0, hidratacao: 0 }, itens: [],
  catalogoBySlug: CAT, horaInicial: 8, tempo: AMENO, ...o });

describe('um dia de jogo', () => {
  it('a fome chega a 50% e a sede a 75% em 24 horas', () => {
    const c = W.decaimentoPorHoras({ nutricao: 0, hidratacao: 0 }, 8, 24, AMENO);
    expect(c.nutricao).toBeCloseTo(50, 1);
    expect(c.hidratacao).toBeCloseTo(75, 1);
  });
  it('24 viradas de uma hora dão o mesmo que um salto de um dia', () => {
    let c = { nutricao: 0, hidratacao: 0 };
    for (let i = 0; i < 24; i++) c = W.decaimentoPorHoras(c, (8 + i) % 24, 1, AMENO);
    expect(c.nutricao).toBeCloseTo(50, 0);
    expect(c.hidratacao).toBeCloseTo(75, 0);
  });
});

describe('comer e beber sozinho', () => {
  it('come ao chegar em 50% e bebe ao chegar em 75%, e o item sai do inventário', () => {
    const r = rodar({ horas: 24, itens: [{ instanceId: 'a', slug: 'racao', quantidade: 2 }, { instanceId: 'b', slug: 'agua', quantidade: 1 }] });
    expect(r.comidos.map((x) => [x.slug, x.qtd])).toEqual([['racao', 1], ['agua', 1]]);
    expect(r.condicoes.nutricao).toBeLessThan(50);
    expect(r.condicoes.hidratacao).toBeLessThan(75);
    expect(r.itens.find((it) => it.slug === 'racao').quantidade).toBe(1);
    expect(r.itens.find((it) => it.slug === 'agua')).toBeUndefined();
  });
  it('antes do patamar, não come nada e devolve a mesma lista', () => {
    const itens = [{ instanceId: 'a', slug: 'racao', quantidade: 2 }];
    const r = rodar({ horas: 10, itens });
    expect(r.comidos).toEqual([]);
    expect(r.itens).toBe(itens);
  });
  it('o que está à venda ou equipado não é comido', () => {
    const r = rodar({ horas: 24, itens: [{ instanceId: 'a', slug: 'racao', quantidade: 1, equipado: true }] });
    expect(r.comidos).toEqual([]);
  });
});

describe('a balança da semana', () => {
  const semana = 24 * 7;
  it('fome acima de 50% na virada da semana: perde 1 kg', () => {
    const r = rodar({ horas: 1, absInicio: semana - 1, condicoes: { nutricao: 80, hidratacao: 0 }, pesoBase: 70 });
    expect(r.pesoDelta).toBe(-1);
  });
  it('sem fome na virada (abaixo de 25%, a faixa que não cobra): ganha 1 kg', () => {
    const r = rodar({ horas: 1, absInicio: semana * 3 - 1, condicoes: { nutricao: 0, hidratacao: 0 }, pesoBase: 70 });
    expect(r.pesoDelta).toBe(1);
  });
  it('entre 25% e 50%, o peso fica', () => {
    const r = rodar({ horas: 1, absInicio: semana - 1, condicoes: { nutricao: 40, hidratacao: 0 }, pesoBase: 70 });
    expect(r.pesoDelta).toBe(0);
  });
  it('a perda para em 25% do peso', () => {
    const r = rodar({ horas: 1, absInicio: semana - 1, condicoes: { nutricao: 90, hidratacao: 0 }, pesoBase: 70, pesoDelta: -17 });
    expect(r.pesoDelta).toBe(-17);   // ⌊70 × 0,25⌋ = 17
  });
  it('sem data na mesa, não há semana', () => {
    const r = rodar({ horas: 200, condicoes: { nutricao: 90, hidratacao: 0 }, pesoBase: 70 });
    expect(r.pesoDelta).toBe(0);
  });
});

describe('o fator das perdas', () => {
  it('zero até 50%, cresce até a barra cheia, a pior das duas', () => {
    expect(W.fatorDeFomeESede({ nutricao: 50, hidratacao: 40 })).toBe(0);
    expect(W.fatorDeFomeESede({ nutricao: 75, hidratacao: 0 })).toBe(0.5);
    expect(W.fatorDeFomeESede({ nutricao: 60, hidratacao: 100 })).toBe(1);
  });
});
