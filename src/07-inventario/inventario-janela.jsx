/* eslint-disable react-refresh/only-export-components -- projeto expõe globais via window */
import React from 'react';

/* ============================================================
   inventario-janela.jsx — o Inventário é uma janela (23/12/2026)
   ============================================================
   "A página 'inventário' vai ser a partir de agora um modal. Atualmente
    devido a possibilidade de vários tamanhos de tela, ela fica
    inconsistente. Então teremos tamanhos de modal padrão para navegação,
    tablet e celular." (usuário) — dos três modelos, o 2, "Em uso e
    guardados", com as casas por recipiente.

   Três tamanhos, e só três (index.css, .modal-inventario): computador até
   1640 × 1100, tablet 720 (até 899px) e celular a tela toda (até 768px).
   SEM BARRA DE ROLAGEM nos Guardados (23/12/2026, usuário: "Evite usar barra de
   rolagem no modal. Aumente sua altura."): ajustarJanela mede o espaço e escolhe
   a maior casa que cabe. O Em uso rola: "do lado esquerdo, pode ser um item por
   linha e ali pode usar barra de rolagem".

   EM USO, à esquerda: tudo que está no corpo, em linhas com a pintura.
   GUARDADOS, à direita: cada recipiente com o seu nome, as casas do porte
   dele e o que há dentro. Desde 03/12/2026 nenhum item fica solto, então a
   grade única de 70 casas mostrava a mochila e 69 vazias.
   Animais, Imóveis, Transportes e Instrumentos são seções ali mesmo, sem aba
   ("Não teremos aba para imóveis, etc, os itens vão aparecer no mesmo
   modal"), e só existem quando há algo nelas. No celular tudo é linha
   (09/12/2026), em duas abas: Em uso e Guardados.

   Esta peça só desenha. Os dados, as regras e as janelas do item seguem no
   InventarioList (inventario.jsx), que a monta com a prop `janela`.
   ============================================================ */

// Da cabeça aos pés, com as mãos na frente: arma e escudo são o que mais se procura.
const ORDEM_DO_CORPO = ['mao', 'cabeca', 'rosto', 'orelha', 'pescoco', 'ombro', 'costas', 'dorso', 'peito',
  'braco', 'luva', 'dedo', 'cintura', 'perna', 'canela', 'pe', 'alforje', 'saque'];

const estaEmUso = (it) => !!(it && (it.equipado || it.slot || it.vestido || it.montado));

/* Separa a mochila no que a janela mostra. Pura.
   emUso       no corpo (o animal montado fica na aba dele)
   recipientes [{ inst, filhos, casas }] — em uso primeiro, e o que está dentro
               de outro (a mochila no alforje, dado antigo: hoje a regra não
               deixa) também, senão o conteúdo dele sumia da vista; o que mora nos blocos (a Casa) fica no bloco
   soltos      fora de recipiente e fora de uso (dado de antes de 03/12/2026)
   blocos      [{ chave, pt, en, itens }], só os que têm item */
function separarInventario(itens, catalogoBySlug) {
  const cats = catalogoBySlug || {};
  const lista = (Array.isArray(itens) ? itens : []).filter(Boolean);
  const bloco = (it) => window.blocoDoGrupo((cats[it.slug] || {}).grupo);
  const fora = lista.filter((it) => !it.containerId);
  const regiao = (it) => {
    const r = String(window.vesteSlotDe(it.vesteSlot || String(it.slot || '').replace(/_[de]$/, '')) || '');
    const i = ORDEM_DO_CORPO.indexOf(r);
    return i < 0 ? ORDEM_DO_CORPO.length : i;
  };
  const casa = (it) => (Number.isInteger(it.casa) ? it.casa : 1e9);
  const emUso = fora.filter((it) => estaEmUso(it) && !(it.montado || bloco(it) === 'animais'))
    .sort((a, b) => regiao(a) - regiao(b) || casa(a) - casa(b));
  const noCorpo = new Set(emUso);
  /* O IMÓVEL MOSTRA AS SUAS CASAS (27/12/2026, usuário: "porque não vejo os
     slots do imóvel do nihil?"). Ele morava só no bloco Imóveis, como uma
     pintura, e o que guardava não aparecia em lugar nenhum. Agora é seção de
     recipiente como a mochila; os outros blocos (animais, transportes,
     instrumentos) seguem como estavam. */
  const ehBolsa = (it) => window.ehContainer(cats[it.slug]) && (!bloco(it) || bloco(it) === 'imoveis');
  const recipientes = [];
  const vistos = new Set();
  const juntar = (inst) => {
    if (vistos.has(inst.instanceId)) return;           // dado torto: um dentro do outro em círculo
    vistos.add(inst.instanceId);
    const c = window.capacidadeContainer(inst, lista, cats);
    const filhos = [...c.filhos].sort((a, b) => casa(a) - casa(b));
    recipientes.push({ inst, filhos, casas: Math.max(c.casas, c.usadas) });
    filhos.filter(ehBolsa).forEach(juntar);
  };
  fora.filter(ehBolsa)
    .sort((a, b) => (noCorpo.has(b) ? 1 : 0) - (noCorpo.has(a) ? 1 : 0) || casa(a) - casa(b))
    .forEach(juntar);
  const soltos = fora.filter((it) => !noCorpo.has(it) && !bloco(it) && !window.ehContainer(cats[it.slug]));
  const blocos = (window.INV_BLOCOS || [])
    .map((b) => ({ ...b, itens: fora.filter((it) => bloco(it) === b.chave && !noCorpo.has(it) && !ehBolsa(it)).sort((x, y) => casa(x) - casa(y)) }))
    .filter((b) => b.itens.length > 0);
  return { emUso, recipientes, soltos, blocos };
}

