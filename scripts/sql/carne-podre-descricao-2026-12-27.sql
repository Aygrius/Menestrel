-- Carne Podre: qualquer carne que apodreceu (27/12/2026).
-- Usuário: "Altere o texto, ela pode ser qualquer carne podre, inclusive
-- arrancada de um morto."
-- Antes: "A carne podre é carne arrancada de um morto que já andava; não se
-- come, mas serve de isca, de reagente e de prova de que a coisa existiu."
update public.itens
   set descricao = $t$A carne podre é carne que passou do tempo, seja a caça esquecida no alforje, seja a arrancada de um morto que já andava; não se come, mas serve de isca e de reagente.$t$
 where slug = 'carne_podre';
