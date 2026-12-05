-- ============================================================
-- MAGIAS — a mecânica de combate que o texto promete (05/12/2026)
-- ============================================================
-- Usuário (05/12/2026): "Faça uma análise das magias e técnicas de combate, e
-- como elas funcionam em batalha e fora dela. Faça os ajustes necessários
-- para que as que funcionam em batalha sejam mais eficientes (algumas estão
-- sem mecânica em combate)."
--
-- A análise rodou o motor de verdade sobre as 246 magias. Desde 01–03/12 a
-- magia com `forma` preenchida ("por campos") não lê mais o texto dos níveis
-- nem o registro de semântica (01-core/magias-efeito.jsx): vale só
-- dano_base + multiplicador × posição do nível, no campo `afeta`, mais até
-- duas condições de valor fixo. Com isso 66 magias aplicavam MENOS do que o
-- texto diz (curas e bônus presos no valor do nível 1; ataques sem o dano) e
-- 59 apareciam na aba Apoio sem fazer nada.
--
-- Este script acerta os CAMPOS para o que o texto de cada magia diz:
--   A. ataques — o dano do texto (Relâmpago e Manipulação Infernal estavam
--      sem dano nenhum; Bastão de Luz era "Pessoal" e não alcançava ninguém);
--      dano na Energia Heroica com resistência onde o texto pede;
--   B. curas e apoios que passam a crescer com o nível (o efeito que cresce
--      vira o efeito principal; o segundo efeito fica como condição fixa, no
--      valor do nível 5);
--   C. três magias presas pela evocação ou pelo texto;
--   D. magias de combate sem mecânica que cabem no vocabulário atual
--      (karma como alvo, impedir evocação, tirar ações, resistência mágica).
--
-- NÃO entram aqui (pedem decisão): os cortes de equilíbrio (Relâmpago,
-- Feixes, Fogo Divino, Coordenação, Ato Falho, Corrente, Bravura…) e os
-- números que não estão no texto (Invisibilidade, Ira Divina, Olhar de
-- Predador, Força Sagrada, Aeromanipulação).
-- Meteoros fica com dano_base −8: os cinco fragmentos voltam pelo código
-- (fragmentosNoNivel), e 5 × 12 num alvo só seria dominante.
--
-- Desfazer: backup.magias_20261205 tem a tabela inteira de antes.
-- ============================================================

create table if not exists backup.magias_20261205 as select * from public.magias;

-- ── A. Ataques ───────────────────────────────────────────────────────
update public.magias set dano_base=-28, multiplicador=4, afeta='energia_fisica' where key='relampago';
update public.magias set dano_base=-28, multiplicador=4, afeta='energia_fisica', area=5 where key='manipulacao_infernal';
update public.magias set alcance='Toque' where key='bastao_de_luz';
update public.magias set dano_base=-12 where key in ('armadilha_natural','putrefacao');
update public.magias set area=5 where key='putrefacao';
update public.magias set dano_base=-24 where key='lamina_de_luz';
update public.magias set dano_base=-36 where key='energia_primordial';
update public.magias set dano_base=-6, multiplicador=5 where key in ('enxame_de_espinhos','verdade_ofuscante');
update public.magias set dano_base=-10, multiplicador=5, area=2 where key='frasco_incendiario';
update public.magias set dano_base=-6 where key='nevoa_caustica';
update public.magias set dano_base=-6, condicoes='[{"chave":"ataque","valor":-2,"rodadas":4}]' where key='degeneracao_fisica';
update public.magias set condicoes='[{"chave":"energia_fisica","valor":-2,"rodadas":3}]' where key in ('hidroataque','piroataque');
update public.magias set condicoes='[{"chave":"ataque","valor":-3,"rodadas":30}]' where key='auxilio_natural';
update public.magias set condicoes='[{"chave":"ataque","valor":-3,"rodadas":3}]'  where key='paradoxo';
update public.magias set forma='Indireta', afeta='energia_heroica', dano_base=-8, multiplicador=4 where key='covardia';
update public.magias set forma='Indireta', afeta='energia_heroica', dano_base=-6, multiplicador=4 where key='terror_fantasma';
update public.magias set forma='Indireta', afeta='energia_heroica', dano_base=-4, multiplicador=8, alvos=5 where key='narrativa_real';
update public.magias set forma='Direta', afeta='energia_fisica', dano_base=-20, multiplicador=4, elemento='celestial', alvos=1,
       condicoes='[{"chave":"energia_heroica","valor":-5,"rodadas":4}]' where key='fotoataque';
update public.magias set forma='Indireta', afeta='dano', dano_base=4, multiplicador=2, alvos=1 where key='ataque_impetuoso';
update public.magias set nivel_1='Reduza 1 de energia física por rodada.', nivel_3='Reduza 2 de energia física por rodada.',
       nivel_5='Reduza 3 de energia física por rodada.', nivel_7='Reduza 4 de energia física por rodada.',
       nivel_9='Reduza 5 de energia física por rodada.' where key='apontar_sufocante';

