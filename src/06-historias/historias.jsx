/* ============================================================
   HISTÓRIAS — Mestre cria/edita/gerencia campanhas
   ============================================================
   Lado Mestre. Lista de histórias + ações (criar, editar,
   excluir, gerenciar loja, gerenciar convites).

   - HistoriasList                  — lista e cria histórias do mestre
   - HistoriaCard                   — card individual com ações
   - ConfirmarExclusaoHistoriaModal — confirma deleção (input do título)
   - GerenciarLojaView              — edita estoque_loja JSONB (página, não modal)
   - NovaHistoriaModal              — modal de criação/edição (multi-step)

   Depende de:
   - React (useState/useEffect/useMemo desestruturados localmente)
   - supabaseClient (01-core/supabase.jsx)
   - FANTASY_MONTHS, calcDiaSemanaFantasy (01-core)
   - ConvitesHistoriaModal (05-convites/convites.jsx)
   - Icon, FantasyDatePicker (ainda no app.jsx) —
     consumidos em runtime, sempre disponíveis quando os
     componentes renderizam

   Consumidores no app.jsx:
   - <HistoriasList />  — aba "Histórias" do console do Mestre

   Carregar depois de 05-convites/ e antes do app.jsx.
   ============================================================ */


/* ============================== [23] HistoriasList — Mestre cria/lista suas histórias ============================== */
/* `vista` (22/10/2026, navegação "Mesa em Sessão"): a barra lateral do
   Mestre leva DIRETO à Batalha, à Loja e aos Jogadores (convites) da mesa
   ativa — antes eram botões dentro do card. Com `vista`, a lista abre já
   nessa página; fechar chama `onFecharVista` (volta para a Cena). */
function HistoriasList({ ac, t, lang, currentUserId, userProfile = null, mesaAtivaId = null, abrirNovaHistoriaRef, onDentroDeMenu, onEntrarMesa = null, vista = null, onFecharVista = null, acaoMesa = null, trilhoPaginas = null, pedirNova = false, onNovaAtendida = null, onHistorias = null }) {
  const th = t.historias;
  const { data: histData, isLoading: histLoading, error: histError, refetch } =
    window.useHistoriasData(currentUserId);
  const historias = histLoading ? null : (histData?.historias ?? []);
  const personagens = histData?.personagens ?? [];
  const criaturas = histData?.criaturas ?? [];
  const error = histError ? histError.message : null;

  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState(null);       // história em edição (objeto) ou null
  // Como a janela de edição abre: na aba Capítulos e/ou já com um capítulo novo (Cena).
  const [editarComo, setEditarComo] = useState(null);
  const [excluindo, setExcluindo] = useState(null);     // história alvo do confirm de delete ou null
  const [deleteError, setDeleteError] = useState(null);
  const [lojaAberta, setLojaAberta] = useState(null);  // história com loja aberta como página
  const [gerenciandoConvites, setGerenciandoConvites] = useState(null); // história gerenciando convites
  const [batalhando, setBatalhando] = useState(null); // história com console de batalha aberto

  // Avisa o AdminConsole quando alguma view de página interna (loja/lore/
  // batalha/convites) está aberta, pra ele esconder o pill do topo (seletor
  // de mesa + "Nova história"). Esses controles só fazem sentido na tela
  // inicial — dentro de um menu interno da aventura eles desapareceriam, daí
  // não há mais risco de o pill mostrar uma mesa e o conteúdo abaixo mostrar
  // outra.
  const dentroDeMenu = !!(lojaAberta || batalhando || gerenciandoConvites);
  useEffect(() => {
    if (onDentroDeMenu) onDentroDeMenu(dentroDeMenu);
  }, [dentroDeMenu, onDentroDeMenu]);

  const confirmarExclusao = async () => {
    if (!excluindo) return;
    setDeleteError(null);
    const { error } = await supabaseClient.from('historias').delete().eq('id', excluindo.id);
    if (error) {
      console.error('[historias] delete falhou:', error);
      setDeleteError(error.message);
    } else {
      setExcluindo(null);
      refetch();
    }
  };

  // Pausar/retomar: update direto client-side (RLS por mestre_id já permite),
  // mesmo padrão de estoque_loja/lore_ids — sem RPC. refetch() sincroniza o
  // valor com quem mais consumir historias (ex.: PersonagensList, que usa
  // pausada pra bloquear os botões dos cards de personagem vinculados).
  const togglePausar = async (h) => {
    const { error } = await supabaseClient
      .from('historias')
      .update({ pausada: !h.pausada })
      .eq('id', h.id);
    if (error) {
      console.error('[historias] pausar falhou:', error);
    } else {
      refetch();
    }
  };

  // Limite do plano free (mesma regra que existia no botão flutuante antigo).

  // Expõe abrir() via ref pro botão "Nova história" do pill do topo (shell.jsx)
  // acionar de fora — mesmo padrão de criarRef em batalha.jsx. Respeita o
  // limite do plano free aqui dentro, então o chamador não precisa saber da regra.
  useEffect(() => {
    if (abrirNovaHistoriaRef) {
      abrirNovaHistoriaRef.current = () => setModalOpen(true);
    }
  }, [abrirNovaHistoriaRef]);

  /* "CRIAR MESA" NO MENU LATERAL (15/11/2026, usuário: "No botão 'Escolher
     mesa' faltou a opção 'Criar mesa'"). O menu pede, e quem tem o modal abre
     — mesmo que a lista tenha acabado de montar por causa do pedido. */
  useEffect(() => {
    if (!pedirNova || !Array.isArray(historias)) return;
    setModalOpen(true);
    if (onNovaAtendida) onNovaAtendida();
  }, [pedirNova, historias, onNovaAtendida]);

  /* O menu "Escolher mesa" lista as mesas que o shell carregou na entrada;
     sem este aviso, a mesa recém-criada só aparecia nele depois de recarregar
     a página — e agora é o único lugar de onde se entra numa mesa. */
  useEffect(() => {
    if (onHistorias && histData && Array.isArray(histData.historias)) onHistorias(histData.historias);
  }, [histData, onHistorias]);

  /* A PRIMEIRA MESA (22/10/2026). Quem escolhe "Vou mestrar" na primeira
     entrada cai aqui sem mesa nenhuma. Criada a primeira pelo estado vazio, o
     console já entra nela — senão o Mestre veria o card e teria de adivinhar
     que precisa clicar nele para a navegação da mesa ganhar sentido. */
  const criandoPrimeira = useRef(false);
  useEffect(() => {
    if (!criandoPrimeira.current || mesaAtivaId || !onEntrarMesa) return;
    if (Array.isArray(historias) && historias.length === 1) {
      criandoPrimeira.current = false;
      onEntrarMesa(historias[0].id);
    }
  }, [historias, mesaAtivaId, onEntrarMesa]);

  /* AÇÕES DA MESA PELO MENU (23/10/2026): Pausar, Editar e Excluir moram no
     menu da mesa, na lateral. O pedido chega com um token novo a cada clique;
     esta lista executa uma vez por token, na mesa ativa. */
  const ultimoPedido = useRef(acaoMesa ? acaoMesa.token : null);
  useEffect(() => {
    if (!acaoMesa || acaoMesa.token === ultimoPedido.current || !Array.isArray(historias)) return;
    const mesa = historias.find((h) => h.id === mesaAtivaId);
    if (!mesa) return;
    ultimoPedido.current = acaoMesa.token;
    // 'pausar' saiu em 02/12/2026 (não há mais história pausada).
    if (acaoMesa.acao === 'editar') { setEditarComo(null); setEditando(mesa); }
    else if (acaoMesa.acao === 'excluir') setExcluindo(mesa);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acaoMesa, historias, mesaAtivaId]);

  if (historias === null) {
    return <Carregando lang={lang} />;
  }
  if (error) {
    return (
      <div className="admin-error">
        <div className="err-msg">{error}</div>
        <div className="admin-error-hint">
          {th.lista.erroTabela}
        </div>
      </div>
    );
  }

  // ── Vista pedida pela barra lateral (22/10/2026), sobre a mesa ativa.
  const mesaDaVista = vista && mesaAtivaId ? historias.find((h) => h.id === mesaAtivaId) : null;
  const fecharVista = () => { if (onFecharVista) onFecharVista(); };
  if (mesaDaVista && vista === 'batalha') {
    return (
      <BatalhasHistoriaView historia={mesaDaVista} personagens={personagens} criaturas={criaturas}
        lang={lang} currentUserId={currentUserId} onClose={fecharVista} trilhoPaginas={trilhoPaginas} />
    );
  }
  if (mesaDaVista && vista === 'loja') {
    /* O ESTOQUE NOVO (23/10/2026, aprovado na prévia): lojas por cidade e as
       propostas de venda dos jogadores — ver 06-historias/estoque-mestre.jsx. */
    const Estoque = window.EstoqueMestreView;
    return Estoque
      ? <Estoque historia={mesaDaVista} lang={lang} onChanged={() => refetch()} trilhoPaginas={trilhoPaginas} />
      : <GerenciarLojaView historia={mesaDaVista} t={t} lang={lang}
          onClose={fecharVista} onSaved={() => { refetch(); fecharVista(); }} />;
  }
  if (mesaDaVista && vista === 'convites') {
    return (
      <ConvitesHistoriaView historia={mesaDaVista} t={t} lang={lang}
        onClose={fecharVista} onChanged={() => refetch()} />
    );
  }

  // ── View de página: loja aberta substitui a lista inteira
  if (lojaAberta) {
    return (
      <GerenciarLojaView
        historia={lojaAberta}
        t={t}
        lang={lang}
        onClose={() => setLojaAberta(null)}
        onSaved={() => { setLojaAberta(null); refetch(); }}
      />
    );
  }

  // ── View de página: console de batalha substitui a lista inteira (mesmo padrão da loja)
  if (batalhando) {
    return (
      <BatalhasHistoriaView
        historia={batalhando}
        personagens={personagens}
        criaturas={criaturas}
        lang={lang}
        currentUserId={currentUserId}
        onClose={() => setBatalhando(null)}
      />
    );
  }

  // ── View de página: convites abertos substitui a lista inteira (mesmo padrão da loja)
  if (gerenciandoConvites) {
    return (
      <ConvitesHistoriaView
        historia={gerenciandoConvites}
        t={t}
        lang={lang}
        onClose={() => setGerenciandoConvites(null)}
        onChanged={() => refetch()}
      />
    );
  }

  // Mostra apenas a história da mesa ativa (mesma fonte de mesaAtivaId usada
  // no resto do app — pill do topo, PersonagensList, CentralMensagens etc.).
  // Sem mesaAtivaId resolvido ainda (ex.: primeiro carregamento), mostra tudo
  // pra não esconder histórias enquanto o id sincroniza.
  const historiasFiltradas = mesaAtivaId
    ? historias.filter((h) => h.id === mesaAtivaId)
    : historias;

  return (
    <div className="hist">
      {historias.length === 0 ? (
        <section className="hist-primeira" aria-labelledby="hist-primeira-titulo">
          <SeloMenestrel size={56} />
          <h2 id="hist-primeira-titulo" className="hist-primeira-titulo">{th.lista.primeiraMesaTitulo}</h2>
          <p className="hist-primeira-texto">{th.lista.primeiraMesaTexto}</p>
          <button type="button" className="btn-primary" onClick={() => { criandoPrimeira.current = true; setModalOpen(true); }}>
            <i className="ti ti-plus" aria-hidden="true" />
            {th.lista.criarMesa}
          </button>
        </section>
      ) : (mesaAtivaId && historiasFiltradas.length === 1) ? (
        /* A CENA É A CRÔNICA (23/10/2026): dentro de uma mesa, no lugar do card,
           os capítulos — o em andamento em destaque, os anteriores numa lista. */
        <CenaCronica h={historiasFiltradas[0]} personagens={personagens} lang={lang} trilhoPaginas={trilhoPaginas} onAlterado={refetch}
          /* ESCREVER SÓ O CAPÍTULO DA FOLHA (02/12/2026, usuário: 'Ao clicar em
             "escrever", será possível alterar apenas o texto daquele capítulo
             selecionado'): a janela abre com o texto dele e nada mais. */
          onEscrever={(n) => { setEditarComo({ pagina: 'capitulos', so: n || null }); setEditando(historiasFiltradas[0]); }}
          onNovoCapitulo={() => { setEditarComo({ pagina: 'capitulos', novo: true }); setEditando(historiasFiltradas[0]); }} />
      ) : historiasFiltradas.length === 0 ? (
        <div className="pjs-empty">
          <p>{th.lista.comecarAventura}</p>
        </div>
      ) : (!mesaAtivaId && window.InicioNovidades) ? (
        /* SEM MESA, A PÁGINA INICIAL (15/11/2026): as novidades do sistema no
           lugar dos cards das mesas — ver 06-historias/inicio.jsx. Escolher e
           criar mesa ficou no "Escolher mesa" do menu lateral. */
        <window.InicioNovidades lang={lang} />
      ) : (
        <div className="hist-grid">
          {historiasFiltradas.map((h) => (
            <HistoriaCard
              key={h.id}
              h={h}
              personagens={personagens}
              t={t}
              lang={lang}
              onEdit={() => setEditando(h)}
              onDelete={() => setExcluindo(h)}
              /* Batalhas, Convites e Loja SAÍRAM do card (23/10/2026): moram na
                 barra lateral da mesa (Batalha, Jogadores, Loja) — "Convites não
                 precisa mais pois ele está no menu lateral à esquerda, loja
                 também não precisa" (usuário). As páginas seguem abrindo pela
                 `vista` que o menu manda. */
              /* Pausar saiu (02/12/2026): não há mais história pausada. */
              /* ENTRAR NA MESA (20/09/2026). Com o dropdown do topo removido,
                 o card É o seletor: clicar nele é o gesto que antes era
                 escolher na lista. Só faz sentido quando a lista mostra mais
                 de uma — estando dentro de uma mesa, a lista já está filtrada
                 nela, e um clique que não leva a lugar nenhum engana. */
              onEntrar={!mesaAtivaId && onEntrarMesa ? () => onEntrarMesa(h.id) : null}
            />
          ))}
        </div>
      )}

      {modalOpen && (
        <NovaHistoriaModal
          t={t}
          lang={lang}
          personagens={personagens}
          criaturas={criaturas}
          currentUserId={currentUserId}
          onClose={() => { criandoPrimeira.current = false; setModalOpen(false); }}
          onSaved={() => { setModalOpen(false); refetch(); }}
        />
      )}

      {editando && (
        <NovaHistoriaModal
          t={t}
          lang={lang}
          personagens={personagens}
          criaturas={criaturas}
          currentUserId={currentUserId}
          historiaExistente={editando}
          paginaInicial={editarComo ? editarComo.pagina : undefined}
          novoCapitulo={!!(editarComo && editarComo.novo)}
          /* Pelo "Editar" da lista da aventura, sem a aba Capítulos (02/12/2026,
             usuário: "editar história não será possível criar capítulos ali, os
             capítulos serão criados em 'cena'"). A Cena abre com eles. */
          semCapitulos={!editarComo || editarComo.pagina !== 'capitulos'}
          soCapitulo={editarComo && editarComo.so ? editarComo.so : null}
          /* EXCLUIR NO RODAPÉ DO EDITAR (02/12/2026, usuário: "No menu seletor de
             mesa, remova o botão deletar, o botão deletar vai ficar no rodapé de
             'editar mesa', onde atualmente está 'cancelar', o botão cancelar
             sai"). A confirmação é a de sempre. */
          onExcluir={() => { const h = editando; setEditando(null); setExcluindo(h); }}
          onClose={() => setEditando(null)}
          onSaved={() => { setEditando(null); refetch(); }}
        />
      )}

      {excluindo && (
        <ConfirmarExclusaoHistoriaModal
          historia={excluindo}
          t={t}
          lang={lang}
          error={deleteError}
          onCancel={() => { setExcluindo(null); setDeleteError(null); }}
          onConfirm={confirmarExclusao}
        />
      )}

    </div>
  );
}