/* O TAMANHO QUE CABE. Pura: recebe a largura MÁXIMA da janela, a altura da área
   (px) e as casas de cada seção de Guardados. Experimenta cada número de
   colunas, com a maior casa que cabe sem rolar, e fica com a melhor mistura de
   casa grande e fileira cheia. A janela fecha na largura exata da grade
   (23/12/2026, usuário: "faça com que ele fique bem ajustado horizontalmente,
   vejo que está sobrando um espaço do lado direito"). As medidas fixas são as do
   index.css (.invj). Devolve também as fileiras: [[índice da seção, colunas]]. */
const VAO = 6, VAO_SECAO = 14, TOPO = 34, BORDA = 28, LADO = 36, BARRA = 12;
const CASA = [44, 104], CASA_ROLANDO = 56, USO = 340;
function encaixar(secoes, cols) {
  const largura = (n) => Math.min(Math.max(n, 1), cols);
  const fileiras = [];
  // As largas primeiro, as estreitas nos vãos; depois tudo volta à ordem do inventário.
  secoes.map((n, i) => ({ n, i })).sort((a, b) => largura(b.n) - largura(a.n) || a.i - b.i).forEach((x) => {
    const w = largura(x.n);
    let f = fileiras.find((y) => y.livre >= w);
    if (!f) { f = { livre: cols, linhas: 1, itens: [] }; fileiras.push(f); }
    f.livre -= w;
    f.linhas = Math.max(f.linhas, Math.ceil(x.n / cols));
    f.itens.push(x);
  });
  fileiras.forEach((f) => f.itens.sort((a, b) => a.i - b.i));
  return fileiras.sort((a, b) => a.itens[0].i - b.itens[0].i);
}
function ajustarJanela({ larguraMax, altura, secoes }) {
  const larguraUso = Math.min(USO, Math.round(larguraMax * 0.42));
  const paraCasas = larguraMax - larguraUso - LADO;
  const maxCols = (casa, espaco = paraCasas) => Math.max(1, Math.floor((espaco + VAO) / (casa + VAO)));
  const alturaDe = (fs, casa) => fs.reduce((t, x) => t + TOPO + x.linhas * casa + (x.linhas - 1) * VAO, 0) + Math.max(0, fs.length - 1) * VAO_SECAO;
  const fechar = (cols, casa, fs, rola) => ({
    larguraUso, casa, cols, rola,
    largura: larguraUso + LADO + cols * (casa + VAO) - VAO + (rola ? BARRA : 0),
    /* Cada recipiente na largura EXATA das casas dele. A última da fileira ia
       até a borda, e um frasco de uma casa parecia ter quatro (27/12/2026,
       usuário: "parece que o frasco está ocupando 4 espaços"); o mínimo de
       duas, para o nome caber, saiu no mesmo dia ('O item "frasco" só possui
       1 casa, mas no inventário ele está ocupando 2'): o nome encurta com
       reticências e o balão o diz inteiro. */
    fileiras: fs.map((x) => x.itens.map(({ n, i }) => [i, Math.min(Math.max(n, 1), cols)])),
  });
  let melhor = null;
  const teto = maxCols(CASA[0]);
  for (let cols = Math.min(6, teto); cols <= teto; cols++) {
    const fs = encaixar(secoes, cols);
    let casa = Math.min(CASA[1], Math.floor((paraCasas + VAO) / cols) - VAO);
    while (casa >= CASA[0] && alturaDe(fs, casa) > altura - BORDA) casa--;
    if (casa < CASA[0]) continue;
    /* O vazio conta CASA A CASA, inclusive a sobra da última linha de um
       recipiente que quebra (27/12/2026, usuário: "Você diminuiu a quantidade
       de colunas de 8 para 6, porque?"). Contando só o fim das fileiras, seis
       colunas pareciam cheias com a Mochila de 8 partida em 6 + 2, e ganhavam
       das oito que a mostram inteira. */
    const casasNaGrade = fs.reduce((t, x) => t + x.linhas * cols, 0);
    const casasCheias = fs.reduce((t, x) => t + x.itens.reduce((s, y) => s + Math.max(y.n, 1), 0), 0);
    const vazio = casasNaGrade ? 1 - casasCheias / casasNaGrade : 0;
    const nota = casa * (1 - 0.35 * vazio);
    if (!melhor || nota > melhor.nota + 0.001) melhor = { nota, cols, casa, fs };
  }
  if (melhor) return fechar(melhor.cols, melhor.casa, melhor.fs, false);
  // Nem no mínimo cabe: vai rolar, então a imagem não precisa ser a menor.
  const cols = maxCols(CASA_ROLANDO, paraCasas - BARRA);
  return fechar(cols, Math.floor((paraCasas - BARRA + VAO) / cols) - VAO, encaixar(secoes, cols), true);
}

