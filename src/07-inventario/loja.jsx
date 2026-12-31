/* ============================================================
   LOJA — Lado Jogador (aba "Loja" do console)
   ============================================================
   Extraído de 07-inventario/inventario.jsx (arquivo grande demais).
   O "balcão do mercador": lista o estoque_loja da história em que o
   PJ é protagonista (RPC get_loja_pj) e compra com validação atômica
   no servidor (RPC comprar_item: moedas + capacidade + estoque).

   - LojaJogador         — vitrine (banner da mesa, seletor de PJ,
                           busca + chips de categoria, grid de itens)
   - CompraLojaModal     — modal de compra (padrão de modal da casa)
   - AnuncioLojaModal    — um item que um aventureiro pôs à venda (27/09/2026):
                           comprar (jogador leva; Mestre tira do jogo) ou retirar
   - Helpers de preço:    precoMoedaTexto, moedasPorExtenso,
                          motivoCompraLabel, PrecoMoedas (módulo-locais)

   Depende de:
   - React (useState/useEffect/useMemo/useRef desestruturados)
   - supabaseClient + RPCs get_loja_pj / comprar_item /
     comprar_item_anunciado / retirar_item_loja; tabela anuncios_loja
   - 01-core/inventario-helpers.jsx: MOEDA_ORDEM, latoesToMoedas
   - GLOBAIS de 07-inventario/inventario.jsx (carregado ANTES):
     fmtNum, calcCarga, invItemIcon, recipienteAceitaSlug, MoedaPills, CabecalhoInvLoja

   Consumidor no app.jsx: <LojaJogador /> (aba "Loja" do AdminConsole).

   ⚠️ Carregar SEMPRE depois de 07-inventario/inventario.jsx — os globais
   acima precisam existir no window antes desta tela renderizar.
   ============================================================ */

/* ============================== [22] LojaJogador — Aba "Loja" do perfil Jogador ============================== */
// Redesenho "balcão do mercador" (v2) + revisões (v3):
// - Banner da mesa (eyebrow MESA + título Cinzel) com seletor de PJ em dropdown
//   (substitui as inv-pj-tabs nesta aba; o inventário continua com as tabs).
// - Fontes: Merriweather (--font-body) em todo o texto; Cinzel SÓ em títulos
//   (título do banner e h3 do modal, que herda de `.modal h3`).
// - Moedas do PJ: MoedaPills (mesmo trilho visual do inventário).
// - Preço 0 latão = item gratuito ("Grátis"), no card e no modal.
// - Busca + chips de categoria (substituem os agrupamentos inv-bag-group).
// - Vitrine em grid única; estados: hover (CTA revelado), esgotado,
//   "moedas insuficientes" (preço vermelho + cadeado já no card).
// - CompraLojaModal segue o padrão de modal da casa (modal-close, h3 + subhead,
//   err-msg, footer com Cancelar à esquerda do botão principal) e escreve
//   valores por extenso ("121 moedas de ouro"), nunca "121o".
// Backend intocado: RPC get_loja_pj + comprar_item, optimistic update mantido.

// Preço em texto compacto (denominações não-zero abreviadas pela inicial:
// o/p/c/l · en: g/s/c/b). Ex.: 5234 latões → "5o 2p 3c 4l". Usado em tooltips
// e onde espaço é curto; o modal usa moedasPorExtenso.
function precoMoedaTexto(latao, lang) {
  const en = lang === 'en';
  const m = latoesToMoedas(Math.max(0, Math.round(latao || 0)));
  const suf = en ? { ouro: 'g', prata: 's', cobre: 'c', latao: 'b' }
                 : { ouro: 'o', prata: 'p', cobre: 'c', latao: 'l' };
  const parts = MOEDA_ORDEM.filter((t) => m[t] > 0).map((t) => `${m[t]}${suf[t]}`);
  return parts.length ? parts.join(' ') : `0${suf.latao}`;
}

// Valor por extenso pro modal de compra: "121 moedas de ouro, 3 de prata e
// 4 de cobre" (en: "121 gold coins, 3 silver and 4 copper"). 0 → "nenhuma moeda".
// A regra mora em 01-core (precoPorExtenso, 23/10/2026), usada também no
// Valor dos itens; este nome fica pelos chamadores da loja.
function moedasPorExtenso(latao, lang) {
  return precoPorExtenso(latao, lang);
}

// Pagamento EXATO sem troco: dá pra fechar `custoLatao` com as moedas que o PJ
// tem? Greedy do maior valor pro menor — espelha a RPC comprar_item.
function moedasFechamExato(custoLatao, held) {
  let need = Math.max(0, Math.round(custoLatao || 0));
  for (const [k, v] of [['ouro', 1000], ['prata', 100], ['cobre', 10], ['latao', 1]]) {
    const take = Math.min(Math.floor(need / v), Number(held?.[k] || 0));
    need -= take * v;
  }
  return need === 0;
}

// Rótulos dos motivos de erro da RPC comprar_item (i18n). Fica no escopo do
// módulo porque é usado tanto pela LojaJogador quanto pelo CompraLojaModal.
function motivoCompraLabel(motivo, info, lang) {
  if (lang === 'en') {
    const m = {
      sem_historia: 'No story for this character',
      sem_permissao: 'This character is not yours',
      item_nao_listado: 'Item not listed in this shop',
      item_nao_existe: 'Item not found',
      estoque_insuficiente: 'Out of stock',
      moedas_insuficientes: info?.custo_latao ? `Not enough coin (cost: ${precoPorExtenso(info.custo_latao, 'en')})` : 'Not enough coin',
      espaco_insuficiente: info?.ocupa ? `Not enough space (needs ${info.ocupa}, free ${info.livre})` : 'Not enough space',
      recipiente_obrigatorio: 'Consumables and coins must go inside a container',
      moedas_nao_fecham: 'Your coins can’t make the exact price (no change given)',
      recipiente_invalido: 'Invalid container',
      tipo_incompativel: 'Container does not accept this item type',
      pj_nao_encontrado: 'Character not found',
      quantidade_invalida: 'Invalid quantity',
      // O banco recusa o 81º item (30/10/2026, trigger personagens_inventario_80).
      inventario_cheio: 'Inventory full — it has 70 slots',
      // O servidor trava o imóvel longe (06/12/2026).
      imovel_longe: 'Your property is in another city — you can only look at it from here',
      // O limite de recipientes (31/12/2026): o mesmo teto do Alforje.
      recipientes_demais: 'A character carries at most 5 containers',
      sem_recipiente: 'No container has room for this item — free some space or equip it',
      carga_maxima: 'Maximum load: drop something first',
    };
    return m[motivo] || motivo;
  }
  const m = {
    sem_historia: 'Sem história para este personagem',
    sem_permissao: 'Este personagem não é seu',
    item_nao_listado: 'Item não está mais à venda',
    item_nao_existe: 'Item não encontrado',
    estoque_insuficiente: 'Estoque esgotado',
    moedas_insuficientes: info?.custo_latao ? `Moedas insuficientes (custo: ${precoPorExtenso(info.custo_latao, 'pt')})` : 'Moedas insuficientes',
    espaco_insuficiente: info?.ocupa ? `Espaço insuficiente (precisa ${info.ocupa}, livre ${info.livre})` : 'Espaço insuficiente',
    recipiente_obrigatorio: 'Consumíveis e moedas precisam ir dentro de um recipiente',
    moedas_nao_fecham: 'Suas moedas não fecham o valor exato (sem troco)',
    recipiente_invalido: 'Recipiente inválido',
    tipo_incompativel: 'O recipiente não aceita esse tipo de item',
    pj_nao_encontrado: 'Personagem não encontrado',
    quantidade_invalida: 'Quantidade inválida',
    inventario_cheio: 'Inventário cheio — ele tem 70 casas',
    // O servidor trava o imóvel longe (06/12/2026): pagar com moedas guardadas nele, por exemplo.
    imovel_longe: 'Seu imóvel fica em outra cidade — daqui você só pode ver',
    recipientes_demais: 'O personagem carrega no máximo 5 recipientes',
    // Nenhum item solto (03/12/2026): o gatilho do banco recusa o que não coube.
    sem_recipiente: 'Nenhum recipiente tem espaço para este item — libere espaço ou equipe',
    carga_maxima: 'Peso máximo: largue algo antes',
  };
  return m[motivo] || motivo;
}

