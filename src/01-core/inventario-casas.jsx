/* ============================================================
   inventario-casas.jsx — itens soltos em qualquer casa (02/10/2026)
   ============================================================
   "Tanto no inventário, como nos itens que armazenam outros itens, eu quero
    que o usuário possa mover os objetos livremente, podendo deixá-los
    espalhados em qualquer slot." (usuário)

   Cada item guarda `casa`: o índice da casa na grade do LUGAR onde está — o
   inventário solto (containerId null) ou o interior de um recipiente, que tem
   a sua grade própria. A grade continua acompanhando a largura da tela (o
   usuário pediu assim): numa tela mais estreita o item desce de linha, mas
   os vãos entre os itens continuam.

   Item sem casa — inventário antigo, compra, transferência, item que volta
   da loja, unidade criada pela separação de pilhas — vai para a primeira
   casa livre. Duas no mesmo lugar (mescla de duas telas) também: a segunda
   cede. Tudo puro, sem React nem banco.
   ============================================================ */

const casaValida = (c) => Number.isInteger(c) && c >= 0;
const lugarDe = (it) => (it && it.containerId) || null;

/* Dá casa a quem não tem (ou tem inválida, ou repetida no mesmo lugar),
   na primeira livre do lugar dele. Quem já tem casa válida fica onde está.
   Devolve o MESMO array quando nada muda — o efeito de normalização do
   inventário depende disso para não disparar o autosave em laço. */
function posicionarCasas(itens) {
  if (!Array.isArray(itens)) return itens;
  const ocupadas = new Map();          // lugar → Set de casas
  const semCasa = [];                  // índices a posicionar
  const ocup = (lugar) => {
    if (!ocupadas.has(lugar)) ocupadas.set(lugar, new Set());
    return ocupadas.get(lugar);
  };
  itens.forEach((it, i) => {
    if (!it) return;
    const set = ocup(lugarDe(it));
    if (casaValida(it.casa) && !set.has(it.casa)) set.add(it.casa);
    else semCasa.push(i);
  });
  if (semCasa.length === 0) return itens;
  const out = itens.slice();
  for (const i of semCasa) {
    const set = ocup(lugarDe(out[i]));
    let c = 0;
    while (set.has(c)) c++;
    set.add(c);
    out[i] = { ...out[i], casa: c };
  }
  return out;
}

/* Leva o item para `casa` no lugar onde ele está. Casa ocupada por outro
   item do mesmo lugar: os dois trocam. Nada a fazer (mesma casa, item que
   não existe, casa inválida): devolve o mesmo array. */
function moverParaCasa(itens, instanceId, casa) {
  if (!Array.isArray(itens) || !casaValida(casa)) return itens;
  const i = itens.findIndex((x) => x && x.instanceId === instanceId);
  if (i < 0) return itens;
  const it = itens[i];
  if (it.casa === casa) return itens;
  const lugar = lugarDe(it);
  const j = itens.findIndex((x, k) => k !== i && x && lugarDe(x) === lugar && x.casa === casa);
  const out = itens.slice();
  out[i] = { ...it, casa };
  if (j >= 0) {
    const origem = casaValida(it.casa) ? it.casa : undefined;
    out[j] = { ...out[j], casa: origem };
  }
  // Quem trocou com um item sem casa ganha a primeira livre.
  return j >= 0 && !casaValida(it.casa) ? posicionarCasas(out) : out;
}

/* ── 80 CASAS, NO MÁXIMO (30/10/2026) ─────────────────────────────────────
   "O inventário do personagem deve ter 80 casas fixas no máximo." · o 81º
   item: "Isso, 'Inventário cheio'" — recusado em todo caminho (usuário).

   Ocupa casa todo item fora de recipiente — o que a grade de fora desenha,
   equipados e peças do animal inclusive. A MESMA conta vive no banco
   (_menestrel_casas_no_bau, scripts/sql/inventario-80-casas-2026-10-30.sql),
   que recusa a gravação com 'inventario_cheio'; aqui ela recusa antes, na
   tela, sem ida ao servidor. */
/* 84 desde 03/12/2026 (usuário: "aumente a quantidade de casas para 84"):
   14 colunas × 6 fileiras. O banco subiu junto (inventario-84-casas-2026-12-03.sql). */
/* O BAÚ E OS TRÊS BLOCOS (06/12/2026, usuário: "Teremos um segundo bloco de
   casas, destinado à animais, com 7 casas, sendo 1 casa por linha", e o mesmo
   para imóveis e transportes; "O número de casas do inventário será 10
   colunas com 7 linhas"). O baú passa a 70 casas (substitui as 84 de
   03/12/2026); o item dos grupos Animais, Propriedades e Transportes mora no
   bloco dele, de 7 casas, e não ocupa casa do baú. O banco tem a mesma conta
   (scripts/sql/inventario-blocos-2026-12-06.sql). */
