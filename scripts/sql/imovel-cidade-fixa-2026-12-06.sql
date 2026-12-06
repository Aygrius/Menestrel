-- ============================================================
-- A cidade do imóvel é fixa — 06/12/2026
-- ============================================================
-- Pedido do usuário: "Uma vez que o mestre escolhe a cidade do imóvel, ela
-- não pode ser alterada. O jogador nunca pode alterar a cidade."
--
-- A cidade mora na instância (personagens.inventario.itens[].cidade). Este
-- gatilho recusa, com 'cidade_imovel_fixa', toda gravação em que uma
-- instância que JÁ tinha cidade aparece com outra (ou sem). Preencher a
-- cidade vazia continua valendo — é assim que o Mestre a define. Vale para
-- todo caminho (tela, RPCs), como a trava das casas.
--
-- Desfazer:
--   drop trigger if exists personagens_inventario_cidade_fixa on public.personagens;
--   drop function if exists public._menestrel_cidade_imovel_fixa();
-- ============================================================
create or replace function public._menestrel_cidade_imovel_fixa()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.inventario is not distinct from old.inventario then
    return new;
  end if;
  if exists (
    select 1
    from jsonb_array_elements(case when jsonb_typeof(old.inventario -> 'itens') = 'array' then old.inventario -> 'itens' else '[]'::jsonb end) o
    join jsonb_array_elements(case when jsonb_typeof(new.inventario -> 'itens') = 'array' then new.inventario -> 'itens' else '[]'::jsonb end) n
      on n ->> 'instanceId' = o ->> 'instanceId'
    where btrim(coalesce(o ->> 'cidade', '')) <> ''
      and btrim(coalesce(n ->> 'cidade', '')) is distinct from btrim(o ->> 'cidade')
  ) then
    raise exception 'cidade_imovel_fixa'
      using errcode = 'P0001', hint = 'A cidade do imóvel, uma vez escolhida, não muda.';
  end if;
  return new;
end;
$$;

drop trigger if exists personagens_inventario_cidade_fixa on public.personagens;
create trigger personagens_inventario_cidade_fixa
  before update of inventario on public.personagens
  for each row execute function public._menestrel_cidade_imovel_fixa();
