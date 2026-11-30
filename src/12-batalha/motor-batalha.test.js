/* ============================================================
   motor-batalha.test.js — funções PURAS do motor de combate
   ============================================================
   Objetivo: CONGELAR o comportamento atual (regras confirmadas em
   06/07/2026) antes das mudanças da Fase 1 (autodano, status_temp
   mecânico, técnica, críticos). Cada mudança de regra deve alterar
   um teste daqui DE PROPÓSITO, nunca por acidente.

   Regras documentadas nos comentários do batalha.jsx:
   • Cascata EH→AR→EF; crítico pula EH; EF fica NEGATIVA até o piso
     EF_MORTE (−15). EF entre 0 e −14 = caído (desmaiado); ≤ −15 = morto.
   • Desmaia só com a EF abaixo de 0 (18/11/2026; antes, a EH zerada também).
   • Tiers de ARMA arredondam pra CIMA (ceil, espelho do Arsenal da
     Ficha); MAGIA arredonda pra baixo (floor — decisão em aberto);
     CRIATURA usa campos dano_25/50/75/100 e floor nos tiers E/A.
   ============================================================ */
import { describe, it, expect, beforeAll } from 'vitest';
import './batalha.jsx';
// processarViradaDeRodada repõe o movimento do tabuleiro (movimentoBase),
// que mora em tabuleiro.jsx — mesma ordem de carga do main.tsx.
import './tabuleiro.jsx';

let M;
beforeAll(() => {
  M = window.MotorBatalha;
  expect(M).toBeDefined();
});

/* ────────────────────────── pontosAcaoPJ ──────────────────────────
   MUDANÇA DE REGRA, 12/09/2026 (usuário): Guerreiro e Ladino especializados
   continuam com duas ações, mas a SEGUNDA só serve para técnica de combate.
   Todo o resto — arma, magia, habilidade, item — sai da primeira.

   Por isso pontosAcaoPJ passou a devolver 1 para TODO MUNDO, e o segundo
   ponto virou pool próprio em pontosAcaoTecnicaPJ. Um número só não
   conseguiria dizer que um dos pontos é restrito, e o Guerreiro especializado
   atacaria duas vezes por rodada.

   Histórico das mudanças de regra nesta constante, todas deliberadas:
     4 especializado / 2 base  → até 09/09/2026
     2 especializado / 1 base  → 09/09/2026
     1 para todos + 1 pool de técnica → 12/09/2026 (atual)

   Se este teste quebrar, foi mudança de regra, não acidente. */
describe('pontosAcaoPJ', () => {
  it('TODA profissão tem 1 ponto de ação livre, especializada ou não', () => {
    expect(M.pontosAcaoPJ({ profissao: 'Guerreiro' })).toBe(1);
    expect(M.pontosAcaoPJ({ profissao: 'Ladino' })).toBe(1);
    expect(M.pontosAcaoPJ({ profissao: 'Guerreiro', especializacao: 'Cavaleiro' })).toBe(1);
    expect(M.pontosAcaoPJ({ profissao: 'Ladino', especializacao: 'Assassino' })).toBe(1);
  });

  it('só Guerreiro e Ladino ESPECIALIZADOS ganham o ponto de técnica', () => {
    expect(M.pontosAcaoTecnicaPJ({ profissao: 'Guerreiro', especializacao: 'Cavaleiro' })).toBe(1);
    expect(M.pontosAcaoTecnicaPJ({ profissao: 'Ladino', especializacao: 'Assassino' })).toBe(1);
  });

  it('sem especialização não há ponto de técnica', () => {
    expect(M.pontosAcaoTecnicaPJ({ profissao: 'Guerreiro' })).toBe(0);
    expect(M.pontosAcaoTecnicaPJ({ profissao: 'Ladino' })).toBe(0);
  });

  it('as demais profissões nunca ganham o ponto de técnica', () => {
    expect(M.pontosAcaoTecnicaPJ({ profissao: 'Mago', especializacao: 'Arcanista' })).toBe(0);
    expect(M.pontosAcaoTecnicaPJ({ profissao: 'Bardo', especializacao: 'Menestrel' })).toBe(0);
  });

  it('as demais profissões têm 1 PA, especializadas ou não', () => {
    expect(M.pontosAcaoPJ({ profissao: 'Mago' })).toBe(1);
    expect(M.pontosAcaoPJ({ profissao: 'Sacerdote' })).toBe(1);
    expect(M.pontosAcaoPJ({ profissao: 'Bardo', especializacao: 'Menestrel' })).toBe(1);
    expect(M.pontosAcaoPJ({ profissao: 'Rastreador', especializacao: 'Batedor' })).toBe(1);
  });
});

/* ──────────────────────── aplicarDanoCascata ─────────────────────── */
/* A ARMADURA MUDOU DE MODELO em 11/09/2026, por decisão do usuário.

   Antes `ar` era uma POÇA que absorvia ponto a ponto e esvaziava: armadura
   5 contra golpe 7 comia 5 e deixava 2 chegarem à EF no mesmo golpe.

   Agora `ar` é um LIMIAR constante e quem se gasta é `res` (resistência =
   durabilidade, vinda de `itens.resistencia`):
     • golpe ATÉ o limiar      → bloqueado inteiro, nem a resistência cai;
     • golpe ACIMA do limiar   → −1 de resistência, EF não é tocada;
     • resistência em 0        → armadura arrebentada, dano passa inteiro.

   As expectativas abaixo mudaram por causa disso, não por regressão. A
   fixture ganhou `res`, sem o qual todo alvo entra com armadura já quebrada
   — que foi exatamente como as 12 falhas apareceram. */
