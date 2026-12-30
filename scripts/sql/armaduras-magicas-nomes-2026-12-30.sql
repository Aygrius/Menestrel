-- Nome próprio e história de cada conjunto mágico (usuário, 30/12/2026).
-- O kit leva o nome e a história; as peças trocam "de <origem>" por "de <nome>".
-- Slugs e `conjunto` não mudam (BONUS_CONJUNTO_MAGICO é por `conjunto`).
begin;

create temp table _nm (conjunto text, antigo text, nome text, de_nome text, classe text, historia text) on commit drop;
insert into _nm values
('leve-pequeninos', 'dos Pequeninos', 'Brisa do Denégrio', 'da Brisa do Denégrio', 'leve',
 $t$Contam nas aldeias de pequeninos à beira do lago Denégrio que uma curtidora se cansou de ver os seus vestirem couro cortado para gente grande. Curtiu as peles com ervas da margem por sete invernos, até que o couro deixou de pesar na mão. Dizem que quem veste a Brisa inteira não afunda na lama do lago nem faz ranger o assoalho de uma toca. Os pequeninos não a vendem: quando uma aparece fora das aldeias, alguém a perdeu ou a deu.$t$),
('leve-portis', 'de Portis', 'Vigília de Runa', 'da Vigília de Runa', 'leve',
 $t$Em Portis, onde os magos governam, até o couro é matéria de estudo. Dizem que a Vigília de Runa foi costurada para os aprendizes que guardavam, à noite, as portas das salas de estudo da capital: cada peça leva um fio de metal arcano entre as costuras, e nenhuma abafa o karma de quem a veste. Conta-se que o aprendiz só recebia a armadura inteira depois de atravessar uma noite em claro sem errar uma palavra. As que saíram de Runa saíram no corpo de magos que não voltaram.$t$),
('leve-elemental', 'Elemental', 'Sopro dos Quatro', 'do Sopro dos Quatro', 'leve',
 $t$Ninguém sabe dizer que mão curtiu o couro do Sopro dos Quatro. Contam os magos que ele não foi feito, e sim trocado: um elemental de cada natureza, a água, o fogo, a terra e o ar, teria deixado sua marca em duas peças, em paga de um favor que nenhum livro registra. Separadas, as peças são couro comum, um pouco frio ou um pouco morno ao toque. Juntas, dizem, o karma corre por elas como a água por um leito.$t$),
('media-amien', 'de Âmien', 'Asa de Grifo', 'da Asa de Grifo', 'média',
 $t$Âmien é a terra dos elfos dourados e dos grifos, e contam que a Asa de Grifo nasceu de uns observarem os outros. Os anéis da cota e as placas se sobrepõem como as penas de uma asa, de modo que o golpe escorrega em vez de bater. Dizem os elfos que ela foi vestida nas fronteiras com Verrogar, onde a espada inimiga tantas vezes voltou à bainha sem achar onde ferir. Um elfo raramente a entrega a quem não seja de sua floresta.$t$),
('media-filanti', 'de Filanti', 'Sentinela de Chats', 'da Sentinela de Chats', 'média',
 $t$Filanti desconfia de quem chega e de quem parte, e contam que a Sentinela de Chats foi forjada para os homens que vigiam as portas da capital. Dizem que cada armadura era entregue com um juramento, e que o aço guardou a teimosia de quem jurou: quem a veste inteira aguenta de pé o que derrubaria outro. Nenhuma devia sair do reino. As poucas que saíram são tratadas em Filanti como coisa roubada, seja qual for a história de quem as traz.$t$),
('media-infernal', 'Infernal', 'Brasa Cativa', 'da Brasa Cativa', 'média',
 $t$A Brasa Cativa não saiu de forja deste mundo. Contam que o aço escuro foi batido nos planos infernais e que cada peça guarda, presa no metal, uma brasa que não se apaga: o elmo é morno mesmo sob a neve. Dizem que a armadura empresta ao corpo um vigor que não é dele, e que cobra por isso em sonhos ruins. Sacerdotes costumam recusar-se a tocá-la. Mercenários, não.$t$),
('pesada-muralha-verrogar', 'da Muralha de Verrogar', 'Muralha dos Palomares', 'da Muralha dos Palomares', 'pesada',
 $t$Verrogar fez da guerra um ofício, e contam que a Muralha dos Palomares foi encomendada para a guarda de um passo nos Montes Palomares, onde não havia pedra bastante para erguer um muro. Os armeiros temperaram as placas tantas vezes que o aço, dizem, esqueceu como se quebra. Conta-se que a guarda segurou o passo por uma estação inteira sem trocar uma peça. Os verrogaris gostam de dizer que a muralha deles anda.$t$),
('pesada-blur', 'de Blur', 'Bigorna de Blur', 'da Bigorna de Blur', 'pesada',
 $t$A Bigorna de Blur é obra antiga, consagrada a Blator num rito do tempo em que os anões ainda praticavam a magia. Contam que as placas foram batidas na rocha da própria fortaleza, com o mineral da Casa que as encomendou gravado por dentro, onde só o dono vê. Dizem que um golpe nela soa como martelo em bigorna, e que a bigorna nunca foi a que cedeu. Os anões não a fazem mais, e não esquecem a quem deram as que restam.$t$),
('pesada-celestial', 'Celestial', 'Passo da Aurora', 'do Passo da Aurora', 'pesada',
 $t$Do Passo da Aurora se diz que não foi forjado, e sim deixado. Contam que um guerreiro o encontrou arrumado sobre uma pedra, ao amanhecer, depois de uma noite de vigília, e que as placas claras não tinham marca de martelo. É armadura pesada como as outras, mas quem a veste inteira anda como se o chão o empurrasse para a frente. Dizem que ela só fica com quem a merece, e que já foi achada mais de uma vez, sempre ao amanhecer, sempre sobre uma pedra.$t$);

-- Peças: o nome e a frase de abertura passam a citar o conjunto.
update itens i set
  nome = replace(i.nome, ' ' || n.antigo, ' ' || n.de_nome),
  descricao = replace(i.descricao, ' ' || n.antigo || ' é ', ' ' || n.de_nome || ' é ')
from _nm n where i.conjunto = n.conjunto and i.magico and i.slot_equip is not null;

-- Kit: nome próprio, a história, e as frases de regra como estavam.
update itens i set
  nome = n.nome,
  descricao = n.historia || ' É uma armadura ' || n.classe || ' completa. ' || substring(i.descricao from 'Peças:.*$')
from _nm n where i.conjunto = n.conjunto and i.magico and i.slot_equip is null;

commit;
