-- ============================================================
-- magias-tecnicas-novas-2026-12-05.sql
-- ============================================================
-- Pedido do usuário (05/12/2026): "Aprovo todas." — sobre a lista de
-- sugestões de magias e técnicas novas e de cortes de equilíbrio do mesmo dia.
--
-- O que entra:
--   A) 10 magias de jogador (Acalmar Fera, Instigar Fera, Espinho Certeiro,
--      Cataplasma Vivo, Marca do Caçador, Contracanto, Acalanto, Escudo da Fé,
--      Grilhões de Gelo, Contramágica) e o pergaminho que ensina cada uma.
--   B) 4 magias de Sopro, só de criatura (fogo, gelo, pedra, vento), e o Sopro
--      do elemento nas criaturas de Hálito com Aura >= 1 e estágio >= 9.
--   C) 9 técnicas de jogador + E) 9 técnicas de setembro
--      (docs/sugestoes-tecnicas.md), todas por condições, e os pergaminhos.
--   D) 7 técnicas de criatura (Peçonha, Rugido Aterrador, Olhar Petrificante,
--      Teia, Dreno, Canto, Regeneração) e a distribuição nas criaturas.
--   F) Cortes: Relâmpago 20→36, Feixes Incandescentes 24→40, Coordenação
--      +1→+5 por 10 rodadas, Corrente 2/4/6/8/10 rodadas, Ato Falho 5 rodadas,
--      Hipnose de uso Único por 2 rodadas, Bote Selvagem 2 rodadas.
--
-- `custo` é o custo de APRENDIZADO (pontos). O karma de lançar é o nível.
--
-- Como desfazer (tabelas inteiras de antes, no schema backup):
--   backup.magias_novas_2026_12_05, backup.tecnicas_novas_2026_12_05,
--   backup.criaturas_sopro_2026_12_05, backup.criaturas_tecnicas_novas_2026_12_05,
--   backup.itens_pergaminhos_novos_2026_12_05 (só os pergaminhos).
--   Novas: delete from magias/tecnicas/itens pelas chaves abaixo; as alteradas
--   voltam com update ... from backup.<tabela> b where b.key = <tabela>.key
--   (criaturas: por id, colunas magia e tecnicas_especiais).
-- ============================================================

-- ── 0. Backups ───────────────────────────────────────────────
create schema if not exists backup;
create table if not exists backup.magias_novas_2026_12_05 as select * from public.magias;
create table if not exists backup.tecnicas_novas_2026_12_05 as select * from public.tecnicas;
create table if not exists backup.criaturas_sopro_2026_12_05 as select * from public.criaturas;
create table if not exists backup.criaturas_tecnicas_novas_2026_12_05 as select * from public.criaturas;
create table if not exists backup.itens_pergaminhos_novos_2026_12_05 as select * from public.itens where slug like 'pergaminho_%';

-- ── A. Dez magias de jogador ─────────────────────────────────
-- Energia com duração de N rodadas age na chegada e a cada virada (N vezes):
-- Cataplasma Vivo e Acalanto são "por rodada". A Contramágica grava metade
-- (base -1, mult 1) por 2 rodadas: o total é o aprovado (-2 → -10) e a
-- Atenção -3 dura as 2 rodadas. Grilhões de Gelo é Direta: o golpe é um só e
-- só a velocidade segue a duração.
insert into magias (key, nome, classe, tipo, custo, evocacao, alcance, duracao, alvos, forma, elemento, afeta, dano_base, multiplicador, condicoes, descricao, nivel_1, nivel_3, nivel_5, nivel_7, nivel_9, atualizado_em) values
('acalmar_fera', 'Acalmar Fera', 'Transmutação', 'Básica', 1, '1 rodada', '15 metros', 'Variável', 1, 'Indireta', null, null, null, null,
 '[{"chave":"acao","valor":-9,"rodadas":1}]',
 'Você fala baixo à fera e ela esquece a fome e o medo, como o cão que reconhece a voz do dono. O animal que falhar em um teste de resistência mágica fica sem ações enquanto a magia durar. Não tem efeito sobre o que não é animal.',
 'A magia tem duração de 1 rodada.', 'A magia tem duração de 2 rodadas.', 'A magia tem duração de 3 rodadas.', 'A magia tem duração de 4 rodadas.', 'A magia tem duração de 5 rodadas.', now()),
('instigar_fera', 'Instigar Fera', 'Transmutação', 'Básica', 2, 'Instantânea', '10 metros', '5 rodadas', 1, 'Indireta', null, 'ataque', 1, 1,
 '[{"chave":"velocidade","valor":3,"rodadas":5}]',
 'Com uma palavra e um estalo de língua, você acorda no animal que luta ao seu lado a fúria da caçada: o pelo se eriça e o bote sai antes do grito. Só alcança um animal aliado.',
 'Aumenta 1 coluna de ataque e 3 de velocidade.', 'Aumenta 2 colunas de ataque e 3 de velocidade.', 'Aumenta 3 colunas de ataque e 3 de velocidade.', 'Aumenta 4 colunas de ataque e 3 de velocidade.', 'Aumenta 5 colunas de ataque e 3 de velocidade.', now()),
