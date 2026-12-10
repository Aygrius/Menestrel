/* ============================================================
   HELPERS — Funções e hooks utilitários globais
   ============================================================
   - Desestrutura React: useState/useEffect/useMemo/useRef expostos
                         no escopo global, consumidos por todos os
                         arquivos extraídos. DECLARAÇÃO ÚNICA — não
                         redeclarar em outros arquivos, ou Babel
                         standalone joga "Identifier already declared".
   - calcDiaSemanaFantasy: nome do dia da semana no calendário fantasy
   - useTweaks: hook que persiste valores via host (editmode)

   Depende de: FANTASY_MONTHS e FANTASY_WEEKDAYS (constants.jsx).
   Carregar após constants.jsx no HTML.
   ============================================================ */

// Atalho global pros hooks do React. Babel standalone executa cada
// <script> no escopo global compartilhado — portanto esta const
// pode aparecer UMA ÚNICA VEZ em toda a árvore de scripts.
const { useState, useEffect, useMemo, useRef } = React;

// Ano 0, Mês 1, Dia 1 = Moldio (índice 3).
// Cada ano tem 361 dias: 12 meses de 30 dias + 1 Dia de Cruine (mês 13).
// Âncora: (ano*361 + diasAcumuladosAtéMes + dia-1 + 3) % 7
function calcDiaSemanaFantasy(ano, mes, dia) {
  let total = ano * 361;
  for (let m = 1; m < mes; m++) total += FANTASY_MONTHS[m - 1].dias;
  total += (dia - 1);
  return FANTASY_WEEKDAYS[(total + 3) % 7];
}

/* ── Somar dias no calendário fantasy ──────────────────────────────
   O ano tem 361 dias: 12 meses de 30 mais o Dia de Cruine, que é o mês 13 com
   um dia só. Contar "3 dias a partir de hoje" na mão erra o Cruine, então a
   conta vira dia ABSOLUTO, soma, e volta — mesma âncora de
   calcDiaSemanaFantasy, para as duas nunca discordarem.

   Aceita delta negativo (para trás) e devolve null para data malformada, que
   é o que chega quando a história ainda não teve data definida.

   Estreou com a magia Doenças: "o tempo de cura é de 3 dias" precisa virar uma
   data concreta a partir da data atual do jogo. */
const FANTASY_DIAS_ANO = 361;

function dataFantasyParaAbsoluto(d) {
  if (!d) return null;
  const ano = Number(d.ano), mes = Number(d.mes), dia = Number(d.dia);
  if (!Number.isFinite(ano) || !Number.isFinite(mes) || !Number.isFinite(dia)) return null;
  if (mes < 1 || mes > FANTASY_MONTHS.length || dia < 1) return null;
  let total = ano * FANTASY_DIAS_ANO;
  for (let m = 1; m < mes; m++) total += FANTASY_MONTHS[m - 1].dias;
  return total + (dia - 1);
}

function absolutoParaDataFantasy(abs) {
  if (!Number.isFinite(abs)) return null;
  // Math.floor, não divisão inteira: ano negativo (antes do ano 0) tem que
  // descer, e o resto tem que ficar positivo para o laço dos meses funcionar.
  const ano = Math.floor(abs / FANTASY_DIAS_ANO);
  let resto = abs - ano * FANTASY_DIAS_ANO;
  for (let m = 0; m < FANTASY_MONTHS.length; m++) {
    const dias = FANTASY_MONTHS[m].dias;
    if (resto < dias) return { ano, mes: m + 1, dia: resto + 1 };
    resto -= dias;
  }
  return null;   // inalcançável: os meses somam 361 por definição
}

function somarDiasFantasy(data, dias) {
  const abs = dataFantasyParaAbsoluto(data);
  const n = Number(dias);
  if (abs == null || !Number.isFinite(n)) return null;
  return absolutoParaDataFantasy(abs + Math.trunc(n));
}

/* ── O instante em minutos (14/11/2026) ────────────────────────────
   "Considere que cada ação é 30 segundos no jogo para cada combatente"
   (usuário): a batalha passa a medir minutos, e o relógio da mesa os guarda
   em `minuto`, por dentro — o pill continua mostrando só a hora.

   Hora ou minuto ausente vale 0. É o que mantém o `vence_em` antigo (só o
   dia) com o mesmo sentido de sempre: vence à meia-noite daquele dia. */
function instanteEmMinutos(inst) {
  const abs = dataFantasyParaAbsoluto(inst);
  if (abs == null) return null;
  const h = Number(inst.hora), m = Number(inst.minuto);
  return abs * 1440 + (Number.isFinite(h) ? Math.trunc(h) : 0) * 60 + (Number.isFinite(m) ? Math.trunc(m) : 0);
}

function minutosParaInstante(total) {
  if (!Number.isFinite(total)) return null;
  const abs = Math.floor(total / 1440);
  const resto = total - abs * 1440;
  const d = absolutoParaDataFantasy(abs);
  return d ? { ...d, hora: Math.floor(resto / 60), minuto: resto % 60 } : null;
}

// Soma minutos a um instante; devolve { ano, mes, dia, hora, minuto } ou null sem data.
function somarMinutosAoInstante(inst, minutos) {
  const base = instanteEmMinutos(inst);
  const n = Number(minutos);
  if (base == null || !Number.isFinite(n)) return null;
  return minutosParaInstante(base + Math.trunc(n));
}

function formatarDataFantasy(d, lang) {
  if (!d) return '';
  const mes = FANTASY_MONTHS[d.mes - 1];
  const nome = mes ? mes.nome : '';
  // Dia de Cruine é o mês 13 e tem um dia só: "1 de Dia de Cruine" soa errado,
  // e o nome já é a data inteira.
  if (mes && mes.dias === 1) return nome;
  return `${d.dia} de ${nome}, ano ${d.ano}`;
}