-- ── B. Curas e apoios que passam a crescer ───────────────────────────
update public.magias set afeta='energia_heroica', dano_base=3, multiplicador=2, condicoes='[]' where key in ('alivio_dourado','bencao_de_plandis');
update public.magias set afeta='energia_heroica', dano_base=8, multiplicador=6, condicoes='[]' where key='descanso_de_cruine';
update public.magias set afeta='energia_heroica', dano_base=8, multiplicador=8, condicoes='[]' where key='heroismo';
update public.magias set afeta='energia_heroica', dano_base=6, multiplicador=4, condicoes='[]' where key='mente_serena';
update public.magias set afeta='energia_heroica', dano_base=4, multiplicador=3, condicoes='[]' where key in ('paz_coletiva','restauracao_coletiva');
update public.magias set afeta='energia_fisica',  dano_base=6, multiplicador=4, condicoes='[]' where key='seiva_de_maira';
update public.magias set afeta='energia_fisica',  dano_base=1, multiplicador=2, condicoes='[]' where key='suplica_a_ganis';
update public.magias set afeta='energia_fisica',  dano_base=2, multiplicador=1, condicoes='[]' where key='esplendor_da_vida';
update public.magias set afeta='energia_fisica',  dano_base=4, multiplicador=4,
       condicoes='[{"chave":"energia_heroica","valor":12,"rodadas":1}]' where key='mare_restauradora';
update public.magias set forma='Direta', afeta='energia_fisica', dano_base=4, multiplicador=4, condicoes='[{"chave":"defesa","valor":4,"rodadas":5}]'  where key='justa_reparacao';
update public.magias set forma='Direta', afeta='energia_fisica', dano_base=6, multiplicador=4, condicoes='[{"chave":"defesa","valor":2,"rodadas":10}]' where key='tempera_da_carne';
update public.magias set forma='Direta', afeta='energia_fisica', dano_base=8, multiplicador=4, condicoes='[{"chave":"ataque","valor":2,"rodadas":5}]'  where key='sangue_de_batalha';
update public.magias set afeta='ataque', dano_base=1, multiplicador=1, condicoes='[{"chave":"energia_heroica","valor":35,"rodadas":1}]' where key='veu_de_maira';
update public.magias set afeta='ataque', dano_base=4, multiplicador=2, condicoes='[]' where key='arqueirismo';
update public.magias set forma='Direta', afeta='ataque', dano_base=-1, multiplicador=2, condicoes='[]' where key='aura_divina';
update public.magias set afeta='velocidade', dano_base=3,  multiplicador=1, condicoes='[]' where key in ('cadencia_veloz','espirito_felino');
update public.magias set afeta='velocidade', dano_base=-3, multiplicador=1, condicoes='[]' where key='peso_de_selimon';
update public.magias set afeta='velocidade', dano_base=-4, multiplicador=4, condicoes='[]' where key='distracao';
update public.magias set afeta='energia_fisica', dano_base=-1, multiplicador=1, condicoes='[]' where key='campo_de_trevas';

-- ── C. Presas pela evocação ou pelo texto ────────────────────────────
update public.magias set evocacao='Instantânea', duracao='3 rodadas' where key='selo_abismal';
update public.magias set evocacao='1 rodada' where key='cancao_do_animo';
update public.magias set forma='Indireta', condicoes='[{"chave":"defesa","valor":4,"rodadas":1}]' where key='pressagio_curativo';

-- ── D. De combate, sem mecânica, que cabem no vocabulário atual ──────
update public.magias set afeta='karma', dano_base=-1, multiplicador=2, alvos=1 where key='cataclisma';
update public.magias set afeta='karma', dano_base=-4, multiplicador=4, alvos=5 where key='explosao_mistica';
update public.magias set afeta='karma', dano_base=-8, multiplicador=4, alvos=5 where key='rompimento_de_harmonia';
update public.magias set afeta='karma', dano_base=1,  multiplicador=2, alvos=1 where key='mutualidade';
update public.magias set condicoes='[{"chave":"atencao","valor":-10,"rodadas":1}]', alvos=5 where key='silencio';
update public.magias set condicoes='[{"chave":"acao","valor":-9,"rodadas":1}]', alvos=1 where key='cancao_do_controle';
update public.magias set condicoes='[{"chave":"acao","valor":-2,"rodadas":1}]', alvos=1 where key='ordens';
-- afeta não aceita resistência mágica (magias_afeta_chk): entra como condição, no valor do nível 5.
update public.magias set condicoes='[{"chave":"resistencia_magica","valor":6,"rodadas":3}]' where key='refletir';
update public.magias set alcance='10 metros', afeta='ataque', dano_base=1, multiplicador=2, alvos=1 where key='aprimoramento_animal';

-- ── Conferência ──────────────────────────────────────────────────────
-- select count(*) from public.magias m join backup.magias_20261205 b using (key)
--  where to_jsonb(m) - 'atualizado_em' is distinct from to_jsonb(b) - 'atualizado_em';   -- as magias que mudaram
