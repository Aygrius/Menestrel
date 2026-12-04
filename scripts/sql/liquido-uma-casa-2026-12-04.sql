-- ============================================================
-- RECIPIENTE DE LÍQUIDO TEM UMA CASA SÓ (04/12/2026)
-- ============================================================
-- Usuário: "O frasco, e outros itens recipientes de água, só precisam de um
-- campo para 'volume', pois não é possível ter mais de um líquido misturado."
-- Um líquido por recipiente = uma pilha só. O gatilho de nenhum item solto
-- passa a contar 1 casa para recipiente tipo 'L' (a tela: casasDoRecipiente,
-- 01-core/inventario-helpers.jsx); o peso (armazena) segue dizendo quanto cabe.

do $$
declare d text;
begin
  d := pg_get_functiondef('public._menestrel_guardar_soltos'::regproc);
  if position('LÍQUIDO: UMA CASA' in d) > 0 then return; end if;
  d := replace(d,
    'continue when junta is null and usadas >= public._menestrel_casas_do_porte(ccat.porte, ccat.armazena);',
    '-- LÍQUIDO: UMA CASA (04/12/2026).
          continue when junta is null and usadas >= (case when coalesce(ccat.tipo, ''S'') = ''L'' then 1
            else public._menestrel_casas_do_porte(ccat.porte, ccat.armazena) end);');
  if position('LÍQUIDO: UMA CASA' in d) = 0 then
    raise exception 'âncora não encontrada em _menestrel_guardar_soltos';
  end if;
  execute d;
end $$;
