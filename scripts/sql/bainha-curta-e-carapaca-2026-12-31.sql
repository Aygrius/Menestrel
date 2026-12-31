-- 31/12/2026, usuário: "A bainha pequena e bainha curta são a mesma coisa."
-- A Bainha Curta passa a guardar adaga, faca ou punhal (3 de espaço) e abre 1 casa.
update itens set armazena = 3, porte = 'unico', atualizado_em = now(),
  descricao = 'A bainha curta é um estojo curto de couro, com boca e ponteira de latão, preso ao cinto, que guarda uma adaga, uma faca ou um punhal.'
where slug = 'bainha';
-- A Carapaça dos Braços usava a pintura da Manopla (peça de mão); passa à do Avambraço.
update itens set arte = 'bracos-medio', atualizado_em = now() where slug = 'carapaca_bracos';
-- 31/12/2026: duplicata da Bainha Curta, apagada com o sim do usuário.
delete from itens where slug = 'bainha_pequena';
