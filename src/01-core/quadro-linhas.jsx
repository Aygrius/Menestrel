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

/* A ordem por grupo, para a página fatiar depois: o grupo na ordem dada
   (`ordem`, ex. Básica · Perdida · Ancestral) ou alfabética, e dentro dele a
   ordem que a lista já trazia. */
function ordenarPorGrupo(lista, grupoDe, ordem = null) {
  const pos = (g) => { if (!ordem) return 0; const i = ordem.indexOf(g); return i < 0 ? ordem.length : i; };
  return (lista || []).map((x, i) => ({ x, i, g: String(grupoDe(x) || '') }))
    .sort((a, b) => (pos(a.g) - pos(b.g)) || a.g.localeCompare(b.g, 'pt-BR') || (a.i - b.i))
    .map((o) => o.x);
}

if (typeof window !== 'undefined') Object.assign(window, { QuadroDeLinhas, ordenarPorGrupo });
