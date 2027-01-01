-- 01/01/2027, usuário: 'Remova esse "novo reino". Apague azanti sem cidades.'
-- Duas fichas de reino sem nada apontando para elas (nenhuma cidade, local,
-- pessoa, personagem ou história): o rascunho "Novo reino" e a Azanti gêmea
-- (azanti-837060), cujo texto já tinha sido copiado para a Azanti que tem as
-- cidades (novo-reino-h24-f4ecad3b). Já aplicado no banco.
DELETE FROM public.reinos
WHERE slug IN ('novo-reino', 'azanti-837060')
  AND NOT EXISTS (SELECT 1 FROM public.cidades c WHERE c.reino = reinos.slug)
  AND NOT EXISTS (SELECT 1 FROM public.locais l WHERE l.reino = reinos.slug);
