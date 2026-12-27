-- 27/12/2026 — pedido do usuário:
--   'O item "Sangue" de todos os tipos concedem hidratação como a água, mas em
--    menor grau. Além disso: Podre - Diminui saúde / Arcano - Aumenta karma
--    total / Profano - Recupera karma / Sagrado - Recupera energia física /
--    Titânico - Recupera energia heroica'
--   e, sobre a Carne Podre (50 de latão contra 5 da Carne): "Baixe o valor atual."
--
-- Antes: os seis sangues tinham efeito_positivo/efeito_negativo NULL, sem prazo
-- e sem transbordo; carne_podre valia 50.
-- A Água reduz 35 de Sede; o sangue, 15. Os números são escolha do Claude —
-- o pedido deu só a direção.
-- "Aumenta karma total" segue o Karmaquoso: passa do máximo e dura 2 dias.

update itens set efeito_positivo = 'Reduz 15 de Sede.' where slug = 'sangue_animal';
update itens set efeito_positivo = 'Reduz 15 de Sede.', efeito_negativo = 'Aumenta 15 de Doença.' where slug = 'sangue_podre';
update itens set efeito_positivo = 'Aumenta 3 de Karma; reduz 15 de Sede.', efeito_transborda = true, efeito_duracao_dias = 2 where slug = 'sangue_mistico';
update itens set efeito_positivo = 'Aumenta 10 de Karma; reduz 15 de Sede.' where slug = 'sangue_demoniaco';
update itens set efeito_positivo = 'Aumenta 3 de Energia Física; reduz 15 de Sede.' where slug = 'sangue_celestial';
update itens set efeito_positivo = 'Aumenta 10 de Energia Heroica; reduz 15 de Sede.' where slug = 'sangue_draconico';
update itens set valor_latao = 1 where slug = 'carne_podre';

select slug, nome, valor_latao, efeito_positivo, efeito_negativo, efeito_duracao_dias, efeito_transborda
  from itens where slug like 'sangue%' or slug = 'carne_podre' order by slug;
