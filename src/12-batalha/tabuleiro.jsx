/* ============================================================
   tabuleiro.jsx — Tabuleiro de combate (grid + tokens + movimento)
   ============================================================
   PROCEDÊNCIA: este arquivo foi RECONSTRUÍDO a partir do bundle de
   produção (menestrel-rpg.vercel.app, /assets/index-VZ9wJORB.js), que
   continha o tabuleiro mas nunca foi commitado no repositório. O build
   publicado saiu de `main` + este código; o fonte original não está no
   GitHub nem em nenhuma máquina que eu tenha conseguido inspecionar.

   O que é FIEL ao original (extraído do bundle, valor por valor):
     • as constantes de geometria (grid, token, movimento, zoom);
     • toda a camada pura — posValida, distâncias, alcance, validação e
       aplicação de movimento — inclusive os códigos de motivo e os
       textos PT/EN de recusa;
     • o CSS (recuperado literal do index-CpOejKIs.css de produção,
       ver index.css, bloco "TABULEIRO DE BATALHA");
     • a árvore de render dos dois componentes.
   O que NÃO é fiel: os nomes internos. O bundle está minificado e sem
   sourcemap, então identificadores e comentários do autor se perderam —
   os nomes aqui são meus, escolhidos para casar com o resto da fase.

   Depende dos globais de 01-core e de 12-batalha/batalha.jsx
   (mesmoParticipante, statusTemEfeito), carregados antes por main.tsx.
   ============================================================ */

/* ── Geometria do tabuleiro ─────────────────────────────────────────────
   Grid de 60×44 células. Cada participante ocupa um bloco de 2×2 — por
   isso todo clamp de posição é contra (COLS - TOKEN) e (ROWS - TOKEN), e
   as distâncias de borda descontam (TOKEN - 1).

   14/09/2026 (usuário): "O avatar dos participantes devem ter 2x2 [...] O
   tabuleiro deve ter 55x35." Os valores do bundle recuperado eram 70×35 e
   token 3×3 — o avatar já era DESENHADO com 2 células (TAB_TOKEN_ESCALA),
   mas ocupava 3×3, e sobrava uma célula fantasma em volta de cada um.

   17/09/2026 (usuário): "O tabuleiro terá 50x35 posições, e estará
   centralizado na tela." As cinco colunas que saíram são as que faziam o
   grid passar da largura útil na maioria das telas — no zoom padrão (0.5)
   50 células dão 1000px, que caem dentro do corpo da página, e aí a
   centralização tem o que centralizar. Ver `sobra` no render.

   08/11/2026 (usuário): "Eu quero que o campo de batalha aumente, com mais
   casas, pois vai ocupar a tela inteira do navegador." Com a batalha em tela
   cheia, o campo ganha a janela inteira MENOS os cards laterais: "não vai
   ficar abaixo ou acima do card lateral com as ações do personagem" (mesmo
   dia). Numa 1920×1080 a área livre é ~1332×1010 na mesa do Mestre
   (iniciativa + painel) e ~1596×1010 na do Jogador (só o painel) — proporção
   entre 1,3 e 1,6. 60×44 (1,36) serve às duas com casas de ~22px, e são
   2.640 casas contra as 1.750 de antes. Batalhas antigas seguem válidas —
   toda posição de 50×35 cabe em 60×44. */
/* 70 COLUNAS (29/11/2026, usuário: "Agora temos bastante espaço no campo de
   batalha, então aumente o campo de batalha horizontalmente para ocupar a
   tela toda"). Sem a coluna da iniciativa, a mesa do Mestre ganhou ~1580×1010
   numa 1920×1080 — proporção ~1,56. 70×44 (1,59) enche a largura com a mesma
   casa de antes. Toda posição de 60×44 continua valendo. */
/* 80 COLUNAS (30/11/2026, usuário: "Aumente o tabuleiro de batalha
   horizontalmente, para ocupar mais a tela"). Com a barra do navegador, a
   área livre de uma 1920×1080 é ~1610×880 (1,83) e a de uma 1366×768 ~1050×590
   (1,78): com 70 colunas o campo cabia pela ALTURA e sobrava uma faixa vazia
   de cada lado. 80×44 (1,82) enche a largura. Posições antigas seguem válidas. */
const TAB_COLS   = 80;      // largura do tabuleiro, em células
const TAB_ROWS   = 44;      // altura do tabuleiro, em células
const TAB_TOKEN  = 2;       // lado do token, em células (2×2)
const TAB_CELULA = 40;      // px por célula no zoom 1×
const TAB_ZOOMS  = [0.15, 0.25, 0.35, 0.5, 0.75, 1, 1.5];
const TAB_ZOOM_PADRAO = 3;  // índice em TAB_ZOOMS → 0.5
const TAB_TOKEN_ESCALA = 2; // token renderiza com 2 células de diâmetro
const FALA_BALAO_MS = 7000;  // o balão da fala do combatente (30/11/2026)
// Zoom do campo (08/11/2026): sobre a casa encaixada na moldura.
const TAB_ZOOM_MIN = 1;
const TAB_ZOOM_MAX = 4;     // piso do teto: o teto real é zoomMax (TabuleiroBatalha)
/* O VÃO DE 150px (08/11/2026, usuário: "quero que o espaço entre os avatares
   aumente mais do que apenas 52px, quero que vá para 150px"). O teto do zoom
   é o fator em que dois avatares VIZINHOS (centros a 2 casas) ficam com este
   vão entre eles — numa tela pequena a casa encaixada é menor, e o teto fixo
   de 4× parava em ~70px. Nunca abaixo de TAB_ZOOM_MAX. */
const TAB_ZOOM_VAO_PX = 150;
const TAB_ZOOM_PASSO = 1.2;

/* Movimento da rodada: VB convertido em células, com piso.
   mov = max(5, floor(VB × 5/20)). Um VB 20 anda 5 células; VB 35 anda 8. */
const MOV_MIN   = 5;
const MOV_FATOR = 5 / 20;

function movimentoBase(vb) {
  const v = Number(vb) || 0;
  return Math.max(MOV_MIN, Math.floor(v * MOV_FATOR));
}

/* Posição válida: inteira, dentro do tabuleiro, e com o token 3×3 inteiro
   dentro dele (por isso o `+ TAB_TOKEN <=`, não `<`). */
function posValida(pos) {
  return !!pos
    && Number.isInteger(pos.x) && Number.isInteger(pos.y)
    && pos.x >= 0 && pos.x + TAB_TOKEN <= TAB_COLS
    && pos.y >= 0 && pos.y + TAB_TOKEN <= TAB_ROWS;
}

/* Distância Chebyshev entre duas células (diagonal custa igual a ortogonal).
   Foi a do MOVIMENTO até 13/09/2026 — ver distanciaMovimento logo abaixo.
   Segue servindo onde "quantas casas de um lado" é a pergunta certa. */
function distanciaCelulas(a, b) {
  if (!a || !b) return Infinity;
  return Math.max(Math.abs((a.x || 0) - (b.x || 0)), Math.abs((a.y || 0) - (b.y || 0)));
}

/* ── Distância de MOVIMENTO: em linha reta (13/09/2026) ─────────────
   "A área de mover o personagem deve ser redonda, se movendo igualmente em
   todas as direções." Com Chebyshev a área era um QUADRADO: andar 5 na
   diagonal levava o token 7 casas longe, mais que os 5 da reta. Agora é a
   distância euclidiana, e o alcance forma um círculo.

   O custo em movimento é essa distância ARREDONDADA PRA CIMA (regra do
   sistema): a diagonal (3, 3) mede 4,24 e custa 5. O 1e-9 protege a reta
   exata de virar uma casa a mais por erro de ponto flutuante. */
function distanciaMovimento(a, b) {
  if (!a || !b) return Infinity;
  return Math.hypot((a.x || 0) - (b.x || 0), (a.y || 0) - (b.y || 0));
}
function custoMovimento(a, b) {
  const d = distanciaMovimento(a, b);
  return Number.isFinite(d) ? Math.ceil(d - 1e-9) : Infinity;
}

/* Distância de ALCANCE entre dois tokens — mesma Chebyshev, mas de BORDA
   a borda: desconta (TAB_TOKEN - 1) em cada eixo, porque os tokens têm
   2×2. Dois tokens que dividem células dão 0; lado a lado, sem célula no
   meio, dão 1 (o alcance corpo a corpo). */
function distanciaBordas(a, b) {
  if (!a || !b) return Infinity;
  const dx = Math.max(0, Math.abs((a.x || 0) - (b.x || 0)) - (TAB_TOKEN - 1));
  const dy = Math.max(0, Math.abs((a.y || 0) - (b.y || 0)) - (TAB_TOKEN - 1));
  return Math.max(dx, dy);
}

/* Alcance do catálogo → células. Aceita número, "5m", "25 m" e os textos
   de corpo-a-corpo. Nulo/vazio → null (o chamador decide o default). */
function parseAlcance(valor) {
  if (valor == null) return null;
  if (typeof valor === 'number') return Number.isFinite(valor) ? Math.max(1, Math.floor(valor)) : null;
  const s = String(valor).trim().toLowerCase();
  if (!s) return null;
  /* Pessoal = SÓ em si mesmo (alcance 0); Toque e corpo a corpo = adjacente.
     Os dois devolviam 1 até 11/09/2026, e por isso as 62 magias de alcance
     Pessoal aceitavam alvo adjacente no tabuleiro. A aba Apoio já tratava
     `pessoal` à parte (batalha.jsx), mas o tabuleiro não. Spec §7.3. */
  if (/pessoal/.test(s)) return 0;
  if (/toque|corpo/.test(s)) return 1;
  const m = s.match(/(\d+)/);
  return m ? Math.max(1, parseInt(m[1], 10)) : null;
}

function dentroDoAlcance(posA, posB, alcance) {
  // Piso 0, não 1: alcance 0 (magia Pessoal) casa só a própria célula.
  const a = Math.max(0, Math.floor(Number(alcance) || 0));
  return distanciaBordas(posA, posB) <= a;
}

/* Alcance efetivo de uma ação. Magia usa o alcance dela; arma usa o da
   TÉCNICA quando há uma (a técnica pode estender), senão o da arma. */
/* CORPO A CORPO DE 2 CASAS (08/11/2026). Usuário: "As armas tipo espada,
   machado, etc, vão ter o alcance dobrado" — e, perguntado, escolheu
   "Corpo a corpo: 1 → 2 casas" para os grupos de CORTE e ESMAGAMENTO. A arma
   desses grupos sem alcance próprio (o 0 do catálogo: espada, montante,
   mangual, maça…) atinge até 2 casas; a que já tem alcance (Machado 5,
   Adaga 10) segue com o dela. Perfuração, combate desarmado/imobilização e
   os ataques naturais (Livre) continuam em 1. */
const GRUPOS_CORPO_A_CORPO_DOBRADO = ['CL', 'CM', 'CP', 'EL', 'EM', 'EP'];
const ALCANCE_CORPO_A_CORPO_DOBRADO = 2;
function armaDeCorpoACorpoDobrado(arma) {
  const g = String((arma && (arma.grupo_sigla || arma.grupo_armas)) || '');
  return g.split(',').map((x) => x.trim()).some((x) => GRUPOS_CORPO_A_CORPO_DOBRADO.includes(x));
}

function alcanceDaAcao({ arma, magia, tecnica } = {}) {
  // `!= null` e não `||`: alcance 0 (Pessoal) é válido e não pode virar 1.
  if (magia) { const a = parseAlcance(magia.alcance); return a != null ? a : 1; }
  if (!arma) return 1;
  const daTecnica = tecnica ? parseAlcance(tecnica.alcance) : null;
  if (daTecnica) return daTecnica;
  const daArma = parseAlcance(arma.alcance);
  // 0/vazio/"corpo a corpo" → 1 casa; nos grupos de corte e esmagamento, 2.
  if ((daArma == null || daArma <= 1) && armaDeCorpoACorpoDobrado(arma)) return ALCANCE_CORPO_A_CORPO_DOBRADO;
  return daArma || 1;
}

/* ── Sobreposição de tokens (14/09/2026) ────────────────────────────
   "Dois combatentes não podem estar exatamente no mesmo lugar do tabuleiro,
   mas eles podem ocupar até duas células iguais (isso garante se aproximar
   do adversário)." (usuário)

   Quantas células dois tokens 2×2 dividem: 4 no mesmo lugar, 2 deslocados de
   uma casa num eixo, 1 na diagonal, 0 afastados. Até
   MAX_CELULAS_COMPARTILHADAS é aproximação legítima; acima disso é empilhar.
   Até esta data qualquer célula em comum bloqueava.

   NENHUMA CÉLULA EM COMUM (29/11/2026, usuário: "Os avatares dos combatentes
   não podem mais ficar uns acima dos outros"). Volta a regra de antes de
   14/09: o teto é 0. Lado a lado (distância 1) continua sendo corpo a corpo,
   então aproximar-se do adversário não depende mais de sobrepor. */
const MAX_CELULAS_COMPARTILHADAS = 0;

function celulasEmComum(a, b) {
  if (!a || !b) return 0;
  const lx = Math.max(0, TAB_TOKEN - Math.abs((a.x || 0) - (b.x || 0)));
  const ly = Math.max(0, TAB_TOKEN - Math.abs((a.y || 0) - (b.y || 0)));
  return lx * ly;
}

/* ── OBSTÁCULOS E COBERTURA (29/11/2026) ────────────────────────────
   Usuário: "Adicione aleatoriamente obstáculos no campo de batalha, servindo
   de barreiras naturais contra ataques, sendo necessário que o combatente use
   como cobertura."

   Cada obstáculo é um retângulo de células { x, y, w, h, tipo } — rocha 2×2,
   tronco caído 4×2 ou 2×4, árvore 3×3. Sorteados uma vez, quando a batalha
   começa (gerarObstaculos), e gravados na linha da batalha (coluna
   obstaculos): Mestre e jogadores veem o mesmo campo.

   Duas regras:
     • ninguém pisa num obstáculo — celulaOcupada recusa o token que o toca;
     • ele CORTA a linha do ataque — atrasDeCobertura traça a reta de centro
       a centro e, se ela passa por um obstáculo, o alvo está coberto e não
       pode ser atacado (alvoNoAlcance devolve false). O apoio (cura, bênção)
       não é ataque e passa por cima.

   O registro é do módulo (definirObstaculos), como o resto do tabuleiro lê o
   window: a tela da batalha o atualiza a cada render, e as funções puras de
   movimento e alcance não mudam de assinatura. Vazio = campo aberto, como
   sempre foi. */
let _obstaculos = [];
/* ── O TERRENO, EM POLÍGONOS (30/11/2026) ──────────────────────────────────
   Usuário, nesta ordem: "Adicione pelo menos 1 ou 2 obstáculos maiores. A
   borda dos obstáculos deve ser a mesma borda do tabuleiro. As formas devem
   ser diferentes […] Crie formas que podem criar dinâmicas interessantes no
   jogo, como uma ilha com ponte"; "quero que a montagem seja aleatória"; e,
   por fim: "não teremos dois tipos de obstáculos. Todos serão com fundo
   escuro e linha tracejada […] não se esqueça de adicionar sempre 1
   obstáculo grande". A proposta foi aprovada numa prévia (Artifact).

   Cada obstáculo é um POLÍGONO livre em casas ({ tipo, pts: [[x,y]…], liso,
   grande }). Bloqueia a casa cujo CENTRO cai dentro dele, para andar
   (tocaObstaculo) e para a linha de ataque (atrasDeCobertura). Obstáculo
   antigo ({ x, y, w, h }) vira o retângulo dele.

   O sorteio põe SEMPRE uma formação grande (12–16 × 8–11 casas) perto do
   meio; depois de 0 a 2 feições sorteadas sem repetir — rio com ponte, ilha
   com ponte, lago, fenda, muralha em L, cordilheira com passagens,
   crescente — e de 3 a 8 pedras soltas de lados retos. O registro do módulo
   (definirObstaculos) é o que o movimento e o alcance leem. */
function _ptsDoObstaculo(o) {
  if (o && Array.isArray(o.pts) && o.pts.length >= 3) return o.pts;
  if (o && Number.isFinite(o.x) && Number.isFinite(o.y)) {
    const w = o.w || 1, h = o.h || 1;
    return [[o.x, o.y], [o.x + w, o.y], [o.x + w, o.y + h], [o.x, o.y + h]];
  }
  return null;
}
function _dentroDoPoligono(x, y, pts) {
  let dentro = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}
// As casas que um obstáculo toma (centro da casa dentro do polígono).
function celulasDoObstaculo(o) {
  const pts = _ptsDoObstaculo(o);
  const out = [];
  if (!pts) return out;
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.max(0, Math.floor(Math.min(...xs))), x1 = Math.min(TAB_COLS - 1, Math.ceil(Math.max(...xs)));
  const y0 = Math.max(0, Math.floor(Math.min(...ys))), y1 = Math.min(TAB_ROWS - 1, Math.ceil(Math.max(...ys)));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (_dentroDoPoligono(x + 0.5, y + 0.5, pts)) out.push(x + ',' + y);
  }
  return out;
}
const _cacheCelulas = new WeakMap();
function _celulasDe(lista) {
  if (!Array.isArray(lista) || !lista.length) return null;
  let s = _cacheCelulas.get(lista);
  if (!s) { s = new Set(); lista.forEach((o) => celulasDoObstaculo(o).forEach((k) => s.add(k))); _cacheCelulas.set(lista, s); }
  return s;
}
function definirObstaculos(lista) {
  _obstaculos = Array.isArray(lista) ? lista.filter((o) => _ptsDoObstaculo(o)) : [];
  return _obstaculos;
}
function obstaculosAtuais() { return _obstaculos; }

