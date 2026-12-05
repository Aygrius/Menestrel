/* ============================================================
   magias-tecnicas-2026-12-05.test.js — magias e técnicas em batalha
   ============================================================
   Usuário (05/12/2026): "Faça os ajustes necessários para que as [magias e
   técnicas] que funcionam em batalha sejam mais eficientes (algumas estão
   sem mecânica em combate)."

   MAGIAS — a magia "por campos" (01–03/12) deixou de passar por regras que a
   magia "por texto" tem:
     M1. os fragmentos/dardos (Meteoros 5, Dardos 3) voltam a valer;
     M2. "ignora a EH" e os drenos do registro voltam a valer;
     M3. o modificador de duração longa (horas, dias…) vale a luta inteira;
     M4. a cura que o registro inverte em morto-vivo inverte de novo;
     M5. o log não escreve mais "(0 de velocidade)" para efeito narrativo;
     M6. a auditoria conhece a magia por campos.
   ============================================================ */
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../01-core/condicoes.jsx';
import '../01-core/tecnicas-efeito.jsx';
import '../01-core/magias-efeito.jsx';
import './batalha.jsx';
import './tabuleiro.jsx';

const fonte = readFileSync(resolve(__dirname, './batalha.jsx'), 'utf8');
let M;
beforeAll(() => { M = window.MotorBatalha; expect(M).toBeTruthy(); });

const lutador = (extra) => ({
  tipo: 'pj', ref_id: 'A', inst_id: 'A', nome: 'A', ordem: 1, status: 'ativo', vb: 20,
  pa_max: 2, pa_rest: 2, ef: 20, ef_max: 40, eh: 20, eh_max: 40, ar: 0, ar_max: 0,
  karma: 0, karma_max: 0, res: 0, res_max: 0, status_temp: [], ...extra,
});

describe('M1. os fragmentos valem na magia por campos', () => {
  const METEOROS = { key: 'meteoros', nome: 'Meteoros', forma: 'Direta', dano_base: -8, multiplicador: 4,
    descricao: 'Com esta magia, você arremessa cinco fragmentos de rocha líquida.',
    nivel_1: 'Cada fragmento causa 12 de dano elemental da terra.' };
  const GELO = { key: 'dardos_de_gelo', nome: 'Dardos de Gelo', forma: 'Direta', dano_base: -4, multiplicador: 2,
    descricao: 'Você cria três dardos de gelo no ar que podem ser arremessados em até três alvos escolhidos.',
    nivel_1: 'Cada dardo causa 4 de dano elemental água.' };
  it('Meteoros 5, Dardos de Gelo 3', () => {
    expect(M.magiaPorCampos(METEOROS)).toBe(true);
    expect(M.fragmentosNoNivel(METEOROS, 1)).toBe(5);
    expect(M.fragmentosNoNivel(GELO, 1)).toBe(3);
  });
  it('magia por campos sem "cada fragmento" segue com 1', () => {
    expect(M.fragmentosNoNivel({ key: 'b', forma: 'Direta', dano_base: -12, nivel_1: 'Causa 12 de dano.' }, 1)).toBe(1);
  });
});

describe('M2. "ignora a EH" e os drenos do registro valem na magia por campos', () => {
  it('regrasDoGolpeDaMagia lê o registro, com ou sem Forma', () => {
    expect(M.regrasDoGolpeDaMagia).toBeTypeOf('function');
    expect(M.regrasDoGolpeDaMagia({ key: 'garras', forma: 'Direta', dano_base: -4 })).toEqual({ drena: false, furaEh: true });
    expect(M.regrasDoGolpeDaMagia({ key: 'garras' }).furaEh).toBe(true);
    expect(M.regrasDoGolpeDaMagia({ key: 'toque_gelido', forma: 'Direta', dano_base: -8 })).toEqual({ drena: true, furaEh: false });
    expect(M.regrasDoGolpeDaMagia({ key: 'magia_sem_registro', forma: 'Direta', dano_base: -8 })).toEqual({ drena: false, furaEh: false });
    expect(M.regrasDoGolpeDaMagia(null)).toEqual({ drena: false, furaEh: false });
  });
  it('o dreno de EF (Elo Vital) devolve "ef"', () => {
    const chave = Object.keys(window.MAGIA_EFEITO_MAP).find((k) => window.MAGIA_EFEITO_MAP[k].efeitos.some((e) => e.tipo === 'dreno_ef'));
    expect(chave).toBeTruthy();
    expect(M.regrasDoGolpeDaMagia({ key: chave, forma: 'Direta', dano_base: -8 }).drena).toBe('ef');
  });
  it('os dois manipuladores usam a mesma regra, sem tirar a magia por campos', () => {
    const drena = fonte.match(/const drenaGolpe = [^\r\n]*/g) || [];
    const fura = fonte.match(/const furaEhGolpe = [^\r\n]*/g) || [];
    expect(drena.length, 'Mestre e Jogador').toBe(2);
    expect(fura.length, 'Mestre e Jogador').toBe(2);
    [...drena, ...fura].forEach((l) => {
      expect(l).toContain('regrasDoGolpeDaMagia(magia)');
      expect(l).not.toContain('magiaPorCampos');
    });
  });
});

