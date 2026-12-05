-- ============================================================
-- APLICADO no Supabase (projeto kaxbdpdutentlrobuqyu) em 05/12/2026.
--
-- Pedido do usuário: "Dê mais técnicas, habilidades, magias às criaturas
-- do catálogo."
--
-- Resumo: 144 de 162 criaturas.
--   * 57 trocas de técnica que não funcionava — Esquiva e Postura Defensiva,
--     que exigem arma/armadura que a criatura não tem, e o nome "Bote", que
--     não existe no catálogo;
--   * +101 técnicas, +60 magias, +176 habilidades.
--
-- Critério:
--   * no máximo uma técnica de alvo de uso Intermitente por criatura;
--   * só técnica que ativa com a arma principal da criatura;
--   * só magia que a criatura consegue pagar em karma;
--   * sem controle forte em estágio 1–3;
--   * Bola de Fogo só em estágio 18+.
--
-- Como foi aplicado: backup (passo 1), depois os 144 UPDATEs do passo 2 em
-- quatro lotes, na ordem do arquivo (45 animais; 34 celestiais, civilizados
-- e dragões; 31 elementais e infernais; 34 místicos e mortos). Conferido
-- depois: 144 criaturas diferem do backup e o conteúdo gravado bate, coluna
-- a coluna, com os valores deste arquivo (118 técnicas, 28 magias, 74
-- habilidades).
--
-- Sobra conhecida na conferência 3b: 12 nomes "órfãos", todos dos quatro
-- Dragonianos (ids 240, 245, 246, 247), que guardam a técnica com o nível
-- colado ao nome ("Ataque Oportuno 7", "Fúria 10", "Imprevisibilidade 7").
-- O formato já estava assim antes e este plano o manteve; antes da
-- aplicação a mesma conferência dava 21.
--
-- Como desfazer: a partir de backup.criaturas_tecnicas_magias_2026_12_05
-- (as 162 criaturas, só as colunas tocadas, copiadas antes da mudança) —
-- o UPDATE está no bloco comentado "DESFAZER", no fim deste arquivo.
-- ============================================================

-- ============================================================
-- Criaturas: mais técnicas, magias e habilidades — 05/12/2026
-- PLANO (não aplicado). 144 criaturas de 162.
-- Formato das colunas: TEXTO com NOMES separados por vírgula
--   criaturas.tecnicas_especiais -> tecnicas.nome
--   criaturas.magia              -> magias.nome
--   criaturas.habilidades        -> habilidades.nome
-- Nível de tudo = estágio da criatura (magia: degrau 1/3/5/7/9).
-- Idempotente: cada UPDATE só casa enquanto a coluna está como foi lida
-- em 05/12/2026; rodar de novo não muda nada (0 linhas).
-- ============================================================

-- 0) CONFERIR ANTES — todo nome usado existe no catálogo (deve voltar 0 linhas)
with usados(tabela, nome) as (values
  ('habilidades', 'Alfabetização'),
  ('habilidades', 'Armadilhagem'),
  ('habilidades', 'Caçar'),
  ('habilidades', 'Correr'),
  ('habilidades', 'Enganar'),
  ('habilidades', 'Equilibrar'),
  ('habilidades', 'Escalar'),
  ('habilidades', 'Esforçar'),
  ('habilidades', 'Furtividade'),
  ('habilidades', 'Interrogar'),
  ('habilidades', 'Liderar'),
  ('habilidades', 'Memorização'),
  ('habilidades', 'Militarismo'),
  ('habilidades', 'Misticismo'),
  ('habilidades', 'Nadar'),
  ('habilidades', 'Navegar'),
  ('habilidades', 'Negociar'),
  ('habilidades', 'Pular'),
  ('habilidades', 'Rastrear'),
  ('habilidades', 'Religião'),
  ('habilidades', 'Sabedoria'),
  ('habilidades', 'Sensitividade'),
  ('habilidades', 'Sentidos'),
  ('habilidades', 'Sobrevivência'),
  ('magias', 'Alucinação'),
  ('magias', 'Bola de Fogo'),
  ('magias', 'Curas Físicas'),
  ('magias', 'Dardos de Gelo'),
  ('magias', 'Degeneração Física'),
  ('magias', 'Distração'),
  ('magias', 'Elo Vital'),
  ('magias', 'Energia Primordial'),
  ('magias', 'Enxame de Espinhos'),
  ('magias', 'Feixes Incandescentes'),
  ('magias', 'Geoataque'),
  ('magias', 'Geomanipulação'),
  ('magias', 'Geoproteção'),
  ('magias', 'Hidroataque'),
  ('magias', 'Hidromanipulação'),
  ('magias', 'Hidroproteção'),
  ('magias', 'Medo'),
  ('magias', 'Paradoxo'),
  ('magias', 'Piroataque'),
  ('magias', 'Piroproteção'),
  ('magias', 'Putrefação'),
  ('magias', 'Raio Elétrico'),
  ('magias', 'Terror Fantasma'),
  ('magias', 'Toque Gélido'),
  ('magias', 'Verdade Ofuscante'),
  ('tecnicas', 'Aparar'),
  ('tecnicas', 'Ataque Oportuno'),
  ('tecnicas', 'Ataques Múltiplos'),
  ('tecnicas', 'Bote Selvagem'),
  ('tecnicas', 'Bote Venenoso'),
  ('tecnicas', 'Brutalizar'),
  ('tecnicas', 'Carga Selvagem'),
  ('tecnicas', 'Carga de Quadrúpede'),
  ('tecnicas', 'Defletir Ataque'),
  ('tecnicas', 'Desequilibrar'),
  ('tecnicas', 'Desviar'),
  ('tecnicas', 'Disparo Certeiro'),
  ('tecnicas', 'Expectativa'),
  ('tecnicas', 'Força Interior'),
  ('tecnicas', 'Fúria'),
  ('tecnicas', 'Hipnose'),
  ('tecnicas', 'Imprevisibilidade'),
  ('tecnicas', 'Inibir Ataque'),
  ('tecnicas', 'Intimidar'),
  ('tecnicas', 'Posicionamento'),
  ('tecnicas', 'Postura Defensiva'),
  ('tecnicas', 'Prender'),
  ('tecnicas', 'Pressionar Oponente'),
  ('tecnicas', 'Provocar'),
  ('tecnicas', 'Resistência Extrema'),
  ('tecnicas', 'Resistência à Dor'),
  ('tecnicas', 'Retalhar'),
  ('tecnicas', 'Sangramento'),
  ('tecnicas', 'Segundo Fôlego'),
  ('tecnicas', 'Voz de Comando'),
  ('tecnicas', 'Ímpeto Heroico')
)
select u.* from usados u
 where (u.tabela = 'tecnicas'    and not exists (select 1 from public.tecnicas t    where lower(t.nome) = lower(u.nome)))
    or (u.tabela = 'magias'      and not exists (select 1 from public.magias m      where lower(m.nome) = lower(u.nome)))
    or (u.tabela = 'habilidades' and not exists (select 1 from public.habilidades h where lower(h.nome) = lower(u.nome)));

begin;

-- 1) BACKUP (schema backup; todas as 162, só as colunas tocadas)
create table if not exists backup.criaturas_tecnicas_magias_2026_12_05 as
select id, nome, estagio, tecnicas_especiais, magia, habilidades, atualizado_em, now() as copiado_em
  from public.criaturas;

-- 2) UPDATES, criatura a criatura

-- Águia-careca (Animal, estágio 1) — Sangramento exige lâmina (CL…PP) e a águia ataca com bico; troca por esquiva de voo que funciona
update public.criaturas set tecnicas_especiais = 'Carga Selvagem, Ataque Oportuno, Imprevisibilidade',
       atualizado_em = now()
 where id = 48
   and tecnicas_especiais is not distinct from 'Carga Selvagem, Ataque Oportuno, Sangramento';

-- Andaluz (Animal, estágio 1) — cavalo de sela: fôlego de corrida (EH temporária)
update public.criaturas set tecnicas_especiais = 'Carga de Quadrúpede, Segundo Fôlego',
       atualizado_em = now()
 where id = 160
   and tecnicas_especiais is not distinct from 'Carga de Quadrúpede';

-- Canário-belga (Animal, estágio 1) — Esquiva exige CD/CI/CL; o voo errático vira Imprevisibilidade
update public.criaturas set tecnicas_especiais = 'Imprevisibilidade',
       atualizado_em = now()
 where id = 33
   and tecnicas_especiais is not distinct from 'Esquiva';

