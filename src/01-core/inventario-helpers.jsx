/* ============================================================
   INVENTÁRIO-HELPERS — Helpers compartilhados de domínio
   ============================================================
   Constantes e funções puras usadas por múltiplas fases:
   - Fase 7 (Inventário + Loja)
   - app.jsx: bloco [16] DarMoedasModal (usa MOEDA_ORDEM, moedasToLatao)
   - app.jsx: bloco [21] ItensList (usa latoesToMoedas)
   - Fases futuras (Personagens, Ficha, etc)

   ── Moedas ─────────────────────────────────────────────────
   - MOEDA_FATOR:    fatores de conversão (ouro=1000, prata=100,
                     cobre=10, latao=1 latões)
   - MOEDA_ORDEM:    ordem canônica de exibição
   - moedasToLatao:  objeto {ouro,prata,...} → total em latões
   - latoesToMoedas: total em latões → objeto canônico

   ── Slots de equipamento ───────────────────────────────────
   - SLOT_LABELS:        i18n PT/EN dos 8 slots
   - normalizaRaca:      normaliza raça pra pequenino/anao/outras
   - getMaosRequeridas:  quantas mãos uma arma exige p/ uma raça
   - getSlotsState:      mapa slot → instanceId atualmente equipado

   ── Inventário (instância + container) ─────────────────────
   - novoInstanceId:         gera ID único por instância (timestamp+random)
   - ehContainer:            o catálogo desse item declara armazena > 0?
   - capacidadeContainer:    {armazena, usado, livre, tipoAceito, filhos}
   - podeMoverParaContainer: valida mover item p/ container (tipo S/L
                             + espaço livre)

   ── Ficha do Personagem (Fase 11) ──────────────────────────
   - calcArmadura:   soma de absorção dos itens equipados
   - gerarAtaques:   lista de ataques derivados (armas equipadas + magias
                     com dano)

   Sem deps externas. Carregar em 01-core/, antes de qualquer
   arquivo que use esses identificadores.
   ============================================================ */

// Mescla e trava de versão do inventário (02/10/2026). Importado daqui para
// chegar a todo mundo que já importa os helpers (app e testes).
import './inventario-concorrencia.jsx';
// Casas livres da grade do inventário e dos recipientes (02/10/2026).
import './inventario-casas.jsx';

// ── Moedas ──────────────────────────────────────────────────────────────────
const MOEDA_FATOR = { ouro: 1000, prata: 100, cobre: 10, latao: 1 };
const MOEDA_ORDEM = ['ouro', 'prata', 'cobre', 'latao'];
function moedasToLatao(m) {
  return Object.entries(m || {}).reduce((s, [k, v]) => s + (MOEDA_FATOR[k] || 0) * (v || 0), 0);
}
// Helper local: latão (int) → objeto de moedas em representação canônica
function latoesToMoedas(total) {
  const t = Math.max(0, total | 0);
  return {
    ouro:  Math.floor(t / 1000),
    prata: Math.floor((t % 1000) / 100),
    cobre: Math.floor((t % 100) / 10),
    latao: t % 10,
  };
}


/* PREÇO POR EXTENSO (23/10/2026): "o custo da arma Hongor-Tun está como 12000
   moedas, fica a pergunta, moedas de que? [...] seria mais interessante que o
   preço fosse 12 moedas de ouro." (usuário). O valor continua gravado em latão
   (1 ouro = 10 prata = 100 cobre = 1000 latão); o que se mostra é a quantia
   nas moedas maiores: 12000 → "12 moedas de ouro", 5234 → "5 moedas de ouro,
   2 de prata, 3 de cobre e 4 de latão". `zero` é o texto do 0. */
function precoPorExtenso(latao, lang, zero) {
  const en = lang === 'en';
  const m = latoesToMoedas(Math.max(0, Math.round(Number(latao) || 0)));
  const nomes = en
    ? { ouro: 'gold', prata: 'silver', cobre: 'copper', latao: 'brass' }
    : { ouro: 'ouro', prata: 'prata', cobre: 'cobre', latao: 'latão' };
  const partes = MOEDA_ORDEM.filter((t) => m[t] > 0);
  if (!partes.length) return zero != null ? zero : (en ? 'no coins' : 'nenhuma moeda');
  const frag = partes.map((t, i) => {
    const n = m[t].toLocaleString(en ? 'en-US' : 'pt-BR');
    if (en) return i === 0 ? `${n} ${nomes[t]} coin${m[t] > 1 ? 's' : ''}` : `${n} ${nomes[t]}`;
    return i === 0 ? `${n} moeda${m[t] > 1 ? 's' : ''} de ${nomes[t]}` : `${n} de ${nomes[t]}`;
  });
  if (frag.length === 1) return frag[0];
  return frag.slice(0, -1).join(', ') + (en ? ' and ' : ' e ') + frag[frag.length - 1];
}
/* A ajuda embaixo dos campos de preço (23/10/2026): o Mestre digita o valor
   (gravado em latão) e lê na hora a quantia nas moedas maiores. */
function ajudaDoPreco(latao, lang) {
  const en = lang === 'en';
  const n = Math.round(Number(latao) || 0);
  // Sem a palavra latão como unidade: o campo se chama só Valor (decisão
  // anterior do usuário). Vazio ou 0 não leva ajuda.
  if (n <= 0) return '';
  return '= ' + precoPorExtenso(n, lang);
}
// ── Leitura de tabela inteira ───────────────────────────────────────────────
// fetchTabelaPaginada — lê uma tabela INTEIRA em blocos de 1000.
//
// ⚠️ O PostgREST devolve no máximo 1000 linhas por request e NÃO avisa: a
// resposta vem 200 OK com os primeiros 1000 e ponto. Um `.select('*')` cru
// numa tabela que cresceu passa a mentir em silêncio — no caso de `itens`,
// armas e armaduras sumiriam do combate sem erro nenhum.
//
// Opções (todas opcionais):
//   colunas  string do select ('*' por padrão)
//   ordem    array de colunas, aplicadas em sequência (['grupo','nome'])
//   filtros  array de [coluna, valor] aplicados como .eq()
//
// Genérica porque as chamadas do app não têm o mesmo formato: uma filtra por
// grupo, outra pede só duas colunas, outras ordenam diferente.
// Cobertura: 01-core/paginacao.test.js.
async function fetchTabelaPaginada(tabela, opcoes) {
  const { colunas = '*', ordem = [], filtros = [] } = opcoes || {};
  const PAGE = 1000;
  let all = [];
  let from = 0;
  for (;;) {
    let q = supabaseClient.from(tabela).select(colunas);
    for (const [col, val] of filtros) q = q.eq(col, val);
    for (const col of ordem) q = q.order(col);
    const { data, error } = await q.range(from, from + PAGE - 1);
    if (error) return { data: null, error };
    all = all.concat(data || []);
    if (!data || data.length < PAGE) break;
    from += PAGE;
  }
  return { data: all, error: null };
}

/* Catálogo de itens completo, na ordem canônica de exibição.

   GUARDADO POR 5 MINUTOS (05/12/2026). São ~1.900 linhas e 2,5 MB de JSON em
   duas páginas, e cada tela que usa o catálogo (ficha, inventário, loja,
   batalha, estoque, bestiário) o baixava de novo: abrir a ficha e ir à Loja
   eram duas cargas inteiras. Agora as telas dividem a mesma carga.
     · cada chamada recebe a SUA lista (cópia rasa): ordenar ou filtrar numa
       tela não mexe na da outra;
     · carga que falhou não fica guardada;
     · o editor de catálogo chama invalidarCatalogo() ao gravar; quem edita
       em outra máquina aparece em até 5 minutos (antes, na próxima tela);
     · a carga é do CLIENTE que a fez — outra sessão não a herda. */
const CATALOGO_TTL_MS = 5 * 60 * 1000;
let _catalogoGuardado = null;   // { cliente, em, promessa }
function invalidarCatalogo() { _catalogoGuardado = null; }
function fetchCatalogoCompleto() {
  const cliente = typeof supabaseClient !== 'undefined' ? supabaseClient : null;
  const copia = (r) => ({ data: Array.isArray(r && r.data) ? r.data.slice() : (r ? r.data : null), error: r ? r.error : null });
  const g = _catalogoGuardado;
  if (g && g.cliente === cliente && Date.now() - g.em < CATALOGO_TTL_MS) return g.promessa.then(copia);
  const entrada = { cliente, em: Date.now(), promessa: fetchTabelaPaginada('itens', { ordem: ['grupo', 'nome'] }) };
  _catalogoGuardado = entrada;
  const largar = () => { if (_catalogoGuardado === entrada) _catalogoGuardado = null; };
  entrada.promessa.then((r) => { if (!r || r.error) largar(); }, largar);
  return entrada.promessa.then(copia);
}

// ── Slots de equipamento ────────────────────────────────────────────────────
const SLOT_LABELS = {
  pt: { mao_d: 'Punhos', mao_e: 'Punhos', saque_d: 'Saque rápido', saque_e: 'Saque rápido',
        cabeca: 'Cabeça', rosto: 'Rosto', orelha: 'Orelha', pescoco: 'Pescoço',
        ombro: 'Ombro', costas: 'Costas', dorso: 'Dorso', peito: 'Peito',
        /* Casas de 31/12/2026 (usuário): o Pulso saiu e seus adornos ficam com o
           Dedo, na casa "Joias"; as casas de arma e escudo são "Punhos" (o slug
           segue `mao`); e a casa nova "Mão" (slug `luva`) recebe luva e manopla. */
        braco: 'Braço', dedo: 'Joias', pulso: 'Joias', mao: 'Punhos', luva: 'Mão', perna: 'Perna',
        cintura: 'Cintura', canela: 'Canela', pe: 'Pé', alforje: 'Alforje',
        // vocabulário antigo (instâncias gravadas antes de 26/10/2026)
        ombros: 'Ombro', maos: 'Punhos', bracos: 'Braço', pernas: 'Perna', pes: 'Pé' },
  en: { mao_d: 'Fists', mao_e: 'Fists', saque_d: 'Quick draw', saque_e: 'Quick draw',
        cabeca: 'Head', rosto: 'Face', orelha: 'Ear', pescoco: 'Neck',
        ombro: 'Shoulder', costas: 'Back', dorso: 'Torso', peito: 'Chest',
        braco: 'Arm', dedo: 'Jewelry', pulso: 'Jewelry', mao: 'Fists', luva: 'Hand', perna: 'Leg',
        cintura: 'Waist', canela: 'Shin', pe: 'Foot', alforje: 'Saddlebag',
        ombros: 'Shoulder', maos: 'Fists', bracos: 'Arm', pernas: 'Leg', pes: 'Foot' },
};

/* ── As 17 regiões do corpo e suas casas (proposta aprovada em 26/10/2026) ──
   O total de casas da região vale para a SOMA de equipamento + vestimenta +
   adorno nela. As mãos têm ainda 2 casas de SAQUE RÁPIDO (saque_e/saque_d):
   a peça ali guardada NÃO está equipada (sem efeitos) e troca de lugar com a
   mão pelo botão ⇄ (trocarSaqueRapido).
   O Pé caiu para 1 casa em 30/10/2026 (usuário: "Mude o pé para 1 casa"):
   bota de armadura e sandália não se calçam juntas. */
const REGIOES_EQUIP = {
  cabeca: 1, orelha: 4, rosto: 2, pescoco: 3, ombro: 1, costas: 2, dorso: 1,
  // Cintura em 4 desde 03/12/2026 (usuário): cinto, calça e os recipientes de líquido.
  // 31/12/2026: o Pulso (2) juntou-se ao Dedo (10 + 2 = 12) e entrou a Mão
  // de luva e manopla (`luva`, 2). `mao` continua sendo a das armas ("Punhos").
  // O Braço caiu para 1 no mesmo dia (a segunda casa era a da manopla), e a Mão
  // também é 1 (usuário: "No campo 'mão' só pode 1 slot"): luva OU manopla.
  // Ombro, Perna e Canela também são 1 (usuário, 31/12/2026).
  peito: 3, braco: 1, dedo: 12, luva: 1, mao: 2, perna: 1, cintura: 4,
  // Alforje (o que pendura na cintura) em 5 desde 03/12/2026 (usuário: "Permita
  // ter até 5 mochilas, algibeiras, etc equipadas").
  canela: 1, pe: 1, alforje: 5,
};

// Slot antigo (gravado em instâncias/catálogo até 26/10/2026) → região nova.
const SLOT_CANONICO = {
  orelhas: 'orelha', dedos: 'dedo', maos: 'mao', pernas: 'perna', pes: 'pe',
  ombros: 'ombro', bracos: 'braco', corpo: 'peito',
  capa: 'costas', roupa: 'peito', colar: 'pescoco', brinco: 'orelha',
  joia: 'dedo', cinto: 'cintura', pulso: 'dedo',
  mao_d: 'mao_d', mao_e: 'mao_e', saque_d: 'saque_d', saque_e: 'saque_e',
};
/* `peito` NÃO está na tabela, e é de propósito: é a única palavra que mudou de
   dono na migração de 26/10, e sozinha ela é ambígua. Em INSTÂNCIA equipada
   antiga é o peitoral (hoje `dorso`); no CATÁLOGO de hoje é a região dos
   adornos e roupas, e vale por si. Quem sabe qual dos dois tem na mão
   desambigua antes de chamar — a ficha faz isso em `regiaoCanonicaDe` (pelo
   `it.slot`) e em `regiaoDoCatalogo` (pelo `categoria_equip`), e o estado das
   casas, em EQUIP_ALIAS. Resolver aqui, com um só palpite, erraria metade dos
   casos em silêncio. */
