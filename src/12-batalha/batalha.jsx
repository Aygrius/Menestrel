/* ============================================================
   BATALHA — Console de Batalha
   ============================================================
   Fase 3b: launcher (a partir do HistoriaCard), lista de batalhas
   da história, e tela de montagem (setup) que cria a batalha.

   A condução em si (iniciativa, rodadas, dado, ações, dano) entra
   nas Fases 4-6. Aqui a batalha nasce em estado 'setup'.

   Exports:
   - BatalhasHistoriaView — PÁGINA do Mestre (chamada a partir do
                             HistoriaCard, 06-historias/historias.jsx,
                             mesmo molde de GerenciarLojaView/loja-mng-v3
                             e GerenciarLoreView/lore-mng — header
                             .ms-header com seta de voltar + corpo solto
                             sem moldura própria, não mais ModalShell).
                             3 sub-views internas (lista/nova/conduzir) —
                             ⚠️ 'view' NUNCA assume o valor 'conduzir' de
                             fato; quem controla a condução é o state
                             `abrindo` sozinho (truthy = está conduzindo),
                             independente de `view`. Não testar
                             `view === 'conduzir'` em lugar nenhum — usar só
                             `abrindo`. Nenhuma das 3 sub-views tem footer
                             fixo — todas as ações vivem no slot direito do
                             HEADER, na mesma linha do título; voltar é
                             sempre pela seta (sem botão "Voltar" duplicado
                             em nenhuma sub-view). Durante a condução
                             (abrindo truthy), os botões dinâmicos do filho
                             chegam via onHeaderActionsChange (Iniciar, ou
                             Ação/Passar/Nova Rodada/Encerrar — sem Voltar).
                             DadoOverlay continua como overlay próprio
                             (position:fixed, z-index alto) por cima de
                             tudo — não precisou mudar.

   ⚠️ ONDE MORA O PAINEL DE AÇÃO (17/09/2026) — releia antes de mexer:
   De 30/08/2026 até aqui, "Ação" TROCAVA o conteúdo do popover do token
   (TabuleiroMenu) pelo AcaoPanel, e a saída era o X do popover em modo
   "voltar" (menuVoltar). Agora o painel é um ModalShell — AcaoModal, definido
   logo depois do AcaoPanel — renderizado pelas DUAS views ao lado dos outros
   modais delas, fora de `menuDe`. Pedido do usuário: "O modal de batalha, com
   as ações, padronize ele usando o padrão de modal que já temos no sistema."

   O popover NÃO virou modal, e isso é deliberado: ele guarda stats, pools,
   Mover e Passar, e Mover exige clicar na GRADE com ele aberto — o backdrop
   de um ModalShell comeria esse clique. Por isso o popover continua sem véu
   (ver FORA_MAS_NOSSO em tabuleiro.jsx) e quem abre a Ação chama `fechar()`
   junto, senão o card ficaria atrás do backdrop.

   Duas props do TabuleiroBatalha ficaram sem consumidor nessa mudança,
   `menuVoltar` e `abrirMenu`: as duas existiam só para o painel dentro do
   menu. A capacidade segue em tabuleiro.jsx, documentada e testada.

   DB: tabela `batalhas` (migration 007). Vínculos de participantes
   vêm de historias.protagonista_ids (PJs) e historias.criatura_ids
   (criaturas) — migration 008.

   Carregar no HTML APÓS historias.jsx é desnecessário (funções são
   globais e resolvidas em runtime), mas precisa estar na lista de
   <script> antes do App renderizar.
   Depende de: supabaseClient, useState/useEffect (helpers.jsx).

   PRÓXIMO PROJETO (registrado em 06/07/2026, decisão do usuário — NÃO
   tratar como bug em auditorias): automatizar os efeitos hoje apenas
   narrativos/registrados — (a) fórmula do bônus de TÉCNICA anexada ao
   ataque de arma; (b) efeitos da CRITICOS_TABELA (dano EF citado, -4,
   desarme, "impede de atacar por N rodadas").
   FEITO em 07/2026 (Fase 1.2): (d) dano por rodada em status_temp —
   efeito dano_por_rodada DIRETO na EF (ignora EH/AR, decisão do usuário),
   valor digitado pelo Mestre no painel do atalho Envenenado; morde a cada
   virada de rodada ANTES do decremento (montarNovaRodada, consolidada
   entre Mestre e Jogador — a cópia do jogador nem decrementava status).
   FEITO em 07/2026 (Fase 1.1): (c) autodano da Falha Crítica —
   FALHA_CRITICA_TABELA (Config_-_CRITICOS.csv, 5 tipos × 8) com segundo
   dado na mesma coluna, dano pulando EH (AR→EF), e a 1ª leva de EFEITOS
   MECÂNICOS de status_temp (adiantada do item d, decisão do usuário):
   sem_acoes (auto-passe), mod_coluna (−7 em todas as ações), mod_defesa
   (−5 na defesa_valor do alvo) e mod_vb (−5 na iniciativa efetiva);
   rodadas_rest null = até o fim da batalha.
   ============================================================ */

/* ============================== [26] BATALHA — Console ============================== */

function BatalhasHistoriaView({ historia, personagens = [], criaturas = [], lang, currentUserId, onClose, trilhoPaginas = null }) {
  const [tip, abrirTip, fecharTip] = usePortalTooltip(300);
  const isEn = lang === 'en';
  const tb = tBat(lang); // i18n-sync (Fase 3.3)
  const [view, setView] = useState('lista');     // 'lista' | 'nova' | 'conduzir'
  const [batalhas, setBatalhas] = useState(null);
  const [error, setError] = useState(null);
  const [abrindo, setAbrindo] = useState(null);   // batalha sendo aberta (placeholder Fase 4)

  // Estado das ações do header quando view === 'nova' ("Criar batalha (N)")
  const novaBatalhaRef = useRef(null);           // ref para acionar criar() do filho
  const [novaState, setNovaState] = useState({ saving: false, canConfirm: false, total: 0, aliados: 0, inimigos: 0, folhas: 1 });
  /* As duas páginas da janela de criar (07/11/2026): 'aliados' e 'inimigos'. */
  const [novaPagina, setNovaPagina] = useState('aliados');
  const [novaFolha, setNovaFolha] = useState(1);
  // Ações de condução (Ação/Passar/Nova Rodada/Encerrar) recebidas via
  // onHeaderActionsChange do filho — sobem pro slot direito do HEADER
  // (ao lado do título), não mais um footer fixo na base da página. Voltar
  // saiu da fileira: a seta de voltar do header (sempre onClose) cobre essa
  // ação agora, mesmo durante a condução (decisão consciente — antes a seta
  // só fechava a tela vinda de fora; "voltar só pra lista" deixou de existir
  // como destino separado).
  const [headerActions, setHeaderActions] = useState(null);
  // Rolagem pendente sem aplicar dentro da condução (AcaoPanel → ConduzirBatalhaView
  // → aqui) — trava a seta de voltar enquanto durar, fechando a brecha de
  // sair da tela de combate pra escapar de gastar PA numa rolagem já feita.
  const [rolagemPendenteConducao, setRolagemPendenteConducao] = useState(false);
  // Busca da lista em cartões (23/10/2026); a lixeira saiu em 16/11/2026.
  const [buscaBat, setBuscaBat] = useState('');
  // 15 cartões por página (07/11/2026), o padrão pedido para a lista.
  const [paginaBat, setPaginaBat] = useState(1);
  /* CRIAR BATALHA EM JANELA (07/11/2026, usuário: "A página de criar batalha,
     pode ser um modal dentro de batalha"). O + da lista abre a janela; a lista
     fica atrás, e criar fecha a janela e recarrega. */
  const [novaAberta, setNovaAberta] = useState(false);
  // MODO TREINAMENTO (07/11/2026): a batalha nova nasce como treino — luta
  // de verdade, com os jogadores, mas nada vai para a ficha. Ver ehTreino.
  const [treino, setTreino] = useState(false);

  // Participantes vinculados à história (PJs + criaturas)
  const pjsVinc = (historia.protagonista_ids || [])
    .map((id) => personagens.find((p) => p.id === id))
    .filter(Boolean);
  const criaturasVinc = (historia.criatura_ids || [])
    .map((id) => criaturas.find((c) => c.id === id))
    .filter(Boolean);

  const carregar = async () => {
    const { data, error: err } = await supabaseClient
      .from('batalhas')
      .select('*')
      .eq('historia_id', historia.id)
      .order('created_at', { ascending: false });
    if (err) { setError(err.message); setBatalhas([]); }
    // A Arena dos jogadores (01/12/2026) não é batalha da mesa.
    else { setError(null); setBatalhas((data || []).filter((b) => !b.arena)); }
  };

  useEffect(() => { carregar(); /* eslint-disable-next-line */ }, []);

  const excluirBatalha = async (id) => {
    const { error: err } = await supabaseClient.from('batalhas').delete().eq('id', id);
    if (err) { setError(err.message); return; }
    carregar();
  };

  const estadoLabel = (e) => ({
    setup:     tb.montagem,
    ativa:     tb.ativa,
    encerrada: tb.encerrada,
  }[e] || e);

  /* A LISTA EM CARTÕES (23/10/2026): "A página de batalhas terá cards também,
     igual em personagens e diário." Mesmas peças do cartão de Personagens
     (.pjs-grid / .pj-card), sem o painel em volta, com a busca e o + numa
     barra acima. Montar e conduzir seguem no painel de antes. */
  if (view === 'lista' && !abrindo) {
    const semAcentoB = (v) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const termoB = semAcentoB(buscaBat.trim());
    const tituloDe = (b) => (b.treinamento
      ? (b.estado === 'setup'
        ? (isEn ? 'Training being set up' : 'Treino em montagem')
        : (isEn ? 'Training in progress' : 'Treino em andamento'))
      : b.estado === 'setup'
        ? tb.batalhaEmMontagem
        : b.estado === 'ativa'
          ? (isEn ? 'Battle in progress' : 'Batalha em andamento')
          : tb.batalha);
    const nomesDe = (b) => (Array.isArray(b.participantes) ? b.participantes : [])
      .map((x) => x && (x.nome || (x.snapshot && x.snapshot.nome))).filter(Boolean);
    const lista = (batalhas || []).filter((b) => !termoB
      || semAcentoB([tituloDe(b), ...nomesDe(b)].join(' ')).includes(termoB));
    const BuscaENovo = window.BestBuscaENovo;
    const Paginacao = window.BestPagination;
    const POR_PAGINA_BATALHAS = 15;
    const totalPaginasBat = Math.max(1, Math.ceil(lista.length / POR_PAGINA_BATALHAS));
    const paginaBatOk = Math.min(paginaBat, totalPaginasBat);
    const listaPagina = lista.slice((paginaBatOk - 1) * POR_PAGINA_BATALHAS, paginaBatOk * POR_PAGINA_BATALHAS);
    return (
      <div className="pjs batalha-cartoes-pagina">
        {/* As páginas da Mesa (Cena, Batalha, Loja) no mesmo trilho da busca
            e do +, antes deles (04/11/2026). */}
        {BuscaENovo && (
          <div className={'cartoes-barra' + (trilhoPaginas ? ' livro-trilho trilho-unido' : '')}>
            <BuscaENovo
              antes={trilhoPaginas}
              ac={ADMIN_COPY[lang] || ADMIN_COPY.pt}
              placeholder={isEn ? 'Search' : 'Buscar'}
              query={buscaBat}
              setQuery={(v) => { setBuscaBat(v); setPaginaBat(1); }}
              podeCriar
              onNovo={() => { setNovaPagina('aliados'); setNovaFolha(1); setNovaAberta(true); }}
              dicaNovo={tb.novaBatalha} />
          </div>
        )}
        {error && <div className="err-msg">{error}</div>}
        {batalhas === null ? (
          <Carregando lang={lang} />
        ) : lista.length === 0 ? (
          <div className="best-empty">
            {termoB
              ? (isEn ? `No battle matches "${buscaBat.trim()}".` : `Nenhuma batalha com "${buscaBat.trim()}".`)
              : tb.nenhumaBatalhaNestaHistoria}
          </div>
        ) : (
          <>
          <div className="pjs-grid batalha-grade">
            {listaPagina.map((b) => {
              const qtd = Array.isArray(b.participantes) ? b.participantes.length : 0;
              const data = b.created_at
                ? new Date(b.created_at).toLocaleDateString(tb.ptBr, { day: '2-digit', month: 'short', year: 'numeric' })
                : '';
              const nomes = nomesDe(b);
              const abrir = () => { fecharTip(); setAbrindo(b); };
              return (
                <div key={b.id} className="pj-card-wrap">
                  <article className="pj-card is-clickable batalha-cartao" role="button" tabIndex={0}
                    onClick={abrir}
                    onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); abrir(); } }}>
                    <div className="pj-card-body">
                      <div className={'pj-card-portrait is-empty batalha-cartao-retrato is-' + b.estado + (b.treinamento ? ' is-treino' : '')}>
                        <i className={'ti ' + (b.treinamento ? 'ti-school' : 'ti-swords')} aria-hidden="true" />
                      </div>
                      <div className="pj-card-info">
                        <header className="pj-card-head">
                          <div className="pj-name-linha">
                            <div className="pj-name">{tituloDe(b)}</div>
                            {/* A lixeira do cartão saiu (16/11/2026, a pedido do usuário). */}
                          </div>
                        </header>
                        <div className="pj-meta-linhas">
                          <div className="pj-meta pj-meta--quem">
                            <span>{qtd} {tb.participantes}</span>
                            {b.estado === 'ativa' && (
                              <>
                                <span className="sep" aria-hidden="true">·</span>
                                <span>{(isEn ? 'Round ' : 'Rodada ') + (b.rodada || 1)}</span>
                              </>
                            )}
                            {data && (
                              <>
                                <span className="sep" aria-hidden="true">·</span>
                                <span>{data}</span>
                              </>
                            )}
                          </div>
                          {nomes.length > 0 && (
                            <div className="pj-meta pj-meta--estagio">
                              {nomes.slice(0, 4).join(', ') + (nomes.length > 4 ? (isEn ? ` and ${nomes.length - 4} more` : ` e mais ${nomes.length - 4}`) : '')}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                </div>
              );
            })}
          </div>
          {Paginacao && totalPaginasBat > 1 && (
            <Paginacao page={paginaBat} safePage={paginaBatOk} totalPages={totalPaginasBat} setPage={setPaginaBat} lang={lang} />
          )}
          </>
        )}
        {/* O RODAPÉ DA MESA (04/11/2026): a data, o lugar, a hora e o clima da
            Cena também aqui — Cena, Batalha e Loja são uma página só. O
            CardDataJogoAtual (10-shell) entra por portal. */}
        {/* Sempre aberto (28/11/2026): era o trilho que dizia "estou na Mesa"; vazio, o .pg-rodape some. */}
        <div id="pg-rodape-slot" className="pg-rodape" />
        {/* A JANELA DE CRIAR (07/11/2026): duas páginas — Aliados e Inimigos.
            Batalha | Treino e Aliados | Inimigos ficam no topo do corpo, acima
            da lista; o rodapé tem só a paginação da lista (sem barra de
            rolagem) e o botão que cria com quantos vão lutar. Sem Cancelar
            (usuário: "Não precisamos de botão 'cancelar'"); o X do cabeçalho
            e o Esc fecham. */}
        {novaAberta && (
          <ModalShell
            title={<><i className={'ti ' + (treino ? 'ti-school' : 'ti-swords')} aria-hidden="true" /> {treino ? (isEn ? 'New training' : 'Novo treino') : tb.novaBatalha}</>}
            lang={lang} size="lg" extraClass="nova-batalha-modal"
            onClose={() => { if (!novaState.saving) { setNovaAberta(false); setTreino(false); } }}
            footerCenter={window.BestPagination && novaState.folhas > 1
              ? <window.BestPagination page={novaFolha} safePage={Math.min(novaFolha, novaState.folhas)}
                  totalPages={novaState.folhas} setPage={setNovaFolha} lang={lang} />
              : null}
            onConfirm={() => { if (novaBatalhaRef.current) novaBatalhaRef.current(); }}
            confirmLabel={novaState.saving ? tb.criando
              : (treino ? (isEn ? 'Create training' : 'Criar treino') : tb.criarBatalha)
                + (novaState.total > 0 ? ' · ' + novaState.total : '')}
            confirmDisabled={!novaState.canConfirm}>
              <NovaBatalhaView
                isEn={isEn}
                pjsVinc={pjsVinc}
                criaturasVinc={criaturasVinc}
                treino={treino}
                onTreino={setTreino}
                pagina={novaPagina}
                onPagina={(p) => { setNovaPagina(p); setNovaFolha(1); }}
                folha={novaFolha}
                criarRef={novaBatalhaRef}
                onStateChange={setNovaState}
                onCriar={async (participantes) => {
                  const { error: err } = await supabaseClient.from('batalhas').insert({
                    historia_id: historia.id,
                    mestre_id: currentUserId,
                    estado: 'setup',
                    participantes,
                    // Só vai a chave quando é treino: batalha comum segue igual.
                    ...(treino ? { treinamento: true } : {}),
                  });
                  if (err) { setError(err.message); return; }
                  setTreino(false);
                  setNovaAberta(false);
                  carregar();
                }}
              />
          </ModalShell>
        )}
        <PortalTooltip tip={tip} onEnter={() => {}} onLeave={fecharTip} />
      </div>
    );
  }

  return (
    <div className="fp-page">
      {/* O TRILHO DENTRO DO CARTÃO (07/11/2026, usuário: "o trilho superior fica
          dentro da página de fundo sólido"), como na Ficha. */}
      <div className="fp-card batalha-mng-page">
      {/* O TRILHO DA CONDUÇÃO (23/10/2026, aprovado na prévia): sem o título
          "Batalhas" (o menu lateral diz a mesa e a seção) e as ações com nome,
          centralizadas, como nas outras páginas. A seta volta à lista. */}
      {abrindo && (
        <div className="cartoes-barra batalha-trilho">
          {/* A vaga da rodada (01/12/2026): o tabuleiro a preenche — ver TabuleiroBatalha. */}
          <span id="batalha-rodada-vaga" className="batalha-rodada-vaga" />
          <div className="best-header-acoes" role="toolbar" aria-label={isEn ? 'Battle' : 'Batalha'}>
            {/* Sem Cena e Batalha (11/11/2026, usuário: "Na tela de batalha, não
                precisamos do botão 'Cena', 'Batalha'"): as páginas da mesa
                ficam na lista de batalhas; aqui a seta volta a ela.
                Primeira do trilho (21/11/2026, usuário: 'o botão "<- batalhas"
                deve ser o primeiro do trilho'). */}
            <button type="button" className="mc-acao"
              disabled={rolagemPendenteConducao}
              onClick={() => { fecharTip(); setAbrindo(null); setHeaderActions(null); carregar(); }}
              onMouseEnter={(e) => rolagemPendenteConducao && abrirTip(e, tb.concluaARolagemPendente)}
              onMouseLeave={fecharTip}>
              <i className="ti ti-arrow-left" aria-hidden="true" />
              <span className="mc-acao-rotulo">{isEn ? 'Battles' : 'Batalhas'}</span>
            </button>
            {/* As notificações da mesa (08/11/2026): o sino do menu lateral some
                na tela cheia; este abre o mesmo histórico (CentralMensagens). */}
            <button type="button" className="mc-acao batalha-notificacoes"
              onClick={() => window.dispatchEvent(new Event('menestrel:abrir-notificacoes'))}>
              <i className="ti ti-bell" aria-hidden="true" />
              <span className="mc-acao-rotulo">{isEn ? 'Notifications' : 'Notificações'}</span>
            </button>
            {headerActions}
          </div>
        </div>
      )}
      {/* Modo Treino fora do trilho (21/11/2026, usuário: "deixa de ser um botão,
          para ser um aviso fixo no canto direito inferior"). */}
      {abrindo && abrindo.treinamento && (
        <span className="batalha-treino-selo" role="status">
          <i className="ti ti-school" aria-hidden="true" />
          {/* 11/11/2026: "Mude o texto 'Treino nada vai para a ficha' para 'Modo Treino'". */}
          {isEn ? 'Training mode' : 'Modo Treino'}
        </span>
      )}
        {!abrindo && view !== 'nova' && (
        <div className="fp-card-top">
          <header className="ms-header ficha-page-header">
        <button
          type="button"
          className="btn-icon btn-sm"
          onClick={onClose}
          disabled={rolagemPendenteConducao}
          onMouseEnter={(e) => rolagemPendenteConducao && abrirTip(e, tb.concluaARolagemPendente)}
          onMouseLeave={fecharTip}
          aria-label={tb.voltarAsHistorias}>
          <i className="ti ti-arrow-left" />
        </button>
        <PortalTooltip tip={tip} onEnter={() => {}} onLeave={fecharTip} />
        <div className="fp-flex-fill">
          <div className="ficha-page-eyebrow">
            <i className="ti ti-swords" aria-hidden="true" />
            {historia.titulo}
          </div>
          <h2 className="ms-title" style={{ margin: 0 }}>{tb.batalhas}</h2>
        </div>
        {view === 'lista' && !abrindo && (
          <button type="button" className="btn-primary btn-sm" onClick={() => { setNovaPagina('aliados'); setNovaFolha(1); setNovaAberta(true); }}>
            {tb.novaBatalha}
          </button>
        )}
          </header>
        </div>
        )}
        <div className="batalha-mng-page-body">
        {error && <div className="err-msg">{error}</div>}

        {abrindo ? (
          <ConduzirBatalhaView
            batalha={abrindo}
            historia={historia}
            personagens={personagens}
            criaturas={criaturas}
            lang={lang}
            onVoltar={() => { setAbrindo(null); setHeaderActions(null); carregar(); }}
            onAtualizado={() => carregar()}
            onHeaderActionsChange={setHeaderActions}
            onRolagemPendenteChange={setRolagemPendenteConducao}
          />
        ) : (
          <>
            {batalhas === null ? (
              <Carregando lang={lang} />
            ) : batalhas.length === 0 ? (
              <div className="hist-protag-empty">
                {tb.nenhumaBatalhaNestaHistoria}
              </div>
            ) : (
              <div className="batalha-lista">
                {batalhas.map((b) => {
                  const qtd = Array.isArray(b.participantes) ? b.participantes.length : 0;
                  const data = b.created_at
                    ? new Date(b.created_at).toLocaleDateString(tb.ptBr,
                        { day: '2-digit', month: 'short', year: 'numeric' })
                    : '';
                  // Rótulo descritivo sem expor o id da linha (que pula números após DELETE).
                  const titulo = b.estado === 'setup'
                    ? (tb.batalhaEmMontagem)
                    : b.estado === 'ativa'
                      ? interpolate(tb.batalhaEmAndamentoRodada, { rodada: b.rodada || 1 })
                      : (tb.batalha);
                  return (
                    <div key={b.id} className="batalha-card">
                      <div className="batalha-card-main">
                        <div className="batalha-card-titulo">
                          {titulo}
                        </div>
                        <div className="batalha-card-meta">
                          {qtd} {tb.participantes}
                          {data ? ` · ${data}` : ''}
                        </div>
                      </div>
                      <div className="batalha-card-actions">
                        <button className="btn-icon btn-sm"
                          onMouseEnter={(e) => abrirTip(e, tb.abrir)} onMouseLeave={fecharTip}
                          /* Fecha o tooltip ANTES de abrir: a lista desmonta com
                             o balão aberto, o mouseleave nunca chega e o "Abrir"
                             ficava flutuando sobre a montagem da batalha
                             (12/09/2026). Mesmo caso do BotaoAcaoMenu. */
                          onClick={() => { fecharTip(); setAbrindo(b); }}>
                          <i className="ti ti-arrow-right" aria-hidden="true" />
                        </button>
                        <button className="btn-icon btn-danger btn-sm"
                          onMouseEnter={(e) => abrirTip(e, tb.excluir)} onMouseLeave={fecharTip}
                          // Mesmo caso do Abrir: o card some ao excluir.
                          onClick={() => { fecharTip(); excluirBatalha(b.id); }}>
                          <i className="ti ti-trash" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
        </div>
      </div>
    </div>
  );
}

// ── ParticipantSection — seção reutilizável com eyebrow, filtro, bulk-select e grid 5 colunas
// keys: array de strings "tipo:id" que pertencem a esta seção
// items: array de { key, nome, meta, icone } já montado pelo pai
function ParticipantSection({ label, items, sel, onToggle, onSelectAll, onDeselectAll, isEn, qtdMap, onQtd, semMassa = false, visiveis = null }) {
  const tb = tBat(isEn ? 'en' : 'pt'); // i18n-sync (Fase 3.3): este componente recebe o boolean
  const modoQtd = !!qtdMap; // true pra criaturas (stepper), false pra PJs (checkbox)
  // Sem busca desde 07/11/2026 (usuário: "remova a barra de busca").
  /* A folha (07/11/2026): na janela de criar a lista é paginada e a seção
     desenha só a fatia da folha (`visiveis`); a contagem do título segue
     sendo a da lista toda. */
  const filtered = visiveis || items;

  const selCount = modoQtd
    ? Array.from(qtdMap.values()).filter((v) => v > 0).length
    : items.filter((it) => sel.has(it.key)).length;
  const allOn  = !modoQtd && items.length > 0 && selCount === items.length;
  const noneOn = !modoQtd && selCount === 0;

  // estilos migrados para index.css (.part-section-eyebrow, .part-section-label,
  // .part-section-count, .part-section-bulk, .part-section-grid)


  if (items.length === 0) {
    return (
      <div className="part-section">
        {label && <p className="part-section-titulo">{label}</p>}
        <div className="hist-protag-empty part-section-empty">
          {tb.nenhumVinculadoAEsta}
        </div>
      </div>
    );
  }

  /* O NOME DA SEÇÃO (23/10/2026): só a dos animais tinha título; agora as
     três, no rótulo do sistema, com quantos estão marcados. */
  /* Criaturas também dizem quantas entram (07/11/2026): a soma das
     quantidades, que é quantos inimigos vão estar na mesa. */
  const naLuta = modoQtd ? Array.from(qtdMap.values()).reduce((t, v) => t + (v > 0 ? v : 0), 0) : 0;
  const titulo = label ? (
    <p className="part-section-titulo">
      {label}
      <span className="part-section-titulo-n">{modoQtd
        ? (isEn ? `${naLuta} in the fight` : `${naLuta} na luta`)
        : (isEn ? `${selCount} of ${items.length}` : `${selCount} de ${items.length}`)}</span>
    </p>
  ) : null;

  return (
    <div className="part-section">
      {/* A CABEÇA DA SEÇÃO (07/11/2026): o nome, quantos e as ações em
          massa numa linha só, com a régua embaixo separando dos cartões. */}
      <div className="part-section-cabeca">
      {titulo}
      {/* Sem ações em massa na página de criar batalha (07/11/2026, usuário:
          "remova 'selecionar todos', 'desmarcar todos', 'uma de cada', etc.").
          A janela de reforços segue com elas. */}
      {!semMassa && (
      <div className="part-section-filter-row sem-busca">
        {/* AÇÕES EM MASSA COM NOME (07/11/2026): eram três ícones soltos
            (copiar, proibido, mais) que só se explicavam no balão. */}
        <div className="part-section-bulk">
          {modoQtd ? (
            /* Criaturas: bulk actions — ícones representativos da ação */
            <>
              <button type="button" className="part-bulk"
                onClick={() => items.forEach((it) => onQtd(it.key, 1))}>
                {tb.umaDeCada}
              </button>
              <button type="button" className="part-bulk"
                onClick={() => items.forEach((it) => onQtd(it.key, (qtdMap.get(it.key) ?? 0) + 1))}>
                {tb.maisUmaDeCada}
              </button>
              <button type="button" className="part-bulk"
                disabled={selCount === 0}
                onClick={() => items.forEach((it) => onQtd(it.key, 0))}>
                {tb.zerarTodas}
              </button>
            </>
          ) : (
            /* PJs: bulk actions originais */
            <>
              <button type="button" className="part-bulk"
                disabled={allOn}
                onClick={onSelectAll}>
                {tb.selecionarTodos}
              </button>
              <button type="button" className="part-bulk"
                disabled={noneOn}
                onClick={onDeselectAll}>
                {tb.desmarcarTodos}
              </button>
            </>
          )}
        </div>
      </div>
      )}
      </div>

      {/* Grid 5 colunas (13/09/2026) */}
      {filtered.length === 0 ? (
        <div className="part-section-empty">
          {tb.semResultados}
        </div>
      ) : (
        <div className="part-section-grid part-section-grid--cartoes">
          {filtered.map((it) => {
            if (modoQtd) {
              /* A QUANTIDADE É A ESCOLHA (07/11/2026, impeccable — usuário:
                 "Melhore os cards de seleção de personagem, seleção de
                 quantidade de inimigos"). Sem a caixinha: o cartão vazio diz
                 "+" e um clique põe uma; marcado, o seletor fica à direita e o
                 − até zero tira a criatura da luta. Só o nome no cartão, como
                 pedido em 13/09/2026. */
              const qtd = qtdMap.get(it.key) ?? 0;
              const ativa = qtd > 0;
              return (
                <div
                  key={it.key}
                  className={'hist-protag-item modo-qtd part-cri' + (ativa ? ' on' : '')}
                  role="group"
                  aria-label={it.nome}
                >
                  {/* O SELETOR DO INVENTÁRIO E DA LOJA (07/11/2026, usuário:
                      "Melhore o seletor de quantidade e o +, para ficar igual
                      da página de inventário / loja"). O mesmo
                      QuantidadeStepper, no tamanho de lá, em toda linha — o 0
                      é "fora da luta", e o + dele é o que põe a primeira. */}
                  <EstagioDoCombatente estagio={it.estagio} isEn={isEn} />
                  <span className="hist-protag-name">{it.nome}</span>
                  <div className="part-qty-stepper">
                    <QuantidadeStepper
                      value={qtd} min={0}
                      onChange={(v) => onQtd(it.key, v)}
                      label={it.nome}
                    />
                  </div>
                </div>
              );
            }
            /* O PERSONAGEM SÓ COM O NOME (07/11/2026, usuário: "Remova as
               informações abaixo do nome dos personagens nos cards e o
               círculo com a inicial"). O cartão tem a altura do da criatura;
               a marca de escolhido fica à direita, onde a criatura tem o "+". */
            const on = sel.has(it.key);
            return (
              <div
                key={it.key}
                className={'hist-protag-item part-pessoa' + (on ? ' on' : '')}
                role="checkbox"
                aria-checked={on}
                tabIndex={0}
                onClick={() => onToggle(it.key)}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onToggle(it.key); }
                }}
              >
                <EstagioDoCombatente estagio={it.estagio} isEn={isEn} />
                <span className="hist-protag-name">{it.nome}</span>
                <span className="part-marca" aria-hidden="true">{on && <i className="ti ti-check" />}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* O ESTÁGIO À FRENTE DO NOME (07/11/2026, usuário: "Adicione o estágio da
   criatura e do aventureiro à frente do nome"). Uma casa de largura fixa, para
   os nomes alinharem; sem estágio conhecido (companheiro), não aparece. */
function EstagioDoCombatente({ estagio, isEn }) {
  if (estagio == null || estagio === '') return null;
  return (
    <span className="part-estagio" aria-label={(isEn ? 'Stage ' : 'Estágio ') + estagio}>
      <span className="part-estagio-rot" aria-hidden="true">{isEn ? 'St.' : 'Est.'}</span>
      <span className="part-estagio-n" aria-hidden="true">{estagio}</span>
    </span>
  );
}

// Tela de montagem: lista PJs e criaturas vinculados, todos pré-marcados.
// onCriar      — callback assíncrono que recebe o array de participantes
// criarRef     — ref exposto ao pai para que ele possa acionar criar() via ModalShell footer
// onStateChange— notifica o pai sempre que saving/canConfirm mudam (para controlar confirmDisabled/confirmLabel)
/* Também escolhe os REFORÇOS da batalha em andamento (29/09/2026): aí os PJs
   nascem desmarcados (`pjsMarcados`), o texto de cima é outro (`intro`) e os
   bandos continuam a numeração dos que já lutam (`bandosExistentes`). */
function NovaBatalhaView({ isEn, pjsVinc, criaturasVinc, onCriar, criarRef, onStateChange,
  pjsMarcados = true, intro = null, bandosExistentes = [], treino = false, onTreino = null, pagina = 'aliados',
  onPagina = null, folha = 1, emCampo = [] }) {
  const tb = tBat(isEn ? 'en' : 'pt'); // i18n-sync (Fase 3.3): este componente recebe o boolean
  const nomePj = (p) => `${p.nome}${p.sobrenome ? ' ' + p.sobrenome : ''}`;

  // PJs: Set simples (checkbox — cada PJ entra 0 ou 1 vez)
  const [selPj, setSelPj] = useState(() => new Set(pjsMarcados ? pjsVinc.map((p) => 'pj:' + p.id) : []));
  /* Criaturas: Map<key, qtd> — 0 = não inclusa, N ≥ 1 = N instâncias.
     Nascem em 0 desde 17/09/2026: "Por padrão, todas as criaturas ficam
     desmarcadas." Era 1, e toda criatura vinculada à história entrava na
     batalha por omissão — o Mestre tinha que DESMARCAR o que não queria, que
     é o inverso do gesto natural quando o vínculo com a história é amplo e o
     encontro é pequeno. Os PJs seguem pré-marcados (selPj, acima): numa
     batalha da mesa eles entram, e o pedido era só sobre criaturas. */
  const [qtdCri, setQtdCri] = useState(() => new Map(criaturasVinc.map((c) => ['cri:' + c.id, 0])));
  const [saving, setSaving] = useState(false);

  /* ANIMAIS DOS JOGADORES (14/09/2026): "o personagem irá controlar seus
     animais em combate" — e quem entra, o Mestre escolhe. Lê o inventário de
     cada PJ, os animais do catálogo com criatura vinculada e as criaturas.
     O montado já vem marcado. Chave: 'ani:<pjId>:<instanceId>'. */
  const [animaisPorPj, setAnimaisPorPj] = useState({});
  const [selAni, setSelAni] = useState(() => new Set());
  const pjIdsChave = pjsVinc.map((p) => p.id).join(',');
  useEffect(() => {
    if (!pjsVinc.length) return undefined;
    let cancel = false;
    (async () => {
      const [pjRes, itRes] = await Promise.all([
        supabaseClient.from('personagens').select('id, inventario').in('id', pjsVinc.map((p) => p.id)),
        supabaseClient.from('itens').select('slug, nome, criatura_id').not('criatura_id', 'is', null),
      ]);
      if (cancel || pjRes.error || itRes.error) return;
      const itensPorSlug = {};
      (itRes.data || []).forEach((it) => { itensPorSlug[it.slug] = it; });
      const criIds = [...new Set((itRes.data || []).map((it) => it.criatura_id))];
      const criRes = criIds.length
        ? await supabaseClient.from('criaturas').select('id, nome, montaria').in('id', criIds)
        : { data: [] };
      if (cancel || criRes.error) return;
      const criPorId = {};
      (criRes.data || []).forEach((c) => { criPorId[c.id] = c; });
      const mapa = {};
      const marcados = new Set();
      (pjRes.data || []).forEach((pj) => {
        const lista = animaisParaBatalha(pj, itensPorSlug, criPorId);
        if (lista.length) mapa[pj.id] = lista;
        lista.forEach((a) => { if (a.montado) marcados.add(`ani:${pj.id}:${a.instanceId}`); });
      });
      setAnimaisPorPj(mapa);
      setSelAni(marcados);
    })();
    return () => { cancel = true; };
  }, [pjIdsChave]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggleAni = (key) => setSelAni((prev) => {
    const next = new Set(prev);
    next.has(key) ? next.delete(key) : next.add(key);
    return next;
  });
  // Só os animais dos PJs que estão marcados para entrar.
  const animaisEscolhidos = pjsVinc.filter((p) => selPj.has('pj:' + p.id)).flatMap((p) =>
    (animaisPorPj[p.id] || []).filter((a) => selAni.has(`ani:${p.id}:${a.instanceId}`))
      .map((a) => participanteDeAnimal(p, a, nomePj(p))));

  const togglePj = (key) => setSelPj((prev) => {
    const next = new Set(prev);
    next.has(key) ? next.delete(key) : next.add(key);
    return next;
  });
  const setQtd = (key, v) => setQtdCri((prev) => {
    const next = new Map(prev);
    next.set(key, Math.max(0, v));
    return next;
  });

  const totalCri = Array.from(qtdCri.values()).reduce((s, q) => s + q, 0);
  const total = selPj.size + totalCri + animaisEscolhidos.length;
  const semVinculados = pjsVinc.length === 0 && criaturasVinc.length === 0;

  const criar = async () => {
    setSaving(true);
    // 5+ criaturas iguais viram bandos de líder + 4 minions (formarBandos).
    const participantes = formarBandosDeReforco(bandosExistentes, [
      ...pjsVinc.filter((p) => selPj.has('pj:' + p.id))
        .map((p) => ({ tipo: 'pj', ref_id: p.id, nome: nomePj(p) })),
      // Animais escolhidos dos PJs (fora de bando: formarBandos pula dono_pj).
      ...animaisEscolhidos,
      // Criaturas: expande qtd>1 em múltiplos participantes, cada uma com inst_id único
      // para que duas criaturas da mesma raça (mesmo ref_id) sejam distinguíveis em combate.
      /* Cada uma com o nome próprio da raça (14/11/2026: "Um orc não se chama
         orc, ele se chama Mudush") — batizarCriaturas, 01-core/nomes-criatura. */
      ...((typeof batizarCriaturas === 'function' ? batizarCriaturas : (window.batizarCriaturas || ((x) => x)))(
        criaturasVinc.flatMap((c) => {
          const q = qtdCri.get('cri:' + c.id) || 0;
          return Array.from({ length: q }, (_, i) => ({
            tipo: 'criatura', ref_id: c.id, nome: c.nome,
            inst_id: `cri:${c.id}:${Date.now()}:${i}:${Math.random().toString(36).slice(2,7)}`,
          }));
        }),
        (p) => criaturasVinc.find((c) => c.id === p.ref_id),
        emCampo,
      )),
    ]);
    await onCriar(participantes);
    setSaving(false);
  };

  /* AS FOLHAS DA JANELA DE CRIAR (07/11/2026, usuário: "No rodapé, teremos
     apenas o menu de navegação das páginas, para não usar barra de rolagem
     vertical"). Cada lado cabe em folhas de POR_FOLHA linhas; os aliados são
     personagens e, depois, companheiros, numa sequência só. */
  const POR_FOLHA = 8;
  const _nAniLista = pjsVinc.filter((p) => selPj.has('pj:' + p.id)).reduce((t, p) => t + (animaisPorPj[p.id] || []).length, 0);
  const _nLado = pagina === 'inimigos' ? criaturasVinc.length : pjsVinc.length + _nAniLista;
  const _folhas = onTreino ? Math.max(1, Math.ceil(_nLado / POR_FOLHA)) : 1;

  // Expõe criar() ao pai via ref
  useEffect(() => { if (criarRef) criarRef.current = criar; });

  // Notifica o pai sobre mudanças de estado que afetam o footer do ModalShell
  useEffect(() => {
    if (onStateChange) onStateChange({ saving, canConfirm: !saving && total > 0 && !semVinculados, total,
      aliados: selPj.size + animaisEscolhidos.length, inimigos: totalCri, folhas: _folhas });
  }, [saving, total, semVinculados, totalCri, _folhas]); // eslint-disable-line react-hooks/exhaustive-deps

  // Monta arrays de itens para cada seção
  // Retrato e estágio no cartão do personagem (07/11/2026).
  const _estagio = (typeof calcEstagio === 'function' ? calcEstagio : window.calcEstagio);
  const pjItems    = pjsVinc.map((p) => ({
    key: 'pj:' + p.id, nome: nomePj(p),
    foto: p.foto_url || p.foto || p.avatar_url || null,
    estagio: typeof _estagio === 'function' ? _estagio(p.experiencia || 0) : null,
    meta: [p.raca, p.profissao,
      typeof _estagio === 'function' ? `${isEn ? 'Stage' : 'Estágio'} ${_estagio(p.experiencia || 0)}` : null,
    ].filter(Boolean).join(' · '),
  }));
  // Animais só dos PJs marcados; o dono e "montado" vão na linha de baixo.
  const aniItems = pjsVinc.filter((p) => selPj.has('pj:' + p.id)).flatMap((p) =>
    (animaisPorPj[p.id] || []).map((a) => ({
      key: `ani:${p.id}:${a.instanceId}`,
      nome: a.nome,
      meta: [nomePj(p), a.montado ? (isEn ? 'mounted' : 'montado') : null].filter(Boolean).join(' · '),
    })));
  const criatItems = criaturasVinc.map((c) => ({ key: 'cri:' + c.id, nome: c.nome, estagio: c.estagio != null ? c.estagio : null, meta: [c.tipo || null, c.estagio != null ? `${tb.estagio} ${c.estagio}` : null].filter(Boolean).join(' · ') }));

  const selectAll   = (keys) => setSelPj((prev) => { const next = new Set(prev); keys.forEach((k) => next.add(k)); return next; });
  const deselectAll = (keys) => setSelPj((prev) => { const next = new Set(prev); keys.forEach((k) => next.delete(k)); return next; });

  /* A MESA DE GUERRA (07/11/2026, impeccable, segunda rodada — usuário: "ainda
     não ficou bom. Capriche nessa página"). Os dois lados da luta, lado a
     lado, como num quadro de iniciativa: ALIADOS à esquerda, INIMIGOS à
     direita, cada um num quadro de linhas com régua (.mn-quadro do sistema),
     todas da mesma altura. Quem entra acende em ouro na própria linha — não
     há um segundo lugar repetindo a escolha. No topo, o tipo de luta e o
     placar (aliados × inimigos) em algarismos grandes.
     A criatura escolhe a QUANTIDADE na linha: "+" põe uma, o seletor ajusta,
     o − até zero tira. Na janela de reforços (sem onTreino) as seções seguem
     empilhadas, sem placar. */
  const _folha = Math.min(Math.max(1, folha), _folhas);
  const _ini = (_folha - 1) * POR_FOLHA, _fim = _folha * POR_FOLHA;
  const _paginar = !!onTreino;
  const pjVis = _paginar ? pjItems.slice(_ini, _fim) : null;
  const aniVis = _paginar ? aniItems.slice(Math.max(0, _ini - pjItems.length), Math.max(0, _fim - pjItems.length)) : null;
  const criVis = _paginar ? criatItems.slice(_ini, _fim) : null;
  const secPersonagens = _paginar && pjVis.length === 0 && pjItems.length > 0 ? null : (
    <ParticipantSection
      label={isEn ? 'Characters' : 'Personagens'}
      visiveis={pjVis}
      items={pjItems}
      sel={selPj}
      onToggle={togglePj}
      onSelectAll={()  => selectAll(pjItems.map((i) => i.key))}
      onDeselectAll={() => deselectAll(pjItems.map((i) => i.key))}
      isEn={isEn}
      semMassa={!!onTreino}
    />
  );
  const secCompanheiros = aniItems.length > 0 && !(_paginar && aniVis.length === 0) ? (
    <ParticipantSection
      label={isEn ? 'Companions' : 'Companheiros'}
      visiveis={aniVis}
      items={aniItems}
      sel={selAni}
      onToggle={toggleAni}
      onSelectAll={() => setSelAni((prev) => new Set([...prev, ...aniItems.map((i) => i.key)]))}
      onDeselectAll={() => setSelAni((prev) => { const n = new Set(prev); aniItems.forEach((i) => n.delete(i.key)); return n; })}
      isEn={isEn}
      semMassa={!!onTreino}
    />
  ) : null;
  const secCriaturas = (
    <ParticipantSection
      label={tb.criaturas}
      visiveis={criVis}
      items={criatItems}
      sel={selPj}
      onToggle={togglePj}
      onSelectAll={null}
      onDeselectAll={null}
      isEn={isEn}
      qtdMap={qtdCri}
      onQtd={setQtd}
      semMassa={!!onTreino}
    />
  );

  // Janela de reforços: as seções empilhadas, como sempre foram.
  if (!onTreino) {
    return (
      <>
        <p className="subhead nova-batalha-intro">{intro || tb.essaEAHora}</p>
        {secPersonagens}
        {secCompanheiros}
        {secCriaturas}
      </>
    );
  }

  /* UMA PÁGINA POR LADO (07/11/2026, usuário: "teremos uma página do modal
     para selecionar os jogadores e uma página do modal para selecionar as
     criaturas"). Quem troca a página e o tipo de luta é o rodapé
     (NovaBatalhaRodape); aqui fica só a lista do lado escolhido, na largura
     toda da janela. */
  const inimigos = pagina === 'inimigos';
  return (
    <div className="nb-mesa">
      <NovaBatalhaRodape isEn={isEn} treino={treino} onTreino={onTreino}
        pagina={pagina} onPagina={onPagina || (() => {})}
        aliados={selPj.size + animaisEscolhidos.length} inimigos={totalCri} />
      <section className={'nb-lado ' + (inimigos ? 'nb-lado--inimigos' : 'nb-lado--aliados')}
        id="nb-pagina" role="tabpanel"
        aria-label={inimigos ? (isEn ? 'Enemies' : 'Inimigos') : (isEn ? 'Allies' : 'Aliados')}>
        {inimigos ? secCriaturas : <>{secPersonagens}{secCompanheiros}</>}
      </section>
    </div>
  );
}

/* OS SELETORES DA JANELA DE CRIAR (07/11/2026). Duas linhas do mesmo
   tamanho, no topo do corpo, acima da lista: o tipo de luta (rádio Batalha |
   Treino) e, embaixo, as páginas (Aliados | Inimigos, com quantos entram de
   cada lado). Ficavam no rodapé; o usuário os quis acima de "Personagens". */
function NovaBatalhaRodape({ isEn, treino, onTreino, pagina, onPagina, aliados = 0, inimigos = 0 }) {
  const MODOS = [
    [false, 'ti-swords', isEn ? 'Battle' : 'Batalha', isEn ? 'What happens stays on the sheets' : 'O que acontecer fica na ficha'],
    [true, 'ti-school', isEn ? 'Training' : 'Treino', isEn ? 'Nothing goes to the sheets' : 'Nada vai para a ficha'],
  ];
  const PAGINAS = [
    ['aliados', 'ti-shield', isEn ? 'Allies' : 'Aliados', aliados],
    ['inimigos', 'ti-skull', isEn ? 'Enemies' : 'Inimigos', inimigos],
  ];
  return (
    <div className="nb-rodape">
      <div className="nova-batalha-modo" role="radiogroup" aria-label={isEn ? 'Kind of fight' : 'Tipo de luta'}>
        {MODOS.map(([v, ic, nome, efeito]) => (
          <button key={nome} type="button" role="radio" aria-checked={treino === v}
            aria-description={efeito}
            className={'nova-batalha-modo-op' + (treino === v ? ' is-on' : '')}
            onClick={() => onTreino(v)}>
            <i className={'ti ' + ic} aria-hidden="true" />
            <span className="nova-batalha-modo-nome">{nome}</span>
          </button>
        ))}
      </div>
      <div className="nb-paginas" role="tablist" aria-label={isEn ? 'Sides' : 'Lados'}>
        {PAGINAS.map(([id, ic, nome, n]) => (
          <button key={id} type="button" role="tab" aria-selected={pagina === id} aria-controls="nb-pagina"
            className={'nb-pagina-op' + (pagina === id ? ' is-on' : '')}
            onClick={() => onPagina(id)}>
            <i className={'ti ' + ic} aria-hidden="true" />
            <span className="nb-pagina-nome">{nome}</span>
            <span className={'nb-pagina-n' + (n ? ' is-vivo' : '')}>{n}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ── Dano de uma magia no nível efetivo do conjurador ───────────────
   Delegado a efeitosNoNivel (01-core/magias-efeito.jsx) desde 11/09/2026.

   A versão anterior casava /(\d+)\s*de\s*dano/i SEM olhar o verbo, e oito
   magias do catálogo dizem "Reduz N de dano". Aeroproteção, Piroproteção e
   Armadura Elemental — as três que os PJs têm — apareciam na aba Magia como
   ofensivas, porque magiasOfensivasDoAtor só filtra por dano > 0. Uma
   proteção de 16 virava um golpe de 16. Ver spec §7.1.

   Fallback: campo `dano` da tabela (que costuma ser o do nível 9). */
function danoMagiaNoNivel(magia, nivelEfetivo) {
  if (!magia) return 0;
  const ef = (typeof efeitosNoNivel === 'function')
    ? efeitosNoNivel(magia, nivelEfetivo) : {};
  // Meteoros: o dano do texto é de UM fragmento — a conta por alvo é de fragmentosPorAlvo.
  if (ef.dano != null) return ef.dano;
  // Texto de nível que REDUZ dano não pode cair no fallback: uma proteção com
  // a coluna `dano` preenchida na tabela voltaria a virar ataque por outra via.
  if (ef.reducao_dano != null) return 0;
  return magia.dano || 0;
}

/* OS FRAGMENTOS REPARTIDOS (29/11/2026, usuário: "A magia 'Meteoros' causa
   dano a cada fragmento, porque o dano não está sendo multiplicado?"). Os
   cinco fragmentos caem nos alvos escolhidos (até 5): um alvo só leva os
   cinco; dois levam 3 e 2; cinco levam um cada. O principal fica com a sobra.
   Devolve [principal, extra1, extra2, …] em fragmentos. */
function fragmentosPorAlvo(magia, nAlvos) {
  const f = Math.max(1, Number(magia && magia.fragmentos) || 1);
  const n = Math.max(1, Math.floor(Number(nAlvos) || 1));
  if (f <= 1) return Array(n).fill(1);
  const base = Math.floor(f / n), sobra = f % n;
  return Array.from({ length: n }, (_, i) => Math.max(1, base + (i < sobra ? 1 : 0)));
}
function fragmentosNoNivel(magia, nivelEfetivo) {
  if (!magia || typeof efeitosNoNivel !== 'function') return 1;
  return Math.max(1, Number(efeitosNoNivel(magia, nivelEfetivo).fragmentos) || 1);
}

/* O dano extra que vai DIRETO na EF depois do golpe (Bola de Fogo: "e mais 1
   de dano na energia física"), lido por efeitosNoNivel. 29/11/2026. */
function danoEfExtraNoNivel(magia, nivelEfetivo) {
  if (!magia || typeof efeitosNoNivel !== 'function') return 0;
  return Math.max(0, Number(efeitosNoNivel(magia, nivelEfetivo).dano_ef_extra) || 0);
}

/* ── Modificador de VELOCIDADE lido do texto do nível ──────────────
   Mesmo molde de danoMagiaNoNivel acima: o catálogo descreve o efeito em
   prosa, e a gente pesca o número. Levantamento de 01/09/2026 mostrou que as
   oito magias que modificam velocidade seguem um padrão único:

     "Aumente 2 de velocidade."                        → +2
     "Reduza 4 pontos de velocidade."                  → -4
     "Aumente 1 coluna de ataque e 2 de velocidade."   → +2

   O DISCRIMINADOR é a posição do número: modificador é sempre
   `número + "de velocidade"`. Quem só DESCREVE velocidade põe o número
   depois ("velocidade de 5 metros por rodada" na Telecinese, "com velocidade
   20" na Unidade Natural) ou não põe número nenhum ("revele sua velocidade",
   Olhar de Predador) — e esses não podem entrar, senão Telecinese viraria um
   buff de +5.

   Sem verbo Aumente/Reduza abrindo a frase o sinal é ambíguo: devolve 0 em
   vez de chutar. RE_VERBO_MOD aceita "Reduza5" grudado, typo real do
   catálogo em Ruído Extenuante. */
const RE_MOD_VEL = /(\d+)\s*(?:pontos?\s+)?de\s+velocidade/i;
const RE_VERBO_MOD = /^\s*(aumente|reduza)/i;

function modVelocidadeNoNivel(magia, nivelEfetivo) {
  if (!magia) return 0;
  const txt = magia['nivel_' + nivelEfetivo];
  if (!txt) return 0;
  const mv = RE_MOD_VEL.exec(txt);
  if (!mv) return 0;
  const verbo = RE_VERBO_MOD.exec(txt);
  if (!verbo) return 0;
  const valor = parseInt(mv[1], 10);
  if (!Number.isFinite(valor)) return 0;
  return /reduza/i.test(verbo[1]) ? -valor : valor;
}

/* ── Duração da magia, traduzida para rodadas de batalha ───────────
   A coluna `duracao` é texto livre e heterogênea. Três casos:
     "2 rodadas", "10 rodadas"  → contagem direta
     "Variável"                 → CONCENTRAÇÃO (ver quebrarConcentracao): o
                                  conjurador sustenta a magia e não pode fazer
                                  mais nada. Não é uma duração.
     "30 minutos", "1 hora", "6 horas", "1 ano e 1 dia"
                                → mais longo que qualquer batalha; dentro do
                                  combate equivale a "até o fim". */
const RE_RODADAS = /(\d+)\s*rodadas?/i;

function duracaoEmRodadas(magia) {
  const txt = (magia && magia.duracao) || '';
  if (/vari[áa]vel/i.test(txt)) return { rodadas: null, concentracao: true };
  const m = RE_RODADAS.exec(txt);
  if (m) {
    const n = parseInt(m[1], 10);
    if (Number.isFinite(n) && n > 0) return { rodadas: n, concentracao: false };
  }
  return { rodadas: null, concentracao: false };
}

/* ── Duração lida do TEXTO DO NÍVEL, quando ele a declara ──────────
   Levantamento de 12/09/2026: 21 magias têm `duracao = 'Variável'` na coluna
   E a duração de verdade escrita no texto do nível, escalando com ele:

     Medo — duracao 'Variável'
            nivel_1 "A magia tem duração de 1 rodada."
            nivel_9 "A magia tem duração de 5 rodadas."

   Para essas, 'Variável' NÃO significa concentração: significa "depende do
   nível, veja no texto". Lê-las por duracaoEmRodadas fazia Medo virar uma
   concentração perpétua em vez de 1 rodada — o oposto da regra.

   As outras 32 'Variável' não trazem texto de duração no nível, e essas SIM
   são concentração de verdade. O discriminador é a frase existir no nível.

   Só rodadas contam para o combate. "1 dia", "1 ano", "permanente" são mais
   longos que qualquer batalha e viram `rodadas: null` — que decrementarStatusTemp
   já trata como "até o fim". Isso é intencional: dentro da batalha os três
   são a mesma coisa.

   Nenhuma das 25 magias da Fase 1 tem esta forma, então a leitura delas não
   muda. Ver spec §2.4. */
const RE_DUR_NIVEL = /magia\s+(?:tem\s+dura[çc][ãa]o\s+de|dura)\s+([^.]*)/i;
const RE_DUR_PERMANENTE = /magia\s+[ée]\s+permanente/i;

function duracaoNoNivel(magia, nivel) {
  const txt = (magia && magia['nivel_' + nivel]) || '';
  if (txt) {
    if (RE_DUR_PERMANENTE.test(txt)) return { rodadas: null, concentracao: false, doNivel: true };
    const m = RE_DUR_NIVEL.exec(txt);
    if (m) {
      const r = RE_RODADAS.exec(m[1]);
      if (r) {
        const n = parseInt(r[1], 10);
        if (Number.isFinite(n) && n > 0) return { rodadas: n, concentracao: false, doNivel: true };
      }
      // Minutos, horas, dias, anos: mais longo que a batalha.
      return { rodadas: null, concentracao: false, doNivel: true };
    }
  }
  return { ...duracaoEmRodadas(magia), doNivel: false };
}

/* ── Evocação da magia, traduzida para rodadas de batalha ──────────
   Irmã de duracaoEmRodadas, e a simetria é proposital: duração é quanto o
   efeito DURA, evocação é quanto ele DEMORA a existir. A coluna `evocacao` é
   texto livre, com quatro casos (levantamento de 11/09/2026):

     "Instantânea"              → 0 rodadas, resolve na hora (80 magias)
     "1 rodada" … "10 rodadas"  → canalização (132 magias)
     "Ritual"                   → fora de combate (39 magias)
     "Variável", horas, dias    → idem (7 magias)

   Evocação AUSENTE é tratada como instantânea, NÃO como bloqueio: uma linha
   de catálogo incompleta não pode tirar a magia da mesa. */
function evocacaoEmRodadas(magia) {
  const txt = (magia && magia.evocacao) || '';
  if (!txt) return { rodadas: 0, bloqueada: false };
  if (/instant[âa]nea/i.test(txt)) return { rodadas: 0, bloqueada: false };
  const m = RE_RODADAS.exec(txt);
  if (m) {
    const n = parseInt(m[1], 10);
    if (Number.isFinite(n) && n > 0) return { rodadas: n, bloqueada: false };
  }
  // Ritual, Variável, horas, dias: mais longo que qualquer batalha.
  return { rodadas: null, bloqueada: true };
}

/* ── A magia exige teste de resistência do alvo? ───────────────────
   Levantamento de 01/09/2026: as quatro magias que exigem rolagem dizem,
   todas, literalmente "teste de resistência mágica" na descrição. As outras
   quatro não mencionam teste algum.

   ANCORAR NA FRASE INTEIRA, nunca em palavras soltas: um padrão largo
   (teste|resist|falh|passar) casa o "passar" dentro de "ultrapassar 30" na
   descrição da magia Velocidade — que NÃO pede teste nenhum. Erro cometido de
   verdade na investigação; há teste de regressão pra ele. */
const RE_RESIST = /teste\s+de\s+resist[êe]ncia\s+(m[áa]gica|f[íi]sica)/i;
/* 18/11/2026: o texto também diz "tem direito a resistência mágica", "caso
   não obtenha êxito em uma resistência mágica", "fazer uma resistência
   mágica" — e diz NÃO: "sem direito a resistência mágica" (Ira Divina, Aura
   Divina), "Não existe teste de resistência mágica" (Escuridão). Vale a
   primeira frase que não vem negada. */
const RE_RESIST_FRASES = /(?:teste\s+de\s+resist[êe]ncia|direito\s+(?:a|à)\s+(?:um\s+)?(?:teste\s+de\s+)?resist[êe]ncia|[êe]xito\s+em\s+(?:uma\s+)?resist[êe]ncia|fazer\s+uma\s+resist[êe]ncia)\s+(m[áa]gica|f[íi]sica)/gi;
const RE_RESIST_NEGADA = /(?:\bsem|n[ãa]o\s+(?:existe|h[áa]|tem|possui))\s+$/i;

/* ── Passou no teste de habilidade? (puro) ─────────────────────────
   O dado já foi rolado e resolvido em resolverAcao, que devolve uma QUALIDADE
   (q 0..7: Falha Crítica → Absurdo). Passar é alcançar a qualidade que a
   dificuldade pede — a mesma tabela que a ficha usa no teste de habilidade
   avulso (D20_QUALIDADE_MINIMA, em 02-shell/dado-d20.jsx).

   Reaproveitar aquela tabela em vez de escrever outra é o ponto: teste de
   habilidade em batalha e teste de habilidade na ficha têm que ser a MESMA
   coisa, senão o mesmo Sentidos (Absurdo) passa num lugar e falha no outro. */
function passouNoTesteDeHabilidade(qualidade, dificuldade) {
  const tabela = (typeof D20_QUALIDADE_MINIMA === 'object' && D20_QUALIDADE_MINIMA)
    ? D20_QUALIDADE_MINIMA : { facil: 2, medio: 3, dificil: 4, muito_dificil: 5, absurdo: 7 };
  const min = tabela[dificuldade];
  if (min == null) return true;        // dificuldade que não conhecemos não barra
  return Number(qualidade) >= min;
}

function exigeResistencia(magia) {
  const txt = (magia && magia.descricao) || '';
  RE_RESIST_FRASES.lastIndex = 0;
  let m;
  while ((m = RE_RESIST_FRASES.exec(txt))) {
    if (RE_RESIST_NEGADA.test(txt.slice(Math.max(0, m.index - 30), m.index))) continue;
    return /m[áa]gica/i.test(m[1]) ? 'rm' : 'rf';
  }
  return null;
}

/* ── Quais magias este combatente conhece, e em que nível ──────────
   Fonte única para PJ e CRIATURA. Antes só PJ conjurava, e as duas listas
   (ofensiva e apoio) abriam com `ator.tipo !== 'pj' → []`.

   PJ — `pj.magias` é { key: passos }, e o nível efetivo sai de
   nivelMagiaEfetivo(passos). Karma custa o nível, regra do sistema.

   CRIATURA — `criaturas.magia` é TEXTO com os nomes separados por vírgula
   ("Geoproteção, Transformação"). O nível, um só para a lista inteira, é o
   ESTÁGIO da criatura desde 13/09/2026 (nivelMagiaDeCriatura) — antes era
   `magia_n`, que o parágrafo abaixo descreve.

   POR QUE NÃO MIGREI O BANCO. A spec registrava normalização de
   `criaturas.magia` como pré-requisito. O levantamento de 12/09/2026 mostrou
   que ela não é necessária: 89 menções, 39 nomes distintos, **100% casando**
   com `magias.nome`, e `magia_n` preenchido em todas as 60 criaturas, sempre
   em 1/3/5/7/9. Resolver por nome em tempo de execução não corre risco de
   migração, não muda schema e deixa o Mestre continuar digitando nomes no
   editor de catálogo, que é como ele já edita o campo.

   Nome que NÃO casar é ignorado em silêncio — é o mesmo fallback de magia sem
   entrada no registro: some da lista mecânica e continua no texto do card.

   A CRIATURA PAGA KARMA desde 14/11/2026 ("Adicione karma às criaturas, mesma
   regra dos personagens"). Até ali a tabela não tinha karma e o snapshot a
   montava com 0/0, então a magia dela saía de graça. Agora o poço é derivado
   de Aura e RM pela mesma conta do PJ (karmaPelaRegra), sem coluna nova, e a
   magia custa o nível. Sem Aura, sem karma: a criatura não lança — como o PJ. */
/* ── O bônus de nível da Oferenda ──────────────────────────────────
   "A próxima magia que evocar terá seus níveis ampliados." O bônus soma
   direto na escala 1/3/5/7/9 e cai certo nela: "+2 níveis" leva 1 a 3, "+6"
   leva 1 a 7. Teto em 9, que é o topo da escala.

   Some para QUALQUER magia da lista, porque o jogador ainda não escolheu
   qual vai lançar — é isso que "a próxima" significa. O status é queimado na
   conjuração, por consumirOferenda. */
function nivelComOferenda(ator, nivelBase) {
  const bonus = somaEfeitosStatus(ator, 'mod_nivel_magia');
  if (!bonus) return nivelBase;
  return Math.min(9, Math.max(1, (Number(nivelBase) || 1) + bonus));
}

/* Queima o status de Oferenda depois que uma magia saiu.

   `consome_em: 'magia_evocada'` mora no EFEITO, não na entrada: a Oferenda
   deixa três status e só este morre agora — `sem_cura_ef` dura as 10 rodadas
   inteiras. Molde de consumirEvitaGolpe, que faz o mesmo com a Esquiva.

   Devolve o MESMO participante quando não há nada a queimar.

   MAGIA DE ITEM NÃO QUEIMA (14/11/2026, auditoria item 40): o nível dela é
   o do item (magiasDeItensDoAtor), a Oferenda não o amplia — e queimava
   assim mesmo, sem dar o bônus. Com `magia.item`, a Oferenda fica para a
   próxima magia própria. */
function consumirOferenda(p, magia) {
  if (magia && magia.item) return p;
  const st = Array.isArray(p && p.status_temp) ? p.status_temp : null;
  if (!st || !st.some((s) => s.consome_em === 'magia_evocada')) return p;
  /* A OFERENDA SAI INTEIRA (29/11/2026, usuário: "Depois que esse bônus for
     usado, a buff sai. Não faz sentido ele continuar aparecendo"). Gasto o
     bônus, saem também os outros status da MESMA magia (o sem_cura_ef das 10
     rodadas) — mesmo id, mag_oferenda. */
  const ids = new Set(st.filter((s) => s.consome_em === 'magia_evocada').map((s) => s.id).filter(Boolean));
  return { ...p, status_temp: st.filter((s) => s.consome_em !== 'magia_evocada' && !(s.id && ids.has(s.id))) };
}

/* ── Magias que os ITENS concedem (puro) ───────────────────────────
   55 itens do catálogo carregam `magia` + `nivel_magia`: anéis, cajados,
   armas, e 6 pergaminhos. Até 12/09/2026 isso era um selo no inventário e
   nada mais — o Anel Narya dizia "Piromanipulação" e não conjurava.

   As regras, decididas ao ligar:

     QUANDO CONCEDE   item em uso — `equipado` (arma, escudo, armadura) ou
                      `vestido` (anel, capa). Guardar o anel na mochila não
                      empresta a magia. Pergaminho é a exceção: não se veste,
                      e vale por estar na mão.
     KARMA ZERO       a magia está no ITEM, não em quem o usa. É o que separa
                      um anel de aprender a magia — e é o mesmo tratamento que
                      as criaturas já recebiam.
     NÍVEL            `nivel_magia` do item, de 1 a 9. Não escala com o PJ:
                      quem escalou foi o artífice.
     PERGAMINHO       consumível, e some depois de usado (ver consumirItemDaMagia).

   O nome da magia casa pelo MESMO índice que as criaturas usam, para a
   auditoria e o motor nunca discordarem. */
function magiasDeItensDoAtor(ator, catalogos) {
  if (!ator || ator.tipo !== 'pj' || !catalogos) return [];
  const pj = catalogos.pjById && catalogos.pjById[ator.ref_id];
  const itens = pj && pj.inventario && Array.isArray(pj.inventario.itens) ? pj.inventario.itens : null;
  const catBySlug = catalogos.catalogoBySlug || {};
  if (!itens || typeof indiceMagiasPorNome !== 'function') return [];
  const indice = indiceMagiasPorNome(catalogos.magiasByKey || {});

  const out = [];
  const jaVistos = new Set();
  itens.forEach((it) => {
    if (!it || (it.quantidade || 0) <= 0 || estaAVenda(it)) return;
    const cat = catBySlug[it.slug];
    if (!cat || !cat.magia) return;
    /* Pergaminho fica de fora (22/10/2026): virou o item de APRENDER a
       magia — um por magia, todos os níveis, e não se gasta. Conjurado aqui
       ele sumiria (consumirItemDaMagia) e levaria o aprendizado junto. */
    const _ehPerg = (typeof window !== 'undefined' && window.ehPergaminhoDeMagia) || null;
    if (_ehPerg ? _ehPerg(cat) : String(cat.slug || '').startsWith('pergaminho_')) return;
    const consumivel = (cat.grupo === 'Consumíveis') || cat.tipo === 'L';
    // Em uso, ou consumível na mochila. Anel no fundo da bolsa não vale.
    if (!consumivel && !it.equipado && !it.vestido) return;

    const { achadas } = resolverNomesDeMagia(cat.magia, indice);
    achadas.forEach((m) => {
      // Dois anéis com a mesma magia não viram duas entradas na lista.
      const chaveUnica = m.key + '@' + it.slug;
      if (jaVistos.has(chaveUnica)) return;
      jaVistos.add(chaveUnica);
      out.push({
        key: m.key, magia: m,
        nivel: Math.max(1, Math.min(9, Number(cat.nivel_magia) || 1)),
        passos: null, custo_karma: 0,
        item: { slug: it.slug, instanceId: it.instanceId, nome: cat.nome || it.slug, consumivel },
      });
    });
  });
  return out;
}

function magiasConhecidasDoAtor(ator, catalogos) {
  if (!ator || !catalogos) return [];

  if (ator.tipo === 'pj') {
    const pj = catalogos.pjById[ator.ref_id];
    // Sem magias aprendidas o PJ ainda pode ter um anel: as duas fontes são
    // independentes, e a do item não depende de `pj.magias` existir.
    if (!pj) return [];
    if (!pj.magias) return magiasDeItensDoAtor(ator, catalogos);
    const proprias = Object.entries(pj.magias).map(([key, passos]) => {
      const p = passos || 0;
      if (p <= 0) return null;
      const m = catalogos.magiasByKey[key];
      if (!m) return null;
      const base = (typeof nivelMagiaEfetivo === 'function') ? nivelMagiaEfetivo(p) : (p * 2 - 1);
      const nivel = nivelComOferenda(ator, base);
      // O karma continua custando o nível COMPRADO, não o ampliado: a Oferenda
      // paga em sangue (EF), e cobrar karma pelo bônus seria cobrar duas vezes.
      return { key, magia: m, nivel, passos: p, custo_karma: base };
    }).filter(Boolean);
    /* Magia que o PJ SABE ganha do item que a concede: saber é melhor — o
       nível escala com os passos comprados e o item é fixo. Sem este corte, a
       mesma magia apareceria duas vezes na lista de ação. */
    const sabidas = new Set(proprias.map((x) => x.key));
    return [...proprias,
            ...magiasDeItensDoAtor(ator, catalogos).filter((x) => !sabidas.has(x.key))];
  }

  if (ator.tipo === 'criatura') {
    const cri = criaturaDoAtor(ator, catalogos);
    return magiasDaCriaturaCrua(cri, catalogos.magiasByKey);
  }

  return [];
}

/* Terceira do trio cri-based (ver habilidadesDaCriaturaCrua). O bestiário
   mostra a seção Magias da criatura desde 17/09/2026, e precisa do MESMO
   nível que o combate usa. */
function magiasDaCriaturaCrua(cri, magiasByKey) {
  if (!cri || !cri.magia) return [];
  /* Nível = ESTÁGIO da criatura (13/09/2026, nivelMagiaDeCriatura) — não
     mais `magia_n`. "Se a criatura tem nível 7 e magia bola de fogo, o nível
     da magia é 7." A coluna magia_n segue no banco sem uso; quem mostrar a
     magia de uma criatura tem que vir por aqui, senão exibe um número velho
     (a Águia Real tem magia_n 9 e estágio 18). */
  const nivel = (typeof nivelMagiaDeCriatura === 'function')
    ? nivelMagiaDeCriatura(cri.estagio) : (Number(cri.estagio) || 1);
  /* O casamento nome→magia mora em 01-core/magias-efeito.jsx, e não aqui,
     porque a AUDITORIA do catálogo (auditarCriaturas) precisa usar
     exatamente a mesma regra. Auditoria com cópia da lógica mente: diria
     que está tudo certo enquanto a mesa vê a magia sumir.

     `naoAchadas` é descartado aqui de propósito — o motor ignora em
     silêncio, que é o fallback certo em combate. Quem reporta é o painel. */
  const { achadas } = resolverNomesDeMagia(cri.magia, indiceMagiasPorNome(magiasByKey));
  /* Custa o nível, como a do PJ (14/11/2026): a criatura ganhou o poço de
     karma pela mesma regra (montarSnapshots, karmaPelaRegra). Antes era 0 —
     ela não tinha karma para pagar. Sem Aura, sem karma: não lança. */
  return achadas.map((m) => ({ key: m.key, magia: m, nivel, passos: null, custo_karma: nivel }));
}

/* Milagre (22/10/2026): quem não pode usar continua VENDO a magia, desativada
   com o motivo — Mago que aprendeu Curas antes da regra não fica sem saber
   por que ela sumiu. Regra em 01-core/game-data.jsx (bloqueioMilagre). */
function bloqueioMilagreDoAtor(ator, catalogos, magia) {
  if (!ator || !magia || magia.classe !== 'Milagre' || typeof bloqueioMilagre !== 'function') return null;
  if (ator.tipo === 'pj') {
    const pj = catalogos.pjById && catalogos.pjById[ator.ref_id];
    if (!pj) return null;
    const a = atorMilagreDePj(pj, catalogos.dataJogo);
    /* A forma ATUAL mora no snapshot do participante: a Licantropia conjurada
       no meio da luta muda ali, não na ficha. Snapshot antigo, sem o campo,
       cai na ficha (revisão final, 22/10/2026). */
    if (Object.prototype.hasOwnProperty.call(ator, 'subraca')) a.subraca = ator.subraca || null;
    return bloqueioMilagre(a);
  }
  if (ator.tipo === 'criatura') {
    const cri = criaturaDoAtor(ator, catalogos);
    return cri ? bloqueioMilagre(atorMilagreDeCriatura(cri)) : null;
  }
  return null;
}

/* ── Magias ofensivas conhecidas pelo combatente ───────────────────
   Filtra as que entregam dano > 0 no nível efetivo. Vale para PJ e criatura
   desde 12/09/2026 — ver magiasConhecidasDoAtor. */
function magiasOfensivasDoAtor(ator, catalogos) {
  const out = [];
  magiasConhecidasDoAtor(ator, catalogos).forEach(({ key, magia: m, nivel, passos, custo_karma, item }) => {
    const dano  = danoMagiaNoNivel(m, nivel);
    if (dano <= 0) return; // não-ofensiva → fora desta fase (cura/buff vêm depois)
    out.push({
      fonte: 'magia',
      key, nome: m.nome,
      passos, nivel,              // nível efetivo (1/3/5/7/9)
      custo_karma,                // PJ e criatura pagam o nível; o item, nada
      dano,                       // base; tier final calculado por danoNoTier
      // O extra direto na EF (Bola de Fogo 3+, 29/11/2026).
      dano_ef_extra: danoEfExtraNoNivel(m, nivel),
      fragmentos: fragmentosNoNivel(m, nivel),   // Meteoros: 5 (29/11/2026)
      // Elemento do dano: casa com a proteção elemental do alvo em danoFinal.
      // null = "dano base" (Toque Gélido), que proteção elemental não alcança.
      elemento: (typeof elementoDoNivel === 'function') ? elementoDoNivel(m, nivel) : null,
      descricao: m['nivel_' + nivel] || null, // texto do nível efetivo
      evocacao: m.evocacao || null,
      // Evocação canalizada: a aba Magia precisa saber se a magia demora e se
      // pode ser evocada em batalha (Ritual não pode).
      evocacao_rodadas: evocacaoEmRodadas(m).rodadas,
      evocacao_bloqueada: evocacaoEmRodadas(m).bloqueada,
      alcance: m.alcance || null,
      max_alvos: tetoDeAlvosMagia(key),
      bloqueio_milagre: bloqueioMilagreDoAtor(ator, catalogos, m),
      catalogo: m,
      // De onde a magia veio: null = o PJ a aprendeu; objeto = um item a
      // concede (ver magiasDeItensDoAtor). O painel mostra, e o pergaminho
      // e consumido por aqui.
      item: item || null,
      // Os níveis que este conjurador pode escolher — o nível é decisão dele
      // (12/09/2026), e é ele que define o karma. Ver magiaNoNivel.
      niveis: niveisDisponiveis(m, nivel),
    });
  });
  return out;
}

/* ── Magias de APOIO conhecidas pelo combatente ────────────────────
   Espelha magiasOfensivasDoAtor logo acima, trocando o critério: em vez de
   "causa dano", é "tem entrada no registro e NÃO causa dano". Vale para PJ e
   criatura desde 12/09/2026 — ver magiasConhecidasDoAtor.

   Uma magia só aparece numa das duas listas: o critério é complementar, e é
   o efeito que decide, não o alvo. */
function magiasDeApoioDoAtor(ator, catalogos) {
  const out = [];
  magiasConhecidasDoAtor(ator, catalogos).forEach(({ key, magia: m, nivel, passos, custo_karma, item }) => {
    /* CRITÉRIO CORRIGIDO em 12/09/2026. Era "tem entrada no registro E não
       mira inimigo", e isso abria um buraco: `magiasOfensivasDoAtor` exige
       `dano > 0`, então magia que mira inimigo SEM causar dano não aparecia em
       aba nenhuma. Aura Divina — debuff de coluna em demônios e mortos-vivos —
       ficou inconjurável desde a Fase 1, e as três de controle da Fase 2
       (Medo, Sono, Esconjuração) nasceriam com o mesmo problema.

       O critério certo é sobre o EFEITO, não sobre o alvo: magia que causa
       dano vive na aba Magia (resolvida por coluna de ataque); todo o resto
       vive aqui, inclusive debuff e controle, que são resolvidos por disputa
       de resistência — caminho que esta aba já tinha. */
    const reg = (typeof magiaEfeitoDe === 'function') ? magiaEfeitoDe(key) : null;
    if (!reg) return;
    if (reg.efeitos.some((ef) => ef.tipo === 'dano')) return;
    // duracaoNoNivel, não duracaoEmRodadas: 21 magias escrevem a duração no
    // texto do nível e deixam 'Variável' na coluna (ver a função).
    const dur = duracaoNoNivel(m, nivel);
    const ev  = evocacaoEmRodadas(m);
    out.push({
      fonte: 'magia',
      key, nome: m.nome,
      passos, nivel,
      custo_karma,                // PJ e criatura pagam o nível; o item, nada
      // mod_vb continua no objeto: a UI ainda o exibe, e Velocidade é a única
      // que o usa. Para as demais é 0, e a prévia simplesmente não o mostra.
      mod_vb: modVelocidadeNoNivel(m, nivel),
      rodadas: dur.rodadas,
      concentracao: dur.concentracao,
      // Evocação canalizada: quantas rodadas até resolver, e se a magia sequer
      // pode ser evocada em batalha (Ritual e afins não podem).
      evocacao_rodadas: ev.rodadas,
      evocacao_bloqueada: ev.bloqueada,
      resistencia: exigeResistencia(m),
      /* Teste que o CONJURADOR faz para a magia sair, lido do texto do nível
         ({ habilidade, dificuldade }). Espelha `resistencia`, que é o teste do
         ALVO para escapar — e as duas podem coexistir sem se atrapalhar. */
      teste_habilidade: (typeof testeHabilidadeNoNivel === 'function')
        ? testeHabilidadeNoNivel(m, nivel) : null,
      // alcance "Pessoal" = só em si mesmo. É IDENTIDADE, não distância: o
      // tabuleiro não distingue (ver parseAlcance), então a regra mora aqui.
      pessoal: /pessoal/i.test(m.alcance || ''),
      alcance: m.alcance || null,
      alvo: reg.alvo,
      // 'aura' = sai do conjurador e pega todos no raio (apoioNoEscopo, alvosDeAura).
      area: reg.area || null,
      max_alvos: tetoDeAlvosMagia(key),
      parcial: reg.parcial || null,
      descricao: m['nivel_' + nivel] || null,
      // O objeto do catálogo viaja INTEIRO: aplicarEfeitoMagia lê o texto do
      // nível dele, não de campos pré-mastigados aqui.
      catalogo: m,
      bloqueio_milagre: bloqueioMilagreDoAtor(ator, catalogos, m),
      item: item || null,
      niveis: niveisDisponiveis(m, nivel),
    });
  });
  return out;
}

/* ── O NÍVEL É ESCOLHA DO JOGADOR ──────────────────────────────────
   Decisão do usuário, 12/09/2026: "Dentro ou fora de batalha, o nível da magia
   é uma escolha do jogador. O nível da magia é também a quantidade de karma
   que a magia consome."

   Fora de combate a ficha já deixava escolher; em batalha, não — conjurava-se
   sempre no nível máximo comprado, e o karma saía desse mesmo número. Isso
   tirava do jogador a decisão mais interessante que a magia oferece: gastar
   menos para guardar karma.

   Esta função é o ÚNICO lugar que sabe quais campos dependem do nível. As
   listas (ofensiva e apoio) a chamam para montar o item no nível máximo, e o
   painel a chama de novo quando o jogador escolhe outro — assim não há duas
   contas do mesmo número, que é o erro que esta sessão passou inteira
   corrigindo.

   `custo_karma` vira o próprio nível, como o usuário definiu. A exceção é
   magia vinda de ITEM, que não custa karma nenhum: a magia está no anel, não
   em quem o usa (decisão anterior, mantida).

   Quem nasceu de graça na lista — custo 0 na base — segue de graça em
   qualquer nível (auditoria item 18). Era o caso da criatura até ela ganhar
   karma, no mesmo dia (14/11/2026): hoje ela paga como o PJ, e o custo 0 na
   base só sobra para o item. */
function magiaNoNivel(base, nivel) {
  if (!base || !base.catalogo || nivel == null || nivel === base.nivel) return base;
  const m = base.catalogo;
  const dur = duracaoNoNivel(m, nivel);
  const deGraca = !!base.item || Number(base.custo_karma) === 0;
  return {
    ...base,
    nivel,
    custo_karma: deGraca ? 0 : nivel,
    descricao: m['nivel_' + nivel] || null,
    // Ofensiva: dano e elemento saem do texto daquele nível.
    ...(base.dano !== undefined
      ? { dano: danoMagiaNoNivel(m, nivel), dano_ef_extra: danoEfExtraNoNivel(m, nivel), fragmentos: fragmentosNoNivel(m, nivel),
          elemento: (typeof elementoDoNivel === 'function') ? elementoDoNivel(m, nivel) : null }
      : {}),
    // Apoio: duração, velocidade e o teste de habilidade também.
    ...(base.rodadas !== undefined
      ? { rodadas: dur.rodadas, concentracao: dur.concentracao,
          mod_vb: modVelocidadeNoNivel(m, nivel),
          teste_habilidade: (typeof testeHabilidadeNoNivel === 'function')
            ? testeHabilidadeNoNivel(m, nivel) : null }
      : {}),
  };
}

/* Quais níveis este conjurador pode escolher: os que ele comprou E que têm
   texto. Magia sem texto num nível não tem o que aplicar ali.

   A escada do sistema é 1/3/5/7/9 — não há nível 2. */
const MAGIA_NIVEIS_ESCADA = [1, 3, 5, 7, 9];

function niveisDisponiveis(m, nivelMax) {
  return MAGIA_NIVEIS_ESCADA.filter((n) => n <= (nivelMax || 0) && !!(m && m['nivel_' + n]));
}

/* A MAGIA NÃO SOME QUANDO O KARMA BAIXA (18/11/2026, usuário: "Depois que o
   Dragoniano Líder usou a magia Dardos de Gelo uma vez na batalha, a magia
   sumiu depois"). Ele lança no nível 9, que custa 9, e o poço só paga uma
   vez: o automático descartava a magia e o painel abria no 9 travado em
   "karma insuficiente". Agora, sem karma para o nível máximo, o padrão é o
   maior nível que o karma ainda paga. null = fica no nível da lista. */
function nivelQueOKarmaPaga(base, karma) {
  if (!base || base.item || !(Number(base.custo_karma) > 0)) return null;
  const k = Number(karma) || 0;
  if (Number(base.custo_karma) <= k) return null;
  const cabem = (base.niveis || []).filter((n) => n <= k);
  return cabem.length ? Math.max(...cabem) : null;
}

/* ── Técnicas conhecidas pelo PJ ──────────────────────────────── */
/* Hoje a técnica vive como "modificador anexado ao ataque da arma". */
/* Retornamos os metadados úteis pro select; a mecânica fica TODO    */
/* até o usuário definir a fórmula numérica do bônus.                */
/* ── Técnicas e habilidades de CRIATURA (13/09/2026) ───────────────
   "O Haalin tem várias técnicas de combate, mas na batalha o menu técnica
    está desativado." A lista abria com `ator.tipo !== 'pj' → []`, e era a
   única trava — aplicar teste, efeito e custo de ação já não distinguem PJ
   de criatura. A aba Habilidade tinha a mesma trava.

   Regra do usuário: "O nível das habilidades, técnicas e magias é com base
   no nível e atributos da criatura. No caso das técnicas e habilidades o
   total leva em consideração o atributo de ajuste."
     nível = ESTÁGIO da criatura (número colado no texto, "Esquiva 7", não conta)
     total = nível + atributo de ajuste — totalTecnica / totalHabilidade, as
             mesmas contas do PJ

   `tecnicas_especiais` e `habilidades` são TEXTO separado por vírgula. Nome
   sem par no catálogo ("Bote", "Carga") some da lista mecânica e fica no
   texto do card, como a magia de criatura que não casa. */
const normNomeCriatura = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

function atributosDaCriatura(cri) {
  const n = (v) => Number(v) || 0;
  return { aura: n(cri.aura), carisma: n(cri.carisma), forca: n(cri.forca), fisico: n(cri.fisico),
    agilidade: n(cri.agilidade), percepcao: n(cri.percepcao), intelecto: n(cri.intelecto) };
}

// Os registros do catálogo que o texto da criatura nomeia, sem repetir.
function catalogoNomeadoPelaCriatura(csv, porKey) {
  const porNome = {};
  Object.values(porKey || {}).forEach((r) => { if (r && r.nome) porNome[normNomeCriatura(r.nome)] = r; });
  const out = [];
  const vistas = new Set();
  String(csv || '').split(',').forEach((txt) => {
    const nome = txt.trim().replace(/\s+\d+$/, '');
    const r = nome && porNome[normNomeCriatura(nome)];
    if (!r || vistas.has(r.key)) return;
    vistas.add(r.key);
    out.push(r);
  });
  return out;
}

/* ── habilidades/técnicas a partir da LINHA CRUA da criatura ───────────────
   Estas duas recebem a linha de `criaturas` direto, sem participante e sem o
   objeto `catalogos` inteiro. Existem porque o BESTIÁRIO precisa dos mesmos
   números (17/09/2026: "Habilidades — Sentidos: 16"), e ali não há batalha
   nenhuma: a tela tem a linha na mão, não um `ator` com ref_id.

   As versões `...DeCriatura` abaixo passaram a delegar para cá. A conta é UMA:
   se a ficha do bestiário calculasse por conta própria, o 16 da consulta e o
   16 do combate poderiam divergir sem ninguém decidir que deviam — e quem
   olhasse os dois não saberia qual acreditar. */
function habilidadesDaCriaturaCrua(cri, habilidadesByKey) {
  if (!cri || !cri.habilidades) return [];
  const habsByKey = habilidadesByKey || {};
  const nivel = Number(cri.estagio) || 1;
  const atributos = atributosDaCriatura(cri);
  return catalogoNomeadoPelaCriatura(cri.habilidades, habsByKey).map((h) => ({
    key: h.key, nome: h.nome, grupo: h.grupo, qtd: nivel,
    total: (typeof totalHabilidade === 'function')
      ? totalHabilidade(h.key, { [h.key]: nivel }, atributos, {}, habsByKey) : null,
    ajuste: h.ajuste, descricao: h.descricao,
  })).sort((a, b) => (a.nome || '').localeCompare(b.nome || ''));
}

function habilidadesDeCriatura(ator, catalogos) {
  const cri = criaturaDoAtor(ator, catalogos);
  return habilidadesDaCriaturaCrua(cri, catalogos && catalogos.habilidadesByKey);
}

// Ver a nota de habilidadesDaCriaturaCrua: mesma razão, mesmo par.
function tecnicasDaCriaturaCrua(cri, tecnicasByKey) {
  if (!cri || !cri.tecnicas_especiais) return [];
  const atributos = atributosDaCriatura(cri);
  const nivel = Number(cri.estagio) || 1;
  const out = [];
  catalogoNomeadoPelaCriatura(cri.tecnicas_especiais, tecnicasByKey).forEach((t) => {
    const total = (typeof totalTecnica === 'function') ? totalTecnica(t, { [t.key]: nivel }, atributos) : null;
    out.push({
      fonte: 'tecnica',
      key: t.key, nome: t.nome, nivel,
      total,
      uso: t.uso || null,
      grupo_armas: t.grupo_armas || null,
      grupo_armaduras: t.grupo_armaduras || null,
      efeito: t.efeito || null,
      descricao: t.descricao || null,
    });
  });
  return out;
}

function tecnicasDeCriatura(ator, catalogos) {
  const cri = criaturaDoAtor(ator, catalogos);
  return tecnicasDaCriaturaCrua(cri, catalogos.tecnicasByKey);
}

function tecnicasDoAtor(ator, catalogos) {
  if (!ator || !catalogos || !catalogos.tecnicasByKey) return [];
  if (ator.tipo === 'criatura') return tecnicasDeCriatura(ator, catalogos);
  if (ator.tipo !== 'pj') return [];
  const pj = catalogos.pjById[ator.ref_id];
  if (!pj || !pj.tecnicas) return [];
  const ficha = (typeof calcularFicha === 'function')
    ? calcularFicha(pj, catalogos.catalogoBySlug, ator.condicoes || pj.estado_atual?.condicoes, undefined, ator.subraca) : { atributos: {} };
  const atributos = ficha.atributos || {};
  const out = [];
  Object.entries(pj.tecnicas).forEach(([key, nivel]) => {
    const n = nivel || 0;
    if (n <= 0) return;
    const t = catalogos.tecnicasByKey[key];
    if (!t) return;
    const total = (typeof totalTecnica === 'function') ? totalTecnica(t, pj.tecnicas, atributos) : null;
    out.push({
      fonte: 'tecnica',
      key, nome: t.nome, nivel: n,
      total,
      uso: t.uso || null,
      grupo_armas: t.grupo_armas || null,
      // 09/09/2026: grupo_armaduras passou a ser regra (tecnicaPermitida).
      grupo_armaduras: t.grupo_armaduras || null,
      efeito: t.efeito || null,
    });
  });
  return out;
}

/* ── Filtra técnicas compatíveis com a arma equipada ──────────── */
/* Regra: técnica com `grupo_armas` específico (ex.: "CM") só       */
/* aparece para armas daquele grupo. 'Livre', vazio e null são      */
/* genéricas e aparecem para todas.                                 */
/* 09/09/2026 — 'Livre' NÃO era tratado: o teste era `!t.grupo_armas`,
   e 'Livre' é truthy, então caía no includes e as 31 técnicas
   genéricas (mais da metade da tabela) sumiam do dropdown. Agora a
   normalização passa por gruposDeArma, que devolve null para 'Livre'. */
function tecnicasCompativeisComArma(tecnicas, arma, catalogos) {
  if (!Array.isArray(tecnicas) || tecnicas.length === 0) return [];
  // grupoDaArma unifica a derivação (higiene 9, revisão final): sem arma OU
  // arma sem grupo identificável colapsam no mesmo `null`, e o filtro abaixo
  // já trata os dois casos igual (só as técnicas genéricas passam).
  const grupoArma = grupoDaArma(arma, catalogos);
  return tecnicas.filter((t) => {
    const grupos = gruposDeArma(t.grupo_armas);
    if (!grupos) return true;              // genérica
    if (!grupoArma) return false;          // arma sem grupo → não casa específica
    return grupos.includes(grupoArma);
  });
}

/* A técnica pode ser ATIVADA com o equipamento atual?
   Duas portas, as duas vindas do banco:
     grupo_armas      → a arma empunhada (grupo_sigla do ataque)
     grupo_armaduras  → a armadura vestida (defesa_sigla do snapshot, L/M/P)
   'Livre' libera. A arma é checada primeiro porque é a restrição que o
   jogador resolve trocando de item na hora.

   grupo_armaduras nunca tinha virado regra em lugar nenhum até 09/09/2026 —
   só era exibido no bestiário e na ficha. */
function tecnicaPermitida(tecnica, ator, arma, catalogos) {
  const gArmas = gruposDeArma(tecnica && tecnica.grupo_armas);
  if (gArmas) {
    const grupoArma = grupoDaArma(arma, catalogos);
    if (!grupoArma || !gArmas.includes(grupoArma)) return { pode: false, motivo: 'arma' };
  }
  const gArmaduras = gruposDeArma(tecnica && tecnica.grupo_armaduras);
  if (gArmaduras) {
    const sigla = ((ator && ator.defesa_sigla) || 'L').toUpperCase();
    if (!gArmaduras.includes(sigla)) return { pode: false, motivo: 'armadura' };
  }
  return { pode: true, motivo: null };
}

/* ── O motivo da restrição de ARMA, por extenso (13/09/2026) ────────
   "Na hora de usar técnica e magia, não está avisando o motivo de não poder
    usar. Se a restrição for de tipo da arma, avise." (usuário)
   A tela dizia "Exige arma do grupo: CP, EP." — sem dizer que arma estava na
   mão nem de que grupo ela é. Aqui: grupos exigidos com nome (GRUPOS_ARMAS),
   e a arma empunhada com o grupo dela. null quando a arma não é o problema. */
function nomeGrupoArma(sigla, isEn) {
  const g = (typeof GRUPOS_ARMAS !== 'undefined' && Array.isArray(GRUPOS_ARMAS))
    ? GRUPOS_ARMAS.find((x) => x.sigla === sigla) : null;
  const nome = g ? (isEn ? (g.nomeEn || g.nome) : g.nome) : null;
  return nome ? `${sigla} (${nome})` : sigla;
}
function motivoArmaTecnica(tecnica, arma, catalogos, isEn) {
  const exigidos = gruposDeArma(tecnica && tecnica.grupo_armas);
  if (!exigidos) return null;
  const grupo = grupoDaArma(arma, catalogos);
  if (grupo && exigidos.includes(grupo)) return null;
  const lista = exigidos.map((s) => nomeGrupoArma(s, isEn)).join(isEn ? ' or ' : ' ou ');
  const nomeArma = arma && (arma.nome || (catalogos && catalogos.catalogoBySlug && arma.slug
    && catalogos.catalogoBySlug[arma.slug] && catalogos.catalogoBySlug[arma.slug].nome));
  const mao = !arma
    ? (isEn ? 'no weapon in hand' : 'nenhuma arma empunhada')
    : grupo
      ? (isEn ? `${nomeArma || 'the weapon'} is group ${nomeGrupoArma(grupo, isEn)}`
              : `${nomeArma || 'a arma'} é do grupo ${nomeGrupoArma(grupo, isEn)}`)
      : (isEn ? `${nomeArma || 'the weapon'} has no weapon group` : `${nomeArma || 'a arma'} não tem grupo de arma`);
  return isEn ? `Requires a weapon of group ${lista} — ${mao}.` : `Exige arma do grupo ${lista} — ${mao}.`;
}

/* ── Pontos de ação por classe (spec do sistema) ──────────────── */
// 09/09/2026: o 2º ponto de ação passou a ser prêmio da ESPECIALIZAÇÃO.
// Antes, Guerreiro/Ladino já nasciam com 2 e subiam para 4 especializados —
// saíam na frente das demais profissões desde o estágio 1. Agora todo mundo
// começa com 1.
// O +1 por velocidade >= 30 (processarViradaDeRodada) continua por cima disto:
// um especializado veloz age 3 vezes, não 2.
/* ── Os DOIS pontos de ação, e por que são separados ───────────────
   Regra do usuário, 12/09/2026: Guerreiro e Ladino especializados seguem
   tendo duas ações, mas a SEGUNDA só serve para técnica de combate. Todo o
   resto — magia, habilidade, item, ataque de arma — sai da primeira.

   Por isso `pontosAcaoPJ` passou a devolver 1 para TODO MUNDO e o segundo
   ponto virou um pool próprio (`pontosAcaoTecnicaPJ`). Manter os dois num
   número só não daria: `pa_rest: 2` não sabe dizer que um deles é restrito, e
   o Guerreiro especializado atacaria duas vezes por rodada.

   É o mesmo desenho de `pa_ataque_extra` (Golpe Duplo e irmãs), que já é um
   ponto restrito a um tipo de ação e é consumido ANTES do pa_rest. */
function pontosAcaoPJ() {
  return 1;
}

/* O ponto de ação EXCLUSIVO de técnica. Só a ESPECIALIZAÇÃO o concede, e só
   a Guerreiro e Ladino — mesma condição que valia para o 2º PA antes de ele
   virar restrito. Criatura nunca tem: é sempre 1 ponto livre. */
function pontosAcaoTecnicaPJ(pj) {
  const prof = pj && pj.profissao;
  const guerreiroOuLadino = prof === 'Guerreiro' || prof === 'Ladino';
  return (guerreiroOuLadino && pj.especializacao) ? 1 : 0;
}

/* ── Pontos de ação DESTA rodada, a partir da base e da velocidade ─
   Regra do sistema, lida da descrição da magia Velocidade: "Se sua velocidade
   ultrapassar 30, você terá uma segunda ação na mesma rodada". Vale para
   QUALQUER combatente acima de 30, PJ ou criatura, venha o bônus de magia ou
   de velocidade natural — confirmado pelo usuário em 12/09/2026.

   30 EXATOS GANHAM desde 08/11/2026 (usuário: "com 30 de velocidade ou
   mais, ganha 1 ponto de ação extra"). Antes era estrito (> 30), e a ficha
   (pontosAcaoDobrados, >= 30) e a batalha discordavam no 30 exato.

   `pa_max` é a BASE (profissão no PJ, 1 na criatura) e não muda; o bônus
   entra no `pa_rest` de cada rodada. Por isso esta função existe e é chamada
   nos dois lugares que montam pa_rest — montarSnapshots (rodada 1) e
   processarViradaDeRodada (da 2 em diante).

   Existir num lugar só é o ponto: o bônus vivia SÓ na virada de rodada, então
   na primeira rodada ninguém o recebia. Um combatente veloz agia uma vez na
   rodada 1 e duas da 2 em diante, sem nada explicando a diferença. */
function paDaRodada(paBase, vbEfetivoDoP, semAcaoExtra) {
  const base = Math.max(0, Number(paBase) || 0);
  // No limite da carga (91%+) não há ação extra (07/11/2026, FAIXAS_DE_CARGA).
  if (semAcaoExtra) return base;
  return base + ((Number(vbEfetivoDoP) || 0) >= 30 ? 1 : 0);
}

/* ── Dano em cascata EH → AR → EF (com transbordo) ────────────── */
/* Crítico pula a EH e começa na AR. Excedente após a EF bater o piso de   */
/* morte é "sobra" (overkill).                                             */
/* Regras confirmadas (06/07/2026):                                        */
/*   • EH chegar a 0 DESMAIA sempre (também no meio do combate). Guarda    */
/*     eh_max > 0: combatente sem pool de EH não vive desmaiado.           */
/*   • A EF fica NEGATIVA: absorve dano até o piso EF_MORTE (−15). Entre   */
/*     0 e −14 o personagem está caído (desmaiado, morrendo); EF ≤ −15 =   */
/*     MORTO. EF 0 deixou de ser morte imediata.                           */
/* O 3º parâmetro era um booleano `critico`. Virou objeto de modificadores
   na Fase 2 das técnicas, porque agora há três motivos diferentes pra pular
   uma camada: crítico, `ignora_eh` (Golpe Letal e as 5 irmãs, mais a
   condição Derrubado) e `ignora_armadura` (Disparo Certeiro, Explorar
   Fraqueza). Booleano ainda é aceito e vira `{ critico: <valor> }` — os
   chamadores antigos não mudam de comportamento, e motor-batalha.test.js
   prova isso sem alterar uma expectativa. */
const EF_MORTE = -15;
/* Onde cai o desgaste quando um golpe fura o limiar.

   Decisão do usuário (11/09/2026): na peça com MAIS resistência restante —
   a mais inteira aguenta o tranco. O conjunto se gasta de forma equilibrada
   e nenhuma peça quebra muito antes das outras, o que também deixa as
   barrinhas do inventário legíveis (descem juntas, em degraus).

   Empate resolve pela primeira da lista; a ordem das peças é a do
   inventário, estável entre golpes.

   CADA PEÇA QUEBRA SOZINHA (30/10/2026, usuário): "Peças sem resistência
   quebram no primeiro golpe" — a que nasce sem (Ombreira, Braçadeira,
   Caneleira e Coturno leves) e a que se gastou até 0. Por isso a peça em 0
   vem ANTES do desgaste: o golpe que fura o limiar quebra UMA delas — a de
   MENOR absorção (empate: menor defesa, depois a primeira da lista) — e só
   quando não sobra nenhuma em 0 é que ele gasta 1 da mais inteira. Peça
   quebrada nunca é escolhida de novo. */
function desgastarArmadura(pecas) {
  if (!Array.isArray(pecas) || pecas.length === 0) return pecas;
  let menor = -1;
  pecas.forEach((pc, i) => {
    if (!pc || pc.quebrada || (Number(pc.res) || 0) > 0) return;
    if (menor < 0) { menor = i; return; }
    const a = Number(pc.abs) || 0, d = Number(pc.def) || 0;
    const am = Number(pecas[menor].abs) || 0, dm = Number(pecas[menor].def) || 0;
    if (a < am || (a === am && d < dm)) menor = i;
  });
  if (menor >= 0) return pecas.map((pc, i) => (i === menor ? { ...pc, res: 0, quebrada: true } : pc));
  let alvo = -1, maior = 0;
  pecas.forEach((pc, i) => {
    if (!pc || pc.quebrada) return;
    const r = Math.max(0, Number(pc.res) || 0);
    if (r > maior) { maior = r; alvo = i; }
  });
  if (alvo < 0) return pecas;   // todas já quebradas
  return pecas.map((pc, i) => (i === alvo ? { ...pc, res: Math.max(0, (Number(pc.res) || 0) - 1) } : pc));
}
const somaRes = (pecas) => (Array.isArray(pecas) ? pecas : [])
  .reduce((s, pc) => s + (pc && !pc.quebrada ? Math.max(0, Number(pc.res) || 0) : 0), 0);

/* Um golpe de desgaste no ATOR: gasta (ou quebra) uma peça e, se quebrou,
   tira do limiar (`ar`/`ar_max`) e da defesa a parte DAQUELA peça — e o
   bônus do conjunto, se ela era do conjunto completo. Sem peças, desconta o
   escalar `res` (criatura). */
function desgastarAtor(p) {
  const pecas = Array.isArray(p.armadura_pecas) && p.armadura_pecas.length ? p.armadura_pecas : null;
  if (!pecas) return { ...p, res: Math.max(0, (Number(p.res) || 0) - 1) };
  const novas = desgastarArmadura(pecas);
  const i = novas.findIndex((pc, k) => pc && pc.quebrada && !(pecas[k] && pecas[k].quebrada));
  let out = { ...p, armadura_pecas: novas, res: somaRes(novas) };
  if (i < 0) return out;
  const pc = novas[i];
  let abs = Number(pc.abs) || 0, def = Number(pc.def) || 0;
  const cb = p.conjunto_bonus;
  if (cb && pc.conjunto && pc.conjunto === cb.conjunto) {
    abs += Number(cb.abs) || 0; def += Number(cb.def) || 0;
    out.conjunto_bonus = null;
  }
  out.ar = Math.max(0, (Number(out.ar) || 0) - abs);
  if (Number.isFinite(out.ar_max)) out.ar_max = Math.max(0, out.ar_max - abs);
  if (Number.isFinite(out.defesa_valor)) out.defesa_valor = out.defesa_valor - def;
  return out;
}

/* ── Redução de dano elemental (puro) ──────────────────────────────
   Roda ANTES de aplicarDanoCascata, reduzindo o NÚMERO DE ENTRADA. É
   deliberado: a cascata é a área com mais correções do projeto (bc1fa6a…
   c0eb189) e motor-batalha.test.js congela as regras dela. Mexer aqui em vez
   de lá é o que mantém aquela suíte intocada.

   Casamento por elemento:
     • elemento da proteção IGUAL ao do golpe → corta;
     • elemento da proteção NULL              → corta qualquer golpe ELEMENTAL
                                                (Armadura Elemental);
     • golpe SEM elemento ("dano base")       → nada corta, nem a genérica.

   A última regra é a que separa Toque Gélido das manipulações: dano base não
   é elemental, então proteção elemental não o alcança.

   Piso 0 — redução maior que o golpe não vira cura. */
function danoAposReducao(dano, alvoP, elemento) {
  const d = Math.max(0, Math.floor(Number(dano) || 0));
  if (!d || !alvoP || !Array.isArray(alvoP.status_temp)) return d;
  const corte = alvoP.status_temp.reduce((s, st) => {
    const ef = st.efeito;
    if (!ef || ef.tipo !== 'reducao_dano') return s;
    /* DANO BASE (elemento null) — a regra tem duas metades.

       Proteção ELEMENTAL não alcança dano base: Piroproteção não segura
       porrada de maça. Era um `if (!elemento) return d` no topo, que saía
       antes de somar nada.

       Parede de Cristal quebrou essa generalização (12/09/2026): ela barra
       "qualquer objeto ou criatura com corpo físico", então corta o golpe de
       maça também. `base: true` no efeito é quem diz isso — as três proteções
       elementais não o têm e seguem exatamente como antes. */
    if (!elemento && !ef.base) return s;
    // `!= null` distingue undefined (entrada malformada) de null ("qualquer").
    if (elemento && ef.elemento != null && ef.elemento !== elemento) return s;
    return s + (Number(ef.valor) || 0);
  }, 0);
  return Math.max(0, d - corte);
}

function aplicarDanoCascata(dano, p, mods) {
  const m = (mods && typeof mods === 'object') ? mods : { critico: !!mods };
  const pulaEh = !!(m.critico || m.ignoraEh);
  let r = Math.max(0, Math.floor(dano || 0));
  let eh = p.eh, ef = p.ef;
  const res = Number.isFinite(p.res) ? p.res : 0;
  // Criatura não tem peças (a tabela não tem inventário): cai no ramo do
  // escalar logo abaixo. PJ tem, e aí o desconto é por peça.
  const pecas = Array.isArray(p.armadura_pecas) && p.armadura_pecas.length ? p.armadura_pecas : null;
  // Armadura de pé: com peças, enquanto houver UMA inteira (mesmo em 0 de
  // resistência — o golpe que fura a quebra); sem peças, enquanto res > 0.
  const temArmadura = pecas ? pecas.some((pc) => pc && !pc.quebrada) : res > 0;
  let desg = null;   // o ator depois do desgaste, quando o golpe furou o limiar
  if (!pulaEh && eh > 0)          { const c = Math.min(eh, r); eh -= c; r -= c; }
  /* ── A ABSORÇÃO DESCONTA DO GOLPE (regra do usuário, 30/10/2026)

     "Se não sobrar nenhuma absorção, o dano vai para a energia física. Por
     exemplo, se minha absorção é 20, um golpe 28 remove 8 da energia física
     e remove 1 resistência da armadura." Substitui o LIMIAR de 11/09/2026,
     em que todo golpe acima de `ar` era segurado inteiro.

       • golpe ATÉ a absorção (`ar`) → segurado inteiro, nada se gasta;
       • golpe ACIMA da absorção     → o que sobra (golpe − ar) chega à EF e
                                       a armadura paga 1 de desgaste;
       • armadura toda quebrada      → o dano passa inteiro.

     O desgaste é por peça (desgastarAtor): a peça sem resistência quebra
     primeiro. Ela não absorve nada, então quem só veste peças que defendem
     (absorção 0) quebra uma no primeiro golpe e leva o dano todo. `ar` não é
     decrementado pelo golpe; só cai quando uma peça que absorvia quebra. */
  if (r > 0 && !m.ignoraArmadura && temArmadura && (pecas || p.ar > 0)) {
    const abs = Math.max(0, Number(p.ar) || 0);
    /* TODO GOLPE DESGASTA (30/11/2026, usuário: "Toda vez que uma armadura for
       atacada, mesmo que a absorção seja maior que o golpe, a resistência vai
       cair"). Antes só desgastava o golpe que passava da absorção. */
    desg = desgastarAtor(p);
    r = Math.max(0, r - abs);
  } else if (r > 0 && !m.ignoraArmadura) {
    /* A ABSORÇÃO DO ELIXIR SEM ARMADURA (14/11/2026, auditoria item 19). A
       poção ou o elixir de absorção soma em `ar` SEM subir `ar_max` (buff
       temporário, ver aplicarEfeitoItemSnapshot) — e o ramo acima só descontava
       com armadura de pé, então quem lutava sem armadura (ou com ela toda
       quebrada) bebia e não ganhava nada. O que passa do `ar_max` segura o
       golpe do mesmo jeito; sem peça, não há desgaste. */
    // Sem `ar_max` não dá para separar o elixir da armadura: não supõe nada.
    const temMax = p.ar_max != null && Number.isFinite(Number(p.ar_max));
    const extra = temMax ? Math.max(0, (Number(p.ar) || 0) - Number(p.ar_max)) : 0;
    if (extra > 0) r = Math.max(0, r - extra);
  }
  if (r > 0 && ef > EF_MORTE) { const c = Math.min(ef - EF_MORTE, r); ef -= c; r -= c; }
  /* SEM EF, A EH ESGOTA (29/11/2026, usuário: "O combatente que perde toda sua
     EF, a EH esgota"). O crítico e o golpe que ignora a EH chegam à EF com a
     EH cheia; quando a EF acaba, a EH vai junto. */
  if (ef <= 0 && (Number(p.ef) || 0) > 0 && eh > 0) eh = 0;
  let status = p.status;
  // Qualquer um que não esteja morto pode morrer — inclusive quem desistiu.
  // Espelha podeSerAtacado: se dá pra atacar, tem que dar pra matar, senão o
  // alvo vira saco de pancada imortal.
  if (ef <= EF_MORTE && status !== 'morto') status = 'morto';
  else if (!p.desmaio_cumprido && ef < 0 && status === 'ativo') status = 'desmaiado';
  // Resistência à Dor (30/11/2026): quem a tem escolhe, em vez de desmaiar já.
  if (status === 'desmaiado' && p.status === 'ativo' && podeResistirADor(p)) {
    return { ...(desg || p), eh, ef, status: 'ativo', sobra: r, res: desg ? desg.res : res, escolha_dor: true };
  }
  // O zz de 4 rodadas quando a EF cai abaixo de 0 (ver desmaioPorDanoNaEf).
  return desmaioPorDanoNaEf({ ...(desg || p), eh, ef, status, sobra: r, res: desg ? desg.res : res }, p.ef);
}

/* ── RESISTÊNCIA À DOR NO DESMAIO (30/11/2026) ───────────────────────────
   Usuário: 'Quando a EF ficar a zero, o combatente terá a opção de usar
   "Resistência à Dor" para continuar combatendo, do contrário, irá desmaiar.'
   Quem tem a técnica (PJ: pj.tecnicas; criatura: tecnicas_especiais) e ainda
   não a gastou nesta batalha (é de uso Único) não desmaia na hora: fica de pé
   com `escolha_dor`, e a janela pergunta. Usar: segue lutando com a EF
   negativa (desmaio_cumprido) até a morte em EF_MORTE, gasta a técnica e
   aplica o efeito dela (o total na RF por 5 rodadas). Não usar: desmaia,
   como antes. */
const TEC_DOR = 'resistencia_a_dor';
function temResistenciaADor(fonte) {
  if (!fonte) return false;
  if (typeof fonte === 'string') return /resist[êe]ncia\s+[àa]\s+dor/i.test(fonte);
  if (typeof fonte === 'object') return Number(fonte[TEC_DOR]) > 0;
  return false;
}
function podeResistirADor(p) {
  return !!(p && p.resistencia_dor && !(p.tecnicas_usadas || []).includes(TEC_DOR));
}
function usarResistenciaADor(p, catalogos) {
  if (!p) return p;
  const { escolha_dor, ...resto } = p;
  let out = { ...resto, desmaio_cumprido: true, tecnicas_usadas: [...(p.tecnicas_usadas || []), TEC_DOR] };
  const tec = catalogos && typeof tecnicasDoAtor === 'function'
    ? tecnicasDoAtor(p, catalogos).find((t) => t && t.key === TEC_DOR) : null;
  if (tec && typeof aplicarEfeitoTecnica === 'function') out = aplicarEfeitoTecnica(out, tec, Number(tec.total) || 0, {});
  return out;
}
function desmaiarSemDor(p) {
  if (!p) return p;
  const { escolha_dor, ...resto } = p;
  const d = { ...resto, status: 'desmaiado' };
  return d.tipo === 'pj' && !temDesmaioEf(d) ? comDesmaioEf(d) : d;
}

/* ── Chaves das 8 condições (Reputação, Sono, Sanidade, Saúde, Hidratação,
   Sobriedade, Temperatura, Alimentação) — derivadas de EFEITO_CONDICAO_MAP
   (01-core/inventario-helpers.jsx) por scope==='condicoes', pra nunca
   divergir do mapa real caso ganhe/perca um label. Fallback hardcoded só
   se o helper ainda não tiver carregado (não deveria acontecer na ordem
   real de import, mas evita undefined.values() quebrar o snapshot). */
/* As chaves GRAVADAS (27/09/2026). O mapa de rótulos ganhou Frio e Calor, que
   não são barras no banco — são os dois lados de termorregulacao. */
const CONDICOES_KEYS = ['reputacao', 'animo', 'sanidade', 'vitalidade', 'hidratacao', 'euforia', 'termorregulacao', 'nutricao'];


/* ── Monta o snapshot de combate de cada participante ───────────
   personagensPools (opcional): jsonb da história { [pjId]: { ef, eh, ar, karma } }.
   Se a chave do PJ existe, esses valores entram como o "atual" do snapshot;
   max continua sendo o calculado da ficha (sequela = atual < max).      */
/* ── As magias que já estavam ativas quando a luta começou ─────────
   Degrau 3 (12/09/2026). Magia de duração de CALENDÁRIO evocada fora de
   combate fica na ficha com data de vencimento (estado_atual.magias_ativas).
   É aqui que ela vira efeito: uma Bênção de "1 hora" lançada antes de entrar
   na masmorra está valendo quando a luta começa.

   Reusa aplicarEfeitoMagia — a MESMA função que a conjuração dentro da
   batalha usa. Um segundo caminho daria números diferentes para a mesma magia
   conforme onde foi evocada.

   `duracaoNoNivel` devolve `rodadas: null` para duração de calendário, e isso
   já significa "dura a batalha inteira" no motor — que é o certo: uma hora é
   mais longa que qualquer combate. */
function semearMagiasAtivas(snap, pj, magiasByKey, dataJogo) {
  const ativas = (pj && pj.estado_atual && pj.estado_atual.magias_ativas) || null;
  if (!Array.isArray(ativas) || ativas.length === 0) return snap;
  if (typeof magiasAtivasVigentes !== 'function' || typeof aplicarEfeitoMagia !== 'function') return snap;
  // VENCIMENTO PREGUIÇOSO: filtra na leitura, contra a data do jogo de agora.
  const vigentes = magiasAtivasVigentes(ativas, dataJogo);
  let out = snap;
  vigentes.forEach((a) => {
    const cat = magiasByKey && magiasByKey[a.key];
    if (!cat) return;
    out = aplicarEfeitoMagia(out, cat, a.nivel);
  });
  /* A transformação que JÁ vinha da ficha é marcada: ela já está em
     magias_ativas com o vencimento dela, e o fim da batalha não deve
     renová-la (estadoAoEncerrar). Evocar de novo na luta troca o status por
     um sem a marca — aí sim renova. */
  if (out !== snap && Array.isArray(out.status_temp)) {
    out = { ...out, status_temp: out.status_temp.map((s) => (
      s && s.efeito && s.efeito.tipo === 'transformacao' ? { ...s, semeada: true } : s)) };
  }
  return out;
}

/* ── Bônus de iniciativa da montagem (puro) ────────────────────────
   Decisão do usuário, 12/09/2026: "ao entrar em uma batalha, deve ser possível
   adicionar um valor de 1 a 10 na iniciativa/velocidade de todos os
   participantes" — um valor POR participante.

   É o que faltava para representar quem começa em vantagem: emboscada,
   prontidão, quem viu o outro antes. Um valor único para todos não mudaria a
   ordem (todos subiriam igual); por participante, muda.

   Soma na VELOCIDADE, não numa coluna própria. Consequência assumida: mexe
   também no passo do tabuleiro e na ação extra acima de 30 — e é coerente,
   porque quem reagiu mais rápido está mais rápido nesta cena.

   Teto de 10 e piso de 0 aqui, e não só no input: valor vindo de batalha
   antiga ou digitado fora da tela não pode estourar a regra. */
const BONUS_INICIATIVA_MAX = 10;

function bonusIniciativaDe(p) {
  const n = Math.floor(Number(p && p.bonus_iniciativa) || 0);
  return Math.max(0, Math.min(BONUS_INICIATIVA_MAX, n));
}

/* O CONHECIMENTO ROUBADO NA LUTA (07/11/2026, Ritual de Sangue): o PJ entra
   nos catálogos da batalha com o roubado somado (pjComConhecimentoRoubado,
   01-core) — habilidade, magia ou técnica usável enquanto vale. Só leitura:
   a batalha não grava habilidades, magias nem técnicas da ficha. */
function comRouboNaBatalha(pj, dataJogo) {
  const fn = typeof window !== 'undefined' && window.pjComConhecimentoRoubado;
  return typeof fn === 'function' ? fn(pj, dataJogo) : pj;
}

/* EM FORMA, PARA A ARENA (01/12/2026, usuário: "Toda nova arena vai começar
   com os personagens em sua melhor forma, EF, EH, Karma, etc cheios, sem
   penalidades por doença, sono e outras situações"). A cópia da ficha que a
   arena usa: sem vitalidade gravada (as pools entram no máximo), condições no
   neutro (0), sem os status da ficha (veneno, doença…) e a armadura inteira —
   nenhuma peça quebrada nem gasta. A ficha de verdade não muda. */
function pjEmForma(pj) {
  if (!pj) return pj;
  const ea = pj.estado_atual || {};
  const inv = pj.inventario || null;
  const itens = inv && Array.isArray(inv.itens)
    ? inv.itens.map((it) => {
      if (!it || (!it.quebrada && it.res == null)) return it;
      const { quebrada, res, ...resto } = it;
      return resto;
    })
    : null;
  return {
    ...pj,
    estado_atual: { ...ea, vitalidade: null, condicoes: {}, status: [] },
    ...(itens ? { inventario: { ...inv, itens } } : {}),
  };
}

/* `opcoes` (01/12/2026, a Arena): `pjs` = as fichas já lidas (o jogador não lê
   a ficha dos colegas pela tabela — vem da RPC arena_personagens); `emForma`
   = cada personagem entra pela cópia de pjEmForma. */
async function montarSnapshots(parts, personagensPools, magiasByKey, dataJogo, opcoes = {}) {
  const emForma = !!(opcoes && opcoes.emForma);
  const pools = emForma ? {} : (personagensPools || {});
  // O vento da mesa na largada (ver useVentoDaBatalha): as viradas seguintes
  // recarimbam com o vento corrente.
  const ventoVbLargada = penalidadeVentoNaBatalha(dataJogo && dataJogo.tempo && dataJogo.tempo.vento);
  // Garante inst_id único em todos os participantes — inclusive batalhas antigas
  // criadas antes desta correção, que não têm inst_id no banco.
  // Bandos (formarBandos, idempotente) e um número de iniciativa por TIPO de
  // criatura (iniciativaPorTipo): completam a batalha montada antes das regras.
  const partsComInstId = iniciativaPorTipo(formarBandos(parts.map((p, i) => ({
    ...p,
    inst_id: p.inst_id || `${p.tipo}:${p.ref_id}:boot:${i}:${Math.random().toString(36).slice(2, 7)}`,
  }))));
  const pjIds  = partsComInstId.filter((p) => p.tipo === 'pj').map((p) => p.ref_id);
  const criIds = partsComInstId.filter((p) => p.tipo === 'criatura').map((p) => p.ref_id);
  const pjsProntos = opcoes && Array.isArray(opcoes.pjs) ? opcoes.pjs : null;
  const [pjRes, itRes, criRes] = await Promise.all([
    pjsProntos ? Promise.resolve({ data: pjsProntos.filter((p) => p && pjIds.some((id) => String(id) === String(p.id))) })
      : pjIds.length  ? supabaseClient.from('personagens').select('*').in('id', pjIds) : Promise.resolve({ data: [] }),
    fetchCatalogoCompleto(),
    criIds.length ? supabaseClient.from('criaturas').select('*').in('id', criIds)  : Promise.resolve({ data: [] }),
  ]);
  const catalogoBySlug = {};
  (itRes.data || []).forEach((it) => { catalogoBySlug[it.slug] = it; });
  const pjById = {};  (pjRes.data  || []).forEach((p) => { pjById[p.id] = comRouboNaBatalha(emForma ? pjEmForma(p) : p, dataJogo); });
  const criById = {}; (criRes.data || []).forEach((c) => { criById[c.id] = c; });

  // Animal marcado como montado sobe no cavalo já na largada (14/09/2026).
  return amarrarMontariasIniciais(partsComInstId.map((p) => {
    const bonusIni = bonusIniciativaDe(p);
    if (p.tipo === 'pj') {
      const pj = pjById[p.ref_id];
      if (!pj) {
        const condicoesVazias = {};
        CONDICOES_KEYS.forEach((k) => { condicoesVazias[k] = 0; });
        return { ...p, vb: 0, pa_max: 1, pa_rest: 1, eh: 0, eh_max: 0, ar: 0, ar_max: 0, ef: 0, ef_max: 0, karma: 0, karma_max: 0, condicoes: condicoesVazias, defesa_sigla: 'L', defesa_valor: 0, rf: 0, rm: 0, status: 'ativo', ausente: true };
      }
      // Sub-raça (Vampiro/Lobisomem) fixada na largada com a data da mesa,
      // e guardada no snapshot: os cálculos do combate leem ela de lá.
      const subracaPj = subracaEfetiva(pj, dataJogo);
      const d = calcularFicha(pj, catalogoBySlug, pj.estado_atual?.condicoes, undefined, subracaPj).derivadas;
      /* Os números de CADA forma, prontos para a troca no meio da luta
         (ajustarFormaSnapshot). Chave '' = forma natural. */
      const formas = {};
      ['', ...Object.keys(GAME_DATA.subracas)].forEach((f) => {
        const df = f === subracaPj || (f === '' && !subracaPj) ? d
          : calcularFicha(pj, catalogoBySlug, pj.estado_atual?.condicoes, undefined, f || null).derivadas;
        const def = /^[TLMP](-?\d+)$/.exec(String(df.defesa || ''));
        formas[f] = {
          ef: df.energiaFisica || 0, eh: df.energiaHeroica || 0, ka: df.karma || 0,
          vb: df.velocidade || 0, rf: df.resistenciaFisica || 0, rm: df.resistenciaMagica || 0,
          def: def ? parseInt(def[1], 10) : 0,
        };
      });
      const pa = pontosAcaoPJ(pj);
      // Ponto exclusivo de tecnica (Guerreiro/Ladino especializado). Pool
      // proprio porque um numero so nao sabe dizer que um ponto e restrito.
      const paTec = pontosAcaoTecnicaPJ(pj);
      const defParsed = /^([TLMP])(-?\d+)$/.exec(String(d.defesa || ''));
      // Pools atuais — PRIORIDADE: estado_atual.vitalidade (fonte canônica —
      // é onde a ficha grava edições e onde o encerramento persiste as
      // sequelas) → personagens_pools (só dados LEGADOS de batalhas
      // encerradas antes da migração p/ estado_atual; encerramentos novos
      // limpam o pool) → máximo (barras cheias).
      // Sem essa ordem, um pool antigo com ef −15 "ressuscitava" a morte
      // mesmo depois do usuário restaurar a saúde na ficha.
      const persist   = pools[p.ref_id] || null;                 // legado
      const vitEstado = pj.estado_atual?.vitalidade || null;     // canônico
      const ehMax = d.energiaHeroica || 0;
      const arMax = d.absorcao || 0;
      const efMax = d.energiaFisica || 0;
      const kMax  = d.karma || 0;
      const ehCur = (vitEstado && Number.isFinite(vitEstado.eh))
        ? Math.max(0, Math.min(ehMax, vitEstado.eh))
        : (persist && Number.isFinite(persist.eh))
          ? Math.max(0, Math.min(ehMax, persist.eh))
          : ehMax;
      // AR é a ÚNICA pool sem teto na entrada (decisão do usuário,
      // 01/09/2026: "o buff pode ficar acima fora de combate"). Um elixir de
      // Absorção passa do ar_max de propósito — aplicarEfeitosItem e
      // aplicarEfeitoItemSnapshot já não põem teto nesse escopo, e cortar
      // aqui fazia o buff evaporar entre um combate e o seguinte. Piso 0
      // continua valendo. Cobertura: 12-batalha/entrada-pools.test.js.
      /* Piso no equipamento (14/09/2026): a absorção deixou de ser poça que
         esvazia (limiar, 11/09/2026), então um valor gravado ABAIXO do que as
         peças dão é resto do modelo antigo — o Yuldrous entrava com 21 vestindo
         32. Acima do máximo continua valendo: é o elixir. */
      const arCur = Math.max(arMax, (vitEstado && Number.isFinite(vitEstado.ar))
        ? vitEstado.ar
        : (persist && Number.isFinite(persist.ar))
          ? persist.ar
          : arMax);
      /* RESISTÊNCIA (durabilidade da armadura) — soma de `itens.resistencia`
         das MESMAS peças que somam a absorção. É o que se gasta quando um
         golpe fura o limiar; ver aplicarDanoCascata.

         Persiste em estado_atual.vitalidade igual às outras pools: armadura
         amassada continua amassada na próxima batalha. Conserto é assunto
         separado — hoje só volta ao cheio quem trocar a peça. */
      const pecasArm = (typeof pecasDeArmadura === 'function')
        ? pecasDeArmadura(pj, catalogoBySlug) : [];
      const resMax = pecasArm.reduce((s, pc) => s + pc.res_max, 0);
      const resCur = pecasArm.reduce((s, pc) => s + pc.res, 0);
      // EF aceita NEGATIVO (piso EF_MORTE): morto encerrado persiste ef −15;
      // caído-vivo pode persistir entre −14 e 0. ⚠️ Dados LEGADOS: batalhas
      // encerradas antes desta regra gravavam morto como ef 0 — esses PJs
      // passam a entrar como DESMAIADOS (vivos).
      const efCur = (vitEstado && Number.isFinite(vitEstado.ef))
        ? Math.max(EF_MORTE, Math.min(efMax, vitEstado.ef))
        : (persist && Number.isFinite(persist.ef))
          ? Math.max(EF_MORTE, Math.min(efMax, persist.ef))
          : efMax;
      // Karma: estado_atual.vitalidade usa 'ka' (padrão ficha); pools usa 'karma'.
      const kCur  = (vitEstado && Number.isFinite(vitEstado.ka))
        ? Math.max(0, Math.min(kMax, vitEstado.ka))
        : (persist && Number.isFinite(persist.karma))
          ? Math.max(0, Math.min(kMax, persist.karma))
          : kMax;
      // Status de entrada espelha a cascata: morto só no piso; EF abaixo de 0
      // entra desmaiado (18/11/2026: a EH zerada não derruba mais).
      const status = (efCur <= EF_MORTE) ? 'morto'
        : (efCur < 0 ? 'desmaiado' : 'ativo');
      // Condições (Reputação, Sono, Sanidade, Saúde, Hidratação, Sobriedade,
      // Temperatura, Alimentação) — herdam direto de pj.estado_atual.condicoes
      // (NÃO via personagens_pools, que é só pra eh/ar/ef/karma). Escala
      // -COND_LIMITE..+COND_LIMITE, 0 = neutro; sem "_max" próprio; ausente =
      // 0 (mesmo default de aplicarEfeitosItem — era 100/"cheio" na escala antiga).
      const _COND_LIMITE = (typeof COND_LIMITE !== 'undefined' ? COND_LIMITE : null) ?? window.COND_LIMITE ?? 50;
      const condBase = (pj.estado_atual && pj.estado_atual.condicoes) || {};
      const condicoes = {};
      // 0..100; a Temperatura tem sinal (−100 frio … +100 calor).
      CONDICOES_KEYS.forEach((k) => {
        const v = Number(condBase[k]);
        const piso = k === 'termorregulacao' ? -_COND_LIMITE : 0;
        condicoes[k] = Number.isFinite(v) ? Math.max(piso, Math.min(_COND_LIMITE, v)) : 0;
      });
      const snapPj = {
        tipo: 'pj', ref_id: p.ref_id, nome: p.nome,
        // O elemento do PJ é o da profissão (26/09/2026) — ver danoFinal.
        elemento: (typeof elementoDaProfissao === 'function' ? elementoDaProfissao(pj.profissao) : null),
        // Religião (22/10/2026): PJ sem deus não recebe milagre (alvoPermitidoParaMagia).
        deus: pj.deus || null,
        inst_id: p.inst_id,   // garantido por partsComInstId acima
        // TABULEIRO: posição herdada do participante (quem já estava colocado
        // não volta pra bancada ao remontar), movimento cheio da rodada, e
        // foto/raça pro token. Ver 12-batalha/tabuleiro.jsx.
        pos: (p.pos && posValida(p.pos)) ? { x: p.pos.x, y: p.pos.y } : null,
        mov_rest: movimentoBase(Math.max(0, (d.velocidade || 0) - ventoVbLargada)),
        mov_passo: movimentoBase(Math.max(0, (d.velocidade || 0) - ventoVbLargada)),
        foto_url: pj.foto_url || null,
        raca: pj.raca || null,
        subraca: subracaPj,                                            // forma atual
        subraca_base: GAME_DATA.subracas[pj.subraca] ? pj.subraca : null, // a do Mestre
        formas,
        // pa_rest ganha o bônus de velocidade JÁ NA RODADA 1 (paDaRodada):
        // antes ele só entrava na virada, e o veloz agia uma vez a menos na
        // primeira rodada que em todas as outras.
        // BONUS DE INICIATIVA da montagem (12/09/2026): o Mestre ajusta quem
        // age primeiro antes de a luta comecar — emboscada, prontidao, quem
        // viu o outro antes. Soma na velocidade, entao mexe tambem no passo
        // do tabuleiro e na acao extra acima de 30, que e coerente: quem
        // reagiu mais rapido esta mais rapido.
        vb: (d.velocidade || 0) + bonusIni, pa_max: pa, pa_rest: paDaRodada(pa, (d.velocidade || 0) + bonusIni - ventoVbLargada, !!(d.carga && d.carga.semAcaoExtra)),
        // A carga da ficha na largada (07/11/2026): a faixa tira a ação extra
        // e entra nos testes de Agilidade (condicoes.pesado).
        carga_pct: d.carga ? d.carga.pct : 0,
        sem_acao_extra: !!(d.carga && d.carga.semAcaoExtra),
        vento_vb: ventoVbLargada,   // vento da mesa na largada — ver useVentoDaBatalha
        pa_tecnica_max: paTec, pa_tecnica_rest: paTec,
        eh: ehCur, eh_max: ehMax,
        ar: arCur, ar_max: arMax,
        res: resCur, res_max: resMax, armadura_pecas: pecasArm,
        // O bônus do conjunto completo, para sair do limiar e da defesa se uma
        // peça dele quebrar na luta (desgastarAtor, 30/10/2026).
        conjunto_bonus: (typeof bonusDeConjunto === 'function')
          ? bonusDeConjunto(pj.inventario?.itens, catalogoBySlug) : null,
        ef: efCur, ef_max: efMax,
        karma: kCur, karma_max: kMax,
        condicoes,
        // A foto da entrada (auditoria item 25): o encerramento devolve só o que a LUTA mudou.
        condicoes_entrada: { ...condicoes },
        defesa_sigla: defParsed ? defParsed[1] : 'L',
        defesa_valor: defParsed ? parseInt(defParsed[2], 10) : 0,
        rf: d.resistenciaFisica || 0,
        rm: d.resistenciaMagica || 0,
        status,
        /* O QUE ESTAVA NA FICHA ENTRA NO COMBATE (17/09/2026). Era sempre []:
           quem saísse envenenado de uma luta chegava curado na seguinte. Os
           vencidos ficam de fora — statusVigentes compara com a data da mesa,
           o mesmo vencimento preguiçoso das magias de calendário. */
        status_temp: (typeof statusVigentes === 'function'
          ? statusVigentes(pj.estado_atual && pj.estado_atual.status, dataJogo)
          : []).map((st) => (st && st.vence_em !== undefined
            /* Status de CALENDÁRIO (14/11/2026, auditoria item 6): o prazo é a
               data (`vence_em`), não rodadas. Entra valendo a luta inteira
               (rodadas_rest null — a virada não desconta) e volta à ficha
               intacto (statusAoEncerrarBatalha, 01-core/status-efeito.jsx).
               Antes entrava com o rodadas_rest 1 da ficha e caía na 1ª virada. */
            ? { ...st, rodadas_rest: null }
            : { ...st })),
        tecnicas_usadas: [],   // Task 8: keys de técnicas Único já gastas nesta batalha
        tecnica_livre_usada: false,   // REGRA NOVA: ativação livre (0 PA) já usada nesta rodada
        pa_ataque_extra: 0,   // Fase 2: contador de ataques extras (Golpe Duplo etc.) da rodada
        resistencia_dor: temResistenciaADor(pj.tecnicas),   // 30/11/2026, ver podeResistirADor
      };
      /* QUEM ENTRA CAÍDO CONTA O ZZ (14/11/2026, auditoria item 22). O PJ com a
         EF em zero ou menos (mas vivo) entrava desmaiado SEM o `desmaio_ef` de
         4 rodadas — e é o fim dele que o acorda (processarViradaDeRodada).
         Ficava caído a luta inteira. Agora entra contando, como quem cai no
         meio da luta; se a ficha já trouxe o zz de uma luta anterior, vale o
         que restava dele (comDesmaioEf não repõe). */
      const snapEntrada0 = (snapPj.status === 'desmaiado' && efCur < 0 && efCur > EF_MORTE)
        ? comDesmaioEf(snapPj) : snapPj;
      // A armadura da ENTRADA (auditoria item 28): é a ela que o Restaurar do treino volta.
      const snapEntrada = { ...snapEntrada0, armadura_entrada: {
        ar_max: snapPj.ar_max, defesa_valor: snapPj.defesa_valor,
        conjunto_bonus: snapPj.conjunto_bonus || null,
        armadura_pecas: Array.isArray(snapPj.armadura_pecas) ? snapPj.armadura_pecas : null,
      } };
      // Magia de calendário evocada ANTES da luta entra valendo (degrau 3).
      const semeado = semearMagiasAtivas(snapEntrada, pj, magiasByKey, dataJogo);
      /* Velocidade que veio de magia ativa vale JÁ na rodada 1 (13/09/2026):
         pa_rest e mov_rest acima foram calculados sobre o vb cru, e só a
         virada somava o mod_vb — uma Velocidade lançada antes da luta não dava
         a ação extra nem o passo maior na primeira rodada. */
      if (semeado === snapEntrada || somaEfeitosStatus(semeado, 'mod_vb') === 0) return semeado;
      return { ...semeado, pa_rest: paDaRodada(pa, vbEfetivo(semeado), semeado.sem_acao_extra), mov_rest: movimentoBase(vbParaMovimento(semeado)), mov_passo: movimentoBase(vbParaMovimento(semeado)) };
    }
    const c = criById[p.ref_id];
    if (!c) return { ...p, vb: 0, pa_max: 1, pa_rest: 1, eh: 0, eh_max: 0, ar: 0, ar_max: 0, ef: 0, ef_max: 0, karma: 0, karma_max: 0, defesa_sigla: 'L', defesa_valor: 0, rf: 0, rm: 0, status: 'ativo', ausente: true };
    // RF/RM DERIVADOS, não lidos da linha: a tabela `criaturas` não tem colunas
    // de resistência (`resistencia_fisica`/`resistencia_magica` nem existem — o
    // SELECT falha com 42703), então o `|| 0` de antes deixava TODA criatura com
    // RF 0 e RM 0 no card do lutador. Mesma resistenciasBase do PJ
    // (01-core/game-data.jsx) sobre estagio/fisico/aura, preenchidos nas 207.
    const resist = resistenciasBase(c.estagio, c.fisico, c.aura);
    // Minion de bando: 1/4 de EF, EH e AR (poolDeMinion). O resto é da criatura.
    const minion = papelNoBando(p) === 'minion';
    const ehCri = minion ? poolDeMinion(c.energia_heroica) : (c.energia_heroica || 0);
    const arCri = minion ? poolDeMinion(c.absorcao) : (c.absorcao || 0);
    const efCri = minion ? poolDeMinion(c.energia_fisica) : (c.energia_fisica || 0);
    /* A regra do personagem, sem exceção (29/11/2026, usuário: "Não altere a
       regra, eu vou mudar a Aura das criaturas que estão com -1"): Aura abaixo
       de 1 não tem karma — o dado se corrige no bestiário. */
    const kaCheio = typeof karmaPelaRegra === 'function' ? karmaPelaRegra(resist.rm, c.aura) : 0;
    const kaCri = minion ? poolDeMinion(kaCheio) : kaCheio;
    return {
      tipo: 'criatura', ref_id: p.ref_id, nome: p.nome,
      // A espécie do bestiário (14/11/2026): o nome é próprio ("Mudush"), a
      // espécie é a do catálogo ("Orc") — o card mostra os dois.
      especie: c.nome || null,
      // O elemento da criatura (26/09/2026; pode ser "Fogo, Luz") — ver danoFinal.
      elemento: c.elemento || null,
      inst_id: p.inst_id,   // garantido por partsComInstId acima
      ...(p.bando ? { bando: p.bando } : {}),
      // TABULEIRO (ver bloco equivalente do PJ acima). Criatura não tem foto;
      // o token cai na inicial do nome. `raca` vem do tipo da criatura.
      pos: (p.pos && posValida(p.pos)) ? { x: p.pos.x, y: p.pos.y } : null,
      mov_rest: movimentoBase(c.velocidade || 0),
      mov_passo: movimentoBase(c.velocidade || 0),
      // A pintura do bestiário (29/11/2026): o token mostra a criatura, não a inicial.
      foto_url: (typeof window.arteDaCriatura === 'function' && window.arteDaCriatura(c)) || null,
      raca: c.tipo || null,
      // Subtipo (22/10/2026): Vampiro e Lobisomem não recebem milagre.
      subtipo: c.subtipo || null,
      /* estagio entrou na Fase 2 das magias (12/09/2026): Esconjuração diz
         "Afeta criaturas de até estágio N", então a regra precisa do número.
         Já era lido aqui para derivar as resistências — só não era guardado.

         Snapshot antigo não tem o campo; alvoPermitidoParaMagia trata ausência
         como "não dá pra conferir" e deixa passar, marcando parcial no log,
         em vez de bloquear um alvo que talvez fosse válido. */
      estagio: c.estagio != null ? c.estagio : null,
      // Característica da criatura (ver ehMontaria). Coluna ausente → sem campo.
      ...(typeof c.montaria === 'boolean' ? { eh_montaria: c.montaria } : {}),
      // Base 1, mesma regra do PJ: acima de velocidade 30 ganha mais uma ação
      // (confirmado pelo usuário em 12/09/2026). O bônus entra no pa_rest.
      // Mesmo bonus de iniciativa do PJ — ver o comentario la em cima.
      // O perfil do automático (18/11/2026): o da montagem, ou o do bestiário.
      perfil_auto: perfilAutoDe(p.perfil_auto || c.perfil_auto),
      vb: (c.velocidade || 0) + bonusIni, pa_max: 1, pa_rest: paDaRodada(1, (c.velocidade || 0) + bonusIni),
      // Criatura nunca tem o ponto de tecnica: e sempre 1 ponto livre.
      pa_tecnica_max: 0, pa_tecnica_rest: 0,
      eh: ehCri, eh_max: ehCri,
      ar: arCri, ar_max: arCri,
      // A tabela `criaturas` não tem coluna de resistência — derivada pela
      // mesma razão que o catálogo de armaduras usa (ver resistenciaDeCriatura).
      res: resistenciaDeCriatura(c), res_max: resistenciaDeCriatura(c),
      ef: efCri, ef_max: efCri,
      /* KARMA, MESMA REGRA DO PERSONAGEM (14/11/2026, usuário: "Adicione karma
         às criaturas, mesma regra dos personagens"): (RM + 1) × (Aura + 1), sem
         poço com Aura < 1 — e a magia dela passa a custar o nível, como a do
         PJ (magiasDaCriaturaCrua). O minion fica com 1/4, como as outras
         reservas dele (decisão do mesmo dia). */
      karma: kaCri, karma_max: kaCri,
      // Sigla de defesa: `criaturas.armadura` (L/M/P) — é o campo que o
      // formulário de criatura grava ("Tipo de Armadura", 13-diario) e que a
      // ficha da criatura exibe fundido com a defesa ("M4"). NÃO usar
      // `tipo_armadura`: essa coluna existe na tabela mas está NULL em todas
      // as 207 criaturas (é o nome do campo equivalente em `itens`) — lê-la
      // fazia TODA criatura defender como Leve, e o atacante caía na coluna L
      // em vez da M/P do alvo (89 das 207 criaturas são M ou P).
      defesa_sigla: siglaArmadura(c.armadura),
      defesa_valor: c.defesa || 0,
      rf: resist.rf,
      rm: resist.rm,
      status: 'ativo',
      status_temp: [],
      tecnicas_usadas: [],   // Task 8: keys de técnicas Único já gastas nesta batalha
      tecnica_livre_usada: false,   // REGRA NOVA: ativação livre (0 PA) já usada nesta rodada
      pa_ataque_extra: 0,   // Fase 2: contador de ataques extras (Golpe Duplo etc.) da rodada
      resistencia_dor: temResistenciaADor(c.tecnicas_especiais),   // 30/11/2026
      // Animal de PJ (14/09/2026): o dono age por ele; a instância volta ao
      // inventário no encerramento. `montar_em_pj` é consumido na largada.
      ...(p.dono_pj != null ? { dono_pj: p.dono_pj, item_instance_id: p.item_instance_id } : {}),
      ...(p.montar_em_pj != null ? { montar_em_pj: p.montar_em_pj } : {}),
    };
  }));
}

/* ── Aplica o efeito de um item consumível no SNAPSHOT de um participante
   de batalha — adaptação de aplicarEfeitosItem (01-core/inventario-helpers.jsx),
   que mira pj.estado_atual (fora de combate). Aqui o alvo é o shape do
   snapshot: eh/eh_max, ef/ef_max, karma/karma_max (clamp no _max real do
   snapshot, que pode já estar reduzido por sequela — não no max "cheio" da
   ficha), ar sem teto pro label 'Absorção' (buff temporário, mesma regra
   do original), e condicoes na escala -COND_LIMITE..+COND_LIMITE.

   O PARSE dos deltas (efeitosDoItem) e o clamp da condição
   (aplicarDeltaCondicao) vêm de 01-core/inventario-helpers.jsx, os mesmos
   que aplicarEfeitosItem usa fora de combate: as duas funções continuam
   separadas só porque os shapes de destino diferem — a CONTA é uma só.
   Isso não é preciosismo: no encerramento, as condições do snapshot vão pra
   personagens.estado_atual (estadoAoEncerrar), então uma divergência de
   escala faria o combate gravar por cima da ficha em outra unidade.
   Acordo travado em 12-batalha/efeito-item-escala.test.js.

   Retorna um NOVO objeto de participante (não muta o original). */
/* O ITEM COM PRAZO NA LUTA (14/11/2026, auditoria item 20). Fogo Vivo,
   Karmaquoso, Cinetézio e os Elixires da Euforia caíam na porta comum: EH e
   karma travavam no teto (cheios, não subiam nada), e Velocidade nem era barra
   — o item sumia da mochila sem efeito. Aqui o bônus faz o que o item promete
   ("pode ir além do seu máximo", 06/10/2026): EF/EH/karma sobem o atual E o
   máximo; a absorção sobe só o atual (o que passa do ar_max é o elixir, ver
   aplicarDanoCascata); a velocidade soma no vb. As linhas viajam em
   `efeitos_temporarios_luta` e o encerramento as grava na ficha, vencendo a
   partir do fim da luta (estadoAoEncerrar). O resto do efeito (o Vício) segue
   o caminho comum. */
const _CAMPO_DO_BONUS = { ef: ['ef', 'ef_max'], eh: ['eh', 'eh_max'], ka: ['karma', 'karma_max'], ar: ['ar'], vb: ['vb'] };
function aplicarBonusComPrazoNoSnapshot(p, cat, quantidade) {
  const linhas = typeof efeitosTemporariosDoItem === 'function' ? efeitosTemporariosDoItem(cat, quantidade, null) : [];
  if (!linhas.length) return p;
  const out = { ...p };
  linhas.forEach((l) => {
    (_CAMPO_DO_BONUS[l.key] || []).forEach((campo) => {
      out[campo] = (Number(out[campo]) || 0) + (Number(l.valor) || 0);
    });
  });
  out.efeitos_temporarios_luta = [...(Array.isArray(p.efeitos_temporarios_luta) ? p.efeitos_temporarios_luta : []), ...linhas];
  return out;
}

function aplicarEfeitoItemSnapshot(participante, cat, quantidade) {
  const comPrazo = typeof ehEfeitoComPrazo === 'function' && ehEfeitoComPrazo(cat);
  const chavesTemp = (typeof EFEITO_TEMP_KEYS !== 'undefined' && EFEITO_TEMP_KEYS) || [];
  const efeitos = efeitosDoItem(cat, quantidade)
    // Com prazo, o bônus vai por aplicarBonusComPrazoNoSnapshot; aqui fica o resto.
    .filter((ef) => !comPrazo || !chavesTemp.includes(ef.scope === 'absorcao' ? 'ar' : ef.key));
  const base = comPrazo ? aplicarBonusComPrazoNoSnapshot(participante, cat, quantidade) : participante;
  if (efeitos.length === 0) return base;

  const novo = { ...base, condicoes: { ...(base.condicoes || {}) } };
  let curouPoco = false;

  for (const ef of efeitos) {
    const delta = ef.delta;
    if (ef.scope === 'condicoes') {
      // Frio/Calor mexem na Temperatura — a mesma porta da ficha.
      novo.condicoes = condicoesComDelta(novo.condicoes, ef.key, delta);
    } else if (ef.scope === 'vitalidade') {
      // eh/ef/ka (Karma) no snapshot — clamp no _max do snapshot (respeita
      // sequela já presente: se eh_max já está reduzido, não estoura ele).
      const campo = ef.key === 'ka' ? 'karma' : ef.key;       // EFEITO_CONDICAO_MAP usa 'ka' p/ Karma
      const max = Number(novo[campo + '_max']);
      const tetoOk = Number.isFinite(max) ? max : Infinity;
      // EF pode ficar negativa até o piso de morte (EF_MORTE); demais pools
      // seguem com piso 0.
      const piso = campo === 'ef' ? EF_MORTE : 0;
      const atual = Number(novo[campo]) || 0;
      novo[campo] = Math.max(piso, Math.min(tetoOk, atual + delta));
      // A poção que cura EF ou EH acorda o desmaiado (10/11/2026, ver acordarPelaCura).
      if ((campo === 'ef' || campo === 'eh') && novo[campo] > atual) curouPoco = true;
    } else if (ef.scope === 'absorcao') {
      // Sem clamp de máximo — pode passar o ar_max normal (buff temporário
      // de poção/elixir), só não deixa ir negativo. Mesma regra do original.
      const atual = Number(novo.ar) || 0;
      novo.ar = Math.max(0, atual + delta);
    }
  }
  return statusPorPools(curouPoco ? acordarPelaCura(novo) : novo);
}

/* ── Status derivado das POOLS (puro) ──────────────────────────────
   Recalcula morto/desmaiado/ativo a partir de EF e EH. Regra:
     • EF ≤ EF_MORTE mata;
     • EF abaixo de 0 derruba (18/11/2026, usuário: "O desmaiado é apenas
       quando a EF fica menos de 0" — a EH zerada não derruba mais);
     • desmaiado reanima quando a EF volta a 0 ou mais (e o zz acabou).
   Morto não ressuscita sozinho e quem desistiu não é tocado — as duas são
   decisão do Mestre, pelo seletor de estado.

   Vivia embutida no fim de aplicarEfeitoItemSnapshot. Virou função quando o
   Mestre passou a editar as pools clicando na barra (01/09/2026): as duas
   portas mexem nos mesmos números e precisam derivar o status igual, senão
   zerar a EH pela barra deixaria o lutador de pé enquanto zerá-la por um
   item o derrubaria. Cobertura: 12-batalha/edicao-pool.test.js. */
function statusPorPools(p) {
  const st = p.status || 'ativo';
  const efV = Number(p.ef) || 0;
  let out = p;
  // Recuperado de vez (EF e EH de volta): as regras de sempre voltam a valer.
  if (out.desmaio_cumprido && efV >= 0) {
    const { desmaio_cumprido, ...resto } = out;
    out = resto;
  }
  const causa = !out.desmaio_cumprido && efV < 0;
  let status = st;
  if (efV <= EF_MORTE && (st === 'ativo' || st === 'desmaiado')) status = 'morto';
  else if (st === 'ativo' && causa) status = 'desmaiado';
  // O zz de 4 rodadas segura no chão até acabar — nem a cura o acorda antes.
  else if (st === 'desmaiado' && !causa && !temDesmaioEf(out)) status = 'ativo';
  if (status === st) return out;
  out = { ...out, status };
  // A EF editada à mão abaixo de 0 também conta o zz (PJ).
  if (status === 'desmaiado' && efV < 0) out = comDesmaioEf(out);
  return out;
}

/* ── O ZZ DE 4 RODADAS (09/11/2026) ─────────────────────────────────
   Usuário: "O personagem que fica com energia física negativa, fica com
   'zz' por 4 rodadas." Perguntado o que acontece quando elas acabam e a EF
   segue negativa: "Acorda".

   Quando um golpe (ou veneno, ou a barra editada) leva a EF do PERSONAGEM
   abaixo de 0 (18/11/2026; antes, zero ou menos), ele ganha o status `desmaio_ef` de 4 rodadas — o anel no
   card conta. Enquanto dura, fica desmaiado mesmo curado. Quando acaba, a
   virada o acorda e marca `desmaio_cumprido`: daí em diante nem a EF
   negativa nem a EH zerada (o golpe que leva a EF abaixo de zero quase
   sempre zerou a EH antes, e sem isto ninguém acordaria nunca) o derrubam
   de novo. Só um NOVO dano na EF o derruba — e conta mais 4 rodadas. A
   marca sai quando a EF volta a 0 ou mais.

   Criatura e companheiro animal seguem a regra de antes: o pedido é do
   personagem. */
const DESMAIO_EF_RODADAS = 4;
function temDesmaioEf(p) {
  return !!(p && Array.isArray(p.status_temp)
    && p.status_temp.some((s) => s && s.efeito && s.efeito.tipo === 'desmaio_ef'));
}
function comDesmaioEf(p) {
  if (!p || p.tipo !== 'pj' || temDesmaioEf(p)) return p;
  const { desmaio_cumprido, ...resto } = p;
  const sufixo = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  return {
    ...resto,
    status_temp: [...(Array.isArray(p.status_temp) ? p.status_temp : []), {
      id: 'desmaio_ef:' + sufixo, nome: 'Desmaiado', icone: '💤',
      rodadas_rest: DESMAIO_EF_RODADAS, rodadas_total: DESMAIO_EF_RODADAS,
      efeito: { tipo: 'desmaio_ef' },
    }],
  };
}
/* Depois de um dano: a EF CAIU e ficou abaixo de 0 → desmaia e conta o
   zz (se já não estiver contando). Morto e quem desistiu ficam como estão. */
function desmaioPorDanoNaEf(depois, efAntes) {
  if (!depois || depois.tipo !== 'pj') return depois;
  if (depois.status === 'morto' || depois.status === 'desistiu') return depois;
  const ef = Number(depois.ef) || 0;
  if (!(ef < 0 && ef < (Number(efAntes) || 0))) return depois;
  const out = temDesmaioEf(depois) ? depois : comDesmaioEf(depois);
  return { ...out, status: 'desmaiado' };
}

/* ── Valor de uma pool depois de editada à mão (puro) ──────────────
   O clamp NÃO é uniforme entre as quatro:
     EF     piso EF_MORTE — ela fica negativa de propósito (caído-vivo entre
            0 e −14, morto em −15);
     AR     SEM teto — buff de poção/elixir passa do ar_max por desenho,
            mesma regra que montarSnapshots aplica na entrada do combate;
     EH/KA  faixa 0..max.
   Cobertura: 12-batalha/edicao-pool.test.js. */
function valorPoolEditado(p, pool, bruto) {
  const n = parseInt(bruto, 10);
  const v = Number.isFinite(n) ? n : 0;
  const max = Number(p[pool + '_max']) || 0;
  if (pool === 'ef') return Math.max(EF_MORTE, Math.min(max, v));
  if (pool === 'ar') return Math.max(0, v);
  // Ações e Velocidade (editáveis pelo Mestre desde 30/11/2026): sem teto.
  if (pool === 'pa_rest' || pool === 'vb') return Math.max(0, v);
  return Math.max(0, Math.min(max, v));
}

/* ── Baixa `qtd` unidades de um slug no array de itens do inventário ─────
   Distribui a baixa entre TODAS as instâncias empilhadas daquele slug, na
   ordem em que aparecem no array. Corrige o consumo em combate quando o
   AcaoPanel agrupa pilhas múltiplas do mesmo slug num card só: o código
   antigo descontava a quantidade INTEIRA da primeira instância
   (`quantidade - qtd`) e filtrava <= 0 — com pilhas 2+3 e uso de 4, a
   pilha de 2 ia a -2 e sumia (baixa real de 2) enquanto a de 3 ficava
   intacta: efeito aplicado como 4, inventário baixado em 2. Instância que
   chega a 0 sai do array. Não muta o array original.                      */
function consumirDoInventario(itens, slug, qtd) {
  let restante = Math.max(0, Number(qtd) || 0);
  const out = [];
  for (const it of (itens || [])) {
    // À venda (02/10/2026): a baixa nunca sai da pilha travada na loja.
    if (!it || it.slug !== slug || restante <= 0 || estaAVenda(it)) { out.push(it); continue; }
    const q = Number(it.quantidade) || 0;
    const baixa = Math.min(q, restante);
    restante -= baixa;
    if (q - baixa > 0) out.push({ ...it, quantidade: q - baixa });
  }
  return out;
}

/* ── Baixa de item no inventário do PJ, relendo antes de escrever ──
   Mestre e Jogador consomem itens em combate, cada um pela SUA tela, e os
   dois escrevem a linha inteira de personagens.inventario. O Mestre carrega
   `catalogos.pjById` uma única vez (quando a batalha vira 'ativa') e usava
   esse cache como base da baixa — então uma poção que o jogador tinha gastado
   minutos antes VOLTAVA pra mochila na primeira vez que o Mestre consumisse
   qualquer coisa.

   Relê a linha imediatamente antes de escrever, pra baixa partir sempre do
   estado corrente. Devolve { ok, inventario } ou { ok:false, error }.

   Grava com a trava de versão (alterarInventario, 02/10/2026): escrita
   simultânea é reaplicada, não perdida.
   Cobertura: 12-batalha/consumo-item.test.js. */
/* ── MODO TREINAMENTO (07/11/2026) ─────────────────────────────────
   "Esse modo não vai salvar os efeitos do combate na ficha." (usuário)
   A batalha de treino (batalhas.treinamento) viaja em `catalogos.treinamento`.
   Toda escrita no inventário DURANTE a luta passa por aqui: no treino, a
   mudança vale só no cache da batalha (a lista do item, a flecha, o veneno)
   e nada vai ao banco. O encerramento pula a ficha inteira (ver
   finalizarEncerramento) e o RPC encerrar_batalha só apaga a linha. */
function ehTreino(catalogos) {
  return !!(catalogos && catalogos.treinamento);
}
async function alterarInventarioDaBatalha(pjId, fn, catalogos) {
  if (ehTreino(catalogos)) {
    const cache = catalogos.pjById && catalogos.pjById[pjId];
    const inv = (cache && cache.inventario) || { itens: [] };
    return { ok: true, inventario: fn(inv), treino: true };
  }
  return alterarInventario(pjId, fn);
}

/* O ITEM AINDA ESTÁ NA MOCHILA? (14/11/2026, auditoria item 27). A lista da
   aba Item sai de `catalogos.pjById`, lido uma vez na largada: o Mestre usava
   a poção que o jogador já tinha bebido — o efeito saía e a baixa, sem achar
   o item, dizia ok. E desde o item 9 a baixa vem DEPOIS de gravar, então a
   conferência tem de vir antes de aplicar. Relê do banco (no treino, o cache
   é a verdade), conta as unidades livres (à venda não conta) e refresca o
   cache para a lista do painel. Falha de leitura não trava a mesa: devolve
   true e a baixa de depois avisa. */
async function itemAindaNaMochila(pjId, slug, qtd, catalogos) {
  const conta = (inv) => ((inv && inv.itens) || [])
    .filter((it) => it && it.slug === slug && !estaAVenda(it))
    .reduce((s, it) => s + (Number(it.quantidade) || 0), 0);
  if (ehTreino(catalogos)) {
    const cache = catalogos.pjById && catalogos.pjById[pjId];
    return conta(cache && cache.inventario) >= qtd;
  }
  try {
    const { data, error } = await supabaseClient.from('personagens').select('inventario').eq('id', pjId).maybeSingle();
    if (error || !data) return true;
    const cache = catalogos && catalogos.pjById && catalogos.pjById[pjId];
    if (cache) catalogos.pjById[pjId] = { ...cache, inventario: data.inventario };
    return conta(data.inventario) >= qtd;
  } catch (_) { return true; }
}

async function consumirItemDoPJ(pjId, slug, qtd, catalogos) {
  const r = await alterarInventarioDaBatalha(pjId, (inv) => ({ ...inv, itens: consumirDoInventario(inv.itens || [], slug, qtd) }), catalogos);
  return r.ok ? { ok: true, inventario: r.inventario } : { ok: false, error: r.error };
}

/* ── O pergaminho some depois de lido ──────────────────────────────
   Magia vinda de item (magiasDeItensDoAtor) não custa karma, e a contrapartida
   é esta: se o item for CONSUMÍVEL — os 6 pergaminhos do catálogo —, ele sai
   da mochila. Anel e cajado não: ficam, e é por isso que valem mais.

   Some mesmo quando a magia falha no teste ou perde o alvo. Pergaminho lido é
   pergaminho gasto — a mesma lógica do karma, que também não volta.

   Reusa consumirItemDoPJ, o mesmo caminho do consumo pela aba Item: uma só
   função escrevendo em personagens.inventario. */
function consumirItemDaMagia(ator, magia, catalogos) {
  const item = magia && magia.item;
  if (!item || !item.consumivel || !ator || ator.tipo !== 'pj') return;
  consumirItemDoPJ(ator.ref_id, item.slug, 1, catalogos).then((r) => {
    if (!r.ok) { console.error('[batalha] consumo de pergaminho falhou:', r.error); return; }
    const cache = catalogos && catalogos.pjById && catalogos.pjById[ator.ref_id];
    if (cache) catalogos.pjById[ator.ref_id] = { ...cache, inventario: r.inventario };
  });
}

/* ══ A RESISTÊNCIA DO ALVO (18/11/2026) ════════════════════════════════════
   Usuário: "Os testes de resistência física e resistência mágica estão
   funcionando? Para não contrair veneno, o alvo pode usar resistência
   física, e alguns efeitos de magia podem ser resistidos com resistência à
   magia." Não estavam: o veneno da arma entrava sem teste (e como um golpe
   único, ignorando o "por rodada, durante N rodadas" do item), e o efeito
   secundário da magia de dano (queimadura, afogamento, atordoamento, fuga)
   entrava sempre.

   Agora o efeito fica PENDENTE no alvo (`resistencias_pendentes`), e quem
   controla o alvo rola — "O alvo rola 2 dados de 10 faces, de uma só vez na
   tela" (usuário): o jogador pelo personagem e pelo animal dele, o Mestre
   pelas criaturas. A soma enfrenta o número da Tabela de Resistência
   (resolverResistencia: força de ataque × RF/RM efetiva do alvo); acima,
   resistiu; abaixo, o efeito entra; igual, rola de novo — a mesma regra do
   teste de resistência de sempre.

     veneno    força de ataque do item (itens.forca_ataque); RF
     magia     força de ataque = nível da magia; RM (ou RF, se o texto pedir) */
const RESIST_DADOS = 2;
const RESIST_FACES = 10;
function resistenciasPendentes(p) {
  return Array.isArray(p && p.resistencias_pendentes) ? p.resistencias_pendentes : [];
}
function forcaDeDefesaDe(alvo, tipo) {
  const v = tipo === 'rm' ? rmEfetivo(alvo) : rfEfetivo(alvo);
  return Math.max(1, Math.min(20, Math.round(Number(v) || 0)));
}
function criarResistenciaPendente(alvo, { tipo, forca, nome, autor, rodada, efeito, aliado = false }) {
  const fa = Math.max(1, Math.min(20, Math.round(Number(forca) || 1)));
  const fd = forcaDeDefesaDe(alvo, tipo);
  const resolver = typeof resolverResistencia === 'function' ? resolverResistencia : null;
  return {
    id: 'res:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    tipo: tipo === 'rm' ? 'rm' : 'rf',
    forca_ataque: fa, forca_defesa: fd,
    alvo_resist: resolver ? resolver(fa, fd) : 11,
    nome: nome || '',
    autor_nome: (autor && autor.nome) || null,
    autor_inst_id: (autor && autor.inst_id) || null,
    rodada: rodada != null ? rodada : null,
    // Veio de alguém do mesmo lado (um reforço): o automático aceita sem rolar.
    ...(aliado ? { aliado: true } : {}),
    efeito: efeito || null,
  };
}
function comResistenciaPendente(p, pend) {
  if (!p || !pend) return p;
  return { ...p, resistencias_pendentes: [...resistenciasPendentes(p), pend] };
}
function desfechoDaResistencia(soma, alvoResist) {
  const s = Number(soma), a = Number(alvoResist);
  if (s === a) return 'empate';
  return s > a ? 'resistiu' : 'falhou';
}
/* O efeito que o alvo não resistiu. O veneno com "por rodada" vira o status
   Envenenado (o mesmo do Mestre); sem, é o dano direto na EF de antes. */
function aplicarEfeitoNaoResistido(p, pend, catalogos) {
  const e = (pend && pend.efeito) || {};
  if (e.kind === 'veneno') {
    const ef = Math.max(0, Number(e.ef) || 0);
    if (!ef) return p;
    if (Number(e.rodadas) > 0) {
      const st = statusAplicadoPeloMestre('veneno', ef, e.rodadas, {});
      if (e.nome) st.nome = 'Envenenado (' + e.nome + ')';
      return { ...p, status_temp: [...(Array.isArray(p.status_temp) ? p.status_temp : []), st] };
    }
    return aplicarDanoDiretoEF(ef, p);
  }
  if (e.kind === 'apoio') {
    // A magia de apoio (Sono, Medo…): o mesmo efeito que aplicarEfeitoApoio dava na hora.
    const cat = catalogos && catalogos.magiasByKey ? catalogos.magiasByKey[e.magia && e.magia.key] : null;
    if (!cat || p.status === 'morto') return p;
    return aplicarEfeitoApoio(p, { ...e.magia, catalogo: cat }, e.fonte_inst_id || null);
  }
  if (e.kind === 'magia') {
    const cat = catalogos && catalogos.magiasByKey ? catalogos.magiasByKey[e.magia_key] : null;
    if (!cat || p.status === 'morto') return p;
    return aplicarEfeitoMagia(p, { ...cat, key: e.magia_key, nome: cat.nome }, e.nivel, { fonteInstId: e.fonte_inst_id || null });
  }
  return p;
}
/* A rolagem do alvo: devolve { participante, desfecho, pend }. No empate a
   pendência fica (rola de novo). */
function resolverResistenciaPendente(p, id, soma, catalogos) {
  const lista = resistenciasPendentes(p);
  const pend = lista.find((x) => x && x.id === id) || null;
  if (!pend) return { participante: p, desfecho: null, pend: null };
  const desfecho = desfechoDaResistencia(soma, pend.alvo_resist);
  if (desfecho === 'empate') return { participante: p, desfecho, pend };
  const resto = lista.filter((x) => x && x.id !== id);
  const { resistencias_pendentes, ...semLista } = p;
  const sem = resto.length ? { ...semLista, resistencias_pendentes: resto } : semLista;
  const out = desfecho === 'falhou' ? aplicarEfeitoNaoResistido(sem, pend, catalogos) : sem;
  return { participante: out, desfecho, pend };
}
function entradaLogResistencia(p, pend, soma, desfecho, rodada) {
  return {
    rodada, ts: Date.now(),
    autor_tipo: p.tipo, autor_ref_id: p.ref_id, autor_nome: p.nome, autor_inst_id: p.inst_id || null,
    acao: 'teste', tipo_teste: 'resistencia', resistencia_de: pend.nome || null,
    resistencia_tipo: pend.tipo, forca_ataque: pend.forca_ataque, forca_defesa: pend.forca_defesa,
    alvo_resist: pend.alvo_resist, d20: soma, dados: RESIST_DADOS + 'd' + RESIST_FACES, resultado: desfecho,
  };
}
// Quem rola a resistência deste combatente: 'mestre' (criatura sem dono) ou o id do PJ.
/* NÃO RESISTIR (18/11/2026, usuário: "Se ele quiser, se não quiser rolar, o
   efeito é aplicado automaticamente"): o efeito entra sem rolagem. */
function aceitarResistenciaPendente(p, id, catalogos) {
  const lista = resistenciasPendentes(p);
  const pend = lista.find((x) => x && x.id === id) || null;
  if (!pend) return { participante: p, pend: null };
  const resto = lista.filter((x) => x && x.id !== id);
  const { resistencias_pendentes, ...semLista } = p;
  const sem = resto.length ? { ...semLista, resistencias_pendentes: resto } : semLista;
  return { participante: aplicarEfeitoNaoResistido(sem, pend, catalogos), pend };
}
// A pendência de uma magia de apoio: o efeito vai inteiro, guardado para depois.
function pendenciaDoApoio(alvo, magia, autor) {
  const cat = (magia && magia.catalogo) || magia || {};
  return criarResistenciaPendente(alvo, {
    tipo: magia.resistencia, forca: magia.nivel, nome: magia.nome || cat.nome, autor,
    aliado: !!autor && ladoNaBatalha(autor) === ladoNaBatalha(alvo),
    efeito: { kind: 'apoio', fonte_inst_id: (autor && autor.inst_id) || null,
      magia: { key: magia.key, nome: magia.nome || cat.nome, nivel: magia.nivel, mod_vb: magia.mod_vb,
        rodadas: magia.rodadas, concentracao: !!magia.concentracao } },
  });
}
function quemRolaResistencia(p) {
  if (!p) return null;
  if (p.tipo === 'pj') return String(p.ref_id);
  if (p.dono_pj != null) return String(p.dono_pj);
  return 'mestre';
}

/* ── Veneno do golpe de ARMA (28/09/2026) ──────────────────────────
   "Afeta a EF, apenas se o golpe acertar a EF. Ou seja, tem que passar pela
   EH e pela Armadura." (usuário) De onde vem o veneno: da flecha disparada
   (arma.flecha.venenoEf) ou da arma untada (arma.veneno.ef, ver
   envenenarNoInventario em 01-core). Zero = golpe sem veneno. */
/* 18/11/2026: devolve o veneno inteiro — { ef, rodadas, forca, nome } — ou
   null. "Por rodada, durante N rodadas" sai do texto do item (antes só o
   número da EF entrava, num golpe único), e a força de ataque, da coluna
   itens.forca_ataque (VENENO_FORCA_PADRAO sem ela). */
const VENENO_FORCA_PADRAO = 5;
function venenoDoGolpe(tipo, arma, catalogos) {
  if (tipo !== 'arma' || !arma) return null;
  let ef = 0, slug = null, nome = null;
  if (arma.flecha) { ef = Number(arma.flecha.venenoEf) || 0; slug = arma.flecha.slug; nome = arma.flecha.venenoNome || null; }
  else if (arma.veneno) { ef = Number(arma.veneno.ef) || 0; slug = arma.veneno.slug; nome = arma.veneno.nome || null; }
  if (!(ef > 0)) return null;
  const cat = (catalogos && catalogos.catalogoBySlug && slug) ? catalogos.catalogoBySlug[slug] : null;
  const m = /por\s+rodada,?\s+durante\s+(\d+)\s+rodadas?/i.exec(String((cat && cat.efeito_negativo) || ''));
  return { ef, rodadas: m ? Number(m[1]) : 0, forca: Number(cat && cat.forca_ataque) || VENENO_FORCA_PADRAO,
    nome: nome || (cat && cat.nome) || null };
}

/* Pura: o golpe já foi aplicado (aplicarGolpeEmAlvo); se ele tirou EF do
   alvo, o veneno tira mais `venenoEf` de EF — direto, sem EH nem armadura,
   que o golpe já furou. Devolve { next, aplicado }. */
/* 18/11/2026: o veneno que chegou à EF não entra mais na hora — vira uma
   resistência pendente de RF no alvo (ver A RESISTÊNCIA DO ALVO). Devolve
   { next, aplicado: 0, pendente }. */
function aplicarVenenoSeChegouEf(next, alvoIdx, alvoAntes, veneno, ctx) {
  const depois = next[alvoIdx];
  if (!veneno || !(veneno.ef > 0) || !alvoAntes || !depois) return { next, aplicado: 0, pendente: false };
  const naEf = (Number(alvoAntes.ef) || 0) - (Number(depois.ef) || 0);
  if (!(naEf > 0) || depois.status === 'morto') return { next, aplicado: 0, pendente: false };
  const out = [...next];
  out[alvoIdx] = comResistenciaPendente(depois, criarResistenciaPendente(depois, {
    tipo: 'rf', forca: veneno.forca, nome: veneno.nome ? 'Veneno (' + veneno.nome + ')' : 'Veneno',
    autor: ctx && ctx.autor, rodada: ctx && ctx.rodada,
    efeito: { kind: 'veneno', ef: veneno.ef, rodadas: veneno.rodadas, nome: veneno.nome },
  }));
  return { next: out, aplicado: 0, pendente: true };
}

/* Efeito colateral do golpe de ARMA no inventário do PJ: o arco gasta a
   flecha disparada (acertando ou não — flecha atirada é flecha gasta); a arma
   untada gasta uma das 15 ações do veneno. Mesma escrita com trava de
   consumirItemDoPJ, e o cache da batalha acompanha. */
async function gastarMunicaoEVeneno(ator, arma, catalogos) {
  if (!ator || ator.tipo !== 'pj' || !arma) return;
  const atualizarCache = (inventario) => {
    const cache = catalogos && catalogos.pjById && catalogos.pjById[ator.ref_id];
    if (cache) catalogos.pjById[ator.ref_id] = { ...cache, inventario };
  };
  if (arma.flecha && arma.flecha.slug) {
    const r = await consumirItemDoPJ(ator.ref_id, arma.flecha.slug, 1, catalogos);
    if (!r.ok) { console.error('[batalha] gasto de flecha falhou:', r.error); return; }
    atualizarCache(r.inventario);
    return;
  }
  if (arma.veneno && arma.instanceId && typeof gastarAcaoDoVeneno === 'function') {
    const r = await alterarInventarioDaBatalha(ator.ref_id, (inv) => ({ ...inv, itens: gastarAcaoDoVeneno(inv.itens || [], arma.instanceId) }), catalogos);
    if (!r.ok) { console.error('[batalha] gasto do veneno falhou:', r.error); return; }
    atualizarCache(r.inventario);
  }
}

// A frase do veneno que vai junto do golpe na mesa.
function textoVenenoDoGolpe(arma, aplicado, isEn) {
  // A pendência de RF (18/11/2026): o veneno chegou, falta o alvo resistir.
  if (aplicado && typeof aplicado === 'object') {
    if (!aplicado.pendente) return '';
    return isEn ? ' The poison reached physical energy: a physical resistance test is pending.'
      : ' O veneno chegou à energia física: falta o teste de resistência física.';
  }
  if (!(aplicado > 0)) return '';
  const nome = (arma && arma.flecha && arma.flecha.venenoNome) || (arma && arma.veneno && arma.veneno.nome) || (isEn ? 'The poison' : 'O veneno');
  return isEn
    ? ` ${nome} poison dealt ${aplicado} damage to physical energy.`
    : ` O veneno (${nome}) causou ${aplicado} de dano na energia física.`;
}

/* ── usePortalTooltip + PortalTooltip — padrão único de tooltip do sistema ──
   Usa portal no .menestrel-ui para escapar de overflow:hidden.
   Mesma implementação de 13-diario/diario.jsx.                              */
function usePortalTooltip(delay) {
  const [tip, setTip] = React.useState(null);
  const timerRef = React.useRef(null);
  const abrirTip = React.useCallback((e, content) => {
    clearTimeout(timerRef.current);
    const rect = e.currentTarget.getBoundingClientRect();
    /* NO TRILHO, ABAIXO (11/11/2026, usuário: "O tooltip dos botões do trilho
       superior estão sendo mostrados para cima, e tampados pelo limite da
       página"). Em cima do trilho fica a borda do cartão e o cabeçalho da
       página; o balão abre embaixo do botão, como nos trilhos do inventário. */
    const abaixo = !!(e.currentTarget.closest && e.currentTarget.closest('.batalha-trilho, .cartoes-barra'));
    timerRef.current = setTimeout(() => setTip({ rect, content, abaixo }), delay || 0);
  }, [delay]);
  const fecharTip = React.useCallback(() => { clearTimeout(timerRef.current); setTip(null); }, []);
  const manterTip = React.useCallback(() => { clearTimeout(timerRef.current); }, []);
  return [tip, abrirTip, fecharTip, manterTip];
}
/* O BALÃO NÃO SAI DA TELA (08/11/2026). Com a batalha em tela cheia e o
   campo de borda a borda, a iniciativa e o painel do combatente flutuam
   colados nas beiradas da janela — e o balão, sempre centrado acima da
   âncora, saía pela esquerda, pela direita ou pelo topo e ficava cortado.
   ("Cuidado para que os tooltips não fiquem escondidos.")

   Depois de desenhado, o balão se mede: se passaria de uma borda lateral,
   desliza para dentro (a seta continua sobre a âncora, por --tip-seta-dx);
   se não cabe em cima, abre embaixo da âncora (data-tip-flip="below", o
   mesmo desenho que o resto do sistema usa). Margem de 8px da janela. */
const TIP_MARGEM = 8;
function PortalTooltip({ tip, onEnter, onLeave }) {
  const ref = React.useRef(null);
  const [ajuste, setAjuste] = React.useState(null);
  const rect = tip && tip.rect;
  React.useLayoutEffect(() => {
    setAjuste(null);
  }, [rect]);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !rect || ajuste) return;
    const b = el.getBoundingClientRect();
    const vw = window.innerWidth || document.documentElement.clientWidth;
    let dx = 0;
    if (b.left < TIP_MARGEM) dx = TIP_MARGEM - b.left;
    else if (b.right > vw - TIP_MARGEM) dx = (vw - TIP_MARGEM) - b.right;
    setAjuste({ dx, abaixo: !!tip.abaixo || b.top < TIP_MARGEM });
  });
  if (!tip) return null;
  const { content } = tip;
  const cx = rect.left + rect.width / 2 + (ajuste ? ajuste.dx : 0);
  const abaixo = !!(ajuste && ajuste.abaixo);
  // Embaixo: o CSS desce o balão --tip-gap-below (44px) a partir do top;
  // ancorado no fundo da âncora, sobram os 10px de folga do --tip-gap.
  const cy = abaixo ? rect.bottom + 10 - 44 : rect.top;
  const portalTarget = document.querySelector('.menestrel-ui') || document.body;
  return ReactDOM.createPortal(
    <div ref={ref} className="mn-tip" data-tip-flip={abaixo ? 'below' : undefined}
      style={{ left: cx, top: cy, zIndex: 9999, '--tip-seta-dx': (ajuste ? ajuste.dx : 0) + 'px',
        visibility: ajuste ? 'visible' : 'hidden',
        // Só texto: o mouse atravessa. Aberto para baixo, o balão cobre a
        // fileira de baixo (as células do painel) e, segurando o hover, a
        // prendia — a célula de baixo não abria o próprio balão.
        pointerEvents: 'none' }}
      onMouseEnter={onEnter} onMouseLeave={onLeave}>
      {content && typeof content === 'object' && !React.isValidElement(content) ? (
        <>
          <div className="mn-tip-title">{content.title}</div>
          {content.desc && <p className="mn-tip-desc">{content.desc}</p>}
        </>
      ) : <div className="mn-tip-title">{content}</div>}
    </div>,
    portalTarget
  );
}

/* ── EstadoDropPortal — renderiza o dropdown de estado via portal no body ──
   Evita ser cortado pelo overflow-y: auto do .batalha-mng-page-body.
   Posicionado via getBoundingClientRect do botão de referência.          */
function EstadoDropPortal({ anchorRef, onClose, children, aEsquerda = false }) {
  const [pos, setPos] = React.useState(null);

  React.useEffect(() => {
    if (!anchorRef || !anchorRef.current) return;
    const rect = anchorRef.current.getBoundingClientRect();
    // Aberto pelo nome (11/11/2026), a tira nasce alinhada ao começo dele.
    /* A TIRA DESCE (01/12/2026, usuário: "ao clicar sob a condição do
       personagem, eu não estou conseguindo ver o trilho todo. Faça o trilho
       descer, ao invés de ir para à direita"): uma coluna sob o nome, que nunca
       passa do pé da janela — o que não couber rola dentro dela. */
    const maxHeight = Math.max(120, window.innerHeight - rect.bottom - 18);
    setPos(aEsquerda ? { top: rect.bottom + 6, left: rect.left, maxHeight } : { top: rect.bottom + 6, right: window.innerWidth - rect.right, maxHeight });
    const onScroll = () => onClose();
    window.addEventListener('scroll', onScroll, true);
    return () => window.removeEventListener('scroll', onScroll, true);
  }, [anchorRef, onClose]);

  if (!pos) return null;
  return ReactDOM.createPortal(
    <div className="batalha-estado-drop-portal" style={pos}>
      {children}
    </div>,
    document.body
  );
}

/* ============================================================
   VISIBILIDADE DO TABULEIRO — 12/09/2026
   ============================================================
   "O Mestre poderá adicionar um efeito de visibilidade no tabuleiro da
   batalha: escuridão parcial, escuridão total, escuridão mágica."

   Os três níveis não são invenção: estão escritos na magia **Visão Animal**,
   que os define um a um —

     Escuridão Parcial   equivalente a uma noite sem lua
     Escuridão Total     equivalente a um ambiente fechado
     Escuridão Mágica    ausência total de luz

   — e a magia **Escuridão** é o que os cria em jogo ("criando escuridão
   parcial ou total [...] todos os que estiverem na área receberão as
   penalidades apropriadas").

   Quem vence cada nível também já estava escrito: Visão Animal enxerga na
   parcial (nível 1), na total (3) e na mágica (5). E a técnica **Luta às
   Cegas** dispensa enxergar — "permite lutar sem enxergar por 3 rodadas".

   O que NÃO estava escrito em lugar nenhum é o tamanho da penalidade. Esse
   número é balanceamento, e balanceamento é decisão do usuário: a escada
   abaixo é um PADRÃO declarado, não uma regra descoberta. Mudar é trocar
   estes três números.
   ============================================================ */
const VISIBILIDADE_NIVEL = { clara: 0, parcial: 1, total: 2, magica: 3 };

/* Penalidade na COLUNA DE ATAQUE de quem não enxerga. Coluna porque é a moeda
   que a tabela de resolução lê — mesma unidade de Mira, Postura e das magias
   de debuff, então não inventa mecanismo novo. */
const VISIBILIDADE_PENALIDADE = { clara: 0, parcial: -2, total: -4, magica: -6 };

/* Ícone de cada estado, num lugar só.

   Estava espalhado num ternário dentro do JSX e usava `ti-cloud-moon`, que NÃO
   EXISTE no conjunto Tabler — a escuridão parcial saía como quadrado vazio.
   Os quatro abaixo foram conferidos contra o tabler-icons.min.css que o
   index.html carrega. Ícone inventado não avisa que está errado: some, e é o
   tipo de erro que só aparece quando alguém abre a tela. */
const VISIBILIDADE_ICONE = {
  clara:   'ti-sun',          // dia
  parcial: 'ti-moon-stars',   // noite sem lua
  total:   'ti-moon-off',     // ambiente fechado
  magica:  'ti-eye-off',      // ausência total de luz
};
const VISIBILIDADE_ORDEM = ['clara', 'parcial', 'total', 'magica'];

function nivelVisibilidade(v) {
  return VISIBILIDADE_NIVEL[v] != null ? VISIBILIDADE_NIVEL[v] : 0;
}

/* O botão CICLA em vez de abrir menu: são quatro estados numa escada, e o
   ícone diz em qual você está. O Mestre acende a escuridão no meio da cena
   sem tirar a mão do teclado. */
function proximaVisibilidade(v) {
  const i = VISIBILIDADE_ORDEM.indexOf(v);
  return VISIBILIDADE_ORDEM[(i < 0 ? 0 : i + 1) % VISIBILIDADE_ORDEM.length];
}

/* Nome do estado mais o que ele custa. O tooltip é o único lugar onde a
   penalidade aparece antes de alguém rolar um dado. */
function textoVisibilidade(v, tb) {
  const nome = (tb && tb['visib_' + v]) || v;
  const pen = VISIBILIDADE_PENALIDADE[v];
  return pen ? `${nome} · ${pen} ${(tb && tb.colunaPenalidade) || 'de coluna'}` : nome;
}

/* Este combatente enxerga NESTE nível de escuridão?

   Duas portas, e as duas vêm de status que alguma magia ou técnica gravou:
     visao_escuridao  valor = até qual nível enxerga (1 parcial, 2 total,
                      3 mágica). Visão Animal escala com o nível da magia.
     luta_sem_ver     não enxerga, e não precisa — Luta às Cegas.

   Escuridão clara todo mundo vence, inclusive quem não tem nada. */
function enxergaNaEscuridao(p, visibilidade) {
  const nivel = nivelVisibilidade(visibilidade);
  if (nivel === 0) return true;
  const st = (p && Array.isArray(p.status_temp)) ? p.status_temp : [];
  return st.some((s) => {
    const ef = s && s.efeito;
    if (!ef) return false;
    if (ef.tipo === 'luta_sem_ver') return true;
    return ef.tipo === 'visao_escuridao' && (Number(ef.valor) || 0) >= nivel;
  });
}

/* O que a escuridão tira da coluna deste combatente. Zero quando ele enxerga
   — por magia, por técnica, ou porque está claro. */
function penalidadeDeVisibilidade(p, visibilidade) {
  if (enxergaNaEscuridao(p, visibilidade)) return 0;
  return VISIBILIDADE_PENALIDADE[visibilidade] || 0;
}

/* ============================================================
   MONTARIA — 12/09/2026
   ============================================================
   "As montarias já existem (inicialmente pode incluir todas as criaturas do
   tipo Cavalo), vamos criar a mecânica de montar." — decisão do usuário.

   Não há tabela nova nem coluna nova: a montaria é uma CRIATURA que já está na
   batalha, com posição, EH e velocidade próprias. Montar é amarrar dois
   participantes que já existem.

   O que amarrar muda:
     • o cavaleiro anda com a VELOCIDADE DA MONTARIA — é o ponto de montar;
     • os dois ocupam a mesma célula: mover o cavaleiro leva o cavalo junto,
       senão o tabuleiro mente;
     • a técnica Combate Montado passa a ter de onde tirar "50% da energia
       heroica da sua montaria".

   O que NÃO muda, de propósito: a montaria pode ser atacada e pode morrer.
   Desde 14/09/2026 ela NÃO tem mais vez própria enquanto montada — montado é
   combatente único (ver ANIMAIS DO PERSONAGEM E COMBATENTE ÚNICO, abaixo).
   ============================================================ */
/* Por enquanto, cavalos e pônei. A regra é por NOME porque `tipo` no banco diz
   Animal/Místico — Cavalo Lendário é Místico e é montaria do mesmo jeito.
   Quando outras montarias aparecerem (grifo, camelo), é aqui que a lista
   cresce, num lugar só. */
const RE_MONTARIA = /^(cavalo|p[ôo]nei)\b/i;

/* 14/09/2026: montaria virou CARACTERÍSTICA da criatura (criaturas.montaria,
   scripts/sql/criaturas-montaria-2026-09-14.sql), marcada pelo Mestre no editor.
   Vale, nesta ordem: `eh_montaria` do snapshot do participante, a coluna da
   linha do banco, e só então o nome — que fica para snapshots gravados antes
   da coluna existir. `montaria` no CAVALEIRO é objeto, não boolean: por isso o
   typeof. */
function ehMontaria(cri) {
  if (cri && typeof cri.eh_montaria === 'boolean') return cri.eh_montaria;
  if (cri && typeof cri.montaria === 'boolean') return cri.montaria;
  const nome = (cri && (cri.nome || cri.nome_criatura)) || '';
  return RE_MONTARIA.test(String(nome).trim());
}

/* Quem, nesta batalha, pode servir de montaria para este cavaleiro: criatura
   viva, que é montaria, e que ainda não tem ninguém em cima. */
function montariasDisponiveis(participantes, cavaleiro) {
  if (!Array.isArray(participantes)) return [];
  return participantes.filter((p) => {
    if (!p || p.tipo !== 'criatura' || !ehMontaria(p)) return false;
    if (p.status === 'morto' || p.ausente) return false;
    // Animal de um PJ só serve de montaria para o próprio dono (14/09/2026).
    if (p.dono_pj != null && (!cavaleiro || cavaleiro.tipo !== 'pj'
      || String(p.dono_pj) !== String(cavaleiro.ref_id))) return false;
    if (p.montado_por && (!cavaleiro || p.montado_por !== cavaleiro.inst_id)) return false;
    return true;
  });
}

/* Monta (puro). Devolve o MESMO array quando não há o que fazer — os
   chamadores usam isso para decidir se vale persistir.

   Um cavaleiro por montaria e uma montaria por cavaleiro: montar de novo
   desmonta a anterior, em vez de acumular duas. */
function montar(participantes, cavaleiroInstId, montariaInstId) {
  if (!Array.isArray(participantes) || !cavaleiroInstId || !montariaInstId) return participantes;
  const cav = participantes.find((p) => p && p.inst_id === cavaleiroInstId);
  const mon = participantes.find((p) => p && p.inst_id === montariaInstId);
  if (!cav || !mon || !ehMontaria(mon) || mon.status === 'morto') return participantes;
  if (mon.montado_por && mon.montado_por !== cavaleiroInstId) return participantes;

  const base = desmontar(participantes, cavaleiroInstId);
  // Relidos DEPOIS do desmontar: remontar o mesmo cavalo precisa da EH que
  // acabou de voltar para ele, não do 0 de quando estava emprestada.
  const cavB = base.find((p) => p && p.inst_id === cavaleiroInstId) || cav;
  const monB = base.find((p) => p && p.inst_id === montariaInstId) || mon;
  /* EH EMPRESTADA (15/09/2026): "Quando um jogador monta em um animal, a EH
     do animal é somada à sua." Decisão do usuário: a EH do animal PASSA para
     o cavaleiro — o animal fica com 0 (golpe direto nele cai na absorção/EF)
     e a recebe de volta ao desmontar, com o dano sofrido saindo primeiro da
     parte emprestada (desmontar). O eh_max do animal também vai a 0, senão
     statusPorPools o daria por desmaiado (EH 0 com máximo > 0) e ele
     derrubaria o próprio cavaleiro na hora. */
  const ehCav = Math.max(0, Number(cavB.eh) || 0);
  const ehEmprestada = Math.max(0, Number(monB.eh) || 0);
  const ehMaxEmprestada = Math.max(0, Number(monB.eh_max) || 0);
  return base.map((p) => {
    if (p.inst_id === cavaleiroInstId) {
      return { ...p,
        eh: ehCav + ehEmprestada,
        eh_max: (Number(p.eh_max) || 0) + ehMaxEmprestada,
        // A EH da montaria viaja CONGELADA, como todo derivado do snapshot:
        // Combate Montado soma 50% dela, e o número não pode mudar no meio da
        // batalha porque o cavalo levou uma flechada.
        montaria: { inst_id: monB.inst_id, ref_id: monB.ref_id, nome: monB.nome,
                    eh_max: ehMaxEmprestada || ehEmprestada,
                    velocidade: Number(monB.vb) || 0,
                    // O que desmontar precisa para devolver a EH ao animal.
                    eh_emprestada: ehEmprestada, eh_max_emprestada: ehMaxEmprestada,
                    eh_cavaleiro_base: ehCav },
        // Cavaleiro assume a célula da montaria: quem sobe vai até o cavalo.
        pos: (monB.pos && posValida(monB.pos)) ? { ...monB.pos } : p.pos };
    }
    if (p.inst_id === montariaInstId) return { ...p, montado_por: cavaleiroInstId, eh: 0, eh_max: 0 };
    return p;
  });
}

/* Desmonta (puro) e DEVOLVE a EH emprestada. O dano que o cavaleiro sofreu
   montado sai primeiro da parte do animal: o animal recebe o que passar da EH
   que o cavaleiro tinha ao subir (até o que emprestou); o cavaleiro fica com o
   resto, até o máximo dele. Snapshot anterior à regra (sem eh_emprestada) só
   solta a amarração, como antes. */
function desmontar(participantes, cavaleiroInstId) {
  if (!Array.isArray(participantes) || !cavaleiroInstId) return participantes;
  const cav = participantes.find((p) => p && p.inst_id === cavaleiroInstId);
  if (!cav || !cav.montaria) return participantes;
  const m = cav.montaria;
  const montariaId = m.inst_id;
  const comEmprestimo = m.eh_emprestada != null;
  const ehAtual = Math.max(0, Number(cav.eh) || 0);
  const emprestada = Math.max(0, Number(m.eh_emprestada) || 0);
  const maxEmprestada = Math.max(0, Number(m.eh_max_emprestada) || 0);
  const base = Math.max(0, Number(m.eh_cavaleiro_base) || 0);
  const devolve = Math.max(0, Math.min(emprestada, ehAtual - base));
  const maxCav = Math.max(0, (Number(cav.eh_max) || 0) - maxEmprestada);
  const ehCav = Math.min(ehAtual - devolve, maxCav);
  return participantes.map((p) => {
    if (p.inst_id === cavaleiroInstId) {
      const { montaria, ...resto } = p;
      return comEmprestimo ? statusPorPools({ ...resto, eh: ehCav, eh_max: maxCav }) : resto;
    }
    if (p.inst_id === montariaId) {
      const { montado_por, ...resto } = p;
      if (!comEmprestimo) return resto;
      const devolvido = statusPorPools({ ...resto, eh: devolve, eh_max: maxEmprestada });
      /* O CAVALO NÃO DESMAIA AO DESMONTAR (14/11/2026, auditoria item 39). A EH
         que volta é o que sobrou do empréstimo: se o cavaleiro a gastou toda
         apanhando, o animal voltava com 0 de um máximo > 0, e statusPorPools o
         derrubava — sem ele ter levado golpe nenhum. Quem estava de pé segue de
         pé; o próximo golpe, com a EH zerada, segue as regras de sempre. */
      if (devolvido.status === 'desmaiado' && resto.status === 'ativo' && (Number(resto.ef) || 0) > 0) {
        return { ...devolvido, status: 'ativo' };
      }
      return devolvido;
    }
    return p;
  });
}

/* ============================================================
   ANIMAIS DO PERSONAGEM E COMBATENTE ÚNICO — 14/09/2026
   ============================================================
   "Na hora do combate, o personagem irá controlar seus animais em combate.
    Se estiver montado, será um combatente único." Decisões tomadas com o
   usuário na mesma data:
     • ENTRADA: o Mestre escolhe, na criação da batalha, quais animais de cada
       PJ entram (animaisParaBatalha). O montado já vem marcado.
     • O animal é uma CRIATURA com dono: `dono_pj` (id do PJ) e
       `item_instance_id` (a instância no inventário). Quem joga com o PJ age
       na vez dele. Fica fora de bando e da iniciativa por tipo — é aliado,
       não mais um Lobo do grupo inimigo.
     • MONTADO = COMBATENTE ÚNICO: a montaria continua no array (tem EF/EH e
       pode morrer), mas NÃO tem vez própria (proximoAtivo), nem token próprio
       no tabuleiro — anda com o cavaleiro, na velocidade dela.
     • DANO: quem ataca escolhe — a montaria segue na lista de alvos.
     • MONTARIA CAÍDA derruba o cavaleiro: ele volta a ser combatente a pé
       (derrubarCavaleiros, no funil de gravação).
     • MORTE: ao encerrar, o animal morto sai do inventário do dono
       (inventarioSemAnimaisMortos).
   ============================================================ */

/* Os animais de UM PJ que podem entrar na batalha (puro). `itensPorSlug` são
   os itens do catálogo com criatura_id; `criaturasPorId` dá o nome. Devolve
   [{ instanceId, criaturaId, nome, montado, montaria }]. */
function animaisParaBatalha(pj, itensPorSlug, criaturasPorId) {
  const itens = (pj && pj.inventario && Array.isArray(pj.inventario.itens)) ? pj.inventario.itens : [];
  const out = [];
  itens.forEach((it) => {
    const cat = it && (itensPorSlug || {})[it.slug];
    if (!cat || cat.criatura_id == null || estaAVenda(it)) return;
    const cri = (criaturasPorId || {})[cat.criatura_id];
    if (!cri) return;
    const qtd = Math.max(1, Number(it.quantidade) || 1);
    for (let k = 0; k < qtd; k++) {
      out.push({
        instanceId: qtd > 1 ? `${it.instanceId}#${k + 1}` : it.instanceId,
        criaturaId: cri.id, nome: cri.nome,
        montado: !!it.montado && k === 0,
        montaria: cri.montaria === true,
      });
    }
  });
  return out;
}

/* O participante (cru, de setup) de um animal escolhido para a batalha. */
function participanteDeAnimal(pj, animal, nomePj) {
  return {
    tipo: 'criatura', ref_id: animal.criaturaId,
    nome: nomePj ? `${animal.nome} (${nomePj})` : animal.nome,
    inst_id: `ani:${pj.id}:${animal.instanceId}`,
    dono_pj: pj.id,
    item_instance_id: String(animal.instanceId).split('#')[0],
    ...(animal.montado && animal.montaria ? { montar_em_pj: pj.id } : {}),
  };
}

/* Na largada: quem entrou marcado como montado (`montar_em_pj`) sobe no
   cavalo. Os dois ficam na célula do CAVALEIRO — foi ele que o Mestre
   posicionou; o token da montaria não aparece no tabuleiro. */
function amarrarMontariasIniciais(participantes) {
  if (!Array.isArray(participantes)) return participantes;
  let out = participantes;
  participantes.forEach((mon) => {
    if (!mon || mon.montar_em_pj == null || mon.status === 'morto') return;
    const cav = out.find((p) => p && p.tipo === 'pj' && String(p.ref_id) === String(mon.montar_em_pj));
    if (!cav || cav.montaria) return;
    const posCav = cav.pos && posValida(cav.pos) ? { ...cav.pos } : null;
    const montado = montar(out, cav.inst_id, mon.inst_id);
    if (montado === out) return;
    out = montado.map((p) => {
      if (posCav && (p.inst_id === cav.inst_id || p.inst_id === mon.inst_id)) return { ...p, pos: { ...posCav } };
      return p;
    });
  });
  if (out === participantes) return participantes;
  return out.map((p) => {
    if (p.montar_em_pj == null) return p;
    const { montar_em_pj, ...resto } = p;
    return resto;
  });
}

/* Montaria que caiu (morta, desmaiada, desistiu, fugiu ou sumiu) derruba o
   cavaleiro: ele desmonta e segue a pé. Devolve { participantes, caidos }
   — `caidos` são os nomes, para a linha do log. MESMO array quando nada muda. */
function derrubarCavaleiros(participantes) {
  if (!Array.isArray(participantes)) return { participantes, caidos: [] };
  let out = participantes;
  const caidos = [];
  participantes.forEach((cav) => {
    if (!cav || !cav.montaria) return;
    const mon = out.find((p) => p && p.inst_id === cav.montaria.inst_id);
    const dePe = mon && (mon.status || 'ativo') === 'ativo' && !mon.fugiu;
    if (dePe) return;
    out = desmontar(out, cav.inst_id);
    caidos.push(cav.nome);
  });
  return { participantes: out, caidos };
}

/* Encerramento: tira do inventário do dono os animais que MORRERAM na batalha
   (e desmonta, se era a montaria). `mortos` = item_instance_id dos animais
   mortos daquele PJ. Puro; devolve o MESMO inventário quando nada muda. */
/* `batalhaId` (08/11/2026, revisão da batalha): a baixa SUBTRAI da pilha, e
   o Encerrar repetido depois de uma falha (o passo 0b grava, um passo
   seguinte falha, o Mestre tenta de novo) tirava outro cavalo. O inventário
   guarda as batalhas já baixadas em `animais_baixados` (as 20 últimas): a
   mesma batalha não baixa duas vezes. */
function inventarioSemAnimaisMortos(inventario, mortos, batalhaId) {
  // Contagem por instância: dois cavalos da MESMA pilha podem morrer juntos.
  const porId = new Map();
  (mortos || []).forEach((id) => { const k = String(id); porId.set(k, (porId.get(k) || 0) + 1); });
  if (!inventario || !Array.isArray(inventario.itens) || !porId.size) return inventario;
  const baixados = Array.isArray(inventario.animais_baixados) ? inventario.animais_baixados : [];
  if (batalhaId != null && baixados.includes(String(batalhaId))) return inventario;
  let mudou = false;
  const itens = [];
  inventario.itens.forEach((it) => {
    const n = it ? (porId.get(String(it.instanceId)) || 0) : 0;
    if (!n) { itens.push(it); return; }
    mudou = true;
    const resta = (Number(it.quantidade) || 1) - n;
    // Pilha: morre quem morreu, o resto fica — e o que fica não está montado.
    if (resta > 0) itens.push({ ...it, quantidade: resta, montado: false });
  });
  if (!mudou) return inventario;
  const marca = batalhaId != null ? { animais_baixados: [...baixados, String(batalhaId)].slice(-20) } : {};
  return { ...inventario, itens, ...marca };
}

/* Encerramento: todo cavaleiro desmonta ANTES de gravar a ficha — a EH que
   ele carrega montado é emprestada e não pode ir para estado_atual. */
function desmontarTodos(participantes) {
  if (!Array.isArray(participantes)) return participantes;
  return participantes.reduce((arr, p) => (p && p.montaria ? desmontar(arr, p.inst_id) : arr), participantes);
}

/* Montaria amarrada NÃO é token nem vez própria: é parte do cavaleiro. */
function ehMontariaEmUso(p, participantes) {
  if (!p || !p.montado_por) return false;
  return (participantes || []).some((c) => c && c.inst_id === p.montado_por && c.montaria
    && c.montaria.inst_id === p.inst_id);
}

/* A montaria SEGUE o cavaleiro pelo tabuleiro. Chamado depois de mover: sem
   isto o cavalo fica para trás e os dois aparecem em células diferentes, o que
   é pior do que não ter montaria nenhuma. */
function montariaSegue(participantes, cavaleiroInstId) {
  if (!Array.isArray(participantes)) return participantes;
  const cav = participantes.find((p) => p && p.inst_id === cavaleiroInstId);
  if (!cav || !cav.montaria || !posValida(cav.pos)) return participantes;
  const id = cav.montaria.inst_id;
  let mudou = false;
  const next = participantes.map((p) => {
    if (p.inst_id !== id) return p;
    if (p.pos && p.pos.x === cav.pos.x && p.pos.y === cav.pos.y) return p;
    mudou = true;
    return { ...p, pos: { ...cav.pos } };
  });
  return mudou ? next : participantes;
}

/* ============================================================
   BANDOS: LÍDER + MINIONS — 13/09/2026
   ============================================================
   "Quando houver mais de 5 criaturas iguais, elas serão representadas por 1
   criatura líder e 4 minions, que vão andar juntos pelo tabuleiro, se o líder
   morrer, todos os demais fogem. Os minions devem ter 1/4 de EF, EH e AR."

   Decisões tomadas com o usuário na mesma data:
     • O BANDO CRESCE COM A MULTIDÃO (28/10/2026). O tamanho não é mais fixo
       em 5: ele sai de QUANTAS criaturas iguais há em cena. O que sobra fica
       solto e luta normal.
     • MINIONS AGEM, logo depois do líder: a vez deles vem colada na dele
       (ordenarIniciativa), com o mesmo número de iniciativa do tipo.
     • O MOVIMENTO É DO LÍDER. Quando ele anda, os minions vão junto para as
       casas ao redor (bandoSegueLider, em tabuleiro.jsx); sozinho, o minion
       não anda enquanto o líder estiver de pé.

   O bando mora no próprio participante — `bando: { id, papel, lider }` — e
   não numa lista à parte: é o participante que atravessa setup → snapshot →
   gravação mesclada, e um campo a mais nele chega em todo lugar sem mudar a
   RPC.
   ============================================================ */
/* ── O TAMANHO DO BANDO SAI DA MULTIDÃO (28/10/2026, pedido do usuário) ───
   "Quando há muitas criaturas iguais, acima de 6, vamos fazer grupos de 3,
   acima de 10, grupos de 4, acima de 16, grupos de 5."

   Era fixo em 5 desde 13/09/2026, e isso tinha dois defeitos nas pontas: com
   7 Goblins saía 1 bando e 2 soltos — a mesa rolava três iniciativas para
   sete bichos iguais —, e com 30 saíam 6 bandos, seis vezes do mesmo tipo.
   Agora a escada é a de cima:

       até 6    ninguém vira bando — poucos o bastante para jogar um a um
       7 a 10   grupos de 3
       11 a 16  grupos de 4
       acima    grupos de 5

   `null` quer dizer "não forma bando", e é por isso que o retorno não é
   simplesmente 1: o chamador precisa distinguir "grupo de um" de "nenhum". */
const BANDO_ESCADA = [
  { acima: 16, tamanho: 5 },
  { acima: 10, tamanho: 4 },
  { acima: 6,  tamanho: 3 },
];
function tamanhoDoBando(quantidade) {
  const n = Number(quantidade) || 0;
  const faixa = BANDO_ESCADA.find((f) => n > f.acima);
  return faixa ? faixa.tamanho : null;
}
/* O teto que a escada alcança — o que era BANDO_TAMANHO. Fica exportado
   porque o nome é lido fora daqui; quem agrupa usa `tamanhoDoBando`. */
const BANDO_TAMANHO = 5;
const MINION_DIVISOR = 4;

function papelNoBando(p) {
  return (p && p.bando && p.bando.papel) || null;
}

/* Agrupa em bandos as criaturas SOLTAS (sem `bando`). Idempotente: quem já
   está num bando não é tocado, então rodar de novo na largada não reagrupa
   nada — só completa batalhas montadas antes desta regra.

   O nome ganha o papel ("Goblin (líder)"): matar o líder espanta o bando, e o
   jogador precisa saber em quem mirar. Com mais de um bando do mesmo tipo, o
   número separa um do outro. Criatura sem inst_id não entra — sem ele não há
   como o minion apontar para o seu líder. */
function formarBandos(participantes) {
  if (!Array.isArray(participantes)) return participantes;
  const soltosPorTipo = new Map();
  participantes.forEach((p, i) => {
    // Animal de PJ (dono_pj) é aliado com dono: nunca entra em bando.
    if (!p || p.tipo !== 'criatura' || p.bando || !p.inst_id || p.dono_pj != null) return;
    const k = String(p.ref_id);
    if (!soltosPorTipo.has(k)) soltosPorTipo.set(k, []);
    soltosPorTipo.get(k).push(i);
  });
  let out = participantes;
  soltosPorTipo.forEach((idxs, k) => {
    /* O tamanho sai de quantos SOLTOS daquele tipo há (28/10/2026). Quem já
       está em bando não entra na conta: ele já foi agrupado, com o tamanho
       que valia quando entrou, e recontar mudaria bandos formados. */
    const tam = tamanhoDoBando(idxs.length);
    if (!tam) return;
    const novos = Math.floor(idxs.length / tam);
    if (!novos) return;
    const existentes = new Set(participantes
      .filter((p) => p && p.tipo === 'criatura' && String(p.ref_id) === k && p.bando)
      .map((p) => p.bando.id)).size;
    const total = existentes + novos;
    if (out === participantes) out = [...participantes];
    for (let b = 0; b < novos; b++) {
      const membros = idxs.slice(b * tam, (b + 1) * tam);
      const liderId = out[membros[0]].inst_id;
      const num = total > 1 ? ' ' + (existentes + b + 1) : '';
      membros.forEach((idx, j) => {
        const p = out[idx];
        const papel = j === 0 ? 'lider' : 'minion';
        out[idx] = {
          ...p,
          nome: `${p.nome || ''} (${papel === 'lider' ? 'líder' : 'minion'}${num})`,
          bando: { id: 'bando:' + liderId, papel, lider: liderId },
        };
      });
    }
  });
  return out;
}

/* Minion tem 1/4 da EF, da EH e da AR da criatura. Arredonda PRA CIMA, a
   regra do sistema — e é o que impede um minion de EF 3 nascer com 0, que o
   faria entrar desmaiado. */
function poolDeMinion(v) {
  const n = Number(v) || 0;
  return n > 0 ? Math.ceil(n / MINION_DIVISOR) : n;
}

/* UM NÚMERO DE INICIATIVA POR TIPO DE CRIATURA (13/09/2026). Vale o valor da
   PRIMEIRA criatura daquele tipo na lista — é a linha em que o seletor
   aparece na montagem. PJ continua com o seu. Devolve o MESMO array quando já
   está tudo igual. */
function iniciativaPorTipo(participantes) {
  if (!Array.isArray(participantes)) return participantes;
  const porTipo = new Map();
  // Animal de PJ (dono_pj) tem iniciativa própria, como o PJ.
  participantes.forEach((p) => {
    if (p && p.tipo === 'criatura' && p.dono_pj == null && !porTipo.has(String(p.ref_id))) {
      porTipo.set(String(p.ref_id), bonusIniciativaDe(p));
    }
  });
  let mudou = false;
  const out = participantes.map((p) => {
    if (!p || p.tipo !== 'criatura' || p.dono_pj != null) return p;
    const v = porTipo.get(String(p.ref_id));
    if (bonusIniciativaDe(p) === v && (p.bonus_iniciativa || 0) === v) return p;
    mudou = true;
    return { ...p, bonus_iniciativa: v };
  });
  return mudou ? out : participantes;
}

/* O clique no seletor da montagem: PJ muda só ele; criatura muda o TIPO todo. */
function definirIniciativa(participantes, idx, valor) {
  const alvo = participantes && participantes[idx];
  if (!alvo) return participantes;
  const v = Math.max(0, Math.min(BONUS_INICIATIVA_MAX, Math.floor(Number(valor) || 0)));
  return participantes.map((p, i) => {
    const mesmoTipo = (alvo.tipo === 'criatura' && alvo.dono_pj == null)
      ? (p && p.tipo === 'criatura' && p.dono_pj == null && String(p.ref_id) === String(alvo.ref_id))
      : i === idx;
    return mesmoTipo ? { ...p, bonus_iniciativa: v } : p;
  });
}

/* O D10 DA INICIATIVA EXTRA (11/11/2026). O Mestre rola para os inimigos;
   o Jogador, para o próprio personagem, na tela dele (o servidor sorteia —
   rolar_iniciativa_jogador). Inimigo = criatura sem dono do lado de lá: os
   animais dos personagens e os aliados ficam de fora. */
// A face sai do gerador quântico quando há estoque (01-core/dado-quantico.jsx, 29/11/2026).
function rolarD10() { return (window.rolarFaces ? window.rolarFaces(10) : 1 + Math.floor(Math.random() * 10)); }
function ehInimigoDoMestre(p) {
  return !!p && p.tipo === 'criatura' && p.dono_pj == null
    && papelNoBando(p) !== 'minion' && ladoNaBatalha(p) === 'inimigos';
}
/* Toda criatura do Mestre (sem dono), aliada ou inimiga: a coluna Criaturas. */
function criaturaDoMestre(p) {
  return !!p && p.tipo === 'criatura' && p.dono_pj == null && papelNoBando(p) !== 'minion';
}
/* Um d10 por TIPO de inimigo: definirIniciativa já espalha o número pelo tipo. */
function rolarIniciativaDosInimigos(participantes, rolar = rolarD10, filtro = ehInimigoDoMestre) {
  let next = participantes || [];
  const tipos = new Set();
  next.forEach((p, i) => {
    if (!filtro(p)) return;
    const k = String(p.ref_id);
    if (tipos.has(k)) return;
    tipos.add(k);
    next = definirIniciativa(next, i, rolar());
  });
  return next;
}

/* QUEM CHEGA DEPOIS TAMBÉM ROLA (18/11/2026, usuário: "Iniciativa não está
   funcionando para personagens que entraram depois"). O d10 da iniciativa
   extra só existia na montagem; o reforço entrava com 0 e ia para o fim da
   fila. Agora, ao adicionar: um d10 por tipo de criatura do Mestre (como na
   montagem) e um por personagem e por animal de personagem. Quem já trouxe
   um número fica com ele. */
/* `rolar(p)` recebe quem rola — o primeiro do tipo, ou o personagem. Com
   dado real (18/11/2026), o Mestre informa um número por chamada, na mesma
   ordem (pedidosDeIniciativaDosReforcos). */
function rolarIniciativaDosReforcos(crus, rolar = rolarD10) {
  const lista = Array.isArray(crus) ? crus : [];
  const semNumero = (p) => !(bonusIniciativaDe(p) > 0);
  let next = lista;
  const tipos = new Set();
  lista.forEach((p, i) => {
    if (!(criaturaDoMestre(p) && semNumero(p))) return;
    const k = String(p.ref_id);
    if (tipos.has(k)) return;
    tipos.add(k);
    next = definirIniciativa(next, i, rolar(p));
  });
  return next.map((p) => ((p && (p.tipo === 'pj' || p.dono_pj != null) && semNumero(p))
    ? { ...p, bonus_iniciativa: rolar(p) } : p));
}
// Quem precisa de um d10, na ordem em que rolarIniciativaDosReforcos pede.
function pedidosDeIniciativaDosReforcos(crus) {
  const pedidos = [];
  rolarIniciativaDosReforcos(crus, (p) => { pedidos.push({ nome: (p && p.nome) || '' }); return 1; });
  return pedidos;
}

/* ── Líder morto, bando em fuga (puro) ─────────────────────────────
   Todo minion ainda de pé de um líder MORTO sai de combate como 'desistiu',
   com `fugiu: true` (o tabuleiro tira o token de cena). Desmaiado também
   foge — o bando o arrasta — e o morto fica onde caiu.

   Mesmas consequências de saidaDeCombate (concentração cai, a vez passa), mas
   com TODOS os fugitivos marcados ANTES de procurar o próximo: um por vez, a
   vez passaria de minion em minion, cada um já de saída.

   Devolve { participantes, fugas: [{ lider, minions }], viraRodada }. Sem
   fuga, o MESMO array e fugas vazio. */
function fugaDeBandos(participantes) {
  const vazio = { participantes, fugas: [], viraRodada: false };
  if (!Array.isArray(participantes)) return vazio;
  const mortos = participantes.filter((p) => papelNoBando(p) === 'lider' && p.status === 'morto' && p.inst_id);
  if (!mortos.length) return vazio;
  const idsMortos = new Set(mortos.map((l) => l.inst_id));
  // `fugiu === false` = o Mestre trouxe de volta um fugitivo: não foge de novo.
  const foge = (p) => papelNoBando(p) === 'minion' && idsMortos.has(p.bando.lider)
    && p.status !== 'morto' && p.status !== 'desistiu' && p.fugiu !== false;
  if (!participantes.some(foge)) return vazio;

  const fugas = mortos
    .map((l) => ({ lider: l.nome, minions: participantes.filter((p) => foge(p) && p.bando.lider === l.inst_id).map((p) => p.nome) }))
    .filter((f) => f.minions.length);
  const atualQueFoge = participantes.find((p) => foge(p) && p.atual) || null;
  const fugitivos = participantes.filter(foge);
  let next = participantes.map((p) => (foge(p) ? { ...p, status: 'desistiu', fugiu: true } : p));
  fugitivos.forEach((f) => {
    if (f.inst_id) next = [...quebrarConcentracao(next, f.inst_id, 'desistiu')];
  });
  let viraRodada = false;
  if (atualQueFoge) {
    const prox = proximoAtivo(next, atualQueFoge.ordem);
    if (prox) next = next.map((p) => ({ ...p, atual: mesmoParticipante(p, prox) }));
    else viraRodada = true;
  }
  return { participantes: next, fugas, viraRodada };
}

function textoFugaDeBando(fugas) {
  return (fugas || [])
    .map((f) => `${f.lider} caiu — ${f.minions.join(', ')} ${f.minions.length > 1 ? 'fugiram' : 'fugiu'}`)
    .join('; ');
}

/* A fuga aplicada numa GRAVAÇÃO (puro). Os dois funis — persistir do Mestre e
   persistJogador — passam por aqui, e é por isso que nenhum dos vinte e
   tantos caminhos que matam alguém (golpe, magia, veneno na virada, Falha
   Crítica, barra de EF, seletor de estado) precisou saber de bando.

   `campos` é o que a tela ia gravar; `ctx` traz o log e a rodada correntes.
   Se o fugitivo estava na vez e era o último da ordem, a rodada vira aqui —
   a não ser que a própria gravação já esteja virando, e aí a vez só vai para
   o primeiro ativo. Devolve { campos, texto } — texto null quando ninguém
   fugiu. */
function fugaNaGravacao(campos, ctx) {
  if (!campos || !Array.isArray(campos.participantes)) return { campos, texto: null };
  /* Montaria caída derruba o cavaleiro (14/09/2026) — no MESMO funil, porque
     é por aqui que passa toda gravação do Mestre e do jogador. */
  const queda = derrubarCavaleiros(campos.participantes);
  if (queda.caidos.length) {
    const rodadaQ = campos.rodada != null ? campos.rodada : ((ctx && ctx.rodada) || 0);
    const logQ = campos.log != null ? campos.log : ((ctx && ctx.log) || []);
    const textoQ = queda.caidos.length === 1
      ? `${queda.caidos[0]} caiu da montaria e segue a pé.`
      : `${queda.caidos.join(', ')} caíram das montarias e seguem a pé.`;
    campos = { ...campos, participantes: queda.participantes,
      log: [...logQ, { rodada: rodadaQ, ts: Date.now(), acao: 'sistema', texto: textoQ }] };
  }
  const f = fugaDeBandos(campos.participantes);
  if (!f.fugas.length) return { campos, texto: null };
  const rodadaAtual = (ctx && ctx.rodada) || 0;
  const logBase = campos.log != null ? campos.log : ((ctx && ctx.log) || []);
  const texto = textoFugaDeBando(f.fugas);
  const rodadaDaFuga = campos.rodada != null ? campos.rodada : rodadaAtual;
  let parts = f.participantes;
  const novoLog = [...logBase, { rodada: rodadaDaFuga, ts: Date.now(), acao: 'sistema', texto }];
  const extra = {};
  if (f.viraRodada) {
    if (campos.rodada != null) {
      const primeiro = proximoAtivo(parts, 0);
      parts = parts.map((p) => ({ ...p, atual: !!(primeiro && mesmoParticipante(p, primeiro)) }));
    } else {
      const r = montarNovaRodada(parts);
      parts = r.participantes;
      extra.rodada = rodadaAtual + 1;
      const virada = entradaLogViradaRodada(r.eventos, extra.rodada);
      if (virada) novoLog.push(virada);
    }
  }
  return { campos: { ...campos, ...extra, participantes: parts, log: novoLog }, texto };
}

// A fuga também vira linha na Central de Mensagens da mesa.
function avisarFugaNaMesa(historiaId, batalhaId, rodada, texto) {
  if (!historiaId || !texto) return;
  supabaseClient.rpc('registrar_evento_mesa', {
    p_historia_id: historiaId, p_tipo: 'sistema', p_texto: texto,
    p_meta: { batalha_id: batalhaId, rodada, fuga_de_bando: true },
  }).then(({ error }) => {
    if (error) console.error('[batalha] registrar_evento_mesa (fuga) falhou:', error);
  });
}

/* ── Ordena por VB (desc); empate: PJ antes, depois nome ──────── */
/* Minion NÃO entra na disputa: a vez dele vem colada logo depois da do seu
   líder, qualquer que seja a velocidade própria (uma Falha Crítica de
   "velocidade −5" no minion não o separa do bando). Minion cujo líder não
   está na lista volta a ser ordenado como qualquer um. */
function ordenarIniciativa(snaps) {
  const lista = [...snaps];
  const ids = new Set(lista.map((p) => p && p.inst_id).filter(Boolean));
  const segueLider = (p) => papelNoBando(p) === 'minion' && p.bando.lider
    && p.bando.lider !== p.inst_id && ids.has(p.bando.lider);
  const cabecas = lista.filter((p) => !segueLider(p))
    .sort((a, b) => {
      if (b.vb !== a.vb) return b.vb - a.vb;
      if (a.tipo !== b.tipo) return a.tipo === 'pj' ? -1 : 1;
      return (a.nome || '').localeCompare(b.nome || '');
    });
  const ordenados = [];
  cabecas.forEach((c) => {
    ordenados.push(c);
    if (c && c.inst_id) {
      lista.forEach((m) => { if (segueLider(m) && m.bando.lider === c.inst_id) ordenados.push(m); });
    }
  });
  return ordenados.map((p, i) => ({ ...p, ordem: i + 1 }));
}

/* ── Compara dois participantes como sendo o mesmo combatente ──────
   Usa inst_id quando disponível (criaturas do mesmo tipo precisam
   disso para não confundir dois Cães, por ex.) e cai em tipo+ref_id
   apenas para snapshots legados sem inst_id.                         */
function mesmoParticipante(a, b) {
  if (!a || !b) return false;
  if (a.inst_id && b.inst_id) return a.inst_id === b.inst_id;
  return a.tipo === b.tipo && a.ref_id === b.ref_id;
}

/* ── Ícone de cada estado de combate ───────────────────────────────
   Mapa ÚNICO. O par status→ícone estava escrito à mão em quatro lugares (o
   gatilho do EstadoDrop, os itens do dropdown, o indicador no cabeçalho do
   card do Mestre e o do card do Jogador) e já tinha divergido: "desistiu"
   era porta no Mestre e bandeira no Jogador.

   Revisão dos ícones em 01/09/2026, a pedido do usuário. O que estava errado
   de fato: ENVENENADO usava `ti-skull`, o MESMO ícone de morto — dois estados
   diferentes com o mesmo desenho, no mesmo menu. Agora:
     ativo       ti-heartbeat  pulso: vivo e agindo (era `ti-check`, genérico)
     desmaiado   ti-zzz        caído, inconsciente
     morto       ti-skull      caveira, só dele
     desistiu    ti-flag       bandeira branca; unifica no que o Jogador já usava
     envenenado  ti-flask-2    frasco: veneno, sem colidir com a caveira
   Trocar qualquer um é editar aqui, uma linha. */
const ICONE_STATUS = {
  ativo:      'ti-heartbeat',
  desmaiado:  'ti-zzz',
  morto:      'ti-skull',
  desistiu:   'ti-flag',
  envenenado: 'ti-flask-2',
  // 13/09/2026: "Adicione mais 3 status possíveis do personagem: caído,
  // sangrando (parecido com envenenado), evocando".
  sangrando:  'ti-droplet',
  caido:      'ti-arrow-down-circle',
  evocando:   'ti-sparkles',
  // 15/09/2026: "Ferido", colunas de penalidade por x rodadas.
  ferido:     'ti-bandage',
  // 29/10/2026: "Distraído" — não usa a Energia Heroica para se defender.
  distraido:  'ti-mood-empty',
  // 01/12/2026: "Sofrendo" — o golpe chegou à EF; −5 colunas por 5 rodadas.
  sofrendo:   'ti-mood-sad',
};
const iconeStatus = (k) => ICONE_STATUS[k] || ICONE_STATUS.ativo;
/* O card de personagem (08-personagens) também desenha status, e tem que usar
   os MESMOS ícones — o par status→ícone já divergiu uma vez dentro desta fase
   (ver a nota acima), não vai divergir de novo entre fases. A fase 12 carrega
   depois da 08, então o card lê pelo window, em tempo de render. */
if (typeof window !== 'undefined') { window.ICONE_STATUS = ICONE_STATUS; window.iconeStatus = iconeStatus; }

/* ── Status que o Mestre aplica pelo menu de estado (puro) ──────────
   Envenenado e Sangrando são o MESMO mecanismo (dano direto na EF a cada
   virada, processarDanoPorRodada) com nomes diferentes; o prefixo do id é o
   que o tabuleiro usa para escolher o selo. Caído é o `sem_acoes` que a Falha
   Crítica já aplicava com o mesmo nome: sem ações, a vez passa.

   Ferido (15/09/2026): "colunas de penalidade por x rodadas". É o mod_coluna
   que a Falha Crítica usa em "Ações −7" — sai de TODAS as ações (arma, magia,
   habilidade, técnica). `valor` são as colunas, sempre como penalidade.

   FICA AQUI, e a ficha lê pelo window (17/09/2026). Tentei mudá-la para
   01-core junto com o resto do status persistente, e foi erro meu: esta fase
   a cita no Object.assign do fim do arquivo, que roda na CARGA do módulo — os
   56 testes de batalha, que não importam a fase 01 inteira, quebraram todos de
   uma vez. Como ponto de extensão o window resolve, e sem inverter a
   dependência: a batalha é a dona do vocabulário de status, a ficha é que o
   consome. */
function statusAplicadoPeloMestre(tipo, valor, rodadas, tb) {
  const t = tb || {};
  const sufixo = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const r = Math.max(1, Number(rodadas) || 1);
  if (tipo === 'caido') {
    return { id: 'caido:' + sufixo, nome: t.caido || 'Caído', icone: '💫', rodadas_rest: r,
      efeito: { tipo: 'sem_acoes' } };
  }
  /* DESMAIADO E MORTO (20/09/2026), marcáveis à mão pelo Mestre fora do
     combate. Precisam de ramo PRÓPRIO por causa do `return` lá embaixo: ele
     trata qualquer tipo desconhecido como veneno, e sem isto marcar "morto"
     produziria um status chamado "Envenenado" com dano por rodada — em
     silêncio, sem erro nenhum.

     Os dois carregam `sem_acoes`, o mesmo efeito do caído: quem está
     desmaiado ou morto não age, e a batalha já sabe resolver isso. */
  if (tipo === 'desmaiado' || tipo === 'morto') {
    const morto = tipo === 'morto';
    return {
      id: tipo + ':' + sufixo,
      nome: (morto ? t.statusMorto : t.statusDesmaiado) || (morto ? 'Morto' : 'Desmaiado'),
      icone: morto ? '💀' : '💤',
      rodadas_rest: r,
      efeito: { tipo: 'sem_acoes' },
    };
  }
  /* DISTRAÍDO (29/10/2026, pedido do usuário): "Combatentes distraídos não
     podem usar a energia heroica para se defender." Sem valor numérico, como
     o caído; quem lê o efeito é modsDoGolpe, que já fazia o golpe pular a EH
     do alvo derrubado. Age normalmente — só se defende pior. */
  if (tipo === 'distraido') {
    return { id: 'distraido:' + sufixo, nome: t.distraido || 'Distraído', icone: '😶', rodadas_rest: r,
      efeito: { tipo: 'distraido' } };
  }
  const v = Math.max(1, Number(valor) || 1);
  if (tipo === 'ferido') {
    return { id: 'ferido:' + sufixo, nome: t.ferido || 'Ferido', icone: '🤕', rodadas_rest: r,
      efeito: { tipo: 'mod_coluna', valor: -v } };
  }
  if (tipo === 'sangramento') {
    return { id: 'sangramento:' + sufixo, nome: t.sangrando || 'Sangrando', icone: '🩸', rodadas_rest: r,
      efeito: { tipo: 'dano_por_rodada', valor: v } };
  }
  return { id: 'veneno:' + sufixo, nome: t.envenenado || 'Envenenado', icone: '☠', rodadas_rest: r,
    efeito: { tipo: 'dano_por_rodada', valor: v } };
}
if (typeof window !== 'undefined') window.statusAplicadoPeloMestre = statusAplicadoPeloMestre;

/* ── SOFRENDO (01/12/2026) ─────────────────────────────────────────────
   "Adicione a condição 'Sofrendo', todo golpe que atinja a energia física
   causa essa condição. A condição diminui 5 colunas em todas as ações por 5
   rodadas. As rodadas não se somam, mas a cada novo ataque o tempo volta a ser
   5 rodadas restantes." (usuário)

   É o mesmo mod_coluna do Ferido — sai de TODAS as ações. Um Sofrendo só por
   combatente: o golpe novo tira o anterior e põe um cheio (5 rodadas), então
   nem as colunas nem as rodadas se acumulam. Quem chama decide o que é golpe
   (aplicarGolpeEmAlvo e o golpe da Falha Crítica em si mesmo); o veneno e o
   sangramento da virada não são golpe e não renovam. Puro. */
const SOFRENDO_RODADAS = 5;
const SOFRENDO_COLUNAS = 5;
function comSofrendo(p) {
  if (!p || p.status === 'morto') return p;
  const resto = (Array.isArray(p.status_temp) ? p.status_temp : [])
    .filter((s) => !(s && typeof s.id === 'string' && s.id.startsWith('sofrendo:')));
  return { ...p, status_temp: [...resto, {
    id: 'sofrendo:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    nome: 'Sofrendo', icone: '😣',
    rodadas_rest: SOFRENDO_RODADAS, rodadas_total: SOFRENDO_RODADAS,
    efeito: { tipo: 'mod_coluna', valor: -SOFRENDO_COLUNAS },
  }] };
}

/* ── Números do card do combatente (13/09/2026) ────────────────────
   "Remova os ícones de velocidade, defesa, etc, e use os números de
   ti-number-50-small." Velocidade, PA, defesa e absorção deixam de ser
   ícone + valor e viram SÓ o número, todos na mesma família — o que era
   hexágono nos PA (03/09/2026) entra na mesma regra. Qual número é qual fica
   no tooltip e no aria-label, e na ordem fixa da fileira.

   A família ti-number-N-small do Tabler vai de 0 a 100 (conferido no
   tabler-icons.min.css que o index.html carrega). Fora disso — defesa
   negativa, velocidade acima de 100 — não existe ícone, e ícone inexistente
   não dá erro: some. Por isso devolve null e o chip cai no número escrito. */
const NUMERO_ICONE_MAX = 100;
function iconeNumero(n) {
  if (n == null || n === '') return null;
  const v = Number(n);
  if (!Number.isInteger(v) || v < 0 || v > NUMERO_ICONE_MAX) return null;
  return 'ti-number-' + v + '-small';
}

/* Nome da defesa pela sigla da armadura (13/09/2026): o tooltip diz "Média",
   não "Defesa · M4" — o número já está no chip. Feminino porque qualifica a
   DEFESA. 'T' (tecido, catálogo antigo) defende como Leve em colunaAtaque,
   então se chama Leve aqui também. */
// "Armadura Leve", não só "Leve" (14/09/2026).
const DEFESA_NOME = {
  L: ['Armadura Leve', 'Light Armor'], T: ['Armadura Leve', 'Light Armor'],
  M: ['Armadura Média', 'Medium Armor'], P: ['Armadura Pesada', 'Heavy Armor'],
};
// "Dano/rodada", "Rodadas": rótulo de campo com a primeira letra maiúscula.
function primeiraMaiuscula(txt) {
  const t = String(txt || '');
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
}

function nomeDefesa(sigla, isEn) {
  const par = DEFESA_NOME[String(sigla || 'L').toUpperCase()] || DEFESA_NOME.L;
  return isEn ? par[1] : par[0];
}

/* Um chip de número: sigla opcional em texto (a letra da defesa) + o número.
   O TOOLTIP é só o nome ("Velocidade", "Ações", "Média") — pedido do usuário
   em 13/09/2026: o número já está à vista. O aria-label leva o valor, porque
   leitor de tela não enxerga o ícone. */
function NumeroStat({ nome, valor, detalhe, abrirTip, fecharTip }) {
  const n = Number.isFinite(Number(valor)) ? Math.trunc(Number(valor)) : 0;
  const ic = iconeNumero(n);
  return (
    <span className="batalha-stat batalha-stat-num"
      role="img" aria-label={`${nome}: ${detalhe || n}`}
      onMouseEnter={abrirTip ? (e) => abrirTip(e, nome) : undefined}
      onMouseLeave={fecharTip || undefined}>
      {ic ? <i className={'ti ' + ic} aria-hidden="true" /> : <b aria-hidden="true">{n}</b>}
    </span>
  );
}

/* Os números do combatente, na ordem da fileira: velocidade, PA, defesa e —
   só para quem tem — absorção. Um componente para os dois cards (Mestre e
   Jogador), que já tinham divergido uma vez nestes mesmos chips. */
function NumerosDoCombatente({ p, tb, isEn, abrirTip, fecharTip, celulas, soBarras = false, onEditar = null }) {
  const nome = (k, padrao) => (tb && tb.statNome && tb.statNome[k]) || padrao;
  const arMax = Number(p.ar_max) || 0;
  const ar = Number(p.ar) || 0;
  /* CÉLULAS (23/10/2026, painel fixo da mesa): Ações, Movimento, Defesa e
     Velocidade com o nome em cima e o número embaixo, centralizados — todos
     do mesmo tamanho ("1/1" inteiro no mesmo corpo).

     08/11/2026 (usuário): "no máximo 3 por linha, sem abreviar." Mov. e Vel.
     voltaram a Movimento e Velocidade; a quebra em linhas é do CSS
     (.batalha-celulas). */
  if (celulas) {
    /* O QUE CADA CÉLULA QUER DIZER (08/11/2026, usuário: "Coloque um tooltip
       explicando o que significa cada card"). O nome no alto e, embaixo, a
       regra em uma ou duas frases — o que o número conta e de onde vem. */
    const DICA = {
      // Textos do usuário (30/11/2026).
      pa: isEn
        ? 'Action points are how many actions you can take each round.'
        : 'Os pontos de ações representam as quantidades de ações que você pode exercer em cada rodada.',
      mov: isEn
        ? 'Squares you can still walk on the board. Up to two moves per round: the first is free, the second costs 1 action.'
        : 'Casas que ainda dá para andar no tabuleiro. São até dois movimentos por rodada: o primeiro é grátis, o segundo custa 1 ação.',
      def: isEn
        ? 'Armor type (L light, M medium, P heavy) and defense value. The higher it is, the harder to hit: it lowers the attacker’s column.'
        : 'Tipo de armadura (L leve, M média, P pesada) e valor de defesa. Quanto mais alto, mais difícil acertar: ele baixa a coluna de quem ataca.',
      vb: isEn
        ? 'Your speed sets how far you move and how many actions you get.'
        : 'Sua velocidade determina sua movimentação e sua quantidade de ações.',
      ar: isEn
        ? 'Armor left. Damage that gets past Heroic Energy falls here before reaching Physical Energy.'
        : 'O que resta da armadura. O dano que passa da Energia Heroica cai aqui antes de chegar à Energia Física.',
    };
    /* O NÚMERO DE AGORA (10/11/2026, usuário: "Mostre o status atualizado, se o
       personagem usou alguma técnica ou magia que aumenta seu movimento, por
       exemplo, o movimento novo deve ser mostrado com um verde de bônus").
       Velocidade, Movimento e Defesa já com os status (mod_vb, mod_defesa) —
       os mesmos que a iniciativa, o tabuleiro e o ataque usam. Bônus em
       verde, penalidade em brasa; o balão diz de quanto. */
    const semStatus = { ...p, status_temp: [] };
    const passoDe = (q) => ((typeof movimentoBase === 'function' && typeof vbParaMovimento === 'function')
      ? movimentoBase(vbParaMovimento(q)) : 0);
    const delta = {
      mov: passoDe(p) - passoDe(semStatus),
      vb: somaEfeitosStatus(p, 'mod_vb'),
      def: somaEfeitosStatus(p, 'mod_defesa'),
    };
    const cel = (rot, val, k) => {
      const d = delta[k] || 0;
      const nota = d ? (isEn ? `${d > 0 ? '+' : ''}${d} from active effects.` : `${d > 0 ? '+' : ''}${d} pelos efeitos ativos.`) : '';
      return (
        <span key={k} className={'batalha-cel' + (d > 0 ? ' is-bonus' : d < 0 ? ' is-penalidade' : '')}
          onMouseEnter={abrirTip ? (e) => abrirTip(e, { title: rot, desc: DICA[k] + (nota ? ' ' + nota : '') }) : undefined}
          onMouseLeave={fecharTip || undefined}>
          <span className="batalha-cel-rot">{rot}</span>
          <b className="batalha-cel-val">{val}</b>
        </span>
      );
    };
    /* AÇÕES E VELOCIDADE VIRAM BARRA (30/11/2026, usuário: '"velocidade" e
       "ações" podem virar barra, sendo velocidade a barra cheia 30, e ações a
       barra cheia 2'). Mesmo desenho das linhas de EF/EH (nome, trilho, número):
       a barra é a fração do teto fixo; o número continua o de verdade. */
    const vbAgora = (p.vb || 0) - (Number(p.vento_vb) || 0) + delta.vb;
    /* O Mestre edita Ações e Velocidade como edita EF, EH e Karma (30/11/2026):
       `onEditar(campo, rotulo)` abre o mesmo editor de pool. */
    const barra = (k, rot, valor, teto, numero, cor, campo, nomeLongo) => {
      const pct = Math.round(Math.max(0, Math.min(1, (Number(valor) || 0) / teto)) * 100);
      const d = delta[k] || 0;
      const nota = d ? (isEn ? `${d > 0 ? '+' : ''}${d} from active effects.` : `${d > 0 ? '+' : ''}${d} pelos efeitos ativos.`) : '';
      const classe = 'batalha-num-barra num-' + k + (d > 0 ? ' is-bonus' : d < 0 ? ' is-penalidade' : '') + (onEditar ? ' editavel' : '');
      const tip = {
        onMouseEnter: abrirTip ? (e) => abrirTip(e, { title: nomeLongo, desc: DICA[k] + (nota ? ' ' + nota : '') }) : undefined,
        onMouseLeave: fecharTip || undefined,
      };
      const corpo = (
        <>
          <span className="batalha-pool-linha-nome">{rot}</span>
          <span className="batalha-pool-linha-trilho" aria-hidden="true"><b style={{ width: pct + '%', background: cor }} /></span>
          <span className="batalha-pool-linha-num">{numero}</span>
        </>
      );
      return onEditar
        ? <button key={k} type="button" className={classe} aria-label={nomeLongo + ' · ' + valor} {...tip}
            onClick={() => { if (fecharTip) fecharTip(); onEditar(campo, nomeLongo); }}>{corpo}</button>
        : <span key={k} className={classe} role="img" aria-label={nomeLongo + ' · ' + valor} {...tip}>{corpo}</span>;
    };
    /* As barras moram com as energias (30/11/2026, usuário: "As barras ações e
       velocidade ficam abaixo de armadura"): o card as pede com `soBarras`
       logo depois das linhas de EF/EH/Armadura/Karma; as células seguem aqui. */
    if (soBarras) {
      return (
        <span className="batalha-num-barras">
          {barra('pa', isEn ? 'Actions' : 'Ações', p.pa_rest || 0, 2, <>{p.pa_rest || 0}<small>/{p.pa_max || 0}</small></>, 'var(--vivo)', 'pa_rest', isEn ? 'Actions' : 'Ações')}
          {/* "Veloc." (30/11/2026, usuário): cabe na coluna do nome das energias. */}
          {barra('vb', isEn ? 'Speed' : 'Veloc.', vbAgora, 30, vbAgora, '#5E9FB8', 'vb', isEn ? 'Speed' : 'Velocidade')}
        </span>
      );
    }
    /* Sem células no card (30/11/2026): Movimento e Defesa saíram ("Não
       precisa mostrar") e a Absorção também ("Remova 'absorção' do lado
       direito"). Ações e Velocidade são as barras (soBarras). */
    return null;
  }
  return (
    <>
      <NumeroStat nome={nome('vb', isEn ? 'Speed' : 'Velocidade')} valor={(p.vb || 0) - (Number(p.vento_vb) || 0)}
        abrirTip={abrirTip} fecharTip={fecharTip} />
      <NumeroStat nome={nome('pa', (tb && tb.pa) || (isEn ? 'Action point' : 'Ponto de ação'))} valor={p.pa_rest}
        detalhe={`${p.pa_rest || 0}/${p.pa_max || 0}`}
        abrirTip={abrirTip} fecharTip={fecharTip} />
      {/* Defesa SÓ com o número desde 13/09/2026 ("Remova o L de L9"): o tipo
          de armadura já está no tooltip ("Média"). */}
      <NumeroStat nome={nomeDefesa(p.defesa_sigla, isEn)} valor={p.defesa_valor}
        abrirTip={abrirTip} fecharTip={fecharTip} />
      {/* ABSORÇÃO (12/09/2026): o limiar da armadura. Com elixir, o bônus vai
          no tooltip. Só para quem tem absorção. */}
      {ar > 0 && (
        <NumeroStat nome={isEn ? 'Absorption' : 'Absorção'} valor={ar}
          detalhe={ar > arMax ? `${arMax} + ${ar - arMax}` : String(ar)}
          abrirTip={abrirTip} fecharTip={fecharTip} />
      )}
    </>
  );
}

/* ── Pools como BOTÕES (13/09/2026) ────────────────────────────────
   "As barras vão virar botões com ícone" — e, na mesma data, "ao invés do
   fundo, eu quero uma borda que diminui". Cada pool é um círculo igual aos
   outros do card, na MESMA fileira, com um anel na cor da pool que encolhe
   conforme ela é gasta. Como não há número à vista, o valor vai no tooltip
   ("Energia Física · 8/10").

   Com `onClick` é botão (o Mestre edita a pool); sem, é leitura. EF negativa
   (caído-vivo) conta como vazio. */
/* RESTAURAR NO TREINO (11/11/2026, usuário: "Adicione um botão no modo treino
   para restaurar EF, EH, AR e KA"). Todos os combatentes voltam ao máximo
   das quatro pools — EF, EH, a resistência da armadura (res) e o karma. Só
   as pools: estado, efeitos e posição ficam como estão. Pool sem máximo
   conhecido não é tocada. */
/* A ARMADURA TAMBÉM VOLTA (14/11/2026, auditoria item 28). Só a `res`
   agregada enchia: a peça quebrada seguia quebrada, e a absorção, a defesa e
   o bônus de conjunto que ela levou ao quebrar (desgastarAtor) não voltavam.
   Agora o PJ volta à armadura da ENTRADA (`armadura_entrada`, montarSnapshots):
   cada peça com a resistência cheia — a que já entrou quebrada segue quebrada,
   porque o treino não conserta o que a ficha não consertou —, a absorção, a
   defesa e o conjunto daquela hora. A criatura (sem peças) volta a `ar` ao
   máximo. */
function restaurarArmaduraDoTreino(p) {
  const ent = p && p.armadura_entrada;
  if (!ent) return Number.isFinite(Number(p && p.ar_max)) && p.ar_max != null ? { ...p, ar: Number(p.ar_max) } : p;
  const pecas = Array.isArray(ent.armadura_pecas)
    ? ent.armadura_pecas.map((pc) => (pc && !pc.quebrada && Number.isFinite(Number(pc.res_max))
      ? { ...pc, res: Number(pc.res_max) } : pc))
    : null;
  return {
    ...p,
    ...(pecas ? { armadura_pecas: pecas, res: somaRes(pecas) } : {}),
    ar_max: ent.ar_max, ar: ent.ar_max,
    defesa_valor: ent.defesa_valor,
    conjunto_bonus: ent.conjunto_bonus || null,
  };
}

function restaurarPoolsDoTreino(participantes) {
  const cheio = (v, m) => (Number.isFinite(Number(m)) && m != null ? Number(m) : v);
  return (participantes || []).map((p) => {
    if (!p) return p;
    const comArmadura = restaurarArmaduraDoTreino(p);
    return {
      ...comArmadura,
      ef: cheio(p.ef, p.ef_max),
      eh: cheio(p.eh, p.eh_max),
      res: comArmadura.armadura_pecas ? comArmadura.res : cheio(p.res, p.res_max),
      karma: cheio(p.karma, p.karma_max),
    };
  });
}

const POOLS_DO_CARD = [
  { pool: 'ef',  campo: 'ef',    icone: 'ti-heart',             nome: ['Energia Física', 'Physical Energy'] },
  { pool: 'eh',  campo: 'eh',    icone: 'ti-heart',             nome: ['Energia Heroica', 'Heroic Energy'] },
  // Armadura = a ABSORÇÃO; Resistência logo abaixo (30/11/2026, usuário: "mostre a barra de resistência abaixo de armadura").
  { pool: 'ar',  campo: 'ar',    icone: 'ti-shield',            nome: ['Absorção da armadura', 'Armor absorption'] },
  { pool: 'res', campo: 'res',   icone: 'ti-shield',            nome: ['Resistência da armadura', 'Armor durability'] },
  { pool: 'ka',  campo: 'karma', icone: 'ti-sparkles',           nome: ['Karma', 'Karma'] },
];

function fracaoDaPool(valor, max) {
  const m = Number(max) || 0;
  if (m <= 0) return 0;
  return Math.max(0, Math.min(1, (Number(valor) || 0) / m));
}

/* Nome curto da pool no painel da mesa (23/10/2026): o mesmo da ficha. */
const NOME_CURTO_POOL = { ef: ['Física', 'Physical'], eh: ['Heroica', 'Heroic'], ar: ['Armadura', 'Armor'], res: ['Resistência', 'Durability'], ka: ['Karma', 'Karma'] };
const COR_POOL = { ef: '#A3291A', eh: '#4E9A3E', ar: '#8c8d8e', res: '#b08d57', ka: '#3558B0' };

function PoolBotao({ def, valor, max, isEn, onClick, abrirTip, fecharTip, linha }) {
  const nome = isEn ? def.nome[1] : def.nome[0];
  const dica = `${nome} · ${Number(valor) || 0}/${Number(max) || 0}`;
  const pct = Math.round(fracaoDaPool(valor, max) * 100);
  /* LINHA (23/10/2026, painel fixo da mesa): o anel sem número deu lugar a
     nome, barra e valor — como na prévia aprovada. O clique continua editando
     a pool (Mestre). */
  if (linha) {
    const cores = (typeof window !== 'undefined' && window.FICHA_VIT_COLORS) || {};
    // A Resistência tem cor própria (bronze), para não se confundir com a Armadura logo acima.
    const cor = (def.pool === 'res' ? null : cores[def.pool]) || COR_POOL[def.pool];
    const corpo = (
      <>
        <span className="batalha-pool-linha-nome">{(NOME_CURTO_POOL[def.pool] || [nome, nome])[isEn ? 1 : 0]}</span>
        <span className="batalha-pool-linha-trilho" aria-hidden="true"><b style={{ width: pct + '%', background: cor }} /></span>
        <span className="batalha-pool-linha-num">{Number(valor) || 0}<small>/{Number(max) || 0}</small></span>
      </>
    );
    return onClick
      ? <button type="button" className={'batalha-pool-linha pool-' + def.pool + ' editavel'} aria-label={dica}
          onClick={(e) => { if (fecharTip) fecharTip(); onClick(e); }}>{corpo}</button>
      : <span className={'batalha-pool-linha pool-' + def.pool} role="img" aria-label={dica}>{corpo}</span>;
  }
  /* O ANEL (13/09/2026): "ao invés do fundo, eu quero uma borda que diminui.
     O restante do botão é igual os demais." A borda é um traço de SVG com
     pathLength 100 — o dasharray é a própria porcentagem —, partindo do topo
     e recolhendo no sentido anti-horário conforme a pool é gasta. */
  const conteudo = (
    <>
      <svg className="batalha-pool-anel" viewBox="0 0 36 36" aria-hidden="true" focusable="false">
        <circle className="batalha-pool-anel-trilho" cx="18" cy="18" r="16.5" pathLength="100" />
        <circle className="batalha-pool-anel-nivel" cx="18" cy="18" r="16.5" pathLength="100"
          strokeDasharray={`${pct} 100`} transform="rotate(-90 18 18)" />
      </svg>
      <i className={'ti ' + def.icone} aria-hidden="true" />
    </>
  );
  const classe = 'batalha-pool-botao pool-' + def.pool + (onClick ? ' editavel' : '') + (pct === 0 ? ' vazia' : '');
  const tip = {
    onMouseEnter: abrirTip ? (e) => abrirTip(e, dica) : undefined,
    onMouseLeave: fecharTip || undefined,
  };
  if (onClick) {
    return (
      <button type="button" className={classe} aria-label={dica} data-pct={pct}
        // Fecha o tooltip antes: o editor fecha o card, e o balão ficaria órfão.
        onClick={(e) => { if (fecharTip) fecharTip(); onClick(e); }} {...tip}>
        {conteudo}
      </button>
    );
  }
  return (
    <span className={classe} role="img" aria-label={dica} data-pct={pct} {...tip}>{conteudo}</span>
  );
}

/* ── StatusTempChips — os efeitos temporários de um combatente ──────
   "O status envenenado, desistiu, deve aparecer pra todo mundo." (usuário,
   13/09/2026). Os chips moravam só no card do Mestre; o jogador não via
   nenhum, nem os do próprio personagem. Agora é um componente só, nas duas
   telas: no Mestre, clicar remove (onRemover); no jogador, só leitura.

   I2 (revisão final): todos os efeitos de UMA técnica compartilham
   `id: 'tec_'+key` de propósito (é o que faz a regra de não-acumular
   funcionar) — Fúria gera 4 status com o mesmo id, e a key de React precisa
   distinguir os chips mesmo assim. NÃO mude `s.id`: só a key. */
/* EFEITO COMO BOTÃO DE STATUS (14/09/2026): "o botão de status tenha a borda
   azul, sem um badge extra". Cada efeito é um círculo de 34px igual aos da
   linha (PoolBotao), com o ícone do efeito, e as RODADAS são a borda: um anel
   azul que encolhe conforme passam. A volta inteira é a duração com que o
   efeito chegou (rodadas_total, gravado na primeira virada); antes dela, e em
   efeito "até o fim da batalha", o anel fica cheio. Nome e rodadas vão no
   tooltip e no aria-label. */
function fracaoRodadas(rest, total) {
  if (rest == null) return 1;
  const r = Math.max(0, Number(rest) || 0);
  const t = Math.max(r, Number(total) || 0);
  return t > 0 ? r / t : 0;
}

// Ícone do efeito: os aplicados pelo Mestre usam o mesmo desenho do menu de
// estado; o resto, o emoji do próprio efeito (técnicas, críticos).
function iconeDoEfeito(s) {
  const id = typeof s.id === 'string' ? s.id : '';
  const tipo = s.efeito && s.efeito.tipo;
  if (id.startsWith('sangramento:')) return { ti: iconeStatus('sangrando') };
  if (id.startsWith('ferido:')) return { ti: iconeStatus('ferido') };
  if (id.startsWith('distraido:')) return { ti: iconeStatus('distraido') };
  if (id.startsWith('sofrendo:')) return { ti: iconeStatus('sofrendo') };
  if (tipo === 'dano_por_rodada') return { ti: iconeStatus('envenenado') };
  if (tipo === 'sem_acoes') return { ti: iconeStatus('caido') };
  if (tipo === 'desmaio_ef') return { ti: iconeStatus('desmaiado') };   // o zz de 4 rodadas
  if (s.icone) return { emoji: s.icone };
  return { ti: 'ti-bolt' };
}

/* O NÚMERO DE RODADAS SOB O ÍCONE (30/11/2026, usuário: "para representar o
   número de rodadas do status, use um número sob o ícone de status"). O anel
   de fração saiu; `rodadas` null = até o fim (sem número). */
function BotaoEfeito({ icone, fracao, dica, classeExtra, onClick, abrirTip, fecharTip, rodadas = null }) {
  const pct = Math.round(Math.max(0, Math.min(1, fracao)) * 100);
  const classe = 'batalha-status-chip batalha-efeito-botao' + (onClick ? '' : ' somente-leitura')
    + (classeExtra ? ' ' + classeExtra : '') + (pct === 0 ? ' vazia' : '');
  const conteudo = (
    <>
      {icone.emoji
        ? <span className="batalha-efeito-emoji" aria-hidden="true">{icone.emoji}</span>
        : <i className={'ti ' + icone.ti} aria-hidden="true" />}
      {rodadas != null && <small className="batalha-efeito-rodadas" aria-hidden="true">{rodadas}</small>}
    </>
  );
  const tip = {
    onMouseEnter: abrirTip ? (e) => abrirTip(e, dica) : undefined,
    onMouseLeave: fecharTip || undefined,
  };
  if (onClick) {
    return (
      <button type="button" className={classe} aria-label={dica} data-pct={pct}
        onClick={(e) => { e.stopPropagation(); if (fecharTip) fecharTip(); onClick(); }} {...tip}>
        {conteudo}
      </button>
    );
  }
  return <span className={classe} role="img" aria-label={dica} data-pct={pct} {...tip}>{conteudo}</span>;
}

function StatusTempChips({ p, tb, somenteLeitura, onRemover, abrirTip, fecharTip }) {
  const lista = Array.isArray(p && p.status_temp) ? p.status_temp : [];
  // A magia de 1 rodada que espera o fim da rodada aparece como evocação também.
  const ev = p && (p.evocando || (p.magia_pendente && { magia_nome: p.magia_pendente.magia_nome,
    magia_key: p.magia_pendente.magia_key, rodadas_rest: 0, fim_da_rodada: true }));
  if (!lista.length && !ev) return null;
  const t = tb || {};
  /* EVOCANDO (13/09/2026) não é status_temp: é o próprio estado da
     canalização. Aparece para todos e não se remove no clique — quem derruba
     evocação é ação ou dano, não o Mestre apagando um chip. */
  const chipEvocando = ev ? (() => {
    const nome = ev.magia_nome || ev.magia_key;
    const n = Number(ev.rodadas_rest) || 0;
    const dica = ev.fim_da_rodada ? (t.magiaFimDaRodada || 'sai no fim da rodada')
      : n > 0 ? interpolate(t.magiaEvocando || '{nome} — {n}', { nome, n })
      : interpolate(t.magiaPronta || '{nome}', { nome });
    return (
      <BotaoEfeito key="evocando" icone={{ ti: iconeStatus('evocando') }}
        fracao={n > 0 ? fracaoRodadas(n, ev.rodadas_total) : 1} rodadas={n > 0 ? n : null}
        dica={(t.evocandoChip || 'Evocando') + ' ' + nome + ' · ' + dica}
        classeExtra="batalha-status-chip-evocando" abrirTip={abrirTip} fecharTip={fecharTip} />
    );
  })() : null;
  /* UM ÍCONE POR EFEITO (30/11/2026, usuário: "Está aparecendo ícones de
     perspicácia várias vezes, ao invés de usar o número com as rodadas"). Uma
     magia com vários efeitos (ou o mesmo status de várias fontes) grava várias
     entradas com o mesmo nome: viram UM ícone, com a maior duração restante.
     Clicar remove todas as entradas do grupo. */
  const grupos = [];
  lista.forEach((s) => {
    const chave = (s && s.nome) || (s && s.id) || '';
    const g = grupos.find((x) => x.chave === chave);
    if (g) g.itens.push(s); else grupos.push({ chave, itens: [s] });
  });
  const chips = [chipEvocando, ...grupos.map(({ chave, itens }, idx) => {
    const s = itens.reduce((a, b) => (b.rodadas_rest == null || (a.rodadas_rest != null && b.rodadas_rest > a.rodadas_rest) ? b : a));
    // Só o nome no balão (30/11/2026, usuário: "Altere o tooltip do status,
    // apenas o nome do status"): as rodadas já estão sob o ícone.
    const dica = s.nome;
    return (
      <BotaoEfeito key={chave + '_' + idx}
        icone={iconeDoEfeito(s)} fracao={fracaoRodadas(s.rodadas_rest, s.rodadas_total)} dica={dica}
        rodadas={s.rodadas_rest == null ? null : Math.max(0, Number(s.rodadas_rest) || 0)}
        onClick={somenteLeitura ? undefined : () => { if (onRemover) onRemover(itens.length > 1 ? itens.map((x) => x.id) : s.id); }}
        abrirTip={abrirTip} fecharTip={fecharTip} />
    );
  })].filter(Boolean);
  /* NUMA LINHA SÓ (08/11/2026, usuário: "Os ícones de efeito acumulado do lado
     direito, tipo 'perspicácia' devem ficar inline, ao invés de um por linha").
     Soltos, cada ícone virava uma linha da coluna do card; numa faixa, eles
     ficam lado a lado e só quebram quando a largura acaba. */
  return chips.length ? <span className="batalha-efeitos">{chips}</span> : null;
}

/* ── CONFIGURAÇÕES DA BATALHA (30/11/2026) ─────────────────────────────────
   Usuário: "no trilho superior, Dado Virtual, Restaurar, Encerrar vão virar
   lista suspensa do menu 'Configurações'". Um botão do trilho que abre a
   lista solta, no padrão das listas do trilho de cima (só texto, sem ícone;
   ver FichaAtividadesMenu). `itens`: [{ chave, rotulo, onClick, desativado }]. */
function MenuConfigBatalha({ isEn, itens, disabled }) {
  const [menu, setMenu] = React.useState(null);
  const btnRef = React.useRef(null);
  React.useEffect(() => {
    if (!menu) return undefined;
    const fora = (e) => {
      if (btnRef.current && btnRef.current.contains(e.target)) return;
      if (!(e.target.closest && e.target.closest('.batalha-config-menu'))) setMenu(null);
    };
    const esc = (e) => { if (e.key === 'Escape') setMenu(null); };
    const fechar = () => setMenu(null);
    document.addEventListener('mousedown', fora);
    document.addEventListener('keydown', esc);
    window.addEventListener('resize', fechar);
    return () => {
      document.removeEventListener('mousedown', fora);
      document.removeEventListener('keydown', esc);
      window.removeEventListener('resize', fechar);
    };
  }, [menu]);
  const lista = (itens || []).filter(Boolean);
  const alternar = () => {
    if (menu) { setMenu(null); return; }
    const r = btnRef.current ? btnRef.current.getBoundingClientRect() : { left: 0, bottom: 0, width: 0 };
    setMenu({ left: r.left, bottom: r.bottom, width: r.width });
  };
  const LARG = 220;
  const esquerda = menu ? Math.max(8, Math.min(menu.left, window.innerWidth - LARG - 8)) : 0;
  return (
    <>
      <button type="button" ref={btnRef} className={'mc-acao' + (menu ? ' is-ativo' : '')} data-acao="configuracoes"
        aria-haspopup="menu" aria-expanded={!!menu} disabled={disabled || !lista.length} onClick={alternar}>
        <i className="ti ti-settings" aria-hidden="true" />
        <span className="mc-acao-rotulo">{isEn ? 'Settings' : 'Configurações'}</span>
        {/* A seta de lista suspensa, padrão do sistema (30/11/2026). */}
        <i className={'ti ti-chevron-down mc-navseta' + (menu ? ' is-aberta' : '')} aria-hidden="true" />
      </button>
      {menu && ReactDOM.createPortal(
        <div className="mc-ident-menu mc-ident-menu--solto mc-grupo-menu batalha-config-menu menestrel-ui" role="menu"
          aria-label={isEn ? 'Settings' : 'Configurações'}
          style={{ position: 'fixed', top: menu.bottom + 8, left: esquerda, width: 'auto', minWidth: Math.max(LARG, menu.width), zIndex: 60 }}>
          {lista.map((it) => (
            <button key={it.chave} type="button" role="menuitem" data-config={it.chave}
              className="mc-menu-item" disabled={!!it.desativado}
              onClick={() => { setMenu(null); it.onClick(); }}>
              <span>{it.rotulo}</span>
            </button>
          ))}
        </div>,
        document.getElementById('root') || document.body,
      )}
    </>
  );
}

/* ── EstadoDrop — botão de estado + dropdown via portal por fighter ── */
function EstadoDrop({ p, isEn, STATUS, onMudar, onEnvenenar, abrirTip, fecharTip,
                      montarias, onMontar, onDesmontar, comoNome = false, onRemover = null }) {
  const tb = tBat(isEn ? 'en' : 'pt'); // i18n-sync (Fase 3.3): este componente recebe o boolean
  const [aberto, setAberto] = React.useState(false);
  const btnRef = React.useRef(null);

  React.useEffect(() => {
    if (!aberto) return;
    // Usa setTimeout para registrar o listener só após o ciclo atual,
    // evitando que o click que abriu o dropdown o feche imediatamente.
    const id = setTimeout(() => {
      const fechar = (e) => {
        if (btnRef.current && !btnRef.current.contains(e.target)) setAberto(false);
      };
      document.addEventListener('click', fechar);
      // Guarda referência para cleanup
      btnRef.current._fecharDrop = fechar;
    }, 0);
    return () => {
      clearTimeout(id);
      if (btnRef.current && btnRef.current._fecharDrop) {
        document.removeEventListener('click', btnRef.current._fecharDrop);
        btnRef.current._fecharDrop = null;
      }
    };
  }, [aberto]);

  // "Ativo — mudar estado". Mesmo formato das barras de pool ("EF — editar"):
  // o estado atual primeiro, a ação depois.
  const nomeEstado = isEn ? STATUS[p.status || 'ativo'].en : STATUS[p.status || 'ativo'].pt;
  const rotuloEstado = `${nomeEstado} — ${tb.mudarEstado}`;

  return (
    <div className="estado-drop-wrap" ref={btnRef}>
      {/* Só ícone, como os outros da fileira (01/09/2026). O rótulo escrito e
          o chevron saíram; o ÍCONE continua dizendo o estado (check / zzz /
          caveira / porta) e a classe st-* continua colorindo por ele — verde
          ativo, azul desmaiado, vermelho morto. O que o texto dizia foi pro
          tooltip, que agora nomeia o estado ATUAL além da ação: sem isso o
          Mestre perderia a leitura, já que o botão era o único lugar do card
          que escrevia o estado por extenso. */}
      {/* O NOME É O BOTÃO (11/11/2026, usuário: "o ícone de mudar estado vai
          sair, ao clicar no nome do personagem é que o mestre irá selecionar o
          estado. E o ícone do estado ficará do lado do nome dele"). */}
      {comoNome ? (
        <button type="button"
          className={'batalha-fighter-nome batalha-nome-estado st-' + (p.status || 'ativo')}
          aria-expanded={aberto} aria-haspopup="true"
          onClick={() => { fecharTip(); setAberto((v) => !v); }}
          onMouseEnter={(e) => abrirTip(e, rotuloEstado)}
          onMouseLeave={fecharTip}
          aria-label={p.nome + ' — ' + rotuloEstado}>
          {p.nome}
          <i className={'ti batalha-nome-estado-ic ' + iconeStatus(p.status || 'ativo')} aria-hidden="true" />
        </button>
      ) : (
      <button
        className={'btn-ghost btn-sm estado batalha-menu-acao-ic st-' + (p.status || 'ativo')}
        data-on="true"
        onClick={() => { fecharTip(); setAberto((v) => !v); }}
        onMouseEnter={(e) => abrirTip(e, rotuloEstado)}
        onMouseLeave={fecharTip}
        aria-label={rotuloEstado}>
        <i className={'ti ' + iconeStatus(p.status || 'ativo')} aria-hidden="true" />
      </button>
      )}
      {/* Só ícone no menu também (01/09/2026): é uma fileira de círculos, e o
          nome de cada estado vive no tooltip/aria-label. Sem texto o dropdown
          deixa de ser uma lista alta e vira uma tira do tamanho da própria
          fileira de botões. */}
      {aberto && (
        <EstadoDropPortal anchorRef={btnRef} onClose={() => setAberto(false)} aEsquerda={comoNome}>
          {Object.keys(STATUS).map((k) => {
            const ativo = (p.status || 'ativo') === k;
            const nome = isEn ? STATUS[k].en : STATUS[k].pt;
            return (
              <button key={k} className={'batalha-estado-drop-item' + (ativo ? ' on' : '')}
                onClick={() => { fecharTip(); onMudar(k); setAberto(false); }}
                aria-label={nome}
                onMouseEnter={(e) => abrirTip(e, nome)}
                onMouseLeave={fecharTip}>
                <i className={'ti ' + iconeStatus(k)} aria-hidden="true" />
              </button>
            );
          })}
          {/* A régua que separava os 4 estados do Envenenado saiu em
              01/09/2026: Envenenar é mais um item da mesma lista de coisas
              que o Mestre aplica ao combatente, não uma seção à parte. */}
          {/* Sangrando e Caído entram na mesma fileira (13/09/2026); os três
              abrem o mesmo modal, com o tipo escolhido. */}
          {[['veneno', 'envenenado', tb.envenenado, 'poison'],
            ['sangramento', 'sangrando', tb.sangrando, 'sangra'],
            ['caido', 'caido', tb.caido, 'caido'],
            ['ferido', 'ferido', tb.ferido, 'ferido'],
            ['distraido', 'distraido', tb.distraido, 'distraido']].map(([tipo, ic, nome, cls]) => (
            <button key={tipo} className={'batalha-estado-drop-item ' + cls}
              onClick={() => { fecharTip(); onEnvenenar(tipo); setAberto(false); }}
              aria-label={nome}
              onMouseEnter={(e) => abrirTip(e, nome)}
              onMouseLeave={fecharTip}>
              <i className={'ti ' + iconeStatus(ic)} aria-hidden="true" />
            </button>
          ))}
          {/* MONTARIA (12/09/2026). Um botão por cavalo disponível, na mesma
              fileira de ícones — o padrão que o menu já era. Montado, o botão
              vira "desmontar" e é só um.

              Só aparece quando há montaria na batalha: sem cavalo no tabuleiro
              não há o que oferecer, e um botão morto confunde. */}
          {p.montaria ? (
            <button className="batalha-estado-drop-item montaria on"
              onClick={() => { fecharTip(); onDesmontar && onDesmontar(); setAberto(false); }}
              aria-label={(isEn ? 'Dismount from ' : 'Desmontar de ') + p.montaria.nome}
              onMouseEnter={(e) => abrirTip(e, (isEn ? 'Dismount from ' : 'Desmontar de ') + p.montaria.nome)}
              onMouseLeave={fecharTip}>
              <i className="ti ti-horse-toy" aria-hidden="true" />
            </button>
          ) : (montarias || []).map((m) => (
            <button key={m.inst_id} className="batalha-estado-drop-item montaria"
              onClick={() => { fecharTip(); onMontar && onMontar(m); setAberto(false); }}
              aria-label={(isEn ? 'Mount ' : 'Montar em ') + m.nome}
              onMouseEnter={(e) => abrirTip(e, (isEn ? 'Mount ' : 'Montar em ') + m.nome)}
              onMouseLeave={fecharTip}>
              <i className="ti ti-horse-toy" aria-hidden="true" />
            </button>
          ))}
          {/* TIRAR DO CAMPO (29/11/2026): o último da fileira, só para o Mestre. */}
          {onRemover && (
            <button className="batalha-estado-drop-item remover"
              onClick={() => { fecharTip(); setAberto(false); onRemover(); }}
              aria-label={isEn ? 'Remove from the battlefield' : 'Retirar do campo de batalha'}
              onMouseEnter={(e) => abrirTip(e, isEn ? 'Remove from the battlefield' : 'Retirar do campo de batalha')}
              onMouseLeave={fecharTip}>
              <i className="ti ti-trash" aria-hidden="true" />
            </button>
          )}
        </EstadoDropPortal>
      )}
    </div>
  );
}

/* ── Quem ainda pode ser ATACADO ──────────────────────────────────
   Regra confirmada em 01/09/2026: só o morto sai da lista de alvos.
   Desmaiado continua alvejável (golpe de misericórdia) e desistiu também
   — largar a luta não dá imunidade.

   NÃO confundir com proximoAtivo, logo abaixo: apanhar e AGIR são coisas
   diferentes. Quem desmaiou ou desistiu vira alvo, mas não ganha a vez. */
function podeSerAtacado(p) {
  // Reforço ainda chegando (ehReforco) não está em cena — 29/09/2026.
  return !!p && p.status !== 'morto' && p.status !== STATUS_CHEGANDO;
}

/* ── próximo participante ATIVO na ordem de iniciativa ────────── */
function proximoAtivo(parts, fromOrdem) {
  /* Pula quem está sem ações (FC "caído por N rodadas") — o status expira no
     decremento de Nova Rodada, então ninguém fica preso pra sempre.

     E pula quem está CANALIZANDO uma magia (11/09/2026): Meteoros prende o
     conjurador 5 rodadas e a vez dele passa sozinha. O contador desce em
     processarViradaDeRodada, então também aqui ninguém fica preso pra sempre.
     Sem este pulo, a vez PARAVA nele e a batalha travava — ele não tem ação
     pra gastar e nada faria o turno andar. */
  /* E pula a MONTARIA EM USO (14/09/2026): montado é combatente único, a vez
     é do cavaleiro. */
  return [...parts].sort((a, b) => a.ordem - b.ordem)
    .find((p) => p.ordem > fromOrdem && p.status === 'ativo'
      && !statusTemEfeito(p, 'sem_acoes') && !evocacaoPrendeAcao(p)
      && !ehMontariaEmUso(p, parts)) || null;
}

/* ── Ataques disponíveis para o ator ──────────────────────────── */
/* PJ: usa gerarAtaques mas só mantém ARMAS reais (com slug em itens). */
/*     Magias com dano vêm separadas via magiasOfensivasDoAtor.        */
/* Criatura: 1 ataque implícito (dano_l/m/p + dano_25/50/75/100).      */
function ataquesDoAtor(ator, catalogos) {
  if (!ator || !catalogos) return [];
  if (ator.tipo === 'pj') {
    const pj = catalogos.pjById[ator.ref_id];
    if (!pj) return [];
    // Condições do SNAPSHOT (evoluem em combate — itens etc.), com fallback
    // pro estado_atual da ficha em snapshots legados sem `condicoes`.
    const ficha = calcularFicha(pj, catalogos.catalogoBySlug, ator.condicoes || pj.estado_atual?.condicoes, undefined, ator.subraca);
    let lista = [];
    try {
      lista = gerarAtaques(pj, catalogos.catalogoBySlug, catalogos.magiasByKey, ficha.atributos) || [];
    } catch (e) {
      console.error('[batalha] gerarAtaques falhou:', e);
    }
    // ESPELHO DA FICHA (Arsenal, 11-ficha/ficha.jsx — regra confirmada com o
    // usuário: "na batalha, os valores devem respeitar o que aparece na ficha"):
    //   L/M/P efetivos = o que gerarAtaques já devolve (catálogo + o atributo
    //     de `ajuste_atributo` da arma), passado adiante SEM MEXER; o bônus de
    //     grupo fica separado em bonus_ga e é somado por colunaAtaque — total
    //     idêntico ao `ap(v) = v + bonusGA` que a Ficha exibe;
    //   dano base dos tiers = dano100 da Ficha = dano da arma + Força +
    //     bônus de Sagração do item (it.bonus, via gerarAtaques).
    //
    // NÃO somar Agilidade aqui: gerarAtaques (01-core/inventario-helpers) JÁ
    // aplicou o atributo de ajuste da arma em dano_l/m/p. Somar de novo
    // inflava toda coluna em +AGI acima da Ficha — e em arma de ajuste
    // PER/FOR (28 das 75 do catálogo) somava Agilidade por cima do atributo
    // errado. Coberto por arsenal-espelho.test.js.
    const forca = (ficha.atributos && ficha.atributos.forca) || 0;
    /* Arma de duas mãos UMA vez só (14/09/2026): gerarAtaques a duplica no
       slot oposto para a tabela da ficha, mas no seletor da batalha ela
       aparecia repetida. Duas armas de uma mão iguais continuam duas. */
    const duasMaosVistas = new Set();
    return lista
      .filter((a) => a && a.dano != null && a.slug && catalogos.catalogoBySlug[a.slug])
      .filter((a) => {
        const cat = catalogos.catalogoBySlug[a.slug];
        if (typeof getMaosRequeridas !== 'function' || getMaosRequeridas(cat, pj.raca) !== 2) return true;
        if (duasMaosVistas.has(a.slug)) return false;
        duasMaosVistas.add(a.slug);
        return true;
      })
      .map((a) => {
        const arma = catalogos.catalogoBySlug[a.slug];
        const grupoSigla = arma && arma.grupo_armas ? arma.grupo_armas : null;
        const bonus = (typeof bonusGrupoArma === 'function')
          ? (bonusGrupoArma(grupoSigla, pj.grupos_armas || {}) || 0) : 0;
        /* Bônus de SAGRAÇÃO da arma (15/09/2026): mora na instância do item
           (it.bonus, 0/1/3/5/7/9) e o Mestre ajusta no modal do item. Entra no
           dano100, a base de todos os tiers.

           Até esta data vinha de estado_atual.bonusArmas[slug] — por slug, sem
           editor desde 11/09/2026. Os 6 valores vivos (Eco +5 cajado, Nihil +5
           punhal e arco, Yuldrous +5 marreta, Galadar +3 maça e clava) foram
           para os itens: scripts/sql/bonus-item-sagracao-2026-09-15.sql. */
        const bonusArma = Number(a.bonus) || 0;
        // grupo_sigla ANEXADO ao ataque: tipoCriticoDoGrupo (AcaoPanel) lê
        // arma.grupo_sigla pra escolher a tabela de crítico (CORTE/
        // PERFURACAO/ESMAGAMENTO/DESARMADO). O objeto vindo de gerarAtaques
        // não carrega o grupo (a Ficha também rebusca no catálogo), então
        // sem esta linha TODO crítico caía em DESARMADO — espada dava
        // narrativa de chute/soco.
        return {
          ...a,   // dano_l/m/p vêm prontos de gerarAtaques — ver comentário acima
          dano: (a.dano || 0) + forca + bonusArma,   // dano100 da Ficha
          bonus_ga: bonus, grupo_sigla: grupoSigla, fonte: 'arma',
        };
      });
  }
  const c = criaturaDoAtor(ator, catalogos);
  if (!c) return [];
  /* O ALCANCE DA ARMA DA CRIATURA (08/11/2026): o corpo a corpo de 2 casas
     vale para corte e esmagamento (alcanceDaAcao, tabuleiro.jsx), e o ataque
     da criatura não dizia nem o alcance nem o grupo — caía sempre em 1. Vêm da
     primeira arma do equipamento, a mesma que dá nome ao Ataque. Em
     `grupo_armas`, NÃO em grupo_sigla: este decide a tabela de crítico e as
     técnicas permitidas, e mudá-los na criatura é outra conversa. */
  const _F = (typeof CriaturaFormulas !== 'undefined' && CriaturaFormulas) || window.CriaturaFormulas || null;
  const todas = _F && _F.ataquesDaCriatura ? _F.ataquesDaCriatura(c, catalogos.catalogoBySlug) : [];
  const primeira = todas[0] || null;
  /* A primeira continua lendo as COLUNAS da criatura (o Ataque do bestiário,
     que o Mestre pode ter ajustado à mão). */
  const principal = {
    nome: c.ataque || (ator.nome + ' ataque'),
    dano_l: c.dano_l, dano_m: c.dano_m, dano_p: c.dano_p,
    dano_25: c.dano_25, dano_50: c.dano_50, dano_75: c.dano_75, dano_100: c.dano_100,
    bonus_ga: 0, fonte: 'criatura',
    ...(primeira && primeira.slug ? { slug: primeira.slug, alcance: primeira.alcance, grupo_armas: primeira.grupo_armas } : {}),
  };
  /* TODAS AS ARMAS DA CRIATURA (10/11/2026, usuário: "Porque ao iniciar uma
     batalha com Dradenar, só aparece uma arma [...]? No catálogo ele tem mais
     ataques"). As outras armas equipadas entram com as colunas e o dano que
     o catálogo calcula para cada uma (ataquesDaCriatura, a mesma conta do
     editor). Só vale para armas de verdade (com slug); sem equipamento, fica
     o Ataque único de sempre. */
  const outras = todas.slice(1).filter((a) => a && a.slug).map((a) => ({
    nome: a.nome, slug: a.slug,
    dano_l: a.dano_l, dano_m: a.dano_m, dano_p: a.dano_p,
    dano_25: a.dano_25, dano_50: a.dano_50, dano_75: a.dano_75, dano_100: a.dano_100,
    bonus_ga: 0, fonte: 'criatura', alcance: a.alcance, grupo_armas: a.grupo_armas,
  }));
  return [principal, ...outras];
}

/* ── Texto do resultado de um golpe (arma ou magia) para a mesa ─────────
   "Porque o ataque com chicote deu essa mensagem e não deu dano? '… →
    Rotineiro'" (usuário, 13/09/2026). Rotineiro e Falha Crítica são ERRO na
   Tabela de Resolução (RESULTADOS_ACAO.erra), e a mensagem só dizia o nome.
   Acerto que não passou dano também ficava mudo. Um texto só para Mestre e
   Jogador — eram quatro cópias da mesma concatenação. */
/* Frase reescrita em 14/09/2026, a pedido do usuário: de "Lirael Vel'Thalas
   atacou Lobo Adulto com Arco Élfico → Absurdo (35 de dano). Você provoca uma
   perfuração na perna do oponente, ele terá -4 por 1 dia. (12 EF)" para
   "Lirael atacou Lobo Adulto com Arco Élfico e causou 35 de dano. Você provoca
   uma perfuração na perna do oponente com 12 de dano adicional, ele terá -4
   por 1 dia." O nome do resultado (Absurdo, Rotineiro) saiu; o erro continua
   dito. */
/* ONDE o dano caiu (27/09/2026): "Vampiro atacou Haalin com presas e causou
   25 de dano na energia física." `onde` = { eh, ef } que o alvo perdeu no
   golpe (antes − depois de aplicarGolpeEmAlvo). Sem `onde`, a frase de antes. */
function textoResultadoGolpe(resultado, dano, onde) {
  if (!resultado) return '';
  if (resultado.erra) return ' e errou';
  if (!(Number(dano) > 0)) return ' e acertou, sem causar dano';
  if (!onde) return ` e causou ${dano} de dano`;
  const eh = Math.max(0, Number(onde.eh) || 0), ef = Math.max(0, Number(onde.ef) || 0);
  if (eh > 0 && ef > 0) return ` e causou ${dano} de dano (${eh} na energia heroica e ${ef} na energia física)`;
  if (ef > 0) return ` e causou ${dano} de dano na energia física`;
  if (eh > 0) return ` e causou ${dano} de dano na energia heroica`;
  return ' e acertou, mas a armadura segurou o golpe';
}

// O nome no log: SEMPRE o primeiro, também de criatura (27/09/2026 — "Lobo
// Adulto" vira "Lobo"). Era só dos PJs.
function nomeCurtoNaMesa(p) {
  return primeiroNome(p && p.nome);
}

/* O nome do golpe em minúsculas ("com garras", "com presas" — 27/09/2026). O
   ataque genérico da criatura sem nome ("Lobo Adulto ataque") não entra: a
   frase fica "Lobo atacou Lirael e errou". */
function nomeDoGolpeNaFrase(acaoNome, ator) {
  const n = String(acaoNome || '').trim();
  if (!n) return '';
  const generico = ator && ator.nome && n.toLowerCase() === (String(ator.nome) + ' ataque').toLowerCase();
  if (generico || / ataque$/i.test(n)) return '';
  return n.toLocaleLowerCase('pt-BR');
}

/* ── O RESUMO DA ÚLTIMA RODADA (11/11/2026) ────────────────────────────
   Usuário: "Vamos adicionar no card da direita do personagem, abaixo do
   último botão, um resumo da última rodada do personagem." Lê o log da
   batalha: as entradas em que ELE é o autor, na rodada mais recente em que
   agiu. Uma linha por coisa feita — o quê, em quem, e o que deu. Casa por
   instância quando a entrada tem (dois orcs têm o mesmo ref_id); nas antigas,
   por tipo + ref_id + nome, como ultimoAtacanteDe. */
function autorDaEntrada(e, p) {
  if (!e || !p) return false;
  if (e.autor_inst_id && p.inst_id) return e.autor_inst_id === p.inst_id;
  return e.autor_tipo === p.tipo && String(e.autor_ref_id) === String(p.ref_id)
    && (!e.autor_nome || !p.nome || e.autor_nome === p.nome);
}
function resumoDaUltimaRodada(p, log, isEn = false) {
  const minhas = (Array.isArray(log) ? log : []).filter((e) => e && e.acao !== 'sistema' && autorDaEntrada(e, p));
  if (!minhas.length) return null;
  const rodada = Math.max(...minhas.map((e) => Number(e.rodada) || 0));
  const linhas = minhas.filter((e) => (Number(e.rodada) || 0) === rodada).map((e) => {
    const alvo = e.alvo_nome && e.alvo_nome !== e.autor_nome ? e.alvo_nome : null;
    const extras = Array.isArray(e.alvos_extras_nomes) && e.alvos_extras_nomes.length ? e.alvos_extras_nomes : [];
    const emQuem = [alvo, ...extras].filter(Boolean).join(', ') || null;
    const danoTxt = Number(e.dano) > 0 ? (isEn ? `${e.dano} damage` : `${e.dano} de dano`) : null;
    const resultado = e.resultado_nome || null;
    if (e.acao === 'arma' || e.acao === 'magia') {
      if (e.fase_evocacao === 'iniciou') {
        return { icone: 'ti-hourglass', acao: e.arma_nome, alvo: emQuem, resultado: isEn ? 'Started casting' : 'Começou a evocar' };
      }
      return { icone: e.acao === 'magia' ? 'ti-comet' : 'ti-sword', acao: e.arma_nome || e.tecnica_nome, alvo: emQuem,
        resultado: [resultado, danoTxt].filter(Boolean).join(' · ') || null, critico: !!e.critico };
    }
    if (e.acao === 'apoio') {
      const fase = e.fase_evocacao === 'iniciou' ? (isEn ? 'Started casting' : 'Começou a evocar')
        : e.resistiu ? (isEn ? 'Resisted' : 'Resistiu') : null;
      return { icone: 'ti-sparkles', acao: e.arma_nome, alvo: emQuem, resultado: fase };
    }
    if (e.acao === 'teste') {
      const nome = e.tipo_teste === 'resistencia'
        ? (isEn ? 'Resistance test' : 'Teste de resistência') + (e.resistencia_de ? ' · ' + e.resistencia_de : '') : e.nome;
      const res = e.tipo_teste === 'resistencia'
        ? (e.resultado === 'resistiu' ? (isEn ? 'Resisted' : 'Resistiu')
          : e.aceitou ? (isEn ? 'Did not roll' : 'Não rolou')
          : e.resultado === 'falhou' ? (isEn ? 'Did not resist' : 'Não resistiu') : null)
        : (e.passou === true ? (isEn ? 'Passed' : 'Passou') : e.passou === false ? (isEn ? 'Failed' : 'Falhou') : resultado);
      return { icone: 'ti-icosahedron', acao: nome, alvo: null, resultado: res, critico: !!e.critico };
    }
    if (e.acao === 'item') {
      return { icone: 'ti-flask', acao: e.item_nome, alvo: null, resultado: Number(e.quantidade) > 1 ? '×' + e.quantidade : null };
    }
    if (e.acao === 'saquear') {
      return { icone: 'ti-backpack', acao: isEn ? 'Loot' : 'Saque', alvo: emQuem, resultado: null };
    }
    if (e.acao === 'pendente') return { icone: 'ti-hourglass', acao: e.arma_nome, alvo: emQuem, resultado: isEn ? 'Casting' : 'Evocando' };
    if (e.acao === 'perdeu') return { icone: 'ti-hourglass-off', acao: e.arma_nome, alvo: null, resultado: isEn ? 'Lost the target' : 'Perdeu o alvo' };
    if (e.acao === 'quebrou') return { icone: 'ti-hourglass-off', acao: e.arma_nome, alvo: null, resultado: isEn ? 'Casting broken' : 'Evocação quebrada' };
    return null;
  }).filter((l) => l && l.acao);
  return linhas.length ? { rodada, linhas } : null;
}
function ResumoUltimaRodada({ p, log, isEn }) {
  const r = resumoDaUltimaRodada(p, log, isEn);
  if (!r) return null;
  return (
    <section className="batalha-resumo-rodada" aria-label={isEn ? 'Last round' : 'Última rodada'}>
      <h4 className="mn-rotulo batalha-resumo-cab">{isEn ? `Last round · ${r.rodada}` : `Última rodada · ${r.rodada}`}</h4>
      <ul className="batalha-resumo-lista">
        {r.linhas.map((l, k) => (
          <li key={k} className="batalha-resumo-linha">
            <i className={'ti ' + l.icone} aria-hidden="true" />
            <span className="batalha-resumo-o-que">
              <b>{l.acao}</b>{l.alvo && <span className="batalha-resumo-alvo">{(isEn ? ' on ' : ' em ') + l.alvo}</span>}
            </span>
            {l.resultado && <span className={'batalha-resumo-res' + (l.critico ? ' is-critico' : '')}>{l.resultado}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

function textoGolpeNaMesa({ ator, alvoNome, acaoNome, tipo, resultado, dano, alvosExtras, msgCritico, ondeDano }) {
  const quem = nomeCurtoNaMesa(ator);
  const alvo = primeiroNome(alvoNome);
  let texto;
  if (tipo === 'magia') {
    texto = `${quem} conjurou ${acaoNome} em ${alvo}`;
  } else {
    const golpe = nomeDoGolpeNaFrase(acaoNome, ator);
    texto = golpe ? `${quem} atacou ${alvo} com ${golpe}` : `${quem} atacou ${alvo}`;
  }
  texto += textoResultadoGolpe(resultado, dano, ondeDano);
  // Golpe Giratório: o mesmo giro alcançou mais gente. O dano de cada um é
  // resolvido contra a defesa DELE (ver aplicarGolpeEmAlvo), por isso o texto
  // não repete o número do alvo principal.
  if (tipo !== 'magia' && alvosExtras && alvosExtras.length) texto += `, e também atingiu ${alvosExtras.map(primeiroNome).join(', ')}`;
  texto += '.';
  if (msgCritico) texto += ` ${msgCritico}`;
  return texto;
}

/* ── O eco local da rolagem do JOGADOR (13/09/2026) ─────────────────────
   A tela do jogador mostra a rolagem por um eco (`rolagemOtimista`) até o
   banco confirmar o MESMO valor (ecoDepoisDoSnapshot). Atacar antes dessa
   confirmação grava a rolagem já limpa: o banco nunca mostra o valor rolado,
   o eco nunca casa e fica para sempre — o painel reabria "Já rolou" com o
   dado velho, e o segundo ataque saía com o d20 do primeiro (batalha 96, os
   dois golpes do Victor com d20 12 e depois 8).

   ecoAoGravar: a gravação que zera a MINHA rolagem (rolagem_pendente: null,
   por comMinhaRolagem) zera o eco junto — para null, não undefined, para a
   tela não voltar a ler a rolagem velha enquanto o snapshot não chega. */
function ecoAoGravar(eco, participantesGravados, eu) {
  const minha = eu && (participantesGravados || []).find((p) => mesmoParticipante(p, eu));
  if (minha && Object.prototype.hasOwnProperty.call(minha, 'rolagem_pendente') && minha.rolagem_pendente == null) {
    return null;
  }
  return eco;
}
/* ── Assinatura do ator no momento da rolagem (13/09/2026) ─────────────
   "Resultado do ataque anterior está influenciando o novo ataque." (usuário)
   — o Adrian atacou duas vezes com o MESMO d20 13 em 7 segundos. A rolagem
   já aplicada voltava como "Já rolou" (snapshot atrasado chegando depois do
   novo) e o segundo ataque a reaproveitava.
   A rolagem guarda o estado de ação do ator quando o dado caiu; ao
   restaurar, se o ator já gastou alguma ação desde então, a rolagem é de uma
   ação que JÁ ACONTECEU — é descartada. */
function assinaturaDaRolagem(ator) {
  if (!ator) return null;
  return [ator.pa_rest || 0, ator.pa_tecnica_rest || 0, ator.pa_ataque_extra || 0,
    ator.tecnica_livre_usada ? 1 : 0, (ator.evocando && ator.evocando.magia_key) || ''].join('|');
}

/* ── Base da mescla quando a gravação ZERA a minha rolagem (13/09/2026) ──
   "Resultado do ataque anterior está influenciando o novo ataque." A mescla
   do banco só grava o campo que a tela MUDOU em relação à base. Rolar e
   aplicar saem do mesmo render: a base ainda tem `rolagem_pendente: null`
   (o snapshot com o dado não chegou), a gravação que aplica também manda
   null — "não mudou" — e o banco ficava com o dado já usado. Com a ação
   automática logo depois do dado isso passou a ser o caso comum.
   Zerar é sempre intencional (comMinhaRolagem(…, null)): a base leva uma
   marca diferente de null para o banco ver a mudança e gravar. */
function baseQueZeraMinhaRolagem(base, novo, eu) {
  const minha = eu && (novo || []).find((p) => mesmoParticipante(p, eu));
  if (!minha || !Object.prototype.hasOwnProperty.call(minha, 'rolagem_pendente')
    || minha.rolagem_pendente != null) return base;
  return (base || []).map((p) => (mesmoParticipante(p, eu)
    ? { ...p, rolagem_pendente: { zerando: true } } : p));
}

function ecoDepoisDoSnapshot(eco, persistidaJson) {
  return eco !== undefined && JSON.stringify(eco ?? null) === persistidaJson ? undefined : eco;
}

/* ── Sigla de armadura normalizada (L/M/P) ──────────────────────────────────
   Aceita o que o banco tiver e devolve sempre uma sigla que `colunaAtaque`
   entende. 'T' (couro/tecido de armaduras antigas do catálogo de itens) é
   preservado — colunaAtaque já o trata como L, mesma regra do parser da
   defesa do PJ (/^([TLMP])(-?\d+)$/). Qualquer outra coisa vira 'L'. */
function siglaArmadura(valor) {
  const s = String(valor || '').trim().toUpperCase();
  return (s === 'M' || s === 'P' || s === 'T') ? s : 'L';
}

/* ── Coluna de Ação do ataque: dano_categoria_alvo + bônus − valor_defesa ──── */
function colunaAtaque(arma, alvo) {
  if (!arma || !alvo) return 0;
  const sigla = (alvo.defesa_sigla || 'L').toUpperCase();
  const campo = sigla === 'M' ? 'dano_m' : (sigla === 'P' ? 'dano_p' : 'dano_l');
  const base = arma[campo] != null ? arma[campo] : 0;
  const bonus = arma.bonus_ga || 0;
  return (base + bonus) - (alvo.defesa_valor || 0);
}

/* ── Dano final no tier do resultado da tabela ────────────────── */
function danoNoTier(arma, codigo) {
  if (!arma || !codigo || codigo === 'FC' || codigo === 'R') return 0;
  if (arma.fonte === 'criatura') {
    // Tiers 25/50/75% DERIVADOS do dano_100, não lidos de dano_25/50/75:
    // o formulário de criatura (13-diario, NovaCriatura) grava só dano_100,
    // então toda criatura criada pelo app tinha esses campos NULL e causava
    // 0 de dano em Fraco/Médio/Difícil mesmo com dano_100 > 0.
    // Derivar é seguro e não muda nada nos dados existentes: nas 185
    // criaturas com dano_100 > 0, as colunas batem com ceil(dano_100 × n/4)
    // em 185 — zero divergências. É a MESMA regra que o ramo de ARMA aplica
    // logo abaixo ("arredondamento SEMPRE pra cima").
    const d100 = arma.dano_100 || 0;
    if (codigo === 'F')  return Math.ceil(d100 / 4);
    if (codigo === 'M')  return Math.ceil(d100 / 2);
    if (codigo === 'D')  return Math.ceil((3 * d100) / 4);
    if (codigo === 'MD') return d100;
    // 125/150% com ceil, alinhados ao ramo de ARMA (30/08/2026). Estavam em
    // floor, então criatura tirava 1 a menos que PJ no mesmo crítico —
    // dano_100 33 dava 41/49 onde a arma equivalente dava 42/50. "Arredonda-
    // mento SEMPRE pra cima" agora vale para os seis tiers dos dois ramos.
    if (codigo === 'E')  return Math.ceil(d100 * 1.25);
    if (codigo === 'A')  return Math.ceil(d100 * 1.5);
    return 0;
  }
  const base = arma.dano || 0;
  if (arma.fonte === 'magia') {
    // Magia mantém o arredondamento antigo (floor): a Ficha não exibe tiers
    // de magia, então não há referência pra espelhar — decisão em aberto.
    if (codigo === 'F')  return Math.floor(base / 4);
    if (codigo === 'M')  return Math.floor(base / 2);
    if (codigo === 'D')  return Math.floor((3 * base) / 4);
    if (codigo === 'MD') return base;
    if (codigo === 'E')  return Math.floor(base * 1.25);
    if (codigo === 'A')  return Math.floor(base * 1.5);
    return 0;
  }
  // ARMA — espelho exato do Arsenal da Ficha (11-ficha): tiers 25/50/75%
  // são Math.ceil(dano100 × N/4) e 100% é o próprio dano100 ("Arredondamento
  // SEMPRE pra cima", regra confirmada). `base` aqui JÁ é o dano100 (dano da
  // arma + Força + Bônus manual, ver ataquesDoAtor). 125/150% seguem a mesma
  // regra do ceil (não existem na Ficha; são tiers só de combate).
  if (codigo === 'F')  return Math.ceil(base / 4);
  if (codigo === 'M')  return Math.ceil(base / 2);
  if (codigo === 'D')  return Math.ceil((3 * base) / 4);
  if (codigo === 'MD') return base;
  if (codigo === 'E')  return Math.ceil(base * 1.25);
  if (codigo === 'A')  return Math.ceil(base * 1.5);
  return 0;
}

/* ============================== Tabela de Críticos (Absurdo — segundo dado) ============================== */
/*
   Fonte: Config_-_CRITICOS.csv (5 tipos × 8 qualidades q0..q7).
   Texto (14/09/2026): o dano do crítico entra na primeira oração, "com N de
   dano adicional" — antes era "(N EF)" solto no fim da frase.

   Uso: quando o primeiro dado produz q=7 (Absurdo/cinza), o sistema pede
   um segundo dado. O resultado desse dado (q0..q7, resolvido via resolverAcao
   com a mesma coluna) é cruzado com o TIPO_CRITICO do grupo de arma
   para gerar o texto narrativo do efeito crítico.

   O segundo dado pode cair em q=0 (VERDE) ou q=7 (CINZA) normalmente —
   o texto do CSV já cobre os 8 resultados para cada tipo.

   Variáveis interpoladas nas mensagens:
     ${danos.d25}  → danoNoTier(arma, 'F')     (25%)
     ${danos.d50}  → danoNoTier(arma, 'M')     (50%)
     ${danos.d75}  → danoNoTier(arma, 'D')     (75%)
     ${danos.d100} → danoNoTier(arma, 'MD')    (100%)
     ${d125}       → danoNoTier(arma, 'E')     (125%)
     ${d150}       → danoNoTier(arma, 'A')     (150%)
     ${d175}       → Math.floor(dano_base * 1.75) (estimativa; sem tier oficial)
*/
const CRITICOS_TABELA = {
  CORTE: {
    0: 'Você provoca um corte na perna do oponente com ${danos.d25} de dano adicional, ele terá -4 na próxima rodada.',
    1: 'Você provoca um corte no ombro do oponente com ${danos.d50} de dano adicional, ele terá -4 por 1 dia.',
    2: 'Você provoca um corte na mão do oponente com ${danos.d50} de dano adicional, ele é desarmado.',
    3: 'Você provoca um corte no braço do oponente com ${danos.d75} de dano adicional, e o impede de atacar por 1 rodada.',
    4: 'Você provoca um corte nas costas do oponente com ${danos.d100} de dano adicional, e o impede de atacar por 2 rodadas.',
    5: 'Você provoca um corte no rosto do oponente com ${d125} de dano adicional, e o impede de atacar por 3 rodadas.',
    6: 'Você provoca um corte profundo no abdome do oponente com ${d150} de dano adicional, ele está fora de combate.',
    7: 'Você arranca a cabeça do oponente com ${d175} de dano adicional! Se ele pesar mais que o dobro do seu peso, ele apenas está fora de combate.',
  },
  PERFURACAO: {
    0: 'Você provoca uma perfuração no pé do oponente com ${danos.d25} de dano adicional, ele terá -4 na próxima rodada.',
    1: 'Você provoca uma perfuração na perna do oponente com ${danos.d50} de dano adicional, ele terá -4 por 1 dia.',
    2: 'Você provoca uma perfuração na mão do oponente com ${danos.d50} de dano adicional, ele é desarmado.',
    3: 'Você provoca uma perfuração no ombro do oponente com ${danos.d75} de dano adicional, e o impede de atacar por 1 rodada.',
    4: 'Você provoca uma perfuração no quadril do oponente com ${danos.d100} de dano adicional, e o impede de atacar por 2 rodadas.',
    5: 'Você provoca uma perfuração no abdome do oponente com ${d125} de dano adicional, e o impede de atacar por 3 rodadas.',
    6: 'Você provoca uma perfuração no peito do oponente com ${d150} de dano adicional, ele está fora de combate.',
    7: 'Você perfura a cabeça do oponente com ${d175} de dano adicional! Se ele pesar mais que o dobro do seu peso, ele apenas está fora de combate.',
  },
  ESMAGAMENTO: {
    0: 'Você provoca um esmagamento nas pernas do oponente com ${danos.d25} de dano adicional, ele terá -4 próxima rodada.',
    1: 'Você provoca um esmagamento no ombro com ${danos.d50} de dano adicional, ele terá -4 por 1 dia.',
    2: 'Você provoca um esmagamento na mão com ${danos.d50} de dano adicional, ele é derrubado.',
    3: 'Você provoca um esmagamento nos braços com ${danos.d75} de dano adicional, e o impede de atacar por 1 rodada.',
    4: 'Você provoca um esmagamento no abdome com ${danos.d100} de dano adicional, e o impede de atacar por 2 rodadas.',
    5: 'Você provoca um esmagamento nas costas com ${d125} de dano adicional, e o impede de atacar por 3 rodadas.',
    6: 'Você provoca um esmagamento no peito com ${d150} de dano adicional, ele está fora de combate.',
    7: 'Você esmaga a cabeça do oponente com ${d175} de dano adicional! Se ele pesar mais que o dobro do seu peso, ele apenas está fora de combate.',
  },
  MAGIA: {
    0: 'Você acerta as pernas do oponente com ${danos.d25} de dano adicional, ele terá -4 próxima rodada.',
    1: 'Você acerta as pernas do oponente com ${danos.d50} de dano adicional, ele terá -4 por 1 dia.',
    2: 'Você acerta os braços do oponente com ${danos.d50} de dano adicional, ele é desarmado.',
    3: 'Você acerta os braços do oponente com ${danos.d75} de dano adicional, e o impede de atacar por 1 rodada.',
    4: 'Você acerta o peito do oponente com ${danos.d100} de dano adicional, e o impede de atacar por 2 rodadas.',
    5: 'Você acerta o peito do oponente com ${d125} de dano adicional, e o impede de atacar por 3 rodadas.',
    6: 'Você acerta a cabeça do oponente com ${d150} de dano adicional, ele está fora de combate.',
    7: 'Você explode a cabeça do oponente com ${d175} de dano adicional! Se ele pesar mais que o dobro do seu peso, ele apenas está fora de combate.',
  },
  DESARMADO: {
    0: 'Você realiza um chute nas pernas do oponente com ${danos.d25} de dano adicional, ele terá -4 próxima rodada.',
    1: 'Você realiza um chute nas pernas do oponente com ${danos.d50} de dano adicional, ele terá -4 por 1 dia.',
    2: 'Você realiza um chute nos braços do oponente com ${danos.d50} de dano adicional, ele é desarmado.',
    3: 'Você realiza um chute nos braços do oponente com ${danos.d75} de dano adicional, e o impede de atacar por 1 rodada.',
    4: 'Você realiza um soco no peito do oponente com ${danos.d100} de dano adicional, e o impede de atacar por 2 rodadas.',
    5: 'Você realiza um soco no peito do oponente com ${d125} de dano adicional, e o impede de atacar por 3 rodadas.',
    6: 'Você realiza um soco na cabeça do oponente com ${d150} de dano adicional, ele está fora de combate.',
    7: 'Você afunda a cabeça do oponente com ${d175} de dano adicional! Se ele pesar mais que o dobro do seu peso, ele apenas está fora de combate.',
  },
};

// Mapeia sigla de grupo de arma → tipo de crítico do CSV.
// CD (Combate Desarmado) e CI (Combate de Imobilização) → DESARMADO.
// CL/CM/CP → CORTE. PL/PM/PP → PERFURACAO. EL/EM/EP → ESMAGAMENTO.
function tipoCriticoDoGrupo(sigla) {
  if (!sigla) return 'DESARMADO';
  const s = sigla.toUpperCase();
  if (s[0] === 'C' && (s === 'CD' || s === 'CI')) return 'DESARMADO';
  if (s[0] === 'C') return 'CORTE';
  if (s[0] === 'P') return 'PERFURACAO';
  if (s[0] === 'E') return 'ESMAGAMENTO';
  return 'DESARMADO';
}

// Interpola as variáveis ${danos.dXX} / ${d125} / ${d150} / ${d175} de uma
// mensagem de crítico com os valores reais de dano daquela arma.
function interpolarCritico(msg, arma) {
  if (!msg || !arma) return msg || '';
  // Criatura não tem `dano`: o 100% dela é dano_100 (ver danoNoTier). Lendo só
  // `dano`, o crítico q7 de toda criatura dizia "(0 EF)" (13/09/2026).
  const base = (arma.fonte === 'criatura' ? arma.dano_100 : arma.dano) || 0;
  const danos = {
    d25:  danoNoTier(arma, 'F'),
    d50:  danoNoTier(arma, 'M'),
    d75:  danoNoTier(arma, 'D'),
    d100: danoNoTier(arma, 'MD'),
  };
  const d125 = danoNoTier(arma, 'E');
  const d150 = danoNoTier(arma, 'A');
  const d175 = Math.ceil(base * 1.75);   // ceil: mesma regra "sempre pra cima" da Ficha
  return msg
    .replace(/\$\{danos\.d25\}/g,  String(danos.d25))
    .replace(/\$\{danos\.d50\}/g,  String(danos.d50))
    .replace(/\$\{danos\.d75\}/g,  String(danos.d75))
    .replace(/\$\{danos\.d100\}/g, String(danos.d100))
    .replace(/\$\{d125\}/g,        String(d125))
    .replace(/\$\{d150\}/g,        String(d150))
    .replace(/\$\{d175\}/g,        String(d175));
}

/* ============================== Tabela de FALHA CRÍTICA (Verde — segundo dado) ============================== */
/*
   Fonte: Config_-_CRITICOS.csv v2 (07/2026) — 5 tipos × 8 qualidades q0..q7.
   Uso: quando o PRIMEIRO dado produz q=0 (Falha Crítica/verde), o sistema pede
   um segundo dado (mesma coluna, resolverAcao). A consequência cai no PRÓPRIO
   ATACANTE. Lógica invertida do crítico: quanto MELHOR o segundo dado, mais
   branda a consequência (q0 = 100% de dano; q7 = nada).
   Regras confirmadas (07/2026, decisões do usuário):
     • Dano de autodano SEMPRE pula a EH → cascata AR→EF (aplicarDanoCascata
       com critico=true). Percentual sobre a força total do ataque, via
       danoNoTier (100%=MD, 75%=D, 50%=M, 25%=F — ceil arma / floor magia).
     • q1 "ações −7 por 1 mês": mecânico ATÉ O FIM DA BATALHA (mod_coluna −7,
       rodadas_rest null); o mês fora da batalha fica no log pro Mestre.
     • q2/q4 "perde N rodadas": mecânico (sem_acoes — auto-passe da vez).
     • q6 "velocidade −5": mecânico (mod_vb — iniciativa efetiva reordena na
       próxima rodada; o vb REAL do snapshot não muda).
   Tokens ${danos.dXX} interpolados por interpolarCritico (mesmos do crítico).
*/
const FALHA_CRITICA_TABELA = {
  CORTE: {
    0: 'Você escorrega e cai sobre sua própria arma, ela corta seu abdome. Você sofre ${danos.d100} de dano na EF e perde a próxima jogada.',
    1: 'Sua arma cai sobre sua perna e provoca um corte profundo. Suas ações têm -7 na próxima jogada e você sofre ${danos.d75} de dano na EF.',
    2: 'Você perde o equilíbrio e bate a cabeça. Você perde a próxima jogada e sofre ${danos.d50} de dano na EF.',
    3: 'Você torce seu tornozelo enquanto se preparava para atacar. Você sofre ${danos.d25} de dano na EF.',
    4: 'Um movimento precipitado faz com que você perca a próxima jogada.',
    5: 'Uma péssima escolha de posicionamento expõe suas vulnerabilidades. Sua defesa tem -5 até a sua próxima jogada.',
    6: 'Seu adversário desvia facilmente de seu golpe e agora ele tem uma vantagem sobre você. Sua velocidade tem -5 até a sua próxima jogada.',
    7: 'Apesar de errar o golpe, você mantêm firme sua posição sem nenhuma dificuldade.',
  },
  PERFURACAO: {
    0: 'Você escorrega para trás e sua arma perfura seus órgãos. Você sofre ${danos.d100} de dano na EF e perde a próxima jogada.',
    1: 'Ao girar o corpo você perfura suas próprias pernas com sua arma. Suas ações têm -7 na próxima jogada e você sofre ${danos.d75} de dano na EF.',
    2: 'Você perde o equilíbrio e bate a cabeça. Você perde a próxima jogada e sofre ${danos.d50} de dano na EF.',
    3: 'Você torce seu tornozelo enquanto se preparava para atacar. Você sofre ${danos.d25} de dano na EF.',
    4: 'Um movimento precipitado faz com que você perca a próxima jogada.',
    5: 'Uma péssima escolha de posicionamento expõe suas vulnerabilidades. Sua defesa tem -5 até a sua próxima jogada.',
    6: 'Seu adversário desvia facilmente de seu golpe e agora ele tem uma vantagem sobre você. Sua velocidade tem -5 até a sua próxima jogada.',
    7: 'Apesar de errar seu golpe, você mantêm firme sua posição sem nenhuma dificuldade.',
  },
  ESMAGAMENTO: {
    0: 'Você escorrega para o lado e sua arma cai sob sua cabeça. Você sofre ${danos.d100} de dano na EF e perde a próxima jogada.',
    1: 'Ao girar o corpo você esmaga seus próprios pés com sua arma. Suas ações têm -7 na próxima jogada e você sofre ${danos.d75} de dano na EF.',
    2: 'Você perde o equilíbrio e bate a cabeça. Você perde a próxima jogada e sofre ${danos.d50} de dano na EF.',
    3: 'Você torce seu tornozelo enquanto se preparava para atacar. Você sofre ${danos.d25} de dano na EF.',
    4: 'Um movimento precipitado faz com que você perca a próxima jogada.',
    5: 'Uma péssima escolha de posicionamento expõe suas vulnerabilidades. Sua defesa tem -5 até a sua próxima jogada.',
    6: 'Seu adversário desvia facilmente de seu golpe e agora ele tem uma vantagem sobre você. Sua velocidade tem -5 até a sua próxima jogada.',
    7: 'Apesar de errar seu golpe, você mantêm firme sua posição sem nenhuma dificuldade.',
  },
  MAGIA: {
    0: 'Você escorrega para trás e sua magia detona com todo seu potencial. Você sofre ${danos.d100} de dano na EF e perde a próxima jogada.',
    1: 'Sua magia é mal evocada e detona em seus braços. Suas ações têm -7 na próxima jogada e você sofre ${danos.d75} de dano na EF.',
    2: 'Você perde o equilíbrio e bate a cabeça. Você perde a próxima jogada e sofre ${danos.d50} de dano na EF.',
    3: 'Você torce seu tornozelo enquanto se preparava para evocar. Você sofre ${danos.d25} de dano na EF.',
    4: 'Um movimento precipitado faz com que você perca a próxima jogada.',
    5: 'Uma péssima escolha de posicionamento expõe suas vulnerabilidades. Sua defesa tem -5 até a sua próxima jogada.',
    6: 'Seu adversário desvia facilmente de sua magia e agora ele tem uma vantagem sobre você. Sua velocidade tem -5 até a sua próxima jogada.',
    7: 'Apesar de errar sua magia, você mantêm firme sua posição sem nenhuma dificuldade.',
  },
  DESARMADO: {
    0: 'Você escorrega e cai sobre a arma do inimigo, o golpe rasga seu abdome. Você sofre ${danos.d100} de dano na EF e perde a próxima jogada.',
    1: 'Seu chute atinge uma região resistente do adversário e quebra sua perna. Suas ações têm -7 na próxima jogada e você sofre ${danos.d75} de dano na EF.',
    2: 'Você perde o equilíbrio e bate a cabeça. Você perde a próxima jogada e sofre ${danos.d50} de dano na EF.',
    3: 'Você torce seu tornozelo enquanto se preparava para atacar. Você sofre ${danos.d25} de dano na EF.',
    4: 'Um movimento precipitado faz com que você perca a próxima jogada.',
    5: 'Uma péssima escolha de posicionamento expõe suas vulnerabilidades. Sua defesa tem -5 até a sua próxima jogada.',
    6: 'Seu adversário desvia facilmente de seu golpe e agora ele tem uma vantagem sobre você. Sua velocidade tem -5 até a sua próxima jogada.',
    7: 'Apesar de errar o golpe, você mantêm firme sua posição sem nenhuma dificuldade.',
  },
};

/* Mecânica por qualidade do segundo dado (uniforme entre tipos — só o texto
   narrativo da FALHA_CRITICA_TABELA varia). rodadas_rest null = até o fim da
   batalha (decrementarStatusTemp preserva; encerramento descarta o snapshot). */
/* SÓ A PRÓXIMA JOGADA (29/11/2026, usuário: "Falha crítica impede apenas a
   próxima jogada"). Todo efeito vale até a próxima vez de quem errou: rodadas
   1, que com pula_virada (aplicarFalhaCritica) é exatamente a vez seguinte.
   O q0 deixa de desmaiar: tira a próxima jogada, como o q2 e o q4. Era: −7 e
   defesa/velocidade −5 até o fim da batalha, q2 com 2 rodadas, q0 desmaio. */
const FC_EFEITOS = {
  0: { danoTier: 'MD', status: { id: 'fc_caido',  nome: 'Caído',         icone: '💫', rodadas_rest: 1, efeito: { tipo: 'sem_acoes' } } },   // ver FC_AUTODANO_FATOR: sai 1/3 do tier
  1: { danoTier: 'D',  status: { id: 'fc_acoes',  nome: 'Ações −7',      icone: '🤕', rodadas_rest: 1, efeito: { tipo: 'mod_coluna', valor: -7 } } },
  2: { danoTier: 'M',  status: { id: 'fc_caido',  nome: 'Caído',         icone: '💫', rodadas_rest: 1, efeito: { tipo: 'sem_acoes' } } },
  3: { danoTier: 'F' },
  4: {                 status: { id: 'fc_caido',  nome: 'Caído',         icone: '💫', rodadas_rest: 1, efeito: { tipo: 'sem_acoes' } } },
  5: {                 status: { id: 'fc_defesa', nome: 'Defesa −5',     icone: '🛡️', rodadas_rest: 1, efeito: { tipo: 'mod_defesa', valor: -5 } } },
  6: {                 status: { id: 'fc_veloc',  nome: 'Velocidade −5', icone: '🐌', rodadas_rest: 1, efeito: { tipo: 'mod_vb', valor: -5 } } },
  7: {},
};

/* ── AUTODANO PELA METADE (13/09/2026) ─────────────────────────────
   "Eu quero diminuir o dano que um personagem ou criatura pode aplicar em si
   mesmo na falha crítica, corte pelo menos pela metade" — decisão do usuário.

   O tier continua o mesmo (q0 = MD, q1 = D, q2 = M, q3 = F): o que cai é o
   número que sai dele. FLOOR e não ceil, porque "pelo menos pela metade" não
   admite arredondar para cima — ceil(7/2) = 4 passaria da metade. Um golpe de
   dano 1 no q3 vira 0, e está certo: é o tornozelo torcido.

   A MESMA conta alimenta o texto da tabela (interpolarFalhaCritica), senão a
   narrativa diria "sofre 10" e a EF perderia 5.

   UM TERÇO (06/11/2026): "Quero diminuir o auto-dano, os efeitos podem
   continuar" — usuário, escolhendo 33%. Os efeitos (desmaio, −7, rodadas
   perdidas, defesa e velocidade −5) não mudaram. O epsilon segura a conta
   de ponto flutuante: 6 × (1/3) tem que dar 2, não 1,999… → 1. */
const FC_AUTODANO_FATOR = 1 / 3;

function danoAutoinfligido(objDano, tier) {
  return Math.floor(danoNoTier(objDano, tier) * FC_AUTODANO_FATOR + 1e-9);
}

// interpolarCritico com os números do AUTODANO — só para FALHA_CRITICA_TABELA.
function interpolarFalhaCritica(msg, objDano) {
  if (!msg || !objDano) return msg || '';
  return msg
    .replace(/\$\{danos\.d25\}/g,  String(danoAutoinfligido(objDano, 'F')))
    .replace(/\$\{danos\.d50\}/g,  String(danoAutoinfligido(objDano, 'M')))
    .replace(/\$\{danos\.d75\}/g,  String(danoAutoinfligido(objDano, 'D')))
    .replace(/\$\{danos\.d100\}/g, String(danoAutoinfligido(objDano, 'MD')));
}

/* ── Helpers PUROS de efeito de status_temp (1ª leva mecânica) ────── */
// Soma os `valor` dos efeitos de um tipo ativos no participante.
function somaEfeitosStatus(p, tipo) {
  if (!p || !Array.isArray(p.status_temp)) return 0;
  return p.status_temp.reduce((s, st) => s + ((st.efeito && st.efeito.tipo === tipo) ? (st.efeito.valor || 0) : 0), 0);
}
// O participante tem algum efeito do tipo? (usado por sem_acoes, sem valor)
function statusTemEfeito(p, tipo) {
  return !!(p && Array.isArray(p.status_temp) && p.status_temp.some((st) => st.efeito && st.efeito.tipo === tipo));
}
/* Bloqueios de turno da Fase 2. Separados de propósito: Inibir Ataque e
   Intimidar tiram só o ATAQUE, Leitura de Batalha tira só as TÉCNICAS.
   Nenhum dos dois é `sem_acoes` (que tira tudo e faz o turno passar sozinho
   — esse é da Falha Crítica). */
function podeAtacarAgora(p)      { return !statusTemEfeito(p, 'sem_atacar') && !estaPreso(p); }
function podeUsarTecnicaAgora(p) { return !statusTemEfeito(p, 'sem_tecnicas') && !estaPreso(p); }
/* O ATAQUE ROTINEIRO ENCERRA A VEZ (30/11/2026, usuário: 'Sempre que um
   ataque tenha resultado "rotineiro", o combatente "encerra sua vez"
   automaticamente'). Zera o que sobrou da vez — ações, ataque extra e o
   movimento (o grátis de depois do ataque também) — e as redes de fim de vez
   passam a vez. */
function encerrarPorRotineiro(p) {
  if (!p) return p;
  return { ...p, pa_rest: 0, pa_ataque_extra: 0, movimentos_na_rodada: 2, moveu_na_rodada: true };
}
/* Preso (Prender, 30/11/2026): a única ação é o teste de Escapar. */
function estaPreso(p) { return statusTemEfeito(p, 'preso'); }
const ehHabilidadeEscapar = (h) => /^escapar$/i.test(String((h && (h.nome || h.key)) || '').trim());
/* A DIFICULDADE DE ESCAPAR É O ACERTO DE QUEM PRENDEU (30/11/2026, usuário:
   "A dificuldade é com base no acerto do gigante, ou seja, se ele tirou um
   resultado Difícil, o personagem tem que tirar um dado Difícil de escapar").
   O teste de Prender grava o resultado (q, 0–7) no status (escapar_q); o
   Escapar solta quem tira esse resultado ou melhor. Status antigo, sem o
   campo, pede Médio. */
function marcarDificuldadeDoPreso(p, resultado) {
  if (!p || !resultado || !Number.isFinite(Number(resultado.q)) || !estaPreso(p)) return p;
  return { ...p, status_temp: (p.status_temp || []).map((st) => (st.efeito && st.efeito.tipo === 'preso' && st.escapar_q == null
    ? { ...st, escapar_q: Number(resultado.q), escapar_nome: resultado.pt || null,
        nome: (st.nome || 'Prender') + (resultado.pt ? ' (' + resultado.pt + ')' : '') }
    : st)) };
}
function dificuldadeDeEscapar(p) {
  const st = ((p && p.status_temp) || []).find((s) => s.efeito && s.efeito.tipo === 'preso');
  if (!st) return null;
  const q = Number.isFinite(Number(st.escapar_q)) ? Number(st.escapar_q)
    : ((typeof D20_QUALIDADE_MINIMA === 'object' && D20_QUALIDADE_MINIMA.medio) || 3);
  return { q, nome: st.escapar_nome || (q === 3 ? 'Médio' : null) };
}
// O que o teste de Escapar faz no preso: tirou a dificuldade, solta (tira o status do Prender).
function soltarSeEscapou(p, nomeHab, qEscape) {
  if (!p || !estaPreso(p) || !/^escapar$/i.test(String(nomeHab || '').trim())) return p;
  const dif = dificuldadeDeEscapar(p);
  if (!(Number(qEscape) >= dif.q)) return p;
  return { ...p, status_temp: (p.status_temp || []).filter((st) => !(st.efeito && st.efeito.tipo === 'preso')) };
}
/* ══ MODO AUTOMÁTICO (08/11/2026) ═══════════════════════════════════════════
   Usuário: "Crie um 'modo automático' para o personagem durante a batalha."
   Decisões dele (08/11/2026): escolhe entre arma, magia e técnica; o sistema
   rola o d20; só o Mestre liga e desliga; vale para personagens e criaturas.

   Esta função só ESCOLHE — não grava nada. Quem executa é a mesa do Mestre:
   abre o mesmo AcaoPanel já com a escolha feita (prop `auto`), e ele rola o
   dado e aplica pelo caminho de sempre, com todas as regras do painel. Andar
   passa por moverNoTabuleiro, como um clique na grade.

   O alvo: o último que o atacou, inimigo ou aliado (ultimoAtacanteDe, pedido
   de 08/11/2026); sem ele, o inimigo mais perto (empate: o de menos EF).
   A ordem da escolha, contra esse alvo:
     1. a evocação que ficou pronta (o painel já abre nela);
     2. técnica de alvo 'inimigo', uma vez por vez, com o alvo ao alcance;
     3. magia de ataque com karma para pagar e o alvo ao alcance;
     4. a arma de mais dano que alcança o alvo;
     5. nada alcança: anda na direção dele, se ainda há movimento;
     6. senão, passa a vez.
   `tecnicasUsadas` = chaves já usadas nesta vez (a mesa guarda). Devolve
   { tipo: 'acao', aba, alvoId, armaSlug?, magiaKey?, tecKey? } |
   { tipo: 'mover', destino } | { tipo: 'passar', motivo }. */
/* O LADO QUE O MESTRE ESCOLHE (08/11/2026, usuário: "eu quero que alguns
   inimigos se ataquem. Eu quero que no modo automático eu diga de qual lado o
   combatente está"). `p.lado` ('aliados' | 'inimigos'), quando o Mestre
   escolheu, manda; sem ele, o lado da criação da batalha: personagens e os
   animais deles de um lado, criaturas do outro. */
function ladoNaBatalha(p) {
  if (p && (p.lado === 'aliados' || p.lado === 'inimigos')) return p.lado;
  return p && (p.tipo === 'pj' || p.dono_pj != null) ? 'aliados' : 'inimigos';
}
/* O último que atacou `ator` e ainda está na mesa (08/11/2026, usuário: "O
   modo automático deve priorizar o último combatente que lhe atacou, inimigo
   ou amigo"). Lê o log de trás para frente: ataque de arma ou magia em que o
   alvo é ele e o autor é outro. Casa por instância quando a entrada tem
   (desde 08/11/2026); nas antigas, por tipo + ref_id + nome. */
function ultimoAtacanteDe(ator, participantes, log) {
  if (!ator || !Array.isArray(log)) return null;
  const ehEle = (inst, tipo, ref, nome, p) => (inst ? inst === p.inst_id
    : (tipo === p.tipo && String(ref) === String(p.ref_id) && (!nome || nome === p.nome)));
  for (let k = log.length - 1; k >= 0; k--) {
    const e = log[k];
    if (!e || (e.acao !== 'arma' && e.acao !== 'magia')) continue;
    if (!ehEle(e.alvo_inst_id, e.alvo_tipo, e.alvo_ref_id, e.alvo_nome, ator)) continue;
    const autor = (participantes || []).find((p) => ehEle(e.autor_inst_id, e.autor_tipo, e.autor_ref_id, e.autor_nome, p));
    if (autor && !mesmoParticipante(autor, ator)) return autor;
  }
  return null;
}

/* A última ação de ataque do PRÓPRIO ator no log: 'arma', 'magia' ou null.
   Casa por instância quando a entrada tem; nas antigas, por tipo + ref_id + nome. */
function ultimaAcaoDeAtaque(ator, log) {
  if (!ator || !Array.isArray(log)) return null;
  for (let k = log.length - 1; k >= 0; k--) {
    const e = log[k];
    if (!e || (e.acao !== 'arma' && e.acao !== 'magia')) continue;
    const dele = e.autor_inst_id ? e.autor_inst_id === ator.inst_id
      : (e.autor_tipo === ator.tipo && String(e.autor_ref_id) === String(ator.ref_id)
        && (!e.autor_nome || e.autor_nome === ator.nome));
    if (dele) return e.acao;
  }
  return null;
}

/* ══ A CRIATURA SE MOVE NO AUTOMÁTICO (11/11/2026) ═══════════════════════════
   Usuário: "No modo automático, adicione a movimentação das criaturas. Atacar
   e se afastar, ou se afastar para lançar magias de longe ou usar arco e
   flecha." Dentro da regra do movimento (o 1º da rodada é grátis, o 2º custa
   1 PA), duas manobras:
     - RECUAR PARA ATIRAR: com um inimigo colado e uma ação de longe à mão
       (magia ou arma de alcance 3 ou mais), a criatura gasta o movimento
       grátis para se afastar — sem perder o alvo do alcance — e então ataca;
     - ATACAR E SE AFASTAR: se atacou sem ter se movido e ainda há inimigo
       perto, a vez NÃO passa no último PA: ela recua com o movimento grátis e
       aí a vez passa (mover sem PA já passa sozinho).
   Só criatura no automático; o minion preso ao líder não sai do lugar. */
const RECUO_AMEACA_CASAS = 3;        // inimigo a até 3 casas = perto demais
const ALCANCE_DE_LONGE = 3;          // ação de 3 casas ou mais é "de longe"
function movimentosFeitosAuto(p) {
  const n = Number(p && p.movimentos_na_rodada);
  if (Number.isFinite(n) && n > 0) return n;
  return (p && p.moveu_na_rodada) ? 1 : 0;
}
function inimigosNaMesa(ator, lista) {
  const lado = ladoNaBatalha(ator);
  return (lista || []).filter((p) => p && !mesmoParticipante(p, ator) && podeSerAtacado(p) && ladoNaBatalha(p) !== lado);
}
/* A casa do recuo: dentro do passo, a que fica MAIS LONGE do inimigo mais
   perto (empate: a de menos caminho). Com `alvo` e `alcance`, só serve casa
   de onde o alvo continua ao alcance. Null quando nenhuma casa melhora. */
function destinoDeRecuo(ator, lista, { alvo = null, alcance = null } = {}) {
  const T = (typeof window !== 'undefined' && window.MotorTabuleiro) || {};
  const mov = T.movimentoDisponivel || (typeof movimentoDisponivel === 'function' ? movimentoDisponivel : null);
  if (!ator || !T.validarMovimento || !T.distanciaEntre || !T.posValida || !mov || !T.posValida(ator.pos)) return null;
  const passo = mov(ator);
  if (!(passo > 0)) return null;
  const inimigos = inimigosNaMesa(ator, lista).filter((e) => T.posValida(e.pos));
  if (!inimigos.length) return null;
  const perto = (pos) => Math.min(...inimigos.map((e) => T.distanciaEntre({ pos }, e)));
  const agora = perto(ator.pos);
  let melhor = null;
  for (let dx = -passo; dx <= passo; dx++) {
    for (let dy = -passo; dy <= passo; dy++) {
      if (!dx && !dy) continue;
      const c = { x: ator.pos.x + dx, y: ator.pos.y + dy };
      if (!T.posValida(c)) continue;
      if (alvo && alcance != null && T.posValida(alvo.pos) && T.distanciaEntre({ pos: c }, alvo) > alcance) continue;
      const v = T.validarMovimento(ator, c, lista);
      if (!v || !v.ok) continue;
      const d = perto(c);
      const caminho = Math.abs(dx) + Math.abs(dy);
      if (!melhor || d > melhor.d || (d === melhor.d && caminho < melhor.caminho)) melhor = { c, d, caminho };
    }
  }
  return melhor && melhor.d > agora ? melhor.c : null;
}
/* APROXIMAR (30/11/2026, usuário: 'Criar um botão no alvo chamado
   "Aproximar", e se selecionado, gasta a movimentação e se aproxima do alvo
   automaticamente'). A casa do passo de quem está na vez que mais encosta no
   alvo: a reta (destinoAlcancavel) ou, com alguém no caminho, a casa livre
   mais perto (destinoMaisPerto). Null quando já está encostado, não tem passo
   ou um dos dois está fora do tabuleiro. O movimento é o de sempre
   (moverNoTabuleiro): o 1º da rodada é grátis, o 2º custa 1 PA. */
function destinoDeAproximar(ator, alvo, lista) {
  const T = (typeof window !== 'undefined' && window.MotorTabuleiro) || {};
  if (!ator || !alvo || mesmoParticipante(ator, alvo) || !T.posValida || !T.distanciaEntre) return null;
  if (!T.posValida(ator.pos) || !T.posValida(alvo.pos)) return null;
  if (typeof minionPresoAoLider === 'function' && minionPresoAoLider(ator, lista)) return null;
  const passo = T.movimentoDisponivel ? T.movimentoDisponivel(ator) : 0;
  if (!(passo > 0)) return null;
  const d = T.distanciaEntre(ator, alvo);
  if (d == null || d <= 0) return null;
  return (T.destinoAlcancavel && T.destinoAlcancavel(ator, alvo.pos, lista, passo))
    || (T.destinoMaisPerto ? T.destinoMaisPerto(ator, alvo.pos, lista, passo) : null);
}
/* Atacou e ainda pode se afastar? Segura a vez no último PA (ver os pontos
   de fim de vez) até a criatura recuar. */
function querRecuarDepoisDoAtaque(p, lista) {
  if (!p || (p.status || 'ativo') !== 'ativo') return false;
  /* MOVIMENTO PÓS-ATAQUE PARA TODOS (30/11/2026, usuário: "Movimentação extra
     pós-ataque, todos os combatentes terão"). Quem não está no automático —
     personagem, animal, criatura conduzida pelo Mestre — também segura a vez
     no último PA enquanto o movimento grátis da rodada não foi usado: anda
     depois de atacar, e a vez passa ao mover (ou no Encerrar a vez). Não
     segura quem começou a evocar (mover quebraria a magia), quem está fora do
     tabuleiro ou não tem passo. */
  if (!p.auto) {
    if (statusTemEfeito(p, 'sem_acoes') || evocacaoPrendeAcao(p) || p.magia_pendente) return false;
    if (movimentosFeitosAuto(p) > 0) return false;
    if (typeof minionPresoAoLider === 'function' && minionPresoAoLider(p, lista)) return false;
    if (typeof ehMontariaEmUso === 'function' && ehMontariaEmUso(p, lista || [])) return false;
    const Tm = (typeof window !== 'undefined' && window.MotorTabuleiro) || {};
    if (!Tm.posValida || !Tm.posValida(p.pos) || !Tm.movimentoDisponivel) return false;
    return Tm.movimentoDisponivel(p) > 0;
  }
  return recuoDoAutomatico(p, lista);
}
/* O recuo da criatura no automático (11/11/2026): atacou, não se moveu e tem
   inimigo perto — anda para longe antes de a vez passar. */
function recuoDoAutomatico(p, lista) {
  if (!p || !p.auto || p.tipo !== 'criatura' || (p.status || 'ativo') !== 'ativo') return false;
  // O agressivo não recua (perfis do automático, 18/11/2026).
  if (perfilAutoDe(p.perfil_auto) === 'agressivo') return false;
  if (statusTemEfeito(p, 'sem_acoes') || evocacaoPrendeAcao(p)) return false;
  if (movimentosFeitosAuto(p) > 0) return false;
  if (typeof minionPresoAoLider === 'function' && minionPresoAoLider(p, lista)) return false;
  const T = (typeof window !== 'undefined' && window.MotorTabuleiro) || {};
  if (!T.distanciaEntre) return false;
  const ameacado = inimigosNaMesa(p, lista).some((e) => {
    const d = T.distanciaEntre(p, e);
    return d != null && d <= RECUO_AMEACA_CASAS;
  });
  return ameacado && !!destinoDeRecuo(p, lista);
}

/* ══ OS PERFIS DO AUTOMÁTICO (18/11/2026) ══════════════════════════════════
   Usuário: "Eu gostaria de definir alguns planos de ações para os
   combatentes no automático. Algumas criaturas com modo agressivo, outras
   com modo cauteloso, outras que se preocupam com os colegas do próprio
   time. Revise os alvos dos ataques e das magias." Aprovados por ele:

     padrao     o de antes: revida quem o atacou, senão o mais perto;
     agressivo  vai no inimigo de menos vida (EF + EH) para derrubar, avança
                sem recuar, usa a ação de mais dano e põe todo o karma livre
                na coluna da magia;
     cauteloso  prefere a ação de longe, recua do inimigo colado, mira quem
                está mais perto dele (a ameaça) e, com a EF abaixo da metade,
                cura a si mesmo ou foge;
     protetor   antes de atacar, cura o aliado mais ferido (EF abaixo da
                metade, ou caído) se tiver magia de cura ao alcance; senão
                ataca quem bateu num aliado por último, ou o inimigo mais
                perto do aliado mais ferido.

   A BASE, para todos: o alvo sai dos que a ação alcança AGORA (antes, o
   alvo era escolhido primeiro e, fora de alcance, a criatura andava atrás
   dele mesmo com outro inimigo ao alcance); caído só vira alvo quando não
   sobra ninguém de pé; a magia é a de mais dano, não a primeira da lista.
   O perfil mora em `perfil_auto` do combatente (vem do bestiário,
   criaturas.perfil_auto, e o Mestre troca no card). */
const PERFIS_AUTO = ['padrao', 'agressivo', 'cauteloso', 'protetor'];
const PERFIL_AUTO_ROTULO = {
  padrao: ['Padrão', 'Standard'], agressivo: ['Agressivo', 'Aggressive'],
  cauteloso: ['Cauteloso', 'Cautious'], protetor: ['Protetor', 'Protective'],
};
/* O ícone de cada comportamento (30/11/2026, usuário: "Padrão ti-mood-empty,
   Agressivo ti-mood-angry, Cauteloso ti-mood-confused, Protetor ti-mood-happy"). */
const PERFIL_AUTO_ICONE = { padrao: 'ti-mood-empty', agressivo: 'ti-mood-angry', cauteloso: 'ti-mood-confused', protetor: 'ti-mood-happy' };
function perfilAutoDe(v) {
  const s = String(v || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  return PERFIS_AUTO.includes(s) ? s : 'padrao';
}
function rotuloPerfilAuto(v, isEn) {
  const r = PERFIL_AUTO_ROTULO[perfilAutoDe(v)];
  return isEn ? r[1] : r[0];
}
const FERIDO_FRACAO = 0.5;   // "EF abaixo da metade"
function fracaoEf(p) {
  const max = Number(p && p.ef_max) || 0;
  return max > 0 ? (Number(p.ef) || 0) / max : 1;
}
function vidaDe(p) { return (Number(p && p.ef) || 0) + (Number(p && p.eh) || 0); }
function estaFerido(p) {
  return !!p && p.status !== 'morto' && p.status !== 'desistiu' && p.status !== STATUS_CHEGANDO
    && (p.status === 'desmaiado' || fracaoEf(p) < FERIDO_FRACAO);
}
function aliadosNaMesa(ator, lista) {
  const lado = ladoNaBatalha(ator);
  return (lista || []).filter((p) => p && !mesmoParticipante(p, ator) && podeSerAtacado(p)
    && p.status !== 'desistiu' && ladoNaBatalha(p) === lado);
}
// A magia de apoio cura? (cura_pool positiva, ou cura por rodada)
function ehMagiaDeCura(m) {
  const reg = m && typeof magiaEfeitoDe === 'function' ? magiaEfeitoDe(m.key) : null;
  return !!(reg && (reg.efeitos || []).some((e) => (e.tipo === 'cura_pool' && e.sinal !== -1) || e.tipo === 'cura_por_rodada'));
}
// Esta magia de apoio pode ir neste alvo? 'self' e "Pessoal" só em si.
function apoioMiraEm(m, alvo, ator) {
  if (!m || !alvo || m.alvo === 'inimigo') return false;
  if (mesmoParticipante(alvo, ator)) return true;
  return m.alvo === 'aliado' && !m.pessoal;
}
// O inimigo que bateu num aliado de `ator` por último (o log de trás para frente).
function ultimoQueAtacouUmAliado(ator, lista, log) {
  if (!ator || !Array.isArray(log)) return null;
  const lado = ladoNaBatalha(ator);
  const achar = (inst, tipo, ref, nome) => (lista || []).find((p) => (inst ? inst === p.inst_id
    : (tipo === p.tipo && String(ref) === String(p.ref_id) && (!nome || nome === p.nome))));
  for (let k = log.length - 1; k >= 0; k--) {
    const e = log[k];
    if (!e || (e.acao !== 'arma' && e.acao !== 'magia')) continue;
    const alvo = achar(e.alvo_inst_id, e.alvo_tipo, e.alvo_ref_id, e.alvo_nome);
    const autor = achar(e.autor_inst_id, e.autor_tipo, e.autor_ref_id, e.autor_nome);
    if (alvo && autor && !mesmoParticipante(alvo, ator) && ladoNaBatalha(alvo) === lado && ladoNaBatalha(autor) !== lado) return autor;
  }
  return null;
}
function danoDaArma(a) { return Number(a && (a.dano_100 != null ? a.dano_100 : a.dano)) || 0; }

function decidirJogadaAutomatica(ator, participantes, catalogos, tecnicasUsadas = [], log = null) {
  const T = (typeof window !== 'undefined' && window.MotorTabuleiro) || {};
  const _alcance = T.alcanceDaAcao || (typeof alcanceDaAcao === 'function' ? alcanceDaAcao : null);
  const _noAlcance = T.alvoNoAlcance || (typeof alvoNoAlcance === 'function' ? alvoNoAlcance : null);
  const _dist = T.distanciaEntre || (typeof distanciaEntre === 'function' ? distanciaEntre : null);
  if (!ator || !catalogos || !_alcance || !_noAlcance || !_dist) return { tipo: 'passar', motivo: 'sem_motor' };
  const perfil = perfilAutoDe(ator.perfil_auto);
  /* QUEM EVOCA NÃO SAI DO LUGAR (29/11/2026, usuário: "No modo automático, os
     enviados estão usando magia, e depois se movimentam, perdendo a magia que
     está sendo evocada"). Preso canalizando (evocando) ou com a magia que sai
     no fim da rodada (magia_pendente), ele fica sem ações — e o recuo abaixo
     gastava o movimento grátis, e mover quebra a evocação. Enquanto a magia
     não sai, ele espera. A evocação pronta segue adiante (é ela que resolve). */
  if ((evocacaoPrendeAcao(ator) || ator.magia_pendente) && !evocacaoPronta(ator)) {
    return { tipo: 'passar', motivo: 'evocando' };
  }
  // Atacou e se afasta (11/11/2026): sem PA, o movimento grátis vira recuo.
  // O agressivo não recua (querRecuarDepoisDoAtaque já diz não para ele).
  if (!temAcaoRestante(ator) && recuoDoAutomatico(ator, participantes)) {
    const destino = destinoDeRecuo(ator, participantes);
    if (destino) return { tipo: 'mover', destino, recuo: true };
  }
  if (!temAcaoRestante(ator) || ator.status !== 'ativo' || statusTemEfeito(ator, 'sem_acoes')) {
    return { tipo: 'passar', motivo: 'sem_acoes' };
  }
  // Preso (30/11/2026): o automático não testa Escapar; a vez passa.
  if (estaPreso(ator)) return { tipo: 'passar', motivo: 'preso' };
  const lista = participantes || [];
  // A evocação pronta manda: o painel abre nela e no alvo da largada.
  if (typeof evocacaoPronta === 'function' && evocacaoPronta(ator)) {
    const alvoEv = (ator.evocando.alvos || [])[0] || null;
    return { tipo: 'acao', aba: 'magia', magiaKey: ator.evocando.magia_key, alvoId: alvoEv };
  }
  const lado = ladoNaBatalha(ator);
  const karma = Number(ator.karma) || 0;
  const pagaKarma = (m) => (Number(m.custo_karma) || 0) <= karma || nivelQueOKarmaPaga(m, karma) != null;
  const podeMover = !(typeof minionPresoAoLider === 'function' && minionPresoAoLider(ator, lista));
  const passoLivre = typeof movimentoDisponivel === 'function' ? movimentoDisponivel(ator) : 0;

  /* AS CURAS do protetor (aliados e ele) e do cauteloso ferido (só ele). Sem
     as que pedem teste (o automático não sabe responder a um). */
  const curas = (perfil === 'protetor' || perfil === 'cauteloso')
    ? magiasDeApoioDoAtor(ator, catalogos).filter((m) => ehMagiaDeCura(m) && !m.evocacao_bloqueada
      && !m.bloqueio_milagre && !m.resistencia && !m.teste_habilidade
      && paParaAtaque(ator, 'magia', m) && pagaKarma(m))
    : [];
  const curarQuem = (quem) => {
    const m = curas.find((c) => apoioMiraEm(c, quem, ator)
      && (mesmoParticipante(quem, ator) || _noAlcance(ator, quem, _alcance({ magia: c }), { ignoraCobertura: true })));
    return m ? { tipo: 'acao', aba: 'apoio', magiaKey: m.key, alvoId: quem.inst_id } : null;
  };
  if (perfil === 'protetor' && curas.length) {
    const feridos = [ator, ...aliadosNaMesa(ator, lista)].filter(estaFerido)
      .sort((a, b) => fracaoEf(a) - fracaoEf(b));
    for (const f of feridos) { const j = curarQuem(f); if (j) return j; }
  }
  if (perfil === 'cauteloso' && estaFerido(ator)) {
    const j = curarQuem(ator);
    if (j) return j;
    if (podeMover && passoLivre > 0 && movimentosFeitosAuto(ator) === 0) {
      const destino = destinoDeRecuo(ator, lista);
      if (destino) return { tipo: 'mover', destino, recuo: true };
    }
  }

  /* OS ALVOS, na ordem do perfil. Caído só quando não sobra ninguém de pé. */
  const todos = alvosSobProvocacao(ator,
    lista.filter((p) => podeSerAtacado(p) && !mesmoParticipante(p, ator) && ladoNaBatalha(p) !== lado), lista);
  const dePe = todos.filter((p) => p.status !== 'desmaiado');
  const pool = dePe.length ? dePe : todos;
  const dist = (a, b) => { const d = _dist(a, b); return d == null ? Infinity : d; };
  const perto = (a, b) => (dist(ator, a) - dist(ator, b)) || (vidaDe(a) - vidaDe(b));
  let ordem;
  if (perfil === 'agressivo') {
    ordem = [...pool].sort((a, b) => (vidaDe(a) - vidaDe(b)) || (dist(ator, a) - dist(ator, b)));
  } else if (perfil === 'protetor') {
    const bateu = ultimoQueAtacouUmAliado(ator, lista, log);
    const maisFerido = aliadosNaMesa(ator, lista).sort((a, b) => fracaoEf(a) - fracaoEf(b))[0] || null;
    const pertoDoFerido = (a, b) => (maisFerido ? (dist(maisFerido, a) - dist(maisFerido, b)) : 0) || perto(a, b);
    ordem = [...pool].sort(pertoDoFerido);
    if (bateu && pool.some((p) => mesmoParticipante(p, bateu))) {
      ordem = [bateu, ...ordem.filter((p) => !mesmoParticipante(p, bateu))];
    }
  } else {
    ordem = [...pool].sort(perto);
  }
  /* Padrão: revide primeiro — o último que o atacou, inimigo OU aliado
     (pedido de 08/11/2026), se ainda pode ser atacado e a provocação deixa. */
  if (perfil === 'padrao') {
    const agressor = ultimoAtacanteDe(ator, lista, log);
    const revide = agressor && podeSerAtacado(agressor) && (agressor.status !== 'desmaiado' || !dePe.length)
      ? alvosSobProvocacao(ator, [agressor], lista)[0] || null : null;
    if (revide) ordem = [revide, ...ordem.filter((p) => !mesmoParticipante(p, revide))];
  }
  if (!ordem.length) return { tipo: 'passar', motivo: 'sem_alvo' };

  const armas = podeAtacarAgora(ator) ? ataquesDoAtor(ator, catalogos) : [];
  const armaPrincipal = armas[0] || null;
  const tecnicas = podeUsarTecnicaAgora(ator) ? tecnicasDoAtor(ator, catalogos) : [];
  // A de mais dano primeiro (antes era a primeira da lista).
  const magias = magiasOfensivasDoAtor(ator, catalogos).filter((m) => paParaAtaque(ator, 'magia', m)
    && !m.evocacao_bloqueada && !m.bloqueio_milagre && pagaKarma(m))
    .sort((a, b) => (Number(b.dano) || 0) - (Number(a.dano) || 0));
  /* A criatura reveza (09/11/2026): depois de uma magia vem a arma. */
  const armaPeloRevezamento = perfil === 'padrao' && ator.tipo === 'criatura' && ultimaAcaoDeAtaque(ator, log) === 'magia';

  // A jogada contra um alvo, ou null se nada o alcança agora.
  const jogadaContra = (alvo) => {
    const alcanca = (acao) => _noAlcance(ator, alvo, _alcance(acao));
    const tec = tecnicas.find((t) => {
      const reg = typeof tecnicaEfeitoDe === 'function' ? tecnicaEfeitoDe(t.key) : null;
      return reg && reg.alvo === 'inimigo' && !tecnicasUsadas.includes(t.key)
        && podeUsarTecnica(ator, t).pode && podeAtivarTecnicaLivre(ator, t).pode
        && tecnicaPermitida(t, ator, armaPrincipal, catalogos).pode
        && alcanca({ arma: armaPrincipal, tecnica: t });
    });
    if (tec) return { escolha: { tipo: 'acao', aba: 'tecnica_teste', tecKey: tec.key, alvoId: alvo.inst_id }, alcanceEscolha: 0 };
    /* O ALVO QUE NÃO RECEBE MILAGRE (30/11/2026, usuário: "O enviado não está
       agindo, porque?"). Vampiro e lobisomem não recebem milagre — e as magias
       de ataque do Enviado são todas milagre. A jogada escolhia a Flecha
       Divina, o painel recusava (motivoAlvoMagiaOfensiva) e o vigia passava a
       vez 12 s depois, sem ação nenhuma. A mesma regra do painel, aqui: sem
       magia que sirva, vai a arma, ou anda até alcançar. */
    const magia = magias.find((m) => alcanca({ magia: m }) && !motivoAlvoMagiaOfensiva(alvo, m)) || null;
    const arma = armas.filter((a) => alcanca({ arma: a })).sort((a, b) => danoDaArma(b) - danoDaArma(a))[0] || null;
    if (!magia && !arma) return null;
    const jogaMagia = magia && { tipo: 'acao', aba: 'magia', magiaKey: magia.key, alvoId: alvo.inst_id,
      ...(perfil === 'agressivo' ? { karmaTudo: true } : {}) };
    const jogaArma = arma && { tipo: 'acao', aba: 'arma', armaSlug: arma.slug || null, armaNome: arma.nome, alvoId: alvo.inst_id };
    let escolha;
    if (perfil === 'agressivo') {
      escolha = (magia && arma) ? ((Number(magia.dano) || 0) >= danoDaArma(arma) ? jogaMagia : jogaArma) : (jogaMagia || jogaArma);
    } else if (perfil === 'cauteloso') {
      const deLonge = (j) => !!j && (j.aba === 'magia' ? _alcance({ magia }) : _alcance({ arma })) >= ALCANCE_DE_LONGE;
      escolha = [jogaMagia, jogaArma].find(deLonge) || jogaMagia || jogaArma;
    } else {
      escolha = armaPeloRevezamento ? (jogaArma || jogaMagia) : (jogaMagia || jogaArma);
    }
    return { escolha, alcanceEscolha: escolha.aba === 'magia' ? _alcance({ magia }) : _alcance({ arma }) };
  };

  for (const alvo of ordem) {
    const j = jogadaContra(alvo);
    if (!j) continue;
    const { escolha, alcanceEscolha } = j;
    if (escolha.aba === 'tecnica_teste') return escolha;
    /* Recuar para atirar (11/11/2026): inimigo colado e a ação é de longe —
       usa o movimento grátis para abrir distância, sem perder o alvo do
       alcance, e ataca no passo seguinte. Não no agressivo; o cauteloso
       recua também sendo personagem. */
    const recua = perfil === 'cauteloso' || (perfil !== 'agressivo' && ator.tipo === 'criatura');
    if (recua && ator.auto && movimentosFeitosAuto(ator) === 0 && podeMover) {
      const colado = _dist(ator, alvo);
      if (alcanceEscolha >= ALCANCE_DE_LONGE && colado != null && colado < ALCANCE_DE_LONGE) {
        const destino = destinoDeRecuo(ator, lista, { alvo, alcance: alcanceEscolha });
        if (destino) return { tipo: 'mover', destino, alvoId: alvo.inst_id, recuo: true };
      }
    }
    return escolha;
  }

  // Nada alcança ninguém: anda na direção do primeiro da ordem.
  const alvo = ordem[0];
  if (passoLivre > 0 && T.destinoAlcancavel && T.posValida && T.posValida(ator.pos) && T.posValida(alvo.pos) && podeMover) {
    // Reta bloqueada (um aliado no caminho): a casa livre mais perto (30/11/2026).
    const destino = T.destinoAlcancavel(ator, alvo.pos, lista, passoLivre)
      || (T.destinoMaisPerto ? T.destinoMaisPerto(ator, alvo.pos, lista, passoLivre) : null);
    if (destino) return { tipo: 'mover', destino, alvoId: alvo.inst_id };
  }
  return { tipo: 'passar', motivo: 'nada_alcanca' };
}

/* Ruling T6-C (Fase 2): fim de turno é "não sobrou nada a fazer", não "não
   sobrou PA" — um ataque extra (Golpe Duplo, Contra-Ataque, Flechadas
   Múltiplas) é ação pendente mesmo com pa_rest 0. Sem isto, ativar a
   técnica com pa_max 1 auto-passa a vez antes do golpe extra existir. */
/* ── A canalização prende o conjurador? (puro) ─────────────────────
   Regra confirmada pelo usuário em 11/09/2026: uma magia de 5 rodadas de
   evocação, como Meteoros, realmente deixa o personagem cinco rodadas sem
   fazer nada — e a vez dele passa SOZINHA.

   Enquanto `rodadas_rest > 0` ele não tem ação nenhuma. Em zero a magia está
   pronta e ele age normalmente: a ação daquele turno é resolver a magia.

   É o mesmo contrato de `sem_acoes` da Falha Crítica, e usa o mesmo caminho
   de auto-passe — por isso entra em temAcaoRestante e não num ramo paralelo:
   TODOS os call sites que já perguntavam "esse ainda tem o que fazer?" passam
   a acertar sem serem tocados. */
function evocacaoPrendeAcao(p) {
  return !!(p && p.evocando && (Number(p.evocando.rodadas_rest) || 0) > 0);
}

function temAcaoRestante(p) {
  if (!p) return false;
  // Preso canalizando: não tem ação, por mais PA que a virada tenha devolvido.
  if (evocacaoPrendeAcao(p)) return false;
  if ((p.pa_rest || 0) > 0) return true;
  /* O ponto exclusivo de técnica NÃO segura a vez (13/09/2026). Regra do
     usuário: "Ao acabar o PA, pode passar a vez automático" — e, perguntado
     sobre o ponto de técnica que sobra, "passar mesmo assim". Quem quer usá-lo
     usa ANTES de gastar o último PA, mesma lógica da técnica gratuita (ver
     debitarCustoTecnica). Até esta data ele contava como ação pendente. */
  // O ataque extra só conta como ação pendente se o participante PODE
  // atacar. Sob sem_atacar (Inibir Ataque, Intimidar) a aba Arma fica
  // desabilitada e o extra é o único recurso que sobrou — contá-lo
  // segurava um turno que ninguém tinha como gastar, e o auto-passe
  // nunca disparava. Achado F7 da revisão final da Fase 2.
  return (p.pa_ataque_extra || 0) > 0 && podeAtacarAgora(p);
}
/* Soma os mod_ataque válidos para a arma em uso.
   Por que não é só somaEfeitosStatus(p, 'mod_ataque'): a técnica pode estar
   restrita a grupos de arma (Mira só em PL/PM/PP, Pugilato só em CD), e a
   lista viaja no efeito. Ativar com arco e trocar para espada não mantém o
   bônus — o status continua correndo, mas não entra nesta soma. Efeito sem
   `grupos` vale para qualquer arma.

   mod_ataque é DELIBERADAMENTE separado do mod_coluna: o −7 da Falha
   Crítica pune toda ação (arma, magia, habilidade, técnica), enquanto
   "coluna de ataque" das técnicas só toca arma e magia. */
function somaModAtaque(p, grupoArma) {
  if (!p || !Array.isArray(p.status_temp)) return 0;
  return p.status_temp.reduce((s, st) => {
    const ef = st.efeito;
    if (!ef || ef.tipo !== 'mod_ataque') return s;
    if (ef.grupos && !ef.grupos.includes(grupoArma)) return s;
    return s + (ef.valor || 0);
  }, 0);
}
/* O que este golpe fura, deste atacante contra este alvo.
   Duas ancoragens diferentes, e a distinção é regra, não detalhe:
     • `ignora_eh`/`ignora_armadura` ficam no ATACANTE e carregam
       `alvo_inst_id` — Golpe Letal deixa VOCÊ furar a EH daquele inimigo,
       e não abre ele para os outros combatentes;
     • `derrubado` fica no ALVO e vale para QUALQUER atacante — é condição
       dele, não golpe seu.
   Decisão do usuário em 10/09/2026 (spec §3, itens 5 e 6). */
function modsDoGolpe(atacante, alvo) {
  const alvoId = alvo && alvo.inst_id;
  const doAtacante = (tipo) => !!(atacante && Array.isArray(atacante.status_temp)
    && atacante.status_temp.some((s) => s.efeito && s.efeito.tipo === tipo
      && (!s.efeito.alvo_inst_id || s.efeito.alvo_inst_id === alvoId)));
  // Distraído (29/10/2026) é a mesma condição do alvo: qualquer golpe fura a EH.
  /* CAÍDOS TAMBÉM (09/11/2026, usuário: "Combatentes caídos sofrem o dano
     ignorando a energia heroica"; perguntado, "os dois"): o status Caído
     (o da Falha Crítica, `fc_caido`, e o do menu do Mestre, `caido:`) e o
     DESMAIADO — no chão, ninguém se defende com a EH. */
  const idTxt = (s) => (typeof s.id === 'string' ? s.id : '');
  const derrubado = !!(alvo && (alvo.status === 'desmaiado'
    || (Array.isArray(alvo.status_temp) && alvo.status_temp.some((s) => s && (
      (s.efeito && (s.efeito.tipo === 'derrubado' || s.efeito.tipo === 'distraido'))
      || idTxt(s) === 'fc_caido' || idTxt(s).startsWith('caido:'))))));
  return {
    ignoraEh: doAtacante('ignora_eh') || derrubado,
    ignoraArmadura: doAtacante('ignora_armadura'),
  };
}
/* Esquiva é o ÚNICO status consumido por evento, não por contagem de
   rodadas: ela é gasta pelo próximo golpe recebido, ou expira por tempo se
   ninguém atacar — o que vier primeiro.
   O campo `consome_em` é opcional e aditivo: status sem ele segue exatamente
   como antes, expirando só em processarViradaDeRodada. */
function consumirEvitaGolpe(alvo) {
  const st = (alvo && Array.isArray(alvo.status_temp)) ? alvo.status_temp : null;
  if (!st || !st.some((s) => s.consome_em === 'golpe_recebido' && s.efeito && s.efeito.tipo === 'evita_golpe')) {
    return { evitou: false, participante: alvo };
  }
  const restante = st.filter((s) => !(s.consome_em === 'golpe_recebido' && s.efeito && s.efeito.tipo === 'evita_golpe'));
  return { evitou: true, participante: { ...alvo, status_temp: restante } };
}
/* Ataque Impetuoso (12/09/2026): o bônus de dano vale para UM golpe dado e é
   gasto nele — o irmão de consumirEvitaGolpe, do lado de quem ataca. Quem
   chama o faz DEPOIS do alvo principal e dos extras: Golpe Giratório é um golpe
   só, e o bônus tem que chegar a todos os alvos dele. Devolve o MESMO
   participante quando não há o que gastar. */
function consumirModDano(p) {
  const st = (p && Array.isArray(p.status_temp)) ? p.status_temp : null;
  const gasta = (s) => s && s.consome_em === 'golpe_dado' && s.efeito && s.efeito.tipo === 'mod_dano';
  if (!st || !st.some(gasta)) return p;
  return { ...p, status_temp: st.filter((s) => !gasta(s)) };
}

/* ── "Se acertar a energia física do alvo" (15/09/2026) ─────────────
   Bote Venenoso e Bote Selvagem, técnicas de criatura: o total vai na coluna
   de ataque, e o golpe que CHEGA À EF aplica no alvo o que o efeito
   `ao_acertar_ef` do atacante carrega (veneno 1 × 5, sem ações × 5). Golpe que
   a EH ou a armadura seguram inteiro não dispara — quem chama só chama com
   dano na EF.

   Pura: devolve o alvo com os status novos, ou o MESMO alvo. */
function dispararAoAcertarEf(atacante, alvo) {
  const st = (atacante && Array.isArray(atacante.status_temp)) ? atacante.status_temp : [];
  const gatilhos = st.filter((s) => s && s.efeito && s.efeito.tipo === 'ao_acertar_ef' && s.efeito.aplica);
  if (!gatilhos.length || !alvo) return alvo;
  const novos = gatilhos.map((s) => ({
    id: (s.efeito.prefixo || s.id) + ':' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    nome: s.nome, icone: s.icone,
    rodadas_rest: Math.max(1, Number(s.efeito.rodadas) || 1),
    efeito: { ...s.efeito.aplica },
  }));
  return { ...alvo, status_temp: [...(Array.isArray(alvo.status_temp) ? alvo.status_temp : []), ...novos] };
}

/* Tudo o que vale para UM golpe dado e é gasto nele: o bônus de Ataque
   Impetuoso e o gatilho dos Botes. O bote É aquele golpe — errou, gastou.
   O bônus na coluna de ataque do Bote é outro status e fica até a virada. */
function consumirEfeitosDoGolpe(p) {
  const semModDano = consumirModDano(p);
  const st = (semModDano && Array.isArray(semModDano.status_temp)) ? semModDano.status_temp : null;
  const gasta = (s) => s && s.efeito && s.efeito.tipo === 'ao_acertar_ef';
  if (!st || !st.some(gasta)) return semModDano;
  return { ...semModDano, status_temp: st.filter((s) => !gasta(s)) };
}
// VB efetiva pra iniciativa: vb do snapshot + mod_vb de status − vento. NÃO persiste.
function vbEfetivo(p) {
  return (p.vb || 0) + somaEfeitosStatus(p, 'mod_vb') - (Number(p.vento_vb) || 0);
}

/* ── O vento da mesa na batalha (24/09/2026) ──────────────────────
   "Corrija o vento em batalha, o vento pode mudar durante a batalha, e isso
   também influencia." Fora da luta a penalidade mora em calcularFicha; aqui o
   vb do snapshot é congelado na largada, então o vento entra à parte, em
   `vento_vb` de cada PJ, e vbEfetivo o desconta — iniciativa, PA extra e
   passo seguem juntos, como com qualquer mod_vb.

   O vento é da MESA (historias.data_jogo_atual.tempo.vento) e o Mestre o muda
   pela barra do topo a qualquer momento. As telas de batalha mantêm
   `_ventoDaBatalha` em dia pelo realtime (useVentoDaBatalha), e quem vira a
   rodada — Mestre ou Jogador — carimba o valor corrente nos PJs. Vale a partir
   da virada seguinte, junto com a nova iniciativa: mudar no meio da rodada não
   devolve nem tira PA já dado. undefined = ainda não lido: a virada mantém o
   que já estava carimbado. Criaturas não sofrem, como na ficha: a regra do
   pedido é sobre os personagens. */
/* ── SAQUE (25/09/2026) ──────────────────────────────────────────
   "Quando a criatura for derrotada no tabuleiro, o jogador poderá saquear o
    inimigo derrotado." Decisões do usuário no mesmo dia:
     • derrotada = morta OU desmaiada;
     • quem saqueia: PJ de pé ENCOSTADO nela no tabuleiro — sem tabuleiro
       (algum dos dois sem posição), qualquer PJ da batalha; não gasta PA;
     • SÓ NA VEZ DELE (correção do mesmo dia): "Só dá para saquear na sua vez,
       ou seja, isso impede dois jogadores de saquear ao mesmo tempo". Com um
       saqueador por vez, a anotação `saqueado` não tem mais disputa;
     • item a item — o que um pega some para os outros.
   O que a criatura tem sai do cadastro (criaturas.equipamento: armas, peças e
   mochila — ver saqueDisponivel em 09-bestiario/criatura-formulas.jsx). O que
   já saiu fica anotado NA INSTÂNCIA da batalha (`saqueado` = { slug: qtd }):
   três Goblins são três saques. */
function podeSaquear(saqueador, alvo) {
  if (!saqueador || !alvo || saqueador.tipo !== 'pj' || alvo.tipo !== 'criatura') return false;
  // O ser criado por magia (cópia, ilusão) não tem o que saquear (09/11/2026).
  if (alvo.ficha_invocada) return false;
  if ((saqueador.status || 'ativo') !== 'ativo' || saqueador.ausente || saqueador.fugiu) return false;
  if (!saqueador.atual) return false;
  const st = alvo.status || 'ativo';
  if (st !== 'morto' && st !== 'desmaiado') return false;
  if (alvo.ausente) return false;
  // distanciaEntre (tabuleiro.jsx) é null quando algum dos dois está fora do grid.
  const d = typeof distanciaEntre === 'function' ? distanciaEntre(saqueador, alvo) : null;
  return d == null ? true : d <= 1;
}

function saqueadoresDe(alvo, participantes) {
  return (participantes || []).filter((p) => podeSaquear(p, alvo));
}

/* `jaTirado` (08/11/2026, revisão da batalha): o que a janela de saque sabe
   que já saiu, mesmo antes do eco do realtime. A tela do Jogador não tem
   atualização local: pegar duas vezes seguidas anotava as duas sobre o
   `saqueado` velho, e o segundo saque apagava o primeiro. Vale o maior. */
function anotarSaque(participantes, alvoInstId, slug, qtd, jaTirado) {
  const n = Math.max(1, Math.trunc(Number(qtd) || 1));
  return (participantes || []).map((p) => {
    if (!p || p.inst_id !== alvoInstId) return p;
    const antes = p.saqueado || {};
    const base = Math.max(Number(antes[slug]) || 0, Number(jaTirado) || 0);
    return { ...p, saqueado: { ...antes, [slug]: base + n } };
  });
}

let _ventoDaBatalha;
function penalidadeVentoNaBatalha(vento) {
  const fn = (typeof penalidadeVentoVB === 'function' && penalidadeVentoVB)
    || (typeof window !== 'undefined' && window.penalidadeVentoVB) || null;
  return fn ? fn(vento) : 0;
}
function aplicarVentoNosPjs(participantes, vento) {
  if (vento === undefined) return participantes;
  const vb = penalidadeVentoNaBatalha(vento);
  return participantes.map((p) => (p && p.tipo === 'pj' && (Number(p.vento_vb) || 0) !== vb
    ? { ...p, vento_vb: vb } : p));
}
function definirVentoDaBatalha(vento) { _ventoDaBatalha = vento || null; }
function useVentoDaBatalha(historiaId) {
  useEffect(() => {
    if (!historiaId) return undefined;
    let cancel = false;
    supabaseClient.from('historias').select('data_jogo_atual').eq('id', historiaId).maybeSingle()
      .then(({ data }) => {
        if (!cancel && data) definirVentoDaBatalha(data.data_jogo_atual?.tempo?.vento);
      });
    if (typeof supabaseClient.channel !== 'function') return () => { cancel = true; };
    const channel = supabaseClient
      .channel('batalha_vento_' + historiaId + '_' + Math.random().toString(36).slice(2))
      .on('postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'historias', filter: 'id=eq.' + historiaId },
        (payload) => {
          const d = payload && payload.new && payload.new.data_jogo_atual;
          if (d) definirVentoDaBatalha(d.tempo?.vento);
        })
      .subscribe();
    return () => { cancel = true; _ventoDaBatalha = undefined; supabaseClient.removeChannel(channel); };
  }, [historiaId]);
}
/* ── Velocidade que vale para ANDAR (puro) ─────────────────────────
   Montado, quem anda é o cavalo: o passo sai da velocidade DELE, e é para isso
   que se monta. Um Cavalo Árabe (21) leva quem tem velocidade 8 longe.

   Só o MOVIMENTO usa esta — iniciativa e a ação extra acima de 30 seguem em
   vbEfetivo, na velocidade do próprio combatente. Montar dá passo, não dá
   reflexo: quem age é o cavaleiro. */
function vbParaMovimento(p) {
  const montada = p && p.montaria && Number(p.montaria.velocidade);
  // O vento freia o cavalo também (24/09/2026): o carimbo mora no cavaleiro.
  if (montada > 0) return Math.max(0, montada - (Number(p.vento_vb) || 0));
  return vbEfetivo(p);
}
/* RF/RM efetivas: o valor do snapshot mais os mod_rf/mod_rm de técnica.
   Piso 1 porque resolverResistencia só aceita 1..20 — deixar cair a 0
   estouraria o índice da tabela. Não persiste: o rf/rm cru do snapshot
   fica intacto, mesma disciplina de vbEfetivo. */
function rfEfetivo(p) {
  return Math.max(1, (Number(p && p.rf) || 0) + somaEfeitosStatus(p, 'mod_rf'));
}
function rmEfetivo(p) {
  return Math.max(1, (Number(p && p.rm) || 0) + somaEfeitosStatus(p, 'mod_rm'));
}

/* Dano final depois do mod_dano_max do ALVO (Pele de Árvore; até 14/11/2026
   também Posicionamento, que passou a mod_dano_causado — ver danoFinal).
   Entra DEPOIS de danoNoTier de propósito: a função de tier é espelho do
   Arsenal da Ficha e não deve saber de status de combate. Piso 0 — reduzir
   dano nunca pode virar cura. */
function danoComModMax(dano, alvo) {
  const base = Math.max(0, Math.floor(dano || 0));
  if (base === 0) return 0;
  return Math.max(0, base + somaEfeitosStatus(alvo, 'mod_dano_max'));
}

/* Percentuais de dano das técnicas da Fase 2.
   SOMAM antes de multiplicar (spec §4.3): Ambidestria +25% com Brutalizar
   +50% dá +75%, não +87,5%. Compor em cadeia inflaria o dano de quem
   empilha técnicas, e a regra do sistema é aditiva. */
function somaDanoPct(p) { return somaEfeitosStatus(p, 'dano_pct'); }
function somaDanoRecebidoPct(p) { return somaEfeitosStatus(p, 'dano_recebido_pct'); }

/* Dano final, na ordem fixada pela spec §4.3. A ordem MUDA O NÚMERO — em
   especial, mod_dano_max (Posicionamento) é subtração ABSOLUTA e entra antes
   da redução percentual; invertido, o resultado é outro.
   Arredonda pra cima, como o resto do sistema de dano ("arredondamento SEMPRE
   pra cima", regra confirmada). Piso 0: reduzir dano nunca vira cura. */
/* O DETALHE DO GOLPE PARA O MESTRE (11/11/2026, usuário: "para o mestre será
   mais completo, informando bônus do dano por elemento, bônus de coluna,
   resultado do dado"). Vai no meta do evento da mesa; o card do Mestre lê
   (detalheDoEvento, 10-shell/shell.jsx), o do Jogador continua só no texto.
   O percentual elemental é o MESMO que danoFinal aplica: elemento da magia,
   senão o de quem bate, contra o do alvo. */
function metaDetalheDoGolpe(payload, atacante, alvo, elemento) {
  const p = payload || {};
  const el = elemento || (atacante && atacante.elemento) || null;
  const pct = typeof bonusElemental === 'function' ? bonusElemental(el, alvo && alvo.elemento) : 0;
  return {
    ...(p.coluna_base != null ? { coluna_base: p.coluna_base } : {}),
    ...(p.resultado && p.resultado.pt ? { resultado_nome: p.resultado.pt } : {}),
    ...(p.res_critico && p.res_critico.pt ? { critico_resultado_nome: p.res_critico.pt } : {}),
    ...(p.dano_bruto != null ? { dano_bruto: p.dano_bruto } : {}),
    ...(el ? { elemento: el } : {}),
    ...(pct ? { bonus_elemental_pct: pct } : {}),
  };
}

/* A NARRAÇÃO DO GOLPE PARA O MESTRE (11/11/2026, usuário: "Adicione para a
   notificação do mestre, a narração personalizada da ação do combatente").
   Sorteada aqui, uma vez, e gravada no meta do evento — o card e o histórico
   do Mestre mostram a mesma frase. Ver 12-batalha/narracao-golpe.jsx. */
function metaNarracaoDoGolpe({ tipo, arma, elemento, autor, alvo, resultado, dano, onde, critico }) {
  const narrar = (typeof narrarGolpe === 'function' && narrarGolpe) || (typeof window !== 'undefined' && window.narrarGolpe);
  if (!narrar) return {};
  try {
    const narracao = narrar({
      tipo,
      golpeTipo: tipo === 'arma' && arma ? tipoCriticoDoGrupo(arma.grupo_sigla || arma.grupo || '') : null,
      elemento,
      defesaSigla: alvo && alvo.defesa_sigla,
      autorNome: autor && autor.nome,
      alvoNome: alvo && alvo.nome,
      // Personagem sem artigo; criatura com "o"/"a" (11/11/2026).
      autorTipo: autor && autor.tipo,
      alvoTipo: alvo && alvo.tipo,
      // O nome da arma na frase (30/11/2026): "Yuldrous gira seu martelo de guerra…".
      armaNome: tipo === 'arma' && arma ? arma.nome : null,
      resultado, dano, onde, critico,
    });
    return narracao ? { narracao } : {};
  } catch (_) {
    return {};   // narração é tempero: nunca derruba o registro do golpe
  }
}

function danoFinal(danoBase, atacante, alvo, elemento) {
  const base = Math.max(0, Math.floor(danoBase || 0));
  if (base === 0) return 0;
  /* mod_dano (Ataque Impetuoso, 12/09/2026): bônus PLANO do atacante, somado
     antes dos percentuais — "+4 de dano" com Brutalizar +50% dá (base+4)×1,5.
     Só vale para golpe que acertou (base > 0), e é gasto em consumirModDano. */
  /* VANTAGEM ELEMENTAL (26/09/2026): fogo > ar > terra > água > fogo em 10%,
     luz > escuridão em 15%, escuridão > os quatro em 5% (bonusElemental,
     01-core/game-data.jsx). O golpe carrega o elemento da MAGIA quando ela
     tem um; senão, o de quem bate (profissão do PJ, elemento da criatura). O
     percentual entra somado aos outros percentuais do atacante — a regra do
     sistema é aditiva (ver somaDanoPct). */
  const pctElemental = typeof bonusElemental === 'function'
    ? bonusElemental(elemento || (atacante && atacante.elemento), alvo && alvo.elemento) : 0;
  const comBonus = (base + somaEfeitosStatus(atacante, 'mod_dano')) * (1 + (somaDanoPct(atacante) + pctElemental) / 100);
  /* Os dois tetos PLANOS, no mesmo degrau da conta: o do ALVO (mod_dano_max,
     Pele de Árvore — quem a lançou apanha menos) e o do ATACANTE
     (mod_dano_causado, Posicionamento — o inimigo marcado bate mais fraco;
     auditoria item 10, 14/11/2026). Antes Posicionamento vivia no primeiro, e
     o marcado é que apanhava menos. */
  const aposMaximo = comBonus + somaEfeitosStatus(alvo, 'mod_dano_max') + somaEfeitosStatus(atacante, 'mod_dano_causado');
  /* Proteção elemental (Piroproteção, Aeroproteção, Armadura Elemental) entra
     AQUI, junto do outro modificador PLANO e antes dos percentuais — a mesma
     ordem que mod_dano_max já seguia. A alternativa (depois do percentual)
     mudaria o resultado quando as duas coisas incidem: com −16 plano e −75%
     percentual, 20 de dano dá 1 nesta ordem e 0 na outra.

     `elemento` ausente = golpe não elemental (arma, ou magia de "dano base"),
     e aí danoAposReducao devolve o número intacto. */
  const aposElemento = elemento
    ? danoAposReducao(aposMaximo, alvo, elemento)
    : aposMaximo;
  const aposReducao = aposElemento * (1 + somaDanoRecebidoPct(alvo) / 100);
  return Math.max(0, Math.ceil(aposReducao - 1e-9));
}

// Decremento por rodada: null = até o fim da batalha (preservado);
// numérico decrementa e sai quando zera. Status sem efeito seguem a mesma regra.
// rodadas_total (14/09/2026) guarda a duração com que o efeito chegou à
// primeira virada — é a volta inteira do anel do contador (ContadorRodadas).
/* `pula_virada` (08/11/2026): o status nasceu na vez do próprio dono e a
   virada logo a seguir não conta — ver aplicarFalhaCritica. Gasta-se uma vez. */
function decrementarStatusTemp(statusTemp) {
  return (statusTemp || [])
    .map((s) => (s.pula_virada ? (({ pula_virada, ...resto }) => resto)(s)
      : s.rodadas_rest == null ? s : {
      ...s,
      rodadas_total: s.rodadas_total != null ? s.rodadas_total : s.rodadas_rest,
      rodadas_rest: Math.max(0, s.rodadas_rest - 1),
    }))
    .filter((s) => s.rodadas_rest == null || s.rodadas_rest > 0);
}

/* Devolve a EH emprestada pelos mod_eh_temp que acabaram de expirar.
   Recebe `removidos` em vez de reler o status_temp porque decrementarStatusTemp
   remove o status na MESMA passada em que ele chega a zero — depois dele não há
   mais o que inspecionar, e antes dele o status ainda está vivo. A lista de
   removidos é a única janela em que dá pra saber quanto foi emprestado.

   O eh é aparado no teto novo, com piso 0: quem gastou o bônus durante o buff
   não é punido de novo na devolução. */
function expirarEhTemp(p, removidos) {
  if (!p || !Array.isArray(removidos) || removidos.length === 0) return p;
  const soma = (tipo) => removidos
    .filter((s) => s.efeito && s.efeito.tipo === tipo)
    .reduce((acc, s) => acc + (s.efeito.valor || 0), 0);
  const devolver = soma('mod_eh_temp');
  // mod_ef_temp (Força da Montanha, 12/09/2026): o mesmo empréstimo, na EF.
  const devolverEf = soma('mod_ef_temp');
  if (devolver === 0 && devolverEf === 0) return p;
  let out = p;
  if (devolver !== 0) {
    const ehMax = Math.max(0, (Number(out.eh_max) || 0) - devolver);
    out = { ...out, eh_max: ehMax, eh: Math.max(0, Math.min(ehMax, Number(out.eh) || 0)) };
  }
  if (devolverEf !== 0) {
    const efMax = Math.max(0, (Number(out.ef_max) || 0) - devolverEf);
    // Piso EF_MORTE, não 0: EF negativa é estado legítimo (caído-vivo). Com
    // piso 0, o buff que expirava num caído com EF −8 o CURAVA até 0.
    out = { ...out, ef_max: efMax, ef: Math.max(EF_MORTE, Math.min(efMax, Number(out.ef) || 0)) };
  }
  return out;
}

/* Remove um status_temp pelo id (clique no chip, Fase 6) — núcleo puro.
   I3 (revisão final, 09/09/2026): filtrar sem passar por expirarEhTemp
   deixava o eh_max inflado pelo resto da batalha ao cancelar Heroísmo/
   Fúria/Animosidade/Segundo Fôlego na mão — só a expiração NATURAL (virada
   de rodada) devolvia a EH emprestada. Mesmo tratamento dos dois lados;
   statusPorPools roda ao fim porque zerar a EH pode derrubar (mesma ordem
   de processarViradaDeRodada). Devolve null quando o id não existe, pro
   call site saber que não há nada pra persistir. */
function removerStatusTempParticipante(p, statusId) {
  if (!p) return null;
  const atual = Array.isArray(p.status_temp) ? p.status_temp : [];
  const removidos = atual.filter((s) => s.id === statusId);
  if (!removidos.length) return null;
  const novoArr = atual.filter((s) => s.id !== statusId);
  // O Mestre tirou o zz de 4 rodadas: ele acorda já (ver desmaioPorDanoNaEf).
  const tirouZz = removidos.some((s) => s.efeito && s.efeito.tipo === 'desmaio_ef');
  const base = tirouZz ? { ...p, status_temp: novoArr, desmaio_cumprido: true } : { ...p, status_temp: novoArr };
  // Tirar a Licantropia na mão devolve o corpo de antes (ajustarFormaSnapshot).
  return statusPorPools(ajustarFormaSnapshot(expirarEhTemp(base, removidos)));
}
// ordenarIniciativa usando a VB EFETIVA (mod_vb), preservando o vb real.
function ordenarIniciativaEfetiva(snaps) {
  return ordenarIniciativa(snaps.map((p) => ({ ...p, vb: vbEfetivo(p), __orig: p })))
    .map((d, i) => ({ ...d.__orig, ordem: i + 1 }));
}

/* ── Dano por rodada (Fase 1.2 — ex.: Envenenado) ──────────────────
   Regras confirmadas (07/2026, decisões do usuário):
     • Dano DIRETO na EF — veneno é interno, ignora EH e AR. Respeita o
       piso EF_MORTE e as mesmas transições de status da cascata.
     • Valor definido pelo Mestre ao aplicar (painel do atalho Envenenado).
     • Timing: a cada virada de rodada o dano MORDE ANTES do decremento —
       um veneno de 1 rodada causa dano na virada e então expira. */
function aplicarDanoDiretoEF(dano, p) {
  let r = Math.max(0, Math.floor(dano || 0));
  let ef = p.ef;
  if (r > 0 && ef > EF_MORTE) {
    const c = Math.min(ef - EF_MORTE, r);
    ef -= c; r -= c;
  }
  let status = p.status;
  if (ef <= EF_MORTE && status !== 'morto') status = 'morto';
  else if (!p.desmaio_cumprido && ef < 0 && status === 'ativo') status = 'desmaiado';
  // Sem EF, a EH esgota (29/11/2026) — o mesmo de aplicarDanoCascata.
  const eh = (ef <= 0 && (Number(p.ef) || 0) > 0) ? 0 : p.eh;
  return desmaioPorDanoNaEf({ ...p, eh, ef, status, sobra: r }, p.ef);
}

// Aplica TODOS os dano_por_rodada de um participante de uma vez (soma) e
// devolve o detalhe por status pro log. Sem efeitos → mesma referência.
function processarDanoPorRodada(p) {
  const eventos = (Array.isArray(p.status_temp) ? p.status_temp : [])
    .filter((s) => s.efeito && s.efeito.tipo === 'dano_por_rodada' && (s.efeito.valor || 0) > 0)
    .map((s) => ({ nome: s.nome, valor: s.efeito.valor }));
  if (!eventos.length) return { participante: p, eventos: [], total: 0 };
  const total = eventos.reduce((a, e) => a + e.valor, 0);
  return { participante: aplicarDanoDiretoEF(total, p), eventos, total };
}

// Virada de rodada de UM participante: reset de PA (ativos) → veneno morde
// (mortos e desistentes não sofrem) → decrementa status (null persiste).
/* ── Status cujo valor CRESCE a cada rodada (puro) ─────────────────
   Até aqui todo status_temp entrava com um valor e ficava nele até expirar.
   Doenças (nível 9) precisa do contrário: "Reduz 7 colunas de ataque [...] a
   cada rodada a penalidade aumenta 2 pontos (menos 9, menos 11, menos 13..)".

   `escalada` já vem com o sinal certo de aplicarEfeitoMagia, então somar é
   tudo — penalidade fica mais negativa, bônus ficaria mais positivo. Status
   sem o campo passa intocado, e a MESMA referência volta quando ninguém
   escala: virada de rodada roda para todo participante, toda rodada. */
function escalarStatusTemp(lista) {
  if (!Array.isArray(lista) || !lista.some((s) => s && s.efeito && s.efeito.escalada)) {
    return lista;
  }
  return lista.map((s) => {
    const passo = s && s.efeito && Number(s.efeito.escalada);
    if (!passo) return s;
    return { ...s, efeito: { ...s.efeito, valor: (Number(s.efeito.valor) || 0) + passo } };
  });
}

function processarViradaDeRodada(p) {
  // Rodada nova devolve PA, movimento cheio E o direito de mover de novo
  // (moveu_na_rodada). Quem não está ativo não recupera nada.
  //
  // Movimento e PA saem da VB EFETIVA (01/09/2026), não do vb cru:
  //   • movimento — "velocidade" governa o passo, não só a ordem de agir. Isso
  //     muda também o alcance da Velocidade -5 da Falha Crítica, que antes só
  //     atrasava a iniciativa e agora encurta o passo. Intencional.
  //   • ação extra — regra do sistema, lida da descrição da magia Velocidade:
  //     "Se sua velocidade ultrapassar 30, você terá uma segunda ação na mesma
  //     rodada". Vale pra QUALQUER combatente com 30 ou mais, venha o bônus
  //     de magia ou de vb nenhum (quem já nasce rápido também ganha).
  //     30 exatos ganham (08/11/2026, ver paDaRodada).
  //
  // Os dois recalculam AQUI, na virada, junto da reordenação de iniciativa em
  // montarNovaRodada — os três andam sempre juntos.
  let next = (p.status === 'ativo') ? acoesDaRodadaNova(p) : { ...p };
  let eventos = [], total = 0;
  let curas = [];
  if (p.status !== 'morto' && p.status !== 'desistiu') {
    const r = processarDanoPorRodada(next);
    next = r.participante; eventos = r.eventos; total = r.total;
    // A cura por rodada vem depois do veneno: quem cai e é curado na mesma virada levanta.
    const c = processarCuraPorRodada(next);
    next = c.participante; curas = c.eventos;
  }
  if (Array.isArray(next.status_temp) && next.status_temp.length) {
    /* ESCALADA ANTES DO DECREMENTO, e a ordem é a regra.

       Doenças nível 9 entra em −7 e o texto promete "menos 9, menos 11, menos
       13": o primeiro crescimento acontece na PRIMEIRA virada, e um status de
       1 rodada cresce uma vez antes de expirar. É o mesmo timing do veneno
       logo acima ("o dano MORDE ANTES do decremento"), pelo mesmo motivo —
       inverter faria o último efeito da magia ser silenciosamente descartado. */
    const antes = escalarStatusTemp(next.status_temp);
    const depois = decrementarStatusTemp(antes);
    // Comparar por ID, não por referência: decrementarStatusTemp recria via
    // spread TODO status com rodadas_rest numérico, sobrevivente ou não, então
    // identidade de objeto não distingue "decrementado" de "removido".
    const idsDepois = new Set(depois.map((s) => s.id));
    const removidos = antes.filter((s) => !idsDepois.has(s.id));
    next = { ...next, status_temp: depois };
    // Devolve a EH emprestada por técnica pelos status que saíram agora.
    next = expirarEhTemp(next, removidos);
    // O zz de 4 rodadas acabou: ele acorda (ver desmaioPorDanoNaEf).
    if (removidos.some((s) => s.efeito && s.efeito.tipo === 'desmaio_ef') && !temDesmaioEf(next)) {
      next = { ...next, desmaio_cumprido: true };
    }
    // Perder EH emprestada pode derrubar: statusPorPools decide.
    next = statusPorPools(next);
    // Quem acordou agora age já nesta rodada: PA e movimento cheios.
    /* E quem perdeu um bônus de velocidade NESTA virada (14/11/2026, auditoria
       item 21): o PA e o passo saíam lá em cima, antes do decremento, com a
       Velocidade que vencia aqui — a ação extra e o passo maior valiam uma
       rodada a mais. A iniciativa já era reordenada depois (montarNovaRodada);
       agora PA e passo também. acoesDaRodadaNova é pura: refazer é seguro. */
    const perdeuVelocidade = removidos.some((s) => s && s.efeito && s.efeito.tipo === 'mod_vb');
    if (next.status === 'ativo' && (p.status !== 'ativo' || perdeuVelocidade)) next = acoesDaRodadaNova(next);
  }
  // Rodada nova invalida a rolagem feita e não aplicada na anterior (o campo
  // é do lado Jogador — ver o bloco de rolagem em BatalhaJogadorView). Sem
  // isto, uma rolagem pendente atravessava a virada quando quem virou a
  // rodada foi OUTRA pessoa (o Mestre no botão "Nova Rodada", por exemplo).
  if (next.rolagem_pendente) next.rolagem_pendente = null;
  // A canalização anda na virada, junto do decremento dos status. Sem isto a
  // contagem só andaria quando alguém chamasse decrementarEvocacao à mão, e a
  // magia de N rodadas nunca resolveria sozinha.
  next = decrementarEvocacao(next);
  return { participante: next, eventos, total, curas };
}

// PA, movimento e as cotas por rodada, cheios — o que a virada devolve a quem está ativo.
function acoesDaRodadaNova(p) {
  const vbEf = vbEfetivo(p);
  return { ...p, pa_rest: paDaRodada(p.pa_max, vbEf, p.sem_acao_extra),
              // O ponto exclusivo de técnica volta cheio, como o pa_rest.
              // Não acumula entre rodadas: quem não usou, perdeu.
              pa_tecnica_rest: p.pa_tecnica_max || 0,
              // O passo sai da montaria quando há uma — ver vbParaMovimento.
              mov_rest: movimentoBase(vbParaMovimento(p)), mov_passo: movimentoBase(vbParaMovimento(p)), moveu_na_rodada: false,
              // Até dois movimentos por rodada: 1º grátis, 2º custa PA (13/09/2026).
              movimentos_na_rodada: 0,
              // REGRA NOVA: a cota de 1 ativação livre (0 PA) de técnica
              // modo 'total' é POR RODADA — mesmo padrão de moveu_na_rodada.
              tecnica_livre_usada: false,
              // A magia instantânea gratuita também é uma POR RODADA (18/11/2026).
              instantanea_usada: false,
              // O item também é um por rodada, e as ações ganhas pela falha
              // crítica do outro time valem só nesta rodada (18/11/2026).
              item_usado: false, acoes_extra_fc: 0,
              // Fase 2: o contador de ataque extra (Golpe Duplo/Contra-Ataque/
              // Flechadas Múltiplas) também é POR RODADA — zera na virada.
              pa_ataque_extra: 0 };
}

// Virada COMPLETA da rodada — usada pelo Mestre (novaRodada) E pelo Jogador
// (handlePassar quando dá a volta), pra manter os dois lados idênticos:
// processa cada participante, reordena pela iniciativa EFETIVA e escolhe o
// primeiro elegível (ativo e não sem_acoes; se ninguém, ninguém fica atual).
/* ── Volta do combate pra ficha (puro) ─────────────────────────────
   O ciclo do sistema é: a ficha calcula os atributos e guarda os valores
   atuais → o personagem ENTRA em combate com esses valores (montarSnapshots)
   → ao SAIR, a ficha é atualizada com o que aconteceu. Esta é a peça da
   volta: dado o estado_atual que está na ficha e o snapshot final do
   participante, devolve o estado_atual novo.

   Devolve `null` quando o participante NÃO deve escrever nada.

   Duas guardas, e as duas cobrem perda de dado real:

   • AUSENTE. montarSnapshots marca `ausente: true` e zera todas as pools
     quando não consegue ler o PJ — deletado, ou um tropeço de rede no
     `.in(ids)`. Escrever esses zeros de volta fazia um PJ que só falhou de
     carregar sair do combate com ef 0 (desmaiado) e as 8 condições zeradas.

   • SNAPSHOT SEM CONDIÇÕES. Batalha criada antes das condições existirem não
     tem `condicoes` no participante, e `{ ...(p.condicoes || {}) }` gravava
     `{}` por cima das da ficha. Como condição ausente é lida como 0 (neutro)
     em toda a aplicação, isso neutralizava tudo de uma vez. Ter as chaves
     valendo 0 é diferente de não ter chave nenhuma: o primeiro é um
     personagem legitimamente neutro e SOBRESCREVE.

   Cobertura: 12-batalha/ciclo-ficha-batalha.test.js. */
/* O EFEITO DE TÉCNICA FICA NA LUTA (08/11/2026, usuário): "Eu não quero que
   os efeitos de técnica de combate permaneçam no personagem depois que a
   batalha acaba. Por exemplo 'Voz de Comando'. O que vai continuar é EF, EH,
   etc." Todo status que aplicarEfeitoTecnica grava tem o id `tec_<key>` —
   no ator ou no alvo. Eles saem aqui, e a EH/EF que emprestavam
   (Heroísmo, Força da Montanha) volta antes de a vitalidade ser lida: sem
   isto, a ficha guardava a EH emprestada de um status que já não existe. */
function ehStatusDeTecnica(st) {
  return !!(st && typeof st.id === 'string' && st.id.indexOf('tec_') === 0);
}

/* AS CONDIÇÕES VOLTAM PELO QUE A LUTA MUDOU (14/11/2026, auditoria item 25).
   O encerramento gravava as condições do snapshot por cima das da ficha — e
   o snapshot é a foto da ENTRADA mais o que a luta mexeu. O Mestre que
   avançava o relógio no meio da batalha (fome, sede, sono cobrados direto na
   ficha) via essas horas sumirem ao encerrar. Agora vale a ficha de AGORA mais
   a diferença que a luta fez (item, magia, cura de condição), no mesmo teto
   da entrada. Snapshot antigo, sem a foto da entrada, segue como antes. */
function condicoesAoEncerrar(atuais, finais, entrada) {
  if (!entrada || typeof entrada !== 'object') return { ...finais };
  const lim = (typeof COND_LIMITE !== 'undefined' ? COND_LIMITE : null) ?? (typeof window !== 'undefined' ? window.COND_LIMITE : null) ?? 50;
  const out = { ...(atuais || {}) };
  Object.keys(finais || {}).forEach((k) => {
    const delta = (Number(finais[k]) || 0) - (Number(entrada[k]) || 0);
    if (!delta) return;
    const piso = k === 'termorregulacao' ? -lim : 0;
    out[k] = Math.max(piso, Math.min(lim, (Number(out[k]) || 0) + delta));
  });
  return out;
}

function estadoAoEncerrar(estadoAtual, pFinal, dataJogo, segundosPorRodada) {
  if (!pFinal || pFinal.ausente) return null;
  const temp = Array.isArray(pFinal.status_temp) ? pFinal.status_temp : [];
  const deTecnica = temp.filter(ehStatusDeTecnica);
  const p = deTecnica.length
    ? { ...expirarEhTemp(pFinal, deTecnica), status_temp: temp.filter((st) => !ehStatusDeTecnica(st)) }
    : pFinal;
  const base = estadoAtual || {};
  const morto = p.status === 'morto';
  const num = (v) => (Number.isFinite(v) ? v : undefined);
  const vitalidade = {
    ...(base.vitalidade || {}),
    // Morto volta com a EF no piso: é assim que a morte sobrevive à volta —
    // montarSnapshots relê ef <= EF_MORTE e remonta o status na próxima.
    ef: morto ? EF_MORTE : num(p.ef),
    eh: morto ? 0        : num(p.eh),
    ar: num(p.ar),
    ka: num(p.karma),
  };
  const temCondicoes = p.condicoes && typeof p.condicoes === 'object'
    && Object.keys(p.condicoes).length > 0;
  /* O STATUS ATRAVESSA (17/09/2026): "o status da batalha também persiste
     depois que a luta acaba". Até aqui só vitalidade e condições voltavam, e
     quem saía envenenado chegava à ficha curado.

     Quem não tinha prazo (rodadas_rest null = "até o fim da batalha") não
     atravessa — o fim da batalha chegou. Os demais ganham vencimento no
     calendário: ver statusAoEncerrarBatalha (01-core/status-efeito.jsx) para
     por que uma rodada não vira um dia.

     Morto NÃO precisa vir por aqui: ele já sobrevive pela EF no piso, e
     montarSnapshots o remonta daí. */
  const status = (typeof statusAoEncerrarBatalha === 'function')
    // As rodadas que sobram viram minutos a partir do fim da luta (14/11/2026).
    ? statusAoEncerrarBatalha(p.status_temp, dataJogo, segundosPorRodada)
    : [];
  /* O item com prazo usado NA luta (14/11/2026, auditoria item 20) entra na
     lista da ficha com o vencimento contado do fim dela — o bônus segue valendo
     depois, como se tivesse sido usado fora de combate. */
  const linhasDaLuta = Array.isArray(p.efeitos_temporarios_luta) ? p.efeitos_temporarios_luta : [];
  const comTemporarios = linhasDaLuta.length && typeof comEfeitosTemporarios === 'function'
    ? { efeitos_temporarios: comEfeitosTemporarios(base,
        linhasDaLuta.map((l) => (typeof comVencimentoDoPrazo === 'function' ? comVencimentoDoPrazo(l, dataJogo) : l)),
        dataJogo).efeitos_temporarios }
    : {};
  return {
    ...base,
    condicoes: temCondicoes ? condicoesAoEncerrar(base.condicoes, p.condicoes, p.condicoes_entrada) : (base.condicoes || {}),
    vitalidade,
    status,
    ...comTemporarios,
    ...transformacaoAoEncerrar(base.magias_ativas, p, dataJogo),
  };
}

/* A Licantropia ATRAVESSA a batalha (22/10/2026). Ela dura 1 dia, e o status
   dela em combate não tem rodadas — sem isto, quem virou lobisomem na luta
   voltava ao normal ao fim dela.

     • evocada NA luta (status sem `semeada`) → vira magia ativa na ficha,
       vencendo `dura_dias` depois da data do fim da batalha (renova se já
       havia uma);
     • vinda da ficha (`semeada`) → fica como estava, com o vencimento dela;
     • tirada pelo Mestre durante a luta → sai também da ficha.

   Snapshot antigo, sem `formas`, não mexe em nada. Devolve {} quando não há
   o que mudar, para o spread do chamador não escrever a chave à toa. */
function transformacaoAoEncerrar(ativasFicha, p, dataJogo) {
  if (!p || !p.formas || typeof subracaDaMagia !== 'function') return {};
  const ativas = Array.isArray(ativasFicha) ? ativasFicha : [];
  const st = Array.isArray(p.status_temp) ? p.status_temp : [];
  const transf = st.filter((s) => s && s.efeito && s.efeito.tipo === 'transformacao');
  const semTransf = ativas.filter((a) => !(a && subracaDaMagia(a.key)));
  if (transf.length === 0) {
    return semTransf.length === ativas.length ? {} : { magias_ativas: semTransf };
  }
  const novas = transf.filter((s) => !s.semeada && s.magia_key && Number.isFinite(s.dura_dias));
  if (novas.length === 0 || typeof somarDiasFantasy !== 'function') return {};
  const s = novas[novas.length - 1];
  const vence = somarDiasFantasy(dataJogo, s.dura_dias);
  if (!vence) return {};   // mesa sem data: não há como vencer
  return { magias_ativas: [
    ...ativas.filter((a) => !(a && a.key === s.magia_key)),
    { key: s.magia_key, nome: s.nome || s.magia_key, nivel: s.nivel, vence_em: vence },
  ] };
}

/* ── Concentração derrubada pelo VENENO da virada (puro) ───────────
   O dano_por_rodada vai DIRETO na EF (ignora EH e AR), e dano na EF derruba
   a magia sustentada — mesma regra dos golpes (decisão de 01/09/2026). Um
   conjurador envenenado, portanto, não sustenta magia.

   Roda ANTES da virada de verdade, e é de propósito: a magia que cai muda o
   vb de QUEM A RECEBIA, e é o vb que define movimento, ação extra (>30) e
   iniciativa da rodada nova. Se a quebra viesse depois, o alvo entraria na
   rodada com movimento e PA calculados sobre um bônus que já tinha caído.

   Por isso o dano é calculado duas vezes: aqui só pra DESCOBRIR quem foi
   ferido (o resultado é descartado), e de novo na virada de verdade, que é
   quem aplica. processarDanoPorRodada é pura e devolve o MESMO participante
   quando não há veneno, então a sonda é barata e o dano nunca conta dobrado.
   Cobertura: 12-batalha/concentracao-dano.test.js. */
function quebrarConcentracaoPorVeneno(participantes) {
  let out = participantes;
  for (const p of (participantes || [])) {
    // Mesma guarda de processarViradaDeRodada: morto e desistente não sofrem.
    if (p.status === 'morto' || p.status === 'desistiu') continue;
    const { participante: depois } = processarDanoPorRodada(p);
    if (depois === p) continue;                 // sem veneno, nada a fazer
    out = quebrarConcentracaoPorDano(out, p, depois);
  }
  return out;
}

/* ── REFORÇOS: quem chega no meio da batalha (29/09/2026) ──────────
   "Durante a batalha, novos combatentes podem aparecer, sejam criaturas,
   sejam personagens (que ainda não entraram). Crie uma opção para o mestre
   adicionar novos combatentes, que vão entrar na próxima rodada no
   tabuleiro." (usuário). Decisões dele no mesmo dia: o Mestre marca o ponto
   de chegada, e os jogadores não veem quem vem.

   O reforço mora em `participantes`, já como snapshot (montarSnapshots na
   hora de adicionar), com status 'chegando' e SEM pos — o ponto marcado
   fica em pos_entrada. Sem pos ele não ocupa célula nem entra em alcance;
   fora de 'ativo' não ganha a vez (proximoAtivo); e podeSerAtacado o
   recusa. Quem o põe em cena é montarNovaRodada, que Mestre e Jogador
   chamam igual — por isso a entrada não depende de quem virou a rodada. */
const STATUS_CHEGANDO = 'chegando';
function ehReforco(p) { return !!p && p.status === STATUS_CHEGANDO; }

// Snapshot → reforço. O status que o snapshot calculou (um PJ pode chegar já
// caído) fica guardado e volta na entrada.
function prepararReforcos(snaps, rodadaAtual) {
  return (snaps || []).map((s) => {
    const { pos, ...resto } = s;
    return {
      ...resto,
      status: STATUS_CHEGANDO,
      status_ao_entrar: s.status || 'ativo',
      pos: null,
      pos_entrada: posValida(pos) ? { x: pos.x, y: pos.y } : null,
      entra_na_rodada: (Number(rodadaAtual) || 0) + 1,
      // Fim da fila até a virada, que reordena todo mundo por iniciativa.
      ordem: 9999,
      atual: false,
    };
  });
}

/* Snapshot → combatente INVOCADO (Apelo, 09/11/2026). Diferente do reforço,
   entra JÁ: a evocação de 1 rodada foi a espera. Fica na célula livre mais
   perto do conjurador, luta do lado dele, joga no automático (o Mestre
   desliga no card se quiser conduzir) e entra no fim da fila — a virada o
   reordena pela iniciativa. `invocado_por` é o que o faz voltar ao seu plano
   quando cai (partemOsInvocados). */
/* `parte` (09/11/2026): para onde o invocado vai quando cai — 'celestial'
   (o enviado volta ao Plano Celestial), 'desfaz' (cópia e ilusão se
   desfazem) ou null (o animal convocado é um animal de verdade: fica onde
   caiu). `participantes` pode já trazer outros invocados da mesma leva, para
   cada um achar a sua célula. */
function participanteInvocado(snap, conjurador, participantes, parte = 'celestial') {
  const lista = Array.isArray(participantes) ? participantes : [];
  const maiorOrdem = lista.reduce((m, p) => Math.max(m, Number(p && p.ordem) || 0), 0);
  return {
    ...snap,
    inst_id: `inv:${snap.ref_id}:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 7)}`,
    status: 'ativo',
    pos: celulaLivreProxima(conjurador && conjurador.pos, lista, snap),
    lado: ladoNaBatalha(conjurador),
    auto: true,
    invocado_por: conjurador ? conjurador.inst_id : null,
    parte_ao_cair: parte,
    ordem: maiorOrdem + 1,
    atual: false,
  };
}

/* AS CRIATURAS QUE CHEGARAM DEPOIS (09/11/2026). O catálogo da tela é
   carregado quando a batalha começa, só com as criaturas que estavam nela.
   Quem chega depois — o enviado do Apelo, o animal convocado, o reforço de
   uma criatura nova — ficava sem ficha, e sem ficha não tem ataque
   (ataquesDoAtor devolvia nada). Este hook busca no bestiário as que faltam
   e as soma ao catálogo. O ser sintético (ref_id negativo) não é buscado:
   ele carrega a própria ficha. Mestre e Jogador usam o mesmo. */
function idsDeCriaturaQueFaltam(participantes, catalogos) {
  if (!catalogos || !catalogos.criById) return [];
  const ids = new Set();
  (participantes || []).forEach((p) => {
    if (!p || p.tipo !== 'criatura' || p.ficha_invocada) return;
    const id = Number(p.ref_id);
    if (!(id > 0) || catalogos.criById[id] || catalogos.criById[p.ref_id]) return;
    ids.add(id);
  });
  return [...ids].sort((a, b) => a - b);
}
function useCriaturasQueFaltam(participantes, catalogos, setCatalogos) {
  const buscando = useRef('');
  const faltam = idsDeCriaturaQueFaltam(participantes, catalogos);
  const chave = faltam.join(',');
  useEffect(() => {
    if (!chave || buscando.current === chave) return undefined;
    buscando.current = chave;
    let cancel = false;
    supabaseClient.from('criaturas').select('*').in('id', faltam).then(({ data, error }) => {
      if (cancel) return;
      if (error) { console.error('[batalha] criaturas que chegaram:', error); buscando.current = ''; return; }
      setCatalogos((c) => {
        if (!c) return c;
        const criById = { ...c.criById };
        (data || []).forEach((cri) => { criById[cri.id] = cri; });
        return { ...c, criById };
      });
    });
    return () => { cancel = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);
}

/* A criatura de um combatente: a do bestiário (catálogo da tela) ou, para o
   ser que não existe nele (cópia, ilusão), a ficha que ele mesmo carrega. */
function criaturaDoAtor(ator, catalogos) {
  const doCat = ator && catalogos && catalogos.criById ? catalogos.criById[ator.ref_id] : null;
  return doCat || (ator && ator.ficha_invocada) || null;
}

/* ── A FICHA DO SER QUE NÃO ESTÁ NO BESTIÁRIO (09/11/2026) ─────────
   Pseudomatéria, Projeção e Guardião Espiritual. Os números saem do texto do
   nível e da ficha de quem lançou:
     ilusão    "A ilusão possui 6 de energia física, 30 de energia heroica,
                defesa M1 e dano máximo 20" — tudo do texto; ataque sem bônus
                de coluna, dano máximo = dano 100%;
     projeção  "A projeção possui 20 de energia heroica" — a EH do texto;
     guardião  "Cada corpo tem 1 de energia heroica" / "metade da sua energia
                heroica" / "a mesma … que a sua" / "metade da sua energia
                heroica e energia física" / "a mesma energia física e energia
                heroica que a sua".
   Cópia (projeção e guardião) defende e ataca como o conjurador: a defesa
   dele e a primeira arma dele. EF que o texto não dá é 1 — a cópia some no
   primeiro golpe que passar da EH. Null quando o texto não se deixa ler. */
function fichaSintetica(pend, conj, catalogos) {
  if (!pend || !conj) return null;
  const t = String(pend.texto || '');
  const primeiro = typeof primeiroNome === 'function' ? primeiroNome(conj.nome) : conj.nome;
  const doConj = () => {
    const a = (ataquesDoAtor(conj, catalogos) || [])[0] || null;
    const bg = a ? Number(a.bonus_ga) || 0 : 0;
    return {
      defesa_sigla: conj.defesa_sigla || 'L', defesa_valor: Number(conj.defesa_valor) || 0,
      ataque: a ? { nome: a.nome, dano_l: (Number(a.dano_l) || 0) + bg, dano_m: (Number(a.dano_m) || 0) + bg,
        dano_p: (Number(a.dano_p) || 0) + bg, dano_100: Number(a.dano != null ? a.dano : a.dano_100) || 0 }
        : { nome: 'Ataque', dano_l: 0, dano_m: 0, dano_p: 0, dano_100: 0 },
    };
  };
  if (pend.sintetico === 'ilusao') {
    const m = /(\d+)\s+de energia f[íi]sica,\s*(\d+)\s+de energia heroica,\s*defesa\s+([LMP])(\d+)\s+e dano m[áa]ximo\s+(\d+)/i.exec(t);
    if (!m) return null;
    return { nome: `Ilusão de ${primeiro}`, raca: 'Místico', ef: Number(m[1]), eh: Number(m[2]),
      defesa_sigla: m[3].toUpperCase(), defesa_valor: Number(m[4]),
      ataque: { nome: 'Golpe ilusório', dano_l: 0, dano_m: 0, dano_p: 0, dano_100: Number(m[5]) } };
  }
  if (pend.sintetico === 'projecao') {
    const m = /(\d+)\s+de energia heroica/i.exec(t);
    if (!m) return null;
    return { nome: `Projeção de ${primeiro}`, raca: conj.raca || null, ef: 1, eh: Number(m[1]), ...doConj() };
  }
  if (pend.sintetico === 'guardiao') {
    const ehMax = Number(conj.eh_max) || 0, efMax = Number(conj.ef_max) || 0;
    const fixo = /(\d+)\s+de energia heroica/i.exec(t);
    const metade = /metade/i.test(t), mesma = /mesma/i.test(t);
    const comEf = /energia f[íi]sica/i.test(t);
    let eh = null;
    if (fixo) eh = Number(fixo[1]);
    else if (metade) eh = Math.floor(ehMax / 2);
    else if (mesma) eh = ehMax;
    if (eh == null) return null;
    const ef = comEf ? (metade ? Math.max(1, Math.floor(efMax / 2)) : Math.max(1, efMax)) : 1;
    return { nome: `Guardião de ${primeiro}`, raca: conj.raca || null, ef, eh, ...doConj() };
  }
  return null;
}

/* A ficha sintética vira um combatente com a forma de uma criatura. O
   `ref_id` é NEGATIVO de propósito: nunca casa com o bestiário, e o
   encerramento no banco (o saque que vai para a loja converte ref_id em
   número) passa por ele sem erro e sem achar nada. */
function snapshotSintetico(ficha, conj) {
  const refId = -(Math.floor(Math.random() * 1e9) + 1);
  const vb = Number(conj && conj.vb) || 0;
  const estagio = conj && conj.estagio != null ? conj.estagio : null;
  return {
    tipo: 'criatura', ref_id: refId, nome: ficha.nome, elemento: null,
    pos: null, mov_rest: movimentoBase(vb), mov_passo: movimentoBase(vb), foto_url: null, raca: ficha.raca || null, subtipo: null,
    estagio, vb, pa_max: 1, pa_rest: paDaRodada(1, vb), pa_tecnica_max: 0, pa_tecnica_rest: 0,
    eh: ficha.eh, eh_max: ficha.eh, ar: 0, ar_max: 0, res: 0, res_max: 0,
    ef: ficha.ef, ef_max: ficha.ef, karma: 0, karma_max: 0,
    defesa_sigla: ficha.defesa_sigla || 'L', defesa_valor: Number(ficha.defesa_valor) || 0,
    rf: Number(conj && conj.rf) || 0, rm: Number(conj && conj.rm) || 0,
    status: 'ativo', status_temp: [], tecnicas_usadas: [], tecnica_livre_usada: false, pa_ataque_extra: 0,
    ficha_invocada: {
      id: refId, nome: ficha.nome, tipo: ficha.raca || null, estagio,
      ataque: ficha.ataque.nome, dano_l: ficha.ataque.dano_l, dano_m: ficha.ataque.dano_m,
      dano_p: ficha.ataque.dano_p, dano_100: ficha.ataque.dano_100,
    },
  };
}

/* Bandos só DENTRO da leva que chega: formarBandos agrupa toda criatura
   solta que recebe, e os goblins que já lutam seriam renomeados e
   amarrados aos novos no meio da luta. Os bandos já formados entram só
   para a numeração ("líder 2") continuar a conta. */
function formarBandosDeReforco(participantesAtuais, novos) {
  const jaEmBando = (participantesAtuais || []).filter((p) => p && p.bando);
  return formarBandos([...jaEmBando, ...(novos || [])]).slice(jaEmBando.length);
}

// Célula livre mais próxima de `alvo`, em anéis. Null só com o tabuleiro cheio.
function celulaLivreProxima(alvo, participantes, quem) {
  const T = (window.MotorTabuleiro || {});
  const cols = T.TAB_COLS || 60, rows = T.TAB_ROWS || 44;
  const base = posValida(alvo) ? alvo
    : { x: Math.floor(cols / 2) - 1, y: Math.floor(rows / 2) - 1 };
  for (let r = 0; r <= Math.max(cols, rows); r++) {
    const anel = [];
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        anel.push({ x: base.x + dx, y: base.y + dy, d: dx * dx + dy * dy });
      }
    }
    anel.sort((a, b) => a.d - b.d);
    const achou = anel.find((c) => posValida({ x: c.x, y: c.y })
      && !celulaOcupada({ x: c.x, y: c.y }, participantes, quem));
    if (achou) return { x: achou.x, y: achou.y };
  }
  return null;
}

// De onde o reforço parte: o ponto dele; senão o do líder; senão o de alguém
// da mesma leva (mesma criatura); senão o de qualquer um que chega junto.
// Nenhum ponto: celulaLivreProxima cai no centro do tabuleiro.
function pontoDeEntrada(r, chegando) {
  if (posValida(r.pos_entrada)) return r.pos_entrada;
  const lider = r.bando && r.bando.lider
    && chegando.find((q) => q.inst_id === r.bando.lider && posValida(q.pos_entrada));
  if (lider) return lider.pos_entrada;
  const par = chegando.find((q) => q.tipo === r.tipo && String(q.ref_id) === String(r.ref_id)
    && posValida(q.pos_entrada));
  if (par) return par.pos_entrada;
  const qualquer = chegando.find((q) => posValida(q.pos_entrada));
  return qualquer ? qualquer.pos_entrada : null;
}

/* Põe em cena todo reforço. Líderes e soltos primeiro; o minion parte da
   posição em que o líder acabou de entrar e bandoSegueLider o arruma em
   volta. A montaria de quem chega montado vai para a célula do cavaleiro.
   `entraram`: os nomes para o log (minion não entra na lista — o líder o
   representa). */
function entrarReforcos(participantes) {
  if (!Array.isArray(participantes) || !participantes.some(ehReforco)) {
    return { participantes, entraram: [] };
  }
  const chegando = participantes.filter(ehReforco);
  let out = participantes.slice();
  const entraram = [];
  const entrar = (i, pos) => {
    const { status_ao_entrar, pos_entrada, entra_na_rodada, ...resto } = out[i];
    out[i] = { ...resto, status: status_ao_entrar || 'ativo', pos };
  };
  const minion = (p) => papelNoBando(p) === 'minion';
  out.forEach((p, i) => {
    if (!ehReforco(p) || minion(p)) return;
    entrar(i, celulaLivreProxima(pontoDeEntrada(p, chegando), out, p));
    entraram.push(p.nome);
  });
  out.forEach((p, i) => {
    if (!ehReforco(p)) return;
    const lider = p.bando && out.find((q) => q.inst_id === p.bando.lider && !ehReforco(q));
    const origem = lider && posValida(lider.pos) ? lider.pos : pontoDeEntrada(p, chegando);
    entrar(i, celulaLivreProxima(origem, out, p));
  });
  chegando.forEach((r) => {
    if (papelNoBando(r) === 'lider') out = bandoSegueLider(out, r.inst_id);
    if (r.montaria) out = montariaSegue(out, r.inst_id);
  });
  return { participantes: out, entraram };
}

/* O INVOCADO QUE CAI VAI EMBORA (Apelo, 09/11/2026): "Se a criatura cumprir
   sua tarefa ou ser derrotada, ela retornará ao Plano Celestial." Na virada,
   quem foi invocado (`invocado_por`) e está morto ou desmaiado sai da mesa.
   `parte_ao_cair` diz para onde (09/11/2026): 'celestial' (o padrão, que é
   o do Apelo de antes do campo), 'desfaz' (cópia e ilusão) ou null — o animal
   convocado é de carne e osso, e fica. `partiram`: { nome, parte }. */
function parteDoInvocado(p) {
  if (!p || !p.invocado_por) return null;
  return Object.prototype.hasOwnProperty.call(p, 'parte_ao_cair') ? p.parte_ao_cair : 'celestial';
}
function partemOsInvocados(participantes) {
  const lista = Array.isArray(participantes) ? participantes : [];
  const caidos = lista.filter((p) => parteDoInvocado(p) && (p.status === 'morto' || p.status === 'desmaiado'));
  if (!caidos.length) return { participantes, partiram: [] };
  return {
    participantes: lista.filter((p) => !caidos.includes(p)),
    partiram: caidos.map((p) => ({ nome: p.nome, parte: parteDoInvocado(p) })),
  };
}

/* O erro de gravar a cortina é a coluna que não existe (banco antigo)? Só
   esse desliga a aprovação (auditoria item 24): 42703 é a coluna ausente no
   Postgres, PGRST204 a mesma coisa vista pelo PostgREST. Rede, tempo esgotado
   e afins são passageiros. */
function cortinaIndisponivel(err) {
  if (!err) return false;
  const code = String(err.code || '');
  if (code === '42703' || code === 'PGRST204') return true;
  return /column[^]*cortina|cortina[^]*column/i.test(String(err.message || ''));
}

/* Os efeitos que a ação enfileirou (aposGravar), na ordem, depois do OK do
   banco. Um que estoura não impede os outros. */
function rodarEfeitosDaAcao(efeitos) {
  (efeitos || []).forEach((fn) => {
    try { fn(); } catch (e) { console.error('[batalha] efeito depois da gravação falhou:', e); }
  });
}

/* ── Uma ação por vez (14/11/2026, auditoria item 8) ─────────────────────
   `lerFila()` devolve a promessa da gravação mais recente (a filaGravacao da
   mesa do Jogador), trocada de forma SÍNCRONA quando uma gravação começa.
   Envolve um handler: enquanto a gravação que ele disparou não termina, uma
   segunda chamada é ignorada. Se ele não gravou nada (recusou), solta na hora;
   se a gravação falhar, solta igual — a promessa da fila resolve nos dois
   casos. Uma trava por mesa, compartilhada por todos os handlers envolvidos. */
function criarTravaDeAcao(lerFila) {
  let emVoo = false;
  const soltar = () => { emVoo = false; };
  // Solta quando a gravação disparada termina — ou já, se nada foi gravado.
  const soltarDepoisDa = (filaAntes) => {
    const fila = lerFila();
    if (fila !== filaAntes && fila && typeof fila.then === 'function') fila.then(soltar, soltar);
    else soltar();
  };
  return (fn) => (...args) => {
    if (emVoo) return undefined;
    emVoo = true;
    const filaAntes = lerFila();
    let r;
    try {
      r = fn(...args);
    } catch (e) {
      soltarDepoisDa(filaAntes);
      throw e;
    }
    /* Handler ASSÍNCRONO (14/11/2026, item 27: a conferência do item relê o
       banco antes de aplicar): a trava segura até a promessa terminar E a
       gravação que ela disparou voltar. */
    if (r && typeof r.then === 'function') {
      r.then(() => soltarDepoisDa(filaAntes), () => soltarDepoisDa(filaAntes));
      return r;
    }
    soltarDepoisDa(filaAntes);
    return r;
  };
}

/* ── O TEMPO DA BATALHA (14/11/2026) ─────────────────────────────────────
   Usuário: "Considere que cada ação é 30 segundos no jogo para cada
   combatente, e a rodada será calculada com base nesse tempo. Inclusive esse
   cálculo pode ser usado para passar o tempo de forma automática depois da
   batalha." Decidido com ele: rodada = 30 s × os combatentes que agem nela.

   Agir = estar de pé e com vez própria: desmaiado, morto, reforço que ainda
   não chegou e a montaria em uso (a vez é do cavaleiro) não contam. Quem está
   preso canalizando ou sem ações conta — está na luta, só não faz nada.

   Cada virada soma 1 em `rodadas_de_pe` de quem agiu na rodada que acabou
   (montarNovaRodada); a duração é essa soma × 30 s, mais a rodada em curso.
   Mora no participante, e não numa coluna nova, porque a virada também sai
   da tela do Jogador pelo mesmo montarNovaRodada. */
const SEGUNDOS_POR_ACAO = 30;

function agemNaRodada(p, participantes) {
  return !!p && !p.ausente && p.status === 'ativo' && !ehMontariaEmUso(p, participantes);
}

function combatentesQueAgem(participantes) {
  const lista = Array.isArray(participantes) ? participantes : [];
  return lista.filter((p) => agemNaRodada(p, lista)).length;
}

// Ninguém de pé ainda conta uma ação: a rodada nunca dura zero.
function segundosDaRodada(participantes) {
  return SEGUNDOS_POR_ACAO * Math.max(1, combatentesQueAgem(participantes));
}

// Rodadas já viradas + a que está em curso.
function duracaoDaBatalhaSegundos(participantes) {
  const lista = Array.isArray(participantes) ? participantes : [];
  const viradas = lista.reduce((s, p) => s + (Number(p && p.rodadas_de_pe) || 0), 0);
  return (viradas + combatentesQueAgem(lista)) * SEGUNDOS_POR_ACAO;
}

// Em minutos de relógio, arredondado para cima: 2,5 min de luta andam 3.
function minutosDaBatalha(participantes) {
  return Math.ceil(duracaoDaBatalhaSegundos(participantes) / 60);
}

// A conversão da largada: o prazo que falta de cada status vira rodadas.
function prazosDaFichaEmRodadas(lista, dataJogo, segundosPorRodada) {
  const conv = typeof prazoEmRodadas === 'function' ? prazoEmRodadas : null;
  if (!conv || !Array.isArray(lista)) return lista;
  return lista.map((p) => (p && Array.isArray(p.status_temp) && p.status_temp.some((st) => st && st.vence_em)
    ? { ...p, status_temp: p.status_temp.map((st) => conv(st, dataJogo, segundosPorRodada)) }
    : p));
}

function montarNovaRodada(participantes) {
  // Quem agiu na rodada que está acabando ganha uma no relógio da luta.
  const antes = participantes || [];
  participantes = antes.map((p) => (agemNaRodada(p, antes)
    ? { ...p, rodadas_de_pe: (Number(p.rodadas_de_pe) || 0) + 1 } : p));
  // Reforços entram PRIMEIRO: assim a virada lhes dá PA, passo e vento pela
  // mesma conta de todo mundo, e a iniciativa já os põe na fila.
  const { participantes: comReforcos0, entraram } = entrarReforcos(participantes);
  // O invocado caído volta ao seu plano — ver partemOsInvocados.
  const { participantes: comReforcos, partiram } = partemOsInvocados(comReforcos0);
  // Veneno morde na EF, e dano na EF derruba a magia sustentada. Resolve
  // ANTES de renovar recursos — ver quebrarConcentracaoPorVeneno.
  // O vento corrente entra ANTES da virada: é ela que recalcula PA e passo.
  const base = aplicarVentoNosPjs(quebrarConcentracaoPorVeneno(comReforcos), _ventoDaBatalha);
  const eventosRodada = [...entraram.map((nome) => ({ nome, entrou: true })),
    ...partiram.map(({ nome, parte }) => ({ nome, partiu: parte }))];
  const processados = base.map((p) => {
    const r = processarViradaDeRodada(p);
    if (r.eventos.length) eventosRodada.push({ nome: p.nome, eventos: r.eventos, total: r.total, inst_id: p.inst_id || null, tipo: p.tipo, ref_id: p.ref_id });
    if (r.curas && r.curas.length) {
      eventosRodada.push({ nome: p.nome, curou: r.curas.reduce((a, e) => a + e.valor, 0), eventos: r.curas });
    }
    return r.participante;
  });
  const reordered = ordenarIniciativaEfetiva(processados);
  // Quem abre a rodada pula sem_acoes E quem está canalizando: Meteoros
  // prende 5 rodadas, e abrir a rodada nele travaria o turno.
  const emOrdem = [...reordered].sort((a, b) => a.ordem - b.ordem);
  const primeiroLivre = emOrdem
    .find((p) => p.status === 'ativo' && !statusTemEfeito(p, 'sem_acoes')
      && !evocacaoPrendeAcao(p)
      // A montaria em uso anda dentro do cavaleiro e não tem vez própria —
      // iniciar() e proximoAtivo já a pulavam; a virada esquecia (08/11/2026).
      && !ehMontariaEmUso(p, reordered));
  /* NINGUÉM PODE AGIR (14/11/2026, auditoria item 23): todo ativo preso
     canalizando ou "sem ações". Sem `atual` a batalha parava — nenhuma rede de
     passar a vez dispara sem alguém na vez. A vez vai então ao primeiro ativo
     da ordem, mesmo preso: as redes de sempre a passam (a do Mestre para a
     criatura, a do Jogador para o PJ, ambas por temAcaoRestante), a rodada
     vira de novo, e a canalização e o "sem ações" vão descontando até alguém
     poder agir. */
  const primeiro = primeiroLivre
    || emOrdem.find((p) => p.status === 'ativo' && !ehMontariaEmUso(p, reordered));
  return {
    participantes: reordered.map((p) => ({ ...p, atual: !!(primeiro && mesmoParticipante(p, primeiro)) })),
    eventos: eventosRodada,
  };
}

/* ── Linha de log do dano por rodada de uma virada (puro) ──────────
   `eventos` é o que montarNovaRodada devolve. Devolve null quando ninguém
   sangrou na virada — o chamador então não mexe no log.

   Existe pra que TODO caminho que vira a rodada registre a mordida do
   veneno do mesmo jeito. Antes o texto estava copiado no novaRodada do
   Mestre e no handlePassar do Jogador, e os quatro handle* do Jogador
   (ação/teste/item/apoio) simplesmente DESCARTAVAM os eventos: quando o
   turno do jogador virava a rodada, o dano por rodada era aplicado de
   verdade nas pools, mas não aparecia no log nem na Central de Mensagens
   — a EF caía sozinha, sem nada explicando. */
function entradaLogViradaRodada(eventos, rodadaNova) {
  if (!eventos || !eventos.length) return null;
  // Reforço que chegou (entrarReforcos) vem antes do dano por rodada.
  const texto = eventos
    .map((e) => (e.entrou ? `${e.nome} entrou na batalha`
      : e.partiu ? (e.partiu === 'desfaz' ? `${e.nome} se desfez` : `${e.nome} voltou ao Plano Celestial`)
      : e.curou ? (e.nome + ' recuperou ' + e.curou + ' (' + e.eventos.map((x) => x.nome + ' ' + x.valor).join(' + ') + ')')
      : `${e.nome} sofreu ${e.total} de dano (${e.eventos.map((x) => `${x.nome} ${x.valor}`).join(' + ')})`))
    .join('; ');
  // Quem sangrou ou foi envenenado, para os efeitos da revelação (17/11/2026).
  const fxVirada = eventos.filter((e) => e.total > 0 && !e.curou && !e.entrou && !e.partiu)
    .map((e) => ({ inst_id: e.inst_id || null, tipo: e.tipo, ref_id: e.ref_id, total: e.total,
      sangra: (e.eventos || []).some((x) => /sangr/i.test(String(x && x.nome || ''))) }));
  return { rodada: rodadaNova, ts: Date.now(), acao: 'sistema', texto, ...(fxVirada.length ? { fx_virada: fxVirada } : {}) };
}

/* ── Aplica a consequência da Falha Crítica no ATACANTE (puro) ─────
   objDano: a arma OU a magia usada (danoNoTier respeita a fonte).
   q: qualidade do SEGUNDO dado (0..7). Retorna { participante, dano }. */
function aplicarFalhaCritica(atacante, objDano, q) {
  const ef = FC_EFEITOS[q] || {};
  let p = atacante;
  let dano = 0;
  if (ef.danoTier) {
    dano = danoAutoinfligido(objDano, ef.danoTier);
    if (dano > 0) {
      const efAntes = Number(p.ef) || 0;
      p = aplicarDanoCascata(dano, p, true); // pula EH → AR→EF (regra confirmada)
      // O próprio golpe chegou à EF: Sofrendo (01/12/2026).
      if ((Number(p.ef) || 0) < efAntes) p = comSofrendo(p);
    }
  }
  // q0: "e você desmaia" — força o status mesmo que a cascata não derrube
  // (morto tem precedência: a cascata pode ter matado).
  if (ef.desmaia && p.status === 'ativo') p = { ...p, status: 'desmaiado' };
  if (ef.status) {
    const atual = Array.isArray(p.status_temp) ? p.status_temp : [];
    /* "PERDE 1 RODADA" PERDE MESMO (08/11/2026, revisão da batalha). O Caído
       nasce no atacante, NA VEZ DELE — e a virada que vem logo depois
       descontava a rodada que ele já tinha jogado: o q4 sumia sem tirar
       nenhuma vez, e o q2 tirava uma só. Com pula_virada, a primeira virada
       não conta e as rodadas perdidas são as seguintes. */
    const novo = {
      ...ef.status,
      id: ef.status.id + ':' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      efeito: { ...ef.status.efeito },
      ...(ef.status.rodadas_rest != null ? { pula_virada: true } : {}),
    };
    p = { ...p, status_temp: [...atual, novo] };
  }
  return { participante: p, dano };
}

/* ── Transformação no meio da luta (22/10/2026) ────────────────────
   "Tem que ser possível transformar no meio da batalha." (usuário)

   A forma que o PJ DEVE ter é a da última transformação em status_temp
   (Licantropia → Lobisomem); sem nenhuma, a sub-raça permanente da largada
   (`subraca_base`, a coluna personagens.subraca). Quando ela difere da forma
   atual (`subraca`), o snapshot troca de corpo.

   Os números de cada forma vêm PRONTOS do snapshot (`formas`, montado em
   montarSnapshots com calcularFicha), e a troca soma a DIFERENÇA entre as
   duas formas — não sobrescreve. Assim o dano já levado continua levado, e o
   bônus de iniciativa e o que mais tiver mexido no vb ficam onde estão.

   Trocar de forma não mata nem derruba ninguém: quem estava de pé com EF
   positiva continua com pelo menos 1. Os ataques e testes leem a forma nova
   pelo `subraca` do snapshot (calcularFicha(..., ator.subraca)). */
function formaDesejadaSnapshot(p) {
  const st = Array.isArray(p && p.status_temp) ? p.status_temp : [];
  for (let i = st.length - 1; i >= 0; i--) {
    const ef = st[i] && st[i].efeito;
    if (ef && ef.tipo === 'transformacao' && ef.subraca) return ef.subraca;
  }
  return (p && p.subraca_base) || null;
}

function ajustarFormaSnapshot(p) {
  if (!p || p.tipo !== 'pj' || !p.formas) return p;
  const de = p.subraca || null;
  const para = formaDesejadaSnapshot(p);
  if (de === para) return p;
  const a = p.formas[de || ''];
  const b = p.formas[para || ''];
  if (!a || !b) return p;
  const d = (k) => (Number(b[k]) || 0) - (Number(a[k]) || 0);
  // Poço: o máximo anda pela diferença, o atual anda junto (o dano levado
  // fica), sem passar do máximo novo — e sem derrubar quem estava de pé.
  const poco = (cur, max, delta, piso) => {
    const novoMax = Math.max(0, (Number(max) || 0) + delta);
    let novo = Math.min(novoMax, (Number(cur) || 0) + delta);
    if ((Number(cur) || 0) > 0 && novo < piso) novo = Math.min(novoMax, piso);
    return { cur: (Number(cur) || 0) > 0 ? novo : Math.min(novoMax, Number(cur) || 0), max: novoMax };
  };
  const ef = poco(p.ef, p.ef_max, d('ef'), 1);
  const eh = poco(p.eh, p.eh_max, d('eh'), 0);
  const ka = poco(p.karma, p.karma_max, d('ka'), 0);
  return {
    ...p,
    subraca: para,
    ef: ef.cur, ef_max: ef.max,
    eh: eh.cur, eh_max: eh.max,
    karma: ka.cur, karma_max: ka.max,
    vb: (Number(p.vb) || 0) + d('vb'),
    rf: Math.max(0, (Number(p.rf) || 0) + d('rf')),
    rm: Math.max(0, (Number(p.rm) || 0) + d('rm')),
    defesa_valor: (Number(p.defesa_valor) || 0) + d('def'),
  };
}

/* ── Aplica um efeito de apoio (magia) num participante ────────────
   Só mexe em status_temp — o `vb` do snapshot fica intacto, exatamente como
   aplicarFalhaCritica faz acima. vbEfetivo soma os mod_vb na hora de ordenar
   a iniciativa e de calcular movimento/PA na virada da rodada.

   Empilha por construção: cada aplicação é uma entrada nova, e
   somaEfeitosStatus reduz por soma. Duas poções de pressa dão o dobro, e cada
   uma expira no seu próprio prazo. */
function aplicarEfeitoApoio(participante, magiaApoio, atorInstId) {
  /* FASE 1 DAS MAGIAS (11/09/2026). Magia com entrada no registro passa por
     aplicarEfeitoMagia, que grava TODOS os efeitos do texto do nível — não só
     velocidade — e cuida do empréstimo de EH, da restrição de arma e da regra
     de não-acumular.

     Delegar AQUI, e não nos dois call sites (Mestre e Jogador), é a mesma
     disciplina que o resto do motor segue: a regra mora na função pura, a
     duplicação fica no call site. Os dois handlers de apoio ganham o
     comportamento novo sem serem tocados.

     O caminho antigo continua valendo como fallback para magia SEM entrada no
     registro — é o comportamento de antes desta fase, não um erro. */
  const reg = (typeof magiaEfeitoDe === 'function') ? magiaEfeitoDe(magiaApoio && magiaApoio.key) : null;
  if (reg) {
    // O catálogo inteiro quando magiasDeApoioDoAtor o anexou; senão o próprio
    // objeto, que nos testes antigos já carrega os campos nivel_N.
    const cat = magiaApoio.catalogo || magiaApoio;
    const magiaCompleta = { ...cat, key: magiaApoio.key, nome: magiaApoio.nome };
    const comStatus = aplicarEfeitoMagia(participante, magiaCompleta, magiaApoio.nivel,
      { fonteInstId: atorInstId });
    // aplicarEfeitoMagia cuida só do que VIRA STATUS. Cura e condição
    // acontecem e acabam, então não são status_temp — mas têm que acontecer,
    // senão Curas Físicas e Doenças seriam magias que não fazem nada.
    const comCura = aplicarCurasDaMagia(comStatus, magiaCompleta, magiaApoio.nivel);
    // Licantropia: o status de transformação acabou de entrar — troca o corpo.
    return ajustarFormaSnapshot(aplicarCondicoesDaMagia(comCura, magiaCompleta, magiaApoio.nivel));
  }

  const atual = Array.isArray(participante.status_temp) ? participante.status_temp : [];
  const novo = {
    id: 'mag:' + magiaApoio.key + ':' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    nome: magiaApoio.nome,
    icone: '🌀',
    rodadas_rest: magiaApoio.rodadas != null ? magiaApoio.rodadas : null,
    efeito: { tipo: 'mod_vb', valor: magiaApoio.mod_vb },
  };
  // Concentração: o efeito fica amarrado a QUEM o sustenta, pra que
  // quebrarConcentracao saiba o que derrubar quando esse alguém agir.
  if (magiaApoio.concentracao) {
    novo.concentracao = { ator: atorInstId, magia_key: magiaApoio.key };
  }
  return { ...participante, status_temp: [...atual, novo] };
}

/* ── Efeito de TÉCNICA no status_temp (Fase 1, 09/09/2026) ─────────
   Espelha aplicarEfeitoApoio: só mexe em status_temp, devolve objeto
   novo, não busca nada no banco. O valorTotal chega PRONTO do chamador
   (totalTecnica), pra função continuar pura e testável sem catálogo.

   Uma técnica pode gerar VÁRIOS status (Fúria gera 4). Todos levam o
   mesmo id 'tec_<key>' — é assim que a regra de não-acumular encontra
   e substitui a leva anterior inteira.

   REAPLICAR NÃO ACUMULA (decisão de 09/09/2026): a segunda ativação
   remove a leva antiga e grava outra com a duração cheia. Sem isso,
   ativar Mira cinco vezes somaria 5× o total na mesma coluna. */

/* Lê `grupo_armas`/`grupo_armaduras` do banco (CSV: "PL, PM, PP").
   Devolve null quando não há restrição — 'Livre' e vazio são o mesmo caso.
   Existe porque as duas colunas usam o MESMO formato, e porque o teste
   ingênuo `!col` não pega o 'Livre' (é truthy) — exatamente o bug que a
   Task 7 corrige em tecnicasCompativeisComArma. */
function gruposDeArma(csv) {
  if (!csv) return null;
  const txt = String(csv).trim();
  if (!txt || txt.toLowerCase() === 'livre') return null;
  const lista = txt.split(',').map((s) => s.trim()).filter(Boolean);
  return lista.length ? lista : null;
}

/* Deriva o grupo de arma (sigla, ex. 'CM') de um objeto de ataque do
   ataquesDoAtor. Três lugares reimplementavam esta mesma regra até
   09/09/2026 (tecnicasCompativeisComArma, tecnicaPermitida, o call site de
   somaModAtaque em AcaoPanel) — coincidiam porque as duas fontes têm a MESMA
   origem (catalogoBySlug[slug].grupo_armas, anexado como grupo_sigla em
   ataquesDoAtor:1352), mas eram três leituras separadas da mesma regra.
   Prioriza o catálogo (fonte de verdade) quando `catalogos` está à mão; cai
   pro grupo_sigla/grupo já anexado ao objeto quando não está. Ataque de
   CRIATURA não tem slug no catálogo de itens nem grupo_sigla — as duas
   pontas caem em null, sem quebrar (a técnica genérica libera). */
function grupoDaArma(arma, catalogos) {
  if (!arma) return null;
  if (catalogos && catalogos.catalogoBySlug && arma.slug) {
    const item = catalogos.catalogoBySlug[arma.slug];
    if (item && item.grupo_armas) return String(item.grupo_armas);
  }
  return arma.grupo_sigla || arma.grupo || null;
}

/* Quantos alvos este golpe pode atingir, contando o principal.

   Golpe Giratório é a única com alvos_extras hoje (valor 3). Uso MÁXIMO e
   não soma: dois status de multi-alvo ativos ao mesmo tempo significam "o
   maior manda", não "somam os tetos" — somar transformaria duas técnicas de
   3 alvos num golpe de 6, que nenhuma das duas promete.

   Sem status, o teto é 1: um golpe, um alvo, como sempre foi. */
function tetoDeAlvos(atacante) {
  const st = (atacante && Array.isArray(atacante.status_temp)) ? atacante.status_temp : [];
  const maior = st.reduce((m, s) => (
    (s.efeito && s.efeito.tipo === 'alvos_extras') ? Math.max(m, Number(s.efeito.valor) || 0) : m
  ), 0);
  return Math.max(1, maior);
}

/* Quais alvos extras o golpe REALMENTE atinge, como índices no array.

   Estava embutido nos dois handlers como um `.slice(0, teto - 1)` sem
   teste nenhum: apagar o slice deixava um payload forjado varrer a mesa
   inteira com a suíte verde. Achado F10 da revisão final.

   Filtra três coisas, nesta ordem: quem não está na mesa, o próprio alvo
   principal (que já levou o golpe), e o excedente do teto. O teto é
   reaplicado aqui mesmo já tendo sido aplicado no painel — o payload vem
   de fora, e regra que só existe na UI não é regra. */
function alvosExtrasEfetivos(arr, atacante, alvoIdx, ids) {
  if (!Array.isArray(arr) || !Array.isArray(ids)) return [];
  const teto = Math.max(0, tetoDeAlvos(atacante) - 1);
  const vistos = new Set();
  const out = [];
  for (const instId of ids) {
    if (out.length >= teto) break;
    if (vistos.has(instId)) continue;
    vistos.add(instId);
    const idx = arr.findIndex((p) => p.inst_id === instId);
    if (idx < 0 || idx === alvoIdx) continue;
    out.push(idx);
  }
  return out;
}

/* Débito do custo de um ataque. Ataque extra (Golpe Duplo, Contra-Ataque,
   Flechadas Múltiplas) consome pa_ataque_extra ANTES do pa_rest, e só na
   aba Arma — técnica, magia, habilidade e item continuam pagando pa_rest.

   Também estava embutido nos dois handlers sem teste: apagar o ramo do
   extra tornava o ataque adicional infinito, e nada quebrava. */
/* Tem com que pagar o ataque? O par de debitarCustoAtaque: o extra só paga
   arma. Sem esta conta o painel deixava lançar magia com pa_rest 0 quando
   sobrava um pa_ataque_extra, e o débito caía num pa_rest já zerado — a
   magia saía de graça (auditoria 13/11/2026, item 7). */
/* ── EVOCAÇÃO INSTANTÂNEA NÃO GASTA PA (18/11/2026) ─────────────────
   Usuário: "Magias de Evocação Instantânea não gastam ponto de ação, mas
   limitado em uma magia na rodada." A instantânea sai de graça, uma por
   rodada (`instantanea_usada`, zerada em acoesDaRodadaNova); a segunda da
   mesma rodada fica travada, com ou sem PA. Canalização (1+ rodadas) segue
   pagando 1 PA. Como o ponto de técnica, a instantânea NÃO segura a vez:
   quem quer usá-la usa antes de gastar o último PA. */
function ehMagiaInstantanea(magia) {
  const cat = (magia && magia.catalogo) || magia;
  if (!cat) return false;
  const ev = evocacaoEmRodadas(cat);
  return !ev.bloqueada && ev.rodadas === 0;
}
function instantaneaJaUsada(p, magia) {
  return ehMagiaInstantanea(magia) && !!(p && p.instantanea_usada);
}
/* ── UM ITEM POR RODADA (18/11/2026) ────────────────────────────────
   Usuário: "O item não gasta PA, mas só pode ser usado 1 por ação, igual
   magia instantânea." A mesma cota da instantânea: `item_usado`, zerado na
   virada (acoesDaRodadaNova). */
function itemJaUsado(p) { return !!(p && p.item_usado); }

/* ── A FALHA CRÍTICA DÁ UMA AÇÃO AO OUTRO TIME (18/11/2026) ─────────
   Usuário: "Quando alguém rola uma falha crítica, todos os outros inimigos
   (do outro time) ganham 1 ação extra (respeitando o teto de 2 ações por
   rodada no máximo)." O teto conta as ações da rodada: as que a virada deu
   (paDaRodada) mais as já ganhas assim (`acoes_extra_fc`, zerado na virada).
   Quem já tem 2 na rodada não ganha. Só quem está de pé e em cena (ativo). */
const TETO_ACOES_RODADA = 2;
function acaoExtraPorFalhaCritica(participantes, autor) {
  const lista = Array.isArray(participantes) ? participantes : [];
  if (!autor) return { participantes: lista, ganharam: [] };
  const ladoAutor = ladoNaBatalha(autor);
  const ganharam = [];
  const out = lista.map((p) => {
    if (!p || p.status !== 'ativo' || mesmoParticipante(p, autor) || ladoNaBatalha(p) === ladoAutor) return p;
    const daRodada = paDaRodada(p.pa_max, vbEfetivo(p), p.sem_acao_extra);
    const extras = Number(p.acoes_extra_fc) || 0;
    if (daRodada + extras >= TETO_ACOES_RODADA) return p;
    ganharam.push(p.nome);
    return { ...p, pa_rest: (Number(p.pa_rest) || 0) + 1, acoes_extra_fc: extras + 1 };
  });
  return { participantes: ganharam.length ? out : lista, ganharam };
}
function entradaLogAcaoExtraFc(autorNome, ganharam, rodada) {
  if (!ganharam || !ganharam.length) return null;
  const quem = ganharam.map((n) => (typeof primeiroNome === 'function' ? primeiroNome(n) : n));
  const lista = quem.length > 1 ? quem.slice(0, -1).join(', ') + ' e ' + quem[quem.length - 1] : quem[0];
  return { rodada, ts: Date.now(), acao: 'sistema',
    texto: `Falha crítica de ${autorNome}: ${lista} ${quem.length > 1 ? 'ganham' : 'ganha'} 1 ação extra` };
}

// Sobrou a instantânea grátis da rodada, e ele tem uma de ataque para usá-la?
function temInstantaneaLivre(p, catalogos) {
  if (!p || !catalogos || p.instantanea_usada || evocacaoPrendeAcao(p)) return false;
  return magiasOfensivasDoAtor(p, catalogos).some((m) => ehMagiaInstantanea(m) && !m.evocacao_bloqueada);
}
// O débito da ação de uma magia: a instantânea marca a cota, as outras pagam 1 PA.
function debitarAcaoDaMagia(p, magia) {
  if (!p) return p;
  if (ehMagiaInstantanea(magia)) return { ...p, instantanea_usada: true };
  return { ...p, pa_rest: Math.max(0, (p.pa_rest || 0) - 1) };
}

function paParaAtaque(p, tipo, magia) {
  if (!p) return false;
  if (tipo === 'magia' && magia && ehMagiaInstantanea(magia)) return !p.instantanea_usada;
  if ((p.pa_rest || 0) > 0) return true;
  return tipo === 'arma' && (p.pa_ataque_extra || 0) > 0;
}

function debitarCustoAtaque(p, tipo, custoKarma, magia) {
  const k = Math.max(0, custoKarma || 0);
  if (tipo === 'magia' && magia && ehMagiaInstantanea(magia)) {
    return { ...p, instantanea_usada: true, karma: Math.max(0, (p.karma || 0) - k) };
  }
  const usaExtra = tipo === 'arma' && (p.pa_ataque_extra || 0) > 0;
  return {
    ...p,
    ...(usaExtra
      ? { pa_ataque_extra: Math.max(0, (p.pa_ataque_extra || 0) - 1) }
      : { pa_rest: Math.max(0, (p.pa_rest || 0) - 1) }),
    karma: Math.max(0, (p.karma || 0) - k),
  };
}

/* Um golpe caindo num alvo: esquiva, cascata e quebra de concentração.

   Puro: recebe e devolve o array de participantes. Extraído do miolo dos
   dois handlers porque alvos_extras precisa do MESMO tratamento em cada
   alvo adicional — duplicar o bloco seria garantir que as regras
   divergissem no primeiro conserto aplicado num lugar só.

   Ruling T6b-A: o alvo extra leva o MESMO golpe — mesmo d20, mesmo tier,
   mesmo dano BRUTO. Golpe Giratório é UM giro que alcança até 3 inimigos,
   não três ataques separados.

   O que é DO ALVO continua sendo por alvo, e isso é mais do que a cascata.
   A revisão final da Fase 2 mostrou que o custo declarado naquela ruling
   estava subestimado: reusar o `dano` já finalizado contra o alvo
   principal fazia os extras perderem também dano_recebido_pct (Aparar
   −75%, Desviar −50%, Combate com Escudo −25%) e mod_dano_max
   (Posicionamento) — nenhum dos dois mora na cascata. Na mesa: B ativa
   Aparar, o inimigo gira em A e B, e B leva 20 em vez de 5. Pior ainda no
   outro sentido: se só A tivesse Aparar, B ganharia o −75% de graça.

   Por isso a função recebe o dano BRUTO e chama danoFinal contra CADA
   alvo. Para o alvo principal o resultado é idêntico ao de antes — é a
   mesma conta, com os mesmos dois participantes. */
function aplicarGolpeEmAlvo(arr, atorIdx, alvoIdx, danoBruto, critico, elemento, drena, furaEh, extraEf = 0) {
  if (!Array.isArray(arr) || alvoIdx < 0 || alvoIdx >= arr.length) return arr;
  if (!(danoBruto > 0)) return arr;
  const next = [...arr];
  // `elemento` desce até danoFinal para a proteção elemental do ALVO casar.
  // Vai por alvo, como o resto de danoFinal: Golpe Giratório com magia de
  // fogo tem que respeitar a Piroproteção de CADA alvo, não a do primeiro.
  const dano = danoFinal(danoBruto, next[atorIdx], next[alvoIdx], elemento);
  if (!(dano > 0)) return arr;
      const alvoAntes = next[alvoIdx];
      // Fase 2: além do crítico, o golpe pode furar EH e/ou AR por técnica
      // (ignora_eh, ignora_armadura) ou por condição do alvo (derrubado).
      // Esquiva anula o golpe inteiro — dano ZERO mesmo com crítico ou
      // ignora_eh: esquivar é não ser atingido (ver consumirEvitaGolpe).
      const esq = consumirEvitaGolpe(alvoAntes);
      if (esq.evitou) {
        next[alvoIdx] = esq.participante;   // dano nenhum, status consumido
      } else {
        const modsG = modsDoGolpe(next[atorIdx], alvoAntes);
        // `furaEh` vem da MAGIA (Garras), `modsG.ignoraEh` vem da TÉCNICA do
        // atacante ou da condição do alvo. Somam-se: basta um para pular a EH.
        next[alvoIdx] = aplicarDanoCascata(dano, alvoAntes,
          { critico, ...modsG, ignoraEh: modsG.ignoraEh || !!furaEh });
        /* DRENO (Toque Gélido): "Se for um ataque na energia física do alvo,
           25% do dano é convertido em energia heroica para você". O texto
           condiciona à EF, então a conta é sobre o que CHEGOU na EF — não
           sobre o dano bruto nem sobre o que a EH e a armadura seguraram.

           Vale por alvo: uma magia de dreno em vários alvos drena de cada um
           o que efetivamente furou até a EF daquele. */
        const naEf = Math.max(0, (Number(alvoAntes.ef) || 0) - (Number(next[alvoIdx].ef) || 0));
        if (drena && naEf > 0) {
          next[atorIdx] = drena === 'ef'
            ? aplicarCuraPool(next[atorIdx], 'ef', naEf)     // Elo Vital: a mesma quantia, até o teto
            : aplicarDrenoEh(next[atorIdx], naEf);
        }
        // Os Botes: "se acertar a energia física do alvo" — mesma conta do dreno.
        if (naEf > 0) next[alvoIdx] = dispararAoAcertarEf(next[atorIdx], next[alvoIdx]);
        // Sofrendo (01/12/2026): o golpe que chega à EF põe (ou renova) a condição.
        if (naEf > 0) next[alvoIdx] = comSofrendo(next[alvoIdx]);
        // O extra na EF (Bola de Fogo, 29/11/2026): passa direto, sem EH nem armadura.
        if (Number(extraEf) > 0 && next[alvoIdx].status !== 'morto') {
          next[alvoIdx] = aplicarDanoDiretoEF(Number(extraEf), next[alvoIdx]);
        }
      }
  // E o golpe derruba a concentração do ALVO se furou até a EF dele ou se o
  // derrubou/matou. Dano contido em EH ou AR não quebra — mas zerar a EH
  // desmaia, e desmaiar quebra (ver quebrarConcentracaoPorDano).
  return [...quebrarConcentracaoPorDano(next, alvoAntes, next[alvoIdx])];
}

/* ── O QUE O GOLPE FEZ NO ALVO, PARA OS EFEITOS (17/11/2026) ───────
   Usuário aprovou um efeito para cada desfecho do golpe (esquivou, aparou,
   desviou, bloqueou no escudo, a armadura segurou, furou até a EF, a peça
   quebrou) e mandou aplicar. Nada disso estava no log: a revelação só via
   "acertou com N" ou "errou". Esta função compara o alvo antes e depois de
   aplicarGolpeEmAlvo e devolve o desfecho, que o handler grava em
   `fx_alvos[chave]`. Puro; não decide regra nenhuma, só lê o que a regra fez.

     esquivou   o status evita_golpe estava lá e foi gasto
     defesa     o maior corte de dano_recebido_pct do alvo: −75 aparar,
                −50 desviar, o resto (−25) escudo — os três da tabela
     eh, ef     quanto saiu de cada poço
     segurou    nada saiu: 'armadura' (a cascata rodou) ou 'protecao' (o
                dano final já era zero — proteção elemental, Pele de Árvore;
                aplicarGolpeEmAlvo devolve o MESMO objeto nesse caso)
     quebrou    nomes das peças que quebraram neste golpe

   Chamar logo depois de aplicarGolpeEmAlvo, antes de efeitoDaMagiaNoGolpe e
   do veneno: os dois mexem no alvo e confundiriam a leitura. */
function fxDoGolpeNoAlvo(antes, depois, danoBruto, catalogos) {
  if (!antes || !depois || !(Number(danoBruto) > 0)) return null;
  const evita = (p) => Array.isArray(p.status_temp) && p.status_temp.some((s) => s && s.consome_em === 'golpe_recebido' && s.efeito && s.efeito.tipo === 'evita_golpe');
  if (evita(antes) && !evita(depois)) return { esquivou: true };
  const eh = Math.max(0, (Number(antes.eh) || 0) - (Number(depois.eh) || 0));
  const ef = Math.max(0, (Number(antes.ef) || 0) - (Number(depois.ef) || 0));
  const out = { eh, ef };
  const pct = (antes.status_temp || []).reduce((m, s) => (s && s.efeito && s.efeito.tipo === 'dano_recebido_pct'
    ? Math.min(m, Number(s.efeito.valor) || 0) : m), 0);
  if (pct <= -75) out.defesa = 'aparar';
  else if (pct <= -50) out.defesa = 'desviar';
  else if (pct < 0) out.defesa = 'escudo';
  const idPeca = (pc) => pc.instanceId || pc.slug || '';
  const jaQuebradas = new Set((antes.armadura_pecas || []).filter((pc) => pc && pc.quebrada).map(idPeca));
  const porSlug = catalogos && catalogos.catalogoBySlug;
  const quebrou = (depois.armadura_pecas || [])
    .filter((pc) => pc && pc.quebrada && !jaQuebradas.has(idPeca(pc)))
    .map((pc) => (porSlug && porSlug[pc.slug] && porSlug[pc.slug].nome) || pc.nome || null)
    .filter(Boolean);
  if (quebrou.length) out.quebrou = quebrou;
  if (!eh && !ef) out.segurou = depois === antes ? 'protecao' : 'armadura';
  return out;
}
/* Anota o desfecho no mapa do log, pela chave que a revelação usa (inst_id,
   ou tipo:ref_id em batalha antiga). Devolve o próprio mapa. */
function fxDoGolpeAnotado(mapa, antes, depois, danoBruto, catalogos) {
  const fx = fxDoGolpeNoAlvo(antes, depois, danoBruto, catalogos);
  if (fx && antes) mapa[antes.inst_id || (antes.tipo + ':' + antes.ref_id)] = fx;
  return mapa;
}

/* ── O EFEITO QUE ACOMPANHA O GOLPE DA MAGIA (10/11/2026) ───────────
   Usuário: "Aeroataque, Piroataque, etc são magias de ataque, não? Veja isso e
   arrume." Ao arrumar, apareceu a falha: a aba Magia só aplicava o DANO. O que
   o texto promete junto — o derrubar do Aeroataque, o veneno por rodada do
   Nicto/Hidro/Piroataque, a coluna que a Carne em Vermes tira — nunca chegava
   ao alvo.

   Agora, quando o golpe da magia ACERTA (o alvo perdeu EH, armadura ou EF),
   aplicarEfeitoMagia grava no alvo o que vira status — a mesma função da aba
   Apoio, que já pula o dano e a cura instantânea. Errou ou foi esquivado, nada
   vai junto. Puro. */
function efeitoDaMagiaNoGolpe(arr, atorIdx, alvoIdx, alvoAntes, magia) {
  if (!magia || !Array.isArray(arr) || !arr[alvoIdx] || !alvoAntes) return arr;
  const reg = (typeof magiaEfeitoDe === 'function') ? magiaEfeitoDe(magia.key) : null;
  if (!reg || !reg.efeitos.some((ef) => ef.tipo !== 'dano' && ef.tipo !== 'dreno_eh' && ef.tipo !== 'dreno_ef')) return arr;
  const depois = arr[alvoIdx];
  const caiu = (k) => (Number(alvoAntes[k]) || 0) > (Number(depois[k]) || 0);
  if (!caiu('ef') && !caiu('eh') && !caiu('res')) return arr;
  if (depois.status === 'morto') return arr;
  const cat = magia.catalogo || magia;
  const completa = { ...cat, key: magia.key, nome: magia.nome || cat.nome };
  const out = [...arr];
  /* "Se o alvo falhar em um teste de resistência mágica, sofre os efeitos
     secundários" (18/11/2026): com o teste no texto, o efeito espera a
     rolagem do alvo (A RESISTÊNCIA DO ALVO). O dano já entrou. */
  const resist = exigeResistencia(cat);
  if (resist) {
    out[alvoIdx] = comResistenciaPendente(depois, criarResistenciaPendente(depois, {
      tipo: resist, forca: magia.nivel, nome: completa.nome, autor: arr[atorIdx],
      efeito: { kind: 'magia', magia_key: magia.key, nivel: magia.nivel, fonte_inst_id: (arr[atorIdx] && arr[atorIdx].inst_id) || null },
    }));
    return out;
  }
  out[alvoIdx] = aplicarEfeitoMagia(depois, completa, magia.nivel, { fonteInstId: arr[atorIdx] && arr[atorIdx].inst_id });
  return out;
}

/* O efeito desta técnica mora no ATACANTE, apontando pro alvo declarado?

   Golpe Letal é VOCÊ furando a EH daquele inimigo, não uma condição que
   passa a valer pra qualquer um que bata nele — por isso o status vai no
   ator com alvo_inst_id, e modsDoGolpe só o aplica contra aquele alvo.

   As DUAS condições importam, e a segunda é a sutil: Explorar Fraqueza
   (Fase 1) carrega ignora_armadura mas é alvo 'self', e o destino dela já
   É o próprio testador. Ancorar ali estamparia o inst_id do ator nele
   mesmo, e o match exato de modsDoGolpe nunca mais bateria — a técnica
   ficaria permanentemente sem efeito. Auto-buff segue sem âncora, valendo
   contra qualquer alvo, que é o comportamento que ela sempre teve.

   Era código embutido nas duas cópias de aplicarTeste, sem teste nenhum:
   derrubar a checagem de alvo quebraria Explorar Fraqueza em silêncio e a
   suíte inteira continuaria verde. Achado da revisão da Task 8. */
function efeitoAncoraNoAtacante(reg) {
  if (!reg || reg.alvo !== 'inimigo' || !Array.isArray(reg.efeitos)) return false;
  return reg.efeitos.some((ef) => ef.tipo === 'ignora_eh' || ef.tipo === 'ignora_armadura');
}

/* ── Bônus de técnica numa HABILIDADE nomeada (puro) ───────────────
   Remover Debilitação: "seu total é adicionado à sua habilidade Escapar por 1
   rodada". É o primeiro modificador do jogo que mira numa habilidade e não num
   stat de combate — e só passou a fazer sentido quando a aba Habilidade
   ganhou dificuldade e veredito, porque antes somar à coluna não mudava nada
   que alguém lesse.

   Casa pelo NOME, sem acento e sem caixa: o registro guarda o nome como o
   texto do banco o escreve, e a habilidade do PJ vem do catálogo. */
function somaModHabilidade(p, nomeHabilidade) {
  const st = (p && Array.isArray(p.status_temp)) ? p.status_temp : null;
  if (!st || !nomeHabilidade) return 0;
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const alvo = norm(nomeHabilidade);
  return st.reduce((soma, s) => {
    const ef = s && s.efeito;
    if (!ef || ef.tipo !== 'mod_habilidade') return soma;
    if (norm(ef.habilidade) !== alvo) return soma;
    return soma + (Number(ef.valor) || 0);
  }, 0);
}

/* ── Degraus de DIFICULDADE que os status dão a uma habilidade (puro) ─
   Camuflagem ("Reduz 1 nível de dificuldade da habilidade Furtividade") vira
   status `mod_dificuldade` com a lista de habilidades/grupos lida do texto.
   A conta — casar nome ou grupo, somar — é a MESMA da ficha
   (passosDeDificuldade, em 01-core): o teste não pode ficar mais fácil num
   lugar e não no outro.

   `hab` = { nome, grupo }. Negativo = mais fácil. */
function somaDificuldadeDoStatus(p, hab) {
  const st = (p && Array.isArray(p.status_temp)) ? p.status_temp : null;
  if (!st || !hab || typeof passosDeDificuldade !== 'function') return 0;
  return passosDeDificuldade(st.map((s) => s && s.efeito), hab);
}

/* Queima as magias "para o próximo teste" (Avaliação, Faro…) depois de um
   teste de habilidade — e só as que valiam NESTA habilidade. Molde de
   consumirOferenda. Devolve o MESMO participante quando não há o que queimar. */
function consumirDificuldadeDoTeste(p, hab) {
  const st = Array.isArray(p && p.status_temp) ? p.status_temp : null;
  if (!st || !hab || typeof passosDeDificuldade !== 'function') return p;
  const queima = (s) => s && s.consome_em === 'teste_habilidade'
    && passosDeDificuldade([s.efeito], hab) !== 0;
  if (!st.some(queima)) return p;
  return { ...p, status_temp: st.filter((s) => !queima(s)) };
}

/* ── Dano no EQUIPAMENTO do alvo (puro) ────────────────────────────
   Estilhaçar ("causa 2 de dano em 1 equipamento") e Retalhar ("3 de dano").
   O equipamento que o combate conhece é a armadura, e o que nela se gasta é a
   RESISTÊNCIA — a mesma que o golpe acima do limiar consome, um ponto por vez.
   A diferença é que aqui o desgaste é o objetivo, não o efeito colateral.

   Reusa desgastarArmadura, que sempre morde a peça mais inteira: sem isso,
   duas peças ficariam pela metade em vez de uma quebrar. Resistência em 0 = a
   armadura para de bloquear, que é o "equipamento inutilizado" do texto.

   Criatura não tem peças (a tabela não tem inventário): cai no `res` escalar,
   espelhando exatamente o que aplicarDanoCascata faz. Instantâneo — não vira
   status_temp, como dano e cura não viram. */
function aplicarDanoEquipamento(p, reg) {
  if (!p || !reg || !Array.isArray(reg.efeitos)) return p;
  const total = reg.efeitos.reduce((s, ef) => (ef.tipo === 'dano_equipamento'
    ? s + (Number(ef.valor) || 0) : s), 0);
  if (total <= 0) return p;

  if (Array.isArray(p.armadura_pecas) && p.armadura_pecas.length) {
    // Um ponto por vez, pelo mesmo caminho do golpe: pode quebrar peça.
    let out = p;
    for (let i = 0; i < total; i++) out = desgastarAtor(out);
    return out;
  }
  const res = Math.max(0, (Number(p.res) || 0) - total);
  return { ...p, res };
}

// Efeitos que só fazem sentido sabendo QUEM os causou (fonte_inst_id).
const TIPOS_EFEITO_COM_FONTE = ['usa_defesa_de', 'provocado', 'conduzido'];

function aplicarEfeitoTecnica(participante, tecnica, valorTotal, opcoes) {
  const key = tecnica && tecnica.key;
  const reg = (typeof tecnicaEfeitoDe === 'function') ? tecnicaEfeitoDe(key) : null;
  if (!reg) return participante;   // Fase 2 ou narrativa — segue como antes

  const id = 'tec_' + key;
  const anteriores = Array.isArray(participante.status_temp) ? participante.status_temp : [];
  // Tira a leva anterior DESTA técnica (e só dela) antes de gravar a nova.
  const semEsta = anteriores.filter((s) => s.id !== id);

  const novos = reg.efeitos.map((ef) => {
    /* COMBATE MONTADO: o valor não está no registro nem no total da técnica —
       é 50% da EH da montaria, e portanto depende de em qual cavalo o
       combatente está. Sem montaria dá 0, o efeito não entra, e o painel
       avisa antes de gastar o PA. */
    const doMontaria = ef.do_montaria_pct != null
      ? Math.floor(((participante && participante.montaria && participante.montaria.eh_max) || 0)
                   * (Number(ef.do_montaria_pct) || 0) / 100)
      : null;
    const efeito = doMontaria != null
      ? { tipo: ef.tipo, valor: doMontaria }
      : (reg.modo === 'teste')
        ? { tipo: ef.tipo, valor: ef.valor }
        : { tipo: ef.tipo, valor: (ef.sinal || 1) * (Number(valorTotal) || 0) };
    // Restrição de arma: vem de tecnicas.grupo_armas, não do registro.
    // Ativar Mira (PL,PM,PP) com um arco e trocar para espada não deve manter
    // o bônus — por isso a lista viaja NO EFEITO, e somaModAtaque a consulta
    // a cada golpe. 'Livre' e vazio significam "qualquer arma": grupos = null.
    if (ef.tipo === 'mod_ataque') {
      const grupos = gruposDeArma(tecnica.grupo_armas);
      if (grupos) efeito.grupos = grupos;
    }
    /* Remover Debilitação: o bônus é numa HABILIDADE nomeada ("adicionado à
       sua habilidade Escapar"), não num stat de combate. O nome viaja no
       efeito pelo mesmo motivo que a restrição de arma viaja: quem consome
       precisa saber A QUAL habilidade o número pertence, e o registro não
       chega lá. */
    if (ef.tipo === 'mod_habilidade' && ef.habilidade) efeito.habilidade = ef.habilidade;
    // Escolta: o status mora no aliado, mas a defesa que vale é a de quem
    // ativou — sem esta âncora não há como achar a fonte depois. Provocar e
    // Conduzir Oponente (14/09/2026) seguem a mesma forma: o status mora no
    // inimigo e aponta para quem provocou / quem conduz.
    if (TIPOS_EFEITO_COM_FONTE.includes(ef.tipo) && opcoes && opcoes.fonteInstId) {
      efeito.fonte_inst_id = opcoes.fonteInstId;
    }
    // Quantas casas a condução anda — o registro sabe, o tabuleiro precisa.
    if (ef.tipo === 'conduzido' && ef.casas != null) efeito.casas = ef.casas;
    /* Os Botes (15/09/2026): o que o golpe aplica NO ALVO viaja no efeito do
       atacante — é flag, não escala com o total. Ver dispararAoAcertarEf. */
    if (ef.tipo === 'ao_acertar_ef') {
      Object.assign(efeito, { valor: true, aplica: ef.aplica, rodadas: ef.rodadas, prefixo: ef.prefixo });
    }
    // Golpe Letal e as 5 irmãs (ignora_eh), Disparo Certeiro (ignora_armadura):
    // o efeito mora no ATACANTE (Fase 2, Task 8) e carrega alvo_inst_id pra
    // valer só contra o inimigo declarado — modsDoGolpe é quem lê isto.
    // Sem âncora (opcoes.alvoInstId ausente, caso dos auto-buffs 'self' como
    // Explorar Fraqueza) o efeito segue valendo contra qualquer alvo, como
    // antes desta task.
    if ((ef.tipo === 'ignora_eh' || ef.tipo === 'ignora_armadura') && opcoes && opcoes.alvoInstId) {
      efeito.alvo_inst_id = opcoes.alvoInstId;
    }
    return {
      id,
      nome: tecnica.nome || key,
      icone: reg.icone,
      rodadas_rest: reg.rodadas,
      // consome_em mora na ENTRADA do registro e precisa descer pro status:
      // consumirEvitaGolpe procura `s.consome_em`, não `reg.consome_em`.
      // Sem esta linha a Esquiva nascia inconsumível — o jogador passava num
      // teste Muito Difícil, gastava a ativação livre da rodada, via o chip
      // 🙅 na mesa e levava o golpe inteiro. Ficou assim da Task 5 até
      // 11/09/2026 com a suíte verde, porque TODO teste de evita_golpe
      // montava o status à mão, já com o campo. Ver o teste
      // "o status que a PRODUÇÃO monta", que fecha esse buraco.
      ...(reg.consome_em ? { consome_em: reg.consome_em } : {}),
      efeito,
    };
  });

  let resultado = { ...participante, status_temp: [...semEsta, ...novos] };

  // Ruling T6-A (Fase 2): ataque_extra ALÉM de entrar em status_temp (ícone
  // na mesa) soma direto em pa_ataque_extra — é o contador que o ataque
  // consome antes do pa_rest normal.
  //
  // O contador é ADITIVO de verdade, inclusive ao reaplicar a MESMA técnica:
  // remover a leva anterior de status_temp (acima) não devolve o extra já
  // concedido, então ativar Golpe Duplo duas vezes na mesma rodada dá 2. Só a
  // entrada de status_temp é deduplicada por id. É a regra pretendida — cada
  // ativação custou o seu teste — e não um efeito colateral da dedup.
  // processarViradaDeRodada zera o contador na virada.
  const extraAtaque = novos
    .filter((s) => s.efeito && s.efeito.tipo === 'ataque_extra')
    .reduce((soma, s) => soma + (s.efeito.valor || 0), 0);
  // No limite da carga, a técnica não dá o ataque extra (07/11/2026).
  if (extraAtaque && !participante.sem_acao_extra) {
    resultado = { ...resultado, pa_ataque_extra: (participante.pa_ataque_extra || 0) + extraAtaque };
  }

  // mod_eh_temp é o ÚNICO efeito que muda o snapshot em vez de ser lido
  // on-the-fly: EH é pool com teto, e o combate clampa em eh_max. Emprestar
  // exige subir os dois. A devolução mora em expirarEhTemp.
  // Como a leva anterior foi removida acima, o empréstimo velho tem que ser
  // devolvido ANTES de emprestar de novo — senão reaplicar Heroísmo empilha.
  const devolverAntigo = anteriores
    .filter((s) => s.id === id && s.efeito && s.efeito.tipo === 'mod_eh_temp')
    .reduce((soma, s) => soma + (s.efeito.valor || 0), 0);
  const emprestarNovo = novos
    .filter((s) => s.efeito.tipo === 'mod_eh_temp')
    .reduce((soma, s) => soma + (s.efeito.valor || 0), 0);
  const delta = emprestarNovo - devolverAntigo;
  if (delta !== 0) {
    const ehMax = Math.max(0, (Number(resultado.eh_max) || 0) + delta);
    resultado = {
      ...resultado,
      eh_max: ehMax,
      eh: Math.max(0, Math.min(ehMax, (Number(resultado.eh) || 0) + delta)),
    };
  }
  // C2 (revisão final, 09/09/2026): esta função NÃO marca mais o uso. Ela
  // grava só o efeito no participante recebido — que nos dois call sites de
  // aplicarTeste é o DESTINO do efeito, não necessariamente o ator (Voz de
  // Comando/Pressionar Oponente miram em outros). Chamar marcarTecnicaUsada
  // aqui queimava o uso Único do ALVO em vez do ATOR: Voz de Comando (Único,
  // até 4 aliados) gastava a técnica dos quatro. O uso é anotado à parte
  // pelos dois aplicarTeste, sobre o TESTADOR — ver marcarTecnicaUsada.
  return resultado;
}

/* ── Aplica o efeito de uma MAGIA num participante (puro) ──────────
   Irmã de aplicarEfeitoTecnica, com uma diferença que é a decisão central da
   Fase 1 (spec §5): o VALOR não vem do chamador nem do registro — vem do
   texto do nível, lido por efeitosNoNivel. O registro só diz qual unidade ler
   e com que sinal.

   Por que uma função pura: aplicarTeste/aplicarAcao existem em duas cópias,
   Mestre e Jogador. Essa duplicação já mordeu antes — a cópia do Jogador
   passou meses sem decrementar status_temp. A regra mora aqui; a duplicação
   fica no call site.

   Dona única da regra de não-acumular: reativar a mesma magia no mesmo alvo
   RENOVA rodadas_rest e mantém um único conjunto de status, em vez de somar
   um segundo modificador. Mesma decisão 7 do spec das técnicas.

   Efeito INSTANTÂNEO (dano, cura_pool, dreno_eh) não vira status_temp: ele
   acontece na resolução e acabou. Quem o aplica é a cascata de dano e
   aplicarCuraPool, não esta função. */
/* O PEDIDO DE INVOCAÇÃO (09/11/2026) — o que o efeito `invocar` deixa no
   conjurador para a tela do Mestre resolver (materializarInvocacao):
     { criatura }            o ser do bestiário, pelo nome, do maior nível do
                             registro que o nível lançado alcança;
     { escolha, total, max } o Mestre escolhe; os limites vêm do texto
                             ("totalizando 6 estágios, mas o estágio máximo de
                             cada animal é 2");
     { sintetico, texto }    a ficha sai do texto do nível (fichaSintetica).
   Null quando o texto não dá o que a forma precisa. */
function pedidoDeInvocacao(inv, magia, nivel) {
  const key = magia && magia.key;
  const nivelN = Number(nivel) || 1;
  const base = {
    magia_key: key, magia_nome: (magia && magia.nome) || key, nivel: nivelN,
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
  };
  if (inv.criaturas) {
    const chave = Object.keys(inv.criaturas).map(Number)
      .filter((n) => n <= nivelN).sort((a, b) => b - a)[0];
    return chave != null ? { ...base, criatura: inv.criaturas[chave] } : null;
  }
  const texto = textoDoNivelDaMagia(magia, nivelN);
  if (inv.escolha) {
    const m = /totalizando\s+(\d+)\s+est[áa]gios?.*?m[áa]ximo\s+de\s+cada\s+\S+\s+[ée]\s+(\d+)/i.exec(texto || '');
    return m ? { ...base, escolha: inv.escolha, total: Number(m[1]), max: Number(m[2]) } : null;
  }
  if (inv.sintetico) return texto ? { ...base, sintetico: inv.sintetico, texto } : null;
  return null;
}
/* Quem precisa da aprovação do Mestre para trazer um ser à batalha
   (30/11/2026): o personagem e o que é dele (animal, invocado de PJ). A
   criatura do Mestre já é decisão dele. */
function invocacaoPedeAprovacao(conj) {
  return !!conj && (conj.tipo === 'pj' || conj.dono_pj != null || /^pj:/.test(String(conj.invocado_por || '')));
}
// O texto do nível lançado; sem ele, o do maior nível escrito abaixo.
function textoDoNivelDaMagia(magia, nivel) {
  if (!magia) return '';
  for (let n = Number(nivel) || 1; n >= 1; n--) {
    if (magia['nivel_' + n]) return magia['nivel_' + n];
  }
  return '';
}

function aplicarEfeitoMagia(participante, magia, nivel, opcoes) {
  const key = magia && magia.key;
  const reg = (typeof magiaEfeitoDe === 'function') ? magiaEfeitoDe(key) : null;
  if (!reg) return participante;   // narrativa ou Fase 2 — segue como antes

  const lido = (typeof efeitosNoNivel === 'function') ? efeitosNoNivel(magia, nivel) : {};
  const id = 'mag_' + key;
  const anteriores = Array.isArray(participante.status_temp) ? participante.status_temp : [];
  const semEsta = anteriores.filter((s) => s.id !== id);

  /* A duração vem do BANCO, não do registro: o catálogo já a tem certa e é lá
     que o editor de admin a edita. rodadas null = persiste até o fim da
     batalha, que é o que decrementarStatusTemp já faz.

     duracaoNoNivel e não duracaoEmRodadas: 21 magias escrevem a duração no
     TEXTO DO NÍVEL e deixam 'Variável' na coluna. Para elas, ler a coluna
     devolveria concentração perpétua em vez da contagem certa. Quando o nível
     não diz nada, cai na coluna — que é o caso das 25 da Fase 1. */
  const dur = duracaoNoNivel(magia, nivel);

  /* INVOCAÇÃO (Apelo, 09/11/2026): não vira status — deixa o pedido no
     conjurador, e a tela do Mestre traz a criatura (materializarInvocacao).
     A criatura é a do maior nível do registro que o nível lançado alcança. */
  const inv = reg.efeitos.find((ef) => ef.tipo === 'invocar');
  if (inv) {
    const pend = pedidoDeInvocacao(inv, magia, nivel);
    return pend ? { ...participante, invocacao_pendente: pend } : participante;
  }
  // PURIFICAÇÃO (10/11/2026): tira, não põe — ver purificarParticipante.
  const pur = reg.efeitos.find((ef) => ef.tipo === 'purificar');
  if (pur) return purificarParticipante(participante, lido[pur.unidade]);

  const novos = [];
  reg.efeitos.forEach((ef) => {
    // Instantâneos: acontecem e acabam, não viram status. Quem os aplica são
    // aplicarCurasDaMagia / aplicarCondicoesDaMagia / o golpe.
    if (ef.tipo === 'dano' || ef.tipo === 'cura_pool' || ef.tipo === 'dreno_eh'
        || ef.tipo === 'dreno_ef' || ef.tipo === 'mod_condicao') return;
    /* Efeito de BANDEIRA (Fase 2): `sem_acoes` não tem número — ou o alvo
       está impedido, ou não está. O registro declara `valor: true` e não
       declara `unidade`, exatamente como as técnicas já fazem com
       evita_golpe e ignora_armadura. */
    if (ef.valor !== undefined) {
      /* VISÃO ANIMAL: a bandeira vira NÚMERO aqui — qual escuridão este nível
         vence (1 parcial, 2 total, 3 mágica), lido do texto. O registro não
         guarda o número porque ele escala com o nível da magia, como todo
         número neste catálogo. Nível que não fala de enxergar não grava
         status nenhum. */
      if (ef.tipo === 'visao_escuridao') {
        const ate = (typeof visaoEscuridaoNoNivel === 'function')
          ? visaoEscuridaoNoNivel(magia, nivel) : null;
        if (!ate) return;
        novos.push({
          id, nome: magia.nome || key, icone: reg.icone,
          rodadas_rest: dur.rodadas,
          efeito: { tipo: 'visao_escuridao', valor: ate },
        });
        return;
      }
      novos.push({
        id, nome: magia.nome || key, icone: reg.icone,
        rodadas_rest: dur.rodadas,
        ...(dur.concentracao && opcoes && opcoes.fonteInstId
          ? { concentracao: { ator: opcoes.fonteInstId, magia_key: key } } : {}),
        ...(ef.consome_em ? { consome_em: ef.consome_em } : {}),
        /* TRANSFORMAÇÃO (Licantropia, 22/10/2026): o status leva a forma,
           e a duração em dias e o nível para o fim da batalha gravar a magia
           ativa na ficha (estadoAoEncerrar) — 1 dia é mais que uma luta. */
        ...(ef.tipo === 'transformacao' ? {
          magia_key: key, nivel,
          dura_dias: (typeof duracaoEmDiasDeJogo === 'function') ? duracaoEmDiasDeJogo(magia, nivel) : null,
        } : {}),
        efeito: { tipo: ef.tipo, valor: ef.valor, ...(ef.subraca ? { subraca: ef.subraca } : {}) },
      });
      return;
    }

    const bruto = lido[ef.unidade];
    // Unidade declarada que o texto não tem: o teste de acordo (spec §5.3)
    // existe pra isso não chegar aqui. Chegando, não inventa zero — pula.
    if (bruto == null) return;

    const efeito = { tipo: ef.tipo, valor: (ef.sinal || 1) * bruto };
    /* DIFICULDADE DE HABILIDADE (12/09/2026): o número diz quantos degraus; QUAL
       habilidade vem do mesmo texto do nível. Sem nome legível ("das
       habilidades", sem dizer quais) o status não nasce — um degrau que não
       sabe onde morder seria bônus em tudo. */
    if (ef.tipo === 'mod_dificuldade') {
      const alvosDif = (typeof habilidadesDaDificuldade === 'function')
        ? habilidadesDaDificuldade(magia, nivel) : null;
      if (!alvosDif) return;
      efeito.habilidades = alvosDif.habilidades;
      efeito.grupos = alvosDif.grupos;
    }
    if (ef.elemento !== undefined) efeito.elemento = ef.elemento;
    if (ef.base) efeito.base = true;
    // Cura por rodada: QUAL poço ela enche (10/11/2026).
    if (ef.tipo === 'cura_por_rodada') efeito.pool = ef.pool === 'ef' ? 'ef' : 'eh';
    /* ESCALADA: o valor CRESCE a cada virada de rodada, em vez de ficar parado
       até expirar. Doenças nível 9: "Reduz 7 colunas de ataque [...] a cada
       rodada a penalidade aumenta 2 pontos (menos 9, menos 11, menos 13..)".

       O passo vem do TEXTO (escaladaNoNivel), como todo número; o registro só
       diz que esta magia escala. Nasce com o mesmo sinal do valor — penalidade
       que cresce fica mais negativa, e um bônus que crescesse ficaria mais
       positivo sem código novo. */
    if (ef.escala && typeof escaladaNoNivel === 'function') {
      const passo = escaladaNoNivel(magia, nivel);
      if (passo) efeito.escalada = (ef.sinal || 1) * passo;
    }

    // Restrição de arma: mesma mecânica das técnicas. Ativar Arqueirismo com
    // arco e trocar para espada não pode manter o bônus — somaModAtaque
    // consulta ef.grupos a cada golpe.
    if (ef.tipo === 'mod_ataque' && reg.grupo_armas) {
      const grupos = gruposDeArma(reg.grupo_armas);
      if (grupos) efeito.grupos = grupos;
    }
    // Vigília (12/09/2026): mod_habilidade precisa do NOME da habilidade no
    // efeito, como Remover Debilitação faz nas técnicas — somaModHabilidade
    // casa por ele.
    if (ef.tipo === 'mod_habilidade' && ef.habilidade) efeito.habilidade = ef.habilidade;

    novos.push({
      id,
      nome: magia.nome || key,
      icone: reg.icone,
      rodadas_rest: dur.rodadas,
      ...(dur.concentracao && opcoes && opcoes.fonteInstId
        ? { concentracao: { ator: opcoes.fonteInstId, magia_key: key } } : {}),
      /* consome_em desce POR EFEITO, não pela entrada.

         As técnicas põem no registro inteiro porque lá cada entrada tem um
         consumo só. Oferenda não: `mod_nivel_magia` morre na próxima magia,
         e `sem_cura_ef` dura as 10 rodadas. Copiar do nível da entrada
         apagaria os dois juntos. */
      ...(ef.consome_em ? { consome_em: ef.consome_em } : {}),
      efeito,
    });
  });

  if (!novos.length) return participante;
  let resultado = { ...participante, status_temp: [...semEsta, ...novos] };

  /* mod_eh_temp é o ÚNICO que muda o snapshot em vez de ser lido on-the-fly:
     EH é pool com teto e o combate clampa em eh_max, então emprestar exige
     subir os dois. A devolução mora em expirarEhTemp.

     Como a leva anterior foi removida acima, o empréstimo velho tem que ser
     devolvido ANTES de emprestar de novo — senão relançar Bênção empilha o
     teto. Mesmo cuidado (e mesmo bug evitado) de aplicarEfeitoTecnica. */
  const devolverAntigo = anteriores
    .filter((s) => s.id === id && s.efeito && s.efeito.tipo === 'mod_eh_temp')
    .reduce((soma, s) => soma + (s.efeito.valor || 0), 0);
  const emprestarNovo = novos
    .filter((s) => s.efeito.tipo === 'mod_eh_temp')
    .reduce((soma, s) => soma + (s.efeito.valor || 0), 0);
  const delta = emprestarNovo - devolverAntigo;
  if (delta !== 0) {
    const ehMax = Math.max(0, (Number(resultado.eh_max) || 0) + delta);
    resultado = {
      ...resultado,
      eh_max: ehMax,
      eh: Math.max(0, Math.min(ehMax, (Number(resultado.eh) || 0) + delta)),
    };
  }
  /* mod_ef_temp (Força da Montanha, 12/09/2026): o espelho exato do acima na
     energia física — sobe teto e valor, devolve a leva antiga antes, e a
     devolução natural mora em expirarEhTemp. */
  const somaEf = (lista) => lista
    .filter((s) => s.efeito && s.efeito.tipo === 'mod_ef_temp')
    .reduce((acc, s) => acc + (s.efeito.valor || 0), 0);
  const deltaEf = somaEf(novos) - somaEf(anteriores.filter((s) => s.id === id));
  if (deltaEf !== 0) {
    const efMax = Math.max(0, (Number(resultado.ef_max) || 0) + deltaEf);
    resultado = {
      ...resultado,
      ef_max: efMax,
      /* Piso EF_MORTE, não 0 (14/11/2026, auditoria item 37) — o mesmo da
         devolução em expirarEhTemp. EF negativa é o caído-vivo: com piso 0,
         +5 num caído em −8 o levava a 0 em vez de −3, uma cura de graça. */
      ef: Math.max(EF_MORTE, Math.min(efMax, (Number(resultado.ef) || 0) + deltaEf)),
    };
  }
  return resultado;
}

/* ── Em que fase da evocação esta magia está, para este conjurador? ─
   Uma pergunta, três respostas, e as duas abas (Magia e Apoio) mais os dois
   lados (Mestre e Jogador) precisam responder igual — por isso mora aqui.

     'bloqueada' → Ritual e afins: não se evoca em batalha;
     'largada'   → canalização de N rodadas que ainda não começou. A ação
                   COBRA e prende o conjurador, mas não ataca nem cura;
     'resolucao' → instantânea, ou canalização que chegou a zero. É agora que
                   o dado rola e o efeito acontece.

   O dado NÃO é rolado na largada de propósito: a rolagem é o golpe, e o golpe
   acontece quando a magia sai. Rolar antes deixaria o jogador ver o resultado
   e decidir se vale a pena continuar canalizando. */
function faseDeEvocacao(ator, magia) {
  const cat = (magia && magia.catalogo) || magia;
  const ev = evocacaoEmRodadas(cat);
  if (ev.bloqueada) return 'bloqueada';
  if (!ev.rodadas) return 'resolucao';
  /* 1 RODADA rola AGORA (28/09/2026): "A rolagem do dado é na vez do jogador
     normalmente, o efeito da magia que é no final da rodada." Não é
     canalização: quem guarda o efeito para depois é guardarMagiaPendente. */
  if (ev.rodadas === 1) return 'resolucao';
  const evocandoEsta = !!(ator && ator.evocando && magia && ator.evocando.magia_key === magia.key);
  if (!evocandoEsta) return 'largada';
  /* Já está canalizando ESTA magia. Com o contador em zero, resolve.

     Com o contador AINDA CORRENDO devolve 'presa', e NÃO 'largada': largar de
     novo chamaria iniciarEvocacao outra vez, recobrando o karma e reiniciando
     a contagem. Na prática o conjurador nem chega aqui — evocacaoPrendeAcao
     tira a ação dele e a vez passa sozinha —, mas a função é pura e o painel
     do Mestre inspeciona qualquer participante, não só o da vez. Responder
     errado fora do turno seria uma armadilha esperando um call site novo. */
  if (evocacaoPronta(ator)) return 'resolucao';
  return 'presa';
}

/* ── Texto do passo de apoio para a Central de Mensagens (puro) ────
   Quatro frases, uma por desfecho. Existe para os dois handlers não
   divergirem na redação — e porque "lançou X em Y" era mentira quando a magia
   só COMEÇOU a ser evocada e nada aconteceu ainda.

   PT literal, como as outras chamadas de registrar_evento_mesa. */
function textoPassoDeApoio(fase, nomeAtor, magia, nomeAlvo, resistiu) {
  const cat = (magia && magia.catalogo) || magia;
  if (fase === 'iniciou') {
    const n = evocacaoEmRodadas(cat).rodadas;
    return `${nomeAtor} começou a evocar ${magia.nome} — ${n} rodada(s) até resolver`;
  }
  if (fase === 'perdeu') {
    return `${nomeAtor} concluiu ${magia.nome}, mas o alvo não era mais válido`;
  }
  if (fase === 'falhou_teste') {
    const t = (typeof testeHabilidadeNoNivel === 'function')
      ? testeHabilidadeNoNivel(cat, magia.nivel) : null;
    return t
      ? `${nomeAtor} lançou ${magia.nome} — falhou no teste de ${t.habilidade}`
      : `${nomeAtor} lançou ${magia.nome} — falhou no teste`;
  }
  // A resistência agora é do alvo (18/11/2026): ainda não se sabe se pegou.
  if (magia.resistencia) return `${nomeAtor} lançou ${magia.nome} em ${nomeAlvo} — falta o teste de resistência`;
  if (resistiu) return `${nomeAtor} lançou ${magia.nome} em ${nomeAlvo} — resistiu`;
  return `${nomeAtor} lançou ${magia.nome} em ${nomeAlvo} (${textoEfeitoMagia(magia)})`;
}

/* A MESMA linha de log, com a data da cura natural quando houver.

   Não é pura, e por isso é separada: para saber QUANDO a doença passa é
   preciso a data atual do jogo, que mora em historias.data_jogo_atual.

   A ida ao banco é condicional — só acontece quando o texto do nível promete
   um prazo de cura, o que hoje é uma magia em 238. Toda outra magia devolve na
   hora, sem viagem nenhuma. Falha de rede também cai no texto sem data: o
   registro do evento é mais importante que o enfeite. */
function textoPassoDeApoioComCura(fase, nomeAtor, magia, nomeAlvo, resistiu, historiaId, lang) {
  const base = textoPassoDeApoio(fase, nomeAtor, magia, nomeAlvo, resistiu);
  const cat = (magia && magia.catalogo) || magia;
  const temPrazo = fase === 'resolveu' && !resistiu && historiaId
    && typeof curaEmDiasNoNivel === 'function' && curaEmDiasNoNivel(cat, magia && magia.nivel);
  if (!temPrazo) return Promise.resolve(base);
  return supabaseClient.from('historias').select('data_jogo_atual').eq('id', historiaId).maybeSingle()
    .then(({ data, error }) => {
      if (error) return base;
      const extra = textoCuraNatural(cat, magia.nivel, data && data.data_jogo_atual, lang);
      return extra ? `${base} · ${extra}` : base;
    })
    .catch(() => base);
}

/* ── Um passo de magia de apoio: larga a evocação ou resolve (puro) ─
   A evocação canalizada só existe de verdade quando ALGUÉM a inicia, e essa
   decisão precisa ser a mesma nos dois lados — Mestre (aplicarApoio) e
   Jogador (handleApoio). Por isso mora aqui, e não nos dois handlers.

   Dois passos, decididos pelo estado do conjurador:

     1. LARGADA — magia de N rodadas e o conjurador ainda não a está evocando.
        Cobra karma e 1 PA, grava `evocando`, NÃO toca no alvo.
     2. RESOLUÇÃO — magia instantânea, ou canalização que chegou a zero.
        Aplica o efeito. Cobra karma e PA só se ainda não cobrou na largada.

   O alvo é REVALIDADO na resolução (spec §4.3): quem morreu, desistiu ou
   virou alvo inválido no meio some, e a magia resolve sem efeito — o karma já
   foi gasto.

   Devolve { participantes, fase } com fase 'iniciou' | 'resolveu' | 'perdeu'. */
function passoDeApoio(arr, atorIdx, alvoIdx, magia, custoKarma, resistiu, falhouTeste, jaPago) {
  const next = [...arr];
  const ator = next[atorIdx];
  const k = Math.max(0, custoKarma || 0);
  const cat = (magia && magia.catalogo) || magia;
  const ev = evocacaoEmRodadas(cat);
  const evocandoEsta = !!(ator.evocando && ator.evocando.magia_key === magia.key);

  // 1. Largada da canalização. A de 1 rodada não canaliza: rola na vez e o
  // efeito sai no fim da rodada (magia pendente, 28/09/2026). `jaPago`: é a
  // resolução dessa pendente, que já cobrou PA, karma e Oferenda.
  if (ev.rodadas > 1 && !evocandoEsta && !jaPago) {
    next[atorIdx] = iniciarEvocacao(ator, { ...cat, key: magia.key },
      magia.nivel, [next[alvoIdx] && next[alvoIdx].inst_id].filter(Boolean), k);
    return { participantes: next, fase: 'iniciou' };
  }

  // 2. Resolução. Quem estava canalizando já pagou na largada.
  if (jaPago) {
    const { magia_pendente, ...semPendente } = ator;
    next[atorIdx] = semPendente;
  } else if (evocandoEsta) {
    const { evocando, ...semEvocacao } = ator;
    next[atorIdx] = semEvocacao;
  } else {
    // A instantânea não gasta PA, só a cota da rodada (debitarAcaoDaMagia).
    next[atorIdx] = {
      ...debitarAcaoDaMagia(ator, magia),
      karma:   Math.max(0, (ator.karma   || 0) - k),
    };
  }
  // A magia SAIU: queima a Oferenda, que vale para uma só. Vem depois do
  // débito porque o nível ampliado já foi lido lá atrás, na montagem da lista.
  if (!jaPago) next[atorIdx] = consumirOferenda(next[atorIdx], magia);

  /* AURA: o efeito não é num alvo escolhido, é em TODOS os válidos dentro do
     raio a partir do conjurador. Aura Divina é a única da Fase 1/2 assim.
     Quando não há posição (setup), alvosDeAura devolve null e a magia cai no
     caminho de alvo único — melhor do que não fazer nada. */
  /* TESTE DE HABILIDADE REPROVADO: a magia saiu e não pegou.

     Sai ANTES da aura e antes do alvo único, porque o teste é do CONJURADOR e
     vale para a magia inteira — reprovado, não há em quem aplicar, nem numa
     aura de vinte pessoas. O karma e o PA já foram cobrados acima: pagar pela
     tentativa é a regra, como no teste de resistência do alvo. */
  if (falhouTeste) return { participantes: next, fase: 'falhou_teste' };

  const reg = magiaEfeitoDe(magia.key);
  /* A RESISTÊNCIA É DO ALVO (18/11/2026): com teste no texto, o alvo rola
     2d10 depois (ou aceita) — ver A RESISTÊNCIA DO ALVO. */
  const efeitoEm = (p) => (magia.resistencia
    ? comResistenciaPendente(p, pendenciaDoApoio(p, magia, next[atorIdx]))
    : aplicarEfeitoApoio(p, magia, next[atorIdx].inst_id));
  if (reg && reg.area === 'aura') {
    const atingidos = alvosDeAura(cat, next[atorIdx], next, magia.nivel);
    /* A AURA FICA (29/11/2026, usuário: "Se o Galadar evoca a magia Aura Divina
       agora, e daqui 2 rodadas aparece uma criatura nova na batalha, o efeito
       não atinge ela"). Com raio e duração, a aura deixa no conjurador uma
       marca (status aura_ativa) que conta as rodadas como qualquer status; quem
       entra no raio depois recebe o efeito por aplicarAurasAtivas. */
    if (atingidos && !magia.resistencia) {
      next[atorIdx] = comAuraAtiva(next[atorIdx], magia,
        { raio: parseAlcance(cat && cat.alcance), hostil: reg.alvo === 'inimigo' });
    }
    if (atingidos && atingidos.length) {
      const ids = new Set(atingidos.map((p) => p.inst_id));
      for (let i = 0; i < next.length; i++) {
        if (ids.has(next[i].inst_id)) {
          next[i] = efeitoEm(next[i]);
        }
      }
      return { participantes: next, fase: 'resolveu', atingidos: atingidos.map((p) => p.nome) };
    }
    // Ninguém válido no raio: a magia saiu e não pegou em ninguém — por ora;
    // a aura segue de pé para quem chegar.
    if (atingidos) return { participantes: next, fase: 'perdeu' };
  }

  const alvoP = next[alvoIdx];
  const alvoSumiu = !alvoP || alvoP.status === 'morto' || alvoP.status === 'desistiu'
    || !alvoPermitidoParaMagia(alvoP, magia.key, cat, magia.nivel).pode;
  if (resistiu === true || alvoSumiu) {
    return { participantes: next, fase: alvoSumiu ? 'perdeu' : 'resolveu' };
  }
  next[alvoIdx] = efeitoEm(alvoP);
  /* ATÉ N ALVOS (10/11/2026: Restauração Coletiva, Súplica à Ganis, Espírito
     Felino, Peso de Selimon). O alvo escolhido e mais N−1 do mesmo lado dele,
     dentro do alcance — ver extrasDoApoio. */
  const extras = (reg && reg.alvos_auto) ? extrasDoApoio(next, atorIdx, alvoIdx, magia, cat) : [];
  extras.forEach((i) => { next[i] = efeitoEm(next[i]); });
  if (extras.length) {
    return { participantes: next, fase: 'resolveu', extras: extras.map((i) => next[i].inst_id),
      atingidos: [alvoP.nome, ...extras.map((i) => next[i].nome)] };
  }
  return { participantes: next, fase: 'resolveu' };
}

/* Os outros alvos de uma magia de "até N alvos" (puro). Do mesmo lado do alvo
   escolhido, dentro do alcance do conjurador, e válidos para a magia. A cura
   vai primeiro em quem perdeu mais (EF conta o dobro: é a que mata); o resto,
   em quem está mais perto. Sem posição no tabuleiro, só o alvo escolhido. */
function extrasDoApoio(arr, atorIdx, alvoIdx, magia, cat) {
  const reg = magiaEfeitoDe(magia.key);
  const teto = Math.max(0, (Number(reg && reg.alvos) || 1) - 1);
  const ator = arr[atorIdx]; const alvo = arr[alvoIdx];
  if (!teto || !ator || !alvo || !posValida(ator.pos)) return [];
  const raio = parseAlcance(cat && cat.alcance);
  if (raio == null || raio <= 0) return [];
  const lado = ladoNaBatalha(alvo);
  const cura = reg.efeitos.some((e) => e.tipo === 'cura_pool' || e.tipo === 'cura_por_rodada');
  const perdido = (p) => 2 * Math.max(0, (Number(p.ef_max) || 0) - (Number(p.ef) || 0))
    + Math.max(0, (Number(p.eh_max) || 0) - (Number(p.eh) || 0));
  // Em casas, como o tabuleiro conta (o maior dos dois eixos).
  const perto = (p) => Math.max(Math.abs(p.pos.x - ator.pos.x), Math.abs(p.pos.y - ator.pos.y));
  const dentro = alvosNoRaio({ ...cat, key: magia.key }, ator.pos, raio, arr, magia.nivel) || [];
  return dentro
    .filter((p) => !mesmoParticipante(p, alvo) && ladoNaBatalha(p) === lado && !ehReforco(p))
    .sort((a, b) => (cura ? perdido(b) - perdido(a) : 0) || perto(a) - perto(b))
    .slice(0, teto)
    .map((p) => arr.findIndex((q) => mesmoParticipante(q, p)))
    .filter((i) => i >= 0);
}

/* ── Curas de uma magia, aplicadas de uma vez (puro) ───────────────
   A ponte entre o registro e aplicarCuraPool. Existe porque a cura é
   INSTANTÂNEA: não vira status_temp, então aplicarEfeitoMagia a ignora de
   propósito — mas alguém precisa aplicá-la, senão Curas Físicas é uma magia
   que não faz nada.

   A inversão em morto-vivo entra aqui, onde o alvo está à mão. */
/* ── Quando a doença passa sozinha (puro) ──────────────────────────
   Pedido do usuário, 12/09/2026: "na magia Doenças busque a data atual do
   jogo, e conte a partir disso a quantidade de dias para a cura natural".

   O prazo está no texto do nível ("o tempo de cura é de 3 dias"; no 9, "de
   duas semanas") e a data atual está em historias.data_jogo_atual. Aqui as
   duas se encontram: prazo + data = a data em que o alvo sara.

   Devolve null quando falta qualquer uma das pontas — magia sem prazo, ou
   história sem data definida. Null é "não há data a mostrar", não erro: a
   doença acontece do mesmo jeito, e a condição já foi aplicada. */
function curaNaturalDaMagia(magia, nivel, dataJogo) {
  if (typeof curaEmDiasNoNivel !== 'function' || typeof somarDiasFantasy !== 'function') return null;
  const dias = curaEmDiasNoNivel(magia, nivel);
  if (!dias) return null;
  const data = somarDiasFantasy(dataJogo, dias);
  return data ? { dias, data } : null;
}

/* Texto pronto para o log: "sara em 3 dias — 14 de Mês do Ouro, ano 12".
   O prazo aparece MESMO sem data de jogo definida, porque o número sozinho já
   serve ao Mestre; o que some é a data. */
function textoCuraNatural(magia, nivel, dataJogo, lang) {
  if (typeof curaEmDiasNoNivel !== 'function') return '';
  const dias = curaEmDiasNoNivel(magia, nivel);
  if (!dias) return '';
  const en = lang === 'en';
  const prazo = en ? `heals in ${dias} day${dias === 1 ? '' : 's'}`
                   : `sara em ${dias} dia${dias === 1 ? '' : 's'}`;
  const c = curaNaturalDaMagia(magia, nivel, dataJogo);
  if (!c) return prazo;
  const quando = (typeof formatarDataFantasy === 'function')
    ? formatarDataFantasy(c.data, lang) : '';
  return quando ? `${prazo} — ${quando}` : prazo;
}

/* ── Condições de ficha mexidas por magia (puro) ───────────────────
   Irmã de aplicarCurasDaMagia, e existe pelo mesmo motivo: mudar uma condição
   é INSTANTÂNEO, não vira status_temp, então aplicarEfeitoMagia a ignora de
   propósito — mas alguém tem que aplicá-la.

   Doenças é a primeira magia a mexer em condição ("Reduz 25 de Saúde"). A
   ponte é curta porque o snapshot de batalha JÁ carrega `condicoes` e já as
   devolve para pj.estado_atual.condicoes ao salvar: o que faltava era o
   caminho da magia até lá. Usa aplicarDeltaCondicao, a mesma função dos
   itens, para a escala −50..+50 e o clamp serem um só em todo o jogo. */
function aplicarCondicoesDaMagia(alvoP, magia, nivel) {
  const reg = (typeof magiaEfeitoDe === 'function') ? magiaEfeitoDe(magia && magia.key) : null;
  if (!reg || !alvoP) return alvoP;
  const mexem = reg.efeitos.filter((ef) => ef.tipo === 'mod_condicao');
  if (!mexem.length) return alvoP;
  const lido = (typeof efeitosNoNivel === 'function') ? efeitosNoNivel(magia, nivel) : {};

  let out = alvoP;
  mexem.forEach((ef) => {
    const bruto = lido[ef.unidade];
    // Nível cujo texto não traz a unidade: Doenças mexe em Saúde nos níveis
    // 1 a 7 e troca para coluna de ataque no 9. Não inventa zero.
    if (bruto == null || !ef.condicao) return;
    // sinal +1 = melhora = TIRA da barra (0 ideal … 100 pior, 27/09/2026).
    const delta = -(ef.sinal || 1) * bruto;
    out = { ...out, condicoes: condicoesComDelta(out.condicoes, ef.condicao, delta) };
  });
  return out;
}

function aplicarCurasDaMagia(alvoP, magia, nivel) {
  const reg = (typeof magiaEfeitoDe === 'function') ? magiaEfeitoDe(magia && magia.key) : null;
  if (!reg) return alvoP;
  const curas = reg.efeitos.filter((ef) => ef.tipo === 'cura_pool');
  if (!curas.length) return alvoP;
  const lido = (typeof efeitosNoNivel === 'function') ? efeitosNoNivel(magia, nivel) : {};
  // `sinal: -1` no registro = CUSTO, não cura. É o sangue da Oferenda, e usa o
  // mesmo caminho invertido do efeito inverso em morto-vivo.
  const inverterPorRaca = efeitoInverteNoAlvo(alvoP, magia.key);
  return curas.reduce((p, ef) => {
    const inverter = inverterPorRaca || (ef.sinal || 1) < 0;
    const valor = lido[ef.unidade];
    if (valor == null) return p;
    return aplicarCuraPool(p, ef.pool, valor, { inverter });
  }, alvoP);
}

/* ── Cura de pool (puro) ───────────────────────────────────────────
   DISTINTA de mod_eh_temp, e a distinção é a regra: cura PREENCHE o pool até
   o teto; mod_eh_temp LEVANTA o teto e enche junto. Curas Espirituais num
   alvo com a EH cheia não faz nada; Bênção no mesmo alvo dá +5 acima.

   opcoes.inverter — "esta magia possui o efeito inverso em mortos-vivos":
   a mesma cura queima o pool em vez de enchê-lo. Piso 0.

   statusPorPools roda no fim porque encher a EH de quem desmaiou reativa, e
   esvaziá-la derruba. */
/* Quanto um passo de apoio CUROU (29/11/2026, estatísticas da batalha): a soma
   do que cada combatente ganhou de EF + EH entre o antes e o depois. Perda não
   conta (o sangue da Oferenda não é "cura negativa"). */
function curaDoPasso(antes, depois) {
  if (!Array.isArray(antes) || !Array.isArray(depois)) return 0;
  const mapa = new Map(antes.filter(Boolean).map((p) => [p.inst_id, p]));
  return depois.reduce((soma, d) => {
    const a = d && mapa.get(d.inst_id);
    if (!a) return soma;
    const ganho = ((Number(d.ef) || 0) + (Number(d.eh) || 0)) - ((Number(a.ef) || 0) + (Number(a.eh) || 0));
    return soma + Math.max(0, ganho);
  }, 0);
}

function aplicarCuraPool(p, pool, valor, opcoes) {
  if (!p || (pool !== 'eh' && pool !== 'ef')) return p;
  const v = Math.max(0, Math.floor(Number(valor) || 0));
  if (!v) return p;
  const inverter = !!(opcoes && opcoes.inverter);
  /* Oferenda: "enquanto este efeito durar, você não poderá recuperar sua
     energia física DE NENHUMA FORMA". A bandeira barra a cura de EF venha ela
     de onde vier — outra magia, item, edição do Mestre pela barra. Não barra
     o CUSTO: tirar EF continua valendo, senão a própria Oferenda não cobraria
     o sangue que ela oferece. */
  if (!inverter && pool === 'ef' && statusTemEfeito(p, 'sem_cura_ef')) return p;
  const atual = Number(p[pool]) || 0;
  const teto  = Number(p[pool + '_max']) || 0;
  const novo = inverter
    ? Math.max(0, atual - v)
    : Math.min(teto, atual + v);
  const curado = { ...p, [pool]: novo };
  return statusPorPools(!inverter && novo > atual ? acordarPelaCura(curado) : curado);
}

/* ── A CURA ACORDA (10/11/2026) ─────────────────────────────────────
   Usuário: "adicione a função de acordar aliado com cura, seja de EF ou EH."
   Quem está desmaiado e recebe cura de verdade (o poço subiu) — de magia, de
   cura por rodada, de item — acorda na hora: o zz de 4 rodadas sai, e a marca
   desmaio_cumprido o mantém de pé mesmo que a EF ainda esteja em zero ou
   menos (a mesma regra de quando o zz acaba sozinho, ver desmaioPorDanoNaEf).
   Acorda com as ações da rodada, como quem acorda na virada. Morto não
   acorda: a morte é do Mestre. Puro. */
function acordarPelaCura(p) {
  if (!p || p.status !== 'desmaiado') return p;
  const lista = Array.isArray(p.status_temp) ? p.status_temp : [];
  const semZz = lista.filter((s) => !(s && s.efeito && s.efeito.tipo === 'desmaio_ef'));
  return acoesDaRodadaNova({ ...p, status_temp: semZz, desmaio_cumprido: true, status: 'ativo' });
}

/* ── PURIFICAÇÃO (10/11/2026): os efeitos negativos que ela tira (puro) ──
   "Remove N efeitos negativos do alvo": veneno e sangramento, a queda, a
   distração, o ferimento, o impedimento de agir, e toda penalidade de magia
   ou técnica (valor abaixo de zero). O zz do desmaio NÃO é efeito: quem
   acorda o caído é a cura. Tira os mais antigos primeiro. */
const PURIFICA_TIPOS = ['dano_por_rodada', 'sem_acoes', 'sem_cura_ef', 'derrubado', 'distraido', 'provocado'];
const PURIFICA_IDS = ['fc_', 'caido:', 'sangramento:', 'ferido:', 'distraido:', 'derrubado:'];
/* ONDE MENOS É MELHOR (14/11/2026, auditoria item 11). "Penalidade = valor
   abaixo de zero" vale para ataque, defesa, velocidade, EH, resistências e
   dano causado — mas nestes três o número a menos PROTEGE quem o carrega:
     • dano_recebido_pct −75/−50/−25 → Aparar, Desviar, Combate com Escudo;
     • mod_dano_max −N               → Pele de Árvore (o teto de quem bate nela);
     • mod_dificuldade −N            → Amizade, Conhecimento, Sombra… (teste
                                       mais fácil). Positivo é a Alucinação, que
                                       deixa o teste do enganado mais difícil.
   Neles o efeito ruim é o POSITIVO. Antes a Purificação tirava a defesa de
   quem a recebia, às vezes antes do próprio veneno. */
const TIPOS_MENOS_E_MELHOR = ['dano_recebido_pct', 'mod_dano_max', 'mod_dificuldade'];
function efeitoNegativo(s) {
  if (!s || !s.efeito) return false;
  const tipo = s.efeito.tipo;
  if (tipo === 'desmaio_ef') return false;
  if (PURIFICA_TIPOS.includes(tipo)) return true;
  const id = typeof s.id === 'string' ? s.id : '';
  if (PURIFICA_IDS.some((pre) => id.startsWith(pre))) return true;
  if (typeof s.efeito.valor !== 'number') return false;
  return TIPOS_MENOS_E_MELHOR.includes(tipo) ? s.efeito.valor > 0 : s.efeito.valor < 0;
}
function purificarParticipante(p, quantos) {
  const n = Math.max(0, Math.floor(Number(quantos) || 0));
  const lista = Array.isArray(p && p.status_temp) ? p.status_temp : [];
  if (!n || !lista.length) return p;
  /* Um mesmo efeito pode morar em vários status com o MESMO id (Fúria grava
     quatro): tira por id, e cada id conta um. */
  const ids = [];
  lista.forEach((s) => { if (efeitoNegativo(s) && !ids.includes(s.id) && ids.length < n) ids.push(s.id); });
  if (!ids.length) return p;
  const removidos = lista.filter((s) => ids.includes(s.id));
  let out = { ...p, status_temp: lista.filter((s) => !ids.includes(s.id)) };
  out = expirarEhTemp(out, removidos);
  return statusPorPools(out);
}

/* ── CURA POR RODADA (10/11/2026): Bênção de Plandis e Esplendor da Vida ──
   O espelho de processarDanoPorRodada: cada status cura_por_rodada enche o
   seu poço na virada, antes do decremento (o último efeito vale). Acorda o
   desmaiado, como toda cura. Puro. */
function processarCuraPorRodada(p) {
  const lista = (Array.isArray(p.status_temp) ? p.status_temp : [])
    .filter((s) => s.efeito && s.efeito.tipo === 'cura_por_rodada' && (s.efeito.valor || 0) > 0);
  if (!lista.length) return { participante: p, eventos: [], total: 0 };
  let out = p;
  const eventos = [];
  lista.forEach((s) => {
    const pool = s.efeito.pool === 'ef' ? 'ef' : 'eh';
    const antes = Number(out[pool]) || 0;
    out = aplicarCuraPool(out, pool, s.efeito.valor);
    const ganho = (Number(out[pool]) || 0) - antes;
    if (ganho > 0) eventos.push({ nome: s.nome, valor: ganho, pool });
  });
  return { participante: out, eventos, total: eventos.reduce((a, e) => a + e.valor, 0) };
}

/* ── Dreno de EH do Toque Gélido (puro) ────────────────────────────
   "Se for um ataque na energia física do alvo, 25% do dano é convertido em
   energia heroica para você, PODENDO ULTRAPASSAR SEU LIMITE".

   É o único efeito da Fase 1 que passa do eh_max de propósito, e por isso NÃO
   usa aplicarCuraPool: o teto é justamente o que ele ignora. Recebe o dano
   que CHEGOU NA EF, não o dano bruto — a conversão é sobre o que atravessou
   a cascata, como o texto diz ("se for um ataque na energia física"). */
function aplicarDrenoEh(conjurador, danoNaEf) {
  if (!conjurador) return conjurador;
  const ganho = Math.floor(Math.max(0, Number(danoNaEf) || 0) * 0.25);
  if (!ganho) return conjurador;
  return { ...conjurador, eh: (Number(conjurador.eh) || 0) + ganho };
}

/* ── O alvo é válido para esta magia? (puro) ───────────────────────
   Três magias da Fase 1 restringem o alvo no próprio texto do catálogo, e a
   decisão 7 do spec é que isso vale como REGRA: alvo inválido nem fica
   selecionável.

   O dado já estava no snapshot: criatura carrega `raca: c.tipo`
   (montarSnapshots), e criaturas.tipo tem exatamente os valores que as magias
   pedem — Animal 74, Morto 18, Demônio 13. Nenhuma mudança de schema.

   Um PJ nunca tem raça Demônio, Morto ou Animal, então a restrição nunca
   dispara sobre personagens — que é o resultado correto, não um furo.

   Molde de tecnicaPermitida: devolve { pode, motivo } pra UI pôr o motivo no
   tooltip em vez de só desabilitar sem explicação. */
function alvoPermitidoParaMagia(alvoP, magiaKey, magia, nivel) {
  // Milagre (22/10/2026): vampiro, lobisomem e PJ sem religião não recebem.
  if (magia && magia.classe === 'Milagre' && alvoP && typeof alvoDeMilagreBloqueado === 'function') {
    /* Snapshot montado antes de 22/10/2026 não tem `deus`: ausência não é
       "sem religião" — não dá para conferir, então a religião libera (mesma
       convenção do teto de estágio). Vampiro e lobisomem seguem valendo. */
    const semCampoDeus = alvoP.tipo !== 'criatura' && !Object.prototype.hasOwnProperty.call(alvoP, 'deus');
    const atorAlvo = alvoP.tipo === 'criatura'
      ? { tipo: 'criatura', subtipo: alvoP.subtipo || null }
      : { tipo: 'pj', deus: semCampoDeus ? '(sem registro)' : alvoP.deus, subraca: alvoP.subraca || null };
    const b = alvoDeMilagreBloqueado(atorAlvo);
    if (b) return { pode: false, motivo: b.motivo };
  }
  const reg = (typeof magiaEfeitoDe === 'function') ? magiaEfeitoDe(magiaKey) : null;
  if (!reg) return { pode: true, motivo: null };

  if (reg.so_racas) {
    const raca = alvoP && alvoP.raca;
    if (!raca) return { pode: false, motivo: 'raca' };
    if (!reg.so_racas.includes(raca)) return { pode: false, motivo: 'raca' };
  }

  /* TETO DE ESTÁGIO (Fase 2): Esconjuração diz "Afeta criaturas de até
     estágio N", e o N escala com o nível da magia — 1 → 9 → 17.

     Duas ausências, dois tratamentos diferentes, e a distinção importa:
       • sem `magia`/`nivel` na chamada → quem chamou não quer conferir o
         teto (é o caso das chamadas de UI que só filtram raça). Passa.
       • com a magia, mas alvo SEM `estagio` → snapshot antigo, montado antes
         de o campo existir. Passa e NÃO bloqueia: recusar um alvo que talvez
         fosse válido é pior que deixar o Mestre arbitrar, e o log marca. */
  if (reg.teto_estagio && magia && nivel != null) {
    const teto = (typeof tetoEstagioNoNivel === 'function')
      ? tetoEstagioNoNivel(magia, nivel) : null;
    const est = alvoP && alvoP.estagio;
    if (teto != null && est != null && Number(est) > teto) {
      return { pode: false, motivo: 'estagio' };
    }
  }
  return { pode: true, motivo: null };
}

/* Milagre de DANO (Fogo Divino, Flecha Divina…, revisão final de
   22/10/2026): a aba Magia mira pela lista de ataque, que não passa por
   alvoPermitidoParaMagia. Esta função responde para o alvo escolhido: null
   = serve; senão o motivo (alvo_milagre_*). Só olha a regra dos milagres —
   raça e estágio das magias de apoio não se aplicam ao ataque. */
function motivoAlvoMagiaOfensiva(alvoP, magiaSel) {
  const cat = magiaSel && magiaSel.catalogo;
  if (!alvoP || !cat || cat.classe !== 'Milagre') return null;
  const r = alvoPermitidoParaMagia(alvoP, null, cat, magiaSel.nivel);
  return r.pode ? null : r.motivo;
}

/* O efeito INVERTE neste alvo? "Esta magia possui o efeito inverso em
   mortos-vivos" — Curas Espirituais numa criatura tipo Morto queima a EH em
   vez de restaurá-la. Quem aplica a inversão é aplicarCuraPool, via
   opcoes.inverter; esta função só responde a pergunta. */
function efeitoInverteNoAlvo(alvoP, magiaKey) {
  const reg = (typeof magiaEfeitoDe === 'function') ? magiaEfeitoDe(magiaKey) : null;
  if (!reg || !reg.inverte_em) return false;
  const raca = alvoP && alvoP.raca;
  return !!raca && reg.inverte_em.includes(raca);
}

/* ── Resumo legível do efeito de uma magia de apoio (puro) ─────────
   A prévia da aba Apoio mostrava SÓ velocidade ("+2 Velocidade"), porque até
   11/09/2026 velocidade era o único efeito de apoio do motor. Com a Fase 1,
   Bênção chegava à mesma prévia e aparecia como "0 Velocidade" — pior que
   não mostrar nada, porque afirma o errado.

   Devolve uma lista de pedaços já formatados ("+1 coluna de ataque",
   "+5 energia heroica"), na ordem do registro. Vazia quando a magia não tem
   efeito legível — e aí a UI não mostra a linha.

   PT literal como o resto da aba: os rótulos vêm de tb (COPY.batalha). */
function resumoEfeitoMagia(magiaApoio, tb) {
  const reg = (typeof magiaEfeitoDe === 'function') ? magiaEfeitoDe(magiaApoio && magiaApoio.key) : null;
  if (!reg || !magiaApoio) return [];
  const cat = magiaApoio.catalogo || magiaApoio;
  const lido = (typeof efeitosNoNivel === 'function') ? efeitosNoNivel(cat, magiaApoio.nivel) : {};
  /* Os fallbacks são CÓPIA LITERAL dos valores pt de COPY.batalha, inclusive
     as preposições ("de energia heroica", não "energia heroica"). Divergir
     faria a mesma magia aparecer escrita de um jeito na tela (que passa tb) e
     de outro no log da mesa (que não passa) — e o log é PT literal por
     convenção do projeto, então ele cai sempre no fallback. */
  const rotulo = {
    mod_ataque:   (tb && tb.colunaAtaque)   || 'coluna de ataque',
    mod_defesa:   (tb && tb.defesaLbl)      || 'de defesa',
    mod_vb:       (tb && tb.velocidade)     || 'de velocidade',
    mod_rf:       (tb && tb.resistenciaF)   || 'de resistência física',
    mod_rm:       (tb && tb.resistenciaM)   || 'de resistência mágica',
    mod_eh_temp:  (tb && tb.energiaHeroica) || 'de energia heroica',
    cura_pool:    (tb && tb.restaura)       || 'restaura',
    reducao_dano: (tb && tb.reduzDano)      || 'de redução de dano',
  };
  const out = [];
  reg.efeitos.forEach((ef) => {
    const bruto = lido[ef.unidade];
    if (bruto == null) return;
    const nome = rotulo[ef.tipo];
    if (!nome) return;
    if (ef.tipo === 'cura_pool') {
      /* Sinal negativo é CUSTO, não cura (o sangue da Oferenda, 29/11/2026: o log
         dizia 'restaura 3 de energia física' enquanto a EF caía 3). */
      if ((ef.sinal || 1) < 0) {
        out.push(`−${bruto} ${ef.pool === 'eh' ? rotulo.mod_eh_temp : ((tb && tb.energiaFisica) || 'de energia física')}`);
        return;
      }
      out.push(`${nome} ${bruto} ${ef.pool === 'eh' ? rotulo.mod_eh_temp : ((tb && tb.energiaFisica) || 'de energia física')}`);
      return;
    }
    if (ef.tipo === 'reducao_dano') {
      out.push(`−${bruto} ${nome}${ef.elemento ? ` (${ef.elemento})` : ''}`);
      return;
    }
    const v = (ef.sinal || 1) * bruto;
    out.push(`${v > 0 ? '+' : ''}${v} ${nome}`);
  });
  return out;
}

/* ── Texto do efeito de magia para a Central de Mensagens (puro) ───
   Os dois handlers de apoio escreviam "(+6 de velocidade)" fixo no log. Com a
   Fase 1 isso passou a mentir: Bênção aparecia como "(0 de velocidade)".

   PT literal, como as outras 15 chamadas de registrar_evento_mesa — é um log
   compartilhado que vários jogadores com idiomas diferentes leem, e o padrão
   existente é este.

   A marca de PARCIAL entra aqui, e não só na tela, pro Mestre auditar depois:
   Força Mútua confere a raça mas não o vínculo de Elo Animal, e magia de área
   teve os alvos escolhidos por ele, não pela regra. */
function textoEfeitoMagia(magiaApoio) {
  const partes = resumoEfeitoMagia(magiaApoio, null);
  const reg = (typeof magiaEfeitoDe === 'function') ? magiaEfeitoDe(magiaApoio && magiaApoio.key) : null;
  const base = partes.length
    ? partes.join(', ')
    : `${magiaApoio.mod_vb > 0 ? '+' : ''}${magiaApoio.mod_vb} de velocidade`;
  if (reg && reg.parcial === 'elo_animal') return `${base} — vínculo de Elo Animal não conferido`;
  if (reg && reg.parcial === 'area')       return `${base} — alvos de área escolhidos pelo Mestre`;
  return base;
}

/* ── Quantos alvos esta MAGIA pega ─────────────────────────────────
   'escolha' vira null = sem teto, e a UI deixa o Mestre selecionar quantos
   alvos válidos quiser. Só as magias de área usam isso (spec §6.3).
   Magia fora do registro cai em alvo único, como o ataque de arma.

   O sufixo `Magia` no nome não é enfeite: `tetoDeAlvos` já existe e é do
   GOLPE (Golpe Giratório, via status alvos_extras — Fase 2 das técnicas). As
   duas respondem à mesma pergunta por fontes diferentes: aquela lê o
   status_temp do atacante, esta lê o registro da magia. */
function tetoDeAlvosMagia(magiaKey) {
  const reg = (typeof magiaEfeitoDe === 'function') ? magiaEfeitoDe(magiaKey) : null;
  if (!reg) return 1;
  return reg.alvos === 'escolha' ? null : (Number(reg.alvos) || 1);
}

/* ── Alvos de uma magia de ÁREA ────────────────────────────────────
   O catálogo NÃO tem raio hoje, e por isso a Fase 1 deixa a seleção com o
   Mestre (parcial: 'area' no log). O usuário informou em 11/09/2026 que vai
   acrescentar raio a Bola de Fogo e Meteoros — então esta função já lê o
   campo, e o dia em que a coluna existir o ramo automático liga sozinho, sem
   tocar em código.

     raio ausente ou 0 → devolve null: seleção manual, como hoje;
     raio > 0          → devolve todos os participantes válidos no raio.

   "Válido" exclui morto, desistiu e ausente — e respeita a restrição de raça,
   senão uma Aura Divina com raio pegaria o companheiro animal do grupo. */
function alvosDeArea(magia, celula, participantes, nivel) {
  const raio = Number(magia && magia.raio) || 0;
  if (raio <= 0) return null;
  return alvosNoRaio(magia, celula, raio, participantes, nivel);
}

/* ── Alvos de uma AURA centrada no conjurador (puro) ───────────────
   Correção de 12/09/2026, apontada pelo usuário. Aura Divina diz "envolve seu
   corpo em uma aura que repele demônios e mortos-vivos A PARTIR DE SI": o
   centro é o conjurador e o raio é o `alcance` da própria magia, que o
   catálogo já traz (25 metros).

   Ela estava marcada como área manual esperando a coluna `raio`, e nunca
   precisou dela. Quem precisa é o PROJÉTIL de área (Bola de Fogo, Meteoros),
   cujo centro é uma célula escolhida e cujo raio não está no catálogo.

   Devolve null quando não há posição — no setup, antes de os tokens irem ao
   tabuleiro, não há como calcular área, e aí a UI cai na seleção manual. */
/* A AURA QUE FICA (29/11/2026) — ver o ramo da aura em passoDeApoio.
   comAuraAtiva: a marca no conjurador, com a duração da magia (rodadas null =
   até o fim da batalha), contada pela mesma virada que conta todo status.
   aplicarAurasAtivas: para cada aura de pé, quem está no raio e é alvo válido
   e ainda não tem o efeito dela (status mag_<key>) o recebe. Idempotente:
   chamada de novo sem ninguém novo, devolve a MESMA lista. */
/* O raio e o tom vão na marca (29/11/2026, usuário: "Magias que funcionam em
   área por mais rodadas, como Aura Divina, devem mostrar a animação ao redor
   do evocador"): o tabuleiro desenha a área viva sem ler o catálogo. */
function comAuraAtiva(conj, magia, { raio = null, hostil = false } = {}) {
  if (!conj || !magia || !magia.key) return conj;
  const rod = Number.isFinite(Number(magia.rodadas)) && magia.rodadas != null ? Number(magia.rodadas) : null;
  const id = 'aura_' + magia.key;
  const st = (Array.isArray(conj.status_temp) ? conj.status_temp : []).filter((s) => s && s.id !== id);
  return { ...conj, status_temp: [...st, {
    id, nome: (magia.nome || magia.key) + ' (aura)', icone: '🕊️',
    efeito: { tipo: 'aura_ativa', magia_key: magia.key, nivel: Number(magia.nivel) || 1,
      ...(Number(raio) > 0 ? { raio: Number(raio) } : {}), hostil: !!hostil },
    rodadas_rest: rod, rodadas_total: rod,
  }] };
}
function aplicarAurasAtivas(participantes, catalogos) {
  if (!Array.isArray(participantes) || !catalogos || !catalogos.magiasByKey) return participantes;
  let next = participantes;
  participantes.forEach((conj) => {
    if (!conj || conj.status === 'morto' || conj.status === 'desistiu') return;
    (Array.isArray(conj.status_temp) ? conj.status_temp : []).forEach((s) => {
      const ef = s && s.efeito;
      if (!ef || ef.tipo !== 'aura_ativa') return;
      const m = catalogos.magiasByKey[ef.magia_key];
      if (!m) return;
      const atual = next.find((p) => p && p.inst_id === conj.inst_id) || conj;
      const atingidos = alvosDeAura({ ...m, key: ef.magia_key }, atual, next, ef.nivel);
      if (!atingidos || !atingidos.length) return;
      const statusId = 'mag_' + ef.magia_key;
      const novos = atingidos.filter((p) => !(Array.isArray(p.status_temp) && p.status_temp.some((x) => x && x.id === statusId)));
      if (!novos.length) return;
      const apoio = { key: ef.magia_key, nome: m.nome, nivel: ef.nivel, catalogo: m };
      const ids = new Set(novos.map((p) => p.inst_id));
      next = next.map((p) => (p && ids.has(p.inst_id) ? aplicarEfeitoApoio(p, apoio, conj.inst_id) : p));
    });
  });
  return next;
}

function alvosDeAura(magia, conjurador, participantes, nivel) {
  if (!conjurador || !posValida(conjurador.pos)) return null;
  const raio = parseAlcance(magia && magia.alcance);
  if (raio == null || raio <= 0) return null;
  const reg = (typeof magiaEfeitoDe === 'function') ? magiaEfeitoDe(magia && magia.key) : null;
  /* O CONJURADOR ESTÁ DENTRO DA PRÓPRIA AURA? Depende de a aura ser hostil.

     Aura Divina pune quem está em volta: o conjurador obviamente não se pune,
     e a regra não podia depender de so_racas para excluí-lo (uma aura hostil
     sem restrição de raça pegaria quem a lançou).

     Parede de Cristal e Tensão nascem A PARTIR DELE — "você cria uma parede
     invisível a partir de você" —, então ele está dentro e recebe o efeito.
     Excluí-lo aqui deixaria o conjurador desprotegido dentro da própria
     parede, que é o oposto do que a magia diz. */
  const hostil = !reg || reg.alvo === 'inimigo';
  return alvosNoRaio(magia, conjurador.pos, raio, participantes, nivel, true)
    .filter((p) => !hostil || !mesmoParticipante(p, conjurador));
}

/* O miolo comum das duas: quem está dentro do raio a partir de um centro e é
   alvo válido para a magia. "Válido" exclui morto, desistiu e ausente, e
   respeita so_racas e o teto de estágio. */
/* A AURA É UM CÍRCULO (30/11/2026, usuário: "O efeito da magia 'Aura Divina'
   deve ser circular a partir do personagem"). O raio conta do CENTRO do
   evocador: R = raio + meio token. Entra quem tem algum pedaço do token dentro
   do círculo (o ponto do token mais perto do centro). Na reta o alcance é o
   mesmo do quadrado de antes; nas diagonais, o canto fica de fora. */
function dentroDoCirculo(centroPos, alvoPos, raio) {
  const meio = 1;   // TAB_TOKEN / 2
  const cx = centroPos.x + meio, cy = centroPos.y + meio;
  const R = Math.max(0, Number(raio) || 0) + meio;
  const nx = Math.max(alvoPos.x, Math.min(cx, alvoPos.x + 2 * meio));
  const ny = Math.max(alvoPos.y, Math.min(cy, alvoPos.y + 2 * meio));
  return Math.hypot(nx - cx, ny - cy) <= R + 1e-9;
}
function alvosNoRaio(magia, centro, raio, participantes, nivel, circular = false) {
  if (!centro || !Array.isArray(participantes)) return null;
  return participantes.filter((p) => {
    if (!p || p.ausente) return false;
    const st = p.status || 'ativo';
    if (st === 'morto' || st === 'desistiu') return false;
    if (!posValida(p.pos)) return false;
    if (circular ? !dentroDoCirculo(centro, p.pos, raio) : !dentroDoAlcance(centro, p.pos, raio)) return false;
    return alvoPermitidoParaMagia(p, magia.key, magia, nivel).pode;
  });
}

/* O RETRATO DE QUEM LUTA (29/11/2026, usuário: "Porque o avatar das criaturas
   no campo de batalha não está mostrando a imagem delas?"). O snapshot da
   criatura gravava foto_url: null — "criatura não tem foto". Ela tem: a
   pintura do bestiário (arteDaCriatura, 01-core/arte-criatura.jsx), achada
   pelo nome da espécie, o tipo e o subtipo. Também vale para as batalhas que
   já estavam gravadas sem a foto. */
function fotoDoCombatente(p, meta) {
  if (!p) return null;
  const m = (meta || {})[p.tipo + ':' + p.ref_id] || {};
  if (p.foto_url || m.foto_url) return p.foto_url || m.foto_url;
  if (p.tipo !== 'criatura' || typeof window.arteDaCriatura !== 'function') return null;
  return window.arteDaCriatura({ nome: p.especie || p.nome, tipo: p.raca, subtipo: p.subtipo }) || null;
}

/* ── Texto do efeito de técnica pra Central de Mensagens (puro) ────
   Fecha a lacuna relatada em mesa: "usou Esquiva → Falha Crítica (col 11,
   d20 1)" não dizia NADA sobre o efeito, e o jogador não distinguia (1)
   aplicou, (2) o teste falhou e NÃO aplicou, de (3) a técnica não tem
   automação nenhuma (Fase 2/narrativa — 34 das 58 hoje). Três ramos:

     1. efeitoAplicado != null    → "efeito aplicado[ em <alvos>]: <valor>"
     2. reg existe, mas é null    → "efeito não aplicado (teste falhou)"
        (só ocorre em modo 'teste' — Sangramento é o único hoje)
     3. reg não existe (`tecnicaEfeitoDe` devolve null) → "efeito narrativo"

   O <valor> usa o mesmo par (sinal/valor fixo) que aplicarEfeitoTecnica usa
   pro PRIMEIRO efeito do registro — pra técnicas com mais de um efeito de
   sinais opostos (Postura Ofensiva/Defensiva), é o efeito principal que
   aparece na mensagem; o card de status_temp mostra os demais. Modo 'teste'
   usa o valor FIXO do registro (não payload.valor_total: o total do d20 não
   é o que foi de fato gravado — ver o teste "modo teste usa o valor FIXO").

   PT-only por decisão de projeto, não esquecimento: Central de Mensagens é
   mesa_log COMPARTILHADO entre Mestre e Jogadores (não UI por-viewer), e
   NENHUMA outra chamada de registrar_evento_mesa neste arquivo passa por
   COPY/tBat — todas são literais em português, e mesmo `resultado.pt` é
   usado sempre (nunca `.en`) na montagem deste mesmo texto, duas linhas
   acima. Ver o comentário de tBat no fim do arquivo: "FORA do i18n por
   decisão". Introduzir i18n só neste trecho quebraria essa consistência. */
// Os efeitos cujo número é uma PORCENTAGEM. Sem isto o log dizia "-75" para
// Aparar, que se lê como 75 de dano fixo em vez de 75% a menos.
const TIPOS_EFEITO_PERCENTUAL = ['dano_pct', 'dano_recebido_pct'];

function textoEfeitoTecnica(chaveTecnica, efeitoAplicado, nomeAutor) {
  const reg = (typeof tecnicaEfeitoDe === 'function') ? tecnicaEfeitoDe(chaveTecnica) : null;
  if (!reg) return ' — efeito narrativo, resolva na mesa';
  if (!efeitoAplicado) return ' — efeito não aplicado (teste falhou)';
  const primeiro = (reg.efeitos && reg.efeitos[0]) || {};
  /* O número que aparece no log depende da FORMA do efeito, não do modo da
     técnica. São três formas, e até 11/09/2026 só a primeira era tratada:

       • escala com o total (mod_ataque etc.) → total × sinal;
       • percentual fixo (dano_pct 50, dano_recebido_pct −75) → "+50%"/"−75%";
       • liga/desliga (ignora_eh, evita_golpe, derrubado…) → número NENHUM.

     O código fazia `primeiro.valor || 0` para todo modo 'teste', e como
     `true > 0` é verdadeiro, 15 das 26 técnicas da Fase 2 escreviam
     "+true" no log compartilhado da mesa. Aparar, que é −75%, escrevia
     "−75", que se lê como 75 de dano fixo. */
  const ehFlag = primeiro.valor === true;
  const ehPercentual = TIPOS_EFEITO_PERCENTUAL.includes(primeiro.tipo);
  let valorTxt = '';
  if (!ehFlag) {
    const valor = (reg.modo === 'teste')
      ? (Number(primeiro.valor) || 0)
      : (primeiro.sinal || 1) * (Number(efeitoAplicado.valor) || 0);
    const sufixo = ehPercentual ? '%' : '';
    valorTxt = (valor > 0 ? `+${valor}` : `${valor}`) + sufixo;
  }
  const alvos = (efeitoAplicado.alvos || []).filter((n) => n !== nomeAutor);
  const sufixoValor = valorTxt ? `: ${valorTxt}` : '';
  return alvos.length
    ? ` — efeito aplicado em ${alvos.join(', ')}${sufixoValor}`
    : ` — efeito aplicado${sufixoValor}`;
}

/* A TÉCNICA EM UMA FRASE (29/11/2026, usuário: o texto "Vladimir usou Ataque
   Oportuno -> Médio (Col20, d20 7) - efeito aplicado em Mocna" pode ser
   "Vladimir usou Ataque Oportuno em Mocna com sucesso"). A coluna e o d20
   continuam no meta do evento (o detalhe do Mestre); a frase diz só o que
   aconteceu. Três desfechos, os mesmos de textoEfeitoTecnica: aplicou, o
   teste falhou, ou a técnica é narrativa. */
function textoCurtoTecnica(nomeAutor, nomeTecnica, chaveTecnica, efeitoAplicado, resultadoPt) {
  const quem = (typeof primeiroNome === 'function' ? primeiroNome(nomeAutor) : nomeAutor) || '';
  const base = `${quem} usou ${nomeTecnica}`;
  const reg = (typeof tecnicaEfeitoDe === 'function') ? tecnicaEfeitoDe(chaveTecnica) : null;
  const alvos = ((efeitoAplicado && efeitoAplicado.alvos) || []).filter((n) => n && n !== nomeAutor);
  const em = alvos.length ? ` em ${alvos.join(', ')}` : '';
  if (reg && efeitoAplicado) return `${base}${em} com sucesso.`;
  if (reg) return `${base} e falhou.`;
  const falhou = /falha/i.test(String(resultadoPt || ''));
  return falhou ? `${base} e falhou.` : `${base} com sucesso — o efeito se resolve na mesa.`;
}

/* `uso: 'Único'` significa uma vez por batalha (decisão de 09/09/2026).
   'Intermitente' e 'Livre' ficam sem limite — reaplicar só renova a duração,
   sem somar, o que já tira o incentivo de spammar. */
function podeUsarTecnica(p, tecnica) {
  const usadas = (p && Array.isArray(p.tecnicas_usadas)) ? p.tecnicas_usadas : [];
  if (tecnica && tecnica.uso === 'Único' && usadas.includes(tecnica.key)) {
    return { pode: false, motivo: 'ja_usada' };
  }
  return { pode: true, motivo: null };
}

/* Anota a técnica como usada nesta batalha. Separada de aplicarEfeitoTecnica
   porque o uso é sempre do ATOR, enquanto o efeito pode cair só nos alvos
   (Voz de Comando, Pressionar Oponente): os dois não andam no mesmo
   participante. Idempotente. */
function marcarTecnicaUsada(p, key) {
  if (!p || !key) return p;
  const usadas = Array.isArray(p.tecnicas_usadas) ? p.tecnicas_usadas : [];
  if (usadas.includes(key)) return p;
  return { ...p, tecnicas_usadas: [...usadas, key] };
}

/* Combate Não Letal impede que o SEU golpe seja crítico: o Absurdo continua
   saindo na tabela, mas resolve como golpe normal. É do ATACANTE, não do
   alvo — quem escolheu não matar é quem ativou. */
function criticoPermitido(atacante) { return !statusTemEfeito(atacante, 'sem_critico'); }

/* Escolta (usa_defesa_de) — Ruling T7-A. O texto da técnica no banco é "Um
   teste de Escolta (Médio) permite que 1 alvo use SUA defesa por 3 rodadas":
   quem escolta EMPRESTA a própria defesa. O status fica no ALIADO escoltado
   e carrega fonte_inst_id apontando de volta pra quem ativou.

   Não mudei a assinatura de colunaAtaque de propósito: ela é pura, recebe só
   (arma, alvo) e não tem como alcançar a lista de participantes pra resolver
   a fonte. O shim alvoEfetivo no AcaoPanel já existia exatamente pra isso
   (é onde mod_defesa entra), então a defesa emprestada entra no mesmo lugar.

   Fonte fora de campo (morta, desmaiada, que desistiu, ou que simplesmente
   não está mais na lista) não protege ninguém: a defesa própria volta. */
function defesaComEscolta(alvo, participantes) {
  const propria = {
    defesa_valor: (alvo && alvo.defesa_valor) || 0,
    defesa_sigla: (alvo && alvo.defesa_sigla) || 'L',
  };
  if (!alvo || !Array.isArray(participantes)) return propria;
  const st = (alvo.status_temp || []).find((e) => e.efeito && e.efeito.tipo === 'usa_defesa_de');
  const fonteId = st && st.efeito.fonte_inst_id;
  if (!fonteId) return propria;
  const fonte = participantes.find((q) => q.inst_id === fonteId && q.status === 'ativo');
  if (!fonte) return propria;
  // Decisão do usuário (11/09/2026): empresta os DOIS. Defesa neste sistema
  // é sigla + valor, e colunaAtaque escolhe dano_l/dano_m/dano_p pela sigla.
  // Emprestar só o número deixava uma combinação melhor que os dois
  // combatentes sozinhos: um guerreiro de armadura P cobrindo um mago L
  // mantinha o atacante na coluna L (a mais generosa) com o valor 9 do
  // guerreiro. "Permite que 1 alvo use SUA defesa" é literal.
  return {
    defesa_valor: fonte.defesa_valor || 0,
    defesa_sigla: fonte.defesa_sigla || 'L',
  };
}

/* PROVOCAR (14/09/2026) — "Se o jogador for bem sucedido no teste, o inimigo
   só poderá atacar ele."

   O status `provocado` mora no inimigo e aponta, por fonte_inst_id, para quem
   provocou. Enquanto quem provocou estiver de pé, é o ÚNICO alvo que o
   provocado pode escolher — com arma, com magia ou com técnica de alvo
   inimigo. Apoio (curar, acelerar aliado) não é ataque e segue livre.

   Mesma regra de fonte da Escolta: provocador morto, desmaiado, que desistiu
   ou fora da lista não prende ninguém — a atenção se solta. Dois status de
   provocação no mesmo alvo não acontecem (aplicarEfeitoTecnica troca a leva
   anterior da técnica), então o último a provocar é quem vale. */
function provocadorDe(p, participantes) {
  if (!p || !Array.isArray(participantes)) return null;
  const st = (p.status_temp || []).find((e) => e.efeito && e.efeito.tipo === 'provocado');
  const fonteId = st && st.efeito.fonte_inst_id;
  if (!fonteId) return null;
  const fonte = participantes.find((q) => q && q.inst_id === fonteId && (q.status || 'ativo') === 'ativo');
  if (!fonte || fonte.fugiu || fonte.ausente) return null;
  return fonte;
}

/* Os alvos de ataque que sobram para `ator`, dada a provocação. Sem
   provocação válida devolve a MESMA lista — quem chama pode comparar por
   referência. Provocador que não está entre os candidatos (fora do alcance
   de quem chama, por exemplo) deixa a lista vazia: provocado não troca de
   alvo só porque o provocador está longe. */
function alvosSobProvocacao(ator, candidatos, participantes) {
  const lista = Array.isArray(candidatos) ? candidatos : [];
  const fonte = provocadorDe(ator, participantes);
  if (!fonte) return lista;
  return lista.filter((q) => q && q.inst_id === fonte.inst_id);
}

function podeAtacarSobProvocacao(ator, alvo, participantes) {
  const fonte = provocadorDe(ator, participantes);
  return !fonte || !!(alvo && alvo.inst_id === fonte.inst_id);
}

/* Custo de PA da ativação de uma técnica. A regra mudou DUAS vezes:

   09/09/2026 (Fase 1): só modo 'total' era ativação livre — 0 PA, 1 vez por
   rodada. modo 'teste' e técnica sem registro custavam 1 PA.

   10/09/2026 (Fase 2, decisão do usuário): QUALQUER técnica com entrada no
   registro é ativação livre, de qualquer modo. O motivo é aritmético: 17 das
   26 técnicas da Fase 2 duram exatamente 1 rodada, e são todas modo 'teste'.
   Sob a regra antiga, gastar o PA pra ativar um efeito que dura uma rodada e
   depois não ter PA pra usá-lo fazia todas nascerem inúteis.

   O que NÃO mudou: a cota continua sendo 1 por rodada (a flag zera em
   processarViradaDeRodada, mesmo padrão de moveu_na_rodada), e técnica SEM
   entrada no registro (as puramente narrativas) segue custando 1 PA — o
   próprio PA já as limita, e elas não disputam a cota.

   11/09/2026 — TENTAR consome, mesmo falhando. O débito acontece antes de
   saber o resultado do dado, e a revisão final levantou isso como possível
   acidente: uma técnica Muito Difícil que falha tranca as 50 registradas
   pelo resto da rodada, enquanto as 8 puramente narrativas seguem
   disponíveis porque pagam PA. O usuário confirmou que é a regra que quer:
   a tentativa é o custo. Não "consertar" isto movendo o débito para depois
   do teste sem confirmar de novo — é decisão, não descuido.

   Função pura reusada pelos dois aplicarTeste (Mestre/Jogador), no mesmo
   molde de aplicarEfeitoTecnica: a regra mora aqui, a duplicação fica só no
   call site.

   Decisão de regra CONFIRMADA PELO USUÁRIO em 09/09/2026, que parece bug mas
   não é: atacar antes de ativar a técnica livre da rodada IMPEDE de usá-la
   depois. "0 PA" é o custo em Pontos de Ação, não uma isenção do turno — quem
   gasta o último PA atacando aciona o auto-passe da vez (hoje temAcaoRestante,
   ver os call sites de autoPassarSeNecessario) antes de ter a chance de ativar
   a técnica, e a ativação livre não faz nada pra segurar o turno aberto. Na
   prática, "0 PA" para o jogador significa "ative antes de agir, ou perdeu
   a rodada". Não corrigir sem confirmar de novo com o usuário. */
/* A SEGUNDA TÉCNICA PAGA (29/11/2026, usuário: "A mensagem 'Já ativou uma
   técnica gratuita nesta rodada.' não me impede de usar uma nova técnica,
   habilidade ou magia gastando meu ponto de ação restante"). A gratuita é UMA
   por rodada; depois dela, a técnica registrada custa 1 PA como as outras. */
function debitarCustoTecnica(participante, tecnicaKey) {
  const reg = (typeof tecnicaEfeitoDe === 'function') ? tecnicaEfeitoDe(tecnicaKey) : null;
  if (reg && !participante.tecnica_livre_usada) {
    return { ...participante, tecnica_livre_usada: true };
  }
  /* Técnica paga primeiro do pool EXCLUSIVO (Guerreiro/Ladino especializado),
     e só depois do pa_rest livre. A ordem é a regra: gastar o livre primeiro
     desperdiçaria o ponto restrito, que não serve para mais nada e não
     acumula entre rodadas.

     Mesma disciplina de debitarCustoAtaque com pa_ataque_extra. */
  if ((participante.pa_tecnica_rest || 0) > 0) {
    return { ...participante,
      pa_tecnica_rest: Math.max(0, (participante.pa_tecnica_rest || 0) - 1) };
  }
  return { ...participante, pa_rest: Math.max(0, (participante.pa_rest || 0) - 1) };
}

/* Teto de 1 ativação LIVRE por rodada. Desde a Fase 2 a cota vale pra
   QUALQUER técnica com entrada no registro, não só as de modo 'total' — ver
   o comentário longo em debitarCustoTecnica. Devolve bloqueado quando a
   técnica está no registro E a flag já foi consumida nesta rodada. Técnica
   sem entrada passa livre porque não disputa a cota: ela paga PA. */
function podeAtivarTecnicaLivre(p, tecnica) {
  const reg = (typeof tecnicaEfeitoDe === 'function')
    ? tecnicaEfeitoDe(tecnica && tecnica.key) : null;
  if (!reg) return { pode: true, motivo: null };
  // Gratuita já gasta: passa, pagando 1 PA (29/11/2026) — bloqueia só sem PA.
  if (p && p.tecnica_livre_usada) {
    const pa = (Number(p.pa_rest) || 0) + (Number(p.pa_tecnica_rest) || 0);
    return pa > 0 ? { pode: true, motivo: null, paga: true } : { pode: false, motivo: 'livre_usada' };
  }
  return { pode: true, motivo: null };
}

/* ── Quebra a concentração de um conjurador ────────────────────────
   Regra confirmada em 01/09/2026: duração "Variável" significa que o
   conjurador sustenta a magia e não pode fazer mais nada. Se atacar, lançar
   outra magia, usar item, ANDAR, levar dano que chegue na EF, desmaiar,
   morrer ou desistir, a magia cai — em TODOS os alvos de uma vez.

   NÃO quebra: passar a vez sem agir (é assim que se sustenta), nem dano
   inteiramente absorvido por EH ou AR — a cascata é EH → AR → EF, e a regra
   é "dano na EF".

   Devolve o MESMO array quando não há nada a remover: os chamadores usam
   isso pra decidir se vale persistir. */
function quebrarConcentracao(participantes, atorInstId, motivo) {
  if (!atorInstId || !Array.isArray(participantes)) return participantes;
  /* TÉCNICA CONCENTRAÇÃO (12/09/2026) — "permite continuar realizando uma
     tarefa por 2 rodadas". Em combate a tarefa é a magia sustentada, e esta é
     a única coisa no jogo que segura a queda.

     Blinda o conjurador INTEIRO enquanto o status durar: não escolhe gatilho,
     porque o texto não escolhe. Atacar, usar item ou levar dano na EF deixam
     de derrubar a magia — que é exatamente o que a técnica promete, e por isso
     ela custa um teste Difícil e vale só 2 rodadas. (Andar nunca derrubou
     desde a correção de regra de 12/09/2026.) */
  const protegido = (participantes || []).some((p) => p && p.inst_id === atorInstId
    && Array.isArray(p.status_temp)
    && p.status_temp.some((s) => s.efeito && s.efeito.tipo === 'mantem_concentracao'));
  if (protegido) return participantes;
  let mudou = false;
  const next = participantes.map((p) => {
    const st = Array.isArray(p.status_temp) ? p.status_temp : null;
    if (!st || st.length === 0) return p;
    const filtrado = st.filter((x) => !(x.concentracao && x.concentracao.ator === atorInstId));
    if (filtrado.length === st.length) return p;
    mudou = true;
    return { ...p, status_temp: filtrado };
  });
  /* A EVOCAÇÃO cai pelos MESMOS gatilhos da concentração (spec §4.5).
     Encadear AQUI, e não em cada call site, é o que evita um segundo caminho
     paralelo — o erro que deixou a cópia do Jogador meses sem decrementar
     status_temp. quebrarConcentracaoPorDano e saidaDeCombate já chamam esta
     função, então os dois passam a derrubar canalização de graça. */
  return quebrarEvocacao(mudou ? next : participantes, atorInstId, motivo || 'acao');
}

/* ── Largada da evocação canalizada (puro) ─────────────────────────
   O karma sai AQUI, não na resolução, e NÃO volta se a evocação quebrar
   (decisão 3 do spec). É o custo do risco: quem começa a evocar Meteoros e
   leva um golpe na EF perdeu 5 de karma e as rodadas já gastas.

   Os alvos são escolhidos na largada e REVALIDADOS na resolução — quem morreu
   ou saiu do alcance no meio é descartado lá (spec §4.3). */
function iniciarEvocacao(p, magia, nivel, alvosIds, custoKarma, karmaColuna) {
  if (!p || !magia) return p;
  const ev = evocacaoEmRodadas(magia);
  if (ev.bloqueada) return p;          // Ritual: nem cobra, nem cria estado
  const karma = Math.max(0, (Number(p.karma) || 0) - (Number(custoKarma) || 0));
  const pa    = Math.max(0, (Number(p.pa_rest) || 0) - 1);
  // Instantânea não cria estado: resolve no mesmo call site que já resolvia.
  if (!ev.rodadas) return { ...p, karma, pa_rest: pa };
  return {
    ...p, karma, pa_rest: pa,
    evocando: {
      // O nome vai junto para o chip "Evocando" que todos veem (13/09/2026).
      magia_key: magia.key, magia_nome: magia.nome || null, nivel,
      alvos: Array.isArray(alvosIds) ? [...alvosIds] : [],
      rodadas_rest: ev.rodadas,
      karma_pago: Number(custoKarma) || 0,
      /* O karma posto na COLUNA (07/11/2026) vai junto: a magia rola só na
         resolução, e a coluna dela é o que o evocador escolheu na largada. */
      ...(Number.isFinite(Number(karmaColuna)) && karmaColuna != null
        ? { karma_coluna: Math.max(0, Number(karmaColuna)) } : {}),
    },
  };
}

/* Uma rodada a menos na canalização. Devolve o MESMO objeto quando não há
   evocação em curso — os chamadores usam isso pra decidir se vale persistir. */
function decrementarEvocacao(p) {
  if (!p || !p.evocando) return p;
  const r = Math.max(0, (Number(p.evocando.rodadas_rest) || 0) - 1);
  if (r === p.evocando.rodadas_rest) return p;
  return { ...p, evocando: { ...p.evocando, rodadas_rest: r } };
}

function evocacaoPronta(p) {
  return !!(p && p.evocando && (Number(p.evocando.rodadas_rest) || 0) <= 0);
}

/* ── Quebra a evocação canalizada de um conjurador (puro) ──────────
   Gêmea de quebrarConcentracao, e chamada pelos mesmos gatilhos. As duas
   coisas são "o conjurador está preso a uma magia e qualquer outra coisa a
   derruba"; a diferença é só o payload — concentração sustenta um efeito JÁ
   aplicado, evocação sustenta um ainda NÃO aplicado.

   O karma NÃO volta (decisão 3 do spec): quem começou a evocar pagou.

   `evocacao_quebrada` fica no participante pro log dizer o que caiu e por quê
   — sem isso o jogador vê a magia sumir e não sabe o motivo.

   Devolve o MESMO array quando não há nada a remover. */
function quebrarEvocacao(participantes, atorInstId, motivo) {
  if (!atorInstId || !Array.isArray(participantes)) return participantes;
  let mudou = false;
  const next = participantes.map((p) => {
    if (p.inst_id !== atorInstId) return p;
    /* A magia de 1 rodada que espera o fim da rodada (magia_pendente) cai
       pelos MESMOS gatilhos: até sair, ela ainda está sendo evocada. */
    if (p.magia_pendente && !p.evocando) {
      mudou = true;
      const { magia_pendente, ...resto } = p;
      return { ...resto, evocacao_quebrada: { magia_key: magia_pendente.magia_key,
        ...(magia_pendente.magia_nome ? { magia_nome: magia_pendente.magia_nome } : {}),
        motivo: motivo || 'acao' } };
    }
    if (!p.evocando) return p;
    mudou = true;
    const { evocando, ...resto } = p;
    return { ...resto,
      evocacao_quebrada: { magia_key: evocando.magia_key,
        ...(evocando.magia_nome ? { magia_nome: evocando.magia_nome } : {}),
        motivo: motivo || 'acao' } };
  });
  return mudou ? next : participantes;
}

/* ── Magia de 1 RODADA: o efeito espera o fim da rodada (28/09/2026) ──
   "Magias instantâneas são conjuradas no exato momento da ação do evocador,
    magias de evocação 1 rodada são executadas antes do último combatente da
    rodada." e "A rolagem do dado é na vez do jogador normalmente, o efeito da
    magia que é no final da rodada." (usuário)

   Na vez do conjurador: o dado rola, PA, karma e Oferenda saem, e o PEDIDO
   inteiro (o mesmo payload que aplicaria a magia agora) fica guardado em
   `magia_pendente`. Quando a vez chega ao último da ordem — ou a rodada vira,
   se o último era o próprio conjurador —, o painel do Mestre reaplica o
   pedido pelo MESMO handler, marcado como resolução (sem cobrar de novo).
   Até lá a magia cai pelos gatilhos da evocação (quebrarEvocacao). */
function ehEvocacaoDeFimDaRodada(magia) {
  const cat = (magia && magia.catalogo) || magia;
  return !!cat && evocacaoEmRodadas(cat).rodadas === 1;
}
// O alvo guardado só com o que mesmoParticipante precisa — o snapshot inteiro
// iria para o jsonb da batalha à toa.
function alvoMinimo(p) {
  return p ? { inst_id: p.inst_id || null, tipo: p.tipo, ref_id: p.ref_id, nome: p.nome } : null;
}
/* Pura: cobra o que a magia custa e guarda o pedido. `tipo` 'acao' (aba
   Magia) ou 'apoio'. Devolve o novo array. */
function guardarMagiaPendente(arr, atorIdx, tipo, payload, custoKarma, rodadaAtual) {
  const next = [...arr];
  const ator = next[atorIdx];
  if (!ator) return arr;
  const magia = payload && payload.magia;
  const k = Math.max(0, Number(custoKarma) || 0);
  const guardado = {
    ...payload,
    alvo: alvoMinimo(payload.alvo),
    ...(payload.ator ? { ator: alvoMinimo(payload.ator) } : {}),
  };
  next[atorIdx] = consumirOferenda({
    ...ator,
    pa_rest: Math.max(0, (Number(ator.pa_rest) || 0) - 1),
    karma: Math.max(0, (Number(ator.karma) || 0) - k),
    magia_pendente: {
      tipo, rodada: rodadaAtual,
      magia_key: magia && magia.key, magia_nome: (magia && magia.nome) || null,
      payload: guardado,
    },
  }, magia);   // magia de item não queima a Oferenda (item 40)
  return next;
}
/* Qual pendente sai AGORA (puro)? A de uma rodada anterior sai já; a desta
   rodada sai quando a vez está com o último da ordem e ele não é o próprio
   conjurador (aí ela espera a virada). Devolve o participante ou null. */
function pendenteParaResolver(participantes, rodadaAtual) {
  const lista = Array.isArray(participantes) ? participantes : [];
  const comPendente = lista.filter((p) => p && p.magia_pendente);
  if (!comPendente.length) return null;
  const antiga = comPendente.find((p) => (Number(p.magia_pendente.rodada) || 0) < (Number(rodadaAtual) || 0));
  if (antiga) return antiga;
  const atual = lista.find((p) => p && p.atual);
  if (!atual || proximoAtivo(lista, atual.ordem)) return null;   // ainda não é o último
  return comPendente.find((p) => p.inst_id !== atual.inst_id) || null;
}

/* ── A evocação que CHEGOU A ZERO sai do conjurador (puro) ──────────
   "O lamarc usou meteoros, e depois de 5 rodadas não subiu o log do dano da
   magia na sua vez." (usuário, 13/09/2026). Resolver passava por
   quebrarConcentracao, que marcava `evocacao_quebrada` numa magia que tinha
   acabado de SAIR. Quem resolve tira a evocação antes, por aqui. */
function soltarEvocacao(p) {
  if (!p || !p.evocando) return p;
  const { evocando, ...resto } = p;
  return resto;
}

/* ── Quebra de concentração antes de uma magia de APOIO (puro) ──────
   "Quando faço uma ação com 2, 3 rodadas para funcionar, não está
   executando." (usuário, 13/09/2026). aplicarApoio/handleApoio quebravam a
   concentração ANTES de passoDeApoio — e a quebra leva a evocação junto. Na
   hora de concluir Curas Físicas, passoDeApoio já não via a canalização,
   largava de novo, cobrava o karma outra vez e zerava a contagem: a magia
   nunca saía. Concluindo a MESMA magia, a evocação atravessa a quebra. */
function quebrarAntesDoApoio(participantes, atorIdx, magia) {
  const quem = participantes[atorIdx];
  const concluindo = !!(quem && magia && evocacaoPronta(quem) && quem.evocando.magia_key === magia.key);
  let next = [...participantes];
  if (concluindo) next[atorIdx] = soltarEvocacao(quem);
  next = [...quebrarConcentracao(next, quem.inst_id)];
  if (concluindo) next[atorIdx] = { ...next[atorIdx], evocando: quem.evocando };
  return next;
}

/* A magia está pronta mas o alvo caiu ou saiu do alcance: ela sai sem efeito
   (spec §4.3). É a ação do turno — custa o PA, e o karma já foi pago. */
function concluirEvocacaoSemAlvo(p) {
  if (!p || !p.evocando) return p;
  return { ...soltarEvocacao(p), pa_rest: Math.max(0, (Number(p.pa_rest) || 0) - 1) };
}

/* ── Evocações que caíram numa gravação (puro) ─────────────────────
   quebrarEvocacao marca `evocacao_quebrada`, mas ninguém lia a marca: a
   magia sumia do conjurador sem uma linha na mesa — o jogador esperava
   Meteoros sair e não sabia que ela tinha caído. As duas persistências
   passam a lista por aqui: cada marca NOVA vira um evento, e a marca sai do
   participante (não tem por que ficar gravada).

   Devolve o MESMO array quando não há marca nenhuma. */
const MOTIVO_QUEBRA_EVOCACAO = {
  acao: 'agiu antes de a magia sair',
  dano: 'sofreu dano na Energia Física',
  desmaiado: 'desmaiou', morto: 'morreu', desistiu: 'desistiu',
};
function evocacoesQuebradas(base, novo) {
  if (!Array.isArray(novo) || !novo.some((p) => p && p.evocacao_quebrada)) {
    return { participantes: novo, eventos: [] };
  }
  const eventos = [];
  const participantes = novo.map((p) => {
    if (!p || !p.evocacao_quebrada) return p;
    const antes = (base || []).find((b) => mesmoParticipante(b, p));
    if (!(antes && antes.evocacao_quebrada)) eventos.push({ nome: p.nome, ...p.evocacao_quebrada });
    const { evocacao_quebrada, ...resto } = p;
    return resto;
  });
  return { participantes, eventos };
}
function textoEvocacaoQuebrada(ev) {
  const motivo = MOTIVO_QUEBRA_EVOCACAO[ev.motivo] || ev.motivo || MOTIVO_QUEBRA_EVOCACAO.acao;
  return `${ev.nome} perdeu a evocação de ${ev.magia_nome || ev.magia_key} (${motivo})`;
}

/* ── Consequência de LEVAR DANO, em concentração (puro) ────────────
   Regra única dos três caminhos de dano — aplicarDano (manual do Mestre),
   aplicarAcao (ataque do Mestre) e handleAcao (ataque do Jogador).

   A magia sustentada cai quando o dano CHEGA NA EF, ou quando o golpe
   derruba/mata quem a sustentava. Dano contido inteiramente por EH ou AR
   não quebra — a cascata é EH → AR → EF e a regra é "dano na Energia
   Física" (ver quebrarConcentracao acima).

   As DUAS condições importam, e é aí que os call sites erravam:

     • aplicarDano não checava nenhuma. O dano manual é o caminho mais usado
       pro dano que vem de fora do motor (queda, armadilha, narrativa), então
       a vítima morria e o buff que ela sustentava seguia ativo no alvo.
     • aplicarAcao e handleAcao checavam só a EF. Quem zera a EH DESMAIA sem
       a EF ser tocada, e desmaiar quebra por si só — esse caso escapava.

   Recebe o participante ANTES e DEPOIS do dano; sem motivo pra quebrar,
   devolve o MESMO array. Cobertura: 12-batalha/concentracao-dano.test.js. */
function quebrarConcentracaoPorDano(participantes, antes, depois) {
  if (!antes || !depois) return participantes;
  const chegouNaEF = (Number(depois.ef) || 0) < (Number(antes.ef) || 0);
  const caiu = antes.status === 'ativo' && depois.status !== 'ativo';
  if (!chegouNaEF && !caiu) return participantes;
  /* O MOTIVO É O QUE ACONTECEU (14/11/2026, auditoria item 38). Era sempre
     'dano' — "sofreu dano na Energia Física" — também para quem desmaiou com a
     EH zerada, sem a EF ser tocada. Caiu diz como caiu (desmaiou, morreu);
     senão, foi o dano na EF. */
  const motivo = caiu && MOTIVO_QUEBRA_EVOCACAO[depois.status] ? depois.status : 'dano';
  return quebrarConcentracao(participantes, depois.inst_id, motivo);
}

/* ── Botão de ação do menu do token — só ícone ─────────────────────
   Mover / Ação / Passar / Desistir aparecem no card do Mestre E no do
   Jogador. Eram dois blocos de JSX quase iguais, com o rótulo escrito ao
   lado do ícone; viraram este componente pra que a fileira não divirja
   entre as duas telas.

   Só ícone (pedido do usuário, 01/09/2026), então o rótulo PRECISA existir
   em algum lugar: vai no aria-label sempre, e no tooltip do sistema quando
   quem monta tem `abrirTip`. O `title` nativo é o fallback — o card do
   Jogador não tinha tooltip nenhum até agora, e um ícone mudo ali seria
   pior que o texto que saiu. */
/* OS ITENS QUE SE USAM EM COMBATE (08/11/2026): a regra que morava no
   AcaoPanel (aba Item) virou função para o card dizer, antes de abrir o
   modal, se há o que usar — os dois leem a mesma lista. */
function itensDeCombateDoAtor(ator, catalogos) {
    const pj = (ator && ator.tipo === 'pj' && catalogos && catalogos.pjById) ? catalogos.pjById[ator.ref_id] : null;
    if (!pj || !pj.inventario || !Array.isArray(pj.inventario.itens)) return [];
    const catBySlug = (catalogos && catalogos.catalogoBySlug) || {};
    const porSlug = {};
    pj.inventario.itens.forEach((it) => {
      if (!it || (it.quantidade || 0) <= 0 || estaAVenda(it)) return;
      const cat = catBySlug[it.slug];
      if (!cat) return;
      if (typeof ehContainer === 'function' && ehContainer(cat)) return;   // recipiente — nunca consumível
      const consumivel = (cat.grupo === 'Consumíveis') || cat.tipo === 'L';
      if (!consumivel) return;
      // Flecha não se usa pela aba Item: o ataque com arco a gasta (14/09/2026).
      if (typeof ehFlecha === 'function' && ehFlecha(cat)) return;
      // Frasco alquímico dispara MAGIA: mora nas abas Magia e Apoio
      // (magiasDeItensDoAtor), não aqui — a mesma regra dos atalhos da ficha
      // (itemUsavelNoAtalho). 28/09/2026. O pergaminho (nivel_magia nulo desde
      // 22/10/2026) também fica fora: ele ensina, não se usa em combate.
      if (cat.magia) return;
      if (!porSlug[it.slug]) {
        porSlug[it.slug] = {
          slug: it.slug, instanceId: it.instanceId, nome: cat.nome || it.slug,
          quantidade: 0, cat,
        };
      }
      porSlug[it.slug].quantidade += it.quantidade;
    });
    return Object.values(porSlug).sort((a, b) => (a.nome || '').localeCompare(b.nome || ''));
}

/* ── OS BOTÕES DO TURNO (08/11/2026) ───────────────────────────────────────
   Usuário: "Eu quero que a visão do jogador na batalha seja mais parecida com
   a do mestre. […] Melhore o card de ações, como já temos os botões do lado
   direito, ao clicar deve abrir um modal apenas com a ação escolhida." Para
   "Jogador e Mestre", com Arma, Magia, Técnica, Apoio, Teste, Item, Mover e
   Passar.

   O MESMO card nas duas visões: cada botão abre o AcaoModal com `abaUnica`
   (o painel sem a barra de abas). O que não tem o que fazer nasce apagado e
   diz por quê no balão — o modal de uma ação só nunca abre vazio. "Encerrar
   a vez" é o único dourado. */
/* ── CONSULTAR FORA DA VEZ (08/11/2026) ──────────────────────────────────────
   Usuário: "O personagem agora vai conseguir [consultar] suas magias,
   habilidades e técnicas quando não for sua vez" — só ver, sem usar. Uma
   janela de leitura: o nome, o nível e o que cada uma faz, do catálogo da
   batalha (que já vem inteiro, select('*')). */
function listaParaConsulta(tipo, ator, catalogos) {
  if (!ator || !catalogos) return [];
  if (tipo === 'magia') {
    const vistos = new Set();
    return [...magiasOfensivasDoAtor(ator, catalogos), ...magiasDeApoioDoAtor(ator, catalogos)]
      .filter((m) => (vistos.has(m.key) ? false : (vistos.add(m.key), true)))
      .map((m) => ({ key: m.key, nome: m.nome, nivel: m.nivel,
        sub: [m.item ? m.item.nome : null, m.custo_karma ? m.custo_karma + ' KA' : null].filter(Boolean).join(' · '),
        texto: (m.catalogo && m.catalogo.descricao) || '', efeito: m.descricao || '' }))
      .sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt'));
  }
  if (tipo === 'tecnica') {
    return tecnicasDoAtor(ator, catalogos).map((t) => {
      const cat = (catalogos.tecnicasByKey || {})[t.key] || {};
      return { key: t.key, nome: t.nome, nivel: t.nivel, sub: t.uso || '', texto: cat.descricao || '', efeito: t.efeito || '' };
    }).sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt'));
  }
  const pj = ator.tipo === 'pj' ? (catalogos.pjById || {})[ator.ref_id] : null;
  const habs = (pj && pj.habilidades) || {};
  return Object.entries(habs).map(([key, n]) => {
    const h = (catalogos.habilidadesByKey || {})[key];
    if (!h || !(Number(n) > 0)) return null;
    return { key, nome: h.nome, nivel: (Number(h.nivel_inicial) || 0) + Number(n), sub: h.grupo || '', texto: h.descricao || '', efeito: '' };
  }).filter(Boolean).sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt'));
}

/* A MAGIA E O NÍVEL NO PAINEL (18/11/2026, usuário: "Incluir descrição da
   magia, e do nível"). Aba Magia e aba Apoio: o que a magia é (descrição do
   catálogo) e o que ela faz no nível escolhido (nivel_N, já em magia.descricao). */
function DescricaoDaMagia({ magia, isEn }) {
  if (!magia) return null;
  const geral = (magia.catalogo && magia.catalogo.descricao) || '';
  const doNivel = magia.descricao || '';
  if (!geral && !doNivel) return null;
  return (
    <>
      {geral && <p className="acao-efeito-texto acao-magia-descricao">{geral}</p>}
      {doNivel && (
        <p className="acao-efeito-texto acao-magia-nivel">
          <strong>{isEn ? 'Level' : 'Nível'} {magia.nivel}:</strong> {doNivel}
        </p>
      )}
    </>
  );
}

function ConsultaModal({ tipo, ator, catalogos, isEn, lang, onClose }) {
  const lista = listaParaConsulta(tipo, ator, catalogos);
  const TITULO = { magia: isEn ? 'Spells' : 'Magias', tecnica: isEn ? 'Techniques' : 'Técnicas', habilidade: isEn ? 'Skills' : 'Habilidades' };
  return (
    <ModalShell lang={lang} size="md" extraClass="consulta-modal" onClose={onClose}
      title={<>{TITULO[tipo]} · {(ator && ator.nome) || ''}</>}>
      {lista.length === 0 ? (
        <p className="consulta-vazio">{isEn ? 'Nothing here.' : 'Nada aqui.'}</p>
      ) : (
        <ul className="mn-quadro consulta-lista mn-rolagem">
          {lista.map((x) => (
            <li key={x.key} className="consulta-linha">
              <div className="consulta-cab">
                <span className="consulta-nome">{x.nome}</span>
                {x.sub && <span className="consulta-sub">{x.sub}</span>}
                {x.nivel != null && <span className="consulta-nivel">{isEn ? 'Level' : 'Nível'} {x.nivel}</span>}
              </div>
              {x.efeito && <p className="consulta-efeito">{x.efeito}</p>}
              {x.texto && <p className="consulta-texto">{x.texto}</p>}
            </li>
          ))}
        </ul>
      )}
    </ModalShell>
  );
}

/* ── ESCOPO DO CARD (10/11/2026) ──────────────────────────────────────────────
   Usuário: "Quando o combatente clica em seu próprio card, será visto apenas
   magias, técnicas, etc de uso pessoal." E o card do ALIADO ganha Magia e
   Técnica de apoio, como o do inimigo tem as de ataque.
     • 'pessoal' — o próprio card: magia de apoio que pode mirar em si (não
       'inimigo'), sempre em si; técnica que não mira inimigo; nada de ataque.
     • 'aliado'  — o card de um aliado: magia de apoio que vai a outro (não
       'inimigo', não "Pessoal"); técnica de aliados (Voz de Comando).
     • null      — tudo, como sempre (a mesa do Mestre). */
function apoioNoEscopo(m, escopo) {
  if (!escopo || !m) return true;
  /* A AURA QUE SAI DO PERSONAGEM (29/11/2026, usuário: "a magia Aura Divina
     repele inimigos a partir do personagem"). Mira inimigos, mas não se
     escolhe alvo: pega todos os válidos no raio em volta de quem lança
     (alvosDeAura). Por isso ela mora no card do próprio conjurador. */
  if (m.alvo === 'inimigo') return escopo === 'pessoal' && m.area === 'aura';
  return escopo === 'aliado' ? !m.pessoal : true;
}
function tecnicaNoEscopo(t, escopo) {
  if (!escopo || !t) return true;
  const reg = (typeof tecnicaEfeitoDe === 'function') ? tecnicaEfeitoDe(t.key) : null;
  const alvo = reg ? reg.alvo : 'self';
  return escopo === 'aliado' ? alvo === 'aliados' : alvo !== 'inimigo';
}

function BotoesDoTurno({ ator, catalogos, isEn, tb, travado, motivoTravado, onAcao, mover, onEncerrar,
  encerrarDesativado, abrirTip, fecharTip, escopo = null, semAcao = false }) {
  const pessoal = escopo === 'pessoal';
  const temArma = !pessoal && !!catalogos && ataquesDoAtor(ator, catalogos).length > 0;
  const temMagia = !pessoal && !!catalogos && magiasOfensivasDoAtor(ator, catalogos).length > 0;
  const temApoio = !!catalogos && magiasDeApoioDoAtor(ator, catalogos).some((m) => apoioNoEscopo(m, escopo));
  const temTecnica = !!catalogos && tecnicasDoAtor(ator, catalogos).some((t) => tecnicaNoEscopo(t, escopo));
  const temItem = !!catalogos && itensDeCombateDoAtor(ator, catalogos).length > 0;
  const instantaneaLivre = semAcao && !!catalogos && !(ator && ator.instantanea_usada)
    && (pessoal ? [] : magiasOfensivasDoAtor(ator, catalogos)).concat(magiasDeApoioDoAtor(ator, catalogos))
      .some((m) => ehMagiaInstantanea(m) && !m.evocacao_bloqueada);
  const motivoDe = {
    arma: !temArma ? (isEn ? 'No weapon in hand.' : 'Nenhuma arma empunhada.')
      : !podeAtacarAgora(ator) ? tb.semAtacarBloqueado : null,
    /* MAGIA E APOIO NUM BOTÃO SÓ (08/11/2026, usuário: "O card apoio são
       magias, correto? Então deve estar junto com as demais magias"). O
       seletor do painel já lista as de ataque e as de apoio juntas
       (opcoesMagias) e troca o fluxo pela escolha; o botão só decide por
       onde o modal abre — no ataque, quando há magia de ataque. */
    magia: !temMagia && !temApoio ? (isEn ? 'No spells.' : 'Nenhuma magia.') : null,
    tecnica_teste: !temTecnica ? tb.esteLutadorNaoTem2
      : !podeUsarTecnicaAgora(ator) ? tb.semTecnicasBloqueado : null,
    item: !temItem ? (isEn ? 'Nothing to use in combat.' : 'Nada para usar em combate.')
      : itemJaUsado(ator) ? (isEn ? 'Already used an item this round.' : 'Já usou um item nesta rodada.') : null,
    habilidade: null,
  };
  // Preso (30/11/2026): tudo apagado menos a Habilidade, que abre só o Escapar.
  const preso = estaPreso(ator);
  if (preso) {
    const msgPreso = isEn ? 'Held: the only action is to try to Escape.' : 'Preso: a única ação é tentar Escapar.';
    ['arma', 'magia', 'tecnica_teste', 'item'].forEach((k) => { motivoDe[k] = msgPreso; });
  }
  const ACOES = [
    ...(pessoal ? [] : [['arma', 'ti-sword']]), ['magia', 'ti-sparkles'],
    ['tecnica_teste', 'ti-bolt'], ['habilidade', 'ti-icosahedron'], ['item', 'ti-flask'],
  ];
  const rotMover = tb.tabMover || (isEn ? 'Move' : 'Mover');
  /* O balão diz só POR QUE o botão está apagado — com ele aceso, o nome já
     está escrito no botão. Até 08/11/2026 o motivo nunca aparecia: o
     BotaoAcaoMenu sobrescrevia o próprio onMouseEnter com undefined. */
  const motivoDoBotao = (motivo) => (travado ? (motivoTravado || motivo || null) : (motivo || null));
  return (
    <div className="batalha-card-botoes batalha-acoes-nomeadas batalha-turno">
      {ACOES.map(([aba, icone]) => {
        const rot = rotuloDaAcao(aba, isEn);
        const motivo = motivoDe[aba];
        /* Sem PA, só o que não custa PA (18/11/2026): o item, e a magia
           instantânea ainda não usada na rodada. */
        const livreSemPa = !evocacaoPrendeAcao(ator) && (aba === 'item' || (aba === 'magia' && instantaneaLivre));
        return (
          <BotaoAcaoMenu key={aba} icone={icone} rotulo={rot} comRotulo extraClasse={'batalha-turno-' + aba}
            disabled={travado || (semAcao && !livreSemPa) || !!motivo}
            onClick={() => onAcao(aba === 'magia' && !temMagia ? 'apoio' : aba)}
            motivo={motivoDoBotao(motivo)} abrirTip={abrirTip} fecharTip={fecharTip} />
        );
      })}
      <BotaoAcaoMenu icone="ti-walk" comRotulo extraClasse="batalha-turno-mover"
        rotulo={rotMover} disabled={!mover || preso} onClick={(!preso && mover) || undefined}
        motivo={preso ? (isEn ? 'Held: cannot move.' : 'Preso: não pode se mover.') : !mover ? (isEn ? 'No movement left.' : 'Sem movimento sobrando.') : null}
        abrirTip={abrirTip} fecharTip={fecharTip} />
      <BotaoAcaoMenu icone="ti-check" variante="primary" comRotulo extraClasse="batalha-acao-encerrar"
        rotulo={isEn ? 'End turn' : 'Encerrar a vez'}
        disabled={!!encerrarDesativado} onClick={onEncerrar}
        abrirTip={abrirTip} fecharTip={fecharTip} />
    </div>
  );
}

/* Balão: no botão só de ícone, o nome; no botão com nome (comRotulo), só o
   `motivo` de estar apagado, quando houver — o nome já está à vista. */
function BotaoAcaoMenu({ icone, rotulo, variante, onClick, disabled, extraClasse, abrirTip, fecharTip, comRotulo, motivo }) {
  const conteudoTip = comRotulo ? (disabled && motivo ? motivo : null) : rotulo;
  const temTip = typeof abrirTip === 'function' && !!conteudoTip;
  return (
    <button
      type="button"
      className={`btn-${variante || 'ghost'} btn-sm ${comRotulo ? 'batalha-acao-nomeada' : 'batalha-menu-acao-ic'}${extraClasse ? ' ' + extraClasse : ''}`}
      /* Fecha o tooltip ANTES de agir. Vários destes botões trocam o que
         está na tela (Ação abre o painel e some com a fileira inteira): o
         botão desmonta com o tip aberto, o mouseleave nunca chega nele e o
         balão fica órfão flutuando por cima do painel até o próximo hover. */
      onClick={(e) => { if (typeof fecharTip === 'function') fecharTip(); if (onClick) onClick(e); }}
      disabled={disabled}
      aria-label={rotulo}
      /* Ponteiro, não mouse: o React descarta onMouseEnter em botão disabled,
         e o balão que importa aqui é justamente o do botão apagado. */
      onPointerEnter={temTip ? (e) => abrirTip(e, conteudoTip) : undefined}
      onPointerLeave={temTip ? fecharTip : undefined}
    >
      <i className={'ti ' + icone} aria-hidden="true" />
      {/* Com nome no painel da mesa (23/10/2026): botão com ícone e rótulo. */}
      {comRotulo && <span className="batalha-acao-rotulo">{rotulo}</span>}
    </button>
  );
}

/* ── Saída de combate: desmaiar, morrer ou desistir (puro) ─────────
   Regra ÚNICA do Mestre (mudarStatus) e do Jogador (handleDesistir) —
   as duas telas chamam esta função em vez de cada uma reimplementar as
   três consequências:

     1. o status do participante muda;
     2. a magia que ele sustentava CAI em todos os alvos
        (quebrarConcentracao — sair de combate é "não pode fazer mais
        nada", ver a regra em quebrarConcentracao acima);
     3. se era a VEZ dele, a vez passa pro próximo ativo; e se ele era o
        ÚLTIMO da ordem, devolve viraRodada:true pro chamador virar a
        rodada — em vez de zerar o `atual` de todos e deixar a batalha
        parada sem ninguém pra agir.

   O passo 3 é o que faltava no lado do Jogador (auditoria 01/09/2026):
   desistir sendo o último da ordem era softlock, o MESMO que a virada
   automática de 30/08/2026 já tinha matado em todos os outros caminhos.

   A virada em si fica com o chamador porque cada lado persiste do seu
   jeito: o Mestre por novaRodada() (que ainda loga o dano por rodada e
   avisa a mesa), o Jogador por montarNovaRodada() + RPC.

   Devolve { participantes, viraRodada }. Não muta o array recebido; sem
   nada a fazer, devolve o MESMO array. */
function saidaDeCombate(participantes, ref, novoStatus) {
  const idx = (participantes || []).findIndex((p) => mesmoParticipante(p, ref));
  if (idx < 0) return { participantes, viraRodada: false };
  const antes = participantes[idx];
  let next = participantes.map((p, i) => (i === idx ? { ...p, status: novoStatus } : p));
  next = [...quebrarConcentracao(next, next[idx].inst_id, novoStatus)];
  if (!antes.atual) return { participantes: next, viraRodada: false };
  const prox = proximoAtivo(next, antes.ordem);
  if (!prox) return { participantes: next, viraRodada: true };
  return {
    participantes: next.map((p) => ({ ...p, atual: mesmoParticipante(p, prox) })),
    viraRodada: false,
  };
}

/* ============================== Condução (Fase 4b: turnos + iniciativa) ============================== */
/* ── A JANELA DE SAQUE (25/09/2026) ─────────────────────────────────
   Uma para as duas telas. O que a criatura ainda tem sai de saqueDisponivel
   (criatura-formulas.jsx) sobre o cadastro dela menos o que já foi tirado
   desta instância. Quem recebe: no Mestre, o PJ escolhido entre os que podem
   saquear; no Jogador, o próprio (a lista chega com um só). `onPegar` faz a
   gravação e devolve { error } — a janela só mostra o motivo. */
function SaqueModal({ alvo, criatura, catalogoBySlug, saqueadores, isEn, lang, onPegar, onClose }) {
  const F = (typeof CriaturaFormulas !== 'undefined') ? CriaturaFormulas : window.CriaturaFormulas;
  /* O que ESTA janela já tirou, por item (08/11/2026): soma ao `saqueado`
     da mesa até o eco chegar — sem isto, clicar "Pegar" de novo antes do
     realtime oferecia o item que já tinha saído. Vale o maior dos dois. */
  const [tiradoAqui, setTiradoAqui] = useState({});
  const saqueadoEfetivo = React.useMemo(() => {
    const out = { ...((alvo && alvo.saqueado) || {}) };
    Object.keys(tiradoAqui).forEach((k) => { out[k] = Math.max(Number(out[k]) || 0, tiradoAqui[k]); });
    return out;
  }, [alvo, tiradoAqui]);
  // Arma NATURAL (grupo Livre: Garra, Mordida, Chifre…) é parte do corpo:
  // não se saqueia (08/11/2026). Nem a ARMADURA NATURAL (30/11/2026, usuário:
  // "A armadura natural não será um item saqueado"): conjunto *-natural.
  const itens = (F ? F.saqueDisponivel(criatura && criatura.equipamento, saqueadoEfetivo) : [])
    .filter((it) => {
      const c = (catalogoBySlug && catalogoBySlug[it.slug]) || {};
      return c.grupo_armas !== 'Livre' && !/-natural$/.test(c.conjunto || '');
    });
  const [destinoId, setDestinoId] = useState(saqueadores[0] ? saqueadores[0].inst_id : null);
  const [qtds, setQtds] = useState({});
  const [pegando, setPegando] = useState(null);
  const [erro, setErro] = useState(null);
  const destino = saqueadores.find((p) => p.inst_id === destinoId) || saqueadores[0] || null;
  const nomeDo = (slug) => (catalogoBySlug && catalogoBySlug[slug] && catalogoBySlug[slug].nome) || slug;

  const pegar = async (slug, disponivel) => {
    if (!destino || pegando) return;
    const qtd = Math.min(disponivel, Math.max(1, qtds[slug] || 1));
    setPegando(slug); setErro(null);
    const jaTirado = Number(saqueadoEfetivo[slug]) || 0;
    const r = await onPegar(destino, slug, qtd, jaTirado);
    setPegando(null);
    if (r && r.error) { setErro(r.error.message || String(r.error)); return; }
    setTiradoAqui((t) => ({ ...t, [slug]: jaTirado + qtd }));
    setQtds((q) => ({ ...q, [slug]: 1 }));
  };

  return (
    <ModalShell
      title={<><i className="ti ti-backpack" aria-hidden="true" /> {(isEn ? 'Loot: ' : 'Saquear: ') + ((alvo && alvo.nome) || '')}</>}
      lang={lang} size="sm" onClose={onClose} onCancel={onClose}
      cancelLabel={isEn ? 'Close' : 'Fechar'}>
      <div className="saque-modal">
        {saqueadores.length > 1 && (
          <SelectPill label={isEn ? 'Who takes it' : 'Quem pega'} value={destinoId}
            onChange={setDestinoId}
            options={saqueadores.map((p) => ({ value: p.inst_id, label: p.nome }))} />
        )}
        {itens.length === 0
          ? <p className="saque-vazio">{isEn ? 'Nothing left to loot.' : 'Nada para saquear.'}</p>
          : (
            <ul className="saque-lista">
              {itens.map(({ slug, qtd }) => {
                const escolhida = Math.min(qtd, Math.max(1, qtds[slug] || 1));
                return (
                  <li key={slug} className="saque-item" data-slug={slug}>
                    <span className="saque-nome">{nomeDo(slug)}</span>
                    <span className="saque-qtd">{qtd > 1 ? `× ${qtd}` : ''}</span>
                    {qtd > 1 && (
                      <QuantidadeStepper className="saque-passo" value={escolhida} min={1} max={qtd}
                        onChange={(nv) => setQtds((q) => ({ ...q, [slug]: nv }))}
                        propsMenos={{ 'aria-label': isEn ? 'One less' : 'Um a menos' }}
                        propsMais={{ 'aria-label': isEn ? 'One more' : 'Um a mais' }} />
                    )}
                    <button type="button" className="btn-primary saque-pegar" disabled={!destino || !!pegando}
                      onClick={() => pegar(slug, qtd)}>
                      {pegando === slug ? '…' : (isEn ? 'Take' : 'Pegar')}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        {erro && <p className="saque-erro" role="alert">{erro}</p>}
      </div>
    </ModalShell>
  );
}

/* ── A ESCOLHA DA CONVOCAÇÃO (09/11/2026) ─────────────────────────
   Convocação Animal: "Convoque animais totalizando 6 estágios, mas o estágio
   máximo de cada animal é 2". O Mestre escolhe no bestiário, dentro dos dois
   limites; a soma dos estágios escolhidos não passa do total. Dispensar =
   nenhum animal atende. Os que vêm entram ao lado de quem convocou. */
/* A janela da Resistência à Dor (30/11/2026): usar e seguir de pé, ou desmaiar. */
function EscolhaDorModal({ p, lang, ocupado = false, onEscolher }) {
  const isEn = lang === 'en';
  return (
    <ModalShell lang={lang} size="sm" extraClass="modal-escolha-dor"
      title={<><i className="ti ti-heart-broken" aria-hidden="true" /> {p.nome}</>}
      onClose={null} onCancel={() => { if (!ocupado) onEscolher(false); }}
      cancelLabel={isEn ? 'Faint' : 'Desmaiar'} cancelDisabled={ocupado}
      onConfirm={() => { if (!ocupado) onEscolher(true); }}
      confirmLabel={isEn ? 'Use Pain Resistance' : 'Usar Resistência à Dor'} confirmDisabled={ocupado}>
      <p className="batalha-modal-nota">
        {isEn
          ? `${p.nome}'s Physical Energy ran out. With Pain Resistance, ${p.nome} keeps fighting (the technique can be used once per battle); otherwise, ${p.nome} faints.`
          : `A Energia Física de ${p.nome} acabou. Com Resistência à Dor, segue lutando (a técnica é usada uma vez por batalha); sem ela, desmaia.`}
      </p>
    </ModalShell>
  );
}

function ConvocacaoModal({ pend, conjNome, lang, onConfirmar, onDispensar }) {
  const isEn = lang === 'en';
  const [opcoes, setOpcoes] = useState(null);
  const [qtds, setQtds] = useState({});
  useEffect(() => {
    let cancel = false;
    supabaseClient.from('criaturas').select('id, nome, estagio')
      .eq('tipo', pend.escolha).lte('estagio', pend.max).gt('estagio', 0)
      .order('estagio', { ascending: true }).order('nome', { ascending: true })
      .then(({ data }) => { if (!cancel) setOpcoes(data || []); });
    return () => { cancel = true; };
  }, [pend.escolha, pend.max]);
  const lista = opcoes || [];
  const soma = lista.reduce((t, c) => t + (qtds[c.id] || 0) * (Number(c.estagio) || 0), 0);
  const escolhidos = lista.filter((c) => (qtds[c.id] || 0) > 0)
    .map((c) => ({ id: c.id, nome: c.nome, qtd: qtds[c.id] }));
  return (
    <ModalShell
      title={<><i className="ti ti-paw" aria-hidden="true" /> {pend.magia_nome}</>}
      lang={lang} size="sm" onClose={onDispensar} onCancel={onDispensar}
      cancelLabel={isEn ? 'Nobody comes' : 'Ninguém vem'}
      onConfirm={() => onConfirmar(escolhidos)}
      confirmLabel={isEn ? 'Summon' : 'Convocar'}
      confirmDisabled={!escolhidos.length}>
      <div className="saque-modal convocacao-modal">
        <p className="batalha-modal-nota">
          {isEn
            ? `${conjNome} calls animals up to ${pend.total} stages in all, each of stage ${pend.max} at most.`
            : `${conjNome} chama animais até ${pend.total} estágios no total, cada um de estágio ${pend.max} no máximo.`}
        </p>
        <p className="convocacao-soma">{isEn ? 'Stages' : 'Estágios'} <b>{soma}/{pend.total}</b></p>
        {opcoes == null
          ? <p className="saque-vazio">{isEn ? 'Loading…' : 'Carregando…'}</p>
          : lista.length === 0
            ? <p className="saque-vazio">{isEn ? 'No animal in the bestiary fits.' : 'Nenhum animal do bestiário cabe no limite.'}</p>
            : (
              <ul className="saque-lista">
                {lista.map((c) => {
                  const est = Number(c.estagio) || 0;
                  const q = qtds[c.id] || 0;
                  const cabeMais = Math.floor((pend.total - soma) / Math.max(1, est));
                  return (
                    <li key={c.id} className="saque-item">
                      <span className="saque-nome">{c.nome}</span>
                      <span className="saque-qtd">{isEn ? 'Stage' : 'Estágio'} {est}</span>
                      <QuantidadeStepper className="saque-passo" value={q} min={0} max={q + cabeMais}
                        onChange={(nv) => setQtds((t) => ({ ...t, [c.id]: nv }))}
                        propsMenos={{ 'aria-label': (isEn ? 'One less ' : 'Um a menos: ') + c.nome }}
                        propsMais={{ 'aria-label': (isEn ? 'One more ' : 'Um a mais: ') + c.nome }} />
                    </li>
                  );
                })}
              </ul>
            )}
      </div>
    </ModalShell>
  );
}

/* Grava o saque no inventário do PJ: soma no inventário do banco e grava com
   a trava de versão — ver adicionarAoInventario. Devolve { error }. */
async function gravarSaqueNoPj(pjId, slug, qtd, catalogos) {
  const r = await alterarInventarioDaBatalha(pjId, (inv) => adicionarAoInventario(inv, slug, qtd), catalogos);
  return { error: r.ok ? null : r.error };
}

/* SAQUE DO JOGADOR PELO SERVIDOR (14/11/2026, auditoria item 3). Moeda não
   entra mais por gravação direta do jogador (gatilho personagens_colunas_do_mestre),
   e a criatura pode carregar moeda. A RPC saquear_criatura confere as regras
   de podeSaquear, soma no inventário e anota o `saqueado` numa transação só —
   sem o saque gravado e a anotação perdida (item 41). A carga máxima segue
   conferida aqui antes, como em alterarInventario. Devolve { error }. */
const MOTIVOS_SAQUE = {
  nao_pode_saquear: ['Só dá para saquear na sua vez, encostado na criatura.', 'You can only loot on your turn, next to the creature.'],
  saque_esgotado: ['Esse item já foi saqueado.', 'That item was already looted.'],
  item_nao_saqueavel: ['Esse item não se saqueia.', 'That item can’t be looted.'],
  batalha_nao_ativa: ['A batalha já terminou.', 'The battle is over.'],
  sem_permissao: ['Este personagem não é seu.', 'This character is not yours.'],
};
async function saquearPeloServidor(batalhaId, pjId, alvoInstId, slug, qtd, en) {
  if (window.recebimentoEstouraCarga && await window.recebimentoEstouraCarga(pjId, slug, qtd)) {
    return { error: new Error(window.textoCargaMaxima ? window.textoCargaMaxima(en) : 'Carga máxima: largue algo antes.') };
  }
  const { data, error } = await supabaseClient.rpc('saquear_criatura', {
    p_batalha_id: batalhaId, p_pj_id: pjId, p_alvo_inst_id: alvoInstId, p_slug: slug, p_qtd: qtd,
  });
  if (error) {
    if (window.ehInventarioCheio && window.ehInventarioCheio(error)) {
      return { error: new Error(window.textoInventarioCheio ? window.textoInventarioCheio(en) : 'Inventário cheio.') };
    }
    return { error };
  }
  if (!data || !data.ok) {
    const m = MOTIVOS_SAQUE[data && data.motivo];
    return { error: new Error(m ? m[en ? 1 : 0] : ((data && data.motivo) || 'erro')) };
  }
  return {};
}

function textoSaque(pjNome, qtd, itemNome, alvoNome, en) {
  return en ? `${pjNome} looted ${qtd}× ${itemNome} from ${alvoNome}.`
    : `${pjNome} saqueou ${qtd}× ${itemNome} de ${alvoNome}.`;
}

/* ── IniciativaLista — a coluna da esquerda da mesa (23/10/2026) ─────────────
   Redesenho aprovado na prévia: a ordem de iniciativa sempre à vista, uma
   linha por combatente — ordem, retrato, nome, velocidade e três fios
   (Física, Heroica e, para quem tem, Karma). A vez atual em ouro; inimigos
   com o nome e o aro em brasa. Clicar escolhe quem aparece no painel da
   direita. Fica fora da lista quem não tem vez própria: o minion (age com o
   líder), o reforço que ainda não chegou e a montaria em uso (anda dentro do
   cavaleiro) — esta vira um selo no retrato do cavaleiro. */
function IniciativaLista({ participantes, meta, isEn, rodada, escolhido, onEscolher, abaixo = null, semLista = false }) {
  /* SEM A COLUNA DA ORDEM (29/11/2026, usuário: "Não precisa mostrar o card
     lateral esquerdo com a iniciativa dos personagens, por isso teremos mais
     espaço para mostrar o tabuleiro de batalha"). Com semLista, a coluna só
     aparece para os reforços a caminho, que moram nela; sem eles, nada. */
  if (semLista) {
    return abaixo ? <nav className="batalha-ini-col batalha-ini-col--so-reforcos" aria-label={isEn ? 'Reinforcements' : 'Reforços'}>{abaixo}</nav> : null;
  }
  /* A criatura MORTA sai da ordem (08/11/2026, usuário: "Depois que um npc
     morre, ele some da lista de iniciativa" — e, perguntado, "sumir só da
     lista" e "personagem sempre fica"). O corpo segue no campo, em cinza,
     para o saque; o personagem morto continua na lista. */
  const lista = participantes.map((p, i) => ({ p, i }))
    .filter(({ p }) => papelNoBando(p) !== 'minion' && p.status !== STATUS_CHEGANDO && !p.fugiu
      && !ehMontariaEmUso(p, participantes)
      && !(p.tipo === 'criatura' && p.status === 'morto'))
    .sort((a, b) => (a.p.ordem || 0) - (b.p.ordem || 0));
  const fotoDe = (p) => fotoDoCombatente(p, meta);
  const fio = (v, m, cor) => (m > 0 ? (
    <i key={cor}><b style={{ width: Math.max(0, Math.min(100, ((Number(v) || 0) / m) * 100)) + '%', background: cor }} /></i>
  ) : null);
  const cores = window.FICHA_VIT_COLORS || { ef: '#A3291A', eh: '#4E9A3E', ka: '#3558B0' };
  return (
    <nav className="batalha-ini-col" aria-label={isEn ? 'Initiative' : 'Iniciativa'}>
      {/* Sem o título "Iniciativa" (08/11/2026, usuário: "Remova a palavra
          'iniciativa' do campo de batalha"): a ordem fala por si; o nome segue
          no aria-label da coluna. */}
      <ol className="batalha-ini-lista mn-rolagem">
        {lista.map(({ p, i }, k) => {
          const inimigo = p.tipo === 'criatura' && p.dono_pj == null;
          const foto = fotoDe(p);
          const montaria = p.montaria ? participantes.find((q) => q.inst_id === p.montaria.inst_id) : null;
          // 'fugiu' e 'inconsciente' não existem como status (08/11/2026): os de
          // quem não age são morto, desmaiado e desistiu.
          const fora = p.status === 'morto' || p.status === 'desmaiado' || p.status === 'desistiu';
          return (
            <li key={p.inst_id || (p.tipo + ':' + p.ref_id + ':' + i)}>
              <button type="button"
                className={'batalha-ini-linha' + (p.atual ? ' is-atual' : '') + (i === escolhido ? ' is-escolhido' : '') + (fora ? ' is-fora' : '')}
                aria-current={p.atual ? 'true' : undefined}
                onClick={() => onEscolher(i)}>
                <span className="batalha-ini-ordem">{k + 1}</span>
                <span className="batalha-ini-ret">
                  {foto
                    ? <img src={foto} alt="" />
                    : <span className={'batalha-ini-mono' + (inimigo ? ' is-inimigo' : '')}>{String(p.nome || '?').charAt(0)}</span>}
                  {montaria && (
                    <span className="batalha-ini-selo" aria-label={(isEn ? 'Mounted on ' : 'Montado em ') + montaria.nome}>
                      <i className="ti ti-horse" aria-hidden="true" />
                    </span>
                  )}
                </span>
                <span className="batalha-ini-info">
                  <span className={'batalha-ini-nome' + (inimigo ? ' is-inimigo' : '')}>{/* Só o primeiro nome do personagem (08/11/2026, usuário). A criatura fica inteira: 'Orc Capitão' viraria 'Orc' e se confundiria com o Orc. */}{p.tipo === 'pj' && typeof primeiroNome === 'function' ? primeiroNome(p.nome) : p.nome}{p.auto && <i className="ti ti-robot batalha-ini-auto" role="img" aria-label={isEn ? 'automatic' : 'automático'} />}</span>
                  <span className="batalha-ini-fios" aria-hidden="true">
                    {fio(p.ef, p.ef_max, cores.ef)}
                    {fio(p.eh, p.eh_max, cores.eh)}
                    {fio(p.karma, p.karma_max, cores.ka)}
                  </span>
                </span>
                {/* A mesma velocidade do painel: já com o vento descontado. */}
                <span className="batalha-ini-vel" aria-label={(isEn ? 'Speed ' : 'Velocidade ') + ((p.vb || 0) - (Number(p.vento_vb) || 0))}>{(p.vb || 0) - (Number(p.vento_vb) || 0)}</span>
              </button>
            </li>
          );
        })}
      </ol>
      {abaixo}
    </nav>
  );
}

/* O AMBIENTE DO TABULEIRO (24/10/2026): os seis fundos pintados no Figma
   (public/batalha/fundo-*.webp), por baixo da grade. Escolhido no trilho. */
const AMBIENTES_BATALHA = [
  ['', 'Sem fundo', 'No background'], ['floresta', 'Floresta', 'Forest'], ['castelo', 'Castelo', 'Castle'],
  ['cidade', 'Cidade', 'City'], ['montanha', 'Montanha', 'Mountain'], ['estrada', 'Estrada', 'Road'],
  ['deserto', 'Deserto', 'Desert'],
];
/* Fora do trilho desde 24/10/2026: as primeiras pinturas ficaram ruins e foram
   apagadas ("Depois voltamos nela"). Para religar, pôr o seletor de volta nas
   ações da montagem e da condução e gerar os fundos em public/batalha/. */
function SeletorAmbiente({ valor, onChange, isEn, disabled }) {
  return (
    <label className="batalha-ambiente">
      <i className="ti ti-map-2" aria-hidden="true" />
      <select value={valor || ''} disabled={disabled} aria-label={isEn ? 'Battlefield' : 'Ambiente'}
        onChange={(e) => onChange(e.target.value)}>
        {AMBIENTES_BATALHA.map(([v, pt, en]) => <option key={v} value={v}>{isEn ? en : pt}</option>)}
      </select>
    </label>
  );
}
/* ============================== [12a] BatalhaPreparoJogador — a montagem vista pelo JOGADOR ==============================
   11/11/2026, usuário: "No momento de iniciar o combate, no seletor de
   iniciativa extra […] adicionar para o mestre rodar o dado para os inimigos
   e o jogador para rodar o dado para seu personagem."

   Enquanto o Mestre monta a batalha, o Jogador que está nela vê esta tela:
   o d10 e o botão de rolar. Quem sorteia é o SERVIDOR (rolar_iniciativa_jogador:
   uma vez por personagem, só na montagem); o dado daqui só assenta no número
   que voltou. O Mestre vê o número cair no seletor pelo realtime, e continua
   podendo trocá-lo. */
function BatalhaPreparoJogador({ batalha, pjAtivoId, lang, onVoltar }) {
  const isEn = lang === 'en';
  const dadoRef = useRef(null);
  const [rolando, setRolando] = useState(false);
  const [erro, setErro] = useState(null);
  const [mostrado, setMostrado] = useState(null);   // o número depois de o dado assentar
  const meu = (batalha.participantes || []).find((p) => p && p.tipo === 'pj' && String(p.ref_id) === String(pjAtivoId)) || null;
  const jaRolou = !!(meu && meu.ini_rolada);
  const valor = mostrado != null ? mostrado : (jaRolou ? meu.bonus_iniciativa : null);
  const D10 = window.DadoD10;
  // Dado real (17/11/2026): o jogador informa o d10 que rolou na mesa, e o
  // servidor confere 1..10 (rolar_iniciativa_jogador com p_valor).
  const dadoReal = !!batalha.dados_reais;
  const [pedindoValor, setPedindoValor] = useState(false);
  const rolar = async (informado) => {
    if (rolando || jaRolou) return;
    setRolando(true); setErro(null);
    try {
      const { data, error } = await supabaseClient.rpc('rolar_iniciativa_jogador',
        { p_batalha_id: batalha.id, p_pj_id: Number(pjAtivoId),
          ...(dadoReal && Number.isInteger(informado) ? { p_valor: informado } : {}) });
      if (error) throw error;
      if (!data || data.ok === false) {
        throw new Error(data && data.motivo === 'ja_rolou'
          ? (isEn ? 'You have already rolled.' : 'Você já rolou.')
          : data && data.motivo === 'valor_invalido'
          ? (isEn ? 'Enter a number from 1 to 10.' : 'Informe um número de 1 a 10.')
          : (isEn ? 'The roll could not be saved. Try again.' : 'Não deu para gravar a rolagem. Tente de novo.'));
      }
      const v = Number(data.valor);
      if (dadoRef.current && dadoRef.current.roll) dadoRef.current.roll(v);
      else setMostrado(v);
    } catch (e) {
      setErro((e && e.message) || String(e));
      setRolando(false);
    }
  };
  return (
    <div className="menestrel-ui fp-page batalha-jog-root">
      <div className="fp-card batalha-mng-page batalha-jog-card batalha-preparo">
        <div className="cartoes-barra batalha-trilho">
          <div className="best-header-acoes" role="toolbar" aria-label={isEn ? 'Battle' : 'Batalha'}>
            <button type="button" className="mc-acao" onClick={onVoltar}>
              <i className="ti ti-arrow-left" aria-hidden="true" />
              <span className="mc-acao-rotulo">{isEn ? 'Sheet' : 'Ficha'}</span>
            </button>
          </div>
        </div>
        <div className="batalha-preparo-corpo">
          <h2 className="batalha-preparo-titulo">{isEn ? 'The battle is being set up' : 'A batalha está sendo montada'}</h2>
          <p className="batalha-preparo-texto">
            {jaRolou || mostrado != null
              ? (isEn ? 'Your extra initiative is set. The battle starts when the Master is ready.'
                      : 'Sua iniciativa extra está marcada. A batalha começa quando o Mestre estiver pronto.')
              : (isEn ? `Roll the d10 for ${meu ? meu.nome : 'your character'}'s extra initiative.`
                      : `Role o d10 da iniciativa extra de ${meu ? meu.nome : 'seu personagem'}.`)}
          </p>
          <div className="batalha-preparo-dado">
            {D10 && <D10 ref={dadoRef} size={150}
              initialValue={valor != null ? valor : 10}
              onRoll={(v) => { setMostrado(v); setRolando(false); }} />}
          </div>
          {valor != null ? (
            <div className="mn-passe batalha-preparo-passe">
              <div className="mn-celula">
                <span className="mn-rotulo">{isEn ? 'Extra initiative' : 'Iniciativa extra'}</span>
                <span className="mn-celula-valor">{valor}</span>
              </div>
            </div>
          ) : (
            <button type="button" className="btn-primary batalha-preparo-rolar" disabled={rolando || !meu}
              onClick={() => (dadoReal ? setPedindoValor(true) : rolar())}>
              <i className="ti ti-icosahedron" aria-hidden="true" />
              {rolando ? (isEn ? 'Rolling…' : 'Rolando…') : (isEn ? 'Roll d10' : 'Rolar d10')}
            </button>
          )}
          {erro && <p className="err-msg" role="alert">{erro}</p>}
        </div>
      </div>
      {pedindoValor && (
        <ModalDadoReal faces={10} lang={lang}
          titulo={(isEn ? 'Initiative · ' : 'Iniciativa · ') + (meu ? meu.nome : '')}
          onClose={() => setPedindoValor(false)}
          onInformar={(v) => { setPedindoValor(false); rolar(v); }} />
      )}
    </div>
  );
}

function ConduzirBatalhaView({ batalha, historia, personagens = [], criaturas = [], lang, onVoltar, onAtualizado, onHeaderActionsChange, onRolagemPendenteChange }) {
  const isEn = lang === 'en';
  const tb = tBat(lang); // i18n-sync (Fase 3.3)
  useVentoDaBatalha((historia && historia.id) || batalha.historia_id);   // o vento pesa na virada
  const [tip, abrirTip, fecharTip, manterTip] = usePortalTooltip(60);
  const [estado, setEstado] = useState(batalha.estado);
  const [participantes, setParticipantes] = useState(batalha.participantes || []);
  const [rodada, setRodada] = useState(batalha.rodada || 0);
  /* VISIBILIDADE DO TABULEIRO (12/09/2026). Estado da BATALHA, não do
     participante: escuridão é do ambiente. 'clara' é o default e o valor de
     toda batalha que existia antes desta linha. */
  const [visibilidade, setVisibilidade] = useState(batalha.visibilidade || 'clara');
  // O fundo pintado do tabuleiro (24/10/2026): o ambiente da batalha, nulo = sem fundo.
  const [ambiente, setAmbiente] = useState(batalha.ambiente || '');
  const [iniciando, setIniciando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [error, setError] = useState(null);
  const [motorAberto, setMotorAberto] = useState(false);
  /* MESA EM TRÊS COLUNAS (23/10/2026, redesenho aprovado na prévia):
     iniciativa à esquerda, tabuleiro no meio, o combatente escolhido no
     painel fixo da direita. `painelEl` é o nó do painel (o tabuleiro desenha o
     conteúdo do card lá dentro, por portal); `escolhidoChave` guarda QUEM está
     escolhido — por chave, não por índice, porque a virada de rodada reordena
     a lista. Sem escolha, vale quem está na vez. */
  const [painelEl, setPainelEl] = useState(null);
  const [escolhidoChave, setEscolhidoChave] = useState(null);
  /* Edição de pool pelo card: clique numa das 4 barras (EF/EH/AR/KA) abre um
     campo pro Mestre digitar o valor. Substituiu o par de botões coração
     (dano/cura) em 01/09/2026 — eram dois painéis, um que SUBTRAÍA com
     cascata e outro que SOMAVA numa pool escolhida num seletor. Agora é um
     gesto só, e o mesmo da Ficha: clicou na barra, digitou o valor.
     `poolOpen` guarda "fkey|pool" pra saber qual barra de qual lutador. */
  const [poolOpen, setPoolOpen] = useState(null);
  const [poolVal, setPoolVal] = useState('');
  // Fase 6 — Status temporários, Encerrar
  const [statusNome,    setStatusNome]    = useState('');
  const [statusIcone,   setStatusIcone]   = useState('');
  const [statusRodadas, setStatusRodadas] = useState(3);
  // Fase 1.2 — painel do Envenenado (dano por rodada): valor digitado pelo Mestre.
  const [venenoOpen,    setVenenoOpen]    = useState(null);  // fkey do lutador com painel aberto
  const [venenoVal,     setVenenoVal]     = useState('');
  const [venenoRodadas, setVenenoRodadas] = useState(3);
  const [encerrarOpen,  setEncerrarOpen]  = useState(false); // painel inline com toggle de restaurar
  // "Avançar 25 min" no encerrar: o Mestre confirma, marcado por padrão (14/11/2026).
  const [avancarRelogio, setAvancarRelogio] = useState(true);
  // Reforços (29/09/2026): o modal de quem chega e o ponto sendo marcado
  // (índice do reforço em `participantes`; null = ninguém).
  const [reforcoOpen, setReforcoOpen] = useState(false);
  const [reforcoState, setReforcoState] = useState({ saving: false, canConfirm: false, total: 0 });
  const reforcoRef = useRef(null);
  const [marcandoChegada, setMarcandoChegada] = useState(null);
  const [catalogos, setCatalogos] = useState(null);
  // Quem chegou depois do começo (reforço, invocado) ganha a ficha — ver o hook.
  useCriaturasQueFaltam(participantes, catalogos, setCatalogos);
  const [acaoOpen, setAcaoOpen] = useState(false);
  /* Ataque a partir do avatar do INIMIGO (12/09/2026): { id, aba } de quem foi
     clicado. O painel abre no menu DELE, com ele já marcado como alvo e o
     lutador da vez como ator. `acaoOpen` continua sendo o interruptor — toda
     ação aplicada o fecha, e com ele este estado some. */
  const [ataqueContra, setAtaqueContra] = useState(null);
  useEffect(() => { if (!acaoOpen) setAtaqueContra(null); }, [acaoOpen]);
  /* Montagem: índice de quem o Mestre armou pra posicionar pelo ícone ao lado
     do nome (12/09/2026). O tabuleiro recebe como seleção controlada. */
  const [posicionando, setPosicionando] = useState(null);
  // Teste agora é uma tab dentro do painel de Ação (AcaoPanel) — não tem mais
  // estado/botão próprio no footer da batalha.
  // Rolagem comprometida dentro do AcaoPanel (já existe d20 sem aplicar) —
  // reportada via onRolagemPendenteChange, usada pra travar os botões do
  // header (Passar/Nova Rodada/Encerrar) enquanto durar. Ver AcaoPanel.
  const [rolagemPendente, setRolagemPendente] = useState(false);

  /* Rolagem feita e não aplicada, PERSISTIDA em batalhas.rolagem_pendente.
     Semeada da linha do banco: é isso que faz o resultado sobreviver a
     trocar de menu e a fechar o navegador. Toda escrita que APLICA a ação
     zera a coluna no mesmo update — ver os `rolagem_pendente: null`. */
  const [rolagemSalva, setRolagemSalva] = useState(batalha.rolagem_pendente || null);
  const salvarRolagem = (r) => { setRolagemSalva(r); persistir({ rolagem_pendente: r }); };
  // Sobe esse mesmo estado mais um nível, pro avô (BatalhasHistoriaView)
  // travar também a seta de voltar do header da página — mesmo padrão já
  // usado por onHeaderActionsChange logo abaixo.
  useEffect(() => {
    onRolagemPendenteChange && onRolagemPendenteChange(rolagemPendente);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rolagemPendente]);
  const [log, setLog] = useState(batalha.log || []);
  /* A CORTINA (10/11/2026, usuário: "Entre cada rodada da batalha, o mestre
     deverá aprovar a ação mudar de combatente, somente essa aprovação que vai
     aparecer o efeito do golpe ou magia"). Ver efeitos-da-vez.jsx. Só o
     Mestre grava a coluna. Sem a coluna no banco (gravação recusada), a
     aprovação se desliga e a mesa segue como antes. */
  /* DADO REAL (17/11/2026): o modo da batalha inteira, só o Mestre troca. Ver
     DadosReaisCtx. Grava direto na coluna, como a cortina. */
  const [dadosReais, setDadosReais] = useState(!!batalha.dados_reais);
  // A iniciativa que o Mestre marca: sorteada (virtual) ou informada (real).
  const [iniReal, setIniReal] = useState(null);   // { inst, nome, ehPj }
  const marcarIniciativa = (i, ehPj, valor) => {
    let next = definirIniciativa(participantes, i, valor);
    // Rolado pelo Mestre, o personagem não rola de novo na tela dele.
    if (ehPj) next = next.map((q, k) => (k === i ? { ...q, ini_rolada: true } : q));
    setParticipantes(next);
    persistir({ participantes: next });
  };
  const trocarDadosReais = async () => {
    const novo = !dadosReais;
    setDadosReais(novo);
    const { error: err } = await supabaseClient.from('batalhas').update({ dados_reais: novo }).eq('id', batalha.id);
    if (err) {
      console.warn('[batalha] dados_reais não gravou:', err.message);
      setDadosReais(!novo);
    }
  };
  const MC = window.MotorCortina;
  const [cortina, setCortina] = useState(batalha.cortina || null);
  /* OS OBSTÁCULOS DO CAMPO (29/11/2026): sorteados ao iniciar, gravados na
     linha da batalha. O registro do tabuleiro (definirObstaculos) é o que o
     movimento e o alcance leem; ver tabuleiro.jsx. */
  const [obstaculos, setObstaculos] = useState(Array.isArray(batalha.obstaculos) ? batalha.obstaculos : null);
  if (typeof window.definirObstaculos === 'function') window.definirObstaculos(estado === 'setup' ? [] : obstaculos);
  /* A BATALHA QUE JÁ CORRIA SEM OBSTÁCULOS (30/11/2026, usuário: "Onde estão os
     obstáculos do campo de batalha?"): as batalhas iniciadas antes deles nunca
     passaram pelo sorteio do iniciar(). Na primeira abertura do Mestre com a
     luta ativa e a coluna NULA (nunca sorteada — [] é "sorteado e vazio"),
     sorteia longe de quem está no campo e grava. */
  const sorteouObstaculos = useRef(false);
  /* E as do MODELO ANTIGO (30/11/2026, usuário: "Entrei em uma batalha que já
     existe e só vejo obstáculos retangulares"): obstáculo sem polígono (pts)
     é do sorteio de retângulos; a batalha ganha o terreno novo uma vez. */
  const obstaculosAntigos = Array.isArray(obstaculos) && obstaculos.some((o) => o && !Array.isArray(o.pts));
  useEffect(() => {
    if (sorteouObstaculos.current || estado !== 'ativa' || (obstaculos != null && !obstaculosAntigos)) return;
    if (typeof window.gerarObstaculos !== 'function') return;
    sorteouObstaculos.current = true;
    const novos = window.gerarObstaculos(participantes);
    setObstaculos(novos);
    supabaseClient.from('batalhas').update({ obstaculos: novos }).eq('id', batalha.id)
      .then(({ error: e }) => { if (e) console.error('[batalha] gravar obstáculos falhou:', e); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado, obstaculos]);
  /* A Arena (01/12/2026) não tem Mestre para aprovar a vez: nasce sem cortina. */
  const [semCortina, setSemCortina] = useState(!!batalha.arena);
  /* SÓ A COLUNA AUSENTE DESLIGA (14/11/2026, auditoria item 24). Qualquer erro
     ligava `semCortina` — uma queda de rede no meio da sessão desligava a
     aprovação para sempre naquela tela, e a mesa via os golpes antes do Mestre
     revelar. Desligar é para o banco sem a coluna (cortinaIndisponivel); erro
     passageiro mantém a cortina na tela e tenta gravar de novo, uma vez. */
  const ultimaCortinaRef = useRef(null);
  const gravarCortina = async (c, tentativa = 0) => {
    setCortina(c);
    ultimaCortinaRef.current = c;
    const { error: err } = await supabaseClient.from('batalhas').update({ cortina: c }).eq('id', batalha.id);
    if (!err) return;
    if (cortinaIndisponivel(err)) {
      console.warn('[batalha] cortina indisponível, a aprovação fica desligada:', err.message);
      setSemCortina(true);
      return;
    }
    console.warn('[batalha] cortina não gravou, tentando de novo:', err.message);
    if (tentativa < 1) {
      setTimeout(() => {
        // Só regrava se nada mais novo já foi para a cortina nesse meio-tempo.
        if (ultimaCortinaRef.current === c) gravarCortina(c, tentativa + 1);
      }, 1500);
    }
  };
  const aguardandoRevelar = !semCortina && estado === 'ativa' && !!MC && MC.cortinaAguardando(cortina, participantes, rodada);
  const vezAberta = estado === 'ativa' && participantes.some((p) => p && p.atual);
  useEffect(() => {
    if (semCortina || !MC || !vezAberta || cortina) return;
    gravarCortina(MC.abrirCortina(participantes, rodada, log, null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vezAberta, !!cortina, semCortina]);
  const revelarVez = () => {
    if (!MC || !aguardandoRevelar) return;
    gravarCortina(MC.revelarCortina(cortina, participantes, rodada, log));
  };

  const STATUS = {
    ativo:     { pt: 'Ativo',     en: 'Active'   },
    desmaiado: { pt: 'Desmaiado', en: 'Fainted'  },
    morto:     { pt: 'Morto',     en: 'Dead'     },
    desistiu:  { pt: 'Desistiu',  en: 'Withdrew' },
  };

  // Persiste no banco e aplica o estado local (locais) de forma otimista.
  /* MESCLA em vez de sobrescrever (13/09/2026). "O status envenenado não está
     mostrando. Não persiste." — gravar a lista inteira de participantes (e o
     log inteiro) apagava o que um jogador tinha gravado no meio-tempo, e a
     gravação do jogador apagava o que o Mestre fez (o Envenenado). Agora a
     tela manda o que TINHA (base = o estado deste render, de onde `campos`
     foi calculado) e o banco aplica só o que ela mudou
     (atualizar_batalha_mestre / batalha_mesclar_participantes). Gravação sem
     participantes nem log (rolagem_pendente, visibilidade) segue direta. */
  /* FILA (13/09/2026): gravar o dado (update direto) e aplicar a ação (RPC)
     saem colados desde a ação automática depois do dado. Em voo ao mesmo
     tempo, o update do dado podia chegar DEPOIS e deixar a rolagem já usada
     na coluna. Cada gravação espera a anterior terminar. */
  const filaGravacao = React.useRef(Promise.resolve());
  /* O QUE SÓ ACONTECE SE A LUTA GRAVAR (14/11/2026, auditoria item 9). A
     flecha, a ação do veneno da arma, o pergaminho, o item da aba Item e o
     aviso à mesa saíam ANTES da gravação da batalha: se ela falhasse, o item
     já tinha ido e a mesa lia um golpe que não aconteceu. Agora a ação ENFILA
     esses efeitos (aposGravar) e o persistir que ela dispara roda a fila só
     com o OK do banco; falhou, a fila é descartada. A ação é síncrona até o
     persistir, então a fila é dela inteira. */
  const efeitosDaAcao = React.useRef([]);
  const aposGravar = (fn) => { efeitosDaAcao.current.push(fn); };
  const [saqueDe, setSaqueDe] = useState(null);   // inst_id da criatura sendo saqueada (25/09/2026)
  const persistir = async (campos, locais) => {
    const efeitos = efeitosDaAcao.current;
    efeitosDaAcao.current = [];
    const baseParticipantes = participantes;
    const baseLog = log;
    // Líder morto espanta o bando (fugaNaGravacao). ANTES das quebras de
    // evocação: o minion que foge larga a magia, e essa quebra também vira linha.
    const fuga = (estado === 'ativa') ? fugaNaGravacao(campos, { log, rodada }) : { campos, texto: null };
    const funilMudou = fuga.campos !== campos; // fuga de bando OU cavaleiro derrubado
    if (funilMudou) campos = fuga.campos;
    const textoFuga = fuga.texto;
    if (textoFuga) efeitos.push(() => avisarFugaNaMesa(historia && historia.id, batalha.id, rodada, textoFuga));
    // Evocação que caiu nesta gravação vira linha na mesa (evocacoesQuebradas).
    if (campos && campos.participantes !== undefined) {
      const quebras = evocacoesQuebradas(baseParticipantes, campos.participantes);
      if (quebras.participantes !== campos.participantes) campos = { ...campos, participantes: quebras.participantes };
      if (historia && historia.id) quebras.eventos.forEach((ev) => efeitos.push(() => {
        supabaseClient.rpc('registrar_evento_mesa', {
          p_historia_id: historia.id, p_tipo: 'magia', p_texto: textoEvocacaoQuebrada(ev),
          p_meta: { batalha_id: batalha.id, rodada, fase_evocacao: 'quebrou', ...ev },
        }).then(({ error: rpcErr }) => {
          if (rpcErr) console.error('[batalha] registrar_evento_mesa (quebra) falhou:', rpcErr);
        });
      }));
    }
    if (locais) locais();
    // `locais` não tem a fuga: sobrepõe, senão os minions ficam de pé até o eco.
    if (funilMudou) { setParticipantes(campos.participantes); setLog(campos.log); if (campos.rodada != null) setRodada(campos.rodada); }
    setSalvando(true);
    let err = null;
    const anterior = filaGravacao.current;
    let liberar;
    filaGravacao.current = new Promise((r) => { liberar = r; });
    await anterior;
    try {
      if (campos && (campos.participantes !== undefined || campos.log !== undefined)) {
        const { participantes: pNovo, log: lNovo, ...extras } = campos;
        const { data, error } = await supabaseClient.rpc('atualizar_batalha_mestre', {
          p_batalha_id: batalha.id,
          p_participantes: pNovo !== undefined ? pNovo : null,
          p_base_participantes: pNovo !== undefined ? baseParticipantes : null,
          p_log: lNovo !== undefined ? lNovo : null,
          p_base_log: lNovo !== undefined ? baseLog : null,
          p_extras: extras,
        });
        err = error || (data && data.ok === false ? { message: data.motivo } : null);
      } else {
        ({ error: err } = await supabaseClient.from('batalhas').update(campos).eq('id', batalha.id));
      }
    } finally {
      liberar();
    }
    setSalvando(false);
    if (err) {
      setError(err.message);
      if (efeitos.length) console.warn('[batalha] gravação recusada: ' + efeitos.length + ' efeito(s) da ação descartado(s)');
      return false;
    }
    rodarEfeitosDaAcao(efeitos);
    onAtualizado && onAtualizado();
    return true;
  };

  // Carrega catálogos quando a batalha está ativa (necessários p/ as ações)
  useEffect(() => {
    if (estado !== 'ativa') return;
    let cancelled = false;
    (async () => {
      const pjIds  = participantes.filter((p) => p.tipo === 'pj').map((p) => p.ref_id);
      const criIds = participantes.filter((p) => p.tipo === 'criatura').map((p) => p.ref_id);
      const [pjRes, itRes, magRes, tecRes, habRes, criRes] = await Promise.all([
        // A Arena (01/12/2026): as fichas dos colegas vêm da RPC (o jogador não as lê pela tabela).
        batalha.arena ? supabaseClient.rpc('arena_personagens', { p_historia_id: batalha.historia_id })
          : pjIds.length  ? supabaseClient.from('personagens').select('*').in('id', pjIds) : Promise.resolve({ data: [] }),
        fetchCatalogoCompleto(),
        supabaseClient.from('magias').select('*'),
        supabaseClient.from('tecnicas').select('*'),
        supabaseClient.from('habilidades').select('*'),
        criIds.length ? supabaseClient.from('criaturas').select('*').in('id', criIds)  : Promise.resolve({ data: [] }),
      ]);
      if (cancelled) return;
      const cat = {
        pjById: {}, criById: {}, catalogoBySlug: {},
        magiasByKey: {}, tecnicasByKey: {},
        habilidadesByKey: {}, habilidadesDb: habRes.data || [],
      };
      (pjRes.data  || []).forEach((p) => { cat.pjById[p.id] = comRouboNaBatalha(batalha.arena ? pjEmForma(p) : p, historia && historia.data_jogo_atual); });
      (itRes.data  || []).forEach((it) => { cat.catalogoBySlug[it.slug] = it; });
      (magRes.data || []).forEach((m) => { cat.magiasByKey[m.key] = m; });
      (tecRes.data || []).forEach((t) => { cat.tecnicasByKey[t.key] = t; });
      (habRes.data || []).forEach((h) => { cat.habilidadesByKey[h.key] = h; });
      (criRes.data || []).forEach((c) => { cat.criById[c.id] = c; });
      // Treino (07/11/2026): nada da luta vai à ficha — ver ehTreino.
      cat.treinamento = !!batalha.treinamento;
      setCatalogos(cat);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line
  }, [estado]);

  // Realtime: reflete no Mestre as ações feitas por OUTRO cliente na mesma
  // batalha — em especial as do JOGADOR (que resolve via RPC
  // atualizar_batalha_jogador). Sem isto, a tela do Mestre só atualizaria após
  // ele próprio agir. O eco das escritas do próprio Mestre é idempotente
  // (mesmos valores → mesmo estado). Filtrado por id pra ignorar outras batalhas.
  useEffect(() => {
    if (!batalha || !batalha.id) return;
    /* NOME ÚNICO E O DELETE (14/11/2026, auditoria item 42). O canal se chamava
       `batalha_mestre_<id>`: duas abas do Mestre na mesma batalha disputavam o
       mesmo nome e uma perdia a assinatura. E só UPDATE era ouvido: encerrada
       em outra aba (encerrar_batalha apaga a linha), esta tela seguia mostrando
       uma batalha que não existe mais. O filtro do realtime não vale para
       DELETE, então ele é conferido pelo id da linha antiga. */
    const ch = supabaseClient
      .channel('batalha_mestre_' + batalha.id + '_' + Math.random().toString(36).slice(2))
      .on('postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'batalhas', filter: 'id=eq.' + batalha.id },
        (payload) => {
          const nova = payload && payload.new;
          if (!nova) return;
          if (nova.estado != null)        setEstado(nova.estado);
          if (nova.participantes != null) setParticipantes(nova.participantes);
          if (nova.rodada != null)        setRodada(nova.rodada);
          if (nova.log != null)           setLog(nova.log);
          if (nova.cortina !== undefined) setCortina(nova.cortina);
          if (nova.dados_reais !== undefined) setDadosReais(!!nova.dados_reais);
        })
      .on('postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'batalhas' },
        (payload) => {
          const velha = payload && payload.old;
          if (!velha || String(velha.id) !== String(batalha.id)) return;
          onAtualizado && onAtualizado();
          onVoltar && onVoltar();
        })
      .subscribe();
    return () => { supabaseClient.removeChannel(ch); };
    // eslint-disable-next-line
  }, [batalha && batalha.id]);

  /* O que montarSnapshots precisa além da lista: as pools da história, o
     catálogo de magias e a data do jogo. Serve à largada (iniciar) e aos
     reforços que chegam no meio da luta (adicionarReforcos, 29/09/2026). */
  const carregarBaseDosSnapshots = async () => {
    // Lê personagens_pools fresh da história (Fase 6: pools persistidos).
    let pools = null;
    if (historia && historia.id) {
      const { data: histRow } = await supabaseClient
        .from('historias').select('personagens_pools').eq('id', historia.id).maybeSingle();
      pools = histRow ? (histRow.personagens_pools || {}) : null;
    }
    /* DEGRAU 3: magia de calendário evocada antes da luta entra valendo.
       Para transformá-la em status o motor precisa do TEXTO DO NÍVEL (o
       catálogo) e da data do jogo, que é quem diz se ela já venceu. As duas
       são buscadas na largada (e na chegada de reforços) — não na montagem,
       onde ninguém ainda tem efeito para semear. */
    const [magRes, histData] = await Promise.all([
      supabaseClient.from('magias').select('*'),
      historia && historia.id
        ? supabaseClient.from('historias').select('data_jogo_atual').eq('id', historia.id).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);
    const magiasByKey = {};
    (magRes.data || []).forEach((m) => { magiasByKey[m.key] = m; });
    const dataJogo = (histData && histData.data && histData.data.data_jogo_atual) || null;

    return { pools, magiasByKey, dataJogo };
  };

  const iniciar = async () => {
    setIniciando(true); setError(null);
    try {
      const { pools, magiasByKey, dataJogo } = await carregarBaseDosSnapshots();
      // `participantes` (estado), NÃO `batalha.participantes` (prop).
      // O estado é inicializado da prop uma única vez (useState lá em cima) e
      // nunca ressincronizado, então é ELE que acumula o posicionamento do
      // setup — posicionarNoSetup escreve `pos` nele. Ler a prop aqui
      // ressuscitava a lista sem posição nenhuma, e todo mundo voltava para a
      // bancada assim que a batalha começava.
      const snaps0 = await montarSnapshots(participantes || [], pools, magiasByKey, dataJogo);
      // O prazo que falta de cada status da ficha vira rodadas (14/11/2026).
      const snaps = prazosDaFichaEmRodadas(snaps0, dataJogo, segundosDaRodada(snaps0));
      // EFETIVA: magia de velocidade ativa desde antes da luta já conta na ordem.
      let ordenados = ordenarIniciativaEfetiva(snaps);
      // Montaria em uso não abre a rodada: a vez é do cavaleiro.
      const primeiro = [...ordenados].sort((a, b) => a.ordem - b.ordem)
        .find((p) => p.status === 'ativo' && !ehMontariaEmUso(p, ordenados));
      ordenados = ordenados.map((p) => ({ ...p, atual: !!(primeiro && mesmoParticipante(p, primeiro)) }));
      await persistir({ estado: 'ativa', rodada: 1, participantes: ordenados }, () => {
        setParticipantes(ordenados); setRodada(1); setEstado('ativa');
      });
      // Os obstáculos: sorteados uma vez, longe de quem já está no campo.
      if (!(Array.isArray(obstaculos) && obstaculos.length) && typeof window.gerarObstaculos === 'function') {
        const novos = window.gerarObstaculos(ordenados);
        setObstaculos(novos);
        const { error: errObs } = await supabaseClient.from('batalhas').update({ obstaculos: novos }).eq('id', batalha.id);
        if (errObs) console.error('[batalha] gravar obstáculos falhou:', errObs);
      }
    } catch (e) {
      setError((e && e.message) || String(e));
    } finally {
      setIniciando(false);
    }
  };

  const current = participantes.find((p) => p.atual)
    || participantes.find((p) => p.status === 'ativo') || null;
  // Quem está DE FATO na vez — sem o fallback de `current`. É quem conduz
  // (Conduzir Oponente, 14/09/2026): a condução nunca cai em quem só é o
  // primeiro ativo da lista.
  const lutadorDaVez = participantes.find((p) => p.atual) || null;
  /* Magia canalizada PRONTA na vez de quem evoca (13/09/2026): o painel abre
     sozinho, já nela. Uma chave por ocasião (quem, qual magia, que rodada)
     para não reabrir depois que o Mestre fechar. */
  const idxProntoParaEvocar = participantes.findIndex((p) => p.atual && evocacaoPronta(p));
  const chaveEvocacaoPronta = (estado === 'ativa' && idxProntoParaEvocar >= 0)
    ? `${participantes[idxProntoParaEvocar].inst_id}:${participantes[idxProntoParaEvocar].evocando.magia_key}:${rodada}` : null;
  useEffect(() => {
    if (chaveEvocacaoPronta && catalogos && !aguardandoRevelar) { setAtaqueContra({ id: undefined, aba: 'magia', unica: true }); setAcaoOpen(true); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveEvocacaoPronta, !!catalogos, aguardandoRevelar]);

  /* ── TABULEIRO ────────────────────────────────────────────────────────
     Dois modos de colocar token no grid, propositalmente diferentes:

     SETUP — posicionamento livre. A batalha ainda não começou, então não
     há PA nem movimento pra gastar; a única regra é caber no tabuleiro e
     não empilhar. Escreve `pos` direto no participante CRU, que é o que
     `montarSnapshots` lê no iniciar() pra semear o snapshot.

     ATIVA — movimento de verdade: passa por moverParticipante, que cobra
     as células andadas do mov_rest e 1 PA, e recusa com motivo.

     Ambos devolvem boolean: true = o clique foi consumido (o tabuleiro
     limpa a seleção), false = recusado (a mensagem vai pro `error`).    */
  const posicionarNoSetup = (p, idx, destino) => {
    if (salvando) return false;
    if (!posValida(destino)) { setError(motivoMovimento('fora_do_tabuleiro', isEn)); return false; }
    if (celulaOcupada(destino, participantes, p)) { setError(motivoMovimento('celula_ocupada', isEn)); return false; }
    const posto = participantes.map((q, i) => (i === idx ? { ...q, pos: { x: destino.x, y: destino.y } } : q));
    // Posicionar o líder já coloca o bando em volta dele (bandoSegueLider).
    const next = bandoSegueLider(posto, p.inst_id);
    setError(null);
    persistir({ participantes: next }, () => setParticipantes(next));
    return true;
  };

  /* ── REFORÇOS (29/09/2026) — ver prepararReforcos/entrarReforcos ──
     Escolher quem chega é o mesmo NovaBatalhaView da montagem, só com quem
     da história ainda não está na luta. O snapshot sai AGORA (as pools e o
     calendário de agora); a entrada em cena fica para a virada. Nada vai ao
     log aqui: os jogadores descobrem quando o reforço entra. */
  const pjsForaDaBatalha = ((historia && historia.protagonista_ids) || [])
    .map((id) => personagens.find((p) => p.id === id)).filter(Boolean)
    .filter((pj) => !participantes.some((p) => p.tipo === 'pj' && String(p.ref_id) === String(pj.id)));
  const criaturasDaHistoria = ((historia && historia.criatura_ids) || [])
    .map((id) => criaturas.find((c) => c.id === id)).filter(Boolean);

  /* A INVOCAÇÃO CHEGA (Apelo, 09/11/2026). O milagre deixou
     `invocacao_pendente` no conjurador (aplicarEfeitoMagia) — venha a magia da
     tela do Jogador, do Mestre ou do automático. Só a tela do Mestre a
     materializa: lê a criatura no bestiário, monta o snapshot como num reforço
     e a põe em campo já, ao lado de quem invocou (participanteInvocado). Uma
     de cada vez; `invocandoRef` impede a mesma de entrar duas vezes enquanto
     a gravação volta. */
  const invocandoRef = useRef(null);
  // A Convocação Animal espera o Mestre escolher: { conjInstId, pend }.
  const [escolhaInvocacao, setEscolhaInvocacao] = useState(null);
  /* Fecha um pedido: tira a marca do conjurador, põe os que chegaram e conta
     à mesa. `novos` vazio = ninguém veio (criatura fora do bestiário, texto
     ilegível, ou o Mestre dispensou a convocação). */
  const concluirInvocacao = (conjInstId, pend, novosCrus, motivoVazio, silencioso = false) => {
    const idx = participantes.findIndex((p) => p && p.inst_id === conjInstId);
    if (idx < 0) return;
    const conj = participantes[idx];
    const limpo = participantes.map((p, i) => {
      if (i !== idx) return p;
      const { invocacao_pendente, ...resto } = p;
      return resto;
    });
    // A marca do pedido em quem chegou: é por ela que o pedido repetido é reconhecido.
    const novos = novosCrus.map((n) => ({ ...n, invocacao_id: pend.id, invocacao_magia: pend.magia_key, invocacao_rodada: rodada }));
    const next = novos.length ? [...limpo, ...novos] : limpo;
    if (historia && historia.id && !silencioso) {
      const nomes = novos.map((n) => n.nome);
      const lista = nomes.length > 1 ? nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1] : nomes[0];
      const texto = novos.length
        ? `${conj.nome} lançou ${pend.magia_nome}: ${lista} ${novos.length > 1 ? 'entram' : 'entra'} na batalha.`
        : `${conj.nome} lançou ${pend.magia_nome}, ${motivoVazio || 'mas ninguém atendeu'}.`;
      aposGravar(() => supabaseClient.rpc('registrar_evento_mesa', {
        p_historia_id: historia.id, p_tipo: 'magia', p_texto: texto,
        p_meta: { batalha_id: batalha.id, magia_key: pend.magia_key, icone: 'ti-feather' },
      }).then(({ error: rpcErr }) => {
        if (rpcErr) console.error('[batalha] registrar_evento_mesa (invocação) falhou:', rpcErr);
      }));
    }
    persistir({ participantes: next }, () => setParticipantes(next));
  };
  // Monta N combatentes da mesma criatura do bestiário, cada um na sua célula.
  const invocadosDoBestiario = async (conj, escolhidos, parte) => {
    const { pools, magiasByKey, dataJogo } = await carregarBaseDosSnapshots();
    const novos = [];
    for (const { id, nome, qtd } of escolhidos) {
      // Um snapshot por criatura, e cópias dele: montar todos juntos faria
      // formarBandos amarrar os animais num bando de líder e minions.
      const [snap] = await montarSnapshots([{ tipo: 'criatura', ref_id: id, nome }], pools, magiasByKey, dataJogo);
      if (!snap || snap.ausente) continue;
      // O invocado também tem nome próprio (14/11/2026): o Enviado do Apelo
      // chega como Gabriel, não como "Enviado II". `raca` é o tipo da criatura.
      const _batizar = typeof batizarCriaturas === 'function' ? batizarCriaturas : window.batizarCriaturas;
      for (let k = 0; k < (qtd || 1); k++) {
        let inv = participanteInvocado(snap, conj, [...participantes, ...novos], parte);
        if (typeof _batizar === 'function') {
          [inv] = _batizar([inv], () => ({ nome, tipo: snap.raca, estagio: snap.estagio }), [...participantes, ...novos]);
        }
        novos.push(inv);
      }
    }
    return novos;
  };
  // Põe em campo o que o pedido chama (bestiário ou ficha sintética) e fecha o pedido.
  const materializarInvocacao = async (conj, pend) => {
    let novos = [], motivo = null;
    try {
      if (pend.criatura) {
        const { data } = await supabaseClient.from('criaturas').select('id, nome').eq('nome', pend.criatura).limit(1);
        const cri = data && data[0];
        if (cri) novos = await invocadosDoBestiario(conj, [{ id: cri.id, nome: cri.nome, qtd: 1 }], 'celestial');
        else motivo = `mas ${pend.criatura} não está no bestiário`;
      } else if (pend.sintetico) {
        const ficha = fichaSintetica(pend, conj, catalogos);
        if (ficha) novos = [participanteInvocado(snapshotSintetico(ficha, conj), conj, participantes, 'desfaz')];
        else motivo = 'mas o texto do nível não diz como é o ser';
      }
    } catch (e) {
      console.error('[batalha] invocação falhou:', e);
      motivo = 'mas a invocação falhou';
    }
    concluirInvocacao(conj.inst_id, pend, novos, motivo);
  };
  /* A ESCOLHA DO JOGADOR NA RESISTÊNCIA À DOR (30/11/2026): ele anota
     dor_decisao pela RPC; só a tela do Mestre aplica, como na invocação. */
  useEffect(() => {
    if (estado !== 'ativa' || salvando || !catalogos) return;
    const idx = participantes.findIndex((x) => x && x.escolha_dor && (x.dor_decisao === 'usar' || x.dor_decisao === 'desmaiar'));
    if (idx < 0) return;
    const x = participantes[idx];
    const { dor_decisao, ...semDecisao } = x;
    const feito = dor_decisao === 'usar' ? usarResistenciaADor(semDecisao, catalogos) : desmaiarSemDor(semDecisao);
    const next = participantes.map((q, k) => (k === idx ? feito : q));
    persistir({ participantes: next }, () => setParticipantes(next));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [participantes, estado, salvando, !!catalogos]);
  /* arenaDorAuto (01/12/2026): na Arena ninguém responde pelo combatente do
     automático — ele usa a Resistência à Dor e segue lutando. */
  useEffect(() => {
    if (!batalha.arena || estado !== 'ativa' || salvando || !catalogos) return;
    const idx = participantes.findIndex((x) => x && x.escolha_dor && !x.dor_decisao && x.auto);
    if (idx < 0) return;
    const next = participantes.map((q, k) => (k === idx ? usarResistenciaADor(q, catalogos) : q));
    persistir({ participantes: next }, () => setParticipantes(next));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [participantes, estado, salvando, !!catalogos]);
  // A invocação à espera da aprovação do Mestre: { conjInstId, pend } (30/11/2026).
  const [aprovarInvocacao, setAprovarInvocacao] = useState(null);
  const decidirInvocacao = (aprova) => {
    const e = aprovarInvocacao;
    setAprovarInvocacao(null);
    if (!e) return;
    const conj = participantes.find((q) => q && q.inst_id === e.conjInstId);
    if (!conj) return;
    if (aprova) materializarInvocacao(conj, e.pend);
    else concluirInvocacao(conj.inst_id, e.pend, [], 'mas o Mestre não aprovou a invocação');
  };
  useEffect(() => {
    if (estado !== 'ativa' || salvando || !catalogos) return undefined;
    const idx = participantes.findIndex((p) => p && p.invocacao_pendente);
    if (idx < 0) return undefined;
    const conj = participantes[idx];
    const pend = conj.invocacao_pendente;
    if (invocandoRef.current === pend.id) return undefined;
    invocandoRef.current = pend.id;
    /* UM APELO, UM ENVIADO (29/11/2026, usuário: "Porque quando o Galadar usou
       Apelo, apareceram 4 enviados na batalha?"). O log mostrou a resolução do
       fim da rodada saindo duas vezes e a chegada cinco, em menos de um
       segundo: o invocandoRef só segura a MESMA tela, e cada eco da gravação
       (ou outra tela aberta na batalha) trazia o pedido de novo. Agora a
       trava está nos DADOS: se quem invocou já tem, nesta rodada, um invocado
       desta mesma magia (ou deste mesmo pedido), o pedido é só descartado. */
    const jaVeio = participantes.some((p) => p && p.invocado_por === conj.inst_id
      && (p.invocacao_id === pend.id || (p.invocacao_magia === pend.magia_key && p.invocacao_rodada === rodada)));
    if (jaVeio) { concluirInvocacao(conj.inst_id, pend, [], null, true); return undefined; }
    if (pend.escolha) { setEscolhaInvocacao({ conjInstId: conj.inst_id, pend }); return undefined; }
    /* A APROVAÇÃO DO MESTRE (30/11/2026, usuário: "Evocações que chamam outro
       combatente, tipo enviado, elemental, etc, devem ter a aprovação do mestre").
       O pedido de um personagem (ou do animal dele) espera a janela do Mestre;
       a criatura do próprio Mestre chega direto. */
    // Na Arena não há Mestre para aprovar (01/12/2026): a invocação vem direto.
    if (!batalha.arena && invocacaoPedeAprovacao(conj)) { setAprovarInvocacao({ conjInstId: conj.inst_id, pend }); return undefined; }
    materializarInvocacao(conj, pend);
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [participantes, estado, salvando, !!catalogos]);
  /* AS AURAS DE PÉ (29/11/2026): quem entra no raio — chegou na batalha, andou
     para dentro dele — recebe o efeito. Só a tela do Mestre grava, como na
     invocação; aplicarAurasAtivas devolve a mesma lista quando não há ninguém
     novo, e isso encerra o ciclo. */
  useEffect(() => {
    if (estado !== 'ativa' || salvando || !catalogos) return;
    const next = aplicarAurasAtivas(participantes, catalogos);
    if (next !== participantes) persistir({ participantes: next }, () => setParticipantes(next));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [participantes, estado, salvando, !!catalogos]);
  const confirmarConvocacao = async (escolhidos) => {
    const e = escolhaInvocacao;
    setEscolhaInvocacao(null);
    if (!e) return;
    const conj = participantes.find((p) => p && p.inst_id === e.conjInstId);
    if (!conj) return;
    let novos = [];
    try { novos = await invocadosDoBestiario(conj, escolhidos, null); }
    catch (err) { console.error('[batalha] convocação falhou:', err); }
    concluirInvocacao(e.conjInstId, e.pend, novos, escolhidos.length ? 'mas a convocação falhou' : 'mas nenhum animal atendeu');
  };

  /* A RESISTÊNCIA DO ALVO (18/11/2026): o Mestre rola pelas criaturas (e por
     quem está no automático, sem janela). Ver RolagemResistencia. */
  const resolverResistenciaDoAlvo = (alvo, pendId, soma) => {
    const idx = participantes.findIndex((q) => mesmoParticipante(q, alvo));
    if (idx < 0) return;
    const antes = participantes[idx];
    const r = resolverResistenciaPendente(antes, pendId, soma, catalogos);
    if (!r.pend || r.desfecho === 'empate') return;
    const next = participantes.map((q, i) => (i === idx ? r.participante : q));
    const novoLog = [...log, entradaLogResistencia(antes, r.pend, soma, r.desfecho, rodada)];
    if (historia && historia.id) {
      aposGravar(() => supabaseClient.rpc('registrar_evento_mesa', {
        p_historia_id: historia.id, p_tipo: 'teste', p_texto: textoResistenciaNaMesa(antes, r.pend, soma, r.desfecho),
        p_meta: { batalha_id: batalha.id, rodada, resistencia_tipo: r.pend.tipo, resultado: r.desfecho, soma },
      }).then(({ error: rpcErr }) => { if (rpcErr) console.error('[batalha] registrar_evento_mesa (resistência) falhou:', rpcErr); }));
    }
    persistir({ participantes: next, log: novoLog /* a rolagem é de quem está agindo */ }, () => { setParticipantes(next); setLog(novoLog); });
  };
  const aceitarResistenciaDoAlvo = (alvo, pendId) => {
    const idx = participantes.findIndex((q) => mesmoParticipante(q, alvo));
    if (idx < 0) return;
    const antes = participantes[idx];
    const r = aceitarResistenciaPendente(antes, pendId, catalogos);
    if (!r.pend) return;
    const next = participantes.map((q, i) => (i === idx ? r.participante : q));
    const novoLog = [...log, entradaLogAceitou(antes, r.pend, rodada)];
    if (historia && historia.id) {
      aposGravar(() => supabaseClient.rpc('registrar_evento_mesa', {
        p_historia_id: historia.id, p_tipo: 'teste', p_texto: textoResistenciaNaMesa(antes, r.pend, null, 'falhou'),
        p_meta: { batalha_id: batalha.id, rodada, resistencia_tipo: r.pend.tipo, resultado: 'falhou', aceitou: true },
      }).then(({ error: rpcErr }) => { if (rpcErr) console.error('[batalha] registrar_evento_mesa (resistência) falhou:', rpcErr); }));
    }
    persistir({ participantes: next, log: novoLog /* a rolagem é de quem está agindo */ }, () => { setParticipantes(next); setLog(novoLog); });
  };
  const resistAgora = estado === 'ativa' ? proximaResistencia(participantes, resistenciaDoMestre) : null;
  // Quem joga no automático resiste sozinho: a mesa não para esperando um clique.
  const chaveResistAuto = resistAgora && resistAgora.alvo.auto ? resistAgora.pend.id : null;
  useEffect(() => {
    if (!chaveResistAuto || salvando || !resistAgora) return undefined;
    // O que vem de aliado (um reforço) o automático aceita; o resto, resiste.
    const t = setTimeout(() => (resistAgora.pend.aliado
      ? aceitarResistenciaDoAlvo(resistAgora.alvo, resistAgora.pend.id)
      : resolverResistenciaDoAlvo(resistAgora.alvo, resistAgora.pend.id, somaAutomaticaDaResistencia(resistAgora.pend))), 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveResistAuto, salvando]);
  /* DADO REAL NO REFORÇO (18/11/2026): com a batalha em dado real, o Mestre
     informa o d10 de cada um que chega (um por tipo de criatura, um por
     personagem), um de cada vez; depois o reforço entra como sempre. */
  const [iniReforco, setIniReforco] = useState(null);   // { crus, pedidos, valores }
  const adicionarReforcos = async (crus, valoresReais) => {
    if (dadosReais && !valoresReais) {
      const pedidos = pedidosDeIniciativaDosReforcos(crus);
      if (pedidos.length) { setIniReforco({ crus, pedidos, valores: [] }); return; }
    }
    setError(null);
    try {
      const { pools, magiasByKey, dataJogo } = await carregarBaseDosSnapshots();
      // O d10 da iniciativa extra de quem chega (rolarIniciativaDosReforcos).
      let k = 0;
      const rolar = valoresReais ? () => valoresReais[k++] : rolarD10;
      const snaps0 = await montarSnapshots(rolarIniciativaDosReforcos(crus, rolar), pools, magiasByKey, dataJogo);
      // O reforço converte o prazo pela rodada que vai encontrar: a mesa + ele.
      const snaps = prazosDaFichaEmRodadas(snaps0, dataJogo, segundosDaRodada([...participantes, ...snaps0]));
      const next = [...participantes, ...prepararReforcos(snaps, rodada)];
      await persistir({ participantes: next }, () => setParticipantes(next));
      setReforcoOpen(false);
      // Já arma o ponto do primeiro que chega — o minion segue o líder.
      const primeiro = next.findIndex((p, i) => i >= participantes.length && papelNoBando(p) !== 'minion');
      setMarcandoChegada(primeiro >= 0 ? primeiro : null);
    } catch (e) {
      setError((e && e.message) || String(e));
    }
  };

  // O clique no tabuleiro só grava o ponto; ocupado ou não, a célula livre
  // mais próxima é resolvida na entrada (entrarReforcos).
  const marcarPontoDeChegada = (p, idx, destino) => {
    if (salvando) return false;
    if (!posValida(destino)) { setError(motivoMovimento('fora_do_tabuleiro', isEn)); return false; }
    const next = participantes.map((q, i) => (i === idx ? { ...q, pos_entrada: { x: destino.x, y: destino.y } } : q));
    setError(null);
    persistir({ participantes: next }, () => setParticipantes(next));
    return true;
  };

  // Tirar da chegada leva junto o bando do líder e o animal do PJ.
  const removerReforco = (idx) => {
    const r = participantes[idx];
    if (!ehReforco(r) || salvando) return;
    const sai = (q) => ehReforco(q) && (mesmoParticipante(q, r)
      || (!!r.inst_id && !!q.bando && q.bando.lider === r.inst_id)
      || (r.tipo === 'pj' && q.dono_pj != null && String(q.dono_pj) === String(r.ref_id)));
    const next = participantes.filter((q) => !sai(q));
    setMarcandoChegada(null);
    persistir({ participantes: next }, () => setParticipantes(next));
  };

  const moverNoTabuleiro = (p, idx, destino) => {
    if (salvando) return false;
    // Conduzir Oponente (14/09/2026): quem está na vez leva o adversário.
    if (!p.atual && lutadorDaVez && conducaoDisponivel(p, lutadorDaVez) > 0) {
      const rc = conduzirParticipante(p, lutadorDaVez, destino, participantes);
      if (!rc.ok) { setError(motivoMovimento(rc.motivo, isEn)); return false; }
      // A montaria e o bando do conduzido vão junto, como num passo dele.
      let conduzido = participantes.map((q, i) => (i === idx ? rc.participante : q));
      conduzido = bandoSegueLider(montariaSegue(conduzido, p.inst_id), p.inst_id);
      setError(null);
      persistir({ participantes: conduzido }, () => setParticipantes(conduzido));
      return true;
    }
    if (!p.atual) { setError(motivoMovimento('nao_e_a_vez', isEn)); return false; }
    const r = moverParticipante(p, destino, participantes);
    if (!r.ok) { setError(motivoMovimento(r.motivo, isEn)); return false; }
    // Mover GASTA 1 PA (13/09/2026, regra do usuário — ver moverParticipante).
    // Como toda ação, se era a última, a vez passa (mesma regra de aplicarTeste).
    /* ANDAR NÃO QUEBRA A CONCENTRAÇÃO — correção de regra em 12/09/2026.

       Desde 01/09/2026 o motor derrubava a magia sustentada ao andar, por uma
       leitura minha de "sustentar exige ficar parado". O usuário corrigiu: só
       ATACAR e LEVAR DANO NA EF derrubam. Quem sustenta pode se reposicionar.

       Na prática muda bastante a mesa: dava para perder a magia sem ter feito
       nada — um passo para sair da área de um inimigo custava a evocação. */
    const movido = participantes.map((q, i) => (i === idx ? r.participante : q));
    // A montaria vai junto: dois tokens em células diferentes seria pior do
    // que não ter montaria (ver montariaSegue).
    let next = montariaSegue(movido, p.inst_id);
    // Líder de bando leva os minions junto (bandoSegueLider, tabuleiro.jsx).
    next = bandoSegueLider(next, p.inst_id);
    setError(null);
    const quem = next.find((q) => mesmoParticipante(q, p));
    if (quem && quem.atual && !temAcaoRestante(quem)) {
      const prox = proximoAtivo(next, quem.ordem);
      if (!prox) { novaRodada(next, log, true); return true; }
      next = next.map((q) => ({ ...q, atual: mesmoParticipante(q, prox) }));
    }
    persistir({ participantes: next }, () => setParticipantes(next));
    return true;
  };

  // Enriquecimento do token (foto/raça). O snapshot já carrega os dois, mas
  // no SETUP os participantes ainda são crus — aí isto é a única fonte.
  const metaTokens = useMemo(() => {
    const m = {};
    (personagens || []).forEach((x) => { m['pj:' + x.id] = { foto_url: x.foto_url || null, raca: x.raca || null }; });
    (criaturas || []).forEach((x) => { m['criatura:' + x.id] = { foto_url: (typeof window.arteDaCriatura === 'function' && window.arteDaCriatura(x)) || null, raca: x.tipo || null }; });
    return m;
  }, [personagens, criaturas]);

  /* Edição manual de UMA pool (EF/EH/AR/KA) pelo clique na barra.
     Substituiu aplicarDano + aplicarCura em 01/09/2026. A diferença de fundo:
     os dois antigos operavam por DELTA — o dano descia em cascata EH→AR→EF
     com opção de crítico, a cura somava numa pool escolhida num seletor.
     Este DEFINE o valor da pool que o Mestre clicou, que é o gesto pedido e o
     mesmo que a Ficha já usa.

     O que NÃO se perde no caminho, e é por isso que não é um setState seco:
     baixar a EF pela barra tem as mesmas consequências de levar um golpe —
     derruba a magia que o lutador sustentava e, se ele cair na própria vez,
     passa o turno. Sem isso, a edição manual seria a porta pela qual o buraco
     de concentração voltaria. O status sai de statusPorPools, o mesmo que o
     consumo de item usa. */
  const aplicarPool = (idx, pool) => {
    const p = participantes[idx];
    if (!p) return;
    const atualizado = statusPorPools({ ...p, [pool]: valorPoolEditado(p, pool, poolVal) });
    let next = participantes.map((q, k) => (k === idx ? atualizado : q));
    next = [...quebrarConcentracaoPorDano(next, p, atualizado)];
    const fechar = fecharPool;
    if (atualizado.status !== 'ativo' && p.atual) {
      const prox = proximoAtivo(next, p.ordem);
      if (!prox) { fechar(); novaRodada(next); return; }   // era o último → vira a rodada
      next = next.map((q) => ({ ...q, atual: mesmoParticipante(q, prox) }));
    }
    persistir({ participantes: next }, () => { setParticipantes(next); fechar(); });
  };

  // Fase 6 — Status temporário: adiciona ao array do participante.
  const aplicarStatusTemp = (idx) => {
    const nome = String(statusNome || '').trim();
    const rodadas = Math.max(1, parseInt(statusRodadas || '1', 10) || 1);
    if (!nome) return;
    const novoStatus = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      nome,
      icone: String(statusIcone || '').trim() || null,
      rodadas_rest: rodadas,
    };
    const p = participantes[idx];
    const atual = Array.isArray(p.status_temp) ? p.status_temp : [];
    const atualizado = { ...p, status_temp: [...atual, novoStatus] };
    const next = participantes.map((q, i) => (i === idx ? atualizado : q));
    persistir({ participantes: next }, () => {
      setParticipantes(next);
      setStatusNome(''); setStatusIcone(''); setStatusRodadas(3);
    });
  };

  // Fecha o modal de Envenenar e devolve os campos ao padrão. Um lugar só,
  // porque o modal fecha por três vias (x, Cancelar e Escape do ModalShell).
  const fecharVeneno = () => { setVenenoOpen(null); setVenenoVal(''); setVenenoRodadas(3); };

  // Idem para o editor de pool. Mesmas três vias de saída do ModalShell.
  const fecharPool = () => { setPoolOpen(null); setPoolVal(''); };

  // Fase 1.2 — Aplica Envenenado com dano por rodada (direto na EF, regra
  // confirmada). O valor é digitado pelo Mestre; morde a cada Nova Rodada.
  /* O mesmo modal aplica Envenenado, Sangrando e Caído (13/09/2026) — ver
     statusAplicadoPeloMestre. `tipo` vem de venenoOpen. */
  const aplicarVeneno = (idx, tipo) => {
    const valor = Math.max(1, parseInt(venenoVal || '0', 10) || 0);
    const rodadas = Math.max(1, parseInt(venenoRodadas || '1', 10) || 1);
    if (tipo !== 'caido' && tipo !== 'distraido' && (!venenoVal || valor < 1)) return;
    const novoStatus = statusAplicadoPeloMestre(tipo, valor, rodadas, tb);
    const p = participantes[idx];
    const atual = Array.isArray(p.status_temp) ? p.status_temp : [];
    const atualizado = { ...p, status_temp: [...atual, novoStatus] };
    let next = participantes.map((q, i) => (i === idx ? atualizado : q));
    // Caído na própria vez fica sem ações: a vez passa agora, como na Falha Crítica.
    if (tipo === 'caido' && p.atual) {
      const prox = proximoAtivo(next, p.ordem);
      if (!prox) { fecharVeneno(); novaRodada(next); return; }
      next = next.map((q) => ({ ...q, atual: mesmoParticipante(q, prox) }));
    }
    persistir({ participantes: next }, () => { setParticipantes(next); fecharVeneno(); });
  };

  // Fase 6 — Remove um status temporário (clique no chip). O núcleo puro
  // mora em removerStatusTempParticipante (I3, abaixo); aqui é só o
  // call site: acha o participante, persiste.
  // statusId pode ser uma LISTA (o ícone agrupado, 30/11/2026): remove todas numa gravação.
  const removerStatusTemp = (idx, statusId) => {
    const ids = Array.isArray(statusId) ? statusId : [statusId];
    const atualizado = ids.reduce((p, id) => (p ? (removerStatusTempParticipante(p, id) || p) : p), participantes[idx]);
    if (!atualizado || atualizado === participantes[idx]) return;
    const next = participantes.map((q, i) => (i === idx ? atualizado : q));
    persistir({ participantes: next }, () => setParticipantes(next));
  };

  const aplicarAcao = (payload) => {
    // payload: { tipo: 'arma'|'magia', arma?, magia?, tecnica?, alvo, coluna, d20, resultado, dano, custo_karma,
    //            d20_critico?, res_critico?, tipo_critico?, tipo_critico_arma?, msg_critico? }
    const { tipo, arma, magia, tecnica, alvo, coluna, d20, resultado, dano, custo_karma,
            d20_critico, res_critico, tipo_critico, tipo_critico_arma, msg_critico,
            alvos_extras, dano_bruto } = payload;
    // aplicarGolpeEmAlvo finaliza o dano CONTRA CADA ALVO (ver F2 lá). O
    // painel manda os dois: `dano` já finalizado contra o alvo principal,
    // que é o número que vai pro log, e `dano_bruto`, que é o que o motor
    // usa. Payload antigo (sem dano_bruto) cai de volta em `dano`.
    const danoBase = (dano_bruto != null) ? dano_bruto : dano;
    // Meteoros (29/11/2026): os fragmentos repartidos entre os alvos — ver fragmentosPorAlvo.
    const fragsGolpe = (tipo === 'magia' && magia && Number(magia.fragmentos) > 1)
      ? fragmentosPorAlvo(magia, 1 + (Array.isArray(alvos_extras) ? alvos_extras.length : 0)) : null;
    const danoPraGolpe = danoBase * (fragsGolpe ? fragsGolpe[0] : 1);
    let _iFrag = 0;
    const danoDoExtra = () => { _iFrag += 1; return danoBase * (fragsGolpe ? (fragsGolpe[_iFrag] || 1) : 1); };
    const criticoBruto = !!(resultado && resultado.critico);
    // Evocação pronta com o alvo perdido: sai sem efeito (ver concluirEvocacaoPerdida).
    if (payload.evocacao_perdida) {
      const idxAtor = participantes.findIndex((p) => p.atual);
      if (idxAtor >= 0 && magia) concluirEvocacaoPerdida(idxAtor, magia);
      return;
    }
    // Resolução da magia de 1 rodada guardada (magia_pendente): o conjurador
    // não é o da vez — vem pelo inst_id — e nada se cobra de novo.
    const resolvendoPendente = !!payload.pendente_resolucao;
    const alvoIdx = participantes.findIndex((p) => mesmoParticipante(p, alvo));
    const atorIdx = resolvendoPendente
      ? participantes.findIndex((p) => p.inst_id === payload.ator_inst_id)
      : participantes.findIndex((p) => p.atual);
    if (resolvendoPendente && atorIdx >= 0 && (alvoIdx < 0 || !podeSerAtacado(participantes[alvoIdx]))) {
      descartarPendente(atorIdx);
      return;
    }
    if (alvoIdx < 0 || atorIdx < 0) return;
    /* MAGIA DE 1 RODADA na vez do conjurador (28/09/2026): o dado já rolou;
       o efeito espera o fim da rodada. Cobra, guarda o pedido e passa. */
    if (!resolvendoPendente && tipo === 'magia' && magia && ehEvocacaoDeFimDaRodada(magia)
        && !participantes[atorIdx].evocando) {   // canalização antiga em curso segue o caminho dela
      guardarPendente(atorIdx, 'acao', payload, custo_karma);
      return;
    }
    // Combate Não Letal (sem_critico): o Absurdo saiu na tabela, mas quem
    // ativou escolheu subjugar — resolve como golpe normal.
    const critico = criticoBruto && criticoPermitido(participantes[atorIdx]);

    // Elemento do golpe: só magia tem. Arma e "dano base" (Toque Gélido) vão
    // com null, e aí proteção elemental nenhuma os alcança — que é a regra.
    const elementoDoGolpe = (tipo === 'magia' && magia) ? (magia.elemento || null) : null;
    const extraEfGolpe = (tipo === 'magia' && magia) ? (Number(magia.dano_ef_extra) || 0) : 0;
    // Toque Gélido é a única da Fase 1 com dreno. Vem do registro, não de um
    // campo por magia: quem sabe que a magia drena é o mapa.
    // 'ef' = Elo Vital (10/11/2026): a EF que o alvo perde volta para quem lançou.
    const drenaGolpe = tipo === 'magia' && magia
      && (((magiaEfeitoDe(magia.key) || { efeitos: [] }).efeitos.some((e) => e.tipo === 'dreno_ef')) ? 'ef'
        : !!(magiaEfeitoDe(magia.key) || { efeitos: [] }).efeitos.some((e) => e.tipo === 'dreno_eh'));
    // Garras: "Causa 4 de dano, ignora a energia heroica". Mesma origem do
    // dreno — quem sabe é o registro, não um campo da linha da magia.
    const furaEhGolpe = tipo === 'magia' && magia
      && !!(magiaEfeitoDe(magia.key) || { efeitos: [] }).efeitos
        .some((e) => e.tipo === 'dano' && e.ignora_eh);
    /* LARGADA DA CANALIZAÇÃO: magia ofensiva de N rodadas não ataca ninguém
       agora. Cobra karma e PA, prende o conjurador, e o golpe acontece quando
       o contador zerar — momento em que este mesmo handler roda de novo, já
       com faseDeEvocacao devolvendo 'resolucao'.

       Sai ANTES de qualquer coisa tocar o alvo. O painel já não oferece o
       dado nesta fase (ver magiaEmLargada no AcaoPanel), então não há rolagem
       a descartar aqui. */
    const faseMagia = (tipo === 'magia' && magia)
      ? faseDeEvocacao(participantes[atorIdx], magia) : 'resolucao';
    // 'presa' = canalizando e ainda não pronta. Não larga de novo (recobraria
    // o karma) nem resolve: simplesmente não há ação a fazer.
    if (faseMagia === 'bloqueada' || faseMagia === 'presa') return;
    if (faseMagia === 'largada') {
      iniciarCanalizacaoOfensiva(atorIdx, magia, alvo, custo_karma);
      return;
    }
    // Magia de ATAQUE vinda de pergaminho: o papel some aqui, na resolução —
    // mesma regra do apoio, e por isso vem depois do return da largada.
    /* `participantes[atorIdx]`, não `ator`: `ator` é um const declarado mais
       abaixo nesta função, e lê-lo aqui lançava ReferenceError (TDZ) — toda
       magia de ataque do Mestre morria calada no clique (13/09/2026). */
    // Só com a luta gravada (auditoria item 9): falhou, o pergaminho fica.
    if (tipo === 'magia' && !resolvendoPendente) aposGravar(() => consumirItemDaMagia(participantes[atorIdx], magia, catalogos));
    let next = [...participantes];
    /* RESOLUÇÃO DA CANALIZAÇÃO (13/09/2026): o karma foi pago na largada e não
       se cobra de novo, e a evocação sai do conjurador ANTES da quebra de
       concentração — senão a magia que acabou de sair era registrada como
       "perdida". */
    const resolvendoEvocacao = tipo === 'magia' && evocacaoPronta(next[atorIdx])
      && next[atorIdx].evocando.magia_key === magia.key;
    if (resolvendoEvocacao) next[atorIdx] = soltarEvocacao(next[atorIdx]);
    // Atacar É uma ação: derruba a concentração de quem ataca.
    if (!resolvendoPendente) next = [...quebrarConcentracao(next, next[atorIdx].inst_id)];
    const alvoAntesDoGolpe = next[alvoIdx];
    next = aplicarGolpeEmAlvo(next, atorIdx, alvoIdx, danoPraGolpe, critico, elementoDoGolpe, drenaGolpe, furaEhGolpe, extraEfGolpe);
    // O desfecho de cada alvo, para os efeitos da revelação (17/11/2026) — ver fxDoGolpeNoAlvo.
    const fxAlvos = fxDoGolpeAnotado({}, alvoAntesDoGolpe, next[alvoIdx], danoPraGolpe, catalogos);
    // O efeito que acompanha o golpe da magia (derrubar, veneno, penalidade) — ver efeitoDaMagiaNoGolpe.
    if (tipo === 'magia') next = efeitoDaMagiaNoGolpe(next, atorIdx, alvoIdx, alvoAntesDoGolpe, magia);
    // Onde o dano caiu no alvo principal — o log diz "na energia física" (27/09/2026).
    const ondeDano = {
      eh: Math.max(0, (Number(alvoAntesDoGolpe && alvoAntesDoGolpe.eh) || 0) - (Number(next[alvoIdx] && next[alvoIdx].eh) || 0)),
      ef: Math.max(0, (Number(alvoAntesDoGolpe && alvoAntesDoGolpe.ef) || 0) - (Number(next[alvoIdx] && next[alvoIdx].ef) || 0)),
    };
    // Veneno (flecha ou arma untada): só se o golpe chegou à EF (28/09/2026).
    const venenoEf = venenoDoGolpe(tipo, arma, catalogos);
    const venenoPrincipal = aplicarVenenoSeChegouEf(next, alvoIdx, alvoAntesDoGolpe, venenoEf, { autor: next[atorIdx], rodada });
    next = venenoPrincipal.next;
    // Golpe Giratório: o MESMO golpe alcançando os alvos extras declarados
    // no painel (Ruling T6b-A). Cada alvo resolve a própria esquiva,
    // armadura e EH dentro de aplicarGolpeEmAlvo; o dano base é o mesmo.
    // O teto é reaplicado aqui mesmo já tendo sido aplicado no painel: o
    // payload vem de fora, e regra que só existe na UI não é regra.
    // Os nomes saem daqui pro log: sem eles, um giro que amassa três
    // inimigos era registrado como um golpe em UM deles, e os outros dois
    // perdiam EH e AR sem nenhum registro na mesa.
    const nomesAlvosExtras = [];
    const instAlvosExtras = [];   // os efeitos da revelação acham o token por aqui (10/11/2026)
    alvosExtrasEfetivos(next, next[atorIdx], alvoIdx, alvos_extras).forEach((exIdx) => {
      nomesAlvosExtras.push(next[exIdx].nome);
      if (next[exIdx].inst_id) instAlvosExtras.push(next[exIdx].inst_id);
      const exAntes = next[exIdx];
      const danoEx = danoDoExtra();
      next = aplicarGolpeEmAlvo(next, atorIdx, exIdx, danoEx, critico, elementoDoGolpe, drenaGolpe, furaEhGolpe, extraEfGolpe);
      fxDoGolpeAnotado(fxAlvos, exAntes, next[exIdx], danoEx, catalogos);
      if (tipo === 'magia') next = efeitoDaMagiaNoGolpe(next, atorIdx, exIdx, exAntes, magia);
      next = aplicarVenenoSeChegouEf(next, exIdx, exAntes, venenoEf, { autor: next[atorIdx], rodada }).next;
    });
    // O arco gasta a flecha; a arma untada, uma ação do veneno — só com a luta gravada.
    if (tipo === 'arma') {
      const atirador = next[atorIdx];
      aposGravar(() => gastarMunicaoEVeneno(atirador, arma, catalogos));
    }
    // O bônus de Ataque Impetuoso e o gatilho dos Botes foram usados neste golpe (em todos os alvos).
    next[atorIdx] = consumirEfeitosDoGolpe(next[atorIdx]);
    // Debita PA (sempre 1) e karma (se for magia; a canalização já pagou).
    const k = resolvendoEvocacao ? 0 : Math.max(0, custo_karma || 0);
    // Fase 2 das técnicas: ataque extra (Golpe Duplo, Contra-Ataque,
    // Flechadas Múltiplas) consome pa_ataque_extra em vez de pa_rest — só
    // na aba Arma. Técnica, magia, habilidade e item continuam pagando
    // pa_rest (ver aplicarTeste/aplicarEfeitoItem, que não tocam este bloco).
    if (resolvendoPendente) {
      // A pendente já pagou na vez do conjurador; aqui ela só sai dele.
      const { magia_pendente, ...semPendente } = next[atorIdx];
      next[atorIdx] = semPendente;
    } else next[atorIdx] = debitarCustoAtaque(next[atorIdx], tipo, k, tipo === 'magia' ? magia : null);
    // Magia ofensiva tambem queima a Oferenda: ela vale para UMA magia, seja
    // ela de ataque ou de apoio.
    if (tipo === 'magia' && !resolvendoPendente) next[atorIdx] = consumirOferenda(next[atorIdx], magia);

    // Falha Crítica (q=0): a consequência do segundo dado cai no PRÓPRIO
    // atacante (Fase 1.1) — dano pulando EH + status mecânico da tabela.
    let danoSelf = 0;
    if (tipo_critico === 'self' && res_critico) {
      const fc = aplicarFalhaCritica(next[atorIdx], tipo === 'magia' ? magia : arma, res_critico.q);
      next[atorIdx] = fc.participante;
      danoSelf = fc.dano;
    }
    // A falha crítica dá 1 ação a cada um do outro time (acaoExtraPorFalhaCritica).
    const fcExtra = (resultado && resultado.q === 0)
      ? acaoExtraPorFalhaCritica(next, next[atorIdx]) : { participantes: next, ganharam: [] };
    next = fcExtra.participantes;
    // Rotineiro encerra a vez (30/11/2026) — ver encerrarPorRotineiro.
    if (resultado && resultado.codigo === 'R') next[atorIdx] = encerrarPorRotineiro(next[atorIdx]);

    // PA zerado, incapaz OU sem ações (FC caído) → auto-passa a vez
    let viraRodada = false;
    const ator = next[atorIdx];
    if ((!temAcaoRestante(ator) || ator.status !== 'ativo' || statusTemEfeito(ator, 'sem_acoes')) && ator.atual
      && !querRecuarDepoisDoAtaque(ator, next)) {
      const prox = proximoAtivo(next, ator.ordem);
      if (prox) {
        next = next.map((p) => ({ ...p, atual: mesmoParticipante(p, prox) }));
      } else {
      // Sem próximo elegível: era o último da ordem. A rodada vira sozinha
      // no fim (novaRodada abaixo), em vez de largar a batalha sem `atual`.
        viraRodada = true;
      }
    }

    const nomeAcao = tipo === 'magia' ? (magia && magia.nome) : (arma && arma.nome);
    const entry = {
      rodada, ts: Date.now(),
      autor_tipo: ator.tipo, autor_ref_id: ator.ref_id, autor_nome: participantes[atorIdx].nome,
      acao: tipo,                                // 'arma' | 'magia'
      alvo_tipo: alvo.tipo, alvo_ref_id: alvo.ref_id, alvo_nome: alvo.nome,
      // Quem atacou quem, por instância (08/11/2026): dois orcs têm o mesmo
      // ref_id. O modo automático revida o último que o atacou.
      autor_inst_id: ator.inst_id || null, alvo_inst_id: alvo.inst_id || null,
      ...(nomesAlvosExtras.length ? { alvos_extras_nomes: nomesAlvosExtras } : {}),
      ...(instAlvosExtras.length ? { alvos_extras_inst_ids: instAlvosExtras } : {}),
      // O que a revelação anima (10/11/2026): o elemento da magia e o tipo do golpe.
      ...(elementoDoGolpe ? { elemento: elementoDoGolpe } : {}),
      ...(tipo === 'arma' && arma ? { golpe_tipo: tipoCriticoDoGrupo(arma.grupo_sigla || arma.grupo || '') } : {}),
      ...(Object.keys(fxAlvos).length ? { fx_alvos: fxAlvos } : {}),
      arma_nome: nomeAcao,                       // mantém nome do campo p/ retrocompat do render
      ...(venenoPrincipal.aplicado > 0 ? { veneno_ef: venenoPrincipal.aplicado } : {}),
      ...(venenoPrincipal.pendente ? { veneno_pendente: true } : {}),
      coluna, d20,
      resultado: resultado ? resultado.codigo : null,
      resultado_nome: resultado ? resultado.pt : null,
      dano, critico,
      ...(tipo_critico ? {
        d20_critico,
        critico_tipo: tipo_critico,
        critico_arma_tipo: tipo_critico_arma,
        dano_self: danoSelf || undefined,
        critico_resultado: res_critico ? res_critico.codigo : null,
        critico_resultado_nome: res_critico ? res_critico.pt : null,
        critico_q: res_critico ? res_critico.q : null,
        critico_msg: msg_critico || null,
      } : {}),
      ...(tipo === 'magia' ? { magia_key: magia.key, magia_nivel: magia.nivel, custo_karma: k } : {}),
      ...(tecnica ? { tecnica_key: tecnica.key, tecnica_nome: tecnica.nome, tecnica_efeito: tecnica.efeito || null } : {}),
    };
    const linhaFc = entradaLogAcaoExtraFc(participantes[atorIdx].nome, fcExtra.ganharam, rodada);
    const novoLog = linhaFc ? [...log, entry, linhaFc] : [...log, entry];

    // Notifica a Central de Mensagens da Mesa via RPC (fire-and-forget).
    // Todos na história (Mestre + Jogadores) recebem via Realtime.
    // Falha de rede não bloqueia o fluxo local.
    if (historia && historia.id) {
      const atorNome = participantes[atorIdx].nome;
      const texto = textoGolpeNaMesa({
        ator: participantes[atorIdx], alvoNome: alvo.nome, acaoNome: nomeAcao, tipo,
        resultado, dano: (Number(dano) || 0) * (fragsGolpe ? fragsGolpe[0] : 1), alvosExtras: nomesAlvosExtras, msgCritico: msg_critico, ondeDano,
      }) + textoVenenoDoGolpe(arma, venenoPrincipal, lang === 'en');
      const meta = {
          batalha_id:     batalha.id,
          rodada,
          autor_nome:     atorNome,
          alvo_nome:      alvo.nome,
          ...(nomesAlvosExtras.length ? { alvos_extras_nomes: nomesAlvosExtras } : {}),
          acao_nome:      nomeAcao,
          coluna,         d20,
          resultado:      resultado ? resultado.codigo : null,
          resultado_q:    resultado ? resultado.q      : null,
          ...metaDetalheDoGolpe(payload, participantes[atorIdx], participantes[alvoIdx], elementoDoGolpe),
          ...metaNarracaoDoGolpe({ tipo, arma, elemento: elementoDoGolpe, autor: participantes[atorIdx],
            alvo: participantes[alvoIdx], resultado, dano, onde: ondeDano, critico }),
          dano,
          critico:        critico || undefined,
          ...(tipo_critico ? {
            d20_critico,
            critico_tipo:          tipo_critico,
            critico_resultado:     res_critico ? res_critico.codigo : null,
            critico_q:             res_critico ? res_critico.q      : null,
            critico_msg:           msg_critico || undefined,
          } : {}),
          ...(tipo === 'magia' ? { magia_key: magia.key, custo_karma: k } : {}),
      };
      aposGravar(() => supabaseClient.rpc('registrar_evento_mesa', {
        p_historia_id: historia.id,
        p_tipo: tipo === 'magia' ? 'magia' : 'ataque',
        p_texto: texto,
        p_meta: meta,
      }).then(({ error: rpcErr }) => {
        if (rpcErr) console.error('[batalha] registrar_evento_mesa (ataque) falhou:', rpcErr);
      }));
    }

    // A resolução da pendente acontece na vez de OUTRO: não mexe na rolagem
    // nem no painel de quem está agindo.
    if (resolvendoPendente) {
      persistir({ participantes: next, log: novoLog /* pendente: a rolagem é de quem está agindo */ }, () => { setParticipantes(next); setLog(novoLog); });
      return;
    }
    if (viraRodada) { setRolagemSalva(null); novaRodada(next, novoLog, true); return; }
    setRolagemSalva(null);
    persistir({ participantes: next, log: novoLog, rolagem_pendente: null }, () => {
      setParticipantes(next); setLog(novoLog); setAcaoOpen(false);
    });
  };

  /* MAGIA DE 1 RODADA — a guarda e a resolução (28/09/2026). Ver
     guardarMagiaPendente/pendenteParaResolver. Guardar é uma ação como
     qualquer outra: derruba a concentração anterior, gasta o frasco ou o
     pergaminho, loga e passa a vez quando o PA acaba. */
  const guardarPendente = (atorIdx, tipoPendente, payload, custoKarma) => {
    const magia = payload.magia;
    let next = [...quebrarConcentracao(participantes, participantes[atorIdx].inst_id)];
    aposGravar(() => consumirItemDaMagia(participantes[atorIdx], magia, catalogos));
    next = guardarMagiaPendente(next, atorIdx, tipoPendente, payload, custoKarma, rodada);
    const ator = next[atorIdx];
    const texto = lang === 'en'
      ? `${primeiroNome(ator.nome)} cast ${magia.nome} — the spell takes effect at the end of the round.`
      : `${primeiroNome(ator.nome)} evocou ${magia.nome} — a magia sai no fim da rodada.`;
    const entry = { rodada, ts: Date.now(), acao: 'sistema', texto,
      autor_tipo: ator.tipo, autor_ref_id: ator.ref_id, autor_nome: ator.nome,
      magia_key: magia.key, fase_evocacao: 'pendente' };
    const novoLog = [...log, entry];
    if (historia && historia.id) {
      aposGravar(() => supabaseClient.rpc('registrar_evento_mesa', {
        p_historia_id: historia.id, p_tipo: 'magia', p_texto: texto,
        p_meta: { batalha_id: batalha.id, rodada, magia_key: magia.key, fase_evocacao: 'pendente' },
      }).then(({ error: rpcErr }) => { if (rpcErr) console.error('[batalha] registrar_evento_mesa (pendente) falhou:', rpcErr); }));
    }
    let viraRodada = false;
    if ((!temAcaoRestante(ator) || ator.status !== 'ativo' || statusTemEfeito(ator, 'sem_acoes')) && ator.atual
      && !querRecuarDepoisDoAtaque(ator, next)) {
      const prox = proximoAtivo(next, ator.ordem);
      if (prox) next = next.map((p) => ({ ...p, atual: mesmoParticipante(p, prox) }));
      else viraRodada = true;
    }
    if (viraRodada) { setRolagemSalva(null); novaRodada(next, novoLog, true); return; }
    setRolagemSalva(null);
    persistir({ participantes: next, log: novoLog, rolagem_pendente: null }, () => {
      setParticipantes(next); setLog(novoLog); setAcaoOpen(false);
    });
  };
  // A pendente perdeu o alvo (morreu, fugiu): sai sem efeito, e a mesa sabe.
  const descartarPendente = (atorIdx) => {
    const ator = participantes[atorIdx];
    if (!ator || !ator.magia_pendente) return;
    const { magia_pendente, ...semPendente } = ator;
    const next = participantes.map((p, i) => (i === atorIdx ? semPendente : p));
    const texto = lang === 'en'
      ? `${primeiroNome(ator.nome)}'s ${magia_pendente.magia_nome || 'spell'} fizzled — the target is gone.`
      : `A magia ${magia_pendente.magia_nome || ''} de ${primeiroNome(ator.nome)} se perdeu — o alvo não está mais lá.`;
    const novoLog = [...log, { rodada, ts: Date.now(), acao: 'sistema', texto }];
    persistir({ participantes: next, log: novoLog /* pendente: a rolagem é de quem está agindo */ }, () => { setParticipantes(next); setLog(novoLog); });
  };
  /* Quem resolve é SÓ o painel do Mestre, para a magia não sair duas vezes
     (o Jogador guarda, nunca resolve). Uma por vez: cada persistência muda
     `participantes` e o efeito roda de novo para a próxima. */
  const resolvendoPendenteRef = React.useRef(null);
  useEffect(() => {
    if (!participantes || !participantes.length || estado !== 'ativa' || !catalogos) return;
    const p = pendenteParaResolver(participantes, rodada);
    if (!p) { resolvendoPendenteRef.current = null; return; }
    const chave = p.inst_id + ':' + p.magia_pendente.rodada + ':' + p.magia_pendente.magia_key;
    if (resolvendoPendenteRef.current === chave) return;
    resolvendoPendenteRef.current = chave;
    const pedido = { ...p.magia_pendente.payload, pendente_resolucao: true, ator_inst_id: p.inst_id };
    if (p.magia_pendente.tipo === 'apoio') aplicarApoio(pedido);
    else aplicarAcao(pedido);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [participantes, rodada, estado, !!catalogos]);
  /* Gravação que falhou solta a chave (08/11/2026, revisão da batalha): sem
     isto a magia_pendente ficava no conjurador e o efeito acima, vendo a mesma
     chave, nunca tentava de novo — "evocando" eterno até recarregar. A nova
     tentativa vem na próxima mudança da mesa, não num laço imediato. */
  useEffect(() => { if (error) resolvendoPendenteRef.current = null; }, [error]);

  /* Largada da canalização de uma magia OFENSIVA (lado Mestre).
     Espelha o ramo 'iniciou' de passoDeApoio, com a persistência deste lado.
     Não toca no alvo: só cobra, prende o conjurador e loga. O golpe acontece
     quando o contador zerar e aplicarAcao rodar de novo. */
  const iniciarCanalizacaoOfensiva = (atorIdx, magia, alvo, custoKarma) => {
    const k = Math.max(0, custoKarma || 0);
    // Começar a evocar é uma ação: derruba a concentração anterior.
    let next = [...quebrarConcentracao(participantes, participantes[atorIdx].inst_id)];
    const cat = magia.catalogo || magia;
    next[atorIdx] = iniciarEvocacao(next[atorIdx], { ...cat, key: magia.key },
      magia.nivel, [alvo && alvo.inst_id].filter(Boolean), k, magia.karma_coluna);

    const nRodadas = evocacaoEmRodadas(cat).rodadas;
    const entry = {
      rodada, ts: Date.now(),
      autor_tipo: next[atorIdx].tipo, autor_ref_id: next[atorIdx].ref_id,
      autor_nome: next[atorIdx].nome,
      acao: 'magia', fase_evocacao: 'iniciou',
      alvo_tipo: alvo.tipo, alvo_ref_id: alvo.ref_id, alvo_nome: alvo.nome,
      magia_key: magia.key, magia_nivel: magia.nivel, arma_nome: magia.nome,
      evocacao_rodadas: nRodadas, custo_karma: k,
    };
    const novoLog = [...log, entry];

    if (historia && historia.id) {
      const textoLargada = textoPassoDeApoio('iniciou', next[atorIdx].nome, magia, alvo.nome, false);
      aposGravar(() => supabaseClient.rpc('registrar_evento_mesa', {
        p_historia_id: historia.id,
        p_tipo: 'magia',
        p_texto: textoLargada,
        p_meta: { batalha_id: batalha.id, ...entry },
      }).then(({ error: rpcErr }) => {
        if (rpcErr) console.error('[batalha] registrar_evento_mesa (evocacao) falhou:', rpcErr);
      }));
    }

    /* Começar a canalizar prende a ação (evocacaoPrendeAcao): a vez passa.
       A tela do Jogador já passava (autoPassarSeNecessario); a do Mestre
       deixava a vez parada em quem ficou sem ação (13/09/2026). */
    const quem = next[atorIdx];
    if (quem.atual && !temAcaoRestante(quem)) {
      const prox = proximoAtivo(next, quem.ordem);
      if (!prox) { setRolagemSalva(null); novaRodada(next, novoLog, true); return; }
      next = next.map((q) => ({ ...q, atual: mesmoParticipante(q, prox) }));
    }

    setRolagemSalva(null);
    persistir({ participantes: next, log: novoLog, rolagem_pendente: null }, () => {
      setParticipantes(next); setLog(novoLog); setAcaoOpen(false);
    });
  };

  /* Evocação PRONTA cujo alvo caiu ou saiu do alcance (13/09/2026). A magia
     sai sem efeito (spec §4.3): cobra o PA do turno, limpa a evocação e diz
     na mesa o que aconteceu — antes ela ficava pronta para sempre, sem alvo
     para mirar e sem uma linha no log. */
  const concluirEvocacaoPerdida = (atorIdx, magia) => {
    const quemEvoca = participantes[atorIdx];
    const alvoId = quemEvoca && quemEvoca.evocando && (quemEvoca.evocando.alvos || [])[0];
    const alvoAntigo = participantes.find((q) => q.inst_id === alvoId) || null;
    let next = [...participantes];
    next[atorIdx] = concluirEvocacaoSemAlvo(next[atorIdx]);
    const entry = {
      rodada, ts: Date.now(),
      autor_tipo: quemEvoca.tipo, autor_ref_id: quemEvoca.ref_id, autor_nome: quemEvoca.nome,
      acao: 'magia', fase_evocacao: 'perdeu',
      alvo_nome: alvoAntigo ? alvoAntigo.nome : null,
      magia_key: magia.key, magia_nivel: magia.nivel, arma_nome: magia.nome,
    };
    const novoLog = [...log, entry];
    if (historia && historia.id) {
      aposGravar(() => supabaseClient.rpc('registrar_evento_mesa', {
        p_historia_id: historia.id, p_tipo: 'magia',
        p_texto: textoPassoDeApoio('perdeu', quemEvoca.nome, magia, entry.alvo_nome, false),
        p_meta: { batalha_id: batalha.id, ...entry },
      }).then(({ error: rpcErr }) => {
        if (rpcErr) console.error('[batalha] registrar_evento_mesa (evocacao perdida) falhou:', rpcErr);
      }));
    }
    const quem = next[atorIdx];
    if (quem.atual && !temAcaoRestante(quem)) {
      const prox = proximoAtivo(next, quem.ordem);
      if (!prox) { setRolagemSalva(null); novaRodada(next, novoLog, true); return; }
      next = next.map((q) => ({ ...q, atual: mesmoParticipante(q, prox) }));
    }
    setRolagemSalva(null);
    persistir({ participantes: next, log: novoLog, rolagem_pendente: null }, () => {
      setParticipantes(next); setLog(novoLog); setAcaoOpen(false);
    });
  };

  // Fase 5d — aplica um teste (Habilidade / Técnica / Resistência).
  // Debita 1 PA do testador (não necessariamente o ator da vez), não aplica
  // dano (efeito é narrativo), e loga em batalha.log com acao='teste'.
  const aplicarTeste = (payload) => {
    // payload comum: { tipo_teste, testador, d20 }
    //   tipo_teste='habilidade'|'tecnica' → { chave, nome, coluna, resultado }
    //   tipo_teste='resistencia'          → { resistencia_tipo, forca_ataque, forca_defesa, alvo_resist, resultado }
    const { tipo_teste, testador } = payload;
    const testIdx = participantes.findIndex((p) => mesmoParticipante(p, testador));
    if (testIdx < 0) return;

    let next = [...participantes];
    // Fazer um teste é uma ação: quebra a concentração de quem testou.
    next = [...quebrarConcentracao(next, next[testIdx].inst_id)];
    // REGRA NOVA (revisão final): técnica modo 'total' é ativação LIVRE — 0
    // PA, marca a flag em vez de debitar. Qualquer outro teste (habilidade,
    // resistência, técnica modo 'teste') segue debitando 1 PA como sempre.
    next[testIdx] = (tipo_teste === 'tecnica' && payload.tecnica)
      ? debitarCustoTecnica(next[testIdx], payload.tecnica.key)
      : { ...next[testIdx], pa_rest: Math.max(0, (next[testIdx].pa_rest || 0) - 1) };
    // Magia "para o próximo teste" (Avaliação, Faro…) some depois dele.
    if (tipo_teste === 'habilidade') {
      next[testIdx] = consumirDificuldadeDoTeste(next[testIdx], { nome: payload.nome, grupo: payload.grupo });
      // Escapar do Prender (30/11/2026): passou na dificuldade média, solta.
      next[testIdx] = soltarSeEscapou(next[testIdx], payload.nome, payload.resultado && payload.resultado.q);
    }

    // Fase 1 das técnicas: aplica o efeito mecânico.
    //   modo 'total' → aplica sempre (não há dado).
    //   modo 'teste' → só no sucesso (o resultado já veio resolvido no payload).
    // Aparece nas DUAS cópias de aplicarTeste porque o Mestre e o Jogador têm
    // handlers separados; a REGRA mora em aplicarEfeitoTecnica, aqui é só a
    // chamada. Ver batalha.jsx:5517 pro precedente de cópia dessincronizada.
    let efeitoTecnicaAplicado = null;
    if (tipo_teste === 'tecnica' && payload.tecnica) {
      const reg = tecnicaEfeitoDe(payload.tecnica.key);
      const passou = payload.sem_dado
        || (payload.resultado && payload.resultado.q >= D20_QUALIDADE_MINIMA[reg && reg.dificuldade]);
      if (reg && passou) {
        // Lista vazia = alvo é o próprio testador ('self').
        // Quem ativou, pra Escolta ancorar a defesa emprestada. Nome igual
        // nas duas cópias de propósito: só a linha do índice difere.
        const fonteInstId = next[testIdx].inst_id;
        const destinos = (payload.alvos_efeito && payload.alvos_efeito.length)
          ? payload.alvos_efeito.slice(0, reg.maxAlvos || payload.alvos_efeito.length)
          : [next[testIdx]];
        // Fase 2, Task 8: a regra mora em efeitoAncoraNoAtacante (pura e
        // testada) — aqui é só a chamada, igual nas duas cópias.
        const ancoraNoAtacante = efeitoAncoraNoAtacante(reg);
        const atingidos = [];
        destinos.forEach((destino) => {
          const dIdx = next.findIndex((p) => mesmoParticipante(p, destino));
          if (dIdx < 0) return;
          if (ancoraNoAtacante) {
            next[testIdx] = aplicarEfeitoTecnica(next[testIdx], payload.tecnica, payload.valor_total,
              { fonteInstId, alvoInstId: next[dIdx].inst_id });
          } else {
            next[dIdx] = aplicarEfeitoTecnica(next[dIdx], payload.tecnica, payload.valor_total, { fonteInstId });
          }
          // Estilhaçar e Retalhar gastam a armadura do alvo NA HORA — é dano
          // em equipamento, não um status que dura rodadas.
          next[dIdx] = aplicarDanoEquipamento(next[dIdx], reg);
          // Prender (30/11/2026): o resultado vira a dificuldade de escapar.
          next[dIdx] = marcarDificuldadeDoPreso(next[dIdx], payload.resultado);
          atingidos.push(next[dIdx].nome);
        });
        // O uso Único é do ATOR, mesmo quando o efeito cai só nos outros.
        next[testIdx] = marcarTecnicaUsada(next[testIdx], payload.tecnica.key);
        if (atingidos.length) {
          efeitoTecnicaAplicado = {
            key: payload.tecnica.key, valor: payload.valor_total, alvos: atingidos,
          };
        }
      }
    }

    // Se quem testou era o ator da vez e ficou sem PA → passa a vez.
    let viraRodada = false;
    const t = next[testIdx];
    // Incapaz ou "sem ações" também passa — como no Jogador (autoPassarSeNecessario).
    if (t.atual && (!temAcaoRestante(t) || t.status !== 'ativo' || statusTemEfeito(t, 'sem_acoes'))) {
      const prox = proximoAtivo(next, t.ordem);
      if (prox) {
        next = next.map((p) => ({ ...p, atual: mesmoParticipante(p, prox) }));
      } else {
      // Sem próximo elegível: era o último da ordem. A rodada vira sozinha
      // no fim (novaRodada abaixo), em vez de largar a batalha sem `atual`.
        viraRodada = true;
      }
    }

    const base = {
      rodada, ts: Date.now(),
      autor_tipo: t.tipo, autor_ref_id: t.ref_id, autor_nome: testador.nome,
      acao: 'teste', tipo_teste,
      d20: payload.d20,
    };
    let entry;
    if (tipo_teste === 'resistencia') {
      entry = {
        ...base,
        resistencia_tipo: payload.resistencia_tipo,    // 'rf' | 'rm'
        forca_ataque:     payload.forca_ataque,
        forca_defesa:     payload.forca_defesa,
        alvo_resist:      payload.alvo_resist,
        resultado:        payload.resultado,           // 'resistiu' | 'falhou' | 'empate'
      };
    } else {
      entry = {
        ...base,
        chave: payload.chave, nome: payload.nome,
        coluna: payload.coluna,
        resultado:      payload.resultado ? payload.resultado.codigo : null,
        resultado_nome: payload.resultado ? payload.resultado.pt     : null,
        critico:       !!(payload.resultado && payload.resultado.critico),
        // Dificuldade pedida e veredito — só o teste de habilidade os tem.
        ...(payload.dificuldade ? { dificuldade: payload.dificuldade, passou: payload.passou } : {}),
        tecnica_efeito_aplicado: efeitoTecnicaAplicado,
      };
    }

    const novoLog = [...log, entry];

    // Notifica a Central de Mensagens da Mesa (fire-and-forget).
    if (historia && historia.id) {
      let texto, tipoEvento;
      if (tipo_teste === 'resistencia') {
        tipoEvento = 'teste';
        const resLabel = payload.resultado === 'resistiu' ? 'Resistiu'
          : payload.resultado === 'falhou' ? 'Não resistiu' : 'Empate — role de novo';
        texto = `${primeiroNome(testador.nome)} testou resistência (${(payload.resistencia_tipo || '').toUpperCase()}) → ${resLabel} (d20 ${payload.d20})`;
      } else {
        tipoEvento = 'teste';
        const resNome = payload.resultado ? payload.resultado.pt : null;
        texto = `${primeiroNome(testador.nome)} usou ${payload.nome || payload.chave}`;
        if (resNome) texto += ` → ${resNome}`;
        /* VEREDITO do teste de habilidade (12/09/2026). A mensagem dizia a
           qualidade ("→ Difícil") e parava aí; quem lia não sabia se aquilo
           bastava para o que o Mestre havia pedido. A ficha sempre disse
           sucesso/falha — agora a batalha diz também, com a dificuldade. */
        if (tipo_teste === 'habilidade' && payload.dificuldade && payload.passou != null) {
          const dif = (window.D20_DIF_LABEL || {})[payload.dificuldade];
          texto += ` — ${dif ? dif.pt : payload.dificuldade}: ${payload.passou ? 'passou' : 'falhou'}`;
        }
        // Técnica modo 'total' não rola d20 (payload.d20 fica null) — omite o
        // trecho do dado pra não virar "d20 null" na Central de Mensagens.
        // Duplicado no handler do Jogador logo abaixo; mantenha os dois iguais.
        texto += payload.d20 == null ? ` (col ${payload.coluna})` : ` (col ${payload.coluna}, d20 ${payload.d20})`;
        // Lacuna relatada em mesa: sem isto a mensagem só dizia o resultado do
        // dado, e "Falha Crítica" ficava indistinguível de "sem automação" —
        // ver textoEfeitoTecnica. Duplicado no handler do Jogador; mantenha
        // os dois iguais.
        if (tipo_teste === 'tecnica' && payload.tecnica) {
          texto = textoCurtoTecnica(testador.nome, payload.nome || payload.chave, payload.tecnica.key, efeitoTecnicaAplicado, resNome);
        }
      }
      aposGravar(() => supabaseClient.rpc('registrar_evento_mesa', {
        p_historia_id: historia.id,
        p_tipo: tipoEvento,
        p_texto: texto,
        p_meta: {
          batalha_id: batalha.id,
          rodada,
          testador_nome: testador.nome,
          tipo_teste,
          d20: payload.d20,
          ...(tipo_teste === 'resistencia' ? {
            resistencia_tipo: payload.resistencia_tipo,
            forca_ataque:     payload.forca_ataque,
            forca_defesa:     payload.forca_defesa,
            resultado:        payload.resultado,
          } : {
            chave:          payload.chave,
            nome:           payload.nome,
            coluna:         payload.coluna,
            coluna_base:    payload.coluna_base,
            resultado_nome: payload.resultado ? payload.resultado.pt : null,
            resultado:      payload.resultado ? payload.resultado.codigo : null,
            resultado_q:    payload.resultado ? payload.resultado.q      : null,
          }),
        },
      }).then(({ error: rpcErr }) => {
        if (rpcErr) console.error('[batalha] registrar_evento_mesa (teste) falhou:', rpcErr);
      }));
    }

    if (viraRodada) { setRolagemSalva(null); novaRodada(next, novoLog, true); return; }
    setRolagemSalva(null);
    persistir({ participantes: next, log: novoLog, rolagem_pendente: null }, () => {
      setParticipantes(next); setLog(novoLog); setAcaoOpen(false);
    });
  };

  // Fase 7 — usar um item consumível do inventário do PJ em combate.
  // Debita 1 PA do ator (mesmo padrão de aplicarTeste), aplica o efeito do
  // item (efeito_positivo/efeito_negativo do catálogo) no SNAPSHOT do
  // participante via aplicarEfeitoItemSnapshot, loga em batalha.log com
  // acao='item' (tipo já previsto no schema), e — diferente de
  // aplicarAcao/aplicarTeste — CONSOME o item de verdade: escreve a baixa
  // de quantidade direto em personagens.inventario (mesmo padrão de
  // escrita otimista que inventario.jsx usa pro autosave, sem RPC).
  const aplicarItem = (payload) => {
    // payload: { ator, instanceId, slug, nome, quantidade }
    const { ator, instanceId, slug, nome, quantidade } = payload;
    const atorIdx = participantes.findIndex((p) => mesmoParticipante(p, ator));
    if (atorIdx < 0) return;
    const cat = (catalogos && catalogos.catalogoBySlug) ? catalogos.catalogoBySlug[slug] : null;
    const qtd = Math.max(1, Number(quantidade) || 1);

    let next = [...participantes];
    // Usar item é uma ação: quebra a concentração de quem usou.
    next = [...quebrarConcentracao(next, next[atorIdx].inst_id)];
    // Aplica o efeito (se houver) no snapshot do ator.
    next[atorIdx] = aplicarEfeitoItemSnapshot(next[atorIdx], cat, qtd);
    // Usar item NÃO gasta PA (18/11/2026, usuário: "Usar item não gasta ação"),
    // mas é um por rodada (itemJaUsado).
    if (itemJaUsado(next[atorIdx])) return;
    next[atorIdx] = { ...next[atorIdx], item_usado: true };

    // PA zerado OU ator incapacitado pelo próprio item (efeito negativo
    // derrubou/matou) → auto-passa a vez (mesmo comportamento do lado do
    // jogador, autoPassarSeNecessario).
    let viraRodada = false;
    const atorSnap = next[atorIdx];
    // `sem_acoes` entra aqui igual em aplicarAcao/aplicarApoio — era a única
    // das três que não checava, e um FC "caído por N rodadas" que usasse item
    // ficava com a vez presa.
    if (atorSnap.atual && (!temAcaoRestante(atorSnap) || atorSnap.status !== 'ativo'
                           || statusTemEfeito(atorSnap, 'sem_acoes'))
        && !querRecuarDepoisDoAtaque(atorSnap, next)) {
      const prox = proximoAtivo(next, atorSnap.ordem);
      if (prox) {
        next = next.map((p) => ({ ...p, atual: mesmoParticipante(p, prox) }));
      } else {
      // Sem próximo elegível: era o último da ordem. A rodada vira sozinha
      // no fim (novaRodada abaixo), em vez de largar a batalha sem `atual`.
        viraRodada = true;
      }
    }

    const entry = {
      rodada, ts: Date.now(),
      autor_tipo: atorSnap.tipo, autor_ref_id: atorSnap.ref_id, autor_nome: atorSnap.nome,
      acao: 'item',
      item_slug: slug, item_nome: nome, quantidade: qtd,
      efeito_positivo: cat ? (cat.efeito_positivo || null) : null,
      efeito_negativo: cat ? (cat.efeito_negativo || null) : null,
    };
    const novoLog = [...log, entry];

    // Notifica a Central de Mensagens da Mesa (fire-and-forget — mesmo padrão das demais ações).
    if (historia && historia.id) {
      const texto = `${primeiroNome(atorSnap.nome)} usou ${nome}`;
      aposGravar(() => supabaseClient.rpc('registrar_evento_mesa', {
        p_historia_id: historia.id,
        p_tipo: 'item',
        p_texto: texto,
        p_meta: { batalha_id: batalha.id, rodada, autor_nome: atorSnap.nome, item_nome: nome, quantidade: qtd },
      }).then(({ error: rpcErr }) => {
        if (rpcErr) console.error('[batalha] registrar_evento_mesa (item) falhou:', rpcErr);
      }));
    }

    // Consumo real: baixa a quantidade no inventário do PJ (tabela personagens),
    // escrita otimista direta do client — mesmo padrão do autosave que
    // 07-inventario/inventario.jsx já usa pra usarItem() fora de combate.
    // Só pra ator.tipo==='pj' (criaturas não têm inventário consumível aqui).
    // SÓ o inventário vai pra ficha agora. Condição e vitalidade alteradas em
    // combate ficam no snapshot e só chegam na ficha no ENCERRAMENTO (decisão
    // do usuário, 01/09/2026: "os status alterados em combate só são levados
    // para a ficha após o combate"), o que reverte o write-through de
    // condições que existia aqui desde 06/07/2026.
    //
    // O inventário é exceção consciente: o item saiu da mochila de fato, não é
    // status. Adiar isso exigiria carregar o consumo no snapshot até o fim e
    // ainda deixaria a bolsa mentindo durante toda a batalha.
    // Só com a luta gravada (auditoria item 9): falhou, o item fica na mochila.
    if (ator.tipo === 'pj') {
      aposGravar(() => consumirItemDoPJ(ator.ref_id, slug, qtd, catalogos).then((r) => {
        if (!r.ok) { console.error('[batalha] consumo de item falhou:', r.error); return; }
        // Reflete no cache local pra lista do AcaoPanel não esperar refetch.
        const cache = catalogos && catalogos.pjById && catalogos.pjById[ator.ref_id];
        if (cache) catalogos.pjById[ator.ref_id] = { ...cache, inventario: r.inventario };
      }));
    }

    if (viraRodada) { setRolagemSalva(null); novaRodada(next, novoLog, true); return; }
    setRolagemSalva(null);
    persistir({ participantes: next, log: novoLog, rolagem_pendente: null }, () => {
      setParticipantes(next); setLog(novoLog); setAcaoOpen(false);
    });
  };

  /* Confere a mochila ANTES de aplicar (auditoria item 27) — ver
     itemAindaNaMochila. Depois da leitura, roda o aplicarItem da render mais
     nova (ref): a mesa pode ter mudado enquanto o banco respondia. */
  const aplicarItemRef = useRef(null);
  aplicarItemRef.current = aplicarItem;
  const aplicarItemConferido = async (payload) => {
    const { ator, slug, quantidade } = payload || {};
    if (ator && ator.tipo === 'pj') {
      const ok = await itemAindaNaMochila(ator.ref_id, slug, Math.max(1, Number(quantidade) || 1), catalogos);
      if (!ok) {
        setError(isEn ? 'That item is no longer in the backpack — the list was refreshed.'
          : 'Esse item não está mais na mochila — a lista foi atualizada.');
        return;
      }
    }
    aplicarItemRef.current(payload);
  };

  // Fase 5e (01/09/2026) — aplica uma magia de APOIO (buff/debuff de
  // velocidade). Debita 1 PA e o karma do conjurador, aplica o efeito no alvo
  // (se ele não resistiu) e loga. Diferente de aplicarAcao: não há dano nem
  // cascata, e o dado só entra quando a magia exige teste de resistência.
  const aplicarApoio = (payload) => {
    const { ator, alvo, magia, custo_karma, resistencia, d20, resistiu, falhou_teste } = payload;
    // Resolução da magia de 1 rodada guardada — ver aplicarAcao.
    const resolvendoPendente = !!payload.pendente_resolucao;
    const atorIdx = resolvendoPendente
      ? participantes.findIndex((p) => p.inst_id === payload.ator_inst_id)
      : participantes.findIndex((p) => mesmoParticipante(p, ator));
    const alvoIdx = participantes.findIndex((p) => mesmoParticipante(p, alvo));
    if (resolvendoPendente && atorIdx >= 0
        && (alvoIdx < 0 || ['morto', 'desistiu'].includes(participantes[alvoIdx].status))) {
      descartarPendente(atorIdx);
      return;
    }
    if (atorIdx < 0 || alvoIdx < 0) return;
    // Magia de 1 rodada na vez do conjurador: o efeito espera o fim da rodada.
    if (!resolvendoPendente && ehEvocacaoDeFimDaRodada(magia) && !participantes[atorIdx].evocando) {
      guardarPendente(atorIdx, 'apoio', payload, custo_karma);
      return;
    }

    // Lançar uma magia é uma ação: derruba qualquer concentração ANTERIOR
    // deste conjurador antes de aplicar a nova. Ninguém sustenta duas.
    // (A pendente que agora sai já fez isso na vez dela.)
    let next = resolvendoPendente ? [...participantes] : quebrarAntesDoApoio(participantes, atorIdx, magia);

    const k = Math.max(0, custo_karma || 0);
    // Larga a canalização OU resolve — a decisão é de passoDeApoio, e é a
    // mesma nos dois lados (ver handleApoio no BatalhaJogadorView).
    const antesDoApoio = next;
    const passo = passoDeApoio(next, atorIdx, alvoIdx, magia, k, resistiu, falhou_teste, resolvendoPendente);
    next = passo.participantes;
    const curou = curaDoPasso(antesDoApoio, next);
    /* Pergaminho gasta na RESOLUÇÃO, não na largada: quem começa a canalizar
       e é interrompido não perdeu o papel. Falhar no teste ou perder o alvo,
       sim — o pergaminho foi lido. */
    if (passo.fase !== 'iniciou' && !resolvendoPendente) aposGravar(() => consumirItemDaMagia(ator, magia, catalogos));

    const entry = {
      rodada, ts: Date.now(),
      autor_tipo: ator.tipo, autor_ref_id: ator.ref_id, autor_nome: participantes[atorIdx].nome,
      acao: 'apoio',
      fase_evocacao: passo.fase,
      ...(passo.extras && passo.extras.length ? { alvos_extras_inst_ids: passo.extras, alvos_extras_nomes: passo.atingidos.slice(1) } : {}),
      alvo_tipo: alvo.tipo, alvo_ref_id: alvo.ref_id, alvo_nome: alvo.nome,
      magia_key: magia.key, magia_nivel: magia.nivel, arma_nome: magia.nome,
      mod_vb: magia.mod_vb, rodadas: magia.rodadas,
      concentracao: !!magia.concentracao,
      custo_karma: k,
      ...(resistencia ? { resistencia, d20, resistiu: !!resistiu } : {}),
      // Quanto a magia devolveu de EF + EH (29/11/2026, para as estatísticas da batalha).
      ...(curou > 0 ? { cura_total: curou } : {}),
    };
    const novoLog = [...log, entry];

    if (historia && historia.id) {
      const nomeAtor = participantes[atorIdx].nome;
      aposGravar(() => textoPassoDeApoioComCura(passo.fase, nomeAtor, magia, alvo.nome, resistiu, historia.id, lang)
        .then((texto) => supabaseClient.rpc('registrar_evento_mesa', {
          p_historia_id: historia.id,
          p_tipo: 'magia',
          p_texto: texto,
          p_meta: { batalha_id: batalha.id, ...entry },
        }))
        .then(({ error: rpcErr }) => {
          if (rpcErr) console.error('[batalha] registrar_evento_mesa (apoio) falhou:', rpcErr);
        }));
    }

    // A pendente sai na vez de OUTRO: não passa vez nem mexe no painel dele.
    if (resolvendoPendente) {
      persistir({ participantes: next, log: novoLog /* pendente: a rolagem é de quem está agindo */ }, () => { setParticipantes(next); setLog(novoLog); });
      return;
    }
    // Mesma regra de fim de turno das outras ações.
    let viraRodada = false;
    const a = next[atorIdx];
    if ((!temAcaoRestante(a) || a.status !== 'ativo' || statusTemEfeito(a, 'sem_acoes')) && a.atual
      && !querRecuarDepoisDoAtaque(a, next)) {
      const prox = proximoAtivo(next, a.ordem);
      if (prox) next = next.map((q) => ({ ...q, atual: mesmoParticipante(q, prox) }));
      else viraRodada = true;
    }
    if (viraRodada) { setRolagemSalva(null); novaRodada(next, novoLog, true); return; }
    setRolagemSalva(null);
    persistir({ participantes: next, log: novoLog, rolagem_pendente: null }, () => {
      setParticipantes(next); setLog(novoLog); setAcaoOpen(false);
    });
  };

  const mudarStatus = (idx, novo) => {
    const alvo = participantes[idx];
    // Reativar não tem consequência nenhuma além do próprio status: não
    // devolve concentração e não toma a vez de quem está agindo.
    if (novo === 'ativo' || !alvo) {
      // Minion que fugiu e o Mestre traz de volta: `fugiu: false` o põe de novo
      // no tabuleiro e impede fugaDeBandos de espantá-lo outra vez.
      const next = participantes.map((p, i) => (i === idx
        ? { ...p, status: novo, ...(p.fugiu && novo === 'ativo' ? { fugiu: false } : {}) } : p));
      persistir({ participantes: next }, () => setParticipantes(next));
      return;
    }
    // Desmaiar, morrer ou desistir: status + concentração + vez, na mesma
    // regra que o Jogador usa em handleDesistir (saidaDeCombate).
    const { participantes: next, viraRodada } = saidaDeCombate(participantes, alvo, novo);
    if (viraRodada) { novaRodada(next); return; }          // era o último → vira a rodada
    persistir({ participantes: next }, () => setParticipantes(next));
  };

  /* TIRAR DO CAMPO (29/11/2026, usuário: "Dê a opção para o mestre para remover
     combatentes do campo de batalha, principalmente aqueles que já morreram").
     Sai da lista de participantes de vez — do tabuleiro, da iniciativa e dos
     cards. Antes de sair: quem estava montado nele (ou nele montado) desmonta,
     e, se era a vez dele, a vez passa pela mesma regra do Desistir
     (saidaDeCombate), virando a rodada se ele era o último. O log da mesa diz
     quem saiu. */
  const removerCombatentes = (instIds) => {
    const ids = new Set((instIds || []).filter(Boolean));
    if (!ids.size) return;
    let base = participantes;
    base.forEach((p) => {
      if (!p) return;
      if (ids.has(p.inst_id) && p.montaria) base = desmontar(base, p.inst_id);
      else if (p.montaria && ids.has(p.montaria.inst_id)) base = desmontar(base, p.inst_id);
    });
    let viraRodada = false;
    const daVez = base.find((p) => p && p.atual && ids.has(p.inst_id));
    if (daVez && estado === 'ativa') {
      const r = saidaDeCombate(base, daVez, 'desistiu');
      base = r.participantes; viraRodada = !!r.viraRodada;
    }
    const nomes = participantes.filter((p) => p && ids.has(p.inst_id)).map((p) => p.nome);
    const next = base.filter((p) => !(p && ids.has(p.inst_id)));
    if (historia && historia.id && nomes.length) {
      const lista = nomes.length > 1 ? nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1] : nomes[0];
      const texto = isEn
        ? `The GM removed ${lista} from the battlefield.`
        : `O Mestre retirou ${lista} do campo de batalha.`;
      aposGravar(() => supabaseClient.rpc('registrar_evento_mesa', {
        p_historia_id: historia.id, p_tipo: 'sistema', p_texto: texto,
        p_meta: { batalha_id: batalha.id, removidos: [...ids] },
      }).then(({ error: rpcErr }) => { if (rpcErr) console.error('[batalha] registrar_evento_mesa (remover) falhou:', rpcErr); }));
    }
    if (viraRodada) { novaRodada(next); return; }
    persistir({ participantes: next }, () => setParticipantes(next));
  };
  const mortosNoCampo = participantes.filter((p) => p && p.status === 'morto');

  /* Virada consolidada (Fase 1.2): dano por rodada morde → decrementa status
     → reordena por iniciativa efetiva → escolhe o primeiro elegível.
     MESMA função usada pelo handlePassar do Jogador quando a rodada vira.

     `base`/`logBase` existem porque a virada deixou de ser só do botão "Nova
     Rodada" (30/08/2026): todo caminho que termina o turno do ÚLTIMO da ordem
     — atacar, testar, usar item, morrer, mudar de status — cai aqui com o
     estado que ele acabou de montar, em vez de zerar o `atual` de todos e
     deixar a batalha parada esperando um clique. */
  const novaRodada = (base, logBase, limpaRolagem) => {
    const { participantes: next, eventos } = montarNovaRodada(base || participantes);
    const novaR = rodada + 1;
    // Mesmo texto de virada que o Jogador escreve (entradaLogViradaRodada) —
    // era copiado aqui e lá, e passou a ser um só quando os quatro handle* do
    // Jogador também precisaram dele.
    const entradaVirada = entradaLogViradaRodada(eventos, novaR);
    // A fala da rodada (29/11/2026): a cada 3, um combatente do Mestre grita — ver falas-batalha.jsx.
    if (historia && historia.id && typeof window.anunciarFalaDaRodada === 'function') {
      aposGravar(() => window.anunciarFalaDaRodada(historia.id, batalha.id, next, novaR));
    }
    let novoLog = logBase || log;
    if (entradaVirada) {
      novoLog = [...novoLog, entradaVirada];
      if (historia && historia.id) {
        // A virada só se anuncia se gravar (auditoria item 9).
        aposGravar(() => supabaseClient.rpc('registrar_evento_mesa', {
          p_historia_id: historia.id,
          p_tipo: 'sistema',
          p_texto: `Rodada ${novaR}: ${entradaVirada.texto}`,
          p_meta: { batalha_id: batalha.id, rodada: novaR, dano_por_rodada: eventos },
        }).then(({ error: rpcErr }) => {
          if (rpcErr) console.error('[batalha] registrar_evento_mesa (rodada) falhou:', rpcErr);
        }));
      }
    }
    persistir({ participantes: next, log: novoLog, rodada: novaR,
                ...(limpaRolagem ? { rolagem_pendente: null } : {}) }, () => {
      setParticipantes(next); setLog(novoLog); setRodada(novaR);
      // Fecha o painel de Ação SEMPRE que a rodada vira — aqui, e não em cada
      // chamador. aplicarAcao/aplicarTeste/aplicarItem só fechavam o painel no
      // callback do persistir do caminho normal; quando a ação virava a rodada
      // (`if (viraRodada) { ...; novaRodada(...); return; }`) o return pulava
      // esse fechamento e o painel ficava montado. Como o menu do token é uma
      // render-prop, o React preservava a instância do AcaoPanel COM o d20 já
      // rolado: matar o último oponente com o último PA deixava o painel preso
      // exibindo "Sem alvos válidos." junto de "Já rolou — continue em Atacar.",
      // com Atacar desabilitado (sem alvo), abas e header travados pela rolagem
      // pendente e o X do menu escondido por menuTravado — softlock só resolvido
      // recarregando a página. Rodada nova = ator novo e PA novo: nenhum painel
      // aberto na rodada anterior continua válido.
      setAcaoOpen(false);
    });
  };

  const passarVez = () => {
    if (!current) return;
    const prox = proximoAtivo(participantes, current.ordem);
    if (prox) {
      const next = participantes.map((p) => ({ ...p, atual: mesmoParticipante(p, prox) }));
      persistir({ participantes: next }, () => setParticipantes(next));
    } else {
      novaRodada();                                        // deu a volta → nova rodada
    }
  };

  /* A VEZ PASSA SOZINHA QUANDO AS AÇÕES ACABAM (08/11/2026, usuário: "Se as
     ações chegarem a 0, passa a vez automaticamente."). Cada handler de ação
     já passava a vez ao gastar o último PA; o que faltava era a rede do lado
     do Mestre que a mesa do Jogador já tinha (autoPassRef): o PA zerado por
     outro caminho — o Mestre editando, um status de "sem ações", a gravação
     do Jogador chegando pelo realtime — deixava a vez parada em quem não
     tinha mais o que fazer.

     Só para as CRIATURAS DO MESTRE (sem dono_pj): a vez de um PJ, ou de um
     animal de PJ, já tem essa rede na tela do Jogador, e as duas juntas
     podiam passar a mesma vez em dobro — na última da ordem, virar a rodada
     duas vezes. Espera 1,2 s para o estado assentar. Nada passa com a
     rolagem pendente, a janela de ação aberta ou gravando. */
  const semAcaoNaVez = !!current && estado === 'ativa'
    // Na Arena (01/12/2026) a rede vale para todos: não há tela de jogador.
    && (batalha.arena || (current.tipo === 'criatura' && current.dono_pj == null))
    && (!temAcaoRestante(current)
    || current.status !== 'ativo' || statusTemEfeito(current, 'sem_acoes'))
    // Atacou e ainda vai se afastar (11/11/2026): o automático anda antes.
    && !querRecuarDepoisDoAtaque(current, participantes);
  useEffect(() => {
    // Esperando a revelação, nada passa: o Mestre revela, e aí a rede age.
    if (!semAcaoNaVez || salvando || rolagemPendente || acaoOpen || aguardandoRevelar) return undefined;
    const t = setTimeout(() => { passarVez(); }, 1200);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [semAcaoNaVez, current && current.inst_id, salvando, rolagemPendente, acaoOpen, aguardandoRevelar]);

  /* MODO AUTOMÁTICO NA MESA (08/11/2026). Na vez de quem está com `auto`
     (o Mestre liga no card do combatente), a mesa joga por ele: um passo de
     cada vez, ~1 s entre eles para a mesa acompanhar. decidirJogadaAutomatica
     escolhe; andar é moverNoTabuleiro; agir abre o AcaoPanel com a escolha
     (prop `auto`), que rola e aplica pelo caminho normal. Cada passo muda a
     mesa (PA, movimento, posição) e o efeito roda de novo, até a vez passar.
     Trava de segurança: no máximo 8 passos por vez — depois, passa.
     A criatura do Mestre sem ações já tem a rede de passar a vez (acima);
     aqui só passa quem não é ela, para as duas não passarem em dobro. */
  const autoTurno = useRef({ chave: null, passos: 0, tecnicas: [] });
  const autoChave = current && current.auto && estado === 'ativa' ? rodada + ':' + current.inst_id : null;
  /* A PAUSA ENTRE NOTIFICAÇÕES (09/11/2026, usuário: "Adicione no modo
     automático, uma pausa entre cada notificação, para o mestre ler e
     narrar"). O card da mensagem (10-shell, mostrarCard) avisa quando entra e
     até quando fica na tela; o passo seguinte só sai depois disso. O aviso
     reagenda o passo, porque o card chega pelo tempo real DEPOIS da gravação
     que já armou o próximo. */
  const [cardsVistos, setCardsVistos] = useState(0);
  useEffect(() => {
    const viu = () => setCardsVistos((n) => n + 1);
    window.addEventListener('menestrel:card-mostrado', viu);
    return () => window.removeEventListener('menestrel:card-mostrado', viu);
  }, []);
  useEffect(() => {
    if (!autoChave || salvando || acaoOpen || rolagemPendente || !catalogos || aguardandoRevelar) return undefined;
    // Uma resistência por rolar segura a mesa (18/11/2026).
    if (proximaResistencia(participantes, resistenciaDoMestre)) return undefined;
    /* Com a aprovação do Mestre (10/11/2026, usuário: "Sim, substitui a
       pausa"), os cards da vez só saem na revelação: entre os passos basta o
       tempo de a mesa assentar. Sem a cortina, a pausa do card continua. */
    const cardAte = Number(window.__menestrelCardAte) || 0;
    const espera = semCortina ? Math.max(2000, cardAte - Date.now() + 300) : 1500;
    if (autoTurno.current.chave !== autoChave) autoTurno.current = { chave: autoChave, passos: 0, tecnicas: [] };
    const t = setTimeout(() => {
      const at = autoTurno.current;
      at.passos += 1;
      if (at.passos > 8) { passarVez(); return; }
      const j = decidirJogadaAutomatica(current, participantes, catalogos, at.tecnicas, log);
      if (j.tipo === 'passar') {
        if (j.motivo === 'sem_acoes' && semAcaoNaVez) return;   // a outra rede passa
        passarVez(); return;
      }
      if (j.tipo === 'mover') {
        const idx = participantes.findIndex((q) => mesmoParticipante(q, current));
        if (!moverNoTabuleiro(current, idx, j.destino)) passarVez();
        return;
      }
      if (j.aba === 'tecnica_teste') at.tecnicas.push(j.tecKey);
      setAtaqueContra({ id: j.alvoId, aba: j.aba, unica: true,
        auto: { armaSlug: j.armaSlug || null, armaNome: j.armaNome || null, magiaKey: j.magiaKey || null, tecKey: j.tecKey || null,
          apoio: j.aba === 'apoio', karmaTudo: !!j.karmaTudo } });
      setAcaoOpen(true);
    /* No mínimo 2 s entre os passos (08/11/2026, usuário: "Dê 1 segundo entre uma ação e
       outra dos combatentes automáticos, para dar tempo de ler a mensagem"). O
       card da mensagem só chega depois da gravação voltar pelo tempo real; com
       1 s entre os passos, ele ficava bem menos que isso na tela. Desde 09/11/2026
       a espera vai até o card da última notificação cumprir o tempo (`espera`). */
    }, espera);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoChave, salvando, acaoOpen, rolagemPendente, !!catalogos, participantes, cardsVistos, aguardandoRevelar]);

  /* O vigia do automático: a janela que ele abriu e que não fechou em 12 s
     (rolou e o painel recusou aplicar) fecha, solta a rolagem e passa a vez —
     a mesa não fica parada esperando um clique que ninguém vai dar. */
  const autoAberto = acaoOpen && !!(ataqueContra && ataqueContra.auto);
  /* SEM JANELA NEM DADO À VISTA (08/11/2026, usuário: "Não precisa mostrar o
     rolamento do dado, etc quando estiver no modo automático"). A janela e o
     dado seguem funcionando — são eles que aplicam as regras —, só ficam
     invisíveis: a marca no <html> liga o CSS que os esconde. O resultado
     aparece no log, como qualquer ataque. */
  useEffect(() => {
    const el = document.documentElement;
    if (autoAberto) el.setAttribute('data-mesa-auto', ''); else el.removeAttribute('data-mesa-auto');
    return () => el.removeAttribute('data-mesa-auto');
  }, [autoAberto]);
  useEffect(() => {
    if (!autoAberto) return undefined;
    const t = setTimeout(() => {
      setAcaoOpen(false); setAtaqueContra(null); setRolagemPendente(false); setRolagemSalva(null);
      persistir({ rolagem_pendente: null });
      passarVez();
    }, 12000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoAberto]);

  // O lado do combatente no automático (08/11/2026) — ver ladoNaBatalha.
  const definirLado = (i, lado) => {
    const next = participantes.map((q, k) => (k === i ? { ...q, lado } : q));
    persistir({ participantes: next }, () => setParticipantes(next));
  };
  // O perfil do automático (18/11/2026) — ver perfilAutoDe.
  const definirPerfilAuto = (i, perfil) => {
    const next = participantes.map((q, k) => (k === i ? { ...q, perfil_auto: perfil } : q));
    persistir({ participantes: next }, () => setParticipantes(next));
  };
  // Liga/desliga o automático de um combatente (só o Mestre, 08/11/2026).
  const alternarAuto = (i) => {
    const next = participantes.map((q, k) => (k === i ? { ...q, auto: !q.auto } : q));
    persistir({ participantes: next }, () => setParticipantes(next));
  };

  // Fase 6 — Abrir o painel inline de encerrar (3 opções: cancelar / restaurar / sequelas).
  const encerrarBatalha = () => {
    setEncerrarOpen(true);
  };

  // Sobe os botões de ação da BATALHA (Nova Rodada/Encerrar, ou Iniciar) pro
  // slot de ações do HEADER da página via onHeaderActionsChange — não mais um
  // footer fixo na base da tela. "Voltar" saiu da fileira: a seta do header
  // (sempre onClose, ver BatalhasHistoriaView) cobre essa ação agora, mesmo
  // durante a condução. Fica aqui, depois de todas as funções que referencia.
  //
  // Ação e Passar NÃO estão aqui (30/08/2026): agem sobre UM participante — o
  // da vez — e por isso moraram no menu do avatar dele, junto de dano, cura e
  // estado. No header ficavam órfãs de dono, longe do lutador que afetavam.
  // Encerrar continua no topo: é da batalha inteira.
  /* O botão do modo de dado (17/11/2026), no trilho da montagem e da condução. */
  const botaoDadosReais = (classe) => (
    <button type="button" className={classe + (dadosReais ? ' is-ativo' : '')} data-acao="dados-reais"
      aria-pressed={dadosReais} disabled={salvando || rolagemPendente}
      onClick={() => { fecharTip(); trocarDadosReais(); }}
      onMouseEnter={(e) => abrirTip(e, dadosReais
        ? (isEn ? 'Real dice: each player enters the number rolled at the table. Click to switch to virtual dice.'
                : 'Dado real: cada um informa o número que rolou na mesa. Clique para voltar ao dado virtual.')
        : (isEn ? 'Virtual dice: the system rolls. Click to play with real dice.'
                : 'Dado virtual: o sistema rola. Clique para jogar com dado real.'))}
      onMouseLeave={fecharTip}>
      <i className="ti ti-icosahedron" aria-hidden="true" />
      <span className="mc-acao-rotulo">{dadosReais ? (isEn ? 'Real dice' : 'Dado real') : (isEn ? 'Virtual dice' : 'Dado virtual')}</span>
    </button>
  );
  useEffect(() => {
    if (!onHeaderActionsChange) return;
    if (estado === 'setup') {
      onHeaderActionsChange(
        <>
          {/* ILUMINAÇÃO NA MONTAGEM, ao lado de Iniciar (pedido do usuário,
              12/09/2026): um botão por estado, e marcar um desmarca os
              outros — é um grupo de rádio. Na montagem não há pressa, então
              os quatro ficam à vista em vez do botão que cicla da batalha
              ativa. O tooltip nomeia o estado e a penalidade. */}
          <div className="batalha-visib-grupo" role="radiogroup"
            aria-label={tb.visibilidade || 'Iluminação'}>
            {VISIBILIDADE_ORDEM.map((v) => {
              const marcado = visibilidade === v;
              return (
                <button key={v} type="button" role="radio" aria-checked={marcado}
                  data-visib={v}
                  className={'btn-icon btn-ghost btn-sm visib-' + v + (marcado ? ' is-marcado' : '')}
                  disabled={salvando}
                  onClick={() => {
                    if (marcado) return;
                    setVisibilidade(v);
                    persistir({ visibilidade: v });
                  }}
                  onMouseEnter={(e) => abrirTip(e, textoVisibilidade(v, tb))}
                  onMouseLeave={fecharTip}>
                  <i className={'ti ' + VISIBILIDADE_ICONE[v]} aria-hidden="true" />
                </button>
              );
            })}
          </div>
          {botaoDadosReais('btn-ghost btn-sm batalha-dados-modo')}
          {/* Só a palavra, sem ícone (pedido do usuário, 12/09/2026). */}
          <button type="button" className="btn-primary btn-sm"
            disabled={iniciando || participantes.length === 0}
            onClick={iniciar}>
            {iniciando ? (tb.iniciando) : (tb.iniciar)}
          </button>
        </>
      );
      return;
    }
    if (estado === 'encerrada') {
      // Nada sobra na fileira (só tinha Voltar, que a seta do header já cobre).
      onHeaderActionsChange(null);
      return;
    }
    /* A ARENA (01/12/2026) não tem as ferramentas do Mestre — luz, reforços,
       dado real, restaurar: o jogador só luta e sai. */
    if (batalha.arena) {
      onHeaderActionsChange(
        <button type="button" className="mc-acao" data-acao="sair-arena"
          disabled={salvando || rolagemPendente}
          onClick={() => { fecharTip(); encerrarBatalha(); }}>
          <i className="ti ti-door-exit" aria-hidden="true" />
          <span className="mc-acao-rotulo">{isEn ? 'Leave the arena' : 'Sair da arena'}</span>
        </button>
      );
      return;
    }
    /* Com nome desde 23/10/2026 (trilho da condução): o estado da luz no
       próprio botão; o tooltip continua com o nome completo e a penalidade. */
    const NOME_VISIB = isEn
      ? { clara: 'Lit', parcial: 'Partial darkness', total: 'Total darkness', magica: 'Magical darkness' }
      : { clara: 'Claro', parcial: 'Escuridão parcial', total: 'Escuridão total', magica: 'Escuridão mágica' };
    onHeaderActionsChange(
      <>
        {/* VISIBILIDADE DO TABULEIRO. Um botão que cicla claro → parcial →
            total → mágica → claro. Ciclar em vez de abrir menu porque são
            quatro estados numa escada, e o ícone diz em qual você está: o
            Mestre acende a escuridão no meio da cena sem tirar a mão do
            teclado. O tooltip nomeia o estado e a penalidade. */}
        <button type="button"
          className={'mc-acao visib-' + visibilidade}
          disabled={salvando || rolagemPendente}
          onClick={() => { const p = proximaVisibilidade(visibilidade); setVisibilidade(p); persistir({ visibilidade: p }); }}
          onMouseEnter={(e) => abrirTip(e, textoVisibilidade(visibilidade, tb))}
          onMouseLeave={fecharTip}>
          <i className={'ti ' + VISIBILIDADE_ICONE[visibilidade]} aria-hidden="true" />
          <span className="mc-acao-rotulo">{NOME_VISIB[visibilidade] || visibilidade}</span>
        </button>
        {/* REFORÇOS (29/09/2026): quem chega entra na próxima rodada. */}
        <button type="button" className="mc-acao" data-acao="reforcos"
          disabled={salvando || rolagemPendente}
          onClick={() => { fecharTip(); setReforcoOpen(true); }}
          aria-label={tb.adicionarCombatentes}
          onMouseEnter={(e) => abrirTip(e, tb.adicionarCombatentes)} onMouseLeave={fecharTip}>
          <i className="ti ti-circle-plus" aria-hidden="true" />
          <span className="mc-acao-rotulo" aria-hidden="true">{isEn ? 'Reinforcements' : 'Reforços'}</span>
        </button>
        {/* Sem "Nova rodada" (11/11/2026, usuário: "Remova o botão 'nova
            rodada'"): a rodada vira sozinha quando o último da ordem termina. */}
        {/* Restaurar (só no treino, 11/11/2026), o modo do dado e Encerrar moram
            na lista de Configurações desde 30/11/2026 — ver MenuConfigBatalha. */}
        {/* ENCERRAR vira círculo com ícone (13/09/2026): "Remova o botão de
            encerrar no topo." Ele é o ÚNICO caminho para encerrar a batalha
            (leva o estado para a ficha e arquiva o log), então sai o botão
            vermelho com texto e fica o ícone, igual aos vizinhos — decisão do
            usuário. O clique abre o mesmo painel de confirmação. */}
        {/* Retirar os mortos de uma vez (29/11/2026) — ver removerCombatentes. */}
        {mortosNoCampo.length > 0 && (
          <button type="button" className="mc-acao batalha-retirar-mortos"
            disabled={salvando || rolagemPendente}
            onClick={() => { fecharTip(); removerCombatentes(mortosNoCampo.map((p) => p.inst_id)); }}
            onMouseEnter={(e) => abrirTip(e, isEn ? `Remove the dead from the field (${mortosNoCampo.length})` : `Retirar os mortos do campo (${mortosNoCampo.length})`)}
            onMouseLeave={fecharTip}>
            <i className="ti ti-trash" aria-hidden="true" />
            <span className="mc-acao-rotulo">{isEn ? 'Remove dead' : 'Retirar mortos'}</span>
          </button>
        )}
        <MenuConfigBatalha isEn={isEn} disabled={salvando || rolagemPendente} itens={[
          { chave: 'dados-reais', onClick: () => { fecharTip(); trocarDadosReais(); },
            rotulo: dadosReais ? (isEn ? 'Switch to virtual dice' : 'Usar dado virtual') : (isEn ? 'Switch to real dice' : 'Usar dado real') },
          batalha.treinamento && { chave: 'restaurar', rotulo: isEn ? 'Restore everyone' : 'Restaurar todos',
            onClick: () => {
              fecharTip();
              const next = restaurarPoolsDoTreino(participantes);
              persistir({ participantes: next }, () => setParticipantes(next));
            } },
          { chave: 'encerrar', rotulo: isEn ? 'End battle' : 'Encerrar batalha', onClick: () => { fecharTip(); encerrarBatalha(); } },
        ]} />
        {/* REVELAR A VEZ (10/11/2026): a vez terminou e a mesa ainda não viu o
            resultado. O Mestre narra e revela; só então o próximo age. O
            último do trilho (11/11/2026, usuário: "o botão 'revelar' será o
            último do trilho"). */}
        {aguardandoRevelar && window.BotaoRevelarVez && (
          <window.BotaoRevelarVez cortina={cortina} proximo={lutadorDaVez && lutadorDaVez.nome} isEn={isEn}
            disabled={salvando} onRevelar={revelarVez} />
        )}
      </>
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado, acaoOpen, salvando, current, catalogos, participantes, iniciando, isEn, rolagemPendente, rodada, visibilidade, ambiente, aguardandoRevelar, cortina, dadosReais]);

  // Encerra a batalha: leva o estado final pra ficha de cada PJ, limpa o
  // personagens_pools da história e arquiva o log pela RPC.
  //
  // NÃO EXISTE MODO (decisão do usuário, 01/09/2026): "em combate nunca vamos
  // sair restaurando — o que ficar em combate vai prevalecer SEMPRE". Antes
  // havia dois caminhos, "Encerrar com sequelas" e "Restaurar e encerrar";
  // o segundo devolvia os PJs às pools cheias e era até o botão primário do
  // painel. Ficou um só: o combate é a verdade, e a ficha recebe o que saiu
  // dele.
  //
  // Vale pras DUAS famílias de valor, que moram em lugares diferentes:
  //   • eh/ef/ar/karma → estado_atual.vitalidade
  //   • as 8 condicoes (Saúde/Sono/Hidratação/...) → estado_atual.condicoes
  //   • o status temporário → estado_atual.status (17/09/2026), com
  //     vencimento no calendário da mesa — por isso a data é buscada aqui, e
  //     não reaproveitada da largada: a mesa pode ter avançado dias durante o
  //     combate, e o vencimento tem que sair da data de AGORA.
  // Nenhuma das duas passa por historias.personagens_pools, que é legado e
  // por isso é LIMPO no passo 1 — mantê-lo preenchido faria montarSnapshots
  // preferi-lo a estado_atual e ignorar edição feita na ficha.
  //
  // O que é gravado por participante sai de estadoAoEncerrar (puro), que
  // também barra PJ ausente e snapshot legado sem condições.
  const finalizarEncerramento = async () => {
    setSalvando(true); setError(null);

    // Desmonta todos antes: a EH emprestada volta ao animal (desmontarTodos).
    const participantesFinais = desmontarTodos(participantes);
    const pjsDaBatalha = participantesFinais.filter((p) => p.tipo === 'pj');
    /* AS ESTATÍSTICAS (29/11/2026): do log, AGORA — o RPC abaixo apaga a linha
       da batalha. Ver 12-batalha/estatisticas-batalha.jsx. */
    const _est = typeof window.estatisticasDaBatalha === 'function'
      ? window.estatisticasDaBatalha(log, participantesFinais, { rodadas: rodada }) : null;
    if (_est) _est.gerado_em = Date.now();
    // TREINO (07/11/2026): nenhum dos passos 0 a 3 roda — a ficha, o
    // inventário e as pools ficam como estavam antes da luta. Só o RPC, que
    // apaga a linha sem arquivar nem mandar carne para a loja.
    const treino = !!batalha.treinamento;

    // Data do jogo AGORA — o vencimento do status persistido sai dela.
    const { data: histAtual } = !treino && historia && historia.id
      ? await supabaseClient.from('historias').select('data_jogo_atual').eq('id', historia.id).maybeSingle()
      : { data: null };
    const dataJogoAgora = (histAtual && histAtual.data_jogo_atual) || null;
    /* O TEMPO DA LUTA (14/11/2026): 30 s × combatentes por rodada. Se o Mestre
       deixou "Avançar" marcado, o fim da luta é o relógio de agora + a duração,
       e é dele que o status que sobrou conta o prazo novo. */
    const minutosDaLuta = minutosDaBatalha(participantesFinais);
    const avanca = !treino && avancarRelogio && minutosDaLuta > 0
      && typeof window.relogioDepoisDe === 'function';
    const dataJogoFim = (avanca && window.relogioDepoisDe(dataJogoAgora, minutosDaLuta)) || dataJogoAgora;
    const segRodadaFim = segundosDaRodada(participantesFinais);

    // 0) Condições + Vitalidade. Persiste TANTO condicoes (Saúde/Sono/etc.)
    // QUANTO vitalidade (EF/EH/AR/Karma) em estado_atual, que é o que a ficha
    // lê. Reads+writes em paralelo: cada PJ é linha independente.
    if (!treino && pjsDaBatalha.length > 0) {
      const resultados = await Promise.all(pjsDaBatalha.map(async (p) => {
        const { data: pjRow, error: pjErr } = await supabaseClient
          .from('personagens').select('estado_atual').eq('id', p.ref_id).maybeSingle();
        if (pjErr) return { ok: false, error: pjErr };
        const estadoAtual = (pjRow && pjRow.estado_atual) || {};

        // Volta do combate pra ficha — ver estadoAoEncerrar. null = este
        // participante não deve escrever nada (PJ ausente/não carregado).
        const novoEstado = estadoAoEncerrar(estadoAtual, p, dataJogoFim, segRodadaFim);
        if (!novoEstado) return { ok: true };
        const { error: condErr } = await supabaseClient
          .from('personagens').update({ estado_atual: novoEstado }).eq('id', p.ref_id);
        if (condErr) return { ok: false, error: condErr };
        return { ok: true };
      }));
      const falha = resultados.find((r) => !r.ok);
      if (falha) { setSalvando(false); setError(falha.error.message); return; }
    }

    // 0b) ANIMAIS MORTOS saem do inventário do dono (14/09/2026 — decisão do
    // usuário). Desmonta junto se era a montaria. Ver inventarioSemAnimaisMortos.
    const mortosPorDono = {};
    participantesFinais.forEach((p) => {
      if (!p || p.dono_pj == null || p.status !== 'morto' || !p.item_instance_id) return;
      (mortosPorDono[p.dono_pj] = mortosPorDono[p.dono_pj] || []).push(p.item_instance_id);
    });
    const donos = Object.keys(mortosPorDono);
    if (!treino && donos.length > 0) {
      const resultadosAni = await Promise.all(donos.map(async (donoId) => {
        const r = await alterarInventario(donoId, (inv) => inventarioSemAnimaisMortos(inv, mortosPorDono[donoId], batalha.id));
        return r.ok ? { ok: true } : { ok: false, error: r.error };
      }));
      const falhaAni = resultadosAni.find((r) => !r.ok);
      if (falhaAni) { setSalvando(false); setError(falhaAni.error.message); return; }
    }

    // 0c) O DESGASTE DA ARMADURA VOLTA PARA O ITEM (30/10/2026, usuário:
    // continua valendo "até consertar"). Pelo compare-and-swap do inventário;
    // inventarioComDesgaste devolve o mesmo objeto quando nada mudou.
    const comDesgaste = pjsDaBatalha.filter((p) => Array.isArray(p.armadura_pecas) && p.armadura_pecas.length);
    if (!treino && comDesgaste.length > 0) {
      const resultadosArm = await Promise.all(comDesgaste.map(async (p) => {
        const r = await alterarInventario(p.ref_id, (inv) => inventarioComDesgaste(inv, p.armadura_pecas));
        return r.ok ? { ok: true } : { ok: false, error: r.error };
      }));
      const falhaArm = resultadosArm.find((r) => !r.ok);
      if (falhaArm) { setSalvando(false); setError(falhaArm.error.message); return; }
    }

    // 1) Lê personagens_pools atual da história (fresh).
    if (!treino && historia && historia.id) {
      const { data: histRow, error: histErr } = await supabaseClient
        .from('historias').select('personagens_pools').eq('id', historia.id).maybeSingle();
      if (histErr) { setSalvando(false); setError(histErr.message); return; }
      const poolsAtual = (histRow && histRow.personagens_pools) || {};
      const novoPools  = { ...poolsAtual };

      // 2) Para cada PJ da batalha, LIMPA o pool da história.
      // estado_atual.vitalidade (gravado no step 0) é a fonte canônica
      // de EF/EH/AR/Karma. Manter o pool preenchido fazia montarSnapshots
      // ignorar edições manuais na ficha (pool tem prioridade sobre
      // estado_atual no fallback de montarSnapshots). Ao limpar, a próxima
      // batalha lê direto de estado_atual — que reflete a ficha editada.
      pjsDaBatalha.forEach((p) => {
        delete novoPools[p.ref_id];
      });

      // 3) Grava no banco.
      const { error: upErr } = await supabaseClient
        .from('historias').update({ personagens_pools: novoPools }).eq('id', historia.id);
      if (upErr) { setSalvando(false); setError(upErr.message); return; }
    }

    // 4) Arquiva o log da batalha + deleta a linha (RPC 010).
    const { data, error: err } = await supabaseClient
      .rpc('encerrar_batalha', { p_batalha_id: batalha.id });
    setSalvando(false);
    if (err) { setError(err.message); return; }
    if (data && data.ok === false) {
      const motivo = data.motivo || 'erro_desconhecido';
      setError(interpolate(tb.falhaMotivo, { motivo }));
      return;
    }
    // 4b) As estatísticas vão para a mesa (com o botão de reabrir) e abrem aqui.
    // O treino não deixa rastro na mesa (o RPC apaga os eventos dele): só a janela.
    if (_est && !treino && historia && historia.id) {
      const texto = (typeof window.textoResumoDaBatalha === 'function' ? window.textoResumoDaBatalha(_est, isEn) : '')
        || (isEn ? 'The battle is over.' : 'A batalha terminou.');
      supabaseClient.rpc('registrar_evento_mesa', {
        p_historia_id: historia.id, p_tipo: 'sistema', p_texto: texto,
        p_meta: { icone: 'ti-chart-bar', estatisticas: _est, destaque: true },
      }).then(({ error: rpcErr }) => { if (rpcErr) console.error('[batalha] registrar estatísticas falhou:', rpcErr); });
    }
    if (_est && typeof window.abrirEstatisticasBatalha === 'function') window.abrirEstatisticasBatalha(_est);
    /* 5) O relógio anda a duração da luta — DEPOIS das fichas: a cobrança de
       fome e sede relê o PJ inteiro e grava o estado_atual, e não pode correr
       com o passo 0. Falhar aqui não desfaz a batalha encerrada. */
    if (avanca && historia && historia.id && typeof window.avancarRelogioDaMesa === 'function') {
      const r = await window.avancarRelogioDaMesa(historia.id, minutosDaLuta, isEn);
      if (!r || !r.ok) console.error('[batalha] avançar o relógio falhou:', r);
    }
    onAtualizado && onAtualizado();
    onVoltar && onVoltar();
  };


  // ── SETUP ──
  if (estado === 'setup') {
    return (
      <div className="batalha-conduzir">
        {/* O texto de introdução ("Tudo pronto para o início da batalha…") e o
            botão de iluminação saíram daqui em 12/09/2026, a pedido do usuário:
            a iluminação mora agora no header, ao lado de Iniciar, como quatro
            botões de rádio. A escuridão continua sendo escolhida ANTES de
            começar — emboscada noturna, cripta, caverna. */}
        {/* BÔNUS DE INICIATIVA, um por combatente (12/09/2026). É aqui que o
            Mestre decide quem começa em vantagem — emboscada, prontidão, quem
            viu o outro antes. Some na velocidade, então também alonga o passo
            e pode dar a ação extra acima de 30. */}
        {/* BANDOS e INICIATIVA POR TIPO (13/09/2026): minion não tem linha —
            ele é posicionado junto com o líder (bandoSegueLider) e age com o
            número do tipo. O seletor de iniciativa aparece só na PRIMEIRA
            criatura de cada tipo e vale para todas (definirIniciativa). */}
        {/* DUAS COLUNAS, SÓ O DADO (11/11/2026, usuário: "Na página 'Rolar
            iniciativa' da batalha, teremos uma coluna para jogadores e uma
            coluna para criaturas, e não teremos mais os botões de 1 a 10,
            apenas o dado"). Os personagens (e os animais deles) à esquerda,
            as criaturas à direita. Cada linha: posicionar, o nome, o número
            que saiu (ou um traço) e o d10. O personagem rola na tela dele
            (BatalhaPreparoJogador); o dado do Mestre na linha dele serve para
            quem não está na mesa. Criatura: um número por tipo, como antes. */}
        {(() => {
          const linha = (p, i) => {
            if (papelNoBando(p) === 'minion') return null;
            const doTipo = (q) => q.tipo === 'criatura' && q.dono_pj == null && String(q.ref_id) === String(p.ref_id);
            const primeiraDoTipo = p.tipo !== 'criatura' || p.dono_pj != null
              || participantes.findIndex(doTipo) === i;
            const qtdTipo = (p.tipo === 'criatura' && p.dono_pj == null)
              ? participantes.filter(doTipo).length : 1;
            const minionsDoLider = papelNoBando(p) === 'lider'
              ? participantes.filter((q) => papelNoBando(q) === 'minion' && q.bando.lider === p.inst_id).length : 0;
            const armado = posicionando === i;
            const colocado = !!(p.pos && Number.isFinite(p.pos.x) && Number.isFinite(p.pos.y));
            const dica = armado
              ? (isEn ? 'Click on the board to place' : 'Clique no tabuleiro para posicionar')
              : (isEn ? 'Choose position' : 'Escolher posição');
            const valor = Number(p.bonus_iniciativa) || 0;
            const ehPj = p.tipo === 'pj';
            return (
              <li key={i} className="batalha-part-row">
                <span className="batalha-part-nome-wrap">
                  <button type="button"
                    className={'batalha-part-posicionar' + (armado ? ' is-armado' : '') + (colocado ? ' is-colocado' : '')}
                    aria-pressed={armado}
                    aria-label={dica + ' — ' + p.nome}
                    data-posicionar={i}
                    disabled={salvando}
                    onClick={() => { fecharTip(); setPosicionando((cur) => (cur === i ? null : i)); }}
                    onMouseEnter={(e) => abrirTip(e, dica)}
                    onMouseLeave={fecharTip}>
                    <i className={'ti ' + (armado ? 'ti-crosshair' : 'ti-map-pin')} aria-hidden="true" />
                  </button>
                  <span className="batalha-part-nome">
                    {p.nome}
                    {minionsDoLider > 0 && <span className="batalha-part-bando"> +{minionsDoLider} minions</span>}
                    {qtdTipo > 1 && primeiraDoTipo && <span className="batalha-part-ini-tipo"> · {isEn ? `all ${qtdTipo}` : `todas as ${qtdTipo}`}</span>}
                  </span>
                </span>
                {primeiraDoTipo && (
                  <span className="batalha-part-ini">
                    <span className={'batalha-ini-valor' + (valor ? '' : ' is-vazio')}
                      aria-label={(tb.bonusIniciativa || '+ iniciativa') + ' — ' + p.nome + ': ' + (valor || '—')}>
                      {valor || '—'}
                    </span>
                    <button type="button" className="batalha-ini-dado" disabled={salvando}
                      aria-label={(isEn ? 'Roll d10 for ' : 'Rolar d10 para ') + p.nome}
                      onMouseEnter={(e) => abrirTip(e, ehPj
                        ? (isEn ? 'Roll for the player (when they are away)' : 'Rolar pelo jogador (quando ele não está)')
                        : (isEn ? 'Roll d10' : 'Rolar d10'))}
                      onMouseLeave={fecharTip}
                      onClick={() => {
                        fecharTip();
                        // Dado real (17/11/2026): o Mestre informa o d10 que rolou.
                        if (dadosReais) { setIniReal({ inst: p.inst_id, nome: p.nome, ehPj }); return; }
                        marcarIniciativa(i, ehPj, rolarD10());
                      }}>
                      <i className="ti ti-icosahedron" aria-hidden="true" />
                    </button>
                  </span>
                )}
              </li>
            );
          };
          const doLadoJogador = (p) => p.tipo === 'pj' || p.dono_pj != null;
          const jogadores = participantes.map((p, i) => (doLadoJogador(p) ? linha(p, i) : null)).filter(Boolean);
          const criaturas = participantes.map((p, i) => (!doLadoJogador(p) ? linha(p, i) : null)).filter(Boolean);
          return (
            <div className="batalha-ini-colunas">
              <section className="batalha-ini-coluna" aria-label={isEn ? 'Players' : 'Jogadores'}>
                <div className="batalha-ini-coluna-cab">
                  <h3 className="mn-rotulo">{isEn ? 'Players' : 'Jogadores'}</h3>
                </div>
                {jogadores.length
                  ? <ul className="batalha-part-list">{jogadores}</ul>
                  : <p className="batalha-ini-vazio">{isEn ? 'No characters in this battle.' : 'Nenhum personagem nesta batalha.'}</p>}
              </section>
              <section className="batalha-ini-coluna" aria-label={isEn ? 'Creatures' : 'Criaturas'}>
                <div className="batalha-ini-coluna-cab">
                  <h3 className="mn-rotulo">{isEn ? 'Creatures' : 'Criaturas'}</h3>
                  {/* Sem "Rolar todas" (11/11/2026, usuário: "remova o botão
                      'Rolar todas' na coluna de criaturas"): cada tipo rola no
                      próprio dado. rolarIniciativaDosInimigos fica no motor. */}
                </div>
                {criaturas.length
                  ? <ul className="batalha-part-list">{criaturas}</ul>
                  : <p className="batalha-ini-vazio">{isEn ? 'No creatures in this battle.' : 'Nenhuma criatura nesta batalha.'}</p>}
              </section>
            </div>
          );
        })()}
        {/* Tabuleiro em modo POSICIONAMENTO: sem PA nem movimento, só
            colocar cada token onde vai começar. As posições vão pro
            participante cru e o iniciar() as herda no snapshot. */}
        <TabuleiroBatalha
          entradas={participantes.map((p, i) => ({ p, i }))}
          meta={metaTokens}
          movendoControlado={posicionando}
          onMovendoChange={setPosicionando}
          semBancada
          visibilidade={visibilidade}
        ambiente={ambiente}
          podeSelecionar={() => !salvando}
          alcanceDe={() => null}
          onMover={posicionarNoSetup}
          salvando={salvando}
          isEn={isEn}
          tb={tb}
          abrirTip={abrirTip}
          fecharTip={fecharTip}
        />
        {error && <div className="err-msg" style={{ marginTop: 10 }}>{error}</div>}
        {iniReal && (
          <ModalDadoReal faces={10} lang={lang}
            titulo={(isEn ? 'Initiative · ' : 'Iniciativa · ') + iniReal.nome}
            onClose={() => setIniReal(null)}
            onInformar={(v) => {
              const idx = participantes.findIndex((q) => q.inst_id === iniReal.inst);
              if (idx >= 0) marcarIniciativa(idx, iniReal.ehPj, v);
              setIniReal(null);
            }} />
        )}
        {/* Botão "Iniciar batalha" é renderizado no slot de ações do HEADER
            da página (via onHeaderActionsChange, junto do mesmo padrão usado
            nos estados ativa/encerrada) — não duplicar aqui no corpo. Voltar
            não tem mais botão próprio: a seta do header cobre. */}
      </div>
    );
  }

  // ── ATIVA / ENCERRADA ──
  return (
    <DadoSemAnimacaoCtx.Provider value={true}>
    <DadosReaisCtx.Provider value={dadosReais}>
    <div className="batalha-conduzir">
      {/* Barra de Rodada/Vez/Encerrada removida: o card do lutador atual já
          fica evidenciado visualmente (borda dourada) quando é a vez dele. */}

      {/* Encerrar pede confirmação num MODAL (14/09/2026) — antes era um aviso
          dentro do tabuleiro. Portal no .menestrel-ui: o conteúdo da batalha
          pode estar sob overflow/transform e o fixed do fundo não cobriria. */}
      {estado === 'ativa' && encerrarOpen && (() => {
        const vivos = participantes.filter((p) => p.tipo === 'pj' && p.status !== 'morto');
        const mortos = participantes.filter((p) => p.tipo === 'pj' && p.status === 'morto');
        const feridos = vivos.filter((p) =>
          (p.ef || 0) < (p.ef_max || 0) ||
          (p.eh || 0) < (p.eh_max || 0) ||
          (p.ar || 0) < (p.ar_max || 0) ||
          (p.karma || 0) < (p.karma_max || 0)
        );
        const fecharModal = () => { if (!salvando) setEncerrarOpen(false); };
        return ReactDOM.createPortal((
          <div className="modal-backdrop batalha-encerrar-modal"
            onClick={(e) => { if (e.target === e.currentTarget) fecharModal(); }}>
          <div className="ms-modal ms-sm" role="dialog" aria-modal="true"
            aria-label={batalha.arena ? (isEn ? 'Leave the arena' : 'Sair da arena') : (tb.encerrarBatalha || (isEn ? 'End battle' : 'Encerrar batalha'))}>
            <div className="ms-header">
              <h3 className="ms-title">{batalha.arena ? (isEn ? 'Leave the arena' : 'Sair da arena') : (tb.encerrarBatalha || (isEn ? 'End battle' : 'Encerrar batalha'))}</h3>
              <button className="ms-close" onClick={fecharModal} disabled={salvando}
                aria-label={isEn ? 'Close' : 'Fechar'}>×</button>
            </div>
            <div className="ms-body batalha-encerrar-corpo">
            <div className="batalha-encerrar-aviso">
              {batalha.arena
                ? (isEn ? 'When you leave, no damage, effect or item will be applied to your character.'
                  : 'Ao sair, nenhum dano, efeito ou item será aplicado ao seu personagem.')
                : batalha.treinamento
                ? (isEn ? 'Training: ending removes this battle and nothing goes to the sheets. Every character stays as before the fight.'
                  : 'Treino: encerrar remove esta batalha e nada vai para as fichas. Cada personagem fica como estava antes da luta.')
                : tb.encerrarArquivaOLog}
            </div>
            {!batalha.treinamento && <div className="batalha-encerrar-resumo">
              {feridos.length > 0 && (
                <span>
                  {feridos.length}{' '}{tb.feridoS}
                </span>
              )}
              {mortos.length > 0 && (
                <span className="mortos">
                  {' · '}{mortos.length}{' '}{tb.mortoS}{' '}
                  ({tb.persistemComEf0})
                </span>
              )}
              {feridos.length === 0 && mortos.length === 0 && (
                <span>{tb.todosOsPjsNo}</span>
              )}
            </div>}
            {/* O RELÓGIO ANDA COM A LUTA (14/11/2026): 30 s × combatentes por
                rodada. O Mestre confirma — ligado por padrão, desliga num clique. */}
            {!batalha.treinamento && (() => {
              const min = minutosDaBatalha(participantes);
              if (min <= 0) return null;
              const dur = min >= 60 ? `${Math.floor(min / 60)}h${min % 60 ? String(min % 60).padStart(2, '0') : ''}` : `${min} min`;
              return (
                <button type="button" className="btn-ghost btn-sm batalha-encerrar-relogio"
                  data-on={avancarRelogio ? 'true' : 'false'} aria-pressed={avancarRelogio}
                  disabled={salvando} onClick={() => setAvancarRelogio((v) => !v)}>
                  <i className={'ti ' + (avancarRelogio ? 'ti-clock' : 'ti-clock-off')} aria-hidden="true" />
                  {isEn ? `Advance the clock ${dur}` : `Avançar o relógio ${dur}`}
                </button>
              );
            })()}
            </div>
            {/* Um caminho só: encerrar leva o estado do combate pra ficha.
                O "Restaurar e encerrar" saiu em 01/09/2026 — ver o comentário
                de finalizarEncerramento. */}
            <div className="ms-footer">
              <div className="ms-footer-left">
                <button className="btn-ghost" onClick={fecharModal} disabled={salvando}>
                  {tb.cancelar}
                </button>
              </div>
              <div className="ms-footer-right">
                <button className="btn-primary" onClick={() => { fecharTip(); finalizarEncerramento(); }} disabled={salvando}
                  onMouseEnter={(e) => !batalha.treinamento && abrirTip(e, tb.pjsFeridosMantemAs)}
                  onMouseLeave={fecharTip}>
                  {batalha.arena ? (isEn ? 'Leave' : 'Sair') : tb.encerrar}
                </button>
              </div>
            </div>
          </div>
          </div>
        ), document.querySelector('.menestrel-ui') || document.body);
      })()}

      {/* Tabuleiro em modo COMBATE: só quem está na vez se move, o halo
          mostra as células que ainda restam, e cada movimento cobra 1 PA.
          Encerrada continua exibindo o grid, mas sem permitir mover.

          Os cards do roster saíram (30/08/2026): tudo o que ficava neles —
          status, chips, stats, dano/cura/estado e as pools — mora agora no
          menu que abre ao clicar no avatar do token. O painel de Ação (arma,
          habilidade, técnica, resistência, item) também mora nele desde
          30/08/2026 — clicar em "Ação" TROCA o conteúdo do menu pelo painel,
          em vez de abrir uma segunda área no corpo da página. Por isso
          `menuDe` continua ativo com `acaoOpen`; só motor e encerramento,
          que são telas de batalha inteira, ainda o escondem.

          `podeSelecionar` exige `p.atual`: tem que ser a MESMA condição de
          moverNoTabuleiro (que recusa com `!p.atual`) e de alcanceDe (só o da
          vez ganha halo). Quando era só `estado === 'ativa'`, o menu oferecia
          "Mover" para todo participante, fechava, não desenhava halo nenhum e
          o clique na grade era recusado com a mensagem fora da tela — parecia
          que o tabuleiro simplesmente não movia ninguém. */}
      {(() => {
        const chave = (q) => (q ? (q.inst_id || (q.tipo + ':' + q.ref_id)) : null);
        const idxEscolhido = (() => {
          const k = escolhidoChave != null ? participantes.findIndex((q) => chave(q) === escolhidoChave) : -1;
          if (k >= 0) return k;
          const a = participantes.findIndex((q) => q.atual);
          return a >= 0 ? a : (participantes.length ? 0 : null);
        })();
        return (
        <div className="batalha-mesa">
          <IniciativaLista participantes={participantes} meta={metaTokens} isEn={isEn} semLista
            rodada={rodada} escolhido={idxEscolhido}
            /* REFORÇOS A CAMINHO (29/09/2026) — só nesta tela, a do Mestre: a do
          Jogador nem recebe quem está chegando. Minion não tem linha (segue o
          líder, que mostra "+N do bando"), nem a montaria já em uso. */
            onEscolher={(i) => setEscolhidoChave(chave(participantes[i]))}
            /* OS REFORÇOS DENTRO DA COLUNA DA INICIATIVA (08/11/2026, usuário: "Na
               batalha, ao selecionar novos reforço, tem cards abaixo de outros.
               'Chegada na rodada 2, etc'"). A seção vinha DEPOIS da mesa, no fluxo
               da página — e a mesa em tela cheia (absoluta, a janela inteira) a
               cobria. Agora mora na coluna da esquerda, embaixo da ordem. */
            abaixo={estado === 'ativa' && participantes.some(ehReforco) && (() => {
        const linhas = participantes.map((p, i) => ({ p, i }))
          .filter(({ p }) => ehReforco(p) && papelNoBando(p) !== 'minion' && !ehMontariaEmUso(p, participantes));
        const marcando = marcandoChegada != null ? participantes[marcandoChegada] : null;
        return (
          <section className="batalha-chegada mn-rolagem" aria-label={tb.chegamNaRodada.replace('{n}', rodada + 1)}>
            <h4 className="batalha-chegada-titulo">{tb.chegamNaRodada.replace('{n}', rodada + 1)}</h4>
            <ul className="batalha-chegada-lista">
              {linhas.map(({ p, i }) => {
                const doBando = p.bando && p.bando.papel === 'lider'
                  ? participantes.filter((q) => ehReforco(q) && q.bando && q.bando.lider === p.inst_id && q.inst_id !== p.inst_id).length : 0;
                const temPonto = posValida(p.pos_entrada);
                const ativo = marcandoChegada === i;
                return (
                  <li key={p.inst_id || p.tipo + ':' + p.ref_id} className={'batalha-chegada-item' + (ativo ? ' is-marcando' : '')}>
                    <span className="batalha-chegada-nome">{p.nome}</span>
                    <span className={'batalha-chegada-meta' + (temPonto ? '' : ' is-sem-ponto')}>
                      {[doBando > 0 ? tb.doBando.replace('{n}', doBando) : null,
                        temPonto ? tb.pontoMarcado : tb.semPontoChegada].filter(Boolean).join(' · ')}
                    </span>
                    <button type="button" className={'btn-icon btn-ghost btn-sm' + (ativo ? ' is-ativo' : '')}
                      aria-pressed={ativo} aria-label={tb.marcarPontoDeChegada + ': ' + p.nome}
                      disabled={salvando}
                      onClick={() => { fecharTip(); setMarcandoChegada(ativo ? null : i); }}
                      onMouseEnter={(e) => abrirTip(e, tb.marcarPontoDeChegada)} onMouseLeave={fecharTip}>
                      <i className="ti ti-map-pin" aria-hidden="true" />
                    </button>
                    <button type="button" className="btn-icon btn-ghost btn-sm"
                      aria-label={tb.removerReforco + ': ' + p.nome} disabled={salvando}
                      onClick={() => { fecharTip(); removerReforco(i); }}
                      onMouseEnter={(e) => abrirTip(e, tb.removerReforco)} onMouseLeave={fecharTip}>
                      <i className="ti ti-circle-x" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
            {marcando && ehReforco(marcando) && (
              <p className="batalha-chegada-dica" role="status">
                {tb.cliqueOndeSurge.replace('{n}', marcando.nome)}
              </p>
            )}
          </section>
        );
      })()} />
          <div className="batalha-mesa-centro">
      <TabuleiroBatalha rodada={rodada || 1} obstaculos={obstaculos} treino={!!batalha.treinamento && !batalha.arena /* 01/12/2026: "Remova o card 'Modo treino'" na Arena */}
        entradas={participantes.map((p, i) => ({ p, i }))}
        meta={metaTokens}
        visibilidade={visibilidade}
        ambiente={ambiente}
        semBancada
        painelEl={painelEl}
        selecionado={idxEscolhido}
        /* SAQUE NO CLIQUE (30/11/2026, usuário: "assim que um combatente morrer,
           será possível clicar nele para saquear e escolher os itens"): o clique
           no caído que dá para saquear já abre a janela de saque. */
        onSelecionar={(i) => {
          const p = participantes[i];
          setEscolhidoChave(chave(p));
          if (estado === 'ativa' && catalogos && !batalha.treinamento && p && saqueadoresDe(p, participantes).length > 0) setSaqueDe(p.inst_id);
        }}
        /* Conduzir Oponente (14/09/2026): o adversário conduzido por quem está
           na vez também é selecionável, e o halo dele é o que a condução anda.
           Mesma condição em moverNoTabuleiro, que desvia para a condução. */
        /* Marcando o ponto de um reforço (29/09/2026): o tabuleiro passa a ser
           controlado por aqui e o clique na grade vira o ponto de chegada —
           o mesmo gesto do posicionamento da montagem, sem halo nem custo. */
        {...(marcandoChegada != null && estado === 'ativa'
          ? { movendoControlado: marcandoChegada, onMovendoChange: setMarcandoChegada }
          : {})}
        podeSelecionar={(p) => !salvando && estado === 'ativa' && (marcandoChegada != null ? ehReforco(p) : (
          (!!p.atual && movimentoDisponivel(p) > 0 && !minionPresoAoLider(p, participantes))
          || (!p.atual && !!lutadorDaVez && conducaoDisponivel(p, lutadorDaVez) > 0)))}
        alcanceDe={(p) => (estado !== 'ativa' || ehReforco(p) ? null
          : p.atual ? (!minionPresoAoLider(p, participantes) ? movimentoDisponivel(p) : null)
          : (lutadorDaVez && conducaoDisponivel(p, lutadorDaVez) > 0 ? conducaoDisponivel(p, lutadorDaVez) : null))}
        onMover={estado !== 'ativa' ? undefined
          : marcandoChegada != null ? marcarPontoDeChegada : moverNoTabuleiro}
        salvando={salvando}
        isEn={isEn}
        tb={tb}
        abrirTip={abrirTip}
        fecharTip={fecharTip}
        aviso={error}
        menuTravado={rolagemPendente}
        /* `menuVoltar` não é mais passado (17/09/2026): ele existia só pro
           painel de Ação, que agora é um ModalShell à parte (AcaoModal, logo
           abaixo) e tem o X dele. O TabuleiroMenu mantém a capacidade — é
           genérica e testada em tabuleiro-menu.test.jsx —, só não há hoje
           quem precise dela.

           `abrirMenu` saiu pela mesma razão: ele abria o popover do token na
           magia canalizada pronta, para que o painel aparecesse dentro dele.
           Agora quem abre é o AcaoModal (pelo `acaoOpen` do efeito de
           chaveEvocacaoPronta), e abrir o popover junto só deixaria um card
           atrás do backdrop. */
        menuDe={(motorAberto || encerrarOpen) ? undefined : (p, i, fechar, mover) => {
          const fkey = p.inst_id || (p.tipo + ':' + p.ref_id + ':' + i);
          return (
          <div className={'batalha-fighter em-menu status-' + (p.status || 'ativo') + (p.atual && estado === 'ativa' ? ' atual' : '')}>
            <div className="batalha-fighter-main">
              <div className="batalha-fighter-head">
                <div className="batalha-fighter-id no-pointer">
                  {/* Sem o ícone de status ao lado do nome desde 13/09/2026: o
                      estado já está no seletor da fileira de baixo. */}
                  {/* No menu cabe o nome inteiro — o card cortava no primeiro
                      nome por causa da largura da coluna, restrição que sumiu. */}
                  {/* Retrato ao lado do nome no painel fixo (23/10/2026). */}
                  {(() => {
                    const foto = fotoDoCombatente(p, metaTokens);
                    const inimigo = p.tipo === 'criatura' && p.dono_pj == null;
                    return foto
                      ? <img className="batalha-painel-ret" src={foto} alt="" />
                      : <span className={'batalha-painel-ret batalha-painel-mono' + (inimigo ? ' is-inimigo' : '')} aria-hidden="true">{String(p.nome || '?').charAt(0)}</span>;
                  })()}
                  {/* O NOME ABRE O ESTADO (11/11/2026): o botão de estado que ficava no
                      fim da linha das pools saiu; clicar no nome abre a mesma tira
                      (estados, veneno, sangramento, montaria), e o ícone do
                      estado fica ao lado do nome. Fora da luta, só o nome. */}
                  {/* Na Arena (01/12/2026) o menu de estado é ferramenta de Mestre
                      (envenenar, sangrar, remover): o nome fica só com o ícone do estado. */}
                  {estado === 'ativa' && batalha.arena ? (
                    <span className={'batalha-fighter-nome batalha-nome-estado is-fixo st-' + (p.status || 'ativo')}>
                      {p.nome}
                      <i className={'ti batalha-nome-estado-ic ' + iconeStatus(p.status || 'ativo')} aria-hidden="true" />
                    </span>
                  ) : estado === 'ativa' ? (
                    <EstadoDrop comoNome
                      p={p}
                      isEn={isEn}
                      STATUS={STATUS}
                      onMudar={(k) => mudarStatus(i, k)}
                      onRemover={() => removerCombatentes([p.inst_id])}
                      abrirTip={abrirTip}
                      fecharTip={fecharTip}
                      /* Montaria: só PJ monta, e só em cavalo vivo e livre.
                         A lista e a amarração são puras (montariasDisponiveis
                         / montar / desmontar); aqui é só a chamada. */
                      montarias={p.tipo === 'pj' ? montariasDisponiveis(participantes, p) : []}
                      onMontar={(m) => {
                        const next = montar(participantes, p.inst_id, m.inst_id);
                        if (next === participantes) return;
                        persistir({ participantes: next }, () => setParticipantes(next));
                      }}
                      onDesmontar={() => {
                        const next = desmontar(participantes, p.inst_id);
                        if (next === participantes) return;
                        persistir({ participantes: next }, () => setParticipantes(next));
                      }}
                      onEnvenenar={(tipo) => {
                        // Guarda o ÍNDICE (e o nome, pro título): o modal vive
                        // fora do card, então não tem `p` nem `i` no escopo.
                        setVenenoOpen({ idx: i, nome: p.nome, tipo: tipo || 'veneno' });
                        setPoolOpen(null);
                        // Fecha o card: ele tem z-index 9600 e nasceria POR
                        // CIMA do modal, tapando o primeiro campo.
                        fechar();
                      }}
                      />
                  ) : <span className="batalha-fighter-nome">{p.nome}</span>}
                  {/* A espécie sob o nome próprio (14/11/2026): "Mudush", e embaixo "Orc". */}
                  {p.especie && p.especie !== p.nome && !String(p.nome || '').startsWith(p.especie) && (
                    <span className="batalha-fighter-especie">{p.especie}</span>
                  )}
                  {/* POOLS AO LADO DO NOME desde 13/09/2026 ("Os 4 itens de eh,
                      ef, etc devem ficar inline com o nome"). Anel que diminui
                      (PoolBotao); a resistência só com peça de armadura, e não
                      se edita aqui (mora nas peças). */}
                  <span className="batalha-card-pools-nome">
                    {POOLS_DO_CARD.filter((d) => (d.pool !== 'res' || (p.res_max || 0) > 0) && (d.pool !== 'ar' || (p.ar_max || 0) > 0 || (p.ar || 0) > 0) && (d.pool !== 'ka' || (p.karma_max || 0) > 0)).map((d) => {
                      const valor = p[d.campo];
                      const maximo = p[d.campo + '_max'];
                      const sigla = d.pool === 'ka' ? 'KA' : d.pool.toUpperCase();
                      return (
                        <PoolBotao key={d.pool} def={d} valor={valor} max={maximo} isEn={isEn} linha
                          abrirTip={abrirTip} fecharTip={fecharTip}
                          // Guarda ÍNDICE, nome, sigla e ícone: o editor é modal e
                          // vive fora do card, sem `p` nem `i` no escopo.
                          onClick={(estado === 'ativa' && d.pool !== 'res' && d.pool !== 'ar') && !batalha.arena ? () => {
                            setPoolOpen({ idx: i, pool: d.campo, sigla, icone: d.icone,
                                          nome: p.nome, atual: valor ?? 0, max: maximo ?? 0 });
                            setPoolVal(String(valor ?? 0));
                            setVenenoOpen(null);
                            // Fecha o card: z-index 9600, nasceria por cima do modal.
                            fechar();
                          } : undefined} />
                      );
                    })}
                    <NumerosDoCombatente p={p} tb={tb} isEn={isEn} abrirTip={abrirTip} fecharTip={fecharTip} celulas soBarras
                      onEditar={estado === 'ativa' && !batalha.arena ? (campo, nomeLongo) => {
                        const atual = Number(p[campo]) || 0;
                        setPoolOpen({ idx: i, pool: campo, sigla: nomeLongo, icone: campo === 'vb' ? 'ti-run' : 'ti-bolt',
                                      nome: p.nome, atual, max: campo === 'pa_rest' ? (p.pa_max || 0) : atual });
                        setPoolVal(String(atual));
                        setVenenoOpen(null);
                        fechar();
                      } : null} />
                    {/* Efeitos temporários como botões redondos, com as rodadas
                        na borda azul (14/09/2026) — clique remove (Mestre). */}
                    <StatusTempChips p={p} tb={tb}
                      onRemover={(id) => { if (estado === 'ativa' && !batalha.arena) removerStatusTemp(i, id); }}
                      abrirTip={abrirTip} fecharTip={fecharTip} />
                  </span>
                  {p.ausente && <span className="batalha-aviso">{tb.ausente}</span>}

                </div>

                {/* A linha de ações inline (coração de dano, coração de cura e
                    o seletor de estado) saiu em 01/09/2026: o Mestre edita as
                    pools clicando direto na barra, e o seletor de estado
                    desceu pra fileira de ações junto de Mover/Ação/Passar. */}
              </div>

              {/* Mover, Ação e Passar agem sobre quem está na vez, então
                  dividem a fileira. Só Mover e Passar fecham o menu — Mover
                  porque o popover cobre o tabuleiro, Passar porque a vez muda
                  de dono. "Ação" MANTÉM o menu aberto e troca o conteúdo dele
                  pelo painel (ver acima). `mover` vem null quando o
                  participante não pode mover (não é a vez, ou já andou). */}
              {/* A fileira é INTEIRA do turno: Mover, Ação e Passar só existem
                  pra quem está na vez. Por isso a guarda pede `p.atual` —
                  sem ele o <div> nascia pra qualquer participante e, como os
                  três botões dentro já exigiam a vez, sobrava uma faixa VAZIA
                  com border-top e padding: uma segunda linha no card sem nada
                  dentro (03/09/2026).

                  A guarda dupla que existia aqui fazia sentido enquanto o
                  seletor de estado morava nesta fileira — ele vale pra
                  qualquer um, na vez ou não. O seletor subiu pra linha dos
                  stats, e com ele foi embora a razão de o <div> existir fora
                  do turno. O card do Jogador já era guardado assim
                  (ehEu && ehMinhaVez && souAtivo); agora os dois batem. */}
              {/* FILEIRA ÚNICA do card (13/09/2026): "Os ícones PA, velocidade,
                  etc ficam inline com os botões mover, ação, etc. Padronize
                  esses ícones." Os números (NumerosDoCombatente) e o seletor de
                  estado à esquerda, as ações do turno à direita, todos no mesmo
                  círculo de 34px. A fileira existe para qualquer participante —
                  os números valem sempre; Mover/Ação/Passar só na vez dele. */}
              <div className="batalha-menu-acoes batalha-card-barra">
                <div className="batalha-fighter-stats">
                  <NumerosDoCombatente p={p} tb={tb} isEn={isEn} abrirTip={abrirTip} fecharTip={fecharTip} celulas />
                </div>
                {/* AÇÕES COM NOME (23/10/2026, painel fixo): cada uma abre o painel
                    de Ação já na aba dela; "Encerrar a vez" (o antigo Passar) é o
                    único dourado. Só para quem está na vez, como antes. */}
                {/* UMA AÇÃO POR MODAL (08/11/2026): os botões do turno são os mesmos
                    do jogador (BotoesDoTurno); cada um abre só a ação dele. */}
                {estado === 'ativa' && p.atual && !aguardandoRevelar && (() => {
                  const travado = salvando || !catalogos || rolagemPendente;
                  /* O card de quem age é de USO PESSOAL (10/11/2026, usuário: "Ao
                     selecionar o avatar do próprio combatente durante sua ação,
                     aparece o menu de ataque. Mas o menu de ataque só aparece ao
                     selecionar o alvo primeiro"). Ver apoioNoEscopo. */
                  const abrirAba = (aba) => { setAtaqueContra({ id: undefined, aba, unica: true, escopo: 'pessoal' }); setAcaoOpen(true); fechar(); };
                  return (
                    <BotoesDoTurno ator={p} catalogos={catalogos} isEn={isEn} tb={tb}
                      travado={travado} motivoTravado={rolagemPendente ? tb.concluaARolagemPendente : null}
                      semAcao={!temAcaoRestante(p)}
                      onAcao={abrirAba} mover={mover} escopo="pessoal"
                      onEncerrar={() => { fechar(); passarVez(); }}
                      encerrarDesativado={salvando || rolagemPendente}
                      abrirTip={abrirTip} fecharTip={fecharTip} />
                  );
                })()}
                {/* ATACAR ESTE COMBATENTE (12/09/2026) — inline com o resto desde
                    13/09/2026, sem o "Fulano ataca com" e no mesmo fundo dos
                    outros círculos. No avatar de quem NÃO está na vez, o lutador
                    da vez escolhe com o que atacar; o painel abre com este alvo. */}
                {estado === 'ativa' && current && !p.atual && !aguardandoRevelar && podeSerAtacado(p) && catalogos
                  && !mesmoParticipante(p, current) && (() => {
                  // Provocado só ataca quem provocou (14/09/2026).
                  const podeAtacar = podeAtacarSobProvocacao(current, p, participantes);
                  const temArma = podeAtacar && ataquesDoAtor(current, catalogos).length > 0;
                  /* A MAGIA QUE MIRA O INIMIGO SEM DANO TAMBÉM (29/11/2026, usuário: "porque
                     a magia Aura Divina não aparece na lista do Galadar?"). Debuff e
                     controle (Aura Divina, Medo, Sono, Esconjuração) moram nas de apoio,
                     e os botões de apoio só existem no card do aliado e no próprio. Quem
                     não tinha magia de DANO não via o botão Magia no inimigo — e a magia
                     ficava sem porta. O seletor do painel já lista as duas juntas. */
                  const temMagia = podeAtacar && (magiasOfensivasDoAtor(current, catalogos).length > 0
                    || magiasDeApoioDoAtor(current, catalogos).some((m) => m.alvo === 'inimigo'));
                  /* ATACAR COM TÉCNICA (08/11/2026, usuário: "Ao selecionar um
                     inimigo, não está aparecendo a atacar usando técnica, apenas
                     atacar e magia"). Abre a aba Técnica já com este alvo. */
                  const temTecnica = podeAtacar && tecnicasDoAtor(current, catalogos).length > 0 && podeUsarTecnicaAgora(current);
                  // Conduzir Oponente (14/09/2026): quem está na vez leva este
                  // adversário. `mover` só existe quando podeSelecionar deixa.
                  const podeConduzir = !!mover && !!lutadorDaVez && conducaoDisponivel(p, lutadorDaVez) > 0;
                  /* APOIO NO CARD DO ALIADO (10/11/2026): a cura e o reforço do
                     lutador da vez moram no card de quem os recebe. */
                  const aliado = ladoNaBatalha(p) === ladoNaBatalha(current);
                  const temApoio = aliado && magiasDeApoioDoAtor(current, catalogos).some((m) => apoioNoEscopo(m, 'aliado'));
                  const temTecApoio = aliado && tecnicasDoAtor(current, catalogos).some((t) => tecnicaNoEscopo(t, 'aliado'))
                    && podeUsarTecnicaAgora(current);
                  if (!temArma && !temMagia && !temTecnica && !podeConduzir && !temApoio && !temTecApoio) return null;
                  const bloqueado = salvando || !temAcaoRestante(current) || rolagemPendente;
                  // `fechar()`: ver a nota no botão "Ação" acima. Sem abas (10/11/2026).
                  const abrir = (aba, escopo) => { setAtaqueContra({ id: p.inst_id, aba, unica: true, escopo: escopo || null }); setAcaoOpen(true); fechar(); };
                  return (
                    <div className="batalha-card-botoes batalha-menu-atacar">
                      {temApoio && (
                        <BotaoAcaoMenu icone="ti-sparkles" comRotulo extraClasse="batalha-apoio-aliado"
                          rotulo={isEn ? 'Support spell' : 'Magia de apoio'}
                          disabled={bloqueado} onClick={() => abrir('apoio', 'aliado')}
                          abrirTip={abrirTip} fecharTip={fecharTip} />
                      )}
                      {temTecApoio && (
                        <BotaoAcaoMenu icone="ti-speakerphone" comRotulo
                          rotulo={isEn ? 'Support technique' : 'Técnica de apoio'}
                          disabled={bloqueado} onClick={() => abrir('tecnica_teste', 'aliado')}
                          abrirTip={abrirTip} fecharTip={fecharTip} />
                      )}
                      {podeConduzir && (
                        <BotaoAcaoMenu icone="ti-arrows-move" comRotulo
                          rotulo={tb.conduzir || (isEn ? 'Lead' : 'Conduzir')}
                          disabled={salvando || rolagemPendente} onClick={mover}
                          abrirTip={abrirTip} fecharTip={fecharTip} />
                      )}
                      {temArma && (
                        <BotaoAcaoMenu icone="ti-sword" comRotulo
                          rotulo={isEn ? 'Attack' : 'Atacar'}
                          disabled={bloqueado} onClick={() => abrir('arma')}
                          abrirTip={abrirTip} fecharTip={fecharTip} />
                      )}
                      {temMagia && (
                        <BotaoAcaoMenu icone="ti-comet" comRotulo
                          rotulo={isEn ? 'Spell' : 'Magia'}
                          disabled={salvando || rolagemPendente || (!temAcaoRestante(current) && !temInstantaneaLivre(current, catalogos))} onClick={() => abrir('magia')}
                          abrirTip={abrirTip} fecharTip={fecharTip} />
                      )}
                      {temTecnica && (
                        <BotaoAcaoMenu icone="ti-bolt" comRotulo
                          rotulo={isEn ? 'Combat technique' : 'Técnica de combate'}
                          /* Sem abas (08/11/2026, usuário: "Se eu selecionei atacar com
                             técnica, não quero ver aba no modal"): só a técnica. */
                          disabled={bloqueado} onClick={() => abrir('tecnica_teste')}
                          abrirTip={abrirTip} fecharTip={fecharTip} />
                      )}
                    </div>
                  );
                })()}
                {/* APROXIMAR (30/11/2026): quem está na vez anda até este alvo. */}
                {estado === 'ativa' && current && !p.atual && !aguardandoRevelar && p.status !== 'morto' && (() => {
                  const destino = destinoDeAproximar(current, p, participantes);
                  if (!destino) return null;
                  const idxAtor = participantes.findIndex((q) => mesmoParticipante(q, current));
                  return (
                    <div className="batalha-card-botoes batalha-card-aproximar">
                      <BotaoAcaoMenu icone="ti-walk" comRotulo rotulo={isEn ? 'Approach' : 'Aproximar'}
                        disabled={salvando || rolagemPendente} onClick={() => { fecharTip(); moverNoTabuleiro(current, idxAtor, destino); }}
                        abrirTip={abrirTip} fecharTip={fecharTip} />
                    </div>
                  );
                })()}
                {/* SAQUEAR (25/09/2026): criatura morta ou desmaiada, e o PJ da vez
                    encostado nela — só ele saqueia (saqueadoresDe já filtra). */}
                {estado === 'ativa' && p.tipo === 'criatura' && catalogos
                  && !batalha.treinamento && saqueadoresDe(p, participantes).length > 0 && (
                  <div className="batalha-card-botoes">
                    <BotaoAcaoMenu icone="ti-backpack" comRotulo rotulo={isEn ? 'Loot' : 'Saquear'}
                      disabled={salvando} onClick={() => { setSaqueDe(p.inst_id); fechar(); }}
                      abrirTip={abrirTip} fecharTip={fecharTip} />
                  </div>
                )}
              </div>

              {/* O AUTOMÁTICO NUM CARD PRÓPRIO (30/11/2026, usuário: "Os botões
                  'Automático, aliados, etc' ficam em um card separado abaixo"). */}
              <div className="batalha-menu-acoes batalha-card-barra batalha-card-auto">
                  {/* MODO AUTOMÁTICO (08/11/2026): só o Mestre liga e desliga, em
                      qualquer combatente. Ligado, a mesa joga a vez dele sozinha
                      (decidirJogadaAutomatica) e rola o dado. */}
                  {estado === 'ativa' && !batalha.arena && !ehReforco(p) && (
                    <div className="batalha-card-botoes batalha-auto-linha">
                      <BotaoAcaoMenu icone="ti-robot" comRotulo
                        extraClasse={'batalha-auto' + (p.auto ? ' is-ligado' : '')}
                        rotulo={p.auto ? (isEn ? 'Automatic: on' : 'Automático ligado') : (isEn ? 'Automatic mode' : 'Modo automático')}
                        disabled={salvando} onClick={() => alternarAuto(i)}
                        abrirTip={abrirTip} fecharTip={fecharTip} />
                      {/* De que lado ele luta no automático (08/11/2026): o Mestre
                          põe um inimigo com os aliados para os inimigos se atacarem. */}
                      {p.auto && (
                        <div className="nb-paginas batalha-auto-lado" role="radiogroup"
                          aria-label={isEn ? 'Side' : 'Lado'}>
                          {[['aliados', 'ti-shield', isEn ? 'Allies' : 'Aliados'], ['inimigos', 'ti-skull', isEn ? 'Enemies' : 'Inimigos']].map(([v, ic, rot]) => {
                            const on = ladoNaBatalha(p) === v;
                            return (
                              <button key={v} type="button" role="radio" aria-checked={on} data-lado={v}
                                className={'nb-pagina-op' + (on ? ' is-on' : '')} disabled={salvando}
                                onClick={() => { if (!on) definirLado(i, v); }}>
                                <i className={'ti ' + ic} aria-hidden="true" />
                                <span className="nb-pagina-nome">{rot}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                      {/* COMO ELE LUTA (18/11/2026): o perfil do automático. Vem
                          do bestiário; o Mestre troca aqui. Ver perfilAutoDe. */}
                      {p.auto && (
                        <div className="nb-paginas batalha-auto-lado batalha-auto-perfil" role="radiogroup"
                          aria-label={isEn ? 'Profile' : 'Perfil'}>
                          {PERFIS_AUTO.map((v) => {
                            const on = perfilAutoDe(p.perfil_auto) === v;
                            return (
                              <button key={v} type="button" role="radio" aria-checked={on} data-perfil={v}
                                className={'nb-pagina-op' + (on ? ' is-on' : '')} disabled={salvando}
                                aria-label={rotuloPerfilAuto(v, isEn)}
                                onMouseEnter={(e) => abrirTip(e, rotuloPerfilAuto(v, isEn))} onMouseLeave={fecharTip}
                                onClick={() => { fecharTip(); if (!on) definirPerfilAuto(i, v); }}>
                                {/* Só o ícone (30/11/2026, usuário: "Não quero texto no
                                    comportamento, apenas ícone"); o nome no balão. */}
                                <i className={'ti ' + PERFIL_AUTO_ICONE[v]} aria-hidden="true" />
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
              </div>

              {/* O resumo da última rodada dele, abaixo do último botão (11/11/2026). */}
              {/* "Última rodada" saiu do card (30/11/2026, usuário: "Remova o bloco
                  'última rodada' do card lateral direito"). */}

              {/* O Envenenado virou MODAL (01/09/2026) e é renderizado fora do
                  card, no fim da view — dois campos numa faixa inline dentro
                  de um popover que já é estreito ficavam espremidos, e o
                  segundo campo (rodadas) passava despercebido. */}
              {/* O editor de pool também virou MODAL (02/09/2026), renderizado
                  fora do card junto do de Envenenar. A faixa inline que ficava
                  aqui espremia campo, valor atual e dois botões numa linha só
                  dentro de um popover estreito. */}
            </div>
          </div>
          );
        }}
      />
          </div>
          <aside className="batalha-mesa-painel" ref={setPainelEl} aria-label={isEn ? 'Combatant' : 'Combatente'} />
        </div>
        );
      })()}


    </div>
    <PortalTooltip tip={tip} onEnter={manterTip} onLeave={fecharTip} />
    {/* Quem chega (29/09/2026): o mesmo seletor da montagem, só com quem da
        história ainda não está na luta. Confirma no rodapé. */}
    {reforcoOpen && (
      <ModalShell
        title={<><i className="ti ti-circle-plus" aria-hidden="true" /> {tb.adicionarCombatentes}</>}
        lang={lang} size="md"
        onClose={() => { if (!reforcoState.saving) setReforcoOpen(false); }}
        onCancel={() => { if (!reforcoState.saving) setReforcoOpen(false); }}
        cancelDisabled={reforcoState.saving}
        onConfirm={() => { if (reforcoRef.current) reforcoRef.current(); }}
        confirmLabel={tb.adicionar}
        confirmDisabled={!reforcoState.canConfirm}>
        <NovaBatalhaView
          isEn={isEn}
          pjsVinc={pjsForaDaBatalha}
          criaturasVinc={criaturasDaHistoria}
          pjsMarcados={false}
          intro={tb.reforcosIntro}
          emCampo={participantes}
          bandosExistentes={participantes.filter((p) => p.bando)}
          criarRef={reforcoRef}
          onStateChange={setReforcoState}
          onCriar={(crus) => adicionarReforcos(crus)}
        />
      </ModalShell>
    )}
    {resistAgora && !resistAgora.alvo.auto && (
      <RolagemResistencia key={resistAgora.pend.id} alvo={resistAgora.alvo} pend={resistAgora.pend} lang={lang}
        ocupado={salvando} onResultado={(soma) => resolverResistenciaDoAlvo(resistAgora.alvo, resistAgora.pend.id, soma)}
        onAceitar={() => aceitarResistenciaDoAlvo(resistAgora.alvo, resistAgora.pend.id)} />
    )}
    {iniReforco && (
      <ModalDadoReal key={iniReforco.valores.length} faces={10} lang={lang}
        titulo={(isEn ? 'Initiative · ' : 'Iniciativa · ') + iniReforco.pedidos[iniReforco.valores.length].nome}
        onClose={() => setIniReforco(null)}
        onInformar={(v) => {
          const valores = [...iniReforco.valores, v];
          if (valores.length < iniReforco.pedidos.length) { setIniReforco({ ...iniReforco, valores }); return; }
          setIniReforco(null);
          adicionarReforcos(iniReforco.crus, valores);
        }} />
    )}
    {saqueDe && catalogos && !batalha.treinamento && (() => {
      const alvo = participantes.find((q) => q.inst_id === saqueDe);
      if (!alvo) return null;
      const saqueadores = saqueadoresDe(alvo, participantes);
      return (
        <SaqueModal alvo={alvo} criatura={catalogos.criById[alvo.ref_id]}
          catalogoBySlug={catalogos.catalogoBySlug} saqueadores={saqueadores}
          isEn={isEn} lang={lang} onClose={() => setSaqueDe(null)}
          onPegar={async (pj, slug, qtd, jaTirado) => {
            const next = anotarSaque(participantes, alvo.inst_id, slug, qtd, jaTirado);
            if (!batalha.treinamento) {
              /* O SAQUE DO MESTRE PELO SERVIDOR (14/11/2026, auditoria item 41),
                 como o do Jogador desde o item 3: a RPC grava o item e o
                 `saqueado` numa transação só, com a linha da batalha travada.
                 Antes o item entrava e a anotação vinha depois — se ela falhasse,
                 dava para saquear de novo, e dois saques ao mesmo tempo se
                 sobrescreviam. A tela só reflete o que o banco já anotou.
                 Espera a gravação em voo (revisão de 14/11/2026): a RPC lê a
                 mesa do banco, e um passo ainda não gravado faria o saque ser
                 recusado — ou a gravação velha chegar depois e apagar o
                 `saqueado`. */
              await filaGravacao.current;
              const r = await saquearPeloServidor(batalha.id, pj.ref_id, alvo.inst_id, slug, qtd, isEn);
              if (r.error) return r;
              setParticipantes(next);
            } else {
              // Treino: nada vai ao banco (a RPC recusa); vale o cache, como antes.
              const r = await gravarSaqueNoPj(pj.ref_id, slug, qtd, catalogos);
              if (r.error) return r;
              await persistir({ participantes: next }, () => setParticipantes(next));
            }
            const hid = (historia && historia.id) || batalha.historia_id;
            if (hid) {
              const item = (catalogos.catalogoBySlug[slug] || {}).nome || slug;
              supabaseClient.rpc('registrar_evento_mesa', {
                p_historia_id: hid, p_tipo: 'item', p_texto: textoSaque(pj.nome, qtd, item, alvo.nome, isEn),
                p_meta: { batalha_id: batalha.id, acao: 'saquear', item, quantidade: qtd },
              }).then(({ error: e }) => { if (e) console.error('[batalha] log do saque falhou:', e); });
            }
            return {};
          }} />
      );
    })()}

    {/* Painel de Ação — ModalShell desde 17/09/2026 (era o conteúdo do popover
        do token). Vive aqui fora, ao lado dos outros modais da view, e não
        dentro de `menuDe`: o ator é UM (o lutador da vez), então não há razão
        pra ele nascer de dentro da função que desenha o card de cada
        participante.

        `ataqueContra` continua mandando no alvo e na aba iniciais — quem clica
        em "atacar com arma" no avatar do inimigo abre o painel já apontado
        pra ele. O ator segue sendo `current` nos dois casos: quem paga o PA é
        quem está na vez, nunca o alvo. */}
    {estado === 'ativa' && acaoOpen && catalogos && current && (
      <AcaoModal
        key={ataqueContra ? 'contra-' + ataqueContra.id + '-' + ataqueContra.aba + (ataqueContra.unica ? '-unica' : '') + (ataqueContra.escopo ? '-' + ataqueContra.escopo : '') : 'proprio'}
        alvoInicialId={ataqueContra ? ataqueContra.id : undefined}
        abaInicial={ataqueContra ? ataqueContra.aba : undefined}
        abaUnica={ataqueContra && ataqueContra.unica ? ataqueContra.aba : undefined}
        escopo={ataqueContra ? ataqueContra.escopo || null : null}
        /* Modo automático (08/11/2026): a jogada escolhida e a saída quando o
           painel não consegue fazê-la — a vez passa, a mesa não para. */
        auto={ataqueContra && ataqueContra.auto ? ataqueContra.auto : null}
        onAutoFalhou={() => { setAcaoOpen(false); setAtaqueContra(null); passarVez(); }}
        ator={current}
        participantes={participantes}
        catalogos={catalogos}
        lang={lang}
        visibilidade={visibilidade}
        ambiente={ambiente}
        onAplicar={aplicarAcao}
        onAplicarTeste={aplicarTeste}
        onAplicarItem={aplicarItemConferido}
        onAplicarApoio={aplicarApoio}
        travado={rolagemPendente}
        onClose={() => setAcaoOpen(false)}
        onRolagemPendenteChange={setRolagemPendente}
        rolagemSalva={rolagemSalva}
        onRolagemSalvaChange={salvarRolagem}
        abrirTip={abrirTip}
        fecharTip={fecharTip}
      />
    )}

    {/* Envenenar — modal próprio desde 01/09/2026. Fica FORA do card de
        propósito: são dois campos, e o menu do token é estreito demais pra
        eles numa faixa inline (o de rodadas passava despercebido). */}
    {/* Os efeitos da revelação (10/11/2026), por cima de tudo. */}
    {window.EfeitosDaVez && (
      <window.EfeitosDaVez batalhaId={batalha.id} cortina={semCortina ? null : cortina} log={log} isEn={isEn}
        seguraCards={false} />
    )}
    {/* Resistência à Dor (30/11/2026): a criatura do Mestre que ia desmaiar.
        A escolha do jogador (dor_decisao, gravada pela RPC) é aplicada no efeito acima. */}
    {estado === 'ativa' && (() => {
      /* Na Arena (01/12/2026) o dono da luta escolhe pelo personagem dele; quem
         está no automático usa a técnica sozinho (efeito arenaDorAuto). */
      const q = participantes.find((x) => x && x.escolha_dor && !x.dor_decisao
        && (batalha.arena ? !x.auto : (x.tipo === 'criatura' && x.dono_pj == null)));
      if (!q) return null;
      return (
        <EscolhaDorModal p={q} lang={lang} ocupado={salvando} onEscolher={(usa) => {
          const next = participantes.map((x) => (x === q ? (usa ? usarResistenciaADor(x, catalogos) : desmaiarSemDor(x)) : x));
          persistir({ participantes: next }, () => setParticipantes(next));
        }} />
      );
    })()}
    {/* A invocação de um personagem espera o Mestre (30/11/2026). */}
    {aprovarInvocacao && (() => {
      const conjA = participantes.find((q) => q && q.inst_id === aprovarInvocacao.conjInstId) || {};
      const pendA = aprovarInvocacao.pend || {};
      const quem = pendA.criatura || (isEn ? 'a summoned being' : 'um ser invocado');
      return (
        <ModalShell lang={lang} size="sm" extraClass="modal-aprovar-invocacao"
          title={<><i className="ti ti-feather" aria-hidden="true" /> {pendA.magia_nome}</>}
          onClose={() => decidirInvocacao(false)} onCancel={() => decidirInvocacao(false)}
          cancelLabel={isEn ? 'Refuse' : 'Recusar'}
          onConfirm={() => decidirInvocacao(true)} confirmLabel={isEn ? 'Approve' : 'Aprovar'}>
          <p className="batalha-modal-nota">
            {isEn
              ? `${conjA.nome || ''} cast ${pendA.magia_nome} (level ${pendA.nivel}) and calls ${quem} into the battle.`
              : `${conjA.nome || ''} lançou ${pendA.magia_nome} (nível ${pendA.nivel}) e chama ${quem} para a batalha.`}
          </p>
        </ModalShell>
      );
    })()}
    {/* Convocação Animal (09/11/2026): o Mestre escolhe quem atende. */}
    {escolhaInvocacao && (
      <ConvocacaoModal pend={escolhaInvocacao.pend} lang={lang}
        conjNome={(participantes.find((p) => p && p.inst_id === escolhaInvocacao.conjInstId) || {}).nome || ''}
        onConfirmar={confirmarConvocacao}
        onDispensar={() => confirmarConvocacao([])} />
    )}

    {venenoOpen && (() => {
      // Envenenado, Sangrando ou Caído (13/09/2026). Caído não tem dano.
      const tipoSt = venenoOpen.tipo || 'veneno';
      // Distraído (29/10/2026) também não tem número: só o prazo.
      const distraido = tipoSt === 'distraido';
      const semDano = tipoSt === 'caido' || distraido;
      // Ferido (15/09/2026): o número são colunas de penalidade, não dano.
      const ferido = tipoSt === 'ferido';
      const icSt = tipoSt === 'sangramento' ? 'sangrando' : tipoSt === 'caido' ? 'caido' : distraido ? 'distraido' : ferido ? 'ferido' : 'envenenado';
      const nomeSt = tipoSt === 'sangramento' ? tb.sangrando : tipoSt === 'caido' ? tb.caido : distraido ? tb.distraido : ferido ? tb.ferido : tb.envenenado;
      return (
      <ModalShell
        title={<><i className={'ti ' + iconeStatus(icSt)} aria-hidden="true" /> {nomeSt}</>}
        lang={lang}
        size="sm"
        onClose={fecharVeneno}
        onCancel={fecharVeneno}
        onConfirm={() => aplicarVeneno(venenoOpen.idx, tipoSt)}
        confirmLabel={tb.aplicar}
        confirmDisabled={salvando || (!semDano && !venenoVal)}
      >
        <div className="batalha-campos-modal">
          {!semDano && (
          /* O seletor do sistema no lugar do <input type="number"> (22/10/2026).
             <div>, não <label>: um label com botões dentro repassa o clique
             do rótulo para o "−". */
          <div className="batalha-campo-modal">
            <span>{ferido ? tb.feridoColunas : (isEn ? 'Damage' : 'Dano')}</span>
            <QuantidadeStepper value={Number(venenoVal) || 0} min={1}
              label={ferido ? tb.feridoColunas : (isEn ? 'Damage' : 'Dano')}
              onChange={(nv) => setVenenoVal(String(nv))} />
          </div>
          )}
          <div className="batalha-campo-modal">
            <span>{primeiraMaiuscula(tb.rodadas)}</span>
            <QuantidadeStepper value={Number(venenoRodadas) || 0} min={1}
              label={primeiraMaiuscula(tb.rodadas)}
              onChange={setVenenoRodadas} />
          </div>
        </div>
        {/* O nome do combatente e o total ("21 no total (7 × 3)") saíram em
            14/09/2026, a pedido do usuário. */}
        <p className="batalha-modal-nota">{distraido ? tb.distraidoNota : semDano ? tb.caidoNota : ferido ? tb.feridoNota : tb.venenoDireto}</p>
      </ModalShell>
      );
    })()}

    {/* Editar EF/EH/AR/KA — modal desde 02/09/2026, a pedido do usuário, no
        mesmo molde do de Envenenar. Qual pool editar já foi dito pelo clique
        na barra, então não há seletor aqui: só o valor, com o atual/máximo
        embaixo pra referência. O clamp de cada pool (EF pode ir a EF_MORTE,
        AR não tem teto) mora em valorPoolEditado, não no input. */}
    {poolOpen && (
      <ModalShell
        /* Nome por extenso, não a sigla: no card a sigla basta porque a
           barra está do lado, aqui o título é o único contexto. Vem da
           mesma tabela que a Ficha usa, pra os dois não divergirem. */
        title={<><i className={'ti ' + poolOpen.icone} aria-hidden="true" />{' '}
          {(tb.poolNome && tb.poolNome[poolOpen.pool]) || poolOpen.sigla}</>}
        lang={lang}
        size="sm"
        onClose={fecharPool}
        onCancel={fecharPool}
        onConfirm={() => aplicarPool(poolOpen.idx, poolOpen.pool)}
        confirmLabel={tb.aplicar}
        confirmDisabled={salvando || poolVal === ''}
      >
        <p className="subhead">{poolOpen.nome}</p>
        <div className="batalha-campos-modal">
          {/* Sem rótulo (03/09/2026, a pedido do usuário): o "valor" que
              ficava aqui não dizia nada que o título já não dissesse — o
              modal inteiro é sobre um número só. O nome da pool vai no
              aria-label pra quem lê a tela não ficar com um campo mudo. */}
          <label className="batalha-campo-modal">
            <input type="number" value={poolVal} autoFocus
              aria-label={(tb.poolNome && tb.poolNome[poolOpen.pool]) || poolOpen.sigla}
              onChange={(e) => setPoolVal(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') aplicarPool(poolOpen.idx, poolOpen.pool); }} />
          </label>
        </div>
        <PreviaPool poolOpen={poolOpen} bruto={poolVal} tb={tb} />
      </ModalShell>
    )}
    </DadosReaisCtx.Provider>
    </DadoSemAnimacaoCtx.Provider>
  );
}

/* ── Prévia do efeito, no modal de editar pool ─────────────────────
   O modal pedia um valor ABSOLUTO e não mostrava consequência nenhuma: o
   Mestre lia "Lysandra levou 5", digitava 3 e só descobria o resultado
   depois de aplicar e reabrir o card.

   Duas coisas ficam visíveis aqui, ambas caladas antes:

   • o DELTA (8 → 3, −5). É como o dano chega na mesa, e é a conta que o
     Mestre estava fazendo de cabeça pra preencher um campo absoluto;
   • o CLAMP. valorPoolEditado apara em silêncio — digitar 99 numa EH de 14
     salva 14, e nada avisava. Agora o número que vai ser gravado aparece
     antes do Aplicar. A regra continua sendo dele, aqui só se lê: EF desce
     até EF_MORTE, AR não tem teto, EH/KA ficam em 0..max.

   A barra usa o valor JÁ aparado, senão a prévia mentiria justamente no
   caso em que ela mais serve. */
function PreviaPool({ poolOpen, bruto, tb }) {
  const { pool, atual, max } = poolOpen;
  const salvo = valorPoolEditado({ [pool + '_max']: max }, pool, bruto);
  const delta = salvo - Number(atual || 0);
  const pct = max > 0 ? Math.max(0, Math.min(100, (salvo / max) * 100)) : 0;
  const digitado = parseInt(bruto, 10);
  const aparou = Number.isFinite(digitado) && digitado !== salvo;
  return (
    <div className={'batalha-previa-pool pool-' + pool}>
      <span className="bpp-bar"><i style={{ width: pct + '%' }} /></span>
      <span className="bpp-nums">
        <b>{atual}</b>
        <i className="ti ti-arrow-narrow-right" aria-hidden="true" />
        <b className="bpp-novo">{salvo}</b>
        <em>/{max}</em>
        {delta !== 0 && (
          <span className={'bpp-delta ' + (delta > 0 ? 'sobe' : 'desce')}>
            {delta > 0 ? '+' : ''}{delta}
          </span>
        )}
      </span>
      {aparou && <span className="bpp-aviso">{tb.foraDaFaixa} {salvo}.</span>}
    </div>
  );
}

/* ── Helper de clamp 1..20 ─────────────────────────────────────── */
function _clamp1a20(v) { const n = parseInt(v || '0', 10) || 0; return Math.max(1, Math.min(20, n)); }

/* ============================== DadoD20 — icosaedro SVG (cópia fiel do dado-d20.jsx) ============================== */
/* Keyframes injetados uma vez no <head> — mesmo mecanismo do dado-d20.jsx original */
var _MS_D20_KF =
  ".ms-d20-svg{animation:msD20Float 5.5s ease-in-out infinite;transform-origin:center;will-change:transform}" +
  ".ms-d20-svg.is-rolling{animation:msD20Tumble .76s cubic-bezier(.34,.16,.2,1)}" +
  "@keyframes msD20Float{0%{transform:translateY(0) rotate(-1.5deg)}50%{transform:translateY(-5px) rotate(1.5deg)}100%{transform:translateY(0) rotate(-1.5deg)}}" +
  "@keyframes msD20Tumble{0%{transform:rotate(0) scale(1)}30%{transform:rotate(220deg) scale(1.08)}70%{transform:rotate(560deg) scale(.95)}100%{transform:rotate(720deg) scale(1)}}" +
  ".ms-d20-hit:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(201,164,78,0.6);border-radius:6px}" +
  "@media(prefers-reduced-motion:reduce){.ms-d20-svg,.ms-d20-svg.is-rolling{animation:none!important}}";

function _injetarD20Style() {
  if (document.getElementById('ms-d20-style')) return;
  var el = document.createElement('style');
  el.id = 'ms-d20-style';
  el.textContent = _MS_D20_KF;
  document.head.appendChild(el);
}

/* DadoD20Bat — wrapper local do DadoD20 do dado-d20.jsx.
   Usa window.DadoD20 se disponível (carregado antes); caso contrário renderiza
   o SVG inline idêntico ao original para que batalha.jsx seja auto-suficiente. */
const DadoD20Bat = React.forwardRef(function DadoD20Bat(props, ref) {
  // Prefere o componente global já carregado pelo dado-d20.jsx. O fallback é
  // outro componente: hook depois de return condicional quebra o React.
  const Comp = window.DadoD20 || DadoD20BatInline;
  return React.createElement(Comp, Object.assign({}, props, { ref }));
});

// Fallback inline — cópia fiel do SVG do dado-d20.jsx
const DadoD20BatInline = React.forwardRef(function DadoD20BatInline(props, ref) {
  const { size, disabled, onRoll, initialValue = 20, ariaLabel = 'Rolar dado de 20 faces', className = '' } = props;
  const [value, setValue] = useState(initialValue);
  const [rolling, setRolling] = useState(false);
  const rollingRef = useRef(false);
  const intervalRef = useRef(null);
  const timeoutRef = useRef(null);
  const onRollRef = useRef(onRoll);
  onRollRef.current = onRoll;
  const api = useRef({});

  useEffect(() => { _injetarD20Style(); }, []);
  useEffect(() => () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (timeoutRef.current)  clearTimeout(timeoutRef.current);
  }, []);

  api.current.roll = function(forcado) {
    if (rollingRef.current || disabled) return;
    rollingRef.current = true; setRolling(true);
    const reduz = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const assentar = () => {
      if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
      const v = typeof forcado === 'number' ? Math.max(1, Math.min(20, Math.round(forcado))) : (window.rolarFaces ? window.rolarFaces(20) : 1 + Math.floor(Math.random() * 20));
      setValue(v); setRolling(false); rollingRef.current = false;
      if (onRollRef.current) onRollRef.current(v);
    };
    if (reduz) { timeoutRef.current = setTimeout(assentar, 220); return; }
    intervalRef.current = setInterval(() => setValue(1 + Math.floor(Math.random() * 20)), 55);
    timeoutRef.current = setTimeout(assentar, 760);
  };

  React.useImperativeHandle(ref, () => ({
    roll: (f) => api.current.roll(f),
    isRolling: () => rollingRef.current,
  }), []);

  const crit = value === 1 ? 'fail' : value === 20 ? 'hit' : null;
  const numFill = crit === 'fail' ? '#F0997B' : crit === 'hit' ? '#FBE9B8' : 'var(--foreground, #E8DDC6)';
  const glow = crit === 'hit'
    ? 'drop-shadow(0 10px 18px rgba(233,210,150,0.40))'
    : crit === 'fail'
    ? 'drop-shadow(0 10px 18px rgba(184,71,47,0.38))'
    : 'drop-shadow(0 10px 18px rgba(201,164,78,0.22))';
  const haloBg = crit === 'hit'
    ? 'radial-gradient(circle, rgba(233,210,150,0.45), rgba(201,164,78,0) 70%)'
    : crit === 'fail'
    ? 'radial-gradient(circle, rgba(184,71,47,0.40), rgba(184,71,47,0) 70%)'
    : 'radial-gradient(circle, rgba(201,164,78,0.28), rgba(201,164,78,0) 68%)';
  const dim = typeof size === 'number' ? size + 'px' : (size || 'clamp(96px, 18vw, 150px)');

  return (
    <span className={'menestrel-ui ms-d20 ' + className}
      style={{ width: dim, height: dim }}>
      <button type="button" className="ms-d20-hit"
        onClick={() => api.current.roll()} disabled={disabled} aria-label={ariaLabel}>
        <span aria-hidden="true" className="ms-d20-halo" style={{ background: haloBg }} />
        <svg className={'ms-d20-svg' + (rolling ? ' is-rolling' : '')}
          viewBox="0 0 200 200" width="100%" height="100%" role="img" aria-hidden="true"
          style={{ filter: glow }}>
          <polygon points="100,18 29,59 100,62"   fill="rgba(233,210,150,0.40)" />
          <polygon points="100,18 171,59 100,62"  fill="rgba(201,164,78,0.32)" />
          <polygon points="29,59 29,141 62,130 100,62"    fill="rgba(184,134,46,0.30)" />
          <polygon points="171,59 171,141 138,130 100,62" fill="rgba(184,112,46,0.26)" />
          <polygon points="29,141 100,182 62,130"  fill="rgba(122,94,42,0.32)" />
          <polygon points="171,141 100,182 138,130" fill="rgba(60,44,18,0.36)" />
          <polygon points="100,182 62,130 138,130"  fill="rgba(184,112,46,0.22)" />
          <polygon points="100,62 62,130 138,130"   fill="rgba(40,30,14,0.34)" />
          <polygon points="100,18 60,42 92,44"      fill="rgba(255,248,230,0.22)" />
          <g fill="none" stroke="rgba(233,214,160,0.45)" strokeWidth="0.8" strokeLinejoin="round">
            <polygon points="100,18 171,59 171,141 100,182 29,141 29,59" />
            <path d="M100,18 L100,62 M29,59 L100,62 L171,59 M62,130 L138,130 M100,62 L62,130 M100,62 L138,130 M29,141 L62,130 M171,141 L138,130 M100,182 L62,130 M100,182 L138,130" />
          </g>
          <text x="100" y="104" textAnchor="middle" dominantBaseline="middle"
            fontFamily="var(--font-title)" fontWeight="700" fontSize="46"
            stroke="rgba(28,20,7,0.55)" strokeWidth="0.5" paintOrder="stroke"
            style={{ fill: numFill, transition: 'fill .25s' }}>
            {value}
          </text>
        </svg>
      </button>
    </span>
  );
});

/* ============================== DADO REAL (17/11/2026) ==============================
   Usuário: "Adicione no tabuleiro de batalha a opção para jogar usando dados
   reais. Apenas o mestre habilita essa função, a batalha toda funciona com
   dado real, ou dado virtual. A diferença é que ao clicar na rolagem, abrirá
   um modal pedindo para inserir o valor. E o próprio jogador informa o valor."

   O modo é da BATALHA (batalhas.dados_reais, só o Mestre grava) e chega a
   todo dado da luta por contexto: as duas telas (ConduzirBatalhaView e
   BatalhaJogadorView) fornecem, e o DadoOverlay e a iniciativa leem. Com ele
   ligado, o dado não sorteia: pede o número que caiu na mesa e assenta nele
   (roll(forcado)), e dali em diante o caminho é o de sempre — resultado,
   trava de "rolou, não rola de novo", gravação. O modo automático segue com
   dado virtual: quem joga ali é a mesa, não uma pessoa com um dado na mão. */
const DadosReaisCtx = React.createContext(false);
/* O dado do Mestre não anima (30/11/2026, usuário: "Tirar animação do dado
   para o mestre"). A tela do Mestre põe true; a do Jogador, nada. */
const DadoSemAnimacaoCtx = React.createContext(false);

/* O campo do número que caiu. `faces` 20 (ação) ou 10 (iniciativa). Enter
   informa; fora de 1..faces o botão apaga e a linha de erro diz o intervalo. */
/* `semBotao`: dentro de uma janela com rodapé (ModalDadoReal), o Informar mora
   no rodapé, e o campo só avisa o valor válido por onMudar. */
function ValorDoDadoReal({ faces, isEn, onInformar, desativado = false, semBotao = false, onMudar = null }) {
  const [txt, setTxt] = useState('');
  const inputRef = useRef(null);
  const n = Number(txt);
  const valido = txt !== '' && Number.isInteger(n) && n >= 1 && n <= faces;
  const fora = txt !== '' && !valido;
  useEffect(() => {
    const t = setTimeout(() => { if (inputRef.current) inputRef.current.focus(); }, 80);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => { if (onMudar) onMudar(valido ? n : null); /* eslint-disable-next-line */ }, [txt]);
  return (
    <form className={'dado-real' + (semBotao ? ' dado-real--so-campo' : '')}
      onSubmit={(e) => { e.preventDefault(); if (valido && !desativado) onInformar(n); }}>
      <label className="dado-real-campo">
        <span className="mn-rotulo">{isEn ? `What did the d${faces} show?` : `Quanto caiu no d${faces}?`}</span>
        <input ref={inputRef} type="text" inputMode="numeric" autoComplete="off" maxLength={2}
          value={txt} placeholder={`1–${faces}`} disabled={desativado}
          aria-invalid={fora || undefined}
          onChange={(e) => setTxt(e.target.value.replace(/\D/g, '').slice(0, 2))} />
      </label>
      {!semBotao && (
        <button type="submit" className="btn-primary" disabled={!valido || desativado}>
          {isEn ? 'Enter value' : 'Informar'}
        </button>
      )}
      {fora && (
        <p className="dado-real-erro" role="alert">
          {isEn ? `Enter a number from 1 to ${faces}.` : `Informe um número de 1 a ${faces}.`}
        </p>
      )}
    </form>
  );
}

/* A janela do d10 da iniciativa no dado real: quem clica em rolar (o jogador
   no preparo, o Mestre pelos inimigos ou por um jogador ausente) informa o
   número. Informar no rodapé, como toda confirmação de janela. */
/* A próxima resistência que ESTA tela rola: { alvo, pend } ou null. */
function proximaResistencia(participantes, ehMinha) {
  for (const p of (participantes || [])) {
    const l = resistenciasPendentes(p);
    if (l.length && ehMinha(p)) return { alvo: p, pend: l[0] };
  }
  return null;
}
// O Mestre rola pelas criaturas, e por quem está no automático ou ausente.
function resistenciaDoMestre(p) {
  return !!p && (quemRolaResistencia(p) === 'mestre' || !!p.auto || !!p.ausente);
}
// O d20 virtual da resistência de quem joga sozinho: 2d10, de novo no empate.
function somaAutomaticaDaResistencia(pend) {
  for (let k = 0; k < 20; k++) {
    const soma = 2 + Math.floor(Math.random() * RESIST_FACES) + Math.floor(Math.random() * RESIST_FACES);
    if (desfechoDaResistencia(soma, pend.alvo_resist) !== 'empate') return soma;
  }
  return 20;
}
function entradaLogAceitou(p, pend, rodada) {
  return { ...entradaLogResistencia(p, pend, null, 'falhou', rodada), aceitou: true, dados: null };
}
function textoResistenciaNaMesa(alvo, pend, soma, desfecho) {
  if (soma == null) {
    const q = typeof primeiroNome === 'function' ? primeiroNome(alvo.nome) : alvo.nome;
    return `${q} não resistiu a ${pend.nome} (não rolou)`;
  }
  const quem = typeof primeiroNome === 'function' ? primeiroNome(alvo.nome) : alvo.nome;
  return `${quem} ${desfecho === 'resistiu' ? 'resistiu' : 'não resistiu'} a ${pend.nome} (${pend.tipo === 'rm' ? 'RM' : 'RF'} · 2d10: ${soma}, precisava de mais de ${pend.alvo_resist})`;
}

/* ══ A JANELA DA RESISTÊNCIA (18/11/2026) ══════════════════════════════════
   "O alvo rola 2 dados de 10 faces, de uma só vez na tela" (usuário). Abre na
   tela de quem controla o alvo (quemRolaResistencia) e não fecha sem rolar:
   resistir é a regra, não uma escolha. Os dois d10 rolam juntos no 3D
   (Dado3D.rolarVarios); sem 3D, os dois 2D lado a lado. Com dado real, quem
   rola informa a soma que caiu na mesa. Empate: rola de novo. */
function RolagemResistencia({ alvo, pend, lang, ocupado = false, onResultado, onAceitar = null }) {
  const isEn = lang === 'en';
  const dadoReal = !!React.useContext(DadosReaisCtx);
  const semAnimacao = !!React.useContext(DadoSemAnimacaoCtx);   // o Mestre (30/11/2026)
  const [soma, setSoma] = useState(null);           // a soma, depois de rolar ou informar
  const [rolando, setRolando] = useState(false);
  const [digitado, setDigitado] = useState(null);   // dado real: o valor no campo
  const d1 = useRef(null), d2 = useRef(null);
  const prontoRef = useRef(null);
  const D10 = window.DadoD10;
  const desfecho = soma != null ? desfechoDaResistencia(soma, pend.alvo_resist) : null;
  const tipoTxt = pend.tipo === 'rm' ? (isEn ? 'Magic resistance' : 'Resistência mágica') : (isEn ? 'Physical resistance' : 'Resistência física');
  const rolar = async () => {
    if (rolando) return;
    const a = (window.rolarFaces ? window.rolarFaces(RESIST_FACES) : 1 + Math.floor(Math.random() * RESIST_FACES)), b = (window.rolarFaces ? window.rolarFaces(RESIST_FACES) : 1 + Math.floor(Math.random() * RESIST_FACES));
    if (semAnimacao) { setSoma(a + b); return; }
    setRolando(true); setSoma(null);
    const D3 = window.Dado3D;
    if (D3 && D3.disponivel() && D3.rolarVarios) {
      const r = await D3.rolarVarios({ valores: [a, b], faces: RESIST_FACES });
      if (r) { setSoma(a + b); setRolando(false); return; }
    }
    if (d1.current && d2.current) {
      let n = 0;
      prontoRef.current = () => { n += 1; if (n === 2) { prontoRef.current = null; setSoma(a + b); setRolando(false); } };
      d1.current.roll(a); d2.current.roll(b);
      return;
    }
    setSoma(a + b); setRolando(false);
  };
  const aoConfirmar = () => {
    if (ocupado || rolando) return;
    if (desfecho === 'empate') { setSoma(null); setDigitado(null); return; }
    if (desfecho) { onResultado(soma, desfecho); return; }
    if (dadoReal) { if (digitado != null) setSoma(digitado); return; }
    rolar();
  };
  const ROT = { resistiu: isEn ? 'Resisted' : 'Resistiu', falhou: isEn ? 'Did not resist' : 'Não resistiu',
    empate: isEn ? 'Tie — roll again' : 'Empate — role de novo' };
  const confirmLabel = desfecho === 'empate' ? (isEn ? 'Roll again' : 'Rolar de novo')
    : desfecho ? (isEn ? 'Continue' : 'Concluir')
    : dadoReal ? (isEn ? 'Enter value' : 'Informar') : (isEn ? 'Roll 2d10' : 'Rolar 2d10');
  return (
    <ModalShell lang={lang} size="sm" extraClass="modal-resistencia"
      title={<>{tipoTxt} · {alvo.nome}</>}
      onClose={null}
      /* "Se não quiser rolar, o efeito é aplicado" (18/11/2026). */
      {...(onAceitar && soma == null && !rolando ? {
        onCancel: () => { if (!ocupado) onAceitar(); },
        cancelLabel: isEn ? 'Do not resist' : 'Não resistir',
        cancelDisabled: ocupado,
      } : {})}
      onConfirm={aoConfirmar}
      confirmLabel={confirmLabel}
      confirmDisabled={ocupado || rolando || (dadoReal && !desfecho && digitado == null)}>
      <p className="acao-efeito-texto">
        {isEn
          ? <>{pend.nome}{pend.autor_nome ? ` from ${pend.autor_nome}` : ''}. Roll 2d10: above <strong>{pend.alvo_resist}</strong> resists.</>
          : <>{pend.nome}{pend.autor_nome ? `, de ${pend.autor_nome}` : ''}. Role 2d10: acima de <strong>{pend.alvo_resist}</strong>, resiste.</>}
      </p>
      <div className="mn-passe resistencia-passe">
        <div className="mn-celula"><span className="mn-rotulo">{isEn ? 'Attack strength' : 'Força de ataque'}</span><span className="mn-celula-valor">{pend.forca_ataque}</span></div>
        <div className="mn-celula"><span className="mn-rotulo">{pend.tipo === 'rm' ? 'RM' : 'RF'}</span><span className="mn-celula-valor">{pend.forca_defesa}</span></div>
        <div className="mn-celula"><span className="mn-rotulo">{isEn ? 'Total' : 'Soma'}</span><span className="mn-celula-valor">{soma != null ? soma : '—'}</span></div>
      </div>
      {dadoReal ? (
        soma == null && <ValorDoDadoReal faces={20} isEn={isEn} semBotao onMudar={setDigitado} desativado={ocupado}
          onInformar={(v) => setSoma(v)} />
      ) : (
        D10 && !(window.Dado3D && window.Dado3D.disponivel()) && (
          /* inert: o clique no dado 2D sortearia por conta própria. */
          <span className="resistencia-dados" inert>
            <D10 ref={d1} size={88} initialValue={10} onRoll={() => prontoRef.current && prontoRef.current()} />
            <D10 ref={d2} size={88} initialValue={10} onRoll={() => prontoRef.current && prontoRef.current()} />
          </span>
        )
      )}
      {desfecho && <p className={'resistencia-desfecho is-' + desfecho} role="status">{ROT[desfecho]}</p>}
    </ModalShell>
  );
}

function ModalDadoReal({ faces = 10, titulo, lang, onInformar, onClose, ocupado = false }) {
  const isEn = lang === 'en';
  const [valor, setValor] = useState(null);
  return (
    <ModalShell lang={lang} size="sm" extraClass="modal-dado-real" title={titulo}
      onClose={ocupado ? null : onClose} onCancel={onClose} cancelDisabled={ocupado}
      onConfirm={() => { if (valor != null && !ocupado) onInformar(valor); }}
      confirmLabel={isEn ? 'Enter value' : 'Informar'} confirmDisabled={valor == null || ocupado}>
      <ValorDoDadoReal faces={faces} isEn={isEn} semBotao onMudar={setValor} desativado={ocupado}
        onInformar={(v) => { if (!ocupado) onInformar(v); }} />
    </ModalShell>
  );
}

/* ============================== DadoOverlay — overlay fiel ao RolagemD20Overlay da ficha ============================== */
/*
   Props:
     titulo       — ex: "Espada Curta → Orc Soldado"
     subtitulo    — ex: "Coluna de Ação: 1" (opcional)
     coluna       — número para resolverAcao (null = modo resistência, sem resolução automática)
     lang
     onFechar()
     onConfirmar({ valor, resultado }) — resultado = objeto resolverAcao ou null
     isCritico / tipoCritico / msgCritico — segundo dado de crítico
*/
function DadoOverlay({ titulo, subtitulo, coluna, alvoResist, semCard, lang, onFechar, onConfirmar, onRolou,
                       isCritico, tipoCritico, msgCritico, dadoVirtual = false }) {
  const isEn = lang === 'en';
  const tb = tBat(lang); // i18n-sync (Fase 3.3)
  const [resultado, setResultado] = useState(null);
  const dadoRef = useRef(null);
  const jaRolou = useRef(false);
  // Dado real (17/11/2026): a batalha em dado real e quem rola é uma pessoa.
  const dadoReal = !!React.useContext(DadosReaisCtx) && !dadoVirtual;
  const semAnimacao = !!React.useContext(DadoSemAnimacaoCtx);
  const [informado, setInformado] = useState(false);
  const [valorReal, setValorReal] = useState(null);
  /* O DADO DO CRÍTICO É NO CLIQUE (17/11/2026, usuário: "Rolar novamente,
     quando o resultado é crítico, não é uma escolha. É consequência. Mas o
     jogador deve clicar para rolar"). A janela abre parada, com o botão de
     rolar como única saída: sem Cancelar e sem Esc. O modo automático
     (dadoVirtual) segue rolando sozinho. */
  const esperaClique = !!isCritico && !dadoReal && !dadoVirtual;
  const [iniciado, setIniciado] = useState(false);
  const rolarCritico = () => {
    if (jaRolou.current || !dadoRef.current) return;
    jaRolou.current = true;
    setIniciado(true);
    dadoRef.current.roll();
  };
  const informarReal = (v) => {
    if (jaRolou.current || !dadoRef.current || v == null) return;
    jaRolou.current = true;
    setInformado(true);
    dadoRef.current.roll(v);
  };

  // Trava scroll + Escape. Escape só fecha ANTES do dado assentar (resultado
  // ainda null) — depois que existe um resultado, a única saída é
  // "Confirmar". Sem essa trava, dava pra usar Escape como um "rolar de
  // novo" disfarçado: fechar o overlay sem confirmar deixa d20/d20Critico
  // null no AcaoPanel, o que reabilita o botão que abre este mesmo overlay
  // pra um novo sorteio — repetível até sair um número que agrade.
  useEffect(() => {
    // Dado real: informado o número, o Escape também já não fecha (o dado
    // está assentando nele, e fechar ali descartaria o valor).
    const onKey = (e) => { if (e.key === 'Escape' && !resultado && !informado && !isCritico) onFechar(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onFechar, resultado, informado, isCritico]);

  // Rola sozinho ao abrir — no dado real, não: espera o número da mesa.
  useEffect(() => {
    if (dadoReal || esperaClique) return undefined;
    const t = setTimeout(() => {
      if (dadoRef.current && !jaRolou.current) { jaRolou.current = true; dadoRef.current.roll(); }
    }, 260);
    return () => clearTimeout(t);
  }, []);

  function aoRolar(d20) {
    const res = (coluna != null && typeof resolverAcao === 'function')
      ? resolverAcao(coluna, d20)
      : null;
    setResultado({ d20, res });
    // Salva NO ATO (31/08/2026). Antes o valor só subia pro AcaoPanel no
    // Confirmar, e entre o dado assentar e o clique havia uma janela em que
    // `d20` ainda era null: temRolagemPendente era false, nada travava, e
    // sair dali (trocar de token, fechar o menu) descartava a rolagem — dava
    // pra rolar de novo a mesma ação. Reportando aqui, a trava liga no mesmo
    // instante em que o resultado existe.
    if (onRolou) onRolou({ valor: d20, resultado: res });
  }

  // Sem "rolar de novo" aqui de propósito: o dado assenta uma única vez por
  // abertura do overlay (regra "rolou, não rola de novo" — ver
  // dadoPrimarioTravado/dadoCriticoTravado em AcaoPanel, que são quem
  // decide SE este overlay pode reabrir). Botões abaixo ficam só
  // Confirmar (ou Concluir, no caminho sem onConfirmar).

  const corRes = resultado && resultado.res ? resultado.res.cor : 'var(--gold, #C9A44E)';
  const nomeRes = resultado && resultado.res ? (isEn ? resultado.res.en : resultado.res.pt) : null;

  // Linha de detalhe do resultado (dano, miss, crítico)
  let detalheRes = null;
  if (resultado && resultado.res) {
    const r = resultado.res;
    if (r.erra) {
      detalheRes = tb.errou;
    } else {
      detalheRes = `${Math.round(r.dano * 100)}% ${tb.dano2}`;
    }
    if (r.autodano) detalheRes += tb.autoDano;
    if (r.critico)  detalheRes += tb.critico;
  }

  // "Crítico" no sucesso e "Falha Crítica" na falha (17/11/2026, usuário).
  // EM SÉRIE (mesmo dia: "duas falhas críticas seguidas vira uma catástrofe,
  // dois críticos seguidos vira épico. É apenas texto para mostrar"): se o dado
  // do crítico cai de novo no mesmo tipo — o Absurdo depois do crítico, a
  // Falha Crítica depois da falha —, o nome muda. A regra não muda.
  const rCrit = isCritico && resultado && resultado.res;
  const emSerie = !!rCrit && (tipoCritico === 'alvo' ? (!!rCrit.critico && rCrit.codigo !== 'FC') : rCrit.codigo === 'FC');
  const labelCriticoTipo = isCritico
    ? (tipoCritico === 'alvo'
        ? (emSerie ? (isEn ? 'Epic' : 'Épico') : (isEn ? 'Critical' : 'Crítico'))
        : (emSerie ? (isEn ? 'Catastrophe' : 'Catástrofe') : (isEn ? 'Critical Failure' : 'Falha Crítica')))
    : null;

  /* PORTAL obrigatório (30/08/2026): o AcaoPanel agora vive dentro do
     .batalha-token-menu, que tem `transform: translateX(-50%)`. Um ancestral
     transformado vira o BLOCO CONTENTOR de descendentes `position: fixed` —
     então o `inset: 0` deste backdrop passava a valer para a caixa do modal,
     não para a viewport, e o `overflow: auto` do modal ainda cortava o resto.
     O dado ficava espremido num retângulo de 680px. Saindo por portal para
     .menestrel-ui (mesmo alvo do PortalTooltip), o fixed volta a ser da tela
     inteira. */
  return ReactDOM.createPortal((
    <div
      className="menestrel-ui dado-overlay-backdrop"
      role="dialog" aria-modal="true"
      aria-label={(tb.rolagem) + titulo}
    >
      {/* OS TEXTOS SÓ DEPOIS QUE O DADO PARA (17/11/2026, usuário): enquanto ele
          rola, a janela mostra só o dado. No dado real, antes de informar, o
          título e o campo ficam à vista (é preciso saber o que se rola). */}
      <div className={'dado-overlay-inner' + (!resultado && ((!dadoReal && !esperaClique) || informado || iniciado) ? ' is-rolando' : '')}>
        {/* Cabeçalho */}
        <div>
          <div className="dado-overlay-head">
            {isCritico && labelCriticoTipo ? labelCriticoTipo : titulo}
          </div>
          {subtitulo && <div className="dado-overlay-sub">{subtitulo}</div>}
        </div>

        {/* Dado icosaedro. No dado real ele não responde ao clique (inert: o
            clique sortearia) — só assenta no número informado. */}
        <span className="dado-overlay-dado" inert={dadoReal ? true : undefined}>
          <DadoD20Bat
            ref={dadoRef}
            size="clamp(150px, 42vw, 208px)"
            ariaLabel={(tb.rolandoDadoPara) + titulo}
            instantaneo={semAnimacao}
            onRoll={aoRolar}
            disabled={!!resultado}
          />
        </span>
        {dadoReal && !resultado && (
          <ValorDoDadoReal faces={20} isEn={isEn} desativado={informado} semBotao
            onMudar={setValorReal} onInformar={informarReal} />
        )}

        {/* Card de resultado */}
        <div aria-live="polite" className={'dado-overlay-result-wrap' + (resultado ? ' visible' : '')}>
          {resultado && (
            <div className={'dado-overlay-result-card' + (!semCard && nomeRes ? ' com-card' : '')}>
              {nomeRes && (
                <div className="dado-overlay-result-nome" style={{ color: corRes }}>
                  {nomeRes}
                </div>
              )}
              {detalheRes && !semCard && (
                <div className="dado-overlay-result-detalhe">{detalheRes}</div>
              )}
              {msgCritico && (
                <div className="dado-overlay-result-critico-msg">{msgCritico}</div>
              )}
              {resultado && !resultado.res && resultado.d20 != null && (
                <div className="dado-overlay-resist-nome"
                  style={{ color: resultado.d20 > alvoResist ? 'var(--gold, #C9A44E)' : 'var(--ember-bright, #B8472F)' }}>
                  {resultado.d20 > alvoResist
                    ? (tb.sucesso)
                    : (resultado.d20 === alvoResist
                      ? (tb.empate)
                      : (tb.fracasso))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Botões */}
        <div className="dado-overlay-btns">
          {/* Dado real: antes de informar dá para desistir (o virtual nem
              chega a ter esse momento — já abre rolando). */}
          {dadoReal && !resultado && (
            <>
              {!isCritico && (
                <button type="button" className="btn-ghost" onClick={onFechar} disabled={informado}>
                  {isEn ? 'Cancel' : 'Cancelar'}
                </button>
              )}
              <button type="button" className="btn-primary" disabled={valorReal == null || informado}
                onClick={() => informarReal(valorReal)}>
                {isEn ? 'Enter value' : 'Informar'}
              </button>
            </>
          )}
          {esperaClique && !resultado && (
            <button type="button" className="btn-primary" onClick={rolarCritico} disabled={iniciado}>
              <i className="ti ti-icosahedron" aria-hidden="true" /> {isEn ? 'Roll again' : 'Rolar novamente'}
            </button>
          )}
          {onConfirmar && !(dadoReal && !resultado) && !(esperaClique && !resultado) && (
            <button type="button" className="btn-primary"
              disabled={!resultado}
              onClick={() => resultado && onConfirmar({ valor: resultado.d20, resultado: resultado.res })}>
              {tb.confirmar}
            </button>
          )}
          {!onConfirmar && !(dadoReal && !resultado) && !(esperaClique && !resultado) && (
            <button type="button" className="btn-primary" onClick={onFechar}>
              {tb.concluir}
            </button>
          )}
        </div>
      </div>
    </div>
  ), document.querySelector('.menestrel-ui') || document.body);
}

/* ── Seletor de nível da magia em BARRA (14/09/2026) ─────────────────
   "Coloque um seletor de nível em barra, 1,3,5,7,9 quando existir, mudando a
   cor da linha de verde no 1, amarelo no 5 e 9 no vermelho." Substitui o
   dropdown "Nível" das abas Magia e Apoio, e o "· nível N" que ia no nome da
   magia. Sem o "N de karma" ao lado desde 14/09/2026 (pedido do usuário).
   Só os níveis que o combatente alcança nesta magia (`niveis`); a
   linha enche até o escolhido, na cor dele. Com um nível só, a barra fica
   como indicação — não há outro para escolher. */
const COR_NIVEL_MAGIA = { 1: '#4caf50', 3: '#9cc23a', 5: '#e6c229', 7: '#e68a2e', 9: '#d9534f' };
function corDoNivelMagia(n) { return COR_NIVEL_MAGIA[n] || COR_NIVEL_MAGIA[1]; }

function NivelMagiaBarra({ niveis, valor, onChange, disabled, isEn }) {
  const lista = (Array.isArray(niveis) ? niveis : []).filter((n) => Number.isFinite(Number(n))).map(Number);
  if (lista.length === 0) return null;
  const atual = lista.includes(Number(valor)) ? Number(valor) : lista[lista.length - 1];
  const idx = lista.indexOf(atual);
  const pct = lista.length > 1 ? (idx / (lista.length - 1)) * 100 : 100;
  const cor = corDoNivelMagia(atual);
  const rotulo = isEn ? 'Level' : 'Nível';
  return (
    <div className="nivel-barra" role="radiogroup" aria-label={rotulo} style={{ '--nivel-cor': cor }}>
      <div className="nivel-barra-pontos">
        <div className="nivel-barra-trilho" aria-hidden="true">
          <div className="nivel-barra-cheio" style={{ width: pct + '%' }} />
        </div>
        {lista.map((n) => {
          const on = n === atual;
          const alcancado = lista.indexOf(n) <= idx;
          return (
            <button key={n} type="button" role="radio" aria-checked={on} data-nivel={n}
              className={'nivel-barra-ponto' + (on ? ' on' : '') + (alcancado ? ' alcancado' : '')}
              disabled={disabled || lista.length === 1}
              aria-label={`${rotulo} ${n}`}
              onClick={() => { if (!on && onChange) onChange(n); }}>
              {n}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* O KARMA DA COLUNA (07/11/2026): quanto o evocador põe na coluna de ataque
   da magia de dano. Sem teto de regra — o teto é o karma que ele tem depois
   de pagar o nível. A linha de baixo diz o total, porque é o total que sai. */
function KarmaColunaCampo({ valor, max, custoNivel, karmaAtual, travado, pago, onChange, isEn }) {
  const _Step = (typeof QuantidadeStepper === 'function') ? QuantidadeStepper : window.QuantidadeStepper;
  return (
    <div className="karma-coluna">
      <span className="karma-coluna-rotulo">{isEn ? 'Karma on the column' : 'Karma na coluna'}</span>
      {_Step && (
        <_Step value={valor} min={0} max={Math.max(0, max)} disabled={travado}
          onChange={onChange} label={isEn ? 'Karma on the column' : 'Karma na coluna'} />
      )}
      {!travado && max > 0 && valor < max && (
        <button type="button" className="karma-coluna-max" onClick={() => onChange(max)}>
          {isEn ? 'All' : 'Tudo'}
        </button>
      )}
      {/* A conta "Gasta N de karma (…) · você tem N" saiu (30/11/2026, usuário:
          "Remova o texto"): o passe já mostra o karma. Fica só o aviso da largada. */}
      {pago && (
        <span className="karma-coluna-conta">
          {isEn ? `Column ${valor}, paid when casting began.` : `Coluna ${valor}, paga na largada.`}
        </span>
      )}
    </div>
  );
}

/* SelectPill mora em 01-core/select-pill.jsx desde 25/09/2026 — uma peça só
   para o sistema inteiro, com a pele do seletor de data. */

/* ============================== QuantityStepper — seletor de quantidade, mesmo visual do SelectPill ============================== */
/*
   Drop-in replacement para <input type="number">. Mesmo pill (fundo escuro
   translúcido, borda-radius 999, altura 40) do SelectPill, mas com botões
   de incrementar/decrementar em vez de dropdown — usado como padrão pra
   qualquer seletor de quantidade no painel de Ação (ex.: aba Item).
   Props: value, onChange(value), min?, max?, step?, disabled?, label?
*/
function QuantityStepper({ value, onChange, min = 1, max = Infinity, step = 1, disabled, label }) {
  const clamp = (v) => Math.max(min, Math.min(max, v));
  const dec = () => { if (disabled) return; const v = clamp((Number(value) || 0) - step); if (v !== value) onChange(v); };
  const inc = () => { if (disabled) return; const v = clamp((Number(value) || 0) + step); if (v !== value) onChange(v); };

  // pillStyle e btnStyle migrados para index.css (.qty-stepper-pill, .qty-stepper-btn)

  return (
    <div className="motor-field">
      {label && <span>{label}</span>}
      {/* O pill próprio saiu em 17/09/2026: o desenho do sistema é um só, e
          mora em 01-core (QuantidadeStepper). Esta função continua existindo
          pela ASSINATURA — dezenas de chamadas passam min/max/step/label —,
          mas o que ela desenha agora é o mesmo de todo o resto. */}
      <QuantidadeStepper
        value={value} onChange={onChange}
        min={min} max={max === Infinity ? undefined : max} step={step}
        disabled={disabled} label={label}
      />
    </div>
  );
}

/* ============================== Painel "Ação" (Fase 5c) ============================== */
/* Tabs: Arma | Magia. Técnica vive como sub-select dentro de Arma     */
/* (modificador anexado ao golpe), filtrada por grupo_armas.           */
/* Magia ignora defesa: coluna = nível efetivo do conjurador.          */
/* `rolagemSalva` / `onRolagemSalvaChange`: a rolagem feita e não aplicada é
   PERSISTIDA (batalhas.rolagem_pendente), não guardada só aqui. O d20 morava
   no estado deste componente, então qualquer desmontagem o descartava —
   trocar de menu, fechar o modal ou fechar o navegador devolvia o combatente
   ao "pode rolar de novo", e a regra "rolou, não rola de novo" não tinha onde
   se apoiar. Semeando o estado a partir do banco, o resultado atravessa
   reload e troca de tela.

   ONDE fica persistida depende de quem conduz, e o painel não precisa saber:
   o Mestre escreve a coluna batalhas.rolagem_pendente (ele tem UPDATE direto
   na tabela e age por um combatente de cada vez); o Jogador escreve
   participantes[].rolagem_pendente do PRÓPRIO PJ, porque só alcança a tabela
   pela RPC atualizar_batalha_jogador, que recebe participantes/log/rodada e
   não a coluna. Os dois entregam o mesmo objeto por `rolagemSalva`. */
/* `alvoInicialId` / `abaInicial` (12/09/2026): o painel pode nascer já
   apontado para um inimigo — quem clica no avatar dele no tabuleiro escolhe
   "atacar com arma/magia" ali mesmo, e o painel abre na aba certa com o alvo
   marcado. Ausentes, o painel abre como sempre. */
function AcaoPanel({ ator, participantes, catalogos, lang, visibilidade, onAplicar, onAplicarTeste, onAplicarItem, onAplicarApoio, onCancel, onRolagemPendenteChange, rolagemSalva, onRolagemSalvaChange, abrirTip, fecharTip, alvoInicialId, abaInicial, abaUnica = null, auto = null, onAutoFalhou = null, escopo = null }) {
  // Só vale a rolagem DESTE ator: a linha é da batalha, não do participante.
  const salva = (rolagemSalva && ator
    && rolagemSalva.ator && rolagemSalva.ator.tipo === ator.tipo
    && String(rolagemSalva.ator.ref_id) === String(ator.ref_id)) ? rolagemSalva : null;
  const isEn = lang === 'en';
  const tb = tBat(lang); // i18n-sync (Fase 3.3)

  // Listas pré-computadas
  const armas    = useMemo(() => ataquesDoAtor(ator, catalogos), [ator, catalogos]);
  // Pelo card (escopo, ver apoioNoEscopo): o próprio não ataca, o do aliado só apoia.
  const magias   = useMemo(() => (escopo ? [] : magiasOfensivasDoAtor(ator, catalogos)), [ator, catalogos, escopo]);
  const tecnicas = useMemo(() => tecnicasDoAtor(ator, catalogos).filter((t) => tecnicaNoEscopo(t, escopo)), [ator, catalogos, escopo]);
  // Todos que podem ser alvo; `alvos` é o que sobra depois da provocação
  // (Provocar, 14/09/2026) e é o que Arma, Magia e Técnica oferecem. A aba
  // Apoio parte de `alvosTodos`: curar ou acelerar não é atacar.
  const alvosTodos = useMemo(() => participantes.filter(
    (p) => podeSerAtacado(p) && !mesmoParticipante(p, ator)
  ), [participantes, ator]);
  const alvos = useMemo(
    () => alvosSobProvocacao(ator, alvosTodos, participantes),
    [ator, alvosTodos, participantes]
  );
  const provocador = provocadorDe(ator, participantes);
  // Magias que alteram velocidade (01/09/2026). A aba Apoio só existe quando
  // esta lista não é vazia.
  const magiasApoio = useMemo(() => magiasDeApoioDoAtor(ator, catalogos).filter((m) => apoioNoEscopo(m, escopo)), [ator, catalogos, escopo]);
  const temApoio = magiasApoio.length > 0;
  /* EVOCAÇÃO PRONTA (13/09/2026). "O lamarc usou meteoros, e depois de 5
     rodadas não subiu o log do dano da magia na sua vez." Na vez em que a
     contagem zera, o painel abre JÁ na magia, no nível e no alvo da largada —
     antes abria em Arma, e qualquer outra ação derrubava a evocação calada. */
  const evProntaKey = evocacaoPronta(ator) ? ator.evocando.magia_key : null;
  const evMagiaIdx = evProntaKey ? magias.findIndex((m) => m.key === evProntaKey) : -1;
  const evApoioIdx = evProntaKey ? magiasApoio.findIndex((m) => m.key === evProntaKey) : -1;
  const evNivel = evProntaKey && Number.isFinite(ator.evocando.nivel) ? ator.evocando.nivel : null;

  // Tabs disponíveis: Arma sempre; Magia só se PJ é conjurador com magias ofensivas
  /* `ator.tipo === 'pj'` saiu em 12/09/2026: criatura conjura. A lista já
     resolve a diferença (magiasConhecidasDoAtor), então a única condição que
     resta é ter magia. A aba Apoio nunca teve a trava — só a Magia tinha. */
  const podeMagia = magias.length > 0;

  // ── Habilidade / Resistência: usam sempre o ATOR (lutador da vez), sem
  // seletor de testador (decisão de produto — diferente do antigo TestePanel). ──
  const isPJ = ator && ator.tipo === 'pj';
  const pj = (isPJ && catalogos && catalogos.pjById) ? catalogos.pjById[ator.ref_id] : null;
  const ficha = useMemo(() => {
    if (!isPJ || !pj) return null;
    // Condições do SNAPSHOT do ator (evoluem em combate — itens etc.), com
    // fallback pro estado_atual em snapshots legados. Regra confirmada:
    // "as condições devem ser alteradas conforme a luta avança" — habilidade,
    // técnica e RF/RM refletem o valor ATUAL da batalha, não o pré-batalha.
    return (typeof calcularFicha === 'function')
      ? calcularFicha(pj, catalogos.catalogoBySlug, (ator && ator.condicoes) || pj.estado_atual?.condicoes, undefined, ator && ator.subraca) : null;
  }, [isPJ, pj, catalogos, ator]);
  const atributosFicha = (ficha && ficha.atributos) || {};
  const habilidadesAtorTodas = useMemo(() => {
    // Criatura (13/09/2026): nível = estágio, total = nível + ajuste.
    if (ator && ator.tipo === 'criatura') return habilidadesDeCriatura(ator, catalogos);
    if (!isPJ || !pj || !pj.habilidades) return [];
    const habsByKey = (catalogos && catalogos.habilidadesByKey) || {};
    const habsDb    = (catalogos && catalogos.habilidadesDb)    || [];
    const bonusObj  = (typeof calcBonusHabilidadesRacaReino === 'function')
      ? calcBonusHabilidadesRacaReino(pj.raca, pj.reino, habsDb) : {};
    const lista = [];
    // A armadura vestida, para o grau a mais da restrição (30/10/2026).
    const classeArm = (typeof classeDaArmaduraVestida === 'function')
      ? classeDaArmaduraVestida(pj.inventario?.itens, catalogos && catalogos.catalogoBySlug) : null;
    Object.entries(pj.habilidades).forEach(([key, qtd]) => {
      const h = habsByKey[key];
      if (!h) return;
      // "N" sem compra não se usa: nem entra na lista (30/10/2026).
      if (typeof bloqueioDaHabilidade === 'function' && bloqueioDaHabilidade(h, qtd)) return;
      const total = (typeof totalHabilidadeComCondicoes === 'function')
        ? totalHabilidadeComCondicoes(key, pj.habilidades, atributosFicha, bonusObj, habsByKey,
          { ...((ator && ator.condicoes) || pj.estado_atual?.condicoes || {}), pesado: (ator && ator.carga_pct) || 0 })
        : (typeof totalHabilidade === 'function' ? totalHabilidade(key, pj.habilidades, atributosFicha, bonusObj, habsByKey) : null);
      // grupo: magia de dificuldade pode mirar o GRUPO inteiro (Conhecimento → Profissional).
      lista.push({ key, nome: h.nome, grupo: h.grupo, qtd: qtd || 0, total, ajuste: h.ajuste, descricao: h.descricao,
        passos_armadura: (typeof passosDaArmaduraNaHabilidade === 'function') ? passosDaArmaduraNaHabilidade(h, classeArm) : 0 });
    });
    return lista.sort((a, b) => (a.nome || '').localeCompare(b.nome || ''));
  }, [isPJ, pj, catalogos, atributosFicha, ator]);
  // Preso (30/11/2026): a aba Habilidade oferece só o Escapar.
  const habilidadesAtor = useMemo(() => (estaPreso(ator)
    ? habilidadesAtorTodas.filter(ehHabilidadeEscapar) : habilidadesAtorTodas), [habilidadesAtorTodas, ator]);

  const semHab = habilidadesAtor.length === 0;
  const semTecTeste = tecnicas.length === 0;   // tecnicas (todas do ator) já existe abaixo

  // ── Tab ITEM — consumíveis do inventário REAL do ator (lido de
  // catalogos.pjById, que ConduzirBatalhaView já carrega com select('*') ao
  // ativar a batalha — sem prop/query nova). Mesmo critério de "consumível"
  // que 07-inventario/inventario.jsx usa: grupo==='Consumíveis' ou tipo==='L'.
  // Agrupado por slug (soma quantidade) pra cobrir o caso defensivo de mais
  // de uma instância empilhável do mesmo item — no inventário real elas já
  // costumam vir fundidas num card só, mas o snapshot de batalha não pode
  // assumir isso. Cada entrada guarda o instanceId da PRIMEIRA instância
  // encontrada (suficiente: usar/consumir desconta nela e o resto da pilha,
  // se houver, continua intacto pro próximo uso).
  //
  // ehContainer (sourced from 01-core/inventario-helpers.jsx, same window.X
  // bridge as EFEITO_CONDICAO_MAP) exclui RECIPIENTES (ex.: Cantil) do
  // filtro. cat.tipo==='L' sozinho não basta como critério de "consumível
  // líquido": um recipiente pode TER tipo:'L' só pra indicar que aceita
  // conteúdo líquido (ver recipienteAceitaSlug em inventario.jsx), sem ser
  // ele próprio algo bebível/usável — a marca real de container é
  // cat.armazena>0 (capacidade), checada por ehContainer.
  const itensConsumiveisAtor = useMemo(() => itensDeCombateDoAtor(ator, catalogos), [isPJ, pj, catalogos]);
  const semItem = !isPJ || itensConsumiveisAtor.length === 0;

  // A aba também vem da rolagem salva: reabrir em outra aba mostraria o painel
  // limpo com a rolagem pendente escondida.
  /* UMA AÇÃO POR MODAL (08/11/2026, usuário: "como já temos os botões do lado
     direito, ao clicar deve abrir um modal apenas com a ação escolhida"). Com
     `abaUnica`, a barra de abas some e o painel fica na ação do botão. A
     rolagem salva e a evocação pronta continuam mandando: são compromissos
     já pagos, e escondê-los atrás de outra aba os perderia. */
  /* SÓ MAGIA SEM DANO CONTRA O INIMIGO (29/11/2026, Aura Divina do Galadar):
     aberto em Magia por quem não tem magia de ataque, o painel começa no fluxo
     de apoio, já na primeira magia que mira inimigo — não num seletor vazio. */
  const idxApoioInimigo = magiasApoio.findIndex((m) => m.alvo === 'inimigo');
  const magiaSoDeApoio = !podeMagia && idxApoioInimigo >= 0 && (abaUnica === 'magia' || abaInicial === 'magia');
  const [tab, setTab] = useState(
    (salva && salva.tab)
    || (evMagiaIdx >= 0 ? 'magia' : (evApoioIdx >= 0 ? 'apoio' : null))
    || (magiaSoDeApoio ? 'apoio' : null)
    || abaUnica
    || ((abaInicial === 'arma' && armas.length > 0) || (abaInicial === 'magia' && podeMagia)
      /* Os botões nomeados do painel da mesa (23/10/2026) abrem direto na aba. */
      || (abaInicial === 'item' && !semItem) || abaInicial === 'habilidade' || abaInicial === 'tecnica_teste'
      ? abaInicial : null)
    || (armas.length > 0 ? 'arma' : (podeMagia ? 'magia' : (!semItem ? 'item' : 'habilidade')))
  );

  /* ESCOLHAS DA ROLAGEM SALVA (13/09/2026). A rolagem guardava aba e dado,
     mas não O QUE foi rolado: ao reabrir, cada seletor voltava ao primeiro da
     lista. O Galadar rolou Desviar e o painel reabriu em Imprevisibilidade
     (Único, já gasta) — Aplicar desabilitado, seletor travado pela rolagem,
     menu travado. `sel` guarda as escolhas no momento da rolagem. */
  const selSalva = (salva && salva.sel) || {};
  const idxSalvo = (v, padrao) => (Number.isInteger(v) && v >= 0 ? v : padrao);

  // Estado por tab
  const [armaIdx, setArmaIdx]   = useState(idxSalvo(selSalva.armaIdx, 0));
  // -1 = sem técnica. Desde 14/09/2026 a aba Arma não escolhe técnica; uma
  // rolagem salva antiga com técnica não a ressuscita escondida.
  const [tecIdx,  setTecIdx]    = useState(-1);
  const [magiaIdx, setMagiaIdx] = useState(idxSalvo(selSalva.magiaIdx, evMagiaIdx >= 0 ? evMagiaIdx : 0));
  /* O ALVO É QUEM, NÃO A POSIÇÃO (14/11/2026, auditoria item 26). Guardava o
     índice em `alvos`: quando alguém antes dele na lista caía ou saía, o mesmo
     índice passava a apontar para o vizinho, e o golpe ia para outra pessoa.
     Agora guarda o inst_id e a posição sai dele a cada render. Sem escolha
     (null), vale o primeiro da lista, como antes; o escolhido que sumiu deixa
     a mira vazia (-1) em vez de pular para outro. `setAlvoIdx` continua
     recebendo um índice, para os seletores não mudarem. */
  const [alvoSelId, setAlvoSelId] = useState(() => {
    const id = selSalva.alvoId || alvoInicialId
      || (evMagiaIdx >= 0 ? (ator.evocando.alvos || [])[0] : null);
    return id && alvos.some((p) => p.inst_id === id) ? id : null;
  });
  const alvoIdx = alvoSelId ? alvos.findIndex((p) => p.inst_id === alvoSelId) : 0;
  const setAlvoIdx = (k) => setAlvoSelId(alvos[k] ? alvos[k].inst_id : null);
  const [apoioIdx, setApoioIdx] = useState(idxSalvo(selSalva.apoioIdx, evApoioIdx >= 0 ? evApoioIdx : (magiaSoDeApoio ? idxApoioInimigo : 0)));
  const [alvoApoioIdx, setAlvoApoioIdx] = useState(idxSalvo(selSalva.alvoApoioIdx, 0));
  // Golpe Giratório: inst_ids dos alvos ALÉM do principal. Fica na aba Arma
  // e não reusa tecAliados de propósito — aquele é do seletor da técnica, é
  // de ALIADOS, e compartilhar estado entre os dois seletores já foi bug.
  const [alvosExtras, setAlvosExtras] = useState(Array.isArray(selSalva.alvosExtras) ? selSalva.alvosExtras : []);
  const [d20, setD20] = useState(salva ? salva.d20 : null);
  // Segundo dado: só pedido quando primeiro resultado é FC (q=0, verde) ou A (q=7, cinza).
  // FC → autodano crítico no atacante; A → crítico devastador no alvo.
  const [d20Critico, setD20Critico] = useState(salva ? (salva.d20_critico ?? null) : null);
  // Overlay do dado: 'primario' | 'critico' | null
  const [overlayAberto, setOverlayAberto] = useState(null);
  // Aplicar sozinho ao confirmar o dado (13/09/2026) — ver o efeito junto de `aplicar`.
  const [autoAplicar, setAutoAplicar] = useState(false);

  // Estado das tabs Habilidade / Técnica (teste) / Resistência / Item
  const [habKey, setHabKey] = useState(selSalva.habKey || null);
  // Mesma escala e mesmo padrão da ficha (HabilidadeDetalhesModal): começa em
  // "Médio", nem o mais fácil nem o mais difícil.
  const [habDificuldade, setHabDificuldade] = useState(selSalva.habDificuldade || 'medio');
  const [tecTesteKey, setTecTesteKey] = useState(selSalva.tecTesteKey || null);
  // C1 (revisão final): alvo ÚNICO da técnica (grupo alvo: 'inimigo') tem
  // seletor e estado PRÓPRIOS — não reusa alvoIdx da aba Arma (estado
  // compartilhado era o bug: default silencioso no índice 0, sem separar
  // aliado de inimigo). `tecAliados` é a multisseleção de 'aliados' (Voz de
  // Comando, até 4) — item 10: estava solto no meio da seção de cálculos,
  // longe dos outros useState da aba; movido pra junto deles.
  /* Alvo do tabuleiro (08/11/2026): "Atacar com técnica" no menu do inimigo
     abre a aba já com ele — o mesmo alvoInicialId da aba Arma. */
  const [tecAlvoIdx, setTecAlvoIdx] = useState(() => {
    const k = alvoInicialId ? alvos.findIndex((q) => q.inst_id === alvoInicialId) : -1;
    return idxSalvo(selSalva.tecAlvoIdx, k >= 0 ? k : 0);
  });
  // Do card do aliado, ele já vem marcado (Voz de Comando).
  const aliadoDoCard = escopo === 'aliado' && alvoInicialId ? [alvoInicialId] : [];
  const [tecAliados, setTecAliados] = useState(Array.isArray(selSalva.tecAliados) ? selSalva.tecAliados : aliadoDoCard);   // inst_id[] dos escolhidos
  const [resTipo, setResTipo] = useState(selSalva.resTipo === 'rm' ? 'rm' : 'rf');               // 'rf' | 'rm'
  const [forcaAtaque, setForcaAtaque] = useState(Number.isFinite(selSalva.forcaAtaque) ? selSalva.forcaAtaque : 10);
  const [forcaDefesa, setForcaDefesa] = useState(Number.isFinite(selSalva.forcaDefesa) ? selSalva.forcaDefesa : 10);

  /* Rolagem restaurada cuja escolha não dá mais para reconstruir: rolagem
     ANTIGA (sem `sel`, como a do Galadar) numa aba em que a escolha importa,
     ou escolha que sumiu da lista. Não tem como aplicar — é descartada logo
     abaixo, junto das outras saídas de rolagem impossível. Vale só para a
     rolagem que veio salva: o estado desliga assim que ela sai. */
  const [restauroInvalido, setRestauroInvalido] = useState(() => {
    if (!salva || salva.d20 == null) return false;
    // Rolagem de uma ação que já aconteceu (ver assinaturaDaRolagem).
    if (salva.assin != null && salva.assin !== assinaturaDaRolagem(ator)) return true;
    if (salva.tab === 'tecnica_teste') return !selSalva.tecTesteKey || !tecnicas.some((t) => t.key === selSalva.tecTesteKey);
    if (salva.tab === 'habilidade') return !selSalva.habKey || !habilidadesAtor.some((h) => h.key === selSalva.habKey);
    return false;
  });
  // O efeito de "default de seleção" zera alvo/aliados da técnica ao montar;
  // com escolhas restauradas, a primeira passada não pode apagá-las.
  const restaurandoSel = React.useRef(!!(salva && salva.sel));
  const [itemSlug, setItemSlug] = useState(null);
  const [itemQtd, setItemQtd]  = useState(1);

  // Quando muda de tab, zera dados/overlays de TODOS os fluxos
  const trocaTab = (t) => {
    setTab(t); setD20(null); setD20Critico(null); setOverlayAberto(null);
  };

  // Default de seleção ao entrar em Habilidade/Técnica(teste)/Item
  useEffect(() => {
    // Zera a multisseleção de aliados e o alvo único: ao trocar de aba ou de
    // técnica, a escolha da técnica anterior não pode sobreviver pra seguinte.
    // (Exceto na montagem que restaura uma rolagem salva — ver restaurandoSel.)
    if (restaurandoSel.current) {
      restaurandoSel.current = false;
    } else {
      setTecAliados(aliadoDoCard);
      /* Volta ao alvo do tabuleiro, não ao primeiro da lista (08/11/2026): o
         "Atacar com técnica" do menu do inimigo abre a aba com ELE de alvo. */
      const kIni = alvoInicialId ? alvos.findIndex((q) => q.inst_id === alvoInicialId) : -1;
      setTecAlvoIdx(kIni >= 0 ? kIni : 0);
    }
    if (tab === 'habilidade') {
      if (!habilidadesAtor.find((h) => h.key === habKey)) {
        setHabKey(habilidadesAtor[0] ? habilidadesAtor[0].key : null);
      }
    } else if (tab === 'tecnica_teste') {
      if (!tecnicas.find((t) => t.key === tecTesteKey)) {
        setTecTesteKey(tecnicas[0] ? tecnicas[0].key : null);
      }
    } else if (tab === 'item') {
      if (!itensConsumiveisAtor.find((it) => it.slug === itemSlug)) {
        setItemSlug(itensConsumiveisAtor[0] ? itensConsumiveisAtor[0].slug : null);
        setItemQtd(1);
      }
    }
    // eslint-disable-next-line
  }, [tab, habilidadesAtor.length, tecnicas.length, itensConsumiveisAtor.length, tecTesteKey]);

  // Auto-puxa RF/RM da ficha quando tab é Resistência
  // I4 (revisão final): RF/RM EFETIVAS — antes lia direto de ficha.derivadas,
  // ignorando status_temp (Resistência à Dor/Extrema, metade de Fúria); só a
  // aba Apoio (defesa de OUTRO alvo) passava por rfEfetivo/rmEfetivo.
  // ator.rf/rm é a MESMA fonte que ficha.derivadas (montarSnapshots copia
  // 1:1), então rfEfetivo(ator)/rmEfetivo(ator) soma só o que faltava. `ficha`
  // já é dependência do efeito e é recriada a cada mudança de `ator`
  // (useMemo, deps inclui ator), então este efeito recalcula sozinho quando
  // um status muda — não precisa entrar de novo nas deps.
  useEffect(() => {
    if (tab !== 'resistencia') return;
    if (!isPJ || !ficha) return;
    const v = resTipo === 'rf' ? rfEfetivo(ator) : rmEfetivo(ator);
    setForcaDefesa(_clamp1a20(v));
    setD20(null);
  }, [tab, resTipo, isPJ, ficha]);

  // Fallback automático: se a tab ativa fica sem opção pro ator atual, pula
  // pra próxima disponível. Era Resistência, "sempre disponível"; a aba saiu
  // em 14/09/2026, e o destino final passou a ser Arma (ou Magia/Item).
  const abaSempreDisponivel = armas.length > 0 ? 'arma' : (podeMagia ? 'magia' : (!semItem ? 'item' : 'arma'));
  useEffect(() => {
    if (tab === 'resistencia') setTab(abaSempreDisponivel);
    else if (tab === 'habilidade' && semHab) setTab(semTecTeste ? abaSempreDisponivel : 'tecnica_teste');
    else if (tab === 'tecnica_teste' && semTecTeste) setTab(semHab ? abaSempreDisponivel : 'habilidade');
  }, [tab, semHab, semTecTeste, abaSempreDisponivel]);

  // ── Tab ARMA ───────────────────────────────────────────────
  const arma = armas[armaIdx] || null;
  /* MUNIÇÃO DO ARCO (28/09/2026): "Implementar munição completa" — todo
     ataque com arco gasta uma flecha, e sem flecha o arco não ataca. Com mais
     de um tipo (comum, envenenada), o jogador escolhe qual disparar. */
  const flechasDoArco = useMemo(() => {
    if (!arma || !arma.arco || !pj || typeof flechasNoInventario !== 'function') return null;
    return flechasNoInventario((pj.inventario && pj.inventario.itens) || [], (catalogos && catalogos.catalogoBySlug) || {});
  }, [arma, pj, catalogos]);
  const [flechaSlug, setFlechaSlug] = useState(null);
  const flechaEscolhida = flechasDoArco
    ? (flechasDoArco.find((f) => f.slug === flechaSlug) || flechasDoArco[0] || null) : null;
  const semFlecha = tab === 'arma' && !!flechasDoArco && flechasDoArco.length === 0;
  // Magia de 1 rodada: o dado rola na vez, o efeito sai no fim da rodada (28/09/2026).
  // Texto do usuário (08/11/2026).
  const avisoFimDaRodada = isEn
    ? 'Once casting begins, the spell goes off at the end of the round. Attacking or taking physical energy damage until then interrupts the casting.'
    : 'Ao iniciar a evocação, a magia será executada no fim da rodada. Atacar ou levar dano na energia física até lá, interrompe a evocação.';
  const tecnicasCompat = useMemo(
    () => tecnicasCompativeisComArma(tecnicas, arma, catalogos),
    [tecnicas, arma, catalogos]
  );
  /* tecIdx indexa TODAS as técnicas desde 13/09/2026: a aba Arma lista as
     incompatíveis com a arma também, desativadas e com o motivo (antes elas
     sumiam). A escolhida só vale se for compatível. */
  const tecnica = (tecIdx >= 0 && tecnicas[tecIdx] && tecnicasCompat.includes(tecnicas[tecIdx]))
    ? tecnicas[tecIdx] : null;

  // ── Tab MAGIA ──────────────────────────────────────────────
  /* NÍVEL ESCOLHIDO PELO JOGADOR (12/09/2026). `null` = o máximo, que é o
     padrão e o comportamento de antes desta data. Guardado por ABA porque
     magia de ataque e magia de apoio são escolhas independentes. */
  const [nivelMagiaSel, setNivelMagiaSel] = useState(Number.isFinite(selSalva.nivelMagiaSel) ? selSalva.nivelMagiaSel
    : (evMagiaIdx >= 0 ? evNivel : null));
  const [nivelApoioSel, setNivelApoioSel] = useState(Number.isFinite(selSalva.nivelApoioSel) ? selSalva.nivelApoioSel
    : (evApoioIdx >= 0 ? evNivel : null));
  const magiaBase = magias[magiaIdx] || null;
  const magia = magiaNoNivel(magiaBase, nivelMagiaSel != null ? nivelMagiaSel : nivelQueOKarmaPaga(magiaBase, ator.karma));
  /* KARMA NA COLUNA (07/11/2026, usuário): "Ao selecionar uma magia para
     usar, é necessário perguntar ao evocador qual nível a ser usado e quanto
     de karma será usado na magia. O karma define a coluna de ataque da
     magia, sem limite. (apenas para magia que causa dano)". E o custo soma:
     nível 3 com 5 na coluna gasta 8 e ataca na coluna 5.
     Só quem TEM karma escolhe: criatura não tem poço e segue na coluna do
     nível (magiasDaCriaturaCrua). A magia do item não cobra o nível, mas o
     karma da coluna sai do PJ que a usa. */
  const [karmaColunaSel, setKarmaColunaSel] = useState(Number.isFinite(selSalva.karmaColunaSel) ? selSalva.karmaColunaSel : 0);
  // A criatura também escolhe desde que ganhou karma (14/11/2026) — mesma regra do PJ.
  const escolheKarmaColuna = ator.tipo === 'pj' || ator.tipo === 'criatura';

  // ── Alvo (compartilhado) ───────────────────────────────────
  /* Resolvendo a canalização, o alvo é o da LARGADA (spec §4.3) — e se ele
     caiu, não há outro para o seletor oferecer no lugar. */
  const resolvendoEvocacao = tab === 'magia' && !!magiaBase && evProntaKey === magiaBase.key;
  const alvoIdEvocacao = resolvendoEvocacao ? (ator.evocando.alvos || [])[0] : null;
  const alvo = alvoIdEvocacao
    ? (alvos.find((p) => p.inst_id === alvoIdEvocacao) || null)
    : (alvos[alvoIdx] || null);

  // ── Tab APOIO ──────────────────────────────────────────────
  const apoioBase = magiasApoio[apoioIdx] || null;
  const apoioSel = magiaNoNivel(apoioBase, nivelApoioSel != null ? nivelApoioSel : nivelQueOKarmaPaga(apoioBase, ator.karma));

  /* ── ABA MAGIAS (13/09/2026) ────────────────────────────────────
     "Porque temos um menu chamado 'apoio'? Ele deve se chamar magias." Eram
     duas abas — Magia (ataque: coluna, dado, dano) e Apoio (o resto: buff,
     cura, debuff, controle) — e o usuário escolheu juntá-las numa só.

     Por dentro os DOIS FLUXOS continuam: `tab` segue valendo 'magia' ou
     'apoio', e é isso que decide dado, alvo e aplicação — toda a regra que
     já estava testada fica onde está. O que se juntou é o que se vê: um botão
     "Magias" e um seletor com todas as magias do combatente. Escolher uma do
     outro grupo troca o fluxo por baixo. O valor da opção carrega o grupo
     ('m:3' ataque, 'a:1' efeito) porque os dois índices se repetem. */
  // Sem "· nível N" no nome desde 14/09/2026: o nível mora na barra
  // (NivelMagiaBarra), logo abaixo do seletor.
  // Milagre bloqueado (22/10/2026): continua na lista, desativado com o motivo.
  const motivoMilagre = (m) => (m && m.bloqueio_milagre && typeof motivoMilagreLabel === 'function'
    ? motivoMilagreLabel(m.bloqueio_milagre.motivo, lang === 'en') : null);
  const opcaoMagia = (m) => (m.evocacao_bloqueada
    ? `${m.nome} · ${tb.magiaRitual}`
    : motivoMilagre(m) ? `${m.nome} · ${motivoMilagre(m)}`
    : `${m.nome}${m.item ? ` · ${m.item.nome}` : ''}`);
  const opcoesMagias = [
    ...magias.map((m, i) => ({ value: 'm:' + i, label: opcaoMagia(m), disabled: !!m.evocacao_bloqueada || !!m.bloqueio_milagre })),
    ...magiasApoio.map((m, i) => ({ value: 'a:' + i, label: opcaoMagia(m), disabled: !!m.evocacao_bloqueada || !!m.bloqueio_milagre })),
  ];
  const valorMagiaEscolhida = tab === 'apoio' ? 'a:' + apoioIdx : 'm:' + magiaIdx;
  const escolherMagia = (v) => {
    const [grupo, n] = String(v).split(':');
    const idx = parseInt(n, 10);
    if (!Number.isFinite(idx)) return;
    if (grupo === 'a') {
      if (tab !== 'apoio') trocaTab('apoio');
      // O alvo é reposto pelo efeito "o alvo segue a pessoa" (acima).
      setApoioIdx(idx); setNivelApoioSel(null); setD20(null);
    } else {
      if (tab !== 'magia') trocaTab('magia');
      setMagiaIdx(idx); setNivelMagiaSel(null); setD20(null);
    }
  };
  /* Canalização em curso trava a aba na magia que está sendo evocada: trocar
     de magia no meio é uma ação, e ação derruba a evocação (quebrarEvocacao).
     Deixar o select livre daria ao jogador um jeito de perder o karma sem
     entender por quê. */
  const evocandoAgora = ator && ator.evocando ? ator.evocando : null;
  const apoioEvocando = evocandoAgora
    ? magiasApoio.find((m) => m.key === evocandoAgora.magia_key) || null
    : null;
  const evocacaoPendente = !!evocandoAgora && (evocandoAgora.rodadas_rest || 0) > 0;

  // A aba Apoio tem lista de alvos PRÓPRIA: diferente de Arma/Magia, aqui o
  // conjurador pode (e às vezes DEVE) mirar em si mesmo.
  //   • alcance "Pessoal"  → só ele, mais ninguém;
  //   • buff  (mod_vb > 0) → ele primeiro, aliados depois;
  //   • debuff (mod_vb < 0) → os outros primeiro, ele por último.
  // A ordem define o alvo PADRÃO, e isso evita o tiro no pé de escurecer a
  // própria iniciativa por deixar o seletor no valor inicial.
  const alvosApoio = useMemo(() => {
    if (!apoioSel) return [];
    // "Pessoal" é IDENTIDADE, não distância: o tabuleiro não distingue Pessoal
    // de Toque com precisão (ver parseAlcance), então a regra mora aqui.
    if (apoioSel.pessoal || escopo === 'pessoal') return [ator];
    /* Quem vem primeiro na lista é o alvo PADRÃO. O critério era
       `mod_vb < 0` — debuff mira no outro, buff mira em si. Passa a vir do
       registro, que sabe disso sem depender de velocidade ser o efeito:
       magia de alvo 'aliado' e 'self' mira em si; 'inimigo' miraria no outro,
       mas essas vivem na aba Magia e não chegam aqui.

       Alvo que a magia não pode afetar (so_racas) sai da lista — a restrição
       é regra, não sugestão (decisão 7 do spec). */
    // Passa o catálogo e o nível: sem eles o teto de estágio da Esconjuração
    // não é conferido, e um morto-vivo forte demais ficaria selecionável.
    const permitidos = alvosTodos.filter((q) => alvoPermitidoParaMagia(
      q, apoioSel.key, apoioSel.catalogo, apoioSel.nivel).pode);
    /* Contra inimigo, os do OUTRO lado vêm primeiro (08/11/2026): na ordem dos
       participantes o primeiro podia ser um aliado, e escolher a magia jogava
       o alvo nele — "o alvo está mudando sozinho" (Distração, Anel Coringa). */
    if (apoioSel.alvo === 'inimigo') {
      const outros = permitidos.filter((q) => ladoNaBatalha(q) !== ladoNaBatalha(ator));
      const mesmos = permitidos.filter((q) => ladoNaBatalha(q) === ladoNaBatalha(ator));
      return [...outros, ...mesmos, ator];
    }
    return [ator, ...permitidos];
  }, [apoioSel, alvosTodos, ator, escopo]);
  const alvoApoio = alvosApoio[alvoApoioIdx] || null;
  /* O ALVO SEGUE A PESSOA, NÃO A POSIÇÃO (08/11/2026, usuário: "Ao
     selecionar 'Distração Anel Coringa', o alvo está mudando sozinho").
     Escolher uma magia de efeito zerava o alvo (setAlvoApoioIdx(0)), e a
     lista muda de ordem conforme a magia (aliado primeiro, ou inimigo) — o
     índice guardado passava a apontar para outra pessoa. Agora vale QUEM foi
     escolhido: o do tabuleiro (alvoInicialId) ou o último dos seletores de
     alvo. Trocando de magia, ele é procurado na lista nova; só se ela não o
     aceitar o alvo cai no primeiro. */
  const alvoDesejado = useRef(alvoInicialId || null);
  const restaurandoApoio = useRef(Number.isInteger(selSalva.alvoApoioIdx));
  useEffect(() => {
    if (!alvosApoio.length) return;
    if (restaurandoApoio.current) { restaurandoApoio.current = false; return; }
    // Só se combina com a intenção da magia: a de inimigo guarda um alvo do
    // outro lado; a de reforço, um do mesmo lado (ou ele mesmo). Senão vale o
    // padrão da magia — o primeiro da lista.
    // Sem escolha explícita, vale o alvo que a aba de ataque mostrava — a mesma
    // pessoa continua, se combinar com a magia (abaixo).
    const id = alvoDesejado.current || (alvos[alvoIdx] ? alvos[alvoIdx].inst_id : null);
    const quem = id ? alvosApoio.find((q) => q.inst_id === id) : null;
    const contraInimigo = apoioSel && apoioSel.alvo === 'inimigo';
    const combina = quem && (contraInimigo ? ladoNaBatalha(quem) !== ladoNaBatalha(ator) : ladoNaBatalha(quem) === ladoNaBatalha(ator));
    const k = combina ? alvosApoio.indexOf(quem) : -1;
    setAlvoApoioIdx(k >= 0 ? k : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apoioSel && apoioSel.key, alvosApoio.length]);

  // ── Alcance do tabuleiro (ligado em 30/08/2026) ─────────────
  // A camada pura existia em 12-batalha/tabuleiro.jsx desde a reconstrução,
  // testada, mas NINGUÉM a chamava: dava pra acertar de adaga alguém do
  // outro lado do grid. `alvoNoAlcance` devolve true quando ator ou alvo não
  // estão posicionados, então batalha sem tabuleiro segue exatamente como
  // antes — a trava só existe para quem está no grid.
  const alcanceAcao = (tab === 'arma' || tab === 'magia')
    ? alcanceDaAcao({ arma: tab === 'arma' ? arma : null, magia: tab === 'magia' ? magia : null, tecnica })
    : null;
  const distanciaAoAlvo = alvo ? distanciaEntre(ator, alvo) : null;
  const foraDeAlcance = !!(alcanceAcao != null && alvo && !alvoNoAlcance(ator, alvo, alcanceAcao));
  // Coberto por um obstáculo (29/11/2026): perto o bastante, mas a reta não passa.
  const alvoCoberto = !!(foraDeAlcance && alvo && alvoNoAlcance(ator, alvo, alcanceAcao, { ignoraCobertura: true }));
  // Magia pronta, alvo caído ou longe: não há dado a rolar, só concluir sem efeito.
  const evocacaoAlvoPerdido = resolvendoEvocacao && (!alvo || foraDeAlcance);
  /* ALCANCE DO APOIO (28/09/2026): "Magias de alcance 'Toque' só podem ser
     usadas em combate se os personagens estiverem menos de 1m de distância."
     A aba Apoio não conferia distância nenhuma — Toque alcançava o aliado do
     outro lado do tabuleiro. Toque é 1 (tokens encostados, ver parseAlcance);
     os alcances em metros valem igual. Em si mesmo, sempre alcança. "Pessoal"
     continua sendo identidade (alvosApoio só oferece o conjurador). */
  const alcanceApoio = (tab === 'apoio' && apoioSel && apoioSel.alcance)
    ? parseAlcance(apoioSel.alcance) : null;
  const apoioForaDeAlcance = !!(alcanceApoio != null && alvoApoio && alvoApoio !== ator
    && !alvoNoAlcance(ator, alvoApoio, alcanceApoio, { ignoraCobertura: true }));

  // ── Cálculos por tab ───────────────────────────────────────
  // Arma: coluna = dano_categoria + bônus_grupo − defesa_valor (clamp [-7,50]).
  // Magia: coluna = nível efetivo do conjurador (passa por toda defesa).
  // Habilidade/Técnica(teste): coluna = total do item (clamp [-7,50]).
  const habilidadeSel = habilidadesAtor.find((h) => h.key === habKey) || null;
  /* A dificuldade que VALE: a escolhida, deslocada pelas magias de dificuldade
     ativas no ator (Camuflagem, Faro…). O Mestre escolhe "Médio" como sempre; a
     magia é que o torna Fácil — e a tela diz isso, em vez de mudar em silêncio. */
  // + o grau da armadura da restrição da habilidade (M/P, 30/10/2026).
  const habPassosDif = habilidadeSel
    ? somaDificuldadeDoStatus(ator, habilidadeSel) + (Number(habilidadeSel.passos_armadura) || 0) : 0;
  const habDificuldadeEfetiva = (typeof deslocarDificuldade === 'function')
    ? deslocarDificuldade(habDificuldade, habPassosDif) : habDificuldade;
  /* A habilidade que a MAGIA de apoio exige, casada pelo NOME que o texto do
     nível traz ("teste da habilidade Sentidos"). Casa sem acento e sem caixa
     porque o texto é prosa do catálogo, não uma chave. */
  const habTesteDaMagia = useMemo(() => {
    const t = apoioSel && apoioSel.teste_habilidade;
    if (!t || !t.habilidade) return null;
    const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
    const alvo = norm(t.habilidade);
    return habilidadesAtor.find((h) => norm(h.nome) === alvo) || null;
  }, [apoioSel, habilidadesAtor]);
  const tecnicaTesteSel = tecnicas.find((t) => t.key === tecTesteKey) || null;
  // Fase 1 (09/09/2026): a aba Técnica passou a APLICAR efeito, não só rolar.
  const tecRegistro = tecnicaTesteSel ? tecnicaEfeitoDe(tecnicaTesteSel.key) : null;
  const tecPrecisaAlvo = !!tecRegistro && tecRegistro.alvo !== 'self';
  // modo 'total' não rola dado: o valor é o total da técnica, direto. Vem
  // ANTES de tecBloqueio porque a REGRA NOVA (0 PA, 1 ativação livre por
  // rodada) só vale pra modo 'total', e o bloqueio precisa saber disso.
  const tecSemDado = !!tecRegistro && tecRegistro.modo === 'total';
  // Três portas de bloqueio: equipamento incompatível (grupo_armas /
  // grupo_armaduras, Task 7), uso Único já gasto, e a REGRA NOVA — ativação
  // livre já gasta nesta rodada. Equipamento vem primeiro porque o jogador
  // resolve trocando de item; a cota livre vem por último porque só ela
  // libera de novo sozinha (na próxima rodada), sem o jogador fazer nada.
  const tecEquip = tecnicaTesteSel
    ? tecnicaPermitida(tecnicaTesteSel, ator, arma, catalogos) : { pode: true, motivo: null };
  const tecUso = tecnicaTesteSel
    ? podeUsarTecnica(ator, tecnicaTesteSel) : { pode: true, motivo: null };
  const tecLivre = tecnicaTesteSel
    ? podeAtivarTecnicaLivre(ator, tecnicaTesteSel) : { pode: true, motivo: null };
  const tecBloqueio = !tecEquip.pode ? tecEquip : (!tecUso.pode ? tecUso : tecLivre);
  // 'aliados' (só Voz de Comando: até 4) precisa de multisseleção; 'inimigo'
  // usa o seletor de alvo PRÓPRIO da técnica (C1, abaixo) — nenhuma das duas
  // reusa o `alvo`/`alvoIdx` da aba Arma (estado compartilhado era o bug:
  // default silencioso, sem separar aliado de inimigo, e sangrava o próprio
  // companheiro em silêncio).
  const tecMultiAlvo = !!tecRegistro && tecRegistro.alvo === 'aliados';
  const tecAlvoUnico = tecPrecisaAlvo && !tecMultiAlvo;
  const tecAlvoSel = tecAlvoUnico ? (alvos[tecAlvoIdx] || null) : null;
  const tecAliadosOpcoes = useMemo(
    // O próprio ator NÃO entra na lista (item 11): Voz de Comando pode
    // legitimamente mirar em qualquer um (o texto do banco diz "4 alvos"),
    // mas incluir o ATOR numa lista rotulada "Aliados" é confuso.
    () => (tecMultiAlvo ? participantes.filter((p) => p.status === 'ativo' && !mesmoParticipante(p, ator)) : []),
    [tecMultiAlvo, participantes, ator]
  );
  const tecAlvosEscolhidos = tecMultiAlvo
    ? tecAliadosOpcoes.filter((p) => tecAliados.includes(p.inst_id))
    : (tecAlvoUnico && tecAlvoSel ? [tecAlvoSel] : []);
  const tecMultiCheio = tecMultiAlvo && tecAliados.length >= (tecRegistro.maxAlvos || 1);
  /* Teto de alvos do golpe (Fase 2, Task 6b). 1 = o de sempre; >1 abre a
     multisseleção. O principal já conta, então sobram teto-1 extras.

     DUAS FONTES desde a Fase 1 das magias (11/09/2026), e a distinção é real:
       • arma  — vem do status_temp do ATACANTE (alvos_extras, Golpe Giratório);
       • magia — vem do REGISTRO da magia (Dardos de Gelo 3, Raio Elétrico 2,
                 Dardos de Luz 2, Meteoros 5).
     A máquina a jusante é a mesma e não muda: alvosExtrasEfetivos e
     aplicarGolpeEmAlvo já resolvem esquiva, armadura e danoFinal por alvo. */
  const tetoAlvosMagia = (tab === 'magia' && magia) ? (tetoDeAlvosMagia(magia.key) || 1) : 1;
  const tetoAlvosGolpe = tab === 'magia' ? tetoAlvosMagia : tetoDeAlvos(ator);
  const golpeMultiAlvo = (tab === 'arma' || tab === 'magia') && tetoAlvosGolpe > 1;
  const alvosExtrasOpcoes = useMemo(
    () => (golpeMultiAlvo ? alvos.filter((p) => !mesmoParticipante(p, alvo)) : []),
    [golpeMultiAlvo, alvos, alvo]
  );
  // O que está marcado E ainda é opção válida: o alvo principal pode ter
  // mudado depois da marcação, e um alvo marcado pode ter morrido.
  const alvosExtrasValidos = alvosExtrasOpcoes
    .filter((p) => alvosExtras.includes(p.inst_id))
    .map((p) => p.inst_id);
  const golpeMultiCheio = alvosExtrasValidos.length >= (tetoAlvosGolpe - 1);

  const itemSelecionado = itensConsumiveisAtor.find((it) => it.slug === itemSlug) || null;

  // Modificadores mecânicos de status_temp (Fase 1.1): "Suas ações tem −7"
  // (FC branco) pega TODAS as ações do ator — arma, magia, habilidade e
  // técnica; "defesa −5" (FC azul) reduz a defesa_valor EFETIVA do alvo
  // (a coluna do atacante sobe). colunaAtaque segue pura — o mod entra aqui.
  /* A escuridão do tabuleiro entra JUNTO do mod_coluna, e não separada, porque
     é a mesma natureza: um número que sai da coluna do atacante seja qual for
     a arma. Quem enxerga — Visão Animal, Luta às Cegas — não paga nada. */
  const modColunaAtor = somaEfeitosStatus(ator, 'mod_coluna')
    + penalidadeDeVisibilidade(ator, visibilidade);
  /* A coluna da magia de dano é o karma posto nela (karmaColunaSel). Na
     resolução da canalização vale o da largada, gravado em evocando; evocação
     de antes desta regra, sem o campo, segue no nível. */
  const karmaDaColuna = !magia ? 0
    : resolvendoEvocacao
      ? (Number.isFinite(Number(ator.evocando && ator.evocando.karma_coluna)) && ator.evocando.karma_coluna != null
        ? Number(ator.evocando.karma_coluna) : magia.nivel)
      : (escolheKarmaColuna ? Math.max(0, Number(karmaColunaSel) || 0) : magia.nivel);
  /* colunaBase (11/11/2026): a coluna SEM os bônus (status, técnicas,
     escuridão). A notificação do Mestre mostra "coluna 12 (+3)" — o +3 é
     coluna − colunaBase. */
  let coluna = null, colunaClamped = null, alvoResist = null, colunaBase = null;
  if (tab === 'arma' && arma && alvo) {
    const defEsc = defesaComEscolta(alvo, participantes);
    const alvoEfetivo = { ...alvo,
      defesa_valor: defEsc.defesa_valor + somaEfeitosStatus(alvo, 'mod_defesa'),
      defesa_sigla: defEsc.defesa_sigla };
    // mod_ataque (técnicas, Fase 1) entra SÓ aqui e na magia — teste de
    // habilidade e de técnica não recebem bônus de "coluna de ataque".
    colunaBase = colunaAtaque(arma, alvoEfetivo);
    coluna = colunaBase
           + modColunaAtor
           + somaModAtaque(ator, grupoDaArma(arma, catalogos));
    colunaClamped = Math.max(-7, Math.min(50, coluna));
  } else if (tab === 'magia' && magia) {
    // Magia não tem grupo de arma: só os mod_ataque irrestritos valem.
    colunaBase = karmaDaColuna;
    coluna = karmaDaColuna + modColunaAtor + somaModAtaque(ator, null);
    colunaClamped = Math.max(-7, Math.min(50, coluna));
  } else if (tab === 'habilidade' && habilidadeSel && habilidadeSel.total != null) {
    // + o bônus que alguma técnica tenha dado A ESTA habilidade (Remover
    // Debilitação soma o próprio total à habilidade Escapar).
    colunaBase = habilidadeSel.total;
    coluna = habilidadeSel.total + modColunaAtor
           + somaModHabilidade(ator, habilidadeSel.nome);
    colunaClamped = Math.max(-7, Math.min(50, coluna));
  } else if (tab === 'tecnica_teste' && tecnicaTesteSel && tecnicaTesteSel.total != null) {
    colunaBase = tecnicaTesteSel.total;
    coluna = tecnicaTesteSel.total + modColunaAtor;
    colunaClamped = Math.max(-7, Math.min(50, coluna));
  } else if (tab === 'apoio' && apoioSel && apoioSel.teste_habilidade && habTesteDaMagia) {
    /* TESTE DE HABILIDADE DA MAGIA (Proteção Natural). A coluna é a do
       CONJURADOR na habilidade que a magia exige — a mesma conta da aba
       Habilidade, não uma paralela: um Sentidos (Absurdo) tem que dar o mesmo
       resultado aqui e lá. Sem a habilidade na ficha não há coluna, e o painel
       avisa em vez de deixar rolar. */
    coluna = habTesteDaMagia.total + modColunaAtor;
    colunaClamped = Math.max(-7, Math.min(50, coluna));
  } else if (tab === 'resistencia') {
    // (A resistência da magia de APOIO saiu daqui em 18/11/2026: quem rola é
    // o alvo, depois — ver A RESISTÊNCIA DO ALVO e pendenciaDoApoio.)
    alvoResist = (typeof resolverResistencia === 'function')
      ? resolverResistencia(forcaAtaque, forcaDefesa) : null;
  }

  const res = (tab !== 'resistencia' && colunaClamped != null && d20 != null) ? resolverAcao(colunaClamped, d20) : null;

  /* RESULTADO DO TESTE DE HABILIDADE DA MAGIA.

     null = não há teste a fazer, ou ainda não rolou. Quando existe, o efeito
     da magia depende dele: passou, aplica; falhou, a magia sai e não pega —
     e o karma foi gasto do mesmo jeito, como no teste de resistência. */
  const magiaPedeTeste = tab === 'apoio' && !!(apoioSel && apoioSel.teste_habilidade);
  const passouTesteMagia = (magiaPedeTeste && res)
    ? passouNoTesteDeHabilidade(res.q, apoioSel.teste_habilidade.dificuldade) : null;
  // Exige a habilidade NA FICHA: sem ela não há coluna para rolar, e deixar
  // rolar com coluna zero fingiria um teste que ninguém fez.
  const semHabDoTeste = magiaPedeTeste && !habTesteDaMagia;
  const resResist = ((tab === 'resistencia' || tab === 'apoio') && d20 != null && alvoResist != null)
    ? (d20 === alvoResist ? 'empate' : (d20 > alvoResist ? 'resistiu' : 'falhou'))
    : null;
  const armaPraDano = tab === 'magia' ? magia : arma;        // o objeto cujo `dano` será multiplicado pelo tier
  const danoBruto = (tab === 'arma' || tab === 'magia') && res && !res.erra ? danoNoTier(armaPraDano, res.codigo) : 0;
  // danoFinal engloba o que danoComModMax fazia (mod_dano_max) e acrescenta
  // os percentuais da Fase 2, na ordem da spec §4.3.
  const dano = danoFinal(danoBruto, ator, alvo);
  // Resolvendo a canalização o karma já foi pago na largada — pedir de novo
  // travava a magia em "karma insuficiente" (13/09/2026).
  const custoKarma = tab === 'magia' && magia && !resolvendoEvocacao
    ? (magia.custo_karma || 0) + (escolheKarmaColuna ? karmaDaColuna : 0) : 0;
  // O teto do seletor: o karma que sobra depois de pagar o nível.
  const karmaLivreColuna = Math.max(0, (ator.karma || 0) - ((magia && magia.custo_karma) || 0));
  const semKarma = custoKarma > 0 && (ator.karma || 0) < custoKarma;
  const semPA = (ator.pa_rest || 0) <= 0;
  // O ponto exclusivo de tecnica (Guerreiro/Ladino especializado) nao conta
  // como PA livre, mas PAGA tecnica — a aba Tecnica nao pode travar por semPA
  // enquanto ele existir. Mesmo tratamento de pa_ataque_extra na aba Arma.
  const temPaTecnica = (ator.pa_tecnica_rest || 0) > 0;
  const semPaParaTecnica = semPA && !temPaTecnica;
  // Arma pode pagar com o ataque extra; magia, não (paParaAtaque).
  const semPaParaAtaque = (tab === 'arma' || tab === 'magia') && !paParaAtaque(ator, tab, tab === 'magia' ? magia : null);
  // Instantânea: não pede PA, mas é uma por rodada (ehMagiaInstantanea).
  const magiaDaAba = tab === 'magia' ? magia : (tab === 'apoio' ? apoioSel : null);
  const abaInstantanea = !!magiaDaAba && ehMagiaInstantanea(magiaDaAba);
  const instantaneaUsada = abaInstantanea && !!ator.instantanea_usada;
  const semPaParaApoio = abaInstantanea ? instantaneaUsada : semPA;

  // Resultado primário que exige segundo dado:
  //   q=0 (FC, verde) → consequência contra SI MESMO (FALHA_CRITICA_TABELA,
  //   arma E magia — a tabela tem o tipo MAGIA); q=7 (A, cinza) → crítico
  //   contra o alvo (CRITICOS_TABELA, exclusivo de arma). Testes (habilidade/
  //   técnica/resistência) nunca entram no fluxo de segundo dado.
  /* Combate Não Letal (sem_critico) barra o ABSURDO inteiro, não só o
     número. Antes, o motor resolvia como golpe normal (criticoPermitido) mas
     o painel ainda exigia o segundo dado e mandava msg_critico pro log
     COMPARTILHADO — quem escolheu subjugar publicava uma descrição de
     mutilação de CRITICOS_TABELA e o alvo saía ileso. A Falha Crítica (q=0)
     NÃO entra nessa isenção: sem_critico é sobre não matar o outro, não
     sobre o atacante escapar do próprio erro. */
  const criticoBloqueado = !criticoPermitido(ator);
  const precisaCritico = !!(res && (
    (tab === 'arma' && (res.q === 0 || (res.q === 7 && !criticoBloqueado)))
    || (tab === 'magia' && res.q === 0)));
  const tipoCritico = res && res.q === 7 ? 'alvo' : (res && res.q === 0 ? 'self' : null);

  // Trava de re-roll do dado primário: a partir do momento em que existe um
  // resultado (d20 != null), a rolagem primária fica travada em QUALQUER
  // aba — Arma, Magia, Habilidade, Técnica (teste) e Resistência —, sem
  // exceção por qualidade do resultado. Habilidade/Técnica/Resistência não
  // têm o conceito de crítico (precisaCritico é exclusivo de 'arma'), então
  // pra elas a trava é simplesmente "rolou, acabou" — sem uma segunda
  // rolagem de efeito depois. Em Arma/Magia, Falha Crítica (q=0) e Absurdo
  // (q=7) não reabrem o dado primário pra um novo sorteio; eles disparam,
  // em vez disso, a rolagem SEPARADA do dado de crítico (precisaCritico/
  // d20Critico, ver abaixo), que por sua vez também trava sozinha depois de
  // rolada uma vez (dadoCriticoTravado). Nenhum dado, em nenhuma aba, é
  // re-rolável "até o jogador gostar do número".
  //
  // ÚNICA exceção: EMPATE na Resistência (d20 === alvoResist). Pela regra
  // do sistema, empate não é um resultado — é "role de novo" (ver
  // resolverResistencia em game-data.jsx). Sem esta exceção o painel
  // entrava em softlock total: Resistir desabilitado (podeAplicar exige
  // resultado != empate), Rolar d20 travado, Cancelar substituído pelo
  // aviso, abas/header/seta de voltar travados por temRolagemPendente —
  // sem nenhuma saída além de recarregar a página. A trava de rolagem
  // pendente PERMANECE durante o empate (continua impossível escapar sem
  // resolver): a única porta que o empate reabre é o próprio Rolar d20.
  const empateResist = tab === 'resistencia' && resResist === 'empate';
  const dadoPrimarioTravado = d20 != null && !empateResist;

  // Rótulo do botão do dado — só-ícone desde 02/09/2026, então o texto vive no
  // tooltip. Traz o valor rolado junto quando já houve rolagem.
  const rotuloDado = empateResist ? tb.rolarDeNovo
    : (d20 != null ? `${tb.rolarD20} · d20: ${d20}` : tb.rolarD20);

  // Trava simétrica do dado de crítico (segundo dado, só existe quando
  // precisaCritico é true): uma vez rolado, também não pode ser rolado de
  // novo — mesma regra "rola uma vez só" do dado primário, aplicada à
  // rolagem de efeito.
  const dadoCriticoTravado = d20Critico != null;

  // Tipo de crítico da tabela (CORTE/PERFURACAO/ESMAGAMENTO/DESARMADO) — lido do grupo da arma.
  const tipoCriticoArma = tab === 'magia' ? 'MAGIA'
    : (tab === 'arma' && arma) ? tipoCriticoDoGrupo(arma.grupo_sigla || arma.grupo || '') : 'DESARMADO';

  // Zera o segundo dado se o primeiro mudar (evita estado órfão).
  const setD20ComReset = (v) => { setD20(v); setD20Critico(null); };

  // Segundo resultado (só calculado quando necessário e disponível).
  const resCritico = (precisaCritico && d20Critico != null)
    ? resolverAcao(colunaClamped, d20Critico) : null;

  // Texto narrativo do crítico interpolado com os danos reais da arma.
  // Tabela por direção do segundo dado: 'self' (q=0) pune o ATACANTE
  // (FALHA_CRITICA_TABELA); 'alvo' (q=7) pune o OPONENTE (CRITICOS_TABELA).
  // Magia interpola com a própria magia (danoNoTier fonte 'magia' → floor).
  const objDanoCritico = tab === 'magia' ? magia : arma;
  // Autodano sai em 1/3 (FC_AUTODANO_FATOR), e o texto tem que dizer isso.
  const msgCritico = (resCritico && tipoCriticoArma)
    ? (tipoCritico === 'self'
      ? interpolarFalhaCritica((FALHA_CRITICA_TABELA[tipoCriticoArma] || {})[resCritico.q], objDanoCritico)
      : interpolarCritico((CRITICOS_TABELA[tipoCriticoArma] || {})[resCritico.q], objDanoCritico))
    : null;

  // Pode confirmar: depende de qual tab está ativa.
  // I5 (revisão final): modo 'total' não rola dado — a spec §6 pede "sem
  // overlay de dado; aplica e debita PA" (0 PA agora, REGRA NOVA), então
  // podeAplicar não pode exigir d20/res pra essas. semPA também não entra:
  // ativação livre não gasta PA nenhum, o único teto é tecBloqueio
  // (tecLivre) — quem já ativou nesta rodada fica bloqueado por ELE, mesmo
  // com PA sobrando.
  /* LARGADA de magia ofensiva canalizada: nada a rolar. O dado é o golpe, e o
     golpe acontece quando a magia SAI — rolar agora deixaria o jogador ver o
     resultado antes de decidir se vale ficar 5 rodadas parado. Ver
     faseDeEvocacao. */
  const faseMagiaPainel = (tab === 'magia' && magia) ? faseDeEvocacao(ator, magia) : 'resolucao';
  const magiaEmLargada = faseMagiaPainel === 'largada';
  // 'presa' entra junto de 'bloqueada' na UI: nos dois casos não há o que
  // confirmar nem o que rolar. O aviso na tela é que difere.
  // Milagre de dano num alvo que não recebe milagre (vampiro, lobisomem, sem religião).
  const motivoAlvoMilagre = (tab === 'magia' && magia && alvo) ? motivoAlvoMagiaOfensiva(alvo, magia) : null;
  const magiaBloqueada = faseMagiaPainel === 'bloqueada' || faseMagiaPainel === 'presa'
    || (tab === 'magia' && !!magia && !!magia.bloqueio_milagre)
    || !!motivoAlvoMilagre;

  const podeAplicar =
    (tab === 'arma' || tab === 'magia')
      /* LARGADA de canalização: confirma SEM dado — a ação é começar a evocar,
         e o golpe vem rodadas depois. Continua exigindo alvo, alcance e karma,
         que são o que a largada compromete.

         Ritual nunca confirma: não se evoca em batalha. */
      ? ((magiaBloqueada || semFlecha) ? false
         : evocacaoAlvoPerdido ? !semPA
         : magiaEmLargada
           ? (!semKarma && !semPA && alvo && !foraDeAlcance)
           : (!!res && !semKarma && !semPaParaAtaque && alvo && !foraDeAlcance && (!precisaCritico || d20Critico != null)))
    : (tab === 'habilidade')
      ? (!semPA && d20 != null && !!res)
    : (tab === 'tecnica_teste')
      ? (!!tecnicaTesteSel && tecBloqueio.pode
          && (tecPrecisaAlvo ? tecAlvosEscolhidos.length > 0 : true)
          && (tecSemDado ? true : (!semPaParaTecnica && d20 != null && !!res)))
    : (tab === 'resistencia')
      ? (!semPA && d20 != null && !!resResist && resResist !== 'empate')
    : (tab === 'apoio')
      /* Canalização em curso e ainda não pronta: nada a confirmar — a magia
         resolve sozinha quando o contador chegar a zero, e o jogador só passa
         a vez até lá. Ritual nunca confirma.

         O karma NÃO é cobrado de novo na resolução (passoDeApoio sabe disso),
         então quem está concluindo uma canalização não precisa ter o karma
         outra vez — daí a checagem só valer na largada. */
      ? (!semPaParaApoio && !!apoioSel && !!alvoApoio
         && !apoioSel.evocacao_bloqueada
         && !apoioSel.bloqueio_milagre
         && !apoioForaDeAlcance
         && !evocacaoPendente
         && (evocandoAgora || (ator.karma || 0) >= apoioSel.custo_karma)
         /* Magia com teste de habilidade só aplica depois de rolado — e nunca
            quando o conjurador não tem a habilidade na ficha. */
         && (!magiaPedeTeste || (!semHabDoTeste && d20 != null)))
    : (tab === 'item')
      ? (!itemJaUsado(ator) && !!itemSelecionado && itemQtd >= 1 && itemQtd <= itemSelecionado.quantidade)
    : false;

  // Rolagem comprometida: a partir do momento em que existe um resultado de
  // dado primário (em qualquer tab que rola — Item não rola, não entra
  // aqui), o jogador não pode mais escapar sem aplicar. Isso trava o botão
  // Cancelar (ver footer) e é reportado pro componente pai via
  // onRolagemPendenteChange, pra travar também os botões do header
  // (Ação/Passar/Nova Rodada/Encerrar) — fecha a brecha de "passar a vez"
  // ou fechar o painel de outro jeito pra escapar sem gastar PA.
  //
  // SEGUNDA exceção (além do empate na Resistência): se não sobrou alvo
  // válido, a ação rolada é IMPOSSÍVEL de aplicar — podeAplicar exige `alvo`
  // e não há nenhum. Manter a trava aqui não protege PA nenhum (não há como
  // gastá-lo nesta ação); só tranca o painel exibindo "Sem alvos válidos." e
  // "Já rolou — continue em Atacar." ao mesmo tempo, sem Cancelar, sem abas,
  // sem X no menu e sem header. Devolver o Cancelar é a única saída sã.
  const semAlvoPossivel = (tab === 'arma' || tab === 'magia') && alvos.length === 0;
  // Apoio sem teste de resistência não rola dado nenhum — não há rolagem pra
  // ficar pendente, e travar o painel aqui só prenderia o Mestre.
  // Apoio SEM dado: nem teste de resistência do alvo, nem teste de habilidade
  // do conjurador. Com qualquer um dos dois, o painel mostra o dado.
  // A resistência é do alvo desde 18/11/2026: só o teste de habilidade rola aqui.
  const apoioSemDado = tab === 'apoio'
    && !(apoioSel && apoioSel.teste_habilidade);
  const temRolagemPendente = tab !== 'item' && !apoioSemDado && d20 != null && !semAlvoPossivel;

  /* TERCEIRA saída: rolagem feita com o alvo FORA DE ALCANCE (13/09/2026).
     "Eu não devo poder atacar um adversário que está mais longe que minha arma
      alcança, fiz isso e agora estou preso no ataque." O botão de rolar agora
     exige alcance, mas a rolagem que já existe nesse estado (gravada na
     batalha antes da correção, ou o alvo que se afastou) é impossível de
     aplicar — podeAplicar exige alcance. Diferente de "sem alvo", aqui há
     outros alvos: soltar a trava deixaria usar o mesmo dado em outro. Por isso
     a rolagem é DESCARTADA, no painel e na batalha. */
  const rolagemForaDeAlcance = (tab === 'arma' || tab === 'magia') && d20 != null && foraDeAlcance;
  /* QUARTA saída (13/09/2026): rolagem que voltou salva mas não se aplica —
     a escolha não deu para reconstruir (restauroInvalido) ou a técnica
     restaurada está bloqueada (uso Único gasto, equipamento). O Galadar ficou
     assim com Desviar. Mesmo tratamento do alcance: descarta. Uma rolagem
     feita AGORA nunca cai aqui: o dado da técnica só rola com tecBloqueio.pode. */
  const rolagemInaplicavel = d20 != null && (
    restauroInvalido
    || (tab === 'tecnica_teste' && (!tecnicaTesteSel || !tecBloqueio.pode))
    || (tab === 'habilidade' && !habilidadeSel));
  useEffect(() => {
    if (!rolagemForaDeAlcance && !rolagemInaplicavel) return;
    setD20(null); setD20Critico(null); setOverlayAberto(null); setRestauroInvalido(false);
    onRolagemSalvaChange && onRolagemSalvaChange(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rolagemForaDeAlcance, rolagemInaplicavel]);

  // As escolhas que acompanham a rolagem salva (ver selSalva).
  const selecaoAtual = () => ({
    armaIdx, tecIdx, magiaIdx, alvoId: alvo ? alvo.inst_id : null, alvosExtras,
    apoioIdx, alvoApoioIdx, habKey, habDificuldade, tecTesteKey, tecAlvoIdx, tecAliados,
    resTipo, forcaAtaque, forcaDefesa, nivelMagiaSel, nivelApoioSel, karmaColunaSel,
  });

  // Reporta o estado de "rolagem pendente" pro pai sempre que muda.
  useEffect(() => {
    onRolagemPendenteChange && onRolagemPendenteChange(temRolagemPendente);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [temRolagemPendente]);

  // Cleanup separado, só ao desmontar o painel (array vazio) — garante que o
  // pai volte a liberar o header mesmo se o painel sumir com uma rolagem
  // ainda marcada como pendente no último render (não deveria acontecer no
  // fluxo normal, já que aplicar/cancelar zeram d20 antes, mas cobre o caso
  // defensivo). Separado do efeito acima pra não disparar onRolagemPendenteChange(false)
  // a cada troca de aba — só quando o componente realmente desmonta.
  useEffect(() => {
    return () => { onRolagemPendenteChange && onRolagemPendenteChange(false); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Aviso nativo do navegador (beforeunload) — único mecanismo possível pra
  // sinalizar "há uma rolagem não aplicada" ao fechar a aba/navegador. Não é
  // garantia de que o PA será debitado (não dá pra rodar uma chamada de rede
  // assíncrona de forma confiável nesse evento) — só dificulta a saída
  // acidental ou deliberada sem aplicar.
  useEffect(() => {
    if (!temRolagemPendente) return;
    const handler = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [temRolagemPendente]);

  const aplicar = () => {
    if (!podeAplicar) return;
    if (tab === 'resistencia') {
      onAplicarTeste && onAplicarTeste({
        tipo_teste: 'resistencia',
        testador: ator,
        resistencia_tipo: resTipo,
        forca_ataque: forcaAtaque,
        forca_defesa: forcaDefesa,
        alvo_resist: alvoResist,
        d20,
        resultado: resResist,
      });
    } else if (tab === 'habilidade' && habilidadeSel) {
      onAplicarTeste && onAplicarTeste({
        tipo_teste: 'habilidade',
        testador: ator,
        chave: habilidadeSel.key,
        nome:  habilidadeSel.nome,
        coluna: colunaClamped, coluna_base: colunaBase,
        d20,
        resultado: res,
        /* DIFICULDADE E VEREDITO (12/09/2026). A aba rolava o dado e mostrava
           só a qualidade; quem dizia se aquilo bastava era o Mestre, de
           cabeça. Na FICHA o mesmo teste sempre pediu a dificuldade e
           respondia sucesso/falha — e desde que o motor passou a julgar teste
           de habilidade por causa de Proteção Natural, esta aba era o único
           lugar do jogo que ainda não usava a régua. */
        grupo: habilidadeSel.grupo,
        dificuldade: habDificuldadeEfetiva,
        passou: res ? passouNoTesteDeHabilidade(res.q, habDificuldadeEfetiva) : null,
      });
    } else if (tab === 'tecnica_teste' && tecnicaTesteSel) {
      onAplicarTeste && onAplicarTeste({
        tipo_teste: 'tecnica',
        testador: ator,
        chave: tecnicaTesteSel.key,
        nome:  tecnicaTesteSel.nome,
        // Fase 1: o que o motor precisa pra aplicar o efeito.
        // alvos_efeito é SEMPRE lista — 'self' manda vazia (o motor usa o
        // testador), 'inimigo' manda um, 'aliados' manda até maxAlvos.
        tecnica: tecnicaTesteSel,
        alvos_efeito: tecAlvosEscolhidos,
        valor_total: tecnicaTesteSel.total,
        sem_dado: tecSemDado,
        coluna: colunaClamped, coluna_base: colunaBase,
        d20,
        resultado: res,
      });
    } else if (tab === 'apoio' && apoioSel && alvoApoio) {
      onAplicarApoio && onAplicarApoio({
        ator, alvo: alvoApoio, magia: apoioSel,
        custo_karma: apoioSel.custo_karma,
        resistencia: apoioSel.resistencia || null,
        // Quem resiste é o alvo, depois (18/11/2026): o conjurador não rola.
        d20: null,
        resistiu: false,
        // Teste do conjurador: reprovado, a magia sai e não pega em ninguém.
        teste_habilidade: apoioSel.teste_habilidade || null,
        falhou_teste: magiaPedeTeste ? (passouTesteMagia === false) : false,
      });
    } else if (tab === 'item' && itemSelecionado) {
      onAplicarItem && onAplicarItem({
        ator,
        instanceId: itemSelecionado.instanceId,
        slug: itemSelecionado.slug,
        nome: itemSelecionado.nome,
        quantidade: itemQtd,
      });
    } else if (tab === 'magia' && evocacaoAlvoPerdido) {
      onAplicar({ tipo: 'magia', magia, alvo: null, evocacao_perdida: true });
    } else if (tab === 'magia') {
      onAplicar({
        tipo: 'magia',
        magia: escolheKarmaColuna && magia ? { ...magia, karma_coluna: karmaDaColuna } : magia, alvo,
        /* Largada de magia canalizada não rola (res é null): `res.d20` jogava
           TypeError e o clique morria calado — "não consigo clicar para usar
           PA" (usuário, 13/09/2026, Relâmpago da Espada Sagae). aplicarAcao e
           handleAcao já tratam a largada sem dado. */
        coluna: colunaClamped, coluna_base: colunaBase, d20: res ? res.d20 : null, resultado: res, dano,
        custo_karma: custoKarma,
        // Segundo dado de FALHA CRÍTICA (magia só entra no fluxo com q=0).
        d20_critico: precisaCritico ? d20Critico : undefined,
        res_critico: precisaCritico ? resCritico  : undefined,
        tipo_critico: precisaCritico ? tipoCritico : undefined,
        tipo_critico_arma: precisaCritico ? tipoCriticoArma : undefined,
        msg_critico: precisaCritico ? msgCritico : undefined,
      });
    } else {
      onAplicar({
        tipo: 'arma',
        // A flecha disparada viaja com a arma: o motor a gasta e lê o veneno dela.
        arma: flechaEscolhida ? { ...arma, flecha: flechaEscolhida } : arma,
        tecnica, alvo,
        // Golpe Giratório: só os que ainda são opção válida. O motor
        // reaplica o teto — regra que só existe na UI não é regra.
        alvos_extras: alvosExtrasValidos,
        // O motor finaliza o dano contra CADA alvo; `dano` acima é o já
        // finalizado contra o principal, e serve pro log e pra tela.
        dano_bruto: danoBruto,
        coluna: colunaClamped, coluna_base: colunaBase, d20: res.d20, resultado: res, dano,
        custo_karma: 0,
        // Segundo dado de crítico (presente só quando q=0 ou q=7).
        d20_critico: precisaCritico ? d20Critico : undefined,
        res_critico: precisaCritico ? resCritico  : undefined,
        tipo_critico: precisaCritico ? tipoCritico : undefined,
        tipo_critico_arma: precisaCritico ? tipoCriticoArma : undefined,
        msg_critico: precisaCritico ? msgCritico : undefined,
      });
    }
  };

  /* AÇÃO AUTOMÁTICA DEPOIS DO DADO (13/09/2026). "Ação automático depois do
     dado." (usuário) — confirmar o dado já aplica a ação; o botão Atacar/Usar
     virou só a porta para quem não rola (largada, técnica sem dado, item).
     Se o resultado pede o segundo dado (crítico), ele abre sozinho e a ação
     sai ao confirmar esse. Quando ainda não dá para aplicar (sem PA, fora de
     alcance…), nada acontece e o motivo continua na tela. Fecha também a
     janela entre rolar e aplicar, por onde uma rolagem velha se reaproveitava. */
  /* O DADO JÁ É A AÇÃO (13/09/2026). "Rodar o dado para uma ação já consome
     o PA, não precisa de executar a ação." A ação sai sozinha logo depois de o
     dado assentar — o tempo de ler o resultado no card. Confirmar só adianta.
     Um timer por painel: rolar de novo (empate) ou confirmar cancela o
     anterior, e desmontar o painel também. */
  const timerAutoAplicar = useRef(null);
  useEffect(() => () => clearTimeout(timerAutoAplicar.current), []);
  const aplicarDepoisDoDado = () => {
    clearTimeout(timerAutoAplicar.current);
    // No modo automático ninguém lê o dado (ele está escondido): aplica logo.
    timerAutoAplicar.current = setTimeout(() => { setOverlayAberto(null); setAutoAplicar(true); }, auto ? 150 : 1200);
  };
  const confirmarDado = () => {
    clearTimeout(timerAutoAplicar.current);
    setOverlayAberto(null); setAutoAplicar(true);
  };
  useEffect(() => {
    if (!autoAplicar) return;
    setAutoAplicar(false);
    if (precisaCritico && d20Critico == null && !dadoCriticoTravado) { setOverlayAberto('critico'); return; }
    if (podeAplicar) aplicar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoAplicar]);

  /* ── DADO E CONFIRMAR NA LINHA DOS SELETORES (14/09/2026) ─────────────
     "O ícone de dado fica inline com 'arma' e 'alvo', remove o ícone de
     espada, pois agora o dado rola direto o golpe." E o mesmo em Habilidade
     (habilidade + dificuldade + dado), Técnica (técnica + alvo + dado) e Item
     (item + quantidade + usar).

     O dado já aplicava sozinho depois de rolar (aplicarDepoisDoDado). O botão
     de confirmar só continua existindo onde é o ÚNICO jeito de agir: aba sem
     dado (técnica de ativação livre, item) — e, nas abas de dado, quando ficou
     uma rolagem pendente que não foi aplicada (rolagem restaurada de outra
     sessão, ou a aplicação automática recusada). Sem esse escape, o painel
     travaria numa rolagem sem saída. */
  // Magia (e o fluxo de efeito dela, 'apoio') entram em 14/09/2026.
  const ABAS_DADO_NA_LINHA = ['arma', 'habilidade', 'tecnica_teste', 'magia', 'apoio'];
  const mostraDado = !(tab === 'tecnica_teste' && tecSemDado)
    && !(tab === 'magia' && (magiaEmLargada || magiaBloqueada || evocacaoAlvoPerdido))
    && ((tab === 'resistencia' || tab === 'apoio') ? alvoResist != null : colunaClamped != null);
  const dadoDesabilitado = dadoPrimarioTravado ? true
    /* Fora de alcance não rola (13/09/2026): o Atacar já exigia alcance, o
       dado não — rolar prendia o painel numa ação que nunca poderia ser
       aplicada. */
    // Sem PA para pagar, também não rola: o dado travaria o painel numa ação
    // que o Atacar nunca deixaria aplicar.
    : tab === 'arma' ? !(arma && alvo) || foraDeAlcance || semFlecha || semPaParaAtaque
    // Largada de canalização e Ritual não rolam nada: o dado é o golpe, e o
    // golpe só acontece quando a magia sai.
    : tab === 'magia' ? (!magia || !alvo || magiaEmLargada || magiaBloqueada || foraDeAlcance || semPaParaAtaque)
    /* Sem PA, nenhuma aba rola (18/11/2026): rolar sem poder aplicar prendia
       o painel — o Cancelar some com a rolagem feita. Acontecia com só o
       ataque extra sobrando, ou com a instantânea da rodada já usada. */
    : tab === 'habilidade' ? !habilidadeSel || semPA
    : tab === 'tecnica_teste' ? (!tecnicaTesteSel || !tecBloqueio.pode
        || (tecPrecisaAlvo && tecAlvosEscolhidos.length === 0) || (!tecSemDado && semPaParaTecnica))
    : tab === 'resistencia' ? alvoResist == null || semPA
    : tab === 'apoio' ? alvoResist == null || apoioForaDeAlcance || semPaParaApoio
    : true;

  /* MODO AUTOMÁTICO NO PAINEL (08/11/2026). Com `auto` (a jogada que
     decidirJogadaAutomatica escolheu), o painel nasce na aba e no alvo dela,
     marca a arma/magia/técnica, e o resto é o caminho de sempre: o dado do
     painel rola sozinho ao abrir, a ação sai depois do dado assentar e o
     crítico abre o segundo dado, que também rola sozinho. Sem dado (largada
     de canalização, técnica de ativação livre), aplica direto. Se nada disso
     dá (o painel recusou), avisa a mesa por onAutoFalhou — a mesa passa a vez
     em vez de ficar parada. */
  const [autoFase, setAutoFase] = useState(auto ? 'escolher' : null);
  useEffect(() => {
    if (autoFase !== 'escolher' || !auto) return;
    if (auto.armaSlug || auto.armaNome) {
      const k = armas.findIndex((a) => (auto.armaSlug && a.slug === auto.armaSlug) || (!auto.armaSlug && a.nome === auto.armaNome));
      if (k >= 0) setArmaIdx(k);
    }
    /* A CURA DO AUTOMÁTICO (18/11/2026): o protetor e o cauteloso usam
       magia de apoio — o painel abre nela, no alvo que a jogada escolheu. */
    if (auto.magiaKey && auto.apoio) {
      const k = magiasApoio.findIndex((m) => m.key === auto.magiaKey);
      if (k >= 0) setApoioIdx(k);   // o nível: o padrão (nivelQueOKarmaPaga)
    } else if (auto.magiaKey) {
      const k = magias.findIndex((m) => m.key === auto.magiaKey);
      if (k >= 0) {
        setMagiaIdx(k);
        /* O KARMA DA COLUNA NO AUTOMÁTICO (14/11/2026). A coluna da magia de
           dano é o karma posto nela, e ninguém o escolhe no automático — com
           a criatura pagando como o PJ, ela atacaria na coluna 0. Põe o menor
           entre o nível (a coluna de antes) e o karma que sobra depois de
           pagar o nível. */
        const m = magias[k];
        if (escolheKarmaColuna && m) {
          // O nível que o karma paga (nivelQueOKarmaPaga), e o agressivo põe tudo o que sobra.
          const custo = nivelQueOKarmaPaga(m, ator.karma) != null ? nivelQueOKarmaPaga(m, ator.karma) : (Number(m.custo_karma) || 0);
          const sobra = Math.max(0, (Number(ator.karma) || 0) - custo);
          setKarmaColunaSel(auto.karmaTudo ? sobra : Math.min(Number(m.nivel) || 0, sobra));
        }
      }
    }
    if (auto.tecKey) setTecTesteKey(auto.tecKey);
    setAutoFase('rolar');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFase]);
  useEffect(() => {
    if (autoFase !== 'rolar') return undefined;
    const t = setTimeout(() => {
      setAutoFase('feito');
      if (mostraDado && !dadoDesabilitado && d20 == null) { setOverlayAberto('primario'); return; }
      if (podeAplicar) { aplicar(); return; }
      if (onAutoFalhou) onAutoFalhou();
    }, 500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFase]);

  /* Só o ícone do dado (02/09/2026); o rótulo vai pro tooltip do sistema. O
     d20 cru fica FORA do botão — dentro dele o círculo esticava em pílula. */
  // O verbo e o CUSTO da ação (1 PA, mais o karma quando é magia).
  const rotuloConfirmar = (() => {
    /* POR EXTENSO (08/11/2026, usuário: 'No botão "Usar (1 PA)" mude para
       "Usar 1 Ponto de Ação"'). O karma vai junto, também por extenso. */
    const sufKa = custoKarma > 0 ? (isEn ? ` and ${custoKarma} Karma` : ` e ${custoKarma} de Karma`) : '';
    const atacando = tab === 'arma' || tab === 'magia';
    const v = (tab === 'magia' && evocacaoAlvoPerdido) ? tb.verboConcluirEvocacao
            : (tab === 'magia' && magiaEmLargada) ? tb.verboEvocar
            : atacando ? tb.verboAtacar
            : tab === 'resistencia' ? tb.verboResistir
            : tb.verboUsar;
    // REGRA NOVA (revisão final): técnica modo 'total' é ativação livre — 0 PA.
    const custoPA = ((tab === 'tecnica_teste' && tecSemDado && !tecLivre.paga) || tab === 'item' || abaInstantanea) ? 0 : 1;   // item e instantânea: sem PA (18/11/2026)
    const pa = custoPA === 1 ? (isEn ? '1 Action Point' : '1 Ponto de Ação')
      : custoPA === 0 ? (isEn ? 'no Action Point' : 'sem Ponto de Ação')
      : (isEn ? `${custoPA} Action Points` : `${custoPA} Pontos de Ação`);
    return `${v} ${pa}${sufKa}`;
  })();
  /* Nas abas em que o dado vai na linha (14/09/2026), rolar JÁ é o golpe: o
     tooltip do dado carrega o verbo e o custo que eram do confirmar. */
  const rotuloDadoFinal = ABAS_DADO_NA_LINHA.includes(tab) && d20 == null
    ? `${rotuloDado} · ${rotuloConfirmar}` : rotuloDado;
  const conteudoDado = (
    <>
      <button className="btn-primary btn-sm" onClick={() => setOverlayAberto('primario')}
        disabled={dadoDesabilitado}
        aria-label={rotuloDadoFinal}
        onMouseEnter={abrirTip ? (e) => abrirTip(e, rotuloDadoFinal) : undefined}
        onMouseLeave={fecharTip || undefined}>
        <i className="ti ti-icosahedron" aria-hidden="true" />
        {/* Só o ícone (21/11/2026, usuário: 'o botão "Rolar o D20" vai ser só o
            ícone, sem o texto'): o nome fica no tooltip e no aria-label. */}
      </button>
      {d20 != null && !empateResist && <b className="dado-ov-trigger-num">{d20}</b>}
    </>
  );
  const botaoDado = mostraDado ? <div className="dado-ov-trigger">{conteudoDado}</div> : null;
  const chipResultado = (
    <>
      {tab !== 'resistencia' && res && (
        <span className="dado-ov-trigger-chip" style={{ color: res.cor, borderColor: res.cor }}>
          {isEn ? res.en : res.pt}
          {!res.erra && (tab === 'arma' || tab === 'magia') && ` · ${dano} ${tb.dano3}`}
        </span>
      )}
      {tab === 'resistencia' && resResist && (
        <span className={'dado-ov-trigger-chip resist-' + resResist}
          style={{ color: resResist === 'resistiu' ? '#a4cf85' : resResist === 'empate' ? 'var(--gold)' : '#d98a7a',
                   borderColor: 'currentColor' }}>
          {resResist === 'empate'    ? (tb.empateRoleDeNovo2)
           : resResist === 'resistiu' ? (tb.resistiu)
                                      : (tb.naoResistiu)}
        </span>
      )}
    </>
  );
  /* Confirmar a ação: só o ícone (02/09/2026). O verbo e o CUSTO (1 PA, mais o
     karma quando é magia) vão pro tooltip. O ícone acompanha a aba. */
  const botaoConfirmar = (() => {
    const atacando = tab === 'arma' || tab === 'magia';
    const rotulo = rotuloConfirmar;
    const ic = atacando ? 'ti-swords' : tab === 'resistencia' ? 'ti-shield' : 'ti-check';
    return (
      <button className="btn-primary btn-sm atacar-confirmar" disabled={!podeAplicar}
        onClick={aplicar} aria-label={rotulo}
        onMouseEnter={abrirTip ? (e) => abrirTip(e, rotulo) : undefined}
        onMouseLeave={fecharTip || undefined}>
        <i className={'ti ' + ic} aria-hidden="true" />
        {/* SÓ O ÍCONE (30/11/2026, usuário: '"Usar 1 ponto de ação" deve ser
            padronizado assim também, apenas com o ícone igual o botão' [do
            dado]). O verbo e o custo ficam no balão e no aria-label. */}
      </button>
    );
  })();
  const dadoNaLinha = ABAS_DADO_NA_LINHA.includes(tab);
  // Na linha: o dado, ou — técnica de ativação livre, largada de magia, magia
  // de efeito sem teste — o confirmar no lugar dele.
  const acaoNaLinha = dadoNaLinha
    ? (mostraDado ? botaoDado : (['tecnica_teste', 'magia', 'apoio'].includes(tab) ? botaoConfirmar : null))
    : tab === 'item' ? botaoConfirmar : null;
  // Rolagem pendente sem aplicar numa aba de dado: o confirmar volta, no rodapé.
  const confirmarNoRodape = tab === 'item' ? false
    : (dadoNaLinha ? (mostraDado && d20 != null) : true);

  return (
    <div className="atacar acao">
      {/* Tabs + combatente atual */}
      {/* Travadas inteiras quando temRolagemPendente: trocar de aba reseta
          d20/d20Critico (ver trocaTab) e por padrão SelectPill de arma/alvo/
          técnica/etc já travam nesse estado — mas as próprias abas não
          travavam, permitindo escapar de uma rolagem já feita (ex.: Arma
          rolou Falha Crítica → trocar pra Resistência ou Item some com o
          resultado sem custo). Fecha essa brecha: nenhuma aba é trocável
          enquanto há rolagem pendente, só Atacar/Usar/Resistir. */}
      {/* Aba desativada DIZ POR QUÊ (13/09/2026): o motivo vive num invólucro
          (data-motivo + tooltip) porque botão desativado não recebe o mouse.
          Rolagem pendente não entra: o aviso "Já rolou" já explica. */}
      {/* A barra de abas SÓ sem abaUnica — e a mesa não abre mais assim (10/11/2026,
          usuário: "O card de ações não terá mais abas, pois o menu aparece do lado
          direito"): todo botão, a evocação pronta e o automático passam abaUnica. */}
      {!abaUnica && (
      <div className="acao-tabs">
        {(() => {
          const comMotivo = (motivo, botao) => (motivo ? (
            <span className="acao-tab-wrap" data-motivo={motivo}
              onMouseEnter={abrirTip ? (e) => abrirTip(e, motivo) : undefined}
              onMouseLeave={fecharTip || undefined}>{botao}</span>
          ) : botao);
          const motivoArma = armas.length === 0 ? (isEn ? 'No weapon in hand.' : 'Nenhuma arma empunhada.')
            : !podeAtacarAgora(ator) ? tb.semAtacarBloqueado : null;
          const motivoTec = semTecTeste ? tb.esteLutadorNaoTem2
            : !podeUsarTecnicaAgora(ator) ? tb.semTecnicasBloqueado : null;
          const motivoHab = semHab ? tb.esteLutadorNaoTem : null;
          /* Evocação pronta: só a aba dela fica aberta. Qualquer outra ação
             derruba a canalização (quebrarConcentracao) — e o karma já foi. */
          const abaDaEvocacao = evMagiaIdx >= 0 ? 'magia' : (evApoioIdx >= 0 ? 'apoio' : null);
          const motivoEv = (aba) => (abaDaEvocacao && aba !== abaDaEvocacao
            ? interpolate(tb.evocacaoTravaAbas, { nome: ator.evocando.magia_nome || evProntaKey }) : null);
          const aba = (chave, motivo, classe, icone, rotulo) => {
            const m = motivo || motivoEv(chave);
            return (
              <React.Fragment key={chave}>
                {comMotivo(m, (
                  <button className={'acao-tab' + (classe ? ' ' + classe : '') + (tab === chave ? ' on' : '')}
                    onClick={() => trocaTab(chave)} disabled={!!m || temRolagemPendente}>
                    <i className={'ti ' + icone} aria-hidden="true" />{rotulo}
                  </button>
                ))}
              </React.Fragment>
            );
          };
          return (
            <>
              {aba('arma', motivoArma, '', 'ti-sword', tb.arma)}
              {aba('habilidade', motivoHab, '', 'ti-list-check', tb.habilidade)}
              {aba('tecnica_teste', motivoTec, '', 'ti-bolt', tb.tecnica)}
              {/* A aba Resistência saiu em 14/09/2026 (pedido do usuário). */}
              {!semItem && aba('item', null, '', 'ti-bottle', tb.item)}
              {/* UMA aba para todas as magias (13/09/2026) — ver opcoesMagias.
                  Entra no fluxo de ataque quando há magia de ataque e alvo
                  para ela; senão, no de efeito. */}
              {(podeMagia || temApoio) && (() => {
                const chave = (tab === 'magia' || tab === 'apoio') ? tab
                  : ((podeMagia && (alvos.length > 0 || !temApoio)) ? 'magia' : 'apoio');
                const m = motivoEv('magia') && motivoEv('apoio');
                return (
                  <React.Fragment key="magias">
                    {comMotivo(m, (
                      <button className={'acao-tab acao-tab-magia' + ((tab === 'magia' || tab === 'apoio') ? ' on' : '')}
                        onClick={() => { if (tab !== chave) trocaTab(chave); }}
                        disabled={!!m || temRolagemPendente}>
                        <i className="ti ti-sparkles" aria-hidden="true" />{/* "Magia", no singular, desde 14/09/2026 */}{tb.magia || (isEn ? 'Spell' : 'Magia')}
                      </button>
                    ))}
                  </React.Fragment>
                );
              })()}
            </>
          );
        })()}
      </div>
      )}

      {/* O PASSE DA AÇÃO (08/11/2026, usuário: "reformular completamente usando
          impeccable o modal das ações em combate […] um visual novo e bonito,
          seguindo nosso layout"). Os números da decisão numa fileira de
          células, como o Estudar e o painel da mesa: quantas ações sobram, a
          coluna (ou a resistência do alvo), o alcance, a distância e o custo.
          Só entra a célula que tem o que dizer. */}
      {(() => {
        const custoPA = ((tab === 'tecnica_teste' && tecSemDado && !tecLivre.paga) || tab === 'item' || abaInstantanea) ? 0 : 1;
        /* O karma do APOIO também (08/11/2026): só a magia de ataque punha o
           KA no custo, e o apoio sem karma travava o Usar sem dizer por quê.
           Concluindo uma canalização, o karma já foi pago. */
        const custoKA = tab === 'magia' ? custoKarma
          : (tab === 'apoio' && apoioSel && !evocandoAgora) ? (apoioSel.custo_karma || 0) : 0;
        const faltaKA = custoKA > 0 && (ator.karma || 0) < custoKA;
        /* AÇÕES = QUANTO GASTA / QUANTO TEM (11/11/2026, usuário: "No card de
           atacar, remova 'pontos de ação' pois já temos o card 'ações', nele
           teremos sempre 'quanto gasta/quanto tem'"). */
        const celulas = [
          ['acoes', isEn ? 'Actions' : 'Ações', <>{custoPA}<small>/{ator.pa_rest || 0}</small></>],
          (tab === 'apoio' || tab === 'resistencia') && alvoResist != null
            ? ['resist', isEn ? 'Resistance' : 'Resistência', alvoResist]
            /* A Técnica também mostra a coluna aqui (30/11/2026, usuário: "O modal
               de ações de técnica está de um jeito, de magia está de outro, de
               habilidade está de outro. Padronize!"): a lista Total/PA/Uso que
               ficava embaixo saiu — o total É a coluna que rola, e o uso ganha
               a célula dele. */
            : colunaClamped != null ? ['coluna', isEn ? 'Column' : 'Coluna', colunaClamped] : null,
          tab === 'tecnica_teste' && tecnicaTesteSel && tecnicaTesteSel.uso
            ? ['uso', isEn ? 'Use' : 'Uso', tecnicaTesteSel.uso] : null,
          alcanceAcao != null && (tab === 'arma' || tab === 'magia')
            ? ['alcance', isEn ? 'Reach' : 'Alcance', <>{alcanceAcao}<small> m</small></>] : null,
          distanciaAoAlvo != null && (tab === 'arma' || tab === 'magia')
            ? ['dist', isEn ? 'Distance' : 'Distância', <>{distanciaAoAlvo}<small> m</small></>] : null,
          // O karma, quando a ação pede, ganha a própria célula, só com o número.
          custoKA > 0 ? ['karma', 'Karma', custoKA] : null,
        ].filter(Boolean);
        return (
          <div className="mn-passe acao-passe" aria-live="polite">
            {celulas.map(([k, rot, val]) => (
              <div key={k} className={'mn-celula acao-passe-' + k}>
                <span className="mn-rotulo">{rot}</span>
                <span className={'mn-celula-valor' + (k === 'karma' && faltaKA ? ' mn-celula-valor--alerta' : '')}>{val}</span>
              </div>
            ))}
            {faltaKA && (
              <p className="acao-passe-motivo" role="status">
                {/* Curto (30/11/2026, usuário: 'Altere o texto … para "karma insuficiente"'). */}
                {isEn ? 'Not enough karma' : 'Karma insuficiente'}
              </p>
            )}
          </div>
        );
      })()}

      {/* Provocado (14/09/2026): diz POR QUE só um alvo aparece na lista. */}
      {provocador && (tab === 'arma' || tab === 'magia' || tab === 'tecnica_teste') && (
        <p className="atacar-aviso-vazio acao-provocado" role="status">
          {interpolate(tb.provocadoPor, { nome: provocador.nome })}
        </p>
      )}

      {tab === 'arma' && !podeAtacarAgora(ator) ? (
        <p className="atacar-aviso-vazio">
          {tb.semAtacarBloqueado}
        </p>
      ) : (tab === 'arma' || tab === 'magia') && armas.length === 0 && !podeMagia ? (
        <p className="atacar-aviso-vazio">
          {tb.semAcoesDeCombate}
        </p>
      ) : (tab === 'arma' || tab === 'magia') && alvos.length === 0 && !resolvendoEvocacao ? (
        <>
          {/* Sem alvo para magia de ATAQUE, o seletor continua à mão: numa aba
              só, é por ele que se chega às magias de efeito (13/09/2026). */}
          {tab === 'magia' && temApoio && (
            <div className="atacar-row2">
              <SelectPill label={tb.magia} value={valorMagiaEscolhida}
                disabled={temRolagemPendente || evMagiaIdx >= 0 || evApoioIdx >= 0}
                onChange={escolherMagia} options={opcoesMagias} />
            </div>
          )}
          <p className="atacar-aviso-vazio">{tb.semAlvosValidos}</p>
        </>
      ) : (
      <>
      {tab === 'arma' && (
        <>
          {/* Arma · Alvo · dado, na mesma linha (14/09/2026). */}
          <div className="atacar-row-acao atacar-row-dado-inline">
            <SelectPill
              label={tb.arma}
              value={armaIdx}
              disabled={temRolagemPendente}
              onChange={(v) => { setArmaIdx(parseInt(v, 10)); setTecIdx(-1); setD20(null); }}
              options={armas.map((a, i) => ({
                value: i,
                label: a.nome,
              }))}
            />
            {/* Qual flecha o arco dispara (28/09/2026). Só aparece com arco e
                flecha no inventário; sem nenhuma, o rodapé avisa. */}
            {flechasDoArco && flechasDoArco.length > 0 && (
              <SelectPill
                label={isEn ? 'Arrow' : 'Flecha'}
                value={flechaEscolhida ? flechaEscolhida.slug : ''}
                disabled={temRolagemPendente}
                onChange={(v) => setFlechaSlug(v)}
                options={flechasDoArco.map((f) => ({ value: f.slug, label: `${f.nome} ×${f.quantidade}` }))}
              />
            )}
            <SelectPill
              label={tb.alvo}
              value={alvoIdx}
              disabled={temRolagemPendente}
              onChange={(v) => { const k = parseInt(v, 10); setAlvoIdx(k); alvoDesejado.current = alvos[k] ? alvos[k].inst_id : null; setD20(null); }}
              options={alvos.map((p, i) => {
                const d = distanciaEntre(ator, p);
                const longe = alcanceAcao != null && !alvoNoAlcance(ator, p, alcanceAcao);
                return { value: i, label: p.nome + (longe ? ` · ${d} m` : '') };
              })}
            />
            {acaoNaLinha}
          </div>
            {/* Descrição da arma escolhida (14/09/2026), do catálogo de itens. */}
            {(() => {
              const cat = arma && arma.slug && catalogos.catalogoBySlug ? catalogos.catalogoBySlug[arma.slug] : null;
              const desc = cat && cat.descricao;
              return desc ? <p className="acao-efeito-texto acao-arma-descricao">{desc}</p> : null;
            })()}
            {/* Alvos ALÉM do principal. Mesmo padrão visual da multisseleção
                de aliados da técnica, mas sobre inimigos. O principal fica
                fora da lista — ele já está escolhido no seletor acima.

                Serve Golpe Giratório (aba Arma, teto do status_temp) E as
                magias multi-alvo (aba Magia, teto do registro): Dardos de
                Gelo 3, Raio Elétrico 2, Dardos de Luz 2, Meteoros 5. */}
            {golpeMultiAlvo && alvosExtrasOpcoes.length > 0 && (
              <div className="acao-aliados">
                <span className="acao-aliados-lbl">
                  {interpolate(tb.golpeAlvosExtrasRotulo, {
                    atual: alvosExtrasValidos.length, max: tetoAlvosGolpe - 1,
                  })}
                </span>
                {alvosExtrasOpcoes.map((p) => {
                  const marcado = alvosExtrasValidos.includes(p.inst_id);
                  return (
                    <label key={p.inst_id} className={'acao-aliado' + (marcado ? ' on' : '')}>
                      <input
                        type="checkbox"
                        checked={marcado}
                        disabled={temRolagemPendente || (!marcado && golpeMultiCheio)}
                        onChange={() => setAlvosExtras((atual) => (
                          marcado ? atual.filter((id) => id !== p.inst_id) : [...atual, p.inst_id]
                        ))}
                      />
                      {p.nome}
                    </label>
                  );
                })}
              </div>
            )}
            {/* "Técnica (opcional)" saiu da aba Arma em 14/09/2026 (pedido do
                usuário): técnica se usa pela aba Técnica. */}

        </>
      )}

      {tab === 'magia' && (
        <>
          {/* Magia · Alvo · dado (ou usar), na mesma linha (14/09/2026). */}
          <div className="atacar-row-acao atacar-row-dado-inline">
            {/* Seletor ÚNICO da aba Magias (ver opcoesMagias): todas as
                magias, de ataque e de efeito. Trocar de magia zera o nível; o
                ritual fica visível e desabilitado; magia de item leva o nome
                do item. Evocação pronta trava a escolha. */}
            <SelectPill
              label={tb.magia}
              value={valorMagiaEscolhida}
              disabled={temRolagemPendente || evMagiaIdx >= 0 || evApoioIdx >= 0}
              onChange={escolherMagia}
              options={opcoesMagias}
            />
            <SelectPill
              label={tb.alvo}
              value={alvo ? Math.max(0, alvos.indexOf(alvo)) : alvoIdx}
              disabled={temRolagemPendente || resolvendoEvocacao}
              onChange={(v) => { const k = parseInt(v, 10); setAlvoIdx(k); alvoDesejado.current = alvos[k] ? alvos[k].inst_id : null; setD20(null); }}
              options={alvos.map((p, i) => ({ value: i, label: p.nome }))}
            />
            {/* NÍVEL — escolha do jogador, e é ele que define o karma
                (12/09/2026). Em barra desde 14/09/2026 (NivelMagiaBarra).
                Dentro dos campos desde 08/11/2026: escolhe-se antes de rolar. */}
            {magiaBase && magia && (
              <div className="acao-campo-largo">
                <span className="acao-campo-rot">{isEn ? 'Level' : 'Nível'}</span>
                <NivelMagiaBarra niveis={magiaBase.niveis && magiaBase.niveis.length ? magiaBase.niveis : [magia.nivel]}
                  valor={magia.nivel}
                  disabled={temRolagemPendente || resolvendoEvocacao}
                  onChange={(n) => { setNivelMagiaSel(n); setD20(null); }}
                  isEn={isEn} />
              </div>
            )}
            {magia && escolheKarmaColuna && (
              <div className="acao-campo-largo">
                <KarmaColunaCampo
                  valor={karmaDaColuna}
                  max={resolvendoEvocacao ? karmaDaColuna : karmaLivreColuna}
                  custoNivel={resolvendoEvocacao ? 0 : (magia.custo_karma || 0)}
                  karmaAtual={ator.karma || 0}
                  travado={temRolagemPendente || resolvendoEvocacao}
                  pago={resolvendoEvocacao}
                  onChange={(v) => { setKarmaColunaSel(v); setD20(null); }}
                  isEn={isEn} />
              </div>
            )}
            {acaoNaLinha}
          </div>

          <DescricaoDaMagia magia={magia} isEn={isEn} />

          {/* Evocação pronta: o que fazer agora (13/09/2026). */}
          {resolvendoEvocacao && (
            <p className="acao-efeito-texto magia-largada-instrucao">
              {interpolate(evocacaoAlvoPerdido ? tb.magiaProntaAlvoPerdido : tb.magiaPronta, { nome: magia.nome })}
            </p>
          )}

          {/* Canalizando esta magia: o que falta. O dado não aparece nesta
              fase, então sem este aviso o painel ficaria mudo. */}
          {ator.evocando && magia && ator.evocando.magia_key === magia.key
            && ator.evocando.rodadas_rest > 0 && (
            <p className="acao-karma-line">
              {interpolate(tb.magiaEvocando, {
                nome: magia.nome, n: ator.evocando.rodadas_rest,
              })}
            </p>
          )}
          {/* Largada: o jogador precisa saber que vai ficar N rodadas parado
              ANTES de gastar o karma. A vez dele passa sozinha até a magia
              sair (regra do usuário, 11/09/2026). */}
          {magiaEmLargada && (
            <p className="acao-karma-line">
              {interpolate(tb.magiaEvocacaoAviso, { n: magia.evocacao_rodadas })}
            </p>
          )}
          {/* "Estou clicando em atacar usando magia da espada Sagae, não consigo
              clicar para usar PA." (13/09/2026) — o Atacar estava habilitado;
              o que ficava cinza era o DADO, que na largada não rola. A tela não
              dizia qual botão apertar. */}
          {magiaEmLargada && (
            <p className="acao-efeito-texto magia-largada-instrucao">{tb.magiaLargadaInstrucao}</p>
          )}
          {faseMagiaPainel === 'bloqueada' && (
            <p className="acao-karma-line">{tb.magiaRitual}</p>
          )}
          {motivoMilagre(magia) && (
            <p className="acao-karma-line">{motivoMilagre(magia)}</p>
          )}
          {motivoAlvoMilagre && typeof motivoMilagreLabel === 'function' && (
            <p className="acao-karma-line">{motivoMilagreLabel(motivoAlvoMilagre, lang === 'en')}</p>
          )}
          {/* 1 rodada: rola agora, o efeito sai no fim da rodada (28/09/2026). */}
          {magia && magia.evocacao_rodadas === 1 && !resolvendoEvocacao && (
            <p className="acao-karma-line">{avisoFimDaRodada}</p>
          )}

          {/* O "Karma insuficiente" do rodapé saiu (30/11/2026, usuário: "está
              redundante"): o passe já diz, em brasa. */}
        </>
      )}

      {/* Tab Habilidade */}
      {tab === 'habilidade' && (
        semHab ? (
          <p className="atacar-aviso-vazio">
            {tb.esteLutadorNaoTem}
          </p>
        ) : (
          <>
            {/* Preso (30/11/2026): o resultado que solta é o acerto de quem prendeu. */}
            {estaPreso(ator) && (() => {
              const dif = dificuldadeDeEscapar(ator);
              const nome = (dif && dif.nome) || (isEn ? 'that result' : 'esse resultado');
              return (
                <p className="batalha-modal-nota">
                  {isEn ? `Held. To break free, roll Escape and get ${nome} or better.`
                    : `Preso. Para se soltar, role Escapar e tire ${nome} ou melhor.`}
                </p>
              );
            })()}
            {/* Habilidade · Dificuldade · dado, na mesma linha (14/09/2026). */}
            <div className="atacar-row-acao atacar-row-dado-inline">
            <SelectPill
              label={tb.habilidade}
              value={habKey || ''}
              disabled={temRolagemPendente}
              onChange={(v) => { setHabKey(v); setD20(null); }}
              options={habilidadesAtor.map((h) => ({
                value: h.key,
                label: h.nome,
              }))}
            />
            {/* DIFICULDADE — a mesma escala da ficha, pelos mesmos rótulos
                (D20_DIF_LABEL). Sem ela a aba rolava e não dizia nada: o
                Mestre via "Difícil" na tela e tinha que julgar de cabeça se
                aquilo passava no que ele havia pedido. */}
            <SelectPill
              label={tb.dificuldade || 'Dificuldade'}
              value={habDificuldade}
              disabled={temRolagemPendente}
              onChange={(v) => { setHabDificuldade(v); setD20(null); }}
              options={Object.keys(D20_QUALIDADE_MINIMA).map((id) => ({
                value: id,
                label: (D20_DIF_LABEL[id] || {})[isEn ? 'en' : 'pt'] || id,
              }))}
            />
            {acaoNaLinha}
            </div>
            {habPassosDif !== 0 && habDificuldadeEfetiva !== habDificuldade && (
              <p className="acao-efeito-texto">
                {/* Quem deslocou: a magia ativa, a armadura da restrição, ou as duas. */}
                {(() => {
                  const arm = Number(habilidadeSel && habilidadeSel.passos_armadura) || 0;
                  const mag = habPassosDif - arm;
                  if (arm && mag) return isEn ? 'With active spells and armor: ' : 'Com magia ativa e armadura: ';
                  if (arm) return isEn ? 'With this armor: ' : 'Com esta armadura: ';
                  return isEn ? 'With active spells: ' : 'Com magia ativa: ';
                })()}
                {(D20_DIF_LABEL[habDificuldade] || {})[isEn ? 'en' : 'pt'] || habDificuldade}
                {' → '}
                <strong>{(D20_DIF_LABEL[habDificuldadeEfetiva] || {})[isEn ? 'en' : 'pt'] || habDificuldadeEfetiva}</strong>
              </p>
            )}
            {habilidadeSel && habilidadeSel.descricao && (
              <p className="acao-efeito-texto">{habilidadeSel.descricao}</p>
            )}
            {res && (
              passouNoTesteDeHabilidade(res.q, habDificuldadeEfetiva)
                ? <p className="acao-efeito-texto">{tb.testePassou || 'Passou no teste.'}</p>
                : <div className="err-msg">{tb.testeFalhou || 'Falhou no teste.'}</div>
            )}
          </>
        )
      )}

      {/* Tab Técnica (teste — independente de arma) */}
      {tab === 'tecnica_teste' && (
        semTecTeste ? (
          <p className="atacar-aviso-vazio">
            {tb.esteLutadorNaoTem2}
          </p>
        ) : !podeUsarTecnicaAgora(ator) ? (
          <p className="atacar-aviso-vazio">
            {tb.semTecnicasBloqueado}
          </p>
        ) : (
          <>
            {/* Técnica · Alvo · dado, na mesma linha (14/09/2026). */}
            <div className="atacar-row-acao atacar-row-dado-inline">
            <SelectPill
              label={tb.tecnica}
              value={tecTesteKey || ''}
              disabled={temRolagemPendente}
              onChange={(v) => { setTecTesteKey(v); setD20(null); }}
              options={tecnicas.map((t) => ({
                value: t.key,
                label: t.nome,
              }))}
            />
            {/* C1 (revisão final): seletor de alvo PRÓPRIO da técnica, para
                as 5 de alvo único ('inimigo' — sangramento, expectativa,
                resguardar, pressionar_oponente, posicionamento). Antes o
                efeito caía em alvos[alvoIdx], estado COMPARTILHADO com a aba
                Arma: o jogador não escolhia e a tela não dizia quem foi.
                Molde copiado do seletor de alvo da aba Arma (tb.alvo). */}
            {tecAlvoUnico && (
              <SelectPill
                label={tb.alvo}
                value={tecAlvoIdx}
                disabled={temRolagemPendente}
                onChange={(v) => { setTecAlvoIdx(parseInt(v, 10)); setD20(null); }}
                options={alvos.map((p, i) => ({ value: i, label: p.nome }))}
              />
            )}
            {acaoNaLinha}
            </div>

            {/* ══ O MOLDE DA JANELA DE USAR, NA ABA (28/10/2026) ═══════════
                "Não precisa inserir a técnica no trilho, mas quando chamada
                na batalha, deve trazer o layout novo." (usuário)

                A técnica não virou janela: ela é ABA de um painel que tem
                rodapé próprio (o dado e o Atacar), e o seletor de técnica e o
                de alvo continuam SelectPill, como nas abas irmãs — uma aba
                com idioma próprio no mesmo painel seria estranha ao lado das
                outras. O que entrou no molde é o CORPO, na ordem de sempre:

                  frase    o que a técnica faz — 16px/1.7, tinta-2
                  quadro   total, PA e uso, com réguas de bronze
                  escolha  os aliados, em pílulas
                  brasa    o que bloqueia, dizendo por quê

                De passagem, o quadro mostra o que a aba NUNCA mostrou: o
                total que vai rolar, o PA que sai e se a técnica é de um uso
                só. Estava tudo escondido atrás do nome no seletor. */}
            <div className="mn-janela-corpo acao-tecnica-corpo">
              {/* O efeito no mesmo bloco de texto das abas irmãs (30/11/2026). */}
              {tecnicaTesteSel && tecnicaTesteSel.efeito && (
                <p className="acao-efeito-texto">{tecnicaTesteSel.efeito}</p>
              )}

              {/* O quadro Total / Pontos de Ação / Uso saiu para o passe (30/11/2026). */}

              {/* Os aliados em PÍLULAS, não em caixas de marcar: é a mesma
                  escolha-de-vários do resto do sistema, e a caixa pequena ao
                  lado do nome era o único resto de formulário no painel.
                  Lotado o teto, quem está fora desliga — e continua legível. */}
              {tecMultiAlvo && (
                <section className="mn-janela-escolha">
                  <h4 className="mn-rotulo">
                    {interpolate(tb.tecnicaAliadosRotulo, { atual: tecAliados.length, max: tecRegistro.maxAlvos })}
                  </h4>
                  <div className="mn-janela-pilulas">
                    {tecAliadosOpcoes.map((p) => {
                      const marcado = tecAliados.includes(p.inst_id);
                      return (
                        <button key={p.inst_id} type="button"
                          className={'mn-janela-pilula acao-aliado' + (marcado ? ' on' : '')}
                          aria-pressed={marcado}
                          // Teto de maxAlvos: quem não está marcado trava quando lota.
                          disabled={!marcado && tecMultiCheio}
                          onClick={() => setTecAliados((atual) => (
                            marcado ? atual.filter((id) => id !== p.inst_id) : [...atual, p.inst_id]
                          ))}>
                          {p.nome}
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {!tecBloqueio.pode && (
                <p className="mn-janela-falta">
                  {tecBloqueio.motivo === 'arma'
                    // Por extenso, com a arma na mão (13/09/2026).
                    ? motivoArmaTecnica(tecnicaTesteSel, arma, catalogos, isEn)
                    : tecBloqueio.motivo === 'armadura'
                    ? `${interpolate(tb.tecnicaExigeArmadura, { grupo: tecnicaTesteSel.grupo_armaduras })} ${isEn ? 'Current armor' : 'Armadura atual'}: ${(ator.defesa_sigla || 'L').toUpperCase()}.`
                    : tecBloqueio.motivo === 'livre_usada'
                    ? tb.tecnicaGratuitaJaUsada
                    : tb.tecnicaUsoUnicoJaUsada}
                </p>
              )}
              {tecRegistro && tecRegistro.parcial === 'ignora_armadura' && (
                <p className="mn-janela-detalhe">
                  {tb.tecnicaParcialIgnoraArmadura}
                </p>
              )}
            </div>
          </>
        )
      )}

      {/* Tab Resistência */}
      {tab === 'resistencia' && (
        <>
          {/* RF/RM e as forças abaixo travam com temRolagemPendente: sem a
              trava, dava pra rolar, não gostar do resultado, trocar RF↔RM
              (ou mudar a força) e sumir com o d20 pelo useEffect que
              reseta a rolagem nesses casos — reabrindo a chance de rolar
              de novo mesmo sem trocar de aba. */}
          {/* RF/RM na MESMA linha das duas forças (02/09/2026) — eram uma
              fileira própria acima. São o mesmo assunto: o par escolhe QUAL
              resistência, os dois campos dizem os valores dela. */}
          <div className="atacar-row2 com-resist-tipo">
            <div className="teste-resist-tipo">
              <button className="btn-ghost btn-sm polo-btn"
                data-on={resTipo === 'rf' ? 'true' : undefined}
                disabled={temRolagemPendente}
                onClick={() => { setResTipo('rf'); }}>RF</button>
              <button className="btn-ghost btn-sm polo-btn"
                data-on={resTipo === 'rm' ? 'true' : undefined}
                disabled={temRolagemPendente}
                onClick={() => { setResTipo('rm'); }}>RM</button>
            </div>
            {/* Seletor do sistema no lugar do <input type="number"> (22/10/2026). */}
            <div className="motor-field">
              <span>{tb.forcaDeAtaque}</span>
              <QuantidadeStepper value={forcaAtaque} min={1} max={20} disabled={temRolagemPendente}
                label={tb.forcaDeAtaque}
                onChange={(nv) => { setForcaAtaque(_clamp1a20(nv)); setD20(null); }} />
            </div>
            <div className="motor-field">
              <span>
                {tb.forcaDeDefesa}
                <em className="atacar-resist-label">
                  ({resTipo.toUpperCase()}{isPJ ? ` · ${tb.auto}` : ''})
                </em>
              </span>
              <QuantidadeStepper value={forcaDefesa} min={1} max={20} disabled={isPJ || temRolagemPendente}
                label={tb.forcaDeDefesa}
                onChange={(nv) => { setForcaDefesa(_clamp1a20(nv)); setD20(null); }} />
            </div>
          </div>
        </>
      )}

      {tab === 'apoio' && (
        magiasApoio.length === 0 ? (
          <p className="atacar-aviso-vazio">{tb.semMagiasDeApoio}</p>
        ) : (
          <>
            {/* Magia · Alvo · dado (ou usar), na mesma linha (14/09/2026). */}
            <div className="atacar-row-acao atacar-row-dado-inline">
              {/* O MESMO seletor da parte de ataque (opcoesMagias). */}
              <SelectPill
                label={tb.magia}
                value={valorMagiaEscolhida}
                disabled={temRolagemPendente || evMagiaIdx >= 0 || evApoioIdx >= 0}
                onChange={escolherMagia}
                options={opcoesMagias}
              />
              <SelectPill
                label={tb.alvo}
                value={alvoApoioIdx}
                disabled={temRolagemPendente || alvosApoio.length <= 1}
                onChange={(v) => { const k = parseInt(v, 10); setAlvoApoioIdx(k); alvoDesejado.current = alvosApoio[k] ? alvosApoio[k].inst_id : null; setD20(null); }}
                options={alvosApoio.map((q, i) => ({
                  value: i,
                  label: q.nome + (mesmoParticipante(q, ator) ? tb.voce : ''),
                }))}
              />
              {/* Mesma barra de nível da aba Magia — e o mesmo motivo: o nível é
                  escolha do jogador, e é ele que define o karma. Canalizando, o
                  nível é o da largada. Dentro dos campos desde 08/11/2026. */}
              {apoioBase && apoioSel && (
                <div className="acao-campo-largo">
                  <span className="acao-campo-rot">{isEn ? 'Level' : 'Nível'}</span>
                  <NivelMagiaBarra niveis={apoioBase.niveis && apoioBase.niveis.length ? apoioBase.niveis : [apoioSel.nivel]}
                    valor={apoioSel.nivel}
                    disabled={temRolagemPendente || !!evocandoAgora}
                    onChange={(n) => { setNivelApoioSel(n); setD20(null); }}
                    isEn={isEn} />
                </div>
              )}
              {acaoNaLinha}
            </div>
            <DescricaoDaMagia magia={apoioSel} isEn={isEn} />
            {/* O "Efeito: …" saiu (30/11/2026, usuário: "não precisa mostrar
                'efeito', pois já estamos mostrando 'nível'"). */}
            {false && apoioSel && (
              <div className="acao-item-efeito">
                <strong>{tb.efeito}:</strong>{' '}
                {/* resumoEfeitoMagia lê o texto do nível e lista TODOS os
                    efeitos. Antes esta linha mostrava só velocidade, e a
                    Bênção aparecia como "0 Velocidade" — afirmação errada,
                    pior que nenhuma. Fallback pro formato antigo quando a
                    magia não tem entrada no registro. */}
                {(() => {
                  const partes = resumoEfeitoMagia(apoioSel, tb);
                  return partes.length
                    ? partes.join(', ')
                    : `${apoioSel.mod_vb > 0 ? '+' : ''}${apoioSel.mod_vb} ${tb.velocidade}`;
                })()}
                {' · '}
                {apoioSel.concentracao
                  ? tb.concentracao
                  : apoioSel.rodadas != null
                    ? interpolate(tb.porRodadas, { n: apoioSel.rodadas })
                    : tb.ateOFimDa}
              </div>
            )}
            {apoioSel && apoioSel.concentracao && (
              <p className="acao-karma-line">{tb.avisoConcentracao}</p>
            )}
            {/* CANALIZAÇÃO EM CURSO tem precedência sobre o aviso: quem já
                está evocando não precisa ler de novo o que vai acontecer —
                precisa ver quantas rodadas faltam. */}
            {evocandoAgora && (
              <p className="acao-karma-line">
                {interpolate(tb.magiaEvocando, {
                  nome: (apoioEvocando && apoioEvocando.nome) || evocandoAgora.magia_key,
                  n: evocandoAgora.rodadas_rest,
                })}
              </p>
            )}
            {/* Aviso da largada: o jogador precisa saber ANTES de gastar o
                karma que vai ficar preso N rodadas, e o que derruba. */}
            {!evocandoAgora && apoioSel && apoioSel.evocacao_rodadas === 1 && (
              <p className="acao-karma-line">{avisoFimDaRodada}</p>
            )}
            {!evocandoAgora && apoioSel && apoioSel.evocacao_rodadas > 1 && (
              <p className="acao-karma-line">
                {interpolate(tb.magiaEvocacaoAviso, { n: apoioSel.evocacao_rodadas })}
              </p>
            )}
            {apoioSel && apoioSel.evocacao_bloqueada && (
              <p className="acao-karma-line">{tb.magiaRitual}</p>
            )}
            {motivoMilagre(apoioSel) && (
              <p className="acao-karma-line">{motivoMilagre(apoioSel)}</p>
            )}
            {/* A metade que a Fase 1 não automatiza vai para a tela, não só
                para o log — Força Mútua confere a raça, não o vínculo. */}
            {apoioSel && apoioSel.parcial === 'elo_animal' && (
              <p className="acao-karma-line">{tb.magiaParcialElo}</p>
            )}
            {/* Quem resiste é o alvo (18/11/2026): ele rola 2d10 ou aceita. */}
            {apoioSel && apoioSel.resistencia && (
              <p className="acao-karma-line">
                {isEn
                  ? `The target tests ${apoioSel.resistencia === 'rm' ? 'magic' : 'physical'} resistance afterwards — it may roll or accept.`
                  : `O alvo testa a resistência ${apoioSel.resistencia === 'rm' ? 'mágica' : 'física'} depois — pode rolar ou aceitar.`}
              </p>
            )}
            {/* De onde a magia vem, e o que isso custa. O karma zero precisa
                de explicação na tela, senão parece bug. */}
            {/* A escuridão cobra caro e é fácil de esquecer: sem este aviso o
                jogador vê a coluna baixa e não sabe por quê. */}
            {penalidadeDeVisibilidade(ator, visibilidade) !== 0 && (
              <div className="err-msg">
                {interpolate(tb.naoEnxerga || 'Você não enxerga: {n} de coluna.',
                  { n: penalidadeDeVisibilidade(ator, visibilidade) })}
              </div>
            )}
            {apoioSel && apoioSel.item && (
              <p className="acao-efeito-texto">
                {interpolate(
                  apoioSel.item.consumivel
                    ? (tb.magiaDeItemConsumivel || 'Vem de {item} — não custa karma, e o item é consumido.')
                    : (tb.magiaDeItem || 'Vem de {item} — não custa karma.'),
                  { item: apoioSel.item.nome })}
              </p>
            )}
            {/* TESTE DE HABILIDADE DO CONJURADOR (Proteção Natural).
                Três estados, e cada um precisa dizer coisa diferente: falta a
                habilidade na ficha (não dá pra rolar), ainda não rolou (o que
                vai ser exigido), e já rolou (passou ou não). */}
            {magiaPedeTeste && semHabDoTeste && (
              <div className="err-msg">
                {interpolate(tb.magiaTesteSemHabilidade || 'Esta magia exige um teste de {h}, e este lutador não tem essa habilidade.',
                  { h: apoioSel.teste_habilidade.habilidade })}
              </div>
            )}
            {magiaPedeTeste && !semHabDoTeste && (
              <p className="acao-efeito-texto">
                {interpolate(tb.magiaTesteExige || 'Teste de {h} ({d}) — coluna {c}',
                  { h: apoioSel.teste_habilidade.habilidade,
                    d: (D20_DIF_LABEL[apoioSel.teste_habilidade.dificuldade] || {})[isEn ? 'en' : 'pt']
                       || apoioSel.teste_habilidade.dificuldade,
                    c: colunaClamped })}
              </p>
            )}
            {magiaPedeTeste && passouTesteMagia === false && (
              <div className="err-msg">{tb.magiaTesteFalhou || 'Falhou no teste — a magia não pegou.'}</div>
            )}
            {magiaPedeTeste && passouTesteMagia === true && (
              <p className="acao-efeito-texto">{tb.magiaTestePassou || 'Passou no teste.'}</p>
            )}
          </>
        )
      )}

      {tab === 'item' && (
        <>
          {itensConsumiveisAtor.length === 0 ? (
            <p className="atacar-aviso-vazio">
              {tb.semItensConsumiveisNo}
            </p>
          ) : (
            <>
              <div className="atacar-row-acao atacar-row-dado-inline">
                <SelectPill
                  label={tb.item}
                  value={itemSlug}
                  onChange={(v) => { setItemSlug(v); setItemQtd(1); }}
                  options={itensConsumiveisAtor.map((it) => ({
                    value: it.slug,
                    label: `${it.nome} ×${it.quantidade}`,
                  }))}
                />
                <QuantityStepper
                  label={tb.quantidade}
                  value={itemQtd}
                  min={1}
                  max={itemSelecionado ? itemSelecionado.quantidade : 1}
                  onChange={setItemQtd}
                />
                {/* Usar na mesma linha de Item e Quantidade (14/09/2026). */}
                {acaoNaLinha}
              </div>
              {itemSelecionado && (itemSelecionado.cat.efeito_positivo || itemSelecionado.cat.efeito_negativo) && (
                <div className="acao-item-efeito">
                  <strong>{itemSelecionado.nome}:</strong>{' '}
                  {[itemSelecionado.cat.efeito_positivo, itemSelecionado.cat.efeito_negativo].filter(Boolean).join(' · ')}
                  {itemQtd > 1 && (
                    <span className="item-qtd-dim">
                      {' '}({interpolate(tb.aplicadoJunto, { qtd: itemQtd })})
                    </span>
                  )}
                </div>
              )}
              {itemSelecionado && !itemSelecionado.cat.efeito_positivo && !itemSelecionado.cat.efeito_negativo && (
                <p className="atacar-aviso-vazio com-margem">
                  {tb.semEfeitoMecanicoSo}
                </p>
              )}
            </>
          )}
        </>
      )}

      {/* Botão segundo dado — crítico */}
      {precisaCritico && (
        <div className="dado-ov-trigger com-margem">
          <div className="motor-critico-aviso"
            style={{ borderLeftColor: tipoCritico === 'alvo' ? '#808080' : '#10b020' }}>
            {tipoCritico === 'alvo'
              ? (tb.absurdoRoleNovamentePara)
              : (tb.falhaCriticaRoleNovamente)}
          </div>
          <button className="btn-ghost btn-sm btn-critico-rolar"
            disabled={dadoCriticoTravado}
            onClick={() => setOverlayAberto('critico')}>
            <i className="ti ti-icosahedron" aria-hidden="true" />
            {d20Critico != null
              ? `d20: ${d20Critico}`
              : (tb.rolarD20DeCritico)}
          </button>
          {resCritico && (
            <span className="dado-ov-trigger-chip"
              style={{ color: tipoCritico === 'alvo' ? '#949494' : '#10b020',
                       borderColor: tipoCritico === 'alvo' ? '#808080' : '#10b020' }}>
              {isEn ? resCritico.en : resCritico.pt}
              {msgCritico && <span className="critico-chip-msg">{msgCritico}</span>}
            </span>
          )}
        </div>
      )}

      {/* Overlay do dado primário */}
      {/* A ABA RESISTÊNCIA ROLA 2d10 (18/11/2026): a mesma janela do alvo. */}
      {overlayAberto === 'primario' && tab === 'resistencia' && alvoResist != null && (
        <RolagemResistencia alvo={ator} lang={lang}
          pend={{ id: 'aba', tipo: resTipo, forca_ataque: forcaAtaque, forca_defesa: forcaDefesa, alvo_resist: alvoResist,
            nome: resTipo === 'rf' ? (tb.resistenciaFisica) : (tb.resistenciaMagica) }}
          onResultado={(soma, desfecho) => {
            setOverlayAberto(null);
            onAplicarTeste && onAplicarTeste({
              tipo_teste: 'resistencia', testador: ator, resistencia_tipo: resTipo,
              forca_ataque: forcaAtaque, forca_defesa: forcaDefesa, alvo_resist: alvoResist,
              d20: soma, dados: '2d10', resultado: desfecho,
            });
          }}
          onAceitar={() => {
            setOverlayAberto(null);
            onAplicarTeste && onAplicarTeste({
              tipo_teste: 'resistencia', testador: ator, resistencia_tipo: resTipo,
              forca_ataque: forcaAtaque, forca_defesa: forcaDefesa, alvo_resist: alvoResist,
              d20: null, resultado: 'falhou', aceitou: true,
            });
          }} />
      )}
      {overlayAberto === 'primario' && tab !== 'resistencia' && ((tab === 'apoio') ? alvoResist != null : colunaClamped != null) && (
        <DadoOverlay
          titulo={
            tab === 'arma' ? `${arma ? arma.nome : '?'} → ${alvo ? alvo.nome : '?'}`
            : tab === 'magia' ? `${magia ? magia.nome : '?'} → ${alvo ? alvo.nome : '?'}`
            : tab === 'habilidade' ? `${habilidadeSel ? habilidadeSel.nome : '?'}`
            : tab === 'tecnica_teste' ? `${tecnicaTesteSel ? tecnicaTesteSel.nome : '?'}`
            : `${resTipo === 'rf' ? (tb.resistenciaFisica) : (tb.resistenciaMagica)}`
          }
          subtitulo={
            tab === 'resistencia'
              ? `${tb.forcaDeAtaque}: ${forcaAtaque}`
              : `${tb.colunaDeAcao}: ${colunaClamped}`
          }
          coluna={tab === 'resistencia' ? null : colunaClamped}
          alvoResist={tab === 'resistencia' ? alvoResist : null}
          /* I1 (revisão final): `semCard` NÃO controla card de alvo — controla
             a linha de DETALHE DE DANO do DadoOverlay. A Task 8 tinha
             mudado esta condição pra uma expressão com tecPrecisaAlvo, e
             técnicas de alvo único passaram a anunciar "135% dano"/"Errou"
             numa ativação que não causa dano de arma nenhum. O seletor de
             alvo (C1, acima) é o que a spec pedia ali — não isto. */
          semCard={tab === 'habilidade' || tab === 'tecnica_teste'}
          lang={lang}
          dadoVirtual={!!auto}
          onFechar={() => setOverlayAberto(null)}
          onRolou={({ valor }) => {
            setD20ComReset(valor);
            setRestauroInvalido(false);
            onRolagemSalvaChange && onRolagemSalvaChange({
              ator: { tipo: ator.tipo, ref_id: ator.ref_id, inst_id: ator.inst_id || null },
              tab, d20: valor, d20_critico: null, sel: selecaoAtual(), assin: assinaturaDaRolagem(ator),
            });
            aplicarDepoisDoDado();
          }}
          onConfirmar={confirmarDado}
        />
      )}

      {/* Overlay do dado de crítico */}
      {overlayAberto === 'critico' && colunaClamped != null && (
        <DadoOverlay
          titulo={tipoCritico === 'alvo'
            ? (tb.criticoAlvo)
            : (tb.falhaCriticaSiMesmo)}
          subtitulo={`${tb.colunaDeAcao}: ${colunaClamped}`}
          coluna={colunaClamped}
          lang={lang}
          isCritico
          tipoCritico={tipoCritico}
          dadoVirtual={!!auto}
          onFechar={() => setOverlayAberto(null)}
          onRolou={({ valor }) => {
            setD20Critico(valor);
            onRolagemSalvaChange && onRolagemSalvaChange({
              ator: { tipo: ator.tipo, ref_id: ator.ref_id, inst_id: ator.inst_id || null },
              tab, d20, d20_critico: valor, sel: selecaoAtual(), assin: assinaturaDaRolagem(ator),
            });
            aplicarDepoisDoDado();
          }}
          onConfirmar={confirmarDado}
        />
      )}

      </>
      )}

      {/* "Sem PA" é sobre pagar ESTA ação, e é o que trava habilidade,
          resistência, apoio e item. Mas quem bancou um ataque extra chega
          aqui com pa_rest 0 e ainda pode atacar, e o aviso vermelho dizia
          que não podia fazer nada. Agora as duas situações têm textos
          diferentes: sem nada, e só-o-extra. */}
      {tab === 'item' && itemJaUsado(ator) ? (
        <div className="acao-karma-line">
          <strong className="neg">{isEn ? 'Already used an item this round.' : 'Já usou um item nesta rodada.'}</strong>
        </div>
      ) : instantaneaUsada ? (
        <div className="acao-karma-line">
          <strong className="neg">
            {isEn ? 'Already cast an instant spell this round.' : 'Já usou a magia instantânea desta rodada.'}
          </strong>
        </div>
      ) : semPA && tab !== 'item' && !abaInstantanea && (
        <div className="acao-karma-line">
          <strong className="neg">
            {(ator.pa_ataque_extra || 0) > 0 ? tb.soAtaqueExtraDisponivel
              : temPaTecnica ? tb.soTecnicaDisponivel
              : tb.semPaDisponivel}
          </strong>
        </div>
      )}

      {/* Rodapé: o que sobra depois do dado e do confirmar irem para a linha
          dos seletores (14/09/2026) — o resultado da rolagem, os avisos e, nas
          abas sem dado na linha (Magia, Apoio), o dado e o confirmar. */}
      {((!dadoNaLinha && tab !== 'item' && mostraDado) || res || resResist
        || temRolagemPendente || foraDeAlcance || semFlecha || apoioForaDeAlcance || confirmarNoRodape) && (
      <div className="atacar-footer">
        {/* I5 (revisão final): modo 'total' NÃO rola dado (spec §6); largada de
            magia canalizada e Ritual também não (13/09/2026) — ver mostraDado. */}
        {(!dadoNaLinha && mostraDado) ? (
          <div className="dado-ov-trigger">
            {conteudoDado}
            {chipResultado}
          </div>
        ) : (res || resResist) ? (
          <div className="dado-ov-trigger">{chipResultado}</div>
        ) : null}
        <div className="atacar-footer-spacer" />
        {/* O "Cancelar" saiu em 02/09/2026. A saída do painel é o X do menu do
            token — que já existe e fecha tudo. O aviso de rolagem pendente
            fica: ele explica por que o X sumiu (menuTravado) e é a única
            mensagem que o Mestre tem naquele estado. */}
        {temRolagemPendente && (
          <span className="acao-travado-aviso">
            {empateResist
              ? (tb.empateRoleOD20)
              : (() => {
                  // i18n-sync (Fase 3.3): o EN não cita o verbo; o {v} some na
                  // interpolação porque a string en não tem o placeholder.
                  const v = tab === 'arma' || tab === 'magia' ? tb.verboAtacar
                          : tab === 'resistencia' ? tb.verboResistir
                          : tb.verboUsar;
                  return interpolate(tb.jaRolouContinueEm, { v });
                })()}
          </span>
        )}
        {apoioForaDeAlcance && (
          <span className="batalha-fora-alcance">
            {/^\s*toque/i.test(apoioSel.alcance || '')
              ? (isEn ? 'Touch spell — the target must be right next to you.' : 'Magia de toque — o alvo precisa estar encostado em você.')
              : interpolate(isEn ? 'Target out of reach ({dist} m - the spell reaches {alc} m)' : 'Alvo fora de alcance ({dist} m - a magia alcança {alc} m)',
                  { dist: distanciaEntre(ator, alvoApoio), alc: alcanceApoio })}
          </span>
        )}
        {semFlecha && (
          <span className="batalha-fora-alcance">
            {isEn ? 'No arrows — the bow needs arrows in the inventory.' : 'Sem flechas — o arco precisa de flechas no inventário.'}
          </span>
        )}
        {foraDeAlcance && alvoCoberto && (
          <span className="batalha-fora-alcance">
            {isEn ? 'The target is behind cover — move to get a clear line.' : 'O alvo está atrás de um obstáculo — mova-se para ter a linha livre.'}
          </span>
        )}
        {foraDeAlcance && !alvoCoberto && (
          <span className="batalha-fora-alcance">
            {interpolate(tb.alvoForaDeAlcance || (isEn
              ? 'Target out of reach ({dist} m - weapon reaches {alc} m)'
              : 'Alvo fora de alcance ({dist} m - a arma alcança {alc} m)'),
              { dist: distanciaAoAlvo, alc: alcanceAcao })}
          </span>
        )}
        {confirmarNoRodape && botaoConfirmar}
      </div>
      )}
    </div>
  );
}

/* ============================== AcaoModal — o painel de Ação no modal do sistema ==============================
   "O modal de batalha, com as ações, padronize ele usando o padrão de modal
   que já temos no sistema." (usuário, 17/09/2026)

   Até aqui o AcaoPanel era `children` do TabuleiroMenu: clicar em "Ação"
   trocava o conteúdo do popover ancorado no avatar pelo painel, e a saída era
   o X do popover em modo "voltar" (menuVoltar). Funcionava, mas era o único
   painel do sistema com moldura própria — e a maior: abas, dois selects,
   prévia de efeito e rodapé, num popover que já precisava de uma função
   dedicada (posicionarMenu) para achar onde caber.

   Três coisas que este invólucro tem que acertar, todas herdadas do popover:

   `travado` → `onClose = null`. Com rolagem pendente o X tem que SUMIR, não
   ficar desabilitado: era o que `menuTravado` fazia, e o rodapé do painel é
   que explica o desaparecimento ("já rolou, continue em Atacar"). Um X cinza
   convida ao clique e não explica nada.

   SEM footer do ModalShell. O AcaoPanel tem o próprio rodapé (.atacar-footer:
   dado, resultado, confirmar) e NÃO tem Cancelar — saiu em 02/09/2026. Passar
   onCancel/onConfirm daria dois rodapés e dois botões primários na mesma
   tela. Por isso o X é a única saída, e por isso ele não pode faltar: a prop
   `onCancel` que o AcaoPanel declara nunca foi usada lá dentro.

   O TÍTULO nomeia o ator. No popover não precisava — o painel nascia grudado
   no avatar de quem agia. Solto no meio da tela, sem o nome, o Mestre perde
   de quem é o PA que a ação vai gastar.

   O menu do token segue popover, com stats, pools, Mover e Passar: mover
   exige clicar na grade, e o backdrop do ModalShell comeria esse clique. Quem
   abre a Ação fecha o menu antes (ver o `fechar()` nos dois call sites).

   Cobertura: acao-modal.test.jsx. */
/* O nome de cada ação, para o título do modal de uma ação só e para os
   botões do card (BotoesDoTurno). */
function rotuloDaAcao(aba, isEn) {
  return ({
    // Apoio é magia (08/11/2026): o modal das duas se chama Magia.
    arma: isEn ? 'Attack' : 'Atacar', magia: isEn ? 'Spell' : 'Magia', apoio: isEn ? 'Spell' : 'Magia',
    // "Habilidade", não "Teste" (08/11/2026, usuário): é o teste de uma habilidade.
    tecnica_teste: isEn ? 'Technique' : 'Técnica', habilidade: isEn ? 'Skill' : 'Habilidade', item: 'Item',
  })[aba] || null;
}
function AcaoModal({ travado, onClose, ...props }) {
  const lang = props.lang || 'pt';
  const tb = tBat(lang);
  const ator = props.ator;
  const rotulo = props.abaUnica ? rotuloDaAcao(props.abaUnica, lang === 'en') : null;
  return (
    <ModalShell
      title={rotulo ? `${rotulo} · ${(ator && ator.nome) || ''}` : `${tb.acao}: ${(ator && ator.nome) || ''}`}
      lang={lang}
      size="lg"
      extraClass="acao-modal"
      onClose={travado ? null : onClose}
    >
      <AcaoPanel {...props} onCancel={onClose} />
    </ModalShell>
  );
}




/* ============================== [12] BatalhaJogadorView — condução pelo JOGADOR ==============================
   Tela de batalha do lado do Jogador (PJ ativo), montada por FichaComBatalha
   (08-personagens) quando existe uma batalha 'ativa' em que o PJ participa.

   Reaproveita o MESMO motor de ação do Mestre (AcaoPanel + aplicarDanoCascata,
   aplicarEfeitoItemSnapshot, proximoAtivo, mesmoParticipante, ordenarIniciativa),
   mas com quatro diferenças em relação ao ConduzirBatalhaView:
     1. o ator é SEMPRE o PJ do jogador (meuParticipante); os controles de ação
        só aparecem na vez dele (p.atual) e enquanto estiver 'ativo';
     2. a persistência NÃO é `from('batalhas').update` (bloqueado por RLS pro
        jogador) e sim a RPC `atualizar_batalha_jogador` (SECURITY DEFINER);
     3. "Encerrar" = DESISTIR → o status do próprio PJ vira 'desistiu' (não
        encerra a batalha inteira — isso segue sendo ação exclusiva do Mestre);
     4. as pools (EF/EH/AR/KA) dos OUTROS participantes ficam ocultas; só as do
        próprio PJ aparecem.

   Sem realtime próprio: FichaComBatalha já assina a tabela `batalhas` e repassa
   `batalha` atualizado por prop — este componente deriva tudo de props e, após
   cada RPC, a tela se atualiza sozinha quando o evento de realtime chega.
   ============================================================================= */
function BatalhaJogadorView({ batalha, pjAtivoId, lang, onVoltar }) {
  const isEn = lang === 'en';
  const tb = tBat(lang); // i18n-sync (Fase 3.3)
  // O Jogador também vira a rodada (passar/desistir): precisa do vento corrente.
  useVentoDaBatalha(batalha && batalha.historia_id);
  // O jogador LÊ a visibilidade; quem a define é o Mestre. Vem por prop e se
  // atualiza sozinha pelo realtime, como o resto da batalha.
  const visibilidade = batalha.visibilidade || 'clara';
  // Os obstáculos do campo (29/11/2026), os mesmos do Mestre.
  if (typeof window.definirObstaculos === 'function') window.definirObstaculos(batalha.obstaculos || []);
  // O jogador vê o mesmo fundo que o Mestre escolheu (24/10/2026).
  const ambiente = batalha.ambiente || '';
  const [catalogos, setCatalogos] = useState(null);
  const [acaoOpen, setAcaoOpen] = useState(false);
  // Ataque a partir do avatar do inimigo — mesmo contrato da visão do Mestre.
  const [ataqueContra, setAtaqueContra] = useState(null);
  const [consulta, setConsulta] = useState(null);   // 'magia' | 'tecnica' | 'habilidade' (08/11/2026)
  useEffect(() => { if (!acaoOpen) setAtaqueContra(null); }, [acaoOpen]);
  const [rolagemPendente, setRolagemPendente] = useState(false);
  // Tooltip próprio: os botões do menu do token viraram só ícone (01/09/2026)
  // e sem isto o jogador ficaria com quatro ícones mudos. O Mestre já tinha.
  const [tip, abrirTip, fecharTip, manterTip] = usePortalTooltip(60);

  /* Rolagem feita e não aplicada — PERSISTIDA no PRÓPRIO participante
     (participantes[].rolagem_pendente), não na coluna batalhas.rolagem_pendente
     que o Mestre usa.
     ────────────────────────────────────────────────────────────────────
     Por quê a diferença: o jogador não escreve em `batalhas` (RLS), só passa
     pela RPC atualizar_batalha_jogador — e ela recebe participantes/log/rodada,
     NÃO a coluna de rolagem. Enquanto isso, `salvarRolagem` mandava a rolagem
     pra persistJogador numa chave solta: ela era descartada na montagem da
     RPC, e a chamada ainda saía sem p_participantes. Resultado: a rolagem do
     jogador nunca sobreviveu a trocar de menu nem a recarregar, apesar do
     comentário antigo prometer que sim.

     O jsonb de participantes é o único canal que o jogador tem, e guardar ali
     sai melhor que a coluna: a rolagem passa a ser POR JOGADOR (dois PJs podem
     ter uma pendente ao mesmo tempo, coisa que uma coluna única não comporta)
     e o Mestre enxerga pelo realtime de `participantes`, que ele já assina.

     `rolagemOtimista` é só o eco entre o clique e a volta do realtime.
     Ele sai de cena quando o snapshot novo JÁ carrega o mesmo valor — não a
     cada snapshot que chega. A versão anterior descartava cego, e bastava o
     Mestre gravar enquanto a RPC do jogador estava em voo pro painel exibir
     "ainda não rolou" por alguns centenas de ms: janela pra rolar de novo,
     que é justamente a regra que a persistência existe pra sustentar. */
  const [rolagemOtimista, setRolagemOtimista] = useState(undefined);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(null);

  const participantes = (batalha && batalha.participantes) || [];
  // Quem chegou depois do começo (reforço, invocado) ganha a ficha — ver o hook.
  useCriaturasQueFaltam(participantes, catalogos, setCatalogos);
  const rodada = (batalha && batalha.rodada) || 0;
  const log = (batalha && batalha.log) || [];
  const current = participantes.find((p) => p.atual) || null;
  /* A CORTINA (10/11/2026) — ver efeitos-da-vez.jsx. O Mestre aprova a troca
     de vez; até lá ninguém age, e o tabuleiro mostra as pools e o status de
     quando a vez abriu (o resultado aparece na revelação, com o efeito). */
  const MC = window.MotorCortina;
  const cortina = (batalha && batalha.cortina) || null;
  const aguardandoRevelar = !!MC && (batalha.estado || 'ativa') === 'ativa'
    && MC.cortinaAguardando(cortina, participantes, rodada);
  /* ANIMAIS DO PERSONAGEM (14/09/2026): "o personagem irá controlar seus
     animais em combate". Na vez de um animal do meu PJ (dono_pj), quem age
     nesta tela é ELE — `meuParticipante` passa a ser o animal, e todo o resto
     (painel de ação, rolagem, mover, passar) segue igual. Fora da vez dele,
     continua sendo o PJ. A montaria em uso nunca tem vez (proximoAtivo). */
  // String dos dois lados (08/11/2026): o id chega como número ou como texto
  // conforme a origem, e o === estrito deixava o jogador sem o próprio PJ.
  const meuPj = participantes.find((p) => p.tipo === 'pj' && pjAtivoId != null && String(p.ref_id) === String(pjAtivoId)) || null;
  const vezDoMeuAnimal = !!(current && current.tipo === 'criatura' && current.dono_pj != null
    && String(current.dono_pj) === String(pjAtivoId));
  const meuParticipante = vezDoMeuAnimal ? current : meuPj;
  const ehMinhaVez = !!(current && meuParticipante && mesmoParticipante(current, meuParticipante));
  const souAtivo = !!(meuParticipante && (meuParticipante.status || 'ativo') === 'ativo');
  /* A VEZ CHEGOU (08/11/2026, usuário: "Quando for a vez do jogador,
     sinalize para ele"). Na passagem para a vez dele: um aviso grande no meio
     da tela por 2,6 s, o título da aba com "▶" (para quem está em outra aba)
     e uma vibração curta no celular. Abrir a batalha já na própria vez também
     avisa. */
  // O aviso da vez sai na revelação, quando o jogador de fato pode agir.
  const minhaVezAgora = ehMinhaVez && souAtivo && !aguardandoRevelar;
  const [avisoVez, setAvisoVez] = useState(false);
  const vezAnterior = useRef(false);
  useEffect(() => {
    const antes = vezAnterior.current;
    vezAnterior.current = minhaVezAgora;
    if (!minhaVezAgora || antes) return undefined;
    setAvisoVez(true);
    try { if (navigator.vibrate) navigator.vibrate(200); } catch (e) { /* sem vibração */ }
    const t = setTimeout(() => setAvisoVez(false), 2600);
    return () => clearTimeout(t);
  }, [minhaVezAgora]);
  useEffect(() => {
    if (!minhaVezAgora) return undefined;
    const original = document.title;
    document.title = '▶ ' + (isEn ? 'Your turn' : 'Sua vez') + ' · ' + original;
    return () => { document.title = original; };
  }, [minhaVezAgora]);
  // FC "caído por N rodadas" (sem_acoes): mecanicamente igual a incapaz — a vez
  // passa sozinha; o status expira no decremento de Nova Rodada do Mestre.
  // Canalizar prende igual: enquanto Meteoros não sai, o jogador não age e a
  // vez dele passa sozinha (regra do usuário, 11/09/2026).
  const podeAgir = souAtivo && !statusTemEfeito(meuParticipante, 'sem_acoes')
    && !evocacaoPrendeAcao(meuParticipante);
  // Magia canalizada PRONTA na minha vez: o painel abre sozinho nela (13/09/2026).
  const chaveEvocacaoPronta = (ehMinhaVez && podeAgir && evocacaoPronta(meuParticipante))
    ? `${meuParticipante.inst_id}:${meuParticipante.evocando.magia_key}:${rodada}` : null;
  useEffect(() => {
    if (chaveEvocacaoPronta && catalogos && !aguardandoRevelar) { setAtaqueContra({ id: undefined, aba: 'magia', unica: true }); setAcaoOpen(true); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveEvocacaoPronta, !!catalogos, aguardandoRevelar]);

  // Rolagem pendente: o eco otimista manda enquanto existe; caso contrário
  // vale o que está persistido no meu participante (ver o bloco de estado).
  const rolagemPersistida = (meuParticipante && meuParticipante.rolagem_pendente) || null;
  const rolagemSalva = rolagemOtimista !== undefined ? rolagemOtimista : rolagemPersistida;
  // Solta o eco só quando o banco confirmou o MESMO valor. Enquanto não
  // bater, o eco continua — assim um snapshot de outra pessoa (o Mestre
  // agindo) não apaga da tela uma rolagem que o jogador acabou de fazer.
  const _rolagemPersistidaJson = JSON.stringify(rolagemPersistida);
  useEffect(() => {
    setRolagemOtimista((eco) => ecoDepoisDoSnapshot(eco, _rolagemPersistidaJson));
  }, [_rolagemPersistidaJson]);
  // Grava/limpa a rolagem no MEU participante dentro de um array de
  // participantes. `null` limpa — toda escrita que APLICA a ação (ou encerra
  // o turno) passa por aqui, no MESMO update, pra rolagem não sobreviver ao
  // uso. Não muta o array recebido.
  const comMinhaRolagem = (arr, r) => (arr || []).map((p) => (
    mesmoParticipante(p, meuParticipante) ? { ...p, rolagem_pendente: r } : p
  ));
  // manterAberto (13/09/2026): gravar o dado FECHAVA o painel logo depois de
  // rolar; reabrir restaurava a rolagem sem a escolha e travava (Galadar,
  // Desviar). Salvar ou descartar a rolagem não é aplicar a ação.
  const salvarRolagem = (r) => {
    setRolagemOtimista(r);
    persistJogador({ participantes: comMinhaRolagem(participantes, r) }, { manterAberto: true });
  };

  // Auto-passe: quando o personagem incapaz (morto/desmaiado/desistiu) tem
  // atual: true, passa a vez automaticamente para não travar a batalha.
  // Depende de catalogos estar carregado (handlePassar usa participantes,
  // mas persistJogador só deve rodar depois que o catálogo chegou).
  const autoPassRef = React.useRef(false);
  useEffect(() => {
    // Com a vez esperando a revelação, nada passa: quem passa é o Mestre, revelando.
    if (!ehMinhaVez || podeAgir || !current || !catalogos || aguardandoRevelar) {
      autoPassRef.current = false; // reset quando a condição some
      return;
    }
    if (autoPassRef.current) return; // já passou neste ciclo
    autoPassRef.current = true;
    // Pequeno delay p/ garantir que o estado do realtime se estabilizou
    const t = setTimeout(() => { handlePassar(); }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [ehMinhaVez, podeAgir, current?.inst_id, !!catalogos, aguardandoRevelar]);

  // Catálogos p/ o AcaoPanel. RLS: o jogador só lê o PRÓPRIO PJ em `personagens`
  // (por isso .eq('id', pjAtivoId)); itens/magias/tecnicas/habilidades/criaturas
  // são catálogos públicos (SELECT all). Só o ator (meu PJ) precisa aqui.
  useEffect(() => {
    if (!batalha || batalha.estado !== 'ativa') return;
    let cancel = false;
    (async () => {
      const criIds = participantes.filter((p) => p.tipo === 'criatura').map((p) => p.ref_id);
      const [pjRes, itRes, magRes, tecRes, habRes, criRes] = await Promise.all([
        pjAtivoId ? supabaseClient.from('personagens').select('*').eq('id', pjAtivoId) : Promise.resolve({ data: [] }),
        fetchCatalogoCompleto(),
        supabaseClient.from('magias').select('*'),
        supabaseClient.from('tecnicas').select('*'),
        supabaseClient.from('habilidades').select('*'),
        criIds.length ? supabaseClient.from('criaturas').select('*').in('id', criIds) : Promise.resolve({ data: [] }),
      ]);
      if (cancel) return;
      const cat = { pjById: {}, criById: {}, catalogoBySlug: {}, magiasByKey: {}, tecnicasByKey: {}, habilidadesByKey: {}, habilidadesDb: habRes.data || [] };
      // A data do jogo decide se o roubo do Ritual de Sangue ainda vale.
      const { data: histData } = batalha.historia_id
        ? await supabaseClient.from('historias').select('data_jogo_atual').eq('id', batalha.historia_id).maybeSingle()
        : { data: null };
      if (cancel) return;
      (pjRes.data  || []).forEach((p) => { cat.pjById[p.id] = comRouboNaBatalha(p, histData && histData.data_jogo_atual); });
      (itRes.data  || []).forEach((it) => { cat.catalogoBySlug[it.slug] = it; });
      (magRes.data || []).forEach((m) => { cat.magiasByKey[m.key] = m; });
      (tecRes.data || []).forEach((t) => { cat.tecnicasByKey[t.key] = t; });
      (habRes.data || []).forEach((h) => { cat.habilidadesByKey[h.key] = h; });
      (criRes.data || []).forEach((c) => { cat.criById[c.id] = c; });
      // Treino (07/11/2026): nada da luta vai à ficha — ver ehTreino.
      cat.treinamento = !!batalha.treinamento;
      setCatalogos(cat);
    })();
    return () => { cancel = true; };
    // eslint-disable-next-line
  }, [batalha && batalha.id, pjAtivoId]);

  // Persistência do jogador — via RPC (não pode escrever direto em `batalhas`).
  // Fila das gravações: rolar e aplicar saem colados (ação automática depois
  // do dado) e duas RPCs em voo podem chegar ao banco fora de ordem.
  const filaGravacao = React.useRef(Promise.resolve());
  // O que só acontece se a luta gravar — ver aposGravar no Mestre (item 9).
  const efeitosDaAcao = React.useRef([]);
  const aposGravar = (fn) => { efeitosDaAcao.current.push(fn); };
  const [saqueDe, setSaqueDe] = useState(null);   // inst_id da criatura sendo saqueada (25/09/2026)
  /* A mesa do jogador (08/11/2026): o nó do painel fixo e quem está escolhido
     nele — por chave, como no Mestre, porque a virada reordena a lista. */
  const [painelEl, setPainelEl] = useState(null);
  const [escolhidoChave, setEscolhidoChave] = useState(null);
  const persistJogador = async (campos, opcoes) => {
    // A fila da ação (aposGravar) — mesmo contrato do persistir do Mestre.
    const efeitos = efeitosDaAcao.current;
    efeitosDaAcao.current = [];
    if (!batalha) return false;
    const manterAberto = !!(opcoes && opcoes.manterAberto);
    setSalvando(true); setErro(null);
    // Líder morto espanta o bando — mesmo funil do Mestre (fugaNaGravacao).
    const fuga = fugaNaGravacao(campos, { log, rodada });
    // Também derruba cavaleiro de montaria caída — esse sem aviso na mesa.
    if (fuga.campos !== campos) campos = fuga.campos;
    const textoFuga = fuga.texto;
    if (textoFuga) efeitos.push(() => avisarFugaNaMesa(batalha.historia_id, batalha.id, rodada, textoFuga));
    /* Gravação que zera a MINHA rolagem (aplicar a ação) zera o eco junto —
       sem isso o eco da rolagem velha sobrevivia e o próximo ataque saía com o
       mesmo d20 (ver ecoAoGravar). Se a gravação falhar, o eco volta. */
    const zeraMinhaRolagem = ecoAoGravar(undefined, campos.participantes, meuParticipante) === null;
    const ecoAntes = rolagemOtimista;
    if (zeraMinhaRolagem) setRolagemOtimista(null);
    // Evocação que caiu nesta gravação vira linha na mesa (evocacoesQuebradas).
    const quebras = evocacoesQuebradas(participantes, campos.participantes);
    const participantesGravados = quebras.participantes;
    const historiaId = batalha.historia_id;
    if (historiaId) quebras.eventos.forEach((ev) => efeitos.push(() => {
      supabaseClient.rpc('registrar_evento_mesa', {
        p_historia_id: historiaId, p_tipo: 'magia', p_texto: textoEvocacaoQuebrada(ev),
        p_meta: { batalha_id: batalha.id, rodada, fase_evocacao: 'quebrou', ...ev },
      }).then(({ error: rpcErr }) => {
        if (rpcErr) console.error('[batalha-jogador] registrar_evento_mesa (quebra) falhou:', rpcErr);
      });
    }));
    const anterior = filaGravacao.current;
    let liberar;
    filaGravacao.current = new Promise((r) => { liberar = r; });
    await anterior;
    let data, error;
    try {
      ({ data, error } = await supabaseClient.rpc('atualizar_batalha_jogador', {
        p_batalha_id: batalha.id,
        p_participantes: participantesGravados,
        p_log: (campos.log != null ? campos.log : null),
        p_rodada: (campos.rodada != null ? campos.rodada : null),
        // MESCLA (13/09/2026): a base é o snapshot de onde `campos` saiu. O banco
        // aplica só o que esta tela mudou e preserva o que o Mestre fez no
        // meio-tempo — a gravação do jogador apagava o Envenenado.
        p_base_participantes: baseQueZeraMinhaRolagem(participantes, participantesGravados, meuParticipante),
        p_base_log: (campos.log != null ? log : null),
      }));
    } finally {
      liberar();
    }
    setSalvando(false);
    if (error || (data && data.ok === false)) {
      const motivo = (data && data.motivo) || (error && error.message) || (tb.falhaAoSalvar);
      /* Travas do servidor (14/11/2026, auditoria item 4): a tela já só deixa
         agir na vez e com a vez revelada — chegar aqui é a mesa ter mudado
         no meio (o Mestre passou a vez, ou ainda não revelou). */
      const MOTIVOS_GRAVACAO = {
        nao_e_sua_vez: isEn ? 'It is no longer your turn.' : 'Não é mais a sua vez.',
        cortina_aguardando: isEn ? 'Waiting for the Master to reveal the turn.' : 'Aguardando o Mestre revelar a vez.',
        batalha_nao_ativa: isEn ? 'The battle is over.' : 'A batalha já terminou.',
      };
      setErro(MOTIVOS_GRAVACAO[motivo] || motivo);
      // A ação não foi aplicada: a rolagem feita continua valendo — e a
      // flecha, o item e o aviso à mesa também não saem (auditoria item 9).
      if (zeraMinhaRolagem) setRolagemOtimista(ecoAntes);
      if (efeitos.length) console.warn('[batalha-jogador] gravação recusada: ' + efeitos.length + ' efeito(s) da ação descartado(s)');
      return false;
    }
    rodarEfeitosDaAcao(efeitos);
    if (!manterAberto) setAcaoOpen(false);
    return true;
    // Sem update local: o realtime de FichaComBatalha traz o novo snapshot.
  };

  /* UMA AÇÃO POR VEZ (14/11/2026, auditoria item 8). Sem update local, o
     painel fica aberto com a mesa VELHA até a gravação voltar — e nessa
     janela um segundo clique, ou o clique somado à aplicação automática
     depois do dado, rodava o handler de novo: o item saía duas vezes do
     inventário e a mesa recebia dois avisos. O Mestre não tem a brecha: o
     persistir dele aplica a mesa e fecha o painel antes de ir ao banco.

     A trava vale do clique até a gravação daquela ação terminar — a mesma
     filaGravacao que ordena as RPCs. Falhou, ela solta e a rolagem feita
     continua valendo para tentar de novo. Handler que recusou sem gravar
     solta na hora. Ver criarTravaDeAcao. */
  const umaAcaoPorVez = React.useMemo(() => criarTravaDeAcao(() => filaGravacao.current), []);

  // Passa a vez automaticamente quando o participante referenciado ficou
  // incapaz (morto / desmaiado / desistiu) ou zerou PA — espelha o Mestre.
  /* Passa a vez quando o ator terminou o turno. Se ele era o ÚLTIMO da ordem,
     VIRA a rodada (30/08/2026) em vez de devolver todo mundo com `atual`
     falso — antes a batalha ficava sem ninguém na vez até alguém clicar.
     Devolve `rodadaNova` para o chamador incluir na persistência (null quando
     a rodada não virou) e `eventos`, o dano por rodada que a virada cobrou —
     que o chamador PRECISA passar por registrarViradaNoLog, senão a mordida
     do veneno acontece nas pools sem aparecer no log nem na mesa. */
  const autoPassarSeNecessario = (arr, ref) => {
    const idx = arr.findIndex((p) => mesmoParticipante(p, ref));
    const vazio = { participantes: arr, rodadaNova: null, eventos: [] };
    if (idx < 0) return vazio;
    const a = arr[idx];
    const incapaz = a.status === 'morto' || a.status === 'desmaiado' || a.status === 'desistiu';
    if (!(a.atual && (!temAcaoRestante(a) || incapaz || statusTemEfeito(a, 'sem_acoes')))) {
      return vazio;
    }
    // Ainda pode se mover depois de agir (30/11/2026): a vez espera o passo.
    if (!incapaz && querRecuarDepoisDoAtaque(a, arr)) return vazio;
    const prox = proximoAtivo(arr, a.ordem);
    if (prox) {
      return {
        participantes: arr.map((p) => ({ ...p, atual: mesmoParticipante(p, prox) })),
        rodadaNova: null, eventos: [],
      };
    }
    const { participantes, eventos } = montarNovaRodada(arr);
    return { participantes, rodadaNova: rodada + 1, eventos };
  };

  /* Registra no log (e avisa a mesa) o dano por rodada de uma virada.
     Devolve o log novo — igual ao recebido quando ninguém sangrou. Mesma
     saída do handlePassar e do novaRodada do Mestre, agora numa função só
     porque os quatro handle* passaram a precisar dela também. */
  const registrarViradaNoLog = (logBase, eventos, novaR) => {
    // A fala da rodada (29/11/2026), também quando é o Jogador quem vira a rodada.
    if (batalha && batalha.historia_id && typeof window.anunciarFalaDaRodada === 'function') {
      aposGravar(() => window.anunciarFalaDaRodada(batalha.historia_id, batalha.id, participantes, novaR));
    }
    const entrada = entradaLogViradaRodada(eventos, novaR);
    if (!entrada) return logBase;
    const historiaId = batalha && batalha.historia_id;
    if (historiaId) {
      // Quem chama grava logo em seguida; a virada só se anuncia se gravar.
      aposGravar(() => supabaseClient.rpc('registrar_evento_mesa', {
        p_historia_id: historiaId,
        p_tipo: 'sistema',
        p_texto: `Rodada ${novaR}: ${entrada.texto}`,
        p_meta: { batalha_id: batalha.id, rodada: novaR, dano_por_rodada: eventos },
      }).then(({ error: rpcErr }) => {
        if (rpcErr) console.error('[batalha-jogador] registrar_evento_mesa (rodada) falhou:', rpcErr);
      }));
    }
    return [...logBase, entrada];
  };

  // ── Ação (arma/magia) — espelha aplicarAcao do Mestre, ator = meu PJ ──
  const handleAcao = (payload) => {
    if (!ehMinhaVez || !meuParticipante) return;
    const { tipo, arma, magia, tecnica, alvo, coluna, d20, resultado, dano, custo_karma,
            d20_critico, res_critico, tipo_critico, tipo_critico_arma, msg_critico,
            alvos_extras, dano_bruto } = payload;
    // aplicarGolpeEmAlvo finaliza o dano CONTRA CADA ALVO (ver F2 lá). O
    // painel manda os dois: `dano` já finalizado contra o alvo principal,
    // que é o número que vai pro log, e `dano_bruto`, que é o que o motor
    // usa. Payload antigo (sem dano_bruto) cai de volta em `dano`.
    const danoBase = (dano_bruto != null) ? dano_bruto : dano;
    // Meteoros (29/11/2026): os fragmentos repartidos entre os alvos — ver fragmentosPorAlvo.
    const fragsGolpe = (tipo === 'magia' && magia && Number(magia.fragmentos) > 1)
      ? fragmentosPorAlvo(magia, 1 + (Array.isArray(alvos_extras) ? alvos_extras.length : 0)) : null;
    const danoPraGolpe = danoBase * (fragsGolpe ? fragsGolpe[0] : 1);
    let _iFrag = 0;
    const danoDoExtra = () => { _iFrag += 1; return danoBase * (fragsGolpe ? (fragsGolpe[_iFrag] || 1) : 1); };
    const criticoBruto = !!(resultado && resultado.critico);
    // Evocação pronta com o alvo perdido: sai sem efeito — espelha aplicarAcao.
    if (payload.evocacao_perdida) {
      const idxEu = participantes.findIndex((p) => mesmoParticipante(p, meuParticipante));
      if (idxEu >= 0 && magia) concluirEvocacaoPerdida(idxEu, magia);
      return;
    }
    const alvoIdx = participantes.findIndex((p) => mesmoParticipante(p, alvo));
    const atorIdx = participantes.findIndex((p) => mesmoParticipante(p, meuParticipante));
    if (alvoIdx < 0 || atorIdx < 0) return;
    // Magia de 1 rodada: guarda; quem resolve no fim da rodada é o Mestre.
    if (tipo === 'magia' && magia && ehEvocacaoDeFimDaRodada(magia) && !participantes[atorIdx].evocando) {
      guardarPendenteJogador(atorIdx, 'acao', payload, custo_karma);
      return;
    }
    // Combate Não Letal (sem_critico): o Absurdo saiu na tabela, mas quem
    // ativou escolheu subjugar — resolve como golpe normal.
    const critico = criticoBruto && criticoPermitido(participantes[atorIdx]);

    // Elemento do golpe: só magia tem. Arma e "dano base" (Toque Gélido) vão
    // com null, e aí proteção elemental nenhuma os alcança — que é a regra.
    const elementoDoGolpe = (tipo === 'magia' && magia) ? (magia.elemento || null) : null;
    const extraEfGolpe = (tipo === 'magia' && magia) ? (Number(magia.dano_ef_extra) || 0) : 0;
    // Toque Gélido é a única da Fase 1 com dreno. Vem do registro, não de um
    // campo por magia: quem sabe que a magia drena é o mapa.
    // 'ef' = Elo Vital (10/11/2026): a EF que o alvo perde volta para quem lançou.
    const drenaGolpe = tipo === 'magia' && magia
      && (((magiaEfeitoDe(magia.key) || { efeitos: [] }).efeitos.some((e) => e.tipo === 'dreno_ef')) ? 'ef'
        : !!(magiaEfeitoDe(magia.key) || { efeitos: [] }).efeitos.some((e) => e.tipo === 'dreno_eh'));
    // Garras: "Causa 4 de dano, ignora a energia heroica". Mesma origem do
    // dreno — quem sabe é o registro, não um campo da linha da magia.
    const furaEhGolpe = tipo === 'magia' && magia
      && !!(magiaEfeitoDe(magia.key) || { efeitos: [] }).efeitos
        .some((e) => e.tipo === 'dano' && e.ignora_eh);
    /* LARGADA DA CANALIZAÇÃO: magia ofensiva de N rodadas não ataca ninguém
       agora. Cobra karma e PA, prende o conjurador, e o golpe acontece quando
       o contador zerar — momento em que este mesmo handler roda de novo, já
       com faseDeEvocacao devolvendo 'resolucao'.

       Sai ANTES de qualquer coisa tocar o alvo. O painel já não oferece o
       dado nesta fase (ver magiaEmLargada no AcaoPanel), então não há rolagem
       a descartar aqui. */
    const faseMagia = (tipo === 'magia' && magia)
      ? faseDeEvocacao(participantes[atorIdx], magia) : 'resolucao';
    // 'presa' = canalizando e ainda não pronta. Não larga de novo (recobraria
    // o karma) nem resolve: simplesmente não há ação a fazer.
    if (faseMagia === 'bloqueada' || faseMagia === 'presa') return;
    if (faseMagia === 'largada') {
      iniciarCanalizacaoOfensiva(atorIdx, magia, alvo, custo_karma);
      return;
    }
    // Magia de ATAQUE vinda de pergaminho: o papel some aqui, na resolução —
    // mesma regra do apoio, e por isso vem depois do return da largada.
    // `meuParticipante`: esta tela não tem `ator` — lê-lo lançava
    // ReferenceError e a magia de ataque do jogador nunca saía (13/09/2026).
    // Só com a luta gravada (auditoria item 9): falhou, o pergaminho fica.
    if (tipo === 'magia') aposGravar(() => consumirItemDaMagia(meuParticipante, magia, catalogos));
    let next = [...participantes];
    // Resolução da canalização: sem cobrar karma de novo, e a evocação sai
    // antes da quebra de concentração — espelha aplicarAcao.
    const resolvendoEvocacao = tipo === 'magia' && evocacaoPronta(next[atorIdx])
      && next[atorIdx].evocando.magia_key === magia.key;
    if (resolvendoEvocacao) next[atorIdx] = soltarEvocacao(next[atorIdx]);
    // Guarda a rodada nova de QUALQUER um dos dois auto-passar abaixo: se o
    // turno acabou no último da ordem, a persistência precisa levar o número
    // novo junto, senão o participante vira mas o contador fica para trás.
    let rodadaNova = null;
    // Idem pro dano por rodada cobrado na virada: sai no MESMO log da ação.
    // Hoje só o auto-passar do ATOR chega a virar a rodada (a lista de alvos
    // exclui o próprio ator, então o alvo nunca é o `atual`), mas acumular os
    // dois custa nada e não depende dessa regra continuar valendo.
    let eventosVirada = [];
    // Atacar quebra a concentração de quem ataca — espelha aplicarAcao.
    next = [...quebrarConcentracao(next, next[atorIdx].inst_id)];
    const alvoAntesDoGolpe = next[alvoIdx];
    next = aplicarGolpeEmAlvo(next, atorIdx, alvoIdx, danoPraGolpe, critico, elementoDoGolpe, drenaGolpe, furaEhGolpe, extraEfGolpe);
    // O desfecho de cada alvo, para os efeitos da revelação (17/11/2026) — ver fxDoGolpeNoAlvo.
    const fxAlvos = fxDoGolpeAnotado({}, alvoAntesDoGolpe, next[alvoIdx], danoPraGolpe, catalogos);
    // O efeito que acompanha o golpe da magia (derrubar, veneno, penalidade) — ver efeitoDaMagiaNoGolpe.
    if (tipo === 'magia') next = efeitoDaMagiaNoGolpe(next, atorIdx, alvoIdx, alvoAntesDoGolpe, magia);
    // Onde o dano caiu no alvo principal — o log diz "na energia física" (27/09/2026).
    const ondeDano = {
      eh: Math.max(0, (Number(alvoAntesDoGolpe && alvoAntesDoGolpe.eh) || 0) - (Number(next[alvoIdx] && next[alvoIdx].eh) || 0)),
      ef: Math.max(0, (Number(alvoAntesDoGolpe && alvoAntesDoGolpe.ef) || 0) - (Number(next[alvoIdx] && next[alvoIdx].ef) || 0)),
    };
    // Veneno (flecha ou arma untada): só se o golpe chegou à EF (28/09/2026).
    const venenoEf = venenoDoGolpe(tipo, arma, catalogos);
    const venenoPrincipal = aplicarVenenoSeChegouEf(next, alvoIdx, alvoAntesDoGolpe, venenoEf, { autor: next[atorIdx], rodada });
    next = venenoPrincipal.next;
    // Golpe Giratório: o MESMO golpe alcançando os alvos extras declarados
    // no painel (Ruling T6b-A). Cada alvo resolve a própria esquiva,
    // armadura e EH dentro de aplicarGolpeEmAlvo; o dano base é o mesmo.
    // O teto é reaplicado aqui mesmo já tendo sido aplicado no painel: o
    // payload vem de fora, e regra que só existe na UI não é regra.
    // Os nomes saem daqui pro log: sem eles, um giro que amassa três
    // inimigos era registrado como um golpe em UM deles, e os outros dois
    // perdiam EH e AR sem nenhum registro na mesa.
    const nomesAlvosExtras = [];
    const instAlvosExtras = [];   // os efeitos da revelação acham o token por aqui (10/11/2026)
    alvosExtrasEfetivos(next, next[atorIdx], alvoIdx, alvos_extras).forEach((exIdx) => {
      nomesAlvosExtras.push(next[exIdx].nome);
      if (next[exIdx].inst_id) instAlvosExtras.push(next[exIdx].inst_id);
      const exAntes = next[exIdx];
      const danoEx = danoDoExtra();
      next = aplicarGolpeEmAlvo(next, atorIdx, exIdx, danoEx, critico, elementoDoGolpe, drenaGolpe, furaEhGolpe, extraEfGolpe);
      fxDoGolpeAnotado(fxAlvos, exAntes, next[exIdx], danoEx, catalogos);
      if (tipo === 'magia') next = efeitoDaMagiaNoGolpe(next, atorIdx, exIdx, exAntes, magia);
      next = aplicarVenenoSeChegouEf(next, exIdx, exAntes, venenoEf, { autor: next[atorIdx], rodada }).next;
    });
    // O arco gasta a flecha; a arma untada, uma ação do veneno — só com a luta gravada.
    if (tipo === 'arma') {
      const atirador = next[atorIdx];
      aposGravar(() => gastarMunicaoEVeneno(atirador, arma, catalogos));
    }
    // O bônus de Ataque Impetuoso e o gatilho dos Botes foram usados neste golpe (em todos os alvos).
    next[atorIdx] = consumirEfeitosDoGolpe(next[atorIdx]);
    if (dano > 0) {
      // Se o ALVO ficou morto/desmaiado e era o atual, passa a vez dele.
      // Só o alvo PRINCIPAL: um alvo extra não pode ser o atual, porque o
      // atual é quem está atacando.
      const rAlvo = autoPassarSeNecessario(next, next[alvoIdx]);
      next = rAlvo.participantes;
      if (rAlvo.rodadaNova != null) rodadaNova = rAlvo.rodadaNova;
      if (rAlvo.eventos.length) eventosVirada = [...eventosVirada, ...rAlvo.eventos];
    }
    const k = resolvendoEvocacao ? 0 : Math.max(0, custo_karma || 0);
    // Fase 2 das técnicas: ataque extra (Golpe Duplo, Contra-Ataque,
    // Flechadas Múltiplas) consome pa_ataque_extra em vez de pa_rest — só
    // na aba Arma. Técnica, magia, habilidade e item continuam pagando
    // pa_rest (ver aplicarTeste/aplicarEfeitoItem, que não tocam este bloco).
    next[atorIdx] = debitarCustoAtaque(next[atorIdx], tipo, k, tipo === 'magia' ? magia : null);
    // Magia ofensiva tambem queima a Oferenda: ela vale para UMA magia, seja
    // ela de ataque ou de apoio.
    if (tipo === 'magia') next[atorIdx] = consumirOferenda(next[atorIdx], magia);
    // Falha Crítica (q=0): consequência no PRÓPRIO atacante — espelha o Mestre (Fase 1.1).
    let danoSelf = 0;
    if (tipo_critico === 'self' && res_critico) {
      const fc = aplicarFalhaCritica(next[atorIdx], tipo === 'magia' ? magia : arma, res_critico.q);
      next[atorIdx] = fc.participante;
      danoSelf = fc.dano;
    }
    // A falha crítica dá 1 ação a cada um do outro time — espelha o Mestre.
    const fcExtra = (resultado && resultado.q === 0)
      ? acaoExtraPorFalhaCritica(next, next[atorIdx]) : { participantes: next, ganharam: [] };
    next = fcExtra.participantes;
    // Rotineiro encerra a vez (30/11/2026) — espelha o Mestre.
    if (resultado && resultado.codigo === 'R') next[atorIdx] = encerrarPorRotineiro(next[atorIdx]);
    // Se o ATOR zerou PA, ficou incapaz OU está sem ações (FC caído), passa a vez também
    const rAtor = autoPassarSeNecessario(next, next[atorIdx]);
    next = rAtor.participantes;
    if (rAtor.rodadaNova != null) rodadaNova = rAtor.rodadaNova;
    if (rAtor.eventos.length) eventosVirada = [...eventosVirada, ...rAtor.eventos];

    const nomeAcao = tipo === 'magia' ? (magia && magia.nome) : (arma && arma.nome);
    const entry = {
      rodada, ts: Date.now(),
      autor_tipo: meuParticipante.tipo, autor_ref_id: meuParticipante.ref_id, autor_nome: meuParticipante.nome,
      acao: tipo, alvo_tipo: alvo.tipo, alvo_ref_id: alvo.ref_id, alvo_nome: alvo.nome,
      autor_inst_id: meuParticipante.inst_id || null, alvo_inst_id: alvo.inst_id || null,   // 08/11/2026, ver o Mestre
      ...(nomesAlvosExtras.length ? { alvos_extras_nomes: nomesAlvosExtras } : {}),
      ...(instAlvosExtras.length ? { alvos_extras_inst_ids: instAlvosExtras } : {}),
      // O que a revelação anima (10/11/2026): o elemento da magia e o tipo do golpe.
      ...(elementoDoGolpe ? { elemento: elementoDoGolpe } : {}),
      ...(tipo === 'arma' && arma ? { golpe_tipo: tipoCriticoDoGrupo(arma.grupo_sigla || arma.grupo || '') } : {}),
      ...(Object.keys(fxAlvos).length ? { fx_alvos: fxAlvos } : {}),
      arma_nome: nomeAcao, coluna, d20,
      ...(venenoPrincipal.aplicado > 0 ? { veneno_ef: venenoPrincipal.aplicado } : {}),
      ...(venenoPrincipal.pendente ? { veneno_pendente: true } : {}),
      resultado: resultado ? resultado.codigo : null,
      resultado_nome: resultado ? resultado.pt : null,
      dano, critico,
      ...(tipo_critico ? {
        d20_critico, critico_tipo: tipo_critico, critico_arma_tipo: tipo_critico_arma,
        dano_self: danoSelf || undefined,
        critico_resultado: res_critico ? res_critico.codigo : null,
        critico_resultado_nome: res_critico ? res_critico.pt : null,
        critico_q: res_critico ? res_critico.q : null, critico_msg: msg_critico || null,
      } : {}),
      ...(tipo === 'magia' ? { magia_key: magia.key, magia_nivel: magia.nivel, custo_karma: k } : {}),
      ...(tecnica ? { tecnica_key: tecnica.key, tecnica_nome: tecnica.nome, tecnica_efeito: tecnica.efeito || null } : {}),
    };

    // Notifica a Central de Mensagens da Mesa (fire-and-forget — mesmo padrão do Mestre).
    const historiaId = batalha && batalha.historia_id;
    if (historiaId) {
      const texto = textoGolpeNaMesa({
        ator: meuParticipante, alvoNome: alvo.nome, acaoNome: nomeAcao, tipo,
        resultado, dano: (Number(dano) || 0) * (fragsGolpe ? fragsGolpe[0] : 1), alvosExtras: nomesAlvosExtras, msgCritico: msg_critico, ondeDano,
      }) + textoVenenoDoGolpe(arma, venenoPrincipal, lang === 'en');
      aposGravar(() => supabaseClient.rpc('registrar_evento_mesa', {
        p_historia_id: historiaId,
        p_tipo: tipo === 'magia' ? 'magia' : 'ataque',
        p_texto: texto,
        p_meta: {
          batalha_id:     batalha.id,
          rodada,
          autor_nome:     meuParticipante.nome,
          alvo_nome:      alvo.nome,
          ...(nomesAlvosExtras.length ? { alvos_extras_nomes: nomesAlvosExtras } : {}),
          acao_nome:      nomeAcao,
          coluna,         d20,
          resultado:      resultado ? resultado.codigo : null,
          resultado_q:    resultado ? resultado.q      : null,
          ...metaDetalheDoGolpe(payload, participantes[atorIdx], participantes[alvoIdx], elementoDoGolpe),
          ...metaNarracaoDoGolpe({ tipo, arma, elemento: elementoDoGolpe, autor: participantes[atorIdx],
            alvo: participantes[alvoIdx], resultado, dano, onde: ondeDano, critico }),
          dano,
          critico:        critico || undefined,
          ...(tipo_critico ? {
            d20_critico,
            critico_tipo:      tipo_critico,
            critico_resultado: res_critico ? res_critico.codigo : null,
            critico_q:         res_critico ? res_critico.q      : null,
            critico_msg:       msg_critico || undefined,
          } : {}),
          ...(tipo === 'magia' ? { magia_key: magia.key, custo_karma: k } : {}),
        },
      }).then(({ error: rpcErr }) => {
        if (rpcErr) console.error('[batalha-jogador] registrar_evento_mesa (ataque) falhou:', rpcErr);
      }));
    }

    // Aplicou → a rolagem sai junto, no MESMO update (comMinhaRolagem(…, null)).
    persistJogador({ participantes: comMinhaRolagem(next, null),
      // Se a ação virou a rodada, o dano por rodada que ela cobrou entra no
      // MESMO log — senão a EF cai sozinha, sem nada explicando.
      log: registrarViradaNoLog([...log, entry, ...[entradaLogAcaoExtraFc(meuParticipante.nome, fcExtra.ganharam, rodada)].filter(Boolean)], eventosVirada, rodadaNova),
      ...(rodadaNova != null ? { rodada: rodadaNova } : {}) });
  };

  /* Largada da canalização ofensiva (lado Jogador) — espelha
     iniciarCanalizacaoOfensiva do Mestre, com a persistência deste lado.
     A regra de QUANDO largar não está aqui nem lá: está em faseDeEvocacao. */
  const iniciarCanalizacaoOfensiva = (atorIdx, magia, alvo, custoKarma) => {
    const k = Math.max(0, custoKarma || 0);
    let next = [...quebrarConcentracao(participantes, participantes[atorIdx].inst_id)];
    const cat = magia.catalogo || magia;
    next[atorIdx] = iniciarEvocacao(next[atorIdx], { ...cat, key: magia.key },
      magia.nivel, [alvo && alvo.inst_id].filter(Boolean), k, magia.karma_coluna);

    // Canalizar consome o turno: a vez passa sozinha e segue passando
    // enquanto a evocação prender (ver temAcaoRestante/proximoAtivo).
    const rVez = autoPassarSeNecessario(next, next[atorIdx]);
    next = rVez.participantes;

    const nRodadas = evocacaoEmRodadas(cat).rodadas;
    const entry = {
      rodada, ts: Date.now(),
      autor_tipo: meuParticipante.tipo, autor_ref_id: meuParticipante.ref_id,
      autor_nome: meuParticipante.nome,
      acao: 'magia', fase_evocacao: 'iniciou',
      alvo_tipo: alvo.tipo, alvo_ref_id: alvo.ref_id, alvo_nome: alvo.nome,
      magia_key: magia.key, magia_nivel: magia.nivel, arma_nome: magia.nome,
      evocacao_rodadas: nRodadas, custo_karma: k,
    };

    const historiaId = batalha && batalha.historia_id;
    if (historiaId) {
      aposGravar(() => supabaseClient.rpc('registrar_evento_mesa', {
        p_historia_id: historiaId,
        p_tipo: 'magia',
        p_texto: textoPassoDeApoio('iniciou', meuParticipante.nome, magia, alvo.nome, false),
        p_meta: { batalha_id: batalha.id, ...entry },
      }).then(({ error: rpcErr }) => {
        if (rpcErr) console.error('[batalha-jogador] registrar_evento_mesa (evocacao) falhou:', rpcErr);
      }));
    }

    persistJogador({ participantes: comMinhaRolagem(next, null),
      log: registrarViradaNoLog([...log, entry], rVez.eventos, rVez.rodadaNova),
      ...(rVez.rodadaNova != null ? { rodada: rVez.rodadaNova } : {}) });
  };

  /* Evocação pronta cujo alvo caiu ou saiu do alcance (lado Jogador) —
     espelha concluirEvocacaoPerdida do Mestre. */
  const concluirEvocacaoPerdida = (atorIdx, magia) => {
    const eu = participantes[atorIdx];
    const alvoId = eu && eu.evocando && (eu.evocando.alvos || [])[0];
    const alvoAntigo = participantes.find((q) => q.inst_id === alvoId) || null;
    let next = [...participantes];
    next[atorIdx] = concluirEvocacaoSemAlvo(next[atorIdx]);
    const rVez = autoPassarSeNecessario(next, next[atorIdx]);
    next = rVez.participantes;
    const entry = {
      rodada, ts: Date.now(),
      autor_tipo: eu.tipo, autor_ref_id: eu.ref_id, autor_nome: eu.nome,
      acao: 'magia', fase_evocacao: 'perdeu',
      alvo_nome: alvoAntigo ? alvoAntigo.nome : null,
      magia_key: magia.key, magia_nivel: magia.nivel, arma_nome: magia.nome,
    };
    const historiaId = batalha && batalha.historia_id;
    if (historiaId) {
      aposGravar(() => supabaseClient.rpc('registrar_evento_mesa', {
        p_historia_id: historiaId, p_tipo: 'magia',
        p_texto: textoPassoDeApoio('perdeu', eu.nome, magia, entry.alvo_nome, false),
        p_meta: { batalha_id: batalha.id, ...entry },
      }).then(({ error: rpcErr }) => {
        if (rpcErr) console.error('[batalha-jogador] registrar_evento_mesa (evocacao perdida) falhou:', rpcErr);
      }));
    }
    persistJogador({ participantes: comMinhaRolagem(next, null),
      log: registrarViradaNoLog([...log, entry], rVez.eventos, rVez.rodadaNova),
      ...(rVez.rodadaNova != null ? { rodada: rVez.rodadaNova } : {}) });
  };

  // ── Teste (habilidade/técnica/resistência) — espelha aplicarTeste ──
  const handleTeste = (payload) => {
    if (!ehMinhaVez || !meuParticipante) return;
    const { tipo_teste } = payload;
    const idx = participantes.findIndex((p) => mesmoParticipante(p, meuParticipante));
    if (idx < 0) return;
    let next = [...participantes];
    // Testar é uma ação: quebra a concentração — espelha aplicarTeste.
    next = [...quebrarConcentracao(next, next[idx].inst_id)];
    // REGRA NOVA (revisão final): técnica modo 'total' é ativação LIVRE — 0
    // PA, marca a flag em vez de debitar. Espelha aplicarTeste (Mestre).
    next[idx] = (tipo_teste === 'tecnica' && payload.tecnica)
      ? debitarCustoTecnica(next[idx], payload.tecnica.key)
      : { ...next[idx], pa_rest: Math.max(0, (next[idx].pa_rest || 0) - 1) };
    // Magia "para o próximo teste" some depois dele — espelha aplicarTeste.
    if (tipo_teste === 'habilidade') {
      next[idx] = consumirDificuldadeDoTeste(next[idx], { nome: payload.nome, grupo: payload.grupo });
      // Escapar do Prender (30/11/2026) — a mesma regra da mesa do Mestre.
      next[idx] = soltarSeEscapou(next[idx], payload.nome, payload.resultado && payload.resultado.q);
    }

    // Fase 1 das técnicas: aplica o efeito mecânico.
    //   modo 'total' → aplica sempre (não há dado).
    //   modo 'teste' → só no sucesso (o resultado já veio resolvido no payload).
    // Aparece nas DUAS cópias de aplicarTeste porque o Mestre e o Jogador têm
    // handlers separados; a REGRA mora em aplicarEfeitoTecnica, aqui é só a
    // chamada. Ver batalha.jsx:5517 pro precedente de cópia dessincronizada.
    let efeitoTecnicaAplicado = null;
    if (tipo_teste === 'tecnica' && payload.tecnica) {
      const reg = tecnicaEfeitoDe(payload.tecnica.key);
      const passou = payload.sem_dado
        || (payload.resultado && payload.resultado.q >= D20_QUALIDADE_MINIMA[reg && reg.dificuldade]);
      if (reg && passou) {
        // Lista vazia = alvo é o próprio testador ('self').
        // Quem ativou, pra Escolta ancorar a defesa emprestada. Nome igual
        // nas duas cópias de propósito: só a linha do índice difere.
        const fonteInstId = next[idx].inst_id;
        const destinos = (payload.alvos_efeito && payload.alvos_efeito.length)
          ? payload.alvos_efeito.slice(0, reg.maxAlvos || payload.alvos_efeito.length)
          : [next[idx]];
        // Fase 2, Task 8: a regra mora em efeitoAncoraNoAtacante (pura e
        // testada) — aqui é só a chamada, igual nas duas cópias.
        const ancoraNoAtacante = efeitoAncoraNoAtacante(reg);
        const atingidos = [];
        destinos.forEach((destino) => {
          const dIdx = next.findIndex((p) => mesmoParticipante(p, destino));
          if (dIdx < 0) return;
          if (ancoraNoAtacante) {
            next[idx] = aplicarEfeitoTecnica(next[idx], payload.tecnica, payload.valor_total,
              { fonteInstId, alvoInstId: next[dIdx].inst_id });
          } else {
            next[dIdx] = aplicarEfeitoTecnica(next[dIdx], payload.tecnica, payload.valor_total, { fonteInstId });
          }
          // Estilhaçar e Retalhar gastam a armadura do alvo NA HORA — é dano
          // em equipamento, não um status que dura rodadas.
          next[dIdx] = aplicarDanoEquipamento(next[dIdx], reg);
          // Prender (30/11/2026): o resultado vira a dificuldade de escapar.
          next[dIdx] = marcarDificuldadeDoPreso(next[dIdx], payload.resultado);
          atingidos.push(next[dIdx].nome);
        });
        // O uso Único é do ATOR, mesmo quando o efeito cai só nos outros.
        next[idx] = marcarTecnicaUsada(next[idx], payload.tecnica.key);
        if (atingidos.length) {
          efeitoTecnicaAplicado = {
            key: payload.tecnica.key, valor: payload.valor_total, alvos: atingidos,
          };
        }
      }
    }

    const rVez = autoPassarSeNecessario(next, meuParticipante);
    next = rVez.participantes;
    const rodadaNova = rVez.rodadaNova;
    const eventosVirada = rVez.eventos;

    const base = { rodada, ts: Date.now(), autor_tipo: meuParticipante.tipo, autor_ref_id: meuParticipante.ref_id, autor_nome: meuParticipante.nome, acao: 'teste', tipo_teste, d20: payload.d20 };
    const entry = (tipo_teste === 'resistencia')
      ? { ...base, resistencia_tipo: payload.resistencia_tipo, forca_ataque: payload.forca_ataque, forca_defesa: payload.forca_defesa, alvo_resist: payload.alvo_resist, resultado: payload.resultado }
      : { ...base, chave: payload.chave, nome: payload.nome, coluna: payload.coluna, resultado: payload.resultado ? payload.resultado.codigo : null, resultado_nome: payload.resultado ? payload.resultado.pt : null, critico: !!(payload.resultado && payload.resultado.critico), tecnica_efeito_aplicado: efeitoTecnicaAplicado };

    // Notifica a Central de Mensagens da Mesa (fire-and-forget — mesmo padrão do Mestre).
    const historiaId = batalha && batalha.historia_id;
    if (historiaId) {
      let texto;
      if (tipo_teste === 'resistencia') {
        const resLabel = payload.resultado === 'resistiu' ? 'Resistiu'
          : payload.resultado === 'falhou' ? 'Não resistiu' : 'Empate — role de novo';
        texto = `${primeiroNome(meuParticipante.nome)} testou resistência (${(payload.resistencia_tipo || '').toUpperCase()}) → ${resLabel} (d20 ${payload.d20})`;
      } else {
        const resNome = payload.resultado ? payload.resultado.pt : null;
        texto = `${primeiroNome(meuParticipante.nome)} usou ${payload.nome || payload.chave}`;
        if (resNome) texto += ` → ${resNome}`;
        /* VEREDITO do teste de habilidade (12/09/2026). A mensagem dizia a
           qualidade ("→ Difícil") e parava aí; quem lia não sabia se aquilo
           bastava para o que o Mestre havia pedido. A ficha sempre disse
           sucesso/falha — agora a batalha diz também, com a dificuldade. */
        if (tipo_teste === 'habilidade' && payload.dificuldade && payload.passou != null) {
          const dif = (window.D20_DIF_LABEL || {})[payload.dificuldade];
          texto += ` — ${dif ? dif.pt : payload.dificuldade}: ${payload.passou ? 'passou' : 'falhou'}`;
        }
        // Técnica modo 'total' não rola d20 (payload.d20 fica null) — omite o
        // trecho do dado pra não virar "d20 null" na Central de Mensagens.
        // Duplicado no handler do Mestre acima; mantenha os dois iguais.
        texto += payload.d20 == null ? ` (col ${payload.coluna})` : ` (col ${payload.coluna}, d20 ${payload.d20})`;
        // Lacuna relatada em mesa: sem isto a mensagem só dizia o resultado do
        // dado, e "Falha Crítica" ficava indistinguível de "sem automação" —
        // ver textoEfeitoTecnica. Duplicado no handler do Mestre; mantenha os
        // dois iguais.
        if (tipo_teste === 'tecnica' && payload.tecnica) {
          texto = textoCurtoTecnica(meuParticipante.nome, payload.nome || payload.chave, payload.tecnica.key, efeitoTecnicaAplicado, resNome);
        }
      }
      aposGravar(() => supabaseClient.rpc('registrar_evento_mesa', {
        p_historia_id: historiaId,
        p_tipo: 'teste',
        p_texto: texto,
        p_meta: {
          batalha_id: batalha.id,
          rodada,
          testador_nome: meuParticipante.nome,
          tipo_teste,
          d20: payload.d20,
          ...(tipo_teste === 'resistencia' ? {
            resistencia_tipo: payload.resistencia_tipo,
            forca_ataque:     payload.forca_ataque,
            forca_defesa:     payload.forca_defesa,
            resultado:        payload.resultado,
          } : {
            chave:       payload.chave,
            nome:        payload.nome,
            coluna:      payload.coluna,
            coluna_base: payload.coluna_base,
            resultado_nome: payload.resultado ? payload.resultado.pt : null,
            resultado:   payload.resultado ? payload.resultado.codigo : null,
            resultado_q: payload.resultado ? payload.resultado.q      : null,
          }),
        },
      }).then(({ error: rpcErr }) => {
        if (rpcErr) console.error('[batalha-jogador] registrar_evento_mesa (teste) falhou:', rpcErr);
      }));
    }

    // Aplicou → a rolagem sai junto, no MESMO update (comMinhaRolagem(…, null)).
    persistJogador({ participantes: comMinhaRolagem(next, null),
      // Se a ação virou a rodada, o dano por rodada que ela cobrou entra no
      // MESMO log — senão a EF cai sozinha, sem nada explicando.
      log: registrarViradaNoLog([...log, entry], eventosVirada, rodadaNova),
      ...(rodadaNova != null ? { rodada: rodadaNova } : {}) });
  };

  /* A RESISTÊNCIA DO ALVO (18/11/2026): o jogador rola pelo personagem e pelo
     animal dele — depois do "Revelar", para não adiantar o resultado. */
  const resolverResistenciaDoAlvo = (alvo, pendId, soma) => {
    const idx = participantes.findIndex((q) => mesmoParticipante(q, alvo));
    if (idx < 0) return;
    const antes = participantes[idx];
    const r = resolverResistenciaPendente(antes, pendId, soma, catalogos);
    if (!r.pend || r.desfecho === 'empate') return;
    const next = participantes.map((q, i) => (i === idx ? r.participante : q));
    const historiaId = batalha && batalha.historia_id;
    if (historiaId) {
      aposGravar(() => supabaseClient.rpc('registrar_evento_mesa', {
        p_historia_id: historiaId, p_tipo: 'teste', p_texto: textoResistenciaNaMesa(antes, r.pend, soma, r.desfecho),
        p_meta: { batalha_id: batalha.id, rodada, resistencia_tipo: r.pend.tipo, resultado: r.desfecho, soma },
      }).then(({ error: rpcErr }) => { if (rpcErr) console.error('[batalha-jogador] registrar_evento_mesa (resistência) falhou:', rpcErr); }));
    }
    persistJogador({ participantes: next, log: [...log, entradaLogResistencia(antes, r.pend, soma, r.desfecho, rodada)] /* a rolagem é de quem está agindo */ });
  };
  const aceitarResistenciaDoAlvo = (alvo, pendId) => {
    const idx = participantes.findIndex((q) => mesmoParticipante(q, alvo));
    if (idx < 0) return;
    const antes = participantes[idx];
    const r = aceitarResistenciaPendente(antes, pendId, catalogos);
    if (!r.pend) return;
    const next = participantes.map((q, i) => (i === idx ? r.participante : q));
    const historiaId = batalha && batalha.historia_id;
    if (historiaId) {
      aposGravar(() => supabaseClient.rpc('registrar_evento_mesa', {
        p_historia_id: historiaId, p_tipo: 'teste', p_texto: textoResistenciaNaMesa(antes, r.pend, null, 'falhou'),
        p_meta: { batalha_id: batalha.id, rodada, resistencia_tipo: r.pend.tipo, resultado: 'falhou', aceitou: true },
      }).then(({ error: rpcErr }) => { if (rpcErr) console.error('[batalha-jogador] registrar_evento_mesa (resistência) falhou:', rpcErr); }));
    }
    persistJogador({ participantes: next, log: [...log, entradaLogAceitou(antes, r.pend, rodada)] /* a rolagem é de quem está agindo */ });
  };

  // ── Item — espelha aplicarItem (inclui baixa no PRÓPRIO inventário, RLS ok) ──
  const handleItem = (payload) => {
    if (!ehMinhaVez || !meuParticipante) return;
    const { instanceId, slug, nome, quantidade } = payload;
    const idx = participantes.findIndex((p) => mesmoParticipante(p, meuParticipante));
    if (idx < 0) return;
    const cat = (catalogos && catalogos.catalogoBySlug) ? catalogos.catalogoBySlug[slug] : null;
    const qtd = Math.max(1, Number(quantidade) || 1);

    let next = [...participantes];
    // Usar item é uma ação: quebra a concentração — espelha aplicarItem.
    next = [...quebrarConcentracao(next, next[idx].inst_id)];
    next[idx] = aplicarEfeitoItemSnapshot(next[idx], cat, qtd);
    // Usar item NÃO gasta PA, mas é um por rodada (18/11/2026) — espelha aplicarItem.
    if (itemJaUsado(next[idx])) return;
    next[idx] = { ...next[idx], item_usado: true };
    const rVez = autoPassarSeNecessario(next, meuParticipante);
    next = rVez.participantes;
    const rodadaNova = rVez.rodadaNova;
    const eventosVirada = rVez.eventos;

    const entry = { rodada, ts: Date.now(), autor_tipo: meuParticipante.tipo, autor_ref_id: meuParticipante.ref_id, autor_nome: meuParticipante.nome, acao: 'item', item_slug: slug, item_nome: nome, quantidade: qtd, efeito_positivo: cat ? (cat.efeito_positivo || null) : null, efeito_negativo: cat ? (cat.efeito_negativo || null) : null };

    // Notifica a Central de Mensagens da Mesa (fire-and-forget — mesmo padrão do Mestre).
    const historiaId = batalha && batalha.historia_id;
    if (historiaId) {
      const texto = `${primeiroNome(meuParticipante.nome)} usou ${nome}`;
      aposGravar(() => supabaseClient.rpc('registrar_evento_mesa', {
        p_historia_id: historiaId,
        p_tipo: 'item',
        p_texto: texto,
        p_meta: { batalha_id: batalha.id, rodada, autor_nome: meuParticipante.nome, item_nome: nome, quantidade: qtd },
      }).then(({ error: rpcErr }) => {
        if (rpcErr) console.error('[batalha-jogador] registrar_evento_mesa (item) falhou:', rpcErr);
      }));
    }

    // Consumo real no PRÓPRIO inventário (personagens RLS: user_id = auth.uid()).
    // Só o inventário — espelha aplicarItem do Mestre. Condição e vitalidade
    // do combate esperam o encerramento (decisão de 01/09/2026).
    // Só com a luta gravada (auditoria item 9): falhou, o item fica na mochila.
    const dono = meuParticipante.ref_id;
    aposGravar(() => consumirItemDoPJ(dono, slug, qtd, catalogos).then((r) => {
      if (!r.ok) { console.error('[batalha-jogador] consumo de item falhou:', r.error); return; }
      const cache = catalogos && catalogos.pjById && catalogos.pjById[dono];
      if (cache) catalogos.pjById[dono] = { ...cache, inventario: r.inventario };
    }));
    // Aplicou → a rolagem sai junto, no MESMO update (comMinhaRolagem(…, null)).
    persistJogador({ participantes: comMinhaRolagem(next, null),
      // Se a ação virou a rodada, o dano por rodada que ela cobrou entra no
      // MESMO log — senão a EF cai sozinha, sem nada explicando.
      log: registrarViradaNoLog([...log, entry], eventosVirada, rodadaNova),
      ...(rodadaNova != null ? { rodada: rodadaNova } : {}) });
  };

  /* Confere a mochila antes de aplicar (auditoria item 27) — o espelho de
     aplicarItemConferido do Mestre. A trava de clique duplo espera a leitura
     (criarTravaDeAcao sabe de promessa). */
  const handleItemRef = React.useRef(null);
  handleItemRef.current = handleItem;
  const handleItemConferido = async (payload) => {
    if (meuParticipante) {
      const ok = await itemAindaNaMochila(meuParticipante.ref_id, payload && payload.slug,
        Math.max(1, Number(payload && payload.quantidade) || 1), catalogos);
      if (!ok) {
        setErro(isEn ? 'That item is no longer in your backpack — the list was refreshed.'
          : 'Esse item não está mais na sua mochila — a lista foi atualizada.');
        return;
      }
    }
    handleItemRef.current(payload);
  };

  // ── Passar a vez — espelha passarVez/novaRodada ──
  /* TABULEIRO (lado Jogador): o jogador só mexe no PRÓPRIO token, e só na
     vez dele — as duas guardas ficam no podeSelecionar/onMover, e a regra
     de custo é a mesma moverParticipante do Mestre. */
  // ── Apoio — espelha aplicarApoio do Mestre ──
  const handleApoio = (payload) => {
    if (!ehMinhaVez || !meuParticipante) return;
    const { ator, alvo, magia, custo_karma, resistencia, d20, resistiu, falhou_teste } = payload;
    const atorIdx = participantes.findIndex((q) => mesmoParticipante(q, ator));
    const alvoIdx = participantes.findIndex((q) => mesmoParticipante(q, alvo));
    if (atorIdx < 0 || alvoIdx < 0) return;
    // Magia de 1 rodada: guarda; quem resolve no fim da rodada é o Mestre.
    if (ehEvocacaoDeFimDaRodada(magia) && !participantes[atorIdx].evocando) {
      guardarPendenteJogador(atorIdx, 'apoio', payload, custo_karma);
      return;
    }

    // Lançar magia derruba a concentração anterior deste conjurador.
    let next = quebrarAntesDoApoio(participantes, atorIdx, magia);

    const k = Math.max(0, custo_karma || 0);
    // Mesma função do lado do Mestre: larga a canalização ou resolve. A regra
    // mora na função pura justamente para as duas cópias não divergirem —
    // foi assim que a cópia do Jogador passou meses sem decrementar
    // status_temp (ver o comentário em aplicarEfeitoTecnica).
    const antesDoApoio = next;
    const passo = passoDeApoio(next, atorIdx, alvoIdx, magia, k, resistiu, falhou_teste);
    next = passo.participantes;
    const curou = curaDoPasso(antesDoApoio, next);
    /* Pergaminho gasta na RESOLUÇÃO, não na largada: quem começa a canalizar
       e é interrompido não perdeu o papel. Falhar no teste ou perder o alvo,
       sim — o pergaminho foi lido. */
    if (passo.fase !== 'iniciou') aposGravar(() => consumirItemDaMagia(ator, magia, catalogos));
    const rVez = autoPassarSeNecessario(next, next[atorIdx]);
    next = rVez.participantes;
    const rodadaNova = rVez.rodadaNova;
    const eventosVirada = rVez.eventos;

    const entry = {
      rodada, ts: Date.now(),
      autor_tipo: meuParticipante.tipo, autor_ref_id: meuParticipante.ref_id,
      autor_nome: meuParticipante.nome,
      acao: 'apoio',
      fase_evocacao: passo.fase,
      ...(passo.extras && passo.extras.length ? { alvos_extras_inst_ids: passo.extras, alvos_extras_nomes: passo.atingidos.slice(1) } : {}),
      alvo_tipo: alvo.tipo, alvo_ref_id: alvo.ref_id, alvo_nome: alvo.nome,
      magia_key: magia.key, magia_nivel: magia.nivel, arma_nome: magia.nome,
      mod_vb: magia.mod_vb, rodadas: magia.rodadas,
      concentracao: !!magia.concentracao,
      custo_karma: k,
      ...(resistencia ? { resistencia, d20, resistiu: !!resistiu } : {}),
      // Quanto a magia devolveu de EF + EH (29/11/2026, para as estatísticas da batalha).
      ...(curou > 0 ? { cura_total: curou } : {}),
    };

    const historiaId = batalha && batalha.historia_id;
    if (historiaId) {
      aposGravar(() => textoPassoDeApoioComCura(passo.fase, meuParticipante.nome, magia, alvo.nome, resistiu, historiaId, lang)
        .then((texto) => supabaseClient.rpc('registrar_evento_mesa', {
          p_historia_id: historiaId,
          p_tipo: 'magia',
          p_texto: texto,
          p_meta: { batalha_id: batalha.id, ...entry },
        }))
        .then(({ error: rpcErr }) => {
          if (rpcErr) console.error('[batalha-jogador] registrar_evento_mesa (apoio) falhou:', rpcErr);
        }));
    }

    // Aplicou → a rolagem sai junto, no MESMO update (comMinhaRolagem(…, null)).
    persistJogador({ participantes: comMinhaRolagem(next, null),
      // Se a ação virou a rodada, o dano por rodada que ela cobrou entra no
      // MESMO log — senão a EF cai sozinha, sem nada explicando.
      log: registrarViradaNoLog([...log, entry], eventosVirada, rodadaNova),
      ...(rodadaNova != null ? { rodada: rodadaNova } : {}) });
  };

  /* MAGIA DE 1 RODADA do lado Jogador (28/09/2026): cobra e guarda o pedido
     (guardarMagiaPendente). O efeito sai pelo painel do Mestre quando a vez
     chegar ao último da ordem — a mesma regra, um só lugar que resolve. */
  const guardarPendenteJogador = (atorIdx, tipoPendente, payload, custoKarma) => {
    const magia = payload.magia;
    let next = [...quebrarConcentracao(participantes, participantes[atorIdx].inst_id)];
    aposGravar(() => consumirItemDaMagia(meuParticipante, magia, catalogos));
    next = guardarMagiaPendente(next, atorIdx, tipoPendente, payload, custoKarma, rodada);
    const rVez = autoPassarSeNecessario(next, next[atorIdx]);
    next = rVez.participantes;
    const texto = lang === 'en'
      ? `${primeiroNome(meuParticipante.nome)} cast ${magia.nome} — the spell takes effect at the end of the round.`
      : `${primeiroNome(meuParticipante.nome)} evocou ${magia.nome} — a magia sai no fim da rodada.`;
    const entry = { rodada, ts: Date.now(), acao: 'sistema', texto,
      autor_tipo: meuParticipante.tipo, autor_ref_id: meuParticipante.ref_id, autor_nome: meuParticipante.nome,
      magia_key: magia.key, fase_evocacao: 'pendente' };
    const historiaId = batalha && batalha.historia_id;
    if (historiaId) {
      aposGravar(() => supabaseClient.rpc('registrar_evento_mesa', {
        p_historia_id: historiaId, p_tipo: 'magia', p_texto: texto,
        p_meta: { batalha_id: batalha.id, rodada, magia_key: magia.key, fase_evocacao: 'pendente' },
      }).then(({ error: rpcErr }) => { if (rpcErr) console.error('[batalha-jogador] registrar_evento_mesa (pendente) falhou:', rpcErr); }));
    }
    persistJogador({ participantes: comMinhaRolagem(next, null),
      log: registrarViradaNoLog([...log, entry], rVez.eventos, rVez.rodadaNova),
      ...(rVez.rodadaNova != null ? { rodada: rVez.rodadaNova } : {}) });
  };

  const moverNoTabuleiroJogador = (p, idx, destino) => {
    if (salvando || !meuParticipante) return false;
    // Conduzir Oponente (14/09/2026): na minha vez, levo o adversário que
    // conduzo. Mesma regra do Mestre (moverNoTabuleiro), sem gastar PA.
    if (!mesmoParticipante(p, meuParticipante) && conducaoDisponivel(p, meuParticipante) > 0) {
      if (!ehMinhaVez) { setErro(motivoMovimento('nao_e_a_vez', isEn)); return false; }
      const rc = conduzirParticipante(p, meuParticipante, destino, participantes);
      if (!rc.ok) { setErro(motivoMovimento(rc.motivo, isEn)); return false; }
      let conduzido = participantes.map((q, i) => (i === idx ? rc.participante : q));
      conduzido = bandoSegueLider(montariaSegue(conduzido, p.inst_id), p.inst_id);
      setErro(null);
      persistJogador({ participantes: comMinhaRolagem(conduzido, null) });
      return true;
    }
    if (!mesmoParticipante(p, meuParticipante)) return false;
    if (!ehMinhaVez) { setErro(motivoMovimento('nao_e_a_vez', isEn)); return false; }
    const r = moverParticipante(p, destino, participantes);
    if (!r.ok) { setErro(motivoMovimento(r.motivo, isEn)); return false; }
    // Ver moverNoTabuleiro: mover gasta 1 PA (13/09/2026), passa a vez se era
    // a última ação e NÃO quebra a concentração (correção de 12/09/2026).
    const movido = participantes.map((q, i) => (i === idx ? r.participante : q));
    // A montaria vai junto: dois tokens em células diferentes seria pior do
    // que não ter montaria (ver montariaSegue).
    const rVez = autoPassarSeNecessario(montariaSegue(movido, p.inst_id), meuParticipante);
    setErro(null);
    // comMinhaRolagem(…, null): com a rolagem pendente o menu fica travado e
    // não se anda — mas se a rodada virar aqui, a regra de toda gravação com
    // log vale igual (globais-tabuleiro.test.js).
    persistJogador({ participantes: comMinhaRolagem(rVez.participantes, null),
      ...(rVez.rodadaNova != null
        ? { rodada: rVez.rodadaNova, log: registrarViradaNoLog(log, rVez.eventos, rVez.rodadaNova) }
        : {}) });
    return true;
  };

  const handlePassar = () => {
    if (!ehMinhaVez || !current) return;

    // Notifica a Central de Mensagens da Mesa (fire-and-forget).
    const historiaId = batalha && batalha.historia_id;
    if (historiaId && meuParticipante) {
      // O "passou a vez" só sai se a vez passou mesmo (auditoria item 9).
      aposGravar(() => supabaseClient.rpc('registrar_evento_mesa', {
        p_historia_id: historiaId,
        p_tipo: 'sistema',
        p_texto: `${primeiroNome(meuParticipante.nome)} passou a vez`,
        p_meta: { batalha_id: batalha.id, rodada, autor_nome: meuParticipante.nome },
      }).then(({ error: rpcErr }) => {
        if (rpcErr) console.error('[batalha-jogador] registrar_evento_mesa (passar) falhou:', rpcErr);
      }));
    }

    // Passar encerra o turno: a rolagem feita e não aplicada morre com ele.
    const participantesLimpos = comMinhaRolagem(participantes, null);
    const prox = proximoAtivo(participantesLimpos, current.ordem);
    if (prox) {
      const next = participantesLimpos.map((p) => ({ ...p, atual: mesmoParticipante(p, prox) }));
      persistJogador({ participantes: next });
    } else {
      // deu a volta → nova rodada — MESMA virada consolidada do Mestre
      // (Fase 1.2): dano por rodada + decremento + iniciativa efetiva.
      // (Antes esta cópia nem decrementava status_temp — inconsistência corrigida.)
      const { participantes: next, eventos } = montarNovaRodada(participantesLimpos);
      const novaR = rodada + 1;
      persistJogador({
        participantes: next,
        log: registrarViradaNoLog(log, eventos, novaR),
        rodada: novaR,
      });
    }
  };

  // ── Encerrar (desistir) — status do próprio PJ vira 'desistiu' ──
  /* SEM BOTÃO DE PROPÓSITO (auditoria item 43, 14/11/2026). O "Encerrar"
     (desistir) saiu do card do jogador em 14/09/2026, a pedido do usuário; quem
     tira o PJ da luta é o Mestre, pelo estado no card dele (mudarStatus, a
     mesma saidaDeCombate). A função fica pronta caso o botão volte. */
  const handleDesistir = () => {
    if (!meuParticipante) return;
    // MESMA regra do Mestre (mudarStatus): muda o status, derruba a magia
    // que o PJ sustentava e libera a vez. Antes esta cópia não fazia nem uma
    // nem outra — e quando o desistente era o ÚLTIMO da ordem, zerava o
    // `atual` de todos e a batalha ficava sem ninguém na vez (softlock).
    const r = saidaDeCombate(participantes, meuParticipante, 'desistiu');
    if (r.participantes === participantes) return;  // não achou o PJ na lista
    // Sair da batalha também mata a rolagem feita e não aplicada.
    let next = comMinhaRolagem(r.participantes, null);
    let rodadaNova = null;
    let logVirada = null;
    if (r.viraRodada) {                             // era o último → vira a rodada
      // O dano por rodada da virada vai pro log, como em todo outro caminho que
      // vira a rodada — aqui era descartado e a EF caía sem explicação.
      const virada = montarNovaRodada(next);
      next = virada.participantes;
      rodadaNova = rodada + 1;
      logVirada = registrarViradaNoLog(log, virada.eventos, rodadaNova);
    }

    // Notifica a Central de Mensagens da Mesa (fire-and-forget).
    const historiaId = batalha && batalha.historia_id;
    if (historiaId) {
      aposGravar(() => supabaseClient.rpc('registrar_evento_mesa', {
        p_historia_id: historiaId,
        p_tipo: 'aviso',
        p_texto: `${primeiroNome(meuParticipante.nome)} desistiu da batalha`,
        p_meta: { batalha_id: batalha.id, rodada, autor_nome: meuParticipante.nome },
      }).then(({ error: rpcErr }) => {
        if (rpcErr) console.error('[batalha-jogador] registrar_evento_mesa (desistir) falhou:', rpcErr);
      }));
    }

    persistJogador({ participantes: next,
      ...(rodadaNova != null ? { rodada: rodadaNova } : {}),
      ...(logVirada && logVirada !== log ? { log: logVirada } : {}) });
  };

  const nomeStatus = (s) => {
    const st = s || 'ativo';
    // i18n-sync (Fase 3.3): rótulos de status via COPY[lang].batalha
    const map = {
      ativo: tb.statusAtivo, passou: tb.statusPassou, desmaiado: tb.statusDesmaiado,
      morto: tb.statusMorto, desistiu: tb.statusDesistiu,
    };
    return map[st] || st;
  };

  /* ── A MESA DO JOGADOR (08/11/2026) ──────────────────────────────────────
     Usuário: "Eu quero que a visão do jogador na batalha seja mais parecida
     com a do mestre. Mas não precisa mostrar a ordem de ação (iniciativa).
     Melhore o card de ações […] Reformule completamente usando impeccable e
     nosso design novo e elegante."

     A mesma mesa do Mestre (.batalha-mesa), sem a coluna da iniciativa:
     tabuleiro no meio e o combatente escolhido no painel fixo da direita
     (painelEl — o tabuleiro desenha o card lá, por portal). Sem escolha, o
     painel mostra o próprio personagem. O topo é o trilho da condução, só
     de leitura: rodada, a luz da cena e de quem é a vez — a faixa "É a sua
     vez" saiu, o trilho diz.

     Do adversário o jogador vê retrato, nome, estado e efeitos; os números
     dele seguem fora (14/09/2026). Os botões do turno são os do Mestre
     (BotoesDoTurno): cada um abre o modal de uma ação só. */
  const chaveDe = (q) => (q ? (q.inst_id || (q.tipo + ':' + q.ref_id)) : null);
  /* Atrás da cortina (10/11/2026): os outros aparecem como estavam quando a
     vez abriu, e quem chegou no meio dela só aparece na revelação. */
  const naCortina = MC ? MC.participantesNaCortina(participantes, cortina, [chaveDe(meuPj), chaveDe(meuParticipante)]) : participantes;
  const visiveis = naCortina.map((p, i) => ({ p, i })).filter((e) => !ehReforco(e.p) && !e.p.oculto_na_cortina);
  /* O PAINEL NUNCA FICA VAZIO (08/11/2026, usuário: "Eu quero que o menu
     lateral direito do personagem, apareça para ele mesmo fora de sua vez" —
     o painel ficava vazio). O escolhido tem de estar NO TABULEIRO (visiveis):
     um índice de quem não está lá — o reforço chegando, que caía como
     "primeiro da lista" — não tinha card para mostrar. A ordem: quem ele
     escolheu; senão o próprio personagem; senão o primeiro à vista. */
  const idxEscolhido = (() => {
    const naMesa = (k) => k >= 0 && visiveis.some((e) => e.i === k);
    const k = escolhidoChave != null ? participantes.findIndex((q) => chaveDe(q) === escolhidoChave) : -1;
    if (naMesa(k)) return k;
    const meu = meuPj ? participantes.findIndex((q) => mesmoParticipante(q, meuPj)) : -1;
    if (naMesa(meu)) return meu;
    return visiveis.length ? visiveis[0].i : null;
  })();
  const NOME_LUZ = isEn
    ? { clara: 'Lit', parcial: 'Partial darkness', total: 'Total darkness', magica: 'Magical darkness' }
    : { clara: 'Claro', parcial: 'Escuridão parcial', total: 'Escuridão total', magica: 'Escuridão mágica' };
  const abrirAcao = (aba, alvoId, escopo) => { setAtaqueContra({ id: alvoId, aba, unica: true, escopo: escopo || null }); setAcaoOpen(true); };
  const retratoDe = (p) => {
    const inimigo = p.tipo === 'criatura' && p.dono_pj == null;
    const foto = fotoDoCombatente(p, null);
    return foto
      ? <img className="batalha-painel-ret" src={foto} alt="" />
      : <span className={'batalha-painel-ret batalha-painel-mono' + (inimigo ? ' is-inimigo' : '')} aria-hidden="true">{String(p.nome || '?').charAt(0)}</span>;
  };

  return (
    <DadosReaisCtx.Provider value={!!batalha.dados_reais}>
    <div className="menestrel-ui fp-page batalha-jog-root">
      <div className="fp-card batalha-mng-page batalha-jog-card">
        {/* Modo Treino: aviso fixo no canto direito inferior (21/11/2026). Saiu
            da tela do jogador em 30/11/2026 (usuário: 'Não mostre "modo treino",
            e "claro" para o jogador'). */}
        {false && batalha.treinamento && (
          <span className="batalha-treino-selo" role="status">
            <i className="ti ti-school" aria-hidden="true" />
            {isEn ? 'Training mode' : 'Modo Treino'}
          </span>
        )}
        <div className="cartoes-barra batalha-trilho">
          <span id="batalha-rodada-vaga" className="batalha-rodada-vaga" />
          <div className="best-header-acoes" role="toolbar" aria-label={isEn ? 'Battle' : 'Batalha'}>
            <button type="button" className="mc-acao" onClick={onVoltar} disabled={rolagemPendente}
              onMouseEnter={(e) => rolagemPendente && abrirTip(e, tb.concluaARolagemPendente)} onMouseLeave={fecharTip}>
              <i className="ti ti-arrow-left" aria-hidden="true" />
              <span className="mc-acao-rotulo">{isEn ? 'Sheet' : 'Ficha'}</span>
            </button>
            <button type="button" className="mc-acao batalha-notificacoes"
              onClick={() => window.dispatchEvent(new Event('menestrel:abrir-notificacoes'))}>
              <i className="ti ti-bell" aria-hidden="true" />
              <span className="mc-acao-rotulo">{isEn ? 'Notifications' : 'Notificações'}</span>
            </button>
            {/* A luz é do Mestre: aqui só se lê (o nome e, no balão, a penalidade).
                Claro não aparece (30/11/2026): só a escuridão, que muda o jogo. */}
            {visibilidade !== 'clara' && <span className={'mc-acao is-leitura visib-' + visibilidade}
              onMouseEnter={(e) => abrirTip(e, textoVisibilidade(visibilidade, tb))} onMouseLeave={fecharTip}>
              <i className={'ti ' + VISIBILIDADE_ICONE[visibilidade]} aria-hidden="true" />
              <span className="mc-acao-rotulo">{NOME_LUZ[visibilidade] || visibilidade}</span>
            </span>}
            {current && (
              <span className={'batalha-trilho-vez' + (minhaVezAgora ? ' is-minha' : '')} role="status">
                <i className={'ti ' + (aguardandoRevelar ? 'ti-feather' : minhaVezAgora ? 'ti-player-play' : 'ti-hourglass')} aria-hidden="true" />
                {aguardandoRevelar ? (isEn ? 'The Master is narrating' : 'O Mestre está narrando')
                  : minhaVezAgora ? tb.eASuaVez : interpolate(tb.eAVezDe, { nome: current.nome })}
              </span>
            )}
          </div>
        </div>

        {!catalogos ? (
          <div className="batalha-loading-msg">{tb.carregandoBatalha}</div>
        ) : (
          <div className="batalha-conduzir">
            <div className="batalha-mesa batalha-mesa--jogador">
              <div className="batalha-mesa-centro">
                <TabuleiroBatalha rodada={rodada || 1} obstaculos={batalha.obstaculos || null} treino={false}
                  // Reforço chegando fica de fora: surpresa até a virada (29/09/2026).
                  entradas={visiveis}
                  meta={{}}
                  visibilidade={visibilidade}
                  ambiente={ambiente}
                  semBancada
                  painelEl={painelEl}
                  selecionado={idxEscolhido}
                  /* Saque no clique (30/11/2026): o caído que eu posso saquear abre a janela. */
                  onSelecionar={(i) => {
                    const p = participantes[i];
                    setEscolhidoChave(chaveDe(p));
                    if (p && meuParticipante && p !== meuParticipante && !batalha.treinamento && podeSaquear(meuParticipante, p)) setSaqueDe(p.inst_id);
                  }}
                  /* O próprio token, e — Conduzir Oponente (14/09/2026) — o do
                     adversário que eu conduzo. */
                  podeSelecionar={(p) => !salvando && podeAgir && !aguardandoRevelar && ehMinhaVez && !!meuParticipante
                    && (mesmoParticipante(p, meuParticipante)
                      ? movimentoDisponivel(p) > 0
                      : conducaoDisponivel(p, meuParticipante) > 0)}
                  alcanceDe={(p) => (!meuParticipante ? null
                    : mesmoParticipante(p, meuParticipante) ? movimentoDisponivel(p)
                    : (conducaoDisponivel(p, meuParticipante) > 0 ? conducaoDisponivel(p, meuParticipante) : null))}
                  onMover={moverNoTabuleiroJogador}
                  salvando={salvando}
                  isEn={isEn}
                  tb={tb}
                  abrirTip={abrirTip}
                  fecharTip={fecharTip}
                  aviso={erro}
                  menuTravado={rolagemPendente}
                  menuDe={(p, i, fechar, mover) => {
                    const ehEu = meuParticipante && mesmoParticipante(p, meuParticipante);
                    const naVez = ehMinhaVez && souAtivo && !!meuParticipante && !aguardandoRevelar;
                    return (
                      <div className={'batalha-fighter em-menu status-' + (p.status || 'ativo') + (p.atual ? ' atual' : '')}>
                        <div className="batalha-fighter-main">
                          <div className="batalha-fighter-head">
                            <div className="batalha-fighter-id no-pointer">
                              {retratoDe(p)}
                              <span className={'batalha-fighter-nome' + (ehEu ? ' eu' : '')}>{p.nome || ''}</span>
                              <span className="batalha-card-pools-nome">
                                {/* As energias só do próprio personagem (14/09/2026). */}
                                {ehEu && POOLS_DO_CARD.filter((d) => (d.pool !== 'res' || (p.res_max || 0) > 0) && (d.pool !== 'ar' || (p.ar_max || 0) > 0 || (p.ar || 0) > 0) && (d.pool !== 'ka' || (p.karma_max || 0) > 0)).map((d) => (
                                  <PoolBotao key={d.pool} def={d} valor={p[d.campo]} max={p[d.campo + '_max']}
                                    isEn={isEn} linha abrirTip={abrirTip} fecharTip={fecharTip} />
                                ))}
                                {/* Ações e Veloc. só do próprio (30/11/2026, usuário: 'Não mostre "ações, veloc." dos outros'). */}
                                {ehEu && <NumerosDoCombatente p={p} tb={tb} isEn={isEn} abrirTip={abrirTip} fecharTip={fecharTip} celulas soBarras />}
                                <StatusTempChips p={p} tb={tb} somenteLeitura
                                  abrirTip={abrirTip} fecharTip={fecharTip} />
                                {!ehEu && (
                                  <span className="batalha-stat batalha-stat-estado dim"
                                    onMouseEnter={(e) => abrirTip(e, nomeStatus(p.status))}
                                    onMouseLeave={fecharTip}
                                    aria-label={nomeStatus(p.status)}>
                                    <i className={'ti ' + iconeStatus(p.status || 'ativo')} aria-hidden="true" />
                                  </span>
                                )}
                              </span>
                            </div>
                          </div>
                          {/* A DISTÂNCIA ATÉ MIM (08/11/2026, usuário: "Ao selecionar um
                              combatente, mostre a distância entre meu personagem e o
                              combatente selecionado"). A mesma medida do painel de ação
                              (distanciaEntre: borda a borda, 1 casa = 1 m). Fora do
                              tabuleiro, um dos dois sem posição, não há o que medir. */}
                          {!ehEu && meuParticipante && (() => {
                            const d = typeof distanciaEntre === 'function' ? distanciaEntre(meuParticipante, p) : null;
                            if (d == null) return null;
                            return (
                              <div className="batalha-menu-acoes batalha-card-barra batalha-distancia">
                                <div className="batalha-fighter-stats">
                                  <span className="batalha-celulas">
                                    <span className="batalha-cel">
                                      <span className="batalha-cel-rot">{isEn ? 'Distance' : 'Distância'}</span>
                                      <b className="batalha-cel-val">{d}<small> m</small></b>
                                    </span>
                                  </span>
                                </div>
                              </div>
                            );
                          })()}
                          {ehEu && (
                            <div className="batalha-menu-acoes batalha-card-barra">
                              <div className="batalha-fighter-stats">
                                <NumerosDoCombatente p={p} tb={tb} isEn={isEn} abrirTip={abrirTip} fecharTip={fecharTip} celulas />
                              </div>
                              {/* Fora da vez: consultar, sem usar (08/11/2026). */}
                              {!naVez && (() => {
                                const tipos = [['magia', 'ti-sparkles'], ['tecnica', 'ti-bolt'], ['habilidade', 'ti-icosahedron']]
                                  .filter(([t]) => listaParaConsulta(t, p, catalogos).length > 0);
                                if (!tipos.length) return null;
                                const ROT = { magia: isEn ? 'Spells' : 'Magias', tecnica: isEn ? 'Techniques' : 'Técnicas', habilidade: isEn ? 'Skills' : 'Habilidades' };
                                return (
                                  <div className="batalha-card-botoes batalha-acoes-nomeadas batalha-consulta">
                                    {tipos.map(([t, ic]) => (
                                      <BotaoAcaoMenu key={t} icone={ic} comRotulo rotulo={ROT[t]} extraClasse={'batalha-consulta-' + t}
                                        onClick={() => setConsulta(t)} abrirTip={abrirTip} fecharTip={fecharTip} />
                                    ))}
                                  </div>
                                );
                              })()}
                              {naVez && (
                                <BotoesDoTurno ator={p} catalogos={catalogos} isEn={isEn} tb={tb}
                                  travado={salvando || rolagemPendente}
                                  semAcao={!temAcaoRestante(p)}
                                  motivoTravado={rolagemPendente ? tb.concluaARolagemPendente : null}
                                  onAcao={(aba) => abrirAcao(aba, undefined, 'pessoal')} mover={mover} escopo="pessoal"
                                  onEncerrar={() => { fechar(); handlePassar(); }}
                                  encerrarDesativado={salvando || rolagemPendente}
                                  abrirTip={abrirTip} fecharTip={fecharTip} />
                              )}
                            </div>
                          )}
                          {/* CONTRA ESTE COMBATENTE, na minha vez: Atacar e Magia
                              abrem o modal de uma ação só, já com ele de alvo;
                              Conduzir Oponente (14/09/2026) e Saquear seguem. */}
                          {/* APOIO NO CARD DO ALIADO (10/11/2026): Magia de apoio e Técnica de
                              aliados (Voz de Comando), já com ele de alvo — ver apoioNoEscopo.
                              Arma continua: atacar o amigo segue possível. */}
                          {!ehEu && naVez && podeSerAtacado(p) && ladoNaBatalha(p) === ladoNaBatalha(meuParticipante) && (() => {
                            const temArma = podeAtacarSobProvocacao(meuParticipante, p, participantes)
                              && ataquesDoAtor(meuParticipante, catalogos).length > 0;
                            const temApoio = magiasDeApoioDoAtor(meuParticipante, catalogos).some((m) => apoioNoEscopo(m, 'aliado'));
                            const temTecnica = tecnicasDoAtor(meuParticipante, catalogos).some((t) => tecnicaNoEscopo(t, 'aliado'))
                              && podeUsarTecnicaAgora(meuParticipante);
                            if (!temArma && !temApoio && !temTecnica) return null;
                            const bloqueado = salvando || rolagemPendente || !temAcaoRestante(meuParticipante);
                            return (
                              <div className="batalha-menu-acoes batalha-card-barra">
                                <div className="batalha-card-botoes batalha-acoes-nomeadas batalha-turno">
                                  {temArma && (
                                    <BotaoAcaoMenu icone="ti-sword" comRotulo rotulo={rotuloDaAcao('arma', isEn)}
                                      disabled={bloqueado} onClick={() => abrirAcao('arma', p.inst_id)}
                                      abrirTip={abrirTip} fecharTip={fecharTip} />
                                  )}
                                  {temApoio && (
                                    <BotaoAcaoMenu icone="ti-sparkles" comRotulo rotulo={rotuloDaAcao('magia', isEn)}
                                      extraClasse="batalha-apoio-aliado"
                                      disabled={bloqueado} onClick={() => abrirAcao('apoio', p.inst_id, 'aliado')}
                                      abrirTip={abrirTip} fecharTip={fecharTip} />
                                  )}
                                  {temTecnica && (
                                    <BotaoAcaoMenu icone="ti-bolt" comRotulo rotulo={rotuloDaAcao('tecnica_teste', isEn)}
                                      disabled={bloqueado} onClick={() => abrirAcao('tecnica_teste', p.inst_id, 'aliado')}
                                      abrirTip={abrirTip} fecharTip={fecharTip} />
                                  )}
                                </div>
                              </div>
                            );
                          })()}
                          {!ehEu && naVez && podeSerAtacado(p) && ladoNaBatalha(p) !== ladoNaBatalha(meuParticipante) && (() => {
                            const podeAtacar = podeAtacarSobProvocacao(meuParticipante, p, participantes);
                            const temArma = podeAtacar && ataquesDoAtor(meuParticipante, catalogos).length > 0;
                            // A magia sem dano que mira o inimigo também abre o botão (29/11/2026, a Aura Divina
                            // do Galadar) — o mesmo da mesa do Mestre, ver o card do inimigo lá.
                            const temMagia = podeAtacar && (magiasOfensivasDoAtor(meuParticipante, catalogos).length > 0
                              || magiasDeApoioDoAtor(meuParticipante, catalogos).some((m) => m.alvo === 'inimigo'));
                            // Técnica contra este alvo (08/11/2026) — ver a mesa do Mestre.
                            const temTecnica = podeAtacar && tecnicasDoAtor(meuParticipante, catalogos).length > 0
                              && podeUsarTecnicaAgora(meuParticipante);
                            const podeConduzir = !!mover && conducaoDisponivel(p, meuParticipante) > 0;
                            // Aproximar (30/11/2026): anda até este alvo com o passo da rodada.
                            const destAprox = podeAgir && !aguardandoRevelar ? destinoDeAproximar(meuParticipante, p, participantes) : null;
                            if (!temArma && !temMagia && !temTecnica && !podeConduzir && !destAprox) return null;
                            const bloqueado = salvando || rolagemPendente || !temAcaoRestante(meuParticipante);
                            return (
                              <div className="batalha-menu-acoes batalha-card-barra">
                                <div className="batalha-card-botoes batalha-acoes-nomeadas batalha-turno">
                                  {temArma && (
                                    <BotaoAcaoMenu icone="ti-sword" comRotulo rotulo={rotuloDaAcao('arma', isEn)}
                                      disabled={bloqueado} onClick={() => abrirAcao('arma', p.inst_id)}
                                      abrirTip={abrirTip} fecharTip={fecharTip} />
                                  )}
                                  {temMagia && (
                                    <BotaoAcaoMenu icone="ti-sparkles" comRotulo rotulo={rotuloDaAcao('magia', isEn)}
                                      disabled={salvando || rolagemPendente || (!temAcaoRestante(meuParticipante) && !temInstantaneaLivre(meuParticipante, catalogos))} onClick={() => abrirAcao('magia', p.inst_id)}
                                      abrirTip={abrirTip} fecharTip={fecharTip} />
                                  )}
                                  {temTecnica && (
                                    <BotaoAcaoMenu icone="ti-bolt" comRotulo rotulo={rotuloDaAcao('tecnica_teste', isEn)}
                                      disabled={bloqueado} onClick={() => abrirAcao('tecnica_teste', p.inst_id)}
                                      abrirTip={abrirTip} fecharTip={fecharTip} />
                                  )}
                                  {podeConduzir && (
                                    <BotaoAcaoMenu icone="ti-arrows-move" comRotulo
                                      rotulo={tb.conduzir || (isEn ? 'Lead' : 'Conduzir')}
                                      disabled={salvando || rolagemPendente} onClick={mover}
                                      abrirTip={abrirTip} fecharTip={fecharTip} />
                                  )}
                                  {destAprox && (
                                    <BotaoAcaoMenu icone="ti-walk" comRotulo rotulo={isEn ? 'Approach' : 'Aproximar'}
                                      disabled={salvando || rolagemPendente}
                                      onClick={() => { fecharTip(); moverNoTabuleiroJogador(meuParticipante, participantes.findIndex((q) => mesmoParticipante(q, meuParticipante)), destAprox); }}
                                      abrirTip={abrirTip} fecharTip={fecharTip} />
                                  )}
                                </div>
                              </div>
                            );
                          })()}
                          {/* SAQUEAR (25/09/2026): meu PJ de pé encostado numa
                              criatura caída. Não gasta PA. */}
                          {!ehEu && meuParticipante && !batalha.treinamento && podeSaquear(meuParticipante, p) && (
                            <div className="batalha-menu-acoes batalha-card-barra">
                              <div className="batalha-card-botoes batalha-acoes-nomeadas batalha-turno">
                                <BotaoAcaoMenu icone="ti-backpack" comRotulo rotulo={isEn ? 'Loot' : 'Saquear'}
                                  disabled={salvando} onClick={() => setSaqueDe(p.inst_id)}
                                  abrirTip={abrirTip} fecharTip={fecharTip} />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  }}
                />
              </div>
              <aside className="batalha-mesa-painel" ref={setPainelEl} aria-label={isEn ? 'Combatant' : 'Combatente'} />
            </div>
          </div>
        )}
      </div>
      {/* Painel de Ação — ModalShell desde 17/09/2026, igual ao do Mestre.
          O ator é SEMPRE `meuParticipante`: o Jogador só age pelo próprio PJ,
          mesmo quando abriu o painel pelo avatar de um inimigo (aí
          `ataqueContra` só escolhe alvo e aba iniciais). */}
      {acaoOpen && ehMinhaVez && souAtivo && !aguardandoRevelar && catalogos && meuParticipante && (
        <AcaoModal
          key={ataqueContra ? 'contra-' + ataqueContra.id + '-' + ataqueContra.aba + (ataqueContra.unica ? '-unica' : '') + (ataqueContra.escopo ? '-' + ataqueContra.escopo : '') : 'proprio'}
          alvoInicialId={ataqueContra ? ataqueContra.id : undefined}
          abaInicial={ataqueContra ? ataqueContra.aba : undefined}
          abaUnica={ataqueContra && ataqueContra.unica ? ataqueContra.aba : undefined}
          escopo={ataqueContra ? ataqueContra.escopo || null : null}
          ator={meuParticipante}
          participantes={participantes}
          catalogos={catalogos}
          lang={lang}
          visibilidade={visibilidade}
        ambiente={ambiente}
          onAplicar={umaAcaoPorVez(handleAcao)}
          onAplicarTeste={umaAcaoPorVez(handleTeste)}
          onAplicarItem={umaAcaoPorVez(handleItemConferido)}
          onAplicarApoio={umaAcaoPorVez(handleApoio)}
          travado={rolagemPendente}
          onClose={() => { setAcaoOpen(false); setRolagemPendente(false); }}
          onRolagemPendenteChange={setRolagemPendente}
          rolagemSalva={rolagemSalva}
          onRolagemSalvaChange={salvarRolagem}
          abrirTip={abrirTip}
          fecharTip={fecharTip}
        />
      )}
      {window.EfeitosDaVez && <window.EfeitosDaVez batalhaId={batalha.id} cortina={cortina} log={log} isEn={isEn} />}
      {/* Resistência à Dor (30/11/2026): o meu personagem, ou o animal dele, ia desmaiar. */}
      {(batalha.estado || 'ativa') === 'ativa' && meuPj && (() => {
        const q = participantes.find((x) => x && x.escolha_dor && !x.dor_decisao
          && (mesmoParticipante(x, meuPj) || (x.dono_pj != null && String(x.dono_pj) === String(meuPj.ref_id))));
        if (!q) return null;
        /* Fora da vez o jogador não grava a batalha: a escolha vai pela RPC
           escolher_resistencia_dor, e a tela do Mestre a aplica. */
        return (
          <EscolhaDorModal p={q} lang={lang} ocupado={salvando} onEscolher={(usa) => {
            supabaseClient.rpc('escolher_resistencia_dor', { p_batalha_id: batalha.id, p_inst_id: q.inst_id, p_usar: !!usa })
              .then(({ data, error: e }) => { if (e || !(data && data.ok)) setErro((e && e.message) || (data && data.motivo) || 'erro'); });
          }} />
        );
      })()}
      {avisoVez && (
        <div className="batalha-aviso-vez" role="status" aria-live="assertive">
          <i className="ti ti-sword" aria-hidden="true" />
          {/* 10/11/2026, usuário: "uma mensagem na tela apenas para o combatente 'É sua vez de atacar!'". */}
          <span>{tb.avisoVezAtacar || (isEn ? 'Your turn to strike!' : 'É sua vez de atacar!')}</span>
        </div>
      )}
      {(() => {
        if (aguardandoRevelar || !catalogos || pjAtivoId == null) return null;
        const r = proximaResistencia(participantes, (p) => !resistenciaDoMestre(p) && quemRolaResistencia(p) === String(pjAtivoId));
        return r ? (
          <RolagemResistencia key={r.pend.id} alvo={r.alvo} pend={r.pend} lang={lang} ocupado={salvando}
            onResultado={(soma) => resolverResistenciaDoAlvo(r.alvo, r.pend.id, soma)}
            onAceitar={() => aceitarResistenciaDoAlvo(r.alvo, r.pend.id)} />
        ) : null;
      })()}
      {consulta && meuPj && catalogos && (
        <ConsultaModal tipo={consulta} ator={meuPj} catalogos={catalogos} isEn={isEn} lang={lang}
          onClose={() => setConsulta(null)} />
      )}
      {saqueDe && catalogos && meuParticipante && (() => {
        const alvo = participantes.find((q) => q.inst_id === saqueDe);
        // Treino não tem espólio (30/11/2026, usuário: "Em treinamento não há espólio").
        if (!alvo || batalha.treinamento || !podeSaquear(meuParticipante, alvo)) return null;
        return (
          <SaqueModal alvo={alvo} criatura={catalogos.criById[alvo.ref_id]}
            catalogoBySlug={catalogos.catalogoBySlug} saqueadores={[meuParticipante]}
            isEn={isEn} lang={lang} onClose={() => setSaqueDe(null)}
            onPegar={async (pj, slug, qtd, jaTirado) => {
              if (ehTreino(catalogos)) {
                // Treino: nada vai ao banco — o cache e a anotação, como antes.
                const r = await gravarSaqueNoPj(pj.ref_id, slug, qtd, catalogos);
                if (r.error) return r;
                await persistJogador({ participantes: anotarSaque(participantes, alvo.inst_id, slug, qtd, jaTirado) }, { manterAberto: true });
              } else {
                // O servidor grava o item e o `saqueado`; o eco do realtime traz a anotação.
                // Depois da gravação em voo: a RPC lê a mesa do banco (revisão de 14/11/2026).
                await filaGravacao.current;
                const r = await saquearPeloServidor(batalha.id, pj.ref_id, alvo.inst_id, slug, qtd, isEn);
                if (r.error) return r;
              }
              if (batalha.historia_id) {
                const item = (catalogos.catalogoBySlug[slug] || {}).nome || slug;
                supabaseClient.rpc('registrar_evento_mesa', {
                  p_historia_id: batalha.historia_id, p_tipo: 'item', p_texto: textoSaque(pj.nome, qtd, item, alvo.nome, isEn),
                  p_meta: { batalha_id: batalha.id, acao: 'saquear', item, quantidade: qtd },
                }).then(({ error: e }) => { if (e) console.error('[batalha-jogador] log do saque falhou:', e); });
              }
              return {};
            }} />
        );
      })()}
      {/* Tooltip do menu do token (botões só-ícone). Portal, então pode ficar
          no fim da árvore — sai por cima do menu de qualquer jeito. */}
      <PortalTooltip tip={tip} onEnter={manterTip} onLeave={fecharTip} />
    </div>
    </DadosReaisCtx.Provider>
  );
}


// MotorBatalha: funções PURAS do motor expostas pra testes (Vitest) — não usar na UI de outras fases.
// ── i18n-sync (Fase 3.3, 07/2026) ─────────────────────────────────
// Strings da UI de batalha vêm de COPY[lang].batalha (padrão 05-convites).
// FORA do i18n por decisão: CRITICOS_TABELA, FALHA_CRITICA_TABELA e os nomes
// de status do FC_EFEITOS — são CONTEÚDO de jogo da camada pura (testada),
// PT-only como o catálogo. Fallback pt cobre COPY ausente (testes Vitest).
function tBat(lang) {
  return (((typeof COPY !== 'undefined' && (COPY[lang] || COPY.pt)) || {}).batalha) || {};
}

Object.assign(window, {
  BatalhasHistoriaView, BatalhaJogadorView, BatalhaPreparoJogador, ConduzirBatalhaView,
  // O retrato da criatura no tabuleiro (29/11/2026).
  fotoDoCombatente,
  // A lista de Configurações do trilho da batalha (30/11/2026).
  MenuConfigBatalha,
  // Dado real (17/11/2026, dado-real.test.jsx).
  DadosReaisCtx, ValorDoDadoReal, ModalDadoReal, DadoOverlay,
  // O d10 da iniciativa extra (11/11/2026, iniciativa-d10.test.js).
  rolarD10, ehInimigoDoMestre, criaturaDoMestre, rolarIniciativaDosInimigos,
  // O botão de restaurar do treino (11/11/2026).
  restaurarPoolsDoTreino,
  // O resumo da última rodada no card (11/11/2026, resumo-rodada.test.js).
  resumoDaUltimaRodada, ResumoUltimaRodada,
  // tabuleiro.jsx chama as duas soltas (passo da montaria, bloqueio de
  // sem_acoes): sem estarem no window, o typeof de lá dava sempre falso.
  vbParaMovimento, statusTemEfeito,
  // AcaoPanel NÃO entra em MotorBatalha (que é contrato de funções puras):
  // é componente. Exposto à parte pro teste de render softlock-acao.test.jsx,
  // que verifica que o painel nunca fica sem saída com uma rolagem pendente.
  AcaoPanel,
  // A ordem da mesa (08/11/2026): no window para o teste dos mortos.
  IniciativaLista,
  // As células do card (10/11/2026): no window para o teste do bônus em verde.
  NumerosDoCombatente,
  // O invólucro de modal do painel (17/09/2026) — ver acao-modal.test.jsx.
  AcaoModal,
  /* Mesma razão, para a tela de montagem (17/09/2026): o pedido "criaturas
     desmarcadas por padrão" e "padronize o botão de seleção" só se verifica
     renderizando — o primeiro é o valor inicial de um Map de state, o segundo
     é qual elemento desenha a caixa. Ver seletor-combatentes.test.jsx. */
  NovaBatalhaView, ParticipantSection,
  // Chips de efeitos temporários, nas telas do Mestre e do jogador (13/09/2026).
  StatusTempChips,
  // Idem: componente, não função pura. A prévia é o único lugar que mostra
  // o clamp de valorPoolEditado ANTES do Aplicar, e edicao-pool.test.js
  // renderiza pra travar isso.
  PreviaPool,
  // montarSnapshots NÃO entra em MotorBatalha: é async e lê o banco, enquanto
  // MotorBatalha é contrato de funções puras. Exposta à parte pro teste de
  // integração snapshot-criatura.test.js, que troca o stub de supabaseClient.
  montarSnapshots,
  // A Arena (01/12/2026): a cópia da ficha em forma — ver pjEmForma.
  pjEmForma,
  // tecnicasCompativeisComArma exposta solta (fora de MotorBatalha) pro
  // teste de regressão do "Livre" em tecnica-efeitos.test.js — ela também
  // vive dentro de MotorBatalha, mas o teste chama via window direto.
  tecnicasCompativeisComArma,
  SaqueModal,   // janela de saque (25/09/2026) — exposta para o teste de tela
  ConvocacaoModal,   // escolha da Convocação Animal (09/11/2026) — idem
  MotorBatalha: {
    // Reforços que chegam no meio da batalha (29/09/2026) — reforcos.test.js.
    STATUS_CHEGANDO, ehReforco, prepararReforcos, participanteInvocado, partemOsInvocados, fichaSintetica, snapshotSintetico, criaturaDoAtor, idsDeCriaturaQueFaltam, pedidoDeInvocacao, formarBandosDeReforco,
    entrarReforcos, celulaLivreProxima,
    EF_MORTE, pontosAcaoPJ, pontosAcaoTecnicaPJ, paDaRodada,
    aplicarDanoCascata, ordenarIniciativa,
    // mesmoParticipante é usado também pelo tabuleiro (12-batalha/tabuleiro.jsx)
    // pra ignorar o próprio token ao testar colisão de célula.
    mesmoParticipante,
    colunaAtaque, danoNoTier, interpolarCritico, CRITICOS_TABELA,
    // Leitura de velocidade do catálogo (01/09/2026): o texto do nível é a
    // fonte, como já acontece com o dano. duracao e descricao completam o
    // quadro (por quantas rodadas, e se o alvo tem direito a resistir).
    modVelocidadeNoNivel, duracaoEmRodadas, duracaoNoNivel, exigeResistencia, passouNoTesteDeHabilidade,
    ehMontaria, montariasDisponiveis, montar, desmontar, montariaSegue, vbParaMovimento,
    // Animais do personagem e combatente único (14/09/2026).
    animaisParaBatalha, participanteDeAnimal, amarrarMontariasIniciais, derrubarCavaleiros,
    inventarioSemAnimaisMortos, ehMontariaEmUso, desmontarTodos,
    bonusIniciativaDe, BONUS_INICIATIVA_MAX,
    // 13/09/2026: bandos (líder + 4 minions) e iniciativa por tipo de criatura.
    BANDO_TAMANHO, BANDO_ESCADA, tamanhoDoBando, MINION_DIVISOR, papelNoBando, formarBandos, poolDeMinion,
    iniciativaPorTipo, definirIniciativa, fugaDeBandos, textoFugaDeBando, fugaNaGravacao,
    semearMagiasAtivas,
    enxergaNaEscuridao, penalidadeDeVisibilidade, nivelVisibilidade,
    proximaVisibilidade, textoVisibilidade, VISIBILIDADE_ICONE, VISIBILIDADE_ORDEM,
    magiaNoNivel, niveisDisponiveis,
    VISIBILIDADE_PENALIDADE, VISIBILIDADE_NIVEL,
    somaModHabilidade, somaDificuldadeDoStatus, consumirDificuldadeDoTeste, aplicarDanoEquipamento,
    magiasDeApoioDoAtor, magiasOfensivasDoAtor, magiasConhecidasDoAtor,
    // Técnicas do combatente — PJ e, desde 13/09/2026, criatura.
    tecnicasDoAtor, habilidadesDeCriatura, motivoArmaTecnica,
    /* O trio cri-based (17/09/2026): as mesmas contas, a partir da LINHA de
       `criaturas` em vez de um participante de batalha. O bestiário usa este
       trio para as seções Habilidades, Técnicas e Magias da ficha — uma
       implementação só, para o número da consulta e o do combate não
       divergirem. Ver criatura-ficha-secoes.test.jsx. */
    habilidadesDaCriaturaCrua, tecnicasDaCriaturaCrua, magiasDaCriaturaCrua,
    aplicarEfeitoApoio, quebrarConcentracao,
    // 13/09/2026: texto do golpe diz "errou"; eco da rolagem do jogador.
    textoResultadoGolpe, textoGolpeNaMesa, nomeCurtoNaMesa, ecoAoGravar, ecoDepoisDoSnapshot, assinaturaDaRolagem,
    // Fase 1 das técnicas (09/09/2026): grava o efeito da técnica no
    // status_temp. Reaplicar substitui a leva anterior em vez de somar.
    // gruposDeArma é o parser das colunas grupo_armas/grupo_armaduras.
    aplicarEfeitoTecnica, gruposDeArma,
    /* Fase 1 das MAGIAS (11/09/2026). O registro (01-core/magias-efeito.jsx)
       diz a forma; efeitosNoNivel lê o número do texto do nível; a duração vem
       do banco. Reaplicar substitui a leva anterior, como nas técnicas.

       evocacaoEmRodadas é irmã de duracaoEmRodadas de propósito: duração é
       quanto o efeito dura, evocação é quanto ele demora a existir.
       quebrarEvocacao fica ENCADEADA em quebrarConcentracao, então todo
       gatilho que já derrubava concentração derruba canalização. */
    aplicarEfeitoMagia, aplicarCuraPool, aplicarDrenoEh, danoAposReducao,
    // 10/11/2026: a cura acorda, a cura por rodada, a Purificação e o apoio em até N alvos.
    acordarPelaCura, efeitoNegativo, purificarParticipante, processarCuraPorRodada, extrasDoApoio,
    efeitoDaMagiaNoGolpe,
    nivelComOferenda, consumirOferenda,
    alvoPermitidoParaMagia, efeitoInverteNoAlvo, tetoDeAlvosMagia, motivoAlvoMagiaOfensiva,
    alvosDeArea, alvosDeAura, alvosNoRaio, comAuraAtiva, aplicarAurasAtivas,
    resumoEfeitoMagia, textoEfeitoMagia, aplicarCurasDaMagia, aplicarCondicoesDaMagia,
    curaNaturalDaMagia, textoCuraNatural,
    escalarStatusTemp,
    passoDeApoio, textoPassoDeApoio, faseDeEvocacao, evocacaoPrendeAcao,
    evocacaoEmRodadas, iniciarEvocacao, decrementarEvocacao, evocacaoPronta,
    quebrarEvocacao,
    // 13/09/2026: a canalização resolve, a quebra vira linha na mesa, a rolagem
    // zerada vence a mescla, e os status caído/sangrando do Mestre.
    soltarEvocacao, concluirEvocacaoSemAlvo, quebrarAntesDoApoio,
    evocacoesQuebradas, textoEvocacaoQuebrada, baseQueZeraMinhaRolagem,
    statusAplicadoPeloMestre,
    // Complemento da Central de Mensagens (10/09/2026): extraída dos dois
    // aplicarTeste pra eliminar a dessincronização entre as cópias e pra
    // ficar testável — ver tecnica-efeitos.test.js.
    textoEfeitoTecnica, textoCurtoTecnica, fotoDoCombatente, dentroDoCirculo, danoEfExtraNoNivel, fragmentosPorAlvo,
    // Task 8: uso Único é uma vez por batalha; o registro fica em
    // tecnicas_usadas, separado do efeito (Voz de Comando atinge o alvo,
    // mas o uso é do ator).
    podeUsarTecnica, marcarTecnicaUsada,
    // REGRA NOVA (revisão final, 09/09/2026): ativação de técnica modo
    // 'total' é LIVRE — 0 PA, teto de 1 por rodada. debitarCustoTecnica
    // decide PA-vs-flag na aplicação; podeAtivarTecnicaLivre é o predicado
    // que a UI consulta pra bloquear a segunda ativação (mesmo padrão de
    // tecEquip/tecUso). A flag zera em processarViradaDeRodada.
    debitarCustoTecnica, podeAtivarTecnicaLivre,
    // Task 7: grupo_armas/grupo_armaduras viram regra de ativação (não só
    // filtro de dropdown). tecnicaPermitida decide; tecnicasCompativeisComArma
    // é o filtro do select de ataque (Object.assign(window,...) abaixo
    // também expõe esta última — ver tecnicasCompativeisComArma —
    // regressão do "Livre" em tecnica-efeitos.test.js).
    tecnicaPermitida, tecnicasCompativeisComArma,
    // Escopo do card (10/11/2026): o próprio = uso pessoal; o do aliado = apoio.
    apoioNoEscopo, tecnicaNoEscopo,
    // higiene 9 (revisão final): as três leituras de "grupo da arma"
    // (acima e o call site de somaModAtaque em AcaoPanel) unificadas aqui.
    grupoDaArma,
    // Task 5 das técnicas: mod_rf/mod_rm na resistência e mod_dano_max no
    // dano recebido (Resistência à Dor/Extrema, Fúria, Posicionamento).
    rfEfetivo, rmEfetivo, danoComModMax,
    // Task 3 (Fase 2 das técnicas): ordem completa do dano — dano_pct do
    // atacante, mod_dano_max e dano_recebido_pct do alvo, nessa ordem
    // (spec §4.3). danoComModMax acima continua isolada e testada.
    somaDanoPct, somaDanoRecebidoPct, danoFinal,
    // quebrarConcentracaoPorDano é a regra compartilhada dos TRÊS caminhos de
    // dano (manual do Mestre, ataque do Mestre, ataque do Jogador) — ver
    // concentracao-dano.test.js.
    quebrarConcentracaoPorDano,
    // Veneno é dano na EF, logo também derruba concentração — resolvido antes
    // da renovação de recursos porque muda o vb de quem recebia a magia.
    quebrarConcentracaoPorVeneno,
    // Volta do combate pra ficha (o outro extremo de montarSnapshots) —
    // ver ciclo-ficha-batalha.test.js.
    estadoAoEncerrar, transformacaoAoEncerrar,
    // 22/10/2026: transformação (Licantropia) no meio da luta.
    formaDesejadaSnapshot, ajustarFormaSnapshot,
    // saidaDeCombate é a regra compartilhada de desmaiar/morrer/desistir
    // entre mudarStatus (Mestre) e handleDesistir (Jogador) — ver
    // saida-de-combate.test.js.
    saidaDeCombate,
    siglaArmadura,
    // ataquesDoAtor depende dos globais de 01-core (calcularFicha,
    // gerarAtaques, bonusGrupoArma): quem for usá-la precisa importar
    // esses arquivos de fase antes.
    ataquesDoAtor,
    // Fase 1.1 — Falha Crítica + 1ª leva de efeitos mecânicos de status_temp
    FALHA_CRITICA_TABELA, FC_EFEITOS, aplicarFalhaCritica,
    FC_AUTODANO_FATOR, danoAutoinfligido, interpolarFalhaCritica,
    somaEfeitosStatus, statusTemEfeito, somaModAtaque, modsDoGolpe, temDesmaioEf, desmaioPorDanoNaEf, DESMAIO_EF_RODADAS, consumirEvitaGolpe, consumirModDano, consumirEfeitosDoGolpe, dispararAoAcertarEf, vbEfetivo, aplicarVentoNosPjs, definirVentoDaBatalha,
    podeSaquear, saqueadoresDe, anotarSaque, textoSaque, destinoDeAproximar, invocacaoPedeAprovacao, estaPreso, soltarSeEscapou, encerrarPorRotineiro, temResistenciaADor, podeResistirADor, usarResistenciaADor, desmaiarSemDor, marcarDificuldadeDoPreso, dificuldadeDeEscapar,
    decrementarStatusTemp, ordenarIniciativaEfetiva,
    // Task 6a (Fase 2): bloqueios de turno puros — sem_atacar tira só a aba
    // Arma, sem_tecnicas tira só a aba Técnica. Nenhum dos dois é sem_acoes.
    podeAtacarAgora, podeUsarTecnicaAgora,
    // Ruling T6-C (Fase 2): "sobrou ação" != "sobrou PA" — pa_ataque_extra
    // segura o fim de turno mesmo com pa_rest 0.
    temAcaoRestante,
    // Modo automático (08/11/2026).
    decidirJogadaAutomatica, ladoNaBatalha, ultimoAtacanteDe, ultimaAcaoDeAtaque,
    destinoDeRecuo, querRecuarDepoisDoAtaque,
    desgastarArmadura,
    criticoPermitido,
    efeitoAncoraNoAtacante,
    tetoDeAlvos,
    alvosExtrasEfetivos,
    debitarCustoAtaque, paParaAtaque,
    resistenciasPendentes, criarResistenciaPendente, comResistenciaPendente, desfechoDaResistencia, aplicarEfeitoNaoResistido,
    resolverResistenciaPendente, entradaLogResistencia, quemRolaResistencia, aceitarResistenciaPendente, pendenciaDoApoio, entradaLogAceitou, proximaResistencia, resistenciaDoMestre,
    somaAutomaticaDaResistencia, textoResistenciaNaMesa, RolagemResistencia, RESIST_DADOS, RESIST_FACES, PERFIS_AUTO, perfilAutoDe, rotuloPerfilAuto, ehMagiaDeCura, apoioMiraEm, ultimoQueAtacouUmAliado, itemJaUsado, acaoExtraPorFalhaCritica, entradaLogAcaoExtraFc, TETO_ACOES_RODADA, rolarIniciativaDosReforcos, pedidosDeIniciativaDosReforcos, ehMagiaInstantanea, temInstantaneaLivre, nivelQueOKarmaPaga, instantaneaJaUsada, debitarAcaoDaMagia, acoesDaRodadaNova, criarTravaDeAcao, rodarEfeitosDaAcao, cortinaIndisponivel, condicoesAoEncerrar,
    itemAindaNaMochila,
    // O tempo da batalha (14/11/2026): 30 s × combatentes por rodada.
    SEGUNDOS_POR_ACAO, combatentesQueAgem, segundosDaRodada, duracaoDaBatalhaSegundos,
    minutosDaBatalha, prazosDaFichaEmRodadas,
    aplicarGolpeEmAlvo, comSofrendo,
    fxDoGolpeNoAlvo,
    defesaComEscolta,
    // 14/09/2026: Provocar — o provocado só ataca quem provocou.
    provocadorDe, alvosSobProvocacao, podeAtacarSobProvocacao, TIPOS_EFEITO_COM_FONTE,
    // 14/09/2026: nível da magia em barra — a cor da linha por nível.
    corDoNivelMagia, COR_NIVEL_MAGIA,
    // Task 6 das técnicas: mod_eh_temp sobe eh/eh_max ao aplicar (Fase 1 acima)
    // e devolve o empréstimo quando o status sai na virada de rodada.
    expirarEhTemp,
    // I3 (revisão final): núcleo puro de removerStatusTemp — devolve a EH
    // emprestada ao cancelar um mod_eh_temp pelo chip, não só na expiração
    // natural.
    removerStatusTempParticipante,
    // Fase 1.2 — dano por rodada (Envenenado) + virada de rodada consolidada
    aplicarDanoDiretoEF, processarDanoPorRodada, processarViradaDeRodada, montarNovaRodada,
    // entradaLogViradaRodada é o texto único da virada: o Mestre usa em
    // novaRodada, o Jogador em registrarViradaNoLog (que os quatro handle*
    // passaram a chamar — antes eles descartavam os eventos).
    entradaLogViradaRodada,
    // proximoAtivo entra pro teste da virada automática de rodada: é ele que
    // devolve null quando o turno acabou no último da ordem.
    proximoAtivo,
    // podeSerAtacado é o par de proximoAtivo do outro lado: quem apanha, não
    // quem age. Só o morto sai da lista de alvos (regra de 01/09/2026).
    podeSerAtacado,
    // Consumo de item em combate. aplicarEfeitoItemSnapshot tem que dar o
    // MESMO resultado que aplicarEfeitosItem (01-core) pro mesmo item — as
    // duas compartilham efeitosDoItem/aplicarDeltaCondicao justamente por
    // isso, e efeito-item-escala.test.js trava o acordo entre elas.
    aplicarEfeitoItemSnapshot, consumirDoInventario, consumirItemDoPJ, ehTreino, alterarInventarioDaBatalha, gravarSaqueNoPj, magiasDeItensDoAtor,
    venenoDoGolpe, aplicarVenenoSeChegouEf, gastarMunicaoEVeneno, textoVenenoDoGolpe,
    ehEvocacaoDeFimDaRodada, guardarMagiaPendente, pendenteParaResolver,
    // Edição manual das pools pelo card (clique na barra) — mesma regra de
    // status que o consumo de item usa. Ver edicao-pool.test.js.
    statusPorPools, valorPoolEditado,
    // Números do card (13/09/2026, substituiu iconePA): ti-number-N-small só
    // existe de 0 a 100, e nome fora dela não renderiza NADA — por isso o
    // null, que faz o chip cair no número escrito. Ver card-numeros.test.jsx.
    iconeNumero, NUMERO_ICONE_MAX,
    // 13/09/2026: tooltip da defesa pelo nome da armadura e pools como botões.
    nomeDefesa, fracaoDaPool, POOLS_DO_CARD,
  },
});