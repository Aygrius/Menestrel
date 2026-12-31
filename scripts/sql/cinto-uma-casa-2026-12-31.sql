-- 31/12/2026, usuário: "O cinto deve abrir 1 casa." (o Cinto de Acessórios
-- abria 3, as do porte pequeno). Entra o porte 'unico', de 1 casa, só
-- declarado. O cliente conta igual: PORTE_RECIPIENTE.unico (01-core).
ALTER TABLE public.itens DROP CONSTRAINT itens_porte_check;
ALTER TABLE public.itens ADD CONSTRAINT itens_porte_check
  CHECK (porte IS NULL OR porte = ANY (ARRAY['unico', 'pequeno', 'bolsa', 'medio', 'grande', 'muito_grande', 'colossal', 'imovel']));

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
    when 'unico' then 1
    when 'pequeno' then 3 when 'bolsa' then 4 when 'medio' then 6 when 'grande' then 8
    when 'muito_grande' then 15 when 'colossal' then 30 when 'imovel' then 14 else 9 end;
$function$;

UPDATE public.itens SET porte = 'unico' WHERE slug = 'cinto_acessorios';
