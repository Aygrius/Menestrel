-- ============================================================================
-- A CADEIA DE FABRICAÇÃO (30/12/2026)
-- ============================================================================
-- Pedido do usuário: "quero que você monte toda a cadeia de criação, pode criar
-- novos itens para isso. Quero criação de alimentos, roupas, instrumentos
-- musicais, jóias, armaduras, armas, livros, etc." e o exemplo: "madeira é
-- primário, lenha é secundário, flecha é terciário. Para fazer lenha, é preciso
-- usar uma arma do grupo corte. Para fazer flecha, é necessário lenha, um tipo
-- de pena, um tipo de ferro e a habilidade artesanato."
--
-- O nível NÃO se grava: sai da receita (niveisDaCadeia, 01-core/fabricacao.jsx).
-- (Ferro e Vidro queimam Madeira, e não Lenha, para a Flecha ficar no terceiro
--  nível, como no exemplo do usuário.)
-- 1. Primários e intermediários que faltavam (13 itens).
-- 2. Receitas novas e as que o exemplo muda (lenha, flecha).
-- 3. Recipientes cujo material o gerador de 06/10 tirou do NOME ("saco" contém
--    "aco" e pedia Aço; mochila, odre e cantil pediam Lenha): o material certo,
--    pela régua de 31/10 (principal = metade do valor, 1 a 30; secundário 10%, 1 a 10).
-- 4. Equipamentos, transportes, roupas que faltavam e livros, pela mesma régua.
-- 5. A "Receita de …" de cada receita nova (passo 4 de receitas-viram-itens).
-- Receitas de antes: public.backup_receitas_2026_12_30.
-- ============================================================================
begin;

create table if not exists public.backup_receitas_2026_12_30 as select * from public.receitas;

create function pg_temp.q(valor numeric, pct numeric, mat text, teto int) returns int language sql as $$
  select greatest(1, least(teto, round(coalesce(valor, 0) * pct
    / greatest(1, (select coalesce(valor_latao, 1) from public.itens where slug = mat)))))::int $$;
create function pg_temp.m(mat text, qtd int) returns jsonb language sql as $$
  select jsonb_build_object('slug', mat, 'qtd', qtd) $$;
create function pg_temp.f(mat text) returns jsonb language sql as $$
  select jsonb_build_object('slug', mat, 'qtd', 1, 'ferramenta', true) $$;

-- ── 1. Itens novos ──────────────────────────────────────────────────────────
insert into public.itens (slug, nome, grupo, ocupa, tipo, valor_latao, origem, icone, magico, descricao) values
 ('areia', 'Areia', 'Minerais', 0.2, 'S', 1, 'Comum', 'ti-grain', false, 'A areia é um punhado de grãos finos de rio ou de praia, matéria do vidro quando levada ao fogo.'),
 ('argila', 'Argila', 'Minerais', 0.2, 'S', 1, 'Comum', 'ti-droplet-filled', false, 'A argila é um barro fino e pegajoso tirado das margens dos rios, que se molda à mão e endurece no fogo.'),
 ('sal', 'Sal', 'Minerais', 0.2, 'S', 2, 'Comum', 'ti-salt', false, 'O sal é um grão branco tirado da água do mar ou das minas, usado para temperar e conservar a comida.'),
 ('pedra', 'Pedra', 'Minerais', 0.5, 'S', 2, 'Comum', 'ti-mountain', false, 'A pedra é um bloco bruto tirado da pedreira, matéria de estátuas, mós e pederneiras.'),
 ('estanho', 'Estanho', 'Minerais', 0.2, 'S', 5, 'Comum', 'ti-pick', false, 'O estanho é um metal claro e mole, que fundido com o cobre dá o bronze.'),
 ('minerio_de_ferro', 'Minério de Ferro', 'Minerais', 0.2, 'S', 1, 'Comum', 'ti-pick', false, 'O minério de ferro é uma rocha escura e pesada tirada das minas, de onde o fogo da forja separa o ferro.'),
 ('trigo', 'Trigo', 'Consumíveis', 0.2, 'S', 1, 'Comum', 'ti-wheat', false, 'O trigo é um feixe de espigas maduras, que debulhado e moído dá a farinha.'),
 ('uva', 'Uva', 'Consumíveis', 0.2, 'S', 1, 'Comum', 'ti-grape', false, 'A uva é um cacho de bagos doces da videira, comido fresco ou pisado para o vinho.'),
 ('mel', 'Mel', 'Consumíveis', 0.2, 'S', 3, 'Comum', 'ti-droplet', false, 'O mel é o líquido doce e espesso tirado das colmeias, que adoça o pão e fermenta em hidromel.'),
 ('cera', 'Cera', 'Consumíveis', 0.2, 'S', 2, 'Comum', 'ti-candle', false, 'A cera é a massa amarela dos favos de abelha, que derretida faz velas e veda frascos.'),
 ('junco', 'Junco', 'Consumíveis', 0.2, 'S', 1, 'Comum', 'ti-plant', false, 'O junco é uma haste comprida e flexível das margens alagadas, de cuja fibra se faz o papiro.'),
 ('farinha', 'Farinha', 'Consumíveis', 0.2, 'S', 3, 'Comum', 'ti-wheat', false, 'A farinha é o pó do trigo moído, base do pão e das massas.'),
 ('tinta', 'Tinta', 'Consumíveis', 0.2, 'S', 6, 'Comum', 'ti-ink-pen', false, 'A tinta é um líquido escuro de carvão moído e óleo, usado para escrever e pintar.')