describe('aplicarDanoCascata', () => {
  const pj = (over = {}) => ({
    eh: 10, ar: 5, ef: 10, eh_max: 10, res: 10, res_max: 10, status: 'ativo', ...over,
  });

  it('EF_MORTE é −15 (piso de morte documentado)', () => {
    expect(M.EF_MORTE).toBe(-15);
  });

  it('dano comum consome EH primeiro, sem transbordo', () => {
    const r = M.aplicarDanoCascata(5, pj());
    expect(r).toMatchObject({ eh: 5, ar: 5, ef: 10, status: 'ativo', sobra: 0 });
  });

  it('EH vaza para a armadura: o que passa da absorção chega à EF, e ela perde 1 de resistência', () => {
    // 7 de dano: 3 comem a EH, sobram 4 contra uma absorção de 2. Desde
    // 30/10/2026 a absorção DESCONTA (usuário: absorção 20, golpe 28 → 8 na
    // EF e 1 de resistência): 2 chegam à EF e a armadura paga 1.
    const r = M.aplicarDanoCascata(7, pj({ eh: 3, ar: 2, eh_max: 3 }));
    expect(r).toMatchObject({ eh: 0, ar: 2, res: 9, ef: 8, sobra: 0 });
  });

  // 30/11/2026: "Toda vez que uma armadura for atacada, mesmo que a absorção seja maior que o golpe, a resistência vai cair."
  it('golpe ATÉ o limiar é segurado inteiro, mas custa 1 de resistência', () => {
    const r = M.aplicarDanoCascata(2, pj({ eh: 0, eh_max: 0, ar: 5 }));
    expect(r).toMatchObject({ ar: 5, res: 9, ef: 10 });
  });

  it('resistência em 0 = armadura arrebentada: o dano passa inteiro', () => {
    const r = M.aplicarDanoCascata(6, pj({ eh: 0, eh_max: 0, ar: 5, res: 0 }));
    expect(r).toMatchObject({ ar: 5, res: 0, ef: 4 });
  });

  it('a resistência desce de 1 em 1, por golpe, não pelo tamanho do golpe', () => {
    let r = pj({ eh: 0, eh_max: 0, ar: 2, res: 3, ef: 20 });
    for (let i = 0; i < 3; i += 1) r = M.aplicarDanoCascata(4, r);
    expect(r.res, 'três golpes = três pontos').toBe(0);
    expect(r.ef, 'cada um deixa passar só o que sobra da absorção').toBe(14);
    r = M.aplicarDanoCascata(4, r);
    expect(r.ef, 'arrebentada, o quarto passa inteiro').toBe(10);
  });

  it('EH chegar a 0 não desmaia mais (18/11/2026: só EF abaixo de 0)', () => {
    const r = M.aplicarDanoCascata(7, pj({ eh: 3, ar: 2, eh_max: 3 }));
    expect(r.status).toBe('ativo');
  });

  it('criatura sem pool de EH (eh_max 0) NÃO vive desmaiada por eh===0', () => {
    const r = M.aplicarDanoCascata(2, pj({ eh: 0, eh_max: 0, ar: 5, ef: 10 }));
    expect(r).toMatchObject({ ar: 5, ef: 10, status: 'ativo' });
  });

  it('CRÍTICO pula a EH mas AINDA enfrenta a absorção da armadura', () => {
    // Crítico sempre significou "fura a EH", não "fura a armadura". Quem
    // ignora a armadura é ignoraArmadura (Disparo Certeiro, Explorar
    // Fraqueza), e esse é outro modificador.
    const r = M.aplicarDanoCascata(6, pj(), true);
    expect(r).toMatchObject({ eh: 10, ar: 5, res: 9, ef: 9, status: 'ativo', sobra: 0 });
  });

  it('ignoraArmadura pula o limiar inteiro e vai direto na EF', () => {
    const r = M.aplicarDanoCascata(6, pj({ eh: 0, eh_max: 0 }), { ignoraArmadura: true });
    expect(r).toMatchObject({ ar: 5, res: 10, ef: 4 });
  });

  it('EF fica NEGATIVA: 0 a −14 = caído (desmaiado), não morto', () => {
    const r = M.aplicarDanoCascata(10, pj({ eh: 0, ar: 0, ef: 2, eh_max: 0 }));
    expect(r).toMatchObject({ ef: -8, status: 'desmaiado', sobra: 0 });
  });

  it('EF ≤ −15 mata (transição de ativo OU desmaiado)', () => {
    const r = M.aplicarDanoCascata(15, pj({ eh: 0, ar: 0, ef: 0, eh_max: 0, status: 'desmaiado' }));
    expect(r).toMatchObject({ ef: -15, status: 'morto', sobra: 0 });
  });

  it('overkill: EF trava no piso −15 e o excedente vira sobra', () => {
    const r = M.aplicarDanoCascata(20, pj({ eh: 0, ar: 0, ef: 0, eh_max: 0 }));
    expect(r).toMatchObject({ ef: -15, status: 'morto', sobra: 5 });
  });

  it('quem já está morto continua morto e não absorve nada (tudo vira sobra)', () => {
    const r = M.aplicarDanoCascata(9, pj({ eh: 0, ar: 0, ef: -15, eh_max: 0, status: 'morto' }));
    expect(r).toMatchObject({ ef: -15, status: 'morto', sobra: 9 });
  });

  it('dano negativo/nulo não faz nada; dano fracionário arredonda pra baixo', () => {
    expect(M.aplicarDanoCascata(-5, pj())).toMatchObject({ eh: 10, sobra: 0 });
    expect(M.aplicarDanoCascata(null, pj())).toMatchObject({ eh: 10, sobra: 0 });
    expect(M.aplicarDanoCascata(4.9, pj())).toMatchObject({ eh: 6 });
  });

  it('não muta o participante original', () => {
    const original = pj();
    M.aplicarDanoCascata(8, original);
    expect(original).toMatchObject({ eh: 10, ar: 5, ef: 10, status: 'ativo' });
  });
});