/* ── CenaCronica — a Cena da mesa EM CARTÕES (23/10/2026) ─────────────────────
   "A página 'cena' [...] deve conter os cards, e uma reestruturação para
   melhorar e aplicar nosso layout novo." Como Personagens, Batalhas e o
   Diário: o trilho de busca (filtra pelo título e pelo texto) com o + que
   abre um capítulo novo, e cada capítulo num cartão de Personagens — o
   número no retrato, o título, a data e o começo do texto. O em andamento
   (o último) vem primeiro, com o selo em ouro. Clicar abre o capítulo numa
   janela, com o texto inteiro e o "Escrever". Saíram o título da mesa e a
   fileira de protagonistas: o menu lateral diz a mesa, e os personagens têm
   a página deles.

   Antes (23/10/2026, aprovado na prévia): título e protagonistas no alto, o
   capítulo em andamento em destaque e os anteriores numa lista que abria. */
/* A MESA DO JOGADOR (23/10/2026) é esta mesma página, só de leitura
   (`somenteLeitura`): sem o + e sem o "Escrever". E as ANOTAÇÕES: "Seria
   interessante se o personagem pudesse fazer anotações próprias nos
   capítulos" — cada jogador escreve a sua (`anotar`, assinada pelo
   personagem em `autor`) e a mesa toda lê as de todos, o Mestre incluído
   (tabela anotacoes_capitulo, presa ao id do capítulo). */
/* OS CAPÍTULOS NO PADRÃO DOS CARTÕES (04/11/2026, usuário: "Quando o jogador
   clica em mesa, porque os cards dos capítulos não está seguindo o padrão
   [...] que criamos para diário?"). O padrão é o da Ambientação e do Diário:
   18 por página, seis fileiras de três que enchem a página, todos do mesmo
   tamanho (index.css, "OS CARTÕES DOS CAPÍTULOS"). Era 10 em duas colunas
   aqui, e na Mesa do Jogador um capítulo por página (`umPorVez`, 26/10/2026)
   — que saiu: a Mesa e a Cena mostram a mesma grade, e o cartão abre o
   capítulo inteiro para ler. */
const CENA_POR_PAGINA = 18;

/* A IMAGEM DO CAPÍTULO (10/11/2026, usuário: "Na página de Cena, eu quero um
   capítulo por página, um botão para inserir uma imagem que será usada junto
   com o texto do capítulo"). A imagem mora no próprio capítulo, em
   `historias.capitulos[].imagem_url` (o jsonb que já guarda título e texto —
   sem coluna nova), e o arquivo vai para o bucket `avatares`, na pasta de
   quem envia, como a foto do personagem: `<uid>/capitulos/<historia>/<cap>`.
   O bucket aceita até 1 MB; a imagem maior é reduzida no navegador antes. */
const CENA_IMAGEM_MAX = 1024 * 1024;

// Os capítulos com a imagem trocada (url) ou tirada (null) só no de `capId`.
function capitulosComImagem(caps, capId, url) {
  const id = String(capId);
  return (Array.isArray(caps) ? caps : []).map((c) => {
    if (!c || String(c.id) !== id) return c;
    const { imagem_url: _antiga, ...resto } = c;
    return url ? { ...resto, imagem_url: url } : resto;
  });
}

// Reduz a imagem para caber no bucket: lado maior até 1600px, em JPEG.
async function reduzirImagemDoCapitulo(file, lado = 1600, qualidade = 0.85) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, lado / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas');
  cv.width = Math.round(bmp.width * k);
  cv.height = Math.round(bmp.height * k);
  cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
  return new Promise((ok, falha) => cv.toBlob(
    (b) => (b ? ok(b) : falha(new Error('toBlob'))), 'image/jpeg', qualidade));
}

/* UM CAPÍTULO POR PÁGINA NA CENA DO MESTRE (10/11/2026). A Cena deixa a grade
   de cartões e vira a folha do capítulo: título, a imagem junto do texto, o
   texto inteiro e as anotações da mesa, com "Anterior" e "Próximo" embaixo.
   Abre no capítulo em andamento (o último). A Mesa do Jogador (somenteLeitura)
   continua na grade de 04/11/2026 e mostra a imagem ao abrir o capítulo. */
