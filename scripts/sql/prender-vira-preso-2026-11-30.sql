-- 30/11/2026 — o Prender aplicado antes da publicação ficou como "sem ações"
-- (a vez passava sozinha). Usuário: "O Yuldrous vai ficar preso até quando?
-- Você deveria ter feito a opção dele usar habilidade para escapar, não?"
-- Converte, nas batalhas abertas, o status do Prender para o efeito novo
-- (preso: a única ação é o teste de Escapar). As rodadas restantes ficam.
update public.batalhas b
   set participantes = (
     select jsonb_agg(
       case when jsonb_typeof(p->'status_temp') = 'array' then
         jsonb_set(p, '{status_temp}', (
           select coalesce(jsonb_agg(
             case when st->>'id' = 'tec_prender' and st->'efeito'->>'tipo' = 'sem_acoes'
                  then jsonb_set(st, '{efeito}', '{"tipo":"preso","valor":true}'::jsonb)
                  else st end order by o), '[]'::jsonb)
             from jsonb_array_elements(p->'status_temp') with ordinality s(st, o)))
       else p end order by k)
       from jsonb_array_elements(b.participantes) with ordinality q(p, k))
 where b.estado = 'ativa'
   and b.participantes::text like '%"tec_prender"%';
