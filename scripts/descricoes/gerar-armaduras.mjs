/* Reescreve a fórmula das descrições de armadura (27/12/2026): peça + marca. Gera lote-armaduras.txt. */
import { sb } from './_sb.mjs';
import { writeFileSync } from 'node:fs';
const P = {
  'Gálea': ['A', 'um capacete de couro cozido reforçado com tiras de ferro, que cobre o alto da cabeça e deixa o rosto livre'],
  'Colete': ['O', 'uma veste sem mangas de couro acolchoado, que protege o tronco'],
  'Ombreira': ['A', 'uma peça de couro moldado presa por correias, que protege o ombro'],
  'Escudo Broquel': ['O', 'um pequeno escudo redondo de madeira e couro, empunhado pelo centro e ágil para aparar golpes'],
  'Braçadeira': ['A', 'uma tira de couro grosso afivelada ao antebraço'],
  'Calça': ['A', 'uma calça de couro reforçado, que protege as coxas sem prender o passo'],
  'Caneleira': ['A', 'uma peça de couro cozido afivelada à canela'],
  'Coturno': ['O', 'uma bota de couro de cano médio, amarrada com cadarços'],
  'Elmo Aberto': ['O', 'um capacete de aço que protege o crânio e a nuca e deixa o rosto descoberto'],
  'Cota Parcial': ['A', 'uma camisa de anéis de ferro entrelaçados, que cobre o tronco e os braços até o cotovelo'],
  'Espaldar': ['O', 'uma placa de aço articulada que cobre o ombro'],
  'Escudo Aquecedor': ['O', 'um escudo de madeira coberta de couro, de topo reto e ponta afilada, levado no braço'],
  'Avambraço': ['O', 'uma calha de aço que protege o antebraço, do pulso ao cotovelo'],
  'Greva': ['A', 'uma peça de malha e placas que protege a coxa'],
  'Perneira': ['A', 'uma placa de aço afivelada sobre a canela'],
  'Bota': ['A', 'uma bota de couro grosso reforçada com chapas de ferro'],
  'Elmo Fechado': ['O', 'um capacete de aço que envolve toda a cabeça, com uma viseira estreita para os olhos'],
  'Cota Completa': ['A', 'uma armadura de placas de aço sobre malha, que cobre o tronco inteiro'],
  'Espaldar Pesado': ['O', 'um conjunto de placas largas de aço sobrepostas, que cobre o ombro e o alto do braço'],
  'Escudo Pipa': ['O', 'um escudo alto de madeira e ferro, largo em cima e afilado embaixo, que cobre do ombro ao joelho'],
  'Manopla': ['A', 'uma luva de placas de aço articuladas, que protege a mão e o antebraço'],
  'Greva Fechada': ['A', 'uma peça de placas de aço que envolve a coxa por inteiro'],
  'Perneira Pesada': ['A', 'uma placa de aço que envolve a canela e o joelho'],
  'Bota Pesada': ['A', 'um calçado de placas de aço articuladas sobre couro'],
};
const M = {
  'Barda': 'A barda é a armadura completa da montaria, com flancos, garupa e ancas cobertos de placas rebitadas sobre loriga; custa mais que o animal que a veste, pesa como um homem armado e é o que separa um cavalo de guerra de um cavalo morto.',
  'Caneleiras de Montaria': 'As caneleiras de montaria são lâminas de couro cozido afiveladas às canelas do animal, que guardam as pernas, por onde a infantaria tenta derrubar uma montaria.',
  'Chanfron': 'O chanfron é uma máscara de aço moldada sobre a cara do animal, com copos sobre os olhos e um chifre curto no meio da testa, que fecha o alvo mais fácil de uma montaria em carga.',
  'Crinum': 'O crinum é uma fileira de escamas de aço articuladas que acompanha o pescoço do animal, da crina à cernelha, e protege a única parte dele que fica alta, exposta e ao alcance de uma espada.',
  'Peitoral de Montaria': 'O peitoral de montaria é uma placa curva de aço pendurada do arreio sobre o peito do animal, que recebe o que vem de frente, pois na carga a montaria toma o golpe antes do cavaleiro.',
};
const nat = { 'Carapaça': ['A carapaça', 'é armadura natural pesada'], 'Escamas': ['As escamas', 'são armadura natural média'], 'Pele Grossa': ['A pele grossa', 'é armadura natural leve'] };
const { data } = await sb.from('itens').select('id,nome,descricao').eq('grupo', 'Armaduras').order('nome').range(0, 999);
const out = [], sem = [];
const chaves = Object.keys(P).sort((a, b) => b.length - a.length);
for (const i of data) {
  const d = i.descricao || ''; let t = M[i.nome], m;
  if (t) { /* manual */ }
  else if ((m = i.nome.match(/^(Carapaça|Escamas|Pele Grossa) (d[aeo]s? .+)$/))) t = `${nat[m[1]][0]} ${m[2].toLowerCase()} ${nat[m[1]][1]}, parte do corpo da própria criatura.`;
  else if ((m = i.nome.match(/^Conjunto de Armadura Natural/))) t = d.replace(/^Armadura natural (\S+) \((.+?)\), para criaturas\./, (a, b, c) => `O conjunto de armadura natural ${b} é a proteção de ${c} que cobre o corpo inteiro de certas criaturas.`);
  else if (/^Conjunto/.test(i.nome)) t = d.replace(/^Conjunto de armadura (\S+) (.+?)\. Peças/, (a, b, c) => `O conjunto de armadura ${b} ${c} é a armadura inteira, da cabeça aos pés. Peças`);
  else {
    const k = chaves.find((c) => i.nome === c || i.nome.startsWith(c + ' de '));
    if (k) {
      const resto = i.nome.slice(k.length); const nome = `${P[k][0]} ${k.toLowerCase()}${resto}`;
      const marca = /sem marca de cultura/.test(d) ? ', sem marca de cultura, como sai da bancada de quem aprendeu a receita'
        : (m = d.match(/com os símbolos de (.+?)\./)) ? `, com os símbolos de ${m[1]} gravados`
        : (m = d.match(/no estilo de (.+?)\./)) ? `, ${P[k][0] === "O" ? "feito" : "feita"} no estilo de ${m[1]}`
        : (m = d.match(/no feitio (d[oa]s? .+?)\./)) ? `, no feitio ${m[1]}` : null;
      if (marca !== null) t = `${nome} é ${P[k][1]}${marca}.`;
    }
  }
  if (!t || t === d && !/^O conjunto/.test(t)) { sem.push(i.nome + ' :: ' + d.slice(0, 60)); continue; }
  out.push(i.id + '|' + t.replace(/\s+/g, ' ').trim());
}
writeFileSync('scripts/descricoes/lote-armaduras.txt', out.join('\n'));
console.log(out.length, 'sem:', sem.length, sem.slice(0, 8));
for (const n of [0, 9, 30, 75, 82, 95, 200, 330, 400, 440]) console.log(out[n]);
