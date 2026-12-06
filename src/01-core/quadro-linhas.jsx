/* ============================================================
   QUADRO-LINHAS — a tabela de linhas do sistema
   ============================================================
   "A tabela usada em 'nova batalha, novo treino, etc' com o nome das
    criaturas ou dos personagens ficou muito boa. Quero esse mesmo padrão
    substituindo os cards de compêndio, ambientação, identificação,
    habilidades, etc. [...] Teremos 6 colunas na página." (usuário, 03/12/2026)

   A linha é a da janela Nova batalha (.part-section-grid--cartoes, 12-batalha):
   um quadro de chão de célula com réguas finas entre as linhas, a casinha do
   número à esquerda (rótulo miúdo + algarismo, como "EST. 3") e o nome. Sem
   pintura: ela aparece na janela que o clique abre.

   Props:
     linhas   [{ chave, nome, rotulo?, numero?, canto?, apagada?, acesa?, classe?, titulo? }]
              (acesa: a marca dourada, como a escolhida — o que está valendo;
               attrs: atributos a mais no botão, como o data-casa da Ficha)
              (titulo: o que o leitor de tela ouve a mais, num texto escondido —
               sem `title` nativo; apagada: a linha não abre, aria-disabled)
     onAbrir  (chave) => void — sem ele, a linha é só leitura (div)
     sel      chave da linha escolhida (marca dourada)
     wrapRef  ref do quadro (as páginas que medem)
     className classes a mais no quadro
   Com alguma linha numerada, todas reservam a casinha, e os nomes alinham.
   ============================================================ */
/* `numeroADireita` (06/12/2026, usuário: 'Na aba "Habilidades" remova o texto
   "Tot." e coloque o número do total à direita. Igual é em "identificação"'):
   o número sai da pastilha à esquerda e vem depois do nome, encostado à
   direita, como o valor das linhas da Identificação. */
function QuadroDeLinhas({ linhas = [], onAbrir, sel = null, wrapRef, className = '', rotuloLista, numeroADireita = false }) {
  const comNumero = linhas.some((l) => l && l.numero != null && l.numero !== '');
  return (
    <div className={'mn-linhas' + (className ? ' ' + className : '')} ref={wrapRef} role="list" aria-label={rotuloLista}>
      {linhas.map((l) => {
        const classe = 'mn-linha' + ((sel != null && String(sel) === String(l.chave)) || l.acesa ? ' is-sel' : '')
          + (l.apagada ? ' is-apagada' : '') + (onAbrir ? ' is-clicavel' : '') + (l.classe ? ' ' + l.classe : '');
        const miolo = (
          <>
            {comNumero && !numeroADireita && (
              <span className="part-estagio mn-linha-num">
                {l.numero != null && l.numero !== '' && <>
                  {l.rotulo && <span className="part-estagio-rot">{l.rotulo}</span>}
                  <span className="part-estagio-n">{l.numero}</span>
                </>}
              </span>
            )}
            <span className="mn-linha-nome">{l.nome}</span>
            {numeroADireita && l.numero != null && l.numero !== '' && <span className="mn-linha-valor">{l.numero}</span>}
            {l.canto}
            {l.titulo && <span className="mn-linha-sr">{l.titulo}</span>}
          </>
        );
        return (
          <div className="mn-linha-casa" role="listitem" key={l.chave}>
            {onAbrir
              ? <button type="button" className={classe} {...(l.attrs || {})} aria-disabled={l.apagada ? 'true' : undefined}
                  onClick={() => { if (!l.apagada) onAbrir(l.chave); }}>{miolo}</button>
              : <div className={classe} {...(l.attrs || {})}>{miolo}</div>}
          </div>
        );
      })}
    </div>
  );
}

/* UMA COLUNA POR GRUPO (03/12/2026, usuário, corrigindo o pedido: "Eu quero 6
   colunas, uma para cada grupo, não para os itens. Ou seja, em habilidades, é
   uma coluna para profissional, uma para subterfúgio, etc."). A página é a
   grade de 6 (.mn-grupos); cada grupo é uma coluna com o título de cartão e o
   quadro de linhas embaixo, os itens um sob o outro. Mais de 6 grupos descem
   para a fileira de baixo.
   `linhas` já chegam na ordem dos grupos (ordenarPorGrupo); `grupoDe(l)` diz o
   grupo de cada uma. */
/* Os grupos, na ordem em que os itens chegam. Página sem grupo nenhum (Reinos,
   por exemplo: grupoDe devolve vazio para todos) reparte os itens em 6 colunas
   sem título, na ordem. */
