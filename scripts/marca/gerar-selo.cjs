/* ============================================================
   gerar-selo.cjs — a marca do Menestrel (01/12/2026)
   ============================================================
   "Nós vamos criar uma marca para o menestrel, baseado na logo atual, que é
   a letra M com letra medieval no centro (escrito menestrel ao redor
   circular) sob um selo (lacre) feito de cera vermelha. O ícone irá
   substituir nossa animação de carregamento de página. Capriche nessa
   logo." (usuário)

   Gera, em public/marca/:
     selo.svg          o selo inteiro (base + anel) — marca grande, ícones do app
     selo-base.svg     a cera, o poço prensado, as contas e o M — sem o anel
     selo-anel.svg     só o anel com MENESTREL (fundo transparente): é ele que
                       gira na tela de carga, por cima da base
   e public/favicon.svg, o selo compacto (sem letras em volta) para 16–64px.

   As letras são CONTORNOS da Goudy Mediaeval DemiBold (a mesma de
   public/fonts), não <text>: o selo sai igual em qualquer lugar, até no
   gerador de PNG dos ícones, que não carrega fonte.

   Rodar:  npx -y -p opentype.js@1.3.4 node scripts/marca/gerar-selo.cjs
   (ou com opentype.js instalado em qualquer node_modules acima).
   ============================================================ */
const fs = require('fs');
const path = require('path');
let opentype;
try { opentype = require('opentype.js'); }
catch (e) { opentype = require(require.resolve('opentype.js', { paths: [process.env.OPENTYPE_DIR || process.cwd()] })); }

const RAIZ = path.join(__dirname, '..', '..');
const FONTE = opentype.loadSync(path.join(RAIZ, 'public', 'fonts', 'goudy-mediaeval', 'goudy-mediaeval-demibold.ttf'));
const S = 512, C = S / 2;
const r2 = (n) => Math.round(n * 100) / 100;

/* ── A CERA: um disco que escorreu ─────────────────────────────────────────
   Raio que ondula (três harmônicos de fases fixas) e quatro "escorridos" —
   lóbulos mais largos, como cera que vazou antes do carimbo descer. Semente
   fixa: o desenho é sempre o mesmo. */
function rnd(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
function contornoDaCera(R, { semente = 7, amp = 1, passos = 96 } = {}) {
  const r = rnd(semente);
  const harm = [[3, 0.012], [5, 0.018], [8, 0.011], [13, 0.0045], [21, 0.0015]].map(([k, a]) => [k, a * amp, r() * Math.PI * 2]);
  const escorridos = [[-0.35, 0.040, 0.22], [1.35, 0.050, 0.18], [2.55, 0.034, 0.26], [3.95, 0.046, 0.20], [5.15, 0.028, 0.16]]
    .map(([ang, a, larg]) => [ang, a * amp, larg]);
  const pts = [];
  for (let i = 0; i < passos; i++) {
    const t = (i / passos) * Math.PI * 2;
    let f = 1;
    for (const [k, a, fase] of harm) f += a * Math.sin(k * t + fase);
    for (const [ang, a, larg] of escorridos) {
      let d = Math.atan2(Math.sin(t - ang), Math.cos(t - ang));
      f += a * Math.exp(-(d * d) / (2 * larg * larg));
    }
    pts.push([C + Math.cos(t) * R * f, C + Math.sin(t) * R * f]);
  }
  return suave(pts);
}
// Catmull-Rom fechado → cúbicas.
function suave(p) {
  const n = p.length, q = (i) => p[(i + n) % n];
  let d = `M${r2(p[0][0])} ${r2(p[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = q(i - 1), p1 = q(i), p2 = q(i + 1), p3 = q(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${r2(c1[0])} ${r2(c1[1])} ${r2(c2[0])} ${r2(c2[1])} ${r2(p2[0])} ${r2(p2[1])}`;
  }
  return d + 'Z';
}

/* ── O M: centrado pela caixa do próprio desenho, não pela métrica ───────── */
function mCentrado(altura, cx = C, cy = C) {
  const g = FONTE.charToGlyph('M');
  const tam = 100;
  const bb = g.getPath(0, 0, tam).getBoundingBox();
  const k = altura / (bb.y2 - bb.y1);
  const sz = tam * k;
  const b = g.getPath(0, 0, sz).getBoundingBox();
  const x = cx - (b.x1 + b.x2) / 2, y = cy - (b.y1 + b.y2) / 2;
  return g.getPath(x, y, sz).toPathData(2);
}

/* ── MENESTREL em volta: cada letra no seu ângulo, de pé para fora ───────── */
function anelDeLetras(texto, { raio, tam, arco }) {
  const glifos = FONTE.stringToGlyphs(texto);
  const esc = tam / FONTE.unitsPerEm;
  const larg = glifos.map((g) => g.advanceWidth * esc);
  const natural = larg.reduce((a, b) => a + b, 0);
  const comprimento = raio * arco;
  const folga = (comprimento - natural) / (glifos.length - 1);
  let s = -comprimento / 2;
  const partes = [];
  glifos.forEach((g, i) => {
    const meio = s + larg[i] / 2;
    const ang = meio / raio;                                  // 0 = topo
    const graus = (ang * 180) / Math.PI;
    const d = g.getPath(-larg[i] / 2, 0, tam).toPathData(2);
    partes.push(`<path d="${d}" transform="translate(${C} ${C}) rotate(${r2(graus)}) translate(0 ${-raio})"/>`);
    s += larg[i] + folga;
  });
  return partes.join('');
}

