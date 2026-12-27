/* node scripts/descricoes/aplicar.mjs <tabela> <arquivo.txt>
   Cada linha: id|descrição nova. Linhas vazias e começadas por # são ignoradas.
   Os textos de antes estão em backup_descricoes_geral_2026_12_27. */
import { sb } from './_sb.mjs';
import { readFileSync } from 'node:fs';
const [tabela, arq] = process.argv.slice(2);
let ok = 0; const falhas = [];
for (const l of readFileSync(arq, 'utf8').split(/\r?\n/)) {
  if (!l.trim() || l.startsWith('#')) continue;
  const k = l.indexOf('|'); const id = l.slice(0, k).trim(); const d = l.slice(k + 1).trim();
  if (!id || d.length < 20) { falhas.push('linha ruim: ' + l.slice(0, 40)); continue; }
  const { data, error } = await sb.from(tabela).update({ descricao: d }).eq('id', id).select('id');
  if (error || !data || data.length !== 1) falhas.push(id + ': ' + (error ? error.message : 'não achou')); else ok++;
}
console.log('ok', ok, 'falhas', falhas);
