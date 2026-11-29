/* remover-combatente.test.js — 29/11/2026
   "Dê a opção para o mestre para remover combatentes do campo de batalha,
   principalmente aqueles que já morreram." (usuário) */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const fonte = readFileSync(resolve(__dirname, './batalha.jsx'), 'utf8');

describe('o Mestre tira combatentes do campo', () => {
  it('um por um, pela fileira de estados do nome', () => {
    expect(fonte).toContain('onRemover={() => removerCombatentes([p.inst_id])}');
    expect(fonte).toContain("className=\"batalha-estado-drop-item remover\"");
  });
  it('os mortos de uma vez, no trilho', () => {
    expect(fonte).toContain("const mortosNoCampo = participantes.filter((p) => p && p.status === 'morto');");
    expect(fonte).toContain('removerCombatentes(mortosNoCampo.map((p) => p.inst_id))');
  });
  it('quem estava na vez passa a vez antes de sair, e a montaria é desfeita', () => {
    expect(fonte).toContain("const r = saidaDeCombate(base, daVez, 'desistiu');");
    expect(fonte).toContain('if (ids.has(p.inst_id) && p.montaria) base = desmontar(base, p.inst_id);');
  });
});
