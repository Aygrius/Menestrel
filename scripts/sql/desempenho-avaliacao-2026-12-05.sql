-- ============================================================
-- DESEMPENHO — item 5 da avaliação de 04/12/2026 (05/12/2026)
-- ============================================================
-- Usuário (05/12/2026): "Faça o 5." A parte de banco:
--
--  A. O ARQUIVO DAS BATALHAS SAI DA LINHA DA HISTÓRIA. `historias
--     .batalhas_arquivadas` guardava cada batalha encerrada (participantes +
--     log inteiro, ~20 KB cada) num jsonb dentro da linha da história: a
--     maior já passava de 440 KB de JSON, crescia sem teto, e viajava em todo
--     `select('*')` de `historias` e em todo evento de tempo real da linha —
--     sem que NENHUMA tela a leia (só `encerrar_batalha` escreve nela).
--     Tabela nova `batalhas_arquivo`, uma linha por batalha. O que estava na
--     coluna é copiado para lá e a coluna fica vazia (não é apagada: o
--     esquema da tela e os selects continuam valendo).
--
--  B. O SINO NÃO BAIXA O LOG INTEIRO. `listar_eventos_mesa` devolvia todas as
--     linhas da história (1.001 na maior); a tela descarta o que tem mais de
--     12 horas e só precisa do resto para a fila de pedidos de magia (o
--     pedido pendente e a resposta dele, de qualquer idade). Agora o filtro
--     é feito aqui: 13 horas (uma de folga para o relógio do navegador) mais
--     os pedidos e as respostas.
--
-- Desfazer A: os registros estão em batalhas_arquivo.registro, na ordem de
-- encerrada_em — basta agregá-los de volta por historia_id.
-- Idempotente.
-- ============================================================

-- ── A. batalhas_arquivo ──────────────────────────────────────────────
create table if not exists public.batalhas_arquivo (
  id           bigint generated always as identity primary key,
  historia_id  bigint not null references public.historias(id) on delete cascade,
  batalha_id   bigint,
  encerrada_em timestamptz not null default now(),
  registro     jsonb not null
);
create index if not exists batalhas_arquivo_historia_idx
  on public.batalhas_arquivo (historia_id, encerrada_em);

alter table public.batalhas_arquivo enable row level security;
revoke all on public.batalhas_arquivo from anon, authenticated;
grant select on public.batalhas_arquivo to authenticated;

drop policy if exists batalhas_arquivo_mestre_le on public.batalhas_arquivo;
create policy batalhas_arquivo_mestre_le on public.batalhas_arquivo
  for select to authenticated
  using (exists (select 1 from public.historias h
                  where h.id = batalhas_arquivo.historia_id
                    and h.mestre_id = (select auth.uid())));

-- O que já estava arquivado: copia e esvazia a coluna (só o que ainda está nela).
insert into public.batalhas_arquivo (historia_id, batalha_id, encerrada_em, registro)
select h.id,
       case when (r.value->>'id') ~ '^\d+$' then (r.value->>'id')::bigint end,
       coalesce(nullif(r.value->>'encerrada_em', '')::timestamptz, now()),
       r.value
  from public.historias h,
       jsonb_array_elements(h.batalhas_arquivadas) with ordinality r(value, ord)
 where jsonb_typeof(h.batalhas_arquivadas) = 'array'
   and jsonb_array_length(h.batalhas_arquivadas) > 0
 order by h.id, r.ord;

update public.historias
   set batalhas_arquivadas = '[]'::jsonb
 where jsonb_typeof(batalhas_arquivadas) = 'array'
   and jsonb_array_length(batalhas_arquivadas) > 0;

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

  -- 05/12/2026: o arquivo mora na tabela própria, não mais na linha da história.
  insert into public.batalhas_arquivo (historia_id, batalha_id, registro)
  values (b.historia_id, b.id, registro);

  delete from public.batalhas where id = b.id;

  return jsonb_build_object('ok', true);
end $function$;

-- ── B. listar_eventos_mesa com janela ────────────────────────────────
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
         or l.meta ? 'pendente'            -- o pedido de magia à espera do Mestre
         or l.meta ? 'responde_pedido')    -- e a resposta que o tira da fila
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

-- ── Conferência ──────────────────────────────────────────────────────
-- 1) select historia_id, count(*) from batalhas_arquivo group by 1;   -- 13: 23, 24: 11, 33: 3
-- 2) select id, jsonb_array_length(batalhas_arquivadas) from historias;  -- tudo 0
-- 3) select pg_column_size(h.*) from historias h;                        -- a linha encolheu
