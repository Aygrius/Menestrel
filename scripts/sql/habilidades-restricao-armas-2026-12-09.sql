-- ============================================================
-- habilidades.restricao_armas — a restrição de arma da habilidade
-- ============================================================
-- 09/12/2026, usuário: "Em habilidades falta colocar grupo, restrição de
-- armadura, restrição de arma" e, sobre a restrição de arma não existir no
-- banco, "Se não existe, vamos criar."
--
-- Formato: as SIGLAS dos grupos de arma separadas por vírgula ("CL, CM"),
-- o mesmo de tecnicas.grupo_armas, que o app já lê (gruposDeArmaPorExtenso,
-- 09-bestiario). Vazio/null = nenhuma restrição. A restrição de armadura
-- segue na coluna `restricao` (letras L/M/P, e N = exige compra).
--
-- Só a coluna: nenhuma habilidade ganha valor aqui — quem preenche é o
-- editor do catálogo (campo "Restrição de arma").
alter table public.habilidades add column if not exists restricao_armas text;

comment on column public.habilidades.restricao_armas is
  'Siglas dos grupos de arma que atrapalham a habilidade, separadas por vírgula (como tecnicas.grupo_armas). Null = nenhuma. 09/12/2026.';
