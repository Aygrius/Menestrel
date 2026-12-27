/* ============================================================
   A LOJA DO MESTRE — lojas por cidade e propostas de venda
   (23/10/2026, aprovado na prévia: "Ficou ótimo, pode aplicar.")
   ============================================================
   - É UMA JANELA desde 23/12/2026 (usuário: 'A página "loja mesa" precisa de
     uma reformulação, para ser também um modal para o mestre controlar os itens
     da loja.'), nos tamanhos do Inventário e da Loja do personagem. Abre por
     cima do mapa, no botão Loja da cidade (10-shell, `lojaDoMestre`).
   - Uma loja por cidade: historias.estoque_loja.comercios[] ganha `lugar`
     (o nome da cidade/local). A Loja do jogador mostra só a loja da cidade
     onde a mesa está (get_loja_pj) — desde 28/10/2026 a loja SEM cidade não
     aparece mais em lugar nenhum, a pedido do usuário.
   - Toda cidade e todo reino do catálogo têm loja FIXA, criada vazia ao
     abrir o Estoque e sem botão de excluir (30/10/2026). O "+" que criava
     loja escolhendo a cidade saiu junto, e o "Refazer estoque pela
     economia" também (30/10/2026): o Mestre monta cada loja à mão.
   - Computador: fileiras de dez, cada casa só a pintura com a quantidade no
     centro (nome e preço no balão, 27/12/2026), e à direita as Propostas e o
     item escolhido. Tablet e celular: uma seção por fileira, e o item abre
     numa janela por cima.
   - Propostas: as vendas propostas pelos jogadores (anuncios_loja com status
     'proposta'/'contraproposta'). Aceitar paga o jogador e põe o item no
     estoque da loja escolhida pelo preço de tabela (RPC
     responder_proposta_venda); Contrapropor manda outro valor; Recusar
     devolve o item.
   - As mudanças ficam na tela até o Salvar do topo (27/12/2026); ele relê o
     estoque do banco, refaz as mudanças em cima e grava uma vez — assim uma
     proposta aceita no meio da edição não é apagada por uma cópia velha.

   Depende de: supabaseClient, fetchCatalogoCompleto (01-core),
   invItemIcon/MoedaPills/CampoPreco (07-inventario, no window),
   migrarEstoqueLoja (06-historias/historias.jsx), ModalShell (10-shell).
   Exporta (window): LojaDoMestre, EstoqueMestreView, ajustarEstoque
   ============================================================ */

function estNovoId() {
  return Date.now().toString() + '-' + Math.random().toString(36).slice(2, 8);
}
const estSemAcento = (v) => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/* ── AS LOJAS FIXAS (30/10/2026) — regras puras ───────────────────────────
   "Crie uma 'loja' para cada cidade e reino cadastrados no sistema, essas
   lojas são fixas e não podem ser excluídas." (usuário)

   lugaresComLoja: os nomes de cidades e reinos, sem repetir (uma cidade e
     um reino com o mesmo nome dividem a loja — o local da mesa é texto, e a
     Loja do jogador não teria como separar as duas) e em ordem alfabética.
   lojasQueFaltam: os lugares que ainda não têm loja. Compara sem acento e
     sem caixa, como o "+" fazia — "Saravossa" e "saravossa" são a mesma.
   lojaEhFixa: a loja de um desses lugares. */
function lugaresComLoja(cidades, reinos) {
  const vistos = new Set();
  const nomes = [];
  [...(cidades || []), ...(reinos || [])].forEach((l) => {
    const nome = String((l && l.nome) || '').trim();
    const chave = estSemAcento(nome);
    if (!nome || vistos.has(chave)) return;
    vistos.add(chave);
    nomes.push(nome);
  });
  return nomes.sort((a, b) => a.localeCompare(b, 'pt-BR'));
}
function lojasQueFaltam(comercios, lugares) {
  const tem = new Set((comercios || []).map((c) => estSemAcento(c.lugar || c.nome)));
  return (lugares || []).filter((n) => !tem.has(estSemAcento(n)));
}
function lojaEhFixa(loja, lugares) {
  if (!loja) return false;
  const chave = estSemAcento(loja.lugar || loja.nome);
  return !!chave && (lugares || []).some((n) => estSemAcento(n) === chave);
}

/* ── A QUANTIDADE SE DIGITA (29/10/2026) ────────────────────────────────────
   "Eu quero mudar a quantidade do item na loja como eu mudo o preço, além dos
   botões + e -, eu posso digitar o número manualmente." (usuário)

   O número do meio do stepper vira campo, como no CampoPreco
   (07-inventario/inventario.jsx). Diferença: o preço grava a cada tecla, e
   aqui cada gravação relê e regrava a loja inteira — então o número só vale
   ao sair do campo ou no Enter. Esc desiste. Vazio ou "∞" = ilimitado, o
   mesmo degrau abaixo do zero que o "−" já alcança. */
function EstoqueDigitavel({ estoque, disabled, label, onConfirmar }) {
  const atual = estoque == null ? '∞' : String(estoque);
  const [texto, setTexto] = React.useState(null);   // null = mostra o gravado
  // O Esc desiste ANTES do blur, e o blur ainda enxerga o texto da renderização.
  const desistiu = React.useRef(false);
  const confirmar = () => {
    if (desistiu.current) { desistiu.current = false; setTexto(null); return; }
    if (texto == null) return;
    const t = texto.trim();
    setTexto(null);
    if (t === atual) return;
    if (t === '' || t === '∞') { onConfirmar(null); return; }
    const n = parseInt(t, 10);
    if (Number.isFinite(n) && n >= 0) onConfirmar(n);
  };
  return (
    <input className="campo-preco-input" type="text" inputMode="numeric" aria-label={label}
      value={texto == null ? atual : texto} disabled={disabled}
      onFocus={(e) => { setTexto(atual === '∞' ? '' : atual); e.target.select(); }}
      onChange={(e) => setTexto(e.target.value.replace(/[^\d∞]/g, ''))}
      onBlur={confirmar}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
        if (e.key === 'Escape') { e.stopPropagation(); desistiu.current = true; e.currentTarget.blur(); }
      }} />
  );
}

/* ── FILEIRAS DE DEZ, ABERTAS OU FECHADAS (29/10/2026) ──────────────────────
   "A cada 10 slots de uma loja, eu tenho como abrir ou fechar a loja. Por
   exemplo, do item 1 ao item 10 eu posso abrir para os personagens comprar, e
   fechar do item 11 ao 60. Cada divisão dessa deve ter uma etiqueta informando
   se está aberta ou fechada para compra." (usuário)

   A grade do estoque tem 10 colunas, então a divisão já existia no olho: é a
   FILEIRA. Itens 1–10 são a fileira 0, 11–20 a fileira 1, e assim por diante.
   O estado mora no comércio, em `fileiras` — um booleano por fileira. Ausente
   ou `true` é ABERTA, que é como toda loja se comportou até hoje; só `false`
   fecha, e por isso nenhuma loja antiga muda de comportamento.

   A fileira de um item é a POSIÇÃO DELE em `itens`, não a casa onde ele aparece
   na tela: a busca reordena a grade, e uma etiqueta sobre a grade reordenada
   mentiria. Por isso a grade sem busca é a ordem crua de `itens` (item cujo
   slug saiu do catálogo guarda a casa dele, em vez de empurrar a fileira dos
   outros) e as etiquetas só aparecem com a busca vazia.

   Quem fecha de verdade é o servidor: `estoque_loja_flat` deixa de achatar o
   item da fileira fechada, e `comprar_item` procura a entrada justamente nesse
   achatado — então o item desaparece do balcão E não pode ser comprado por
   quem souber o entryId (scripts/sql/fileiras-e-conteudo-da-loja-2026-10-29.sql). */
const EST_POR_FILEIRA = 10;
function estFileiraDoIndice(i) {
  return Math.floor(Math.max(0, Number(i) || 0) / EST_POR_FILEIRA);
}

/* ── A CASA DO ITEM NA LOJA (29/10/2026) ────────────────────────────────────
   "Eu preciso ter permissão para mudar o item de casa na loja, para dizer em
   qual linha ele está." (usuário)

   Até aqui a casa era a POSIÇÃO no array `itens`: mexer num item empurrava
   todos os seguintes, e com fileira que abre e fecha isso é grave — mover uma
   peça mudaria de fileira todas as outras depois dela, mudando em silêncio o
   que está à venda. Agora a casa é uma PROPRIEDADE do item (`casa`), o mesmo
   vocabulário do Inventário (`posicionarCasas`, `onMoverCasa` em
   07-inventario/inventario.jsx), e a grade é esparsa: buraco é buraco.

   Mover TROCA com quem estiver na casa de destino. Trocar mexe em dois itens e
   só neles — nenhuma outra peça muda de fileira pelo caminho.

   Item sem `casa` é dado antigo: vale a posição no array, que é exatamente o
   que o servidor usa como reserva (COALESCE(casa, ord-1) no
   estoque_loja_flat). Para os dois nunca divergirem, toda gravação que mexe
   nos itens passa por estComCasas e carimba a casa de quem não tem — depois do
   primeiro clique do Mestre, não sobra item sem casa. */
