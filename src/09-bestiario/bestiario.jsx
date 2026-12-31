/* ============================================================
   BESTIÁRIO — Listas de catálogo do Mestre
   ============================================================
   5 listas paginadas + filtros que o Mestre usa pra consultar
   os dados do mundo. Independentes entre si — zero cross-refs.

   - CriaturasList    — bestiário de NPCs/monstros (DB: criaturas)
   - MagiasList       — todas as magias (DB: magias)
   - HabilidadesList  — todas as habilidades (DB: habilidades, migration 008)
   - TecnicasList     — técnicas (DB: tecnicas)
   - ItensList        — itens do catálogo (DB: itens)

   Cada lista declara seu próprio componente nested `Pagination`
   no escopo da função — encapsulado, sem dependência externa.

   Padrão visual (Pedra & Bronze): as 5 listas usam o MESMO kit
   shadcn (UI.Table / UI.Input) dentro de .best-table-wrap, com a
   toolbar .best-toolbar (busca + chips) e linha de detalhe expansível
   (.best-detail via colSpan). Tabela em fundo branco, largura total,
   grade (linhas horizontais + verticais), 1ª coluna à esquerda e
   demais colunas centralizadas. O CSS compartilhado vive no
   src/index.css (seção "BESTIÁRIO (09)", escopado em .menestrel-ui);
   estas listas só aplicam as classes .best/.best-auto/.best-criaturas
   etc. A CriaturasList ainda usa o escopo extra .best-criaturas pra
   alargar a 1ª coluna (tem ~18).
   Loading/erro/paginação compartilham BestLoading/BestErrorBox/
   BestPagination.

   Depende de:
   - React (useState/useEffect desestruturados)
   - supabaseClient (01-core/supabase.jsx) — todas as 5 listas leem
                                              do DB (inclui habilidades)
   - GAME_DATA (01-core/game-data.jsx)
   - ehContainer (01-core/inventario-helpers.jsx)
   - AdminEmpty, Icon (ainda no app.jsx, runtime)

   Consumidores no app.jsx:
   - <CriaturasList />   — aba "Criaturas" (Mestre)
   - <MagiasList />      — aba "Magias" (Mestre)
   - <HabilidadesList /> — aba "Habilidades" (Mestre)
   - <TecnicasList />    — aba "Técnicas" (Mestre)
   - <ItensList />       — aba "Itens" (Mestre)

   Carregar depois de 07-inventario/ e antes do app.jsx.
   ============================================================ */
// Botão + janela da Verificação do catálogo (14/09/2026) — ver painel-modal.jsx.
import './painel-modal.jsx';


// ---------- Hooks e helpers compartilhados ----------

/* ── Tooltip de chip — aparece abaixo do elemento, padrão Pedra & Bronze ── */
function useBestTip() {
  const [tip, setTip] = React.useState(null);
  const timerRef = React.useRef(null);
  const show = React.useCallback((e, label) => {
    clearTimeout(timerRef.current);
    const rect = e.currentTarget.getBoundingClientRect();
    timerRef.current = setTimeout(() => setTip({ rect, label }), 400);
  }, []);
  const hide = React.useCallback(() => { clearTimeout(timerRef.current); setTip(null); }, []);
  return [tip, show, hide];
}
/* QUEBRA DE LINHA (26/09/2026): "arrume o tooltip para não ser uma linha só".
   Era `white-space: nowrap` — a explicação dos cards da criatura saía numa
   faixa atravessando a tela. Agora: largura máxima e, quando o chamador manda
   `{ titulo, texto }` (as linhas da ficha da criatura), o título em destaque
   na primeira linha e o texto embaixo. Texto solto (chips) sai como veio.
   Estruturado, e não cortado no primeiro " — ": várias explicações têm
   travessão no meio. E o balão não sai da janela — a seta continua
   apontando para o rótulo mesmo quando o balão é empurrado. */
const BEST_TIP_MARGEM = 12;
function BestTip({ tip }) {
  const ref = React.useRef(null);
  const [desvio, setDesvio] = React.useState(0);
  const desvioRef = React.useRef(0);
  React.useLayoutEffect(() => {
    if (!tip || !ref.current) { desvioRef.current = 0; setDesvio(0); return; }
    // Mede a caixa SEM o desvio que ela carrega do balão anterior.
    const caixa = ref.current.getBoundingClientRect();
    const esq = caixa.left - desvioRef.current;
    const dir = caixa.right - desvioRef.current;
    const largura = window.innerWidth;
    let d = 0;
    if (esq < BEST_TIP_MARGEM) d = BEST_TIP_MARGEM - esq;
    else if (dir > largura - BEST_TIP_MARGEM) d = (largura - BEST_TIP_MARGEM) - dir;
    desvioRef.current = d;
    setDesvio(d);
  }, [tip]);
  if (!tip) return null;
  const { rect, label } = tip;
  const left = rect.left + rect.width / 2;
  const estruturado = label && typeof label === 'object';
  const nome = estruturado ? label.titulo : null;
  const explicacao = estruturado ? label.texto : String(label == null ? '' : label);
  /* O BALÃO NA PELE ÚNICA (19/11/2026, revisão do design system): até aqui
     este balão tinha estilo próprio escrito no componente (outro fundo, outro
     aro) e saía no document.body, fora do .menestrel-ui — onde os tokens não
     alcançam. Agora é o .mn-tip de todo o sistema, virado para baixo. */
  return ReactDOM.createPortal(
    <div ref={ref} className="mn-tip" role="tooltip" data-tip-flip="below"
      style={{ left: left + desvio, top: rect.top, pointerEvents: 'none', '--tip-seta-dx': desvio + 'px' }}>
      {nome && <div className="mn-tip-title">{nome}</div>}
      <p className="mn-tip-desc">{explicacao}</p>
    </div>,
    document.querySelector('.menestrel-ui') || document.body
  );
}

/* ── BestDetalheModal — a ficha da linha abre numa janela ──
   "Nas tabelas lugares, NPCs, criaturas, itens, magias, técnicas,
   habilidades, ao clicar no item da tabela, vai abrir um modal ao invés de
   expandir." (usuário, 26/09/2026)

   O corpo é o MESMO que a linha expandida mostrava; só a moldura mudou. O
   corpo guarda a classe `best-detail` porque é ela que diz "aqui mora a ficha"
   (e os testes a procuram por ela).

   Classes ms-* montadas à mão, como BestPainelModal (painel-modal.jsx): esta
   fase carrega antes do shell.jsx e os testes das listas não montam o shell.
   Portal para #root pelo mesmo motivo de lá — e porque quem abre é uma linha
   de <tbody>, onde uma <div> não pode morar. */
/* Toda janela tem 800px (ms-lg) desde 26/09/2026 — a da criatura era larga.

   `acoes` (26/09/2026): "o ícone de lápis deve aparecer do lado do x de
   fechar o modal, com a mesma aparência do x". Lista de { icone, rotulo,
   onClick, desativado } — cada uma vira um botão .ms-close ao lado do X. As
   linhas das tabelas perderam o lápis (e o olho) no mesmo dia. */
/* ── ABAS NOS MODAIS DE DETALHE (26/09/2026) ─────────────────────────────
   "Em todos os modais de conhecidos, reinos, itens, magias, técnicas, etc,
    use as abas de navegação para cada título 'características', 'descrição',
    etc." (usuário). Os do Diário já tinham abas; estes cinco (e os itens da
   campanha) mostravam as seções uma embaixo da outra.

   As abas SAEM DO QUE FOI DESENHADO, não de uma lista por modal: cada
   `.best-secao` com título vira uma aba, e `[data-aba]` dá nome a um bloco
   sem título (os níveis da magia). Assim a seção que some por estar vazia
   (criatura sem magia) some da barra junto, e um modal novo ganha abas sem
   ninguém lembrar de configurá-las.

   Grades que embrulham seções (as três colunas do topo da criatura) viram
   `display: contents` com a classe `best-abas-embrulho` — a seção visível
   ocupa a largura toda em vez de uma coluna. O que não tem título e vem
   antes da primeira seção (o "Carregando…") fica na primeira aba.

   Um MutationObserver refaz a leitura: o conteúdo da criatura chega depois
   (catálogos), e isso não rerenderiza este componente. */
function unidadesDasAbas(corpo) {
  const unidades = [];
  const soltos = [];
  const ehAba = (el) => (el.matches('.best-secao') && el.querySelector(':scope > .best-secao-titulo'))
    || el.hasAttribute('data-aba');
  const tituloDe = (el) => (el.getAttribute('data-aba')
    || el.querySelector(':scope > .best-secao-titulo').textContent).trim();
  /* Seção sem conteúdo (só o título) não vira aba em branco (26/09/2026):
     a criatura do Diário ganhava uma 'Características' vazia. Fica escondida;
     se o conteúdo chegar depois, a próxima leitura a mostra. */
  const vazia = (el) => ![...el.children].some((c) => !c.classList.contains('best-secao-titulo')
    && (c.textContent.trim() || c.querySelector('img, button, input, textarea')));
  const percorrer = (pai) => {
    [...pai.children].forEach((el) => {
      if (ehAba(el) && vazia(el)) {
        el.hidden = true;
      } else if (ehAba(el)) {
        unidades.push({ titulo: tituloDe(el), els: [el] });
      } else if (el.querySelector('.best-secao, [data-aba]')) {
        el.classList.add('best-abas-embrulho');
        percorrer(el);
      } else if (unidades.length) {
        unidades[unidades.length - 1].els.push(el);
      } else {
        soltos.push(el);
      }
    });
  };
  percorrer(corpo);
  if (unidades.length) unidades[0].els.unshift(...soltos);
  return unidades;
}

/* `ligadas` (22/10/2026): a janela de ITEM é página única — "passe + página
   única" (usuário). Desligadas, as seções seguem lidas (as vazias continuam
   escondidas), mas nenhuma vira aba. */
function useAbasDoCorpo(corpoRef, ligadas = true) {
  const [titulos, setTitulos] = React.useState([]);
  const [ativa, setAtiva] = React.useState(0);
  /* ── O FREIO DA MEDIÇÃO (27/10/2026) ──────────────────────────────────
     "Quando eu clico na magia adestramento, a tela quebra." O console
     apontava o `setTitulos` daqui, chamado pelo `useLayoutEffect` sem array
     de dependências logo abaixo — isto é, depois de todo render.

     O efeito PRECISA rodar sempre: o corpo da janela chega em renders
     posteriores, e tirar as dependências quebrou as abas da criatura (teste
     criatura-ficha-secoes). A guarda de igualdade segura o laço enquanto a
     medição dá sempre a mesma resposta — e é aí que mora o problema: esta
     medição MUTA o que mede (`unidadesDasAbas` esconde seção vazia, `aplicar`
     esconde e mostra por aba). Função que muta o que mede pode, com o
     conteúdo certo, nunca estabilizar.

     Em vez de apostar que estabiliza, põe-se um teto: se a lista de títulos
     mudar MUITAS vezes seguidas sem repetir, para de gravar e fica com a
     última. A janela pode sair com uma aba a mais ou a menos; o que ela não
     faz mais é derrubar a tela. O contador zera assim que duas medições
     seguidas concordam, que é o caso normal. */
  const giros = React.useRef(0);
  const aplicar = React.useCallback(() => {
    const corpo = corpoRef.current;
    if (!corpo) return;
    const unidades = unidadesDasAbas(corpo);
    const nomes = ligadas ? unidades.map((u) => u.titulo) : [];
    setTitulos((antes) => {
      if (antes.join('|') === nomes.join('|')) { giros.current = 0; return antes; }
      giros.current += 1;
      // 20 é folgado para o conteúdo que chega em etapas e curto para o laço.
      if (giros.current > 20) return antes;
      return nomes;
    });
    const comAbas = ligadas && unidades.length > 1;
    corpo.classList.toggle('best-com-abas', comAbas);
    const idx = Math.min(ativa, Math.max(0, unidades.length - 1));
    unidades.forEach((u, i) => u.els.forEach((el) => { el.hidden = comAbas && i !== idx; }));
  }, [corpoRef, ativa, ligadas]);
  /* SEM dependências, e isso é deliberado: o corpo da janela chega em
     renders posteriores (a criatura carrega o banco depois de abrir), e com
     `[aplicar]` as abas dela saíam vazias — ver criatura-ficha-secoes. Quem
     impede o laço é o teto do `giros`, lá em cima. */
  React.useLayoutEffect(() => { aplicar(); });
  React.useEffect(() => {
    const corpo = corpoRef.current;
    if (!corpo || typeof MutationObserver === 'undefined') return undefined;
    const obs = new MutationObserver((muts) => {
      // Só mudança de filhos: o `hidden` que a própria aplicar() põe não conta.
      if (muts.some((m) => m.type === 'childList')) aplicar();
    });
    obs.observe(corpo, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, [aplicar, corpoRef]);
  const idx = Math.min(ativa, Math.max(0, titulos.length - 1));
  return { titulos, ativa: idx, setAtiva };
}

/* `rodape` (27/09/2026): "Nos modais, quando precisar de botão de confirme,
   use os botões em um rodapé." Só aparece quando a etapa aberta pede
   confirmação — { esquerda, direita }: Cancelar à esquerda, a ação à direita,
   o mesmo .ms-footer do ModalShell. Sem etapa, a janela segue sem rodapé.
   27/09/2026: `centro` (o seletor de quantidade do Usar, "no rodapé, no
   centro, menor") e `aba` — "O rodapé só aparece na aba usar": com `aba`, o
   rodapé só se mostra quando a aba ativa tem esse título. */
/* QUADRO DE INICIATIVA (22/10/2026) — três opções para a janela de ITEM:
     topo         — o passe (ItemPasse) entre o cabeçalho e o corpo; não rola.
     semAbas      — página única: Descrição, Características e Magia seguidas.
     acoesEmBarra — as ações saem de ícones mudos ao lado do X e viram uma
                    faixa de botões com nome ("barra com nome", usuário). A
                    `principal` acende em ouro; a desativada diz o porquê
                    embaixo da faixa — no tablet não existe hover. */
/* O motivo do bloqueio aparece quando se TOCA, passa o mouse ou foca a ação
   apagada — escrito embaixo da faixa, não num tooltip (no tablet não há
   hover). Fixo depois do toque, até tocar de novo; sempre visível seria
   ruído ("Armazenar — nenhum recipiente" em todo item da mochila). O botão
   segue `disabled`; quem recebe o gesto é o embrulho em volta dele. */
/* O MOTIVO NUM BALÃO (23/10/2026): "O botão 'vender na loja' deve mostrar um
   tooltip com a informação de porque está bloqueado, não precisa escrever na
   página o motivo." A ação apagada abre o balão padrão (.mn-tip) ao passar o
   mouse, focar ou tocar (no tablet não há hover: o toque abre e fecha). Saíram
   a linha escrita embaixo da faixa e o "i" ao lado do nome. */
/* compacta (23/10/2026, painel do item ao lado da grade: "os botões [...]
   estão ocupando muito espaço"): uma fileira só — a principal com nome, as
   outras só com o ícone e o nome no balão. */
/* SÓ ÍCONES (27/12/2026, usuário: 'Ao abrir um item, os botões "armazenar",
   "vender", etc, vão ser apenas ícones, sem o texto, o tooltip dirá a ação.').
   `soIcones` leva o desenho do celular para todas as telas: todo botão é um
   círculo com o ícone, o principal também, e o nome vai no balão.

   A AÇÃO QUE SE EXPANDE (mesmo pedido: 'O botão de "usar" também ficará junto
   com estes botões [...] ao clicar em usar, o botão irá expandir suavemente em
   uma animação para o seletor de quantidade'). Uma ação com `expande`
   ({ conteudo, confirmar: { rotulo, onClick } }) abre ao lado do próprio
   círculo o que ela traz e o botão de confirmar; clicar de novo recolhe.
   Com `expande.aberta` (true/false) quem manda é a janela: o clique chama o
   onClick da ação, e a barra só desenha — é o Armazenar, que abre também os
   recipientes no corpo. */
function BarraDeAcoes({ acoes, lang, compacta: compactaPedida = false, soIcones = false }) {
  const [tip, abrirTip, fecharTip, manterTip] = useTooltip(60);
  /* SÓ ÍCONES NO CELULAR (09/12/2026, usuário: 'No modo celular, ao abrir um
     item no inventário, os botões "vender, despir, descartar, etc" viram
     apenas ícones sob um círculo perfeito'). Até 768px a barra é a compacta
     — e, no celular, a ação principal também vira círculo. O nome segue no
     aria-label. */
  const [celular, setCelular] = React.useState(() => typeof window !== 'undefined' && !!window.matchMedia
    && window.matchMedia('(max-width: 768px)').matches);
  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(max-width: 768px)');
    const mudar = () => setCelular(mq.matches);
    if (mq.addEventListener) mq.addEventListener('change', mudar); else if (mq.addListener) mq.addListener(mudar);
    return () => { if (mq.removeEventListener) mq.removeEventListener('change', mudar); else if (mq.removeListener) mq.removeListener(mudar); };
  }, []);
  const compacta = compactaPedida || celular || soIcones;
  const tudoIcone = celular || soIcones;
  const [fixo, setFixo] = React.useState(null);
  const [expandida, setExpandida] = React.useState(null);
  const todas = (acoes || []).filter(Boolean);
  if (!todas.length) return null;
  /* Com uma ação expandida, as outras somem (27/12/2026, usuário: "Ao clicar em
     usar, os demais itens somem"): fica só ela e o que ela abriu. */
  const estaAberta = (a) => !!a.expande && !a.desativado
    && (a.expande.aberta != null ? !!a.expande.aberta : expandida === (a.chave || a.icone));
  const aExpandida = todas.find(estaAberta);
  const lista = aExpandida ? [aExpandida] : todas;
  const textoDica = (d) => (d && typeof d === 'object' ? d.desc : d) || '';
  const chaveDe = (a) => a.chave || a.icone;
  return (
    <div className={'mn-acoes-faixa' + (compacta ? ' mn-acoes-faixa--compacta' : '') + (celular ? ' mn-acoes-faixa--celular' : '') + (soIcones && !celular ? ' mn-acoes-faixa--icones' : '')}>
      <div className="mn-acoes" role="toolbar" aria-label={lang === 'en' ? 'Item actions' : 'Ações do item'}>
        {lista.map((a) => {
          const k = chaveDe(a);
          const aberta = estaAberta(a);
          /* Aberta, a ação vira o Voltar (27/12/2026, usuário: "Ao clicar em
             usar, o ícone [...] vira um ícone de voltar"): o mesmo botão recolhe. */
          const nome = aberta ? (lang === 'en' ? 'Back' : 'Voltar') : (a.armado && a.rotuloArmado ? a.rotuloArmado : a.rotulo);
          const botao = (
            <button key={k} type="button" data-acao={a.chave || undefined}
              className={'mn-acao' + (a.principal ? ' mn-acao--principal' : '') + (a.perigo ? ' mn-acao--perigo' : '')
                + (a.ativo ? ' is-ativo' : '') + (a.armado ? ' is-armado' : '')}
              aria-pressed={a.ativo || a.armado ? true : undefined}
              aria-expanded={a.expande ? aberta : undefined}
              aria-label={compacta && (!a.principal || tudoIcone) ? nome : undefined}
              {...(compacta && (!a.principal || tudoIcone) && !a.desativado ? propsTip(abrirTip, fecharTip, nome) : {})}
              disabled={!!a.desativado}
              onClick={a.expande && a.expande.aberta == null ? () => { fecharTip(); setExpandida(aberta ? null : k); } : a.onClick}>
              <i className={'ti ' + (aberta ? 'ti-arrow-back-up' : a.icone)} aria-hidden="true" />
              <span>{nome}</span>
            </button>
          );
          if (a.expande && !a.desativado) {
            return (
              <span key={k} className={'mn-acao-expande' + (aberta ? ' is-aberta' : '')}>
                {botao}
                <span className="mn-acao-expansao" inert={!aberta}>
                  <span className="mn-acao-expansao-dentro">
                    {a.expande.conteudo}
                    <button type="button" className={'mn-acao mn-acao-confirma ' + (a.expande.confirmar.perigo ? 'mn-acao-confirma--perigo' : 'mn-acao--principal')} data-confirmar={a.chave}
                      aria-label={a.expande.confirmar.rotulo} {...propsTip(abrirTip, fecharTip, a.expande.confirmar.rotulo)}
                      disabled={!!a.expande.confirmar.desativado} onClick={a.expande.confirmar.onClick}>
                      <i className="ti ti-check" aria-hidden="true" />
                    </button>
                  </span>
                </span>
              </span>
            );
          }
          const dica = textoDica(a.dica);
          if (!a.desativado || !dica) return botao;
          const conteudo = { title: a.rotulo, desc: dica };
          return (
            <span key={k} className="mn-acao-embrulho" tabIndex={0} role="button"
              aria-label={`${a.rotulo}: ${dica}`}
              onClick={(e) => { if (fixo === k) { setFixo(null); fecharTip(); } else { setFixo(k); abrirTip(e, conteudo); } }}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrirTip(e, conteudo); } }}
              onMouseEnter={(e) => abrirTip(e, conteudo)}
              onMouseLeave={() => { if (fixo !== k) fecharTip(); }}
              onFocus={(e) => abrirTip(e, conteudo)}
              onBlur={() => { setFixo(null); fecharTip(); }}>
              {botao}
            </span>
          );
        })}
      </div>
      <Tooltip tip={tip} onEnter={manterTip} onLeave={fecharTip} />
    </div>
  );
}

/* `alvoPainel` (22/10/2026, inventário "Baú com painel"): um elemento do DOM
   onde a janela entra como PAINEL — sem véu, sem travar a rolagem da página.
   O Esc continua fechando. Sem ele, é a janela de sempre. */
/* `arte` (26/10/2026, pedido do usuário): a pintura do item em tamanho grande
   ANTES do título, no card que abre ao lado da grade do Inventário e da Loja.
   Só no painel — na janela modal o passe já ocupa o topo. */
/* ── AS PÁGINAS DA JANELA DE LEITURA (17/11/2026) ──────────────────────────
   Usuário: "Ao invés do uso de barra de rolagem vertical, vamos adicionar um
   botão de navegação de páginas nos modais de ambientação e compêndio" — só
   nas janelas de leitura (escolha dele). O texto da aba aberta corre em
   colunas do tamanho exato do corpo (CSS columns), e cada coluna é uma
   página: a quebra cai entre linhas, nunca no meio de uma. Trocar de página
   é rolar de lado o corpo, uma coluna por vez; a roda do mouse e as setas
   ← → também viram a página.

   O que pagina é o corpo da janela; no Prefácio (ou na Epígrafe) com
   imagem, é a coluna do texto — a imagem fica parada ao lado. */
const PAGINA_VAO = 48;   // o vão entre uma página e a seguinte (column-gap)
function usePaginasDoCorpo(corpoRef, ligado, chave) {
  const [pagina, setPagina] = React.useState(0);
  const [total, setTotal] = React.useState(1);
  const alvoRef = React.useRef(null);
  const paginaRef = React.useRef(0);
  paginaRef.current = pagina;
  /* Mede do zero a cada vez: tira as colunas, vê se o texto cabe; se não
     cabe, prende a altura que o corpo tem (a janela já está no teto da tela)
     e reparte em colunas. Tudo no mesmo quadro — nada pisca. Janela curta
     fica do tamanho dela, sem páginas. */
  const soltar = (el) => { if (!el) return; el.classList.remove('em-paginas'); el.style.columnWidth = ''; el.style.columnGap = ''; el.style.height = ''; };
  const medir = React.useCallback(() => {
    const corpo = corpoRef.current;
    // Desligou (a tela ficou estreita): o texto volta a correr inteiro.
    if (!ligado) { soltar(alvoRef.current); alvoRef.current = null; setTotal(1); setPagina(0); return; }
    if (!corpo) return;
    const alvo = corpo.querySelector('.best-secao:not([hidden]) .grp-epigrafe--com-imagem .grp-epigrafe-texto') || corpo;
    if (alvoRef.current && alvoRef.current !== alvo) soltar(alvoRef.current);
    alvoRef.current = alvo;
    soltar(alvo);
    if (alvo.scrollHeight <= alvo.clientHeight + 2) { setTotal(1); setPagina(0); return; }
    if (alvo === corpo) alvo.style.height = alvo.getBoundingClientRect().height + 'px';
    /* A largura é medida DEPOIS de a rolagem sair (17/11/2026): com a barra, a
       medida dava 10px a menos que a coluna de verdade, e cada página andava
       10px a menos — a terceira já cortava a borda do texto (o autor da
       epígrafe sumia). */
    alvo.classList.add('em-paginas');
    const cs = getComputedStyle(alvo);
    const padX = parseFloat(cs.paddingLeft || 0) + parseFloat(cs.paddingRight || 0);
    const largura = alvo.clientWidth - padX;
    if (largura <= 0) { soltar(alvo); return; }
    alvo.style.columnWidth = largura + 'px';
    alvo.style.columnGap = PAGINA_VAO + 'px';
    const passo = largura + PAGINA_VAO;
    const n = Math.max(1, Math.round((alvo.scrollWidth - padX + PAGINA_VAO) / passo));
    const p = Math.min(paginaRef.current, n - 1);
    alvo.scrollLeft = p * passo;
    setTotal(n);
    setPagina(p);
  }, [corpoRef, ligado]);
  // Nova aba (ou novo conteúdo): volta à primeira página e mede de novo.
  React.useLayoutEffect(() => { paginaRef.current = 0; setPagina(0); medir(); }, [medir, chave]);
  React.useEffect(() => {
    if (!ligado) return undefined;
    const corpo = corpoRef.current;
    if (!corpo) return undefined;
    let pedido = 0;
    const agendar = () => { cancelAnimationFrame(pedido); pedido = requestAnimationFrame(medir); };
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(agendar) : null;
    if (ro) ro.observe(corpo);
    const mo = typeof MutationObserver === 'function' ? new MutationObserver(agendar) : null;
    if (mo) mo.observe(corpo, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'src'] });
    corpo.addEventListener('load', agendar, true);   // imagens que chegam depois mudam a medida
    return () => { cancelAnimationFrame(pedido); if (ro) ro.disconnect(); if (mo) mo.disconnect(); corpo.removeEventListener('load', agendar, true); };
  }, [corpoRef, ligado, medir]);
  // A página na tela: rola de lado o que pagina.
  React.useEffect(() => {
    const alvo = alvoRef.current;
    if (!ligado || !alvo) return;
    const cs = getComputedStyle(alvo);
    const largura = alvo.clientWidth - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0);
    const reduz = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (typeof alvo.scrollTo === 'function') alvo.scrollTo({ left: pagina * (largura + PAGINA_VAO), behavior: reduz ? 'auto' : 'smooth' });
  }, [pagina, total, ligado]);
  // A roda do mouse e as setas viram a página.
  React.useEffect(() => {
    const corpo = corpoRef.current;
    if (!ligado || !corpo) return undefined;
    let trava = 0;
    const roda = (e) => {
      if (Math.abs(e.deltaY) < 4 || total < 2) return;
      e.preventDefault();
      const agora = Date.now();
      if (agora - trava < 350) return;
      trava = agora;
      setPagina((p) => Math.max(0, Math.min(total - 1, p + (e.deltaY > 0 ? 1 : -1))));
    };
    const tecla = (e) => {
      if (total < 2 || /input|textarea|select/i.test((e.target && e.target.tagName) || '')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); setPagina((p) => Math.min(total - 1, p + 1)); }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); setPagina((p) => Math.max(0, p - 1)); }
    };
    corpo.addEventListener('wheel', roda, { passive: false });
    const janela = corpo.closest('.ms-modal');
    if (janela) janela.addEventListener('keydown', tecla);
    return () => { corpo.removeEventListener('wheel', roda); if (janela) janela.removeEventListener('keydown', tecla); };
  }, [corpoRef, ligado, total]);
  return { pagina, total, setPagina };
}

/* `pintura` (09/12/2026, usuário: "Os reinos, pessoas, itens, magias, etc terão
   espaço para imagem" e "As imagens dos ícones, etc não apareceu"): a pintura
   do item ou da criatura no alto do CORPO, acima do texto, como a imagem do
   reino. Diferente de `arte`, que fica antes do título, no painel. */
function BestDetalheModal({ title, lang, onClose, acoes, rodape, children, topo, semAbas, acoesEmBarra, acoesSoIcones = false, extraClass, arte = null, pintura = null, pinturaBarra = null, alvoPainel: alvoPainelProp = null, sub = null }) {
  const en = lang === 'en';
  /* No Livro de Regras, a ficha abre no painel ao lado da lista (23/10/2026).
     Uma janela aberta DE DENTRO do painel (a consulta de uma magia da
     criatura) continua sendo janela por cima. */
  const livro = React.useContext(PainelLivroCtx);
  const alvoPainel = alvoPainelProp || (!livro.dentro && !livro.desligado && livro.el) || null;
  const [tipAcao, abrirTipAcao, fecharTipAcao, manterTipAcao] = useTooltip(60);
  const corpoRef = React.useRef(null);
  const abas = useAbasDoCorpo(corpoRef, !semAbas);
  // A ficha única também pagina (30/11/2026, usuário: "saiu o rodapé com os
  // botões de navegação, eu não quero barra de rolagem").
  /* NO CELULAR, SÓ ROLANDO (06/12/2026, usuário: "No modal de criaturas, etc,
     não precisa mostrar menu de navegação inferior na versão para celular.
     Deixe apenas rolando para baixo."): até 640px a janela não pagina — sem o
     rodapé das páginas, o corpo rola na vertical. O computador segue com as
     páginas de 17/11/2026. */
  const [celular, setCelular] = React.useState(() => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(max-width: 640px)').matches);
  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(max-width: 640px)');
    const mudar = () => setCelular(mq.matches);
    mudar();
    if (mq.addEventListener) mq.addEventListener('change', mudar); else if (mq.addListener) mq.addListener(mudar);
    return () => { if (mq.removeEventListener) mq.removeEventListener('change', mudar); else if (mq.removeListener) mq.removeListener(mudar); };
  }, []);
  const paginar = !celular && !alvoPainelProp && !!extraClass && extraClass.split(' ').includes('modal-ambientacao');
  const paginas = usePaginasDoCorpo(corpoRef, paginar && !alvoPainel, abas.ativa + ':' + abas.titulos.length);
  const fecharRef = React.useRef(onClose);
  React.useEffect(() => { fecharRef.current = onClose; }, [onClose]);
  const fundoRef = React.useRef(null);

  React.useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape' || !fecharRef.current) return;
      /* Só a janela de CIMA fecha: o "Ler" do item abre outra por cima desta,
         e um Escape fechava as duas. */
      /* 'De cima' = a aberta por último (pilha de janelas, 26/09/2026 — ver
         empilharJanela em 01-core/helpers.jsx), não a última do documento. */
      if (window.ehJanelaDaFrente(fundoRef.current)) fecharRef.current();
    };
    window.empilharJanela(fundoRef.current);
    window.addEventListener('keydown', onKey);
    const antes = document.body.style.overflow;
    if (!alvoPainel) document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); if (!alvoPainel) document.body.style.overflow = antes; };
  }, []);
  /* O FOCO E O NOME (05/12/2026, fase 2 do padrão: "Pode aplicar as
     sugestões.") — como no ModalShell: o foco entra na janela, circula nela e
     volta para quem abriu; o nome acessível é o próprio título. No PAINEL ao
     lado da lista não: ali a ficha é uma região da página, não uma janela. */
  (typeof useFocoDaJanela === 'function' ? useFocoDaJanela : window.useFocoDaJanela)(fundoRef, !alvoPainel);
  const idTitulo = React.useId();
  const [tituloMudo, setTituloMudo] = React.useState(false);
  React.useEffect(() => {
    const h = fundoRef.current && fundoRef.current.querySelector('.ms-header .ms-title');
    const mudo = !((h && h.textContent) || '').trim();
    if (mudo !== tituloMudo) setTituloMudo(mudo);
  });
  const nomePeloTitulo = !alvoPainel && !tituloMudo;

  /* A JANELA DA AMBIENTAÇÃO NA LARGURA DA PÁGINA (15/11/2026, usuário: "eu
     quero a mesma largura da página"). A página muda de largura com a tela
     (--fp-largura, ver index.css), e a janela mora num portal fora dela —
     então mede o cartão da página aberto atrás e segue a medida, também
     quando a janela do navegador muda de tamanho. */
  const larguraDaPagina = !alvoPainel && !!extraClass && extraClass.split(' ').includes('modal-ambientacao');
  const [largura, setLargura] = React.useState(null);
  React.useEffect(() => {
    if (!larguraDaPagina) return undefined;
    const medir = () => {
      const pagina = document.querySelector('.mc-content > .pjs, .mc-content > .hist > .pjs, .mc-content > *');
      const w = pagina ? Math.round(pagina.getBoundingClientRect().width) : 0;
      setLargura(w > 0 ? w : null);
    };
    medir();
    window.addEventListener('resize', medir);
    return () => window.removeEventListener('resize', medir);
  }, [larguraDaPagina]);

  const alvo = alvoPainel || ((typeof document !== 'undefined') && (document.getElementById('root') || document.body));
  if (!alvo) return null;
  // A janela não é coluna da página de colunas (09/12/2026): ver ColunaDaPagina (01-core/quadro-tabela).
  const _SemCol = (typeof window !== 'undefined' && window.SemColunaDaPagina) || React.Fragment;
  const conteudoMarcado = (filhos) => <PainelLivroCtx.Provider value={{ el: null, desligado: livro.desligado, dentro: true }}><_SemCol>{filhos}</_SemCol></PainelLivroCtx.Provider>;
  return ReactDOM.createPortal(
    /* stopPropagation: evento de React atravessa o portal pela árvore de
       componentes, e o clique aqui dentro chegaria ao onClick da linha que
       abriu a janela — fechando-a no primeiro clique.
       role="dialog" (auditoria de 09/12/2026): sem ele o leitor de tela
       ignorava o aria-label. No painel lateral não é modal: fica sem. */
    <div className={'menestrel-ui ' + (alvoPainel ? 'ms-painel' : 'ms-backdrop')} ref={fundoRef} onClick={(e) => e.stopPropagation()}>
      <div className={"ms-modal ms-lg modal-best-detalhe" + (abas.titulos.length > 1 && !alvoPainel ? " ms-com-trilho" : "") + ((topo || acoesEmBarra) ? " modal-item" : "") + (alvoPainel ? " modal-em-painel" : "") + (extraClass ? " " + extraClass : "")} role={alvoPainel ? 'region' : 'dialog'} aria-modal={alvoPainel ? undefined : 'true'}
        style={largura ? { maxWidth: largura } : undefined}
        tabIndex={alvoPainel ? undefined : -1}
        role={alvoPainel ? undefined : 'dialog'}
        aria-modal={alvoPainel ? undefined : 'true'}
        aria-labelledby={nomePeloTitulo ? idTitulo : undefined}
        aria-label={nomePeloTitulo ? undefined : (typeof title === 'string' ? title : (alvoPainel ? undefined : (en ? 'Dialog' : 'Janela')))}>
        {/* A pintura antes do título. Nasceu no painel do inventário
            (25/10/2026) e passou a valer também na JANELA em 26/10/2026, a
            pedido do usuário: "ao clicar no menu de livro de regras e abrir um
            item, eu quero ver a imagem dele dentro do modal". */}
        {arte && (
          <div className="ms-arte" aria-hidden="true">
            <img src={arte} alt="" draggable="false" />
          </div>
        )}
        <div className="ms-header">
          {/* O GRUPO ABAIXO DO NOME (02/12/2026, usuário: "No card direito de
              visualização dos itens do inventário, loja, etc, faça o mesmo
              padrão de magias, sem a linha separadora, sem o x, sem a palavra
              descrição. Apenas o grupo abaixo do nome."). */}
          {sub ? (
            <div className="ms-titulo-bloco">
              <h3 className="ms-title" id={idTitulo}>{title}</h3>
              <p className="loja-painel-sub">{sub}</p>
            </div>
          ) : <h3 className="ms-title" id={idTitulo}>{title}</h3>}
          {/* O TRILHO NA LINHA DO TÍTULO E DO X (29/11/2026, usuário: "No modal de
              criaturas, o trilho ainda não está na mesma linha de nome e botão
              com x"). Como no ModalShell: entre o título e as ações. */}
          {abas.titulos.length > 1 && (
            /* O trilho de toda janela (17/11/2026): a mesma pílula dos editores
               (AbasDoFormulario), não mais a faixa sublinhada. */
            <div className="ms-header-trilho"><div className="form-abas-barra">
              <div className="trilho-solto livro-trilho form-abas best-abas" role="tablist">
                {abas.titulos.map((t, i) => (
                  <button key={t + i} type="button" role="tab" aria-selected={i === abas.ativa}
                    className={'mc-acao' + (i === abas.ativa ? ' is-ativo' : '')}
                    onClick={() => abas.setAtiva(i)}>
                    <span className="mc-acao-rotulo">{t}</span>
                  </button>
                ))}
              </div>
            </div></div>
          )}
          {/* As ações ganharam DICA (26/09/2026): no modal de item do inventário
              são até onze ícones lado a lado, e o ícone sozinho não diz qual é
              qual — nem por que Equipar está desativado. `dica` é o conteúdo do
              tooltip (padrão propsTip); sem ela, o próprio rótulo. Botão
              desativado fica num <span> para o tooltip ainda abrir no hover. */}
          {!acoesEmBarra && (acoes || []).filter(Boolean).map((a) => {
            const botao = (
              <button key={a.chave || a.icone} type="button"
                className={'ms-close ms-acao' + (a.perigo ? ' ms-acao--perigo' : '') + (a.armado ? ' is-armado' : '') + (a.ativo ? ' is-ativo' : '')}
                onClick={a.onClick} data-acao={a.chave || undefined}
                disabled={!!a.desativado} aria-label={a.rotulo}
                {...(a.desativado ? {} : propsTip(abrirTipAcao, fecharTipAcao, a.dica || a.rotulo))}>
                <i className={'ti ' + a.icone} aria-hidden="true" />
              </button>
            );
            return a.desativado ? (
              <span key={a.chave || a.icone} className="ms-acao-embrulho" {...propsTip(abrirTipAcao, fecharTipAcao, a.dica || a.rotulo)}>{botao}</span>
            ) : botao;
          })}
          {/* No cartão ao lado da grade, sem o X (02/12/2026): escolher outra casa já troca o cartão. */}
          {!alvoPainelProp && (
          <button type="button" className="ms-close" onClick={onClose} aria-label={en ? 'Close' : 'Fechar'}>
            <i className="ti ti-x" aria-hidden="true" />
          </button>
          )}
        </div>
        {topo && <div className="best-topo">{topo}</div>}
        {acoesEmBarra && <BarraDeAcoes acoes={acoes} lang={lang} compacta={!!alvoPainel} soIcones={acoesSoIcones} />}
        <div className={'ms-body best-detail' + (paginar && !alvoPainel ? ' best-paginado' : '')} ref={corpoRef} tabIndex={paginar && !alvoPainel ? -1 : undefined}>{pintura && <div className="ms-pintura"><img src={pintura} alt="" draggable="false" />{pinturaBarra && <span className="ms-pintura-barra" role="img" aria-label={pinturaBarra.rotulo}><span style={{ width: Math.max(0, Math.min(100, pinturaBarra.fracao * 100)) + '%' }} /></span>}</div>}{conteudoMarcado(children)}</div>
        {paginar && !alvoPainel && paginas.total > 1 && (
          <div className="ms-footer ms-footer--centro best-paginas-rodape">
            <div className="ms-footer-left" />
            <div className="ms-footer-center">
              <BestPagination page={paginas.pagina + 1} safePage={paginas.pagina + 1} totalPages={paginas.total}
                setPage={(v) => paginas.setPagina((p) => (typeof v === 'function' ? v(p + 1) : v) - 1)} lang={lang} />
            </div>
            <div className="ms-footer-right" />
          </div>
        )}
        {rodape && (!rodape.aba || abas.titulos.length < 2 || abas.titulos[abas.ativa] === rodape.aba) && (
          <div className={'ms-footer' + (rodape.centro ? ' ms-footer--centro' : '')}>
            <div className="ms-footer-left">{rodape.esquerda}</div>
            {rodape.centro && <div className="ms-footer-center">{rodape.centro}</div>}
            <div className="ms-footer-right">{rodape.direita}</div>
          </div>
        )}
        <Tooltip tip={tipAcao} onEnter={manterTipAcao} onLeave={fecharTipAcao} />
      </div>
    </div>,
    alvo
  );
}

