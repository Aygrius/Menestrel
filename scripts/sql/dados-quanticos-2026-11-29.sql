-- 29/11/2026 — os dados do Menestrel saem de um gerador QUÂNTICO (ANU Quantum
-- Numbers). Usuário: "Vamos seguir com o projeto do dado."
--
-- A reserva: bytes quânticos (0–255) que a função da Vercel
-- (api/qrng-reabastecer.js) busca em lotes de 1024 na ANU. O plano gratuito
-- dá 100 pedidos por mês, por isso nada pede à ANU por rolagem: o navegador
-- tira um lote daqui (pegar_numeros_quanticos), e cada número sai da reserva
-- ao ser entregue — nenhum é usado duas vezes.
create table if not exists public.dados_quanticos (
  id bigserial primary key,
  valor smallint not null check (valor between 0 and 255),
  criado_em timestamptz not null default now()
);
alter table public.dados_quanticos enable row level security;
-- Sem política: ninguém lê nem grava direto. Só a função abaixo (definer) e a
-- chave de serviço (a função da Vercel) mexem na tabela.

create or replace function public.pegar_numeros_quanticos(p_qtd int)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_qtd int := greatest(1, least(coalesce(p_qtd, 64), 256));
  v_vals int[];
  v_restam int;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'motivo', 'sem_login');
  end if;
  with pegos as (
    select id from public.dados_quanticos order by id limit v_qtd for update skip locked
  ), apagados as (
    delete from public.dados_quanticos d using pegos where d.id = pegos.id returning d.valor
  )
  select coalesce(array_agg(valor), '{}') into v_vals from apagados;
  select count(*) into v_restam from public.dados_quanticos;
  return jsonb_build_object('ok', true, 'valores', to_jsonb(v_vals), 'restam', v_restam);
end;
$$;
revoke all on function public.pegar_numeros_quanticos(int) from public, anon;
grant execute on function public.pegar_numeros_quanticos(int) to authenticated;
