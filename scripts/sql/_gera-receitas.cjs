// Gera scripts/sql/receitas-revisao-2026-12-31.sql (revisão dos materiais e quantidades).
const fs = require('fs');
const F = { art: 'equipamento_de_artesao', carp: 'equipamento_de_carpinteiro' };
// "aco:3,lenha:1,!carp" → jsonb; "!x" é ferramenta.
const mat = (t) => JSON.stringify(t.split(',').map((p) => {
  p = p.trim();
  if (p.startsWith('!')) return { qtd: 1, slug: F[p.slice(1)] || p.slice(1), ferramenta: true };
  const [slug, q] = p.split(':');
  return { qtd: Number(q), slug: ({ couro: 'couro_curtido', corda: 'corda_material', marfim: 'marfim_animal', oleo: 'oleo_refinado', ouro: 'ouro_bruto' })[slug] || slug };
}));
const G = {
  Armas: {
    'Soqueira': 'aco:2,couro:1', 'Boleadeira': 'pedra:3,corda:2,couro:1', 'Rede': 'corda:8,pedra:4',
    'Adaga': 'aco:3,lenha:1,couro:1', 'Bumerangue': 'lenha:2', 'Bumerangue de Caça': 'lenha:3,aco:1', 'Chicote': 'couro:6,lenha:1',
    'Espada Curta': 'aco:6,lenha:1,couro:1', 'Faca de Arremesso': 'aco:2', 'Machadinha': 'aco:4,lenha:2,couro:1', 'Shuriken': 'aco:1',
    'Chicote de Armas': 'aco:6,lenha:2,couro:2', 'Cimitarra': 'aco:9,lenha:1,couro:1', 'Espada': 'aco:10,lenha:1,couro:1',
    'Foice': 'aco:5,lenha:3,couro:1', 'Foice Longa': 'aco:6,lenha:6,couro:1', 'Machado': 'aco:8,lenha:4,couro:1',
    'Machado Lábris': 'aco:12,lenha:4,couro:1', 'Rapieira': 'aco:7,lenha:1,couro:1', 'Sabre': 'aco:9,lenha:1,couro:1',
    'Espada Longa': 'aco:14,lenha:1,couro:2', 'Machado de Guerra': 'aco:16,lenha:5,couro:2', 'Montante': 'aco:20,lenha:2,couro:2',
    'Cetro': 'lenha:2,bronze:2', 'Fundíbulo': 'couro:1,corda:1', 'Malho': 'lenha:6,aco:2',
    'Clava': 'lenha:6,aco:3,couro:1', 'Maça': 'aco:8,lenha:3,couro:1', 'Mangual': 'aco:8,lenha:3,couro:1',
    'Estrela da Manhã': 'aco:12,lenha:4,couro:1', 'Mangual Duplo': 'aco:14,lenha:4,couro:2', 'Marreta de Guerra': 'aco:18,lenha:5,couro:2',
    'Martelo de Guerra': 'aco:14,lenha:5,couro:2', 'Faca': 'aco:2,lenha:1', 'Lança': 'lenha:6,aco:3,couro:1', 'Punhal': 'aco:2,lenha:1,couro:1',
    'Zarabatana': 'lenha:2', 'Arco': 'lenha:6,corda:2,couro:1,!carp', 'Arco Composto': 'lenha:6,marfim:2,corda:2,couro:2,!carp',
    'Arpão': 'lenha:5,aco:3,corda:2', 'Besta': 'lenha:8,aco:4,corda:2,couro:1,!carp', 'Lança Pique': 'lenha:10,aco:3,couro:1',
    'Tridente': 'lenha:6,aco:6,couro:1', 'Arco de Guerra': 'lenha:10,corda:3,couro:2,!carp', 'Arlabesta': 'lenha:10,aco:8,corda:3,couro:2,!carp',
    'Lança Alabarda': 'lenha:8,aco:8,couro:2', 'Lança de Cavalaria': 'lenha:12,aco:4,couro:2',
  },
  'Consumíveis': {
    'Dardo': 'lenha:1,pena:2,ferro:1,!art', 'Virote': 'lenha:1,pena:2,ferro:2,!art',
  },
  Recipientes: {
    'Arca': 'lenha:8,ferro:2', 'Arca Grande': 'lenha:14,ferro:4', 'Bainha Curta': 'couro:2,lenha:1', 'Bainha Longa': 'couro:3,lenha:2',
    'Barril': 'lenha:4,ferro:1', 'Barril Grande': 'lenha:8,ferro:2', 'Baú': 'lenha:6,ferro:2', 'Baú Grande': 'lenha:12,ferro:4',
    'Bolsa': 'couro:3,corda:1', 'Caixa': 'lenha:2', 'Caixa Grande': 'lenha:4', 'Cantil': 'couro:2,corda:1', 'Caramanhola': 'couro:2,corda:1',
    'Frasco': 'vidro:1', 'Gaiola': 'ferro:4,lenha:1', 'Jarra': 'vidro:3', 'Mochila': 'couro:6,tecido_de_algodao:2,corda:1',
    'Odre': 'couro:2,corda:1', 'Saco': 'tecido_de_algodao:2,corda:1', 'Tonel': 'lenha:12,ferro:3', 'Urna': 'argila:5',
  },
  Instrumentos: {
    'Alaúde': 'lenha:4,seda:2', 'Bandolim': 'lenha:3,seda:2', 'Banjo': 'lenha:3,seda:2,couro:1', 'Harpa': 'lenha:8,seda:4',
    'Rabeca': 'lenha:3,seda:2,pelo:1', 'Saltério': 'lenha:4,seda:3', 'Viela': 'lenha:4,seda:2,pelo:1', 'Violão': 'lenha:5,seda:2',
    'Apito': 'lenha:1', 'Atabaque': 'lenha:4,couro:1,corda:1', 'Berrante': 'marfim:1,corda:1', 'Charamela': 'lenha:2', 'Chocalho': 'lenha:1,couro:1',
    'Clarineta': 'lenha:2', 'Flauta': 'lenha:1', 'Gaita': 'lenha:1,latao:1', 'Pandeiro': 'lenha:1,couro:1,latao:1', 'Sino': 'bronze:3',
    'Tambor': 'lenha:3,couro:2,corda:1', 'Triângulo': 'aco:1',
  },
  Transportes: {
    'Canoa': 'lenha:15,corda:2,!carp', 'Barco a Remo': 'lenha:25,aco:2,corda:4,!carp', 'Barco a Remo Grande': 'lenha:40,aco:4,corda:6,!carp',
    'Barco': 'lenha:60,aco:6,corda:10,tecido_de_linho:6,!carp', 'Barcaça': 'lenha:80,aco:8,corda:10,tecido_de_linho:4,!carp',
    'Veleiro': 'lenha:100,aco:10,corda:20,tecido_de_linho:15,!carp', 'Caravela': 'lenha:200,aco:20,corda:40,tecido_de_linho:30,!carp',
    'Nau': 'lenha:300,aco:30,corda:60,tecido_de_linho:40,!carp', 'Trenó': 'lenha:10,corda:3,couro:2,!carp', 'Charrete': 'lenha:15,aco:3,couro:2,!carp',
    'Carroça': 'lenha:25,aco:5,corda:2,!carp', 'Carro de Boi': 'lenha:30,aco:5,corda:4,!carp',
    'Carruagem': 'lenha:40,aco:8,couro:6,tecido_de_algodao:4,!carp', 'Carruagem Composta': 'lenha:60,aco:12,couro:8,tecido_de_algodao:6,!carp',
  },
  Armaduras: {
    'Braçadeira': 'couro:2,bronze:1', 'Gálea': 'couro:3,bronze:1', 'Caneleira': 'couro:2,bronze:1', 'Colete': 'couro:6,bronze:2',
    'Escudo Broquel': 'lenha:3,couro:2,bronze:1', 'Ombreira': 'couro:2,bronze:1', 'Coturno': 'couro:3,bronze:1', 'Calça': 'couro:4,bronze:1',
    'Avambraço': 'aco:3,couro:1', 'Elmo Aberto': 'aco:4,couro:1', 'Perneira': 'aco:4,couro:2', 'Cota Parcial': 'aco:10,couro:3',
    'Escudo Aquecedor': 'aco:5,lenha:3,couro:2', 'Espaldar': 'aco:4,couro:1', 'Bota': 'aco:3,couro:2', 'Greva': 'aco:3,couro:1',
    'Elmo Fechado': 'aco:6,couro:1', 'Perneira Pesada': 'aco:7,couro:2', 'Cota Completa': 'aco:16,couro:4', 'Manopla': 'aco:4,couro:2',
    'Escudo Pipa': 'aco:8,lenha:4,couro:2', 'Espaldar Pesado': 'aco:6,couro:2', 'Bota Pesada': 'aco:5,couro:2', 'Greva Fechada': 'aco:5,couro:2',
    'Barda': 'aco:14,couro:8', 'Caneleiras de Montaria': 'aco:4,couro:4', 'Chanfron': 'aco:4,couro:2', 'Crinum': 'aco:5,couro:2', 'Peitoral de Montaria': 'aco:8,couro:4',
  },
  Itens: {
    'Bússola': 'latao:1,vidro:1,ferro:1', 'Cachimbo': 'lenha:1', 'Escada': 'lenha:6,corda:2', 'Espelho': 'vidro:2,latao:1,lenha:1',
    'Jaula': 'aco:10,lenha:4', 'Lamparina': 'bronze:2,vidro:1,oleo:1', 'Luneta': 'latao:2,vidro:2,couro:1',
    'Equipamento de Agricultor': 'aco:4,lenha:6,couro:1', 'Equipamento de Alfaiate': 'aco:1,linho:2,tecido_de_algodao:1',
    'Equipamento de Alpinista': 'aco:3,corda:6,couro:2', 'Equipamento de Alquimista': 'vidro:6,bronze:2,lenha:2',
    'Equipamento de Artesão': 'aco:3,lenha:3,couro:1', 'Equipamento de Caçador': 'aco:2,corda:3,couro:2',
    'Equipamento de Carpinteiro': 'aco:4,lenha:3,couro:1', 'Equipamento de Cartógrafo': 'pergaminho:5,tinta:2,latao:1,lenha:1',
    'Equipamento de Cavalheiro': 'tecido_de_algodao:2,latao:1,vidro:1', 'Equipamento de Chaveiro': 'aco:2,ferro:2,couro:1',
    'Equipamento de Construtor': 'aco:8,lenha:6,corda:4', 'Equipamento de Cozinheiro': 'ferro:4,lenha:2,aco:1',
    'Equipamento de Escrivão': 'pergaminho:5,tinta:2,pena:2,lenha:1', 'Equipamento de Escultor': 'aco:4,lenha:2,couro:1',
    'Equipamento de Ferreiro': 'aco:8,lenha:4,couro:3', 'Equipamento de Jogador': 'osso_animal:2,pergaminho:2,couro:1',
    'Equipamento de Lenhador': 'aco:4,lenha:3,couro:1', 'Equipamento de Maquiador': 'cera:2,oleo:1,vidro:1,tecido_de_algodao:1',
    'Equipamento de Marinheiro': 'corda:8,tecido_de_linho:2,aco:1,latao:1', 'Equipamento de Pescador': 'lenha:2,linho:2,ferro:1,corda:1',
    'Equipamento de Pintor': 'tinta:4,pelo:2,lenha:2,tecido_de_linho:2', 'Equipamento de Torturador': 'aco:4,corda:2,couro:2',
    'Equipamento de Toxicologista': 'vidro:6,bronze:1,couro:2', 'Equipamento de Viagem': 'tecido_de_algodao:4,corda:3,couro:2,lenha:2',
    'Equipamento Eclesiástico': 'tecido_de_linho:2,cera:2,prata:1,lenha:1', 'Equipamento Médico': 'aco:2,tecido_de_linho:4,vidro:2,couro:1',
    'Equipamentos de Estudo': 'pergaminho:5,tinta:2,pena:2,couro:1',
  },
  Vestimentas: {
    'Botas de Cavaleiro': 'couro:4', 'Botas de Neve': 'couro:3,pelo:2', 'Máscara de Porcelana': 'vidro:2',
    'Cinto de Acessórios': 'couro:2,bronze:1', 'Cinto de Suporte': 'couro:2,bronze:1', 'Cinto Élfico': 'couro:2,tecido_de_seda:1,prata:1',
    'Cinturão de Placas': 'couro:2,aco:3', 'Cinturão de Quadril': 'couro:3,bronze:1', 'Cinturão Portolivrense': 'couro:3,latao:2',
    'Alforge': 'couro:6,corda:1', 'Alforge Duplo': 'couro:10,corda:2', 'Algibeira': 'couro:1,corda:1', 'Algibeira Grande': 'couro:2,corda:1',
    'Aljava': 'couro:3,corda:1', 'Aljava Dupla': 'couro:5,corda:1', 'Estojo': 'couro:2,lenha:1',
    'Alforje de Sela': 'couro:8,corda:2', 'Arreio': 'couro:6,ferro:2', 'Cabeçada e Rédeas': 'couro:4,ferro:1', 'Gualdrapa': 'tecido_de_linho:6,corda:1',
    'Manta de Sela': 'tecido_de_algodao:3', 'Sela de Guerra': 'couro:12,lenha:4,aco:2', 'Sela de Jornada': 'couro:10,lenha:3,ferro:1',
    'Sela de Torneio': 'couro:12,lenha:4,aco:2,tecido_de_seda:2',
  },
};
// Roupas e joias pelo nome: "<Peça> de <Material>".
const PANO = { 'Chapéu': 1, 'Capa': 3, 'Sobretudo': 5, 'Luva': 1, 'Dragona': 1, 'Sandália': 1, 'Sapato': 1, 'Blusa': 2, 'Casaco': 4, 'Túnica': 3,
  'Bombacha': 3, 'Calça': 3, 'Cachecol': 1, 'Lenço': 1, 'Capuz': 1, 'Tapa-olho': 1, 'Máscara': 1 };
