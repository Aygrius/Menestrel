/* Descrições das criaturas em tom de bestiário (27/12/2026) — INFERNAIS,
   MÍSTICOS e MORTOS. Mesmas regras de criaturas-animais.mjs.
   Fica como estava: o Vampiro (texto longo, com regra de jogo dentro).
   No Demônio II, o parágrafo de regra segue palavra por palavra. */

const SIMBIONTE = `O simbionte é um demônio sem carne nem forma, uma massa escura e fluida que escorre, se estende e se recolhe como óleo vivo. Foi criado no início do universo pelo titã Treva e corrompido, mais tarde, pelos primeiros filhos.

Sozinho, pouco pode. Sua força está no hospedeiro: dizem que, após a morte de um demonista, o simbionte tem a rara chance de atravessar para o plano material e de se fundir a outro ser vivo, de quem passa a partilhar o corpo, os sentidos e, aos poucos, a vontade. Os que sofreram a possessão e foram libertados descrevem um frio sob a pele e pensamentos que não reconheciam como seus.

Há muitas lendas sobre essas criaturas, e nem todas merecem crédito. Sua origem, porém, é a principal razão de os sacerdotes cremarem os mortos que um dia adoraram os deuses infernais.`;
const com = (base, fecho) => base + '\n\n' + fecho;

