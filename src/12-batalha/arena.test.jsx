/* ============================================================
   arena.test.jsx — a Arena do jogador (01/12/2026)
   ============================================================
   "O participante criador será controlado pelo jogador, os demais escolhidos
    vão entrar no modo automático. Toda nova arena vai começar com os
    personagens em sua melhor forma [...]. Ao final da Arena, todos os
    participantes não vão levar os danos e efeitos para fora da arena, nem será
    possível pegar itens ou espólio." (usuário)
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
let batalha, arena;
beforeAll(() => {
  batalha = readFileSync(resolve(aqui, 'batalha.jsx'), 'utf8');
  arena = readFileSync(resolve(aqui, 'arena.jsx'), 'utf8');
});

const EU = { id: 1, nome: 'Eco', sobrenome: 'Vale' };
const FICHAS = [EU, { id: 2, nome: 'Nihil' }, { id: 3, nome: 'Yuldrous' }, { id: 4, nome: 'Mira' }];

describe('participantesDaArena', () => {
  it('o personagem do jogador entra sem automático; os escolhidos, no automático e do lado escolhido', () => {
    const lista = window.participantesDaArena(EU, { 2: 'contra', 3: 'comigo', 4: 'fora' }, FICHAS);
    expect(lista.map((p) => [p.ref_id, p.lado, p.auto])).toEqual([
      [1, 'aliados', false],
      [2, 'inimigos', true],
      [3, 'aliados', true],
    ]);
    expect(lista[0].nome).toBe('Eco Vale');
  });

  it('o jogador nunca entra duas vezes, nem marcado como oponente de si mesmo', () => {
    const lista = window.participantesDaArena(EU, { 1: 'contra', 2: 'contra' }, FICHAS);
    expect(lista.filter((p) => p.ref_id === 1)).toHaveLength(1);
  });

  it('cada um nasce numa casa válida e distinta, um lado de cada lado do campo', () => {
    const lista = window.participantesDaArena(EU, { 2: 'contra', 3: 'contra', 4: 'comigo' }, FICHAS);
    const P = window.posValida;
    lista.forEach((p) => expect(P(p.pos)).toBe(true));
    expect(new Set(lista.map((p) => p.pos.x + ',' + p.pos.y)).size).toBe(lista.length);
    const xs = (lado) => lista.filter((p) => p.lado === lado).map((p) => p.pos.x);
    expect(Math.max(...xs('aliados'))).toBeLessThan(Math.min(...xs('inimigos')));
  });

  /* 28/12/2026, usuário: "Permita que o jogador selecione alguns inimigos:
     orcs e goblins." */
  it('orcs e goblins entram contra o jogador, no automático, cada um com a sua instância', () => {
    const CRIS = [{ id: 84, nome: 'Orc', subtipo: 'Orc' }, { id: 62, nome: 'Goblin', subtipo: 'Goblin' }, { id: 7, nome: 'Lobo', subtipo: 'Canino' }];
    const lista = window.participantesDaArena(EU, { 2: 'comigo' }, FICHAS, { 84: 2, 62: 1, 7: 3 }, CRIS);
    const feras = lista.filter((p) => p.tipo === 'criatura');
    expect(feras.map((p) => p.ref_id)).toEqual([84, 84, 62]);   // o Lobo não é da lista
    feras.forEach((p) => { expect(p.lado).toBe('inimigos'); expect(p.auto).toBe(true); expect(window.posValida(p.pos)).toBe(true); });
    expect(new Set(feras.map((p) => p.inst_id)).size).toBe(3);
    expect(new Set(lista.map((p) => p.pos.x + ',' + p.pos.y)).size).toBe(lista.length);
    // Basta um inimigo do bestiário para a trava de "Entrar" abrir.
    expect(window.contagemDaArena({}, { 84: 2, 62: 1 })).toEqual({ contra: 3, comigo: 0 });
    // Nunca mais que o teto por tipo.
    expect(window.participantesDaArena(EU, {}, FICHAS, { 84: 99 }, CRIS).filter((p) => p.tipo === 'criatura')).toHaveLength(window.ARENA_MAX_POR_INIMIGO);
  });

  it('um lado cheio abre outra coluna, sem repetir casa', () => {
    const casas = Array.from({ length: 30 }, (_, k) => window.casaDeArena('inimigos', k));
    expect(new Set(casas.map((c) => c.x + ',' + c.y)).size).toBe(30);
    casas.forEach((c) => expect(window.posValida(c)).toBe(true));
  });

  it('a montagem: só armadura (leve, média e pesada livres), técnicas e magias', () => {
    expect(arena).toMatch(/value: 'leve-livre'/);
    expect(arena).toMatch(/value: 'media-livre'/);
    expect(arena).toMatch(/value: 'pesada-livre'/);
    expect(arena).not.toMatch(/Mão direita|Mão esquerda/);
    expect(arena).not.toMatch(/\['habilidades', 'Habilidades', 'Skills'\]/);
  });

  /* 28/12/2026, usuário: "teremos todas as armas (exceto as mágicas)
     habilitadas no personagem dentro da arena" · "Quero, crie." */
  it('a luta troca de arma: todas as do catálogo com dano, menos as mágicas', () => {
    const cat = {
      espada: { slug: 'espada', nome: 'Espada', categoria_equip: 'arma', dano: 10, grupo_armas: 'CM' },
      adaga: { slug: 'adaga', nome: 'Adaga', categoria_equip: 'arma', dano: 4, grupo_armas: 'CL' },
      flamejante: { slug: 'flamejante', nome: 'Espada Flamejante', categoria_equip: 'arma', dano: 14, grupo_armas: 'CM', magico: true },
      escudo: { slug: 'escudo', nome: 'Escudo', categoria_equip: 'arma', dano: null },
      elmo: { slug: 'elmo', nome: 'Elmo', categoria_equip: 'armadura' },
    };
    expect(window.armasNaoMagicasDaArena(cat).map((it) => it.slug)).toEqual(['adaga', 'espada', 'escudo']);   // o escudo no fim
    // O botão e a janela só existem na arena, e a escolha refaz a ficha de arena.
    expect(batalha).toMatch(/data-acao="armas-arena"/);
    expect(batalha).toMatch(/armasArena && batalha\.arena && catalogos/);
    expect(batalha).toMatch(/reequiparPj\(eu\.ref_id, fichasCruasRef\.current\[eu\.ref_id\], equip\)/);
    // A escolha das mãos entra na ficha de arena por cima da ficha de verdade.
    const ficha = { id: 1, inventario: { itens: [{ instanceId: 'a', slug: 'adaga', equipado: true, slot: 'mao_d' }] } };
    const nova = window.comEquipamentoDeArena(ficha, { mao_d: 'espada' }, cat);
    expect(nova.inventario.itens.filter((it) => it.equipado && it.slot === 'mao_d').map((it) => it.slug)).toEqual(['espada']);
  });

  it('a contagem do passe', () => {
    expect(window.contagemDaArena({ 2: 'contra', 3: 'comigo', 4: 'contra', 5: 'fora' })).toEqual({ contra: 2, comigo: 1 });
  });
});

