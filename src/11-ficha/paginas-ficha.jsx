/* ============================================================
   [11] AS PÁGINAS DE CASAS DA FICHA
   ============================================================
   Pedido do usuário (02/11/2026):
     "As páginas status, atividades, habilidades, magias, companheiros,
      amigos, vão abrir uma página igual 'inventário', com casas para
      selecionar o conteúdo, e mostrar os detalhes do conteúdo à direita, com
      os botões de ações em forma de leque. Dessa forma, não precisamos mais
      do menu 'itens', pois os itens estarão no menu 'inventário'."

   Era uma janela por botão do trilho (a lista e um segundo passo). Agora é a
   página do Inventário, da Loja e do Fabricar: a mesma grade de casas, o
   mesmo leque e o mesmo painel à direita. Um gesto só para tudo o que se
   escolhe numa lista.

   PaginaCasas é a moldura; cada página diz o que mora nas casas, o que o
   painel conta e quais ações o leque oferece. Nenhuma regra de jogo mora
   aqui: as páginas desenham e devolvem a intenção para a ficha, que é quem
   rola, evoca, aplica e grava.
   ============================================================ */

/* O ícone do grupo de habilidade, para a casa ter o que mostrar: habilidade
   não tem pintura. */
const ICONE_GRUPO_HAB = {
  'Profissional': 'ti-tools',
  'Subterfúgio': 'ti-spy',
  'Manobra': 'ti-run',
  'Influência': 'ti-message-circle',
  'Conhecimento': 'ti-book-2',
  'Geral': 'ti-star',
};

/* O NOME NO LUGAR DO ÍCONE (06/11/2026, usuário: "Na página habilidades,
   treinar, habilidades, técnicas, magias, eu quero o nome do item ao invés
   de um ícone, dentro do card"). Vale para Atividades, Habilidades, Técnicas
   e Magias — nenhuma delas tem pintura, e o glifo genérico (a mesma espada
   em toda técnica) não distinguia uma casa da outra. */
function NomeNaCasa({ nome }) {
  return <span className="pc-casa-nome" aria-hidden="true">{nome}</span>;
}

const semAcentoPagina = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/* ── PaginaCasas — a moldura comum ─────────────────────────────────────────
   casas: [{ id, nome, sub?, busca?, icone (nó), marca?, apagada?, acesa? }]
   acoesDe(casa) → as ações do leque ({ chave, icone, rotulo, cor?, texto?,
     desativado?, dica?, perigo? }); lista vazia = só leitura.
   onAcao(casa, chave) — a página resolve.
   painelDe(casa) → o corpo do painel (o cabeçalho é da moldura). */