/* ─────────────────────────── colunaAtaque ────────────────────────── */
describe('colunaAtaque', () => {
  const arma = { dano_l: 5, dano_m: 3, dano_p: 1, bonus_ga: 2 };

  it('guarda de nulos → 0', () => {
    expect(M.colunaAtaque(null, {})).toBe(0);
    expect(M.colunaAtaque(arma, null)).toBe(0);
  });

  it('mapeia defesa L/M/P pro campo de dano certo e subtrai defesa_valor', () => {
    expect(M.colunaAtaque(arma, { defesa_sigla: 'L', defesa_valor: 4 })).toBe(3);  // 5+2−4
    expect(M.colunaAtaque(arma, { defesa_sigla: 'M', defesa_valor: 4 })).toBe(1);  // 3+2−4
    expect(M.colunaAtaque(arma, { defesa_sigla: 'P', defesa_valor: 4 })).toBe(-1); // 1+2−4
  });

  it("sigla 'T' e sigla ausente caem no dano_l (comportamento atual)", () => {
    expect(M.colunaAtaque(arma, { defesa_sigla: 'T', defesa_valor: 0 })).toBe(7);
    expect(M.colunaAtaque(arma, { defesa_valor: 0 })).toBe(7);
  });

  it('sigla minúscula é normalizada; campo de dano ausente vale 0', () => {
    expect(M.colunaAtaque(arma, { defesa_sigla: 'm', defesa_valor: 0 })).toBe(5);
    expect(M.colunaAtaque({ bonus_ga: 2 }, { defesa_sigla: 'M', defesa_valor: 4 })).toBe(-2);
  });
});

/* ─────────────────────────── siglaArmadura ───────────────────────── */
describe('siglaArmadura', () => {
  it('preserva L/M/P', () => {
    expect(M.siglaArmadura('L')).toBe('L');
    expect(M.siglaArmadura('M')).toBe('M');
    expect(M.siglaArmadura('P')).toBe('P');
  });

  it("preserva 'T' (armaduras antigas do catálogo — colunaAtaque trata como L)", () => {
    expect(M.siglaArmadura('T')).toBe('T');
    expect(M.colunaAtaque({ dano_l: 5, bonus_ga: 0 }, { defesa_sigla: M.siglaArmadura('T'), defesa_valor: 0 })).toBe(5);
  });

  it('normaliza caixa e espaços', () => {
    expect(M.siglaArmadura(' m ')).toBe('M');
    expect(M.siglaArmadura('p')).toBe('P');
  });

  it('null/vazio/lixo caem em L', () => {
    expect(M.siglaArmadura(null)).toBe('L');
    expect(M.siglaArmadura(undefined)).toBe('L');
    expect(M.siglaArmadura('')).toBe('L');
    expect(M.siglaArmadura('Média')).toBe('L');
  });
});

/* ──────────────────────────── danoNoTier ─────────────────────────── */
describe('danoNoTier', () => {
  it('FC, R, código nulo e arma nula → 0', () => {
    expect(M.danoNoTier({ dano: 10 }, 'FC')).toBe(0);
    expect(M.danoNoTier({ dano: 10 }, 'R')).toBe(0);
    expect(M.danoNoTier({ dano: 10 }, null)).toBe(0);
    expect(M.danoNoTier(null, 'MD')).toBe(0);
  });

  it('ARMA arredonda pra CIMA (ceil — espelho do Arsenal da Ficha)', () => {
    const arma = { dano: 7 };
    expect(M.danoNoTier(arma, 'F')).toBe(2);   // ceil(1.75)
    expect(M.danoNoTier(arma, 'M')).toBe(4);   // ceil(3.5)
    expect(M.danoNoTier(arma, 'D')).toBe(6);   // ceil(5.25)
    expect(M.danoNoTier(arma, 'MD')).toBe(7);
    expect(M.danoNoTier(arma, 'E')).toBe(9);   // ceil(8.75)
    expect(M.danoNoTier(arma, 'A')).toBe(11);  // ceil(10.5)
  });

  it('MAGIA arredonda pra BAIXO (floor — decisão em aberto registrada)', () => {
    const magia = { dano: 7, fonte: 'magia' };
    expect(M.danoNoTier(magia, 'F')).toBe(1);   // floor(1.75)
    expect(M.danoNoTier(magia, 'M')).toBe(3);   // floor(3.5)
    expect(M.danoNoTier(magia, 'D')).toBe(5);   // floor(5.25)
    expect(M.danoNoTier(magia, 'MD')).toBe(7);
    expect(M.danoNoTier(magia, 'E')).toBe(8);   // floor(8.75)
    expect(M.danoNoTier(magia, 'A')).toBe(10);  // floor(10.5)
  });

  // MUDANÇA DELIBERADA (30/08/2026): a criatura NÃO usa mais dano_25/50/75.
  // O formulário de criatura (13-diario) grava só dano_100, então quem era
  // criado pelo app entrava com esses campos NULL e causava 0 de dano em
  // Fraco/Médio/Difícil. Agora os três tiers derivam do dano_100 com ceil,
  // igual à ARMA. Comportamento dos dados existentes é idêntico: nas 185
  // criaturas do banco com dano_100 > 0, as colunas já eram exatamente
  // ceil(dano_100 × n/4) — zero divergências. Ver tiers-criatura.test.js.
  // E/A seguem com floor (divergência de regra pré-existente, intocada).
  it('CRIATURA deriva os seis tiers do dano_100, sempre com ceil', () => {
    // dano_25/50/75 na linha são IGNORADOS de propósito — valores absurdos
    // aqui provam que a derivação manda.
    const cri = { fonte: 'criatura', dano_25: 99, dano_50: 99, dano_75: 99, dano_100: 9 };
    expect(M.danoNoTier(cri, 'F')).toBe(3);   // ceil(9/4)  = 2.25 → 3
    expect(M.danoNoTier(cri, 'M')).toBe(5);   // ceil(9/2)  = 4.5  → 5
    expect(M.danoNoTier(cri, 'D')).toBe(7);   // ceil(27/4) = 6.75 → 7
    expect(M.danoNoTier(cri, 'MD')).toBe(9);
    expect(M.danoNoTier(cri, 'E')).toBe(12);  // ceil(11.25)
    expect(M.danoNoTier(cri, 'A')).toBe(14);  // ceil(13.5)
    expect(M.danoNoTier(cri, 'X')).toBe(0);
  });
});

