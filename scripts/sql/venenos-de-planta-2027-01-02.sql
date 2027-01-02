-- 02/01/2027, usuário, sobre as pinturas de veneno que sobravam na página Imagens: "as imagens de
-- veneno podemos criar outros tipos de veneno com base em flores, plantas ou cogumelos, etc."
-- Dois venenos no molde da Toxina (líquido, Raro, ícone ti-skull), sem base para a pintura própria
-- valer (ARTE_SLUG_ALIAS em 11-ficha/ficha.jsx): o de cogumelo usa a preta, o de flor a bonina.
-- Sem receita por enquanto.
insert into public.itens (slug, nome, grupo, ocupa, tipo, valor_latao, origem, icone, magico, efeito_negativo, descricao) values
 ('veneno_de_cogumelo', 'Veneno de Cogumelo', 'Consumíveis', 0.1, 'L', 100, 'Raro', 'ti-skull', false,
  'Diminui 1 de Energia Física por rodada, durante 10 rodadas; aumenta 75 de Doença.',
  'O veneno de cogumelo é um caldo negro e espesso, espremido de fungos que nascem na sombra das florestas velhas.'),
 ('veneno_de_flor', 'Veneno de Flor', 'Consumíveis', 0.1, 'L', 50, 'Raro', 'ti-skull', false,
  'Diminui 1 de Energia Física por rodada, durante 5 rodadas; aumenta 75 de Doença.',
  'O veneno de flor é um sumo rosado e de cheiro doce, macerado das pétalas de flores que o gado não come.')
on conflict (slug) do nothing;
