/* ============================================================
   FÓRMULAS DERIVADAS DE CRIATURA
   ============================================================
   Puras — sem React, banco ou catálogo carregado por conta própria — pra
   serem testáveis sem renderizar nada, e pra que o editor de catálogo e o
   recálculo em lote usem a MESMA conta.

   REFORMA DE 14/09/2026 (usuário). "Os campos Ataque, Energia Física, Energia
   Heroica, Tipo de Armadura, Absorção, Defesa, Velocidade, L, M, P e Dano 100%
   são calculados automaticamente com base nas informações inseridas. Por isso
   deve ser possível equipar a criatura com armas e armaduras."

     EF = 2·√Peso + Físico            (arredondado pra cima: a coluna é inteira)
     EH = (12 + Aura) × Estágio
     RF = Estágio + Físico
     RM = Estágio + Aura
     VB = ⌊11 × altura⌋ + Agilidade        (29/11/2026, a do personagem; ver velocidade)

   E o que vem do EQUIPAMENTO segue a conta do PERSONAGEM (decisão do usuário):
     • Absorção = soma da absorção das peças equipadas;
     • Defesa   = soma da defesa das peças + Agilidade;
     • Tipo     = o do peitoral (slot 'peito' ou 'dorso'); sem peitoral, Leve;
     • Ataque   = a primeira arma equipada (sem limite de armas desde 15/09/2026);
     • L/M/P    = dano_l/m/p da arma + o atributo de ajuste dela × 2 + o ESTÁGIO
                  (o "nível no grupo de armas" da criatura — ver abaixo);
     • Dano 100% = dano da arma + Força.
   Sem arma não há ataque: as armas NATURAIS (Presas, Garras…) entram no
   catálogo de itens e são equipadas como qualquer outra — antes eram uma
   tabela fechada de offsets (ataques-criatura.jsx) que não sai mais daqui.

   ESTÁGIO NO L/M/P (06/11/2026, usuário: "O mesmo cálculo dos personagens").
   O personagem soma à coluna o nível no grupo de armas da arma; a criatura
   não compra grupo, e o nível dela é o ESTÁGIO (decisão do usuário, mesma
   data). É o que o cadastro original já fazia antes de 14/09 (L = coluna do
   ataque + estágio + agilidade, ver ataques-criatura.jsx). Sem isto a
   criatura atacava na coluna −7 contra qualquer personagem de armadura — a
   simulação de 06/11 mostrou 30% dos golpes dela em Falha Crítica.

   O que saiu: a EH por coletivo (Grupo Grande 10…Solitário 21), a couraça
   natural pelo Físico (absorção Físico×5, defesa Agilidade+8), a velocidade
   (Agilidade+Estágio)×Percepção e o dano por faixa de peso.
   ============================================================ */

/* Cada ponto do atributo de ajuste vale DUAS colunas, como no personagem
   (COLUNAS_POR_PONTO_DE_AJUSTE, 01-core). 07/11/2026, usuário: "Faça o
   atributo x2 para a criatura também". */
const COLUNAS_POR_PONTO_CRIATURA = 2;
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const teto = (v) => Math.ceil(v - 1e-9) || 0;   // margem contra ruído de ponto flutuante; `|| 0` normaliza -0

// EF = ROUNDUP(2·√peso + Físico) + Estágio — o adicional do estágio desde
// 29/11/2026 (usuário: "A EF de todos os personagens e criaturas vai ter um
// adicional igual ao estágio"); o personagem soma o mesmo (calcularFicha).
/* O dano da arma com a Força, a mesma conta do personagem (03/12/2026 —
   danoDaArmaComForca, 01-core/game-data.jsx): dano × (1 + Força ÷ 6). */
function danoComForcaCri(dano, forca) {
  const f = (typeof danoDaArmaComForca === 'function' ? danoDaArmaComForca
    : (typeof window !== 'undefined' && window.danoDaArmaComForca)) || null;
  if (f) return f(dano, forca);
  return Math.max(0, Math.round((Number(dano) || 0) * (1 + (Number(forca) || 0) / 6)));
}
function energiaFisica({ peso, fisico, estagio } = {}) {
  return teto(2 * Math.sqrt(Math.max(0, num(peso))) + num(fisico)) + Math.max(0, num(estagio));
}