/* ── CARREGANDO — um texto só, em toda página ──────────────────────
   Decisão do usuário, 12/09/2026: "padronize o texto de carregamento de todas
   as páginas, e adicione uma animação nele."

   Havia NOVE textos diferentes para a mesma espera — "Consultando os
   grimórios…", "Consultando o bestiário…", "Carregando fichas…",
   "Carregando os itens…", "Consultando…" e por aí. Cada tela inventava o seu,
   e o usuário aprendia que espera é uma coisa diferente em cada lugar.

   Um texto só, uma animação só. Quem quiser dizer O QUE está carregando usa
   `oQue` — mas o padrão é não dizer, porque na prática quem espera já sabe em
   que tela está.

   `role="status"` e `aria-live` para leitor de tela anunciar sem roubar o
   foco; o selo é decorativo e fica escondido dele.

   O SELO (12/09/2026): "faça uma tela de carregamento mais bonita, com estilo
   medieval entre uma página e outra". Continua um texto só — o pedido anterior
   segue de pé —, agora dentro de um selo de bronze: um anel de runas que gira
   devagar, um arco dourado que corre por dentro dele (é o arco que diz "está
   carregando"; o anel lento é só ornamento) e a marca do sistema no centro,
   acesa e respirando. Embaixo, um filete com losango e o texto em Cinzel.

   O selo aparece com um pequeno atraso (ver .mn-carregando no CSS): a maioria
   das páginas carrega em menos de um instante, e um selo que pisca e some a
   cada troca de página cansa mais do que a espera.

   `compacto` é para quem espera dentro de um modal pequeno: selo menor, sem
   filete, altura mínima menor. */
/* SeloMenestrel — a marca do sistema (22/10/2026; MARCA NOVA em 01/12/2026).
   "Nós vamos criar uma marca para o menestrel, baseado na logo atual, que é a
   letra M com letra medieval no centro (escrito menestrel ao redor circular)
   sob um selo (lacre) feito de cera vermelha [...] Capriche nessa logo."
   (usuário). No mesmo dia: "Eu adicionei logo.png pois a imagem que você fez
   não ficou boa, use a que eu adicionei agora." A marca é a imagem do usuário
   (img/logo.png, fora do git), reduzida para public/marca/selo.webp (512) e
   selo-128.png (o leve, para os tamanhos pequenos). */
function SeloMenestrel({ size = 32, className = '', titulo = null }) {
  const src = size > 64 ? '/marca/selo.webp' : '/marca/selo-128.png';
  return (
    <img src={src} width={size} height={size} className={'mn-selo ' + className} draggable={false}
      alt={titulo || ''} aria-hidden={titulo ? undefined : 'true'} />
  );
}

/* useAlvoPortal — acha um elemento do DOM por id para servir de destino de
   portal, mesmo quando ele nasce no MESMO commit de quem o procura (no
   primeiro render ainda não está no DOM). Usado pela barra de ações da ficha
   (22/10/2026).

   ── OLHA O DOM, NÃO O PRÓPRIO RENDER (28/10/2026) ──────────────────────────
   "Como mestre, quando eu clico no card de um personagem, aparece o botão de
   notificação sozinho no topo. Quando eu passo o mouse sob o menu lateral à
   esquerda, o trilho fica certo." (usuário)

   O efeito antigo não tinha dependências, e por isso rodava a cada render DE
   QUEM O USA — e só. O trilho da ficha (`fp-acoes-ficha`) nasce depois, com o
   personagem carregado, e a Central de Mensagens não renderiza nesse
   intervalo: o sino ficava no alvo de reserva, uma barra redonda vazia no
   topo, até que QUALQUER coisa fizesse a Central renderizar de novo. Passar o
   mouse na lateral muda a largura do menu — uma prop — e era isso que
   "consertava" a tela.

   A pergunta certa não é "eu renderizei?", é "o elemento apareceu?". Quem
   responde isso é o DOM. O observador também cobre o caminho de volta: fechada
   a ficha, o trilho some e o sino volta sozinho para a reserva.

   `setAlvo` com função compara antes de gravar — sem isso, cada mutação do
   documento viraria um render. */
/* A ALTURA DAS PÁGINAS (02/11/2026, usuário: "É muito importante que as
   páginas tenham um tamanho padronizado"). A largura é CSS (--fp-largura); a
   altura não se escreve em CSS, porque a da Ficha sai do conteúdo dela e do
   degrau de zoom da tela. A Ficha mede o próprio cartão (guardarAlturaDaFicha)
   e o número vira o token --pg-altura no <html>, que toda moldura de página
   usa como altura mínima (index.css, "A MOLDURA DE PÁGINA"). Guardado por
   tamanho de janela, no navegador (localStorage): a Loja aberta direto, numa aba nova, já
   nasce do tamanho certo. h = 0 (tela estreita, onde a Ficha é uma rolagem
   comprida) apaga o token. */
const CHAVE_ALTURA_FICHA = 'fp-altura-ficha';
function chaveDaJanelaAtual() {
  return typeof window !== 'undefined' ? window.innerWidth + 'x' + window.innerHeight : '';
}
function aplicarAlturaDaFicha() {
  if (typeof document === 'undefined') return;
  let h = 0;
  try {
    const g = JSON.parse(window.localStorage.getItem(CHAVE_ALTURA_FICHA) || 'null');
    h = g && g.chave === chaveDaJanelaAtual() ? Number(g.h) || 0 : 0;
  } catch (_) { h = 0; }
  const st = document.documentElement.style;
  if (h) st.setProperty('--pg-altura', h + 'px');
  else st.removeProperty('--pg-altura');
}
function guardarAlturaDaFicha(h) {
  try {
    window.localStorage.setItem(CHAVE_ALTURA_FICHA, JSON.stringify({ chave: chaveDaJanelaAtual(), h: Math.round(Number(h) || 0) }));
  } catch (_) {}
  aplicarAlturaDaFicha();
}
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  aplicarAlturaDaFicha();
  window.addEventListener('resize', aplicarAlturaDaFicha);
}

