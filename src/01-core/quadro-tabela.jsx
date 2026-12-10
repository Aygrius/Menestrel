/* ============================================================
   QUADRO-TABELA — a tabela do Compêndio
   ============================================================
   "Troque pelo artifact." (usuário, 05/12/2026) — a proposta "Quadros que
   respondem à pergunta", seção "Compêndio: de lista de nomes a tabela".

   NAS LISTAS DO COMPÊNDIO esta tabela SUPERA as 6 colunas de 03/12/2026
   (QuadroPorGrupo/GradeQueCabe, 01-core/quadro-linhas.jsx). O quadro de
   linhas continua valendo onde ainda é usado: Nova batalha e as janelas.

   O GRUPO VEM DA BUSCA (06/12/2026) — "A tabela ainda está usando barra
   vertical de rolagem, o botão de filtro não está bom, ao invés dele, porque
   não usamos o filtro dentro do buscar, apenas digitando o grupo que queremos
   filtrar?" (usuário)
     · saíram os chips de grupo (e o seletor do celular): quem digita o nome de
       um grupo na busca ("armas", "arma", "armas longa") vê só aquele grupo,
       com as colunas dele; o resto do texto busca dentro dele
       (grupoNaBusca, abaixo, que as listas chamam antes de filtrar);
     · sem grupo na busca, a tabela mostra todos, com a coluna Grupo;
     · SEM ROLAGEM — a página tem as linhas que cabem na tela, medidas de
       verdade (useLinhasQueCabem), e a paginação no pé. É o pedido de
       03/12/2026 ("o menu de navegação inferior deve aparecer sem uso de
       barra de rolagem vertical"), que a troca de 05/12 tinha deixado de lado.

   O resto segue: colunas do grupo, o número que define o item maior, nome
   inteiro, ordenar no cabeçalho, a linha abre a mesma janela de antes.

   Props:
     linhas      as entradas, já filtradas pela busca, pelo grupo e pela permissão
     grupo       o grupo pedido na busca (null: todos)
     chaveDe     (l) => chave da linha (a que o onAbrir recebe)
     nomeDe      (l) => nome
     cantoDe     (l) => nó ao lado do nome (o olho de quem vê a criatura)
     grupoDe     (l) => grupo, ou lista de grupos
     colunasDe   (grupo, linhas) => [{ chave, rotulo, valor, mostra?, tipo?, soSeVaria?, noCelular?, ehGrupo? }]
                   valor(l)      número ou texto — é o que ordena e o que diz se há dado
                   mostra(l, v)  o que se desenha (padrão: o próprio valor)
                   tipo          'texto' (padrão) | 'n' (número, à direita) | 'lider'
                   soSeVaria     a coluna some quando todas as linhas dizem o mesmo
                   noCelular     o rótulo curto que acompanha o valor na lista do celular
                   ehGrupo       a coluna já diz o grupo: a tabela não acrescenta a dela
                 Com `grupo` null, colunasDe recebe null.
     onAbrir     (chave) => void
     sel         chave da linha aberta
     versao      qualquer valor que, mudando, refaz as colunas
     antesDe     (l) => nó antes do nome (o estado do tópico do Fórum)
     classeDe    (l) => classe a mais da linha (o is-novo do Fórum)
     ordemDada   começa na ordem em que as linhas chegam (as salas do Fórum, na
                 ordem do Imperador); o cabeçalho ordena quando clicado
   ============================================================ */
const _colador = (typeof Intl !== 'undefined' && Intl.Collator) ? new Intl.Collator('pt', { sensitivity: 'base', numeric: true }) : null;
const _compararTexto = (a, b) => (_colador ? _colador.compare(String(a), String(b)) : String(a).localeCompare(String(b), 'pt'));
const _vazio = (v) => v == null || v === '';
const _normal = (t) => String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
const _gruposDaLinha = (grupoDe, l) => {
  const g = grupoDe ? grupoDe(l) : null;
  return (Array.isArray(g) ? g : [g]).map((x) => (x == null ? '' : String(x).trim())).filter(Boolean);
};

