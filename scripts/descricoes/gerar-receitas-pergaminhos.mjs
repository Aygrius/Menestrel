/* Fórmula nova das receitas e dos pergaminhos (27/12/2026): abre no molde "O/A X é…", a regra fica como estava. */
import { sb } from './_sb.mjs';
import { writeFileSync } from 'node:fs';
const out = [], sem = [];
for (const p of ['Receita de %', 'Pergaminho %']) {
  const { data } = await sb.from('itens').select('id,nome,descricao').ilike('nome', p).order('id').range(0, 999);
  for (const i of data) {
    const d = (i.descricao || '').trim(); let t = null, m;
    if ((m = d.match(/^Instruções para fabricar (.+?): os materiais, as medidas e a ordem do trabalho\. (.+)$/s))) t = `A ${i.nome[0].toLowerCase() + i.nome.slice(1)} é uma folha de pergaminho com os materiais, as medidas e a ordem do trabalho para fabricar ${m[1]}. ${m[2]}`;
    else if ((m = d.match(/^Instruções para fabricar (.+? de qualquer cultura)\. (.+)$/s))) t = `A ${i.nome[0].toLowerCase() + i.nome.slice(1)} é uma folha de pergaminho com os materiais, as medidas e a ordem do trabalho para fabricar ${m[1]}. ${m[2]}`;
    else if ((m = d.match(/^Pergaminho com instruções para o (aprendizado da magia|treino da técnica de combate) (.+)$/s))) t = `O pergaminho ${i.nome.replace(/^Pergaminho /, '')} é um rolo escrito à mão, com as instruções para o ${m[1]} ${m[2]}`;
    if (!t) { sem.push(`${i.id}|${i.nome}|${d.slice(0, 200)}`); continue; }
    out.push(i.id + '|' + t.replace(/\s+/g, ' '));
  }
}
writeFileSync('scripts/descricoes/lote-receitas-pergaminhos.txt', out.join('\n'));
console.log(out.length, 'sem:', sem.length); console.log(sem.join('\n')); console.log(out[0]); console.log(out[300]); console.log(out[out.length - 1]);
