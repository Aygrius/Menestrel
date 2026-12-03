-- ============================================================
-- nenhum-item-solto-2026-12-03.sql
-- ============================================================
-- Pedido do usuário (03/12/2026): "Adicione a seguinte regra, nenhum item pode
-- ficar solto no inventário. Ou ele fica em algum item de armazenamento, ou
-- ele fica equipado." E: "Com exceção de itens que armazenam, claro."
-- Respostas do mesmo dia:
--   · sem recipiente com espaço, a ação é RECUSADA (compra, presente,
--     fabricação, saque…);
--   · o que já está solto hoje é guardado sozinho onde couber (o fim deste
--     script); o que não couber fica solto até o jogador resolver;
--   · podem ficar soltos: os recipientes (quem armazena), os animais, os
--     transportes e as propriedades.
--
-- UM LUGAR SÓ: o gatilho na gravação do inventário. Há ~20 funções no banco
-- que mexem em personagens.inventario (compra, venda, troca, saque, presente)
-- e as telas gravam pelo compare-and-swap; o gatilho vale para todas.
--
-- O QUE ELE FAZ: todo item que FICOU solto nesta gravação (chegou agora, foi
-- desequipado, saiu de um recipiente, teve a pilha dividida) e não é exceção
-- vai para o primeiro recipiente compatível com espaço — os vestidos e
-- equipados primeiro (mochila, algibeira), depois os outros; propriedade e
-- transporte não entram na busca (não andam com o personagem). Já há pilha do
-- mesmo item lá dentro: soma a ela (não gasta casa). Nenhum serve: recusa com
-- 'sem_recipiente' (a dica diz o item).
--
-- A conta espelha podeMoverParaContainer (01-core/inventario-helpers.jsx):
--   · sólido com sólido, líquido com líquido (itens.tipo, S/L);
--   · itens.tipo_item = os grupos aceitos, separados por vírgula;
--   · VOLUME: casas do porte (pequeno 3, médio 6, grande 9, muito grande 15,
--     colossal 30; sem porte, pela escada do peso) contra as instâncias dentro;
--   · PESO: soma de ocupa × quantidade dentro + o do item ≤ armazena.
--
-- Desfazer:
--   drop trigger personagens_inventario_00_guardar on public.personagens;
--   drop function public._menestrel_inventario_guardar_soltos();
--   drop function public._menestrel_guardar_soltos(jsonb, jsonb);
-- (o que o fim do script guardou fica guardado — é só tirar na tela.)
-- ============================================================

create or replace function public._menestrel_casas_do_porte(p_porte text, p_armazena numeric)
returns integer
language sql immutable set search_path = ''
as $$
  select case coalesce(nullif(trim(p_porte), ''),
    case when coalesce(p_armazena, 0) <= 2 then 'pequeno'
         when p_armazena <= 10 then 'medio'
         when p_armazena <= 30 then 'grande'
         when p_armazena <= 75 then 'muito_grande'
         else 'colossal' end)
    when 'pequeno' then 3 when 'medio' then 6 when 'grande' then 9
    when 'muito_grande' then 15 when 'colossal' then 30 else 9 end;
$$;

-- O item está solto (fora de recipiente, sem estar equipado/vestido/montado)?
create or replace function public._menestrel_item_solto(it jsonb)
returns boolean
language sql immutable set search_path = ''
as $$
  select coalesce(it->>'containerId', '') = ''
     and coalesce((it->>'equipado')::boolean, false) = false
     and coalesce((it->>'vestido')::boolean, false) = false
     and coalesce((it->>'montado')::boolean, false) = false
     and coalesce(it->>'anuncio_id', '') = '';
$$;

/* Guarda os itens soltos de `p_inv` que não estavam soltos em `p_antes`
   (null = todos). Devolve o inventário com os que couberam já dentro de um
   recipiente; os que não couberam continuam soltos (quem chama decide). */
create or replace function public._menestrel_guardar_soltos(p_inv jsonb, p_antes jsonb)
returns jsonb
language plpgsql stable set search_path = ''
as $$
declare
  itens jsonb[];
  i int; j int; k int;
  it jsonb; c jsonb; f jsonb;
  cat record; ccat record; fcat record;
  antes_soltos text[] := '{}';
  aceitos text[];
  usadas int; peso numeric; qtd numeric;
  achou int; junta int;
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
      -- Exceções: sem catálogo, quem armazena, animais, transportes, propriedades.
      if found and not (coalesce(cat.armazena, 0) > 0)
         and coalesce(cat.grupo, '') not in ('Animais', 'Transportes', 'Propriedades') then
        qtd := greatest(1, coalesce((it->>'quantidade')::numeric, 1));
        achou := null; junta := null;
        -- Os recipientes, os vestidos/equipados primeiro.
        for j in select ord from (
            select g.ord, (coalesce((itens[g.ord]->>'vestido')::boolean, false)
                        or coalesce((itens[g.ord]->>'equipado')::boolean, false)) as no_corpo
              from generate_subscripts(itens, 1) g(ord)) o
            order by o.no_corpo desc, o.ord loop
          c := itens[j];
          continue when j = i or coalesce(c->>'anuncio_id', '') <> '';
          select * into ccat from public.itens where slug = c->>'slug';
          continue when not found or not (coalesce(ccat.armazena, 0) > 0);
          continue when coalesce(ccat.grupo, '') in ('Propriedades', 'Transportes');
          continue when coalesce(cat.tipo, 'S') <> coalesce(ccat.tipo, 'S');
          select coalesce(array_agg(trim(t)), '{}') into aceitos
            from unnest(string_to_array(coalesce(ccat.tipo_item, ''), ',')) t where trim(t) <> '';
          continue when array_length(aceitos, 1) > 0 and not (coalesce(cat.grupo, '') = any(aceitos));
          -- O que já está dentro: casas e peso.
          usadas := 0; peso := 0; junta := null;
          for k in 1 .. array_length(itens, 1) loop
            f := itens[k];
            continue when k = i or coalesce(f->>'containerId', '') <> (c->>'instanceId');
            usadas := usadas + 1;
            select * into fcat from public.itens where slug = f->>'slug';
            if found then peso := peso + coalesce(fcat.ocupa, 0) * greatest(1, coalesce((f->>'quantidade')::numeric, 1)); end if;
            -- Pilha do mesmo item, as duas sem estado próprio: soma.
            if f->>'slug' = it->>'slug' and junta is null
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
            continue;   -- o i agora é o próximo
          else
            itens[i] := jsonb_set(it, '{containerId}', to_jsonb(itens[achou]->>'instanceId'));
          end if;
        end if;
      end if;
    end if;
    i := i + 1;
  end loop;
  return jsonb_set(p_inv, '{itens}', coalesce(to_jsonb(itens), '[]'::jsonb));
