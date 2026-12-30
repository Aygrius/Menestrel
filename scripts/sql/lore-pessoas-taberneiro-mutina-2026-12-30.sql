-- 30/12/2026 — O dono da taberna Caneco de Carvalho, de Mutina (Livro dos
-- Reinos, Filanti). O livro não lhe dá nome: "Bertolo Quartilho" é invenção
-- (pedido do usuário: "Crie o dono da taberna e dê nome para ele").
INSERT INTO public.npcs (slug, nome, profissao, reino, cidade, descricao, rumores) VALUES ($t$bertolo_quartilho$t$, $t$Bertolo Quartilho$t$, $t$Taberneiro, dono da antiga Caneco de Carvalho$t$, $t$novo-reino-h24-d5e5e848$t$, $t$mutina$t$, $t$Bertolo Quartilho era o dono da Caneco de Carvalho, taberna de Mutina. Serviu ao sábio Alarco Manhão Sul uma cerveja envenenada, no mais terrível dos doze atentados que o sábio sofreu desde que deu abrigo a um foragido da Guilda do Metro.
A briga que se seguiu pôs a taberna abaixo até as fundações e deixou quatorze mortos.$t$, $t$Em Mutina dá-se por certo que agiu a mando de Sobrao Larda e da Guilda do Metro. Ninguém sabe dizer se está entre os quatorze mortos.$t$) ON CONFLICT (slug) DO NOTHING;
