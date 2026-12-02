-- "Dano base" vira "Valor base", com sinal (02/12/2026, usuário: "este campo
-- poderá ser positivo ou negativo. Para englobar magia de cura"; perguntado,
-- "Negativo = dano"). Como nas condições: −16 é dano (roxo), +16 é cura
-- (verde). A coluna segue dano_base; o dano já gravado vira negativo.
update public.magias set dano_base = -dano_base where dano_base > 0;
