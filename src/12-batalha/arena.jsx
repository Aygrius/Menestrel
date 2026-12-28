/* ============================================================
   arena.jsx — [Arena] a luta de mentira entre os personagens da mesa
   ============================================================
   Pedido do usuário em 01/12/2026: "Crie uma nova página chamada 'Arena',
   dentro de 'Mesa', para os personagens na visão do jogador. Esta página será
   uma simulação da batalha, onde os personagens podem escolher outros
   personagens de sua própria mesa para lutarem. O participante criador será
   controlado pelo jogador, os demais escolhidos vão entrar no modo
   automático. Toda nova arena vai começar com os personagens em sua melhor
   forma, EF, EH, Karma, etc cheios, sem penalidades por doença, sono e outras
   situações. Ao final da Arena, todos os participantes não vão levar os danos
   e efeitos para fora da arena, nem será possível pegar itens ou espólio."

   Como foi montada:
   · a arena é uma batalha de TREINO (batalhas.treinamento: nada vai para a
     ficha, sem espólio, o encerramento só apaga a linha) com a marca
     batalhas.arena — scripts/sql/arena-2026-12-01.sql;
   · quem cria é o dono da linha (mestre_id = ele): conduz pela mesma tela do
     Mestre (ConduzirBatalhaView), que no modo arena esconde as ferramentas
     dele, não pede aprovação de vez e passa a vez de quem fica sem ação;
   · o personagem ativo é o do jogador; os escolhidos entram com `auto` e um
     lado (contra ele ou ao lado dele) — o motor do modo automático decide;
   · todos entram em forma (pjEmForma, batalha.jsx): pools cheias, condições
     no neutro, sem status da ficha e armadura inteira;
   · as fichas dos colegas vêm da RPC arena_personagens (o jogador não lê a
     ficha dos outros pela tabela), e as notificações da arena ficam só com o
     dono (meta.arena_dono, mesa_log).
   ============================================================ */

const { useState: useStateArena, useEffect: useEffectArena, useCallback: useCallbackArena } = React;

/* A escolha de cada colega: fora da luta, contra o jogador ou ao lado dele. */
const ARENA_ESCOLHAS = [
  { id: 'fora',   pt: 'Fora',   en: 'Out' },
  { id: 'contra', pt: 'Contra', en: 'Against' },
  { id: 'comigo', pt: 'Comigo', en: 'With me' },
];

function nomeDaFicha(p) {
  return p ? [p.nome, p.sobrenome].filter(Boolean).join(' ') : '';
}

/* As casas de partida: o lado do jogador à esquerda, o outro à direita, 18
   casas entre eles, empilhados a partir do meio (0, −3, +3, −6, +6…). O
   tabuleiro tem 80 × 44; o token ocupa 2 × 2. */
const ARENA_X = { aliados: 30, inimigos: 48 };
const ARENA_MEIO_Y = 21;
/* Com os inimigos do bestiário (28/12/2026) um lado passa de 13: a coluna
   enche e a seguinte nasce 3 casas mais para fora. */
const ARENA_POR_COLUNA = 13;
function casaDeArena(lado, k) {
  const coluna = Math.floor(k / ARENA_POR_COLUNA), kk = k % ARENA_POR_COLUNA;
  const passo = Math.ceil(kk / 2) * 3;
  const y = ARENA_MEIO_Y + (kk % 2 === 1 ? -passo : passo);
  const x = (ARENA_X[lado] || ARENA_X.inimigos) + coluna * 3 * (lado === 'aliados' ? -1 : 1);
  return { x: Math.max(0, Math.min(78, x)), y: Math.max(0, Math.min(42, y)) };
}

/* OS INIMIGOS DO BESTIÁRIO (28/12/2026, usuário: "Permita que o jogador
   selecione alguns inimigos: orcs e goblins"). Só estes dois grupos (o subtipo
   da criatura); cada tipo entra de 0 a ARENA_MAX_POR_INIMIGO, sempre contra o
   jogador e no automático. */
