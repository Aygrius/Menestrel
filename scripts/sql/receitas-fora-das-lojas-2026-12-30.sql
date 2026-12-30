-- ============================================================================
-- AS "RECEITAS DE …" SAEM DAS LOJAS E DO CATÁLOGO (30/12/2026) — aplicado
-- ============================================================================
-- Usuário: "Apague os itens de receita que existem nas mesas e nas lojas." e,
-- em seguida, "Apague do catálogo também."
-- O sistema de receitas saiu do app no mesmo dia; o item "Receita de …"
-- (slug receita_*) ficou sem função.
--   1. historias.estoque_loja: 14 entradas em cada uma de duas mesas (13 e
--      24), na mesma loja global. A sincronia das lojas globais
--      (_menestrel_lojas_globais) é desligada nesta transação: as duas mesas
--      são limpas aqui, e o empurrão do gatilho batia na linha já em edição.
--   2. public.itens: 553 itens receita_*. Nenhum em inventário, anúncio,
--      criatura ou livro; nenhuma linha de public.receitas aponta para eles
--      (a tabela de receitas — materiais, teste, prazo — fica inteira: 579).
-- Cópias: backup_estoque_loja_2026_12_30 e backup_itens_receita_2026_12_30.
-- Não muda: personagens.receitas_aprendidas, receitas.aprende_com e a função
-- aprender_receita (sem uso no app).
-- ============================================================================
begin;
set local menestrel.sync_loja = 'on';

create table if not exists public.backup_estoque_loja_2026_12_30 as
  select id, estoque_loja, now() as copiado_em
    from public.historias where estoque_loja::text like '%"receita\_%';
alter table public.backup_estoque_loja_2026_12_30 enable row level security;

create table if not exists public.backup_itens_receita_2026_12_30 as
  select * from public.itens where slug like 'receita\_%';
alter table public.backup_itens_receita_2026_12_30 enable row level security;

update public.historias h
   set estoque_loja = jsonb_set(h.estoque_loja, '{comercios}', (
         select coalesce(jsonb_agg(
                  case when jsonb_typeof(c->'itens') = 'array'
                       then jsonb_set(c, '{itens}', coalesce((
                              select jsonb_agg(i order by ord)
                                from jsonb_array_elements(c->'itens') with ordinality t(i, ord)
                               where coalesce(i->>'slug', '') not like 'receita\_%'), '[]'::jsonb))
                       else c end
                  order by cord), '[]'::jsonb)
           from jsonb_array_elements(h.estoque_loja->'comercios') with ordinality u(c, cord)))
 where jsonb_typeof(h.estoque_loja) = 'object'
   and jsonb_typeof(h.estoque_loja->'comercios') = 'array'
   and h.estoque_loja::text like '%"receita\_%';

delete from public.itens where slug like 'receita\_%';

commit;
