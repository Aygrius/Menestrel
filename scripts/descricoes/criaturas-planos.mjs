/* Descrições das criaturas em tom de bestiário (27/12/2026) — CELESTIAIS,
   CIVILIZADOS e ELEMENTAIS. Mesmas regras de criaturas-animais.mjs.
   Ficam como estavam: os três Gigantes (texto longo, já no tom). */

/* ── Os que compartilham o texto da linhagem e mudam só no fecho ─────────── */
const DRAGONIANO = `O dragoniano é um humanoide cujos traços e cuja herança o ligam diretamente aos dragões. É criatura imponente, de musculatura densa e ombros largos. A cabeça é a de um dragão: focinho alongado, mandíbulas fortes cheias de dentes afiados e, com frequência, espinhos e saliências ósseas que lembram chifres. Não tem orelhas, apenas fendas por onde ouve, e os olhos costumam brilhar em tons de ouro, de prata polida ou de rubi.

O corpo é coberto de escamas grossas, cuja cor denuncia a linhagem dracônica de que descende. Mãos e pés têm quatro dedos grossos, terminados em garras. Ao contrário dos dragões verdadeiros, a maioria não possui asas nem cauda, embora certas linhagens raras as apresentem.

São estéreis. O que entre eles se chama nascimento é obra de ritual: cada novo dragoniano surge do sacrifício de uma criança, e esse é o motivo de serem odiados onde quer que se instalem.`;
const GOBLIN = `O goblin é um humanoide pequeno e de feições grosseiras, de pele esverdeada ou cor de terra, orelhas pontudas e dentes miúdos e afiados. Sozinho, é fraco e sabe disso; por essa razão quase nunca é encontrado sozinho.

Compensa com astúcia e com número o que lhe falta em força. Vive em bandos grandes, em cavernas, minas abandonadas e ruínas, de onde sai à noite para furtar gado, saquear viajantes e armar tocaias nas estradas. Luta de emboscada, foge quando a sorte vira e volta mais tarde, com reforços. Tem gosto pela zombaria e pela crueldade com os que caem em seu poder.

Usa as armas que rouba, quase sempre grandes demais para a sua mão, e conserta-as com o que houver.`;
const ORC = `O orc é um humanoide de grande força, de pele em tons de cinza ou verde, mandíbula saliente e presas inferiores que lhe sobem pelos cantos da boca. Sua cultura é inteiramente voltada para a guerra: entre eles, vale o que cada um já matou.

Organiza-se em grandes grupos, em fortalezas escavadas sob a terra, de onde partem os bandos de saque. Veste armaduras rudimentares de couro pesado, peles ou cota de malha tomada dos vencidos, e as enfeita com troféus dos inimigos: dentes, dedos, escalpos, pedaços de estandarte.

Despreza a fraqueza, inclusive a dos seus, e os feridos que não acompanham a marcha ficam para trás. Em batalha, avança em massa e aos gritos, e só a morte do chefe costuma quebrar o seu ímpeto.`;

