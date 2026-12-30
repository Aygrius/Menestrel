-- 30/12/2026 — Verdigius Avios tem slug vazio, e o aplicador de lore acha a
-- ficha pelo slug. Campos do Livro dos Reinos (p. 43 e 51), só onde está vazio.
UPDATE public.npcs SET idade = 'Cerca de 40 em 1494 D.C.' WHERE slug = '' AND nome = 'Verdigius Avios' AND idade IS NULL;
UPDATE public.npcs SET rumores = 'O capitão Endus Hafild, protegido de Idor, já cobiça o seu posto. Na trama atribuída a Idor Maximus, porém, Verdigius seria cúmplice e ficaria com o comando máximo das tropas, um título de Visconde e as terras do norte.' WHERE slug = '' AND nome = 'Verdigius Avios' AND rumores IS NULL;