// Estrela de quatro pontas (o ornamento do pé do anel).
function estrela(cx, cy, R, r) {
  const p = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2, rr = i % 2 ? r : R;
    p.push(`${r2(cx + Math.cos(a) * rr)} ${r2(cy + Math.sin(a) * rr)}`);
  }
  return `M${p.join('L')}Z`;
}

/* ── As medidas do selo (em 512) ──────────────────────────────────────────── */
const R_CERA = 212;          // raio médio da cera
const R_POCO = 168;          // borda do carimbo: o poço prensado
const R_LETRA = 113;         // linha de base das letras
const R_CONTAS = 104;        // o cordão de contas entre as letras e o M
const R_MIOLO = 94;          // o miolo onde o M fica
const ARCO = (256 * Math.PI) / 180;   // MENESTREL ocupa 256°; o pé fica para o ornamento

const CERA = contornoDaCera(R_CERA);
const CERA_SOMBRA = contornoDaCera(R_CERA, { amp: 1.1 });

const defs = (id) => `
  <defs>
    <radialGradient id="${id}cera" cx="36%" cy="30%" r="78%">
      <stop offset="0" stop-color="#D2563A"/>
      <stop offset="0.38" stop-color="#A8341F"/>
      <stop offset="0.78" stop-color="#7C2114"/>
      <stop offset="1" stop-color="#55130A"/>
    </radialGradient>
    <linearGradient id="${id}borda" x1="0.15" y1="0.1" x2="0.85" y2="0.9">
      <stop offset="0" stop-color="#F08A68" stop-opacity="0.75"/>
      <stop offset="0.45" stop-color="#F08A68" stop-opacity="0"/>
      <stop offset="0.6" stop-color="#2A0603" stop-opacity="0"/>
      <stop offset="1" stop-color="#2A0603" stop-opacity="0.65"/>
    </linearGradient>
    <radialGradient id="${id}poco" cx="58%" cy="64%" r="70%">
      <stop offset="0" stop-color="#A9361F"/>
      <stop offset="0.7" stop-color="#8A2817"/>
      <stop offset="1" stop-color="#5E170C"/>
    </radialGradient>
    <linearGradient id="${id}aro" x1="0.15" y1="0.1" x2="0.85" y2="0.9">
      <stop offset="0" stop-color="#2A0603" stop-opacity="0.85"/>
      <stop offset="0.5" stop-color="#2A0603" stop-opacity="0"/>
      <stop offset="1" stop-color="#F59A78" stop-opacity="0.7"/>
    </linearGradient>
    <linearGradient id="${id}ouro" x1="0.2" y1="0" x2="0.8" y2="1">
      <stop offset="0" stop-color="#FBE6A2"/>
      <stop offset="0.35" stop-color="#E8C46A"/>
      <stop offset="0.7" stop-color="#C39236"/>
      <stop offset="1" stop-color="#8E6420"/>
    </linearGradient>
    <linearGradient id="${id}letra" x1="0.2" y1="0" x2="0.8" y2="1">
      <stop offset="0" stop-color="#F2A182"/>
      <stop offset="1" stop-color="#D86E50"/>
    </linearGradient>
    <radialGradient id="${id}brilho" cx="34%" cy="26%" r="40%">
      <stop offset="0" stop-color="#FFE3D2" stop-opacity="0.38"/>
      <stop offset="1" stop-color="#FFE3D2" stop-opacity="0"/>
    </radialGradient>
    <filter id="${id}sombra" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="9"/>
    </filter>
    <clipPath id="${id}clip"><path d="${CERA}"/></clipPath>
  </defs>`;

/* Relevo sem filtro: a mesma forma três vezes — sombra (baixo-direita),
   luz (cima-esquerda) e a face. Lê igual no navegador e no rasterizador. */
const relevo = (d, face, { sombra = '#3A0904', luz = '#FFD9C4', dx = 2.4, opS = 0.75, opL = 0.45 } = {}) => `
    <g transform="translate(${dx} ${dx * 1.25})" fill="${sombra}" fill-opacity="${opS}">${d}</g>
    <g transform="translate(${-dx * 0.5} ${-dx * 0.6})" fill="${luz}" fill-opacity="${opL}">${d}</g>
    <g fill="${face}">${d}</g>`;

const M_GRANDE = mCentrado(112);
const contas = (() => {
  const n = 44; let s = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    s += `<circle cx="${r2(C + Math.cos(a) * R_CONTAS)}" cy="${r2(C + Math.sin(a) * R_CONTAS)}" r="3.1"/>`;
  }
  return s;
})();

