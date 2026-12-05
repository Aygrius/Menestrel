-- scripts/sql/roupa-inicial-2026-12-04.sql
-- ============================================================
-- A ROUPA COM QUE O PERSONAGEM NASCE (04/12/2026).
--
-- Pedido do usuário: "Todo novo personagem vai receber também um kit completo
-- de roupa e sandália, já equipados, o modelo mais simples possível. Faça
-- isso agora para todos os personagens estágio 1."
--
-- O kit: o mais simples de cada região — Blusa de Algodão (peito), Calça de
-- Algodão (perna) e Sandália de Algodão (pé). Vestido = `vestido: true` +
-- `vesteSlot` (o sistema de vestimenta de 07-inventario), fora de recipiente.
--
-- Regra por peça: se a região já tem algo vestido ou equipado (armadura no
-- pé, na perna), a peça não entra. Se o personagem já tem a peça do kit fora
-- de uso, ela é vestida em vez de dar outra.
--
-- 1. _menestrel_roupa_inicial(inv) — aplica o kit num inventário (puro).
-- 2. _menestrel_livro_inicial (gatilho do INSERT) passa a vestir o kit também.
-- 3. Retroativo: personagens do estágio 1 (experiência 0–10, GAME_DATA.estagios).
--
-- REVERTER: a função de bolsa-do-livro-inicial-2026-12-04.sql; os itens dados
-- têm instanceId 'roupa-inicial-%'.
-- ============================================================
BEGIN;

CREATE OR REPLACE FUNCTION public._menestrel_roupa_inicial(p_inv jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path TO 'public', 'pg_catalog'
AS $function$
declare
  v_inv  jsonb := p_inv;
  kit    record;
  v_iid  text;
  v_itens jsonb;
begin
  if v_inv is null then
    v_inv := '{"itens": [], "moedas": {"ouro": 0, "cobre": 0, "latao": 0, "prata": 0}}'::jsonb;
  end if;
  if jsonb_typeof(v_inv->'itens') is distinct from 'array' then v_inv := jsonb_set(v_inv, '{itens}', '[]'::jsonb); end if;

  for kit in select * from (values ('blusa_algodao', 'peito', 1), ('calca_algodao', 'perna', 2), ('sandalia_algodao', 'pe', 3)) k(slug, regiao, ord) order by ord loop
    continue when not exists (select 1 from public.itens where slug = kit.slug);
    -- A região já vestida (a mesma peça ou outra) ou com armadura: não entra.
    continue when exists (
      select 1 from jsonb_array_elements(v_inv->'itens') e
       where (coalesce((e->>'vestido')::boolean, false) and e->>'slug' = kit.slug)
          or (kit.regiao in ('perna', 'pe') and (
                (coalesce((e->>'vestido')::boolean, false) and e->>'vesteSlot' = kit.regiao)
             or (coalesce((e->>'equipado')::boolean, false) and e->>'slot' = kit.regiao))));

    -- A peça que já tem, fora de uso, é vestida; senão entra uma nova.
    select e->>'instanceId' into v_iid
      from jsonb_array_elements(v_inv->'itens') e
     where e->>'slug' = kit.slug
       and not coalesce((e->>'vestido')::boolean, false)
       and not coalesce((e->>'equipado')::boolean, false)
       and coalesce(e->>'anuncio_id', '') = ''
       and coalesce((e->>'quantidade')::numeric, 1) = 1
     limit 1;
    if v_iid is not null then
      select jsonb_agg(case when e->>'instanceId' = v_iid
                            then e || jsonb_build_object('vestido', true, 'vesteSlot', kit.regiao,
                                                         'equipado', false, 'slot', null, 'containerId', null)
                            else e end order by o)
        into v_itens
        from jsonb_array_elements(v_inv->'itens') with ordinality t(e, o);
      v_inv := jsonb_set(v_inv, '{itens}', v_itens);
    else
      v_inv := jsonb_set(v_inv, '{itens}', (v_inv->'itens') || jsonb_build_array(jsonb_build_object(
        'instanceId', 'roupa-inicial-' || gen_random_uuid()::text, 'slug', kit.slug, 'quantidade', 1,
        'vestido', true, 'vesteSlot', kit.regiao, 'equipado', false, 'slot', null,
        'containerId', null, 'observacao', null)));
    end if;
  end loop;
  return v_inv;
end;
$function$;

-- O gatilho do INSERT: bolsa + livro inicial (bolsa-do-livro-inicial) e a roupa.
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
  new.inventario := public._menestrel_roupa_inicial(new.inventario);

  v_slug := case
    when new.profissao = 'Sacerdote' then
      case when nullif(btrim(coalesce(new.deus, '')), '') is null then null
           else 'livro_inicial_' || lower(btrim(new.deus)) end
    when new.profissao is not null then 'livro_inicial_' || lower(new.profissao)
  end;
  if v_slug is null or not exists (select 1 from public.itens where slug = v_slug) then return new; end if;

  v_inv := new.inventario;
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

-- Retroativo: estágio 1 = experiência 0 a 10.
DO $$
declare r record;
begin
  for r in select id, nome, inventario from public.personagens where coalesce(experiencia, 0) <= 10 loop
    begin
      update public.personagens set inventario = public._menestrel_roupa_inicial(inventario)
       where id = r.id and inventario is distinct from public._menestrel_roupa_inicial(inventario);
    exception when others then
      raise notice 'RECUSADO: % (%) — %', r.nome, r.id, sqlerrm;
    end;
  end loop;
end $$;

COMMIT;