/* ───────────────────────── ordenarIniciativa ─────────────────────── */
describe('ordenarIniciativa', () => {
  const snaps = [
    { nome: 'Zeca',  tipo: 'pj',       vb: 5 },
    { nome: 'Cão',   tipo: 'criatura', vb: 9 },
    { nome: 'Ana',   tipo: 'criatura', vb: 5 },
    { nome: 'Bruxo', tipo: 'pj',       vb: 5 },
  ];

  it('ordena por VB desc; empate: PJ antes de criatura; depois alfabético', () => {
    const r = M.ordenarIniciativa(snaps);
    expect(r.map((p) => p.nome)).toEqual(['Cão', 'Bruxo', 'Zeca', 'Ana']);
  });

  it('atribui ordem 1..n e não muta a lista original', () => {
    const r = M.ordenarIniciativa(snaps);
    expect(r.map((p) => p.ordem)).toEqual([1, 2, 3, 4]);
    expect(snaps.map((p) => p.nome)).toEqual(['Zeca', 'Cão', 'Ana', 'Bruxo']);
    expect(snaps[0].ordem).toBeUndefined();
  });
});

/* ───────────────────────── interpolarCritico ─────────────────────── */
describe('interpolarCritico', () => {
  const arma = { dano: 10 };

  it('interpola tiers com a mesma regra da arma (ceil) e d175 = ceil(base×1.75)', () => {
    const msg = 'Sofre ${danos.d50} de dano, ou ${d175} se falhar (${danos.d50}).';
    expect(M.interpolarCritico(msg, arma)).toBe('Sofre 5 de dano, ou 18 se falhar (5).');
  });

  it('interpola todos os tokens', () => {
    const msg = '${danos.d25}/${danos.d50}/${danos.d75}/${danos.d100}/${d125}/${d150}';
    expect(M.interpolarCritico(msg, arma)).toBe('3/5/8/10/13/15');
  });

  it('guardas: msg nula → string vazia; arma nula → msg intacta', () => {
    expect(M.interpolarCritico(null, arma)).toBe('');
    expect(M.interpolarCritico('${d125}', null)).toBe('${d125}');
  });

  it('CRITICOS_TABELA tem os 5 tipos × 8 severidades', () => {
    const tipos = Object.keys(M.CRITICOS_TABELA);
    expect(tipos.length).toBe(5);
    for (const t of tipos) expect(Object.keys(M.CRITICOS_TABELA[t]).length).toBe(8);
  });
});

/* ═══════════════════════ FASE 1.1 — Falha Crítica ═══════════════════════ */

describe('FALHA_CRITICA_TABELA (segundo dado do q=0)', () => {
  it('mesmos 5 tipos da CRITICOS_TABELA × 8 qualidades', () => {
    expect(Object.keys(M.FALHA_CRITICA_TABELA).sort())
      .toEqual(Object.keys(M.CRITICOS_TABELA).sort());
    for (const t of Object.keys(M.FALHA_CRITICA_TABELA)) {
      expect(Object.keys(M.FALHA_CRITICA_TABELA[t]).length).toBe(8);
    }
  });

  it('interpola com os MESMOS tokens do crítico (arma dano 10 → q0 = 10)', () => {
    const msg = M.interpolarCritico(M.FALHA_CRITICA_TABELA.CORTE[0], { dano: 10 });
    expect(msg).toContain('10 de dano na EF');
    // 29/11/2026: 'Falha crítica impede apenas a próxima jogada.'
    expect(msg).toContain('perde a próxima jogada');
    expect(msg).not.toContain('${');
  });

  it('o texto da Falha Crítica mostra o autodano JÁ CORTADO em 1/3 (dano 10 → q0 = 3)', () => {
    const msg = M.interpolarFalhaCritica(M.FALHA_CRITICA_TABELA.CORTE[0], { dano: 10 });
    expect(msg).toContain('3 de dano na EF');
    expect(msg).not.toContain('${');
  });

  it('lógica invertida: q3 tem dano leve, q7 não tem consequência mecânica', () => {
    expect(M.FALHA_CRITICA_TABELA.MAGIA[3]).toContain('${danos.d25}');
    expect(M.FALHA_CRITICA_TABELA.MAGIA[7]).not.toContain('dano');
  });
});

describe('FC_EFEITOS (mecânica por qualidade do segundo dado)', () => {
  it('tiers de dano: q0=100% (MD), q1=75% (D), q2=50% (M), q3=25% (F); q4+ sem dano', () => {
    expect(M.FC_EFEITOS[0].danoTier).toBe('MD');
    expect(M.FC_EFEITOS[1].danoTier).toBe('D');
    expect(M.FC_EFEITOS[2].danoTier).toBe('M');
    expect(M.FC_EFEITOS[3].danoTier).toBe('F');
    for (const q of [4, 5, 6, 7]) expect(M.FC_EFEITOS[q].danoTier).toBeUndefined();
  });

  // 29/11/2026: "Falha crítica impede apenas a próxima jogada." Tudo dura 1 rodada.
  it('todo efeito vale só a próxima jogada: q0/q2/q4 tiram a vez; q1/q5/q6 por 1 rodada', () => {
    expect(M.FC_EFEITOS[0].desmaia).toBeUndefined();
    for (const q of [0, 2, 4]) expect(M.FC_EFEITOS[q].status).toMatchObject({ rodadas_rest: 1, efeito: { tipo: 'sem_acoes' } });
    expect(M.FC_EFEITOS[1].status).toMatchObject({ rodadas_rest: 1, efeito: { tipo: 'mod_coluna', valor: -7 } });
    expect(M.FC_EFEITOS[5].status).toMatchObject({ rodadas_rest: 1, efeito: { tipo: 'mod_defesa', valor: -5 } });
    expect(M.FC_EFEITOS[6].status).toMatchObject({ rodadas_rest: 1, efeito: { tipo: 'mod_vb', valor: -5 } });
    expect(M.FC_EFEITOS[7]).toEqual({});
  });
});

