-- 01/01/2027 — usuário: 'O campo "mágico" não precisa existir, uma vez que temos o
-- campo "origem"'; mostrados os 279 itens mágicos de outra origem (todos carregam
-- uma magia) e os 23 de origem Mágico sem a marca: "Seguimos sua recomendação."
-- Regra: mágico = origem Mágico OU carrega uma magia (catalogoEhMagico, 01-core).
-- Conferido antes: só 23 linhas mudam (false -> true); nenhuma vai de true a false.
UPDATE public.itens
   SET magico = (origem = 'Mágico' OR nullif(btrim(magia), '') IS NOT NULL)
 WHERE magico IS DISTINCT FROM (origem = 'Mágico' OR nullif(btrim(magia), '') IS NOT NULL);