('espinho_certeiro', 'Espinho Certeiro', 'Transmutação', 'Básica', 1, '1 rodada', '30 metros', 'Instantânea', 1, 'Direta', 'terra', 'energia_fisica', -8, 4,
 null,
 'Você arranca da terra um espinho duro como osso, do tamanho de uma flecha, e o lança contra o alvo. Voa reto, sem arco e sem corda.',
 'Causa 8 de dano elemental de terra.', 'Causa 12 de dano elemental de terra.', 'Causa 16 de dano elemental de terra.', 'Causa 20 de dano elemental de terra.', 'Causa 24 de dano elemental de terra.', now()),
('cataplasma_vivo', 'Cataplasma Vivo', 'Transmutação', 'Básica', 2, '1 rodada', 'Toque', '3 rodadas', 1, 'Indireta', null, 'energia_fisica', 2, 1,
 null,
 'Você deita sobre a ferida um punhado de musgo e raiz que continua crescendo: a planta bebe o sangue ruim e fecha a carne aos poucos. Enquanto dura, o ferido recupera energia física a cada rodada.',
 'Restaura 2 de energia física por rodada.', 'Restaura 3 de energia física por rodada.', 'Restaura 4 de energia física por rodada.', 'Restaura 5 de energia física por rodada.', 'Restaura 6 de energia física por rodada.', now()),
('marca_do_cacador', 'Marca do Caçador', 'Transmutação', 'Básica', 1, 'Instantânea', '30 metros', '5 rodadas', 1, 'Indireta', null, 'defesa', -1, 1,
 null,
 'Você aponta a presa e ela passa a deixar rastro até no ar: cada passo, cada guarda aberta fica à vista de quem caça com você. O alvo que falhar em um teste de resistência mágica tem a defesa reduzida enquanto a marca durar.',
 'Reduz 1 coluna de defesa.', 'Reduz 2 colunas de defesa.', 'Reduz 3 colunas de defesa.', 'Reduz 4 colunas de defesa.', 'Reduz 5 colunas de defesa.', now()),
('contracanto', 'Contracanto', 'Encanto', 'Básica', 2, 'Instantânea', '10 metros', '3 rodadas', 3, 'Indireta', null, null, null, null,
 '[{"chave":"resistencia_magica","valor":4,"rodadas":3},{"chave":"atencao","valor":2,"rodadas":3}]',
 'Você ergue uma melodia por baixo da voz do inimigo, e a magia dele perde o compasso antes de chegar. Até 3 aliados resistem melhor à magia e não têm a evocação interrompida.',
 'Aumenta 4 de resistência mágica e protege a evocação por 2 rodadas.', 'Aumenta 4 de resistência mágica e protege a evocação por 2 rodadas.', 'Aumenta 4 de resistência mágica e protege a evocação por 2 rodadas.', 'Aumenta 4 de resistência mágica e protege a evocação por 2 rodadas.', 'Aumenta 4 de resistência mágica e protege a evocação por 2 rodadas.', now()),
('acalanto', 'Acalanto', 'Encanto', 'Básica', 2, '1 rodada', '10 metros', '3 rodadas', 5, 'Indireta', null, 'energia_heroica', 2, 1,
 null,
 'Você canta baixo a cantiga que se canta aos feridos na vigília, e o cansaço larga os ombros de quem ouve. Até 5 aliados recuperam energia heroica a cada rodada enquanto a canção durar.',
 'Restaura 2 de energia heroica por rodada.', 'Restaura 3 de energia heroica por rodada.', 'Restaura 4 de energia heroica por rodada.', 'Restaura 5 de energia heroica por rodada.', 'Restaura 6 de energia heroica por rodada.', now()),
('escudo_da_fe', 'Escudo da Fé', 'Milagre', 'Básica', 2, '1 rodada', 'Toque', '5 rodadas', 1, 'Indireta', null, 'defesa', 2, 1,
 '[{"chave":"resistencia_fisica","valor":2,"rodadas":5}]',
 'Você põe a mão sobre o protegido e roga por ele; a prece fica onde a mão esteve, como um escudo que ninguém vê. Os golpes o encontram com mais dificuldade, e o corpo aguenta melhor o veneno e a dor.',
 'Aumenta 2 colunas de defesa e 2 de resistência física.', 'Aumenta 3 colunas de defesa e 2 de resistência física.', 'Aumenta 4 colunas de defesa e 2 de resistência física.', 'Aumenta 5 colunas de defesa e 2 de resistência física.', 'Aumenta 6 colunas de defesa e 2 de resistência física.', now()),
('grilhoes_de_gelo', 'Grilhões de Gelo', 'Feitiço', 'Básica', 2, '1 rodada', '20 metros', '3 rodadas', 1, 'Direta', 'agua', 'energia_fisica', -4, 2,
 '[{"chave":"velocidade","valor":-6,"rodadas":3}]',
 'Você faz a água do ar fechar-se em anéis de gelo nos tornozelos e nos pulsos do alvo. O frio queima a pele, e o peso do gelo o atrasa enquanto não derrete.',
 'Causa 4 de dano elemental de água e reduz 6 de velocidade.', 'Causa 6 de dano elemental de água e reduz 6 de velocidade.', 'Causa 8 de dano elemental de água e reduz 6 de velocidade.', 'Causa 10 de dano elemental de água e reduz 6 de velocidade.', 'Causa 12 de dano elemental de água e reduz 6 de velocidade.', now()),
