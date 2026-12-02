-- Técnica: Execução e Rodadas; até 3 condições (01/12/2026, usuário):
--   "nome, custo, tipo, uso, alvo, alcance / execução, rodadas, dificuldade,
--    ajuste, grupo de armas, grupo de armaduras / condição 1, valor, condição 2,
--    valor, condição 3, valor". "Execução será a quantidade de rodadas para
--    finalizar a técnica, com opções Instantânea, 1 rodada, 2 rodadas."
-- As rodadas passam a ser da técnica (valem para as três condições). Preenche
-- com a maior rodada das condições já gravadas, ou o número da antiga Duração.

alter table public.tecnicas add column if not exists execucao text;
alter table public.tecnicas add column if not exists rodadas smallint;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'tecnicas_execucao_chk') then
    alter table public.tecnicas add constraint tecnicas_execucao_chk
      check (execucao is null or execucao in ('Instantânea', '1 rodada', '2 rodadas'));
  end if;
end $$;

alter table public.tecnicas drop constraint if exists tecnicas_condicoes_lista_chk;
alter table public.tecnicas add constraint tecnicas_condicoes_lista_chk
  check (condicoes is null or (jsonb_typeof(condicoes) = 'array' and jsonb_array_length(condicoes) <= 3));

update public.tecnicas t set rodadas = coalesce(
  (select max((c->>'rodadas')::int) from jsonb_array_elements(t.condicoes) c),
  nullif(substring(t.duracao from '(\d+)'), '')::int)
where t.rodadas is null and (t.condicoes is not null or t.duracao is not null);
