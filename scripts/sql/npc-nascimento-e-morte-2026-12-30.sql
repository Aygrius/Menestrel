-- 30/12/2026 — Pedido do usuário: "Altere o campo 'idade' das pessoas para
-- 'Data de Nascimento' e inclua 'Data da Morte'."
--
-- Duas colunas de texto novas em npcs: `nascimento` e `morte` (texto porque o
-- livro quase sempre dá só o ano). A coluna `idade` FICA no banco, fora da
-- tela: guarda o que não vira data ("Velho", "Meia-idade", "Mais de 500").
-- 1. colunas; 2. as listagens devolvem e o salvar grava os dois campos;
-- 3. o que já havia: idade em número vira ano de nascimento (o presente do
--    livro é 1500 D.C.), e o ano do Status "Morto em ..." vira a morte;
-- 4. a pessoa do personagem leva a data de nascimento da ficha.

ALTER TABLE public.npcs ADD COLUMN IF NOT EXISTS nascimento text;
ALTER TABLE public.npcs ADD COLUMN IF NOT EXISTS morte text;

DO $$
DECLARE r record; d text; n text;
BEGIN
  FOR r IN SELECT p.oid, p.proname FROM pg_proc p
           WHERE p.pronamespace = 'public'::regnamespace
             AND p.proname IN ('listar_catalogo_global', 'listar_lore_historia', 'listar_diario_lore', 'listar_diario_disponivel')
  LOOP
    d := pg_get_functiondef(r.oid);
    IF d LIKE '%''nascimento''%' THEN CONTINUE; END IF;
    n := replace(d, '''idade'', idade,', '''idade'', idade, ''nascimento'', nascimento, ''morte'', morte,');
    n := replace(n, '''idade'', n.idade,', '''idade'', n.idade, ''nascimento'', n.nascimento, ''morte'', n.morte,');
    IF n = d THEN RAISE EXCEPTION 'sem ancora em %', r.proname; END IF;
    EXECUTE n;
  END LOOP;

  SELECT pg_get_functiondef(p.oid) INTO d FROM pg_proc p
   WHERE p.pronamespace = 'public'::regnamespace AND p.proname = 'salvar_lore_entrada';
  IF d NOT LIKE '%p_atributos ? ''nascimento''%' THEN
    n := regexp_replace(d, '(\n[ \t]*)(idade\s*=\s*CASE WHEN p_atributos \? ''idade''[^\n]*)',
      '\1\2\1nascimento = CASE WHEN p_atributos ? ''nascimento'' THEN NULLIF(p_atributos->>''nascimento'', '''') ELSE nascimento END,\1morte = CASE WHEN p_atributos ? ''morte'' THEN NULLIF(p_atributos->>''morte'', '''') ELSE morte END,', 'g');
    IF n = d THEN RAISE EXCEPTION 'sem ancora em salvar_lore_entrada'; END IF;
    EXECUTE n;
  END IF;
END $$;

-- 3. O que já havia.
UPDATE public.npcs SET nascimento = (1500 - idade::int) || ' D.C.'
  WHERE nascimento IS NULL AND personagem_id IS NULL AND idade ~ '^\d+$';
UPDATE public.npcs SET nascimento = ((regexp_match(idade, '^(\d+) em (\d+) D\.C\.$'))[2]::int - (regexp_match(idade, '^(\d+) em (\d+) D\.C\.$'))[1]::int) || ' D.C.'
  WHERE nascimento IS NULL AND idade ~ '^\d+ em \d+ D\.C\.$';
UPDATE public.npcs SET nascimento = 'Cerca de ' || ((regexp_match(idade, '^Cerca de (\d+) em (\d+) D\.C\.$'))[2]::int - (regexp_match(idade, '^Cerca de (\d+) em (\d+) D\.C\.$'))[1]::int) || ' D.C.'
  WHERE nascimento IS NULL AND idade ~ '^Cerca de \d+ em \d+ D\.C\.$';
UPDATE public.npcs SET nascimento = 'Cerca de ' || (1500 - (regexp_match(idade, '^Cerca de (\d+)$'))[1]::int) || ' D.C.'
  WHERE nascimento IS NULL AND idade ~ '^Cerca de \d+$';
UPDATE public.npcs SET nascimento = '290 D.C.' WHERE slug = 'sivom' AND nascimento IS NULL;
UPDATE public.npcs SET morte = (regexp_match(status, '\mem (\d{3,4})\M'))[1] || ' D.C.'
  WHERE morte IS NULL AND status ~* '^mort' AND status ~ '\mem \d{3,4}\M';

-- 4. A pessoa do personagem: a data de nascimento da ficha, por extenso.
CREATE OR REPLACE FUNCTION public.data_tagmar_por_extenso(d jsonb) RETURNS text
LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN d IS NULL OR NULLIF(d->>'ano', '') IS NULL THEN NULL
    WHEN (d->>'mes')::int = 13 THEN 'Dia de Cruine, ano ' || (d->>'ano')
    ELSE (d->>'dia') || ' de ' || (ARRAY['Mês do Conflito','Mês da Água','Mês da Paz','Mês da Semente','Mês do Ouro','Mês do Talento',
      'Mês da Paixão','Mês do Sangue','Mês da Sabedoria','Mês da Rosa','Mês da Vida','Mês da Justiça'])[(d->>'mes')::int] || ', ano ' || (d->>'ano')
  END;
$$;

CREATE OR REPLACE FUNCTION public.pessoa_do_personagem() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_nome text := btrim(coalesce(NEW.nome, '') || ' ' || coalesce(NEW.sobrenome, ''));
  v_prof text := concat_ws(', ', nullif(btrim(NEW.profissao), ''), nullif(btrim(NEW.especializacao), ''));
  v_nasc text := public.data_tagmar_por_extenso(NEW.data_nasc);
  v_reino text;
  v_cidade text;
BEGIN
  IF v_nome = '' THEN RETURN NEW; END IF;
  -- O inventário muda a toda hora: só segue se mudou algo que a pessoa mostra.
  IF TG_OP = 'UPDATE' AND NOT (
       NEW.nome IS DISTINCT FROM OLD.nome OR NEW.sobrenome IS DISTINCT FROM OLD.sobrenome
    OR NEW.raca IS DISTINCT FROM OLD.raca OR NEW.profissao IS DISTINCT FROM OLD.profissao
    OR NEW.especializacao IS DISTINCT FROM OLD.especializacao
    OR NEW.deus IS DISTINCT FROM OLD.deus OR NEW.reino IS DISTINCT FROM OLD.reino
    OR NEW.data_nasc IS DISTINCT FROM OLD.data_nasc OR NEW.foto_url IS DISTINCT FROM OLD.foto_url
    OR NEW.localizacao IS DISTINCT FROM OLD.localizacao) THEN
    RETURN NEW;
  END IF;
  SELECT slug INTO v_reino FROM public.reinos
    WHERE historia_id IS NULL AND lower(nome) = lower(btrim(NEW.reino)) LIMIT 1;
  SELECT slug INTO v_cidade FROM public.cidades
    WHERE historia_id IS NULL AND lower(nome) = lower(btrim(NEW.localizacao)) LIMIT 1;
  UPDATE public.npcs SET nome = v_nome, raca = NEW.raca, profissao = v_prof, deus = NEW.deus,
      reino = v_reino, nascimento = v_nasc, imagem = NEW.foto_url, cidade = v_cidade
    WHERE personagem_id = NEW.id;
  IF NOT FOUND THEN
    INSERT INTO public.npcs (slug, nome, raca, profissao, deus, reino, nascimento, imagem, cidade, personagem_id)
    VALUES ('pj-' || NEW.id, v_nome, NEW.raca, v_prof, NEW.deus, v_reino, v_nasc, NEW.foto_url, v_cidade, NEW.id)
    ON CONFLICT (slug) DO NOTHING;
  END IF;
  RETURN NEW;
END $$;

UPDATE public.npcs n SET nascimento = public.data_tagmar_por_extenso(p.data_nasc), idade = NULL
FROM public.personagens p WHERE n.personagem_id = p.id;
