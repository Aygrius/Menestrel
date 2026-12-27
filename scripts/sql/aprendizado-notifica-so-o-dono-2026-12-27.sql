-- 27/12/2026 — pedido do usuário: "Quando um personagem aprender uma magia,
-- técnica, etc nova, vai aparecer apenas para ele a notificação."
--
-- O que é novo se aprende em horas de treino, e quem fecha o treino é o
-- relógio do Mestre (avancar_treinos). Três mudanças:
--   1. avancar_treinos devolve `concluidos` (tipo, key, nivel, nome) — o que
--      terminou de ser aprendido naquele avanço. O resto do retorno é igual.
--   2. registrar_evento_mesa aceita meta.so_pj (id do personagem): o servidor
--      troca pelo dono do personagem em meta.so_para. O cliente não escolhe o
--      destinatário por uuid; só aponta o personagem, que tem de ser da mesa.
--   3. Quem lê mesa_log (a política e listar_eventos_mesa) só entrega a linha
--      com so_para ao próprio dono. Nem o Mestre vê.

create or replace function public.avancar_treinos(p_pj_id bigint, p_atividade text, p_horas numeric)
 returns jsonb
 language plpgsql
 set search_path to 'public'
as $function$
declare
  v_pj      record;
  v_resto   numeric := greatest(0, coalesce(p_horas, 0));
  v_nova    jsonb := '[]'::jsonb;
  v_tec     jsonb;
  v_mag     jsonb;
  v_hab     jsonb;
  v_item    jsonb;
  v_falta   numeric;
  v_usa     numeric;
  v_mudou   boolean := false;
  v_nivel   int;
  v_feitos  jsonb := '[]'::jsonb;
  v_nome    text;
begin
  if p_atividade is null or v_resto <= 0 then return null; end if;

  select id, treinos, tecnicas, magias, habilidades into v_pj
    from public.personagens where id = p_pj_id
     for update;
  if not found then return null; end if;
  if jsonb_typeof(v_pj.treinos) is distinct from 'array' or jsonb_array_length(v_pj.treinos) = 0 then
    return null;
  end if;

  v_tec := coalesce(v_pj.tecnicas, '{}'::jsonb);
  v_mag := coalesce(v_pj.magias, '{}'::jsonb);
  v_hab := coalesce(v_pj.habilidades, '{}'::jsonb);

  for v_item in select e from jsonb_array_elements(v_pj.treinos) with ordinality as x(e, i) order by i loop
    if v_resto > 0 and v_item->>'atividade' = p_atividade then
      v_falta := greatest(0, coalesce((v_item->>'horas_restantes')::numeric, 0));
      v_usa := least(v_falta, v_resto);
      v_resto := v_resto - v_usa;
      if v_usa > 0 then v_mudou := true; end if;
      if v_falta - v_usa <= 0 then
        v_mudou := true;
        v_nivel := coalesce((v_item->>'nivel')::int, 0);
        v_nome := null;
        if v_item->>'tipo' = 'tecnica' then
          v_tec := v_tec || jsonb_build_object(v_item->>'key',
                     greatest(coalesce((v_tec->>(v_item->>'key'))::int, 0), v_nivel));
          select t.nome into v_nome from public.tecnicas t where t.key = v_item->>'key' limit 1;
        elsif v_item->>'tipo' = 'habilidade' then
          v_hab := v_hab || jsonb_build_object(v_item->>'key',
                     greatest(coalesce((v_hab->>(v_item->>'key'))::int, 0), v_nivel));
          select h.nome into v_nome from public.habilidades h where h.key = v_item->>'key' limit 1;
        else
          v_mag := v_mag || jsonb_build_object(v_item->>'key',
                     greatest(coalesce((v_mag->>(v_item->>'key'))::int, 0), v_nivel));
          select m.nome into v_nome from public.magias m where m.key = v_item->>'key' limit 1;
        end if;
        v_feitos := v_feitos || jsonb_build_array(jsonb_build_object(
          'tipo', coalesce(v_item->>'tipo', 'magia'), 'key', v_item->>'key',
          'nivel', v_nivel, 'nome', coalesce(v_nome, v_item->>'key')));
        continue;
      end if;
      v_item := v_item || jsonb_build_object('horas_restantes', v_falta - v_usa);
    end if;
    v_nova := v_nova || jsonb_build_array(v_item);
  end loop;

  if not v_mudou then return null; end if;

  update public.personagens
     set treinos = v_nova, tecnicas = v_tec, magias = v_mag, habilidades = v_hab
   where id = p_pj_id;

  return jsonb_build_object('treinos', v_nova, 'tecnicas', v_tec, 'magias', v_mag, 'habilidades', v_hab,
                            'concluidos', v_feitos);
