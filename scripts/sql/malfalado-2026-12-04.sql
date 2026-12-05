-- "Mude o nome da condição 'Má Fama' para 'Malfalado'" (usuário, 04/12/2026).
-- O nome mora no código; no banco só um efeito de item escrevia o nome antigo.
-- O leitor de efeitos (inventario-helpers) continua aceitando "Má Fama".
update itens set efeito_negativo = replace(efeito_negativo, 'Má Fama', 'Malfalado')
 where slug = 'banquete_profano' and efeito_negativo like '%Má Fama%';