describe('aplicarFalhaCritica', () => {
  const atacante = (over = {}) => ({
    eh: 10, ar: 3, ef: 10, eh_max: 10, res: 4, res_max: 4,
    status: 'ativo', status_temp: [], ...over,
  });
  const arma = { dano: 10 };

  it('autodano é UM TERÇO do tier, arredondado pra baixo (06/11/2026)', () => {
    expect(M.FC_AUTODANO_FATOR).toBeCloseTo(1 / 3);
    expect(M.danoAutoinfligido({ dano: 10 }, 'MD')).toBe(3);
    expect(M.danoAutoinfligido({ dano: 6 }, 'MD')).toBe(2);    // sem 1,999… → 1
    expect(M.danoAutoinfligido({ dano: 7 }, 'MD')).toBe(2);   // floor(2.33): nunca passa de 1/3
    expect(M.danoAutoinfligido({ dano: 1 }, 'F')).toBe(0);
  });

  it('q0: dano PULA a EH e bate na armadura, que desconta e se desgasta', () => {
    // O autodano da Falha Crítica sempre pulou a EH — isso não mudou. Desde
    // 30/10/2026 a absorção DESCONTA: 5 contra 3 deixa 2 chegarem à EF e
    // custa 1 de resistência. O desmaio forçado continua valendo, porque vem
    // da regra da Falha Crítica e não do dano.
    const { participante: p, dano } = M.aplicarFalhaCritica(atacante(), { dano: 15 }, 0);
    expect(dano).toBe(5);           // 1/3 de 15
    expect(p.eh).toBe(10);
    expect(p.ar, 'limiar não se gasta').toBe(3);
    expect(p.res, 'quem se gasta é a resistência').toBe(3);
    expect(p.ef, 'o que passou da absorção').toBe(8);
    expect(p.status, 'não desmaia mais (29/11/2026)').toBe('ativo');
    expect(M.statusTemEfeito(p, 'sem_acoes'), 'perde a próxima jogada').toBe(true);
  });

  it('q0 com a armadura já arrebentada: aí sim o autodano chega na EF', () => {
    const { participante: p } = M.aplicarFalhaCritica(atacante({ res: 0 }), arma, 0);
    expect(p.eh).toBe(10);
    expect(p.ef).toBe(7);           // 10 − 1/3 de 10
    expect(p.status).toBe('ativo');
  });

  it('q0 que mata na cascata: morto tem precedência sobre o desmaio', () => {
    const { participante: p } = M.aplicarFalhaCritica(
      atacante({ ar: 0, ef: -10, eh_max: 0, status: 'desmaiado' }), { dano: 15 }, 0);
    expect(p.status).toBe('morto'); // −10 − 5 = −15 ≤ EF_MORTE
  });

  it('q1: 1/3 de 75% + status Ações −7 na próxima jogada; q3: 1/3 de 25%', () => {
    const r1 = M.aplicarFalhaCritica(atacante(), arma, 1);
    expect(r1.dano).toBe(2);        // floor(ceil(7.5) / 3)
    expect(r1.participante.status_temp).toHaveLength(1);
    expect(r1.participante.status_temp[0]).toMatchObject({ rodadas_rest: 1, pula_virada: true, efeito: { tipo: 'mod_coluna', valor: -7 } });
    const r3 = M.aplicarFalhaCritica(atacante(), arma, 3);
    expect(r3.dano).toBe(1);        // floor(ceil(2.5) / 3)
    expect(r3.participante.status_temp).toHaveLength(0);
  });

  it('magia usa floor no tier (q3 com dano 10 → 2, 1/3 → 0)', () => {
    const r = M.aplicarFalhaCritica(atacante(), { dano: 10, fonte: 'magia' }, 3);
    expect(r.dano).toBe(0);         // floor(floor(2.5) / 3)
  });

  it('q4: sem dano, ganha Caído (sem_acoes, 1 rodada); q7: no-op absoluto', () => {
    const a = atacante();
    const r4 = M.aplicarFalhaCritica(a, arma, 4);
    expect(r4.dano).toBe(0);
    expect(r4.participante.ef).toBe(10);
    expect(M.statusTemEfeito(r4.participante, 'sem_acoes')).toBe(true);
    const r7 = M.aplicarFalhaCritica(a, arma, 7);
    expect(r7.participante).toBe(a); // mesma referência — nada mudou
    expect(r7.dano).toBe(0);
  });

  it('ids de status aplicados são únicos (dois FC q4 no mesmo participante)', () => {
    const r1 = M.aplicarFalhaCritica(atacante(), arma, 4);
    const r2 = M.aplicarFalhaCritica(r1.participante, arma, 4);
    const ids = r2.participante.status_temp.map((s) => s.id);
    expect(new Set(ids).size).toBe(2);
  });
});

describe('efeitos de status — helpers puros', () => {
  const st = (tipo, valor, rodadas = null) => ({ id: 'x' + Math.random(), nome: tipo, rodadas_rest: rodadas, efeito: valor === undefined ? { tipo } : { tipo, valor } });

  it('somaEfeitosStatus soma só o tipo pedido; ignora status narrativos (sem efeito)', () => {
    const p = { status_temp: [st('mod_coluna', -7), st('mod_coluna', -2), st('mod_defesa', -5), { id: 'n', nome: 'Envenenado', rodadas_rest: 3 }] };
    expect(M.somaEfeitosStatus(p, 'mod_coluna')).toBe(-9);
    expect(M.somaEfeitosStatus(p, 'mod_defesa')).toBe(-5);
    expect(M.somaEfeitosStatus(p, 'mod_vb')).toBe(0);
    expect(M.somaEfeitosStatus(null, 'mod_vb')).toBe(0);
  });

  it('statusTemEfeito e vbEfetivo', () => {
    const p = { vb: 12, status_temp: [st('sem_acoes', undefined, 2), st('mod_vb', -5)] };
    expect(M.statusTemEfeito(p, 'sem_acoes')).toBe(true);
    expect(M.statusTemEfeito({ status_temp: [] }, 'sem_acoes')).toBe(false);
    expect(M.vbEfetivo(p)).toBe(7);
    expect(M.vbEfetivo({ vb: 12 })).toBe(12);
  });

  it('decrementarStatusTemp: null persiste (fim da batalha); numérico decrementa e expira', () => {
    const arr = [st('mod_defesa', -5, null), st('sem_acoes', undefined, 2), st('sem_acoes', undefined, 1)];
    const d1 = M.decrementarStatusTemp(arr);
    expect(d1).toHaveLength(2);
    expect(d1[0].rodadas_rest).toBe(null);
    expect(d1[1].rodadas_rest).toBe(1);
    const d2 = M.decrementarStatusTemp(d1);
    expect(d2).toHaveLength(1);
    expect(d2[0].efeito.tipo).toBe('mod_defesa');
    expect(M.decrementarStatusTemp(null)).toEqual([]);
  });

  it('ordenarIniciativaEfetiva: mod_vb muda a ordem sem alterar o vb real', () => {
    const a = { nome: 'Ana',  tipo: 'pj', vb: 10, status_temp: [st('mod_vb', -5)] };
    const b = { nome: 'Beto', tipo: 'pj', vb: 8 };
    const r = M.ordenarIniciativaEfetiva([a, b]);
    expect(r.map((p) => p.nome)).toEqual(['Beto', 'Ana']); // 8 > (10−5)
    expect(r.find((p) => p.nome === 'Ana').vb).toBe(10);   // vb real preservado
    expect(r.map((p) => p.ordem)).toEqual([1, 2]);
  });
});

