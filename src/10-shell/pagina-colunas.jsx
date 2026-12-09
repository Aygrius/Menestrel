/* ============================================================
   pagina-colunas.jsx — Ambientação e Compêndio numa página só
   ============================================================
   Usuário, 09/12/2026: "Eu quero que as tabelas de 'Ambientação' e de
   'Compêndio' sejam iguais as tabelas de 'Identificação, Habilidades,
   Combate'. Ou seja, clicando em ambientação teremos as 6 colunas 'Reinos,
   Cidades, Locais, Pessoas, Entidades, Grupos'. E clicando em compêndio
   teremos 5 colunas 'Criaturas, Itens, Magias, Técnicas, Habilidades'."

   Cada coluna é o título (.pc-tabela-tit) e o quadro de linhas da Ficha, só
   com os nomes. A lista de cada tipo continua sendo a página de antes
   (LoreDaMesa, DiarioView, EntidadesView, ItensList…), montada FORA DA VISTA
   (.pg-colunas-fonte): é ela quem busca no banco, abre a janela, edita, guarda
   a permissão e atende o "Novo" (useNovoPedido). Pelo contexto ColunaDaPagina
   (01-core/quadro-tabela) a tabela dela não se desenha ali: manda os nomes
   para a coluna daqui. As janelas são fixas na tela (ModalShell) ou vão por
   portal (BestDetalheModal), então aparecem mesmo saindo de dentro da fonte.

   Props:
     colunas   [{ chave, titulo, el }]  el = a lista daquele tipo
     lang
   ============================================================ */
function PaginaDeColunas({ colunas = [], lang = 'pt' }) {
  const en = lang === 'en';
  const [busca, setBusca] = React.useState('');
  const alvos = React.useRef({});
  const [pronto, setPronto] = React.useState(false);
  React.useLayoutEffect(() => { setPronto(true); }, []);
  const Ctx = (typeof window !== 'undefined' && window.ctxColunaDaPagina && window.ctxColunaDaPagina()) || null;
  const { Input } = (typeof UI !== 'undefined' ? UI : (typeof window !== 'undefined' && window.UI) || {});
  // Um valor por coluna, estável entre os desenhos que não mudam nada.
  const valores = React.useMemo(() => Object.fromEntries(colunas.map((c) => [c.chave,
    { alvo: pronto ? (alvos.current[c.chave] || null) : null, busca, titulo: c.titulo }])),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [pronto, busca, colunas.map((c) => c.chave + ':' + c.titulo).join('|')]);
  return (
    <div className="pjs diario-pagina pg-colunas-pagina">
      <div className="diario-pagina-barra cartoes-barra">
        <div className="best-header-acoes">
          <div className="best-search">
            <i className="ti ti-eye busca-ic" aria-hidden="true" />
            {Input
              ? <Input type="search" placeholder={en ? 'Search' : 'Buscar'} value={busca} onChange={(e) => setBusca(e.target.value)} aria-label={en ? 'Search' : 'Buscar'} />
              : <input type="search" placeholder={en ? 'Search' : 'Buscar'} value={busca} onChange={(e) => setBusca(e.target.value)} aria-label={en ? 'Search' : 'Buscar'} />}
          </div>
        </div>
      </div>
      <div className={'pc-tabela pg-colunas pg-colunas--' + colunas.length}>
        {colunas.map((c) => (
          <section key={c.chave} className="pc-tabela-grupo" data-coluna={c.chave}>
            <h3 className="pc-tabela-tit">{c.titulo}</h3>
            <div className="pg-coluna-alvo" ref={(el) => { alvos.current[c.chave] = el; }} />
          </section>
        ))}
      </div>
      <div className="pg-colunas-fonte">
        {Ctx ? colunas.map((c) => <Ctx.Provider key={c.chave} value={valores[c.chave]}>{c.el}</Ctx.Provider>) : null}
      </div>
    </div>
  );
}

if (typeof window !== 'undefined') Object.assign(window, { PaginaDeColunas });