const ELEM = {
  agua: `O elemental da água é um ser dotado de razão, vindo do Plano Elemental da Água e feito inteiramente desse elemento. Seu corpo fluido assume forma semelhante à humana, desmancha-se e recompõe-se, enquanto ondas e redemoinhos lhe percorrem a superfície. Não há nele osso nem carne: a lâmina que o atravessa sai molhada, e a ferida se fecha como se fecha a água atrás do remo.

É frio e inconstante. Move-se com naturalidade em rios, lagos e mares, e lança jatos de água contra os adversários com força bastante para derrubar um homem de armadura. O fogo pouco lhe faz. A terra, porém, é sua fraqueza: o contato com ela bebe parte de seu corpo, prende-lhe os movimentos e ameaça desfazê-lo.

Apesar da aparência instável, tem inteligência e vontade próprias. Fala, negocia e age segundo os seus interesses, e os magos que o convocam aprendem a medir as palavras do pacto.`,
  terra: `O elemental da terra é um ser dotado de razão, vindo do Plano Elemental da Terra e feito inteiramente de rocha, minério e fragmentos de solo. Seu corpo robusto assume forma semelhante à humana, de membros maciços e superfície irregular, marcada por fissuras e saliências de pedra. Quando se move, ouve-se o ranger de lajes que se arrastam.

É resistente e sereno. Caminha com firmeza, tem força enorme e suporta golpes que destruiriam criaturas de carne. A água não lhe compromete a estrutura. O ar, porém, é sua fraqueza: as correntes de vento lhe desgastam a superfície e dispersam, grão a grão, a matéria de que é feito.

Apesar da aparência rígida, tem inteligência e vontade próprias. Fala pouco e devagar, negocia sem pressa e age segundo os seus interesses, e os magos que o convocam descobrem que ele não esquece o que lhe foi prometido.`,
  ar: `O elemental do ar é um ser dotado de razão, vindo do Plano Elemental do Ar e feito inteiramente de ventos e correntes. Seu corpo pode tomar forma semelhante à humana, mas não tem contorno definido: percebe-se por uma distorção no ar, por redemoinhos e pela poeira e pelas folhas que carrega consigo.

É veloz e impaciente. Desloca-se com extrema agilidade, passa por frestas onde não caberia uma mão e produz rajadas capazes de derrubar objetos e de afastar os adversários. A terra pouco lhe faz, pois ele a dispersa em pó. O fogo, porém, é sua fraqueza: o calor intenso perturba as suas correntes e ameaça a firmeza de sua forma.

Apesar da natureza inquieta e de parecer intangível, tem inteligência e vontade próprias. Fala, negocia e age segundo os seus interesses, e os magos que o convocam precisam concluir o trato depressa, antes que ele se aborreça.`,
  fogo: `O elemental do fogo é um ser dotado de razão, vindo do Plano Elemental do Fogo e feito inteiramente de chama e de matéria incandescente. Seu corpo assume forma semelhante à humana, instável, com labaredas que sobem sem cessar e um núcleo brilhante onde se concentra a sua essência. O ar treme ao seu redor, e o que ele pisa fica marcado.

É quente e impetuoso. Move-se com violência, lança chamas contra os adversários e incendeia tudo o que possa arder em sua vizinhança. O vento não o prejudica; ao contrário, alimenta-o e aviva as suas chamas. A água, porém, é sua fraqueza: apaga partes de seu corpo e enfraquece a sua essência.

Apesar do temperamento explosivo, tem inteligência e vontade próprias. Fala, negocia e age segundo os seus interesses, e os magos que o convocam cuidam de fazê-lo longe de tudo o que prezam.`,
};
const GRAU = {
  menor: `Este é o menor de sua espécie, do tamanho de um homem comum: o primeiro que um conjurador aprendiz consegue trazer ao plano material, e o primeiro que lhe ensina a ter cautela.`,
  i: `O elemental de primeira ordem já ultrapassa a estatura de um homem alto e possui poder bastante para enfrentar um pequeno grupo armado. Só conjuradores experientes ousam convocá-lo.`,
  ii: `O elemental de segunda ordem é maior e muito mais denso que os inferiores, e em seu plano de origem comanda os de menor poder. Não atende a qualquer chamado, e o que cobra pelo serviço é proporcional à sua força.`,
  iii: `O elemental de terceira ordem é um dos grandes de seu plano, com estatura para olhar por cima de uma muralha baixa. Sua vinda ao plano material é acontecimento raro e temido, e poucos conjuradores vivos podem afirmar tê-lo contido.`,
};
const com = (base, fecho) => base + '\n\n' + fecho;

