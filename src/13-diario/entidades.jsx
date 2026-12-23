/* ============================================================
   ENTIDADES — a página da Ambientação (08/11/2026)
   ============================================================
   Deuses, titãs e príncipes, lidos de ENTIDADES (01-core/entidades.jsx).
   A página é a mesma de Reinos/Cidades/Locais — o trilho com a busca e os
   cartões de Personagens (.pjs-grid / .pj-card) — e a ficha abre na janela
   de abas do catálogo (BestDetalheModal): uma aba por tópico pedido pelo
   usuário — Prefácio, Descrição, Relações, Locais, Feriados e Itens. O Nome
   é o título da janela.

   Catálogo do mundo, igual para o Mestre e o Jogador e sem mesa nem
   personagem. Desde 15/11/2026 o admin edita e cria pela tela (o + e o
   lápis), numa versão só — ver 13-diario/catalogo-mundo.jsx.
   ============================================================ */

const _ent = (nome) => (typeof window !== 'undefined' ? window[nome] : undefined);

/* A data do feriado por extenso. O mês 13 é o dia avulso do fim do ano —
   "1 do Dia de Cruine" seria estranho de ler. */
function dataDoFeriado(f, lang) {
  const en = lang === 'en';
  // A data por extenso que o cronista escreveu vence a conta (várias datas, "no fim do inverno").
  if (f.quando) return f.quando;
  if (!f.dia || !f.mes) return null;
  const meses = (typeof FANTASY_MONTHS !== 'undefined' && FANTASY_MONTHS) || _ent('FANTASY_MONTHS') || [];
  const m = meses.find((x) => x.n === f.mes);
  if (f.mes === 13) return en ? 'Cruine\'s Day, the last day of the year' : 'Dia de Cruine, o último do ano';
  return m ? (en ? `${f.dia}, ${m.nome}` : `${f.dia} do ${m.nome}`) : `${f.dia}/${f.mes}`;
}

/* Uma lista de entradas com nome (Relações, Locais, Feriados, Itens): o nome
   forte, a linha de contexto fraca e o texto. Réguas entre elas, como os
   quadros do resto do app. */
function EntidadeLista({ itens, meta }) {
  return (
    <ul className="ent-lista">
      {itens.map((it, i) => {
        const m = meta ? meta(it) : null;
        return (
          <li key={i} className="ent-item">
            <div className="ent-item-cab">
              <span className="ent-item-nome">{it.nome}</span>
              {m && <span className="ent-item-meta">{m}</span>}
            </div>
            {it.texto && String(it.texto).split(/\n+/).map((p, j) => (
              <p key={j} className="diario-det-desc ent-item-texto">{p}</p>
            ))}
          </li>
        );
      })}
    </ul>
  );
}