-- Cascavel (Animal, estágio 1) — o chocalho avisa e trava o ataque de quem se aproxima (Único); Bote Venenoso segue para o Mestre
update public.criaturas set tecnicas_especiais = 'Bote Venenoso, Intimidar',
       atualizado_em = now()
 where id = 39
   and tecnicas_especiais is not distinct from 'Bote Venenoso';

-- Coruja-orelhuda (Animal, estágio 1) — caçadora silenciosa: ataca a presa desprevenida
update public.criaturas set tecnicas_especiais = 'Carga Selvagem, Ataque Oportuno',
       atualizado_em = now()
 where id = 37
   and tecnicas_especiais is not distinct from 'Carga Selvagem';

-- Corvo-de-conti (Animal, estágio 1) — Esquiva não funciona com bico; corvo é oportunista
update public.criaturas set tecnicas_especiais = 'Ataque Oportuno, Imprevisibilidade',
       atualizado_em = now()
 where id = 16
   and tecnicas_especiais is not distinct from 'Esquiva, Imprevisibilidade';

-- Falcão-peregrino (Animal, estágio 1) — o mergulho do falcão pega a presa aberta
update public.criaturas set tecnicas_especiais = 'Carga Selvagem, Ataque Oportuno',
       atualizado_em = now()
 where id = 46
   and tecnicas_especiais is not distinct from 'Carga Selvagem';

-- Gato-de-bengala (Animal, estágio 1) — gato: reflexos e passos imprevisíveis
update public.criaturas set tecnicas_especiais = 'Bote Selvagem, Imprevisibilidade',
       atualizado_em = now()
 where id = 38
   and tecnicas_especiais is not distinct from 'Bote Selvagem';

-- Labrador (Animal, estágio 1) — cão de guarda: late e prende a atenção do invasor
update public.criaturas set tecnicas_especiais = 'Escolta, Provocar',
       atualizado_em = now()
 where id = 66
   and tecnicas_especiais is not distinct from 'Escolta';

-- Morcego-negro (Animal, estágio 1) — Esquiva não funciona com mordida; voo errático
update public.criaturas set tecnicas_especiais = 'Imprevisibilidade, Luta às Cegas',
       atualizado_em = now()
 where id = 35
   and tecnicas_especiais is not distinct from 'Esquiva, Luta às Cegas';

-- Mula-somali (Animal, estágio 1) — o coice da mula
update public.criaturas set tecnicas_especiais = 'Resistência à Dor, Carga de Quadrúpede',
       atualizado_em = now()
 where id = 146
   and tecnicas_especiais is not distinct from 'Resistência à Dor';

-- Pombo-das-rochas (Animal, estágio 1) — Esquiva não funciona com bico; revoada
update public.criaturas set tecnicas_especiais = 'Imprevisibilidade',
       atualizado_em = now()
 where id = 36
   and tecnicas_especiais is not distinct from 'Esquiva';

-- Raposa-vermelha (Animal, estágio 1) — Esquiva não funciona com mordida; raposa ataca na brecha
update public.criaturas set tecnicas_especiais = 'Ataque Oportuno, Imprevisibilidade',
       atualizado_em = now()
 where id = 51
   and tecnicas_especiais is not distinct from 'Esquiva, Imprevisibilidade';

-- Ardennes (Animal, estágio 2) — cavalo de tração, maciço e paciente
update public.criaturas set tecnicas_especiais = 'Carga de Quadrúpede, Resistência à Dor',
       atualizado_em = now()
 where id = 187
   and tecnicas_especiais is not distinct from 'Carga de Quadrúpede';

-- Gavião-peneira (Animal, estágio 2) — Esquiva não funciona com garra; ave de rapina sem habilidade nenhuma
update public.criaturas set tecnicas_especiais = 'Bote Selvagem, Ataque Oportuno',
       habilidades = 'Sentidos, Navegar, Rastrear',
       atualizado_em = now()
 where id = 49
   and tecnicas_especiais is not distinct from 'Bote Selvagem, Esquiva'
   and habilidades is not distinct from null;

-- Lobo-cinzento (Animal, estágio 2) — duas técnicas de alvo por rodada tiram o ataque do lobo no automático; o cerco da matilha é a Carga Selvagem
update public.criaturas set tecnicas_especiais = 'Bote Selvagem, Ataque Oportuno, Carga Selvagem',
       habilidades = 'Rastrear, Sentidos, Correr',
       atualizado_em = now()
 where id = 74
   and tecnicas_especiais is not distinct from 'Bote Selvagem, Ataque Oportuno, Posicionamento'
   and habilidades is not distinct from null;

-- Sucuri (Animal, estágio 2) — constritora de emboscada na água
update public.criaturas set habilidades = 'Furtividade, Nadar, Sentidos',
       atualizado_em = now()
 where id = 112
   and habilidades is not distinct from null;

-- Avestruz Pardo (Animal, estágio 3) — Esquiva não funciona com coice; o chute do avestruz
update public.criaturas set tecnicas_especiais = 'Carga de Quadrúpede, Carga Selvagem',
       atualizado_em = now()
 where id = 115
   and tecnicas_especiais is not distinct from 'Esquiva, Carga Selvagem';

-- Camelo Bactriano (Animal, estágio 3) — resistência do deserto
update public.criaturas set tecnicas_especiais = 'Resistência à Dor, Segundo Fôlego',
       atualizado_em = now()
 where id = 148
   and tecnicas_especiais is not distinct from 'Resistência à Dor';

-- Cavalo Selvagem (Animal, estágio 3) — cavalo xucro, arisco
update public.criaturas set tecnicas_especiais = 'Carga de Quadrúpede, Imprevisibilidade',
       habilidades = 'Correr, Sentidos',
       atualizado_em = now()
 where id = 175
   and tecnicas_especiais is not distinct from 'Carga de Quadrúpede'
   and habilidades is not distinct from null;

-- Jaguatirica Dourada (Animal, estágio 3) — "Bote" não existe no catálogo (são Bote Selvagem e Bote Venenoso)
update public.criaturas set tecnicas_especiais = 'Bote Selvagem, Ataque Oportuno',
       atualizado_em = now()
 where id = 73
   and tecnicas_especiais is not distinct from 'Bote';

-- Lince Abadrim (Animal, estágio 3) — "Bote" não existe no catálogo; felino de emboscada
update public.criaturas set tecnicas_especiais = 'Bote Selvagem, Ataque Oportuno',
       atualizado_em = now()
 where id = 80
   and tecnicas_especiais is not distinct from 'Bote';

-- Touro Angus (Animal, estágio 3) — touro bravo
update public.criaturas set tecnicas_especiais = 'Carga de Quadrúpede, Fúria',
       habilidades = 'Sentidos, Correr, Esforçar',
       atualizado_em = now()
 where id = 170
   and tecnicas_especiais is not distinct from 'Carga de Quadrúpede'
   and habilidades is not distinct from 'Sentidos';

-- Búfalo Mediterrâneo (Animal, estágio 4) — sem habilidade nenhuma
update public.criaturas set habilidades = 'Sentidos, Esforçar, Correr',
       atualizado_em = now()
 where id = 177
   and habilidades is not distinct from null;

-- Cavalo do Rei (Animal, estágio 4) — montaria de guerra treinada
update public.criaturas set tecnicas_especiais = 'Carga de Quadrúpede, Segundo Fôlego',
       atualizado_em = now()
 where id = 157
   and tecnicas_especiais is not distinct from 'Carga de Quadrúpede';

-- Javali Queixada (Animal, estágio 4) — javali acuado entra em frenesi
update public.criaturas set tecnicas_especiais = 'Carga de Quadrúpede, Fúria',
       atualizado_em = now()
 where id = 143
   and tecnicas_especiais is not distinct from 'Carga de Quadrúpede';

-- Búfalo Lanoso (Animal, estágio 5) — "Carga" não é habilidade (é técnica, e ele já tem a de Quadrúpede)
update public.criaturas set tecnicas_especiais = 'Carga de Quadrúpede, Resistência à Dor',
       habilidades = 'Correr, Sentidos, Esforçar',
       atualizado_em = now()
 where id = 181
   and tecnicas_especiais is not distinct from 'Carga de Quadrúpede'
   and habilidades is not distinct from 'Correr, Sentidos, Carga';

-- Cavalo Puro-Sangue Élfico (Animal, estágio 5) — Esquiva não funciona com coice; cavalo élfico ágil
update public.criaturas set tecnicas_especiais = 'Carga de Quadrúpede, Imprevisibilidade',
       habilidades = 'Correr, Sentidos, Pular',
       atualizado_em = now()
 where id = 168
   and tecnicas_especiais is not distinct from 'Carga de Quadrúpede, Esquiva'
   and habilidades is not distinct from null;

