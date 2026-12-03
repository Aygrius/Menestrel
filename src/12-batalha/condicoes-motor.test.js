/* ============================================================
   condicoes-motor.test.js — as nove condições na batalha
   ============================================================
   Usuário, 01/12/2026: "não teremos mais nome, apenas os ícones. Ícones de
   condição positiva são verdes, negativas são roxos." E as respostas dele:
   magia/item/técnica dizem as rodadas; dano = extra ou suprimido; ação
   negativa tira PA; atenção positiva segura a evocação, negativa tira 1 PA;
   valor fixo; no máximo 2; as de nome saem todas; o Mestre aplica as mesmas.
   "Bola de Fogo causa 12 ti-heart negativo. Se o alvo tiver energia heroica,
   ele consegue usar a energia heroica para se defender."
   ============================================================ */
import { describe, it, expect, beforeAll } from 'vitest';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../01-core/condicoes.jsx';
import '../01-core/tecnicas-efeito.jsx';
import './batalha.jsx';
import './tabuleiro.jsx';

let M;
beforeAll(() => { M = window.MotorBatalha; expect(M.aplicarCondicoesNoParticipante).toBeTypeOf('function'); });

const lutador = (nome, extra) => ({
  tipo: 'pj', ref_id: nome, inst_id: nome, nome, ordem: 1,
  status: 'ativo', atual: false, vb: 20,
  pa_max: 2, pa_rest: 2, mov_rest: 5, moveu_na_rodada: false,
  ef: 20, ef_max: 20, eh: 0, eh_max: 0, ar: 0, ar_max: 0, karma: 5, karma_max: 10,
  res: 0, res_max: 0, status_temp: [], ...extra,
});
const conds = (p) => (p.status_temp || []).filter((s) => s.condicao);

describe('o vocabulário (01-core/condicoes.jsx)', () => {
  it('nove condições, na ordem e com os ícones da lista', () => {
    expect(window.CONDICOES.map((c) => c.icone)).toEqual(
      ['ti-bolt', 'ti-sword', 'ti-shield', 'ti-heart', 'ti-star', 'ti-droplet', 'ti-sparkles', 'ti-flame', 'ti-mood-empty',
        // As resistências (03/12/2026, usuário).
        'ti-shield-half', 'ti-wand']);
    expect(window.efeitoDaCondicao('resistencia_fisica', 2)).toEqual({ tipo: 'mod_rf', valor: 2 });
    expect(window.efeitoDaCondicao('resistencia_magica', -3)).toEqual({ tipo: 'mod_rm', valor: -3 });
  });
  it('a lista limpa: no máximo 2, sem zero, rodadas de 1 em diante', () => {
    expect(window.normalizarCondicoes([
      { chave: 'energia_fisica', valor: -12 }, { chave: 'ataque', valor: 0, rodadas: 2 },
      { chave: 'nada', valor: 3 }, { chave: 'defesa', valor: 2, rodadas: 3 }, { chave: 'karma', valor: 1 },
    ])).toEqual([{ chave: 'energia_fisica', valor: -12, rodadas: 1 }, { chave: 'defesa', valor: 2, rodadas: 3 }]);
    expect(window.normalizarCondicoes('[{"chave":"acao","valor":-1,"rodadas":2}]')).toEqual([{ chave: 'acao', valor: -1, rodadas: 2 }]);
  });
  it('o desenho: verde no positivo, roxo no negativo; o morto é Ação −∞', () => {
    expect(window.condicaoDoStatus(window.statusAplicadoPeloMestre('ataque', 2, 1))).toMatchObject({ icone: 'ti-sword', positivo: true });
    expect(window.condicaoDoStatus({ id: 'x', efeito: { tipo: 'dano_por_rodada', valor: 3 } })).toMatchObject({ icone: 'ti-heart', valor: -3, positivo: false });
    expect(window.CONDICAO_MORTO).toMatchObject({ icone: 'ti-sparkles', valor: -Infinity });
    expect(window.ICONE_STATUS.morto).toBe('ti-sparkles');
    expect(window.textoCondicao({ chave: 'energia_fisica', valor: -12 })).toBe('Energia física −12');
  });
  it('valor zero não vira status', () => {
    expect(window.statusAplicadoPeloMestre('ataque', 0, 2)).toBeNull();
  });
});

