-- A magia descrita por campos (01/12/2026, usuário): "Magia direta é aquela que
-- não se pode resistir, são magias de ataque. Magia indireta, é aquelas que
-- podem ser resistidas, magias de interpretação." A direta tem elemento, dano
-- base, área (metros) e multiplicador (o dano base sobe o multiplicador a cada
-- nível da lista 1, 3, 5, 7, 9); a indireta, só o elemento. Com isso o texto
-- dos níveis deixa de ser lido.

alter table public.magias add column if not exists forma text;
alter table public.magias add column if not exists elemento text;
alter table public.magias add column if not exists dano_base smallint;
alter table public.magias add column if not exists area smallint;
alter table public.magias add column if not exists multiplicador smallint;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'magias_forma_chk') then
    alter table public.magias add constraint magias_forma_chk check (forma is null or forma in ('Direta', 'Indireta'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'magias_elemento_chk') then
    alter table public.magias add constraint magias_elemento_chk
      check (elemento is null or elemento in ('fogo', 'agua', 'ar', 'terra', 'celestial', 'infernal'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'magias_alvos_1_5_chk') then
    alter table public.magias add constraint magias_alvos_1_5_chk check (alvos is null or alvos between 1 and 5) not valid;
  end if;
end $$;
