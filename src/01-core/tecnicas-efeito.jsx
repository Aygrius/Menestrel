/* ============================================================
   TÉCNICAS DE COMBATE — registro de efeito mecânico (Fase 1)
   ============================================================
   Traduz o campo `efeito` da tabela `tecnicas` (prosa, exibida na
   UI) para primitivas que o motor de batalha sabe aplicar. O texto
   do banco continua sendo a fonte para o jogador LER; este mapa é o
   que a rodada EXECUTA. tecnicas-efeito.test.js trava o acordo entre
   os dois — em especial o número de rodadas.

   Fase 1 = as 24 técnicas cujo efeito é "um número somado a um stat
   por N rodadas". As ~21 que reescrevem a resolução do golpe
   (ignora_eh, dano %, ataque duplo, impedir ataque…) são Fase 2 e
   NÃO têm entrada aqui — técnica sem entrada segue narrativa, que é
   exatamente o comportamento de antes desta fase.

   Campos:
     modo        'total' → valor = totalTecnica() × sinal, sem dado.
                 'teste' → rola d20 na `dificuldade`; aplica `valor`
                           fixo só no sucesso.
     alvo        'self' | 'inimigo' | 'aliados'
     rodadas     duração CONTANDO a rodada da ativação.
     efeitos[]   { tipo, sinal }  no modo total
                 { tipo, valor }  no modo teste
     maxAlvos?   teto de alvos quando alvo === 'aliados' — e, desde
                 05/12/2026, quando alvo === 'inimigo' (Intimidar: 2).
     parcial?    metade do efeito que a Fase 1 não automatiza (só aviso na UI).

   A restrição por arma/armadura NÃO mora aqui: vem das colunas
   `grupo_armas` e `grupo_armaduras` da própria tabela `tecnicas`.

   Spec: docs/superpowers/specs/2026-09-09-tecnicas-efeitos-combate-design.md
   ============================================================ */

/* O REGISTRO SEGUE OS TEXTOS DE 01/12 (05/12/2026). O usuário editou a prosa
   de oito técnicas no banco em 01/12/2026 e o número daqui ficou para trás —
   a tela prometia uma coisa e o motor fazia outra (é a divergência que
   auditarTecnicas acusa). Acertados pelo texto: Ajustar Disparo e Atirar em
   Movimento 3 rodadas; Ambidestria e Carga de Arremesso Médio; Atravessar
   Oponente Médio e 2 rodadas; Brutalizar e Hipnose Difícil; Provocar 3
   rodadas. Ataques Múltiplos fica como está (decisão do usuário pendente). */
