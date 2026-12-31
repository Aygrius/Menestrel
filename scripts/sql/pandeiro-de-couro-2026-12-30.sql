-- 30/12/2026 — pedido do usuário: "Para fazer o pandeiro precisa de algum tipo
-- de couro."
--
-- Entra 1 couro À ESCOLHA (o curtido ou qualquer um dos seis crus), no mesmo
-- formato do Tecido da Tocha. A lenha e a corda continuam como estavam.
update receitas
   set materiais = jsonb_build_array(jsonb_build_object(
         'qtd', 1, 'nome', 'Couro', 'slug', 'couro_curtido',
         'slugs', jsonb_build_array('couro_curtido', 'couro_animal', 'couro_mistico', 'couro_podre',
                                    'couro_demoniaco', 'couro_celestial', 'couro_draconico'))) || materiais,
       atualizado_em = now()
 where resultado_slug = 'pandeiro'
   and materiais::text not like '%couro%';
