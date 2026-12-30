-- 30/12/2026 — Pessoas do Livro dos Reinos, segunda leitura: Luna (p. 80–85).
INSERT INTO public.npcs (slug, nome, raca, profissao, deus, idade, reino, origem, cidade, familia, status, descricao, rumores, compartilhado) VALUES
($t$morgam_vlad$t$, $t$Morgam Vlad$t$, NULL, $t$Sábio, autor dos Estudos sobre os Filhos$t$, NULL, NULL, $t$novo-reino-h24-5a7b6194$t$, NULL, NULL, NULL, $t$Morto$t$, $t$Morgam Vlad foi o sábio que escreveu, para o príncipe Pelenil, a obra "Estudos sobre os Filhos", o primeiro estudo político do Mundo Conhecido. É por ela que Luna tem a fama de ter começado essa disciplina.$t$, NULL, false),
($t$pelenil$t$, $t$Príncipe Pelenil$t$, NULL, $t$Príncipe de Luna$t$, NULL, NULL, $t$novo-reino-h24-5a7b6194$t$, NULL, NULL, NULL, $t$Morto$t$, $t$Pelenil foi o príncipe para quem o sábio Morgam Vlad compôs os "Estudos sobre os Filhos", primeira obra de estudo político de que se tem notícia.$t$, NULL, false)
ON CONFLICT (slug) DO NOTHING;
UPDATE public.npcs SET cidade = $t$obrem$t$ WHERE slug = $t$stefam_maliarco$t$ AND cidade IS NULL;
UPDATE public.npcs SET status = $t$Paradeiro desconhecido$t$ WHERE slug = $t$stefam_maliarco$t$ AND status IS NULL;
UPDATE public.npcs SET idade = $t$Antigo$t$ WHERE slug = $t$asvante_nordolerim$t$ AND idade IS NULL;
UPDATE public.npcs SET idade = $t$Meia-idade$t$ WHERE slug = $t$marconde_travescar$t$ AND idade IS NULL;
UPDATE public.npcs SET status = $t$Paradeiro incerto$t$ WHERE slug = $t$marconde_travescar$t$ AND status IS NULL;
