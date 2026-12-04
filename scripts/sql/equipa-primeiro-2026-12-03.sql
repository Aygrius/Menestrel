-- ============================================================
-- EQUIPA PRIMEIRO (03/12/2026)
-- ============================================================
-- Usuário: "Quando houver espaço para equipar, ao pegar um item ele é
-- equipado automaticamente." O item que chega solto (dado pelo Mestre,
-- saqueado, comprado) vai primeiro para o corpo, se a casa dele estiver
-- livre; só sem casa livre ele vai para um recipiente.
--
-- A regra é a do botão Equipar da tela (07-inventario/inventario.jsx,
-- `equipar`):
--   · categoria_equip 'arma' (armas e escudos): a mão direita, depois a
--     esquerda; a de duas mãos (maos_outras = 2) pede as duas livres; com uma
--     de duas mãos empunhada, nenhuma está livre;
--   · categoria_equip 'armadura': a casa do catálogo (slot_equip) sem outra
--     armadura; na cabeça e no pé, também sem vestimenta.
-- Só uma unidade (pilha > 1 a tela separa antes) e nunca peça quebrada.
-- Vestimentas ficam de fora: o efeito delas (Reputação…) a tela aplica ao
-- vestir, e o banco não sabe aplicar.

do $$
declare d text;
begin
  d := pg_get_functiondef('public._menestrel_guardar_soltos'::regproc);
  if position('EQUIPA PRIMEIRO' in d) > 0 then return; end if;

  d := replace(d,
    'd_ocup boolean; e_ocup boolean; dois_ocup boolean; mao text;',
    'd_ocup boolean; e_ocup boolean; dois_ocup boolean; mao text; m2 int;');

  d := replace(d,
    '        achou := null; junta := null;
        for j in select ord from (',
    '        -- EQUIPA PRIMEIRO (03/12/2026): a casa do corpo livre vem antes do recipiente.
        if qtd = 1 and coalesce(cat.categoria_equip, '''') in (''arma'', ''armadura'')
           and not public._menestrel_js_verdade(it->''quebrada'') then
          mao := null;
          if cat.categoria_equip = ''arma'' then
            d_ocup := false; e_ocup := false; dois_ocup := false;
            for k in 1 .. array_length(itens, 1) loop
              f := itens[k];
              continue when k = i or not coalesce((f->>''equipado'')::boolean, false)
                or coalesce(f->>''slot'', '''') not in (''mao_d'', ''mao_e'');
              if f->>''slot'' = ''mao_d'' then d_ocup := true; else e_ocup := true; end if;
              select maos_outras into m2 from public.itens where slug = f->>''slug'';
              if coalesce(m2, 1) = 2 then dois_ocup := true; end if;
            end loop;
            if cat.maos_outras is null then
              mao := null;
            elsif cat.maos_outras = 2 then
              if not d_ocup and not e_ocup then mao := ''mao_d''; end if;
            elsif not dois_ocup then
              if not d_ocup then mao := ''mao_d''; elsif not e_ocup then mao := ''mao_e''; end if;
            end if;
          elsif cat.slot_equip is not null
            and not exists (
              select 1 from unnest(itens) y join public.itens yc on yc.slug = y->>''slug''
               where coalesce((y->>''equipado'')::boolean, false)
                 and y->>''instanceId'' <> it->>''instanceId''
                 and yc.categoria_equip = ''armadura'' and yc.slot_equip = cat.slot_equip)
            and not (cat.slot_equip in (''cabeca'', ''pe'') and exists (
              select 1 from unnest(itens) y
               where public._menestrel_js_verdade(y->''vestido'') and y->>''vesteSlot'' = cat.slot_equip)) then
            mao := cat.slot_equip;
          end if;
          if mao is not null then
            itens[i] := it || jsonb_build_object(''slot'', mao, ''equipado'', true, ''containerId'', null);
            i := i + 1;
            continue;
          end if;
        end if;
        achou := null; junta := null;
        for j in select ord from (');

  if position('EQUIPA PRIMEIRO' in d) = 0 or position('m2 int;' in d) = 0 then
    raise exception 'âncora não encontrada em _menestrel_guardar_soltos';
  end if;
  execute d;
end $$;
