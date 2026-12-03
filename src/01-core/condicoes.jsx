/* ============================================================
   CONDIÇÕES — nove ícones, um valor com sinal, rodadas
   ============================================================
   Usuário, 01/12/2026: "Vamos mudar as condições, agora vamos seguir a
   seguinte lógica, não teremos mais nome, apenas os ícones. Ícones de
   condição positiva são verdes, negativas são roxos." E: "Vamos incluir em
   magia, item, técnica, um campo para dizer a condição e valor. Por exemplo:
   Bola de Fogo causa 12 ti-heart negativo. Se o alvo tiver energia heroica,
   ele consegue usar a energia heroica para se defender."

   As respostas dele às perguntas do mesmo dia:
     1. magia, item e técnica dizem as RODADAS;
     2. "dano" é o dano extra (positivo) ou suprimido (negativo) de cada golpe;
     3. ação negativa tira pontos de ação;
     4. atenção positiva impede a evocação de ser interrompida; negativa faz
        o alvo perder um ponto de ação;
     5. o valor é fixo (sem dado);
     6. no máximo 2 efeitos por magia/item/técnica;
     7. as condições com nome (Sofrendo, Envenenado, Caído…) saem todas;
     8. o Mestre aplica as mesmas pelo menu da batalha.
   E: "Quando um personagem morre, ele fica com ti-sparkles negativo
   infinitamente."

   ── Como cada uma age (o motor está em 12-batalha/batalha.jsx) ──────
   As ENERGIAS (física, heroica, karma) e a AÇÃO acontecem na hora em que a
   condição chega e de novo a cada virada, até completar as rodadas: 1 rodada
   = uma vez só (a Bola de Fogo); 3 rodadas = agora e nas duas viradas
   seguintes. Energia física negativa passa primeiro pela energia heroica.
   As outras (velocidade, ataque, defesa, dano, atenção) valem enquanto
   durarem as rodadas — são modificadores, não acontecimentos.

   Este arquivo é puro (o motor e os desenhos leem pelo window). Os efeitos
   que ele monta são os tipos que o motor já entendia (mod_vb, mod_ataque,
   mod_defesa, mod_dano, mantem_concentracao) mais dois novos: cond_energia
   e mod_pa.
   ============================================================ */

const CONDICOES = [
  { chave: 'velocidade',      icone: 'ti-bolt',       pt: 'Velocidade',       en: 'Speed' },
  { chave: 'ataque',          icone: 'ti-sword',      pt: 'Coluna de ataque', en: 'Attack column' },
  { chave: 'defesa',          icone: 'ti-shield',     pt: 'Coluna de defesa', en: 'Defense column' },
  { chave: 'energia_fisica',  icone: 'ti-heart',      pt: 'Energia física',   en: 'Physical energy',  pool: 'ef' },
  { chave: 'energia_heroica', icone: 'ti-star',       pt: 'Energia heroica',  en: 'Heroic energy',    pool: 'eh' },
  { chave: 'karma',           icone: 'ti-droplet',    pt: 'Karma',            en: 'Karma',            pool: 'karma' },
  { chave: 'acao',            icone: 'ti-sparkles',   pt: 'Ação',             en: 'Action' },
  { chave: 'dano',            icone: 'ti-flame',      pt: 'Dano',             en: 'Damage' },
  { chave: 'atencao',         icone: 'ti-mood-empty', pt: 'Atenção',          en: 'Attention' },
  /* AS RESISTÊNCIAS (03/12/2026, usuário: 'Tem que adicionar "resistência
     física" e "resistência mágica" em "condição" e "afeta"'): modificam a
     RF e a RM enquanto durarem — os mod_rf/mod_rm que as técnicas já usam
     (resistenciaEfetivaRF/RM, 12-batalha). */
  { chave: 'resistencia_fisica', icone: 'ti-shield-half', pt: 'Resistência física', en: 'Physical resistance' },
  { chave: 'resistencia_magica', icone: 'ti-wand',        pt: 'Resistência mágica', en: 'Magic resistance' },
];
const CONDICOES_MAX = 2;
const CONDICAO_VALOR_MAX = 99;
const CONDICAO_RODADAS_MAX = 99;

function condicaoDef(chave) {
  return CONDICOES.find((c) => c.chave === chave) || null;
}

