-- 27/12/2026, usuário: "Aumente a capacidade da algibeira para 30, e a
-- algibeira grande para 75." Só o peso que aguentam (armazena); o porte
-- declarado (pequeno, 3 casas) fica como está. Antes: 2 e 4.
UPDATE itens SET armazena = 30 WHERE slug = 'algibeira';
UPDATE itens SET armazena = 75 WHERE slug = 'algibeira_grande';