describe('M3. o efeito principal de duração longa vale a luta inteira', () => {
  const base = { key: 'x', nome: 'X', forma: 'Indireta', dano_base: 2, multiplicador: 1, afeta: 'ataque' };
  it('modificador de "1 hora", "2 dias", "Permanente": 99 rodadas', () => {
    ['1 hora', '2 dias', '10 minutos', '1 semana', '1 ano', 'Permanente'].forEach((duracao) => {
      expect(M.efeitoPrincipalDaMagia({ ...base, duracao }, 1).rodadas, duracao).toBe(99);
    });
    ['defesa', 'velocidade', 'dano', 'atencao'].forEach((afeta) => {
      expect(M.efeitoPrincipalDaMagia({ ...base, afeta, duracao: '1 hora' }, 1).rodadas, afeta).toBe(99);
    });
  });
  it('energia e ação agem na chegada e a cada virada: a cura de "1 hora" segue com 1 rodada', () => {
    ['energia_fisica', 'energia_heroica', 'karma', 'acao'].forEach((afeta) => {
      expect(M.efeitoPrincipalDaMagia({ ...base, afeta, duracao: '1 hora' }, 1).rodadas, afeta).toBe(1);
    });
    const p = M.aplicarEfeitoMagia(lutador({ eh: 10 }), { ...base, afeta: 'energia_heroica', dano_base: 6, duracao: '1 hora' }, 1);
    expect(p.eh).toBe(16);
    expect(p.status_temp).toEqual([]);   // curou uma vez; nada fica para as viradas
  });
  it('o que já dava número segue igual', () => {
    expect(M.efeitoPrincipalDaMagia({ ...base, duracao: '3 rodadas' }, 1).rodadas).toBe(3);
    expect(M.efeitoPrincipalDaMagia({ ...base, duracao: 'Instantânea' }, 1).rodadas).toBe(1);
    expect(M.efeitoPrincipalDaMagia({ ...base, duracao: 'Variável' }, 1).rodadas).toBe(1);
    expect(M.efeitoPrincipalDaMagia({ ...base, duracao: 'Variável', nivel_1: 'A magia tem duração de 4 rodadas.' }, 1).rodadas).toBe(4);
  });
  it('no combatente, o bônus de ataque de 1 hora fica com 99 rodadas', () => {
    const p = M.aplicarEfeitoMagia(lutador(), { ...base, duracao: '1 hora' }, 1);
    const st = p.status_temp.find((s) => s.condicao === 'ataque');
    expect(st.valor).toBe(2);
    expect(st.rodadas_rest).toBe(99);
  });
});

describe('M4. a cura que inverte em morto-vivo inverte na magia por campos', () => {
  const ESPIRITUAIS = { key: 'curas_espirituais', nome: 'Curas Espirituais', forma: 'Indireta',
    dano_base: 8, multiplicador: 4, afeta: 'energia_heroica', duracao: 'Instantânea' };
  it('Curas Espirituais queima a EH do morto-vivo e cura o vivo', () => {
    expect(M.aplicarEfeitoMagia(lutador({ raca: 'Morto' }), ESPIRITUAIS, 1).eh).toBe(12);
    expect(M.aplicarEfeitoMagia(lutador({ raca: 'Humano' }), ESPIRITUAIS, 1).eh).toBe(28);
  });
  it('a Direta na energia física também', () => {
    const direta = { ...ESPIRITUAIS, key: 'descanso_de_cruine', forma: 'Direta', afeta: 'energia_fisica', dano_base: 6 };
    expect(M.aplicarEfeitoMagia(lutador({ raca: 'Morto', eh: 0 }), direta, 1).ef).toBe(14);
    expect(M.aplicarEfeitoMagia(lutador({ raca: 'Humano' }), direta, 1).ef).toBe(26);
  });
  it('a energia positiva das condições também; o resto fica como está', () => {
    const cond = { key: 'descanso_de_cruine', nome: 'Descanso de Cruine', forma: 'Indireta', duracao: 'Instantânea',
      condicoes: [{ chave: 'energia_heroica', valor: 5, rodadas: 1 }, { chave: 'defesa', valor: 2, rodadas: 2 }] };
    const morto = M.aplicarEfeitoMagia(lutador({ raca: 'Morto' }), cond, 1);
    expect(morto.eh).toBe(15);
    expect(morto.status_temp.find((s) => s.condicao === 'defesa').valor).toBe(2);
  });
  it('magia sem inverte_em no registro cura o morto-vivo como antes', () => {
    expect(M.aplicarEfeitoMagia(lutador({ raca: 'Morto' }), { ...ESPIRITUAIS, key: 'curas_fisicas' }, 1).eh).toBe(28);
  });
});

