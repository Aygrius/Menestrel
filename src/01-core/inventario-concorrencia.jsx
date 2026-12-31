/* ============================================================
   inventario-concorrencia.jsx — várias telas, o mesmo inventário (02/10/2026)
   ============================================================
   personagens.inventario é um JSONB gravado inteiro pela tela de Inventário,
   pela Ficha e pela batalha. Quem segurava cópia antiga gravava por cima do
   que mudou por fora (a flecha gasta "voltava").

   Agora toda gravação do cliente é compare-and-swap em inventario_versao
   (gatilho em scripts/sql/inventario-versao-2026-10-02.sql). Em conflito:
     • gravarInventario (quem segura cópia): relê e grava a MESCLA de três
       vias — o que esta tela mudou desde a base, por cima do banco atual;
     • alterarInventario (mudança pontual, a batalha): relê e reaplica a fn.

   Spec: docs/superpowers/specs/2026-10-02-inventario-concorrencia-design.md
   ============================================================ */

const TENTATIVAS_INVENTARIO = 3;
const COLS_INVENTARIO = 'inventario, inventario_versao';

// Igualdade profunda: null e undefined iguais, ordem das chaves não importa.
function mesmoValor(a, b) {
  if (a === b) return true;
  if (a == null || b == null) return a == null && b == null;
  if (typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => mesmoValor(x, b[i]));
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (!mesmoValor(a[k], b[k])) return false;
  }
  return true;
}

/* Um item que os dois lados têm: parte de R e recebe só os campos que L
   mudou desde B. Quantidade mexida dos dois lados soma as diferenças; outro
   campo mexido dos dois lados fica com L (a intenção mais recente da tela). */
function mesclarItem(b, l, r, mesmaExplosao) {
  const out = { ...r };
  for (const k of new Set([...Object.keys(b), ...Object.keys(l)])) {
    if (mesmoValor(b[k], l[k])) continue;
    // A mesma explosão nos dois lados: a baixa da pilha original é UMA só.
    if (k === 'quantidade' && mesmaExplosao) { out[k] = l[k]; continue; }
    if (k === 'quantidade' && !mesmoValor(b[k], r[k])) {
      out[k] = (Number(r[k]) || 0) + (Number(l[k]) || 0) - (Number(b[k]) || 0);
    } else if (l[k] === undefined) {
      delete out[k];
    } else {
      out[k] = l[k];
    }
  }
  return out;
}

/* A MESMA EXPLOSÃO NOS DOIS LADOS (14/11/2026, auditoria item 15). Quando
   uma pilha não acumulável se desfaz em unidades (normalizarPilhas), a
   original fica com quantidade 1 e as outras nascem com ID DERIVADO dela
   (`<id>~1`, `<id>~2`…). Se as duas telas fizeram isso, os derivados novos
   aparecem iguais em L e em R — e a baixa da original (3 → 1) é a MESMA
   mudança, não duas: somar as diferenças daria 3 − 2 − 2 = −1, e a peça
   sumiria. Devolve os IDs originais que os dois lados explodiram. */
function explodidosNosDois(B, L, R) {
  const ids = (x) => new Set((Array.isArray(x && x.itens) ? x.itens : []).filter(Boolean).map((it) => it.instanceId));
  const iB = ids(B); const iL = ids(L); const iR = ids(R);
  const out = new Set();
  iL.forEach((id) => {
    if (typeof id !== 'string' || iB.has(id) || !iR.has(id)) return;   // novo nos DOIS lados
    const i = id.lastIndexOf('~');
    if (i > 0 && /^\d+$/.test(id.slice(i + 1))) out.add(id.slice(0, i));
  });
  return out;
}

/* Mescla de três vias: B = base (o banco quando L foi derivado), L = local,
   R = remoto (o banco agora). Remoção remota vence; item com quantidade ≤ 0
   sai; ordem de R, com os novos de L no fim.
   LIMITE CONHECIDO: se L junta duas pilhas e R gasta da pilha que L removeu,
   essa unidade volta (spec, seção 1). */
