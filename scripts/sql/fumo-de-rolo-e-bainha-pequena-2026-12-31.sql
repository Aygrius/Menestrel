-- 31/12/2026, usuário: criar o item Fumo de Rolo ("Sim") e "uma bainha pequena
-- para adagas, facas e punhais (item e imagem)". A Bainha Pequena guarda 3 de
-- peso (adaga, faca e punhal ocupam 3) numa casa só (porte 'unico').
INSERT INTO public.itens (slug, nome, grupo, tipo, ocupa, valor_latao, icone, origem, descricao)
VALUES ('fumo_de_rolo', 'Fumo de Rolo', 'Consumíveis', 'S', 0.2, 10, 'ti-wheat', 'Comum',
  $t$O fumo de rolo é tabaco curado e trançado em corda, enrolado em rolo, do qual se corta um pedaço para o cachimbo.$t$)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.itens (slug, nome, grupo, tipo, base, slot_equip, tipo_equip, armazena, porte, tipo_item, valor_latao, icone, origem, descricao)
VALUES ('bainha_pequena', 'Bainha Pequena', 'Recipientes', 'S', 'bainha', 'alforje', 'vestimenta', 3, 'unico', 'Armas', 50, 'ti-moneybag', 'Comum',
  $t$A bainha pequena é um estojo curto de couro, com boca e ponteira de latão, preso ao cinto, que guarda uma adaga, uma faca ou um punhal.$t$)
ON CONFLICT (slug) DO NOTHING;
