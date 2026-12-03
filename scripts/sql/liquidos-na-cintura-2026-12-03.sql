-- ============================================================
-- liquidos-na-cintura-2026-12-03.sql
-- ============================================================
-- Pedido do usuário (03/12/2026): "Recipientes líquidos podem ser equipados
-- na cintura." Primeiro foram para a região alforje (a das mochilas e
-- algibeiras); corrigido no mesmo dia: "Os itens de armazenar líquido ficaram
-- junto com mochilas, eu quero que fique junto na cintura. Aumente a
-- quantidade de item na cintura para 4." A região é `cintura` (4 casas no
-- cliente, REGIOES_EQUIP e VESTE_SLOTS); o recipiente pendurado nela não
-- disputa a casa com a calça de armadura. O tonel (50 de peso) fica de fora.
-- Quem já estava vestido na região alforje passa para a cintura.
--
-- Desfazer:
--   update itens set slot_equip = null
--    where slug in ('cabaca','cantil','caramanhola','frasco','jarra','odre');
-- ============================================================

update itens
   set slot_equip = 'cintura'
 where tipo = 'L' and coalesce(armazena, 0) > 0
   and slug <> 'tonel';

update personagens p
   set inventario = jsonb_set(p.inventario, '{itens}', (
     select jsonb_agg(case
       when x->>'vesteSlot' = 'alforje' and (x->>'slug') in (
              select slug from itens where tipo = 'L' and coalesce(armazena, 0) > 0 and slug <> 'tonel')
       then jsonb_set(x, '{vesteSlot}', '"cintura"') else x end)
     from jsonb_array_elements(p.inventario->'itens') x))
 where jsonb_typeof(p.inventario->'itens') = 'array'
   and exists (select 1 from jsonb_array_elements(p.inventario->'itens') x
                where x->>'vesteSlot' = 'alforje'
                  and (x->>'slug') in (select slug from itens where tipo = 'L' and coalesce(armazena, 0) > 0 and slug <> 'tonel'));