-- Crocodilo-do-frefo (Animal, estágio 5) — emboscada na margem
update public.criaturas set tecnicas_especiais = 'Prender, Bote Selvagem',
       atualizado_em = now()
 where id = 179
   and tecnicas_especiais is not distinct from 'Prender';

-- Onça-parda (Animal, estágio 5) — "Bote" não existe no catálogo; puma de emboscada
update public.criaturas set tecnicas_especiais = 'Bote Selvagem, Ataque Oportuno',
       atualizado_em = now()
 where id = 122
   and tecnicas_especiais is not distinct from 'Bote';

-- Onça-pintada (Animal, estágio 5) — Esquiva não funciona com garra; não tinha técnica que o automático usa
update public.criaturas set tecnicas_especiais = 'Bote Selvagem, Explorar Fraqueza, Ataque Oportuno',
       habilidades = 'Sentidos, Rastrear, Nadar',
       atualizado_em = now()
 where id = 132
   and tecnicas_especiais is not distinct from 'Bote Selvagem, Explorar Fraqueza, Esquiva'
   and habilidades is not distinct from null;

-- Gorila-ocidental (Animal, estágio 6) — sem habilidade nenhuma (o irmão das Montanhas tem)
update public.criaturas set habilidades = 'Sentidos, Escalar, Esforçar',
       atualizado_em = now()
 where id = 134
   and habilidades is not distinct from null;

-- Elefante Leva (Animal, estágio 7) — memória de elefante
update public.criaturas set habilidades = 'Sentidos, Esforçar, Memorização',
       atualizado_em = now()
 where id = 206
   and habilidades is not distinct from null;

-- Leão do Império (Animal, estágio 7) — o rugido do leão; e a caçada em que ataca a presa aberta
update public.criaturas set tecnicas_especiais = 'Bote Selvagem, Intimidar, Ataque Oportuno',
       atualizado_em = now()
 where id = 139
   and tecnicas_especiais is not distinct from 'Bote Selvagem';

-- Rinoceronte-branco (Animal, estágio 7) — couro espesso
update public.criaturas set tecnicas_especiais = 'Carga de Quadrúpede, Resistência à Dor',
       atualizado_em = now()
 where id = 205
   and tecnicas_especiais is not distinct from 'Carga de Quadrúpede';

-- Tigre-de-bengala (Animal, estágio 7) — "Bote" não existe no catálogo; tigre de emboscada
update public.criaturas set tecnicas_especiais = 'Bote Selvagem, Ataque Oportuno',
       atualizado_em = now()
 where id = 141
   and tecnicas_especiais is not distinct from 'Bote';

-- Tubarão-branco (Animal, estágio 7) — frenesi de sangue, como o tubarão-tigre
update public.criaturas set tecnicas_especiais = 'Bote Selvagem, Retalhar, Fúria',
       habilidades = 'Sentidos, Rastrear, Nadar',
       atualizado_em = now()
 where id = 180
   and tecnicas_especiais is not distinct from 'Bote Selvagem, Retalhar'
   and habilidades is not distinct from null;

-- Urso Negro (Animal, estágio 7) — urso: aguenta o castigo
update public.criaturas set tecnicas_especiais = 'Prender, Resistência à Dor',
       atualizado_em = now()
 where id = 142
   and tecnicas_especiais is not distinct from 'Prender';

-- Tigre-dente-de-sabre (Animal, estágio 9) — sem habilidade nenhuma
update public.criaturas set habilidades = 'Sentidos, Rastrear, Correr',
       atualizado_em = now()
 where id = 156
   and habilidades is not distinct from null;

-- Urso Pardo (Animal, estágio 9) — urso de pé rugindo; fúria como o polar
update public.criaturas set tecnicas_especiais = 'Prender, Intimidar, Fúria',
       atualizado_em = now()
 where id = 163
   and tecnicas_especiais is not distinct from 'Prender';

-- Mamute das Geleiras (Animal, estágio 10) — o barrido e a massa do mamute
update public.criaturas set tecnicas_especiais = 'Carga de Quadrúpede, Intimidar, Resistência à Dor',
       habilidades = 'Sentidos, Esforçar',
       atualizado_em = now()
 where id = 214
   and tecnicas_especiais is not distinct from 'Carga de Quadrúpede'
   and habilidades is not distinct from 'Sentidos';

-- Urso Polar (Animal, estágio 11) — sem habilidade nenhuma
update public.criaturas set habilidades = 'Sentidos, Rastrear, Nadar',
       atualizado_em = now()
 where id = 166
   and habilidades is not distinct from null;

-- Baleia Orca (Animal, estágio 14) — caçadora em grupo; sem habilidade nenhuma
update public.criaturas set habilidades = 'Sentidos, Nadar, Caçar',
       atualizado_em = now()
 where id = 208
   and habilidades is not distinct from null;

-- Sobek (Animal, estágio 14) — duas técnicas de alvo por rodada tiram o ataque dele no automático; o crocodilo gigante embosca
update public.criaturas set tecnicas_especiais = 'Prender, Bote Selvagem, Resistência à Dor',
       habilidades = 'Furtividade, Sentidos, Nadar',
       atualizado_em = now()
 where id = 201
   and tecnicas_especiais is not distinct from 'Prender, Retalhar, Resistência à Dor'
   and habilidades is not distinct from null;

-- Baleia Tagmariana (Animal, estágio 16) — a cabeçada da baleia; não tinha técnica que o automático usa
update public.criaturas set tecnicas_especiais = 'Carga Selvagem, Resistência à Dor, Carga de Quadrúpede',
       habilidades = 'Sentidos, Nadar, Navegar',
       atualizado_em = now()
 where id = 218
   and tecnicas_especiais is not distinct from 'Carga Selvagem, Resistência à Dor'
   and habilidades is not distinct from null;

-- Enviado I (Celestial, estágio 3) — as duas não funcionam (sem arma de grupo; armadura L) — soldado celestial de escudo de luz
update public.criaturas set tecnicas_especiais = 'Ataque Oportuno, Ímpeto Heroico, Defletir Ataque',
       atualizado_em = now()
 where id = 4
   and tecnicas_especiais is not distinct from 'Ataque Oportuno, Contra-Ataque, Postura Defensiva';

-- Enviado II (Celestial, estágio 7) — Postura Defensiva exige armadura M/P; ele é L
update public.criaturas set tecnicas_especiais = 'Escolta, Defletir Ataque, Voz de Comando',
       atualizado_em = now()
 where id = 11
   and tecnicas_especiais is not distinct from 'Escolta, Postura Defensiva, Voz de Comando';

-- Enviado III (Celestial, estágio 12) — Postura Defensiva exige armadura M/P; ele é L
update public.criaturas set tecnicas_especiais = 'Escolta, Defletir Ataque, Voz de Comando',
       atualizado_em = now()
 where id = 12
   and tecnicas_especiais is not distinct from 'Escolta, Postura Defensiva, Voz de Comando';

-- Planindea (Celestial, estágio 17) — fragmento de Plandis: loucura e visões; só tinha Clarividência
update public.criaturas set magia = 'Clarividência, Alucinação, Terror Fantasma',
       atualizado_em = now()
 where id = 82
   and magia is not distinct from 'Clarividência';

-- Águia Real (Celestial, estágio 18) — Esquiva não funciona com garra; águia gigante inteligente, sem habilidade
update public.criaturas set tecnicas_especiais = 'Bote Selvagem, Ataque Oportuno, Leitura de Batalha',
       habilidades = 'Sentidos, Navegar, Sabedoria',
       atualizado_em = now()
 where id = 193
   and tecnicas_especiais is not distinct from 'Bote Selvagem, Esquiva, Leitura de Batalha'
   and habilidades is not distinct from null;

-- Enviado IV (Celestial, estágio 25) — as duas não funcionam (armadura L; sem arma de grupo)
update public.criaturas set tecnicas_especiais = 'Ataque Oportuno, Escolta, Voz de Comando, Defletir Ataque, Força Interior',
       atualizado_em = now()
 where id = 13
   and tecnicas_especiais is not distinct from 'Ataque Oportuno, Escolta, Voz de Comando, Postura Defensiva, Ambidestria';

