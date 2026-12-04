-- ============================================================
-- PILHA DIVIDIDA ENTRE RECIPIENTES (04/12/2026)
-- ============================================================
-- Usuário: "Se eu tenho 3 frascos, e a soma de espaço vazio deles dá 0,9
-- peso. E eu adicionar 10 águas, as 9 águas vão ser adicionadas e 1 não
-- será."
--
-- O gatilho de nenhum item solto só procurava UM recipiente que coubesse a
-- pilha inteira; 10 águas (1,0) em frascos de 0,3 livres cada não cabiam em
-- nenhum, e a gravação era recusada inteira. Agora, sem recipiente para a
-- pilha toda, ela se divide: cada recipiente compatível recebe o que cabe,
-- na mesma ordem de sempre. Se nem a soma de todos couber, segue a recusa
-- 'sem_recipiente' — quem entrega menos é a tela (darItem confere antes,
-- quantosCabemNosRecipientes, e diz quantas não couberam); a loja e o saque
-- não cobram nem tiram da criatura o que não vai chegar.
--
-- Junto, a regra da tela que faltava aqui: recipiente de LÍQUIDO guarda um
-- tipo só (recipienteAceitaSlug, 07-inventario) — a água não entra no frasco
-- que já tem óleo.
--
-- Base: a função como estava no banco (sem-recipiente-vai-para-a-mao +
-- recipiente-nao-entra-em-recipiente + equipa-primeiro, 03/12/2026).

create or replace function public._menestrel_guardar_soltos(p_inv jsonb, p_antes jsonb)
returns jsonb
language plpgsql stable set search_path to ''
as $function$
declare
  itens jsonb[];
  i int; j int; k int;
  it jsonb; c jsonb; f jsonb;
  cat record; ccat record; fcat record;
  antes_soltos text[] := '{}';
  aceitos text[];
  usadas int; peso numeric; qtd numeric;
  achou int; junta int;
  sobe text; ciclo boolean; passos int;
  d_ocup boolean; e_ocup boolean; dois_ocup boolean; mao text; m2 int;
  parc_j int[]; parc_n numeric[]; parc_junta int[];
  cabe numeric; resto numeric; pega numeric;
  basicas text[] := array['instanceId','slug','quantidade','equipado','slot','containerId','observacao','vestido','vesteSlot','casa'];
