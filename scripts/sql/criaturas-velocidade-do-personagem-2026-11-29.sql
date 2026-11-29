-- 29/11/2026 — usuário: "Faça com que criatura e personagem tenham cálculo de
-- velocidade igual" (escolhida a do personagem; sem limite para os grandes).
-- VB = ⌊11 × altura⌋ + Agilidade, piso 0; sem altura, 1,70 m.
-- Mesma conta de CriaturaFormulas.velocidade (09-bestiario/criatura-formulas.jsx).
update criaturas
   set velocidade = greatest(0, floor(coalesce(nullif(altura, 0), 1.7) * 11)::int + coalesce(agilidade, 0));
