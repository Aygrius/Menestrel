/* ============================================================
   mecanicas-novas-2026-12-05.test.js — o que as magias e técnicas novas pedem
   ============================================================
   Usuário (05/12/2026), sobre a lista de sugestões de magias, técnicas e
   cortes de equilíbrio: "Aprovo todas."

     N1. "só em animal" (Acalmar Fera, Instigar Fera) e "só demônios e
         mortos-vivos" (Lâmina de Luz, Flecha Divina) valem como regra,
         também na magia por campos e na aba Magia;
     N2. a técnica de alvo inimigo com mais de um alvo (Rugido Aterrador,
         Canto, Intimidar) escolhe até N;
     N3. a aba Técnica confere alcance e cobertura (o da linha; sem ele, o
         da arma da técnica) — e o automático usa a mesma regra;
     N4. a cura própria (energia física positiva) é técnica defensiva para o
         automático;
     N5. cortes: Hipnose 2 rodadas, Bote Selvagem 2 rodadas, e a soma das
         reduções de dano não passa de −75%.
   (O painel renderizado: mecanicas-novas-painel-2026-12-05.test.jsx)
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
// Os dois manipuladores: o do Mestre e o do Jogador.
const blocos = (ini) => ini.map((i) => { expect(fonte.split(i).length, i).toBe(2); return fonte.split(i)[1]; });

/* ============================================================
   N1. a raça do alvo é regra
   ============================================================ */
