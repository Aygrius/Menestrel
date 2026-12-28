/* ============================================================
   CONVITES — Convites de história (Mestre + Jogador)
   ============================================================
   Tema único: convites de uma história / mesa de RPG.

   - ConvitesHistoriaView   — PÁGINA do Mestre pra gerenciar convites
                              de UMA história (mesmo molde de
                              GerenciarLojaView/GerenciarLoreView/
                              BatalhasHistoriaView: header .ms-header
                              com seta de voltar + eyebrow + título,
                              corpo solto sem moldura própria, não mais
                              ModalShell). Aberta a partir do card de
                              história. Gera/revoga códigos. Botão
                              "Novo convite" mora no header (ação
                              principal à direita, como "Salvar" na loja).
   - ConvitesJogador        — aba inteira do console do Jogador.
                              Aceita convites por código + lista mesas.
   - AceitarConviteModal    — aceite rápido pós-criação de um PJ.
                              CONTINUA como ModalShell (modal pequeno,
                              não faz parte desta conversão).

   MIGRADO pro tema "Pedra & Bronze" (paleta oficial atual):
   - Visual nos tokens Pedra & Bronze. O CSS das classes .cv-* foi
     MIGRADO para src/index.css (seção "CONVITES (05)", sob
     #root .menestrel-ui) — não há mais <style>{CONV_CSS}</style> inline.
   - Retint jun/2026: a 1ª migração saiu no tema antigo "Grimório do dragão"
     (púrpura/ouro-vivo); agora alinhado ao bronze/pedra de index.css/shell.
   - Cores semânticas de status preservadas: verde = ativo/sucesso, vermelho
     = revogado/erro; azul de "usado" passou pro gelo da paleta.
   - Tabela de convites do Mestre usa UI.Table + UI.Badge (kit shadcn via ui-bridge).
   - AceitarConviteModal usa o ModalShell (moldura compartilhada já migrada).
   - Lógica 100% preservada: RPCs (listar/gerar/revogar/aceitar/listar_minhas_mesas),
     estados, handlers, labels de erro, escape/overflow, JSON.parse de fallback.

   I18N — REFATORADO (i18n-sync, fase "Convites"):
   - Texto deixou de ser ternário inline (`lang === 'en' ? 'X' : 'Y'`) e
     passou a vir de `t.convites.*`, populado por COPY[lang] em copy.jsx
     (seção `convites`). Os 3 componentes agora recebem `t` ALÉM de
     `lang` — `lang` foi mantido só onde é estritamente necessário
     (toLocaleDateString('pt-BR', ...) na formatação de data, que não é
     texto de UI e não tem equivalente em t).
   - motivoLabel() estava DUPLICADO (idêntico) em ConvitesJogador e em
     AceitarConviteModal — centralizado em t.convites.motivo, resolvendo
     a duplicação.
   - Strings com variável (ex.: "Falhou: {motivo}") usam o helper
     interpolate() de 01-core/helpers.jsx — ver chamadas marcadas com
     TODO-INTERPOLATE abaixo; ajustar import/nome se necessário
     ao integrar com o helpers.jsx real do projeto.
   - Os <strong> de destaque nas mensagens de sucesso ("Seu personagem
     X agora faz parte de Y") foram removidos por decisão do time —
     texto plano agora, sem negrito embutido.

   Depende de: React (global), supabaseClient, FANTASY_MONTHS, UI (ui-bridge),
   ModalShell (10-shell), interpolate (01-core/helpers). useState/useEffect globais.
   ============================================================ */

// CSS migrado para src/index.css (seção "CONVITES (05)"). As classes .cv-*
// são estilizadas lá, sob #root .menestrel-ui, junto dos overrides de retint
// que antes ficavam soltos. Aqui não há mais <style> inline.

const cvStatusBadge = (s) => {
  const map = {
    ativo:    { background: 'rgba(123,224,160,0.16)', color: '#7BE0A0', border: '1px solid rgba(123,224,160,0.40)', fontWeight: 600 },
    usado:    { background: 'rgba(110,138,166,0.18)',  color: '#9DB6CE', border: '1px solid rgba(110,138,166,0.40)',  fontWeight: 600 },
    revogado: { background: 'rgba(200,33,44,0.16)',   color: '#F0A6A0', border: '1px solid rgba(200,33,44,0.40)',   fontWeight: 600 },
    expirado: { background: 'rgba(var(--tinta-rgb),0.08)', color: 'var(--tinta-2)', border: '1px solid rgba(var(--tinta-rgb),0.16)', fontWeight: 600 },
  };
  return map[s] || map.expirado;
};

