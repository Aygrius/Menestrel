-- 29/11/2026 — obstáculos do campo de batalha (cobertura). [{x,y,w,h,tipo}] em células.
alter table public.batalhas add column if not exists obstaculos jsonb;
