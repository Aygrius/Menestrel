-- 01/01/2027, usuário: "Adicione a informação de habitat das criaturas. [...]
-- Trols e Dragões e outras criaturas também vivem em montanhas."
-- Os 12 dragões (tipo Dragão) estavam sem habitat: passam a ser da Montanha.
-- Trol, Dragoniano e os demais já tinham o habitat gravado.
update criaturas set habitat = 'Montanha' where tipo = 'Dragão' and habitat is null;
