-- ============================================================
-- Os objetos antigos das condições viram pintura de item (04/12/2026).
-- Usuário: "Use a antiga imagem 'vício' para cervejas. Use a antiga imagem
-- 'fome' para criar itens 'pão', 'pão élfico', 'pão orc'. Use a antiga
-- imagem 'sede' para 'água', 'água suja'. Use a antiga imagem 'doença' para
-- 'veneno' em geral."
-- Bases e pinturas: src/01-core/bases-item.jsx (cerveja, pao; agua e
-- agua_suja → agua; veneno → veneno).
-- ============================================================

update itens set base = 'cerveja' where slug = 'cerveja' and base = 'hidromel';
-- A Peçonha é veneno e estava sem base.
update itens set base = 'veneno' where slug = 'secrecao_blueta' and base is null;

-- Os três pães. Números provisórios, na régua da Ração (10 lt, 20 de Fome) e
-- da Refeição (5 lt, 25 de Fome): o Mestre ajusta no catálogo.
insert into itens (slug, nome, grupo, base, valor_latao, ocupa, tipo, origem, magico, efeito_positivo, efeito_negativo, descricao)
select * from (values
  ('pao', 'Pão', 'Consumíveis', 'pao', 2, 0.5, 'S', 'Comum', false,
   'Reduz 15 de Fome.', null,
   'Pão de trigo assado no forno de lenha, de casca dura e miolo macio.'),
  ('pao_elfico', 'Pão Élfico', 'Consumíveis', 'pao', 6, 0.5, 'S', 'Raro', false,
   'Reduz 25 de Fome e 5 de Doença.', null,
   'Pão leve de receita élfica, com mel e sementes, que se conserva fresco por dias.'),
  ('pao_orc', 'Pão Orc', 'Consumíveis', 'pao', 2, 0.5, 'S', 'Comum', false,
   'Reduz 20 de Fome.', 'Aumenta 3 de Doença.',
   'Pão escuro e pesado de centeio grosso, assado na brasa ao modo dos orcs.')
) v(slug, nome, grupo, base, valor_latao, ocupa, tipo, origem, magico, efeito_positivo, efeito_negativo, descricao)
where not exists (select 1 from itens i where i.slug = v.slug);