/* ── As formas (coordenadas em casas) ──────────────────────────────────── */
const _j = (rnd, a) => (rnd() - 0.5) * 2 * a;
// Pedra de lados retos: poucos vértices, raio desigual — nada de círculo.
function _pedra(rnd, cx, cy, r) {
  const n = 5 + Math.floor(rnd() * 3), giro = rnd() * Math.PI * 2, alongar = 0.6 + rnd() * 0.8;
  return Array.from({ length: n }, (_, i) => {
    const a = giro + (i / n) * Math.PI * 2 + _j(rnd, 0.35);
    const rr = r * (0.55 + rnd() * 0.45);
    return [cx + Math.cos(a) * rr * alongar, cy + Math.sin(a) * rr];
  });
}
// A formação grande: um maciço irregular, de lados retos ou curvos.
function _formacaoGrande(rnd, escala = 1) {
  const w = (12 + rnd() * 4) * escala, h = (8 + rnd() * 3) * escala;
  const cx = TAB_COLS / 2 + _j(rnd, TAB_COLS * 0.18), cy = TAB_ROWS / 2 + _j(rnd, TAB_ROWS * 0.15);
  const n = 9 + Math.floor(rnd() * 4), giro = rnd() * Math.PI * 2;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = giro + (i / n) * Math.PI * 2 + _j(rnd, 0.2);
    const r = 0.72 + rnd() * 0.28;
    return [cx + Math.cos(a) * (w / 2) * r, cy + Math.sin(a) * (h / 2) * r];
  });
  return [{ tipo: 'formacao', liso: rnd() < 0.5, grande: true, pts }];
}
// Faixa ao longo de uma linha (rio, fenda): a borda de um lado e a do outro.
function _faixa(linha, larg, rnd) {
  const esq = [], dir = [];
  linha.forEach((p, i) => {
    const a = linha[Math.min(i + 1, linha.length - 1)], b = linha[Math.max(i - 1, 0)];
    let dx = a[0] - b[0], dy = a[1] - b[1]; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
    const l = larg / 2 + _j(rnd, 0.08);
    esq.push([p[0] - dy * l, p[1] + dx * l]); dir.push([p[0] + dy * l, p[1] - dx * l]);
  });
  return [...esq, ...dir.reverse()];
}
// Rio sinuoso de borda a borda, cortado por uma ponte de 4 casas.
function _rioComPonte(rnd) {
  const vertical = rnd() < 0.5;
  const comp = vertical ? TAB_ROWS : TAB_COLS, outro = vertical ? TAB_COLS : TAB_ROWS;
  const base = outro * (0.2 + rnd() * 0.6), amp = 2 + rnd() * 3, fase = rnd() * 6, freq = 2 + rnd() * 2;
  const ponte = comp * (0.35 + rnd() * 0.3), vao = 4, larg = 3 + rnd();
  const ponto = (t) => { const c = base + Math.sin(fase + (t / comp) * Math.PI * freq) * amp; return vertical ? [c, t] : [t, c]; };
  const linha = (a, b) => { const out = []; for (let t = a; t <= b + 0.01; t += 2) out.push(ponto(Math.min(t, b))); return out; };
  return [
    { tipo: 'rio', liso: true, pts: _faixa(linha(-1, ponte - vao / 2), larg, rnd) },
    { tipo: 'rio', liso: true, pts: _faixa(linha(ponte + vao / 2, comp + 1), larg, rnd) },
  ];
}
// Ilha: um anel em volta de um chão livre, com uma ponte (o vão).
function _ilhaComPonte(rnd) {
  const cx = 18 + rnd() * (TAB_COLS - 36), cy = 13 + rnd() * (TAB_ROWS - 26);
  const ri = 5 + rnd() * 1.5, re = ri + 3;
  const vao = 0.42, ini = rnd() * Math.PI * 2, n = 28;
  const arco = (r, a0, a1) => Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n; const rr = r + _j(rnd, 0.3);
    return [cx + Math.cos(a) * rr * 1.25, cy + Math.sin(a) * rr];
  });
  const a0 = ini + vao / 2, a1 = ini + Math.PI * 2 - vao / 2;
  return [{ tipo: 'ilha', liso: true, pts: [...arco(re, a0, a1), ...arco(ri, a1, a0)] }];
}
// Lago: uma mancha larga, de borda mole, para contornar.
function _lago(rnd) {
  const cx = 12 + rnd() * (TAB_COLS - 24), cy = 9 + rnd() * (TAB_ROWS - 18);
  const rx = 4 + rnd() * 3, ry = 3 + rnd() * 2, n = 12, giro = rnd() * Math.PI;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2; const r = 0.75 + rnd() * 0.3;
    const lx = Math.cos(a) * rx * r, ly = Math.sin(a) * ry * r;
    return [cx + lx * Math.cos(giro) - ly * Math.sin(giro), cy + lx * Math.sin(giro) + ly * Math.cos(giro)];
  });
  return [{ tipo: 'lago', liso: true, pts }];
}
// Fenda: um rasgo comprido e estreito no chão, em zigue-zague.
function _fenda(rnd) {
  const x0 = 10 + rnd() * (TAB_COLS - 20), y0 = 8 + rnd() * (TAB_ROWS - 16), ang = rnd() * Math.PI;
  const n = 6, passo = 2.6, linha = [];
  for (let i = 0; i < n; i++) {
    const d = (i - (n - 1) / 2) * passo, desvio = _j(rnd, 1.2);
    linha.push([x0 + Math.cos(ang) * d - Math.sin(ang) * desvio, y0 + Math.sin(ang) * d + Math.cos(ang) * desvio]);
  }
  return [{ tipo: 'fenda', liso: false, pts: _faixa(linha, 1.9, rnd) }];
}
// Muralha em L: dois braços grossos, um canto para se esconder atrás.
function _muralhaL(rnd) {
  const x = 8 + rnd() * (TAB_COLS - 26), y = 6 + rnd() * (TAB_ROWS - 20);
  const a = 9 + rnd() * 5, b = 6 + rnd() * 4, g = 2.2;
  const sx = rnd() < 0.5 ? 1 : -1, sy = rnd() < 0.5 ? 1 : -1;
  const p = (dx, dy) => [x + sx * dx + _j(rnd, 0.25), y + sy * dy + _j(rnd, 0.25)];
  return [{ tipo: 'muralha', liso: false, pts: [p(0, 0), p(a, 0), p(a, g), p(g, g), p(g, b), p(0, b)] }];
}
// Cordilheira: três ou quatro picos alongados em fila, com passagens entre eles.
function _cordilheira(rnd) {
  const n = 3 + Math.floor(rnd() * 2), ang = rnd() * Math.PI;
  const cx = 14 + rnd() * (TAB_COLS - 28), cy = 10 + rnd() * (TAB_ROWS - 20), passo = 6;
  return Array.from({ length: n }, (_, i) => {
    const d = (i - (n - 1) / 2) * passo;
    const px = cx + Math.cos(ang) * d, py = cy + Math.sin(ang) * d;
    const m = 6 + Math.floor(rnd() * 2), comp = 2.6 + rnd(), larg = 1.4 + rnd() * 0.5;
    const pts = Array.from({ length: m }, (_, k) => {
      const a = (k / m) * Math.PI * 2; const r = 0.75 + rnd() * 0.35;
      const lx = Math.cos(a) * comp * r, ly = Math.sin(a) * larg * r;
      return [px + lx * Math.cos(ang) - ly * Math.sin(ang), py + lx * Math.sin(ang) + ly * Math.cos(ang)];
    });
    return { tipo: 'pico', liso: false, pts };
  });
}
// Crescente: uma meia-lua que protege um lado só.
function _crescente(rnd) {
  const cx = 14 + rnd() * (TAB_COLS - 28), cy = 10 + rnd() * (TAB_ROWS - 20), r = 6 + rnd() * 2;
  const ini = rnd() * Math.PI * 2, abre = Math.PI * 1.15, n = 20;
  const ext = Array.from({ length: n + 1 }, (_, i) => { const a = ini + (abre * i) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
  const int = Array.from({ length: n + 1 }, (_, i) => {
    const a = ini + abre - (abre * i) / n, meio = Math.sin((Math.PI * i) / n);
    const rr = r - 0.6 - 2.6 * meio; return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
  });
  return [{ tipo: 'crescente', liso: true, pts: [...ext, ...int] }];
}
const FEICOES_DO_TERRENO = [_rioComPonte, _ilhaComPonte, _lago, _fenda, _muralhaL, _cordilheira, _crescente];

/* O sorteio. Nada encosta em quem já está no campo (2 casas) nem em outro
   obstáculo (2 casas). aleatorio() é injetável para os testes. */
function gerarObstaculos(participantes, { aleatorio = Math.random } = {}) {
  const rnd = aleatorio;
  const ocupadas = new Set();
  (participantes || []).filter((p) => p && posValida(p.pos)).forEach((p) => {
    for (let dy = -2; dy < TAB_TOKEN + 2; dy++) for (let dx = -2; dx < TAB_TOKEN + 2; dx++) ocupadas.add((p.pos.x + dx) + ',' + (p.pos.y + dy));
  });
  const folga = new Set();
  const out = [];
  const cabe = (polys) => {
    const cels = polys.flatMap((o) => celulasDoObstaculo(o));
    return cels.length > 0 && !cels.some((k) => ocupadas.has(k) || folga.has(k));
  };
  const marcar = (polys) => polys.forEach((o) => celulasDoObstaculo(o).forEach((k) => {
    const [x, y] = k.split(',').map(Number);
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) folga.add((x + dx) + ',' + (y + dy));
  }));
  const tentar = (gerar, vezes) => {
    for (let t = 0; t < vezes; t++) {
      const polys = gerar();
      if (cabe(polys)) { marcar(polys); out.push(...polys); return true; }
    }
    return false;
  };
  // SEMPRE a formação grande; com o campo apertado, ela encolhe até caber.
  [1, 0.85, 0.7, 0.55].some((esc) => tentar(() => _formacaoGrande(rnd, esc), 40));
  const restam = [...FEICOES_DO_TERRENO];
  const feicoes = Math.floor(rnd() * 3);   // 0, 1 ou 2
  for (let g = 0; g < feicoes && restam.length; g++) {
    const f = restam.splice(Math.floor(rnd() * restam.length), 1)[0];
    tentar(() => f(rnd), 60);
  }
  const pedras = 3 + Math.floor(rnd() * 6);
  for (let t = 0, n = 0; t < pedras * 40 && n < pedras; t++) {
    const o = [{ tipo: 'rocha', liso: false, pts: _pedra(rnd, 3 + rnd() * (TAB_COLS - 6), 3 + rnd() * (TAB_ROWS - 6), 1.4 + rnd() * 1.3) }];
    if (cabe(o)) { marcar(o); out.push(...o); n++; }
  }
  return out.map((o) => ({ ...o, pts: o.pts.map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100]) }));
}
// O token posto em "pos" tocaria alguma casa de obstáculo?
function tocaObstaculo(pos, obstaculos = _obstaculos) {
  const s = _celulasDe(obstaculos);
  if (!pos || !s) return false;
  for (let dy = 0; dy < TAB_TOKEN; dy++) for (let dx = 0; dx < TAB_TOKEN; dx++) {
    if (s.has((pos.x + dx) + ',' + (pos.y + dy))) return true;
  }
  return false;
}
/* A reta do centro de um token ao do outro passa por uma casa de obstáculo?
   Amostra a cada quarto de casa; o trecho dentro dos próprios tokens não conta. */