function estCasaDoItem(it, i) {
  const c = it && it.casa;
  return Number.isInteger(c) && c >= 0 ? c : i;
}
function estComCasas(comercio) {
  const itens = (comercio && comercio.itens) || [];
  if (itens.every((it) => Number.isInteger(it && it.casa))) return comercio;
  const usadas = new Set(itens.filter((it) => Number.isInteger(it && it.casa)).map((it) => it.casa));
  let vaga = 0;
  const novos = itens.map((it) => {
    if (Number.isInteger(it && it.casa)) return it;
    while (usadas.has(vaga)) vaga += 1;
    usadas.add(vaga);
    return { ...it, casa: vaga };
  });
  return { ...comercio, itens: novos };
}
function estMoverCasa(comercio, entryId, destino) {
  const c = estComCasas(comercio);
  const origem = (c.itens || []).find((it) => it.entryId === entryId);
  if (!origem || origem.casa === destino) return c;
  const ocupante = (c.itens || []).find((it) => it.casa === destino && it.entryId !== entryId);
  const de = origem.casa;
  return {
    ...c,
    itens: c.itens.map((it) => {
      if (it.entryId === entryId) return { ...it, casa: destino };
      if (ocupante && it.entryId === ocupante.entryId) return { ...it, casa: de };
      return it;
    }),
  };
}
function estFileiraAberta(comercio, f) {
  const flags = (comercio && Array.isArray(comercio.fileiras)) ? comercio.fileiras : [];
  return flags[f] !== false;
}
function estComFileira(comercio, f, aberta) {
  const flags = (comercio && Array.isArray(comercio.fileiras)) ? comercio.fileiras.slice() : [];
  while (flags.length <= f) flags.push(true);
  flags[f] = !!aberta;
  return { ...comercio, fileiras: flags };
}

/* O tamanho das casas, para as fileiras caberem sem rolar. Pura. As medidas
   fixas são as do index.css (.lojam-*): lados 18+18, bordas 14+14, a língueta
   com o vão (38) e vãos de 6. A casa é só a pintura desde 27/12/2026 (TEXTO 0):
   o nome e o preço moram no balão, como no Inventário. */
const GRADE_LOJA = { LADO: 36, BORDA: 28, LINGUETA: 38, VAO: 6, VAO_LINHA: 6, TEXTO: 0, BARRA: 12, PINTURA: [48, 132], ROLANDO: 64 };
function ajustarEstoque({ largura, altura, linhas }) {
  const G = GRADE_LOJA, n = Math.max(1, linhas);
  const casaEm = (l) => Math.floor((l - G.LADO - G.LINGUETA - (EST_POR_FILEIRA - 1) * G.VAO) / EST_POR_FILEIRA);
  const casa = casaEm(largura);
  const pintura = Math.floor(Math.min(casa, (altura - G.BORDA - (n - 1) * G.VAO_LINHA) / n - G.TEXTO, G.PINTURA[1]));
  if (pintura >= G.PINTURA[0]) return { casa, pintura, rola: false };
  const estreita = casaEm(largura - G.BARRA);
  return { casa: estreita, pintura: Math.min(estreita, G.ROLANDO), rola: true };
}

// O tablet e o celular (até 899px) não têm largura para dez por fileira.
function useTelaPequena() {
  const consulta = '(max-width: 899px)';
  const ler = () => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(consulta).matches;
  const [sim, setSim] = useState(ler);
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia(consulta), mudar = () => setSim(mq.matches);
    mudar();
    if (mq.addEventListener) mq.addEventListener('change', mudar);
    return () => { if (mq.removeEventListener) mq.removeEventListener('change', mudar); };
  }, []);
  return sim;
}

const tituloDaLojaM = (en) => <><i className="ti ti-building-store det-title-ic" aria-hidden="true" /> {en ? 'Shop' : 'Loja'}</>;

/* Quem o shell monta: busca a mesa e abre a janela. */
function LojaDoMestre({ historiaId, lang, onClose }) {
  const { ModalShell } = window;
  const en = lang === 'en';
  const invalidar = window.useInvalidar();
  const [historia, setHistoria] = useState(null);
  const [erro, setErro] = useState(null);
  useEffect(() => {
    let vivo = true;
    (async () => {
      const { data, error } = await supabaseClient.from('historias')
        .select('id, estoque_loja, data_jogo_atual').eq('id', historiaId).maybeSingle();
      if (!vivo) return;
      if (error || !data) setErro((error && error.message) || (en ? 'Table not found.' : 'Mesa não encontrada.'));
      else setHistoria(data);
    })();
    return () => { vivo = false; };
  }, [historiaId]);
  if (historia) {
    return <EstoqueMestreView historia={historia} lang={lang} onClose={onClose} onChanged={() => invalidar(['historias'])} />;
  }
  return (
    <ModalShell title={tituloDaLojaM(en)} lang={lang} size="lg" extraClass="modal-loja-mestre" onClose={onClose}>
      {erro ? <div className="err-msg lojam-erro">{erro}</div>
        : <p className="lojam-vazio">{en ? 'Loading…' : 'Carregando…'}</p>}
    </ModalShell>
  );
}

