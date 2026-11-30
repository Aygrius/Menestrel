-- 29/11/2026 — usuário: "Apague as notificações de 'treino' sempre que ele
-- encerrar no campo de batalha." O encerrar_batalha de uma batalha de treino
-- apaga também os eventos dela no mesa_log (meta.batalha_id).
CREATE OR REPLACE FUNCTION public.encerrar_batalha(p_batalha_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  b record;
  registro jsonb;
begin
  select id, historia_id, mestre_id, rodada, participantes, log, created_at, treinamento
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

  registro := jsonb_build_object(
    'id',             b.id,
    'encerrada_em',   to_jsonb(now()),
    'criada_em',      to_jsonb(b.created_at),
    'rodadas',        coalesce(b.rodada, 0),
    'participantes',  coalesce(b.participantes, '[]'::jsonb),
    'log',            coalesce(b.log, '[]'::jsonb)
  );

  perform public._menestrel_carne_da_batalha(b.historia_id, b.participantes, b.log);
  perform public._menestrel_saque_da_batalha(b.historia_id, b.participantes, b.log);

  update public.historias
     set batalhas_arquivadas = coalesce(batalhas_arquivadas, '[]'::jsonb) || jsonb_build_array(registro)
   where id = b.historia_id;

  delete from public.batalhas where id = b.id;

  return jsonb_build_object('ok', true);
end $function$;
