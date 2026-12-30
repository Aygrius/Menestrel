-- 30/12/2026 — Pedido do usuário: "Todos os personagens criados por jogador,
-- devem ser incluídos no compêndio como pessoas."
--
-- Cada linha de `personagens` ganha UMA pessoa global em `npcs`, ligada por
-- `npcs.personagem_id`, e um gatilho a mantém em dia. Da ficha vêm só os
-- dados de apresentação: nome + sobrenome, raça, profissão (Classe Social),
-- deus, reino, idade, retrato e a cidade onde está. A especialização entra
-- junto da profissão ("Ladino, Guilda de Assassinos" — usuário, 30/12:
-- "Sim"). Caracterização, atributos e inventário NÃO vão — a pessoa global é vista
-- por todas as mesas. Descrição, rumores, família etc. ficam para o Mestre
-- escrever: o gatilho nunca toca neles.
-- Personagem apagado leva a pessoa junto (ON DELETE CASCADE).

ALTER TABLE public.npcs ADD COLUMN IF NOT EXISTS personagem_id bigint
  REFERENCES public.personagens(id) ON DELETE CASCADE;
CREATE UNIQUE INDEX IF NOT EXISTS npcs_personagem_id_uniq ON public.npcs (personagem_id) WHERE personagem_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.pessoa_do_personagem() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_nome text := btrim(coalesce(NEW.nome, '') || ' ' || coalesce(NEW.sobrenome, ''));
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
    OR NEW.idade IS DISTINCT FROM OLD.idade OR NEW.foto_url IS DISTINCT FROM OLD.foto_url
    OR NEW.localizacao IS DISTINCT FROM OLD.localizacao) THEN
    RETURN NEW;
  END IF;
  -- A ficha guarda o NOME do reino e do lugar; a pessoa guarda o slug.
  SELECT slug INTO v_reino FROM public.reinos
    WHERE historia_id IS NULL AND lower(nome) = lower(btrim(NEW.reino)) LIMIT 1;
  SELECT slug INTO v_cidade FROM public.cidades
    WHERE historia_id IS NULL AND lower(nome) = lower(btrim(NEW.localizacao)) LIMIT 1;

  UPDATE public.npcs SET nome = v_nome, raca = NEW.raca, profissao = concat_ws(', ', nullif(btrim(NEW.profissao), ''), nullif(btrim(NEW.especializacao), '')), deus = NEW.deus,
      reino = v_reino, idade = NEW.idade::text, imagem = NEW.foto_url, cidade = v_cidade
    WHERE personagem_id = NEW.id;
  IF NOT FOUND THEN
    INSERT INTO public.npcs (slug, nome, raca, profissao, deus, reino, idade, imagem, cidade, personagem_id)
    VALUES ('pj-' || NEW.id, v_nome, NEW.raca, concat_ws(', ', nullif(btrim(NEW.profissao), ''), nullif(btrim(NEW.especializacao), '')), NEW.deus, v_reino, NEW.idade::text, NEW.foto_url, v_cidade, NEW.id)
    ON CONFLICT (slug) DO NOTHING;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS personagens_pessoa_no_compendio ON public.personagens;
CREATE TRIGGER personagens_pessoa_no_compendio AFTER INSERT OR UPDATE ON public.personagens
  FOR EACH ROW EXECUTE FUNCTION public.pessoa_do_personagem();

-- Os que já existem.
INSERT INTO public.npcs (slug, nome, raca, profissao, deus, reino, idade, imagem, cidade, personagem_id)
SELECT 'pj-' || p.id, btrim(coalesce(p.nome, '') || ' ' || coalesce(p.sobrenome, '')), p.raca, concat_ws(', ', nullif(btrim(p.profissao), ''), nullif(btrim(p.especializacao), '')), p.deus,
  (SELECT r.slug FROM public.reinos r WHERE r.historia_id IS NULL AND lower(r.nome) = lower(btrim(p.reino)) LIMIT 1),
  p.idade::text, p.foto_url,
  (SELECT c.slug FROM public.cidades c WHERE c.historia_id IS NULL AND lower(c.nome) = lower(btrim(p.localizacao)) LIMIT 1),
  p.id
FROM public.personagens p
WHERE btrim(coalesce(p.nome, '')) <> '' AND NOT EXISTS (SELECT 1 FROM public.npcs n WHERE n.personagem_id = p.id)
ON CONFLICT (slug) DO NOTHING;

-- Quem já tinha a pessoa criada só com a profissão.
UPDATE public.npcs n SET profissao = concat_ws(', ', nullif(btrim(p.profissao), ''), nullif(btrim(p.especializacao), ''))
FROM public.personagens p WHERE n.personagem_id = p.id;