on conflict (slug) do nothing;

-- ── 2 a 4. As receitas ──────────────────────────────────────────────────────
create temp table _r (res text primary key, hab text, ap text, min int, rende int, mats jsonb) on commit drop;

-- Os grupos "à escolha".
create temp table _g on commit drop as select
  (select jsonb_agg(slug order by slug) from public.itens where grupo = 'Armas' and grupo_armas in ('CL','CM','CP') and coalesce(ocupa, 0) > 0) as corte,
  '["pena","pena_mistica","pena_podre","pena_celestial","pena_demoniaca","pena_draconica"]'::jsonb as penas,
  '["fruta_cenna","fruta_plucar","fruta_ponica"]'::jsonb as frutas;

-- Lenha: a arma de corte entrou e saiu no mesmo dia (usuário, 30/12: "Volte
-- com o equipamento de lenhador"); a receita é a de 13/11.
insert into _r
select 'lenha', 'carpintaria', 'carpintaria', 10, 5, jsonb_build_array(pg_temp.m('madeira', 10), pg_temp.f('equipamento_de_lenhador')) from _g
union all select 'flecha', 'artesanato', 'artesanato', 60, 20, jsonb_build_array(pg_temp.m('lenha', 1),
  jsonb_build_object('slugs', penas, 'qtd', 2, 'nome', 'Penas'), pg_temp.m('ferro', 1), pg_temp.f('equipamento_de_artesao')) from _g
union all select 'suco', 'agricultura', 'agricultura', 60, 10, jsonb_build_array(
  jsonb_build_object('slugs', frutas, 'qtd', 2, 'nome', 'Frutas'), pg_temp.m('agua', 5)) from _g
union all select 'licor', 'alquimia', 'alquimia', 1440, 10, jsonb_build_array(
  jsonb_build_object('slugs', frutas, 'qtd', 3, 'nome', 'Frutas'), pg_temp.m('mel', 1), pg_temp.m('agua', 5),
  jsonb_build_object('slug', 'barril', 'qtd', 1, 'ferramenta', true, 'sem_desgaste', true)) from _g;

insert into _r values
 ('dardo', 'artesanato', 'artesanato', 60, 20, jsonb_build_array(pg_temp.m('madeira', 5), pg_temp.m('ferro', 2), pg_temp.f('equipamento_de_artesao'))),
 ('ferro', 'metalurgia', 'metalurgia', 720, 5, jsonb_build_array(pg_temp.m('minerio_de_ferro', 10), pg_temp.m('madeira', 5), pg_temp.f('equipamento_de_ferreiro'))),
 ('bronze', 'metalurgia', 'metalurgia', 720, 10, jsonb_build_array(pg_temp.m('cobre', 1), pg_temp.m('estanho', 2), pg_temp.f('equipamento_de_ferreiro'))),
 ('vidro', 'artesanato', 'artesanato', 180, 5, jsonb_build_array(pg_temp.m('areia', 10), pg_temp.m('madeira', 5), pg_temp.f('equipamento_de_artesao'))),
 ('corda_material', 'artesanato', 'artesanato', 60, 2, jsonb_build_array(pg_temp.m('canhamo', 4))),
 ('condimento', 'alquimia', 'alquimia', 30, 5, jsonb_build_array(pg_temp.m('sal', 1), pg_temp.m('blicora', 1))),
 ('farinha', 'agricultura', 'agricultura', 60, 5, jsonb_build_array(pg_temp.m('trigo', 10))),
 ('pao', 'agricultura', 'agricultura', 60, 10, jsonb_build_array(pg_temp.m('farinha', 2), pg_temp.m('agua', 1), pg_temp.m('lenha', 1))),
 ('pao_elfico', 'agricultura', 'agricultura', 60, 5, jsonb_build_array(pg_temp.m('farinha', 2), pg_temp.m('mel', 1), pg_temp.m('agua', 1), pg_temp.m('lenha', 1))),
 ('pao_orc', 'agricultura', 'agricultura', 60, 10, jsonb_build_array(pg_temp.m('farinha', 2), pg_temp.m('oleo', 1), pg_temp.m('lenha', 1))),
 ('cerveja', 'agricultura', 'agricultura', 1440, 10, jsonb_build_array(pg_temp.m('trigo', 5), pg_temp.m('agua', 5), jsonb_build_object('slug', 'barril', 'qtd', 1, 'ferramenta', true, 'sem_desgaste', true))),
 ('vinho', 'agricultura', 'agricultura', 1440, 10, jsonb_build_array(pg_temp.m('uva', 20), jsonb_build_object('slug', 'barril', 'qtd', 1, 'ferramenta', true, 'sem_desgaste', true))),
 ('hidromel', 'agricultura', 'agricultura', 1440, 10, jsonb_build_array(pg_temp.m('mel', 2), pg_temp.m('agua', 5), jsonb_build_object('slug', 'barril', 'qtd', 1, 'ferramenta', true, 'sem_desgaste', true))),
 ('refeicao', 'alquimia', 'alquimia', 60, 5, jsonb_build_array(pg_temp.m('carne', 2), pg_temp.m('pao', 2), pg_temp.m('condimento', 1), pg_temp.m('lenha', 1))),
 ('vela', 'artesanato', 'artesanato', 30, 20, jsonb_build_array(pg_temp.m('cera', 2), pg_temp.m('corda_material', 1))),
 ('incenso', 'alquimia', 'alquimia', 30, 10, jsonb_build_array(pg_temp.m('planta_inina', 1), pg_temp.m('oleo', 1))),
 ('tinta', 'artesanato', 'artesanato', 30, 10, jsonb_build_array(pg_temp.m('carvao', 1), pg_temp.m('oleo_refinado', 2))),
 ('papiro', 'artesanato', 'artesanato', 120, 5, jsonb_build_array(pg_temp.m('junco', 5), pg_temp.m('agua', 1))),
 ('pergaminho', 'artesanato', 'artesanato', 240, 5, jsonb_build_array(pg_temp.m('couro_curtido', 1), pg_temp.m('sal', 1))),
 ('mapa', 'arte', null, 240, 1, jsonb_build_array(pg_temp.m('pergaminho', 1), pg_temp.m('tinta', 1), pg_temp.f('equipamento_de_cartografo'))),
 ('pederneira', 'artesanato', 'artesanato', 20, 5, jsonb_build_array(pg_temp.m('pedra', 1), pg_temp.m('ferro', 1))),
 ('chave', 'metalurgia', 'metalurgia', 30, 10, jsonb_build_array(pg_temp.m('ferro', 1), pg_temp.f('equipamento_de_ferreiro'))),
 ('escada', 'carpintaria', 'carpintaria', 120, 1, jsonb_build_array(pg_temp.m('lenha', 3), pg_temp.m('corda_material', 1))),
 ('bussola', 'artesanato', null, 240, 1, jsonb_build_array(pg_temp.m('aco', 1), pg_temp.m('vidro', 1), pg_temp.m('latao', 2))),
 ('espelho', 'artesanato', null, 240, 1, jsonb_build_array(pg_temp.m('vidro', 8), pg_temp.m('latao', 4), pg_temp.m('lenha', 1))),
 ('lamparina', 'artesanato', null, 240, 1, jsonb_build_array(pg_temp.m('bronze', 5), pg_temp.m('vidro', 2), pg_temp.m('oleo_refinado', 1))),
 ('luneta', 'artesanato', null, 480, 1, jsonb_build_array(pg_temp.m('vidro', 10), pg_temp.m('bronze', 5), pg_temp.m('couro_curtido', 1))),
 ('cachimbo', 'carpintaria', null, 120, 1, jsonb_build_array(pg_temp.m('lenha', 5))),
 ('jaula', 'metalurgia', null, 480, 1, jsonb_build_array(pg_temp.m('aco', 3), pg_temp.m('lenha', 2))),
 ('sarcofago', 'arte', null, 2880, 1, jsonb_build_array(pg_temp.m('pedra', 30), pg_temp.f('equipamento_de_escultor'))),
 ('urna', 'artesanato', null, null, 1, jsonb_build_array(pg_temp.m('argila', 10))),
 ('gaiola', 'artesanato', null, null, 1, jsonb_build_array(pg_temp.m('ferro', 5), pg_temp.m('lenha', 1)));

-- Dardos e virotes envenenados, no molde das flechas envenenadas de 13/11.
insert into _r
select a.arma || '_envenenado_' || v.v, 'veneficio', 'alquimia', 5, 1,
  jsonb_build_array(pg_temp.m(a.arma, 1), pg_temp.m('secrecao_' || v.v, 1), pg_temp.f('equipamento_de_alquimista'))
from (values ('dardo'), ('virote')) a(arma), (values ('blueta'), ('leopis'), ('theonia')) v(v);

-- 3. Recipientes e botas: o material certo, pela régua.
insert into _r
select i.slug, 'artesanato', null, null, 1,
  case when i.slug = 'saco' then jsonb_build_array(pg_temp.m('tecido_de_algodao', pg_temp.q(i.valor_latao, 0.5, 'tecido_de_algodao', 30)))
       when i.slug = 'jarra' then jsonb_build_array(pg_temp.m('vidro', pg_temp.q(i.valor_latao, 0.5, 'vidro', 30)))
       when i.slug = 'mochila' then jsonb_build_array(pg_temp.m('couro_curtido', pg_temp.q(i.valor_latao, 0.5, 'couro_curtido', 30)),
                                                     pg_temp.m('tecido_de_algodao', pg_temp.q(i.valor_latao, 0.1, 'tecido_de_algodao', 10)))
       else jsonb_build_array(pg_temp.m('couro_curtido', pg_temp.q(i.valor_latao, 0.5, 'couro_curtido', 30))) end
from public.itens i
where i.slug in ('saco','jarra','mochila','bolsa','odre','cantil','caramanhola','alforge','alforge_duplo',
                 'algibeira','algibeira_grande','aljava','aljava_reforcada','bota_cavaleiro','bota_neve');

-- 4a. Roupas que tinham ficado sem receita.
insert into _r
select i.slug, 'artesanato', null, null, 1,
  case when i.slug = 'coroa_cobre' then jsonb_build_array(pg_temp.m('cobre', pg_temp.q(i.valor_latao, 0.5, 'cobre', 30)))
       else jsonb_build_array(pg_temp.m(t.tecido, pg_temp.q(i.valor_latao, 0.5, t.tecido, 30)),
                              pg_temp.m('corda_material', pg_temp.q(i.valor_latao, 0.1, 'corda_material', 10))) end
from public.itens i
left join lateral (select case when i.slug like '%linho' then 'tecido_de_linho' else 'tecido_de_algodao' end tecido) t on true
where i.slug in ('sandalia_algodao','sandalia_linho','sapato_algodao','coroa_cobre');

-- 4b. Equipamentos de ofício: de pano e madeira, ou de aço.
insert into _r
select i.slug, case when p.pano then 'artesanato' else 'metalurgia' end, null, greatest(240, least(2880, i.valor_latao)), 1,
  case when p.pano then jsonb_build_array(
         pg_temp.m('tecido_de_algodao', pg_temp.q(i.valor_latao, 0.5, 'tecido_de_algodao', 30)),
         pg_temp.m('lenha', pg_temp.q(i.valor_latao, 0.1, 'lenha', 10)),
         pg_temp.m('corda_material', pg_temp.q(i.valor_latao, 0.1, 'corda_material', 10)))
       else jsonb_build_array(
         pg_temp.m('aco', pg_temp.q(i.valor_latao, 0.5, 'aco', 30)),
         pg_temp.m('lenha', pg_temp.q(i.valor_latao, 0.1, 'lenha', 10)),
         pg_temp.m('couro_curtido', pg_temp.q(i.valor_latao, 0.1, 'couro_curtido', 10))) end
from public.itens i
cross join lateral (select i.slug in ('equipamento_de_alfaiate','equipamento_de_maquiador','equipamento_de_jogador',
  'equipamento_de_viagem','equipamentos_de_estudo','equipamento_eclesiastico','equipamento_de_escrivao',
  'equipamento_de_cartografo','equipamento_de_pintor','equipamento_de_cavalheiro','equipamento_de_pescador',
  'equipamento_de_marinheiro') as pano) p
where i.base = 'equipamento' and not i.magico;

-- 4c. Transportes: carpintaria em terra, náutica na água.
insert into _r
select i.slug, case when b.barco then 'nautica' else 'carpintaria' end, null,
  greatest(480, least(43200, i.valor_latao / 10)), 1,
  jsonb_build_array(
    pg_temp.m('lenha', pg_temp.q(i.valor_latao, 0.5, 'lenha', 30)),
    pg_temp.m('aco', pg_temp.q(i.valor_latao, 0.1, 'aco', 10)),
    pg_temp.m('corda_material', pg_temp.q(i.valor_latao, 0.1, 'corda_material', 10)))
  || case when i.slug in ('barco','veleiro','nau','caravela','barcaca')
          then jsonb_build_array(pg_temp.m('tecido_de_linho', pg_temp.q(i.valor_latao, 0.1, 'tecido_de_linho', 10)))
          else '[]'::jsonb end
  || jsonb_build_array(pg_temp.f('equipamento_de_carpinteiro'))
from public.itens i
cross join lateral (select (i.base = 'barco' or i.slug = 'barcaca') as barco) b
where i.grupo = 'Transportes' and not i.magico;

-- 4d. Livros: pergaminho, tinta, capa de couro e costura; quem copia sabe ler.
insert into _r
select i.slug, 'alfabetizacao', null, greatest(480, least(14400, coalesce(i.valor_latao, 0))), 1,
  jsonb_build_array(
    pg_temp.m('pergaminho', pg_temp.q(i.valor_latao, 0.5, 'pergaminho', 30)),
    pg_temp.m('tinta', pg_temp.q(i.valor_latao, 0.1, 'tinta', 10)),
    pg_temp.m('couro_curtido', 1), pg_temp.m('corda_material', 1),
    pg_temp.f('equipamento_de_escrivao'))
from public.itens i where i.base like 'livro%' and not i.magico;

-- Só entra receita de item que existe.
delete from _r where res not in (select slug from public.itens);

insert into public.receitas (resultado_slug, habilidade_key, aprende_com, minutos, rende, materiais)
select res, hab, ap, min, rende, mats from _r
on conflict (resultado_slug) do update
  set habilidade_key = excluded.habilidade_key,
      aprende_com = coalesce(excluded.aprende_com, public.receitas.aprende_com),
      minutos = coalesce(excluded.minutos, public.receitas.minutos),
      rende = excluded.rende, materiais = excluded.materiais, atualizado_em = now();

-- ── 5. A "Receita de …" de cada receita (idempotente) ───────────────────────
insert into public.itens (slug, nome, grupo, base, tipo, ocupa, origem, icone, valor_latao, descricao, magico)
select 'receita_' || r.resultado_slug, 'Receita de ' || i.nome, 'Itens', 'pergaminho', 'S', 0.1, 'Comum',
       'ti-file-text', greatest(1, round(coalesce(i.valor_latao, 0) * 0.1)::int),
       'Instruções para fabricar ' || i.nome || ': os materiais, as medidas e a ordem do trabalho. '
         || 'Quem a tem na mochila pode tentar na bancada; a receita não se gasta.',
       false
  from public.receitas r
  join public.itens i on i.slug = r.resultado_slug
 where r.resultado_slug in (select res from _r)
on conflict (slug) do nothing;

commit;