-- Goblin (Civilizado, estágio 1) — Esquiva não aceita punhal (PL); goblin escorregadio
update public.criaturas set tecnicas_especiais = 'Imprevisibilidade, Ataque Oportuno',
       habilidades = 'Furtividade, Sentidos',
       atualizado_em = now()
 where id = 62
   and tecnicas_especiais is not distinct from 'Esquiva, Ataque Oportuno'
   and habilidades is not distinct from null;

-- Orc (Civilizado, estágio 1) — sem habilidade nenhuma
update public.criaturas set habilidades = 'Sobrevivência, Esforçar',
       atualizado_em = now()
 where id = 84
   and habilidades is not distinct from null;

-- Goblin Líder (Civilizado, estágio 3) — lâmina curta serrilhada (CL aceita Sangramento); líder sem Liderar
update public.criaturas set tecnicas_especiais = 'Voz de Comando, Sangramento',
       habilidades = 'Sentidos, Liderar, Furtividade',
       atualizado_em = now()
 where id = 65
   and tecnicas_especiais is not distinct from 'Voz de Comando'
   and habilidades is not distinct from 'Sentidos';

-- Dragoniano Jovem (Civilizado, estágio 5) — Esquiva não aceita espada longa (CP); Aparar aceita
update public.criaturas set tecnicas_especiais = 'Ataque Oportuno 5, Aparar, Fúria 7, Imprevisibilidade 5',
       atualizado_em = now()
 where id = 245
   and tecnicas_especiais is not distinct from 'Ataque Oportuno 5, Esquiva 5, Fúria 7, Imprevisibilidade 5';

-- Goblin Rei (Civilizado, estágio 5) — o rei goblin manda pelo medo; espada longa aceita Sangramento
update public.criaturas set tecnicas_especiais = 'Voz de Comando, Intimidar, Sangramento',
       habilidades = 'Sentidos, Liderar, Enganar',
       atualizado_em = now()
 where id = 68
   and tecnicas_especiais is not distinct from 'Voz de Comando'
   and habilidades is not distinct from 'Sentidos';

-- Ogro (Civilizado, estágio 5) — o ogro agarra a presa (o Líder já tem)
update public.criaturas set tecnicas_especiais = 'Intimidar, Fúria, Prender',
       habilidades = 'Sentidos, Esforçar',
       atualizado_em = now()
 where id = 121
   and tecnicas_especiais is not distinct from 'Intimidar, Fúria'
   and habilidades is not distinct from null;

-- Orc Capitão (Civilizado, estágio 5) — capitão orc: a fúria e o golpe na brecha do orc comum, que ele não tinha
update public.criaturas set tecnicas_especiais = 'Voz de Comando, Fúria, Ataque Oportuno',
       habilidades = 'Sentidos, Liderar, Militarismo',
       atualizado_em = now()
 where id = 79
   and tecnicas_especiais is not distinct from 'Voz de Comando'
   and habilidades is not distinct from 'Sentidos';

-- Dragoniano (Civilizado, estágio 6) — Esquiva não aceita espada longa (CP)
update public.criaturas set tecnicas_especiais = 'Ataque Oportuno 7, Aparar, Fúria 10, Imprevisibilidade 7',
       atualizado_em = now()
 where id = 240
   and tecnicas_especiais is not distinct from 'Ataque Oportuno 7, Esquiva 7, Fúria 10, Imprevisibilidade 7';

-- Dragoniano Guerreiro (Civilizado, estágio 7) — Esquiva não aceita montante (CP)
update public.criaturas set tecnicas_especiais = 'Ataque Oportuno 8, Aparar, Fúria 11, Imprevisibilidade 8',
       atualizado_em = now()
 where id = 246
   and tecnicas_especiais is not distinct from 'Ataque Oportuno 8, Esquiva 8, Fúria 11, Imprevisibilidade 8';

-- Ogro Líder (Civilizado, estágio 8) — chefe de ogros: grito e frenesi
update public.criaturas set tecnicas_especiais = 'Prender, Voz de Comando, Fúria, Intimidar',
       atualizado_em = now()
 where id = 125
   and tecnicas_especiais is not distinct from 'Prender, Voz de Comando';

-- Ogro Rei (Civilizado, estágio 9) — rei ogro com espada longa (CP aceita Brutalizar)
update public.criaturas set tecnicas_especiais = 'Prender, Voz de Comando, Fúria, Intimidar, Brutalizar',
       habilidades = 'Sentidos, Liderar, Esforçar',
       atualizado_em = now()
 where id = 136
   and tecnicas_especiais is not distinct from 'Prender, Voz de Comando'
   and habilidades is not distinct from 'Sentidos';

-- Dragoniano Líder (Civilizado, estágio 10) — Esquiva não aceita montante (CP)
update public.criaturas set tecnicas_especiais = 'Ataque Oportuno 10, Aparar, Fúria 13, Imprevisibilidade 10, Voz de Comando',
       atualizado_em = now()
 where id = 247
   and tecnicas_especiais is not distinct from 'Ataque Oportuno 10, Esquiva 10, Fúria 13, Imprevisibilidade 10, Voz de Comando';

-- Gigante da Colina (Civilizado, estágio 11) — Carga de Arremesso nunca funciona nele (armas EL/CP, armadura P); Atravessar e Brutalizar valem com o machado
update public.criaturas set tecnicas_especiais = 'Prender, Atravessar Oponente, Intimidar, Brutalizar',
       atualizado_em = now()
 where id = 185
   and tecnicas_especiais is not distinct from 'Prender, Atravessar Oponente, Carga de Arremesso, Brutalizar';

-- Orc Rei (Civilizado, estágio 11) — rei orc só tinha Voz de Comando; montante (CP) derruba
update public.criaturas set tecnicas_especiais = 'Voz de Comando, Fúria, Intimidar, Desequilibrar',
       habilidades = 'Sentidos, Liderar, Militarismo',
       atualizado_em = now()
 where id = 99
   and tecnicas_especiais is not distinct from 'Voz de Comando'
   and habilidades is not distinct from 'Sentidos';

-- Gigante do Deserto (Civilizado, estágio 12) — chefe guerreiro de saqueadores do deserto
update public.criaturas set tecnicas_especiais = 'Prender, Fúria, Intimidar',
       habilidades = 'Sentidos, Esforçar, Sobrevivência',
       atualizado_em = now()
 where id = 184
   and tecnicas_especiais is not distinct from 'Prender'
   and habilidades is not distinct from 'Sentidos';

-- Gigante da Neve (Civilizado, estágio 17) — gigante de estágio 17 com uma técnica só; montante (CP)
update public.criaturas set tecnicas_especiais = 'Prender, Intimidar, Brutalizar, Resistência à Dor',
       habilidades = 'Sentidos, Esforçar, Sobrevivência',
       atualizado_em = now()
 where id = 196
   and tecnicas_especiais is not distinct from 'Prender'
   and habilidades is not distinct from 'Sentidos';

-- Draquae Jovem (Dragão, estágio 9) — dragão da água sem magia: o trio do elemento, como Dradenar e Dragão têm
update public.criaturas set tecnicas_especiais = 'Ataques Múltiplos, Intimidar',
       magia = 'Hidroataque, Hidromanipulação, Hidroproteção',
       habilidades = 'Sentidos, Rastrear, Nadar',
       atualizado_em = now()
 where id = 225
   and tecnicas_especiais is not distinct from 'Ataques Múltiplos'
   and magia is not distinct from null
   and habilidades is not distinct from null;

-- Drake Jovem (Dragão, estágio 10) — Esquiva não funciona; dragão da terra sem magia
update public.criaturas set tecnicas_especiais = 'Ataques Múltiplos, Desviar',
       magia = 'Geoataque, Geomanipulação, Geoproteção',
       habilidades = 'Sentidos, Rastrear, Correr',
       atualizado_em = now()
 where id = 226
   and tecnicas_especiais is not distinct from 'Ataques Múltiplos, Esquiva'
   and magia is not distinct from null
   and habilidades is not distinct from null;

-- Dradenar Jovem (Dragão, estágio 11) — a presença do dragão
update public.criaturas set tecnicas_especiais = 'Ataques Múltiplos, Intimidar',
       atualizado_em = now()
 where id = 228
   and tecnicas_especiais is not distinct from 'Ataques Múltiplos';

-- Dragão Jovem (Dragão, estágio 13) — a presença do dragão
update public.criaturas set tecnicas_especiais = 'Ataques Múltiplos, Intimidar',
       atualizado_em = now()
 where id = 239
   and tecnicas_especiais is not distinct from 'Ataques Múltiplos';

