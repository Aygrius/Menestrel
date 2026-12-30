-- 30/12/2026 — Pessoas do Livro dos Reinos, segunda leitura: Eredra (p. 33–39).
INSERT INTO public.npcs (slug, nome, raca, profissao, deus, idade, reino, origem, cidade, familia, status, descricao, rumores, compartilhado) VALUES
($t$rotario_sumo_sacerdote$t$, $t$Rotario, o Sumo Sacerdote$t$, $t$Humano$t$, $t$Sumo Sacerdote de Sevides, fundador da resistência$t$, $t$Sevides$t$, NULL, $t$eredra$t$, NULL, $t$efrim$t$, NULL, $t$Morto$t$, $t$Rotario era o Sumo Sacerdote de Sevides em 1157 D.C., quando Efrim caiu, depois de nove meses de resistência, diante dos clãs volins conduzidos pelos Bankdis da Levânia e por monstros de todo tipo.
Escapou da cidade com a ajuda de um grupo de aventureiros e organizou a resistência que tanto trabalho daria aos Bankdis e aos volins. Ela sobreviveu duzentos e quarenta e quatro anos na clandestinidade.$t$, NULL, false),
($t$gra_portenta$t$, $t$O Grã-Portentã$t$, NULL, $t$Chefe volim que une clãs no extremo sul das Terras Selvagens$t$, NULL, NULL, $t$eredra$t$, NULL, NULL, NULL, $t$Identidade desconhecida$t$, $t$Das Terras Selvagens chega a notícia de um poderoso Portentã do extremo sul que vem unindo vários clãs volins e os conduz cada vez mais para o norte. Ninguém sabe quem é nem a que clã pertence. Chamam-no Grã-Portentã, título que até então não existia.
Se ele atacar as muralhas de Goguistá, haverá guerra.$t$, $t$Dizem que é um mago poderoso saído da cidade de Brual. É pouco provável: não se conhecem magos volins poderosos.$t$, false)
ON CONFLICT (slug) DO NOTHING;
UPDATE public.npcs SET familia = $t$Bisavô de Veinor Dente Negro$t$ WHERE slug = $t$goguista$t$ AND familia IS NULL;
UPDATE public.npcs SET status = $t$Morto$t$ WHERE slug = $t$goguista$t$ AND status IS NULL;
UPDATE public.npcs SET familia = $t$Bisneto de Goguistá; prepara o filho mais velho para sucedê-lo$t$ WHERE slug = $t$veinor_dente_negro$t$ AND familia IS NULL;
UPDATE public.npcs SET status = $t$Morto$t$ WHERE slug = $t$agidulfo$t$ AND status IS NULL;
UPDATE public.npcs SET status = $t$Morta$t$ WHERE slug = $t$teodolinda$t$ AND status IS NULL;
UPDATE public.npcs SET status = $t$Morto$t$ WHERE slug = $t$rupelte$t$ AND status IS NULL;