/* ═══════════════════ FASE 1.2 — Dano por rodada (Envenenado) ═══════════════════ */

describe('aplicarDanoDiretoEF (veneno: ignora EH e AR)', () => {
  const pj = (over = {}) => ({ eh: 10, ar: 5, ef: 10, eh_max: 10, status: 'ativo', ...over });

  it('atinge SÓ a EF — EH e AR ficam intactas', () => {
    const r = M.aplicarDanoDiretoEF(4, pj());
    expect(r).toMatchObject({ eh: 10, ar: 5, ef: 6, status: 'ativo', sobra: 0 });
  });

  it('EF ≤ 0 derruba; ≤ −15 mata; overkill vira sobra', () => {
    expect(M.aplicarDanoDiretoEF(12, pj())).toMatchObject({ ef: -2, status: 'desmaiado' });
    expect(M.aplicarDanoDiretoEF(25, pj())).toMatchObject({ ef: -15, status: 'morto', sobra: 0 });
    expect(M.aplicarDanoDiretoEF(30, pj())).toMatchObject({ ef: -15, status: 'morto', sobra: 5 });
  });

  it('desmaiado continua sofrendo veneno; morto não absorve nada', () => {
    const caido = M.aplicarDanoDiretoEF(3, pj({ ef: -5, status: 'desmaiado' }));
    expect(caido).toMatchObject({ ef: -8, status: 'desmaiado' });
    const morto = M.aplicarDanoDiretoEF(9, pj({ ef: -15, status: 'morto' }));
    expect(morto).toMatchObject({ ef: -15, status: 'morto', sobra: 9 });
  });
});

describe('processarDanoPorRodada', () => {
  const veneno = (valor) => ({ id: 'v' + valor, nome: 'Envenenado', rodadas_rest: 3, efeito: { tipo: 'dano_por_rodada', valor } });

  it('soma múltiplos venenos e detalha os eventos pro log', () => {
    const p = { eh: 10, ar: 5, ef: 10, eh_max: 10, status: 'ativo', status_temp: [veneno(2), veneno(3), { id: 'n', nome: 'Cego', rodadas_rest: 2 }] };
    const r = M.processarDanoPorRodada(p);
    expect(r.total).toBe(5);
    expect(r.participante.ef).toBe(5);
    expect(r.participante.eh).toBe(10);
    expect(r.eventos).toEqual([{ nome: 'Envenenado', valor: 2 }, { nome: 'Envenenado', valor: 3 }]);
  });

  it('sem efeito de dano → mesma referência, zero eventos', () => {
    const p = { ef: 10, status: 'ativo', status_temp: [{ id: 'n', nome: 'Cego', rodadas_rest: 2 }] };
    const r = M.processarDanoPorRodada(p);
    expect(r.participante).toBe(p);
    expect(r.eventos).toEqual([]);
  });
});

describe('processarViradaDeRodada / montarNovaRodada', () => {
  const veneno = (valor, rodadas) => ({ id: 'v', nome: 'Envenenado', rodadas_rest: rodadas, efeito: { tipo: 'dano_por_rodada', valor } });

  it('veneno MORDE ANTES do decremento: 1 rodada restante causa dano e expira', () => {
    const p = { nome: 'A', tipo: 'pj', eh: 10, ar: 0, ef: 10, eh_max: 10, pa_max: 2, pa_rest: 0, status: 'ativo', status_temp: [veneno(3, 1)] };
    const r = M.processarViradaDeRodada(p);
    expect(r.participante.ef).toBe(7);              // mordeu
    expect(r.participante.status_temp).toHaveLength(0); // e expirou
    expect(r.participante.pa_rest).toBe(2);         // PA resetado
    expect(r.total).toBe(3);
  });

  it('morto e desistente não sofrem veneno (status decrementa mesmo assim)', () => {
    const m = M.processarViradaDeRodada({ nome: 'M', status: 'morto', ef: -15, status_temp: [veneno(5, 2)] });
    expect(m.participante.ef).toBe(-15);
    expect(m.eventos).toEqual([]);
    expect(m.participante.status_temp[0].rodadas_rest).toBe(1);
    const d = M.processarViradaDeRodada({ nome: 'D', status: 'desistiu', ef: 8, status_temp: [veneno(5, 2)] });
    expect(d.participante.ef).toBe(8);
  });

  it('montarNovaRodada: veneno que derruba tira o participante da elegibilidade de "atual"', () => {
    const a = { inst_id: 'i-ana',  nome: 'Ana',  tipo: 'pj', vb: 10, eh: 0, ar: 0, ef: 2, eh_max: 0, pa_max: 2, status: 'ativo', status_temp: [veneno(5, 2)], ordem: 1, atual: false };
    const b = { inst_id: 'i-beto', nome: 'Beto', tipo: 'pj', vb: 8,  eh: 5, ar: 0, ef: 9, eh_max: 5, pa_max: 2, status: 'ativo', status_temp: [], ordem: 2, atual: false };
    const { participantes: r, eventos } = M.montarNovaRodada([a, b]);
    const ana = r.find((p) => p.nome === 'Ana');
    expect(ana.status).toBe('desmaiado');           // 2 − 5 = −3
    expect(ana.atual).toBe(false);
    expect(r.find((p) => p.nome === 'Beto').atual).toBe(true);
    // inst_id/tipo/ref_id (17/11/2026): a revelação acha o token de quem sangrou.
    expect(eventos).toEqual([{ nome: 'Ana', eventos: [{ nome: 'Envenenado', valor: 5 }], total: 5,
      inst_id: 'i-ana', tipo: 'pj', ref_id: undefined }]);
  });

  it('montarNovaRodada sem venenos: eventos vazio e primeiro elegível por vb efetiva', () => {
    const semAcao = { id: 's', nome: 'Caído', rodadas_rest: 2, efeito: { tipo: 'sem_acoes' } };
    const a = { inst_id: 'i-ana',  nome: 'Ana',  tipo: 'pj', vb: 10, ef: 9, pa_max: 2, status: 'ativo', status_temp: [semAcao], ordem: 1 };
    const b = { inst_id: 'i-beto', nome: 'Beto', tipo: 'pj', vb: 8,  ef: 9, pa_max: 2, status: 'ativo', status_temp: [], ordem: 2 };
    const { participantes: r, eventos } = M.montarNovaRodada([a, b]);
    expect(eventos).toEqual([]);
    expect(r.find((p) => p.nome === 'Ana').atual).toBe(false);  // sem_acoes pula
    expect(r.find((p) => p.nome === 'Beto').atual).toBe(true);
  });
});

