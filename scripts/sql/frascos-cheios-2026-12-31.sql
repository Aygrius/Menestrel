-- 31/12/2026, usuário: "Crie os itens de frasco já com o líquido dentro, o
-- personagem pode comprar o frasco vazio, cheio, encher depois, etc. A
-- imagem/item deve mudar quando ele consome."
--
-- 1) Um item de catálogo por líquido: `frasco_cheio_<slug do líquido>`, cópia
--    do Frasco, ao preço do vidro mais o das doses que cabem nele.
-- 2) Ao entrar em QUALQUER inventário (compra, saque, presente do Mestre), o
--    frasco cheio vira um Frasco comum com as doses dentro. Daí em diante vale
--    o que o Frasco já faz: a pintura muda com o conteúdo (cheio, metade,
--    vazio), ele esvazia ao consumir e pode ser reenchido.
insert into itens
select (jsonb_populate_record(null::itens,
  to_jsonb(f) || jsonb_build_object(
    'id', (select max(id) from itens) + row_number() over (order by l.nome),
    'slug', 'frasco_cheio_' || l.slug,
    'nome', 'Frasco de ' || l.nome,
    'valor_latao', f.valor_latao + l.valor_latao * floor(f.armazena / l.ocupa)::int,
    'descricao', 'O frasco de ' || lower(l.nome) || ' é um frasco de vidro soprado, fechado com rolha, que já vem cheio: '
      || floor(f.armazena / l.ocupa)::int || ' doses de ' || lower(l.nome) || '. Vazio, é um frasco comum e pode ser enchido de novo.'))).*
from itens f
join itens l on l.tipo = 'L' and l.armazena is null and l.grupo = 'Consumíveis' and l.ocupa > 0
  and l.slug ~ '^(agua|cerveja|hidromel|licor|oleo|sangue|suco|vinho)'
where f.slug = 'frasco'
  and not exists (select 1 from itens x where x.slug = 'frasco_cheio_' || l.slug);
select setval(pg_get_serial_sequence('itens','id'), (select max(id) from itens));

create or replace function public._menestrel_inventario_frasco_cheio()
returns trigger language plpgsql set search_path to '' as $function$
declare
  v_itens jsonb := '[]'::jsonb;
  x jsonb; v_liq text; v_doses int; n int; k int; v_id text;
begin
  if new.inventario is null or jsonb_typeof(new.inventario->'itens') <> 'array' then return new; end if;
  if tg_op = 'UPDATE' and new.inventario is not distinct from old.inventario then return new; end if;
  if not exists (select 1 from jsonb_array_elements(new.inventario->'itens') e
                  where left(e->>'slug', 13) = 'frasco_cheio_') then
    return new;
  end if;
  for x in select e from jsonb_array_elements(new.inventario->'itens') e loop
    v_liq := substring(x->>'slug' from '^frasco_cheio_(.+)$');
    v_doses := null;
    if v_liq is not null then
      select greatest(1, floor(f.armazena / l.ocupa)::int) into v_doses
        from public.itens f, public.itens l
       where f.slug = 'frasco' and l.slug = v_liq and l.ocupa > 0;
    end if;
    if v_doses is null then
      v_itens := v_itens || jsonb_build_array(x);
      continue;
    end if;
    n := greatest(1, floor(coalesce((x->>'quantidade')::numeric, 1))::int);
    for k in 1..n loop
      v_id := case when k = 1 then x->>'instanceId' else (x->>'instanceId') || '-f' || k end;
      v_itens := v_itens
        || jsonb_build_array(x || jsonb_build_object('slug', 'frasco', 'quantidade', 1, 'instanceId', v_id))
        || jsonb_build_array(jsonb_build_object('casa', 0, 'slot', null, 'slug', v_liq, 'equipado', false,
             'instanceId', v_id || '-liq', 'observacao', null, 'quantidade', v_doses, 'containerId', v_id));
    end loop;
  end loop;
  new.inventario := jsonb_set(new.inventario, '{itens}', v_itens);
  return new;
end $function$;

-- "000" roda antes do "00_guardar" (os gatilhos disparam em ordem de nome).
drop trigger if exists personagens_inventario_000_frasco_cheio on public.personagens;
create trigger personagens_inventario_000_frasco_cheio
  before insert or update of inventario on public.personagens
  for each row execute function public._menestrel_inventario_frasco_cheio();