/* ============================== [25] ConvitesHistoriaModal — Mestre gerencia convites de uma história ============================== */
function ConvitesHistoriaView({ historia, t, lang, onClose, onChanged }) {
  const { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, Badge } = (typeof UI !== 'undefined' ? UI : {});
  const tc = t.convites;

  const [convites, setConvites] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [copiouId, setCopiouId] = useState(null);
  const [tip, abrirTip, fecharTip, manterTip] = (window.usePortalTooltip || useTooltip)(60);
  // Cartões (23/10/2026): busca, lixeira armada e as fotos dos personagens.
  const [busca, setBusca] = useState('');
  const [lixeira, setLixeira] = useState(null);
  const [fotos, setFotos] = useState({});
  /* EDITAR E EXCLUIR A FICHA PELO CARD (08/11/2026, usuário: "Para editar ou
     excluir uma ficha, será necessário clicar no card em 'jogadores'"). Saiu
     do menu lateral. O card de quem já entrou com um personagem abre o leque
     (o mesmo do inventário) com as duas ações; elas abrem os mesmos modais da
     lista de personagens — o assistente em modo Mestre e a confirmação. */
  /* SEM LEQUE (28/12/2026, usuário: 'Na página "jogadores" não tem leque ao
     clicar sob um convite.'). Editar e excluir a ficha viraram dois ícones na
     ponta da linha, como a lixeira do convite sem ninguém; a linha de quem já
     entrou não abre nada. Supera o leque de 08/11 e o "já está no leque" de 28/11. */
  const [editando, setEditando] = useState(null);  // a linha inteira do personagem
  const [excluindo, setExcluindo] = useState(null);
  const carregarPj = async (id) => {
    const { data, error: err } = await supabaseClient.from('personagens').select('*').eq('id', id).maybeSingle();
    if (err || !data) { setError((err && err.message) || (lang === 'en' ? 'Character not found.' : 'Personagem não encontrado.')); return null; }
    return data;
  };
  const acaoNoPj = async (chave, id) => {
    const pj = await carregarPj(id);
    if (!pj) return;
    if (chave === 'editar') setEditando(pj);
    else if (chave === 'excluir') setExcluindo(pj);
  };
  const excluirPj = async () => {
    const pj = excluindo;
    setExcluindo(null);
    if (!pj) return;
    /* `.select('id')` (08/11/2026): o RLS que não deixa apagar não dá erro —
       devolve zero linhas. Sem conferir, a tela recarregava como se tivesse
       excluído e o personagem continuava lá. */
    const { data: apagados, error: err } = await supabaseClient.from('personagens').delete().eq('id', pj.id).select('id');
    if (err) { setError((lang === 'en' ? 'Failed to delete: ' : 'Falha ao excluir: ') + err.message); return; }
    if (!apagados || apagados.length === 0) {
      setError(lang === 'en' ? 'The database did not allow deleting this character.' : 'O banco não permitiu excluir este personagem.');
      return;
    }
    await carregar();
    onChanged?.();
  };

  const carregar = async () => {
    setError(null);
    const { data, error: err } = await supabaseClient.rpc('listar_convites_da_historia', {
      p_historia_id: historia.id,
    });
    if (err) {
      console.error('[convites] carga falhou:', err);
      setError(err.message);
      setConvites([]);
      return;
    }
    const arr = Array.isArray(data) ? data : (data ? JSON.parse(data) : []);
    setConvites(arr);
    // A foto de cada personagem que entrou por convite — o retrato do cartão.
    const ids = arr.map((c) => c.personagem_id).filter((v) => v != null);
    if (ids.length) {
      const { data: pjs } = await supabaseClient.from('personagens').select('id, foto_url').in('id', ids);
      const mapa = {};
      (pjs || []).forEach((pj) => { if (pj.foto_url) mapa[pj.id] = pj.foto_url; });
      setFotos(mapa);
    }
  };

  useEffect(() => { carregar(); /* eslint-disable-next-line */ }, [historia.id]);

  const gerarConvite = async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabaseClient.rpc('gerar_convite_historia', {
      p_historia_id: historia.id,
      p_dias_validade: 7,
    });
    setLoading(false);
    if (err) {
      console.error('[convites] gerar falhou:', err);
      setError(err.message);
      return;
    }
    if (!data?.ok) {
      /* TODO-INTERPOLATE: confirmar nome/import real do helper em 01-core/helpers.jsx */
      setError(interpolate(tc.mng.falhouComMotivo, { motivo: data?.motivo || tc.mng.falhouDesconhecido }));
      return;
    }
    await carregar();
  };

  const excluirConvite = async (conviteId) => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabaseClient.rpc('excluir_convite_historia', {
      p_convite_id: conviteId,
    });
    setLoading(false);
    if (err) {
      console.error('[convites] excluir falhou:', err);
      setError(err.message);
      return;
    }
    if (data && !data.ok) {
      /* `convite_usado` é regra, não falha (27/10/2026): a RPC recusa apagar
         convite já usado. A tela não oferece o botão nesse caso, mas a
         mensagem existe para quem chegar por outro caminho — e diz a regra,
         não um código. */
      if (data.motivo === 'convite_usado') {
        setError(en
          ? 'A used invite cannot be deleted — it goes away with the character.'
          : 'Convite usado não se exclui — ele some junto com o personagem.');
        return;
      }
      /* TODO-INTERPOLATE */
      setError(interpolate(tc.mng.falhouComMotivo, { motivo: data.motivo }));
      return;
    }
    await carregar();
  };

  const reativarConvite = async (conviteId) => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabaseClient.rpc('reativar_convite_historia', {
      p_convite_id: conviteId,
    });
    setLoading(false);
    if (err) {
      console.error('[convites] reativar falhou:', err);
      setError(err.message);
      return;
    }
    if (data && !data.ok) {
      /* TODO-INTERPOLATE */
      setError(interpolate(tc.mng.falhouComMotivo, { motivo: data.motivo }));
      return;
    }
    await carregar();
  };

  const copiarCodigo = async (conviteId, codigo) => {
    try {
      await navigator.clipboard.writeText(codigo);
      setCopiouId(conviteId);
      setTimeout(() => setCopiouId(null), 1500);
    } catch (e) {
      console.error('[convites] clipboard falhou:', e);
    }
  };

  const statusLabel = (s) => tc.status[s] || s;

  const fmtData = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    // Formatação de data (não é texto de UI traduzível) — mantém pt-BR
    // independente do idioma da interface, como já era antes.
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const fechar = () => { onChanged?.(); onClose(); };

  /* JOGADORES EM CARTÕES (23/10/2026, superado em 09/12/2026 — abaixo): "A página de jogadores terá cards
     também, igual em personagens e diário." Cada convite é um cartão de
     Personagens (.pjs-grid / .pj-card): o retrato é o do personagem que
     entrou por ele; sem uso, o envelope. O nome é o do jogador (ou o código,
     enquanto ninguém usou). Clicar num convite ativo copia o código. A busca
     e o + (gerar convite) na barra acima, como em Personagens. */
  const semAcentoC = (v) => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const termo = semAcentoC(busca.trim());
  const lista = (convites || []).filter((c) => !termo
    || semAcentoC([c.codigo, c.usado_por_nome, c.personagem_nome].join(' ')).includes(termo));
  const BuscaENovo = window.BestBuscaENovo;
  const en = lang === 'en';
  /* JOGADORES NA TABELA DO COMPÊNDIO (09/12/2026, usuário: "Na página
     'Configurações, Jogadores, Fórum, Assinatura, Ajuda, etc' aplica nosso
     padrão novo de tabela, texto, cores, e modo celular"). SUPERA os cartões
     de 23/10/2026: cada convite é uma linha do QuadroTabela — o retrato e o
     jogador (ou o código, enquanto ninguém usou), o personagem, o código, a
     situação e a data. O resto segue: a linha com personagem abre o leque da
     ficha, a do convite ativo copia o código; vencido ou revogado não abre
     (a linha apagada); reativar e a lixeira em dois cliques na ponta. */
  const Tabela = window.QuadroTabela;
  const nomeDoConvite = (c) => (c.usado_por ? (c.usado_por_nome || c.usado_por.slice(0, 8)) : c.codigo);
  const clicavelC = (c) => c.personagem_id == null && (c.status_real || c.status) === 'ativo';

  const botaoGerar = (
    <button type="button" className="btn-ghost btn-md pg-botao-escrito jog-gerar" disabled={loading} onClick={gerarConvite}>
      <i className="ti ti-mail-plus" aria-hidden="true" />{tc.mng.novoConvite}
    </button>
  );
  return (
    <div className="pjs convites-cartoes-pagina">
      {(
        <div className="cartoes-barra">
          {/* GERAR CONVITE ESCRITO (28/12/2026, usuário: 'O botão de "gerar
              convite" é um botão escrito.'): sai o + redondo, entra o botão
              com o nome da ação, ao lado da busca. */}
          {BuscaENovo ? (
            <BuscaENovo
              ac={ADMIN_COPY[lang] || ADMIN_COPY.pt}
              placeholder={en ? 'Search' : 'Buscar'}
              query={busca}
              setQuery={setBusca}
              podeCriar={false}
              depois={botaoGerar} />
          ) : botaoGerar}
        </div>
      )}

      {error && <div className="cv-err" style={{ marginBottom: 14 }}>{error}</div>}

      {convites === null ? (
        <div className="cv-mng-loading">{tc.mng.carregando}</div>
      ) : lista.length === 0 ? (
        termo ? (
          <div className="best-empty">{en ? `No invite matches "${busca.trim()}".` : `Nenhum convite com "${busca.trim()}".`}</div>
        ) : (
          /* O VAZIO COM AÇÃO (05/12/2026, fase 3 do padrão de páginas): a página
             já tem o "gerar" na própria barra; sem convite nenhum, o mesmo
             gesto fica também junto da frase. */
          <div className="best-empty best-empty--acao">
            <p>{tc.mng.vazio}</p>
            <button type="button" className="btn-primary btn-md" onClick={gerarConvite} disabled={loading}>
              <i className="ti ti-plus" aria-hidden="true" /> {tc.mng.novoConvite}
            </button>
          </div>
        )
      ) : (
        <div className="jog-tabela">{Tabela && (
          <Tabela linhas={lista} lang={lang} ordemDada semFolhas versao={[copiouId, lixeira, loading].join('|')}
            rotuloNome={en ? 'Player' : 'Jogador'}
            chaveDe={(c) => c.id} nomeDe={nomeDoConvite}
            apagadaDe={(c) => !clicavelC(c)}
            antesDe={(c) => {
              const foto = c.personagem_id != null ? fotos[c.personagem_id] : null;
              return (
                <span className="jog-retrato convite-cartao" data-pj={c.personagem_id != null ? c.personagem_id : undefined} aria-hidden="true">
                  {foto
                    ? <img src={foto} alt="" className="jog-retrato" />
                    : c.usado_por
                      ? String(nomeDoConvite(c)).charAt(0).toUpperCase()
                      : <i className="ti ti-mail" />}
                </span>
              );
            }}
            cantoDe={(c) => copiouId === c.id && <span className="convite-cartao-copiado">{tc.mng.copiado}</span>}
            onAbrir={(id) => {
              const c = lista.find((x) => x.id === id);
              if (!c) return;
              if (c.personagem_id != null) return;
              if ((c.status_real || c.status) === 'ativo') copiarCodigo(c.id, c.codigo);
            }}
            colunasDe={() => [
              { chave: 'personagem', rotulo: en ? 'Character' : 'Personagem', valor: (c) => c.personagem_nome || null },
              { chave: 'codigo', rotulo: en ? 'Code' : 'Código', valor: (c) => (c.usado_por ? c.codigo : null),
                mostra: (c, v) => <span className="jog-codigo">{v}</span> },
              { chave: 'situacao', rotulo: en ? 'Status' : 'Situação', soSeVaria: true, valor: (c) => statusLabel(c.status_real || c.status) },
              { chave: 'data', rotulo: en ? 'Date' : 'Data', valor: (c) => (c.usado_por ? c.usado_em : c.expira_em) || null,
                mostra: (c) => (c.usado_por
                  ? (en ? 'Joined on ' : 'Entrou em ') + fmtData(c.usado_em)
                  : ((c.status_real || c.status) === 'ativo' ? (en ? 'Expires on ' : 'Vale até ') : (en ? 'Expired on ' : 'Venceu em ')) + fmtData(c.expira_em)) },
              { chave: 'acoes', rotulo: <span className="mn-so-leitor">{en ? 'Actions' : 'Ações'}</span>,
                valor: () => 1,
                mostra: (c) => {
                  const st = c.status_real || c.status;
                  const armada = lixeira === c.id;
                  return (
                    <span className="jog-acoes" onClick={(ev) => ev.stopPropagation()}>
                      {/* O convite ativo copia o código pela linha; o botão diz isso à vista. */}
                      {st === 'ativo' && c.personagem_id == null && (
                        <button type="button" className="btn-icon btn-sm convite-cartao-botao" aria-label={tc.mng.copiar}
                          onClick={() => copiarCodigo(c.id, c.codigo)}
                          onMouseEnter={(ev) => abrirTip(ev, tc.mng.copiar)} onMouseLeave={fecharTip}>
                          <i className="ti ti-copy" aria-hidden="true" />
                        </button>
                      )}
                      {st === 'revogado' && (
                        <button type="button" className="btn-icon btn-sm convite-cartao-botao" onClick={() => reativarConvite(c.id)} disabled={loading}
                          aria-label={tc.mng.reativar}>
                          <i className="ti ti-refresh" aria-hidden="true" />
                        </button>
                      )}
                      {/* A FICHA DE QUEM JÁ ENTROU (28/12/2026): editar e excluir na
                          ponta da linha, no lugar do leque. O excluir abre a
                          confirmação de sempre. */}
                      {c.personagem_id != null && (
                        <>
                          <button type="button" className="btn-icon btn-sm convite-cartao-botao jog-ficha-editar" data-acao-ficha="editar"
                            aria-label={en ? 'Edit sheet' : 'Editar ficha'}
                            onClick={() => { fecharTip(); acaoNoPj('editar', c.personagem_id); }}
                            onMouseEnter={(ev) => abrirTip(ev, en ? 'Edit sheet' : 'Editar ficha')} onMouseLeave={fecharTip}>
                            <i className="ti ti-pencil" aria-hidden="true" />
                          </button>
                          <button type="button" className="btn-icon btn-sm convite-cartao-botao jog-ficha-excluir is-perigo" data-acao-ficha="excluir"
                            aria-label={en ? 'Delete sheet' : 'Excluir ficha'}
                            onClick={() => { fecharTip(); acaoNoPj('excluir', c.personagem_id); }}
                            onMouseEnter={(ev) => abrirTip(ev, en ? 'Delete sheet' : 'Excluir ficha')} onMouseLeave={fecharTip}>
                            <i className="ti ti-trash" aria-hidden="true" />
                          </button>
                        </>
                      )}
                      {/* Excluir em dois cliques, como no Diário e em Batalhas: o
                          convite ainda sem ninguém. */}
                      {c.personagem_id == null && (
                        <button type="button" className={'btn-icon btn-sm convite-cartao-botao jog-lixeira is-perigo' + (armada ? ' is-armada' : '')}
                          disabled={loading}
                          aria-label={armada ? (en ? 'Click again to delete' : 'Clique de novo para excluir') : tc.mng.remover}
                          onClick={() => { if (armada) { setLixeira(null); excluirConvite(c.id); } else setLixeira(c.id); }}
                          onMouseLeave={() => { if (armada) setLixeira(null); }}>
                          <i className={'ti ' + (armada ? 'ti-trash-x' : 'ti-trash')} aria-hidden="true" />
                        </button>
                      )}
                    </span>
                  );
                } },
            ]} />
        )}</div>
      )}
      {window.PortalTooltip
        ? <window.PortalTooltip tip={tip} onEnter={manterTip} onLeave={fecharTip} />
        : null}
      {editando && window.NovoPersonagemModal && (
        <window.NovoPersonagemModal
          lang={lang}
          personagemExistente={editando}
          isMaster
          onClose={() => setEditando(null)}
          onSaved={() => { setEditando(null); carregar(); onChanged?.(); }} />
      )}
      {excluindo && window.ConfirmarExclusaoModal && (
        <window.ConfirmarExclusaoModal
          personagem={excluindo}
          lang={lang}
          onCancel={() => setExcluindo(null)}
          onConfirm={excluirPj} />
      )}
    </div>
  );
}

