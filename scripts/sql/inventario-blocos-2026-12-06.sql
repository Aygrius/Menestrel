-- ============================================================
-- O baú de 70 casas e os blocos de 7 — 06/12/2026
-- ============================================================
-- Pedido do usuário: "Teremos um segundo bloco de casas, destinado à animais,
-- com 7 casas, sendo 1 casa por linha", e outro para imóveis e outro para
-- transportes; "O número de casas do inventário será 10 colunas com 7
-- linhas." Substitui as 84 casas de inventario-84-casas-2026-12-03.sql.
--
-- O item solto (fora de recipiente) dos grupos Animais, Propriedades e
-- Transportes mora no bloco do seu grupo e não ocupa casa do baú. Tetos:
-- baú 70, cada bloco 7. Como antes, só recusa o que AUMENTA uma conta acima
-- do teto. No cliente: INV_CASAS_MAX, INV_CASAS_BLOCO e INV_BLOCOS em
-- 01-core/inventario-casas.jsx.
--
-- Antes de aplicar (06/12/2026): o maior baú tinha 34 soltos; nenhum
-- personagem com animal, propriedade ou transporte solto.
--
-- Desfazer: rodar de novo inventario-84-casas-2026-12-03.sql e
--   drop function if exists public._menestrel_casas_do_bloco(jsonb, text);
-- ============================================================

-- p_grupo null = o baú (quem não é de bloco); senão, o grupo do bloco.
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
             then coalesce(i.grupo, '') not in ('Animais', 'Propriedades', 'Transportes')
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
  foreach g in array array['Animais', 'Propriedades', 'Transportes'] loop
    n_novo := public._menestrel_casas_do_bloco(new.inventario, g);
    if n_novo > 7 and n_novo > public._menestrel_casas_do_bloco(old.inventario, g) then
      raise exception 'inventario_cheio'
        using errcode = 'P0001', hint = 'O bloco de ' || lower(g) || ' tem 7 casas.';
    end if;
  end loop;
  return new;
end;
$$;