function EstoqueMestreView({ historia, lang, onChanged, onClose = null }) {
  const { ModalShell } = window;
  const en = lang === 'en';
  const pequena = useTelaPequena();
  const emLinhas = (window.useEmLinhasNoCelular || (() => false))();   // até 768px: a loja em linhas, com o nome escrito
  const { Input } = (typeof UI !== 'undefined' ? UI : {});
  const migrar = window.migrarEstoqueLoja || ((x) => x || { comercios: [] });
  const icone = (cat) => (window.invItemIcon ? window.invItemIcon(cat) : 'ti-box');
  const Moedas = window.MoedaPills || (() => null);
  const CampoPreco = window.CampoPreco || null;
  /* O MESMO SELETOR DE NÚMERO DO RESTO DO SISTEMA (28/10/2026) ────────────
     "A pílula de preço da loja não está igual a pílula de quantidade, e é a
     quarta vez que eu digo isso." (usuário)

     As três vezes anteriores eu comparei o preço com o seletor de quantidade
     da COMPRA — o do jogador —, e ali eles já batiam. A quantidade que o
     usuário tem na frente é esta, a do painel do Mestre, e ela nunca foi o
     seletor do sistema: era `.estoque-step`, escrita à mão, 32px de altura,
     botões quadrados de 24px com "−" e "+" datilografados e sem fundo. Ao
     lado da pílula de 40px do preço, duas peças de famílias diferentes.

     Agora é o QuantidadeStepper, como na compra, na ficha e na Sagração. */
  const Stepper = window.QuantidadeStepper || null;
  // O dropdown único do sistema (01-core/select-pill.jsx), carregado antes daqui.
  const SelectPill = (typeof window !== 'undefined' && window.SelectPill) || null;
  const porExtenso = (l) => (window.precoPorExtenso ? window.precoPorExtenso(l, lang, en ? 'Free' : 'Grátis') : String(l));
  /* As regras do pacote vêm de 01-core/inventario-helpers.jsx (carregado
     antes daqui, ver main.tsx) — as MESMAS que o balcão do jogador usa, para
     o preço na vitrine ser o preço que o servidor cobra. */
  const ehCont = window.ehContainer || (() => false);
  const gruposAceitos = window.tiposAceitos || (() => []);
  const doConteudo = window.conteudoDaEntrada || (() => []);
  const valorConteudo = window.valorDoConteudo || (() => 0);
  const ocupaConteudo = window.ocupaDoConteudo || (() => 0);
  const precoEntrada = window.precoDaEntrada
    || ((e, c) => (e && e.preco_latao_override != null ? Number(e.preco_latao_override) : Number((c && c.valor_latao) || 0)));

  const [est, setEst] = useState(() => migrar(historia.estoque_loja));
  const [catalogo, setCatalogo] = useState(null);
  const [lojaId, setLojaId] = useState(null);
  const [busca, setBusca] = useState('');
  const [dentroBusca, setDentroBusca] = useState('');   // busca do "Dentro" (29/10/2026)
  /* entryId do item que está esperando uma casa nova. O gesto é PEGAR E SOLTAR
     por clique, não arraste: a tela já é toda de clique (escolher a casa abre o
     painel), e a mesa também roda em tablet, onde arraste HTML5 não existe e o
     arraste por pointer-events do Inventário custaria uma segunda máquina de
     estado aqui. Clicar no item e depois na casa diz a mesma coisa em dois
     toques, e Esc desiste. */
  const [movendo, setMovendo] = useState(null);
  /* O balão do sistema, não o do navegador: a língueta é só um ícone, e a
     frase inteira ("Itens 11–20: fechada para compra…") mora no tooltip. O
     `title` do HTML é banido no projeto desde 08/09/2026 — o navegador o
     desenha com a cara dele e nenhum CSS nosso alcança (tooltip-padrao.test.js). */
  const [tip, abrirTip, fecharTip, manterTip] = useTooltip(60);
  const [sel, setSel] = useState(null);             // { tipo: 'entrada'|'catalogo', id }
  /* O LEQUE NO ESTOQUE (30/10/2026, usuário: "Porque o leque não está lá
     para o mestre?"). Clicar na casa mostra o item no painel E abre o leque
     com as ações — que saíram do painel, onde ficam só os campos.
     { tipo, id, ancora } */
  const [lequeEst, setLequeEst] = useState(null);
  const [propostas, setPropostas] = useState(null);
  const [erro, setErro] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [propSel, setPropSel] = useState(null);       // id da proposta aberta no painel (04/11/2026)
  const [contra, setContra] = useState({});         // id -> latão da contraproposta
  const [destino, setDestino] = useState({});       // id -> comercio id
  const [lugares, setLugares] = useState(null);    // cidades e reinos que ganham loja (sem ruína)
  const [lugaresFixos, setLugaresFixos] = useState(null); // todos, ruína incluída: a loja deles não se exclui
  // A área da grade, medida: dela sai o tamanho das casas.
  const areaRef = React.useRef(null);
  const [area, setArea] = useState({ l: 1260, a: 940 });
  React.useLayoutEffect(() => {
    const el = areaRef.current;
    if (!el) return undefined;
    const medir = () => {
      if (!el.clientHeight) return;
      setArea((x) => (x.l === el.offsetWidth && x.a === el.clientHeight ? x : { l: el.offsetWidth, a: el.clientHeight }));
    };
    medir();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pequena, catalogo === null, !!est.comercios.length]);

  // catálogo inteiro
  useEffect(() => {
    let vivo = true;
    (async () => {
      const { data } = await fetchCatalogoCompleto();
      if (vivo) setCatalogo(data || []);
    })();
    return () => { vivo = false; };
  }, []);
  const catBySlug = useMemo(() => {
    const m = {}; (catalogo || []).forEach((c) => { m[c.slug] = c; }); return m;
  }, [catalogo]);
  // Trocar de casa fecha a busca do "Dentro": ela é daquele item, não da tela.
  useEffect(() => { setDentroBusca(''); }, [sel && sel.id]);
  // Esc desiste da mudança de casa (e só dela: o painel segue aberto).
  useEffect(() => {
    if (!movendo) return undefined;
    const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); setMovendo(null); } };
    window.addEventListener('keydown', esc, true);
    return () => window.removeEventListener('keydown', esc, true);
  }, [movendo]);

  /* ── A CIDADE DA LOJA NOVA (29/10/2026, pedido do usuário) ──────────────
     "Ao criar uma loja nova, eu devo selecionar qual cidade aquela loja
     pertence. Não precisa de botão 'lojas das cidades'."

     O "+" era um campo de texto, e a cidade digitada só valia se batesse
     letra a letra com o local da mesa — um acento a menos e a loja nunca
     aparecia para os jogadores. Agora a cidade vem do CATÁLOGO, a mesma
     tabela de onde sai o local da mesa.

     O filtro por dono é o do seletor de lugares do shell: o mundo
     (historia_id nulo) mais as aventuras deste Mestre. Sem ele, a RLS deixa
     ler cidade de Mestre alheio. Ruína (população zero) não entra: não tem
     quem venda. */
  /* ── TODA CIDADE E TODO REINO TÊM LOJA, FIXA (30/10/2026) ───────────────
     "Crie uma 'loja' para cada cidade e reino cadastrados no sistema, essas
     lojas são fixas e não podem ser excluídas." (usuário)

     O "+" que criava loja escolhendo a cidade saiu: ao abrir o Estoque, as
     que faltam nascem sozinhas, VAZIAS (decisão do usuário — o Mestre enche
     à mão). Reino entra porque o local
     da mesa também pode ser um reino, e a Loja do jogador é a do local
     (get_loja_pj compara o `lugar` com ele).

     "Fixa" não é campo gravado: é a loja cujo lugar é uma cidade ou reino do
     catálogo (lojaEhFixa). Se a cidade sair do catálogo, a loja dela deixa de
     ser fixa e pode ser excluída — e loja sem cidade continua excluível.

     RUÍNA NÃO GANHA LOJA, MAS A QUE JÁ TEM NÃO SE EXCLUI (31/10/2026,
     usuário: "Lojas de cidades e reinos não podem ser excluídas, vejo que a
     loja Deiamon tem a exclusão habilitada"). Deiamon é ruína (população 0):
     o filtro de ruína servia para não CRIAR loja, e acabava tirando a loja
     que já existia da lista das fixas. Agora são duas listas — `lugares`
     cria, `lugaresFixos` (toda cidade e todo reino) protege. */
  useEffect(() => {
    let vivo = true;
    (async () => {
      let meus = [historia.id];
      try {
        const { data: au } = await supabaseClient.auth.getUser();
        const uid = au && au.user && au.user.id;
        if (uid) {
          const { data: hs } = await supabaseClient.from('historias').select('id').eq('mestre_id', uid);
          (hs || []).forEach((h) => { if (!meus.includes(h.id)) meus.push(h.id); });
        }
      } catch (_) { /* sem sessão: fica só esta aventura */ }
      const filtro = `historia_id.is.null,historia_id.in.(${meus.join(',')})`;
      const [{ data: cids }, { data: reis }] = await Promise.all([
        supabaseClient.from('cidades').select('nome, populacao').or(filtro),
        supabaseClient.from('reinos').select('nome').or(filtro),
      ]);
      if (!vivo) return;
      const temLoja = (c) => !(c.populacao != null && Number(c.populacao) === 0);
      setLugares(lugaresComLoja((cids || []).filter(temLoja), reis || []));
      setLugaresFixos(lugaresComLoja(cids || [], reis || []));
    })();
    return () => { vivo = false; };
  }, [historia.id]);

  /* As que faltam nascem uma vez por abertura. `alterar` relê o banco antes
     de gravar, e a conta se refaz LÁ DENTRO, sobre o estoque relido: duas
     telas abertas ao mesmo tempo não criam a mesma loja duas vezes. */
  const criouLojas = React.useRef(false);
  useEffect(() => {
    if (!lugares || criouLojas.current) return;
    if (!lojasQueFaltam(est && est.comercios, lugares).length) return;
    criouLojas.current = true;
    /* `global: true` (30/10/2026, usuário: "A loja fixa das cidades e reinos
       são globais [...] apenas na conta do mestre"). O banco sincroniza a loja
       global entre as mesas do mesmo Mestre e a recém-criada nasce com o
       estoque das outras (_menestrel_lojas_globais) — por isso o `itens: []`
       daqui não apaga nada. Loja nova feita na mesa não leva a marca. */
    gravar([(x) => ({
      ...x,
      comercios: [...x.comercios, ...lojasQueFaltam(x.comercios, lugares)
        .map((nome) => ({ id: estNovoId(), nome, lugar: nome, ativo: true, global: true, itens: [] }))],
    })]).then((payload) => { if (payload) { setEst(refazer(payload)); if (onChanged) onChanged(); } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lugares]);

  const comercios = (est && est.comercios) || [];
  /* A LOJA DE ONDE A AVENTURA ESTÁ PRIMEIRO (08/11/2026, usuário: "Ao clicar na
     loja (mestre), deve mostrar sempre primeiro a loja de onde a aventura está
     como padrão"). O local da mesa (data_jogo_atual.local) casa com o lugar da
     loja sem acento; sem loja ali, a primeira, como antes. */
  const localDaMesa = estSemAcento((historia && historia.data_jogo_atual && historia.data_jogo_atual.local) || '');
  /* A LOJA SAIU DO TRILHO DA MESA E FOI PARA O MAPA (15/11/2026, usuário: "O
     botão 'loja' ... agora ele só deve aparecer no mapa ao clicar na cidade").
     O mapa deixa o nome da cidade em window.__mnLojaPedida antes de abrir esta
     página; a loja dela vem antes da de onde a mesa está. Lido uma vez. */
  const [pedida] = useState(() => { const n = window.__mnLojaPedida || ''; window.__mnLojaPedida = null; return estSemAcento(n); });
  const lojaPedida = pedida ? comercios.find((c) => estSemAcento(c.lugar || c.nome) === pedida) || null : null;
  const lojaDaMesa = lojaPedida || (localDaMesa ? comercios.find((c) => estSemAcento(c.lugar || c.nome) === localDaMesa) || null : null);
  const loja = comercios.find((c) => c.id === lojaId) || lojaDaMesa || comercios[0] || null;
  useEffect(() => {
    if (!lojaId && (lojaDaMesa || comercios[0])) setLojaId((lojaDaMesa || comercios[0]).id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comercios.length, lojaDaMesa && lojaDaMesa.id]);

  // propostas
  const carregarPropostas = React.useCallback(async () => {
    const { data } = await supabaseClient.from('anuncios_loja')
      .select('id, status, lugar, slug, item, item_nome, quantidade, preco_latao, preco_contra, vendedor_nome, created_at')
      .eq('historia_id', historia.id).in('status', ['proposta', 'contraproposta'])
      .order('created_at', { ascending: true });
    setPropostas(data || []);
  }, [historia.id]);
  useEffect(() => { carregarPropostas(); }, [carregarPropostas]);

  /* ── SALVAR É UM BOTÃO (27/12/2026) ──────────────────────────────────────
     Usuário: 'Coloque um botão no topo ao lado de "buscar" para salvar os itens
     da loja, ou seja, não terá salvamento a cada alteração.' Cada clique lia e
     regravava o estoque inteiro da mesa.

     Agora `alterar` só muda a cópia da tela e guarda a mudança numa fila; o
     Salvar relê o estoque do banco, refaz a fila em cima dele e grava UMA vez.
     Refazer sobre o relido é o que a gravação a cada clique garantia: a compra
     de um jogador ou uma proposta aceita no meio da edição não é apagada por
     uma cópia velha. Fechar a janela com mudança pendente salva antes. */
  const copiar = (e) => ({ ...e, comercios: ((e && e.comercios) || []).map((c) => ({ ...c, itens: [...(c.itens || [])] })) });
  const fila = React.useRef([]);
  const [porSalvar, setPorSalvar] = useState(0);
  const refazer = (base) => fila.current.reduce((e, muda) => muda(copiar(e)), base);
  const gravar = async (mudas) => {
    setOcupado(true); setErro(null);
    const { data, error } = await supabaseClient.from('historias').select('estoque_loja').eq('id', historia.id).maybeSingle();
    if (error) { setOcupado(false); setErro(error.message); return false; }
    const novo = mudas.reduce((e, muda) => muda(copiar(e)), migrar(data && data.estoque_loja));
    const payload = { ...novo, editando_em: null };
    const { error: e2 } = await supabaseClient.from('historias').update({ estoque_loja: payload }).eq('id', historia.id);
    setOcupado(false);
    if (e2) { setErro(e2.message); return false; }
    return payload;
  };
  const alterar = async (muda) => {
    setErro(null);
    fila.current = [...fila.current, muda];
    setPorSalvar(fila.current.length);
    setEst((e) => muda(copiar(e)));
    return true;
  };
  const salvar = async () => {
    if (!fila.current.length) return true;
    const mudas = fila.current;
    const payload = await gravar(mudas);
    if (!payload) return false;
    fila.current = fila.current.slice(mudas.length);
    setPorSalvar(fila.current.length);
    setEst(refazer(payload));
    if (onChanged) onChanged();
    return true;
  };
  const fechar = onClose ? async () => { if (await salvar()) onClose(); } : null;
  const naLoja = (id, fn) => (e) => ({ ...e, comercios: e.comercios.map((c) => (c.id === id ? fn(c) : c)) });

  // ── a vitrine da loja escolhida, ou o catálogo filtrado pela busca
  /* MOEDA TAMBÉM ENTRA NO ESTOQUE (29/10/2026, pedido do usuário) ──────────
     A busca do catálogo cortava `grupo === 'Moedas'`, e digitar "moeda" não
     devolvia casa nenhuma. "A loja, também pode representar itens que
     encontramos naquele lugar. Pode permitir." — então moeda é item de
     estoque como qualquer outro. O lado do jogador já sabia lidar: moeda
     exige recipiente na compra (07-inventario/loja.jsx), igual a consumível.
     Lembre que a compra é sem troco (`moedasFechamExato`): trocar uma de
     ouro por dez de prata só fecha com a moeda exata do preço em mão. */
  const termo = estSemAcento(busca);
  const entradas = (loja && loja.itens || []).filter((it) => catBySlug[it.slug]);
  const visiveis = termo ? entradas.filter((it) => estSemAcento(catBySlug[it.slug].nome).includes(termo)) : entradas;
  const doCatalogo = termo
    ? (catalogo || []).filter((c) => estSemAcento(c.nome).includes(termo)
        && !entradas.some((it) => it.slug === c.slug)).slice(0, 40)
    : [];
  /* A casa de cada item, e a fileira que sai dela — a mesma conta do servidor
     (COALESCE(casa, ord-1) no estoque_loja_flat). Vale nos dois modos: na
     busca a casa não governa a grade, mas ainda pinta a peça de fechada. */
  const COLS = EST_POR_FILEIRA;
  const porCasa = {};
  const fileiraPorEntry = {};
  ((loja && loja.itens) || []).forEach((it, i) => {
    if (!it || !it.entryId) return;
    const casa = estCasaDoItem(it, i);
    fileiraPorEntry[it.entryId] = estFileiraDoIndice(casa);
    if (catBySlug[it.slug]) porCasa[casa] = it;
  });
  const maiorCasa = Object.keys(porCasa).reduce((m, k) => Math.max(m, Number(k)), -1);
  const naCasa = (it) => ({
    tipo: 'entrada', id: it.entryId, cat: catBySlug[it.slug], it,
    fileira: fileiraPorEntry[it.entryId] || 0,
  });
  /* SEM BUSCA, A GRADE É O MAPA DE CASAS: a casa n da tela é a casa n do item,
     buraco incluído — é o que deixa a etiqueta dizer a verdade e o que dá ao
     Mestre uma casa vazia para onde mover. Com busca, a grade é o resultado da
     busca (mais o catálogo para adicionar), e aí as etiquetas saem de cena. */
  const comEtiquetas = !termo && !!loja;
  /* AS FILEIRAS COM ITEM, NO MÍNIMO QUATRO (23/12/2026). Eram oito
     fixas desde 04/11/2026, "igual no inventário e loja do personagem"; os dois
     viraram janelas que medem o que têm, e esta acompanha: menos fileira vazia
     é pintura maior. Com um item na mão entra uma livre no fim, sem mudar o
     tamanho das outras. */
  const usadas = termo ? Math.ceil((visiveis.length + doCatalogo.length) / COLS) : estFileiraDoIndice(maiorCasa) + (maiorCasa >= 0 ? 1 : 0);
  const medidas = ajustarEstoque({ largura: area.l, altura: area.a, linhas: Math.max(4, usadas) });
  const linhas = Math.max(4, usadas + (movendo ? 1 : 0));
  const total = linhas * COLS;
  const casas = termo
    ? [
      ...visiveis.map(naCasa),
      ...doCatalogo.map((c) => ({ tipo: 'catalogo', id: c.slug, cat: c })),
    ]
    : Array.from({ length: total }, (_, i) => (porCasa[i] ? naCasa(porCasa[i]) : null));
  const escolhida = sel && casas.find((c) => c && c.tipo === sel.tipo && c.id === sel.id);

  const pendentes = (propostas || []).filter((p) => p.status === 'proposta');
  const aguardando = (propostas || []).filter((p) => p.status === 'contraproposta');

  const responder = async (p, acao) => {
    setOcupado(true); setErro(null);
    const args = { p_anuncio_id: p.id, p_acao: acao, p_preco: null, p_comercio_id: null };
    if (acao === 'contrapropor') args.p_preco = Number(contra[p.id]) || 0;
    if (acao === 'aceitar') {
      args.p_comercio_id = destino[p.id] || (comercios.find((c) => estSemAcento(c.lugar) && estSemAcento(c.lugar) === estSemAcento(p.lugar)) || comercios[0] || {}).id || null;
    }
    const { data, error } = await supabaseClient.rpc('responder_proposta_venda', args);
    setOcupado(false);
    if (error || !data || !data.ok) { setErro((data && data.motivo) || (error && error.message) || 'erro'); return; }
    setContra((c) => { const n = { ...c }; delete n[p.id]; return n; });
    await carregarPropostas();
    if (acao === 'aceitar') {
      const { data: h } = await supabaseClient.from('historias').select('estoque_loja').eq('id', historia.id).maybeSingle();
      if (h) setEst(refazer(migrar(h.estoque_loja)));
      if (onChanged) onChanged();
    }
  };

  const irPara = (id) => { setLojaId(id); setSel(null); setPropSel(null); setMovendo(null); };
  /* O cabeçalho: a cidade e a busca (na loja e no catálogo). Sem o SelectPill no
     window entra um <select>, para o Mestre nunca ficar sem escolher a loja
     (28/10/2026: "a lista suspensa não aparece"). */
  const topo = (
    <div className="estoque-trilho lojam-topo">
      {comercios.length > 0 && (
        <div className="estoque-seletor-loja is-ativo">
          {SelectPill ? (
            <SelectPill
              value={loja ? loja.id : ''}
              onChange={irPara}
              placeholder={en ? 'Shop' : 'Loja'}
              options={comercios.map((c) => ({ value: c.id, label: c.lugar || c.nome }))} />
          ) : (
            <select className="estoque-seletor-nativo" value={loja ? loja.id : ''}
              aria-label={en ? 'Shop' : 'Loja'} onChange={(e) => irPara(e.target.value)}>
              {comercios.map((c) => (
                <option key={c.id} value={c.id}>{c.lugar || c.nome}</option>
              ))}
            </select>
          )}
        </div>
      )}
      <div className="best-search">
        <i className="ti ti-eye busca-ic" aria-hidden="true" />
        {Input && <Input type="search" value={busca} onChange={(e) => { setBusca(e.target.value); setSel(null); setMovendo(null); }}
          placeholder={en ? 'Search' : 'Buscar'} aria-label={en ? 'Search the shop and catalog' : 'Buscar na loja e no catálogo'} />}
      </div>
      <button type="button" className={'btn-md lojam-salvar ' + (porSalvar ? 'btn-primary' : 'btn-ghost')} disabled={ocupado || !porSalvar} onClick={salvar}>
        <i className="ti ti-device-floppy" aria-hidden="true" /> {en ? 'Save' : 'Salvar'}
      </button>
    </div>
  );

  /* ── O QUE JÁ VAI DENTRO DO ITEM (29/10/2026) ───────────────────────────
     "Torne possível vender itens na loja que tenham itens armazenados dentro
     deles, por exemplo uma algibeira sempre de moedas." (usuário)

     Aparece só para recipiente (`armazena > 0`) e aceita só o que o recipiente
     aceitaria no inventário: mesmo tipo S/L, o `tipo_item` quando ele restringe
     o grupo, e o peso que ainda cabe — as travas de podeMoverParaContainer,
     aplicadas aqui sobre o CATÁLOGO em vez de sobre instâncias, porque o pacote
     ainda não existe no inventário de ninguém.

     Quem compra recebe o recipiente com o recheio dentro, e o preço sugerido já
     somou os dois (precoDaEntrada). */
  const painelDentro = (it, cat, mudarDentro) => {
    if (!ehCont(cat)) return null;
    const dentro = doConteudo(it);
    const livre = Math.max(0, Number(cat.armazena || 0) - ocupaConteudo(it, catBySlug));
    const um = (n) => String(Math.round(Number(n || 0) * 10) / 10);
    const grupos = gruposAceitos(cat);
    const cabe = (c) => (c.tipo || 'S') === (cat.tipo || 'S')
      && (!grupos.length || grupos.includes(c.grupo))
      && Number(c.ocupa || 0) <= livre + 0.0001;
    const termoD = estSemAcento(dentroBusca);
    const achados = termoD
      ? (catalogo || []).filter((c) => estSemAcento(c.nome).includes(termoD) && cabe(c)).slice(0, 6)
      : [];
    const nomeDe = (c, slug) => (c && c.nome) || slug;
    return (
      <section className="estoque-dentro">
        <p className="estoque-dentro-tit">
          <span>{en ? 'Inside' : 'Dentro'}</span>
          <span className="estoque-dentro-livre">
            {en ? `${um(livre)} of ${um(cat.armazena)} free` : `${um(livre)} de ${um(cat.armazena)} livre`}
          </span>
        </p>
        {dentro.length === 0 ? (
          <p className="estoque-dentro-nada">{en ? 'Nothing inside yet.' : 'Nada dentro ainda.'}</p>
        ) : (
          <ul className="estoque-dentro-lista">
            {dentro.map((c) => {
              const cc = catBySlug[c.slug];
              const cheio = !cc || Number(cc.ocupa || 0) > livre + 0.0001;
              return (
                <li key={c.slug}>
                  <i className={'ti ' + icone(cc)} aria-hidden="true" />
                  <span className="estoque-dentro-nome">{nomeDe(cc, c.slug)}</span>
                  <span className="estoque-dentro-qtd">×{c.quantidade}</span>
                  <button type="button" className="btn-icon btn-sm" disabled={ocupado}
                    onClick={() => mudarDentro(c.slug, -1)}
                    aria-label={en ? `One ${nomeDe(cc, c.slug)} less` : `Um ${nomeDe(cc, c.slug)} a menos`}>
                    <i className="ti ti-minus" aria-hidden="true" />
                  </button>
                  <button type="button" className="btn-icon btn-sm" disabled={ocupado || cheio}
                    onClick={() => mudarDentro(c.slug, 1)}
                    aria-label={en ? `One ${nomeDe(cc, c.slug)} more` : `Um ${nomeDe(cc, c.slug)} a mais`}>
                    <i className="ti ti-plus" aria-hidden="true" />
                  </button>
                  <button type="button" className="btn-icon btn-sm" disabled={ocupado}
                    onClick={() => mudarDentro(c.slug, 0)}
                    aria-label={en ? `Take ${nomeDe(cc, c.slug)} out` : `Tirar ${nomeDe(cc, c.slug)} de dentro`}>
                    <i className="ti ti-x" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <input className="estoque-campo" value={dentroBusca} onChange={(e) => setDentroBusca(e.target.value)}
          placeholder={en ? 'Search to put inside…' : 'Busque para pôr dentro…'}
          aria-label={en ? 'Put inside' : 'Pôr dentro'} />
        {achados.length > 0 && (
          <ul className="estoque-dentro-achados">
            {achados.map((c) => (
              <li key={c.slug}>
                <button type="button" disabled={ocupado}
                  onClick={() => { mudarDentro(c.slug, 1); setDentroBusca(''); }}>
                  <i className={'ti ' + icone(c)} aria-hidden="true" />
                  <span className="estoque-dentro-nome">{c.nome}</span>
                  <span className="estoque-dentro-val">{porExtenso(Number(c.valor_latao) || 0)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {/* Duas mensagens vazias diferentes, duas classes: "nada dentro ainda"
            é o estado do pacote, "nada que caiba" é o resultado da busca. */}
        {!!termoD && achados.length === 0 && (
          <p className="estoque-dentro-nada estoque-dentro-sem-achado">{livre <= 0
            ? (en ? 'No room left inside.' : 'Já não cabe mais nada.')
            : (en ? 'Nothing found that fits in here.' : 'Nada encontrado que caiba aqui.')}</p>
        )}
      </section>
    );
  };

  /* ── EXCLUIR A LOJA ─────────────────────────────────────────────────────
     O "Aberta" Sim | Não saiu em 27/12/2026 (usuário: "o que diz se a loja está
     aberta é o símbolo de cadeado da linha"); quem abre e fecha é a língueta de
     cada fileira. Loja de cidade ou reino não se exclui (30/10/2026); sem
     `lugaresFixos` carregado, o botão espera. */
  const excluirEl = loja && lugaresFixos && !lojaEhFixa(loja, lugaresFixos) && (
    <button type="button" className="btn-ghost btn-sm estoque-excluir" disabled={ocupado}
      onClick={async () => { if (await alterar((x) => ({ ...x, comercios: x.comercios.filter((c) => c.id !== loja.id) }))) setLojaId(null); }}>
      <i className="ti ti-trash" aria-hidden="true" /> {en ? 'Delete this shop' : 'Excluir esta loja'}
    </button>
  );

  // ── o que se faz com o item: no leque (computador) e no pé da janela dele
  const tirarDaLoja = async (entryId) => {
    if (await alterar(naLoja(loja.id, (c) => ({ ...c, itens: c.itens.filter((x) => x.entryId !== entryId) })))) setSel(null);
  };
  const porNaLoja = async (slug) => {
    const entryId = estNovoId();
    // estComCasas carimba a casa do recém-chegado — a primeira vaga.
    const ok = await alterar(naLoja(loja.id, (c) => estComCasas({ ...c, itens: [...c.itens, { slug, entryId, estoque: 1, preco_latao_override: null }] })));
    if (ok) { setBusca(''); setSel({ tipo: 'entrada', id: entryId }); }
  };
  const pegar = (entryId) => { setBusca(''); setMovendo(entryId); };

  // ── o item escolhido; na janela dele, o nome já está no título
  const painelItem = (semNome) => {
    if (!escolhida) {
      return (
        <div className="estoque-painel-corpo">
          <p className="loja-painel-desc">{en ? 'Choose an item to edit it, or search to add one from the catalog.' : 'Escolha um item para editá-lo, ou busque para pôr um do catálogo.'}</p>
        </div>
      );
    }
    const cat = escolhida.cat;
    if (escolhida.tipo === 'catalogo') {
      return (
        <div className="estoque-painel-corpo">
          {!semNome && (
            <div className="loja-painel-cab">
              <div><h3 className="loja-painel-nome">{cat.nome}</h3>{cat.grupo && <p className="loja-painel-sub">{cat.grupo}</p>}</div>
            </div>
          )}
          <dl className="loja-painel-dados">
            <div><dt>{en ? 'Price' : 'Preço'}</dt><dd>{porExtenso(Number(cat.valor_latao) || 0)}</dd></div>
          </dl>
          {cat.descricao && <p className="loja-painel-desc">{cat.descricao}</p>}
          {/* "Pôr na loja" saiu do painel para o leque (30/10/2026). */}
        </div>
      );
    }
    const it = escolhida.it;
    const ilimitado = it.estoque == null;
    /* O preço SUGERIDO soma o que vai dentro (precoDaEntrada, 01-core) — um
       pacote vale o recipiente mais o recheio. O override do Mestre vence, e é
       por isso que zerá-lo volta para a soma, não para o valor de tabela. */
    const sugerido = Number(cat.valor_latao || 0) + valorConteudo(it, catBySlug);
    const preco = precoEntrada(it, cat, catBySlug);
    const setEntrada = (patch) => alterar(naLoja(loja.id, (c) => ({ ...c, itens: c.itens.map((x) => (x.entryId === it.entryId ? { ...x, ...patch } : x)) })));
    const mudarDentro = (slug, delta) => {
      const atual = doConteudo(it);
      const tem = atual.find((c) => c.slug === slug);
      let lista;
      if (delta === 0 || (tem && delta < 0 && tem.quantidade <= 1)) lista = atual.filter((c) => c.slug !== slug);
      else if (!tem) lista = [...atual, { slug, quantidade: 1 }];
      else lista = atual.map((c) => (c.slug === slug ? { ...c, quantidade: c.quantidade + delta } : c));
      setEntrada({ conteudo: lista.length ? lista : null });
    };
    return (
      <div className="estoque-painel-corpo">
        {/* Sem o ícone ao lado do nome (31/10/2026, usuário, com print deste
            painel): vale para o painel do item do catálogo, logo acima. */}
        {!semNome && (
          <div className="loja-painel-cab">
            <div><h3 className="loja-painel-nome">{cat.nome}</h3>{cat.grupo && <p className="loja-painel-sub">{cat.grupo}</p>}</div>
          </div>
        )}
        <dl className="loja-painel-dados">
          {/* ── O ∞ MORA NO FIM DA ESCADA (28/10/2026) ────────────────────
              "Remova o campo 'ilimitado'." (usuário)

              A chave Sim/Não saiu, mas o ESTOQUE ILIMITADO não podia sair com
              ela: `estoque: null` é como as lojas de cidade montadas pela
              economia nasciam, e sem um caminho de volta elas ficariam presas
              no ∞ para sempre.

              Então o ilimitado virou o degrau abaixo do zero, na própria
              Quantidade: "−" em 0 mostra ∞, "+" no ∞ volta para 1. Um
              controle no lugar de dois, e nada se perdeu. */}
          <div><dt>{en ? 'Quantity' : 'Quantidade'}</dt><dd>
            {Stepper ? (
              <Stepper
                className="estoque-step"
                value={ilimitado ? -1 : (Number(it.estoque) || 0)}
                min={-1}
                disabled={ocupado}
                centro={<EstoqueDigitavel estoque={ilimitado ? null : (Number(it.estoque) || 0)}
                  disabled={ocupado} label={en ? 'Quantity' : 'Quantidade'}
                  onConfirmar={(n) => setEntrada({ estoque: n })} />}
                /* Saindo do ∞ (−1), o "+" cai em 0 — e 0 é esgotado, não "um
                   item à venda": o degrau de volta tem de ser 1, como diz o
                   comentário acima. Dentro da escada normal, 0 continua sendo
                   zero (29/10/2026). */
                onChange={(v) => setEntrada({ estoque: v < 0 ? null : (ilimitado ? Math.max(1, v) : Math.max(0, v)) })}
                label={en ? 'Quantity' : 'Quantidade'}
                propsMenos={{ 'aria-label': '−' }}
                propsMais={{ 'aria-label': '+' }}
              />
            ) : <b>{ilimitado ? '∞' : it.estoque}</b>}
          </dd></div>
          <div><dt>{en ? 'Price' : 'Preço'}</dt><dd>
            {CampoPreco
              ? <CampoPreco valor={preco} lang={lang} onChange={(v) => setEntrada({ preco_latao_override: (v === '' || Number(v) === sugerido) ? null : Number(v) })} />
              : porExtenso(preco)}
          </dd></div>
        </dl>
        {/* ── MUDAR DE CASA (29/10/2026) ──────────────────────────────────
            "Eu preciso ter permissão para mudar o item de casa na loja, para
            dizer em qual linha ele está." (usuário)

            O botão põe o item "na mão"; a próxima casa clicada o recebe (e
            troca de lugar com quem estiver lá). Limpa a busca junto, porque
            com busca a grade não é o mapa de casas e não haveria para onde
            soltar. A fileira atual vai no rótulo: é o que o Mestre veio
            decidir. */}
        {/* Mudar de casa começa no leque (30/10/2026); aqui fica só o aviso
            de que o item está na mão, que também desiste. */}
        {movendo === it.entryId && (
          <button type="button" className="estoque-mover is-ativo" disabled={ocupado}
            onClick={() => setMovendo(null)}>
            <i className="ti ti-target" aria-hidden="true" />
            {en ? 'Pick a slot — Esc cancels' : 'Escolha a casa — Esc desiste'}
          </button>
        )}
        {painelDentro(it, cat, mudarDentro)}
        {cat.descricao && <p className="loja-painel-desc">{cat.descricao}</p>}
        {/* "Tirar da loja" saiu do painel para o leque (30/10/2026). */}
      </div>
    );
  };

  /* ── AS PROPOSTAS NO DESENHO DO SISTEMA (04/11/2026) ──────────────────────
     "Melhore a tela de proposta esperando o mestre e proposta esperando o
     jogador, padronize com base em nossos sistema" (usuário). Eram duas
     colunas de cartões soltos, cada um com nome, preço, seletor e três botões
     — um card por proposta, todos falando ao mesmo tempo.

     Agora é o gesto de toda página de escolher-e-agir (a aba Loja ao lado, o
     Inventário, as páginas de casas): a LISTA à esquerda, num .mn-quadro com
     dois grupos rotulados — "Esperando você" e "Esperando o jogador", cada um
     com a contagem —, e o PAINEL à direita com a proposta escolhida: o passe
     (quantidade, oferta, tabela) e, quando a vez é do Mestre, para onde a
     peça vai e as três respostas no pé. A linha escolhida acende em ouro;
     brasa só no que pede resposta (o ponto de "esperando você"). */
  const dadosDaProposta = (p) => {
    const cat = catBySlug[p.slug] || null;
    const q = Number(p.quantidade) || 1;
    const nomeItem = p.item && p.item.apelido ? p.item.apelido + ' (' + (p.item_nome || p.slug) + ')' : (p.item_nome || p.slug);
    const quem = (p.vendedor_nome || '').split(' ')[0] || (en ? 'A character' : 'Um personagem');
    const esperandoJogador = p.status === 'contraproposta';
    const cada = esperandoJogador ? Number(p.preco_contra) || 0 : Number(p.preco_latao) || 0;
    const tabela = Number(cat && cat.valor_latao) || 0;
    return { cat, q, nomeItem, quem, esperandoJogador, cada, tabela };
  };
  const destinoDe = (p) => destino[p.id]
    || (comercios.find((c) => estSemAcento(c.lugar) && estSemAcento(c.lugar) === estSemAcento(p.lugar)) || comercios[0] || {}).id || '';

  const linhaProposta = (p) => {
    const d = dadosDaProposta(p);
    const on = propSel === p.id;
    const escolher = () => { setPropSel(p.id); setSel(null); setLequeEst(null); setMovendo(null); };
    return (
      <div key={p.id} role="radio" aria-checked={on} tabIndex={0}
        className={'mn-quadro-linha estoque-prop-linha' + (on ? ' on' : '')}
        onClick={escolher}
        onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); escolher(); } }}>
        <span className="estoque-prop-arte" aria-hidden="true">
          {window.ItemIcone ? <window.ItemIcone cat={d.cat} icon={icone(d.cat)} /> : <i className={'ti ' + icone(d.cat)} />}
        </span>
        <span className="estoque-prop-quem">
          <span className="estoque-prop-item">{d.nomeItem}</span>
          <span className="estoque-prop-sub">{d.quem}{p.lugar ? (en ? ' · in ' : ' · em ') + p.lugar : ''}</span>
        </span>
        <span className="mn-quadro-num estoque-prop-qtd">×{d.q}</span>
        <span className="estoque-prop-oferta"><Moedas latao={d.cada * d.q} lang={lang} tamanho="sm" /></span>
      </div>
    );
  };

  const grupoDePropostas = (titulo, lista, vazioTxt) => (
    <div className="mn-quadro-grupo" role="radiogroup" aria-label={titulo}>
      <div className="mn-quadro-cabeca">
        <span className="mn-rotulo">{titulo}</span>
        <span className="mn-rotulo estoque-prop-conta">{lista.length}</span>
      </div>
      {lista.length ? lista.map(linhaProposta) : <p className="estoque-prop-vazio">{vazioTxt}</p>}
    </div>
  );

  const painelProposta = (p) => {
    const d = dadosDaProposta(p);
    const contraAberta = contra[p.id] != null;
    const celula = (rotulo, valor, extra) => (
      <div className={'mn-celula' + (extra || '')}>
        <span className="mn-rotulo">{rotulo}</span>
        <span className="mn-celula-valor">{valor}</span>
      </div>
    );
    return (
      <div className="loja-painel-corpo estoque-prop-painel">
        <div className="loja-painel-cab">
          <div>
            <h3 className="loja-painel-nome">{d.nomeItem}</h3>
            <p className="loja-painel-sub">{d.quem}{p.lugar ? (en ? ' · in ' : ' · em ') + p.lugar : ''}</p>
          </div>
        </div>
        {/* O QUE É O ITEM À VENDA (08/11/2026, usuário: "No item à venda, deve
            mostrar a descrição e as informações do item"): as células do item
            (as mesmas da janela de compra da loja, passeDoItem) e a descrição
            do catálogo. */}
        {d.cat && window.passeDoItem && window.passeDoItem(d.cat, lang).topo}
        {d.cat && d.cat.descricao && <p className="loja-painel-desc mn-rolagem estoque-prop-desc">{d.cat.descricao}</p>}
        <div className="mn-passe estoque-prop-passe">
          {celula(en ? 'Quantity' : 'Quantidade', '×' + d.q)}
          {celula(d.esperandoJogador ? (en ? 'You offered' : 'Você ofereceu') : (en ? 'Offer' : 'Oferta'),
            <Moedas latao={d.cada} lang={lang} tamanho="sm" />)}
          {celula(en ? 'Table' : 'Tabela', <Moedas latao={d.tabela} lang={lang} tamanho="sm" />)}
        </div>
        {d.q > 1 && (
          <p className="estoque-prop-total">
            <span className="mn-rotulo">{en ? 'Total' : 'Total'}</span>
            <Moedas latao={d.cada * d.q} lang={lang} tamanho="sm" />
          </p>
        )}
        {d.esperandoJogador ? (
          <p className="estoque-prop-nota">
            {en ? `Waiting for ${d.quem} to answer your counteroffer.` : `Esperando ${d.quem} responder à sua contraproposta.`}
          </p>
        ) : (
          <>
            {/* O DROPDOWN DO SISTEMA (04/11/2026, usuário: "A lista suspensa
                de 'guardar em' em propostas está fora de padrão"). Era um
                <select> nativo; agora é o SelectPill (01-core), o mesmo do
                seletor de lojas no trilho. O nativo fica só de reserva. */}
            <div className="estoque-prop-campo">
              <span className="mn-rotulo">{en ? 'Store in' : 'Guardar em'}</span>
              {SelectPill ? (
                <SelectPill value={destinoDe(p)} disabled={ocupado}
                  placeholder={en ? 'Shop' : 'Loja'}
                  onChange={(v) => setDestino((x) => ({ ...x, [p.id]: v }))}
                  options={comercios.map((c) => ({ value: c.id, label: c.lugar || c.nome }))} />
              ) : (
                <select value={destinoDe(p)} disabled={ocupado} aria-label={en ? 'Store in' : 'Guardar em'}
                  onChange={(e) => setDestino((x) => ({ ...x, [p.id]: e.target.value }))}>
                  {comercios.map((c) => <option key={c.id} value={c.id}>{c.lugar || c.nome}</option>)}
                </select>
              )}
            </div>
            {contraAberta && CampoPreco && (
              <div className="estoque-prop-campo">
                <span className="mn-rotulo">{en ? 'Counteroffer (each)' : 'Contraproposta (cada)'}</span>
                <CampoPreco valor={contra[p.id]} lang={lang} disabled={ocupado}
                  onChange={(v) => setContra((c) => ({ ...c, [p.id]: v === '' ? 0 : Number(v) }))} />
              </div>
            )}
            {/* As respostas no pé do painel, como o Comprar da loja: o verbo
                principal em ouro; Recusar é o único que desfaz, e fala em brasa. */}
            <div className="estoque-prop-acoes">
              {contraAberta ? (
                <>
                  <button type="button" className="btn-ghost btn-md" disabled={ocupado}
                    onClick={() => setContra((c) => { const n = { ...c }; delete n[p.id]; return n; })}>{en ? 'Back' : 'Voltar'}</button>
                  <button type="button" className="btn-primary btn-md" disabled={ocupado} onClick={() => responder(p, 'contrapropor')}>
                    {en ? 'Send counteroffer' : 'Enviar contraproposta'}
                  </button>
                </>
              ) : (
                <>
                  <button type="button" className="btn-ghost btn-md estoque-prop-recusar" disabled={ocupado} onClick={() => responder(p, 'recusar')}>{en ? 'Decline' : 'Recusar'}</button>
                  <button type="button" className="btn-ghost btn-md" disabled={ocupado}
                    onClick={() => setContra((c) => ({ ...c, [p.id]: Number(p.preco_latao) || 0 }))}>{en ? 'Counteroffer' : 'Contrapropor'}</button>
                  <button type="button" className="btn-primary btn-md" disabled={ocupado} onClick={() => responder(p, 'aceitar')}>{en ? 'Accept' : 'Aceitar'}</button>
                </>
              )}
            </div>
          </>
        )}
      </div>
    );
  };

  /* ── A FILEIRA: ABERTA OU FECHADA ───────────────────────────────────────
     No computador, a língueta à esquerda e FORA da grade, apontada para a
     fileira (29/10/2026); em tela pequena, o título da seção. Fileira sem item
     não tem o que abrir, mas guarda a vaga da altura dela: sem isso a língueta
     seguinte apontaria para a fileira errada. A faixa ("11–20") conta de 1. */
  const temItemNaFileira = (f) => casas.slice(f * COLS, f * COLS + COLS).some(Boolean);
  const dadosDaFileira = (f) => {
    const aberta = estFileiraAberta(loja, f);
    const faixa = `${f * COLS + 1}–${f * COLS + COLS}`;
    return {
      aberta, faixa,
      rotulo: en
        ? `Items ${faixa}: ${aberta ? 'open' : 'closed'} for purchase. Click to ${aberta ? 'close' : 'open'}.`
        : `Itens ${faixa}: ${aberta ? 'aberta' : 'fechada'} para compra. Clique para ${aberta ? 'fechar' : 'abrir'}.`,
      trocar: () => alterar(naLoja(loja.id, (c) => estComFileira(c, f, !aberta))),
    };
  };
  const etiquetaDaFileira = (f) => {
    if (!temItemNaFileira(f)) return <span key={'f' + f} className="estoque-lingueta-vaga" aria-hidden="true" />;
    const d = dadosDaFileira(f);
    return (
      <button key={'f' + f} type="button" disabled={ocupado}
        className={'estoque-lingueta' + (d.aberta ? ' is-aberta' : ' is-fechada')}
        onClick={d.trocar} aria-label={d.rotulo} {...propsTip(abrirTip, fecharTip, d.rotulo)}>
        <i className={'ti ' + (d.aberta ? 'ti-lock-open' : 'ti-lock')} aria-hidden="true" />
      </button>
    );
  };

  /* A CASA É SÓ A PINTURA (27/12/2026, usuário: "A loja está com o layout
     diferente do inventário, a quantidade fica no centro da imagem, não há
     texto porque é um tooltip"). Nome e preço vão no balão do sistema; no
     celular, onde a loja vira linhas e não há balão, continuam escritos. */
  const pintura = (cat) => (window.ItemIcone ? <window.ItemIcone cat={cat} icon={icone(cat)} /> : <i className={'ti ' + icone(cat)} />);
  /* UMA CASA. Com um item "na mão" (29/10/2026), TODA casa é destino: a vazia o
     recebe, a ocupada troca de lugar com ele. Sem item na mão, a vazia não é
     botão — não há o que fazer nela. */
  const casaEl = (i) => {
    const c = casas[i];
    if (movendo && !termo) {
      const euMesmo = c && c.tipo === 'entrada' && c.id === movendo;
      return (
        <button key={'d' + i} type="button" disabled={ocupado}
          className={'loja-casa estoque-casa--destino' + (c ? '' : ' estoque-casa--vazia') + (euMesmo ? ' is-sel' : '')}
          aria-label={c
            ? (en ? `Swap with ${c.cat.nome} (slot ${i + 1})` : `Trocar com ${c.cat.nome} (casa ${i + 1})`)
            : (en ? `Move here (slot ${i + 1}, row ${estFileiraDoIndice(i) + 1})` : `Mover para cá (casa ${i + 1}, fileira ${estFileiraDoIndice(i) + 1})`)}
          onClick={async () => {
            if (euMesmo) { setMovendo(null); return; }
            if (await alterar(naLoja(loja.id, (x) => estMoverCasa(x, movendo, i)))) setMovendo(null);
          }}>
          <span className="lojam-pintura" aria-hidden="true">{c ? pintura(c.cat) : <i className="ti ti-arrow-move-down" />}</span>
        </button>
      );
    }
    if (!c) return termo ? null : <span key={'g' + i} className="lojam-vaga" aria-hidden="true" />;
    const doCat = c.tipo === 'catalogo';
    const preco = doCat ? Number(c.cat.valor_latao) || 0 : precoEntrada(c.it, c.cat, catBySlug);
    const qtd = doCat ? null : (c.it.estoque == null ? '∞' : c.it.estoque);
    const fechada = !doCat && !estFileiraAberta(loja, c.fileira);
    return (
      <button key={c.tipo + c.id} type="button"
        aria-label={c.cat.nome + (doCat ? (en ? ', in the catalog' : ', do catálogo') : `, ${qtd === '∞' ? (en ? 'unlimited' : 'ilimitado') : qtd}`) + (preco > 0 ? ', ' + porExtenso(preco) : '')}
        className={'loja-casa' + (sel && sel.tipo === c.tipo && sel.id === c.id ? ' is-sel' : '') + (doCat ? ' estoque-casa--catalogo' : '') + (fechada ? ' estoque-casa--fechada' : '')}
        aria-haspopup={pequena ? 'dialog' : 'menu'}
        {...(emLinhas ? {} : propsTip(abrirTip, fecharTip, { title: c.cat.nome, desc: preco > 0 ? porExtenso(preco) : '' }))}
        onClick={(e) => { fecharTip(); setPropSel(null); setSel({ tipo: c.tipo, id: c.id }); if (!pequena) setLequeEst({ tipo: c.tipo, id: c.id, ancora: e.currentTarget }); }}>
        <span className="lojam-pintura" aria-hidden="true">
          {pintura(c.cat)}
          <span className="lojam-qtd">{doCat ? <i className="ti ti-plus" /> : qtd}</span>
        </span>
        {emLinhas && <span className="lojam-nome">{c.cat.nome}</span>}
        {emLinhas && <span className="lojam-preco">{preco > 0 && <Moedas latao={preco} lang={lang} tamanho="sm" />}</span>}
      </button>
    );
  };

  const leque = () => {
    const Leque = window.LequeDoItem;
    if (!lequeEst || !Leque) return null;
    const ent = lequeEst.tipo === 'entrada' ? ((loja && loja.itens) || []).find((x) => x.entryId === lequeEst.id) : null;
    const catL = lequeEst.tipo === 'entrada' ? (ent && catBySlug[ent.slug]) : catBySlug[lequeEst.id];
    if (!catL) return null;
    const fileira = ent ? (fileiraPorEntry[ent.entryId] || 0) + 1 : 0;
    const acoes = ent ? [
      { chave: 'mover', icone: 'ti-arrows-move', desativado: ocupado,
        rotulo: en ? `Move slot (row ${fileira})` : `Mudar de casa (fileira ${fileira})` },
      { chave: 'tirar', icone: 'ti-trash', perigo: true, desativado: ocupado,
        rotulo: en ? 'Remove from the shop' : 'Tirar da loja' },
    ] : [
      { chave: 'por', icone: 'ti-plus', desativado: ocupado, rotulo: en ? 'Put in the shop' : 'Pôr na loja' },
    ];
    return (
      <Leque acoes={acoes} ancora={lequeEst.ancora} rotulo={catL.nome}
        onClose={() => setLequeEst(null)}
        onEscolher={(a) => {
          setLequeEst(null);
          if (a.chave === 'mover') pegar(ent.entryId);
          if (a.chave === 'tirar') tirarDaLoja(ent.entryId);
          if (a.chave === 'por') porNaLoja(catL.slug);
        }} />
    );
  };

  // A grade de dez, com as línguetas (computador).
  const gradeEl = () => (
    <div className="lojam">
      <div className={'lojam-rola' + (medidas.pintura < 72 ? ' is-miuda' : '')} ref={areaRef}
        style={{ '--inv-casa': medidas.casa + 'px', '--lojam-pintura': medidas.pintura + 'px' }}>
        {comEtiquetas && (
          <div className="estoque-linguetas">
            {Array.from({ length: linhas }, (_, f) => etiquetaDaFileira(f))}
          </div>
        )}
        <div className={'lojam-grade' + (movendo ? ' estoque-grade--movendo' : '')}
          style={{ gridTemplateColumns: `repeat(${COLS}, var(--inv-casa))` }}>
          {Array.from({ length: total }, (_, i) => casaEl(i))}
        </div>
      </div>
      <aside className="lojam-lado">
        {propostasBloco}
        {propAberta ? painelProposta(propAberta) : painelItem()}
        {excluirEl}
      </aside>
      {leque()}
    </div>
  );

  // Uma seção por fileira (tablet e celular). Vazia, só aparece como destino.
  const secoesEl = () => (
    <div className={'lojam-secoes' + (movendo ? ' estoque-grade--movendo' : '')}>
      {!termo && !movendo && propostasBloco}
      {termo ? <div className="lojam-grade">{casas.map((_, i) => casaEl(i))}</div>
        : Array.from({ length: movendo ? usadas + 1 : usadas }, (_, f) => {
          const cheia = temItemNaFileira(f);
          if (!cheia && !movendo) return null;
          const d = dadosDaFileira(f);
          const indices = Array.from({ length: COLS }, (__, k) => f * COLS + k).filter((i) => movendo || casas[i]);
          return (
            <section key={'s' + f}>
              {cheia ? (
                <button type="button" className={'lojam-secao-topo' + (d.aberta ? '' : ' is-fechada')} disabled={ocupado} aria-label={d.rotulo} onClick={d.trocar}>
                  <span>{en ? 'Items' : 'Itens'} {d.faixa}</span>
                  <span className="lojam-secao-estado">{d.aberta ? (en ? 'Open' : 'Aberta') : (en ? 'Closed' : 'Fechada')} <i className={'ti ' + (d.aberta ? 'ti-lock-open' : 'ti-lock')} aria-hidden="true" /></span>
                </button>
              ) : <p className="lojam-secao-topo">{en ? 'Items' : 'Itens'} {d.faixa}</p>}
              <div className="lojam-grade">{indices.map(casaEl)}</div>
            </section>
          );
        })}
      {!movendo && !casas.some(Boolean) && (
        <p className="lojam-vazio">{termo ? (en ? 'Nothing found.' : 'Nada encontrado.')
          : (en ? 'Empty shop. Search to add an item from the catalog.' : 'Loja vazia. Busque para pôr um item do catálogo.')}</p>
      )}
    </div>
  );

  /* ── AS PROPOSTAS NA MESMA JANELA (27/12/2026) ───────────────────────────
     Usuário: "As propostas devem aparecer no mesmo modal da loja, com espaço
     próprio com ícone." Eram outra tela, atrás de um botão; agora são um bloco
     do lado direito (no topo das seções, em tela pequena). Escolher uma põe a
     proposta no painel, no lugar do item; escolher um item devolve o painel. */
  const todasPropostas = [...pendentes, ...aguardando];
  const propAberta = todasPropostas.find((p) => p.id === propSel) || null;
  const propostasBloco = (
    <section className="lojam-props" aria-label={en ? 'Offers' : 'Propostas'}>
      <h3 className="lojam-props-topo">
        <i className="ti ti-scale" aria-hidden="true" />
        <span>{en ? 'Offers' : 'Propostas'}</span>
        {pendentes.length > 0 && <span className="estoque-num">{pendentes.length}</span>}
      </h3>
      <div className="mn-quadro estoque-props-quadro">
        {propostas === null ? <p className="estoque-prop-vazio">{en ? 'Loading…' : 'Carregando…'}</p>
          : !todasPropostas.length ? <p className="estoque-prop-vazio">{en ? 'No offers.' : 'Nenhuma proposta.'}</p> : (
            <>
              {pendentes.length > 0 && grupoDePropostas(en ? 'Waiting for you' : 'Esperando você', pendentes, '')}
              {aguardando.length > 0 && grupoDePropostas(en ? 'Waiting for the player' : 'Esperando o jogador', aguardando, '')}
            </>
          )}
      </div>
    </section>
  );

  const corpo = () => {
    if (!loja) {
      return (
        <p className="lojam-vazio">{lugares && !lugares.length
          ? (en ? 'No city or kingdom in the catalog yet. Each one gets its shop here.' : 'Nenhuma cidade ou reino no catálogo ainda. Cada um ganha a sua loja aqui.')
          : (en ? 'Opening the shops…' : 'Abrindo as lojas…')}</p>
      );
    }
    if (catalogo === null) return <p className="lojam-vazio">{en ? 'Loading…' : 'Carregando…'}</p>;
    return pequena ? secoesEl() : gradeEl();
  };

  const rodape = !pequena || !loja ? null : movendo ? (
    <button type="button" className="estoque-mover is-ativo" onClick={() => setMovendo(null)}>
      <i className="ti ti-target" aria-hidden="true" /> {en ? 'Pick a slot, or tap here to cancel' : 'Escolha a casa, ou toque aqui para desistir'}
    </button>
  ) : (excluirEl ? <div className="lojam-pe">{excluirEl}</div> : null);

  const entradaSel = escolhida && escolhida.tipo === 'entrada' ? escolhida.it.entryId : null;
  return (
    <ModalShell
      title={tituloDaLojaM(en)}
      lang={lang} size="lg" extraClass="modal-loja-mestre is-pronta" onClose={fechar}
      headerExtra={topo} footerCenter={rodape}>
      {/* O balão das línguetas (um só para a janela). */}
      <Tooltip tip={tip} onEnter={manterTip} onLeave={fecharTip} />
      {erro && <div className="err-msg lojam-erro">{erro}</div>}
      {corpo()}
      {pequena && propAberta && (
        <ModalShell title={dadosDaProposta(propAberta).nomeItem} lang={lang} size="md" extraClass="modal-loja-item" onClose={() => setPropSel(null)}>
          {painelProposta(propAberta)}
        </ModalShell>
      )}
      {pequena && escolhida && !movendo && (
        <ModalShell title={escolhida.cat.nome} lang={lang} size="md" extraClass="modal-loja-item" onClose={() => setSel(null)}
          footerLeft={entradaSel && (
            <button type="button" className="btn-ghost btn-md estoque-prop-recusar" disabled={ocupado} onClick={() => tirarDaLoja(entradaSel)}>{en ? 'Remove' : 'Tirar da loja'}</button>
          )}
          footerBeforeConfirm={entradaSel && (
            <button type="button" className="btn-ghost btn-md" disabled={ocupado} onClick={() => pegar(entradaSel)}>{en ? 'Move slot' : 'Mudar de casa'}</button>
          )}
          onConfirm={entradaSel ? null : () => porNaLoja(escolhida.id)} confirmLabel={en ? 'Put in the shop' : 'Pôr na loja'} confirmDisabled={ocupado}>
          {painelItem(true)}
        </ModalShell>
      )}
    </ModalShell>
  );
}

Object.assign(window, {
  LojaDoMestre, EstoqueMestreView, ajustarEstoque,
  // Regras puras das fileiras e das casas, no window para o teste e para quem
  // precisar ler o mesmo critério do servidor
  // (src/06-historias/fileiras-e-conteudo-da-loja.test.jsx).
  EST_POR_FILEIRA, estFileiraDoIndice, estFileiraAberta, estComFileira,
  estCasaDoItem, estComCasas, estMoverCasa,
  // As lojas fixas de cidade e reino (estoque-lojas-fixas.test.jsx).
  lugaresComLoja, lojasQueFaltam, lojaEhFixa,
});