const JOIA = { 'Anel': 1, 'Brinco': 1, 'Piercing': 1, 'Pingente': 1, 'Broche': 1, 'Tapa-olho': 1, 'Pulseira': 2, 'Medalha': 2, 'Bracelete': 3, 'Colar': 3,
  'Gargantilha': 3, 'Tiara': 3, 'Máscara': 3, 'Coroa': 8 };
const TECIDO = { 'Algodão': 'tecido_de_algodao', 'Linho': 'tecido_de_linho', 'Seda': 'tecido_de_seda', 'Couro': 'couro' };
const METAL = { 'Cobre': 'cobre', 'Latão': 'latao', 'Ouro': 'ouro', 'Prata': 'prata', 'Marfim': 'marfim', 'Ferro': 'ferro' };
const SOLA = ['Sandália', 'Sapato'];
Object.keys(PANO).forEach((p) => Object.keys(TECIDO).forEach((m) => {
  G.Vestimentas[p + ' de ' + m] = TECIDO[m] + ':' + PANO[p] + (SOLA.includes(p) && m !== 'Couro' ? ',couro:1' : '');
}));
Object.keys(JOIA).forEach((p) => Object.keys(METAL).forEach((m) => { G.Vestimentas[p + ' de ' + m] = METAL[m] + ':' + JOIA[p]; }));