function gruposDosItens(itens, grupoDe, semGrupo = '—') {
  const gs = (itens || []).map((x) => (grupoDe ? grupoDe(x) : null));
  if (!gs.some((g) => g != null && g !== '')) {
    const n = Math.ceil((itens || []).length / 6) || 1;
    return Array.from({ length: Math.ceil((itens || []).length / n) }, (_, i) =>
      ({ g: null, k: 'c' + i, itens: itens.slice(i * n, (i + 1) * n) }));
  }
  const grupos = [];
  (itens || []).forEach((x, i) => {
    const g = gs[i] || semGrupo;
    const ult = grupos[grupos.length - 1];
    if (ult && ult.g === g) ult.itens.push(x); else grupos.push({ g, k: g + ':' + grupos.length, itens: [x] });
  });
  return grupos;
}
/* QUANTOS COUBEREM, SEM BARRA DE ROLAGEM (03/12/2026, usuário: 'Em algumas
   páginas como em "ambientação", porque o tamanho da página está maior e
   usando barra de rolagem vertical? Nas páginas de compêndio também não
   precisa de barra de rolagem, pode usar mais de uma coluna'). Com uma coluna
   por grupo, o grupo grande (as pessoas de um reino, as criaturas de um tipo)
   virava uma coluna mais alta que a tela. Agora a grade mede a altura que tem
   até o pé da janela e enche as colunas de cima para baixo: o grupo que não
   cabe CONTINUA na coluna seguinte, com o título repetido; quando as colunas
   da folha acabam, começa a folha seguinte. A paginação é desta grade.
   O título de um grupo vale uma linha na conta. No celular (uma coluna), a
   folha é de 48 linhas e a página rola. */
const GRADE_LINHA = 46, GRADE_RESERVA = 96, GRADE_POR_FOLHA_CELULAR = 48;
/* `grupoPorColuna` (03/12/2026, usuário: 'Na página "Ambientação" as colunas
   devem estar separadas por grupo, como é em "Pessoas"'): grupo novo começa
   coluna nova — dois grupos pequenos não dividem a mesma coluna. O grupo que
   não cabe segue continuando na coluna seguinte, com o título repetido. */
function paginasDaGrade(itens, grupoDe, colunas, linhas, grupoPorColuna = false) {
  const temGrupo = (itens || []).some((x) => { const g = grupoDe ? grupoDe(x) : null; return g != null && g !== ''; });
  const folhas = [];
  let folha = [], coluna = null, usadas = 0, grupoAtual;
  const novaColuna = () => {
    if (folha.length >= colunas) { folhas.push(folha); folha = []; }
    coluna = []; folha.push(coluna); usadas = 0; grupoAtual = undefined;
  };
  novaColuna();
  (itens || []).forEach((x) => {
    const g = temGrupo ? ((grupoDe && grupoDe(x)) || '—') : null;
    const abreBloco = g !== grupoAtual || !coluna.length;
    const custo = 1 + (abreBloco && g ? 1 : 0);
    if ((usadas + custo > linhas && usadas > 0) || (grupoPorColuna && g && g !== grupoAtual && usadas > 0)) novaColuna();
    if (g !== grupoAtual || !coluna.length) {
      coluna.push({ g, itens: [], k: (g || '') + ':' + folhas.length + ':' + folha.length + ':' + coluna.length });
      grupoAtual = g; usadas += g ? 1 : 0;
    }
    coluna[coluna.length - 1].itens.push(x); usadas += 1;
  });
  if (folha.some((c) => c.length)) folhas.push(folha);
  return folhas.length ? folhas : [[[]]];
}
function useGradeQueCabe(ref) {
  const [medida, setMedida] = React.useState({ colunas: 6, linhas: 12 });
  React.useLayoutEffect(() => {
    const medir = () => {
      const el = ref.current;
      if (!el || typeof window === 'undefined') return;
      // "none" (sem CSS, nos testes) não é uma coluna: vale o padrão de 6.
      const tpl = window.getComputedStyle(el).gridTemplateColumns || '';
      const cols = (tpl && tpl !== 'none' ? tpl.split(' ').filter(Boolean).length : 0) || 6;
      /* NO CELULAR TAMBÉM CABE (03/12/2026, usuário: "A tela de compêndio, e
         outras telas com tabelas, precisam se ajustar ao tamanho do celular, isso
         quer dizer que o menu de navegação inferior deve aparecer sem uso de
         barra de rolagem vertical"). Era uma folha fixa de 48 linhas e a página
         rolava; agora a conta é a do computador, descontando a barra de baixo. */
      const rolador = el.closest('.mc-main');
      const topo = el.getBoundingClientRect().top + (rolador ? rolador.scrollTop : 0);
      const barra = document.querySelector('.mc-barra-inferior');
      const barraH = barra && window.getComputedStyle(barra).display !== 'none' ? barra.getBoundingClientRect().height : 0;
      const linhas = Math.max(4, Math.floor((window.innerHeight - topo - GRADE_RESERVA - barraH) / GRADE_LINHA));
      setMedida((m) => (m.colunas === cols && m.linhas === linhas ? m : { colunas: cols, linhas }));
    };
    medir();
    window.addEventListener('resize', medir);
    return () => window.removeEventListener('resize', medir);
  }, [ref]);
  return medida;
}
/* SEM TELA DESDE 05/12/2026 ("Troque pelo artifact."): o Compêndio passou à
   tabela (quadro-tabela.jsx) e a Ambientação ao índice (quadro-indice.jsx).
   GradeQueCabe, GradeDeGrupos, QuadroPorGrupo, paginasDaGrade e gruposDosItens
   ficaram sem quem os chame; seguem aqui até a limpeza ser decidida. O
   QuadroDeLinhas continua em uso (Nova batalha, páginas da Ficha, janelas do
   Inventário), e o ordenarPorGrupo, nas listas do Compêndio. */