function nomeNaLinha(it, cat) {
  if (!cat) return it.slug;
  const b = window.bonusDoItem(it);
  return window.nomeComVeneno(window.nomeDaPecaFabricada(it, cat), it) + (b > 0 ? ' +' + b : '');
}

function LinhaDoItem({ it, cat, lang, onAbrir, recebe = false, pintura = null }) {
  const en = lang === 'en';
  const q = window.quantidadeDe(it);
  return (
    <button type="button" className="invj-linha" data-item={it.instanceId}
      data-recipiente-id={recebe ? it.instanceId : undefined} onClick={() => onAbrir(it.instanceId)}>
      <span className="invj-pintura" aria-hidden="true">
        <window.ItemIcone cat={cat} icon={window.invItemIcon(cat)} brilho={window.brilhoDoItem(cat, it)} pintura={pintura} />
      </span>
      <span className="invj-nome">{nomeNaLinha(it, cat)}</span>
      {window.estaAVenda(it) && (
        <span className="inv-pill inv-pill--venda" role="img" aria-label={en ? 'For sale' : 'À venda'}><i className="ti ti-tag" aria-hidden="true" /></span>
      )}
      {q > 1 && <span className="invj-qtd">×{q}</span>}
    </button>
  );
}

/* O nome do recipiente abre a janela dele (descrição, equipar, guardar…); o
   número é de casas, o limite que o porte dá (3, 4, 6, 8, 15 ou 30). */
function TopoDoRecipiente({ inst, cat, usadas, casas, onAbrir }) {
  return (
    <button type="button" className="invj-topo" data-recipiente-id={inst.instanceId} onClick={() => onAbrir(inst.instanceId)}>
      <span className="invj-topo-nome">{nomeNaLinha(inst, cat)}</span>
      <span className="invj-topo-num">{usadas}/{casas}</span>
    </button>
  );
}