// EH = (12 + Aura) × Estágio
const EH_BASE = 12;
function energiaHeroica({ aura, estagio } = {}) {
  return teto((EH_BASE + num(aura)) * num(estagio));
}

// RF = Estágio + Físico · RM = Estágio + Aura. Sem piso aqui: o piso 0 de
// combate é do motor (resistenciasBase, 01-core/game-data.jsx), que usa a
// mesma conta. Não há coluna no banco — o editor só mostra.
function resistenciaFisica({ estagio, fisico } = {}) { return num(estagio) + num(fisico); }
function resistenciaMagica({ estagio, aura } = {}) { return num(estagio) + num(aura); }

/* VB = 15 + 3 × Agilidade + Físico + ⌊Estágio / 3⌋, com piso 0.
   Reforma de 08/11/2026 (usuário: "a velocidade dos personagens e das
   criaturas está com uma diferença muito grande"). A conta antiga,
   (Físico + Agilidade) × Estágio, MULTIPLICAVA pelo estágio, enquanto a do
   personagem (⌊11 × altura⌋ + Agilidade) não muda com ele e fica em 14–27.
   Resultado: no estágio 1 a mediana era 1 (Goblin 0, Zumbi −4) e do estágio
   22 em diante 220–480 — o Dragão Ancião andava 120 casas num campo de 60×44,
   e 41% do catálogo tinha ação extra. Agora a mediana fica em ~24, a
   Agilidade pesa mais que o Físico (lobo e cavalo rápidos, zumbi lento) e o
   estágio só soma 1 a cada 3. A altura NÃO entra, ao contrário do
   personagem: bicho pequeno não é lento (o lobo de 0,55 m teria 10). */
/* A MESMA CONTA DO PERSONAGEM (29/11/2026, usuário: "Faça com que criatura e
   personagem tenham cálculo de velocidade igual" — escolhida a do personagem).
   VB = ⌊11 × altura⌋ + Agilidade, piso 0 — calcularFicha, 01-core/game-data.
   A altura volta a contar, e com ela o que a nota de 08/11 previa: bicho
   pequeno fica lento. Criatura sem altura no catálogo usa ALTURA_PADRAO
   (a do humano). VB_BASE_CRIATURA segue exportado só por compatibilidade. */
const VB_BASE_CRIATURA = 15;
const ALTURA_PADRAO_CRIATURA = 1.7;
function velocidade({ altura, agilidade } = {}) {
  const h = num(altura) > 0 ? num(altura) : ALTURA_PADRAO_CRIATURA;
  return Math.max(0, Math.floor(h * 11) + num(agilidade));
}

// Tiers 25/50/75% — mesma regra de arredondamento pra cima do Arsenal da Ficha.
function tiersDeDano(d100) {
  const d = Math.max(0, num(d100));
  return { d25: Math.ceil(d / 4), d50: Math.ceil(d / 2), d75: Math.ceil((3 * d) / 4) };
}

/* ── EQUIPAMENTO ──────────────────────────────────────────────────────
   `criaturas.equipamento` (jsonb) é uma lista de { slug, slot }:
     slot 'arma'              arma (itens do grupo Armas) — SEM LIMITE
     slot 'escudo'            escudo (item de mão que não é arma) — um só
     slot = itens.slot_equip  peça de armadura (cabeca, peito, pernas, pes,
                              ombros, bracos) — uma por slot

   15/09/2026 (usuário): "Para as criaturas, não haverá limitação de
   equipamentos de ataque." Até aqui arma e escudo disputavam duas mãos
   (mao_d/mao_e) como no personagem; criatura não tem mão — a Hydra morde com
   todas as cabeças. Equipamento gravado antes, em mao_d/mao_e, continua
   valendo: a ordem dos ataques é mão direita, mão esquerda, e depois as
   armas na ordem em que foram equipadas. */
const MAOS = ['mao_d', 'mao_e'];
const SLOTS_DE_ARMA = ['mao_d', 'mao_e', 'arma'];
const AJUSTE_ATRIBUTO = { FOR: 'forca', AGI: 'agilidade', PER: 'percepcao', AUR: 'aura', FIS: 'fisico', CAR: 'carisma' };

function listaEquipamento(equipamento) {
  return (Array.isArray(equipamento) ? equipamento : []).filter((e) => e && e.slug);
}

