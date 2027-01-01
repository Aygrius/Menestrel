/* A GRADE DE TERRENO DO MAPA (01/01/2027)
 *
 *   node scripts/mapa/terreno.mjs
 *
 * Usuário: "os dragonianos vivem em montanhas, e vejo que você colocou próximo
 * de Bassani. Trols e Dragões e outras criaturas também vivem em montanhas."
 * O mapa deduzia o terreno de um ponto pelo NOME de terreno mais próximo (até
 * 260 unidades, ~280 km): a Serra de Saupami, a 125 de Bassani, fazia a
 * planície em volta da cidade contar como montanha.
 *
 * Este script lê o desenho (public/mapa/tagmar.svg) e grava
 * public/mapa/terreno.json: uma grade de CEL unidades por célula, 4 bits cada:
 *   0 = sem dado (água)   1 = Pradaria   2 = Floresta   3 = Montanha
 *   4 = Deserto           5 = Gelo
 * A cor do grupo "base" (+ "biomas" e "ilhas") diz pradaria, floresta, deserto
 * e gelo; o corpo das serras do grupo "relevo" (#DCE4D4 e #E9EAE2) diz
 * montanha e passa por cima.
 *
 * Rodar de novo sempre que o mapa for exportado do Corel (junto do agua.mjs).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const CEL = 20, SUB = 4;
const svg = readFileSync('public/mapa/tagmar.svg', 'utf8');
const vb = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
const L = +vb[1], A = +vb[2];
const NX = Math.ceil(L / CEL), NY = Math.ceil(A / CEL), FX = NX * SUB, FY = NY * SUB;
const grupo = (id) => { const i = svg.indexOf(`<g id="${id}">`); return i < 0 ? '' : svg.slice(i, svg.indexOf('</g>', i) + 4); };
const cab = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${NX * CEL} ${NY * CEL}" width="${FX}" height="${FY}" fill-rule="evenodd" shape-rendering="crispEdges">`;
const pixels = async (miolo) => (await sharp(Buffer.from(cab + miolo + '</svg>')).resize(FX, FY, { fit: 'fill' }).removeAlpha().raw().toBuffer());

const AGUA = '#FF00FF';
// cor → terreno. As cores são as do exportador (scripts do Corel).
const COR = {
  '#C9F5DB': 1, '#CEF5DF': 1, '#B6EFCD': 1, '#BEF1D4': 1,   // verdes claros: pradaria
  '#99E4C1': 2,                                              // verde cheio: floresta
  '#EBE0BF': 4, '#F2E6C6': 4, '#EEDDBB': 4,                  // areia: deserto
  '#FEFEFE': 5,                                              // branco: gelo
  '#D6D9D2': 3, '#C6CAC5': 3,                                // cinza: pedra
};
const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const paleta = Object.entries(COR).map(([h, t]) => [rgb(h), t]);
const semOpacidade = (g) => g.replace(/ opacity="[^"]*"/g, '');

const chao = await pixels(`<rect width="100%" height="100%" fill="${AGUA}"/>` + semOpacidade(grupo('base')) + semOpacidade(grupo('biomas')) + semOpacidade(grupo('ilhas')));
const corpo = [...grupo('relevo').matchAll(/<path ([^>]*?)d="([^"]+)"/g)].filter((m) => /fill="#(DCE4D4|E9EAE2)"/.test(m[1])).map((m) => `<path fill="#000000" d="${m[2]}"/>`).join('');
const serra = await pixels('<rect width="100%" height="100%" fill="#FFFFFF"/>' + corpo);

const celulas = new Uint8Array(NX * NY), [ar, ag, ab] = rgb(AGUA);
for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
  const votos = [0, 0, 0, 0, 0, 0]; let montanha = 0;
  for (let dj = 0; dj < SUB; dj++) for (let di = 0; di < SUB; di++) {
    const k = ((j * SUB + dj) * FX + i * SUB + di) * 3, r = chao[k], g = chao[k + 1], b = chao[k + 2];
    if (serra[k] < 128) montanha++;
    if (Math.abs(r - ar) + Math.abs(g - ag) + Math.abs(b - ab) < 60) { votos[0]++; continue; }
    let melhor = 1, d = Infinity;
    for (const [[pr, pg, pb], t] of paleta) { const q = (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2; if (q < d) { d = q; melhor = t; } }
    votos[melhor]++;
  }
  const terra = SUB * SUB - votos[0];
  if (!terra) continue;                                   // só água
  let t = 1, n = -1; for (let q = 1; q <= 5; q++) if (votos[q] > n) { n = votos[q]; t = q; }
  if (montanha * 3 >= SUB * SUB) t = 3;                   // um terço da célula com serra já é serra
  celulas[j * NX + i] = t;
}
const bytes = new Uint8Array(Math.ceil(NX * NY / 2));
for (let k = 0; k < celulas.length; k++) bytes[k >> 1] |= celulas[k] << ((k & 1) * 4);
writeFileSync('public/mapa/terreno.json', JSON.stringify({ cel: CEL, nx: NX, ny: NY, bits: Buffer.from(bytes).toString('base64') }));
const conta = [0, 0, 0, 0, 0, 0]; celulas.forEach((t) => conta[t]++);
console.log(`grade ${NX}×${NY}: água ${conta[0]}, pradaria ${conta[1]}, floresta ${conta[2]}, montanha ${conta[3]}, deserto ${conta[4]}, gelo ${conta[5]}; ${Math.round(Buffer.from(bytes).toString('base64').length / 1024)} KB`);
if (process.env.PREVIA) {
  const cores = [[131, 214, 234], [190, 241, 212], [60, 160, 100], [120, 120, 120], [235, 224, 191], [255, 255, 255]];
  const img = Buffer.alloc(NX * NY * 3); celulas.forEach((t, k) => cores[t].forEach((v, c) => { img[k * 3 + c] = v; }));
  await sharp(img, { raw: { width: NX, height: NY, channels: 3 } }).resize(NX * 4, NY * 4, { kernel: 'nearest' }).png().toFile(process.env.PREVIA);
}