function CenaCronica({ h, personagens, lang, onEscrever, onNovoCapitulo, onAlterado = null, somenteLeitura = false, anotar = false, userId = null, pjId = null, autor = '', trilhoPaginas = null }) {
  const en = lang === 'en';
  const caps = Array.isArray(h.capitulos) ? h.capitulos : [];
  const umPorPagina = !somenteLeitura;
  const [folhaN, setFolhaN] = useState(null); // nº do capítulo na folha; null = o último
  const [imagens, setImagens] = useState({}); // id → url | null, até o refetch chegar
  const [imgEnviando, setImgEnviando] = useState(false);
  const [imgErro, setImgErro] = useState(null);
  const imgInputRef = useRef(null);
  const [tip, abrirTip, fecharTip, manterTip] = useTooltip(60);
  const [aberto, setAberto] = useState(null);
  const [notas, setNotas] = useState(null); // null = carregando
  const [minha, setMinha] = useState('');
  const [salvandoNota, setSalvandoNota] = useState(false);
  const [erroNota, setErroNota] = useState(null);
  const [busca, setBusca] = useState('');
  const [page, setPage] = useState(1);
  /* A LISTA "CAPÍTULOS" DO MENU (02/12/2026): escolher um capítulo abre a folha
     dele; "Novo capítulo" abre a janela de escrever com um em branco. */
  (window.useAbrirPedido || (() => {}))('cena', (n) => { setBusca(''); setPage(1); setFolhaN(Number(n) || null); setPag(0); }, umPorPagina);
  (window.useNovoPedido || (() => {}))('cena', () => { if (onNovoCapitulo) onNovoCapitulo(); }, !somenteLeitura && !!onNovoCapitulo);
  const dataDe = (c) => (c && c.data_capitulo && typeof formatarDataFantasy === 'function'
    ? formatarDataFantasy(c.data_capitulo, lang) : '');
  const paragrafos = (txt) => String(txt || '').split(/\n+/).filter((x) => x.trim())
    .map((par, i) => <p key={i} className="cena-cap-texto">{par}</p>);
  const resumo = (txt) => String(txt || '').replace(/\s+/g, ' ').trim();
  const semAcento = (v) => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const termo = semAcento(busca.trim());
  // Do mais recente ao mais antigo; o último capítulo é o em andamento.
  const todos = caps.map((c, i) => ({ c, n: i + 1, atual: i === caps.length - 1 })).reverse();
  const lista = !termo ? todos : todos.filter(({ c }) => semAcento((c.titulo || '') + ' ' + (c.texto || '')).includes(termo));
  const porPagina = CENA_POR_PAGINA;
  const totalPages = Math.max(1, Math.ceil(lista.length / porPagina));
  const safePage = Math.min(page, totalPages);
  const pagina = lista.slice((safePage - 1) * porPagina, safePage * porPagina);
  const BuscaENovo = window.BestBuscaENovo;
  const Paginacao = window.BestPagination;
  // A folha: os encontrados na ordem do livro (1, 2, 3…); sem escolha, o último.
  const emOrdem = [...lista].reverse();
  const folha = umPorPagina && emOrdem.length
    ? (emOrdem.find((x) => x.n === folhaN) || emOrdem[emOrdem.length - 1]) : null;
  const folhaI = folha ? emOrdem.indexOf(folha) : -1;
  const capAberto = umPorPagina ? folha : (aberto != null ? todos.find((x) => x.n === aberto) : null);
  /* O TEXTO EM PÁGINAS (11/11/2026, usuário: "Na página 'Cena', não teremos
     uma barra vertical. O texto poderá ser navegável por páginas."). O corpo
     do capítulo (texto, imagem e anotações) corre em colunas CSS do tamanho
     da área visível: a altura é a da janela menos o que está acima e a régua
     de baixo, e o que não cabe vira a coluna seguinte, ao lado. Cada coluna é
     uma página; Anterior e Próximo viram a página e, na última, passam ao
     capítulo seguinte. */
  const CENA_PAG_VAO = 48;
  /* AS ANOTAÇÕES À PARTE (11/11/2026, usuário: "A página não vai usar barra
     de rolagem vertical, a área destinada para as anotações será menor"): o
     lado do texto se divide — em cima, as páginas do capítulo; embaixo, as
     anotações, com pouco mais de um terço da altura e rolagem só por dentro. */
  const CENA_NOTAS_FRACAO = 0.36;
  const vistaRef = useRef(null);
  const fluxoRef = useRef(null);
  const navRef = useRef(null);
  const [geo, setGeo] = useState({ w: 0, h: 0 });
  const [pag, setPag] = useState(0);
  const [totalPag, setTotalPag] = useState(1);
  const irUltimaRef = useRef(false);
  const folhaChave = folha ? folha.n : null;
  const medirVista = React.useCallback(() => {
    const v = vistaRef.current;
    if (!v) return;
    const lado = v.closest('.cena-lado') || v;
    const topo = lado.getBoundingClientRect().top;
    // A faixa de Anterior/Próximo subiu para a linha da busca (02/12/2026): nada a reservar embaixo.
    const nav = navRef.current ? navRef.current.offsetHeight : 0;
    const rod = document.getElementById('pg-rodape-slot');
    const reserva = nav + (rod ? rod.offsetHeight : 0) + 40;
    const h = Math.max(240, Math.floor(window.innerHeight - topo - reserva));
    const w = Math.floor(v.clientWidth);
    setGeo((g) => (g.w === w && g.h === h ? g : { w, h }));
  }, []);
  /* SEM BARRA, CONFERIDO (16/11/2026, usuário: "Impeça uso de barra de rolagem
     vertical nas páginas, estou vendo a barra na página 'Cena'"). A conta acima
     estima a reserva de baixo (40px); quando o cabeçalho ou o pé crescem, a
     página passava uns pixels da janela. Depois de assentar, mede o que a área
     de rolagem (.mc-main) ainda excede e tira isso da folha. */
  React.useLayoutEffect(() => {
    if (!umPorPagina || !folha || !geo.h || !vistaRef.current) return;
    const main = vistaRef.current.closest('.mc-main');
    if (!main) return;
    const sobra = main.scrollHeight - main.clientHeight;
    if (sobra > 0 && geo.h > 240) setGeo((g) => ({ ...g, h: Math.max(240, g.h - sobra) }));
  }, [geo.h, umPorPagina, folhaChave]);
  React.useLayoutEffect(() => {
    if (!umPorPagina || !folha) return undefined;
    medirVista();
    window.addEventListener('resize', medirVista);
    const ro = typeof ResizeObserver === 'function' && vistaRef.current ? new ResizeObserver(medirVista) : null;
    if (ro) ro.observe(vistaRef.current);
    return () => { window.removeEventListener('resize', medirVista); if (ro) ro.disconnect(); };
  }, [umPorPagina, folhaChave, medirVista]);
  // Conta as páginas depois de o fluxo assentar (e de novo quando a imagem carrega).
  const contarPaginas = React.useCallback(() => {
    const f = fluxoRef.current;
    if (!f || !geo.w) return;
    const n = Math.max(1, Math.round((f.scrollWidth + CENA_PAG_VAO) / (geo.w + CENA_PAG_VAO)));
    setTotalPag(n);
    if (irUltimaRef.current) { irUltimaRef.current = false; setPag(n - 1); }
    else setPag((p) => Math.min(p, n - 1));
  }, [geo.w]);
  React.useLayoutEffect(() => { contarPaginas(); });
  const temAnterior = folha && (pag > 0 || folhaI > 0);
  const temProxima = folha && (pag < totalPag - 1 || folhaI < emOrdem.length - 1);
  const voltar = () => {
    if (pag > 0) { setPag(pag - 1); return; }
    if (folhaI > 0) { irUltimaRef.current = true; setFolhaN(emOrdem[folhaI - 1].n); }
  };
  const avancar = () => {
    if (pag < totalPag - 1) { setPag(pag + 1); return; }
    if (folhaI < emOrdem.length - 1) { setFolhaN(emOrdem[folhaI + 1].n); setPag(0); }
  };
  // ← e → também viram a página, fora de campo de texto e sem janela aberta.
  useEffect(() => {
    if (!umPorPagina || !folha) return undefined;
    const onKey = (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const alvo = e.target;
      if (alvo && (alvo.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(alvo.tagName))) return;
      if (document.querySelector('.ms-backdrop')) return;
      e.preventDefault();
      if (e.key === 'ArrowLeft') voltar(); else avancar();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const capId = capAberto && capAberto.c.id ? String(capAberto.c.id) : null;
  const imagemDe = (c) => {
    const id = c && c.id != null ? String(c.id) : null;
    if (id && Object.prototype.hasOwnProperty.call(imagens, id)) return imagens[id];
    return (c && c.imagem_url) || null;
  };
  /* Grava a imagem no capítulo lendo os capítulos DO BANCO, não os da tela:
     uma edição salva noutra aba não se perde por causa da imagem. */
  const gravarImagem = async (id, url) => {
    const { data, error } = await supabaseClient.from('historias').select('capitulos').eq('id', h.id).single();
    if (error) throw error;
    const doBanco = Array.isArray(data && data.capitulos) ? data.capitulos : [];
    if (!doBanco.some((c) => c && String(c.id) === id)) {
      throw new Error(en ? 'Save the chapter before adding an image.' : 'Salve o capítulo antes de pôr a imagem.');
    }
    const upd = await supabaseClient.from('historias')
      .update({ capitulos: capitulosComImagem(doBanco, id, url) }).eq('id', h.id);
    if (upd.error) throw upd.error;
    setImagens((m) => ({ ...m, [id]: url }));
    if (onAlterado) onAlterado();
  };
  const inserirImagem = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file || !capId) return;
    setImgErro(null);
    if (!file.type.startsWith('image/')) { setImgErro(en ? 'Choose an image file.' : 'Escolha um arquivo de imagem.'); return; }
    setImgEnviando(true);
    try {
      let arq = file;
      if (arq.size > CENA_IMAGEM_MAX) arq = await reduzirImagemDoCapitulo(file).catch(() => file);
      if (arq.size > CENA_IMAGEM_MAX) {
        throw new Error(en ? 'Image too large (max 1 MB).' : 'Imagem muito grande (máx. 1 MB).');
      }
      const { data: quem } = await supabaseClient.auth.getUser();
      const dono = (quem && quem.user && quem.user.id) || userId || h.mestre_id;
      const path = `${dono}/capitulos/${h.id}/${capId}`;
      const up = await supabaseClient.storage.from('avatares')
        .upload(path, arq, { upsert: true, contentType: arq.type || 'image/jpeg', cacheControl: '3600' });
      if (up.error) throw up.error;
      const { data: pub } = supabaseClient.storage.from('avatares').getPublicUrl(path);
      await gravarImagem(capId, `${pub.publicUrl}?v=${Date.now()}`);
    } catch (err) {
      setImgErro((en ? 'Could not save the image: ' : 'Não deu para salvar a imagem: ') + (err.message || err));
    } finally {
      setImgEnviando(false);
    }
  };
  const tirarImagem = async () => {
    if (!capId) return;
    setImgErro(null); setImgEnviando(true);
    try { await gravarImagem(capId, null); } catch (err) {
      setImgErro((en ? 'Could not remove the image: ' : 'Não deu para tirar a imagem: ') + (err.message || err));
    } finally { setImgEnviando(false); }
  };
  const carregarNotas = async () => {
    if (!capId || !h.id) { setNotas([]); return; }
    const { data, error } = await supabaseClient.from('anotacoes_capitulo')
      .select('id, user_id, autor, texto, updated_at')
      .eq('historia_id', h.id).eq('capitulo_id', capId).order('created_at');
    if (error) { setErroNota(error.message); setNotas([]); return; }
    const lista = data || [];
    setNotas(lista);
    const m = lista.find((n) => n.user_id === userId);
    setMinha(m ? m.texto : '');
  };
  useEffect(() => {
    setNotas(null); setErroNota(null); setMinha('');
    if (capId) carregarNotas();
    /* eslint-disable-next-line */
  }, [capId, h.id]);
  const notaGuardada = ((notas || []).find((n) => n.user_id === userId) || {}).texto || '';
  const salvarNota = async () => {
    if (!capId || !userId) return;
    setSalvandoNota(true); setErroNota(null);
    const texto = minha.trim();
    const { error } = texto
      ? await supabaseClient.from('anotacoes_capitulo').upsert({
          historia_id: h.id, capitulo_id: capId, user_id: userId, personagem_id: pjId || null,
          autor: autor || null, texto, updated_at: new Date().toISOString(),
        }, { onConflict: 'historia_id,capitulo_id,user_id' })
      : await supabaseClient.from('anotacoes_capitulo').delete()
          .eq('historia_id', h.id).eq('capitulo_id', capId).eq('user_id', userId);
    setSalvandoNota(false);
    if (error) { setErroNota(error.message); return; }
    carregarNotas();
  };
  const outrasNotas = (notas || []).filter((n) => !anotar || n.user_id !== userId);
  const tituloDe = (c) => c.titulo || (en ? 'Untitled' : 'Sem título');
  // O texto do capítulo com a imagem junto, na folha e na janela.
  const corpoDoCapitulo = (cap, classe, semImagem = false) => {
    const img = semImagem ? null : imagemDe(cap.c);
    const pars = paragrafos(cap.c.texto);
    return (
      <div className={classe}>
        {img && (
          <figure className="cena-cap-figura">
            <img src={img} alt={en ? `Image for ${tituloDe(cap.c)}` : `Imagem de ${tituloDe(cap.c)}`} loading="lazy"
              onLoad={umPorPagina ? contarPaginas : undefined} />
          </figure>
        )}
        {pars.length ? pars : <p className="cena-cap-texto">{en ? 'No text yet.' : 'Sem texto ainda.'}</p>}
      </div>
    );
  };
  const secaoNotas = () => capId && (
    <section className="cena-notas" aria-label={en ? 'Notes' : 'Anotações'}>
      <h3 className="cena-notas-tit">{en ? 'Notes' : 'Anotações'}</h3>
      {notas === null ? (
        <p className="cena-notas-vazio">{en ? 'Loading notes…' : 'Carregando anotações…'}</p>
      ) : (
        <>
          {outrasNotas.length === 0 && !anotar && (
            <p className="cena-notas-vazio">{en ? 'No one has written notes on this chapter.' : 'Ninguém anotou nada neste capítulo.'}</p>
          )}
          {outrasNotas.map((n) => (
            <article key={n.id} className="cena-nota">
              <b className="cena-nota-autor">{n.autor || (n.user_id === h.mestre_id ? (en ? 'Master' : 'Mestre') : '—')}</b>
              {String(n.texto).split(/\n+/).filter((x) => x.trim()).map((par, i) => <p key={i} className="cena-nota-texto">{par}</p>)}
            </article>
          ))}
          {anotar && (
            <label className="cena-nota-minha">
              <span className="cena-nota-autor">{autor || (en ? 'Your note' : 'Sua anotação')}</span>
              <textarea value={minha} rows={4} onChange={(e) => setMinha(e.target.value)}
                placeholder={en ? 'What your character remembers, suspects or wants to do…' : 'O que seu personagem lembra, suspeita ou quer fazer…'} />
            </label>
          )}
        </>
      )}
      {erroNota && <p className="cena-notas-erro" role="alert">{erroNota}</p>}
    </section>
  );

  /* AS AÇÕES DO CAPÍTULO SÃO CÍRCULOS NA BARRA DA BUSCA (28/11/2026, usuário: "Na
     página 'cena', os botões inserir imagem, escrever, etc vão ser só um círculo
     igual 'nova cena'"). O mesmo botão redondo do + (btn-icon best-botao-novo),
     logo depois dele; o nome mora no balão. */
  /* O TRILHO PEQUENO, COMO O DA FICHA (02/12/2026, usuário: "Não teremos botão
     de buscar. E o trilho ali será menor, como em Ficha"). As ações viram
     botões da pílula (.mc-acao: ícone e nome), a mesma do trilho da ficha; a
     busca e o + saíram — o capítulo novo vem da lista "Capítulos" do menu. */
  const acaoTrilho = (icone, rotulo, onClick, disabled) => (
    <button type="button" className="mc-acao cena-acao-circulo" aria-label={rotulo}
      disabled={disabled} onClick={() => { fecharTip(); onClick(); }}>
      <i className={'ti ' + icone} aria-hidden="true" /><span className="mc-acao-rotulo">{rotulo}</span>
    </button>
  );
  const acoesDaFolha = folha ? (
    <>
      <input ref={imgInputRef} type="file" accept="image/*" hidden onChange={inserirImagem} data-testid="cena-imagem-input" />
      <span className="trilho-solto livro-trilho cena-trilho-acoes">
        {acaoTrilho('ti-photo', imgEnviando ? (en ? 'Saving…' : 'Salvando…')
          : imagemDe(folha.c) ? (en ? 'Change image' : 'Trocar imagem') : (en ? 'Insert image' : 'Inserir imagem'),
          () => imgInputRef.current && imgInputRef.current.click(), imgEnviando || !capId)}
        {imagemDe(folha.c) && acaoTrilho('ti-trash', en ? 'Remove image' : 'Tirar imagem', tirarImagem, imgEnviando)}
        {/* Só o capítulo da folha (02/12/2026): leva o número dele. */}
        {acaoTrilho('ti-pencil', en ? 'Write' : 'Escrever', () => onEscrever && onEscrever(folha.n))}
      </span>
      {/* ANTERIOR E PRÓXIMO NA LINHA DA BUSCA (02/12/2026, usuário: 'Na página
          "cena", os botões "anterior, voltar" ficam na linha do botão de buscar,
          e não teremos o texto "Capítulo 4 de 4"'). A faixa de baixo saiu. */}
      <span className="trilho-solto livro-trilho cena-folha-nav-busca">
        <button type="button" className="mc-acao" disabled={!temAnterior} onClick={voltar}>
          <i className="ti ti-chevron-left" aria-hidden="true" /><span className="mc-acao-rotulo">{en ? 'Previous' : 'Anterior'}</span>
        </button>
        <button type="button" className="mc-acao" disabled={!temProxima} onClick={avancar}>
          <span className="mc-acao-rotulo">{en ? 'Next' : 'Próximo'}</span><i className="ti ti-chevron-right" aria-hidden="true" />
        </button>
      </span>
    </>
  ) : null;

  return (
    <div className={'pjs cena-cartoes' + (umPorPagina ? ' cena-folhas' : '')}>
      {/* O trilho da página com as páginas da Mesa (Cena, Batalha, Loja) antes
          da busca e do +, numa pílula só (04/11/2026). */}
      {/* A busca fica só na grade do Jogador (a Mesa dele, somente leitura): os
          Capítulos do Mestre não têm busca nem + (02/12/2026). */}
      {somenteLeitura && BuscaENovo && (
        <div className={'cartoes-barra' + (trilhoPaginas ? ' livro-trilho trilho-unido' : '')}>
          <BuscaENovo
            antes={trilhoPaginas}
            ac={ADMIN_COPY[lang] || ADMIN_COPY.pt}
            placeholder={en ? 'Search' : 'Buscar'}
            query={busca}
            setQuery={(v) => { setBusca(v); setPage(1); setFolhaN(null); setPag(0); }}
            podeCriar={false} />
        </div>
      )}
      {!somenteLeitura && acoesDaFolha && <div className="cartoes-barra cena-barra">{acoesDaFolha}</div>}
      {caps.length === 0 ? (
        <div className="best-empty">{somenteLeitura
          ? (en ? 'No chapters yet. The chronicle begins when the Master writes it.' : 'Nenhum capítulo ainda. A crônica começa quando o Mestre escrever.')
          : (en ? 'No chapters yet. Start the chronicle of this table with the +.' : 'Nenhum capítulo ainda. Comece a crônica desta mesa pelo +.')}</div>
      ) : pagina.length === 0 ? (
        <div className="best-empty">{en ? `No chapter matches "${busca.trim()}".` : `Nenhum capítulo com "${busca.trim()}".`}</div>
      ) : folha ? (
        <>
          <article className="cena-folha" aria-labelledby="cena-folha-tit">
            {imgErro && <p className="cena-notas-erro" role="alert">{imgErro}</p>}
            {/* METADE E METADE (11/11/2026, usuário: "a imagem deve ocupar metade
                da página, a descrição do capítulo e as anotações a outra metade.
                Pode recortar a imagem para ficar vertical"): com imagem, a folha
                é uma grade de duas colunas — a arte à esquerda, recortada na
                altura da página (object-fit: cover), e à direita as páginas do
                texto e das anotações. Sem imagem, o texto ocupa a largura toda. */}
            <div className={'cena-palco' + (imagemDe(folha.c) ? ' tem-imagem' : '')}>
              {imagemDe(folha.c) && (
                <figure className="cena-palco-arte" style={{ height: geo.h ? geo.h + 'px' : undefined }}>
                  <img src={imagemDe(folha.c)} alt={en ? `Image for ${tituloDe(folha.c)}` : `Imagem de ${tituloDe(folha.c)}`} />
                </figure>
              )}
              <div className="cena-lado" style={{ height: geo.h ? geo.h + 'px' : undefined }}>
                {/* As páginas: a vista recorta, o fluxo corre em colunas e desliza. */}
                <div ref={vistaRef} className="cena-paginas"
                  style={{
                    height: geo.h ? Math.round(geo.h * (capId ? 1 - CENA_NOTAS_FRACAO : 1)) + 'px' : undefined,
                    '--cena-pag-h': (geo.h || 480) + 'px',
                  }}>
                  <div ref={fluxoRef} className="cena-paginas-fluxo"
                    style={geo.w ? {
                      columnWidth: geo.w + 'px', columnGap: CENA_PAG_VAO + 'px',
                      transform: `translateX(${-pag * (geo.w + CENA_PAG_VAO)}px)`,
                    } : undefined}>
                    {/* A DATA ABRE O TEXTO (16/11/2026, usuário: 'o texto "Em andamento · 29
                        de Mês da Justiça" pode ficar acima do texto'): sai do cabeçalho,
                        que fica só com o título e as ações, e encabeça a primeira página. */}
                    {/* O TÍTULO NA PÁGINA (28/11/2026, usuário: "o título vai ficar na
                        página, isso vai remover essa linha da tela"): o cabeçalho da
                        folha, com a régua dele, saiu; o título abre o texto. */}
                    <h2 id="cena-folha-tit" className="cena-folha-tit cena-folha-tit--pagina">{tituloDe(folha.c)}</h2>
                    {(folha.atual || dataDe(folha.c)) && (
                      <p className="cena-folha-meta">
                        {[folha.atual ? (en ? 'In progress' : 'Em andamento') : '', dataDe(folha.c)].filter(Boolean).join(' · ')}
                      </p>
                    )}
                    {corpoDoCapitulo(folha, 'cena-folha-corpo', true)}
                  </div>
                </div>
                {secaoNotas()}
              </div>
            </div>
            <Tooltip tip={tip} onEnter={manterTip} onLeave={fecharTip} />
          </article>
        </>
      ) : (
        <>
          <div className="pjs-grid cena-grade">
            {pagina.map(({ c, n, atual }) => {
              const abrir = () => setAberto(n);
              return (
                <div key={c.id || n} className="pj-card-wrap">
                  <article className={'pj-card is-clickable cena-cartao' + (atual ? ' is-atual' : '')} role="button" tabIndex={0}
                    onClick={abrir}
                    onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); abrir(); } }}>
                    <div className="pj-card-body">
                      <div className="pj-card-portrait is-empty cena-cartao-num" aria-hidden="true">
                        <span className="pj-card-portrait-mono">{n}</span>
                      </div>
                      <div className="pj-card-info">
                        <header className="pj-card-head">
                          <div className="pj-name-linha">
                            <div className="pj-name">{tituloDe(c)}</div>
                          </div>
                        </header>
                        <div className="pj-meta-linhas">
                          <div className="pj-meta pj-meta--quem">
                            <span>{en ? `Chapter ${n}` : `Capítulo ${n}`}</span>
                            {dataDe(c) && (
                              <>
                                <span className="sep" aria-hidden="true">·</span>
                                <span>{dataDe(c)}</span>
                              </>
                            )}
                          </div>
                          <div className="pj-meta pj-meta--estagio">
                            {resumo(c.texto) || (en ? 'No text yet.' : 'Sem texto ainda.')}
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                </div>
              );
            })}
          </div>
          {totalPages > 1 && Paginacao && (
            <Paginacao page={page} safePage={safePage} totalPages={totalPages} setPage={setPage} lang={lang} />
          )}
        </>
      )}

      {!umPorPagina && capAberto && (
        <ModalShell
          title={tituloDe(capAberto.c)}
          lang={lang}
          size="lg"
          onClose={() => setAberto(null)}
          onCancel={() => setAberto(null)}
          cancelLabel={en ? 'Close' : 'Fechar'}
          {...(anotar && capId
            ? { onConfirm: salvarNota, confirmLabel: salvandoNota ? (en ? 'Saving…' : 'Salvando…') : (en ? 'Save note' : 'Salvar anotação'),
                confirmDisabled: salvandoNota || notas === null || minha.trim() === notaGuardada.trim() }
            : {})}
        >
          <p className="cena-modal-meta">
            {en ? `Chapter ${capAberto.n}` : `Capítulo ${capAberto.n}`}
            {capAberto.atual ? (en ? ' · in progress' : ' · em andamento') : ''}
            {dataDe(capAberto.c) ? ' · ' + dataDe(capAberto.c) : ''}
          </p>
          {corpoDoCapitulo(capAberto, 'cena-modal-texto')}
          {secaoNotas()}
        </ModalShell>
      )}
      {/* O TRILHO DE BAIXO DA CENA (02/11/2026): a data, o lugar, a hora e o
          tempo (CardDataJogoAtual, 10-shell) entram aqui por portal. */}
      <div id="pg-rodape-slot" className="pg-rodape" />
    </div>
  );
}

