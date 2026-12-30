// uso: node scripts/recolorir-liquido.cjs <png original> <saida.png> <matiz 0-360|preto|branco> [sat] [valor] [mascara: elixir|veneno]
// Troca SÓ a cor do líquido de uma pintura de frasco: o vidro, a rolha, o lacre e o cordão
// ficam como estão, e o frasco sai idêntico ao do exemplo (30/12/2026, usuário: "Eu quero que
// sejam imagens iguais para os elixires usando este de exemplo"). A máscara é pela cor do
// líquido do original: âmbar no Elixir, verde no Veneno.
const sharp = require('sharp');
const [src, dst, cor, sArg, vArg, tipo = 'elixir'] = process.argv.slice(2);
const liso = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function hsv(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0;
  if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
  return [h, mx ? d / mx : 0, mx / 255];
}
function rgb(h, s, v) {
  const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c; let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0]; else if (h < 120) [r, g, b] = [x, c, 0]; else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c]; else if (h < 300) [r, g, b] = [x, 0, c]; else [r, g, b] = [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}
(async () => {
  const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, fS = sArg ? +sArg : 1, fV = vArg ? +vArg : 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 3, [h, s, v] = hsv(data[i], data[i + 1], data[i + 2]);
    let w;
    if (tipo === 'veneno') w = liso(55, 70, h) * (1 - liso(150, 170, h)) * liso(0.25, 0.45, s) * liso(0.06, 0.14, v);
    else {
      /* Âmbar e o vermelho escuro do fundo do líquido; de fora ficam, pelo LUGAR (frações do
         quadro do exemplo), o que tem a mesma cor e não é líquido: a rolha vista pelo vidro,
         o cordão do gargalo, o fio que desce e o lacre de cera. */
      const fx = x / W, fy = y / H, noTom = h > 345 ? 1 : 1 - liso(48, 58, h);
      const cordao = fy > 0.298 && fy < 0.390 && fx > 0.385 && fx < 0.602;
      const fio = fy > 0.335 && fy < 0.445 && fx > 0.508 && fx < 0.578;
      const lacre = 1 - liso(0.0735, 0.0775, Math.hypot(fx - 0.562, fy - 0.498));
      /* No bojo, o âmbar pálido dos reflexos também é líquido; a franja do fio, cor de palha,
         só não vai junto porque ali a régua de saturação segue alta. */
      const franja = fx > 0.540 && fx < 0.640 && fy > 0.555 && fy < 0.675;
      const bojo = franja ? 0 : liso(0.37, 0.44, fy);
      const sat = liso(0.55 - 0.27 * bojo, 0.75 - 0.30 * bojo, s);
      w = (cordao || fio) ? 0 : noTom * sat * liso(0.10, 0.20, v) * liso(0.296, 0.304, fy) * (1 - lacre);
    }
    if (w <= 0) continue;
    let n;
    if (cor === 'preto') n = rgb(h, s * 0.12, Math.pow(v, 1.5) * 0.30 + liso(0.8, 1, v) * 0.25);
    else if (cor === 'branco') n = rgb(40, Math.min(0.07, s * 0.07), 0.66 + 0.34 * v);
    else n = rgb(+cor, Math.min(1, s * fS), Math.min(1, v * fV));
    for (let c = 0; c < 3; c++) data[i + c] = Math.round(data[i + c] * (1 - w) + n[c] * w);
  }
  await sharp(data, { raw: { width: W, height: H, channels: 3 } }).png().toFile(dst);
  console.log(dst);
})().catch((e) => { console.error(e); process.exit(1); });