/* Acontece na hora e a cada virada (energias, ação, atenção negativa) ou vale
   enquanto dura (os modificadores e a atenção positiva, que segura a evocação)? */
function condicaoInstantanea(chave, valor) {
  const d = condicaoDef(chave);
  if (!d) return false;
  /* A Atenção vale enquanto dura, nos dois sinais (03/12/2026): a positiva
     protege a evocação, a negativa impede as de 1 a N rodadas. */
  if (chave === 'atencao') return false;
  return !!d.pool || chave === 'acao';
}

/* A lista gravada no banco (jsonb) ou digitada no editor, limpa: chave
   conhecida, valor inteiro diferente de zero, rodadas de 1 em diante; no
   máximo CONDICOES_MAX. Aceita o texto JSON também (linha antiga, cópia). */
function normalizarCondicoes(bruto, max) {
  const teto = Math.max(1, Number(max) || CONDICOES_MAX);
  let lista = bruto;
  if (typeof lista === 'string') {
    try { lista = JSON.parse(lista); } catch (e) { lista = null; }
  }
  if (!Array.isArray(lista)) return [];
  const out = [];
  lista.forEach((c) => {
    if (!c || out.length >= teto || !condicaoDef(c.chave)) return;
    const v = Math.trunc(Number(c.valor));
    if (!Number.isFinite(v) || v === 0) return;
    const r = Math.trunc(Number(c.rodadas));
    out.push({
      chave: c.chave,
      valor: Math.max(-CONDICAO_VALOR_MAX, Math.min(CONDICAO_VALOR_MAX, v)),
      rodadas: Number.isFinite(r) && r >= 1 ? Math.min(CONDICAO_RODADAS_MAX, r) : 1,
    });
  });
  return out;
}

/* As condições de uma magia, técnica ou item — direto da linha do catálogo
   ou do objeto que a batalha monta em volta dela (`catalogo`). */
function condicoesDe(obj) {
  if (!obj) return [];
  const proprias = normalizarCondicoes(obj.condicoes);
  if (proprias.length) return proprias;
  return obj.catalogo ? normalizarCondicoes(obj.catalogo.condicoes) : [];
}
function temCondicoes(obj) { return condicoesDe(obj).length > 0; }

/* A TÉCNICA (01/12/2026, usuário: "condição 1, valor, condição 2, valor,
   condição 3, valor" e "rodadas" na linha de cima): até TRÊS condições, e as
   rodadas são da técnica — valem para todas. */
const CONDICOES_MAX_TECNICA = 3;
function condicoesDaTecnica(t) {
  if (!t) return [];
  const r = Math.max(1, Math.trunc(Number(t.rodadas)) || 1);
  return normalizarCondicoes(t.condicoes, CONDICOES_MAX_TECNICA).map((c) => ({ ...c, rodadas: r }));
}

/* O dano que a magia causa pelas condições: o ti-heart negativo vira a base
   do golpe, que segue pela tabela, pela energia heroica e pela armadura como
   todo golpe de magia. 0 quando a lista não tem energia física negativa. */
function danoDasCondicoes(obj) {
  return condicoesDe(obj)
    .filter((c) => c.chave === 'energia_fisica' && c.valor < 0)
    .reduce((s, c) => s + Math.abs(c.valor), 0);
}

/* O efeito que o motor lê, por condição. */
function efeitoDaCondicao(chave, valor) {
  const v = Math.trunc(Number(valor)) || 0;
  const d = condicaoDef(chave);
  if (!d) return null;
  if (d.pool) return { tipo: 'cond_energia', pool: d.pool, valor: v };
  switch (chave) {
    case 'velocidade': return { tipo: 'mod_vb', valor: v };
    case 'ataque':     return { tipo: 'mod_ataque', valor: v };
    case 'defesa':     return { tipo: 'mod_defesa', valor: v };
    case 'dano':       return { tipo: 'mod_dano', valor: v };
    case 'acao':       return { tipo: 'mod_pa', valor: v };
    case 'resistencia_fisica': return { tipo: 'mod_rf', valor: v };
    case 'resistencia_magica': return { tipo: 'mod_rm', valor: v };
    /* ATENÇÃO (03/12/2026, usuário: "atenção +1 protege sua evocação por 1
       rodada, atenção -1 impede evocações que precisam de 1 rodada").
       Positiva: segura qualquer evocação (o efeito da técnica Concentração)
       por N rodadas — statusDaCondicao dá a ela N rodadas. Negativa: impede
       as evocações de 1 a N rodadas (bloqueioDeAtencao, 12-batalha). */
    case 'atencao':    return v > 0 ? { tipo: 'mantem_concentracao', valor: v } : { tipo: 'impede_evocacao', valor: Math.abs(v) };
    default: return null;
  }
}

