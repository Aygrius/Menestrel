-- ============================================================
-- COMBATE — item 3 da avaliação de 04/12/2026 (05/12/2026)
-- ============================================================
-- Usuário (05/12/2026), sobre seguir a ordem recomendada: "Pode seguir."
-- A parte de banco de dois dos quatro defeitos (os outros dois são só da
-- tela — ver src/12-batalha/avaliacao-combate-2026-12-05.test.js):
--
--  A. QUEM SAI DO CAMPO VOLTA NO ENCERRAMENTO. "Retirar mortos" e "Remover
--     combatente" tiravam a linha de `participantes`, e o encerramento só
--     olha `participantes`: o PJ morto saía da luta com as energias de antes
--     dela, e a carne da criatura morta não era anunciada. Coluna nova
--     `batalhas.retirados` (os combatentes como estavam ao sair); a tela a
--     grava junto com os participantes (por `p_extras`, na mesma RPC), e
--     `encerrar_batalha` passa a contar os retirados na carne e no arquivo.
--
--  B. A RESISTÊNCIA DO JOGADOR FORA DA VEZ. A pendência (veneno, Sono…)
--     nasce quase sempre na vez de outro, e `atualizar_batalha_jogador` só
--     aceita gravação na vez de quem chama: a rolagem era recusada e a janela
--     ficava na tela. `responder_resistencia` deixa o dono do personagem (ou
--     do animal) ANOTAR a resposta na pendência a qualquer hora — a soma dos
--     2d10, ou "não resistir". Quem aplica é a tela do Mestre, como na
--     Resistência à Dor (escolher-resistencia-dor-2026-11-30.sql). Uma
--     resposta só por pendência; empate não é resposta (rola de novo).
--
-- Idempotente.
-- ============================================================

-- ── A. Os retirados ──────────────────────────────────────────────────
alter table public.batalhas add column if not exists retirados jsonb;

create or replace function public.atualizar_batalha_mestre(p_batalha_id bigint, p_participantes jsonb, p_base_participantes jsonb, p_log jsonb DEFAULT NULL::jsonb, p_base_log jsonb DEFAULT NULL::jsonb, p_extras jsonb DEFAULT '{}'::jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_bat public.batalhas%rowtype;
  v_ex  jsonb := coalesce(p_extras, '{}'::jsonb);
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'motivo', 'nao_autenticado');
  end if;
  select * into v_bat from public.batalhas where id = p_batalha_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'motivo', 'batalha_nao_encontrada');
  end if;
  if v_bat.mestre_id is distinct from v_uid then
    return jsonb_build_object('ok', false, 'motivo', 'sem_permissao');
  end if;

  update public.batalhas
     set participantes = public.batalha_mesclar_participantes(participantes, p_base_participantes, p_participantes),
         log           = public.batalha_mesclar_log(log, p_base_log, p_log),
         estado        = case when v_ex ? 'estado' then v_ex->>'estado' else estado end,
         rodada        = case when v_ex ? 'rodada' then (v_ex->>'rodada')::integer else rodada end,
         rolagem_pendente = case when v_ex ? 'rolagem_pendente'
                                 then nullif(v_ex->'rolagem_pendente', 'null'::jsonb) else rolagem_pendente end,
         visibilidade  = case when v_ex ? 'visibilidade' then v_ex->>'visibilidade' else visibilidade end,
         -- 05/12/2026: quem saiu do campo, guardado para o encerramento.
         retirados     = case when v_ex ? 'retirados'
                              then nullif(v_ex->'retirados', 'null'::jsonb) else retirados end
   where id = p_batalha_id;

  return jsonb_build_object('ok', true);
end;
$function$;

create or replace function public.encerrar_batalha(p_batalha_id bigint)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  b record;
  registro jsonb;
  v_todos jsonb;