describe('M5. o log não promete "0 de velocidade"', () => {
  const VAZIA = { key: 'magia_sem_registro_nem_campo', nome: 'Presságio', nivel: 1, mod_vb: 0,
    catalogo: { key: 'magia_sem_registro_nem_campo', forma: 'Indireta', duracao: '1 hora' } };
  it('sem efeito nenhum: narrativo, em pt e em en', () => {
    expect(M.textoEfeitoMagia(VAZIA)).toBe('efeito narrativo, resolva na mesa');
    expect(M.textoEfeitoMagia(VAZIA, true)).toBe('narrative effect, resolve it at the table');
    expect(M.textoPassoDeApoio('lancou', 'Ana', VAZIA, 'Beto', false))
      .toBe('Ana lançou Presságio em Beto (efeito narrativo, resolva na mesa)');
  });
  it('a magia por campos com efeito diz o efeito', () => {
    const escudo = { key: 'magia_sem_registro_nem_campo', nome: 'Escudo', nivel: 3, mod_vb: 0,
      catalogo: { key: 'magia_sem_registro_nem_campo', forma: 'Indireta', dano_base: 2, multiplicador: 1, afeta: 'defesa', duracao: '3 rodadas',
        condicoes: [{ chave: 'energia_heroica', valor: 5, rodadas: 1 }] } };
    const t = M.textoEfeitoMagia(escudo);
    expect(t).not.toMatch(/velocidade|narrativo/);
    expect(t).toBe('Coluna de defesa +3, Energia heroica +5');
  });
  it('a velocidade de verdade segue no formato antigo', () => {
    expect(M.textoEfeitoMagia({ key: 'magia_sem_registro', nome: 'Distração', mod_vb: -4 })).toBe('-4 de velocidade');
  });
});

describe('M6. a auditoria conhece a magia por campos', () => {
  it('magia com Forma e valor, com condições ou com criaturas conta como coberta', () => {
    const r = window.auditarMagias([
      { key: 'nova_direta', nome: 'Nova', forma: 'Direta', afeta: 'energia_fisica', dano_base: -12, nivel_1: 'Causa 12 de dano.' },
      { key: 'nova_cond', nome: 'Cond', condicoes: [{ chave: 'ataque', valor: 1, rodadas: 2 }], nivel_1: 'Aumenta 1 coluna de ataque.' },
      { key: 'nova_inv', nome: 'Inv', forma: 'Invocação', criaturas_invocadas: 'Lobo, Urso' },
      { key: 'nova_texto', nome: 'Texto', nivel_1: 'Causa 12 de dano.' },
      { key: 'nova_vazia', nome: 'Vazia', forma: 'Indireta', nivel_1: 'Causa 12 de dano.' },
    ]);
    expect(r.ok.map((x) => x.key)).toEqual(['nova_direta', 'nova_cond', 'nova_inv']);
    expect(r.ok.every((x) => x.porCampos)).toBe(true);
    expect(r.orfa.map((x) => x.key)).toEqual(['nova_texto']);
    // Forma preenchida e nada mais: o motor não lê o texto — é narrativa.
    expect(r.narrativa.map((x) => x.key)).toEqual(['nova_vazia']);
  });
});

/* ============================================================
   TÉCNICAS
     T1. as condições SOMAM ao efeito de assinatura do registro;
     T2. o status de 1 rodada em quem já agiu espera a vez seguinte;
     T3. o registro segue os textos editados em 01/12;
     T8. a auditoria olha o que o motor usa, e as colunas da linha.
   ============================================================ */
// As oito linhas com condições, como estão na tabela `tecnicas` (02–03/12/2026).
const LINHAS = [
  { key: 'aparar', nome: 'Aparar', alcance: 'Pessoal', alvos: 1, rodadas: 1, dificuldade: 'Difícil',
    condicoes: [{ chave: 'defesa', valor: 15, rodadas: 1 }] },
  { key: 'esquiva', nome: 'Esquiva', alcance: 'Pessoal', alvos: 1, rodadas: 1, dificuldade: 'Médio',
    condicoes: [{ chave: 'defesa', valor: 7, rodadas: 1 }] },
  { key: 'ataque_oportuno', nome: 'Ataque Oportuno', alcance: '5 metros', alvos: 1, rodadas: 2, dificuldade: 'Médio',
    condicoes: [{ chave: 'defesa', valor: -5, rodadas: 1 }, { chave: 'energia_fisica', valor: -1, rodadas: 2 }] },
  { key: 'carga', nome: 'Carga', alcance: '10 metros', alvos: 1, rodadas: 2, dificuldade: 'Médio',
    condicoes: [{ chave: 'acao', valor: -1, rodadas: 1 }] },
  { key: 'flechadas_multiplas', nome: 'Flechadas Múltiplas', alcance: 'Pessoal', alvos: 1, rodadas: 1, dificuldade: 'Médio',
    condicoes: [{ chave: 'acao', valor: 2, rodadas: 1 }, { chave: 'velocidade', valor: -5, rodadas: 1 }] },
  { key: 'sangramento', nome: 'Sangramento', alcance: '5 metros', alvos: 1, rodadas: 2, dificuldade: 'Difícil',
    condicoes: [{ chave: 'energia_fisica', valor: -1, rodadas: 1 }] },
  { key: 'concentracao', nome: 'Concentração', alcance: 'Pessoal', alvos: 1, rodadas: 5, dificuldade: 'Difícil',
    condicoes: [{ chave: 'atencao', valor: 1, rodadas: 1 }] },
  { key: 'voz_de_comando', nome: 'Voz de Comando', alcance: '20 metros', alvos: 5, rodadas: 1, dificuldade: 'Médio',
    condicoes: [{ chave: 'velocidade', valor: 10, rodadas: 1 }] },
];
const comLinhas = (fn) => {
  window.registrarCondicoesDeTecnicas(LINHAS);
  try { return fn(); } finally { window.registrarCondicoesDeTecnicas(LINHAS.map((l) => ({ key: l.key }))); }
};
const tipos = (reg) => reg.efeitos.map((e) => e.tipo);
const doStatus = (p, tipo) => (p.status_temp || []).find((s) => s.efeito && s.efeito.tipo === tipo);

