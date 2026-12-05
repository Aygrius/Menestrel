-- ============================================================
-- TÉCNICAS — três textos que o motor já não segue (05/12/2026)
-- ============================================================
-- Da análise das técnicas de 05/12/2026 (usuário: "Faça uma análise das
-- magias e técnicas de combate […] Faça os ajustes necessários"). Só o
-- texto de exibição (`efeito`); nenhuma mecânica muda aqui.
--   · Remover Debilitação: a regra é a de 04/12 (solta com um resultado um
--     nível abaixo do de quem prendeu), e o texto ainda dizia "soma ao Escapar";
--   · Resistência à Dor: o texto citava "Sofrendo", condição extinta em 01/12;
--   · Carga de Quadrúpede: o texto dizia "Carga Selvagem".
-- Desfazer: backup.tecnicas_20261205.
-- ============================================================
create table if not exists backup.tecnicas_20261205 as select * from public.tecnicas;
update public.tecnicas set efeito = 'Preso, um teste de Remover Debilitação solta com um resultado um nível abaixo do de quem prendeu.' where key = 'remover_debilitacao';
update public.tecnicas set efeito = 'Ao cair a zero de energia física, você pode seguir lutando; seu total de Resistência à Dor é adicionado à resistência física por 5 rodadas.' where key = 'resistencia_a_dor';
update public.tecnicas set efeito = replace(efeito, 'Carga Selvagem', 'Carga de Quadrúpede') where key = 'carga_de_quadrupede' and efeito like '%Carga Selvagem%';