function atrasDeCobertura(ator, alvo, obstaculos = _obstaculos) {
  const s = _celulasDe(obstaculos);
  if (!s || !ator || !alvo || !posValida(ator.pos) || !posValida(alvo.pos)) return false;
  const meio = TAB_TOKEN / 2;
  const ax = ator.pos.x + meio, ay = ator.pos.y + meio;
  const bx = alvo.pos.x + meio, by = alvo.pos.y + meio;
  const passos = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 4));
  const dentro = (x, y, r) => x >= r.x && x < r.x + TAB_TOKEN && y >= r.y && y < r.y + TAB_TOKEN;
  for (let i = 1; i < passos; i++) {
    const x = ax + ((bx - ax) * i) / passos;
    const y = ay + ((by - ay) * i) / passos;
    if (dentro(x, y, ator.pos) || dentro(x, y, alvo.pos)) continue;
    if (s.has(Math.floor(x) + ',' + Math.floor(y))) return true;
  }
  return false;
}
/* O desenho: o liso em curvas (Catmull-Rom), o de pedra em lados retos. */
function caminhoDoObstaculo(o) {
  const pts = _ptsDoObstaculo(o);
  if (!pts) return '';
  const f = (v) => Math.round(v * 100) / 100;
  if (!o.liso) return 'M' + pts.map(([x, y]) => f(x) + ' ' + f(y)).join(' L') + 'Z';
  const n = pts.length, p = (i) => pts[(i + n) % n];
  let d = 'M' + f(p(0)[0]) + ' ' + f(p(0)[1]);
  for (let i = 0; i < n; i++) {
    const p0 = p(i - 1), p1 = p(i), p2 = p(i + 1), p3 = p(i + 2);
    d += ' C' + f(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + f(p1[1] + (p2[1] - p0[1]) / 6) + ' '
      + f(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + f(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + f(p2[0]) + ' ' + f(p2[1]);
  }
  return d + 'Z';
}

/* Célula ocupada por qualquer participante posicionado (exceto o que está
   se movendo). Desde 29/11/2026 o MORTO também bloqueia: o corpo fica no
   campo (o avatar cinza) e nada pode ficar em cima dele. Desistiu, ausente
   e a montaria em uso (escondida sob o cavaleiro) não bloqueiam. "Ocupada" = o token
   posto ali dividiria MAIS de MAX_CELULAS_COMPARTILHADAS com alguém. */
function celulaOcupada(pos, participantes, ignorar) {
  if (!posValida(pos)) return false;
  // O obstáculo também ocupa (29/11/2026).
  if (tocaObstaculo(pos)) return true;
  // mesmoParticipante mora em batalha.jsx e chega via MotorBatalha (main.tsx
  // carrega batalha.jsx antes deste arquivo). Resolvido em CHAMADA, não na
  // carga do módulo, pra não depender da ordem de import nos testes.
  const mesmo = (window.MotorBatalha && window.MotorBatalha.mesmoParticipante)
    || ((a, b) => !!a && !!b && a.tipo === b.tipo && a.ref_id === b.ref_id);
  return (participantes || []).some((p) => {
    if (!p || (ignorar && mesmo(p, ignorar)) || p.ausente || p.fugiu) return false;
    if (p.montado_por) return false;   // a montaria anda sob o cavaleiro
    const st = p.status || 'ativo';
    if (st === 'desistiu') return false;
    return posValida(p.pos) && celulasEmComum(pos, p.pos) > MAX_CELULAS_COMPARTILHADAS;
  });
}

/* ── O bando anda com o líder (13/09/2026) ─────────────────────────
   Ver o bloco BANDOS em batalha.jsx. Depois que o líder anda (ou é
   posicionado na montagem), cada minion de pé vai para uma casa livre ENCOSTADA
   nele — o anel de 8 casas a um token de distância, e o seguinte se o
   primeiro estiver cheio. Entre as livres, a mais perto de onde o minion
   estava: quem ia à esquerda continua à esquerda, e a formação não embaralha a
   cada passo.

   Minion já encostado fica onde está. Desmaiado não é arrastado, morto e
   fugido também não. Não gasta movimento nem PA do minion: o passo foi do
   líder. Sem nada a mudar, devolve o MESMO array. */
function casasAoRedor(pos, anel) {
  const out = [];
  const passo = TAB_TOKEN;
  for (let dy = -anel; dy <= anel; dy++) {
    for (let dx = -anel; dx <= anel; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== anel) continue;
      const c = { x: pos.x + dx * passo, y: pos.y + dy * passo };
      if (posValida(c)) out.push(c);
    }
  }
  return out;
}

function bandoSegueLider(participantes, liderInstId) {
  if (!Array.isArray(participantes) || !liderInstId) return participantes;
  const lider = participantes.find((p) => p && p.inst_id === liderInstId);
  if (!lider || !lider.bando || lider.bando.papel !== 'lider' || !posValida(lider.pos)) return participantes;
  const seguidores = participantes.filter((p) => p && p.bando && p.bando.papel === 'minion'
    && p.bando.lider === liderInstId && (p.status || 'ativo') === 'ativo' && !p.ausente && !p.fugiu);
  if (!seguidores.length) return participantes;
  let out = participantes;
  seguidores.forEach((m) => {
    const atual = out.find((p) => p.inst_id === m.inst_id) || m;
    if (posValida(atual.pos) && distanciaBordas(atual.pos, lider.pos) <= 1
        && !celulaOcupada(atual.pos, out, atual)) return;
    const origem = posValida(atual.pos) ? atual.pos : lider.pos;
    let destino = null;
    for (let anel = 1; anel <= 2 && !destino; anel++) {
      const livres = casasAoRedor(lider.pos, anel).filter((c) => !celulaOcupada(c, out, atual));
      livres.sort((a, b) => distanciaCelulas(a, origem) - distanciaCelulas(b, origem));
      destino = livres[0] || null;
    }
    if (!destino) return;
    out = out.map((p) => (p.inst_id === m.inst_id ? { ...p, pos: { x: destino.x, y: destino.y } } : p));
  });
  return out;
}

/* Códigos de recusa de movimento + texto PT/EN (recuperados do bundle). */
const MOV_MOTIVOS = {
  nao_ativo:          ['O participante não está ativo.',              'Participant is not active.'],
  sem_acoes:          ['Sem ações nesta rodada (status).',            'No actions this round (status).'],
  sem_posicao:        ['Participante ainda sem posição.',             'Participant has no position yet.'],
  fora_do_tabuleiro:  ['Destino fora do tabuleiro.',                  'Destination outside the board.'],
  mesmo_lugar:        ['Já está nessa célula.',                       'Already on that cell.'],
  sem_movimento:      ['Além do movimento restante da rodada.',       'Beyond the remaining movement this round.'],
  ja_moveu:           ['Já se moveu duas vezes nesta rodada.',        'Already moved twice this round.'],
  sem_pa:             ['Sem pontos de ação para o 2º movimento.',     'No action points left for a 2nd move.'],
  celula_ocupada:     ['Célula ocupada.',                             'Cell occupied.'],
  nao_e_a_vez:        ['Só quem está na vez pode se mover.',          'Only the active fighter can move.'],
  segue_lider:        ['Minion anda com o líder do bando.',           'Minions move with their band leader.'],
  sem_conducao:       ['Não dá para conduzir este adversário agora.', 'You cannot lead this opponent right now.'],
};

/* Minion com o líder de pé não anda sozinho (13/09/2026, ver bandoSegueLider).
   Líder desmaiado, morto ou fora da lista solta o minion. */
function minionPresoAoLider(p, participantes) {
  if (!p || !p.bando || p.bando.papel !== 'minion' || !p.bando.lider) return false;
  const lider = (participantes || []).find((q) => q && q.inst_id === p.bando.lider);
  return !!(lider && (lider.status || 'ativo') === 'ativo' && !lider.ausente);
}

function motivoMovimento(codigo, isEn) {
  const m = MOV_MOTIVOS[codigo];
  return m ? (isEn ? m[1] : m[0]) : String(codigo || '');
}

/* ── Quantos movimentos na rodada, e quanto o próximo pode andar ─────
   Regra do usuário (13/09/2026): "mover-se pelo campo de batalha uma vez não
   gasta ação, 2 vezes gasta" — e o 2º movimento dá um PASSO COMPLETO, no
   máximo dois por rodada.
     1º movimento  grátis, até mov_rest (o passo da rodada)
     2º movimento  1 PA (só do pa_rest), passo completo de novo
   `movimentos_na_rodada` conta; snapshot antigo só tem moveu_na_rodada, que
   vale 1. */
const MOVIMENTOS_POR_RODADA = 2;
function movimentosFeitos(p) {
  const n = Number(p && p.movimentos_na_rodada);
  if (Number.isFinite(n) && n > 0) return n;
  return (p && p.moveu_na_rodada) ? 1 : 0;
}
function passoCompleto(p) {
  const vb = (typeof vbParaMovimento === 'function') ? vbParaMovimento(p) : (p && p.vb);
  return movimentoBase(vb);
}
// Células que o PRÓXIMO movimento pode andar; 0 quando não há movimento.
function movimentoDisponivel(p) {
  if (!p) return 0;
  // Preso pelo Prender (30/11/2026): não anda até escapar.
  if (Array.isArray(p.status_temp) && p.status_temp.some((st) => st && st.efeito && st.efeito.tipo === 'preso')) return 0;
  const n = movimentosFeitos(p);
  if (n >= MOVIMENTOS_POR_RODADA) return 0;
  // Sem mov_rest gravado (snapshot antigo): o passo cheio, pela mesma conta
  // do 2º movimento — com vento, magia e montaria, não o vb cru.
  if (n === 0) {
    if (!Number.isFinite(p.mov_rest)) return passoCompleto(p);
    /* O PASSO MUDA NO MEIO DA RODADA (10/11/2026, usuário: "se o personagem
       usou alguma técnica ou magia que aumenta seu movimento, o movimento novo
       deve ser mostrado"). mov_rest é fixado na virada; `mov_passo` guarda o
       passo daquela conta, e a diferença para o passo de agora (com o status
       novo) entra na hora — para mais ou para menos. Snapshot sem mov_passo
       segue como antes. */
    const ajuste = Number.isFinite(p.mov_passo) ? passoCompleto(p) - p.mov_passo : 0;
    return Math.max(0, p.mov_rest + ajuste);
  }
  return (p.pa_rest || 0) > 0 ? passoCompleto(p) : 0;
}

/* Validação pura do movimento. Devolve { ok, motivo } ou { ok, dist }.
   A ordem das guardas importa: é a mesma do original, então a mensagem
   mostrada ao Mestre não muda. */
function validarMovimento(p, destino, participantes) {
  if (!p) return { ok: false, motivo: 'sem_participante' };
  if ((p.status || 'ativo') !== 'ativo') return { ok: false, motivo: 'nao_ativo' };
  if (typeof statusTemEfeito === 'function' && statusTemEfeito(p, 'sem_acoes')) {
    return { ok: false, motivo: 'sem_acoes' };
  }
  if (minionPresoAoLider(p, participantes)) return { ok: false, motivo: 'segue_lider' };
  // Até DOIS movimentos por rodada (13/09/2026; era um desde 30/08/2026). A
  // contagem impede fatiar o deslocamento em vários cliques.
  const feitos = movimentosFeitos(p);
  if (feitos >= MOVIMENTOS_POR_RODADA) return { ok: false, motivo: 'ja_moveu' };
  // O 2º custa 1 PA, só do pa_rest — o ponto exclusivo de técnica e o ataque
  // extra não servem para andar.
  if (feitos >= 1 && (p.pa_rest || 0) <= 0) return { ok: false, motivo: 'sem_pa' };
  if (!posValida(p.pos))     return { ok: false, motivo: 'sem_posicao' };
  if (!posValida(destino))   return { ok: false, motivo: 'fora_do_tabuleiro' };

  // Em linha reta desde 13/09/2026 (distanciaMovimento): o alcance é redondo.
  const dist = custoMovimento(p.pos, destino);
  if (dist === 0) return { ok: false, motivo: 'mesmo_lugar' };
  const mov = movimentoDisponivel(p);
  if (dist > mov) return { ok: false, motivo: 'sem_movimento' };
  if (celulaOcupada(destino, participantes, p)) return { ok: false, motivo: 'celula_ocupada' };
  return { ok: true, dist };
}

/* Aplica o movimento (regra de 13/09/2026, ver movimentoDisponivel):
     1º  desconta as células do mov_rest; NÃO gasta PA
     2º  gasta 1 PA (só do pa_rest) e anda de um passo completo novo
   Histórico: até 30/08/2026 cobrava PA e movimento; depois nenhum PA; em
   13/09/2026 de manhã, 1 PA sempre; à tarde o usuário fixou "uma vez não
   gasta ação, 2 vezes gasta".

   Não muta o participante recebido. */
function moverParticipante(p, destino, participantes) {
  const v = validarMovimento(p, destino, participantes);
  if (!v.ok) return { ok: false, motivo: v.motivo, participante: p };
  const feitos = movimentosFeitos(p);
  const mov = movimentoDisponivel(p);
  return {
    ok: true,
    dist: v.dist,
    participante: {
      ...p,
      pos: { x: destino.x, y: destino.y },
      mov_rest: Math.max(0, mov - v.dist),
      moveu_na_rodada: true,
      movimentos_na_rodada: feitos + 1,
      ...(feitos >= 1 ? { pa_rest: Math.max(0, (p.pa_rest || 0) - 1) } : {}),
    },
  };
}

/* ── CONDUZIR OPONENTE (14/09/2026) ─────────────────────────────────
   "Se o jogador for bem sucedido no teste, ele poderá mover o adversário
   escolhido por 2 rodadas." O texto do banco completa: "move 1 alvo por 5
   metros" — e uma célula é um metro (parseAlcance lê "5 metros" como 5).

   O status `conduzido` mora no adversário e aponta para quem conduz
   (fonte_inst_id). A regra:
     • só quem conduz move, e só na VEZ dele (quem chama confere a vez);
     • uma condução por rodada, de até `casas` células em linha reta;
     • não gasta o movimento nem o PA de ninguém — o custo foi o teste;
     • quem conduz precisa estar de pé; o conduzido não pode estar morto
       nem fora de cena. Desmaiado se arrasta.
   "Já conduziu nesta rodada" fica anotado NO STATUS (conduzido_em =
   rodadas_rest do momento): a contagem desce a cada virada, então a marca
   deixa de bater sozinha na rodada seguinte, sem precisar do número da
   rodada da batalha. */
const CONDUCAO_CASAS_PADRAO = 5;

function statusDeConducao(alvo, condutor) {
  if (!alvo || !condutor || !condutor.inst_id || !Array.isArray(alvo.status_temp)) return null;
  return alvo.status_temp.find((s) => s && s.efeito && s.efeito.tipo === 'conduzido'
    && s.efeito.fonte_inst_id === condutor.inst_id) || null;
}

// Células que `condutor` pode levar `alvo` agora; 0 quando não pode.
function conducaoDisponivel(alvo, condutor) {
  const st = statusDeConducao(alvo, condutor);
  if (!st) return 0;
  if ((condutor.status || 'ativo') !== 'ativo' || condutor.ausente || condutor.fugiu) return 0;
  const stAlvo = alvo.status || 'ativo';
  if (stAlvo === 'morto' || stAlvo === 'desistiu' || alvo.ausente || alvo.fugiu) return 0;
  if (!posValida(alvo.pos)) return 0;
  if (st.efeito.conduzido_em != null && st.efeito.conduzido_em === st.rodadas_rest) return 0;
  const casas = Number(st.efeito.casas);
  return Number.isFinite(casas) && casas > 0 ? casas : CONDUCAO_CASAS_PADRAO;
}

/* Move o conduzido. Devolve { ok, motivo, participante } no molde de
   moverParticipante, com os mesmos códigos de recusa. Não muta nada. */
function conduzirParticipante(alvo, condutor, destino, participantes) {
  const casas = conducaoDisponivel(alvo, condutor);
  if (!casas) return { ok: false, motivo: 'sem_conducao', participante: alvo };
  if (!posValida(destino)) return { ok: false, motivo: 'fora_do_tabuleiro', participante: alvo };
  const dist = custoMovimento(alvo.pos, destino);
  if (dist === 0) return { ok: false, motivo: 'mesmo_lugar', participante: alvo };
  if (dist > casas) return { ok: false, motivo: 'sem_movimento', participante: alvo };
  if (celulaOcupada(destino, participantes, alvo)) return { ok: false, motivo: 'celula_ocupada', participante: alvo };
  const st = statusDeConducao(alvo, condutor);
  return {
    ok: true,
    dist,
    participante: {
      ...alvo,
      pos: { x: destino.x, y: destino.y },
      status_temp: alvo.status_temp.map((s) => (s === st
        ? { ...s, efeito: { ...s.efeito, conduzido_em: s.rodadas_rest } }
        : s)),
    },
  };
}

/* Melhor destino ALCANÇÁVEL na direção do clique.
   ────────────────────────────────────────────────────────────────
   O clique no tabuleiro não precisa mais cair exatamente numa célula
   legal: se o jogador mira longe demais, o token vai até onde o
   movimento restante alcança naquela direção; se a célula mirada está
   ocupada, recua pela mesma reta até a primeira livre.

   Fica na UI, NÃO em validarMovimento: a regra do jogo continua a
   mesma (nada de andar mais que mov_rest, nada de sobrepor token) —
   o que muda é só a mira. validarMovimento segue recusando um destino
   fora de alcance que chegue por outro caminho.

   Devolve null quando não há nenhuma célula boa na direção.

   `passoMax` (14/09/2026, Conduzir Oponente): quando o token é levado por
   outro, o passo não é o movimento dele, e sim o que a condução permite.
   Ausente, vale o movimento do próprio token, como sempre. */
function destinoAlcancavel(p, desejado, participantes, passoMax) {
  if (!p || !posValida(p.pos) || !posValida(desejado)) return null;
  // Distância em linha reta, a mesma de validarMovimento (13/09/2026).
  const dist = distanciaMovimento(p.pos, desejado);
  if (dist === 0) return null;                       // já está lá
  // O passo do PRÓXIMO movimento: o que sobrou no 1º, cheio no 2º (13/09/2026).
  const mov = Number.isFinite(passoMax) ? passoMax : movimentoDisponivel(p);
  // Do mais longe permitido para o mais perto: o primeiro que serve ganha,
  // então um clique legal devolve exatamente a célula clicada.
  for (let d = Math.min(dist, mov); d >= 1; d--) {
    const t = d / dist;
    const c = {
      x: p.pos.x + Math.round((desejado.x - p.pos.x) * t),
      y: p.pos.y + Math.round((desejado.y - p.pos.y) * t),
    };
    // O arredondamento pode estourar o passo; nesse caso pula.
    if (!posValida(c) || custoMovimento(p.pos, c) > mov) continue;
    if (custoMovimento(p.pos, c) === 0) continue;
    if (!celulaOcupada(c, participantes, p)) return c;
  }
  return null;
}

/* A CASA LIVRE MAIS PERTO DO ALVO (30/11/2026). destinoAlcancavel anda em
   linha reta e, sem sobreposição de avatares, um aliado no meio do caminho
   bloqueava todas as casas da reta: o automático ficava parado (o Enviado ao
   lado do Yuldrous, sem chegar ao Vampiro). Aqui vale qualquer casa livre ao
   alcance do passo — a que mais encurta a distância das bordas até o alvo, e
   entre as iguais a de menor custo. Só devolve se chegar mais perto. */
function destinoMaisPerto(p, alvoPos, participantes, passoMax) {
  if (!p || !posValida(p.pos) || !posValida(alvoPos)) return null;
  const mov = Number.isFinite(passoMax) ? passoMax : movimentoDisponivel(p);
  if (!(mov > 0)) return null;
  let melhor = null, melhorDist = distanciaBordas(p.pos, alvoPos), melhorCusto = Infinity;
  for (let dy = -mov; dy <= mov; dy++) for (let dx = -mov; dx <= mov; dx++) {
    if (!dx && !dy) continue;
    const c = { x: p.pos.x + dx, y: p.pos.y + dy };
    if (!posValida(c)) continue;
    const custo = custoMovimento(p.pos, c);
    if (custo === 0 || custo > mov) continue;
    const d = distanciaBordas(c, alvoPos);
    if (d > melhorDist || (d === melhorDist && (melhor == null || custo >= melhorCusto))) continue;
    if (celulaOcupada(c, participantes, p)) continue;
    melhor = c; melhorDist = d; melhorCusto = custo;
  }
  return melhor;
}

/* Preserva as posições ao REMONTAR snapshots (ex.: reabrir a batalha).
   Casa por índice + tipo + ref_id: se o participante daquele índice é o
   mesmo, herda a posição antiga; senão fica sem posição (vai pra bancada). */
function preservarPosicoes(novos, antigos) {
  const ant = antigos || [];
  return (novos || []).map((p, i) => {
    const a = ant[i];
    return (a && a.tipo === p.tipo && a.ref_id === p.ref_id && posValida(a.pos))
      ? { ...p, pos: { x: a.pos.x, y: a.pos.y } }
      : p;
  });
}

/* Distância entre dois PARTICIPANTES (null se algum não está no tabuleiro). */
function distanciaEntre(a, b) {
  if (!a || !b || !posValida(a.pos) || !posValida(b.pos)) return null;
  return distanciaBordas(a.pos, b.pos);
}

/* Alvo alcançável? Participante fora do tabuleiro NÃO bloqueia a ação
   (devolve true) — o tabuleiro é opcional, quem não posicionou joga
   como antes, sem restrição de alcance. */
function alvoNoAlcance(ator, alvo, alcance, { ignoraCobertura = false } = {}) {
  const d = distanciaEntre(ator, alvo);
  if (d == null) return true;
  // Atrás de um obstáculo, o ataque não passa (29/11/2026); o apoio passa.
  if (!ignoraCobertura && ator !== alvo && atrasDeCobertura(ator, alvo)) return false;
  /* Alcance 0 é Pessoal e vale 0 (revisão de 24/09/2026 — o `Math.max(1, …)`
     de antes o transformava em 1, e a magia Pessoal aceitava o vizinho).
     Ausente ou ilegível continua sendo corpo a corpo. */
  const n = Number(alcance);
  const limite = (alcance != null && Number.isFinite(n)) ? Math.max(0, Math.floor(n)) : 1;
  return d <= limite;
}

/* ── AS RÉGUAS NUMERADAS SAÍRAM (27/10/2026) ──────────────────────────
   "No campo de batalha, remova os números que identificam linhas e colunas."
   (usuário)

   Elas nasceram em 13/09/2026 ("numerar colunas e linhas no tabuleiro") e
   viveram um mês e meio. Saem inteiras — e saem bem acompanhadas, porque
   duas engenhocas existiam SÓ para elas:

     `rolagemXY`  o estado que escutava o onScroll do tabuleiro, para as
                  faixas acompanharem o arraste;
     `sobra`      a medida da centralização, com ResizeObserver, para os
                  números não descolarem do grid nas telas largas.

   Nenhuma das duas servia a mais nada — o comentário da `sobra` dizia
   isso com todas as letras. Com as réguas fora, o tabuleiro deixa de
   escutar rolagem e de observar redimensionamento: menos duas assinaturas
   por batalha aberta, e um `.batalha-tabuleiro-quadro` que era uma grade
   de 2×2 só para reservar 22px à esquerda e 18px em cima. */

/* ── Token: avatar redondo + status + nome + barras EF/EH/AR ───────── */

/* Fundo e tinta do rosto do token (17/09/2026): "fundo preto e ícone branco".
   Branco aqui é o #E8DDC6 que a paleta Pedra & Bronze já usa para texto sobre
   escuro (BestTip, .batalha-token-menu) — branco puro sobre preto puro brigaria
   com o resto da tela. As duas moram fora do componente porque o token
   re-renderiza a cada dano, movimento e virada de rodada. */
const TOKEN_FUNDO = '#000000';
const TOKEN_TINTA = '#E8DDC6';

/* ── Selos de estado temporário no token (puro) ────────────────────
   O tabuleiro é a única coisa que todo mundo vê igual. Veneno e sangramento
   são o mesmo mecanismo (dano_por_rodada); o prefixo do id separa os dois
   (statusAplicadoPeloMestre em batalha.jsx). Caído é `sem_acoes`. Evocando é
   o estado da canalização, não um status_temp. */
function selosDoToken(p) {
  const st = Array.isArray(p && p.status_temp) ? p.status_temp.filter(Boolean) : [];
  const idTxt = (s) => (typeof s.id === 'string' ? s.id : '');
  /* As condições da lista de 01/12/2026: Ferido (o antigo Sangrando junto) e
     Envenenado são dano_por_rodada separados pelo prefixo do id; Distraído e
     Silenciado pelo prefixo também. Ícones iguais aos de ICONE_STATUS. */
  const porRodada = st.filter((s) => s.efeito && s.efeito.tipo === 'dano_por_rodada');
  const ehFerida = (s) => idTxt(s).startsWith('sangramento:') || idTxt(s).startsWith('ferido:');
  const ferido = st.some(ehFerida);
  const veneno = porRodada.some((s) => !ehFerida(s));
  const caido = st.some((s) => s.efeito && s.efeito.tipo === 'sem_acoes');
  const distraido = st.some((s) => idTxt(s).startsWith('distraido:'));
  const silenciado = st.some((s) => s.efeito && s.efeito.tipo === 'silenciado');
  const selos = [];
  if (veneno) selos.push({ classe: 'batalha-token-selo-veneno', nome: 'Envenenado', icone: 'ti-mood-look-down', cor: '#7fd66b' });
  if (caido) selos.push({ classe: 'batalha-token-selo-caido', nome: 'Caído', icone: 'ti-mood-look-left', cor: '#e8c26b' });
  if (ferido) selos.push({ classe: 'batalha-token-selo-ferido', nome: 'Ferido', icone: 'ti-mood-nervous', cor: '#d98b5f' });
  if (distraido) selos.push({ classe: 'batalha-token-selo-distraido', nome: 'Distraído', icone: 'ti-mood-unamused', cor: '#b9a6dc' });
  if (silenciado) selos.push({ classe: 'batalha-token-selo-silenciado', nome: 'Silenciado', icone: 'ti-mood-neutral', cor: '#9fb8ff' });
  if (p && p.evocando) selos.push({ classe: 'batalha-token-selo-evocando', nome: 'Evocando', icone: 'ti-sparkles', cor: '#9fb8ff' });
  return selos;
}

// Os quatro estados de VISIBILIDADE_ORDEM (batalha.jsx). Lista local para o
// tabuleiro não depender da ordem de carga; valor desconhecido vira 'clara'.
const ESCURIDAO_NIVEIS = ['clara', 'parcial', 'total', 'magica'];

/* ── Animação de DANO no token (13/09/2026) ─────────────────────────
   "Adicione um efeito animação quando um personagem sofre dano, efeito
   vermelho na EF, efeito verde na EH, e efeito branco na armadura."

   O token é o lugar que Mestre e jogadores veem igual, e o dano chega nele por
   todos os caminhos (golpe, magia, veneno na virada, barra editada, gravação
   de outra tela pelo realtime) — por isso a detecção é por DIFERENÇA de pool
   entre um render e o seguinte, e não um aviso de cada handler.

   Armadura = a RESISTÊNCIA caiu: é o que o golpe acima do limiar gasta. O
   golpe contido inteiro pelo limiar não muda número nenhum e não tem como
   piscar daqui.

   Pool que cai junto com o próprio máximo não é dano: é empréstimo de EH/EF
   devolvido quando a técnica ou a magia expira (expirarEhTemp). */
const FLASH_DANO_MS = 950;

function danoNasPools(antes, depois) {
  const nada = { ef: false, eh: false, armadura: false };
  if (!antes || !depois) return nada;
  const num = (v) => (v == null || v === '' ? null : (Number.isFinite(Number(v)) ? Number(v) : null));
  const caiu = (k) => {
    const a = num(antes[k]); const d = num(depois[k]);
    if (a == null || d == null || d >= a) return false;
    const maxA = num(antes[k + '_max']); const maxD = num(depois[k + '_max']);
    return !(maxA != null && maxD != null && maxD < maxA);
  };
  return { ef: caiu('ef'), eh: caiu('eh'), armadura: caiu('res') };
}

// Devolve { ef, eh, armadura, n } enquanto a animação dura; null fora dela.
// `n` troca a cada golpe, e é a key que reinicia a animação no golpe seguido.
function useFlashDeDano(p) {
  const anterior = useRef(null);
  const timer = useRef(null);
  const [flash, setFlash] = useState(null);
  const chave = p ? [p.inst_id, p.ef, p.eh, p.res, p.ef_max, p.eh_max].join('|') : '';
  useEffect(() => {
    const atual = p ? { inst_id: p.inst_id, ef: p.ef, eh: p.eh, res: p.res, ef_max: p.ef_max, eh_max: p.eh_max } : null;
    const antes = anterior.current;
    anterior.current = atual;
    // Primeiro render e troca de participante não são dano.
    if (!antes || !atual || antes.inst_id !== atual.inst_id) return;
    const d = danoNasPools(antes, atual);
    if (!d.ef && !d.eh && !d.armadura) return;
    setFlash((f) => ({ ...d, n: ((f && f.n) || 0) + 1 }));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setFlash(null), FLASH_DANO_MS);
    // eslint-disable-next-line
  }, [chave]);
  useEffect(() => () => clearTimeout(timer.current), []);
  return flash;
}

/* Fração da EF para o anel do avatar: 0..1, EF negativa (caído-vivo) é vazio.
   null quando não há EF para medir — participante cru da montagem. */
function fracaoEfDoToken(p) {
  const max = Number(p && p.ef_max) || 0;
  if (max <= 0) return null;
  return Math.max(0, Math.min(1, (Number(p.ef) || 0) / max));
}
/* A EH no anel de fora (08/11/2026, usuário: "Adicione a barra verde de
   heroica"). Mesma conta da EF; null quando não há EH (a maioria dos bichos
   pequenos), e aí o anel nem aparece. */
function fracaoEhDoToken(p) {
  const max = Number(p && p.eh_max) || 0;
  if (max <= 0) return null;
  return Math.max(0, Math.min(1, (Number(p.eh) || 0) / max));
}
/* O Karma no terceiro anel (14/11/2026, usuário: "No campo de batalha,
   adicione a barra azul de karma no avatar"). Por fora do da EH, no azul da
   barra de Karma do card (COR_POOL.ka). null sem Karma — quem não tem não
   ganha anel vazio. */
function fracaoKarmaDoToken(p) {
  const max = Number(p && p.karma_max) || 0;
  if (max <= 0) return null;
  return Math.max(0, Math.min(1, (Number(p.karma) || 0) / max));
}

/* `atravessavel` (14/09/2026): com o Mover armado, o token deixa o clique passar
   para a grade — ver o comentário no mapa de tokens do TabuleiroBatalha. */
function TabuleiroToken({ p, meta, size, selecionado, atual, podeSel, onSelect, refAvatar, atravessavel }) {
  const flash = useFlashDeDano(p);
  const m = meta || {};
  const _foto = (typeof fotoDoCombatente === 'function' ? fotoDoCombatente : window.fotoDoCombatente);
  const foto = (typeof _foto === 'function' ? _foto(p, meta ? { [p.tipo + ':' + p.ref_id]: meta } : null) : null) || p.foto_url || m.foto_url || null;
  const inicial = ((p.nome || '?').trim()[0] || '?').toUpperCase();
  /* ÍCONE POR TIPO DE CRIATURA (17/09/2026): "ao invés de mostrar a primeira
     letra do nome da criatura, mostre seu ícone de acordo com seu tipo."

     Cuidado com o nome: `p.tipo` aqui é 'pj' | 'criatura' (o QUE o participante
     é), não o tipo da criatura. O tipo do bestiário viaja como `raca` — o
     snapshot grava `raca: c.tipo` (montarSnapshots) e o metaTokens repete
     isso para a montagem, onde os participantes ainda são crus.

     Só criatura troca a letra pelo desenho: para um PJ, `raca` é Humano/Elfo,
     que não está nesta tabela. E tipo sem ícone mapeado continua na inicial —
     nem todos os tipos do bestiário foram nomeados. */
  const _iconeTipo = (typeof iconeTipoCriatura === 'function' ? iconeTipoCriatura : (typeof window !== 'undefined' && window.iconeTipoCriatura)) || (() => null);
  const iconeCriatura = p.tipo === 'criatura' ? _iconeTipo(p.raca || m.raca) : null;
  const status = p.status || 'ativo';
  const fora = status === 'morto' || status === 'desistiu';
  const grande = size >= 24;
  /* ANEL DA EF (14/09/2026): "Remova as barras debaixo do avatar [...] Mostre
     uma borda do EF ao redor do avatar, é sua EF." As quatro barrinhas (EF,
     EH, resistência, Karma) saíram; ficou a EF, desenhada como a borda do
     próprio avatar — o mesmo traço de SVG com pathLength 100 dos botões de
     pool do card, recolhendo a partir do topo conforme a EF cai. Antes a
     borda era da cor do lado (dourado PJ, vermelho criatura); agora ela é a
     vida. As outras pools seguem no card que o clique abre. */
  const fracaoEf = fracaoEfDoToken(p);
  const pctEf = fracaoEf == null ? 0 : Math.round(fracaoEf * 100);
  const fracaoEh = fracaoEhDoToken(p);
  const pctEh = fracaoEh == null ? 0 : Math.round(fracaoEh * 100);
  const fracaoKa = fracaoKarmaDoToken(p);
  const pctKa = fracaoKa == null ? 0 : Math.round(fracaoKa * 100);

  return React.createElement('div', {
    role: podeSel ? 'button' : undefined,
    tabIndex: podeSel ? 0 : undefined,
    // Sem tooltip com o nome (14/09/2026, pedido do usuário): o nome já está
    // embaixo do avatar. Fica só no aria-label, para leitor de tela.
    'aria-label': p.nome || undefined,
    // Atravessável: o clique segue para a grade (vira destino do movimento).
    onClick: (e) => { if (atravessavel) return; e.stopPropagation(); if (podeSel) onSelect(e); },
    onKeyDown: (e) => {
      if (podeSel && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); onSelect(e); }
    },
    className: 'batalha-token' + (atual ? ' batalha-token--atual' : '') + (flash ? ' is-dano' : '') + (selecionado ? ' is-selecionado' : '')
      + (p.tipo === 'pj' ? ' batalha-token--pj' : ' batalha-token--criatura'),
    style: {
      position: 'relative', width: size, display: 'flex', flexDirection: 'column',
      alignItems: 'center', cursor: podeSel && !atravessavel ? 'pointer' : 'default',
      pointerEvents: atravessavel ? 'none' : 'auto',
    },
  },
    /* EVOCANDO (08/11/2026, usuário: "Quando o combatente estiver evocando
       magia, técnica ou habilidade, aplique um efeito sobre o avatar"). Uma
       aura que gira em volta do avatar, no azul do selo "Evocando", enquanto a
       magia está sendo evocada — a canalização de várias rodadas (evocando) e
       a que sai no fim da rodada (magia_pendente). Fica ATRÁS do anel da vez:
       quem evoca na própria vez mostra os dois. */
    (p.evocando || p.magia_pendente) && React.createElement('span', {
      'aria-hidden': 'true', className: 'batalha-token-evocando',
      style: { width: size + 22, height: size + 22, top: -11, left: '50%', marginLeft: -(size + 22) / 2 },
    }),
    /* A VEZ MAIS CHAMATIVA (10/11/2026, usuário: "hoje brilha o avatar, eu
       quero um brilho mais chamativo"). Um halo de ouro que respira atrás do
       avatar e uma coroa de raios que gira devagar; o anel pulsante continua
       por cima. Só no token de quem tem a vez. */
    atual && React.createElement('span', {
      'aria-hidden': 'true', className: 'batalha-token-vez-aura',
      style: { width: size + 44, height: size + 44, top: -22, left: '50%', marginLeft: -(size + 44) / 2 },
    }),
    // anel pulsante de "é a vez dele"
    atual && React.createElement('span', {
      'aria-hidden': 'true', className: 'batalha-token-vez-ring',
      style: { width: size + 14, height: size + 14, top: -7, left: '50%', marginLeft: -(size + 14) / 2 },
    }),
    /* Anéis de dano, um por pool atingida, na ordem da cascata (EH → armadura
       → EF): o CSS atrasa cada um um pouco, e o golpe que atravessa a EH e
       chega na EF pisca verde e depois vermelho. */
    flash && ['eh', 'armadura', 'ef'].filter((k) => flash[k]).map((k) => React.createElement('span', {
      key: k + ':' + flash.n, 'aria-hidden': 'true',
      className: 'batalha-token-dano-anel batalha-token-dano-anel--' + k,
      style: { width: size + 16, height: size + 16, top: -8, left: '50%', marginLeft: -(size + 16) / 2 },
    })),
    // O avatar e o anel da EF andam juntos: o tranco do dano e a escala da
    // seleção valem para os dois.
    React.createElement('div', {
      ref: refAvatar,
      key: flash ? 'avatar-dano-' + flash.n : 'avatar',
      // Onde nascem os efeitos da revelação (efeitos-da-vez.jsx, 10/11/2026).
      'data-fx-chave': p.inst_id || (p.tipo + ':' + p.ref_id),
      /* O MORTO NÃO SOME (08/11/2026, usuário: "Depois de morto, o avatar some
         da batalha"). O rosto é preto e, a 35% sobre a noite do campo, ele
         desaparecia. Agora fica a 70%, em cinza e com um contorno claro (CSS
         .is-fora): está ali, e se vê que saiu da luta. Desmaiado a 75%. */
      className: 'batalha-token-avatar' + (flash ? ' is-dano' : '') + (fora ? ' is-fora' : '') + (status === 'desmaiado' ? ' is-desmaiado' : ''),
      style: {
        position: 'relative', width: size, height: size, flex: 'none',
        opacity: fora ? 0.7 : (status === 'desmaiado' ? 0.75 : 1),
        transform: selecionado ? 'scale(1.12)' : 'none',
        transition: 'transform .15s ease, opacity .2s ease',
      },
    },
      React.createElement('div', {
        className: 'batalha-token-rosto',
        style: {
          position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden',
          /* Sem sombra nem contorno dourado (14/09/2026): "Remova a sombra
             dourada do avatar, deixe apenas o pulsar para indicar de quem é a
             vez." O selecionado continua maior (scale no avatar, acima). */
          boxShadow: '0 1px 4px rgba(0,0,0,.5)',
          /* Preto liso (17/09/2026): "O avatar dos combatentes deve ser fundo
             preto e ícone branco, (com exceção daqueles que possuem foto)."
             Era um gradiente bronze com o glifo escuro por cima, e os ícones
             de tipo de criatura — que nasceram dois dias antes — ficavam de
             traço fino sobre fundo médio. A exceção da foto se resolve
             sozinha: ela cobre o rosto inteiro (objectFit cover). */
          background: TOKEN_FUNDO,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        },
      }, foto
        ? React.createElement('img', {
            src: foto, alt: '', draggable: false,
            style: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' },
          })
        : iconeCriatura
        ? React.createElement('i', {
            className: 'ti ' + iconeCriatura,
            'aria-hidden': 'true',
            style: {
              color: TOKEN_TINTA, lineHeight: 1, userSelect: 'none',
              // Um pouco menor que a letra: o glifo do ícone ocupa a caixa
              // inteira, a letra não.
              fontSize: Math.max(10, Math.round(size * 0.44)),
            },
          })
        : React.createElement('span', {
            style: {
              fontFamily: 'var(--font-title)', fontWeight: 700, color: TOKEN_TINTA,
              fontSize: Math.max(10, Math.round(size * 0.48)), lineHeight: 1, userSelect: 'none',
            },
          }, inicial),
        // Véu de cor por cima do rosto: o "acerto" que se lê de longe.
        flash && ['eh', 'armadura', 'ef'].filter((k) => flash[k]).map((k) => React.createElement('span', {
          key: 'veu-' + k, 'aria-hidden': 'true',
          className: 'batalha-token-dano-veu batalha-token-dano-veu--' + k,
        }))),
      fracaoEf != null && React.createElement('svg', {
        key: flash && flash.ef ? 'ef-dano-' + flash.n : 'ef',
        className: 'batalha-token-ef' + (flash && flash.ef ? ' is-dano-ef' : '') + (pctEf === 0 ? ' vazia' : ''),
        viewBox: '0 0 100 100', 'aria-hidden': 'true', focusable: 'false', 'data-pct': pctEf,
        style: { position: 'absolute', inset: -4, width: size + 8, height: size + 8, pointerEvents: 'none', overflow: 'visible' },
      },
        React.createElement('circle', { className: 'batalha-token-ef-trilho', cx: 50, cy: 50, r: 47, pathLength: 100 }),
        React.createElement('circle', {
          className: 'batalha-token-ef-nivel', cx: 50, cy: 50, r: 47, pathLength: 100,
          strokeDasharray: pctEf + ' 100', transform: 'rotate(-90 50 50)',
        })),
      /* O anel da EH, por fora do da EF, no verde da barra de EH. Saiu em
         30/11/2026 (usuário: "Não mostre a barra de karma e barra de eh no
         avatar, apenas a barra de ef"): o avatar leva só o anel da EF. */
      false && fracaoEh != null && React.createElement('svg', {
        key: flash && flash.eh ? 'eh-dano-' + flash.n : 'eh',
        className: 'batalha-token-eh' + (flash && flash.eh ? ' is-dano-eh' : '') + (pctEh === 0 ? ' vazia' : ''),
        viewBox: '0 0 100 100', 'aria-hidden': 'true', focusable: 'false', 'data-pct': pctEh,
        style: { position: 'absolute', inset: -9, width: size + 18, height: size + 18, pointerEvents: 'none', overflow: 'visible' },
      },
        React.createElement('circle', { className: 'batalha-token-eh-trilho', cx: 50, cy: 50, r: 47, pathLength: 100 }),
        React.createElement('circle', {
          className: 'batalha-token-eh-nivel', cx: 50, cy: 50, r: 47, pathLength: 100,
          strokeDasharray: pctEh + ' 100', transform: 'rotate(-90 50 50)',
        })),
      /* O anel do Karma, por fora do da EH — saiu junto (30/11/2026). */
      false && fracaoKa != null && React.createElement('svg', {
        key: 'ka',
        className: 'batalha-token-ka' + (pctKa === 0 ? ' vazia' : ''),
        viewBox: '0 0 100 100', 'aria-hidden': 'true', focusable: 'false', 'data-pct': pctKa,
        style: { position: 'absolute', inset: -14, width: size + 28, height: size + 28, pointerEvents: 'none', overflow: 'visible' },
      },
        React.createElement('circle', { className: 'batalha-token-ka-trilho', cx: 50, cy: 50, r: 47, pathLength: 100 }),
        React.createElement('circle', {
          className: 'batalha-token-ka-nivel', cx: 50, cy: 50, r: 47, pathLength: 100,
          strokeDasharray: pctKa + ' 100', transform: 'rotate(-90 50 50)',
        }))),
    // selo de status (caveira / zzz / bandeira) — com nome, para leitor de
    // tela e para quem pergunta "o que é isso" (13/09/2026).
    // Também sai (30/11/2026): nenhum ícone de status sobre o avatar — o morto
    // já é cinza, o desmaiado já se vê no card.
    false && status !== 'ativo' && size >= 18 && React.createElement('span', {
      className: 'batalha-token-selo-estado', role: 'img',
      'aria-label': status === 'morto' ? 'Morto' : status === 'desmaiado' ? 'Desmaiado' : 'Desistiu',
      style: { position: 'absolute', top: -4, right: -6, lineHeight: 1, fontSize: Math.max(10, Math.round(size * 0.32)) },
    }, React.createElement('i', {
      className: 'ti ' + (status === 'morto' ? 'ti-skull' : status === 'desmaiado' ? 'ti-zzz' : 'ti-flag'),
      'aria-hidden': 'true', style: { color: '#f2e8d5', textShadow: '0 1px 2px #000' },
    })),
    /* Selos de estado temporário (veneno, sangrando, caído, evocando), na
       coluna da esquerda, um embaixo do outro (13/09/2026). */
    /* SEM SELO EM CIMA DO AVATAR (30/11/2026, usuário: "Eu não quero ícone de
       status em cima do avatar, o ícone de status fica apenas no card lateral
       direito"). selosDoToken segue existindo para quem lê o estado. */
    true ? null : selosDoToken(p).map((selo, k) => React.createElement('span', {
      key: selo.classe, className: selo.classe, role: 'img', 'aria-label': selo.nome,
      style: { position: 'absolute', top: -4 + k * Math.max(10, Math.round(size * 0.34)), left: -6,
        lineHeight: 1, fontSize: Math.max(10, Math.round(size * 0.32)) },
    }, React.createElement('i', {
      className: 'ti ' + selo.icone, 'aria-hidden': 'true', style: { color: selo.cor, textShadow: '0 1px 2px #000' },
    }))),
    // nome (só quando o zoom dá espaço). As barras que vinham embaixo saíram
    // em 14/09/2026 — a EF virou o anel do avatar.
    grande && React.createElement('div', {
      className: 'batalha-token-nome',
      style: {
        // Um pouco maior desde 14/09/2026 (era size × 0.26): ~12px no zoom padrão.
        // marginTop 12 (era 6): mais longe do avatar (30/11/2026, usuário: "muito colado").
        pointerEvents: 'none', marginTop: 12, textAlign: 'center', maxWidth: size * 2.6, lineHeight: 1.12,
        fontFamily: 'var(--font-body)', fontSize: Math.max(9, Math.round(size * 0.32)),
        color: 'var(--foreground, #f2e8d5)', textShadow: '0 1px 2px rgba(0,0,0,.85)',
        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
      },
    }, (p.nome || '').split(' ')[0])
  );
}

