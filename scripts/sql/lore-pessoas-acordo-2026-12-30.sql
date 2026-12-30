-- 30/12/2026 — Pessoas do Livro dos Reinos, segunda leitura: Acordo (p. 115–123).
INSERT INTO public.npcs (slug, nome, raca, profissao, deus, idade, reino, origem, cidade, familia, status, descricao, rumores, compartilhado) VALUES
($t$nemom_mordecai$t$, $t$Nemom Mordecai$t$, NULL, $t$Condenado pelo caso da Fera Negra$t$, NULL, NULL, $t$novo-reino-h24-f00c2479$t$, NULL, $t$nova-cidade-h24-5e36ad06$t$, NULL, $t$Executado$t$, $t$Nemom Mordecai foi o homem acusado dos crimes da Fera Negra, o único caso de todo o reino levado à Corte Suprema que terminou em pena de morte.
Seu corpo jaz no cemitério de Porto Áureo, apartado dos mortos comuns, numa cripta fechada que dois guardas vigiam dia e noite.$t$, $t$Corre que ele era só um pequeno comerciante, sem parte nos crimes, e que o mataram para que não falasse. A verdadeira Fera Negra seria um nobre ou grande comerciante, e as mortes recomeçaram em outra cidade.$t$, false)
ON CONFLICT (slug) DO NOTHING;
UPDATE public.npcs SET idade = $t$Meia-idade$t$ WHERE slug = $t$andreus_varengar$t$ AND idade IS NULL;
UPDATE public.npcs SET idade = $t$Muito mais velho que o rei humano$t$ WHERE slug = $t$tonadius_aldebrenas$t$ AND idade IS NULL;
UPDATE public.npcs SET idade = $t$Velho$t$ WHERE slug = $t$darmas_pedra_afiada$t$ AND idade IS NULL;
