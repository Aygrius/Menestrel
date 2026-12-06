/* ============================================================
   QUADRO-TABELA — a tabela do Compêndio
   ============================================================
   "Troque pelo artifact." (usuário, 05/12/2026) — a proposta "Quadros que
   respondem à pergunta", seção "Compêndio: de lista de nomes a tabela".

   NAS LISTAS DO COMPÊNDIO esta tabela SUPERA as 6 colunas de 03/12/2026
   (QuadroPorGrupo/GradeQueCabe, 01-core/quadro-linhas.jsx): o usuário viu que
   a proposta desfazia aqueles pedidos (uma coluna por grupo, sem rolagem,
   páginas) e a escolheu. O quadro de linhas continua valendo onde nasceu e
   onde ainda é usado: Nova batalha e as páginas da Ficha (a Ambientação
   passou ao índice, quadro-indice.jsx, na segunda etapa).

   O que muda:
     · GRUPO NO LUGAR DE PÁGINA — uma fileira de filtros com o nome do grupo e
       a contagem; um grupo por vez; a lista rola na página. Página só quando
       o grupo passa de 100 linhas.
     · COLUNAS DO GRUPO — cada grupo mostra o que se compara nele. A coluna
       sem dado em nenhuma linha do grupo não aparece; a célula vazia é "—".
     · O NÚMERO QUE DEFINE o item vem maior (tipo 'lider').
     · NOME INTEIRO — a coluna do nome fica com a sobra e quebra em duas
       linhas; sem reticências.
     · ORDENAR por qualquer coluna, no cabeçalho. O padrão é o nome.
     · A LINHA ABRE a mesma janela de antes (clique, Enter, Espaço).

   Props:
     linhas      as entradas, já filtradas pela busca e pela permissão
     chaveDe     (l) => chave da linha (a que o onAbrir recebe)
     nomeDe      (l) => nome
     cantoDe     (l) => nó ao lado do nome (o olho de quem vê a criatura)
     grupoDe     (l) => grupo, ou lista de grupos (a linha aparece em cada um)
     ordemGrupos ordem dos grupos; os de fora dela vão depois, em ordem alfabética
     colunasDe   (grupo, linhasDoGrupo) => [{ chave, rotulo, valor, mostra?, tipo?, soSeVaria?, noCelular? }]
                   valor(l)      número ou texto — é o que ordena e o que diz se há dado
                   mostra(l, v)  o que se desenha (padrão: o próprio valor)
                   tipo          'texto' (padrão) | 'n' (número, à direita) | 'lider'
                   soSeVaria     a coluna some quando todas as linhas dizem o mesmo
                   noCelular     o rótulo curto que acompanha o valor na lista do celular
                                 (padrão: o rótulo nas colunas de número; nada nas de texto)
     onAbrir     (chave) => void
     sel         chave da linha aberta
     grupoPadrao o grupo em que a lista abre (sem ele, o primeiro)
     grupoInicial o grupo pedido de fora (o endereço): vale mais que a memória
     memoria     chave do localStorage que lembra o último grupo visto
     buscando    há texto na busca: o grupo sem resultado cede a vez, sem
                 mexer no grupo lembrado
     versao      qualquer valor que, mudando, refaz as colunas (idioma, dados
                 que chegam depois)
   ============================================================ */
const TABELA_POR_FOLHA = 100;
/* NA TELA PEQUENA (05/12/2026) — "na tela pequena os cards de filtros ficam
   cortando. E a linha fica gigante, fazendo com que use uma barra de rolagem,
   ao invés de usar o menu de navegação." (usuário)
   Abaixo de 900px a tabela vira lista e cada linha tem duas ou três linhas de
   texto: cem delas eram oito telas de rolagem. Ali a lista vem em páginas
   curtas — 10 linhas ("eu quero 10 itens por página", 20/09/2026), 5 no
   celular, onde dez linhas altas ainda passavam da tela. Número fixo de
   propósito: a página medida pela altura já deu defeito (ver useFitPageSize,
   09-bestiario/bestiario.jsx).
   E no celular os grupos deixam a fileira que saía cortada pela borda e vêm
   no seletor do sistema (SelectPill), com a contagem. */
