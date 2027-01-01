-- 01/01/2027 — usuário: 'No campo de editar cidade/reino, una o conteúdo de
-- "fundação, história, cultura", remova o campo "pessoas" [...]. "Rumores" permanece.'
-- Fundação + História (descricao) + Cultura viram um texto só, na coluna descricao,
-- nessa ordem, separados por uma linha em branco. Conferido antes: fundação em 1
-- reino e 2 cidades, cultura em 12 reinos e 36 cidades; a coluna pessoas das
-- cidades está vazia em todas. As colunas fundacao e cultura ficam, zeradas.
-- Cópia do estado anterior nas duas tabelas backup_*_2027_01_01.
CREATE TABLE IF NOT EXISTS public.backup_reinos_historia_2027_01_01 AS
  SELECT slug, historia_id, descricao, fundacao, cultura FROM public.reinos;
CREATE TABLE IF NOT EXISTS public.backup_cidades_historia_2027_01_01 AS
  SELECT slug, historia_id, descricao, fundacao, cultura FROM public.cidades;
ALTER TABLE public.backup_reinos_historia_2027_01_01 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.backup_cidades_historia_2027_01_01 ENABLE ROW LEVEL SECURITY;

UPDATE public.reinos SET
  descricao = concat_ws(E'\n\n', nullif(btrim(fundacao), ''), nullif(btrim(descricao), ''), nullif(btrim(cultura), '')),
  fundacao = NULL, cultura = NULL
WHERE nullif(btrim(fundacao), '') IS NOT NULL OR nullif(btrim(cultura), '') IS NOT NULL;
UPDATE public.cidades SET
  descricao = concat_ws(E'\n\n', nullif(btrim(fundacao), ''), nullif(btrim(descricao), ''), nullif(btrim(cultura), '')),
  fundacao = NULL, cultura = NULL
WHERE nullif(btrim(fundacao), '') IS NOT NULL OR nullif(btrim(cultura), '') IS NOT NULL;