describe('energia física: a EH defende primeiro', () => {
  it('−12 numa rodada: a EH segura 5, a EF perde 7, nada fica', () => {
    const p = M.aplicarCondicoesNoParticipante(lutador('B', { eh: 5, eh_max: 5 }), [{ chave: 'energia_fisica', valor: -12, rodadas: 1 }]);
    expect(p.eh).toBe(0);
    expect(p.ef).toBe(13);
    expect(conds(p)).toHaveLength(0);
  });
  it('−2 por 3 rodadas: agora e nas duas viradas seguintes', () => {
    let p = M.aplicarCondicoesNoParticipante(lutador('B'), [{ chave: 'energia_fisica', valor: -2, rodadas: 3 }]);
    expect(p.ef).toBe(18);
    expect(conds(p)[0].rodadas_rest).toBe(2);
    p = M.processarViradaDeRodada(p).participante;
    expect(p.ef).toBe(16);
    p = M.processarViradaDeRodada(p).participante;
    expect(p.ef).toBe(14);
    expect(conds(p)).toHaveLength(0);
  });
  it('positiva cura até o teto; karma também', () => {
    const p = M.aplicarCondicoesNoParticipante(lutador('B', { ef: 15 }), [
      { chave: 'energia_fisica', valor: 9, rodadas: 1 }, { chave: 'karma', valor: -3, rodadas: 1 }]);
    expect(p.ef).toBe(20);
    expect(p.karma).toBe(2);
  });
  it('a mesma condição com o mesmo sinal não se acumula', () => {
    let p = M.aplicarCondicoesNoParticipante(lutador('B'), [{ chave: 'ataque', valor: -2, rodadas: 3 }]);
    p = M.aplicarCondicoesNoParticipante(p, [{ chave: 'ataque', valor: -4, rodadas: 2 }]);
    expect(conds(p)).toHaveLength(1);
    expect(M.somaModAtaque(p, 'CM')).toBe(-4);
  });
});

describe('ação, atenção, dano e as colunas', () => {
  it('ação −1 por 2 rodadas: tira o PA agora e o da rodada seguinte', () => {
    let p = M.aplicarCondicoesNoParticipante(lutador('B'), [{ chave: 'acao', valor: -1, rodadas: 2 }]);
    expect(p.pa_rest).toBe(1);
    p = M.processarViradaDeRodada(p).participante;
    expect(p.pa_rest).toBe(1);
    p = M.processarViradaDeRodada(p).participante;
    expect(p.pa_rest).toBe(2);
  });
  /* 03/12/2026, usuário: "atenção +1 protege sua evocação por 1 rodada,
     atenção -1 impede evocações que precisam de 1 rodada"; respondendo: −N
     impede as de 1 a N rodadas, +N protege qualquer uma por N rodadas. */
  it('atenção negativa não tira ação: impede evocar magia de 1 a N rodadas', () => {
    const p = M.aplicarCondicoesNoParticipante(lutador('B'), [{ chave: 'atencao', valor: -2, rodadas: 3 }]);
    expect(p.pa_rest).toBe(2);
    expect(M.bloqueioDeAtencao(p, { evocacao: 'Instantânea' })).toBeNull();
    expect(M.bloqueioDeAtencao(p, { evocacao: '1 rodada' })).toMatch(/Atenção −2/);
    expect(M.bloqueioDeAtencao(p, { evocacao: '2 rodadas' })).toMatch(/2 rodadas/);
    expect(M.bloqueioDeAtencao(p, { evocacao: '3 rodadas' })).toBeNull();
  });
  it('atenção positiva: o valor é a duração da proteção', () => {
    const p = M.aplicarCondicoesNoParticipante(lutador('A'), [{ chave: 'atencao', valor: 3, rodadas: 1 }]);
    expect(conds(p)[0].rodadas_rest).toBe(3);
  });
  it('atenção positiva segura a evocação', () => {
    const conj = M.aplicarCondicoesNoParticipante(lutador('A', { evocando: { magia_key: 'x', rodadas_rest: 2 } }), [{ chave: 'atencao', valor: 1, rodadas: 2 }]);
    expect(conds(conj)[0].efeito.tipo).toBe('mantem_concentracao');
    const depois = M.quebrarConcentracao([conj], 'A', 'dano');
    expect(depois[0].evocando).toBeTruthy();
  });
  it('dano +3 soma em cada golpe; −3 suprime', () => {
    const forte = M.aplicarCondicoesNoParticipante(lutador('A'), [{ chave: 'dano', valor: 3, rodadas: 2 }]);
    expect(M.danoFinal(10, forte, lutador('B'), null)).toBe(13);
    const fraco = M.aplicarCondicoesNoParticipante(lutador('A'), [{ chave: 'dano', valor: -3, rodadas: 2 }]);
    expect(M.danoFinal(10, fraco, lutador('B'), null)).toBe(7);
  });
  it('velocidade, ataque e defesa valem as rodadas todas', () => {
    const p = M.aplicarCondicoesNoParticipante(lutador('B'), [{ chave: 'velocidade', valor: -4, rodadas: 2 }, { chave: 'defesa', valor: 3, rodadas: 1 }]);
    expect(M.vbEfetivo(p)).toBe(16);
    expect(M.somaEfeitosStatus(p, 'mod_defesa')).toBe(3);
    expect(conds(p).map((s) => s.rodadas_rest)).toEqual([2, 1]);
  });
  it('morto não recebe nada', () => {
    const morto = lutador('B', { status: 'morto' });
    expect(M.aplicarCondicoesNoParticipante(morto, [{ chave: 'ataque', valor: -2, rodadas: 2 }])).toBe(morto);
  });
});

