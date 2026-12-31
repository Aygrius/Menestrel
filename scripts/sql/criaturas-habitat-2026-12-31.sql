-- HABITAT DAS CRIATURAS E CÓPIA DO SAQUE (31/12/2026)
-- Usuário: "Adicione no mapa, identificando a região (floresta, rio, mar
-- pradaria, montanha) uma identificação de incidência de criaturas, de acordo
-- com nossa ambientação." A coluna guarda os terrenos onde a criatura vive,
-- separados por vírgula, como `plano` e `elemento`: Floresta, Rio, Mar,
-- Pradaria, Montanha, Deserto, Gelo. O mapa lê daqui.
-- O preenchimento (e a revisão do saque) é de
-- scripts/criaturas/saque-e-habitat-2026-12-31.cjs.
alter table public.criaturas add column if not exists habitat text;
create schema if not exists backups;
create table if not exists backups.criaturas_equipamento_2026_12_31 as
  select id, nome, plano, equipamento from public.criaturas;
