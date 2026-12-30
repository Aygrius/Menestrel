-- 30/12/2026 — Pedido do usuário: "Crie o nome das pessoas que não possuem
-- nome do livro. O certo é Duque Leonor de Azanti."
-- 1. Quem estava no banco só pelo cargo ganha nome (INVENTADO; o livro não dá).
--    O Grã-Portentã e o Rei do Crime ficam como estão: no livro, ninguém saber
--    quem são é o próprio fato.
UPDATE public.npcs SET nome = 'Arcebispo Valdério Montarco',
  descricao = replace(descricao, ' O livro não lhe dá nome.', '')
  WHERE slug = 'arcebispo_de_mutina' AND historia_id IS NULL;
UPDATE public.npcs SET nome = 'Duque Ostrem de Maginor',
  descricao = replace(replace(descricao, 'O Duque de Maginor, cujo nome o livro não guarda, era', 'Ostrem de Maginor era'), ', cujo nome o livro não guarda,', '')
  WHERE slug = 'duque_de_maginor' AND historia_id IS NULL;
UPDATE public.npcs SET nome = 'Barão Jovim de Mirval',
  descricao = replace(descricao, 'O Barão de Mirval é conhecido', 'Jovim, Barão de Mirval, é conhecido')
  WHERE slug = 'barao_de_mirval' AND historia_id IS NULL;
UPDATE public.npcs SET nome = 'Garim, o Velho',
  descricao = replace(descricao, '"O Velho" é o dono', 'Garim, a quem todos chamam "o Velho", é o dono')
  WHERE slug = 'o_velho_do_curtume' AND historia_id IS NULL;
UPDATE public.npcs SET familia = replace(familia, 'antigo Duque de Maginor', 'antigo Duque Ostrem de Maginor')
  WHERE slug = 'apolom_de_maginor' AND historia_id IS NULL;
UPDATE public.npcs SET familia = replace(familia, 'Tio de Apolom', 'Tio do Conde Apolom')
  WHERE slug = 'duque_de_maginor' AND historia_id IS NULL AND familia = 'Tio de Apolom de Maginor';

-- 2. Lenor -> Leonor em todo texto de pessoas, cidades, reinos e locais.
UPDATE public.npcs SET nome = 'Duque Leonor' WHERE slug = 'lenor' AND historia_id IS NULL;
DO $$
DECLARE r record; n bigint;
BEGIN
  FOR r IN
    SELECT table_name, column_name, data_type FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name IN ('npcs','cidades','reinos','locais')
      AND data_type IN ('text','character varying','jsonb')
      AND column_name NOT IN ('slug','id','reino','cidade','origem','capital','baseado_em','imagem')
  LOOP
    IF r.data_type = 'jsonb' THEN
      EXECUTE format('UPDATE public.%I SET %I = regexp_replace(%I::text, ''\mLenor\M'', ''Leonor'', ''g'')::jsonb WHERE %I::text ~ ''\mLenor\M''',
        r.table_name, r.column_name, r.column_name, r.column_name);
    ELSE
      EXECUTE format('UPDATE public.%I SET %I = regexp_replace(%I, ''\mLenor\M'', ''Leonor'', ''g'') WHERE %I ~ ''\mLenor\M''',
        r.table_name, r.column_name, r.column_name, r.column_name);
    END IF;
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n > 0 THEN RAISE NOTICE '% . %: % linha(s)', r.table_name, r.column_name, n; END IF;
  END LOOP;
END $$;