begin
  if p_inv is null or jsonb_typeof(p_inv->'itens') <> 'array' then return p_inv; end if;
  select coalesce(array_agg(x), '{}') into itens from jsonb_array_elements(p_inv->'itens') x;
  if p_antes is not null and jsonb_typeof(p_antes->'itens') = 'array' then
    select coalesce(array_agg(x->>'instanceId'), '{}') into antes_soltos
      from jsonb_array_elements(p_antes->'itens') x where public._menestrel_item_solto(x);
  end if;

  i := 1;
  while i <= coalesce(array_length(itens, 1), 0) loop
    it := itens[i];
    if public._menestrel_item_solto(it)
       and (p_antes is null or not ((it->>'instanceId') = any(antes_soltos))) then
      select * into cat from public.itens where slug = it->>'slug';
      if found and not public._menestrel_item_isento(cat.grupo) then
        qtd := greatest(1, coalesce((it->>'quantidade')::numeric, 1));
        -- EQUIPA PRIMEIRO (03/12/2026): a casa do corpo livre vem antes do recipiente.
        if qtd = 1 and coalesce(cat.categoria_equip, '') in ('arma', 'armadura')
           and not public._menestrel_js_verdade(it->'quebrada') then
          mao := null;
          if cat.categoria_equip = 'arma' then
            d_ocup := false; e_ocup := false; dois_ocup := false;
            for k in 1 .. array_length(itens, 1) loop
              f := itens[k];
              continue when k = i or not coalesce((f->>'equipado')::boolean, false)
                or coalesce(f->>'slot', '') not in ('mao_d', 'mao_e');
              if f->>'slot' = 'mao_d' then d_ocup := true; else e_ocup := true; end if;
              select maos_outras into m2 from public.itens where slug = f->>'slug';
              if coalesce(m2, 1) = 2 then dois_ocup := true; end if;
            end loop;
            if cat.maos_outras is null then
              mao := null;
            elsif cat.maos_outras = 2 then
              if not d_ocup and not e_ocup then mao := 'mao_d'; end if;
            elsif not dois_ocup then
              if not d_ocup then mao := 'mao_d'; elsif not e_ocup then mao := 'mao_e'; end if;
            end if;
          elsif cat.slot_equip is not null
            and not exists (
              select 1 from unnest(itens) y join public.itens yc on yc.slug = y->>'slug'
               where coalesce((y->>'equipado')::boolean, false)
                 and y->>'instanceId' <> it->>'instanceId'
                 and yc.categoria_equip = 'armadura' and yc.slot_equip = cat.slot_equip)
            and not (cat.slot_equip in ('cabeca', 'pe') and exists (
              select 1 from unnest(itens) y
               where public._menestrel_js_verdade(y->'vestido') and y->>'vesteSlot' = cat.slot_equip)) then
            mao := cat.slot_equip;
          end if;
          if mao is not null then
            itens[i] := it || jsonb_build_object('slot', mao, 'equipado', true, 'containerId', null);
            i := i + 1;
            continue;
          end if;
        end if;
        achou := null; junta := null;
        parc_j := '{}'; parc_n := '{}'; parc_junta := '{}';
        for j in select ord from (
            select g.ord,
              (coalesce((itens[g.ord]->>'vestido')::boolean, false) or coalesce((itens[g.ord]->>'equipado')::boolean, false)) as no_corpo,
              coalesce((select ci.grupo in ('Transportes', 'Propriedades') from public.itens ci where ci.slug = itens[g.ord]->>'slug'), false) as longe
              from generate_subscripts(itens, 1) g(ord)) o
            order by o.longe, o.no_corpo desc, o.ord loop
          c := itens[j];
          continue when j = i or coalesce(c->>'anuncio_id', '') <> '';
          select * into ccat from public.itens where slug = c->>'slug';
          continue when not found or not (coalesce(ccat.armazena, 0) > 0);
          -- Um recipiente só em transporte ou propriedade (03/12/2026).
          continue when coalesce(cat.armazena, 0) > 0 and coalesce(ccat.grupo, '') not in ('Transportes', 'Propriedades');
          sobe := c->>'containerId'; ciclo := false; passos := 0;
          while coalesce(sobe, '') <> '' and passos < 20 loop
            if sobe = it->>'instanceId' then ciclo := true; exit; end if;
            select x->>'containerId' into sobe from unnest(itens) x where x->>'instanceId' = sobe limit 1;
            passos := passos + 1;
          end loop;
          continue when ciclo;
          continue when coalesce(cat.tipo, 'S') <> coalesce(ccat.tipo, 'S');
          select coalesce(array_agg(trim(t)), '{}') into aceitos
            from unnest(string_to_array(coalesce(ccat.tipo_item, ''), ',')) t where trim(t) <> '';
          continue when array_length(aceitos, 1) > 0 and not (coalesce(cat.grupo, '') = any(aceitos));
          -- Líquido: um tipo só por recipiente (04/12/2026, a regra da tela).
          continue when coalesce(ccat.tipo, 'S') = 'L' and exists (
            select 1 from unnest(itens) y
             where y->>'containerId' = c->>'instanceId' and y->>'slug' <> it->>'slug');
          usadas := 0; peso := 0; junta := null;
          for k in 1 .. array_length(itens, 1) loop
            f := itens[k];
            continue when k = i or coalesce(f->>'containerId', '') <> (c->>'instanceId');
            usadas := usadas + 1;
            select * into fcat from public.itens where slug = f->>'slug';
            if found then peso := peso + coalesce(fcat.ocupa, 0) * greatest(1, coalesce((f->>'quantidade')::numeric, 1)); end if;
            -- RECIPIENTE NUNCA EMPILHA (03/12/2026): somar uma mochila a outra
            -- apagava a instância e deixava o conteúdo dela sem dono (Nihil).
            if f->>'slug' = it->>'slug' and junta is null
               and not (coalesce(cat.armazena, 0) > 0)
               and not exists (select 1 from unnest(itens) y where y->>'containerId' = it->>'instanceId')
               and not exists (select 1 from jsonb_object_keys(f) kk where kk <> all(basicas))
               and not exists (select 1 from jsonb_object_keys(it) kk where kk <> all(basicas)) then
              junta := k;
            end if;
          end loop;
          continue when junta is null and usadas >= public._menestrel_casas_do_porte(ccat.porte, ccat.armazena);
          if peso + coalesce(cat.ocupa, 0) * qtd <= ccat.armazena then
            achou := j;
            exit;
          end if;
          -- PILHA DIVIDIDA (04/12/2026): anota quanto cabe aqui.
          if qtd > 1 and coalesce(cat.ocupa, 0) > 0 and not (coalesce(cat.armazena, 0) > 0)
             and not exists (select 1 from jsonb_object_keys(it) kk where kk <> all(basicas)) then
            cabe := floor((ccat.armazena - peso) / cat.ocupa + 0.0001);
            if cabe > 0 then
              parc_j := parc_j || j; parc_n := parc_n || cabe; parc_junta := parc_junta || coalesce(junta, 0);
            end if;
          end if;
        end loop;
        -- Nenhum recipiente para a pilha inteira, mas a soma deles basta: divide.
        if achou is null and coalesce(array_length(parc_j, 1), 0) > 0
           and (select sum(x) from unnest(parc_n) x) >= qtd then
          resto := qtd;
          for k in 1 .. array_length(parc_j, 1) loop
            exit when resto <= 0;
            pega := least(resto, parc_n[k]);
            if parc_junta[k] > 0 then
              itens[parc_junta[k]] := jsonb_set(itens[parc_junta[k]], '{quantidade}',
                to_jsonb(greatest(1, coalesce((itens[parc_junta[k]]->>'quantidade')::numeric, 1)) + pega));
            else
              itens := array_append(itens, (it || jsonb_build_object(
                'instanceId', (it->>'instanceId') || '~r' || k,
                'quantidade', pega,
                'containerId', itens[parc_j[k]]->>'instanceId')) - 'casa');
            end if;
            resto := resto - pega;
          end loop;
          itens := itens[1:i-1] || itens[i+1:];
          continue;
        end if;
        if achou is not null then
          if junta is not null then
            itens[junta] := jsonb_set(itens[junta], '{quantidade}',
              to_jsonb(greatest(1, coalesce((itens[junta]->>'quantidade')::numeric, 1)) + qtd));
            itens := itens[1:i-1] || itens[i+1:];
            continue;
          else
            itens[i] := jsonb_set(it, '{containerId}', to_jsonb(itens[achou]->>'instanceId'));
          end if;
        elsif coalesce(cat.grupo, '') = 'Armas' and qtd = 1 then
          -- Nenhum recipiente: a arma vai para a mão livre (03/12/2026).
          d_ocup := false; e_ocup := false; dois_ocup := false;
          for k in 1 .. array_length(itens, 1) loop
            f := itens[k];
            continue when k = i or not coalesce((f->>'equipado')::boolean, false)
              or coalesce(f->>'slot', '') not in ('mao_d', 'mao_e');
            if f->>'slot' = 'mao_d' then d_ocup := true; else e_ocup := true; end if;
            select * into fcat from public.itens where slug = f->>'slug';
            if found and coalesce(fcat.maos_outras, 1) = 2 then dois_ocup := true; end if;
          end loop;
          mao := null;
          if coalesce(cat.maos_outras, 1) = 2 then
            if not d_ocup and not e_ocup then mao := 'mao_d'; end if;
          elsif not dois_ocup then
            if not d_ocup then mao := 'mao_d'; elsif not e_ocup then mao := 'mao_e'; end if;
          end if;
          if mao is not null then
            itens[i] := it || jsonb_build_object('slot', mao, 'equipado', true, 'containerId', null);
          end if;
        end if;
      end if;
    end if;
    i := i + 1;
  end loop;
  return jsonb_set(p_inv, '{itens}', coalesce(to_jsonb(itens), '[]'::jsonb));
end;
$function$;
