-- tecnicas-alcance-duracao-dificuldade-2026-12-01.sql
--
-- Pedidos do usuário em 01/12/2026:
--   "Adicione também o campo 'Alcance' para técnicas. Sendo as opções:
--    Pessoal, 5 metros, 10 metros, 20 metros, 50 metros."
--   "Adicione também o campo 'Duração' para técnicas. Sendo as opções:
--    1 rodada, 2 rodadas, 3 rodadas, 4 rodadas, 5 rodadas."
--   "Adicione também o campo 'Dificuldade' para técnicas. Sendo as opções:
--    'Médio', 'Difícil', 'Muito Difícil', 'Absurdo'."
--
-- Texto, como alcance/duracao das magias; as listas fechadas moram no editor
-- (09-bestiario/catalogo-descritores.jsx). Vazio (null) = não informado.

alter table public.tecnicas add column if not exists alcance text;
alter table public.tecnicas add column if not exists duracao text;
alter table public.tecnicas add column if not exists dificuldade text;

-- Conferência:
-- select column_name, data_type from information_schema.columns
--  where table_schema = 'public' and table_name = 'tecnicas'
--    and column_name in ('alcance', 'duracao', 'dificuldade');
