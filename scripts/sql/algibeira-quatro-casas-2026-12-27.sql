-- 27/12/2026, usuário: "Aumente a capacidade de casas da algibeira e a
-- algibeira grande para 5." e, em seguida, "Na verdade, use o padrão 4 para as
-- algibeiras." As casas vêm do porte (3, 6, 9, 15, 30); entra o
-- porte 'bolsa', de 4 casas, só declarado (a escada de peso não chega nele).
-- O cliente conta igual: PORTE_RECIPIENTE.bolsa (01-core/inventario-helpers.jsx).
ALTER TABLE public.itens DROP CONSTRAINT itens_porte_check;
ALTER TABLE public.itens ADD CONSTRAINT itens_porte_check
  CHECK (porte IS NULL OR porte = ANY (ARRAY['pequeno', 'bolsa', 'medio', 'grande', 'muito_grande', 'colossal']));

CREATE OR REPLACE FUNCTION public._menestrel_casas_do_porte(p_porte text, p_armazena numeric)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select case coalesce(nullif(trim(p_porte), ''),
    case when coalesce(p_armazena, 0) <= 2 then 'pequeno'
         when p_armazena <= 10 then 'medio'
         when p_armazena <= 30 then 'grande'
         when p_armazena <= 75 then 'muito_grande'
         else 'colossal' end)
    when 'pequeno' then 3 when 'bolsa' then 4 when 'medio' then 6 when 'grande' then 9
    when 'muito_grande' then 15 when 'colossal' then 30 else 9 end;
$function$;

UPDATE public.itens SET porte = 'bolsa' WHERE slug IN ('algibeira', 'algibeira_grande');