function PaginaCasas({
  lang, casas, acoesDe, onAcao, painelDe, vazioTxt, escolhaTxt, buscaRotulo,
  painelRotulo, classe = '', selInicial = null,
  // O que a página diz no trilho de cima (os pontos de Técnicas e Magias).
  noTrilho = null,
  /* O que a página diz no TOPO DO PAINEL lateral, acima da casa escolhida
     (06/11/2026: os pontos saíram do trilho para cá). Na tela estreita, sem
     painel, vai para cima da grade. */
  noPainel = null,
  /* `grupoDe(casa)` (08/11/2026, usuário: "A ordem que as habilidades
     aparecem nas casas, deve ser por linha e por tipo, por exemplo,
     habilidades de profissão primeira linha"). Com ele, cada grupo começa
     numa LINHA NOVA da grade: o resto da linha do grupo anterior fica em
     casas vazias. As casas já chegam na ordem dos grupos. */
  grupoDe = null,
  /* Colunas fixas (29/11/2026): [[valor do grupoDe, título], …] — cada
     cartão é um grupo, mesmo vazio (Magias: Básica, Perdida, Ancestral). */
  colunas = null,
  colunaVaziaTxt = null,
  /* SEM A COLUNA VAZIA (06/12/2026, usuário: "Quando não houver técnica ou
     magia especializada, nem precisa mostrar a coluna"): a coluna fixa sem
     nenhuma casa (contando todas, não só as da busca) não aparece. */
  esconderColunasVazias = false,
  /* O MODO LISTA (28/11/2026, usuário: "As páginas atividades, habilidades,
     técnicas e magias vão ser metade card lateral direito com as informações do
     item selecionado, e à esquerda, duas colunas com a lista dos itens separados
     por grupo"). Em vez da grade de casas, a metade esquerda é uma lista em duas
     colunas, com o nome do grupo (grupoDe) abrindo cada bloco; a direita é o
     painel de sempre. O clique, o leque e o painel não mudam. */
  modo = 'casas',
  /* O RODAPÉ DO CARTÃO (02/12/2026, usuário: "Fora de combate, para usar uma
     habilidade, magia, etc, teremos um botão no card de visualização à direita
     no rodapé. Este botão irá abrir um modal para usar e selecionar o nível,
     etc. Não teremos mais o leque aqui."). `botoesDe(casa)` → [{ chave,
     rotulo, primario?, desativado?, dica? }]; `onBotao(casa, chave)`. Na tela
     estreita os mesmos botões vão no rodapé da janela da casa. */
  botoesDe = null,
  onBotao = null,
  /* DUAS COLUNAS POR TIPO (03/12/2026, usuário: 'As páginas "magias e
     técnicas", teremos duas colunas para cada tipo "básica, etc"'): o grupo
     ocupa `largura` colunas da grade de 6, e os itens se repartem nelas. */
  largura = 1,
  /* `abrirDireto(casa)` (03/12/2026): a página abre a SUA janela no lugar da
     janela da casa — a Magia abre a de evocar, que já tem tudo. */
  abrirDireto = null,
}) {
  const en = lang === 'en';
  const [busca, setBusca] = useState('');
  const [sel, setSel] = useState(selInicial);
  const [aberta, setAberta] = useState(null);   // id da janela (tela estreita)
  const [leque, setLeque] = useState(null);     // { id, ancora }
  const [tip, abrirTip, fecharTip, manterTip] = usePortalTooltip(60);
  const [setGridEl, grade] = (window.useGridDimensions || (() => [() => {}, { cols: 10 }]))();
  /* SEM O CARTÃO LATERAL (03/12/2026, usuário: "Ao clicar em uma magia,
     habilidade, etc, não vai mostrar o card lateral direito, vai abrir o modal
     com todas as informações"). Era o painel ao lado a partir de 1180px; agora
     toda largura segue o caminho da tela estreita: o clique abre a janela da
     casa (ou o leque, que tem "Detalhes"), com os botões no rodapé dela. */
  const larga = false;
  // A busca mora no trilho único da ficha, como a do Inventário.
  const alvoTrilho = (window.useAlvoPortal || (() => null))('fp-trilho-slot');
  const { Input } = (typeof UI !== 'undefined' ? UI : {});

  const q = semAcentoPagina(busca.trim());
  const visiveis = (casas || []).filter((c) => !q
    || semAcentoPagina(c.nome).includes(q) || (c.busca && semAcentoPagina(c.busca).includes(q)));

  const achar = (id) => (id == null ? null : (casas || []).find((c) => c.id === id) || null);
  const selC = achar(sel);
  const abertaC = achar(aberta);
  const lequeC = leque ? achar(leque.id) : null;
  const Leque = window.LequeDoItem || null;
  const Shell = (typeof ModalShell !== 'undefined' && ModalShell) || window.ModalShell || null;

  const COLS = grade.cols || 10;
  const slots = [];
  if (grupoDe) {
    let anterior;
    visiveis.forEach((c) => {
      const g = grupoDe(c);
      if (slots.length && g !== anterior) while (slots.length % COLS) slots.push(null);
      anterior = g;
      slots.push(c);
    });
  } else slots.push(...visiveis);
  const total = Math.max(grade.totalSlots || COLS * (window.LINHAS_BAU || 8), Math.ceil((slots.length + 1) / COLS) * COLS);

  const trilho = (
    <div className="cartoes-barra inv-trilho pc-barra">
      <div className="best-header-acoes">
        <div className="best-search">
          <i className="ti ti-eye busca-ic" aria-hidden="true" />
          {Input ? (
            <Input type="search" value={busca} onChange={(e) => setBusca(e.target.value)}
              placeholder={en ? 'Search' : 'Buscar'} aria-label={buscaRotulo} />
          ) : (
            <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)}
              placeholder={en ? 'Search' : 'Buscar'} aria-label={buscaRotulo} />
          )}
        </div>
      </div>
    </div>
  );

  const botoes = (c) => (c && botoesDe ? (botoesDe(c) || []).filter(Boolean) : []);
  const apertar = (c, b) => {
    if (b.desativado) return;
    setAberta(null);
    if (onBotao) onBotao(c, b.chave);
  };
  const botaoEl = (c, b, classe) => (
    <button key={b.chave} type="button" className={classe + (b.desativado ? ' is-desativado' : '')}
      aria-disabled={b.desativado ? 'true' : undefined}
      onClick={() => apertar(c, b)}
      onMouseEnter={b.dica ? (e) => abrirTip(e, { desc: b.dica }) : undefined}
      onMouseLeave={b.dica ? fecharTip : undefined}>
      {b.rotulo}
    </button>
  );

  const clicar = (c, ancora) => {
    fecharTip();
    // `false` devolvido: esta casa segue o caminho de sempre (Combate: a técnica, 09/12/2026).
    if (abrirDireto && abrirDireto(c) !== false) return;
    if (larga) setSel(c.id);
    const acoes = (acoesDe ? acoesDe(c) : []) || [];
    // Sem ação e com painel, o clique só escolhe; na tela estreita abre a janela.
    if (!acoes.length) { if (!larga) setAberta(c.id); return; }
    setLeque({ id: c.id, ancora });
  };

  return (
    <div className={'loja pc-pagina ' + classe + (modo === 'lista' ? ' pc-modo-lista' : '')}>
      {/* SEM BUSCA NO TRILHO (02/11/2026, usuário: "Remova o botão de buscar
          do trilho superior"): dentro da ficha o trilho é só a navegação. */}
      {!alvoTrilho && trilho}
      {noTrilho && (alvoTrilho && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal
        ? ReactDOM.createPortal(
          <div className="cartoes-barra inv-trilho"><div className="best-header-acoes">{noTrilho}</div></div>, alvoTrilho)
        : <div className="pc-trilho-solto">{noTrilho}</div>)}
      {noPainel && !larga && <div className="pc-painel-topo pc-painel-topo--solto">{noPainel}</div>}
      {/* No modo lista a tabela já diz o vazio (pc-lista-vazia): a frase saía duas vezes. */}
      {(casas || []).length === 0 && !larga && vazioTxt && modo !== 'lista' && <div className="loja-warn-empty"><span>{vazioTxt}</span></div>}
      <div className={'bau-corpo loja-bau pc-bau' + (larga ? ' bau-corpo--painel' : '') + (modo === 'lista' ? ' pc-bau--lista' : '')}>
        {lequeC && Leque && (
          <Leque
            acoes={[
              !larga && { chave: '__detalhes', icone: 'ti-article', rotulo: en ? 'Details' : 'Detalhes' },
              ...((acoesDe ? acoesDe(lequeC) : []) || []),
            ].filter(Boolean)}
            ancora={leque.ancora} rotulo={lequeC.nome}
            onClose={() => setLeque(null)}
            onEscolher={(a) => {
              setLeque(null);
              if (a.chave === '__detalhes') setAberta(lequeC.id);
              else if (onAcao) onAcao(lequeC, a.chave);
            }} />
        )}
        {modo === 'lista' ? (
          /* Duas camadas (28/11/2026, usuário: "Por que não está aparecendo todas as
             habilidades?"): colunas com altura limitada transbordam para o LADO,
             em colunas a mais que ficavam cortadas. A de fora rola na vertical; a
             de dentro só divide em duas colunas. */
          /* TRÊS CARTÕES COMO OS DA IDENTIFICAÇÃO (29/11/2026, usuário: "precisam
             ser mais parecidas com a página identificação, ou seja, um fundo mais
             claro em cada coluna. E com a mesma largura de coluna"). A lista se
             divide em três colunas de verdade — cada uma um cartão que rola por
             si — e o painel é o quarto: a grade de quatro da Identificação. A
             divisão equilibra as linhas (título conta uma); um grupo que passa
             do meio continua no cartão seguinte, com o título repetido. */
          /* A TABELA POR GRUPO (03/12/2026, usuário: "Quero esse mesmo padrão [a
             tabela da Nova batalha] substituindo os cards de [...] habilidades,
             etc. [...] Teremos 6 colunas na página" e, corrigindo: "Eu quero 6
             colunas, uma para cada grupo, não para os itens. Ou seja, em
             habilidades, é uma coluna para profissional, uma para subterfúgio,
             etc."). A página é uma grade de 6 colunas; cada grupo (grupoDe, ou
             as colunas fixas de Técnicas e Magias) é UMA coluna: o título e,
             embaixo, o quadro de linhas da Nova batalha (QuadroDeLinhas,
             01-core) com os itens empilhados — a casinha do número (marca) e o
             nome. A casa acesa leva a marca dourada. */
          <div className="pc-tabela">
            {(() => {
              const Quadro = (typeof QuadroDeLinhas === 'function' ? QuadroDeLinhas : window.QuadroDeLinhas);
              const grupos = colunas
                ? colunas
                  .filter(([v], i, todas) => !esconderColunasVazias
                    || (casas || []).some((c) => grupoDe && grupoDe(c) === v)
                    // Sem nada em coluna nenhuma, fica a primeira, para a página não sumir.
                    || (i === 0 && !todas.some(([w]) => (casas || []).some((c) => grupoDe && grupoDe(c) === w))))
                  .map(([v, rotulo]) => ({ g: rotulo, k: String(v), itens: visiveis.filter((c) => grupoDe && grupoDe(c) === v) }))
                : visiveis.reduce((acc, c) => {
                  const g = grupoDe ? (grupoDe(c) || '') : '';
                  const ult = acc[acc.length - 1];
                  if (ult && ult.g === g) ult.itens.push(c); else acc.push({ g, k: g || '_', itens: [c] });
                  return acc;
                }, []);
              if (!grupos.length) return vazioTxt ? <p className="pc-lista-vazia">{vazioTxt}</p> : null;
              return grupos.map(({ g, k, itens }) => (
                <section key={k} className={'pc-tabela-grupo' + (largura > 1 ? ' pc-tabela-grupo--' + largura : '')}>
                  {g && <h3 className="pc-tabela-tit">{g}</h3>}
                  {!itens.length
                    ? <p className="pc-lista-vazia">{colunaVaziaTxt || vazioTxt}</p>
                    : <Quadro className={largura > 1 ? 'is-colunas-' + largura : 'is-coluna'} rotuloLista={g || painelRotulo} sel={sel} numeroADireita
                        linhas={itens.map((c) => ({ chave: c.id, nome: c.nome, rotulo: c.rotulo || null,
                          numero: c.marca != null ? c.marca : null, apagada: false, acesa: !!c.acesa,
                          classe: c.apagada ? 'is-apagada is-bloqueada' : '', attrs: { 'data-casa': c.id } }))}
                        onAbrir={(id) => { const c = achar(id); if (c) clicar(c, null); }} />}
                </section>
              ));
            })()}
          </div>
        ) : (
        <div className="inv-grid-wrap">
          <div ref={setGridEl} className="inv-bag-grid inv-bag-grid--slots" style={{ gridTemplateColumns: `repeat(${COLS}, var(--inv-casa))` }}>
            {Array.from({ length: total }, (_, i) => {
              const c = slots[i];
              if (!c) return <span key={'g' + i} className="inv-slot-ghost" aria-hidden="true" />;
              return (
                <button key={c.id} type="button" data-casa={c.id}
                  className={'inv-card loja-casa pc-casa' + (sel === c.id ? ' is-sel' : '')
                    + (c.apagada ? ' is-apagada' : '') + (c.acesa ? ' is-acesa' : '')
                    + (leque && leque.id === c.id ? ' inv-card--leque' : '')}
                  aria-label={c.nome + (c.marca != null ? ' — ' + c.marca : '')}
                  aria-current={c.acesa ? 'true' : undefined}
                  aria-haspopup={acoesDe ? 'menu' : undefined}
                  onClick={(e) => clicar(c, e.currentTarget)}
                  onMouseEnter={(e) => abrirTip(e, { desc: c.nome })}
                  onMouseLeave={fecharTip}>
                  <span className="inv-card-ic pc-casa-ic">{c.icone}</span>
                  {c.marca != null && <span className="pc-casa-marca" aria-hidden="true">{c.marca}</span>}
                  {/* O que está valendo (status, atividade ligada, montaria,
                      pacto): um ponto de ouro no canto. */}
                  {c.acesa && <span className="pc-casa-ponto" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>
        )}
      </div>
      {abertaC && Shell && (
        <Shell title={abertaC.nome} lang={lang} size="md" extraClass="modal-detalhes modal-item-padrao modal-compendio" onClose={() => setAberta(null)}
          footerLeft={botoes(abertaC).some((b) => !b.primario)
            ? botoes(abertaC).filter((b) => !b.primario).map((b) => botaoEl(abertaC, b, 'btn-ghost btn-md')) : null}
          {...(() => {
            const p = botoes(abertaC).find((b) => b.primario);
            return p ? { onConfirm: () => apertar(abertaC, p), confirmLabel: p.rotulo, confirmDisabled: !!p.desativado } : {};
          })()}>
          {painelDe ? painelDe(abertaC) : null}
        </Shell>
      )}
      <PortalTooltip tip={tip} onEnter={manterTip} onLeave={fecharTip} />
    </div>
  );
}

/* ── SUBIR NÍVEL NO LEQUE (05/11/2026) ─────────────────────────────────────
   "Pode concluir o 'subir de nível' das magias, técnicas e habilidades"
   (usuário). A ficha decide a regra e manda `subir` pronto — rótulo com o
   nível novo e o custo, apagado com o porquê quando não dá. Aqui só vira a
   ação do leque, a mesma nas três páginas. null = quem olha não compra. */
// O mesmo Subir como botão do rodapé do cartão (02/12/2026).
function botaoSubir(subir, onSubir) {
  if (!subir || !onSubir) return null;
  /* "Evoluir" no botão; o rótulo inteiro (nível, horas, pontos) e o porquê
     do bloqueio no balão (09/12/2026, usuário). */
  return { chave: '__subir', rotulo: subir.curto || subir.rotulo, desativado: !!subir.desativado,
    dica: [subir.curto ? subir.rotulo : null, subir.dica].filter(Boolean).join(' — ') || null };
}
function acaoSubir(subir, onSubir) {
  if (!subir || !onSubir) return null;
  return {
    chave: '__subir', icone: subir.novo ? 'ti-school' : 'ti-arrow-big-up', rotulo: subir.rotulo,
    desativado: !!subir.desativado, dica: subir.dica ? { desc: subir.dica } : null,
  };
}

/* ── HABILIDADES ───────────────────────────────────────────────────────────
   O leque é a dificuldade: cinco discos de cor, os mesmos da janela antiga
   (ATALHO_DIFICULDADES). Escolher um rola o teste — não há segundo passo.
   Habilidade bloqueada (N sem compra) oferece o disco apagado com o porquê. */
function PaginaHabilidades({ lang, habilidades, onUsar = null, onSubir = null, pontos = null }) {
  const en = lang === 'en';
  const casas = (habilidades || []).map((h) => ({
    id: h.key, nome: h.nome, sub: h.grupo, busca: h.grupo, h,
    icone: <NomeNaCasa nome={h.nome} />,
    marca: h.total != null ? String(h.total) : null, rotulo: null,   // sem "Tot.": o número à direita, como na Identificação (06/12/2026, usuário)
    apagada: !!h.bloqueio,
  }));
  /* Por grupo, na ordem do jogo (Profissional na primeira linha), e por nome
     dentro dele — cada grupo na sua linha (grupoDe, 08/11/2026). Grupo fora
     da lista vai para o fim. */
  const ORDEM = window.GRUPOS_HABILIDADES_ORDEM || [];
  const posGrupo = (g) => { const i = ORDEM.indexOf(g); return i < 0 ? ORDEM.length : i; };
  casas.sort((a, b) => (posGrupo(a.h.grupo) - posGrupo(b.h.grupo))
    || String(a.h.grupo || '').localeCompare(String(b.h.grupo || ''), 'pt')
    || String(a.nome).localeCompare(String(b.nome), 'pt'));
  return (
    <PaginaCasas lang={lang} casas={casas} classe="pc-habilidades"
      /* UMA JANELA SÓ (03/12/2026, usuário: "adicione o seletor de dificuldade
         pois não precisamos de dois modais"): o clique na habilidade abre a
         janela de usar (AtalhosFicha), com a descrição, as aperfeiçoadas, a
         dificuldade e o Usar no centro — sem Total, Nível e Atributo. */
      abrirDireto={onUsar ? (c) => onUsar(c.h.key) : null} noTrilho={<SeloPontos compacto pontos={pontos} disponiveis={en ? 'Available' : 'Disponíveis'} rotulo={en ? 'Skill points' : 'Pontos de habilidade'} />} modo="lista" grupoDe={(c) => c.h.grupo}
      buscaRotulo={en ? 'Search skill' : 'Buscar habilidade'}
      painelRotulo={en ? 'Skill' : 'Habilidade'}
      vazioTxt={en ? 'No skills.' : 'Nenhuma habilidade.'}
      escolhaTxt={en ? 'Select a skill to see it here.' : 'Selecione uma habilidade para vê-la aqui.'}
      /* Sem leque (02/12/2026): Usar abre a janela da habilidade, que pede a
         dificuldade e rola; Subir fica ao lado, no rodapé do cartão. */
      botoesDe={(c) => [
        botaoSubir(c.h.subir, onSubir),
        onUsar && { chave: 'usar', rotulo: en ? 'Use' : 'Usar', primario: true,
          desativado: !!c.h.bloqueio, dica: c.h.bloqueio || null },
      ]}
      onBotao={(c, chave) => {
        if (chave === '__subir') { if (onSubir) onSubir(c.h.key); return; }
        if (onUsar) onUsar(c.h.key);
      }}
      painelDe={(c) => (
        <div className="mn-janela-corpo pc-corpo">
          {/* Roubado pelo Ritual de Sangue (07/11/2026): de quem e até quando. */}
          {c.h.roubado && <p className="mn-janela-frase mn-janela-nota pc-roubado"><i className="ti ti-droplet" aria-hidden="true" /> {c.h.roubado}</p>}
          {c.h.descricao && <p className="mn-janela-frase">{c.h.descricao}</p>}
          {c.h.restricao && <p className="mn-janela-frase mn-janela-nota">{c.h.restricao}</p>}
          {c.h.subir && c.h.subir.fila && <p className="mn-janela-frase mn-janela-nota">{c.h.subir.fila}</p>}
          {/* Duas colunas, como na magia (03/12/2026, usuário). */}
          <dl className="mn-janela-quadro pc-quadro-duas">
            <div className="mn-janela-linha"><dt>Total</dt><dd>{c.h.total}</dd></div>
            <div className="mn-janela-linha"><dt>{en ? 'Level' : 'Nível'}</dt><dd>{c.h.nivel || 0}</dd></div>
            {c.h.ajuste && <div className="mn-janela-linha is-texto"><dt>{en ? 'Attribute' : 'Atributo'}</dt><dd>{c.h.ajuste}</dd></div>}
            {/* Sem o Grupo (02/12/2026, usuário: "Remova 'grupo' do lado direito na
                visualização, pois já aparece abaixo do nome da habilidade"). */}
          </dl>
          {/* AS APERFEIÇOADAS NA JANELA DA HABILIDADE (03/12/2026, usuário:
              '"habilidades aperfeiçoadas" fica no card ao clicar na habilidade').
              Idioma, Religião, Arte e Sabedoria dizem o que já renderam; os
              idiomas de nascença levam "Nativo". Saíram da Identificação. */}
          {Array.isArray(c.h.aperfeicoadas) && (
            <section className="pc-aperf">
              <h4 className="mn-rotulo">{en ? 'Improved' : 'Aperfeiçoadas'}</h4>
              {c.h.aperfeicoadas.length === 0
                ? <p className="mn-janela-detalhe">{en ? 'None yet.' : 'Nenhuma ainda.'}</p>
                : (
                  <dl className="mn-janela-quadro">
                    {c.h.aperfeicoadas.map((a) => (
                      <div key={a.nome} className="mn-janela-linha is-texto">
                        <dt>{a.nome}</dt>
                        <dd>{a.nativo ? (en ? 'Native' : 'Nativo') : ''}</dd>
                      </div>
                    ))}
                  </dl>
                )}
            </section>
          )}
          {c.h.bloqueio && <p className="mn-janela-falta">{c.h.bloqueio}</p>}
        </div>
      )} />
  );
}

/* OS PONTOS NO TOPO DA PÁGINA (04/11/2026, usuário: "Quero, adicione os
   pontos"). Moravam nas colunas do antigo Conhecimento; agora são um selo no
   trilho de Técnicas e de Magias, com a mesma conta da janela Estudar e da
   RPC (a fila de treino já foi paga). Só se lê: não é botão. Os dois números
   no mesmo corpo e peso — só o tom muda. Gasto acima do total vira brasa. */
/* O SALDO, NÃO O GASTO (05/11/2026, usuário: "O formato deve ser 5/5, pois
   ele tem ainda 5 de 5 pontos. Isso serve para tudo."). O primeiro número é
   o que SOBRA para gastar — a mesma leitura da janela Estudar ("5 de 5"). */
/* NO PAINEL LATERAL, COM A CONTA (06/11/2026, usuário: "Ao invés disso,
   insira essa informação no card lateral de 'visualização de item' à
   direita. […] insira um texto explicando como ele chegou naquele número").
   Saiu do trilho: é a célula do passe — rótulo sobre o número — no topo do
   painel, e embaixo a frase de explicacaoDosPontos (01-core), que a ficha
   manda pronta em `pontos.explicacao`. */
/* SÓ O SALDO (07/11/2026, usuário: "Na visualização, remova 'Por estágio:
   1 de Mago + 4 de Intelecto = 5. […]'" e a frase das habilidades). A conta
   em palavras saiu das três páginas; o selo é rótulo sobre o número. */
/* O SELO DE PONTOS SAIU DAS PÁGINAS (17/11/2026, usuário: "Remova da página
   habilidades, técnicas, etc o texto Pontos de habilidade 0/14 porque ele vai
   aparecer na tela de aprender"). O saldo mora nas abas da janela Aprender
   (EstudarMagiaModal, 07-inventario). */

/* OS PONTOS VOLTAM AO CARTÃO DA DIREITA (29/11/2026, usuário: "Na página
   habilidades, técnicas, magias, etc mostre no card à direita a quantidade de
   pontos disponíveis para distribuir"). O selo de 06/11: rótulo sobre o
   número, "sobra/total" (05/11: "5/5, pois ele tem ainda 5 de 5 pontos"),
   os dois no mesmo corpo e peso, o total num tom abaixo. Gasto acima do total
   vira brasa. `pontos` = { total, gasto } (pontosDaPagina, ficha.jsx). */
function SeloPontos({ pontos, rotulo, disponiveis = 'Disponíveis', compacto = false }) {
  if (!pontos || !Number.isFinite(Number(pontos.total))) return null;
  const total = Number(pontos.total) || 0;
  const sobra = total - (Number(pontos.gasto) || 0);
  /* NO TRILHO DE CIMA (03/12/2026): sem o cartão lateral, o selo de título e
     linha abria um vão entre o trilho e as colunas ("tem um distanciamento
     entre o trilho e as colunas extra, arrume isso", usuário). Vira uma peça
     do trilho, só leitura: "Pontos 10/14", os dois números do mesmo tamanho,
     o total um tom abaixo; o nome inteiro fica para o leitor de tela. */
  if (compacto) return (
    <span className={'mc-acao is-leitura pc-pontos pc-pontos--trilho' + (sobra < 0 ? ' is-excedido' : '')}
      data-pontos={sobra + '/' + total} role="status">
      <span className="mc-acao-rotulo">{disponiveis === 'Available' ? 'Points' : 'Pontos'}</span>
      <span className="mn-linha-sr">{rotulo}</span>
      <span className="pc-pontos-num">{sobra}<i>/{total}</i></span>
    </span>
  );
  return (
    /* COM O TÍTULO E A LINHA DO ITEM ESCOLHIDO (29/11/2026, usuário: "a quantidade
       de pontos terá o título padrão e a linha, igual é quando seleciona um
       item"): o cabeçalho do painel (.loja-painel-cab) e uma linha do quadro. */
    <div className={'pc-pontos' + (sobra < 0 ? ' is-excedido' : '')} data-pontos={sobra + '/' + total}>
      <div className="loja-painel-cab pc-painel-cab"><div><h3 className="loja-painel-nome">{rotulo}</h3></div></div>
      <dl className="mn-janela-quadro">
        <div className="mn-janela-linha"><dt>{disponiveis}</dt><dd className="pc-pontos-num">{sobra}<i>/{total}</i></dd></div>
      </dl>
    </div>
  );
}

/* ── TÉCNICAS (04/11/2026) ─────────────────────────────────────────────────
   "Não precisamos mais das colunas habilidades, técnicas, magias, na aba
   Conhecimento. […] adicione a aba Técnicas." (usuário) Habilidades e Magias
   já eram páginas de casas; Técnicas entra no mesmo desenho. Só leitura:
   técnica se usa na batalha, então o leque não tem verbo — o clique escolhe
   e o painel conta o que ela é. */
/* O corpo da janela da técnica: da página Técnicas, hoje dentro de Combate (09/12/2026). */
function CorpoDaTecnica({ t, lang }) {
  const en = lang === 'en';
  const siglas = window.siglasDeArma || ((v) => v);
  const siglasArmadura = (v) => (v == null || v === '' ? null : String(v).split(',').map((s) => s.trim()).filter(Boolean)
    .map((s) => (/^[LMP]$/i.test(s) ? 'A' + s.toUpperCase() : s)).join(', '));
  const linhaTexto = (dt, dd) => (dd == null || dd === '' ? null : (
    <div className="mn-janela-linha is-texto"><dt>{dt}</dt><dd>{dd}</dd></div>
  ));
  return (
        <div className="mn-janela-corpo pc-corpo">
          {/* Roubado pelo Ritual de Sangue (07/11/2026): de quem e até quando. */}
          {t.roubado && <p className="mn-janela-frase mn-janela-nota pc-roubado"><i className="ti ti-droplet" aria-hidden="true" /> {t.roubado}</p>}
          {/* AS CARACTERÍSTICAS DO COMPÊNDIO (09/12/2026, usuário: "Ao abrir
              habilidade, magia, item, técnica no personagem, mostre as
              características. Padronização."): a mesma BestTecnicaFicha da janela
              do Compêndio, com o Total do personagem na primeira linha. O quadro
              de duas colunas abaixo fica só de reserva, sem o 09-bestiario. */}
          {t.cat && window.BestTecnicaFicha && window.BestLinha ? (
            <window.BestTecnicaFicha t={t.cat} lang={lang}
              linhasExtras={t.total != null ? <window.BestLinha rotulo="Total" valor={String(t.total)} /> : null} />
          ) : (<>
          {t.descricao && <p className="mn-janela-frase">{t.descricao}</p>}
          {/* O efeito saiu (01/12/2026): "todos os efeitos vão ser informados nos campos". */}
          {/* Duas colunas, como na magia (03/12/2026, usuário). */}
          <dl className="mn-janela-quadro pc-quadro-duas">
            {t.total != null && <div className="mn-janela-linha"><dt>Total</dt><dd>{t.total}</dd></div>}
            {/* Sem o Nível (01/12/2026, usuário: 'remova "nível", deixe só total'). */}
            {/* 01/12/2026, usuário: 'do lado direito não aparece "Grupo de
                armaduras". Altere o texto "Grupos de armas" para "Grupo de
                armas". Remova "Custo" e "Categoria".' */}
            {linhaTexto(en ? 'Use' : 'Uso', t.uso)}
            {/* Dificuldade, Alcance e Duração (01/12/2026, pedidos do usuário). */}
            {linhaTexto(en ? 'Difficulty' : 'Dificuldade', t.dificuldade)}
            {linhaTexto(en ? 'Range' : 'Alcance', t.alcance)}
            {/* Execução e Rodadas no lugar da Duração (01/12/2026). */}
            {linhaTexto(en ? 'Execution' : 'Execução', t.execucao)}
            {/* "Duração · 1 rodada" (03/12/2026, usuário), não "Rodadas · 1". */}
            {linhaTexto(en ? 'Duration' : 'Duração', (window.textoDeRodadas || ((v) => v))(t.rodadas, en))}
            {linhaTexto(en ? 'Targets' : 'Alvo', t.alvos ? String(t.alvos) : null   /* só o número (09/12/2026, usuário) */)}
            {linhaTexto(en ? 'Weapon group' : 'Grupo de armas', t.grupo_armas ? siglas(t.grupo_armas) : null)}
            {linhaTexto(en ? 'Armor group' : 'Grupo de armaduras', siglasArmadura(t.grupo_armaduras))}
            {/* As condições (01/12/2026): os ícones, verde ou roxo, com as rodadas. */}
            {window.temCondicoes && window.temCondicoes(t) && window.CondicoesLista
              && linhaTexto(en ? 'Conditions' : 'Condições', <window.CondicoesLista lista={window.condicoesDaTecnica(t)} max={3} semRodadas lang={lang} />)}
          </dl>
          </>)}
        </div>
  );
}

/* A JANELA DA TÉCNICA AVULSA (23/12/2026): a mesma janela que a página abre no
   clique, para a busca do Ctrl+K, que não passa pela página. */
function JanelaDaTecnica({ t, lang, onSubir = null, onClose }) {
  const [tip, abrirTip, fecharTip, manterTip] = usePortalTooltip(60);
  const Shell = (typeof ModalShell !== 'undefined' && ModalShell) || window.ModalShell || null;
  if (!t || !Shell) return null;
  const b = botaoSubir(t.subir, onSubir);
  return (
    <Shell title={t.nome} lang={lang} size="md" extraClass="modal-detalhes modal-item-padrao modal-compendio" onClose={onClose}
      footerLeft={b ? (
        <button type="button" className={'btn-ghost btn-md' + (b.desativado ? ' is-desativado' : '')}
          aria-disabled={b.desativado ? 'true' : undefined}
          onClick={() => { if (!b.desativado) onSubir(t.key); }}
          onMouseEnter={b.dica ? (e) => abrirTip(e, { desc: b.dica }) : undefined}
          onMouseLeave={b.dica ? fecharTip : undefined}>
          {b.rotulo}
        </button>
      ) : null}>
      <CorpoDaTecnica t={t} lang={lang} />
      <PortalTooltip tip={tip} onEnter={manterTip} onLeave={fecharTip} />
    </Shell>
  );
}

function PaginaTecnicas({ lang, tecnicas, pontos = null, onSubir = null }) {
  const en = lang === 'en';
  const siglas = window.siglasDeArma || ((v) => v);
  /* "L, M" → "AL, AM" (01/12/2026, usuário: "A sigla das armaduras, assim como
     das armas, será AL, AM, AP"). O banco segue com L/M/P; "Livre" fica. */
  const siglasArmadura = (v) => (v == null || v === '' ? null : String(v).split(',').map((s) => s.trim()).filter(Boolean)
    .map((s) => (/^[LMP]$/i.test(s) ? 'A' + s.toUpperCase() : s)).join(', '));
  const casas = (tecnicas || []).map((t) => {
    const especializada = t.tipo === 'Especializada';
    const categoria = especializada ? (en ? 'Specialized' : 'Especializada') : (en ? 'Basic' : 'Básica');
    return {
      id: t.key, nome: t.nome, t, categoria,
      sub: categoria, busca: categoria,
      icone: <NomeNaCasa nome={t.nome} />,
      marca: t.total != null ? String(t.total) : null, rotulo: null,   // sem "Tot.": o número à direita, como na Identificação (06/12/2026, usuário)
    };
  }).sort((a, b) => (a.t.tipo === 'Especializada') - (b.t.tipo === 'Especializada')
    || String(a.nome).localeCompare(String(b.nome), 'pt'));
  const linhaTexto = (dt, dd) => (dd == null || dd === '' ? null : (
    <div className="mn-janela-linha is-texto"><dt>{dt}</dt><dd>{dd}</dd></div>
  ));
  return (
    /* As três colunas (29/11/2026, usuário: "na página técnica, teremos as colunas
       Técnica Básica, Técnica Especializada e Técnica Especial"). O catálogo só
       tem Básica e Especializada; a Especial fica pronta, vazia até existir. */
    <PaginaCasas lang={lang} casas={casas} classe="pc-tecnicas" noTrilho={<SeloPontos compacto pontos={pontos} disponiveis={en ? 'Available' : 'Disponíveis'} rotulo={en ? 'Technique points' : 'Pontos de técnica'} />} modo="lista" largura={2} grupoDe={(c) => c.t.tipo || 'Básica'}
      colunas={[['Básica', en ? 'Basic Technique' : 'Técnica Básica'], ['Especializada', en ? 'Specialized Technique' : 'Técnica Especializada'], ['Especial', en ? 'Special Technique' : 'Técnica Especial']]}
      colunaVaziaTxt={en ? 'None.' : 'Nenhuma.'}
      esconderColunasVazias
      buscaRotulo={en ? 'Search technique' : 'Buscar técnica'}
      painelRotulo={en ? 'Technique' : 'Técnica'}
      vazioTxt={en ? 'No techniques learned.' : 'Nenhuma técnica aprendida.'}
      escolhaTxt={en ? 'Select a technique to see it here.' : 'Selecione uma técnica para vê-la aqui.'}
      /* O único verbo de técnica fora da batalha é subir (05/11/2026). */
      botoesDe={(c) => [botaoSubir(c.t.subir, onSubir)]}
      onBotao={(c, chave) => { if (chave === '__subir' && onSubir) onSubir(c.t.key); }}
      painelDe={(c) => <CorpoDaTecnica t={c.t} lang={lang} />} />
  );
}

/* O QUADRO DA MAGIA (03/12/2026): alcance, duração, forma, elemento, dano,
   área e condições — em DUAS COLUNAS (usuário: "Ao abrir o modal de uma magia,
   as informações 'alcance, duração, etc' vão ser mostradas em duas colunas").
   Desenhado aqui e na janela de evocar (AtalhosFicha), que agora é a única
   janela da magia ("Não precisamos de dois modais, o seletor de nível fica no
   mesmo modal"). A descrição fica com quem abre a janela. */
function tipoDasCriaturas(txt) {
  const tipos = String(txt || '').split(',').map((x) => x.trim().split(/\s+/)[0]).filter(Boolean);
  return [...new Set(tipos)].join(', ');
}
/* `nivelSel` (03/12/2026, usuário: "No modal de magia, a descrição do nível só
   vai aparecer ao selecionar qual nível quer usar"): a janela de evocar passa
   o nível escolhido, e só a linha dele aparece — nenhuma antes da escolha.
   Sem a prop (undefined), a lista dos níveis aprendidos, como antes. */
/* `soNivel` (09/12/2026): a janela de uso mostra as Características do
   Compêndio (BestMagiaFicha); daqui ela só quer as notas e a linha do nível. */
function QuadroDaMagia({ m, lang, nivelSel, soNivel = false }) {
  const en = lang === 'en';
  if (!m) return null;
  return (
    <>
          {/* Roubado pelo Ritual de Sangue (07/11/2026): de quem e até quando. */}
          {m.roubado && <p className="mn-janela-frase mn-janela-nota pc-roubado"><i className="ti ti-droplet" aria-hidden="true" /> {m.roubado}</p>}
          {/* Magia emprestada por item (06/11/2026): sem karma e sem subir. */}
          {m.item && (
            <p className="mn-janela-frase mn-janela-nota">
              {en ? `Granted by ${m.item} while it is in use. Casting spends no karma.`
                  : `Vem de ${m.item} enquanto ele estiver em uso. Evocar não gasta karma.`}
            </p>
          )}
          {!soNivel && <dl className="mn-janela-quadro pc-quadro-duas">
            {/* Evocação (03/12/2026, usuário: 'Falta adicionar "Evocação" nas características'). */}
            {m.evocacao && <div className="mn-janela-linha is-texto"><dt>{en ? 'Casting' : 'Evocação'}</dt><dd>{m.evocacao}</dd></div>}
            {m.alcance && <div className="mn-janela-linha is-texto"><dt>{en ? 'Range' : 'Alcance'}</dt><dd>{m.alcance}</dd></div>}
            {m.duracao && <div className="mn-janela-linha is-texto"><dt>{en ? 'Duration' : 'Duração'}</dt><dd>{m.duracao}</dd></div>}
            {/* A magia por campos (01/12/2026): Forma, Elemento, Dano e Área. */}
            {m.forma && <div className="mn-janela-linha is-texto"><dt>{en ? 'Form' : 'Forma'}</dt><dd>{m.forma}</dd></div>}
            {m.forma && m.elemento && window.textoDoElemento && <div className="mn-janela-linha is-texto"><dt>{en ? 'Element' : 'Elemento'}</dt><dd>{window.textoDoElemento(m.elemento)}</dd></div>}
            {/* Direta e Indireta, com o campo que afeta (02/12/2026). */}
            {window.temValorDaMagia && window.temValorDaMagia(m) && <div className="mn-janela-linha is-texto"><dt>{window.rotuloDoValorDireto(m, lang)}</dt><dd>{window.textoDoDanoDireto(m, lang)}</dd></div>}
            {window.textoDoAfeta && window.textoDoAfeta(m, lang) && <div className="mn-janela-linha is-texto"><dt>{en ? 'Affects' : 'Afeta'}</dt><dd>{window.textoDoAfeta(m, lang)}</dd></div>}
            {/* Só o tipo (03/12/2026, usuário: 'No campo "criatura" vamos dizer apenas o
                tipo "Enviado"'): "Enviado I, Enviado II…" vira "Enviado". */}
            {m.forma === 'Invocação' && m.criaturas_invocadas && <div className="mn-janela-linha is-texto"><dt>{en ? 'Creature' : 'Criatura'}</dt><dd>{tipoDasCriaturas(m.criaturas_invocadas)}</dd></div>}
            {m.forma === 'Direta' && Number(m.area) > 0 && <div className="mn-janela-linha is-texto"><dt>{en ? 'Area' : 'Área'}</dt><dd>{m.area + (en ? ' m' : ' metros')}</dd></div>}
            {/* As condições (01/12/2026). */}
            {window.temCondicoes && window.temCondicoes(m) && window.CondicoesLista && (
              <div className="mn-janela-linha is-texto"><dt>{en ? 'Conditions' : 'Condições'}</dt><dd><window.CondicoesLista lista={m.condicoes} semRodadas={!!m.forma} lang={lang} /></dd></div>
            )}
          </dl>}
          {!m.forma && !!(m.niveis || []).length && (nivelSel === undefined || nivelSel != null) && (
            <dl className="mn-janela-quadro pc-niveis">
              {m.niveis.filter((nv) => nivelSel === undefined || nv.n === nivelSel).map((nv) => (
                <div key={nv.n} className="mn-janela-linha is-texto">
                  <dt>{(en ? 'Level ' : 'Nível ') + nv.n}</dt>
                  <dd>{nv.titulo}{nv.titulo && nv.valor ? ' — ' : ''}{nv.valor}</dd>
                </div>
              ))}
            </dl>
          )}
    </>
  );
}

/* ── MAGIAS ────────────────────────────────────────────────────────────────
   Evocar pede nível e alvo, e essa escolha já tem casa: o segundo passo da
   janela dos atalhos (AtalhosFicha, aberta direto na magia). O leque só
   chama; o painel conta o que a magia é. */
function PaginaMagias({ lang, magias, onEvocar, pontos = null, onSubir = null }) {
  const en = lang === 'en';
  const casas = (magias || []).map((m) => ({
    // Sem o 'Nível N' embaixo do nome no painel (07/11/2026, usuário): a casa já diz.
    id: m.key, nome: m.nome, m,
    icone: <NomeNaCasa nome={m.nome} />,
    marca: m.nivel != null ? String(m.nivel) : null, rotulo: null,   // sem "Nív.", como em Habilidades (06/12/2026)
    // O grupo da magia na lista: a classe dela (Evocação, Ilusionismo…), ou a do item que a empresta.
    grupo: m.item ? (en ? 'From items' : 'De itens') : (m.classe || m.colegio || (en ? 'Spells' : 'Magias')),
  })).map((c) => ({ ...c, sub: c.grupo }))   // o grupo abaixo do nome no cartão (02/12/2026, usuário)
    .sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt'));
  return (
    /* As três colunas (29/11/2026, usuário: "Na página magia, teremos as colunas
       Magia Básica, Magia Perdida e Magia Ancestral"): o tipo do catálogo. A
       magia emprestada por item entra na coluna do tipo dela. */
    <PaginaCasas lang={lang} casas={casas} classe="pc-magias" noTrilho={<SeloPontos compacto pontos={pontos} disponiveis={en ? 'Available' : 'Disponíveis'} rotulo={en ? 'Spell points' : 'Pontos de magia'} />} modo="lista" largura={2} grupoDe={(c) => c.m.tipo || 'Básica'}
      abrirDireto={onEvocar ? (c) => onEvocar(c.m.key) : null}
      colunas={[['Básica', en ? 'Basic Spell' : 'Magia Básica'], ['Perdida', en ? 'Lost Spell' : 'Magia Perdida'], ['Ancestral', en ? 'Ancestral Spell' : 'Magia Ancestral']]}
      colunaVaziaTxt={en ? 'None.' : 'Nenhuma.'}
      esconderColunasVazias
      /* Só o saldo, sem a conta por extenso (07/11/2026, usuário: 'Remova o texto
         "Por estágio: 8 de Mago + 4 de Intelecto = 12..."'). */
      buscaRotulo={en ? 'Search spell' : 'Buscar magia'}
      painelRotulo={en ? 'Spell' : 'Magia'}
      /* Sem "Nenhuma magia aprendida." (03/12/2026, usuário): as colunas vazias
         já dizem "Nenhuma.". */
      vazioTxt={null}
      escolhaTxt={en ? 'Select a spell to see it here.' : 'Selecione uma magia para vê-la aqui.'}
      /* Sem leque (02/12/2026): Usar abre a janela de evocar (nível, alvo e
         karma); Subir fica ao lado, no rodapé do cartão. */
      botoesDe={(c) => [
        botaoSubir(c.m.subir, onSubir),
        onEvocar && { chave: 'evocar', rotulo: en ? 'Use' : 'Usar', primario: true },
      ]}
      onBotao={(c, chave) => {
        if (chave === '__subir') { if (onSubir) onSubir(c.m.key); return; }
        if (onEvocar) onEvocar(c.m.key);
      }}
      painelDe={(c) => (
        <div className="mn-janela-corpo pc-corpo">
          {c.m.descricao && <p className="mn-janela-frase">{c.m.descricao}</p>}
          <QuadroDaMagia m={c.m} lang={lang} />
        </div>
      )} />
  );
}

/* ── COMBATE ───────────────────────────────────────────────────────────────
   TÉCNICAS E MAGIAS NUMA PÁGINA SÓ (09/12/2026, usuário: "Vamos transformar
   as páginas 'Técnicas' e 'Magias' em uma página chamada 'Combate'. Teremos 6
   colunas nessa página, 3 para técnicas sem especificar o tipo delas e 3 para
   magias sem especificar o tipo delas"). Dois blocos — Técnicas e Magias —
   que ocupam três das 6 colunas cada, os itens por nome repartidos nas três.
   O clique, os botões e as janelas são os de cada página antiga. */
function PaginaCombate({ lang, tecnicas, magias, onEvocar = null, onSubir = null }) {
  const en = lang === 'en';
  const porNome = (a, b) => String(a.nome).localeCompare(String(b.nome), 'pt');
  const casas = [
    ...(tecnicas || []).map((t) => ({ id: 't:' + t.key, tipo: 'tecnica', nome: t.nome, t,
      icone: <NomeNaCasa nome={t.nome} />, marca: t.total != null ? String(t.total) : null, rotulo: null })).sort(porNome),
    ...(magias || []).map((m) => ({ id: 'm:' + m.key, tipo: 'magia', nome: m.nome, m,
      icone: <NomeNaCasa nome={m.nome} />, marca: m.nivel != null ? String(m.nivel) : null, rotulo: null })).sort(porNome),
  ];
  return (
    <PaginaCasas lang={lang} casas={casas} classe="pc-combate" modo="lista" largura={3} grupoDe={(c) => c.tipo}
      colunas={[['tecnica', en ? 'Techniques' : 'Técnicas'], ['magia', en ? 'Spells' : 'Magias']]}
      colunaVaziaTxt={en ? 'None.' : 'Nenhuma.'}
      buscaRotulo={en ? 'Search' : 'Buscar'}
      painelRotulo={en ? 'Combat' : 'Combate'}
      vazioTxt={null}
      escolhaTxt={en ? 'Select a technique or spell to see it here.' : 'Selecione uma técnica ou magia para vê-la aqui.'}
      /* A magia abre a janela de evocar, como na página Magias; a técnica, a dela. */
      abrirDireto={onEvocar ? (c) => { if (c.tipo === 'magia') { onEvocar(c.m.key); return true; } return false; } : null}
      botoesDe={(c) => (c.tipo === 'magia'
        ? [botaoSubir(c.m.subir, onSubir), onEvocar && { chave: 'evocar', rotulo: en ? 'Use' : 'Usar', primario: true }]
        : [botaoSubir(c.t.subir, onSubir)])}
      onBotao={(c, chave) => {
        if (chave === '__subir') { if (onSubir) onSubir(c.tipo, c.tipo === 'magia' ? c.m.key : c.t.key); return; }
        if (c.tipo === 'magia' && onEvocar) onEvocar(c.m.key);
      }}
      painelDe={(c) => (c.tipo === 'magia' ? (
        <div className="mn-janela-corpo pc-corpo">
          {c.m.descricao && <p className="mn-janela-frase">{c.m.descricao}</p>}
          <QuadroDaMagia m={c.m} lang={lang} />
        </div>
      ) : <CorpoDaTecnica t={c.t} lang={lang} />)} />
  );
}

/* ── STATUS ────────────────────────────────────────────────────────────────
   Todos os status que o Mestre aplica, e os que estão valendo acesos. Só o
   Mestre age (é a regra das barras de vitalidade): aplicar abre o prazo
   (StatusPrazoModal, pela ficha); remover tira na hora. */
function PaginaStatus({ lang, lista, dataJogo, podeEditar, onAplicar, onRemover }) {
  const en = lang === 'en';
  const TIPOS = window.STATUS_MESTRE_TIPOS || [];
  const tb = ((typeof COPY !== 'undefined' ? COPY[lang] : null) || {}).batalha || {};
  const vigentes = window.statusVigentes ? window.statusVigentes(lista, dataJogo) : (lista || []);
  const tipoDe = window.tipoDoStatus || ((st) => st && st.tipo);
  const fmt = window.formatarDataFantasy || ((d) => d);
  const casas = TIPOS.map((t) => {
    const vig = vigentes.find((st) => tipoDe(st) === t.tipo) || null;
    // A condição valendo sai no ícone dela, verde ou roxo pelo valor (01/12/2026).
    const IconeC = window.CondicaoIcone;
    const valorVig = vig && Number(vig.valor);
    return {
      id: t.tipo, nome: t.nome ? (en ? t.nome.en : t.nome.pt) : (tb[t.chaveCopy] || t.chaveCopy), t, vig,
      sub: vig ? (en ? 'In effect' : 'Valendo') + (valorVig ? ' · ' + (valorVig > 0 ? '+' : '−') + Math.abs(valorVig) : '') : null,
      icone: vig && valorVig && IconeC
        ? <IconeC c={{ chave: t.tipo, valor: valorVig }} lang={lang} valorVisivel={false} />
        : <i className={'ti ' + t.ic} aria-hidden="true" />,
      acesa: !!vig,
    };
  });
  return (
    <PaginaCasas lang={lang} casas={casas} classe="pc-status"
      buscaRotulo={en ? 'Search status' : 'Buscar status'}
      painelRotulo="Status"
      vazioTxt={en ? 'No status.' : 'Nenhum status.'}
      escolhaTxt={en ? 'Select a status to see it here.' : 'Selecione um status para vê-lo aqui.'}
      acoesDe={(c) => (!podeEditar ? [] : c.vig
        ? [{ chave: 'remover', icone: 'ti-x', rotulo: en ? 'Remove' : 'Remover', perigo: true }]
        : [{ chave: 'aplicar', icone: 'ti-plus', rotulo: en ? 'Apply' : 'Aplicar' }])}
      onAcao={(c, chave) => {
        if (chave === 'aplicar' && onAplicar) onAplicar(c.t);
        if (chave === 'remover' && onRemover && c.vig) onRemover(c.vig.id);
      }}
      painelDe={(c) => (
        <div className="mn-janela-corpo pc-corpo">
          <dl className="mn-janela-quadro">
            <div className="mn-janela-linha is-texto">
              <dt>{en ? 'State' : 'Situação'}</dt>
              <dd>{c.vig ? (en ? 'In effect' : 'Valendo') : (en ? 'Not applied' : 'Não aplicado')}</dd>
            </div>
            {c.vig && c.vig.vence_em && (
              <div className="mn-janela-linha is-texto"><dt>{en ? 'Until' : 'Até'}</dt><dd>{fmt(c.vig.vence_em, lang)}</dd></div>
            )}
          </dl>
        </div>
      )} />
  );
}

/* ── A BANCADA DE FABRICAR, NO MODAL (29/11/2026) ──────────────────────────
   "Ao abrir 'fabricar', continuará sendo um modal com as receitas. Não vai
   existir mais a página com colunas." (usuário) A página de Atividades saiu;
   o que ela tinha de Fabricar mora aqui e é desenhado DENTRO do modal da
   atividade (FichaAtividadesMenu, ficha.jsx), abaixo da explicação.

   A regra de 02/11/2026 segue: "ao clicar na atividade fabricar, ao lado deve
   aparecer as receitas que o personagem sabe, e escolher uma para iniciar a
   atividade. Não será possível iniciar a atividade sem selecionar a
   receita." Só as aprendidas, sem ataque natural nem receita sem item no
   catálogo. A escolha é controlada por quem abre (o rodapé do modal precisa
   dela para o botão Fabricar), e `bancadaDoPersonagem` diz o que fabrica e
   por que não. */
/* SEM RECEITA APRENDIDA (30/12/2026, usuário: 'Remova completamente o sistema
   de "receitas"'): a lista do modal é a do OFÍCIO — o que as habilidades do
   personagem deixam tentar. O resto, e a cadeia inteira, estão na página
   Confecção. */
function bancadaDoPersonagem({ receitas, catalogoBySlug = {}, itens, pjHabilidades, en }, receitaSel) {
  const natural = window.ehAtaqueNatural || (() => false);
  const testes = window.testesDaReceita || ((r) => [r.habilidade_key]);
  const temHab = window.temAHabilidade || (() => false);
  const podeFab = window.podeFabricar || (() => ({ ok: false }));
  const minhas = (receitas || [])
    .filter((r) => testes(r).every((h) => temHab(pjHabilidades, h)))
    .map((r) => ({ r, cat: catalogoBySlug[r.resultado_slug] }))
    .filter((x) => x.cat && !natural(x.cat))
    .map((x) => ({ ...x, estado: podeFab(x.r, itens, pjHabilidades) }))
    .sort((a, b) => String(a.cat.nome).localeCompare(String(b.cat.nome), 'pt-BR'));
  const escolhida = minhas.find((x) => x.r.resultado_slug === receitaSel) || null;
  const motivoLabel = (estado) => {
    if (!estado || estado.ok) return null;
    if (estado.motivo === 'sem_habilidade') return en ? 'You lack the required skill.' : 'Falta a habilidade exigida.';
    if (estado.motivo === 'sem_material') return en ? 'Not enough materials.' : 'Material insuficiente.';
    return en ? 'This cannot be crafted.' : 'Isto não se fabrica.';
  };
  // Por que não fabrica: sem receita escolhida, ou a escolhida não dá.
  const trava = !escolhida
    ? (minhas.length ? (en ? 'Choose a recipe first.' : 'Escolha uma receita primeiro.')
                     : (en ? 'No crafting skill yet.' : 'Nenhuma habilidade de ofício.'))
    : motivoLabel(escolhida.estado);
  return { minhas, escolhida, trava, motivoLabel };
}

function BancadaReceitas({
  lang, receitas, catalogoBySlug = {}, itens, pjHabilidades, habsByKey,
  receitaSel, onSel, resultado, contraSel = null, onContra = null,
}) {
  const en = lang === 'en';
  const Corpo = window.ReceitaCorpo || null;
  const { minhas, escolhida, motivoLabel } = bancadaDoPersonagem(
    { receitas, catalogoBySlug, itens, pjHabilidades, en }, receitaSel);
  const nomeDaHab = (key) => { const h = (habsByKey || {})[key]; return (h && h.nome) || key; };
  const nomeDoMaterial = (slug) => { const c = catalogoBySlug[slug]; return (c && c.nome) || slug; };
  const difLabel = (cod) => {
    const d = (window.RESULTADOS_ACAO || []).find((x) => x.codigo === cod);
    return d ? (en ? d.en : d.pt) : cod;
  };
  return (
    <>
      {resultado && (
        <div className={'loja-feedback' + (resultado.sucesso ? '' : ' loja-feedback--erro')} role="status">
          {resultado.sucesso
            ? (en ? `${resultado.nome} is on the workbench.` : `${resultado.nome} está na bancada.`)
            /* Recusada (ok: false) não gastou nada — o material de agora não dava,
               ou a gravação não foi (14/11/2026, auditoria item 30). Só o teste que
               falhou é que perde o material. */
            : resultado.ok === false
              ? `${resultado.nome}: ${['sem_material', 'sem_habilidade'].includes(resultado.motivo)
                ? motivoLabel(resultado) : (resultado.motivo || (en ? 'not saved.' : 'não gravou.'))}`
              : (en ? `${resultado.nome} failed: the materials are gone.` : `${resultado.nome} falhou: o material foi perdido.`)}
        </div>
      )}
      <section className="mn-janela-escolha pc-receitas">
        <h4 className="mn-rotulo">{en ? 'Recipe' : 'Receita'}</h4>
        {minhas.length === 0 ? (
          <p className="mn-janela-detalhe">
            {en ? 'None of your skills crafts anything yet. The Crafting page shows what each item asks for.'
                : 'Nenhuma habilidade sua fabrica algo ainda. A página Confecção mostra o que cada item pede.'}
          </p>
        ) : (
          <div className="mn-janela-pilulas" role="radiogroup" aria-label={en ? 'Recipe' : 'Receita'}>
            {minhas.map((x) => (
              <button key={x.r.resultado_slug} type="button" role="radio"
                className={'mn-janela-pilula' + (x.estado.ok ? '' : ' is-apagada')}
                data-receita={x.r.resultado_slug}
                aria-checked={receitaSel === x.r.resultado_slug}
                aria-pressed={receitaSel === x.r.resultado_slug}
                onClick={() => onSel && onSel(x.r.resultado_slug)}>
                {x.cat.nome}
              </button>
            ))}
          </div>
        )}
      </section>
      {/* O MATERIAL DA PEÇA (30/12/2026): só aparece quando o personagem tem
          material de alguma classe em quantidade para esta receita. */}
      {escolhida && onContra && (() => {
        const classes = (window.classesDaReceita || (() => []))(escolhida.r, itens);
        if (!classes.length) return null;
        const nome = window.nomeContraTipo || ((c) => c);
        return (
          <section className="mn-janela-escolha pc-receitas pc-receita-material">
            <h4 className="mn-rotulo">Material</h4>
            <div className="mn-janela-pilulas" role="radiogroup" aria-label="Material">
              {[null].concat(classes).map((c) => {
                const on = (classes.includes(contraSel) ? contraSel : null) === c;
                return (
                  <button key={c || 'comum'} type="button" role="radio" className="mn-janela-pilula"
                    aria-checked={on} aria-pressed={on} onClick={() => onContra(c)}>
                    {c ? (en ? 'Against ' : 'Contra ') + nome(c, en) : (en ? 'Common' : 'Comum')}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })()}
      {escolhida && Corpo && (
        <Corpo receita={escolhida.r} cat={escolhida.cat} estado={escolhida.estado} itens={itens}
          catalogoBySlug={catalogoBySlug} nomeDaHab={nomeDaHab} nomeDoMaterial={nomeDoMaterial}
          difLabel={difLabel} motivoLabel={motivoLabel} lang={lang} emPainel />
      )}
    </>
  );
}

/* ── COMPANHEIROS ──────────────────────────────────────────────────────────
   Uma casa por bicho, com a pintura do item. O leque abre as páginas dele —
   a ficha, a identificação, o conhecimento e o inventário —, que continuam
   sendo as de antes (FichaAnimaisView). */
function PaginaCompanheiros({ lang, animais, onAbrir }) {
  const en = lang === 'en';
  const Icone = window.ItemIcone || null;
  const icone = (cat) => (window.invItemIcon || (() => 'ti-paw'))(cat);
  const casas = (animais || []).map((x) => ({
    id: x.instancia.instanceId, nome: x.nome, sub: x.raca, busca: x.raca, x,
    icone: Icone && x.cat ? <Icone cat={x.cat} icon={icone(x.cat)} /> : <i className="ti ti-paw" aria-hidden="true" />,
    acesa: !!x.instancia.montado,
  }));
  const temElo = window.temElo || (() => false);
  return (
    <PaginaCasas lang={lang} casas={casas} classe="pc-companheiros"
      buscaRotulo={en ? 'Search companion' : 'Buscar companheiro'}
      painelRotulo={en ? 'Companion' : 'Companheiro'}
      vazioTxt={en ? 'No companions.' : 'Nenhum companheiro.'}
      escolhaTxt={en ? 'Select a companion to see it here.' : 'Selecione um companheiro para vê-lo aqui.'}
      acoesDe={() => [
        { chave: 'ficha', icone: 'ti-id', rotulo: en ? 'Sheet' : 'Ficha' },
        { chave: 'info', icone: 'ti-user', rotulo: en ? 'Identity' : 'Identificação' },
        { chave: 'conhecimento', icone: 'ti-book-2', rotulo: en ? 'Knowledge' : 'Conhecimento' },
        { chave: 'inventario', icone: 'ti-briefcase-2', rotulo: en ? 'Inventory' : 'Inventário' },
      ]}
      onAcao={(c, chave) => onAbrir && onAbrir(c.id, chave)}
      painelDe={(c) => (
        <div className="mn-janela-corpo pc-corpo">
          {c.x.cat && c.x.cat.descricao && <p className="mn-janela-frase">{c.x.cat.descricao}</p>}
          <dl className="mn-janela-quadro">
            <div className="mn-janela-linha is-texto"><dt>{en ? 'Breed' : 'Raça'}</dt><dd>{c.x.raca}</dd></div>
            <div className="mn-janela-linha is-texto"><dt>{en ? 'Mounted' : 'Montado'}</dt><dd>{c.x.instancia.montado ? (en ? 'Yes' : 'Sim') : (en ? 'No' : 'Não')}</dd></div>
            {temElo(c.x.instancia) && <div className="mn-janela-linha is-texto"><dt>{en ? 'Bond' : 'Elo'}</dt><dd>{en ? 'Permanent' : 'Permanente'}</dd></div>}
          </dl>
        </div>
      )} />
  );
}


Object.assign(window, {
  PaginaCasas, SeloPontos, QuadroDaMagia, tipoDasCriaturas, PaginaHabilidades, PaginaTecnicas, JanelaDaTecnica, PaginaMagias, PaginaCombate, PaginaStatus, BancadaReceitas, bancadaDoPersonagem,
  PaginaCompanheiros, ICONE_GRUPO_HAB,
});
