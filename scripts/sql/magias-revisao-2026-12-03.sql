-- ============================================================
-- magias-revisao-2026-12-03.sql — já aplicado
-- ============================================================
-- Revisão dos personagens Yuldrous, Eco e Nihil (03/12/2026); o usuário,
-- sobre as magias com números diferentes do texto: "Arrume." A conta do motor
-- (valorDiretoNoNivel): |dano_base| + posição do nível (1,3,5,7,9 → 0..4) ×
-- multiplicador. Junto vai a mudança do motor (condicoesDaMagiaB, batalha.jsx):
-- a energia/ação da condição vale como escrita (uma vez, ou por N rodadas), e
-- a duração "Variável" usa as rodadas do texto do nível.
--
--   Velocidade    texto 2/4/6/8/10      → dano_base 2 (multiplicador 2)
--   Bola de Fogo  texto 12/18/24/30/36  → dano_base −12, multiplicador 6;
--                 sem −1 EF por 3 rodadas e −5 EH (não estão no texto; o
--                 "mais N na EF" cresce por nível e condição não cresce)
--   Bênção        texto +1..+5 colunas e +5..+25 EH
--                 → afeta ataque, 1 + 1 por nível, por 10 rodadas; +5 EH uma
--                 vez (a EH não cresce por nível — condição é fixa)
--   Medo          texto "duração de 1..5 rodadas" → sem ações (ação −9) pelas
--                 rodadas do nível
--   Sono          texto "altera condições do sono" (não há sono na batalha)
--                 → interpretativa: forma Indireta, sem efeito automático
--                 (antes o registro antigo paralisava o alvo)
-- ============================================================

update magias set dano_base = 2, multiplicador = 2 where key = 'velocidade';
update magias set dano_base = -12, multiplicador = 6, condicoes = '[]'::jsonb where key = 'bola_de_fogo';
update magias set afeta = 'ataque', dano_base = 1, multiplicador = 1,
       condicoes = '[{"chave":"energia_heroica","valor":5,"rodadas":1}]'::jsonb where key = 'bencao';
update magias set condicoes = '[{"chave":"acao","valor":-9,"rodadas":1}]'::jsonb where key = 'medo';
update magias set forma = 'Indireta', afeta = null, dano_base = null, multiplicador = null, condicoes = '[]'::jsonb where key = 'sono';
