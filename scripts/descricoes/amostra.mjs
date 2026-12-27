import { sb } from './_sb.mjs';
for (const p of ['Receita de %', 'Pergaminho %']) {
  const { data } = await sb.from('itens').select('id,nome,descricao').ilike('nome', p).order('id').range(0, 999);
  const formas = {}; for (const i of data) { const f = (i.descricao || '').replace(i.nome.replace(/^(Receita de|Pergaminho) /, ''), 'X').replace(/\d+/g, 'N').replace(/alcance .+? e duração .+?\./, 'alcance A e duração D.').replace(/(um|uma) [a-zçãéí]+ de alcance/, 'T de alcance').replace(/horas de \S+,/, 'horas de V,'); (formas[f] = formas[f] || []).push(i.nome); }
  console.log(p, data.length); for (const [f, ns] of Object.entries(formas).sort((a, b) => b[1].length - a[1].length).slice(0, 8)) console.log(ns.length, '::', f.slice(0, 330), '  ex:', ns[0]);
}