// ── PrecoMoedas — preço no padrão novo (pílulas MoedaPills) ───────────────────
// Preço 0 = item gratuito → pílula "Grátis". `mudo` apaga o tom (cards esgotados).
function PrecoMoedas({ latao, lang, mudo }) {
  return <MoedaPills latao={latao} lang={lang} mostrarGratis mudo={mudo} tamanho="sm" />;
}

// ── CompraLojaModal — modal de compra, no padrão de modal da casa ─────────────
// h3 (Cinzel via `.modal h3`) + subhead, corpo (descrição, stats, quantidade,
// recipientes), resumo por extenso, err-msg e footer com Cancelar à esquerda
// do botão principal. Validação por quantidade aqui; a final é da RPC.
/* A ETAPA DE COMPRA em duas colunas (02/10/2026): "melhore o modal, alinhe
   os inputs, mostre a descrição do item." A descrição abre a etapa; cada
   linha é rótulo | controle, e os rótulos dividem a mesma coluna — o seletor
   de quantidade, os recipientes e os valores começam todos na mesma reta.
   Usado pelo item do mercador e pelo do aventureiro. */
function DescricaoNaCompra({ texto }) {
  const t = String(texto || '').trim();
  return t ? <p className="loja-compra-desc">{t}</p> : null;
}
function LinhaDaCompra({ rotulo, nota, topo, tem, children }) {
  return (
    <div className={'loja-compra-linha' + (topo ? ' loja-compra-linha--topo' : '') + (tem ? ' loja-compra-linha--tem' : '')}>
      <span className="loja-compra-rotulo">
        {rotulo}
        {nota && <span className="loja-compra-nota">{nota}</span>}
      </span>
      <div className="loja-compra-valor">{children}</div>
    </div>
  );
}

/* "TEM CERTEZA?" ANTES DE PAGAR (03/12/2026, usuário: "quando não for
   gratuito, mostre um modal extra perguntando se o jogador tem certeza da
   compra"). Uma janela por cima da de compra: o que, quantos e quanto. */
function ConfirmarCompra({ nome, qtd, custo, lang, ocupado, onSim, onNao }) {
  const en = lang === 'en';
  const Shell = (typeof ModalShell !== 'undefined' && ModalShell) || window.ModalShell;
  if (!Shell) return null;
  return (
    <Shell title={en ? 'Confirm purchase' : 'Confirmar compra'} lang={lang} size="sm"
      extraClass="modal-confirmar-compra" onClose={onNao}
      onCancel={onNao} cancelLabel={en ? 'Cancel' : 'Cancelar'}
      onConfirm={onSim} confirmLabel={en ? 'Buy' : 'Comprar'} confirmDisabled={!!ocupado}>
      <div className="mn-janela-corpo">
        <p className="mn-janela-frase">
          {en ? 'Are you sure you want to buy ' : 'Tem certeza de que quer comprar '}
          <strong>{qtd > 1 ? qtd + '× ' : ''}{nome}</strong>
          {en ? ' for ' : ' por '}
          <MoedaPills latao={custo} lang={lang} tamanho="sm" />?
        </p>
      </div>
    </Shell>
  );
}