describe('magia, técnica e item com condições', () => {
  const BOLA = { key: 'bola_de_fogo', nome: 'Bola de Fogo', nivel_1: 'Causa 30 de dano.', condicoes: [{ chave: 'energia_fisica', valor: -12, rodadas: 1 }] };
  it('o dano da magia é o ti-heart negativo, não o texto', () => {
    expect(M.danoMagiaNoNivel(BOLA, 1)).toBe(12);
  });
  it('o golpe já cobrou o ti-heart: o resto vem sem cobrar de novo', () => {
    const magia = { ...BOLA, condicoes: [...BOLA.condicoes, { chave: 'velocidade', valor: -2, rodadas: 2 }] };
    const p = M.aplicarEfeitoMagia(lutador('B'), magia, 1, { pularDanoEf: true });
    expect(p.ef).toBe(20);
    expect(conds(p).map((s) => s.condicao)).toEqual(['velocidade']);
  });
  it('a magia de apoio aplica tudo, cura inclusive', () => {
    const CURA = { key: 'cura_x', nome: 'Cura X', condicoes: [{ chave: 'energia_fisica', valor: 6, rodadas: 1 }] };
    expect(M.danoMagiaNoNivel(CURA, 1)).toBe(0);
    expect(M.aplicarEfeitoMagia(lutador('B', { ef: 10 }), CURA, 1).ef).toBe(16);
  });
  it('a técnica com condições ganha a entrada dela no registro', () => {
    window.registrarCondicoesDeTecnicas([{ key: 'golpe_x', alcance: '5 metros', dificuldade: 'Difícil', alvos: 2,
      condicoes: [{ chave: 'defesa', valor: -3, rodadas: 2 }] }]);
    expect(window.tecnicaEfeitoDe('golpe_x')).toMatchObject({ modo: 'teste', dificuldade: 'dificil', alvo: 'inimigo', maxAlvos: 2 });
    const p = M.aplicarEfeitoTecnica(lutador('B'), { key: 'golpe_x' }, 0, {});
    expect(M.somaEfeitosStatus(p, 'mod_defesa')).toBe(-3);
  });
  it('o item aplica as condições em quem o usa', () => {
    const p = M.aplicarEfeitoItemSnapshot(lutador('A', { ef: 10 }), { slug: 'pocao', condicoes: [{ chave: 'energia_fisica', valor: 5, rodadas: 1 }] }, 1);
    expect(p.ef).toBe(15);
  });
});

describe('a técnica: três condições e as rodadas dela (01/12/2026)', () => {
  /* "condição 1, valor, condição 2, valor, condição 3, valor" e "rodadas" na
     linha de cima — as rodadas valem para as três. */
  const T = { key: 'triplo', alcance: 'Pessoal', dificuldade: 'Médio', rodadas: 2, condicoes: [
    { chave: 'ataque', valor: 2 }, { chave: 'defesa', valor: -1 }, { chave: 'velocidade', valor: 3, rodadas: 9 }] };
  it('lê as três, todas com as rodadas da técnica', () => {
    expect(window.condicoesDaTecnica(T)).toEqual([
      { chave: 'ataque', valor: 2, rodadas: 2 }, { chave: 'defesa', valor: -1, rodadas: 2 }, { chave: 'velocidade', valor: 3, rodadas: 2 }]);
  });
  it('a batalha aplica as três', () => {
    const p = M.aplicarEfeitoTecnica(lutador('A'), T, 0, {});
    expect(conds(p).map((s) => [s.condicao, s.rodadas_rest])).toEqual([['ataque', 2], ['defesa', 2], ['velocidade', 2]]);
  });
});

/* A ENERGIA NÃO SE REPETE SOZINHA (03/12/2026, revisão de personagens): a
   duração da magia valia para toda condição, e a energia se repetia a cada
   virada (Têmpera da Carne: +6 EF × 10 rodadas). Modificador segue a
   Duração; energia/ação seguem o catálogo; "Variável" lê o texto do nível. */
