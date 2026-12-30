-- 30/12/2026 — Pessoas do Livro dos Reinos, segunda leitura: Levânia (p. 19–25).
INSERT INTO public.npcs (slug, nome, raca, profissao, deus, idade, reino, origem, cidade, familia, status, descricao, rumores, compartilhado) VALUES
($t$alvim_maltarabi$t$, $t$Alvim Maltarabi$t$, $t$Humano$t$, $t$Guia do Deserto de Blirga$t$, NULL, NULL, $t$levania$t$, NULL, NULL, NULL, NULL, $t$Alvim Maltarabi é guia do Deserto de Blirga. É dele o dito de que viver na Levânia é viver sob as areias de um grande mistério, antigo e perigoso, e que por isso a vida ali nunca entedia.$t$, NULL, false)
ON CONFLICT (slug) DO NOTHING;
UPDATE public.npcs SET familia = $t$Pai de Ras'Zoul$t$ WHERE slug = $t$alevos$t$ AND familia IS NULL;
UPDATE public.npcs SET status = $t$Morto$t$ WHERE slug = $t$alevos$t$ AND status IS NULL;
UPDATE public.npcs SET familia = $t$Filho de Alevos$t$ WHERE slug = $t$ras_zoul$t$ AND familia IS NULL;
UPDATE public.npcs SET status = $t$Morto$t$ WHERE slug = $t$ras_zoul$t$ AND status IS NULL;
UPDATE public.npcs SET status = $t$Morto$t$ WHERE slug = $t$azaldim_iv$t$ AND status IS NULL;
UPDATE public.npcs SET familia = $t$Casado com Amenasim, a Linda, filha do líder de Rokor; pai de Angrim, desaparecido; sem herdeiros vivos$t$ WHERE slug = $t$moham$t$ AND familia IS NULL;
UPDATE public.npcs SET origem = $t$rokor$t$ WHERE slug = $t$amenasim$t$ AND origem IS NULL;
UPDATE public.npcs SET cidade = $t$sadom$t$ WHERE slug = $t$amenasim$t$ AND cidade IS NULL;
UPDATE public.npcs SET familia = $t$Filha do líder de Rokor; esposa do Grande Kaliaf Moham; mãe de Angrim$t$ WHERE slug = $t$amenasim$t$ AND familia IS NULL;
UPDATE public.npcs SET origem = $t$sadom$t$ WHERE slug = $t$angrim$t$ AND origem IS NULL;
UPDATE public.npcs SET familia = $t$Filho de Moham e de Amenasim, a Linda$t$ WHERE slug = $t$angrim$t$ AND familia IS NULL;
UPDATE public.npcs SET status = $t$Desaparecido$t$ WHERE slug = $t$angrim$t$ AND status IS NULL;
UPDATE public.npcs SET familia = $t$Pai de Baruk, Kaliaf de Sika$t$ WHERE slug = $t$barukar$t$ AND familia IS NULL;
UPDATE public.npcs SET status = $t$Morto$t$ WHERE slug = $t$barukar$t$ AND status IS NULL;
UPDATE public.npcs SET origem = $t$sika$t$ WHERE slug = $t$baruk$t$ AND origem IS NULL;
UPDATE public.npcs SET familia = $t$Filho de Barukar; casado com Meline Flor do Deserto, filha do líder de Beruni; sua irmã é casada com Jalil Abemerim; primo em segundo grau de Sarrimede Daruim$t$ WHERE slug = $t$baruk$t$ AND familia IS NULL;
UPDATE public.npcs SET origem = $t$beruni$t$ WHERE slug = $t$meline_flor_do_deserto$t$ AND origem IS NULL;
UPDATE public.npcs SET cidade = $t$sika$t$ WHERE slug = $t$meline_flor_do_deserto$t$ AND cidade IS NULL;
UPDATE public.npcs SET familia = $t$Filha do líder de Beruni; esposa do Kaliaf Baruk$t$ WHERE slug = $t$meline_flor_do_deserto$t$ AND familia IS NULL;
UPDATE public.npcs SET familia = $t$Casado com Lilandi Almiscaris, de Dameste$t$ WHERE slug = $t$olamar$t$ AND familia IS NULL;
UPDATE public.npcs SET origem = $t$dameste$t$ WHERE slug = $t$lilandi_almiscaris$t$ AND origem IS NULL;
UPDATE public.npcs SET familia = $t$Esposa do Kaliaf Olamar; irmã de um dos líderes de Dameste; o pai, já morto, descendia de um Grande Kaliaf$t$ WHERE slug = $t$lilandi_almiscaris$t$ AND familia IS NULL;
UPDATE public.npcs SET familia = $t$Casado com a irmã do Kaliaf Baruk$t$ WHERE slug = $t$jalil_abemerim$t$ AND familia IS NULL;
UPDATE public.npcs SET familia = $t$Primo em segundo grau do Kaliaf Baruk$t$ WHERE slug = $t$sarrimede_daruim$t$ AND familia IS NULL;
