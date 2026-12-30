-- 30/12/2026 — Pessoas do Livro dos Reinos, segunda leitura: Abadom (p. 108–113).
-- Quem faltava entra; quem já existia só ganha o campo que estava vazio.
INSERT INTO public.npcs (slug, nome, raca, profissao, deus, idade, reino, origem, cidade, familia, status, descricao, rumores, compartilhado) VALUES
($t$prussel_dias_longos$t$, $t$Prussel Dias Longos$t$, $t$Elfo$t$, $t$Rastreador, desbravador do Pico de Prussel$t$, NULL, NULL, $t$abadom$t$, NULL, NULL, NULL, NULL, $t$Prussel Dias Longos foi um elfo rastreador, o primeiro a desbravar um dos maiores picos de Tagmar, talvez o maior de todos, na Cordilheira de Sotopor.
O pico recebeu seu nome. Hoje é o covil dos dragões mais mortais que se conhecem, e dali partiram os ataques que devastaram Abadom.$t$, NULL, false)
ON CONFLICT (slug) DO NOTHING;
UPDATE public.npcs SET cidade = $t$nova-cidade-h13-6f1e3104$t$ WHERE slug = $t$novo-npc-h13-85bd1d06$t$ AND cidade IS NULL;
UPDATE public.npcs SET cidade = $t$nova-cidade-h13-6f1e3104$t$ WHERE slug = $t$novo-npc-h13-cc6f7157$t$ AND cidade IS NULL;
UPDATE public.npcs SET rumores = $t$Dizem que a Lança do Trovão, que ele carrega, é uma das armas lendárias da Guarda da Lança de Tronum.$t$ WHERE slug = $t$novo-npc-h13-cc6f7157$t$ AND rumores IS NULL;
UPDATE public.npcs SET cidade = $t$anguinadar$t$ WHERE slug = $t$novo-npc-h13-601755a3$t$ AND cidade IS NULL;
UPDATE public.npcs SET cidade = $t$nova-cidade-h13-6b440441$t$ WHERE slug = $t$nurabissal$t$ AND cidade IS NULL;
