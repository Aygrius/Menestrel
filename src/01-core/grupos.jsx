/* ============================================================
   GRUPOS — colégios, ordens, guildas e o resto de Tagmar (13/11/2026)
   ============================================================
   Usuário: "Crie um novo grupo chamado 'Grupos' e faça a construção dos
   colégios de magia." É a página irmã de Entidades na Ambientação, igual
   para Mestre e Jogador. O TEXTO MORA NO BANCO desde 15/11/2026, como o das
   Entidades (catalogo_mundo; ver 13-diario/catalogo-mundo.jsx): aqui ficou
   só o vocabulário dos tipos.

   OS TÓPICOS (15/11/2026, usuário: "vamos mudar os tópicos para: Epígrafe,
   História, Localização, Admissão, Organização, Relíquias, Rumores"). O texto
   dos tópicos que saíram foi para os novos (scripts/sql/grupos-topicos-
   2026-11-15.sql): Prólogo e Descrição para História; Lideranças, Símbolos,
   Objetivos e Ética para Organização. Tópico vazio fica fora da janela.

   OS TIPOS (15/11/2026): "Colégio (Magos), Ordem (Sacerdotes), Guilda
   (Ladinos), Confraria (Bardos), Academia (Guerreiros), Trilha
   (Rastreadores)". O nome do tipo e a profissão que ele reúne; o cartão diz
   os dois ("Colégio · Magos").

   Texto: cada "\n" é um parágrafo (a mesma regra das Entidades; sem
   Markdown).
   ============================================================ */

const GRUPO_TIPOS = {
  colegio:   { pt: 'Colégio',   en: 'College',   profPt: 'Magos',        profEn: 'Mages' },
  ordem:     { pt: 'Ordem',     en: 'Order',     profPt: 'Sacerdotes',   profEn: 'Priests' },
  guilda:    { pt: 'Guilda',    en: 'Guild',     profPt: 'Ladinos',      profEn: 'Rogues' },
  confraria: { pt: 'Confraria', en: 'Brotherhood', profPt: 'Bardos',     profEn: 'Bards' },
  academia:  { pt: 'Academia',  en: 'Academy',   profPt: 'Guerreiros',   profEn: 'Warriors' },
  trilha:    { pt: 'Trilha',    en: 'Trail',     profPt: 'Rastreadores', profEn: 'Rangers' },
};

/* A PROFISSÃO DO GRUPO (03/12/2026, usuário: 'Adicione um campo em "Grupo"
   para identificar a profissão do grupo "Guerreiro, Ladino, Mago, etc"'). O
   campo `profissao` guarda o nome da profissão (as de GAME_DATA.profissoes);
   sem ele, vale a que o tipo sempre implicou (Colégio → Magos). */
const GRUPO_PROFISSOES = {
  Guerreiro:  { pt: 'Guerreiro',  en: 'Warrior' },
  Ladino:     { pt: 'Ladino',     en: 'Rogue' },
  Sacerdote:  { pt: 'Sacerdote',  en: 'Priest' },
  Mago:       { pt: 'Mago',       en: 'Mage' },
  Rastreador: { pt: 'Rastreador', en: 'Ranger' },
  Bardo:      { pt: 'Bardo',      en: 'Bard' },
};
function profissaoDoGrupo(g, lang) {
  const p = GRUPO_PROFISSOES[g && g.profissao];
  if (p) return lang === 'en' ? p.en : p.pt;
  const t = GRUPO_TIPOS[g && g.tipo];
  return t ? (lang === 'en' ? t.profEn : t.profPt) : '';
}
/* "Colégio · Mago" — o tipo e a profissão do grupo. */
function tipoDoGrupo(g, lang) {
  const t = GRUPO_TIPOS[g && g.tipo];
  const prof = profissaoDoGrupo(g, lang);
  if (!t) return prof;
  return [lang === 'en' ? t.en : t.pt, prof].filter(Boolean).join(' · ');
}

Object.assign(window, { GRUPO_TIPOS, GRUPO_PROFISSOES, profissaoDoGrupo, tipoDoGrupo });
