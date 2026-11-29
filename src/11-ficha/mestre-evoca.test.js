/* mestre-evoca.test.js — 29/11/2026
   "A lysandra usou a magia curas físicas 5, mas a EF do lamarc não subiu."
   Quem evocou foi o Mestre, pela ficha dela. Só o dono evocava de verdade; o
   Mestre agora evoca, paga o karma do conjurador e a magia pousa no colega na
   hora, pela mesma porta da aprovação (aplicarMagiaNoEstado). */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ficha = readFileSync(resolve(__dirname, './ficha.jsx'), 'utf8');
const corpo = ficha.slice(ficha.indexOf('const aoEvocarMagia = '), ficha.indexOf('// Resultado de um teste de habilidade'));

describe('o Mestre evoca pela ficha do personagem', () => {
  it('pode evocar quem é dono OU Mestre', () => {
    expect(corpo).toContain('const podeEvocar = podeEditarFoto || !!isMestre;');
    expect(corpo).not.toContain('podeEditarFoto &&');
  });
  it('no colega, o Mestre aplica na hora em vez de criar pedido', () => {
    expect(corpo).toContain('const pendente = pendenteBruto && !mestreAplica;');
    expect(corpo).toContain('aplicarMagiaNoEstado(alvoPj.estado_atual, mag, nivel, maxAlvo');
    expect(corpo).toContain(".from('personagens').update({ estado_atual: novoAlvo }).eq('id', alvo.id)");
    expect(corpo).toContain('aplicou: aplicou || mestreAplica');
  });
});
