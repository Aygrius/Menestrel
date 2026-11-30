/* ============================================================
   dano-cascata-modificadores.test.js — a assinatura nova da cascata
   ============================================================
   A Fase 2 precisa que o golpe possa pular a EH (ignora_eh, Derrubado) e
   a AR (ignora_armadura). O mecanismo de pular a EH JÁ EXISTIA — é o que
   o crítico faz. Esta task acrescenta produtores, não mecanismo.

   O primeiro describe é REGRESSÃO: a forma antiga de chamar tem que
   continuar valendo exatamente igual. motor-batalha.test.js cobre as
   mesmas regras e não pode mudar nenhuma expectativa.
   ============================================================ */
import { describe, it, expect, beforeAll } from 'vitest';
import './batalha.jsx';
import './tabuleiro.jsx';

let M;
beforeAll(() => { M = window.MotorBatalha; expect(M.aplicarDanoCascata).toBeTypeOf('function'); });

/* `res` entrou na fixture em 11/09/2026: a armadura virou LIMIAR + pool de
   resistência (ver o cabeçalho de aplicarDanoCascata em motor-batalha.test.js).
   Sem `res`, todo alvo entra com a armadura arrebentada e o limiar nunca é
   exercido — o teste passaria a medir outra coisa. */
const alvo = (over = {}) => ({ eh: 10, eh_max: 10, ar: 5, ar_max: 5, res: 10, res_max: 10, ef: 20, ef_max: 20, status: 'ativo', ...over });

describe('compatibilidade — a forma antiga continua idêntica', () => {
  it('booleano false: come a EH e o resto para no limiar da armadura', () => {
    // 12 de dano: 10 na EH, sobram 2 contra limiar 5 → 2 <= 5, bloqueado
    // inteiro, nem a resistência cai.
    const r = M.aplicarDanoCascata(12, alvo(), false);
    // Desde 30/11/2026 a armadura atacada perde 1 de resistência.
    expect({ eh: r.eh, ar: r.ar, res: r.res, ef: r.ef }).toEqual({ eh: 0, ar: 5, res: 9, ef: 20 });
  });

  it('booleano true pula a EH, como o crítico sempre fez', () => {
    // Pula a EH, e os 12 batem na absorção 5: desde 30/10/2026 ela desconta,
    // então 7 chegam à EF e a armadura perde 1 de resistência.
    const r = M.aplicarDanoCascata(12, alvo(), true);
    expect({ eh: r.eh, ar: r.ar, res: r.res, ef: r.ef }).toEqual({ eh: 10, ar: 5, res: 9, ef: 13 });
  });

  it('sem terceiro argumento não pula nada', () => {
    const r = M.aplicarDanoCascata(3, alvo());
    expect(r.eh).toBe(7);
  });
});

describe('objeto de modificadores', () => {
  it('{ critico: true } é igual ao booleano true', () => {
    const a = M.aplicarDanoCascata(12, alvo(), true);
    const b = M.aplicarDanoCascata(12, alvo(), { critico: true });
    expect({ eh: b.eh, ar: b.ar, ef: b.ef }).toEqual({ eh: a.eh, ar: a.ar, ef: a.ef });
  });

  it('ignoraEh pula a EH e vai bater na absorção da armadura', () => {
    const r = M.aplicarDanoCascata(12, alvo(), { ignoraEh: true });
    expect({ eh: r.eh, ar: r.ar, res: r.res, ef: r.ef }).toEqual({ eh: 10, ar: 5, res: 9, ef: 13 });
  });

  it('ignoraEh contra armadura JÁ arrebentada chega na EF', () => {
    const r = M.aplicarDanoCascata(12, alvo({ res: 0 }), { ignoraEh: true });
    expect({ eh: r.eh, ar: r.ar, ef: r.ef }).toEqual({ eh: 10, ar: 5, ef: 8 });
  });

  it('ignoraArmadura pula a AR mas come a EH', () => {
    const r = M.aplicarDanoCascata(12, alvo(), { ignoraArmadura: true });
    expect({ eh: r.eh, ar: r.ar, ef: r.ef }).toEqual({ eh: 0, ar: 5, ef: 18 });
  });

  it('os dois juntos vão direto na EF', () => {
    const r = M.aplicarDanoCascata(12, alvo(), { ignoraEh: true, ignoraArmadura: true });
    expect({ eh: r.eh, ar: r.ar, ef: r.ef }).toEqual({ eh: 10, ar: 5, ef: 8 });
  });
});

