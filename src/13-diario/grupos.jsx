/* ============================================================
   GRUPOS — a página da Ambientação (13/11/2026)
   ============================================================
   Usuário: "Crie um novo grupo chamado 'Grupos' e faça a construção dos
   colégios de magia." Lê GRUPOS (01-core/grupos.jsx).

   É a página de Entidades com outro catálogo, de propósito: o trilho com a
   busca, os cartões de Personagens e a ficha na janela de abas do catálogo
   (BestDetalheModal), uma aba por capítulo do livro dos colégios. As listas
   (Locais, Lideranças, Rumores) usam a mesma EntidadeLista — nome forte,
   contexto fraco, texto — para as duas fichas lerem igual.

   Catálogo do mundo, só leitura: sem +, sem lápis, sem olho.
   ============================================================ */

const _grp = (nome) => (typeof window !== 'undefined' ? window[nome] : undefined);

function GrupoDetalhe({ grupo: g, lang, onClose, onEditar = null }) {
  const en = lang === 'en';
  const Janela = (typeof BestDetalheModal !== 'undefined' && BestDetalheModal) || _grp('BestDetalheModal');
  const Lista = (typeof EntidadeLista !== 'undefined' && EntidadeLista) || _grp('EntidadeLista');
  if (!Janela || !Lista) return null;
  const paragrafos = (texto) => String(texto || '').split(/\n+/).filter(Boolean)
    .map((p, i) => <p key={i} className="diario-det-desc">{p}</p>);
  const secao = (titulo, conteudo, cls) => (
    <div className={'best-secao diario-secao' + (cls ? ' ' + cls : '')}>
      <h4 className="best-secao-titulo">{titulo}</h4>
      {conteudo}
    </div>
  );
  const texto = (titulo, valor) => (valor ? secao(titulo, paragrafos(valor), 'grp-texto') : null);
  const tem = (lista) => Array.isArray(lista) && lista.length > 0;
  const tipo = (typeof tipoDoGrupo === 'function' ? tipoDoGrupo : _grp('tipoDoGrupo'))?.(g, lang);
  return (
    <Janela title={g.nome} lang={lang} onClose={onClose} extraClass="modal-detalhes modal-item-padrao modal-compendio modal-grupo" semAbas
      acoes={onEditar ? [{ chave: 'editar', icone: 'ti-pencil', rotulo: en ? 'Edit' : 'Editar', onClick: onEditar }] : []}>
      {/* OS SETE TÓPICOS (15/11/2026, usuário): Epígrafe, História,
          Localização, Admissão, Organização, Relíquias e Rumores. O tipo, o
          título e a pintura abrem a História, que é por onde se começa. */}
      {/* SEM O TRILHO, O TEXTO EMBAIXO (09/12/2026, usuário: "Não precisamos do
          trilho superior, como há hoje em 'colégio alquímico', o texto vai ficar
          abaixo como nos outros modais"): a janela de 680 sem abas, a pintura
          no alto, de ponta a ponta, e os tópicos um embaixo do outro, na mesma
          ordem. Sai a epígrafe em duas colunas de 15/11. */}
      {g.imagem && <div className="diario-det-arte"><img src={g.imagem} alt={g.nome} /></div>}
      {g.epigrafe && g.epigrafe.texto && secao(en ? 'Epigraph' : 'Epígrafe', (
        <>
          {paragrafos(g.epigrafe.texto)}
          {g.epigrafe.autor && <p className="ent-fonte">{g.epigrafe.autor}</p>}
        </>
      ), 'ent-prefacio')}
      {secao(en ? 'History' : 'História', (
        <>
          {(tipo || g.titulo) && (
            <p className="diario-det-resumo">{[tipo, g.titulo].filter(Boolean).join(' · ')}</p>
          )}
          {paragrafos(g.historia)}
        </>
      ), 'best-secao--descricao grp-texto')}
      {tem(g.locais) && secao(en ? 'Location' : 'Localização', <Lista itens={g.locais} meta={(l) => l.onde} />)}
      {texto(en ? 'Admission' : 'Admissão', g.admissao)}
      {texto(en ? 'Organization' : 'Organização', g.organizacao)}
      {tem(g.reliquias) && secao(en ? 'Relics' : 'Relíquias', <Lista itens={g.reliquias} />)}
      {tem(g.rumores) && secao(en ? 'Rumors' : 'Rumores', <Lista itens={g.rumores} />)}
    </Janela>
  );
}

