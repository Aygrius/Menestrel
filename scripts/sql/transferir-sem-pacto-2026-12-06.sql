-- scripts/sql/transferir-sem-pacto-2026-12-06.sql
-- ============================================================
-- transfer_item sem o pacto de amizade.
--
-- Pedido do usuário (06/12/2026), depois de "Remove o sistema de amigos.":
-- "O jogador só pode passar item para outros jogadores da mesma mesa que
-- estão na mesma cidade."
--
-- A RPC já trava mesma aventura (aventura_diferente) e mesma cidade
-- (cidade_diferente, por personagens.localizacao). Sai só o bloco do pacto
-- (sem_pacto), que com os amigos fora recusaria toda transferência.
--
-- REVERSÍVEL: recriar a função com o bloco "Pacto de amizade (28/09/2026)"
-- (transfer-item / amigos dos scripts de 28/09/2026).
-- ============================================================

DO $do$
DECLARE
  src text := pg_get_functiondef('public.transfer_item(bigint,bigint,text,jsonb,bigint)'::regprocedure);
  bloco text := $b$  -- Pacto de amizade (28/09/2026): o dono só entrega a um amigo.
  IF NOT v_eh_mestre
     AND NOT EXISTS (
       SELECT 1 FROM public.pactos_amizade pa
        WHERE pa.pj_a = LEAST(p_from_pj_id, p_to_pj_id)
          AND pa.pj_b = GREATEST(p_from_pj_id, p_to_pj_id)
          AND pa.selado) THEN
    RETURN jsonb_build_object('ok', false, 'motivo', 'sem_pacto');
  END IF;
$b$;
BEGIN
  IF position('sem_pacto' in src) = 0 THEN
    RAISE NOTICE 'transfer_item já está sem o pacto — nada a fazer';
    RETURN;
  END IF;
  IF position(bloco in src) = 0 THEN
    RAISE EXCEPTION 'bloco do pacto não encontrado do jeito esperado';
  END IF;
  EXECUTE replace(src, bloco, E'  -- Sem pacto (06/12/2026): basta a mesma mesa e a mesma cidade.\n');
END
$do$;