/* ── Menu do participante (popover ancorado no avatar) ─────────────────
   Substitui o card do roster. Vai pro body via portal porque o scroll do
   tabuleiro é overflow:hidden — dentro dele o menu seria cortado assim que
   o token estivesse perto de uma borda, que é justamente onde a maioria
   dos tokens começa a batalha.

   A âncora é o RECT do token, remedido a cada scroll/pan/resize: o token
   se move (movimento, virada de rodada) e o tabuleiro é panorâmico, então
   uma posição congelada no clique descolaria do avatar.                */
/* Onde abrir o menu do token (puro).
   ────────────────────────────────────────────────────────────────────
   Prefere colar no token — abaixo, senão acima. Mas quando o menu não cabe
   em NENHUM dos dois lados, ele desgruda e se prende ao viewport, inteiro,
   em vez de se espremer na fresta que sobrou.

   Era essa a fonte da barra de rolagem no painel de Ação (pedido do usuário,
   01/09/2026): o `maxH` saía do espaço entre o token e a borda, com piso de
   140px. O painel de Ação passa de 300px — abas, dois selects, prévia de
   efeito e rodapé — então todo token na metade de baixo do tabuleiro abria
   um painel cortado, com rolagem interna. Agora o teto é a JANELA, e só há
   rolagem quando o painel é maior que ela.

   Devolve { modo: 'abaixo'|'acima'|'preso', y, maxH }.
   Cobertura: 12-batalha/tabuleiro.test.js. */
