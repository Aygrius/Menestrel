-- SEM HISTÓRIA PAUSADA (02/12/2026)
-- Usuário: "Remova status de história pausada, não teremos essa funcionalidade mais."
-- O código não lê mais historias.pausada (11-ficha, 06-historias, 10-shell). A
-- coluna fica, mas nenhuma mesa pode continuar travada: todas voltam a false.
-- Conferido antes: 1 de 3 histórias estava pausada.
update public.historias set pausada = false where pausada;