/* ── iconeNumero — o número do card (13/09/2026, substituiu iconePA) ──
   Velocidade, PA, defesa e absorção viraram ti-number-N-small, a pedido do
   usuário. O que se testa é a borda: a família existe só de 0 a 100, e um
   nome fora dela não dá erro — a fonte não desenha nada e o chip some. Por
   isso fora da faixa devolve null e o card escreve o número. */
describe('iconeNumero — só devolve ícone que existe', () => {
  const M = () => window.MotorBatalha;

  it('0 a 100 viram ti-number-N-small', () => {
    expect(M().iconeNumero(0)).toBe('ti-number-0-small');
    expect(M().iconeNumero(50)).toBe('ti-number-50-small');
    expect(M().iconeNumero(100)).toBe('ti-number-100-small');
  });

  it('fora da família (negativo, acima de 100, fração, lixo) não inventa nome', () => {
    for (const v of [-1, 101, 2.7, 'abc', null, undefined, NaN]) {
      expect(M().iconeNumero(v)).toBeNull();
    }
  });
});

/* ============================================================
   Desgaste POR PEÇA — decisão do usuário (11/09/2026)
   ============================================================
   Quando um golpe fura o limiar, quem perde 1 de resistência é a peça com
   MAIS resistência restante: a mais inteira aguenta o tranco. O conjunto
   se gasta equilibrado e nenhuma peça quebra muito antes das outras.
   ============================================================ */
describe('desgastarArmadura', () => {
  const pc = (slug, res, max) => ({ instanceId: slug + '#1', slug, res, res_max: max ?? res });

  it('a peça mais inteira paga', () => {
    const r = M.desgastarArmadura([pc('elmo', 2), pc('peito', 6), pc('bota', 4)]);
    expect(r.map((x) => x.res)).toEqual([2, 5, 4]);
  });

  it('empate vai para a primeira — ordem estável entre golpes', () => {
    const r = M.desgastarArmadura([pc('a', 3), pc('b', 3)]);
    expect(r.map((x) => x.res)).toEqual([2, 3]);
  });

  it('golpe após golpe, o conjunto desce em degraus', () => {
    let p = [pc('elmo', 2), pc('peito', 3)];
    p = M.desgastarArmadura(p);   // peito 3 -> 2
    p = M.desgastarArmadura(p);   // empate 2/2, primeira: elmo -> 1
    p = M.desgastarArmadura(p);   // peito 2 -> 1
    expect(p.map((x) => x.res)).toEqual([1, 1]);
  });

  /* "Peças sem resistência quebram no primeiro golpe" (30/10/2026): a peça
     em 0 vem ANTES do desgaste das outras, e nunca fica negativa. */
  it('a peça em 0 quebra antes de a inteira perder resistência', () => {
    const r = M.desgastarArmadura([pc('zerada', 0, 4), pc('inteira', 1, 4)]);
    expect(r.map((x) => !!x.quebrada)).toEqual([true, false]);
    expect(r.map((x) => x.res), 'a inteira não paga').toEqual([0, 1]);
  });

  it('a armadura leve: as que só defendem quebram primeiro, uma por golpe', () => {
    let p = [
      { slug: 'colete', res: 2, res_max: 2, abs: 2, def: 3 },
      { slug: 'ombreira', res: 0, res_max: 0, abs: 0, def: 2 },
      { slug: 'coturno', res: 0, res_max: 0, abs: 0, def: 2 },
    ];
    p = M.desgastarArmadura(p);
    expect(p.map((x) => !!x.quebrada)).toEqual([false, true, false]);
    p = M.desgastarArmadura(p);
    expect(p.map((x) => !!x.quebrada)).toEqual([false, true, true]);
    p = M.desgastarArmadura(p);
    expect(p[0].res, 'só agora o colete gasta').toBe(1);
  });

  it('todas em 0: quebra a de menor absorção, e a quebrada não volta a ser escolhida', () => {
    const pecas = [
      { slug: 'cota', res: 0, res_max: 3, abs: 3, def: 2 },
      { slug: 'ombreira', res: 0, res_max: 0, abs: 0, def: 2 },
      { slug: 'coturno', res: 0, res_max: 0, abs: 0, def: 1 },
    ];
    const r1 = M.desgastarArmadura(pecas);
    expect(r1.map((x) => !!x.quebrada), 'empate em abs: menor defesa').toEqual([false, false, true]);
    const r2 = M.desgastarArmadura(r1);
    expect(r2.map((x) => !!x.quebrada)).toEqual([false, true, true]);
    const r3 = M.desgastarArmadura(r2);
    expect(r3.map((x) => !!x.quebrada)).toEqual([true, true, true]);
    expect(M.desgastarArmadura(r3), 'todas quebradas: nada muda').toBe(r3);
  });

  it('entrada vazia ou inválida não explode', () => {
    expect(M.desgastarArmadura([])).toEqual([]);
    expect(M.desgastarArmadura(null)).toBeNull();
  });
});