/* ── BestFichaLista / BestLinha — a ficha em LISTA, por extenso (26/09/2026) ──
   "Eu quero que esse mesmo tipo de alteração seja feito para magias, itens,
   criaturas, etc. Sem minicards, e com listas por extenso." (usuário)

   A mesma lista da ficha da criatura (best-stat--linha): nome à esquerda,
   valor à direita, filete entre as linhas. Linha sem valor NÃO aparece — um
   "Alcance: —" numa magia que não tem alcance só ocupa lugar. `colunas={2}`
   reparte as linhas em dois trilhos para a janela larga não esticar cada
   linha de ponta a ponta. Exposta no window: o Diário (13) usa as duas. */
/* `soRotulo`: a linha é o próprio nome (uma técnica, uma habilidade) e o valor,
   se houver, é complemento — ela aparece mesmo sem ele. */
/* `largo`: numa lista de duas colunas, a linha ocupa as duas — para valor
   comprido, como os itens necessários de uma magia.

   `controle` (28/10/2026): a linha larga cujo valor é um SELETOR, não prosa.
   Larga ela continua — mas prosa larga se lê empilhada (rótulo em cima, texto
   usando o card inteiro, pedido do usuário) e seletor largo vira trilho: foi
   o que aconteceu com a Sagração, que esticava o stepper por 390px. Com
   `controle` o rótulo volta para a esquerda e o seletor fica do tamanho do
   seletor de quantidade da loja, à direita. */
function BestLinha({ rotulo, valor, soRotulo, largo, controle, classe }) {
  const semValor = valor == null || valor === '';
  if (semValor && !soRotulo) return null;
  return (
    <li className={'best-stat best-stat--linha' + (largo ? ' best-stat--largo' : '')
      + (controle ? ' best-stat--controle' : '') + (classe ? ' ' + classe : '')}>
      <span className="best-stat-lbl">{rotulo}</span>
      {!semValor && <span className="best-stat-val">{valor}</span>}
    </li>
  );
}
/* Valor do item por extenso, nas moedas maiores (23/10/2026, ver
   precoPorExtenso em 01-core): sem valor gravado, a linha some; 0 é "Sem valor".

   SÓ O TEXTO, ainda usado por quem precisa de uma frase (tooltip, aria). Na
   TELA quem mostra o valor é `valorEmMoedas`, logo abaixo. */
function valorPorExtenso(latao, lang) {
  if (latao == null || latao === '') return null;
  const fn = (typeof precoPorExtenso === 'function' && precoPorExtenso) || window.precoPorExtenso;
  const zero = lang === 'en' ? 'No value' : 'Sem valor';
  return fn ? fn(latao, lang, zero) : String(latao);
}

/* O VALOR EM MOEDAS, E NÃO POR EXTENSO (27/10/2026, pedido do usuário: "ainda
   está aparecendo 'Valor 1 moeda de prata' na descrição de visualização do
   item"). É o fecho do pedido anterior — "ao invés de escrever 'ícone 0
   latão', deve aparecer como 'ícone 0'" —, que naquele dia eu li como sendo
   só das pílulas e deixei esta linha de fora: ela é PROSA, e a prosa não tem
   ícone para pôr no lugar da palavra.

   Mas a frase era a última que ainda escrevia a denominação, e dizia o mesmo
   preço num vocabulário diferente do resto da tela. Agora é a mesma pílula
   que o Preço usa — ícone colorido e número, com a denominação no tooltip.

   O zero continua em PALAVRA: "Sem valor" é um fato sobre o item, não uma
   quantia, e uma pílula de 0 diria outra coisa. */
function valorEmMoedas(latao, lang) {
  if (latao == null || latao === '') return null;
  const n = Number(latao) || 0;
  if (n <= 0) return lang === 'en' ? 'No value' : 'Sem valor';
  const Pills = window.MoedaPills;
  return Pills ? <Pills latao={n} lang={lang} tamanho="sm" /> : valorPorExtenso(latao, lang);
}
function BestFichaLista({ titulo, colunas = 1, children }) {
  return (
    <div className="best-secao best-secao--lista">
      {titulo && <h4 className="best-secao-titulo">{titulo}</h4>}
      {/* 5 colunas (01/12/2026, magia): a mesma lista de colunas, com cinco por linha na janela. */}
      <ul className={'best-lista' + (colunas >= 2 ? ' best-lista--2col' : '') + (colunas === 5 ? ' best-lista--5col' : '')}>{children}</ul>
    </div>
  );
}

/* ── SecoesDeAtaque — os ataques da criatura (09/12/2026) ─────────────────
   Uma seção por ataque, com o nome no título. Destreza e Dano, como na janela
   do item. `ataques` vem de CriaturaFormulas.ataquesDaCriatura. Sem ataque,
   nada. */
function SecoesDeAtaque({ ataques, lang }) {
  const en = lang === 'en';
  const lista = (ataques || []).filter(Boolean);
  if (!lista.length) return null;
  /* DUAS LINHAS (09/12/2026, usuário: "'coluna contra armadura leve, etc' vira
     'Destreza 1/3/1'. E o dano vira 'Dano 27'"): a Destreza é a do item (07/11),
     pesada/média/leve numa linha, e o Dano é o de 100%. */
  const num = (v) => (v == null || v === '' ? null : String(v));
  const destreza = (a) => {
    const ef = [a.dano_p, a.dano_m, a.dano_l].map(num);
    return ef.some((v) => v != null) ? ef.map((v) => v ?? '—').join('/') : null;
  };
  return (
    <>
      {lista.map((a, i) => (
        <div className="best-secao best-secao--lista best-secao--ataque" key={(a.slug || a.nome) + '_' + i}>
          <h4 className="best-secao-titulo">{(en ? 'Attack · ' : 'Ataque · ') + a.nome}</h4>
          <ul className="best-lista">
            <BestLinha rotulo={en ? 'Dexterity' : 'Destreza'} valor={destreza(a)} />
            <BestLinha rotulo={en ? 'Damage' : 'Dano'} valor={num(a.dano_100)} />
          </ul>
        </div>
      ))}
    </>
  );
}

/* ── BestDescricao — a descrição com o título "Descrição" (26/09/2026) ──
   "Já que você colocou o texto 'Efeito', coloque acima o texto 'Descrição'.
   Isso vale para habilidades, magias, etc." (usuário) — a mesma seção, com o
   mesmo subtítulo das outras, em toda janela de catálogo. `vazio`: o texto
   que aparece quando não há descrição (a criatura diz "Sem descrição ainda.");
   sem ele, a seção inteira some. */
function BestDescricao({ texto, lang, vazio }) {
  const tem = texto != null && String(texto).trim() !== '';
  if (!tem && !vazio) return null;
  return (
    <div className="best-secao best-secao--descricao">
      <h4 className="best-secao-titulo">{lang === 'en' ? 'Description' : 'Descrição'}</h4>
      {tem
        ? <TextoDoBanco texto={texto} className="best-desc" />
        : <p className="best-desc" style={{ opacity: 0.55 }}>{vazio}</p>}
    </div>
  );
}

/* Siglas que o banco guarda, por extenso — para os VALORES das listas
   (o atributo de ajuste de uma arma é "FOR"; o grupo de uma técnica, "CM,CL"). */
const SIGLA_ATRIBUTO_EXTENSO = {
  INT: ['Intelecto', 'Intellect'], AUR: ['Aura', 'Aura'], CAR: ['Carisma', 'Charisma'],
  FOR: ['Força', 'Strength'], FIS: ['Físico', 'Physique'], AGI: ['Agilidade', 'Agility'],
  PER: ['Percepção', 'Perception'],
};
/* Atributo do item em sigla curta (28/09/2026: "deve mostrar 'Agi' ao invés
   de 'AGI'"): só a primeira letra maiúscula. */
