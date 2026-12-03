-- ============================================================
-- venenos-veneficio-2026-12-03.sql
-- ============================================================
-- Pedido do usuário (03/12/2026): "Preparar uma ração, alimento, etc, precisa
-- de um teste de 'alquimia', preparar um veneno precisa de um teste de
-- 'venefício', etc." As receitas de veneno (os três elixires de veneno e as
-- três flechas envenenadas) pediam Alquimia; passam a pedir Venefício. Ração
-- e Banquete seguem em Alquimia, e os antídotos também (são cura, não veneno).
-- ============================================================

update receitas
   set habilidade_key = 'veneficio', atualizado_em = now()
 where resultado_slug in (
   'elixir_peconhento', 'elixir_toxico', 'elixir_venenoso',
   'flecha_envenenada_theonia', 'flecha_envenenada_blueta', 'flecha_envenenada_leopis'
 )
   and habilidade_key = 'alquimia';