/* Auditoria item 19 (14/11/2026): o elixir de absorção soma em `ar` sem subir
   `ar_max` — e só a armadura de pé descontava, então quem lutava sem armadura
   bebia e não ganhava nada. */
describe('a absorção do elixir protege quem está sem armadura', () => {
  const semArmadura = (over = {}) => alvo({ eh: 0, eh_max: 0, ar: 0, ar_max: 0, res: 0, res_max: 0, ...over });

  it('elixir de +6, golpe de 10: 4 chegam à EF', () => {
    const r = M.aplicarDanoCascata(10, semArmadura({ ar: 6 }));
    expect(r.ef).toBe(16);
    expect(r.ar).toBe(6);   // não é gasto pelo golpe, como a absorção da armadura
  });
  it('golpe até a absorção do elixir: segurado inteiro', () => {
    expect(M.aplicarDanoCascata(5, semArmadura({ ar: 6 })).ef).toBe(20);
  });
  it('armadura toda arrebentada: só o que passa do ar_max protege', () => {
    // ar_max 5 é da armadura (quebrada, não segura); o elixir pôs +3 → ar 8.
    const r = M.aplicarDanoCascata(10, alvo({ eh: 0, eh_max: 0, ar: 8, ar_max: 5, res: 0 }));
    expect(r.ef).toBe(13);
  });
  it('sem elixir e sem armadura, o golpe passa inteiro (como antes)', () => {
    expect(M.aplicarDanoCascata(10, semArmadura()).ef).toBe(10);
  });
  it('ignoraArmadura também fura o elixir', () => {
    expect(M.aplicarDanoCascata(10, semArmadura({ ar: 6 }), { ignoraArmadura: true }).ef).toBe(10);
  });
});

describe('as garantias antigas não mudam', () => {
  it('a EF para no piso de morte e o excedente vira sobra', () => {
    const r = M.aplicarDanoCascata(100, alvo(), { ignoraEh: true, ignoraArmadura: true });
    expect(r.ef).toBe(M.EF_MORTE);
    expect(r.sobra).toBe(100 - (20 - M.EF_MORTE));
    expect(r.status).toBe('morto');
  });

  it('zerar a EH não derruba mais (18/11/2026: só a EF abaixo de 0)', () => {
    const r = M.aplicarDanoCascata(10, alvo());
    expect(r.eh).toBe(0);
    expect(r.status).toBe('ativo');
  });

  it('quem não tem pool de EH não desmaia por EH zero', () => {
    const r = M.aplicarDanoCascata(1, alvo({ eh: 0, eh_max: 0 }));
    expect(r.status).toBe('ativo');
  });
});

