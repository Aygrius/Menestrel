/* node scripts/descricoes/aplicar-criaturas.mjs [--conferir]
   Aplica as descrições de bestiário (27/12/2026) dos três lotes .mjs.
   Os textos de antes estão em backup_descricoes_criaturas_2026_12_27b.
   --conferir só lista o que falta e o que sobra, sem gravar. */
import { sb } from './_sb.mjs';
import animais from './criaturas-animais.mjs';
import planos from './criaturas-planos.mjs';
import sombras from './criaturas-sombras.mjs';
const lote = { ...animais, ...planos, ...sombras };
const soConferir = process.argv.includes('--conferir');
const { data, error } = await sb.from('criaturas').select('id,nome,tipo');
if (error) throw error;
const ids = new Set(data.map((c) => String(c.id)));
const fora = data.filter((c) => !(c.id in lote));
console.log('no lote', Object.keys(lote).length, '| criaturas', data.length);
console.log('ficam como estão:', fora.map((c) => c.nome).join(', '));
console.log('ids do lote que não existem:', Object.keys(lote).filter((k) => !ids.has(k)).join(', ') || '-');
const ruins = Object.entries(lote).filter(([, t]) => typeof t !== 'string' || t.length < 300 || /\$\{|undefined/.test(t));
console.log('textos suspeitos:', ruins.map(([k]) => k).join(', ') || '-');
const tam = Object.values(lote).map((t) => t.length);
console.log('tamanho médio', Math.round(tam.reduce((a, b) => a + b, 0) / tam.length), 'menor', Math.min(...tam), 'maior', Math.max(...tam));
if (soConferir || ruins.length) process.exit(ruins.length ? 1 : 0);
let ok = 0; const falhas = [];
for (const [id, descricao] of Object.entries(lote)) {
  const r = await sb.from('criaturas').update({ descricao }).eq('id', Number(id)).select('id');
  if (r.error || !r.data || r.data.length !== 1) falhas.push(id + ': ' + (r.error ? r.error.message : 'não achou')); else ok++;
}
console.log('gravadas', ok, 'falhas', falhas);