describe('T1. as condições somam ao efeito de assinatura', () => {
  it('a entrada sintética herda o que a condição não sabe expressar', () => comLinhas(() => {
    const reg = (k) => window.tecnicaEfeitoDe(k);
    expect(reg('aparar').efeitos).toEqual([{ tipo: 'dano_recebido_pct', valor: -75 }]);
    expect(reg('aparar').icone).toBe(window.TECNICA_EFEITO_MAP.aparar.icone);
    expect(tipos(reg('esquiva'))).toEqual(['evita_golpe']);
    expect(reg('esquiva').consome_em).toBe('golpe_recebido');
    expect(tipos(reg('ataque_oportuno'))).toEqual(['ignora_eh']);
    expect(tipos(reg('carga'))).toEqual(['ignora_eh']);
    // As condições seguem mandando no alvo, na dificuldade e nas rodadas.
    expect(reg('carga')).toMatchObject({ modo: 'teste', alvo: 'inimigo', dificuldade: 'medio', rodadas: 2 });
    expect(reg('aparar').condicoes).toEqual([{ chave: 'defesa', valor: 15, rodadas: 1 }]);
  }));
  it('os numéricos do registro não são herdados — dobrariam com a condição', () => comLinhas(() => {
    expect(window.tecnicaEfeitoDe('sangramento').efeitos).toEqual([]);     // dano_por_rodada
    expect(window.tecnicaEfeitoDe('concentracao').efeitos).toEqual([]);    // a atenção +1 já é a proteção
    expect(window.tecnicaEfeitoDe('voz_de_comando').efeitos).toEqual([]);  // mod_vb
  }));
  it('Flechadas Múltiplas: a ação +2 da condição É o ataque extra — não herda o do registro', () => comLinhas(() => {
    expect(window.tecnicaEfeitoDe('flechadas_multiplas').efeitos).toEqual([]);
    const p = M.aplicarEfeitoTecnica(lutador({ pa_rest: 1 }), { key: 'flechadas_multiplas', nome: 'Flechadas Múltiplas' }, 0);
    expect(p.pa_rest).toBe(3);
    expect(p.pa_ataque_extra || 0).toBe(0);
  }));
  it('sem condições na linha, o registro segue como era', () => {
    expect(window.tecnicaEfeitoDe('aparar')).toBe(window.TECNICA_EFEITO_MAP.aparar);
  });
  it('Aparar: +15 de defesa E 75% a menos de dano', () => comLinhas(() => {
    const p = M.aplicarEfeitoTecnica(lutador(), { key: 'aparar', nome: 'Aparar' }, 0);
    expect(p.status_temp.find((s) => s.condicao === 'defesa').valor).toBe(15);
    const st = doStatus(p, 'dano_recebido_pct');
    expect(st).toMatchObject({ id: 'tec_aparar', rodadas_rest: 1, efeito: { tipo: 'dano_recebido_pct', valor: -75 } });
  }));
  it('Esquiva: +7 de defesa E o próximo golpe evitado (consumível)', () => comLinhas(() => {
    const p = M.aplicarEfeitoTecnica(lutador(), { key: 'esquiva', nome: 'Esquiva' }, 0);
    expect(p.status_temp.find((s) => s.condicao === 'defesa').valor).toBe(7);
    expect(doStatus(p, 'evita_golpe')).toMatchObject({ id: 'tec_esquiva', consome_em: 'golpe_recebido' });
  }));
  it('reativar não empilha: uma leva de cada', () => comLinhas(() => {
    let p = M.aplicarEfeitoTecnica(lutador(), { key: 'aparar', nome: 'Aparar' }, 0);
    p = M.aplicarEfeitoTecnica(p, { key: 'aparar', nome: 'Aparar' }, 0);
    expect(p.status_temp.filter((s) => s.condicao === 'defesa')).toHaveLength(1);
    expect(p.status_temp.filter((s) => s.id === 'tec_aparar')).toHaveLength(1);
  }));
  it('Carga: o furo da EH fica no atacante (soEfeitos), a condição no alvo (soCondicoes)', () => comLinhas(() => {
    const reg = window.tecnicaEfeitoDe('carga');
    expect(M.efeitoAncoraNoAtacante(reg)).toBe(true);
    const tec = { key: 'carga', nome: 'Carga' };
    const atacante = M.aplicarEfeitoTecnica(lutador({ pa_rest: 2 }), tec, 0, { soEfeitos: true, fonteInstId: 'A', alvoInstId: 'B' });
    expect(atacante.pa_rest).toBe(2);                                   // a ação −1 não é dele
    expect(doStatus(atacante, 'ignora_eh').efeito.alvo_inst_id).toBe('B');
    expect(atacante.status_temp).toHaveLength(1);
    const alvo = M.aplicarEfeitoTecnica(lutador({ inst_id: 'B', pa_rest: 2 }), tec, 0, { soCondicoes: true, fonteInstId: 'A' });
    expect(alvo.pa_rest).toBe(1);
    expect(doStatus(alvo, 'ignora_eh')).toBeUndefined();
  }));
  it('soCondicoes numa técnica só de registro não faz nada; soEfeitos faz o de sempre', () => {
    const tec = { key: 'golpe_letal', nome: 'Golpe Letal' };
    const p = lutador();
    expect(M.aplicarEfeitoTecnica(p, tec, 0, { soCondicoes: true })).toBe(p);
    expect(doStatus(M.aplicarEfeitoTecnica(p, tec, 0, { soEfeitos: true, alvoInstId: 'B' }), 'ignora_eh')).toBeTruthy();
  });
  it('Sangramento com condição: 1 de dano, sem o dano por rodada do registro em dobro', () => comLinhas(() => {
    const p = M.aplicarEfeitoTecnica(lutador({ eh: 0 }), { key: 'sangramento', nome: 'Sangramento' }, 0);
    expect(p.ef).toBe(19);
    expect(doStatus(p, 'dano_por_rodada')).toBeUndefined();
  }));
  it('os dois aplicarTeste repartem: efeitos no atacante, condições no alvo', () => {
    expect((fonte.match(/soEfeitos: true/g) || []).length, 'Mestre e Jogador').toBe(2);
    expect((fonte.match(/soCondicoes: true/g) || []).length, 'Mestre e Jogador').toBe(2);
  });
});

