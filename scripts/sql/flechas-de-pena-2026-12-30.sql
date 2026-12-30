-- ============================================================================
-- FLECHAS DE PENA (30/12/2026)
-- ============================================================================
-- Usuário: "Um equipamento feita com uma pena específica, dá a ela o bônus
-- elemental. Pena: comum. Pena podre: contra criaturas celestiais. Pena arcana:
-- contra mortos-vivos. Pena sagrada: contra criaturas infernais. Pena profana:
-- contra criaturas civilizadas. Pena titânica: contra criaturas místicas."
--
-- A única receita que leva pena é a da Flecha. Cada pena faz a SUA flecha —
-- um item próprio, como as envenenadas: é pelo slug que o inventário empilha,
-- que o arco escolhe a munição e que a batalha a gasta.
--   itens.contra_tipo: a classe de criatura (criaturas.tipo) contra a qual o
--   item bate mais forte. O quanto mora no código (BONUS_CONTRA_TIPO_PCT,
--   01-core/game-data.jsx): +10%, o degrau da vantagem elemental.
-- A Flecha comum volta a pedir só a Pena comum (era "2 Penas quaisquer").
-- ============================================================================
begin;

alter table public.itens add column if not exists contra_tipo text;
comment on column public.itens.contra_tipo is
  'Classe de criatura (criaturas.tipo) contra a qual o item causa mais dano. Ver bonusContraTipo (01-core/game-data.jsx).';

create temp table _fp (chave text, pena text, nome text, tipo text, alvo text, preco int) on commit drop;
insert into _fp values
 ('podre',    'pena_podre',     'Flecha Podre',    'Celestial',  'as criaturas celestiais',  2),
 ('arcana',   'pena_mistica',   'Flecha Arcana',   'Morto',      'os mortos-vivos',          2),
 ('sagrada',  'pena_celestial', 'Flecha Sagrada',  'Infernal',   'as criaturas infernais',   11),
 ('profana',  'pena_demoniaca', 'Flecha Profana',  'Civilizado', 'as criaturas civilizadas', 11),
 ('titanica', 'pena_draconica', 'Flecha Titânica', 'Místico',    'as criaturas místicas',    11);

insert into public.itens (slug, nome, grupo, ocupa, tipo, valor_latao, origem, icone, base, magico, contra_tipo, descricao)
select 'flecha_' || f.chave, f.nome, i.grupo, i.ocupa, i.tipo, f.preco, i.origem, i.icone, i.base, false, f.tipo,
       'A ' || lower(f.nome) || ' é uma flecha de ponta de ferro com ' || lower(p.nome) || ' na cauda, que fere mais '
         || f.alvo || '.'
from _fp f
join public.itens i on i.slug = 'flecha'
join public.itens p on p.slug = f.pena
on conflict (slug) do update set contra_tipo = excluded.contra_tipo;

-- A Flecha comum: só a Pena comum.
update public.receitas
   set materiais = '[{"slug":"lenha","qtd":1},{"slug":"pena","qtd":2},{"slug":"ferro","qtd":1},{"slug":"equipamento_de_artesao","qtd":1,"ferramenta":true}]'::jsonb,
       atualizado_em = now()
 where resultado_slug = 'flecha';

-- A receita de cada uma: a da Flecha, com a pena dela.
insert into public.receitas (resultado_slug, habilidade_key, dificuldade, aprende_com, minutos, rende, testes, materiais)
select 'flecha_' || f.chave, r.habilidade_key, r.dificuldade, r.aprende_com, r.minutos, r.rende, r.testes,
       jsonb_build_array(jsonb_build_object('slug', 'lenha', 'qtd', 1), jsonb_build_object('slug', f.pena, 'qtd', 2),
         jsonb_build_object('slug', 'ferro', 'qtd', 1),
         jsonb_build_object('slug', 'equipamento_de_artesao', 'qtd', 1, 'ferramenta', true))
from _fp f join public.receitas r on r.resultado_slug = 'flecha'
on conflict (resultado_slug) do update set materiais = excluded.materiais, atualizado_em = now();

-- A "Receita de …" de cada uma.
insert into public.itens (slug, nome, grupo, base, tipo, ocupa, origem, icone, valor_latao, descricao, magico)
select 'receita_flecha_' || f.chave, 'Receita de ' || f.nome, 'Itens', 'pergaminho', 'S', 0.1, 'Comum', 'ti-file-text', 1,
       'Instruções para fabricar ' || f.nome || ': os materiais, as medidas e a ordem do trabalho. '
         || 'Quem a tem na mochila pode tentar na bancada; a receita não se gasta.', false
from _fp f
on conflict (slug) do nothing;

commit;
