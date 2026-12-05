-- scripts/sql/livros-iniciais-retroativos-2026-12-04.sql
-- ============================================================
-- LIVRO INICIAL PARA QUEM NASCEU ANTES DA REGRA (04/12/2026).
--
-- Pedido do usuário: "Muitos personagens não receberam seus livros iniciais
-- de magia, técnica, etc, porque foram criados antes dessa regra. Você pode
-- conferir quem não recebeu e enviar para eles?"
--
-- O gatilho personagens_livro_inicial (livros-iniciais-2026-11-07.sql) só
-- age no INSERT. Este script dá o mesmo livro (mesma escolha: Sacerdote leva
-- o do deus) a quem não o tem no inventário. Vai solto, e o gatilho
-- _menestrel_inventario_guardar_soltos o guarda num recipiente com espaço;
-- se não houver, o banco recusa (sem_recipiente) e o personagem fica de fora,
-- com um NOTICE — os outros seguem, porque cada um vai num bloco próprio.
--
-- REVERTER: remover do inventário os itens com instanceId 'inicial-retro-%'.
-- ============================================================
DO $$
declare
  r record;
  v_inv jsonb;
begin
  for r in
    select p.id, p.nome, p.inventario,
      case when p.profissao = 'Sacerdote' then
             case when nullif(btrim(coalesce(p.deus, '')), '') is null then null
                  else 'livro_inicial_' || lower(btrim(p.deus)) end
           when p.profissao is not null then 'livro_inicial_' || lower(p.profissao)
      end as slug
    from public.personagens p
  loop
    continue when r.slug is null or not exists (select 1 from public.itens where slug = r.slug);
    v_inv := coalesce(r.inventario, '{"itens": [], "moedas": {"ouro": 0, "cobre": 0, "latao": 0, "prata": 0}}'::jsonb);
    if jsonb_typeof(v_inv->'itens') is distinct from 'array' then v_inv := jsonb_set(v_inv, '{itens}', '[]'::jsonb); end if;
    continue when exists (select 1 from jsonb_array_elements(v_inv->'itens') e where e->>'slug' = r.slug);

    begin
      update public.personagens
         set inventario = jsonb_set(v_inv, '{itens}', (v_inv->'itens') || jsonb_build_array(jsonb_build_object(
               'instanceId', 'inicial-retro-' || gen_random_uuid()::text, 'slug', r.slug, 'quantidade', 1,
               'equipado', false, 'slot', null, 'containerId', null, 'casa', 0, 'observacao', null)))
       where id = r.id;
      raise notice 'entregue: % (%) ← %', r.nome, r.id, r.slug;
    exception when others then
      raise notice 'RECUSADO: % (%) ← % — %', r.nome, r.id, r.slug, sqlerrm;
    end;
  end loop;
end $$;