/* A grade em si. `render(item)` desenha a casa (a Ambientação desenha a sua,
   CartaoDiario); sem ele, as linhas vão para o QuadroDeLinhas com `onAbrir`.
   `pagina`/`setPagina` vêm de quem lista (a busca volta à folha 1). */
function GradeQueCabe({ itens = [], grupoDe, render = null, onAbrir, sel = null, wrapRef, className = '',
  pagina = 1, setPagina = null, lang = 'pt', grupoPorColuna = false }) {
  const proprio = React.useRef(null);
  const ref = wrapRef || proprio;
  const { colunas, linhas } = useGradeQueCabe(ref);
  const folhas = paginasDaGrade(itens, grupoDe, colunas, linhas, grupoPorColuna);
  const total = folhas.length;
  const atual = Math.min(Math.max(1, pagina || 1), total);
  const [paginaLocal, setPaginaLocal] = React.useState(1);
  const pag = setPagina ? atual : Math.min(paginaLocal, total);
  const mudar = setPagina || setPaginaLocal;
  const Paginas = (typeof BestPagination !== 'undefined' && BestPagination) || (typeof window !== 'undefined' && window.BestPagination) || null;
  return (
    <>
      <div className={'mn-grupos mn-grupos--cabe' + (className ? ' ' + className : '')} ref={ref}>
        {(folhas[pag - 1] || []).map((coluna, ci) => (
          <div key={ci} className="mn-coluna">
            {coluna.map(({ g, k, itens: doBloco }) => (
              <section key={k} className="mn-grupo">
                {g ? <h3 className="pc-tabela-tit mn-grupo-tit">{g}</h3> : null}
                {render
                  ? <div className="mn-linhas is-coluna" role="list" aria-label={g || undefined}>{doBloco.map(render)}</div>
                  : <QuadroDeLinhas className="is-coluna" rotuloLista={g || undefined} linhas={doBloco} onAbrir={onAbrir} sel={sel} />}
              </section>
            ))}
          </div>
        ))}
      </div>
      {Paginas && total > 1 && <Paginas page={pag} safePage={pag} totalPages={total} setPage={mudar} lang={lang} />}
    </>
  );
}
/* Os nomes de antes, para quem já os chama: a mesma grade. */
function GradeDeGrupos(props) { return <GradeQueCabe {...props} />; }
function QuadroPorGrupo({ linhas = [], ...resto }) { return <GradeQueCabe itens={linhas} {...resto} />; }

/* A ordem por grupo, para a página fatiar depois: o grupo na ordem dada
   (`ordem`, ex. Básica · Perdida · Ancestral) ou alfabética, e dentro dele a
   ordem que a lista já trazia. */
function ordenarPorGrupo(lista, grupoDe, ordem = null) {
  const pos = (g) => { if (!ordem) return 0; const i = ordem.indexOf(g); return i < 0 ? ordem.length : i; };
  return (lista || []).map((x, i) => ({ x, i, g: String(grupoDe(x) || '') }))
    .sort((a, b) => (pos(a.g) - pos(b.g)) || a.g.localeCompare(b.g, 'pt-BR') || (a.i - b.i))
    .map((o) => o.x);
}

if (typeof window !== 'undefined') Object.assign(window, { QuadroDeLinhas, QuadroPorGrupo, GradeDeGrupos, GradeQueCabe, gruposDosItens, ordenarPorGrupo, paginasDaGrade });