/* O GRUPO DENTRO DA BUSCA. Acha, no texto digitado, o nome de um dos grupos
   da lista — inteiro, sem acento nem caixa, no singular ou no plural ("arma",
   "armas", "Armaduras") — e devolve o grupo e o texto que sobra para a busca
   comum. O nome mais longo vence ("armaduras" não é "armas"). Sem grupo no
   texto, `grupo` é null e o texto volta inteiro. */
function grupoNaBusca(busca, linhas, grupoDe) {
  const texto = _normal(busca);
  if (!texto) return { grupo: null, resto: '' };
  const nomes = new Map();
  (linhas || []).forEach((l) => _gruposDaLinha(grupoDe, l).forEach((g) => { if (!nomes.has(_normal(g))) nomes.set(_normal(g), g); }));
  const formas = (n) => {
    const f = new Set([n]);
    // O plural do português: armas → arma, consumiveis → consumivel, dragoes → dragao.
    [['oes', 'ao'], ['aes', 'ao'], ['eis', 'el'], ['ais', 'al'], ['ois', 'ol'], ['es', ''], ['s', '']].forEach(([fim, troca]) => {
      if (n.endsWith(fim) && n.length > fim.length + 2) f.add(n.slice(0, -fim.length) + troca);
    });
    return [...f];
  };
  const candidatos = [...nomes.entries()]
    .flatMap(([n, original]) => formas(n).map((forma) => ({ forma, original })))
    .sort((a, b) => b.forma.length - a.forma.length);
  const palavras = ' ' + texto + ' ';
  for (const { forma, original } of candidatos) {
    const i = palavras.indexOf(' ' + forma + ' ');
    if (i < 0) continue;
    const resto = (palavras.slice(0, i) + ' ' + palavras.slice(i + forma.length + 2)).replace(/\s+/g, ' ').trim();
    return { grupo: original, resto };
  }
  return { grupo: null, resto: String(busca || '').trim() };
}
/* A linha está no grupo? (a de vários grupos está em cada um) */
function linhaNoGrupo(l, grupoDe, grupo) {
  if (!grupo) return true;
  return _gruposDaLinha(grupoDe, l).some((g) => _normal(g) === _normal(grupo));
}

