/* node scripts/descricoes/listar.mjs <grupo> [magico]  — id | nome | descrição dos itens escritos à mão */
import { sb } from './_sb.mjs';
const [grupo, mag] = process.argv.slice(2);
let out = [], de = 0;
for (;;) {
  const { data, error } = await sb.from('itens').select('id,nome,descricao,magico,efeito_positivo').eq('grupo', grupo).order('nome').range(de, de + 999);
  if (error) throw error; out.push(...data); if (data.length < 1000) break; de += 1000;
}
out = out.filter((i) => !/^(Receita|Pergaminho) /.test(i.nome) && !/no feitio d/.test(i.descricao || '') && (mag ? i.magico : !i.magico));
for (const i of out) console.log(`${i.id}|${i.nome}|${(i.descricao || '').replace(/\s+/g, ' ')}`);
