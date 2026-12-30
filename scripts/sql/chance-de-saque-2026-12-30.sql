-- ============================================================================
-- A CHANCE DE CAIR NO SAQUE (30/12/2026) — AINDA NÃO APLICADO NO BANCO
-- Sem ele a chance vale só na tela: o banco aceita o saque de qualquer item
-- da criatura. Aplicar só com o sim do usuário.
-- ============================================================================
-- Usuário: "Eu quero que as criaturas tenham um drop rate de itens, por
-- exemplo. 90% de chance de dropar item x, 25% de dropar item y" e "a cada
-- criatura morta, seja sorteado".
--
-- Cada entrada de criaturas.equipamento pode levar `chance` (1..99; ausente
-- = cai sempre). O sorteio é o do cliente (caiuNoSaque, em
-- src/09-bestiario/criatura-formulas.jsx): FNV-1a de
-- "batalha:instância:posição:slug", resto de 100, menor que a chance. Aqui o
-- saquear_criatura só deixa de contar a entrada que não caiu — sem `chance`
-- nada muda, então a versão publicada do app segue igual.
-- ============================================================================
begin;

create or replace function public._menestrel_fnv1a(p_texto text)
returns bigint
language plpgsql
immutable
set search_path to 'public', 'pg_catalog'
as $function$
declare
  v_b bytea := convert_to(coalesce(p_texto, ''), 'UTF8');
  v_h bigint := 2166136261;
  v_i integer;
begin
  for v_i in 0 .. length(v_b) - 1 loop
    v_h := ((v_h # get_byte(v_b, v_i)) * 16777619) & 4294967295;
  end loop;
  return v_h;
end;
$function$;

revoke all on function public._menestrel_fnv1a(text) from public, anon, authenticated;

do $do$
declare
  v_def text;
  v_de  text := $$         jsonb_array_elements(CASE WHEN jsonb_typeof(c.equipamento) = 'array' THEN c.equipamento ELSE '[]'::jsonb END) e
   WHERE c.id = (v_alvo->>'ref_id')::bigint AND e->>'slug' = p_slug;$$;
  v_para text := $$         jsonb_array_elements(CASE WHEN jsonb_typeof(c.equipamento) = 'array' THEN c.equipamento ELSE '[]'::jsonb END)
           WITH ORDINALITY AS t(e, ord)
   WHERE c.id = (v_alvo->>'ref_id')::bigint AND e->>'slug' = p_slug
     -- A chance de cair (30/12/2026): a mesma conta de caiuNoSaque, no cliente.
     AND (jsonb_typeof(e->'chance') IS DISTINCT FROM 'number'
          OR (e->>'chance')::numeric <= 0 OR (e->>'chance')::numeric >= 100
          OR public._menestrel_fnv1a(p_batalha_id::text || ':' || p_alvo_inst_id || ':' || (ord - 1)::text || ':' || p_slug) % 100
             < trunc((e->>'chance')::numeric));$$;
begin
  select pg_get_functiondef(oid) into v_def from pg_proc
   where proname = 'saquear_criatura' and pronamespace = 'public'::regnamespace;
  if position('_menestrel_fnv1a' in v_def) > 0 then return; end if;
  if position(v_de in v_def) = 0 then raise exception 'saque: trecho da soma não encontrado'; end if;
  execute replace(v_def, v_de, v_para);
end;
$do$;

commit;
