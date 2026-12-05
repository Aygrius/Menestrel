/* ============================================================
   avaliacao-combate-2026-12-05.test.js — item 3 da avaliação de 04/12/2026
   ============================================================
   Quatro defeitos do combate, achados na avaliação e pedidos pelo usuário em
   05/12/2026 ("Pode seguir."):

   1. O dano de MAGIA passava duas vezes pelos modificadores: o painel
      mandava o dano já finalizado e o motor finalizava de novo (a arma manda
      o bruto). Magia de 20 contra Aparar dava 2 em vez de 5.
   2. A RESISTÊNCIA do jogador (veneno, Sono…) nasce quase sempre na vez de
      outro, e o servidor só aceita gravação do jogador na vez dele: a janela
      ficava na tela e o efeito não entrava. Agora o jogador ANOTA a resposta
      por RPC (como na Resistência à Dor) e a tela do Mestre a aplica.
   3. "Retirar mortos" e "Remover combatente" tiravam o combatente também do
      ENCERRAMENTO: o PJ morto saía da luta com as energias de antes dela, e
      a carne da criatura não era anunciada. Agora quem sai do campo fica
      guardado em `batalhas.retirados` e volta na hora de encerrar.
   4. ENCERRAR de novo depois de uma falha no meio somava outra vez as
      condições e os efeitos temporários na ficha. Agora a ficha leva a marca
      da batalha, e o passo é pulado na segunda tentativa.
   ============================================================ */
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import './batalha.jsx';

const fonte = readFileSync(resolve(__dirname, './batalha.jsx'), 'utf8');
let M;
beforeAll(() => { M = window.MotorBatalha; expect(M).toBeTruthy(); });

/* O trecho do painel que monta a ação de magia: do `tipo: 'magia'` com a
   magia escolhida até o `tipo: 'arma'` seguinte. */
function payloadDeMagia() {
  const ini = fonte.indexOf("magia: escolheKarmaColuna && magia ?");
  const fim = fonte.indexOf("tipo: 'arma',", ini);
  expect(ini, 'o payload de magia do painel').toBeGreaterThan(0);
  expect(fim).toBeGreaterThan(ini);
  return fonte.slice(ini, fim);
}

describe('1. o dano de magia é finalizado uma vez só', () => {
  it('o painel manda o dano BRUTO, como a arma — o motor finaliza contra cada alvo', () => {
    expect(payloadDeMagia()).toContain('dano_bruto: danoBruto');
  });
});

describe('2. a resistência do jogador vale fora da vez dele', () => {
  const pend = (id, extra) => ({ id, nome: 'Sono', tipo: 'rm', alvo_resist: 11, ...(extra || {}) });

  it('resistenciaRespondida acha a pendência que o jogador já respondeu', () => {
    expect(M.resistenciaRespondida).toBeTypeOf('function');
    const a = { inst_id: 'a', tipo: 'pj', ref_id: 1, resistencias_pendentes: [pend('p1')] };
    const b = { inst_id: 'b', tipo: 'pj', ref_id: 2, resistencias_pendentes: [pend('p2'), pend('p3', { resposta: { soma: 14 } })] };
    const r = M.resistenciaRespondida([a, b]);
    expect(r.alvo.inst_id).toBe('b');
    expect(r.pend.id).toBe('p3');
    expect(M.resistenciaRespondida([a])).toBeNull();
  });

  it('quem já foi aplicada nesta tela não volta (o eco de uma gravação antiga)', () => {
    const b = { inst_id: 'b', resistencias_pendentes: [pend('p3', { resposta: { aceitou: true } })] };
    expect(M.resistenciaRespondida([b], new Set(['p3']))).toBeNull();
  });

  it('a janela do jogador pula a pendência já respondida', () => {
    const b = { inst_id: 'b', tipo: 'pj', ref_id: 2,
      resistencias_pendentes: [pend('p2', { resposta: { soma: 14 } }), pend('p3')] };
    const r = M.proximaResistencia([b], () => true, true);
    expect(r.pend.id).toBe('p3');
    const so = { inst_id: 'c', resistencias_pendentes: [pend('p9', { resposta: { soma: 5 } })] };
    expect(M.proximaResistencia([so], () => true, true)).toBeNull();
    // O Mestre (sem o terceiro argumento) segue vendo a primeira, como antes.
    expect(M.proximaResistencia([b], () => true).pend.id).toBe('p2');
  });

  it('o jogador anota a resposta pela RPC, sem depender da vez', () => {
    const ini = fonte.indexOf('const resolverResistenciaDoAlvo = (alvo, pendId, soma) => {', fonte.indexOf('persistJogador = '));
    expect(ini, 'o resolver do lado do Jogador').toBeGreaterThan(0);
    const fim = fonte.indexOf('// ── Item — espelha aplicarItem', ini);
    const trecho = fonte.slice(ini, fim);
    expect(trecho).toContain("rpc('responder_resistencia'");
    expect(trecho).not.toContain('persistJogador(');
  });
});