export default {
/* ── INFERNAIS ──────────────────────────────────────────────────────────── */
202: `Os bulgaes, também conhecidos como cães infernais, são demônios de forma canina, tidos por servos leais de seus donos. São um pouco maiores que os mais robustos cães de guarda dos homens, de peito largo e pescoço grosso, e suas mandíbulas ostentam dentes mais compridos e mais afiados. A cor do pelo varia do marfim ao carmesim.

No plano infernal, são usados no pastoreio dos condenados e na caça de outras criaturas. Andam em pequenas matilhas, que cercam a presa em silêncio e só então ladram, todos de uma vez. Não largam o que morderam enquanto o dono não mandar.

Demonistas poderosos os trazem ao plano material para guardar seus domínios. Dizem que um bulgae fareja a culpa como os cães comuns farejam o medo, e que por isso nenhum condenado jamais se escondeu deles por muito tempo.`,

189: `Os cavalums são demônios de forma equina que ocupam as vastas regiões vulcânicas próximas do reino de Morrigalti. São maiores e mais pesados que qualquer cavalo de guerra, de pelagem negra, com brilho de metal e um tom avermelhado que se acende quando o animal se enfurece.

São extremamente selvagens, vigorosos e corajosos, e jamais se deixam domar por inteiro. Ainda assim, servem de montaria aos demônios de alta patente e, quando atravessam para o plano material, aos grandes senhores da casa Bankdi. Quem os monta não os conduz pela rédea, mas pela vontade, e o cavalum testa essa vontade a cada passo.

Não recuam diante do fogo, do aço ou do número. Contam que o capim não torna a crescer onde um deles pastou, e que os cavalos comuns enlouquecem ao sentir o seu cheiro.`,

126: `O cérberus é um demônio de forma canina, um monstro de três cabeças que nunca dorme. Enquanto uma delas descansa os olhos, as outras duas vigiam, e nenhum passo, sombra ou cheiro lhe escapa.

Há poucos de sua espécie no plano infernal. Os mais conhecidos guardam lugares de grande importância para os reinos: portões, pontes, cofres e prisões. Sua vigilância eterna e sua atenção apurada são tais que são tidos pelos melhores guardiões infernais, e um senhor que possua um cérberus não precisa de outra sentinela.

Vive só, preso ao posto que lhe foi dado, e não o abandona por fome, por ferimento ou por engodo. Os que tentaram passar por ele ensinam que não adianta distrair uma cabeça: as três mordem.`,

70: `O demônio menor é um ser feito de trevas, servidor dos senhores infernais. É criatura miúda, de chifres curtos, cauda longa e asas de pele, que chega à altura do joelho de um homem.

Quando quer misturar-se aos humanos, ou observá-los enquanto dormem, costuma assumir a forma de um gato. Tem um fascínio curioso por objetos de valor, que furta sem necessidade e esconde em frestas e telhados.

Apesar do tamanho e da figura grotesca, que alguns tomam por inofensiva, é espião astuto, mensageiro e semeador de discórdia. Atua, muitas vezes, como os olhos e os ouvidos de demônios maiores, a quem relata o que viu. Bruxos o mantêm como familiar. Dizem que gato que não pisca diante de uma oração merece ser examinado de perto.`,

118: `O demônio de primeira ordem é um ser feito de trevas, servidor dos senhores infernais. É o tipo mais comum, formado para servir de soldado e de batedor. Embora inferior em hierarquia e em intelecto, é persistente e feroz; é também o menos fiel, e abandona o senhor que julgar derrotado.

Sua pele, acinzentada ou enegrecida, é coberta de escamas finas ou de manchas coriáceas. A cabeça tem traços vagamente humanos, como se uma máscara de gente tivesse sido esticada sobre um crânio deformado, e das têmporas surgem dois chifres serrilhados. A boca é repleta de dentes irregulares, e os olhos brilham em tons de verde.

As pernas são de bode, com as juntas dobradas ao contrário, e lhe dão um andar inquietante, que alterna passadas rápidas e imprevisíveis. As mãos terminam em garras longas, negras e afiadas como lâminas. Marcha em grandes bandos, e é o primeiro a ser lançado contra as muralhas.`,

123: `O demônio de segunda ordem é um ser feito de trevas, servidor dos senhores infernais. Conhecidos como íncubos, os de forma masculina, e súcubos, os de forma feminina, esses demônios pertencem a uma casta dedicada à tentação, à manipulação e à corrupção dos afetos.

Sua forma original é de beleza irradiante: traços quase perfeitos, esculpidos para provocar fascínio e desejo em quem os contempla, seja qual for a raça ou a inclinação da vítima. Os chifres são discretos, curvam-se suavemente e ficam, muitas vezes, ocultos sob cabelos sedosos. Os olhos brilham em tons hipnóticos e parecem enxergar os desejos mais ocultos da alma.

Podem assumir a forma de humanos, elfos, pequeninos ou anões, sempre ajustando o corpo ao que a vítima tem por mais atraente, e assim se tornam companheiros, confidentes e amantes perfeitos. Os que foram salvos a tempo custam a acreditar que tenham sido enganados, e alguns jamais perdoam quem os salvou.

Esta criatura sutil e sensual sugará a energia vital de suas vítimas enquanto trocam carícias, com o uso da magia Empatia. Seu alvo deve fazer um teste de RM contra FA 7, ou sofrerá 1d10 por rodada. A vítima só perceberá que está enfeitiçada com um teste de PER(Azul).`,

178: `O demônio de terceira ordem é um ser feito de trevas, servidor dos senhores infernais. Esses demônios, também chamados capitães do inferno, são temidos pela presença imponente e pela natureza impiedosa.

Sua forma pode variar, mas em geral traz uma cabeça grotesca de bode sobre um corpo de feição humana, que não é de homem nem de mulher. A musculatura é marcada e, ao mesmo tempo, fluida, num equilíbrio profano entre força e ambiguidade. Os pés terminam em cascos fendidos, que ressoam graves a cada passo, e no lugar do sexo repousa um caduceu retorcido, de serpentes negras.

Das costas projetam-se dois pares de asas de morcego. Em voo, deixa um rastro de fumaça e um cheiro de enxofre e de incenso queimado.

Não se curva diante de qualquer um: somente figuras de prestígio ou de poder conseguem atraí-lo para pactos e alianças. Sente profundo desgosto quando tratado como mero servo, e em tais casos a sua fúria se desata com consequências devastadoras.`,

194: `O demônio de quarta ordem é um ser feito de trevas, servidor dos senhores infernais. Esta casta desempenha o papel de comandante das hordas: conduz os demais às batalhas sob um domínio rígido, que não conhece trégua.

Sua aparência é de feição humana apenas no contorno. O corpo é construído com os restos de várias outras criaturas, costurados e fundidos uns aos outros: um braço que não combina com o outro, placas de osso sobre carne alheia, olhos de tamanhos diferentes. Dizem que cada parte foi tomada de um adversário vencido, e que ele as troca à medida que encontra melhores.

É autoritário, exigente e impiedoso, inclusive com os próprios demônios, a quem pune pela menor hesitação. Onde ele comanda, a horda deixa de ser turba e avança em ordem, e essa é a razão de os exércitos mortais o temerem mais que a criaturas de maior poder.`,

219: `O demônio de quinta ordem é um ser feito de trevas, servidor dos senhores infernais. É a elite do inferno. Estes demônios desempenham o papel de conselheiros dos Senhores Infernais e decidem quais planos podem ou não ser postos em prática.

Sua aparência é macabra: um corpo imenso que flutua no ar, coberto de olhos e de bocas, do qual se projetam numerosos tentáculos. Os olhos se movem cada um por si, de modo que nada ao redor lhe escapa, e as bocas falam ao mesmo tempo, em vozes diferentes, quando ele se digna a falar.

São extremamente arrogantes e orgulhosos, e tratam os demônios inferiores como instrumentos e os mortais como poeira. Raramente combatem, pois raramente precisam: bastam-lhes a palavra e a paciência. Os demonistas mais sábios preferem não lhes chamar a atenção, pois ser notado por um deles é passar a fazer parte de um plano.`,

242: `Os haalins são os filhos de Mocna. O nome vem do tessaldariano e significa "espíritos selvagens". São criados a partir das almas dos condenados que vivem no reino de seu senhor, e trazem uma forma licantrópica, de corpo entre o homem e o lobo, coroada de chifres.

Nada resta neles da pessoa que foram, a não ser, dizem, um lampejo no olhar quando ouvem o próprio nome. Andam em grandes matilhas, movidas pela fúria que Mocna lhes concede, e caçam sem descanso e sem razão, pelo simples gosto da perseguição.

Em combate, lançam-se sobre o inimigo com garras, dentes e chifres, e não recuam por ferimento algum. Os adoradores de Mocna os têm por imagem do que desejam tornar-se. Os sacerdotes dos outros deuses os apontam como exemplo do que aguarda quem faz esse pedido.`,

250: `Mocna, o Horror Noturno, é um dos príncipes infernais e filho de Morrigalti. Costuma tomar a forma de uma besta lupina, musculosa, de pelagem negra como a treva, com dois enormes chifres retorcidos de carneiro na testa e, no lugar dos dentes, dedos terminados em garras.

Por trás da selvageria e dos acessos de fúria há um adversário astuto. Mocna concede aos seus adoradores a fúria selvagem, que os torna feras sem razão, e recolhe depois o que deles sobrar; das almas dos condenados de seu reino faz os haalins, seus filhos.

Odeia todos os outros príncipes e, entre os deuses, sobretudo Maira e Crezir. Seu culto se esconde nas matas e nas noites sem lua, e os aldeões que encontram o gado estraçalhado sem que nada tenha sido comido sabem a quem atribuir o feito.`,

251: `Ricutatis, a Pena da Vida Morta, é o príncipe infernal que recebe as almas dos mortais no plano infernal e determina a tortura que cabe a cada uma. É filho de Morrigalti.

Gosta de assumir a forma de um homem de pele muito branca e cabelos longos e bem tratados, vestido como um aristocrata, com capa bordada em ouro e um lenço branco de linho na mão esquerda. Fala macio, jamais ergue a voz e sorri sempre.

É de uma crueldade sem limite com os servos e com quem cai sob o seu poder. Nada nele é pressa ou cólera: examina cada alma com a atenção de um escrivão, pergunta-lhe pela vida que levou e escolhe o tormento à medida da resposta. Dizem que nunca repetiu uma sentença, e que leva o lenço aos lábios quando encontra um caso que o agrada.`,

52: com(SIMBIONTE, `Este é o simbionte em sua forma mais fraca, recém-chegado e ainda sem hospedeiro: uma poça escura que cabe num jarro e que se arrasta em busca de calor.`),
54: com(SIMBIONTE, `O simbionte de primeira ordem já tomou e gastou ao menos um hospedeiro. Aprendeu a esconder-se sob a pele sem denunciar a sua presença, e do corpo que ocupa tira força que o dono não sabia ter.`),
57: com(SIMBIONTE, `O simbionte de segunda ordem domina por inteiro o corpo em que se instala. Reveste-o de uma couraça negra, molda garras e lâminas com a própria matéria e conserva a memória de todos os que já habitou.`),
59: com(SIMBIONTE, `O simbionte de terceira ordem é antigo e astuto. Troca de hospedeiro quando lhe convém, escolhe os de posição elevada e é capaz de viver anos numa corte sem que ninguém desconfie de quem, de fato, ocupa a cadeira.`),

/* ── MÍSTICOS ───────────────────────────────────────────────────────────── */
186: `O basilisco, também chamado rei das serpentes, é uma criatura de corpo alongado, coberto de escamas resistentes, com uma crista óssea sobre a cabeça, semelhante a uma coroa, e olhos de estranho encanto. Os exemplares comuns têm o comprimento de uma carroça com sua parelha, e os mais antigos podem ir além.

Habita cavernas, pântanos e ruínas abandonadas, e prefere os lugares escuros e isolados. É extremamente territorial, agressivo e desconfiado, e ataca toda criatura que se aproxime de seu covil. Vive só e raramente tolera outro basilisco, exceto no período em que se reproduz.

Caça de emboscada. Vale-se da cor das escamas, que o confunde com a pedra e o lodo, e de seu olhar aterrador, que paralisa a presa antes que ele a devore. Os que entram em seu território levam espelhos de metal polido e avançam de olhos baixos. Dizem que a doninha é o único animal que não o teme.`,

159: `O centauro tem o torso, a cabeça e os braços de um homem e, da cintura para baixo, o corpo de um cavalo, com quatro patas fortes e cascos resistentes. De pé, sua cabeça fica acima da de um cavaleiro montado.

Habita florestas, planícies e regiões de montanha, e prefere os territórios amplos, onde possa correr livremente. É ágil, vigoroso e orgulhoso, e preza acima de tudo a liberdade e a guarda de sua terra. Vive em comunidades organizadas, pequenos clãs que partilham tradições, saberes e o dever de defender os seus.

Em geral evita conflitos desnecessários, mas luta com ferocidade quando ameaçado. Usa a força do corpo, a velocidade e armas como a lança e o arco, que dispara em pleno galope com precisão que nenhum arqueiro montado alcança. Tem os homens por criaturas ruidosas e de palavra curta, e raramente lhes concede uma segunda chance.`,

204: `O ciclope é um gigante de aparência grotesca, com um único olho no centro da testa, corpo musculoso e braços capazes de manejar armas de grandes dimensões. Um homem de pé mal lhe chega ao joelho, e os mais velhos são ainda maiores.

Habita cavernas, montanhas e regiões de pedra, onde ergue abrigos rudimentares e armazena alimento. Vive, em geral, só, e tolera outros de sua espécie apenas quando há comida e território para todos. Muitos criam rebanhos de ovelhas e cabras, que recolhem à caverna ao anoitecer.

É forte, temperamental e territorial, e reage com violência quando se sente ameaçado ou quando intrusos se aproximam de seu domínio. Apesar da aparência primitiva, alguns demonstram inteligência e habilidade no fabrico de ferramentas e de armas, e há lendas de ciclopes ferreiros cujas obras nenhum anão conseguiu igualar. O olho único enxerga longe, mas mede mal as distâncias de perto, e é disso que os sobreviventes se valeram.`,

6: `O djin é uma criatura sobrenatural, originária do Plano Elemental do Ar. Assume forma semelhante à humana, imponente, com o corpo envolto em correntes de vento e vestes que flutuam sem cessar. É bem mais alto que um homem, embora possa alterar a aparência e o tamanho segundo a sua vontade.

Habita desertos, montanhas elevadas e regiões de ventos fortes, e desloca-se pelos céus com extrema facilidade. Domina as correntes de ar: com elas voa, repele os adversários e desencadeia rajadas violentas.

É inteligente, orgulhoso e imprevisível. Preza a liberdade acima de tudo e despreza qualquer tentativa de aprisioná-lo, e a história dos magos que o encerraram em lâmpadas e garrafas é, quase sempre, a história de como esses magos morreram. Vive, em geral, só, sem vínculos duradouros, mas pode aliar-se a criaturas que julgue dignas de respeito, e cumpre à letra o que promete, nem uma palavra além.`,

58: `O duende é uma criatura de origem desconhecida, que alguns têm por um pequeno demônio e outros por um gnomo corrompido. É miúdo e disforme, de membros desproporcionais e retorcidos, orelhas longas e pontudas, olhos inteiramente negros e pele lisa, que vai do cinza-pálido ao marrom. Mal chega ao joelho de um homem.

Manifesta-se nos lugares impregnados de maldade: ruínas profanadas, covis de criaturas malignas e regiões marcadas por atos cruéis. Costuma viver em pequenos grupos, reunidos em recantos sombrios, onde a sua natureza encontra alimento.

É ardiloso, perverso e malicioso. Compraz-se em provocar a discórdia, espalhar o medo e atormentar outras criaturas. Prefere agir às escondidas, por meio de armadilhas, emboscadas e ardis, e raramente enfrenta alguém de frente. Dizem que onde o leite azeda sem motivo e os irmãos brigam sem causa, há um duende sob o assoalho.`,

210: `O ent é uma árvore consciente, de grandes proporções, com tronco robusto, galhos semelhantes a braços e raízes capazes de mover-se como pernas. O rosto surge nas irregularidades da casca e revela olhos fundos e uma expressão de imensa antiguidade. Tem a altura das árvores mais velhas da floresta, e os anciãos da espécie as ultrapassam.

Habita as florestas antigas e as regiões selvagens, onde se confunde com as demais árvores. Vive por séculos e costuma manter vínculos com outros ents, em comunidades dedicadas à guarda da mata. Fala devagar, numa língua de sons graves e longos, e uma conversa entre dois deles pode durar da lua nova à lua cheia.

É criatura paciente, sábia e, em geral, pacífica, mas torna-se extremamente perigosa quando a sua floresta é ameaçada. Move-se lentamente e vale-se de força colossal para esmagar os inimigos e arrancar árvores do solo. Lenhadores prudentes pedem licença em voz alta antes do primeiro golpe de machado.`,

195: `A esfinge é uma criatura construída, feita de arenito, a pedra que se forma de areia assentada. Tem o corpo de um leão e a cabeça humana, quase sempre de rosto feminino, de feições serenas e olhar fixo.

Acredita-se que as esfinges foram criadas para guarnecer tumbas, templos e outros lugares de importância. Para que houvesse algum controle sobre elas, um ritual complexo permitiu que uma fração do intelecto do evocador fosse imbuída na criatura. Por essa razão existe uma charada em sua mente, que ela repete a todos os que se aproximam.

Quem responde bem, passa. Quem erra ou se cala, enfrenta a guardiã, que não conhece cansaço nem piedade. A charada é sempre a mesma em cada esfinge, mas os que a ouviram e erraram raramente voltam para ensiná-la. Dizem que, na pergunta, o criador deixou escondido algo de si, e que quem a decifra fica conhecendo um morto.`,

173: `A estátua animada é uma figura sem vida, posta em movimento por magia. É, em geral, esculpida em pedra, mármore ou metal, de aparência humana ou monstruosa, e costuma ter mais que a altura de um homem, embora o tamanho varie conforme o fim para o qual foi criada.

Encontra-se em templos, palácios, masmorras e ruínas antigas, onde permanece imóvel até que a sua presença seja necessária ou que intrusos se aproximem. Nada a distingue das esculturas comuns, e mais de um ladrão descansou a mão no ombro daquilo que o mataria.

É extremamente resistente, incansável e obediente às ordens de seu criador, e ataca sem hesitação aqueles que considera ameaça. Seus movimentos são rígidos e pesados, mas a força é extraordinária, e seus golpes esmagam. Não come, não dorme e não age por vontade própria: segue as instruções que lhe foram impostas até que a tarefa se cumpra ou o encantamento seja desfeito, ainda que o criador tenha morrido há séculos.`,

15: `A fada é uma criatura mágica de aparência diminuta, capaz de assumir diversas formas, desde a de belas mulheres com asas de borboleta até a de pequenos seres de pele esverdeada e orelhas pontudas. Cabe na mão de um homem, embora a forma varie conforme a sua natureza.

Habita florestas encantadas, jardins, clareiras e outros lugares preservados, e prefere os ambientes cheios de vida e de magia. Vive, em geral, em pequenas comunidades, mantém laços estreitos com as outras fadas e guarda os lugares que considera sagrados.

É bondosa, gentil e generosa com as criaturas respeitosas e dispostas a proteger a natureza. Não tolera, porém, crueldade, egoísmo ou atitudes que julgue indignas, e nesses casos prega peças, lança encantamentos e prejudica quem transgrediu os seus princípios. Sua noção de castigo nem sempre guarda proporção com a falta. Os camponeses deixam uma tigela de leite à beira do bosque e evitam cortar o espinheiro que cresce sozinho no campo.`,

64: `A fênix é uma ave mágica de beleza extraordinária, de plumagem em tons de vermelho, laranja e dourado, cujas penas emanam calor e brilham como brasas. É maior que a maior das águias.

Habita regiões vulcânicas, montanhas isoladas e florestas antigas, longe de toda perturbação. Alimenta-se de frutos e de pequenos animais, voa com agilidade e deixa um rastro de faíscas por onde passa. Vive, em geral, só, e encontra outras de sua espécie apenas em momentos precisos de seu ciclo de renascimento e de reprodução.

É criatura nobre, sábia e pacífica, mas torna-se feroz quando ameaçada. Suas lágrimas têm propriedades curativas, e seu corpo renasce das próprias cinzas após a morte, razão pela qual os povos a tomam por símbolo de renovação e de imortalidade. Contam que, ao sentir o fim, ela mesma ergue a pira com ramos de árvores aromáticas, e que a ave que se levanta das cinzas recorda tudo o que a anterior viveu.`,

108: `O feratus é uma criatura alada, de feição humana no porte, criada originalmente por Vladimir, o rei dos vampiros, para servir de escravo e de soldado. Tem o corpo de um morcego gigante: grandes asas, orelhas compridas, focinho alongado, dentes afiados e membros cobertos de penugem negra, embora alguns apresentem tons marrons ou avermelhados. De pé, ultrapassa a altura de um homem.

Habita cavernas, onde se pendura no teto, em comunidades de vinte a cinquenta indivíduos. É inteligente, agressivo e traiçoeiro, enxerga na escuridão e tem o ouvido extremamente aguçado. Não fala nem escreve: comunica-se por gritos potentes.

Caça em bandos de até oito, de preferência à noite, e vale-se do número para subjugar as vítimas. É carnívoro, alimenta-se de animais de grande porte e, por vezes, de gente. Os machos são competitivos e trazem, com frequência, as cicatrizes das disputas por território. Os grupos, contudo, mantêm organização rígida e obediência às ordens de seus senhores.`,

145: `A gárgula é uma criatura monstruosa, de aparência grotesca, com corpo de feição humana, pele semelhante à pedra, grandes asas de membrana, garras afiadas e chifres retorcidos. É mais alta que um homem, e as asas abertas cobrem a fachada de uma capela.

Habita castelos, templos, torres e ruínas antigas, onde permanece imóvel e se confunde com as estátuas e os ornamentos de pedra. Vive só ou em pequenos grupos, e pode passar longos períodos sem se mover, despertando apenas para caçar ou para defender o seu território.

É vigilante, territorial e agressiva, e ataca todo intruso que ameace o lugar que protege. Tem grande resistência e suporta golpes que feririam gravemente outras criaturas; além disso, voa, e investe do alto com garras e presas. Os pedreiros antigos esculpiam figuras à sua semelhança nos beirais, e há quem afirme que, em certas catedrais, nem todas são obra de cinzel.`,

53: `O gnomo é um pequeno ser mágico, criado por Maira para cuidar dos minerais, das plantas e dos animais das regiões que habita, e para dar solução aos males que os afligem. Tem a aparência de um anão diminuto e corpulento, de barba branca e feições envelhecidas, e mal chega ao joelho de um homem.

Habita florestas, cavernas, colinas e regiões de terra generosa, e prefere os lugares onde possa cumprir o seu ofício sem ser perturbado. Vive, em geral, só, mas mantém contato com outros gnomos e com as criaturas mágicas que partilham o seu compromisso com a natureza.

É pacífico, prestativo e engenhoso, e usa os seus conhecimentos mágicos para proteger a terra e restaurar o seu equilíbrio. Embora evite confrontos, recorre a pequenos encantamentos e a armadilhas para afastar os que ameaçam a região sob os seus cuidados. Dizem os mineiros que veio rico encontrado sem esforço é presente de gnomo, e que convém deixar algo em troca.`,

164: `O grifo é uma criatura majestosa, que reúne a águia e o leão: da ave de rapina tem a cabeça, o bico, as asas e as patas dianteiras; do grande felino, o corpo, as patas traseiras e a cauda. É maior que um cavalo de guerra, e as asas abertas fazem sombra sobre um pátio.

Habita montanhas, penhascos e planaltos elevados, e faz o ninho em lugares de difícil acesso. Vive, em geral, em par, e defende com ferocidade o seu território e a sua cria. Caça sobretudo grandes animais, que apanha em voo veloz, com as garras e o bico; tem predileção por cavalos, e nenhum cavalo se acostuma à sua presença.

É orgulhoso, vigilante e extremamente territorial. Apesar da natureza selvagem, pode criar vínculos duradouros com quem lhe conquista a confiança, e os raros cavaleiros de grifo são contados entre os guerreiros mais temidos. Diz-se que o animal precisa ser criado desde o ovo, e que roubá-lo do ninho custa, em regra, mais de uma vida.`,

111: `A harpia é uma criatura monstruosa, metade mulher e metade ave: tem o torso e o rosto de mulher, grandes asas cobertas de penas, pernas escamosas e garras afiadas. Tem a altura de uma pessoa, e as asas abertas a fazem parecer muito maior.

Habita montanhas, penhascos e florestas isoladas, e faz o ninho em lugares altos e de difícil acesso. Vive em pequenos bandos, que cooperam na caça e defendem os ninhos com ferocidade. O cheiro de seus pousos, forrados de ossos e de restos, denuncia-os de longe.

É cruel, territorial e traiçoeira, e ataca viajantes e criaturas que invadam o seu domínio. Caça em voo, valendo-se da agilidade, das garras e de gritos estridentes, que desorientam a vítima antes do ataque. Alimenta-se de carne e costuma saquear acampamentos em busca de comida e de objetos brilhantes. O que não consegue levar, estraga, e viajantes experientes dizem que isso lhe dá tanto prazer quanto o roubo.`,

63: `O ifrit é uma criatura sobrenatural, originária do Plano Elemental do Fogo. Tem um corpo imponente, de feição humana, formado de chamas, fumaça e matéria incandescente. Os olhos brilham como brasas, e sua presença irradia um calor intenso, capaz de incendiar o que estiver por perto. Tem a altura de dois homens, e pode alterá-la segundo a sua vontade.

Habita vulcões, desertos escaldantes e regiões onde o fogo da terra aflora. Domina as chamas com grande habilidade: lança-as, provoca explosões e resiste aos maiores calores.

É orgulhoso, temperamental e dominador, e reage com violência à provocação e a toda tentativa de submetê-lo. Vive, em geral, só, disputando território e poder com outros de sua espécie, embora firme alianças quando os seus interesses são atendidos. Os magos que negociam com ele aprendem a não lhe dar ordens, apenas a propor-lhe negócios, e a ter sempre a saída às costas.`,

128: `A laracna é uma aranha monstruosa, de grandes proporções, com oito patas longas e articuladas, corpo coberto de pelos rígidos e mandíbulas dotadas de presas venenosas. De pata a pata, ocupa a largura de uma estrada, e os exemplares mais antigos são ainda maiores.

Habita cavernas, florestas densas e ruínas abandonadas, onde tece teias resistentes para capturar as presas. Vive, em geral, só, mas algumas formam colônias em lugares fartos de alimento, e protegem com ferocidade os ovos e os filhotes.

É predadora paciente, territorial e agressiva quando ameaçada. Caça de emboscada: vale-se da cor do corpo, dos movimentos silenciosos e da seda, com que imobiliza a vítima antes de lhe injetar o veneno e de devorá-la. O veneno não mata de pronto; amolece a presa por dentro, e a laracna guarda nos fios, ainda vivos, os que pretende comer mais tarde. Sua seda, mais forte que o cânhamo, vale muito, e é por isso que ainda há quem entre em seus covis.`,

86: `O lobisomem é uma criatura monstruosa, capaz de assumir uma forma entre o homem e o lobo: corpo musculoso, focinho alongado, presas afiadas, garras poderosas e pelagem espessa. Transformado, ultrapassa a altura de qualquer homem.

Habita florestas, montanhas e regiões afastadas da civilização, e usa cavernas e tocas como refúgio. Pode viver só ou em pequenos grupos, conforme a sua natureza e o domínio que tenha sobre a maldição. Caça principalmente à noite, valendo-se do faro aguçado, do ouvido apurado e da força para perseguir e abater as presas.

É feroz, instintivo e territorial, e torna-se especialmente perigoso durante a transformação, quando os impulsos de predador podem dominar a razão. Alguns conservam a consciência e as lembranças de homem; outros agem movidos apenas pela ferocidade, e despertam sem saber de quem é o sangue que trazem nas mãos. Nas aldeias, desconfia-se do vizinho que some nas noites de lua e do que não suporta o toque da prata.`,

120: `A medusa é uma criatura monstruosa, de feição humana: tem, em geral, corpo de mulher, pele pálida e, no lugar dos cabelos, serpentes venenosas, que se movem sem cessar. É da altura de uma mulher alta.

Habita cavernas, ruínas antigas e templos abandonados, e prefere os lugares isolados, onde possa esconder as suas vítimas. Vive, em geral, só, acumula no covil tesouros e as estátuas daqueles que petrificou, e raramente tolera outra criatura em seu território.

É astuta, cruel e vingativa, e usa a própria aparência para atrair ou distrair os incautos antes de atacá-los. Seu olhar tem o poder de transformar em pedra quem o encara diretamente, o que faz dela adversária temível; as serpentes mordem e envenenam os que conseguem aproximar-se. Os que a enfrentam o fazem pelo reflexo de um escudo polido. Quem entra em seu covil reconhece o perigo pelas estátuas: todas têm o rosto voltado para o mesmo lado, e a mesma expressão.`,

217: `O megalodonte é um tubarão monstruoso, de proporções colossais, conhecido pelas mandíbulas repletas de dentes serrilhados, do tamanho de adagas, capazes de dilacerar embarcações e de abrir, numa única mordida, ferimentos de até três metros de diâmetro. Tem o comprimento de uma nau mercante, e fala-se de exemplares ainda maiores.

Habita os oceanos profundos e as águas costeiras, e prefere as regiões afastadas da presença humana. É extremamente agressivo, territorial e solitário, e ataca toda criatura que considere presa ou ameaça. Caça de emboscada: sobe das profundezas com velocidade e força bastantes para surpreender os grandes animais marinhos e arrastá-los para o fundo.

Raramente é avistado. O último registro conhecido de um ataque data de mais de cinquenta anos e teria ocorrido ao norte de Porto Livre, o que alimenta os rumores de que a criatura ainda percorre aquelas águas. Os capitães que fazem a rota não tocam no assunto diante da tripulação.`,

117: `O minotauro é uma criatura monstruosa, de corpo de homem e cabeça de touro, com chifres robustos, musculatura poderosa, cascos fendidos e pele espessa, entre o marrom e o cinza. É muito mais alto que um homem, e os mais antigos são maiores ainda.

Habita cavernas, labirintos subterrâneos e ruínas abandonadas, e prefere os lugares onde saiba orientar-se e possa surpreender os invasores. Vive, em geral, só, e tolera outros minotauros apenas quando há território e alimento para todos.

É extremamente forte, obstinado e territorial, e ataca com ferocidade quem invade o seu domínio. Combate com os chifres, com golpes brutais e com armas pesadas, como machados e clavas. Apesar do temperamento agressivo, demonstra inteligência e astúcia, sobretudo ao perseguir intrusos por corredores estreitos, que conhece de cor e nos quais nunca se perde. Os que escaparam contam que o pior não é o encontro, mas ouvir os cascos se aproximarem sem saber de que lado.`,

162: `O pégaso é uma criatura majestosa, semelhante a um cavalo, de corpo musculoso, crina longa e um par de grandes asas emplumadas, que lhe permitem voar por longas distâncias. Tem o porte de um bom cavalo de sela.

Habita planícies, montanhas e vales isolados, e prefere as regiões abertas, onde possa correr e alçar voo livremente. Alimenta-se de vegetais, vive em pequenos grupos e costuma formar com o par um vínculo que dura a vida inteira.

É inteligente, orgulhoso e desconfiado, e evita as criaturas que lhe pareçam ameaçadoras. Apesar da natureza pacífica, defende-se com coices poderosos e mordidas quando acuado. É difícil de domar, mas aceita por montaria aquele que lhe conquista a confiança, e a esse serve com lealdade que nenhum cavalo iguala. Sustenta a tradição que ele não suporta cavaleiro de má índole, e que o lança do alto, não do chão.`,

199: `A quimera é uma criatura monstruosa, feita de vários animais. Tem, em geral, cabeça de leão, corpo robusto e patas poderosas; do dorso ergue-se uma cabeça de bode, e a cauda termina em cabeça de serpente. É maior que um touro.

Habita montanhas, cavernas e regiões selvagens, e prefere os lugares isolados, onde possa estabelecer o covil. Vive só, e tolera outras de sua espécie apenas no período em que se reproduz.

É extremamente agressiva, territorial e imprevisível, e ataca tanto para comer quanto para afastar intrusos. Caça com a força do corpo, com as garras e com as mordidas, e expele fogo pelas mandíbulas. É predadora astuta, capaz de armar emboscada. As três cabeças vigiam em direções diferentes, de modo que é quase impossível surpreendê-la; dizem, porém, que elas nem sempre concordam, e que mais de um caçador deveu a vida a essa discórdia.`,

96: `A sereia é uma criatura aquática de aparência feminina, com corpo humano da cintura para cima e, dali para baixo, uma longa cauda de peixe, coberta de escamas brilhantes.

Habita mares, recifes e cavernas submersas, embora algumas sejam encontradas em rios e lagos profundos. É inteligente e misteriosa, nada com grande velocidade e permanece longo tempo sob a água. Costuma viver em pequenos grupos, mas há as solitárias, que preferem as regiões isoladas.

Há relatos de que se vale de cantos irresistíveis para atrair os marinheiros, desviando as embarcações de suas rotas e provocando naufrágios. Seu comportamento varia: algumas são amistosas e chegam a socorrer náufragos; outras são traiçoeiras. O marinheiro não tem como distinguir umas das outras antes de ser tarde, e por isso os capitães prudentes mandam tapar os ouvidos da tripulação ao primeiro sinal de canto sobre as águas.`,

220: `Os shai-hulud, também conhecidos como vermes do deserto, são criaturas colossais que habitam as profundezas das areias dos desertos da Levânia. Seus corpos alongados podem alcançar até quatrocentos metros de comprimento, o que os põe entre os maiores seres de que se tem notícia.

Vivem sob as dunas e deslocam-se pela areia como quem nada, e percebem, de muito longe, as vibrações da superfície: o passo de uma caravana, o bater de um martelo, a queda de um fardo. Sua aproximação pode provocar violentos tremores na areia, e a boca, quando emerge, engole a duna com tudo o que houver sobre ela.

Sua presença está diretamente ligada à produção da especiaria conhecida como melange, substância de enorme valor para as grandes forjas sulistas dos anões. São criaturas temidas e raramente vistas por quem percorre o deserto. Os guias da Levânia ensinam a caminhar sem cadência, com o passo quebrado, para que o chão não denuncie o viajante.`,

147: `O trol é um ser de feição humana que habita lugares isolados, como cavernas, montanhas e florestas. É descrito como um gigante monstruoso, grotesco e robusto, de nariz e orelhas enormes e pele dura como rocha.

Tende a ser estúpido, bruto e violento. Tem pouco entendimento prático e prefere viver em pequenos núcleos familiares, distantes dos homens, a quem costuma ser hostil. Sua força física é descomunal, e certas lendas lhe atribuem a capacidade de confundir-se com a paisagem, à maneira de rochas cobertas de musgo; viajantes já acamparam ao pé de um deles sem o perceber.

Sua maior fraqueza é a luz do sol: exposto aos raios solares, transforma-se em pedra no mesmo instante. Por essa razão só sai de noite e recolhe-se antes da aurora, e os que se viram em seu poder salvaram-se, mais de uma vez, fazendo-o falar até o amanhecer. Muitos rochedos de forma estranha, à beira das estradas de montanha, têm nome de trol.`,

167: `O unicórnio é uma criatura elegante e misteriosa, semelhante a um cavalo de porte nobre, de pelagem que vai do branco prateado ao branco brilhante, com um único chifre em espiral no centro da testa.

Habita florestas antigas, clareiras encantadas e vales isolados, e prefere os lugares preservados da influência dos povos civilizados. Vive só ou em pequenos grupos familiares. É raro, inteligente e cauteloso: evita os seres hostis e dificilmente permite que alguém se aproxime.

Seu chifre tem propriedades mágicas e curativas pouco conhecidas, e é capaz de canalizar energias sobrenaturais. Os povos o têm por símbolo de pureza, de magia e de harmonia com a natureza. Diz a crença popular que água tocada pelo chifre perde todo veneno, e que essa é a razão de tantos príncipes terem pago fortunas por chifres que, na maioria das vezes, vieram de outro animal.`,

/* ── MORTOS ─────────────────────────────────────────────────────────────── */
144: `A abominação é um morto-vivo construído por necromantes, costurado com pedaços de vários cadáveres até formar um corpo muito maior e mais pesado que o de qualquer homem. As costuras são grossas e visíveis, os membros não combinam entre si, e o conjunto se move com um balanço desigual.

Não sente dor. Agarra a vítima com os braços de tamanhos diferentes e a esmaga a patadas, tomada de uma fúria sem alvo, que tanto se volta contra o inimigo quanto contra a porta, a parede ou o próprio criador que se descuidar.

A criação do primeiro monstro desse tipo é atribuída aos Três Malditos, e há relatos de abominações feitas com corpos de animais. Dizem que, em algumas, um dos rostos costurados ainda move os lábios, e que os necromantes mais cuidadosos lhe tapam a boca com cera.`,

1: `A aparição é o espírito de um morto preso ao lugar onde sofreu. Mostra-se como uma figura pálida e sem peso, de contornos que se desfazem na penumbra, e conserva, por vezes, o gesto ou a postura do instante em que a morte a alcançou.

Espalha o medo antes mesmo de ser vista: os cães se recusam a entrar, as velas encolhem a chama, e os vivos sentem um aperto no peito sem saber de onde vem. Seu toque gelado drena o vigor de quem o recebe.

Não precisa de luz para encontrar quem invade o seu domínio, e paredes e portas não a detêm. Não deixa o lugar a que está presa. Os sacerdotes ensinam que a aparição não odeia os vivos, apenas não suporta que eles estejam onde ela não pôde continuar.`,

3: `A assombração é um espírito antigo e rancoroso, que toma para si uma casa, uma ruína ou um trecho de estrada, e passa a tratá-lo como coisa sua.

Aparece e some sem aviso, ora como vulto, ora como voz, ora como uma porta que bate num cômodo vazio, e move-se de modo impossível de prever. Seu toque é gélido, e o terror que provoca basta para pôr em fuga homens armados.

É mais velha e mais forte que os outros espíritos, e os anos apenas lhe aprofundaram o rancor. Já não recorda, muitas vezes, a ofensa que a prende ao mundo, mas recorda o ódio. Casas assombradas mudam de dono a preço vil, e há estradas que os tropeiros alongam em meio dia de marcha para não passar, depois do pôr do sol, por certo cruzamento.`,

72: `O esqueleto é a ossada de um morto erguida por necromancia, sem carne, sem vontade e sem dor. Os ossos se mantêm unidos pela força do encantamento, e estalam a cada movimento.

Empunha as armas e veste os restos de armadura com que foi enterrado, e ataca qualquer vivo que se descuide ao seu alcance. Golpes de ponta passam por entre as costelas sem lhe causar dano; é preciso quebrá-lo.

Obedece a quem o ergueu até ser despedaçado, e nada mais conhece além da ordem recebida. Necromantes o levantam às dezenas nos antigos campos de batalha, onde a matéria é farta. Os soldados contam que o pior de enfrentar uma dessas fileiras é o silêncio com que ela avança.`,

5: `O fantasma é o espírito de alguém que morreu sem descanso: uma figura translúcida, do tamanho que teve em vida ou um pouco maior, que atravessa paredes e portas como se não existissem.

Engana os vivos com visões, some de um lugar para surgir em outro e drena as forças de quem toca. O frio é o primeiro sinal de sua chegada; o segundo, quase sempre, é o hálito que se torna visível num cômodo fechado.

Ao contrário de outros espíritos, o fantasma conserva um propósito: algo que deixou por fazer, por dizer ou por vingar. Enquanto isso não se cumpre, ele retorna. Há os que apenas se lamentam, e há os que arrastam os vivos para a sua causa, por bem ou por mal. Os sacerdotes sabem que a maneira mais segura de despedi-lo é descobrir o que ele quer.`,

98: `A múmia é um cadáver embalsamado e envolto em faixas de linho, erguido para guardar o túmulo em que foi posto. Os óleos e as resinas do embalsamamento lhe conservaram o corpo, seco e rígido, e o cheiro de especiarias velhas a anuncia.

Não sente dor. Agarra o intruso e o golpeia com os punhos, e seu toque faz a carne apodrecer, numa moléstia que continua a roer a vítima muito depois de ela ter deixado a tumba.

O medo que inspira costuma chegar antes dela pelos corredores. Em geral, não está só: os grandes eram sepultados com os seus servos, embalsamados do mesmo modo e com a mesma incumbência. Os saqueadores de túmulos dizem que a múmia não persegue quem foge de mãos vazias, e que os que morreram foram os que quiseram levar ao menos um anel.`,

129: `O necroarcano é um necromante que buscou a imortalidade abraçando a morte e fez de si mesmo um morto-vivo. O corpo definhou, a pele secou sobre os ossos, e nos olhos resta apenas um brilho frio; a mente, porém, ficou intacta.

Conserva a inteligência e todo o saber que tinha em vida, e teve, desde então, tempo de sobra para ampliá-lo. Ergue mortos para servi-lo e faz a carne dos inimigos definhar e apodrecer.

O próprio Colégio Necromântico o tem por aberração e ordena que seja destruído. Ele sabe disso, e por isso se esconde em torres isoladas, criptas e cidades mortas, cercado de servos que não dormem nem traem. É paciente como só pode ser quem não envelhece: seus planos se medem em gerações, e os que o enfrentam descobrem, muitas vezes, que ele os aguardava.`,

85: `O reanimado é um cadáver recente, posto de pé por necromancia apressada. É lento e desajeitado, tropeça no que encontra e traz ainda as roupas e os ferimentos da morte.

Não sente dor nem medo, e avança para morder o que estiver vivo à sua frente. Não usa armas nem distingue amigo de inimigo; segue o ruído e o movimento.

É o mais fraco dos mortos-vivos, perigoso apenas em bando. O encantamento que o move é frágil e se desfaz com o tempo, e por isso os necromantes o empregam como se emprega a lenha: muito, e sem pena. Para os vivos, o difícil não é derrubá-lo, mas reconhecer nele, às vezes, um vizinho sepultado na véspera.`,

8: `A sombra é um morto reduzido a uma silhueta escura, sem corpo nem peso, que desliza pelas paredes e pelo chão como a sombra de alguém que não está ali.

Não depende de luz para enxergar, e ataca de onde menos se espera: do canto do teto, de sob a mesa, da própria sombra da vítima. Seu toque é gelado e rouba o vigor de quem o recebe.

Dizem que povoa de pesadelos o sono de quem dorme por perto, e que os que dela morreram despertam, por sua vez, como sombras. À luz forte, encolhe-se e hesita, mas não se desfaz. Os que vigiam criptas e ruínas aprendem a contar as sombras do aposento e a desconfiar quando há uma a mais.`,

172: `O vingador é um morto que se ergue da tumba para punir quem lhe fez mal, sustentado pelo juramento que não cumpriu em vida. É mais alto que um homem dentro de sua armadura pesada completa, e empunha um montante.

Persegue o alvo sem descanso, por estradas, rios e muralhas, e nada o desvia. Não sente dor, não se cansa e encontra a falha na guarda de quem lhe barra o caminho. A quem não tem parte em sua causa, ignora, desde que saia da frente.

Não é criatura das trevas como os outros mortos: o que o move é a justiça que lhe foi negada, e por isso os sacerdotes hesitam em combatê-lo. Cumprido o juramento, deita-se e não torna a levantar. Homens de consciência pesada dormem mal quando se espalha a notícia de uma tumba aberta por dentro.`,

127: `Vladimir é um vampiro antigo, alto e de porte nobre, a quem os de sua espécie chamam rei. Foi ele quem criou os feratus, para servi-lo como escravos e como soldados.

Luta com as garras e com a espada Jagan, domina a mente de quem sustenta o seu olhar e conhece magias de fogo, de ilusão e de transformação. Comanda os servos pela voz e muda de lugar e de tática a cada golpe, de modo que o adversário nunca enfrenta duas vezes o mesmo combate.

Tem a cortesia das velhas casas e a paciência de quem contou séculos. Recebe os inimigos como hóspedes, ouve o que têm a dizer e só depois decide o que fazer deles. Os que o enfrentaram e viveram dizem que em nenhum momento ele pareceu ter pressa, nem mesmo ao retirar-se.`,

83: `O zumbi é um cadáver erguido por necromancia, de carne apodrecida e passo arrastado. O cheiro o precede, e as moscas o acompanham.

Não sente dor, não recua e só para quando é destruído. Perde um braço e continua; cai, e arrasta-se. Agarra a vítima com as duas mãos e a morde até derrubá-la.

Anda em grandes bandos, sem ordem nem chefe, levado pela vontade de quem o levantou ou, na falta desta, pela simples presença dos vivos. Sozinho, é adversário para um homem de coragem; às centenas, esvazia uma vila. Os coveiros de terras assoladas por necromantes passaram a enterrar os mortos com uma pedra sobre o peito, e dizem que, desde então, dormem melhor.`,
};