('contramagica', 'Contramágica', 'Feitiço', 'Básica', 2, 'Instantânea', '20 metros', '2 rodadas', 1, 'Indireta', null, 'karma', -1, 1,
 '[{"chave":"atencao","valor":-3,"rodadas":2}]',
 'Você corta o fio entre o conjurador e a própria magia, como quem sopra a vela de outro. O alvo que falhar em um teste de resistência mágica perde karma e não consegue começar evocações de até 3 rodadas.',
 'Reduz 1 de karma por rodada (2 no total) e impede evocações de até 3 rodadas.', 'Reduz 2 de karma por rodada (4 no total) e impede evocações de até 3 rodadas.', 'Reduz 3 de karma por rodada (6 no total) e impede evocações de até 3 rodadas.', 'Reduz 4 de karma por rodada (8 no total) e impede evocações de até 3 rodadas.', 'Reduz 5 de karma por rodada (10 no total) e impede evocações de até 3 rodadas.', now())
on conflict (key) do nothing;

-- ── B. Quatro Sopros, só de criatura (sem pergaminho) ────────
insert into magias (key, nome, classe, tipo, custo, evocacao, alcance, duracao, alvos, area, forma, elemento, afeta, dano_base, multiplicador, condicoes, descricao, nivel_1, nivel_3, nivel_5, nivel_7, nivel_9, atualizado_em) values
('sopro_de_fogo', 'Sopro de Fogo', 'Feitiço', 'Básica', 2, 'Instantânea', '10 metros', 'Instantânea', 1, 3, 'Direta', 'fogo', 'energia_fisica', -16, 6, null,
 'A criatura abre a goela e despeja fogo sobre o que está à frente. Quem está perto do alvo queima junto.',
 'Causa 16 de dano elemental de fogo.', 'Causa 22 de dano elemental de fogo.', 'Causa 28 de dano elemental de fogo.', 'Causa 34 de dano elemental de fogo.', 'Causa 40 de dano elemental de fogo.', now()),
('sopro_de_gelo', 'Sopro de Gelo', 'Feitiço', 'Básica', 2, 'Instantânea', '10 metros', 'Instantânea', 1, 3, 'Direta', 'agua', 'energia_fisica', -16, 6, null,
 'A criatura sopra um vento branco que racha escudo e pele. Quem está perto do alvo é colhido pela geada.',
 'Causa 16 de dano elemental de água.', 'Causa 22 de dano elemental de água.', 'Causa 28 de dano elemental de água.', 'Causa 34 de dano elemental de água.', 'Causa 40 de dano elemental de água.', now()),
('sopro_de_pedra', 'Sopro de Pedra', 'Feitiço', 'Básica', 2, 'Instantânea', '10 metros', 'Instantânea', 1, 3, 'Direta', 'terra', 'energia_fisica', -16, 6, null,
 'A criatura cospe uma torrente de cascalho e areia com a força de um desabamento. Quem está perto do alvo é apedrejado junto.',
 'Causa 16 de dano elemental de terra.', 'Causa 22 de dano elemental de terra.', 'Causa 28 de dano elemental de terra.', 'Causa 34 de dano elemental de terra.', 'Causa 40 de dano elemental de terra.', now()),
('sopro_de_vento', 'Sopro de Vento', 'Feitiço', 'Básica', 2, 'Instantânea', '10 metros', 'Instantânea', 1, 3, 'Direta', 'ar', 'energia_fisica', -16, 6, null,
 'A criatura solta um vendaval que corta como lâmina e arranca o fôlego. Quem está perto do alvo é atingido pela rajada.',
 'Causa 16 de dano elemental de ar.', 'Causa 22 de dano elemental de ar.', 'Causa 28 de dano elemental de ar.', 'Causa 34 de dano elemental de ar.', 'Causa 40 de dano elemental de ar.', now())
on conflict (key) do nothing;

-- O Sopro nas criaturas de Hálito que têm karma (Aura >= 1) e estágio >= 9.
-- Paraelementais (dois elementos): um Sopro diferente para cada um.
update criaturas c
   set magia = c.magia || ', ' || s.sopro, atualizado_em = now()
  from (values
    ('Dragão', 'Sopro de Fogo'), ('Dragão Ancião', 'Sopro de Fogo'), ('Dragão Jovem', 'Sopro de Fogo'),
    ('Draquae', 'Sopro de Gelo'), ('Draquae Ancião', 'Sopro de Gelo'), ('Draquae Jovem', 'Sopro de Gelo'),
    ('Drake Ancião', 'Sopro de Pedra'), ('Drake Jovem', 'Sopro de Pedra'),
    ('Dradenar', 'Sopro de Vento'), ('Dradenar Jovem', 'Sopro de Vento'),
    ('Elemental do Ar II', 'Sopro de Vento'), ('Elemental do Ar III', 'Sopro de Vento'),
    ('Paraelemental Vulcânico', 'Sopro de Fogo'), ('Paraelemental Etéreo', 'Sopro de Gelo'),
    ('Paraelemental Viscoso', 'Sopro de Pedra'), ('Paraelemental Elétrico', 'Sopro de Vento')
  ) as s(nome, sopro)
 where c.nome = s.nome
   and c.equipamento @> '[{"slug":"halito"}]'
   and c.aura >= 1 and c.estagio >= 9
   and c.magia is not null and c.magia not like '%Sopro de %';

