-- 30/12/2026 — Pessoas do Livro dos Reinos, segunda leitura: Ludgrim (p. 26–32). O capítulo não traz pessoa nova; só campos.
UPDATE public.npcs SET familia = $t$Pai do rei Darniar$t$ WHERE slug = $t$eredil$t$ AND familia IS NULL;
UPDATE public.npcs SET status = $t$Morto$t$ WHERE slug = $t$eredil$t$ AND status IS NULL;
UPDATE public.npcs SET familia = $t$Filho de Eredil, o primeiro rei de Ludgrim$t$ WHERE slug = $t$darniar$t$ AND familia IS NULL;
UPDATE public.npcs SET status = $t$Morto em 1114 D.C., por uma flecha envenenada$t$ WHERE slug = $t$donatar$t$ AND status IS NULL;
UPDATE public.npcs SET status = $t$Morto em 1114 D.C.$t$ WHERE slug = $t$druai_rir$t$ AND status IS NULL;
UPDATE public.npcs SET familia = $t$Tem uma filha, que definha de um mal sem explicação$t$ WHERE slug = $t$barao_randal$t$ AND familia IS NULL;