function EntidadeDetalhe({ entidade: e, lang, onClose, onEditar = null }) {
  const en = lang === 'en';
  const Janela = (typeof BestDetalheModal !== 'undefined' && BestDetalheModal) || _ent('BestDetalheModal');
  if (!Janela) return null;
  const paragrafos = (texto) => String(texto || '').split(/\n+/).filter(Boolean)
    .map((p, i) => <p key={i} className="diario-det-desc">{p}</p>);
  const secao = (titulo, conteudo, cls) => (
    <div className={'best-secao diario-secao' + (cls ? ' ' + cls : '')}>
      <h4 className="best-secao-titulo">{titulo}</h4>
      {conteudo}
    </div>
  );
  const tem = (lista) => Array.isArray(lista) && lista.length > 0;
  const classe = (typeof classeDaEntidade === 'function' ? classeDaEntidade : _ent('classeDaEntidade'))?.(e, lang);
  return (
    <Janela title={e.nome} lang={lang} onClose={onClose} extraClass="modal-detalhes modal-item-padrao modal-compendio modal-entidade" semAbas
      acoes={onEditar ? [{ chave: 'editar', icone: 'ti-pencil', rotulo: en ? 'Edit' : 'Editar', onClick: onEditar }] : []}>
      {/* A JANELA DE 680 COM A IMAGEM NO ALTO (09/12/2026, usuário: "O modal de
          entidades ainda está antigo."): o padrão de janelas — uma coluna, sem
          abas — e a pintura acima do texto, de ponta a ponta, como em reino,
          cidade, local e pessoa. Saem a epígrafe em duas colunas de 15/11 e as
          páginas da Ambientação; as seções seguem a mesma ordem. */}
      {e.imagem && <div className="diario-det-arte"><img src={e.imagem} alt={e.nome} /></div>}
      {e.prefacio && e.prefacio.texto && secao(en ? 'Preface' : 'Prefácio', (
        <>
          {paragrafos(e.prefacio.texto)}
          {e.prefacio.fonte && <p className="ent-fonte">{e.prefacio.fonte}</p>}
        </>
      ), 'ent-prefacio')}
      {/* PREFÁCIO · HISTÓRIA · POLÍTICA (15/11/2026, usuário). Nada saiu ("só
          não exclua nenhuma informação"): a História é a descrição, e os
          Locais, os Itens e os Feriados — que alimentam o calendário — moram
          dentro dela, cada um com o seu rótulo. A Política é a lista das
          Relações. */}
      {secao(en ? 'History' : 'História', (
        <>
          {(classe || e.titulo) && (
            <p className="diario-det-resumo">{[classe, e.titulo].filter(Boolean).join(' · ')}</p>
          )}
          {paragrafos(e.descricao)}
          {tem(e.locais) && <><h5 className="mn-rotulo ent-sub">{en ? 'Places' : 'Locais'}</h5><EntidadeLista itens={e.locais} meta={(l) => l.onde} /></>}
          {tem(e.feriados) && <><h5 className="mn-rotulo ent-sub">{en ? 'Holidays' : 'Feriados'}</h5><EntidadeLista itens={e.feriados} meta={(f) => dataDoFeriado(f, lang)} /></>}
        </>
      ), 'best-secao--descricao')}
      {/* RELÍQUIAS (17/11/2026, usuário: "Os itens sagrados são chamados de
          relíquias, e possuem aba própria"): saíram da História. No banco seguem
          em `itens`. */}
      {tem(e.itens) && secao(en ? 'Relics' : 'Relíquias', <EntidadeLista itens={e.itens} />)}
      {tem(e.relacoes) && secao(en ? 'Politics' : 'Política', <EntidadeLista itens={e.relacoes} />)}
      {/* RELIGIÃO (17/11/2026): a aba depois da Política, só quando há texto. */}
      {e.religiao && String(e.religiao).trim() && secao(en ? 'Religion' : 'Religião', paragrafos(e.religiao), 'best-secao--descricao')}
    </Janela>
  );
}

