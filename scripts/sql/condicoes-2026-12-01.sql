-- As condições de magia, técnica e item (01/12/2026, usuário: "Vamos incluir em
-- magia, item, técnica, um campo para dizer a condição e valor").
-- Lista de no máximo 2: [{ "chave": "energia_fisica", "valor": -12, "rodadas": 1 }].
-- Chaves: velocidade, ataque, defesa, energia_fisica, energia_heroica, karma,
-- acao, dano, atencao (01-core/condicoes.jsx). Vazio (null) = sem condição.

alter table public.magias   add column if not exists condicoes jsonb;
alter table public.tecnicas add column if not exists condicoes jsonb;
alter table public.itens    add column if not exists condicoes jsonb;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'magias_condicoes_lista_chk') then
    alter table public.magias add constraint magias_condicoes_lista_chk
      check (condicoes is null or (jsonb_typeof(condicoes) = 'array' and jsonb_array_length(condicoes) <= 2));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'tecnicas_condicoes_lista_chk') then
    alter table public.tecnicas add constraint tecnicas_condicoes_lista_chk
      check (condicoes is null or (jsonb_typeof(condicoes) = 'array' and jsonb_array_length(condicoes) <= 2));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'itens_condicoes_lista_chk') then
    alter table public.itens add constraint itens_condicoes_lista_chk
      check (condicoes is null or (jsonb_typeof(condicoes) = 'array' and jsonb_array_length(condicoes) <= 2));
  end if;
end $$;
