-- 01/01/2027 — usuário: "Vamos remover completamente o sistema de limite de mãos
-- por raça, isso quer dizer que um item só terá um valor fixo para uso de mãos
-- para todas as raças"; e, perguntado se as colunas deviam ser apagadas: "Sim."
-- A regra já lia só maos_outras desde 06/10/2026 (getMaosRequeridas). Conferido
-- antes: os 164 itens com mãos têm maos_outras preenchida; nenhuma view,
-- política, índice ou restrição cita as duas colunas. A função
-- salvar_item_historia grava em itens_historia, que NÃO é mexida aqui.
-- Sem volta: os valores por raça (diferentes em 67 itens) se perdem. Cópias
-- antigas ficam nas tabelas backup_* que já existiam.
ALTER TABLE public.itens DROP COLUMN IF EXISTS maos_pequenino, DROP COLUMN IF EXISTS maos_anao;