describe('N1. "só em animal" e "só demônios e mortos-vivos"', () => {
  const LOBO = { tipo: 'criatura', inst_id: 'cri:lobo', nome: 'Lobo', raca: 'Animal', status: 'ativo' };
  const ORC = { tipo: 'criatura', inst_id: 'cri:orc', nome: 'Orc', raca: 'Civilizado', status: 'ativo' };
  const ZUMBI = { tipo: 'criatura', inst_id: 'cri:zumbi', nome: 'Zumbi', raca: 'Morto', status: 'ativo' };
  const DIABO = { tipo: 'criatura', inst_id: 'cri:diabo', nome: 'Diabrete', raca: 'Infernal', status: 'ativo' };
  const HUMANO = { tipo: 'pj', inst_id: 'pj:1', nome: 'Lirael', raca: 'Humano', deus: 'Selimom', status: 'ativo' };
  // Como o outro cadastro as grava: por campos (condições), classe Transmutação.
  const ACALMAR = { key: 'acalmar_fera', nome: 'Acalmar Fera', classe: 'Transmutação', forma: 'Indireta', alcance: '10 metros',
    condicoes: [{ chave: 'ataque', valor: -2, rodadas: 3 }] };
  const INSTIGAR = { key: 'instigar_fera', nome: 'Instigar Fera', classe: 'Transmutação', forma: 'Indireta', alcance: '10 metros',
    condicoes: [{ chave: 'ataque', valor: 2, rodadas: 3 }] };

  it('o registro diz as raças — e as duas novas não precisam de entrada de efeito', () => {
    expect(window.racasDaMagia).toBeTypeOf('function');
    expect(window.racasDaMagia('acalmar_fera')).toEqual(['Animal']);
    expect(window.racasDaMagia('instigar_fera')).toEqual(['Animal']);
    expect(window.racasDaMagia('lamina_de_luz')).toEqual(['Infernal', 'Morto']);
    expect(window.racasDaMagia('flecha_divina')).toEqual(['Infernal', 'Morto']);
    expect(window.MAGIA_EFEITO_MAP.lamina_de_luz.so_racas).toEqual(['Infernal', 'Morto']);
    expect(window.MAGIA_EFEITO_MAP.flecha_divina.so_racas).toEqual(['Infernal', 'Morto']);
    // As do registro seguem como eram.
    expect(window.racasDaMagia('esconjuracao')).toEqual(['Morto', 'Infernal']);
    expect(window.racasDaMagia('bola_de_fogo')).toBeNull();
    expect(window.racasDaMagia(null)).toBeNull();
  });
  it('a restrição avulsa só cita raças de criaturas.tipo e não repete chave do registro', () => {
    const tipos = ['Animal', 'Celestial', 'Civilizado', 'Dragão', 'Elemental', 'Infernal', 'Místico', 'Morto'];
    Object.entries(window.MAGIA_SO_RACAS).forEach(([key, racas]) => {
      expect(window.MAGIA_EFEITO_MAP[key], key).toBeUndefined();
      racas.forEach((r) => expect(tipos, `${key}: ${r}`).toContain(r));
    });
  });
  it('a magia por campos SEM entrada no registro respeita a raça', () => {
    expect(M.magiaPorCampos(ACALMAR)).toBe(true);
    expect(window.magiaEfeitoDe('acalmar_fera')).toBeNull();
    expect(M.alvoPermitidoParaMagia(LOBO, 'acalmar_fera', ACALMAR, 1)).toEqual({ pode: true, motivo: null });
    expect(M.alvoPermitidoParaMagia(ORC, 'acalmar_fera', ACALMAR, 1)).toEqual({ pode: false, motivo: 'raca' });
    expect(M.alvoPermitidoParaMagia(HUMANO, 'instigar_fera', INSTIGAR, 1)).toEqual({ pode: false, motivo: 'raca' });
    expect(M.alvoPermitidoParaMagia(LOBO, 'instigar_fera', INSTIGAR, 1).pode).toBe(true);
    // Sem a raça no snapshot não há como conferir: recusa, como as do registro.
    expect(M.alvoPermitidoParaMagia({ ...LOBO, raca: null }, 'acalmar_fera', ACALMAR, 1).pode).toBe(false);
  });
  it('a auditoria segue contando as duas como cobertas pelos campos', () => {
    const r = window.auditarMagias([ACALMAR, INSTIGAR]);
    expect(r.ok.map((x) => x.key)).toEqual(['acalmar_fera', 'instigar_fera']);
    expect(r.quebrada).toEqual([]);
  });
  it('a aplicação do apoio revalida: fora da raça, a magia sai e não pega', () => {
    const conj = lutador({ inst_id: 'pj:9', atual: true, karma: 5 });
    const apoio = { key: 'acalmar_fera', nome: 'Acalmar Fera', nivel: 1, catalogo: ACALMAR, alvo: 'inimigo' };
    const noOrc = M.passoDeApoio([conj, { ...lutador(ORC) }], 0, 1, apoio, 1, false, false, false);
    expect(noOrc.fase).toBe('perdeu');
    expect(noOrc.participantes[1].status_temp).toEqual([]);
    const noLobo = M.passoDeApoio([conj, { ...lutador(LOBO) }], 0, 1, apoio, 1, false, false, false);
    expect(noLobo.fase).toBe('resolveu');
    expect(noLobo.participantes[1].status_temp.some((s) => s.condicao === 'ataque')).toBe(true);
  });

  const FLECHA = { key: 'flecha_divina', nome: 'Flecha Divina', nivel: 1, dano: 20,
    catalogo: { key: 'flecha_divina', classe: 'Milagre', forma: 'Direta', dano_base: -20, alcance: '100 metros' } };
  const LAMINA = { key: 'lamina_de_luz', nome: 'Lâmina de Luz', nivel: 1, dano: 24,
    catalogo: { key: 'lamina_de_luz', classe: 'Milagre', forma: 'Direta', dano_base: -24, alcance: 'Toque' } };
  it('a aba Magia: Flecha Divina e Lâmina de Luz só em demônio e morto-vivo', () => {
    expect(M.motivoAlvoMagiaOfensiva(ZUMBI, FLECHA)).toBeNull();
    expect(M.motivoAlvoMagiaOfensiva(DIABO, LAMINA)).toBeNull();
    expect(M.motivoAlvoMagiaOfensiva(ORC, FLECHA)).toBe('raca');
    expect(M.motivoAlvoMagiaOfensiva(HUMANO, LAMINA)).toBe('raca');
    expect(M.motivoAlvoMagiaOfensiva(LOBO, FLECHA)).toBe('raca');
  });
  it('o milagre segue recusando antes: o motivo do vampiro não muda', () => {
    const vamp = { ...HUMANO, subraca: 'Vampiro' };
    expect(M.motivoAlvoMagiaOfensiva(vamp, FLECHA)).toBe('alvo_milagre_vampiro');
  });
  it('magia de dano sem restrição segue atingindo qualquer um', () => {
    const fogo = { key: 'fogo_divino', nivel: 1, catalogo: { key: 'fogo_divino', classe: 'Milagre', forma: 'Direta', dano_base: -12 } };
    expect(M.motivoAlvoMagiaOfensiva(ORC, fogo)).toBeNull();
    expect(M.motivoAlvoMagiaOfensiva(ORC, { key: 'bola_de_fogo', nivel: 1, catalogo: { key: 'bola_de_fogo', classe: 'Feitiço' } })).toBeNull();
    expect(M.motivoAlvoMagiaOfensiva(ORC, null)).toBeNull();
  });
  it('o motivo tem frase, com as raças da magia (pt e en)', () => {
    expect(M.motivoAlvoMagiaLabel('raca', 'flecha_divina', false)).toBe('Esta magia só afeta demônios e mortos-vivos.');
    expect(M.motivoAlvoMagiaLabel('raca', 'acalmar_fera', false)).toBe('Esta magia só afeta animais.');
    expect(M.motivoAlvoMagiaLabel('raca', 'acalmar_fera', true)).toBe('This spell only affects animals.');
    // Os do milagre seguem com a frase de sempre.
    expect(M.motivoAlvoMagiaLabel('alvo_milagre_vampiro', 'flecha_divina', false)).toBe('Vampiros não recebem milagres.');
    expect(fonte).toMatch(/motivoAlvoMagiaLabel\(motivoAlvoMilagre, magia\.key, lang === 'en'\)/);
  });
  it('os alvos a mais do golpe (extras e área) fora da raça são poupados', () => {
    expect(M.magiaPoupaPelaRaca(ORC, 'flecha_divina')).toBe(true);
    expect(M.magiaPoupaPelaRaca(ZUMBI, 'flecha_divina')).toBe(false);
    expect(M.magiaPoupaPelaRaca(ORC, 'bola_de_fogo')).toBe(false);
    expect(M.magiaPoupaPelaRaca(ORC, null)).toBe(false);
  });
  it('os dois manipuladores do golpe recusam o alvo proibido e poupam os extras', () => {
    expect((fonte.match(/tipo === 'magia' && magia && motivoAlvoMagiaOfensiva\(participantes\[alvoIdx\], magia\)\) return;/g) || []).length,
      'Mestre e Jogador').toBe(2);
    expect((fonte.match(/\.filter\(\(i\) => !\(tipo === 'magia' && magia && magiaPoupaPelaRaca\(next\[i\], magia\.key\)\)\)/g) || []).length,
      'extras e área, Mestre e Jogador').toBe(4);
  });
  it('o automático não escolhe a Flecha Divina contra quem ela não afeta', () => {
    const ini = fonte.indexOf('function decidirJogadaAutomatica(');
    const corpo = fonte.slice(ini, fonte.indexOf('\nfunction ', ini + 10));
    expect(corpo).toContain('!motivoAlvoMagiaOfensiva(alvo, m)');
  });
  it('a aba Apoio não oferece o próprio conjurador quando a raça dele não serve', () => {
    expect(fonte).toMatch(/const euSirvo = /);
  });
});

