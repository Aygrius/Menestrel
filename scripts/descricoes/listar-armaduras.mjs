import { sb } from './_sb.mjs';
const { data } = await sb.from('itens').select('id,nome,descricao,tipo_armadura,slot_equip').eq('grupo', 'Armaduras').order('nome').range(0, 999);
const fam = (d) => /sem marca de cultura/.test(d) ? 'base' : /com os símbolos de/.test(d) ? 'deus' : /no estilo de/.test(d) ? 'reino' : /no feitio d/.test(d) ? 'classe' : /^Conjunto/.test(d) ? 'conjunto' : 'outro';
const c = {}; const outros = []; const bases = []; const classes = new Set();
for (const i of data) { const f = fam(i.descricao || ''); c[f] = (c[f] || 0) + 1; if (f === 'outro') outros.push(`${i.id}|${i.nome}|${i.descricao}`); if (f === 'base') bases.push(`${i.nome} [${i.tipo_armadura}/${i.slot_equip}]`); if (f === 'classe') classes.add(i.descricao.replace(/^.*no feitio /, '')); }
console.log(c, '\nBASES:', bases.join('; '), '\nCLASSES:', [...classes].join(' | '), '\nOUTROS:\n' + outros.join('\n'));
const conj = data.find((i) => /^Conjunto de Armadura Leve de Calco/.test(i.nome)); console.log('\nCONJ:', conj.descricao);