function HistoriaCard({ h, personagens, t, lang, onEdit, onDelete, onManageLoja, onManageConvites, onBatalhas, onTogglePausar, onEntrar = null }) {
  const th = t.historias;
  const protags = (h.protagonista_ids || [])
    .map((id) => personagens.find((x) => x.id === id))
    .filter(Boolean)
    .map((p) => `${p.nome}${p.sobrenome ? ' ' + p.sobrenome : ''}`);
  const qtdLoja = (() => {
    const el = h.estoque_loja;
    if (!el) return 0;
    if (Array.isArray(el)) return el.length;
    if (el && Array.isArray(el.comercios))
      return el.comercios.reduce((sum, c) => sum + (Array.isArray(c.itens) ? c.itens.length : 0), 0);
    return 0;
  })();
  const en = lang === 'en';
  const [tip, abrirTip, fecharTip, manterTip] = useTooltip(60);
  // Antes era só um useState local (nunca persistia, resetava a cada render).
  // Agora vem direto da coluna historias.pausada — refetch() no toggle mantém sincronizado.
  const pausada = !!h.pausada;
  /* O WRAPPER EXISTE PELO FILETE (20/09/2026). O card sobe 3px no hover, mas a
     elevação não pode morar no próprio .hist-card: ele tem `backdrop-filter`,
     e um elemento que combina backdrop-filter com transform perde o ::before
     de 2px do topo — o filete de gradiente some justamente enquanto o mouse
     está em cima. É a mesma razão pela qual o card de personagem eleva pelo
     .pj-card-wrap e não por si mesmo. */
  /* O clique que ENTRA na mesa é o do card inteiro, mas ele não pode roubar os
     botões de dentro (Loja, Convites, Batalhas, editar, excluir). `closest` no
     alvo resolve: veio de dentro de um botão, o card não se mete. É mais
     robusto que stopPropagation em cada botão — um botão novo entra na regra
     sozinho, sem ninguém lembrar de blindá-lo. */
  const aoClicarNoCard = onEntrar
    ? (e) => { if (!e.target.closest('button')) onEntrar(); }
    : undefined;

  return (
    <>
    <div
      className={'hist-card-wrap' + (onEntrar ? ' is-entravel' : '')}
      onClick={aoClicarNoCard}
      role={onEntrar ? 'button' : undefined}
      tabIndex={onEntrar ? 0 : undefined}
      onKeyDown={onEntrar ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onEntrar(); } } : undefined}
      aria-label={onEntrar ? (lang === 'en' ? `Open table ${h.titulo}` : `Entrar na mesa ${h.titulo}`) : undefined}
    >
    <article className="hist-card">
      <header className="hist-card-head">

        {/* Botões de contexto (esquerda).

            O "Lore" (ícone de livro) saiu daqui em 17/09/2026, a pedido do
            usuário. Ele abria o GerenciarLoreView como página sobre a lista, e
            ficou redundante no mesmo dia em que o Mestre ganhou as seções
            Lugares e NPCs na própria barra lateral: é a MESMA tela, travada
            num tipo e lendo a mesa ativa, a um clique em vez de três.

            A terceira aba daquela tela — Criatura, que disponibilizava
            criatura pra história — não tinha equivalente no menu lateral, e
            por isso não foi só uma remoção: a função virou o botão de olho da
            tabela de Criaturas (09-bestiario/bestiario.jsx). Ver
            lore-fora-do-card.test.jsx. */}
        {(onBatalhas || onManageConvites || onManageLoja) && (
          <div className="hist-card-actions">
            {onBatalhas && (
              <button className="btn-icon btn-sm" onClick={onBatalhas} aria-label={th.card.batalhas}
                onMouseEnter={(e) => abrirTip(e, th.card.batalhas)} onMouseLeave={fecharTip}>
                <i className="ti ti-sword" />
              </button>
            )}
            {onManageConvites && (
              <button className="btn-icon btn-sm" onClick={onManageConvites} aria-label={th.card.convites}
                onMouseEnter={(e) => abrirTip(e, th.card.convites)} onMouseLeave={fecharTip}>
                <i className="ti ti-mail" />
              </button>
            )}
            {onManageLoja && (
              <button className="btn-icon btn-sm" onClick={onManageLoja} aria-label={th.card.loja}
                onMouseEnter={(e) => abrirTip(e, interpolate(th.card.lojaTip, { qtd: qtdLoja }))} onMouseLeave={fecharTip}>
                <i className="ti ti-building-store" />
              </button>
            )}
          </div>
        )}

        {/* Título + protagonistas em linha (sem data, sem eyebrow) */}
        <div className="hist-card-head-main">
          {/* Sem o selo "Pausada" (20/09/2026, pedido do usuário). O estado
              não some da tela: o botão de ação ao lado já alterna entre pausar
              e iniciar, com o ícone e o tooltip dizendo qual é qual. */}
          <div className="hist-title">{h.titulo}</div>
          {protags.length > 0 && (
            <div className="hist-card-protags">
              {protags.join(' · ')}
            </div>
          )}
          {h.introducao && (
            <div className="hist-card-intro">
              {h.introducao.split(/\n+/).map((par, i) => (
                <p key={i}>{par}</p>
              ))}
            </div>
          )}
        </div>

        {/* Ações à direita (topo direito absoluto): pausar/iniciar · editar · excluir */}
        {(onEdit || onDelete) && (
          <div className="hist-card-actions hist-card-actions--right">
            {onEdit && onTogglePausar && (
              <button className="btn-icon btn-sm" onClick={onTogglePausar}
                aria-label={pausada ? (en ? 'Resume story' : 'Iniciar aventura') : (en ? 'Pause story' : 'Pausar aventura')}
                onMouseEnter={(e) => abrirTip(e, pausada ? (en ? 'Resume' : 'Iniciar') : (en ? 'Pause' : 'Pausar'))} onMouseLeave={fecharTip}>
                <i className={pausada ? 'ti ti-player-play' : 'ti ti-player-pause'} />
              </button>
            )}
            {onEdit && (
              <button className="btn-icon btn-sm" onClick={onEdit} aria-label={th.card.editar}
                onMouseEnter={(e) => abrirTip(e, th.card.editar)} onMouseLeave={fecharTip}>
                <i className="ti ti-pencil" />
              </button>
            )}
            {onDelete && (
              <button className="btn-icon btn-danger btn-sm" onClick={onDelete} aria-label={th.card.excluir}
                onMouseEnter={(e) => abrirTip(e, th.card.excluir)} onMouseLeave={fecharTip}>
                <i className="ti ti-trash" />
              </button>
            )}
          </div>
        )}

      </header>
    </article>
    </div>
    {/* O BALÃO FICA FORA DO WRAPPER (20/09/2026), e isto é obrigatório, não
        arrumação: o .hist-card-wrap ganhou `transform` para subir 3px no
        hover, e transform cria BLOCO DE CONTENÇÃO para descendentes
        `position: fixed`. O .mn-tip é fixed com coordenadas de viewport
        (getBoundingClientRect), então dentro do wrapper ele passava a medir a
        partir do canto do card e aterrissava em cima dele — tapando o filete
        de 2px do topo, que foi reportado quatro vezes como "o card perde a
        borda colorida no hover".

        Mesma armadilha que o .pj-card-wrap documenta desde 17/09/2026. Aqui
        basta ser IRMÃO do wrapper: o .hist-grid que o contém não tem
        transform nenhum, então o fixed volta a medir pelo viewport. */}
    <Tooltip tip={tip} onEnter={manterTip} onLeave={fecharTip} abaixo />
    </>
  );
}

// Modal de confirmação para excluir uma história
function ConfirmarExclusaoHistoriaModal({ historia, t, lang, error, onCancel, onConfirm }) {
  const th = t.historias;
  return (
    <ModalShell
      title={th.excluirModal.titulo}
      lang={lang}
      size="sm"
      onClose={onCancel}
      onCancel={onCancel}
      onConfirm={onConfirm}
      confirmLabel={th.excluirModal.confirmar}
    >
      <p className="subhead">
        {interpolate(th.excluirModal.aviso, { titulo: historia.titulo })}
      </p>
      {error && <div className="err-msg">{error}</div>}
    </ModalShell>
  );
}

/* ============================== [24] Gerenciar Loja ============================== */
// Helpers locais (mesma implementação do bestiário — src/09-bestiario/bestiario.jsx —
// copiados para evitar dependência de runtime entre fases; bestiario.jsx não expõe
// essas funções no window). Mantém o padrão visual "Pedra & Bronze" (.best/.best-chip/
// .best-table-wrap etc, CSS em index.css seção "BESTIÁRIO (09)") consistente entre as
// duas telas. Qualquer ajuste nesse molde deve ser replicado nos dois arquivos.

/* ── Tooltip de chip — aparece abaixo do elemento, padrão Pedra & Bronze ── */
function useBestTip() {
  const [tip, setTip] = useState(null);
  const timerRef = useRef(null);
  const show = React.useCallback((e, label) => {
    clearTimeout(timerRef.current);
    const rect = e.currentTarget.getBoundingClientRect();
    timerRef.current = setTimeout(() => setTip({ rect, label }), 400);
  }, []);
  const hide = React.useCallback(() => { clearTimeout(timerRef.current); setTip(null); }, []);
  return [tip, show, hide];
}
/* O BALÃO NA PELE ÚNICA (19/11/2026, revisão do design system): até aqui
   este balão tinha estilo próprio escrito no componente (outro fundo, outro
   aro) e saía no document.body, fora do .menestrel-ui — onde os tokens não
   alcançam. Agora é o .mn-tip de todo o sistema, virado para baixo. */
function BestTip({ tip }) {
  if (!tip) return null;
  const { rect, label } = tip;
  return ReactDOM.createPortal(
    <div className="mn-tip" role="tooltip" data-tip-flip="below"
      style={{ left: rect.left + rect.width / 2, top: rect.top, pointerEvents: 'none' }}>
      <p className="mn-tip-desc">{label}</p>
    </div>,
    document.querySelector('.menestrel-ui') || document.body
  );
}

/* ── Mapa de ícones Tabler por grupo de item — mesmo mapa do bestiário (ItensList) ── */
const LOJA_CHIP_ICON = {
  all:           'ti-list',
  Animais:       'ti-paw',
  Armaduras:     'ti-shield',
  Armas:         'ti-sword',
  'Consumíveis': 'ti-bottle',
  Diario:        'ti-notebook',
  Instrumentos:  'ti-music',
  Itens:         'ti-box',
  // ti-gem NÃO existe no Tabler v3 — o chip de Minerais saía vazio (15/09/2026).
  // Mesma escolha do bestiário (CHIP_ICON, 09-bestiario/bestiario.jsx).
  Minerais:      'ti-diamond',
  Moedas:        'ti-coins',
  Propriedades:  'ti-home',
  Recipientes:   'ti-bucket',
  'Serviços':    'ti-tools',
  Transportes:   'ti-horse',
  Vestimentas:   'ti-shirt',
};

/* ── ChipIcon — chip que mostra só ícone + tooltip abaixo ── */
function ChipIcon({ value, label, active, onClick }) {
  const [tip, showTip, hideTip] = useBestTip();
  const icon = LOJA_CHIP_ICON[value] || 'ti-tag';
  return (
    <>
      <button
        type="button"
        className={'best-chip best-chip--icon' + (active ? ' is-active' : '')}
        onClick={onClick}
        onMouseEnter={(e) => showTip(e, label)}
        onMouseLeave={hideTip}
        aria-label={label}
        title="">
        <i className={'ti ' + icon} aria-hidden="true" />
      </button>
      <BestTip tip={tip} />
    </>
  );
}

