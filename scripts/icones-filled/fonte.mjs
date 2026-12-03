import fs from 'fs';
import { createRequire } from 'module';
const req = createRequire(import.meta.url);
const sharp = createRequire('C:/dev/Menestrel/package.json')('sharp');
const potrace = req('potrace'), opentype = req('opentype.js'), wawoff2 = req('wawoff2');
import { gerar, R } from './gen.mjs';
const nomes = fs.readFileSync('alvo.txt', 'utf8').split(/\r?\n/).filter(Boolean).sort();
const E = 1000 / R;                                  // px -> unidades da fonte (1000/em)
const X = x => x * E, Y = y => 900 - y * E;          // mesmo mapeamento do tabler-icons (asc 900, desc -100)
const traceP = buf => new Promise((ok, no) => potrace.trace(buf, { turdSize: 6, optTolerance: 0.3, threshold: 128, blackOnWhite: true }, (e, svg) => e ? no(e) : ok(svg)));
const glifos = [new opentype.Glyph({ name: '.notdef', unicode: 0, advanceWidth: 1000, path: new opentype.Path() })];
const css = [];
let cp = 0xE000;
fs.mkdirSync('svg-final', { recursive: true });
for (const n of nomes) {
  const { final } = await gerar(n);
  const png = await sharp(Buffer.from(final.map(b => (b ? 0 : 255))), { raw: { width: R, height: R, channels: 1 } }).png().toBuffer();
  const svg = await traceP(png);
  const d = (svg.match(/ d="([^"]*)"/) || [])[1] || '';
  fs.writeFileSync(`svg-final/${n}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${R} ${R}"><path d="${d}" fill-rule="nonzero"/></svg>`);
  const p = new opentype.Path(); const t = d.match(/[MLCZ]|-?\d*\.?\d+(?:e-?\d+)?/gi) || []; let i = 0, cmd;
  const num = () => parseFloat(t[i++]);
  while (i < t.length) {
    if (/[MLCZ]/i.test(t[i])) cmd = t[i++].toUpperCase();
    if (cmd === 'M') { p.moveTo(X(num()), Y(num())); cmd = 'L'; }
    else if (cmd === 'L') p.lineTo(X(num()), Y(num()));
    else if (cmd === 'C') { const a = [num(), num(), num(), num(), num(), num()]; p.curveTo(X(a[0]), Y(a[1]), X(a[2]), Y(a[3]), X(a[4]), Y(a[5])); }
    else if (cmd === 'Z') { p.close(); }
    else throw new Error('comando ' + t[i] + ' em ' + n);
  }
  glifos.push(new opentype.Glyph({ name: n.replace(/-/g, '_'), unicode: cp, advanceWidth: 1000, path: p }));
  css.push(`.ti.ti-${n}::before{font-family:"menestrel-filled"!important;content:"` + String.fromCharCode(92) + cp.toString(16) + `"}`);
  cp++;
}
const font = new opentype.Font({ familyName: 'menestrel-filled', styleName: 'Regular', unitsPerEm: 1000, ascender: 900, descender: -100, glyphs: glifos });
const ttf = Buffer.from(font.toArrayBuffer());
fs.writeFileSync('menestrel-filled.ttf', ttf);
fs.writeFileSync('menestrel-filled.woff2', Buffer.from(await wawoff2.compress(ttf)));
fs.writeFileSync('regras.css', css.join('\n') + '\n');
console.log('glifos', glifos.length - 1, 'ttf', ttf.length, 'woff2', fs.statSync('menestrel-filled.woff2').size);
