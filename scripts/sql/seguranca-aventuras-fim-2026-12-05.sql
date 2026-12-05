-- =====================================================================
-- SEGURANÇA — `aventuras.fim` sai do alcance da leitura direta (etapa D2)
--
-- Continuação de scripts/sql/seguranca-avaliacao-2026-12-05.sql (etapa D1,
-- que criou a RPC `aventuras_solucoes`).
--
-- >>> SÓ APLICAR DEPOIS DE PUBLICADA a tela que não pede mais `fim` à tabela
-- >>> (src/13-diario/jornal-aventuras.jsx, AVENTURA_COLUNAS sem `fim`).
-- >>> A tela antiga pede a coluna a todo mundo; com este script aplicado
-- >>> antes, o Jornal dela falharia com "permission denied" para todos.
--
-- A policy de leitura de `aventuras` é `using (true)`: o anúncio é mesmo
-- para todos. O que não é para todos é UMA coluna — o Fim, a solução. RLS
-- não esconde coluna; privilégio de coluna, sim. Então a leitura da tabela
-- passa a ser concedida coluna a coluna, sem o `fim`, e quem edita a cidade
-- lê o Fim pela RPC (que confere `pode_editar_aventura`).
--
-- INSERT, UPDATE e DELETE seguem como estavam para `authenticated` (as
-- policies `aventuras_insert/update/delete` continuam decidindo quem pode);
-- gravar o `fim` não exige lê-lo. `anon` não tinha policy nenhuma: perde os
-- grants, que não serviam a nada.
--
-- Idempotente.
-- =====================================================================

revoke all on public.aventuras from anon;
revoke select on public.aventuras from authenticated;
grant select (id, cidade_slug, nome, estagio, personagem, recompensa, experiencia,
              inicio, criado_por, created_at, updated_at)
  on public.aventuras to authenticated;

-- ── Conferência ──────────────────────────────────────────────────────
-- 1) `fim` fora da lista (espera as 11 colunas acima, sem `fim`):
--    select column_name from information_schema.column_privileges
--     where table_schema = 'public' and table_name = 'aventuras'
--       and grantee = 'authenticated' and privilege_type = 'SELECT' order by 1;
-- 2) Como Jogador: select fim from aventuras → permission denied;
--    select nome, inicio from aventuras → as linhas.
-- 3) Como Mestre da cidade: select * from aventuras_solucoes('<slug>') → o Fim.