const ARENA_INIMIGOS = ['orc', 'goblin'];
const ARENA_MAX_POR_INIMIGO = 5;
function ehInimigoDeArena(c) {
  return !!c && ARENA_INIMIGOS.includes(String(c.subtipo || '').trim().toLowerCase());
}

/* Os participantes da arena, ainda crus (antes de montarSnapshots): o
   personagem do jogador, sem automático, e cada colega escolhido, no
   automático e do lado escolhido. Pura — arena.test.js. */
function participantesDaArena(eu, escolhas, fichas, inimigos = null, criaturas = null) {
  if (!eu) return [];
  const porLado = { aliados: 0, inimigos: 0 };
  const casa = (lado) => casaDeArena(lado, porLado[lado]++);
  const lista = [{ tipo: 'pj', ref_id: eu.id, nome: nomeDaFicha(eu), lado: 'aliados', auto: false, pos: casa('aliados') }];
  (fichas || []).forEach((f) => {
    if (!f || String(f.id) === String(eu.id)) return;
    const e = escolhas && escolhas[f.id];
    if (e !== 'contra' && e !== 'comigo') return;
    const lado = e === 'contra' ? 'inimigos' : 'aliados';
    lista.push({ tipo: 'pj', ref_id: f.id, nome: nomeDaFicha(f), lado, auto: true, pos: casa(lado) });
  });
  // `inimigos` = { [id da criatura]: quantos }; cada um com inst_id próprio.
  const feras = [];
  (criaturas || []).forEach((c) => {
    if (!ehInimigoDeArena(c)) return;
    const q = Math.max(0, Math.min(ARENA_MAX_POR_INIMIGO, Math.floor(Number((inimigos || {})[c.id]) || 0)));
    for (let i = 0; i < q; i++) {
      feras.push({ tipo: 'criatura', ref_id: c.id, nome: c.nome, inst_id: 'cri:' + c.id + ':arena:' + i + ':' + Math.random().toString(36).slice(2, 7),
        lado: 'inimigos', auto: true, pos: casa('inimigos') });
    }
  });
  // Cada um com o nome próprio da raça, como na mesa (batizarCriaturas, 01-core).
  const batizar = window.batizarCriaturas;
  const comNome = typeof batizar === 'function' ? batizar(feras, (p) => (criaturas || []).find((c) => String(c.id) === String(p.ref_id)), []) : feras;
  return [...lista, ...comNome];
}

/* Quantos de cada lado, para o passe e para a trava de "Entrar". */
function contagemDaArena(escolhas, inimigos = null) {
  const v = Object.values(escolhas || {});
  const feras = Object.values(inimigos || {}).reduce((s, q) => s + Math.max(0, Math.floor(Number(q) || 0)), 0);
  return { contra: v.filter((e) => e === 'contra').length + feras, comigo: v.filter((e) => e === 'comigo').length };
}

/* ── TUDO LIBERADO NA ARENA (05/12/2026) ────────────────────────────────────
   Usuário: "Na página de arena, libere para os personagens todas as magias,
   todas as técnicas e todas as habilidades, todas as armas e armaduras, pois
   a intenção é testar."

   A Arena é treino: nada dela volta para a ficha. Então quem entra leva uma
   FICHA DE ARENA, montada na hora sobre a de verdade:
     · todas as magias do catálogo, no nível máximo (5 passos = nível 9; o
       karma do personagem segue limitando o que ele paga);
     · todas as técnicas e todas as habilidades, no nível do estágio (quem já
       tem mais fica com o que tem);
     · todos os grupos de arma, para qualquer arma servir;
     · e, para o personagem do jogador, a arma de cada mão e o conjunto de
       armadura que ele escolher na montagem, do catálogo inteiro.
   Puras: devolvem ficha NOVA; a de verdade não é tocada nem gravada. */
