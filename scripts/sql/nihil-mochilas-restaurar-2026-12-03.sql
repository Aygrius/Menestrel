-- ============================================================
-- nihil-mochilas-restaurar-2026-12-03.sql — já aplicado
-- ============================================================
-- O gatilho "nenhum item solto" (nenhum-item-solto-2026-12-03.sql), na sua
-- primeira versão, SOMAVA uma mochila solta à pilha de outra mochila: a
-- instância sumia e o que estava dentro dela ficava sem dono. Foi o que
-- aconteceu com o Nihil (id 35): três mochilas viraram "mochila × 3" e o
-- conteúdo de duas — arco +5, punhal, 4 livros, capuz de seda, Coroa
-- Abaddorim e o Quadro Glaurung — ficou apontando para instâncias apagadas.
-- O gatilho foi corrigido (recipiente nunca empilha). Aqui:
--   · cópia do inventário de agora em backup_inventario_nihil_2026_12_03;
--   · a pilha volta a 1 mochila;
--   · as duas mochilas voltam com os ids originais (o backup de 28/11 os
--     confirma), VESTIDAS na região alforje — o alforge duplo, onde a pilha
--     estava, tem as 9 casas cheias, e a região alforje tem 2 lugares livres.
-- ============================================================

create table if not exists public.backup_inventario_nihil_2026_12_03 as
  select id, inventario, inventario_versao from public.personagens where id = 35;

update public.personagens p
   set inventario = jsonb_set(p.inventario, '{itens}', (
     select jsonb_agg(case when x->>'instanceId' = '1793318308136-846b89'
                           then jsonb_set(x, '{quantidade}', '1') else x end)
       from jsonb_array_elements(p.inventario->'itens') x
   ) || '[
     {"instanceId":"1793923929634-fv7y1k-2","slug":"mochila","quantidade":1,"equipado":false,"slot":null,"containerId":null,"observacao":null,"vestido":true,"vesteSlot":"alforje"},
     {"instanceId":"1793923929634-vdxwc3-1","slug":"mochila","quantidade":1,"equipado":false,"slot":null,"containerId":null,"observacao":null,"vestido":true,"vesteSlot":"alforje"}
   ]'::jsonb)
 where p.id = 35
   and not exists (select 1 from jsonb_array_elements(p.inventario->'itens') x where x->>'instanceId' = '1793923929634-fv7y1k-2');