function EntidadesView({ lang, trilhoPaginas = null, entidades , conhece = null, pedido = null }) {
  const en = lang === 'en';
  /* EDITÁVEL DESDE 15/11/2026 (13-diario/catalogo-mundo.jsx): o código junto
     com o que o admin editou no banco; o admin ganha o + e o lápis. */
  const vigentes = (_ent('useCatalogoMundo') || (() => null))('entidade');
  // Só pergunta ao banco se é admin quando o editor existe (sem ele não há o que liberar).
  const ehAdmin = ((_ent('EditorMundo') && _ent('useEhAdmin')) || (() => false))();
  const [editando, setEditando] = React.useState(null);
  // O "Nova ambientação" do menu (02/12/2026): abre o editor vazio; o + da busca saiu.
  (window.useNovoPedido || (() => {}))('entidades', () => setEditando({ entrada: null }), !!ehAdmin);   // null | { entrada }  (entrada null = nova)
  const Editor = _ent('EditorMundo');
  const lista0 = entidades || (Array.isArray(vigentes) ? vigentes : []);
  const esperando = !entidades && !Array.isArray(vigentes);   // null = carregando; 'erro' = o banco falhou
  const [query, setQuery] = React.useState('');
  const [aberta, setAberta] = React.useState(null);
  (window.usePedidoDaBusca || (() => {}))(pedido, {
    pronto: !esperando, podeNovo: !!ehAdmin, novo: () => setEditando({ entrada: null }), lang,
    abrir: (slug) => { if (!lista0.some((e) => e.slug === slug)) return false; setAberta(slug); return true; },
    erro: vigentes === 'erro' ? (en ? 'Could not load the catalogue.' : 'Não foi possível carregar as entidades.') : null,
  });
  const q = query.trim().toLowerCase();
  const classeDe = (typeof classeDaEntidade === 'function' ? classeDaEntidade : _ent('classeDaEntidade')) || (() => '');
  const lista = lista0
    .filter((e) => !q || [e.nome, e.titulo, classeDe(e, lang)].some((s) => String(s || '').toLowerCase().includes(q)))
    .sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR', { sensitivity: 'base' }));
  const Busca = (typeof BestBuscaENovo !== 'undefined' && BestBuscaENovo) || _ent('BestBuscaENovo');
  const ac = (typeof ADMIN_COPY !== 'undefined' && (ADMIN_COPY[lang] || ADMIN_COPY.pt)) || {};
  const entAberta = aberta ? lista0.find((e) => e.slug === aberta) : null;
  /* PAGINADA, COMO AS OUTRAS ABAS (15/11/2026, usuário: "a aba 'entidades' não
     está paginada e os cards estão todos bugados"). A grade de cartões divide a
     altura da página entre as fileiras; com as 28 entidades de uma vez, cada
     cartão ficava mais baixo que o próprio texto. 18 por página é o mesmo
     número de Reinos, Cidades, Locais e Pessoas (PAGE_SIZE_FALLBACK, diario.jsx). */
  const POR_PAGINA = 48;
  const [page, setPage] = React.useState(1);
  const totalPages = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
  const safePage = Math.min(page, totalPages);
  // O grupo é a classe (03/12/2026): Deus, Titã, Príncipe… Desde 05/12 é o título do índice.
  const pagina = lista;   // por nome; o QuadroIndice separa os grupos e a página rola
  const Paginas = (typeof BestPagination !== 'undefined' && BestPagination) || _ent('BestPagination');

  return (
    <div className="pjs diario-pagina">
      <div className={'diario-pagina-barra cartoes-barra' + (trilhoPaginas ? ' livro-trilho trilho-unido' : '')}>
        {Busca && (
          <Busca ac={ac} placeholder={en ? 'Search' : 'Buscar'} query={query} setQuery={(v) => { setQuery(v); setPage(1); }}
            podeCriar={false} onNovo={() => setEditando({ entrada: null })}
            dicaNovo={en ? 'New entity' : 'Nova entidade'} antes={trilhoPaginas} />
        )}
      </div>

      {esperando ? (
        vigentes === 'erro'
          ? <div className="best-empty diario-empty-lg">{en ? 'Could not load the entities. Reload the page to try again.' : 'Não foi possível carregar as entidades. Recarregue a página para tentar de novo.'}</div>
          : (_ent('Carregando') ? React.createElement(_ent('Carregando'), { lang }) : null)
      ) : lista.length === 0 ? (
        <div className="best-empty diario-empty-lg">
          {q ? (en ? `No result for "${query}".` : `Nenhum resultado para "${query}".`)
             : (en ? 'Nothing registered yet.' : 'Nada cadastrado ainda.')}
        </div>
      ) : (
        <>
        {/* O ÍNDICE (05/12/2026, "Troque pelo artifact."): o QuadroIndice
            (01-core) no lugar das 6 colunas de 03/12 — a classe uma vez, com a
            contagem, e ao lado do nome o domínio da entidade ("Guerra"). A
            classe não se repete na linha: já é o título do grupo. SÓ O QUE O
            PERSONAGEM CONHECE (17/11/2026): o desconhecido fica apagado, não
            abre e não mostra o domínio. */}
        {React.createElement(
          (typeof QuadroIndice === 'function' ? QuadroIndice : window.QuadroIndice),
          {
            className: 'diario-indice', grupoDe: (l) => l.grupo, titulo: en ? 'Entities' : 'Entidades', sel: aberta, lang,
            linhas: pagina.map((e) => {
              const sabe = !conhece || conhece(e);
              return { chave: e.slug, nome: e.nome, apagada: !sabe, grupo: classeDe(e, lang),
                dado: sabe && e.titulo ? e.titulo : null,
                titulo: sabe ? null : (lang === 'en' ? 'Unknown to your character' : 'Seu personagem não conhece') };
            }),
            onAbrir: (slug) => {
              const e1 = pagina.find((x) => x.slug === slug);
              if (e1 && (!conhece || conhece(e1))) setAberta(slug);
            },
          })}
        </>
      )}

      {entAberta && !editando && <EntidadeDetalhe entidade={entAberta} lang={lang} onClose={() => setAberta(null)}
        onEditar={ehAdmin && Editor ? () => setEditando({ entrada: entAberta }) : null} />}
      {editando && Editor && (
        <Editor tipo="entidade" entrada={editando.entrada} lang={lang}
          topo={window.SeletorTipoNovo ? <window.SeletorTipoNovo secao="entidades" lang={lang} onTrocar={() => setEditando(null)} /> : null}
          onClose={() => setEditando(null)}
          onSalvo={(d) => { setEditando(null); setAberta(d.slug); }}
          onExcluido={() => { setEditando(null); setAberta(null); }} />
      )}
    </div>
  );
}

Object.assign(window, { EntidadesView, EntidadeDetalhe, EntidadeLista, dataDoFeriado });