const INV_CASAS_MAX = 70;
const INV_CASAS_BLOCO = 7;
const INV_BLOCOS = [
  { chave: 'animais', grupo: 'Animais', pt: 'Animais', en: 'Animals' },
  { chave: 'imoveis', grupo: 'Propriedades', pt: 'Imóveis', en: 'Property' },
  { chave: 'transportes', grupo: 'Transportes', pt: 'Transportes', en: 'Transport' },
  /* 06/12/2026, usuário: "Adicione mais uma coluna no inventário para
     instrumentos musicais." (scripts/sql/inventario-bloco-instrumentos-2026-12-06.sql) */
  { chave: 'instrumentos', grupo: 'Instrumentos', pt: 'Instrumentos', en: 'Instruments' },
];
const INV_CHEIO = 'inventario_cheio';

/* O bloco do grupo do catálogo ('animais' | 'imoveis' | 'transportes'), ou null. */
function blocoDoGrupo(grupo) {
  const b = INV_BLOCOS.find((x) => x.grupo === grupo);
  return b ? b.chave : null;
}

/* `grupoDe(it)` devolve o grupo do catálogo do item. Com ele, o baú conta só
   quem não é de bloco; sem ele (quem não tem o catálogo à mão), conta todos
   os soltos, contra o total — o baú e os três blocos. */
function casasNoBau(itens, grupoDe) {
  const soltos = (Array.isArray(itens) ? itens : []).filter((it) => it && !lugarDe(it));
  return grupoDe ? soltos.filter((it) => !blocoDoGrupo(grupoDe(it))).length : soltos.length;
}
function casasNoBloco(itens, chave, grupoDe) {
  if (!grupoDe) return 0;
  return (Array.isArray(itens) ? itens : []).filter((it) => it && !lugarDe(it) && blocoDoGrupo(grupoDe(it)) === chave).length;
}

/* A mudança de `antes` para `depois` passa do teto? Só o que AUMENTA conta:
   um inventário já acima (dado antigo) ainda grava o que não piora. */
function bauEstourou(antes, depois, grupoDe) {
  if (!grupoDe) {
    const total = INV_CASAS_MAX + INV_BLOCOS.length * INV_CASAS_BLOCO;
    const n = casasNoBau(depois);
    return n > total && n > casasNoBau(antes);
  }
  const n = casasNoBau(depois, grupoDe);
  if (n > INV_CASAS_MAX && n > casasNoBau(antes, grupoDe)) return true;
  return INV_BLOCOS.some(({ chave }) => {
    const m = casasNoBloco(depois, chave, grupoDe);
    return m > INV_CASAS_BLOCO && m > casasNoBloco(antes, chave, grupoDe);
  });
}

/* O erro do banco (ou o da tela), em texto de gente. */
function textoInventarioCheio(en) {
  return en ? `Inventory full — it has ${INV_CASAS_MAX} slots.` : `Inventário cheio — ele tem ${INV_CASAS_MAX} casas.`;
}
function ehInventarioCheio(erro) {
  const msg = typeof erro === 'string' ? erro : (erro && erro.message) || '';
  return msg.includes(INV_CHEIO);
}

/* NENHUM ITEM SOLTO (03/12/2026, usuário: "nenhum item pode ficar solto no
   inventário. Ou ele fica em algum item de armazenamento, ou ele fica
   equipado"). O gatilho do banco (scripts/sql/nenhum-item-solto-2026-12-03.sql)
   guarda sozinho o que chega solto no primeiro recipiente compatível com
   espaço; sem nenhum, recusa com 'sem_recipiente' e o nome do item na dica. */
const SEM_RECIPIENTE = 'sem_recipiente';
function textoSemRecipiente(en, nome) {
  return en
    ? `No container has room for ${nome || 'this item'}. Free some space in a backpack or pouch, or equip it.`
    : `Nenhum recipiente tem espaço para ${nome || 'este item'}. Libere espaço numa mochila ou algibeira, ou equipe o item.`;
}
function ehSemRecipiente(erro) {
  const msg = typeof erro === 'string' ? erro : (erro && erro.message) || '';
  return msg.includes(SEM_RECIPIENTE);
}

Object.assign(window, {
  SEM_RECIPIENTE, textoSemRecipiente, ehSemRecipiente,
  posicionarCasas, moverParaCasa,
  INV_CASAS_MAX, INV_CASAS_BLOCO, INV_BLOCOS, blocoDoGrupo, casasNoBloco,
  INV_CHEIO, casasNoBau, bauEstourou, textoInventarioCheio, ehInventarioCheio,
});