-- Draquae (Dragão, estágio 18) — dragão da água adulto sem magia nem habilidade
update public.criaturas set magia = 'Hidroataque, Hidromanipulação, Hidroproteção, Dardos de Gelo',
       habilidades = 'Sentidos, Rastrear, Nadar',
       atualizado_em = now()
 where id = 213
   and magia is not distinct from null
   and habilidades is not distinct from null;

-- Drake (Dragão, estágio 19) — tinha a manipulação e a proteção da terra, faltava o ataque; garras e cauda como os irmãos
update public.criaturas set tecnicas_especiais = 'Ataque Oportuno, Ataques Múltiplos, Intimidar',
       magia = 'Geomanipulação, Geoproteção, Geoataque',
       atualizado_em = now()
 where id = 216
   and tecnicas_especiais is not distinct from 'Ataque Oportuno'
   and magia is not distinct from 'Geomanipulação, Geoproteção';

-- Dradenar (Dragão, estágio 22) — dragão do ar: o raio
update public.criaturas set tecnicas_especiais = 'Ataques Múltiplos, Intimidar',
       magia = 'Aeroataque, Aeromanipulação, Aeroproteção, Raio Elétrico',
       atualizado_em = now()
 where id = 215
   and tecnicas_especiais is not distinct from 'Ataques Múltiplos'
   and magia is not distinct from 'Aeroataque, Aeromanipulação, Aeroproteção';

-- Draquae Ancião (Dragão, estágio 23) — ancião da água sem magia nem habilidade
update public.criaturas set magia = 'Hidroataque, Hidromanipulação, Hidroproteção, Dardos de Gelo',
       habilidades = 'Sentidos, Rastrear, Nadar, Sabedoria',
       atualizado_em = now()
 where id = 229
   and magia is not distinct from null
   and habilidades is not distinct from null;

-- Drake Ancião (Dragão, estágio 24) — Esquiva não funciona; ancião da terra sem magia nem habilidade
update public.criaturas set tecnicas_especiais = 'Ataques Múltiplos, Desviar, Intimidar, Leitura de Batalha',
       magia = 'Geoataque, Geomanipulação, Geoproteção',
       habilidades = 'Sentidos, Rastrear, Correr, Sabedoria',
       atualizado_em = now()
 where id = 234
   and tecnicas_especiais is not distinct from 'Ataques Múltiplos, Esquiva, Intimidar, Leitura de Batalha'
   and magia is not distinct from null
   and habilidades is not distinct from null;

-- Dragão (Dragão, estágio 25) — o sopro de fogo em área
update public.criaturas set tecnicas_especiais = 'Ataques Múltiplos, Intimidar, Fúria',
       magia = 'Piromanipulação, Piroproteção, Piroataque, Bola de Fogo',
       atualizado_em = now()
 where id = 221
   and tecnicas_especiais is not distinct from 'Ataques Múltiplos'
   and magia is not distinct from 'Piromanipulação, Piroproteção, Piroataque';

-- Dragão Ancião (Dragão, estágio 32) — ancião do fogo: sopro em área e o jato concentrado
update public.criaturas set tecnicas_especiais = 'Ataques Múltiplos, Intimidar, Fúria, Resistência Extrema',
       magia = 'Piroataque, Piromanipulação, Piroproteção, Bola de Fogo, Feixes Incandescentes',
       atualizado_em = now()
 where id = 236
   and tecnicas_especiais is not distinct from 'Ataques Múltiplos'
   and magia is not distinct from 'Piroataque, Piromanipulação, Piroproteção';

-- Dradenar Ancião (Dragão, estágio 65) — ancião do ar
update public.criaturas set tecnicas_especiais = 'Ataques Múltiplos, Prender, Intimidar, Resistência Extrema',
       magia = 'Aeroataque, Aeromanipulação, Aeroproteção, Bola de Fogo, Raio Elétrico',
       atualizado_em = now()
 where id = 233
   and tecnicas_especiais is not distinct from 'Ataques Múltiplos, Prender'
   and magia is not distinct from 'Aeroataque, Aeromanipulação, Aeroproteção, Bola de Fogo';

-- Elemental da Água Menor (Elemental, estágio 2) — sem habilidade nenhuma
update public.criaturas set habilidades = 'Sentidos, Nadar',
       atualizado_em = now()
 where id = 114
   and habilidades is not distinct from null;

-- Elemental da Terra Menor (Elemental, estágio 2) — Postura Defensiva exige armadura M/P
update public.criaturas set tecnicas_especiais = 'Defletir Ataque',
       habilidades = 'Sentidos, Esforçar',
       atualizado_em = now()
 where id = 140
   and tecnicas_especiais is not distinct from 'Postura Defensiva'
   and habilidades is not distinct from null;

-- Elemental do Ar Menor (Elemental, estágio 2) — Esquiva não funciona sem arma de grupo
update public.criaturas set tecnicas_especiais = 'Imprevisibilidade',
       habilidades = 'Sentidos, Equilibrar',
       atualizado_em = now()
 where id = 45
   and tecnicas_especiais is not distinct from 'Esquiva'
   and habilidades is not distinct from null;

-- Elemental do Fogo Menor (Elemental, estágio 2) — sem habilidade nenhuma
update public.criaturas set habilidades = 'Sentidos, Sensitividade',
       atualizado_em = now()
 where id = 44
   and habilidades is not distinct from null;

-- Elemental da Água I (Elemental, estágio 6) — sem habilidade nenhuma
update public.criaturas set habilidades = 'Sentidos, Nadar',
       atualizado_em = now()
 where id = 133
   and habilidades is not distinct from null;

-- Elemental da Terra I (Elemental, estágio 6) — Postura Defensiva exige armadura M/P
update public.criaturas set tecnicas_especiais = 'Defletir Ataque, Resistência à Dor',
       habilidades = 'Sentidos, Esforçar',
       atualizado_em = now()
 where id = 171
   and tecnicas_especiais is not distinct from 'Postura Defensiva, Resistência à Dor'
   and habilidades is not distinct from null;

-- Elemental do Ar I (Elemental, estágio 6) — Esquiva não funciona sem arma de grupo
update public.criaturas set tecnicas_especiais = 'Desviar, Imprevisibilidade',
       habilidades = 'Sentidos, Equilibrar',
       atualizado_em = now()
 where id = 55
   and tecnicas_especiais is not distinct from 'Esquiva, Imprevisibilidade'
   and habilidades is not distinct from null;

-- Elemental do Fogo I (Elemental, estágio 6) — o calor obriga o adversário a recuar; não tinha técnica que o automático usa
update public.criaturas set tecnicas_especiais = 'Postura Ofensiva, Fúria, Pressionar Oponente',
       habilidades = 'Sentidos, Sensitividade',
       atualizado_em = now()
 where id = 56
   and tecnicas_especiais is not distinct from 'Postura Ofensiva, Fúria'
   and habilidades is not distinct from null;

-- Elemental da Água II (Elemental, estágio 10) — sem habilidade nenhuma
update public.criaturas set habilidades = 'Sentidos, Nadar',
       atualizado_em = now()
 where id = 151
   and habilidades is not distinct from null;

-- Elemental da Terra II (Elemental, estágio 10) — Postura Defensiva exige armadura M/P
update public.criaturas set tecnicas_especiais = 'Defletir Ataque, Resistência à Dor, Pressionar Oponente',
       habilidades = 'Sentidos, Esforçar',
       atualizado_em = now()
 where id = 190
   and tecnicas_especiais is not distinct from 'Postura Defensiva, Resistência à Dor, Pressionar Oponente'
   and habilidades is not distinct from null;

-- Elemental do Ar II (Elemental, estágio 10) — Esquiva não funciona; a ventania tira a velocidade do alvo
update public.criaturas set tecnicas_especiais = 'Expectativa, Imprevisibilidade, Desviar',
       habilidades = 'Sentidos, Equilibrar',
       atualizado_em = now()
 where id = 60
   and tecnicas_especiais is not distinct from 'Esquiva, Imprevisibilidade, Desviar'
   and habilidades is not distinct from null;

-- Elemental do Fogo II (Elemental, estágio 10) — o calor obriga o adversário a recuar
update public.criaturas set tecnicas_especiais = 'Postura Ofensiva, Fúria, Pressionar Oponente',
       habilidades = 'Sentidos, Sensitividade',
       atualizado_em = now()
 where id = 61
   and tecnicas_especiais is not distinct from 'Postura Ofensiva, Fúria'
   and habilidades is not distinct from null;

-- Elemental da Água III (Elemental, estágio 16) — sem habilidade nenhuma
update public.criaturas set habilidades = 'Sentidos, Nadar',
       atualizado_em = now()
 where id = 183
   and habilidades is not distinct from null;

