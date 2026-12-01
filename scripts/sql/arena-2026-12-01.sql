-- arena-2026-12-01.sql
--
-- Pedido do usuário em 01/12/2026: "Crie uma nova página chamada 'Arena',
-- dentro de 'Mesa', para os personagens na visão do jogador. Esta página será
-- uma simulação da batalha, onde os personagens podem escolher outros
-- personagens de sua própria mesa para lutarem. O participante criador será
-- controlado pelo jogador, os demais escolhidos vão entrar no modo automático.
-- [...] Ao final da Arena, todos os participantes não vão levar os danos e
-- efeitos para fora da arena, nem será possível pegar itens ou espólio."
--
-- A arena é uma batalha de TREINO (batalhas.treinamento: nada vai para a
-- ficha, sem espólio, o encerramento só apaga) que o JOGADOR cria: o
-- mestre_id da linha é ele (default auth.uid()), e é por isso que a política
-- batalhas_mestre_all e as RPCs do Mestre já o deixam conduzir e encerrar.
--
--   1. batalhas.arena — a marca. Tira a linha da busca "a batalha do meu PJ"
--      dos outros jogadores (08-personagens) e da lista do Mestre.
--   2. arena_personagens(historia) — a ficha dos colegas de mesa, para montar
--      os combatentes. O jogador só lê os próprios PJs (e os amigos); aqui lê
--      os protagonistas da mesa em que tem personagem, e só eles.
--   3. registrar_evento_mesa carimba meta.arena_dono nas notificações da arena
--      e a política de leitura do mesa_log as esconde de todo o resto da mesa
--      (Mestre incluído): a arena é particular.
--   4. atualizar_batalha_jogador recusa a arena: ninguém além do dono age nela
--      (e essa RPC gravaria as pools em historias.personagens_pools).

begin;

-- 1 ─────────────────────────────────────────────────────────────────────────
alter table public.batalhas add column if not exists arena boolean not null default false;

-- 2 ─────────────────────────────────────────────────────────────────────────
create or replace function public.arena_personagens(p_historia_id bigint)
 returns setof public.personagens
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare
  v_ids bigint[];
begin
  if auth.uid() is null then
    return;
  end if;
  select h.protagonista_ids into v_ids
    from public.historias h
   where h.id = p_historia_id
     and h.protagonista_ids && public._menestrel_meus_pjs();
  if v_ids is null then
    return;
  end if;
  return query select * from public.personagens p where p.id = any (v_ids);
end;
$function$;

revoke all on function public.arena_personagens(bigint) from public, anon;
grant execute on function public.arena_personagens(bigint) to authenticated;

-- 3 ─────────────────────────────────────────────────────────────────────────
create or replace function public.registrar_evento_mesa(p_historia_id bigint, p_tipo text, p_texto text, p_meta jsonb default '{}'::jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_autor_nome text;
  v_autorizado boolean;
  v_meta jsonb := coalesce(p_meta, '{}'::jsonb);
  v_arena_dono uuid;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'motivo', 'nao_autenticado');
  end if;

  if p_tipo not in ('magia','ataque','tecnica','item','teste','sistema','aviso') then
    return jsonb_build_object('ok', false, 'motivo', 'tipo_invalido');
  end if;

  if p_texto is null or length(trim(p_texto)) = 0 then
    return jsonb_build_object('ok', false, 'motivo', 'texto_obrigatorio');
  end if;

  select exists (
    select 1 from public.historias h
    where h.id = p_historia_id
      and (
        h.mestre_id = v_uid
        or exists (
          select 1 from public.personagens p
          where p.user_id = v_uid
            and p.id = any(h.protagonista_ids)
        )
      )
  ) into v_autorizado;

  if not v_autorizado then
    return jsonb_build_object('ok', false, 'motivo', 'sem_acesso_historia');
  end if;

  -- A arena (01/12/2026): a notificação é só do dono dela.
  if v_meta ? 'batalha_id' and (v_meta->>'batalha_id') ~ '^\d+$' then
    select b.mestre_id into v_arena_dono
      from public.batalhas b
     where b.id = (v_meta->>'batalha_id')::bigint and b.arena;
    if v_arena_dono is not null then
      v_meta := v_meta || jsonb_build_object('arena_dono', v_arena_dono::text);
    end if;
  end if;

  select coalesce(full_name, email, 'Jogador') into v_autor_nome
  from public.profiles where id = v_uid;

  insert into public.mesa_log (historia_id, autor_id, autor_nome, tipo, texto, meta)
  values (p_historia_id, v_uid, v_autor_nome, p_tipo, p_texto, v_meta);

  return jsonb_build_object('ok', true);
end;
$function$;

drop policy if exists mesa_log_select on public.mesa_log;
create policy mesa_log_select on public.mesa_log for select using (
  (exists (
    select 1 from public.historias h
     where h.id = mesa_log.historia_id
       and (h.mestre_id = (select auth.uid())
            or exists (select 1 from public.personagens p
                        where p.user_id = (select auth.uid()) and p.id = any (h.protagonista_ids)))))
  and (meta->>'arena_dono' is null or meta->>'arena_dono' = (select auth.uid())::text)
);

-- 4 ─────────────────────────────────────────────────────────────────────────
-- Uma linha a mais na RPC do jogador: lida a batalha, a arena é recusada.
do $$
declare
  def text;
begin
  def := pg_get_functiondef('public.atualizar_batalha_jogador(bigint, jsonb, jsonb, integer, jsonb, jsonb)'::regprocedure);
  if position('arena_recusada' in def) = 0 then
    def := replace(def,
      E'  if v_bat.estado <> ''ativa'' then',
      E'  if v_bat.arena then\n    return jsonb_build_object(''ok'', false, ''motivo'', ''arena_recusada'');\n  end if;\n  if v_bat.estado <> ''ativa'' then');
    if position('arena_recusada' in def) = 0 then
      raise exception 'atualizar_batalha_jogador: ponto de inserção não encontrado';
    end if;
    execute def;
  end if;
end $$;

commit;

-- Conferência:
-- select column_name from information_schema.columns where table_name = 'batalhas' and column_name = 'arena';
-- select position('arena_recusada' in pg_get_functiondef('public.atualizar_batalha_jogador(bigint, jsonb, jsonb, integer, jsonb, jsonb)'::regprocedure)) > 0;
-- select qual from pg_policies where tablename = 'mesa_log' and policyname = 'mesa_log_select';