const linhas = [];
Object.keys(G).forEach((g) => Object.keys(G[g]).forEach((n) => linhas.push(`  ('${n.replace(/'/g, "''")}', '${g}', '${mat(G[g][n])}')`)));
const sql = `-- REVISÃO DOS MATERIAIS E QUANTIDADES DE FABRICAÇÃO (31/12/2026)
-- Usuário: "Revise os itens necessários e as quantidades para fabricação dos
-- itens. Para fazer um dardo por exemplo, preciso de pena."
-- As receitas vinham de uma geração pelo valor do item (06/10 e 31/10/2026):
-- quase toda arma pedia "20 aço, 5 lenha, 5 couro", o Chicote levava 11 de aço,
-- a Zarabatana aço, o Frasco 20 vidros, a Caneleira leve 20 couros. Aqui cada
-- item pede o material de que é feito, na medida do tamanho dele.
-- Só muda \`materiais\`: habilidade, dificuldade, testes, rende e prazo ficam.
-- Gerado por scripts/sql/_gera-receitas.cjs. As receitas de antes ficam em
-- public.receitas_antes_2026_12_31 (para desfazer: copiar \`materiais\` de volta).
begin;
create table if not exists public.receitas_antes_2026_12_31 as select * from public.receitas;
alter table public.receitas_antes_2026_12_31 enable row level security;

create temp table _rev (nome text, grupo text, materiais jsonb) on commit drop;
insert into _rev values
${linhas.join(',\n')};

-- Nome que não é de nenhum item fabricável some sem erro (ex.: "Coroa de Latão").
update public.receitas r set materiais = v.materiais, atualizado_em = now()
from _rev v join public.itens i on trim(i.nome) = v.nome and i.grupo = v.grupo
where r.resultado_slug = i.slug and r.materiais is distinct from v.materiais;

-- Trava: nenhum material pode apontar para item que não existe.
do $$
declare ruim text;
begin
  select string_agg(distinct coalesce(s.value #>> '{}', m->>'slug'), ', ') into ruim
  from public.receitas r, jsonb_array_elements(r.materiais) m
  left join lateral jsonb_array_elements(case when jsonb_typeof(m->'slugs') = 'array' then m->'slugs' else '[]'::jsonb end) s on true
  where not exists (select 1 from public.itens i where i.slug = coalesce(s.value #>> '{}', m->>'slug'));
  if ruim is not null then raise exception 'material sem item: %', ruim; end if;
end $$;
commit;
`;
fs.writeFileSync('scripts/sql/receitas-revisao-2026-12-31.sql', sql);
console.log(linhas.length, 'linhas;', sql.length, 'bytes');