describe('a cascata desconta na peça certa', () => {
  const alvoComPecas = (pecas) => ({
    eh: 0, eh_max: 0, ar: 5, ar_max: 5, ef: 20, ef_max: 20, status: 'ativo',
    res: pecas.reduce((s, p) => s + p.res, 0),
    armadura_pecas: pecas,
  });

  it('golpe que passa da absorção tira 1 da peça mais inteira, e a EF leva só o que sobra', () => {
    const r = M.aplicarDanoCascata(9, alvoComPecas([
      { slug: 'elmo', res: 2, res_max: 4 }, { slug: 'peito', res: 6, res_max: 6 },
    ]));
    expect(r.armadura_pecas.map((p) => p.res)).toEqual([2, 5]);
    expect(r.res, 'o total acompanha as peças').toBe(7);
    expect(r.ef, '9 − 5 de absorção').toBe(16);
  });

  it('golpe ATÉ o limiar também desgasta a peça (30/11/2026)', () => {
    const r = M.aplicarDanoCascata(5, alvoComPecas([{ slug: 'elmo', res: 3, res_max: 3 }]));
    expect(r.armadura_pecas[0].res).toBe(2);
    expect(r.res).toBe(2);
  });

  /* Cada peça quebra sozinha (30/10/2026): o golpe que passa da absorção e
     QUEBRA uma peça deixa o excedente na EF, e a absorção e a defesa perdem a
     parte dela para os golpes seguintes. */
  it('o golpe que quebra uma peça leva o excedente à EF, e sai o que ela dava', () => {
    const r = M.aplicarDanoCascata(9, {
      ...alvoComPecas([
        { slug: 'elmo', res: 0, res_max: 1, abs: 1, def: 3 },
        { slug: 'peito', res: 0, res_max: 4, abs: 4, def: 1 },
      ]),
      defesa_valor: 10,
    });
    expect(r.ef, '9 − 5 de absorção').toBe(16);
    expect(r.armadura_pecas.map((p) => !!p.quebrada)).toEqual([true, false]);
    expect(r.ar).toBe(4);
    expect(r.ar_max).toBe(4);
    expect(r.defesa_valor).toBe(7);
  });

  it('com TODAS as peças quebradas o dano passa inteiro', () => {
    const r = M.aplicarDanoCascata(9, alvoComPecas([
      { slug: 'elmo', res: 0, res_max: 4, quebrada: true }, { slug: 'peito', res: 0, res_max: 6, quebrada: true },
    ]));
    expect(r.ef).toBe(11);
  });

  it('peça do conjunto completo que quebra leva o bônus do conjunto junto', () => {
    const r = M.aplicarDanoCascata(20, {
      ...alvoComPecas([
        { slug: 'galea-calco', res: 0, res_max: 1, abs: 1, def: 3, conjunto: 'leve-calco' },
      ]),
      ar: 10, ar_max: 10, defesa_valor: 20,
      conjunto_bonus: { conjunto: 'leve-calco', tipo: 'L', abs: 2, def: 4 },
    });
    expect(r.ar).toBe(7);
    expect(r.defesa_valor).toBe(13);
    expect(r.conjunto_bonus).toBeNull();
  });

  it('só com peças que defendem (limiar 0), o primeiro golpe quebra uma e passa', () => {
    const r = M.aplicarDanoCascata(6, {
      ...alvoComPecas([{ slug: 'ombreira', res: 0, res_max: 0, abs: 0, def: 2 }]),
      ar: 0, ar_max: 0, defesa_valor: 4,
    });
    expect(r.armadura_pecas[0].quebrada).toBe(true);
    expect(r.ef).toBe(14);
    expect(r.defesa_valor).toBe(2);
  });

  // Desde 30/11/2026 todo golpe que chega à armadura a desgasta: a peça em 0 quebra, mesmo segurando o golpe.
  it('golpe até o limiar quebra a peça que já estava em 0, mas a absorção segura o golpe', () => {
    const r = M.aplicarDanoCascata(5, alvoComPecas([{ slug: 'ombreira', res: 0, res_max: 0, abs: 0, def: 2 }]));
    expect(r.armadura_pecas[0].quebrada).toBe(true);
    expect(r.ef).toBe(20);
  });

  // Criatura não tem inventário, logo não tem peças: cai no escalar.
  it('sem lista de peças (criatura), desconta o escalar', () => {
    const r = M.aplicarDanoCascata(9, {
      eh: 0, eh_max: 0, ar: 5, ef: 20, res: 4, status: 'ativo',
    });
    expect(r.res).toBe(3);
    expect(r.ef, '9 − 5 de absorção').toBe(16);
    expect(r.armadura_pecas, 'e não inventa a lista').toBeUndefined();
  });
});

/* Revisão de 08/11/2026: o Caído nasce na vez do próprio atacante, e a
   virada logo a seguir descontava a rodada já jogada — "perde 1 rodada"
   (q4) sumia sem tirar vez nenhuma, e "perde 2" (q2) tirava uma só. */
describe('Falha Crítica — as rodadas perdidas são as SEGUINTES', () => {
  const M = window.MotorBatalha;
  const base = { eh: 10, eh_max: 10, ar: 0, ef: 30, ef_max: 30, res: 0, status: 'ativo', status_temp: [] };
  const caido = (p) => (p.status_temp || []).some((s) => s.efeito && s.efeito.tipo === 'sem_acoes');
  // Desde 29/11/2026 toda Falha Crítica tira só a próxima jogada (q0, q2 e q4).
  it.each([[4, 1], [2, 1], [0, 1]])('q%i: perde %i rodada(s) inteira(s)', (q, n) => {
    let { participante: p } = M.aplicarFalhaCritica(base, { dano: 0 }, q);
    for (let r = 1; r <= n; r++) {
      p = { ...p, status_temp: M.decrementarStatusTemp(p.status_temp) };
      expect(caido(p), `rodada seguinte nº ${r}: ainda caído`).toBe(true);
    }
    p = { ...p, status_temp: M.decrementarStatusTemp(p.status_temp) };
    expect(caido(p), 'depois disso, de pé').toBe(false);
  });
});