function mesclarInventario(base, local, remoto) {
  const B = base || {};
  const L = local || {};
  const R = remoto || {};
  const lista = (x) => (Array.isArray(x.itens) ? x.itens : []).filter(Boolean);
  const mB = new Map(lista(B).map((it) => [it.instanceId, it]));
  const mL = new Map(lista(L).map((it) => [it.instanceId, it]));
  const vivo = (it) => !(it.quantidade != null && Number(it.quantidade) <= 0);
  const explodidos = explodidosNosDois(B, L, R);
  const itens = [];
  const vistos = new Set();
  lista(R).forEach((r) => {
    vistos.add(r.instanceId);
    const b = mB.get(r.instanceId);
    const l = mL.get(r.instanceId);
    /* L removeu. Mas se R AUMENTOU a pilha nesse meio-tempo (14/11/2026,
       auditoria item 16) — a compra pela RPC comprar_item, o saque —, essas
       unidades chegaram depois do que L viu e não são dele para remover. Fica
       só o acréscimo (R − B); o que L removeu, sai. Gastar da pilha removida
       (R diminuiu) segue o limite conhecido acima. */
    if (b && !l) {
      const acrescimo = (Number(r.quantidade) || 0) - (Number(b.quantidade) || 0);
      if (b.quantidade != null && r.quantidade != null && acrescimo > 0) itens.push({ ...r, quantidade: acrescimo });
      return;
    }
    const item = b ? mesclarItem(b, l, r, explodidos.has(r.instanceId)) : (l || r);
    if (vivo(item)) itens.push(item);
  });
  lista(L).forEach((l) => {
    if (vistos.has(l.instanceId) || mB.has(l.instanceId)) return;   // já tratado, ou R removeu
    if (vivo(l)) itens.push(l);
  });
  const out = { ...R, itens };
  if (B.moedas || L.moedas || R.moedas) {
    const mb = B.moedas || {};
    const ml = L.moedas || {};
    const moedas = { ...(R.moedas || {}) };
    for (const k of new Set([...Object.keys(mb), ...Object.keys(ml)])) {
      const delta = (Number(ml[k]) || 0) - (Number(mb[k]) || 0);
      if (delta !== 0) moedas[k] = Math.max(0, (Number(moedas[k]) || 0) + delta);
    }
    out.moedas = moedas;
  }
  return out;
}

// Alguma denominação da carteira ficaria abaixo de zero na mescla? (item 46)
function moedaFicariaNegativa(base, local, remoto) {
  const mb = (base && base.moedas) || {};
  const ml = (local && local.moedas) || {};
  const mr = (remoto && remoto.moedas) || {};
  return [...new Set([...Object.keys(mb), ...Object.keys(ml)])].some((k) => {
    const delta = (Number(ml[k]) || 0) - (Number(mb[k]) || 0);
    return delta < 0 && (Number(mr[k]) || 0) + delta < 0;
  });
}

async function lerInventarioComVersao(pjId) {
  const { data, error } = await supabaseClient
    .from('personagens').select(COLS_INVENTARIO).eq('id', pjId).maybeSingle();
  if (error) return { error };
  if (!data) return { error: new Error('Personagem não encontrado.') };
  return { inventario: data.inventario || {}, versao: Number(data.inventario_versao) || 0 };
}

// Grava só se o banco ainda está na `versao`. Zero linhas = alguém gravou no meio.
async function gravarSeVersao(pjId, inventario, versao) {
  const { data, error } = await supabaseClient
    .from('personagens').update({ inventario })
    .eq('id', pjId).eq('inventario_versao', Number(versao) || 0)
    .select(COLS_INVENTARIO);
  if (error) return { error };
  const linha = Array.isArray(data) ? data[0] : data;
  if (!linha) return { conflito: true };
  return { ok: true, inventario: linha.inventario || inventario, versao: Number(linha.inventario_versao) || 0 };
}

