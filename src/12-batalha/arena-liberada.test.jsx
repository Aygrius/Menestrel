/* ============================================================
   arena-liberada.test.jsx — 05/12/2026
   ============================================================
   Usuário: "Na página de arena, libere para os personagens todas as magias,
   todas as técnicas e todas as habilidades, todas as armas e armaduras, pois
   a intenção é testar."

   · Toda ficha que entra na Arena leva TODAS as magias (no nível máximo),
     TODAS as técnicas e habilidades (no nível do estágio) e TODOS os grupos
     de arma — só na Arena; a ficha de verdade não muda.
   · O jogador escolhe, na montagem, a arma de cada mão e o conjunto de
     armadura do personagem dele, do catálogo inteiro. A escolha viaja no
     participante (`arena_equip`) e a luta a refaz ao recarregar.
   ============================================================ */
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import '../01-core/copy.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../01-core/tecnicas-efeito.jsx';
import '../01-core/magias-efeito.jsx';
import './batalha.jsx';
import './tabuleiro.jsx';
import './arena.jsx';

const aqui = dirname(fileURLToPath(import.meta.url));
const ler = (f) => readFileSync(resolve(aqui, f), 'utf8');

const CAT = {
  magias: ['relampago', 'medo'], tecnicas: ['aparar', 'mira'], habilidades: ['nadar', 'escapar'],
  itensBySlug: {
    adaga: { slug: 'adaga', nome: 'Adaga', categoria_equip: 'arma', grupo_armas: 'CL', maos_outras: 1 },
    montante: { slug: 'montante', nome: 'Montante', categoria_equip: 'arma', grupo_armas: 'CP', maos_outras: 2 },
    elmo: { slug: 'elmo', nome: 'Elmo', categoria_equip: 'armadura', slot_equip: 'cabeca', conjunto: 'media-livre' },
    grevas: { slug: 'grevas', nome: 'Grevas', categoria_equip: 'armadura', slot_equip: 'canela', conjunto: 'media-livre' },
    gorro: { slug: 'gorro', nome: 'Gorro', categoria_equip: 'armadura', slot_equip: 'cabeca', conjunto: 'leve-livre' },
    pao: { slug: 'pao', nome: 'Pão' },
  },
};
const FICHA = {
  id: 7, nome: 'Arnor', experiencia: 0,
  magias: { medo: 1 }, tecnicas: { mira: 1 }, habilidades: { nadar: 9 }, grupos_armas: { CL: 1 },
  inventario: { itens: [
    { instanceId: 'a', slug: 'adaga', quantidade: 1, equipado: true, slot: 'mao_d' },
    { instanceId: 'g', slug: 'gorro', quantidade: 1, equipado: true, slot: 'cabeca' },
    { instanceId: 'p', slug: 'pao', quantidade: 3, equipado: false, slot: null, containerId: null },
  ] },
};

describe('fichaLiberadaNaArena', () => {
  let liberar;
  beforeAll(() => { liberar = window.fichaLiberadaNaArena; });

  it('todas as magias no nível máximo, todas as técnicas e habilidades no nível do estágio', () => {
    expect(liberar).toBeTypeOf('function');
    const f = liberar(FICHA, CAT);
    expect(f.magias).toEqual({ relampago: 5, medo: 5 });
    expect(Object.keys(f.tecnicas).sort()).toEqual(['aparar', 'mira']);
    expect(f.tecnicas.aparar).toBeGreaterThanOrEqual(1);
    // Quem já tem mais que o estágio fica com o que tem.
    expect(f.habilidades.nadar).toBe(9);
    expect(f.habilidades.escapar).toBeGreaterThanOrEqual(1);
  });

  it('todos os grupos de arma, para qualquer arma servir', () => {
    const f = liberar(FICHA, CAT);
    ['CD', 'CI', 'CL', 'CM', 'CP', 'EL', 'EM', 'EP', 'PL', 'PM', 'PP'].forEach((g) => expect(f.grupos_armas[g]).toBeGreaterThanOrEqual(1));
  });

  /* 09/12/2026, usuário: "adicione mais 3 campos [...] técnicas, magias,
     habilidades. Dando opção de usar as que o personagem possui, ou novas". */
  it('com a escolha, só o que foi marcado', () => {
    const f = liberar(FICHA, CAT, { magias: ['relampago'], tecnicas: [], habilidades: ['escapar'] });
    expect(Object.keys(f.magias)).toEqual(['relampago']);
    expect(f.tecnicas).toEqual({});
    expect(Object.keys(f.habilidades)).toEqual(['escapar']);
  });

  it('não mexe na ficha de verdade', () => {
    liberar(FICHA, CAT);
    expect(FICHA.magias).toEqual({ medo: 1 });
    expect(FICHA.tecnicas).toEqual({ mira: 1 });
  });
});

describe('comEquipamentoDeArena', () => {
  let equipar;
  beforeAll(() => { equipar = window.comEquipamentoDeArena; });
  const itens = (f) => f.inventario.itens;
  const naMao = (f, slot) => itens(f).filter((i) => i.equipado && i.slot === slot).map((i) => i.slug);

  it('sem escolha, a ficha fica como está', () => {
    expect(equipar(FICHA, null, CAT.itensBySlug)).toBe(FICHA);
    expect(equipar(FICHA, {}, CAT.itensBySlug)).toBe(FICHA);
  });

  it('a arma escolhida toma a mão; a que estava lá sai da mão sem sumir', () => {
    const f = equipar(FICHA, { mao_d: 'montante' }, CAT.itensBySlug);
    expect(naMao(f, 'mao_d')).toEqual(['montante']);
    expect(itens(f).find((i) => i.instanceId === 'a').equipado).toBe(false);
    expect(itens(f).some((i) => i.slug === 'pao')).toBe(true);
    expect(FICHA.inventario.itens).toHaveLength(3);   // a ficha de verdade não muda
  });

  it('arma de duas mãos esvazia a outra mão e ignora a escolha dela', () => {
    const f = equipar(FICHA, { mao_d: 'montante', mao_e: 'adaga' }, CAT.itensBySlug);
    expect(naMao(f, 'mao_d')).toEqual(['montante']);
    expect(naMao(f, 'mao_e')).toEqual([]);
  });

  it('o conjunto de armadura troca todas as peças vestidas', () => {
    const f = equipar(FICHA, { conjunto: 'media-livre' }, CAT.itensBySlug);
    const vestidas = itens(f).filter((i) => i.equipado && CAT.itensBySlug[i.slug].categoria_equip === 'armadura').map((i) => i.slug + '@' + i.slot).sort();
    expect(vestidas).toEqual(['elmo@cabeca', 'grevas@canela']);
    expect(itens(f).find((i) => i.instanceId === 'g').equipado).toBe(false);
  });

  it('"sem armadura" tira as peças', () => {
    const f = equipar(FICHA, { conjunto: 'nenhuma' }, CAT.itensBySlug);
    expect(itens(f).filter((i) => i.equipado && i.slot === 'cabeca')).toEqual([]);
  });
});

describe('a Arena usa as duas', () => {
  it('a montagem oferece arma e armadura, e a escolha viaja no participante', () => {
    const arena = ler('./arena.jsx');
    expect(arena).toContain('arena_equip: equip');
    expect(arena).toContain('className="arena-equip"');
  });
  it('a luta refaz a ficha liberada ao carregar (e ao recarregar)', () => {
    const batalha = ler('./batalha.jsx');
    expect(batalha).toContain('window.fichaDeArena');
    expect(batalha).toContain('fazerFichaDeArena(p, catArena, equipDaArena(p.id))');
  });
});