-- Elemental da Terra III (Elemental, estágio 16) — Postura Defensiva exige armadura M/P
update public.criaturas set tecnicas_especiais = 'Defletir Ataque, Resistência Extrema, Pressionar Oponente',
       habilidades = 'Sentidos, Esforçar',
       atualizado_em = now()
 where id = 207
   and tecnicas_especiais is not distinct from 'Postura Defensiva, Resistência Extrema, Pressionar Oponente'
   and habilidades is not distinct from null;

-- Elemental do Ar III (Elemental, estágio 16) — Esquiva não funciona; a ventania tira a velocidade do alvo
update public.criaturas set tecnicas_especiais = 'Desviar, Imprevisibilidade, Ataques Múltiplos, Expectativa',
       habilidades = 'Sentidos, Equilibrar',
       atualizado_em = now()
 where id = 67
   and tecnicas_especiais is not distinct from 'Esquiva, Imprevisibilidade, Ataques Múltiplos'
   and habilidades is not distinct from null;

-- Elemental do Fogo III (Elemental, estágio 16) — o fogo grande estraga a armadura de quem encosta
update public.criaturas set tecnicas_especiais = 'Postura Ofensiva, Fúria, Pressionar Oponente, Retalhar',
       habilidades = 'Sentidos, Sensitividade',
       atualizado_em = now()
 where id = 69
   and tecnicas_especiais is not distinct from 'Postura Ofensiva, Fúria, Pressionar Oponente'
   and habilidades is not distinct from null;

-- Paraelemental Elétrico (Elemental, estágio 19) — Esquiva não funciona; a descarga elétrica trava o braço do alvo
update public.criaturas set tecnicas_especiais = 'Imprevisibilidade, Ataques Múltiplos, Inibir Ataque',
       habilidades = 'Sentidos, Equilibrar',
       atualizado_em = now()
 where id = 10
   and tecnicas_especiais is not distinct from 'Imprevisibilidade, Ataques Múltiplos, Esquiva'
   and habilidades is not distinct from null;

-- Paraelemental Etéreo (Elemental, estágio 19) — a névoa atrasa o adversário; não tinha técnica que o automático usa
update public.criaturas set tecnicas_especiais = 'Desviar, Luta às Cegas, Imprevisibilidade, Expectativa',
       habilidades = 'Sentidos, Sensitividade',
       atualizado_em = now()
 where id = 7
   and tecnicas_especiais is not distinct from 'Desviar, Luta às Cegas, Imprevisibilidade'
   and habilidades is not distinct from null;

-- Paraelemental Viscoso (Elemental, estágio 19) — Postura Defensiva exige armadura M/P
update public.criaturas set tecnicas_especiais = 'Prender, Resistência à Dor, Resistência Extrema',
       habilidades = 'Sentidos, Esforçar',
       atualizado_em = now()
 where id = 192
   and tecnicas_especiais is not distinct from 'Prender, Resistência à Dor, Postura Defensiva'
   and habilidades is not distinct from null;

-- Paraelemental Vulcânico (Elemental, estágio 19) — a lava derrete a armadura
update public.criaturas set tecnicas_especiais = 'Fúria, Resistência Extrema, Pressionar Oponente, Retalhar',
       habilidades = 'Sentidos, Esforçar',
       atualizado_em = now()
 where id = 200
   and tecnicas_especiais is not distinct from 'Fúria, Resistência Extrema, Pressionar Oponente'
   and habilidades is not distinct from null;

-- Simbionte I (Infernal, estágio 4) — o parasita se agarra ao hospedeiro
update public.criaturas set tecnicas_especiais = 'Resistência à Dor, Prender',
       atualizado_em = now()
 where id = 54
   and tecnicas_especiais is not distinct from 'Resistência à Dor';

-- Cérberus (Infernal, estágio 7) — três cabeças: três mordidas e o rosnado do guardião
update public.criaturas set tecnicas_especiais = 'Expectativa, Explorar Fraqueza, Intimidar, Ataques Múltiplos',
       atualizado_em = now()
 where id = 126
   and tecnicas_especiais is not distinct from 'Expectativa, Explorar Fraqueza';

-- Demônio II (Infernal, estágio 7) — o tentador que lê a alma: enfraquece e apavora; magia de ataque à distância
update public.criaturas set magia = 'Toque Gélido, Putrefação, Degeneração Física, Medo',
       atualizado_em = now()
 where id = 123
   and magia is not distinct from 'Toque Gélido, Putrefação';

-- Simbionte II (Infernal, estágio 8) — o parasita se agarra ao hospedeiro
update public.criaturas set tecnicas_especiais = 'Resistência à Dor, Segundo Fôlego, Prender',
       atualizado_em = now()
 where id = 57
   and tecnicas_especiais is not distinct from 'Resistência à Dor, Segundo Fôlego';

-- Bulgae (Infernal, estágio 10) — Contra-Ataque exige arma de grupo; cão de fogo em frenesi
update public.criaturas set tecnicas_especiais = 'Ataque Oportuno, Fúria, Carga de Quadrúpede',
       atualizado_em = now()
 where id = 202
   and tecnicas_especiais is not distinct from 'Ataque Oportuno, Contra-Ataque, Carga de Quadrúpede';

-- Demônio III (Infernal, estágio 12) — demônio de Aura 6 com duas magias de toque/curto alcance
update public.criaturas set magia = 'Toque Gélido, Putrefação, Degeneração Física, Medo',
       atualizado_em = now()
 where id = 178
   and magia is not distinct from 'Toque Gélido, Putrefação';

-- Simbionte III (Infernal, estágio 12) — o parasita se agarra ao hospedeiro
update public.criaturas set tecnicas_especiais = 'Resistência à Dor, Segundo Fôlego, Resistência Extrema, Prender',
       atualizado_em = now()
 where id = 59
   and tecnicas_especiais is not distinct from 'Resistência à Dor, Segundo Fôlego, Resistência Extrema';

-- Demônio IV (Infernal, estágio 25) — comandante das hordas infernais
update public.criaturas set tecnicas_especiais = 'Ataque Oportuno, Inibir Ataque, Postura Ofensiva, Voz de Comando, Fúria',
       magia = 'Toque Gélido, Putrefação, Degeneração Física, Bola de Fogo, Medo',
       atualizado_em = now()
 where id = 194
   and tecnicas_especiais is not distinct from 'Ataque Oportuno, Inibir Ataque, Postura Ofensiva'
   and magia is not distinct from 'Toque Gélido, Putrefação';

-- Demônio V (Infernal, estágio 30) — o maior dos demônios tinha as mesmas 3 técnicas e 2 magias do Demônio Menor
update public.criaturas set tecnicas_especiais = 'Ataque Oportuno, Inibir Ataque, Postura Ofensiva, Fúria, Resistência Extrema',
       magia = 'Toque Gélido, Putrefação, Degeneração Física, Bola de Fogo, Energia Primordial',
       atualizado_em = now()
 where id = 219
   and tecnicas_especiais is not distinct from 'Ataque Oportuno, Inibir Ataque, Postura Ofensiva'
   and magia is not distinct from 'Toque Gélido, Putrefação';

-- Mocna (Infernal, estágio 99) — as duas não funcionam (armadura P; armas naturais); garra, mordida, coice e chifre; a única magia não causa dano
update public.criaturas set tecnicas_especiais = 'Fúria, Ataque Oportuno, Postura Defensiva, Ataques Múltiplos, Pressionar Oponente, Prender, Força Interior',
       magia = 'Manipulação Infernal, Putrefação, Energia Primordial',
       atualizado_em = now()
 where id = 250
   and tecnicas_especiais is not distinct from 'Fúria, Ataque Oportuno, Postura Ofensiva, Atravessar Oponente, Pressionar Oponente, Prender, Força Interior'
   and magia is not distinct from 'Manipulação Infernal';

-- Ricutatis (Infernal, estágio 99) — Atravessar nunca funciona (garra/punhal); manipulador de Carisma 8 sem magia de ataque
update public.criaturas set tecnicas_especiais = 'Golpe Letal, Ímpeto Heroico, Hipnose, Animosidade',
       magia = 'Manipulação Infernal, Olhar de Predador, Intuição, Telecinese, Apontar Sufocante, Forma Espectral, Contatos Mentais, Degeneração Física, Energia Primordial',
       atualizado_em = now()
 where id = 251
   and tecnicas_especiais is not distinct from 'Golpe Letal, Ímpeto Heroico, Atravessar Oponente, Animosidade'
   and magia is not distinct from 'Manipulação Infernal, Olhar de Predador, Intuição, Telecinese, Apontar Sufocante, Forma Espectral, Contatos Mentais';

