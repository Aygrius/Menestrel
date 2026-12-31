/* ============================================================
   [10] CONFECÇÃO — a cadeia de fabricação à vista, e a bancada (30/12/2026)
   ============================================================
   Pedido do usuário: 'Faça uma página entre "configurações" e "jogadores"
   chamada de Diagrama de Confecção, e crie um diagrama com todos os itens
   fabricáveis.'

   MUDOU DE LUGAR E GANHOU O DADO (30/12/2026, usuário: 'No diagrama será
   possível clicar para rolar o dado e testar a habilidade para fabricar um
   equipamento ou item, caso falhe, os itens vão ser gasto e o item não será
   criado. Vamos mudar o Digrama de Confecção para ficar ao lado de "Loja",
   dentro da ficha, e o nome será apenas "Confecção".'). É uma JANELA da ficha
   (janela 'confeccao', 11-ficha/ficha.jsx; tamanho fixo em .modal-confeccao), que entrega a `bancada`: a
   mochila, as habilidades e o `onFabricar` — é a ficha que rola o d20, paga
   o material e põe a peça em construção (pedirFabricacao). Sem `bancada` a
   página só mostra.

   O QUADRO: uma coluna por nível da cadeia (Primário, Secundário, …), da
   matéria-prima à esquerda ao produto à direita. O nível não se digita: sai
   das receitas (niveisDaCadeia, 01-core/fabricacao.jsx).

   TRÊS GESTOS, UM SINAL CADA:
     · passar o ponteiro acende a cadeia do item (o resto apaga);
     · clicar FOCA: ficam só os materiais dele (para trás, até o primário),
       ligados por fios — o que ele vira não aparece (31/12/2026); o passe do
       topo diz o teste, o tempo, o rende e a ferramenta;
     · o grupo recorta o quadro: abre sempre em UM grupo (30/12/2026,
       usuário: 'Não precisa carregar todos os itens de uma vez só, remova o
       filtro "Tudo". Remova o botão "Buscar item".').
   Ouro só no item escolhido e nos fios que tocam nele (--vivo = o que está
   vivo); o resto da cadeia fica na régua.

   A página não grava nada sozinha. Lê receitas, itens e habilidades.
   ============================================================ */

const { useState: useStateDC, useEffect: useEffectDC, useMemo: useMemoDC, useRef: useRefDC, useLayoutEffect: useLayoutEffectDC, useCallback: useCallbackDC } = React;
const _dc = (nome) => (typeof window !== 'undefined' ? window[nome] : undefined);

/* O grupo do quadro: o do catálogo, com os livros à parte (são 181 dos 220
   "Itens", e o usuário os nomeou: "alimentos, roupas, instrumentos musicais,
   jóias, armaduras, armas, livros"). */
function grupoNoDiagrama(cat, en) {
  if (!cat) return en ? 'Other' : 'Outros';
  if (String(cat.base || '').startsWith('livro')) return en ? 'Books' : 'Livros';
  return cat.grupo || (en ? 'Other' : 'Outros');
}

/* O SUBGRUPO DO ITEM FINAL (31/12/2026, usuário: 'clico em "Armaduras" abre as
   opções "Armadura Leve", "Armadura Média", "Armadura Pesada", ao clicar em
   "Armadura Leve" abre todas as opções de armaduras leves que dá para
   fabricar'). Armadura pela classe de peso, arma pelo grupo de armas, roupa
   pela casa do corpo, livro pelo tipo de livro. O resto não tem subgrupo ('':
   a lista do grupo abre direto nos itens — o Banquete é um clique). */
const DC_CLASSE_ARMADURA = { L: ['Armadura Leve', 'Light Armor'], M: ['Armadura Média', 'Medium Armor'], P: ['Armadura Pesada', 'Heavy Armor'] };
function subgrupoNoDiagrama(cat, en) {
  if (!cat) return '';
  if (String(cat.base || '').startsWith('livro')) {
    const b = (_dc('BASES_ITEM') || []).find((x) => x.slug === cat.base);
    return (b && b.nome) || '';
  }
  if (cat.grupo === 'Armaduras') {
    const c = DC_CLASSE_ARMADURA[cat.tipo_armadura];
    if (c && cat.slot_equip) return en ? c[1] : c[0];
    return !cat.slot_equip && cat.conjunto ? (en ? 'Sets' : 'Conjuntos') : (en ? 'Others' : 'Outras');
  }
  if (cat.grupo === 'Armas') {
    const g = (_dc('GRUPOS_ARMAS') || []).find((x) => x.sigla === cat.grupo_armas);
    return g ? (en ? g.nomeEn || g.nome : g.nome) : (en ? 'Others' : 'Outras');
  }
  if (cat.grupo === 'Vestimentas' && cat.slot_equip) {
    const rot = (_dc('SLOT_LABELS') || {})[en ? 'en' : 'pt'] || {};
    return rot[cat.slot_equip] || cat.slot_equip;
  }
  return '';
}

/* O MENU DE CADA GRUPO: os itens FINAIS dele (os que não entram em nenhum
   outro), por subgrupo → [{ sub, itens: [nó] }]. Puro. */
