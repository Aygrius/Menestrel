-- ============================================================
-- grupos-profissao-2026-12-03.sql
-- ============================================================
-- Pedido do usuário (03/12/2026): 'Adicione um campo em "Grupo" para
-- identificar a profissão do grupo "Guerreiro, Ladino, Mago, etc"'. O campo
-- novo é dados.profissao (01-core/grupos.jsx, GRUPO_PROFISSOES). Os grupos
-- que já existem recebem a profissão que o tipo sempre implicou
-- (GRUPO_TIPOS): Academia → Guerreiro, Colégio → Mago, Ordem → Sacerdote,
-- Guilda → Ladino, Confraria → Bardo, Trilha → Rastreador. Só onde ainda não
-- há profissão escrita.
-- ============================================================

update catalogo_mundo
   set dados = jsonb_set(dados, '{profissao}', to_jsonb(case dados->>'tipo'
         when 'academia'  then 'Guerreiro'
         when 'colegio'   then 'Mago'
         when 'ordem'     then 'Sacerdote'
         when 'guilda'    then 'Ladino'
         when 'confraria' then 'Bardo'
         when 'trilha'    then 'Rastreador'
       end)),
       updated_at = now()
 where tipo = 'grupo'
   and coalesce(dados->>'profissao', '') = ''
   and dados->>'tipo' in ('academia', 'colegio', 'ordem', 'guilda', 'confraria', 'trilha');
