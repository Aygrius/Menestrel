-- ============================================================
-- RECIPIENTE NÃO ENTRA EM RECIPIENTE (03/12/2026)
-- ============================================================
-- Usuário: "No Yuldrous não tem mochila nova." O Mestre deu uma mochila; o
-- gatilho de nenhum item solto a guardou DENTRO da mochila antiga — e a tela
-- não mostra nem aceita recipiente dentro de recipiente (guardarNoRecipiente
-- recusa com motivo 'recipiente'). A mochila nova sumiu da vista, e o porrete
-- dado depois foi para dentro dela.
--
-- Agora o banco segue a tela: um recipiente só entra em Transporte ou
-- Propriedade; sem um deles, fica solto no inventário (não recusa).

do $$
declare d text;
begin
  d := pg_get_functiondef('public._menestrel_guardar_soltos'::regproc);
  if position('recipiente só em transporte' in d) = 0 then
    d := replace(d,
      'continue when not found or not (coalesce(ccat.armazena, 0) > 0);',
      'continue when not found or not (coalesce(ccat.armazena, 0) > 0);
          -- Um recipiente só em transporte ou propriedade (03/12/2026).
          continue when coalesce(cat.armazena, 0) > 0 and coalesce(ccat.grupo, '''') not in (''Transportes'', ''Propriedades'');');
    if position('recipiente só em transporte' in d) = 0 and position('Um recipiente só em transporte' in d) = 0 then
      raise exception 'âncora não encontrada em _menestrel_guardar_soltos';
    end if;
    execute d;
  end if;

  d := pg_get_functiondef('public._menestrel_inventario_guardar_soltos'::regproc);
  if position('c.armazena' in d) = 0 then
    d := replace(d,
      'and c.slug is not null and not public._menestrel_item_isento(c.grupo)',
      'and c.slug is not null and not public._menestrel_item_isento(c.grupo)
     and not (coalesce(c.armazena, 0) > 0)   -- recipiente sem transporte fica solto (03/12/2026)');
    if position('c.armazena' in d) = 0 then
      raise exception 'âncora não encontrada no gatilho';
    end if;
    execute d;
  end if;
end $$;

-- Yuldrous (64): a mochila nova sai de dentro da antiga — com o porrete nela.
update public.personagens
   set inventario = jsonb_set(inventario, '{itens}', (
     select jsonb_agg(case when x->>'instanceId' = '1793923707415-736b0f~1'
                           then x || '{"containerId": null}'::jsonb - 'casa' else x end order by o)
       from jsonb_array_elements(inventario->'itens') with ordinality t(x, o)))
 where id = 64;
