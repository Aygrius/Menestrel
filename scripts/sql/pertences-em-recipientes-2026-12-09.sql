-- scripts/sql/pertences-em-recipientes-2026-12-09.sql
-- ============================================================================
-- OS PERTENCES DAS CRIATURAS DENTRO DE RECIPIENTES (09/12/2026)
--
-- Usuário: "Os itens das criaturas, em pertences, não devem ficar soltos.
-- Devem ficar dentro de recipientes, sejam para sólidos ou para líquidos."
-- Perguntado, decidiu: as partes do corpo (a matéria-prima do saque de
-- 06/10 — carne, sangue, couro, pelo, pena, marfim, osso, óleo e as essências
-- dos elementais) ficam soltas; o que a criatura CARREGA vai para recipientes,
-- e "eu ponho no banco" o que já está gravado.
--
-- Formato (ver guardarPertence em src/09-bestiario/criatura-formulas.jsx):
--   { slug, slot: 'mochila', qtd: 1, recipiente: 'r1' }   o recipiente
--   { slug, slot: 'mochila', qtd, dentro: 'r1' }           o que está nele
--
-- A distribuição, por criatura:
--   moedas (grupo Moedas)     → uma Algibeira (ela só aceita moedas e minerais)
--   o resto do que é sólido   → uma Mochila
--   cada líquido              → um Odre seu (recipiente de líquido guarda um só)
--
-- Cópia antes da mudança: backups.criaturas_equipamento_2026_12_09.
-- ============================================================================

create schema if not exists backups;
create table if not exists backups.criaturas_equipamento_2026_12_09 as
  select id, nome, equipamento from public.criaturas;

do $$
declare
  c record; e jsonb; cat record;
  fica jsonb; moedas jsonb; solidos jsonb; liquidos jsonb; novo jsonb;
  n int; liq jsonb;
begin
  for c in select id, equipamento from public.criaturas
           where equipamento is not null and jsonb_typeof(equipamento) = 'array' loop
    fica := '[]'; moedas := '[]'; solidos := '[]'; liquidos := '[]';
    for e in select * from jsonb_array_elements(c.equipamento) loop
      if e->>'slot' is distinct from 'mochila'
         or e ? 'recipiente' or e ? 'dentro'
         or (e->>'slug') ~ '^(carne|sangue|couro|pelo|pena|marfim|osso|oleo)(_|$)'
         or (e->>'slug') in ('fogo_vivo','karma_liquido','energia_cinetica','po_de_diamante') then
        fica := fica || jsonb_build_array(e);
        continue;
      end if;
      select i.tipo, i.grupo, coalesce(i.armazena, 0) armazena into cat from public.itens i where i.slug = e->>'slug';
      if cat.armazena > 0 then
        fica := fica || jsonb_build_array(e);          -- recipiente antigo: fica como está
      elsif cat.tipo = 'L' then
        liquidos := liquidos || jsonb_build_array(e);
      elsif cat.grupo = 'Moedas' then
        moedas := moedas || jsonb_build_array(e);
      else
        solidos := solidos || jsonb_build_array(e);
      end if;
    end loop;

    if jsonb_array_length(moedas) + jsonb_array_length(solidos) + jsonb_array_length(liquidos) = 0 then
      continue;
    end if;

    novo := fica; n := 0;
    if jsonb_array_length(solidos) > 0 then
      n := n + 1;
      novo := novo || jsonb_build_array(jsonb_build_object('slug','mochila','slot','mochila','qtd',1,'recipiente','r'||n));
      select novo || coalesce(jsonb_agg(x || jsonb_build_object('dentro','r'||n)), '[]') into novo from jsonb_array_elements(solidos) x;
    end if;
    if jsonb_array_length(moedas) > 0 then
      n := n + 1;
      novo := novo || jsonb_build_array(jsonb_build_object('slug','algibeira','slot','mochila','qtd',1,'recipiente','r'||n));
      select novo || coalesce(jsonb_agg(x || jsonb_build_object('dentro','r'||n)), '[]') into novo from jsonb_array_elements(moedas) x;
    end if;
    for liq in select * from jsonb_array_elements(liquidos) loop
      n := n + 1;
      novo := novo || jsonb_build_array(jsonb_build_object('slug','odre','slot','mochila','qtd',1,'recipiente','r'||n))
                   || jsonb_build_array(liq || jsonb_build_object('dentro','r'||n));
    end loop;

    update public.criaturas set equipamento = novo where id = c.id;
  end loop;
end $$;

-- Conferência: nenhum pertence carregado fora de recipiente.
-- select c.nome, e from public.criaturas c, jsonb_array_elements(c.equipamento) e
-- where e->>'slot' = 'mochila' and not (e ? 'recipiente' or e ? 'dentro')
--   and (e->>'slug') !~ '^(carne|sangue|couro|pelo|pena|marfim|osso|oleo)(_|$)'
--   and (e->>'slug') not in ('fogo_vivo','karma_liquido','energia_cinetica','po_de_diamante');
