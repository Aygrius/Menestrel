-- 30/11/2026 — usuário: 'Quando a EF ficar a zero, o combatente terá a opção
-- de usar "Resistência à Dor" para continuar combatendo, do contrário, irá
-- desmaiar.' O desmaio costuma vir na vez do INIMIGO, e o jogador só grava na
-- batalha na própria vez (atualizar_batalha_jogador). Esta função deixa o
-- dono do personagem (ou do animal) registrar a escolha a qualquer hora: só
-- anota `dor_decisao` ('usar' | 'desmaiar') no participante que está com
-- `escolha_dor`. Quem aplica é a tela do Mestre (usarResistenciaADor /
-- desmaiarSemDor, 12-batalha/batalha.jsx), como faz com a invocação.
create or replace function public.escolher_resistencia_dor(p_batalha_id bigint, p_inst_id text, p_usar boolean)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_uid uuid := auth.uid();
  v_bat public.batalhas%rowtype;
  v_ix int;
  v_p jsonb;
  v_pj text;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'motivo', 'nao_autenticado'); end if;
  select * into v_bat from public.batalhas where id = p_batalha_id for update;
  if not found or v_bat.estado <> 'ativa' then return jsonb_build_object('ok', false, 'motivo', 'batalha_nao_ativa'); end if;
  select value, (ord - 1)::int into v_p, v_ix
    from jsonb_array_elements(coalesce(v_bat.participantes, '[]'::jsonb)) with ordinality x(value, ord)
   where value->>'inst_id' = p_inst_id limit 1;
  if v_p is null or coalesce(v_p->>'escolha_dor', 'false') <> 'true' then
    return jsonb_build_object('ok', false, 'motivo', 'sem_escolha');
  end if;
  v_pj := case when v_p->>'tipo' = 'pj' then v_p->>'ref_id' else v_p->>'dono_pj' end;
  if v_pj is null or not exists (select 1 from public.personagens where id::text = v_pj and user_id = v_uid) then
    return jsonb_build_object('ok', false, 'motivo', 'sem_permissao');
  end if;
  update public.batalhas
     set participantes = jsonb_set(participantes, array[v_ix::text, 'dor_decisao'],
                                   to_jsonb(case when p_usar then 'usar' else 'desmaiar' end), true)
   where id = p_batalha_id;
  return jsonb_build_object('ok', true);
end
$$;
revoke all on function public.escolher_resistencia_dor(bigint, text, boolean) from public, anon;
grant execute on function public.escolher_resistencia_dor(bigint, text, boolean) to authenticated;
