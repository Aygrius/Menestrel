-- QUEM CONHECE A CIDADE CONHECE O REINO (09/12/2026)
-- Usuário: "Se ele conhece a cidade Igara, ele conhece o reino de Eredra."
-- listar_diario_disponivel entregava só os reinos liberados um a um
-- (historias.reino_ids + lore_acesso_pj). Agora entrega também o reino de
-- cada cidade liberada ao personagem (cidades.reino = slug do reino; o nome
-- também casa, para linhas antigas).
--
-- O texto da função é reescrito a partir do que está no banco: só entra o
-- bloco abaixo, logo antes de montar as criaturas, quando as cidades do
-- personagem já estão em v_cidade_ids_ok.
DO $$
DECLARE
  v_def text;
  v_marca text := E'  SELECT COALESCE(jsonb_agg(to_jsonb(c)), ''[]''::jsonb) INTO criaturas';
  v_bloco text := E'  -- Quem conhece a cidade conhece o reino (09/12/2026).\n'
    || E'  SELECT COALESCE(array_agg(DISTINCT s), ''{}''::text[]) INTO v_reino_ids_ok FROM (\n'
    || E'    SELECT unnest(v_reino_ids_ok) AS s\n'
    || E'    UNION\n'
    || E'    SELECT r.slug FROM public.cidades c JOIN public.reinos r ON r.slug = c.reino OR r.nome = c.reino\n'
    || E'    WHERE c.slug = ANY (v_cidade_ids_ok)\n'
    || E'  ) z;\n\n';
BEGIN
  v_def := pg_get_functiondef('public.listar_diario_disponivel(bigint)'::regprocedure);
  IF position('Quem conhece a cidade conhece o reino' IN v_def) > 0 THEN
    RETURN; -- já aplicado
  END IF;
  IF position(v_marca IN v_def) = 0 THEN
    RAISE EXCEPTION 'marca não encontrada em listar_diario_disponivel';
  END IF;
  v_def := replace(v_def, v_marca, v_bloco || v_marca);
  EXECUTE v_def;
END $$;