describe('3. quem sai do campo volta no encerramento', () => {
  it('separarRetirados guarda quem saiu, sem repetir', () => {
    expect(M.separarRetirados).toBeTypeOf('function');
    const base = [{ inst_id: 'a', nome: 'Aldren', status: 'morto' }, { inst_id: 'b', nome: 'Orc' }, { inst_id: 'c', nome: 'Lobo' }];
    const r = M.separarRetirados(base, new Set(['a', 'c']), [{ inst_id: 'c', nome: 'Lobo (antigo)' }]);
    expect(r.ficam.map((p) => p.inst_id)).toEqual(['b']);
    expect(r.retirados.map((p) => p.inst_id).sort()).toEqual(['a', 'c']);
    // O estado de AGORA vale sobre o guardado antes.
    expect(r.retirados.find((p) => p.inst_id === 'c').nome).toBe('Lobo');
  });

  it('participantesDoEncerramento junta os dois, sem duplicar quem voltou ao campo', () => {
    expect(M.participantesDoEncerramento).toBeTypeOf('function');
    const campo = [{ inst_id: 'b' }, { inst_id: 'c', ef: 3 }];
    const fora = [{ inst_id: 'a', status: 'morto' }, { inst_id: 'c', ef: 9 }];
    const todos = M.participantesDoEncerramento(campo, fora);
    expect(todos.map((p) => p.inst_id)).toEqual(['b', 'c', 'a']);
    expect(todos.find((p) => p.inst_id === 'c').ef).toBe(3);
    expect(M.participantesDoEncerramento(campo, null)).toEqual(campo);
    // O PJ que saiu e voltou como reforço (inst_id novo) não é gravado duas vezes.
    const voltou = M.participantesDoEncerramento([{ inst_id: 'n', tipo: 'pj', ref_id: 7 }], [{ inst_id: 'v', tipo: 'pj', ref_id: 7 }]);
    expect(voltou.map((p) => p.inst_id)).toEqual(['n']);
  });

  it('a tela grava os retirados e o encerramento os lê', () => {
    expect(fonte).toContain('persistir({ participantes: next, retirados: foraDoCampo }');
    expect(fonte).toContain('const participantesFinais = participantesDoEncerramento(desmontarTodos(participantes), retirados);');
  });
});

describe('4. encerrar de novo não soma a luta outra vez na ficha', () => {
  it('a ficha leva a marca da batalha, e a marca é reconhecida', () => {
    expect(M.comMarcaDaBatalha).toBeTypeOf('function');
    expect(M.fichaJaRecebeuABatalha).toBeTypeOf('function');
    const marcada = M.comMarcaDaBatalha({ vitalidade: { ef: 5 } }, 153);
    expect(marcada.vitalidade).toEqual({ ef: 5 });
    expect(M.fichaJaRecebeuABatalha(marcada, 153)).toBe(true);
    expect(M.fichaJaRecebeuABatalha(marcada, '153')).toBe(true);
    expect(M.fichaJaRecebeuABatalha(marcada, 154)).toBe(false);
    expect(M.fichaJaRecebeuABatalha({}, 153)).toBe(false);
    expect(M.fichaJaRecebeuABatalha(null, 153)).toBe(false);
  });

  it('o encerramento pula a ficha que já recebeu esta batalha e marca a que grava', () => {
    expect(fonte).toContain('if (fichaJaRecebeuABatalha(estadoAtual, batalha.id)) return { ok: true };');
    expect(fonte).toContain('update({ estado_atual: comMarcaDaBatalha(novoEstado, batalha.id) })');
  });
});
