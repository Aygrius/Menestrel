-- ============================================================================
-- SEM O SISTEMA DE AMIGOS (06/12/2026)
--
-- Usuário: "Remove o sistema de amigos." A tela não tem mais a página Amigos,
-- os cards, a ficha do amigo, o transferir por pacto nem o compartilhar do
-- Diário. No banco, o que dava acesso por amizade passa a dizer sempre "não":
--   pj_amigos(a, b)            → false  (memórias e lore compartilhados somem)
--   pj_amigo_de_algum_meu(pj)  → false  (a policy personagens_select_amigo
--                                        não entrega mais a ficha de ninguém)
-- Nada é apagado: pactos_amizade, as RPCs e as colunas seguem lá. Para voltar,
-- reaplicar scripts/sql/amigos-ficha-e-diario-2026-11-17.sql (parte 1).
-- O transfer_item já recusa sem pacto selado; ninguém mais pede.
-- ============================================================================
create or replace function public.pj_amigos(p_a bigint, p_b bigint)
returns boolean language sql stable security definer set search_path = public as $$
  select false;
$$;
create or replace function public.pj_amigo_de_algum_meu(p_pj bigint)
returns boolean language sql stable security definer set search_path = public as $$
  select false;
$$;
