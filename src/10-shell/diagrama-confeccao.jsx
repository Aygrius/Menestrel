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

   A VITRINE (31/12/2026, no lugar do quadro em colunas e dos fios): casas com
   pintura e nome, como a Loja. O grupo recorta a vitrine e abre sempre em UM
   (30/12/2026, usuário: 'Não precisa carregar todos os itens de uma vez só,
   remova o filtro "Tudo". Remova o botão "Buscar item".'); o item final mora
   na lista suspensa do grupo. Clicar num item mostra o passe dele (teste,
   tempo, rende, ferramenta) e os materiais diretos, com o que há na mochila.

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

/* O QUE SE FABRICA EM CADA GRUPO, por subgrupo → [{ sub, itens: [nó] }].
   Puro. Entra TUDO o que tem receita, final ou não (31/12/2026, usuário:
   'Porque ao clicar no menu "moedas" só aparece "moeda de ferro" na lista
   suspensa?' — a Moeda de Cobre entra em outra receita e ficava de fora). */
function menuDosFinais(nos, grafo, grupo, en) {
  const porSub = {};
  (nos || []).forEach((n) => {
    if (n.grupo !== grupo || !grafo.porSlug[n.slug]) return;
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

/* ── A VITRINE (31/12/2026) ──
   Usuário: 'A página "Confecção" não pode ficar mais parecida com
   "Inventário" e "Loja"?' — e, perguntado até onde: "Vitrine como a Loja".
   As casas são as da Loja (.vitrine, 07-inventario/loja.jsx): pintura grande
   e nome, no tamanho que cabe sem rolar (ajustarVitrine). Saíram as colunas
   por nível e os fios de 30/12/2026. Onde a Loja põe o preço, o material do
   item em foco diz o que há na mochila: "3/20", em brasa quando falta.
   `itens`: [{ slug, cat, qtd?, tem?, falta?, abre }] — `abre` é o que se
   fabrica (clicar abre a receita dele); matéria-prima só se olha. */
function ConfeccaoVitrine({ itens, en, onAbrir }) {
  const usaLinhas = _dc('useEmLinhasNoCelular');
  const celular = usaLinhas ? usaLinhas() : false;
  const Icone = _dc('ItemIcone');
  const ref = useRefDC(null);
  const [area, setArea] = useStateDC({ l: 1300, a: 600 });
  useLayoutEffectDC(() => {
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
  const m0 = (_dc('ajustarVitrine') || (() => ({ cols: 8, pintura: 112 })))({ largura: area.l, altura: area.a, n: itens.length });
  /* Poucas casas não se espalham pela janela: a fileira tem quantas casas
     desse tamanho couberem, e as que há encostam à esquerda — dois materiais
     ficam lado a lado, não um em cada metade nem empilhados. */
  const m = m0.rola ? m0 : { ...m0, cols: Math.max(m0.cols, Math.floor((area.l - 36 + 10) / (Math.max(112, m0.pintura) + 10))) };
  return (
    <div className="vitrine confeccao-vitrine" ref={ref} style={celular ? undefined : { '--vit-cols': m.cols, '--vit-pintura': m.pintura + 'px' }}>
      {itens.map((v, i) => {
        const icone = (_dc('invItemIcon') || (() => 'ti-box'))(v.cat);
        const qtd = v.qtd ? (v.tem != null ? v.tem + '/' + v.qtd : String(v.qtd)) : null;
        const nome = v.cat.nome + (v.qtd ? (v.tem != null ? (en ? ', has ' + v.tem + ' of ' + v.qtd : ', tem ' + v.tem + ' de ' + v.qtd) : (en ? ', quantity ' : ', quantidade ') + v.qtd) : '');
        const dentro = (
          <>
            <span className="vitrine-pintura" aria-hidden="true">
              {Icone ? <Icone cat={v.cat} icon={icone} /> : <i className={'ti ' + icone} />}
            </span>
            <span className="vitrine-nome">{v.cat.nome}</span>
            {qtd && <span className={'vitrine-preco confeccao-qtd' + (v.falta ? ' is-falta' : '')}>{qtd}</span>}
          </>
        );
        return v.abre
          ? <button key={v.slug + ':' + i} type="button" className="vitrine-item" data-slug={v.slug} aria-label={nome} onClick={() => onAbrir(v.slug)}>{dentro}</button>
          : <div key={v.slug + ':' + i} className="vitrine-item confeccao-materia" data-slug={v.slug} role="img" aria-label={nome}>{dentro}</div>;
      })}
    </div>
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
  const nomeContra = _dc('nomeContraTipo') || ((c) => c);
  /* A SAGRAÇÃO (31/12/2026): quem tem a magia escolhe o reagente, e a peça já
     nasce consagrada — regra em sagracaoDaPeca (01-core/fabricacao.jsx). */
  const magias = bancada.pjMagias || {};
  const consagra = (_dc('bonusDaSagracao') || (() => 0))(magias.sagracao) > 0 && (_dc('pecaSagravel') || (() => false))(cat);
  const reagentes = consagra ? (_dc('reagentesDaSagracao') || (() => []))(cat, itens, magias) : [];
  if (!classes.length && !consagra) return null;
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
  // O menu suspenso do grupo: { grupo, sub } | null.
  const [menu, setMenu] = useStateDC(null);
  const [sub, setSub] = useStateDC(null);   // o subgrupo escolhido (null = o grupo inteiro)
  const navRef = useRefDC(null);
  const ancoraRef = useRefDC(null);   // o botão do grupo que abriu a lista
  const dropRef = useRefDC(null);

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

  /* A VITRINE DO GRUPO: tudo o que se fabrica DELE, em UM grupo por vez — e,
     escolhido um subgrupo na lista suspensa, só o subgrupo ("ao clicar em
     'Armadura Leve' abre todas as opções de armaduras leves que dá para
     fabricar"). Até 31/12/2026 mostrava o que se fabrica A CAMINHO dos
     produtos do grupo, e "Livros" abria em corda e carvão. */
  const grupoAtivo = base ? (base.grupos.includes(grupo) ? grupo : (base.grupos[0] || '')) : '';
  const menuDoGrupo = useMemoDC(() => {
    const m = {};
    if (base) base.grupos.forEach((g) => { m[g] = menuDosFinais(base.nos, base.grafo, g, en); });
    return m;
  }, [base, en]);
  const subsDoGrupo = menuDoGrupo[grupoAtivo] || [];
  const subAtivo = subsDoGrupo.length > 1 && subsDoGrupo.some((x) => x.sub === sub) ? sub : null;
  const visiveis = useMemoDC(() => subsDoGrupo.filter((x) => subAtivo == null || x.sub === subAtivo)
    .reduce((todos, x) => todos.concat(x.itens), []), [subsDoGrupo, subAtivo]);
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

  /* OS MATERIAIS DO ITEM EM FOCO: só os diretos da receita, com o que a
     mochila tem de cada um (a mesma conta da bancada: à venda, em construção
     e em uso não contam). No material À ESCOLHA qualquer mistura serve: cada
     alternativa diz o que há dela, e só falta quando a soma do grupo não
     fecha. Sem bancada, só a quantidade. */
  const materiaisDoFoco = useMemoDC(() => {
    if (!base || !foco) return [];
    const disp = _dc('materialDisponivel') || (() => 0);
    const out = [];
    (_dc('materiaisDaReceita') || (() => []))(base.grafo.porSlug[foco]).filter((mat) => !mat.ferramenta).forEach((mat) => {
      const slugs = (mat.slugs || [mat.slug]).filter((sl) => base.catalogoBySlug[sl]);
      const cada = bancada ? slugs.map((sl) => disp(bancada.itens || [], sl)) : null;
      const falta = !!cada && cada.reduce((a, b) => a + b, 0) < mat.qtd;
      slugs.forEach((sl, i) => out.push({ slug: sl, cat: base.catalogoBySlug[sl], qtd: mat.qtd,
        tem: cada ? cada[i] : null, falta, abre: !!base.grafo.porSlug[sl] }));
    });
    return out;
  }, [base, foco, bancada]);

  const focar = useCallbackDC((slug) => {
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


  let corpo;
  if (!dados) {
    corpo = <p className="confeccao-vazio">{en ? 'Opening the diagram…' : 'Abrindo o diagrama…'}</p>;
  } else if (dados.erro) {
    corpo = <p className="confeccao-vazio" role="alert">{dados.erro}</p>;
  } else if (noFoco ? !materiaisDoFoco.length : !visiveis.length) {
    corpo = (
      <>
        {noFoco && (
          <DiagramaPasse no={noFoco} receita={receita} grafo={base.grafo} nivel={noFoco.nivel}
            catalogoBySlug={base.catalogoBySlug} habsByKey={base.habsByKey} en={en} bancada={bancada}
            contra={contra} setContra={setContra} falta={falta} sagrar={sagrar} setSagrar={setSagrar} />
        )}
        <p className="confeccao-vazio">{noFoco
          ? (en ? 'Raw material: it is not crafted.' : 'Matéria-prima: não se fabrica.')
          : (en ? 'Nothing to craft along the way; pick an item in the list.' : 'Nada a fabricar no caminho; escolha o item na lista.')}</p>
      </>
    );
  } else {
    corpo = (
      <>
        {noFoco && !Janela && (
          <div className="confeccao-foco-cab">
            <h2 className="confeccao-foco-nome">{noFoco.cat.nome}</h2>
            {botaoVoltar}
          </div>
        )}
        {noFoco && (
          <DiagramaPasse no={noFoco} receita={receita} grafo={base.grafo} nivel={noFoco.nivel}
            catalogoBySlug={base.catalogoBySlug} habsByKey={base.habsByKey} en={en} bancada={bancada}
            contra={contra} setContra={setContra} falta={falta} sagrar={sagrar} setSagrar={setSagrar} />
        )}
        <ConfeccaoVitrine en={en} onAbrir={focar}
          itens={noFoco ? materiaisDoFoco : visiveis.map((n) => ({ slug: n.slug, cat: n.cat, abre: true }))} />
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
                onClick={(e) => {
                  ancoraRef.current = e.currentTarget;
                  if (g !== grupoAtivo) setSub(null);
                  setGrupo(g);
                  setMenu(temMenu && !aberto ? { grupo: g } : null);
                }}>
                {/* Com um subgrupo escolhido, o botão diz qual — como um seletor fechado. */}
                {g === grupoAtivo && subAtivo ? subAtivo : g}
                {temMenu && <i className={'ti ti-chevron-' + (aberto ? 'up' : 'down') + ' confeccao-pilula-seta'} aria-hidden="true" />}
              </button>
            );
          })}
          {/* A LISTA SUSPENSA DO SISTEMA (31/12/2026, usuário: "A lista suspensa
              deve ser padronizada de acordo com o resto do sistema, ao clicar
              em banquete, a lista fecha e mostra os itens para fabricá-la"):
              a pele e o portal do SelectPill, uma coluna só. Grupo com
              subgrupos lista os subgrupos (o primeiro é o grupo inteiro), e
              a escolha fecha a lista e recorta a vitrine; grupo sem subgrupo
              lista os itens, e o clique abre a receita. */}
          {menu && Drop && (() => {
            const subs = menuDoGrupo[menu.grupo] || [];
            const tecla = (faz) => (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); faz(); } };
            const escolher = (x) => () => { setSub(x); setMenu(null); };
            const linhaSub = (chave, rotulo, valor) => (
              <li key={chave} role="menuitemradio" tabIndex={0} aria-checked={subAtivo === valor}
                className={subAtivo === valor ? 'active' : ''} onClick={escolher(valor)} onKeyDown={tecla(escolher(valor))}>
                <span className="select-pill-opt-label">{rotulo}</span>
                {subAtivo === valor && <i className="ti ti-check select-pill-check" aria-hidden="true" />}
              </li>
            );
            return (
              <Drop key={menu.grupo} anchorRef={ancoraRef} dropRef={dropRef}>
                <ul className="select-pill-drop confeccao-lista-suspensa" role="menu" aria-label={menu.grupo}>
                  {subs.length > 1
                    ? [linhaSub('grupo', menu.grupo, null)].concat(subs.map((x) => linhaSub(x.sub || 'outros', x.sub || (en ? 'Others' : 'Outros'), x.sub)))
                    : (subs[0] ? subs[0].itens : []).map((n) => (
                      <li key={n.slug} role="menuitem" tabIndex={0} onClick={() => focar(n.slug)} onKeyDown={tecla(() => focar(n.slug))}>
                        <span className="select-pill-opt-label">{n.cat.nome}</span>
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
  /* O RODAPÉ É FIXO E NO PADRÃO (31/12/2026, usuário: "ao navegar a página
     fica ruim novamente, o rodapé fica pequeno e fora de padrão"). Aparecia só
     com o item em foco, com o respiro curto da .modal-vitrine, e a janela
     mudava de corpo a cada clique. Agora está sempre lá: à esquerda quantos
     itens a vitrine mostra — ou, em foco, o que deu a última tentativa —, à
     direita o Fabricar. */
  const r = bancada && bancada.resultado;
  const rodape = (
    <div className="confeccao-rodape">
      {noFoco ? (r && !falta ? (
        <span className={'confeccao-resultado' + (r.ok && r.sucesso ? '' : ' is-falha')} role="status">
          {r.ok && r.sucesso ? (en ? r.nome + ' is being built.' : r.nome + ' está em construção.')
            : r.ok ? (en ? r.nome + ' failed: the materials are gone.' : r.nome + ' falhou: o material foi perdido.')
              : r.nome + ': ' + (r.motivo || (en ? 'not saved.' : 'não gravou.'))}
        </span>
      ) : <span />)
        : <span className="confeccao-conta">{base ? visiveis.length + ' ' + (en ? (visiveis.length === 1 ? 'item' : 'items') : (visiveis.length === 1 ? 'item' : 'itens')) : ''}</span>}
      {botaoFabricar ? <>{botaoFabricar}{balao}</> : null}
    </div>
  );
  if (!Janela) return <>{vista}{rodape}</>;
  return (
    <Janela title={noFoco ? noFoco.cat.nome : (en ? 'Crafting' : 'Confecção')} lang={lang} size="lg"
      extraClass="modal-vitrine modal-confeccao" onClose={janela.onClose}
      headerExtra={voltarNoCabecalho} footerCenter={rodape}>
      {vista}
    </Janela>
  );
}

Object.assign(window, { DiagramaConfeccaoView, grafoDaCadeia, cadeiaDoItem, grupoNoDiagrama, subgrupoNoDiagrama, menuDosFinais });