describe('reducao_dano — a proteção elemental corta ANTES da cascata', () => {
  /* A redução NÃO entra em aplicarDanoCascata: ela reduz o NÚMERO DE ENTRADA,
     e a cascata segue sem saber que existe. É deliberado — esta é a área com
     mais correções do projeto, e motor-batalha.test.js congela as regras dela.
     Spec §8. */
  const comProtecao = (elemento, valor) => alvo({
    status_temp: [{ id: 'mag_x', nome: 'Proteção', rodadas_rest: 3,
                    efeito: { tipo: 'reducao_dano', valor, elemento } }],
  });

  it('Piroproteção corta dano de fogo', () => {
    expect(M.danoAposReducao(20, comProtecao('fogo', 16), 'fogo')).toBe(4);
  });

  it('Piroproteção NÃO corta dano de água', () => {
    expect(M.danoAposReducao(20, comProtecao('fogo', 16), 'agua')).toBe(20);
  });

  it('Aeroproteção corta dano de ar', () => {
    expect(M.danoAposReducao(20, comProtecao('ar', 16), 'ar')).toBe(4);
  });

  it('Armadura Elemental (elemento null) corta QUALQUER dano elemental', () => {
    const p = comProtecao(null, 8);
    expect(M.danoAposReducao(20, p, 'fogo')).toBe(12);
    expect(M.danoAposReducao(20, p, 'terra')).toBe(12);
  });

  it('proteção elemental NÃO corta dano SEM elemento (dano base)', () => {
    // Toque Gélido causa "dano base": não é elemental, e proteção elemental
    // nenhuma o alcança — nem a genérica.
    expect(M.danoAposReducao(20, comProtecao(null, 8), null)).toBe(20);
  });

  it('piso 0 — redução maior que o dano não vira cura', () => {
    expect(M.danoAposReducao(4, comProtecao('fogo', 16), 'fogo')).toBe(0);
  });

  it('duas proteções que casam SOMAM', () => {
    const p = alvo({ status_temp: [
      { id: 'mag_a', efeito: { tipo: 'reducao_dano', valor: 8,  elemento: 'fogo' } },
      { id: 'mag_b', efeito: { tipo: 'reducao_dano', valor: 16, elemento: null  } },
    ] });
    expect(M.danoAposReducao(30, p, 'fogo')).toBe(6);
  });

  it('sem proteção nenhuma o dano passa inteiro', () => {
    expect(M.danoAposReducao(20, alvo(), 'fogo')).toBe(20);
  });

  it('alvo sem status_temp não quebra', () => {
    expect(M.danoAposReducao(20, { eh: 1 }, 'fogo')).toBe(20);
  });

  it('REGRESSÃO: aplicarDanoCascata continua sem conhecer reducao_dano', () => {
    const p = alvo({ status_temp: [
      { id: 'mag_x', efeito: { tipo: 'reducao_dano', valor: 100, elemento: null } },
    ] });
    const r = M.aplicarDanoCascata(12, p, false);
    expect({ eh: r.eh, ar: r.ar, res: r.res, ef: r.ef })
      .toEqual({ eh: 0, ar: 5, res: 9, ef: 20 });
  });

  it('em conjunto: reduz primeiro, cascata depois', () => {
    // Piroproteção 16 contra golpe de fogo 26 → entra 10 na cascata, come a
    // EH inteira e para no limiar.
    const p = comProtecao('fogo', 16);
    const entrada = M.danoAposReducao(26, p, 'fogo');
    expect(entrada).toBe(10);
    const r = M.aplicarDanoCascata(entrada, p, false);
    expect({ eh: r.eh, ef: r.ef }).toEqual({ eh: 0, ef: 20 });
  });
});

describe('danoFinal — a proteção elemental está LIGADA ao golpe', () => {
  /* As funções puras da Fase 1 existiam e eram testadas, mas nada as chamava:
     Piroproteção cortava dano em teste e não na mesa. danoFinal é o funil
     único dos modificadores, e é onde a redução passou a entrar — junto do
     outro modificador PLANO (mod_dano_max) e antes dos percentuais. */
  const atacante = { status_temp: [] };
  const comPiro = (valor = 16) => alvo({
    status_temp: [{ id: 'mag_piroprotecao', efeito: { tipo: 'reducao_dano', valor, elemento: 'fogo' } }],
  });

  it('golpe de fogo é cortado', () => {
    expect(M.danoFinal(20, atacante, comPiro(), 'fogo')).toBe(4);
  });

  it('golpe de água passa inteiro', () => {
    expect(M.danoFinal(20, atacante, comPiro(), 'agua')).toBe(20);
  });

  it('golpe SEM elemento passa inteiro — arma não é magia elemental', () => {
    expect(M.danoFinal(20, atacante, comPiro(), null)).toBe(20);
    expect(M.danoFinal(20, atacante, comPiro())).toBe(20);
  });

  it('alvo sem proteção não muda nada', () => {
    expect(M.danoFinal(20, atacante, alvo(), 'fogo')).toBe(20);
  });

  it('a redução PLANA entra antes do percentual', () => {
    /* Ordem importa quando as duas incidem. Com Piroproteção −16 e um
       dano_recebido_pct de −75% (Aparar) sobre 20 de fogo:
         plano→percentual: (20 − 16) × 0,25 = 1
         percentual→plano: (20 × 0,25) − 16 = 0
       Vale a primeira, que é a ordem que mod_dano_max já seguia. */
    const p = alvo({ status_temp: [
      { id: 'mag_piroprotecao', efeito: { tipo: 'reducao_dano', valor: 16, elemento: 'fogo' } },
      { id: 'tec_aparar',       efeito: { tipo: 'dano_recebido_pct', valor: -75 } },
    ] });
    expect(M.danoFinal(20, atacante, p, 'fogo')).toBe(1);
  });

  it('proteção maior que o golpe zera, não vira cura', () => {
    expect(M.danoFinal(4, atacante, comPiro(), 'fogo')).toBe(0);
  });
});
