-- REMOVER SEIS HABILIDADES (02/12/2026)
-- Usuário: "Nós vamos remover as habilidades: Gastronomia, Libras, Mergulhar,
-- Precificar, Heráldica, Observar." Sobre as receitas de Gastronomia (Ração e
-- Banquete): "Passe para alquimia."
--
-- Conferido antes:
--   · receitas: 2 (racao, banquete) presas a gastronomia por FK → alquimia;
--   · personagens.habilidades: 1 (Aygrius: heraldica=1, observar=1) → as
--     chaves saem; os pontos voltam ao saldo, que é calculado pelo que sobra;
--   · criaturas.habilidades (texto): Ricutatis (Libras, Observar), Mocna
--     (Mergulhar, Observar), Vladimir (Observar, Heráldica) → os nomes saem;
--   · livro_habilidades, historias.habilidade_ids, habilidades_bonus: nenhum;
--   · o código não cita nenhuma das seis.
-- Backup das linhas apagadas/alteradas em backup_remover_habilidades_2026_12_02.

create table if not exists public.backup_remover_habilidades_2026_12_02 as
select 'habilidades'::text as tabela, to_jsonb(h) as linha from public.habilidades h
 where key in ('gastronomia','libras','mergulhar','precificar','heraldica','observar')
union all
select 'receitas', to_jsonb(r) from public.receitas r
 where habilidade_key = 'gastronomia' or aprende_com = 'gastronomia'
union all
select 'personagens.habilidades', jsonb_build_object('id', p.id, 'habilidades', p.habilidades) from public.personagens p
 where p.habilidades ?| array['gastronomia','libras','mergulhar','precificar','heraldica','observar']
union all
select 'criaturas.habilidades', jsonb_build_object('id', c.id, 'habilidades', c.habilidades) from public.criaturas c
 where c.habilidades ~* '(gastronomia|libras|mergulhar|precificar|her[aá]ldica|observar)';
alter table public.backup_remover_habilidades_2026_12_02 enable row level security;

update public.receitas set habilidade_key = 'alquimia' where habilidade_key = 'gastronomia';
update public.receitas set aprende_com   = 'alquimia' where aprende_com   = 'gastronomia';

update public.personagens
   set habilidades = habilidades - array['gastronomia','libras','mergulhar','precificar','heraldica','observar']
 where habilidades ?| array['gastronomia','libras','mergulhar','precificar','heraldica','observar'];

update public.criaturas c
   set habilidades = (
     select nullif(string_agg(btrim(x), ', ' order by ord), '')
       from unnest(string_to_array(c.habilidades, ',')) with ordinality as t(x, ord)
      where lower(btrim(x)) not in ('gastronomia','libras','mergulhar','precificar','heráldica','heraldica','observar')
   )
 where c.habilidades ~* '(gastronomia|libras|mergulhar|precificar|her[aá]ldica|observar)';

delete from public.habilidades
 where key in ('gastronomia','libras','mergulhar','precificar','heraldica','observar');
