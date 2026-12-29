-- 29/12/2026 — pedidos do usuário:
--   "Refaça as imagens dos minerais, e crie pelo menos mais 4 tipos de minerais
--    para atender as outras descrições."
--   "Crie 6 novos itens, tanto imagem quanto descrição e efeito (crie efeitos
--    balanceados e diferentes dos que já temos hoje)."
-- 1) Cada mineral aponta para a base (e a pintura) dele — bases novas em
--    src/01-core/bases-item.jsx. 2) Seis consumíveis novos: três frutas e três raízes.

update itens set base = v.base from (values
  ('ametista','gema-ametista'), ('ambar','gema-ambar'), ('topazio','gema-topazio'),
  ('opala','opala'), ('turmalina','turmalina'), ('obsidiana','obsidiana'),
  ('perola','perola'), ('perola_negra','perola-negra'), ('carvao','carvao'),
  ('ferro','lingote-ferro'), ('aco','lingote-ferro'), ('lingote_de_ferro','lingote-ferro'),
  ('cobre','lingote-cobre'), ('bronze','lingote-cobre'), ('lingote_de_cobre','lingote-cobre'),
  ('ouro_bruto','lingote-ouro'), ('latao','lingote-ouro'), ('lingote_de_ouro','lingote-ouro'),
  ('prata','lingote-prata'), ('lingote_de_prata','lingote-prata'),
  ('aerilium','cristal-branco'), ('luminar','cristal-branco'), ('arcanitro','cristal-purpura'),
  ('gravornita','cristal-marrom'), ('ignivar','cristal-vermelho'),
  ('inferium','cristal-negro'), ('nautilium','cristal-azul')
) as v(slug, base) where itens.slug = v.slug;

insert into itens (slug, nome, grupo, tipo, origem, icone, magico, ocupa, valor_latao,
                   efeito_positivo, efeito_negativo, efeito_transborda, descricao)
values
 ('fruta_cenna', 'Fruta Cenna', 'Consumíveis', 'S', 'Comum', 'ti-apple', false, 0.2, 3,
  'Reduz 10 de Sede e 10 de Calor.', null, false,
  'A fruta Cenna é uma fruta redonda de casca grossa e alaranjada, de gomos cheios de sumo azedo, que os viajantes chupam na estrada para matar a sede e aliviar o calor do meio-dia.'),
 ('fruta_plucar', 'Fruta Plucar', 'Consumíveis', 'S', 'Comum', 'ti-apple', false, 0.2, 4,
  'Reduz 8 de Fome e 5 de Vício.', null, false,
  'A fruta Plucar é uma fruta de casca lisa e vermelha, de polpa clara e firme, que engana a fome e, mastigada devagar, acalma a ânsia de quem largou o fumo ou a bebida.'),
 ('fruta_ponica', 'Fruta Ponica', 'Consumíveis', 'S', 'Comum', 'ti-apple', false, 0.2, 6,
  'Reduz 5 de Fome e 10 de Loucura.', 'Aumenta 5 de Sono.', false,
  'A fruta Ponica é uma fruta de casca aveludada e polpa dourada, muito doce, que sossega o juízo de quem a come e deixa o corpo mole, com vontade de dormir.'),
 ('raiz_innesi', 'Raiz Innesi', 'Consumíveis', 'S', 'Comum', 'ti-carrot', false, 0.5, 2,
  'Reduz 30 de Fome.', 'Aumenta 10 de Sede.', false,
  'A raiz Innesi é uma raiz comprida de casca escura e miolo branco e farinhento, cozida ou assada na brasa, que enche a barriga por pouco e seca a boca de quem a come.'),
 ('raiz_liconsis', 'Raiz Liconsis', 'Consumíveis', 'S', 'Comum', 'ti-carrot', false, 0.2, 8,
  'Diminui 10 de Sono.', 'Aumenta 10 de Sede.', false,
  'A raiz Liconsis é uma raiz pequena e redonda, de casca vermelha e miolo branco, tão ardida que desperta quem a morde; as sentinelas a mascam para atravessar a vigília.'),
 ('blicora', 'Blicora', 'Consumíveis', 'S', 'Comum', 'ti-carrot', false, 0.2, 10,
  'Reduz 15 de Doença.', 'Aumenta 5 de Calor.', false,
  'A blicora é um rizoma nodoso de miolo alaranjado, seco e moído em pó, que tempera a comida, tinge os panos de amarelo e limpa o sangue de quem adoece, ao preço de esquentar o corpo.')
on conflict (slug) do nothing;
