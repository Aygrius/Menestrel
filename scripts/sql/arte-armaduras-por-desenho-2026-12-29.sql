-- Pinturas de armadura por desenho (29/12/2026, pedido do usuário):
--   leão    -> Calco, Eredra, Dantsem
--   nobre   -> Nobre
--   sagrada -> Crezir, Blator, Parom
-- Arquivo: public/equip/armadura-<desenho>-<peca>.webp (peça = slug com hífen).
-- Só grava itens.arte; nenhuma regra muda. Os kits (conjunto_*) ficam como estão.
update itens
   set arte = 'armadura-'
       || case substring(slug from '_([a-z]+)$')
            when 'nobre' then 'nobre'
            when 'calco' then 'leao' when 'eredra' then 'leao' when 'dantsem' then 'leao'
            else 'sagrada' end
       || '-' || replace(regexp_replace(slug, '_[a-z]+$', ''), '_', '-')
 where slug ~ '^(galea|ombreira|colete|bracadeira|calca|caneleira|coturno|escudo_broquel|elmo_aberto|espaldar|cota_parcial|avambraco|perneira|greva|bota_media|escudo_aquecedor|elmo_fechado|espaldar_pesado|cota_completa|manopla|perneira_pesada|greva_fechada|bota_pesada|escudo_pipa)_(calco|eredra|dantsem|nobre|crezir|blator|parom)$';
