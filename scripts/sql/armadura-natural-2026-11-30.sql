-- 30/11/2026 — usuário: "Crie um conjunto de armadura natural nos modelos
-- leves, médios e pesados. Este conjunto será usado basicamente por criaturas."
-- Três conjuntos (leve-natural, media-natural, pesada-natural), cada um com 7
-- peças — as regiões do corpo, SEM o escudo (criatura não empunha escudo) — e
-- o kit, que a ficha da criatura veste peça por peça (criatura-formulas.jsx,
-- vestirKit). Defesa, absorção e resistência das peças de cada classe (cópia
-- do feitio Selvagem); peso, valor, força exigida e penalidades de velocidade
-- e karma zerados: a armadura é o próprio corpo. O bônus
-- do conjunto completo vale como em qualquer conjunto (inventario-helpers.jsx).
with classe(sigla, prefixo, material, mslug, adj) as (values
  ('L', 'leve',   'Pele Grossa', 'pele_grossa', 'Leve'),
  ('M', 'media',  'Escamas',     'escamas',     'Média'),
  ('P', 'pesada', 'Carapaça',    'carapaca',    'Pesada')
), regiao(slot, sufixo, sslug) as (values
  ('cabeca', 'da Cabeça',   'cabeca'),
  ('ombro',  'dos Ombros',  'ombros'),
  ('dorso',  'do Dorso',    'dorso'),
  ('braco',  'dos Braços',  'bracos'),
  ('perna',  'das Pernas',  'pernas'),
  ('canela', 'das Canelas', 'canelas'),
  ('pe',     'das Patas',   'patas')
)
insert into itens (slug, nome, grupo, tipo, ocupa, valor_latao, descricao, magico, categoria_equip, slot_equip,
  forca_req, defesa, absorcao, tipo_armadura, dano_l, dano_m, dano_p, origem, resistencia, icone, tipo_equip,
  mod_vel, mod_kar, base, conjunto, efeito_transborda)
select c.mslug || '_' || r.sslug, c.material || ' ' || r.sufixo, 'Armaduras', p.tipo, 0, 0,
  c.material || ' ' || r.sufixo || ': armadura natural ' || lower(c.adj) || ', parte do corpo da criatura.',
  false, p.categoria_equip, r.slot, null, p.defesa, p.absorcao, c.sigla, 0, 0, 0, 'Comum',
  p.resistencia, p.icone, p.tipo_equip, 0, 0, p.base, c.prefixo || '-natural', false
from classe c join regiao r on true
join itens p on p.conjunto = c.prefixo || '-selvagem' and p.slot_equip = r.slot
on conflict (slug) do nothing;

insert into itens (slug, nome, grupo, tipo, ocupa, valor_latao, descricao, magico, tipo_armadura, origem,
  icone, tipo_equip, mod_vel, mod_kar, base, conjunto, efeito_transborda)
select 'conjunto_natural_' || c.prefixo, 'Conjunto de Armadura Natural ' || c.adj, 'Armaduras', 'S', 0, 0,
  'Armadura natural ' || lower(c.adj) || ' (' || lower(c.material) || '), para criaturas. Peças: cabeça, ombros, dorso, braços, pernas, canelas e patas. Com todas, inteiras: o bônus do conjunto ' || lower(c.adj) || '.',
  false, c.sigla, 'Comum', 'ti-shield', 'equipamento', 0, 0, k.base, c.prefixo || '-natural', false
from (values ('L','leve','Pele Grossa','Leve'),('M','media','Escamas','Média'),('P','pesada','Carapaça','Pesada')) c(sigla, prefixo, material, adj)
join itens k on k.slug = 'conjunto_' || c.prefixo || '_selvagem'
on conflict (slug) do nothing;
