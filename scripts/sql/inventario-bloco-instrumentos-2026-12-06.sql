-- ============================================================
-- O bloco de Instrumentos — 06/12/2026
-- ============================================================
-- Pedido do usuário: "Adicione mais uma coluna no inventário para
-- instrumentos musicais." O grupo Instrumentos ganha o seu bloco de 7 casas,
-- como Animais, Propriedades e Transportes (inventario-blocos-2026-12-06.sql):
--   · o instrumento solto não ocupa casa do baú (70) e conta no bloco (7);
--   · ele pode ficar solto — sai da regra "nenhum item solto"
--     (nenhum-item-solto-2026-12-03.sql): mora no bloco, não na mochila.
-- No cliente: INV_BLOCOS em 01-core/inventario-casas.jsx.
--
-- Desfazer: rodar de novo inventario-blocos-2026-12-06.sql e
--   create or replace function public._menestrel_item_isento(p_grupo text) ...
--   com a lista ('Animais', 'Transportes', 'Propriedades').
-- ============================================================
create or replace function public._menestrel_item_isento(p_grupo text)
returns boolean
language sql immutable
set search_path = ''
as $$
  select coalesce(p_grupo, '') in ('Animais', 'Transportes', 'Propriedades', 'Instrumentos');
$$;

create or replace function public._menestrel_casas_do_bloco(inv jsonb, p_grupo text)
returns integer
language sql stable
set search_path = ''
as $$
  select count(*)::integer
  from jsonb_array_elements(
    case when jsonb_typeof(inv -> 'itens') = 'array' then inv -> 'itens' else '[]'::jsonb end
  ) x
  left join public.itens i on i.slug = x ->> 'slug'
  where coalesce(x ->> 'containerId', '') = ''
    and case when p_grupo is null
             then coalesce(i.grupo, '') not in ('Animais', 'Propriedades', 'Transportes', 'Instrumentos')
             else i.grupo = p_grupo end;
$$;

create or replace function public._menestrel_inventario_80()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  n_novo integer;
  g text;
begin
  if new.inventario is not distinct from old.inventario then
    return new;
  end if;
  n_novo := public._menestrel_casas_do_bloco(new.inventario, null);
  if n_novo > 70 and n_novo > public._menestrel_casas_do_bloco(old.inventario, null) then
    raise exception 'inventario_cheio'
      using errcode = 'P0001', hint = 'O inventário tem 70 casas.';
  end if;
  foreach g in array array['Animais', 'Propriedades', 'Transportes', 'Instrumentos'] loop
    n_novo := public._menestrel_casas_do_bloco(new.inventario, g);
    if n_novo > 7 and n_novo > public._menestrel_casas_do_bloco(old.inventario, g) then
      raise exception 'inventario_cheio'
        using errcode = 'P0001', hint = 'O bloco de ' || lower(g) || ' tem 7 casas.';
    end if;
  end loop;
  return new;
end;
$$;
