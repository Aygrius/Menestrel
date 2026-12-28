/* ============================================================
   mundo-da-busca.jsx — a Ambientação (e o Diário) dentro do Ctrl+K
   ============================================================
   Usuário, 23/12/2026: "Ambientação e Compêndio também vão para o control+k,
   assim como o botão de nova criatura, novo item, etc. Depois que finalizado,
   não teremos o botão no topo e assim não teremos a página com as colunas."

   A busca (BuscaLivro, 09-bestiario) já tinha o índice do Compêndio. Aqui sai
   o índice do MUNDO, com as mesmas regras das listas que abrem as entradas —
   a `chave` é a que cada lista usa (chaveDa/chaveDoCartao em diario.jsx, o
   slug em entidades.jsx e grupos.jsx):
     · Mestre: o catálogo do mundo e as cópias da mesa ativa;
     · Jogador: o que o personagem escreveu, o que o Mestre liberou, as
       memórias dele, e só as entidades e os grupos que ele conhece.

   mundoDaBusca(ctx) → { agora, chegada }
     agora    o que a última abertura leu (ou null), para a lista já aparecer
     chegada  promessa de { linhas: [{ secao, chave, nome, grupos? }], falhou }
              `grupos` (28/12/2026) é o grupo da lista que abre a entrada: o
              reino da cidade, do local e da pessoa; a classe da entidade; a
              profissão do grupo. Reino e memória não têm.
   ctx = { jogador, historiaId, pjId, conheceEntidade, conheceGrupo }
   ============================================================ */
const _SECAO_DO_TIPO = { reino: 'lugares', cidade: 'cidades', local: 'locais', npc: 'npcs' };
const _mb = { chave: null, linhas: null };

function mundoDaBusca({ jogador = false, historiaId = null, pjId = null, conheceEntidade = null, conheceGrupo = null } = {}) {
  const sb = (typeof supabaseClient !== 'undefined' ? supabaseClient : window.supabaseClient);
  const deQuem = jogador ? 'pj:' + pjId : 'mesa:' + historiaId;
  let falhou = false;
  // Uma leitura que falha não derruba as outras: a busca avisa que falta parte.
  const rpc = async (nome, args) => {
    try {
      const { data, error } = await sb.rpc(nome, args);
      if (error || !data || data.ok === false) throw error || new Error((data && data.motivo) || 'sem_resposta');
      return data;
    } catch (e) { console.error('[busca no mundo]', nome, e); falhou = true; return {}; }
  };
  const doTipo = (e, chave) => (_SECAO_DO_TIPO[e.tipo] ? [{ secao: _SECAO_DO_TIPO[e.tipo], chave, nome: e.nome || '', _e: e }] : []);
  /* O reino guarda o slug; o nome sai dos reinos lidos na mesma abertura. */
  const comReino = (linhas) => {
    const nomeDoReino = {};
    linhas.forEach((l) => { if (l.secao === 'lugares' && l._e) [l._e.slug, l._e.id].forEach((k) => { if (k != null) nomeDoReino[String(k)] = l.nome; }); });
    return linhas.map(({ _e, ...l }) => {
      if (!_e || l.secao === 'lugares') return l;
      const attrs = _e.atributos && typeof _e.atributos === 'object' ? _e.atributos : {};
      const bruto = attrs.reino != null && attrs.reino !== '' ? attrs.reino : _e.reino;
      const s = bruto == null || bruto === '' ? '' : String(nomeDoReino[String(bruto)] || bruto);
      return { ...l, grupos: [s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Sem reino'] };
    });
  };

  const doMestre = async () => {
    const tipos = Object.keys(_SECAO_DO_TIPO);
    const [mesa, ...globais] = await Promise.all([
      historiaId ? rpc('listar_lore_historia', { p_historia_id: historiaId }) : {},
      ...tipos.map((t) => rpc('listar_catalogo_global', { p_tipo: t })),
    ]);
    return comReino([
      ...globais.flatMap((g, i) => (g.entradas || []).flatMap((e) => doTipo({ ...e, tipo: tipos[i] }, `g:${tipos[i]}:${String(e.id)}`))),
      ...(mesa.entradas || []).flatMap((e) => doTipo(e, `c:${e.tipo}:${String(e.id)}`)),
    ]);
  };
  const doJogador = async () => {
    if (!pjId) return [];
    const [diario, disp] = await Promise.all([
      rpc('listar_diario_lore', { p_personagem_id: pjId }),
      rpc('listar_diario_disponivel', { p_personagem_id: pjId }),
    ]);
    const vistos = new Set();
    const lore = [...(diario.entradas || []), ...(disp.lore || [])].flatMap((e) => {
      const chave = `${e.tipo}:${String(e.slug || e.id)}`;
      if (vistos.has(chave)) return [];
      vistos.add(chave);
      return doTipo(e, chave);
    });
    const memorias = (disp.memorias || [])
      .filter((m) => m.autor_id == null || String(m.autor_id) === String(pjId))
      .map((m) => ({ secao: 'memorias', chave: String(m.id), nome: m.titulo || '(sem título)' }));
    return [...comReino(lore), ...memorias];
  };
  const doCatalogo = async () => {
    const ok = window.carregarCatalogoMundo ? await window.carregarCatalogoMundo() : null;
    if (!ok || !window.mundoVigente) { falhou = true; return []; }
    const de = (tipo, secao, conhece, grupoDe) => window.mundoVigente(tipo)
      .filter((e) => !conhece || conhece(e)).map((e) => { const g = grupoDe ? grupoDe(e, 'pt') : ''; return { secao, chave: e.slug, nome: e.nome || '', grupos: g ? [g] : [] }; });
    return [...de('entidade', 'entidades', conheceEntidade, window.classeDaEntidade), ...de('grupo', 'grupos', conheceGrupo, window.profissaoDoGrupo)];
  };

  return {
    agora: _mb.chave === deQuem ? _mb.linhas : null,
    chegada: Promise.all([jogador ? doJogador() : doMestre(), doCatalogo()]).then((partes) => {
      const linhas = partes.flat();
      _mb.chave = falhou ? null : deQuem;
      _mb.linhas = falhou ? null : linhas;
      return { linhas, falhou };
    }),
  };
}

Object.assign(window, { mundoDaBusca });
