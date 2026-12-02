-- O CAMPO QUE A MAGIA AFETA (02/12/2026)
-- Usuário: "Eu preciso de um novo campo em magia, entre 'valor base' e 'área'
-- para dizer qual campo aquela magia vai afetar, energia física, energia
-- heroica, velocidade, etc. [...] Atualmente eu não consigo dizer que uma
-- magia Curas Físicas 3 é melhor que Curas Físicas 1".
--
-- 1. magias.afeta: uma das nove condições. O Valor base + Multiplicador
--    (por nível da lista 1, 3, 5, 7, 9) vai para ele.
-- 2. As 28 magias Diretas com Valor base ganham afeta = energia_fisica — é o
--    que o motor já fazia sem dizer.
-- 3. Curas Físicas, Heroicas e Espirituais deixam a condição fixa e passam a
--    Valor base + Multiplicador 4 + Afeta (conferido com os textos dos cinco
--    níveis: 4/8/12/16/20, 8/12/16/20/24 e 20/24/28/32/36).
-- Curas Naturais fica como está (EH no nível 1, EF + EH no 3: não cabe num campo só).

alter table public.magias add column if not exists afeta text;

alter table public.magias drop constraint if exists magias_afeta_chk;
alter table public.magias add constraint magias_afeta_chk check (
  afeta is null or afeta = any (array[
    'velocidade','ataque','defesa','energia_fisica','energia_heroica',
    'karma','acao','dano','atencao'
  ]::text[])
);

update public.magias set afeta = 'energia_fisica'
 where dano_base is not null and afeta is null;

update public.magias set dano_base = 4,  multiplicador = 4, afeta = 'energia_fisica',  condicoes = null
 where nome = 'Curas Físicas';
update public.magias set dano_base = 8,  multiplicador = 4, afeta = 'energia_heroica', condicoes = null
 where nome = 'Curas Heroicas';
update public.magias set dano_base = 20, multiplicador = 4, afeta = 'energia_heroica', condicoes = null
 where nome = 'Curas Espirituais';