-- ── C. Nove técnicas de jogador ──────────────────────────────
insert into tecnicas (key, nome, custo, uso, grupo_armas, grupo_armaduras, ajuste, tipo, alvos, alcance, duracao, dificuldade, execucao, rodadas, condicoes, efeito, descricao, atualizado_em) values
('quebrar_concentracao', 'Quebrar Concentração', 2, 'Intermitente', 'CL, PL, PM', 'Livre', 'percepcao', 'Especializada', 1, '10 metros', '2 rodadas', 'Difícil', 'Instantânea', 2,
 '[{"chave":"atencao","valor":-2,"rodadas":2}]',
 'O alvo não consegue começar evocações de 1 ou 2 rodadas.',
 'Uma pedra na têmpora, um grito na hora certa, a ponta da lâmina diante dos olhos: você aprende a escolher o instante em que o conjurador respira para falar.', now()),
('golpe_na_garganta', 'Golpe na Garganta', 2, 'Único', 'CD, EL', 'L', 'agilidade', 'Especializada', 1, '5 metros', '2 rodadas', 'Difícil', 'Instantânea', 2,
 '[{"chave":"karma","valor":-3,"rodadas":2}]',
 'O alvo perde 3 de karma agora e na rodada seguinte.',
 'Um golpe seco na garganta, com o punho da adaga ou a borda da mão. Quem não tem voz não termina a prece.', now()),
('enredar', 'Enredar', 1, 'Intermitente', 'CI', 'L, M', 'agilidade', 'Básica', 1, '5 metros', '3 rodadas', 'Médio', 'Instantânea', 3,
 '[{"chave":"velocidade","valor":-6,"rodadas":3},{"chave":"defesa","valor":-3,"rodadas":3}]',
 'O alvo fica enredado: mais lento e mais fácil de acertar.',
 'Você lança a corrente ou a rede nas pernas do adversário e puxa. Ele continua de pé, mas luta amarrado.', now()),
('muralha_de_aco', 'Muralha de Aço', 2, 'Único', 'Livre', 'P', 'fisico', 'Especializada', 1, 'Pessoal', '3 rodadas', 'Médio', 'Instantânea', 3,
 '[{"chave":"defesa","valor":5,"rodadas":3},{"chave":"velocidade","valor":-5,"rodadas":3}]',
 'Você finca os pés: defende melhor e anda menos.',
 'Você finca os pés, baixa o elmo e deixa o aço receber o que vier. Não se avança assim; também não se recua.', now()),
('golpe_atordoante', 'Golpe Atordoante', 2, 'Único', 'EM, EP', 'Livre', 'forca', 'Especializada', 1, '5 metros', '1 rodada', 'Muito Difícil', 'Instantânea', 1,
 '[{"chave":"acao","valor":-1,"rodadas":1}]',
 'O alvo perde uma ação nesta rodada.',
 'Um golpe com o peso todo da arma no elmo ou na nuca. O adversário ouve sinos e perde o instante em que ia agir.', now()),
('estancar_ferida', 'Estancar Ferida', 1, 'Intermitente', 'Livre', 'Livre', 'intelecto', 'Básica', 1, '5 metros', '2 rodadas', 'Médio', 'Instantânea', 2,
 '[{"chave":"energia_fisica","valor":3,"rodadas":2}]',
 'Um aliado recupera 3 de energia física agora e na rodada seguinte.',
 'Pano apertado, torniquete, um nó de soldado: você aprende a segurar o sangue de um companheiro no meio da luta, sem esperar o sacerdote.', now()),
('desarmar', 'Desarmar', 2, 'Intermitente', 'CL, CM, EL, EM, CI', 'L, M', 'agilidade', 'Especializada', 1, '5 metros', '2 rodadas', 'Difícil', 'Instantânea', 2,
 '[{"chave":"ataque","valor":-5,"rodadas":2},{"chave":"dano","valor":-3,"rodadas":2}]',
 'A arma do alvo sai do jeito: ele acerta menos e fere menos.',
 'Você prende a arma do adversário na sua, torce e bate no pulso. Ele não a larga, mas demora a tê-la firme outra vez.', now()),
('recobrar_o_folego', 'Recobrar o Fôlego', 2, 'Único', 'Livre', 'Livre', 'fisico', 'Básica', 1, 'Pessoal', '3 rodadas', 'Médio', 'Instantânea', 3,
 '[{"chave":"energia_heroica","valor":3,"rodadas":3}]',
 'Você recupera 3 de energia heroica por rodada.',
 'Você aprende a respirar como os corredores de recado: fundo, contado, mesmo com o inimigo à frente. O fôlego volta antes do medo.', now()),
