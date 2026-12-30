-- 30/12/2026 — Pessoas do Livro dos Reinos, segunda leitura: Plana (p. 124–130).
INSERT INTO public.npcs (slug, nome, raca, profissao, deus, idade, reino, origem, cidade, familia, status, descricao, rumores, compartilhado) VALUES
($t$azaias_i$t$, $t$Rei Azaias I$t$, $t$Humano$t$, $t$Primeiro soberano de Plana$t$, NULL, NULL, $t$novo-reino-h24-e74de213$t$, NULL, $t$aradelis$t$, NULL, $t$Morto$t$, $t$Azaias I foi o primeiro soberano de Plana, posto no trono logo depois da fundação do reino por gente que se dizia nobre e vinha de outras terras, estabelecida em Aradelis.
A monarquia durou pouco. O rei e sua nobreza se metiam no comércio e cobravam impostos altos demais para se sustentar, e os grandes comerciantes depuseram a coroa e se puseram no lugar dela.$t$, NULL, false)
ON CONFLICT (slug) DO NOTHING;