describe('T2. o status de 1 rodada em quem já agiu espera a vez seguinte', () => {
  const viradas = (p, n) => { let st = p.status_temp; for (let i = 0; i < n; i++) st = M.decrementarStatusTemp(st); return st; };
  const tem = (st, tipo) => st.some((s) => s.efeito && s.efeito.tipo === tipo);
  it('jaAgiuNaRodada: a ordem do portador é menor ou igual à de quem está na vez', () => {
    const mesa = [{ inst_id: 'a', ordem: 1 }, { inst_id: 'b', ordem: 2, atual: true }, { inst_id: 'c', ordem: 3 }];
    expect(M.jaAgiuNaRodada(mesa[0], mesa)).toBe(true);
    expect(M.jaAgiuNaRodada(mesa[1], mesa)).toBe(true);    // o próprio ator conta
    expect(M.jaAgiuNaRodada(mesa[2], mesa)).toBe(false);
    expect(M.jaAgiuNaRodada(mesa[0], [{ inst_id: 'a', ordem: 1 }])).toBe(false);   // ninguém na vez
  });
  it('Inibir Ataque em quem já agiu sobrevive à primeira virada e some na segunda', () => {
    const p = M.aplicarEfeitoTecnica(lutador(), { key: 'inibir_ataque', nome: 'Inibir Ataque' }, 0, { jaAgiu: true });
    expect(doStatus(p, 'sem_atacar').pula_virada).toBe(true);
    expect(tem(viradas(p, 1), 'sem_atacar')).toBe(true);
    expect(viradas(p, 1)[0].pula_virada).toBeUndefined();
    expect(tem(viradas(p, 2), 'sem_atacar')).toBe(false);
  });
  it('em quem ainda não agiu, some na primeira virada (como antes)', () => {
    const p = M.aplicarEfeitoTecnica(lutador(), { key: 'inibir_ataque', nome: 'Inibir Ataque' }, 0, { jaAgiu: false });
    expect(doStatus(p, 'sem_atacar').pula_virada).toBeUndefined();
    expect(tem(viradas(p, 1), 'sem_atacar')).toBe(false);
  });
  it('Desequilibrar, Aparar e Esquiva também', () => {
    [['desequilibrar', 'derrubado'], ['aparar', 'dano_recebido_pct'], ['esquiva', 'evita_golpe']].forEach(([key, tipo]) => {
      const p = M.aplicarEfeitoTecnica(lutador(), { key, nome: key }, 0, { jaAgiu: true });
      expect(doStatus(p, tipo).pula_virada, key).toBe(true);
      expect(tem(viradas(p, 1), tipo), key).toBe(true);
      expect(tem(viradas(p, 2), tipo), key).toBe(false);
    });
  });
  it('o buff ofensivo próprio fica fora: Mira, Brutalizar e Golpe Duplo somem na virada', () => {
    [['mira', 'mod_ataque'], ['brutalizar', 'dano_pct'], ['golpe_duplo', 'ataque_extra']].forEach(([key, tipo]) => {
      const p = M.aplicarEfeitoTecnica(lutador(), { key, nome: key }, 5, { jaAgiu: true });
      expect(doStatus(p, tipo).pula_virada, key).toBeUndefined();
      expect(tem(viradas(p, 1), tipo), key).toBe(false);
    });
  });
  it('status de mais de 1 rodada não muda', () => {
    const p = M.aplicarEfeitoTecnica(lutador(), { key: 'desviar', nome: 'Desviar' }, 0, { jaAgiu: true });
    expect(doStatus(p, 'dano_recebido_pct').pula_virada).toBeUndefined();
  });
  it('a velocidade sempre espera: a técnica de N rodadas vale N', () => {
    const p = M.aplicarEfeitoTecnica(lutador(), { key: 'disparo_rapido', nome: 'Disparo Rápido' }, 4);
    expect(doStatus(p, 'mod_vb').pula_virada).toBe(true);
    expect(tem(viradas(p, 5), 'mod_vb')).toBe(true);
    expect(tem(viradas(p, 6), 'mod_vb')).toBe(false);
    const c = M.aplicarCondicoesNoParticipante(lutador(), [{ chave: 'velocidade', valor: 10, rodadas: 1 }]);
    expect(c.status_temp[0].pula_virada).toBe(true);
    expect(viradas(c, 1)).toHaveLength(1);
    expect(viradas(c, 2)).toHaveLength(0);
  });
  it('as condições de 1 rodada: defesa, ataque negativo e atenção esperam; ataque positivo, não', () => {
    const cond = (c, jaAgiu) => M.aplicarCondicoesNoParticipante(lutador(), [c], { jaAgiu }).status_temp[0];
    expect(cond({ chave: 'defesa', valor: 15, rodadas: 1 }, true).pula_virada).toBe(true);
    expect(cond({ chave: 'defesa', valor: -5, rodadas: 1 }, true).pula_virada).toBe(true);
    expect(cond({ chave: 'ataque', valor: -2, rodadas: 1 }, true).pula_virada).toBe(true);
    expect(cond({ chave: 'atencao', valor: 1, rodadas: 1 }, true).pula_virada).toBe(true);
    expect(cond({ chave: 'atencao', valor: -1, rodadas: 1 }, true).pula_virada).toBe(true);
    expect(cond({ chave: 'ataque', valor: 2, rodadas: 1 }, true).pula_virada).toBeUndefined();
    expect(cond({ chave: 'dano', valor: 2, rodadas: 1 }, true).pula_virada).toBeUndefined();
    expect(cond({ chave: 'defesa', valor: 15, rodadas: 2 }, true).pula_virada).toBeUndefined();
    expect(cond({ chave: 'defesa', valor: 15, rodadas: 1 }, false).pula_virada).toBeUndefined();
  });
  it('Concentração e Voz de Comando com condição de 1 rodada valem a rodada seguinte', () => comLinhas(() => {
    const conc = M.aplicarEfeitoTecnica(lutador(), { key: 'concentracao', nome: 'Concentração' }, 0, { jaAgiu: true });
    expect(tem(viradas(conc, 1), 'mantem_concentracao')).toBe(true);
    const voz = M.aplicarEfeitoTecnica(lutador(), { key: 'voz_de_comando', nome: 'Voz de Comando' }, 0, { jaAgiu: false });
    expect(tem(viradas(voz, 1), 'mod_vb')).toBe(true);
    expect(tem(viradas(voz, 2), 'mod_vb')).toBe(false);
  }));
  it('os dois aplicarTeste dizem quem já agiu', () => {
    // O do Mestre é aplicarTeste; o do Jogador, handleTeste.
    const blocos = ['const aplicarTeste = (payload) => {', 'const handleTeste = (payload) => {'].map((ini) => {
      expect(fonte.split(ini).length, ini).toBe(2);
      return fonte.split(ini)[1];
    });
    blocos.forEach((b) => {
      const corpo = b.slice(0, b.indexOf('marcarTecnicaUsada('));
      expect((corpo.match(/jaAgiu: jaAgiuNaRodada\(/g) || []).length).toBeGreaterThanOrEqual(2);
    });
  });
});

describe('T3. o registro segue os textos de 01/12', () => {
  const R = () => window.TECNICA_EFEITO_MAP;
  it('rodadas', () => {
    expect(R().ajustar_disparo.rodadas).toBe(3);
    expect(R().atirar_em_movimento.rodadas).toBe(3);
    expect(R().atravessar_oponente.rodadas).toBe(2);
    expect(R().provocar.rodadas).toBe(3);
  });
  it('dificuldade', () => {
    expect(R().ambidestria.dificuldade).toBe('medio');
    expect(R().carga_de_arremesso.dificuldade).toBe('medio');
    expect(R().atravessar_oponente.dificuldade).toBe('medio');
    expect(R().brutalizar.dificuldade).toBe('dificil');
    expect(R().hipnose.dificuldade).toBe('dificil');
  });
});

describe('T8. a auditoria olha o que o motor usa', () => {
  it('a coluna rodadas e a coluna dificuldade da linha entram na conta', () => {
    const r = window.auditarTecnicas([
      { key: 'provocar', nome: 'Provocar', efeito: 'Um teste de Provocar (Médio) atrai a atenção do alvo por 3 rodadas.', rodadas: 5, dificuldade: 'Difícil' },
      { key: 'golpe_letal', nome: 'Golpe Letal', efeito: 'Um teste de Golpe Letal (Difícil) ignora a energia heroica de 1 alvo por 1 rodada.', rodadas: null, dificuldade: null },
      { key: 'mira', nome: 'Mira', efeito: 'Seu total de Mira é adicionado à sua coluna de ataque por 1 rodada.', rodadas: 1, dificuldade: 'Difícil' },
    ]);
    expect(r.ok.map((x) => x.key)).toEqual(['golpe_letal', 'mira']);   // modo total não tem dificuldade a comparar
    expect(r.divergente).toHaveLength(1);
    expect(r.divergente[0].avisos).toEqual([
      { campo: 'rodadas', texto: 5, motor: 3, fonte: 'coluna' },
      { campo: 'dificuldade', texto: 'dificil', motor: 'medio', fonte: 'coluna' },
    ]);
  });
  it('com condições, audita a entrada sintética (a que o motor usa), não o registro por baixo', () => comLinhas(() => {
    const sang = { ...LINHAS.find((l) => l.key === 'sangramento'),
      efeito: 'Um teste de Sangramento (Médio) causa 1 de dano na energia física do alvo por 5 rodadas.' };
    const r = window.auditarTecnicas([sang]);
    // O motor usa 2 rodadas e Difícil (a linha); o texto ainda promete 5 e Médio.
    expect(r.divergente[0].avisos).toEqual([
      { campo: 'rodadas', texto: 5, motor: 2 },
      { campo: 'dificuldade', texto: 'medio', motor: 'dificil' },
    ]);
  }));
});

/* ============================================================
   T4. a arma da técnica; T6/T7. o automático e as técnicas.
   (T5 e o caminho real do painel: magias-tecnicas-painel-2026-12-05.test.jsx)
   ============================================================ */
describe('T4. armaParaTecnica — a arma que serve à técnica', () => {
  const ESPADA = { slug: 'espada', nome: 'Espada', grupo_sigla: 'CM' };
  const ADAGA = { slug: 'adaga', nome: 'Adaga', grupo_sigla: 'CL' };
  const ARCO = { slug: 'arco', nome: 'Arco', grupo_sigla: 'PL' };
  const cat = { catalogoBySlug: {} };
  it('a preferida, quando serve', () => {
    expect(M.armaParaTecnica({ grupo_armas: 'CM, CL' }, {}, [ESPADA, ADAGA], ADAGA, cat)).toBe(ADAGA);
    expect(M.armaParaTecnica({ grupo_armas: 'Livre' }, {}, [ESPADA, ADAGA], ESPADA, cat)).toBe(ESPADA);
    expect(M.armaParaTecnica({ grupo_armas: null }, {}, [ESPADA, ADAGA], ESPADA, cat)).toBe(ESPADA);
  });
  it('senão, a primeira equipada que serve', () => {
    expect(M.armaParaTecnica({ grupo_armas: 'CL' }, {}, [ESPADA, ADAGA], ESPADA, cat)).toBe(ADAGA);
    expect(M.armaParaTecnica({ grupo_armas: 'PL, PM' }, {}, [ESPADA, ADAGA, ARCO], ESPADA, cat)).toBe(ARCO);
    expect(M.tecnicaPermitida({ grupo_armas: 'CL' }, { defesa_sigla: 'L' },
      M.armaParaTecnica({ grupo_armas: 'CL' }, {}, [ESPADA, ADAGA], ESPADA, cat), cat).pode).toBe(true);
  });
  it('nenhuma serve: devolve a preferida (o motivo fala dela)', () => {
    expect(M.armaParaTecnica({ grupo_armas: 'PL' }, {}, [ESPADA, ADAGA], ESPADA, cat)).toBe(ESPADA);
    expect(M.armaParaTecnica({ grupo_armas: 'PL' }, {}, [], null, cat)).toBeNull();
    expect(M.armaParaTecnica({ grupo_armas: 'PL' }, {}, null, undefined, cat)).toBeNull();
  });
  it('a aba Técnica e o automático usam a escolha', () => {
    expect(fonte).toMatch(/tecnicaPermitida\(tecnicaTesteSel, ator, armaDaTecnica, catalogos\)/);
    expect(fonte).toMatch(/motivoArmaTecnica\(tecnicaTesteSel, armaDaTecnica, catalogos, isEn\)/);
    const ini = fonte.indexOf('function decidirJogadaAutomatica(');
    const corpo = fonte.slice(ini, fonte.indexOf('\nfunction ', ini + 10));
    expect(corpo).toContain('armaParaTecnica(t, ator, armas, armaPrincipal, catalogos)');
    expect(corpo).not.toContain('tecnicaPermitida(t, ator, armaPrincipal, catalogos)');
  });
});

describe('T6/T7. o automático e as técnicas', () => {
  const TEC = {
    sangramento: { key: 'sangramento', nome: 'Sangramento', uso: 'Intermitente', grupo_armas: 'Livre', ajuste: 'forca' },
    inibir_ataque: { key: 'inibir_ataque', nome: 'Inibir Ataque', uso: 'Intermitente', grupo_armas: 'Livre', ajuste: 'forca' },
    furia: { key: 'furia', nome: 'Fúria', uso: 'Único', grupo_armas: 'Livre', ajuste: 'forca' },
    desviar: { key: 'desviar', nome: 'Desviar', uso: 'Intermitente', grupo_armas: 'Livre', ajuste: 'forca' },
    resistencia_a_dor: { key: 'resistencia_a_dor', nome: 'Resistência à Dor', uso: 'Único', grupo_armas: 'Livre', ajuste: 'forca' },
    remover_debilitacao: { key: 'remover_debilitacao', nome: 'Remover Debilitação', uso: 'Intermitente', grupo_armas: 'Livre', ajuste: 'forca' },
    luta_as_cegas: { key: 'luta_as_cegas', nome: 'Luta às Cegas', uso: 'Único', grupo_armas: 'Livre', ajuste: 'forca' },
    mira: { key: 'mira', nome: 'Mira', uso: 'Intermitente', grupo_armas: 'PL, PM, PP', ajuste: 'forca' },
  };
  const base = { status: 'ativo', status_temp: [], pa_max: 1, pa_rest: 1, mov_rest: 5, ef: 20, ef_max: 20, eh: 0, eh_max: 0, karma: 0 };
  const orc = (over = {}) => ({ ...base, tipo: 'criatura', ref_id: 1, inst_id: 'cri:1', nome: 'Orc', ordem: 1, atual: true, auto: true, pos: { x: 0, y: 0 }, ...over });
  const heroi = (over = {}) => ({ ...base, tipo: 'pj', ref_id: 7, inst_id: 'pj:7', nome: 'Lirael', ordem: 2, pos: { x: 2, y: 0 }, ...over });
  const cat = (tecnicas) => ({ criById: { 1: { id: 1, nome: 'Orc', estagio: 3, ataque: 'Machado', dano_100: 10, dano_l: 1, dano_m: 2, dano_p: 3, tecnicas_especiais: tecnicas } },
    pjById: {}, catalogoBySlug: {}, tecnicasByKey: TEC, magiasByKey: {} });
  const joga = (eu, catalogos, usadas = []) => M.decidirJogadaAutomatica(eu, [eu, heroi()], catalogos, usadas);

  it('a fixture vale: a criatura tem as técnicas', () => {
    expect(M.tecnicasDoAtor(orc(), cat('Sangramento, Fúria')).map((t) => t.key)).toEqual(['sangramento', 'furia']);
  });
  it('T6: a primeira técnica de alvo sai de graça; a segunda NÃO gasta a ação — ataca', () => {
    const c = cat('Sangramento, Inibir Ataque');
    const primeira = joga(orc(), c);
    expect(primeira).toMatchObject({ tipo: 'acao', aba: 'tecnica_teste', tecKey: 'sangramento', alvoId: 'pj:7' });
    // A gratuita foi usada (a mesa guarda a chave, e o participante a marca).
    const depois = joga(orc({ tecnica_livre_usada: true }), c, ['sangramento']);
    expect(depois).toMatchObject({ tipo: 'acao', aba: 'arma', alvoId: 'pj:7' });
  });
  it('T7: técnica ofensiva própria (Fúria) sai antes do ataque, com inimigo ao alcance', () => {
    const c = cat('Fúria');
    const j = joga(orc(), c);
    expect(j).toMatchObject({ tipo: 'acao', aba: 'tecnica_teste', tecKey: 'furia', propria: true });
    expect(j.alvoId).toBeNull();
    // Depois dela (gratuita gasta, chave guardada pela mesa, status ativo): o ataque.
    const ativo = M.debitarCustoTecnica(M.aplicarEfeitoTecnica(orc(), { key: 'furia', nome: 'Fúria' }, 3), 'furia');
    expect(joga(ativo, c, ['furia'])).toMatchObject({ tipo: 'acao', aba: 'arma', alvoId: 'pj:7' });
  });
  it('T7: sem inimigo ao alcance, não gasta a ofensiva — anda', () => {
    const eu = orc();
    const j = M.decidirJogadaAutomatica(eu, [eu, heroi({ pos: { x: 20, y: 0 } })], cat('Fúria'));
    expect(j.tipo).toBe('mover');
  });
  it('T7: a defensiva (Desviar) sai para o cauteloso, o protetor e o ferido; o padrão inteiro vai ao ataque', () => {
    const c = cat('Desviar');
    expect(joga(orc({ perfil_auto: 'cauteloso' }), c)).toMatchObject({ aba: 'tecnica_teste', tecKey: 'desviar', propria: true });
    expect(joga(orc({ perfil_auto: 'protetor' }), c)).toMatchObject({ aba: 'tecnica_teste', tecKey: 'desviar' });
    expect(joga(orc({ ef: 4 }), c)).toMatchObject({ aba: 'tecnica_teste', tecKey: 'desviar' });
    expect(joga(orc(), c)).toMatchObject({ aba: 'arma' });
  });
  it('T7: não repete a que já está ativa, a já tentada nesta vez, nem a de uso Único gasta', () => {
    const c = cat('Fúria');
    const ativa = M.aplicarEfeitoTecnica(orc(), { key: 'furia', nome: 'Fúria' }, 3);
    expect(ativa.status_temp.some((s) => s.id === 'tec_furia')).toBe(true);
    expect(joga(ativa, c)).toMatchObject({ aba: 'arma' });
    expect(joga(orc(), c, ['furia'])).toMatchObject({ aba: 'arma' });
    expect(joga(orc({ tecnicas_usadas: ['furia'] }), c)).toMatchObject({ aba: 'arma' });
  });
  it('T7: só com a ativação gratuita — depois dela, ataca', () => {
    expect(joga(orc({ tecnica_livre_usada: true }), cat('Fúria'))).toMatchObject({ aba: 'arma' });
  });
  it('T7: nunca a Resistência à Dor, a de soltura, nem o que não é de ataque ou defesa', () => {
    expect(joga(orc({ ef: 4 }), cat('Resistência à Dor, Remover Debilitação, Luta às Cegas'))).toMatchObject({ aba: 'arma' });
  });
  it('T7: respeita a arma que a técnica pede', () => {
    // O machado da criatura não tem grupo: Mira (PL, PM, PP) não é para ela.
    expect(joga(orc(), cat('Mira'))).toMatchObject({ aba: 'arma' });
  });
  it('T7: a técnica de teste precisa de ação para rolar o dado', () => {
    // Só com o ataque extra na mão, o painel recusaria o dado e a vez passaria.
    const j = joga(orc({ pa_rest: 0, pa_ataque_extra: 1, perfil_auto: 'cauteloso' }), cat('Desviar'));
    expect(j.aba).not.toBe('tecnica_teste');
  });
  it('a técnica de alvo inimigo segue na frente da própria', () => {
    expect(joga(orc(), cat('Fúria, Sangramento'))).toMatchObject({ aba: 'tecnica_teste', tecKey: 'sangramento', alvoId: 'pj:7' });
  });
});
