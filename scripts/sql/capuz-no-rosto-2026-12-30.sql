-- 30/12/2026 — Pedido do usuário: 'O item "Capuz" deve ficar na casa "Rosto".'
-- Desfaz, só para o capuz, a subida para a Cabeça de 30/10/2026. A base do
-- cliente (src/01-core/bases-item.jsx) mudou junto.
UPDATE public.itens SET slot_equip = 'rosto'
 WHERE slug IN ('capuz_algodao', 'capuz_couro', 'capuz_seda') AND slot_equip = 'cabeca';
