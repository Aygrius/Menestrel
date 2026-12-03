-- ============================================================
-- Inventário com 84 casas, no máximo — 03/12/2026
-- ============================================================
-- Pedido do usuário: 'Na página "inventário" e "loja" eu quero 14 colunas
-- [...] E aumente a quantidade de casas para 84.' O teto de 80 casas
-- (inventario-80-casas-2026-10-30.sql) passa a 84 — 14 colunas × 6 fileiras.
-- A conta é a mesma (_menestrel_casas_no_bau, que não muda); só o número do
-- gatilho. O nome da função e do gatilho fica (o "80" do nome é histórico).
-- No cliente: INV_CASAS_MAX em 01-core/inventario-casas.jsx.
--
-- Desfazer: rodar de novo inventario-80-casas-2026-10-30.sql.

create or replace function public._menestrel_inventario_80()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  n_novo integer;
begin
  if new.inventario is not distinct from old.inventario then
    return new;
  end if;
  n_novo := public._menestrel_casas_no_bau(new.inventario);
  if n_novo > 84 and n_novo > public._menestrel_casas_no_bau(old.inventario) then
    raise exception 'inventario_cheio'
      using errcode = 'P0001', hint = 'O inventário tem 84 casas.';
  end if;
  return new;
end;
$$;
