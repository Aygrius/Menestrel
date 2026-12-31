-- 30/12/2026 — pedido do usuário: "Para fazer novas moedas só é preciso do
-- material cobre, ferro, ouro, etc e um kit de ferramentas de ferreiro." e, em
-- seguida, "E todas as moedas precisam de madeira."
--
-- As cinco cunhagens (ferro, latão, cobre, prata, ouro) já pediam 10 do metal e
-- o Equipamento de Ferreiro como ferramenta. Aqui entra a madeira do fogo: 5,
-- a mesma conta da receita do Ferro. Nada mais muda (teste, tempo, rende 30).
--
-- As moedas antigas já valem o mesmo que as novas (itens.valor_latao igual) e
-- não têm receita: moeda antiga não se cunha.
update receitas
   set materiais = jsonb_build_array(
         materiais -> 0,
         jsonb_build_object('qtd', 5, 'slug', 'madeira'),
         materiais -> 1),
       atualizado_em = now()
 where resultado_slug in ('moeda_ferro', 'moeda_latao', 'moeda_cobre', 'moeda_prata', 'moeda_ouro')
   and jsonb_array_length(materiais) = 2
   and (materiais -> 1 ->> 'slug') = 'equipamento_de_ferreiro';
