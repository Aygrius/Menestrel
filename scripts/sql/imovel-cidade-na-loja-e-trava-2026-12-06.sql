-- ============================================================
-- O imóvel: a cidade já na Loja, e o servidor trava o imóvel longe
-- 06/12/2026
-- ============================================================
-- Pedido do usuário: "Coloque a cidade do imóvel já na loja. Faça o servidor
-- impedir usar o imóvel longe."
--
-- 1. A COMPRA NA LOJA CARIMBA A CIDADE. A Loja só abre na cidade onde a mesa
--    está (get_loja_pj, 28/10/2026), então o imóvel comprado fica nela: o
--    _menestrel_comprar_item_nucleo grava `cidade` = historias.data_jogo_atual
--    ->>'local' na instância. E o imóvel nunca empilha (uma instância por
--    unidade), como o "Dar item" do Mestre — dois moinhos são dois lugares.
--    A troca é feita por replace na definição viva da função, que confere
--    cada trecho (se o trecho mudou, o script para e nada se aplica).
--
-- 2. O SERVIDOR TRAVA O IMÓVEL LONGE. Gatilho em personagens.inventario: se
--    a gravação muda o imóvel (vender, dar, largar) ou qualquer coisa guardada
--    nele (por, tirar, usar) e o personagem não está na cidade dele, recusa
--    com 'imovel_longe'. "Onde o personagem está" é a mesma conta da tela: o
--    lugar da mesa (data_jogo_atual.local da história mais recente), senão
--    personagens.localizacao. Imóvel sem cidade conta como longe. Preencher a
--    cidade vazia não é uso. Ficam de fora o Mestre da mesa e as gravações
--    sem usuário (rotinas do próprio banco).
--
-- Desfazer: drop trigger personagens_inventario_imovel_longe on public.personagens;
--   e recriar o núcleo pelo script anterior dele.
-- ============================================================

