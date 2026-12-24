-- Os 8 itens mágicos soltos com pintura própria (24/12/2026).
-- Para desfazer: update itens set arte = null where slug in (…os mesmos…).
update itens as i set arte = v.arte
from (values
  ('alaude_sonho_de_helena', 'alaude-sonho-de-helena'),
  ('tambor_tormund', 'tambor-tormund'),
  ('bussola_mapa_astral', 'bussola-astralicia'),
  ('livro_revelacoes', 'livro-das-revelacoes'),
  ('luneta_olhos_de_ganis', 'luneta-olhos-de-ganis'),
  ('perola_pedra_vidente', 'pedra-vidente'),
  ('moeda_ouro_de_alfiates', 'moeda-de-alfiates'),
  ('caravela_perola_negra', 'barco-perola-fantasma')
) as v(slug, arte)
where i.slug = v.slug and i.arte is null
returning i.slug, i.arte;