('guarda_do_conjurador', 'Guarda do Conjurador', 1, 'Intermitente', 'Livre', 'M, P', 'percepcao', 'Básica', 1, '5 metros', '2 rodadas', 'Médio', 'Instantânea', 2,
 '[{"chave":"atencao","valor":2,"rodadas":2}]',
 'A evocação de um aliado não pode ser interrompida por 2 rodadas.',
 'Você se põe entre o conjurador e a luta, escudo erguido, e apara o que vier interromper a evocação dele.', now())
on conflict (key) do nothing;

-- ── E. Nove técnicas de setembro (docs/sugestoes-tecnicas.md) ─
-- O documento usava "Seu total de X" (valor = total da técnica). A condição
-- pede número fixo e teste: viraram teste Médio com valor fixo. Grito de
-- Reunião (energia emprestada) virou recuperação por rodada; Travar Lâmina
-- (-25% do dano) virou dano -6.
insert into tecnicas (key, nome, custo, uso, grupo_armas, grupo_armaduras, ajuste, tipo, alvos, alcance, duracao, dificuldade, execucao, rodadas, condicoes, efeito, descricao, atualizado_em) values
('passo_ligeiro', 'Passo Ligeiro', 1, 'Intermitente', 'Livre', 'Livre', 'agilidade', 'Básica', 1, 'Pessoal', '1 rodada', 'Médio', 'Instantânea', 1,
 '[{"chave":"velocidade","valor":5,"rodadas":1},{"chave":"defesa","valor":3,"rodadas":1}]',
 'Um teste de Passo Ligeiro (Médio) adiciona 5 à sua velocidade e 3 à sua defesa por 1 rodada.',
 'Pés leves, joelhos soltos, nunca dois passos na mesma linha. Você chega antes e já não está onde o golpe cai.', now()),
('marcha_de_guerra', 'Marcha de Guerra', 2, 'Único', 'Livre', 'Livre', 'fisico', 'Especializada', 4, '10 metros', '3 rodadas', 'Médio', 'Instantânea', 3,
 '[{"chave":"velocidade","valor":5,"rodadas":3}]',
 'Um teste de Marcha de Guerra (Médio) adiciona 5 à velocidade de 4 alvos por 3 rodadas.',
 'Você dita a cadência em voz alta, como o tambor da tropa, e os companheiros acertam o passo pelo seu.', now()),
('travar_passagem', 'Travar Passagem', 1, 'Intermitente', 'Livre', 'Livre', 'fisico', 'Especializada', 1, '5 metros', '2 rodadas', 'Médio', 'Instantânea', 2,
 '[{"chave":"velocidade","valor":-8,"rodadas":2}]',
 'Um teste de Travar Passagem (Médio) subtrai 8 da velocidade de 1 alvo por 2 rodadas.',
 'Você ocupa o caminho com o corpo e a arma, e o adversário precisa dar a volta ou passar por cima.', now()),
('formacao_de_escudos', 'Formação de Escudos', 2, 'Único', 'Livre', 'Livre', 'fisico', 'Especializada', 3, '5 metros', '3 rodadas', 'Médio', 'Instantânea', 3,
 '[{"chave":"defesa","valor":3,"rodadas":3}]',
 'Um teste de Formação de Escudos (Médio) adiciona 3 à defesa de 3 alvos por 3 rodadas.',
 'Ombro com ombro, escudo sobre escudo: você ordena a linha, e a defesa de um passa a ser a de todos.', now()),
('sinal_combinado', 'Sinal Combinado', 1, 'Intermitente', 'Livre', 'Livre', 'percepcao', 'Básica', 2, '10 metros', '1 rodada', 'Médio', 'Instantânea', 1,
 '[{"chave":"ataque","valor":3,"rodadas":1}]',
 'Um teste de Sinal Combinado (Médio) adiciona 3 à coluna de ataque de 2 alvos por 1 rodada.',
 'Um assobio curto, um gesto de dois dedos combinado na véspera. Os companheiros sabem que é agora.', now()),
('grito_de_reuniao', 'Grito de Reunião', 2, 'Único', 'Livre', 'Livre', 'carisma', 'Básica', 3, '10 metros', '3 rodadas', 'Médio', 'Instantânea', 3,
 '[{"chave":"energia_heroica","valor":2,"rodadas":3}]',
 'Um teste de Grito de Reunião (Médio) restaura 2 de energia heroica de 3 alvos por rodada, por 3 rodadas.',
 'Você ergue a voz acima do ferro e chama os seus pelo nome. Quem ia ceder torna a erguer a arma.', now()),
('golpe_nos_nervos', 'Golpe nos Nervos', 2, 'Intermitente', 'PL, CD', 'Livre', 'percepcao', 'Especializada', 1, '5 metros', '3 rodadas', 'Difícil', 'Instantânea', 3,
 '[{"chave":"resistencia_fisica","valor":-3,"rodadas":3}]',
 'Um teste de Golpe nos Nervos (Difícil) subtrai 3 da resistência física de 1 alvo por 3 rodadas.',
 'Você conhece os pontos onde o corpo falha: atrás do joelho, sob a axila, na base do pescoço. Um toque de lâmina ali, e a carne deixa de resistir ao que vier depois.', now()),
