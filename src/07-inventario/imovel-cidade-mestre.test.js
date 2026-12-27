/* ============================================================
   imovel-cidade-mestre.test.js — o Mestre nomeia a cidade do imóvel
   ============================================================
   Pedido do usuário (06/12/2026): "Quando um personagem compra ou adquire um
   imóvel, ou ganha, o mestre deve definir o local daquele imóvel, nomeando a
   cidade. O personagem só poderá interagir com o imóvel quando estiver na
   mesma cidade do imóvel. Mas poderá ver seu conteúdo."
   ============================================================ */
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import '../01-core/inventario-helpers.jsx';

const W = window;
let n = 0;
const id = () => 'i' + (++n);

describe('o imóvel dado pelo Mestre', () => {
  it('nasce com a cidade e não empilha com outro do mesmo tipo', () => {
    let inv = { itens: [] };
    inv = W.adicionarAoInventario(inv, 'casa', 1, id, { cidade: 'Tronum' });
    inv = W.adicionarAoInventario(inv, 'casa', 1, id, { cidade: 'Farzelo' });
    expect(inv.itens.map((x) => [x.slug, x.quantidade, x.cidade])).toEqual([['casa', 1, 'Tronum'], ['casa', 1, 'Farzelo']]);
  });
  it('sem o extra, a pilha de sempre continua', () => {
    let inv = { itens: [] };
    inv = W.adicionarAoInventario(inv, 'flecha', 5, id);
    inv = W.adicionarAoInventario(inv, 'flecha', 3, id);
    expect(inv.itens).toHaveLength(1);
    expect(inv.itens[0].quantidade).toBe(8);
  });
});

describe('a tela (fonte)', () => {
  const fonte = fs.readFileSync(path.resolve(__dirname, 'inventario.jsx'), 'utf8');
  it('onde o personagem está é o lugar da mesa, e a localização só na falta dele', () => {
    expect(fonte).toMatch(/const localDoPj = pjSelecionado \? String\(lugarAtual \|\| pjSelecionado\.localizacao \|\| ''\) : undefined;/);
  });
  it('longe do imóvel, o recipiente abre só para ver', () => {
    expect(fonte).toMatch(/onRemoverDoContainer=\{imovelLonge\(instanceContainer\) \? null :/);
    expect(fonte).toMatch(/onMoverCasa=\{imovelLonge\(instanceContainer\) \? null : moverCasa\}/);
  });
  it('a cidade só o Mestre define, e o Dar item pede a cidade do imóvel', () => {
    expect(fonte).toMatch(/onDefinirCidade=\{isMestre \? definirCidade : undefined\}/);
    // Desde 27/12/2026 o Dar é a ação expansível da janela do item; o confirmar trava sem a cidade.
    expect(fonte).toMatch(/const pedeCidade = !!\(escolhido && ehPropriedade\(escolhido\)\);/);
    expect(fonte).toMatch(/desativado: pedeCidade && !cidade, onClick: dar/);
  });
});

/* 06/12/2026: "Uma vez que o mestre escolhe a cidade do imóvel, ela não pode
   ser alterada. O jogador nunca pode alterar a cidade." */
describe('a cidade escolhida é fixa', () => {
  const fonte = fs.readFileSync(path.resolve(__dirname, 'inventario.jsx'), 'utf8');
  it('o seletor só aparece para o Mestre e só enquanto não há cidade', () => {
    expect(fonte).toContain("onDefinirCidade && !String(instance.cidade || '').trim()");
  });
  it('a gravação só preenche a cidade vazia', () => {
    expect(fonte).toContain("x.instanceId === instanceId && !String(x.cidade || '').trim() ? { ...x, cidade }");
  });
  it('o banco recusa a troca', () => {
    const sql = fs.readFileSync(path.resolve(__dirname, '../../scripts/sql/imovel-cidade-fixa-2026-12-06.sql'), 'utf8');
    expect(sql).toMatch(/cidade_imovel_fixa/);
  });
});

/* 06/12/2026, usuário: "Coloque a cidade do imóvel já na loja. Faça o
   servidor impedir usar o imóvel longe." A recusa do banco vira a frase. */
describe('o servidor trava o imóvel longe', () => {
  const fonte = require('fs').readFileSync(require('path').resolve(__dirname, '../01-core/inventario-concorrencia.jsx'), 'utf8');
  it('a recusa imovel_longe é traduzida e definitiva', () => {
    expect(fonte).toMatch(/imovel_longe/);
    expect(fonte).toMatch(/err\.motivo === 'imovel_longe'/);
  });
  it('o script do banco carimba a cidade na compra e liga a trava', () => {
    const sql = require('fs').readFileSync(require('path').resolve(__dirname, '../../scripts/sql/imovel-cidade-na-loja-e-trava-2026-12-06.sql'), 'utf8');
    expect(sql).toMatch(/jsonb_build_object\(''cidade'', v_cidade\)/);
    expect(sql).toMatch(/create trigger personagens_inventario_imovel_longe/);
  });
});