const ehArma = (cat) => !!cat && cat.grupo === 'Armas';
const ehEscudo = (cat) => !!cat && !ehArma(cat) && cat.slot_equip === 'maos';
/* O que o campo Armadura aceita (29/11/2026, usuário: "Anel, Amuleto, Roupas,
   não são armaduras. Armadura é tudo aquilo que tem defesa e absorção."): peça
   com lugar no corpo e Defesa ou Absorção — o escudo entra —, ou o kit. Anel,
   amuleto e roupa, sem nenhuma das duas, são Pertences. */
const ehPecaDeVestir = (cat) => !!cat && !ehArma(cat)
  && (ehKitArmadura(cat) || (!!cat.slot_equip && (num(cat.defesa) > 0 || num(cat.absorcao) > 0)));

/* ── ATAQUE, VESTIDO E MOCHILA (25/09/2026) ─────────────────────────────
   "Adicione um novo campo abaixo de equipamento, que vai se chamar Ataque,
    para englobar as armas de ataque. E em Equipamento ficará apenas os demais
    itens que a criatura possui (inclusive itens comuns disponíveis no
    catálogo)." (usuário)

   Continua tudo em criaturas.equipamento — o banco e as criaturas antigas não
   mudam. A lista ganha um terceiro tipo de entrada:
     { slug, slot: 'mochila', qtd }   item carregado, com quantidade
   A mochila NÃO entra em conta nenhuma: não soma absorção nem defesa e não
   vira ataque. É o que a criatura carrega — e o que se saqueia dela. */
const SLOT_MOCHILA = 'mochila';
/* O KIT DE ARMADURA SE VESTE (08/11/2026). Usuário: "Eu acabei de colocar o
   kit de armadura completa na criatura Nenrode, porque ele está aparecendo
   sem defesa e sem absorção?" O kit (grupo Armaduras, com `conjunto` e sem
   slot_equip) não tem lugar no corpo, então caía na mochila — que não entra
   na conta. No personagem ele se desmonta nas peças (desmontarKit); na
   criatura, escolher o kit veste as peças dele, cada uma no seu lugar.
   SLOT_KIT é só o sinal de slotParaPeca para o editor: nunca é gravado. */
const SLOT_KIT = 'kit';
function ehKitArmadura(cat) {
  return !!(cat && cat.conjunto && cat.grupo === 'Armaduras' && !cat.slot_equip);
}
/* Veste as peças do kit: lugar livre → corpo; ocupado → mochila (a mesma
   regra do campo de itens). Devolve uma lista nova. */
function vestirKit(equipamento, kit, catalogoBySlug) {
  const cats = catalogoBySlug || {};
  if (!ehKitArmadura(kit)) return listaEquipamento(equipamento);
  const pecas = Object.values(cats).filter((c) => c && c.conjunto === kit.conjunto
    && c.slug !== kit.slug && !ehKitArmadura(c));
  return pecas.reduce((acc, c) => {
    // Lugar ocupado (ou sem lugar): a peça vai para a mochila.
    const r = slotParaPeca(c, acc, cats);
    if (!r.slot) return guardarNaMochila(acc, c.slug, 1);
    return r.slot === SLOT_MOCHILA ? guardarNaMochila(acc, c.slug, 1) : [...acc, { slug: c.slug, slot: r.slot }];
  }, listaEquipamento(equipamento));
}

function partesDoEquipamento(equipamento, catalogoBySlug) {
  const cats = catalogoBySlug || {};
  const out = { ataque: [], vestido: [], mochila: [] };
  listaEquipamento(equipamento).forEach((e) => {
    if (e.slot === SLOT_MOCHILA) out.mochila.push(e);
    else if (SLOTS_DE_ARMA.includes(e.slot) && ehArma(cats[e.slug])) out.ataque.push(e);
    else out.vestido.push(e);
  });
  return out;
}

