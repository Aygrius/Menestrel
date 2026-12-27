-- 27/12/2026, usuário: "Os itens que possuem 9 slots, terão 8." e "Se houver
-- algum personagem com incompatibilidade com esses novos tamanhos, mova os
-- itens do personagem para outro compartimento."
-- 1) O porte 'grande' passa de 9 para 8 casas (o cliente conta igual:
--    PORTE_RECIPIENTE.grande, 01-core/inventario-helpers.jsx).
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
    when 'pequeno' then 3 when 'bolsa' then 4 when 'medio' then 6 when 'grande' then 8
    when 'muito_grande' then 15 when 'colossal' then 30 else 9 end;
$function$;

-- 2) Recipiente com mais itens do que casas: os mais leves que sobram saem
--    dele (perdem o containerId) e o gatilho _menestrel_inventario_guardar_soltos
--    os guarda em outro recipiente do personagem. Se não houver onde, o gatilho
--    recusa ('sem_recipiente') e nada muda. Na data: Aldren (3 itens), Galadar
--    (2) e Yuldrous (1).
WITH it AS (
  SELECT p.id pid, x.i, x.i ->> 'instanceId' iid, x.i ->> 'containerId' cid
  FROM public.personagens p, jsonb_array_elements(p.inventario -> 'itens') x(i)
  WHERE jsonb_typeof(p.inventario -> 'itens') = 'array'
), filhos AS (
  SELECT f.pid, f.iid, f.cid,
    public._menestrel_casas_do_porte(c.porte, c.armazena::numeric) casas,
    row_number() OVER (PARTITION BY f.pid, f.cid
      -- item anunciado na loja fica onde está: sem containerId ele não seria 'solto' e ficaria sem lugar
      ORDER BY (coalesce(f.i ->> 'anuncio_id', '') <> '') DESC, coalesce(fc.ocupa::numeric, 0) * greatest(1, coalesce((f.i ->> 'quantidade')::numeric, 1)) DESC, f.iid) pos
  FROM it f
  JOIN it pai ON pai.pid = f.pid AND pai.iid = f.cid
  JOIN public.itens c ON c.slug = pai.i ->> 'slug' AND coalesce(c.tipo, 'S') <> 'L'
  LEFT JOIN public.itens fc ON fc.slug = f.i ->> 'slug'
), sobra AS (
  SELECT pid, array_agg(iid) ids FROM filhos WHERE pos > casas GROUP BY pid
)
UPDATE public.personagens p
SET inventario = jsonb_set(p.inventario, '{itens}', (
  SELECT jsonb_agg(CASE WHEN x.i ->> 'instanceId' = ANY (s.ids) THEN x.i - 'containerId' ELSE x.i END ORDER BY x.ord)
  FROM jsonb_array_elements(p.inventario -> 'itens') WITH ORDINALITY x(i, ord)))
FROM sobra s WHERE s.pid = p.id;
