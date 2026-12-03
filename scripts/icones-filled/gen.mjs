import fs from 'fs';
import { Resvg } from '@resvg/resvg-js';
const OUT = 'svg-filled'; fs.mkdirSync(OUT, { recursive: true });
const R = 240, K = R / 24;                       // raster 240px = 24 unidades
const nomes = (process.argv[2] ? process.argv[2].split(',') : fs.readFileSync('alvo.txt', 'utf8').split(/\r?\n/).filter(Boolean));
const ajustes = fs.existsSync('ajustes.json') ? JSON.parse(fs.readFileSync('ajustes.json', 'utf8')) : {};

function elementos(svg) {
  const els = [];
  const re = /<(path|circle|rect|line|polyline|polygon|ellipse)\b([^>]*?)\/?>/g; let m;
  while ((m = re.exec(svg))) { if (/stroke="none"/.test(m[2])) continue; els.push(`<${m[1]}${m[2].replace(/\s*\/$/, '')}/>`); }
  return els;
}
function rast(inner, sw = 2) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${R}" height="${R}" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  const px = new Resvg(svg, { fitTo: { mode: 'width', value: R } }).render().pixels;
  const a = new Uint8Array(R * R); for (let i = 0; i < R * R; i++) a[i] = px[i * 4 + 3] > 127 ? 1 : 0; return a;
}
function silhueta(a) {                            // traço + tudo que ele cerca
  const fora = new Uint8Array(R * R), pilha = [];
  for (let i = 0; i < R; i++) pilha.push(i, (R - 1) * R + i, i * R, i * R + R - 1);
  while (pilha.length) { const p = pilha.pop(); if (fora[p] || a[p]) continue; fora[p] = 1; const x = p % R, y = (p / R) | 0;
    if (x > 0) pilha.push(p - 1); if (x < R - 1) pilha.push(p + 1); if (y > 0) pilha.push(p - R); if (y < R - 1) pilha.push(p + R); }
  const s = new Uint8Array(R * R); for (let i = 0; i < R * R; i++) s[i] = fora[i] ? 0 : 1; return s;
}
function erode(s, r) {                            // erosão por disco de raio r px
  const o = new Uint8Array(R * R); const off = [];
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r) off.push([dx, dy]);
  for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) { if (!s[y * R + x]) continue; let ok = 1;
    for (const [dx, dy] of off) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= R || Y >= R || !s[Y * R + X]) { ok = 0; break; } } o[y * R + x] = ok; }
  return o;
}
const area = a => a.reduce((t, v) => t + v, 0);
export async function gerar(nome) {
  const fonte = fs.readFileSync(`node_modules/@tabler/icons/icons/outline/${nome}.svg`, 'utf8');
  const els = elementos(fonte); const aj = ajustes[nome] || {};
  const sw = aj.peso || 2;
  const todos = rast(els.join(''), sw); const S = silhueta(todos);
  const texto = aj.texto || /^(number-|letter-)/.test(nome);
  const cercado = texto ? 0 : area(S) - area(todos);
  let final = S.slice();
  if (cercado > 0 && !aj.semVao) {
    const R1 = Math.round((aj.margem ?? 1.0) * K);
    els.forEach((e, i) => {
      if ((aj.manter || []).includes(i)) return;
      const resto = els.filter((_, j) => j !== i).join('');
      if (!resto) return;
      const Si = erode(silhueta(rast(resto, sw)), R1);
      const ponto = area(rast(e, 1)) < 150;
      const vao = rast(e, aj.vao || (ponto ? 2.4 : 1.5));
      for (let p = 0; p < R * R; p++) if (vao[p] && Si[p]) final[p] = 0;
    });
  }
  if (cercado === 0 && !aj.peso) final = texto ? rast(els.join(''), 2.6) : silhueta(rast(els.join(''), 2.6)); // linear: traço mais cheio
  return { final, cercado };
}
export { R, K, rast };
if (process.argv[1].endsWith('gen.mjs')) {
  for (const n of nomes) { const { final } = await gerar(n); fs.writeFileSync(`${OUT}/${n}.bin`, Buffer.from(final)); }
  console.log('ok', nomes.length);
}