// Soma na pilha da mochila, ou cria. Devolve uma lista nova. `dentro`
// (09/12/2026) é o recipiente da pilha: só soma na pilha do MESMO recipiente,
// e nunca num recipiente (cada um é uma entrada, com o seu conteúdo).
function guardarNaMochila(equipamento, slug, qtd, dentro = null) {
  const lista = listaEquipamento(equipamento);
  const n = Math.max(1, Math.trunc(Number(qtd) || 1));
  const i = lista.findIndex((e) => e.slot === SLOT_MOCHILA && e.slug === slug
    && !e.recipiente && (e.dentro || null) === (dentro || null));
  if (i < 0) return [...lista, dentro ? { slug, slot: SLOT_MOCHILA, qtd: n, dentro } : { slug, slot: SLOT_MOCHILA, qtd: n }];
  return lista.map((e, k) => (k === i ? { ...e, qtd: (Number(e.qtd) || 1) + n } : e));
}

/* ── OS PERTENCES DENTRO DE RECIPIENTES (09/12/2026) ─────────────────────────
   Usuário: "Os itens das criaturas, em pertences, não devem ficar soltos.
   Devem ficar dentro de recipientes, sejam para sólidos ou para líquidos."
   E, perguntado, decidiu: as PARTES DO CORPO ficam fora — são o que se tira
   do corpo morto, não o que a criatura carrega.

   Na lista de criaturas.equipamento:
     { slug, slot: 'mochila', qtd: 1, recipiente: 'r1' }  o recipiente
     { slug, slot: 'mochila', qtd, dentro: 'r1' }          o que está nele
   O recipiente tem um identificador próprio porque dois do mesmo item (dois
   odres) guardam coisas diferentes. Saque e batalha seguem lendo slug e qtd;
   `recipiente` e `dentro` são só do editor.

   As regras do recipiente são as do inventário do personagem (loja.jsx,
   recipientesCompativeis): sólido com sólido, líquido com líquido; o
   `tipo_item` restringe o grupo (a algibeira só aceita moedas e minerais); e
   o de líquido guarda um líquido só. */
/* As partes do corpo são a matéria-prima do saque de 06/10/2026
   (scripts/sql/saque-por-tipo-e-materias-primas-2026-10-06.sql): carne,
   sangue, couro, pelo, pena, marfim, osso e óleo em todas as variantes do
   tipo (_animal, _draconico, _celestial…), e as essências dos elementais. */
/* Ovo, secreção e o mineral do plano entraram em 31/12/2026, com a revisão
   do saque (scripts/criaturas/saque-e-habitat-2026-12-31.cjs). */
const PARTE_DO_CORPO_RE = /^(carne|sangue|couro|pelo|pena|marfim|osso|oleo|ovo|secrecao)(_|$)/;
const ESSENCIAS_ELEMENTAIS = ['fogo_vivo', 'karma_liquido', 'energia_cinetica', 'po_de_diamante',
  'ignivar', 'nautilium', 'aerilium', 'gravornita', 'inferium', 'luminar', 'arcanitro'];
function ehParteDoCorpo(slug) {
  const s = String(slug || '');
  return PARTE_DO_CORPO_RE.test(s) || ESSENCIAS_ELEMENTAIS.includes(s);
}
const ehRecipiente = (cat) => !!cat && Number(cat.armazena) > 0;
const tipoSL = (cat) => (cat && cat.tipo === 'L' ? 'L' : 'S');
const conteudoDo = (lista, id) => lista.filter((e) => e.dentro && e.dentro === id);
function recipienteAceita(contCat, itemCat, conteudo) {
  if (!ehRecipiente(contCat) || !itemCat) return false;
  if (tipoSL(contCat) !== tipoSL(itemCat)) return false;
  const aceitos = String(contCat.tipo_item || '').split(',').map((t) => t.trim()).filter(Boolean);
  if (aceitos.length && !aceitos.includes(itemCat.grupo)) return false;
  if (tipoSL(contCat) === 'L' && conteudo.some((e) => e.slug !== itemCat.slug)) return false;
  return true;
}
/* O recipiente onde o item entra: o que já tem a pilha dele; depois o que
   tem espaço; por fim o primeiro que aceita (a criatura não é barrada pela
   capacidade — o Mestre põe outro recipiente se quiser). null = nenhum. */
