-- ============================================================
-- habilidades.restricao — as restrições de armadura ditadas pelo usuário
-- ============================================================
-- 09/12/2026, usuário:
--   "Equilibrar, Escapar, Conduzir, Escalar, Montar, Prestidigitação, Furtar,
--    Sentidos, Sensitividade tem restrição de armadura pesada. (-7 colunas)
--    Furtividade, Correr, Nadar, Pular, tem restrição de armadura média e
--    pesada. (-5 colunas)"
--
-- A coluna guarda letras (L/M/P) e o N de "exige compra", que é outra regra
-- e se mantém (Nadar tem N). Antes: Equilibrar, Escapar e Furtar estavam com
-- "M, P"; Conduzir, Escalar, Montar, Prestidigitação, Sentidos, Sensitividade,
-- Correr e Pular, sem nada; Furtividade "M, P"; Nadar "M, P, N".
-- As colunas (-7/-5) não viram regra: o usuário decidiu em seguida que a
-- armadura pesada sobe dois graus e a média um (passosDaArmaduraNaHabilidade).
update public.habilidades set restricao = 'P'
 where key in ('equilibrar','escapar','conduzir','escalar','montar','prestidigitacao','furtar','sentidos','sensitividade');

update public.habilidades set restricao = 'M, P'
 where key in ('furtividade','correr','pular');

update public.habilidades set restricao = 'M, P, N'
 where key = 'nadar';
