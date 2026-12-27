-- 27/12/2026 — pedido do usuário: "Os itens tipo imóveis terão 14 casas para
-- armazenamento". Porte novo, `imovel` (14 casas), para o grupo Propriedades;
-- `colossal` (30) segue com as embarcações e a arca grande. Conferido antes:
-- nenhum imóvel de personagem guardava item.
alter table public.itens drop constraint itens_porte_check;
alter table public.itens add constraint itens_porte_check
  check (porte is null or porte = any (array['pequeno','bolsa','medio','grande','muito_grande','colossal','imovel']));

create or replace function public._menestrel_casas_do_porte(p_porte text, p_armazena numeric)
 returns integer language sql immutable set search_path to ''
as $function$
  select case coalesce(nullif(trim(p_porte), ''),
    case when coalesce(p_armazena, 0) <= 2 then 'pequeno'
         when p_armazena <= 10 then 'medio'
         when p_armazena <= 30 then 'grande'
         when p_armazena <= 75 then 'muito_grande'
         else 'colossal' end)
    when 'pequeno' then 3 when 'bolsa' then 4 when 'medio' then 6 when 'grande' then 8
    when 'muito_grande' then 15 when 'colossal' then 30 when 'imovel' then 14 else 9 end;
$function$;

update public.itens set porte = 'imovel' where grupo = 'Propriedades';
