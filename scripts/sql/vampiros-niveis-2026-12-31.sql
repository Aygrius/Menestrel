-- 31/12/2026, usuário: "crie níveis de vampiro (vampiro tipo I, tipo II, tipo III)".
-- Partem da ficha do Vampiro (id 119, estágio 12): I = estágio 8, II = 12, III = 16.
-- Energias, dano e velocidade seguem a reta entre o Vampiro (12) e o Vladimir (20).
insert into criaturas
select (jsonb_populate_record(null::criaturas,
  to_jsonb(c) || v.muda || jsonb_build_object(
    'id', (select max(id) from criaturas) + v.n,
    'nome', v.nome,
    'descricao', v.abre || E'\n\n' || c.descricao,
    'created_at', now(), 'atualizado_em', now()))).*
from criaturas c
cross join (values
  (1, 'Vampiro I',
   'O vampiro de primeira ordem é um recém-transformado, ainda preso aos modos e às roupas da vida que perdeu. A fome o governa, e ele caça sem cautela.',
   '{"estagio":8,"aura":3,"energia_heroica":168,"energia_fisica":33,"dano_l":24,"dano_m":21,"dano_p":14,"dano_25":6,"dano_50":11,"dano_75":16,"dano_100":22,"velocidade":22,"magia":"Alucinação","tecnicas_especiais":"Hipnose, Regeneração"}'::jsonb),
  (2, 'Vampiro II',
   'O vampiro de segunda ordem já atravessou gerações e aprendeu a esconder o que é. Vive entre os homens, de porte nobre, e escolhe a presa com paciência.',
   '{}'::jsonb),
  (3, 'Vampiro III',
   'O vampiro de terceira ordem é um ancião, de idade que ninguém sabe contar. Outros vampiros lhe obedecem, e poucos homens viram seu rosto e viveram.',
   '{"estagio":16,"aura":5,"energia_heroica":216,"energia_fisica":45,"dano_l":30,"dano_m":27,"dano_p":20,"dano_25":8,"dano_50":15,"dano_75":22,"dano_100":29,"velocidade":25,"magia":"Elo Vital, Alucinação, Transformação","tecnicas_especiais":"Hipnose, Ataques Múltiplos, Regeneração, Ataque Oportuno"}'::jsonb)
) as v(n, nome, abre, muda)
where c.id = 119
  and not exists (select 1 from criaturas x where x.nome = v.nome);