/* ============================================================
   N2. técnica com vários alvos inimigos
   ============================================================ */
describe('N2. a técnica de alvo inimigo escolhe até N', () => {
  const RUGIDO = { key: 'rugido_aterrador', nome: 'Rugido Aterrador', alcance: '10 metros', alvos: 3, rodadas: 2, dificuldade: 'Médio',
    condicoes: [{ chave: 'ataque', valor: -2, rodadas: 2 }] };
  it('a entrada sintética leva o `alvos` da linha como maxAlvos', () => {
    window.registrarCondicoesDeTecnicas([RUGIDO]);
    try {
      expect(window.tecnicaEfeitoDe('rugido_aterrador')).toMatchObject({ alvo: 'inimigo', maxAlvos: 3, modo: 'teste' });
    } finally { window.registrarCondicoesDeTecnicas([{ key: 'rugido_aterrador' }]); }
    expect(window.tecnicaEfeitoDe('rugido_aterrador')).toBeNull();
  });
  it('Intimidar: 2 alvos no registro', () => {
    expect(window.TECNICA_EFEITO_MAP.intimidar).toMatchObject({ alvo: 'inimigo', maxAlvos: 2 });
  });
  it('tecnicaDeVariosAlvos: aliados sempre; inimigo só com mais de um', () => {
    expect(M.tecnicaDeVariosAlvos).toBeTypeOf('function');
    expect(M.tecnicaDeVariosAlvos({ alvo: 'aliados', maxAlvos: 1 })).toBe(true);
    expect(M.tecnicaDeVariosAlvos({ alvo: 'aliados' })).toBe(true);
    expect(M.tecnicaDeVariosAlvos({ alvo: 'inimigo', maxAlvos: 3 })).toBe(true);
    expect(M.tecnicaDeVariosAlvos({ alvo: 'inimigo', maxAlvos: 1 })).toBe(false);
    expect(M.tecnicaDeVariosAlvos({ alvo: 'inimigo' })).toBe(false);
    expect(M.tecnicaDeVariosAlvos({ alvo: 'self', maxAlvos: 3 })).toBe(false);
    expect(M.tecnicaDeVariosAlvos(null)).toBe(false);
  });
  it('o painel usa a regra, e a multisseleção de inimigos sai da lista de alvos', () => {
    expect(fonte).toMatch(/const tecMultiAlvo = tecnicaDeVariosAlvos\(tecRegistro\);/);
    expect(fonte).toMatch(/tecContraInimigo \? alvos : participantes\.filter\(/);
    expect(fonte).toMatch(/tecContraInimigo \? tb\.tecnicaAlvosRotulo : tb\.tecnicaAliadosRotulo/);
  });
  it('os dois manipuladores aplicam em cada alvo escolhido, até o teto', () => {
    expect((fonte.match(/payload\.alvos_efeito\.slice\(0, reg\.maxAlvos \|\| payload\.alvos_efeito\.length\)/g) || []).length).toBe(2);
    blocos(['const aplicarTeste = (payload) => {', 'const handleTeste = (payload) => {']).forEach((b) => {
      const corpo = b.slice(0, b.indexOf('marcarTecnicaUsada('));
      expect(corpo).toContain('destinos.forEach((destino) => {');
    });
  });
  it('Intimidar em dois: cada um fica sem atacar', () => {
    const tec = { key: 'intimidar', nome: 'Intimidar' };
    const alvos = [lutador({ inst_id: 'B' }), lutador({ inst_id: 'C' })]
      .map((p) => M.aplicarEfeitoTecnica(p, tec, 0, { fonteInstId: 'A' }));
    alvos.forEach((p) => expect(p.status_temp.some((s) => s.efeito && s.efeito.tipo === 'sem_atacar')).toBe(true));
  });
});

/* ============================================================
   N3. alcance e cobertura na aba Técnica
   ============================================================ */
describe('N3. o alcance da técnica', () => {
  const ESPADA = { slug: 'espada', nome: 'Espada', grupo_sigla: 'CM', alcance: 0 };
  const ARCO = { slug: 'arco', nome: 'Arco', grupo_sigla: 'PL', alcance: 30 };
  const cat = { tecnicasByKey: {
    carga: { key: 'carga', alcance: '10 metros' },
    sangramento: { key: 'sangramento', alcance: '5 metros' },
    prender: { key: 'prender', alcance: null },
    aparar: { key: 'aparar', alcance: 'Pessoal' },
    voz_de_comando: { key: 'voz_de_comando', alcance: '20 metros' },
    escolta: { key: 'escolta', alcance: null },
  } };
  it('o da coluna da linha, pelo leitor de alcance das magias', () => {
    expect(M.alcanceDaTecnica).toBeTypeOf('function');
    expect(M.alcanceDaTecnica({ key: 'carga' }, ESPADA, cat, 'inimigo')).toBe(10);
    expect(M.alcanceDaTecnica({ key: 'sangramento' }, ARCO, cat, 'inimigo')).toBe(5);
  });
  it('sem valor, ou Pessoal, em técnica de alvo inimigo: o da arma da técnica', () => {
    expect(M.alcanceDaTecnica({ key: 'prender' }, ESPADA, cat, 'inimigo')).toBe(2);   // corte: 2 casas
    expect(M.alcanceDaTecnica({ key: 'prender' }, ARCO, cat, 'inimigo')).toBe(30);
    expect(M.alcanceDaTecnica({ key: 'aparar' }, ESPADA, cat, 'inimigo')).toBe(2);
    expect(M.alcanceDaTecnica({ key: 'prender' }, null, cat, 'inimigo')).toBe(1);      // desarmado: encostado
  });
  it('a linha do catálogo manda; sem catálogo, a própria técnica', () => {
    expect(M.alcanceDaTecnica({ key: 'carga', alcance: '3 metros' }, ESPADA, cat, 'inimigo')).toBe(10);
    expect(M.alcanceDaTecnica({ key: 'nova', alcance: '3 metros' }, ESPADA, cat, 'inimigo')).toBe(3);
    expect(M.alcanceDaTecnica({ key: 'nova', alcance: '3 metros' }, ESPADA, null, 'inimigo')).toBe(3);
  });
  it('de aliados: só quando a linha traz alcance', () => {
    expect(M.alcanceDaTecnica({ key: 'voz_de_comando' }, ESPADA, cat, 'aliados')).toBe(20);
    expect(M.alcanceDaTecnica({ key: 'escolta' }, ESPADA, cat, 'aliados')).toBeNull();
  });
  it('a própria não tem alcance a conferir', () => {
    expect(M.alcanceDaTecnica({ key: 'aparar' }, ESPADA, cat, 'self')).toBeNull();
    expect(M.alcanceDaTecnica(null, ESPADA, cat, 'inimigo')).toBeNull();
  });
  it('o painel marca o longe e bloqueia o dado e o confirmar', () => {
    expect(fonte).toMatch(/const tecAlcance = .*alcanceDaTecnica\(tecnicaTesteSel, armaDaTecnica, catalogos, tecRegistro\.alvo\)/);
    expect(fonte).toMatch(/&& !tecForaDeAlcance\r?\n\s+&& \(tecSemDado \? true/);
    expect(fonte).toMatch(/\|\| tecForaDeAlcance \|\| \(!tecSemDado && semPaParaTecnica\)\)/);
  });

  // O automático: a mesma regra.
  const TEC = {
    sangramento: { key: 'sangramento', nome: 'Sangramento', uso: 'Intermitente', grupo_armas: 'Livre', ajuste: 'forca' },
    carga: { key: 'carga', nome: 'Carga', uso: 'Intermitente', grupo_armas: 'Livre', ajuste: 'forca', alcance: '10 metros' },
  };
  const base = { status: 'ativo', status_temp: [], pa_max: 1, pa_rest: 1, mov_rest: 5, ef: 20, ef_max: 20, eh: 0, eh_max: 0, karma: 0 };
  const orc = (over = {}) => ({ ...base, tipo: 'criatura', ref_id: 1, inst_id: 'cri:1', nome: 'Orc', ordem: 1, atual: true, auto: true, pos: { x: 0, y: 0 }, ...over });
  const heroi = (over = {}) => ({ ...base, tipo: 'pj', ref_id: 7, inst_id: 'pj:7', nome: 'Lirael', ordem: 2, pos: { x: 2, y: 0 }, ...over });
  const catAuto = (tecnicas) => ({ criById: { 1: { id: 1, nome: 'Orc', estagio: 3, ataque: 'Machado', dano_100: 10, dano_l: 1, dano_m: 2, dano_p: 3, tecnicas_especiais: tecnicas } },
    pjById: {}, catalogoBySlug: {}, tecnicasByKey: TEC, magiasByKey: {} });
  it('o automático usa a técnica de 10 metros de longe; a sem alcance, só encostado', () => {
    // 6 casas entre os dois: a Carga (10 metros) alcança, o Sangramento (arma natural, 1) não.
    const longe = heroi({ pos: { x: 8, y: 0 } });
    const comCarga = M.decidirJogadaAutomatica(orc(), [orc(), longe], catAuto('Carga'));
    expect(comCarga).toMatchObject({ tipo: 'acao', aba: 'tecnica_teste', tecKey: 'carga', alvoId: 'pj:7' });
    const comSang = M.decidirJogadaAutomatica(orc(), [orc(), longe], catAuto('Sangramento'));
    expect(comSang.aba).not.toBe('tecnica_teste');
  });
  it('o automático confere pela regra da aba (alcanceDaTecnica com a arma da técnica)', () => {
    const ini = fonte.indexOf('function decidirJogadaAutomatica(');
    const corpo = fonte.slice(ini, fonte.indexOf('\nfunction ', ini + 10));
    expect(corpo).toContain("alcanceDaTecnica(t, armaParaTecnica(t, ator, armas, armaPrincipal, catalogos), catalogos, 'inimigo')");
    expect(corpo).not.toContain('alcanca({ arma: armaPrincipal, tecnica: t })');
  });
});

/* ============================================================
   N4. o automático e a regeneração
   ============================================================ */
describe('N4. a cura própria é defensiva', () => {
  const REGEN = { key: 'regeneracao', nome: 'Regeneração', alcance: 'Pessoal', alvos: 1, rodadas: 5, dificuldade: 'Médio',
    condicoes: [{ chave: 'energia_fisica', valor: 2, rodadas: 5 }] };
  const comRegen = (fn) => {
    window.registrarCondicoesDeTecnicas([REGEN]);
    try { return fn(); } finally { window.registrarCondicoesDeTecnicas([{ key: 'regeneracao' }]); }
  };
  it('energia física positiva é defensiva; negativa, não', () => {
    expect(M.naturezaDaTecnicaPropria({ efeitos: [], condicoes: [{ chave: 'energia_fisica', valor: 2, rodadas: 5 }] }))
      .toEqual({ defensiva: true, ofensiva: false });
    expect(M.naturezaDaTecnicaPropria({ efeitos: [], condicoes: [{ chave: 'energia_fisica', valor: -2, rodadas: 5 }] }))
      .toEqual({ defensiva: false, ofensiva: false });
  });
  it('a Regeneração é de alvo próprio e o automático a escolhe quando quer defesa', () => comRegen(() => {
    expect(window.tecnicaEfeitoDe('regeneracao')).toMatchObject({ alvo: 'self', modo: 'teste' });
    const tec = { key: 'regeneracao', nome: 'Regeneração' };
    expect(M.tecnicaPropriaDoAutomatico(lutador(), [tec], { defensiva: true })).toBe(tec);
    expect(M.tecnicaPropriaDoAutomatico(lutador(), [tec], { ofensiva: true })).toBeNull();
  }));
  it('o automático ferido usa a Regeneração; inteiro, ataca', () => comRegen(() => {
    const TEC = { regeneracao: { key: 'regeneracao', nome: 'Regeneração', uso: 'Intermitente', grupo_armas: 'Livre', ajuste: 'fisico' } };
    const base = { status: 'ativo', status_temp: [], pa_max: 1, pa_rest: 1, mov_rest: 5, ef: 20, ef_max: 20, eh: 0, eh_max: 0, karma: 0 };
    const orc = (over = {}) => ({ ...base, tipo: 'criatura', ref_id: 1, inst_id: 'cri:1', nome: 'Troll', ordem: 1, atual: true, auto: true, pos: { x: 0, y: 0 }, ...over });
    const heroi = { ...base, tipo: 'pj', ref_id: 7, inst_id: 'pj:7', nome: 'Lirael', ordem: 2, pos: { x: 2, y: 0 } };
    const cat = { criById: { 1: { id: 1, nome: 'Troll', estagio: 3, ataque: 'Garra', dano_100: 10, dano_l: 1, dano_m: 2, dano_p: 3, tecnicas_especiais: 'Regeneração' } },
      pjById: {}, catalogoBySlug: {}, tecnicasByKey: TEC, magiasByKey: {} };
    const ferido = orc({ ef: 4 });
    expect(M.decidirJogadaAutomatica(ferido, [ferido, heroi], cat))
      .toMatchObject({ tipo: 'acao', aba: 'tecnica_teste', tecKey: 'regeneracao', propria: true });
    expect(M.decidirJogadaAutomatica(orc(), [orc(), heroi], cat)).toMatchObject({ aba: 'arma' });
  }));
});

/* ============================================================
   N5. cortes de equilíbrio
   ============================================================ */
describe('N5. os cortes de equilíbrio', () => {
  it('E6: Hipnose dura 2 rodadas', () => {
    expect(window.TECNICA_EFEITO_MAP.hipnose.rodadas).toBe(2);
    const p = M.aplicarEfeitoTecnica(lutador(), { key: 'hipnose', nome: 'Hipnose' }, 0);
    expect(p.status_temp.find((s) => s.id === 'tec_hipnose').rodadas_rest).toBe(2);
  });
  it('E7: o Bote Selvagem tira as ações por 2 rodadas', () => {
    const ef = window.TECNICA_EFEITO_MAP.bote_selvagem.efeitos.find((e) => e.tipo === 'ao_acertar_ef');
    expect(ef.rodadas).toBe(2);
    // O Bote (veneno) não foi cortado.
    expect(window.TECNICA_EFEITO_MAP.bote.efeitos.find((e) => e.tipo === 'ao_acertar_ef').rodadas).toBe(5);
  });
  describe('E8: a soma das reduções de dano não passa de −75%', () => {
    const com = (...valores) => lutador({ status_temp: valores.map((v, i) => ({
      id: 's' + i, nome: 's' + i, rodadas_rest: 2, efeito: { tipo: 'dano_recebido_pct', valor: v } })) });
    it('Aparar −75 e Desviar −50 juntos: −75', () => { expect(M.somaDanoRecebidoPct(com(-75, -50))).toBe(-75); });
    it('−50 e −25: −75', () => { expect(M.somaDanoRecebidoPct(com(-50, -25))).toBe(-75); });
    it('−25 sozinho: −25', () => { expect(M.somaDanoRecebidoPct(com(-25))).toBe(-25); });
    it('+50 (vulnerável) com −75 e −50: o teto vale sobre a redução — −25', () => {
      expect(M.somaDanoRecebidoPct(com(50, -75, -50))).toBe(-25);
    });
    it('aumento sozinho não tem teto; sem status, 0', () => {
      expect(M.somaDanoRecebidoPct(com(50, 100))).toBe(150);
      expect(M.somaDanoRecebidoPct(lutador())).toBe(0);
      expect(M.somaDanoRecebidoPct(null)).toBe(0);
    });
    it('o golpe: Aparar + Desviar deixam passar um quarto, não zero', () => {
      expect(M.danoFinal(40, lutador(), com(-75, -50))).toBe(10);
      expect(M.danoFinal(40, lutador(), com(-75))).toBe(10);
    });
  });
});
