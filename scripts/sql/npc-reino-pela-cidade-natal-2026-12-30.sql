-- 30/12/2026 — usuário: "Nas pessoas já existentes do compêndio, arrume o
-- reino de acordo com a cidade natal escolhida."
-- A pessoa com cidade natal (npcs.origem) passa a ter o reino dessa cidade.
-- Cidade sem reino não mexe em nada. Conferido antes: 22 pessoas com cidade
-- natal, 2 divergentes — Faustus (Donatar: Calco -> Ludgrim) e Ivis Malder
-- (Marna: Calco -> Âmien). Ao aplicar entrou uma terceira, mudada entre a
-- conferência e a gravação: Veljanus Gracos (Balinor -> Ludgrim).
UPDATE npcs n
   SET reino = c.reino
  FROM cidades c
 WHERE c.slug = n.origem
   AND c.reino IS NOT NULL
   AND n.reino IS DISTINCT FROM c.reino
RETURNING n.slug, n.nome, n.origem, n.reino;