function slotCanonico(slot) {
  if (!slot) return slot;
  return SLOT_CANONICO[slot] || slot;
}
function normalizaRaca(raca) {
  const r = (raca || '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
  if (r.includes('pequen') || r.includes('halfling') || r.includes('hobbit')) return 'pequenino';
  if (r.includes('anao') || r.includes('dwarf')) return 'anao';
  return 'outras';
}
/* UMA COLUNA DE MÃOS PARA TODOS (06/10/2026, pedido do usuário): "remova a
   limitação de uso de armas das raças anão, pequenino, etc. A limitação será
   pelo campo 'força mínima'. Você deve manter apenas a quantidade mínima de
   mãos para usar determinado item, que atualmente está escrito 'Mãos (Outras
   Raças)'."

   Antes esta função escolhia entre três colunas pela raça, e coluna VAZIA
   queria dizer "esta raça não pode usar" — era daí que saía o "Proibido para
   Anão". Agora vale `maos_outras` para qualquer um. O segundo argumento
   continua aceito porque meia dúzia de chamadores ainda o passam, e ignorá-lo
   aqui é o que garante que a limitação não volte por uma delas; as colunas
   antigas seguem no banco, sem efeito de regra. */
function getMaosRequeridas(cat, _raca) {
  const v = cat ? cat.maos_outras : null;
  return v == null ? null : Number(v);
}
function getSlotsState(itens, catalogoBySlug, raca) {
  // Chaves canônicas das casas de EQUIPAMENTO (armadura/arma) + saque rápido.
  const s = {
    mao_d: null, mao_e: null, saque_d: null, saque_e: null,
    cabeca: null, ombro: null, dorso: null, braco: null,
    mao: null, luva: null, perna: null, canela: null, pe: null,
    // espelhos no vocabulário antigo (leitores anteriores a 26/10/2026)
    ombros: null, peito: null, bracos: null, maos: null, pernas: null, pes: null,
  };
  /* Instância equipada antiga com slot 'peito' é o peitoral — hoje, dorso.
     `maos` é a REGIÃO das mãos (manoplas), e por isso vira `mao` — a mesma
     tradução de SLOT_CANONICO e de VESTE_SLOT_ALIAS. Mandá-la para `mao_d`
     fazia a manopla de uma instância antiga ocupar a mão de ARMA: a ficha
     contava uma mão a menos e recusava a arma de duas mãos (29/10/2026). */
  const EQUIP_ALIAS = { ombros: 'ombro', peito: 'dorso', pernas: 'perna', pes: 'pe', bracos: 'braco', maos: 'mao' };
  /* O espelho é o CAMINHO DE VOLTA, e precisa cobrir todo o EQUIP_ALIAS: quem
     pergunta pela casa usa o nome do catálogo (`slots[cat.slot_equip]`, em
     07-inventario), e chave sem espelho responde `undefined` — ou seja, "casa
     livre". Faltavam `braco` e `mao`, e com eles duas braçadeiras (ou duas
     manoplas) entravam na mesma região sem recusa (29/10/2026). */
  const LEGADO = { ombro: 'ombros', dorso: 'peito', braco: 'bracos', mao: 'maos', perna: 'pernas', pe: 'pes' };
  for (const it of (itens || [])) {
    if (!it.slot) continue;
    const cat = catalogoBySlug[it.slug];
    if (!cat) continue;
    /* Saque rápido: a peça guarda o slot mas NÃO está equipada (sem efeitos).
       ARMA DE DUAS MÃOS OCUPA OS DOIS SAQUES (26/10/2026, pedido do usuário:
       "colocar um arco em saque rápido deve ocupar os dois slots em espera
       também"): quem guarda o arco na espera não tem mão livre para outra
       arma na hora de sacar — a mesma regra que as mãos já tinham. */
    if (it.slot === 'saque_d' || it.slot === 'saque_e') {
      s[it.slot] = it.instanceId;
      if (getMaosRequeridas(cat, raca) === 2) {
        s[it.slot === 'saque_d' ? 'saque_e' : 'saque_d'] = it.instanceId;
      }
      continue;
    }
    if (!it.equipado) continue;
    const key = EQUIP_ALIAS[it.slot] || it.slot;
    s[key] = it.instanceId;
    if (LEGADO[key]) s[LEGADO[key]] = it.instanceId;        // espelho antigo
    if ((key === 'mao_d' || key === 'mao_e') && getMaosRequeridas(cat, raca) === 2) {
      s[key === 'mao_d' ? 'mao_e' : 'mao_d'] = it.instanceId;
    }
  }
  return s;
}

/* ── A ARMA NOVA TIRA AS DA MÃO (03/12/2026) ─────────────────────────────────
   Usuário: "Se um personagem está equipado com um escudo e uma adaga, ao clicar
   em um arco e mandar equipar, o arco vai ser equipado e as outras armas vão
   ficar em seu inventário dentro dos recipientes."
   Puro. Diz em que mão a arma entra e devolve a lista com as peças que saem da
   mão já soltas (equipado:false, sem slot, sem recipiente) — quem as guarda é
   o banco, na gravação (_menestrel_guardar_soltos põe o item solto no
   recipiente que couber; sem nenhum, recusa com 'sem_recipiente').
     · duas mãos: saem as duas;
     · uma mão: sem mão livre, sai a da direita (ou a de duas mãos que ocupa
       as duas), e a nova entra na direita.
   Devolve null quando a raça não usa a arma (getMaosRequeridas null). */
function liberarMaosPara(itens, cat, catalogoBySlug, raca) {
  const lista = itens || [];
  const maos = getMaosRequeridas(cat, raca);
  if (!maos) return null;
  const s = getSlotsState(lista, catalogoBySlug, raca);
  const livres = (s.mao_d ? 0 : 1) + (s.mao_e ? 0 : 1);
  if (livres >= maos) return { slot: !s.mao_d ? 'mao_d' : 'mao_e', itens: lista, soltas: [] };
  const sai = new Set(maos === 2 ? [s.mao_d, s.mao_e].filter(Boolean) : [s.mao_d]);
  return {
    slot: 'mao_d',
    soltas: [...sai],
    itens: lista.map((it) => (sai.has(it.instanceId)
      ? { ...it, equipado: false, slot: null, containerId: null }
      : it)),
  };
}

/* ── SAQUE RÁPIDO (26/10/2026) ───────────────────────────────────────────────
   Cada mão tem uma casa de reserva (saque_e/saque_d). A peça ali fica com
   { slot: 'saque_X', equipado: false }: aparece na casa, mas não dá efeito
   nenhum (pecaNoCorpo ignora, calcularFicha ignora). O botão ⇄ troca a peça
   da mão pela do saque sem passar pelo inventário. Puro: devolve NOVA lista. */
function moverParaSaque(itens, instanceId, lado, catalogoBySlug, raca) {
  const slotSaque = lado === 'e' ? 'saque_e' : 'saque_d';
  const outroSaque = lado === 'e' ? 'saque_d' : 'saque_e';
  const chegando = (itens || []).find((it) => it.instanceId === instanceId);
  /* Quem ocupa os DOIS saques não divide a espera com ninguém: a arma de duas
     mãos que chega manda a vizinha para a mochila, e a vizinha de duas mãos
     sai para dar lugar à que chega. Sem catálogo, não dá para saber quantas
     mãos a peça pede — aí só a troca simples acontece. */
  const duasMaos = (it) => {
    if (!catalogoBySlug || !it) return false;
    const cat = catalogoBySlug[it.slug];
    return !!cat && getMaosRequeridas(cat, raca) === 2;
  };
  const vizinha = (itens || []).find((it) => it.slot === outroSaque);
  const expulsarVizinha = !!vizinha && (duasMaos(chegando) || duasMaos(vizinha));
  return (itens || []).map((it) => {
    if (it.instanceId === instanceId) {
      return { ...it, slot: slotSaque, equipado: false, vestido: false, vesteSlot: null, containerId: null };
    }
    if (expulsarVizinha && it.instanceId === vizinha.instanceId) {
      return { ...it, slot: null, equipado: false, vestido: false, vesteSlot: null };
    }
    return it;
  });
}
function trocarSaqueRapido(itens, lado, catalogoBySlug, raca) {
  const slotMao = lado === 'e' ? 'mao_e' : 'mao_d';
  const slotSaque = lado === 'e' ? 'saque_e' : 'saque_d';
  const outraMao = lado === 'e' ? 'mao_d' : 'mao_e';
  const naMao = (itens || []).find((it) => it.equipado && it.slot === slotMao);
  const noSaque = (itens || []).find((it) => it.slot === slotSaque);
  if (!naMao && !noSaque) return itens;
  // Arma de DUAS MÃOS subindo do saque precisa da outra mão livre (a peça
  // que desce para o saque libera a desta mão). Sem catálogo, não valida.
  if (noSaque && catalogoBySlug) {
    const cat = catalogoBySlug[noSaque.slug];
    const ocupadaPorOutro = (itens || []).some((it) =>
      it.equipado && it.slot === outraMao && (!naMao || it.instanceId !== naMao.instanceId));
    if (cat && getMaosRequeridas(cat, raca) === 2 && ocupadaPorOutro) return itens;
  }
  return (itens || []).map((it) => {
    if (noSaque && it.instanceId === noSaque.instanceId) {
      return { ...it, slot: slotMao, equipado: true };
    }
    if (naMao && it.instanceId === naMao.instanceId) {
      return { ...it, slot: slotSaque, equipado: false };
    }
    return it;
  });
}

// ── Instância de item ───────────────────────────────────────────────────────
function novoInstanceId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// ── Container (nesting 1 nível, S/L exclusivos) ─────────────────────────────
/* ITEM À VENDA (02/10/2026): o anúncio da loja não tira mais o item do
   inventário — a instância ganha anuncio_id e fica travada até ser vendida ou
   retirada (scripts/sql/venda-pendente-2026-10-02.sql). Quem consome, lista
   para uso ou empilha passa por aqui e ignora o que está à venda. */
function estaAVenda(it) {
  return !!(it && it.anuncio_id != null);
}
function itensLivres(itens) {
  return (Array.isArray(itens) ? itens : []).filter((it) => it && !estaAVenda(it));
}

function ehContainer(cat) {
  return !!(cat && cat.armazena != null && Number(cat.armazena) > 0);
}

/* ── O QUE JÁ VEM DENTRO DO ITEM À VENDA (29/10/2026) ────────────────────────
   "Torne possível vender itens na loja que tenham itens armazenados dentro
   deles, por exemplo uma algibeira sempre de moedas." (usuário)

   A entrada da loja ganha `conteudo: [{ slug, quantidade }]`. Três regras
   puras, e as três moram aqui porque os TRÊS lados precisam dar a mesma
   resposta: o painel do Mestre que monta o pacote, o balcão do jogador que
   mostra o preço antes de cobrar, e o comprar_item que cobra e entrega
   (scripts/sql/fileiras-e-conteudo-da-loja-2026-10-29.sql espelha isto).

   O PREÇO SOMA O CONTEÚDO. Sem essa linha, uma algibeira com 100 moedas de
   ouro sairia pelo preço da algibeira — uma máquina de dinheiro, e o jogador
   nem estaria trapaceando. O Mestre continua mandando: `preco_latao_override`
   vence tudo, inclusive para entregar o pacote de graça.

   O conteúdo NÃO entra na carga solta do comprador: ele viaja dentro do
   recipiente, e é o recipiente que responde pelo peso (mesma conta de
   capacidadeContainer). */
function conteudoDaEntrada(entry) {
  const lista = Array.isArray(entry && entry.conteudo) ? entry.conteudo : [];
  return lista
    .filter((c) => c && c.slug)
    .map((c) => ({ slug: c.slug, quantidade: Math.max(1, Math.floor(Number(c.quantidade) || 1)) }));
}
function valorDoConteudo(entry, catalogoBySlug) {
  return conteudoDaEntrada(entry).reduce((soma, c) => {
    const cat = catalogoBySlug && catalogoBySlug[c.slug];
    return soma + Number((cat && cat.valor_latao) || 0) * c.quantidade;
  }, 0);
}
function ocupaDoConteudo(entry, catalogoBySlug) {
  return conteudoDaEntrada(entry).reduce((soma, c) => {
    const cat = catalogoBySlug && catalogoBySlug[c.slug];
    return soma + Number((cat && cat.ocupa) || 0) * c.quantidade;
  }, 0);
}
function precoDaEntrada(entry, cat, catalogoBySlug) {
  const over = entry && entry.preco_latao_override;
  if (over != null && over !== '') return Number(over);
  return Number((cat && cat.valor_latao) || 0) + valorDoConteudo(entry, catalogoBySlug);
}
Object.assign(window, { conteudoDaEntrada, valorDoConteudo, ocupaDoConteudo, precoDaEntrada });
/* ── O PORTE DO RECIPIENTE (29/10/2026) ──────────────────────────────────
   "Vamos definir 4 tipos de quantidades de slots para os itens: itens
   pequenos 3 slots, itens médios 6 slots, itens grandes 9 slots, itens muito
   grandes 15 slots." (usuário)

   Até aqui o recipiente só tinha PESO (`armazena`), e a grade do conteúdo
   inventava um número de casas — primeiro pela largura da janela, depois (meu
   erro) pelo próprio peso. Agora a casa é uma propriedade declarada: o
   recipiente tem um PORTE, e o porte diz quantas casas ele mostra.

   Os DOIS limites valem (decisão do usuário): as casas dizem QUANTOS itens
   cabem, o peso diz QUANTO o recipiente aguenta, e o que estourar primeiro
   trava. Sobrar casa com o peso no teto é normal — uma algibeira com uma casa
   livre e meio quilo de folga recebe uma tocha, não uma corda. */
const PORTE_RECIPIENTE = {
  /* UMA CASA (31/12/2026, usuário: "O cinto deve abrir 1 casa", sobre o Cinto
     de Acessórios). Só declarado, como o das algibeiras. O banco conta igual
     (_menestrel_casas_do_porte). */
  unico:        { casas: 1,  pt: 'Único',        en: 'Single' },
  pequeno:      { casas: 3,  pt: 'Pequeno',      en: 'Small' },
  /* O PORTE DAS ALGIBEIRAS (27/12/2026, usuário: "Aumente a capacidade de casas
     da algibeira e a algibeira grande para 5"; e, em seguida, "Na verdade, use o
     padrão 4 para as algibeiras"). Só declarado: a escada de peso
     não chega nele. O banco conta igual (_menestrel_casas_do_porte). */
  bolsa:        { casas: 4,  pt: 'Bolsa',        en: 'Pouch' },
  medio:        { casas: 6,  pt: 'Médio',        en: 'Medium' },
  // 8 desde 27/12/2026 (usuário: "Os itens que possuem 9 slots, terão 8"); eram 9.
  grande:       { casas: 8,  pt: 'Grande',       en: 'Large' },
  muito_grande: { casas: 15, pt: 'Muito grande', en: 'Very large' },
  /* O QUINTO PORTE (29/10/2026, usuário: "crie um quinto com 16/30 casas").
     Ele nasceu de uma consequência dos quatro primeiros: com o limite de
     casas valendo para todo mundo, um Castelo que aguenta 5000 de peso
     guardava 15 itens. Este porte é o das construções e das embarcações — o
     que não se carrega nas costas. */
  colossal:     { casas: 30, pt: 'Colossal',     en: 'Colossal' },
  /* O PORTE DOS IMÓVEIS (27/12/2026, usuário: "Os itens tipo imóveis terão 14
     casas para armazenamento"). Só declarado, como o das algibeiras: todo o
     grupo Propriedades o traz no catálogo. O banco conta igual. */
  imovel:       { casas: 14, pt: 'Imóvel',       en: 'Property' },
};
const PORTES_RECIPIENTE = ['unico', 'pequeno', 'bolsa', 'medio', 'grande', 'muito_grande', 'colossal', 'imovel'];

/* A escada de PESO que dá o porte a quem ainda não tem um declarado. Ela é
   rede, não regra: o campo `porte` do catálogo manda, e o Mestre pode fazer
   uma bolsa leve de muitas casas. Os cortes saem da distribuição real dos 76
   recipientes do catálogo (medida em 29/10/2026): até 2 são os cintos, as
   algibeiras e os frascos; até 10, os sacos e as bolsas; até 30, mochilas,
   alforjes e baús; acima disso, arcas, carroças, barcos e propriedades. */
function porteDoRecipiente(cat) {
  const declarado = String(cat?.porte || '').trim();
  if (PORTE_RECIPIENTE[declarado]) return declarado;
  const peso = Number(cat?.armazena || 0);
  if (peso <= 2) return 'pequeno';
  if (peso <= 10) return 'medio';
  if (peso <= 30) return 'grande';
  /* O corte dos 75 é SEMÂNTICO, não redondo: até ali vão os móveis e as
     carroças (arca, baú grande, tonel, carroça, carruagem, barco a remo);
     de 100 para cima começam as construções e as embarcações, que é o que o
     porte colossal existe para guardar. */
  if (peso <= 75) return 'muito_grande';
  return 'colossal';
}
// Quantas casas o recipiente mostra — 1, 3, 4, 6, 8, 14, 15 ou 30.
/* RECIPIENTE DE LÍQUIDO TEM UMA CASA SÓ (04/12/2026, usuário: "O frasco, e
   outros itens recipientes de água, só precisam de um campo para 'volume',
   pois não é possível ter mais de um líquido misturado."). Um líquido por
   recipiente (recipienteAceitaSlug) quer dizer uma pilha só: a casa é o
   volume, e o peso (armazena) diz quanto cabe nela. O banco conta igual
   (_menestrel_guardar_soltos). */
function casasDoRecipiente(cat) {
  if (cat && cat.tipo === 'L') return 1;
  return PORTE_RECIPIENTE[porteDoRecipiente(cat)].casas;
}

/* `casas`/`usadas`/`casasLivres` entram aqui junto de `armazena`/`usado`/
   `livre` (29/10/2026): quem decide se algo cabe precisa dos dois limites de
   uma vez. Uma CASA é uma pilha — dez flechas numa pilha ocupam uma casa, que
   é como a grade já as desenha. */
/* QUANTAS UNIDADES (14/11/2026, auditoria item 17). Item sem `quantidade`
   (ou com lixo: texto, NaN) vale UMA — é o que a carga (calcCarga) e o "guardar"
   já assumiam com `|| 1`. A capacidade do recipiente multiplicava cru: o
   `livre` virava NaN, o "quanto cabe" também, e a pilha guardada saía com
   quantidade NaN e sumia. Zero e negativo voltam como estão: quem decide
   tirar a pilha vazia é quem gastou. */
function quantidadeDe(it) {
  const q = it ? it.quantidade : null;
  if (q == null || q === '') return 1;
  const n = Number(q);
  return Number.isFinite(n) ? n : 1;
}

function capacidadeContainer(containerInst, todosItens, catalogoBySlug) {
  const cat = catalogoBySlug[containerInst?.slug];
  const armazena = Number(cat?.armazena || 0);
  const tipoAceito = cat?.tipo || 'S';
  const filhos = (todosItens || []).filter((it) => it.containerId === containerInst?.instanceId);
  let usado = 0;
  for (const f of filhos) {
    const fc = catalogoBySlug[f.slug];
    if (fc?.ocupa != null) usado += Number(fc.ocupa) * quantidadeDe(f);
  }
  const casas = casasDoRecipiente(cat);
  const usadas = filhos.length;
  return {
    armazena, usado, livre: Math.max(0, armazena - usado), tipoAceito, filhos,
    porte: porteDoRecipiente(cat),
    casas, usadas, casasLivres: Math.max(0, casas - usadas),
  };
}
/* ── A PROPRIEDADE TEM ENDEREÇO (05/10/2026) ───────────────────────────────
   Pedido do usuário: "Os itens do tipo propriedade precisam ter Cidade
   definida, e o acesso aos itens armazenados nessa propriedade só ficam
   visíveis para o personagem quando ele está na mesma localização dessa
   propriedade."

   A CIDADE MORA NA INSTÂNCIA (`it.cidade`), não no catálogo: `public.itens` é
   global e guarda TIPOS de propriedade ("Casa", "Taverna", "Fazenda") — dois
   jogadores de cidades diferentes compram a MESMA linha "Casa". Quem tem
   endereço é a casa comprada. A localização do personagem é
   `personagens.localizacao`, o mesmo texto que a ficha já mostra no trilho.

   Mochila e bolsa seguem indiferentes a isto: elas viajam com o dono. */
const GRUPO_PROPRIEDADE = 'Propriedades';
const ehPropriedade = (cat) =>
  !!cat && semAcento(cat.grupo) === semAcento(GRUPO_PROPRIEDADE);
// O endereço da casa comprada, limpo. Espaço em branco não vale endereço.
const cidadeDaPropriedade = (instancia) =>
  String((instancia && instancia.cidade) || '').trim();
/* Duas cidades são a mesma? Acento, caixa e espaço a mais não separam ninguém
   da própria casa — "Torres Guardiãs" e "torres  guardias" são o mesmo lugar,
   porque o Mestre digita a localização à mão em `personagens.localizacao`.
   Vazio não casa com vazio: "não sei onde estou" não é "estou em casa". */
function mesmaCidade(a, b) {
  const x = semAcento(a).replace(/\s+/g, ' ');
  const y = semAcento(b).replace(/\s+/g, ' ');
  return !!x && !!y && x === y;
}
/* O depósito abre? Devolve { ok, cidade } ou { ok:false, motivo, cidade } —
   motivo: sem_cidade | sem_local | outra_cidade. A `cidade` volta nos dois
   casos porque é o que a tela precisa DIZER: "sua Casa está em Tronum".

   `sem_cidade` é a trava do "precisam ter Cidade definida": a casa entra no
   inventário de quem pagou, mas não guarda nada até ter endereço. */
function acessoAPropriedade(instancia, cat, localizacaoDoPj) {
  if (!ehPropriedade(cat)) return { ok: true };
  const cidade = cidadeDaPropriedade(instancia);
  if (!cidade) return { ok: false, motivo: 'sem_cidade', cidade: '' };
  const onde = String(localizacaoDoPj || '').trim();
  if (!onde) return { ok: false, motivo: 'sem_local', cidade };
  if (!mesmaCidade(cidade, onde)) return { ok: false, motivo: 'outra_cidade', cidade };
  return { ok: true, cidade };
}

/* `localizacaoDoPj` é OPCIONAL de propósito: quem chama sem ela — código que
   não tem o personagem em mão — continua valendo e só perde a checagem de
   endereço. Passar a localização é o que liga a regra. */
/* RECIPIENTE DENTRO DE RECIPIENTE (31/12/2026, usuário: "Recipientes pequenos
   podem ficar dentro de recipientes grandes."). Até aqui nenhum recipiente
   entrava em outro (02/10/2026). Agora entra o que tem MENOS casas que o
   destino: o cantil (1) na algibeira (4), a algibeira na mochila (8) — e a
   mochila não entra no alforge, que tem as mesmas 8. O destino não pode estar
   dentro do próprio recipiente que se quer guardar. Item comum passa direto. */
function recipienteCabeEm(itemInst, itemCat, contInst, contCat, todosItens) {
  if (!ehContainer(itemCat)) return true;
  if (!ehContainer(contCat)) return false;
  if (casasDoRecipiente(itemCat) >= casasDoRecipiente(contCat)) return false;
  let p = contInst;
  for (let i = 0; p && p.containerId && i < 20; i++) {
    if (itemInst && p.containerId === itemInst.instanceId) return false;
    p = (todosItens || []).find((x) => x && x.instanceId === p.containerId);
  }
  return true;
}

function podeMoverParaContainer(itemCat, containerCat, containerInst, todosItens, catalogoBySlug, localizacaoDoPj) {
  if (!ehContainer(containerCat)) return { ok: false, motivo: 'não é container' };
  if (localizacaoDoPj !== undefined && ehPropriedade(containerCat)) {
    const acesso = acessoAPropriedade(containerInst, containerCat, localizacaoDoPj);
    if (!acesso.ok) {
      return { ok: false, motivo: 'propriedade_longe', cidade: acesso.cidade, porque: acesso.motivo };
    }
  }
  // O recipiente é um objeto sólido, mesmo o que guarda líquido (31/12/2026).
  const tipoItem = ehContainer(itemCat) ? 'S' : (itemCat?.tipo || 'S');
  const tipoContainer = containerCat?.tipo || 'S';
  if (tipoItem !== tipoContainer) {
    return { ok: false, motivo: tipoContainer === 'L' ? 'só aceita líquidos' : 'só aceita sólidos' };
  }
  // tipo_item: recipiente pode restringir por GRUPO do item (além do tipo S/L
  // acima). Ex.: container com tipo_item='Consumíveis' só aceita itens cujo
  // catálogo tenha grupo='Consumíveis'. NULL/vazio = sem restrição extra.
  const aceitos = tiposAceitos(containerCat);
  if (aceitos.length && !aceitos.includes(itemCat?.grupo)) {
    return { ok: false, motivo: `só aceita ${aceitos.join(', ')}` };
  }
  const { livre, casasLivres, casas, filhos } = capacidadeContainer(containerInst, todosItens, catalogoBySlug);
  /* A CASA trava antes do peso (29/10/2026): item que já está dentro só muda
     de pilha e não gasta casa nova — por isso a checagem olha se a peça já é
     filha deste recipiente. */
  const jaDentro = (filhos || []).some((f) => f.slug === itemCat?.slug);
  if (casasLivres <= 0 && !jaDentro) {
    return { ok: false, motivo: `sem casa livre (${casas} de ${casas})` };
  }
  const ocupa = Number(itemCat?.ocupa || 0);
  /* A FOLGA (29/12/2026, usuário: "O cinto [...] tem 0,9/1 de espaço, e eu não
     consigo inserir mais um topázio que pesa 0,1"): em ponto flutuante,
     1 − 0,9 dá 0,09999999999999998, menor que 0,1, e a última peça que cabia
     exata era recusada. A mesma folga de 0,0001 que o arrastar já usava. */
  if (ocupa > livre + 0.0001) return { ok: false, motivo: `sem espaço (precisa ${ocupa}, livre ${livre.toFixed(1)})` };
  return { ok: true };
}

/* ── QUANTAS UNIDADES CABEM NOS RECIPIENTES (04/12/2026) ─────────────────────
   Usuário: "Se eu tenho 3 frascos, e a soma de espaço vazio deles dá 0,9 peso.
   E eu adicionar 10 águas, as 9 águas vão ser adicionadas e 1 não será."
   A soma, recipiente a recipiente, do que cabe de `slug` — a conta do banco,
   que divide a pilha entre eles (_menestrel_guardar_soltos, scripts/sql/
   pilha-dividida-entre-recipientes-2026-12-04.sql). Líquido não entra em
   recipiente que já guarda outro líquido. Item que não ocupa espaço cabe sem
   limite (Infinity). */
function quantosCabemNosRecipientes(itens, slug, catalogoBySlug) {
  const cat = catalogoBySlug?.[slug];
  if (!cat) return 0;
  const lista = Array.isArray(itens) ? itens : [];
  const ocupa = Number(cat.ocupa || 0);
  let total = 0;
  for (const c of itensLivres(lista)) {
    const cc = catalogoBySlug[c.slug];
    if (!ehContainer(cc)) continue;
    if (!podeMoverParaContainer(cat, cc, c, lista, catalogoBySlug).ok) continue;
    if ((cc.tipo || 'S') === 'L' && lista.some((x) => x && x.containerId === c.instanceId && x.slug !== slug)) continue;
    if (ocupa <= 0) return Infinity;
    total += Math.floor((capacidadeContainer(c, lista, catalogoBySlug).livre + 0.0001) / ocupa);
  }
  return total;
}

// ── Ficha do Personagem (Fase 11) ───────────────────────────────────────────
// Soma da absorção de todos os itens equipados (campo `absorcao` do catálogo).
// Retorna 0 quando: sem catálogo, sem inventário, ou nenhum equipado tem absorção.
// pecaNoCorpo — a peça está VESTIDA no personagem?
//
// Critério ÚNICO de quem contribui com absorção/defesa. Existem dois sistemas
// paralelos de "usar" um item: equipamento (armadura/arma → `equipado` +
// `slot`) e vestimenta (`vestido` + `vesteSlot`). Estar dentro de container,
// solto na mochila ou empilhado não conta.
//
// Nasceu porque a soma de absorção usava TRÊS critérios diferentes em três
// arquivos: calcArmadura olhava `it.equipado`, calcularFicha olhava `it.slot`
// e a ficha olhava `it.slot || it.vestido`. Hoje os três dão o mesmo número
// (nenhuma das 92 Vestimentas do catálogo tem absorcao ou defesa), mas no dia
// em que uma tiver, a ficha mostraria três valores diferentes pro mesmo PJ.
function pecaNoCorpo(it) {
  return !!(it && (it.equipado || it.vestido));
}

/* ── Bônus de SAGRAÇÃO, por item (15/09/2026) ──────────────────────
   "A magia Sagração concede bônus a equipamentos de defesa e equipamentos de
   ataque, esse bônus é permanente. [...] preciso de uma forma do mestre
   alterar o bônus manualmente." Decisões do usuário:
     • arma                → soma no DANO;
     • armadura e escudo   → soma na ABSORÇÃO;
     • valores             → 0, 1, 3, 5, 7 e 9 (o 1 entrou na correção do
                             mesmo dia — são os níveis da Sagração).

   Mora na INSTÂNCIA (`it.bonus`), não no slug: duas adagas iguais têm cada
   uma o seu, e a adaga comprada amanhã nasce comum. Substitui
   estado_atual.bonusArmas[slug], que era por slug e só de arma
   (scripts/sql/bonus-item-sagracao-2026-09-15.sql migra os valores). */
const BONUS_ITEM_VALORES = [0, 1, 3, 5, 7, 9];

function bonusDoItem(it) {
  const v = Number(it && it.bonus);
  return BONUS_ITEM_VALORES.includes(v) ? v : 0;
}

/* Onde o bônus do item entra: 'dano', 'resistencia' ou null (item sem bônus).
   A ARMADURA SÓ NA RESISTÊNCIA (03/12/2026, usuário: "O efeito do bônus em
   uma armadura, deve afetar apenas a resistência da armadura. Não vai
   aumentar sua defesa ou absorção"). Era a absorção desde 15/09/2026. */
function destinoBonusItem(cat) {
  if (!cat) return null;
  if (cat.grupo === 'Armas' && cat.dano != null) return 'dano';
  if (cat.grupo === 'Armaduras') return 'resistencia';
  return null;
}

// Próximo valor da escada 0 → 1 → 3 → 5 → 7 → 9, para cima (+1) ou para baixo (−1).
function passoBonusItem(atual, direcao) {
  const i = BONUS_ITEM_VALORES.indexOf(bonusDoItem({ bonus: atual }));
  const j = Math.max(0, Math.min(BONUS_ITEM_VALORES.length - 1, i + (direcao < 0 ? -1 : 1)));
  return BONUS_ITEM_VALORES[j];
}

/* A PEÇA É MÁGICA? (30/10/2026, usuário: "Itens alvos da magia sagração ou
   que tenham bônus +1, +3, etc também são mágicos automaticamente, remover o
   campo mágico remove o bônus.") Duas fontes: o catálogo (itens.magico,
   escolha de quem criou o item) ou a Sagração da peça (bonus > 0). A segunda
   não tem campo próprio — é o bônus: o mágico da Sagração some quando o
   bônus volta a 0, e só assim. Pura. */
/* MÁGICO PELA ORIGEM OU PELA MAGIA (01/01/2027, usuário: 'O campo "mágico" não
   precisa existir, uma vez que temos o campo "origem" e se mágico, já cumprir
   o propósito'; e, mostrados os 279 itens mágicos de outra origem — todos
   carregam uma magia —, "Seguimos sua recomendação"). O item do catálogo é
   mágico se a origem é Mágico OU se carrega uma magia; Comum, Raro e Alquímico
   seguem valendo como origem. Desfaz o Sim/Não de 30/10/2026 ("a escolha do
   item ser mágico deve ser de quem o criou"). A coluna itens.magico continua,
   gravada com esta regra pelo editor; ler por aqui cobre a linha antiga. Pura. */
function catalogoEhMagico(cat) {
  if (!cat) return false;
  return cat.magico === true || cat.origem === 'Mágico' || !!String(cat.magia || '').trim();
}
function itemEhMagico(cat, it) {
  return catalogoEhMagico(cat) || bonusDoItem(it) > 0;
}

/* A FORÇA DO BRILHO (02/12/2026, usuário: "um efeito sob uma imagem quando um
   item é mágico, a intensidade do efeito para itens +1, +3, +5, +7, +9. Um
   brilho parecido com diamante."). O degrau é o bônus da peça; a peça mágica
   pelo catálogo, sem bônus, brilha no primeiro degrau. 0 = não brilha. Pura. */
function nivelDoBrilhoMagico(cat, it) {
  const b = bonusDoItem(it);
  if (b > 0) return b;
  return itemEhMagico(cat, it) ? 1 : 0;
}

/* ── O GRAU DA PEÇA FABRICADA (31/10/2026) ────────────────────────────────
   Usuário: "Espetacular e Absurdo +2 Defesa, Resistência, Absorção e +6 Dano.
   Muito Difícil +1 [...] e +3 Dano. Difícil o padrão. Médio −1 [...] e −3
   Dano. Fácil −2 [...] e −6 Dano. Rotineiro −3 [...] e −9 Dano."

   Mora na INSTÂNCIA (`it.fabricado.grau`, carimbado pela bancada —
   01-core/fabricacao.jsx), como o bônus de Sagração: duas cotas iguais, uma
   Absurda e outra Rotineira, valem coisas diferentes. Defesa e Absorção são
   de armadura, Dano é de arma, Resistência é das duas. Nenhum dos três
   atributos desce de zero; o dano pode (a Soqueira já nasce negativa). */
const AJUSTE_POR_GRAU = {
  A:  { atributo: 2,  dano: 6 },
  E:  { atributo: 2,  dano: 6 },
  MD: { atributo: 1,  dano: 3 },
  D:  { atributo: 0,  dano: 0 },
  M:  { atributo: -1, dano: -3 },
  F:  { atributo: -2, dano: -6 },
  R:  { atributo: -3, dano: -9 },
};
// { defesa, absorcao, resistencia, dano } que o grau da peça soma.
function ajusteDeFabrica(it, cat) {
  const aj = AJUSTE_POR_GRAU[it && it.fabricado && it.fabricado.grau];
  if (!aj || !cat) return { defesa: 0, absorcao: 0, resistencia: 0, dano: 0 };
  const armadura = cat.grupo === 'Armaduras';
  const arma = cat.grupo === 'Armas';
  return {
    defesa: armadura ? aj.atributo : 0,
    absorcao: armadura ? aj.atributo : 0,
    resistencia: armadura || arma ? aj.atributo : 0,
    dano: arma ? aj.dano : 0,
  };
}

// Absorção de UMA peça: a do catálogo + o grau da fabricação. Sem o bônus
// desde 03/12/2026 — o bônus da armadura vai só para a resistência.
function absorcaoDaPeca(it, cat) {
  return Math.max(0, Number(cat?.absorcao || 0) + ajusteDeFabrica(it, cat).absorcao);
}
/* "Avambraço de Aldren" (31/10/2026, usuário: "Se o item for criado pelo
   personagem Aldren, o item criado será chamado de 'Avambraço de Aldren'.
   [...] Apenas o nome irá mudar, a descrição carregará as informações do
   item criado"). O nome mora na instância (`fabricado.por`); o catálogo
   continua sendo a peça. */
function nomeDaPecaFabricada(it, cat) {
  const base = (cat && cat.nome) || (it && it.slug) || '';
  const por = it && it.fabricado && it.fabricado.por;
  return por ? base + ' de ' + por : base;
}
// Defesa de UMA peça: a do catálogo + o grau da fabricação (31/10/2026).
function defesaDaPeca(it, cat) {
  return Math.max(0, Number(cat?.defesa || 0) + ajusteDeFabrica(it, cat).defesa);
}

/* A Sagração também dá RESISTÊNCIA (30/10/2026, usuário: "Sagração passa a
   dar resistência para as armaduras também" — "o mesmo valor da sagração").
   Nunca defesa. Arma não tem destino 'absorcao', então a durabilidade da arma
   não muda. */
/* A RESISTÊNCIA É SEMPRE METADE DA ABSORÇÃO (30/11/2026, usuário: "A
   resistência será sempre metade da absorção"). A absorção da peça já traz a
   fabricação e a Sagração (absorcaoDaPeca); a metade arredonda para cima, para
   a peça de absorção 1 aguentar ao menos um golpe. A coluna `resistencia` do
   catálogo acompanha (scripts/sql/resistencia-metade-da-absorcao-2026-11-30.sql). */
/* O bônus (+1, +3…) soma inteiro aqui, e só aqui (03/12/2026, usuário: "deve
   afetar apenas a resistência da armadura") — "o mesmo valor da sagração". */
/* A ARMA TEM A RESISTÊNCIA DO CATÁLOGO (04/12/2026, usuário: "Na página
   'Ficha' está faltando mostrar a barra de resistência das armas."). A metade
   da absorção é regra da ARMADURA; a arma não absorve, e a conta dava 0 — a
   barra sumia da ficha e do inventário. Para quem não absorve, vale a coluna
   `resistencia` do catálogo, mais o grau da fabricação. Os somatórios da
   armadura (calcResistenciaArmadura, pecasDeArmadura) seguem filtrando por
   pecaQueAbsorve: a arma não entra na reserva de resistência. */
function resistenciaDaPeca(it, cat) {
  const bonus = destinoBonusItem(cat) === 'resistencia' ? bonusDoItem(it) : 0;
  const abs = absorcaoDaPeca(it, cat);
  if (abs <= 0 && cat && cat.grupo === 'Armas') {
    return Math.max(0, Number(cat.resistencia || 0) + ajusteDeFabrica(it, cat).resistencia) + bonus;
  }
  return Math.ceil(abs / 2) + bonus;
}

/* PEÇA QUEBRADA (30/10/2026, usuário: "Cada peça quebra sozinha, a defesa
   também para de funcionar"). Mora na instância e atravessa a batalha até o
   Mestre consertar. Quebrada, a peça continua no corpo — pesa, atrasa e abafa
   o karma como antes —, mas não absorve, não defende e tira o bônus do
   conjunto. `res` em 0 NÃO é quebrada: "a peça só quebra depois do primeiro
   golpe com 0". */
function pecaQuebrada(it) {
  return !!(it && it.quebrada);
}

/* ── CONJUNTO DE ARMADURA (30/10/2026) ──────────────────────────────────────
   "Quando um personagem equipar todo o conjunto, sem faltar nenhuma peça, ele
   terá um bônus" — e "todas as peças precisam ser idênticas, de Crizagom por
   exemplo". As peças de um conjunto dividem `itens.conjunto`; o KIT (o item
   que se compra e se desmonta nas peças) tem o mesmo `conjunto` e nenhuma
   região. Peça quebrada conta como peça faltando (decisão do mesmo dia). */
/* Defesa do bônus reduzida em 07/11/2026 (usuário: "25 pontos de defesa leve
   são muito"), junto com a defesa de cada peça: a Leve defende, a Média dura,
   a Pesada absorve. A absorção do bônus não mudou. */
const BONUS_CONJUNTO = {
  L: { abs: 2, def: 2 },
  M: { abs: 3, def: 1 },
  P: { abs: 4, def: 0 },
};

/* CONJUNTOS MÁGICOS (30/12/2026, usuário): além do bônus da classe, quatro
   armaduras mágicas dão um bônus de POÇO "se todas as peças forem equipadas":
   Elemental +50 de karma, Filanti +50 de energia heroica, Infernal +20 de
   energia física, Celestial +30 de velocidade. A chave é `itens.conjunto`.
   As outras cinco mágicas levam o encanto em cada peça, no catálogo (peso,
   força, karma, defesa, resistência ou absorção), e não passam por aqui. */
const BONUS_CONJUNTO_MAGICO = {
  'leve-elemental': { ka: 50 },
  'media-filanti': { eh: 50 },
  'media-infernal': { ef: 20 },
  'pesada-celestial': { vb: 30 },
};

/* TODA ARMADURA COMPLETA DÁ O SEU BÔNUS (31/12/2026, usuário: "Todas as
   armaduras completas vão conceder um tipo de bônus, dos mais simples aos
   melhores. Para incentivar o jogador a usar todas as peças."). Além do bônus
   da classe, cada conjunto soma num poço — a escada e a escolha de qual poço
   são do Claude: feitio (o mais simples), reino, especialização, deus e, no
   topo, as mágicas. A chave é o nome do conjunto sem a classe ('leve-calco' →
   'calco'), ou o conjunto inteiro nas mágicas. Os naturais não entram. */
const BONUS_CONJUNTO_DO_NOME = {
  // feitio
  livre: { vb: 3 }, selvagem: { ef: 2 }, mercenario: { eh: 5 }, nobre: { ka: 5 },
  // reino
  calco: { eh: 10 }, dantsem: { ka: 10 }, verrogar: { ef: 4 }, eredra: { vb: 6 },
  // especialização
  gladiador: { ef: 6 }, cavaleiro: { eh: 15 }, arqueiro: { vb: 9 },
  // deus
  blator: { eh: 20 }, crizagom: { ka: 20 }, crezir: { vb: 12 }, parom: { ef: 8 },
  // mágicas que só tinham o encanto de cada peça
  'leve-pequeninos': { vb: 20 }, 'leve-portis': { ka: 30 }, 'media-amien': { eh: 30 },
  'media-dragao': { ef: 15 }, 'pesada-blur': { ef: 15 }, 'pesada-muralha-verrogar': { eh: 40 },
};
function pocosDoConjunto(conjunto) {
  const c = String(conjunto || '');
  return BONUS_CONJUNTO_MAGICO[c] || BONUS_CONJUNTO_DO_NOME[c]
    || BONUS_CONJUNTO_DO_NOME[c.replace(/^(leve|media|pesada)-/, '')] || null;
}

function ehKitDeArmadura(cat) {
  return !!(cat && cat.conjunto && cat.grupo === 'Armaduras' && !cat.slot_equip);
}

/* As peças de cada conjunto no catálogo: { conjunto: [slug, …] }. O catálogo
   inteiro passa por aqui a cada ficha; o WeakMap guarda a resposta enquanto o
   objeto do catálogo for o mesmo. */
const _pecasDosConjuntos = new WeakMap();
function pecasDosConjuntos(catalogoBySlug) {
  if (!catalogoBySlug || typeof catalogoBySlug !== 'object') return {};
  const pronto = _pecasDosConjuntos.get(catalogoBySlug);
  if (pronto) return pronto;
  const out = {};
  Object.values(catalogoBySlug).forEach((c) => {
    if (!c || !c.conjunto || ehKitDeArmadura(c)) return;
    (out[c.conjunto] = out[c.conjunto] || []).push(c.slug);
  });
  _pecasDosConjuntos.set(catalogoBySlug, out);
  return out;
}

/* O bônus do conjunto completo no corpo, ou null. Devolve o primeiro que
   fecha — duas armaduras completas ao mesmo tempo não cabem nas casas. */
function bonusDeConjunto(itens, catalogoBySlug) {
  if (!catalogoBySlug || !Array.isArray(itens)) return null;
  const noCorpo = {};
  itens.forEach((it) => {
    if (!pecaNoCorpo(it) || pecaQuebrada(it)) return;
    const c = catalogoBySlug[it.slug];
    if (!c || !c.conjunto) return;
    (noCorpo[c.conjunto] = noCorpo[c.conjunto] || new Set()).add(it.slug);
  });
  const todas = pecasDosConjuntos(catalogoBySlug);
  for (const conjunto of Object.keys(noCorpo)) {
    const precisa = todas[conjunto] || [];
    if (precisa.length === 0 || !precisa.every((s) => noCorpo[conjunto].has(s))) continue;
    const tipo = catalogoBySlug[precisa[0]]?.tipo_armadura;
    const b = BONUS_CONJUNTO[tipo];
    const pocos = pocosDoConjunto(conjunto);
    if (b) return { conjunto, tipo, abs: b.abs, def: b.def, ...(pocos ? { pocos } : {}) };
  }
  return null;
}

/* As peças que o kit vira, na ordem do catálogo. */
function pecasDoKit(kit, catalogoBySlug) {
  if (!ehKitDeArmadura(kit)) return [];
  return (pecasDosConjuntos(catalogoBySlug)[kit.conjunto] || [])
    .map((s) => catalogoBySlug[s]).filter(Boolean);
}

/* DESMONTAR o kit ("É um kit que se desmonta nas peças", 30/10/2026). Tira
   UMA unidade do kit e põe as peças soltas no mesmo lugar dele. Puro: devolve
   a nova lista, ou a mesma se o item não for kit. */
function desmontarKit(itens, instanceId, catalogoBySlug) {
  const lista = Array.isArray(itens) ? itens : [];
  const kitIt = lista.find((it) => it.instanceId === instanceId);
  const kit = kitIt && catalogoBySlug ? catalogoBySlug[kitIt.slug] : null;
  const pecas = pecasDoKit(kit, catalogoBySlug);
  if (!kitIt || pecas.length === 0) return lista;
  const qtd = Math.max(1, Number(kitIt.quantidade) || 1);
  const resto = qtd > 1
    ? lista.map((it) => (it.instanceId === instanceId ? { ...it, quantidade: qtd - 1 } : it))
    : lista.filter((it) => it.instanceId !== instanceId);
  const novas = pecas.map((c) => ({
    instanceId: novoInstanceId(), slug: c.slug, quantidade: 1,
    ...(kitIt.containerId ? { containerId: kitIt.containerId } : {}),
  }));
  return [...resto, ...novas];
}

function calcArmadura(p, catalogoBySlug) {
  if (!catalogoBySlug || !p?.inventario?.itens) return 0;
  const pecas = p.inventario.itens.reduce((sum, it) => {
    if (!pecaNoCorpo(it) || pecaQuebrada(it)) return sum;
    const cat = catalogoBySlug[it.slug];
    return sum + absorcaoDaPeca(it, cat);
  }, 0);
  const conj = bonusDeConjunto(p.inventario.itens, catalogoBySlug);
  return pecas + (conj ? conj.abs : 0);
}

/* Resistência total da armadura = durabilidade.

   Regra do usuário (11/09/2026): `absorcao` deixa de ser uma poça que
   esvazia e passa a ser um LIMIAR — golpe até o limiar não faz nada. Golpe
   acima dele gasta 1 ponto de RESISTÊNCIA. Quando a resistência zera, a
   armadura está arrebentada e o dano passa a ir direto na Energia Física.

   Soma as mesmas peças que calcArmadura soma (pecaNoCorpo), pelo mesmo
   motivo: limiar e durabilidade têm que falar do mesmo conjunto de peças,
   senão dá pra ter limiar sem durabilidade.

   E só peça que ABSORVE (14/09/2026): arma também tem `resistencia` no
   catálogo (84 das 93), mas é a durabilidade da ARMA. O arco equipado da
   Lirael somava 11 à armadura dela (31 em vez de 20) e passava a gastar os
   pontos dos golpes que furavam o limiar. Escudo absorve, então conta.

   E a peça de armadura que SÓ DEFENDE (30/10/2026): a Ombreira leve tem
   absorção 0 e defesa 2. Ela quebra como as outras — "a defesa também para
   de funcionar" —, então é armadura pela categoria, não pela absorção. */
function pecaQueAbsorve(cat) {
  return Number(cat?.absorcao || 0) > 0
    || String(cat?.categoria_equip || '').toLowerCase() === 'armadura';
}

/* A durabilidade de UMA peça como as telas a mostram: { max, atual, quebrada }.
   Um lugar só para o máximo (catálogo + Sagração) e para o atual (o `res` da
   instância, cheio quando nunca apanhou). Peça quebrada lê 0. */
function durabilidadeDaPeca(it, cat) {
  const max = resistenciaDaPeca(it, cat);
  const quebrada = pecaQuebrada(it);
  const atual = quebrada ? 0
    : (Number.isFinite(Number(it && it.res)) ? Math.max(0, Math.min(max, Number(it.res))) : max);
  return { max, atual, quebrada };
}

/* O Mestre ajusta a durabilidade de uma peça (leque da Resistência, ficha):
   gravar um valor é também CONSERTAR — a peça quebrada volta a valer. */
function comResistencia(it, cat, valor) {
  const max = resistenciaDaPeca(it, cat);
  const novo = { ...it, res: Math.max(0, Math.min(max, Math.round(Number(valor) || 0))) };
  delete novo.quebrada;
  return novo;
}

function calcResistenciaArmadura(p, catalogoBySlug) {
  if (!catalogoBySlug || !p?.inventario?.itens) return 0;
  return p.inventario.itens.reduce((sum, it) => {
    if (!pecaNoCorpo(it) || pecaQuebrada(it)) return sum;
    const cat = catalogoBySlug[it.slug];
    if (!pecaQueAbsorve(cat)) return sum;
    return sum + resistenciaDaPeca(it, cat);
  }, 0);
}

/* As peças de armadura no corpo, cada uma com sua durabilidade.

   A durabilidade ATUAL mora na instância do item (`it.res`); o máximo vem
   do catálogo (`itens.resistencia`). Item que nunca apanhou não tem `res`
   gravado e entra cheio.

   Existe porque o desgaste é POR PEÇA: quando um golpe fura o limiar, quem
   perde o ponto é a peça com mais resistência restante (decisão do usuário,
   11/09/2026). Sem a lista, o motor só saberia o total e não teria em quem
   descontar.

   Desde 30/10/2026 a peça carrega o que ELA dá (`abs`, `def`) e o
   `conjunto`: quando quebra no meio da luta, o motor tira do limiar e da
   defesa exatamente a parte dela. Peça com resistência 0 entra (ela quebra no
   primeiro golpe que a alcança); peça já quebrada fica de fora. */
function pecasDeArmadura(p, catalogoBySlug) {
  if (!catalogoBySlug || !p?.inventario?.itens) return [];
  return p.inventario.itens.reduce((out, it) => {
    if (!pecaNoCorpo(it) || pecaQuebrada(it)) return out;
    const cat = catalogoBySlug[it.slug];
    if (!pecaQueAbsorve(cat)) return out;   // arma não é armadura
    const max = resistenciaDaPeca(it, cat);
    const atual = Number.isFinite(Number(it.res)) ? Math.max(0, Math.min(max, Number(it.res))) : max;
    out.push({
      instanceId: it.instanceId, slug: it.slug, res: atual, res_max: max,
      abs: absorcaoDaPeca(it, cat), def: defesaDaPeca(it, cat),
      ...(cat?.conjunto ? { conjunto: cat.conjunto } : {}),
    });
    return out;
  }, []);
}

/* ── A RESTRIÇÃO DA HABILIDADE (30/10/2026) ─────────────────────────────────
   A coluna `habilidades.restricao` traz letras ("N", "M, P", "M, P, N"), e a
   ficha as mostrava cruas. O usuário explicou: "N significa que para usar a
   habilidade, é necessário ter pelo menos comprado ela. As outras letras, M,
   P, etc, dizem que elas sofrem dificuldade extra se o personagem estiver
   usando esse tipo de armadura. [...] a penalidade é sempre 1 nível mais
   difícil que ele escolher." */
const CLASSE_ARMADURA_PESO = { L: 1, M: 2, P: 3 };
const CLASSE_ARMADURA_NOME = {
  L: ['leve', 'light'], M: ['média', 'medium'], P: ['pesada', 'heavy'],
};

function restricaoDaHabilidade(hab) {
  const letras = String((hab && hab.restricao) || '').toUpperCase().split(/[\s,;/]+/).filter(Boolean);
  return {
    exigeCompra: letras.includes('N'),
    armaduras: letras.filter((l) => CLASSE_ARMADURA_PESO[l]),
  };
}

/* A classe da armadura que o personagem USA: a da peça mais pesada no corpo
   (escudo incluído). Quebrada ainda está no corpo e ainda atrapalha. Sem
   armadura, null. */
function classeDaArmaduraVestida(itens, catalogoBySlug) {
  if (!Array.isArray(itens) || !catalogoBySlug) return null;
  let melhor = null;
  itens.forEach((it) => {
    if (!pecaNoCorpo(it)) return;
    const c = catalogoBySlug[it.slug];
    if (!c || c.grupo !== 'Armaduras') return;
    const t = String(c.tipo_armadura || '').toUpperCase();
    if (!CLASSE_ARMADURA_PESO[t]) return;
    if (!melhor || CLASSE_ARMADURA_PESO[t] > CLASSE_ARMADURA_PESO[melhor]) melhor = t;
  });
  return melhor;
}

/* A ARMADURA QUE NÃO PESA PARA A PROFISSÃO (04/12/2026, usuário: "As
   profissões Rastreador e Sacerdote não sofrem penalidade de armaduras leves
   e médias" e "As profissões Bardos e Guerreiro não sofrem penalidade de
   armaduras leves"). Vale para as três penalidades da peça: a dificuldade
   extra da habilidade (classeDaArmaduraQuePesa), a velocidade e o karma
   (calcularFicha, 01-core/game-data). Ladino e Mago sofrem todas. */
const ARMADURA_SEM_PENALIDADE = {
  Rastreador: ['L', 'M'],
  Sacerdote:  ['L', 'M'],
  Bardo:      ['L'],
  Guerreiro:  ['L'],
};
function profissaoIgnoraArmadura(profissao, classe) {
  const t = String(classe || '').toUpperCase();
  return !!t && (ARMADURA_SEM_PENALIDADE[profissao] || []).includes(t);
}
// A classe vestida que ainda pesa para esta profissão (null se nenhuma pesa).
function classeDaArmaduraQuePesa(itens, catalogoBySlug, profissao) {
  const classe = classeDaArmaduraVestida(itens, catalogoBySlug);
  return profissaoIgnoraArmadura(profissao, classe) ? null : classe;
}

/* Degraus a mais na dificuldade quando a armadura vestida é da restrição.
   PESADA SOBE DOIS (09/12/2026, usuário: "armadura pesada sobe dois graus e
   armadura média sobe um grau"); era um grau para qualquer classe. */
function passosDaArmaduraNaHabilidade(hab, classe) {
  if (!classe || !restricaoDaHabilidade(hab).armaduras.includes(classe)) return 0;
  return String(classe).toUpperCase() === 'P' ? 2 : 1;
}

// Por que a habilidade não pode ser usada, ou null. `nivel` = o comprado.
function bloqueioDaHabilidade(hab, nivel, en) {
  if (!restricaoDaHabilidade(hab).exigeCompra || Number(nivel) > 0) return null;
  return en ? 'You need to have bought this skill to use it.'
    : 'É preciso ter comprado esta habilidade para usá-la.';
}

/* A restrição em palavras, para a ficha e o atalho. Com `classe`, diz se a
   armadura de agora já pesa. */
function textoDaRestricao(hab, classe, en) {
  const r = restricaoDaHabilidade(hab);
  const partes = [];
  /* Sem "Só pode ser usada por quem a comprou." (03/12/2026, usuário: 'Remova
     o texto'): quem não comprou vê o porquê no balão do botão
     (bloqueioDaHabilidade); a regra (exigeCompra) segue valendo. */
  if (r.armaduras.length) {
    const passos = passosDaArmaduraNaHabilidade(hab, classe);
    partes.push(passos
      ? (en ? `You are wearing ${CLASSE_ARMADURA_NOME[classe][1]} armor: ${passos === 2 ? 'two steps' : 'one step'} harder.`
        : `Você está de armadura ${CLASSE_ARMADURA_NOME[classe][0]}: a dificuldade sobe ${passos === 2 ? 'dois graus' : 'um grau'}.`)
      /* Uma frase por classe: "Com armadura média, fica um grau mais difícil; com
         pesada, dois graus." */
      : r.armaduras.map((l, i) => {
        const g = l === 'P' ? (en ? 'two steps' : 'dois graus') : (en ? 'one step' : 'um grau');
        const nome = CLASSE_ARMADURA_NOME[l][en ? 1 : 0];
        return i === 0 ? (en ? `With ${nome} armor, ${g} harder` : `Com armadura ${nome}, fica ${g} mais difícil`)
          : (en ? `with ${nome}, ${g}` : `com ${nome}, ${g}`);
      }).join('; ') + '.');
  }
  return partes.join(' ') || null;
}

/* O desgaste da luta VOLTA PARA O ITEM (30/10/2026, usuário: o desgaste e a
   quebra continuam valendo "até consertar"). Antes a armadura entrava inteira
   em toda batalha. `pecas` é o `armadura_pecas` do snapshot no fim da luta.
   Puro: devolve o MESMO inventário quando nada muda. */
function inventarioComDesgaste(inv, pecas) {
  if (!inv || !Array.isArray(inv.itens) || !Array.isArray(pecas) || pecas.length === 0) return inv;
  const porId = new Map(pecas.map((pc) => [pc.instanceId, pc]));
  let mudou = false;
  const itens = inv.itens.map((it) => {
    const pc = porId.get(it.instanceId);
    if (!pc) return it;
    const res = Math.max(0, Number(pc.res) || 0);
    const quebrada = !!pc.quebrada;
    if (Number(it.res) === res && pecaQuebrada(it) === quebrada) return it;
    mudou = true;
    const novo = { ...it, res };
    if (quebrada) novo.quebrada = true; else delete novo.quebrada;
    return novo;
  });
  return mudou ? { ...inv, itens } : inv;
}

/* ── Editar a RESISTÊNCIA total da armadura (15/09/2026) ───────────
   "Na ficha do personagem, eu consigo editar a EF, KA, etc, mas não consigo
   editar a barra de resistência das armaduras." (usuário)

   A barra não é uma pool em estado_atual: ela é a soma do `res` das peças no
   corpo. Editar o TOTAL precisa dizer de qual peça sai (ou entra) cada ponto,
   e a ordem segue o que o combate já faz:

     gastar   tira da peça MAIS INTEIRA primeiro (mesma regra de
              desgastarArmadura, 12-batalha: assim nenhuma peça quebra
              enquanto outra está nova);
     consertar enche a peça MAIS DANIFICADA primeiro — o avesso.

   Puro: recebe as peças (pecasDeArmadura) e o total desejado, devolve a lista
   com o `res` de cada uma. Total fora da faixa é preso entre 0 e a soma dos
   máximos. */
function distribuirResistencia(pecas, novoTotal) {
  const lista = (Array.isArray(pecas) ? pecas : []).map((p) => ({
    ...p,
    res: Math.max(0, Math.min(Number(p.res_max) || 0, Number(p.res) || 0)),
    res_max: Math.max(0, Number(p.res_max) || 0),
  }));
  if (lista.length === 0) return lista;
  const teto = lista.reduce((s, p) => s + p.res_max, 0);
  const alvo = Math.max(0, Math.min(teto, Math.round(Number(novoTotal) || 0)));
  let atual = lista.reduce((s, p) => s + p.res, 0);

  // Laço de um ponto por vez: são no máximo algumas dezenas, e assim a regra
  // fica idêntica à do desgaste em combate, sem conta de proporção.
  while (atual > alvo) {
    let i = -1; let maior = 0;
    lista.forEach((p, k) => { if (p.res > maior) { maior = p.res; i = k; } });
    if (i < 0) break;
    lista[i].res -= 1;
    atual -= 1;
  }
  while (atual < alvo) {
    let i = -1; let menorFalta = Infinity;
    lista.forEach((p, k) => {
      const falta = p.res_max - p.res;
      if (falta > 0 && p.res < menorFalta) { menorFalta = p.res; i = k; }
    });
    if (i < 0) break;
    lista[i].res += 1;
    atual += 1;
  }
  return lista;
}

/* Resistência de CRIATURA — derivada, porque a tabela `criaturas` não tem
   a coluna (só `absorcao`).

   O fator não é chute: nas 63 armaduras do catálogo, `resistencia` era
   EXATAMENTE `absorcao * 2`, sem uma única exceção (conferido no banco em
   11/09/2026). Em 14/09/2026 a resistência de todos os equipamentos caiu pela
   metade (scripts/sql/itens-resistencia-metade-2026-09-14.sql) e as armaduras
   passaram a ter `resistencia = absorcao` — daí o fator 1. Derivar pela mesma
   razão mantém um modelo só no motor e dispensa migration. Se um dia uma
   criatura precisar de durabilidade própria, basta a coluna existir e este
   fallback sair do caminho. */
const FATOR_RESISTENCIA_CRIATURA = 0.5;   // metade da absorção (30/11/2026)
function resistenciaDeCriatura(c) {
  if (!c) return 0;
  // Metade da absorção, como as peças (30/11/2026: "A resistência será sempre metade da absorção").
  return Math.ceil(Math.max(0, Number(c.absorcao || 0)) * FATOR_RESISTENCIA_CRIATURA);
}

// Mapeia siglas do `ajuste_atributo` pras chaves do objeto `atributos` da ficha.
// FIS entrou em 14/09/2026 com as armas naturais (Chifre, Bico, Cauda usam Físico).
const AJUSTE_KEY = { AGI: 'agilidade', AUR: 'aura', FIS: 'fisico', FOR: 'forca', PER: 'percepcao' };
/* Cada ponto do atributo de ajuste vale DUAS colunas (29/10/2026, pedido do
   usuário: "para cada ponto de ajuste da arma, por exemplo, agilidade,
   aumente 2 pontos de coluna. No caso do Nihil, o +5 vira +10"). Atributo
   negativo também dobra. */
const COLUNAS_POR_PONTO_DE_AJUSTE = 2;

// Gera a lista de ataques do PJ a partir das armas equipadas (slot mao_d/mao_e
// com `dano` no catálogo) e das magias com `dano > 0`.
// Retorna array de:
//   { origem, icone, nome, tipo, slot, alcance, ajuste, dano_l, dano_m, dano_p, dano, passos? }
// Os dano_l/m/p já vêm somados com o ajuste do PJ (atributo × 2).
// Pré-requisitos: magiasByKey é objeto { [key]: row }, atributos é o ficha.atributos.
function gerarAtaques(p, catalogoBySlug, magiasByKey, atributos) {
  const ataques = [];

  // Armas equipadas (mão direita/esquerda) com dano declarado no catálogo.
  // Armas equipadas (mão direita/esquerda) com dano declarado no catálogo.
  for (const it of (p?.inventario?.itens || [])) {
    if (!it.equipado) continue;
    if (it.slot !== 'mao_d' && it.slot !== 'mao_e') continue;
    const cat = catalogoBySlug?.[it.slug];
    if (!cat || cat.dano == null) continue;

    const sigla  = cat.ajuste_atributo || null;
    const atrKey = sigla ? AJUSTE_KEY[sigla] : null;
    const atrVal = ((atributos && atrKey) ? (atributos[atrKey] || 0) : 0) * COLUNAS_POR_PONTO_DE_AJUSTE;

    const entry = {
      origem:  'arma',
      icone:   '⚔',
      // "Espada envenenada" enquanto o veneno durar (28/09/2026).
      nome:    nomeComVeneno(nomeDaPecaFabricada(it, cat), it),
      slug:    it.slug,
      // A instância e o veneno viajam com o ataque: a batalha gasta a ação do
      // veneno NESTA arma, e o arco precisa saber que é arco.
      instanceId: it.instanceId,
      veneno:  venenoDaArma(it),
      arco:    ehArco(cat),
      // A classe do material da arma (30/12/2026): +10% contra ela (bonusContraTipo).
      contra:  it.contra || cat.contra_tipo || null,
      tipo:    it.slot === 'mao_d' ? 'mão direita' : 'mão esquerda',
      slot:    it.slot,
      alcance: cat.alcance || 0,
      ajuste:  sigla,
      // + o grau da fabricação (31/10/2026: Absurdo +6, Rotineiro −9…).
      dano_l:  Number(cat.dano_l || 0) + atrVal + ajusteDeFabrica(it, cat).dano,
      dano_m:  Number(cat.dano_m || 0) + atrVal + ajusteDeFabrica(it, cat).dano,
      dano_p:  Number(cat.dano_p || 0) + atrVal + ajusteDeFabrica(it, cat).dano,
      dano:    cat.dano,
      // Sagração da instância (15/09/2026). Separado de `dano`, que continua
      // sendo o do catálogo: quem soma é a batalha, junto da Força.
      bonus:   bonusDoItem(it),
    };
    ataques.push(entry);

    // Arma de duas mãos: duplica no slot oposto pra aparecer nas duas tabelas.
    if (getMaosRequeridas(cat, p?.raca) === 2) {
      const oposto = it.slot === 'mao_d' ? 'mao_e' : 'mao_d';
      ataques.push({
        ...entry,
        slot: oposto,
        tipo: oposto === 'mao_d' ? 'mão direita' : 'mão esquerda',
      });
    }
  }

  // Magias com dano > 0. Colunas que não se aplicam ficam null.
  for (const [key, passos] of Object.entries(p?.magias || {})) {
    if (!passos || passos === 0) continue;
    const m = magiasByKey?.[key];
    if (!m || m.dano == null || m.dano === 0) continue;
    ataques.push({
      origem: 'magia',
      icone:  '✦',
      nome:   m.nome || key,
      tipo:   'magia',
      passos,
      alcance: null,
      ajuste:  null,
      dano_l:  null,
      dano_m:  null,
      dano_p:  null,
      dano:    m.dano,
    });
  }

  return ataques;
}

/* ── Gravar estado_atual SEM apagar o que outra tela mudou (15/09/2026) ──
   "Alguns atributos da barra de vitalidade não estão salvando quando eu
   altero." (usuário)

   A causa é perda de atualização, não a barra: QUATRO telas escrevem
   personagens.estado_atual — a ficha (edição do Mestre e efeito de item), o
   inventário (usar/vestir), a fila de aprovação de magia e o encerramento da
   batalha — e cada uma mandava o objeto INTEIRO, montado sobre a cópia que
   carregou quando abriu. Quem grava por último apaga o que as outras fizeram
   nesse meio tempo: o Mestre mexe na barra, o jogador usa um item com a ficha
   aberta desde antes, e a barra "volta sozinha".

   A correção é gravar só o que MUDOU:
     patchDeEstado   diferença entre o estado antes e depois (só as chaves
                     tocadas, incluindo dentro de vitalidade/condicoes);
     mesclarEstado   aplica esse patch sobre uma base, sem tocar no resto;
     gravarEstadoAtual  relê a linha ANTES de escrever e mescla o patch nela.

   Continua havendo uma janela de corrida do tamanho de uma ida ao banco (o
   jeito definitivo é uma função no servidor que faça o merge em SQL), mas o
   caso real — cópia velha de minutos atrás — deixa de existir. */
const ESTADO_SUBOBJETOS = ['vitalidade', 'condicoes'];

function patchDeEstado(antes, depois) {
  const a = antes || {};
  const d = depois || {};
  const patch = {};
  Object.keys(d).forEach((k) => {
    if (ESTADO_SUBOBJETOS.includes(k)) {
      const sa = a[k] || {};
      const sd = d[k] || {};
      const sub = {};
      Object.keys(sd).forEach((kk) => { if (sd[kk] !== sa[kk]) sub[kk] = sd[kk]; });
      if (Object.keys(sub).length) patch[k] = sub;
    } else if (d[k] !== a[k]) {
      patch[k] = d[k];
    }
  });
  return patch;
}

/* O patch MAIS as chaves que saíram (05/12/2026, relógio da mesa). patchDeEstado
   só olha as chaves do "depois"; o relógio também TIRA chave (a transformação
   que venceu, o peso que voltou ao normal). A que saiu vai como `undefined`:
   mesclarEstado a põe na linha e o JSON da gravação a derruba. */
function patchDeEstadoComRemocoes(antes, depois) {
  const patch = patchDeEstado(antes, depois);
  const d = depois || {};
  Object.keys(antes || {}).forEach((k) => { if (!(k in d)) patch[k] = undefined; });
  return patch;
}

function mesclarEstado(base, patch) {
  const b = base || {};
  const p = patch || {};
  const out = { ...b };
  Object.keys(p).forEach((k) => {
    out[k] = ESTADO_SUBOBJETOS.includes(k) ? { ...(b[k] || {}), ...(p[k] || {}) } : p[k];
  });
  return out;
}

// Lê a linha, mescla o patch e grava. Devolve { data: estadoGravado, error }.
// Patch vazio não vai ao banco.
async function gravarEstadoAtual(pjId, patch) {
  if (!pjId || !patch || Object.keys(patch).length === 0) return { data: null, error: null };
  /* try/catch porque isto é chamado de autosave e de flush de desmontagem, sem
     ninguém esperando a promessa: um throw do cliente (rede fora, stub de
     teste) viraria unhandled rejection em vez de erro tratado. */
  try {
    const { data: linha, error: erroLeitura } = await supabaseClient
      .from('personagens').select('estado_atual').eq('id', pjId).maybeSingle();
    if (erroLeitura) return { data: null, error: erroLeitura };
    const novo = mesclarEstado(linha && linha.estado_atual, patch);
    const { error } = await supabaseClient
      .from('personagens').update({ estado_atual: novo }).eq('id', pjId);
    return { data: error ? null : novo, error: error || null };
  } catch (e) {
    return { data: null, error: e instanceof Error ? e : new Error(String(e)) };
  }
}

/* ── Loja fechada enquanto o Mestre edita (15/09/2026) ─────────────
   "Enquanto o mestre estiver editando a loja, ela automaticamente fecha e
   bloqueia para compra dos jogadores para impedir erros." (usuário)

   A marca vive no próprio estoque_loja (jsonb): `editando_em`, carimbo de
   tempo que a tela de gestão renova enquanto está aberta e apaga ao sair.
   É um carimbo, e não um booleano, porque aba fechada no tapa não avisa
   ninguém: sem renovação o cadeado cai sozinho em LOJA_EDICAO_TTL_MS. */
const LOJA_EDICAO_TTL_MS = 3 * 60 * 1000;

function lojaEmEdicao(estoqueLoja, agora) {
  const marca = estoqueLoja && !Array.isArray(estoqueLoja) ? estoqueLoja.editando_em : null;
  if (!marca) return false;
  const t = Date.parse(marca);
  if (!Number.isFinite(t)) return false;
  const ref = agora ? (agora instanceof Date ? agora.getTime() : Number(agora)) : Date.now();
  return ref - t < LOJA_EDICAO_TTL_MS;
}

// ── Efeitos de item (efeito_positivo / efeito_negativo do catálogo) ────────
// Formato no banco: texto livre "N Condição, N Condição, ...", ex.:
//   "35 Hidratação, 5 Temperatura, 1 Sobriedade"
// Aplicado ao USAR (consumível) ou VESTIR/DESVESTIR (vestimenta — soma ao
// vestir, reverte ao desvestir). efeito_positivo SOMA, efeito_negativo
// SUBTRAI, sempre na mesma chamada (ex.: cerveja dá +5 Energia Heroica E
// -5 Sobriedade/-1 Sono ao mesmo tempo).
//
// Cada condição cai em um dos três grupos já existentes na Ficha
// (11-ficha/ficha.jsx, pj.estado_atual):
//   'condicoes'  → estado_atual.condicoes[key], medidor fixo 0–100
//   'vitalidade' → estado_atual.vitalidade[key], medidor 0–max (max vem
//                  de ficha.derivadas: energiaFisica/energiaHeroica/karmamax)
//   'absorcao'   → especial: soma DIRETO em estado_atual.vitalidade.ar,
//                  SEM clamp de máximo (pode passar o AR normal — é um
//                  buff temporário de poção/elixir, não armadura real)
//
// As condições vivem na escala BIDIRECIONAL -COND_LIMITE..+COND_LIMITE
// (helpers.jsx), 0 = neutro — nunca 0–100. O parse dos deltas (efeitosDoItem)
// e o clamp da condição (aplicarDeltaCondicao) são compartilhados com o
// consumo DENTRO de combate (aplicarEfeitoItemSnapshot, 12-batalha), pra que
// o mesmo item não dê números diferentes nas duas telas.
//
// Mapa label (como aparece no banco, PT, com acento) → { scope, key }.
/* NOMES NOVOS (27/09/2026): as barras dizem o MAL e vão de 0 (ideal) a 100.
   "Reduz 35 de Sede" melhora; "Aumenta 20 de Vício" piora. Frio e Calor são
   os dois lados da Temperatura (condicoesComDelta cuida do sinal).
   Os rótulos ANTIGOS ficam, com `inverte`: "Aumenta 35 de Hidratação" ainda
   quer dizer matar a sede. Texto de item de campanha que ninguém reescreveu
   continua funcionando do jeito que foi pensado. */
const EFEITO_CONDICAO_MAP = {
  'Doença':          { scope: 'condicoes',  key: 'vitalidade' },
  'Sono':            { scope: 'condicoes',  key: 'animo' },
  'Sede':            { scope: 'condicoes',  key: 'hidratacao' },
  'Fome':            { scope: 'condicoes',  key: 'nutricao' },
  'Vício':           { scope: 'condicoes',  key: 'euforia' },
  'Loucura':         { scope: 'condicoes',  key: 'sanidade' },
  'Desonra':         { scope: 'condicoes',  key: 'reputacao' },
  /* "Má Fama" é o nome da barra desde 26/10/2026, e entra aqui para um item
     escrito com o nome NOVO ("Aumenta 10 de Má Fama") ser lido. Os antigos —
     Desonra, Reputação — ficam: texto de catálogo que ninguém reescreveu
     continua valendo o que valia. */
  'Má Fama':         { scope: 'condicoes',  key: 'reputacao' },
  // Malfalado é o nome da barra desde 04/12/2026 (usuário); Má Fama segue sendo lida.
  'Malfalado':       { scope: 'condicoes',  key: 'reputacao' },
  'Frio':            { scope: 'condicoes',  key: 'frio' },
  'Calor':           { scope: 'condicoes',  key: 'calor' },
  /* PESADO (28/10/2026, usuário: "a proteção dos itens é contra peso").
     Faltava só a palavra: a barra existe (a carga em % da capacidade,
     calcularFicha), e `barrasDeCondicao` já aplicava teto a ela junto com as
     outras. Sem a entrada aqui, "Protege 20 de Pesado" era lido e descartado
     em silêncio — quinze alforjes, aljavas e bainhas prometendo o que não
     acontecia.

     SÓ PROTEÇÃO faz sentido nesta barra, e por isso ela não entra na grade de
     deltas: Pesado não se guarda em `estado_atual.condicoes`, é CALCULADA do
     peso que o personagem carrega. Somar 5 a ela seria escrever num número
     que a próxima conta reescreve.

     SAIU EM 30/10/2026 (usuário: "Remover [...] a mecânica, pois os itens
     dentro de um recipiente já possuem um ajuste para amenizar a carga"). O
     alívio da carga fica em calcCarga: 75% de peso dentro do recipiente e a
     capacidade que ele soma. O texto saiu dos 15 itens
     (scripts/sql/sem-protecao-pesado-2026-10-30.sql); sem a entrada aqui, um
     "Protege N de Pesado" que sobrar é ignorado. */
  'Reputação':       { scope: 'condicoes',  key: 'reputacao', inverte: true },
  'Sanidade':        { scope: 'condicoes',  key: 'sanidade', inverte: true },
  'Saúde':           { scope: 'condicoes',  key: 'vitalidade', inverte: true },
  'Hidratação':      { scope: 'condicoes',  key: 'hidratacao', inverte: true },
  'Sobriedade':      { scope: 'condicoes',  key: 'euforia', inverte: true },
  'Temperatura':     { scope: 'condicoes',  key: 'termorregulacao' },
  'Alimentação':     { scope: 'condicoes',  key: 'nutricao', inverte: true },
  'Energia Heroica': { scope: 'vitalidade', key: 'eh' },
  'Energia Física':  { scope: 'vitalidade', key: 'ef' },
  'Karma':           { scope: 'vitalidade', key: 'ka' },
  'Absorção':        { scope: 'absorcao',   key: 'ar' },
  /* VELOCIDADE (06/10/2026): entrou com os itens de efeito temporário
     (Energia Cinética, "Aumenta 1 de Velocidade"). A chave é `vb` — a mesma
     que bonusTemporarios soma e que a ficha lê para a VEL. */
  'Velocidade':      { scope: 'velocidade', key: 'vb' },
};

/* ── OS EFEITOS COMO NÚMEROS, PARA O EDITOR (26/10/2026) ──────────────────
   Pedido do usuário: "no modal de editar item, quando for consumível,
   adicione um campo para cada campo que aquele item consumível pode alterar.
   Campos de vitalidade, condições, etc. Ali será informado um valor positivo
   ou negativo, que indicará os efeitos de seu uso."

   O ARMAZENAMENTO NÃO MUDA. `efeito_positivo`/`efeito_negativo` continuam
   sendo prosa — é o que os 140 itens do catálogo já têm escrito, o que o
   parser lê e o que a ficha mostra ao jogador. O que muda é a CARA no
   editor: uma grade de números com sinal, que se lê e se escreve nessas duas
   colunas. Uma fonte de verdade, duas faces.

   A CONVENÇÃO DO SINAL é a da barra, não a do bem: positivo SOBE a barra,
   negativo DESCE. Numa barra de mal (Fome, Doença), descer é bom — e é por
   isso que a poção de cura leva "−30" em Doença, e não "+30".

   Só os rótulos SEM `inverte` são emitidos: "Saúde", "Hidratação" e os outros
   nomes antigos continuam sendo LIDOS (texto de catálogo que ninguém
   reescreveu segue valendo), mas escrever por dois nomes a mesma barra seria
   a divergência que este formato existe para fechar. */
const EFEITOS_EDITAVEIS = [
  { rotulo: 'Energia Física',  scope: 'vitalidade', key: 'ef',  grupo: 'vitalidade' },
  { rotulo: 'Energia Heroica', scope: 'vitalidade', key: 'eh',  grupo: 'vitalidade' },
  { rotulo: 'Karma',           scope: 'vitalidade', key: 'ka',  grupo: 'vitalidade' },
  { rotulo: 'Absorção',        scope: 'absorcao',   key: 'ar',  grupo: 'vitalidade' },
  { rotulo: 'Velocidade',      scope: 'velocidade', key: 'vb',  grupo: 'vitalidade' },
  { rotulo: 'Doença',          scope: 'condicoes',  key: 'vitalidade', grupo: 'condicoes' },
  { rotulo: 'Sono',            scope: 'condicoes',  key: 'animo',      grupo: 'condicoes' },
  { rotulo: 'Sede',            scope: 'condicoes',  key: 'hidratacao', grupo: 'condicoes' },
  { rotulo: 'Fome',            scope: 'condicoes',  key: 'nutricao',   grupo: 'condicoes' },
  { rotulo: 'Vício',           scope: 'condicoes',  key: 'euforia',    grupo: 'condicoes' },
  { rotulo: 'Loucura',         scope: 'condicoes',  key: 'sanidade',   grupo: 'condicoes' },
  { rotulo: 'Malfalado',       scope: 'condicoes',  key: 'reputacao',  grupo: 'condicoes' },
  { rotulo: 'Frio',            scope: 'condicoes',  key: 'frio',       grupo: 'condicoes' },
  { rotulo: 'Calor',           scope: 'condicoes',  key: 'calor',      grupo: 'condicoes' },
  /* Temperatura é o tronco com sinal de que Frio e Calor são os dois lados.
     Fica na grade só para não PERDER o que já está gravado com esse rótulo —
     item novo deve usar Frio ou Calor. */
  { rotulo: 'Temperatura',     scope: 'condicoes',  key: 'termorregulacao', grupo: 'condicoes' },
];

/* ── O QUE SE PODE PROTEGER (28/10/2026) ─────────────────────────────────
   "Protege N de X" não é efeito positivo: é TETO da barra enquanto a peça
   está vestida (protecoesDoItem, mais abaixo). Até aqui o editor não sabia
   editá-la — a grade só mexia nos deltas, e as proteções eram relidas do item
   original e reemitidas intactas. Quem quisesse mudar uma tinha de escrever
   prosa à mão.

   Decisão do usuário em 28/10/2026, perguntado se proteção devia virar efeito
   comum: "vira linha própria na grade". A mecânica dos 99 itens que a usam
   fica intacta, e passa a ser editável.

   SÓ CONDIÇÕES entram. Teto não faz sentido em vitalidade (limitar a Energia
   Física de quem veste uma capa não é nada que o sistema queira dizer), e a
   Temperatura fica de fora porque é o tronco legado de Frio e Calor — o
   parser já traduz "Protege N de Temperatura" para `frio`.

   E PESADO ENTRA SÓ AQUI (28/10/2026, usuário: "a proteção dos itens é contra
   peso, ou seja, aumentam a capacidade de carga do personagem"). Ela é a
   única barra que aceita teto e NÃO aceita delta: não se guarda em
   `estado_atual.condicoes`, é calculada do peso carregado contra a
   capacidade (calcularFicha). Por isso a lista deixou de ser uma fatia de
   EFEITOS_EDITAVEIS e passou a ser escrita por extenso.
   Pesado SAIU em 30/10/2026 — ver o comentário no mapa do parser, acima. */
const PROTECOES_EDITAVEIS = [
  ...EFEITOS_EDITAVEIS.filter((d) => d.grupo === 'condicoes' && d.key !== 'termorregulacao'),
];

/* O NOME DO LADO BOM (09/12/2026, usuário: 'Quando um item tem o valor de
   "Doença" positivo, se chamará "Saúde". "Sono" positivo, se chamará
   "Disposição" [...]'). As barras dizem o mal; o item que as BAIXA (o efeito
   positivo dele: "reduz 20 de fome") é dito pelo bem que faz: "Saciedade +20".
   Frio e Calor não têm outro nome. Fora da tela nada muda: o número segue
   gravado e lido pela barra de sempre. */
/* OS DOIS LADOS, COM NOME (30/12/2026, usuário: "Vamos mudar o nome das
   condições, a depender se for positivo ou negativo (inclusive nas
   características dos itens)"). A tabela é a dele:
     Doença    Saúde / Doença          Sono     Vigília / Sono
     Sede      Hidratação / Sede       Fome     Saciedade / Fome
     Frio      Aquecimento / Esfriamento
     Calor     Esfriamento / Aquecimento
     Vício     Lucidez / Vício         Loucura  Sanidade / Loucura
     Malfalado Prestígio / Descrédito   (no mesmo dia; antes Renomado / Desonrado)
   Positivo é o efeito que faz bem (a barra desce); negativo, o que faz mal (a
   barra sobe). Supera os nomes de 09/12 (Disposição, Sobriedade, Lucidez na
   Loucura, Afamado) e dá nome ao Frio e ao Calor, que não tinham. */
const NOME_DO_LADO_BOM = {
  'Doença': ['Saúde', 'Health'], 'Sono': ['Vigília', 'Wakefulness'], 'Sede': ['Hidratação', 'Hydration'],
  'Fome': ['Saciedade', 'Satiety'], 'Frio': ['Aquecimento', 'Warming'], 'Calor': ['Esfriamento', 'Cooling'],
  'Vício': ['Lucidez', 'Lucidity'], 'Loucura': ['Sanidade', 'Sanity'],
  'Malfalado': ['Prestígio', 'Prestige'],
};
// O lado mau só tem nome próprio onde o usuário deu um; nos outros é o da barra.
const NOME_DO_LADO_MAU = {
  'Frio': ['Esfriamento', 'Cooling'], 'Calor': ['Aquecimento', 'Warming'], 'Malfalado': ['Descrédito', 'Discredit'],
};
// { nome, valor } para mostrar o efeito: a condição que desce vira o nome bom, com +.
function efeitoParaMostrar(rotulo, delta, en = false) {
  const v = Number(delta) || 0;
  const bom = NOME_DO_LADO_BOM[rotulo];
  if (bom && v < 0) return { nome: bom[en ? 1 : 0], valor: -v, bom: true, mau: false };
  const mau = NOME_DO_LADO_MAU[rotulo];
  if (mau && v > 0) return { nome: mau[en ? 1 : 0], valor: v, bom: false, mau: true };
  return { nome: rotulo, valor: v, bom: false, mau: false };
}

/* O item lido como números: { 'Fome': -5, 'Energia Física': 10 }. Só entram
   as barras que o item de fato mexe — rótulo ausente é "não mexe". */
function efeitosEmNumeros(cat) {
  const out = {};
  (efeitosDoItem(cat, 1) || []).forEach((e) => {
    const def = EFEITOS_EDITAVEIS.find((d) => d.scope === e.scope && d.key === e.key);
    if (!def) return;
    out[def.rotulo] = (out[def.rotulo] || 0) + e.delta;
  });
  return out;
}

/* As proteções do item lidas como números, no mesmo formato de
   `efeitosEmNumeros`: { 'Frio': 15, 'Calor': 15 }. Rótulo ausente é "não
   protege". É o que a grade do editor lê (28/10/2026). */
function protecoesEmNumeros(cat) {
  const porChave = PROTECOES_EDITAVEIS.reduce((a, d) => { a[d.key] = d.rotulo; return a; }, {});
  const out = {};
  Object.entries(protecoesDoItem(cat) || {}).forEach(([k, v]) => {
    const rot = porChave[k];
    if (rot) out[rot] = (out[rot] || 0) + Number(v || 0);
  });
  return out;
}

/* O caminho de volta: os números viram as duas prosas. Cada campo leva UM
   verbo na frente, e o parser o estende às partes seguintes — por isso os
   positivos cabem todos num "Aumenta a, b, c" e os negativos num "Reduz …".

   AS PROTEÇÕES AGORA VÊM DA GRADE (28/10/2026). Antes elas eram relidas do
   item original e reemitidas intactas, porque o editor não sabia editá-las e
   reescrever só os deltas as apagaria. Com a grade de proteções, o terceiro
   argumento manda: `{ 'Frio': 15 }`. Sem ele, o comportamento antigo continua
   valendo — é o que mantém velhos chamadores de pé.

   Texto que o parser não reconhece de jeito nenhum não sobrevive à gravação:
   ele já não faz nada no jogo. O caso conhecido é "Protege N de Pesado", que
   não tem barra — ver PROTECOES_EDITAVEIS. */
/* A GRADE DÁ CONTA DESTE ITEM? (30/10/2026) — positivo e negativo viraram
   uma grade só no editor (usuário: "teremos um campo para cada tipo de status
   [...] e um número positivo ou negativo"), e as prosas saíram da tela. Mas a
   grade REESCREVE a prosa, e o que ela não lê some na gravação. No catálogo
   de hoje: os venenos ("Diminui 2 de Energia Física por rodada, durante 5
   rodadas" — a duração), a Bota de Cavaleiro ("4 de Montar") e o Pó de
   Diamante ("1 de Resistência Física").

   O teste é contar NÚMEROS: cada número da prosa tem de virar uma célula
   (efeito ou proteção). Sobrou número, a grade não cobre — e o editor mostra
   as prosas no lugar dela. Pura. */
function efeitosCabemNaGrade(cat) {
  if (!cat) return true;
  const prosa = [cat.efeito_positivo, cat.efeito_negativo].filter(Boolean).join(' ');
  const numeros = (prosa.match(/\d+(?:[.,]\d+)?/g) || []).length;
  if (!numeros) return true;
  const celulas = Object.values(efeitosEmNumeros(cat) || {}).filter((n) => Number(n) !== 0).length
    + Object.values(protecoesEmNumeros(cat) || {}).filter((n) => Number(n) !== 0).length;
  return celulas >= numeros;
}

function efeitosParaTexto(valores, catOriginal, protecoes) {
  const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
  const mais = [];
  const menos = [];
  EFEITOS_EDITAVEIS.forEach((d) => {
    const v = num(valores && valores[d.rotulo]);
    if (v > 0) mais.push(`${v} de ${d.rotulo}`);
    else if (v < 0) menos.push(`${Math.abs(v)} de ${d.rotulo}`);
  });
  /* Com a grade (terceiro argumento), as proteções são o que ela diz —
     inclusive apagar uma, escrevendo 0. Sem ela, valem as do item. */
  const protegidos = protecoes
    ? PROTECOES_EDITAVEIS
      .filter((d) => num(protecoes[d.rotulo]) > 0)
      .map((d) => `Protege ${num(protecoes[d.rotulo])} de ${d.rotulo}`)
    : Object.entries(protecoesDoItem(catOriginal) || {})
      .filter(([, n]) => Number(n) > 0)
      .map(([k, n]) => {
        const rot = (EFEITOS_EDITAVEIS.find((d) => d.key === k) || {}).rotulo || k;
        return `Protege ${n} de ${rot}`;
      });
  const positivo = [...(mais.length ? ['Aumenta ' + mais.join(', ')] : []), ...protegidos].join(', ');
  const negativo = menos.length ? 'Reduz ' + menos.join(', ') : '';
  return {
    efeito_positivo: positivo ? positivo + '.' : '',
    efeito_negativo: negativo ? negativo + '.' : '',
  };
}

// parseEfeito("35 Hidratação, 5 Temperatura") →
//   [{ scope:'condicoes', key:'hidratacao', valor:35 }, { scope:'condicoes', key:'termorregulacao', valor:5 }]
// O número pode vir ANTES ou DEPOIS do label — o catálogo usa os dois jeitos
// inconsistentemente ("35 Hidratação" vs "Reputação 1", às vezes no MESMO
// campo: "10 Hidratação, Alimentação 1"). Tenta número-antes primeiro, cai
// pro número-depois se não casar. Entradas que não casam com o vocabulário
// conhecido são ignoradas silenciosamente (não derruba o resto do parse —
// texto livre pode ganhar labels novos no catálogo antes do código ser
// atualizado).
/* O catálogo escreve em PROSA (leitura do banco, 15/09/2026):

     "Aumenta 35 de Hidratação e 1 de Sobriedade."
     "Diminui 50 de Sanidade, 25 de Sobriedade e 5 de Reputação."

   e NENHUM dos 140 itens com efeito usa mais a lista curta "35 Hidratação".
   O parser antigo só entendia a lista curta, então o verbo no começo e o
   " e " no meio faziam TODO item do catálogo aplicar efeito nenhum, calado —
   "usar item não está calculando corretamente" (usuário, 15/09/2026). Os
   testes não pegaram porque as fixtures deles estavam no formato curto.

   O que este parse aceita agora:
     • verbo na frente (Aumenta/Diminui/Restaura/Reduz…), que é ignorado: o
       SINAL vem do CAMPO (efeito_positivo soma, efeito_negativo subtrai);
     • separação por vírgula, ponto-e-vírgula ou " e ";
     • "de" antes do rótulo, inclusive colado ("10 deTemperatura", que é
       como dois chapéus estão gravados);
     • rótulo sem acento ou com caixa diferente;
     • o formato curto antigo, nas duas ordens ("35 Hidratação", "Reputação 1").
   Parte que não casa é ignorada, como antes: texto livre pode ganhar rótulo
   novo no catálogo antes de o código aprender. */
const semAcento = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
// Rótulo normalizado → { scope, key }, para casar sem depender de acento/caixa.
const EFEITO_CONDICAO_NORM = Object.entries(EFEITO_CONDICAO_MAP)
  .reduce((acc, [label, info]) => { acc[semAcento(label)] = info; return acc; }, {});
const RE_VERBO = /^(aumenta|aumente|adiciona|restaura|recupera|soma|ganha|causa|diminui|dimiuni|diminua|reduz|reduza|perde|subtrai|remove|cura|protege)\b/i;
/* O SINAL VEM DO VERBO (27/09/2026). Com as barras de mal (0..100), "Reduz 35
   de Sede" mora no efeito POSITIVO e tira da barra — o campo não diz mais o
   sinal sozinho. O verbo vale para as partes seguintes até aparecer outro:
   "Reduz 35 de Sede e 5 de Calor". Sem verbo, vale o campo, como antes. */
const SINAL_DO_VERBO = {
  aumenta: 1, aumente: 1, adiciona: 1, restaura: 1, recupera: 1, soma: 1, ganha: 1, causa: 1,
  diminui: -1, dimiuni: -1, diminua: -1, reduz: -1, reduza: -1, perde: -1, subtrai: -1, remove: -1, cura: -1,
  protege: 'protecao',
};

function parseEfeito(str) {
  if (!str || typeof str !== 'string') return [];
  const out = [];
  let verboAtual = null;   // o sinal do último verbo visto (vale para as partes seguintes)
  // " e " separa pares como a vírgula; nenhum rótulo do mapa contém " e "
  // solto ("Energia Heroica" tem a palavra colada, não isolada).
  /* A VÍRGULA DECIMAL NÃO SEPARA (14/11/2026, auditoria item 44): "Aumenta 2,5
     de Hidratação" virava "Aumenta 2" + "5 de Hidratação", e valia 5. A
     vírgula só separa partes quando NÃO está entre dois dígitos — o número
     abaixo já aceitava "2,5" (`[.,]\d+`), mas nunca chegava inteiro. */
  for (const parteRaw of str.split(/(?<!\d),|,(?!\d)|;|\se\s/i)) {
    let parte = parteRaw.replace(/[.!]+\s*$/, '').trim();
    if (!parte) continue;
    const mv = parte.match(RE_VERBO);
    if (mv) verboAtual = SINAL_DO_VERBO[mv[1].toLowerCase()] ?? null;
    parte = parte.replace(RE_VERBO, '').trim();
    if (!parte) continue;
    let valor, label;
    let m = parte.match(/^([\d]+(?:[.,]\d+)?)\s*(.+)$/);   // "35 Hidratação" / "35 de Hidratação"
    if (m) {
      valor = Number(m[1].replace(',', '.'));
      label = m[2];
    } else {
      m = parte.match(/^(.+?)\s+([\d]+(?:[.,]\d+)?)$/);    // "Reputação 1"
      if (!m) continue;
      label = m[1];
      valor = Number(m[2].replace(',', '.'));
    }
    if (!Number.isFinite(valor)) continue;
    // "de Hidratação" e "deTemperatura" (sem espaço, como está no banco).
    const info = EFEITO_CONDICAO_NORM[semAcento(String(label).replace(/^de\s*/i, ''))];
    if (!info) continue;
    if (verboAtual === 'protecao') {
      out.push({ scope: 'protecao', key: info.key === 'termorregulacao' ? 'frio' : info.key, valor });
      continue;
    }
    out.push({ scope: info.scope, key: info.key, valor, verbo: verboAtual, inverte: !!info.inverte });
  }
  return out;
}

// efeitosDoItem — parse único de efeito_positivo/efeito_negativo de UM item,
// já com o sinal aplicado e multiplicado por `quantidade` (usar 3 cervejas
// aplica o efeito ×3). Devolve [{ scope, key, delta }].
//
// Compartilhada de propósito: quem consome o item FORA de combate
// (aplicarEfeitosItem, logo abaixo — mira pj.estado_atual) e DENTRO
// (aplicarEfeitoItemSnapshot, 12-batalha/batalha.jsx — mira o snapshot do
// participante) precisa dos MESMOS deltas. As duas funções continuam
// separadas porque os SHAPES de destino são diferentes; o que não podia
// continuar divergindo era a conta.
function efeitosDoItem(cat, quantidade) {
  const qtd = Number(quantidade) || 1;
  // Sinal: o do verbo; sem verbo, o do campo (positivo soma, negativo subtrai).
  // Rótulo antigo de barra (inverte) vira o contrário: "+35 Hidratação" = −35 de Sede.
  const doCampo = (e, campo) => {
    const s = (e.verbo === 1 || e.verbo === -1) ? e.verbo : campo;
    return e.inverte ? -s : s;
  };
  return [
    ...parseEfeito(cat?.efeito_positivo).map((e) => ({ ...e, sinal: doCampo(e, 1) })),
    ...parseEfeito(cat?.efeito_negativo).map((e) => ({ ...e, sinal: doCampo(e, -1) })),
  ].filter((e) => e.scope !== 'protecao')
    .map((e) => ({ scope: e.scope, key: e.key, delta: e.valor * e.sinal * qtd }));
}

/* PROTEÇÃO DAS VESTIMENTAS (27/09/2026, decisão do usuário): "Protege 25 de
   Frio" limita a barra de Frio a 75 (teto, desde 27/09/2026 — antes
   descontava 25) enquanto a peça está VESTIDA. Nada é
   gravado na ficha — tirou a roupa, a proteção some. { chaveDaBarra: total } */
function protecoesDoItem(cat) {
  const out = {};
  [cat && cat.efeito_positivo, cat && cat.efeito_negativo].forEach((txt) => {
    parseEfeito(txt).forEach((e) => {
      if (e.scope !== 'protecao') return;
      out[e.key] = (out[e.key] || 0) + e.valor;
    });
  });
  return out;
}
function protecoesVestidas(itens, catalogoBySlug) {
  const out = {};
  (Array.isArray(itens) ? itens : []).forEach((it) => {
    if (!it || !(it.vestido || it.equipado)) return;
    const cat = catalogoBySlug && catalogoBySlug[it.slug];
    const prot = protecoesDoItem(cat);
    Object.entries(prot).forEach(([k, v]) => { out[k] = (out[k] || 0) + v; });
    /* A marca do material na peça que não luta (30/12/2026): roupa de dragão
       protege do Calor — ver PROTECAO_DA_MARCA (01-core/game-data.jsx). */
    const W = typeof window !== 'undefined' ? window : {};
    if (it.contra && W.papelDaMarca && W.papelDaMarca(cat) === 'protege') {
      const m = W.protecaoDaMarca(it.contra);
      if (m) out[m.key] = (out[m.key] || 0) + (W.PROTECAO_DA_MARCA_VALOR || 10);
    }
  });
  return out;
}

/* O delta numa barra, já com a escala nova: 0..100, e Frio/Calor mexendo na
   Temperatura (−100..+100). "Reduz 20 de Frio" aquece até o zero, não passa
   para o calor; "Aumenta 20 de Frio" esfria. Devolve um NOVO objeto. */
function condicoesComDelta(condicoes, key, delta) {
  const c = { ...(condicoes || {}) };
  const d = Number(delta) || 0;
  const trava = (v, mn, mx) => Math.max(mn, Math.min(mx, v));
  if (key === 'frio' || key === 'calor' || key === 'termorregulacao') {
    let t = Number(c.termorregulacao) || 0;
    if (key === 'termorregulacao') t += d;
    else if (key === 'calor') t = d >= 0 ? t + d : (t > 0 ? Math.max(0, t + d) : t);
    else t = d >= 0 ? t - d : (t < 0 ? Math.min(0, t - d) : t);
    c.termorregulacao = trava(t, -100, 100);
    return c;
  }
  c[key] = trava((Number(c[key]) || 0) + d, 0, 100);
  return c;
}

// aplicarDeltaCondicao — soma `delta` numa das 8 condições respeitando a
// escala bidirecional -COND_LIMITE..+COND_LIMITE (helpers.jsx), 0 = neutro.
//
// ⚠️ Ausente = 0 (NEUTRO), não 100. A escala 0–100 "cheio/vazio" morreu
// junto com as barras antigas; enquanto esta função ficou pra trás, um gole
// d'água ("35 Hidratação") gravava 100 e a Ficha exibia a barra saturada no
// teto +50, e efeito negativo travava no piso 0 — condição negativa era
// inalcançável por item. Cobertura: 01-core/efeitos-item.test.js.
//
// COND_LIMITE vem de helpers.jsx via window (cada fase é um módulo próprio
// sob o Vite; o `const` de lá não vaza pro escopo daqui) — mesmo padrão
// defensivo já usado em ficha.jsx e batalha.jsx.
// Compat: uma barra simples (0..100). Frio/Calor passam por condicoesComDelta.
function aplicarDeltaCondicao(atual, delta) {
  const base = Number.isFinite(Number(atual)) ? Number(atual) : 0;
  return Math.max(0, Math.min(100, base + (Number(delta) || 0)));
}

// aplicarEfeitosItem — aplica os efeitos de UM item (ver efeitosDoItem) sobre
// um estado_atual existente. `maximos` = { ef, eh, ka } — máximos derivados
// da ficha (calcularFicha), usados só pro clamp de 'vitalidade'. Sem maximos,
// assume Infinity (sem teto) — quem chama deve passar os máximos reais sempre
// que disponíveis. Retorna um NOVO objeto estado_atual (não muta o original).
/* ── O APLICADOR, sozinho ──────────────────────────────────────────
   Recebe efeitos JÁ PRONTOS — [{ scope, key, delta }] — e os escreve no
   estado_atual. Extraído de aplicarEfeitosItem em 12/09/2026, quando a MAGIA
   fora de combate passou a precisar do mesmo caminho (degrau 1,
   docs/fora-de-combate.md).

   Extrair em vez de copiar é o ponto: o clamp de poço, a escala de condição e
   o piso de zero ficam num lugar só. Item consumido e magia evocada entram na
   ficha pela mesma porta, e quando um deles estiver errado há um lugar para
   corrigir — não dois que já divergiram.

   aplicarEfeitosItem continua existindo com a mesma assinatura: quem já a
   chamava não muda nada. */
function aplicarEfeitosNaFicha(estadoAtual, efeitos, maximos) {
  if (!Array.isArray(efeitos) || efeitos.length === 0) return estadoAtual;

  const mx = maximos || {};
  const base = estadoAtual || {};
  const novo = {
    ...base,
    condicoes: { ...(base.condicoes || {}) },
    vitalidade: { ...(base.vitalidade || {}) },
  };

  for (const ef of efeitos) {
    const delta = ef.delta;
    if (ef.scope === 'condicoes') {
      novo.condicoes = condicoesComDelta(novo.condicoes, ef.key, delta);
    } else if (ef.scope === 'vitalidade') {
      const max = Number(mx[ef.key]);
      const tetoOk = Number.isFinite(max) ? max : Infinity;
      const atual = novo.vitalidade[ef.key] ?? (Number.isFinite(max) ? max : 0);
      novo.vitalidade[ef.key] = Math.max(0, Math.min(tetoOk, atual + delta));
    } else if (ef.scope === 'absorcao') {
      // Sem clamp de máximo — pode passar o AR normal (buff temporário).
      // Só não deixa ir negativo.
      const atual = novo.vitalidade.ar ?? (Number.isFinite(Number(mx.ar)) ? Number(mx.ar) : 0);
      novo.vitalidade.ar = Math.max(0, atual + delta);
    }
  }
  return novo;
}

/* A composição de sempre: item → efeitos → ficha. Assinatura compatível com
   os chamadores de antes de 12/09/2026, que não passavam `dataJogo`.

   A PORTA DUPLA (06/10/2026): item com `efeito_duracao_dias` NÃO toca a
   barra. Ele vira linha em estado_atual.efeitos_temporarios, com data de
   vencimento, e o bônus aparece só na LEITURA (bonusTemporarios) — é o que
   deixa o Fogo Vivo levar a EH acima do máximo sem prender +5 na barra para
   sempre. Sem a fase 01-core/efeito-temporario.jsx carregada, ou sem data da
   mesa, o item cai na porta antiga: melhor aplicar na barra do que não
   aplicar nada. */
function aplicarEfeitosItem(estadoAtual, cat, quantidade, maximos, dataJogo) {
  const comPrazo = (typeof window !== 'undefined' && window.ehEfeitoComPrazo) || null;
  const doItem = (typeof window !== 'undefined' && window.efeitosTemporariosDoItem) || null;
  const juntar = (typeof window !== 'undefined' && window.comEfeitosTemporarios) || null;
  if (dataJogo && comPrazo && doItem && juntar && comPrazo(cat)) {
    /* O RESTO DO EFEITO TAMBÉM (14/11/2026, auditoria item 20): Fogo Vivo,
       Karmaquoso e Cinetézio têm "Aumenta 10 de Vício", que não é barra com
       prazo — e esta porta só gravava a linha temporária, então o Vício nunca
       entrava. O que é bônus com prazo vai para a lista; o resto, para a ficha. */
    const chavesTemp = (typeof window !== 'undefined' && window.EFEITO_TEMP_KEYS) || [];
    const resto = efeitosDoItem(cat, quantidade)
      .filter((e) => !chavesTemp.includes(e.scope === 'absorcao' ? 'ar' : e.key));
    const comTemp = juntar(estadoAtual, doItem(cat, quantidade, dataJogo), dataJogo);
    return resto.length ? aplicarEfeitosNaFicha(comTemp, resto, maximos) : comTemp;
  }
  return aplicarEfeitosNaFicha(estadoAtual, efeitosDoItem(cat, quantidade), maximos);
}

/* Desfaz o que aplicarEfeitosItem fez — o DESPIR de uma vestimenta. Nega os
   deltas (27/09/2026). Antes se trocava efeito_positivo por efeito_negativo,
   o que parou de inverter quando o sinal passou a vir do VERBO ("Aumenta 1
   de Desonra" continua "Aumenta" no outro campo). */
function desfazerEfeitosItem(estadoAtual, cat, quantidade, maximos) {
  const efs = efeitosDoItem(cat, quantidade).map((e) => ({ ...e, delta: -e.delta }));
  return aplicarEfeitosNaFicha(estadoAtual, efs, maximos);
}

/* FLECHA (14/09/2026): "O item flecha é usado automaticamente ao atacar usando
   arco, remova o botão usar do item flecha no inventário." É consumível no
   catálogo (grupo Consumíveis), mas não se USA pela mão: quem gasta é o ataque
   com arco. Sai de todo lugar que oferece "Usar" — a janela do item, os atalhos
   da ficha e a aba Item da batalha.

   Pelo nome, sem acento e sem caixa: o catálogo tem Flecha, Flecha I, III e V
   (slugs flecha, flecha_i…). "Pergaminho Flecha Divina" é magia, não munição,
   e não casa porque o nome não COMEÇA com "flecha". */
function ehFlecha(cat) {
  if (!cat) return false;
  const nome = String(cat.nome || cat.slug || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  return /^flechas?(\s|_|$)/.test(nome);
}

/* ============================== MUNIÇÃO E VENENO (28/09/2026) ==============================
   "Itens venenosos (Blueta, Leopis, Theonia) podem ser usados em armas e
    flechas, que se tornam (flecha envenenada, espada envenenada, etc). A
    flecha só pode ser usada uma vez, mas a arma aplica o efeito nas próximas
    15 ações (que persiste entre combates diferentes)." (usuário)

   Decisões do usuário no mesmo dia:
     • 1 dose de veneno = 1 flecha envenenada;
     • munição completa: todo ataque com ARCO gasta uma flecha, e sem flecha
       o arco não ataca;
     • o veneno só age se o golpe chegar à EF (passou pela EH e pela
       armadura), e o que ele faz é tirar Energia Física.

   A FLECHA envenenada é item do catálogo (flecha_envenenada_<veneno>): pilha
   própria, que o inventário, a loja e a transferência já sabem tratar. A
   ARMA envenenada é a própria instância com `veneno` = { slug, nome, ef,
   acoes } — mora no inventário, então atravessa combates sem mais nada. */
const VENENO_ACOES_ARMA = 15;
// Veneno → a flecha que ele unta.
const FLECHA_DO_VENENO = {
  secrecao_blueta: 'flecha_envenenada_blueta',
  secrecao_leopis: 'flecha_envenenada_leopis',
  secrecao_theonia: 'flecha_envenenada_theonia',
};
function ehVenenoDeArma(cat) {
  return !!(cat && FLECHA_DO_VENENO[cat.slug]);
}
// O arco é a arma que dispara flecha (a besta e a arlabesta usariam virote,
// que o catálogo não tem). Pelo slug, como o ehFlecha é pelo nome.
function ehArco(cat) {
  return !!(cat && /^arco(_|$)/.test(String(cat.slug || '')));
}
// "Diminui 5 de Energia Física; aumenta 50 de Doença." → 5. Só a EF: é o
// que o veneno faz no golpe (decisão do usuário).
function venenoEfDoItem(cat) {
  const m = /diminui\s+(\d+)\s+de\s+energia\s+f[ií]sica/i.exec(String((cat && cat.efeito_negativo) || ''));
  return m ? Number(m[1]) : 0;
}
// Arma que aceita veneno: arma de verdade, que não seja arco (quem leva o
// veneno no arco é a flecha).
function armaAceitaVeneno(cat) {
  return !!(cat && cat.grupo === 'Armas' && cat.categoria_equip === 'arma' && !ehArco(cat));
}
// Veneno ainda ativo na instância da arma (ações > 0), ou null.
function venenoDaArma(it) {
  const v = it && it.veneno;
  return v && Number(v.acoes) > 0 && Number(v.ef) > 0 ? v : null;
}
/* "Espada envenenada", "Punhal envenenado". O gênero sai da primeira palavra:
   terminada em -a é feminina, mais as femininas que não terminam em -a. */
const FEMININAS_SEM_A = new Set(['foice', 'rede']);
function nomeComVeneno(nome, it) {
  if (!venenoDaArma(it)) return nome;
  const primeira = String(nome || '').trim().split(/\s+/)[0]
    .normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const fem = primeira.endsWith('a') || FEMININAS_SEM_A.has(primeira);
  return `${nome} ${fem ? 'envenenada' : 'envenenado'}`;
}

/* Aplica 1+ doses do veneno `venenoId` na instância `alvoId` (pura).
   Arma: gasta 1 dose e a arma passa a carregar o veneno por 15 ações (troca
   o que houver). Flecha: `qtd` doses viram `qtd` flechas envenenadas, na
   MESMA pilha/recipiente das flechas de origem. Devolve { ok, itens } ou
   { ok:false, motivo }. */
function envenenarNoInventario(itens, venenoId, alvoId, qtd, catalogoBySlug, novoId) {
  const lista = Array.isArray(itens) ? itens : [];
  const veneno = lista.find((x) => x && x.instanceId === venenoId);
  const alvo = lista.find((x) => x && x.instanceId === alvoId);
  const catV = veneno && catalogoBySlug[veneno.slug];
  const catA = alvo && catalogoBySlug[alvo.slug];
  if (!veneno || !ehVenenoDeArma(catV)) return { ok: false, motivo: 'nao_e_veneno' };
  if (!alvo || !catA) return { ok: false, motivo: 'alvo_invalido' };
  /* À venda é intocável (14/11/2026, auditoria item 35): nem o veneno
     anunciado se gasta, nem a flecha ou a arma anunciada se unta. */
  if (estaAVenda(veneno) || estaAVenda(alvo)) return { ok: false, motivo: 'a_venda' };
  const doses = Number(veneno.quantidade) || 0;
  const baixarVeneno = (arr, n) => arr
    .map((x) => (x === veneno ? { ...x, quantidade: doses - n } : x))
    .filter((x) => !(x.instanceId === venenoId && x.quantidade <= 0));

  if (armaAceitaVeneno(catA)) {
    const novoVeneno = { slug: catV.slug, nome: catV.nome, ef: venenoEfDoItem(catV), acoes: VENENO_ACOES_ARMA };
    const comArma = lista.map((x) => (x === alvo ? { ...x, veneno: novoVeneno } : x));
    return { ok: true, itens: baixarVeneno(comArma, 1) };
  }
  if (catA.slug === 'flecha') {
    const n = Math.min(Math.max(1, Math.floor(Number(qtd) || 1)), doses, Number(alvo.quantidade) || 0);
    if (n < 1) return { ok: false, motivo: 'quantidade_invalida' };
    const slugNova = FLECHA_DO_VENENO[catV.slug];
    let out = baixarVeneno(lista, n)
      .map((x) => (x === alvo ? { ...x, quantidade: (Number(alvo.quantidade) || 0) - n } : x))
      .filter((x) => !(x.instanceId === alvoId && x.quantidade <= 0));
    const lugar = alvo.containerId || null;
    // Soma só na pilha livre do mesmo lugar — nunca na anunciada nem na do animal (item 35).
    const pilha = out.find((x) => x.slug === slugNova && (x.containerId || null) === lugar && !x.equipado && !x.vestido
      && !estaAVenda(x) && (x.animal_id || null) === (alvo.animal_id || null));
    if (pilha) out = out.map((x) => (x === pilha ? { ...x, quantidade: (Number(x.quantidade) || 0) + n } : x));
    else out = [...out, { instanceId: (novoId || novoInstanceId)(), slug: slugNova, quantidade: n,
      equipado: false, slot: null, containerId: lugar, observacao: null }];
    return { ok: true, itens: out, quantidade: n };
  }
  return { ok: false, motivo: 'alvo_invalido' };
}

/* As flechas que o PJ carrega, por tipo (em qualquer recipiente): o que o
   seletor do arco oferece na batalha. [{ slug, nome, quantidade, venenoEf }] */
function flechasNoInventario(itens, catalogoBySlug) {
  const por = {};
  (Array.isArray(itens) ? itens : []).forEach((it) => {
    const cat = it && catalogoBySlug && catalogoBySlug[it.slug];
    if (!cat || !ehFlecha(cat) || estaAVenda(it) || !((Number(it.quantidade) || 0) > 0)) return;
    if (!por[it.slug]) {
      // "Flecha Envenenada (Blueta)" → "Blueta": o nome do veneno, para a mesa.
      const venenoNome = (/\(([^)]+)\)/.exec(cat.nome || '') || [])[1] || null;
      por[it.slug] = { slug: it.slug, nome: cat.nome || it.slug, quantidade: 0, venenoEf: venenoEfDoItem(cat), venenoNome,
        // A flecha de pena (30/12/2026): contra que classe de criatura ela bate mais forte.
        contra: cat.contra_tipo || null };
    }
    por[it.slug].quantidade += Number(it.quantidade) || 0;
  });
  // A comum primeiro; as envenenadas depois, pelo nome.
  return Object.values(por).sort((a, b) => (a.venenoEf - b.venenoEf) || a.nome.localeCompare(b.nome, 'pt'));
}

/* ============================== ITENS DO RITUAL (28/09/2026) ==============================
   "Magias do tipo 'Ritual' consomem os itens necessários automaticamente do
    inventário, se o evocador não tiver os itens, ele será avisado." (usuário)

   O texto do catálogo é "Vela (7), Hidromel (1), Sangue Demoníaco (1)". Duas
   variações existem: alternativa ("Quartzo (1) ou Safira (1)" — basta uma) e
   quantidade "(Variável)", que vale 1 (o Mestre decide o resto na mesa).
   O item casa pelo NOME do catálogo, sem acento e sem caixa. */
const normRitual = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
function itensDoRitual(texto) {
  return String(texto || '').split(',').map((parte) => parte.trim()).filter(Boolean).map((parte) => ({
    opcoes: parte.split(/\s+ou\s+/i).map((op) => {
      const m = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(op.trim());
      const nome = (m ? m[1] : op).trim();
      const n = m ? parseInt(m[2], 10) : NaN;
      return { nome, qtd: Number.isFinite(n) && n > 0 ? n : 1 };
    }).filter((op) => op.nome),
  })).filter((g) => g.opcoes.length);
}
// Quantas unidades do item de nome `nome` o inventário tem, e em quais slugs.
function contarPorNome(itens, nome, catalogoBySlug) {
  const alvo = normRitual(nome);
  let total = 0;
  const slugs = new Set();
  (Array.isArray(itens) ? itens : []).forEach((it) => {
    const cat = it && catalogoBySlug && catalogoBySlug[it.slug];
    if (!cat || normRitual(cat.nome) !== alvo || it.equipado || it.vestido || estaAVenda(it)) return;
    total += Number(it.quantidade) || 0;
    slugs.add(it.slug);
  });
  return { total, slugs: [...slugs] };
}
/* Confere o ritual contra o inventário. Para cada grupo, escolhe a primeira
   alternativa que o PJ tem na quantidade pedida. Devolve
   { ok, faltam: [{ nome, precisa, tem }], gastos: [{ nome, qtd, slugs }] }. */
/* Baixa `qtd` das pilhas usáveis de `slugs` (pura) — a mesma regra de
   consumirItensDoRitual. Pilha zerada sai. */
function _baixarDoRitual(lista, slugs, qtd) {
  let resta = qtd;
  return lista.map((it) => {
    if (resta <= 0 || !it || !slugs.includes(it.slug) || it.equipado || it.vestido || estaAVenda(it)) return it;
    const q = Number(it.quantidade) || 0;
    const baixa = Math.min(q, resta);
    resta -= baixa;
    return { ...it, quantidade: q - baixa };
  }).filter((it) => !it || !slugs.includes(it.slug) || (Number(it.quantidade) || 0) > 0);
}
/* CADA UNIDADE CONTA UMA VEZ (14/11/2026, auditoria item 45). Cada grupo era
   conferido contra o estoque INTEIRO: "Erva (2)" e "Erva ou Raiz (1)" com duas
   ervas passavam os dois, e na baixa o segundo não achava nada — o ritual saía
   pagando menos. Agora a conferência simula a baixa numa cópia, grupo a grupo,
   na mesma ordem em que consumirItensDoRitual vai gastar. */
function conferirItensDoRitual(texto, itens, catalogoBySlug) {
  const faltam = [];
  const gastos = [];
  let restante = Array.isArray(itens) ? itens : [];
  itensDoRitual(texto).forEach((g) => {
    const achada = g.opcoes.map((op) => ({ op, c: contarPorNome(restante, op.nome, catalogoBySlug) }))
      .find(({ op, c }) => c.total >= op.qtd);
    if (achada) {
      gastos.push({ nome: achada.op.nome, qtd: achada.op.qtd, slugs: achada.c.slugs });
      restante = _baixarDoRitual(restante, achada.c.slugs, achada.op.qtd);
      return;
    }
    const op = g.opcoes[0];
    faltam.push({ nome: g.opcoes.map((o) => o.nome).join(' ou '), precisa: op.qtd,
      tem: contarPorNome(restante, op.nome, catalogoBySlug).total });
  });
  return { ok: faltam.length === 0, faltam, gastos };
}
/* Tira do inventário o que o ritual gasta (pura). Só consome se nada falta:
   ritual pela metade não existe. Devolve { ok, itens, faltam }. */
function consumirItensDoRitual(itens, texto, catalogoBySlug) {
  const conf = conferirItensDoRitual(texto, itens, catalogoBySlug);
  if (!conf.ok) return { ok: false, itens, faltam: conf.faltam };
  let out = Array.isArray(itens) ? [...itens] : [];
  conf.gastos.forEach(({ qtd, slugs }) => { out = _baixarDoRitual(out, slugs, qtd); });
  return { ok: true, itens: out, faltam: [] };
}

/* Gasta 1 ação do veneno da arma `instanceId` (pura). Chegou a 0, o veneno
   sai da instância e a arma volta a ser só a arma. */
function gastarAcaoDoVeneno(itens, instanceId) {
  return (Array.isArray(itens) ? itens : []).map((x) => {
    if (!x || x.instanceId !== instanceId || !x.veneno) return x;
    const acoes = (Number(x.veneno.acoes) || 0) - 1;
    if (acoes > 0) return { ...x, veneno: { ...x.veneno, acoes } };
    const { veneno, ...semVeneno } = x;
    return semVeneno;
  });
}

/* ============================== Item novo no inventário (25/09/2026) ==============================
   O inventário inteiro depois de receber `qtd` de `slug`: soma numa pilha
   SOLTA igual (fora de recipiente, slot, equipado e vestido) ou cria a
   instância — a mesma regra do preparar animal e do preparar carne. Nasceu
   para o saque da batalha, que grava no PJ de fora do InventarioList.
   Preserva o resto do jsonb (moedas etc.). */
/* `extra` (06/12/2026): campos da instância nova — o imóvel nasce com a
   `cidade` que o Mestre escolheu. Com `extra` não há pilha: cada unidade é
   uma instância (duas casas não viram "Casa ×2" num endereço só). */
function adicionarAoInventario(inventario, slug, qtd, novoId, extra) {
  const inv = inventario || {};
  const itens = Array.isArray(inv.itens) ? inv.itens : [];
  const n = Math.max(1, Math.trunc(Number(qtd) || 1));
  if (extra && typeof extra === 'object') {
    const novos = Array.from({ length: n }, () => ({
      instanceId: (novoId || novoInstanceId)(), slug, quantidade: 1,
      equipado: false, slot: null, containerId: null, observacao: null, ...extra,
    }));
    return { ...inv, itens: [...itens, ...novos] };
  }
  /* A PILHA LIVRE E COMUM (14/11/2026, auditoria item 33). Somava em qualquer
     pilha solta do slug — inclusive a À VENDA (o saque entrava no anúncio da
     loja) e a que está no LOMBO do animal (o item novo ia para o bicho). É a
     regra dos itens 12/13 e, desde a revisão do mesmo dia, também a da RPC
     saquear_criatura (scripts/sql/saque-so-na-pilha-comum-2026-11-14.sql): só
     soma na pilha da mochila do dono, sem estado próprio (gasta, untada,
     consagrada, com nome). */
  const pilha = itens.find((x) => x && x.slug === slug && !x.containerId && !x.slot && !x.equipado && !x.vestido
    && !estaAVenda(x) && !x.animal_id && !x.montado
    && !x.apelido && !x.fabricado && x.usos == null && !x.quebrada && x.res == null && !x.veneno && !x.bonus && !x.contra);
  if (pilha) {
    return { ...inv, itens: itens.map((x) => (x === pilha ? { ...x, quantidade: (Number(x.quantidade) || 0) + n } : x)) };
  }
  return { ...inv, itens: [...itens, {
    instanceId: (novoId || novoInstanceId)(), slug, quantidade: n,
    equipado: false, slot: null, containerId: null, observacao: null,
  }] };
}

/* ============================== Busca de item (24/09/2026) ==============================
   "A barra de pesquisa de item deve buscar a descrição também." Uma regra
   para todas as buscas de item (bestiário, itens de campanha, inventário,
   loja, estoque da loja), a mesma que o catálogo da tela da história já
   usava: sem acento e sem caixa, e cada palavra digitada precisa aparecer no
   nome OU na descrição. `reserva` é o texto quando não há catálogo (slug). */
const _semAcento = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
function itemCasaBusca(cat, busca, reserva) {
  const termos = _semAcento(busca).split(/\s+/).filter(Boolean);
  if (termos.length === 0) return true;
  const texto = _semAcento(cat ? `${cat.nome || ''} ${cat.descricao || ''}` : reserva);
  return termos.every((t) => texto.includes(t));
}

/* ============================== Preparar carne (24/09/2026) ==============================
   "Os itens Carne, Carne Celestial, etc. devem ter um botão para os
    personagens prepararem o alimento." 1 carne vira Ração, 2 viram Refeição,
   3 viram Banquete. As carnes especiais seguem as MESMAS quantidades, mas cada
   uma tem os pratos próprios (scripts/sql/refeicoes-especiais-2026-09-24.sql). */
const RECEITAS_CARNE = {
  carne:           ['racao',           'refeicao',           'banquete'],
  carne_celestial: ['racao_sagrada',   'refeicao_sagrada',   'banquete_sagrado'],
  carne_demoniaca: ['racao_profana',   'refeicao_profana',   'banquete_profano'],
  carne_draconica: ['racao_elemental', 'refeicao_elemental', 'banquete_elemental'],
  carne_mistica:   ['racao_magica',    'refeicao_magica',    'banquete_magico'],
};

// [{ resultado: slug, custo: carnes }] — vazio para o que não é carne.
function receitasDaCarne(slug) {
  const pratos = RECEITAS_CARNE[slug];
  return pratos ? pratos.map((resultado, i) => ({ resultado, custo: i + 1 })) : [];
}

// Quantas unidades daquela carne o personagem tem, somando todas as pilhas.
function carneDisponivel(itens, slug) {
  return (itens || []).reduce((s, it) => s + (it && it.slug === slug && !estaAVenda(it) ? (Number(it.quantidade) || 0) : 0), 0);
}

/* A lista de itens depois de preparar \`resultado\` a partir da pilha clicada.
   Gasta primeiro a pilha clicada, completa com as outras pilhas da mesma
   carne, e acumula o prato numa pilha igual solta na bolsa (mesma regra do
   preparar animal). Devolve null quando não dá: carne insuficiente ou prato
   que não é receita daquela carne. */
/* O TESTE DE ALQUIMIA (03/12/2026, usuário: "Preparar uma ração, alimento,
   etc, precisa de um teste de 'alquimia'"). Com `opts.falhou`, a carne é
   gasta e o prato não sai — a mesma regra do Fabricar (decisão do usuário em
   06/10/2026: o custo é da tentativa, não do sucesso). */
const HABILIDADE_DO_PREPARO = 'alquimia';
function prepararCarne(itens, instanceId, resultado, novoId, opts = {}) {
  const lista = itens || [];
  const clicado = lista.find((x) => x.instanceId === instanceId);
  /* À venda é intocável (14/11/2026, auditoria item 35): a carne anunciada
     não se prepara, nem completa o custo, nem recebe o prato. */
  if (!clicado || estaAVenda(clicado)) return null;
  const receita = receitasDaCarne(clicado.slug).find((r) => r.resultado === resultado);
  if (!receita || carneDisponivel(lista, clicado.slug) < receita.custo) return null;

  let falta = receita.custo;
  const ordem = [clicado, ...lista.filter((x) => x !== clicado && x.slug === clicado.slug && !estaAVenda(x))];
  const gasto = new Map();
  ordem.forEach((x) => {
    if (falta <= 0) return;
    const tira = Math.min(falta, Number(x.quantidade) || 0);
    gasto.set(x.instanceId, tira);
    falta -= tira;
  });
  const restantes = lista
    .map((x) => (gasto.has(x.instanceId) ? { ...x, quantidade: x.quantidade - gasto.get(x.instanceId) } : x))
    .filter((x) => x.quantidade > 0);
  if (opts && opts.falhou) return restantes;

  const pilha = restantes.find((x) => x.slug === resultado && !x.containerId && !x.slot && !x.equipado && !x.vestido
    && !estaAVenda(x) && !x.animal_id);
  if (pilha) {
    return restantes.map((x) => (x === pilha ? { ...x, quantidade: x.quantidade + 1 } : x));
  }
  return [...restantes, {
    instanceId: (novoId || novoInstanceId)(), slug: resultado, quantidade: 1,
    equipado: false, slot: null, containerId: null, observacao: null,
  }];
}

/* ============================== A carne apodrece (27/12/2026) ==============================
   Usuário: 'O item tipo "Carne" apodrece em 24 horas, caso não seja preparado
   ou se transformado em outro tipo de item. Virando carne podre.'

   As carnes são as de RECEITAS_CARNE (as que se preparam). Cada pilha leva
   `frescor`: as horas de relógio que ainda aguenta; sem o campo, são as 24
   inteiras — a carne que já estava nas bolsas começa a contar de agora. O
   relógio da mesa desconta (10-shell, junto do desgaste dos animais) e, no
   zero, a pilha vira Carne Podre no mesmo lugar, com a mesma quantidade. O
   prato pronto (ração, refeição, banquete) é outro item e não apodrece.

   À venda é intocável (como no preparo): trocar o item de um anúncio aberto
   deixaria a loja vendendo o que não está mais lá.

   Mesmo contrato do desgaste dos animais: aceita a lista ou o `{ itens }` do
   alterarInventario, e devolve o MESMO objeto quando nada muda (nada é
   gravado). */
const HORAS_DA_CARNE = 24;
const CARNE_PODRE = 'carne_podre';
/* OS SANGUES TAMBÉM (27/12/2026, usuário: 'Os itens tipo "sangue" também são
   perecíveis, sangue comum 12 horas, sangue titânico 48 horas, os demais 24
   horas, depois desse tempo todos viram sangue podre'). A tabela dos
   perecíveis: quantas horas cada um aguenta e no que vira. O Sangue Podre e
   a Carne Podre são o fim da linha e não estão aqui. Perecível novo entra
   nesta tabela e ganha o relógio e a barra sem mais nada. */
const SANGUE_PODRE = 'sangue_podre';
const PERECIVEIS = {
  ...Object.fromEntries(Object.keys(RECEITAS_CARNE).map((s) => [s, { horas: HORAS_DA_CARNE, vira: CARNE_PODRE }])),
  sangue_animal:    { horas: 12, vira: SANGUE_PODRE },   // Sangue (comum)
  sangue_draconico: { horas: 48, vira: SANGUE_PODRE },   // Sangue Titânico
  sangue_celestial: { horas: 24, vira: SANGUE_PODRE },   // Sangue Sagrado
  sangue_demoniaco: { horas: 24, vira: SANGUE_PODRE },   // Sangue Profano
  sangue_mistico:   { horas: 24, vira: SANGUE_PODRE },   // Sangue Arcano
};
function regraDoPerecivel(it) {
  return (it && Object.prototype.hasOwnProperty.call(PERECIVEIS, it.slug)) ? PERECIVEIS[it.slug] : null;
}
function ehCarneFresca(it) {
  return !!(it && Object.prototype.hasOwnProperty.call(RECEITAS_CARNE, it.slug));
}
// Horas que a pilha ainda aguenta; null para o que não perece. (O nome é da
// primeira versão, só de carne; vale para todo perecível.)
function frescorDaCarne(it) {
  const regra = regraDoPerecivel(it);
  if (!regra) return null;
  const f = Number(it.frescor);
  return Number.isFinite(f) && it.frescor != null ? Math.max(0, Math.min(regra.horas, f)) : regra.horas;
}
/* O PERECÍVEL NA TELA (27/12/2026, usuário: 'O "apodrece em 24h" sai, e vira
   uma barra vermelha no rodapé da imagem. Todos os itens perecíveis terão
   essa funcionalidade'). Uma porta só para a barra: quanto resta e de
   quanto. Hoje os perecíveis são as carnes; o que vier a perecer entra aqui
   e ganha a barra sem tocar na tela. */
function validadeDoItem(it) {
  const resta = frescorDaCarne(it);
  if (resta == null) return null;
  const total = regraDoPerecivel(it).horas;
  return { resta, total, fracao: resta / total };
}
function comCarneApodrecendo(inv, horas) {
  if (!Array.isArray(inv)) {
    if (!inv || typeof inv !== 'object' || !Array.isArray(inv.itens)) return inv;
    const itens = comCarneApodrecendo(inv.itens, horas);
    return itens === inv.itens ? inv : { ...inv, itens };
  }
  const n = Math.max(0, Math.trunc(Number(horas) || 0));
  if (!n) return inv;
  let mudou = false;
  const out = inv.map((it) => {
    const regra = regraDoPerecivel(it);
    if (!regra || estaAVenda(it)) return it;
    mudou = true;
    const resta = frescorDaCarne(it) - n;
    if (resta > 0) return { ...it, frescor: resta };
    const { frescor: _f, ...podre } = it;
    return { ...podre, slug: regra.vira };
  });
  return mudou ? out : inv;
}

/* tiposAceitos — os grupos que um recipiente aceita (itens.tipo_item). Desde
   27/09/2026 pode ser mais de um, separados por vírgula ("Consumíveis,
   Moedas"). Lista vazia = aceita qualquer grupo. */
function tiposAceitos(containerCat) {
  return String((containerCat && containerCat.tipo_item) || '')
    .split(',').map((t) => t.trim()).filter(Boolean);
}
Object.assign(window, { tiposAceitos });

/* ── AS BARRAS DO ANIMAL (06/10/2026) ──────────────────────────────────────
   O animal é um item: o estado dele mora na INSTÂNCIA do inventário, com as
   MESMAS chaves do estado_atual do personagem — `condicoes` com nutricao,
   hidratacao, animo, vitalidade e termorregulacao.

   Esta função mora AQUI, e não com o resto do animal, por uma razão de ordem
   de carga: quem a precisa são os dois lados — vitalidadeDoAnimal (a barra,
   07-inventario) e deltasAtributosDoAnimal (o efeito dela no atributo,
   01-core/animal-condicao.jsx) —, e inventario-helpers é o único módulo que
   carrega antes dos dois. Duas cópias dela seriam duas réguas: a barra
   mostrando um número e o desconto no atributo usando outro.

   Frio e Calor são os DOIS LADOS da termorregulação, exatamente como na ficha
   do personagem (barrasDeCondicao, 01-core/game-data.jsx): −60 é 60 de Frio e
   0 de Calor. A criatura não tem Vício, Sanidade nem Reputação — essas três
   são de quem tem biografia. */
function barrasDoAnimal(condicoes) {
  const c = condicoes || {};
  const t = Number(c.termorregulacao) || 0;
  const n100 = (v) => {
    const x = Number(v);
    return Number.isFinite(x) ? Math.max(0, Math.min(100, x)) : 0;
  };
  return {
    vitalidade: n100(c.vitalidade),
    animo: n100(c.animo),
    hidratacao: n100(c.hidratacao),
    nutricao: n100(c.nutricao),
    frio: n100(-t),
    calor: n100(t),
  };
}
Object.assign(window, { barrasDoAnimal });

Object.assign(window, { protecoesDoItem, protecoesVestidas, condicoesComDelta, desfazerEfeitosItem });
Object.assign(window, {
  itemCasaBusca, adicionarAoInventario,
  PORTE_RECIPIENTE, PORTES_RECIPIENTE, porteDoRecipiente, casasDoRecipiente,
  RECEITAS_CARNE, receitasDaCarne, carneDisponivel, prepararCarne, HABILIDADE_DO_PREPARO,
  HORAS_DA_CARNE, CARNE_PODRE, SANGUE_PODRE, PERECIVEIS, regraDoPerecivel, ehCarneFresca, frescorDaCarne, validadeDoItem, comCarneApodrecendo,
  estaAVenda, itensLivres,
  ehFlecha, ehArco, ehVenenoDeArma, venenoEfDoItem, armaAceitaVeneno, venenoDaArma, nomeComVeneno,
  envenenarNoInventario, flechasNoInventario, gastarAcaoDoVeneno, FLECHA_DO_VENENO, VENENO_ACOES_ARMA,
  itensDoRitual, conferirItensDoRitual, consumirItensDoRitual,
  MOEDA_FATOR, MOEDA_ORDEM, moedasToLatao, latoesToMoedas, precoPorExtenso, ajudaDoPreco,
  fetchTabelaPaginada, fetchCatalogoCompleto, SLOT_LABELS, normalizaRaca, getMaosRequeridas, catalogoEhMagico,
  REGIOES_EQUIP, SLOT_CANONICO, slotCanonico, moverParaSaque, trocarSaqueRapido, quantidadeDe,
  getSlotsState, liberarMaosPara, quantosCabemNosRecipientes, novoInstanceId, ehContainer, recipienteCabeEm, capacidadeContainer,
  GRUPO_PROPRIEDADE, ehPropriedade, cidadeDaPropriedade, mesmaCidade, acessoAPropriedade,
  podeMoverParaContainer, pecaNoCorpo, calcArmadura, AJUSTE_KEY, gerarAtaques,
  BONUS_ITEM_VALORES, bonusDoItem, itemEhMagico, nivelDoBrilhoMagico, destinoBonusItem, passoBonusItem, absorcaoDaPeca,
  AJUSTE_POR_GRAU, ajusteDeFabrica, defesaDaPeca, nomeDaPecaFabricada,
  patchDeEstado, patchDeEstadoComRemocoes, mesclarEstado, gravarEstadoAtual, invalidarCatalogo,
  LOJA_EDICAO_TTL_MS, lojaEmEdicao,
  calcResistenciaArmadura, resistenciaDeCriatura, FATOR_RESISTENCIA_CRIATURA,
  pecasDeArmadura, distribuirResistencia, inventarioComDesgaste,
  resistenciaDaPeca, pecaQuebrada, pecaQueAbsorve, durabilidadeDaPeca, comResistencia, BONUS_CONJUNTO, BONUS_CONJUNTO_MAGICO, BONUS_CONJUNTO_DO_NOME, pocosDoConjunto, ehKitDeArmadura, pecasDosConjuntos,
  bonusDeConjunto, pecasDoKit, desmontarKit,
  restricaoDaHabilidade, classeDaArmaduraVestida, passosDaArmaduraNaHabilidade, CLASSE_ARMADURA_NOME,
  ARMADURA_SEM_PENALIDADE, profissaoIgnoraArmadura, classeDaArmaduraQuePesa,
  bloqueioDaHabilidade, textoDaRestricao,
  EFEITO_CONDICAO_MAP, parseEfeito, efeitosDoItem, aplicarDeltaCondicao,
  EFEITOS_EDITAVEIS, NOME_DO_LADO_BOM, NOME_DO_LADO_MAU, efeitoParaMostrar, efeitosEmNumeros, efeitosParaTexto, efeitosCabemNaGrade,
  PROTECOES_EDITAVEIS, protecoesEmNumeros,
  aplicarEfeitosItem, aplicarEfeitosNaFicha,
});