const TECNICA_EFEITO_MAP = {
  /* ── Coluna de ataque ───────────────────────────────────────── */
  mira:              { modo: 'total', alvo: 'self',    rodadas: 1,  icone: '🎯',
                       efeitos: [{ tipo: 'mod_ataque', sinal: 1 }] },
  ricochetear:       { modo: 'total', alvo: 'self',    rodadas: 1,  icone: '🏹',
                       efeitos: [{ tipo: 'mod_ataque', sinal: 1 }] },
  ajustar_disparo:   { modo: 'total', alvo: 'self',    rodadas: 3,  icone: '📐',
                       efeitos: [{ tipo: 'mod_ataque', sinal: 1 }] },
  // "adicionado ao seu grupo de armas CD": é bônus de ataque, mas só com arma
  // desarmada. A restrição NÃO é declarada aqui — vem de tecnicas.grupo_armas
  // ('CD' no banco), que aplicarEfeitoTecnica copia para o efeito.
  pugilato:          { modo: 'total', alvo: 'self',    rodadas: 1,  icone: '👊',
                       efeitos: [{ tipo: 'mod_ataque', sinal: 1 }] },
  // Sem duração no texto do banco; `uso` é Único. 1 rodada por decisão —
  // ver o teste que trava isso em tecnicas-efeito.test.js.
  // Fase 2 completou a metade que faltava: ignora_armadura.
  explorar_fraqueza: { modo: 'total', alvo: 'self',    rodadas: 1,  icone: '🔍',
                       efeitos: [{ tipo: 'mod_ataque', sinal: 1 },
                                 { tipo: 'ignora_armadura', valor: true }] },
  // Debuff: sai da coluna de ataque do adversário.
  resguardar:        { modo: 'total', alvo: 'inimigo', rodadas: 2,  icone: '🛡️',
                       efeitos: [{ tipo: 'mod_ataque', sinal: -1 }] },

  /* ── Defesa ─────────────────────────────────────────────────── */
  defletir_ataque:   { modo: 'total', alvo: 'self',    rodadas: 3,  icone: '↩️',
                       efeitos: [{ tipo: 'mod_defesa', sinal: 1 }] },
  imprevisibilidade: { modo: 'total', alvo: 'self',    rodadas: 3,  icone: '🎲',
                       efeitos: [{ tipo: 'mod_defesa', sinal: 1 }] },
  pressionar_oponente: { modo: 'total', alvo: 'inimigo', rodadas: 3, icone: '⬇️',
                       efeitos: [{ tipo: 'mod_defesa', sinal: -1 }] },

  /* ── Posturas: trade-off entre ataque e defesa ──────────────── */
  postura_defensiva: { modo: 'total', alvo: 'self',    rodadas: 3,  icone: '🐢',
                       efeitos: [{ tipo: 'mod_defesa', sinal: 1 },
                                 { tipo: 'mod_ataque', sinal: -1 }] },
  postura_ofensiva:  { modo: 'total', alvo: 'self',    rodadas: 3,  icone: '⚔️',
                       efeitos: [{ tipo: 'mod_ataque', sinal: 1 },
                                 { tipo: 'mod_defesa', sinal: -1 }] },

  /* ── Velocidade ─────────────────────────────────────────────────
     mod_vb governa iniciativa, passo do tabuleiro E a ação extra acima
     de 30 (processarViradaDeRodada). Um buff de velocidade portanto faz
     as três coisas — é a mesma regra que as magias de aceleração já
     seguem, e é intencional. */
  atirar_em_movimento: { modo: 'total', alvo: 'self',  rodadas: 3,  icone: '🏃',
                       efeitos: [{ tipo: 'mod_vb', sinal: 1 }] },
  disparo_rapido:    { modo: 'total', alvo: 'self',    rodadas: 5,  icone: '💨',
                       efeitos: [{ tipo: 'mod_vb', sinal: 1 }] },
  expectativa:       { modo: 'total', alvo: 'inimigo', rodadas: 3,  icone: '👁️',
                       efeitos: [{ tipo: 'mod_vb', sinal: -1 }] },
  // "adicionado à iniciativa de 4 alvos" — iniciativa é ordenada por vb.
  voz_de_comando:    { modo: 'total', alvo: 'aliados', rodadas: 10, icone: '📣',
                       maxAlvos: 4,
                       efeitos: [{ tipo: 'mod_vb', sinal: 1 }] },

  /* ── Energia heroica temporária ─────────────────────────────── */
  animosidade:       { modo: 'total', alvo: 'self',    rodadas: 2,  icone: '😠',
                       efeitos: [{ tipo: 'mod_eh_temp', sinal: 1 }] },
  heroismo:          { modo: 'total', alvo: 'self',    rodadas: 5,  icone: '✨',
                       efeitos: [{ tipo: 'mod_eh_temp', sinal: 1 }] },
  segundo_folego:    { modo: 'total', alvo: 'self',    rodadas: 10, icone: '🌬️',
                       efeitos: [{ tipo: 'mod_eh_temp', sinal: 1 }] },

  /* ── Resistências ───────────────────────────────────────────── */
  resistencia_a_dor:   { modo: 'total', alvo: 'self',  rodadas: 5,  icone: '🦾',
                       efeitos: [{ tipo: 'mod_rf', sinal: 1 }] },
  resistencia_extrema: { modo: 'total', alvo: 'self',  rodadas: 5,  icone: '🔮',
                       efeitos: [{ tipo: 'mod_rm', sinal: 1 }] },

  /* ── Dano ─────────────────────────────────────────────────────
     "Seu total de Posicionamento é subtraído do dano máximo DO ADVERSÁRIO":
     o inimigo marcado passa a CAUSAR menos dano (decisão do usuário,
     13/11/2026, auditoria item 10). Até 14/11/2026 era `mod_dano_max`, que o
     motor lê no ALVO do golpe — o marcado apanhava menos, o contrário do
     texto. `mod_dano_causado` fica no marcado e é lido quando ELE bate
     (danoFinal). O `mod_dano_max` segue sendo o da Pele de Árvore, que
     protege quem a lança. */
  posicionamento:    { modo: 'total', alvo: 'inimigo', rodadas: 3,  icone: '📍',
                       efeitos: [{ tipo: 'mod_dano_causado', sinal: -1 }] },

  /* ── Combinadas ─────────────────────────────────────────────── */
  centaurizar:       { modo: 'total', alvo: 'self',    rodadas: 2,  icone: '🐎',
                       efeitos: [{ tipo: 'mod_ataque', sinal: 1 },
                                 { tipo: 'mod_vb',     sinal: 1 }] },
  furia:             { modo: 'total', alvo: 'self',    rodadas: 5,  icone: '😤',
                       efeitos: [{ tipo: 'mod_ataque',  sinal: 1 },
                                 { tipo: 'mod_eh_temp', sinal: 1 },
                                 { tipo: 'mod_rf',      sinal: 1 },
                                 { tipo: 'mod_rm',      sinal: 1 }] },

  /* ── Única de Família B na Fase 1 ───────────────────────────────
     Entra porque dano_por_rodada já existe pronto (Fase 1.2, veneno).
     Valor FIXO 1, não o total da técnica — o texto diz "1 de dano". */
  sangramento:       { modo: 'teste', alvo: 'inimigo', rodadas: 5,  icone: '🩸',
                       dificuldade: 'medio',
                       efeitos: [{ tipo: 'dano_por_rodada', valor: 1 }] },

  /* ============================================================
     FASE 2 — as 26 técnicas que reescrevem a resolução do golpe em
     vez de só somar um número a um stat. Todas são modo: 'teste'
     (nenhuma rola 'total'); a dificuldade vem literal do banco,
     convertida para a chave de D20_QUALIDADE_MINIMA.
     Spec: docs/superpowers/specs/2026-09-10-tecnicas-fase-2-design.md
     ============================================================ */

  /* ── ignora_eh: o golpe passa direto pela energia heroica ────── */
  ataque_oportuno:     { modo: 'teste', alvo: 'inimigo', rodadas: 1, icone: '⚡',
                        dificuldade: 'facil',
                        efeitos: [{ tipo: 'ignora_eh', valor: true }] },
  atravessar_oponente: { modo: 'teste', alvo: 'inimigo', rodadas: 2, icone: '➡️',
                        dificuldade: 'medio',
                        efeitos: [{ tipo: 'ignora_eh', valor: true }] },
  carga:               { modo: 'teste', alvo: 'inimigo', rodadas: 1, icone: '🐗',
                        dificuldade: 'medio',
                        efeitos: [{ tipo: 'ignora_eh', valor: true }] },
  carga_de_arremesso:  { modo: 'teste', alvo: 'inimigo', rodadas: 1, icone: '🪓',
                        dificuldade: 'medio',
                        efeitos: [{ tipo: 'ignora_eh', valor: true }] },
  carga_montada:       { modo: 'teste', alvo: 'inimigo', rodadas: 2, icone: '🐴',
                        dificuldade: 'facil',
                        efeitos: [{ tipo: 'ignora_eh', valor: true }] },
  golpe_letal:         { modo: 'teste', alvo: 'inimigo', rodadas: 1, icone: '💀',
                        dificuldade: 'dificil',
                        efeitos: [{ tipo: 'ignora_eh', valor: true }] },

  /* ── dano_pct: bônus percentual sobre o dano causado ──────────── */
  ambidestria:    { modo: 'teste', alvo: 'self', rodadas: 1, icone: '🙌',
                   dificuldade: 'medio',
                   efeitos: [{ tipo: 'dano_pct', valor: 25 }] },
  aprimorar:      { modo: 'teste', alvo: 'self', rodadas: 3, icone: '📈',
                   dificuldade: 'dificil',
                   efeitos: [{ tipo: 'dano_pct', valor: 25 }] },
  dano_agravado:  { modo: 'teste', alvo: 'self', rodadas: 1, icone: '💢',
                   dificuldade: 'dificil',
                   efeitos: [{ tipo: 'dano_pct', valor: 25 }] },
  forca_interior: { modo: 'teste', alvo: 'self', rodadas: 2, icone: '🧘',
                   dificuldade: 'facil',
                   efeitos: [{ tipo: 'dano_pct', valor: 25 }] },
  // Único com +50% em vez de +25% — o texto do banco confirma o valor maior.
  brutalizar:     { modo: 'teste', alvo: 'self', rodadas: 1, icone: '🔨',
                   dificuldade: 'dificil',
                   efeitos: [{ tipo: 'dano_pct', valor: 50 }] },

  /* ── dano_recebido_pct: reduz o dano recebido — valor NEGATIVO,
     é o motor quem soma (reduzir = somar um percentual negativo) ── */
  aparar:             { modo: 'teste', alvo: 'self', rodadas: 1, icone: '🥋',
                       dificuldade: 'dificil',
                       efeitos: [{ tipo: 'dano_recebido_pct', valor: -75 }] },
  desviar:            { modo: 'teste', alvo: 'self', rodadas: 3, icone: '🌀',
                       dificuldade: 'dificil',
                       efeitos: [{ tipo: 'dano_recebido_pct', valor: -50 }] },
  combate_com_escudo: { modo: 'teste', alvo: 'self', rodadas: 2, icone: '🔰',
                       dificuldade: 'facil',
                       efeitos: [{ tipo: 'dano_recebido_pct', valor: -25 }] },

  /* ── ataque_extra: +1 golpe, PA só utilizável pra atacar ──────── */
  contra_ataque:       { modo: 'teste', alvo: 'self', rodadas: 1, icone: '🔁',
                        dificuldade: 'medio',
                        efeitos: [{ tipo: 'ataque_extra', valor: 1 }] },
  golpe_duplo:         { modo: 'teste', alvo: 'self', rodadas: 1, icone: '✌️',
                        dificuldade: 'dificil',
                        efeitos: [{ tipo: 'ataque_extra', valor: 1 }] },
  flechadas_multiplas: { modo: 'teste', alvo: 'self', rodadas: 1, icone: '🪶',
                        dificuldade: 'dificil',
                        efeitos: [{ tipo: 'ataque_extra', valor: 1 }] },

  // Única com dois tipos de efeito no mesmo golpe: +25% de dano E até 3 alvos.
  golpe_giratorio: { modo: 'teste', alvo: 'self', rodadas: 1, icone: '🌪️',
                    dificuldade: 'medio',
                    efeitos: [{ tipo: 'dano_pct', valor: 25 },
                              { tipo: 'alvos_extras', valor: 3 }] },

  /* ── demais primitivas da Fase 2, uma técnica cada ────────────── */
  disparo_certeiro:  { modo: 'teste', alvo: 'inimigo', rodadas: 3, icone: '🔭',
                      dificuldade: 'facil',
                      efeitos: [{ tipo: 'ignora_armadura', valor: true }] },
  inibir_ataque:      { modo: 'teste', alvo: 'inimigo', rodadas: 1, icone: '🚫',
                      dificuldade: 'medio',
                      efeitos: [{ tipo: 'sem_atacar', valor: true }] },
  // "2 alvos" no texto (05/12/2026): a aba Técnica deixa escolher os dois.
  intimidar:          { modo: 'teste', alvo: 'inimigo', rodadas: 1, icone: '👹',
                      dificuldade: 'dificil', maxAlvos: 2,
                      efeitos: [{ tipo: 'sem_atacar', valor: true }] },
  leitura_de_batalha: { modo: 'teste', alvo: 'inimigo', rodadas: 2, icone: '📖',
                      dificuldade: 'facil',
                      efeitos: [{ tipo: 'sem_tecnicas', valor: true }] },
  combate_nao_letal:  { modo: 'teste', alvo: 'self', rodadas: 2, icone: '🥊',
                      dificuldade: 'facil',
                      efeitos: [{ tipo: 'sem_critico', valor: true }] },
  desequilibrar:      { modo: 'teste', alvo: 'inimigo', rodadas: 1, icone: '⚖️',
                      dificuldade: 'dificil',
                      efeitos: [{ tipo: 'derrubado', valor: true }] },
  // consome_em: gasto no PRÓXIMO golpe recebido, não por rodada — mecanismo
  // novo da Fase 2. `rodadas` continua sendo o teto de tempo do status.
  esquiva:            { modo: 'teste', alvo: 'self', rodadas: 1, icone: '🙅',
                      dificuldade: 'dificil',
                      consome_em: 'golpe_recebido',
                      efeitos: [{ tipo: 'evita_golpe', valor: true }] },
  // usa_defesa_de: quem ativa EMPRESTA a própria defesa ao aliado escoltado —
  // o texto do banco é "permite que 1 alvo use SUA defesa por 3 rodadas". O
  // status fica no ALIADO, com fonte_inst_id apontando pra quem ativou; é
  // por isso que alvo é 'aliados'. (Este comentário dizia o INVERSO até
  // 11/09/2026 e contradizia a spec, o próprio alvo da entrada e o banco.)
  // maxAlvos: 1 — só dá pra escoltar um aliado por vez.
  escolta:            { modo: 'teste', alvo: 'aliados', rodadas: 3, icone: '🫂',
                      dificuldade: 'facil',
                      maxAlvos: 1,
                      efeitos: [{ tipo: 'usa_defesa_de', valor: true }] },

  /* ============================================================
     FASE 3 — 12/09/2026. A varredura das técnicas fora do motor achou
     oito, e estas quatro caem em mecanismos que o combate JÁ tem. As
     outras quatro precisam de sistemas que ele não tem, e o motivo de
     cada uma está registrado em TECNICA_FORA_DO_REGISTRO.
     ============================================================ */
  /* "Um teste de Concentração (Difícil) permite continuar realizando uma
     tarefa por 2 rodadas." A tarefa, em combate, é a magia sustentada: o
     motor já quebra concentração ao atacar, andar, usar item ou levar dano na
     EF. Esta técnica é o escudo contra isso — ver quebrarConcentracao. */
  concentracao:       { modo: 'teste', alvo: 'self', rodadas: 2, icone: '🧘',
                      dificuldade: 'medio',
                      efeitos: [{ tipo: 'mantem_concentracao', valor: true }] },
  /* "Um teste de Combate Montado (Médio) adiciona 50% da energia heroica da
     sua MONTARIA à sua energia heroica por 5 rodadas."

     O valor não cabe no registro: depende de em qual cavalo o combatente está.
     `do_montaria_pct` diz de onde tirá-lo — aplicarEfeitoTecnica calcula na
     hora, a partir da montaria congelada no snapshot. Sem montaria, o efeito
     simplesmente não entra (valor 0), e o painel avisa. */
  combate_montado:    { modo: 'teste', alvo: 'self', rodadas: 5, icone: '🐴',
                      dificuldade: 'facil',
                      efeitos: [{ tipo: 'mod_eh_temp', do_montaria_pct: 50 }] },
  /* "Seu total de Remover Debilitação é adicionado à sua habilidade Escapar
     por 1 rodada." Bônus numa HABILIDADE nomeada, não num stat de combate —
     primeira do tipo, e só faz sentido agora que a aba Habilidade julga o
     teste. modo 'total': o valor é o total da própria técnica. */
  /* A TÉCNICA SOLTA COM UM DEGRAU A MENOS (04/12/2026, usuário: "Para sair de
     condições em que o personagem está preso em batalha, pode usar a habilidade
     'escapar' e a técnica de combate 'remover debilitações', a diferença é que
     para sair usando escapar, é preciso tirar no mínimo o mesmo nível de
     resultado, com a técnica, pode ser um nível a menos."). Deixou de somar o
     total ao Escapar: agora rola o próprio dado, como teste de soltura, e
     `folga: 1` é o degrau que ela perdoa. Sem `dificuldade`: quem julga é o
     acerto de quem prendeu (soltarPelaTecnica, 12-batalha). */
  remover_debilitacao: { modo: 'teste', alvo: 'self', rodadas: 1, icone: '🔓',
                      efeitos: [{ tipo: 'solta_preso', folga: 1, valor: true }] },
  /* "Causa N de dano em 1 equipamento de 1 alvo." Equipamento que o combate
     conhece é a ARMADURA, e o que nela se gasta é a resistência (`res`) —
     mesma coisa que o golpe acima do limiar desgasta, um ponto por vez. Aqui
     o desgaste é o efeito, não o efeito colateral. Armadura em res 0 para de
     bloquear: é o "equipamento inutilizado" da descrição. */
  estilhacar:         { modo: 'teste', alvo: 'inimigo', rodadas: 1, icone: '💥',
                      dificuldade: 'facil',
                      efeitos: [{ tipo: 'dano_equipamento', valor: 2 }] },
  retalhar:           { modo: 'teste', alvo: 'inimigo', rodadas: 1, icone: '🪓',
                      dificuldade: 'medio',
                      efeitos: [{ tipo: 'dano_equipamento', valor: 3 }] },
  /* "Um teste de Luta às Cegas (Difícil) permite lutar sem enxergar por 3
     rodadas." Entrou em 12/09/2026, quando o tabuleiro ganhou visibilidade —
     antes não havia escuridão para vencer, e a técnica não tinha o que fazer.

     Não é "enxergar": é não precisar. Vence os TRÊS níveis de uma vez, porque
     o texto não qualifica. Visão Animal, que enxerga de verdade, escala por
     nível; esta é tudo ou nada, e por isso custa Difícil e dura 3 rodadas. */
  luta_as_cegas:      { modo: 'teste', alvo: 'self', rodadas: 3, icone: '🙈',
                      dificuldade: 'medio',
                      efeitos: [{ tipo: 'luta_sem_ver', valor: true }] },

  /* ============================================================
     14/09/2026 — Provocar e Conduzir Oponente saem da mesa e entram no
     motor, a pedido do usuário. Até aqui eram arbitragem do Mestre
     (TECNICA_FORA_DO_REGISTRO); a regra agora é:
       Provocar           "Se o jogador for bem sucedido no teste, o inimigo
                           só poderá atacar ele."
       Conduzir Oponente  "Se o jogador for bem sucedido no teste, ele poderá
                           mover o adversário escolhido por 2 rodadas."
     Os dois moram no ALVO e carregam fonte_inst_id (quem ativou), como a
     Escolta — é o único jeito de saber depois QUEM provocou ou conduz.
     ============================================================ */
  /* "atrai a atenção de 1 alvo por 5 rodadas". Quem provocou fora de combate
     (morto, desmaiado, desistiu) solta o provocado — ver provocadorDe. */
  provocar:           { modo: 'teste', alvo: 'inimigo', rodadas: 3, icone: '🗯️',
                      dificuldade: 'medio',
                      efeitos: [{ tipo: 'provocado', valor: true }] },
  /* "move 1 alvo por 5 metros por 2 rodadas". Uma célula do tabuleiro é um
     metro (parseAlcance lê "5 metros" como 5 casas), então `casas: 5`: uma
     condução por rodada, na vez de quem conduz, sem gastar o movimento nem o
     PA de ninguém — ver conduzirParticipante, em 12-batalha/tabuleiro.jsx. */
  conduzir_oponente:  { modo: 'teste', alvo: 'inimigo', rodadas: 2, icone: '🫸',
                      dificuldade: 'facil',
                      efeitos: [{ tipo: 'conduzido', valor: true, casas: 5 }] },

  /* ============================================================
     15/09/2026 — as 7 técnicas de CRIATURA cadastradas pelo editor (sem
     permissão de profissão). "As novas técnicas de combate podem ser
     adicionadas ao motor." Cinco usam primitivas que já existiam; os dois
     Botes estreiam `ao_acertar_ef`.
     ============================================================ */
  /* "permite atacar 3 vezes na mesma rodada": o ataque normal + 2 extras —
     Golpe Duplo ("2 vezes") é ataque_extra 1. */
  ataques_multiplos:  { modo: 'teste', alvo: 'self', rodadas: 1, icone: '🐾',
                      dificuldade: 'dificil',
                      efeitos: [{ tipo: 'ataque_extra', valor: 2 }] },
  /* Os Botes: "Seu total é adicionado à sua coluna de ataque por 1 rodada, SE
     ACERTAR A ENERGIA FÍSICA do alvo, ele [...] por 5 rodadas."

     `ao_acertar_ef` mora no ATACANTE e carrega o que aplicar no alvo (`aplica`,
     `rodadas`). aplicarGolpeEmAlvo o dispara quando o golpe chega à EF — golpe
     que a EH ou a armadura seguram não conta — e consumirEfeitosDoGolpe o gasta
     no golpe seguinte, acerte ou não. O `prefixo` é o id do status no alvo:
     'veneno' faz o token mostrar o selo de Envenenado. */
  bote:               { modo: 'total', alvo: 'self', rodadas: 1, icone: '🐍',
                      efeitos: [{ tipo: 'mod_ataque', sinal: 1 },
                                { tipo: 'ao_acertar_ef', valor: true, rodadas: 5, prefixo: 'veneno',
                                  aplica: { tipo: 'dano_por_rodada', valor: 1 } }] },
  /* CORTE DE EQUILÍBRIO (05/12/2026, "Aprovo todas."): o Bote Selvagem
     deixava o alvo 5 rodadas sem ação nenhuma — a luta acabava ali. 2. */
  bote_selvagem:      { modo: 'total', alvo: 'self', rodadas: 1, icone: '🐅',
                      efeitos: [{ tipo: 'mod_ataque', sinal: 1 },
                                { tipo: 'ao_acertar_ef', valor: true, rodadas: 2, prefixo: 'bote_selvagem',
                                  aplica: { tipo: 'sem_acoes', valor: true } }] },
  /* O texto no banco diz "Um teste de Carga SELVAGEM (Médio)…" — o nome da
     irmã. A dificuldade e as rodadas batem; só o nome está trocado. */
  carga_de_quadrupede: { modo: 'teste', alvo: 'inimigo', rodadas: 2, icone: '🐂',
                      dificuldade: 'facil',
                      efeitos: [{ tipo: 'ignora_eh', valor: true }] },
  carga_selvagem:     { modo: 'total', alvo: 'self', rodadas: 4, icone: '🐺',
                      efeitos: [{ tipo: 'mod_ataque', sinal: 1 }] },
  /* "impede o alvo de agir e causa 2 de dano na energia física por 5
     rodadas" — sem_acoes (a bandeira de Medo e Sono) e o dano_por_rodada do
     Sangramento, no mesmo status.
     CORTE DE EQUILÍBRIO (05/12/2026, "Aprovo todas."): 5 rodadas sem agir
     era a luta inteira. Passa a 2 rodadas (e, no banco, a uso Único). */
  hipnose:            { modo: 'teste', alvo: 'inimigo', rodadas: 2, icone: '🌀',
                      dificuldade: 'dificil',
                      efeitos: [{ tipo: 'sem_acoes', valor: true },
                                { tipo: 'dano_por_rodada', valor: 2 }] },
  /* PRESO (30/11/2026, usuário: 'Quando um personagem está sob efeito de
     "prender", ele pode usar a habilidade "escapar", será sua única ação').
     Era sem_acoes (a vez passava sozinha). Agora a vez espera: não anda, não
     ataca, não usa técnica, magia nem item — só o teste de Escapar, que solta
     quem passa (dificuldade média). */
  prender:            { modo: 'teste', alvo: 'inimigo', rodadas: 3, icone: '🪢',
                      dificuldade: 'facil',
                      efeitos: [{ tipo: 'preso', valor: true }] },
};

