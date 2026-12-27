-- 27/12/2026 — o "Aberta" Sim | Não da Loja do Mestre saiu (usuário: "o que diz
-- se a loja está aberta é o símbolo de cadeado da linha"). Loja que estava
-- fechada pelo controle antigo (ativo = false) ficaria fechada sem botão para
-- reabrir. Aqui ela passa a ativo = true com TODAS as fileiras fechadas: para
-- o jogador nada muda (continua sem vender), e o Mestre reabre pelos cadeados.
-- Na data, era uma só: Deiamon, na mesa 24.
UPDATE historias h
SET estoque_loja = jsonb_set(h.estoque_loja, '{comercios}', (
  SELECT jsonb_agg(
    CASE WHEN (c ->> 'ativo')::boolean IS FALSE THEN
      c || jsonb_build_object(
        'ativo', true,
        'fileiras', (
          SELECT COALESCE(jsonb_agg(false), '[]'::jsonb)
          FROM generate_series(0, GREATEST(
            COALESCE(jsonb_array_length(c -> 'fileiras'), 0) - 1,
            COALESCE((SELECT max(COALESCE((i.v ->> 'casa')::int, i.ord::int - 1)) / 10
                      FROM jsonb_array_elements(COALESCE(c -> 'itens', '[]'::jsonb)) WITH ORDINALITY i(v, ord)), 0)
          ))
        ))
    ELSE c END ORDER BY ord)
  FROM jsonb_array_elements(h.estoque_loja -> 'comercios') WITH ORDINALITY x(c, ord)
))
WHERE EXISTS (
  SELECT 1 FROM jsonb_array_elements(h.estoque_loja -> 'comercios') c WHERE (c ->> 'ativo')::boolean IS FALSE
);
