/* ============================================================
   galeria-imagens.jsx — [Imagens] a galeria das pinturas, para o Mestre
   ============================================================
   Pedido do usuário em 25/10/2026: "Adicione a página [das pinturas] no nosso
   sistema para controle do mestre, abaixo de Paleta, chamado Imagens."

   A PAREDE SAI DO CATÁLOGO (28/11/2026). Usuário: "Ainda está aparecendo
   máscara de prata, etc. […] Não tem como essa página de imagens só mostrar
   os itens que existem? As armas não vão mostrar por tipo, vão mostrar por
   arma."

   Até aqui a parede nascia do vocabulário de bases (window.BASES_ITEM) e dos
   registros de pintura — e por isso mostrava o que nenhum item usa mais: a
   base de um item excluído, a pintura antiga que ficou no disco. Agora cada
   item do catálogo passa pelo MESMO window.arteDoItem que a ficha usa, e a
   parede é o que sai dali:

   - as ARMAS, uma moldura por arma, com o nome dela;
   - o resto, uma moldura por PINTURA, agrupada pela região do corpo (ou pelo
     grupo do catálogo), com a base na legenda e quantos itens a usam no pé.

   Item excluído some daqui sozinho; pintura que nenhum item usa não aparece.
   Fora do catálogo ficam só as imagens do próprio sistema: os rostos das
   criaturas, as condições e as pedras das Energias.

   OS RETRATOS DO SALÃO (28/12/2026). Usuário, sobre os retratos de criar
   personagem: "Eu quero as imagens lá também." Saem de window.SALAO_RETRATOS
   (08-personagens), na ordem raça → gênero → profissão, em moldura 2:3. Sem
   o gênero sob o nome ("Remova o 'Masculino' e 'Feminino' abaixo do nome").
   ============================================================ */

const { useState, useEffect, useMemo } = React;

/* As condições da ficha. O Peso virou barra no pé do cartão e não usa mais o
   medalhão — a pintura fica guardada. */
const GI_CONDICOES = [
  ['cond-doenca', 'Doença'], ['cond-sono', 'Sono'], ['cond-sede', 'Sede'], ['cond-fome', 'Fome'],
  ['cond-frio', 'Frio'], ['cond-calor', 'Calor'], ['cond-vicio', 'Vício'], ['cond-loucura', 'Loucura'],
  ['cond-desonra', 'Malfalado'], ['cond-pesado', 'Peso (guardada)'],
  // Os rostos (04/12/2026): a ficha de homem usa os -m, a de mulher os -f.
  ['cond-doenca-m', 'Doença · homem'], ['cond-sono-m', 'Sono · homem'], ['cond-sede-m', 'Sede · homem'],
  ['cond-fome-m', 'Fome · homem'], ['cond-frio-m', 'Frio · homem'], ['cond-calor-m', 'Calor · homem'],
  ['cond-vicio-m', 'Vício · homem'], ['cond-loucura-m', 'Loucura · homem'], ['cond-desonra-m', 'Malfalado · homem'],
  ['cond-doenca-f', 'Doença · mulher'], ['cond-sono-f', 'Sono · mulher'], ['cond-sede-f', 'Sede · mulher'],
  ['cond-fome-f', 'Fome · mulher'], ['cond-frio-f', 'Frio · mulher'], ['cond-calor-f', 'Calor · mulher'],
  ['cond-vicio-f', 'Vício · mulher'], ['cond-loucura-f', 'Loucura · mulher'], ['cond-desonra-f', 'Malfalado · mulher'],
];

// A ordem do corpo, de cima para baixo: é a ordem das seções equipáveis.
const GI_REGIAO_NOME = {
  cabeca: 'Cabeça', orelha: 'Orelha', rosto: 'Rosto', pescoco: 'Pescoço', ombro: 'Ombro',
  costas: 'Costas', dorso: 'Dorso', peito: 'Peito', braco: 'Braço', luva: 'Mão', dedo: 'Joias',
  mao: 'Punhos', cintura: 'Cintura', alforje: 'Alforje', perna: 'Perna', canela: 'Canela', pe: 'Pé',
};
const GI_ORDEM_REGIAO = Object.keys(GI_REGIAO_NOME);