/* O status_temp de uma condição. `rodadasRest` é quanto ainda vale depois de
   agora — o motor tira 1 das instantâneas, que já agiram na chegada. O id
   'cond_<chave>:' é o que o menu e a ficha usam para não repetir a mesma. */
function statusDaCondicao(c, rodadasRest, fonteInstId) {
  const d = c && condicaoDef(c.chave);
  if (!d) return null;
  /* Atenção positiva: o valor É a duração da proteção (+2 = 2 rodadas). */
  const atencaoMais = c.chave === 'atencao' && Number(c.valor) > 0;
  const rest = atencaoMais ? Math.max(1, Math.trunc(Number(c.valor)))
    : rodadasRest == null ? Math.max(1, Number(c.rodadas) || 1) : Math.max(0, Number(rodadasRest) || 0);
  const sufixo = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  return {
    id: 'cond_' + c.chave + ':' + sufixo,
    nome: d.pt,
    condicao: c.chave,
    valor: Math.trunc(Number(c.valor)) || 0,
    rodadas_rest: rest,
    rodadas_total: rest,
    efeito: efeitoDaCondicao(c.chave, c.valor),
    ...(fonteInstId ? { fonte_inst_id: fonteInstId } : {}),
  };
}

/* ── O DESENHO DE QUALQUER STATUS (01/12/2026) ─────────────────────────
   "Não teremos mais nome, apenas os ícones." Todo status da batalha e da
   ficha cai num dos nove ícones, verde ou roxo pelo sinal. Os que vêm das
   magias e técnicas ainda descritas em texto (o registro de magias-efeito e
   tecnicas-efeito) também: o tipo do efeito diz qual é a condição.
   Devolve null para o que não é condição (transformação, visão no escuro,
   provocado…) — quem desenha cai no ícone próprio do status. */
const CONDICAO_DO_EFEITO = {
  mod_vb: 'velocidade', mod_ataque: 'ataque', mod_coluna: 'ataque', mod_defesa: 'defesa',
  mod_dano: 'dano', mod_dano_causado: 'dano', mod_pa: 'acao', sem_acoes: 'acao', desmaio_ef: 'acao',
  mantem_concentracao: 'atencao', mod_eh_temp: 'energia_heroica', mod_ef_temp: 'energia_fisica',
  dano_por_rodada: 'energia_fisica', dano_eh_por_rodada: 'energia_heroica',
  mod_rf: 'resistencia_fisica', mod_rm: 'resistencia_magica', impede_evocacao: 'atencao',
};
function condicaoDoStatus(st) {
  if (!st) return null;
  const ef = st.efeito || {};
  let chave = st.condicao && condicaoDef(st.condicao) ? st.condicao : null;
  let valor = Number(st.valor);
  if (!chave && ef.tipo === 'cond_energia') {
    chave = ef.pool === 'eh' ? 'energia_heroica' : ef.pool === 'karma' ? 'karma' : 'energia_fisica';
  }
  if (!chave && ef.tipo === 'cura_por_rodada') {
    chave = ef.pool === 'ef' ? 'energia_fisica' : 'energia_heroica';
    valor = Math.abs(Number(ef.valor) || 0);
  }
  if (!chave) chave = CONDICAO_DO_EFEITO[ef.tipo] || null;
  /* Status antigo gravado só com o id (as condições de nome, até 01/12/2026):
     o prefixo diz qual condição ele era. */
  if (!chave && typeof st.id === 'string') {
    const pre = st.id.slice(0, st.id.indexOf(':') + 1);
    const ANTIGAS = { 'veneno:': ['energia_fisica', -2], 'ferido:': ['energia_fisica', -1], 'sangramento:': ['energia_fisica', -1],
      'sofrendo:': ['energia_heroica', -3], 'caido:': ['acao', -1], 'distraido:': ['ataque', -7] };
    if (ANTIGAS[pre]) {
      const d0 = condicaoDef(ANTIGAS[pre][0]);
      return { chave: d0.chave, icone: d0.icone, valor: ANTIGAS[pre][1], positivo: false };
    }
  }
  if (!chave) return null;
  if (!Number.isFinite(valor) || st.condicao == null) {
    const bruto = Number(ef.valor);
    if (ef.tipo === 'dano_por_rodada' || ef.tipo === 'dano_eh_por_rodada') valor = -Math.abs(bruto || 1);
    else if (ef.tipo === 'sem_acoes' || ef.tipo === 'desmaio_ef') valor = -1;
    else if (ef.tipo === 'mantem_concentracao') valor = 1;
    else if (ef.tipo === 'cura_por_rodada') valor = Math.abs(bruto || 1);
    else valor = Number.isFinite(bruto) ? bruto : 0;
  }
  const d = condicaoDef(chave);
  return { chave, icone: d.icone, valor, positivo: valor > 0 };
}

