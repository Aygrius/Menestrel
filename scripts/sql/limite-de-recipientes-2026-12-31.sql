-- ============================================================
-- limite-de-recipientes-2026-12-31.sql
-- ============================================================
-- Pedido do usuário (31/12/2026): "O limite máximo do campo 'Alforje' também é
-- o limite de recipientes que os personagens podem carregar no inventário."
-- O Alforje tem 5 casas (REGIOES_EQUIP, 01-core). Contam as bolsas de carregar
-- (escolha do usuário): o que veste no Alforje — mochila, algibeiras, alforges,
-- aljavas e bainhas — mais a bolsa e o saco. Ficam de fora os recipientes de
-- líquido, os cintos com bolsos e os grandes (baú, arca, barril, caixa, urna,
-- gaiola, jaula). Quem já carrega mais de 5 fica como está (escolha do
-- usuário): a trava só recusa o que AUMENTA a conta, como a das 70 casas.
--
-- Desfazer:
--   drop trigger personagens_inventario_recipientes on personagens;
--   drop function _menestrel_inventario_recipientes();
--   drop function _menestrel_recipientes_de_carregar(jsonb);
-- ============================================================

create or replace function public._menestrel_recipientes_de_carregar(inv jsonb)
returns integer language sql stable set search_path to '' as $$
  select coalesce(sum(greatest(coalesce(nullif(x ->> 'quantidade', '')::numeric, 1), 1)), 0)::integer
  from jsonb_array_elements(
    case when jsonb_typeof(inv -> 'itens') = 'array' then inv -> 'itens' else '[]'::jsonb end
  ) x
  join public.itens i on i.slug = x ->> 'slug'
  where coalesce(i.armazena, 0) > 0
    and (i.slot_equip = 'alforje' or i.slug in ('bolsa', 'saco'));
$$;

create or replace function public._menestrel_inventario_recipientes()
returns trigger language plpgsql set search_path to '' as $$
declare
  n_novo integer;
begin
  if new.inventario is not distinct from old.inventario then
    return new;
  end if;
  n_novo := public._menestrel_recipientes_de_carregar(new.inventario);
  if n_novo > 5 and n_novo > public._menestrel_recipientes_de_carregar(old.inventario) then
    raise exception 'recipientes_demais'
      using errcode = 'P0001', hint = 'O personagem carrega no máximo 5 recipientes.';
  end if;
  return new;
end;
$$;

drop trigger if exists personagens_inventario_recipientes on public.personagens;
create trigger personagens_inventario_recipientes
  before update of inventario on public.personagens
  for each row execute function public._menestrel_inventario_recipientes();