const TABELA_POR_FOLHA_ESTREITA = 10;
const TABELA_POR_FOLHA_CELULAR = 5;
function useTelaAte(px) {
  const consulta = '(max-width: ' + px + 'px)';
  const ler = () => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? !!window.matchMedia(consulta).matches : false);
  const [cabe, setCabe] = React.useState(ler);
  React.useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const m = window.matchMedia(consulta);
    const ouvir = () => setCabe(!!m.matches);
    ouvir();
    if (m.addEventListener) m.addEventListener('change', ouvir); else if (m.addListener) m.addListener(ouvir);
    return () => { if (m.removeEventListener) m.removeEventListener('change', ouvir); else if (m.removeListener) m.removeListener(ouvir); };
  }, [consulta]);
  return cabe;
}
const _colador = (typeof Intl !== 'undefined' && Intl.Collator) ? new Intl.Collator('pt', { sensitivity: 'base', numeric: true }) : null;
const _compararTexto = (a, b) => (_colador ? _colador.compare(String(a), String(b)) : String(a).localeCompare(String(b), 'pt'));
const _vazio = (v) => v == null || v === '';

function lerGrupoLembrado(memoria) {
  if (!memoria) return null;
  try { return window.localStorage.getItem(memoria) || null; } catch (e) { return null; }
}
function gravarGrupoLembrado(memoria, grupo) {
  if (!memoria) return;
  try { window.localStorage.setItem(memoria, grupo); } catch (e) { /* sem storage: a página segue */ }
}

/* Os grupos e as suas linhas. A linha de vários grupos entra em cada um. */
function gruposDaTabela(linhas, grupoDe, ordemGrupos) {
  const mapa = new Map();
  (linhas || []).forEach((l) => {
    const g = grupoDe ? grupoDe(l) : null;
    const lista = (Array.isArray(g) ? g : [g]).map((x) => (x == null ? '' : String(x).trim())).filter(Boolean);
    (lista.length ? lista : ['—']).forEach((nome) => {
      if (!mapa.has(nome)) mapa.set(nome, []);
      mapa.get(nome).push(l);
    });
  });
  const pos = (g) => { const i = (ordemGrupos || []).indexOf(g); return i < 0 ? (ordemGrupos || []).length : i; };
  return [...mapa.entries()].map(([nome, doGrupo]) => ({ nome, linhas: doGrupo }))
    .sort((a, b) => (pos(a.nome) - pos(b.nome)) || _compararTexto(a.nome, b.nome));
}

/* As colunas que o grupo de fato mostra: sai a que não tem dado em linha
   nenhuma e a `soSeVaria` em que todas dizem o mesmo. */
function colunasVisiveis(colunas, linhas) {
  return (colunas || []).filter((c) => {
    const valores = linhas.map((l) => c.valor(l));
    if (valores.every(_vazio)) return false;
    if (c.soSeVaria && valores.every((v) => String(v == null ? '' : v) === String(valores[0] == null ? '' : valores[0]))) return false;
    return true;
  });
}

/* Número ordena como número, texto pelo alfabeto do português; o vazio fica
   no fim nos dois sentidos. O nome desempata, para a ordem não dançar. */
function ordenarLinhas(linhas, valorDe, sentido, nomeDe) {
  return linhas.map((l) => ({ l, v: valorDe(l) })).sort((a, b) => {
    const va = _vazio(a.v), vb = _vazio(b.v);
    if (va !== vb) return va ? 1 : -1;
    let c = 0;
    if (!va) c = (typeof a.v === 'number' && typeof b.v === 'number' ? a.v - b.v : _compararTexto(a.v, b.v)) * sentido;
    return c || _compararTexto(nomeDe(a.l) || '', nomeDe(b.l) || '');
  }).map((o) => o.l);
}

/* A mesma lista com outra identidade a cada render (a página filtra de novo
   quando redesenha) não pode refazer grupos e ordenação: se os itens são os
   mesmos, na mesma ordem, vale a lista de antes. */
