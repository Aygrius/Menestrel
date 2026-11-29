-- 29/11/2026 — usuário: "A EF de todos os personagens e criaturas vai ter um
-- adicional igual ao estágio." EF = ⌈2·√peso + Físico⌉ + Estágio
-- (CriaturaFormulas.energiaFisica, 09-bestiario/criatura-formulas.jsx).
update criaturas
   set energia_fisica = ceil(2 * sqrt(greatest(coalesce(peso, 0), 0)) + coalesce(fisico, 0) - 1e-9)::int
                        + greatest(coalesce(estagio, 0), 0);