function recipienteParaPertence(equipamento, itemCat, catalogoBySlug) {
  const lista = listaEquipamento(equipamento);
  const cats = catalogoBySlug || {};
  const aceitam = lista.filter((e) => e.recipiente
    && recipienteAceita(cats[e.slug], itemCat, conteudoDo(lista, e.recipiente)));
  if (!aceitam.length) return null;
  const comPilha = aceitam.find((e) => conteudoDo(lista, e.recipiente).some((c) => c.slug === itemCat.slug));
  if (comPilha) return comPilha.recipiente;
  const ocupa = (x) => (Number(cats[x.slug] && cats[x.slug].ocupa) || 0) * (Number(x.qtd) || 1);
  const livre = (e) => Number(cats[e.slug].armazena) - conteudoDo(lista, e.recipiente).reduce((t, c) => t + ocupa(c), 0);
  const comEspaco = aceitam.find((e) => livre(e) + 0.0001 >= (Number(itemCat.ocupa) || 0));
  return (comEspaco || aceitam[0]).recipiente;
}
function novoIdRecipiente(lista) {
  const n = lista.reduce((m, e) => Math.max(m, Number(String(e.recipiente || '').replace(/^r/, '')) || 0), 0);
  return 'r' + (n + 1);
}
/* Guarda um pertence: o recipiente entra com identificador próprio; a parte
   do corpo fica solta; o resto vai para um recipiente que o aceite. Sem
   recipiente que aceite, a lista volta igual (o editor já avisou). */
function guardarPertence(equipamento, cat, catalogoBySlug) {
  const lista = listaEquipamento(equipamento);
  if (!cat) return lista;
  if (ehRecipiente(cat)) return [...lista, { slug: cat.slug, slot: SLOT_MOCHILA, qtd: 1, recipiente: novoIdRecipiente(lista) }];
  if (ehParteDoCorpo(cat.slug)) return guardarNaMochila(lista, cat.slug, 1);
  const dentro = recipienteParaPertence(lista, cat, catalogoBySlug);
  return dentro ? guardarNaMochila(lista, cat.slug, 1, dentro) : lista;
}
// Tira uma entrada; tirar o recipiente leva junto o que está dentro dele.
function tirarPertence(equipamento, idx) {
  const lista = listaEquipamento(equipamento);
  const alvo = lista[idx];
  if (!alvo) return lista;
  return lista.filter((e, i) => i !== idx && !(alvo.recipiente && e.dentro === alvo.recipiente));
}

/* O que ainda dá para saquear de uma criatura derrotada (25/09/2026):
   tudo o que ela tem — armas, peças e mochila — JUNTADO POR ITEM (a espada
   empunhada e a de reserva são "2 Espadas"), menos o que já foi tirado
   (`saqueado` = { slug: quantidade }, anotado no participante da batalha).
   Na ordem em que aparecem; item esgotado some. */
/* A CHANCE DE CAIR (30/12/2026, usuário: "Eu quero que as criaturas tenham um
   drop rate de itens, por exemplo. 90% de chance de dropar item x, 25% de
   dropar item y" e "a cada criatura morta, seja sorteado"). Cada entrada do
   equipamento leva `chance` (1..100; ausente = 100, cai sempre). O sorteio é
   por ENTRADA — as 3 flechas caem juntas ou não caem — e sai da própria
   criatura na luta (batalha + instância + posição da entrada): é o mesmo para
   o Mestre, para cada Jogador e para o banco: saquear_criatura refaz a conta
   com este mesmo FNV-1a e recusa o que não caiu
   (scripts/sql/chance-de-saque-2026-12-30.sql, aplicado em 30/12/2026). As
   duas contas têm de andar juntas. */
