-- 31/12/2026, usuário: "Crie uma nova armadura média mágica com escamas de
-- dragão, crie seus itens com bônus. Vamos fazer suas imagens depois."
-- Conjunto `media-dragao` (Escama de Dragão): as oito peças da armadura média
-- e o kit, copiados da Brasa Cativa (números de peça média comum), com o
-- encanto em cada peça: o dobro da Absorção. `arte` fica nula até as pinturas.
insert into itens
select (jsonb_populate_record(null::itens,
  to_jsonb(i) || jsonb_build_object(
    'id', (select max(id) from itens) + row_number() over (order by i.id),
    'slug', v.slug, 'nome', v.nome, 'descricao', v.descricao,
    'conjunto', 'media-dragao', 'arte', null,
    'absorcao', case when i.slot_equip is null then i.absorcao else i.absorcao * 2 end))).*
from itens i
join (values
  ('elmo_aberto_infernal', 'elmo_aberto_dragao', 'Elmo Aberto da Escama de Dragão',
   'O elmo aberto da Escama de Dragão é um capacete coberto de escamas de dragão sobrepostas, que protege o crânio e a nuca e deixa o rosto descoberto. Tem o dobro da Absorção de uma peça comum.'),
  ('cota_parcial_infernal', 'cota_parcial_dragao', 'Cota Parcial da Escama de Dragão',
   'A cota parcial da Escama de Dragão é uma camisa de escamas de dragão presas sobre couro, que cobre o tronco e os braços até o cotovelo. Tem o dobro da Absorção de uma peça comum.'),
  ('espaldar_infernal', 'espaldar_dragao', 'Espaldar da Escama de Dragão',
   'O espaldar da Escama de Dragão é uma peça de escamas grandes de dragão, articuladas, que cobre o ombro. Tem o dobro da Absorção de uma peça comum.'),
  ('escudo_aquecedor_infernal', 'escudo_aquecedor_dragao', 'Escudo Aquecedor da Escama de Dragão',
   'O escudo aquecedor da Escama de Dragão é um escudo de madeira revestida de escamas de dragão, de topo reto e ponta afilada, levado no braço. Tem o dobro da Absorção de uma peça comum.'),
  ('avambraco_infernal', 'avambraco_dragao', 'Avambraço da Escama de Dragão',
   'O avambraço da Escama de Dragão é uma calha de couro coberta de escamas de dragão, que protege o antebraço, do pulso ao cotovelo. Tem o dobro da Absorção de uma peça comum.'),
  ('greva_infernal', 'greva_dragao', 'Greva da Escama de Dragão',
   'A greva da Escama de Dragão é uma peça de couro e escamas de dragão que protege a coxa. Tem o dobro da Absorção de uma peça comum.'),
  ('perneira_infernal', 'perneira_dragao', 'Perneira da Escama de Dragão',
   'A perneira da Escama de Dragão é uma placa de escamas de dragão afivelada sobre a canela. Tem o dobro da Absorção de uma peça comum.'),
  ('bota_media_infernal', 'bota_media_dragao', 'Bota da Escama de Dragão',
   'A bota da Escama de Dragão é uma bota de couro grosso reforçada com escamas de dragão. Tem o dobro da Absorção de uma peça comum.'),
  ('conjunto_media_infernal', 'conjunto_media_dragao', 'Escama de Dragão',
   'Um dragão não entrega as escamas em vida, e são poucos os que alguém viu morrer. Contam que a Escama de Dragão foi feita com o que restou de um dragão ancião, achado numa encosta depois de um inverno, e que os armeiros levaram anos só para aprender a furar a primeira escama. Presas sobre couro, as escamas se sobrepõem como no corpo do animal, e dizem que a lâmina que as acerta perde o fio antes de perder a força. Quem a veste costuma ouvir que usa a pele de um morto que ainda tem parentes. É uma armadura média completa. Peças: Elmo Aberto, Cota Parcial, Espaldar, Escudo Aquecedor, Avambraço, Greva, Perneira e Bota. Com todas vestidas, idênticas e inteiras: +3 de Absorção e +1 de Defesa. A armadura tem o dobro da Absorção de uma comum.')
) as v(de, slug, nome, descricao) on v.de = i.slug
where not exists (select 1 from itens x where x.slug = v.slug);
select setval(pg_get_serial_sequence('itens','id'), (select max(id) from itens)) where pg_get_serial_sequence('itens','id') is not null;
