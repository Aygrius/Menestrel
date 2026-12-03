/* Monta a fonte a partir de svg-final/*.svg (o traçado do potrace), orientando
   cada contorno pelo aninhamento: par = horário na tela, ímpar = anti-horário,
   para a regra nonzero da fonte respeitar os furos (o potrace conta com evenodd). */
import fs from 'fs';
import { createRequire } from 'module';
const req = createRequire(import.meta.url);
const opentype = req('opentype.js'), wawoff2 = req('wawoff2');
const R = 240, E = 1000 / R, X = x => x * E, Y = y => 900 - y * E;
function subpaths(d) {
  const t = d.match(/[MLCZ]|-?\d*\.?\d+(?:e-?\d+)?/gi) || []; let i = 0, cmd; const num = () => parseFloat(t[i++]);
  const out = []; let cur = null;
  while (i < t.length) {
    if (/[MLCZ]/i.test(t[i])) cmd = t[i++].toUpperCase();
    if (cmd === 'M') { cur = { ini: [num(), num()], seg: [] }; out.push(cur); cmd = 'L'; }
    else if (cmd === 'L') cur.seg.push({ c: [], p: [num(), num()] });
    else if (cmd === 'C') { const a = [num(), num(), num(), num(), num(), num()]; cur.seg.push({ c: [[a[0], a[1]], [a[2], a[3]]], p: [a[4], a[5]] }); }
    else if (cmd === 'Z') { }
    else throw new Error('cmd ' + t[i]);
  }
  return out;
}
function poligono(sp) {                     // amostra as curvas
  const pts = [sp.ini]; let a = sp.ini;
  for (const s of sp.seg) {
    if (!s.c.length) pts.push(s.p);
    else for (let k = 1; k <= 8; k++) { const u = k / 8, v = 1 - u;
      pts.push([v*v*v*a[0] + 3*v*v*u*s.c[0][0] + 3*v*u*u*s.c[1][0] + u*u*u*s.p[0], v*v*v*a[1] + 3*v*v*u*s.c[0][1] + 3*v*u*u*s.c[1][1] + u*u*u*s.p[1]]); }
    a = s.p;
  }
  return pts;
}
const areaSinal = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const dentro = (pt, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
  const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c; } return c; };
function inverter(sp) {
  const nos = [sp.ini, ...sp.seg.map(s => s.p)]; const seg = [];
  for (let k = sp.seg.length - 1; k >= 0; k--) { const s = sp.seg[k]; seg.push({ c: s.c.length ? [s.c[1], s.c[0]] : [], p: nos[k] }); }
  return { ini: nos[nos.length - 1], seg };
}
const nomes = fs.readdirSync('svg-final').filter(f => f.endsWith('.svg')).map(f => f.slice(0, -4)).sort();
const glifos = [new opentype.Glyph({ name: '.notdef', unicode: 0, advanceWidth: 1000, path: new opentype.Path() })];
const css = []; let cp = 0xE000;
for (const n of nomes) {
  const d = (fs.readFileSync(`svg-final/${n}.svg`, 'utf8').match(/ d="([^"]*)"/) || [])[1] || '';
  const sps = subpaths(d); const polis = sps.map(poligono);
  const p = new opentype.Path();
  sps.forEach((sp, i) => {
    const prof = polis.reduce((t, P, j) => t + (j !== i && Math.abs(areaSinal(P)) > Math.abs(areaSinal(polis[i])) && dentro(polis[i][0], P) ? 1 : 0), 0);
    // tela (y para baixo): área > 0 = horário. Externo horário, furo anti-horário.
    const quer = prof % 2 === 0 ? 1 : -1;
    const s = Math.sign(areaSinal(polis[i])) === quer ? sp : inverter(sp);
    p.moveTo(X(s.ini[0]), Y(s.ini[1]));
    for (const g of s.seg) g.c.length ? p.curveTo(X(g.c[0][0]), Y(g.c[0][1]), X(g.c[1][0]), Y(g.c[1][1]), X(g.p[0]), Y(g.p[1])) : p.lineTo(X(g.p[0]), Y(g.p[1]));
    p.close();
  });
  glifos.push(new opentype.Glyph({ name: n.replace(/-/g, '_'), unicode: cp, advanceWidth: 1000, path: p }));
  css.push(`.ti.ti-${n}::before{font-family:"menestrel-filled"!important;content:"` + String.fromCharCode(92) + cp.toString(16) + `"}`);
  cp++;
}
const font = new opentype.Font({ familyName: 'menestrel-filled', styleName: 'Regular', unitsPerEm: 1000, ascender: 900, descender: -100, glyphs: glifos });
const ttf = Buffer.from(font.toArrayBuffer());
fs.writeFileSync('menestrel-filled.ttf', ttf);
fs.writeFileSync('menestrel-filled.woff2', Buffer.from(await wawoff2.compress(ttf)));
fs.writeFileSync('regras.css', css.join('\n') + '\n');
console.log('glifos', glifos.length - 1, 'woff2', fs.statSync('menestrel-filled.woff2').size);