function chanceDeCair(e) {
  const n = Number(e && e.chance);
  return Number.isFinite(n) && n > 0 && n < 100 ? Math.trunc(n) : 100;
}
function _fnv1a(texto) {
  const bytes = new TextEncoder().encode(String(texto));
  let h = 2166136261;
  for (let i = 0; i < bytes.length; i += 1) { h ^= bytes[i]; h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
function caiuNoSaque(semente, e, idx) {
  const chance = chanceDeCair(e);
  if (chance >= 100 || !semente || semente.batalhaId == null || !semente.instId) return true;
  return _fnv1a(semente.batalhaId + ':' + semente.instId + ':' + idx + ':' + e.slug) % 100 < chance;
}
function saqueDisponivel(equipamento, saqueado, semente) {
  const tirado = saqueado || {};
  const total = new Map();
  (Array.isArray(equipamento) ? equipamento : []).forEach((e, idx) => {
    if (!e || !e.slug || !caiuNoSaque(semente, e, idx)) return;
    const n = e.slot === SLOT_MOCHILA ? Math.max(1, Math.trunc(Number(e.qtd) || 1)) : 1;
    total.set(e.slug, (total.get(e.slug) || 0) + n);
  });
  const out = [];
  total.forEach((n, slug) => {
    const resta = n - (Number(tirado[slug]) || 0);
    if (resta > 0) out.push({ slug, qtd: resta });
  });
  return out;
}

/* Onde a peça entra. Devolve { slot } ou { motivo } quando não cabe.
   `parte` (25/09/2026) diz de qual campo do editor ela vem:
     'ataque'  só arma — o resto é recusado com 'nao_e_arma';
     'itens'   peça vestível vai para o corpo se o lugar estiver livre; peça
               com o lugar ocupado, arma reserva e item comum vão para a
               MOCHILA — nada é recusado, porque carregar não tem limite;
     ausente   a regra de antes (quem chama sem parte não muda). */
function slotParaPeca(cat, equipamento, catalogoBySlug, parte) {
  if (!cat) return { motivo: 'item_desconhecido' };
  if (parte === 'ataque' && !ehArma(cat)) return { motivo: 'nao_e_arma' };
  /* ARMADURA E PERTENCES (29/11/2026): o campo de itens virou dois.
     'armadura' veste — peça com lugar no corpo, escudo ou kit; o resto é
               recusado, e o lugar ocupado também (como o escudo de antes).
     'itens'    são os pertences: tudo vai para a MOCHILA, sem recusa. */
  if (parte === 'armadura') {
    if (ehKitArmadura(cat)) return { slot: SLOT_KIT };
    if (!ehPecaDeVestir(cat)) return { motivo: 'nao_e_armadura' };
    return slotParaPeca(cat, equipamento, catalogoBySlug);
  }
  /* Pertence (09/12/2026): recipiente e parte do corpo entram soltos; o
     resto precisa de um recipiente que o aceite. */
  if (parte === 'itens') {
    if (ehRecipiente(cat) || ehParteDoCorpo(cat.slug)) return { slot: SLOT_MOCHILA };
    return recipienteParaPertence(equipamento, cat, catalogoBySlug) ? { slot: SLOT_MOCHILA } : { motivo: 'sem_recipiente' };
  }
  const lista = listaEquipamento(equipamento);
  // A mesma arma duas vezes seria o mesmo ataque repetido — quase sempre um
  // Enter a mais na busca, não intenção.
  if (ehArma(cat)) {
    return lista.some((e) => e.slug === cat.slug) ? { motivo: 'ja_equipada' } : { slot: 'arma' };
  }
  if (ehEscudo(cat)) {
    const temEscudo = lista.some((e) => e.slot === 'escudo'
      || (MAOS.includes(e.slot) && ehEscudo(catalogoBySlug && catalogoBySlug[e.slug])));
    return temEscudo ? { motivo: 'slot_ocupado' } : { slot: 'escudo' };
  }
  const slot = cat.slot_equip;
  if (!slot) return { motivo: 'sem_slot' };
  if (lista.some((e) => e.slot === slot)) return { motivo: 'slot_ocupado' };
  return { slot };
}

// As armas equipadas, na ordem dos ataques: mão direita, mão esquerda (dados
// antigos) e depois as de slot 'arma' na ordem da lista. Só vale peça com dano.
function armasEquipadas(pecas) {
  return SLOTS_DE_ARMA.flatMap((s) => pecas.filter((p) => p.slot === s && p.cat.dano != null));
}

/* Tudo o que o equipamento decide, de uma vez. `atributos` = { forca,
   agilidade, percepcao, aura, fisico, carisma, estagio } da criatura. Peça cujo slug
   não está no catálogo é ignorada (item apagado não derruba a conta). */
function derivadosDoEquipamento({ equipamento, catalogoBySlug, atributos } = {}) {
  const at = atributos || {};
  const cats = catalogoBySlug || {};
  // A mochila fica fora da conta (25/09/2026): é carregada, não vestida.
  const pecas = listaEquipamento(equipamento)
    .filter((e) => e.slot !== SLOT_MOCHILA)
    .map((e) => ({ ...e, cat: cats[e.slug] }))
    .filter((e) => e.cat);

  let absorcaoTotal = 0;
  let defesaTotal = 0;
  let tipo = '';
  pecas.forEach(({ slot, cat }) => {
    absorcaoTotal += num(cat.absorcao);
    defesaTotal += num(cat.defesa);
    /* 'dorso' também (06/11/2026): é a região do peitoral desde 26/10/2026,
       a mesma que o personagem lê (calcularFicha), e as criaturas vestem as
       peças do catálogo no slot delas (criaturas-armadura-2026-11-06.sql). */
    if ((slot === 'peito' || slot === 'dorso') && cat.tipo_armadura) tipo = cat.tipo_armadura;
  });

  /* BÔNUS DE CONJUNTO NA CRIATURA (08/11/2026, usuário: "Sim" à pergunta "a
     criatura com o kit completo deve ganhar o bônus de conjunto, como o
     personagem?"). A mesma tabela do personagem (BONUS_CONJUNTO, 01-core):
     todas as peças de um conjunto no corpo somam o bônus do tipo dele. As
     peças de cada conjunto saem do catálogo; sem a coluna `conjunto` nele, não
     há bônus — e a conta fica como era. */
  const bonusTab = (typeof BONUS_CONJUNTO !== 'undefined' && BONUS_CONJUNTO)
    || (typeof window !== 'undefined' && window.BONUS_CONJUNTO) || {};
  const vestidas = new Set(pecas.map((e) => e.slug));
  const conjuntos = [...new Set(pecas.map((e) => e.cat.conjunto).filter(Boolean))];
  const fechado = conjuntos.find((cj) => {
    const doConjunto = Object.values(cats).filter((c) => c && c.conjunto === cj && c.slot_equip);
    return doConjunto.length > 0 && doConjunto.every((c) => vestidas.has(c.slug));
  });
  if (fechado) {
    const b = bonusTab[(Object.values(cats).find((c) => c && c.conjunto === fechado && c.tipo_armadura) || {}).tipo_armadura];
    if (b) { absorcaoTotal += num(b.abs); defesaTotal += num(b.def); }
  }

  // Todas as armas equipadas. A primeira é o Ataque.
  const armas = armasEquipadas(pecas);
  const arma = armas[0] || null;
  /* Dano 100% de CADA arma (14/09/2026): "o 'dano 100%' deve aparecer para
     todos os tipos de equipamentos de ataque que a criatura tiver". A coluna
     dano_100 continua sendo o da primeira (é a que a batalha lê); a lista é
     o que o editor mostra. */
  const danos_100 = armas.map((a) => ({
    slug: a.slug, nome: a.cat.nome || a.slug, dano_100: danoComForcaCri(a.cat.dano, at.forca),
  }));

  let ataque = null;
  let dano_l = null; let dano_m = null; let dano_p = null; let dano_100 = null;
  if (arma) {
    const c = arma.cat;
    const aj = AJUSTE_ATRIBUTO[String(c.ajuste_atributo || '').toUpperCase()];
    // + estágio: o nível no grupo de armas da criatura (ver o cabeçalho).
    const bonus = (aj ? num(at[aj]) * COLUNAS_POR_PONTO_CRIATURA : 0) + num(at.estagio);
    ataque = c.nome || arma.slug;
    dano_l = num(c.dano_l) + bonus;
    dano_m = num(c.dano_m) + bonus;
    dano_p = num(c.dano_p) + bonus;
    dano_100 = danoComForcaCri(c.dano, at.forca);
  }

  return {
    ataque,
    armadura: tipo || 'L',
    absorcao: absorcaoTotal,
    defesa: defesaTotal + num(at.agilidade),
    dano_l, dano_m, dano_p, dano_100,
    danos_100,
  };
}

/* TODOS os ataques da criatura (14/09/2026 — ficha dos animais do PJ: "é
   preciso montar todos os ataques"). Um por arma equipada, com a mesma conta
   de derivadosDoEquipamento: L/M/P = coluna da arma + atributo de ajuste;
   Dano 100% = dano da arma + Força; 75/50/25 pelos tiers. Sem arma no
   equipamento (criatura antiga), cai no ataque único das colunas gravadas. */
function ataquesDaCriatura(c, catalogoBySlug) {
  const x = c || {};
  const at = { forca: x.forca, agilidade: x.agilidade, percepcao: x.percepcao, aura: x.aura, fisico: x.fisico, carisma: x.carisma, estagio: x.estagio };
  const cats = catalogoBySlug || {};
  const pecas = listaEquipamento(x.equipamento).map((e) => ({ ...e, cat: cats[e.slug] })).filter((e) => e.cat);
  const armas = armasEquipadas(pecas);
  if (armas.length) {
    return armas.map(({ slug, cat }) => {
      const aj = AJUSTE_ATRIBUTO[String(cat.ajuste_atributo || '').toUpperCase()];
      const bonus = (aj ? num(at[aj]) * COLUNAS_POR_PONTO_CRIATURA : 0) + num(at.estagio);   // + estágio, como em derivadosDoEquipamento
      const d100 = danoComForcaCri(cat.dano, at.forca);
      const t = tiersDeDano(d100);
      // alcance e grupo (08/11/2026): o tabuleiro decide o corpo a corpo de
      // 2 casas pelo grupo da arma (alcanceDaAcao) — sem eles, toda arma de
      // criatura caía em 1 casa.
      return { slug, nome: cat.nome || slug,
        alcance: cat.alcance != null ? cat.alcance : 0, grupo_armas: cat.grupo_armas || null,
        dano_l: num(cat.dano_l) + bonus, dano_m: num(cat.dano_m) + bonus, dano_p: num(cat.dano_p) + bonus,
        dano_100: d100, dano_75: t.d75, dano_50: t.d50, dano_25: t.d25 };
    });
  }
  if (!x.ataque && x.dano_100 == null) return [];
  return [{ slug: null, nome: x.ataque || '—',
    dano_l: x.dano_l, dano_m: x.dano_m, dano_p: x.dano_p,
    dano_100: x.dano_100, dano_75: x.dano_75, dano_50: x.dano_50, dano_25: x.dano_25 }];
}

/* A criatura inteira: atributos + equipamento → todas as colunas calculadas.
   É o que o editor mostra e o que o recálculo em lote grava. */
function derivadosDaCriatura(c, catalogoBySlug) {
  const x = c || {};
  const eq = derivadosDoEquipamento({
    equipamento: x.equipamento,
    catalogoBySlug,
    atributos: { forca: x.forca, agilidade: x.agilidade, percepcao: x.percepcao, aura: x.aura, fisico: x.fisico, carisma: x.carisma, estagio: x.estagio },
  });
  const tiers = eq.dano_100 == null ? { d25: null, d50: null, d75: null } : tiersDeDano(eq.dano_100);
  return {
    energia_fisica: energiaFisica(x),
    energia_heroica: energiaHeroica(x),
    resistencia_fisica: resistenciaFisica(x),
    resistencia_magica: resistenciaMagica(x),
    velocidade: velocidade(x),
    ataque: eq.ataque,
    armadura: eq.armadura,
    absorcao: eq.absorcao,
    defesa: eq.defesa,
    dano_l: eq.dano_l, dano_m: eq.dano_m, dano_p: eq.dano_p,
    dano_100: eq.dano_100, dano_25: tiers.d25, dano_50: tiers.d50, dano_75: tiers.d75,
    danos_100: eq.danos_100,
  };
}

Object.assign(window, {
  CriaturaFormulas: {
    EH_BASE,
    energiaFisica, energiaHeroica, resistenciaFisica, resistenciaMagica, velocidade,
    tiersDeDano,
    MAOS, AJUSTE_ATRIBUTO, slotParaPeca, ehPecaDeVestir, derivadosDoEquipamento, derivadosDaCriatura,
    ataquesDaCriatura,
    /* listaEquipamento entrou no export em 17/09/2026: a seção Equipamentos da
       ficha do bestiário precisa das peças vestidas, e não só das armas que
       viram ataque. Era privada do módulo, e quem estava fora tinha que
       repetir o filtro `e && e.slug` — duas leituras do mesmo jsonb, com
       chance de discordarem sobre o que conta como peça. */
    listaEquipamento,
    SLOT_MOCHILA, SLOT_KIT, vestirKit, partesDoEquipamento, guardarNaMochila, saqueDisponivel, chanceDeCair, caiuNoSaque,
    ehParteDoCorpo, ehRecipiente, recipienteAceita, recipienteParaPertence, guardarPertence, tirarPertence,
  },
});