/* ── As que seguem FORA, e por quê ─────────────────────────────────
   Mesmo instrumento que as magias ganharam: motivo registrado, não
   esquecimento. O painel de verificação lê daqui.

   `classe` fala de QUEM resolve:
     'sistema' — falta mecanismo no combate; é trabalho meu
     'decisao' — o motor daria conta, falta a regra ser decidida
     'mestre'  — resolve na mesa, por arbitragem. NÃO é pendência: é o
                 desenho. Decisão do usuário em 12/09/2026 para as duas que
                 eu havia classificado como falta de sistema. */
const TECNICA_FORA_DO_REGISTRO = {
  /* Vazio desde 14/09/2026. Provocar e Conduzir Oponente moravam aqui como
     arbitragem do Mestre (decisão de 12/09/2026); o usuário decidiu depois que
     o motor resolve as duas — ver as entradas no fim de TECNICA_EFEITO_MAP. */
};

function tecnicaForaDoRegistro(key) {
  if (!key || typeof key !== 'string') return null;
  return TECNICA_FORA_DO_REGISTRO[key] || null;
}

/* ── VERIFICAÇÃO DO CATÁLOGO DE TÉCNICAS ───────────────────────────
   Irmã de auditarMagias, e a diferença entre as duas É A REGRA que o Mestre
   precisa saber:

     magia    o NÚMERO mora no texto do banco. Editou, valeu na próxima
              conjuração.
     técnica  o número mora AQUI, no código. Editar "por 2 rodadas" para "por
              5 rodadas" no banco muda o que a tela PROMETE e não muda nada do
              que o motor FAZ.

   Por isso a auditoria das técnicas procura DIVERGÊNCIA, não ilegibilidade: o
   texto e o registro contando histórias diferentes. Era um teste de unidade
   desde a Fase 1 (tecnicas-efeito.test.js), mas travado contra cópias
   hardcoded das 24 originais — pega deriva de CÓDIGO, e nunca viu o banco.

   Estados:
     ok           registro e texto dizem a mesma coisa
     divergente   dizem números diferentes (rodadas ou dificuldade)
     fora         sem entrada no registro — com motivo, quando registrado */