function menuDosFinais(nos, grafo, grupo, en) {
  const porSub = {};
  (nos || []).forEach((n) => {
    if (n.grupo !== grupo || !grafo.porSlug[n.slug] || (grafo.filhos[n.slug] || []).length) return;
    const sub = subgrupoNoDiagrama(n.cat, en);
    (porSub[sub] = porSub[sub] || []).push(n);
  });
  return Object.keys(porSub).sort((a, b) => (a === '') - (b === '') || a.localeCompare(b, 'pt-BR'))
    .map((sub) => ({ sub, itens: porSub[sub].sort((a, b) => a.cat.nome.localeCompare(b.cat.nome, 'pt-BR')) }));
}

/* A CADEIA EM GRAFO (puro): quem entra em quem.
   `arestas`: { de, para, qtd, alt } — material → produto; `alt` marca o
   material à escolha ("2 Penas quaisquer"). A ferramenta não é aresta: não
   vira o produto, e fica no passe. */
function grafoDaCadeia(receitas) {
  const mats = _dc('materiaisDaReceita') || (() => []);
  const porSlug = {};
  const arestas = [];
  const pais = {};    // produto → materiais
  const filhos = {};  // material → produtos
  (receitas || []).forEach((r) => {
    if (!r || !r.resultado_slug) return;
    porSlug[r.resultado_slug] = r;
    mats(r).forEach((m) => {
      if (m.ferramenta) return;
      const lista = m.slugs || [m.slug];
      lista.forEach((de) => {
        arestas.push({ de, para: r.resultado_slug, qtd: m.qtd, alt: lista.length > 1 });
        (pais[r.resultado_slug] = pais[r.resultado_slug] || []).push(de);
        (filhos[de] = filhos[de] || []).push(r.resultado_slug);
      });
    });
  });
  return { porSlug, arestas, pais, filhos };
}
/* Tudo o que entra no item (para trás) e tudo o que sai dele (para a frente).
   `soMateriais`: só o que entra — é o que o item EM FOCO mostra (31/12/2026,
   usuário: "Quando eu clico em um item, eu não quero saber o que ele pode
   virar, para isso eu volto para a lista"). */
function cadeiaDoItem(grafo, slug, soMateriais) {
  const visto = new Set([slug]);
  const andar = (mapa) => {
    const fila = [slug];
    const lado = new Set([slug]);
    while (fila.length) {
      const s = fila.pop();
      (mapa[s] || []).forEach((v) => { if (!lado.has(v)) { lado.add(v); visto.add(v); fila.push(v); } });
    }
  };
  andar(grafo.pais);
  if (!soMateriais) andar(grafo.filhos);
  return visto;
}

/* ── UM ITEM DO QUADRO ── */
function DiagramaItem({ no, estado, qtd, tem, falta, onFocar, onPassar, refDe }) {
  const Icone = _dc('ItemIcone');
  const icone = (_dc('invItemIcon') || (() => 'ti-box'))(no.cat);
  return (
    <button type="button" ref={refDe} data-slug={no.slug}
      className={'confeccao-item' + (estado ? ' is-' + estado : '')}
      aria-pressed={estado === 'foco'}
      onClick={() => onFocar(no.slug)}
      onPointerEnter={onPassar ? () => onPassar(no.slug) : undefined}
      onFocus={onPassar ? () => onPassar(no.slug) : undefined}>
      <span className="confeccao-item-arte" aria-hidden="true">
        {Icone ? <Icone cat={no.cat} icon={icone} /> : <i className={'ti ' + icone} />}
      </span>
      <span className="confeccao-item-nome">{no.cat.nome}</span>
      {/* Com a bancada, o material direto diz o que há na mochila: "3/20". */}
      {qtd ? (tem != null
        ? <span className={'confeccao-item-qtd' + (falta ? ' is-falta' : '')} aria-label={'tem ' + tem + ' de ' + qtd}>{tem}/{qtd}</span>
        : <span className="confeccao-item-qtd" aria-label={'quantidade ' + qtd}>{qtd}</span>) : null}
    </button>
  );
}

const VAO_DO_FOCO = 72;   // o vão entre as colunas em foco (.confeccao-quadro.is-foco, index.css)

/* ── OS FIOS DO FOCO ── medidos depois do desenho; refeitos quando o quadro
   muda de tamanho. Curva de Bézier da borda direita do material à esquerda
   do produto. */
