-- ============================================================
-- Pinturas novas (04/12/2026). Usuário: "Use a imagem de arma [maça] para
-- maça", "Faça imagem para item banquete", "Crie a cabaça" e "4 imagens
-- para as magias: Feitiço = runas azuis, Encanto = cifras musicais
-- amarelas, Milagre = religiosos vermelhos, Transmutação = rituais verdes".
--
-- As bases novas estão em src/01-core/bases-item.jsx; aqui só os itens
-- passam a apontar para elas.
-- ============================================================

-- Pergaminho de magia: a base pela classe da magia que ele ensina (itens.magia).
update itens i
   set base = case m.classe
                when 'Feitiço'      then 'pergaminho-feitico'
                when 'Encanto'      then 'pergaminho-encanto'
                when 'Milagre'      then 'pergaminho-milagre'
                when 'Transmutação' then 'pergaminho-transmutacao'
              end
  from magias m
 where m.nome = i.magia
   and i.slug like 'pergaminho\_%'
   and i.base = 'pergaminho'
   and m.classe in ('Feitiço', 'Encanto', 'Milagre', 'Transmutação');

-- Os quatro banquetes (comum, Profano, Mágico, Exótico): uma pintura de tipo.
update itens set base = 'banquete' where slug like 'banquete%' and base = 'racao';

-- A Cabaça (cintura) ganha base e pintura própria; antes ficava no glifo.
update itens set base = 'cabaca' where slug = 'cabaca' and base is null;

-- A Maça usa a pintura arma-maca, que estava sobrando.
update itens set arte = 'arma-maca' where slug = 'maca' and arte is null;
