-- 30/12/2026 — Pedido do usuário: "O nome é Ilenna, e não Princesa Ilenna.
-- Princesa é a classe social dela." / "Arrume todas as pessoas criadas de
-- forma errada." O título sai do NOME das pessoas globais e fica na Classe
-- Social (profissao); quando ela não o dizia, ele entra na frente.
-- Alcunhas ficam (", o Justo"), e também os nomes que SÃO a alcunha
-- (Rei do Crime, O Grã-Portentã, O Pena Negra, Velho de Liên, Grande Goura,
-- Madame Lúcia).
WITH t(titulo, palavra) AS (VALUES
  ('Barão-Capitão','barão-capitão'), ('Lorde-Prefeito','lorde-prefeito'), ('Grão-Duque','grão-duque'),
  ('Grande Mãe','grande mãe'), ('Sumo Sacerdotisa','sumo sacerdotisa'), ('Arcebispo','arcebispo'),
  ('Imperador','imperador'), ('Príncipe','príncipe'), ('Princesa','princesa'), ('Rainha','rainha'),
  ('Rei','rei'), ('Duque','duque'), ('Condessa','condessa'), ('Conde','conde'), ('Visconde','visconde'),
  ('Barão','barão'), ('Marquês','marquês'), ('Lorde','lorde'), ('Sir','cavaleir[oa]'), ('Prefeito','prefeito'),
  ('Capitão','capitão'), ('General','general'), ('Tenente','tenente'), ('Portentã','portentã')
), alvo AS (
  SELECT DISTINCT ON (n.slug) n.slug, t.titulo, t.palavra
  FROM public.npcs n JOIN t ON n.nome LIKE t.titulo || ' %'
  WHERE n.historia_id IS NULL AND n.slug <> 'rei_do_crime_de_muli'
  ORDER BY n.slug, length(t.titulo) DESC
)
UPDATE public.npcs n SET
  nome = CASE WHEN n.slug = 'euridi_de_pacri' THEN 'Euridi de Pacri' ELSE substr(n.nome, length(a.titulo) + 2) END,
  profissao = CASE
    WHEN n.profissao IS NULL OR n.profissao = '' THEN CASE WHEN a.titulo = 'Sir' THEN 'Cavaleiro' ELSE a.titulo END
    WHEN lower(n.profissao) ~ ('(^|[^[:alpha:]-])' || a.palavra || '($|[^[:alpha:]])') THEN n.profissao
    ELSE (CASE WHEN a.titulo = 'Sir' THEN 'Cavaleiro' ELSE a.titulo END) || ', ' || lower(left(n.profissao, 1)) || substr(n.profissao, 2)
  END
FROM alvo a WHERE n.slug = a.slug AND n.historia_id IS NULL
RETURNING n.nome, n.profissao;

-- A troca de caixa da regra acima rebaixou o título composto do Menelau.
UPDATE public.npcs SET profissao = 'Lorde, Oligarca-Regente de Estepe' WHERE slug = 'menelau' AND historia_id IS NULL;