begin
  select id, historia_id, mestre_id, rodada, participantes, log, created_at, treinamento, retirados
    into b
    from public.batalhas
   where id = p_batalha_id
   for update;

  if not found then
    return jsonb_build_object('ok', false, 'motivo', 'nao_encontrada');
  end if;

  if b.mestre_id is distinct from auth.uid() then
    return jsonb_build_object('ok', false, 'motivo', 'nao_autorizado');
  end if;

  if b.treinamento then
    delete from public.mesa_log
     where historia_id = b.historia_id
       and meta ? 'batalha_id'
       and (meta->>'batalha_id') = b.id::text;
    delete from public.batalhas where id = b.id;
    return jsonb_build_object('ok', true, 'treinamento', true);
  end if;

  -- 05/12/2026: quem o Mestre tirou do campo conta na carne e fica no arquivo.
  v_todos := coalesce(b.participantes, '[]'::jsonb)
          || case when jsonb_typeof(b.retirados) = 'array' then b.retirados else '[]'::jsonb end;

  registro := jsonb_build_object(
    'id',             b.id,
    'encerrada_em',   to_jsonb(now()),
    'criada_em',      to_jsonb(b.created_at),
    'rodadas',        coalesce(b.rodada, 0),
    'participantes',  v_todos,
    'log',            coalesce(b.log, '[]'::jsonb)
  );

  perform public._menestrel_carne_da_batalha(b.historia_id, v_todos, b.log);

  update public.historias
     set batalhas_arquivadas = coalesce(batalhas_arquivadas, '[]'::jsonb) || jsonb_build_array(registro)
   where id = b.historia_id;

  delete from public.batalhas where id = b.id;

  return jsonb_build_object('ok', true);
end $function$;

-- ── B. A resposta da resistência ─────────────────────────────────────
create or replace function public.responder_resistencia(
  p_batalha_id bigint, p_inst_id text, p_pend_id text, p_soma integer, p_aceitar boolean default false)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_uid uuid := auth.uid();
  v_bat public.batalhas%rowtype;
  v_ix int; v_jx int;
  v_p jsonb; v_pend jsonb;
  v_pj text;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'motivo', 'nao_autenticado'); end if;
  select * into v_bat from public.batalhas where id = p_batalha_id for update;
  if not found or v_bat.estado <> 'ativa' then return jsonb_build_object('ok', false, 'motivo', 'batalha_nao_ativa'); end if;

  select value, (ord - 1)::int into v_p, v_ix
    from jsonb_array_elements(coalesce(v_bat.participantes, '[]'::jsonb)) with ordinality x(value, ord)
   where value->>'inst_id' = p_inst_id limit 1;
  if v_p is null then return jsonb_build_object('ok', false, 'motivo', 'sem_pendencia'); end if;

  v_pj := case when v_p->>'tipo' = 'pj' then v_p->>'ref_id' else v_p->>'dono_pj' end;
  if v_pj is null or not exists (select 1 from public.personagens where id::text = v_pj and user_id = v_uid) then
    return jsonb_build_object('ok', false, 'motivo', 'sem_permissao');
  end if;

  select value, (ord - 1)::int into v_pend, v_jx
    from jsonb_array_elements(case when jsonb_typeof(v_p->'resistencias_pendentes') = 'array'
                                   then v_p->'resistencias_pendentes' else '[]'::jsonb end) with ordinality y(value, ord)
   where value->>'id' = p_pend_id limit 1;
  if v_pend is null then return jsonb_build_object('ok', false, 'motivo', 'sem_pendencia'); end if;
  if v_pend ? 'resposta' then return jsonb_build_object('ok', false, 'motivo', 'ja_respondida'); end if;

  if not coalesce(p_aceitar, false) then
    if p_soma is null or p_soma < 2 or p_soma > 20 then
      return jsonb_build_object('ok', false, 'motivo', 'soma_invalida');
    end if;
    if jsonb_typeof(v_pend->'alvo_resist') = 'number' and (v_pend->>'alvo_resist')::numeric = p_soma then
      return jsonb_build_object('ok', false, 'motivo', 'empate');
    end if;
  end if;

  update public.batalhas
     set participantes = jsonb_set(participantes,
           array[v_ix::text, 'resistencias_pendentes', v_jx::text, 'resposta'],
           case when coalesce(p_aceitar, false) then jsonb_build_object('aceitou', true)
                else jsonb_build_object('soma', p_soma) end, true)
   where id = p_batalha_id;
  return jsonb_build_object('ok', true);
end
$$;
revoke all on function public.responder_resistencia(bigint, text, text, integer, boolean) from public, anon;
grant execute on function public.responder_resistencia(bigint, text, text, integer, boolean) to authenticated;

-- ── Conferência ──────────────────────────────────────────────────────
-- 1) select column_name from information_schema.columns
--     where table_name = 'batalhas' and column_name = 'retirados';
-- 2) Como o dono de um PJ com pendência, FORA da vez dele:
--    select responder_resistencia(<batalha>, '<inst_id>', '<pend_id>', 14);
--    → {"ok": true}, e a pendência ganha "resposta": {"soma": 14};
--    de novo → 'ja_respondida'; de outro usuário → 'sem_permissao'.