describe('as rodadas das condições da magia', () => {
  const TEMPERA = { forma: 'Indireta', duracao: '10 rodadas',
    condicoes: [{ chave: 'energia_fisica', valor: 6, rodadas: 1 }, { chave: 'defesa', valor: 1, rodadas: 10 }] };
  it('a energia vale uma vez; o modificador, a duração inteira', () => {
    const l = M.condicoesDaMagiaB(TEMPERA, 1);
    expect(l.find((c) => c.chave === 'energia_fisica').rodadas).toBe(1);
    expect(l.find((c) => c.chave === 'defesa').rodadas).toBe(10);
  });
  it('a queimadura escrita por 3 rodadas segue por 3', () => {
    const l = M.condicoesDaMagiaB({ forma: 'Direta', duracao: 'Instantânea', condicoes: [{ chave: 'energia_fisica', valor: -1, rodadas: 3 }] }, 1);
    expect(l[0].rodadas).toBe(3);
  });
  it('duração Variável: as rodadas do texto do nível (Medo)', () => {
    const MEDO = { forma: 'Indireta', duracao: 'Variável', condicoes: [{ chave: 'acao', valor: -9, rodadas: 1 }],
      nivel_1: 'A magia tem duração de 1 rodada.', nivel_5: 'A magia tem duração de 3 rodadas.' };
    expect(M.condicoesDaMagiaB(MEDO, 1)[0].rodadas).toBe(1);
    expect(M.condicoesDaMagiaB(MEDO, 5)[0].rodadas).toBe(3);
  });
});

/* O NEUTRO (03/12/2026, usuário: "o neutro vai atacar qualquer personagem
   perto dele, de preferência o que não for da sua própria raça e espécie"). */
describe('o lado Neutro', () => {
  const p = (lado, extra = {}) => ({ tipo: 'criatura', lado, inst_id: lado + Math.random(), ...extra });
  it('é inimigo de todos, inclusive de outro neutro', () => {
    expect(M.saoInimigos(p('neutros'), p('aliados'))).toBe(true);
    expect(M.saoInimigos(p('neutros'), p('inimigos'))).toBe(true);
    expect(M.saoInimigos(p('neutros'), p('neutros'))).toBe(true);
    expect(M.saoInimigos(p('aliados'), p('aliados'))).toBe(false);
  });
});

/* ATUALIZAR DAS FICHAS (03/12/2026, usuário: "Eu alterei alguns combatentes
   [...], os dados ali são alterados?"): a cópia da criatura na luta se refaz
   pela ficha nova, guardando o estado e o dano. */
describe('atualizar a criatura pela ficha', () => {
  const velho = { tipo: 'criatura', inst_id: 'g1', nome: 'Gigante', pos: { x: 3, y: 4 }, status: 'ativo', atual: true,
    status_temp: [{ id: 'x' }], ef: 70, ef_max: 102, eh: 132, eh_max: 132, defesa_sigla: 'L', defesa_valor: 2, rf: 5 };
  const novo = { inst_id: 'g1', ef: 120, ef_max: 120, eh: 150, eh_max: 150, defesa_sigla: 'M', defesa_valor: 4, rf: 7, pos: null, status: 'ativo', status_temp: [] };
  it('a ficha vem nova; o dano já sofrido fica', () => {
    const r = M.atualizarDaFicha(velho, novo);
    expect([r.ef, r.ef_max]).toEqual([88, 120]);   // faltavam 32
    expect([r.eh, r.eh_max]).toEqual([150, 150]);
    expect([r.defesa_sigla, r.defesa_valor, r.rf]).toEqual(['M', 4, 7]);
  });
  it('o estado da luta não muda', () => {
    const r = M.atualizarDaFicha(velho, novo);
    expect(r.pos).toEqual({ x: 3, y: 4 });
    expect(r.atual).toBe(true);
    expect(r.status_temp).toEqual([{ id: 'x' }]);
  });
});

/* O Mestre edita a resistência (03/12/2026, usuário: "O mestre pode mudar o
   status da armadura e resistência no campo de batalha"). */
describe('a resistência editada pelo Mestre', () => {
  it('reparte pelas peças, cada uma até o seu máximo; a quebrada fica de fora', () => {
    const p = { res: 2, res_max: 9, armadura_pecas: [
      { slug: 'a', res: 0, res_max: 4 }, { slug: 'b', res: 2, res_max: 5 }, { slug: 'c', res: 0, res_max: 3, quebrada: true }] };
    const r = M.comResistenciaEditada(p, '6');
    expect(r.armadura_pecas.map((pc) => pc.res)).toEqual([4, 2, 0]);
    expect(r.res).toBe(6);
    expect(M.comResistenciaEditada(p, '99').res).toBe(9);
  });
  it('sem peças (criatura), o número direto até o máximo', () => {
    expect(M.comResistenciaEditada({ res: 1, res_max: 5 }, '3').res).toBe(3);
  });
});