describe('pjEmForma — todos entram na melhor forma', () => {
  const ficha = {
    id: 9,
    estado_atual: {
      vitalidade: { ef: -3, eh: 0, ka: 1, ar: 2 },
      condicoes: { sono: 40, saude: 35 },
      status: [{ id: 'veneno', nome: 'Envenenado' }],
      outra: 'fica',
    },
    inventario: { itens: [
      { instanceId: 'a', slug: 'cota', res: 1, quebrada: true, equipado: true },
      { instanceId: 'b', slug: 'espada', qtd: 1 },
    ] },
  };
  it('sem vitalidade gravada, condições no neutro e sem status da ficha', () => {
    const f = window.pjEmForma(ficha);
    expect(f.estado_atual.vitalidade).toBeNull();
    expect(f.estado_atual.condicoes).toEqual({});
    expect(f.estado_atual.status).toEqual([]);
    expect(f.estado_atual.outra).toBe('fica');
  });
  it('a armadura volta inteira, e a ficha original não muda', () => {
    const f = window.pjEmForma(ficha);
    expect(f.inventario.itens[0]).toEqual({ instanceId: 'a', slug: 'cota', equipado: true });
    expect(f.inventario.itens[1]).toBe(ficha.inventario.itens[1]);
    expect(ficha.estado_atual.vitalidade.ef).toBe(-3);
    expect(ficha.inventario.itens[0].quebrada).toBe(true);
  });
});

describe('a arena na tela de condução', () => {
  it('é treino marcado como arena — nada vai para a ficha nem há espólio', () => {
    expect(arena).toMatch(/treinamento: true,\s*arena: true/);
    expect(arena).toMatch(/emForma: true/);
  });
  it('o automático e o lado sobrevivem ao snapshot (montarSnapshots monta o personagem do zero)', () => {
    expect(arena).toMatch(/auto: cru\.auto, lado: cru\.lado/);
  });
  it('nasce sem a aprovação do Mestre e sem as ferramentas dele', () => {
    expect(batalha).toMatch(/useState\(!!batalha\.arena\)/);
    expect(batalha).toMatch(/if \(batalha\.arena\) \{\s*const euNaArena = [^\n]*\s*onHeaderActionsChange\(/);
    expect(batalha).toMatch(/estado === 'ativa' && !batalha\.arena && !ehReforco\(p\)/);
    // O nome não abre o menu de estado (envenenar, sangrar, remover).
    expect(batalha).toMatch(/estado === 'ativa' && batalha\.arena \? \(\r?\n\s*<span className=\{'batalha-fighter-nome batalha-nome-estado is-fixo/);
  });
  it('as fichas dos colegas vêm da RPC, em forma', () => {
    expect(batalha).toMatch(/batalha\.arena \? supabaseClient\.rpc\('arena_personagens'/);
    // 05/12/2026: a ficha passa antes pela ficha de arena (tudo liberado); segue entrando em forma.
    expect(batalha).toMatch(/comRouboNaBatalha\(batalha\.arena \? pjEmForma\(ficha\) : ficha/);
  });
});