end;
$$;

-- O gatilho: guarda o que ficou solto nesta gravação; o que não couber, recusa.
create or replace function public._menestrel_inventario_guardar_soltos()
returns trigger
language plpgsql set search_path = ''
as $$
declare
  resto text;
begin
  if tg_op = 'UPDATE' and new.inventario is not distinct from old.inventario then
    return new;
  end if;
  new.inventario := public._menestrel_guardar_soltos(new.inventario,
    case when tg_op = 'UPDATE' then old.inventario else null end);
  -- Ficou alguém solto que não estava solto antes e não é exceção?
  select coalesce(c.nome, x->>'slug') into resto
    from jsonb_array_elements(coalesce(new.inventario->'itens', '[]'::jsonb)) x
    left join public.itens c on c.slug = x->>'slug'
   where public._menestrel_item_solto(x)
     and c.slug is not null and not (coalesce(c.armazena, 0) > 0)
     and coalesce(c.grupo, '') not in ('Animais', 'Transportes', 'Propriedades')
     and (tg_op = 'INSERT' or not exists (
           select 1 from jsonb_array_elements(coalesce(old.inventario->'itens', '[]'::jsonb)) o
            where o->>'instanceId' = x->>'instanceId' and public._menestrel_item_solto(o)))
   limit 1;
  /* Na CRIAÇÃO não recusa: o personagem nasce com o kit e o livro inicial e
     ainda sem recipiente — guarda o que couber e segue. A regra vale das
     gravações seguintes em diante. */
  if resto is not null and tg_op = 'UPDATE' then
    raise exception 'sem_recipiente'
      using errcode = 'P0001', hint = resto;
  end if;
  return new;
end;
$$;

drop trigger if exists personagens_inventario_00_guardar on public.personagens;
create trigger personagens_inventario_00_guardar
  before insert or update of inventario on public.personagens
  for each row execute function public._menestrel_inventario_guardar_soltos();

-- O que já está solto hoje: guarda onde couber (o que não couber fica).
update public.personagens p
   set inventario = public._menestrel_guardar_soltos(p.inventario, null)
 where jsonb_typeof(p.inventario->'itens') = 'array'
   and public._menestrel_guardar_soltos(p.inventario, null) is distinct from p.inventario;

-- ============================================================
-- REVISÃO (mesmo dia, 03/12/2026) — já aplicada
-- ============================================================
-- Usuário: "Agora que definimos a casa dos itens equipáveis, os únicos itens
-- que podem ficar soltos no inventário são os animais e as propriedades" —
-- e, respondendo: os transportes também. Os RECIPIENTES deixam de ser
-- exceção: a mochila tirada vai para outro recipiente; baú, arca e tonel vão
-- para dentro de um transporte ou propriedade. Mudanças:
--   · _menestrel_item_isento(grupo): Animais, Transportes, Propriedades;
--   · na busca, transportes e propriedades por ÚLTIMO (antes ficavam fora);
--   · um recipiente nunca vai para dentro de si mesmo nem do que carrega
--     (sobe a cadeia de containerId);
--   · o gatilho usa a mesma isenção.
-- O texto completo das funções está no banco (pg_get_functiondef); a versão
-- abaixo é a aplicada.

create or replace function public._menestrel_item_isento(p_grupo text)
returns boolean
language sql immutable set search_path = ''
as $$
  select coalesce(p_grupo, '') in ('Animais', 'Transportes', 'Propriedades');
$$;

-- _menestrel_guardar_soltos e _menestrel_inventario_guardar_soltos: as versões
-- de cima, com (1) `not public._menestrel_item_isento(cat.grupo)` no lugar de
-- `not (armazena > 0) and grupo not in (...)`; (2) a ordem da busca
-- `order by longe, no_corpo desc, ord`, onde longe = o recipiente é Transporte
-- ou Propriedade; (3) o teste de ciclo antes de aceitar o recipiente:
--   sobe := c->>'containerId'; enquanto houver, se sobe = it->>'instanceId'
--   o candidato está dentro do item — pula.

-- ============================================================
-- CORREÇÃO (03/12/2026) — já aplicada: RECIPIENTE NUNCA EMPILHA
-- ============================================================
-- A soma à pilha do mesmo item (o `junta`) aceitava um recipiente: uma
-- mochila solta somava à pilha de outra mochila, a instância sumia e o que
-- estava dentro dela ficava sem dono (Nihil — ver
-- nihil-mochilas-restaurar-2026-12-03.sql). Em _menestrel_guardar_soltos, a
-- condição do `junta` ganhou:
--   and not (coalesce(cat.armazena, 0) > 0)
--   and not exists (select 1 from unnest(itens) y where y->>'containerId' = it->>'instanceId')