/* Ordenação por clique no cabeçalho — mesma lógica do bestiário (useSort). */
function useLojaSort(data, fields) {
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState('asc');
  const toggleSort = (key) => {
    setSortKey((prev) => { if (prev === key) { setSortDir((d) => d === 'asc' ? 'desc' : 'asc'); return key; } setSortDir('asc'); return key; });
  };
  const sorted = useMemo(() => {
    if (!sortKey || !data) return data || [];
    return [...data].sort((a, b) => {
      const get = fields && fields[sortKey] ? fields[sortKey] : (row) => row[sortKey];
      const va = get(a) ?? '';
      const vb = get(b) ?? '';
      const cmp = typeof va === 'number' && typeof vb === 'number'
        ? va - vb
        : String(va).localeCompare(String(vb), 'pt-BR', { sensitivity: 'base' });
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [data, sortKey, sortDir, fields]);
  return { sorted, sortKey, sortDir, toggleSort };
}

/* Cabeçalho clicável com indicador de ordenação — mesmo visual do bestiário (SortHead). */
function LojaSortHead({ col, sortKey, sortDir, toggleSort, children, ...rest }) {
  const active = sortKey === col;
  return (
    <th onClick={() => toggleSort(col)} className="loja-sort-th" {...rest}>
      <span>
        {children}
        <span className="loja-sort-indicator" style={{ opacity: active ? 1 : 0.3, color: active ? '#B59136' : 'inherit' }}>
          {active && sortDir === 'desc' ? '▼' : '▲'}
        </span>
      </span>
    </th>
  );
}

/* Quantas linhas cabem na altura visível (em vez de PAGE_SIZE fixo). */
function useFitPageSize(wrapRef, opts) {
  const o = opts || {};
  const reserved = o.reserved != null ? o.reserved : 96;
  const min = o.min || 3;
  const fallbackRowH = o.rowH || 42;
  const rowHRef = React.useRef(null);
  const [size, setSize] = useState(o.fallback || 10);
  const calc = () => {
    const w = wrapRef.current;
    if (!w) return null;
    if (rowHRef.current == null) {
      const r = w.querySelector('tbody tr:not(.best-detail)');
      if (r) { const h = r.getBoundingClientRect().height; if (h > 0) rowHRef.current = h; }
    }
    const rowH = rowHRef.current || fallbackRowH;
    const thead = w.querySelector('thead');
    const headH = thead ? thead.getBoundingClientRect().height : 40;
    const top = w.getBoundingClientRect().top;
    const avail = window.innerHeight - top - reserved - headH;
    return Math.max(min, Math.floor(avail / rowH));
  };
  useEffect(() => { const n = calc(); if (n != null && n !== size) setSize(n); });
  useEffect(() => {
    const onResize = () => { const n = calc(); if (n != null) setSize((prev) => prev === n ? prev : n); };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return size;
}

function LojaPagePagination({ page, safePage, totalPages, setPage, lang }) {
  const [tip, abrirTip, fecharTip, manterTip] = useTooltip(60);
  const en = lang === 'en';
  const items = Array.from({ length: totalPages }, (_, i) => i + 1)
    .filter((p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
    .reduce((acc, p, idx, arr) => { if (idx > 0 && p - arr[idx - 1] > 1) acc.push('\u2026'); acc.push(p); return acc; }, []);
  return (
    <div className="best-pag">
      <button className="best-page-btn" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={safePage === 1} {...propsTip(abrirTip, fecharTip, en ? 'Previous' : 'Anterior')}>‹</button>
      {items.map((p, idx) => p === '\u2026'
        ? <span key={`ell-${idx}`} className="best-page-ellipsis">…</span>
        : <button key={p} className={'best-page-btn' + (p === safePage ? ' is-active' : '')} onClick={() => setPage(p)}>{p}</button>)}
      <button className="best-page-btn" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={safePage === totalPages} {...propsTip(abrirTip, fecharTip, en ? 'Next' : 'Pr\u00f3xima')}>›</button>
      <Tooltip tip={tip} onEnter={manterTip} onLeave={fecharTip} />
    </div>
  );
}

// Preço por extenso: só a primeira moeda leva a palavra (23/10/2026, usuário):
// "1 moeda de ouro e 2 de prata", "1 moeda de ouro, 2 de prata e 3 de cobre".
// A regra mora em precoPorExtenso (01-core); aqui só o zero vira Grátis.
function precoTextoLoja(latao, en) {
  const fn = (typeof precoPorExtenso === 'function' && precoPorExtenso) || window.precoPorExtenso;
  const gratis = en ? 'Free' : 'Grátis';
  if (!latao || latao <= 0) return gratis;
  return fn ? fn(latao, en ? 'en' : 'pt', gratis) : String(latao);
}

// ── migrarEstoqueLoja — normaliza formato antigo (array flat) para o novo
// (objeto com array de comércios). Idempotente.
// Formato novo: { comercios: [{id, nome, ativo, itens:[{entryId,slug,...}]}] }
// Entrada sem entryId (02/10/2026) ganha um: a chuva gravava a água assim, e
// o balcão do jogador não abre nem vende o que não tem entryId.
function comEntryId(itens) {
  const lista = Array.isArray(itens) ? itens : [];
  return lista.some((e) => e && !e.entryId)
    ? lista.map((e) => (e && !e.entryId ? { ...e, entryId: novoInstanceId() } : e))
    : lista;
}
function migrarEstoqueLoja(raw) {
  if (!raw) return { comercios: [] };
  // Já no formato novo
  if (raw && typeof raw === 'object' && !Array.isArray(raw) && Array.isArray(raw.comercios)) {
    const comercios = raw.comercios.map((c) => {
      const itens = comEntryId(c && c.itens);
      return itens === (c && c.itens) ? c : { ...c, itens };
    });
    return comercios.every((c, i) => c === raw.comercios[i]) ? raw : { ...raw, comercios };
  }
  // Formato legado: array flat de entradas → migra para 1 comércio padrão "Estoque"
  const itens = comEntryId(Array.isArray(raw) ? raw : []);
  return {
    comercios: itens.length > 0
      ? [{ id: novoInstanceId(), nome: 'Estoque', ativo: true, itens }]
      : [],
  };
}

// v4 — múltiplos comércios (barra lateral) + toggle habilitar/desabilitar.
function GerenciarLojaView({ historia, t: tc, lang, onClose, onSaved }) {
  const [tip, abrirTip, fecharTip, manterTip] = useTooltip(60);
  const tl = tc.historias.loja;
  const en = lang === 'en';
  const { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, Input } = (typeof UI !== 'undefined' ? UI : {});

  // ── Estado principal: { comercios: [{id, nome, ativo, itens:[]}] }
  const [lojaData, setLojaData] = useState(() => migrarEstoqueLoja(historia.estoque_loja));

  // Comércio selecionado no sidebar
  const [comercioSelId, setComercioSelId] = useState(() => {
    const d = migrarEstoqueLoja(historia.estoque_loja);
    return d.comercios.length > 0 ? d.comercios[0].id : null;
  });

  // Modal de criação/renomear comércio
  const [modalComercio, setModalComercio] = useState(null); // null | 'criar' | {id, nome} (editar)
  const [nomeComercioInput, setNomeComercioInput] = useState('');
  // Modal de confirmação de remoção de comércio
  const [confirmRemoverComercio, setConfirmRemoverComercio] = useState(null); // null | id

  const [catalogo, setCatalogo] = useState(null);
  const [busca, setBusca] = useState('');
  const [buscaEstoque, setBuscaEstoque] = useState('');
  const [grupoFiltro, setGrupoFiltro] = useState('');
  const [grupoFiltroEstoque, setGrupoFiltroEstoque] = useState('');
  const [escolhido, setEscolhido] = useState(null);
  const [precoOverride, setPrecoOverride] = useState('');
  const [estoqueInicial, setEstoqueInicial] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [abaLoja, setAbaLoja] = useState('catalogo');
  const buscaRef = useRef(null);
  const catListRef = useRef(null);
  const [pageEstoque, setPageEstoque] = useState(1);
  const estoqueWrapRef = useRef(null);
  const [pageCat, setPageCat] = useState(1);
  const catWrapRef = useRef(null);

  // ── Comércio atualmente selecionado (objeto)
  const comercioSel = useMemo(
    () => lojaData.comercios.find((c) => c.id === comercioSelId) || null,
    [lojaData.comercios, comercioSelId]
  );

  // Itens do comércio selecionado
  const estoque = comercioSel?.itens || [];

  // ── Helpers para mutação do lojaData ──────────────────────────────────────────
  const mutarComercio = (id, fn) => {
    setLojaData((prev) => ({
      ...prev,
      comercios: prev.comercios.map((c) => c.id === id ? { ...c, ...fn(c) } : c),
    }));
  };

  // Carrega catálogo completo uma vez
  useEffect(() => {
    (async () => {
      const { data, error } = await fetchCatalogoCompleto();
      if (error) setError(error.message);
      else setCatalogo(data || []);
    })();
  }, []);

  useEffect(() => {
    if (catalogo && buscaRef.current) buscaRef.current.focus();
  }, [catalogo !== null]);

  useEffect(() => {
    if (catListRef.current) catListRef.current.scrollTop = 0;
    setPageCat(1);
    setEscolhido(null);
  }, [busca, grupoFiltro]);

  useEffect(() => { setPageEstoque(1); }, [buscaEstoque, grupoFiltroEstoque]);

  useEffect(() => {
    setEscolhido(null);
    setPrecoOverride('');
    setEstoqueInicial('');
  }, [grupoFiltro]);

  // Reseta busca e seleção ao trocar de comércio
  useEffect(() => {
    setBusca('');
    setBuscaEstoque('');
    setGrupoFiltro('');
    setGrupoFiltroEstoque('');
    setEscolhido(null);
    setPageCat(1);
    setPageEstoque(1);
    setAbaLoja('catalogo');
  }, [comercioSelId]);

  const PAGE_SIZE_ESTOQUE = 7;
  const PAGE_SIZE_CAT     = 10;   // 15/09/2026, a pedido do usuário

  const catalogoBySlug = useMemo(() => {
    const map = {};
    (catalogo || []).forEach((it) => { map[it.slug] = it; });
    return map;
  }, [catalogo]);

  const grupos = useMemo(
    () => catalogo
      ? Array.from(new Set(catalogo.map((i) => i.grupo).filter(Boolean))).sort()
      : [],
    [catalogo]
  );

  const gruposEstoque = useMemo(
    () => Array.from(new Set(
      estoque.map((e) => catalogoBySlug[e.slug]?.grupo).filter(Boolean)
    )).sort(),
    [estoque, catalogoBySlug]
  );

  const {
    sorted: estoqueSorted, sortKey: sortKeyEstoque, sortDir: sortDirEstoque, toggleSort: toggleSortEstoque,
  } = useLojaSort(estoque, {
    nome:    (e) => catalogoBySlug[e.slug]?.nome || e.slug,
    preco:   (e) => e.preco_latao_override != null ? e.preco_latao_override : (catalogoBySlug[e.slug]?.valor_latao ?? 0),
    estoque: (e) => e.estoque == null ? Infinity : e.estoque,
  });

  const {
    sorted: catalogoSorted, sortKey: sortKeyCat, sortDir: sortDirCat, toggleSort: toggleSortCat,
  } = useLojaSort(catalogo, {
    nome: (it) => it.nome, grupo: (it) => it.grupo || '',
    valor: (it) => it.valor_latao ?? 0, preco: (it) => it.valor_latao ?? 0,
  });

  const normalize = (s) => (s || '').toString().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const termos = useMemo(() => normalize(busca).split(/\s+/).filter(Boolean), [busca]);
  const termosEstoque = useMemo(() => normalize(buscaEstoque).split(/\s+/).filter(Boolean), [buscaEstoque]);

  const filtrados = useMemo(() => {
    if (!catalogoSorted) return [];
    return catalogoSorted.filter((it) => {
      if (grupoFiltro && it.grupo !== grupoFiltro) return false;
      if (termos.length === 0) return true;
      const nome = normalize(it.nome);
      const desc = normalize(it.descricao || '');
      const orig = normalize(it.origem || '');
      return termos.every((t) => nome.includes(t) || desc.includes(t) || orig.includes(t));
    });
  }, [catalogoSorted, grupoFiltro, termos]);

  const estoqueFiltrado = useMemo(() => {
    return (estoqueSorted || []).filter((e) => {
      const cat = catalogoBySlug[e.slug];
      if (grupoFiltroEstoque && cat?.grupo !== grupoFiltroEstoque) return false;
      if (termosEstoque.length === 0) return true;
      const nome = normalize(cat?.nome || e.slug);
      // Nome E descrição (24/09/2026), como o catálogo logo acima.
      const desc = normalize((cat && cat.descricao) || '');
      return termosEstoque.every((t) => nome.includes(t) || desc.includes(t));
    });
  }, [estoqueSorted, termosEstoque, catalogoBySlug, grupoFiltroEstoque]);

  const matchCampo = (it) => {
    if (termos.length === 0) return null;
    if (termos.every((t) => normalize(it.nome).includes(t))) return null;
    if (termos.every((t) => normalize(it.descricao || '').includes(t))) return 'descricao';
    if (termos.every((t) => normalize(it.origem || '').includes(t))) return 'origem';
    return 'misto';
  };

  const totalPagesEstoque = Math.max(1, Math.ceil(estoqueFiltrado.length / PAGE_SIZE_ESTOQUE));
  const safePageEstoque   = Math.min(pageEstoque, totalPagesEstoque);
  const estoqueSlice      = estoqueFiltrado.slice((safePageEstoque - 1) * PAGE_SIZE_ESTOQUE, safePageEstoque * PAGE_SIZE_ESTOQUE);
  const totalPagesCat     = Math.max(1, Math.ceil(filtrados.length / PAGE_SIZE_CAT));
  const safePageCat       = Math.min(pageCat, totalPagesCat);
  const filtradosSlice    = filtrados.slice((safePageCat - 1) * PAGE_SIZE_CAT, safePageCat * PAGE_SIZE_CAT);

  const selecionarItem = (it) => {
    if (escolhido?.slug === it.slug) {
      setEscolhido(null); setPrecoOverride(''); setEstoqueInicial('');
    } else {
      setEscolhido(it); setPrecoOverride(''); setEstoqueInicial('');
    }
  };

  // Adicionar item ao comércio selecionado
  const adicionarAoEstoque = () => {
    if (!escolhido || !comercioSelId) return;
    const novaEntrada = {
      entryId: novoInstanceId(),
      slug: escolhido.slug,
      preco_latao_override: precoOverride === '' ? null : Math.max(0, parseInt(precoOverride, 10) || 0),
      estoque: estoqueInicial === '' ? null : Math.max(0, parseInt(estoqueInicial, 10) || 0),
    };
    mutarComercio(comercioSelId, (c) => ({ itens: [...c.itens, novaEntrada] }));
    setEscolhido(null); setPrecoOverride(''); setEstoqueInicial('');
  };

  const removerEntrada = (entryId) => {
    if (!comercioSelId) return;
    mutarComercio(comercioSelId, (c) => ({ itens: c.itens.filter((e) => e.entryId !== entryId) }));
  };

  // Toggle habilitar/desabilitar comércio
  const toggleAtivo = (id) => {
    setLojaData((prev) => ({
      ...prev,
      comercios: prev.comercios.map((c) => c.id === id ? { ...c, ativo: !c.ativo } : c),
    }));
  };

  // Criar comércio novo
  const criarComercio = () => {
    const nome = nomeComercioInput.trim();
    if (!nome) return;
    const novoId = novoInstanceId();
    setLojaData((prev) => ({
      ...prev,
      comercios: [...prev.comercios, { id: novoId, nome, ativo: true, itens: [] }],
    }));
    setComercioSelId(novoId);
    setModalComercio(null);
    setNomeComercioInput('');
  };

  // Renomear comércio
  const renomearComercio = () => {
    const nome = nomeComercioInput.trim();
    if (!nome || !modalComercio?.id) return;
    mutarComercio(modalComercio.id, () => ({ nome }));
    setModalComercio(null);
    setNomeComercioInput('');
  };

  // Remover comércio (e seus itens)
  const removerComercio = (id) => {
    setLojaData((prev) => {
      const restantes = prev.comercios.filter((c) => c.id !== id);
      return { ...prev, comercios: restantes };
    });
    if (comercioSelId === id) {
      setComercioSelId((prev) => {
        const restantes = lojaData.comercios.filter((c) => c.id !== id);
        return restantes.length > 0 ? restantes[0].id : null;
      });
    }
    setConfirmRemoverComercio(null);
  };

  /* ── Salvar sozinho, e fechar a loja enquanto edita (15/09/2026) ──
     "Ao adicionar um item, salvar automaticamente. Remover botão de salvar."
     e "Enquanto o mestre estiver editando a loja, ela automaticamente fecha e
     bloqueia para compra dos jogadores para impedir erros."

     Toda mudança em lojaData (item, comércio, renomear, mostrar/ocultar) cai
     no debounce abaixo. Junto vai `editando_em`, o carimbo que fecha a loja
     para os jogadores; um intervalo o renova enquanto a tela está aberta, e a
     saída o apaga. Sem renovação ele expira sozinho (LOJA_EDICAO_TTL_MS), para
     uma aba fechada no tapa não deixar a loja trancada. */
  const gravarLoja = React.useCallback(async (dados, editando) => {
    setSaving(true);
    setError(null);
    const payload = { ...dados, editando_em: editando ? new Date().toISOString() : null };
    const { error } = await supabaseClient
      .from('historias')
      .update({ estoque_loja: payload })
      .eq('id', historia.id);
    setSaving(false);
    if (error) {
      console.error('[loja] save falhou:', error);
      setError(error.message);
      return false;
    }
    return true;
  }, [historia.id]);

  // Cópia viva para o heartbeat e para a saída (que rodam fora do render).
  const lojaDataRef = useRef(lojaData);
  useEffect(() => { lojaDataRef.current = lojaData; }, [lojaData]);

  const primeiroSalvamento = useRef(true);
  useEffect(() => {
    if (primeiroSalvamento.current) { primeiroSalvamento.current = false; return undefined; }
    const id = setTimeout(() => { gravarLoja(lojaData, true); }, 400);
    return () => clearTimeout(id);
  }, [lojaData, gravarLoja]);

  // Cadeado: carimba ao entrar, renova enquanto edita, solta ao sair.
  useEffect(() => {
    gravarLoja(lojaDataRef.current, true);
    const id = setInterval(() => { gravarLoja(lojaDataRef.current, true); }, Math.floor(LOJA_EDICAO_TTL_MS / 3));
    return () => {
      clearInterval(id);
      // O `.then` dispara a consulta: sem ele o supabase-js nunca a envia e o
      // cadeado só caía pelo TTL (02/10/2026).
      supabaseClient.from('historias')
        .update({ estoque_loja: { ...lojaDataRef.current, editando_em: null } })
        .eq('id', historia.id)
        .then(({ error }) => { if (error) console.error('[loja] soltar cadeado falhou:', error); });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historia.id]);

  if (!Table) {
    return (
      <div className="fp-page"><div className="fp-card loja-mng-v3-page">
        <div className="fp-card-top">
          <header className="ms-header loja-mng-v3-page-header">
            <button type="button" className="btn-icon btn-sm" onClick={onClose} aria-label={en ? 'Back to stories' : 'Voltar às histórias'}>
              <i className="ti ti-arrow-left" />
            </button>
            <h2 className="ms-title">{historia.titulo}</h2>
          </header>
        </div>
        <div className="loja-mng-v3-fallback">
          Componentes do kit não carregados. Confira o <code>src/components/ui-bridge.ts</code> e o import dele no <code>main.tsx</code>.
        </div>
      </div></div>
    );
  }

  /* Mesmo invólucro das outras páginas do Mestre (fp-page > fp-card), como o
     GerenciarLoreView — sem ele a loja ficava sem a moldura do card e o
     cabeçalho parecia de outro sistema (15/09/2026). */
  return (
    <div className="fp-page">
    <div className="fp-card loja-mng-v3-page">
      <div className="fp-card-top">
        <header className="ms-header loja-mng-v3-page-header">
          <button
            type="button"
            className="btn-icon btn-sm"
            /* Sai E recarrega a lista: com o autosave não há mais botão de
               salvar, e voltar não pode deixar o menu com dados velhos. */
            onClick={() => (onSaved ? onSaved() : onClose())}
            aria-label={en ? 'Back to stories' : 'Voltar às histórias'}>
            <i className="ti ti-arrow-left" />
          </button>
          <div className="loja-mng-v3-header-content">
            <div className="loja-mng-v3-page-eyebrow">
              <i className="ti ti-building-store" aria-hidden="true" />
              {historia.titulo}
            </div>
            <h2 className="ms-title">{tl.shop}</h2>
          </div>
          {/* O botão Salvar saiu em 15/09/2026: tudo grava sozinho. Fica só o
              aviso de que a gravação está em curso. */}
          <span className="loja-mng-v4-salvando" aria-live="polite">{saving ? tl.saving : ''}</span>
          <button
            type="button"
            className="btn-icon btn-sm"
            {...propsTip(abrirTip, fecharTip, en ? 'New commerce' : 'Novo comércio')}
            aria-label={en ? 'New commerce' : 'Novo comércio'}
            onClick={() => { setNomeComercioInput(''); setModalComercio('criar'); }}>
            <i className="ti ti-plus" aria-hidden="true" />
          </button>
        </header>
      </div>

      {/* Modais no ModalShell (15/09/2026): eram markup próprio
          (loja-comercio-modal), com cara diferente do resto do sistema. */}
        {modalComercio && (
          <ModalShell
            title={modalComercio === 'criar'
              ? (en ? 'New commerce' : 'Novo comércio')
              : (en ? 'Rename commerce' : 'Renomear comércio')}
            lang={lang}
            size="sm"
            onClose={() => { setModalComercio(null); setNomeComercioInput(''); }}
            onCancel={() => { setModalComercio(null); setNomeComercioInput(''); }}
            onConfirm={modalComercio === 'criar' ? criarComercio : renomearComercio}
            confirmLabel={modalComercio === 'criar' ? (en ? 'Create' : 'Criar') : (en ? 'Rename' : 'Renomear')}
            confirmDisabled={!nomeComercioInput.trim()}>
            <label className="diario-field-label" htmlFor="loja-nome-comercio">
              {en ? 'Name' : 'Nome'}
            </label>
            <input
              id="loja-nome-comercio"
              className="diario-input"
              type="text"
              autoFocus
              placeholder={en ? 'e.g. Tavern of Saravossa' : 'ex: Taverna de Saravossa'}
              value={nomeComercioInput}
              onChange={(e) => setNomeComercioInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { modalComercio === 'criar' ? criarComercio() : renomearComercio(); } }}
              maxLength={60}
            />
          </ModalShell>
        )}

        {/* Confirmação de exclusão do comércio */}
        {confirmRemoverComercio && (() => {
          const c = lojaData.comercios.find((x) => x.id === confirmRemoverComercio);
          return (
            <ModalShell
              title={en ? 'Delete commerce?' : 'Excluir comércio?'}
              lang={lang}
              size="sm"
              onClose={() => setConfirmRemoverComercio(null)}
              onCancel={() => setConfirmRemoverComercio(null)}
              onConfirm={() => removerComercio(confirmRemoverComercio)}
              confirmLabel={en ? 'Delete' : 'Excluir'}>
              <p className="subhead">
                {en
                  ? `"${c?.nome}" and all its items will be permanently removed.`
                  : `"${c?.nome}" e todos os seus itens serão removidos permanentemente.`}
              </p>
            </ModalShell>
          );
        })()}

        <div className="loja-mng-v3-page-body">
          {catalogo === null ? (
            <Carregando lang={lang} />
          ) : (
            <div className="loja-mng-v4-layout">

              {/* ══════ SIDEBAR — lista de comércios ══════ */}
              <aside className="loja-mng-v4-sidebar">
                {/* O título "Comércios" e o + saíram daqui em 15/09/2026: o +
                    agora mora na linha do título da página, à direita. */}
                {lojaData.comercios.length === 0 ? (
                  <div className="loja-mng-v4-sidebar-empty">
                    <i className="ti ti-store-off" aria-hidden="true" />
                    <span>{en ? 'No commerces yet' : 'Nenhum comércio ainda'}</span>
                  </div>
                ) : (
                  <ul className="loja-mng-v4-sidebar-list">
                    {lojaData.comercios.map((c) => (
                      <li
                        key={c.id}
                        className={'loja-mng-v4-sidebar-item' + (c.id === comercioSelId ? ' is-active' : '') + (!c.ativo ? ' is-disabled' : '')}
                        onClick={() => setComercioSelId(c.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setComercioSelId(c.id)}>

                        {/* Ícone de status (ativo/oculto) */}
                        <span
                          className={'loja-mng-v4-status-dot' + (c.ativo ? ' is-ativo' : ' is-oculto')}
                          {...propsTip(abrirTip, fecharTip, c.ativo
                            ? (en ? 'Visible to players' : 'Visível para jogadores')
                            : (en ? 'Hidden from players' : 'Oculto dos jogadores'))}
                          aria-label={c.ativo ? (en ? 'Enabled' : 'Habilitado') : (en ? 'Disabled' : 'Desabilitado')} />

                        <span className="loja-mng-v4-sidebar-nome">{c.nome}</span>
                        <span className="loja-mng-v4-sidebar-count">{c.itens.length}</span>

                        {/* As ações saíram daqui em 15/09/2026 ("os botões de
                            editar e excluir loja estão repetidos, eu quero eles
                            junto com o título, e não a esquerda"): a lista só
                            escolhe o comércio; mostrar/ocultar, renomear e
                            excluir moram na linha do título, à direita. */}
                      </li>
                    ))}
                  </ul>
                )}
              </aside>

              {/* ══════ PAINEL PRINCIPAL ══════ */}
              <div className="loja-mng-v4-main">
                {!comercioSel ? (
                  <div className="loja-mng-v4-no-sel">
                    <i className="ti ti-store" aria-hidden="true" />
                    <span>
                      {lojaData.comercios.length === 0
                        ? (en ? 'Create a commerce to start adding items.' : 'Crie um comércio para começar a adicionar itens.')
                        : (en ? 'Select a commerce on the left.' : 'Selecione um comércio à esquerda.')}
                    </span>
                    {lojaData.comercios.length === 0 && (
                      <button
                        type="button"
                        className="btn-primary btn-sm"
                        style={{ marginTop: 12 }}
                        onClick={() => { setNomeComercioInput(''); setModalComercio('criar'); }}>
                        <i className="ti ti-plus" aria-hidden="true" />
                        {en ? ' New commerce' : ' Novo comércio'}
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    {/* Cabeçalho do comércio selecionado com badge de status */}
                    {/* Título + ações na MESMA linha (15/09/2026): "coloque os
                        botões 'mostrar para jogadores', 'renomear' e 'excluir'
                        inline com o título da loja, e remover 'oculto dos
                        jogadores'". O selo escrito saiu; o estado continua no
                        ícone do olho e no seu tooltip. */}
                    <div className="loja-mng-v4-comercio-header">
                      <span className="loja-mng-v4-comercio-nome">
                        {comercioSel.nome}
                      </span>
                      <span className="loja-mng-v4-comercio-acoes">
                        <button
                          type="button"
                          className={'btn-icon btn-sm loja-mng-v4-toggle-btn' + (comercioSel.ativo ? ' is-ativo' : '')}
                          {...propsTip(abrirTip, fecharTip, comercioSel.ativo
                            ? (en ? 'Hide from players' : 'Ocultar dos jogadores')
                            : (en ? 'Show to players' : 'Mostrar para jogadores'))}
                          aria-label={comercioSel.ativo
                            ? (en ? 'Hide from players' : 'Ocultar dos jogadores')
                            : (en ? 'Show to players' : 'Mostrar para jogadores')}
                          onClick={() => toggleAtivo(comercioSel.id)}>
                          <i className={'ti ' + (comercioSel.ativo ? 'ti-eye' : 'ti-eye-off')} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="btn-icon btn-sm"
                          {...propsTip(abrirTip, fecharTip, en ? 'Rename' : 'Renomear')}
                          aria-label={en ? 'Rename' : 'Renomear'}
                          onClick={() => { setNomeComercioInput(comercioSel.nome); setModalComercio({ id: comercioSel.id, nome: comercioSel.nome }); }}>
                          <i className="ti ti-pencil" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="btn-icon btn-sm loja-mng-v4-remove-btn"
                          {...propsTip(abrirTip, fecharTip, en ? 'Delete' : 'Excluir')}
                          aria-label={en ? 'Delete' : 'Excluir'}
                          onClick={() => setConfirmRemoverComercio(comercioSel.id)}>
                          <i className="ti ti-trash" aria-hidden="true" />
                        </button>
                      </span>
                    </div>

                    {/* Tabs catálogo / estoque */}
                    <div className="loja-mng-v3-tabs">
                      <button
                        type="button"
                        className={'loja-mng-v3-tab' + (abaLoja === 'catalogo' ? ' is-active' : '')}
                        onClick={() => setAbaLoja('catalogo')}>
                        {en ? 'Catalogue' : 'Catálogo'}
                        <span className="loja-mng-v3-tab-badge">{filtrados.length}</span>
                      </button>
                      <button
                        type="button"
                        className={'loja-mng-v3-tab' + (abaLoja === 'estoque' ? ' is-active' : '')}
                        onClick={() => setAbaLoja('estoque')}>
                        {en ? 'Stock' : 'Estoque'}
                        <span className="loja-mng-v3-tab-badge">{estoque.length}</span>
                      </button>
                    </div>

                    <div className="loja-mng-v3-grid">

                      {/* ── CATÁLOGO ── */}
                      <section className="loja-mng-v3-panel loja-mng-v3-panel--cat" style={{ display: abaLoja === 'catalogo' ? 'flex' : 'none' }}>
                        <div className="loja-mng-v3-toolbar" style={{ paddingBottom: grupoFiltro !== '' ? 20 : undefined }}>
                          <div className="loja-mng-v3-search">
                            <i className="ti ti-eye busca-ic" aria-hidden="true" />
                            <input
                              ref={buscaRef}
                              type="search"
                              placeholder={en ? 'Search' : 'Buscar'}
                              value={busca}
                              onChange={(e) => setBusca(e.target.value)} />
                            {busca && (
                              <button type="button" className="loja-mng-v3-search-clear" onClick={() => setBusca('')} aria-label={tl.clear}>
                                <i className="ti ti-x" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                          <div className="best-chips loja-mng-v3-chips">
                            <ChipIcon value="all" label={tl.allGroups} active={grupoFiltro === ''} onClick={() => setGrupoFiltro('')} />
                            {grupos.map((g) => (
                              <ChipIcon key={g} value={g} label={g} active={grupoFiltro === g} onClick={() => setGrupoFiltro(g)} />
                            ))}
                          </div>
                        </div>

                        {/* Valor e estoque agora em MODAL (15/09/2026): "Ao
                            clicar no ícone do catálogo, abrir um modal para
                            selecionar valor e estoque". Era uma gaveta inline
                            acima da tabela. */}
                        {escolhido && (
                          <ModalShell
                            title={<><i className="ti ti-shopping-bag det-title-ic" aria-hidden="true" /> {escolhido.nome}</>}
                            lang={lang}
                            size="sm"
                            extraClass="loja-add-modal"
                            onClose={() => { setEscolhido(null); setPrecoOverride(''); setEstoqueInicial(''); }}
                            onCancel={() => { setEscolhido(null); setPrecoOverride(''); setEstoqueInicial(''); }}
                            onConfirm={adicionarAoEstoque}
                            confirmLabel={tl.addToShop}>
                            {/* Textos no padrão do projeto (15/09/2026): subhead
                                para o destino, `diario-field-label` em cada campo
                                (é o rótulo que o resto dos modais usa) e a nota
                                por último. Os espaços vêm das classes, não de
                                margens soltas — antes o destino colava no rótulo
                                do primeiro campo. */}
                            {/* Só o nome do comércio: o prefixo "Adicionando em:"
                                saiu a pedido do usuário (15/09/2026). */}
                            <p className="subhead loja-add-modal-destino">
                              <i className="ti ti-store" aria-hidden="true" />{' '}
                              <strong>{comercioSel.nome}</strong>
                            </p>
                            <div className="loja-add-modal-campos">
                              <label className="loja-add-modal-campo">
                                <span className="diario-field-label">{tl.price}</span>
                                <input
                                  className="diario-input"
                                  type="number" min="0" autoFocus
                                  placeholder={String(escolhido.valor_latao ?? 0)}
                                  value={precoOverride}
                                  onChange={(ev) => setPrecoOverride(ev.target.value)}
                                  onKeyDown={(ev) => { if (ev.key === 'Enter') adicionarAoEstoque(); }} />
                                {/* O valor lido nas moedas maiores (23/10/2026). Vazio = o do catálogo. */}
                                {typeof window.ajudaDoPreco === 'function' && (
                                  <span className="campo-preco-ajuda">
                                    {window.ajudaDoPreco(precoOverride !== '' ? precoOverride : (escolhido.valor_latao ?? 0), en ? 'en' : 'pt')}
                                  </span>
                                )}
                              </label>
                              {/* Rótulo "Quantidade" (22/10/2026): sem ele o campo
                                  ficava mais alto que o do Preço — "os campos
                                  desalinhados, escreva 'quantidade' acima do
                                  campo". Era sem rótulo desde 15/09/2026. O ∞
                                  segue dizendo o padrão. */}
                              <label className="loja-add-modal-campo">
                                <span className="diario-field-label">{en ? 'Quantity' : 'Quantidade'}</span>
                                <input
                                  className="diario-input"
                                  type="number" min="0"
                                  placeholder="∞"
                                  value={estoqueInicial}
                                  onChange={(ev) => setEstoqueInicial(ev.target.value)}
                                  onKeyDown={(ev) => { if (ev.key === 'Enter') adicionarAoEstoque(); }} />
                              </label>
                            </div>
                     </ModalShell>
                        )}

                        <div className="loja-mng-v3-cat-list best best-auto" ref={catWrapRef} style={{ paddingBottom: totalPagesCat <= 1 ? 20 : 0 }}>
                          {filtrados.length === 0 ? (
                            <div className="best-empty">{tl.none}</div>
                          ) : (
                            <>
                              <div className="best-table-wrap" ref={catListRef}>
                                <Table>
                                  {/* Duas colunas (15/09/2026): o nome numa, o
                                      grupo na outra — "coloque 'águia' em uma
                                      coluna e 'animais' em outra" —, e o preço
                                      sai: quem define o valor é o modal. */}
                                  <TableHeader><TableRow>
                                    <LojaSortHead col="nome" sortKey={sortKeyCat} sortDir={sortDirCat} toggleSort={toggleSortCat}>{en ? 'Item' : 'Item'}</LojaSortHead>
                                    <LojaSortHead col="grupo" sortKey={sortKeyCat} sortDir={sortDirCat} toggleSort={toggleSortCat}>{en ? 'Group' : 'Grupo'}</LojaSortHead>
                                    {/* Valor de tabela, em latão (15/09/2026): é o
                                        número que o modal usa como padrão quando o
                                        Mestre deixa o preço em branco. */}
                                    <LojaSortHead col="valor" sortKey={sortKeyCat} sortDir={sortDirCat} toggleSort={toggleSortCat}>{en ? 'Value' : 'Valor'}</LojaSortHead>
                                  </TableRow></TableHeader>
                                  <TableBody>
                                    {filtradosSlice.map((it) => {
                                      const mc = matchCampo(it);
                                      const sel = escolhido?.slug === it.slug;
                                      return (
                                        <TableRow key={it.slug} className={sel ? 'on' : ''} onClick={() => selecionarItem(it)} role="button" tabIndex={0} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && selecionarItem(it)}>
                                          <TableCell className="loja-mng-v3-td--nome">
                                            <span className="best-name">
                                              {it.nome}
                                              {mc && <span className={'loja-mng-v3-match loja-mng-v3-match--' + mc}>{' '}({mc === 'descricao' ? tl.inDesc : mc === 'origem' ? tl.inOrig : tl.inDetails})</span>}
                                            </span>
                                          </TableCell>
                                          <TableCell className="loja-mng-v3-td--grupo">{it.grupo || '—'}</TableCell>
                                          <TableCell className="loja-mng-v3-td--valor">{precoTextoLoja(it.valor_latao ?? 0, en)}</TableCell>
                                        </TableRow>
                                      );
                                    })}
                                  </TableBody>
                                </Table>
                              </div>
                              {totalPagesCat > 1 && <LojaPagePagination page={pageCat} safePage={safePageCat} totalPages={totalPagesCat} setPage={setPageCat} lang={lang} />}
                            </>
                          )}
                        </div>
                      </section>

                      {/* ── ESTOQUE ── */}
                      <section className="loja-mng-v3-panel" style={{ display: abaLoja === 'estoque' ? 'flex' : 'none' }}>
                        <div className="loja-mng-v3-toolbar" style={{ paddingBottom: grupoFiltroEstoque !== '' ? 20 : undefined }}>
                          <div className="loja-mng-v3-search">
                            <i className="ti ti-eye busca-ic" aria-hidden="true" />
                            <input type="search" placeholder={en ? 'Search' : 'Buscar'} value={buscaEstoque} onChange={(e) => setBuscaEstoque(e.target.value)} />
                            {buscaEstoque && (
                              <button type="button" className="loja-mng-v3-search-clear" onClick={() => setBuscaEstoque('')} aria-label={tl.clear}>
                                <i className="ti ti-x" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                          {estoque.length > 0 && (
                            <div className="best-chips loja-mng-v3-chips">
                              <ChipIcon value="all" label={tl.allGroups} active={grupoFiltroEstoque === ''} onClick={() => setGrupoFiltroEstoque('')} />
                              {gruposEstoque.map((g) => (
                                <ChipIcon key={g} value={g} label={g} active={grupoFiltroEstoque === g} onClick={() => setGrupoFiltroEstoque(g)} />
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="loja-mng-v3-estoque-body best best-auto" ref={estoqueWrapRef} style={{ paddingBottom: totalPagesEstoque <= 1 ? 20 : 0 }}>
                          {estoque.length === 0 ? (
                            <div className="loja-mng-v3-empty">
                              <i className="ti ti-shopping-bag-x" aria-hidden="true" />
                              <span>{tl.empty}</span>
                            </div>
                          ) : estoqueFiltrado.length === 0 ? (
                            <div className="best-empty">{tl.none}</div>
                          ) : (
                            <>
                              <div className="best-table-wrap">
                                <Table>
                                  <TableHeader><TableRow>
                                    <LojaSortHead col="nome" sortKey={sortKeyEstoque} sortDir={sortDirEstoque} toggleSort={toggleSortEstoque}>{en ? 'Item' : 'Item'}</LojaSortHead>
                                    <LojaSortHead col="preco" sortKey={sortKeyEstoque} sortDir={sortDirEstoque} toggleSort={toggleSortEstoque}>{en ? 'Price' : 'Preço'}</LojaSortHead>
                                    <LojaSortHead col="estoque" sortKey={sortKeyEstoque} sortDir={sortDirEstoque} toggleSort={toggleSortEstoque} title={en ? 'Stock' : 'Estoque'}>
                                      <i className="ti ti-packages" aria-hidden="true" />
                                    </LojaSortHead>
                                    <TableHead className="loja-mng-v3-th--action" />
                                  </TableRow></TableHeader>
                                  <TableBody>
                                    {estoqueSlice.map((e) => {
                                      const cat = catalogoBySlug[e.slug];
                                      const precoFinal = e.preco_latao_override != null ? e.preco_latao_override : (cat?.valor_latao ?? 0);
                                      const estoqueQtd = e.estoque == null ? '∞' : String(e.estoque);
                                      const semEstoque = e.estoque != null && e.estoque === 0;
                                      return (
                                        <TableRow key={e.entryId}>
                                          <TableCell className="loja-mng-v3-td--nome">
                                            <span className="loja-mng-v3-row-grupo">{cat?.grupo || '—'}</span>
                                            <span className="best-name">{cat?.nome || `(? ${e.slug})`}</span>
                                          </TableCell>
                                          <TableCell className="loja-mng-v3-td--preco">{precoTextoLoja(precoFinal, en)}</TableCell>
                                          <TableCell style={{ color: semEstoque ? '#E57373' : undefined }}>{estoqueQtd}</TableCell>
                                          <TableCell className="loja-mng-v3-td--action">
                                            <button type="button" className="loja-mng-v3-remove" onClick={() => removerEntrada(e.entryId)} {...propsTip(abrirTip, fecharTip, tl.remove)} aria-label={`${tl.remove} ${cat?.nome || e.slug}`}>
                                              <i className="ti ti-x" aria-hidden="true" />
                                            </button>
                                          </TableCell>
                                        </TableRow>
                                      );
                                    })}
                                  </TableBody>
                                </Table>
                              </div>
                              {totalPagesEstoque > 1 && <LojaPagePagination page={pageEstoque} safePage={safePageEstoque} totalPages={totalPagesEstoque} setPage={setPageEstoque} lang={lang} />}
                            </>
                          )}
                        </div>
                      </section>

                    </div>
                  </>
                )}
              </div>

            </div>
          )}

          {error && <div className="err-msg" style={{ marginTop: 12 }}>{error}</div>}
        </div>
      <Tooltip tip={tip} onEnter={manterTip} onLeave={fecharTip} />
    </div>
    </div>
  );
}

function NovaHistoriaModal({ t, lang, personagens, currentUserId, onClose, onSaved, historiaExistente = null, paginaInicial = 'historia', novoCapitulo = false, semCapitulos = false, onExcluir = null, soCapitulo = null }) {
  const [tip, abrirTip, fecharTip, manterTip] = useTooltip(60);
  const tn = t.historias.novaModal;
  const isEdit = !!historiaExistente;
  const en = lang === 'en';
  const [titulo, setTitulo] = useState(isEdit ? (historiaExistente.titulo || '') : '');
  const [reino, setReino] = useState(isEdit ? (historiaExistente.reino || '') : '');
  const [reinosDisponiveis, setReinosDisponiveis] = useState([]); // entradas tipo 'reino' do diário desta história (só edit — história nova ainda não tem id)
  const [reinoOpen, setReinoOpen] = useState(false);
  const [lugaresDaMesa, setLugaresDaMesa] = useState([]);
  /* O LOCAL DO CAPÍTULO SÃO AS CIDADES DO SISTEMA (02/12/2026, usuário: "Nos
     capítulos, o local são cidades do sistema"): o catálogo do mundo
     (cidades sem historia_id), sem o modelo "nova-cidade". */
  useEffect(() => {
    if (!novoCapitulo) return undefined;
    let cancel = false;
    Promise.resolve(supabaseClient.from('cidades').select('slug, nome').is('historia_id', null))
      .then(({ data }) => {
        if (cancel) return;
        setLugaresDaMesa([...new Set((data || []).filter((c) => c.slug !== 'nova-cidade')
          .map((c) => String(c.nome || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt')));
      })
      .catch(() => {});
    return () => { cancel = true; };
  }, [novoCapitulo]);
  // O "Novo capítulo" da Cena (02/12/2026): a janela é só o capítulo novo.
  const soNovo = !!novoCapitulo && paginaInicial === 'capitulos' && !soCapitulo;
  const reinoRef = React.useRef(null);
  const [introducao, setIntroducao] = useState(isEdit ? (historiaExistente.introducao || '') : '');

  // Capítulos: array de { id, titulo, texto } — ordem é a ordem na array.
  // Mestre pode adicionar quantos quiser; cada capítulo tem título e corpo livre.
  const [capitulos, setCapitulos] = useState(() => {
    if (isEdit && Array.isArray(historiaExistente.capitulos) && historiaExistente.capitulos.length > 0) {
      // imagem_url (10/11/2026): a imagem posta na Cena atravessa a edição.
      // local (02/12/2026): o lugar do capítulo, escolhido no "Novo capítulo".
      const lista = historiaExistente.capitulos.map((c, i) => ({ id: c.id ?? `cap-${Date.now()}-${i}`, titulo: c.titulo ?? '', texto: c.texto ?? '', data_capitulo: c.data_capitulo ?? null, imagem_url: c.imagem_url ?? null, local: c.local ?? null }));
      // "Novo capítulo" da Cena (23/10/2026): a janela já abre com um em branco no fim.
      return novoCapitulo ? [...lista, { id: `cap-${Date.now()}-novo`, titulo: '', texto: '', data_capitulo: null }] : lista;
    }
    return novoCapitulo ? [{ id: `cap-${Date.now()}-novo`, titulo: '', texto: '', data_capitulo: null }] : [];
  });

  const addCapitulo = () =>
    setCapitulos((prev) => [...prev, { id: `cap-${Date.now()}-${prev.length}`, titulo: '', texto: '', data_capitulo: null }]);

  const updateCapitulo = (id, field, value) =>
    setCapitulos((prev) => prev.map((c) => c.id === id ? { ...c, [field]: value } : c));

  const removeCapitulo = (id) =>
    setCapitulos((prev) => prev.filter((c) => c.id !== id));

  const moveCapitulo = (id, dir) =>
    setCapitulos((prev) => {
      const idx = prev.findIndex((c) => c.id === id);
      if (idx < 0) return prev;
      const next = [...prev];
      const swap = idx + dir;
      if (swap < 0 || swap >= next.length) return prev;
      [next[idx], next[swap]] = [next[swap], next[idx]];
      return next;
    });

  const [dataInicio, setDataInicio] = useState(
    isEdit
      ? (historiaExistente.data_inicio || '')
      : new Date().toISOString().slice(0, 10)
  );
  const [dataJogo, setDataJogo] = useState(
    isEdit && historiaExistente.data_jogo
      ? historiaExistente.data_jogo
      : { dia: 1, mes: 1, ano: 0 }
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [pagina, setPagina] = useState(paginaInicial === 'capitulos' ? 'capitulos' : 'historia'); // 'historia' | 'capitulos'

  // Busca os reinos já cadastrados no diário desta história (RPC listar_lore_historia,
  // igual ao GerenciarLoreModal em diario.jsx) pra oferecer como dropdown no campo Reino.
  // Suposição: guardamos o NOME do reino escolhido em historias.reino, igual já era
  // salvo com texto livre — não mudei o formato do dado, só o jeito de preencher.
  useEffect(() => {
    if (!isEdit || !historiaExistente?.id) return undefined;
    let cancel = false;
    (async () => {
      const { data, error: err } = await supabaseClient.rpc('listar_lore_historia', { p_historia_id: historiaExistente.id });
      if (cancel || err || !data || data.ok === false) return;
      setReinosDisponiveis((data.entradas || []).filter((e) => e.tipo === 'reino'));

    })();
    return () => { cancel = true; };
  }, [isEdit, historiaExistente?.id]);

  // Fecha o dropdown de reino ao clicar fora.
  useEffect(() => {
    if (!reinoOpen) return undefined;
    const handler = (e) => { if (reinoRef.current && !reinoRef.current.contains(e.target)) setReinoOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [reinoOpen]);

  // Escape e travamento de scroll já são responsabilidade do ModalShell — não duplicar aqui.
  // criatura_ids é gerenciado pelo Lore — não sobrescrever aqui.

  const valido = titulo.trim().length > 0;

  const salvar = async () => {
    setSaving(true);
    setError(null);
    // Serializa capítulos com o id (23/10/2026: as anotações dos jogadores se
    // prendem a ele — antes o id era descartado e mudava a cada salvamento).
    // Capítulos completamente vazios (sem título e sem texto) são descartados — o mestre clicou "+"
    // mas não digitou nada.
    const capitulosPayload = capitulos
      .map(({ id, titulo: t, texto, data_capitulo, imagem_url, local }) => ({ id, titulo: t.trim(), texto: texto.trim(), data_capitulo: data_capitulo || null, ...(imagem_url ? { imagem_url } : {}), ...(local ? { local } : {}) }))
      .filter(({ titulo: t, texto }) => t.length > 0 || texto.length > 0);

    const payload = {
      titulo: titulo.trim(),
      reino: reino.trim() || null,
      introducao: introducao.trim() || null,
      data_inicio: dataInicio || null,
      data_jogo: dataJogo || null,
      capitulos: capitulosPayload.length > 0 ? capitulosPayload : null,
    };
    let error;
    if (isEdit) {
      // NÃO mexe em protagonista_ids: quem o preenche é o aceite de convite
      // (RPC aceitar_convite). Sobrescrever aqui apagaria quem já entrou.
      const { error: err } = await supabaseClient
        .from('historias')
        .update(payload)
        .eq('id', historiaExistente.id);
      error = err;
    } else {
      payload.mestre_id = currentUserId;
      payload.protagonista_ids = []; // começa vazia; jogadores entram por convite
      const { error: err } = await supabaseClient.from('historias').insert(payload);
      error = err;
    }
    setSaving(false);
    if (error) {
      console.error('[historias] save falhou:', error);
      setError(error.hint || error.message);
    } else {
      onSaved();
    }
  };

  return (
    <ModalShell
      title={soNovo ? (en ? 'New chapter' : 'Novo capítulo') : (isEdit ? tn.editarTitulo : tn.novaTitulo)}
      lang={lang}
      size="lg"
      onClose={onClose}
      onCancel={isEdit && onExcluir ? undefined : onClose}
      footerLeft={isEdit && onExcluir ? (
        <button type="button" className="btn-danger btn-md" onClick={onExcluir} disabled={saving}>
          {en ? 'Delete' : 'Excluir'}
        </button>
      ) : null}
      onConfirm={salvar}
      confirmLabel={saving ? tn.salvando : (isEdit ? tn.salvar : tn.criar)}
      confirmDisabled={saving || !valido}
    >
      {/* ── Tabs de navegação. O trilho de toda janela (17/11/2026): a pílula dos editores
          (AbasDoFormulario), com o Adicionar capítulo na ponta direita. */}
      {/* Sem capítulos, uma aba só não é trilho: a barra some. */}
      {/* Só um capítulo (o "Escrever" da Cena, 02/12/2026): sem abas nem o Adicionar. */}
      {!semCapitulos && !soCapitulo && !soNovo && <div className="form-abas-barra">
        <div className="trilho-solto livro-trilho form-abas" role="tablist">
          <button type="button" role="tab" aria-selected={pagina === 'historia'}
            className={'mc-acao' + (pagina === 'historia' ? ' is-ativo' : '')}
            onClick={() => setPagina('historia')}>
            <span className="mc-acao-rotulo">{en ? 'Story' : 'História'}</span>
          </button>
          {!semCapitulos && (
          <button type="button" role="tab" aria-selected={pagina === 'capitulos'}
            className={'mc-acao' + (pagina === 'capitulos' ? ' is-ativo' : '')}
            onClick={() => setPagina('capitulos')}>
            <span className="mc-acao-rotulo">{en ? 'Chapters' : 'Capítulos'}</span>
            {capitulos.length > 0 && (
              <span className="form-aba-contador">{capitulos.length}</span>
            )}
          </button>
          )}
        </div>
        {pagina === 'capitulos' && (
          <button type="button" className="btn-ghost btn-sm hist-cap-add-btn form-abas-acao" onClick={addCapitulo}>
            <i className="ti ti-plus" aria-hidden="true" />
            {en ? 'Add chapter' : 'Adicionar capítulo'}
          </button>
        )}
      </div>}

      {/* ── Página 1: dados da história ── */}
      {pagina === 'historia' && (
        <>
          <div className="wiz-row-2col">
            <label className="wiz-field">
              <span>{tn.titulo}</span>
              <input type="text" value={titulo} onChange={(e) => setTitulo(e.target.value)}
                placeholder={tn.tituloPlaceholder}
                autoFocus />
            </label>
            <div className="wiz-field">
              <span>{tn.reino}</span>
              {reinosDisponiveis.length > 0 ? (
                <div ref={reinoRef} className="hist-reino-wrap">
                  <button type="button" className="select-pill-btn"
                    data-open={reinoOpen ? 'true' : 'false'}
                    data-empty={!reino ? 'true' : 'false'}
                    onClick={() => setReinoOpen((v) => !v)}>
                    <span>
                      {reino || tn.reinoPlaceholder}
                    </span>
                    <i className="ti ti-chevron-down select-pill-btn-chevron" aria-hidden="true"
                      style={{ transform: reinoOpen ? 'rotate(180deg)' : 'rotate(0deg)' }} />
                  </button>
                  {reinoOpen && (
                    <ul className="select-pill-drop">
                      {[{ nome: '', rotulo: tn.reinoPlaceholder }, ...reinosDisponiveis].map((r, i) => {
                        const active = String(r.nome) === String(reino);
                        return (
                          <li key={r.id ?? `ph-${i}`}
                            className={active ? 'is-active' : ''}
                            onClick={() => { setReino(r.nome); setReinoOpen(false); }}>
                            {/* Como as linhas do SelectPill (16/11/2026): o nome à
                                esquerda e o ✓ na ponta direita — era o ✓ (ou um
                                espaçador) antes do nome, e o nome ia para a direita. */}
                            <span className="select-pill-opt-label">{r.rotulo ?? r.nome}</span>
                            {active && <i className="ti ti-check select-pill-check" aria-hidden="true" />}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              ) : (
                <input type="text" value={reino} onChange={(e) => setReino(e.target.value)}
                  placeholder={tn.reinoPlaceholder} />
              )}
            </div>
          </div>
          <div className="wiz-row-2col">
            <div className="wiz-field">
              <span>{tn.dataInicio}</span>
              <CampoData value={dataInicio} onChange={setDataInicio} lang={lang} aria-label={tn.dataInicio} />
            </div>
            <div className="wiz-field">
              <span>{tn.dataInicioJogo}</span>
              <FantasyDatePicker value={dataJogo} onChange={setDataJogo} lang={lang} />
            </div>
          </div>
          <label className="wiz-field">
            <span>{en ? 'Introduction' : 'Introdução'}</span>
            <textarea rows={4} value={introducao} onChange={(e) => setIntroducao(e.target.value)}
              placeholder={en ? 'Optional' : 'Opcional'} />
          </label>
        </>
      )}

      {/* ── Página 2: capítulos ── */}
      {pagina === 'capitulos' && (
        <>
          {/* lista de capítulos */}
          {/* "Escrever" um capítulo só (02/12/2026): só o texto dele. O resto da
              lista segue no estado e é gravado como estava. */}
          {/* O "NOVO CAPÍTULO" (02/12/2026, usuário: 'O modal de "novo capítulo" é
              apenas um modal para escolher título, data, local e o texto'): só o
              capítulo em branco do fim, com os quatro campos. Local é um dos
              lugares da mesa (reino, cidade ou local do lore). */}
          {soNovo && capitulos[capitulos.length - 1] && (() => {
            const cap = capitulos[capitulos.length - 1];
            const Pill = window.SelectPill;
            return (
              <div className="hist-cap-novo">
                <div className="wiz-row-2col">
                  <label className="wiz-field">
                    <span>{en ? 'Title' : 'Título'}</span>
                    <input type="text" value={cap.titulo} autoFocus
                      onChange={(e) => updateCapitulo(cap.id, 'titulo', e.target.value)}
                      placeholder={en ? 'Chapter title' : 'Título do capítulo'} />
                  </label>
                  <div className="wiz-field">
                    <span>{en ? 'Date (fantasy)' : 'Data (fantasia)'}</span>
                    <FantasyDatePicker value={cap.data_capitulo || { dia: 1, mes: 1, ano: 0 }}
                      onChange={(v) => updateCapitulo(cap.id, 'data_capitulo', v)} lang={lang} />
                  </div>
                </div>
                {Pill && (
                  <div className="wiz-field hist-cap-local">
                    <Pill label={en ? 'Place' : 'Local'} value={cap.local || ''}
                      options={[{ value: '', label: '—' },
                        ...(cap.local && !lugaresDaMesa.includes(cap.local) ? [{ value: cap.local, label: cap.local }] : []),
                        ...lugaresDaMesa.map((n) => ({ value: n, label: n }))]}
                      onChange={(v) => updateCapitulo(cap.id, 'local', v || null)} />
                  </div>
                )}
                <label className="wiz-field">
                  <span>{en ? 'Text' : 'Texto'}</span>
                  <textarea rows={12} value={cap.texto}
                    onChange={(e) => updateCapitulo(cap.id, 'texto', e.target.value)}
                    placeholder={en ? 'Chapter content…' : 'Conteúdo do capítulo…'} />
                </label>
              </div>
            );
          })()}
          {soCapitulo && capitulos[soCapitulo - 1] && (() => {
            const cap = capitulos[soCapitulo - 1];
            return (
              <label className="wiz-field hist-cap-so-texto">
                <span>{String(cap.titulo || '').trim() || (en ? `Chapter ${soCapitulo}` : `Capítulo ${soCapitulo}`)}</span>
                <textarea
                  rows={14}
                  value={cap.texto}
                  onChange={(e) => updateCapitulo(cap.id, 'texto', e.target.value)}
                  placeholder={en ? 'Chapter content…' : 'Conteúdo do capítulo…'}
                  autoFocus
                />
              </label>
            );
          })()}
          {!soCapitulo && !soNovo && capitulos.map((cap, idx) => (
            <React.Fragment key={cap.id}>
              <div className="hist-cap-row">

                {/* Col esquerda: label "Título" (min-height 32px) + input */}
                <div className="wiz-field">
                  <span>{en ? 'Title' : 'Título'}</span>
                  <input
                    type="text"
                    value={cap.titulo}
                    onChange={(e) => updateCapitulo(cap.id, 'titulo', e.target.value)}
                    placeholder={en ? 'Chapter title (optional)' : 'Título do capítulo (opcional)'}
                  />
                </div>

                {/* Col direita: label acima; datepicker + botões na mesma linha abaixo */}
                <div className="hist-cap-date-col">
                  {/* O rótulo dos outros campos (16/11/2026, usuário: "A fonte
                      'data (fantasia)' está diferente dos demais, padronize"):
                      sem o ícone, em versalete como "Título" — ver index.css. */}
                  <span className="hist-cap-date-label">
                    {en ? 'Date (fantasy)' : 'Data (fantasia)'}
                  </span>
                  <div className="hist-cap-picker-row">
                    <FantasyDatePicker
                      value={cap.data_capitulo || { dia: 1, mes: 1, ano: 0 }}
                      onChange={(v) => updateCapitulo(cap.id, 'data_capitulo', v)}
                      lang={lang}
                    />
                    <div className="hist-cap-date-btns">
                      <button type="button" className="btn-icon btn-sm" onClick={() => moveCapitulo(cap.id, -1)}
                        disabled={idx === 0} {...propsTip(abrirTip, fecharTip, en ? 'Move up' : 'Subir')}
                        aria-label={en ? 'Move chapter up' : 'Mover capítulo para cima'}>
                        <i className="ti ti-chevron-up" aria-hidden="true" />
                      </button>
                      <button type="button" className="btn-icon btn-sm" onClick={() => moveCapitulo(cap.id, 1)}
                        disabled={idx === capitulos.length - 1} {...propsTip(abrirTip, fecharTip, en ? 'Move down' : 'Descer')}
                        aria-label={en ? 'Move chapter down' : 'Mover capítulo para baixo'}>
                        <i className="ti ti-chevron-down" aria-hidden="true" />
                      </button>
                      <button type="button" className="btn-icon btn-sm btn-danger" onClick={() => removeCapitulo(cap.id)}
                        {...propsTip(abrirTip, fecharTip, en ? 'Remove chapter' : 'Remover capítulo')}
                        aria-label={en ? 'Remove chapter' : 'Remover capítulo'}>
                        <i className="ti ti-trash" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <label className="wiz-field">
                <span>{en ? `Chapter ${idx + 1}` : `Capítulo ${idx + 1}`}</span>
                <textarea
                  rows={4}
                  value={cap.texto}
                  onChange={(e) => updateCapitulo(cap.id, 'texto', e.target.value)}
                  placeholder={en ? 'Chapter content…' : 'Conteúdo do capítulo…'}
                />
              </label>
            </React.Fragment>
          ))}

          {/* estado vazio */}
          {!soCapitulo && !soNovo && capitulos.length === 0 && (
            <p className="subhead hist-cap-empty">
              {en
                ? 'No chapters yet. Click "Add chapter" to start.'
                : 'Nenhum capítulo ainda. Clique em "Adicionar capítulo" para começar.'}
            </p>
          )}
        </>
      )}

      {error && <div className="err-msg" style={{ marginTop: 14 }}>{error}</div>}
      <Tooltip tip={tip} onEnter={manterTip} onLeave={fecharTip} />
    </ModalShell>
  );
}

Object.assign(window, {
  HistoriasList, HistoriaCard,
  ConfirmarExclusaoHistoriaModal, GerenciarLojaView, migrarEstoqueLoja,
  NovaHistoriaModal, CenaCronica, capitulosComImagem,
});