end;
$function$;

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
  v_meta jsonb := coalesce(p_meta, '{}'::jsonb) - 'so_para';
  v_arena_dono uuid;
  v_so_para uuid;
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

  if v_meta ? 'batalha_id' and (v_meta->>'batalha_id') ~ '^\d+$' then
    select b.mestre_id into v_arena_dono
      from public.batalhas b
     where b.id = (v_meta->>'batalha_id')::bigint and b.arena;
    if v_arena_dono is not null then
      v_meta := v_meta || jsonb_build_object('arena_dono', v_arena_dono::text);
    end if;
  end if;

  -- SÓ PARA O DONO DO PERSONAGEM (27/12/2026): meta.so_pj aponta um personagem
  -- desta mesa; a linha só chega a quem o joga. Personagem de fora da mesa (ou
  -- sem dono) recusa, em vez de virar notificação para todos.
  if v_meta ? 'so_pj' then
    if (v_meta->>'so_pj') !~ '^\d+$' then
      return jsonb_build_object('ok', false, 'motivo', 'so_pj_invalido');
    end if;
    select p.user_id into v_so_para
      from public.personagens p
      join public.historias h on h.id = p_historia_id and p.id = any(h.protagonista_ids)
     where p.id = (v_meta->>'so_pj')::bigint;
    if v_so_para is null then
      return jsonb_build_object('ok', false, 'motivo', 'so_pj_invalido');
    end if;
    v_meta := v_meta || jsonb_build_object('so_para', v_so_para::text);
  end if;

  select coalesce(full_name, email, 'Jogador') into v_autor_nome
  from public.profiles where id = v_uid;

  insert into public.mesa_log (historia_id, autor_id, autor_nome, tipo, texto, meta)
  values (p_historia_id, v_uid, v_autor_nome, p_tipo, p_texto, v_meta);

  return jsonb_build_object('ok', true);
end;
$function$;

create or replace function public.listar_eventos_mesa(p_historia_id bigint)
 returns setof mesa_log
 language sql
 security definer
 set search_path to 'public'
as $function$
  select l.*
  from public.mesa_log l
  where l.historia_id = p_historia_id
    and (l.created_at > now() - interval '13 hours'
         or l.meta ? 'pendente'
         or l.meta ? 'responde_pedido')
    and ((l.meta->>'so_para') is null or (l.meta->>'so_para') = auth.uid()::text)
    and exists (
      select 1 from public.historias h
      where h.id = l.historia_id
        and (
          h.mestre_id = auth.uid()
          or exists (
            select 1 from public.personagens p
            where p.user_id = auth.uid()
              and p.id = any(h.protagonista_ids)
          )
        )
    )
  order by l.created_at asc;
$function$;

alter policy mesa_log_select on public.mesa_log using (
  (exists (
    select 1 from historias h
    where h.id = mesa_log.historia_id
      and (h.mestre_id = (select auth.uid())
           or exists (select 1 from personagens p
                      where p.user_id = (select auth.uid()) and p.id = any(h.protagonista_ids)))))
  and ((meta->>'arena_dono') is null or (meta->>'arena_dono') = ((select auth.uid()))::text)
  and ((meta->>'so_para') is null or (meta->>'so_para') = ((select auth.uid()))::text)
);