('desconcentrar', 'Desconcentrar', 1, 'Intermitente', 'Livre', 'Livre', 'carisma', 'Especializada', 1, '10 metros', '2 rodadas', 'Médio', 'Instantânea', 2,
 '[{"chave":"resistencia_magica","valor":-3,"rodadas":2}]',
 'Um teste de Desconcentrar (Médio) subtrai 3 da resistência mágica de 1 alvo por 2 rodadas.',
 'Insulto, areia nos olhos, uma gargalhada fora de hora. O adversário perde o juízo um instante, e a magia dos seus encontra a porta aberta.', now()),
('travar_lamina', 'Travar Lâmina', 2, 'Intermitente', 'Livre', 'Livre', 'agilidade', 'Especializada', 1, '5 metros', '2 rodadas', 'Difícil', 'Instantânea', 2,
 '[{"chave":"dano","valor":-6,"rodadas":2}]',
 'Um teste de Travar Lâmina (Difícil) subtrai 6 do dano de 1 alvo por 2 rodadas.',
 'Você recebe o golpe na guarda, prende a lâmina do adversário e a entorta contra o chão. Arma torta fere menos.', now())
on conflict (key) do nothing;

-- ── D. Sete técnicas de criatura (sem pergaminho) ────────────
-- A técnica tem UMA contagem de rodadas para todas as condições. Por isso:
-- Teia fica só com a velocidade (-10 por 3 rodadas; a "ação -1 por 1 rodada"
-- não cabe junto) e Dreno vale 1 rodada com o karma somado (-4 de uma vez,
-- no lugar de -2 por 2 rodadas).
insert into tecnicas (key, nome, custo, uso, grupo_armas, grupo_armaduras, ajuste, tipo, alvos, alcance, duracao, dificuldade, execucao, rodadas, condicoes, efeito, descricao, atualizado_em) values
('peconha', 'Peçonha', 2, 'Intermitente', 'Livre', 'Livre', 'fisico', 'Básica', 1, '5 metros', '5 rodadas', 'Médio', 'Instantânea', 5,
 '[{"chave":"energia_fisica","valor":-2,"rodadas":5}]',
 'Um teste de Peçonha (Médio) causa 2 de dano na energia física do alvo por 5 rodadas.',
 'Algumas criaturas trazem veneno nas presas, no ferrão ou na saliva, e a ferida continua a matar depois da mordida.', now()),
('rugido_aterrador', 'Rugido Aterrador', 2, 'Único', 'Livre', 'Livre', 'carisma', 'Básica', 3, '10 metros', '1 rodada', 'Médio', 'Instantânea', 1,
 '[{"chave":"acao","valor":-1,"rodadas":1}]',
 'Um teste de Rugido Aterrador (Médio) tira 1 ação de até 3 alvos nesta rodada.',
 'Algumas criaturas rugem de modo que o chão responde. Quem ouve de perto hesita antes de erguer a arma.', now()),
('olhar_petrificante', 'Olhar Petrificante', 2, 'Único', 'Livre', 'Livre', 'aura', 'Básica', 1, '10 metros', '3 rodadas', 'Difícil', 'Instantânea', 3,
 '[{"chave":"acao","valor":-2,"rodadas":3},{"chave":"velocidade","valor":-10,"rodadas":3}]',
 'Um teste de Olhar Petrificante (Difícil) tira 2 ações e 10 de velocidade do alvo por 3 rodadas.',
 'Algumas criaturas têm olhos que endurecem a carne de quem os encara: os membros pesam como pedra e o corpo demora a obedecer.', now()),
('teia', 'Teia', 2, 'Intermitente', 'Livre', 'Livre', 'agilidade', 'Básica', 1, '10 metros', '3 rodadas', 'Médio', 'Instantânea', 3,
 '[{"chave":"velocidade","valor":-10,"rodadas":3}]',
 'Um teste de Teia (Médio) subtrai 10 da velocidade do alvo por 3 rodadas.',
 'Algumas criaturas lançam fios grossos e pegajosos sobre a presa, que mal consegue arrastar os pés.', now()),
('dreno', 'Dreno', 2, 'Intermitente', 'Livre', 'Livre', 'aura', 'Básica', 1, '5 metros', '1 rodada', 'Médio', 'Instantânea', 1,
 '[{"chave":"energia_heroica","valor":-5,"rodadas":1},{"chave":"karma","valor":-4,"rodadas":1}]',
 'Um teste de Dreno (Médio) tira 5 de energia heroica e 4 de karma do alvo.',
 'Algumas criaturas sem corpo se alimentam do ânimo dos vivos: o toque delas não deixa ferida, só cansaço e frio.', now()),
('canto', 'Canto', 2, 'Intermitente', 'Livre', 'Livre', 'carisma', 'Básica', 3, '10 metros', '2 rodadas', 'Difícil', 'Instantânea', 2,
 '[{"chave":"atencao","valor":-2,"rodadas":2},{"chave":"ataque","valor":-3,"rodadas":2}]',
 'Um teste de Canto (Difícil) impede evocações de 1 ou 2 rodadas e subtrai 3 da coluna de ataque de até 3 alvos por 2 rodadas.',
 'Algumas criaturas têm uma voz que não se consegue deixar de ouvir. O braço afrouxa, e as palavras da evocação se perdem.', now()),
