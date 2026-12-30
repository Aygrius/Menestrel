-- 30/12/2026 — Pessoas do Livro dos Reinos, segunda leitura: Portis (p. 86–95).
INSERT INTO public.npcs (slug, nome, raca, profissao, deus, idade, reino, origem, cidade, familia, status, descricao, rumores, compartilhado) VALUES
($t$calporti$t$, $t$Calporti$t$, NULL, $t$Mago, o maior da história de Runa$t$, NULL, NULL, $t$novo-reino-h24-38047d95$t$, NULL, $t$runa$t$, NULL, $t$Morto$t$, $t$Calporti foi o maior mago de toda a história do povo de Runa. Quando a disputa pelo poder que se seguiu ao fim da Unificação deu origem a um reino novo, este recebeu o nome de Portis em sua homenagem.$t$, NULL, false),
($t$salius_pontim$t$, $t$Salius Pontim$t$, $t$Humano$t$, $t$Mago, idealizador da Magocracia e primeiro Senador-Primas$t$, NULL, NULL, $t$novo-reino-h24-38047d95$t$, NULL, $t$runa$t$, NULL, NULL, $t$Salius Pontim, mago humano, idealizou a Magocracia de Portis, instituída em sua pessoa em 1468 D.C. Dava atenção especial às pesquisas mágicas, costume que seu sucessor, o elfo dourado Iênim Calaudra, conservou. A escola regida por Iênim leva o nome de Salius.$t$, NULL, false),
($t$duque_de_maginor$t$, $t$O Duque de Maginor$t$, $t$Humano$t$, $t$Duque, senhor de Maginor$t$, NULL, NULL, $t$novo-reino-h24-38047d95$t$, NULL, $t$maginor$t$, $t$Tio de Apolom de Maginor$t$, $t$Morto na revolta dos magos$t$, $t$O Duque de Maginor, cujo nome o livro não guarda, era o senhor da cidade quando ela valia mais que a própria capital e servia de ponto de encontro dos senhores feudais. Morreu durante a revolta que levou os magos ao poder, e seus parentes fugiram.
Maginor, que vivia toda sob seu mando, ficou com a maior sensação de abandono do reino.$t$, NULL, false)
ON CONFLICT (slug) DO NOTHING;
UPDATE public.npcs SET idade = $t$Centenário$t$ WHERE slug = $t$ienim_calaudra$t$ AND idade IS NULL;
UPDATE public.npcs SET idade = $t$Mais de 50$t$ WHERE slug = $t$melvim$t$ AND idade IS NULL;
UPDATE public.npcs SET idade = $t$Jovem$t$ WHERE slug = $t$fanzeres_ipom$t$ AND idade IS NULL;