function CompraLojaModal({ entry, cat, catBySlug, lang, totalLatao, moedasHeld, livreS, livreL, recipientes, comprando, erro, onConfirm, onClose, acaoInicial = null }) {
  const en = lang === 'en';
  const [qtd, setQtd] = useState(1);
  // A etapa de compra, aberta pelo ícone Comprar ao lado do X (26/09/2026).
  // Pelo leque (30/10/2026), a janela já nasce com a compra aberta.
  const [comprarAberto, setComprarAberto] = useState(acaoInicial === 'comprar');
  const [recipienteId, setRecipienteId] = useState(() => {
    // Pré-seleciona quando só existe 1 recipiente compatível com espaço.
    const aptos = (recipientes || []).filter((r) => r.livre > 0);
    return aptos.length === 1 ? aptos[0].inst.instanceId : '';
  });

  /* PREÇO PELO PACOTE (29/10/2026): a entrada pode vir com itens dentro (uma
     algibeira de moedas), e aí o preço sugerido é o recipiente mais o recheio
     — precoDaEntrada, a mesma função que o painel do Mestre usa e que o
     comprar_item espelha no servidor. Sem catálogo em mão, cai no valor de
     tabela, que é o comportamento de antes. */
  const precoDaEntradaFn = (typeof precoDaEntrada === 'function' ? precoDaEntrada : window.precoDaEntrada);
  const preco = precoDaEntradaFn
    ? Number(precoDaEntradaFn(entry, cat, catBySlug))
    : (entry.preco_latao_override != null ? Number(entry.preco_latao_override) : Number(cat.valor_latao || 0));
  const dentro = (window.conteudoDaEntrada ? window.conteudoDaEntrada(entry) : []);
  const dentroTexto = dentro.map((c) => `${c.quantidade}× ${(catBySlug && catBySlug[c.slug] && catBySlug[c.slug].nome) || c.slug}`);
  const gratis = preco === 0;
  const stockNull = entry.estoque == null;
  const stockNum = stockNull ? Infinity : Number(entry.estoque);
  const maxByStock = stockNull ? 999 : stockNum;

  const isContainer = ehContainer(cat);
  const ehLiquido = cat.tipo === 'L';
  const livreDoTipo = ehLiquido ? livreL : livreS;
  const exigeRecip = cat.grupo === 'Consumíveis' || cat.grupo === 'Moedas';

  const ocupaTotal = (Number(cat.ocupa || 0)) * qtd;
  const custoTotal = preco * qtd;
  const sobraLatao = totalLatao - custoTotal;

  const recipienteEscolhido = (recipientes || []).find((r) => r.inst.instanceId === recipienteId) || null;
  const semRecipienteCompat = exigeRecip && (recipientes || []).length === 0;
  const faltaEscolherRecip = exigeRecip && !semRecipienteCompat && !recipienteEscolhido;
  const recipienteSemEspaco = exigeRecip && recipienteEscolhido && (ocupaTotal > recipienteEscolhido.livre + 0.0001);

  const semMoeda = totalLatao < custoTotal;
  const naoFecha = !gratis && !semMoeda && !moedasFechamExato(custoTotal, moedasHeld);
  const semEspaco = exigeRecip
    ? (semRecipienteCompat || recipienteSemEspaco)
    : (!isContainer && ocupaTotal > livreDoTipo);
  const semEstoque = stockNum < qtd;
  const desabilitado = semMoeda || naoFecha || semEspaco || semEstoque || faltaEscolherRecip || !!comprando;

  const motivos = [];
  if (semEspaco && !exigeRecip) motivos.push(en
    ? `Needs ${fmtNum(ocupaTotal)} ${ehLiquido ? 'liquid' : 'solid'} space, free ${fmtNum(livreDoTipo)}`
    : `Precisa de ${fmtNum(ocupaTotal)} de espaço ${ehLiquido ? 'líquido' : 'sólido'}, livre ${fmtNum(livreDoTipo)}`);
  if (faltaEscolherRecip) motivos.push(en ? 'Choose a container' : 'Escolha um recipiente');
  if (semRecipienteCompat) motivos.push(en ? 'No compatible container — buy one first' : 'Sem recipiente compatível — compre um antes');
  if (recipienteSemEspaco) motivos.push(en
    ? `Container needs ${fmtNum(ocupaTotal)}, free ${fmtNum(recipienteEscolhido.livre)}`
    : `Recipiente precisa de ${fmtNum(ocupaTotal)}, livre ${fmtNum(recipienteEscolhido.livre)}`);
  if (semEstoque) motivos.push(en ? `Only ${stockNum} left` : `Só ${stockNum} restante(s)`);
  if (naoFecha) motivos.push(en ? 'Your coins can’t make the exact price (no change)' : 'Suas moedas não fecham o valor exato (sem troco)');

  /* Compra paga passa pela confirmação (03/12/2026); a gratuita vai direto. */
  const [confirmando, setConfirmando] = useState(false);
  const pedirCompra = () => {
    if (desabilitado) return;
    if (custoTotal > 0) setConfirmando(true);
    else onConfirm(qtd, exigeRecip ? recipienteId : null);
  };
  // Escape já é responsabilidade do ModalShell. Mantemos só o atalho Enter=confirmar aqui.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Enter' && comprarAberto && !desabilitado && !confirmando) pedirCompra();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [qtd, recipienteId, desabilitado, exigeRecip, onConfirm, comprarAberto, confirmando]);

  // dec/inc saíram com a barra: quem move o número agora é o QuantidadeStepper.

  // Faixa de stats: só o que se aplica ao item (máx. 4).
  const stats = [];
  if (cat.dano != null) stats.push({ v: cat.dano, l: en ? 'Damage' : 'Dano' });
  if (cat.alcance) stats.push({ v: cat.alcance, l: en ? 'Range' : 'Alcance' });
  if (cat.absorcao) stats.push({ v: cat.absorcao, l: en ? 'Absorb' : 'Absorção' });
  if (isContainer) stats.push({ v: fmtNum(cat.armazena), l: en ? 'Stores' : 'Armazena' });
  if (cat.ocupa != null) stats.push({ v: fmtNum(cat.ocupa), l: en ? 'Takes' : 'Ocupa' });
  const statsVis = stats.slice(0, 4);

  const subhead = [
    cat.grupo || (en ? 'Other' : 'Outros'),
    `${en ? 'stock' : 'estoque'} ${stockNull ? '∞' : stockNum}`,
  ].join(' · ');

  /* O MODAL DA LOJA no molde do Comércio (26/09/2026): "Eu quero que o modal
     de itens na ficha, na loja e no inventário, abram um modal igual." O
     corpo é a ficha do item (BestItemFicha, com preço e estoque em
     Características); o ícone Comprar, ao lado do X, troca o corpo pela etapa
     de compra — o formulário de antes, com Cancelar/Comprar dentro dela. */
  const Janela = (typeof BestDetalheModal !== 'undefined' && BestDetalheModal) || window.BestDetalheModal;
  const Ficha = (typeof BestItemFicha !== 'undefined' && BestItemFicha) || window.BestItemFicha;
  const formulario = (
        <>
          <DescricaoNaCompra texto={cat.descricao} />
          <div className="loja-compra-grade">
            {/* O seletor de quantidade é o QuantidadeStepper do sistema (17/09/2026).
                Estoque ilimitado não diz teto: fica o número escolhido, sozinho. */}
            <LinhaDaCompra rotulo={en ? 'Quantity' : 'Quantidade'}>
              <QuantidadeStepper
                value={qtd}
                min={1}
                max={stockNull ? undefined : maxByStock}
                onChange={setQtd}
                centro={stockNull ? qtd : <>{qtd} <span className="qtd-de-max">{en ? 'of' : 'de'} {maxByStock}</span></>}
                label={en ? 'Quantity' : 'Quantidade'}
              />
            </LinhaDaCompra>

            {exigeRecip && !semRecipienteCompat && (
              <LinhaDaCompra topo rotulo={en ? 'Store in' : 'Guardar em'}
                nota={en ? `needs ${fmtNum(ocupaTotal)} free` : `precisa de ${fmtNum(ocupaTotal)} livre`}>
                <div className="loja-recips">
                  {(recipientes || []).map((r) => {
                    const cabe = ocupaTotal <= r.livre + 0.0001;
                    const sel = r.inst.instanceId === recipienteId;
                    const pct = r.cap > 0 ? Math.min(100, Math.round(((r.cap - r.livre) / r.cap) * 100)) : 100;
                    return (
                      <button
                        key={r.inst.instanceId}
                        type="button"
                        className={'loja-recip' + (sel ? ' sel' : '') + (cabe ? '' : ' off')}
                        disabled={!cabe}
                        onClick={() => setRecipienteId(sel ? '' : r.inst.instanceId)}>
                        <i className={'ti ' + (sel ? 'ti-circle-check' : 'ti-circle')} aria-hidden="true" />
                        <span className="loja-recip-nome">{r.nome}</span>
                        <span className="loja-recip-bar" aria-hidden="true">
                          <span className={'loja-recip-fill' + (cabe ? '' : ' cheio')} style={{ width: pct + '%' }} />
                        </span>
                        <span className={'loja-recip-livre' + (cabe ? '' : ' off')}>
                          {fmtNum(r.livre)} {en ? 'free' : 'livre'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </LinhaDaCompra>
            )}

            {/* O QUE VEM DENTRO (29/10/2026) — antes do preço de propósito: é
                metade do que está sendo cobrado, e o jogador não pode descobrir
                o recheio só depois de pagar. */}
            {dentro.length > 0 && (
              <LinhaDaCompra rotulo={en ? 'Comes inside' : 'Vem dentro'}>
                <span className="loja-dentro-txt">{dentroTexto.join(' · ')}</span>
              </LinhaDaCompra>
            )}
            <LinhaDaCompra rotulo={en ? 'Unit price' : 'Preço unitário'}>
              {gratis
                ? <strong className="gratis">{en ? 'Free' : 'Gratuito'}</strong>
                : <MoedaPills latao={preco} lang={lang} tamanho="sm" />}
            </LinhaDaCompra>
            <LinhaDaCompra rotulo={`Total (${qtd})`}>
              {gratis
                ? <strong className="gratis">{en ? 'Free' : 'Gratuito'}</strong>
                : <MoedaPills latao={custoTotal} lang={lang} tamanho="sm" />}
            </LinhaDaCompra>
            <LinhaDaCompra tem rotulo={en ? 'You have' : 'Você tem'}>
              <MoedaPills latao={totalLatao} lang={lang} mostrarGratis tamanho="sm" />
            </LinhaDaCompra>
          </div>

          {(motivos.length > 0 || erro) && (
            <div className="err-msg">
              {erro ? motivoCompraLabel(erro.motivo, erro.info, lang) : motivos.join(' · ')}
            </div>
          )}
        </>
  );

  /* O passe (22/10/2026): preço e estoque sobem para o topo, junto dos
     números do item; Comprar vira a ação principal da barra. */
  const _passeDoItem = (typeof passeDoItem !== 'undefined' && passeDoItem) || window.passeDoItem;
  const passe = _passeDoItem ? _passeDoItem(cat, lang, { extras: [
    { chave: 'preco', texto: true, rotulo: en ? 'Price' : 'Preço',
      valor: gratis ? (en ? 'Free' : 'Gratuito') : <MoedaPills latao={preco} lang={lang} tamanho="sm" /> },
    { chave: 'estoque', rotulo: en ? 'Stock' : 'Estoque', valor: stockNull ? '∞' : stockNum },
    // O recheio também no passe: visível ANTES de abrir a etapa de compra.
    ...(dentro.length ? [{ chave: 'dentro', texto: true, rotulo: en ? 'Inside' : 'Dentro',
      valor: dentroTexto.join(' · ') }] : []),
  ] }) : { topo: null, omitir: [] };
  return (
    <Janela
      title={cat.nome}
      lang={lang}
      onClose={onClose}
      topo={passe.topo} semAbas acoesEmBarra
      acoes={[]}
      /* COMPRAR NO RODAPÉ (03/12/2026, usuário: 'O botão de "Comprar" fica no
         rodapé'): à direita, abre a etapa; na etapa, Cancelar e Comprar. */
      /* Comprar no meio do rodapé (03/12/2026, usuário: "o botão de comprar
         deve ficar centralizado"). */
      rodape={!comprarAberto ? {
        esquerda: null,
        centro: (
          <button type="button" className="btn-primary btn-md" data-acao="comprar" onClick={() => setComprarAberto(true)}>
            {en ? 'Buy' : 'Comprar'}
          </button>
        ),
        direita: null,
      } : {
        esquerda: (
          <button type="button" className="btn-ghost btn-md" onClick={() => setComprarAberto(false)} disabled={!!comprando}>
            {en ? 'Cancel' : 'Cancelar'}
          </button>
        ),
        direita: (
          <button type="button" className="btn-primary btn-md" data-comprar onClick={pedirCompra} disabled={desabilitado}>
            {comprando ? <i className="ti ti-loader" aria-hidden="true" /> : (en ? 'Buy' : 'Comprar')}
          </button>
        ),
      }}>
      {comprarAberto ? (
        <div className="det-etapa modal-loja">{formulario}</div>
      ) : (
        <Ficha it={cat} lang={lang} omitir={passe.omitir} />
      )}
      {confirmando && (
        <ConfirmarCompra nome={cat.nome} qtd={qtd} custo={custoTotal} lang={lang} ocupado={!!comprando}
          onNao={() => setConfirmando(false)}
          onSim={() => { setConfirmando(false); onConfirm(qtd, exigeRecip ? recipienteId : null); }} />
      )}
    </Janela>
  );
}

/* ── AnuncioLojaModal — o item que um aventureiro pôs à venda (27/09/2026) ──
   "O jogador irá 'publicar' os itens na loja pelo preço que ele quiser,
   outros jogadores ou o mestre podem comprar dele." A mesma janela dos
   outros itens (BestDetalheModal + BestItemFicha), com Preço, Quantidade e
   Vendedor em Características. As ações moram ao lado do X:
     Comprar  — abre a etapa de compra IGUAL à da loja do Mestre (27/09/2026):
                o seletor de quantidade (pode levar só parte; o resto fica à
                venda), preço de cada um, total e o que se tem, com Cancelar e
                Comprar no rodapé. Outro jogador leva o item; o Mestre compra
                e o item sai do jogo;
     Retirar  — o dono (o resto volta ao inventário) ou o Mestre, em dois
                cliques como o Descartar. */
function AnuncioLojaModal({ anuncio, cat, lang, podeComprar, podeRetirar, compraDoMestre, ocupado, erro, onComprar, onRetirar, onClose, totalLatao, moedasHeld, acaoInicial = null }) {
  const en = lang === 'en';
  // Pelo leque (30/10/2026): Retirar chega já armado; Comprar, com a etapa aberta.
  const [armado, setArmado] = useState(acaoInicial === 'retirar' && podeRetirar ? 'retirar' : null);   // 'retirar' | null
  const [comprando, setComprando] = useState(acaoInicial === 'comprar' && !!podeComprar);   // a etapa de compra aberta
  const [qtdCompra, setQtdCompra] = useState(1);
  const Janela = (typeof BestDetalheModal !== 'undefined' && BestDetalheModal) || window.BestDetalheModal;
  const Ficha = (typeof BestItemFicha !== 'undefined' && BestItemFicha) || window.BestItemFicha;
  const preco = Number(anuncio.preco_latao) || 0;
  const qtd = Number(anuncio.quantidade) || 1;
  const item = cat || { nome: anuncio.item_nome || anuncio.slug, slug: anuncio.slug };
  void armado; void setArmado;
  /* RETIRAR NUM CLIQUE SÓ (03/12/2026, usuário: 'Ao clicar em "retirar" não
     precisa clicar novamente'). */
  const retirar = () => { if (ocupado) return; setComprando(false); onRetirar(); };
  const custo = preco * qtdCompra;
  // "Tem certeza?" antes de pagar (03/12/2026, usuário): ver ConfirmarCompra.
  const [confirmaAnuncio, setConfirmaAnuncio] = useState(false);
  const semMoeda = !compraDoMestre && Number(totalLatao || 0) < custo;
  const naoFecha = !compraDoMestre && !semMoeda && !moedasFechamExato(custo, moedasHeld);
  const dicaComprar = compraDoMestre
    ? (en ? 'Buy as the GM — the seller gets the coins and the item leaves the game.' : 'Comprar como Mestre — o vendedor recebe as moedas e o item sai do jogo.')
    : (en ? 'Buy — the coins go to the seller.' : 'Comprar — as moedas vão para o vendedor.');
  /* COMPRAR E RETIRAR NO RODAPÉ (03/12/2026, usuário: 'O botão de "Comprar"
     fica no rodapé'): Comprar à direita (abre a etapa), Retirar à esquerda. */
  void dicaComprar;
  const acoes = [
  ];
  // O passe (22/10/2026): preço, quantos e quem vende sobem para o topo.
  const _passeDoItem = (typeof passeDoItem !== 'undefined' && passeDoItem) || window.passeDoItem;
  const passe = _passeDoItem ? _passeDoItem(item, lang, { quantidade: qtd, extras: [
    { chave: 'vendedor', texto: true, rotulo: en ? 'Seller' : 'Vendedor', valor: anuncio.vendedor_nome || (en ? 'An adventurer' : 'Um aventureiro') },
    { chave: 'preco', rotulo: qtd > 1 ? (en ? 'Price (each)' : 'Preço (cada)') : (en ? 'Price' : 'Preço'), valor: <MoedaPills latao={preco} lang={lang} mostrarGratis tamanho="sm" /> },
  ] }) : { topo: null, omitir: [] };
  return (
    <Janela
      title={item.nome}
      lang={lang} onClose={onClose} acoes={acoes}
      topo={passe.topo} semAbas acoesEmBarra
      rodape={!comprando ? ((podeComprar || podeRetirar) ? {
        esquerda: podeRetirar ? (
          <button type="button" className="btn-ghost btn-md" data-acao="retirar" onClick={retirar} disabled={!!ocupado}>
            {en ? 'Withdraw' : 'Retirar'}
          </button>
        ) : null,
        // Comprar no meio do rodapé (03/12/2026, usuário: "deve ficar centralizado").
        centro: podeComprar ? (
          <button type="button" className="btn-primary btn-md" data-acao="comprar" disabled={!!ocupado}
            onClick={() => { setQtdCompra(1); setComprando(true); }}>
            {en ? 'Buy' : 'Comprar'}
          </button>
        ) : null,
      } : null) : {
        esquerda: (
          <button type="button" className="btn-ghost btn-md" onClick={() => setComprando(false)} disabled={!!ocupado}>
            {en ? 'Cancel' : 'Cancelar'}
          </button>
        ),
        direita: (
          <button type="button" className="btn-primary btn-md" data-comprar disabled={!!ocupado || semMoeda || naoFecha}
            onClick={() => (custo > 0 ? setConfirmaAnuncio(true) : onComprar(qtdCompra))}>
            {ocupado ? <i className="ti ti-loader" aria-hidden="true" /> : (en ? 'Buy' : 'Comprar')}
          </button>
        ),
      }}>
      {comprando ? (
        <div className="det-etapa modal-loja">
          <DescricaoNaCompra texto={item.descricao} />
          <div className="loja-compra-grade">
            <LinhaDaCompra rotulo={en ? 'Seller' : 'Vendedor'}>
              <span className="loja-compra-texto">{anuncio.vendedor_nome || (en ? 'An adventurer' : 'Um aventureiro')}</span>
            </LinhaDaCompra>
            {qtd > 1 && (
              <LinhaDaCompra rotulo={en ? 'Quantity' : 'Quantidade'}>
                <QuantidadeStepper value={qtdCompra} min={1} max={qtd} onChange={setQtdCompra}
                  centro={<>{qtdCompra} <span className="qtd-de-max">{en ? 'of' : 'de'} {qtd}</span></>}
                  label={en ? 'Quantity' : 'Quantidade'} />
              </LinhaDaCompra>
            )}
            <LinhaDaCompra rotulo={qtd > 1 ? (en ? 'Price (each)' : 'Preço (cada)') : (en ? 'Price' : 'Preço')}>
              <MoedaPills latao={preco} lang={lang} mostrarGratis tamanho="sm" />
            </LinhaDaCompra>
            <LinhaDaCompra rotulo={`Total (${qtdCompra})`}>
              <MoedaPills latao={custo} lang={lang} mostrarGratis tamanho="sm" />
            </LinhaDaCompra>
            {!compraDoMestre && (
              <LinhaDaCompra tem rotulo={en ? 'You have' : 'Você tem'}>
                <MoedaPills latao={totalLatao} lang={lang} mostrarGratis tamanho="sm" />
              </LinhaDaCompra>
            )}
          </div>
          {(erro || semMoeda || naoFecha) && (
            <div className="err-msg">
              {erro || (semMoeda
                ? (en ? 'Not enough coin.' : 'Moedas insuficientes.')
                : (en ? 'Your coins can’t make the exact price (no change)' : 'Suas moedas não fecham o valor exato (sem troco)'))}
            </div>
          )}
        </div>
      ) : (
      <>
      {erro && <div className="err-msg">{erro}</div>}
      <Ficha it={item} lang={lang} omitir={passe.omitir} />
      </>
      )}
      {confirmaAnuncio && (
        <ConfirmarCompra nome={item.nome} qtd={qtdCompra} custo={custo} lang={lang} ocupado={!!ocupado}
          onNao={() => setConfirmaAnuncio(false)}
          onSim={() => { setConfirmaAnuncio(false); onComprar(qtdCompra); }} />
      )}
    </Janela>
  );
}

// Motivos das RPCs dos anúncios, em texto de gente.
function motivoAnuncioLabel(motivo, lang) {
  const en = lang === 'en';
  const m = {
    item_indisponivel:          en ? 'The seller no longer has this item.'                     : 'O vendedor não tem mais este item.',
    inventario_cheio:           en ? 'Inventory full — it has 70 slots.'                       : 'Inventário cheio — ele tem 70 casas.',
    imovel_longe:               en ? 'The property is in another city — you can only look at it from here.' : 'O imóvel fica em outra cidade — daqui você só pode ver.',
    recipientes_demais:         en ? 'A character carries at most 5 containers.'               : 'O personagem carrega no máximo 5 recipientes.',
    sem_recipiente:             en ? 'No container has room for this item.'                    : 'Nenhum recipiente tem espaço para este item.',
    anuncio_encerrado:          en ? 'Someone got there first — this item is no longer for sale.' : 'Alguém chegou antes — este item não está mais à venda.',
    anuncio_nao_encontrado:     en ? 'Listing not found.'                                     : 'Anúncio não encontrado.',
    sem_permissao:              en ? 'You cannot do this with this listing.'                   : 'Você não pode fazer isso com este anúncio.',
    proprio_anuncio:            en ? 'This is your own item.'                                  : 'Este item é seu.',
    aventura_diferente:         en ? 'The character is not in this adventure.'                 : 'O personagem não está nesta aventura.',
    moedas_insuficientes:       en ? 'Not enough coin.'                                        : 'Moedas insuficientes.',
    moedas_nao_fecham:          en ? 'Your coins can’t make the exact price (no change given).' : 'Suas moedas não fecham o valor exato (sem troco).',
    vendedor_sem_espaco_moedas: en ? 'The seller has no room in a purse for the coins.'        : 'O vendedor não tem espaço numa bolsa para as moedas.',
    nao_e_dono:                 en ? 'Only the character’s owner can buy.'                     : 'Só o dono do personagem pode comprar.',
    pj_nao_encontrado:          en ? 'Character not found.'                                    : 'Personagem não encontrado.',
  };
  return m[motivo] || (en ? 'Could not complete it.' : 'Não foi possível concluir.');
}

// Lista o estoque_loja da história em que o PJ é protagonista (via RPC).
// Compra valida moedas e capacidade no servidor (RPC comprar_item).
/* A LOJA É UMA JANELA (23/12/2026, usuário: "A página 'Loja' seguirá o mesmo
   padrão do inventário, será um modal padronizado. Visualmente será diferente,
   devido suas próprias características, mas será um modal com tamanho
   determinado para cada tipo de tela."). A ficha a monta por cima da página em
   que está (11-ficha/ficha.jsx, `lojaAberta`). Tamanhos no index.css
   (.modal-vitrine): computador 1640 × 1100, tablet 720 × 1100, celular a tela
   toda; os dois primeiros até onde a tela deixa.

   A VITRINE mostra o que a loja tem de seu: a pintura grande, o nome e o PREÇO
   de cada item. Preço em brasa é o que a bolsa não alcança. */
const VITRINE = { VAO: 10, VAO_LINHA: 16, LADO: 36, BORDA: 28, TEXTO: 80, BARRA: 12, ITEM_MIN: 112, PINTURA: [56, 180], ROLANDO: 112 };
/* Quantos por fileira e o tamanho da pintura, para caber sem rolar. Pura. As
   medidas fixas são as do index.css (.vitrine). */
function ajustarVitrine({ largura, altura, n }) {
  const V = VITRINE, util = largura - V.LADO, itens = Math.max(1, n);
  let melhor = null;
  for (let cols = 1; cols <= itens; cols++) {
    const larguraItem = (util - (cols - 1) * V.VAO) / cols;
    if (larguraItem < V.ITEM_MIN) break;
    const linhas = Math.ceil(itens / cols);
    const alt = (altura - V.BORDA - (linhas - 1) * V.VAO_LINHA) / linhas - V.TEXTO;
    const pintura = Math.floor(Math.min(larguraItem, alt, V.PINTURA[1]));
    if (pintura < V.PINTURA[0]) continue;
    const nota = pintura * (1 - 0.25 * (1 - itens / (linhas * cols)));   // fileira cheia vale mais
    if (!melhor || nota > melhor.nota) melhor = { nota, cols, pintura };
  }
  if (melhor) return { cols: melhor.cols, pintura: melhor.pintura, rola: false };
  const cols = Math.max(1, Math.floor((util - V.BARRA + V.VAO) / (V.ROLANDO + V.VAO)));
  return { cols, pintura: V.ROLANDO, rola: true };
}

function VitrineDaLoja({ itens, lang, onAbrir }) {
  const en = lang === 'en';
  const celular = (typeof useEmLinhasNoCelular === 'function' ? useEmLinhasNoCelular : window.useEmLinhasNoCelular)();
  const ref = React.useRef(null);
  const [area, setArea] = useState({ l: 1300, a: 700 });
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el || celular) return undefined;
    const medir = () => {
      if (!el.clientHeight) return;
      setArea((x) => (x.l === el.offsetWidth && x.a === el.clientHeight ? x : { l: el.offsetWidth, a: el.clientHeight }));
    };
    medir();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [celular]);
  const m = ajustarVitrine({ largura: area.l, altura: area.a, n: itens.length });
  return (
    <div className="vitrine" ref={ref} style={celular ? undefined : { '--vit-cols': m.cols, '--vit-pintura': m.pintura + 'px' }}>
      {itens.map((v) => {
        const preco = Number(v.preco) > 0;   // gratuito não mostra preço (03/12/2026)
        const nome = v.nome + (preco ? ', ' + precoMoedaTexto(v.preco, lang) : '')
          + (v.semMoeda ? (en ? ', not enough coin' : ', a bolsa não alcança') : '') + (v.tipo === 'anuncio' ? (en ? ', player listing' : ', anúncio de aventureiro') : '');
        return (
          <button key={v.chave} type="button" className={'vitrine-item' + (v.semMoeda ? ' is-caro' : '')} data-item={v.chave} aria-label={nome} onClick={() => onAbrir(v)}>
            <span className="vitrine-pintura" aria-hidden="true">
              <ItemIcone cat={v.cat} icon={invItemIcon(v.cat)} brilho={window.brilhoDoItem ? window.brilhoDoItem(v.cat, v.anuncio && v.anuncio.item) : 0} />
              {v.tipo === 'anuncio' && <span className="vitrine-tag"><i className="ti ti-tag" /></span>}
            </span>
            <span className="vitrine-nome">{v.nome}</span>
            {preco && <span className="vitrine-preco"><PrecoMoedas latao={v.preco} lang={lang} /></span>}
          </button>
        );
      })}
    </div>
  );
}

function LojaJogador({ lang, currentUserId, pjIdFixo, isMestre, onClose }) {
  const { ModalShell } = window;
  const en = lang === 'en';
  const [pjs, setPjs] = useState(null);
  const [selectedId, setSelectedId] = useState(pjIdFixo || null);
  const [catalogo, setCatalogo] = useState(null);
  const [loja, setLoja] = useState(null);          // { ok, historia_id, historia_titulo, estoque } | { ok:false, motivo }
  // A etapa em que a janela do item abre (compra ou anúncio).
  const [acaoLoja, setAcaoLoja] = useState(null);
  const [comprando, setComprando] = useState(null); // entryId em compra (loading)
  const [compraAberta, setCompraAberta] = useState(null); // entryId do popup de compra
  const [erroCompra, setErroCompra] = useState(null);
  const [feedback, setFeedback] = useState(null);  // mensagem de sucesso temporária
  const [error, setError] = useState(null);
  // Carregar APENAS o personagem-alvo (a ficha aberta) + catálogo.
  // O alvo é pjIdFixo (loja aberta a partir de uma ficha) ou, na ausência
  // dele, o pj_ativo_id do perfil (a ficha que está sendo editada).
  useEffect(() => {
    if (!currentUserId) return;
    (async () => {
      let alvoId = pjIdFixo || null;
      if (!alvoId) {
        const { data: perfil } = await supabaseClient
          .from('profiles').select('pj_ativo_id').eq('id', currentUserId).single();
        alvoId = perfil?.pj_ativo_id || null;
      }
      const [itRes, pjRes] = await Promise.all([
        fetchCatalogoCompleto(),
        alvoId
          ? supabaseClient.from('personagens').select('*').eq('id', alvoId).single()
          : Promise.resolve({ data: null, error: null }),
      ]);
      if (itRes.error) { setError(itRes.error.message); setCatalogo([]); return; }
      if (pjRes.error) { setError(pjRes.error.message); setPjs([]); return; }
      setCatalogo(itRes.data || []);
      setPjs(pjRes.data ? [pjRes.data] : []);
      setSelectedId(alvoId);
    })();
  }, [currentUserId, pjIdFixo]);

  const recarregarLoja = async (pjId) => {
    if (!pjId) return;
    const { data, error } = await supabaseClient.rpc('get_loja_pj', { p_pj_id: pjId });
    if (error) {
      console.error('[loja] get_loja_pj falhou:', error);
      setLoja({ ok: false, motivo: error.message });
    } else {
      setLoja(data);
    }
  };

  useEffect(() => { recarregarLoja(selectedId); }, [selectedId]);

  /* ── Loja fechada enquanto o Mestre edita (15/09/2026) ──────────────
     "Enquanto o mestre estiver editando a loja, ela automaticamente fecha e
     bloqueia para compra dos jogadores para impedir erros."

     A marca é `estoque_loja.editando_em` (ver lojaEmEdicao, 01-core). Lê uma
     vez, acompanha por realtime — `historias` já está na publicação — e ainda
     reavalia de tempos em tempos, porque o cadeado vence pelo relógio quando a
     tela do Mestre morre sem avisar. */
  const [marcaEdicao, setMarcaEdicao] = useState(null);
  const [tickEdicao, setTickEdicao] = useState(0);
  const historiaDaLoja = loja && loja.ok ? loja.historia_id : null;
  useEffect(() => {
    if (!historiaDaLoja) { setMarcaEdicao(null); return undefined; }
    let vivo = true;
    const marcaDe = (linha) => (linha && linha.estoque_loja && !Array.isArray(linha.estoque_loja)
      ? (linha.estoque_loja.editando_em || null) : null);
    (async () => {
      const { data } = await supabaseClient
        .from('historias').select('estoque_loja').eq('id', historiaDaLoja).maybeSingle();
      if (vivo) setMarcaEdicao(marcaDe(data));
    })();
    const canal = (typeof supabaseClient.channel === 'function')
      ? supabaseClient
        .channel('loja_edicao_' + historiaDaLoja + '_' + Math.random().toString(36).slice(2))
        .on('postgres_changes', {
          event: 'UPDATE', schema: 'public', table: 'historias', filter: 'id=eq.' + historiaDaLoja,
        }, (payload) => {
          if (!vivo) return;
          setMarcaEdicao(marcaDe(payload && payload.new));
          recarregarLoja(selectedId);   // o Mestre acabou de mexer no estoque
        })
        .subscribe()
      : null;
    const relogio = setInterval(() => setTickEdicao((n) => n + 1), 30000);
    return () => {
      vivo = false;
      clearInterval(relogio);
      if (canal) supabaseClient.removeChannel(canal);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historiaDaLoja]);
  const lojaEmManutencao = useMemo(
    () => lojaEmEdicao({ editando_em: marcaEdicao }),
    [marcaEdicao, tickEdicao]
  );

  /* ── Anúncios dos aventureiros (27/09/2026) ──────────────────────────
     Os itens que os jogadores puseram à venda nesta aventura. Ficam na loja
     até alguém comprar ou o dono retirar; o Realtime mantém a vitrine em dia
     para todos. `authUid` diz quem está olhando: o dono do anúncio retira,
     os outros compram, o Mestre faz as duas coisas. */
  const [anuncios, setAnuncios] = useState([]);
  const [anuncioAberto, setAnuncioAberto] = useState(null);
  const [anuncioOcupado, setAnuncioOcupado] = useState(false);
  const [anuncioErro, setAnuncioErro] = useState(null);
  const [authUid, setAuthUid] = useState(null);
  useEffect(() => {
    let vivo = true;
    Promise.resolve(supabaseClient.auth && supabaseClient.auth.getUser ? supabaseClient.auth.getUser() : null)
      .then((r) => { if (vivo) setAuthUid((r && r.data && r.data.user && r.data.user.id) || null); })
      .catch(() => {});
    return () => { vivo = false; };
  }, []);
  const carregarAnuncios = React.useCallback(async () => {
    if (!historiaDaLoja) { setAnuncios([]); return; }
    try {
      const res = await supabaseClient.from('anuncios_loja')
        .select('id,historia_id,vendedor_pj_id,vendedor_user_id,vendedor_nome,item,slug,item_nome,quantidade,preco_latao,created_at')
        .eq('historia_id', historiaDaLoja).eq('status', 'aberto')
        .order('created_at', { ascending: true });
      setAnuncios(res && !res.error && Array.isArray(res.data) ? res.data : []);
    } catch (_) { setAnuncios([]); }
  }, [historiaDaLoja]);
  useEffect(() => {
    carregarAnuncios();
    if (!historiaDaLoja || typeof supabaseClient.channel !== 'function') return undefined;
    const ch = supabaseClient
      .channel('anuncios_' + historiaDaLoja + '_' + Math.random().toString(36).slice(2, 8))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'anuncios_loja', filter: 'historia_id=eq.' + historiaDaLoja },
        () => carregarAnuncios())
      .subscribe();
    return () => { supabaseClient.removeChannel(ch); };
  }, [historiaDaLoja, carregarAnuncios]);

  /* VENDAS A RESGATAR (02/10/2026): "Quando o item for vendido, o dinheiro
     fica pendente de ser resgatado pelo jogador que o vendeu." O valor mora em
     personagens.vendas_a_resgatar (latão) e a RPC resgatar_vendas o deposita
     na bolsa — o que não couber continua pendente. Por isso as consultas do
     PJ aqui são select('*'): a coluna vem quando existe. */
  const [resgatando, setResgatando] = useState(false);
  const [resgateErro, setResgateErro] = useState(null);
  const resgatarVendas = async () => {
    if (!selectedId || resgatando) return;
    setResgatando(true); setResgateErro(null); setFeedback(null);
    const { data, error } = await supabaseClient.rpc('resgatar_vendas', { p_pj_id: selectedId });
    setResgatando(false);
    if (error || !data || !data.ok) {
      const motivo = (data && data.motivo) || (error && error.message);
      setResgateErro(motivo === 'sem_espaco_moedas'
        ? (en ? 'No room in a purse for the coins.' : 'Não há espaço numa bolsa para as moedas.')
        : (en ? 'Could not collect the coins.' : 'Não foi possível resgatar as moedas.'));
      return;
    }
    await recarregarPj(selectedId);
    const txt = precoMoedaTexto(Number(data.resgatado) || 0, lang);
    setFeedback(Number(data.restante) > 0
      ? (en ? `You collected ${txt}. The rest did not fit in your purse.` : `Você resgatou ${txt}. O resto não coube na bolsa.`)
      : (en ? `You collected ${txt}.` : `Você resgatou ${txt}.`));
    setTimeout(() => setFeedback(null), 3000);
  };

  const recarregarPj = async (pjId) => {
    const { data } = await supabaseClient
      .from('personagens')
      .select('*')
      .eq('id', pjId)
      .single();
    if (data) {
      setPjs((arr) => (arr || []).map((p) => p.id === pjId ? data : p));
    }
  };

  const catalogoBySlug = useMemo(() => {
    const map = {};
    (catalogo || []).forEach((it) => { map[it.slug] = it; });
    return map;
  }, [catalogo]);

  const pjSelecionado = pjs?.find((p) => p.id === selectedId);
  const inventario = pjSelecionado?.inventario || { itens: [] };
  const itensInv = Array.isArray(inventario.itens) ? inventario.itens : [];
  // Moedas agora são ITENS (grupo 'Moedas'). Riqueza e exibição saem dos
  // itens-moeda, agrupados por valor_latao (junta os vários slugs por valor).
  const moedas = useMemo(() => {
    const m = { ouro: 0, prata: 0, cobre: 0, latao: 0 };
    for (const it of itensInv) {
      const c = catalogoBySlug[it.slug];
      if (!c || c.grupo !== 'Moedas') continue;
      const v = Number(c.valor_latao || 0), q = Number(it.quantidade || 1);
      if (v === 1000) m.ouro += q; else if (v === 100) m.prata += q;
      else if (v === 10) m.cobre += q; else if (v === 1) m.latao += q;
    }
    return m;
  }, [itensInv, catalogoBySlug]);
  const totalLatao = useMemo(() => moedasToLatao(moedas), [moedas]);

  // Espaço usado / capacidade (espelha lógica do InventarioList, separando S/L)
  const { usadoS, capS, usadoL, capL, espacoUsado, capacidadeTotal } = useMemo(() => {
    let uS = 0, cS = 0, uL = 0, cL = 0;
    for (const it of (inventario.itens || [])) {
      const cat = catalogoBySlug[it.slug];
      if (!cat) continue;
      if (ehContainer(cat)) {
        const tipoAceito = cat.tipo === 'L' ? 'L' : 'S';
        const armazena = Number(cat.armazena) * (it.quantidade || 1);
        if (tipoAceito === 'L') cL += armazena;
        else                    cS += armazena;
      } else if (!it.containerId && !it.equipado && !it.vestido) {
        if (cat.ocupa != null) {
          const ocupa = Number(cat.ocupa) * (it.quantidade || 1);
          if (cat.tipo === 'L') uL += ocupa;
          else                  uS += ocupa;
        }
      }
    }
    return {
      usadoS: uS, capS: cS,
      usadoL: uL, capL: cL,
      espacoUsado: uS + uL,
      capacidadeTotal: cS + cL,
    };
  }, [inventario, catalogoBySlug]);

  const livreS = Math.max(0, capS - usadoS);
  const livreL = Math.max(0, capL - usadoL);

  // Peso/carga (barra abaixo do trilho de moedas). Independe do controle de
  // armazenamento S/L acima — esse continua gateando a compra (livreS/livreL).
  // Força/Físico com a sub-raça aplicada (Vampiro/Lobisomem, 22/10/2026).
  const carga = useMemo(() => {
    const atr = pjSelecionado ? atributosEfetivosPJ(pjSelecionado) : {};
    return calcCarga(inventario?.itens, catalogoBySlug, atr.forca, atr.fisico);
  }, [inventario, catalogoBySlug, pjSelecionado]);

  // Recipientes do PJ compatíveis (mesmo tipo S/L + tipo_item, quando o
  // recipiente restringe por grupo) com um item da loja, com o espaço livre
  // e a capacidade total de cada um (barra do card de recipiente).
  const recipientesCompativeis = (itemCat) => {
    const tipoItem = itemCat?.tipo === 'L' ? 'L' : 'S';
    return (inventario.itens || [])
      .filter((it) => {
        const c = catalogoBySlug[it.slug];
        if (!ehContainer(c)) return false;
        if ((c.tipo === 'L' ? 'L' : 'S') !== tipoItem) return false;
        // tipo_item: recipiente só aceita itens do grupo declarado (se houver).
        const aceitos = tiposAceitos(c);   // pode ser mais de um (27/09/2026)
        if (aceitos.length && !aceitos.includes(itemCat?.grupo)) return false;
        // Recipiente líquido só guarda um tipo por vez.
        return recipienteAceitaSlug(it, itemCat.slug, inventario.itens, catalogoBySlug);
      })
      .map((it) => {
        const { livre, armazena } = capacidadeContainer(it, inventario.itens, catalogoBySlug);
        return { inst: it, nome: catalogoBySlug[it.slug]?.nome || it.slug, livre, cap: armazena };
      });
  };

  const comprar = async (entryId, slug, containerId, qtdParam) => {
    setErroCompra(null);
    setFeedback(null);
    const qtd = Math.max(1, qtdParam || 1);
    /* CARGA MÁXIMA (07/11/2026): a compra que passaria de 100% nem vai ao
       banco. A mesma conta da trava central (cargaEstourouCom). */
    if (typeof window.cargaEstourouCom === 'function') {
      const atr = pjSelecionado ? atributosEfetivosPJ(pjSelecionado) : {};
      const antes = (inventario && inventario.itens) || [];
      const depois = [...antes, { instanceId: '__compra', slug, quantidade: qtd, containerId: containerId || null }];
      if (window.cargaEstourouCom(antes, depois, catalogoBySlug, atr.forca, atr.fisico)) {
        setErroCompra({ entryId, motivo: 'carga_maxima' });
        return;
      }
    }
    setComprando(entryId);
    const { data, error } = await supabaseClient.rpc('comprar_item', {
      p_pj_id: selectedId,
      p_entry_id: entryId,
      p_quantidade: qtd,
      p_container_id: containerId || null,
    });
    setComprando(null);
    if (error || !data?.ok) {
      const motivo = data?.motivo || error?.message || 'erro_desconhecido';
      setErroCompra({ entryId, motivo, info: data });
      return;
    }
    // Optimistic update: decrementa o estoque local IMEDIATAMENTE pra
    // o card refletir o novo estado sem esperar o roundtrip. Estoque
    // null = infinito, não decrementa. O `recarregarLoja` abaixo roda
    // depois como safety net (sobrescreve com a verdade do servidor).
    setLoja((prev) => {
      if (!prev?.ok || !Array.isArray(prev.estoque)) return prev;
      return {
        ...prev,
        estoque: prev.estoque.map((entry) => {
          if (entry.entryId !== entryId) return entry;
          if (entry.estoque == null) return entry;
          return { ...entry, estoque: Math.max(0, Number(entry.estoque) - qtd) };
        }),
      };
    });

    /* A PEÇA RARA (30/12/2026, usuário: "Compra e saque: Dê peças aleatórias
       com baixa probabilidade"): uma chance por compra de UMA unidade vir de
       material raro — pecaRaraNaCompra (01-core/game-data.jsx). Sem aviso
       flutuante: a linha vai para o registro da mesa. */
    const classeRara = window.pecaRaraNaCompra ? window.pecaRaraNaCompra(catalogoBySlug[slug]) : null;
    if (classeRara && window.alterarInventario && window.marcarPecaRara) {
      const g = await window.alterarInventario(selectedId, (inv) => window.marcarPecaRara(inv, slug, classeRara) || inv);
      if (g && g.ok && historiaDaLoja) {
        const item = (catalogoBySlug[slug] || {}).nome || slug;
        const quem = String((pjSelecionado && pjSelecionado.nome) || '').split(' ')[0] || (en ? 'Someone' : 'Alguém');
        supabaseClient.rpc('registrar_evento_mesa', {
          p_historia_id: historiaDaLoja, p_tipo: 'item',
          p_texto: en ? quem + ' found that the ' + item + ' is made of rare material.' : quem + ' notou que ' + item + ' é de material raro.',
          p_meta: { acao: 'peca_rara', item, slug },
        }).then(({ error: e }) => { if (e) console.error('[loja] log da peça rara falhou:', e); });
      }
    }
    // Sucesso: recarrega PJ + loja (canonicaliza com o servidor)
    await recarregarPj(selectedId);
    await recarregarLoja(selectedId);
    setCompraAberta(null);
    /* SEM O AVISO FLUTUANTE (03/12/2026, usuário: 'Na página "loja" remova a
       mensagem flutuante após comprar, retirar item'): o item já aparece no
       inventário e a vitrine se atualiza. */
  };

  const nomeDoAnuncio = (a) => (catalogoBySlug[a.slug] && catalogoBySlug[a.slug].nome) || a.item_nome || a.slug;
  const comprarAnuncio = async (a, qtd) => {
    setAnuncioOcupado(true); setAnuncioErro(null);
    const { data, error } = await supabaseClient.rpc('comprar_item_anunciado', {
      p_anuncio_id: a.id, p_pj_id: isMestre ? null : selectedId, p_quantidade: qtd || null,
    });
    setAnuncioOcupado(false);
    if (error || !data || !data.ok) { setAnuncioErro(motivoAnuncioLabel((data && data.motivo) || (error && error.message), lang)); carregarAnuncios(); return; }
    setAnuncioAberto(null);
    if (!isMestre) await recarregarPj(selectedId);
    await carregarAnuncios();
    // Sem aviso flutuante (03/12/2026, usuário).
  };
  const retirarAnuncio = async (a) => {
    setAnuncioOcupado(true); setAnuncioErro(null);
    const { data, error } = await supabaseClient.rpc('retirar_item_loja', { p_anuncio_id: a.id });
    setAnuncioOcupado(false);
    if (error || !data || !data.ok) { setAnuncioErro(motivoAnuncioLabel((data && data.motivo) || (error && error.message), lang)); carregarAnuncios(); return; }
    setAnuncioAberto(null);
    if (a.vendedor_pj_id === selectedId) await recarregarPj(selectedId);
    await carregarAnuncios();
    // Sem aviso flutuante (03/12/2026, usuário).
  };

  // ── Render ────────────────────────────────────────────────
  const carregando = pjs === null || catalogo === null || (pjs.length > 0 && loja === null);
  const semHistoria = loja && loja.ok === false && loja.motivo === 'sem_historia';
  const estoqueLoja = (loja?.ok && Array.isArray(loja.estoque)) ? loja.estoque : [];

  /* ESTOQUE ZERO NÃO VAI À VITRINE (26/10/2026, pedido do usuário: "itens que
     chegar a 0 de quantidade de estoque na loja, desaparecem, só aparecem
     aqueles com no mínimo 1 de estoque"). A linha continua no `estoque_loja`
     do Mestre — é lá que ele repõe —, mas o balcão só mostra o que se pode
     levar hoje. Entrada SEM estoque é estoque ILIMITADO (o mercador tem
     quantos quiser) e continua aparecendo: zero é um número, ausente não.

     O campo é `estoque`, e não `quantidade` (29/10/2026): a entrada do balcão
     vem de `estoque_loja_flat` com { entryId, slug, estoque, … } — é o que
     a janela de compra lê e o que a compra debita.
     Lendo `quantidade`, que nunca existe nessa linha, o filtro era sempre
     verdadeiro e o item esgotado seguia na vitrine. */
  const temEstoque = (e) => e.estoque == null || Number(e.estoque) >= 1;
  const entradas = estoqueLoja.filter((e) => catalogoBySlug[e.slug] && temEstoque(e));
  const vitrine = [
    ...entradas.map((entry) => {
      const cat = catalogoBySlug[entry.slug];
      // O mesmo preço do pacote da janela de compra (29/10/2026).
      const preco = window.precoDaEntrada
        ? Number(window.precoDaEntrada(entry, cat, catalogoBySlug))
        : (entry.preco_latao_override != null ? Number(entry.preco_latao_override) : Number(cat.valor_latao || 0));
      return { chave: 'e:' + entry.entryId, tipo: 'estoque', cat, nome: cat.nome, preco, semMoeda: totalLatao < preco,
        abrir: () => { setErroCompra(null); setCompraAberta(entry.entryId); } };
    }),
    // Os itens dos aventureiros depois, na mesma vitrine (02/10/2026).
    ...anuncios.map((a) => {
      const meu = !!authUid && a.vendedor_user_id === authUid;
      const preco = Number(a.preco_latao) || 0;
      return { chave: 'a:' + a.id, tipo: 'anuncio', anuncio: a, cat: catalogoBySlug[a.slug] || null, nome: nomeDoAnuncio(a), preco,
        semMoeda: !meu && !isMestre && totalLatao < preco,
        abrir: () => { setAnuncioErro(null); setAnuncioAberto(a.id); } };
    }),
  ];
  const aviso = (texto, icone) => (
    <div className="loja-warn-empty">
      {icone && <i className={'ti ' + icone} aria-hidden="true" />}
      <span>{texto}</span>
    </div>
  );

  return (
    <div className="loja" style={{ display: 'contents' }}>
      <ModalShell
        title={<><i className="ti ti-building-store det-title-ic" aria-hidden="true" /> {en ? 'Shop' : 'Loja'}</>}
        lang={lang} size="lg" extraClass="modal-vitrine" onClose={onClose}
        footerCenter={pjSelecionado && typeof PesoNoRodape === 'function'
          ? <div className="fp3-rodape-trilho"><PesoNoRodape carga={carga} lang={lang} /></div> : null}>
      {feedback && <div className="loja-feedback">{feedback}</div>}

      {/* O que os aventureiros pagaram pelos itens deste PJ (02/10/2026). Só o
          dono resgata — o Mestre, vendo a loja do jogador, não vê o botão. */}
      {!isMestre && Number(pjSelecionado?.vendas_a_resgatar) > 0 && (
        <div className="loja-resgate" role="status">
          <i className="ti ti-coins" aria-hidden="true" />
          <span className="loja-resgate-texto">
            {en ? 'You have ' : 'Você tem '}
            <MoedaPills latao={Number(pjSelecionado.vendas_a_resgatar)} lang={lang} tamanho="sm" />
            {en ? ' in sales to collect' : ' em vendas para resgatar'}
          </span>
          <button type="button" className="btn-primary btn-sm" onClick={resgatarVendas} disabled={resgatando} data-resgatar>
            {resgatando ? <i className="ti ti-loader" aria-hidden="true" /> : (en ? 'Collect' : 'Resgatar')}
          </button>
          {resgateErro && <span className="loja-resgate-erro" role="alert">{resgateErro}</span>}
        </div>
      )}

      {error ? (
        <div className="admin-error"><div className="err-msg">{error}</div></div>
      ) : carregando ? (
        <Carregando lang={lang} />
      ) : pjs.length === 0 ? (
        aviso(en ? 'Open a character\'s sheet to enter its shop' : 'Abra a ficha de um personagem para acessar a loja dele')
      ) : lojaEmManutencao ? (
        /* Fechada: nem lista, nem botão de comprar (15/09/2026). */
        aviso(en
          ? 'The shop is closed: the Game Master is updating it.'
          : 'A loja está fechada: o Mestre está atualizando o estoque.', 'ti-lock')
      ) : semHistoria || vitrine.length === 0 ? (
        aviso(en ? 'The Game Master has not listed any items yet' : 'O mestre ainda não disponibilizou itens à venda')
      ) : (
        <VitrineDaLoja itens={vitrine} lang={lang} onAbrir={(v) => { setAcaoLoja(null); v.abrir(); }} />
      )}
      </ModalShell>

      {anuncioAberto && (() => {
        const a = anuncios.find((x) => x.id === anuncioAberto);
        if (!a) return null;
        const meu = !!authUid && a.vendedor_user_id === authUid;
        return (
          <AnuncioLojaModal anuncio={a} cat={catalogoBySlug[a.slug] || null} lang={lang}
            podeComprar={!meu && (isMestre || !!selectedId)}
            podeRetirar={meu || !!isMestre}
            compraDoMestre={!!isMestre}
            ocupado={anuncioOcupado} erro={anuncioErro}
            totalLatao={totalLatao} moedasHeld={moedas}
            onComprar={(qtd) => comprarAnuncio(a, qtd)}
            onRetirar={() => retirarAnuncio(a)}
            acaoInicial={acaoLoja}
            onClose={() => { setAnuncioAberto(null); setAnuncioErro(null); setAcaoLoja(null); }} />
        );
      })()}

      {compraAberta && (() => {
        const entry = estoqueLoja.find((e) => e.entryId === compraAberta);
        const cat = entry ? catalogoBySlug[entry.slug] : null;
        if (!entry || !cat) return null;
        const exigeRecip = cat.grupo === 'Consumíveis' || cat.grupo === 'Moedas';
        return (
          <CompraLojaModal
            entry={entry}
            cat={cat}
            catBySlug={catalogoBySlug}
            lang={lang}
            totalLatao={totalLatao}
            moedasHeld={moedas}
            livreS={livreS}
            livreL={livreL}
            recipientes={exigeRecip ? recipientesCompativeis(cat) : []}
            comprando={comprando === entry.entryId}
            erro={erroCompra?.entryId === entry.entryId ? erroCompra : null}
            onConfirm={(qtd, recipienteId) => comprar(entry.entryId, entry.slug, recipienteId || null, qtd)}
            acaoInicial={acaoLoja}
            onClose={() => { setCompraAberta(null); setErroCompra(null); setAcaoLoja(null); }}
          />
        );
      })()}
    </div>
  );
}


Object.assign(window, {
  LojaJogador, VitrineDaLoja, ajustarVitrine, CompraLojaModal, AnuncioLojaModal, motivoAnuncioLabel,
});