/* ============================== [26a] ConviteModal — Modal para aceitar convite por código ==============================
   Substitui a tela de aceite inline que ficava misturada com a listagem de mesas em ConvitesJogador.
   Agora é um ModalShell puro: o botão "Convites" na sidebar abre este modal.
   Fluxo: input → escolher_pj → success (mesmo de antes, só que dentro de um modal).
   Props: t, lang, currentUserId, onClose, onAccepted (callback pós-aceite, p/ AventurasJogador recarregar).
*/
function ConviteModal({ t, lang, currentUserId, onClose, onAccepted }) {
  const tc = t.convites;

  const [codigo, setCodigo] = useState('');
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null); // { historia_titulo, pj_nome }
  const [meusPjs, setMeusPjs] = useState([]);
  const [pjSelecionado, setPjSelecionado] = useState(null);
  const [step, setStep] = useState('input'); // input | escolher_pj | success

  useEffect(() => {
    (async () => {
      const { data } = await supabaseClient
        .from('personagens')
        .select('id, nome, sobrenome, raca, profissao')
        .eq('user_id', currentUserId)
        .order('created_at', { ascending: true });
      setMeusPjs(data || []);
    })();
    /* eslint-disable-next-line */
  }, [currentUserId]);

  const motivoLabel = (m) => tc.motivo[m] || m;

  const validar = () => {
    const c = (codigo || '').trim().toUpperCase();
    if (!c) { setError(tc.jogador.digiteCodigoPrimeiro); return; }
    if (meusPjs.length === 0) { setError(tc.jogador.semPersonagem); return; }
    setError(null);
    setStep('escolher_pj');
    setPjSelecionado(null);
  };

  const aceitar = async () => {
    if (!pjSelecionado) return;
    setAccepting(true);
    setError(null);
    const c = codigo.trim().toUpperCase();
    const { data, error: err } = await supabaseClient.rpc('aceitar_convite', {
      p_codigo: c,
      p_personagem_id: pjSelecionado,
    });
    setAccepting(false);
    if (err) { console.error('[convites] aceitar falhou:', err); setError(err.message); return; }
    if (!data?.ok) {
      setError(motivoLabel(data?.motivo));
      if (['codigo_invalido', 'convite_expirado', 'convite_ja_usado', 'convite_revogado'].includes(data?.motivo)) {
        setStep('input');
      }
      return;
    }
    const pj = meusPjs.find((p) => p.id === pjSelecionado);
    setSuccess({
      historia_titulo: data.historia_titulo,
      pj_nome: pj ? `${pj.nome}${pj.sobrenome ? ' ' + pj.sobrenome : ''}` : '',
    });
    setStep('success');
    setCodigo('');
    setPjSelecionado(null);
    onAccepted?.(); // notifica AventurasJogador para recarregar
  };

  const novoConvite = () => { setStep('input'); setSuccess(null); setError(null); };

  // ── Sucesso
  if (step === 'success' && success) {
    return (
      <ModalShell
        title={tc.jogador.conviteAceito}
        lang={lang} size="sm"
        onClose={onClose}
        onConfirm={onClose}
        confirmLabel={lang === 'en' ? 'Done' : 'Concluir'}
      >
        <div className="cv-success">
          <div className="cv-success-icon">✦</div>
          <p>
            {/* TODO-INTERPOLATE — destaque em <strong> removido por decisão do time (texto plano) */}
            {interpolate(tc.jogador.sucesso, { pjNome: success.pj_nome, historiaTitulo: success.historia_titulo })}
          </p>
          <button type="button" className="btn-ghost btn-md" onClick={novoConvite} style={{ marginBottom: 8 }}>
            {tc.jogador.aceitarOutro}
          </button>
        </div>
      </ModalShell>
    );
  }

  // ── Escolher PJ
  if (step === 'escolher_pj') {
    return (
      <ModalShell
        title={lang === 'en' ? 'Choose your character' : 'Escolher personagem'}
        lang={lang} size="sm"
        onClose={onClose}
        onCancel={() => setStep('input')}
        cancelLabel={tc.jogador.voltar}
        onConfirm={aceitar}
        confirmLabel={accepting ? tc.jogador.aceitando : tc.jogador.aceitarConvite}
        confirmDisabled={!pjSelecionado || accepting}
      >
        <p className="cv-instr" style={{ marginBottom: 16 }}>
          {/* TODO-INTERPOLATE */}
          {interpolate(tc.jogador.escolherPj, { codigo })}
        </p>
        <div className="cv-pj-grid">
          {meusPjs.map((p) => {
            const selected = pjSelecionado === p.id;
            return (
              <button type="button"
                key={p.id}
                className={'cv-pj-card' + (selected ? ' selected' : '')}
                onClick={() => setPjSelecionado(p.id)}
              >
                <div className="cv-pj-nome">{p.nome}{p.sobrenome ? ' ' + p.sobrenome : ''}</div>
                <div className="cv-pj-meta">{p.raca} · {p.profissao}</div>
              </button>
            );
          })}
        </div>
        {error && <div className="cv-err" style={{ marginTop: 12 }}>{error}</div>}
      </ModalShell>
    );
  }

  // ── Input (step inicial)
  return (
    <ModalShell
      title={lang === 'en' ? 'Enter invite code' : 'Inserir código de convite'}
      lang={lang} size="sm"
      onClose={onClose}
      onCancel={onClose}
      cancelLabel={lang === 'en' ? 'Cancel' : 'Cancelar'}
      onConfirm={validar}
      confirmLabel={tc.jogador.continuar}
    >
      <p className="cv-sub" style={{ marginBottom: 16 }}>
        {tc.jogador.instrucao}
      </p>
      <div className="cv-input-row" style={{ marginBottom: 4 }}>
        <input
          type="text"
          className="cv-input"
          value={codigo}
          onChange={(e) => setCodigo(e.target.value.toUpperCase())}
          placeholder="MEN-XXXXXX"
          maxLength={20}
          autoComplete="off"
          autoFocus
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); validar(); } }}
        />
      </div>
      {error && <div className="cv-err" style={{ marginTop: 12 }}>{error}</div>}
    </ModalShell>
  );
}

