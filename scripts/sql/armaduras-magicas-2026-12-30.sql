-- Nove conjuntos de armadura MÁGICA (usuário, 30/12/2026): 3 leves, 3 médias, 3 pesadas,
-- cada um com as 8 peças (escudo incluído) e o kit. Nascem das peças de Calco da mesma
-- classe, com o encanto de cada origem. O bônus de poço do conjunto completo
-- (Elemental, Filanti, Infernal, Celestial) mora em BONUS_CONJUNTO_MAGICO (01-core).
-- Preço: 10x a peça comum (decisão do Claude, avisada). Pinturas ficam para depois.
begin;

create temp table _am (classe text, chave text, sufixo text, obra text, regra text,
  f_def int, f_abs int, f_res int, kar int, sem_peso boolean, bonus text) on commit drop;
insert into _am values
 ('leve',  'pequeninos',       'dos Pequeninos',          'obra dos pequeninos',              'Peso 0 e Força mínima −2.',                                   1,1,1,0,true,  null),
 ('leve',  'portis',           'de Portis',               'obra dos magos de Portis',         'Dá +2 de Karma.',                                             1,1,1,2,false, null),
 ('leve',  'elemental',        'Elemental',               'obra dos elementais',              'Com o conjunto completo e inteiro no corpo: +50 de Karma.',   1,1,1,0,false, '+50 de Karma'),
 ('media', 'amien',            'de Âmien',                'obra dos elfos de Âmien',          'Tem o dobro da Defesa de uma peça comum.',                    2,1,1,0,false, null),
 ('media', 'filanti',          'de Filanti',              'obra dos armeiros de Filanti',     'Com o conjunto completo e inteiro no corpo: +50 de Energia Heroica.', 1,1,1,0,false, '+50 de Energia Heroica'),
 ('media', 'infernal',         'Infernal',                'obra das forjas infernais',        'Com o conjunto completo e inteiro no corpo: +20 de Energia Física.',  1,1,1,0,false, '+20 de Energia Física'),
 ('pesada','muralha_verrogar', 'da Muralha de Verrogar',  'obra dos armeiros de Verrogar',    'Tem o dobro da Resistência de uma peça comum.',               1,1,2,0,false, null),
 ('pesada','blur',             'de Blur',                 'obra dos anões de Blur',           'Tem o dobro da Absorção de uma peça comum.',                  1,2,1,0,false, null),
 ('pesada','celestial',        'Celestial',               'obra de mãos celestiais',          'Com o conjunto completo e inteiro no corpo: +30 de Velocidade.', 1,1,1,0,false, '+30 de Velocidade');

-- As 8 peças de cada conjunto.
insert into itens (slug, nome, grupo, ocupa, tipo, valor_latao, categoria_equip, slot_equip,
  maos_pequenino, maos_anao, maos_outras, forca_req, defesa, absorcao, tipo_armadura, origem,
  resistencia, tipo_equip, mod_vel, mod_kar, base, porte, conjunto, magico, descricao)
select replace(i.slug, '_calco', '_' || s.chave),
       replace(i.nome, ' de Calco', ' ' || s.sufixo),
       i.grupo, case when s.sem_peso then 0 else i.ocupa end, i.tipo, i.valor_latao * 10,
       i.categoria_equip, i.slot_equip, i.maos_pequenino, i.maos_anao, i.maos_outras,
       case when s.sem_peso then -2 else i.forca_req end,
       i.defesa * s.f_def, i.absorcao * s.f_abs, i.tipo_armadura, 'Mágico',
       i.resistencia * s.f_res, i.tipo_equip, i.mod_vel, coalesce(i.mod_kar, 0) + s.kar,
       i.base, i.porte, s.classe || '-' || replace(s.chave, '_', '-'), true,
       regexp_replace(replace(i.descricao, ' de Calco é ', ' ' || s.sufixo || ' é '),
         ', feit[oa] no estilo de Calco\.$', ', ' || s.obra || '.')
       || case when (s.f_def = 2 and coalesce(i.defesa, 0) = 0) then '' else ' ' || s.regra end
from itens i join _am s on i.conjunto = s.classe || '-calco'
where i.slot_equip is not null;

-- O kit de cada conjunto: peso e preço são a soma das peças.
insert into itens (slug, nome, grupo, ocupa, tipo, valor_latao, tipo_armadura, origem,
  tipo_equip, mod_vel, mod_kar, base, conjunto, magico, descricao)
select 'conjunto_' || s.classe || '_' || s.chave,
       replace(i.nome, ' de Calco', ' ' || s.sufixo),
       i.grupo, case when s.sem_peso then 0 else i.ocupa end, i.tipo, i.valor_latao * 10,
       i.tipo_armadura, 'Mágico', i.tipo_equip, 0, 0, i.base,
       s.classe || '-' || replace(s.chave, '_', '-'), true,
       regexp_replace(
         replace(i.descricao, ' no estilo de Calco é a armadura inteira, da cabeça aos pés.',
           ' ' || s.sufixo || ' é a armadura inteira, da cabeça aos pés, ' || s.obra || '.'),
         'Com todas vestidas, idênticas e inteiras: .*$',
         'Com todas vestidas, idênticas e inteiras: '
           || case s.classe when 'leve' then '+2 de Absorção e +2 de Defesa'
                            when 'media' then '+3 de Absorção e +1 de Defesa'
                            else '+4 de Absorção' end
           || coalesce(' e ' || s.bonus, '') || '.'
           || case s.chave when 'pequeninos' then ' Nenhuma peça pesa, e todas pedem Força mínima −2.'
                           when 'portis' then ' Cada peça dá +2 de Karma.'
                           when 'amien' then ' A armadura tem o dobro da Defesa de uma comum.'
                           when 'muralha_verrogar' then ' A armadura tem o dobro da Resistência de uma comum.'
                           when 'blur' then ' A armadura tem o dobro da Absorção de uma comum.'
                           else '' end)
from itens i join _am s on i.slug = 'conjunto_' || s.classe || '_calco';

commit;

-- Vírgula na lista de bônus do kit ("+3 de Absorção, +1 de Defesa e +50 de …").
update itens set descricao = regexp_replace(descricao, '(\+\d de Absorção) e (\+\d de Defesa) e ', '\1, \2 e ')
where magico and conjunto is not null and slot_equip is null and descricao ~ 'de Defesa e \+';