const erroDe = (e) => {
  const err = e instanceof Error ? e : new Error((e && e.message) || String(e));
  /* O banco recusa o 81º item com 'inventario_cheio' (30/10/2026): quem
     mostra err.message mostra a frase, não a chave. */
  if (window.ehInventarioCheio && window.ehInventarioCheio(err)) return erroCheio();
  /* O IMÓVEL LONGE (06/12/2026, usuário: "Faça o servidor impedir usar o
     imóvel longe"): o gatilho personagens_inventario_imovel_longe recusa com
     'imovel_longe' e a frase no hint (scripts/sql/imovel-cidade-na-loja-e-
     trava-2026-12-06.sql). */
  if (/imovel_longe/.test(String((e && e.message) || ''))) {
    const e2 = new Error((e && e.hint) || 'O imóvel fica em outra cidade — daqui você só pode ver.');
    e2.motivo = 'imovel_longe';
    e2.hint = e && e.hint;
    return e2;
  }
  /* O LIMITE DE RECIPIENTES (31/12/2026, usuário: "O limite máximo do campo
     'Alforje' também é o limite de recipientes que os personagens podem
     carregar"): o gatilho personagens_inventario_recipientes recusa com
     'recipientes_demais' e a frase no hint
     (scripts/sql/limite-de-recipientes-2026-12-31.sql). */
  if (/recipientes_demais/.test(String((e && e.message) || ''))) {
    const e2 = new Error((e && e.hint) || 'O personagem carrega no máximo 5 recipientes.');
    e2.motivo = 'recipientes_demais';
    e2.hint = e && e.hint;
    return e2;
  }
  // Nenhum item solto (03/12/2026): a frase, com o item que não coube.
  if (window.ehSemRecipiente && window.ehSemRecipiente(err)) {
    const e2 = new Error(window.textoSemRecipiente(false, e && e.hint));
    e2.motivo = 'sem_recipiente';
    e2.hint = e && e.hint;
    return e2;
  }
  return err;
};
// "Inventário cheio", com a chave junto, para quem precisar reconhecer.
function erroCheio() {
  const err = new Error(window.textoInventarioCheio ? window.textoInventarioCheio(false) : 'Inventário cheio.');
  err.motivo = 'inventario_cheio';
  return err;
}
const estoura = (antes, depois) => !!(window.bauEstourou
  && window.bauEstourou(antes && antes.itens, depois && depois.itens));

/* A CARGA MÁXIMA (07/11/2026, usuário: "se um personagem tem 10/31, quer dizer
   que ele não pode passar de 31"). Pegar, saquear, fabricar, usar a batalha —
   tudo que grava o inventário passa por aqui. Só o que FAZ ENTRAR item é
   barrado (entrouItem): largar, desequipar e reorganizar seguem livres.
   A conta pede a Força/Físico do PJ e o catálogo dos itens dele, lidos só
   quando entrou algo. Falha de leitura não trava: melhor deixar passar que
   prender o inventário por uma rede ruim. */
function erroCarga() {
  const err = new Error(window.textoCargaMaxima ? window.textoCargaMaxima(false) : 'Carga máxima: largue algo antes.');
  err.motivo = 'carga_maxima';
  return err;
}
async function cargaEstoura(pjId, antes, depois) {
  const itensA = (antes && antes.itens) || [];
  const itensD = (depois && depois.itens) || [];
  if (!window.cargaEstourouCom || !window.entrouItem || !window.entrouItem(itensA, itensD)) return false;
  try {
    const slugs = [...new Set(itensD.map((it) => it && it.slug).filter(Boolean))];
    const [pjR, catR] = await Promise.all([
      supabaseClient.from('personagens').select('*').eq('id', pjId).maybeSingle(),
      supabaseClient.from('itens').select('*').in('slug', slugs),
    ]);
    if (pjR.error || !pjR.data || catR.error || !Array.isArray(catR.data)) return false;
    const cat = Object.fromEntries(catR.data.map((r) => [r.slug, r]));
    const atr = window.atributosEfetivosPJ ? window.atributosEfetivosPJ(pjR.data) : {};
    return window.cargaEstourouCom(itensA, itensD, cat, atr.forca, atr.fisico);
  } catch (_) { return false; }
}

/* RECEBER de outro PJ (07/11/2026): a transferência é RPC (transfer_item) e
   não passa por alterarInventario, então quem dá confere a carga de quem
   recebe antes. O item chega solto no baú, que é onde a RPC o põe. */
async function recebimentoEstouraCarga(pjDestinoId, slug, quantidade) {
  if (!pjDestinoId || !slug) return false;
  try {
    const r = await supabaseClient.from('personagens').select(COLS_INVENTARIO).eq('id', pjDestinoId).maybeSingle();
    if (r.error || !r.data) return false;
    const antes = { itens: (r.data.inventario && r.data.inventario.itens) || [] };
    const depois = { itens: [...antes.itens, { instanceId: '__recebido', slug, quantidade: Math.max(1, Number(quantidade) || 1) }] };
    return await cargaEstoura(pjDestinoId, antes, depois);
  } catch (_) { return false; }
}

