-- Armas mágicas com pintura própria (22/12/2026, usuário: "faça uma arte para
-- cada arma, de uma arma mágica, diferente e bonita"). Primeira parcela: 9 de 22.
-- Para desfazer: update itens set arte = null where slug in (…os mesmos…).
update itens as i set arte = v.arte
from (values
  ('espada_montante_vampirus_escarlate', 'arma-vampirus-escarlate'),
  ('arco_elfico_galadhrim', 'arma-galadhrim'),
  ('arco_impetusion', 'arma-impetusion'),
  ('chicote_de_armas_assassina_de_vampiros', 'arma-assassina-de-vampiros'),
  ('malho_coracao_de_lena', 'arma-coracao-de-lena'),
  ('rapieira_crissaegrim', 'arma-crissaegrim'),
  ('cimitarra_daeva_do_mar', 'arma-daeva-do-mar'),
  ('clava_hongor_tun', 'arma-hongor-tun'),
  ('espada_jagan', 'arma-jagan')
) as v(slug, arte)
where i.slug = v.slug and i.arte is null
returning i.slug, i.arte;