-- Fada (Místico, estágio 1) — Esquiva não funciona com toque; voo de fada
update public.criaturas set tecnicas_especiais = 'Imprevisibilidade, Hipnose',
       atualizado_em = now()
 where id = 15
   and tecnicas_especiais is not distinct from 'Esquiva, Hipnose';

-- Gárgula (Místico, estágio 3) — Carga exige arma pesada; a estátua que desperta e ataca de surpresa, corpo de pedra
update public.criaturas set tecnicas_especiais = 'Ataque Oportuno, Resistência à Dor',
       habilidades = 'Furtividade, Sentidos',
       atualizado_em = now()
 where id = 145
   and tecnicas_especiais is not distinct from 'Carga'
   and habilidades is not distinct from null;

-- Gnomo (Místico, estágio 3) — Esquiva não funciona; "pequenos encantamentos e armadilhas para afastar"
update public.criaturas set tecnicas_especiais = 'Expectativa, Imprevisibilidade',
       magia = 'Sombra, Distração',
       habilidades = 'Furtividade, Armadilhagem, Sentidos',
       atualizado_em = now()
 where id = 53
   and tecnicas_especiais is not distinct from 'Esquiva, Imprevisibilidade'
   and magia is not distinct from 'Sombra'
   and habilidades is not distinct from 'Furtividade';

-- Djin (Místico, estágio 4) — Esquiva não funciona; o vento do gênio repele e atrasa
update public.criaturas set tecnicas_especiais = 'Expectativa, Imprevisibilidade, Desviar',
       habilidades = 'Sentidos, Sensitividade, Negociar',
       atualizado_em = now()
 where id = 6
   and tecnicas_especiais is not distinct from 'Esquiva, Imprevisibilidade, Desviar'
   and habilidades is not distinct from null;

-- Laracna (Místico, estágio 4) — presas venenosas (a teia já é o Prender)
update public.criaturas set tecnicas_especiais = 'Prender, Bote Venenoso',
       habilidades = 'Furtividade, Sentidos, Escalar',
       atualizado_em = now()
 where id = 128
   and tecnicas_especiais is not distinct from 'Prender'
   and habilidades is not distinct from 'Furtividade';

-- Estátua Animada (Místico, estágio 5) — Postura Defensiva exige armadura M/P; avança esmagando
update public.criaturas set tecnicas_especiais = 'Defletir Ataque, Resistência à Dor, Pressionar Oponente',
       atualizado_em = now()
 where id = 173
   and tecnicas_especiais is not distinct from 'Postura Defensiva, Resistência à Dor';

-- Feratus (Místico, estágio 6) — Esquiva não funciona; "gritos potentes"
update public.criaturas set tecnicas_especiais = 'Bote Selvagem, Intimidar',
       habilidades = 'Sentidos, Escalar, Rastrear',
       atualizado_em = now()
 where id = 108
   and tecnicas_especiais is not distinct from 'Bote Selvagem, Esquiva'
   and habilidades is not distinct from null;

-- Harpia (Místico, estágio 6) — "gritos estridentes para desorientar as vítimas"
update public.criaturas set tecnicas_especiais = 'Bote Selvagem, Provocar, Inibir Ataque',
       atualizado_em = now()
 where id = 111
   and tecnicas_especiais is not distinct from 'Bote Selvagem, Provocar';

-- Ifrit (Místico, estágio 6) — Esquiva não funciona; o calor do gênio do fogo
update public.criaturas set tecnicas_especiais = 'Fúria, Pressionar Oponente, Postura Ofensiva',
       habilidades = 'Sentidos, Sensitividade, Negociar',
       atualizado_em = now()
 where id = 63
   and tecnicas_especiais is not distinct from 'Fúria, Esquiva, Postura Ofensiva'
   and habilidades is not distinct from null;

-- Centauro (Místico, estágio 7) — arqueiro com 4 técnicas e nenhuma que o automático usa
update public.criaturas set tecnicas_especiais = 'Mira, Flechadas Múltiplas, Ajustar Disparo, Concentração, Disparo Certeiro',
       habilidades = 'Correr, Sentidos, Sobrevivência, Caçar',
       atualizado_em = now()
 where id = 159
   and tecnicas_especiais is not distinct from 'Mira, Flechadas Múltiplas, Ajustar Disparo, Concentração'
   and habilidades is not distinct from 'Correr';

-- Grifo (Místico, estágio 7) — Esquiva não funciona com garra
update public.criaturas set tecnicas_especiais = 'Bote Selvagem, Carga Selvagem, Ataque Oportuno',
       atualizado_em = now()
 where id = 164
   and tecnicas_especiais is not distinct from 'Bote Selvagem, Carga Selvagem, Esquiva';

-- Medusa (Místico, estágio 8) — cabelos de serpentes venenosas
update public.criaturas set tecnicas_especiais = 'Hipnose, Prender, Bote Venenoso',
       habilidades = 'Sentidos, Furtividade, Enganar',
       atualizado_em = now()
 where id = 120
   and tecnicas_especiais is not distinct from 'Hipnose, Prender'
   and habilidades is not distinct from 'Sentidos';

-- Pégaso (Místico, estágio 8) — voo e resistência de longas distâncias
update public.criaturas set tecnicas_especiais = 'Carga de Quadrúpede, Imprevisibilidade, Segundo Fôlego',
       atualizado_em = now()
 where id = 162
   and tecnicas_especiais is not distinct from 'Carga de Quadrúpede';

-- Sereia (Místico, estágio 9) — Esquiva não funciona; o canto que atrai
update public.criaturas set tecnicas_especiais = 'Hipnose, Provocar',
       atualizado_em = now()
 where id = 96
   and tecnicas_especiais is not distinct from 'Hipnose, Esquiva';

-- Trol (Místico, estágio 9) — trol: brutal e difícil de derrubar
update public.criaturas set tecnicas_especiais = 'Prender, Fúria, Resistência à Dor',
       atualizado_em = now()
 where id = 147
   and tecnicas_especiais is not distinct from 'Prender';

-- Unicórnio (Místico, estágio 9) — Esquiva não funciona com chifre
update public.criaturas set tecnicas_especiais = 'Carga de Quadrúpede, Imprevisibilidade, Defletir Ataque',
       habilidades = 'Sentidos, Correr, Sensitividade',
       atualizado_em = now()
 where id = 167
   and tecnicas_especiais is not distinct from 'Carga de Quadrúpede, Esquiva, Defletir Ataque'
   and habilidades is not distinct from null;

-- Minotauro (Místico, estágio 10) — o touro do labirinto: machado de guerra (CP)
update public.criaturas set tecnicas_especiais = 'Carga de Quadrúpede, Fúria, Intimidar, Brutalizar',
       habilidades = 'Sentidos, Rastrear, Esforçar',
       atualizado_em = now()
 where id = 117
   and tecnicas_especiais is not distinct from 'Carga de Quadrúpede'
   and habilidades is not distinct from 'Sentidos';

-- Fênix (Místico, estágio 11) — ave de fogo sem magia de fogo; "lágrimas curativas"
update public.criaturas set tecnicas_especiais = 'Imprevisibilidade, Segundo Fôlego',
       magia = 'Retorno do Mártir, Piroataque, Piroproteção, Curas Físicas',
       habilidades = 'Sentidos, Navegar, Sensitividade',
       atualizado_em = now()
 where id = 64
   and tecnicas_especiais is not distinct from 'Esquiva, Segundo Fôlego'
   and magia is not distinct from 'Retorno do Mártir'
   and habilidades is not distinct from null;

-- Ciclope (Místico, estágio 12) — o gigante agarra
update public.criaturas set tecnicas_especiais = 'Intimidar, Fúria, Resistência à Dor, Prender',
       atualizado_em = now()
 where id = 204
   and tecnicas_especiais is not distinct from 'Intimidar, Fúria, Resistência à Dor';

-- Esfinge (Místico, estágio 15) — o enigma da esfinge
update public.criaturas set magia = 'Leitura de Hábitos, Paradoxo, Verdade Ofuscante',
       habilidades = 'Sabedoria, Interrogar, Misticismo, Sentidos',
       atualizado_em = now()
 where id = 195
   and magia is not distinct from 'Leitura de Hábitos'
   and habilidades is not distinct from null;

