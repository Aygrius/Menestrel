/* ============================================================
   PERSONAGENS — Fichas de personagem do Jogador + ações do Mestre
   ============================================================
   Aba "Personagens" do console, modal de exclusão e o wizard de
   criação/edição em múltiplos steps.

   ── Listagem ───────────────────────────────────────────────
   - PersonagensList        — orquestrador da aba (lista PJs do
                              user, ou todos se Mestre)
   - PersonagemCard         — card individual (o clique abre a ficha)
   - ConfirmarExclusaoModal — confirmação de delete

   ── Wizard de criação/edição (NovoPersonagemModal) ─────────
   - NovoPersonagemModal    — shell do wizard (header, body
                              scrollável, footer com nav entre steps)
   - StepIdentidade         — nome, raça, classe, etc
   - StepAtributos          — distribuição de pontos
   - StepHabilidades        — escolha de habilidades + qtd
   - AprimoramentoInline    — vagas de idioma/religião/arte/sabedoria, dentro da habilidade-mãe

   ── Helpers locais ─────────────────────────────────────────
   - temLevelUpPendente(p)  — detecta se PJ subiu de estágio e
                              ainda não viu (compara calcEstagio
                              com p.nivel_visto)

   Depende de:
   - React (useState/useEffect desestruturados)
   - supabaseClient (01-core/supabase.jsx)
   - GAME_DATA, calcEstagio (01-core/game-data.jsx)
   - Icon (ainda no app.jsx, runtime)

   Consumidores no app.jsx:
   - <PersonagensList /> — aba "Personagens" no AdminConsole
                           (tanto perfil Mestre quanto Jogador)

   Carregar depois de 01-core/ e antes do app.jsx.
   ============================================================ */



/* Snapshot da batalha que acabou de chegar é mais novo (ou igual) que o da
   tela? Outra batalha, ou sem uma das duas, conta como novo. (13/09/2026) */
function maisNovaOuIgual(nova, atual) {
  if (!nova || !atual || nova.id !== atual.id) return true;
  const tNova = Date.parse(nova.updated_at || '') || 0;
  const tAtual = Date.parse(atual.updated_at || '') || 0;
  return tNova >= tAtual;
}

/* ============================== FichaComBatalha — wrapper do jogador ==============================
   Envolve FichaPersonagem adicionando:
   1. Detecção de batalha ativa em que o PJ participa
   2. Botão "Batalha" vermelho antes das abas da ficha (injetado via posicionamento fixo)
   3. View de batalha do jogador com restrições (só age na vez do seu PJ)
   4. Mensagem "vez de X" quando não é a vez do PJ
*/
function FichaComBatalha({ ac, lang, currentUserId, pjAtivoId, onVoltar, onEditar, onExcluir, onEvoluir, abaPedida, abaToken, onAba,
  onCompanheiros, compPedidoId, compPedidoToken }) {
  const isEn = lang === 'en';
  const [batalhaAtiva, setBatalhaAtiva] = useState(null);   // { id, estado, participantes, historia_id, ... }
  const [viewBatalha, setViewBatalha] = useState(false);    // true = mostra tela de batalha
  const [carregando, setCarregando] = useState(true);
  /* A FICHA DO AMIGO (17/11/2026, usuário: "Vamos adicionar 'ver ficha' [...]
     apenas com amigos" — escolha: "Só a página Ficha"). O card do amigo
     (AmigosFab, 11-ficha) dispara `menestrel:ver-ficha-amigo`; a ficha dele
     toma o lugar da sua, só para leitura, até o "Voltar". O banco só entrega
     a linha com pacto selado (personagens_select_amigo). */
  const [amigoAberto, setAmigoAberto] = useState(null);
  useEffect(() => {
    const abrir = (e) => { const id = e && e.detail && e.detail.id; if (id && id !== pjAtivoId) setAmigoAberto(id); };
    // SEM O SISTEMA DE AMIGOS (06/12/2026, usuário: "Remove o sistema de amigos."): ninguém mais pede a ficha do amigo.
    return undefined;
  }, [pjAtivoId]);
  useEffect(() => { setAmigoAberto(null); }, [pjAtivoId, abaToken]);

  // Busca batalha ativa onde o PJ participa
  useEffect(() => {
    if (!pjAtivoId) return;
    let cancel = false;
    (async () => {
      setCarregando(true);
      // A montagem também (11/11/2026): é nela que o Jogador rola a iniciativa.
      const { data } = await supabaseClient
        .from('batalhas')
        .select('*')
        .in('estado', ['setup', 'ativa'])
        .order('created_at', { ascending: false });
      if (cancel) return;
      // A Arena (01/12/2026) é do dono dela: não puxa os outros jogadores.
      const batalhaDoJogador = (data || []).find((b) => !b.arena &&
        (b.participantes || []).some((p) => p.tipo === 'pj' && p.ref_id === pjAtivoId)
      );
      setBatalhaAtiva(batalhaDoJogador || null);
      setCarregando(false);
    })();

    // A busca do tempo real, que também roda a cada volta da rede ou da aba
    // (aoVoltar, 05/12/2026): sem ela, a tela ficava em "vez de X" e a mesa parava.
    const buscarBatalhaDoPj = async () => {
        const { data } = await supabaseClient
          .from('batalhas')
          .select('*')
          .in('estado', ['setup', 'ativa'])
          .order('created_at', { ascending: false });
        if (cancel) return;
        const b = (data || []).find((b2) => !b2.arena &&
          (b2.participantes || []).some((p) => p.tipo === 'pj' && p.ref_id === pjAtivoId)
        );
        /* Snapshot ATRASADO não substitui o novo (13/09/2026). Cada evento
           dispara uma busca; duas buscas quase juntas podem voltar fora de
           ordem, e a mais velha chegando por último trazia de volta uma
           rolagem já aplicada — o Adrian atacou duas vezes com o mesmo d20.
           updated_at vem do trigger trg_batalhas_touch. */
        setBatalhaAtiva((atual) => (maisNovaOuIgual(b, atual) ? (b || null) : atual));
        // Se a batalha encerrou, volta para a ficha
        if (!b && viewBatalha) setViewBatalha(false);
    };
    const pararDeVoltar = window.aoVoltar(buscarBatalhaDoPj);
    // Realtime: atualiza quando a batalha muda
    const channel = supabaseClient
      // Nome único por aba (14/11/2026, auditoria item 42): duas abas do mesmo PJ disputavam o canal.
      .channel('batalha_jogador_' + pjAtivoId + '_' + Math.random().toString(36).slice(2))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'batalhas' }, async (payload) => {
        // Filtra ANTES de consultar. Sem isto, QUALQUER ação em QUALQUER
        // batalha do sistema disparava um refetch em TODO jogador logado —
        // um combate movimentado de outra mesa custava uma query por jogador
        // por golpe. A linha do evento já traz `participantes`, então dá pra
        // decidir sem ir ao banco.
        //
        // Quando a lista não vem (DELETE com REPLICA IDENTITY só da PK, por
        // exemplo) o refetch acontece: não dá pra concluir que é irrelevante,
        // e sumir com a batalha da tela importa mais que a query extra.
        const linha = (payload && (payload.new || payload.old)) || null;
        if (linha && linha.arena) return;   // a Arena não é a batalha do jogador (01/12/2026)
        const lista = linha && linha.participantes;
        if (Array.isArray(lista)
            && !lista.some((p) => p.tipo === 'pj' && p.ref_id === pjAtivoId)) return;
        await buscarBatalhaDoPj();
      })
      .subscribe();

    return () => { cancel = true; pararDeVoltar(); supabaseClient.removeChannel(channel); };
  }, [pjAtivoId]);

  // View de batalha do jogador — delega pro motor da fase 12 (batalha.jsx),
  // onde o AcaoPanel e os helpers de combate vivem. Aqui só detectamos a
  // batalha ativa e repassamos o snapshot fresquinho (vindo do realtime).
  if (viewBatalha && batalhaAtiva) {
    /* NA MONTAGEM (11/11/2026): o Jogador rola o d10 da iniciativa extra do
       personagem — BatalhaPreparoJogador. Quando o Mestre inicia, o realtime
       traz a batalha ativa e esta mesma tela vira a da luta. */
    const Preparo = window.BatalhaPreparoJogador;
    if (batalhaAtiva.estado === 'setup' && Preparo) {
      return <Preparo batalha={batalhaAtiva} pjAtivoId={pjAtivoId} lang={lang} onVoltar={() => setViewBatalha(false)} />;
    }
    return (
      <BatalhaJogadorView
        batalha={batalhaAtiva}
        pjAtivoId={pjAtivoId}
        lang={lang}
        onVoltar={() => setViewBatalha(false)}
      />
    );
  }

  // Batalha — só quando há batalha ativa do PJ. A ficha desenha o ícone
  // (ti-sword, com tooltip) na fileira de abas, via `onBatalha` (27/09/2026).

  if (amigoAberto) {
    return (
      <FichaPersonagem key={'amigo:' + amigoAberto} ac={ac} lang={lang} currentUserId={currentUserId}
        pjAtivoId={amigoAberto} somenteLeitura onVoltar={() => setAmigoAberto(null)} />
    );
  }

  return (
    <FichaPersonagem
      ac={ac}
      lang={lang}
      currentUserId={currentUserId}
      pjAtivoId={pjAtivoId}
      onVoltar={onVoltar}

      onEditar={onEditar}
      onExcluir={onExcluir}
      onEvoluir={onEvoluir}
      /* A Batalha virou ícone (ti-sword) com tooltip na fileira da ficha
         (27/09/2026) — quem desenha é a própria ficha, que tem o tooltip. */
      onBatalha={(!carregando && batalhaAtiva) ? () => setViewBatalha(true) : null}
      abaPedida={abaPedida} abaToken={abaToken} onAba={onAba}
      onCompanheiros={onCompanheiros}
      compPedidoId={compPedidoId} compPedidoToken={compPedidoToken}
    />
  );
}



/* ============================== DarFichaModal (23/10/2026) ==============================
   O Mestre criou um personagem pelo + da lista: escolhe a qual jogador da
   mesa ele pertence. "Jogador da mesa" é o dono de algum personagem que já
   está nela. A RPC mestre_dar_personagem passa o dono e põe o personagem na
   mesa. O personagem já entrou na mesa ao ser criado; sem escolher ("Depois"),
   a ficha fica com o Mestre, dentro da mesa, para ser dada mais tarde. */
