import fs from 'fs';
import { createRequire } from 'module';
const sharp = createRequire('C:/dev/Menestrel/package.json')('sharp');
import { gerar, rast, R } from './gen.mjs';
const nomes = process.argv[2] ? process.argv[2].split(',') : fs.readFileSync('alvo.txt','utf8').split(/\r?\n/).filter(Boolean);
const out = process.argv[3] || 'folha.png';
const C = 60, COLS = 10, rows = Math.ceil(nomes.length / COLS), W = COLS * C * 2 + COLS * 8, H = rows * (C + 6);
const img = new Uint8Array(W * H).fill(255);
const put = (bits, ox, oy) => { for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { const sx = Math.floor(x * R / C), sy = Math.floor(y * R / C); if (bits[sy * R + sx]) img[(oy + y) * W + ox + x] = 30; } };
let i = 0;
for (const n of nomes) {
  const svg = fs.readFileSync(`node_modules/@tabler/icons/icons/outline/${n}.svg`, 'utf8');
  const inner = svg.replace(/^[\s\S]*?>/, '').replace(/<\/svg>\s*$/, '').replace(/<path stroke="none"[^>]*>/, '');
  const { final } = await gerar(n);
  const cx = (i % COLS) * (C * 2 + 8), cy = Math.floor(i / COLS) * (C + 6);
  put(rast(inner), cx, cy); put(final, cx + C, cy); i++;
}
await sharp(Buffer.from(img), { raw: { width: W, height: H, channels: 1 } }).png().toFile(out);
console.log(out, W, H);