function posicionarMenu(rect, alturaMenu, alturaJanela, margem = 12) {
  const maxH = Math.max(140, alturaJanela - margem * 2);
  const abaixo = alturaJanela - rect.bottom - margem;
  const acima  = rect.top - margem;
  if (alturaMenu <= abaixo) return { modo: 'abaixo', y: rect.bottom + 8, maxH };
  if (alturaMenu <= acima)  return { modo: 'acima',  y: rect.top - 8,    maxH };
  // Não cabe colado: centra na janela e garante que nenhuma ponta saia dela.
  // Se nem assim couber (painel > janela), encosta no topo e aí sim rola.
  const y = Math.max(margem, Math.min(
    Math.round((alturaJanela - alturaMenu) / 2),
    alturaJanela - alturaMenu - margem
  ));
  return { modo: 'preso', y, maxH };
}

function TabuleiroMenu({ alvoEl, onFechar, rotuloFechar, rotuloVoltar, travado, aoVoltar, children }) {
  const caixaRef = useRef(null);
  const [geo, setGeo] = useState(null);

  const medir = React.useCallback(() => {
    const el = alvoEl && alvoEl.current;
    if (!el || !el.isConnected) { setGeo(null); return; }
    const r = el.getBoundingClientRect();
    // scrollHeight, não offsetHeight: offsetHeight já vem cortado pelo maxH
    // aplicado no render anterior, e decidir a colocação com a altura cortada
    // manteria o menu preso na fresta pra sempre. O que interessa é o tamanho
    // que o conteúdo QUER ter.
    const caixa = caixaRef.current;
    const alturaMenu = caixa
      ? Math.max(caixa.offsetHeight, caixa.scrollHeight)
      : 260;
    const pos = posicionarMenu(r, alturaMenu, window.innerHeight);
    const g = {
      x: r.left + r.width / 2,
      y: pos.y,
      paraCima: pos.modo === 'acima',
      maxH: pos.maxH,
    };
    // Preserva a referência quando nada mudou: o layout effect roda a cada
    // render (children muda de identidade sempre) e um objeto novo aqui
    // realimentaria o render em loop.
    setGeo((ant) => (ant && ant.x === g.x && ant.y === g.y
      && ant.paraCima === g.paraCima && ant.maxH === g.maxH) ? ant : g);
  }, [alvoEl]);

  React.useLayoutEffect(medir, [medir, children]);

  useEffect(() => {
    const aoMexer = () => medir();
    // capture:true pega o scroll do container do tabuleiro (não borbulha).
    window.addEventListener('scroll', aoMexer, true);
    window.addEventListener('resize', aoMexer);
    const aoTeclar = (e) => { if (e.key === 'Escape' && !travado) onFechar(); };
    window.addEventListener('keydown', aoTeclar);
    // Fechar ao clicar fora é listener no documento, NÃO um véu por cima da
    // tela: um véu comeria o clique na célula de destino e o movimento —
    // função central do tabuleiro — pararia de funcionar com o menu aberto.
    // Por isso o tabuleiro inteiro é zona neutra: mover fecha o menu
    // sozinho (onMover desarma o movimento) e trocar de token só troca o
    // menu de dono.
    //
    // ⚠️ A lista abaixo precisa citar TODA UI que o menu abre por PORTAL.
    // Portal quebra a contenção do DOM: o dropdown de estado e o tooltip são
    // disparados de dentro do menu mas nascem fora dele, então
    // `closest('.batalha-token-menu')` não os alcança e o clique parecia
    // "clique fora". Quem adicionar um portal novo aqui dentro tem que
    // incluí-lo nesta lista.
    //
    // O caso que deu origem a isto foi o Confirmar da rolagem (30/08/2026):
    // fechava o menu, o AcaoPanel desmontava e o d20 sumia junto com o estado
    // dele — o Mestre tinha que rolar de novo. Esse caso não passa mais por
    // aqui: desde 17/09/2026 o painel de Ação é um ModalShell (AcaoModal), e
    // ModalShell não fecha por clique fora, de propósito. `.dado-overlay-backdrop`
    // fica na lista porque a rolagem também é usada FORA do painel de Ação.
    const FORA_MAS_NOSSO = [
      '.batalha-token-menu',            // o próprio menu
      '.batalha-tabuleiro-wrap',        // o grid: mover e trocar de token
      '.batalha-estado-drop-portal',    // dropdown de estado (portal)
      '.dado-overlay-backdrop',         // overlay da rolagem (portal)
      '.mn-tip',                        // tooltip (portal, pointer-events auto)
      '.select-pill-drop-portal',       // lista do SelectPill (portal)
    ];
    const aoApontar = (e) => {
      if (travado) return;
      const t = e.target;
      if (t && t.closest && FORA_MAS_NOSSO.some((sel) => t.closest(sel))) return;
      onFechar();
    };
    document.addEventListener('pointerdown', aoApontar, true);
    return () => {
      window.removeEventListener('scroll', aoMexer, true);
      window.removeEventListener('resize', aoMexer);
      window.removeEventListener('keydown', aoTeclar);
      document.removeEventListener('pointerdown', aoApontar, true);
    };
  }, [medir, onFechar, travado]);

  if (!geo) return null;

  return ReactDOM.createPortal(
    React.createElement('div', {
      ref: caixaRef,
      className: 'batalha-token-menu' + (geo.paraCima ? ' para-cima' : ''),
      role: 'dialog',
      style: { left: geo.x, top: geo.y, maxHeight: geo.maxH },
      onMouseDown: (e) => e.stopPropagation(),
      onClick: (e) => e.stopPropagation(),
    },
      // Travado: o X some. Não basta desabilitar — um X cinza convida ao
      // clique e não explica nada; o painel já diz no rodapé por que a saída
      // sumiu ("já rolou, continue em Atacar").
      // Com `aoVoltar`, o X VOLTA em vez de fechar (03/09/2026, a pedido do
      // usuário): o painel de Ação toma o card inteiro, e fechar tudo pra
      // voltar às ações iniciais obrigava a reabrir o token. Um passo atrás
      // por clique — no primeiro nível aoVoltar vem null e o X fecha, como
      // sempre fez, então continua existindo caminho pra sair.
      !travado && React.createElement('button', {
        className: 'batalha-token-menu-fechar', type: 'button',
        onClick: aoVoltar || onFechar,
        'aria-label': aoVoltar ? (rotuloVoltar || rotuloFechar) : rotuloFechar,
      }, React.createElement('i', { className: 'ti ti-x', 'aria-hidden': 'true' })),
      children
    ),
    // Portal DENTRO de .menestrel-ui, não no body: o conteúdo do menu é o
    // mesmo markup do card (.batalha-fighter, .batalha-pools, .batalha-stat)
    // e todas essas regras são escopadas em "#root .menestrel-ui". No body
    // o menu sairia sem estilo nenhum. Mesmo alvo que o PortalTooltip usa.
    document.querySelector('.menestrel-ui') || document.body
  );
}

/* ── Tabuleiro ─────────────────────────────────────────────────────────
   entradas       : [{ p: participante, i: índice }]
   meta           : { 'tipo:ref_id': { foto_url, raca } } — enriquecimento
   podeSelecionar : (p) => bool
   alcanceDe      : (p) => células a destacar (o movimento restante), ou null
   onMover        : (p, indice, destino) => bool  (true = consumiu o clique)
   aviso          : string — motivo da última recusa de movimento, exibido
                    acima do grid (substituiu a legenda de seleção).
   menuTravado    : bool — enquanto true o menu NÃO fecha por nenhuma via (X,
                    Escape, clique fora, clique na grade, clique em outro
                    token). Existe por causa da regra "rolou, não rola de
                    novo": o d20 morava no estado do painel de Ação, que morava
                    DENTRO do menu, e fechar o menu desmontava o painel — o
                    resultado sumia e dava pra escapar da ação sem gastar PA.
                    Desde 17/09/2026 o painel é um ModalShell à parte
                    (AcaoModal, batalha.jsx) e quem o tranca é o `travado` DELE;
                    as duas views continuam passando `rolagemPendente` aqui
                    porque o card do token também não deve fechar no meio de
                    uma rolagem.
   menuVoltar     : (p, indice) => (() => void) | null — quando devolve uma
                    função, o X do menu VOLTA um nível em vez de fechar o menu.
                    Devolvendo null o X fecha normalmente, como sempre fez.
                    É por participante, e não global, pelo mesmo motivo que
                    menuDe é: o conteúdo do menu pertence a UM lutador. Com um
                    valor global, abrir um nível em quem está na vez e depois
                    clicar noutro token deixaria o X daquele outro card
                    "voltando" para algo que nem está na tela — e o card
                    ficaria sem saída nenhuma.
                    Escape e clique fora seguem fechando o menu inteiro em
                    qualquer nível: são gestos de "sair", não de "voltar".
                    ⚠️ NINGUÉM passa esta prop hoje: o único nível que existia
                    era o painel de Ação, que saiu do menu em 17/09/2026. A
                    capacidade fica porque é genérica e testada
                    (tabuleiro-menu.test.jsx).
   menuDe         : (p, indice, fechar, armarMovimento) => ReactNode — conteúdo
                    do menu. `armarMovimento` é null quando o participante não
                    pode mover; quando existe, é o "Mover" (fecha o menu e
                    libera a grade) que o chamador põe junto das ações dele.
                    O menu em si é o SUBSTITUTO
                    dos cards do roster (removidos em 30/08/2026): tudo o que
                    ficava no card mora aqui agora.
   O clique no token faz as duas coisas de uma vez: abre o menu E arma o
   movimento (quando podeSelecionar deixa) — clicar numa célula move e fecha
   o menu. Por isso, havendo menuDe, o token é clicável para TODO
   participante, inclusive os que ninguém pode mover: sem os cards, o avatar
   virou o único caminho até as pools e as ações de quem não está na vez. */
/* movendoControlado / onMovendoChange (12/09/2026): quem está ARMADO pra
   posicionar pode vir de fora. Na montagem da batalha o Mestre escolhe pelo
   ícone ao lado do nome, na lista do topo, e não mais pela bancada — que
   `semBancada` esconde. Sem as duas props, o tabuleiro guarda a seleção
   sozinho, como sempre. */
