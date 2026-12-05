-- ============================================================
-- DESEQUIPAR, SAQUE RÁPIDO E CARGA DO ANIMAL VOLTAM A FUNCIONAR (05/12/2026)
-- ============================================================
-- Item 2 da avaliação de 04/12/2026 (usuário, 05/12: "Faça o recomendado
-- primeiro." / "Pode."). O gatilho de "nenhum item solto" (03/12) mais o
-- "equipa primeiro" (03/12) desfaziam três ações da tela — conferido
-- chamando _menestrel_guardar_soltos com inventários de teste:
--
--   · DESEQUIPAR: a adaga saía da mão, ficava solta nesta gravação, e o
--     "equipa primeiro" a punha de volta na mão livre (a que ela acabara de
--     deixar). Não dava para desequipar arma nem armadura de uma unidade.
--   · SAQUE RÁPIDO: a peça no saque fica { slot: 'saque_e', equipado: false,
--     containerId: null } — para o gatilho, "solta" — e ia para a mão.
--   · CARGA DO ANIMAL: a peça no lombo fica com `animal_id` e sem
--     containerId — "solta" também — e voltava para a mão ou para a mochila
--     do DONO, ainda marcada como do bicho.
--
-- DUAS CORREÇÕES:
--
--  1. Saque rápido e animal são LUGARES, como a mão e o recipiente: quem
--     está num deles não está solto (_menestrel_item_solto).
--
--  2. O "equipa primeiro" e o "sem recipiente, a arma vai para a mão" valem
--     para o item que CHEGA — o pedido era "ao pegar um item ele é equipado
--     automaticamente". O item que já era do personagem e ficou solto agora
--     (foi desequipado, saiu de um recipiente) vai para um recipiente; sem
--     recipiente com espaço, a gravação é recusada com 'sem_recipiente', como
--     qualquer outra — em vez de voltar calada para a mão.
--     "Chega" = o instanceId não existia no inventário de antes.
--
-- A função é remendada sobre o que está no banco (como equipa-primeiro),
-- com conferência de que cada trecho foi achado uma vez. Idempotente.
-- ============================================================

create or replace function public._menestrel_item_solto(it jsonb)
returns boolean
language sql immutable set search_path = ''
as $$
  select coalesce(it->>'containerId', '') = ''
     and coalesce((it->>'equipado')::boolean, false) = false
     and coalesce((it->>'vestido')::boolean, false) = false
     and coalesce((it->>'montado')::boolean, false) = false
     and coalesce(it->>'anuncio_id', '') = ''
     -- 05/12/2026: o saque rápido e o lombo do animal são lugares.
     and coalesce(it->>'slot', '') not in ('saque_d', 'saque_e')
     and coalesce(it->>'animal_id', '') = '';
$$;

do $$
declare
  d text;
  n int;
  pares text[][] := array[
    array[
      $a$  antes_soltos text[] := '{}';$a$,
      $b$  antes_soltos text[] := '{}';
  antes_ids text[] := '{}'; chegou boolean;$b$],
    array[
      $a$x where public._menestrel_item_solto(x);$a$,
      $b$x where public._menestrel_item_solto(x);
    select coalesce(array_agg(x->>'instanceId'), '{}') into antes_ids
      from jsonb_array_elements(p_antes->'itens') x;$b$],
    array[
      $a$        qtd := greatest(1, coalesce((it->>'quantidade')::numeric, 1));$a$,
      $b$        qtd := greatest(1, coalesce((it->>'quantidade')::numeric, 1));
        -- SÓ QUEM CHEGA EQUIPA (05/12/2026): o que já era do personagem vai para o recipiente.
        chegou := p_antes is null or not ((it->>'instanceId') = any(antes_ids));$b$],
    array[
      $a$        if qtd = 1 and coalesce(cat.categoria_equip, '') in ('arma', 'armadura')$a$,
      $b$        if chegou and qtd = 1 and coalesce(cat.categoria_equip, '') in ('arma', 'armadura')$b$],
    array[
      $a$        elsif coalesce(cat.grupo, '') = 'Armas' and qtd = 1 then$a$,
      $b$        elsif chegou and coalesce(cat.grupo, '') = 'Armas' and qtd = 1 then$b$]
  ];
  i int;
begin
  d := pg_get_functiondef('public._menestrel_guardar_soltos(jsonb, jsonb)'::regprocedure);
  if position('SÓ QUEM CHEGA EQUIPA' in d) > 0 then return; end if;
  for i in 1 .. array_length(pares, 1) loop
    n := (length(d) - length(replace(d, pares[i][1], ''))) / length(pares[i][1]);
    if n <> 1 then
      raise exception 'trecho % achado % vez(es), esperava 1: %', i, n, pares[i][1];
    end if;
    d := replace(d, pares[i][1], pares[i][2]);
  end loop;
  execute d;
end $$;

-- ── Conferência ──────────────────────────────────────────────────────
-- Com uma adaga (arma de uma mão) e uma mochila vestida, chamando
-- _menestrel_guardar_soltos(depois, antes):
--   1) desequipar a adaga            → containerId = a mochila;
--   2) desequipar sem recipiente     → continua solta (o gatilho recusa);
--   3) adaga que CHEGA, mão livre    → equipada (como antes);
--   4) adaga no saque_e              → fica no saque;
--   5) adaga no animal (animal_id)   → fica no animal.