/* AS SEÇÕES DO QUE SE VESTE E DAS ARMAS (02/01/2027). Usuário: "Separe as armas por tipo" e
   "Separe os itens de vestir por tipo, roupas, armaduras leves, armaduras médias, armaduras
   pesadas". Até aqui o que se veste era separado pela região do corpo (Cabeça, Ombro…), com
   roupa e armadura misturadas; a região agora só ordena as peças dentro da seção. A arma é separada pelo
   tipo lido do nome (o mesmo tipoDaArma que escolhe a pintura); tipo de uma arma só vai para
   "Outras armas". */
const GI_CLASSE_ARMADURA = { L: 'Armaduras leves', M: 'Armaduras médias', P: 'Armaduras pesadas' };
const GI_ORDEM_VESTIR = ['Roupas', 'Armaduras leves', 'Armaduras médias', 'Armaduras pesadas', 'Armaduras'];
const giSecaoDoItem = (c) => {
  if (c.grupo === 'Vestimentas') return 'Roupas';
  if (c.grupo === 'Armaduras') return GI_CLASSE_ARMADURA[c.tipo_armadura] || 'Armaduras';
  // O ataque natural de criatura (Garra, Mordida…) é do grupo Armas, mas não é arma de mão.
  if (c.grupo === 'Armas' && !giEhArma(c)) return 'Ataques naturais';
  return c.grupo || 'Outros';
};
const GI_ARMA_PLURAL = {
  espada: 'Espadas', cimitarra: 'Espadas', machado: 'Machados', lanca: 'Lanças', arco: 'Arcos', besta: 'Bestas',
  tridente: 'Tridentes', foice: 'Foices', chicote: 'Chicotes', mangual: 'Manguais', martelo: 'Martelos',
  maca: 'Maças', cetro: 'Cetros', 'cetro-dourado': 'Cetros', cajado: 'Cajados', adaga: 'Adagas',
};
const GI_OUTRAS_ARMAS = 'Outras armas';
function giArmasPorTipo(armas) {
  const grupos = new Map();
  armas.forEach((a) => {
    const tipo = typeof window !== 'undefined' && window.tipoDaArma ? window.tipoDaArma(a.item) : null;
    const nome = GI_ARMA_PLURAL[tipo] || GI_OUTRAS_ARMAS;
    if (!grupos.has(nome)) grupos.set(nome, []);
    grupos.get(nome).push(a);
  });
  // Tipo de uma arma só não ganha seção: junta-se às outras.
  [...grupos.entries()].forEach(([nome, lista]) => {
    if (nome === GI_OUTRAS_ARMAS || lista.length > 1) return;
    if (!grupos.has(GI_OUTRAS_ARMAS)) grupos.set(GI_OUTRAS_ARMAS, []);
    grupos.get(GI_OUTRAS_ARMAS).push(...lista);
    grupos.delete(nome);
  });
  return [...grupos.entries()]
    .map(([nome, lista]) => ({ nome, armas: lista.sort((a, b) => a.item.nome.localeCompare(b.item.nome, 'pt-BR')) }))
    .sort((a, b) => (a.nome === GI_OUTRAS_ARMAS) - (b.nome === GI_OUTRAS_ARMAS) || a.nome.localeCompare(b.nome, 'pt-BR'));
}

/* O FRASCO MUDA COM O CONTEÚDO (29/12/2026): as pinturas "pela metade" e "cheio" não são de
   item nenhum do catálogo — a ficha as escolhe pelo que está dentro (arteDoFrasco). Usuário,
   02/01/2027: "Os frascos pela metade serão usados quando um frasco estiver com sua capacidade
   de peso pela metade". Ficam na parede como imagens do sistema, e não em Sobrando. */
