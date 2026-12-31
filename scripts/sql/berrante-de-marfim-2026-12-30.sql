-- 30/12/2026 — pedido do usuário: "Para fazer o berrante precisa de algum tipo
-- de marfim."
--
-- O catálogo só tem um marfim (marfim_animal, "Marfim"), então é ele que entra:
-- 1 Marfim. A lenha e a corda da receita continuam como estavam.
update receitas
   set materiais = jsonb_build_array(jsonb_build_object('qtd', 1, 'slug', 'marfim_animal')) || materiais,
       atualizado_em = now()
 where resultado_slug = 'berrante'
   and materiais::text not like '%marfim%';