export default {
/* ── CELESTIAIS ─────────────────────────────────────────────────────────── */
193: `A águia real é uma ave do plano celestial, mais alta que um homem quando pousada e de envergadura que cobre um pátio inteiro. A plumagem é dourada, e ao sol do meio-dia custa fitá-la. Os olhos, atentos e graves, acompanham um combate como os de um veterano que já viu muitos.

Vive só, nas alturas onde o ar é rarefeito, e desce ao mundo dos homens apenas quando chamada ou enviada. Mergulha do alto sobre o inimigo e o prende nas garras, e raramente erra o momento de atacar: espera, observa e escolhe o instante em que a guarda do adversário se abre.

Aceita cavaleiro, mas somente aquele que julga digno, e a tradição afirma que nenhuma delas jamais carregou um perjuro. Avistar uma águia real sobre o campo, antes da batalha, é tido pelos sacerdotes como sinal de que os deuses observam.`,

155: `O cronomante é uma criatura ancestral, supostamente criada pelo titã Cronus como arma para manipular o espaço e o tempo. Seu corpo é feito de densa energia temporal, enegrecida, e fica oculto sob um longo manto com capuz, do qual se destacam apenas as mãos ressequidas, de unhas compridas, e os olhos, de brilho cálido.

Não toca o chão. Flutua constantemente e desloca-se por saltos breves de um ponto a outro, deixando atrás de si um rastro de energia que demora a se apagar. Comunica-se sobretudo pelo pensamento, conhece todas as línguas e guarda vasto saber místico e religioso.

É frio e calculista, e prefere combater à distância, por meio de encantos que atuam sobre o tempo. Pode drenar os anos que restam a um ser vivo para restaurar as próprias forças, e os que sobrevivem a esse toque levantam-se com os cabelos brancos. Dizem os estudiosos que ele não tem pressa porque já viu como tudo termina.`,

9: `O enviado menor é um ser feito de luz e servidor dos deuses, pertencente à casta dos anjos encarregados de levar mensagens divinas e de revelar visões aos mortais. Sua aparência é serena e etérea: um corpo luminoso envolto em halo suave, asas radiantes e traços que parecem mudar conforme a intensidade de sua luz.

Costuma manifestar-se em sonhos, em presságios ou em aparições breves, e transmite o que lhe foi confiado por palavras, por imagens ou por revelações que o mortal só compreende mais tarde. Raramente se demora. Entregue a mensagem, desfaz-se como a claridade de uma vela que se apaga.

Embora em geral pacífico, trata as suas incumbências com absoluta seriedade e não permite que interesses mortais distorçam a vontade divina. Quem tenta detê-lo, ou alterar o recado em proveito próprio, descobre que a luz também queima.`,

4: `O enviado de primeira ordem é um ser feito de luz e servidor dos deuses, pertencente à casta dos soldados celestiais que compõem a hoste divina. Sua forma, semelhante à humana, é revestida por uma armadura de luz sólida, adornada de símbolos sagrados; as asas brilhantes e as armas radiantes revelam a sua natureza guerreira.

É disciplinado e vigilante. Obedece com rigor às ordens que recebe e enfrenta os inimigos sem hesitação, pois desconhece o medo da morte tal como os mortais o conhecem. Marcha em grandes fileiras, e os que viram uma dessas colunas descer dizem que o céu pareceu abrir-se em mil pontos.

Em combate, atua como soldado de linha: guarda os lugares sagrados, combate as forças profanas e defende os desígnios de seus senhores divinos. Não negocia nem aceita rendição daquilo que foi enviado para destruir.`,

11: `O enviado de segunda ordem é um ser feito de luz e servidor dos deuses, integrante de uma casta de soldados celestiais dedicada ao combate contra ameaças sobrenaturais. Mais imponente que os enviados inferiores, tem presença que intimida: asas amplas, armadura luminosa e armas envoltas em energia divina.

Diante do inimigo, é resoluto e agressivo, embora mantenha lealdade absoluta à hierarquia celestial. É empregado, com frequência, contra demônios, mortos-vivos e outras criaturas que ameacem a ordem divina, e conhece as fraquezas de cada uma delas como o ferreiro conhece o ferro.

Avança com determinação e raramente recua diante de adversários poderosos. Os sacerdotes ensinam que, onde um deles foi visto, algo maligno esteve ou está para chegar.`,

12: `O enviado de terceira ordem é um ser feito de luz e servidor dos deuses, pertencente à casta dos oficiais que comandam as tropas celestiais no campo de batalha. Sua aparência reúne a imponência de um guerreiro experiente e os sinais de sua autoridade: armadura elaborada, asas luminosas e uma aura que impõe firmeza e respeito.

É inteligente e disciplinado. Coordena os soldados, ordena as formações e adapta o plano às circunstâncias do combate. Embora lute com grande habilidade, sua função principal é manter coesas as forças sob o seu comando.

Pune a desobediência sem demora e inspira os subordinados pelo exemplo, pois é sempre o primeiro a avançar e o último a deixar o campo. Entre os mortais, é o enviado que mais se assemelha a um capitão de exército, e alguns generais se gabam de ter recebido dele uma palavra de aprovação.`,

13: `O enviado de quarta ordem é um ser feito de luz e servidor dos deuses, integrante da casta de comandantes e estrategistas que lideram as legiões celestiais. Sua figura é majestosa: asas extensas, vestes ou armaduras ornamentadas e um rosto de beleza extraordinária, cuja expressão transmite autoridade que não admite contestação.

Sua presença exerce fascínio natural sobre os que o cercam, e suas palavras são difíceis de ignorar. É um líder de grande carisma, hábil em planejar campanhas e em conduzir vastos exércitos.

Peca, porém, pelo excesso de confiança e pela arrogância. Considera as próprias decisões superiores às opiniões de seres de posição inferior, raramente aceita ser questionado e espera que a sua autoridade seja reconhecida sem resistência. Os mortais que trataram com ele dizem que se sentiram honrados e diminuídos na mesma medida.`,

14: `O enviado de quinta ordem é um ser feito de luz e servidor dos deuses, pertencente à elite celestial e incumbido de intervir diretamente em nome das divindades. Sua aparência é de imponência extraordinária: uma aura intensa, que parece distorcer o ar ao redor, asas majestosas e uma armadura de esplendor quase insuportável aos olhos mortais. Os traços são perfeitos e severos, e sua presença inspira reverência mesmo entre outros seres celestiais.

É orgulhoso e presunçoso. Considera-se a manifestação legítima da justiça divina e raramente demonstra compaixão por aqueles que julga culpados.

Não participa de conflitos comuns. Sua chegada anuncia acontecimentos decisivos, punições exemplares ou a execução de sentenças divinas. Até os anjos das castas inferiores temem a sua autoridade, pois a missão que traz não é negociar a vontade dos deuses, mas fazê-la cumprir-se.`,

82: `As planindeas são tidas por fragmentos da personalidade de Plandis, gerados pelo Espelho de Crônus quando ele olhou para o interior do espelho em busca do futuro. Embora não tenham sexo definido, apresentam aparência feminina: figura pálida e muito franzina, traços aquilinos, retos e sóbrios, cabelos longos e belos vestidos, cada qual de um tom. São conhecidas por uma beleza etérea, que arrebata quem as vê.

Cada uma carrega uma maldição, que concede aos que cruzam o seu caminho. Sua índole, no entanto, é em tudo diferente daquilo que concedem: são mansas, atenciosas e de fala branda.

São andarilhas. Caminham sem rumo por todo Tagmar, sempre dispostas a oferecer uma palavra amiga a quem queira escutá-las. O povo das estradas aprendeu a recebê-las com cortesia e a despedir-se delas sem demora, pois quem ouve a palavra corre o risco de levar também o resto.`,

/* ── CIVILIZADOS ────────────────────────────────────────────────────────── */
245: com(DRAGONIANO, `O dragoniano jovem ainda não completou o crescimento nem recebeu as escamas mais espessas da idade adulta. É impetuoso, ansioso por provar o próprio valor, e por isso mesmo é enviado à frente nos assaltos.`),
240: com(DRAGONIANO, `O dragoniano adulto forma o grosso de qualquer bando. Conhece o seu lugar entre os iguais, obedece aos mais fortes e trata as outras raças como presa ou como mão de obra.`),
246: com(DRAGONIANO, `O dragoniano guerreiro é escolhido entre os mais fortes e passa a vida no ofício das armas. Combate com disciplina que os demais não têm, e os cortes em suas escamas, que ele não deixa cicatrizar por inteiro, contam as batalhas de que saiu vivo.`),
247: com(DRAGONIANO, `O dragoniano líder é maior que os demais e chegou ao posto pela força e pelo engenho. Conduz os rituais de que nascem os novos membros do bando, e é dele a palavra final sobre a guerra, a partilha e o castigo.`),

62: com(GOBLIN, `O goblin comum forma a massa do bando. Obedece por medo e desobedece assim que o chefe volta as costas.`),
65: com(GOBLIN, `O goblin líder é o mais forte e o mais ardiloso de um grupo de assalto. Mantém os outros na linha a pontapés e fica com a melhor parte do saque, e por isso dorme com um olho aberto.`),
68: com(GOBLIN, `O goblin rei governa uma tribo inteira do alto de um trono feito de coisas roubadas. Chegou ali matando o rei anterior, e sabe como o seu reinado deve terminar; cerca-se de guardas e de provadores, e não confia em nenhum deles.`),

121: `O ogro é um humanoide de grande porte, que ultrapassa em muito a altura de um homem, de ombros largos, pele grossa e modos brutais. Tem a testa baixa, os braços compridos e uma força que lhe permite arrancar uma porta dos gonzos.

Vive em clãs, nas terras selvagens, onde caça, saqueia e resolve as disputas a porrete. Não planta nem cria; toma o que precisa de quem tiver. Come de tudo, e as histórias que os camponeses contam sobre o que se acha em suas panelas não são todas inventadas.

É de entendimento curto e de fúria fácil. Quando enfurecido, agarra o inimigo e o surra até que pare de se mexer, e só então se lembra do motivo da briga, quando se lembra.`,

125: `O ogro líder é o mais forte e o mais esperto de um bando de ogros. Usa espada e pedaços de armadura tomados dos vencidos, que amarra ao corpo como pode, pois nenhuma foi feita para o seu tamanho.

Sua voz basta para lançar o bando ao ataque. Não conduz por plano nem por exemplo: manda, e é obedecido enquanto os outros o temerem mais do que temem o inimigo. A partilha do saque e da comida é feita por ele, e a parte maior é sempre a sua.

Mantém o posto enquanto ninguém o derrubar. Todo ogro do bando sabe disso, e o líder sabe que eles sabem. Daí o seu costume de esmagar, de tempos em tempos, o mais atrevido dos seus, antes que o desafio venha.`,

136: `O ogro rei governa um clã inteiro de ogros, e seu corpo é uma massa de músculo e cicatrizes, cada uma delas a lembrança de um rival vencido. Carrega uma espada longa, que maneja com uma só mão, e veste o melhor ferro que o clã já saqueou.

Comanda aos gritos. Sob o seu mando, os bandos dispersos se juntam, e o que era estorvo de estrada torna-se ameaça para vilas e pequenos castelos. Entende de guerra o bastante para escolher a hora e o lugar do ataque, o que é raro entre os de sua raça.

Mata com brutalidade quem o desafia, e faz questão de que todos assistam. Entre os ogros não há outra lei nem outra sucessão: o rei reina até o dia em que um mais forte lhe tome a espada.`,

84: com(ORC, `O orc comum é o soldado raso das hordas. Luta pelo saque e pelo lugar que a matança lhe dá entre os seus.`),
79: com(ORC, `O orc capitão comanda um bando de guerra e chegou ao posto matando quem o ocupava. Usa o melhor ferro do grupo, é o primeiro na partilha e responde com a cabeça pelo fracasso de uma incursão.`),
99: com(ORC, `O orc rei reúne sob o seu mando vários bandos e fortalezas, coisa que só os mais temidos conseguem. Enquanto vive, a horda marcha numa só direção, e os reinos vizinhos reforçam as fronteiras; quando morre, os capitães se voltam uns contra os outros.`),

/* ── ELEMENTAIS ─────────────────────────────────────────────────────────── */
114: com(ELEM.agua, GRAU.menor), 133: com(ELEM.agua, GRAU.i), 151: com(ELEM.agua, GRAU.ii), 183: com(ELEM.agua, GRAU.iii),
140: com(ELEM.terra, GRAU.menor), 171: com(ELEM.terra, GRAU.i), 190: com(ELEM.terra, GRAU.ii), 207: com(ELEM.terra, GRAU.iii),
45: com(ELEM.ar, GRAU.menor), 55: com(ELEM.ar, GRAU.i), 60: com(ELEM.ar, GRAU.ii), 67: com(ELEM.ar, GRAU.iii),
44: com(ELEM.fogo, GRAU.menor), 56: com(ELEM.fogo, GRAU.i), 61: com(ELEM.fogo, GRAU.ii), 69: com(ELEM.fogo, GRAU.iii),

10: `O paraelemental elétrico é um ser dotado de razão, vindo do Plano Elemental e formado pela união do fogo e do ar. Seu corpo é feito de correntes de ar escaldante e de descargas que percorrem uma estrutura incandescente, entre clarões e estrondos que não cessam. Quem o vê de longe julga assistir a uma tempestade que resolveu caminhar.

Move-se com extrema rapidez, sem tocar o chão, e atravessa o espaço em meio a rajadas de vento e relâmpagos. Do fogo herda o calor; do raio, o poder de descarregar a sua energia sobre os adversários, e o metal das armas e das armaduras a atrai.

Nem as chamas nem os raios o ferem. É vulnerável, porém, às forças capazes de dissipar ou de conter a energia de que é feito. É dos maiores entre os seres elementais, e raros são os conjuradores que se atrevem a chamá-lo.`,

7: `O paraelemental etéreo é um ser dotado de razão, vindo do Plano Elemental e formado pela união da água e do ar. Seu corpo, que a vista atravessa, assemelha-se a uma névoa úmida, na qual redemoinhos e filamentos de água se entrelaçam sem repouso.

Desloca-se flutuando, acompanha as correntes de vento e infiltra-se por pequenas aberturas, de modo que portas, grades e muralhas pouco valem contra ele. Da água herda a fluidez e a capacidade de mudar de forma; do ar, a leveza e a mobilidade.

É vulnerável às forças que lhe dispersem a estrutura ou que solidifiquem aquilo de que é feito. Os que o enfrentaram descrevem o frio úmido que o precede e a dificuldade de respirar em sua vizinhança, como se o ar tivesse virado água. É dos maiores entre os seres elementais.`,

192: `O paraelemental viscoso é um ser dotado de razão, vindo do Plano Elemental e formado pela união da água e da terra. Seu corpo denso é uma massa de lama espessa e maleável, capaz de se deformar, de se estender e de recuperar a forma anterior.

Move-se devagar, mas com grande força. Adere às superfícies, envolve as criaturas que alcança e lhes prende os movimentos, até que se afoguem dentro dele. Da água herda a capacidade de fluir; da terra, a resistência e o peso.

É difícil feri-lo por meios comuns, pois a lâmina afunda e nada encontra para cortar. É vulnerável ao calor intenso, que lhe resseca a matéria, e às forças que o partam em pedaços. Onde passa, deixa um rastro de lodo que leva dias para secar. É dos maiores entre os seres elementais.`,

200: `O paraelemental vulcânico é um ser dotado de razão, vindo do Plano Elemental e formado pela união do fogo e da terra. Seu corpo é de rocha incandescente, rasgado por fissuras de onde escorrem pedra derretida e fumos ardentes.

Seus movimentos são pesados. Cada passo deixa o solo queimado e pode abrir pequenas rachaduras no terreno. Da terra herda a força e a resistência; do fogo, o calor extremo e a capacidade de incendiar ou de derreter aquilo que toca. As armas comuns amolecem antes de feri-lo.

Resiste às chamas e aos golpes, mas é vulnerável às forças capazes de resfriar, rachar ou abalar a sua estrutura de pedra. Dizem os anões que cada vulcão adormecido guarda um deles no fundo, e que é prudente não acordá-lo. É dos maiores entre os seres elementais.`,
};
