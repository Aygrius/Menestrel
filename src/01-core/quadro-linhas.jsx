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
function QuadroDeLinhas({ linhas = [], onAbrir, sel = null, wrapRef, className = '', rotuloLista }) {
  const comNumero = linhas.some((l) => l && l.numero != null && l.numero !== '');
  return (
    <div className={'mn-linhas' + (className ? ' ' + className : '')} ref={wrapRef} role="list" aria-label={rotuloLista}>
      {linhas.map((l) => {
        const classe = 'mn-linha' + ((sel != null && String(sel) === String(l.chave)) || l.acesa ? ' is-sel' : '')
          + (l.apagada ? ' is-apagada' : '') + (onAbrir ? ' is-clicavel' : '') + (l.classe ? ' ' + l.classe : '');
        const miolo = (
          <>
            {comNumero && (
              <span className="part-estagio mn-linha-num">
                {l.numero != null && l.numero !== '' && <>
                  {l.rotulo && <span className="part-estagio-rot">{l.rotulo}</span>}
                  <span className="part-estagio-n">{l.numero}</span>
                </>}
              </span>
            )}
            <span className="mn-linha-nome">{l.nome}</span>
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
/* A grade com quem desenha a casa: `render(item)` devolve a .mn-linha-casa
   (a Ambientação desenha a sua, CartaoDiario). */
function GradeDeGrupos({ itens, grupoDe, render, wrapRef, className = '' }) {
  return (
    <div className={'mn-grupos' + (className ? ' ' + className : '')} ref={wrapRef}>
      {gruposDosItens(itens, grupoDe).map(({ g, k, itens: doGrupo }) => (
        <section key={k} className="mn-grupo">
          {g ? <h3 className="pc-tabela-tit mn-grupo-tit">{g}</h3> : null}
          <div className="mn-linhas is-coluna" role="list" aria-label={g || undefined}>{doGrupo.map(render)}</div>
        </section>
      ))}
    </div>
  );
}
function QuadroPorGrupo({ linhas = [], grupoDe, onAbrir, sel = null, wrapRef, className = '' }) {
  return (
    <div className={'mn-grupos' + (className ? ' ' + className : '')} ref={wrapRef}>
      {gruposDosItens(linhas, grupoDe).map(({ g, k, itens }) => (
        <section key={k} className="mn-grupo">
          {g ? <h3 className="pc-tabela-tit mn-grupo-tit">{g}</h3> : null}
          <QuadroDeLinhas className="is-coluna" rotuloLista={g || undefined} linhas={itens} onAbrir={onAbrir} sel={sel} />
        </section>
      ))}
    </div>
  );
}

/* A ordem por grupo, para a página fatiar depois: o grupo na ordem dada
   (`ordem`, ex. Básica · Perdida · Ancestral) ou alfabética, e dentro dele a
   ordem que a lista já trazia. */
function ordenarPorGrupo(lista, grupoDe, ordem = null) {
  const pos = (g) => { if (!ordem) return 0; const i = ordem.indexOf(g); return i < 0 ? ordem.length : i; };
  return (lista || []).map((x, i) => ({ x, i, g: String(grupoDe(x) || '') }))
    .sort((a, b) => (pos(a.g) - pos(b.g)) || a.g.localeCompare(b.g, 'pt-BR') || (a.i - b.i))
    .map((o) => o.x);
}

if (typeof window !== 'undefined') Object.assign(window, { QuadroDeLinhas, QuadroPorGrupo, GradeDeGrupos, gruposDosItens, ordenarPorGrupo });