function useListaEstavel(lista) {
  const guardada = React.useRef(lista);
  const antes = guardada.current;
  if (antes !== lista && !(antes && lista && antes.length === lista.length && antes.every((x, i) => x === lista[i]))) guardada.current = lista;
  return guardada.current;
}

function QuadroTabela({ linhas = [], chaveDe, nomeDe, cantoDe = null, grupoDe, ordemGrupos = null, colunasDe,
  onAbrir, sel = null, grupoPadrao = null, grupoInicial = null, memoria = null, buscando = false, versao = null, lang = 'pt',
  rotuloNome = null, rotuloGrupos = null }) {
  const en = lang === 'en';
  const estaveis = useListaEstavel(linhas);
  /* As funções de quem chama nascem de novo a cada render; a conta guardada
     lê sempre as de agora, e `versao` diz quando refazer por causa delas. */
  const fns = React.useRef({});
  fns.current = { chaveDe, nomeDe, grupoDe, colunasDe };
  const ordemTxt = (ordemGrupos || []).join('|');

  const grupos = React.useMemo(
    () => gruposDaTabela(estaveis, (l) => fns.current.grupoDe(l), ordemGrupos),
    [estaveis, ordemTxt, versao]); // eslint-disable-line react-hooks/exhaustive-deps

  const [escolhido, setEscolhido] = React.useState(() => grupoInicial || lerGrupoLembrado(memoria) || grupoPadrao || null);
  const [ordem, setOrdem] = React.useState({ col: 'nome', sentido: 1 });
  const [folha, setFolha] = React.useState(1);
  const [ultima, setUltima] = React.useState(null);

  /* O grupo à vista: o escolhido, se existe; senão o padrão; senão o primeiro.
     Na busca o escolhido pode não ter resultado — cede a vez sem ser esquecido. */
  const existe = (g) => g != null && grupos.some((x) => x.nome === g);
  const atual = existe(escolhido) ? escolhido : existe(grupoPadrao) ? grupoPadrao : (grupos[0] ? grupos[0].nome : null);
  const doGrupo = React.useMemo(() => (grupos.find((g) => g.nome === atual) || { linhas: [] }).linhas, [grupos, atual]);

  const colunas = React.useMemo(
    () => colunasVisiveis(fns.current.colunasDe ? fns.current.colunasDe(atual, doGrupo) : [], doGrupo),
    [doGrupo, atual, versao]); // eslint-disable-line react-hooks/exhaustive-deps

  /* A coluna de ordenação que saiu de cena (grupo trocado, coluna que ficou
     vazia na busca) devolve a ordem ao nome. */
  const colOrdem = ordem.col === 'nome' ? null : colunas.find((c) => c.chave === ordem.col) || null;
  const ordenadas = React.useMemo(
    () => ordenarLinhas(doGrupo, colOrdem ? colOrdem.valor : (l) => fns.current.nomeDe(l), colOrdem ? ordem.sentido : (ordem.col === 'nome' ? ordem.sentido : 1), (l) => fns.current.nomeDe(l)),
    [doGrupo, colOrdem, ordem.col, ordem.sentido]);

  const celular = useTelaAte(639);
  const estreita = useTelaAte(899);
  const porFolha = celular ? TABELA_POR_FOLHA_CELULAR : estreita ? TABELA_POR_FOLHA_ESTREITA : TABELA_POR_FOLHA;
  const folhas = Math.max(1, Math.ceil(ordenadas.length / porFolha));
  const naFolha = Math.min(folha, folhas);
  const visiveis = folhas > 1 ? ordenadas.slice((naFolha - 1) * porFolha, naFolha * porFolha) : ordenadas;

  const trocarGrupo = (g) => {
    setEscolhido(g); setOrdem({ col: 'nome', sentido: 1 }); setFolha(1); setUltima(null);
    gravarGrupoLembrado(memoria, g);
  };
  const ordenarPor = (col) => {
    setOrdem((o) => ({ col, sentido: o.col === col ? -o.sentido : 1 }));
    setFolha(1);
  };
  const abrir = (chave) => { setUltima(chave); if (onAbrir) onAbrir(chave); };
  /* Trocar de folha no pé da lista devolve o olho ao alto dela. */
  const quadro = React.useRef(null);
  const irParaFolha = (p) => {
    setFolha(typeof p === 'function' ? p(naFolha) : p);
    const el = quadro.current;
    if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'start' });
  };

  const ordemAtiva = colOrdem ? ordem.col : 'nome';
  const sentidoAtivo = colOrdem || ordem.col === 'nome' ? ordem.sentido : 1;
  const ariaSort = (col) => (ordemAtiva === col ? (sentidoAtivo > 0 ? 'ascending' : 'descending') : undefined);
  const marcada = sel != null ? sel : ultima;
  const Paginas = (typeof BestPagination !== 'undefined' && BestPagination) || (typeof window !== 'undefined' && window.BestPagination) || null;
  const numero = (n) => n.toLocaleString(en ? 'en-US' : 'pt-BR');

  const Seletor = celular ? ((typeof SelectPill !== 'undefined' && SelectPill) || (typeof window !== 'undefined' && window.SelectPill) || null) : null;

  if (!grupos.length) return null;
  return (
    <div className="mn-tabela-quadro" ref={quadro}>
      {Seletor ? (
        <div className="mn-tabela-seletor" role="group" aria-label={rotuloGrupos || (en ? 'Groups' : 'Grupos')}>
          <Seletor value={atual || ''} onChange={(g) => trocarGrupo(g)}
            options={grupos.map((g) => ({ value: g.nome, label: g.nome + ' · ' + numero(g.linhas.length) }))} />
        </div>
      ) : (
      <div className="mn-tabela-chips" role="group" aria-label={rotuloGrupos || (en ? 'Groups' : 'Grupos')}>
        {grupos.map((g) => (
          <button key={g.nome} type="button" className="mn-tabela-chip" aria-pressed={g.nome === atual ? 'true' : 'false'}
            onClick={() => trocarGrupo(g.nome)}>
            {g.nome} <span className="mn-tabela-chip-n">{numero(g.linhas.length)}</span>
          </button>
        ))}
      </div>
      )}
      <table className="mn-tabela">
        <caption className="mn-so-leitor">{atual}</caption>
        <thead>
          <tr>
            <th scope="col" className="mn-tabela-th-nome" aria-sort={ariaSort('nome')}>
              <button type="button" onClick={() => ordenarPor('nome')}>{rotuloNome || (en ? 'Name' : 'Nome')}</button>
            </th>
            {colunas.map((c) => (
              <th key={c.chave} scope="col" className={c.tipo === 'n' || c.tipo === 'lider' ? 'is-n' : undefined} aria-sort={ariaSort(c.chave)}>
                <button type="button" onClick={() => ordenarPor(c.chave)}>{c.rotulo}</button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visiveis.map((l) => {
            const chave = chaveDe(l);
            const escolhida = marcada != null && String(marcada) === String(chave);
            return (
              <tr key={chave} tabIndex={0} aria-selected={escolhida ? 'true' : 'false'}
                onClick={() => abrir(chave)}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(chave); }
                }}>
                <td className="mn-tabela-td-nome" data-col="nome">
                  <span className="mn-tabela-nome">{nomeDe(l)}</span>
                  {cantoDe ? cantoDe(l) : null}
                </td>
                {colunas.map((c) => {
                  const v = c.valor(l);
                  const semDado = _vazio(v);
                  const noCelular = c.noCelular != null ? c.noCelular : (c.tipo === 'n' ? c.rotulo : '');
                  return (
                    <td key={c.chave} data-col={c.chave} data-rotulo={noCelular || undefined}
                      className={(c.tipo === 'lider' ? 'is-lider' : c.tipo === 'n' ? 'is-n' : 'is-texto') + (semDado ? ' is-vazia' : '')}>
                      {semDado ? '—' : (c.mostra ? c.mostra(l, v) : v)}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      {Paginas && folhas > 1 && <Paginas page={naFolha} safePage={naFolha} totalPages={folhas} lang={lang} setPage={irParaFolha} />}
    </div>
  );
}

if (typeof window !== 'undefined') Object.assign(window, { QuadroTabela, gruposDaTabela, colunasVisiveis, ordenarLinhas });