function DiagramaFios({ quadroRef, nosRef, arestas, foco, token }) {
  const [fios, setFios] = useStateDC({ w: 0, h: 0, linhas: [] });
  const medir = useCallbackDC(() => {
    const quadro = quadroRef.current;
    if (!quadro) return;
    const base = quadro.getBoundingClientRect();
    /* A página inteira pode estar ampliada (zoom-ui): a medida de tela volta
       para a medida do desenho. */
    const escala = quadro.offsetWidth ? base.width / quadro.offsetWidth : 1;
    const linhas = [];
    /* O LEQUE LARGO (o Aço entra em 91 peças): em vez de 91 curvas saindo do
       mesmo ponto — uma faixa chapada —, um tronco reto no vão e um ramo curto
       para cada item. Os trechos coincidem e leem como um fio só. */
    const saidas = {};
    const entradas = {};
    arestas.forEach((a) => { saidas[a.de] = (saidas[a.de] || 0) + 1; entradas[a.para] = (entradas[a.para] || 0) + 1; });
    arestas.forEach((a) => {
      const de = nosRef.current[a.de];
      const para = nosRef.current[a.para];
      if (!de || !para) return;
      const r1 = de.getBoundingClientRect();
      const r2 = para.getBoundingClientRect();
      if (r2.left <= r1.right) return;   // mesma coluna ou para trás: sem fio
      const x1 = (r1.right - base.left) / escala;
      const y1 = (r1.top + r1.height / 2 - base.top) / escala;
      const x2 = (r2.left - base.left) / escala;
      const y2 = (r2.top + r2.height / 2 - base.top) / escala;
      /* O fio que salta um nível segue reto, na altura de onde saiu, por trás
         das colunas do meio, e só dobra no último vão — a curva cortada por
         uma linha de item parecia um fio partido. */
      const xc = Math.max(x1, x2 - VAO_DO_FOCO);
      const dx = (x2 - xc) * 0.5;
      const vivo = a.de === foco || a.para === foco;
      const denso = saidas[a.de] > 16 || entradas[a.para] > 16;
      const xt = x2 - (vivo ? 22 : 34);   // o tronco de ouro e o da régua não se sobrepõem
      linhas.push({
        chave: a.de + '>' + a.para,
        d: denso ? `M${x1.toFixed(1)},${y1.toFixed(1)} L${xt.toFixed(1)},${y1.toFixed(1)} L${xt.toFixed(1)},${y2.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)}` : `M${x1.toFixed(1)},${y1.toFixed(1)} L${xc.toFixed(1)},${y1.toFixed(1)} C${(xc + dx).toFixed(1)},${y1.toFixed(1)} ${(x2 - dx).toFixed(1)},${y2.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`,
        vivo,
        alt: a.alt && !denso,
      });
    });
    // Os de ouro por cima.
    linhas.sort((p, q) => (p.vivo ? 1 : 0) - (q.vivo ? 1 : 0));
    setFios({ w: quadro.offsetWidth, h: quadro.offsetHeight, linhas });
  }, [quadroRef, nosRef, arestas, foco]);
  useLayoutEffectDC(() => { medir(); }, [medir, token]);
  useEffectDC(() => {
    const quadro = quadroRef.current;
    if (!quadro || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => medir());
    ro.observe(quadro);
    return () => ro.disconnect();
  }, [quadroRef, medir]);
  if (!fios.linhas.length) return null;
  return (
    <svg className="confeccao-fios" width={fios.w} height={fios.h} viewBox={`0 0 ${fios.w} ${fios.h}`} aria-hidden="true">
      {fios.linhas.map((l) => (
        <path key={l.chave} d={l.d} className={'confeccao-fio' + (l.vivo ? ' is-vivo' : '') + (l.alt ? ' is-alt' : '')} />
      ))}
    </svg>
  );
}

/* ── O PASSE DO ITEM EM FOCO ── */
/* A BANCADA DO ITEM EM FOCO: o material de classe (quando a mochila fecha a
   conta com ele) e, travado, o que falta. O botão que rola o dado subiu para
   o rodapé da janela, ao lado do Voltar (30/12/2026: "O título fica no
   cabeçalho e os botões no rodapé."), e por isso o material escolhido e o
   estado moram na vista, que os entrega aqui. O que falta deixou de ser frase na bancada:
   é o balão do botão travado (30/12/2026: "essa mensagem 'Falta a
   habilidade: Artesanato' é um tooltip no botão 'fabricar'."). */
