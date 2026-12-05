/* ============================================================
   relogio-avaliacao-2026-12-05.test.js — item 4 da avaliação de 04/12/2026
   ============================================================
   Usuário (05/12/2026): "Segue 4." — o relógio da mesa.

   1. O relógio lia o estado do personagem, fazia várias idas ao banco e
      gravava o estado_atual INTEIRO: o que o jogador salvasse nesse meio
      (poção, atividade, status, magia ativa) era apagado. Agora grava só o
      que a hora mudou, sobre a linha de agora (gravarEstadoAtual).
   2. Avançar a hora duas vezes seguidas cobrava em paralelo, as duas sobre a
      mesma leitura. Agora as cobranças entram numa fila.
   3. A âncora era gravada antes da cobrança e nada a devolvia: com a rede
      fora, as horas sumiam (o comentário prometia que ficavam devendo). Agora,
      se NADA foi cobrado, a âncora volta para onde estava.
   4. Pular a data no calendário cobrava centenas de horas num clique, sem
      volta. Acima de 24 horas a tela pergunta antes.
   ============================================================ */
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/clima-desgaste.jsx';

const shell = readFileSync(resolve(__dirname, './shell.jsx'), 'utf8');

describe('1. o relógio grava só o que a hora mudou', () => {
  let patch;
  beforeAll(() => { patch = window.patchDeEstadoComRemocoes; });

  it('patchDeEstadoComRemocoes: só as chaves tocadas, e a que saiu vai como remoção', () => {
    expect(patch).toBeTypeOf('function');
    const antes = { condicoes: { nutricao: 40, sono: 10 }, vitalidade: { ef: 5 }, atividade: { tipo: 'dormindo' }, peso_delta: 2, forma: { tipo: 'lobisomem' } };
    const depois = { condicoes: { nutricao: 36, sono: 10 }, vitalidade: { ef: 5 }, atividade: antes.atividade };
    const p = patch(antes, depois);
    expect(p.condicoes).toEqual({ nutricao: 36 });
    expect('vitalidade' in p).toBe(false);
    expect('atividade' in p).toBe(false);
    expect('peso_delta' in p).toBe(true);
    expect(p.peso_delta).toBeUndefined();
    expect('forma' in p).toBe(true);
  });

  it('a remoção some da linha depois da mescla e do JSON', () => {
    const base = { peso_delta: 2, status: ['x'], condicoes: { nutricao: 40 } };
    const mesclado = window.mesclarEstado(base, patch(base, { status: ['x'], condicoes: { nutricao: 39 } }));
    expect(JSON.parse(JSON.stringify(mesclado))).toEqual({ status: ['x'], condicoes: { nutricao: 39 } });
  });

  it('o desgaste e o tique de clima gravam pelo patch, não a linha inteira', () => {
    expect(shell).toContain('gravarEstadoAtual(pj.id, patchDeEstadoComRemocoes(pj.estado_atual || {}, novo))');
    expect(shell).toContain('gravarEstadoAtual(pj.id, patchDeEstadoComRemocoes(est, novo))');
    const ini = shell.indexOf('const aplicarDesgasteNosPJs = async');
    const fim = shell.indexOf('const cobrarHoras = ', ini);
    expect(shell.slice(ini, fim)).not.toContain("update({ estado_atual: novo })");
  });
});

describe('2. uma cobrança de cada vez', () => {
  it('cobrarHoras entra na fila', () => {
    expect(shell).toContain('const filaDaCobranca = useRef(Promise.resolve());');
    expect(shell).toContain('filaDaCobranca.current = ');
  });
});

describe('3. nada cobrado, a âncora volta', () => {
  it('cobrarHoras devolve a âncora quando não conseguiu ler os personagens', () => {
    expect(shell).toContain('if (r && r.nadaCobrado) await devolverAncora(ancora);');
  });
  it('quem ficou sem cobrar aparece na mesa, não só no console', () => {
    expect(shell).toContain('textoHorasNaoCobradas(');
  });
});

describe('4. pular a data pergunta antes', () => {
  let horas;
  beforeAll(() => { horas = window.horasDoSaltoDeData; });
  it('horasDoSaltoDeData conta da âncora até o dia escolhido, na mesma hora', () => {
    expect(horas).toBeTypeOf('function');
    const hoje = { dia: 5, mes: 3, ano: 10, hora: 14 };
    expect(horas(hoje, { dia: 6, mes: 3, ano: 10 })).toBe(24);
    expect(horas(hoje, { dia: 8, mes: 3, ano: 10 })).toBe(72);
    expect(horas(hoje, { dia: 2, mes: 3, ano: 10 })).toBe(0);     // para trás não cobra
    expect(horas(null, { dia: 2, mes: 3, ano: 10 })).toBe(0);     // mesa sem data
    // A âncora atrasada (horas devendo) entra na conta.
    expect(horas({ ...hoje, decaimento_em: { dia: 4, mes: 3, ano: 10, hora: 14 } }, { dia: 6, mes: 3, ano: 10 })).toBe(48);
  });
  it('acima de 24 horas o calendário abre a confirmação', () => {
    expect(shell).toContain('if (confirmado !== true && horas > 24) { setConfirmarSalto(horas); return; }');
    expect(shell).toContain('onConfirm={() => definirComoDataAtual(true)}');
  });
});