function GruposView({ lang, trilhoPaginas = null, grupos , conhece = null, pedido = null }) {
  const en = lang === 'en';
  /* EDITÁVEL DESDE 15/11/2026 (13-diario/catalogo-mundo.jsx), como Entidades. */
  const vigentes = (_grp('useCatalogoMundo') || (() => null))('grupo');
  // Só pergunta ao banco se é admin quando o editor existe (sem ele não há o que liberar).
  const ehAdmin = ((_grp('EditorMundo') && _grp('useEhAdmin')) || (() => false))();
  const [editando, setEditando] = React.useState(null);
  // O "Nova ambientação" do menu (02/12/2026): abre o editor vazio; o + da busca saiu.
  (window.useNovoPedido || (() => {}))('grupos', () => setEditando({ entrada: null }), !!ehAdmin);
  const Editor = _grp('EditorMundo');
  const lista0 = grupos || (Array.isArray(vigentes) ? vigentes : []);
  const esperando = !grupos && !Array.isArray(vigentes);   // null = carregando; 'erro' = o banco falhou
  const [query, setQuery] = React.useState('');
  const [aberto, setAberto] = React.useState(null);
  (window.usePedidoDaBusca || (() => {}))(pedido, {
    pronto: !esperando, podeNovo: !!ehAdmin, novo: () => setEditando({ entrada: null }), lang,
    abrir: (slug) => { if (!lista0.some((e) => e.slug === slug)) return false; setAberto(slug); return true; },
    erro: vigentes === 'erro' ? (en ? 'Could not load the catalogue.' : 'Não foi possível carregar os grupos.') : null,
  });
  const q = query.trim().toLowerCase();
  const tipoDe = (typeof tipoDoGrupo === 'function' ? tipoDoGrupo : _grp('tipoDoGrupo')) || (() => '');
  const lista = lista0
    .filter((g) => !q || [g.nome, g.titulo, tipoDe(g, lang)].some((s) => String(s || '').toLowerCase().includes(q)))
    .sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR', { sensitivity: 'base' }));
  /* POR PROFISSÃO (03/12/2026, usuário: 'Na página "Ambientação" as colunas
     devem estar separadas por grupo, como é em "Pessoas"'): uma coluna por
     profissão do grupo (Guerreiro, Mago…), na ordem alfabética. */
  const profDe = (typeof profissaoDoGrupo === 'function' ? profissaoDoGrupo : _grp('profissaoDoGrupo')) || (() => '');
  const _ordG = (typeof ordenarPorGrupo === 'function' ? ordenarPorGrupo : _grp('ordenarPorGrupo')) || ((l) => l);
  const Busca = (typeof BestBuscaENovo !== 'undefined' && BestBuscaENovo) || _grp('BestBuscaENovo');
  const ac = (typeof ADMIN_COPY !== 'undefined' && (ADMIN_COPY[lang] || ADMIN_COPY.pt)) || {};
  const grpAberto = aberto ? lista0.find((g) => g.slug === aberto) : null;
  /* PAGINADA COMO AS OUTRAS ABAS (15/11/2026, usuário: "Os cards na aba
     'grupos' parecem ligeiramente maiores que os cards das outras abas"). A
     grade divide a altura da página entre as fileiras, e as outras abas têm a
     paginação embaixo, que come a altura dela; sem ela, a grade de Grupos
     ficava mais alta e cada cartão, maior. Mesmo número de Entidades e Reinos. */
  const POR_PAGINA = 48;
  const [page, setPage] = React.useState(1);
  const totalPages = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
  const safePage = Math.min(page, totalPages);
  const pagina = lista;   // por nome; o QuadroIndice separa os grupos e a página rola
  const Paginas = (typeof BestPagination !== 'undefined' && BestPagination) || _grp('BestPagination');
  /* O monograma do cartão: "Colégio Alquímico" daria seis "C" seguidos; vale
     a primeira letra do nome próprio, depois de "Colégio", "do", "das". */
  const inicial = (nome) => {
    const palavras = String(nome || '?').split(/\s+/)
      .filter((p) => !/^(col[eé]gio|ordem|guilda|confraria|academia|trilha|d[oae]s?)$/i.test(p));
    return (palavras[0] || String(nome || '?')).charAt(0).toUpperCase();
  };

  return (
    <div className="pjs diario-pagina">
      <div className={'diario-pagina-barra cartoes-barra' + (trilhoPaginas ? ' livro-trilho trilho-unido' : '')}>
        {Busca && (
          <Busca ac={ac} placeholder={en ? 'Search' : 'Buscar'} query={query} setQuery={(v) => { setQuery(v); setPage(1); }}
            podeCriar={false} onNovo={() => setEditando({ entrada: null })}
            dicaNovo={en ? 'New group' : 'Novo grupo'} antes={trilhoPaginas} />
        )}
      </div>

      {esperando ? (
        vigentes === 'erro'
          ? <div className="best-empty diario-empty-lg">{en ? 'Could not load the groups. Reload the page to try again.' : 'Não foi possível carregar os grupos. Recarregue a página para tentar de novo.'}</div>
          : (_grp('Carregando') ? React.createElement(_grp('Carregando'), { lang }) : null)
      ) : lista.length === 0 ? (
        <div className="best-empty diario-empty-lg">
          {q ? (en ? `No result for "${query}".` : `Nenhum resultado para "${query}".`)
             : (en ? 'Nothing registered yet.' : 'Nada cadastrado ainda.')}
        </div>
      ) : (
        <>
        {/* O ÍNDICE (05/12/2026, "Troque pelo artifact."): o QuadroIndice
            (01-core) no lugar das 6 colunas de 03/12 — a profissão uma vez,
            com a contagem, e ao lado do nome o tema do grupo ("Transformação").
            SÓ O QUE O PERSONAGEM CONHECE (17/11/2026): o desconhecido fica
            apagado, não abre e não mostra o tema. */}
        {React.createElement(
          (typeof QuadroIndice === 'function' ? QuadroIndice : window.QuadroIndice),
          {
            className: 'diario-indice', grupoDe: (l) => l.grupo || null, titulo: en ? 'Groups' : 'Grupos', sel: aberto, lang,
            linhas: pagina.map((g) => {
              const sabe = !conhece || conhece(g);
              return { chave: g.slug, nome: g.nome, apagada: !sabe, grupo: profDe(g, lang),
                dado: sabe && g.titulo ? g.titulo : null,
                titulo: sabe ? null : (lang === 'en' ? 'Unknown to your character' : 'Seu personagem não conhece') };
            }),
            onAbrir: (slug) => {
              const g1 = pagina.find((x) => x.slug === slug);
              if (g1 && (!conhece || conhece(g1))) setAberto(slug);
            },
          })}
        </>
      )}

      {grpAberto && !editando && <GrupoDetalhe grupo={grpAberto} lang={lang} onClose={() => setAberto(null)}
        onEditar={ehAdmin && Editor ? () => setEditando({ entrada: grpAberto }) : null} />}
      {editando && Editor && (
        <Editor tipo="grupo" entrada={editando.entrada} lang={lang}
          topo={window.SeletorTipoNovo ? <window.SeletorTipoNovo secao="grupos" lang={lang} onTrocar={() => setEditando(null)} /> : null}
          onClose={() => setEditando(null)}
          onSalvo={(d) => { setEditando(null); setAberto(d.slug); }}
          onExcluido={() => { setEditando(null); setAberto(null); }} />
      )}
    </div>
  );
}

Object.assign(window, { GruposView, GrupoDetalhe });