('regeneracao', 'Regeneração', 2, 'Único', 'Livre', 'Livre', 'fisico', 'Básica', 1, 'Pessoal', '5 rodadas', 'Médio', 'Instantânea', 5,
 '[{"chave":"energia_fisica","valor":2,"rodadas":5}]',
 'Um teste de Regeneração (Médio) restaura 2 de energia física por rodada, por 5 rodadas.',
 'Algumas criaturas fecham as próprias feridas diante dos olhos de quem as abriu.', now())
on conflict (key) do nothing;

-- As técnicas novas nas criaturas. Regra: no máximo UMA técnica de alvo
-- inimigo e uso Intermitente por criatura — onde já havia uma e a nova é a
-- assinatura, a nova entra no lugar (Laracna, Sombra, Aparição, Harpia).
update criaturas set tecnicas_especiais = tecnicas_especiais || ', Peçonha', atualizado_em = now()
 where nome = 'Cascavel' and tecnicas_especiais not like '%Peçonha%';
update criaturas set tecnicas_especiais = tecnicas_especiais || ', Rugido Aterrador', atualizado_em = now()
 where (nome in ('Leão do Império', 'Cérberus') or (tipo = 'Dragão' and estagio >= 18))
   and tecnicas_especiais not like '%Rugido Aterrador%';
update criaturas set tecnicas_especiais = tecnicas_especiais || ', Olhar Petrificante', atualizado_em = now()
 where nome in ('Medusa', 'Basilisco') and tecnicas_especiais not like '%Olhar Petrificante%';
update criaturas set tecnicas_especiais = replace(tecnicas_especiais, 'Prender', 'Teia'), atualizado_em = now()
 where nome = 'Laracna' and tecnicas_especiais not like '%Teia%';
update criaturas set tecnicas_especiais = replace(tecnicas_especiais, 'Posicionamento', 'Dreno'), atualizado_em = now()
 where nome = 'Sombra' and tecnicas_especiais not like '%Dreno%';
update criaturas set tecnicas_especiais = replace(tecnicas_especiais, 'Ataque Oportuno', 'Dreno'), atualizado_em = now()
 where nome = 'Aparição' and tecnicas_especiais not like '%Dreno%';
update criaturas set tecnicas_especiais = tecnicas_especiais || ', Dreno', atualizado_em = now()
 where nome = 'Fantasma' and tecnicas_especiais not like '%Dreno%';
update criaturas set tecnicas_especiais = tecnicas_especiais || ', Canto', atualizado_em = now()
 where nome = 'Sereia' and tecnicas_especiais not like '%Canto%';
update criaturas set tecnicas_especiais = replace(tecnicas_especiais, 'Inibir Ataque', 'Canto'), atualizado_em = now()
 where nome = 'Harpia' and tecnicas_especiais not like '%Canto%';
update criaturas set tecnicas_especiais = tecnicas_especiais || ', Regeneração', atualizado_em = now()
 where nome in ('Trol', 'Vampiro', 'Fênix') and tecnicas_especiais not like '%Regeneração%';

-- ── Pergaminhos: o item que ensina (aprender_magia / aprender_tecnica) ──
-- Mesmo molde dos 311 que existem: slug pergaminho_<key> (magia) e
-- pergaminho_tecnica_<key> (técnica), 500 e 400 moedas de latão por ponto de
-- custo de aprendizado. Livros (livro_pergaminhos) não foram tocados.
insert into itens (slug, nome, grupo, ocupa, tipo, valor_latao, magia, descricao, magico, origem, icone, base, atualizado_em)
select 'pergaminho_' || m.key, 'Pergaminho ' || m.nome, 'Consumíveis', 0.1, 'S', 500 * m.custo, m.nome,
       'Pergaminho com instruções para o aprendizado da magia ' || m.nome || ', '
         || case m.classe when 'Feitiço' then 'um feitiço' when 'Milagre' then 'um milagre' when 'Encanto' then 'um encanto' else 'uma transmutação' end
         || ' de alcance ' || m.alcance || ' e duração ' || m.duracao || '. Aprendê-la custa 24 horas de '
         || case m.classe when 'Feitiço' then 'Estudar' when 'Milagre' then 'Orar' when 'Encanto' then 'Praticar' else 'Meditar' end
         || ', e só na primeira vez: com o nível 1 na ficha, os níveis seguintes valem assim que você compra.',
       true, 'Comum', 'ti-file-star',
       case m.classe when 'Feitiço' then 'pergaminho-feitico' when 'Milagre' then 'pergaminho-milagre' when 'Encanto' then 'pergaminho-encanto' else 'pergaminho-transmutacao' end,
       now()
  from magias m
 where m.key in ('acalmar_fera', 'instigar_fera', 'espinho_certeiro', 'cataplasma_vivo', 'marca_do_cacador',
                 'contracanto', 'acalanto', 'escudo_da_fe', 'grilhoes_de_gelo', 'contramagica')
   and not exists (select 1 from itens i where i.slug = 'pergaminho_' || m.key);

