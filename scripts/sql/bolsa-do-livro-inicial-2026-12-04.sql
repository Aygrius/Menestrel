-- scripts/sql/bolsa-do-livro-inicial-2026-12-04.sql
-- ============================================================
-- A BOLSA QUE GUARDA O LIVRO INICIAL (04/12/2026).
--
-- Pedido do usuário: "Junto com os livros, cada personagem deve receber uma
-- bolsa capaz de guardar seus livros iniciais. Os que já tem bolsa, não
-- precisa dar outra."
--
-- O que este script faz:
--   1. _menestrel_livro_inicial (gatilho do INSERT): além do livro, o
--      personagem nasce com uma Bolsa (slug 'bolsa', guarda 10) e o livro vai
--      DENTRO dela. Se o inventário de criação já traz uma bolsa, o livro vai
--      nela e nenhuma outra é dada.
--   2. Retroativo: quem não tem bolsa ganha uma; o livro inicial que o
--      personagem tem (solto ou em outro recipiente) passa para a bolsa.
--      Quem já tem bolsa não ganha outra — o livro vai para a dele.
--      Cada personagem num bloco próprio: uma recusa do banco não derruba os
--      outros (fica um NOTICE).
--
-- A bolsa fica solta no inventário, como todo recipiente sem transporte
-- (regra de 03/12/2026 em _menestrel_inventario_guardar_soltos).
--
-- REVERTER o gatilho: rodar de novo a função de livros-iniciais-2026-11-07.sql.
-- REVERTER o retroativo: remover os itens com instanceId 'bolsa-inicial-%'
-- e devolver o livro ao recipiente anterior (não guardado aqui).
-- ============================================================
BEGIN;

CREATE OR REPLACE FUNCTION public._menestrel_livro_inicial()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public', 'pg_catalog'
AS $function$
declare
  v_slug  text;
  v_inv   jsonb;
  v_bolsa text;
begin
  v_slug := case
    when new.profissao = 'Sacerdote' then
      case when nullif(btrim(coalesce(new.deus, '')), '') is null then null
           else 'livro_inicial_' || lower(btrim(new.deus)) end
    when new.profissao is not null then 'livro_inicial_' || lower(new.profissao)
  end;
  if v_slug is null or not exists (select 1 from public.itens where slug = v_slug) then return new; end if;

  v_inv := coalesce(new.inventario, '{"itens": [], "moedas": {"ouro": 0, "cobre": 0, "latao": 0, "prata": 0}}'::jsonb);
  if jsonb_typeof(v_inv->'itens') is distinct from 'array' then v_inv := jsonb_set(v_inv, '{itens}', '[]'::jsonb); end if;
  if exists (select 1 from jsonb_array_elements(v_inv->'itens') e where e->>'slug' = v_slug) then return new; end if;

  -- A bolsa: a que já veio, ou uma nova.
  select e->>'instanceId' into v_bolsa
    from jsonb_array_elements(v_inv->'itens') e where e->>'slug' = 'bolsa' limit 1;
  if v_bolsa is null and exists (select 1 from public.itens where slug = 'bolsa') then
    v_bolsa := 'bolsa-inicial-' || gen_random_uuid()::text;
    v_inv := jsonb_set(v_inv, '{itens}', (v_inv->'itens') || jsonb_build_array(jsonb_build_object(
      'instanceId', v_bolsa, 'slug', 'bolsa', 'quantidade', 1,
      'equipado', false, 'slot', null, 'containerId', null, 'casa', 0, 'observacao', null)));
  end if;

  new.inventario := jsonb_set(v_inv, '{itens}', (v_inv->'itens') || jsonb_build_array(jsonb_build_object(
    'instanceId', 'inicial-' || gen_random_uuid()::text, 'slug', v_slug, 'quantidade', 1,
    'equipado', false, 'slot', null, 'containerId', v_bolsa, 'casa', 0, 'observacao', null)));
  return new;
end;
$function$;

DO $$
declare
  r record;
  v_itens jsonb;
  v_bolsa text;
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
    continue when r.inventario is null or jsonb_typeof(r.inventario->'itens') is distinct from 'array';
    v_itens := r.inventario->'itens';

    -- A bolsa: a que já tem, ou uma nova.
    select e->>'instanceId' into v_bolsa
      from jsonb_array_elements(v_itens) e where e->>'slug' = 'bolsa' limit 1;
    if v_bolsa is null then
      v_bolsa := 'bolsa-inicial-' || gen_random_uuid()::text;
      v_itens := v_itens || jsonb_build_array(jsonb_build_object(
        'instanceId', v_bolsa, 'slug', 'bolsa', 'quantidade', 1,
        'equipado', false, 'slot', null, 'containerId', null, 'casa', 0, 'observacao', null));
    end if;

    -- O livro inicial vai para a bolsa; quem ainda não o tem (o Krog, sem
    -- recipiente no retroativo de livros) o recebe já dentro dela.
    if exists (select 1 from jsonb_array_elements(v_itens) e where e->>'slug' = r.slug) then
      select jsonb_agg(case when e->>'slug' = r.slug
                            then e || jsonb_build_object('containerId', v_bolsa, 'casa', 0,
                                                         'equipado', false, 'slot', null)
                            else e end order by o)
        into v_itens
        from jsonb_array_elements(v_itens) with ordinality as t(e, o);
    else
      v_itens := v_itens || jsonb_build_array(jsonb_build_object(
        'instanceId', 'inicial-retro-' || gen_random_uuid()::text, 'slug', r.slug, 'quantidade', 1,
        'equipado', false, 'slot', null, 'containerId', v_bolsa, 'casa', 0, 'observacao', null));
    end if;

    begin
      update public.personagens set inventario = jsonb_set(r.inventario, '{itens}', v_itens) where id = r.id;
      raise notice 'ok: % (%) — % na bolsa %', r.nome, r.id, r.slug, v_bolsa;
    exception when others then
      raise notice 'RECUSADO: % (%) — %', r.nome, r.id, sqlerrm;
    end;
  end loop;
end $$;

COMMIT;