function siglaAtributoItem(v) {
  if (v == null || String(v).trim() === '') return null;
  const s = String(v).trim().toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function atributoPorExtenso(v, en) {
  if (v == null || v === '') return null;
  const chave = String(v).trim().toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const par = SIGLA_ATRIBUTO_EXTENSO[chave];
  if (par) return en ? par[1] : par[0];
  // Chave por nome ("forca") — o formato de habilidades.ajuste.
  const porNome = (typeof ATRIBUTOS_LABEL !== 'undefined' && ATRIBUTOS_LABEL[String(v).trim().toLowerCase()]) || null;
  return porNome || String(v);
}
/* A SIGLA DA ARMADURA (01/12/2026, usuário: "A sigla das armaduras, assim como
   das armas, será AL (armadura leve), AM (armadura média), AP (armadura
   pesada)"). Só na tela: o banco segue com L/M/P, que é o que o motor lê.
   "Livre" fica como está. */
function siglasDeArmadura(v) {
  if (v == null || v === '') return null;
  return String(v).split(',').map((s) => s.trim()).filter(Boolean)
    .map((s) => (/^[LMP]$/i.test(s) ? 'A' + s.toUpperCase() : s)).join(', ');
}


/* Alcance da magia abreviado (26/09/2026: "'5 quilômetros' vira '5 km'"):
   quilômetros → km, metros → m. "Toque", "Pessoal", "Variável" passam. */
function abreviarAlcance(v) {
  if (v == null || v === '') return v;
  return String(v)
    .replace(/(\d)\s*quil[ôo]metros?\b/gi, '$1 km')
    .replace(/(\d)\s*metros?\b/gi, '$1 m');
}

/* ── Eficácia da arma contra cada armadura (26/09/2026) ──
   "Ao abrir um item de arma, é preciso informar se a arma é boa contra
   armaduras leves, armaduras médias e armaduras pesadas." (usuário)
   São os modificadores dano_l / dano_m / dano_p da arma — o que ela soma à
   coluna de ataque contra aquele tipo de armadura (colunaAtaque, 12-batalha).
   Positivo = boa, zero = normal, negativo = fraca; o número vem junto. */
function eficaciaContraArmadura(v, en) {
  if (v == null || v === '' || !Number.isFinite(Number(v))) return null;
  const n = Number(v);
  const num = n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '0';
  const palavra = n > 0 ? (en ? 'Good' : 'Boa') : n < 0 ? (en ? 'Weak' : 'Fraca') : (en ? 'Normal' : 'Normal');
  return `${palavra} (${num})`;
}
function ehArma(it) {
  return !!it && (it.categoria_equip === 'arma' || it.grupo === 'Armas');
}

/* "CM,CL" → "CM, CL": a sigla como o banco guarda, só com o espaço. */
function siglasDeArma(v) {
  if (v == null || v === '') return null;
  return String(v).split(',').map((p) => p.trim()).filter(Boolean).join(', ');
}

/* O GRUPO DE ARMAS POR EXTENSO (27/10/2026, pedido do usuário: 'Grupo "PM"
   vira "Perfuração Média"'). A sigla é de quem já conhece a tabela; na ficha
   do item ela era duas letras sem nada que as explicasse. Os nomes já
   existiam — GRUPOS_ARMAS em 01-core/game-data.jsx —, só não eram lidos aqui.

   Sigla fora da tabela passa inteira: dado estranho no catálogo aparece como
   está, em vez de sumir. */
function gruposDeArmaPorExtenso(v, en) {
  if (v == null || v === '') return null;
  const mapa = (typeof GRUPOS_ARMAS_BY_SIGLA !== 'undefined' && GRUPOS_ARMAS_BY_SIGLA)
    || window.GRUPOS_ARMAS_BY_SIGLA || {};
  const nomes = String(v).split(',').map((p) => p.trim()).filter(Boolean).map((sigla) => {
    const g = mapa[sigla.toUpperCase()];
    return g ? (en ? g.nomeEn : g.nome) : sigla;
  });
  return nomes.length ? nomes.join(', ') : null;
}

/* O alcance do item é em METROS — é a unidade que a batalha usa para medir
   distância ("os alcances em metros valem igual", 12-batalha) e a que as
   magias já escrevem. O número sozinho não dizia de que unidade falava
   (27/10/2026, pedido do usuário: "Alcance adicione o 'm' após o número"). */
function alcanceEmMetros(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return null;
  return `${String(n).replace('.', ',')} m`;
}

/* ── separarItensNecessarios — a lista de componentes sai da descrição ──
   "No caso das magias, Itens necessários será extraído da descrição e irá
   virar um item na lista." (usuário, 26/09/2026)

   42 das 235 magias terminam a descrição com "Itens necessários: Vela (7),
   Hidromel (1)." — às vezes "Itens necessários para:" ou "para o ritual:", às
   vezes na mesma linha do parágrafo anterior (conferido no banco em
   26/09/2026: a frase é sempre a ÚLTIMA). Devolve o texto sem ela e a lista,
   sem o ponto final. Descrição sem a frase passa intacta, itens = null. */
const RE_ITENS_NECESSARIOS = /\s*Itens necess[áa]rios[^:\n]*:\s*([^\n]+?)\.?\s*$/i;
function separarItensNecessarios(descricao) {
  const texto = descricao == null ? '' : String(descricao);
  const m = texto.match(RE_ITENS_NECESSARIOS);
  if (!m) return { texto: descricao, itens: null };
  return { texto: texto.slice(0, m.index).trimEnd(), itens: m[1].trim() };
}

/* ── categoriaTecnica — Básica ou Especializada ──
   Coluna própria (tecnicas.tipo) desde 22/10/2026, como o tipo das magias:
   a permissão saiu ("Organize da mesma forma que você fez com as magias").
   O banco foi preenchido UMA vez pela regra de 26/09/2026 — especializada é
   a técnica que só academias/guildas aprendiam. Sem tipo, básica. */
function categoriaTecnica(t) {
  return (t && t.tipo) === 'Especializada' ? 'especializada' : 'basica';
}

/* O FILTRO DO MENU com profissão (29/09/2026): "Básica|Mago" — o tipo, uma
   barra e a profissão (ADMIN_MENU, 01-core/constants.jsx). Sem barra, é só o
   tipo, como sempre foi. */
function separarFiltroMenu(filtro) {
  const [tipo, profissao] = String(filtro || '').split('|');
  return { tipo: tipo || '', profissao: profissao || '' };
}

/* Ícone da MAGIA pelo tipo, ao lado do nome na tabela (26/09/2026, "adicione o
   ícone … para os outros menus também"). Não reusa CHIP_ICON: lá Perdida é
   ti-eye-off, que na tabela se confundiria com o olho de visibilidade. */
const ICONE_TIPO_MAGIA = { 'Básica': 'ti-wand', 'Ancestral': 'ti-hourglass', 'Perdida': 'ti-book-off' };
/* O ícone ao lado do nome (26/09/2026) — mesmo desenho do ícone do item. */
function IconeDoNome({ icone }) {
  return <i className={'ti ' + (icone || 'ti-point') + ' best-item-ic'} aria-hidden="true" />;
}

/* ── Mapa de ícones Tabler por categoria/contexto ── */
const CHIP_ICON = {
  // "All" universal
  all:           'ti-list',
  // Criaturas
  Animal:        'ti-paw',
  Celestial:     'ti-star',
  Civilizado:    'ti-building',
  'Construído':  'ti-robot',
  // Demônio virou Infernal em 28/09/2026 (a mesma classe).
  Infernal:      'ti-flame',
  'Dragão':      'ti-fish-bone',
  Elemental:     'ti-tornado',
  Morto:         'ti-skull',
  'Místico':     'ti-sparkles',
  // Magias
  'Básica':      'ti-wand',
  Perdida:       'ti-eye-off',
  Ancestral:     'ti-hourglass',
  // Habilidades
  Profissional:  'ti-briefcase',
  'Subterfúgio': 'ti-mask',
  Manobra:       'ti-swords',
  'Influência':  'ti-messages',
  Conhecimento:  'ti-book',
  Geral:         'ti-circles',
  // Técnicas
  Intermitente:  'ti-refresh',
  Livre:         'ti-wind',
  'Único':       'ti-diamond',
  // Itens
  Animais:       'ti-paw',
  Armaduras:     'ti-shield',
  Armas:         'ti-sword',
  'Consumíveis': 'ti-bottle',
  Diario:        'ti-notebook',
  Instrumentos:  'ti-music',
  Itens:         'ti-box',
  Minerais:      'ti-diamond',
  Moedas:        'ti-coins',
  Propriedades:  'ti-home',
  Recipientes:   'ti-bucket',
  'Serviços':    'ti-tools',
  Transportes:   'ti-horse',
  Vestimentas:   'ti-shirt',
};

/* ── ChipIcon — chip que mostra só ícone + tooltip abaixo ── */
function ChipIcon({ value, label, active, onClick, _icon }) {
  const [tip, showTip, hideTip] = useBestTip();
  const icon = _icon || CHIP_ICON[value] || 'ti-tag';
  return (
    <>
      <button type="button"
        className={'best-chip best-chip--icon' + (active ? ' is-active' : '')}
        onClick={onClick}
        onMouseEnter={(e) => showTip(e, label)}
        onMouseLeave={hideTip}
        aria-label={label}
        title=""
      >
        <i className={'ti ' + icon} aria-hidden="true" />
      </button>
      <BestTip tip={tip} />
    </>
  );
}

/* Por que a lista está vazia?

   O texto de vazio das 5 listas sempre disse "nada corresponde à busca" —
   certo quando há busca, errado quando não há. No modo jogador o caso comum
   é justamente esse: o jogador não tem personagem, ou tem personagem que
   não conhece nada daquele catálogo. Dizer 'Nenhuma magia corresponde a ""'
   faz parecer defeito de busca, quando é a resposta certa do sistema.

   Spec §2: "jogador sem personagem nenhum vê as abas vazias. A tela diz
   isso em texto, em vez de fingir que o catálogo não existe." */
function textoListaVazia({ query, modoJogador, lang, oQue, oQueEn }) {
  const buscando = !!(query && query.trim());
  if (buscando) {
    return lang === 'en'
      ? `No ${oQueEn} matches "${query}".`
      : `Nenhum resultado para "${query}" em ${oQue}.`;
  }
  if (modoJogador) {
    return lang === 'en'
      ? `Your characters don't know any ${oQueEn} yet.`
      : `Seus personagens ainda não conhecem ${oQue}.`;
  }
  return lang === 'en' ? `No ${oQueEn} here yet.` : `Nada em ${oQue} ainda.`;
}

/* Quebra um texto do banco em parágrafos.

   O campo `descricao` (e `efeito`) é digitado com quebras de linha, e até
   11/09/2026 ia inteiro dentro de um <p> — HTML colapsa \n em espaço, então
   tudo virava um bloco corrido. Pedido do usuário: "a descrição das magias,
   itens, etc, devem respeitar a formatação do texto (parágrafos)".

   A REGRA VEM DOS DADOS, não da convenção Markdown. Conferi o banco em
   11/09/2026: 36 magias, 6 criaturas e 1 item têm quebra de linha na
   descrição, e ZERO registros — em qualquer tabela — usam linha em branco.
   Ou seja, quem escreveu esses textos separa parágrafo com um \n simples.
   Tratar \n como <br> e exigir linha em branco pra parágrafo, que é o
   costume do Markdown, deixaria os 43 registros existentes exatamente como
   estão hoje: um bloco só, agora com quebras apertadas. Então aqui QUALQUER
   quebra abre parágrafo novo, e sequências de quebras contam como uma.

   Devolve array de strings, uma por parágrafo. Função pura de propósito —
   a renderização é de quem chama. */
function paragrafosDe(texto) {
  return String(texto == null ? '' : texto)
    .replace(/\r\n?/g, '\n')
    .split(/\n+/)
    .map((linha) => linha.trim())
    .filter((linha) => linha !== '');
}

/* Texto do banco com os parágrafos preservados. Substitui o <p>{texto}</p>
   cru que existia nas 5 listas. Sem texto, não renderiza nada — os call
   sites já faziam `texto && <p>`, e manter isso aqui evita <p> vazio. */
function TextoDoBanco({ texto, className, prefixo }) {
  const paragrafos = paragrafosDe(texto);
  if (!paragrafos.length) return null;
  return paragrafos.map((p, i) => (
    <p className={className} key={i}>{i === 0 && prefixo ? prefixo : null}{p}</p>
  ));
}

/* Quantas linhas cabem na altura visível — a CONTA, separada do hook pra
   poder ser testada sem DOM.

   O clamp em `top` é o conserto de um bug real (11/09/2026): `top` vem de
   getBoundingClientRect(), ou seja, é relativo à VIEWPORT e fica NEGATIVO
   quando a página está rolada. Sem clamp, `innerHeight - top` cresce junto
   com a rolagem e a página passa a "caber" dezenas de linhas.

   O sintoma era enganoso — aparecia ao CLICAR numa linha, não ao rolar —
   porque a conta só é refeita quando algo re-renderiza. Rolar sozinho não
   re-renderiza; expandir uma linha sim. Então a rolagem ficava represada e
   o efeito estourava no clique seguinte, junto com a navegação indo pra
   página 1 (totalPages cai pra 1 quando a página incha). */
function linhasQueCabem(m) {
  const alturaUtil = m.innerHeight - Math.max(0, m.top) - m.reserved - m.headH;
  return Math.max(m.min, Math.floor(alturaUtil / m.rowH));
}

/* DEZ LINHAS, SEMPRE (20/09/2026): "nas tabelas de técnicas, magias,
   habilidades, etc, eu quero 10 itens por página."

   Este hook media a altura visível e ajustava a página ao que coubesse na
   tela. A ideia era boa e o preço era alto: o número de linhas mudava com o
   tamanho da janela, com a rolagem e ao expandir uma linha, então a mesma
   tabela paginava diferente em cada máquina — e a página atual saltava
   sozinha quando a conta mudava (ver o comentário de linhasQueCabem, que
   documenta um bug inteiro nascido disso).

   Número fixo resolve os dois: previsível para quem usa, estável para quem
   mantém. `opts.fallback` continua sendo a porta para quem precisar de outro
   valor; hoje todos os chamadores usam 10.

   `linhasQueCabem` fica logo acima, ainda testada: a conta não tem culpa, e
   um dia pode voltar a servir para outra coisa. */
function useFitPageSize(wrapRef, opts) {
  return (opts && opts.fallback) || 10;
}

/* Ordenação por clique no cabeçalho. */
function useSort(data) {
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState('asc');
  const toggleSort = (key) => {
    setSortKey((prev) => { if (prev === key) { setSortDir((d) => d === 'asc' ? 'desc' : 'asc'); return key; } setSortDir('asc'); return key; });
  };
  const sorted = React.useMemo(() => {
    if (!sortKey || !data) return data || [];
    return [...data].sort((a, b) => {
      const va = a[sortKey] ?? '';
      const vb = b[sortKey] ?? '';
      const cmp = typeof va === 'number' && typeof vb === 'number'
        ? va - vb
        : String(va).localeCompare(String(vb), 'pt-BR', { sensitivity: 'base', numeric: true });
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [data, sortKey, sortDir]);
  return { sorted, sortKey, sortDir, toggleSort };
}

/* Cabeçalho clicável com indicador de ordenação. */
function SortHead({ col, sortKey, sortDir, toggleSort, children }) {
  const active = sortKey === col;
  return (
    <th onClick={() => toggleSort(col)} style={{ cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap' }}>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        {children}
        <span style={{ fontSize: 'var(--fs-2xs)', opacity: active ? 1 : 0.3, color: active ? '#B59136' : 'inherit' }}>
          {active && sortDir === 'desc' ? '▼' : '▲'}
        </span>
      </span>
    </th>
  );
}


/* Gate de admin da interface.
   CONVENIÊNCIA, não segurança: quem impede a escrita é a RLS, gated em
   eh_admin() no banco. Este hook decide só se o lápis aparece. Um usuário
   comum que forje a chamada leva erro do Postgres.

   Chama a RPC em vez de comparar o e-mail no cliente de propósito: a
   definição de quem é admin fica com uma dona só. Comparar aqui duplicaria
   a regra em dois lugares que podem divergir. */
function useEhAdmin() {
  const [ehAdmin, setEhAdmin] = useState(false);
  useEffect(() => {
    let vivo = true;
    supabaseClient.rpc('eh_admin').then(({ data, error }) => {
      if (vivo && !error) setEhAdmin(data === true);
    })
      // Rejeição (falha de rede, não só {error} no retorno normal) sem catch
      // vira unhandled rejection. `false` já é o estado default/seguro —
      // não há controle de admin pra vazar, então só engole o erro.
      .catch(() => {});
    return () => { vivo = false; };
  }, []);
  return ehAdmin;
}

// ── BestPageHeader — header topo do card (fp-card-top) ──────────────────────
// `right` é opcional: as 5 listas passam o botão "Novo" do admin ali quando
// ehAdmin — BestPageHeader é privado deste arquivo, então isso não afeta
// nenhum outro consumidor.
/* Título Sozinho (22/10/2026): o nome da página já está no cabeçalho do
   console (Cinzel, no alto). Repeti-lo aqui, com um rótulo em caixa-alta por
   cima ("COMÉRCIO / Armas" sob "Armas"), era a mesma informação duas vezes.
   O cabeçalho do quadro fica só com a busca e as ações; o título continua no
   DOM para leitor de tela, que entra pela lista. */
/* O LIVRO DE REGRAS NO PADRÃO NOVO (23/10/2026, opção A aprovada na prévia):
   lista de nomes à esquerda e a ficha num painel à direita, e o trilho no alto
   (as cinco seções + a busca). PainelLivroCtx diz a quem está dentro de uma
   página do Livro onde fica o painel; `desligado` vale para a lista escondida
   que a busca do menu monta só para abrir a janela (ver shell.jsx). */
const PainelLivroCtx = React.createContext({ el: null, desligado: false, dentro: false });
function LivroLayout({ children }) {
  const pai = React.useContext(PainelLivroCtx);
  const [el, setEl] = useState(null);
  if (pai.desligado) return children;
  return (
    <PainelLivroCtx.Provider value={{ el, desligado: false, dentro: false }}>
      <div className="livro-corpo">
        <div className="livro-lista">{children}</div>
        <aside ref={setEl} className="bau-painel livro-painel" aria-label="Ficha" />
      </div>
    </PainelLivroCtx.Provider>
  );
}
/* `trilho` (15/11/2026): no Compêndio, a barra é a da Ambientação — as
   páginas antes da busca e do +, e o filtro depois, numa pílula só dentro da
   página (ver trilhoLivro em 10-shell). `right` é o BestBuscaENovo da lista. */
function BestPageHeader({ eyebrow, title, right, trilho = null }) {
  const ctx = React.useContext(PainelLivroCtx);
  if (ctx.desligado) return <h2 className="mn-so-leitor">{title}</h2>;
  if (trilho) {
    return (
      <div className="diario-pagina-barra cartoes-barra livro-trilho trilho-unido">
        <h2 className="mn-so-leitor">{title}</h2>
        {React.isValidElement(right) ? React.cloneElement(right, { antes: trilho.antes, depois: trilho.depois }) : right}
      </div>
    );
  }
  return (
    <div className="fp-card-top">
      <header className="ms-header ficha-page-header best-header-so-acoes">
        <h2 className="mn-so-leitor">{title}</h2>
        {right}
      </header>
    </div>
  );
}

// ── BestBotaoNovo — o + do admin nas 5 listas ──────────────────────────────
// Convenção compartilhada: o + no cabeçalho abre o editor em criação
// (linha null); o lápis, que abre em edição, fica no cabeçalho da janela
// do registro desde 26/09/2026.
// Só o símbolo desde 14/09/2026 (pedido do usuário); "Novo" fica no
// aria-label, para leitor de tela e teste.
// `dica`: o tooltip do + (14/09/2026) — "Nova magia", "Novo item"... Sem ela,
// cai no "Novo" do ADMIN_COPY.
function BestBotaoNovo({ ac, onClick, dica }) {
  const [tip, abrirTip, fecharTip, manterTip] = useTooltip(60);
  return (
    <>
      <button type="button" className="btn-icon btn-sm best-botao-novo"
        onClick={() => { fecharTip(); onClick(); }}
        aria-label={ac.editorNovo}
        {...propsTip(abrirTip, fecharTip, dica || ac.editorNovo)}>
        <i className="ti ti-plus" aria-hidden="true" />
      </button>
      <Tooltip tip={tip} onEnter={manterTip} onLeave={fecharTip} />
    </>
  );
}

/* Busca + botão +, juntos no cabeçalho (14/09/2026). "Remova os botões de
   filtro, e também o contador '1034 de 1034', e o botão de buscar fica ao lado
   do botão '+ novo'." A barra que ficava abaixo do título (busca, chips de
   filtro e contador) saiu das 5 listas; sobrou a busca, que sobe para cá. */
/* `ferramentas` (14/09/2026): Verificação, Sugestões e Estudo, que eram faixas
   recolhíveis abaixo do cabeçalho, viraram botões entre a busca e o + — cada
   um abre a sua janela (BestPainelModal, painel-modal.jsx). */
/* `antes` (04/11/2026): o que vem ANTES da busca, na mesma pílula — os botões
   de página da Ambientação, para o trilho ser um só, como o da ficha. */
/* `depois` (15/11/2026): o que vem DEPOIS do + — o filtro do Compêndio. */
/* A BUSCA NUMA PÍLULA PRÓPRIA (15/11/2026, usuário: "Os botões de '- +' do
   mapa ficam em um trilho separado, eu gostei dessa ideia. Separe o campo de
   busca do trilho superior da mesma forma (em todos os trilhos)"). Com
   `antes`, são duas pílulas lado a lado: as páginas, e a busca com o + — o
   respiro entre elas vem do gap da .cartoes-barra. */
function BestBuscaENovo({ ac, placeholder, query, setQuery, podeCriar, onNovo, dicaNovo, ferramentas, antes = null, depois = null }) {
  const { Input } = (typeof UI !== 'undefined' ? UI : {});
  const busca = (
    <div className="best-header-acoes">
      <div className="best-search">
        <i className="ti ti-eye busca-ic" aria-hidden="true" />
        {Input && <Input type="search" placeholder={placeholder} value={query} onChange={(e) => setQuery(e.target.value)} />}
      </div>
      {ferramentas}
      {podeCriar && <BestBotaoNovo ac={ac} onClick={onNovo} dica={dicaNovo} />}
      {depois}
    </div>
  );
  if (!antes) return busca;
  return (
    <>
      <div className="best-header-acoes">{antes}</div>
      {busca}
    </>
  );
}

/* A TABELA NO LUGAR DOS CARTÕES (03/12/2026, usuário: "Quero esse mesmo
   padrão [a tabela da Nova batalha] substituindo os cards de compêndio [...]
   Teremos 6 colunas na página"). Cada entrada vira uma linha do QuadroDeLinhas
   (01-core): a casinha do número de cada tipo (Est. da criatura, Custo da
   magia/técnica/habilidade, o preço do item na moeda maior) e o nome; o olho
   de quem pode ver fica no canto. Sem pintura: ela está na janela que o
   clique abre. 48 por folha = 8 fileiras de 6, como as 8 da Nova batalha.
   `cartoes`: [{ chave, nome, rotulo, numero, canto, titulo }]. */
const LIVRO_POR_PAGINA = 48;
/* A TABELA DO COMPÊNDIO (05/12/2026, usuário: "Troque pelo artifact."). As
   cinco listas deixam o quadro de 6 colunas de 03/12 (acima) e passam à
   tabela da proposta — QuadroTabela, 01-core/quadro-tabela.jsx: um grupo por
   vez nos filtros do alto, as colunas do grupo, ordenar no cabeçalho, o nome
   inteiro. O usuário sabia que a proposta desfazia os pedidos de 03/12 e a
   escolheu; a Ambientação e a Ficha seguem no quadro de linhas.
   O GRUPO VEM DA BUSCA (06/12/2026, usuário: "ao invés dele [o botão de
   filtro], porque não usamos o filtro dentro do buscar, apenas digitando o
   grupo que queremos filtrar?"): os chips saíram. Cada lista passa o texto
   por buscaDoLivro antes de filtrar — o nome do grupo digitado vira o grupo,
   o resto busca dentro dele. */
function buscaDoLivro(query, linhas, grupoDe) {
  const f = (typeof grupoNaBusca === 'function' ? grupoNaBusca : window.grupoNaBusca);
  return f ? f(query, linhas, grupoDe) : { grupo: null, resto: String(query || '').trim() };
}
function soDoGrupo(linhas, grupoDe, grupo) {
  const f = (typeof linhaNoGrupo === 'function' ? linhaNoGrupo : window.linhaNoGrupo);
  return grupo && f ? (linhas || []).filter((l) => f(l, grupoDe, grupo)) : (linhas || []);
}
function LivroTabela({ linhas, grupo = null, chaveDe, grupoDe, colunasDe, cantoDe = null, onAbrir, sel = null, versao = null, lang }) {
  const Tabela = (typeof QuadroTabela === 'function' ? QuadroTabela : window.QuadroTabela);
  return <Tabela linhas={linhas} grupo={grupo} chaveDe={chaveDe} nomeDe={(l) => l.nome} cantoDe={cantoDe} grupoDe={grupoDe}
    colunasDe={colunasDe} onAbrir={onAbrir} sel={sel} versao={versao} lang={lang} />;
}
/* O preço do item na casinha: a moeda maior que ele alcança, com a fração
   das menores (2 300 latões = 2,3 ouro). O valor inteiro fica no title. */
function precoNaCasinha(latoes, en) {
  const v = Math.max(0, Math.round(Number(latoes) || 0));
  if (!v) return null;
  const [div, rot] = v >= 1000 ? [1000, en ? 'Gold' : 'Ouro'] : v >= 100 ? [100, en ? 'Silver' : 'Prata']
    : v >= 10 ? [10, en ? 'Copper' : 'Cobre'] : [1, en ? 'Brass' : 'Latão'];
  return { rotulo: rot, numero: (v / div).toLocaleString(en ? 'en-US' : 'pt-BR', { maximumFractionDigits: 2 }) };
}
const _partes = (...xs) => xs.filter((x) => x != null && String(x).trim() !== '' && x !== '—');

/* ── AS COLUNAS DE CADA LISTA ─────────────────────────────────────────────
   As colunas de 05/12 ("Colunas propostas" do artifact) saíram em 09/12/2026:
   toda lista do Compêndio é só nome e grupo (colunasSoNomeEGrupo, abaixo). */
const _iniciarMaiuscula = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);
/* Só as classes de armadura que dificultam (M, P): o "N" da coluna é outra
   regra — exige ter comprado — e não é restrição de armadura. "Média, Pesada";
   sem restrição, null. */
function restricaoDeArmaduraTexto(l, en) {
  const restricao = (typeof window !== 'undefined' && window.restricaoDaHabilidade) || null;
  const classes = (typeof CLASSE_ARMADURA_NOME !== 'undefined' ? CLASSE_ARMADURA_NOME : window.CLASSE_ARMADURA_NOME) || {};
  const r = restricao ? restricao(l).armaduras : [];
  return r.length ? r.map((s) => _iniciarMaiuscula((classes[s] || [s, s])[en ? 1 : 0])).join(', ') : null;
}
/* SÓ O NOME E O GRUPO DO LADO DE FORA (09/12/2026, usuário: "Do lado de fora,
   deixe apenas o nome e grupo (no caso de habilidades)"; e, no padrão de
   janelas, "Só nome e grupo" também em magias, técnicas e itens). Nenhuma
   coluna própria: a tabela põe a do grupo sozinha (QuadroTabela, 01-core) e
   o resto mora na janela. Desfaz, com o aval do usuário, as colunas do
   artifact de 05/12. As criaturas também, desde a mesma data (usuário:
   "1 - Sim", à pergunta se a lista de criaturas fica só com nome e grupo). */
function colunasSoNomeEGrupo() { return []; }
/* O OLHO e o LÁPIS de cada linha (BestBotaoPermissao, BestBotaoEditar)
   saíram em 26/09/2026: "remove o ícone de lápis da tabela, o ícone de lápis
   deve aparecer do lado do x de fechar o modal, com a mesma aparência do x".
   Moram agora no cabeçalho da janela — ver `acoes` no BestDetalheModal. */

/* ── CriaturaCorpo — o corpo da janela da criatura (09/12/2026) ──────────
   O PADRÃO DE JANELAS (usuário, 09/12/2026: "Precisamos padronizar o sistema,
   hoje temos compêndio e ficha do personagem, modo mestre e modo jogador, todos
   mostrando as mesmas informações de formas diferentes"). Era o miolo da
   linha expandida de CriaturasList; saiu para cá para a Ambientação (13-diario,
   CriaturaFicha) abrir a MESMA criatura que o Compêndio, e não uma cópia com
   rótulos próprios. Carrega sozinho as armas e os catálogos de habilidade,
   técnica e magia — uma vez por janela aberta.
   `semDescricao`: quem já desenhou a descrição acima (o Diário) pede sem. */
function CriaturaCorpo({ row, lang, semDescricao = false }) {
  const fmt = (v) => (v === null || v === undefined || v === '' ? '—' : v);
  const [tipStat, mostrarTipStat, esconderTipStat] = useBestTip();
  // A técnica, habilidade ou magia aberta por cima da ficha da criatura (28/09/2026).
  const [consultaFicha, setConsultaFicha] = useState(null);
  /* Armas do catálogo para montar os ataques da linha expandida — uma arma,
     um ataque (ataquesDaCriatura). Só carrega na primeira expansão. Enquanto
     não chega, ataquesDaCriatura cai no ataque único das colunas gravadas. */
  const [armasPorSlug, setArmasPorSlug] = useState(null);
  const [catalogosFicha, setCatalogosFicha] = useState(null);
  /* SEM o filtro `grupo = 'Armas'` desde 17/09/2026: a mesma leitura serve
     agora a DUAS seções da ficha. Ataques só quer armas, mas Equipamentos
     mostra o nome de qualquer peça que a criatura vista — e uma armadura
     ficaria como slug cru ("cota-de-malha") se o catálogo viesse filtrado.
     Uma leitura paginada a mais por tela é mais barato que duas leituras. */
  useEffect(() => {
    if (typeof fetchTabelaPaginada !== 'function') return undefined;
    let cancelado = false;
    fetchTabelaPaginada('itens', { colunas: 'slug, nome, grupo, dano, dano_l, dano_m, dano_p, ajuste_atributo' })
      .then(({ data }) => {
        if (cancelado) return;
        const m = {};
        (data || []).forEach((it) => { m[it.slug] = it; });
        setArmasPorSlug(m);
      });
    return () => { cancelado = true; };
  }, [row && row.id]);

  /* ── Catálogos das seções Habilidades, Técnicas e Magias (17/09/2026) ────
     O banco guarda só os NOMES na linha da criatura ("Sentidos, Rastrear"); o
     número sai do estágio e dos atributos, pelas mesmas funções da batalha
     (o trio ...DaCriaturaCrua). Para isso é preciso o catálogo de cada um.

     Preguiçoso e uma vez só, no mesmo molde do armasPorSlug acima: quem abre
     a tela para buscar uma criatura não paga por três leituras que só a ficha
     usa. As três em paralelo — não dependem uma da outra. */
  useEffect(() => {
    
    let cancelado = false;
    (async () => {
      const [habs, tecs, mags] = await Promise.all([
        supabaseClient.from('habilidades').select('*'),   // a linha inteira: a consulta mostra as Características do Compêndio (09/12/2026)
        supabaseClient.from('tecnicas').select('key, nome, uso, efeito, descricao, grupo_armas, grupo_armaduras'),
        supabaseClient.from('magias').select('key, nome, descricao'),
      ]);
      if (cancelado) return;
      const porKey = (rows) => {
        const m = {};
        (rows || []).forEach((r) => { if (r && r.key) m[r.key] = r; });
        return m;
      };
      setCatalogosFicha({
        habilidadesByKey: porKey(habs.data),
        tecnicasByKey: porKey(tecs.data),
        magiasByKey: porKey(mags.data),
      });
    })();
    return () => { cancelado = true; };
  }, []);

  /* ── A FICHA EM SEÇÕES (17/09/2026) ────────────────────────────────────
     "O restante das informações eu quero descritas, use cards depois de cada
     subtítulo (com tooltip)." (usuário, que ditou as oito seções e a ordem)

     ⚠️ RÓTULOS POR EXTENSO. Isto REVERTE 15/09/2026 ("padronize o tamanho dos
     atributos, abreviando as palavras"), o pedido que criou os EF/RF/AGI. Eles
     existiam porque cada card era uma célula de faixa apertada, do tamanho da
     coluna da tabela; agora as seções são largas e o nome inteiro cabe. Quem
     encontrar aquele comentário antigo em outro lugar: ele valia para a faixa
     única, que não existe mais aqui.

     O tooltip diz O QUE O CAMPO É — decisão do usuário entre explicar o campo
     e mostrar a conta. Para habilidade, técnica e magia, a explicação é a
     `descricao` do próprio catálogo, que já existe e já é mantida.

     `armadura` é a única de valor TEXTO nas Informações, e mostra a SIGLA que
     o banco guarda (L/M/P). Chegou a mostrar a palavra, traduzida pelo mapa do
     editor de catálogo; o usuário preferiu a sigla ("Leve = L", 17/09/2026), e
     com isso decodificá-la passou a ser trabalho do tooltip — que é por onde o
     card diz "L leve, M médio, P pesado". */
  const en = lang === 'en';
  const fmtAltura = (v) => (v == null || v === ''
    ? '—'
    /* Vírgula decimal, e sem ",00" no metro inteiro (09/12/2026, usuário:
       "No modal de criaturas, não adicione ',00' na altura"): 2m, 0,80m. */
    : (Number.isInteger(Number(v)) ? String(Number(v)) : Number(v).toFixed(2).replace('.', ',')));
  /* A unidade vai no valor desde 26/09/2026 ("4kg", "0,80m"), colada ao
     número. Peso sem casas fixas: 4kg, 0,5kg. */
  const fmtAlturaM = (v) => (v == null || v === '' ? '—' : fmtAltura(v) + 'm');
  const fmtPeso = (v) => (v == null || v === '' || !Number.isFinite(Number(v))
    ? '—'
    : String(Number(v)).replace('.', ',') + 'kg');

  /* "Grupo Pequeno" → "Pequeno" (17/09/2026). O rótulo do card já é "Grupo";
     o prefixo no valor gastava metade da caixa repetindo a palavra. Só o
     prefixo sai — "Solitário", que não o tem, passa intacto, e um valor novo
     na coluna `coletivo` que não comece com "Grupo " também. */
  // Parte por parte: o grupo pode ter vários desde 26/09/2026.
  const semPrefixoGrupo = (v) => (v == null || v === ''
    ? v
    : String(v).split(',').map((p) => p.trim().replace(/^Grupo\s+/i, '')).filter(Boolean).join(', '));

  /* O trio cri-based vive em 12-batalha, que carrega DEPOIS desta fase. Em
     tempo de render isso não é problema (main.tsx já carregou tudo), mas uma
     tela que monte só o bestiário — como bestiario-admin.test.jsx faz —
     encontraria `window.MotorBatalha` indefinido e quebraria a linha
     expandida inteira.

     Guarda com `typeof`, a mesma convenção dos outros globais entre fases
     (ver `iconeTipoCriatura` em 12-batalha/tabuleiro.jsx): sem o motor, as
     três seções que dependem dele vêm vazias, e o resto da ficha — que é a
     maior parte — continua de pé. Degradar é melhor que sumir. */
  const doMotor = (fn, ...args) => {
    const m = (typeof MotorBatalha !== 'undefined' && MotorBatalha)
      || (typeof window !== 'undefined' && window.MotorBatalha);
    return (m && typeof m[fn] === 'function') ? (m[fn](...args) || []) : [];
  };

  const SECOES_DA_FICHA = (row) => {
    const cri = catalogosFicha || {};
    /* `card(rotulo, valor, nomeInteiro, explicacao)`.
       O tooltip junta os dois últimos: quando o rótulo é uma SIGLA (Int, EF), o
       nome inteiro vem primeiro — é a primeira coisa que alguém quer ao parar
       o mouse num "Int" —, e a explicação vem depois. Onde o rótulo já é a
       palavra (Características, Habilidades, Ataques), `nomeInteiro` é null e
       sobra só a explicação: repetir "Estágio — Estágio" não informa nada.

       O par sigla+tooltip é o pedido de 17/09/2026 ("Int (tooltip Intelecto)");
       a explicação é o de mais cedo no mesmo dia, quando o usuário escolheu
       que o tooltip diz "o que aquilo significa". As duas coisas cabem juntas
       e nenhuma precisou ser desfeita. */
    /* `icone` (5º arg, 17/09/2026): quando presente, o VALOR do card é o
       glifo em vez do texto — é o pedido "para a classe, use o ícone, para o
       elemento, use os ícones". O texto correspondente vai para o tooltip
       (via `nomeInteiro`), e é obrigatório fazer isso: um ícone sozinho não se
       explica, e "Classe: 🐴" sem legenda vale menos que a palavra. */
    /* `abrir` (28/09/2026): a linha de Técnica, Habilidade ou Magia abre a
       janela de consulta dela ao ser clicada — era tooltip. { tipo, item, valor }. */
    const card = (label, val, nomeInteiro, explicacao, icone, abrir) => ({
      label, val, icone, abrir,
      tip: [nomeInteiro, explicacao].filter(Boolean).join(' — '),
    });
    const listaEquip = (typeof CriaturaFormulas !== 'undefined'
      && CriaturaFormulas.listaEquipamento)
      ? CriaturaFormulas.listaEquipamento(row.equipamento) : [];
    const itens = armasPorSlug || {};

    /* LAYOUT DA FICHA (25/09/2026): "Ao clicar em uma criatura e abrir suas
       informações, eu quero três colunas: Características - Atributos -
       Informações. O restante das informações não precisa ser card, quero que
       seja listas com quatro colunas: Técnicas de Combate - Habilidades -
       Ataques - Magias." Equipamentos, que não estava no pedido, vira lista de
       largura cheia embaixo (escolha do usuário na mesma data).
       `grupo` diz onde a seção mora: 'topo' (cards, 3 colunas), 'listas'
       (nome · valor, 4 colunas) ou 'extra' (lista, largura cheia). */
    return [
      {
        /* ABA FICHA (28/09/2026): "Informações e Características viram uma aba só
           chamada Ficha" — e "identifique o que é o que": as duas seções
           continuam com o subtítulo, dentro da mesma aba (aba: 'ficha'). */
        titulo: en ? 'Traits' : 'Características',
        aba: 'ficha',
        grupo: 'topo',
        cards: [
          /* Com a unidade no valor (26/09/2026): "4kg", "0,80m". */
          card(en ? 'Weight' : 'Peso', fmtPeso(row.peso), null,
            en ? 'In kilograms.' : 'Em quilos.'),
          card(en ? 'Height' : 'Altura', fmtAlturaM(row.altura), null,
            en ? 'In meters.' : 'Em metros.'),
          /* CLASSE E ELEMENTO POR EXTENSO (26/09/2026: "Classe o nome por
             extenso. Elemento o nome por extenso."). De 17/09 até aqui eram
             ícones, com a palavra no tooltip. */
          card(en ? 'Class' : 'Classe', row.tipo, null,
            en ? 'What kind of creature it is — animal, undead, dragon…' : 'Que tipo de criatura ela é — animal, morto, dragão…'),
          /* Subtipo e Plano saíram da TABELA em 26/09/2026 (a tabela ficou só
             com o nome) e vieram morar aqui. */
          card(en ? 'Subtype' : 'Subtipo', row.subtipo, null,
            en ? 'The species or lineage within the class.' : 'A espécie ou linhagem dentro da classe.'),
          /* Coluna PRÓPRIA desde 18/09/2026. Lia `subtipo`, que declarava
             elementos no editor e guardava ESPÉCIE nos dados — o card dizia
             "Elemento: Cavalo" para a maior parte do catálogo. Ver
             scripts/sql/criaturas-elemento-2026-09-18.sql. */
          card(en ? 'Element' : 'Elemento', row.elemento, null,
            en ? 'The element it belongs to.' : 'O elemento a que ela pertence.'),
          card(en ? 'Plane' : 'Plano', row.plano, null,
            en ? 'The plane of existence it comes from.' : 'O plano de existência de onde ela vem.'),
          /* O valor perde o "Grupo " (17/09/2026: "Grupo Pequeno = Pequeno").
             O rótulo do card já diz Grupo; repeti-lo no valor gastava metade da
             caixa dizendo duas vezes a mesma coisa. "Solitário" não tem o
             prefixo e passa intacto. */
          card(en ? 'Group' : 'Grupo', semPrefixoGrupo(row.coletivo), null,
            en ? 'Whether it shows up alone or in a band.' : 'Se ela aparece sozinha ou em bando.'),
          /* Montaria não estava na lista ditada, e aparecia na faixa antiga
             como o chip "MON". Virou card em vez de desaparecer: é uma
             característica, e é ela que o inventário lê para oferecer
             "Montar". */
          /* Por extenso (26/09/2026). Na mesma manhã tinha virado S/N. */
          /* Só quando é Sim (09/12/2026, usuário: "Só mostre a característica
             'Montaria' quando for sim"). */
          ...(row.montaria === true ? [card(en ? 'Mount' : 'Montaria', en ? 'Yes' : 'Sim', null,
            en ? 'Whether it can be ridden.' : 'Se ela pode ser montada.')] : []),
        ],
      },
      {
        titulo: en ? 'Attributes' : 'Atributos',
        grupo: 'topo',
        cards: [
          card(en ? 'Intellect' : 'Intelecto', row.intelecto, null,
            en ? 'Reasoning and learning.' : 'Raciocínio e aprendizado.'),
          card('Aura', row.aura, null,
            en ? 'Magical presence — feeds Heroic Energy and Magic Resistance.' : 'Presença mágica — alimenta a Energia Heroica e a Resistência Mágica.'),
          card(en ? 'Charisma' : 'Carisma', row.carisma, null,
            en ? 'Influence over others.' : 'Influência sobre os outros.'),
          card(en ? 'Strength' : 'Força', row.forca, null,
            en ? 'Raw power — weighs on melee damage.' : 'Força bruta — pesa no dano corpo a corpo.'),
          card(en ? 'Physique' : 'Físico', row.fisico, null,
            en ? 'Body and stamina — feeds Physical Energy and Physical Resistance.' : 'Corpo e resistência — alimenta a Energia Física e a Resistência Física.'),
          card(en ? 'Agility' : 'Agilidade', row.agilidade, null,
            en ? 'Speed and reflexes.' : 'Rapidez e reflexo.'),
          card(en ? 'Perception' : 'Percepção', row.percepcao, null,
            en ? 'What the creature notices around it.' : 'O que a criatura nota em volta.'),
        ],
      },
      {
        titulo: en ? 'Information' : 'Informações',
        aba: 'ficha',
        grupo: 'topo',
        cards: [
          /* Estágio mora em Informações desde 26/09/2026 ("'Estágio' fica
             junto com informações"); era a primeira linha de Características. */
          card(en ? 'Stage' : 'Estágio', row.estagio, null,
            en ? 'The creature’s level — it sets ability, technique and spell levels.' : 'O nível da criatura — é ele que dá o nível das habilidades, técnicas e magias.'),
          card(en ? 'Physical Energy' : 'Energia Física', row.energia_fisica, null,
            en ? 'The body’s pool — it runs out and the creature falls.' : 'A reserva do corpo — zera e a criatura cai.'),
          card(en ? 'Heroic Energy' : 'Energia Heroica', row.energia_heroica, null,
            en ? 'The pool that absorbs the blow before the body does.' : 'A reserva que absorve o golpe antes do corpo.'),
          /* O KARMA (03/12/2026, usuário: "Quando eu abro o card de uma
             criatura, não vejo seu karma"). A criatura paga karma desde
             14/11/2026, pela conta do PJ: (RM + 1) × (Aura + 1), zero sem Aura. */
          card('Karma', (typeof karmaPelaRegra === 'function' ? karmaPelaRegra : window.karmaPelaRegra)
            ? (typeof karmaPelaRegra === 'function' ? karmaPelaRegra : window.karmaPelaRegra)(CriaturaFormulas.resistenciaMagica(row), row.aura) : null, null,
            en ? 'The pool that pays for spells: (Magic Resistance + 1) × (Aura + 1).' : 'A reserva que paga as magias: (Resistência Mágica + 1) × (Aura + 1).'),
          card(en ? 'Physical Resistance' : 'Resistência Física', CriaturaFormulas.resistenciaFisica(row), null,
            en ? 'How much physical damage it endures.' : 'O quanto ela aguenta de dano físico.'),
          card(en ? 'Magic Resistance' : 'Resistência Mágica', CriaturaFormulas.resistenciaMagica(row), null,
            en ? 'How much magical damage it endures.' : 'O quanto ela aguenta de dano mágico.'),
          /* ARMADURA + DEFESA num valor só (26/09/2026: "A Armadura é L2,
             (Armadura + Defesa)"): a sigla que o banco guarda (L/M/P; nula
             conta como L, como no resto do app) colada à defesa — "L2", "L-1".
             O card Defesa separado saiu. */
          card(en ? 'Armor' : 'Armadura',
            (row.armadura || 'L') + (row.defesa == null || row.defesa === '' ? '' : String(row.defesa)), null,
            en ? 'Armor class (L light, M medium, P heavy) and defense — how hard it is to hit.'
               : 'Classe da armadura (L leve, M médio, P pesado) e defesa — o quanto ela é difícil de acertar.'),
          card(en ? 'Absorption' : 'Absorção', row.absorcao, null,
            en ? 'Damage the armor swallows on every hit.' : 'Dano que a armadura engole em cada acerto.'),
          card(en ? 'Speed' : 'Velocidade', row.velocidade, null,
            en ? 'How far it moves in a round.' : 'O quanto ela anda numa rodada.'),
        ],
      },
      {
        titulo: en ? 'Combat Techniques' : 'Técnicas de Combate',
        grupo: 'listas',
        /* O TOOLTIP VIROU JANELA (28/09/2026): "No card das criaturas, a
           descrição das magias, habilidades e técnicas deixam de ser um
           tooltip para virar um modal ao ser clicado." A janela é a mesma de
           consulta do Treinamento (BestTecnicaFicha e irmãs). */
        cards: doMotor('tecnicasDaCriaturaCrua', row, cri.tecnicasByKey)
          .map((t) => card(t.nome, t.total, null, t.descricao || t.efeito, undefined,
            { tipo: 'tecnica', item: (cri.tecnicasByKey || {})[t.key] || t, valor: t.total })),
      },
      {
        titulo: en ? 'Abilities' : 'Habilidades',
        grupo: 'listas',
        // O total vem da MESMA função da batalha — ver o trio no batalha.jsx.
        cards: doMotor('habilidadesDaCriaturaCrua', row, cri.habilidadesByKey)
          .map((h) => card(h.nome, h.total, null, h.descricao, undefined,
            { tipo: 'habilidade', item: (cri.habilidadesByKey || {})[h.key] || h, valor: h.total })),
      },
      {
        titulo: en ? 'Attacks' : 'Ataques', ataques: true,  // vira SecoesDeAtaque (09/12/2026)
        grupo: 'listas',
        /* O número é o DANO TOTAL do ataque: o dano da arma somado à Força da
           criatura (ataquesDaCriatura, criatura-formulas.jsx). Sem tooltip
           desde 26/09/2026 — ver `tooltip` nas seções. */
        cards: (CriaturaFormulas.ataquesDaCriatura(row, itens) || [])
          .map((a) => card(a.nome, a.dano_100, null,
            en ? 'Damage at 100% of the Heroic Energy.' : 'Dano a 100% da Energia Heroica.')),
      },
      {
        titulo: en ? 'Spells' : 'Magias',
        grupo: 'listas',
        /* O valor é o NÍVEL em que a criatura conjura, e ele sai do ESTÁGIO
           (nivelMagiaDeCriatura), não da coluna `magia_n` — abandonada em
           13/09/2026 e ainda preenchida no banco com valores velhos. */
        cards: doMotor('magiasDaCriaturaCrua', row, cri.magiasByKey)
          .map((m) => card(m.magia.nome, m.nivel, null, m.magia.descricao, undefined,
            { tipo: 'magia', item: m.magia, valor: m.nivel })),
      },
      {
        titulo: en ? 'Equipment' : 'Equipamentos',
        grupo: 'extra',
        /* SÓ EQUIPAMENTO DE DEFESA (17/09/2026: "são equipamentos de defesa,
           no caso da Águia não tem nenhum"). A coluna `equipamento` guarda as
           duas coisas na mesma lista — o bico e a garra da Águia são itens do
           grupo Armas —, e as armas já têm a seção Ataques, com o dano. Listar
           as duas vezes fazia a Águia parecer equipada com armadura.

           `grupo !== 'Armas'` é o MESMO discriminador que criatura-formulas usa
           (ehArma) para decidir o que vira ataque e o que vira absorção/defesa.
           Peça cujo slug não está no catálogo fica de fora: sem o item não há
           como saber se é arma ou proteção, e chutar erraria para um dos
           lados. */
        /* MOCHILA (25/09/2026): o que a criatura carrega — qualquer item, com
           quantidade, e também a arma de reserva (na mochila ela não é ataque,
           é carga). O valor do card é a quantidade. */
        cards: listaEquip
          .map((p) => ({ p, it: itens[p.slug], mochila: p.slot === 'mochila' }))
          .filter(({ it, mochila }) => it && (mochila || it.grupo !== 'Armas'))
          .map(({ p, it, mochila }) => (mochila
            ? card(it.nome, `${Number(p.qtd) || 1}×`, null, en ? 'Carried in the pack.' : 'Carregado na mochila.')
            : card(
              it.nome,
              /* A quantidade, não o slot (09/12/2026, usuário: "'Colete 1' e não
                 'Colete dorso'"). O slot segue no tooltip. */
              String(Number(p.qtd) || 1),
              null,
              en ? `Equipped in: ${p.slot || '—'}` : `Equipado em: ${p.slot || '—'}`
            ))),
      },
    ];
  };

  const Descricao = semDescricao ? () => null : BestDescricao;
  return (
    <>
            {/* A descrição ABRE a ficha, como no exemplo que o
                usuário escreveu: o nome, o parágrafo, e só então
                os números. Antes vinha por último, depois das
                faixas de cards. */}
            {/* Com os catálogos prontos, a descrição vai para dentro da aba
                Descrição, junto da ficha e dos atributos (abaixo). */}
            {!catalogosFicha && <Descricao texto={row.descricao} lang={lang} />}
            {/* Enquanto os catálogos não chegam, as três seções
                que dependem deles vêm vazias — e "vazio" ali
                significaria "esta criatura não tem magia", que é
                mentira diferente de "ainda estou carregando". */}
            {!catalogosFicha ? (
              <div className="best-secao-vazia">{lang === 'en' ? 'Loading…' : 'Carregando…'}</div>
            ) : (() => {
              /* SEÇÃO VAZIA NÃO APARECE (17/09/2026): "se a
                 criatura não possui magia ou equipamentos, não
                 precisa mostrar o título e -". Nas quatro colunas
                 de lista a coluna vazia some e as outras seguem
                 no lugar delas — a grade é fixa, então Ataques
                 fica sempre na terceira coluna. As três do topo
                 nunca somem: sempre têm cards. */
              const secoes = SECOES_DA_FICHA(row).filter((s) => s.cards.length > 0);
              const doGrupo = (g) => secoes.filter((s) => s.grupo === g);
              /* O tooltip mora no RÓTULO, que é o que pede
                 explicação — e é o padrão do projeto
                 (useBestTip, nunca o `title` nativo: ver
                 tooltip-padrao.test.js). `data-tip` deixa o
                 texto legível ao teste sem abrir o tooltip.

                 SÓ em Técnicas, Habilidades e Magias desde
                 26/09/2026 ("não precisa de tooltip nos demais
                 itens") — as seções com `tooltip: true`. */
              const rotulo = (c, comTip) => (comTip ? (
                <span className="best-stat-lbl"
                  data-tip={c.tip || c.label}
                  onMouseEnter={(e) => mostrarTipStat(e, c.tip ? { titulo: c.label, texto: c.tip } : c.label)}
                  onMouseLeave={esconderTipStat}>{c.label}</span>
              ) : (
                <span className="best-stat-lbl">{c.label}</span>
              ));
              const valor = (c) => (
                /* Ícone no lugar do texto (classe, elemento). A
                   palavra vai no aria-label porque o tooltip não
                   é anunciado por leitor de tela. */
                <span className="best-stat-val"
                  aria-label={c.icone ? (c.val == null ? undefined : String(c.val)) : undefined}>
                  {c.icone
                    ? (Array.isArray(c.icone)
                      ? c.icone.map((ic, k) => <i key={k} className={'ti ' + ic} aria-hidden="true" />)
                      : <i className={'ti ' + c.icone} aria-hidden="true" />)
                    : fmt(c.val)}
                </span>
              );
              /* Lista: uma linha por entrada, nome à esquerda e o valor à direita.
                 O TOPO também é lista desde 26/09/2026 ("remova o minicard dentro
                 de criaturas e transforme em listas") — as três colunas continuam,
                 só os mini-cards saíram. */
              /* O PADRÃO DE JANELAS (09/12/2026, usuário: "Precisamos
                 padronizar o sistema [...] ao clicar em compêndio e abrir
                 uma criatura, temos as tabelas que já removemos"): cada
                 seção é a lista de uma coluna das outras janelas do
                 Compêndio — rótulo à esquerda, valor à direita. Saíram
                 a grade de três por página (04/12) e o quadro de
                 linhas da Identificação (03/12). */
              const secaoLista = (s) => (
                <div className="best-secao best-secao--lista" key={s.titulo}>
                  <h4 className="best-secao-titulo">{s.titulo}</h4>
                  <ul className="best-lista">
                    {s.cards.map((c, i) => (c.abrir ? (
                      /* Técnica, Habilidade e Magia abrem a janela de
                         consulta ao clicar (28/09/2026) — era tooltip. */
                      <li className="best-stat best-stat--linha best-stat--abre is-clicavel" key={c.label + '_' + i}
                        role="button" tabIndex={0} data-abre={c.abrir.tipo}
                        aria-label={(lang === 'en' ? 'Open ' : 'Abrir ') + c.label}
                        onClick={() => setConsultaFicha(c.abrir)}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setConsultaFicha(c.abrir); } }}>
                        {rotulo(c, false)}{valor(c)}
                      </li>
                    ) : (
                      <li className="best-stat best-stat--linha" key={c.label + '_' + i}>{rotulo(c, s.tooltip)}{valor(c)}</li>
                    )))}
                  </ul>
                </div>
              );
              /* Uma coluna, de cima para baixo, na ordem de 25/09/2026:
                 Descrição, Características, Informações, Atributos,
                 Técnicas, Habilidades, Ataques, Magias, Equipamentos.
                 Os ATAQUES vêm em tabela completa (09/12/2026, usuário:
                 "Tabela completa"): uma seção por ataque, com a coluna
                 contra armadura leve/média/pesada e o dano de 100% a 25%. */
              const ataques = (CriaturaFormulas.ataquesDaCriatura(row, armasPorSlug || {}) || []);
              return (
                <>
                  <Descricao texto={row.descricao} lang={lang} />
                  {[
                    ...doGrupo('topo').filter((s) => s.aba === 'ficha'),
                    ...doGrupo('topo').filter((s) => s.aba !== 'ficha'),
                    ...secoes.filter((s) => s.grupo !== 'topo'),
                  ].map((s) => (s.ataques
                    ? <SecoesDeAtaque key="ataques" ataques={ataques} lang={lang} />
                    : secaoLista(s)))}
                </>
              );
            })()}
            {/* A janela de consulta por cima da ficha (28/09/2026). A mesma
                do Treinamento; o número da criatura entra em Características. */}
            {consultaFicha && (() => {
              const { tipo, item, valor: v } = consultaFicha;
              const en = lang === 'en';
              const extra = tipo === 'magia'
                ? <BestLinha rotulo={en ? 'Casting level' : 'Nível que conjura'} valor={v} />
                : <BestLinha rotulo="Total" valor={v} />;
              const icone = tipo === 'magia' ? 'ti-comet' : tipo === 'tecnica' ? 'ti-sword' : 'ti-brain';
              return (
                <BestDetalheModal lang={lang} onClose={() => setConsultaFicha(null)}
                  /* A mesma janela do Compêndio (padrão de 09/12/2026). */
                  extraClass="modal-detalhes modal-item-padrao modal-compendio" semAbas
                  title={<><i className={'ti ' + icone + ' det-title-ic'} aria-hidden="true" /> {item.nome}</>}>
                  {tipo === 'magia' && <BestMagiaFicha m={item} lang={lang} linhasExtras={extra} />}
                  {tipo === 'habilidade' && <BestHabilidadeFicha h={item} lang={lang} linhasExtras={extra} doCompendio />}
                  {tipo === 'tecnica' && <BestTecnicaFicha t={item} lang={lang} linhasExtras={extra} />}
                </BestDetalheModal>
              );
            })()}
      <BestTip tip={tipStat} />
    </>
  );
}


// ---------- Bestiário ----------
/* `historiaId` (17/09/2026): a mesa ativa do Mestre, que habilita o BOTÃO DE
   OLHO — "do lado do botão de editar (lápis), vamos adicionar um botão de ver
   (olho), onde teremos um modal para permitir quem pode ver aquela entrada, na
   história selecionada" (usuário).

   Por que a criatura entrou nesse escopo: disponibilizar criatura pra história
   era a aba "Criatura" do GerenciarLoreView, alcançável só por Histórias →
   card da mesa → botão "Lore" — o botão que saiu no mesmo dia. A função mudou
   de casa em vez de desaparecer, e esta é a tabela padrão das criaturas.

   Sem mesa, sem olho: "na história selecionada" não existe sem uma
   selecionada, e um olho que abrisse pra falhar no salvar seria pior que
   nenhum. Ver criatura-permissao-olho.test.jsx. */
function CriaturasList({ ac, lang, modoJogador, historiaId, filtro, titulo, pedido = null, trilho = null }) {
  const { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } = (typeof UI !== 'undefined' ? UI : {});
  const [criaturas, setCriaturas] = useState(null);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [expandida, setExpandida] = useState(null);
  const [page, setPage] = useState(1);
  const wrapRef = React.useRef(null);
  const PAGE_SIZE = useFitPageSize(wrapRef, { fallback: LIVRO_POR_PAGINA });
  const { sorted: criaturasSorted, sortKey, sortDir, toggleSort } = useSort(criaturas);
  const ehAdmin = useEhAdmin();
  const { carregando: carregandoConhecido, conhecido } = useConhecidoDoJogador(modoJogador);
  const [editando, setEditando] = useState(undefined); // undefined=fechado, null=criando, objeto=editando

  /* ── Permissão por história (o olho) ────────────────────────────────────
     A linha INTEIRA da história, não só o id: o modal precisa de
     criatura_ids, lore_acesso_pj e dos protagonistas. Mesmo motivo pelo qual
     LoreDaMesa existe em 13-diario — o que o AdminConsole tem em mãos é só a
     mesa ativa. */
  const podeGerirVisibilidade = !modoJogador && !!historiaId;
  const [historia, setHistoria] = useState(null);
  const [protagonistas, setProtagonistas] = useState([]);
  const [permissaoDe, setPermissaoDe] = useState(null);
  const [salvandoVis, setSalvandoVis] = useState(false);

  useEffect(() => {
    if (!podeGerirVisibilidade) { setHistoria(null); setProtagonistas([]); return undefined; }
    const cancel = { atual: false };
    (async () => {
      const { data, error: err } = await supabaseClient
        .from('historias').select('*').eq('id', historiaId).maybeSingle();
      if (cancel.atual) return;
      if (err) { setError(err.message); return; }
      setHistoria(data || null);
      const ids = (data && data.protagonista_ids) || [];
      if (!ids.length) { setProtagonistas([]); return; }
      const { data: pjs } = await supabaseClient
        .from('personagens').select('id, nome').in('id', ids).order('nome');
      if (!cancel.atual) setProtagonistas(pjs || []);
    })();
    return () => { cancel.atual = true; };
  }, [podeGerirVisibilidade, historiaId]);

  /* Um UPDATE só, com o patch que o modal montou — ver patchDeVisibilidade em
     13-diario/diario.jsx. O .select() não é zelo: sem ele um UPDATE barrado
     por RLS volta como sucesso com 0 linhas e a tela mente que salvou. */
  const salvarVisibilidade = async (patch) => {
    if (!historia) return;
    setSalvandoVis(true);
    setError(null);
    const colunas = ['id', ...Object.keys(patch)].join(', ');
    const { data: rows, error: err } = await supabaseClient
      .from('historias').update(patch).eq('id', historia.id).select(colunas);
    setSalvandoVis(false);
    if (err) { setError(err.message); return; }
    if (!rows || rows.length === 0) {
      setError(lang === 'en'
        ? 'Could not save: the update affected 0 rows (likely an RLS rule on "historias").'
        : 'Não foi possível salvar: o update não afetou nenhuma linha (provável regra de RLS em "historias").');
      return;
    }
    setHistoria((ant) => ({ ...ant, ...patch, ...rows[0] }));
    setPermissaoDe(null);
  };

  // Extraído do useEffect original SEM mudar comportamento (mesmo guard de
  // cancelamento, só que via objeto em vez da variável de closure) — assim dá
  // pra chamar de novo depois de salvar no CatalogoEditor.
  const carregarCriaturas = async (cancelRef) => {
    const { data, error } = await supabaseClient
      .from('criaturas')
      .select('*')
      .order('estagio', { ascending: true })
      .order('nome', { ascending: true });
    if (cancelRef && cancelRef.atual) return;
    if (error) { console.error('[criaturas] falha ao carregar:', error); setError(error.message); setCriaturas([]); }
    else { setCriaturas(data || []); }
  };

  useEffect(() => {
    const cancelRef = { atual: false };
    carregarCriaturas(cancelRef);
    return () => { cancelRef.atual = true; };
  }, []);
  useEffect(() => { setPage(1); setExpandida(null); }, [query, filtro]);
  useAbrirDoLivro(pedido, query, setQuery, setExpandida, () => setEditando(null));
  // O "Novo compêndio" do menu (02/12/2026): abre o editor vazio; o + da busca saiu.
  (window.useNovoPedido || (() => {}))('criaturas', () => setEditando(null), !!ehAdmin);

  /* Tooltip do projeto (nunca o `title` nativo — ver tooltip-padrao.test.js):
     o nome comprido da arma é cortado com reticências na caixa, e o inteiro
     aparece aqui. Serve também à sigla MON (Montaria). */
  const [tipStat, mostrarTipStat, esconderTipStat] = useBestTip();

  /* Quem pode ver a criatura na mesa ativa (26/09/2026) — o mesmo cálculo e
     os mesmos rótulos das tabelas do Diário (visibilidadeDaEntrada, 13-diario;
     global em tempo de render). Sem mesa, ou para o Jogador: null. */
  const visibilidadeDaCriatura = (row) => {
    const V = typeof window !== 'undefined' && window.DiarioVisibilidade;
    if (!podeGerirVisibilidade || !historia || !V) return null;
    const vis = V.visibilidadeDaEntrada(historia, 'criatura', row.id);
    const tp = (((typeof COPY !== 'undefined' && (COPY[lang] || COPY.pt)) || {}).lore || {}).permissao || {};
    const rotulo = vis.modo === 'ninguem' ? (tp.ninguem || (lang === 'en' ? 'Nobody' : 'Ninguém'))
      : vis.modo === 'todos' ? (tp.todos || (lang === 'en' ? 'Everyone' : 'Todos'))
      : `${vis.pjIds.length}/${protagonistas.length || vis.pjIds.length}`;
    return { modo: vis.modo, rotulo };
  };

  if (!Table) return <BestNoKit />;
  if (criaturas === null) return <BestLoading lang={lang} />;
  if (error) return <BestErrorBox error={error} hint={lang === 'en' ? "Make sure the 'criaturas' table exists in Supabase." : "Confira se a tabela 'criaturas' existe no Supabase."} />;
  if (modoJogador && carregandoConhecido) return <BestLoading lang={lang} />;

  /* A BUSCA olha nome, classe, subtipo, elemento, montaria e plano
     (26/09/2026, pedido do usuário) — sem acento e sem caixa: "dragao" acha
     "Dragão". Montaria entra como palavra: "montaria" acha as que podem ser
     montadas. */
  const semAcento = (v) => String(v == null ? '' : v).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const grupoDaCriatura = (c) => String(c.tipo || '').split(',').map((p) => p.trim()).filter(Boolean);
  const buscaC = buscaDoLivro(query, criaturasSorted, grupoDaCriatura);
  const q = semAcento(buscaC.resto);
  const textoDaBusca = (c) => semAcento([
    c.nome, c.tipo, c.subtipo, c.elemento, c.plano,
    c.montaria === true ? (lang === 'en' ? 'mount' : 'montaria') : '',
  ].filter(Boolean).join(' '));
  let filtered = soDoGrupo(criaturasSorted, grupoDaCriatura, buscaC.grupo).filter((c) => {
    if (q && !textoDaBusca(c).includes(q)) return false;
    return true;
  });
  // Criatura só aparece pro jogador se o Mestre a liberou na história dele
  // (historias.criatura_ids + lore_acesso_pj — ver criaturasLiberadas).
  if (modoJogador) filtered = filtered.filter((c) => conhecido.criaturas.has(c.id));
  // Submenu de Criaturas (26/09/2026): a classe da criatura (`tipo`).
  // Classe pode ter várias ("Místico, Dragão", 26/09/2026): aparece em cada uma.
  if (filtro) filtered = filtered.filter((c) => String(c.tipo || '').split(',').map((p) => p.trim()).includes(filtro));
  /* O GRUPO DENTRO DA CLASSE (09/12/2026, usuário: "Em compêndio, porque as
     criaturas não mostra a coluna 'grupo'?" — escolha "2"). A página da classe
     (o submenu, ou a classe escrita na busca) tem uma classe só, e a coluna
     Grupo do QuadroTabela sumia por dizer o mesmo em toda linha. Ali o grupo
     é o subtipo (Felino, Canino…); sem classe escolhida, segue a classe.
     A coluna das criaturas não some quando todas dizem o mesmo (09/12/2026,
     usuário: "Ainda só vejo o 'nome' na tabela de criaturas" — o Jogador
     com uma criatura só, o Orc, perdia a coluna). */
  const colunasDaCriatura = (grupo) => ((filtro || grupo) ? [{
    chave: 'subtipo', rotulo: lang === 'en' ? 'Group' : 'Grupo', ehGrupo: true,
    valor: (c) => (c.subtipo && String(c.subtipo).trim() ? _iniciarMaiuscula(String(c.subtipo).trim()) : null),
  }] : [{
    chave: 'classe', rotulo: lang === 'en' ? 'Group' : 'Grupo', ehGrupo: true,
    valor: (c) => grupoDaCriatura(c).join(', ') || null,
  }]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  /* Uma coluna por grupo (03/12/2026): criaturas por tipo; a folha fatia a lista já
     na ordem dos grupos (ordenarPorGrupo, 01-core/quadro-linhas.jsx). */
  const _ordenarG = (typeof ordenarPorGrupo === 'function' ? ordenarPorGrupo : window.ordenarPorGrupo);
  const pageSlice = _ordenarG(filtered, (r) => r.tipo, null); // em ordem de grupo; quem pagina é a tabela

  // Colunas da linha. Os 7 atributos e a descrição vivem no painel expansível.
  /* COLUNAS (17/09/2026): "eu quero apenas as colunas de 'visibilidade',
     'classe', 'estágio', além dos botões de ver e editar." (usuário)

     Eram dez. As sete de números (EF, EH, AB, DF, AR, VB, PS) desceram para a
     ficha da linha expandida, em seções com subtítulo — ver SECOES_DA_FICHA.
     Uma tabela de catálogo serve para ACHAR a criatura; comparar números é o
     que a ficha faz, e ali cabe o rótulo inteiro.

     Nome fica porque é o identificador da linha e é onde mora o chevron de
     expandir. Visibilidade entra sob a MESMA condição do olho (mesa
     selecionada): sem mesa não existe "quem vê nesta história" para mostrar. */
  const cols = [
    { key: 'nome',    label: lang === 'en' ? 'Name' : 'Nome' },
    /* A coluna Visibilidade SAIU em 25/09/2026 ("Remova a coluna
       visibilidade"). O olho da linha continua sendo onde se decide quem vê. */
    /* A coluna Classe SAIU em 26/09/2026 ("na tabela criaturas, criar um
       submenu com a classe. E remover coluna classe da tabela"): a classe
       agora é o submenu por onde se chega na lista. */
    /* SÓ O NOME desde 26/09/2026 ("em todas as tabelas de itens, magias,
       etc, remova as colunas e deixe apenas o nome e o botão de editar").
       Subtipo, elemento, plano e estágio moram na lista da janela. */
  ];
  /* Calculados (15/09/2026): "No modal de editar criaturas, não precisa
     mostrar os campos preenchidos automaticamente, mas mostre ao expandir a
     criatura na tabela." Os gravados vêm da linha; RF e RM não têm coluna e
     saem da mesma conta do editor. */
  /* Rótulos ABREVIADOS (15/09/2026): "padronize o tamanho dos atributos,
     abreviando as palavras". São as mesmas siglas das colunas da tabela, e a
     armadura mostra a SIGLA (L/M/P), não "Leve" — o nome por extenso fazia a
     caixa dela ser o dobro das outras. */
  /* Quantos botões a coluna de ações tem: 0 (nenhum), 1 (só lápis ou só olho)
     ou 2. O número decide a largura do cabeçalho — e a EXISTÊNCIA da coluna,
     que antes era `ehAdmin` sozinho. */


  return (
    <div className="pjs diario-pagina livro-pagina">
      {/* A Verificação saiu do Compêndio em 15/11/2026 ("tenho menu de
          'verificação' que eu não quero", usuário). CriaturasAuditoriaPainel
          continua no código. */}
      <BestPageHeader eyebrow={lang === 'en' ? 'BESTIARY' : 'BESTIÁRIO'} title={titulo || (lang === 'en' ? 'Creatures' : 'Criaturas')} trilho={trilho}
        right={<BestBuscaENovo ac={ac} query={query} setQuery={setQuery}
          placeholder={lang === 'en' ? 'Search' : 'Buscar'}
          podeCriar={false} onNovo={() => setEditando(null)}
          dicaNovo={lang === 'en' ? 'New creature' : 'Nova criatura'} />} />

      {filtered.length === 0 ? (
        <div className="best-empty diario-empty-lg">{textoListaVazia({ query, modoJogador, lang, oQue: 'criaturas', oQueEn: 'creature' })}</div>
      ) : (
        <>
          {/* A tabela do Compêndio (05/12/2026): os grupos são os tipos — a
              criatura de dois tipos ("Místico, Dragão") aparece nos dois. */}
          <LivroTabela lista="criaturas" linhas={filtered} chaveDe={(row) => row.id} onAbrir={setExpandida} sel={expandida} lang={lang}
            grupo={buscaC.grupo} versao={lang + (filtro || '')} colunasDe={colunasDaCriatura}
            grupoDe={grupoDaCriatura}
            cantoDe={(row) => {
              /* O olho de QUEM PODE VER na mesa ativa, ao lado do nome. */
              const vis = visibilidadeDaCriatura(row);
              return vis ? (
                <span className={'pj-card-status diario-vis-ic diario-vis-ic--' + vis.modo}
                  role="img" aria-label={vis.rotulo}
                  onMouseEnter={(e) => mostrarTipStat(e, vis.rotulo)}
                  onMouseLeave={esconderTipStat}>
                  <i className={'ti ' + ({ todos: 'ti-eye', ninguem: 'ti-eye-off' }[vis.modo] || 'ti-eye-exclamation')} aria-hidden="true" />
                </span>
              ) : null;
            }} />
                {pageSlice.map((row) => {
                  const isOpen = expandida === row.id;
                  if (!isOpen) return null;
                  return (
                    <React.Fragment key={row.id}>
                      {isOpen && (
                        <BestDetalheModal title={row.nome} lang={lang} onClose={() => setExpandida(null)}
                          /* NO PADRÃO (09/12/2026, usuário: "Padrão: 680, uma coluna"):
                             a janela das magias e habilidades do Compêndio — 680 × 600,
                             o corpo rola, sem páginas. Desfaz, com o aval do usuário, as
                             três tabelas por página (04/12) e a paginação (30/11). */
                          extraClass="modal-detalhes modal-item-padrao modal-compendio" semAbas
                          pintura={row.imagem_url || (typeof window !== 'undefined' && window.arteDaCriatura ? window.arteDaCriatura(row) : null)}
                          acoes={[
                            /* O olho vem ANTES do lápis, como nas janelas de
                               Reinos e Conhecidos. */
                            podeGerirVisibilidade && { icone: 'ti-eye', rotulo: lang === 'en' ? 'Who can see' : 'Quem pode ver',
                              onClick: () => { setExpandida(null); setPermissaoDe(row); }, desativado: !historia },
                            ehAdmin && { icone: 'ti-pencil', rotulo: lang === 'en' ? 'Edit' : 'Editar',
                              onClick: () => { setExpandida(null); setEditando(row); } },
                          ]}>
                          <CriaturaCorpo row={row} lang={lang} />
                        </BestDetalheModal>
                      )}
                    </React.Fragment>
                  );
                })}
        </>
      )}
    {editando !== undefined && (
      <CatalogoEditor
        tabela="criaturas"
        linha={editando}
        topo={window.SeletorTipoNovo ? <window.SeletorTipoNovo secao="criaturas" lang={lang} onTrocar={() => setEditando(undefined)} /> : null}
        lang={lang}
        onSalvo={() => { setEditando(undefined); carregarCriaturas(); }}
        onExcluido={() => { setEditando(undefined); setExpandida(null); carregarCriaturas(); }}
        onCancel={() => setEditando(undefined)}
      />
    )}
    {/* O modal do olho vem de 13-diario: é o MESMO que as tabelas de NPCs e
        Lugares abrem, e "quem pode ver" tem uma regra só (as colunas
        historias.<tipo>_ids + lore_acesso_pj, ver visibilidadeDaEntrada). Uma
        segunda cópia aqui é como as duas começariam a discordar. */}
    {permissaoDe && historia && (
      <PermissaoEntradaModal
        entrada={{ id: permissaoDe.id, tipo: 'criatura', nome: permissaoDe.nome }}
        historia={historia}
        protagonistas={protagonistas}
        lang={lang}
        salvando={salvandoVis}
        onClose={() => setPermissaoDe(null)}
        onSalvar={salvarVisibilidade}
      />
    )}
    <BestTip tip={tipStat} />
    </div>
  );
}

/* GAME_DATA + helpers de cálculo → src/01-core/game-data.jsx */

/* ============================================================
   BESTIÁRIO — 4 listas migradas pro kit (Pedra & Bronze)
   ============================================================
   Substitui em src/09-bestiario/bestiario.jsx o trecho que vai de
   `function MagiasList({` (logo após a CriaturasList) até o fim de
   `function ItensList`, ou seja as 4 funções + os banners entre elas.
   NÃO mexer no Object.assign(window, {...}) do fim do arquivo.

   PRÉ-REQUISITO: setup do kit (UI global do ui-bridge). Sem ele, cada
   lista mostra um aviso amigável em vez de quebrar.

   Mesmo molde da CriaturasList: helpers compartilhados (badgeStyle,
   BestPagination, BestLoading/BestErrorBox/BestNoKit; CSS no index.css) e
   render em UI.Table / UI.Input / UI.Badge re-skin pros tokens.
   Lógica 100% preservada (fetches, filtros, paginação, expandir,
   preço como número (valor_latao), campos de equipamento condicionais).
   ============================================================ */

// ---------- Helpers compartilhados das listas ----------
const badgeStyle = { background: '#F5ECD4', color: '#8A6B12', border: '1px solid #D8CCB4', fontWeight: 700 };

function BestNoKit() {
  return <div style={{ padding: 24, color: 'var(--tinta-2)', fontFamily: "var(--font-body)", fontSize: 'var(--fs-md)', lineHeight: 1.5 }}>Componentes do kit não carregados. Confira o <code>src/components/ui-bridge.ts</code> e o import dele no <code>main.tsx</code>.</div>;
}
function BestLoading({ lang }) {
  return <Carregando lang={lang} />;
}
function BestErrorBox({ error, hint }) {
  return (
    <div style={{ border: '1px solid rgba(200,33,44,0.4)', background: 'rgba(200,33,44,0.10)', borderRadius: 6, padding: '16px 18px', fontFamily: "var(--font-body)" }}>
      <div style={{ color: '#F0A6A0', fontWeight: 600, fontSize: 'var(--fs-md)', marginBottom: 6 }}>{error}</div>
      <div style={{ color: 'var(--tinta-2)', fontSize: 'var(--fs-sm)', lineHeight: 1.5 }}>{hint}</div>
    </div>
  );
}
/* ROLAR VIRA A PÁGINA (06/12/2026, usuário: "Nas tabelas, quando rolar a tela
   para baixo eu quero que as páginas rolem também"). As tabelas cabem na tela
   e não rolam; a roda do mouse (ou o dedo deslizando) sobre o cartão passa
   para a página seguinte ou volta à anterior. Só quando nada no caminho ainda
   rola naquela direção — lista longa ou página que rola seguem rolando. */
const PAG_ROLA_LIMIAR = 60, PAG_ROLA_PAUSA = 450, PAG_DEDO_LIMIAR = 50;
function pagAindaRola(alvo, ate, dir) {
  const pode = (el) => {
    if (!el || el.scrollHeight <= el.clientHeight + 1) return false;
    const oy = getComputedStyle(el).overflowY;
    if (el !== document.scrollingElement && oy !== 'auto' && oy !== 'scroll') return false;
    return dir > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0;
  };
  for (let el = alvo; el && el !== document.body; el = el.parentElement) if (pode(el)) return true;
  return pode(document.scrollingElement);
}
function usePaginaQueRola(ref, safePage, totalPages, setPage, close) {
  const vivo = React.useRef({}); vivo.current = { safePage, totalPages, setPage, close };
  React.useEffect(() => {
    const pag = ref.current; if (!pag) return undefined;
    const cartao = pag.closest('.pjs, [role="dialog"], .fp-card, .mc-content') || pag.parentElement;
    if (!cartao) return undefined;
    let soma = 0, ate = 0, dedo = null;
    const virar = (dir) => {
      const v = vivo.current; const nova = v.safePage + dir;
      if (nova < 1 || nova > v.totalPages) return;
      v.setPage(nova); if (v.close) v.close(); ate = Date.now() + PAG_ROLA_PAUSA; soma = 0;
    };
    const roda = (e) => {
      if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      if (pagAindaRola(e.target, cartao, dir)) { soma = 0; return; }
      if (Date.now() < ate) return;
      soma = (Math.sign(soma) === dir ? soma : 0) + e.deltaY;
      if (Math.abs(soma) >= PAG_ROLA_LIMIAR) virar(dir);
    };
    const toca = (e) => { const t = e.touches[0]; dedo = t ? { x: t.clientX, y: t.clientY, alvo: e.target } : null; };
    const solta = (e) => {
      const t = e.changedTouches[0]; if (!dedo || !t) return;
      const dx = t.clientX - dedo.x, dy = t.clientY - dedo.y; const alvo = dedo.alvo; dedo = null;
      if (Math.abs(dy) < PAG_DEDO_LIMIAR || Math.abs(dy) < Math.abs(dx) * 1.5) return;
      const dir = dy < 0 ? 1 : -1;   // o dedo sobe = a página seguinte
      if (pagAindaRola(alvo, cartao, dir)) return;
      virar(dir);
    };
    cartao.addEventListener('wheel', roda, { passive: true });
    cartao.addEventListener('touchstart', toca, { passive: true });
    cartao.addEventListener('touchend', solta, { passive: true });
    return () => { cartao.removeEventListener('wheel', roda); cartao.removeEventListener('touchstart', toca); cartao.removeEventListener('touchend', solta); };
  }, [ref]);
}
function BestPagination({ page, safePage, totalPages, setPage, setExpandida, lang }) {
  const [tip, abrirTip, fecharTip, manterTip] = useTooltip(60);
  const pagRef = React.useRef(null);
  usePaginaQueRola(pagRef, safePage, totalPages, setPage, setExpandida ? () => setExpandida(null) : null);
  const items = Array.from({ length: totalPages }, (_, i) => i + 1)
    .filter((p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
    .reduce((acc, p, idx, arr) => { if (idx > 0 && p - arr[idx - 1] > 1) acc.push('…'); acc.push(p); return acc; }, []);
  const close = () => setExpandida && setExpandida(null);
  return (
    <div className="best-pag" ref={pagRef}>
      <button type="button" className="best-page-btn" onClick={() => { setPage((p) => Math.max(1, p - 1)); close(); }} disabled={safePage === 1} {...propsTip(abrirTip, fecharTip, lang === 'en' ? 'Previous' : 'Anterior')}>‹</button>
      {items.map((p, idx) => p === '…'
        ? <span key={`ell-${idx}`} className="best-page-ellipsis">…</span>
        : <button type="button" key={p} className={'best-page-btn' + (p === safePage ? ' is-active' : '')} onClick={() => { setPage(p); close(); }}>{p}</button>)}
      <button type="button" className="best-page-btn" onClick={() => { setPage((p) => Math.min(totalPages, p + 1)); close(); }} disabled={safePage === totalPages} {...propsTip(abrirTip, fecharTip, lang === 'en' ? 'Next' : 'Próxima')}>›</button>
      <Tooltip tip={tip} onEnter={manterTip} onLeave={fecharTip} />
    </div>
  );
}

/* ── Auditoria das magias DE CRIATURA (painel do admin) ────────────
   Fecha o furo que a auditoria de `magias` não alcança: renomear uma magia.

   `personagens.magias` referencia por `key` e sobrevive a um rename;
   `criaturas.magia` referencia por NOME, em texto livre. Trocar o nome de
   "Piromanipulação" quebra, em silêncio, as dez criaturas que a citam — e
   `nome` parece conteúdo editável, não identidade.

   Carrega o catálogo de magias SÓ ao abrir: fechado, não custa consulta. */
function CriaturasAuditoriaPainel({ criaturas, lang }) {
  const [aberto, setAberto] = React.useState(false);
  const [magias, setMagias] = React.useState(null);
  const en = lang === 'en';

  React.useEffect(() => {
    if (!aberto || magias !== null) return;
    let vivo = true;
    (async () => {
      const { data } = await supabaseClient.from('magias').select('key,nome');
      if (vivo) setMagias(data || []);
    })();
    return () => { vivo = false; };
  }, [aberto, magias]);

  const r = React.useMemo(
    () => ((magias && typeof auditarCriaturas === 'function')
      ? auditarCriaturas(criaturas || [], magias) : null),
    [criaturas, magias]
  );

  const s = r ? resumoAuditoriaCriaturas(r) : null;
  const temProblema = !!s && (s.nome_orfao > 0 || s.sem_nivel > 0);

  return (
    <BestPainelModal lang={lang}
      rotulo={en ? 'Check' : 'Verificação'}
      titulo={en ? 'Creature spells check' : 'Verificação das magias de criatura'}
      alerta={temProblema} aberto={aberto}
      onAbrir={() => setAberto(true)} onFechar={() => setAberto(false)}>
        <div className="best-aud-corpo">
          {s && (
            <p className="best-aud-resumo">
              {temProblema
                ? (en ? `${s.nome_orfao} unknown name(s)` : `${s.nome_orfao} nome(s) sem correspondência`)
                : (en ? `${s.ok} casting correctly` : `${s.ok} conjurando corretamente`)}
            </p>
          )}
          {!r ? (
            <p className="best-aud-ajuda">{en ? 'Loading…' : 'Consultando…'}</p>
          ) : (
            <>
              <p className="best-aud-ajuda">
                {en
                  ? 'Creatures reference spells by NAME, not key. Renaming a spell silently breaks every creature that cites it.'
                  : 'Criaturas referenciam magia por NOME, não por chave. Renomear uma magia quebra, em silêncio, toda criatura que a cita.'}
              </p>

              {r.nome_orfao.length > 0 && (
                <div className="best-aud-secao">
                  <div className="best-aud-titulo">
                    {en ? '⚠ Unknown spell name' : '⚠ Nome de magia que não existe'} · {r.nome_orfao.length}
                  </div>
                  <ul className="best-aud-lista">
                    {r.nome_orfao.map((x) => (
                      <li key={x.id}><strong>{x.nome}</strong>
                        <span className="best-aud-det"> — {x.nomes.join(', ')}</span></li>
                    ))}
                  </ul>
                </div>
              )}

              {r.sem_nivel.length > 0 && (
                <div className="best-aud-secao">
                  <div className="best-aud-titulo">
                    {en ? '⚠ No stage (spell level comes from it)' : '⚠ Sem estágio (o nível da magia vem dele)'} · {r.sem_nivel.length}
                  </div>
                  <ul className="best-aud-lista">
                    {r.sem_nivel.map((x) => (
                      <li key={x.id}><strong>{x.nome}</strong>
                        <span className="best-aud-det"> — {en ? 'falls back to level 1' : 'cai no nível 1'}</span></li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="best-aud-rodape">
                {en
                  ? `${s.ok} cast with effect · ${s.so_narrativa} narrative only · ${s.total} with spells`
                  : `${s.ok} conjuram com efeito · ${s.so_narrativa} só narrativas · ${s.total} com magia`}
              </p>
            </>
          )}
        </div>
    </BestPainelModal>
  );
}

/* ── Auditoria do catálogo de magias (painel do admin) ─────────────
   O motor de combate lê o EFEITO das magias do texto dos níveis (o número) e
   a SEMÂNTICA de um registro em código (a unidade, o alvo, o sinal). Mudar o
   número no catálogo muda o efeito sozinho — é assim de propósito, para
   equilibrar magia ser trabalho de banco e não de código.

   O que NÃO se resolve sozinho é mudar a FORMA: trocar "coluna de ataque" por
   "defesa" faz o registro apontar para uma unidade que o texto não tem mais,
   e a magia vira um efeito de zero, em silêncio.

   Existe um teste que trava esse acordo, mas ele compara o registro contra
   cópias do texto coladas no próprio teste: pega mudança no CÓDIGO, não no
   BANCO. Este painel fecha essa lacuna — roda a mesma leitura do motor contra
   o catálogo que está no ar, agora.

   Fechado por padrão: é ferramenta de manutenção, não de consulta diária. */
/* ── ESTATÍSTICAS DO CATÁLOGO (12/09/2026) ─────────────────────────
   "Na página de conferência, informa uma estatística de magias. Quantas
   magias para cada profissão, magias de suporte, de ataque, etc." (usuário)

   Mora dentro da conferência porque responde a pergunta vizinha: a
   verificação diz se o motor LÊ o catálogo; isto diz se o catálogo está
   EQUILIBRADO. A conta é estatisticasMagias (01-core), com as mesmas regras
   de profissão, raridade e função que o resto do sistema já usa. */
function MagiasEstatisticas({ magias, lang }) {
  const en = lang === 'en';
  const e = React.useMemo(
    () => (typeof estatisticasMagias === 'function' ? estatisticasMagias(magias || []) : null),
    [magias]
  );
  if (!e || !e.total) return null;
  const F = FUNCAO_DA_MAGIA;
  const rot = (f) => (F[f] ? (en ? F[f].en : F[f].pt) : f);
  const FUNCOES_MOTOR = ['ataque', 'controle', 'suporte', 'cura', 'protecao'];
  const FORA = ['decisao', 'sistema', 'narrativa', 'ritual', 'invocado'];
  const pct = (n) => (e.total ? Math.round((n / e.total) * 100) : 0);
  const ROTULO_ELEMENTO = {
    fogo: { pt: 'Fogo', en: 'Fire' }, terra: { pt: 'Terra', en: 'Earth' },
    agua: { pt: 'Água', en: 'Water' }, ar: { pt: 'Ar', en: 'Air' },
    celestial: { pt: 'Celestial', en: 'Celestial' }, infernal: { pt: 'Infernal', en: 'Infernal' },
    sem_elemento: { pt: 'Sem elemento (dano base)', en: 'No element (base damage)' },
    qualquer: { pt: 'Qualquer elemento', en: 'Any element' },
  };

  const Chips = ({ titulo, itens }) => (
    <div className="best-est-grupo">
      <div className="best-est-grupo-tit">{titulo}</div>
      <div className="best-est-chips">
        {itens.filter(([, n]) => n > 0).map(([rotulo, n]) => (
          <span key={rotulo} className="best-est-chip">
            {rotulo} <strong>{n}</strong> <span className="best-est-pct">{pct(n)}%</span>
          </span>
        ))}
      </div>
    </div>
  );

  // Por CLASSE desde 22/10/2026 (a permissão, que dava a profissão, saiu das magias).
  // Classe sem nenhuma magia some da tabela, como as profissões que não conjuravam.
  const classes = Object.entries(e.porClasse || {}).filter(([, p]) => p.total > 0);

  return (
    <div className="best-aud-secao best-est">
      {/* Classe própria, não best-aud-titulo: a estatística não é um grupo de
          pendência, e a ordem dos grupos ("pronta para entrar" primeiro) é regra. */}
      <div className="best-est-titulo">{en ? 'Catalog statistics' : 'Estatísticas do catálogo'} · {e.total}</div>

      <Chips titulo={en ? 'By role (engine)' : 'Por função (no motor)'}
        itens={FUNCOES_MOTOR.map((f) => [rot(f), e.porFuncao[f] || 0])} />
      <Chips titulo={en ? 'Off the engine' : 'Fora do motor'}
        itens={FORA.map((f) => [rot(f), e.porFuncao[f] || 0])} />
      <Chips titulo={en ? 'Rarity' : 'Raridade'}
        itens={Object.entries(e.porRaridade).map(([t, n]) => [
          t === '—' ? (en ? 'No type' : 'Sem tipo') : t, n])} />
      <Chips titulo={en ? 'Casting' : 'Evocação'}
        itens={[[en ? 'Instant' : 'Instantânea', e.porEvocacao.instantanea],
                [en ? 'Channeled (rounds)' : 'Canalizada (rodadas)', e.porEvocacao.canalizada],
                [en ? 'Ritual / long' : 'Ritual / longa', e.porEvocacao.ritual]]} />
      <Chips titulo={en ? 'Duration (level 1)' : 'Duração (nível 1)'}
        itens={[[en ? 'Instant' : 'Instantânea', e.porDuracao.instantanea],
                [en ? 'Rounds' : 'Rodadas', e.porDuracao.rodadas],
                [en ? 'Calendar' : 'Calendário', e.porDuracao.calendario],
                [en ? 'Permanent' : 'Permanente', e.porDuracao.permanente]]} />

      <div className="best-est-grupo-tit">{en ? 'By class' : 'Por classe'}</div>
      <div className="best-est-tabela-wrap">
        <table className="best-est-tabela best-est-classes">
          <thead>
            <tr>
              <th>{en ? 'Class' : 'Classe'}</th>
              <th>Total</th>
              <th>{en ? 'Basic' : 'Básicas'}</th>
              <th>{en ? 'Lost' : 'Perdidas'}</th>
              <th>{en ? 'Ancestral' : 'Ancestrais'}</th>
              <th>{en ? 'In engine' : 'No motor'}</th>
              {FUNCOES_MOTOR.map((f) => <th key={f}>{rot(f)}</th>)}
              <th>{en ? 'Off engine' : 'Fora do motor'}</th>
            </tr>
          </thead>
          <tbody>
            {classes.map(([nome, p]) => (
              <tr key={nome}>
                <td className="best-est-nome">{nome}</td>
                <td><strong>{p.total}</strong></td>
                <td>{p.basicas}</td>
                <td>{p.perdidas}</td>
                <td>{p.ancestrais}</td>
                <td>{p.noMotor}</td>
                {FUNCOES_MOTOR.map((f) => (
                  <td key={f} className={p.funcoes[f] === 0 ? 'best-est-zero' : ''}>{p.funcoes[f]}</td>
                ))}
                <td>{FORA.reduce((s, f) => s + (p.funcoes[f] || 0), 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Legenda em texto, não tooltip nativo: o projeto não usa `title` (ver
          tooltip-padrao.test.js), e estas definições são o que torna a tabela legível. */}
      <p className="best-aud-ajuda best-est-legenda">
        {en
          ? 'Total: spells of the class. Basic, Lost and Ancestral: the rarity. Any profession learns any spell through the item that teaches it. In orange: a role with no spell.'
          : 'Total: magias da classe. Básicas, Perdidas e Ancestrais: a raridade. Qualquer profissão aprende qualquer magia pelo item que a ensina. Em laranja: função sem nenhuma magia.'}
      </p>

      {/* POR ELEMENTO: "quero magias de proteção e dano por elemento" (usuário).
          Só o que o motor aplica; zero em laranja é o elemento sem cobertura. */}
      <div className="best-est-grupo-tit">{en ? 'By element (engine)' : 'Por elemento (no motor)'}</div>
      <div className="best-est-tabela-wrap">
        <table className="best-est-tabela best-est-elementos">
          <thead><tr>
            <th>{en ? 'Element' : 'Elemento'}</th>
            <th>{en ? 'Damage' : 'Dano'}</th>
            <th>{en ? 'Protection' : 'Proteção'}</th>
          </tr></thead>
          <tbody>
            {Object.entries(e.porElemento).map(([el, v]) => (
              <tr key={el}>
                <td className="best-est-nome">{ROTULO_ELEMENTO[el] ? (en ? ROTULO_ELEMENTO[el].en : ROTULO_ELEMENTO[el].pt) : el}</td>
                <td className={v.dano === 0 && el !== 'qualquer' ? 'best-est-zero' : ''}>{v.dano}</td>
                <td className={v.protecao === 0 && el !== 'sem_elemento' ? 'best-est-zero' : ''}>{v.protecao}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>


    </div>
  );
}

/* "Conferir novamente" + a hora da última conferência, no topo da janela da
   Verificação (magias e técnicas). Era um <span role="button"> dentro da faixa
   — botão aninhado em botão é HTML inválido; na janela voltou a ser <button type="button">. */
function BotaoReconferir({ en, onRecarregar, recarregando, conferidoEm, onClick }) {
  if (!onRecarregar) return null;
  return (
    <span className="best-aud-reconferir">
      {conferidoEm && !recarregando && (
        <span className="best-aud-hora">
          {(en ? 'checked at ' : 'conferido às ')}
          {conferidoEm.toLocaleTimeString(en ? 'en-US' : 'pt-BR',
            { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </span>
      )}
      <button type="button" className="btn-ghost btn-sm best-aud-recarregar"
        aria-label={en ? 'Check again' : 'Conferir novamente'} onClick={onClick}>
        <i className={'ti ' + (recarregando ? 'ti-loader' : 'ti-refresh')} aria-hidden="true" />
        {recarregando
          ? (en ? 'Checking…' : 'Conferindo…')
          : (en ? 'Check again' : 'Conferir novamente')}
      </button>
    </span>
  );
}

/* ── PAINEL da página de magias (29/09/2026) ───────────────────────
   "Pode remover 'verificação, sugestões, estudo e equilíbrio' da página de
   magias. Mas mantenha um botão chamado 'painel' com resumo e tamanho do
   catálogo completo." (usuário). O resumo é o mesmo MagiasEstatisticas que
   morava dentro da Verificação — total, função, raridade, por profissão e
   por especialização —, agora sozinho. A Verificação segue existindo no
   código (técnicas e testes a usam), só não aparece mais aqui. */
function MagiasPainel({ magias, lang }) {
  const [aberto, setAberto] = React.useState(false);
  const en = lang === 'en';
  return (
    <BestPainelModal lang={lang}
      rotulo={en ? 'Panel' : 'Painel'}
      titulo={en ? 'Spell panel' : 'Painel de magias'}
      aberto={aberto} onAbrir={() => setAberto(true)} onFechar={() => setAberto(false)}>
      <div className="best-aud-corpo">
        <MagiasEstatisticas magias={magias} lang={lang} />
      </div>
    </BestPainelModal>
  );
}

function MagiasAuditoriaPainel({ magias, lang, onRecarregar }) {
  const [aberto, setAberto] = React.useState(false);
  const [recarregando, setRecarregando] = React.useState(false);
  const en = lang === 'en';

  /* BOTÃO DE RECONFERIR.

     A verificação recalcula sozinha quando a magia é salva pelo editor, mas
     NÃO quando o catálogo muda por fora — outro admin, ou SQL direto. A
     resposta que eu tinha dado para esse caso era "aperte F5", que é resposta
     ruim: obriga a recarregar a tela inteira e perder a posição na lista.

     O botão busca o catálogo de novo e o painel recalcula. `recarregando`
     existe só para o clique ter retorno visível — a consulta é rápida, mas
     sem ele o botão parece morto. */
  /* A HORA da última conferência.

     Sem ela, um clique que não muda nada na lista é indistinguível de um
     clique que não funcionou — foi exatamente a dúvida do usuário. A hora
     muda sempre, então o botão sempre prova que rodou. */
  const [conferidoEm, setConferidoEm] = React.useState(null);

  const reconferir = async (e) => {
    if (e) e.stopPropagation();
    if (!onRecarregar || recarregando) return;
    setRecarregando(true);
    try { await onRecarregar(); setConferidoEm(new Date()); }
    finally { setRecarregando(false); }
  };

  const r = React.useMemo(
    () => (typeof auditarMagias === 'function' ? auditarMagias(magias || []) : null),
    [magias]
  );

  /* ── O DANO QUE NÃO VEM DO TEXTO (27/10/2026) ───────────────────────────
     Pedido do usuário, depois de eu levantar o risco ao desenhar a janela de
     evocar: "faça essa verificação".

     O motor lê o dano do TEXTO do nível (efeitosNoNivel, ancorado no verbo).
     Quando o texto não entrega número, `danoMagiaNoNivel` cai na coluna
     `dano` do banco — que, pelo comentário dela mesma, "costuma ser o do
     nível 9". Resultado: uma magia pode atacar no nível 1 com o dano do 9, e
     nada na tela diz isso.

     A coluna saiu do editor em 29/09/2026 a pedido do usuário, justamente
     para o dano vir do texto. Então toda linha desta lista é uma magia que
     ainda depende do campo aposentado — e é por isso que ela merece estar
     aqui, e não num relatório de uma vez só: o catálogo muda, e a conferência
     tem de acompanhar.

     Quem REDUZ dano (proteções) fica de fora de propósito: ali o fallback já
     é suprimido pelo motor, e listá-las seria alarme falso. */
  const noFallback = React.useMemo(() => {
    const ler = (typeof efeitosNoNivel === 'function' ? efeitosNoNivel : window.efeitosNoNivel);
    if (typeof ler !== 'function') return [];
    return (magias || []).filter((m) => {
      if (!m || !(Number(m.dano) > 0)) return false;
      let temDano = false, reduz = false;
      for (const n of [1, 3, 5, 7, 9]) {
        if (!m['nivel_' + n]) continue;
        let ef = {};
        try { ef = ler(m, n) || {}; } catch (e) { ef = {}; }
        if (ef.dano != null && Number(ef.dano) > 0) temDano = true;
        if (ef.reducao_dano != null) reduz = true;
      }
      return !temDano && !reduz;
    });
  }, [magias]);
  // Tamanho do registro DESTE bundle — a identidade do motor carregado.
  const noMotor = (typeof MAGIA_EFEITO_MAP === 'object' && MAGIA_EFEITO_MAP)
    ? Object.keys(MAGIA_EFEITO_MAP).length : 0;
  if (!r) return null;
  const s = resumoAuditoria(r);
  // Quebrada é o único estado que exige ação imediata: a magia está no motor
  // e parou de funcionar. Ambígua é aviso; órfã é oportunidade.
  const temProblema = s.quebrada > 0 || s.ambigua > 0;

  const Secao = ({ titulo, itens, detalhe }) => (
    itens.length === 0 ? null : (
      <div className="best-aud-secao">
        <div className="best-aud-titulo">{titulo} · {itens.length}</div>
        <ul className="best-aud-lista">
          {itens.map((x) => (
            <li key={x.key}><strong>{x.nome}</strong>{detalhe ? detalhe(x) : null}</li>
          ))}
        </ul>
      </div>
    )
  );

  return (
    <BestPainelModal lang={lang}
      rotulo={en ? 'Check' : 'Verificação'}
      titulo={en ? 'Catalog check' : 'Verificação do catálogo'}
      alerta={temProblema} aberto={aberto}
      onAbrir={() => setAberto(true)} onFechar={() => setAberto(false)}
      acoesTopo={<BotaoReconferir en={en} onRecarregar={onRecarregar} recarregando={recarregando}
        conferidoEm={conferidoEm} onClick={reconferir} />}>
        <div className="best-aud-corpo">
          <p className="best-aud-resumo">
            {temProblema
              ? (en ? `${s.quebrada} broken · ${s.ambigua} ambiguous` : `${s.quebrada} quebrada(s) · ${s.ambigua} ambígua(s)`)
              : (en ? `${s.ok} read correctly` : `${s.ok} lidas corretamente`)}
            {' · '}
            {en ? `${s.orfa} unmapped` : `${s.orfa} sem registro`}
          </p>
          <p className="best-aud-ajuda">
            {en
              ? 'Numbers in the level text drive the effect — edit them freely. Changing WHICH unit a spell affects needs a code change.'
              : 'O número no texto do nível governa o efeito — pode editar à vontade. Trocar QUAL unidade a magia afeta exige mudança no código.'}
          </p>
          {/* AS DUAS METADES DA VERIFICAÇÃO, ditas em voz alta.

              O usuário corrigiu o texto de duas magias, eu as liguei no motor,
              ele clicou em "Conferir novamente" e as duas continuaram na lista
              — porque o botão rebusca o CATÁLOGO e o motor veio no JS que o
              navegador já tinha carregado. A confusão é legítima: nada na tela
              dizia que eram duas coisas com prazos diferentes.

              O número de magias registradas é o jeito mais curto de saber qual
              motor está no ar: se eu digo "liguei duas" e aqui ainda aparece o
              número velho, falta recarregar a página. */}
          <p className="best-aud-ajuda best-aud-motor">
            {en
              ? <>Engine loaded in this browser: <strong>{noMotor} spells</strong> registered. The button below re-fetches the CATALOG; a new engine (a spell I just wired up) only arrives when the page reloads.</>
              : <>Motor carregado neste navegador: <strong>{noMotor} magias</strong> registradas. O botão rebusca o CATÁLOGO; motor novo — magia que eu acabei de ligar — só chega recarregando a página.</>}
          </p>

          <MagiasEstatisticas magias={magias} lang={lang} />

          <Secao
            titulo={en
              ? '◆ Damage from the retired column — the level text gives no number'
              : '◆ Dano pela coluna aposentada — o texto do nível não dá número'}
            itens={noFallback}
            detalhe={(x) => (
              <span className="best-aud-det">
                {en ? ' column ' : ' coluna '}<strong>{x.dano}</strong>
              </span>
            )} />

          <Secao
            titulo={en ? '⚠ Broken — in the engine but no longer readable' : '⚠ Quebradas — estão no motor e pararam de ser lidas'}
            itens={r.quebrada}
            detalhe={(x) => <span className="best-aud-det"> — {en ? 'missing' : 'falta'}: {x.faltando.join(', ')}</span>}
          />
          <Secao
            titulo={en ? '⚠ Ambiguous — the reader found something odd' : '⚠ Ambíguas — o leitor achou algo estranho'}
            itens={r.ambigua}
            detalhe={(x) => (
              <span className="best-aud-det"> — {x.avisos.map((a) => (
                a.tipo === 'sobrescrita'
                  ? (en ? `"${a.campo}" written twice (${a.de}→${a.para})` : `"${a.campo}" escrito duas vezes (${a.de}→${a.para})`)
                  : (en ? `unknown unit near "${a.trecho}"` : `unidade desconhecida perto de "${a.trecho}"`)
              )).join('; ')}</span>
            )}
          />
          {/* Fora do motor, AGRUPADO POR MOTIVO.

              A versão anterior só listava os nomes, e o usuário perguntou —
              com razão — "qual é a dificuldade com a magia Heroísmo?". A
              resposta era "nenhuma, eu só não a liguei". O painel não tinha
              como dizer isso, e por isso a lista era inútil: nenhum item
              indicava o que fazer com ele.

              Agora cada magia carrega a classe e o motivo, de
              MAGIA_FORA_DO_REGISTRO. A classe SEM motivo registrado fica por
              último e é a que vale perguntar. */}
          {r.orfa.length > 0 && (() => {
            const CLASSES = [
              /* 'resolvido' vem PRIMEIRO e é o único acionável: a pendência já
                 foi sanada no texto e a magia só espera ser ligada. Sem este
                 grupo, corrigir a magia não mudava nada na tela — foi o que
                 aconteceu com Auxílio Natural. */
              { id: 'resolvido', pt: '✓ Pronta para entrar — me avise para ligar',
                                 en: '✓ Ready to wire up — let me know' },
              { id: 'decisao',  pt: 'Falta uma decisão sua — o motor daria conta',
                                en: 'Needs a rules decision — the engine could handle it' },
              { id: 'sistema',  pt: 'Falta um sistema que o combate não tem',
                                en: 'Needs a subsystem combat does not have' },
              { id: 'invocado', pt: 'Os números são a ficha de um invocado',
                                en: 'The numbers are a summoned creature sheet' },
              /* 'narrativa' entrou em 12/09/2026 com a varredura das magias que
                 nenhum personagem conhecia: sem número nenhum no texto, o Mestre
                 resolve na mesa. Aparecer aqui, com o motivo, é o que diz que
                 a magia FOI lida — e não esquecida no rodapé. */
              { id: 'narrativa', pt: 'Narrativa — o Mestre resolve na mesa',
                                 en: 'Narrative — the GM resolves it at the table' },
              { id: 'ritual',   pt: 'Ritual ou fora de combate — nada a fazer',
                                en: 'Ritual or out of combat — nothing to do' },
              { id: null,       pt: 'Sem motivo registrado — vale perguntar',
                                en: 'No reason on file — worth asking' },
            ];
            /* Passa a LINHA da magia, não só a chave: é ela que o predicado
               `resolvido` inspeciona para saber se o texto deixou de ser
               ambíguo. `x.magia` vem de auditarMagias. */
            const motivoDe = (x) => (typeof motivoForaDoRegistro === 'function'
              ? motivoForaDoRegistro(x.magia || x.key) : null);
            return CLASSES.map((c) => {
              const itens = r.orfa.filter((x) => {
                const m = motivoDe(x);
                return c.id ? (m && m.classe === c.id) : !m;
              });
              if (!itens.length) return null;
              return (
                <div className="best-aud-secao" key={c.id || 'sem'}>
                  <div className="best-aud-titulo">{en ? c.en : c.pt} · {itens.length}</div>
                  <ul className="best-aud-lista">
                    {itens.map((x) => {
                      const m = motivoDe(x);
                      return (
                        <li key={x.key}><strong>{x.nome}</strong>
                          <span className="best-aud-det"> — {m ? m.motivo
                            : (en ? `reads ${x.unidades.join(', ')}` : `lê ${x.unidades.join(', ')}`)}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            });
          })()}

          <p className="best-aud-rodape">
            {en
              ? `${s.ok} mapped and consistent · ${s.narrativa} narrative (nothing to do) · ${s.total} total`
              : `${s.ok} no motor e consistentes · ${s.narrativa} narrativas (nada a fazer) · ${s.total} no total`}
          </p>
        </div>
    </BestPainelModal>
  );
}

/* ============================== [18] MagiasList — Mestre vê todas as magias do banco; jogador só as compradas ============================== */
function MagiasList({ ac, lang, modoJogador, filtro, titulo, pedido = null, trilho = null }) {
  const { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, Badge } = (typeof UI !== 'undefined' ? UI : {});
  const [magias, setMagias] = useState(null);
  const { sorted: magiasSorted, sortKey, sortDir, toggleSort } = useSort(magias);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [expandida, setExpandida] = useState(null);
  const [page, setPage] = useState(1);
  const wrapRef = React.useRef(null);
  const PAGE_SIZE = useFitPageSize(wrapRef, { fallback: LIVRO_POR_PAGINA });
  const ehAdmin = useEhAdmin();
  const [editando, setEditando] = useState(undefined); // undefined=fechado, null=criando, objeto=editando
  const { carregando: carregandoConhecido, conhecido } = useConhecidoDoJogador(modoJogador);

  // Extraído SEM mudar comportamento (ver comentário equivalente em CriaturasList).
  const carregarMagias = async (cancelRef) => {
    const { data, error } = await supabaseClient.from('magias').select('*').order('nome', { ascending: true });
    if (cancelRef && cancelRef.atual) return;
    if (error) { setError(error.message); setMagias([]); } else { setMagias(data || []); }
  };

  useEffect(() => {
    const cancelRef = { atual: false };
    carregarMagias(cancelRef);
    return () => { cancelRef.atual = true; };
  }, []);
  useEffect(() => { setPage(1); setExpandida(null); }, [query, filtro]);
  useAbrirDoLivro(pedido, query, setQuery, setExpandida, () => setEditando(null));
  // O "Novo compêndio" do menu (02/12/2026): abre o editor vazio; o + da busca saiu.
  (window.useNovoPedido || (() => {}))('magias', () => setEditando(null), !!ehAdmin);

  if (!Table) return <BestNoKit />;
  if (magias === null) return <BestLoading lang={lang} />;
  if (error) return <BestErrorBox error={error} hint={lang === 'en' ? "Make sure the 'magias' table exists in Supabase." : "Confira se a tabela 'magias' existe no Supabase."} />;
  if (modoJogador && carregandoConhecido) return <BestLoading lang={lang} />;

  const grupoDaMagia = (m) => m.tipo || 'Básica';
  const buscaM = buscaDoLivro(query, magiasSorted, grupoDaMagia);
  const q = buscaM.resto.toLowerCase();
  let filtered = soDoGrupo(magiasSorted, grupoDaMagia, buscaM.grupo).filter((m) => {
    if (q && !(m.nome || '').toLowerCase().includes(q)) return false;
    return true;
  });
  if (modoJogador) filtered = filtered.filter((m) => conhecido.magias.has(m.key) || (pedido && pedido.chave === m.key));
  // Submenu de Treinamento › Magias: "tipo|classe" (separarFiltroMenu). Por
  // CLASSE desde 22/10/2026 — antes era a profissão, pela permissão que saiu.
  const fMenu = separarFiltroMenu(filtro);
  const classeMenu = fMenu.profissao;
  if (fMenu.tipo) filtered = filtered.filter((m) => m.tipo === fMenu.tipo);
  if (classeMenu) filtered = filtered.filter((m) => m.classe === classeMenu);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  /* Uma coluna por grupo (03/12/2026): magias por tipo; a folha fatia a lista já
     na ordem dos grupos (ordenarPorGrupo, 01-core/quadro-linhas.jsx). */
  const _ordenarG = (typeof ordenarPorGrupo === 'function' ? ordenarPorGrupo : window.ordenarPorGrupo);
  const pageSlice = _ordenarG(filtered, (m) => m.tipo || 'Básica', ['Básica', 'Perdida', 'Ancestral']); // em ordem de grupo; quem pagina é a tabela

  return (
    <div className="pjs diario-pagina livro-pagina">
      <BestPageHeader eyebrow={lang === 'en' ? 'TRAINING' : 'TREINAMENTO'} title={titulo || (lang === 'en' ? 'Spells' : 'Magias')} trilho={trilho}
        right={<BestBuscaENovo ac={ac} query={query} setQuery={setQuery}
          placeholder={lang === 'en' ? 'Search' : 'Buscar'}
          podeCriar={false} onNovo={() => setEditando(null)}
          dicaNovo={lang === 'en' ? 'New spell' : 'Nova magia'} />} />

      {filtered.length === 0 ? (
        <div className="best-empty diario-empty-lg">{textoListaVazia({ query, modoJogador: modoJogador, lang, oQue: 'magias', oQueEn: 'spell' })}</div>
      ) : (
        <>
          {/* A tabela do Compêndio (05/12/2026): Classe, Evocação, Alcance,
              Duração e o custo de aprender; os grupos são os tipos. */}
          <LivroTabela lista="magias" linhas={filtered} chaveDe={(m) => m.key} onAbrir={setExpandida} sel={expandida} lang={lang}
            grupo={buscaM.grupo} versao={lang} colunasDe={colunasSoNomeEGrupo}
            grupoDe={grupoDaMagia} />
                {pageSlice.map((m) => {
                  const isOpen = expandida === m.key;
                  if (!isOpen) return null;
                  return (
                    <React.Fragment key={m.id}>
                      {isOpen && (() => {
                        // Modo jogador: só os níveis que ele COMPROU (spec §3 "só os níveis
                        // comprados") — interseção entre "nível que existe" (m.nivel_N
                        // preenchido) e "nível que o passos comprados alcança"
                        // (NIVEIS_MAGIA.slice(0, passos), passosDisponiveisMagia já garante
                        // que o corte respeita buraco no texto — ver 01-core/game-data.jsx).
                        const niveisPermitidos = modoJogador
                          ? new Set(NIVEIS_MAGIA.slice(0, conhecido.magias.get(m.key) || 0))
                          : null;
                        return (
                        <BestDetalheModal title={m.nome} lang={lang} onClose={() => setExpandida(null)} extraClass="modal-detalhes modal-item-padrao modal-ficha-unica modal-compendio" semAbas
                          acoes={[ehAdmin && { icone: 'ti-pencil', rotulo: lang === 'en' ? 'Edit' : 'Editar',
                            onClick: () => { setExpandida(null); setEditando(m); } }]}>
                          <BestMagiaFicha m={m} lang={lang} niveisPermitidos={niveisPermitidos} />
                        </BestDetalheModal>
                        );
                      })()}
                    </React.Fragment>
                  );
                })}
        </>
      )}
    {editando !== undefined && (
      <CatalogoEditor
        tabela="magias"
        linha={editando}
        topo={window.SeletorTipoNovo ? <window.SeletorTipoNovo secao="magias" lang={lang} onTrocar={() => setEditando(undefined)} /> : null}
        lang={lang}
        onSalvo={() => { setEditando(undefined); carregarMagias(); }}
        // Lixeira ao lado do X (26/09/2026) — ver catalogos-admin-delete-2026-09-26.sql.
        onExcluido={() => { setEditando(undefined); setExpandida(null); carregarMagias(); }}
        onCancel={() => setEditando(undefined)}
      />
    )}
    </div>
  );
}

/* ============================== [19] HabilidadesList — Mestre vê todas as habilidades (DB); jogador só as que tem ============================== */
function HabilidadesList({ ac, lang, modoJogador, filtro, titulo, pedido = null, trilho = null }) {
  const { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, Badge } = (typeof UI !== 'undefined' ? UI : {});
  const [habilidades, setHabilidades] = useState(null);
  const { sorted: habSorted, sortKey, sortDir, toggleSort } = useSort(habilidades);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [expandida, setExpandida] = useState(null);
  const [page, setPage] = useState(1);
  const wrapRef = React.useRef(null);
  const PAGE_SIZE = useFitPageSize(wrapRef, { fallback: LIVRO_POR_PAGINA });
  const ehAdmin = useEhAdmin();
  const [editando, setEditando] = useState(undefined); // undefined=fechado, null=criando, objeto=editando
  const { carregando: carregandoConhecido, conhecido } = useConhecidoDoJogador(modoJogador);

  // Extraído SEM mudar comportamento (ver comentário equivalente em CriaturasList).
  const carregarHabilidades = async (cancelRef) => {
    const { data, error } = await supabaseClient.from('habilidades').select('*').order('nome', { ascending: true });
    if (cancelRef && cancelRef.atual) return;
    if (error) { console.error('[habilidades] falha ao carregar:', error); setError(error.message); setHabilidades([]); } else { setHabilidades(data || []); }
  };

  useEffect(() => {
    const cancelRef = { atual: false };
    carregarHabilidades(cancelRef);
    return () => { cancelRef.atual = true; };
  }, []);
  useEffect(() => { setPage(1); setExpandida(null); }, [query, filtro]);
  useAbrirDoLivro(pedido, query, setQuery, setExpandida, () => setEditando(null));
  // O "Novo compêndio" do menu (02/12/2026): abre o editor vazio; o + da busca saiu.
  (window.useNovoPedido || (() => {}))('habilidades', () => setEditando(null), !!ehAdmin);

  if (!Table) return <BestNoKit />;
  if (habilidades === null) return <BestLoading lang={lang} />;
  if (error) return <BestErrorBox error={error} hint={lang === 'en' ? "Make sure the 'habilidades' table exists in Supabase." : "Confira se a tabela 'habilidades' existe no Supabase."} />;
  if (modoJogador && carregandoConhecido) return <BestLoading lang={lang} />;

  const todasHabilidades = habSorted || [];

  const grupoDaHab = (h) => h.grupo;
  const buscaH = buscaDoLivro(query, todasHabilidades, grupoDaHab);
  const q = buscaH.resto.toLowerCase();
  let filtered = soDoGrupo(todasHabilidades, grupoDaHab, buscaH.grupo).filter((h) => {
    if (q && !(h.nome || '').toLowerCase().includes(q)) return false;
    return true;
  });
  if (modoJogador) filtered = filtered.filter((h) => conhecido.habilidades.has(h.key) || (pedido && pedido.chave === h.key));   // o pedido é da busca, que já conferiu (23/12/2026)
  // Submenu de Treinamento › Habilidades (26/09/2026): o grupo da habilidade.
  if (filtro) filtered = filtered.filter((h) => h.grupo === filtro);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  /* Uma coluna por grupo (03/12/2026): habilidades por grupo; a folha fatia a lista já
     na ordem dos grupos (ordenarPorGrupo, 01-core/quadro-linhas.jsx). */
  const _ordenarG = (typeof ordenarPorGrupo === 'function' ? ordenarPorGrupo : window.ordenarPorGrupo);
  const pageSlice = _ordenarG(filtered, (h) => h.grupo, (window.GRUPOS_HABILIDADES_ORDEM || null)); // em ordem de grupo; quem pagina é a tabela

  return (
    <div className="pjs diario-pagina livro-pagina">
      <BestPageHeader eyebrow={lang === 'en' ? 'TRAINING' : 'TREINAMENTO'} title={titulo || (lang === 'en' ? 'Skills' : 'Habilidades')} trilho={trilho}
        right={<BestBuscaENovo ac={ac} query={query} setQuery={setQuery}
          placeholder={lang === 'en' ? 'Search' : 'Buscar'}
          podeCriar={false} onNovo={() => setEditando(null)}
          dicaNovo={lang === 'en' ? 'New skill' : 'Nova habilidade'} />} />

      {filtered.length === 0 ? (
        <div className="best-empty diario-empty-lg">{textoListaVazia({ query, modoJogador: modoJogador, lang, oQue: 'habilidades', oQueEn: 'skill' })}</div>
      ) : (
        <>
          <LivroTabela lista="habilidades" linhas={filtered} chaveDe={(h) => h.key} onAbrir={setExpandida} sel={expandida} lang={lang}
            grupo={buscaH.grupo} versao={lang} colunasDe={colunasSoNomeEGrupo}
            grupoDe={grupoDaHab} />
                {pageSlice.map((h) => {
                  const isOpen = expandida === h.key;
                  if (!isOpen) return null;
                  /* Toda habilidade abre desde 26/09/2026: a janela ganhou a lista
                     por extenso (grupo, atributo, vantagem…), que não depende da
                     descrição. A restrição de uso continua fora (14/09/2026). */
                  const temDetalhe = true;
                  return (
                    <React.Fragment key={h.key}>
                      {isOpen && temDetalhe && (
                        <BestDetalheModal title={h.nome} lang={lang} onClose={() => setExpandida(null)} extraClass="modal-detalhes modal-item-padrao modal-ficha-unica modal-compendio" semAbas
                          acoes={[ehAdmin && { icone: 'ti-pencil', rotulo: lang === 'en' ? 'Edit' : 'Editar',
                            onClick: () => { setExpandida(null); setEditando(h); } }]}>
                          <BestHabilidadeFicha h={h} lang={lang} doCompendio />
                        </BestDetalheModal>
                      )}
                    </React.Fragment>
                  );
                })}
        </>
      )}
    {editando !== undefined && (
      <CatalogoEditor
        tabela="habilidades"
        linha={editando}
        topo={window.SeletorTipoNovo ? <window.SeletorTipoNovo secao="habilidades" lang={lang} onTrocar={() => setEditando(undefined)} /> : null}
        lang={lang}
        onSalvo={() => { setEditando(undefined); carregarHabilidades(); }}
        // Lixeira ao lado do X (26/09/2026) — ver catalogos-admin-delete-2026-09-26.sql.
        onExcluido={() => { setEditando(undefined); setExpandida(null); carregarHabilidades(); }}
        onCancel={() => setEditando(undefined)}
      />
    )}
    </div>
  );
}

/* ============================== [20] TecnicasList — Mestre vê todas as técnicas; jogador só as que tem ============================== */
/* ── Verificação do catálogo de TÉCNICAS (só admin) ────────────────
   Irmã do painel das magias, e existe pela mesma razão prática: a varredura
   de 12/09/2026 achou 8 técnicas fora do motor, e eu só as encontrei
   comparando catálogo e registro na mão. O Mestre não tinha instrumento.

   Mas a REGRA que ela verifica é o oposto da das magias, e o painel diz isso
   em voz alta:

     magia    o número mora no TEXTO. Editou, valeu na próxima conjuração.
     técnica  o número mora no CÓDIGO. Editar "por 2 rodadas" para "por 5"
              muda o que a tela promete e não muda o que o motor faz.

   Por isso o estado que importa aqui é DIVERGENTE — texto e motor contando
   histórias diferentes —, e não "ilegível". */
function TecnicasAuditoriaPainel({ tecnicas, lang, onRecarregar }) {
  const [aberto, setAberto] = React.useState(false);
  const [recarregando, setRecarregando] = React.useState(false);
  const [conferidoEm, setConferidoEm] = React.useState(null);
  const en = lang === 'en';

  const reconferir = async (e) => {
    if (e) e.stopPropagation();
    if (!onRecarregar || recarregando) return;
    setRecarregando(true);
    try { await onRecarregar(); setConferidoEm(new Date()); }
    finally { setRecarregando(false); }
  };

  const r = React.useMemo(
    () => (typeof auditarTecnicas === 'function' ? auditarTecnicas(tecnicas || []) : null),
    [tecnicas]
  );
  const noMotor = (typeof TECNICA_EFEITO_MAP === 'object' && TECNICA_EFEITO_MAP)
    ? Object.keys(TECNICA_EFEITO_MAP).length : 0;
  if (!r) return null;
  const s = resumoAuditoriaTecnicas(r);
  // Divergência é o único estado que exige ação: a tela está mentindo para o
  // jogador. Ficar de fora do motor é oportunidade, não erro.
  const temProblema = s.divergente > 0;

  const CLASSES = [
    { id: 'decisao',  pt: 'Falta uma decisão sua — o motor daria conta',
                      en: 'Needs a rules decision — the engine could handle it' },
    { id: 'sistema',  pt: 'Falta um sistema que o combate não tem',
                      en: 'Needs a system the engine lacks' },
    /* 'mestre' NÃO é pendência: é o desenho. A técnica rola o dado
       normalmente e o Mestre conduz o resultado na mesa — automatizar tiraria
       dele a decisão sobre o que o adversário faz. Vem depois das duas de
       cima justamente porque não pede nada de ninguém. */
    { id: 'mestre',   pt: 'O Mestre resolve na mesa — é assim de propósito',
                      en: 'The GM resolves it at the table — by design' },
    { id: null,       pt: 'Sem motivo registrado — vale perguntar',
                      en: 'No reason on file — worth asking' },
  ];

  return (
    <BestPainelModal lang={lang}
      rotulo={en ? 'Check' : 'Verificação'}
      titulo={en ? 'Catalog check' : 'Verificação do catálogo'}
      alerta={temProblema} aberto={aberto}
      onAbrir={() => setAberto(true)} onFechar={() => setAberto(false)}
      acoesTopo={<BotaoReconferir en={en} onRecarregar={onRecarregar} recarregando={recarregando}
        conferidoEm={conferidoEm} onClick={reconferir} />}>
        {/* O resumo "N em acordo com o motor · N fora do motor" e o aviso de que
            o número mora no código saíram em 15/09/2026, a pedido do usuário:
            técnica nova entra no motor, e a janela só lista o que pede ação. */}
        <div className="best-aud-corpo">
          <p className="best-aud-ajuda best-aud-motor">
            {en
              ? <>Engine loaded in this browser: <strong>{noMotor} techniques</strong> registered.</>
              : <>Motor carregado neste navegador: <strong>{noMotor} técnicas</strong> registradas.</>}
          </p>

          {r.divergente.length > 0 && (
            <div className="best-aud-secao">
              <div className="best-aud-titulo">
                {en ? '⚠ Text and engine disagree' : '⚠ Texto e motor discordam'} · {r.divergente.length}
              </div>
              <ul className="best-aud-lista">
                {r.divergente.map((x) => (
                  <li key={x.key}><strong>{x.nome}</strong>
                    {/* fonte 'coluna' (05/12/2026): quem diverge é a coluna da linha, não a prosa. */}
                    <span className="best-aud-det"> — {x.avisos.map((a) => (
                      a.fonte === 'coluna'
                        ? (en ? `the row's column says ${a.campo} ${a.texto}, engine uses ${a.motor}`
                              : `a coluna da linha diz ${a.campo} ${a.texto}, o motor usa ${a.motor}`)
                        : (en ? `text says ${a.campo} ${a.texto}, engine uses ${a.motor}`
                              : `o texto diz ${a.campo} ${a.texto}, o motor usa ${a.motor}`)
                    )).join('; ')}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {r.fora.length > 0 && CLASSES.map((c) => {
            const itens = r.fora.filter((x) => (c.id ? (x.motivo && x.motivo.classe === c.id) : !x.motivo));
            if (!itens.length) return null;
            return (
              <div className="best-aud-secao" key={c.id || 'sem'}>
                <div className="best-aud-titulo">{en ? c.en : c.pt} · {itens.length}</div>
                <ul className="best-aud-lista">
                  {itens.map((x) => (
                    <li key={x.key}><strong>{x.nome}</strong>
                      <span className="best-aud-det"> — {x.motivo ? x.motivo.motivo
                        : (en ? 'not in the engine; tell me if it should be'
                              : 'não está no motor; me diga se deveria estar')}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}

          <p className="best-aud-ajuda">
            {en ? `${s.ok} of ${s.total} techniques run in combat.`
                : `${s.ok} das ${s.total} técnicas funcionam em combate.`}
          </p>
        </div>
    </BestPainelModal>
  );
}

function TecnicasList({ ac, lang, modoJogador, filtro, titulo, pedido = null, trilho = null }) {
  const { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, Badge } = (typeof UI !== 'undefined' ? UI : {});
  const [tecnicas, setTecnicas] = useState(null);
  const { sorted: tecnicasSorted, sortKey, sortDir, toggleSort } = useSort(tecnicas);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [expandida, setExpandida] = useState(null);
  const [page, setPage] = useState(1);
  const wrapRef = React.useRef(null);
  const PAGE_SIZE = useFitPageSize(wrapRef, { fallback: LIVRO_POR_PAGINA });
  const ehAdmin = useEhAdmin();
  const [editando, setEditando] = useState(undefined); // undefined=fechado, null=criando, objeto=editando
  const { carregando: carregandoConhecido, conhecido } = useConhecidoDoJogador(modoJogador);

  // Extraído SEM mudar comportamento (ver comentário equivalente em CriaturasList).
  const carregarTecnicas = async (cancelRef) => {
    const { data, error } = await supabaseClient.from('tecnicas').select('*').order('nome', { ascending: true });
    if (cancelRef && cancelRef.atual) return;
    if (error) { setError(error.message); setTecnicas([]); } else { setTecnicas(data || []); }
  };

  useEffect(() => {
    const cancelRef = { atual: false };
    carregarTecnicas(cancelRef);
    return () => { cancelRef.atual = true; };
  }, []);
  useEffect(() => { setPage(1); setExpandida(null); }, [query, filtro]);
  useAbrirDoLivro(pedido, query, setQuery, setExpandida, () => setEditando(null));
  // O "Novo compêndio" do menu (02/12/2026): abre o editor vazio; o + da busca saiu.
  (window.useNovoPedido || (() => {}))('tecnicas', () => setEditando(null), !!ehAdmin);

  if (!Table) return <BestNoKit />;
  if (tecnicas === null) return <BestLoading lang={lang} />;
  if (error) return <BestErrorBox error={error} hint={lang === 'en' ? "Make sure the 'tecnicas' table exists in Supabase." : "Confira se a tabela 'tecnicas' existe no Supabase."} />;
  if (modoJogador && carregandoConhecido) return <BestLoading lang={lang} />;

  const grupoDaTec = (t) => t.tipo || 'Básica';
  const buscaT = buscaDoLivro(query, tecnicasSorted, grupoDaTec);
  const q = buscaT.resto.toLowerCase();
  let filtered = soDoGrupo(tecnicasSorted, grupoDaTec, buscaT.grupo).filter((t) => {
    if (q && !(t.nome || '').toLowerCase().includes(q)) return false;
    return true;
  });
  if (modoJogador) filtered = filtered.filter((t) => conhecido.tecnicas.has(t.key) || (pedido && pedido.chave === t.key));
  // Submenu de Treinamento › Técnicas (26/09/2026) — ver categoriaTecnica.
  // Sem a profissão desde 22/10/2026: a permissão saiu, como nas magias.
  const fMenu = separarFiltroMenu(filtro);
  if (fMenu.tipo) filtered = filtered.filter((t) => categoriaTecnica(t) === fMenu.tipo);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  /* Uma coluna por grupo (03/12/2026): técnicas por tipo; a folha fatia a lista já
     na ordem dos grupos (ordenarPorGrupo, 01-core/quadro-linhas.jsx). */
  const _ordenarG = (typeof ordenarPorGrupo === 'function' ? ordenarPorGrupo : window.ordenarPorGrupo);
  const pageSlice = _ordenarG(filtered, (t) => t.tipo || 'Básica', ['Básica', 'Especializada', 'Especial']); // em ordem de grupo; quem pagina é a tabela

  return (
    <div className="pjs diario-pagina livro-pagina">
      <BestPageHeader eyebrow={lang === 'en' ? 'TRAINING' : 'TREINAMENTO'} title={titulo || (lang === 'en' ? 'Techniques' : 'Técnicas')} trilho={trilho}
        right={<BestBuscaENovo ac={ac} query={query} setQuery={setQuery}
          placeholder={lang === 'en' ? 'Search' : 'Buscar'}
          podeCriar={false} onNovo={() => setEditando(null)}
          dicaNovo={lang === 'en' ? 'New technique' : 'Nova técnica'}
          /* A Verificação saiu em 15/11/2026, e as Sugestões no mesmo dia (usuário: "Remova 'sugestões' em técnicas"). */ />} />

      {filtered.length === 0 ? (
        <div className="best-empty diario-empty-lg">{textoListaVazia({ query, modoJogador: modoJogador, lang, oQue: 'técnicas', oQueEn: 'technique' })}</div>
      ) : (
        <>
          <LivroTabela lista="tecnicas" linhas={filtered} chaveDe={(t) => t.key} onAbrir={setExpandida} sel={expandida} lang={lang}
            grupo={buscaT.grupo} versao={lang} colunasDe={colunasSoNomeEGrupo}
            grupoDe={grupoDaTec} />
                {pageSlice.map((t) => {
                  const isOpen = expandida === t.key;
                  if (!isOpen) return null;
                  return (
                    <React.Fragment key={t.id || t.key}>
                      {isOpen && (
                        <BestDetalheModal title={t.nome} lang={lang} onClose={() => setExpandida(null)} extraClass="modal-detalhes modal-item-padrao modal-ficha-unica modal-compendio" semAbas
                          acoes={[ehAdmin && { icone: 'ti-pencil', rotulo: lang === 'en' ? 'Edit' : 'Editar',
                            onClick: () => { setExpandida(null); setEditando(t); } }]}>
                          <BestTecnicaFicha t={t} lang={lang} />
                        </BestDetalheModal>
                      )}
                    </React.Fragment>
                  );
                })}
        </>
      )}
    {editando !== undefined && (
      <CatalogoEditor
        tabela="tecnicas"
        linha={editando}
        topo={window.SeletorTipoNovo ? <window.SeletorTipoNovo secao="tecnicas" lang={lang} onTrocar={() => setEditando(undefined)} /> : null}
        lang={lang}
        onSalvo={() => { setEditando(undefined); carregarTecnicas(); }}
        // Lixeira ao lado do X (26/09/2026) — ver catalogos-admin-delete-2026-09-26.sql.
        onExcluido={() => { setEditando(undefined); setExpandida(null); carregarTecnicas(); }}
        onCancel={() => setEditando(undefined)}
      />
    )}
    </div>
  );
}

/* ============================== [21a] Peças do detalhe do item ==============================
   14/09/2026, pedido do usuário:
     • "remova a coluna armazenamento. O armazenamento, quando houver, será um
       ícone dentro do item junto com os demais" — e depois, no mesmo dia, "ao
       invés de mostrar um ícone e tooltip, eu quero o texto 'ocupa'": virou um
       quadro com rótulo em texto, igual a Dano/Alcance;
     • "se for um item mágico, informe como texto qual magia é e a descrição
       da magia" — itens.magia guarda o NOME da magia (magiaDoItem, 07-inventario).
   Também usadas pela página de itens da campanha (itens-campanha.jsx). */
function temArmazenamentoItem(it) {
  const tem = (v) => v != null && v !== '' && Number.isFinite(Number(v));
  return !!it && ((tem(it.armazena) && Number(it.armazena) > 0) || tem(it.ocupa));
}

function BestItemArmazenamento({ item, lang, omitir }) {
  if (!temArmazenamentoItem(item)) return null;
  const fora = new Set(omitir || []);
  const en = lang === 'en';
  // Vírgula decimal, como a altura (0,80m) e o peso (0,5kg). Inteiro sem casa
  // (28/09/2026: "mostrar o '3.0' como '3', mantenha apenas o '0.1' como '0.1'").
  const fmt = (v) => String(Number(v)).replace('.', ',');
  // Rótulo em TEXTO (14/09/2026: "eu quero o texto 'ocupa'"); linha de lista
  // desde 26/09/2026 — quem a usa monta a BestFichaLista em volta.
  return (
    <>
      {!fora.has('ocupa') && item.ocupa != null && item.ocupa !== '' && <BestLinha rotulo={en ? 'Takes up' : 'Ocupa'} valor={fmt(item.ocupa)} />}
      {!fora.has('armazena') && Number(item.armazena) > 0 && <BestLinha rotulo={en ? 'Stores' : 'Armazena'} valor={fmt(item.armazena)} />}
    </>
  );
}

/* Animal ligado à criatura (itens.criatura_id, 14/09/2026): a característica
   vem da CRIATURA — o item só a mostra. `criaturasPorId` = { [id]: linha }. */
function useCriaturasPorId() {
  const [mapa, setMapa] = useState({});
  useEffect(() => {
    let cancelado = false;
    fetchTabelaPaginada('criaturas', { colunas: 'id, nome, montaria, subtipo, velocidade, peso', ordem: ['nome'] })
      .then(({ data }) => {
        if (cancelado) return;
        const m = {};
        (data || []).forEach((c) => { m[c.id] = c; });
        setMapa(m);
      });
    return () => { cancelado = true; };
  }, []);
  return mapa;
}

/* ── BestItemFicha — o corpo da janela de um item (26/09/2026) ──────────────
   "Quando clico em um item das páginas, comércio, etc. Ele abre um modal muito
    bonito com abas. Eu quero que o modal de itens na ficha, na loja e no
    inventário, abram um modal igual." (usuário)
   Era JSX solto dentro de ItensList; saiu para cá para o Comércio e o
   inventário (DetalhesItemModal, 07-inventario) desenharem O MESMO corpo —
   Descrição, Efeitos, Características e a magia do item —, e as abas do
   BestDetalheModal saem dele sozinhas. `antes` e `depois` são seções da
   instância (sagração, conteúdo do recipiente, nota), que o catálogo não tem. */
/* ── BestTecnicaFicha — o corpo da janela de uma técnica (26/09/2026) ──
   Saiu de TecnicasList para a ficha (aba Conhecimento) abrir a MESMA janela ao
   clicar numa técnica. `linhasExtras` entra no começo de Características —
   na ficha, o nível comprado e o total do personagem. */
/* ── BestMagiaFicha / BestHabilidadeFicha — os corpos das janelas do
   Treinamento (26/09/2026). Saíram de MagiasList e HabilidadesList para a
   ficha (aba Conhecimento) abrir a MESMA janela de consulta — descrição,
   efeito, características —, e não a janela de usar ("não o modal para usar
   a habilidade ou magia"). `linhasExtras` entra no começo de Características:
   na ficha, o que o personagem tem (nível, total). `niveisPermitidos`
   (Set) limita os níveis mostrados; sem ele, todos. */
/* Os níveis ficam na Descrição em TODA janela de magia desde 26/09/2026
   ("o modal de usar magia e magia, assim como todos os outros, devem ser o
   mesmo"). A opção continua para quem precisar da aba separada. */
/* ── Livros que ensinam a magia (22/10/2026) ───────────────────────────
   No lugar da Exclusividade: a permissão saiu das magias — qualquer
   profissão aprende pelo item —, e o que interessa é DE ONDE se aprende.
   Vínculos (livro_pergaminhos) e nomes dos livros vêm uma vez só e ficam
   em cache: a ficha da magia abre muitas vezes. Falha = linha vazia. */
let _livrosPorPergaminho = null;
function carregarLivrosPorPergaminho() {
  if (_livrosPorPergaminho) return _livrosPorPergaminho;
  _livrosPorPergaminho = Promise.all([
    fetchTabelaPaginada('livro_pergaminhos', { colunas: 'livro_slug,pergaminho_slug', ordem: ['livro_slug', 'pergaminho_slug'] }),
    fetchTabelaPaginada('itens', { colunas: 'slug,nome', filtros: [['grupo', 'Itens']], ordem: ['nome'] }),
  ]).then(([vinc, livros]) => {
    const nome = {};
    ((livros && livros.data) || []).forEach((l) => { nome[l.slug] = l.nome; });
    const out = {};
    ((vinc && vinc.data) || []).forEach((v) => {
      if (!nome[v.livro_slug]) return;
      (out[v.pergaminho_slug] = out[v.pergaminho_slug] || []).push(nome[v.livro_slug]);
    });
    return out;
  }).catch(() => { _livrosPorPergaminho = null; return {}; });
  return _livrosPorPergaminho;
}
function useLivrosDaMagia(key) {
  const [livros, setLivros] = useState([]);
  useEffect(() => {
    let vivo = true;
    if (!key || typeof fetchTabelaPaginada !== 'function') return undefined;
    carregarLivrosPorPergaminho().then((mapa) => { if (vivo) setLivros((mapa && mapa['pergaminho_' + key]) || []); });
    return () => { vivo = false; };
  }, [key]);
  return livros;
}

/* ALVO (01/12/2026, usuário: "para dizer até quantos alvos podem ser
   afetados"). SÓ O NÚMERO (09/12/2026, usuário: "Na linha do modal 'Alvo' não
   precisa escrever '1 alvo', apenas o número '1' basta") — o rótulo já diz
   Alvo. Era "1 alvo", "Até 3 alvos". Vazio = não informado, a linha some. */
function textoDosAlvos(n, lang) {
  void lang;
  const v = Number(n);
  if (n == null || n === '' || !Number.isFinite(v) || v < 1) return null;
  return String(v);
}

/* A magia por campos (01/12/2026): o elemento por extenso e o dano com o que
   ele sobe a cada nível — "12 (+6 por nível)". */
const NOME_ELEMENTO = { fogo: 'Fogo', agua: 'Água', ar: 'Ar', terra: 'Terra', celestial: 'Celestial', infernal: 'Infernal' };
function textoDoElemento(e) { return e ? (NOME_ELEMENTO[e] || e) : null; }
/* O Valor base tem sinal (02/12/2026): negativo é dano, positivo é cura. A
   linha se chama pelo que ele é, e o número vai sem sinal. */
/* AFETA (02/12/2026): o Valor base vai para o campo escolhido, na Direta e na
   Indireta. Sem Afeta gravado, é a energia física — o que o motor fazia antes
   de o campo existir. Energia e karma: Cura/Dano; os demais: Bônus/Penalidade. */
const AFETA_ENERGIAS = ['energia_fisica', 'energia_heroica', 'karma'];
function temValorDaMagia(m) {
  return !!m && (m.forma === 'Direta' || m.forma === 'Indireta') && Number(m.dano_base) !== 0 && m.dano_base != null;
}
function afetaDaMagiaLeitura(m) { return (m && m.afeta) || 'energia_fisica'; }
function textoDoAfeta(m, lang) {
  if (!temValorDaMagia(m)) return null;
  const d = typeof window !== 'undefined' && window.condicaoDef ? window.condicaoDef(afetaDaMagiaLeitura(m)) : null;
  return d ? (lang === 'en' ? d.en : d.pt) : null;
}
function rotuloDoValorDireto(m, lang) {
  const pos = Number(m && m.dano_base) > 0;
  if (AFETA_ENERGIAS.includes(afetaDaMagiaLeitura(m))) {
    return lang === 'en' ? (pos ? 'Healing' : 'Damage') : (pos ? 'Cura' : 'Dano');
  }
  return lang === 'en' ? (pos ? 'Bonus' : 'Penalty') : (pos ? 'Bônus' : 'Penalidade');
}
function textoDoDanoDireto(m, lang) {
  const base = Math.abs(Number(m && m.dano_base) || 0);
  if (!base) return null;
  const mult = Number(m.multiplicador) || 0;
  // "16 (4 por nível)" (02/12/2026, usuário): sem o sinal de mais.
  return mult ? `${base} (${mult} ${lang === 'en' ? 'per level' : 'por nível'})` : String(base);
}

function BestMagiaFicha({ m, lang, niveisPermitidos, linhasExtras, niveisNaDescricao = true }) {
  /* `niveisNaDescricao` (26/09/2026, janela de usar da ficha): "coloque os
     níveis junto com descrição, e chama tudo de descrição". Sem o data-aba, o
     bloco dos níveis entra na aba da seção anterior — a Descrição. */
  /* Sem nível nenhum para mostrar, nada: a janela de uso da ficha passa um
     conjunto vazio (09/12/2026) e uma caixa vazia deixava um buraco. */
  const niveisVisiveis = [{ n: 1, t: m.nivel_1 }, { n: 3, t: m.nivel_3 }, { n: 5, t: m.nivel_5 }, { n: 7, t: m.nivel_7 }, { n: 9, t: m.nivel_9 }]
    .filter((x) => x.t)
    .filter((x) => !niveisPermitidos || niveisPermitidos.has(x.n));
  const niveis = !niveisVisiveis.length ? null : (
    <div className="best-niveis" data-aba={niveisNaDescricao ? undefined : (lang === 'en' ? 'Levels' : 'Níveis')}>
      {niveisVisiveis
        .map((x) => (
        <div key={x.n} className="best-nivel"><span className="best-nivel-n">{x.n}</span><span className="best-nivel-t">{x.t}</span></div>
      ))}
    </div>
  );
  return (
    <>
      <BestDescricao texto={separarItensNecessarios(m.descricao).texto} lang={lang} />
      {/* Magia por campos (01/12/2026): os textos dos níveis não aparecem mais. */}
      {niveisNaDescricao && !m.forma && niveis}
      {/* Lista por extenso (26/09/2026), no lugar da faixa de permissão. */}
      <BestFichaLista titulo={lang === 'en' ? 'Traits' : 'Características'} colunas={5}>   {/* 5 por linha na janela (01/12/2026, usuário) */}
        {linhasExtras}
        <BestLinha rotulo={lang === 'en' ? 'Type' : 'Tipo'} valor={m.tipo} />
        <BestLinha rotulo={lang === 'en' ? 'Class' : 'Classe'} valor={m.classe} />
        <BestLinha rotulo={lang === 'en' ? 'Evocation' : 'Evocação'} valor={m.evocacao} />
        <BestLinha rotulo={lang === 'en' ? 'Range' : 'Alcance'} valor={abreviarAlcance(m.alcance)} />
        <BestLinha rotulo={lang === 'en' ? 'Targets' : 'Alvo'} valor={textoDosAlvos(m.alvos, lang)} />
        <BestLinha rotulo={lang === 'en' ? 'Duration' : 'Duração'} valor={m.duracao} />
        <BestLinha rotulo={lang === 'en' ? 'Cost' : 'Custo'} valor={m.custo} />
        {/* A magia por campos (01/12/2026): Forma, Elemento, Dano e Área. */}
        <BestLinha rotulo={lang === 'en' ? 'Form' : 'Forma'} valor={m.forma} />
        <BestLinha rotulo={lang === 'en' ? 'Element' : 'Elemento'} valor={m.forma ? textoDoElemento(m.elemento) : null} />
        <BestLinha rotulo={rotuloDoValorDireto(m, lang)} valor={temValorDaMagia(m) ? textoDoDanoDireto(m, lang) : null} />
        <BestLinha rotulo={lang === 'en' ? 'Affects' : 'Afeta'} valor={textoDoAfeta(m, lang)} />
        <BestLinha rotulo={lang === 'en' ? 'Area' : 'Área'} valor={m.forma === 'Direta' && Number(m.area) > 0 ? m.area + (lang === 'en' ? ' m' : ' metros') : null} />
        {/* A invocação (01/12/2026): da mais fraca (nível 1) para a mais forte. */}
        <BestLinha rotulo={lang === 'en' ? 'Creature' : 'Criatura'} largo valor={m.forma === 'Invocação' ? m.criaturas_invocadas : null} />
        {/* As condições (01/12/2026): os ícones, verde ou roxo, com as rodadas —
            na mesma linha da Área (usuário: '"condições" fica inline com "área"'). */}
        <BestLinha rotulo={lang === 'en' ? 'Conditions' : 'Condições'}
          valor={window.temCondicoes && window.temCondicoes(m) && window.CondicoesLista ? <window.CondicoesLista lista={m.condicoes} semRodadas={!!m.forma} lang={lang} /> : null} />
        {/* A linha dos LIVROS saiu (30/11/2026, usuário: "No modal de magias, ainda
            há o 'Livro da Trilha dos Exploradores'"): nenhum livro na ficha da magia. */}
        {/* Tirado do fim da descrição — ver separarItensNecessarios. */}
        {/* Só em Ritual (22/10/2026). */}
        {m.evocacao === 'Ritual' && (
          <BestLinha rotulo={lang === 'en' ? 'Required items' : 'Itens necessários'} valor={m.itens_necessarios || separarItensNecessarios(m.descricao).itens} largo />
        )}
      </BestFichaLista>
      {!niveisNaDescricao && !m.forma && niveis}
    </>
  );
}

function BestHabilidadeFicha({ h, lang, linhasExtras, doCompendio = false }) {
  const en = lang === 'en';
  return (
    <>
      <BestDescricao texto={h.descricao} lang={lang} />
      <BestFichaLista titulo={en ? 'Traits' : 'Características'} colunas={2}>
        {linhasExtras}
        {/* Sem 'Grupo' na ficha (26/09/2026, 'em características das habilidades,
            remova grupo'). NO COMPÊNDIO o grupo volta, com a restrição de
            armadura (09/12/2026, usuário: "Em habilidades falta colocar grupo,
            restrição de armadura, restrição de arma"): a tabela de fora ficou só
            com nome e grupo, e o resto mora aqui. */}
        {doCompendio && <BestLinha rotulo={en ? 'Group' : 'Grupo'} valor={h.grupo} />}
        <BestLinha rotulo={en ? 'Attribute' : 'Atributo'} valor={atributoPorExtenso(h.ajuste, en)} />
        {doCompendio && <BestLinha rotulo={en ? 'Armor restriction' : 'Restrição de armadura'} valor={restricaoDeArmaduraTexto(h, en) || (en ? 'None' : 'Nenhuma')} />}
        {/* Restrição de arma (09/12/2026): a coluna nova habilidades.restricao_armas,
            nas siglas dos grupos, dita por extenso. */}
        {doCompendio && <BestLinha rotulo={en ? 'Weapon restriction' : 'Restrição de arma'} valor={gruposDeArmaPorExtenso(h.restricao_armas, en) || (en ? 'None' : 'Nenhuma')} />}
        <BestLinha rotulo={lang === 'en' ? 'Advantage' : 'Vantagem'} valor={h.vantagem} />
        <BestLinha rotulo={lang === 'en' ? 'Disadvantage' : 'Desvantagem'} valor={h.desvantagem} />
        <BestLinha rotulo={lang === 'en' ? 'Targets' : 'Alvo'} valor={textoDosAlvos(h.alvos, lang)} />
        <BestLinha rotulo={lang === 'en' ? 'Cost' : 'Custo'} valor={h.custo} />
      </BestFichaLista>
    </>
  );
}

function BestTecnicaFicha({ t, lang, linhasExtras }) {
  return (
    <>
      <BestDescricao texto={t.descricao} lang={lang} />
      {/* O EFEITO VOLTOU (26/09/2026: "ao clicar na técnica e mostrar
          sua descrição, mostre também seu efeito"). De 11/09 até aqui
          ficava só na mesa, no painel de ação. */}
      {/* O EFEITO SAIU (01/12/2026, usuário: "não precisamos mais da parte de
          efeito. Pois todos os efeitos vão ser informados nos campos") — as
          condições e os campos da técnica dizem o que ela faz. */}
      {/* Cinco colunas, como a magia (02/12/2026, usuário: "Condições ainda não
          estão inline com grupo de armaduras em técnicas"): Rodadas, os dois
          grupos e as Condições (duas casas) na segunda linha. */}
      <BestFichaLista titulo={lang === 'en' ? 'Traits' : 'Características'} colunas={5}>
        {linhasExtras}
        {/* 01/12/2026, usuário: 'do lado direito não aparece "Grupo de
            armaduras". Altere o texto "Grupos de armas" para "Grupo de armas".
            Remova "Custo" e "Categoria".' Os dois grupos lado a lado. */}
        <BestLinha rotulo={lang === 'en' ? 'Use' : 'Uso'} valor={t.uso} />
        <BestLinha rotulo={lang === 'en' ? 'Difficulty' : 'Dificuldade'} valor={t.dificuldade} />
        <BestLinha rotulo={lang === 'en' ? 'Range' : 'Alcance'} valor={abreviarAlcance(t.alcance)} />
        {/* Execução e Rodadas no lugar da Duração (01/12/2026). */}
        <BestLinha rotulo={lang === 'en' ? 'Targets' : 'Alvo'} valor={textoDosAlvos(t.alvos, lang)} />
        <BestLinha rotulo={lang === 'en' ? 'Execution' : 'Execução'} valor={t.execucao} />
        {/* "Duração · 1 rodada" (03/12/2026, usuário), não "Rodadas · 1". */}
        <BestLinha rotulo={lang === 'en' ? 'Duration' : 'Duração'} valor={(window.textoDeRodadas || ((v) => v))(t.rodadas, lang === 'en')} />
        {/* Armas em SIGLA (26/09/2026: "pode abreviar as armas 'PL, PM'"). */}
        <BestLinha rotulo={lang === 'en' ? 'Weapon group' : 'Grupo de armas'} valor={siglasDeArma(t.grupo_armas)} />
        <BestLinha rotulo={lang === 'en' ? 'Armor group' : 'Grupo de armaduras'} valor={siglasDeArmadura(t.grupo_armaduras)} />
        {/* As condições (01/12/2026): os ícones, verde ou roxo, com as rodadas. */}
        <BestLinha rotulo={lang === 'en' ? 'Conditions' : 'Condições'} classe="best-stat--condicoes"
          valor={window.temCondicoes && window.temCondicoes(t) && window.CondicoesLista ? <window.CondicoesLista lista={window.condicoesDaTecnica(t)} max={3} semRodadas lang={lang} /> : null} />
      </BestFichaLista>
    </>
  );
}

/* ── O PASSE DO ITEM (22/10/2026) ──────────────────────────────────────────
   "Passe + página única" (usuário): os números que se consultam no meio da
   cena saem de Características e sobem para um passe fixo no topo da janela.
   O que entra depende do item — arma: dano e grupo; armadura: defesa,
   absorção e resistência; recipiente: quanto armazena; todos: quanto ocupa.
   A instância soma "onde está" e a quantidade; a loja soma preço e estoque
   (`extras`). O que vai para o passe NÃO se repete na lista (`omitir`). */
function celulasDoItem(it, lang, opcoes) {
  const { quantidade, onde, resistenciaTexto, extras, soMagia } = opcoes || {};
  const en = lang === 'en';
  const fmt = (v) => String(Number(v)).replace('.', ',');
  const tem = (v) => v != null && v !== '' && v !== 0 && v !== '0';
  const c = [];
  if (it.magia) {
    const nv = it.nivel_magia != null && it.nivel_magia !== '' ? Number(it.nivel_magia) : null;
    c.push({ chave: 'magia', rotulo: en ? 'Spell' : 'Magia', texto: true, lider: true,
      valor: it.magia + (nv != null ? ` · ${en ? 'Level' : 'Nível'} ${nv}` : '') });
  }
  /* SÓ A MAGIA (15/11/2026, usuário, sobre a janela do Compêndio: "Remove o
     card e transforme em lista, dano, resistência e ocupa. O card acima será
     usado para apresentar magias, por exemplo em 'Aleteias'"). Os números
     descem para a lista (numerosDoItem) e o grupo para a frase. */
  if (soMagia) return c;
  if (onde) c.push({ chave: 'onde', rotulo: en ? 'Where' : 'Onde está', valor: onde, texto: true });
  (extras || []).filter(Boolean).forEach((e) => c.push(e));
  if (Number(quantidade) > 1) c.push({ chave: 'quantidade', rotulo: en ? 'Quantity' : 'Quantidade', valor: Number(quantidade) });
  if (ehArma(it) && tem(it.dano)) c.push({ chave: 'dano', rotulo: en ? 'Damage' : 'Dano', valor: it.dano, lider: true });
  /* Por extenso aqui também (27/10/2026): a célula do passe e a linha de
     Características são o MESMO dado, e quando o passe mostra o Grupo a
     linha some (ver `omitir`) — deixar a sigla aqui seria deixá-la como a
     única leitura possível em metade dos casos. */
  if (ehArma(it) && gruposDeArmaPorExtenso(it.grupo_armas, en)) {
    c.push({ chave: 'grupo', rotulo: en ? 'Group' : 'Grupo', valor: gruposDeArmaPorExtenso(it.grupo_armas, en) });
  }
  if (tem(it.defesa)) c.push({ chave: 'defesa', rotulo: en ? 'Defense' : 'Defesa', valor: it.defesa, lider: !ehArma(it) });
  if (tem(it.absorcao)) c.push({ chave: 'absorcao', rotulo: en ? 'Absorption' : 'Absorção', valor: it.absorcao });
  if (Number(it.resistencia) > 0) c.push({ chave: 'resistencia', rotulo: en ? 'Durability' : 'Resistência', valor: resistenciaTexto != null ? resistenciaTexto : it.resistencia });
  if (Number(it.armazena) > 0) c.push({ chave: 'armazena', rotulo: en ? 'Stores' : 'Armazena', valor: fmt(it.armazena) });
  if (it.ocupa != null && it.ocupa !== '') c.push({ chave: 'ocupa', rotulo: en ? 'Takes up' : 'Ocupa', valor: fmt(it.ocupa) });
  /* Um passe só com "Ocupa" é uma faixa vazia de 640px: sem passe, e o
     Ocupa volta para Características. */
  if (c.length === 1 && c[0].chave === 'ocupa') return [];
  // Texto primeiro (onde está, preço, magia), depois o número que define o item.
  return [...c.filter((x) => x.texto), ...c.filter((x) => !x.texto && x.lider), ...c.filter((x) => !x.texto && !x.lider)];
}
function ItemPasse({ celulas }) {
  if (!celulas || !celulas.length) return null;
  // Sem célula de texto nem líder, as numéricas dividem o passe por igual.
  const igual = !celulas[0].texto && !celulas[0].lider;
  return (
    <div className={'mn-passe item-passe' + (igual ? ' mn-passe--igual' : '')}>
      {celulas.map((c) => (
        <div className={'mn-celula' + (c.lider ? ' mn-celula--lider' : '') + (c.texto ? ' mn-celula--texto' : '')} key={c.chave} data-celula={c.chave}>
          <span className="mn-rotulo">{c.rotulo}</span>
          <span className="mn-celula-valor">{c.valor}</span>
        </div>
      ))}
    </div>
  );
}
/* Para quem monta a janela: `topo` vai na BestDetalheModal, `omitir` na ficha. */
function passeDoItem(it, lang, opcoes) {
  const celulas = it ? celulasDoItem(it, lang, opcoes) : [];
  const omitir = celulas.map((c) => c.chave);
  /* O PREÇO NÃO SE DIZ DUAS VEZES (27/10/2026, pedido do usuário: "não precisa
     repetir em 'características' o preço, pois ele já aparece no topo do
     modal"). Quem monta a janela da loja põe o Preço no passe; "Valor" em
     Características é o mesmo dinheiro em outras palavras. */
  if (omitir.includes('preco')) omitir.push('valor');
  return { topo: celulas.length ? <ItemPasse celulas={celulas} /> : null, omitir };
}

/* A FRASE DA BASE SAIU (26/10/2026, pedido do usuário: "remova esse texto 'O
   Colar de Marfim é um adorno rústico de ossos'"). Viveu um dia: dizer o
   nome da base em prosa, logo abaixo de um título que já traz o nome do
   exemplar, era repetir a mesma coisa em duas linhas. A base continua
   escolhendo a pintura e vivendo no editor — só não se anuncia na janela. */

/* ── A COR DE CADA STATUS NO TEXTO (30/10/2026) ───────────────────────────
   O usuário ditou as cores: "Energia Física, Atributo Físico: Vermelho ·
   Energia Heroica, Atributo Carisma: Verde · Karma, Atributo Aura: Azul ·
   Velocidade, Atributo Agilidade: Amarelo · Doença, Sono, Sede, Fome, Frio,
   Calor, Vício, Loucura, Má Fama: Roxo · Defesa, Absorção, Resistência:
   Ciano · Peso, Casa, Preço: Branco Negrito". Desonra é o nome da Má Fama
   nos efeitos dos itens, e entra no roxo junto. Força, Intelecto e Percepção
   não foram listados: saem na tinta do texto, sem cor.

   O tom mora no CSS (.st-tom--*, index.css); aqui só se decide QUAL. A
   chave é o nome sem acento e em minúsculas, para casar "Má Fama" e "ma
   fama" igual. */
const ST_TOM_POR_NOME = (() => {
  const m = {};
  const pos = (tom, nomes) => nomes.forEach((n) => { m[n] = tom; });
  pos('vermelho', ['energia fisica', 'fisico', 'ef', 'physical energy', 'physique']);
  pos('verde',    ['energia heroica', 'carisma', 'eh', 'heroic energy', 'charisma']);
  pos('azul',     ['karma', 'aura', 'ka']);
  pos('amarelo',  ['velocidade', 'agilidade', 'speed', 'agility']);
  pos('roxo',     ['doenca', 'sono', 'sede', 'fome', 'frio', 'calor', 'vicio', 'loucura', 'malfalado', 'ma fama', 'desonra',
                   'illness', 'sleepiness', 'thirst', 'hunger', 'cold', 'heat', 'addiction', 'madness', 'ill repute']);
  pos('ciano',    ['defesa', 'absorcao', 'resistencia', 'defense', 'absorption', 'durability']);
  pos('forte',    ['peso', 'casa', 'casas', 'preco', 'weight', 'slot', 'slots', 'price']);
  return m;
})();
const stSemAcento = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
function tomDoStatus(nome) {
  return ST_TOM_POR_NOME[stSemAcento(nome)] || null;
}
/* "3 de defesa" inteiro na cor do status: número e nome são uma coisa só
   para quem lê. `tom` força um (o preço, que é um valor e não um nome). */
/* O que não tem cor definida (Força, dano, alcance...) sai em BRANCO NEGRITO
   (30/10/2026, usuário: "O que não foi definido como cor, use branco
   negrito"). */
function StatusNoTexto({ status, tom, children }) {
  const t = tom || tomDoStatus(status) || 'forte';
  return <span className={'st-tom st-tom--' + t}>{children}</span>;
}

/* AS CARACTERÍSTICAS EM FRASE (30/10/2026, usuário, para a Calça de Couro:
   "Este item possui 3 de defesa, 1 de absorção e 1 de resistência. Para
   equipá-lo, é necessário pelo menos -1 de força. Para carregar este item é
   necessário pelo menos 1 casa livre no inventário e 1 de peso livre por
   unidade. Seu preço original de comércio é de 2 moedas de prata.").

   Cada frase só nasce se o item tem o dado; o que o passe do topo já mostra
   (`fora`) não se repete aqui — a mesma regra das linhas. Toda pilha ocupa
   UMA casa da grade, por isso "1 casa livre" é fixo; o peso é o `ocupa`. */
function fraseDoItem(it, lang, { fora, resistenciaTexto, criaturasPorId, semNumeros = false } = {}) {
  if (!it) return null;
  const en = lang === 'en';
  /* semNumeros (07/11/2026): o que é número — carga, armazena, defesa,
     absorção, resistência, força, preço, dano, eficácia e alcance — vai para
     as células de numerosDoItem, e a frase fica só com o que é palavra. */
  const sai = (k) => (fora && fora.has(k)) || (semNumeros && NUMEROS_DO_ITEM.includes(k));
  const num = (v) => (en ? String(Number(v)) : String(Number(v)).replace('.', ','));
  const tem = (v) => v != null && v !== '' && Number(v) !== 0 && Number.isFinite(Number(v));
  const frases = [];

  /* O FORMATO DE 30/10/2026 (usuário, segunda rodada): o número junto do
     nome, sem "de" — "3 resistência", "-2 força", "3 carga", "21 base" — e a
     ORDEM dele: carregar, possui, equipar, preço, dano, grupo/atributo/
     alcance. Para recipiente: "Para carregar este item é necessário pelo
     menos 1 casa livre no inventário, e pode armazenar 15 carga." */
  const e_ = en ? ' and ' : ' e ';
  const juntar = (partes) => partes.flatMap((p, i) => (i === 0 ? [p] : [i === partes.length - 1 ? e_ : ', ', p]));

  /* 1. Carregar — e o que o recipiente armazena. Sem a casa desde a terceira
     rodada (30/10/2026, usuário: "Para carregar este item é necessário 5
     carga livre por unidade."): a casa é sempre uma, e a grade já mostra. */
  const carga = !sai('ocupa') && tem(it.ocupa)
    ? <StatusNoTexto status="peso">{en ? `${num(it.ocupa)} weight` : `${num(it.ocupa)} de peso`}</StatusNoTexto> : null;
  const guarda = !sai('armazena') && Number(it.armazena) > 0
    ? <StatusNoTexto tom="forte">{en ? `${num(it.armazena)} weight` : `${num(it.armazena)} de peso`}</StatusNoTexto> : null;
  if (carga) {
    frases.push(<React.Fragment key="carregar">{en ? 'To carry this item you need ' : 'Para carregar este item é necessário '}
      {carga}{en ? ' free per unit' : ' livre por unidade'}
      {guarda ? <>{en ? ', and it can store ' : ', e pode armazenar '}{guarda}</> : null}.</React.Fragment>);
  } else if (guarda) {
    frases.push(<React.Fragment key="carregar">{en ? 'It can store ' : 'Pode armazenar '}{guarda}.</React.Fragment>);
  }

  // 2. "Possui 3 defesa, 1 absorção e 3 resistência." — em ciano.
  const possui = [];
  if (!sai('defesa') && tem(it.defesa)) possui.push(['defesa', en ? `${num(it.defesa)} defense` : `${num(it.defesa)} defesa`]);
  if (!sai('absorcao') && tem(it.absorcao)) possui.push(['absorcao', en ? `${num(it.absorcao)} absorption` : `${num(it.absorcao)} absorção`]);
  if (!sai('resistencia') && tem(it.resistencia)) {
    // Na peça, a resistência é a de agora: "1 resistência (de 3)", se gasta.
    const [agora, max] = String(resistenciaTexto != null ? resistenciaTexto : it.resistencia).split('/');
    const gasta = max != null && Number(agora) < Number(max);
    possui.push(['resistencia', en
      ? `${num(agora)} durability${gasta ? ` (of ${num(max)})` : ''}`
      : `${num(agora)} resistência${gasta ? ` (de ${num(max)})` : ''}`]);
  }
  if (possui.length) {
    frases.push(<React.Fragment key="possui">{en ? 'It has ' : 'Possui '}
      {juntar(possui.map(([k, txt]) => <StatusNoTexto key={k} status={k}>{txt}</StatusNoTexto>))}.</React.Fragment>);
  }

  // 3. "Para equipá-lo, é necessário -2 força."
  if (!sai('forca') && tem(it.forca_req)) {
    frases.push(<React.Fragment key="forca">{en ? 'To equip it, you need ' : 'Para equipá-lo, é necessário '}
      <StatusNoTexto status="forca">{en ? `${num(it.forca_req)} strength` : `${num(it.forca_req)} força`}</StatusNoTexto>.</React.Fragment>);
  }

  // 4. "Seu preço original de comércio é 2 moedas de ouro e 3 moedas de prata." — cada moeda à parte.
  if (!sai('valor') && tem(it.valor_latao)) {
    const _paraMoedas = (typeof latoesToMoedas !== 'undefined' && latoesToMoedas) || window.latoesToMoedas;
    const ordem = (typeof MOEDA_ORDEM !== 'undefined' && MOEDA_ORDEM) || window.MOEDA_ORDEM || ['ouro', 'prata', 'cobre', 'latao'];
    if (_paraMoedas) {
      const m = _paraMoedas(Math.max(0, Math.round(Number(it.valor_latao) || 0)));
      const nomes = en ? { ouro: 'gold', prata: 'silver', cobre: 'copper', latao: 'brass' } : { ouro: 'ouro', prata: 'prata', cobre: 'cobre', latao: 'latão' };
      const moedas = ordem.filter((t) => m[t] > 0).map((t) => (
        <StatusNoTexto key={t} tom="forte">{en
          ? `${m[t]} ${nomes[t]} coin${m[t] > 1 ? 's' : ''}`
          : `${m[t]} moeda${m[t] > 1 ? 's' : ''} de ${nomes[t]}`}</StatusNoTexto>));
      if (moedas.length) {
        frases.push(<React.Fragment key="preco">{en ? 'Its original trade price is ' : 'Seu preço original de comércio é '}{juntar(moedas)}.</React.Fragment>);
      }
    }
  }

  /* 5. "Seu dano é 21 base, possui -2 armaduras pesadas, 0 armaduras médias e
     +2 armaduras leves." — de pesada para leve, com sinal. Quando o passe
     do topo já mostra o Dano, a frase diz só a eficácia. */
  if (!sai('eficacia') && it.dano != null && it.dano !== '') {
    const sinal = (v) => (Number(v) > 0 ? '+' + num(v) : num(v));
    const contra = [['dano_p', en ? 'heavy' : 'pesadas'], ['dano_m', en ? 'medium' : 'médias'], ['dano_l', en ? 'light' : 'leves']]
      .filter(([k]) => it[k] != null && it[k] !== '' && Number.isFinite(Number(it[k])))
      .map(([k, tipo]) => <StatusNoTexto key={k}>{en ? `${sinal(it[k])} vs ${tipo} armor` : `${sinal(it[k])} armaduras ${tipo}`}</StatusNoTexto>);
    if (!sai('dano')) {
      frases.push(<React.Fragment key="dano">{en ? 'Its damage is ' : 'Seu dano é '}
        <StatusNoTexto>{en ? `${num(it.dano)} base` : `${num(it.dano)} base`}</StatusNoTexto>
        {contra.length ? <>{en ? ', with ' : ', possui '}{juntar(contra)}.</> : '.'}</React.Fragment>);
    } else if (contra.length) {
      frases.push(<React.Fragment key="dano">{en ? 'It has ' : 'Possui '}{juntar(contra)}.</React.Fragment>);
    }
  }

  /* 6. "Seu ataque é ajustado pelo atributo agilidade, e seu grupo é o de
     corte leve." (usuário, 15/11/2026) — o atributo e o alcance primeiro, o
     grupo fecha a frase. Antes (30/10/2026) o grupo a abria: "Pertence ao
     grupo de armas perfuração leve, seu ataque é ajustado…". */
  const oracoes = [];
  let oracaoGrupo = null;
  if (ehArma(it)) {
    const grupos = sai('grupo') ? null : gruposDeArmaPorExtenso(it.grupo_armas, en);
    if (grupos) {
      const varios = grupos.includes(',');
      oracaoGrupo = (<React.Fragment key="grupo">{en ? (varios ? 'its groups are ' : 'its group is ')
        : (varios ? 'seus grupos são os de ' : 'seu grupo é o de ')}
        <StatusNoTexto>{en ? grupos : grupos.toLocaleLowerCase('pt-BR')}</StatusNoTexto></React.Fragment>);
    }
  }
  const atributo = atributoPorExtenso(it.ajuste_atributo, en);
  if (atributo) {
    // O atributo na cor dele: agilidade amarelo, físico vermelho, aura azul…
    oracoes.push(<React.Fragment key="atributo">{en ? 'its attack is adjusted by ' : 'seu ataque é ajustado pelo atributo '}
      <StatusNoTexto status={atributo}>{en ? atributo : atributo.toLocaleLowerCase('pt-BR')}</StatusNoTexto></React.Fragment>);
  }
  const metros = Number(it.alcance);
  if (!sai('alcance') && Number.isFinite(metros) && metros > 0) {
    oracoes.push(<React.Fragment key="alcance">{en ? 'its range is ' : 'seu alcance é de '}
      <StatusNoTexto>{en ? `${num(metros)} ${metros === 1 ? 'meter' : 'meters'}` : `${num(metros)} ${metros === 1 ? 'metro' : 'metros'}`}</StatusNoTexto></React.Fragment>);
  }
  /* SEM A FRASE DA ARMA (03/12/2026, usuário: 'Remova esse texto "Seu ataque é
     ajustado pelo atributo agilidade, e seu grupo é o de perfuração pesada." e
     adicione as informações em características'): o Ajuste e o Grupo viram
     células em numerosDoItem; o alcance já estava lá. */
  void oracaoGrupo;
  if (false) {
    // A primeira oração abre a frase: maiúscula na primeira letra.
    const [primeira, ...resto] = oracoes.length ? oracoes : [oracaoGrupo];
    const cap = React.cloneElement(primeira, {}, ...React.Children.toArray(primeira.props.children).map((c, i) => (
      i === 0 && typeof c === 'string' ? c.charAt(0).toUpperCase() + c.slice(1) : c)));
    /* Com o grupo, ele fecha com ", e" e as outras se separam por vírgula:
       "…agilidade, seu alcance é de 5 metros, e seu grupo é o de…". */
    const corpo = oracoes.length && oracaoGrupo
      ? <>{[cap, ...resto].flatMap((o, i) => (i === 0 ? [o] : [', ', o]))}{en ? ', and ' : ', e '}{oracaoGrupo}</>
      : juntar([cap, ...resto]);
    frases.push(<React.Fragment key="arma">{corpo}.</React.Fragment>);
  }
  if (it.categoria_equip === 'escudo') {
    const maos = (n) => (en ? `${n} ${n === 1 ? 'hand' : 'hands'}` : `${n} ${n === 1 ? 'mão' : 'mãos'}`);
    // [coluna, "para quem", "por quem"] — "pelas demais raças", não "por as".
    const racas = [
      ['maos_pequenino', en ? 'halflings' : 'pequeninos', en ? 'halflings' : 'por pequeninos'],
      ['maos_anao', en ? 'dwarves' : 'anões', en ? 'dwarves' : 'por anões'],
      ['maos_outras', en ? 'the other races' : 'as demais raças', en ? 'the other races' : 'pelas demais raças'],
    ];
    const usam = racas.filter(([k]) => it[k] != null).map(([k, raca]) => (
      <React.Fragment key={k}><StatusNoTexto>{maos(Number(it[k]))}</StatusNoTexto>{en ? ` for ${raca}` : ` para ${raca}`}</React.Fragment>));
    const naoUsam = racas.filter(([k]) => it[k] == null).map(([, , porQuem]) => porQuem);
    const e_ = en ? ' and ' : ' e ';
    const juntar = (partes) => partes.flatMap((p, i) => (i === 0 ? [p] : [i === partes.length - 1 ? e_ : ', ', p]));
    if (usam.length) frases.push(<React.Fragment key="maos">{en ? 'It takes ' : 'Ocupa '}{juntar(usam)}.</React.Fragment>);
    if (naoUsam.length) {
      const quem = juntar(naoUsam).join('');
      frases.push(<React.Fragment key="maos-nao">{en ? `It cannot be used by ${quem}.` : `Não pode ser usado ${quem}.`}</React.Fragment>);
    }
  }
  if (it.criatura_id != null && criaturasPorId) {
    const c = criaturasPorId[it.criatura_id];
    if (c) {
      frases.push(<React.Fragment key="criatura">{en ? 'It is the creature ' : 'Corresponde à criatura '}<StatusNoTexto>{c.nome}</StatusNoTexto>
        {c.montaria === true ? (en ? ', which can be ridden.' : ', que pode ser montada.') : '.'}</React.Fragment>);
    }
  }
  /* SEM A FRASE DOS EFEITOS (03/12/2026, usuário: 'Remova o texto "Este item
     reduz 20 de fome, mas causa 5 de doença." e mostre isso em
     características'): cada efeito e cada proteção é uma linha em
     numerosDoItem (efeitosEmCelulas). fraseDosEfeitos fica para quem a chama. */
  if (!frases.length) return null;
  return <p className="best-frase-item">{frases.flatMap((f, i) => (i === 0 ? [f] : [' ', f]))}</p>;
}

/* EFEITOS E PROTEÇÕES NA FRASE (30/10/2026, usuário: "Este item protege 30
   de frio, mas causa 1 de má fama."). Substituem as linhas "Efeitos" e
   "Protege". O que AJUDA vem primeiro e o que ATRAPALHA depois do "mas":

     ajuda      protege N de X      (teto da condição enquanto vestido)
                aumenta N de X      (energia, velocidade, absorção que sobe)
                reduz N de X        (condição que desce: comida reduz fome)
     atrapalha  causa N de X        (condição que sobe)
                reduz N de X        (energia, velocidade, absorção que desce)

   Condição é o que o usuário pôs no roxo, mais Temperatura (o tronco legado
   de Frio/Calor). "Desonra" é a Má Fama com o nome antigo: a frase diz o
   nome de hoje. Sem os helpers carregados (teste que monta só o bestiário),
   não há frase — e as linhas antigas voltam (ver BestItemFicha). */
/* OS NÚMEROS DO ITEM (07/11/2026, usuário: "ao invés de mostrar esse texto
   'Para carregar este item é necessário 1,5 carga livre por unidade. Possui 1
   defesa, 2 absorção e 2 resistência. Para equipá-lo, é necessário -1 força.
   Seu preço original de comércio é 5 moedas de prata.', vamos mostrar os
   números do item selecionado"). Cada dado é uma célula — rótulo pequeno
   sobre o número, na cor do status (a mesma de StatusNoTexto). O que o passe
   do topo já mostra (`fora`) não se repete. */
const NUMEROS_DO_ITEM = ['ocupa', 'armazena', 'defesa', 'absorcao', 'resistencia', 'forca', 'karma', 'valor', 'dano', 'eficacia', 'alcance'];
/* "+2 Absorção, +2 Defesa, +10 Energia Heroica": o que o conjunto inteiro dá.
   As tabelas são as de 01-core (BONUS_CONJUNTO, pocosDoConjunto). */
const POCO_DO_CONJUNTO = { ka: ['Karma', 'Karma'], eh: ['Energia Heroica', 'Heroic Energy'], ef: ['Energia Física', 'Physical Energy'], vb: ['Velocidade', 'Speed'] };
function bonusDoConjuntoPorExtenso(it, en) {
  const w = typeof window !== 'undefined' ? window : {};
  const classe = (w.BONUS_CONJUNTO || {})[it.tipo_armadura];
  if (!classe) return null;
  const pocos = (w.pocosDoConjunto && w.pocosDoConjunto(it.conjunto)) || {};
  const partes = [];
  if (classe.abs) partes.push('+' + classe.abs + ' ' + (en ? 'Absorption' : 'Absorção'));
  if (classe.def) partes.push('+' + classe.def + ' ' + (en ? 'Defense' : 'Defesa'));
  Object.keys(POCO_DO_CONJUNTO).forEach((k) => { if (pocos[k]) partes.push('+' + pocos[k] + ' ' + POCO_DO_CONJUNTO[k][en ? 1 : 0]); });
  return partes.join(', ');
}

function numerosDoItem(it, lang, { fora, resistenciaTexto } = {}) {
  if (!it) return [];
  const en = lang === 'en';
  const sai = (k) => fora && fora.has(k);
  const num = (v) => (en ? String(Number(v)) : String(Number(v)).replace('.', ','));
  const tem = (v) => v != null && v !== '' && Number(v) !== 0 && Number.isFinite(Number(v));
  const sinal = (v) => (Number(v) > 0 ? '+' + num(v) : num(v));
  const c = [];
  /* Com o + (30/12/2026, usuário: 'o "Bracelete de Ouro" dá +2 de Honra, +3 de Karma e +0,5 de Peso'). */
  if (!sai('ocupa') && tem(it.ocupa)) c.push({ chave: 'ocupa', rotulo: en ? 'Weight' : 'Peso', valor: sinal(it.ocupa), tom: 'forte' });
  if (!sai('armazena') && Number(it.armazena) > 0) c.push({ chave: 'armazena', rotulo: en ? 'Stores' : 'Armazena', valor: num(it.armazena), tom: 'forte' });
  if (!sai('defesa') && tem(it.defesa)) c.push({ chave: 'defesa', rotulo: en ? 'Defense' : 'Defesa', valor: num(it.defesa), tom: 'ciano' });
  if (!sai('absorcao') && tem(it.absorcao)) c.push({ chave: 'absorcao', rotulo: en ? 'Absorption' : 'Absorção', valor: num(it.absorcao), tom: 'ciano' });
  if (!sai('resistencia') && tem(it.resistencia)) {
    const [agora, max] = String(resistenciaTexto != null ? resistenciaTexto : it.resistencia).split('/');
    const gasta = max != null && Number(agora) < Number(max);
    c.push({ chave: 'resistencia', rotulo: en ? 'Durability' : 'Resistência', tom: 'ciano',
      valor: gasta ? <>{num(agora)}<small>/{num(max)}</small></> : num(agora) });
  }
  if (!sai('forca') && tem(it.forca_req)) c.push({ chave: 'forca', rotulo: en ? 'Strength' : 'Força', valor: num(it.forca_req) });
  /* A RESTRIÇÃO DE KARMA (11/11/2026, usuário: "Ao clicar em um item, mostrar
     nas características as restrições de mana que a armadura tem"): o
     mod_kar do catálogo, com sinal, no azul do karma. A joia que abre karma
     aparece do mesmo jeito, positiva. O Sacerdote não sofre a
     restrição (SEM_RESTRICAO_KARMA, 01-core) — a peça é a mesma para todos,
     então o número fica o do catálogo. */
  if (!sai('karma') && tem(it.mod_kar)) c.push({ chave: 'karma', rotulo: 'Karma', valor: sinal(it.mod_kar), tom: 'azul' });
  if (!sai('dano') && it.dano != null && it.dano !== '') c.push({ chave: 'dano', rotulo: en ? 'Damage' : 'Dano', valor: num(it.dano) });
  /* DESTREZA (07/11/2026, usuário: "Pesadas, Médias, Leves vira 'Destreza' e
     o valor aparece 7/4/6"): a eficácia contra armadura pesada, média e leve
     numa linha só, nessa ordem, sem sinal. */
  if (!sai('eficacia') && it.dano != null && it.dano !== '') {
    const ef = ['dano_p', 'dano_m', 'dano_l'].map((k) => (it[k] != null && it[k] !== '' && Number.isFinite(Number(it[k])) ? num(it[k]) : null));
    if (ef.some((v) => v != null)) {
      c.push({ chave: 'eficacia', rotulo: en ? 'Dexterity' : 'Destreza', valor: ef.map((v) => (v == null ? '—' : v)).join('/') });
    }
  }
  const metros = Number(it.alcance);
  if (!sai('alcance') && Number.isFinite(metros) && metros > 0) {
    c.push({ chave: 'alcance', rotulo: en ? 'Range' : 'Alcance', valor: <>{num(metros)}<small> m</small></> });
  }
  /* OS EFEITOS E AS PROTEÇÕES (03/12/2026, usuário): eram a frase "Este item
     reduz 20 de fome, mas causa 5 de doença.". Um por linha, com o sinal. */
  if (!sai('efeitos')) c.push(...efeitosEmCelulas(it, en, num));
  /* O AJUSTE E O GRUPO DA ARMA (03/12/2026, usuário): eram a frase "Seu ataque
     é ajustado pelo atributo… e seu grupo é o de…". */
  const _atr = atributoPorExtenso(it.ajuste_atributo, en);
  if (!sai('ajuste') && _atr) c.push({ chave: 'ajuste', rotulo: en ? 'Adjustment' : 'Ajuste', valor: _atr });
  const _grp = ehArma(it) && !sai('grupo') ? gruposDeArmaPorExtenso(it.grupo_armas, en) : null;
  if (_grp) c.push({ chave: 'grupo', rotulo: en ? 'Group' : 'Grupo', valor: _grp });
  /* CONTRA QUEM (30/12/2026): a flecha de pena e a classe de criatura dela. */
  if (!sai('contra') && it.contra_tipo && window.nomeContraTipo) {
    /* A arma e a flecha batem mais; a peça de defesa apara; o resto (o couro
       na mochila, a bolsa) só carrega a marca do material. */
    const quem = window.nomeContraTipo(it.contra_tipo, en);
    const pct = (window.BONUS_CONTRA_TIPO_PCT || 10) + '%';
    const papel = (window.papelDaMarca || (() => null))(it);
    const marca = papel === 'protege' && window.protecaoDaMarca ? window.protecaoDaMarca(it.contra_tipo) : null;
    c.push(papel === 'bate' ? { chave: 'contra', rotulo: en ? 'Against' : 'Contra', valor: quem + ' +' + pct }
      : papel === 'apara' ? { chave: 'contra', rotulo: en ? 'Guards from' : 'Protege de', valor: quem + ' −' + pct }
        /* A roupa, a joia: a barra de condição que a peça protege. */
        : marca ? { chave: 'contra', rotulo: en ? 'Protects' : 'Protege', valor: (window.PROTECAO_DA_MARCA_VALOR || 10) + (en ? ' of ' + marca.en : ' de ' + marca.pt) }
          : { chave: 'contra', rotulo: 'Material', valor: (en ? 'against ' : 'contra ') + quem });
  }
  /* O BÔNUS DO CONJUNTO COMPLETO (31/12/2026, usuário: "O bônus deve ser
     mostrado em 'Características', não na descrição."). No kit e em cada peça
     dele: o da classe (absorção e defesa) e o do poço daquela armadura. */
  const _conj = !sai('conjunto') && it.conjunto && it.grupo === 'Armaduras' ? bonusDoConjuntoPorExtenso(it, en) : null;
  if (_conj) c.push({ chave: 'conjunto', rotulo: en ? 'Full set' : 'Conjunto completo', valor: _conj });
  /* O NÍVEL NA CADEIA DE FABRICAÇÃO (30/12/2026): Primário, Secundário… Só
     no item que tem receita ou serve de material. */
  const _nv = !sai('cadeia') && window.nivelGuardado ? window.nivelGuardado(it.slug) : null;
  if (_nv) c.push({ chave: 'cadeia', rotulo: en ? 'Crafting tier' : 'Fabricação', valor: (window.nomeDoNivel || String)(_nv) });
  /* Sem o preço na visualização (07/11/2026, usuário: "Ainda na visualização
     do item, remova o preço"). */
  return c;
}
/* EM LISTA (07/11/2026, usuário: "As características do item na visualização
   não fica melhor como lista?"): rótulo à esquerda, número à direita, uma
   régua entre as linhas — o mesmo quadro de Alcance e Duração no painel da
   magia (.mn-janela-quadro). */
/* `aoTocar` (06/12/2026, usuário: 'Nos itens que precisam do botão "bônus" e
   "resistência", o leque vai abrir no texto que estará em "características"'):
   o valor vira um botão de texto que abre o leque do Mestre junto dele. */
function ItemNumeros({ celulas }) {
  if (!celulas || !celulas.length) return null;
  return (
    <dl className="mn-janela-quadro item-numeros">
      {celulas.map((c) => (
        <div key={c.chave} className="mn-janela-linha item-numero" data-numero={c.chave}>
          <dt>{c.rotulo}</dt>
          <dd className={'item-numero-valor' + (c.tom ? ' st-tom st-tom--' + c.tom : '')}>
            {c.aoTocar
              ? <button type="button" className="item-numero-botao" data-acao={c.chave} aria-haspopup="menu"
                  aria-label={c.rotulo + ' ' + (typeof c.valor === 'string' ? c.valor : '')} onClick={c.aoTocar}>{c.valor}</button>
              : c.valor}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/* Os efeitos do item em células (03/12/2026): "Fome −20", "Doença +5",
   "Frio · 30" na proteção. O sinal é o do número na barra — a condição que sobe
   (+) atrapalha, a energia que sobe ajuda —, na cor do status. */
function efeitosEmCelulas(it, en, num) {
  const emNumeros = typeof window !== 'undefined' ? window.efeitosEmNumeros : null;
  const emTetos = typeof window !== 'undefined' ? window.protecoesEmNumeros : null;
  if (!emNumeros) return [];
  const nome = (rot) => (stSemAcento(rot) === 'desonra' ? (en ? 'Ill repute' : 'Má fama') : String(rot));
  const out = [];
  Object.entries(emNumeros(it) || {}).forEach(([rot, n]) => {
    const v = Number(n);
    if (!v) return;
    // A condição que desce tem o nome do lado bom (09/12/2026): "Saciedade +20".
    const m = window.efeitoParaMostrar ? window.efeitoParaMostrar(rot, v, en) : { nome: rot, valor: v, bom: false };
    out.push({ chave: 'efeito-' + stSemAcento(rot), rotulo: m.bom || m.mau ? m.nome : nome(rot), valor: (m.valor > 0 ? '+' : '−') + num(Math.abs(m.valor)), tom: tomDoStatus(rot) || 'forte' });
  });
  Object.entries((emTetos && emTetos(it)) || {}).forEach(([rot, n]) => {
    if (!(Number(n) > 0)) return;
    /* Só o nome da barra (09/12/2026, usuário: "A característica 'Protege frio' é
       só 'Frio', mesma coisa para calor, etc."). */
    /* A PROTEÇÃO PELO NOME DO LADO BOM, COM + (30/12/2026, usuário: 'a "Blusa de
       Algodão" dá +1 de Peso, +1 de Descrédito e +30 de Aquecimento'): quem
       protege do Frio aquece, quem protege do Malfalado dá Prestígio. */
    const bom = window.NOME_DO_LADO_BOM && window.NOME_DO_LADO_BOM[rot];
    out.push({ chave: 'protege-' + stSemAcento(rot), rotulo: bom ? bom[en ? 1 : 0] : nome(rot), valor: '+' + num(n), tom: tomDoStatus(rot) || 'forte' });
  });
  return out;
}

function fraseDosEfeitos(it, en, num) {
  const emNumeros = window.efeitosEmNumeros;
  if (!emNumeros) return null;
  const emTetos = window.protecoesEmNumeros;
  const ehCondicao = (rot) => tomDoStatus(rot) === 'roxo' || stSemAcento(rot) === 'temperatura';
  const nome = (rot) => (stSemAcento(rot) === 'desonra' ? (en ? 'ill repute' : 'má fama')
    : String(rot).toLocaleLowerCase(en ? 'en-US' : 'pt-BR'));
  const quanto = (rot, n, nomeBom = null) => {
    const t = nomeBom ? nomeBom.toLocaleLowerCase(en ? 'en-US' : 'pt-BR') : nome(rot);
    return <StatusNoTexto key={rot} status={rot}>{en ? `${num(n)} ${t}` : `${num(n)} de ${t}`}</StatusNoTexto>;
  };
  const e_ = en ? ' and ' : ' e ';
  const juntar = (partes) => partes.flatMap((p, i) => (i === 0 ? [p] : [i === partes.length - 1 ? e_ : ', ', p]));

  const verbos = { protege: [], aumenta: [], reduzBom: [], causa: [], reduzMau: [] };
  Object.entries((emTetos && emTetos(it)) || {}).forEach(([rot, n]) => {
    // A proteção entra como o bem que faz (30/12/2026): "aumenta 30 de aquecimento".
    const bom = window.NOME_DO_LADO_BOM && window.NOME_DO_LADO_BOM[rot];
    if (Number(n) > 0) (bom ? verbos.aumenta : verbos.protege).push(quanto(rot, n, bom ? bom[en ? 1 : 0] : null));
  });
  Object.entries(emNumeros(it) || {}).forEach(([rot, n]) => {
    const v = Number(n);
    if (!v) return;
    const cond = ehCondicao(rot);
    // A condição que sobe leva o nome do lado mau, quando há um (30/12/2026): "causa 5 de esfriamento".
    const mau = v > 0 && cond && window.efeitoParaMostrar ? window.efeitoParaMostrar(rot, v, en) : null;
    if (v > 0) (cond ? verbos.causa : verbos.aumenta).push(quanto(rot, v, mau && mau.mau ? mau.nome : null));
    else {
      // A condição que desce: "aumenta 20 de saciedade" (nome do lado bom, 09/12/2026).
      const m = cond && window.efeitoParaMostrar ? window.efeitoParaMostrar(rot, v, en) : null;
      if (m && m.bom) verbos.aumenta.push(quanto(rot, m.valor, m.nome));
      else (cond ? verbos.reduzBom : verbos.reduzMau).push(quanto(rot, -v));
    }
  });
  const V = en
    ? { protege: 'protects', aumenta: 'increases', reduzBom: 'reduces', causa: 'causes', reduzMau: 'reduces' }
    : { protege: 'protege', aumenta: 'aumenta', reduzBom: 'reduz', causa: 'causa', reduzMau: 'reduz' };
  const grupo = (chaves) => chaves.filter((k) => verbos[k].length)
    .map((k) => <React.Fragment key={k}>{V[k]} {juntar(verbos[k])}</React.Fragment>);
  const ajuda = grupo(['protege', 'aumenta', 'reduzBom']);
  const atrapalha = grupo(['causa', 'reduzMau']);
  if (!ajuda.length && !atrapalha.length) return null;
  const inicio = en ? 'This item ' : 'Este item ';
  if (!ajuda.length) return <>{inicio}{juntar(atrapalha)}.</>;
  return <>{inicio}{juntar(ajuda)}{atrapalha.length ? <>{en ? ', but ' : ', mas '}{juntar(atrapalha)}</> : null}.</>;
}

/* `emLinhas` (15/11/2026, usuário, sobre a janela do Compêndio: "os itens de
   'Características' vão dividir o modal em duas colunas. Como é feito com
   'criaturas', etc."): os números viram linhas da lista de duas colunas —
   cada um um .best-stat--linha, como Alcance e Duração na janela da magia —
   em vez do quadro de largura inteira (ItemNumeros), que segue no inventário. */
function BestItemFicha({ it, lang, magias, criaturasPorId, linhasDaInstancia, resistenciaTexto, depois, omitir, emLinhas = false, numerosExtras = null, numerosAntes = null, aoTocarNumero = null }) {
  const fora = new Set(omitir || []);
  const se = (chave, linha) => (fora.has(chave) ? null : linha);
  // A cadeia de fabricação, para a janela aberta fora da ficha (30/12/2026).
  const [, _cadeiaChegou] = React.useState(0);
  React.useEffect(() => {
    let vivo = true;
    if (window.carregarCadeia && !(window.nivelGuardado && window.nivelGuardado('lenha'))) {
      window.carregarCadeia().then((ok) => { if (ok && vivo) _cadeiaChegou((n) => n + 1); });
    }
    return () => { vivo = false; };
  }, []);
  // O que a frase das Características diz sai das linhas (30/10/2026).
  const frase = fraseDoItem(it, lang, { fora, resistenciaTexto, criaturasPorId, semNumeros: true });
  // Células a mais (o Bônus do Mestre) e valores que abrem um leque (06/12/2026).
  /* `numerosAntes` (09/12/2026, padrão de janelas): o valor de contexto — a
     Quantidade na janela de uso da ficha — é a primeira linha. */
  const numeros = [...(numerosAntes || []), ...numerosDoItem(it, lang, { fora, resistenciaTexto }), ...(numerosExtras || [])]
    .map((c) => (aoTocarNumero && aoTocarNumero[c.chave] ? { ...c, aoTocar: aoTocarNumero[c.chave] } : c));
  return (
    <>
      <BestDescricao texto={it.descricao} lang={lang} />
      {/* EFEITOS (26/09/2026). A janela nunca os mostrava — e três das
          cinco diárias de Serviços não têm descrição: o texto delas
          ("Aumenta 1 de Energia Física…") mora no efeito positivo. */}
      {/* ── UMA LINHA DE EFEITOS, NÃO DUAS DE PROSA (28/10/2026) ──────────
          "Eu quero que o sistema de efeitos dos itens (positivo, negativo)
          virem apenas efeitos [...] Na descrição do item, ao invés de mostrar
          o texto 'Protege 2 de Desonra, 5 de Frio e 5 de Calor' mostrar
          'Desonra 2, Frio 5, Calor 5'." (usuário)

          Eram duas linhas de prosa do banco — "Efeito positivo: Aumenta 10 de
          Energia Física." e "Efeito negativo: Reduz 5 de Sono." —, com o
          verbo repetido em cada uma e a divisão positivo/negativo aparecendo
          na tela, que é justamente o que ele quis apagar.

          Agora é RÓTULO e NÚMERO COM SINAL, que diz a mesma coisa em menos:
          o sinal substitui o verbo e a separação dos dois campos. E PROTEÇÃO
          sai numa linha própria — ela não mexe na barra, limita o teto
          enquanto a peça está vestida, e misturá-la com os deltas faria
          "Frio 15" (teto) parecer "Frio 15" (bônus). */}
      {/* Lista por extenso (26/09/2026) — eram mini-cards. Ocupa/Armazena
          e Criatura/Montaria vêm dos mesmos componentes, agora em linhas. */}
      <BestFichaLista titulo={lang === 'en' ? 'Traits' : 'Características'} colunas={2}>
        {/* A frase vem primeiro, na largura inteira; "Onde está" e o resto
            seguem como linhas, embaixo dela (30/10/2026). */}
        {emLinhas
          ? numeros.map((c) => (
            <li key={c.chave} className="best-stat best-stat--linha item-numero" data-numero={c.chave}>
              <span className="best-stat-lbl">{c.rotulo}</span>
              <span className={'best-stat-val item-numero-valor' + (c.tom ? ' st-tom st-tom--' + c.tom : '')}>{c.valor}</span>
            </li>
          ))
          : numeros.length > 0 && <li className="best-frase best-numeros"><ItemNumeros celulas={numeros} /></li>}
        {frase && <li className="best-frase">{frase}</li>}
        {/* Linhas da INSTÂNCIA (inventário): quantidade, onde está, bônus. */}
        {linhasDaInstancia}
        {(() => {
          const emNumeros = (typeof window !== 'undefined' && window.efeitosEmNumeros) || null;
          const emTetos = (typeof window !== 'undefined' && window.protecoesEmNumeros) || null;
          /* Sem os helpers carregados (um teste que monta só o bestiário), a
             prosa do banco continua sendo mostrada: é melhor o texto antigo
             do que linha nenhuma. */
          if (!emNumeros) {
            return (
              <>
                <BestLinha rotulo={lang === 'en' ? 'Positive effect' : 'Efeito positivo'} valor={it.efeito_positivo} largo />
                <BestLinha rotulo={lang === 'en' ? 'Negative effect' : 'Efeito negativo'} valor={it.efeito_negativo} largo />
              </>
            );
          }
          /* Com os helpers, Efeitos e Protege são ditos na frase (30/10/2026,
             "Este item protege 30 de frio, mas causa 1 de má fama.") — ver
             fraseDosEfeitos. As linhas "Desonra 1, Frio 5" de 28/10 saíram. */
          void emTetos;
          return null;
        })()}
        {/* Sem "Grupo" (26/09/2026, "não precisa mostrar o grupo"). */}
        {/* O valor nas moedas maiores (23/10/2026): 12000 → "12 moedas de ouro".
            Some quando o passe já traz o Preço (27/10/2026) — ver passeDoItem. */}
        {/* Valor, Ocupa, Defesa, Absorção, Resistência e Força mínima viraram
            a frase do topo da lista (30/10/2026) — ver fraseDoItem. */}
        {/* Armazena, Dano e a eficácia contra cada armadura também foram para
            a frase (30/10/2026: "Pode armazenar até 3 de carga. [...] O dano
            máximo base é 20, possui +2 contra armaduras pesadas..."). */}
        {/* E o resto também (30/10/2026, "Em relação ao que ficou faltando como
            linha, faça a mudança"): Criatura, Alcance, Atributo, Grupo e as
            Mãos do escudo são ditos na frase. Na lista ficam só as linhas da
            peça — Onde está, Quantidade, Elo, Bônus. */}
        {/* As condições do item (01/12/2026): os ícones, verde ou roxo, com as rodadas. */}
        <BestLinha rotulo={lang === 'en' ? 'Conditions' : 'Condições'} largo
          valor={window.temCondicoes && window.temCondicoes(it) && window.CondicoesLista ? <window.CondicoesLista lista={it.condicoes} lang={lang} /> : null} />
      </BestFichaLista>
      <BestItemMagia item={it} magias={magias} lang={lang} semCabeca={fora.has('magia')} />
      {depois}
    </>
  );
}

function BestItemCriatura({ item, criaturasPorId, lang }) {
  if (!item || item.criatura_id == null) return null;
  const c = (criaturasPorId || {})[item.criatura_id];
  if (!c) return null;
  const en = lang === 'en';
  return (
    <>
      <BestLinha rotulo={en ? 'Creature' : 'Criatura'} valor={c.nome} />
      {c.montaria === true && <BestLinha rotulo={en ? 'Mount' : 'Montaria'} valor={en ? 'Yes' : 'Sim'} />}
    </>
  );
}

/* Catálogo de magias, carregado uma vez por tela de itens. */
function useMagiasParaItens() {
  const [magias, setMagias] = useState([]);
  useEffect(() => {
    let cancelado = false;
    supabaseClient.from('magias').select('key, nome, descricao, nivel_1, nivel_3, nivel_5, nivel_7, nivel_9')
      .then(({ data }) => { if (!cancelado) setMagias(data || []); });
    return () => { cancelado = true; };
  }, []);
  return magias;
}

function BestItemMagia({ item, magias, lang, semCabeca }) {
  if (!item || !item.magia) return null;
  const en = lang === 'en';
  const _magiaDoItem = window.magiaDoItem;
  const magia = _magiaDoItem ? _magiaDoItem(item, magias) : null;
  const nivel = item.nivel_magia != null && item.nivel_magia !== '' ? Number(item.nivel_magia) : null;
  const textoNivel = magia && nivel != null ? magia['nivel_' + nivel] : null;
  return (
    /* Aba própria (26/09/2026): com as abas do modal, a magia do item ficava
       grudada em Características. */
    <div className="best-magia" data-aba={en ? 'Spell' : 'Magia'}>
      {/* Página única (22/10/2026): a seção tem título como as outras; o nome
          e o nível já estão no passe do topo, então não se repetem aqui. */}
      {semCabeca && <h4 className="best-secao-titulo">{en ? 'Spell' : 'Magia'}</h4>}
      {/* O NOME DA MAGIA É O TÍTULO DO BLOCO (27/12/2026, usuário: "o nome da
          magia vire o título, de amarelo igual escrito 'Características'"). */}
      {!semCabeca && (
        <h4 className="best-secao-titulo best-magia-titulo">
          {magia ? magia.nome : item.magia}
          {nivel != null && ` · ${en ? 'Level' : 'Nível'} ${nivel}`}
        </h4>
      )}
      {magia && magia.descricao && <TextoDoBanco texto={magia.descricao} className="best-desc" />}
      {/* OS ITENS DO RITUAL SAÍRAM DAQUI (27/12/2026, usuário: "Não precisa
          informar os itens necessários no pergaminho"). Seguem na ficha da
          magia, no Compêndio e na janela de evocar. */}
      {textoNivel && <p className="best-efeito">{textoNivel}</p>}
    </div>
  );
}

/* ============================== [21] ItensList — Mestre vê todos os itens; jogador só os que possui ============================== */
function ItensList({ ac, lang, modoJogador, filtro, titulo, pedido = null, trilho = null }) {
  const { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, Badge } = (typeof UI !== 'undefined' ? UI : {});
  const [itens, setItens] = useState(null);
  const { sorted: itensSorted, sortKey, sortDir, toggleSort } = useSort(itens);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [expandida, setExpandida] = useState(null);
  const [page, setPage] = useState(1);
  const wrapRef = React.useRef(null);
  const PAGE_SIZE = useFitPageSize(wrapRef, { fallback: LIVRO_POR_PAGINA });
  const ehAdmin = useEhAdmin();
  const [editando, setEditando] = useState(undefined); // undefined=fechado, null=criando, objeto=editando
  const { carregando: carregandoConhecido, conhecido } = useConhecidoDoJogador(modoJogador);
  // Livro aberto na janela de leitura (itens.doc_url), 13/09/2026: guarda o slug.
  const [lendoDoc, setLendoDoc] = useState(null);

  // Extraído SEM mudar comportamento (ver comentário equivalente em CriaturasList).
  const carregarItens = async (cancelRef) => {
    // Paginado: `itens` passa de 1000 linhas e o PostgREST corta em silêncio.
    const { data, error } = await fetchTabelaPaginada('itens', { ordem: ['nome'] });
    if (cancelRef && cancelRef.atual) return;
    if (error) { setError(error.message); setItens([]); } else { setItens(data || []); }
  };

  useEffect(() => {
    const cancelRef = { atual: false };
    carregarItens(cancelRef);
    return () => { cancelRef.atual = true; };
  }, []);
  // Magias do catálogo, para o item mágico dizer QUAL magia carrega (14/09/2026).
  const magias = useMagiasParaItens();
  // Criatura vinculada aos animais — de onde vem a característica Montaria.
  const criaturasPorId = useCriaturasPorId();
  useEffect(() => { setPage(1); setExpandida(null); }, [query, filtro]);
  useAbrirDoLivro(pedido, query, setQuery, setExpandida, () => setEditando(null));
  // O "Novo compêndio" do menu (02/12/2026): abre o editor vazio; o + da busca saiu.
  (window.useNovoPedido || (() => {}))('itens', () => setEditando(null), !!ehAdmin);

  if (!Table) return <BestNoKit />;
  if (itens === null) return <BestLoading lang={lang} />;
  if (error) return <BestErrorBox error={error} hint={lang === 'en' ? "Make sure the 'itens' table exists in Supabase." : "Confira se a tabela 'itens' existe no Supabase."} />;
  if (modoJogador && carregandoConhecido) return <BestLoading lang={lang} />;

  // Nome E descrição (24/09/2026) — ver itemCasaBusca (01-core/inventario-helpers.jsx).
  const grupoDoItem = (it) => it.grupo;
  const buscaI = buscaDoLivro(query, itensSorted, grupoDoItem);
  let filtered = soDoGrupo(itensSorted, grupoDoItem, buscaI.grupo).filter((it) => {
    if (!itemCasaBusca(it, buscaI.resto)) return false;
    return true;
  });
  if (modoJogador) filtered = filtered.filter((it) => conhecido.itens.has(it.slug));
  // Submenu de Comércio (26/09/2026): o grupo do item.
  if (filtro) filtered = filtered.filter((it) => it.grupo === filtro);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  /* Uma coluna por grupo (03/12/2026): itens por grupo; a folha fatia a lista já
     na ordem dos grupos (ordenarPorGrupo, 01-core/quadro-linhas.jsx). */
  const _ordenarG = (typeof ordenarPorGrupo === 'function' ? ordenarPorGrupo : window.ordenarPorGrupo);
  const pageSlice = _ordenarG(filtered, (it) => it.grupo, null); // em ordem de grupo; quem pagina é a tabela

  return (
    <div className="pjs diario-pagina livro-pagina">
      <BestPageHeader eyebrow={lang === 'en' ? 'TRADE' : 'COMÉRCIO'} title={titulo || (lang === 'en' ? 'Items' : 'Itens')} trilho={trilho}
        right={<BestBuscaENovo ac={ac} query={query} setQuery={setQuery}
          placeholder={lang === 'en' ? 'Search' : 'Buscar'}
          podeCriar={false} onNovo={() => setEditando(null)}
          dicaNovo={lang === 'en' ? 'New item' : 'Novo item'}
          /* As Sugestões saíram em 15/11/2026 (usuário: "Remova ... 'sugestões' em itens"). */ />} />

      {filtered.length === 0 ? (
        <div className="best-empty diario-empty-lg">{textoListaVazia({ query, modoJogador: modoJogador, lang, oQue: 'itens', oQueEn: 'item' })}</div>
      ) : (
        <>
          {/* A tabela do Compêndio (05/12/2026): os 13 grupos nos filtros, cada
              um com as suas colunas. O Mestre abre em Armas; depois, no último
              grupo que viu. */}
          <LivroTabela lista="itens" linhas={filtered} chaveDe={(it) => it.slug} onAbrir={setExpandida} sel={expandida} lang={lang}
            grupo={buscaI.grupo} versao={lang + ':' + Object.keys(criaturasPorId || {}).length}
            grupoDe={grupoDoItem}
            colunasDe={colunasSoNomeEGrupo} />
                {pageSlice.map((it) => {
                  const isOpen = expandida === it.slug;
                  if (!isOpen) return null;
                  return (
                    <React.Fragment key={it.id || it.slug}>
                      {isOpen && (
                        <BestDetalheModal title={it.nome} lang={lang} onClose={() => setExpandida(null)} extraClass="modal-detalhes modal-item-padrao modal-compendio"
                          /* SEM A PINTURA (28/10/2026, usuário: "ao clicar em um
                             item pelo livro de regras, não mostrar a imagem do
                             item"). Ela entrou em 26/10 e empurrava a ficha do
                             item — que é para o que se vem ao Livro de Regras —
                             para baixo da dobra. A arte continua no inventário,
                             onde o item é um objeto que se tem, e não uma
                             entrada de catálogo que se consulta. */
                          /* Passe + página única (22/10/2026), como na janela do inventário. */
                          topo={passeDoItem(it, lang, { soMagia: true }).topo} semAbas
                          /* A PINTURA VOLTA (09/12/2026, usuário: "As imagens dos ícones, etc
                             não apareceu"): desfaz o "não mostrar a imagem do item" de 28/10 —
                             agora no alto do corpo, acima do texto, como a do reino. */
                          pintura={typeof window !== 'undefined' && window.arteDoItem ? window.arteDoItem(it) : null}
                          acoes={[ehAdmin && { icone: 'ti-pencil', rotulo: lang === 'en' ? 'Edit' : 'Editar',
                            onClick: () => { setExpandida(null); setEditando(it); } }]}>
                          <BestItemFicha it={it} lang={lang} magias={magias} criaturasPorId={criaturasPorId} omitir={passeDoItem(it, lang, { soMagia: true }).omitir} emLinhas />
                          {/* itens.doc_url guarda o link do CONTEÚDO do item — hoje só os
                              três livros da campanha o usam, apontando pro texto da obra.
                              Até 11/09/2026 o campo existia no editor e nenhuma tela o lia:
                              o Mestre digitava o link e ele não ia a lugar nenhum.
                              rel=noreferrer junto de target=_blank porque a aba aberta
                              ganha window.opener sem isso. */}
                          {/* Desde 13/09/2026 o conteúdo abre NUMA JANELA de leitura
                              (LeituraDocModal, 07-inventario), a mesma do botão "Ler"
                              do item — pedido do usuário. O link pra nova aba mora
                              dentro dela. Sem o componente carregado, cai no link. */}
                          {it.doc_url && (() => {
                            const LeituraDoc = (typeof window !== 'undefined' && window.LeituraDocModal) || null;
                            return (
                              <p className="best-efeito">
                                {LeituraDoc ? (
                                  <button type="button" className="btn-ghost btn-sm" onClick={() => setLendoDoc(it.slug)}>
                                    {lang === 'en' ? 'Read' : 'Ler'}
                                  </button>
                                ) : (
                                  <a href={it.doc_url} target="_blank" rel="noopener noreferrer">
                                    <i className="ti ti-external-link" aria-hidden="true" />
                                    {' '}{lang === 'en' ? 'Open content' : 'Abrir conteúdo'}
                                  </a>
                                )}
                                {LeituraDoc && lendoDoc === it.slug && (
                                  <LeituraDoc titulo={it.nome} docUrl={it.doc_url} lang={lang} onClose={() => setLendoDoc(null)} />
                                )}
                              </p>
                            );
                          })()}
                        </BestDetalheModal>
                      )}
                    </React.Fragment>
                  );
                })}
        </>
      )}
    {editando !== undefined && (
      <CatalogoEditor
        tabela="itens"
        linha={editando}
        topo={window.SeletorTipoNovo ? <window.SeletorTipoNovo secao="itens" lang={lang} onTrocar={() => setEditando(undefined)} /> : null}
        lang={lang}
        onSalvo={() => { setEditando(undefined); carregarItens(); }}
        /* Excluir item (26/09/2026): "igual em criaturas" — a lixeira ao lado do X
           do editor, dois cliques. Ver podeExcluir no CatalogoEditor. */
        onExcluido={() => { setEditando(undefined); setExpandida(null); carregarItens(); }}
        onCancel={() => setEditando(undefined)}
      />
    )}
    </div>
  );
}

/* ============================== BUSCA NO LIVRO DE REGRAS (22/10/2026) ==============================
   Ctrl+K (ou o campo "Buscar no livro" do menu) abre uma busca única pelas
   cinco listas do Livro de Regras: criaturas, itens, magias, técnicas e
   habilidades. Antes, achar "Bola de Fogo" pedia saber que é magia, abrir a
   lista certa e digitar lá. Escolher um resultado leva à lista dele e abre a
   janela daquela entrada — o mesmo lugar onde se chegaria à mão.

   O Jogador só vê o que conhece (useConhecidoDoJogador), a mesma regra das
   listas: a busca não pode ser um atalho para o que o Mestre não revelou.

   O índice (só chave e nome) carrega na primeira abertura e fica em memória
   enquanto a página estiver aberta. */
const LIVRO_TIPOS = [
  { secao: 'criaturas',   icone: 'ti-skull',    pt: 'Criatura',   en: 'Creature',  conhecido: 'criaturas',   ptP: 'Criaturas',   enP: 'Creatures',  todos: ['Ver todas as criaturas', 'See all creatures'] },
  { secao: 'itens',       icone: 'ti-backpack', pt: 'Item',       en: 'Item',      conhecido: 'itens',       ptP: 'Itens',       enP: 'Items',      todos: ['Ver todos os itens', 'See all items'] },
  { secao: 'magias',      icone: 'ti-sparkles', pt: 'Magia',      en: 'Spell',     conhecido: 'magias',      ptP: 'Magias',      enP: 'Spells',     todos: ['Ver todas as magias', 'See all spells'] },
  { secao: 'tecnicas',    icone: 'ti-sword',    pt: 'Técnica',    en: 'Technique', conhecido: 'tecnicas',    ptP: 'Técnicas',    enP: 'Techniques', todos: ['Ver todas as técnicas', 'See all techniques'] },
  { secao: 'habilidades', icone: 'ti-bolt',     pt: 'Habilidade', en: 'Skill',     conhecido: 'habilidades', ptP: 'Habilidades', enP: 'Skills',     todos: ['Ver todas as habilidades', 'See all skills'] },
];
/* O MUNDO NA BUSCA (23/12/2026, usuário: "Ambientação e Compêndio também vão
   para o control+k, assim como o botão de nova criatura, novo item, etc.").
   As linhas vêm de `abrirMundo` (mundoDaBusca, 13-diario/mundo-da-busca.jsx). */
const MUNDO_TIPOS = [
  { secao: 'lugares',   icone: 'ti-crown',    ptP: 'Reinos',    enP: 'Kingdoms' },
  { secao: 'cidades',   icone: 'ti-building', ptP: 'Cidades',   enP: 'Cities' },
  { secao: 'locais',    icone: 'ti-map-pin',  ptP: 'Locais',    enP: 'Places' },
  { secao: 'npcs',      icone: 'ti-user',     ptP: 'Pessoas',   enP: 'People' },
  { secao: 'memorias',  icone: 'ti-feather',  ptP: 'Memórias',  enP: 'Memories', soJogador: true },
  { secao: 'entidades', icone: 'ti-sun',      ptP: 'Entidades', enP: 'Entities' },
  { secao: 'grupos',    icone: 'ti-flag',     ptP: 'Grupos',    enP: 'Groups' },
];
const NOVO_NA_BUSCA = {
  criaturas: ['Nova criatura', 'New creature'], itens: ['Novo item', 'New item'], magias: ['Nova magia', 'New spell'],
  tecnicas: ['Nova técnica', 'New technique'], habilidades: ['Nova habilidade', 'New skill'],
  lugares: ['Novo reino', 'New kingdom'], cidades: ['Nova cidade', 'New city'], locais: ['Novo local', 'New place'],
  npcs: ['Nova pessoa', 'New person'], memorias: ['Nova memória', 'New memory'],
  entidades: ['Nova entidade', 'New entity'], grupos: ['Novo grupo', 'New group'],
};
let indiceDoLivro = null;   // Promise<Array<{ secao, chave, nome }>>
function carregarIndiceDoLivro() {
  if (indiceDoLivro) return indiceDoLivro;
  /* O detalhe ao lado do nome (23/10/2026): o grupo do item, o tipo da
     criatura, o tipo e a classe da magia, o grupo da habilidade. */
  const junta = (...xs) => xs.filter((x) => x != null && String(x).trim() !== '').join(' · ');
  /* OS GRUPOS DE CADA LINHA (28/12/2026, usuário: "Agrupe por grupos, por
     exemplo ao clicar em Criaturas, quero navegar nos grupos"): os mesmos das
     listas do Compêndio — criatura pelo tipo (pode ter mais de um), item e
     habilidade pelo grupo, magia e técnica pelo tipo (sem tipo, "Básica"). */
  const lista = (v) => String(v || '').split(',').map((p) => p.trim()).filter(Boolean);
  const GRUPOS_DE = {
    criaturas: (r) => lista(r.tipo), itens: (r) => [String(r.grupo || '').trim()].filter(Boolean), habilidades: (r) => [String(r.grupo || '').trim()].filter(Boolean),
    magias: (r) => [String(r.tipo || '').trim() || 'Básica'], tecnicas: (r) => [String(r.tipo || '').trim() || 'Básica'],
  };
  const linhas = (secao, campo, detalhe) => ({ data, error }) => {
    if (error) throw error;
    return (data || []).map((r) => ({ secao, chave: r[campo], nome: r.nome || '', detalhe: detalhe ? detalhe(r) : '', grupos: GRUPOS_DE[secao](r), linha: r }));
  };
  indiceDoLivro = Promise.all([
    supabaseClient.from('criaturas').select('id, nome, tipo, subtipo').then(linhas('criaturas', 'id', (r) => junta(r.tipo, r.subtipo))),
    fetchTabelaPaginada('itens', { colunas: 'slug, nome, grupo, tipo, magia, nivel_magia', ordem: ['nome'] }).then(linhas('itens', 'slug', (r) => junta(r.grupo))),
    supabaseClient.from('magias').select('key, nome, tipo, classe').then(linhas('magias', 'key', (r) => junta(r.classe, r.tipo))),
    supabaseClient.from('tecnicas').select('key, nome, tipo').then(linhas('tecnicas', 'key', (r) => junta(r.tipo))),
    supabaseClient.from('habilidades').select('key, nome, grupo').then(linhas('habilidades', 'key', (r) => junta(r.grupo))),
  ]).then((grupos) => grupos.flat()).catch((e) => { indiceDoLivro = null; throw e; });
  return indiceDoLivro;
}
const semAcento = (s) => String(s || '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/* Começo do nome vale mais que começo de palavra, que vale mais que meio. */
function buscarNoLivro(indice, termo, limite = 40) {
  const q = semAcento(termo).trim();
  if (!q) return [];
  const pontos = [];
  for (const r of indice) {
    const n = semAcento(r.nome);
    const i = n.indexOf(q);
    if (i < 0) continue;
    const peso = i === 0 ? 0 : (n[i - 1] === ' ' || n[i - 1] === '-' || n[i - 1] === '(') ? 1 : 2;
    pontos.push({ r, peso });
  }
  pontos.sort((a, b) => a.peso - b.peso || a.r.nome.length - b.r.nome.length || a.r.nome.localeCompare(b.r.nome));
  return pontos.slice(0, limite).map((p) => p.r);
}

/* O TIPO DENTRO DA PALETA (23/10/2026): "ao clicar [num tipo], não vai abrir
   uma tabela com os itens, vai mostrar como se eu tivesse pesquisando. Não tem
   mais página com tabela aqui." (usuário). Escolher Criaturas, Itens… lista
   ali mesmo todas as entradas do tipo, com a mesma linha dos resultados (e a
   mesma fonte — "deve ter as fontes iguais"); digitar filtra dentro do tipo.
   A seta do grupo, ou apagar com o campo vazio, volta aos cinco tipos.

   Antes: 23/10/2026, revisão do usuário — "remova o texto 'ver todos os
   itens', e mostre apenas o nome [...] Remova também, ao digitar, os
   filtros". Ficam os grupos por tipo, só com os nomes.

   A PALETA (redesenho de 23/10/2026, aprovado na prévia): os itens do Livro
   saíram do menu lateral e a busca virou o caminho único. Resultados
   agrupados por tipo (a ordem dos grupos segue o melhor resultado de cada
   um) e o trecho digitado em ouro. */
function DestaqueNoNome({ nome, termo }) {
  const q = semAcento(termo).trim();
  const i = q ? semAcento(nome).indexOf(q) : -1;
  if (i < 0) return nome;
  return <>{nome.slice(0, i)}<mark>{nome.slice(i, i + q.length)}</mark>{nome.slice(i + q.length)}</>;
}
/* `abrirMundo()` → { agora, chegada }; `criaveis` = as seções em que quem olha
   pode criar (o "Novo …" chama onEscolher com { secao, novo: true }). */
function BuscaLivro({ lang = 'pt', modoJogador = false, onClose, onEscolher, abrirMundo = null, criaveis = [] }) {
  const en = lang === 'en';
  const [indice, setIndice] = useState(null);
  const [erro, setErro] = useState(null);
  const [termo, setTermo] = useState('');
  // O tipo escolhido na paleta vazia (null = os cinco tipos / busca em tudo).
  const [tipo, setTipo] = useState(null);
  // O grupo aberto dentro do tipo (null = a lista dos grupos do tipo).
  const [grupo, setGrupo] = useState(null);
  const [ativoEscolhido, setAtivo] = useState(null);   // null = a linha padrão (`primeira`)
  const inputRef = useRef(null);
  const listaRef = useRef(null);
  const { carregando: carregandoConhecido, conhecido } = useConhecidoDoJogador(modoJogador);

  useEffect(() => {
    let vivo = true;
    carregarIndiceDoLivro().then((d) => { if (vivo) setIndice(d); })
      .catch((e) => { console.error('[busca no livro]', e); if (vivo) setErro(e.message || String(e)); });
    return () => { vivo = false; };
  }, []);
  const [mundo, setMundo] = useState(null);   // null = ainda não chegou
  const [mundoFalhou, setMundoFalhou] = useState(false);
  useEffect(() => {
    if (!abrirMundo) return undefined;
    let vivo = true;
    const { agora, chegada } = abrirMundo();
    if (agora) setMundo(agora);
    chegada.then(({ linhas, falhou }) => { if (vivo) { setMundo(linhas); setMundoFalhou(!!falhou); } })
      .catch((e) => { console.error('[busca no mundo]', e); if (vivo) { setMundo((m) => m || []); setMundoFalhou(true); } });
    return () => { vivo = false; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const secoes = useMemo(() => [
    { id: 'compendio', rotulo: en ? 'Compendium' : 'Compêndio', tipos: LIVRO_TIPOS },
    ...(abrirMundo ? [{ id: 'mundo', rotulo: modoJogador ? (en ? 'Journal' : 'Diário') : (en ? 'Setting' : 'Ambientação'),
      tipos: MUNDO_TIPOS.filter((t) => !t.soJogador || modoJogador) }] : []),
  ], [en, modoJogador, !!abrirMundo]);
  const tipos = secoes.flatMap((s) => s.tipos);
  const ehDoMundo = (secao) => MUNDO_TIPOS.some((t) => t.secao === secao);
  useEffect(() => { if (inputRef.current) inputRef.current.focus(); }, []);
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    document.addEventListener('keydown', esc, true);
    return () => document.removeEventListener('keydown', esc, true);
  }, [onClose]);

  const doLivro = useMemo(() => {
    if (!indice) return null;
    if (!modoJogador) return indice;
    if (carregandoConhecido || !conhecido) return null;
    /* O QUE O PERSONAGEM PODE USAR (23/12/2026, usuário: "mesmo as habilidades
       que o personagem não tenha comprado, mas ele pode usar, deve aparecer para
       ele usar"). Habilidades e Combate saíram do trilho do Jogador, então a
       busca acha o que elas mostravam: o catálogo inteiro de habilidades (a que
       exige compra abre com o porquê e o Evoluir, o único caminho para
       aprendê-la), a magia que um item em uso empresta e o conhecimento roubado. */
    const pjUso = conhecido.paraUsar || null;
    const deItem = new Set();
    const fnItem = window.MotorBatalha && window.MotorBatalha.magiasDeItensDoAtor;
    if (pjUso && typeof fnItem === 'function') {
      const por = (secao) => Object.fromEntries(indice.filter((r) => r.secao === secao).map((r) => [r.chave, r.linha]));
      fnItem({ tipo: 'pj', ref_id: pjUso.id }, { pjById: { [pjUso.id]: pjUso }, catalogoBySlug: por('itens'), magiasByKey: por('magias') })
        .forEach((x) => deItem.add(x.key));
    }
    const usa = (r) => !!pjUso && (r.secao === 'habilidades'
      || (r.secao === 'magias' && (deItem.has(r.chave) || Number((pjUso.magias || {})[r.chave]) > 0))
      || (r.secao === 'tecnicas' && Object.prototype.hasOwnProperty.call(pjUso.tecnicas || {}, r.chave)));
    return indice.filter((r) => {
      if (usa(r)) return true;
      const t = LIVRO_TIPOS.find((x) => x.secao === r.secao);
      const set = t && conhecido[t.conhecido];
      return set ? set.has(r.chave) : false;
    });
  }, [indice, modoJogador, carregandoConhecido, conhecido]);
  const visivel = useMemo(() => (doLivro ? [...doLivro, ...(mundo || [])] : null), [doLivro, mundo]);
  const esperandoMundo = !!abrirMundo && mundo === null;

  const temTermo = !!termo.trim();
  /* Os grupos. Com um tipo escolhido, um grupo só, com TODAS as entradas
     dele (em ordem de nome, ou do melhor resultado se há termo). Sem tipo,
     a busca em tudo, até 10 por grupo. */
  /* OS GRUPOS DO TIPO ABERTO (28/12/2026): com dois ou mais, o tipo abre
     neles e cada um abre as suas entradas; digitar no tipo, sem grupo aberto,
     segue buscando no tipo inteiro. Tipo de um grupo só (ou sem grupo, como
     Reinos e Memórias) lista as entradas direto, como antes. */
  const semGrupo = en ? 'No group' : 'Sem grupo';
  const gruposDe = (r) => (r.grupos && r.grupos.length ? r.grupos : [semGrupo]);
  const gruposDoTipo = useMemo(() => {
    if (!visivel || !tipo) return [];
    const conta = new Map();
    visivel.forEach((r) => { if (r.secao === tipo) gruposDe(r).forEach((g) => conta.set(g, (conta.get(g) || 0) + 1)); });
    if (conta.size < 2) return [];
    return [...conta.entries()].map(([nome, total]) => ({ nome, total }))
      .sort((x, y) => (x.nome === semGrupo) - (y.nome === semGrupo) || x.nome.localeCompare(y.nome, 'pt-BR', { sensitivity: 'base' }));
  }, [visivel, tipo, semGrupo]);   // eslint-disable-line react-hooks/exhaustive-deps
  const grupoAberto = grupo && gruposDoTipo.some((g) => g.nome === grupo) ? grupo : null;
  const mostraGrupos = !!tipo && !grupoAberto && !temTermo && gruposDoTipo.length > 0;
  const grupos = useMemo(() => {
    if (!visivel) return [];
    if (tipo) {
      if (mostraGrupos) return [];
      const doTipo = visivel.filter((r) => r.secao === tipo && (!grupoAberto || gruposDe(r).includes(grupoAberto)));
      const itens = temTermo
        ? buscarNoLivro(doTipo, termo, 100000)
        : [...doTipo].sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR', { sensitivity: 'base' }));
      return [{ secao: tipo, itens, total: itens.length }];
    }
    if (!temTermo) return [];
    const ordem = [];
    const por = {};
    for (const r of buscarNoLivro(visivel, termo, 100000)) {
      if (!por[r.secao]) { por[r.secao] = []; ordem.push(r.secao); }
      por[r.secao].push(r);
    }
    return ordem.map((secao) => ({ secao, itens: por[secao].slice(0, 10), total: por[secao].length }));
  }, [visivel, termo, temTermo, tipo, grupoAberto, mostraGrupos]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* O "NOVO …" (23/12/2026): a primeira linha do tipo aberto; na busca em tudo,
     no fim, quando se digita o nome dele ("nova cri"). Volta atrás do pedido de
     15/11/2026, que o tirou daqui quando criar morava na página do Compêndio. */
  const rotuloNovo = (secao) => NOVO_NA_BUSCA[secao][en ? 1 : 0];
  const novos = useMemo(() => {
    const pode = criaveis.filter((s) => NOVO_NA_BUSCA[s]);
    if (tipo) return pode.includes(tipo) && (!temTermo || !grupos[0]?.itens.length) ? [tipo] : [];
    const q = semAcento(termo).trim();
    if (q.length < 3) return [];
    return pode.filter((s) => { const r = semAcento(rotuloNovo(s)); return r.startsWith(q) || r.split(' ').some((p) => p.startsWith(q)); });
  }, [criaveis, tipo, termo, temTermo, grupos]);   // eslint-disable-line react-hooks/exhaustive-deps
  // As linhas navegáveis: os tipos (paleta vazia) ou as entradas, com o "Novo".
  const mostraTipos = !tipo && !temTermo;
  const plano = useMemo(() => (mostraTipos
    ? tipos.map((t) => ({ tipoLinha: t.secao }))
    : mostraGrupos ? [...novos.map((secao) => ({ secao, novo: true })), ...gruposDoTipo.map((g) => ({ grupoLinha: g.nome }))]
    : tipo ? [...novos.map((secao) => ({ secao, novo: true })), ...grupos.flatMap((g) => g.itens)]
    : [...grupos.flatMap((g) => g.itens), ...novos.map((secao) => ({ secao, novo: true }))]), [mostraTipos, mostraGrupos, gruposDoTipo, grupos, novos, secoes]);
  // No tipo aberto, o Enter abre a primeira ENTRADA; o "Novo" fica uma seta acima.
  const primeira = tipo && novos.length && plano.length > novos.length ? novos.length : 0;
  const ativo = ativoEscolhido == null ? primeira : Math.min(ativoEscolhido, Math.max(plano.length - 1, 0));
  useEffect(() => { setAtivo(null); }, [termo]);
  useEffect(() => {
    const el = listaRef.current && listaRef.current.querySelector('[data-ativo="true"]');
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
  }, [ativo]);

  const entrarNoTipo = (secao) => { setTipo(secao); setGrupo(null); setTermo(''); setAtivo(null); if (inputRef.current) inputRef.current.focus(); };
  const entrarNoGrupo = (nome) => { setGrupo(nome); setTermo(''); setAtivo(null); if (inputRef.current) inputRef.current.focus(); };
  // A seta sobe um nível: do grupo para os grupos, dos grupos para os tipos.
  const voltarAosTipos = () => {
    if (grupoAberto) setGrupo(null); else setTipo(null);
    setTermo(''); setAtivo(null); if (inputRef.current) inputRef.current.focus();
  };
  const escolher = (r) => {
    if (!r) return;
    if (r.tipoLinha) entrarNoTipo(r.tipoLinha);
    else if (r.grupoLinha) entrarNoGrupo(r.grupoLinha);
    else onEscolher(r);
  };
  const teclado = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setAtivo(Math.min(ativo + 1, plano.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setAtivo(Math.max(ativo - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); escolher(plano[ativo]); }
    else if (e.key === 'Backspace' && !termo && tipo) { e.preventDefault(); voltarAosTipos(); }
  };

  const carregando = !erro && visivel === null;
  const tipoAtual = tipo && tipos.find((x) => x.secao === tipo);
  const idOpcao = (i) => 'busca-livro-op-' + i;
  // Uma linha da paleta — a MESMA para tipo e entrada.
  const linha = (i, chave, icone, nome, aoClicar, seta, extra = '') => (
    <li key={chave} id={idOpcao(i)} role="option" aria-selected={i === ativo}
      data-ativo={i === ativo ? 'true' : undefined}
      className={'busca-livro-linha' + extra + (i === ativo ? ' is-ativa' : '')}
      onMouseMove={() => { if (i !== ativo) setAtivo(i); }}
      onMouseDown={(e) => e.preventDefault()}
      onClick={aoClicar}>
      {/* O ÍCONE É OPCIONAL (27/10/2026, pedido do usuário: "remova [o ícone
          ao lado do nome] ao procurar itens, criaturas, etc no livro de
          regras"). Nas CINCO SEÇÕES da paleta vazia ele continua — ali o
          ícone é a identidade da linha. Nos RESULTADOS ele saiu: era sempre
          o ícone do TIPO, e o cabeçalho do grupo logo acima já diz o tipo e
          quantos são ("Criaturas · 12"). Repetir a seção em cada linha é
          ruído que disputa a atenção com o nome, que é o que se procura. */}
      {icone && <span className="busca-livro-ic"><i className={'ti ' + icone} aria-hidden="true" /></span>}
      <span className="busca-livro-nome">{nome}</span>
      {seta && <i className="ti ti-arrow-right busca-livro-seta" aria-hidden="true" />}
    </li>
  );
  let n = -1;
  const linhasNovo = () => novos.map((secao) => {
    n += 1;
    return linha(n, 'novo:' + secao, 'ti-plus', rotuloNovo(secao), () => escolher({ secao, novo: true }), false, ' busca-livro-linha--novo');
  });
  return ReactDOM.createPortal(
    <div className="menestrel-ui busca-livro-veu" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="busca-livro" role="dialog" aria-modal="true" aria-label={en ? 'Search' : 'Buscar'}>
        <div className="busca-livro-campo">
          <i className="ti ti-eye" aria-hidden="true" />
          <input ref={inputRef} type="text" value={termo} onChange={(e) => setTermo(e.target.value)} onKeyDown={teclado}
            placeholder={tipoAtual
              ? (en ? 'Search in ' : 'Buscar em ') + (grupoAberto || (en ? tipoAtual.enP : tipoAtual.ptP))
              : abrirMundo ? (en ? 'Creature, spell, city, person…' : 'Criatura, magia, cidade, pessoa…')
              : (en ? 'Creature, item, spell, technique or skill' : 'Criatura, item, magia, técnica ou habilidade')}
            role="combobox" aria-expanded={plano.length > 0} aria-controls="busca-livro-lista"
            aria-activedescendant={plano.length ? idOpcao(ativo) : undefined} autoComplete="off" spellCheck={false} />
          {/* Sem as teclas desenhadas (23/10/2026, "despadronizados do nosso
              sistema"): o fechar é o X dos nossos modais; Esc e as setas
              continuam funcionando. */}
          <button type="button" className="ms-close" onClick={onClose} aria-label={en ? 'Close' : 'Fechar'}>
            <i className="ti ti-x" aria-hidden="true" />
          </button>
        </div>

        <div className="busca-livro-corpo">
          {erro ? (
            <p className="busca-livro-aviso is-erro">{en ? 'Could not load the rulebook.' : 'Não foi possível carregar o Livro de Regras.'} {erro}</p>
          ) : carregando ? (
            <p className="busca-livro-aviso">{en ? 'Opening the rulebook…' : 'Abrindo o Livro de Regras…'}</p>
          ) : mostraTipos ? (
            <ul id="busca-livro-lista" ref={listaRef} className="busca-livro-lista" role="listbox">
              {secoes.map((s) => (
                <React.Fragment key={s.id}>
                  {secoes.length > 1 && <li className="busca-livro-grupo" role="presentation"><span>{s.rotulo}</span></li>}
                  {s.tipos.map((t) => { n += 1; /* Sem ícone nos menus (27/12/2026, usuário: 'Remova os ícones dos menus no "control + k"'): o nome basta. */
                    return linha(n, t.secao, null, en ? t.enP : t.ptP, () => entrarNoTipo(t.secao), true); })}
                </React.Fragment>
              ))}
            </ul>
          ) : mostraGrupos ? (
            <ul id="busca-livro-lista" ref={listaRef} className="busca-livro-lista" role="listbox">
              <li className="busca-livro-grupo" role="presentation">
                <button type="button" className="busca-livro-voltar" onClick={voltarAosTipos}
                  aria-label={en ? 'Back to the types' : 'Voltar aos tipos'}>
                  <i className="ti ti-arrow-left" aria-hidden="true" />
                </button>
                <span>{en ? tipoAtual.enP : tipoAtual.ptP} · {gruposDoTipo.length}</span>
              </li>
              {linhasNovo()}
              {gruposDoTipo.map((g) => { n += 1; return linha(n, 'grupo:' + g.nome, null, g.nome, () => entrarNoGrupo(g.nome), true); })}
            </ul>
          ) : (
            <ul id="busca-livro-lista" ref={listaRef} className="busca-livro-lista" role="listbox">
              {grupos.map((g) => {
                const t = tipos.find((x) => x.secao === g.secao);
                return (
                  <React.Fragment key={g.secao}>
                    <li className="busca-livro-grupo" role="presentation">
                      {tipo && (
                        <button type="button" className="busca-livro-voltar" onClick={voltarAosTipos}
                          aria-label={grupoAberto ? (en ? 'Back to the groups' : 'Voltar aos grupos') : (en ? 'Back to the types' : 'Voltar aos tipos')}>
                          <i className="ti ti-arrow-left" aria-hidden="true" />
                        </button>
                      )}
                      <span>{en ? t.enP : t.ptP}{tipo && grupoAberto ? ' · ' + grupoAberto : ''} · {g.total}</span>
                    </li>
                    {tipo && linhasNovo()}
                    {g.itens.map((r) => {
                      n += 1;
                      return linha(n, r.secao + ':' + r.chave, null, <DestaqueNoNome nome={r.nome} termo={termo} />, () => escolher(r));
                    })}
                  </React.Fragment>
                );
              })}
              {!tipo && novos.length > 0 && (
                <>
                  <li className="busca-livro-grupo" role="presentation"><span>{en ? 'Create' : 'Criar'}</span></li>
                  {linhasNovo()}
                </>
              )}
              {esperandoMundo && (!tipo || ehDoMundo(tipo)) ? (
                <li className="busca-livro-aviso" role="presentation">{en ? 'Loading the setting…' : 'Carregando a ambientação…'}</li>
              ) : !grupos.some((g) => g.itens.length) && !(novos.length && !tipo) && (
                <li className="busca-livro-aviso" role="presentation">
                  {temTermo
                    ? (en ? 'Nothing named “' + termo.trim() + '”.' : 'Nada com “' + termo.trim() + '”.')
                    : (en ? 'Nothing here yet.' : 'Nada aqui ainda.')}
                  {modoJogador && (en ? ' You only see what your character knows.' : ' Você só vê o que seu personagem conhece.')}
                </li>
              )}
              {mundoFalhou && (!tipo || ehDoMundo(tipo)) && (
                <li className="busca-livro-aviso is-erro" role="presentation">{en ? 'Part of the setting did not load. Close and open the search to try again.' : 'Parte da ambientação não carregou. Feche e abra a busca para tentar de novo.'}</li>
              )}
            </ul>
          )}
        </div>
      </div>
    </div>,
    (document.querySelector('#root .menestrel-ui.mc-root') || document.querySelector('#root .menestrel-ui')) || document.body
  );
}

/* A lista abre a entrada que a busca pediu. `pedido` = { chave, nome, token }:
   o nome vai para a busca da lista (assim a linha está na primeira página) e
   a chave abre a janela. A janela só pode abrir DEPOIS que a lista reage à
   busca nova — o efeito de [query] fecha a janela aberta —, por isso a chave
   espera a busca chegar. */
/* `pedido.novo` (23/10/2026): o "+ Nova criatura" da busca — a lista abre o
   editor em branco (o mesmo + que ficava no trilho das páginas do Livro, que
   saíram do menu). Qualquer pedido esquece o índice da busca: depois de
   criar ou editar, a próxima busca já acha o nome novo. */
function useAbrirDoLivro(pedido, query, setQuery, setExpandida, abrirNovo) {
  const visto = useRef(null);
  const pendente = useRef(null);
  useEffect(() => {
    if (!pedido || pedido.token === visto.current) return;
    visto.current = pedido.token;
    indiceDoLivro = null;
    if (pedido.novo) { if (abrirNovo) abrirNovo(); return; }
    // "Ver todos" da busca (23/10/2026): só a lista inteira, sem entrada a abrir.
    if (pedido.chave == null) { setQuery(''); return; }
    if (query === pedido.nome) { setExpandida(pedido.chave); return; }
    pendente.current = pedido;
    setQuery(pedido.nome);
  }, [pedido]);
  useEffect(() => {
    const p = pendente.current;
    if (!p || query !== p.nome) return;
    pendente.current = null;
    setExpandida(p.chave);
  }, [query]);
}

Object.assign(window, { textoDoElemento, textoDoDanoDireto, rotuloDoValorDireto, temValorDaMagia, textoDoAfeta,
  PainelLivroCtx, LivroLayout,
  valorPorExtenso, valorEmMoedas,
  BuscaLivro, buscarNoLivro,
  CriaturasList, MagiasList, HabilidadesList,
  // Exposto pro teste de render: e a tela que diz ao Mestre se a edicao dele
  // quebrou alguma magia no motor.
  MagiasAuditoriaPainel, MagiasPainel, CriaturasAuditoriaPainel, TecnicasAuditoriaPainel,
  TecnicasList, ItensList, useEhAdmin,
  // Detalhe do item (14/09/2026) — também na página de itens da campanha.
  BestItemArmazenamento, BestItemMagia, useMagiasParaItens, temArmazenamentoItem,
  linhasQueCabem, paragrafosDe, TextoDoBanco, textoListaVazia,
  /* O VOCABULÁRIO DA TABELA, exposto em 12/09/2026.

     As telas Lugares/Personagens/Memórias (13-diario) passaram a ser "uma
     tabela igual às demais", a pedido do usuário. Igual de verdade quer dizer
     as MESMAS peças — cabeçalho, busca, chips, ordenação, paginação —, não uma
     tabela parecida escrita de novo ali. Duplicar o vocabulário é como as duas
     telas começam a divergir sem ninguém decidir que deviam. */
  BestPageHeader, BestLoading, BestErrorBox, BestPagination,
  useFitPageSize, useSort, SortHead, ChipIcon,
  // 14/09/2026: o cabeçalho "busca + ferramentas + +" também serve às páginas
  // Lugares, NPCs e Memórias (13-diario/diario.jsx).
  BestBuscaENovo, BestBotaoNovo,
  // 26/09/2026: a ficha da linha abre em janela — também em itens da campanha.
  BestDetalheModal, SecoesDeAtaque, CriaturaCorpo, BestItemFicha, ItemPasse, celulasDoItem, passeDoItem, BestTecnicaFicha, BestMagiaFicha, BestHabilidadeFicha,
  // 26/09/2026: o filtro Básica/Especializada do submenu de Técnicas.
  categoriaTecnica, separarFiltroMenu,
  // 26/09/2026: a ficha em lista, por extenso — o Diário e itens da campanha usam.
  BestFichaLista, BestLinha, BestDescricao, atributoPorExtenso, siglaAtributoItem, separarItensNecessarios,
  gruposDeArmaPorExtenso, alcanceEmMetros,
  abreviarAlcance, eficaciaContraArmadura, ehArma,
  // A cor de cada status no texto e a frase do item (30/10/2026).
  tomDoStatus, StatusNoTexto, fraseDoItem,
  // Os números do item em células (07/11/2026).
  NUMEROS_DO_ITEM, numerosDoItem, ItemNumeros,
  IconeDoNome, ICONE_TIPO_MAGIA,
});