const ARENA_PASSOS_MAGIA = 5;
const ARENA_GRUPOS_ARMA = ['CD', 'CI', 'CL', 'CM', 'CP', 'EL', 'EM', 'EP', 'PL', 'PM', 'PP'];
/* TÉCNICAS, MAGIAS E HABILIDADES ESCOLHIDAS (09/12/2026, usuário: "No modo
   'Arena', adicione mais 3 campos inline com mão direita, mão esquerda e
   armadura, que são 'técnicas, magias, habilidades'. Dando opção de usar as que
   o personagem possui, ou novas, podendo escolher mais de uma."). `escolha`:
   { tecnicas, magias, habilidades } — listas de chaves. Com a lista, o
   personagem luta SÓ com o que está nela (no nível liberado acima, ou no dele
   se for maior); sem ela (os oponentes), tudo liberado, como em 05/12. */
function fichaLiberadaNaArena(ficha, cat, escolha = null) {
  if (!ficha) return ficha;
  const c = cat || {};
  const calc = window.calcEstagio;
  const estagio = Math.max(1, Number(typeof calc === 'function' ? calc(ficha.experiencia || 0) : 1) || 1);
  const todas = (chaves, atuais, nivel) => {
    const out = {};
    (chaves || []).forEach((k) => { out[k] = Math.max(nivel, Number((atuais || {})[k]) || 0); });
    return out;
  };
  const lista = (k) => (escolha && Array.isArray(escolha[k]) ? escolha[k] : null);
  return {
    ...ficha,
    magias: todas(lista('magias') || c.magias, ficha.magias, ARENA_PASSOS_MAGIA),
    tecnicas: todas(lista('tecnicas') || c.tecnicas, ficha.tecnicas, estagio),
    habilidades: lista('habilidades') ? todas(lista('habilidades'), ficha.habilidades, estagio)
      : { ...(ficha.habilidades || {}), ...todas(c.habilidades, ficha.habilidades, estagio) },
    grupos_armas: { ...(ficha.grupos_armas || {}), ...todas(ARENA_GRUPOS_ARMA, ficha.grupos_armas, estagio) },
  };
}
/* A arma de cada mão e o conjunto de armadura escolhidos na montagem.
   `equip`: { mao_d, mao_e, conjunto } — vazio = o da ficha; conjunto
   'nenhuma' = sem armadura. O que estava na mão ou no corpo sai de lá (fica na
   ficha de arena, desequipado) e a peça escolhida entra como instância própria. */
function comEquipamentoDeArena(ficha, equip, itensBySlug) {
  const e = equip || {};
  if (!ficha || (!e.mao_d && !e.mao_e && !e.conjunto)) return ficha;
  const cat = itensBySlug || {};
  let itens = ((ficha.inventario && ficha.inventario.itens) || []).slice();
  const soltar = (pred) => { itens = itens.map((it) => (it && it.equipado && pred(it) ? { ...it, equipado: false, slot: null } : it)); };
  const por = (slug, slot) => { itens.push({ instanceId: 'arena-' + slot + '-' + slug, slug, quantidade: 1, equipado: true, slot, containerId: null, observacao: null }); };
  const duasMaos = (slug) => !!slug && Number((cat[slug] || {}).maos_outras) === 2;
  const direita = e.mao_d && cat[e.mao_d] ? e.mao_d : null;
  // A de duas mãos ocupa as duas: a escolha da outra mão não vale.
  const esquerda = !duasMaos(direita) && e.mao_e && cat[e.mao_e] ? e.mao_e : null;
  if (direita) { soltar((it) => it.slot === 'mao_d' || (duasMaos(direita) && it.slot === 'mao_e')); por(direita, 'mao_d'); }
  if (esquerda) {
    soltar((it) => it.slot === 'mao_e' || (it.slot === 'mao_d' && duasMaos(it.slug) && !direita));
    por(esquerda, duasMaos(esquerda) && !direita ? 'mao_d' : 'mao_e');
  }
  if (e.conjunto) {
    soltar((it) => (cat[it.slug] || {}).categoria_equip === 'armadura');
    if (e.conjunto !== 'nenhuma') {
      Object.values(cat).filter((c) => c && c.categoria_equip === 'armadura' && c.conjunto === e.conjunto && c.slot_equip)
        .forEach((c) => por(c.slug, c.slot_equip));
    }
  }
  return { ...ficha, inventario: { ...(ficha.inventario || {}), itens } };
}
// As duas juntas: é o que a montagem e a tela da luta chamam.
function fichaDeArena(ficha, cat, equip) {
  return comEquipamentoDeArena(fichaLiberadaNaArena(ficha, cat, equip), equip, cat && cat.itensBySlug);
}
/* O catálogo que a ficha de arena precisa: as chaves de magias, técnicas e
   habilidades e os itens por slug. */