-- Ent (Místico, estágio 16) — casca grossa; a floresta ataca
update public.criaturas set tecnicas_especiais = 'Prender, Ataques Múltiplos, Resistência à Dor',
       magia = 'Pele de Árvore, Controle Climático, Enxame de Espinhos',
       atualizado_em = now()
 where id = 210
   and tecnicas_especiais is not distinct from 'Prender, Ataques Múltiplos'
   and magia is not distinct from 'Pele de Árvore, Controle Climático';

-- Shai-Hulud (Místico, estágio 16) — emerge da areia; o verme gigante só tinha Prender
update public.criaturas set tecnicas_especiais = 'Prender, Bote Selvagem, Resistência à Dor',
       habilidades = 'Sentidos, Rastrear',
       atualizado_em = now()
 where id = 220
   and tecnicas_especiais is not distinct from 'Prender'
   and habilidades is not distinct from 'Sentidos';

-- Quimera (Místico, estágio 18) — "pode expelir fogo pelas mandíbulas"; três cabeças
update public.criaturas set tecnicas_especiais = 'Carga de Quadrúpede, Ataques Múltiplos, Fúria',
       magia = 'Bola de Fogo, Piroataque',
       habilidades = 'Sentidos, Rastrear, Caçar',
       atualizado_em = now()
 where id = 199
   and tecnicas_especiais is not distinct from 'Carga de Quadrúpede'
   and magia is not distinct from null
   and habilidades is not distinct from 'Sentidos';

-- Megalodonte (Místico, estágio 22) — o maior dos tubarões com uma técnica só
update public.criaturas set tecnicas_especiais = 'Fúria, Bote Selvagem, Retalhar, Resistência à Dor',
       atualizado_em = now()
 where id = 217
   and tecnicas_especiais is not distinct from 'Fúria';

-- Sombra (Morto, estágio 3) — a sombra drena a força do golpe do alvo
update public.criaturas set tecnicas_especiais = 'Luta às Cegas, Imprevisibilidade, Posicionamento',
       atualizado_em = now()
 where id = 8
   and tecnicas_especiais is not distinct from 'Luta às Cegas, Imprevisibilidade';

-- Múmia (Morto, estágio 8) — a podridão e o pavor da múmia; Aura 4 sem magia
update public.criaturas set magia = 'Putrefação, Medo',
       habilidades = 'Sentidos, Religião, Sabedoria',
       atualizado_em = now()
 where id = 98
   and magia is not distinct from null
   and habilidades is not distinct from null;

-- Fantasma (Morto, estágio 9) — o nome diz
update public.criaturas set magia = 'Alucinação, Toque Gélido, Terror Fantasma',
       habilidades = 'Furtividade, Sentidos',
       atualizado_em = now()
 where id = 5
   and magia is not distinct from 'Alucinação, Toque Gélido'
   and habilidades is not distinct from null;

-- Abominação (Morto, estágio 10) — amálgama de corpos: vários membros
update public.criaturas set tecnicas_especiais = 'Resistência à Dor, Prender, Intimidar, Fúria, Ataques Múltiplos',
       atualizado_em = now()
 where id = 144
   and tecnicas_especiais is not distinct from 'Resistência à Dor, Prender, Intimidar';

-- Aparição (Morto, estágio 11) — Aura 7 com uma magia de toque e um ritual
update public.criaturas set magia = 'Aura Emocional, Toque Gélido, Terror Fantasma, Medo',
       habilidades = 'Furtividade, Sentidos',
       atualizado_em = now()
 where id = 1
   and magia is not distinct from 'Aura Emocional, Toque Gélido'
   and habilidades is not distinct from null;

-- Vampiro (Morto, estágio 12) — o vampiro drena a vida (Elo Vital devolve EF) — não tinha magia
update public.criaturas set magia = 'Elo Vital, Alucinação',
       atualizado_em = now()
 where id = 119
   and magia is not distinct from null;

-- Vingador (Morto, estágio 15) — persegue quem o matou
update public.criaturas set habilidades = 'Rastrear, Sentidos',
       atualizado_em = now()
 where id = 172
   and habilidades is not distinct from null;

-- Assombração (Morto, estágio 17) — Aura 6; só tinha toque
update public.criaturas set magia = 'Assombração, Toque Gélido, Terror Fantasma, Medo',
       habilidades = 'Furtividade, Sentidos',
       atualizado_em = now()
 where id = 3
   and magia is not distinct from 'Assombração, Toque Gélido'
   and habilidades is not distinct from null;

-- Necroarcano (Morto, estágio 20) — necromante de estágio 20 sem nenhuma magia de ataque
update public.criaturas set magia = 'Criação, Necroanimação, Putrefação, Degeneração Física, Toque Gélido',
       habilidades = 'Sentidos, Misticismo, Alfabetização, Sabedoria',
       atualizado_em = now()
 where id = 129
   and magia is not distinct from 'Criação, Necroanimação'
   and habilidades is not distinct from 'Sentidos';

-- Vladimir (Morto, estágio 20) — Esquiva não funciona (garra na mão principal)
update public.criaturas set tecnicas_especiais = 'Ataques Múltiplos, Ataque Oportuno, Voz de Comando, Hipnose, Fúria, Postura Ofensiva, Posicionamento, Imprevisibilidade, Desviar',
       atualizado_em = now()
 where id = 127
   and tecnicas_especiais is not distinct from 'Ataques Múltiplos, Ataque Oportuno, Voz de Comando, Hipnose, Fúria, Postura Ofensiva, Posicionamento, Esquiva, Desviar';

-- 3) CONFERIR DEPOIS (antes do commit)
-- 3a) quantas mudaram em relação ao backup (esperado: 144)
select count(*) as mudaram
  from public.criaturas c join backup.criaturas_tecnicas_magias_2026_12_05 b using (id)
 where (c.tecnicas_especiais, c.magia, c.habilidades) is distinct from (b.tecnicas_especiais, b.magia, b.habilidades);

-- 3b) nenhum nome órfão em técnicas, magias e habilidades (esperado: 0 linhas)
select c.id, c.nome, 'tecnica' as coluna, trim(x) as orfao
  from public.criaturas c, unnest(string_to_array(c.tecnicas_especiais, ',')) x
 where trim(x) <> '' and not exists (select 1 from public.tecnicas t where lower(t.nome) = lower(trim(x)))
union all
select c.id, c.nome, 'magia', trim(x)
  from public.criaturas c, unnest(string_to_array(c.magia, ',')) x
 where trim(x) <> '' and not exists (select 1 from public.magias m where lower(m.nome) = lower(trim(x)))
union all
select c.id, c.nome, 'habilidade', trim(x)
  from public.criaturas c, unnest(string_to_array(c.habilidades, ',')) x
 where trim(x) <> '' and not exists (select 1 from public.habilidades h where lower(h.nome) = lower(trim(x)));

-- 3c) o antes e o depois, lado a lado
select c.id, c.nome, c.estagio,
       b.tecnicas_especiais as tec_antes, c.tecnicas_especiais as tec_depois,
       b.magia as mag_antes, c.magia as mag_depois,
       b.habilidades as hab_antes, c.habilidades as hab_depois
  from public.criaturas c join backup.criaturas_tecnicas_magias_2026_12_05 b using (id)
 where (c.tecnicas_especiais, c.magia, c.habilidades) is distinct from (b.tecnicas_especiais, b.magia, b.habilidades)
 order by c.tipo, c.estagio, c.nome;

commit;

-- DESFAZER (se precisar):
-- update public.criaturas c
--    set tecnicas_especiais = b.tecnicas_especiais, magia = b.magia, habilidades = b.habilidades, atualizado_em = now()
--   from backup.criaturas_tecnicas_magias_2026_12_05 b
--  where b.id = c.id
--    and (c.tecnicas_especiais, c.magia, c.habilidades) is distinct from (b.tecnicas_especiais, b.magia, b.habilidades);

-- ------------------------------------------------------------
-- OPCIONAL, FORA DO PLANO (decisão do Mestre): magia que hoje não sai por
-- falta de karma — Aura abaixo de 1 não tem poço (karmaPelaRegra). Subir a
-- Aura para 1 muda também a Resistência à Magia (estágio + Aura). NÃO roda
-- junto; está comentado de propósito.
-- update public.criaturas set aura = 1, atualizado_em = now()
--  where id in (114,140,133,171,56,151,190,61,183,207,69,   -- elementais da água, terra e fogo
--               52,54,57,59,                                 -- simbiontes (Possessão)
--               111,96,204,220,                              -- Harpia, Sereia, Ciclope, Shai-Hulud
--               127)                                         -- Vladimir (6 magias)
--    and aura < 1;