function useAlvoPortal(id) {
  const [alvo, setAlvo] = React.useState(() => (typeof document !== 'undefined' ? document.getElementById(id) : null));
  React.useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const conferir = () => {
      const el = document.getElementById(id);
      setAlvo((ant) => (ant === el ? ant : el));
    };
    conferir();
    if (typeof MutationObserver !== 'function') return undefined;
    const obs = new MutationObserver(conferir);
    obs.observe(document.body, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, [id]);
  return alvo;
}

/* CARREGANDO — O SELO DA MARCA (01/12/2026). "O ícone irá substituir nossa
   animação de carregamento de página" (usuário). A marca do usuário
   (logo.png) não tem anel de letras para girar: o selo respira devagar, com a
   luz de vela atrás. Saiu o arco de ouro. Parado para quem pede menos
   movimento. */
function Carregando({ lang, oQue, compacto }) {
  const txt = lang === 'en' ? 'Loading' : 'Carregando';
  const corpo = (
    <div className={'mn-carregando' + (compacto ? ' mn-carregando--compacto' : '')} role="status" aria-live="polite">
      <div className="mn-carregando-selo" aria-hidden="true">
        <img className="mn-carregando-base" src="/marca/selo.webp" alt="" draggable={false} />
      </div>
      <div className="mn-carregando-txt">{oQue ? `${txt} ${oQue}` : txt}</div>
    </div>
  );
  /* NO CENTRO DA TELA DE VERDADE (03/12/2026, usuário: "Aumente a logo na
     animação de carregamento e centralize exatamente no centro da tela", pela
     segunda vez). O position: fixed dentro da página fica preso a qualquer
     ancestral com zoom ou transform (o cartão da Ficha tem os dois em algumas
     telas) e o "centro" virava o do cartão. O carregamento de página sai por
     portal na raiz do app; o compacto (dentro de janelas) fica onde está. */
  /* O destino é escolhido DEPOIS de montar (antes de pintar): no primeiro
     render a raiz do app pode ainda não estar no documento, e o portal caía no
     body, fora dos estilos — abaixo da tela. */
  const [raiz, setRaiz] = React.useState(null);
  React.useLayoutEffect(() => {
    if (compacto || typeof document === 'undefined') return;
    setRaiz((document.querySelector('#root .menestrel-ui.mc-root') || document.querySelector('#root .menestrel-ui')) || null);
  }, [compacto]);
  return raiz && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? ReactDOM.createPortal(corpo, raiz) : corpo;
}

// ── useTweaks ───────────────────────────────────────────────────────────────
// Fonte única de verdade pros valores do tweak. setTweak persiste via host
// (__edit_mode_set_keys → host reescreve o bloco EDITMODE em disco).
function useTweaks(defaults) {
  const [values, setValues] = React.useState(defaults);
  // Aceita tanto setTweak('chave', valor) quanto setTweak({ chave: valor, ... }) pra
  // que uma chamada estilo useState não escreva uma chave "[object Object]" no JSON
  // persistido.
  const setTweak = React.useCallback((keyOrEdits, val) => {
    const edits = typeof keyOrEdits === 'object' && keyOrEdits !== null
      ? keyOrEdits : { [keyOrEdits]: val };
    setValues((prev) => ({ ...prev, ...edits }));
    window.parent.postMessage({ type: '__edit_mode_set_keys', edits }, '*');
    // Sinal na mesma janela pra que listeners in-page (thumbnails de rail do deck-stage)
    // possam reagir — a mensagem do parent só chega no host, não nos peers.
    window.dispatchEvent(new CustomEvent('tweakchange', { detail: edits }));
  }, []);
  return [values, setTweak];
}

// ── useTooltip ───────────────────────────────────────────────────────────────
// Hook que gerencia o estado de um tooltip: posição (x, y) + conteúdo livre.
// Retorna [tip, abrirTip, fecharTip] onde:
//   tip       — { x, y, content } | null
//   abrirTip  — (e, content) => void  (e = MouseEvent ou elemento com getBoundingClientRect)
//   fecharTip — () => void  (com delay curto pra não fechar ao ir pro próprio tip)
function useTooltip(delay = 80) {
  const [tip, setTip] = useState(null);
  const timer = useRef(null);
  const clear = () => { if (timer.current) { clearTimeout(timer.current); timer.current = null; } };
  const abrirTip = (e, content) => {
    clear();
    const r = (e?.currentTarget || e?.target || e)?.getBoundingClientRect?.() ?? e;
    const x = r ? (r.left + r.width / 2) : (e?.clientX ?? 0);
    const y = r ? r.top : (e?.clientY ?? 0);
    // lx/ly: a borda esquerda e o meio da âncora — para o balão à esquerda.
    const lx = r ? r.left : x;
    const ly = r ? (r.top + (r.height || 0) / 2) : y;
    setTip({ x, y, lx, ly, content });
  };
  const fecharTip = () => { clear(); timer.current = setTimeout(() => setTip(null), delay); };
  const manterTip = () => clear();
  useEffect(() => () => clear(), []);
  return [tip, abrirTip, fecharTip, manterTip];
}

