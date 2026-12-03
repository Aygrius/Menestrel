-- ============================================================
-- mesa-log-guerra-cosmica-limpar-2026-12-03.sql — já aplicado
-- ============================================================
-- Pedido do usuário (03/12/2026): "Exclua o histórico de notificação da mesa
-- 'guerra cósmica'." A mesa é "A Guerra Cósmica" (historias.id 24); o
-- histórico é public.mesa_log (registrar_evento_mesa). 482 linhas apagadas,
-- com cópia antes.
--
-- Desfazer: insert into public.mesa_log select * from public.backup_mesa_log_guerra_cosmica_2026_12_03;
-- ============================================================

create table if not exists public.backup_mesa_log_guerra_cosmica_2026_12_03 as
  select * from public.mesa_log where historia_id = 24;
delete from public.mesa_log where historia_id = 24;