function DiagramaBancada({ receita, bancada, en, contra, setContra, falta, cat, catalogoBySlug, sagrar, setSagrar }) {
  const itens = bancada.itens || [];
  const classes = (_dc('classesDaReceita') || (() => []))(receita, itens);
  const r = bancada.resultado;
  const nomeContra = _dc('nomeContraTipo') || ((c) => c);
  /* A SAGRAÇÃO (31/12/2026): quem tem a magia escolhe o reagente, e a peça já
     nasce consagrada — regra em sagracaoDaPeca (01-core/fabricacao.jsx). */
  const magias = bancada.pjMagias || {};
  const consagra = (_dc('bonusDaSagracao') || (() => 0))(magias.sagracao) > 0 && (_dc('pecaSagravel') || (() => false))(cat);
  const reagentes = consagra ? (_dc('reagentesDaSagracao') || (() => []))(cat, itens, magias) : [];
  if (!classes.length && !consagra && (falta || !r)) return null;
  return (
    <div className="confeccao-bancada">
      {consagra && (
        <div className="confeccao-material" role="radiogroup" aria-label={en ? 'Consecration' : 'Sagração'}>
          <span className="mn-rotulo confeccao-material-rotulo">{en ? 'Consecration' : 'Sagração'}</span>
          {reagentes.length === 0
            ? <span className="confeccao-material-falta">{en ? 'Needs 3 doses of blood.' : 'Pede 3 doses de sangue.'}</span>
            : [null].concat(reagentes).map((g) => (
              <button key={g ? g.slug : 'sem'} type="button" role="radio" aria-checked={sagrar === (g ? g.slug : null)}
                className={'confeccao-pilula' + (sagrar === (g ? g.slug : null) ? ' is-on' : '')} onClick={() => setSagrar(g ? g.slug : null)}>
                {g ? (((catalogoBySlug || {})[g.slug] || {}).nome || g.slug) + ' · +' + g.bonus
                  + (g.contra ? ' · ' + (en ? 'against ' : 'contra ') + nomeContra(g.contra, en) : '')
                  : (en ? 'None' : 'Sem sagração')}
              </button>
            ))}
        </div>
      )}
      {classes.length > 0 && (
        <div className="confeccao-material" role="radiogroup" aria-label={en ? 'Material' : 'Material'}>
          {[null].concat(classes).map((c) => (
            <button key={c || 'comum'} type="button" role="radio" aria-checked={contra === c}
              className={'confeccao-pilula' + (contra === c ? ' is-on' : '')} onClick={() => setContra(c)}>
              {c ? (en ? 'Against ' : 'Contra ') + nomeContra(c, en) : (en ? 'Common' : 'Comum')}
            </button>
          ))}
        </div>
      )}
      {!falta && r && (
        <span className={'confeccao-resultado' + (r.ok && r.sucesso ? '' : ' is-falha')} role="status">
          {r.ok && r.sucesso ? (en ? r.nome + ' is being built.' : r.nome + ' está em construção.')
            : r.ok ? (en ? r.nome + ' failed: the materials are gone.' : r.nome + ' falhou: o material foi perdido.')
              : r.nome + ': ' + (r.motivo || (en ? 'not saved.' : 'não gravou.'))}
        </span>
      )}
    </div>
  );
}

function DiagramaPasse({ no, receita, grafo, nivel, catalogoBySlug, habsByKey, en, bancada, contra, setContra, falta, sagrar, setSagrar }) {
  const nomeDoNivel = _dc('nomeDoNivel') || String;
  const cel = [{ chave: 'nivel', rotulo: en ? 'Tier' : 'Nível', valor: nomeDoNivel(nivel) }];
  if (receita) {
    // A peça pesada pede dois testes (receitas.testes): os dois aparecem.
    const habs = (_dc('testesDaReceita') || ((r) => [r.habilidade_key]))(receita)
      .map((k) => (habsByKey[k] && habsByKey[k].nome) || k);
    const dif = (_dc('RESULTADOS_ACAO') || []).find((x) => x.codigo === receita.dificuldade);
    cel.push({ chave: 'teste', rotulo: en ? 'Test' : 'Teste',
      valor: habs.join(en ? ' and ' : ' e ') + (dif ? ' · ' + (en ? dif.en : dif.pt) : '') });
    const horas = (_dc('horasDeFabricacao') || (() => 0))(no.cat, receita);
    cel.push({ chave: 'tempo', rotulo: en ? 'Time' : 'Tempo', valor: (_dc('textoDoPrazo') || ((h) => h + ' h'))(horas, en) });
    const rende = (_dc('rendeDaReceita') || (() => 1))(receita);
    if (rende > 1) cel.push({ chave: 'rende', rotulo: en ? 'Makes' : 'Rende', valor: rende });
    const ferr = (_dc('materiaisDaReceita') || (() => []))(receita).filter((m) => m.ferramenta);
    if (ferr.length) {
      cel.push({ chave: 'ferramenta', rotulo: en ? 'Tool' : 'Ferramenta',
        valor: ferr.map((m) => m.nome || ((catalogoBySlug[m.slug] || {}).nome) || m.slug).join(', ') });
    }
  }
  return (
    <div className="confeccao-foco">
      <div className="mn-passe mn-passe--igual confeccao-passe">
        {cel.map((c) => (
          <div className="mn-celula mn-celula--texto" key={c.chave} data-celula={c.chave}>
            <span className="mn-rotulo">{c.rotulo}</span>
            <span className="mn-celula-valor">{c.valor}</span>
          </div>
        ))}
      </div>
      {receita && bancada && (
        <DiagramaBancada receita={receita} bancada={bancada} en={en} cat={no.cat} catalogoBySlug={catalogoBySlug}
          contra={contra} setContra={setContra} falta={falta} sagrar={sagrar} setSagrar={setSagrar} />
      )}
    </div>
  );
}

/* `janela` ({ onClose }): a vista monta a própria janela, porque só ela sabe
   o item em foco — o nome dele é o título do cabeçalho e o Voltar e o
   Fabricar são o rodapé (30/12/2026, usuário: "O título fica no cabeçalho e
   os botões no rodapé."). Sem `janela` (a prévia), os três ficam numa linha
   acima do passe. */
