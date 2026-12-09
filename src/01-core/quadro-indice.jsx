/* ============================================================
   QUADRO-INDICE — o índice da Ambientação
   ============================================================
   "Troque pelo artifact." (usuário, 05/12/2026) — a proposta "Quadros que
   respondem à pergunta", seção "Ambientação: um índice que usa o cartão".

   NAS LISTAS DA AMBIENTAÇÃO este índice SUPERA as 6 colunas de 03/12/2026
   (GradeQueCabe com `grupoPorColuna`, 01-core/quadro-linhas.jsx): o usuário
   viu que a proposta desfazia aqueles pedidos (uma coluna por grupo, sem
   rolagem, páginas) e a escolheu. Reinos, cidades, pessoas e entidades são
   nomes para escolher, não números para comparar — por isso índice, e não a
   tabela do Compêndio (quadro-tabela.jsx).

   O que muda:
     · O TÍTULO DO GRUPO UMA VEZ, com a contagem à direita e a régua forte
       embaixo. Os grupos vêm em sequência na página (sem chips).
     · OS NOMES EM COLUNAS que se ajustam à largura do cartão (CSS:
       auto-fill) — cinco em 1440, duas no celular.
     · NOME INTEIRO: quebra em duas linhas, sem reticências.
     · UM DADO AO LADO, que ajuda a escolher. Sem dado, nada (nem travessão).
     · A VISIBILIDADE só em quem está oculto, por extenso, no lugar do dado.
     · A PÁGINA ROLA; folhas só quando a lista passa de 300 nomes.

   Props:
     linhas      [{ chave, nome, dado?, oculto?, canto?, apagada?, titulo? }]
                   dado     texto curto à direita do nome
                   oculto   true ("oculto da mesa") ou o texto que o diz
                   canto    nó entre o nome e o dado (a marca do diário do Jogador)
                   apagada  a linha não abre (aria-disabled)
                   titulo   o que o leitor de tela ouve a mais
                 já filtradas pela busca e pela permissão, na ordem do nome
     grupoDe     (l) => grupo; sem ele (ou vazio) a linha vai para o `titulo`
     ordemGrupos ordem dos grupos; os de fora vão depois, em ordem alfabética
     titulo      o título da lista sem grupo (Reinos) ou do grupo sem nome
     ultimo      o grupo que fecha a página, fora do alfabeto ("Sem reino")
     onAbrir     (chave) => void
     sel         chave da linha aberta
   ============================================================ */
const INDICE_POR_FOLHA = 300;

/* Os grupos e as suas linhas, na ordem pedida; dentro do grupo, a ordem em
   que as linhas chegaram. */