function InventarioJanela({ itens, catalogoBySlug, lang, carga, onAbrir, onMoverCasa, onGuardarEm, longeDe, acoes = null, aviso = null, onClose }) {
  const en = lang === 'en';
  const { ModalShell } = window;
  const celular = window.useEmLinhasNoCelular();
  const [aba, setAba] = React.useState('uso');   // só no celular
  const partes = React.useMemo(() => separarInventario(itens, catalogoBySlug), [itens, catalogoBySlug]);
  const { emUso, recipientes, soltos, blocos } = partes;
  const cat = (it) => catalogoBySlug[it.slug];

  const abas = [
    { id: 'uso', rotulo: en ? 'In use' : 'Em uso' },
    { id: 'guardados', rotulo: en ? 'Stored' : 'Guardados' },
  ];
  // Tudo que é seção de Guardados, na ordem em que aparece.
  const secoes = [
    ...recipientes.map(({ inst, filhos, casas: n }) => ({ chave: inst.instanceId, inst, lista: filhos, n })),
    ...blocos.map((b) => ({ chave: b.chave, nome: en ? b.en : b.pt, lista: b.itens, n: b.itens.length })),
    ...(soltos.length ? [{ chave: 'soltos', nome: en ? 'Loose' : 'Soltos', lista: soltos, n: soltos.length, soltos: true }] : []),
  ];

  /* A altura vem da área (cabeçalho e rodapé já descontados); a largura vem da
     TELA, porque a da janela é resultado desta conta. */
  const areaRef = React.useRef(null);
  const [area, setArea] = React.useState(null);
  React.useLayoutEffect(() => {
    const el = areaRef.current;
    if (!el || celular) return undefined;
    const medir = () => {
      const tela = window.innerWidth || 1366;
      const l = Math.min(tela <= 899 ? 720 : 1640, tela - 32) - 2;
      setArea((a) => (a && a.l === l && a.a === el.clientHeight ? a : { l, a: el.clientHeight }));
    };
    medir();
    window.addEventListener('resize', medir);
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(medir);
    if (ro) ro.observe(el);
    return () => { window.removeEventListener('resize', medir); if (ro) ro.disconnect(); };
  }, [celular]);
  const medidas = ajustarJanela({ larguraMax: (area && area.l) || 1300, altura: (area && area.a) || 780, secoes: secoes.map((x) => x.n) });
  // No <html>, e não na janela: a do "Carregando" já abre na largura da última vez.
  React.useLayoutEffect(() => {
    if (area) document.documentElement.style.setProperty('--invj-largura', (medidas.largura + 2) + 'px');
  }, [area, medidas.largura]);
  const emOrdem = celular ? secoes : medidas.fileiras.flat().map(([i, colunas]) => ({ ...secoes[i], colunas }));

  const linhas = (lista) => lista.map((it) => (
    <LinhaDoItem key={it.instanceId} it={it} cat={cat(it)} lang={lang} onAbrir={onAbrir} recebe={window.ehContainer(cat(it))}
      pintura={window.arteDoFrasco ? window.arteDoFrasco(it, cat(it), itens, catalogoBySlug) : null} />
  ));
  const casas = (props) => (
    <window.InvItemsTable itens={itens} catalogoBySlug={catalogoBySlug} lang={lang} semFerramentas
      onAbrirDetalhes={onAbrir} onMoverCasa={onMoverCasa} onGuardarEm={onGuardarEm} {...props} />
  );

  const emUsoEl = (
    <section className="invj-uso" aria-label={en ? 'In use' : 'Em uso'}>
      {!celular && (
        <h4 className="invj-rotulo"><span>{en ? 'In use' : 'Em uso'}</span><span>{emUso.length}</span></h4>
      )}
      {emUso.length ? linhas(emUso) : <p className="invj-vazio">{en ? 'Nothing equipped.' : 'Nada equipado.'}</p>}
    </section>
  );
  const guardadosEl = (
    <section className="invj-guardados" aria-label={en ? 'Stored' : 'Guardados'}>
      {emOrdem.map(({ chave, inst, nome, lista, n, colunas, soltos: solto }) => {
        // Imóvel longe, animal, transporte: olha-se, não se arrasta.
        const parado = inst ? !!(longeDe && longeDe(inst)) : !solto;
        return (
          <div key={chave} className="invj-recipiente" data-secao={chave} data-recipiente-id={inst ? inst.instanceId : undefined}
            style={celular ? undefined : { gridColumn: 'span ' + colunas }}>
            {inst ? <TopoDoRecipiente inst={inst} cat={cat(inst)} usadas={lista.length} casas={n} onAbrir={onAbrir} />
              : <h4 className="invj-rotulo"><span>{nome}</span><span>{lista.length}</span></h4>}
            {celular ? linhas(lista) : casas({
              ...(inst ? { lugar: inst.instanceId } : { itens: lista, onMoverCasa: null }),
              casasFixas: n, ...(parado ? { onMoverCasa: null, onGuardarEm: null } : {}),
            })}
          </div>
        );
      })}
      {!secoes.length && <p className="invj-vazio">{en ? 'Nothing stored.' : 'Nada guardado.'}</p>}
    </section>
  );

  return (
    <ModalShell
      title={<><i className="ti ti-treasure-chest det-title-ic" aria-hidden="true" /> {en ? 'Inventory' : 'Inventário'}</>}
      lang={lang} size="lg" extraClass="modal-inventario is-pronta" onClose={onClose}
      headerExtra={acoes}
      trilho={celular
        ? <window.AbasDoFormulario abas={abas} ativa={aba} onTrocar={setAba} rotulo={en ? 'Inventory' : 'Inventário'} /> : null}
      footerCenter={<div className="fp3-rodape-trilho"><window.PesoNoRodape carga={carga} lang={lang} /></div>}>
      <div className="invj" ref={areaRef} style={celular ? undefined : {
        '--inv-casa': medidas.casa + 'px', '--invj-cols': medidas.cols, '--invj-uso': medidas.larguraUso + 'px',
      }}>
        {(!celular || aba === 'uso') && emUsoEl}
        {(!celular || aba === 'guardados') && guardadosEl}
      </div>
      {aviso}
    </ModalShell>
  );
}

Object.assign(window, { InventarioJanela, separarInventario, ajustarJanela });