insert into itens (slug, nome, grupo, ocupa, tipo, valor_latao, tecnica, descricao, magico, origem, icone, base, atualizado_em)
select 'pergaminho_tecnica_' || t.key, 'Pergaminho ' || t.nome, 'Consumíveis', 0.1, 'S', 400 * t.custo, t.nome,
       'Pergaminho com instruções para o treino da técnica de combate ' || t.nome || '. ' || t.efeito
         || ' Treiná-la custa 36 horas de Treinar, e só na primeira vez: com o nível 1 na ficha, os níveis seguintes valem assim que você compra.',
       false, 'Comum', 'ti-file-star', 'pergaminho', now()
  from tecnicas t
 where t.key in ('quebrar_concentracao', 'golpe_na_garganta', 'enredar', 'muralha_de_aco', 'golpe_atordoante',
                 'estancar_ferida', 'desarmar', 'recobrar_o_folego', 'guarda_do_conjurador',
                 'passo_ligeiro', 'marcha_de_guerra', 'travar_passagem', 'formacao_de_escudos', 'sinal_combinado',
                 'grito_de_reuniao', 'golpe_nos_nervos', 'desconcentrar', 'travar_lamina')
   and not exists (select 1 from itens i where i.slug = 'pergaminho_tecnica_' || t.key);

-- ── F. Cortes de equilíbrio ──────────────────────────────────
-- E1 Relâmpago: 20 → 36.
update magias set dano_base = -20, atualizado_em = now(),
       nivel_1 = 'Causa 20 de dano elemental de ar.', nivel_3 = 'Causa 24 de dano elemental de ar.',
       nivel_5 = 'Causa 28 de dano elemental de ar.', nivel_7 = 'Causa 32 de dano elemental de ar.',
       nivel_9 = 'Causa 36 de dano elemental de ar.'
 where key = 'relampago';
-- E2 Feixes Incandescentes: 24 → 40.
update magias set dano_base = -24, atualizado_em = now(),
       nivel_1 = 'Causa 24 de dano elemental de fogo.', nivel_3 = 'Causa 28 de dano elemental de fogo.',
       nivel_5 = 'Causa 32 de dano elemental de fogo.', nivel_7 = 'Causa 36 de dano elemental de fogo.',
       nivel_9 = 'Causa 40 de dano elemental de fogo.'
 where key = 'feixes_incandescentes';
-- E3 Coordenação (lida pelo texto do nível): colunas +1 → +5, 10 rodadas.
update magias set duracao = '10 rodadas', atualizado_em = now(),
       nivel_1 = 'Aumente 1 coluna de ataque e 2 de velocidade.', nivel_3 = 'Aumente 2 colunas de ataque e 6 de velocidade.',
       nivel_5 = 'Aumente 3 colunas de ataque e 10 de velocidade.', nivel_7 = 'Aumente 4 colunas de ataque e 14 de velocidade.',
       nivel_9 = 'Aumente 5 colunas de ataque e 18 de velocidade.'
 where key = 'coordenacao';
-- E4 Corrente (lida pelo texto do nível): 2, 4, 6, 8, 10 rodadas.
update magias set duracao = 'Variável', atualizado_em = now(),
       nivel_1 = 'A magia tem duração de 2 rodadas.', nivel_3 = 'A magia tem duração de 4 rodadas.',
       nivel_5 = 'A magia tem duração de 6 rodadas.', nivel_7 = 'A magia tem duração de 8 rodadas.',
       nivel_9 = 'A magia tem duração de 10 rodadas.'
 where key = 'corrente';
-- E5 Ato Falho: 5 rodadas.
update magias set duracao = '5 rodadas', atualizado_em = now() where key = 'ato_falho';
-- E6 Hipnose: uso Único, 2 rodadas (o registro do motor muda no código).
update tecnicas set uso = 'Único', rodadas = 2, atualizado_em = now(),
       efeito = 'Um teste de Hipnose (Difícil) impede o alvo de agir e causa 2 de dano na energia física por 2 rodadas.'
 where key = 'hipnose';
-- E7 Bote Selvagem: sem ações por 2 rodadas (o registro muda no código).
update tecnicas set efeito = replace(efeito, 'sem ações por 5 rodadas', 'sem ações por 2 rodadas'), atualizado_em = now()
 where key = 'bote_selvagem' and efeito like '%sem ações por 5 rodadas%';
-- Os pergaminhos que repetem esses textos.
update itens set descricao = replace(descricao, 'duração 1 ano e 1 dia', 'duração 10 rodadas'), atualizado_em = now()
 where slug = 'pergaminho_coordenacao' and descricao like '%duração 1 ano e 1 dia%';
update itens set descricao = replace(descricao, 'duração 30 rodadas', 'duração 5 rodadas'), atualizado_em = now()
 where slug = 'pergaminho_ato_falho' and descricao like '%duração 30 rodadas%';
update itens set descricao = replace(descricao, 'energia física por 5 rodadas', 'energia física por 2 rodadas'), atualizado_em = now()
 where slug = 'pergaminho_tecnica_hipnose' and descricao like '%energia física por 5 rodadas%';
update itens set descricao = replace(descricao, 'sem ações por 5 rodadas', 'sem ações por 2 rodadas'), atualizado_em = now()
 where slug = 'pergaminho_tecnica_bote_selvagem' and descricao like '%sem ações por 5 rodadas%';
