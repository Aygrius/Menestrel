-- 28/12/2026, usuário: "O tamanho das algibeiras ficaram errados, ao invés de
-- 75 é 7.5, a menor também precisa de revisão." O pedido de 27/12 (30 e 75)
-- era em MOEDAS; cada moeda ocupa 0,1, então a capacidade (armazena) é 3 e
-- 7,5. Antes: 30 e 75. Conferido antes: a algibeira mais cheia leva 2,2 e a
-- grande mais cheia 5,7 — ninguém passa do teto novo.
UPDATE itens SET armazena = 3   WHERE slug = 'algibeira';
UPDATE itens SET armazena = 7.5 WHERE slug = 'algibeira_grande';
