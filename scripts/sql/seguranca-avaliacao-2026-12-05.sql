-- =====================================================================
-- SEGURANÇA — o primeiro bloco da avaliação de 04/12/2026
--
-- Pedido do usuário (05/12/2026), sobre a ordem recomendada da avaliação:
--   "Faça o recomendado primeiro."
--
-- Quatro brechas, todas conferidas no banco vivo antes deste script:
--
--  A. Cinco tabelas `backup_*` em `public` SEM RLS e com grant total para
--     `anon` e `authenticated` — duas guardam inventários de jogadores, uma
--     o log de uma mesa. Qualquer um com a anon key lia e escrevia.
--
--  B. `batalhas`: a policy `batalhas_mestre_all` é ALL com
--     `mestre_id = auth.uid()` e nada mais. A Arena depende dela (o Jogador
--     insere a própria batalha de treino), mas nada obrigava a linha a SER
--     de treino: um Jogador inseria uma batalha "real" com uma criatura
--     morta e chamava `saquear_criatura` sem limite; com o `historia_id` de
--     outra mesa, `encerrar_batalha` anunciava carne e arquivava lá.
--     Guarda nova: quem não é o Mestre DA HISTÓRIA só grava batalha com
--     `arena` e `treinamento` verdadeiros, numa história de que participa.
--     As RPCs do combate (SECURITY DEFINER) não passam pela guarda — rodam
--     como o dono da função —, e já recusam o que importa: `saquear_criatura`
--     recusa treino, `encerrar_batalha` no treino só apaga, e
--     `atualizar_batalha_jogador` recusa arena.
--
--  C. `historias.protagonista_ids`: o Mestre grava `historias` direto, e as
--     policies de `personagens` confiam nesse array. Uma conta que abre mesa
--     punha qualquer id ali e passava a ler, editar e excluir a ficha de
--     qualquer jogador. O cliente NUNCA grava essa coluna (quem grava é
--     `aceitar_convite`, `mestre_dar_personagem` e `sair_da_historia`, todas
--     SECURITY DEFINER), então a gravação direta passa a ser ignorada.
--
--  D. `aventuras.fim` (a solução da aventura, só do Mestre): a policy de
--     leitura é `using (true)`. Em duas etapas, para não quebrar o Jornal de
--     quem ainda está com a tela antiga aberta:
--       D1 (aqui)   — a RPC `aventuras_solucoes`, por onde o Mestre passa a
--                     ler o Fim;
--       D2 (depois) — tirar a coluna do alcance de todos, em
--                     scripts/sql/seguranca-aventuras-fim-2026-12-05.sql,
--                     só DEPOIS de publicada a tela que não pede mais `fim`.
--
-- Idempotente.
-- =====================================================================

-- ── A. Backups sem RLS ───────────────────────────────────────────────
alter table public.backup_inventario_nihil_2026_12_03          enable row level security;
alter table public.backup_inventario_profissao_2026_11_28      enable row level security;
alter table public.backup_itens_profissao_2026_11_28           enable row level security;
alter table public.backup_mesa_log_guerra_cosmica_2026_12_03   enable row level security;
alter table public.backup_receitas_profissao_2026_11_28        enable row level security;

revoke all on public.backup_inventario_nihil_2026_12_03        from anon, authenticated;
revoke all on public.backup_inventario_profissao_2026_11_28    from anon, authenticated;
revoke all on public.backup_itens_profissao_2026_11_28         from anon, authenticated;
revoke all on public.backup_mesa_log_guerra_cosmica_2026_12_03 from anon, authenticated;
revoke all on public.backup_receitas_profissao_2026_11_28      from anon, authenticated;

-- ── B. A guarda de `batalhas` ────────────────────────────────────────
create or replace function public._menestrel_eh_mestre_da_historia(p_historia_id bigint)
returns boolean
language sql
stable security definer
set search_path to 'public', 'pg_catalog'
as $$
  select exists (select 1 from public.historias h
                  where h.id = p_historia_id and h.mestre_id = auth.uid())