/* Para quem segura cópia (Inventário, Ficha). `local` foi derivado de `base`,
   que o banco tinha na `versao`. Sem diferença, não grava. */
async function gravarInventario(pjId, { base, local, versao } = {}) {
  if (!pjId) return { ok: false, error: new Error('Sem personagem.') };
  if (mesmoValor(base, local)) return { ok: true, inventario: local, versao: Number(versao) || 0, gravou: false };
  // 80 casas (30/10/2026): recusa na tela, antes da ida ao banco.
  if (estoura(base, local)) return { ok: false, error: erroCheio() };
  if (await cargaEstoura(pjId, base, local)) return { ok: false, error: erroCarga() };
  try {
    let alvo = local;
    let v = versao;
    for (let i = 0; i < TENTATIVAS_INVENTARIO; i++) {
      const r = await gravarSeVersao(pjId, alvo, v);
      if (r.error) return { ok: false, error: erroDe(r.error) };
      if (r.ok) return { ...r, gravou: true };
      const atual = await lerInventarioComVersao(pjId);
      if (atual.error) return { ok: false, error: erroDe(atual.error) };
      // Reenvio depois de resposta perdida: a gravação anterior já chegou ao
      // banco (R já é exatamente o que queríamos), só a resposta se perdeu.
      // Mesclar de novo contaria a mesma mudança (ex.: quantidade) duas vezes.
      // LIMITE ACEITO (02/10/2026): daqui não dá para distinguir "a minha
      // escrita perdida chegou" de "outra tela fez a mudança idêntica" —
      // B=10 e as duas gastam 1: fica 9, não 8. Raro, e preferível a contar
      // em dobro toda resposta perdida.
      if (mesmoValor(atual.inventario, local)) {
        return { ok: true, inventario: atual.inventario, versao: atual.versao, gravou: false };
      }
      /* O GASTO QUE NÃO CABE (14/11/2026, auditoria item 46). A mescla da
         carteira faz max(0, R + (L − B)) por denominação: gastar 5 de ouro aqui
         quando outra tela já deixou 1 dava 0 — os 4 que faltavam saíam sem
         existir. Agora isso recusa a gravação; a tela relê e o jogador vê o
         saldo de verdade. */
      if (moedaFicariaNegativa(base, local, atual.inventario)) {
        const err = new Error('Moedas insuficientes: outra tela já gastou parte delas.');
        err.motivo = 'moedas_insuficientes';
        return { ok: false, error: err };
      }
      alvo = mesclarInventario(base, local, atual.inventario);
      v = atual.versao;
    }
    return { ok: false, error: new Error('O inventário mudou várias vezes seguidas; tente de novo.') };
  } catch (e) {
    return { ok: false, error: erroDe(e) };
  }
}

/* Para mudança pontual (a batalha): lê, aplica `fn`, grava com a trava; em
   conflito, reaplica sobre o dado novo. `fn` que devolve o mesmo objeto (ou
   null) = nada a gravar. */
async function alterarInventario(pjId, fn) {
  if (!pjId) return { ok: false, error: new Error('Sem personagem.') };
  try {
    for (let i = 0; i < TENTATIVAS_INVENTARIO; i++) {
      const atual = await lerInventarioComVersao(pjId);
      if (atual.error) return { ok: false, error: erroDe(atual.error) };
      const novo = fn(atual.inventario);
      if (!novo || novo === atual.inventario) {
        return { ok: true, inventario: atual.inventario, versao: atual.versao, gravou: false };
      }
      if (estoura(atual.inventario, novo)) return { ok: false, error: erroCheio() };
      if (await cargaEstoura(pjId, atual.inventario, novo)) return { ok: false, error: erroCarga() };
      const r = await gravarSeVersao(pjId, novo, atual.versao);
      if (r.error) return { ok: false, error: erroDe(r.error) };
      if (r.ok) return { ...r, gravou: true };
    }
    return { ok: false, error: new Error('O inventário mudou várias vezes seguidas; tente de novo.') };
  } catch (e) {
    return { ok: false, error: erroDe(e) };
  }
}

