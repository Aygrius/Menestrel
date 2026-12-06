/* 06/12/2026, usuário: 'O personagem "Aygrius de Aloe" não possui técnica de
   combate, e eu consigo abrir o menu' — ele tinha técnicas só na fila de
   treino. Técnicas e Magias apagam no trilho quando nada foi APRENDIDO; a
   fila não conta. */
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('a página vazia conta só o aprendido', () => {
  const fonte = fs.readFileSync(path.resolve(__dirname, 'ficha.jsx'), 'utf8');
  const i = fonte.indexOf('const semConhecer = (campo) => {');
  const corpo = fonte.slice(i, i + 300);
  it('sem a fila de treino na conta', () => {
    expect(i).toBeGreaterThan(0);
    expect(corpo).toContain('const aprendidas = pj[campo] || {};');
    expect(corpo).not.toMatch(/comFila|treinos/);
  });
  it('Técnicas e Magias usam a mesma conta', () => {
    expect(fonte).toContain("semConhecer('tecnicas')");
    expect(fonte).toContain("semConhecer('magias')");
  });
});