function DiagramaConfeccaoView({ lang = 'pt', bancada = null, janela = null }) {
  const en = lang === 'en';
  const [dados, setDados] = useStateDC(null);   // { receitas, itens, habs } | { erro }
  const [grupo, setGrupo] = useStateDC('');
  const [foco, setFoco] = useStateDC(null);
  const [passando, setPassando] = useStateDC(null);
  // O menu suspenso do grupo: { grupo, sub } | null.
  const [menu, setMenu] = useStateDC(null);
  const navRef = useRefDC(null);
  const ancoraRef = useRefDC(null);   // o botão do grupo que abriu a lista
  const dropRef = useRefDC(null);
  const quadroRef = useRefDC(null);
  const nosRef = useRefDC({});

  useEffectDC(() => {
    let vivo = true;
    const sb = (typeof supabaseClient !== 'undefined' && supabaseClient) || _dc('supabaseClient');
    const catalogo = _dc('fetchCatalogoCompleto');
    if (!sb || !catalogo) { setDados({ erro: en ? 'Could not open the diagram.' : 'Não foi possível abrir o diagrama.' }); return undefined; }
    Promise.all([
      sb.from('receitas').select('*'),
      catalogo(),
      sb.from('habilidades').select('key, nome'),
    ]).then(([rec, it, hab]) => {
      if (!vivo) return;
      if (rec.error || it.error) { setDados({ erro: (rec.error || it.error).message }); return; }
      if (_dc('guardarCadeia')) _dc('guardarCadeia')(rec.data || []);
      setDados({ receitas: rec.data || [], itens: it.data || [], habs: (hab && hab.data) || [] });
    }).catch((e) => { if (vivo) setDados({ erro: String((e && e.message) || e) }); });
    return () => { vivo = false; };
  }, [en]);

  // Esc larga o foco — fora da janela; nela, o Esc é de quem fecha a janela.
  useEffectDC(() => {
    if (!foco || janela) return undefined;
    const tecla = (e) => { if (e.key === 'Escape') setFoco(null); };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, [foco, janela]);

  const base = useMemoDC(() => {
    if (!dados || dados.erro) return null;
    const natural = _dc('ehAtaqueNatural') || (() => false);
    const catalogoBySlug = {};
    dados.itens.forEach((i) => { catalogoBySlug[i.slug] = i; });
    const receitas = dados.receitas.filter((r) => catalogoBySlug[r.resultado_slug] && !natural(catalogoBySlug[r.resultado_slug]));
    const grafo = grafoDaCadeia(receitas);
    const niveis = (_dc('niveisDaCadeia') || (() => ({})))(receitas);
    const slugs = new Set(Object.keys(grafo.porSlug));
    grafo.arestas.forEach((a) => slugs.add(a.de));
    const nos = [...slugs].filter((s) => catalogoBySlug[s]).map((s) => {
      const cat = catalogoBySlug[s];
      return { slug: s, cat, nivel: niveis[s] || 1, grupo: grupoNoDiagrama(cat, en) };
    });
    const habsByKey = {};
    dados.habs.forEach((h) => { habsByKey[h.key] = h; });
    const grupos = [...new Set(nos.filter((n) => grafo.porSlug[n.slug]).map((n) => n.grupo))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    const noBySlug = {};
    nos.forEach((n) => { noBySlug[n.slug] = n; });
    return { catalogoBySlug, grafo, nos, noBySlug, habsByKey, grupos };
  }, [dados, en]);

  const cadeiaFoco = useMemoDC(() => (base && foco && base.noBySlug[foco] ? cadeiaDoItem(base.grafo, foco, true) : null), [base, foco]);
  const cadeiaPassando = useMemoDC(() => (base && !foco && passando && base.noBySlug[passando] ? cadeiaDoItem(base.grafo, passando) : null), [base, foco, passando]);

  /* O que o quadro mostra: em foco, só a cadeia; fora dele, UM grupo (os
     produtos dele e tudo o que entra neles). Sem escolha, o primeiro.
     O ITEM FINAL NÃO ESTÁ NO QUADRO (31/12/2026, usuário: "o item final, quer
     dizer, quando ele não é usado para fabricar nenhum outro item, deve ficar
     como lista suspensa nos botões de navegação"): ele mora no menu do grupo;
     o quadro fica com a matéria-prima e os intermediários. */
  const grupoAtivo = base ? (base.grupos.includes(grupo) ? grupo : (base.grupos[0] || '')) : '';
  const visiveis = useMemoDC(() => {
    if (!base) return [];
    if (cadeiaFoco) return base.nos.filter((n) => cadeiaFoco.has(n.slug));
    const dentro = new Set();
    base.nos.filter((n) => n.grupo === grupoAtivo && base.grafo.porSlug[n.slug]).forEach((n) => {
      dentro.add(n.slug);
      const fila = [n.slug];
      while (fila.length) {
        const s = fila.pop();
        (base.grafo.pais[s] || []).forEach((p) => { if (!dentro.has(p)) { dentro.add(p); fila.push(p); } });
      }
    });
    const final = (n) => !!base.grafo.porSlug[n.slug] && !(base.grafo.filhos[n.slug] || []).length;
    return base.nos.filter((n) => dentro.has(n.slug) && !final(n));
  }, [base, cadeiaFoco, grupoAtivo]);

  const menuDoGrupo = useMemoDC(() => {
    const m = {};
    if (base) base.grupos.forEach((g) => { m[g] = menuDosFinais(base.nos, base.grafo, g, en); });
    return m;
  }, [base, en]);
  // Fora do menu, ou Esc, ele fecha — antes de o Esc chegar à janela.
  useEffectDC(() => {
    if (!menu) return undefined;
    const tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); setMenu(null); } };
    // A lista mora em portal (SelectPillDrop), fora da barra: as duas contam.
    const fora = (e) => {
      const naBarra = navRef.current && navRef.current.contains(e.target);
      const naLista = dropRef.current && dropRef.current.contains(e.target);
      if (!naBarra && !naLista) setMenu(null);
    };
    window.addEventListener('keydown', tecla, true);
    document.addEventListener('pointerdown', fora, true);
    return () => { window.removeEventListener('keydown', tecla, true); document.removeEventListener('pointerdown', fora, true); };
  }, [menu]);

  const colunas = useMemoDC(() => {
    const porNivel = {};
    visiveis.forEach((n) => { (porNivel[n.nivel] = porNivel[n.nivel] || []).push(n); });
    return Object.keys(porNivel).map(Number).sort((a, b) => a - b).map((nivel) => {
      const itens = porNivel[nivel].sort((a, b) => a.grupo.localeCompare(b.grupo, 'pt-BR') || a.cat.nome.localeCompare(b.cat.nome, 'pt-BR'));
      // A coluna cheia abre em faixas, para o quadro não virar uma fita.
      const faixas = Math.max(1, Math.min(4, Math.round(itens.length / 42)));
      return { nivel, itens, faixas };
    });
  }, [visiveis]);

  const arestasDoFoco = useMemoDC(() => (base && cadeiaFoco
    ? base.grafo.arestas.filter((a) => cadeiaFoco.has(a.de) && cadeiaFoco.has(a.para)) : []), [base, cadeiaFoco]);
  /* Quanto do vizinho a receita pede: do material para o item em foco, e do
     item em foco para o que se faz com ele. */
  const qtdDoVizinho = useMemoDC(() => {
    const m = {};
    if (!foco) return m;
    arestasDoFoco.forEach((a) => {
      if (a.para === foco) m[a.de] = a.qtd;
      else if (a.de === foco) m[a.para] = a.qtd;
    });
    return m;
  }, [arestasDoFoco, foco]);

  /* O que a mochila tem de cada material direto do item em foco (a mesma
     conta da bancada: à venda, em construção e em uso não contam). */
  const temDoVizinho = useMemoDC(() => {
    const m = {};
    if (!foco || !bancada) return m;
    const disp = _dc('materialDisponivel') || (() => 0);
    const receita = base && base.grafo.porSlug[foco];
    /* No material À ESCOLHA qualquer mistura serve: cada alternativa diz o
       que há dela, e só falta quando a soma do grupo não fecha. */
    (_dc('materiaisDaReceita') || (() => []))(receita).filter((mat) => !mat.ferramenta).forEach((mat) => {
      const slugs = mat.slugs || [mat.slug];
      const cada = slugs.map((sl) => disp(bancada.itens || [], sl));
      const falta = cada.reduce((a, b) => a + b, 0) < mat.qtd;
      slugs.forEach((sl, i) => { m[sl] = { tem: cada[i], falta }; });
    });
    return m;
  }, [base, foco, bancada]);

  const focar = useCallbackDC((slug) => {
    setPassando(null);
    setMenu(null);
    setFoco((atual) => (atual === slug ? null : slug));
    if (typeof window !== 'undefined' && window.scrollTo) {
      const alvo = document.querySelector('.modal-confeccao > .ms-body') || document.querySelector('.mc-main') || window;
      if (alvo.scrollTo) alvo.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  /* A BANCADA DO ITEM EM FOCO. O material escolhido volta ao comum quando o
     item em foco muda. */
  const [contra, setContra] = useStateDC(null);
  const [sagrar, setSagrar] = useStateDC(null);   // o reagente da Sagração (slug)
  useEffectDC(() => { setContra(null); setSagrar(null); }, [foco]);
  const noFoco = foco && base ? (base.noBySlug[foco] || null) : null;
  const receita = noFoco ? (base.grafo.porSlug[foco] || null) : null;
  const fabrica = !!(receita && bancada);
  const estado = fabrica
    ? (_dc('podeFabricar') || (() => ({ ok: false })))(receita, bancada.itens || [], bancada.pjHabilidades || {})
    : { ok: false };
  let falta = null;
  if (fabrica && !estado.ok) {
    if (estado.motivo === 'sem_habilidade') {
      const tem = _dc('temAHabilidade') || (() => false);
      const nomes = (_dc('testesDaReceita') || (() => []))(receita).filter((h) => !tem(bancada.pjHabilidades || {}, h))
        .map((h) => (base.habsByKey[h] && base.habsByKey[h].nome) || h);
      falta = (en ? 'Missing skill: ' : 'Falta a habilidade: ') + nomes.join(', ');
    } else if (estado.motivo === 'sem_material') {
      falta = (en ? 'Missing: ' : 'Falta: ') + (estado.faltando || [])
        .map((f) => (f.precisa - f.tem) + ' ' + (((base.catalogoBySlug[f.slug] || {}).nome) || f.slug)).join(', ');
    } else falta = en ? 'This cannot be crafted.' : 'Isto não se fabrica.';
  }
  // O botão travado não recebe o mouse: o balão mora no invólucro dele.
  const [tip, abrirTip, fecharTip, manterTip] = (_dc('useTooltip') || (() => [null, () => {}, () => {}, () => {}]))();
  const Tip = _dc('Tooltip');
  const Drop = (typeof SelectPillDrop === 'function' ? SelectPillDrop : _dc('SelectPillDrop')) || null;
  const Janela = janela ? ((typeof ModalShell === 'function' ? ModalShell : _dc('ModalShell')) || null) : null;
  const botaoVoltar = noFoco && (
    <button type="button" className="btn-ghost btn-md pg-botao-escrito confeccao-voltar" onClick={() => setFoco(null)}>
      <i className="ti ti-arrow-left" aria-hidden="true" />
      {en ? 'Back' : 'Voltar'}
    </button>
  );
  const botaoFabricar = fabrica && (
    <span className="confeccao-fabricar-alvo"
      onMouseEnter={falta ? (e) => abrirTip(e, falta) : undefined}
      onMouseLeave={falta ? fecharTip : undefined}>
      <button type="button" className="btn-primary btn-md pg-botao-escrito confeccao-fabricar"
        disabled={!estado.ok || !bancada.onFabricar}
        aria-label={falta ? (en ? 'Craft' : 'Fabricar') + ' — ' + falta : undefined}
        onClick={() => bancada.onFabricar(receita, contra, sagrar)}>
        {en ? 'Craft' : 'Fabricar'}
      </button>
    </span>
  );
  const balao = falta && Tip ? <Tip tip={tip} onEnter={manterTip} onLeave={fecharTip} abaixo={!Janela} /> : null;
  /* O VOLTAR DA JANELA É ÍCONE, AO LADO DO X (31/12/2026, usuário: 'O botão
     "voltar" fica do lado do X como ícone e sai do rodapé. Remova o ícone em
     "Fabricar".'). A pele é a das ações de cabeçalho (.ms-close.ms-acao); o
     nome vem no balão do app. */
  const [tipVoltar, abrirTipVoltar, fecharTipVoltar, manterTipVoltar] = (_dc('useTooltip') || (() => [null, () => {}, () => {}, () => {}]))();
  const voltarNoCabecalho = noFoco ? (
    <>
      <button type="button" className="ms-close ms-acao confeccao-voltar" aria-label={en ? 'Back' : 'Voltar'}
        onClick={() => { fecharTipVoltar(); setFoco(null); }}
        onMouseEnter={(e) => abrirTipVoltar(e, en ? 'Back' : 'Voltar')} onMouseLeave={fecharTipVoltar}>
        <i className="ti ti-arrow-left" aria-hidden="true" />
      </button>
      {Tip && tipVoltar ? <Tip tip={tipVoltar} onEnter={manterTipVoltar} onLeave={fecharTipVoltar} abaixo /> : null}
    </>
  ) : null;

  const nomeDoNivel = _dc('nomeDoNivel') || String;
  nosRef.current = {};

  let corpo;
  if (!dados) {
    corpo = <p className="confeccao-vazio">{en ? 'Opening the diagram…' : 'Abrindo o diagrama…'}</p>;
  } else if (dados.erro) {
    corpo = <p className="confeccao-vazio" role="alert">{dados.erro}</p>;
  } else if (!visiveis.length) {
    corpo = <p className="confeccao-vazio">{en ? 'Nothing to craft here.' : 'Nada para fabricar aqui.'}</p>;
  } else {
    corpo = (
      <>
        {noFoco && !Janela && (
          <div className="confeccao-foco-cab">
            <h2 className="confeccao-foco-nome">{noFoco.cat.nome}</h2>
            {botaoVoltar}
            {botaoFabricar}
            {balao}
          </div>
        )}
        {noFoco && (
          <DiagramaPasse no={noFoco} receita={receita} grafo={base.grafo} nivel={noFoco.nivel}
            catalogoBySlug={base.catalogoBySlug} habsByKey={base.habsByKey} en={en} bancada={bancada}
            contra={contra} setContra={setContra} falta={falta} sagrar={sagrar} setSagrar={setSagrar} />
        )}
        <div ref={quadroRef} className={'confeccao-quadro' + (noFoco ? ' is-foco' : '') + (cadeiaPassando ? ' is-passando' : '')}
          style={{ gridTemplateColumns: colunas.map((c) => `minmax(0, ${noFoco ? 1 : c.faixas}fr)`).join(' ') }}
          onPointerLeave={() => setPassando(null)}>
          {noFoco && <DiagramaFios quadroRef={quadroRef} nosRef={nosRef} arestas={arestasDoFoco} foco={foco} token={visiveis.length + ':' + foco} />}
          {colunas.map((col) => {
            let grupoAnterior = null;
            return (
              <section key={col.nivel} className="confeccao-nivel" aria-label={nomeDoNivel(col.nivel)}>
                <h3 className="fp-col-tit confeccao-nivel-tit">
                  <span>{nomeDoNivel(col.nivel)}</span>
                  <span className="confeccao-nivel-conta">{col.itens.length}</span>
                </h3>
                <div className="confeccao-lista" style={{ '--confeccao-faixas': noFoco ? 1 : col.faixas }}>
                  {col.itens.map((n) => {
                    const cab = !noFoco && n.grupo !== grupoAnterior ? n.grupo : null;
                    grupoAnterior = n.grupo;
                    const estado = noFoco ? (n.slug === foco ? 'foco' : null)
                      : cadeiaPassando ? (n.slug === passando ? 'origem' : cadeiaPassando.has(n.slug) ? 'cadeia' : 'fora') : null;
                    return (
                      <React.Fragment key={n.slug}>
                        {cab && <span className="mn-rotulo confeccao-grupo">{cab}</span>}
                        <DiagramaItem no={n} estado={estado} qtd={noFoco ? qtdDoVizinho[n.slug] : null} tem={noFoco && temDoVizinho[n.slug] ? temDoVizinho[n.slug].tem : null} falta={!!(noFoco && temDoVizinho[n.slug] && temDoVizinho[n.slug].falta)}
                          onFocar={focar} onPassar={noFoco ? null : setPassando}
                          refDe={(el) => { if (el) nosRef.current[n.slug] = el; }} />
                      </React.Fragment>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </>
    );
  }

  const vista = (
    <div className="pjs diario-pagina confeccao">
      {base && !foco && (
        <div ref={navRef} className="confeccao-grupos" role="group" aria-label={en ? 'Group' : 'Grupo'}>
          {base.grupos.map((g) => {
            const temMenu = (menuDoGrupo[g] || []).length > 0;
            const aberto = !!menu && menu.grupo === g;
            return (
              <button key={g} type="button" aria-pressed={grupoAtivo === g}
                aria-haspopup={temMenu ? 'true' : undefined} aria-expanded={temMenu ? aberto : undefined}
                className={'confeccao-pilula' + (grupoAtivo === g ? ' is-on' : '')}
                onClick={(e) => { ancoraRef.current = e.currentTarget; setGrupo(g); setMenu(temMenu && !aberto ? { grupo: g, sub: null } : null); }}>
                {g}
                {temMenu && <i className={'ti ti-chevron-' + (aberto ? 'up' : 'down') + ' confeccao-pilula-seta'} aria-hidden="true" />}
              </button>
            );
          })}
          <span className="confeccao-conta">{visiveis.length} {en ? 'items' : 'itens'}</span>
          {/* A LISTA SUSPENSA DO SISTEMA (31/12/2026, usuário: "A lista suspensa
              deve ser padronizada de acordo com o resto do sistema, ao clicar
              em banquete, a lista fecha e mostra os itens para fabricá-la"):
              a pele e o portal do SelectPill, uma coluna só. Grupo com
              subgrupos lista os subgrupos, e o clique troca a lista pelos
              itens dele; clicar no item fecha e abre a cadeia. */}
          {menu && Drop && (() => {
            const subs = menuDoGrupo[menu.grupo] || [];
            const sub = subs.length === 1 ? subs[0] : subs.find((x) => x.sub === menu.sub) || null;
            return (
              <Drop key={menu.grupo} anchorRef={ancoraRef} dropRef={dropRef}>
                <ul className="select-pill-drop confeccao-lista-suspensa" role="menu" aria-label={sub && sub.sub ? sub.sub : menu.grupo}>
                  {sub && subs.length > 1 && (
                    <li role="menuitem" tabIndex={0} className="confeccao-suspensa-volta"
                      onClick={() => setMenu({ grupo: menu.grupo, sub: null })}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setMenu({ grupo: menu.grupo, sub: null }); } }}>
                      <i className="ti ti-chevron-left" aria-hidden="true" />
                      <span className="select-pill-opt-label">{sub.sub || (en ? 'Others' : 'Outros')}</span>
                    </li>
                  )}
                  {sub ? sub.itens.map((n) => (
                    <li key={n.slug} role="menuitem" tabIndex={0} onClick={() => focar(n.slug)}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); focar(n.slug); } }}>
                      <span className="select-pill-opt-label">{n.cat.nome}</span>
                    </li>
                  )) : subs.map((x) => (
                    <li key={x.sub || 'outros'} role="menuitem" tabIndex={0} aria-haspopup="true"
                      onClick={() => setMenu({ grupo: menu.grupo, sub: x.sub })}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setMenu({ grupo: menu.grupo, sub: x.sub }); } }}>
                      <span className="select-pill-opt-label">{x.sub || (en ? 'Others' : 'Outros')}</span>
                      <i className="ti ti-chevron-right confeccao-suspensa-seta" aria-hidden="true" />
                    </li>
                  ))}
                </ul>
              </Drop>
            );
          })()}
        </div>
      )}
      {corpo}
    </div>
  );
  if (!Janela) return vista;
  return (
    <Janela title={noFoco ? noFoco.cat.nome : (en ? 'Crafting' : 'Confecção')} lang={lang} size="lg"
      extraClass="modal-confeccao" onClose={janela.onClose}
      headerExtra={voltarNoCabecalho} footerBeforeConfirm={botaoFabricar ? <>{botaoFabricar}{balao}</> : null}>
      {vista}
    </Janela>
  );
}

Object.assign(window, { DiagramaConfeccaoView, grafoDaCadeia, cadeiaDoItem, grupoNoDiagrama, subgrupoNoDiagrama, menuDosFinais });