/* Os grupos e as suas linhas. A linha de vários grupos entra em cada um. */
function gruposDaTabela(linhas, grupoDe, ordemGrupos) {
  const mapa = new Map();
  (linhas || []).forEach((l) => {
    const lista = _gruposDaLinha(grupoDe, l);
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

/* A mesma lista com outra identidade a cada render não pode refazer a
   ordenação: se os itens são os mesmos, na mesma ordem, vale a de antes. */
function useListaEstavel(lista) {
  const guardada = React.useRef(lista);
  const antes = guardada.current;
  if (antes !== lista && !(antes && lista && antes.length === lista.length && antes.every((x, i) => x === lista[i]))) guardada.current = lista;
  return guardada.current;
}

/* QUANTAS LINHAS CABEM, MEDIDAS NA TELA (06/12/2026). A página começa com
   muitas linhas e, antes de pintar, corta na última que termina acima do
   limite: a altura da janela menos a barra de baixo do celular, a paginação
   e o pé do cartão. Só encolhe; volta a crescer quando muda o que se mede
   (tamanho da janela, grupo, busca, ordem). Sem layout (os testes), não
   mede, e a página tem TABELA_SEM_MEDIDA linhas.
   O defeito antigo da página medida (useFitPageSize, 11/09/2026) era medir
   com a página rolada; aqui a conta soma o quanto a caixa rolou. */
const TABELA_SEM_MEDIDA = 100;
const TABELA_MINIMO = 3;
const TABELA_PAG_H = 60;   // a paginação, quando ainda não está na tela
function useLinhasQueCabem(quadroRef, chave) {
  const [tela, setTela] = React.useState(0);
  const [cabem, setCabem] = React.useState(null);
  React.useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mudou = () => setTela((t) => t + 1);
    window.addEventListener('resize', mudou);
    return () => window.removeEventListener('resize', mudou);
  }, []);
  // O que muda a medida devolve a página ao tamanho grande; o efeito abaixo corta.
  const marca = chave + '|' + tela;
  const ultima = React.useRef(marca);
  let atual = cabem;
  if (ultima.current !== marca) { ultima.current = marca; atual = null; }
  React.useLayoutEffect(() => {
    if (atual !== cabem) setCabem(atual);
  });
  React.useLayoutEffect(() => {
    const el = quadroRef.current;
    if (!el || typeof window === 'undefined') return;
    const linhas = [...el.querySelectorAll('.mn-tabela tbody > tr')];
    if (!linhas.length) return;
    if (!linhas[0].getBoundingClientRect().height) return; // sem layout
    const rolador = el.closest('.mc-main');
    const rolou = rolador ? rolador.scrollTop : 0;
    const px = (n, p) => (n ? parseFloat(window.getComputedStyle(n)[p]) || 0 : 0);
    const cartao = el.closest('.pjs');
    const pag = el.querySelector(':scope > .best-pag');
    const pagMede = pag ? pag.getBoundingClientRect().height : 0;
    const pagH = pagMede ? pagMede + px(pag, 'marginTop') + px(pag, 'marginBottom') : TABELA_PAG_H;
    /* O PÉ DO CARTÃO (06/12/2026, usuário: "O menu de navegação na tela de
       celular não está no bottom do card, só aparece 5 itens por página").
       O cartão já tem a altura que cabe na janela (min-height --pg-cabe, que
       desconta a barra de baixo do celular). A conta pela janela descontava
       essa barra duas vezes — a altura dela e o padding-bottom do .mc-main,
       que existe para ela —, perdia uma linha e deixava o vão embaixo da
       paginação. Com piso no cartão, o limite é o pé dele; sem piso, a janela. */
    const piso = px(cartao, 'minHeight');
    const peCartao = px(cartao, 'paddingBottom') + px(cartao, 'borderBottomWidth');
    let limite;
    if (piso > 0) {
      limite = cartao.getBoundingClientRect().top + rolou + piso - peCartao - pagH;
    } else {
      const barra = document.querySelector('.mc-barra-inferior');
      const barraH = barra && window.getComputedStyle(barra).display !== 'none' ? barra.getBoundingClientRect().height : 0;
      limite = window.innerHeight - barraH - peCartao - px(rolador, 'paddingBottom') - pagH;
    }
    const fora = linhas.findIndex((tr) => tr.getBoundingClientRect().bottom + rolou > limite + 0.5);
    if (fora < 0) return;
    const n = Math.max(TABELA_MINIMO, fora);
    if (n < linhas.length && n !== cabem) setCabem(n);
  });
  return atual || TABELA_SEM_MEDIDA;
}

/* A PÁGINA DE COLUNAS (09/12/2026, usuário: "Eu quero que as tabelas de
   'Ambientação' e de 'Compêndio' sejam iguais as tabelas de 'Identificação,
   Habilidades, Combate'"). A página monta as listas de sempre (com as janelas,
   o editor e as permissões delas) fora da vista e dá a cada uma a SUA coluna
   por este contexto: { alvo, busca }. Dentro dele a tabela não se desenha —
   manda só os nomes, em ordem, para a coluna (QuadroDaColuna). As janelas
   zeram o contexto (SemColunaDaPagina), para a tabela de dentro delas seguir
   tabela. */
// Criado no primeiro uso: na carga do módulo o React global pode ainda não existir (testes).
let _colunaDaPagina = null;
function ctxColunaDaPagina() {
  if (!_colunaDaPagina && typeof React !== 'undefined' && React.createContext) _colunaDaPagina = React.createContext(null);
  return _colunaDaPagina;
}
function SemColunaDaPagina({ children }) {
  const C = ctxColunaDaPagina();
  return C ? <C.Provider value={null}>{children}</C.Provider> : children;
}
function QuadroDaColuna({ col, linhas = [], chaveDe, nomeDe, onAbrir, sel = null, apagadaDe = null, lang = 'pt' }) {
  const Quadro = (typeof QuadroDeLinhas === 'function' ? QuadroDeLinhas : (typeof window !== 'undefined' && window.QuadroDeLinhas)) || null;
  if (!col.alvo || !Quadro || typeof ReactDOM === 'undefined') return null;
  const termo = _normal(col.busca);
  const visiveis = (linhas || [])
    .map((l) => ({ l, chave: chaveDe(l), nome: String(nomeDe(l) == null ? '' : nomeDe(l)) }))
    .filter((x) => !termo || _normal(x.nome).includes(termo))
    .sort((a, b) => _compararTexto(a.nome, b.nome));
  const corpo = visiveis.length
    // Sem a linha acesa (09/12/2026, usuário: "quando eu clico, aparece uma cor de fundo").
    ? <Quadro className="is-coluna" rotuloLista={col.titulo} sel={null}
        linhas={visiveis.map((x) => ({ chave: x.chave, nome: x.nome, apagada: !!(apagadaDe && apagadaDe(x.l)) }))}
        onAbrir={(chave) => { if (onAbrir) onAbrir(chave); }} />
    : <p className="pc-lista-vazia">—</p>;
  return ReactDOM.createPortal(corpo, col.alvo);
}
function QuadroTabela(props) {
  const C = ctxColunaDaPagina();
  const col = C ? React.useContext(C) : null;
  return col ? <QuadroDaColuna col={col} {...props} /> : <QuadroTabelaInteira {...props} />;
}
function QuadroTabelaInteira({ linhas = [], grupo = null, chaveDe, nomeDe, cantoDe = null, grupoDe, colunasDe,
  onAbrir, sel = null, versao = null, lang = 'pt', rotuloNome = null, apagadaDe = null, semFolhas = false,
  antesDe = null, classeDe = null, ordemDada = false }) {
  const en = lang === 'en';
  const estaveis = useListaEstavel(linhas);
  const fns = React.useRef({});
  fns.current = { chaveDe, nomeDe, grupoDe, colunasDe };

  const [ordem, setOrdem] = React.useState({ col: ordemDada ? null : 'nome', sentido: 1 });
  const [folha, setFolha] = React.useState(1);
  const [ultima, setUltima] = React.useState(null);

  /* Grupo trocado na busca: a ordem volta ao nome e a folha à primeira. */
  const grupoAntes = React.useRef(grupo);
  if (grupoAntes.current !== grupo) { grupoAntes.current = grupo; if (ordem.col !== 'nome' || ordem.sentido !== 1) setOrdem({ col: 'nome', sentido: 1 }); }
  React.useEffect(() => { setFolha(1); }, [estaveis, grupo]);

  /* Sem grupo, a coluna Grupo entra primeiro — a não ser que a lista já tenha
     uma que diga o grupo (o Tipo da criatura, da magia). */
  const colunas = React.useMemo(() => {
    const doGrupo = fns.current.colunasDe ? fns.current.colunasDe(grupo, estaveis) : [];
    const lista = (!grupo && !doGrupo.some((c) => c.ehGrupo))
      ? [{ chave: '_grupo', rotulo: en ? 'Group' : 'Grupo', soSeVaria: true,
          valor: (l) => _gruposDaLinha(fns.current.grupoDe, l).join(', ') || null }, ...doGrupo]
      : doGrupo;
    return colunasVisiveis(lista, estaveis);
  }, [estaveis, grupo, versao, en]); // eslint-disable-line react-hooks/exhaustive-deps

  const colOrdem = ordem.col === 'nome' ? null : colunas.find((c) => c.chave === ordem.col) || null;
  const ordenadas = React.useMemo(
    () => (ordem.col == null ? estaveis : ordenarLinhas(estaveis, colOrdem ? colOrdem.valor : (l) => fns.current.nomeDe(l), colOrdem ? ordem.sentido : (ordem.col === 'nome' ? ordem.sentido : 1), (l) => fns.current.nomeDe(l))),
    [estaveis, colOrdem, ordem.col, ordem.sentido]);

  const quadro = React.useRef(null);
  const porFolha = useLinhasQueCabem(quadro, [estaveis.length, grupo || '', ordem.col, ordem.sentido, versao].join('|'));
  /* `semFolhas` (09/12/2026): a lista inteira, sem páginas — a janela que rola
     o próprio corpo (Dar item, padrão .modal-item-padrao). */
  const folhas = semFolhas ? 1 : Math.max(1, Math.ceil(ordenadas.length / porFolha));
  const naFolha = Math.min(folha, folhas);
  const visiveis = folhas > 1 ? ordenadas.slice((naFolha - 1) * porFolha, naFolha * porFolha) : ordenadas;

  const ordenarPor = (col) => {
    setOrdem((o) => ({ col, sentido: o.col === col ? -o.sentido : 1 }));
    setFolha(1);
  };
  /* `apagadaDe` (09/12/2026): a linha que não abre — o índice do Diário, que
     passou a desenhar esta tabela, tem a Mesa sem capítulo apagada. */
  const abrir = (chave, l) => { if (l && apagadaDe && apagadaDe(l)) return; setUltima(chave); if (onAbrir) onAbrir(chave); };

  const ordemAtiva = colOrdem ? ordem.col : (ordem.col == null ? null : 'nome');
  const sentidoAtivo = colOrdem || ordem.col === 'nome' ? ordem.sentido : 1;
  const ariaSort = (col) => (ordemAtiva === col ? (sentidoAtivo > 0 ? 'ascending' : 'descending') : undefined);
  const marcada = sel != null ? sel : ultima;
  const Paginas = (typeof BestPagination !== 'undefined' && BestPagination) || (typeof window !== 'undefined' && window.BestPagination) || null;

  if (!estaveis.length) return null;
  return (
    <div className="mn-tabela-quadro" ref={quadro}>
      <table className="mn-tabela">
        <caption className="mn-so-leitor">{grupo || (en ? 'All' : 'Todos')}</caption>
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
                className={[apagadaDe && apagadaDe(l) ? 'is-apagada' : '', classeDe ? classeDe(l) : ''].filter(Boolean).join(' ') || undefined}
                aria-disabled={apagadaDe && apagadaDe(l) ? 'true' : undefined}
                onClick={() => abrir(chave, l)}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(chave, l); }
                }}>
                <td className="mn-tabela-td-nome" data-col="nome">
                  {antesDe ? antesDe(l) : null}
                  <span className="mn-tabela-nome">{nomeDe(l)}</span>
                  {cantoDe ? cantoDe(l) : null}
                </td>
                {colunas.map((c) => {
                  const v = c.valor(l);
                  const semDado = _vazio(v);
                  const noCelular = c.noCelular != null ? c.noCelular : (c.tipo === 'n' ? c.rotulo : '');
                  return (
                    <td key={c.chave} data-col={c.chave} data-rotulo={noCelular || undefined}
                      /* is-grupo (09/12/2026): a coluna que diz o grupo — a nossa (_grupo) ou a
                         da lista (ehGrupo, o Tipo da criatura) —, que no celular fica na linha do nome. */
                      className={(c.tipo === 'lider' ? 'is-lider' : c.tipo === 'n' ? 'is-n' : 'is-texto') + (semDado ? ' is-vazia' : '')
                        + ((c.ehGrupo || c.chave === '_grupo') ? ' is-grupo' : '')}>
                      {semDado ? '—' : (c.mostra ? c.mostra(l, v) : v)}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      {Paginas && folhas > 1 && <Paginas page={naFolha} safePage={naFolha} totalPages={folhas} lang={lang} setPage={(p) => setFolha(typeof p === 'function' ? p(naFolha) : p)} />}
    </div>
  );
}

if (typeof window !== 'undefined') Object.assign(window, { QuadroTabela, ctxColunaDaPagina, SemColunaDaPagina, grupoNaBusca, linhaNoGrupo, gruposDaTabela, colunasVisiveis, ordenarLinhas });
