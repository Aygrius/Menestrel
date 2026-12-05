-- ============================================================
-- COMBATE, os restos — a distância do saque (05/12/2026)
-- ============================================================
-- Usuário (05/12/2026): "Pode seguir pelo 3." — os defeitos do combate que
-- sobraram da avaliação de 04/12. A maior parte é só da tela
-- (src/12-batalha/avaliacao-combate-2026-12-05.test.js); este é o do banco.
--
-- _menestrel_distancia_tabuleiro (usada por saquear_criatura) conferia a
-- posição contra um tabuleiro de 60 colunas; o tabuleiro tem 80 (TAB_COLS,
-- 12-batalha/tabuleiro.jsx). Com o token em x >= 59 a função devolvia NULL
-- ("posição inválida"), e saquear_criatura PULA a checagem de distância
-- quando ela é nula: do terço direito do campo saqueava-se de qualquer
-- distância. Agora a largura é 80.
--
-- Remendo sobre a função do banco, conferindo o trecho. Idempotente.
-- ============================================================
do $$
declare d text; n int;
  de text := 'OR ax < 0 OR ax + 2 > 60 OR ay < 0 OR ay + 2 > 44
     OR bx < 0 OR bx + 2 > 60 OR by_ < 0 OR by_ + 2 > 44';
  para text := 'OR ax < 0 OR ax + 2 > 80 OR ay < 0 OR ay + 2 > 44
     OR bx < 0 OR bx + 2 > 80 OR by_ < 0 OR by_ + 2 > 44';
begin
  d := pg_get_functiondef('public._menestrel_distancia_tabuleiro(jsonb, jsonb)'::regprocedure);
  if position(para in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, de, ''))) / length(de);
  if n <> 1 then raise exception 'trecho achado % vez(es), esperava 1', n; end if;
  execute replace(d, de, para);
end $$;

-- Conferência: a 3 casas de distância, na coluna 70 (antes: NULL).
--   select public._menestrel_distancia_tabuleiro('{"pos":{"x":70,"y":10}}', '{"pos":{"x":74,"y":10}}');  -- 3