function jogadoresDaMesa(personagens, profilesMap, mestreId) {
  const vistos = new Map();
  (personagens || []).forEach((p) => {
    if (!p.user_id || p.user_id === mestreId || vistos.has(p.user_id)) return;
    vistos.set(p.user_id, { id: p.user_id, nome: profilesMap[p.user_id] || '—' });
  });
  return [...vistos.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

function DarFichaModal({ pj, historiaId, jogadores, lang, onClose, onDado }) {
  const en = lang === 'en';
  const [escolhido, setEscolhido] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(null);
  const nomePj = [pj.nome, pj.sobrenome].filter(Boolean).join(' ');
  const dar = async () => {
    if (!escolhido) return;
    setSalvando(true); setErro(null);
    const { data, error } = await supabaseClient.rpc('mestre_dar_personagem', {
      p_historia_id: historiaId, p_personagem_id: pj.id, p_jogador_id: escolhido,
    });
    setSalvando(false);
    if (error) { setErro(error.message); return; }
    if (data && data.ok === false) {
      setErro({
        jogador_fora_da_mesa: en ? 'This player is not at this table.' : 'Este jogador não está nesta mesa.',
        sem_permissao_historia: en ? 'You are not the Game Master of this table.' : 'Você não é o Mestre desta mesa.',
      }[data.motivo] || data.motivo);
      return;
    }
    onDado();
  };
  return (
    <ModalShell
      title={en ? `Give ${nomePj} to` : `Dar ${nomePj} para`}
      lang={lang} size="sm"
      onClose={onClose}
      onCancel={onClose}
      cancelLabel={en ? 'Later' : 'Depois'}
      onConfirm={dar}
      confirmLabel={en ? 'Give sheet' : 'Dar a ficha'}
      confirmDisabled={!escolhido || salvando}
    >
      {jogadores.length === 0 ? (
        <p className="dar-ficha-vazio">
          {en ? 'No player at this table yet. Invite one in Players.' : 'Ainda não há jogador nesta mesa. Convide em Jogadores.'}
        </p>
      ) : (
        <div className="dar-ficha-lista" role="radiogroup">
          {jogadores.map((j) => (
            <label key={j.id} className={'dar-ficha-op' + (escolhido === j.id ? ' is-on' : '')}>
              <input type="radio" name="dar-ficha" value={j.id} checked={escolhido === j.id} onChange={() => setEscolhido(j.id)} />
              <span>{j.nome}</span>
            </label>
          ))}
        </div>
      )}
      {erro && <div className="err-msg">{erro}</div>}
    </ModalShell>
  );
}

/* ============================== [14] PersonagensList: cards dos personagens do jogador ============================== */
// Detecta se o personagem subiu de estágio e ainda não foi "reconhecido" pelo jogador
function temLevelUpPendente(p) {
  const estagio = calcEstagio(p.experiencia || 0);
  const visto = p.nivel_visto || 1;
  return estagio > visto;
}

// ── PersonagensList ──────────────────────────────────────────────────────────
// Recebe `profile` ('master' | 'player') e `currentUserId` pra:
//   - 'player' → mostra só PJs do próprio user
//   - 'master' → mostra TODOS os PJs (RLS permite SELECT all)
//                e dá acesso a botões de Editar e Dar XP em qualquer um
/* `pjPedidoId`/`pjPedidoToken`/`onPersonagens` (26/10/2026, pedido do usuário):
   "Como mestre, os menus Ficha, Identificação, Conhecimento, etc viram um
   submenu em Personagens > Eco, etc." A barra lateral passou a listar os
   personagens da mesa e a abrir a ficha de um deles numa aba escolhida — então
   ela precisa SABER quem são (onPersonagens) e PODER abrir (pjPedido*). O
   estado continua aqui: quem manda na ficha aberta é esta lista, e a barra só
   pede. */
function PersonagensList({ ac, t, lang, profile = 'player', convidarPrimeiro = false, currentUserId, userProfile = null, mesaAtivaId = null, abrirNovoPersonagemRef, onDentroDeMenu, onFichaAberta, onNomePjAtivo, voltarToken = 0, abaFicha = null, abaToken = 0, onAbaFicha = null, sairToken = 0, sairTratado = null, onSairTratado = null, pjPedidoId = null, pjPedidoToken = 0, onPersonagens = null, novoPjToken = 0, onNovoPjTratado = null,
  acaoPjId = null, acaoPj = null, acaoPjToken = 0,
  onCompanheiros = null, compPedidoId = null, compPedidoToken = 0 }) {
  const isMaster = profile === 'master';
  const [modalOpen, setModalOpen] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [toEdit, setToEdit] = useState(null);
  // Aberto pelo Evoluir: o assistente só com Atributos e Armas (29/11/2026).
  const [evoluindo, setEvoluindo] = useState(false);
  const [convidarPj, setConvidarPj] = useState(null);
  /* NASCE COM O PEDIDO (03/12/2026, usuário: "Eu clico em um personagem e abre
     a ficha de outro"). Vindo de outra seção, o clique no menu pede o PJ e
     troca de página no mesmo instante: a lista monta já com o token novo, o
     efeito do pedido (pedidoVisto) o dá por visto, e o efeito "sem ficha
     aberta, abre o primeiro" abria o primeiro da mesa pelo nome. Começar com
     o id pedido fecha essa janela. */
  /* A FICHA ABERTA SOBREVIVE AO F5 (30/12/2026, usuário: "Quando estou na ficha
     de um personagem e dou F5, a tela muda para outro personagem. Torne isso
     persistente."). O Mestre não tem personagem ativo no banco: a ficha aberta
     era só estado, e a recarga caía no primeiro da mesa pelo nome. Agora o id
     fica no navegador (menestrel.fichaMestre); o pedido do menu vence, e um
     id que não é desta mesa é descartado quando a lista chega. */
  const fichaLembrada = useRef(null);
  const [fichaAbertoId, setFichaAbertoId] = useState(() => {
    if (!isMaster) return null;
    if (pjPedidoId != null) return pjPedidoId;
    try { const v = Number(localStorage.getItem('menestrel.fichaMestre')); if (v) { fichaLembrada.current = v; return v; } } catch (e) {}
    return null;
  });
  useEffect(() => {
    if (!isMaster || fichaAbertoId == null) return;
    try { localStorage.setItem('menestrel.fichaMestre', String(fichaAbertoId)); } catch (e) {}
  }, [isMaster, fichaAbertoId]);
  /* BUSCA E + NA LISTA (23/10/2026): "Adicione a barra de pesquisa e botão de
     + na página de personagens." O + do Jogador cria o personagem dele; o do
     Mestre cria e, ao salvar, pergunta a qual jogador da mesa dar a ficha
     ("o mestre pode dar a ficha para quem ele quiser que já está na mesa"). */
  const [busca, setBusca] = useState('');
  const [darFichaDe, setDarFichaDe] = useState(null);
  // A página do Jogador (17/11/2026): null = a do personagem ativo (ou a primeira).
  const [paginaPj, setPaginaPj] = useState(null);

// PJ ativo do jogador (lido do profile carregado pelo shell).
  // Setar local + persistir em profiles. Voltar pra lista é só setar null
  // localmente — o pj_ativo_id no banco mantém o último ativo.
  /* Começa na ficha do ativo (17/09/2026): "sempre que clicar no menu
     'personagens' vai entrar na ficha direto". O valor já vinha do
     pj_ativo_id; o que faltava era não perdê-lo quando o perfil chega depois
     do primeiro render — ver o efeito logo abaixo. Quem sai da ficha pelo
     botão Sair desativa, e aí cai na lista para escolher outro. */
  const [pjAtivoIdLocal, setPjAtivoIdLocal] = useState(
    !isMaster ? (userProfile?.pj_ativo_id || null) : null
  );

  // Fase 1 — leitura via React Query (hook-ponte). Mantém os nomes que o JSX
  // já consome. carregar() vira refetch().
  const { data: pjData, isLoading: pjLoading, error: pjError, refetch } =
    window.usePersonagensData(isMaster ? 'master' : 'player', currentUserId);
  // Mestre: mesaAtivaId (seletor do canto, vindo do shell) filtra a lista pra
  // mostrar só os personagens vinculados àquela história — sem isso, o Mestre
  // via PJs de TODAS as histórias misturados (bug reportado pelo usuário).
  // Sem mesaAtivaId (ex.: 0 ou 1 história só) mostra tudo, como antes.
  /* MEMOIZADA (27/10/2026) — e isto é correção de travamento, não de
     performance.

     Era um `.filter()` solto no corpo do render, logo um ARRAY NOVO a cada
     render. Lá embaixo há um efeito com `[personagens, …]` que entrega a
     lista ao shell (`onPersonagens` → `setPjsDaMesa`). Identidade nova a cada
     render significa efeito a cada render; o efeito grava no shell; o shell
     re-renderiza esta tela; nasce outro array. O laço fecha sozinho.

     "Quando eu clico na magia adestramento, a tela quebra" (usuário): o
     console acusava `Maximum update depth exceeded` aqui ANTES de acusar no
     bestiário — a janela da magia só foi o render que encontrou a pilha já
     estourada. E o `isMaster` do efeito explica por que só acontecia logado
     como Mestre. */
  const personagens = React.useMemo(() => (pjLoading ? null : (
    !isMaster || !mesaAtivaId
      ? (pjData?.personagens ?? [])
      : (pjData?.personagens ?? []).filter(
          (p) => (pjData?.historiaIdPorPersonagem?.[p.id]) === mesaAtivaId
        )
  )), [pjLoading, pjData, isMaster, mesaAtivaId]);
  /* Os cards acompanham o banco (24/09/2026): o relógio e o clima da mesa
     gravam nos PJs (desgaste, 10-shell) e a lista, em cache do React Query,
     seguia mostrando as barras velhas. Um evento por PJ chega junto quando o
     Mestre mexe na hora — o debounce junta tudo num refetch só. A RLS do
     realtime já limita os eventos às linhas que este usuário pode ler. */
  const idsDaLista = useMemo(
    () => new Set((pjData?.personagens ?? []).map((p) => String(p.id))),
    [pjData]
  );
  const idsDaListaRef = useRef(idsDaLista);
  idsDaListaRef.current = idsDaLista;
  useEffect(() => {
    if (!currentUserId || typeof supabaseClient.channel !== 'function') return undefined;
    let timer = null;
    const channel = supabaseClient
      .channel('cards_pjs_' + currentUserId + '_' + Math.random().toString(36).slice(2))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'personagens' }, (payload) => {
        const id = payload && payload.new && payload.new.id;
        if (id != null && !idsDaListaRef.current.has(String(id))) return;
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => { refetch(); }, 300);
      })
      .subscribe();
    return () => { if (timer) clearTimeout(timer); supabaseClient.removeChannel(channel); };
  }, [currentUserId]);
  const profilesMap = pjData?.profilesMap ?? {};
  const error = pjError ? pjError.message : null;
  // idsComMesa volta como array do cache; reconstrói o Set que o .has() espera.
  const idsComMesa = useMemo(
    () => new Set(pjData?.idsComMesa ?? []),
    [pjData]
  );

  /* A leitura de histórias pausadas saiu daqui em 17/09/2026. Ela servia ao
     selo "Pausada" do card e, depois, ao aviso do Mestre — os dois já foram.
     A pausa é assunto da ficha, que a lê de historiaPj e tranca o Jogador
     (11-ficha/ficha.jsx). Esta lista não precisa saber. */

  // "Novo personagem" só existe pro Jogador (Mestre não cria PJ pra si) e só
  // na view de lista — quando o Jogador já tem um PJ ativo, a tela mostra a
  // ficha em vez da lista, e criar um personagem novo não faz sentido nesse
  // contexto (mesmo padrão usado em "Nova história": o botão do pill do topo
  // só existe junto da tela que ele afeta).
  const dentroDeMenu = isMaster ? (fichaAbertoId != null) : (pjAtivoIdLocal != null);
  useEffect(() => {
    if (onDentroDeMenu) onDentroDeMenu(dentroDeMenu);
  }, [dentroDeMenu, onDentroDeMenu]);
  // Informa o AdminConsole quando a FichaPersonagem do Jogador está visível —
  // só então o RolagemLivreFab aparece. Mestre abrindo ficha alheia NÃO conta
  // (dado livre é vinculado ao PJ ativo do Jogador, não à conta/sessão).
  const fichaJogadorVisivel = !isMaster && pjAtivoIdLocal != null;
  useEffect(() => {
    if (onFichaAberta) onFichaAberta(fichaJogadorVisivel);
    return () => { if (onFichaAberta) onFichaAberta(false); };
  }, [fichaJogadorVisivel, onFichaAberta]);
  // Informa o nome do PJ ativo pro AdminConsole (usado na notificação de rolamento livre).
  // Resolvido a partir de personagens já carregados — sem fetch extra.
  useEffect(() => {
    if (!onNomePjAtivo) return;
    if (!fichaJogadorVisivel || !personagens) { onNomePjAtivo(null); return; }
    const pj = personagens.find((p) => p.id === pjAtivoIdLocal);
    onNomePjAtivo(pj ? pj.nome : null);
    return () => { onNomePjAtivo(null); };
  }, [fichaJogadorVisivel, pjAtivoIdLocal, personagens, onNomePjAtivo]);

  // Expõe abrir() via ref pro botão "Novo personagem" do pill do topo
  // (shell.jsx) acionar de fora — mesmo padrão de abrirNovaHistoriaRef em
  // historias.jsx. Respeita o limite do plano free aqui dentro.
  // No limite da conta (15/11/2026) o botão de fora também não abre o assistente:
  // o banco recusaria só no último passo. A frase do limite fica na página.
  const noLimitePjRef = React.useRef(false);
  useEffect(() => {
    if (abrirNovoPersonagemRef) {
      abrirNovoPersonagemRef.current = () => { if (!isMaster && !noLimitePjRef.current) setModalOpen(true); };
    }
  }, [abrirNovoPersonagemRef, isMaster]);
  /* "NOVO PERSONAGEM" NA LISTA DO MENU (02/12/2026, usuário: 'No menu
     "personagens" teremos o último menu com uma linha separadora "Novo
     personagem"'). O Mestre pede pelo menu (token, como os outros pedidos da
     barra); só com mesa escolhida e abaixo do limite da conta. */
  /* SEM A PÁGINA DE CARTÕES PARA O MESTRE (02/12/2026, usuário: "As vezes está
     aparecendo a tela antiga com os cards de personagens"). Sem ficha aberta
     (chegou sem escolher, fechou, excluiu), abre o primeiro da mesa pelo nome —
     a mesma ordem da lista Personagens do menu. */
  useEffect(() => {
    // A ficha lembrada do F5 só vale se o personagem é desta mesa.
    // Lista vazia ainda não é resposta: a carga pode não ter começado.
    if (isMaster && personagens && personagens.length && fichaLembrada.current != null) {
      const lembrada = fichaLembrada.current;
      fichaLembrada.current = null;
      if (fichaAbertoId === lembrada && !personagens.some((p) => p.id === lembrada)) { setFichaAbertoId(null); return; }
    }
    if (!isMaster || fichaAbertoId != null || !personagens || !personagens.length) return;
    const primeiro = [...personagens].sort((a, b) => String(a.nome || '').localeCompare(String(b.nome || ''), 'pt'))[0];
    setFichaAbertoId(primeiro.id);
  }, [isMaster, fichaAbertoId, personagens]);
  /* O pedido pode chegar ANTES de a lista montar (o Mestre estava na Cena):
     por isso a referência começa em 0 e a barra zera o token depois de
     atendido (onNovoPjTratado) — senão voltar à página reabriria o assistente. */
  const novoPjVisto = useRef(0);
  useEffect(() => {
    if (!novoPjToken || novoPjVisto.current === novoPjToken) return;
    novoPjVisto.current = novoPjToken;
    if (isMaster && mesaAtivaId && !noLimitePjRef.current) setModalOpen(true);
    if (onNovoPjTratado) onNovoPjTratado();
  }, [novoPjToken, isMaster, mesaAtivaId]);   // eslint-disable-line react-hooks/exhaustive-deps

  const persistirPjAtivo = async (novoId) => {
    if (isMaster || !currentUserId) return;
    const { error } = await supabaseClient
      .from('profiles')
      .update({ pj_ativo_id: novoId })
      .eq('id', currentUserId);
    if (error) console.error('[ficha] pj_ativo_id update failed:', error);
  };
  /* SELEÇÃO EXCLUSIVA — decisão do usuário, 12/09/2026.

     "Depois que um jogador selecionar o personagem, todos os demais menus
     serão seu ponto de vista [...]. Portanto, para selecionar outro
     personagem, será necessário desativar o personagem ativo."

     É consequência direta do ponto de vista: se magias, técnicas e criaturas
     passam a ser as que AQUELE personagem conhece (ver useConhecidoDoJogador),
     então trocar de personagem com um clique trocaria o mundo inteiro por
     baixo do jogador sem ele perceber. Desativar primeiro torna a troca um
     gesto consciente.

     `pjAtivoNoPerfil` é a verdade — o que o banco guarda e o que as outras
     telas leem. `pjAtivoIdLocal` continua sendo só navegação (qual ficha está
     aberta nesta tela). */
  const [pjAtivoNoPerfil, setPjAtivoNoPerfil] = useState(
    !isMaster ? (userProfile?.pj_ativo_id || null) : null
  );

  /* ESCOLHER É ENTRAR (17/09/2026): "remova o botão 'selecionar personagem',
     pois clicar na ficha já é selecionar ele". Escolher e abrir eram dois
     gestos — o clique no card ativava e devolvia o jogador à mesma lista, com
     um card agora marcado. Agora o clique faz as duas coisas, que é o que ele
     sempre quis dizer. `setPjAtivoIdLocal` já estava aqui; o que mudou foi o
     card, que não oferece mais o meio-caminho. */
  /* O PERFIL CHEGA DEPOIS DO PRIMEIRO RENDER. Os dois estados acima nascem de
     `userProfile?.pj_ativo_id`, que costuma ser null nessa primeira passada —
     e um initialState só roda uma vez. Sem este efeito, o jogador com PJ ativo
     caía na LISTA em vez de entrar na ficha, que é justamente o contrário do
     pedido de 17/09/2026.

     A ref guarda o último valor VINDO DO SERVIDOR: assim o efeito só age
     quando o servidor muda de ideia, e não desfaz um "Sair" local enquanto o
     prop ainda traz o id antigo. */
  const pjAtivoDoServidor = useRef(!isMaster ? (userProfile?.pj_ativo_id ?? undefined) : undefined);
  useEffect(() => {
    if (isMaster) return;
    const doServidor = userProfile?.pj_ativo_id ?? null;
    if (pjAtivoDoServidor.current === doServidor) return;
    pjAtivoDoServidor.current = doServidor;
    setPjAtivoNoPerfil(doServidor);
    setPjAtivoIdLocal(doServidor);
  }, [isMaster, userProfile?.pj_ativo_id]);

  /* O MENU É A SAÍDA DO MESTRE (17/09/2026): "o mestre ainda pode clicar no
     menu 'personagens' e voltar a seleção de personagens, não precisa do botão
     de voltar. Quem persiste no personagem escolhido é o jogador."

     `voltarToken` sobe a cada toque na barra lateral (ver o .mc-navitem em
     10-shell). Clicar na seção já aberta não rerenderizava nada — `setCurrentId`
     com o mesmo valor —, então o Mestre dentro de uma ficha não tinha como
     voltar. Agora o toque fecha a ficha aberta.

     Só do MESTRE: o PJ do Jogador persiste de propósito, e é por isso que a
     seção dele entra direto na ficha do ativo. Fechá-la a cada clique no menu
     desfaria o pedido anterior. O guard do primeiro render existe porque o
     token nasce em 0 e o efeito roda na montagem. */
  const tokenVisto = useRef(voltarToken);
  useEffect(() => {
    if (tokenVisto.current === voltarToken) return;
    tokenVisto.current = voltarToken;
    if (isMaster) setFichaAbertoId(null);
  }, [voltarToken, isMaster]);

  /* ── A BARRA LATERAL ABRE A FICHA (26/10/2026) ────────────────────────────
     O Mestre escolhe o personagem no submenu de Personagens, e não mais só na
     lista. Token, e não o id sozinho: pedir o MESMO personagem de novo (clicar
     "Eco › Ficha" estando já na ficha do Eco) tem de reabrir, e um id igual ao
     anterior não dispara efeito nenhum. */
  const pedidoVisto = useRef(pjPedidoToken);
  useEffect(() => {
    if (pedidoVisto.current === pjPedidoToken) return;
    pedidoVisto.current = pjPedidoToken;
    if (isMaster && pjPedidoId != null) setFichaAbertoId(pjPedidoId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pjPedidoToken]);

  /* ── EDITAR E EXCLUIR VÊM DO MENU (26/10/2026) ───────────────────────────
     "Os botões 'editar, excluir' também" devem ficar só na barra lateral
     (usuário). Os dois modais continuam aqui — é esta lista que tem o PJ
     inteiro, o refetch e a RPC de exclusão —, e a barra só pede. Token pelo
     mesmo motivo do `pjPedido`: pedir "Excluir" duas vezes no mesmo
     personagem precisa reabrir o modal fechado sem confirmar. */
  const acaoVista = useRef(acaoPjToken);
  useEffect(() => {
    if (acaoVista.current === acaoPjToken) return;
    acaoVista.current = acaoPjToken;
    if (!isMaster || !acaoPjId || !acaoPj) return;
    const alvo = (personagens || []).find((p) => p.id === acaoPjId);
    if (!alvo) return;
    if (acaoPj === 'editar') setToEdit(alvo);
    else if (acaoPj === 'excluir') setToDelete(alvo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acaoPjToken]);

  /* Quem são os personagens da mesa, para o submenu da barra. Só o nome e o
     id: a barra não precisa da linha inteira, e mandar o objeto cru faria o
     shell re-renderizar a cada refetch. */
  /* E o efeito só empurra o que MUDOU (27/10/2026). A memoização acima já
     fecha o laço, mas um efeito que grava estado do pai a cada disparo é uma
     arapuca armada: basta alguém trocar o useMemo por um filter de novo, ou
     o pai passar um `onPersonagens` novo a cada render, e o laço volta.

     A assinatura é o conteúdo que o shell de fato usa — id e nome. Igual, não
     grava; e o shell não re-renderiza à toa a cada refetch da lista. */
  const assinaturaPjs = React.useRef(null);
  useEffect(() => {
    if (!onPersonagens || !isMaster) return;
    const enxuta = (personagens || []).map((p) => ({
      id: p.id,
      nome: [p.nome, p.sobrenome].filter(Boolean).join(' ') || p.nome,
    }));
    const assinatura = enxuta.map((p) => p.id + ':' + p.nome).join('|');
    if (assinaturaPjs.current === assinatura) return;
    assinaturaPjs.current = assinatura;
    onPersonagens(enxuta);
  }, [personagens, onPersonagens, isMaster]);

  const ativarPj = async (pjId) => {
    // Com alguém ativo, ativar outro não faz nada: desative primeiro.
    if (pjAtivoNoPerfil && pjAtivoNoPerfil !== pjId) return;
    setPjAtivoNoPerfil(pjId);
    setPjAtivoIdLocal(pjId);
    await persistirPjAtivo(pjId);
  };

  /* Desativar: some o ponto de vista, e o jogador volta a poder escolher. As
     listas ficam vazias até ele escolher de novo — de propósito, porque o
     recorte da união de vários personagens não é de ninguém. */
  const desativarPj = async () => {
    setPjAtivoNoPerfil(null);
    setPjAtivoIdLocal(null);
    await persistirPjAtivo(null);
  };
  /* SAIR (17/09/2026): "adicionar um botão dentro da ficha, ao lado de loja,
     chamado 'sair' para escolher outro personagem."

     Sair DESATIVA. Antes isto era só navegação local — voltava à lista com o
     PJ ainda ativo, e como a seção "Personagens" agora entra direto na ficha
     do ativo, um voltar que não desativasse devolveria o jogador à ficha no
     clique seguinte: não haveria como trocar de personagem. Desativar é o que
     "escolher outro" pede, e é a mesma porta que o botão Desativar usava. */
  const voltarParaLista = async () => {
    await desativarPj();
  };
  /* TROCAR DE PERSONAGEM pelo seletor do topo da barra lateral (22/10/2026):
     o mesmo gesto do "Sair" da ficha — desativa e volta à lista para escolher.
     Guard da montagem como o voltarToken: o token nasce em 0. */
  /* PEDIDO DE FORA DA FICHA (01/12/2026, usuário: "Eu não estou conseguindo
     'trocar de personagem' com o modo jogador"). Da Mesa ou da Arena esta lista
     só monta DEPOIS do clique, e nascia com o token novo já "visto". O shell
     guarda o último pedido atendido (sairTratado): o que está acima dele é
     pendente, e a montagem o atende. */
  const sairVisto = useRef(sairTratado != null ? sairTratado : sairToken);
  useEffect(() => {
    if (sairVisto.current === sairToken) return;
    sairVisto.current = sairToken;
    if (typeof onSairTratado === 'function') onSairTratado(sairToken);
    if (!isMaster && pjAtivoIdLocal != null) voltarParaLista();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sairToken]);
  /* `trocarPjAtivo` SAIU em 12/09/2026. Trocava o PJ ativo direto, sem
     desativar — exatamente o que a regra nova proíbe. Estava morto (a ficha
     recebia o prop `onTrocar` e nunca o chamava), mas arma carregada na
     gaveta dispara sozinha um dia: a próxima pessoa a precisar de um
     "trocar" acharia esta função pronta e a usaria.

     Quem troca de personagem passa por desativarPj. */

  const confirmarExclusao = async () => {
    if (!toDelete) return;
    const id = toDelete.id;
    setToDelete(null);
    const { error } = await supabaseClient.from('personagens').delete().eq('id', id);
    if (error) {
      console.error('[personagens] delete falhou:', error);
      window.avisarNaTela((lang === 'en' ? 'The character was not deleted. ' : 'O personagem não foi excluído. ') + window.traduzirErro(error, lang === 'en'), 'erro');
      return; // ← faltava o return aqui também
    }
    // ← isso estava faltando:
    if (id === pjAtivoIdLocal) {
      setPjAtivoIdLocal(null);
      await persistirPjAtivo(null);
    }
    refetch();
  };

  // Havia aqui um confirmarExclusaoAtivo — exclusão a partir da própria ficha
  // do PJ ativo, que limpava o pj_ativo_id no banco depois de apagar. Saiu com
  // o botão Excluir da ficha do jogador (08/09/2026): Excluir virou exclusivo
  // do Mestre, que exclui pela lista/ficha dele por confirmarExclusao, e
  // ninguém mais chamava esta versão.

  if (personagens === null) {
    return <Carregando lang={lang} />;
  }
  if (error) {
    return (
      <div className="admin-error">
        <div className="err-msg">{error}</div>
        <div className="admin-error-hint">
          {lang === 'en'
            ? "Make sure the 'personagens' table exists in Supabase and policies are set."
            : "Confira se a tabela 'personagens' existe no Supabase e as policies estão criadas."}
        </div>
      </div>
    );
  }

  /* OS MODAIS DE CRIAR, NOS DOIS RAMOS (02/12/2026): sem a página de cartões,
     o Mestre cria pelo "Novo personagem" da lista suspensa do menu, com uma
     ficha aberta — o assistente e o "a quem dar a ficha" precisam existir
     também ali. */
  const modaisDeCriar = () => (
    <>
        {modalOpen && (
          <NovoPersonagemModal
            lang={lang}
            isMaster={isMaster}
            onClose={() => setModalOpen(false)}
            onSaved={(novoPj) => {
              setModalOpen(false);
              refetch();
              if (!novoPj) return;
              // Mestre: o personagem já entra na mesa (23/10/2026, "Sim, já entra
              // na mesa automaticamente") — a RPC com o próprio Mestre como dono
              // só o põe em protagonista_ids — e então pergunta a quem dar a ficha.
              // Jogador: o "entrar em uma mesa".
              if (isMaster) {
                supabaseClient.rpc('mestre_dar_personagem', {
                  p_historia_id: mesaAtivaId, p_personagem_id: novoPj.id, p_jogador_id: currentUserId,
                }).then(() => refetch());
                setDarFichaDe(novoPj);
                setFichaAbertoId(novoPj.id);   // a ficha nova na tela (02/12/2026): não há mais a página de cartões
              } else setConvidarPj(novoPj);
            }}
          />
        )}

        {darFichaDe && (
          <DarFichaModal
            pj={darFichaDe}
            historiaId={mesaAtivaId}
            jogadores={jogadoresDaMesa(personagens, profilesMap, currentUserId)}
            lang={lang}
            onClose={() => setDarFichaDe(null)}
            onDado={() => { setDarFichaDe(null); refetch(); }}
          />
        )}

    </>
  );

    // Mestre com ficha aberta → renderiza a ficha do PJ selecionado com permissão de editar vitalidade/condições.
  if (isMaster && fichaAbertoId != null) {
    const pjAberto = personagens.find((p) => p.id === fichaAbertoId) || null;
    return (
      <>
        <FichaPersonagem
          key={fichaAbertoId}
          ac={ac}
          lang={lang}
          currentUserId={currentUserId}
          pjAtivoId={fichaAbertoId}
          isMestre={true}
          onVoltar={() => setFichaAbertoId(null)}
          onEditar={pjAberto ? () => setToEdit(pjAberto) : undefined}
          onExcluir={pjAberto ? () => setToDelete(pjAberto) : undefined}
          onEvoluir={pjAberto && temLevelUpPendente(pjAberto) ? () => { setEvoluindo(true); setToEdit(pjAberto); } : null}
          /* A aba vem do submenu da barra (26/10/2026) e volta para ela: o
             trilho de abas do Mestre e o menu marcam a mesma página. */
          abaPedida={abaFicha} abaToken={abaToken} onAba={onAbaFicha}
          /* O submenu de Companheiros na barra (26/10/2026): a ficha relata
             quem são os bichos, a barra pede qual abrir. */
          onCompanheiros={onCompanheiros}
          compPedidoId={compPedidoId} compPedidoToken={compPedidoToken}
        />

        {toEdit && (
          <NovoPersonagemModal
            lang={lang}
            personagemExistente={toEdit}
            isMaster={isMaster}
            soEvolucao={evoluindo}
            onClose={() => { setToEdit(null); setEvoluindo(false); }}
            onSaved={() => { setToEdit(null); setEvoluindo(false); refetch(); }}
          />
        )}

        {toDelete && (
          <ConfirmarExclusaoModal
            personagem={toDelete}
            lang={lang}
            onCancel={() => setToDelete(null)}
            onConfirm={async () => {
              await confirmarExclusao();
              setFichaAbertoId(null);
            }}
          />
        )}
        {modaisDeCriar()}
      </>
    );
  }

  /* O Mestre sem ficha aberta: nada de cartões (02/12/2026). Com personagens, o
     efeito lá em cima já está abrindo o primeiro; sem nenhum, o aviso diz onde
     criar. Os modais de criar ficam montados (o "Novo personagem" do menu). */
  if (isMaster) {
    return (
      <div className="pjs">
        {personagens.length > 0
          ? <Carregando lang={lang} />
          : (
            <div className="best-empty">
              {lang === 'en'
                ? 'No characters at this table yet. Create one with "New character" in the Characters list of the menu.'
                : 'Nenhum personagem nesta mesa ainda. Crie um pelo "Novo personagem", na lista Personagens do menu.'}
            </div>
          )}
        {modaisDeCriar()}
      </div>
    );
  }

  // Jogador com PJ ativo → renderiza a ficha em vez da lista.
  //
  // Sem onEditar nem onExcluir: Editar e Excluir na ficha são só do Mestre
  // (o ramo isMaster acima passa os dois). Os botões só renderizam quando a
  // prop existe (11-ficha/ficha.jsx), então omitir já os esconde. O jogador
  // evolui pela seta do card, que abre o mesmo wizard — ver .pj-evoluiu em
  // PersonagemCard.
  //
  // Por isso aqui não há mais os modais de edição e de exclusão: nada neste
  // ramo consegue definir toEdit/toDelete, e a lista (onde a seta vive) só
  // aparece quando NÃO há PJ ativo, ou seja, os dois estados são exclusivos.
  if (!isMaster && pjAtivoIdLocal != null) {
    const pjAtivoObj = (personagens || []).find((x) => x.id === pjAtivoIdLocal) || null;
    return (
      <>
      <FichaComBatalha
        key={pjAtivoIdLocal}
        ac={ac}
        lang={lang}
        currentUserId={currentUserId}
        pjAtivoId={pjAtivoIdLocal}
        onVoltar={voltarParaLista}
        /* Evoluir no trilho da ficha (23/10/2026) — saiu do card. */
        onEvoluir={pjAtivoObj && temLevelUpPendente(pjAtivoObj) ? () => { setEvoluindo(true); setToEdit(pjAtivoObj); } : null}
        abaPedida={abaFicha} abaToken={abaToken} onAba={onAbaFicha}
        onCompanheiros={onCompanheiros}
        compPedidoId={compPedidoId} compPedidoToken={compPedidoToken}
      />
      {toEdit && (
        <NovoPersonagemModal
          lang={lang}
          personagemExistente={toEdit}
          isMaster={false}
          soEvolucao={evoluindo}
          onClose={() => { setToEdit(null); setEvoluindo(false); }}
          onSaved={() => { setToEdit(null); setEvoluindo(false); refetch(); }}
        />
      )}
      </>
    );
  }

  const semAcentoPj = (v) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const termoPj = semAcentoPj(busca.trim());
  const listaVisivel = !termoPj ? personagens : personagens.filter((p) =>
    semAcentoPj([p.nome, p.sobrenome, p.raca, p.profissao, isMaster ? profilesMap[p.user_id] : ''].join(' ')).includes(termoPj));
  /* O LIMITE DA CONTA (15/11/2026): Plebeu 1 personagem, Nobre 4 — contando os
     que existem, então excluir abre a vaga ("Um personagem só, mas se o
     personagem for excluído, ele poderá criar outro", usuário). O banco
     recusa igual (trg_limite_personagens); aqui o + some e a frase diz por quê. */
  const conta = (typeof window !== 'undefined' && window.contaDoUsuario) || null;
  const tetoPj = conta && conta.limites ? conta.limites.personagens : null;
  const meusPjs = (pjData?.personagens ?? []).filter((p) => !currentUserId || p.user_id === currentUserId).length;
  const noLimitePj = tetoPj != null && !pjLoading && meusPjs >= tetoPj;
  noLimitePjRef.current = noLimitePj;
  const avisoLimitePj = noLimitePj && typeof window.avisoLimitePersonagens === 'function'
    ? window.avisoLimitePersonagens(conta.efetiva, lang) : null;
  // O Mestre só cria com uma mesa escolhida: é a mesa que diz a quem dar a ficha.
  const podeCriarPj = (!isMaster || !!mesaAtivaId) && !noLimitePj;
  const BuscaENovo = window.BestBuscaENovo;

  /* O PRIMEIRO PERSONAGEM (15/11/2026). Usuário: "Para o jogador, na página
     'Ficha' quando não houver personagem criado, mostre um grande card ocupando
     a tela toda" e, no mesmo pedido, "será uma tela convidando o jogador a
     criar seu personagem". No lugar da lista vazia (só a busca e o +), o
     cartão inteiro com um convite e um botão, que abre o assistente. Só na
     Ficha (`convidarPrimeiro`): é a porta do Jogador. */
  const primeiroPj = convidarPrimeiro && !isMaster && personagens.length === 0;

  // O card de um personagem: na grade do Mestre ou na página do Jogador (extra.emPagina).
  const cardDoPersonagem = (p, extra = {}) => (
    <PersonagemCard
      key={p.id}
      p={p}
      isMaster={isMaster}
      isOwn={currentUserId && p.user_id === currentUserId}
      playerName={profilesMap[p.user_id] || '—'}
      semMesa={!isMaster && !idsComMesa.has(p.id)}

      onEntrarMesa={!isMaster ? () => setConvidarPj({ id: p.id, nome: p.nome, sobrenome: p.sobrenome }) : undefined}
      onEdit={() => setToEdit(p)}
      onDelete={() => setToDelete(p)}
      /* Ativo/inativo, o termo que o usuário pediu. O card do ativo
         mostra "Desativar"; os outros ficam bloqueados enquanto houver
         um ativo — e dizem por quê. */
      ativo={!isMaster && pjAtivoNoPerfil === p.id}
      bloqueadoPorOutroAtivo={!isMaster && !!pjAtivoNoPerfil && pjAtivoNoPerfil !== p.id}
      onAtivar={!isMaster ? () => ativarPj(p.id) : undefined}
      onDesativar={!isMaster && pjAtivoNoPerfil === p.id ? desativarPj : undefined}
      /* Voltar à ficha do ativo sem passar pela barra lateral: quem veio
         para a lista pelo "voltar" da ficha não tinha caminho de volta
         a partir do próprio card (o clique no ativo não faz nada). */
      onAbrir={!isMaster && pjAtivoNoPerfil === p.id ? () => setPjAtivoIdLocal(p.id) : undefined}
      ultimoCapitulo={!isMaster ? pjData?.ultimoCapituloPorPersonagem?.[p.id] : undefined}
      /* HISTÓRIA PAUSADA: o Mestre entra DIRETO (17/09/2026 — "não
         precisa de mostrar 'história pausada' para o mestre, na hora de
         entrar no personagem"). Ele é quem pausou a mesa e segue
         administrando-a; o aviso só o fazia confirmar o óbvio a cada
         ficha. Quem a pausa tranca é o Jogador, na própria ficha
         (11-ficha/ficha.jsx, tela "História pausada"). */
      onAbrirFicha={isMaster ? () => setFichaAbertoId(p.id) : undefined}
      /* Ficha ainda do Mestre (criada por ele e não dada): o botão
         "Dar a ficha" no cartão (23/10/2026). */
      onDarFicha={isMaster && mesaAtivaId && p.user_id === currentUserId ? () => setDarFichaDe(p) : undefined}
      emPagina={!!extra.emPagina}
      rodape={extra.rodape || null}
      lang={lang} />
  );

  return (
    <div className={'pjs' + (primeiroPj ? ' pjs-primeiro' : '')}>
      {primeiroPj && (
        <section className="hist-primeira pjs-primeiro-convite" aria-labelledby="pjs-primeiro-titulo">
          {window.SeloMenestrel && <window.SeloMenestrel size={56} />}
          <h2 id="pjs-primeiro-titulo" className="hist-primeira-titulo">{lang === 'en' ? 'Create your character' : 'Crie o seu personagem'}</h2>
          <p className="hist-primeira-texto">
            {lang === 'en'
              ? 'Every adventure in Tagmar starts with them. The wizard takes you through race, profession and attributes, and your character is born with the book of their profession.'
              : 'Toda aventura em Tagmar começa por ele. O assistente leva você pela raça, pela profissão e pelos atributos, e o personagem já nasce com o livro da sua profissão.'}
          </p>
          <button type="button" className="btn-primary" onClick={() => setModalOpen(true)}>
            <i className="ti ti-user-plus" aria-hidden="true" />
            {lang === 'en' ? 'Create character' : 'Criar personagem'}
          </button>
        </section>
      )}
      {!primeiroPj && isMaster && BuscaENovo && (
        <div className="cartoes-barra">
          <BuscaENovo
            ac={ac}
            placeholder={lang === 'en' ? 'Search' : 'Buscar'}
            query={busca}
            setQuery={(v) => { setBusca(v); setPaginaPj(null); }}
            podeCriar={podeCriarPj}
            onNovo={() => setModalOpen(true)}
            dicaNovo={lang === 'en' ? 'New character' : 'Novo personagem'} />
        </div>
      )}
      {!primeiroPj && isMaster && avisoLimitePj && <p className="pjs-limite">{avisoLimitePj}</p>}
      {isMaster && termoPj && listaVisivel.length === 0 && (
        <div className="best-empty">{lang === 'en' ? `No character matches "${busca.trim()}".` : `Nenhum personagem com "${busca.trim()}".`}</div>
      )}
      {/* A SELEÇÃO DE PERSONAGEM (28/12/2026, usuário: "Melhore a tela de trocar
          de personagem. Ela está com o layout antigo. Faça uma página nova de
          seleção de personagem"). SUPERA o card por página de 17/11/2026: os
          retratos ficam lado a lado no palco do Salão do Herói, o clique entra
          no personagem, e o último quadro cria um novo. O Mestre segue com a
          grade. */}
      {!primeiroPj && !isMaster && (
        <SelecaoDePersonagem
          lista={personagens} lang={lang} ativoId={pjAtivoNoPerfil}
          semMesaDe={(p) => !idsComMesa.has(p.id)}
          onEscolher={(p) => (pjAtivoNoPerfil === p.id ? setPjAtivoIdLocal(p.id) : ativarPj(p.id))}
          onEditar={(p) => setToEdit(p)} onExcluir={(p) => setToDelete(p)}
          onEntrarMesa={(p) => setConvidarPj({ id: p.id, nome: p.nome, sobrenome: p.sobrenome })}
          onNovo={podeCriarPj ? () => setModalOpen(true) : null} aviso={avisoLimitePj || null} />
      )}
      {!primeiroPj && isMaster && <div className="pjs-grid">
        {listaVisivel.map((p) => cardDoPersonagem(p))}
      </div>}

      {modaisDeCriar()}

      {convidarPj && (
        <AceitarConviteModal
          pj={convidarPj}
          t={t}
          lang={lang}
          onClose={() => setConvidarPj(null)}
          onAccepted={() => { refetch(); }}
        />
      )}

      {toEdit && (
        <NovoPersonagemModal
          lang={lang}
          personagemExistente={toEdit}
          isMaster={isMaster}
          soEvolucao={evoluindo}
          onClose={() => { setToEdit(null); setEvoluindo(false); }}
          onSaved={() => { setToEdit(null); setEvoluindo(false); refetch(); }}
        />
      )}

      {toDelete && (
        <ConfirmarExclusaoModal
          personagem={toDelete}
          lang={lang}
          onCancel={() => setToDelete(null)}
          onConfirm={confirmarExclusao}
        />
      )}

    </div>
  );
}

/* AS CONDIÇÕES SAÍRAM DO CARD em 17/09/2026: "Remova as informações de
   vitalidade 'insano', 'desonrado', etc." Elas continuam na ficha, que é onde
   se lê e se edita cada uma das oito; no card viravam uma faixa de rótulos
   narrativos competindo com o que o card existe para dizer. O que fica no
   canto direito do topo é o STATUS (abaixo), que é outra coisa. */

/* O CARD NÃO TEM MAIS TOOLTIP NENHUM (17/09/2026): "não precisa mostrar
   tooltip no card de personagens."

   Saíram os quatro — vitais, status, estágio e o motivo do card bloqueado — e
   com eles o PortalTooltip local, que existia só para escapar do transform do
   .pj-card-wrap (transform cria bloco de contenção para descendentes fixed, e
   era isso que deslocava o balão). A armadilha do transform continua descrita
   na regra de CSS, para quem puser o próximo fixed ali dentro.

   O que o tooltip dizia agora está escrito: os poços têm o nome por extenso,
   o status traz o nome ao lado do ícone, e o estágio vem depois do nome. */

/* ============================== Status do personagem no card ==============================
   "Quando eu disse sobre o status, eu digo o status que ficou de batalha:
    ferido, envenenado, desmaiado, morto, etc. E esta informação fica no lado
    direito no topo." (usuário, 17/09/2026)

   São DUAS famílias, com origens diferentes:

   • MORTO e DESMAIADO não são guardados em lugar nenhum — são LIDOS da
     vitalidade, exatamente como o motor de batalha faz ao montar o snapshot
     (montarSnapshots, 12-batalha/batalha.jsx): EF no piso é morto, EF zerada
     ou EH zerada é desmaiado. Por isso já funcionam aqui sem nada novo: quem
     persiste é a EF, e o status é consequência dela.

   • FERIDO, ENVENENADO, SANGRANDO, CAÍDO e os demais são efeitos temporários,
     e moram em estado_atual.status — mesma forma dos efeitos do participante
     de batalha: { id, nome, icone, rodadas_rest, efeito }.

   O ícone sai do mapa da própria batalha (ICONE_STATUS, pelo window: a fase 12
   carrega depois desta), para o mesmo status nunca ter dois desenhos. */
const EF_MORTE_CARD = -15;   // espelha EF_MORTE de 12-batalha/batalha.jsx

/* ============================== A seleção de personagem ==============================
   28/12/2026. Cada personagem é um retrato alto (2:3, o do Salão do Herói e o
   da Ficha): o nome em cima, raça e profissão embaixo. O retrato inteiro é o
   botão de entrar; editar, excluir e entrar numa mesa são ícones que aparecem
   com o mouse. Sem foto, vale o retrato do Salão para a raça, o gênero e a
   profissão; sem ele, a inicial. */
function SelecaoDePersonagem({ lista = [], lang = 'pt', ativoId = null, semMesaDe = () => false, onEscolher, onEditar, onExcluir, onEntrarMesa, onNovo = null, aviso = null }) {
  const en = lang === 'en';
  const [tip, abrirTip, fecharTip, manterTip] = useTooltip(60);
  const acao = (icone, rotulo, fn, perigo) => (
    <button type="button" className={'selpj-acao' + (perigo ? ' is-perigo' : '')} aria-label={rotulo}
      {...propsTip(abrirTip, fecharTip, rotulo)} onClick={(e) => { e.stopPropagation(); fecharTip(); fn(); }}>
      <i className={'ti ' + icone} aria-hidden="true" />
    </button>
  );
  return (
    <section className="selpj" aria-labelledby="selpj-titulo">
      <header className="selpj-cabeca">
        <h2 id="selpj-titulo" className="selpj-titulo">{en ? 'Choose your character' : 'Escolha o seu personagem'}</h2>
      </header>
      <div className="selpj-palco">
        <ul className="selpj-fila">
          {lista.map((p) => {
            const nome = [p.nome, p.sobrenome].filter(Boolean).join(' ') || (en ? 'Unnamed' : 'Sem nome');
            const foto = p.foto_url || p.foto || p.avatar_url || retratoDoSalao(p, null);
            const ativo = ativoId != null && ativoId === p.id;
            const preso = ativoId != null && !ativo;
            const semMesa = semMesaDe(p);
            return (
              <li key={p.id} className={'selpj-quadro' + (ativo ? ' is-ativo' : '') + (preso ? ' is-preso' : '')}>
                <button type="button" className="selpj-retrato" disabled={preso}
                  aria-label={(en ? 'Play as ' : 'Jogar com ') + nome} aria-current={ativo ? 'true' : undefined}
                  onClick={() => onEscolher && onEscolher(p)}>
                  {foto
                    ? <img src={foto} alt="" className="selpj-foto" loading="lazy" />
                    : <span className="selpj-inicial" aria-hidden="true">{(p.nome || '?').trim().charAt(0).toUpperCase()}</span>}
                  <span className="selpj-nome">{p.nome || nome}</span>
                  <span className="selpj-quem">{[p.raca, p.profissao].filter(Boolean).join(' · ')}</span>
                  {preso && <i className="ti ti-lock selpj-cadeado" aria-hidden="true" />}
                </button>
                <div className="selpj-acoes">
                  {semMesa && onEntrarMesa && acao('ti-door-enter', en ? 'Join a table' : 'Entrar numa mesa', () => onEntrarMesa(p))}
                  {onEditar && acao('ti-pencil', en ? 'Edit' : 'Editar', () => onEditar(p))}
                  {onExcluir && acao('ti-trash', en ? 'Delete' : 'Excluir', () => onExcluir(p), true)}
                </div>
              </li>
            );
          })}
          {onNovo && (
            <li className="selpj-quadro selpj-quadro--novo">
              <button type="button" className="selpj-retrato selpj-novo" onClick={onNovo}>
                <i className="ti ti-plus" aria-hidden="true" />
                <span className="selpj-novo-rotulo">{en ? 'New character' : 'Novo personagem'}</span>
              </button>
            </li>
          )}
        </ul>
        {aviso && <p className="pjs-limite selpj-aviso">{aviso}</p>}
      </div>
      <Tooltip tip={tip} onEnter={manterTip} onLeave={fecharTip} />
    </section>
  );
}

function statusBaseDoPj(efAtual, maxEF, ehAtual, maxEH) {
  if (maxEF <= 0) return null;
  if (efAtual <= EF_MORTE_CARD) return 'morto';
  if (efAtual <= 0 || (maxEH > 0 && ehAtual <= 0)) return 'desmaiado';
  return null;
}

/* Ícone de um efeito guardado: pelo id (que carrega o tipo como prefixo, do
   jeito que statusAplicadoPeloMestre monta), depois pelo efeito, depois pelo
   emoji que veio junto. Mesma escada de iconeDoEfeito na batalha. */
function iconeDoStatusCard(st) {
  // As nove condições (01/12/2026): o ícone dela, verde ou roxo pelo sinal.
  const cond = typeof window !== 'undefined' && typeof window.condicaoDoStatus === 'function' ? window.condicaoDoStatus(st) : null;
  if (cond) return { ti: cond.icone, classe: cond.positivo ? 'is-cond-positiva' : 'is-cond-negativa', cond };
  const mapa = (typeof window !== 'undefined' && window.ICONE_STATUS) || {};
  const id = typeof st.id === 'string' ? st.id : '';
  const tipo = st.efeito && st.efeito.tipo;
  if (id.startsWith('sangramento:')) return { ti: mapa.sangrando };
  if (id.startsWith('ferido:'))      return { ti: mapa.ferido };
  if (id.startsWith('veneno:'))      return { ti: mapa.envenenado };
  // As condições de 01/12/2026: cada uma com o rosto dela.
  if (id.startsWith('distraido:'))   return { ti: mapa.distraido };
  if (id.startsWith('silenciado:') || tipo === 'silenciado') return { ti: mapa.silenciado };
  if (id.startsWith('sofrendo:'))    return { ti: mapa.sofrendo };
  if (id.startsWith('desmaio_ef:') || tipo === 'desmaio_ef') return { ti: mapa.desmaiado };
  if (tipo === 'dano_por_rodada')    return { ti: mapa.envenenado };
  if (tipo === 'sem_acoes')          return { ti: mapa.caido };
  if (mapa[id])                      return { ti: mapa[id] };
  if (st.icone)                      return { emoji: st.icone };
  return { ti: 'ti-bolt' };
}

function PersonagemCard({ p, isMaster, isOwn, onEdit, onDelete, onAtivar, onDesativar, onAbrir, ultimoCapitulo, ativo, bloqueadoPorOutroAtivo, onAbrirFicha, onEntrarMesa, onDarFicha, semMesa, lang, playerName, emPagina = false, rodape = null }) {
  /* As condições entram no cálculo (17/09/2026), como já entravam na ficha
     (11-ficha/ficha.jsx): sem elas o card anunciaria uma EF máxima que a ficha
     do mesmo personagem contradiz na linha seguinte. */
  const ficha = calcularFicha(p, undefined, p.estado_atual?.condicoes);
  const titulo = tituloDoPersonagem(p);
  const levelUp = temLevelUpPendente(p);
  const fotoUrl = p.foto_url || p.foto || p.avatar_url || null;
  const inicial = (p.nome || '?').trim().charAt(0).toUpperCase();
  const en = lang === 'en';
  // Sem tooltip no card (17/09/2026) — ver a nota acima do bloco de status.


  const maxEF = Number(ficha.derivadas?.energiaFisica) || 0;
  const efAtual = p.estado_atual?.vitalidade?.ef != null
    ? Number(p.estado_atual.vitalidade.ef)
    : maxEF;
  const maxEH = Number(ficha.derivadas?.energiaHeroica) || 0;
  const ehAtual = p.estado_atual?.vitalidade?.eh != null
    ? Number(p.estado_atual.vitalidade.eh)
    : maxEH;

  /* A BORDA DEIXOU DE SER TERMÔMETRO (17/09/2026): "Como agora o card dos
     personagens está maior, remova os efeitos de borda relativos à saúde e
     energia". Tingir a moldura era o recurso de quando o card era um de três
     por linha, sem espaço para números. Com um card por linha há espaço, e
     quem diz a saúde são as barras de EF/EH/Karma — a borda voltou a ser só
     borda, e o pulso do crítico (.pj-card--ef-critico) foi junto.

     O DEGRADÊ DE SAÚDE FOI JUNTO, e não migrou para dentro da barra como eu
     tinha feito primeiro: com a cor saindo do ratio de EF, cada card exibia
     uma barra de cor diferente e a lista virava um mosaico. Quem diz o nível é
     o PREENCHIMENTO; a cor é identidade do poço, fixa, e sai da mesma tabela
     que a ficha usa (FICHA_VIT_COLORS, 11-ficha/ficha.jsx). */

  /* A seta de evoluir só aparece no personagem ATIVO (ou, para o Mestre, em
     qualquer um — ele não tem PJ ativo). O invólucro precisa saber disso
     para marcar o card (.pj-card-wrap--seta). */
  const mostrarSetaEvoluir = !!(levelUp && onEdit && (isMaster || ativo));

  /* `!isMaster`: o Mestre não ativa PJ nenhum — ele não tem personagem ativo.
     A lista já não lhe passa `onAtivar`, mas o card não deve depender disso:
     quem recebesse os dois ganharia o clique de ativar por cima do de abrir a
     ficha, e o Mestre ficaria sem porta. */
  const podeSelecionar = !!(onAtivar && !isMaster && !bloqueadoPorOutroAtivo && !ativo);

  /* O CARD INTEIRO É A PORTA DA FICHA (17/09/2026): "Remova do card dos
     personagens o botão de ficha, agora, ao clicar no card, irá entrar na
     ficha." O botão de ícone saiu do cabeçalho e o alvo virou o card.

     Quem abre depende de quem olha: o Mestre entra na ficha de qualquer PJ
     (onAbrirFicha); o Jogador entra na do SEU ativo (onAbrir). No card de um
     personagem que ele ainda não ativou, o clique continua sendo o de sempre —
     ativar —, porque não há ficha para abrir antes de escolher o personagem. */
  const abrirFichaPeloCard = isMaster ? onAbrirFicha : (ativo ? onAbrir : undefined);
  const cliqueNoCard = podeSelecionar ? onAtivar : (bloqueadoPorOutroAtivo ? undefined : abrirFichaPeloCard);
  const nomeCompleto = [p.nome, p.sobrenome].filter(Boolean).join(' ');

  /* Vitais (12/09/2026; de TODOS os cards e com Karma desde 17/09/2026:
     "adicione um pouco mais de informações dos personagens, como ef, eh, karma
     e condição"). Eram só do ativo porque só ele ocupava a linha inteira —
     agora todos ocupam.

     Karma aparece para TODO personagem que tem o poço (23/10/2026: todos
     podem usar magia, sem impedimento de profissão ou raça). Some só de quem
     tem o poço zerado por Aura abaixo de 1: barra vazia que nunca enche não é
     informação, é ruído. */
  const maxKA = Number(ficha.derivadas?.karmamax) || 0;
  const kaAtual = p.estado_atual?.vitalidade?.ka != null
    ? Number(p.estado_atual.vitalidade.ka)
    : maxKA;
  /* A cor de cada poço sai da tabela da ficha — mesma EF vermelha, mesma EH
     amarela, mesmo Karma azul nas duas telas. */
  const _VIT_CORES = (typeof window !== 'undefined' && window.FICHA_VIT_COLORS) || {};
  /* POR EXTENSO (17/09/2026): "Ao invés de escrever EH, escreva 'Energia
     Heroica'". A sigla economizava uma linha que o card não precisava
     economizar — com um card por linha e três colunas, o nome inteiro cabe. */
  const vitais = [
    { k: 'ef', rotulo: en ? 'Physical Energy' : 'Energia Física', atual: efAtual, max: maxEF },
    { k: 'eh', rotulo: en ? 'Heroic Energy' : 'Energia Heroica',  atual: ehAtual, max: maxEH },
    { k: 'ka', rotulo: 'Karma',                                   atual: kaAtual, max: maxKA },
  ].filter((v) => v.max > 0).map((v) => ({ ...v, cor: _VIT_CORES[v.k] || 'var(--ouro)' }));

  /* Condições alteradas (17/09/2026). São as mesmas oito da ficha, na mesma
     ordem; o card mostra só as que SAÍRAM do neutro — oito chips sempre
     acesos, quase todos em zero, não diriam nada. O rótulo narrativo
     ("Desidratado", "Sonolento") vem de fichaEstadoLabel, a tabela da ficha,
     pelo window: esta fase carrega antes da 11-ficha. */
  /* STATUS (17/09/2026) — o canto direito do topo. Morto/Desmaiado saem da
     vitalidade; o resto, de estado_atual.status. Ver statusBaseDoPj acima. */
  // As palavras são as da batalha: COPY[lang].batalha.statusMorto/statusDesmaiado.
  const _tb = ((typeof COPY !== 'undefined' ? COPY[lang] : null)
    || (window.COPY && window.COPY[lang]) || {}).batalha || {};
  const _rotuloBase = { morto: _tb.statusMorto, desmaiado: _tb.statusDesmaiado };
  const base = statusBaseDoPj(efAtual, maxEF, ehAtual, maxEH);
  /* DEDUPE DERIVADO × MANUAL (20/09/2026). Desde que o Mestre pode marcar
     desmaiado e morto à mão, o MESMO estado pode chegar por dois caminhos: a
     vitalidade o deriva e a marca o repete. Dois chips idênticos lado a lado
     não informam nada e parecem defeito.

     Quem sobrevive é o DERIVADO, e não por ordem de chegada: ele é o `grave`,
     que pinta em carmim. Sem o nome escrito ao lado (o chip é só ícone desde
     hoje), a cor é a única coisa que separa um desmaio real de um efeito
     qualquer — deixar passar o chip manual apagaria essa distinção.

     Não há conflito na outra direção: não existe marca manual de "são/ativo",
     então derivado e manual só podem coincidir, nunca se contradizer. */
  const _tipoDe = (typeof window !== 'undefined' && window.tipoDoStatus) || (() => null);
  const statusPj = [
    ...(base ? [{ chave: base, nome: _rotuloBase[base] || base, icone: { ti: (window.ICONE_STATUS || {})[base], classe: 'is-cond-negativa' }, grave: true }] : []),
    ...((Array.isArray(p.estado_atual?.status) ? p.estado_atual.status : [])
      .filter((st) => !base || _tipoDe(st) !== base)
      .map((st, i) => ({
        chave: (st && st.id) || 'st' + i,
        nome: (() => {
          const ic = iconeDoStatusCard(st || {});
          return ic.cond && window.textoCondicao ? window.textoCondicao(ic.cond, lang) : ((st && st.nome) || '?');
        })(),
        icone: iconeDoStatusCard(st || {}),
        rodadas: st && st.rodadas_rest,
        grave: false,
      }))),
  ];

  /* Último capítulo (pedido do usuário, 12/09/2026): "no card de personagem
     principal, adicione o último capítulo da história". Só no ativo — é ele
     que está vivendo a história; nos outros seria texto demais numa grade. */
  const cap = ativo ? ultimoCapitulo : null;
  const capData = cap?.data && typeof formatarDataFantasy === 'function' && cap.data.dia && cap.data.mes
    ? formatarDataFantasy(cap.data, lang) : null;

  const acoesEl = (ativo && (onAbrir || onDesativar) && (
          <div className="pj-card-acoes-ativo">
            {onAbrir && (
              <button
                type="button"
                className="btn-primary btn-sm pj-card-abrir"
                onClick={(e) => { e.stopPropagation(); onAbrir(); }}>
                <i className="ti ti-book-2" aria-hidden="true" />
                {en ? 'Open sheet' : 'Abrir ficha'}
              </button>
            )}
            {onDesativar && (
              <button
                type="button"
                className="btn-ghost btn-sm pj-card-desativar"
                onClick={(e) => { e.stopPropagation(); onDesativar(); }}>
                <i className="ti ti-player-stop" aria-hidden="true" />
                {en ? 'Deactivate' : 'Desativar'}
              </button>
            )}
          </div>
        ));
  const capEl = (cap && (
        <section className="pj-capitulo" aria-label={en ? 'Latest chapter' : 'Último capítulo'}>
          <div className="pj-capitulo-eyebrow">
            <i className="ti ti-feather" aria-hidden="true" />
            <span>{en ? 'Latest chapter' : 'Último capítulo'}</span>
            <span className="sep">·</span>
            <span className="pj-capitulo-historia">{cap.historia}</span>
          </div>
          <h4 className="pj-capitulo-titulo">
            <span className="pj-capitulo-num">{en ? `Ch. ${cap.numero}` : `Cap. ${cap.numero}`}</span>
            {cap.titulo || (en ? 'Untitled' : 'Sem título')}
          </h4>
          {capData && <div className="pj-capitulo-data">{capData}</div>}
          {cap.texto && <p className="pj-capitulo-texto">{cap.texto}</p>}
        </section>
      ));

  /* NA PÁGINA (17/11/2026): as energias em células (atual / máximo, os dois
     números do mesmo tamanho, só o tom muda) — o que o jogador mais procura
     sem abrir a ficha. Na grade elas seguem fora (23/10/2026). */
  const vitaisEl = emPagina && vitais.length > 0 ? (
    <div className="mn-passe pj-pagina-vitais">
      {vitais.map((v) => (
        <div key={v.k} className="mn-celula">
          <span className="mn-rotulo">{v.rotulo}</span>
          <span className="pj-pagina-vital">{v.atual}<span className="pj-pagina-vital-max">/{v.max}</span></span>
        </div>
      ))}
    </div>
  ) : null;

  return (
    <div className={'pj-card-wrap' + (emPagina ? ' pj-card-wrap--pagina' : '') + (ativo ? ' pj-card-wrap--ativo' : '') + (bloqueadoPorOutroAtivo ? ' pj-card-wrap--inerte' : '') + (mostrarSetaEvoluir ? ' pj-card-wrap--seta' : '')}>
    <article
      className={'pj-card' + (levelUp ? ' pj-card--levelup' : '') + (ativo ? ' pj-card--ativo' : '') + (bloqueadoPorOutroAtivo ? ' pj-card--inerte' : '') + (cliqueNoCard ? ' is-clickable' : '')}
      onClick={cliqueNoCard}
    >
      {bloqueadoPorOutroAtivo && (
        <span className="pj-card-cadeado" aria-hidden="true"><i className="ti ti-lock" /></span>
      )}

      <div className="pj-card-body">
        <div className={'pj-card-portrait' + (!fotoUrl ? ' is-empty' : '')}>
          {fotoUrl
            ? <img src={fotoUrl} alt={nomeCompleto} className="pj-card-portrait-img" />
            : <span className="pj-card-portrait-mono">{inicial}</span>}
        </div>
        <div className="pj-card-info">
          <header className="pj-card-head">
            {/* Moedas, Experiência e Ficha saíram do card em 17/09/2026:
                as moedas agora entram pela loja, a experiência virou barra
                clicável dentro da ficha, e a ficha abre no clique do card.
                Com eles foi a barra de ações inteira — sobrou o Tooltip, que
                é quem explica o card bloqueado por outro ativo. */}
            {/* Selo ATIVO — elemento de verdade, e não um ::after (ver a
                nota de 12/09/2026 no CSS). Saiu do canto do card e virou o
                sobrescrito do nome: no canto era uma pílula de 10px disputando
                lugar com a seta de evoluir, e o olho lia o nome sem ver o selo.
                Acima do nome, o selo é a primeira coisa lida no card. */}
            {ativo && (
              <span className="pj-card-selo">
                <span className="pj-card-selo-chama" aria-hidden="true" />
                {en ? 'Active character' : 'Personagem ativo'}
              </span>
            )}
            {/* ESTÁGIO EM EVIDÊNCIA (17/09/2026): "O estágio pode ter mais
                evidência." Era a primeira palavra da linha de meta, em cinza e
                do mesmo tamanho da raça e do título — o número que mede o
                personagem lido como legenda. Agora é selo ao lado do nome, e
                saiu da linha de meta.

                Ao LADO do nome, e não no canto do card: o canto superior
                direito é do selo de evoluir (.pj-evoluiu), que sobe 14px acima
                da borda e ainda espalha um anel de radar em volta. */}
            <div className="pj-name-linha">
              {/* "O estágio pode ficar escrito junto com o nome, assim:
                  Lysandra Vel'Thals 9" (usuário, 17/09/2026). Era um selo em
                  pílula ao lado; virou o número dourado logo depois do nome,
                  dentro do mesmo elemento — o estágio lido como parte de quem
                  o personagem é, não como etiqueta pendurada. */}
              {/* SÓ O NOME (26/09/2026). O título e o estágio, que andavam
                  colados a ele, desceram para as linhas de baixo — ver o
                  bloco .pj-meta-linhas. */}
              <div className="pj-name">{nomeCompleto}</div>
              {/* EVOLUIR COM NOME (23/10/2026): a seta dourada saía por cima do
                  rosto e o cartão ainda brilhava em ouro — dois sinais para a
                  mesma coisa. Fica um botão só, ao lado do nome. A regra de
                  quando aparece não mudou (ver mostrarSetaEvoluir). */}
              {/* "DAR A FICHA" E A ATIVIDADE SAÍRAM DO CARD (02/11/2026, usuário:
                  "Remova do card de personagem, o botão 'dar a ficha' e o
                  botão de atividade"). */}
              {/* O "Evoluir" saiu do card (23/10/2026): mora no trilho de ações da
                  ficha ("vai para o trilho na ficha do personagem"). */}
              {/* STATUS, no canto direito do topo. */}
              {statusPj.length > 0 && (
                <div className="pj-card-status" aria-label="Status">
                  {/* SÓ O ÍCONE (20/09/2026, pedido do usuário): sem o nome ao
                      lado, sem fundo e sem borda.

                      Sem tooltip também — o card não tem balão nenhum desde
                      17/09/2026 ("não precisa mostrar tooltip no card de
                      personagens"), e o `transform` do .pj-card-wrap quebraria
                      o posicionamento de um .mn-tip, que é position:fixed. O
                      nome sobrevive no `aria-label`, para quem lê por leitor
                      de tela; na tela, o ícone responde sozinho. */}
                  {statusPj.map((st) => (
                    <span
                      key={st.chave}
                      className={'pj-status-chip' + (st.grave ? ' is-grave' : '') + (st.icone.classe ? ' ' + st.icone.classe : '')}
                      aria-label={st.nome}
                    >
                      {st.icone.emoji
                        ? <span className="pj-status-emoji" aria-hidden="true">{st.icone.emoji}</span>
                        : <i className={'ti ' + (st.icone.ti || 'ti-bolt')} aria-hidden="true" />}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </header>
          {/* Estágio, raça/profissão e título — 12/09/2026.

              `titulo` já era calculado aqui e não ia para lugar nenhum: o
              card mostrava só o nome do jogador, que é a mesma palavra em
              todos os cards de um mesmo dono. Isto é o que distingue um
              personagem do outro. */}
          {/* QUATRO LINHAS (26/09/2026, pedido do usuário):
                Elarion Dornes
                Elfo-Dourado • Estágio 27
                Mago • Necromante
                Richard Rossati
              O estágio volta por extenso, ao lado da raça; o título (da
              especialização) segue a profissão; o jogador fica sozinho na
              última linha — e continua só para o Mestre: na lista do Jogador
              seria o nome dele repetido em todo card. */}
          {/* DUAS LINHAS (23/10/2026, cartão baixo, aprovado na prévia): quem o
              personagem é (raça, sub-raça, profissão e título) e onde ele está
              (estágio e, para o Mestre, o jogador). Eram quatro linhas e o
              cartão crescia; o sentido de cada uma continua o mesmo. */}
          <div className="pj-meta-linhas">
          <div className="pj-meta pj-meta--quem">
            {[
              p.raca,
              /* Sub-raça em vigor (Vampiro/Lobisomem, 22/10/2026), logo depois
                 da raça: é a forma em que o personagem está agora. */
              ficha.subraca && (en ? ({ Vampiro: 'Vampire', Lobisomem: 'Werewolf' }[ficha.subraca] || ficha.subraca) : ficha.subraca),
              p.profissao,
              titulo,
            ].filter(Boolean).map((parte, i) => (
              <React.Fragment key={i}>
                {i > 0 && <span className="sep" aria-hidden="true">·</span>}
                <span>{parte}</span>
              </React.Fragment>
            ))}
          </div>
          <div className="pj-meta pj-meta--estagio">
            <span>{en ? `Stage ${ficha.estagio}` : `Estágio ${ficha.estagio}`}</span>
            {/* O jogador só para o Mestre: na lista do Jogador seria o nome dele
                repetido em todo card. */}
            {isMaster && playerName && (
              <>
                <span className="sep" aria-hidden="true">·</span>
                <span className="pj-meta-jogador">{playerName}</span>
              </>
            )}
          </div>
          </div>

          {emPagina && vitaisEl}
          {emPagina && capEl}
          {emPagina && acoesEl}

          {/* AS BARRAS SAÍRAM DO CARD (23/10/2026): "Melhore o card dos
              personagens, remove as barras do card." Física, Heroica e Karma
              moram na ficha (os tubos do Resumo); o card fica com quem o
              personagem é. */}

        </div>

        {/* Ações do ATIVO — refeitas em 12/09/2026.

            Antes: um "Desativar" fantasma, sozinho, centralizado no rodapé
            de um card da largura da tela — a única ação do personagem em jogo
            parecia um rodapé esquecido. Agora as duas ações moram ao lado do
            nome, empilhadas: "Abrir ficha" é a principal (é o que se faz com
            o personagem ativo), "Desativar" fica abaixo, mais discreto, e só
            ganha cor de alerta no hover — trocar de personagem troca o mundo
            inteiro do jogador, não é o clique que se quer dar por engano. */}
        {!emPagina && acoesEl}
      </div>

      {!emPagina && capEl}

      {rodape && (
        // O rodapé (a paginação do Jogador) não é clique no card.
        <footer className="pj-card-rodape" onClick={(e) => e.stopPropagation()}>{rodape}</footer>
      )}

      {/* O botão "Selecionar personagem" saiu em 17/09/2026: "remova o botão
          'selecionar personagem', pois clicar na ficha já é selecionar ele".
          Ele nomeava uma ação que o card inteiro já fazia, e desde que o
          clique passou a ABRIR a ficha (e não só marcar o card) a pílula
          virava um segundo caminho para o mesmo lugar. */}
    </article>

      {/* Seta de evolução — é o caminho do JOGADOR pra gastar os pontos do
          estágio novo. O lápis de edição livre saiu da ficha dele e ficou só
          com o Mestre, então esta seta é o acesso ao wizard: aparece apenas
          quando há pontos a distribuir (temLevelUpPendente) e some sozinha
          quando eles são gastos. stopPropagation porque o card inteiro é
          clicável pra ativar o PJ. */}
      {/* Só no personagem ATIVO (12/09/2026). A seta aparecia em qualquer card
          com pontos a distribuir — inclusive em quem o jogador não escolheu —
          e pedia que ele evoluísse um personagem que não está em jogo. Com o
          ponto de vista único, evoluir é coisa do ativo; os outros esperam a
          vez, e quem quiser mexer neles desativa este primeiro.

          O Mestre é exceção: para ele não existe PJ ativo (ele administra
          todos), então a seta segue como era. */}
      {/* (O botão de evoluir mora ao lado do nome desde 23/10/2026.) */}

    </div>
  );
}

/* O AvisoHistoriaPausadaModal viveu poucas horas, em 17/09/2026. Nasceu para
   substituir o selo "Pausada" do card ("adicione um aviso quando o usuário
   tentar acessar a ficha") e saiu no mesmo dia: "não precisa de mostrar
   'história pausada' para o mestre, na hora de entrar no personagem".

   Era do Mestre, e o Mestre é quem pausa a mesa — avisá-lo do que ele mesmo
   fez, a cada ficha, é só um clique a mais. O aviso que importa é o do
   Jogador, e esse é a própria ficha que dá (11-ficha/ficha.jsx). */

// ---------- Modal de confirmação de exclusão ----------
function ConfirmarExclusaoModal({ personagem, lang, onCancel, onConfirm }) {
  const fullName = `${personagem.nome}${personagem.sobrenome ? ' ' + personagem.sobrenome : ''}`;
  return (
    <ModalShell
      title={lang === 'en' ? 'Delete character?' : 'Excluir personagem?'}
      lang={lang}
      size="sm"
      onClose={onCancel}
      onCancel={onCancel}
      onConfirm={onConfirm}
      confirmLabel={lang === 'en' ? 'Delete' : 'Excluir'} confirmPerigo
    >
      <p className="subhead" style={{ margin: 0 }}>
        {lang === 'en'
          ? <>Are you sure you want to delete {fullName}?</>
          : <>Você tem certeza que quer apagar {fullName}?</>}
      </p>
    </ModalShell>
  );
}

/* DeltaStepper, DarExperienciaModal e DarMoedasModal saíram em 17/09/2026.

   Moedas: "o sistema de moedas será por meio da loja" — o Mestre não concede
   mais moedas de dentro do card; quem move o saldo é a compra/venda na loja
   (RPC comprar_item / vender_item), e a RPC mestre_ajustar_moedas deixou de
   ter chamador no front.

   Experiência: "ao clicar sobre a barra de experiência dentro da ficha o
   mestre será capaz de aumentar e diminuir a experiência como as outras
   barras" — a concessão virou a barra de Estágio da ficha
   (11-ficha/ficha.jsx), que também é quem registra na mesa o evento em
   destaque de subir de estágio, antes disparado aqui.

   O DeltaStepper era usado só pelos dois, e foi junto. */

/* ============================== [17] NovoPersonagemModal: wizard de criação em 3 passos ============================== */
function NovoPersonagemModal({ lang, onClose, onSaved, personagemExistente = null, isMaster = false, soEvolucao = false }) {
  const isEdit = !!personagemExistente;
  const [tip, abrirTip, fecharTip, manterTip] = useTooltip(60);
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [habilidadesDb, setHabilidadesDb] = useState(null);
  const [habilidadesError, setHabilidadesError] = useState(null);
  const [maxStep, setMaxStep] = useState(isEdit ? 999 : 1);

  // Form state — em criação começa com defaults; em edição vem do personagem
  const [form, setForm] = useState(() => isEdit ? {
    nome: personagemExistente.nome || '',
    sobrenome: personagemExistente.sobrenome || '',
    raca: personagemExistente.raca || 'Humano',
    genero: personagemExistente.genero || '',
    reino: personagemExistente.reino || 'Verrogar',
    profissao: personagemExistente.profissao || 'Guerreiro',
    especializacao: personagemExistente.especializacao || '',
    deus: personagemExistente.deus || '',
    intelecto_base: personagemExistente.intelecto_base ?? 0,
    aura_base: personagemExistente.aura_base ?? 0,
    carisma_base: personagemExistente.carisma_base ?? 0,
    forca_base: personagemExistente.forca_base ?? 0,
    fisico_base: personagemExistente.fisico_base ?? 0,
    agilidade_base: personagemExistente.agilidade_base ?? 0,
    percepcao_base: personagemExistente.percepcao_base ?? 0,
    experiencia: personagemExistente.experiencia ?? 0,
    habilidades: personagemExistente.habilidades || {},
    magias: personagemExistente.magias || {},
    tecnicas: personagemExistente.tecnicas || {},
    grupos_armas: personagemExistente.grupos_armas || {},
    aprimoramentos: personagemExistente.aprimoramentos || {},
    caracterizacao: personagemExistente.caracterizacao || {},
    data_nasc: personagemExistente.data_nasc ?? null, // { dia, mes, ano } | null
  } : {
    nome: '',
    sobrenome: '',
    raca: 'Humano',
    genero: '',
    reino: 'Verrogar',
    profissao: 'Guerreiro',
    especializacao: '',
    deus: '',
    intelecto_base: 0, aura_base: 0, carisma_base: 0,
    forca_base: 0, fisico_base: 0, agilidade_base: 0, percepcao_base: 0,
    experiencia: 0,
    habilidades: {},
    magias: {},
    tecnicas: {},
    grupos_armas: {},
    aprimoramentos: {},
    caracterizacao: {},
    data_nasc: null, // { dia, mes, ano } | null
  });

  // Carrega habilidades do banco uma vez
  useEffect(() => {
    let cancel = false;
    (async () => {
      const { data, error } = await supabaseClient
        .from('habilidades')
        .select('*')
        .order('nome', { ascending: true });
      if (cancel) return;
      if (error) {
        console.error('[habilidades] falha ao carregar:', error);
        setHabilidadesError(error.message);
        setHabilidadesDb([]);
      } else {
        setHabilidadesDb(data || []);
      }
    })();
    return () => { cancel = true; };
  }, []);

  // Map key→row pros helpers de habilidade. Enquanto o banco não carregou,
  // fica vazio — os helpers já tratam ausência retornando 0.
  const habilidadesByKey = useMemo(() => {
    if (!habilidadesDb) return {};
    return habilidadesDb.reduce((acc, h) => { acc[h.key] = h; return acc; }, {});
  }, [habilidadesDb]);

  // Bônus de habilidade por raça + reino: cruza form.raca/form.reino com as
  // colunas vantagem/desvantagem da tabela `habilidades`. Resultado: objeto
  // `{ [habKey]: ±2 }` consumido por todas as chamadas de totalHabilidade.
  const bonusHabilidades = useMemo(
    () => calcBonusHabilidadesRacaReino(form.raca, form.reino, habilidadesDb),
    [form.raca, form.reino, habilidadesDb]
  );

  // Escape e travamento de scroll já são responsabilidade do ModalShell — não duplicar aqui.

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  // Grava uma escolha de caracterização. `grupo` = 'fisica'|'social'|'pessoal'
  // (aninhado por `chave`, a categoria) ou 'historica' (valor direto, sem
  // `chave`). valor === '' remove a chave (volta a "nenhuma escolhida") em
  // vez de guardar string vazia — mantém o JSONB salvo enxuto.
  const updateCaract = (grupo, chave, valor) => {
    setForm((f) => {
      const atual = f.caracterizacao || {};
      if (grupo === 'historica') {
        const prox = { ...atual };
        if (valor) prox.historica = valor; else delete prox.historica;
        return { ...f, caracterizacao: prox };
      }
      const doGrupo = { ...(atual[grupo] || {}) };
      if (valor) doGrupo[chave] = valor; else delete doGrupo[chave];
      return { ...f, caracterizacao: { ...atual, [grupo]: doGrupo } };
    });
  };
  const baseVals = ATRIBUTOS_KEYS.reduce((acc, k) => { acc[k] = form[`${k}_base`]; return acc; }, {});
  const gastos = pontosGastos(baseVals, form.raca);
  // Pool de atributos = a do estágio + o bônus de equalização da raça, que
  // devolve em pontos livres o que a raça não deu em nível inicial.
  const totalPontos = pontosAtributosTotal(calcEstagio(form.experiencia), form.raca);
  const restantes = totalPontos - gastos;

  // ---- Habilidades ----
  const estagioForm = calcEstagio(form.experiencia);
  const habTotalPontos = pontosHabilidadesTotal(form.profissao, estagioForm);
  const habGasto       = gastoHabilidades(form.habilidades, habilidadesByKey);
  const habRestantes   = habTotalPontos - habGasto;

  // ---- Grupos de Armas ----
  const grpTotalPontos = pontosGruposArmasTotal(form.profissao, estagioForm);
  const grpGasto       = gastoGruposArmas(form.grupos_armas);
  const grpRestantes   = grpTotalPontos - grpGasto;
  const grpQtd         = qtdGruposArmas(form.grupos_armas);

  // ---- Caracterização (pool único, compartilhado entre as telas fisica/
  // social/pessoal — Histórica não participa, é escolha sem custo) ----
  const caractTotalPontos = pontosCaracterizacaoTotal(form.caracterizacao);
  const caractGasto       = gastoCaracterizacao(form.caracterizacao);
  const caractRestantes   = caractTotalPontos - caractGasto;

  // ---- Steps dinâmicos (cada "tela" é um passo) ----
  // Identidade = 5 telas; Habilidades = 1 tela por grupo (GRUPOS_HABILIDADES_ORDEM);
  // Magias = 2 telas (Básicas/Avançadas, só p/ quem usa magia). Atributos, Grupos
  // de Armas, Técnicas e Revisão são 1 tela cada.
  const SEC = {
    identidade:   lang === 'en' ? 'Identity'      : 'Identidade',
    atributos:    lang === 'en' ? 'Attributes'    : 'Atributos Básicos',
    grupos_armas: lang === 'en' ? 'Weapon Groups' : 'Grupos de Armas',
    habilidades:  lang === 'en' ? 'Skills'        : 'Habilidades',
    magias:       lang === 'en' ? 'Spells'        : 'Magias',
    tecnicas:     lang === 'en' ? 'Techniques'    : 'Técnicas de Combate',
  };
  const todosOsPassos = [
    { id: 'identidade',   sub: 'principal', label: lang === 'en' ? 'Identity'         : 'Identidade'               },
    { id: 'identidade',   sub: 'fisica',    label: lang === 'en' ? 'Physical Traits'   : 'Caracterização Física'    },
    { id: 'identidade',   sub: 'social',    label: lang === 'en' ? 'Social Traits'     : 'Caracterização Social'    },
    { id: 'identidade',   sub: 'pessoal',   label: lang === 'en' ? 'Personal Traits'   : 'Caracterização Pessoal'   },
    { id: 'identidade',   sub: 'historica', label: lang === 'en' ? 'Historical Traits' : 'Caracterização Histórica' },
    { id: 'atributos',    sub: null,        label: SEC.atributos    },
    { id: 'grupos_armas', sub: null,        label: SEC.grupos_armas },
    /* Habilidades só na CRIAÇÃO (05/11/2026, usuário): depois, o próximo
       nível se compra na ficha ("Subir nível", RPC subir_nivel) e habilidade
       nova treina 12 h em Treinar — como magias e técnicas. */
    ...(isEdit ? [] : GRUPOS_HABILIDADES_ORDEM.map((g) => ({
      id: 'habilidades',
      sub: g,
      label: lang === 'en' ? `${g} Group Skill` : `Habilidade do Grupo ${g}`,
    }))),
    /* A REVISÃO SAIU (07/11/2026, usuário: "No modal de editar/criar
       personagem, remova a aba revisão"). O último passo salva. */
  ];
  /* EVOLUIR SEM A IDENTIDADE (29/11/2026, usuário: "Quando um personagem clica
     no menu evoluir, não vai aparecer a aba identidade no modal, apenas
     atributos e armas, que são as informações que ele pode alterar"). */
  const steps = soEvolucao && isEdit ? todosOsPassos.filter((st) => st.id !== 'identidade') : todosOsPassos;

  // Sincroniza maxStep quando steps muda (ex: troca de profissão que usa magia)
  useEffect(() => {
    if (isEdit) setMaxStep(steps.length);
    // modo criação: nunca diminua — o usuário já visitou aquele step
    else setMaxStep((prev) => Math.max(prev, steps.length - 1));
  }, [steps.length, isEdit]);

  // Se a profissão mudou e o step atual ficou inválido (ex.: estava em magias
  // como Mago, trocou pra Guerreiro), volta pro último step válido.
  useEffect(() => {
    if (step > steps.length) setStep(steps.length);
  }, [step, steps.length]);

  const currentStep = steps[step - 1];
  const currentId = currentStep?.id;
  const currentSub = currentStep?.sub ?? null;

  // Texto descritivo da tela atual (placeholder — troque os textos depois).
  // Chave = `${id}` ou `${id}:${sub}` quando a seção tem várias telas.
  const stepKey = currentId + (currentSub ? `:${currentSub}` : '');
  /* Uma frase por tela (23/10/2026): eram parágrafos, e o da primeira tinha
     um erro ("suas características do seu personagem"). */
  const DESCRICOES_TELA = {
    /* 'identidade:principal' não tem frase (27/12/2026, usuário: "Troque o
       texto 'Quem é o seu herói: nome, origem e ofício.' pelo título
       'Identidade' e use o estilo da palavra 'Atributos'"). */
    'identidade:fisica':    'Traços físicos opcionais: cada um fortalece uma característica e enfraquece outra.',
    'identidade:social':    'Traços sociais opcionais: cada um dá vantagem num aspecto e limita outro.',
    'identidade:pessoal':   'Traços de personalidade opcionais: cada um fortalece uma característica em troca de outra.',
    'identidade:historica': 'O legado do seu povo, conforme o reino de origem.',
    /* Atributos, Armas e Habilidades também trocaram a frase pelo título
       (27/12/2026, usuário: "Sim"). */
    'magias':               'Escolha as magias que o personagem conhece.',
    'tecnicas':             'Escolha as técnicas de combate que o personagem domina.',
  };
  const descricaoTela = DESCRICOES_TELA[stepKey] || DESCRICOES_TELA[currentId] || '';  

  // Validações por passo
  /* Data de nascimento trava ao editar — inclusive para o Mestre (pedido do
     usuário, 12/09/2026). Exceção: personagem antigo SEM data. A validação
     da Identidade exige a data, e travar um campo vazio deixaria a edição
     impossível de salvar; ele preenche uma vez e, dali em diante, trava. */
  const dataNascTravada = isEdit && personagemExistente?.data_nasc?.ano != null;

  const erroIdentidade =
    !form.nome.trim()         ? 'Escolha um nome' :
    !form.raca                ? 'Escolha uma raça' :
    !form.reino               ? 'Escolha um reino' :
    !form.profissao           ? 'Escolha uma profissão' :
    (!form.data_nasc || form.data_nasc.dia == null || form.data_nasc.mes == null || form.data_nasc.ano == null || form.data_nasc.ano === '')
                              ? 'Informe a data de nascimento' : null;

  const erroAtributos = restantes < 0
    ? `Você gastou ${gastos} pontos em atributos, mas só tem ${totalPontos}`
    : null;

  const erroHabilidades = habRestantes < 0
    ? `Você gastou ${habGasto} pontos em habilidades, mas só tem ${habTotalPontos}`
    : null;

  const erroGruposArmas = grpRestantes < 0
    ? `Você gastou ${grpGasto} pontos em grupos de armas, mas só tem ${grpTotalPontos}`
    : null;

  // Teto de 10 escolhas (13/11/2026) — ver qtdCaracterizacoes.
  const caractQtd = qtdCaracterizacoes(form.caracterizacao);
  const erroCaracterizacao = caractRestantes < 0
    ? `Você gastou ${caractGasto} pontos em caracterização, mas só tem ${caractTotalPontos}`
    : caractQtd > MAX_CARACTERIZACOES
      ? `Você escolheu ${caractQtd} caracterizações; o máximo é ${MAX_CARACTERIZACOES}`
      : null;

  // 'identidade' cobre 5 telas (principal + fisica/social/pessoal +
  // historica) — cada uma valida só a própria preocupação: a tela
  // principal valida nome/raça/reino/profissão, fisica/social/pessoal
  // validam o pool de pontos compartilhado, historica é livre (sem custo).
  const podeAvancar =
    currentId === 'identidade' ? (
      currentSub === 'principal' ? !erroIdentidade :
      (currentSub === 'fisica' || currentSub === 'social' || currentSub === 'pessoal') ? !erroCaracterizacao :
      true
    ) :
    currentId === 'atributos'    ? !erroAtributos :
    currentId === 'grupos_armas' ? !erroGruposArmas :
    currentId === 'habilidades'  ? !erroHabilidades : true;

  // Atributos finais usados nos Totais de habilidade/magia/técnica das telas
  // seguintes. O modificador racial NÃO é somado aqui: ele já está dentro de
  // `X_base` desde a escolha da raça (handleRacaChange semeia). Somar de novo
  // era a contagem dupla que fazia o wizard divergir da ficha — o
  // calcularFicha (a antiga Revisão usava) sempre mostrou o valor certo.
  const atributosFinais = ATRIBUTOS_KEYS.reduce((acc, k) => {
    acc[k] = form[`${k}_base`] ?? 0;
    return acc;
  }, {});

  const salvar = async () => {
    setSaveError(null);
    setSaving(true);
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) {
      setSaveError('Você precisa estar logado para criar um personagem');
      setSaving(false);
      return;
    }
    const payload = {
      user_id: session.user.id,
      nome: form.nome.trim(),
      sobrenome: form.sobrenome.trim() || null,
      raca: form.raca,
      genero: form.genero,
      reino: form.reino,
      profissao: form.profissao,
      deus: form.deus || null,
      especializacao: form.especializacao || null,
      intelecto_base: form.intelecto_base,
      aura_base: form.aura_base,
      carisma_base: form.carisma_base,
      forca_base: form.forca_base,
      fisico_base: form.fisico_base,
      agilidade_base: form.agilidade_base,
      percepcao_base: form.percepcao_base,
      experiencia: form.experiencia,
      grupos_armas: form.grupos_armas || {},
      aprimoramentos: form.aprimoramentos || {},
      caracterizacao: form.caracterizacao || {},
      data_nasc: form.data_nasc ?? null,
    };
    /* Magias (22/10/2026): aprendem-se pelo item (RPC aprender_magia), fora
       do wizard. Criação nasce sem nenhuma; edição NÃO manda a coluna — um
       wizard aberto antes de estudar um livro apagaria o que foi aprendido. */
    if (!isEdit) payload.magias = {};
    /* Técnicas (22/10/2026): mesmo molde — aprendem-se pelo item e treinam
       na fila (RPC aprender_tecnica + relógio da mesa). */
    if (!isEdit) payload.tecnicas = {};
    /* Habilidades (05/11/2026): só a criação grava. Na edição a etapa saiu, e
       mandar a coluna apagaria o nível comprado na ficha (subir_nivel) ou
       concluído na fila depois que o assistente abriu. */
    if (!isEdit) payload.habilidades = form.habilidades || {};

    // Marca que o jogador já viu o estágio atual — é isso que esconde o badge
    // "Pronto pra evoluir!" (temLevelUpPendente). O Mestre NÃO atualiza isso.
    //
    // SALVAR O EVOLUIR APAGA O BOTÃO, MESMO COM SOBRA (05/11/2026). De
    // 01/09/2026 até aqui ele só sumia com todos os pontos gastos — e um
    // jogador que guardou 2 pontos de grupos de armas de propósito para a
    // próxima evolução ficou com o botão aceso para sempre. Decisão do
    // usuário: o jogador decide quando terminou; a sobra continua lá na
    // próxima vez. (todosOsPontosGastos fica em 01-core, sem uso aqui.)
    if (isEdit && !isMaster) {
      payload.nivel_visto = calcEstagio(form.experiencia);
    }
    // Em UPDATE pelo Mestre, preserva user_id original (não muda dono)
    if (isEdit && isMaster) {
      payload.user_id = personagemExistente.user_id;
    }

    let error;
    let novoPj = null;
    if (isEdit) {
      // UPDATE — preserva id, user_id e created_at
      const { error: err } = await supabaseClient
        .from('personagens')
        .update(payload)
        .eq('id', personagemExistente.id);
      error = err;
    } else {
      // INSERT — retorna o PJ recém-criado pra encadear o "entrar em uma mesa"
      const { data, error: err } = await supabaseClient
        .from('personagens')
        .insert(payload)
        .select('id, nome, sobrenome')
        .single();
      error = err;
      novoPj = data || null;
    }
    setSaving(false);
    if (error) {
      console.error('[personagens] save falhou:', error);
      setSaveError(error.message);
    } else {
      // Em criação devolve o PJ novo (pra abrir o convite); em edição, null.
      onSaved(isEdit ? null : novoPj);
    }
  };

  const isUltimoStep = step === steps.length;

  // Saldo de pontos do footer central — varia conforme o step atual.
  const footerSaldo = currentId === 'atributos' ? (
    <WizSaldo lang={lang} disponiveis={totalPontos} gastos={gastos} restantes={restantes} />
  ) : (currentId === 'identidade' && (currentSub === 'fisica' || currentSub === 'social' || currentSub === 'pessoal')) ? (
    <WizSaldo lang={lang} disponiveis={caractTotalPontos} gastos={caractGasto} restantes={caractRestantes} />
  ) : currentId === 'grupos_armas' ? (
    <WizSaldo lang={lang} disponiveis={grpTotalPontos} gastos={grpGasto} restantes={grpRestantes} />
  ) : currentId === 'habilidades' ? (
    <WizSaldo lang={lang} disponiveis={habTotalPontos} gastos={habGasto} restantes={habRestantes} />
  ) : null;

  /* AS FASES COM NOME (23/10/2026, modelo 3 da prévia): os 14 passos eram 14
     tracinhos sem nome — só o tooltip dizia qual era qual, e não se via quanto
     faltava. Agora o topo é um trilho com as cinco fases que os passos já
     formavam (Identidade, Atributos, Armas, Habilidades, Revisão) e, abaixo,
     o passo dentro da fase ("Grupo Manobra · 3 de 6"). A fase concluída ganha
     o ✓ e continua clicável, como os tracinhos: leva ao primeiro passo dela. */
  const FASE_DO_PASSO = {
    identidade: lang === 'en' ? 'Identity' : 'Identidade',
    atributos: lang === 'en' ? 'Attributes' : 'Atributos',
    grupos_armas: lang === 'en' ? 'Weapons' : 'Armas',
    habilidades: lang === 'en' ? 'Skills' : 'Habilidades',
  };
  const fases = [];
  steps.forEach((s, i) => {
    const ultima = fases[fases.length - 1];
    if (ultima && ultima.id === s.id) ultima.passos.push(i + 1);
    else fases.push({ id: s.id, rotulo: FASE_DO_PASSO[s.id] || s.label, passos: [i + 1] });
  });
  const faseAtual = fases.find((f) => f.passos.includes(step)) || fases[0];
  const irPara = (n) => {
    if (n === step) return;
    if (n > step && !podeAvancar) return;
    if (n > maxStep) return;
    setStep(n);
  };
  const wizStepper = (
    <div className="wiz-fases-bloco">
      <div className="wiz-fases" role="list">
        {fases.map((f) => {
          const n = f.passos[0];
          const ativa = f === faseAtual;
          const feita = step > f.passos[f.passos.length - 1];
          const bloqueada = !ativa && (n > maxStep || (n > step && !podeAvancar));
          return (
            <button key={f.id} type="button" role="listitem"
              aria-label={f.rotulo}
              aria-current={ativa ? 'step' : undefined}
              disabled={bloqueada}
              className={'wiz-fase' + (ativa ? ' is-ativa' : '') + (feita ? ' is-feita' : '')}
              onClick={() => irPara(n)}>
              {feita && <i className="ti ti-check" aria-hidden="true" />}
              <span>{f.rotulo}</span>
            </button>
          );
        })}
      </div>
      {/* O passo dentro da fase ("Atributos Básicos", "1 de 5") SAIU
          (07/11/2026, usuário: "Remova '1 de 5' e 'Atributos Básicos', etc,
          dos modais"): o trilho das fases já diz onde se está. */}
    </div>
  );

  return (
    <ModalShell
      title={isEdit ? (lang === 'en' ? 'Edit character' : 'Editar personagem') : (lang === 'en' ? 'New character' : 'Novo personagem')}
      lang={lang}
      size="full"
      extraClass="ms-wizard salao-heroi"
      onClose={onClose}
      /* No Salão o rodapé anda nos dois sentidos, como no quadro aprovado:
         no primeiro passo "Cancelar" fecha; depois dele vira "Voltar". */
      onCancel={step > 1 ? () => setStep(step - 1) : onClose}
      cancelLabel={step > 1 ? (lang === 'en' ? 'Back' : 'Voltar') : undefined}
      onConfirm={isUltimoStep ? salvar : () => {
        const proximo = step + 1;
        setStep(proximo);
        if (proximo > maxStep) setMaxStep(proximo);
      }}
      confirmLabel={isUltimoStep
        ? (saving
          ? (personagemExistente ? (lang === 'en' ? 'Saving…' : 'Salvando…') : (lang === 'en' ? 'Creating…' : 'Criando…'))
          : (personagemExistente ? (lang === 'en' ? 'Save' : 'Salvar') : (lang === 'en' ? 'Create' : 'Criar')))
        : (lang === 'en' ? 'Next' : 'Avançar')}
      confirmDisabled={isUltimoStep ? saving : !podeAvancar}
    >
        <div className="salao">
        <section className="salao-painel" aria-label={faseAtual ? faseAtual.rotulo : undefined}>
          {wizStepper}
          {footerSaldo}
          <div className="salao-passo">
          {(currentId !== 'identidade' || currentSub === 'principal')
            ? <h3 className="salao-tit">{FASE_DO_PASSO[currentId]}</h3>
            : (descricaoTela && <p className="wiz-screen-desc">{descricaoTela}</p>)}
          {currentId === 'identidade' && <StepIdentidade form={form} update={update} updateCaract={updateCaract} lang={lang} isEdit={isEdit} dataNascTravada={dataNascTravada} sub={currentSub} caractRestantes={caractRestantes} caractSalva={personagemExistente?.caracterizacao || {}} />}
          {currentId === 'atributos' && (
            <StepAtributos
              form={form} update={update} lang={lang}
              gastos={gastos} totalPontos={totalPontos} restantes={restantes}
              isEdit={isEdit} isMaster={isMaster}
              originais={personagemExistente} />
          )}
          {currentId === 'grupos_armas' && (
            <StepGruposArmas
              form={form} update={update} lang={lang}
              grpTotalPontos={grpTotalPontos}
              grpGasto={grpGasto}
              grpRestantes={grpRestantes}
              grpQtd={grpQtd}
              estagio={estagioForm}
              isEdit={isEdit}
              personagemExistente={personagemExistente}
            />
          )}
          {currentId === 'habilidades' && (
            <StepHabilidades
              form={form} update={update} lang={lang}
              sub={currentSub}
              atributosFinais={atributosFinais}
              habTotalPontos={habTotalPontos}
              habGasto={habGasto}
              habRestantes={habRestantes}
              habilidadesDb={habilidadesDb} habilidadesError={habilidadesError}
              habilidadesByKey={habilidadesByKey}
              bonusHabilidades={bonusHabilidades}
              isEdit={isEdit}
              personagemExistente={personagemExistente}
            />
          )}
          {saveError && <div className="err-msg" style={{ marginTop: 14 }}>{saveError}</div>}
          </div>
        </section>
        <SalaoPalco form={form} lang={lang} personagemExistente={personagemExistente} />
        <SalaoFicha form={form} lang={lang} estagio={estagioForm} isEdit={isEdit} personagemExistente={personagemExistente} />
        </div>
          <Tooltip tip={tip} onEnter={manterTip} onLeave={fecharTip} />
    </ModalShell>
  );
}

/* ── O SALÃO DO HERÓI (27/12/2026) ───────────────────────────────────────────
   Usuário: "quero sair do modal tradicional de editar/evoluir personagem e
   criar algo digno de 'criar e evoluir' o personagem [...] digno de grandes
   MMORPGs" — e, entre três prévias (Códice, Salão, Sagração), escolheu o
   Salão. A janela do assistente ocupa a tela: as escolhas do passo à
   esquerda (os mesmos Step* de antes, com as mesmas regras), o retrato no
   centro sob um foco de luz, e à direita a ficha que responde a cada escolha.

   O RETRATO é uma pintura por raça, gênero e profissão (72 no total, feitas
   pelo usuário), em public/retratos/<raça>-<gênero>-<profissão>.webp. Só as
   que já existem entram em SALAO_RETRATOS; sem pintura, vale a foto do
   próprio personagem e, sem ela, a inicial. */
const SALAO_RETRATOS = {
  'humano-masculino-guerreiro': '/retratos/humano-masculino-guerreiro.webp',
  'humano-masculino-ladino': '/retratos/humano-masculino-ladino.webp',
  'humano-masculino-sacerdote': '/retratos/humano-masculino-sacerdote.webp',
  'humano-masculino-mago': '/retratos/humano-masculino-mago.webp',
  'humano-masculino-rastreador': '/retratos/humano-masculino-rastreador.webp',
  'humano-masculino-bardo': '/retratos/humano-masculino-bardo.webp',
  'humano-feminino-guerreiro': '/retratos/humano-feminino-guerreiro.webp',
  'humano-feminino-ladino': '/retratos/humano-feminino-ladino.webp',
  'humano-feminino-sacerdote': '/retratos/humano-feminino-sacerdote.webp',
  'humano-feminino-mago': '/retratos/humano-feminino-mago.webp',
  'humano-feminino-rastreador': '/retratos/humano-feminino-rastreador.webp',
  'humano-feminino-bardo': '/retratos/humano-feminino-bardo.webp',
  'elfo-florestal-masculino-guerreiro': '/retratos/elfo-florestal-masculino-guerreiro.webp',
  'elfo-florestal-masculino-ladino': '/retratos/elfo-florestal-masculino-ladino.webp',
  'elfo-florestal-masculino-sacerdote': '/retratos/elfo-florestal-masculino-sacerdote.webp',
  'elfo-florestal-masculino-mago': '/retratos/elfo-florestal-masculino-mago.webp',
  'elfo-florestal-masculino-rastreador': '/retratos/elfo-florestal-masculino-rastreador.webp',
  'elfo-florestal-masculino-bardo': '/retratos/elfo-florestal-masculino-bardo.webp',
  'elfo-florestal-feminino-guerreiro': '/retratos/elfo-florestal-feminino-guerreiro.webp',
  'anao-masculino-guerreiro': '/retratos/anao-masculino-guerreiro.webp',
  'elfo-florestal-feminino-ladino': '/retratos/elfo-florestal-feminino-ladino.webp',
  'elfo-florestal-feminino-sacerdote': '/retratos/elfo-florestal-feminino-sacerdote.webp',
  'elfo-florestal-feminino-mago': '/retratos/elfo-florestal-feminino-mago.webp',
  'elfo-florestal-feminino-rastreador': '/retratos/elfo-florestal-feminino-rastreador.webp',
  'elfo-florestal-feminino-bardo': '/retratos/elfo-florestal-feminino-bardo.webp',
  'anao-masculino-ladino': '/retratos/anao-masculino-ladino.webp',
  'anao-masculino-sacerdote': '/retratos/anao-masculino-sacerdote.webp',
  'anao-masculino-mago': '/retratos/anao-masculino-mago.webp',
  'anao-masculino-rastreador': '/retratos/anao-masculino-rastreador.webp',
  'anao-masculino-bardo': '/retratos/anao-masculino-bardo.webp',
  'anao-feminino-guerreiro': '/retratos/anao-feminino-guerreiro.webp',
  'anao-feminino-ladino': '/retratos/anao-feminino-ladino.webp',
  'anao-feminino-sacerdote': '/retratos/anao-feminino-sacerdote.webp',
  'anao-feminino-mago': '/retratos/anao-feminino-mago.webp',
  'anao-feminino-rastreador': '/retratos/anao-feminino-rastreador.webp',
  'anao-feminino-bardo': '/retratos/anao-feminino-bardo.webp',
  'meio-elfo-masculino-guerreiro': '/retratos/meio-elfo-masculino-guerreiro.webp',
  'meio-elfo-masculino-ladino': '/retratos/meio-elfo-masculino-ladino.webp',
  'meio-elfo-masculino-sacerdote': '/retratos/meio-elfo-masculino-sacerdote.webp',
  'meio-elfo-masculino-mago': '/retratos/meio-elfo-masculino-mago.webp',
  'meio-elfo-masculino-rastreador': '/retratos/meio-elfo-masculino-rastreador.webp',
  'meio-elfo-masculino-bardo': '/retratos/meio-elfo-masculino-bardo.webp',
  'meio-elfo-feminino-guerreiro': '/retratos/meio-elfo-feminino-guerreiro.webp',
  'meio-elfo-feminino-ladino': '/retratos/meio-elfo-feminino-ladino.webp',
  'meio-elfo-feminino-sacerdote': '/retratos/meio-elfo-feminino-sacerdote.webp',
  'meio-elfo-feminino-mago': '/retratos/meio-elfo-feminino-mago.webp',
  'meio-elfo-feminino-bardo': '/retratos/meio-elfo-feminino-bardo.webp',
  'meio-elfo-feminino-rastreador': '/retratos/meio-elfo-feminino-rastreador.webp',
  'meio-orc-masculino-guerreiro': '/retratos/meio-orc-masculino-guerreiro.webp',
  'meio-orc-masculino-ladino': '/retratos/meio-orc-masculino-ladino.webp',
  'meio-orc-masculino-sacerdote': '/retratos/meio-orc-masculino-sacerdote.webp',
  'meio-orc-masculino-mago': '/retratos/meio-orc-masculino-mago.webp',
  'meio-orc-masculino-rastreador': '/retratos/meio-orc-masculino-rastreador.webp',
  'meio-orc-masculino-bardo': '/retratos/meio-orc-masculino-bardo.webp',
  'meio-orc-feminino-guerreiro': '/retratos/meio-orc-feminino-guerreiro.webp',
  'meio-orc-feminino-ladino': '/retratos/meio-orc-feminino-ladino.webp',
  'meio-orc-feminino-sacerdote': '/retratos/meio-orc-feminino-sacerdote.webp',
  'meio-orc-feminino-mago': '/retratos/meio-orc-feminino-mago.webp',
  'meio-orc-feminino-rastreador': '/retratos/meio-orc-feminino-rastreador.webp',
  'meio-orc-feminino-bardo': '/retratos/meio-orc-feminino-bardo.webp',
  'elfo-sombrio-masculino-guerreiro': '/retratos/elfo-sombrio-masculino-guerreiro.webp',
  'elfo-sombrio-masculino-ladino': '/retratos/elfo-sombrio-masculino-ladino.webp',
  'elfo-sombrio-masculino-sacerdote': '/retratos/elfo-sombrio-masculino-sacerdote.webp',
  'elfo-sombrio-masculino-mago': '/retratos/elfo-sombrio-masculino-mago.webp',
  'elfo-sombrio-masculino-rastreador': '/retratos/elfo-sombrio-masculino-rastreador.webp',
  'elfo-sombrio-masculino-bardo': '/retratos/elfo-sombrio-masculino-bardo.webp',
  'elfo-sombrio-feminino-guerreiro': '/retratos/elfo-sombrio-feminino-guerreiro.webp',
  'elfo-sombrio-feminino-ladino': '/retratos/elfo-sombrio-feminino-ladino.webp',
  'elfo-sombrio-feminino-sacerdote': '/retratos/elfo-sombrio-feminino-sacerdote.webp',
  'elfo-sombrio-feminino-mago': '/retratos/elfo-sombrio-feminino-mago.webp',
  'elfo-sombrio-feminino-rastreador': '/retratos/elfo-sombrio-feminino-rastreador.webp',
  'elfo-sombrio-feminino-bardo': '/retratos/elfo-sombrio-feminino-bardo.webp',
  'pequenino-masculino-guerreiro': '/retratos/pequenino-masculino-guerreiro.webp',
  'pequenino-masculino-ladino': '/retratos/pequenino-masculino-ladino.webp',
  'pequenino-masculino-sacerdote': '/retratos/pequenino-masculino-sacerdote.webp',
  'pequenino-masculino-mago': '/retratos/pequenino-masculino-mago.webp',
  'pequenino-masculino-rastreador': '/retratos/pequenino-masculino-rastreador.webp',
  'pequenino-masculino-bardo': '/retratos/pequenino-masculino-bardo.webp',
  'pequenino-feminino-guerreiro': '/retratos/pequenino-feminino-guerreiro.webp',
  'pequenino-feminino-ladino': '/retratos/pequenino-feminino-ladino.webp',
  'pequenino-feminino-sacerdote': '/retratos/pequenino-feminino-sacerdote.webp',
  'pequenino-feminino-mago': '/retratos/pequenino-feminino-mago.webp',
  'pequenino-feminino-rastreador': '/retratos/pequenino-feminino-rastreador.webp',
  'pequenino-feminino-bardo': '/retratos/pequenino-feminino-bardo.webp',
  'elfo-dourado-masculino-guerreiro': '/retratos/elfo-dourado-masculino-guerreiro.webp',
  'elfo-dourado-masculino-ladino': '/retratos/elfo-dourado-masculino-ladino.webp',
  'elfo-dourado-masculino-sacerdote': '/retratos/elfo-dourado-masculino-sacerdote.webp',
  'elfo-dourado-masculino-mago': '/retratos/elfo-dourado-masculino-mago.webp',
  'elfo-dourado-masculino-rastreador': '/retratos/elfo-dourado-masculino-rastreador.webp',
  'elfo-dourado-masculino-bardo': '/retratos/elfo-dourado-masculino-bardo.webp',
  'elfo-dourado-feminino-guerreiro': '/retratos/elfo-dourado-feminino-guerreiro.webp',
  'elfo-dourado-feminino-ladino': '/retratos/elfo-dourado-feminino-ladino.webp',
  'elfo-dourado-feminino-sacerdote': '/retratos/elfo-dourado-feminino-sacerdote.webp',
  'elfo-dourado-feminino-mago': '/retratos/elfo-dourado-feminino-mago.webp',
  'elfo-dourado-feminino-rastreador': '/retratos/elfo-dourado-feminino-rastreador.webp',
  'elfo-dourado-feminino-bardo': '/retratos/elfo-dourado-feminino-bardo.webp',
};
function salaoSlug(txt) {
  return String(txt || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
function retratoDoSalao(form, personagemExistente) {
  const chave = [form.raca, form.genero, form.profissao].map(salaoSlug).join('-');
  return SALAO_RETRATOS[chave] || (personagemExistente && personagemExistente.foto_url) || null;
}
/* Quanto o personagem já cresceu nesta janela: a soma dos atributos e dos
   níveis de arma. Quando ela sobe, o retrato acende. */
function salaoSoma(form) {
  return ATRIBUTOS_KEYS.reduce((t, k) => t + (Number(form[`${k}_base`]) || 0), 0)
    + Object.values(form.grupos_armas || {}).reduce((t, v) => t + (Number(v) || 0), 0);
}
/* Uma escolha entre poucas, à vista: botões no lugar da lista que abre. */
function SalaoOpcoes({ rotulo, opcoes, valor, onPick, disabled = false, className = '' }) {
  return (
    <div className={'salao-campo' + (className ? ' ' + className : '')} role="group" aria-label={rotulo}>
      <span className="mn-rotulo">{rotulo}</span>
      <div className="salao-opcoes">
        {opcoes.map((o) => (
          <button key={o} type="button" className={'salao-op' + (valor === o ? ' is-on' : '')}
            aria-pressed={valor === o} disabled={disabled && valor !== o} onClick={() => { if (!disabled) onPick(o); }}>
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}
/* O SÍMBOLO DA PROFISSÃO (27/12/2026, usuário: "Crie um espaço para mostrar o
   símbolo da profissão que criaremos no Figma"): Guerreiro, espada; Mago,
   livro; Ladino, adaga; Rastreador, arco; Sacerdote, escudo; Bardo, alaúde.
   As pinturas entram em public/profissoes/<profissão>.webp e são registradas
   aqui; sem pintura, o medalhão mostra a inicial da profissão. Os seis
   brasões foram pintados no Figma em 27/12/2026 ("quero algo como um brasão"). */
/* Vazio de novo: os seis brasões do Figma foram reprovados no mesmo dia
   ("ficaram muito ruins, não gaste mais crédito com isso até aprovarmos o
   primeiro"). Só entra aqui o que for aprovado. */
const SALAO_SIMBOLOS = {};
function SalaoPalco({ form, lang, personagemExistente }) {
  const en = lang === 'en';
  const nome = [form.nome, form.sobrenome].map((x) => (x || '').trim()).filter(Boolean).join(' ');
  const retrato = retratoDoSalao(form, personagemExistente);
  const soma = salaoSoma(form);
  const somaAntes = useRef(soma);
  const [pulso, setPulso] = useState(0);
  useEffect(() => {
    if (soma > somaAntes.current) setPulso((p) => p + 1);
    somaAntes.current = soma;
  }, [soma]);
  return (
    <div className="salao-palco">
      <div className="salao-moldura">
        <div className="salao-quadro">
          {retrato
            ? <img key={retrato} className="salao-retrato" src={retrato} alt="" draggable={false} />
            : <span key={[form.raca, form.genero, form.profissao].join('|')} className="salao-inicial" aria-hidden="true">{(nome || form.raca || '?').charAt(0).toUpperCase()}</span>}
          {pulso > 0 && <i key={pulso} className="salao-varre" aria-hidden="true" />}
        </div>
        {pulso > 0 && <i key={'aro' + pulso} className="salao-aro" aria-hidden="true" />}
        {form.profissao && (
          <div key={form.profissao} className="salao-simbolo" role="img" aria-label={form.profissao}>
            {SALAO_SIMBOLOS[salaoSlug(form.profissao)]
              ? <img src={SALAO_SIMBOLOS[salaoSlug(form.profissao)]} alt="" draggable={false} />
              : <span aria-hidden="true">{form.profissao.charAt(0)}</span>}
          </div>
        )}
      </div>
      <h4 className="salao-nome" aria-label={nome || undefined}>
        {nome
          ? [...nome].map((c, i) => <span key={i} className="salao-letra" aria-hidden="true">{c === ' ' ? '\u00a0' : c}</span>)
          : <span className="salao-nome-vazio">{en ? 'Unnamed' : 'Sem nome'}</span>}
      </h4>
    </div>
  );
}
function SalaoFicha({ form, lang, estagio, isEdit, personagemExistente }) {
  const en = lang === 'en';
  const mods = (GAME_DATA.racas[form.raca] && GAME_DATA.racas[form.raca].mods) || {};
  const partida = (k) => (isEdit ? (personagemExistente[`${k}_base`] ?? 0) : (mods[k] ?? 0));
  const armasAntes = (isEdit && personagemExistente.grupos_armas) || {};
  const armas = Object.entries(form.grupos_armas || {}).filter(([, v]) => (Number(v) || 0) > 0);
  return (
    <aside className="salao-ficha" aria-label={en ? 'Character sheet' : 'Ficha do personagem'}>
      <div className="mn-passe salao-passe">
        <div className="mn-celula"><span className="mn-rotulo">{en ? 'Race' : 'Raça'}</span><span key={form.raca} className="mn-celula-valor salao-salta">{form.raca}</span></div>
        <div className="mn-celula"><span className="mn-rotulo">{en ? 'Profession' : 'Profissão'}</span><span key={form.profissao} className="mn-celula-valor salao-salta">{form.profissao}</span></div>
        <div className="mn-celula"><span className="mn-rotulo">{en ? 'Stage' : 'Estágio'}</span><span className="mn-celula-valor">{estagio}</span></div>
      </div>
      <div className="salao-bloco">
        <div className="salao-tit">{en ? 'Attributes' : 'Atributos'}</div>
        {ATRIBUTOS_KEYS.map((k) => {
          const v = Number(form[`${k}_base`]) || 0;
          const d = v - partida(k);
          return (
            <div className="salao-attr" key={k}>
              <span className="salao-attr-nome">{ATRIBUTOS_LABEL[k]}</span>
              <span className="salao-barra" aria-hidden="true"><i style={{ width: Math.max(0, Math.min(100, (v + 2) * 10)) + '%' }} /></span>
              <span className="salao-delta">{d > 0 ? '+' + d : d < 0 ? String(d) : ''}</span>
              <span key={v} className="salao-attr-valor salao-salta">{v}</span>
            </div>
          );
        })}
      </div>
      <div className="salao-bloco">
        <div className="salao-tit">{en ? 'Trained weapons' : 'Armas treinadas'}</div>
        {armas.length === 0
          ? <p className="salao-vazio">{en ? 'No weapon group yet.' : 'Nenhum grupo de armas ainda.'}</p>
          : (
            <div className="salao-armas">
              {armas.map(([sigla, v]) => {
                const g = GRUPOS_ARMAS_BY_SIGLA[sigla];
                const mudou = isEdit && (Number(v) || 0) > (Number(armasAntes[sigla]) || 0);
                return (
                  <span className="salao-arma" key={sigla}>
                    {g ? (en ? g.nomeEn : g.nome) : sigla}
                    <b key={v} className={'salao-salta' + (mudou ? ' is-mudou' : '')}>{v}</b>
                  </span>
                );
              })}
            </div>
          )}
      </div>
    </aside>
  );
}

// ---- Step 1: Identidade ----
// Mapa raça → caminho da imagem. Coloque os arquivos em /img/racas/.
// As CHAVES têm que bater EXATAMENTE com Object.keys(GAME_DATA.racas)
// (mesma grafia que aparece no <select> de Raça). Quem não estiver
// listada aqui cai no placeholder com a inicial.
const WIZ_RACA_FOTO = {
  'Humano':    '/img/racas/humano.png',
  'Meio-Elfo': '/img/racas/meio-elfo.png',
  'Elfo-Dourado':    '/img/racas/elfo-dourado.png',
  'Anão':    '/img/racas/anao.png',
  'Pequenino':    '/img/racas/pequenino.png',
  'Elfo-Florestal':    '/img/racas/elfo-florestal.png',
  'Elfo-Sombrio':    '/img/racas/elfo-sombrio.png',
  'Meio-Orc':    '/img/racas/meio-orc.png',
};

// ---------- SelectPill — cópia local de 11-ficha/ficha.jsx (originalmente de
// 12-batalha/batalha.jsx), com um ajuste LOCAL nesta cópia ----------
// Não exportado via window por nenhuma das fases de origem. Padrão do
// projeto: cada módulo que precisa declara sua própria cópia local em vez
// de importar. Copiado aqui pros selects de Identidade (Gênero/Raça/
// Profissão/Especialização/Reino/Deus) e das novas telas de Caracterização —
// este é o dropdown padrão REAL do projeto (ver comentário completo na
// cópia de 11-ficha/ficha.jsx). CSS já existe em index.css (blocos
// .select-pill-btn / .select-pill-drop / .motor-field) — só foi somado um
// ajuste de margin-bottom escopado a `.wiz-ident .motor-field`, nada mais.
//
// AJUSTE NESTA CÓPIA (não replicado em ficha.jsx): a versão original abre o
// painel com `position:absolute` dentro do próprio `.motor-field`. No
// wizard, o rodapé (Cancelar/saldo/Avançar) cobria o painel aberto em
// campos perto do fim do formulário — o rodapé é irmão do corpo rolável do
// ModalShell e "ganha" do z-index do painel porque o painel fica preso no
// stacking context do corpo. Troquei pra `ReactDOM.createPortal` com
// `position:fixed`, coordenadas calculadas do botão via
// getBoundingClientRect — a mesma ideia documentada em index.css pro
// MenestrelSelect que nunca chegou a ser construído (ver skill, seção
// "Padrão de dropdown/select"). Portal alvo: o `.menestrel-ui` mais próximo
// do botão (mantém o escopo dos seletores CSS `#root .menestrel-ui …`).
/* SelectPill mora em 01-core/select-pill.jsx desde 25/09/2026 — uma peça só
   para o sistema inteiro, com a pele do seletor de data. */

// wizInputStyle — Nome/Sobrenome ficam dentro de .motor-field, e a pele vem
// do CAMPO ÚNICO (index.css, tokens --campo-*, 25/09/2026): a mesma do
// SelectPill de Raça/Gênero ao lado. Aqui só o que é deste campo: travado
// (isEdit) apaga e troca o cursor. Antes o inline copiava a pele antiga do
// SelectPill (vidro com filete bronze), que o dropdown único já tinha trocado.
function wizInputStyle(locked) {
  return {
    width: '100%', flexShrink: 0,
    opacity: locked ? 0.45 : 1, cursor: locked ? 'not-allowed' : 'text',
  };
}

function StepIdentidade({ form, update, lang, isEdit, dataNascTravada = false, sub = 'principal', updateCaract, caractRestantes = 0, caractSalva = {} }) {
  const opcoesEsp = GAME_DATA.especializacoes[form.profissao] || [];
  // O campo aparece sempre que a profissão tiver especializações. Havia aqui um
  // `estagio >= 5 &&`, que escondia o campo na criação (personagem novo nasce
  // com XP 0, ou seja, estágio 1) — decisão revista em 08/09/2026 a pedido do
  // usuário. Era o único lugar do app que amarrava especialização a estágio.
  const mostraEsp = opcoesEsp.length > 0;
  const fotoRaca  = WIZ_RACA_FOTO[form.raca] || null;
  const nenhumaLabel = '';
  const escolhaLabel = lang === 'en' ? '— choose —' : '— escolha —';

  // ── Telas 2–4: Caracterização Física / Social / Pessoal ──
  // Cada categoria = 1 SelectPill de 3 estados (nenhuma / opcaoConcede +N /
  // opcaoCusta −N), 2 por linha via .wiz-row-2col. Dados em
  // GAME_DATA.caracterizacoes; pontos calculados em gastoCaracterizacao/
  // pontosCaracterizacaoTotal (01-core/game-data.jsx), consumidos pelo
  // WizSaldo do rodapé (ver NovoPersonagemModal).
  if (sub === 'fisica' || sub === 'social' || sub === 'pessoal') {
    const categorias = GAME_DATA.caracterizacoes[sub] || [];
    const escolhas = (form.caracterizacao && form.caracterizacao[sub]) || {};
    const salvas = (caractSalva && caractSalva[sub]) || {};
    // Pontos esgotados → bloqueia novas compras de vantagem (opcaoCusta).
    // Desvantagens (opcaoConcede) e remoções sempre liberadas.
    const semPontos = caractRestantes <= 0;
    // Teto de 10 escolhas (13/11/2026): no teto, a categoria vazia fecha;
    // as escolhidas seguem trocando e removendo.
    const noTeto = qtdCaracterizacoes(form.caracterizacao) >= MAX_CARACTERIZACOES;
    const linhas = [];
    for (let i = 0; i < categorias.length; i += 2) linhas.push(categorias.slice(i, i + 2));
    return (
      <div className="wiz-ident wiz-ident-caract">
        {linhas.map((par, i) => (
          <div className="wiz-row-2col" key={i}>
            {par.map((cat) => {
              const jaEscolheu = !!(escolhas[cat.key]);
              /* TRAVA SÓ O QUE FOI SALVO (08/11/2026, usuário: "Ao selecionar
                 uma característica negativa primeiro, os pontos ficam 0 e não
                 é possível comprar mais nada. A ideia é travar só depois que
                 salvar."). Em edição a trava olhava a escolha ATUAL do
                 formulário: escolher já travava, antes de salvar, sem volta.
                 Agora trava o que veio gravado no personagem; o escolhido
                 nesta sessão se troca e se remove até salvar. */
              const bloqueado = isEdit && !!salvas[cat.key];
              /* Sem saldo, o pill vazio continua aberto: a desvantagem
                 (opcaoConcede) DEVOLVE pontos e é justamente a saída de quem
                 zerou. Só a vantagem (opcaoCusta) apaga, na própria opção. */
              const pillDesabilitado = bloqueado || (noTeto && !jaEscolheu);
              // Opção "remover": em qualquer escolha ainda não salva.
              const removeOpt = (jaEscolheu && !bloqueado)
                ? [{ value: '', label: lang === 'en' ? '— remove —' : '— remover —' }]
                : [];
              return (
                <SelectPill
                  key={cat.key}
                  label={cat.nome}
                  value={escolhas[cat.key] || ''}
                  onChange={(v) => updateCaract(sub, cat.key, v)}
                  placeholder={nenhumaLabel}
                  disabled={pillDesabilitado}
                  options={[
                    ...removeOpt,
                    { value: cat.opcaoConcede.key, label: `${cat.opcaoConcede.nome} (+${GANHO_CARACTERIZACAO})` },
                    {
                      value: cat.opcaoCusta.key,
                      label: `${cat.opcaoCusta.nome} (−${CUSTO_CARACTERIZACAO})`,
                      // Se o pill está aberto (jaEscolheu), bloqueia a vantagem
                      // enquanto não há pontos — salvo se já é a escolha atual.
                      disabled: semPontos && escolhas[cat.key] !== cat.opcaoCusta.key,
                    },
                  ]}
                />
              );
            })}
          </div>
        ))}
      </div>
    );
  }

  // ── Tela 5: Caracterização Histórica — 1 escolha por reino, sem custo ──
  // Opções vêm de GAME_DATA.caracterizacaoHistorica[form.reino]; como reino
  // é travado após a criação, a lista de opções aqui também é fixa.
  if (sub === 'historica') {
    const opcoes = GAME_DATA.caracterizacaoHistorica[form.reino] || [];
    // Trava só a história já salva (08/11/2026) — ver as telas acima.
    const bloqueado = isEdit && !!(caractSalva && caractSalva.historica);
    return (
      <div className="wiz-ident">
        <div className="wiz-col">
          <SelectPill
            label={lang === 'en' ? `${form.reino} history` : `História de ${form.reino}`}
            value={(form.caracterizacao && form.caracterizacao.historica) || ''}
            onChange={(v) => updateCaract('historica', null, v)}
            placeholder={nenhumaLabel}
            disabled={bloqueado}
            options={[
              { value: '', label: nenhumaLabel },
              ...opcoes.map((op) => ({ value: op, label: op })),
            ]}
          />
        </div>
      </div>
    );
  }

  // ── Tela 1: Imagem + Identidade ──
  // Trocar de raça re-semeia os 7 atributos com o modificador racial, que é o
  // NÍVEL INICIAL gratuito de cada um (decisão de 08/09/2026): o Anão já
  // nasce com Físico 2 sem gastar ponto, e pontosGastos mede o gasto a partir
  // daí. A distribuição feita até aqui é descartada de propósito — o custo de
  // cada atributo é relativo à raça, então manter os valores mudaria o preço
  // do que já foi comprado. Raça é a tela 1 e atributos a tela 2, e o seletor
  // é `disabled={isEdit}`, então isso só acontece durante a criação.
  const handleRacaChange = (v) => {
    const mods = GAME_DATA.racas[v]?.mods;
    update('raca', v);
    // `update` usa setForm com updater funcional, então as chamadas em
    // sequência se acumulam num render só.
    ATRIBUTOS_KEYS.forEach((k) => update(`${k}_base`, mods?.[k] ?? 0));
  };

  return (
    <div className="wiz-ident">
      {/* <div className="wiz-prof-retrato wiz-ident-retrato"> 
        {fotoRaca ? (
          <img src={fotoRaca} alt={form.raca} className="wiz-prof-img" />
        ) : (
          <div className="wiz-prof-placeholder">
            <span className="wiz-prof-inicial">{form.raca.charAt(0)}</span>
          </div>
        )}
        <div className="wiz-prof-legenda">{form.raca}</div>
      </div>*/}

      <div className="wiz-col">
        {/* Nome e Sobrenome inline — <input> com a pele do CAMPO ÚNICO (a mesma
            do SelectPill, via .motor-field), ficando idêntico aos campos
            de Raça/Gênero. Sem a classe .wiz-field-locked de propósito: era ela
            que divergia o estilo (fundo/borda/opacity). */}
        <div className="wiz-row-2col">
          <label className="motor-field">
            <span>{lang === 'en' ? 'Name' : 'Nome'}</span>
            <input type="text" value={form.nome} onChange={(e) => update('nome', e.target.value)}
              placeholder="Aygrius" disabled={isEdit} readOnly={isEdit} style={wizInputStyle(isEdit)} />
          </label>
          <label className="motor-field">
            <span>{lang === 'en' ? 'Surname' : 'Sobrenome'}</span>
            <input type="text" value={form.sobrenome} onChange={(e) => update('sobrenome', e.target.value)}
              disabled={isEdit} readOnly={isEdit} style={wizInputStyle(isEdit)} />
          </label>
        </div>

        {/* Gênero em lista suspensa e data de nascimento na mesma linha
            (27/12/2026, usuário: "O campo gênero vira uma lista suspensa, e
            data de nascimento fica inline"). A data mostra dd/mm/aaaa; a idade
            é calculada pela data atual do jogo. FantasyDatePicker vive em
            10-shell e está no window quando esta fase renderiza. */}
        <div className="wiz-row-2col">
          <SelectPill
            label={lang === 'en' ? 'Gender' : 'Gênero'}
            value={form.genero}
            onChange={(v) => update('genero', v)}
            placeholder={escolhaLabel}
            disabled={isEdit}
            options={GAME_DATA.generos.map((g) => ({ value: g, label: g }))}
          />
          <div className="motor-field">
            <span>{lang === 'en' ? 'Date of Birth' : 'Data de Nascimento'}</span>
            {typeof FantasyDatePicker !== 'undefined' && (
              <FantasyDatePicker
                value={form.data_nasc ?? { dia: 1, mes: 1, ano: 0 }}
                onChange={(v) => { if (!dataNascTravada) update('data_nasc', v); }}
                disabled={dataNascTravada}
                lang={lang}
                numerico
              />
            )}
          </div>
        </div>
        {/* Raça e profissão em botões (Salão, 27/12/2026). */}
        <SalaoOpcoes rotulo={lang === 'en' ? 'Race' : 'Raça'} valor={form.raca} onPick={handleRacaChange} disabled={isEdit}
            /* SÓ AS RAÇAS DE ORIGEM (06/10/2026): vampiro e lobisomem entram
               em GAME_DATA.racas para a ficha saber calculá-los, mas não são
               escolha de criação — ninguém nasce lobisomem, vira. A lista
               filtrada mora em 01-core/forma-raca.jsx; sem ela carregada,
               vale o catálogo inteiro, que é como era antes das formas. */
            opcoes={(window.racasJogaveis ? window.racasJogaveis() : Object.keys(GAME_DATA.racas))} />
        <SalaoOpcoes rotulo={lang === 'en' ? 'Profession' : 'Profissão'} valor={form.profissao} onPick={(v) => update('profissao', v)} disabled={isEdit}
          opcoes={Object.keys(GAME_DATA.profissoes)} />

        {/* Profissão e Especialização inline. O par só não aparece quando a
            profissão não tem especializações no catálogo — aí Profissão volta
            a ocupar a linha inteira, no `else` abaixo. */}
        {mostraEsp && (
          <SelectPill
            label={lang === 'en' ? 'Specialization' : 'Especialização'}
            value={form.especializacao || ''}
            onChange={(v) => update('especializacao', v)}
            placeholder={escolhaLabel}
            disabled={isEdit && !!form.especializacao}
            options={opcoesEsp.map((o) => ({ value: o.esp, label: o.esp }))}
          />
        )}

        {/* Reino e Deus inline */}
        <div className="wiz-row-2col">
          <SelectPill
            label={lang === 'en' ? 'Kingdom' : 'Reino'}
            value={form.reino}
            onChange={(v) => update('reino', v)}
            disabled={isEdit}
            options={GAME_DATA.reinos.map((r) => ({ value: r, label: r }))}
          />
          <SelectPill
            label={lang === 'en' ? 'God' : 'Deus'}
            value={form.deus}
            onChange={(v) => update('deus', v)}
            placeholder={escolhaLabel}
            disabled={isEdit}
            options={GAME_DATA.deuses.map((d) => ({ value: d, label: d }))}
          />
        </div>
      </div>
    </div>
  );
}

// ---- Barra de saldo do wizard (selo circular) ----
// Anel = progresso de gastos sobre o disponível. Centro = pontos restantes.
// `extra` é a 4ª métrica opcional (Treinados/Quantidade/Magias/Técnicas): { label, valor, warn? }.
/* O saldo do rodapé em palavras (23/10/2026, modelo 3 da prévia): "Restam 4
   de 12", no lugar do anel com o número. Negativo em brasa. */
function WizSaldo({ lang, disponiveis, gastos, restantes, extra }) {
  const estado = restantes < 0 ? 'neg' : restantes === 0 ? 'ok' : '';
  const en = lang === 'en';
  return (
    <div className="wiz-saldo">
      <span className={'wiz-saldo-texto' + (estado ? ' is-' + estado : '')} role="status">
        {restantes < 0
          ? (en ? <>Over by <b>{-restantes}</b> of {disponiveis}</> : <>Passou <b>{-restantes}</b> de {disponiveis}</>)
          : (en ? <><b key={restantes} className="salao-salta">{restantes}</b> left of {disponiveis}</> : <>Restam <b key={restantes} className="salao-salta">{restantes}</b> de {disponiveis}</>)}
      </span>
      {extra && (
        <div className="wiz-saldo-stats">
          <div className={'wiz-saldo-stat accent' + (extra.warn ? ' warn' : '')}>
            <span className="k">{extra.label}</span>
            <span className="v">{extra.valor}</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ---- Step 2: Atributos ----
/* O texto de cada atributo mora em 01-core/game-data.jsx desde 03/12/2026:
   a Identificação da Ficha o mostra na janela da célula. */
const ATRIBUTOS_DESCRICAO = (typeof window !== 'undefined' && window.ATRIBUTOS_DESCRICAO) || {};

/* ---- Modal de explicação, compartilhado pelos passos do wizard ----
   Substitui o acordeão inline que cada passo mantinha (08/09/2026): com a
   lista em duas colunas, abrir um bloco de texto no meio da grade empurrava
   os vizinhos e bagunçava o alinhamento dos steppers.

   Os cinco passos (Atributos, Grupos de Armas, Habilidades, Magias, Técnicas)
   e o painel de Aprimoramentos montam o mesmo formato a partir dos próprios
   dados, então o markup do detalhe vive num lugar só:

     { titulo, linhas: [{ rotulo, valor }], descricao, niveis: [{ n, t }] }

   `niveis` é opcional e só as Magias usam — é a tabela do que a magia faz em
   cada nível efetivo (1, 3, 5, 7, 9). Linha com valor vazio é descartada, o
   que dispensa cada chamador de filtrar campo em branco do banco.

   Fica por cima do wizard — ver .modal-detalhe no index.css e a pilha de
   Escape em ModalShell (10-shell/shell.jsx), que impede um Escape aqui de
   fechar o wizard inteiro junto.

   Sem rodapé de propósito: é só leitura, não tem nada a confirmar nem a
   cancelar. Fecha no "x" ou no Escape.

   VAI POR PORTAL pra .mc-root, em vez de renderizar onde foi declarado
   (08/09/2026, relato de modal descentralizado). Declarado dentro do passo,
   o backdrop nascia ANINHADO no backdrop do wizard, e backdrop aninhado é
   frágil: `.ms-backdrop` tem backdrop-filter, que cria bloco de contenção
   pros filhos `position: fixed`, então a caixa do de dentro deixa de ser a
   viewport e a compensação `padding-left: var(--sidebar-w)` acaba contada
   duas vezes — o modal escorrega pra direita pela largura do menu lateral.
   Como irmão em .mc-root ele cai exatamente no mesmo caminho de qualquer
   outro modal do app: mesma regra de CSS, mesmo --sidebar-w, mesma
   centralização.

   O alvo é .mc-root e não document.body porque os seletores do backdrop são
   ancorados em `#root .menestrel-ui` — fora dali o modal perderia o estilo
   todo. document.body só serve de rede pros testes, que montam um passo
   avulso sem o shell em volta. */
function DetalheModal({ detalhe, lang, onClose }) {
  if (!detalhe) return null;
  const alvo = (typeof document !== 'undefined'
    && (document.querySelector('#root .menestrel-ui.mc-root') || document.body)) || null;
  if (!alvo) return null;
  const linhas = (detalhe.linhas || []).filter((l) => l && l.valor != null && l.valor !== '');
  const niveis = (detalhe.niveis || []).filter((x) => x && x.t);
  return ReactDOM.createPortal(
    <ModalShell
      title={detalhe.titulo}
      onClose={onClose}
      size="sm"
      extraClass="modal-detalhe"
      lang={lang}
    >
      {linhas.length > 0 && (
        <div className="wiz-mag-niveis">
          {linhas.map((l) => (
            <div className="wiz-mag-nivel" key={l.rotulo}>
              <span className="wiz-mag-nivel-n">{l.rotulo}: </span>
              <span className="wiz-mag-nivel-t">{l.valor}</span>
            </div>
          ))}
        </div>
      )}
      {detalhe.descricao && <p className="wiz-mag-desc">{detalhe.descricao}</p>}
      {niveis.length > 0 && (
        <div className="wiz-mag-niveis">
          {niveis.map((x) => (
            <div className="wiz-mag-nivel" key={x.n}>
              <span className="wiz-mag-nivel-n">{x.n}</span>
              <span className="wiz-mag-nivel-t">{x.t}</span>
            </div>
          ))}
        </div>
      )}
      {linhas.length === 0 && niveis.length === 0 && !detalhe.descricao && (
        <p className="wiz-mag-desc">
          {lang === 'en' ? 'No description available.' : 'Sem descrição disponível.'}
        </p>
      )}
    </ModalShell>,
    alvo
  );
}

// Botão do nome de um item da lista. Abre o DetalheModal quando há o que
// explicar; sem detalhe, vira texto simples e não recebe foco de teclado.
function NomeItem({ nome, onAbrir, className = 'wiz-hab-name' }) {
  if (!onAbrir) {
    return (
      <span className={className} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <span>{nome}</span>
      </span>
    );
  }
  return (
    <button
      type="button"
      className={`${className} wiz-mag-name--clickable`}
      style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, padding: 0, textAlign: 'left' }}
      onClick={onAbrir}
    >
      <span>{nome}</span>
    </button>
  );
}

function StepAtributos({ form, update, lang, gastos, totalPontos, restantes, isEdit, isMaster, originais }) {
  const [tip, abrirTip, fecharTip, manterTip] = useTooltip(60);
  const [detalhe, setDetalhe] = useState(null);
  const incrementar = (k, delta) => {
    const atual = form[`${k}_base`] ?? 0;
    const novo = atual + delta;
    if (novo < -2 || novo > 6) return;
    if (isEdit && originais && novo < (originais[`${k}_base`] ?? 0)) return;
    if (delta > 0 && restantes - (custoAtributo(novo) - custoAtributo(atual)) < 0) return;
    update(`${k}_base`, novo);
  };

  return (
    <div className="wiz-attrs wiz-lista-dupla">
      {ATRIBUTOS_KEYS.map((k) => {
        const base = form[`${k}_base`] ?? 0;
        const descricao = ATRIBUTOS_DESCRICAO[k];
        const semSaldoPraMais = restantes - (custoAtributo(base + 1) - custoAtributo(base)) < 0;
        const podeMais = base < 6 && !semSaldoPraMais;
        const podeMenos = base > -2 && !(isEdit && originais && base <= (originais[`${k}_base`] ?? 0));

        return (
          <div key={k} className="wiz-item">
            {/* Nome clicável — abre o modal de explicação */}
            <NomeItem
              nome={ATRIBUTOS_LABEL[k]}
              className="wiz-attrs-name"
              onAbrir={descricao ? () => setDetalhe({ titulo: ATRIBUTOS_LABEL[k], descricao }) : null}
            />

            {/* O seletor do sistema (22/10/2026). As regras de pontos e de
                edição decidem os limites: travado, o teto/piso é o próprio valor. */}
            <QuantidadeStepper value={base} centro={<span key={base} className="salao-salta">{base}</span>}
              min={podeMenos ? -Infinity : base} max={podeMais ? Infinity : base}
              onChange={(nv) => incrementar(k, nv - base)} label={ATRIBUTOS_LABEL[k]}
              propsMais={propsTip(abrirTip, fecharTip, base >= 6 ? (lang === 'en' ? 'Maximum value' : 'Valor máximo') : semSaldoPraMais ? (lang === 'en' ? 'Not enough points' : 'Pontos insuficientes') : undefined)} />
          </div>
        );
      })}
      <DetalheModal detalhe={detalhe} lang={lang} onClose={() => setDetalhe(null)} />
      <Tooltip tip={tip} onEnter={manterTip} onLeave={fecharTip} />
    </div>
  );
}

// ---- Step 3: Grupos de Armas (todas as profissões) ----
// Adiciona bônus em L, M e P ao usar uma arma do grupo treinado.
// Catálogo fixo (sem DB query) — GRUPOS_ARMAS em game-data.jsx.
function StepGruposArmas({ form, update, lang, grpTotalPontos, grpGasto, grpRestantes, grpQtd, estagio, isEdit, personagemExistente }) {
  const [tip, abrirTip, fecharTip, manterTip] = useTooltip(60);
  const compradas = form.grupos_armas || {};

  // Mudar nível: respeita estágio (teto), saldo (orçamento) e não desfaz comprado em edição.

  const mudarNivel = (sigla, delta) => {
    const atual = compradas[sigla] || 0;
    const proposto = atual + delta;
    if (proposto < 0) return;
    if (proposto > estagio) return;
    if (isEdit && proposto < (personagemExistente?.grupos_armas?.[sigla] || 0)) return;
    // Valida orçamento antes de aceitar +1 — evita o usuário "vazar" e só ver o erro no footer
    if (delta > 0) {
      const grupo = GRUPOS_ARMAS_BY_SIGLA[sigla];
      if (grupo && grpRestantes - grupo.custo < 0) return;
    }
    const novo = { ...compradas };
    if (proposto === 0) delete novo[sigla];
    else                novo[sigla] = proposto;
    update('grupos_armas', novo);
  };

  const [detalhe, setDetalhe] = useState(null);

  // Coluna 1: grupos especificados manualmente
  const NOMES_COLUNA1_PT = ['Combate Desarmado', 'Combate de Imobilização', 'Corte Leve', 'Corte Médio', 'Corte Pesado'];
  const NOMES_COLUNA1_EN = ['Unarmed Combat', 'Grappling Combat', 'Light Cut', 'Medium Cut', 'Heavy Cut'];
  const coluna1 = GRUPOS_ARMAS.filter((g) =>
    NOMES_COLUNA1_PT.includes(g.nome) || NOMES_COLUNA1_EN.includes(g.nomeEn || '')
  );
  const coluna2 = GRUPOS_ARMAS.filter((g) =>
    !NOMES_COLUNA1_PT.includes(g.nome) && !NOMES_COLUNA1_EN.includes(g.nomeEn || '')
  );

  const renderLista = (lista) => lista.map((g) => {
    const nivel = compradas[g.sigla] || 0;
    const original = personagemExistente?.grupos_armas?.[g.sigla] || 0;
    const acimaDoEstagio = nivel >= estagio;
    const semSaldoPraMais = grpRestantes - g.custo < 0;
    const podeMais = !acimaDoEstagio && !semSaldoPraMais;
    const podeMenos = nivel > 0 && !(isEdit && nivel <= original);
    const nomeMostrado = lang === 'en' ? (g.nomeEn || g.nome) : g.nome;
    const temDetalhe = !!(g.exemplos);
    return (
      <div key={g.sigla} className="wiz-item">
        <NomeItem
          nome={nomeMostrado}
          onAbrir={temDetalhe ? () => setDetalhe({
            titulo: nomeMostrado,
            linhas: [{ rotulo: lang === 'en' ? 'Cost' : 'Custo', valor: g.custo }],
            descricao: g.exemplos,
          }) : null}
        />
        <QuantidadeStepper value={nivel} centro={<span key={nivel} className="salao-salta">{nivel}</span>}
          min={podeMenos ? -Infinity : nivel} max={podeMais ? Infinity : nivel}
          onChange={(nv) => mudarNivel(g.sigla, nv - nivel)} label={nomeMostrado}
          propsMais={propsTip(abrirTip, fecharTip, acimaDoEstagio ? (lang === 'en' ? `Max for stage (${estagio})` : `Máximo do estágio (${estagio})`) : semSaldoPraMais ? (lang === 'en' ? 'Not enough points' : 'Pontos insuficientes') : undefined)} />
      </div>
    );
  });

  return (
    <div className="wiz-habs">
      {grpTotalPontos === 0 ? (
        <div className="wiz-magias-empty">
          {lang === 'en'
            ? 'No weapon-group points for this profession'
            : 'Esta profissão não possui pontos de grupo de armas'}
        </div>
      ) : (
        <div className="wiz-habs-list wiz-lista-dupla">
          {renderLista([...coluna1, ...coluna2])}
        </div>
      )}
      <DetalheModal detalhe={detalhe} lang={lang} onClose={() => setDetalhe(null)} />
      <Tooltip tip={tip} onEnter={manterTip} onLeave={fecharTip} />
    </div>
  );
}

// ---- Step 3 (era 3, agora 4): Habilidades ----
function StepHabilidades({
  form, update, lang, sub, atributosFinais,
  habTotalPontos, habGasto, habRestantes,
  habilidadesDb, habilidadesError, habilidadesByKey, bonusHabilidades,
  isEdit, personagemExistente,
}) {
  const hab = form.habilidades || {};
  const estagio = calcEstagio(form.experiencia);
  // Item com o modal de explicação aberto. Null = nenhum.
  const [detalhe, setDetalhe] = useState(null);
  const [tip, abrirTip, fecharTip, manterTip] = useTooltip(60);

  // Agrupa habilidadesDb por `grupo`, na ordem canônica GRUPOS_HABILIDADES_ORDEM.
  // Dentro de cada grupo, ordena por nome (estável). O banco já manda ordenado
  // por nome, então só precisamos do bucket por grupo. Fica ANTES dos
  // returns de loading/erro: hook depois de return condicional quebra o React
  // quando habilidadesDb sai de null.
  const porGrupo = useMemo(() => {
    const buckets = {};
    GRUPOS_HABILIDADES_ORDEM.forEach((g) => { buckets[g] = []; });
    for (const h of (habilidadesDb || [])) {
      const g = h.grupo;
      if (!buckets[g]) buckets[g] = []; // bucket extra se vier grupo desconhecido
      buckets[g].push(h);
    }
    // Mantém ordem da const + qualquer grupo extra no final
    const ordem = [
      ...GRUPOS_HABILIDADES_ORDEM,
      ...Object.keys(buckets).filter((g) => !GRUPOS_HABILIDADES_ORDEM.includes(g)),
    ];
    return ordem.filter((g) => buckets[g] && buckets[g].length > 0).map((g) => [g, buckets[g]]);
  }, [habilidadesDb]);

  // Loading: habilidadesDb === null enquanto o useEffect carrega.
  if (habilidadesDb === null) {
    return (
      <div className="wiz-habs">
        <div className="wiz-magias-empty">
          {lang === 'en' ? 'Loading skills…' : 'Carregando habilidades…'}
        </div>
      </div>
    );
  }
  if (habilidadesError) {
    return (
      <div className="wiz-habs">
        <div className="err-msg">{habilidadesError}</div>
      </div>
    );
  }

  // Aumenta/diminui o nível comprado de uma habilidade em `delta` (±1).
  // Única restrição: o nível final (nivel_inicial + comprado) nunca pode passar
  // do ESTÁGIO do personagem. Inferior natural: 0 (não dá pra negativar a compra).
  // Quando comprado volta a 0, a chave é removida do objeto pra manter limpo.
  const mudarNivel = (key, delta) => {
    const h = habilidadesByKey[key];
    if (!h) return;
    const atual = hab[key] || 0;
    const proposto = atual + delta;
    if (proposto < 0) return;
    // Em edição, não deixa reduzir abaixo do nível original salvo
    const originalNivel = personagemExistente?.habilidades?.[key] || 0;
    if (isEdit && proposto < originalNivel) return;
    const nivelFinal = (h.nivel_inicial ?? 0) + proposto;
    if (nivelFinal > estagio) return;
    // Bloqueia a compra se não houver pontos suficientes para mais um nível
    if (delta > 0 && habRestantes - (h.custo ?? 0) < 0) return;
    const novoObj = { ...hab };
    if (proposto === 0) delete novoObj[key];
    else                novoObj[key] = proposto;
    update('habilidades', novoObj);
  };

  const renderGrupo = ([categoria, lista]) => (
    <div className="wiz-hab-cat wiz-lista-dupla" key={categoria}>
      {lista.map((h) => {
        const comprado = hab[h.key] || 0;
        const nivelBruto = (h.nivel_inicial ?? 0) + comprado;
        const nivelAtual = Math.min(nivelBruto, estagio);
        const podeMaisEstagio = (h.nivel_inicial ?? 0) + comprado + 1 <= estagio;
        const semSaldoPraMais = habRestantes - (h.custo ?? 0) < 0;
        const podeMais = podeMaisEstagio && !semSaldoPraMais;
        const podeMenos = comprado > 0 && !(isEdit && comprado <= (personagemExistente?.habilidades?.[h.key] || 0));
        // Aprimorável sempre tem o que explicar (a regra de vagas), mesmo que
        // o banco não traga descrição nem vantagem.
        const temDetalhe = !!(h.descricao || h.vantagem || h.desvantagem || h.restricao
          || GAME_DATA.aprimoramentoPorHab[h.key]);
        return (
          <div key={h.key} className="wiz-item">
            <NomeItem
              nome={h.nome}
              onAbrir={temDetalhe ? () => setDetalhe({
                titulo: h.nome,
                linhas: [
                  { rotulo: lang === 'en' ? 'Attribute' : 'Atributo', valor: ATRIBUTOS_LABEL[h.ajuste] },
                  { rotulo: lang === 'en' ? 'Cost' : 'Custo', valor: h.custo },
                  // Só nas quatro aprimoráveis: como se ganha vaga, e os
                  // idiomas que a raça e o reino já dão de graça. Vivia solto
                  // na lista e desalinhava as colunas — o lugar de explicação
                  // é aqui.
                  { rotulo: lang === 'en' ? 'Improvement slots' : 'Vagas de aprimoramento',
                    valor: GAME_DATA.aprimoramentoPorHab[h.key]
                      ? (lang === 'en'
                          ? `1 per ${GAME_DATA.aprimoramentoPorHab[h.key]} points of total`
                          : `1 a cada ${GAME_DATA.aprimoramentoPorHab[h.key]} pontos de total`)
                      : null },
                  { rotulo: lang === 'en' ? 'Native languages' : 'Idiomas nativos',
                    valor: h.key === 'idioma' ? idiomasIniciais(form.raca, form.reino).join(', ') : null },
                  { rotulo: lang === 'en' ? 'Advantage' : 'Vantagem', valor: h.vantagem },
                  { rotulo: lang === 'en' ? 'Disadvantage' : 'Desvantagem', valor: h.desvantagem },
                  { rotulo: lang === 'en' ? 'Restriction' : 'Restrição',
                    valor: h.restricao
                      ? (String(h.restricao).trim().toUpperCase() === 'N'
                          ? (lang === 'en' ? 'Can only be used with level' : 'Só pode ser usado com nível')
                          : h.restricao)
                      : null },
                ],
                descricao: h.descricao,
              }) : null}
            />
            <QuantidadeStepper value={nivelAtual}
              min={podeMenos ? -Infinity : nivelAtual} max={podeMais ? Infinity : nivelAtual}
              onChange={(nv) => mudarNivel(h.key, nv - nivelAtual)}
              propsMais={propsTip(abrirTip, fecharTip, !podeMaisEstagio ? (lang === 'en' ? `Cannot exceed stage (${estagio})` : `Não pode passar do estágio (${estagio})`) : semSaldoPraMais ? (lang === 'en' ? 'Not enough points' : 'Pontos insuficientes') : undefined)} />
            {/* Vagas de aprimoramento da própria habilidade, quando ela for
                uma das quatro aprimoráveis. */}
            {GAME_DATA.aprimoramentoPorHab[h.key] && (
              <AprimoramentoInline
                habKey={h.key} form={form} update={update} lang={lang}
                slots={slotsAprimoramento(h.key, totalHabilidade(h.key, hab, atributosFinais, bonusHabilidades, habilidadesByKey))}
              />
            )}
          </div>
        );
      })}
    </div>
  );

  // Cada tela = 1 grupo (sub = nome do grupo). Mostra só a tabela daquele grupo.
  const grupoAtual = porGrupo.find(([cat]) => cat === sub);

  return (
    <div className="wiz-habs">
      <div className="wiz-habs-list wiz-habs-list--single">
        {grupoAtual ? renderGrupo(grupoAtual) : (
          <div className="wiz-magias-empty">
            {lang === 'en' ? 'No skills in this group yet.' : 'Nenhuma habilidade neste grupo ainda.'}
          </div>
        )}
      </div>

      <DetalheModal detalhe={detalhe} lang={lang} onClose={() => setDetalhe(null)} />
      <Tooltip tip={tip} onEnter={manterTip} onLeave={fecharTip} />
    </div>
  );
}

/* ---- Aprimoramentos, colados na habilidade-mãe ----
   Idiomas, religiões, artes e sabedorias são vagas que a PRÓPRIA habilidade
   destrava: Idioma a cada 10 pontos, Religião a cada 5, Arte e Sabedoria a
   cada 7 (GAME_DATA.aprimoramentoPorHab). Os idiomas nativos (raça + reino +
   Malês) são automáticos e não ocupam vaga.

   Antes isto era um painel só, empilhado DEPOIS de todas as habilidades e
   separado por uma borda — o que abria um vão no meio da lista e deixava as
   vagas longe da habilidade que as gera (08/09/2026). Agora cada bloco mora
   dentro do item da sua habilidade.

   Bloco sem vaga aparece ESMAECIDO em vez de sumir: a habilidade existe e
   pode ser essencial pra profissão — Religião pro Sacerdote, por exemplo —
   e escondê-la fazia parecer que o jogo não tinha aquilo. Esmaecido, mostra
   que existe e quanto falta pra destravar. */
function AprimoramentoInline({ habKey, form, update, lang, slots }) {
  const aprim = form.aprimoramentos || {};
  const escolhidos = aprim[habKey] || [];
  if (!GAME_DATA.aprimoramentoPorHab[habKey]) return null;

  const en = lang === 'en';

  // Forma ÚNICA pras quatro (08/09/2026): só os seletores de vaga, nada em
  // volta. Já saíram daqui o texto da regra, os chips de idioma nativo (que
  // eram exceção do Idioma e desalinhavam a lista) e o contador X/N — as vagas
  // vazias já dizem quantas faltam, e "1/1" ou "0/0" só ocupavam linha.
  // A regra de quantos pontos rendem uma vaga e os idiomas nativos vivem no
  // modal de explicação da habilidade (ver StepHabilidades).
  const placeholderOpt = en ? '— choose —' : '— escolha —';

  // Sem vaga destravada: um seletor desabilitado e esmaecido. Não desaparece
  // porque a habilidade existe e pode ser central pra profissão (Religião pro
  // Sacerdote) — sumir fazia parecer que o jogo não tinha aquilo.
  if (slots <= 0) {
    return (
      <div className="wiz-aprim-inline is-travado">
        <SelectPill options={[{ value: '', label: placeholderOpt }]} value="" placeholder={placeholderOpt} disabled />
      </div>
    );
  }

  const opcoes = opcoesAprimoramento(habKey, form.raca, form.reino);

  return (
    <div className="wiz-aprim-inline">
      {Array.from({ length: slots }, (_, i) => {
        // Opção já usada em OUTRA vaga não reaparece — não dá pra escolher o
        // mesmo idioma duas vezes.
        const emOutroSlot = new Set(escolhidos.filter((v, idx) => v && idx !== i));
        return (
          <SelectPill
            key={i}
            options={[
              { value: '', label: placeholderOpt },
              ...opcoes.filter((o) => !emOutroSlot.has(o)).map((o) => ({ value: o, label: o })),
            ]}
            value={escolhidos[i] || ''}
            placeholder={placeholderOpt}
            onChange={(novoVal) => {
              const lista = [...escolhidos];
              while (lista.length < i) lista.push('');
              lista[i] = novoVal;
              update('aprimoramentos', { ...aprim, [habKey]: lista.slice(0, slots) });
            }}
          />
        );
      })}
    </div>
  );
}



Object.assign(window, {
  // 13/09/2026: snapshot atrasado da batalha não substitui o novo.
  maisNovaOuIgual,
  PersonagensList, PersonagemCard, SelecaoDePersonagem, ConfirmarExclusaoModal,
  NovoPersonagemModal,
  StepIdentidade, StepAtributos, StepGruposArmas, StepHabilidades, AprimoramentoInline,
  // 28/12/2026: a página Imagens mostra os retratos do Salão ("Eu quero as imagens lá também").
  SALAO_RETRATOS,
});
