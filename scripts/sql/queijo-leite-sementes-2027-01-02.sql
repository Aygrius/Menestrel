-- 02/01/2027, usuário: "Crie item e imagem: queijo, leite, farinha, trigo, uva, sementes."
-- Farinha, Trigo e Uva já existem desde 30/12/2026 (cadeia-de-fabricacao), com pintura.
-- Entram Queijo, Leite e Sementes, no mesmo molde: material comum, sem efeito e sem receita.
insert into public.itens (slug, nome, grupo, ocupa, tipo, valor_latao, origem, icone, magico, descricao) values
 ('queijo', 'Queijo', 'Consumíveis', 0.5, 'S', 4, 'Comum', 'ti-cheese', false, 'O queijo é a massa do leite coalhado, prensada e curada em roda de casca dura.'),
 ('leite', 'Leite', 'Consumíveis', 0.2, 'S', 2, 'Comum', 'ti-milk', false, 'O leite é o líquido branco e gordo ordenhado de vacas, cabras e ovelhas, que se bebe fresco ou se coalha em queijo.'),
 ('sementes', 'Sementes', 'Consumíveis', 0.2, 'S', 1, 'Comum', 'ti-seedling', false, 'As sementes são grãos secos guardados da colheita, que lançados à terra lavrada dão a lavoura seguinte.')
on conflict (slug) do nothing;
