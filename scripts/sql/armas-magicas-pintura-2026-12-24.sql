-- Armas mágicas com pintura própria, segunda parcela: as 13 que faltavam (22 de 22).
-- Para desfazer: update itens set arte = null where slug in (…os mesmos…).
update itens as i set arte = v.arte
from (values
  ('espada_montante_kronagar', 'arma-kronagar'),
  ('espada_longa_sagae', 'arma-sagae'),
  ('lanca_pique_ur', 'arma-lanca-de-tronum'),
  ('cajado_libano_da_luz', 'arma-libano-da-luz'),
  ('cajado_necroptum', 'arma-necroptum'),
  ('machado_blurico_de_blator', 'arma-machado-de-blator'),
  ('machado_de_guerra_siel', 'arma-machado-siel'),
  ('mangual_do_dragao', 'arma-mangual-do-dragao'),
  ('punhal_de_cruine', 'arma-punhal-de-cruine'),
  ('punhal_de_ocantir', 'arma-punhal-de-ocantir'),
  ('punhal_dos_mortos', 'arma-punhal-dos-mortos'),
  ('foice_longa_reshanta', 'arma-reshanta'),
  ('tridente_de_theobomos', 'arma-tridente-de-theobomos')
) as v(slug, arte)
where i.slug = v.slug and i.arte is null
returning i.slug, i.arte;
