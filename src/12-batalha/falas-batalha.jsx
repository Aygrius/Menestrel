/* ============================================================
   falas-batalha.jsx — o que os combatentes do Mestre gritam na luta
   ============================================================
   29/11/2026, usuário: "Adicione, 1 vez a cada 3 rodadas, uma mensagem na
   notificação com uma mensagem dos combatentes em batalha, seja dos aliados
   ou dos inimigos, controlados pelo mestre. Por exemplo: 'Eu matarei todos
   vocês, vermes!'"

   Na virada para as rodadas 3, 6, 9… um combatente do Mestre (criatura sem
   dono entre os jogadores, de pé) diz uma frase. A frase depende do lado e de
   como ele está: inteiro ou ferido (menos da metade da energia física). Bicho
   não fala: o animal ganha um gesto narrado no lugar da fala.

   falaDaRodada(participantes, rodada, aleatorio) é pura e devolve
   { quem, texto, inst_id } ou null. anunciarFalaDaRodada grava na mesa.
   ============================================================ */
const FALA_A_CADA = 3;

const FALAS = {
  inimigo: [
    'Eu matarei todos vocês, vermes!',
    'Vocês vieram longe demais para morrer aqui.',
    'Seus ossos vão enfeitar a minha porta!',
    'Ajoelhem-se, e talvez eu seja rápido.',
    'Ninguém vai cantar sobre vocês.',
    'Mais um passo e eu arranco o seu coração.',
    'Corram enquanto ainda têm pernas!',
    'Eu já comi gente mais valente que vocês.',
    'Hoje a terra bebe o sangue de vocês.',
    'Fracos. Todos fracos.',
  ],
  inimigo_ferido: [
    'Isso… isso não acaba assim!',
    'Vocês vão pagar por cada gota!',
    'Eu ainda estou de pé, malditos!',
    'Maldição… quem são vocês?',
    'Se eu cair, levo um de vocês comigo!',
  ],
  aliado: [
    'Avante! Eles não vão nos deter!',
    'Fiquem juntos e não recuem!',
    'Por Tagmar! Ataquem!',
    'Eu cubro o flanco, sigam em frente!',
    'Mais um empurrão e eles caem!',
    'Não deem espaço a eles!',
  ],
  aliado_ferido: [
    'Estou ferido, mas ainda luto!',
    'Alguém me cubra, só um instante!',
    'Não é nada… sigam lutando!',
    'Ainda tenho forças para mais um golpe!',
  ],
  animal: [
    '{nome} rosna e mostra os dentes.',
    '{nome} solta um urro que faz o chão tremer.',
    '{nome} bate as patas no chão, pronto para avançar.',
    '{nome} fareja o ar e encara a presa.',
  ],
  animal_ferido: [
    '{nome} gane de dor, mas não recua.',
    '{nome} lambe a ferida e rosna mais alto.',
  ],
};

function _ehDoMestre(p) {
  return !!p && p.tipo === 'criatura' && p.dono_pj == null && (p.status || 'ativo') === 'ativo'
    && !p.ausente && !p.fugiu && !p.montado_por;
}
function _ladoDaFala(p) {
  if (p.lado === 'aliados' || p.lado === 'inimigos') return p.lado;
  return p.dono_pj != null ? 'aliados' : 'inimigos';
}
function _ehAnimal(p) {
  return /^animal/i.test(String(p.raca || '')) || /^animal/i.test(String(p.tipo_criatura || ''));
}
function _ferido(p) {
  const max = Number(p.ef_max) || 0;
  return max > 0 && (Number(p.ef) || 0) < max / 2;
}

function falaDaRodada(participantes, rodada, aleatorio = Math.random) {
  const r = Number(rodada) || 0;
  if (r <= 0 || r % FALA_A_CADA !== 0) return null;
  const quem = (Array.isArray(participantes) ? participantes : []).filter(_ehDoMestre);
  if (!quem.length) return null;
  const p = quem[Math.floor(aleatorio() * quem.length) % quem.length];
  const ferido = _ferido(p);
  const nome = p.nome || '—';
  if (_ehAnimal(p)) {
    const banco = ferido ? FALAS.animal_ferido : FALAS.animal;
    const frase = banco[Math.floor(aleatorio() * banco.length) % banco.length];
    const t = frase.replace('{nome}', nome);
    return { quem: nome, inst_id: p.inst_id || null, texto: t, frase: t, gesto: true };
  }
  const lado = _ladoDaFala(p) === 'aliados' ? 'aliado' : 'inimigo';
  const banco = FALAS[ferido ? lado + '_ferido' : lado];
  const frase = banco[Math.floor(aleatorio() * banco.length) % banco.length];
  return { quem: nome, inst_id: p.inst_id || null, texto: `${nome}: “${frase}”`, frase, gesto: false };
}

/* Grava a fala na Central de Mensagens. Fogo e esquece: a fala é tempero,
   e falhar não pode atrapalhar a virada. */
function anunciarFalaDaRodada(historiaId, batalhaId, participantes, rodada) {
  if (!historiaId) return null;
  const fala = falaDaRodada(participantes, rodada);
  if (!fala) return null;
  const sb = (typeof supabaseClient !== 'undefined' ? supabaseClient : null) || window.supabaseClient;
  if (!sb || typeof sb.rpc !== 'function') return fala;
  Promise.resolve(sb.rpc('registrar_evento_mesa', {
    p_historia_id: historiaId, p_tipo: 'sistema', p_texto: fala.texto,
    // frase e gesto (30/11/2026): o balão no tabuleiro mostra só a frase, sem o nome.
    p_meta: { batalha_id: batalhaId, rodada, fala: true, icone: 'ti-message-circle', autor_inst_id: fala.inst_id,
      frase: fala.frase, gesto: !!fala.gesto },
  })).then((r) => { if (r && r.error) console.error('[batalha] fala da rodada falhou:', r.error); }).catch(() => null);
  return fala;
}

Object.assign(window, { falaDaRodada, anunciarFalaDaRodada, FALAS_DE_BATALHA: FALAS, FALA_A_CADA });