function gruposDoIndice(linhas, grupoDe, ordemGrupos, titulo, ultimo = null) {
  const mapa = new Map();
  (linhas || []).forEach((l) => {
    const g = grupoDe ? grupoDe(l) : null;
    const nome = g == null || String(g).trim() === '' ? (titulo || '') : String(g).trim();
    if (!mapa.has(nome)) mapa.set(nome, []);
    mapa.get(nome).push(l);
  });
  const ordem = ordemGrupos || [];
  const pos = (g) => { if (ultimo != null && g === ultimo) return ordem.length + 1; const i = ordem.indexOf(g); return i < 0 ? ordem.length : i; };
  return [...mapa.entries()].map(([nome, doGrupo]) => ({ nome, linhas: doGrupo }))
    .sort((a, b) => (pos(a.nome) - pos(b.nome)) || a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base', numeric: true }));
}

function QuadroIndice({ linhas = [], grupoDe = null, ordemGrupos = null, titulo = '', ultimo = null, onAbrir, sel = null, lang = 'pt', className = '', rotuloGrupo = null, colunas = null }) {
  const en = lang === 'en';
  const [folha, setFolha] = React.useState(1);
  const [ultima, setUltima] = React.useState(null);
  const quadro = React.useRef(null);

  /* A MESMA LISTA DO COMPÊNDIO (09/12/2026, usuário: "No compêndio e diário, a
     lista de entradas deve ser igual"). O índice passa a desenhar a tabela do
     Compêndio (QuadroTabela): Nome e Grupo, ordenáveis, a régua de cada linha.
     Desfaz, com o pedido de hoje, o índice de 05/12 ("Troque pelo artifact."):
     o grupo deixa de ser título e vira coluna, e o dado ao lado do nome sai —
     "Listas → Só nome e grupo" (padrão de janelas, 09/12). Ficam a marca do
     diário e o "oculto da mesa", ao lado do nome. O desenho antigo, abaixo,
     só serve sem o 01-core/quadro-tabela carregado. */
  const Tabela = (typeof QuadroTabela === 'function' && QuadroTabela) || (typeof window !== 'undefined' && window.QuadroTabela) || null;
  if (Tabela) {
    const textoOcultoT = (o) => (typeof o === 'string' ? o : o && o.texto ? o.texto : (en ? 'hidden from the table' : 'oculto da mesa'));
    /* EM ÍCONE, NÃO EM TEXTO (09/12/2026, usuário: 'Remova o texto "Oculto da
       mesa", etc. Use ícones.'): o olho fechado é "ninguém da mesa vê"; o olho
       com a conta ("1/4") é "só parte da mesa vê". O texto por extenso fica
       para o leitor de tela. */
    const iconeOculto = (o) => {
      const parcial = o && typeof o === 'object' && o.de != null;
      return (
        <span className={'mn-indice-dado is-oculto' + (parcial ? ' is-parcial' : '')}>
          <i className={'ti ' + (parcial ? 'ti-eye' : 'ti-eye-off')} aria-hidden="true" />
          {parcial ? <span className="mn-indice-oculto-n" aria-hidden="true">{o.veem}/{o.de}</span> : null}
          <span className="mn-so-leitor">{textoOcultoT(o)}</span>
        </span>
      );
    };
    return (
      <div className={'mn-indice mn-indice--tabela' + (className ? ' ' + className : '')}>
        <Tabela linhas={linhas} lang={lang} sel={sel} onAbrir={onAbrir}
          chaveDe={(l) => l.chave} nomeDe={(l) => l.nome}
          grupoDe={(l) => { const g = grupoDe ? grupoDe(l) : null; return g == null || String(g).trim() === '' ? null : String(g).trim(); }}
          /* O nome da coluna do grupo e colunas próprias (09/12/2026): Reino nas
             Cidades, Localização em Locais e Pessoas, Capital nos Reinos. */
          colunasDe={() => [
            ...(rotuloGrupo ? [{ chave: '_grupo', rotulo: rotuloGrupo, ehGrupo: true, soSeVaria: true,
              valor: (l) => { const g = grupoDe ? grupoDe(l) : null; return g == null || String(g).trim() === '' ? null : String(g).trim(); } }] : []),
            ...(colunas || []),
          ]}
          apagadaDe={(l) => !!l.apagada}
          cantoDe={(l) => (l.canto || l.oculto || l.titulo ? (
            <>
              {l.canto || null}
              {l.oculto ? iconeOculto(l.oculto) : null}
              {l.titulo ? <span className="mn-so-leitor">{l.titulo}</span> : null}
            </>
          ) : null)} />
      </div>
    );
  }
  const grupos = gruposDoIndice(linhas, grupoDe, ordemGrupos, titulo, ultimo);
  const total = grupos.reduce((n, g) => n + g.linhas.length, 0);
  if (!total) return null;

  /* Acima de 300 nomes a lista vira folhas, cortadas na sequência dos
     grupos: o grupo que não cabe continua na folha seguinte. O título diz
     sempre o total do grupo, não o que coube na folha. */
  const folhas = Math.max(1, Math.ceil(total / INDICE_POR_FOLHA));
  const naFolha = Math.min(folha, folhas);
  let aVista = grupos.map((g) => ({ ...g, total: g.linhas.length }));
  if (folhas > 1) {
    let pular = (naFolha - 1) * INDICE_POR_FOLHA, cabem = INDICE_POR_FOLHA;
    aVista = aVista.map((g) => {
      const depois = g.linhas.slice(pular, pular + cabem);
      pular = Math.max(0, pular - g.linhas.length);
      cabem -= depois.length;
      return { ...g, linhas: depois };
    }).filter((g) => g.linhas.length);
  }

  const abrir = (l) => {
    if (l.apagada) return;
    setUltima(l.chave);
    if (onAbrir) onAbrir(l.chave);
  };
  // Trocar de folha no pé da lista devolve o olho ao alto dela.
  const irParaFolha = (p) => {
    setFolha(typeof p === 'function' ? p(naFolha) : p);
    const el = quadro.current;
    if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'start' });
  };
  const marcada = sel != null ? sel : ultima;
  const Paginas = (typeof BestPagination !== 'undefined' && BestPagination) || (typeof window !== 'undefined' && window.BestPagination) || null;
  const numero = (n) => n.toLocaleString(en ? 'en-US' : 'pt-BR');
  const textoOculto = (o) => (typeof o === 'string' ? o : o && o.texto ? o.texto : (en ? 'hidden from the table' : 'oculto da mesa'));

  return (
    <div className={'mn-indice' + (className ? ' ' + className : '')} ref={quadro}>
      {aVista.map((g) => (
        <section key={g.nome} className="mn-indice-grupo">
          <h3 className="mn-indice-tit">
            <span className="mn-indice-tit-nome">{g.nome}</span>{' '}
            <span className="mn-indice-n">{numero(g.total)}</span>
          </h3>
          <ul className="mn-indice-lista" aria-label={g.nome || undefined}>
            {g.linhas.map((l) => {
              const escolhida = marcada != null && String(marcada) === String(l.chave);
              return (
                <li key={l.chave} className="mn-indice-casa">
                  <button type="button"
                    className={'mn-indice-linha' + (escolhida ? ' is-sel' : '') + (l.apagada ? ' is-apagada' : '')}
                    aria-current={escolhida ? 'true' : undefined}
                    aria-disabled={l.apagada ? 'true' : undefined}
                    onClick={() => abrir(l)}>
                    <span className="mn-indice-nome">{l.nome}</span>
                    {l.canto || null}
                    {l.oculto
                      ? <span className="mn-indice-dado is-oculto">{textoOculto(l.oculto)}</span>
                      : (l.dado != null && l.dado !== '' ? <span className="mn-indice-dado">{l.dado}</span> : null)}
                    {l.titulo && <span className="mn-so-leitor">{l.titulo}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {Paginas && folhas > 1 && <Paginas page={naFolha} safePage={naFolha} totalPages={folhas} lang={lang} setPage={irParaFolha} />}
    </div>
  );
}

if (typeof window !== 'undefined') Object.assign(window, { QuadroIndice, gruposDoIndice });