function TabuleiroBatalha({
  entradas, meta, podeSelecionar, alcanceDe, onMover, salvando, isEn, tb,
  abrirTip, fecharTip, menuDe, aviso, menuTravado, menuVoltar,
  movendoControlado, onMovendoChange, semBancada, abrirMenu, visibilidade, ambiente, rodada,
  painelEl, selecionado, onSelecionar, obstaculos = null, treino = false,
}) {
  /* PAINEL FIXO (23/10/2026, redesenho da batalha): com `painelEl`, o conteúdo
     do menu não abre num popover sobre o token — mora no painel da direita,
     sempre aberto. Quem está escolhido vem de fora (`selecionado`, índice) e
     muda por `onSelecionar` — a lista de iniciativa da esquerda também escolhe.
     Clicar na grade ou mover não "fecha" nada: o painel fica. */
  const externo = !!painelEl && typeof onSelecionar === 'function';
  /* A RODADA NO TRILHO (01/12/2026, usuário: "o trilho superior vai aparecer
     inline com 'rodada 1', e centralizado com ele. Isso quer dizer que o campo
     de batalha e o card à direita vão ocupar a tela toda verticalmente"). O
     trilho de cada tela de luta (Mestre, Arena, Jogador) tem a vaga
     #batalha-rodada-vaga; com ela na tela, a rodada mora lá. Sem ela, segue
     flutuando no topo do campo. */
  const vagaRodada = (typeof useAlvoPortal === 'function' ? useAlvoPortal : window.useAlvoPortal)('batalha-rodada-vaga');
  /* AS FALAS EM BALÃO (30/11/2026, usuário: "As falas dos combatentes devem
     aparecer em um balão no próprio campo de batalha, saindo do seu
     avatar"). A Central de Mensagens (10-shell) avisa por 'menestrel:fala'
     quando a fala chega — já depois da revelação, quando há cortina —, e o
     balão fica FALA_BALAO_MS sobre o avatar de quem falou. Uma fala por
     combatente: a nova substitui a dele. */
  const [falas, setFalas] = useState([]);
  useEffect(() => {
    let vivo = true;
    const timers = [];
    const ouvir = (ev) => {
      const d = (ev && ev.detail) || {};
      if (!d.instId || !d.texto) return;
      const id = String(Date.now()) + Math.random();
      setFalas((prev) => [...prev.filter((f) => f.instId !== d.instId), { id, instId: d.instId, texto: d.texto, gesto: !!d.gesto }]);
      timers.push(setTimeout(() => { if (vivo) setFalas((prev) => prev.filter((f) => f.id !== id)); }, FALA_BALAO_MS));
    };
    window.addEventListener('menestrel:fala', ouvir);
    return () => { vivo = false; timers.forEach(clearTimeout); window.removeEventListener('menestrel:fala', ouvir); };
  }, []);
  // Duas coisas distintas, e essa distinção é o ponto: o menu é um popover
  // que cobre parte do tabuleiro, então enquanto ele está aberto o clique na
  // grade não chega no destino — ele acerta o menu. Por isso abrir o menu NÃO
  // arma mais o movimento; quem arma é o botão "Mover" de dentro dele, que
  // fecha o menu e libera a grade.
  /* O menu aberto e o Mover armado guardam QUEM, não a posição na lista
     (revisão de 24/09/2026). A virada de rodada reordena os participantes por
     velocidade, e uma atualização vinda de outra tela chegava com o menu
     aberto: guardado pelo índice, o menu trocava de dono sozinho e o Mover ia
     para quem caísse naquele índice. Por fora a API continua em índices —
     `menuAberto`/`movendo` abaixo são derivados da chave a cada render. */
  const chaveDe = (p) => (p ? (p.inst_id || (p.tipo + ':' + p.ref_id)) : null);
  const idxDaChave = (ch) => {
    if (ch == null) return null;
    const e = entradas.find((x) => chaveDe(x.p) === ch);
    return e ? e.i : null;
  };
  const chaveDoIdx = (i) => {
    if (i == null) return null;
    const e = entradas.find((x) => x.i === i);
    return e ? chaveDe(e.p) : null;
  };
  const [menuChave, setMenuChave] = useState(null);
  const menuAberto = externo ? (selecionado ?? null) : idxDaChave(menuChave);   // índice com menu aberto (derivado)
  const setMenuAberto = (v) => {
    if (externo) {
      const novo = typeof v === 'function' ? v(menuAberto) : v;
      if (novo != null) onSelecionar(novo);   // o painel não fecha
      return;
    }
    setMenuChave((prev) => {
      const novo = typeof v === 'function' ? v(idxDaChave(prev)) : v;
      return chaveDoIdx(novo);
    });
  };
  const [movendoChave, setMovendoChave] = useState(null);
  const controlado = movendoControlado !== undefined && typeof onMovendoChange === 'function';
  // Controlado (montagem, onde ninguém reordena) segue em índice, como antes.
  const movendo = controlado ? movendoControlado : idxDaChave(movendoChave);
  // Aceita valor ou função, como o setState que ele substitui.
  const setMovendo = (v) => {
    if (!controlado) {
      setMovendoChave((prev) => chaveDoIdx(typeof v === 'function' ? v(idxDaChave(prev)) : v));
      return;
    }
    onMovendoChange(typeof v === 'function' ? v(movendoControlado) : v);
  };
  const scrollRef = useRef(null);
  /* O CAMPO OCUPA A ÁREA DELE (08/11/2026, usuário: "o quadriculado pode
     ocupar toda a tela destinada a ele"). A casa tinha 20px fixos (TAB_CELULA
     × zoom 0,5): 50×35 casas davam 1000×700, e numa área maior sobrava faixa
     fora do campo; numa menor, o campo rolava. Agora a casa é a MAIOR que
     faz o campo inteiro caber na moldura — as 50×35 posições (regra de
     17/09/2026) continuam as mesmas, só o tamanho de cada uma acompanha a
     tela. Sem medida (antes da montagem, ou num ambiente sem layout), vale o
     tamanho de antes. */
  const [caixa, setCaixa] = useState(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const medir = () => setCaixa({ w: el.clientWidth, h: el.clientHeight });
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Um ref por token (chave = índice do participante), para o menu se ancorar
  // no avatar. Guardado em Map porque a lista muda de tamanho entre rodadas.
  const tokenRefs = useRef(new Map());
  const refDoToken = React.useCallback((i) => {
    let r = tokenRefs.current.get(i);
    if (!r) { r = React.createRef(); tokenRefs.current.set(i, r); }
    return r;
  }, []);
  const fecharMenu = React.useCallback(() => { if (!externo) setMenuChave(null); }, [externo]);
  /* Abrir o menu de um token por fora (13/09/2026): a magia canalizada que
     ficou pronta abria o painel de quem evoca na vez dele. `abrirMenu` é
     { i, chave }; a chave muda uma vez por ocasião, e só aí o menu abre.

     ⚠️ NINGUÉM passa esta prop hoje. O caso de uso era esse — e, desde
     17/09/2026, a magia pronta abre o AcaoModal direto (pelo `acaoOpen` das
     duas views), não o popover. Abrir o popover junto deixaria um card atrás
     do backdrop do modal. A capacidade fica porque é barata e o gatilho
     "abrir o menu de alguém por fora" tende a voltar. */
  const chaveAbrirMenu = abrirMenu ? abrirMenu.chave : null;
  useEffect(() => {
    if (abrirMenu && abrirMenu.i != null) { setMovendo(null); setMenuAberto(abrirMenu.i); }
    // eslint-disable-next-line
  }, [chaveAbrirMenu]);
  // "Mover": fecha o menu e deixa o token armado. O clique seguinte na grade
  // é que move.
  // Sem useCallback: setMovendo lê a lista ATUAL para traduzir índice em chave.
  // O segundo clique em Mover DESARMA (30/11/2026, usuário: "Ao clicar em
  // 'mover' pela segunda vez, desabilita a movimentação").
  const armarMovimento = () => {
    setMovendo(movendo === menuAberto ? null : menuAberto);
    if (!externo) setMenuChave(null);
  };

  const celPadrao = TAB_CELULA * TAB_ZOOMS[TAB_ZOOM_PADRAO];
  const encaixado = !!(caixa && caixa.w > 0 && caixa.h > 0);
  /* FOLGA EM VOLTA DO CAMPO (08/11/2026): encaixado rente à moldura, o token
     da última casa (anel de vez, nome embaixo) passava da borda e a moldura,
     que tem overflow:hidden, o cortava — "Goblin" virava "oblin". A casa é
     calculada sobre a área menos uma margem: dos lados, o anel; embaixo, o
     nome. */
  const FOLGA_X = 16, FOLGA_Y = 28;
  /* A LARGURA PRIMEIRO (30/11/2026, usuário: "O campo de batalha ainda não está
     ocupando toda a largura da página de forma otimizada"). A casa era a maior
     que cabia nas DUAS direções: numa área um pouco mais baixa que o campo, ele
     encolhia pela altura e sobrava uma faixa dos lados. Agora a casa enche a
     largura sempre que o que passar da altura for pouco (até 12%) — o resto se
     vê pelo arraste; passou disso, vale a conta das duas direções. */
  const celPelaLargura = encaixado ? (caixa.w - FOLGA_X) / TAB_COLS : 0;
  const celPelaAltura = encaixado ? (caixa.h - FOLGA_Y) / TAB_ROWS : 0;
  const celEncaixada = encaixado
    ? Math.max(8, celPelaLargura * TAB_ROWS <= (caixa.h - FOLGA_Y) * 1.12 ? celPelaLargura : Math.min(celPelaLargura, celPelaAltura))
    : celPadrao;
  /* ZOOM (08/11/2026, usuário: "Permita que o jogador/mestre consiga dar
     zoom no campo de batalha"). O fator multiplica a casa encaixada: 1 é o
     campo inteiro na moldura; acima disso ele passa da moldura e o arraste
     (pan, abaixo) passeia por ele. A roda do mouse aproxima mantendo parado
     o ponto sob o cursor; os botões no canto aproximam pelo centro, e o
     "ajustar" volta ao campo inteiro. */
  const [zoom, setZoom] = useState(1);
  const cel = celEncaixada * zoom;
  /* O AVATAR NÃO CRESCE COM O ZOOM (08/11/2026, usuário: "O espaço que o
     avatar tem ao dar zoom precisa mudar, ou seja, eu quero ver o espaço
     entre os combatentes"). O tamanho sai da casa ENCAIXADA (zoom 1); as
     posições seguem a casa com zoom. Aproximar afasta os avatares e mostra
     o chão entre eles, em vez de só ampliar a mesma cena. */
  /* NO TOQUE, O AVATAR TEM TAMANHO DE DEDO (30/11/2026, usuário: "Melhore a
     visualização para tablets e celulares"). Num celular de 390px a casa
     encaixada tem ~5px e o avatar caía no piso de 14px — pequeno demais para
     tocar. Com ponteiro grosso o piso é 26px; o zoom inicial (abaixo) afasta
     os vizinhos para eles não se encostarem. */
  const toque = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia('(pointer: coarse)').matches;
  const tamanhoToken = Math.max(toque ? 26 : 14, Math.round(TAB_TOKEN_ESCALA * celEncaixada * 0.95));
  // Vão entre vizinhos = TAB_TOKEN × casa × zoom − avatar ⇒ zoom = (vão + avatar) / (TAB_TOKEN × casa).
  const zoomMax = Math.max(TAB_ZOOM_MAX,
    Math.ceil(((TAB_ZOOM_VAO_PX + tamanhoToken) / (TAB_TOKEN * Math.max(1, celEncaixada))) * 10) / 10);
  /* O avatar NÃO encolhe com o zoom (08/11/2026, usuário: "Eu não quero que o
     avatar diminua no zoom, apenas se distancie") — durou um deploy. O
     tamanho é sempre o da casa encaixada; só as distâncias crescem. */
  const tamanhoNoZoom = tamanhoToken;
  /* O ZOOM INICIAL NA TELA PEQUENA (30/11/2026): quando o campo inteiro só
     cabe com casas miúdas, a mesa abre aproximada — o bastante para dois
     vizinhos (2 casas) não se sobreporem — e o arraste passeia pelo resto.
     Acompanha a medida da moldura (a primeira pode ser provisória) até quem
     joga mexer no zoom; daí em diante o zoom é dele. */
  const zoomTocado = useRef(false);
  useEffect(() => {
    if (zoomTocado.current || !encaixado) return;
    // Só quando o piso do avatar passou do tamanho natural da casa (tela pequena).
    const natural = Math.round(TAB_TOKEN_ESCALA * celEncaixada * 0.95);
    const pelaFicha = tamanhoToken > natural ? (tamanhoToken * 1.2) / (TAB_TOKEN * Math.max(1, celEncaixada)) : 1;
    /* Em pé (celular, tablet em retrato) o campo cabe pela largura e sobra a
       metade de baixo vazia: abre preenchendo a ALTURA, e o arraste mostra as
       laterais. "Ocupar mais a tela" (30/11/2026). */
    // Só EM PÉ (altura maior que a largura): no computador deitado isto
    // aproximava o campo e o fazia passar da tela (30/11/2026).
    const pelaAltura = caixa.h > caixa.w ? (caixa.h - FOLGA_Y) / (TAB_ROWS * Math.max(1, celEncaixada)) : 1;
    const minimo = Math.max(pelaFicha, pelaAltura > 1.25 ? pelaAltura : 1);
    setZoom(minimo > 1.05 ? Math.min(zoomMax, Math.floor(minimo * 10) / 10) : 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encaixado, caixa && caixa.w, caixa && caixa.h]);
  const focoZoom = useRef(null);   // { fx, fy, cx, cy }: o ponto (em casas) que fica sob (cx, cy)
  const zoomPara = (novo, cx, cy) => {
    zoomTocado.current = true;
    const el = scrollRef.current;
    const z = Math.max(TAB_ZOOM_MIN, Math.min(zoomMax, Math.round(novo * 100) / 100));
    if (z === zoom) return;
    if (el) {
      const px = cx != null ? cx : el.clientWidth / 2;
      const py = cy != null ? cy : el.clientHeight / 2;
      const grid = el.firstElementChild;
      const gx = grid ? grid.offsetLeft : 0, gy = grid ? grid.offsetTop : 0;
      focoZoom.current = { fx: (el.scrollLeft + px - gx) / cel, fy: (el.scrollTop + py - gy) / cel, cx: px, cy: py };
    }
    setZoom(z);
  };
  React.useLayoutEffect(() => {
    const el = scrollRef.current, f = focoZoom.current;
    focoZoom.current = null;
    if (!el || !f) return;
    const grid = el.firstElementChild;
    const gx = grid ? grid.offsetLeft : 0, gy = grid ? grid.offsetTop : 0;
    el.scrollLeft = Math.max(0, f.fx * cel + gx - f.cx);
    el.scrollTop = Math.max(0, f.fy * cel + gy - f.cy);
  }, [cel]);
  // Roda do mouse: listener nativo, não passivo, para a página não rolar junto.
  const zoomRef = useRef(zoomPara);
  zoomRef.current = zoomPara;
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return undefined;
    const aoRodar = (ev) => {
      ev.preventDefault();
      const r = el.getBoundingClientRect();
      const passo = ev.deltaY < 0 ? TAB_ZOOM_PASSO : 1 / TAB_ZOOM_PASSO;
      zoomRef.current(zoomAtual.current * passo, ev.clientX - r.left, ev.clientY - r.top);
    };
    el.addEventListener('wheel', aoRodar, { passive: false });
    return () => el.removeEventListener('wheel', aoRodar);
  }, []);
  const zoomAtual = useRef(zoom);
  zoomAtual.current = zoom;
  /* OS ATALHOS DO NAVEGADOR VIRAM O ZOOM DO CAMPO (08/11/2026). O usuário
     aproximava com Ctrl + / Ctrl − / Ctrl + roda — o zoom do NAVEGADOR, que
     amplia a página inteira com os avatares juntos, e por isso eles nunca se
     afastavam. Com o campo na tela, esses atalhos (e Cmd no Mac) são do campo:
     Ctrl 0 volta ao campo inteiro. A roda com Ctrl em cima do campo já é do
     listener acima; aqui fica a de fora dele. */
  useEffect(() => {
    const el = scrollRef.current;
    const aoTeclar = (ev) => {
      if (!(ev.ctrlKey || ev.metaKey) || ev.altKey) return;
      const k = ev.key;
      if (k === '+' || k === '=' || k === 'Add') { ev.preventDefault(); zoomRef.current(zoomAtual.current * TAB_ZOOM_PASSO); }
      else if (k === '-' || k === '_' || k === 'Subtract') { ev.preventDefault(); zoomRef.current(zoomAtual.current / TAB_ZOOM_PASSO); }
      else if (k === '0') { ev.preventDefault(); setZoom(TAB_ZOOM_MIN); }
    };
    const aoRodarFora = (ev) => {
      if (!(ev.ctrlKey || ev.metaKey)) return;
      if (el && el.contains(ev.target)) return;   // em cima do campo: o outro listener cuida
      ev.preventDefault();
      zoomRef.current(zoomAtual.current * (ev.deltaY < 0 ? TAB_ZOOM_PASSO : 1 / TAB_ZOOM_PASSO));
    };
    window.addEventListener('keydown', aoTeclar, true);
    window.addEventListener('wheel', aoRodarFora, { passive: false, capture: true });
    return () => {
      window.removeEventListener('keydown', aoTeclar, true);
      window.removeEventListener('wheel', aoRodarFora, { capture: true });
    };
  }, []);
  const largura = TAB_COLS * cel;
  const altura  = TAB_ROWS * cel;
  // Réguas acompanham o arraste (13/09/2026): a posição de rolagem move os
  // números das bordas junto do grid.

  /* CENTRALIZAÇÃO (17/09/2026): "O tabuleiro [...] estará centralizado na
     tela." Com 50 colunas o grid passou a caber na largura útil da maioria
     das telas, e no que sobrava ele ficava encostado à esquerda.

     A centralização é `margin:auto` no grid, não `justify-content:center` no
     container: centralizar por flex um conteúdo que ROLA torna o começo do
     overflow inalcançável (o pan não consegue voltar ao canto 1,1). Com
     margin:auto as margens colapsam para 0 quando o conteúdo é maior, e o pan
     continua íntegro.

     A MEDIDA DA SOBRA SAIU EM 27/10/2026, com as réguas. Ela era metade do
     espaço vago e existia só porque as réguas ficavam FORA da área que rola:
     sem descontá-la, os números descolavam do grid nas telas em que a
     centralização aparece. Sem números, não há do que descolar — e foram
     embora com ela um ResizeObserver e o estado que ele alimentava. */
  const entradaMenu = menuAberto == null ? null : entradas.find((e) => e.i === menuAberto);
  const entradaMov  = movendo    == null ? null : entradas.find((e) => e.i === movendo);
  const alvoMover   = entradaMov && podeSelecionar(entradaMov.p) ? entradaMov.p : null;
  // Escape desarma o Mover — com os tokens atravessáveis (MOVER SÓ MOVE, no
  // mapa de tokens abaixo), é a saída que sobra além de mover de fato.
  const movendoArmado = !!menuDe && !!alvoMover;
  useEffect(() => {
    if (!movendoArmado) return undefined;
    const aoTeclar = (ev) => { if (ev.key === 'Escape') setMovendo(null); };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [movendoArmado, setMovendo]);
  // Minion que fugiu (líder morto) saiu de cena: nem no grid, nem na bancada.
  /* Montaria em uso (14/09/2026): montado é COMBATENTE ÚNICO — o cavalo não
     tem token nem lugar na bancada; anda dentro do token do cavaleiro. */
  const _emUso = (window.MotorBatalha && window.MotorBatalha.ehMontariaEmUso) || (() => false);
  const participantesTab = entradas.map((e) => e.p);
  /* Reforço chegando (29/09/2026) não é token nem vai à bancada: só o ponto
     de chegada aparece, esmaecido — e só para o Mestre, porque a tela do
     Jogador nem o recebe nas entradas. */
  const chegando = (p) => p.status === 'chegando';
  const visivel = (e) => !e.p.fugiu && !chegando(e.p) && !_emUso(e.p, participantesTab);
  const noTabuleiro = entradas.filter((e) => posValida(e.p.pos) && visivel(e));
  const naBancada   = entradas.filter((e) => !posValida(e.p.pos) && !e.p.ausente && visivel(e));
  const pontosDeChegada = entradas.filter((e) => chegando(e.p) && posValida(e.p.pos_entrada));
  const metaDe = (p) => (meta || {})[p.tipo + ':' + p.ref_id] || null;

  // Centraliza a rolagem no "centro de massa" dos tokens ao abrir.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    let cx = TAB_COLS / 2, cy = TAB_ROWS / 2;
    if (noTabuleiro.length) {
      cx = noTabuleiro.reduce((s, e) => s + e.p.pos.x, 0) / noTabuleiro.length + TAB_TOKEN / 2;
      cy = noTabuleiro.reduce((s, e) => s + e.p.pos.y, 0) / noTabuleiro.length + TAB_TOKEN / 2;
    }
    el.scrollLeft = Math.max(0, cx * cel - el.clientWidth / 2);
    el.scrollTop  = Math.max(0, cy * cel - el.clientHeight / 2);
    // eslint-disable-next-line
  }, []);

  const aoClicarToken = (entrada) => {
    // Travado: com um menu ABERTO, o clique no token não fecha nem troca de
    // dono — é o painel aberto que a trava protege. Abrir a partir do nada
    // segue permitido: "travado e fechado" não existe no fluxo real (o painel
    // desmontado zera a rolagem pendente), e bloquear a abertura só deixaria
    // o usuário sem caminho de volta se acontecesse.
    if (menuTravado && menuAberto != null) return;
    // Sem menuDe (posicionamento do setup) não há menu no caminho: o clique
    // arma o movimento direto, como sempre foi.
    if (!menuDe) {
      setMovendo((atual) => (atual === entrada.i ? null : entrada.i));
      return;
    }
    setMovendo(null);
    if (externo) { onSelecionar(entrada.i); return; }
    setMenuAberto((atual) => (atual === entrada.i ? null : entrada.i));
  };

  // Pan por arrasto. `arrastou` distingue arraste de clique — sem isso,
  // soltar o mouse depois de arrastar movia o token.
  const pan = useRef({ ativo: false, arrastou: false, x0: 0, y0: 0, sl0: 0, st0: 0 });

  const aoClicarGrid = (ev) => {
    if (pan.current.arrastou) { pan.current.arrastou = false; return; }
    if (menuTravado) return;              // rolagem pendente: nada de sair pelo grid
    // Clicar na grade dispensa o menu, esteja armado o movimento ou não.
    setMenuAberto(null);
    if (movendo == null || !alvoMover || salvando) return;
    const r = ev.currentTarget.getBoundingClientRect();
    const fx = (ev.clientX - r.left) / cel;   // posição do clique, em células
    const fy = (ev.clientY - r.top) / cel;
    if (fx < 0 || fy < 0 || fx >= TAB_COLS || fy >= TAB_ROWS) return;
    /* O clique mira o CENTRO do token. Com token de lado par (2×2, desde
       14/09/2026) o centro é sempre um cruzamento de linhas da grade, nunca o
       meio de uma célula — então vale o cruzamento mais perto do clique:
       round(clique − lado/2). Com lado ímpar a mesma conta cai na célula
       clicada, como antes. */
    const mirado = {
      x: Math.max(0, Math.min(TAB_COLS - TAB_TOKEN, Math.round(fx - TAB_TOKEN / 2))),
      y: Math.max(0, Math.min(TAB_ROWS - TAB_TOKEN, Math.round(fy - TAB_TOKEN / 2))),
    };
    // Clique longe demais (ou em cima de alguém) não é mais recusado: anda
    // o quanto der naquela direção.
    // Quando a projeção não acha nada melhor (quem está na bancada não tem
    // origem; clicou na própria célula), manda o alvo cru: quem recusa é o
    // motor, e é ele que tem a mensagem certa pro Mestre. Engolir o clique
    // aqui deixaria o usuário sem explicação nenhuma.
    // O passo é o que alcanceDe diz (o halo desenhado): para quem anda é o
    // movimento dele; para quem é conduzido, o que a condução permite.
    const passo = alcanceDe ? alcanceDe(alvoMover) : null;
    const destino = destinoAlcancavel(alvoMover, mirado, entradas.map((e) => e.p),
      Number.isFinite(passo) ? passo : undefined) || mirado;
    if (onMover(alvoMover, movendo, destino)) setMovendo(null);
  };

  const panInicio = (ev) => {
    if (ev.button !== 0 || (ev.target.closest && ev.target.closest('.batalha-token'))) return;
    const el = scrollRef.current;
    if (!el) return;
    pan.current = { ativo: true, arrastou: false, x0: ev.clientX, y0: ev.clientY, sl0: el.scrollLeft, st0: el.scrollTop };
    el.classList.add('is-panning');
  };
  const panMove = (ev) => {
    const st = pan.current;
    if (!st.ativo) return;
    const el = scrollRef.current;
    if (!el) return;
    const dx = ev.clientX - st.x0, dy = ev.clientY - st.y0;
    if (!st.arrastou && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) st.arrastou = true;
    el.scrollLeft = st.sl0 - dx;
    el.scrollTop  = st.st0 - dy;
  };
  const panFim = () => {
    const el = scrollRef.current;
    if (el) el.classList.remove('is-panning');
    pan.current.ativo = false;
  };
  /* PINÇA (08/11/2026, usuário: "Ao dar zoom, eu quero que o espaço entre os
     avatares aumente"). No tablet o gesto de dois dedos não fazia nada — o
     campo tem touch-action:none, então nem o navegador ampliava. Agora a pinça
     é o zoom do campo: a mesma conta da roda (zoomPara), mirando o ponto entre
     os dedos; os avatares ficam do mesmo tamanho e o chão entre eles cresce. */
  const pinca = useRef(null);   // { d0, z0 }
  const distDedos = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  const toqueInicio = (ev) => {
    if (ev.touches && ev.touches.length === 2) {
      pinca.current = { d0: distDedos(ev.touches[0], ev.touches[1]) || 1, z0: zoomAtual.current };
      pan.current = { ...pan.current, ativo: false, arrastou: true };
      return;
    }
    const t = ev.touches && ev.touches[0];
    if (!t || (t.target && t.target.closest && t.target.closest('.batalha-token'))) return;
    const el = scrollRef.current;
    if (!el) return;
    pan.current = { ativo: true, arrastou: false, x0: t.clientX, y0: t.clientY, sl0: el.scrollLeft, st0: el.scrollTop };
  };
  const toqueMove = (ev) => {
    if (pinca.current && ev.touches && ev.touches.length === 2) {
      const el = scrollRef.current;
      if (!el) return;
      const [a, b] = ev.touches;
      const r = el.getBoundingClientRect();
      zoomRef.current(pinca.current.z0 * (distDedos(a, b) / pinca.current.d0),
        (a.clientX + b.clientX) / 2 - r.left, (a.clientY + b.clientY) / 2 - r.top);
      return;
    }
    const st = pan.current;
    if (!st.ativo) return;
    const t = ev.touches && ev.touches[0];
    const el = scrollRef.current;
    if (!t || !el) return;
    const dx = t.clientX - st.x0, dy = t.clientY - st.y0;
    if (!st.arrastou && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) st.arrastou = true;
    el.scrollLeft = st.sl0 - dx;
    el.scrollTop  = st.st0 - dy;
  };

  const alcance = alvoMover && posValida(alvoMover.pos) && alcanceDe ? alcanceDe(alvoMover) : null;

  // Sem margem inline: o ritmo vertical é do container (.batalha-conduzir usa
  // gap), senão cada filho negocia o próprio espaçamento e nada alinha.
  return React.createElement('div', { className: 'batalha-tabuleiro-wrap' },
    // Este espaço era a legenda "Clique numa célula para posicionar/mover:
    // Fulano · N m", removida a pedido. Agora ele carrega a RECUSA do último
    // movimento — que é a informação que faltava: a mensagem do motor ficava
    // longe do tabuleiro e o Mestre clicava sem entender por que nada
    // acontecia. Aparece só quando há o que dizer.
    aviso && React.createElement('div', { className: 'batalha-tabuleiro-aviso', role: 'status' },
      React.createElement('i', { className: 'ti ti-alert-triangle', 'aria-hidden': 'true' }),
      React.createElement('span', null, aviso)),

    /* O quadro continua existindo como moldura do tabuleiro; o que ele
       perdeu em 27/10/2026 foram as duas faixas de régua e o canto. */
    React.createElement('div', {
      /* OS OUTROS RECUAM (16/11/2026, usuário: "Quando um avatar no campo de
         batalha estiver selecionado, os demais ficam 'apagados', ou opacos"). */
      className: 'batalha-tabuleiro-quadro' + ((menuAberto != null || movendo != null) ? ' tem-selecionado' : '') },
    React.createElement('div', {
      ref: scrollRef, className: 'batalha-tabuleiro-scroll',
      style: {
        overflow: 'hidden', borderRadius: 12, border: '1px solid rgba(170,150,240,.18)',
        background: 'radial-gradient(ellipse at 50% 45%, #1b1730, #0b0912 75%)', touchAction: 'none',
        // Flex só para o `margin:auto` do grid ter efeito nos dois eixos.
        display: 'flex',
      },
      onMouseDown: panInicio, onMouseMove: panMove, onMouseUp: panFim, onMouseLeave: panFim,
      onTouchStart: toqueInicio, onTouchMove: toqueMove,
      onTouchEnd: (ev) => { if (!ev.touches || ev.touches.length < 2) pinca.current = null; panFim(); },
      onTouchCancel: () => { pinca.current = null; panFim(); },
    },
      React.createElement('div', {
        onClick: aoClicarGrid,
        style: {
          position: 'relative', width: largura, height: altura,
          /* ── O QUADRICULADO PREENCHE A ÁREA VISÍVEL (28/10/2026) ─────────
             "O quadriculado do campo de batalha deve preencher toda a área
             visível, vejo que alguns lados estão sem linha e sem
             quadriculado." (usuário)

             O grid media exatamente 50×35 células e se CENTRAVA por
             `margin:auto`. Numa tela mais larga ou mais alta que ele, sobrava
             fundo liso dos dois lados — a faixa sem linha que o usuário viu.

             Agora ele é, no mínimo, do tamanho da moldura: o xadrez continua
             pelas bordas e a moldura inteira é campo. A conta das células não
             mudou — o xadrez é um `background` que ladrilha a partir do canto
             superior esquerdo, então o que se pinta a mais segue a MESMA
             grade. E clique fora do campo já era inerte: `aoClicarGrid`
             descarta `fx >= TAB_COLS || fy >= TAB_ROWS`.

             O `margin:auto` saiu com a sobra: sem espaço vago não há o que
             centrar, e mantê-lo deslocaria o xadrez do canto. O limite do
             campo jogável passa a ser dito por uma borda própria, logo
             abaixo — antes quem o dizia era o fim do desenho. */
          /* Encaixado (08/11/2026): o campo tem o tamanho exato e fica no
             centro; a sobra da proporção (50×35 numa área de outro formato)
             se divide dos dois lados. Sem medida, o comportamento de antes. */
          /* ALINHADO PELO TOPO (30/11/2026, usuário: "eu quero que o tabuleiro e
             o card lateral direito fiquem alinhados"): centrado só na largura;
             o topo do campo é o topo do card. */
          ...(encaixado ? { margin: '0 auto' } : { minWidth: '100%', minHeight: '100%' }),
          // `flex:none` para o grid não ser esticado nem encolhido pelo flex
          // do container.
          flex: 'none',
          cursor: alvoMover ? 'crosshair' : 'default',
          /* O GRIMÓRIO ARCANO (08/11/2026, escolhido pelo usuário entre quatro
             estilos na prévia, preview/tabuleiro-estilos.html): noite
             azul-tinta, a grade em linhas de luz violeta, um ponto de ouro em
             cada cruzamento de 5 em 5 e dois círculos rúnicos sob o campo. O
             ambiente pintado (24/10/2026) segue por baixo de tudo, no lugar
             da noite. */
          backgroundImage: [
            // pontos de ouro nos cruzamentos de 5 em 5
            'radial-gradient(circle, rgba(230,201,122,.78) ' + Math.max(1.2, cel * 0.1) + 'px, transparent ' + Math.max(1.8, cel * 0.15) + 'px)',
            // a grade fina, uma casa
            'linear-gradient(to right, rgba(170,150,240,.17) 1px, transparent 1px)',
            'linear-gradient(to bottom, rgba(170,150,240,.17) 1px, transparent 1px)',
            // Os dois círculos rúnicos saíram (16/11/2026, usuário: "Remova os dois
            // círculos do fundo do campo de batalha").
            ambiente ? 'url(/batalha/fundo-' + ambiente + '.webp)'
              : 'radial-gradient(ellipse at 50% 50%, #1b1733, #100d1d 80%)',
          ].join(', '),
          backgroundSize: [
            cel * 5 + 'px ' + cel * 5 + 'px',
            cel + 'px ' + cel + 'px', cel + 'px ' + cel + 'px',
            '100% 100%',
          ].join(', '),
          backgroundPosition: [
            (-cel * 2.5) + 'px ' + (-cel * 2.5) + 'px', '0 0', '0 0', 'center',
          ].join(', '),
          backgroundRepeat: 'repeat, repeat, repeat, no-repeat',
        },
      },
        /* ESCURIDÃO (13/09/2026): "Adicione um efeito para escurecer o
           tabuleiro dependendo da iluminação." Uma camada sobre a grade e
           ABAIXO dos tokens — escurece o campo sem esconder quem está nele,
           porque o Mestre e os jogadores ainda precisam ler a mesa. A
           penalidade de verdade continua sendo a de coluna
           (penalidadeDeVisibilidade); isto é só o que se vê. Sempre montada,
           com opacidade 0 no claro, para a troca de iluminação esmaecer. */
        React.createElement('div', {
          'aria-hidden': 'true',
          'data-iluminacao': ESCURIDAO_NIVEIS.includes(visibilidade) ? visibilidade : 'clara',
          className: 'batalha-tabuleiro-escuridao batalha-tabuleiro-escuridao--'
            + (ESCURIDAO_NIVEIS.includes(visibilidade) ? visibilidade : 'clara'),
          style: { position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0 },
        }),
        /* O LIMITE DO CAMPO JOGÁVEL (28/10/2026). Com o xadrez indo até a
           borda da moldura, o fim das 50×35 células deixou de ser visível —
           e ele é regra: `posValida` recusa token fora dali.

           Só uma borda não bastava: no meio das linhas fortes de 5 em 5, ela
           passava por mais uma delas. Então o que está FORA escurece — um
           véu por cima do xadrez, que continua à vista mas recuado. Dentro é
           campo; fora é margem, e o olho entende sem legenda.

           O véu é um box-shadow de raio enorme, e não quatro faixas: a
           moldura tem `overflow:hidden` e corta o que passa. */
        React.createElement('div', {
          'aria-hidden': 'true', className: 'batalha-tabuleiro-limite',
          style: {
            position: 'absolute', left: 0, top: 0, width: largura, height: altura,
            boxSizing: 'border-box', border: '1px solid rgba(170,150,240,.45)', borderRadius: 10,
            boxShadow: '0 0 0 9999px rgba(6,5,12,.55)',
            pointerEvents: 'none', zIndex: 0,
          },
        }),
        /* AS AURAS VIVAS (29/11/2026, usuário: "Magias que funcionam em área
           por mais rodadas, como Aura Divina, devem mostrar a animação ao
           redor do evocador"). Um anel por marca aura_ativa, do tamanho da área
           de verdade: desde 30/11/2026 a aura é um CÍRCULO com centro no
           evocador e raio = raio + meio token (dentroDoCirculo, batalha.jsx),
           e o diâmetro é o mesmo lado de 2·raio + o token.
           Segue o evocador porque é desenhada a partir da posição dele. Marca
           antiga, sem raio gravado, usa 3 casas. */
        ...entradas.flatMap(({ p }) => {
          if (!p || !posValida(p.pos) || p.status === 'morto' || p.status === 'desistiu') return [];
          return (Array.isArray(p.status_temp) ? p.status_temp : [])
            .filter((s) => s && s.efeito && s.efeito.tipo === 'aura_ativa')
            .map((s) => {
              const r = Number(s.efeito.raio) > 0 ? Number(s.efeito.raio) : 3;
              const lado = (2 * r + TAB_TOKEN) * cel;
              /* O círculo não passa do tabuleiro (30/11/2026, usuário: "O círculo
                 da magia não deve passar do tabuleiro"): o que sai do campo é
                 recortado reto, na borda. */
              const x0 = (p.pos.x - r) * cel, y0 = (p.pos.y - r) * cel;
              const corte = [Math.max(0, -y0), Math.max(0, x0 + lado - largura),
                Math.max(0, y0 + lado - altura), Math.max(0, -x0)];
              return React.createElement('div', {
                key: 'aura-' + (p.inst_id || p.nome) + '-' + s.id, 'aria-hidden': 'true',
                'data-aura': s.efeito.magia_key,
                className: 'batalha-aura-viva' + (s.efeito.hostil === false ? ' is-amiga' : ''),
                style: { position: 'absolute', left: x0, top: y0,
                  width: lado, height: lado, pointerEvents: 'none', zIndex: 0,
                  ...(corte.some((v) => v > 0) ? { clipPath: `inset(${corte.map((v) => Math.round(v) + 'px').join(' ')})` } : {}) },
              }, React.createElement('i', null), React.createElement('i', null));
            });
        }),
        /* OS OBSTÁCULOS (29/11/2026): abaixo dos tokens, acima da grade. */
        /* Desde 30/11/2026: os polígonos do terreno num SVG só, em casas
           (viewBox = o campo), recortado na borda do campo. Fundo escuro e
           borda tracejada, um tipo só — ver caminhoDoObstaculo. */
        Array.isArray(obstaculos) && obstaculos.length > 0 && React.createElement('svg', {
          key: 'obstaculos', 'aria-hidden': 'true', focusable: 'false', className: 'batalha-obstaculos',
          viewBox: '0 0 ' + TAB_COLS + ' ' + TAB_ROWS, preserveAspectRatio: 'none',
          style: { position: 'absolute', left: 0, top: 0, width: largura, height: altura,
            pointerEvents: 'none', zIndex: 0, overflow: 'hidden' },
        }, ...obstaculos.map((o, k) => React.createElement('path', {
          key: 'obst-' + k, d: caminhoDoObstaculo(o), vectorEffect: 'non-scaling-stroke',
          className: 'batalha-obstaculo batalha-obstaculo--' + (o.tipo || 'rocha') + (o.grande ? ' is-grande' : ''),
        }))),
        /* Halo do movimento do selecionado — REDONDO desde 13/09/2026, o
           mesmo círculo que validarMovimento aceita (distanciaMovimento).
           O círculo é o LIMITE DO CENTRO do avatar ("A área redonda deve ser
           o limite do centro do avatar"): centro no meio do token e raio =
           passo, sem o meio token de folga que ele tinha. Com a folga, clicar
           perto da borda do halo parecia válido e o avatar parava antes, fora
           do ponto clicado. */
        alvoMover && alcance != null && Number.isFinite(alcance) && posValida(alvoMover.pos) && (() => {
          const r = Math.max(0, Math.floor(alcance));
          const raio = r * cel;
          const cx = (alvoMover.pos.x + TAB_TOKEN / 2) * cel;
          const cy = (alvoMover.pos.y + TAB_TOKEN / 2) * cel;
          return React.createElement('div', {
            className: 'batalha-tabuleiro-alcance',
            style: {
              position: 'absolute', left: cx - raio, top: cy - raio,
              width: raio * 2, height: raio * 2, borderRadius: '50%',
              background: 'rgba(201,164,78,.13)', border: '1px dashed rgba(201,164,78,.55)',
              boxSizing: 'border-box', pointerEvents: 'none',
            },
          });
        })(),
        noTabuleiro.map((e) => React.createElement('div', {
          key: e.p.inst_id || e.p.tipo + ':' + e.p.ref_id + ':' + e.i,
          style: {
            position: 'absolute',
            left: (e.p.pos.x + TAB_TOKEN / 2) * cel,
            top:  (e.p.pos.y + TAB_TOKEN / 2) * cel,
            transform: 'translate(-50%, -50%)',
            transition: 'left .15s ease, top .15s ease',
            zIndex: (e.i === menuAberto || e.i === movendo) ? 3 : (e.p.atual ? 2 : 1),
            pointerEvents: 'none',
          },
        }, React.createElement(TabuleiroToken, {
          p: e.p, meta: metaDe(e.p), refAvatar: refDoToken(e.i),
          size: tamanhoNoZoom,
          selecionado: e.i === menuAberto || e.i === movendo, atual: !!e.p.atual,
          // Com menu, todo token abre — inclusive o de quem não pode ser
          // movido. Quem move continua sendo decidido por alvoMover.
          podeSel: !salvando && (podeSelecionar(e.p) || !!menuDe),
          /* MOVER SÓ MOVE (14/09/2026): "quando eu clicar em mover, remova a
             opção de clicar em um adversário. Clicar em mover restringe apenas
             à movimentação." Com o movimento armado na batalha (há menuDe),
             nenhum token recebe clique: o clique em cima de um adversário vai
             para a grade e vira destino. Escape desarma. Na montagem (sem
             menuDe) clicar noutro token continua trocando quem posiciona. */
          atravessavel: movendoArmado,
          onSelect: () => aoClicarToken(e),
        }))),
        // Ponto de chegada dos reforços: o token esmaecido, sem clique — o
        // ponto se remarca pela lista "Chegam na próxima rodada".
        pontosDeChegada.map((e) => React.createElement('div', {
          key: 'chegada:' + (e.p.inst_id || e.p.tipo + ':' + e.p.ref_id + ':' + e.i),
          className: 'batalha-token-chegando',
          'aria-hidden': 'true',
          style: {
            position: 'absolute',
            left: (e.p.pos_entrada.x + TAB_TOKEN / 2) * cel,
            top:  (e.p.pos_entrada.y + TAB_TOKEN / 2) * cel,
            transform: 'translate(-50%, -50%)',
            transition: 'left .15s ease, top .15s ease',
            zIndex: 1, pointerEvents: 'none',
          },
        }, React.createElement(TabuleiroToken, {
          p: e.p, meta: metaDe(e.p),
          size: tamanhoNoZoom,
          selecionado: e.i === movendo, atual: false, podeSel: false,
          onSelect: () => {},
        }))),
        /* O balão sai do avatar: em cima dele, ou embaixo quando o avatar está
           colado no topo do campo. Preso nas laterais para não sair do campo;
           a ponta continua apontando para o avatar. */
        falas.map((f) => {
          const e = noTabuleiro.find((x) => x.p.inst_id === f.instId);
          if (!e) return null;
          const cx = (e.p.pos.x + TAB_TOKEN / 2) * cel;
          // O avatar desenhado passa do tamanho da casa (o anel e o CSS do token): 24px de raio no mínimo.
          const meio = Math.max(tamanhoNoZoom / 2, 24);
          const embaixo = (e.p.pos.y + TAB_TOKEN / 2) * cel - meio < 96;
          const larg = Math.min(260, largura - 16);
          const esq = Math.max(8, Math.min(largura - 8 - larg, cx - larg / 2));
          return React.createElement('div', {
            key: 'fala:' + f.id, role: 'status',
            className: 'batalha-fala' + (embaixo ? ' is-embaixo' : '') + (f.gesto ? ' is-gesto' : ''),
            style: {
              left: esq, width: larg,
              // Embaixo, passa do nome (que fica sob o avatar); em cima, sobe a própria altura.
              top: embaixo ? (e.p.pos.y + TAB_TOKEN / 2) * cel + meio + 26 : (e.p.pos.y + TAB_TOKEN / 2) * cel - meio - 12,
              transform: embaixo ? undefined : 'translateY(-100%)',
              '--fala-ponta': (cx - esq) + 'px',
            },
          }, React.createElement('span', { className: 'batalha-fala-texto' }, f.texto));
        })
      ),
      /* A rodada (21/11/2026, usuário: "é só informação, então ele deve ficar
         flutuante como o botão de zoom, mas no topo do campo"). Sem rodada, nada. */
      /* O MODO TREINO AO LADO DA RODADA (30/11/2026, usuário: "o botão 'modo
         treino' fica do lado do botão 'rodada 2'"): as duas cápsulas numa
         faixa centrada no topo do campo. */
      (rodada != null || treino) && (() => {
        const capsulas = [
          /* Só o número (03/12/2026, usuário: "o campo de rodadas terá apenas o
             número da rodada"); a palavra fica para o leitor de tela. */
          rodada != null && React.createElement('div', { key: 'rodada', className: 'batalha-rodada-flut', role: 'status',
            'aria-label': (isEn ? 'Round ' : 'Rodada ') + rodada },
            React.createElement('b', null, rodada)),
          treino && React.createElement('div', { key: 'treino', className: 'batalha-rodada-flut batalha-treino-flut', role: 'status' },
            React.createElement('i', { className: 'ti ti-school', 'aria-hidden': 'true' }),
            isEn ? 'Training mode' : 'Modo Treino'),
        ];
        return vagaRodada
          ? ReactDOM.createPortal(capsulas, vagaRodada)
          : React.createElement('div', { className: 'batalha-topo-flut' }, capsulas);
      })(),
      /* O ZOOM IGUAL À RODADA (30/11/2026, usuário: "o botão de zoom no campo de
         batalha deve ficar igual o botão 'rodada 2', centralizado e dentro do
         campo de batalha"): a mesma cápsula, no pé do CAMPO (não da janela) —
         o topo dele é o fim do campo visível menos a cápsula e a folga. */
      React.createElement('div', { className: 'batalha-zoom', role: 'group', 'aria-label': isEn ? 'Zoom' : 'Zoom',
        style: { top: Math.max(0, Math.min(altura, caixa && caixa.h ? caixa.h : altura) - 56) } },
        React.createElement('button', {
          type: 'button', className: 'batalha-zoom-btn', disabled: zoom <= TAB_ZOOM_MIN,
          'aria-label': isEn ? 'Zoom out' : 'Afastar', onClick: () => zoomPara(zoom / TAB_ZOOM_PASSO),
        }, React.createElement('i', { className: 'ti ti-minus', 'aria-hidden': 'true' })),
        React.createElement('button', {
          type: 'button', className: 'batalha-zoom-btn batalha-zoom-ajustar', disabled: zoom <= TAB_ZOOM_MIN,
          'aria-label': isEn ? 'Fit the board' : 'Ajustar à tela', onClick: () => setZoom(TAB_ZOOM_MIN),
        }, React.createElement('span', { className: 'batalha-zoom-valor' }, Math.round(zoom * 100) + '%')),
        React.createElement('button', {
          type: 'button', className: 'batalha-zoom-btn', disabled: zoom >= zoomMax,
          'aria-label': isEn ? 'Zoom in' : 'Aproximar', onClick: () => zoomPara(zoom * TAB_ZOOM_PASSO),
        }, React.createElement('i', { className: 'ti ti-plus', 'aria-hidden': 'true' })))
    )),

    // bancada: quem ainda não foi posicionado. Sem o rótulo "Ainda fora do
    // tabuleiro (N)" (pedido do usuário, 12/09/2026), e escondida de vez na
    // montagem (`semBancada`), onde o posicionamento sai do ícone da lista.
    !semBancada && naBancada.length > 0 && React.createElement('div', {
      className: 'batalha-tabuleiro-bancada',
      style: {
        marginTop: 10, padding: '8px 10px', borderRadius: 10,
        border: '1px dashed rgba(201,164,78,.35)', background: 'rgba(201,164,78,.05)',
      },
    },
      React.createElement('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 10 } },
        naBancada.map((e) => React.createElement('div', {
          key: e.p.inst_id || e.p.tipo + ':' + e.p.ref_id + ':' + e.i,
        }, React.createElement(TabuleiroToken, {
          p: e.p, meta: metaDe(e.p), size: 34, refAvatar: refDoToken(e.i),
          selecionado: e.i === menuAberto || e.i === movendo, atual: !!e.p.atual,
          podeSel: !salvando && (podeSelecionar(e.p) || !!menuDe),
          onSelect: () => aoClicarToken(e),
        }))))
    ),

    // menu do participante — no painel fixo (portal) ou no popover
    /* Personagem e animais em CARDS IRMÃOS (23/10/2026): "ao invés de ter um
       card dentro do outro, o card de animais fica abaixo do personagem, como
       um segundo personagem." Escolher o dono ou um animal dele mostra o grupo
       inteiro: o dono primeiro, os animais embaixo. Cada card tem o próprio
       Mover — menos a montaria em uso, que anda dentro do cavaleiro. */
    externo && menuDe && entradaMenu && ReactDOM.createPortal((() => {
      const sel = entradaMenu.p;
      const donoId = sel.tipo === 'pj' ? sel.ref_id : sel.dono_pj;
      const grupo = donoId == null ? [entradaMenu] : [
        ...entradas.filter((e) => e.p.tipo === 'pj' && String(e.p.ref_id) === String(donoId)),
        ...entradas.filter((e) => e.p.dono_pj != null && String(e.p.dono_pj) === String(donoId) && !e.p.fugiu),
      ];
      const lista = grupo.length ? grupo : [entradaMenu];
      return lista.map((e) => React.createElement('div', {
        key: e.p.inst_id || (e.p.tipo + ':' + e.p.ref_id + ':' + e.i),
        className: 'batalha-painel-card' + (e.i === entradaMenu.i ? ' is-escolhido' : ''),
      }, menuDe(e.p, e.i, fecharMenu,
        (onMover && !salvando && podeSelecionar(e.p) && !_emUso(e.p, participantesTab))
          ? () => setMovendo(movendo === e.i ? null : e.i) : null)));
    })(), painelEl),
    !externo && menuDe && entradaMenu && React.createElement(TabuleiroMenu, {
      alvoEl: refDoToken(entradaMenu.i), onFechar: fecharMenu,
      rotuloFechar: (tb && tb.fechar) || (isEn ? 'Close' : 'Fechar'),
      rotuloVoltar: (tb && tb.voltar) || (isEn ? 'Back' : 'Voltar'),
      aoVoltar: (menuVoltar && menuVoltar(entradaMenu.p, entradaMenu.i)) || null,
      travado: !!menuTravado,
      // 4º argumento: a função que ARMA o movimento, ou null quando este
      // participante não pode mover. Vai pro chamador porque o botão "Mover"
      // mora na mesma fileira de Ação e Passar, que são dele — o tabuleiro
      // não tem como desenhá-lo lá de fora.
    }, menuDe(entradaMenu.p, entradaMenu.i, fecharMenu,
      (onMover && !salvando && podeSelecionar(entradaMenu.p)) ? armarMovimento : null))
  );
}