$$;
revoke all on function public._menestrel_eh_mestre_da_historia(bigint) from public, anon;
grant execute on function public._menestrel_eh_mestre_da_historia(bigint) to authenticated;

-- SECURITY INVOKER de propósito, como `_menestrel_personagem_colunas_do_mestre`:
-- é o `current_user` que distingue a gravação direta (authenticated) da que
-- vem de dentro de uma RPC (o dono da função).
create or replace function public._menestrel_batalha_guarda()
returns trigger
language plpgsql
set search_path to 'public', 'pg_catalog'
as $$
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;

  if tg_op = 'UPDATE'
     and (new.historia_id is distinct from old.historia_id
          or new.mestre_id is distinct from old.mestre_id) then
    raise exception 'batalha_troca_de_mesa' using errcode = 'P0001',
      hint = 'A batalha não muda de história nem de dono.';
  end if;

  if public._menestrel_eh_mestre_da_historia(new.historia_id) then return new; end if;

  if not (new.arena and new.treinamento)
     or (tg_op = 'UPDATE' and not (old.arena and old.treinamento))
     or not public._participa_historia(new.historia_id) then
    raise exception 'batalha_so_do_mestre' using errcode = 'P0001',
      hint = 'Só o Mestre da história abre batalha; o Jogador abre a Arena (treino) da mesa em que joga.';
  end if;
  return new;
end $$;
revoke all on function public._menestrel_batalha_guarda() from public, anon, authenticated;

drop trigger if exists batalhas_00_guarda on public.batalhas;
create trigger batalhas_00_guarda
  before insert or update on public.batalhas
  for each row execute function public._menestrel_batalha_guarda();

-- ── C. `historias.protagonista_ids` só muda pelo jogo ────────────────
create or replace function public._menestrel_protagonistas_guarda()
returns trigger
language plpgsql
set search_path to 'public', 'pg_catalog'
as $$
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if tg_op = 'INSERT' then
    new.protagonista_ids := '{}'::bigint[];
  elsif new.protagonista_ids is distinct from old.protagonista_ids then
    -- Devolve em silêncio em vez de recusar: uma gravação da linha inteira
    -- (o cliente manda o que leu) não pode falhar por causa desta coluna.
    new.protagonista_ids := old.protagonista_ids;
  end if;
  return new;
end $$;
revoke all on function public._menestrel_protagonistas_guarda() from public, anon, authenticated;

drop trigger if exists historias_00_protagonistas on public.historias;
create trigger historias_00_protagonistas
  before insert or update on public.historias
  for each row execute function public._menestrel_protagonistas_guarda();

-- ── D1. O Fim das aventuras, por RPC, só para quem edita a cidade ────
create or replace function public.aventuras_solucoes(p_cidade_slug text)
returns table (id bigint, fim text)
language sql
stable security definer
set search_path to 'public', 'pg_catalog'
as $$
  select a.id, a.fim
    from public.aventuras a
   where a.cidade_slug = p_cidade_slug
     and public.pode_editar_aventura(p_cidade_slug)
$$;
revoke all on function public.aventuras_solucoes(text) from public, anon;
grant execute on function public.aventuras_solucoes(text) to authenticated;

-- ── Conferência ──────────────────────────────────────────────────────
-- 1) Nenhuma tabela de public sem RLS (espera zero linhas):
--    select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
--     where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;
-- 2) Os dois gatilhos no lugar:
--    select c.relname, t.tgname from pg_trigger t join pg_class c on c.oid = t.tgrelid
--     where t.tgname in ('batalhas_00_guarda', 'historias_00_protagonistas');
-- 3) Como Jogador (set local role authenticated + request.jwt.claims):
--    insert em batalhas com treinamento=false → 'batalha_so_do_mestre';
--    com arena=true e treinamento=true na própria mesa → passa.
-- 4) Como Mestre: update historias set protagonista_ids = '{1,2,3}' → a
--    coluna continua como estava.
