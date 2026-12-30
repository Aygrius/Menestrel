-- ============================================================================
-- O QUE SOBROU DO SISTEMA DE RECEITAS SAI DO BANCO (30/12/2026)
-- ============================================================================
-- Usuário: "Pode remover as receitas aprendidas. Pode remover o que não usa."
--
-- PARTE 1 — APLICADA em 30/12/2026: a função aprender_receita.
--
-- PARTE 2 — APLICADA em 30/12/2026, logo depois de publicar o app (a versão
-- anterior, 5ebac61, ainda pedia personagens.receitas_aprendidas no
-- Inventário e lia receitas.aprende_com na bancada): saem as duas colunas, e
-- o gatilho _menestrel_personagem_colunas_do_mestre deixa de citar a primeira,
-- na mesma transação.
-- Cópia do único personagem com dado: backup_receitas_aprendidas_2026_12_30.
-- ============================================================================

-- ── PARTE 1 ──
drop function if exists public.aprender_receita(bigint, text);

-- ── PARTE 2 ──
begin;

create table if not exists public.backup_receitas_aprendidas_2026_12_30 as
  select id, receitas_aprendidas, now() as copiado_em
    from public.personagens where receitas_aprendidas is not null and cardinality(receitas_aprendidas) > 0;
alter table public.backup_receitas_aprendidas_2026_12_30 enable row level security;
-- receitas.aprende_com já está copiada em backup_receitas_2026_12_30.

do $do$
declare
  v_def text;
  v_de  text := $$     OR NEW.receitas_aprendidas IS DISTINCT FROM OLD.receitas_aprendidas
$$;
begin
  select pg_get_functiondef('public._menestrel_personagem_colunas_do_mestre'::regproc) into v_def;
  if position('receitas_aprendidas' in v_def) = 0 then return; end if;
  if position(v_de in v_def) = 0 then raise exception 'gatilho: trecho não encontrado'; end if;
  v_def := replace(v_def, v_de, '');
  v_def := replace(v_def, 'Experiência, receitas e vendas a resgatar só mudam', 'Experiência e vendas a resgatar só mudam');
  execute v_def;
end;
$do$;

alter table public.personagens drop column if exists receitas_aprendidas;
alter table public.receitas drop column if exists aprende_com;

commit;