async function catalogoDaArena(magias) {
  const [tRes, hRes, iRes] = await Promise.all([
    supabaseClient.from('tecnicas').select('key'),
    supabaseClient.from('habilidades').select('key'),
    typeof window.fetchCatalogoCompleto === 'function' ? window.fetchCatalogoCompleto() : Promise.resolve({ data: [] }),
  ]);
  const itensBySlug = {};
  ((iRes && iRes.data) || []).forEach((it) => { itensBySlug[it.slug] = it; });
  return {
    magias: (magias || []).map((m) => m.key),
    tecnicas: ((tRes && tRes.data) || []).map((t) => t.key),
    habilidades: ((hRes && hRes.data) || []).map((h) => h.key),
    itensBySlug,
  };
}

/* Monta a arena e grava a linha já ATIVA: iniciativa (um d10 por personagem,
   como o jogador rola na montagem), os snapshots em forma, a ordem e a vez de
   quem abre a rodada. Os obstáculos o ConduzirBatalhaView sorteia ao abrir. */
async function criarArena({ historia, eu, escolhas, fichas, equip = null, inimigos = null, criaturas = null }) {
  const MB = window.MotorBatalha || {};
  const crus = participantesDaArena(eu, escolhas, fichas, inimigos, criaturas);
  const d10 = () => 1 + Math.floor(Math.random() * 10);
  // Um d10 por personagem e um por TIPO de criatura (em duas passadas: os ids não se misturam).
  const rolar = typeof MB.rolarIniciativaDosInimigos === 'function' ? MB.rolarIniciativaDosInimigos : null;
  const comIniciativa = rolar
    ? rolar(rolar(crus, d10, (p) => !!p && p.tipo === 'pj'), d10, (p) => !!p && p.tipo === 'criatura')
    : crus;
  const { data: mags } = await supabaseClient.from('magias').select('*');
  const magiasByKey = {};
  (mags || []).forEach((m) => { magiasByKey[m.key] = m; });
  const dataJogo = (historia && historia.data_jogo_atual) || null;
  // A ficha de arena de cada um (05/12/2026); a escolha de equipamento é só do jogador.
  const catArena = await catalogoDaArena(mags);
  const ehEu = (f) => !!f && String(f.id) === String(eu.id);
  const fichasDeArena = (fichas || []).map((f) => fichaDeArena(f, catArena, ehEu(f) ? equip : null));
  const snaps0 = await window.montarSnapshots(comIniciativa, {}, magiasByKey, dataJogo, { pjs: fichasDeArena, emForma: true });
  /* O snapshot do personagem é montado do zero e não traz `auto` nem `lado`
     (o Mestre os liga depois, na mesa): a arena os devolve aqui. */
  const snaps = snaps0.map((s) => {
    const cru = crus.find((c) => (c.inst_id ? c.inst_id === s.inst_id : (c.tipo === s.tipo && String(c.ref_id) === String(s.ref_id))));
    if (!cru) return s;
    if (s.tipo === 'criatura') return { ...s, auto: true, lado: 'inimigos', pos: s.pos || cru.pos };
    // A escolha viaja no participante: a tela da luta refaz a ficha ao recarregar.
    const meu = s.tipo === 'pj' && String(s.ref_id) === String(eu.id) && equip;
    return { ...s, auto: cru.auto, lado: cru.lado, ...(meu ? { arena_equip: equip } : {}) };
  });
  let ordenados = typeof MB.ordenarIniciativaEfetiva === 'function' ? MB.ordenarIniciativaEfetiva(snaps) : snaps;
  const primeiro = [...ordenados].sort((a, b) => a.ordem - b.ordem).find((p) => p.status === 'ativo');
  ordenados = ordenados.map((p) => ({ ...p, atual: !!(primeiro && p.inst_id === primeiro.inst_id) }));
  const { data, error } = await supabaseClient.from('batalhas').insert({
    historia_id: historia.id,
    estado: 'ativa',
    rodada: 1,
    participantes: ordenados,
    treinamento: true,
    arena: true,
  }).select('*').single();
  if (error) throw error;
  return data;
}

