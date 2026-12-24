-- Joias e vestes mágicas com pintura própria (24/12/2026): as 23.
-- Para desfazer: update itens set arte = null where slug in (…os mesmos…).
update itens as i set arte = v.arte
from (values
  ('amuleto_da_brasa', 'amuleto-da-brasa'),
  ('amuleto_da_mare', 'amuleto-da-mare'),
  ('amuleto_da_rocha', 'amuleto-da-rocha'),
  ('amuleto_do_vento', 'amuleto-do-vento'),
  ('anel_bankdi', 'anel-bankdi'),
  ('anel_camburiano', 'anel-camburiano'),
  ('anel_coringa', 'anel-coringa'),
  ('anel_juizo_perfeito', 'anel-juizo-perfeito'),
  ('anel_khazad', 'anel-khazad'),
  ('anel_lagrima_de_ganis', 'anel-lagrimas-de-ganis'),
  ('anel_narya', 'anel-narya'),
  ('anel_nenya', 'anel-nenya'),
  ('anel_outras_memorias', 'anel-outras-memorias'),
  ('anel_vilya', 'anel-vilya'),
  ('bracelete_maldicao_de_menard', 'bracelete-maldicao-de-menard'),
  ('brinco_desejo_de_lena', 'brinco-desejo-de-lena'),
  ('capa_sombra_de_maira', 'capa-sombra-de-maira'),
  ('chapeu_bencao_de_sevides', 'chapeu-bencao-de-sevides'),
  ('coroa_abaddorim', 'coroa-abaddorim'),
  ('mascara_olhar_da_infamia', 'mascara-olhar-da-infamia'),
  ('sandalias_aleteias', 'sandalia-aleteias'),
  ('tiara_conhecimento_de_palier', 'tiara-do-conhecimento'),
  ('traje_selimonio', 'traje-selimonio')
) as v(slug, arte)
where i.slug = v.slug and i.arte is null
returning i.slug, i.arte;
