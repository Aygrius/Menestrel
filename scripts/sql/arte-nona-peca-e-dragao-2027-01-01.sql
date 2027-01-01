-- 01/01/2027 — pinturas da nona peça (Luva, Guante, Braçal) e da Escama de Dragão.
-- Liga cada item à pintura do seu desenho, como as outras peças do conjunto.
update itens set arte = 'armadura-leao-' || split_part(slug,'_',1)
  where slug ~ '^(luva|guante|bracal)_(calco|eredra|dantsem)$';
update itens set arte = 'armadura-nobre-' || split_part(slug,'_',1)
  where slug ~ '^(luva|guante|bracal)_nobre$';
update itens set arte = 'armadura-sagrada-' || split_part(slug,'_',1)
  where slug ~ '^(luva|guante|bracal)_(crezir|blator|parom)$';
update itens set arte = 'armadura-' || replace(substr(slug, position('_' in slug)+1),'_','-') || '-' || split_part(slug,'_',1)
  where slug in ('luva_pequeninos','luva_portis','luva_elemental','guante_amien','guante_filanti',
                 'guante_infernal','guante_dragao','bracal_muralha_verrogar','bracal_blur','bracal_celestial');
update itens set arte = 'armadura-dragao-' || replace(replace(slug,'_dragao',''),'_','-')
  where slug in ('elmo_aberto_dragao','cota_parcial_dragao','espaldar_dragao','escudo_aquecedor_dragao',
                 'avambraco_dragao','greva_dragao','perneira_dragao','bota_media_dragao');
