-- 30/11/2026 — usuário: "A resistência será sempre metade da absorção."
-- O motor já deriva (resistenciaDaPeca = ceil(absorção da peça / 2); criatura,
-- resistenciaDeCriatura); a coluna do catálogo acompanha, para a página do
-- item mostrar o mesmo número. Arredonda para cima: a peça de absorção 1
-- aguenta ao menos um golpe. (criaturas não tem coluna de resistência.)
update public.itens
   set resistencia = ceil(absorcao / 2.0)::smallint
 where grupo = 'Armaduras' and absorcao is not null
   and resistencia is distinct from ceil(absorcao / 2.0)::smallint;
