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
function casaDeArena(lado, k) {
  const passo = Math.ceil(k / 2) * 3;
  const y = ARENA_MEIO_Y + (k % 2 === 1 ? -passo : passo);
  return { x: ARENA_X[lado] || ARENA_X.inimigos, y: Math.max(0, Math.min(42, y)) };
}

/* Os participantes da arena, ainda crus (antes de montarSnapshots): o
   personagem do jogador, sem automático, e cada colega escolhido, no
   automático e do lado escolhido. Pura — arena.test.js. */
function participantesDaArena(eu, escolhas, fichas) {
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
  return lista;
}

/* Quantos de cada lado, para o passe e para a trava de "Entrar". */
function contagemDaArena(escolhas) {
  const v = Object.values(escolhas || {});
  return { contra: v.filter((e) => e === 'contra').length, comigo: v.filter((e) => e === 'comigo').length };
}

/* Monta a arena e grava a linha já ATIVA: iniciativa (um d10 por personagem,
   como o jogador rola na montagem), os snapshots em forma, a ordem e a vez de
   quem abre a rodada. Os obstáculos o ConduzirBatalhaView sorteia ao abrir. */
async function criarArena({ historia, eu, escolhas, fichas }) {
  const MB = window.MotorBatalha || {};
  const crus = participantesDaArena(eu, escolhas, fichas);
  const d10 = () => 1 + Math.floor(Math.random() * 10);
  const comIniciativa = typeof MB.rolarIniciativaDosInimigos === 'function'
    ? MB.rolarIniciativaDosInimigos(crus, d10, (p) => !!p && p.tipo === 'pj')
    : crus;
  const { data: mags } = await supabaseClient.from('magias').select('*');
  const magiasByKey = {};
  (mags || []).forEach((m) => { magiasByKey[m.key] = m; });
  const dataJogo = (historia && historia.data_jogo_atual) || null;
  const snaps0 = await window.montarSnapshots(comIniciativa, {}, magiasByKey, dataJogo, { pjs: fichas, emForma: true });
  /* O snapshot do personagem é montado do zero e não traz `auto` nem `lado`
     (o Mestre os liga depois, na mesa): a arena os devolve aqui. */
  const snaps = snaps0.map((s) => {
    const cru = crus.find((c) => c.tipo === s.tipo && String(c.ref_id) === String(s.ref_id));
    return cru ? { ...s, auto: cru.auto, lado: cru.lado } : s;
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

  const entrar = async () => {
    if (criando || !historia || !fichas) return;
    setCriando(true); setErro(null);
    try {
      const eu = fichas.find((f) => String(f.id) === String(pj.id)) || pj;
      const nova = await criarArena({ historia, eu, escolhas, fichas });
      setEscolhas({});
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
  const { contra, comigo } = contagemDaArena(escolhas);
  const motivo = !pj
    ? (isEn ? 'Choose a character to enter the arena.' : 'Escolha um personagem para entrar na arena.')
    : contra === 0
      ? (isEn ? 'Choose at least one opponent.' : 'Escolha ao menos um oponente.')
      : null;
  const escolher = (id, v) => setEscolhas((m) => ({ ...m, [id]: v }));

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
              <div className="mn-celula">
                <span className="mn-rotulo">{isEn ? 'Against you' : 'Contra você'}</span>
                <span className={'mn-celula-valor' + (contra ? '' : ' mn-celula-valor--vazio')}>{contra}</span>
              </div>
              <div className="mn-celula">
                <span className="mn-rotulo">{isEn ? 'At your side' : 'Ao seu lado'}</span>
                <span className={'mn-celula-valor' + (comigo ? '' : ' mn-celula-valor--vazio')}>{comigo}</span>
              </div>
            </div>

            {colegas.length === 0 ? (
              <p className="arena-aviso">{isEn
                ? 'No other character is at this table yet. The arena needs someone to face.'
                : 'Nenhum outro personagem está nesta mesa. A arena precisa de alguém para enfrentar.'}</p>
            ) : (
              <div className="mn-quadro">
                <div className="mn-quadro-grupo" role="table" aria-label={isEn ? 'Characters at the table' : 'Personagens da mesa'}>
                  <div className="mn-quadro-cabeca arena-linha arena-cabeca" role="row">
                    <span className="mn-rotulo" role="columnheader">{isEn ? 'Characters at the table' : 'Personagens da mesa'}</span>
                    <span className="mn-rotulo arena-num" role="columnheader">{isEn ? 'Stage' : 'Estágio'}</span>
                    <span className="mn-rotulo arena-col-escolha" role="columnheader">{isEn ? 'In the arena' : 'Na arena'}</span>
                  </div>
                  {colegas.map((f) => {
                    const atual = escolhas[f.id] || 'fora';
                    const quem = [f.raca, f.profissao].filter(Boolean).join(' · ');
                    return (
                      <div key={f.id} className={'mn-quadro-linha arena-linha' + (atual !== 'fora' ? ' is-dentro' : '')} role="row">
                        <div className="arena-quem" role="cell">
                          <ArenaRetrato ficha={f} />
                          <span className="arena-quem-texto">
                            <span className="arena-nome">{nomeDaFicha(f)}</span>
                            {quem && <span className="arena-tipo">{quem}</span>}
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

            {erro && <p className="arena-aviso is-erro" role="alert">{erro}</p>}

            <div className="arena-rodape">
              <p className="arena-regra">{isEn
                ? 'Everyone enters at full strength, with no penalties. You control your character; the others fight on automatic. Nothing leaves the arena: no damage, effect, item or loot.'
                : 'Todos entram com as forças cheias e sem penalidades. Você controla o seu personagem; os outros lutam no automático. Nada sai da arena: nem dano, nem efeito, nem item ou espólio.'}</p>
              <div className="arena-entrar">
                {motivo && colegas.length > 0 && <span className="arena-motivo" role="status">{motivo}</span>}
                <button type="button" className="btn-primary" disabled={!!motivo || criando || colegas.length === 0}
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
  participantesDaArena, contagemDaArena, casaDeArena, ARENA_ESCOLHAS,
});
