-- ============================================================
-- entidades-tres-classes-2026-12-03.sql
-- ============================================================
-- Pedido do usuário (03/12/2026): "A classificação das entidades será apenas
-- 'Deus (Sevides, Morrigalti), Titã (Luz, Gênese), Daimon (Planindea,
-- Simônio)'". As classes deixam de ser deus · deusa · tita · principe ·
-- princesa e passam a ser deus · tita · daimon (01-core/entidades.jsx,
-- ENTIDADE_CLASSES). Escolha do usuário para os 12 príncipes e princesas
-- (Antredom, Branaxis… Vouxiz): Deus, como Morrigalti. Deusa vira Deus.
-- Resultado: as 26 entidades cadastradas ficam como Deus.
-- ============================================================

update catalogo_mundo
   set dados = jsonb_set(dados, '{classe}', '"deus"'),
       updated_at = now()
 where tipo = 'entidade'
   and dados->>'classe' in ('deusa', 'principe', 'princesa');