/* ============================== [26b] AventurasJogador — Tela de aventuras vividas pelo jogador ==============================
   Exibe todas as mesas do jogador com os capítulos da história e o personagem vinculado.
   É a aba "Aventuras" no console — separada do fluxo de aceite de convite.
   Props: t, lang, currentUserId, reloadToken (número que muda quando um convite é aceito,
          forçando o recarregamento da lista).
*/
function AventurasJogador({ t, lang, currentUserId, reloadToken, mesaAtivaId = null, pjAtivoId = null }) {
  const [mesas, setMesas] = useState(null); // null = carregando; [] = vazio; [...] = lista

  const carregarMesas = async () => {
    setMesas(null);
    const { data, error: err } = await supabaseClient.rpc('listar_minhas_mesas');
    if (err) { console.error('[mesas] carga falhou:', err); setMesas([]); return; }
    setMesas(Array.isArray(data) ? data : (data ? JSON.parse(data) : []));
  };

  useEffect(() => {
    carregarMesas();
    /* eslint-disable-next-line */
  }, [currentUserId, reloadToken]);

  /* CARREGANDO E VAZIO NO PADRÃO (05/12/2026, fase 3 do padrão de páginas): o
     carregamento é o do sistema (o selo, 01-core/helpers.jsx) e o vazio é a
     frase no cartão de toda página — eram dois blocos de estilo próprio, fora
     do cartão, com um glifo dourado em cima. */
  const Carga = (typeof Carregando === 'function' ? Carregando : window.Carregando);
  if (mesas === null) return <Carga lang={lang} />;

  if (mesas.length === 0) {
    return (
      <div className="hist">
        <div className="pjs mesa-jogador-pagina">
          <div className="best-empty">
            {lang === 'en'
              ? 'No adventures yet. Accept an invite using the Invites button in the menu.'
              : 'Nenhuma aventura ainda. Aceite um convite pelo botão Convites no menu.'}
          </div>
        </div>
      </div>
    );
  }

  /* A MESA DO JOGADOR NO PADRÃO NOVO (23/10/2026): os cartões de capítulos da
     Cena do Mestre, só de leitura, com as anotações de cada personagem. */
  const Cena = window.CenaCronica;
  if (Cena) {
    const m = mesas.find((x) => x.id === mesaAtivaId) || mesas[0];
    const pjs = m.meus_pjs || [];
    const pj = pjs.find((p) => pjAtivoId != null && p.id === pjAtivoId) || pjs[0] || null;
    return (
      <div className="hist">
        {/* OS CARTÕES DO PADRÃO (04/11/2026, usuário: "Quando o jogador clica
            em mesa, porque os cards dos capítulos não está seguindo o padrão
            [...] que criamos para diário?"). De 26/10 até aqui a Mesa do
            Jogador mostrava um capítulo por página; agora é a mesma grade de
            cartões da Cena e do Diário. Ler continua a um clique: o cartão abre
            o capítulo inteiro, com as anotações. */}
        <Cena key={m.id} h={m} lang={lang} somenteLeitura anotar userId={currentUserId}
          pjId={pj ? pj.id : null} autor={pj ? [pj.nome, pj.sobrenome].filter(Boolean).join(' ') : ''} />
      </div>
    );
  }

  // ── Lista de mesas / aventuras (sem a Cena carregada)
  return (
    <div className="menestrel-ui cv-av-page">
      {mesas.map((m) => {
        const pjs = m.meus_pjs || [];
        return (
          <article key={m.id} className="cv-mesa cv-av-card">
            {/* ── Cabeçalho da aventura ── */}
            <div className="cv-mesa-top">
              <span className="cv-mesa-star" aria-hidden="true">✦</span>
              <span className="cv-mesa-titulo-top">{m.titulo}</span>
              {/* PJ vinculado — pill à direita */}
              {pjs.length > 0 && (
                <div style={{ marginLeft: 'auto', display: 'flex', flexWrap: 'wrap', gap: 6, flexShrink: 0 }}>
                  {pjs.map((pj) => (
                    <span key={pj.id} style={{
                      fontFamily: "var(--font-body)", fontSize: 'var(--fs-xs)', color: '#DCC9A6',
                      background: 'rgba(122,94,42,0.22)', border: '1px solid rgba(var(--bronze-rgb),0.35)',
                      borderRadius: 999, padding: '3px 10px', display: 'inline-flex', alignItems: 'center', gap: 5,
                    }}>
                      <i className="ti ti-user" aria-hidden="true" style={{ fontSize: 'var(--fs-2xs)' }} />
                      {pj.nome}{pj.sobrenome ? ' ' + pj.sobrenome : ''}
                      {pj.profissao && <span style={{ color: 'var(--tinta-2)' }}> · {pj.profissao}</span>}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* ── Corpo: introdução + capítulos ── */}
            <div className="cv-mesa-body">
              {m.introducao && (
                <>
                  <div className="cv-mesa-eyebrow">
                    <i className="ti ti-book" aria-hidden="true" style={{ marginRight: 5, fontSize: 'var(--fs-2xs)' }} />
                    {lang === 'en' ? 'Introduction' : 'Introdução'}
                  </div>
                  <p className="cv-mesa-intro">{m.introducao}</p>
                </>
              )}

              {Array.isArray(m.capitulos) && m.capitulos.length > 0 && (
                <>
                  {m.capitulos.map((cap, i) => {
                    // Formata a data fantasy do capítulo, se existir
                    const dc = cap.data_capitulo;
                    const dataFmt = dc && dc.dia && dc.mes && FANTASY_MONTHS
                      ? (() => {
                          const nomeMes = (FANTASY_MONTHS[dc.mes - 1]?.nome) || '';
                          const diaSemana = typeof calcDiaSemanaFantasy === 'function'
                            ? calcDiaSemanaFantasy(dc.ano, dc.mes, dc.dia)
                            : null;
                          return `${dc.dia} de ${nomeMes}${dc.ano ? `, Ano ${dc.ano}` : ''}${diaSemana ? ` · ${diaSemana}` : ''}`;
                        })()
                      : null;
                    return (
                      <div key={cap.id || i} className="cv-mesa-capitulo">
                        {cap.titulo && (
                          <h4 className="cv-mesa-capitulo-titulo">
                            <span style={{ opacity: 0.5, marginRight: 8, fontSize: 'var(--fs-2xs)', fontFamily: "var(--font-body)", fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>
                              {lang === 'en' ? `Ch. ${i + 1}` : `Cap. ${i + 1}`}
                            </span>
                            {cap.titulo}
                          </h4>
                        )}
                        {dataFmt && (
                          <div className="cv-mesa-data" style={{ marginBottom: 6 }}>
                            <i className="ti ti-calendar-event" aria-hidden="true" style={{ fontSize: 'var(--fs-2xs)', marginRight: 5, opacity: 0.7 }} />
                            {dataFmt}
                          </div>
                        )}
                        {cap.texto && <p className="cv-mesa-capitulo-texto">{cap.texto}</p>}
                      </div>
                    );
                  })}
                </>
              )}

              {/* Sem capítulos ainda */}
              {(!m.introducao && (!Array.isArray(m.capitulos) || m.capitulos.length === 0)) && (
                <p style={{ fontFamily: "var(--font-body)", fontSize: 'var(--fs-sm)', color: '#A49372', fontStyle: 'italic', margin: 0 }}>
                  {lang === 'en' ? 'The story has not been written yet.' : 'A história ainda não foi narrada.'}
                </p>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

/* ============================== [26c] ConvitesJogador — mantido por compatibilidade (legado) ==============================
   Este componente não é mais usado diretamente no menu lateral. O fluxo foi separado em:
     - ConviteModal   → abre via botão "Convites" na sidebar (modal)
     - AventurasJogador → nova aba "Aventuras" na sidebar (tela completa)
   Mantido apenas para não quebrar imports/exports que outros arquivos possam ter.
*/
function ConvitesJogador({ t, lang, currentUserId }) {
  // Mantido sem mudanças pra compat retroativa.
  // Novo fluxo: usar ConviteModal + AventurasJogador diretamente.
  const [modalAberto, setModalAberto] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);
  return (
    <div className="menestrel-ui" style={{ display: 'flex', flexDirection: 'column', gap: 20, paddingTop: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end', paddingBottom: 8 }}>
        <button type="button" className="btn-primary btn-md" onClick={() => setModalAberto(true)}>
          <i className="ti ti-mail-plus" aria-hidden="true" style={{ marginRight: 8 }} />
          {lang === 'en' ? 'Accept invite' : 'Aceitar convite'}
        </button>
      </div>
      <AventurasJogador t={t} lang={lang} currentUserId={currentUserId} reloadToken={reloadToken} />
      {modalAberto && (
        <ConviteModal
          t={t} lang={lang} currentUserId={currentUserId}
          onClose={() => setModalAberto(false)}
          onAccepted={() => { setReloadToken((n) => n + 1); }}
        />
      )}
    </div>
  );
}

/* ============================== [27] AceitarConviteModal — aceite rápido (modal) logo após criar um PJ ============================== */
// O PJ já vem definido (o recém-criado), então só pedimos o código. Reusa aceitar_convite.
// Usa o ModalShell (moldura compartilhada migrada) pra herdar a pele dos modais.
function AceitarConviteModal({ pj, t, lang, onClose, onAccepted }) {
  const tc = t.convites;

  const [codigo, setCodigo] = useState('');
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(null); // { historia_titulo }

  // Escape e travamento de scroll já são responsabilidade do ModalShell — não duplicar aqui.

  const motivoLabel = (m) => tc.motivo[m] || m;

  const nomePj = `${pj.nome}${pj.sobrenome ? ' ' + pj.sobrenome : ''}`;

  const aceitar = async () => {
    const c = (codigo || '').trim().toUpperCase();
    if (!c) {
      setError(tc.jogador.digiteCodigoPrimeiro);
      return;
    }
    setAccepting(true);
    setError(null);
    const { data, error: err } = await supabaseClient.rpc('aceitar_convite', {
      p_codigo: c,
      p_personagem_id: pj.id,
    });
    setAccepting(false);
    if (err) {
      console.error('[convites] aceitar falhou:', err);
      setError(err.message);
      return;
    }
    if (!data?.ok) {
      setError(motivoLabel(data?.motivo));
      return;
    }
    setDone({ historia_titulo: data.historia_titulo });
    onAccepted?.();
  };

  // Sucesso
  if (done) {
    return (
      <ModalShell
        title={tc.jogador.conviteAceito}
        lang={lang} size="sm"
        onClose={onClose}
        onConfirm={onClose}
        confirmLabel={tc.aceitarModal.concluir}>
        <div className="cv-success">
          <div className="cv-success-icon">✦</div>
          <p>
            {/* TODO-INTERPOLATE — destaque em <strong> removido por decisão do time (texto plano) */}
            {interpolate(tc.jogador.sucesso, { pjNome: nomePj, historiaTitulo: done.historia_titulo })}
          </p>
        </div>
      </ModalShell>
    );
  }

  // Formulário
  return (
    <ModalShell
      title={tc.aceitarModal.entrarMesa}
      lang={lang} size="sm"
      onClose={onClose}
      onCancel={onClose}
      cancelLabel={tc.aceitarModal.depois}
      onConfirm={aceitar}
      confirmLabel={accepting ? tc.jogador.aceitando : tc.jogador.aceitarConvite}
      confirmDisabled={accepting}>
      <p className="cv-sub" style={{ marginBottom: 14 }}>
        {/* TODO-INTERPOLATE — destaque em <strong style={{color: gold}}> removido por decisão do time (texto plano) */}
        {interpolate(tc.aceitarModal.convitePrompt, { nomePj })}
      </p>
      <input
        type="text"
        className="cv-input"
        style={{ width: '100%', textAlign: 'left', letterSpacing: '.08em' }}
        value={codigo}
        onChange={(e) => setCodigo(e.target.value.toUpperCase())}
        placeholder="MEN-XXXXXX"
        maxLength={20}
        autoComplete="off"
        autoFocus
      />
      {error && <div className="cv-err" style={{ marginTop: 12 }}>{error}</div>}
    </ModalShell>
  );
}

Object.assign(window, {
  ConvitesHistoriaView, ConvitesJogador, ConviteModal, AventurasJogador, AceitarConviteModal,
});