/* O estágio pela experiência, como a ficha (calcEstagio, 01-core/game-data). */
function estagioDaFicha(f) {
  const calc = window.calcEstagio;
  return f && typeof calc === 'function' ? calc(f.experiencia || 0) : '—';
}

/* O retrato pequeno da linha: a foto, ou a inicial. */
function ArenaRetrato({ ficha }) {
  const nome = nomeDaFicha(ficha);
  return ficha && ficha.foto_url
    ? <img className="arena-retrato" src={ficha.foto_url} alt="" loading="lazy" />
    : <span className="arena-retrato is-vazio" aria-hidden="true">{(nome || '?').slice(0, 1)}</span>;
}

function ArenaView({ lang, currentUserId, historiaId, pj }) {
  const isEn = lang === 'en';
  const [historia, setHistoria] = useStateArena(null);
  const [fichas, setFichas] = useStateArena(null);
  const [arena, setArena] = useStateArena(undefined);   // undefined = carregando; null = nenhuma
  const [escolhas, setEscolhas] = useStateArena({});
  /* A armadura do personagem do jogador na arena ('' = a da ficha). SEM OS
     SELETORES DE ARMA E DE HABILIDADES (28/12/2026, usuário: "Não precisa de
     seletor de habilidades e do seletor de armas"): as mãos seguem a ficha e
     todas as habilidades vão liberadas. */
  const [equipArena, setEquipArena] = useStateArena({ conjunto: '' });
  // As técnicas e as magias da arena (09/12/2026): null = as do personagem.
  const [poderes, setPoderes] = useStateArena({ tecnicas: null, magias: null });
  const [poderesCat, setPoderesCat] = useStateArena({ tecnicas: [], magias: [] });
  // Os orcs e goblins do bestiário e quantos de cada entram (28/12/2026).
  const [ferasCat, setFerasCat] = useStateArena([]);
  const [inimigos, setInimigos] = useStateArena({});
  const [criando, setCriando] = useStateArena(false);
  const [erro, setErro] = useStateArena(null);
  const [acoesTopo, setAcoesTopo] = useStateArena(null);
  const [, setRolagemPendente] = useStateArena(false);   // a tela de condução avisa; a arena não trava nada por ela

  const carregar = useCallbackArena(async () => {
    if (!pj || !currentUserId) { setArena(null); return; }
    setErro(null);
    // A mesa: a ativa; sem ela, a primeira em que o personagem está.
    let hist = null;
    if (historiaId) {
      const { data } = await supabaseClient.from('historias').select('*').eq('id', historiaId).maybeSingle();
      hist = data || null;
    }
    if (!hist || !(hist.protagonista_ids || []).some((id) => String(id) === String(pj.id))) {
      const { data } = await supabaseClient.from('historias').select('*').contains('protagonista_ids', [pj.id]).limit(1);
      hist = (data && data[0]) || hist;
    }
    setHistoria(hist);
    if (!hist) { setFichas([]); setArena(null); return; }
    const [fRes, aRes] = await Promise.all([
      supabaseClient.rpc('arena_personagens', { p_historia_id: hist.id }),
      supabaseClient.from('batalhas').select('*')
        .eq('historia_id', hist.id).eq('arena', true).eq('mestre_id', currentUserId)
        .in('estado', ['setup', 'ativa'])
        .order('created_at', { ascending: false }).limit(1),
    ]);
    if (fRes.error) setErro(fRes.error.message);
    setFichas(fRes.data || []);
    setArena((aRes.data && aRes.data[0]) || null);
  }, [historiaId, pj && pj.id, currentUserId]);

  useEffectArena(() => { carregar(); }, [carregar]);
  useEffectArena(() => {
    let vivo = true;
    Promise.all([...['tecnicas', 'magias'].map((t) => supabaseClient.from(t).select('key, nome')),
      supabaseClient.from('criaturas').select('id, nome, tipo, subtipo')])
      .then(([t, m, c]) => {
        if (!vivo) return;
        setPoderesCat({ tecnicas: (t && t.data) || [], magias: (m && m.data) || [] });
        setFerasCat(((c && c.data) || []).filter(ehInimigoDeArena)
          .sort((a, b) => String(a.subtipo).localeCompare(String(b.subtipo)) || String(a.nome).localeCompare(String(b.nome))));
      })
      .catch(() => {});
    return () => { vivo = false; };
  }, []);
  // As que o personagem já tem (valor acima de 0 na ficha).
  const minhas = (tipo) => {
    const eu = (fichas || []).find((f) => pj && String(f.id) === String(pj.id)) || pj || {};
    return Object.entries(eu[tipo] || {}).filter(([, v]) => Number(v) > 0).map(([k]) => k);
  };
  const poderesDe = (tipo) => (poderes[tipo] != null ? poderes[tipo] : minhas(tipo));

  const entrar = async () => {
    if (criando || !historia || !fichas) return;
    setCriando(true); setErro(null);
    try {
      const eu = fichas.find((f) => String(f.id) === String(pj.id)) || pj;
      const equip = { conjunto: equipArena.conjunto || null, tecnicas: poderesDe('tecnicas'), magias: poderesDe('magias') };
      const nova = await criarArena({ historia, eu, escolhas, fichas, equip, inimigos, criaturas: ferasCat });
      setEscolhas({}); setInimigos({});
      setArena(nova);
    } catch (e) {
      setErro((e && e.message) || String(e));
    } finally {
      setCriando(false);
    }
  };

  /* ── A LUTA ─────────────────────────────────────────────────────────── */
  if (arena) {
    const Conduzir = window.ConduzirBatalhaView;
    return (
      <div className="fp-page">
        <div className="fp-card batalha-mng-page arena-luta">
          <div className="cartoes-barra batalha-trilho">
            <span id="batalha-rodada-vaga" className="batalha-rodada-vaga" />
            <div className="best-header-acoes" role="toolbar" aria-label="Arena">
              {acoesTopo}
            </div>
          </div>
          <div className="batalha-mng-page-body">
            {erro && <div className="err-msg">{erro}</div>}
            {Conduzir && (
              <Conduzir
                key={arena.id}
                batalha={arena}
                historia={historia}
                personagens={fichas || []}
                criaturas={[]}
                lang={lang}
                onVoltar={() => { setAcoesTopo(null); setArena(null); carregar(); }}
                onAtualizado={() => {}}
                onHeaderActionsChange={setAcoesTopo}
                onRolagemPendenteChange={setRolagemPendente}
              />
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ── A MONTAGEM ─────────────────────────────────────────────────────── */
  const carregando = arena === undefined || (pj && fichas === null);
  const colegas = (fichas || []).filter((f) => pj && String(f.id) !== String(pj.id))
    .sort((a, b) => nomeDaFicha(a).localeCompare(nomeDaFicha(b)));
  const { contra } = contagemDaArena(escolhas, inimigos);
  const motivo = !pj
    ? (isEn ? 'Choose a character to enter the arena.' : 'Escolha um personagem para entrar na arena.')
    : contra === 0
      ? (isEn ? 'Choose at least one opponent.' : 'Escolha ao menos um oponente.')
      : null;
  const escolher = (id, v) => setEscolhas((m) => ({ ...m, [id]: v }));
  const SelectArena = window.SelectPill;
  const daFicha = { value: '', label: isEn ? 'From the sheet' : 'A da ficha' };
  /* SÓ AS TRÊS LIVRES (28/12/2026, usuário: "As opções de armadura devem ser
     leve, médio ou pesada livre"): os conjuntos leve-livre, media-livre e
     pesada-livre do catálogo, no lugar da lista de todos os conjuntos. */
  const opcoesArmadura = [daFicha, { value: 'nenhuma', label: isEn ? 'No armor' : 'Sem armadura' },
    { value: 'leve-livre', label: isEn ? 'Light' : 'Leve' },
    { value: 'media-livre', label: isEn ? 'Medium' : 'Média' },
    { value: 'pesada-livre', label: isEn ? 'Heavy' : 'Pesada' }];
  const mudarEquip = (campo, v) => setEquipArena((e) => ({ ...e, [campo]: v }));
  const porInimigo = (id, delta) => setInimigos((m) => ({ ...m,
    [id]: Math.max(0, Math.min(ARENA_MAX_POR_INIMIGO, (Number(m[id]) || 0) + delta)) }));

  return (
    <div className="fp-page">
      <div className="fp-card arena-pagina">
        {!pj ? (
          <p className="arena-aviso">{motivo}</p>
        ) : carregando ? (
          <p className="arena-aviso">{isEn ? 'Loading the table…' : 'Carregando a mesa…'}</p>
        ) : (
          <>
            <div className="mn-passe arena-passe">
              <div className="mn-celula">
                <span className="mn-rotulo">{isEn ? 'You fight as' : 'Você luta com'}</span>
                <span className="mn-celula-valor">{nomeDaFicha(pj)}</span>
              </div>
            </div>

            {/* O EQUIPAMENTO DA ARENA (05/12/2026): qualquer arma e armadura do
                catálogo, só para testar; e todos lutam com tudo liberado. */}
            {SelectArena && (
              <div className="arena-equip" role="group" aria-label={isEn ? 'Your gear in the arena' : 'Seu equipamento na arena'}>
                <SelectArena label={isEn ? 'Armor' : 'Armadura'} options={opcoesArmadura} value={equipArena.conjunto}
                  onChange={(v) => mudarEquip('conjunto', v)} disabled={criando} />
                {/* As do personagem vêm marcadas e primeiro; as outras, depois (09/12/2026). */}
                {window.SelectPillMulti && [['tecnicas', 'Técnicas', 'Techniques'], ['magias', 'Magias', 'Spells']].map(([tipo, pt, ing]) => {
                  const suas = new Set(minhas(tipo));
                  const opcoes = [...(poderesCat[tipo] || [])]
                    .sort((a, b) => (suas.has(a.key) ? 0 : 1) - (suas.has(b.key) ? 0 : 1) || String(a.nome).localeCompare(String(b.nome)))
                    .map((x) => ({ value: x.key, label: x.nome }));
                  return <window.SelectPillMulti key={tipo} busca label={isEn ? ing : pt} options={opcoes} values={poderesDe(tipo)}
                    placeholder={isEn ? 'None' : 'Nenhuma'} disabled={criando}
                    onChange={(vs) => setPoderes((p) => ({ ...p, [tipo]: vs }))} />;
                })}
              </div>
            )}

            {colegas.length > 0 && (
              <div className="mn-quadro">
                <div className="mn-quadro-grupo" role="table" aria-label={isEn ? 'Characters at the table' : 'Personagens da mesa'}>
                  <div className="mn-quadro-cabeca arena-linha arena-cabeca" role="row">
                    <span className="mn-rotulo" role="columnheader">{isEn ? 'Characters at the table' : 'Personagens da mesa'}</span>
                    <span className="mn-rotulo arena-num" role="columnheader">{isEn ? 'Stage' : 'Estágio'}</span>
                    <span className="mn-rotulo arena-col-escolha" role="columnheader">{isEn ? 'In the arena' : 'Na arena'}</span>
                  </div>
                  {colegas.map((f) => {
                    const atual = escolhas[f.id] || 'fora';
                    return (
                      <div key={f.id} className={'mn-quadro-linha arena-linha' + (atual !== 'fora' ? ' is-dentro' : '')} role="row">
                        <div className="arena-quem" role="cell">
                          <ArenaRetrato ficha={f} />
                          <span className="arena-quem-texto">
                            <span className="arena-nome">{nomeDaFicha(f)}</span>
                          </span>
                        </div>
                        <span className="mn-quadro-num arena-num" role="cell">{estagioDaFicha(f)}</span>
                        <div className="fp-pop-stepper estoque-sim-nao cfg-pilula arena-escolha" role="radiogroup"
                          aria-label={(isEn ? 'Arena for ' : 'Arena de ') + nomeDaFicha(f)}>
                          {ARENA_ESCOLHAS.map((o) => (
                            <button key={o.id} type="button" role="radio" aria-checked={atual === o.id}
                              className={'estoque-sim-nao-op' + (atual === o.id ? ' is-on' : '')}
                              disabled={criando}
                              onClick={() => escolher(f.id, o.id)}>
                              {isEn ? o.en : o.pt}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* OS INIMIGOS DO BESTIÁRIO (28/12/2026): orcs e goblins, de 0 a 5 de cada. */}
            {ferasCat.length > 0 && (
              <div className="mn-quadro">
                <div className="mn-quadro-grupo" role="table" aria-label={isEn ? 'Enemies' : 'Inimigos'}>
                  <div className="mn-quadro-cabeca arena-linha arena-cabeca" role="row">
                    <span className="mn-rotulo" role="columnheader">{isEn ? 'Enemies' : 'Inimigos'}</span>
                    <span className="mn-rotulo arena-num" role="columnheader" />
                    <span className="mn-rotulo arena-col-escolha" role="columnheader">{isEn ? 'How many' : 'Quantos'}</span>
                  </div>
                  {ferasCat.map((c) => {
                    const q = Number(inimigos[c.id]) || 0;
                    return (
                      <div key={c.id} className={'mn-quadro-linha arena-linha' + (q > 0 ? ' is-dentro' : '')} role="row">
                        <div className="arena-quem" role="cell">
                          <span className="arena-quem-texto"><span className="arena-nome">{c.nome}</span></span>
                        </div>
                        <span className="arena-num" role="cell" />
                        <span className="fp-pop-stepper arena-quantos" role="group" aria-label={(isEn ? 'How many of ' : 'Quantos de ') + c.nome}>
                          <button type="button" className="fp-step-btn" aria-label="-" disabled={criando || q <= 0} onClick={() => porInimigo(c.id, -1)}>
                            <i className="ti ti-minus" aria-hidden="true" />
                          </button>
                          <span className="fp-pop-stepper-label">{q}</span>
                          <button type="button" className="fp-step-btn" aria-label="+" disabled={criando || q >= ARENA_MAX_POR_INIMIGO} onClick={() => porInimigo(c.id, 1)}>
                            <i className="ti ti-plus" aria-hidden="true" />
                          </button>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {erro && <p className="arena-aviso is-erro" role="alert">{erro}</p>}

            <div className="arena-rodape">
              <div className="arena-entrar">
                {motivo && <span className="arena-motivo" role="status">{motivo}</span>}
                <button type="button" className="btn-primary" disabled={!!motivo || criando}
                  onClick={entrar}>
                  <i className="ti ti-trophy" aria-hidden="true" />
                  {criando ? (isEn ? 'Preparing…' : 'Preparando…') : (isEn ? 'Enter the arena' : 'Entrar na arena')}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

Object.assign(window, {
  ArenaView,
  // Puras, para arena.test.js.
  participantesDaArena, contagemDaArena, casaDeArena, ARENA_ESCOLHAS, ehInimigoDeArena, ARENA_MAX_POR_INIMIGO,
  fichaLiberadaNaArena, comEquipamentoDeArena, fichaDeArena, catalogoDaArena,
});
