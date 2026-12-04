-- ============================================================
-- SEM RECIPIENTE, A ARMA VAI PARA A MÃO LIVRE (03/12/2026)
-- ============================================================
-- Usuário: "Mas o porrete pode ser equipado." A regra de nenhum item solto
-- é "ou ele fica em algum item de armazenamento, ou ele fica equipado"; o
-- gatilho só tentava o recipiente e recusava a arma mesmo com a mão livre.
-- Agora, quando nenhum recipiente cabe, a ARMA (grupo Armas, uma unidade)
-- vai para a mão livre: a direita primeiro, depois a esquerda. A de duas
-- mãos (maos_outras = 2) precisa das duas livres; com uma arma de duas mãos
-- já empunhada, nenhuma mão está livre. Sem mão livre, segue a recusa
-- 'sem_recipiente' de sempre.
--
-- Substitui _menestrel_guardar_soltos (a versão anterior é a da revisão em
-- nenhum-item-solto-2026-12-03.sql, com o "recipiente nunca empilha").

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
  d_ocup boolean; e_ocup boolean; dois_ocup boolean; mao text;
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
        achou := null; junta := null;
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
          continue when peso + coalesce(cat.ocupa, 0) * qtd > ccat.armazena;
          continue when junta is null and usadas >= public._menestrel_casas_do_porte(ccat.porte, ccat.armazena);
          achou := j;
          exit;
        end loop;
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
