-- ============================================================
-- algibeira-minerais-2026-12-03.sql
-- ============================================================
-- Pedido do usuário (03/12/2026): "Minerais podem ser guardados em
-- algibeiras." O recipiente diz os grupos que aceita em itens.tipo_item,
-- separados por vírgula (tiposAceitos, 01-core/inventario-helpers.jsx). As
-- duas algibeiras guardavam só Moedas; passam a guardar Moedas e Minerais
-- (gemas, minérios e lingotes).
--
-- Desfazer: update itens set tipo_item = 'Moedas' where base = 'algibeira';
-- ============================================================

update itens
   set tipo_item = 'Moedas, Minerais'
 where base = 'algibeira'
   and tipo_item = 'Moedas';