-- ── 1. O núcleo da compra ───────────────────────────────────
do $do$
declare
  src text;
  troca text[][] := array[
    array[E'  v_c                int;\nBEGIN',
          E'  v_c                int;\n  -- A cidade da mesa: o imóvel comprado fica nela (06/12/2026).\n  v_cidade           text;\nBEGIN'],
    array[E'  SELECT id, COALESCE(estoque_loja, \'[]\'::jsonb)\n    INTO v_historia_id, v_estoque_raw\n',
          E'  SELECT id, COALESCE(estoque_loja, \'[]\'::jsonb), btrim(COALESCE(data_jogo_atual->>\'local\', \'\'))\n    INTO v_historia_id, v_estoque_raw, v_cidade\n'],
    array[E'  IF v_equipavel OR v_tem_conteudo THEN',
          E'  -- O imóvel nunca empilha: cada um é um lugar (06/12/2026).\n  IF v_equipavel OR v_tem_conteudo OR v_cat.grupo = \'Propriedades\' THEN'],
    array[E'''slot'', null, ''containerId'', v_target_container, ''observacao'', null));\n\n      IF v_tem_conteudo THEN',
          E'''slot'', null, ''containerId'', v_target_container, ''observacao'', null)\n        || CASE WHEN v_cat.grupo = ''Propriedades'' AND v_cidade <> ''''\n                THEN jsonb_build_object(''cidade'', v_cidade) ELSE ''{}''::jsonb END);\n\n      IF v_tem_conteudo THEN']
  ];
  i int;
begin
  src := pg_get_functiondef('public._menestrel_comprar_item_nucleo'::regproc);
  if position('v_cidade' in src) > 0 then
    raise notice 'núcleo já tem a cidade — nada a fazer';
    return;
  end if;
  for i in 1 .. array_length(troca, 1) loop
    if (length(src) - length(replace(src, troca[i][1], ''))) / length(troca[i][1]) <> 1 then
      raise exception 'trecho % não encontrado uma vez só no núcleo', i;
    end if;
    src := replace(src, troca[i][1], troca[i][2]);
  end loop;
  execute src;
end
$do$;

-- ── 2. A trava do imóvel longe ──────────────────────────────
-- Para cada instância do inventário, o imóvel mais perto na cadeia de
-- recipientes (ela mesma, se for imóvel) e a cidade dele.
create or replace function public._menestrel_imovel_de_cada_item(inv jsonb)
returns table(instance_id text, imovel_id text, cidade text)
language sql stable
set search_path = ''
as $$
  with recursive its as (
    select x ->> 'instanceId' as id, nullif(x ->> 'containerId', '') as cont, x ->> 'slug' as slug,
           btrim(coalesce(x ->> 'cidade', '')) as cidade
    from jsonb_array_elements(
      case when jsonb_typeof(inv -> 'itens') = 'array' then inv -> 'itens' else '[]'::jsonb end) x
  ),
  sobe(id, atual, passos) as (
    select id, id, 0 from its
    union all
    select s.id, i.cont, s.passos + 1
    from sobe s join its i on i.id = s.atual
    where i.cont is not null and s.passos < 20
  )
  select distinct on (s.id) s.id, p.id, p.cidade
  from sobe s
  join its p on p.id = s.atual
  join public.itens c on c.slug = p.slug and c.grupo = 'Propriedades'
  order by s.id, s.passos;
$$;

create or replace function public._menestrel_imovel_longe()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_mestre uuid;
  v_local  text;
  v_imovel text;
  v_cidade text;
begin
  if new.inventario is not distinct from old.inventario or v_uid is null then
    return new;
  end if;

  select h.mestre_id, btrim(coalesce(h.data_jogo_atual ->> 'local', ''))
    into v_mestre, v_local
    from public.historias h
   where new.id = any(h.protagonista_ids)
   order by h.created_at desc
   limit 1;
  if v_mestre is not distinct from v_uid then
    return new;   -- o Mestre da mesa mexe onde quiser
  end if;
  if coalesce(v_local, '') = '' then
    v_local := btrim(coalesce(new.localizacao, ''));
  end if;

  -- O que mudou (sem contar o preenchimento da cidade) e mora num imóvel
  -- longe, antes ou depois da gravação.
  with velho as (
    select x ->> 'instanceId' as id, x - 'cidade' as j
    from jsonb_array_elements(case when jsonb_typeof(old.inventario -> 'itens') = 'array' then old.inventario -> 'itens' else '[]'::jsonb end) x
  ), novo as (
    select x ->> 'instanceId' as id, x - 'cidade' as j
    from jsonb_array_elements(case when jsonb_typeof(new.inventario -> 'itens') = 'array' then new.inventario -> 'itens' else '[]'::jsonb end) x
  ), mudou as (
    select coalesce(v.id, n.id) as id
    from velho v full join novo n on n.id = v.id
    where v.j is distinct from n.j
  ), lugar as (
    select * from public._menestrel_imovel_de_cada_item(old.inventario)
    union
    select * from public._menestrel_imovel_de_cada_item(new.inventario)
  )
  select l.imovel_id, l.cidade into v_imovel, v_cidade
    from mudou m join lugar l on l.instance_id = m.id
   where l.cidade = '' or lower(l.cidade) <> lower(coalesce(v_local, ''))
   limit 1;

  if v_imovel is not null then
    raise exception 'imovel_longe'
      using errcode = 'P0001',
            hint = case when v_cidade = '' then 'Este imóvel ainda não tem cidade — quem define é o Mestre.'
                        else 'O imóvel fica em ' || v_cidade || ' — daqui você só pode ver.' end;
  end if;
  return new;
end;
$$;

drop trigger if exists personagens_inventario_imovel_longe on public.personagens;
create trigger personagens_inventario_imovel_longe
  before update of inventario on public.personagens
  for each row execute function public._menestrel_imovel_longe();