function base(id) {
  return `${defs(id)}
  <path d="${CERA_SOMBRA}" transform="translate(0 10)" fill="#000" fill-opacity="0.55" filter="url(#${id}sombra)"/>
  <path d="${CERA}" fill="url(#${id}cera)"/>
  <path d="${CERA}" fill="none" stroke="url(#${id}borda)" stroke-width="7" clip-path="url(#${id}clip)"/>
  <circle cx="${C}" cy="${C}" r="${R_POCO + 6}" fill="none" stroke="#F08A68" stroke-opacity="0.22" stroke-width="5"/>
  <circle cx="${C}" cy="${C}" r="${R_POCO}" fill="url(#${id}poco)"/>
  <circle cx="${C}" cy="${C}" r="${R_POCO - 2}" fill="none" stroke="url(#${id}aro)" stroke-width="6"/>
  <circle cx="${C}" cy="${C}" r="${R_POCO - 13}" fill="none" stroke="#3A0904" stroke-opacity="0.45" stroke-width="1.6"/>
  ${relevo(contas, '#C9573B', { dx: 1.2, opS: 0.7, opL: 0.35 })}
  <circle cx="${C}" cy="${C}" r="${R_MIOLO}" fill="#7A2214" fill-opacity="0.55"/>
  <circle cx="${C}" cy="${C}" r="${R_MIOLO}" fill="none" stroke="url(#${id}aro)" stroke-width="3"/>
  ${relevo(`<path d="${M_GRANDE}"/>`, `url(#${id}ouro)`, { sombra: '#2A0603', luz: '#FFF1C8', dx: 3, opS: 0.85, opL: 0.5 })}
  <path d="${CERA}" fill="url(#${id}brilho)"/>`;
}

function anel(id) {
  const letras = anelDeLetras('MENESTREL', { raio: R_LETRA, tam: 54, arco: ARCO });
  // O pé: a estrela no fundo, entre o L e o M, e dois pontos a ladeá-la.
  const pe = `<path d="${estrela(C, C + R_LETRA + 19, 11, 3.6)}"/>`
    + `<circle cx="${r2(C - 24)}" cy="${r2(C + R_LETRA + 16)}" r="3"/><circle cx="${r2(C + 24)}" cy="${r2(C + R_LETRA + 16)}" r="3"/>`;
  return `
  <defs>
    <linearGradient id="${id}letra" x1="0.2" y1="0" x2="0.8" y2="1">
      <stop offset="0" stop-color="#F6B092"/>
      <stop offset="1" stop-color="#DE7656"/>
    </linearGradient>
  </defs>
  ${relevo(letras + pe, `url(#${id}letra)`, { dx: 1.8, opS: 0.8, opL: 0.3 })}`;
}

const svg = (corpo, titulo) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}"${titulo ? ` role="img" aria-label="${titulo}"` : ''}>
  <!-- Marca do Menestrel (01/12/2026). Gerado por scripts/marca/gerar-selo.cjs: nao edite a mao. -->${corpo}
</svg>
`;

/* ── O COMPACTO (favicon, 16–64px) ───────────────────────────────────────────
   Sem letras em volta (viram ruído abaixo de 64px): a cera, um aro só e o M
   maior. Cera menos ondulada, para o recorte não parecer serrilhado. */
function compacto(id) {
  const cera = contornoDaCera(236, { amp: 0.8 });
  const M = mCentrado(198);
  return `
  <defs>
    <radialGradient id="${id}cera" cx="36%" cy="30%" r="78%">
      <stop offset="0" stop-color="#D2563A"/>
      <stop offset="0.45" stop-color="#A3321E"/>
      <stop offset="1" stop-color="#5E160C"/>
    </radialGradient>
    <linearGradient id="${id}ouro" x1="0.2" y1="0" x2="0.8" y2="1">
      <stop offset="0" stop-color="#FBE6A2"/>
      <stop offset="0.45" stop-color="#E6C066"/>
      <stop offset="1" stop-color="#B07E2C"/>
    </linearGradient>
  </defs>
  <path d="${cera}" fill="url(#${id}cera)"/>
  <circle cx="${C}" cy="${C}" r="168" fill="none" stroke="#3A0904" stroke-opacity="0.6" stroke-width="14"/>
  <circle cx="${C}" cy="${C + 4}" r="168" fill="none" stroke="#F59A78" stroke-opacity="0.25" stroke-width="5"/>
  <path d="${M}" transform="translate(4 6)" fill="#2A0603" fill-opacity="0.8"/>
  <path d="${M}" fill="url(#${id}ouro)"/>`;
}

const DEST = path.join(RAIZ, 'public', 'marca');
fs.mkdirSync(DEST, { recursive: true });
fs.writeFileSync(path.join(DEST, 'selo.svg'), svg(base('s') + anel('a'), 'Menestrel'));
fs.writeFileSync(path.join(DEST, 'selo-base.svg'), svg(base('b')));
fs.writeFileSync(path.join(DEST, 'selo-anel.svg'), svg(anel('a')));
fs.writeFileSync(path.join(RAIZ, 'public', 'favicon.svg'), svg(compacto('f'), 'Menestrel'));
console.log('ok: public/marca/{selo,selo-base,selo-anel}.svg e public/favicon.svg');