const GI_FRASCO_COR = [['azul', 'azul'], ['dourado', 'dourado'], ['vermelho', 'vermelho'], ['bordo', 'bordô']];
const GI_FRASCOS = GI_FRASCO_COR.flatMap(([arq, cor]) => [
  { arq: 'frasco_' + arq + '_meio', nome: 'Frasco ' + cor + ' · pela metade' },
  { arq: 'frasco_' + arq + '_cheio', nome: 'Frasco ' + cor + ' · cheio' },
]);

/* Os retratos do Salão do Herói: a chave é <raça>-<gênero>-<profissão>. */
const GI_RACA_NOME = {
  'humano': 'Humano', 'meio-elfo': 'Meio-elfo', 'meio-orc': 'Meio-orc', 'elfo-florestal': 'Elfo florestal',
  'elfo-dourado': 'Elfo dourado', 'elfo-sombrio': 'Elfo sombrio', 'anao': 'Anão', 'pequenino': 'Pequenino',
};
const GI_ORDEM_RACA = Object.keys(GI_RACA_NOME);
const GI_ORDEM_PROFISSAO = ['guerreiro', 'ladino', 'sacerdote', 'mago', 'rastreador', 'bardo'];
function giRetratos(registro) {
  const posicao = (lista, k) => { const i = lista.indexOf(k); return i < 0 ? lista.length : i; };
  return Object.entries(registro || {})
    .map(([chave, src]) => {
      const m = /^(.+)-(masculino|feminino)-(.+)$/.exec(chave);
      if (!m) return { src, nome: giLegivel(chave), pe: null, ordem: [99, 0, 99] };
      const [, raca, genero, profissao] = m;
      return {
        src,
        nome: (GI_RACA_NOME[raca] || giLegivel(raca)) + ' · ' + giLegivel(profissao),
        pe: genero === 'feminino' ? 'Feminino' : 'Masculino',
        ordem: [posicao(GI_ORDEM_RACA, raca), genero === 'feminino' ? 1 : 0, posicao(GI_ORDEM_PROFISSAO, profissao)],
      };
    })
    .sort((a, b) => a.ordem[0] - b.ordem[0] || a.ordem[1] - b.ordem[1] || a.ordem[2] - b.ordem[2]);
}

const giNormal = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const giArquivo = (src) => String(src || '').replace(/^.*\/|\.webp$/g, '');
const giLegivel = (k) => { const t = String(k).replace(/[_-]+/g, ' '); return t.charAt(0).toUpperCase() + t.slice(1); };
const giItens = (n) => n + (n === 1 ? ' item' : ' itens');
/* CLICAR AMPLIA (31/12/2026, usuário: "ao clicar na imagem, ela expande e mostra
   maior"). A janela publica o "abrir" por contexto; toda moldura é um botão. */
const GiAmpliar = React.createContext(null);
// A arma de verdade: o ataque natural (grupo Livre) é pintado pelo nome, como item.
const giEhArma = (c) => c.categoria_equip === 'arma' && c.grupo_armas && c.grupo_armas !== 'Livre';

/* Uma pintura na parede: moldura quadrada, legenda e o pé. A moldura é um
   botão: clicar mostra a pintura grande. */
function GiPeca({ src, nome, pe, retrato = false }) {
  const ampliar = React.useContext(GiAmpliar);
  return (
    <figure className="gi-peca">
      {!src ? <span className={'gi-moldura gi-moldura--vazia' + (retrato ? ' gi-moldura--retrato' : '')} /> : <button type="button" className={'gi-moldura' + (retrato ? ' gi-moldura--retrato' : '')}
        aria-label={'Ampliar ' + nome} onClick={() => ampliar && ampliar({ src, nome, retrato })}>
        <img src={src} alt="" loading="lazy" />
      </button>}
      <figcaption className="gi-nome">{nome}</figcaption>
      {pe && <span className="gi-arq">{pe}</span>}
    </figure>
  );
}