Object.assign(window, {
  TabuleiroBatalha, TabuleiroToken,
  // Soltos no window porque batalha.jsx (carregado ANTES deste arquivo) os
  // referencia por NOME NU — a resolução acontece em chamada, não na carga,
  // então a ordem de import do main.tsx basta.
  //
  // ⚠️ TUDO que batalha.jsx chama sem prefixo precisa estar AQUI, não só
  // dentro de MotorTabuleiro: estes são módulos ES, e uma `function` de
  // tabuleiro.jsx não vaza pro escopo global. Faltavam celulaOcupada,
  // moverParticipante e motivoMovimento, e o efeito era exatamente este:
  // posicionarNoSetup estourava ReferenceError no celulaOcupada (não dava
  // pra colocar avatar nenhum no tabuleiro) e moverNoTabuleiro estourava no
  // moverParticipante (não dava pra mover ninguém). Como o throw acontecia
  // dentro do onClick, morria silencioso no console e a tela não reagia.
  // alcanceDaAcao/distanciaEntre/alvoNoAlcance entraram com a checagem de
  // alcance e tinham o mesmo defeito.
  posValida, movimentoBase, preservarPosicoes,
  celulaOcupada, moverParticipante, motivoMovimento,
  // 29/11/2026: obstáculos e cobertura.
  definirObstaculos, obstaculosAtuais, gerarObstaculos, tocaObstaculo, atrasDeCobertura,
  // dentroDoAlcance entrou com alvosDeArea (magias, Fase 1) e parseAlcance com
  // alvosDeAura (Fase 2): batalha.jsx chama as duas sem prefixo pra montar a
  // lista de alvos de uma magia de área — a aura usa o `alcance` como raio.
  alcanceDaAcao, distanciaEntre, alvoNoAlcance, dentroDoAlcance, parseAlcance,
  // 13/09/2026: 1º movimento grátis, 2º custa PA — batalha.jsx usa para saber
  // se o token pode andar e quanto destacar.
  movimentoDisponivel,
  // 13/09/2026: bandos — o líder leva os minions (moverNoTabuleiro/posicionarNoSetup).
  bandoSegueLider, minionPresoAoLider,
  // 14/09/2026: Conduzir Oponente — quem conduz leva o adversário pelo tabuleiro.
  conducaoDisponivel, conduzirParticipante,
  // Camada pura do tabuleiro — testada em tabuleiro.test.js.
  MotorTabuleiro: {
    TAB_COLS, TAB_ROWS, TAB_TOKEN, TAB_CELULA, TAB_ZOOMS, TAB_TOKEN_ESCALA,
    TAB_ZOOM_MIN, TAB_ZOOM_MAX, TAB_ZOOM_PASSO, TAB_ZOOM_VAO_PX,
    MOV_MIN, MOV_FATOR, MOV_MOTIVOS,
    movimentoBase, posValida, distanciaCelulas, distanciaMovimento, custoMovimento, distanciaBordas, posicionarMenu,
    parseAlcance, dentroDoAlcance, alcanceDaAcao, celulaOcupada,
    GRUPOS_CORPO_A_CORPO_DOBRADO, ALCANCE_CORPO_A_CORPO_DOBRADO,
    validarMovimento, moverParticipante, preservarPosicoes, destinoAlcancavel, destinoMaisPerto, movimentoDisponivel,
    distanciaEntre, alvoNoAlcance, motivoMovimento, selosDoToken,
    danoNasPools, FLASH_DANO_MS, ESCURIDAO_NIVEIS, fracaoEfDoToken, fracaoEhDoToken,
    casasAoRedor, bandoSegueLider, minionPresoAoLider,
    MAX_CELULAS_COMPARTILHADAS, celulasEmComum,
    CONDUCAO_CASAS_PADRAO, conducaoDisponivel, conduzirParticipante,
    definirObstaculos, obstaculosAtuais, gerarObstaculos, tocaObstaculo, atrasDeCobertura, celulasDoObstaculo, caminhoDoObstaculo,
  },
});
