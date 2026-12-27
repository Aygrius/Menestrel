/* Quantos itens ainda não abrem no molde "O/A/Os/As <nome> é/são…" (ou nome próprio + é). */
import { sb } from './_sb.mjs';
let todos = [], de = 0;
for (;;) { const { data } = await sb.from('itens').select('id,nome,grupo,descricao').order('id').range(de, de + 999); todos.push(...data); if (data.length < 1000) break; de += 1000; }
const fora = todos.filter((i) => !/^(O|A|Os|As) \S|^\S+( \S+){0,3} (é|são) /.test(i.descricao || ''));
console.log('itens', todos.length, 'fora do molde', fora.length);
for (const i of fora) console.log(`${i.id}|${i.grupo}|${i.nome}|${(i.descricao || '').slice(0, 90)}`);