// A coluna `dificuldade` da linha, sem acento — inclui Fácil, que a prosa também usa.
const DIFICULDADE_DA_COLUNA = { facil: 'facil', medio: 'medio', dificil: 'dificil',
  'muito dificil': 'muito_dificil', absurdo: 'absurdo' };
function auditarTecnicas(tecnicasDb) {
  const lista = Array.isArray(tecnicasDb) ? tecnicasDb : [];
  const out = { ok: [], divergente: [], fora: [] };

  lista.forEach((t) => {
    if (!t || !t.key) return;
    /* O QUE O MOTOR USA (05/12/2026): tecnicaEfeitoDe devolve a entrada
       sintética quando a linha tem condições — é contra ela que o texto se
       compara, não contra o registro que ficou por baixo. */
    const reg = TECNICA_EFEITO_CONDICOES[t.key] || TECNICA_EFEITO_MAP[t.key];
    if (!reg) {
      out.fora.push({ key: t.key, nome: t.nome, motivo: tecnicaForaDoRegistro(t.key) });
      return;
    }
    const texto = t.efeito || '';
    const avisos = [];

    // "por 2 rodadas" — Explorar Fraqueza não declara duração, e está certo.
    const mRod = texto.match(/(\d+)\s*rodadas?/i);
    if (mRod && Number(mRod[1]) !== reg.rodadas) {
      avisos.push({ campo: 'rodadas', texto: Number(mRod[1]), motor: reg.rodadas });
    }

    /* "Um teste de X (Difícil)". A tabela de nomes é a de magias-efeito.jsx,
       lida do window NA CHAMADA e não no carregamento: este arquivo carrega
       antes daquele (ver main.tsx), mas a auditoria só roda quando alguém
       abre o painel. É o mesmo idioma que batalha.jsx usa com
       D20_QUALIDADE_MINIMA, e evita uma segunda cópia da escala. */
    const mDif = texto.match(/teste\s+de\s+[^(]*\(([^)]+)\)/i);
    if (mDif && reg.modo === 'teste') {
      const tabela = (typeof window !== 'undefined' && window.DIFICULDADE_POR_NOME) || null;
      const chave = tabela
        ? tabela[String(mDif[1]).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()]
        : null;
      if (chave && chave !== reg.dificuldade) {
        avisos.push({ campo: 'dificuldade', texto: chave, motor: reg.dificuldade });
      }
    }

    /* AS COLUNAS DA LINHA (05/12/2026): desde 01/12 a técnica tem `rodadas` e
       `dificuldade` em coluna própria, e o editor as mostra — mas sem
       condições o motor segue o registro. Coluna preenchida que não bate
       com o motor é a mesma promessa quebrada da prosa. `fonte: 'coluna'`
       distingue; o campo `texto` leva o valor da coluna, no mesmo formato. */
    if (!reg.condicoes) {
      const colRod = t.rodadas == null || t.rodadas === '' ? null : Math.trunc(Number(t.rodadas));
      if (colRod != null && Number.isFinite(colRod) && colRod !== reg.rodadas) {
        avisos.push({ campo: 'rodadas', texto: colRod, motor: reg.rodadas, fonte: 'coluna' });
      }
      const colDif = DIFICULDADE_DA_COLUNA[String(t.dificuldade || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()];
      if (colDif && reg.modo === 'teste' && colDif !== reg.dificuldade) {
        avisos.push({ campo: 'dificuldade', texto: colDif, motor: reg.dificuldade, fonte: 'coluna' });
      }
    }

    if (avisos.length) out.divergente.push({ key: t.key, nome: t.nome, avisos });
    else out.ok.push({ key: t.key, nome: t.nome });
  });
  return out;
}

function resumoAuditoriaTecnicas(r) {
  if (!r) return null;
  return { ok: r.ok.length, divergente: r.divergente.length, fora: r.fora.length,
           total: r.ok.length + r.divergente.length + r.fora.length };
}

// Lookup tolerante: técnica sem entrada devolve null, e o chamador mantém o
// comportamento narrativo de antes da Fase 1. Nunca lança.
/* ── AS TÉCNICAS COM CONDIÇÕES (01/12/2026) ─────────────────────────────
   "Vamos incluir em magia, item, técnica, um campo para dizer a condição e
   valor." (usuário) A técnica que tem `condicoes` no banco ganha uma entrada
   SINTÉTICA, por cima do registro acima: o texto deixa de mandar e as
   condições mandam. Teste no d20 na Dificuldade da técnica; alvo: ela mesma
   quando o Alcance é Pessoal, o inimigo quando alguma condição é negativa,
   os aliados quando todas são positivas; até `alvos` atingidos.
   Quem carrega a tabela `tecnicas` chama registrarCondicoesDeTecnicas
   (a batalha e a ficha). */
const TECNICA_EFEITO_CONDICOES = {};
const DIFICULDADE_TECNICA = { 'médio': 'medio', 'medio': 'medio', 'difícil': 'dificil', 'dificil': 'dificil',
  'muito difícil': 'muito_dificil', 'muito dificil': 'muito_dificil', 'absurdo': 'absurdo' };
function regDeCondicoesDaTecnica(t) {
  // Até 3, com as rodadas da própria técnica (01/12/2026) — condicoesDaTecnica.
  const daTecnica = (typeof window !== 'undefined' && window.condicoesDaTecnica) || null;
  const lista = daTecnica && t ? daTecnica(t) : [];
  if (!lista.length) return null;
  const pessoal = /^pessoal$/i.test(String(t.alcance || '').trim());
  const negativa = lista.some((c) => c.valor < 0);
  const herdado = efeitosHerdadosDoRegistro(t.key, lista);
  return {
    modo: 'teste',
    dificuldade: DIFICULDADE_TECNICA[String(t.dificuldade || '').trim().toLowerCase()] || 'medio',
    alvo: pessoal ? 'self' : (negativa ? 'inimigo' : 'aliados'),
    rodadas: Math.max(...lista.map((c) => c.rodadas)),
    maxAlvos: Math.max(1, Number(t.alvos) || 1),
    efeitos: herdado.efeitos,
    condicoes: lista,
    ...(herdado.icone ? { icone: herdado.icone } : {}),
    ...(herdado.consome_em ? { consome_em: herdado.consome_em } : {}),
  };
}
/* AS CONDIÇÕES SOMAM AO EFEITO DE ASSINATURA (05/12/2026). A entrada
   sintética nascia com `efeitos: []`: a condição SUBSTITUÍA o registro. O
   usuário pôs condições em oito técnicas em 02–03/12 (Aparar defesa +15,
   Esquiva defesa +7, Carga ação −1 no alvo…) e elas perderam o que a condição
   não sabe dizer — Aparar deixou de cortar 75% do dano, a Esquiva de evitar o
   golpe, a Carga e o Ataque Oportuno de furar a energia heroica.
   Agora a entrada herda do registro os efeitos desses tipos, mais o ícone e
   o `consome_em`. Os NUMÉRICOS do registro (mod_*, dano_por_rodada…) não
   são herdados: a condição é a versão do usuário deles, e os dois dobrariam.
   Pelo mesmo motivo o `ataque_extra` não vem quando a condição já dá ação
   (Flechadas Múltiplas: ação +2 É o ataque a mais). */
const TIPOS_HERDADOS_PELA_CONDICAO = ['ignora_eh', 'ignora_armadura', 'dano_pct', 'dano_recebido_pct',
  'ataque_extra', 'alvos_extras', 'evita_golpe', 'sem_atacar', 'sem_tecnicas', 'sem_critico', 'derrubado',
  'usa_defesa_de', 'provocado', 'conduzido', 'preso', 'luta_sem_ver', 'dano_equipamento', 'solta_preso',
  'ao_acertar_ef'];
function efeitosHerdadosDoRegistro(key, condicoes) {
  const base = key ? TECNICA_EFEITO_MAP[key] : null;
  if (!base || !Array.isArray(base.efeitos)) return { efeitos: [] };
  const daAcao = (condicoes || []).some((c) => c.chave === 'acao' && c.valor > 0);
  const efeitos = base.efeitos.filter((ef) => TIPOS_HERDADOS_PELA_CONDICAO.includes(ef.tipo)
    && !(ef.tipo === 'ataque_extra' && daAcao));
  // Sem efeito herdado, o `consome_em` não tem status em que morar.
  return { efeitos, icone: base.icone || null, consome_em: efeitos.length ? (base.consome_em || null) : null };
}
function registrarCondicoesDeTecnicas(linhas) {
  (Array.isArray(linhas) ? linhas : []).forEach((t) => {
    if (!t || !t.key) return;
    const reg = regDeCondicoesDaTecnica(t);
    if (reg) TECNICA_EFEITO_CONDICOES[t.key] = reg;
    else delete TECNICA_EFEITO_CONDICOES[t.key];
  });
}

function tecnicaEfeitoDe(key) {
  if (!key || typeof key !== 'string') return null;
  return TECNICA_EFEITO_CONDICOES[key] || TECNICA_EFEITO_MAP[key] || null;
}

Object.assign(window, { TECNICA_EFEITO_MAP, tecnicaEfeitoDe, registrarCondicoesDeTecnicas, regDeCondicoesDaTecnica,
  TECNICA_FORA_DO_REGISTRO, tecnicaForaDoRegistro,
  auditarTecnicas, resumoAuditoriaTecnicas });
