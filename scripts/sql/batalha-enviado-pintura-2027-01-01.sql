-- 01/01/2027 — usuário: 'Porque na batalha da aventura "As Marcas do Passado"
-- os enviados estão sem imagem?'
-- A batalha 153 (historia 13) começou em 04/12/2026 e guardou em cada
-- participante o caminho da pintura daquele dia: /criaturas/enviado.webp, a
-- pintura única de todos os Enviados. Em 31/12/2026 ela deu lugar a uma por
-- tipo (enviado_menor, enviado_1 … enviado_5) e o arquivo antigo saiu do ar.
-- Aqui o caminho guardado passa a apontar para a pintura do tipo da criatura.
UPDATE public.batalhas b
SET participantes = (
  SELECT jsonb_agg(
    CASE WHEN p->>'foto_url' = '/criaturas/enviado.webp' THEN
      jsonb_set(p, '{foto_url}', to_jsonb('/criaturas/' || CASE lower(p->>'especie')
        WHEN 'enviado menor' THEN 'enviado_menor'
        WHEN 'enviado i' THEN 'enviado_1'
        WHEN 'enviado ii' THEN 'enviado_2'
        WHEN 'enviado iii' THEN 'enviado_3'
        WHEN 'enviado iv' THEN 'enviado_4'
        WHEN 'enviado v' THEN 'enviado_5'
        ELSE 'enviado_1' END || '.webp'))
    ELSE p END ORDER BY ord)
  FROM jsonb_array_elements(b.participantes) WITH ORDINALITY AS t(p, ord)
)
WHERE b.participantes @> '[{"foto_url": "/criaturas/enviado.webp"}]';