/* O texto do balão e do leitor de tela: "Energia física −12". */
function textoCondicao(c, lang) {
  const d = c && condicaoDef(c.chave);
  if (!d) return '';
  const v = Number(c.valor) || 0;
  const num = v === -Infinity ? '−∞' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
  return (lang === 'en' ? d.en : d.pt) + ' ' + num;
}

/* O morto: "fica com ti-sparkles negativo infinitamente". */
const CONDICAO_MORTO = { chave: 'acao', icone: 'ti-sparkles', valor: -Infinity, positivo: false };

/* ── O ícone, verde ou roxo ───────────────────────────────────────────
   Um só desenho para ficha, livro, editor e batalha. O número das rodadas
   (quando há) vai embaixo, como nos chips da batalha. */
function CondicaoIcone({ c, lang, rodadas = null, valorVisivel = true }) {
  const d = c && condicaoDef(c.chave);
  if (!d) return null;
  const v = Number(c.valor) || 0;
  const pos = v > 0;
  const rotulo = textoCondicao(c, lang)
    + (rodadas != null ? ' · ' + rodadas + (lang === 'en' ? (rodadas === 1 ? ' round' : ' rounds') : (rodadas === 1 ? ' rodada' : ' rodadas')) : '');
  return (
    <span className={'mn-condicao ' + (pos ? 'is-positiva' : 'is-negativa')} role="img" aria-label={rotulo}>
      <i className={'ti ' + d.icone} aria-hidden="true" />
      {valorVisivel && <span className="mn-condicao-valor" aria-hidden="true">{v === -Infinity ? '∞' : Math.abs(v)}</span>}
    </span>
  );
}

/* A lista de uma magia/técnica/item: os ícones com valor e as rodadas. */
function CondicoesLista({ lista, lang, max, semRodadas = false }) {
  const cs = normalizarCondicoes(lista, max);
  if (!cs.length) return null;
  return (
    <span className="mn-condicoes">
      {cs.map((c, i) => (
        <span key={c.chave + i} className="mn-condicoes-item">
          <CondicaoIcone c={c} lang={lang} />
          {/* Na técnica as rodadas já têm linha própria (01/12/2026): `semRodadas`. */}
          {!semRodadas && (
          <span className="mn-condicoes-rodadas">
            {/* "1 (3 rodadas)" (01/12/2026, usuário): o valor, e as rodadas entre parênteses. */}
            ({c.rodadas} {lang === 'en' ? (c.rodadas === 1 ? 'round' : 'rounds') : (c.rodadas === 1 ? 'rodada' : 'rodadas')})
          </span>
          )}
        </span>
      ))}
    </span>
  );
}

Object.assign(window, {
  CONDICOES, CONDICOES_MAX, CONDICAO_MORTO, condicaoDef, condicaoInstantanea,
  normalizarCondicoes, condicoesDe, temCondicoes, danoDasCondicoes, condicoesDaTecnica, CONDICOES_MAX_TECNICA,
  efeitoDaCondicao, statusDaCondicao, condicaoDoStatus, textoCondicao,
  CondicaoIcone, CondicoesLista,
});