function GiSecao({ titulo, conta, nota, children }) {
  return (
    <section className="gi-sec">
      <div className="mn-quadro-cabeca">
        <h3 className="gi-sec-titulo">{titulo}</h3>
        <span className="gi-conta">{conta}</span>
      </div>
      {nota && <p className="gi-sec-nota">{nota}</p>}
      {children}
    </section>
  );
}

function GaleriaImagensModal({ lang = 'pt', onClose }) {
  const [catalogo, setCatalogo] = useState(null);   // null = carregando
  /* Sem busca nem faixas (29/11/2026, usuário: 'remova o filtro e botão de
     buscar'): a parede mostra tudo de uma vez. */
  const busca = '';
  const faixa = 'tudo';
  const [tip, abrirTip, fecharTip, manterTip] = window.useTooltip(60);
  const [ampliada, setAmpliada] = useState(null);   // { src, nome, retrato }
  useEffect(() => {
    if (!ampliada) return undefined;
    const tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); setAmpliada(null); } };
    window.addEventListener('keydown', tecla, true);
    return () => window.removeEventListener('keydown', tecla, true);
  }, [ampliada]);
  const giTip = { abrir: abrirTip, fechar: fecharTip };

  useEffect(() => {
    let vivo = true;
    (async () => {
      /* O catálogo INTEIRO, em blocos (28/11/2026). O select cru parava nas
         primeiras 1000 linhas do PostgREST, sem erro — e tudo de "Mo…" em
         diante (Mochila, Odre, Piercing, Tiara…) ficava fora da parede e as
         pinturas deles caíam em "Sobrando". */
      const paginada = (typeof fetchTabelaPaginada !== 'undefined' ? fetchTabelaPaginada : null) || window.fetchTabelaPaginada;
      const { data, error } = await paginada('itens', {
        colunas: 'slug, nome, base, arte, grupo, criatura_id, slot_equip, tipo_equip, categoria_equip, tipo_armadura, grupo_armas, valor_latao, tipo_item, magico',
        ordem: ['nome', 'slug'],
      });
      if (!vivo) return;
      if (error) { console.error('[imagens] catálogo não carregou:', error); setCatalogo([]); return; }
      setCatalogo(data || []);
    })();
    return () => { vivo = false; };
  }, []);

  const nomeDaBase = useMemo(() => {
    const m = {};
    ((typeof window !== 'undefined' && window.BASES_ITEM) || []).forEach((b) => { m[b.slug] = b.nome; });
    return m;
  }, []);

  /* O catálogo inteiro passa uma vez pelo arteDoItem: o que volta é a parede
     (armas uma a uma, o resto agrupado por pintura) e o que volta null é a
     lista do que falta pintar. */
  const parede = useMemo(() => {
    const vazio = { armas: [], secoes: [], falta: [], animaisSemCriatura: [], itensPintados: 0, pinturas: 0 };
    if (!catalogo || typeof window === 'undefined' || !window.arteDoItem) return vazio;
    const armas = [];
    const porSecao = new Map();   // secao → Map(src → { src, itens: [] })
    const falta = new Map();      // secao → [nomes]
    const srcs = new Set();
    let itensPintados = 0;
    /* ANIMAL É CRIATURA (31/12/2026, usuário: "Os Animais devem usar a mesma
       imagem das criaturas ... precisamos unir como se fossem uma coisa só").
       O item de animal ligado a uma criatura não tem moldura própria: o rosto
       dele já está em Criaturas. O que ainda não tem criatura (Coelho, Pato…)
       vai para a mesma seção, com a pintura que tiver. */
    const animaisSemCriatura = [];
    for (const c of catalogo) {
      if (c.grupo === 'Animais') {
        if (c.criatura_id == null) animaisSemCriatura.push({ src: window.arteDoItem(c), nome: c.nome, arq: c.slug });
        continue;
      }
      const src = window.arteDoItem(c);
      const secao = giSecaoDoItem(c);
      if (!src) {
        if (!falta.has(secao)) falta.set(secao, []);
        falta.get(secao).push(c.nome);
        /* O SEM PINTURA TAMBÉM APARECE (31/12/2026, usuário: "Mostre os itens sem
           pintura, com o fundo aguardando ser preenchido"): moldura vazia, na
           seção dele. */
        if (!porSecao.has(secao)) porSecao.set(secao, new Map());
        porSecao.get(secao).set('sem:' + c.slug, { src: null, itens: [c] });
        continue;
      }
      itensPintados += 1;
      srcs.add(src);
      if (giEhArma(c)) { armas.push({ item: c, src }); continue; }
      if (!porSecao.has(secao)) porSecao.set(secao, new Map());
      const doSrc = porSecao.get(secao);
      if (!doSrc.has(src)) doSrc.set(src, { src, itens: [] });
      doSrc.get(src).itens.push(c);
    }
    const ordemSecao = (nome) => {
      const i = GI_ORDEM_VESTIR.indexOf(nome);
      return i < 0 ? 100 : i;
    };
    // Dentro da seção do que se veste: de cima para baixo no corpo, e depois pelo nome.
    const ordemRegiao = (slot) => { const i = GI_ORDEM_REGIAO.indexOf(slot); return i < 0 ? 100 : i; };
    const secoes = [...porSecao.entries()]
      .map(([nome, m]) => ({
        nome,
        equip: ordemSecao(nome) < 100,
        /* UMA MOLDURA POR ITEM (31/12/2026, usuário: "mostrar a imagem e o item
           que ela usa. Quero todos os itens sendo mostrados, pode repetir a
           imagem"). Antes era uma por pintura, com "3 itens" no pé. */
        pecas: [...m.values()].flatMap((p) => p.itens.map((i) => ({
          src: p.src, slug: i.slug, nome: i.nome, itens: [i],
          ordem: ordemSecao(nome) < 100 ? ordemRegiao(i.slot_equip) : 0,
        })))
          .sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome, 'pt-BR')),
      }))
      .sort((a, b) => ordemSecao(a.nome) - ordemSecao(b.nome) || a.nome.localeCompare(b.nome, 'pt-BR'));
    return {
      armas: armas.sort((a, b) => a.item.nome.localeCompare(b.item.nome, 'pt-BR')),
      secoes,
      animaisSemCriatura,
      falta: [...falta.entries()].map(([regiao, nomes]) => ({ regiao, nomes }))
        .sort((a, b) => b.nomes.length - a.nomes.length),
      itensPintados,
      pinturas: srcs.size,
    };
  }, [catalogo, nomeDaBase]);

  /* As imagens do próprio sistema, que não são de item. */
  const sistema = useMemo(() => {
    if (typeof window === 'undefined') return { criaturas: [], energia: [], retratos: [] };
    const NOME_ENERGIA = { ef: 'Energia Física', eh: 'Energia Heroica', ka: 'Karma' };
    return {
      criaturas: (typeof window.rostosDeCriatura === 'function' ? window.rostosDeCriatura() : [])
        .map(({ arq, nome }) => ({ src: '/criaturas/' + arq + '.webp', nome: nome || giLegivel(arq), arq })),
      energia: Object.entries(window.ARTE_GEMA || {})
        .map(([k, src]) => ({ src, nome: NOME_ENERGIA[k] || k, arq: giArquivo(src) })),
      retratos: giRetratos(window.SALAO_RETRATOS),
    };
  }, []);

  /* AS QUE ESTÃO SOBRANDO (28/11/2026, usuário: "Lista na página imagens, as
     imagens que estão sobrando"). Toda pintura registrada (ARTE_PINTADA,
     ARTE_ITEM_SLUG, ARTE_ITEM_NOVA) que nenhum item do catálogo usa e que
     nenhuma casa vazia do boneco mostra — para o Mestre decidir se apaga,
     cria o item ou devolve a pintura a ele. */
  const sobrando = useMemo(() => {
    if (!catalogo || typeof window === 'undefined') return [];
    const usadas = new Set(GI_FRASCOS.map((p) => '/itens/' + p.arq + '.webp'));
    parede.armas.forEach((a) => usadas.add(a.src));
    parede.secoes.forEach((s) => s.pecas.forEach((p) => usadas.add(p.src)));
    if (typeof window.arteDoSlot === 'function') {
      const regioes = ['cabeca', 'ombros', 'bracos', 'maos', 'pernas', 'pes', 'mao_e', 'mao_d', 'saque_e', 'saque_d',
        'orelha', 'pescoco', 'capa', 'roupa', 'cintura', 'dedos', 'peito', 'rosto', 'costas', 'dorso', 'canela', 'luva', 'alforje'];
      const profissoes = ['', 'Guerreiro', 'Sacerdote', 'Ladino', 'Rastreador', 'Bardo', 'Mago'];
      regioes.forEach((r) => profissoes.forEach((p) => {
        try { const s = window.arteDoSlot(r, null, p); if (s) usadas.add(s); } catch (e) { /* região sem pintura */ }
      }));
    }
    const registradas = [
      ...[...(window.ARTE_PINTADA || [])].map((n) => '/equip/' + n + '.webp'),
      ...[...new Set([...(window.ARTE_ITEM_SLUG || []), ...(window.ARTE_ITEM_NOVA || [])])].map((n) => '/itens/' + n + '.webp'),
    ];
    return registradas.filter((src) => !usadas.has(src))
      .map((src) => ({ src, nome: giLegivel(giArquivo(src)), arq: giArquivo(src) }))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }, [catalogo, parede]);

  // A busca vale para a legenda, os itens da pintura e o arquivo.
  const q = giNormal(busca.trim());
  const casa = (...partes) => !q || partes.some((p) => giNormal(p).includes(q));
  const mostra = (f) => faixa === 'tudo' || faixa === f;

  const armasAVista = mostra('armas')
    ? parede.armas.filter(({ item, src }) => casa(item.nome, item.grupo_armas, giArquivo(src))) : [];
  const secoesAVista = parede.secoes
    .filter((s) => mostra(s.equip ? 'equip' : 'itens'))
    .map((s) => ({ ...s, pecas: s.pecas.filter((p) => casa(p.nome, p.src ? giArquivo(p.src) : '', ...p.itens.map((i) => i.nome))) }))
    .filter((s) => s.pecas.length);
  const criaturasAVista = mostra('criaturas')
    ? [...sistema.criaturas, ...parede.animaisSemCriatura].filter((p) => casa(p.nome, p.arq)) : [];
  const retratosAVista = mostra('retratos') ? sistema.retratos.filter((p) => casa(p.nome, p.pe, giArquivo(p.src))) : [];
  const condAVista = mostra('cond') ? GI_CONDICOES.filter(([a, n]) => casa(n, a)) : [];
  const frascosAVista = mostra('cond') && typeof window !== 'undefined'
    ? GI_FRASCOS.filter((p) => (window.ARTE_ITEM_SLUG || new Set()).has(p.arq) && casa(p.nome, p.arq)) : [];
  const energiaAVista = mostra('cond') ? sistema.energia.filter((p) => casa(p.nome, p.arq)) : [];
  const faltaAVista = mostra('falta')
    ? parede.falta.map((g) => ({ ...g, nomes: g.nomes.filter((n) => casa(n, g.regiao)) })).filter((g) => g.nomes.length)
    : [];
  const totalFalta = parede.falta.reduce((s, g) => s + g.nomes.length, 0);
  const faltaContada = faltaAVista.reduce((s, g) => s + g.nomes.length, 0);
  const sobrandoAVista = mostra('sobrando') ? sobrando.filter((p) => casa(p.nome, p.arq)) : [];

  const vazio = catalogo && !armasAVista.length && !secoesAVista.length && !criaturasAVista.length
    && !retratosAVista.length && !condAVista.length && !frascosAVista.length && !energiaAVista.length && !faltaAVista.length && !sobrandoAVista.length
    && faixa !== 'falta';

  return (
    <ModalShell
      title={lang === 'en' ? 'Images' : 'Imagens'}
      lang={lang}
      size="full"
      extraClass="modal-imagens"
      onClose={onClose}
    >
      <GiAmpliar.Provider value={setAmpliada}>
      <div className="gi">
        {/* ── o placar ── */}
        <div className="mn-passe mn-passe--igual gi-placar">
          <div className="mn-celula">
            <span className="mn-rotulo">Pinturas em uso</span>
            <span className="mn-celula-valor">{catalogo ? parede.pinturas : '—'}</span>
          </div>
          <div className="mn-celula">
            <span className="mn-rotulo">Itens pintados</span>
            <span className="mn-celula-valor">{catalogo ? parede.itensPintados : '—'}</span>
          </div>
          <div className="mn-celula">
            <span className="mn-rotulo">Itens sem pintura</span>
            <span className={'mn-celula-valor' + (totalFalta ? ' mn-celula-valor--alerta' : '')}>
              {catalogo ? totalFalta : '—'}
            </span>
          </div>
          <div className="mn-celula">
            <span className="mn-rotulo">Criaturas</span>
            <span className="mn-celula-valor">{sistema.criaturas.length}</span>
          </div>
          <div className="mn-celula">
            <span className="mn-rotulo">Condições</span>
            <span className="mn-celula-valor">{GI_CONDICOES.length}</span>
          </div>
        </div>

        {!catalogo && <p className="gi-nada">Carregando o catálogo…</p>}

        {vazio && (
          <p className="gi-nada">
            {busca.trim()
              ? <>Nenhuma pintura com <b>{busca.trim()}</b>.</>
              : 'Nada nesta faixa.'}
          </p>
        )}

        {/* ── as armas, uma a uma ── */}
        {giArmasPorTipo(armasAVista).map(({ nome, armas }) => (
          <GiSecao key={'armas-' + nome} titulo={nome} conta={armas.length + (armas.length === 1 ? ' arma' : ' armas')}>
            <div className="gi-grade">
              {armas.map(({ item, src }) => (
                <GiPeca key={item.slug} src={src} nome={item.nome} pe={item.grupo_armas} />
              ))}
            </div>
          </GiSecao>
        ))}

        {/* ── o resto do catálogo, uma moldura por pintura ── */}
        {secoesAVista.map(({ nome, pecas }) => (
          <GiSecao key={nome} titulo={nome} conta={giItens(pecas.length)}>
            <div className="gi-grade">
              {pecas.map((p) => <GiPeca key={p.slug} src={p.src} nome={p.nome}/>)}
            </div>
          </GiSecao>
        ))}

        {/* ── as imagens do sistema ── */}
        {criaturasAVista.length > 0 && (
          <GiSecao titulo="Criaturas" conta={criaturasAVista.length + (criaturasAVista.length === 1 ? ' rosto' : ' rostos')}
            nota="Um rosto por tipo de criatura: todas as fichas do tipo dividem a mesma pintura.">
            <div className="gi-grade">
              {criaturasAVista.map((p) => <GiPeca key={p.arq} src={p.src} nome={p.nome} />)}
            </div>
          </GiSecao>
        )}

        {retratosAVista.length > 0 && (
          <GiSecao titulo="Retratos" conta={retratosAVista.length + (retratosAVista.length === 1 ? ' retrato' : ' retratos')}
            nota="Os retratos do Salão do Herói: um por raça, gênero e profissão.">
            <div className="gi-grade">
              {retratosAVista.map((p) => <GiPeca key={p.src} src={p.src} nome={p.nome} retrato />)}
            </div>
          </GiSecao>
        )}

        {condAVista.length > 0 && (
          <GiSecao titulo="Condições" conta={condAVista.length + ' pinturas'}>
            <div className="gi-grade">
              {condAVista.map(([arq, nome]) => <GiPeca key={arq} src={'/cond/' + arq + '.webp'} nome={nome} />)}
            </div>
          </GiSecao>
        )}

        {frascosAVista.length > 0 && (
          <GiSecao titulo="Frascos" conta={frascosAVista.length + ' pinturas'}
            nota="O Frasco muda com o que está dentro: pela metade até três quartos da capacidade, cheio daí em diante. A cor é a do líquido.">
            <div className="gi-grade">
              {frascosAVista.map((p) => <GiPeca key={p.arq} src={'/itens/' + p.arq + '.webp'} nome={p.nome} />)}
            </div>
          </GiSecao>
        )}

        {energiaAVista.length > 0 && (
          <GiSecao titulo="Energias" conta={energiaAVista.length + ' pinturas'} nota="As três pedras do cartão Energias da ficha.">
            <div className="gi-grade">
              {energiaAVista.map((p) => <GiPeca key={p.src} src={p.src} nome={p.nome} />)}
            </div>
          </GiSecao>
        )}

        {/* ── itens do catálogo que ainda caem no glifo ── */}
        {mostra('falta') && catalogo && (
          <GiSecao titulo="Itens sem pintura" conta={giItens(faltaContada)}
            nota="Sem base escolhida, ou com uma base que ainda não foi pintada. Sai do próprio catálogo: item novo aparece aqui sozinho.">
            {faltaAVista.length === 0 && (
              <p className="gi-nada">
                {busca.trim()
                  ? <>Nenhum item sem pintura com <b>{busca.trim()}</b>.</>
                  : 'Nenhum item do catálogo está sem pintura.'}
              </p>
            )}
            <div className="gi-falta">
              {faltaAVista.map((g) => (
                <div className="mn-quadro-linha gi-falta-linha" key={g.regiao}>
                  <span className="gi-falta-regiao">{g.regiao}</span>
                  <span className="gi-falta-nomes">
                    {g.nomes.slice(0, 10).join(' · ')}
                    {g.nomes.length > 10 && <i> · e mais {g.nomes.length - 10}</i>}
                  </span>
                  <span className="mn-quadro-num gi-falta-num">{g.nomes.length}</span>
                </div>
              ))}
            </div>
          </GiSecao>
        )}

        {/* ── as pinturas que nenhum item usa ── */}
        {sobrandoAVista.length > 0 && (
          <GiSecao titulo="Sobrando" conta={sobrandoAVista.length + (sobrandoAVista.length === 1 ? ' pintura' : ' pinturas')}
            nota="Pinturas que já fizemos e que nenhum item do catálogo usa, nem as casas vazias do boneco. Dá para apagar o arquivo, criar o item ou devolver a pintura a ele.">
            <div className="gi-grade">
              {sobrandoAVista.map((p) => <GiPeca key={p.src} src={p.src} nome={p.nome} pe={p.arq} />)}
            </div>
          </GiSecao>
        )}

        <window.Tooltip tip={tip} onEnter={manterTip} onLeave={fecharTip} />

        <p className="gi-rodape">
          A pintura de cada item é a mesma da ficha e do inventário: vem da base escolhida no
          editor (<code>itens.base</code>) ou, sem base, do nome. Os arquivos ficam em
          {' '}<code>public/equip/</code>, <code>public/itens/</code>, <code>public/cond/</code>, <code>public/criaturas/</code> e <code>public/retratos/</code>;
          a pauta do Figma, em <code>.impeccable/arte-equipamentos.md</code>.
        </p>
      </div>
      </GiAmpliar.Provider>
      {ampliada && (
        <div className="gi-ampliada" role="dialog" aria-label={ampliada.nome} onClick={() => setAmpliada(null)}>
          <img className={ampliada.retrato ? 'gi-ampliada-img gi-ampliada-img--retrato' : 'gi-ampliada-img'} src={ampliada.src} alt="" />
          <span className="gi-ampliada-nome">{ampliada.nome}</span>
        </div>
      )}
    </ModalShell>
  );
}

Object.assign(window, { GaleriaImagensModal });
