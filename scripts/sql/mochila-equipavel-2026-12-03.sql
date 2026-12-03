-- ============================================================
-- mochila-equipavel-2026-12-03.sql
-- ============================================================
-- Pedido do usuário (03/12/2026): "Permita equipar a mochila, assim como
-- podemos equipar algibeira." A algibeira se veste na região `alforje` (as
-- peças penduradas: estojo, aljava, bainha, algibeira — até 3). A mochila
-- ganha a mesma região; segue no grupo Recipientes (loja, editor). No
-- cliente, ehVestimenta (07-inventario) aceita a peça de região `alforje`
-- de qualquer grupo.
--
-- Desfazer: update itens set slot_equip = null where base = 'mochila';
-- ============================================================

update itens
   set slot_equip = 'alforje'
 where base = 'mochila'
   and (slot_equip is null or slot_equip = '');
