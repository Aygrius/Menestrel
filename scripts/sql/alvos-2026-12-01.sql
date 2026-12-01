-- alvos-2026-12-01.sql
--
-- Pedido do usuário em 01/12/2026: "Adicione um campo 'Alvo' nas técnicas,
-- magias, habilidades, para dizer até quantos alvos podem ser afetados."
--
-- Uma coluna por tabela: o número máximo de alvos. Vazio (null) = não
-- informado — as linhas que já existem ficam assim, e a tela não mostra nada.

alter table public.magias      add column if not exists alvos smallint check (alvos >= 1);
alter table public.tecnicas    add column if not exists alvos smallint check (alvos >= 1);
alter table public.habilidades add column if not exists alvos smallint check (alvos >= 1);

-- Conferência:
-- select table_name, column_name, data_type from information_schema.columns
--  where table_schema = 'public' and column_name = 'alvos'
--    and table_name in ('magias', 'tecnicas', 'habilidades');
