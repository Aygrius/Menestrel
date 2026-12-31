-- 31/12/2026, usuário: "Centauro (1 imagem de cada) crie o capitão e o rei".
-- Partem da ficha do Centauro (id 159, estágio 7): Capitão = estágio 10, Rei = 13.
insert into criaturas
select (jsonb_populate_record(null::criaturas,
  to_jsonb(c) || v.muda || jsonb_build_object(
    'id', (select max(id) from criaturas) + v.n,
    'nome', v.nome,
    'descricao', v.abre || E'\n\n' || c.descricao,
    'tecnicas_especiais', c.tecnicas_especiais || v.tec,
    'habilidades', c.habilidades || v.hab,
    'created_at', now(), 'atualizado_em', now()))).*
from criaturas c
cross join (values
  (1, 'Centauro Capitão',
   'O centauro capitão conduz os arqueiros da manada na caça e na guerra. Usa elmo de bronze, e os outros disparam quando ele dispara.',
   ', Voz de Comando', ', Liderar, Militarismo',
   '{"estagio":10,"energia_heroica":120,"energia_fisica":62,"dano_l":10,"dano_m":12,"dano_p":10,"dano_25":8,"dano_50":15,"dano_75":22,"dano_100":29,"velocidade":28,"defesa":5,"absorcao":3,"fisico":3,"carisma":0,"percepcao":2}'::jsonb),
  (2, 'Centauro Rei',
   'O centauro rei é o mais velho e respeitado de uma manada inteira. Traz uma coroa de ramos e chifres de cervo, e sua palavra decide para onde a manada vai e contra quem luta.',
   ', Voz de Comando, Intimidar', ', Liderar, Militarismo, Sabedoria',
   '{"estagio":13,"energia_heroica":156,"energia_fisica":66,"dano_l":13,"dano_m":15,"dano_p":13,"dano_25":9,"dano_50":17,"dano_75":25,"dano_100":33,"velocidade":29,"defesa":6,"absorcao":4,"forca":4,"fisico":3,"carisma":1,"intelecto":"1","percepcao":2}'::jsonb)
) as v(n, nome, abre, tec, hab, muda)
where c.id = 159
  and not exists (select 1 from criaturas x where x.nome = v.nome);
select setval(pg_get_serial_sequence('criaturas','id'), (select max(id) from criaturas)) where pg_get_serial_sequence('criaturas','id') is not null;
