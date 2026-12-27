/* node scripts/descricoes/dump-criaturas.mjs <saida.txt>
   Uma criatura por bloco: cabeçalho com os dados de regra e a descrição atual. */
import { sb } from './_sb.mjs';
import { writeFileSync } from 'node:fs';
const { data, error } = await sb.from('criaturas')
  .select('id,nome,tipo,subtipo,plano,estagio,altura,peso,elemento,coletivo,montaria,descricao').order('tipo').order('nome');
if (error) throw error;
writeFileSync(process.argv[2], data.map((c) =>
  `## ${c.id} | ${c.nome} | ${c.tipo}${c.subtipo ? '/' + c.subtipo : ''} | plano ${c.plano || '-'} | est ${c.estagio} | alt ${c.altura || '-'} | peso ${c.peso || '-'} | elem ${c.elemento || '-'} | col ${c.coletivo || '-'}${c.montaria ? ' | montaria' : ''}\n${c.descricao}\n`).join('\n'));
console.log(data.length);