// --conferir / --aplicar: a máquina não tem conexão direta com o Postgres, então
// a mesma revisão vai pela API (service role do .env.local), receita a receita.
const modo = process.argv[2];
if (modo === '--conferir' || modo === '--aplicar') (async () => {
  const { createClient } = require('@supabase/supabase-js');
  const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)
    .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^["']|["']$/g, '')]));
  const sb = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const tudo = async (t, cols) => { let o = [], de = 0; for (;;) { const { data, error } = await sb.from(t).select(cols).range(de, de + 999); if (error) throw error; o = o.concat(data); if (data.length < 1000) return o; de += 1000; } };
  const itens = await tudo('itens', 'slug,nome,grupo');
  const receitas = await tudo('receitas', 'resultado_slug,materiais');
  const slugs = new Set(itens.map((i) => i.slug));
  const comReceita = new Map(receitas.map((r) => [r.resultado_slug, r.materiais]));
  const semItem = [], semMaterial = new Set(), mudar = [], vistos = new Set();
  Object.keys(G).forEach((g) => Object.keys(G[g]).forEach((n) => {
    const alvo = itens.filter((i) => i.nome.trim() === n && i.grupo === g && comReceita.has(i.slug));
    const m = JSON.parse(mat(G[g][n]));
    m.forEach((x) => { if (!slugs.has(x.slug)) semMaterial.add(x.slug); });
    if (!alvo.length) { semItem.push(g + '/' + n); return; }
    alvo.forEach((i) => { vistos.add(i.slug); if (JSON.stringify(comReceita.get(i.slug)) !== JSON.stringify(m)) mudar.push([i.slug, m]); });
  }));
  const grupos = new Set(Object.keys(G));
  const foraDaRevisao = itens.filter((i) => comReceita.has(i.slug) && grupos.has(i.grupo) && !vistos.has(i.slug)).map((i) => i.grupo + '/' + i.nome);
  console.log('nome sem item fabricável:', semItem.join(', ') || 'nenhum');
  console.log('material sem item:', [...semMaterial].join(', ') || 'nenhum');
  console.log('receitas do grupo que a revisão não tocou (' + foraDaRevisao.length + '):', foraDaRevisao.filter((n) => !/Livro|Tomo|Grimório|Pergaminho /.test(n)).join(', '));
  console.log('a mudar:', mudar.length);
  if (modo !== '--aplicar') return;
  if (semMaterial.size) throw new Error('material sem item: não aplico');
  for (const [slug, m] of mudar) {
    const { error } = await sb.from('receitas').update({ materiais: m, atualizado_em: new Date().toISOString() }).eq('resultado_slug', slug);
    if (error) throw new Error(slug + ': ' + error.message);
  }
  console.log('aplicadas:', mudar.length);
})().catch((e) => { console.error(e.message); process.exit(1); });