// A recusa que não muda tentando de novo: carga máxima, inventário cheio e o
// gasto de moeda que não cabe mais (item 46).
function recusaDefinitiva(err) {
  return !!err && (err.motivo === 'carga_maxima' || err.motivo === 'inventario_cheio' || err.motivo === 'sem_recipiente' || err.motivo === 'imovel_longe' || err.motivo === 'recipientes_demais'
    || err.motivo === 'moedas_insuficientes');
}

/* Gravador por PJ para a tela que segura cópia (InventarioList). O autosave,
   o flush ao sair e o flush ao trocar de PJ podem se sobrepor na mesma aba;
   cada um calculando a diferença a partir de uma base velha contaria a mesma
   mudança duas vezes. Aqui: uma gravação por vez, cada uma partindo da última
   base que o banco confirmou, e o que a tela mudou DURANTE a gravação é
   rebaseado por cima do resultado. */
function criarGravadorInventario() {
  const regs = {};
  let fila = Promise.resolve();
  return {
    carregar(pjId, inventario, versao) { regs[pjId] = { base: inventario, versao: Number(versao) || 0, local: inventario }; },
    tem(pjId) { return !!regs[pjId]; },
    alterar(pjId, local) { if (regs[pjId]) regs[pjId].local = local; },
    atual(pjId) { return regs[pjId] ? regs[pjId].local : null; },
    sujo(pjId) { const r = regs[pjId]; return !!r && !mesmoValor(r.base, r.local); },
    /* RECUSA DEFINITIVA (14/11/2026, auditoria item 14): carga máxima ou baú
       cheio não passam numa segunda tentativa — o `local` recusado ficaria
       sujo para sempre e toda gravação seguinte o levaria junto, recusada em
       silêncio. Volta à última base que o banco confirmou e devolve-a. */
    descartar(pjId) {
      const r = regs[pjId];
      if (!r) return null;
      r.local = r.base;
      r.talvezGravado = null;
      return r.base;
    },
    salvar(pjId) {
      const tarefa = fila.then(async () => {
        const r = regs[pjId];
        if (!r) return { ok: true, gravou: false, enviado: null, inventario: null, versao: 0 };
        /* A gravação anterior falhou (02/10/2026): pode ter chegado ao banco
           com a resposta perdida. Se o banco está exatamente no que foi
           enviado, aquilo vira a base — senão a mescla contra a base velha
           contaria a mesma mudança duas vezes (10→8, depois 7 viraria 5).
           Se está diferente, não chegou (ou foi atropelada): segue a base
           velha e o conflito mescla normalmente. Releitura com erro: não
           grava e guarda a dúvida para a próxima.
           LIMITE ACEITO: se a resposta perdida foi a de uma nova tentativa
           depois de um conflito, o que chegou ao banco é a MESCLA, não o
           enviado — a conferência acima não casa e a mudança ainda pode ser
           contada duas vezes. Exige conflito e rede caindo na mesma gravação.
           Correção conhecida: gravarInventario devolver o último alvo tentado
           e conferir contra ele. Também cai aqui quem gravou por cima depois
           da escrita perdida — sem chave de idempotência no servidor, não há
           como distinguir. */
        if (r.talvezGravado) {
          let atual;
          try { atual = await lerInventarioComVersao(pjId); } catch (e) { atual = { error: e }; }
          if (atual.error) return { ok: false, error: erroDe(atual.error) };
          if (mesmoValor(atual.inventario, r.talvezGravado)) {
            r.base = atual.inventario;
            r.versao = atual.versao;
          }
          r.talvezGravado = null;
        }
        const enviado = r.local;
        const res = await gravarInventario(pjId, { base: r.base, local: enviado, versao: r.versao });
        // Recusada na tela (carga/baú cheio), não foi ao banco: nada "talvez gravado".
        if (!res.ok) { if (!recusaDefinitiva(res.error)) r.talvezGravado = enviado; return res; }
        r.base = res.inventario;
        r.versao = res.versao;
        r.local = r.local === enviado ? res.inventario : mesclarInventario(enviado, r.local, res.inventario);
        return { ok: true, gravou: res.gravou, enviado, inventario: res.inventario, versao: res.versao };
      });
      fila = tarefa.catch(() => {});
      return tarefa;
    },
  };
}

Object.assign(window, {
  cargaEstoura, recebimentoEstouraCarga, mesmoValor, mesclarInventario, gravarInventario, alterarInventario, criarGravadorInventario,
  recusaDefinitiva, explodidosNosDois, moedaFicariaNegativa });