// ── Tooltip — componente visual (renderizado via portal no body) ─────────────
// Props:
//   tip      — objeto { x, y, content } vindo do useTooltip
//   onEnter  — manterTip (evita fechar ao passar o mouse no próprio tip)
//   onLeave  — fecharTip
//
// `content` pode ser:
//   • string simples → vira <span> no título
//   • { title, desc, stats, hint } → layout rico (igual ao fp-item-tip original)
//     stats = [{ label, value }]
// ── Tooltip — componente visual sem portal ───────────────────────────────────
// Renderiza inline (position:fixed) — mesmo comportamento do fp-item-tip
// original, sem depender de ReactDOM.createPortal.
// `content` pode ser:
//   • string simples → só título
//   • { title, desc, stats, hint } → layout rico
//     stats = [{ label, value }]
/* `abaixo` (20/09/2026): abre o balão PARA BAIXO da âncora, em vez de para
   cima. Serve a quem tem o botão colado na borda de cima de um card — o balão
   subindo cobre a própria borda do card, e foi assim que o filete de gradiente
   do card de histórias "sumia" no hover (cinco relatos até a causa aparecer).

   Não é um flip novo: reusa o `data-tip-flip="below"` que o CSS já desenha,
   com seta para cima e tudo, e que o TooltipFlipGuard da ficha aplica sozinho
   quando o balão sairia pelo topo da viewport. A diferença é que aqui a
   decisão é FIXA, não medida — o botão está sempre no alto do card. */
/* `esquerda` (26/09/2026): abre o balão À ESQUERDA da âncora, centrado na
   altura dela — para o que mora colado à borda direita da tela (os atalhos
   flutuantes da ficha: "Tooltips para a esquerda"). */
function Tooltip({ tip, onEnter, onLeave, abaixo = false, esquerda = false }) {
  if (!tip) return null;
  const { x, y, content } = tip;
  const rich = content && typeof content === 'object' && !React.isValidElement(content);
  const pos = esquerda && tip.lx != null ? { left: tip.lx, top: tip.ly } : { left: x, top: y };
  return (
    <div
      className="mn-tip"
      data-tip-flip={esquerda ? 'left' : (abaixo ? 'below' : undefined)}
      style={{ position: 'fixed', ...pos }}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
    >
      {rich ? (
        <>
          {/* `tom: 'branco'` (30/10/2026): o slot VAZIO da ficha diz o nome da
              região em branco; o dourado fica para quando há peça. */}
          {content.title && <div className={'mn-tip-title' + (content.tom === 'branco' ? ' mn-tip-title--branco' : '')}>{content.title}</div>}
          {content.desc  && <p   className="mn-tip-desc">{content.desc}</p>}
          {content.stats && content.stats.length > 0 && (
            <div className="mn-tip-stats">
              {content.stats.map((s, i) => (
                <span key={i} className="mn-tip-stat">{s.label} <b>{s.value}</b></span>
              ))}
            </div>
          )}
          {content.hint && <div className="mn-tip-hint">{content.hint}</div>}
        </>
      ) : React.isValidElement(content) ? content : (
        <div className="mn-tip-title">{content}</div>
      )}
    </div>
  );
}

// ── Pilha de janelas: a aberta por ÚLTIMO fica na frente ─────────────────────
/* 26/09/2026: "Ao clicar em usar item, e depois clicar em excluir, o modal
   fica atrás." O ModalShell (quantidade, confirmações) é desenhado onde é
   chamado; o BestDetalheModal (item, magia…) vai por portal para o fim da
   página. Com a mesma camada (z-index 120), ganhava quem vinha depois NO
   DOCUMENTO — e a janela nova abria atrás da de detalhe.
   Agora cada janela, ao abrir, recebe um número de ordem e sobe uma camada
   acima das abertas: a mais recente fica na frente em qualquer arranjo. O Esc
   fecha só a de ordem mais alta (a da frente), não a última do documento. */
let _ordemJanela = 0;
function empilharJanela(el) {
  if (!el) return;
  const abertas = document.querySelectorAll('.ms-backdrop[data-ordem]').length;
  _ordemJanela += 1;
  el.dataset.ordem = String(_ordemJanela);
  el.style.zIndex = String(120 + abertas + 1);
}
function ehJanelaDaFrente(el) {
  if (!el || !el.dataset.ordem) return true;
  const minha = Number(el.dataset.ordem);
  /* Janela DENTRO de outra (aninhada no React) está sempre acima dela — e o
     React monta a de dentro primeiro, então ela recebe o número menor. Entre
     janelas independentes, vale a ordem de abertura. */
  return ![...document.querySelectorAll('.ms-backdrop[data-ordem]')].some((o) => {
    if (o === el) return false;
    if (el.contains(o)) return true;       // aninhada em mim: está na frente
    if (o.contains(el)) return false;      // eu estou dentro dela
    return Number(o.dataset.ordem) > minha;
  });
}

// ── O foco da janela: entra, circula e volta ─────────────────────────────────
/* 05/12/2026, fase 2 do padrão ("Pode aplicar as sugestões."): o inventário
   das 92 janelas mostrou que nenhuma movia o foco. Quem abria pelo teclado
   continuava com o foco no botão de trás, e o Tab passeava pela página
   coberta pelo véu.
   - ENTRA: no elemento com autoFocus (o React já o focou antes deste efeito),
     senão no primeiro campo ou botão do CORPO (.ms-body), senão no próprio
     painel (tabIndex -1) — nunca no X, que fecharia no primeiro Enter.
   - CIRCULA: Tab e Shift+Tab dão a volta dentro da janela DA FRENTE (a pilha
     acima); as de trás não respondem.
   - VOLTA: ao fechar, para quem abriu, se ainda estiver no documento.
   Mora aqui, e não no shell, porque o BestPainelModal (09) carrega antes dele. */
