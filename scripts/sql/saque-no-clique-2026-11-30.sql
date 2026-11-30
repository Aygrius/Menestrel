-- 30/11/2026 — usuário: "A armadura natural não será um item saqueado. Vamos
-- mudar o sistema de saque: assim que um combatente morrer, será possível
-- clicar nele para saquear e escolher os itens que você quer. Então pode
-- remover todos os itens saqueados do inventário e loja dos personagens atuais."
--
-- 1. O fim da batalha NÃO manda mais o saque para a loja (encerrar_batalha
--    deixa de chamar _menestrel_saque_da_batalha). O saque é só o da janela,
--    aberta no clique no caído.
-- 2. saquear_criatura recusa a armadura natural (conjunto *-natural), como já
--    recusava a arma natural (grupo Livre).
-- 3. Os anúncios que vieram do saque saem da loja de Haafel (história 13):
--    49–57, o do Nenrode (anunciado pelo Aldren em 08/11), e 64–71, o da Mocna
--    (de graça, 29/11). Conferido antes: nenhum item saqueado estava em
--    inventário (nenhuma batalha tem `saqueado`, nenhum item aponta para esses
--    anúncios).
do $$
declare d text;
begin
  d := pg_get_functiondef('public.encerrar_batalha(bigint)'::regprocedure);
  if position('perform public._menestrel_saque_da_batalha' in d) > 0 then
    d := replace(d, '  perform public._menestrel_saque_da_batalha(b.historia_id, b.participantes, b.log);' || chr(10), '');
    if position('_menestrel_saque_da_batalha' in d) > 0 then raise exception 'encerrar_batalha: chamada não removida'; end if;
    execute d;
  end if;

  d := pg_get_functiondef('public.saquear_criatura(bigint,bigint,text,text,integer)'::regprocedure);
  if position('-natural' in d) = 0 then
    d := replace(d, $a$IF NOT FOUND OR COALESCE(v_cat.grupo_armas, '') = 'Livre' THEN$a$,
                    $a$IF NOT FOUND OR COALESCE(v_cat.grupo_armas, '') = 'Livre' OR COALESCE(v_cat.conjunto, '') LIKE '%-natural' THEN$a$);
    if position('-natural' in d) = 0 then raise exception 'saquear_criatura: regra não aplicada'; end if;
    execute d;
  end if;
end $$;

delete from public.anuncios_loja
 where historia_id = 13
   and id in (49, 50, 51, 52, 53, 54, 55, 56, 57, 64, 65, 66, 67, 68, 69, 70, 71);