const FOCAVEIS_DA_JANELA = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
function focaveisDaJanela(raiz) {
  if (!raiz) return [];
  return [...raiz.querySelectorAll(FOCAVEIS_DA_JANELA)].filter((el) => {
    if (el.closest('[hidden], [inert]')) return false;
    const st = (typeof getComputedStyle === 'function') ? getComputedStyle(el) : null;
    return !st || (st.display !== 'none' && st.visibility !== 'hidden');
  });
}
function focarSemRolar(el) {
  if (!el || typeof el.focus !== 'function') return;
  try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
}
function useFocoDaJanela(fundoRef, ativo = true) {
  /* Quem abriu é lido no primeiro render: quando o efeito roda, um autoFocus
     de dentro da janela já tomou o foco. */
  const quemAbriuRef = useRef(undefined);
  if (ativo && quemAbriuRef.current === undefined) {
    quemAbriuRef.current = (typeof document !== 'undefined' && document.activeElement) || null;
  }
  if (!ativo) quemAbriuRef.current = undefined;
  useEffect(() => {
    if (!ativo) return undefined;
    const fundo = fundoRef.current;
    if (!fundo) return undefined;
    const painel = fundo.querySelector('.ms-modal, [role="dialog"]') || fundo;
    const quemAbriu = quemAbriuRef.current;
    if (!painel.contains(document.activeElement) && ehJanelaDaFrente(fundo)) {
      const corpo = painel.querySelector('.ms-body');
      focarSemRolar(focaveisDaJanela(corpo)[0] || painel);
    }
    const onKey = (e) => {
      if (e.key !== 'Tab' || !ehJanelaDaFrente(fundo)) return;
      const lista = focaveisDaJanela(painel);
      const atual = document.activeElement;
      if (!lista.length) { e.preventDefault(); focarSemRolar(painel); return; }
      const primeiro = lista[0];
      const ultimo = lista[lista.length - 1];
      const fora = !painel.contains(atual);
      if (e.shiftKey) {
        if (fora || atual === primeiro || atual === painel) { e.preventDefault(); focarSemRolar(ultimo); }
      } else if (fora || atual === ultimo) { e.preventDefault(); focarSemRolar(primeiro); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      if (quemAbriu && quemAbriu !== document.body && quemAbriu.isConnected) focarSemRolar(quemAbriu);
    };
  }, [ativo]);
}

// ── DicaNoAlvo — um tooltip que aparece SOZINHO sobre um elemento ────────────
/* 26/09/2026: "Ao selecionar um card e ele ficar vermelho, mostre um tooltip
   dizendo 'clique aqui novamente para usar'." Não depende de hover: aparece
   enquanto o card estiver marcado. Usa o mesmo balão (Tooltip, position:
   fixed), então não é cortado pela borda do corpo do modal. Acompanha rolagem
   e redimensionamento. `alvo` é o elemento (via ref callback). */
function DicaNoAlvo({ alvo, texto }) {
  const [pos, setPos] = useState(null);
  React.useLayoutEffect(() => {
    if (!alvo) { setPos(null); return undefined; }
    const medir = () => {
      if (!alvo.isConnected) { setPos(null); return; }
      const r = alvo.getBoundingClientRect();
      setPos({ x: r.left + r.width / 2, y: r.top });
    };
    medir();
    window.addEventListener('scroll', medir, true);
    window.addEventListener('resize', medir);
    return () => { window.removeEventListener('scroll', medir, true); window.removeEventListener('resize', medir); };
  }, [alvo]);
  if (!pos || !texto) return null;
  return <Tooltip tip={{ x: pos.x, y: pos.y, content: texto }} />;
}

// ── propsTip ─────────────────────────────────────────────────────────────────
// Espalha os handlers de um tooltip num elemento, no lugar do atributo `title`
// nativo (padronização de 08/09/2026 — o `title` do navegador ignora o nosso
// CSS: fonte do sistema, fundo claro, atraso próprio e nenhum estilo possível).
//
// Uso:  <button type="button" {...propsTip(abrirTip, fecharTip, 'Pontos insuficientes')}>
//
// `content` aceita o mesmo que o Tooltip: string ou { title, desc, stats, hint }.
// Conteúdo vazio devolve {} — assim um `title` condicional (title={bloqueio ||
// ''}) não abre balão em branco, que era o comportamento do nativo.
//
// Inclui foco/blur além do mouse: quem navega por teclado nunca via o `title`.
function propsTip(abrirTip, fecharTip, content) {
  const vazio = content == null || content === '' || content === false
    || (typeof content === 'object' && !React.isValidElement(content)
        && !content.title && !content.desc && !content.hint
        && !(content.stats && content.stats.length));
  if (vazio) return {};
  /* Sem balão nos trilhos de ações da ficha (23/10/2026: "Remova o tooltip do
     trilho do personagem"): ali todo botão já diz o próprio nome. */
  const abrir = (e) => {
    const el = e && e.currentTarget;
    /* …a não ser que o nome esteja escondido: no trilho apertado
       (.is-compacto, 02/11/2026) as páginas fechadas ficam só no ícone. */
    const rot = el && el.querySelector ? el.querySelector('.mc-acao-rotulo') : null;
    const nomeAVista = !rot || rot.offsetParent !== null;
    /* …nem quando o botão está apagado (06/12/2026): aí o balão é o porquê
       ("Seu personagem ainda não conhece nenhuma técnica"), não o nome. */
    const apagado = el && el.getAttribute && el.getAttribute('aria-disabled') === 'true';
    if (el && el.closest && el.closest('.mc-acoes-ficha, .fp-abas-trilho') && nomeAVista && !apagado) return;
    abrirTip(e, content);
  };
  return { onMouseEnter: abrir, onMouseLeave: fecharTip, onFocus: abrir, onBlur: fecharTip };
}

Object.assign(window, { aplicarAlturaDaFicha, guardarAlturaDaFicha, calcDiaSemanaFantasy, useTweaks, useTooltip, Tooltip, DicaNoAlvo, empilharJanela, ehJanelaDaFrente, useFocoDaJanela, focaveisDaJanela, propsTip, Carregando, SeloMenestrel, useAlvoPortal,
  somarDiasFantasy, dataFantasyParaAbsoluto, absolutoParaDataFantasy, formatarDataFantasy,
  instanteEmMinutos, minutosParaInstante, somarMinutosAoInstante,
  FANTASY_DIAS_ANO });

// ── interpolate ──────────────────────────────────────────────────────────────
// Substitui placeholders {chave} numa string de copy (t.algumaCoisa.texto)
// pelos valores de `vars`. Usado pelas fases que migraram pra t.* mas ainda
// precisam de strings com variável (ex.: t.convites.mng.falhouComMotivo =
// 'Falhou: {motivo}' -> interpolate(str, { motivo: 'expirado' })).
// Chave sem valor correspondente em vars é substituída por string vazia
// (silencioso, não lança erro) — evita "[object Object]" ou {undefined}
// vazando pra UI se algum caller esquecer uma variável.
function interpolate(str, vars) {
  if (!str) return str;
  return str.replace(/\{(\w+)\}/g, (_, key) => (vars && vars[key] !== undefined ? vars[key] : ''));
}

/* ── AO VOLTAR (05/12/2026) ─────────────────────────────────────────────────
   Nenhuma tela relia o banco depois de uma queda de rede, do notebook
   suspenso ou da aba em segundo plano. O tempo real reentra nos canais
   sozinho, mas o que aconteceu no intervalo se perde — a hora da mesa, a
   ficha e a batalha ficavam velhas até o próximo evento. Um vigia só avisa
   ('menestrel:voltei') quando a aba volta depois de 30 s oculta ou quando a
   rede volta; a tela que precisa se registra com aoVoltar(fn) e relê. */
const VOLTA_MIN_OCULTO_MS = 30000;
function instalarVigiaDeVolta(doc, win, agora) {
  const relogio = agora || (() => Date.now());
  let ocultoDesde = null;
  const Evento = win.CustomEvent || (typeof CustomEvent !== 'undefined' ? CustomEvent : null);
  const avisar = () => { if (Evento) win.dispatchEvent(new Evento('menestrel:voltei')); };
  const aoMudar = () => {
    if (doc.hidden) { ocultoDesde = relogio(); return; }
    const voltou = ocultoDesde != null && relogio() - ocultoDesde >= VOLTA_MIN_OCULTO_MS;
    ocultoDesde = null;
    if (voltou) avisar();
  };
  doc.addEventListener('visibilitychange', aoMudar);
  win.addEventListener('online', avisar);
  return () => { doc.removeEventListener('visibilitychange', aoMudar); win.removeEventListener('online', avisar); };
}
// Registra `fn` para rodar a cada volta; devolve quem desfaz (para o cleanup do efeito).
function aoVoltar(fn) {
  const rodar = () => {
    try {
      const r = fn();
      if (r && typeof r.catch === 'function') r.catch((e) => console.error('[voltei]', e));
    } catch (e) { console.error('[voltei]', e); }
  };
  window.addEventListener('menestrel:voltei', rodar);
  return () => window.removeEventListener('menestrel:voltei', rodar);
}
if (typeof document !== 'undefined' && !window.__menestrelVigiaDeVolta) {
  window.__menestrelVigiaDeVolta = instalarVigiaDeVolta(document, window);
}

/* ── O ERRO EM FRASE DE GENTE (05/12/2026) ─────────────────────────────────
   O erro do banco ia cru para a tela ("permission denied for table…",
   "Failed to fetch", "nao_e_sua_vez"). traduzirErro devolve a frase para
   mostrar; o texto original continua indo para o console de quem chama.
     · rede, sessão e permissão têm frase própria;
     · os motivos das RPCs do jogo (códigos como nao_e_sua_vez), também;
     · a DICA do banco (hint) e a mensagem que já é prosa em português passam
       inteiras — foram escritas para o usuário;
     · o resto vira a frase padrão. Nunca o texto técnico. */
const ERROS_CONHECIDOS = [
  [/failed to fetch|networkerror|load failed|network request failed|fetch failed/i,
    'Sem conexão com o servidor. Confira a internet e tente de novo.', 'No connection to the server. Check your internet and try again.'],
  [/jwt expired|invalid jwt|nao_autenticado|not authenticated/i,
    'Sua sessão expirou. Entre de novo para continuar.', 'Your session expired. Sign in again to continue.'],
  [/row-level security|permission denied|sem_permissao|nao_autorizado/i,
    'Você não tem permissão para fazer isso.', 'You do not have permission to do that.'],
  [/duplicate key/i, 'Já existe um registro igual a este.', 'A record like this already exists.'],
  [/statement timeout|canceling statement/i,
    'O servidor demorou demais para responder. Tente de novo.', 'The server took too long to answer. Try again.'],
];
const MOTIVOS_DO_JOGO = {
  nao_e_sua_vez: ['Ainda não é a sua vez.', 'It is not your turn yet.'],
  cortina_aguardando: ['Aguarde o Mestre revelar a vez.', 'Wait for the Game Master to reveal the turn.'],
  batalha_nao_ativa: ['A batalha não está ativa.', 'The battle is not active.'],
  batalha_nao_encontrada: ['Esta batalha não existe mais.', 'This battle no longer exists.'],
  nao_encontrada: ['Esta batalha não existe mais.', 'This battle no longer exists.'],
  nao_participante: ['Seu personagem não está nesta batalha.', 'Your character is not in this battle.'],
  rodada_invalida: ['A rodada mudou. Tente de novo.', 'The round changed. Try again.'],
};
function traduzirErro(err, en) {
  if (!err) return '';
  const bruto = typeof err === 'string' ? err : String(err.message || err.motivo || '');
  const dica = typeof err === 'object' && typeof err.hint === 'string' ? err.hint.trim() : '';
  const motivo = MOTIVOS_DO_JOGO[bruto.trim()];
  if (motivo) return motivo[en ? 1 : 0];
  // A dica do banco é frase escrita para o usuário (com espaço; não um código).
  if (dica && /\s/.test(dica)) return dica;
  const conhecido = ERROS_CONHECIDOS.find(([re]) => re.test(bruto));
  if (conhecido) return conhecido[en ? 2 : 1];
  // Prosa em português (acento ou palavra comum): já é para gente.
  if (/[áàâãéêíóôõúç]/i.test(bruto) && /\s/.test(bruto)) return bruto;
  return en ? 'Something went wrong. Try again.' : 'Não foi possível concluir. Tente de novo.';
}
/* O AVISO DE AÇÃO (05/12/2026): quem desenha é a central de mensagens
   (10-shell), no MESMO cartão das notificações da mesa — um desenho só.
   tipo 'erro' (brasa) ou 'ok'. Sem a central montada (login, primeira
   entrada), não aparece nada: essas telas têm o erro delas na página. */
function avisarNaTela(texto, tipo) {
  if (!texto || typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('menestrel:aviso-local', { detail: { texto: String(texto), tipo: tipo === 'ok' ? 'ok' : 'erro' } }));
}
/* O ENDEREÇO DA TELA (05/12/2026): a página e a folha do menu vão para a URL
   (?pagina=…&folha=…) — o Voltar do navegador volta de tela em vez de sair do
   app, e o link de uma página pode ser mandado. Os outros parâmetros e a
   âncora ficam como estavam. */
function telaDaUrl(search) {
  let p;
  try { p = new URLSearchParams(search || ''); } catch (e) { return { pagina: '', folha: '' }; }
  return { pagina: p.get('pagina') || '', folha: p.get('folha') || '' };
}
function urlDaTela(href, pagina, folha) {
  const u = new URL(href, 'https://menestrel.local');
  if (pagina) u.searchParams.set('pagina', pagina); else u.searchParams.delete('pagina');
  if (pagina && folha) u.searchParams.set('folha', folha); else u.searchParams.delete('folha');
  return u.pathname + u.search + u.hash;
}

Object.assign(window, { interpolate, instalarVigiaDeVolta, aoVoltar, traduzirErro, avisarNaTela, telaDaUrl, urlDaTela });

// ── corCondicao / COND_LIMITE ─────────────────────────────────────────────
// Sistema de condições (Saúde, Sono, Hidratação, Alimentação, Temperatura,
// Sobriedade, Sanidade, Reputação) migrou de escala 0–100 (100 = pleno) pra
// escala bidirecional -COND_LIMITE..+COND_LIMITE com 0 = neutro. Cor é só
// pelo SINAL do valor — não por nível/percentual: negativo vermelho,
// positivo verde, zero neutro (tom aço já usado em FICHA_VIT_COLORS.ar,
// pra combinar com a paleta "Pedra & Bronze"). Compartilhado entre
// 11-ficha/ficha.jsx e 12-batalha/batalha.jsx pra nunca divergir a cor de
// uma condição entre as duas telas.
/* ESCALA NOVA (27/09/2026): "Agora as barras vão de 0 a 100. 0 é o mundo
   ideal e 100 é o pior cenário. Todas as barras de vitalidade são roxas."
   COND_LIMITE é o TETO (100). A Temperatura é a única com sinal: −100 (frio)
   a +100 (calor); a ficha a desenha como duas barras (Frio e Calor). */
const COND_LIMITE = 100;
const COND_ROXO = '#8E5BD6';
function corCondicao() {
  return COND_ROXO;
}

Object.assign(window, { corCondicao, COND_LIMITE, COND_ROXO });
/* ============================================================
   QuantidadeStepper — O seletor de quantidade do sistema
   ============================================================
   "O seletor de quantidade padrão do nosso sistema é o que está sendo usado na
    hora de clicar em uma barra de ef, eh, etc. Por isso, onde houver seletor de
    quantidade, use esse design. Seja para selecionar quantidade de itens,
    status, loja." (usuário, 17/09/2026)

   Havia CINCO desenhos diferentes para a mesma pergunta — "quantos?":

     1. .fp-pop-stepper, do BarEditPopover (11-ficha) — este, o eleito;
     2. .qty-stepper-pill, do QuantityStepper (12-batalha), copiado tal e qual
        em 13-diario — quase igual ao primeiro, com borda e 8px mais baixo;
     3. um pill de estilo inline dentro do modal de quantidade do inventário,
        com uma fileira de chips de atalho por baixo;
     4. a loja, que não era stepper: dois botões com uma BARRA arrastável no
        meio, como um controle de volume;
     5. o modal de status, que era um <input type="number"> nu.

   Cinco perguntas iguais com cinco respostas diferentes. Agora é um componente
   só, aqui na fase 01 — que carrega antes de todas as outras, então ninguém
   precisa copiá-lo de novo para usá-lo.

   `centro` permite o texto do meio: a ficha mostra "12 / 18", o inventário
   "3 de 5", o modal de status só o número. Quando não vem, mostra o valor.

   `propsMenos`/`propsMais` vão para os botões: o assistente de personagem
   pendura neles o tooltip de "Pontos insuficientes" (22/10/2026).
   ============================================================ */
function QuantidadeStepper({
  value, onChange, min = 0, max = Infinity, step = 1,
  centro, disabled, label, className, propsMenos, propsMais,
  /* O resto vai para a raiz (28/10/2026): quem usa o stepper às vezes precisa
     marcar a peça por fora — `data-bonus` na Sagração, que é por onde os
     testes a encontram. Sem isso, cada caso desses voltava a desenhar o
     stepper à mão, e marcação à mão é o que faz dois seletores divergirem. */
  ...resto
}) {
  const v = Number(value) || 0;
  const podeDec = !disabled && v > min;
  const podeInc = !disabled && v < max;
  const ir = (alvo) => onChange(Math.max(min, Math.min(max, alvo)));
  return (
    <div className={'fp-pop-stepper' + (className ? ' ' + className : '')}
      role="group" aria-label={label || undefined} {...resto}>
      <button type="button" className="fp-step-btn" disabled={!podeDec}
        /* onMouseDown/preventDefault: sem isto o clique tira o foco do campo
           que abriu o stepper e alguns popovers se fechavam sozinhos. */
        onMouseDown={(e) => e.preventDefault()} onClick={() => ir(v - step)} aria-label="-" {...propsMenos}>
        <i className="ti ti-minus" aria-hidden="true" />
      </button>
      <span className="fp-pop-stepper-label">{centro == null ? v : centro}</span>
      <button type="button" className="fp-step-btn" disabled={!podeInc}
        onMouseDown={(e) => e.preventDefault()} onClick={() => ir(v + step)} aria-label="+" {...propsMais}>
        <i className="ti ti-plus" aria-hidden="true" />
      </button>
    </div>
  );
}

Object.assign(window, { QuantidadeStepper });

/* primeiroNome — o nome no LOG DA MESA (27/09/2026): "No nome, identifique
   sempre com o primeiro nome, mesmo para criaturas." "Lirael Vel'Thalas" →
   "Lirael"; "Lobo Adulto" → "Lobo". */
function primeiroNome(nome) {
  const n = String(nome == null ? '' : nome).trim();
  const partes = n.split(/\s+/);
  const primeiro = partes[0] || n;
  // O número do bando fica ("Lobo Adulto 2" → "Lobo 2"), senão dois lobos
  // viram o mesmo "Lobo" no log.
  const ultimo = partes[partes.length - 1];
  return partes.length > 1 && /^\d+$/.test(ultimo) ? `${primeiro} ${ultimo}` : primeiro;
}
Object.assign(window, { primeiroNome });

/* O BALÃO NUNCA SAI DA TELA (06/12/2026, usuário: "Cuidado para os tooltips
   no modo celular não ficarem cortados"). Há seis balões .mn-tip no app
   (helpers, inventário, batalha, bestiário, diário, mapa), cada um com a sua
   conta de posição; em vez de seis remendos, um vigia só: quando um balão
   aparece ou muda, mede e, se passou da borda, desliza para dentro pela
   propriedade `translate` (que soma ao `transform` do flip sem brigar com
   ele). A seta continua sobre a âncora por --tip-guarda-dx. */
const BALAO_MARGEM = 8;
function guardarBalao(el) {
  if (!el || !el.isConnected) return;
  const antesX = Number(el.dataset.guardaDx) || 0;
  const antesY = Number(el.dataset.guardaDy) || 0;
  const b = el.getBoundingClientRect();
  if (!b.width) return;
  const vw = window.innerWidth || document.documentElement.clientWidth;
  const vh = window.innerHeight || document.documentElement.clientHeight;
  const esq = b.left - antesX, dir = b.right - antesX, topo = b.top - antesY, pe = b.bottom - antesY;
  let dx = 0, dy = 0;
  if (esq < BALAO_MARGEM) dx = BALAO_MARGEM - esq;
  else if (dir > vw - BALAO_MARGEM) dx = Math.max(BALAO_MARGEM - esq, (vw - BALAO_MARGEM) - dir);
  if (topo < BALAO_MARGEM) dy = BALAO_MARGEM - topo;
  else if (pe > vh - BALAO_MARGEM) dy = Math.max(BALAO_MARGEM - topo, (vh - BALAO_MARGEM) - pe);
  dx = Math.round(dx); dy = Math.round(dy);
  if (dx === antesX && dy === antesY) return;
  el.dataset.guardaDx = String(dx);
  el.dataset.guardaDy = String(dy);
  el.style.setProperty('--tip-guarda-dx', dx + 'px');
  el.style.translate = dx || dy ? `${dx}px ${dy}px` : '';
  // Deslocado na vertical, a seta apontaria para o lugar errado: some.
  if (dy) el.setAttribute('data-tip-sem-seta', ''); else el.removeAttribute('data-tip-sem-seta');
}
function instalarGuardaDeBaloes() {
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined' || window.__guardaDeBaloes) return;
  window.__guardaDeBaloes = true;
  const SEL = '.mn-tip, .fp-item-tip';
  const pendentes = new Set();
  let agendado = false;
  const rodar = () => { agendado = false; pendentes.forEach(guardarBalao); pendentes.clear(); };
  const marcar = (el) => { pendentes.add(el); if (!agendado) { agendado = true; requestAnimationFrame(rodar); } };
  const obs = new MutationObserver((lista) => {
    for (const m of lista) {
      if (m.type === 'attributes') {
        if (m.target.matches && m.target.matches(SEL)) marcar(m.target);
        continue;
      }
      m.addedNodes.forEach((n) => {
        if (n.nodeType !== 1) return;
        if (n.matches(SEL)) marcar(n);
        n.querySelectorAll && n.querySelectorAll(SEL).forEach(marcar);
      });
    }
  });
  const ligar = () => obs.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'data-tip-flip', 'class'] });
  if (document.body) ligar(); else document.addEventListener('DOMContentLoaded', ligar, { once: true });
}
instalarGuardaDeBaloes();
Object.assign(window, { guardarBalao, instalarGuardaDeBaloes });
