---
name: Menestrel
description: Plataforma de mesa para Tagmar — couro, ouro e magia, legível de relance no meio da cena.
colors:
  couro-fundo: "#1C150E"
  couro-painel: "#120D06"
  couro-cartao: "#2E2419"
  tinta: "#F1E6CF"
  tinta-2: "#CDBF9F"
  tinta-3: "#A3937A"
  tinta-escura: "#1C1407"
  ouro: "#C9A44E"
  ouro-vivo: "#E6C97A"
  ouro-vivo-fundo: "rgba(201,164,78,0.12)"
  ouro-vivo-aro: "rgba(230,201,122,0.55)"
  cobre: "#B8702E"
  brasa: "#E8836A"
  brasa-fundo: "rgba(162,59,47,0.16)"
  sangue: "#A23B2F"
  magia: "#7D9FEA"
  condicao: "#5E2FA0"
  bronze: "#6B5436"
  regua: "rgba(138,110,64,0.28)"
  regua-forte: "rgba(138,110,64,0.50)"
  chao-celula: "rgba(138,110,64,0.07)"
  couro-pilula: "rgba(138,110,64,0.12)"
  campo-tinta: "#E8DDC6"
  chao-celula-opaco: "#17110A"
typography:
  headline:
    fontFamily: "Spectral SC, Spectral, Georgia, serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.01em"
  page-title:
    fontFamily: "Spectral SC, Spectral, Georgia, serif"
    fontSize: "22px"
    fontWeight: 600
    lineHeight: 1.15
  value-lider:
    fontFamily: "Source Sans 3, Segoe UI, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "lnum, tnum"
  value-lg:
    fontFamily: "Source Sans 3, Segoe UI, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: 1.15
    fontFeature: "lnum, tnum"
  value:
    fontFamily: "Source Sans 3, Segoe UI, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.15
    fontFeature: "lnum, tnum"
  nav-label:
    fontFamily: "Source Sans 3, Segoe UI, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
  body:
    fontFamily: "Source Sans 3, Segoe UI, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    fontFeature: "lnum, tnum"
  body-ui:
    fontFamily: "Source Sans 3, Segoe UI, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    fontFeature: "lnum, tnum"
  small:
    fontFamily: "Source Sans 3, Segoe UI, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
  caption:
    fontFamily: "Source Sans 3, Segoe UI, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
  label:
    fontFamily: "Source Sans 3, Segoe UI, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.08em"
rounded:
  modal: "12px"
  linha: "6px"
  nav: "8px"
  passe: "10px"
  area: "12px"
  pilula: "999px"
spacing:
  xs: "6px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  2xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.ouro}"
    textColor: "{colors.tinta-escura}"
    typography: "{typography.body-ui}"
    rounded: "{rounded.pilula}"
    padding: "0 20px"
    height: "40px"
  button-primary-footer:
    backgroundColor: "{colors.ouro}"
    textColor: "{colors.tinta-escura}"
    typography: "{typography.small}"
    rounded: "{rounded.pilula}"
    padding: "0 20px"
    height: "46px"
  button-primary-disabled:
    backgroundColor: "rgba(138,110,64,0.16)"
    textColor: "{colors.tinta-3}"
    rounded: "{rounded.pilula}"
  button-ghost:
    backgroundColor: "{colors.couro-pilula}"
    textColor: "{colors.tinta}"
    typography: "{typography.body-ui}"
    rounded: "{rounded.pilula}"
    padding: "0 20px"
    height: "40px"
  button-ghost-sm:
    backgroundColor: "{colors.couro-pilula}"
    textColor: "{colors.tinta}"
    typography: "{typography.small}"
    rounded: "{rounded.pilula}"
    padding: "0 14px"
    height: "32px"
  button-danger:
    backgroundColor: "rgba(200,33,44,0.10)"
    textColor: "{colors.tinta}"
    rounded: "{rounded.pilula}"
    padding: "0 20px"
    height: "40px"
  button-icon:
    backgroundColor: "{colors.couro-pilula}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.pilula}"
    size: "40px"
  field:
    backgroundColor: "{colors.couro-pilula}"
    textColor: "{colors.campo-tinta}"
    rounded: "{rounded.pilula}"
    height: "32px"
  quantity-stepper:
    backgroundColor: "{colors.couro-painel}"
    textColor: "{colors.tinta}"
    typography: "{typography.small}"
    rounded: "{rounded.pilula}"
    padding: "0 4px"
    height: "40px"
  cell-label:
    textColor: "{colors.tinta-3}"
    typography: "{typography.label}"
  passe:
    backgroundColor: "{colors.chao-celula}"
    rounded: "{rounded.passe}"
    padding: "12px 16px"
  passe-value:
    textColor: "{colors.tinta}"
    typography: "{typography.value}"
  board-row:
    textColor: "{colors.tinta}"
    typography: "{typography.body-ui}"
    padding: "8px 12px"
    height: "44px"
  board-row-selected:
    backgroundColor: "rgba(201,164,78,0.15)"
    textColor: "{colors.ouro-vivo}"
    rounded: "{rounded.linha}"
  modal:
    backgroundColor: "{colors.couro-painel}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.modal}"
  modal-title:
    textColor: "{colors.tinta}"
    typography: "{typography.headline}"
  passe-value-lider:
    textColor: "{colors.tinta}"
    typography: "{typography.value-lider}"
  action-pill:
    backgroundColor: "rgba(138,110,64,0.13)"
    textColor: "{colors.tinta}"
    typography: "{typography.small}"
    rounded: "{rounded.pilula}"
    padding: "0 16px 0 13px"
    height: "36px"
  action-pill-principal:
    backgroundColor: "{colors.ouro}"
    textColor: "{colors.tinta-escura}"
    rounded: "{rounded.pilula}"
    height: "36px"
  action-pill-disabled:
    backgroundColor: "{colors.chao-celula}"
    textColor: "{colors.tinta-3}"
    rounded: "{rounded.pilula}"
  action-pill-principal-disabled:
    backgroundColor: "rgba(201,164,78,0.07)"
    textColor: "{colors.tinta-3}"
    rounded: "{rounded.pilula}"
  sidebar:
    height: "60px"
    padding: "0 24px"
  context-selector:
    backgroundColor: "{colors.chao-celula}"
    textColor: "{colors.tinta}"
    typography: "{typography.body-ui}"
    rounded: "{rounded.passe}"
    padding: "8px 6px 8px 8px"
    height: "52px"
  context-crest:
    backgroundColor: "{colors.ouro-vivo-fundo}"
    textColor: "{colors.ouro-vivo}"
    rounded: "{rounded.nav}"
    size: "36px"
  nav-item:
    textColor: "{colors.tinta-2}"
    typography: "{typography.nav-label}"
    rounded: "{rounded.nav}"
    padding: "8px 10px"
    height: "40px"
  nav-item-active:
    backgroundColor: "{colors.ouro-vivo-fundo}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.nav}"
  nav-item-child:
    textColor: "{colors.tinta-2}"
    rounded: "{rounded.nav}"
    padding: "6px 10px"
    height: "34px"
  page-header:
    textColor: "{colors.tinta}"
    typography: "{typography.page-title}"
    padding: "0 28px"
    height: "70px"
  scene-pill:
    backgroundColor: "rgba(18,13,6,0.80)"
    textColor: "{colors.tinta}"
    rounded: "{rounded.pilula}"
    padding: "0 16px"
    height: "32px"
  nav-sheet:
    backgroundColor: "{colors.chao-celula-opaco}"
    width: "min(320px, 86vw)"
  bottom-bar-item:
    textColor: "{colors.tinta-3}"
    rounded: "{rounded.nav}"
    height: "56px"
  bottom-bar-item-active:
    backgroundColor: "{colors.ouro-vivo-fundo}"
    textColor: "{colors.ouro-vivo}"
    rounded: "{rounded.nav}"
---

# Design System: Menestrel

## Overview

**Creative North Star: "Quadro de Iniciativa"**

A interface é um documento de viagem medieval com um quadro de partidas. Cada entidade em foco (magia, item, combatente) é um **passe**: uma fileira de células rotuladas, rótulo pequeno em caixa-alta em cima, valor grande em algarismos tabulares embaixo, que mostra a decisão em números antes do clique. Cada lista é um **quadro**: grupos com cabeçalho rotulado e linhas de 44px separadas por réguas finas de bronze, colunas numéricas alinhadas à direita, ordenadas pelo que importa agora.

O chão é couro escuro; a única estrutura é a régua de bronze. Ouro não é decoração: acende só no que está vivo (o escolhido, a ação primária, o foco). Brasa fala só do que mudou ou bloqueia, e diz o porquê na própria linha. Azul marca magia; roxo marca condição. A ambientação medieval vive na paleta e no título em Spectral SC; todo o resto é escrito para ser lido de relance, em notebook, tablet apoiado na mesa ou sessão online, com o jogo correndo.

A paleta couro/ouro/brasa/magia é o ponto de partida da marca (o usuário liberou trocá-la em 22/10/2026); a magia é azul desde 26/10/2026 e o roxo ficou das condições. O sistema recusa a ficha-padrão de painéis escuros com abas e texto dourado em tudo.

**Key Characteristics:**
- Passe (células rotuladas) para a entidade em foco; quadro (linhas com régua) para listas.
- Ouro só para estado vivo; brasa só para mudança ou bloqueio; azul para magia, roxo para condição.
- Spectral SC só em títulos de 18px para cima; corpo, rótulos e números em Source Sans 3.
- Algarismos alinhados e tabulares em toda a interface.
- Estrutura por réguas, não por caixas; nada de card dentro de card.
- Um desenho por pergunta: um botão, um campo, um seletor de quantidade, um modal.
- Janela de item em página única: passe fixo no topo, barra de ações com nome, corpo sem abas.
- Mesa em Sessão: a navegação nasce da mesa ativa (Mestre) ou do personagem ativo (Jogador), com rótulos sempre visíveis e a cena escrita no topo.

## Colors

Couro escuro como chão, tinta de pergaminho em três níveis, e três acentos com papel fixo: ouro (vivo), brasa (mudou/bloqueia), azul (magia). O roxo (#5E2FA0) é das condições.

### Primary
- **Ouro Vivo** (ouro-vivo): o ouro claro do estado vivo — nome e custo da linha escolhida, valor vivo no passe, aro de seleção, contorno de foco, cursor de texto e `accent-color`. Fundo vivo (ouro-vivo-fundo) e aro vivo (ouro-vivo-aro) são as versões translúcidas para preencher e contornar o escolhido.
- **Ouro de Lei** (ouro): o ouro da marca. Início do degradê da ação primária, ícones de controle, preenchimento de botões alternados ligados.
- **Cobre** (cobre): fim do degradê ouro→cobre da ação primária; no legado, também é o `--ember` laranja.

### Secondary
- **Brasa** (brasa): o que mudou ou bloqueia — motivo de bloqueio na linha, valor de alerta no passe, aviso de por que a ação não pode ser feita. Texto legível sobre couro (6.8:1). Fundo de brasa (brasa-fundo) para realçar uma área de alerta.
- **Sangue** (sangue): ação e estado destrutivos (o `--destructive`).

### Tertiary
- **Azul Arcano** (magia, `#7D9FEA`, o azul do Karma clareado para ler sobre couro — desde 26/10/2026): marca magia — tipo e escola da magia na linha, rótulo "Magia" no passe, aba Magia, Karma na batalha. Nunca usado para outra categoria.

### Neutral
- **Couro de Fundo** (couro-fundo): o chão da aplicação.
- **Couro de Painel** (couro-painel): o chão dos modais (sólido — nenhum fundo do sistema é translúcido desde 28/11/2026) e do seletor de quantidade; referência de contraste da tinta.
- **Couro de Cartão** (couro-cartao): superfícies elevadas legadas (card, popover).
- **Tinta** (tinta): texto principal e valores (15:1 sobre o painel).
- **Tinta Segunda** (tinta-2): texto secundário, unidades e complementos de valor (9:1).
- **Tinta Discreta** (tinta-3): rótulos de célula, itens bloqueados, botão primário desativado (5.6:1). É o piso: nada de texto mais apagado que isso.
- **Tinta Escura** (tinta-escura): texto sobre o degradê de ouro.
- **Régua** e **Régua Forte** (regua, regua-forte): as linhas de bronze entre linhas do quadro, entre células e sob o cabeçalho de grupo; a forte contorna o passe e fecha cabeçalhos.
- **Chão de Célula** (chao-celula): o leve tom de bronze dentro do passe.
- **Pílula de Couro** (couro-pilula): fundo de botão secundário, botão de ícone e campo.
- **Couro de Folha** (chao-celula-opaco): o couro opaco do que se abre por cima do console — menu do seletor de contexto, folha do menu e barra inferior no celular.
- **Bronze** (bronze): borda sólida legada (`--border`, `--input`).

### Named Rules
**The Ouro É Vivo Rule.** Ouro claro só no que está vivo agora: escolhido, ação primária, foco. Texto dourado em rótulo, título ou decoração está proibido. Quem não pode agir não acende: o botão primário desativado vira pílula de couro com tinta discreta, nunca ouro a 50%. Na barra de ações, a principal bloqueada guarda o lugar com um aro de ouro tênue (35%) sobre fundo quase apagado (7%) e texto em tinta discreta: marca o lugar, não acende.

**The Brasa Explica Rule.** Brasa só para o que mudou ou bloqueia, e sempre com o motivo escrito na própria linha. Bloqueado continua legível e escolhível; cede a vez em tinta discreta e diz por quê em brasa.

**The Paleta Fixa Rule.** Couro, ouro, brasa e o azul da magia são identidade de marca. Ajuste de tom é permitido para legibilidade; troca de família de cor não.

## Typography

**Display Font:** Spectral SC (com Spectral, Georgia, serif) — desde 23/10/2026, escolhida no estudo de fontes
**Body Font:** Source Sans 3 (com Segoe UI, system-ui, sans-serif) — desde 23/10/2026; saíram Cinzel, Alegreya Sans e Pirata One

**Character:** Spectral SC dá a voz medieval só nos títulos; Source Sans 3, sans humanista de leitura fácil, carrega todo o resto com algarismos tabulares de verdade. O clima fica na voz do título; a leitura fica com a sans.

Carregadas pelo Google Fonts: Spectral SC 500/600/700, Spectral 500/600 e itálico 500; Source Sans 3 400/500/600/700/800 e itálicos 400/500. Escala em tokens `--fs-*` (13 · 14 · 15 · 16 · 17 · 20 · 24 · 32), com rótulo de 12px à parte; o degrau de 32px (`--fs-lider`) é só do número líder do passe do item.

### Hierarchy
- **Headline** (Spectral SC 600, 20px, 1.2, 0.01em): título de janela/modal. O único lugar da janela onde a Spectral SC fala.
- **Título de Página** (Spectral SC 600, 22px, 1.15): o título no cabeçalho do console, sozinho, sem rótulo acima; 20px no celular. A marca "Menestrel" no topo do menu e a inicial da mesa no brasão (18px) são as outras falas da Spectral SC no console.
- **Value Líder** (Source Sans 3 700, 32px, 1, tabular): o número que define o item (dano da arma, defesa da armadura) no passe da janela de item. Mede o próprio conteúdo; cai para 24px no celular. Um por passe.
- **Value Large** (Source Sans 3 700, 24px, 1.15, tabular): valor da célula de identidade no passe (o nome da escolha). Cai para 20px no celular.
- **Value** (Source Sans 3 700, 20px, 1.15, tabular): valor de célula no passe, título de seção. Complemento ("de 360") em 15px 500 tinta segunda.
- **Body** (Source Sans 3 400, 17px): corpo de leitura.
- **Texto de modal** (Source Sans 3 400, 16px, 1.7): todo texto corrido dentro de um modal, à esquerda. Na janela de item a descrição usa 16px, 1.6, tinta segunda, até 68ch.
- **Body UI** (Source Sans 3 400, 16px): texto de interface, linhas do quadro (nome em 700), botões md.
- **Rótulo de Navegação** (Source Sans 3 600, 16px): destinos do menu lateral; filhos de gaveta em 15px 500; barra inferior do celular em 12px 700, sem caixa-alta.
- **Small** (15px): tabelas, botões sm e de rodapé, rótulo do seletor de quantidade, motivos de bloqueio centrais.
- **Caption** (14px / 13px): tipo da linha, aviso de bloqueio e de treino sob o nome; legendas e contadores.
- **Label** (Source Sans 3 700, 12px, 0.08em, CAIXA-ALTA, tinta discreta): rótulo de célula e cabeçalho de coluna/grupo — o "GATE" do cartão de embarque.

### Named Rules
**The Spectral SC Acima de 18 Rule.** Spectral SC só em títulos de 18px para cima. Abaixo disso, o que era Spectral SC vira rótulo em caixa-alta espaçada na Source Sans 3. Número nunca em Spectral SC.

**The Algarismo Tabular Rule.** Toda a interface `.menestrel-ui` usa algarismos alinhados e tabulares (`lining-nums tabular-nums`); colunas numéricas alinham à direita e não quebram linha. A raiz também declara `font-feature-settings: "lnum" 1`, para que o algarismo alinhado vença regras legadas que pedem só `tabular-nums`.

**The Texto à Esquerda Rule.** Texto corrido em modal é alinhado à esquerda com `text-wrap: pretty`, nunca justificado: sem hifenização confiável, o justificado abre rios entre as palavras.

**The Rótulo Discreto Rule.** Rótulo de célula nunca em Spectral SC e nunca em ouro. A exceção é semântica: o rótulo de uma magia veste o azul arcano.

## Layout

Modal é a unidade de trabalho. Desde 05/12/2026 as larguras saem de três tokens — `--janela-p` 440px (confirmar, escolher, rolar: `sm`), `--janela-m` 680px (detalhe e formulário curto: janela de item, janela de ação) e `--janela-g` 980px (editor e detalhe com abas: `lg` e `full`) — mais a tela cheia de toda janela com trilho. Ainda fora dos tokens: `md` 500px, o detalhe de catálogo em 728px (a grade de 13 casas), os editores de técnica e magia (1140–1240px) e as janelas de leitura em 800px. Backdrop com respiro maior no topo (60px) do que nos lados (20px). Cabeçalho e rodapé com 20px de respiro; corpo com 20px × 24px.

Ritmo: 6px entre rótulo e valor na célula; 8px × 12px de padding na linha do quadro; 12px × 16px na célula do passe; 16px entre colunas; 18px entre grupos do quadro; 22px entre o passe e o quadro; 10px entre botões do rodapé.

Passe: grade em coluna única — a primeira célula (identidade) estica, as numéricas medem o próprio conteúdo. Quadro: grade com nome flexível e colunas numéricas de largura fixa compartilhadas entre cabeçalho e linhas, para alinhar. Lista longa rola dentro do quadro (até metade da tela), não o modal.

Janela de item: modal de 680px em três faixas — topo fixo (o passe, 18px × 20px), barra de ações (14px × 20px, régua embaixo) e corpo que rola. Descrição, Características e Magia seguem na mesma página, 22px entre seções; Características em uma coluna só, como linhas de quadro (9px de respiro vertical, régua fina). No passe do item as células alinham pelo topo, para os rótulos ficarem na mesma linha: a célula de texto estica (o dobro), o número líder mede o próprio conteúdo com 28px de folga à direita, as demais dividem o resto. Passe só de números divide a largura por igual.

Responsivo (≤560px): o backdrop vira 16px simétrico, o corpo 16px × 18px; no passe a identidade ocupa a primeira faixa inteira e os números dividem a segunda em partes iguais; colunas do quadro encolhem; o rodapé empilha com a ação primária em cima e os botões em largura total. No passe do item, as células quebram em fileiras separadas por fio de 1px (a régua é o vão), a última de cada fileira estica; só uma célula de texto inicial ocupa a faixa inteira; valores em 16px, líder em 24px.

**Console (Mesa em Sessão) — menu no topo desde 28/11/2026.** No computador (769px para cima) o menu é uma faixa sólida de 60px fixa no alto (`--barra-h`, fundo `--pg-fundo`, régua forte embaixo): a marca, o seletor da mesa (ou do personagem), os destinos com ícone e nome e, à direita, a busca, o sino e a conta. A faixa e o conteúdo usam a mesma coluna, `--mc-coluna` = min(1680px, 100% − 48px), igual em todas as páginas. Exceções: a Ficha (todas as abas, `.fp-ficha`) e o Estoque do Mestre mantêm a coluna antiga (1060px, ou 1440px de 1600px para cima). Abaixo de 1280px os últimos destinos vão para o "Mais" da própria faixa (`.mc-mais-topo`), nunca para só ícones. Regras e motivo no bloco "O MENU NO TOPO" de `src/index.css`. Toda página é um cartão sólido no padrão da Ficha: trilho dentro do cartão, réguas de borda a borda (`--pg-regua`, `--pg-vao`), cartões do corpo em `--pg-cartao-fundo` com `--pg-cartao-raio` (10px), título de cartão `.fp-col-tit`.

Responsivo do console: até 768px o menu vira folha sobreposta, o topo cai para 56px, a cena quebra em até duas linhas centradas logo abaixo e o conteúdo desce pela mesma `--cdj-h`; a barra inferior fixa (56px de alvo, com a área segura do aparelho) reserva 76px no pé, e o conteúdo mede 100% − 24px.

## Elevation & Depth

Sistema plano em camadas tonais. Profundidade vem do couro mais escuro do painel sobre o fundo desfocado, e das réguas — não de sombras. A única sombra estrutural é a do modal sobre o backdrop (véu sólido `--veu-janela`: couro a 88%, sem desfoque, desde 05/12/2026 — o mesmo para janela, calendário, busca e dado); o painel flutuante de seleção tem a sua versão menor. Botões não sobem com sombra; o clique afunda 1px.

### Shadow Vocabulary
- **Modal** (`box-shadow: 0 30px 80px -24px rgba(8,6,2,0.82)`): painel de modal sobre o backdrop.
- **Painel flutuante** (`box-shadow: 0 20px 50px -16px rgba(8,6,2,0.85)`): lista aberta de seleção.
- **Menu do seletor** (`box-shadow: 0 14px 36px rgba(0,0,0,0.55)`): menu aberto do seletor de contexto, sobre o menu lateral.
- **Folha do menu** (`box-shadow: 12px 0 40px rgba(0,0,0,0.5)`): o menu lateral aberto como folha no celular, sobre véu escuro a 62%.

### Named Rules
**The Régua, Não Caixa Rule.** Estrutura é régua de bronze de 1px, não caixa. Nada de card dentro de card; o passe é o único contorno dentro do corpo de um modal.

**The Sem Brilho Rule.** Seleção e foco são aro e preenchimento, nunca glow.

## Shapes

Dois idiomas de forma. Superfícies de leitura são retângulos de canto suave: modal 12px, linha escolhida 6px, passe 10px, área de texto 12px. Tudo que se aperta é pílula (999px): botões, campos, seletor de quantidade; os botões − e + do seletor são círculos. Bordas são sempre 1px de bronze translúcido.

## Components

### Buttons
Um único sistema de botões no console inteiro: quatro variantes, dois tamanhos.
- **Shape:** pílula (999px), Source Sans 3 600.
- **Tamanhos:** md 40px (padding 0 20px, 16px), sm 32px (0 14px, 15px); no rodapé de modal e no wizard, 46px (15px). Ícone-só é quadrado (40px / 32px), ícone interno 16px.
- **Primary:** degradê 135° de ouro para cobre (`#C9A44E → #B8702E`), texto tinta escura. Hover clareia o degradê (`#D4B060 → #C47E3C`) com brilho 1.06.
- **Primary desativado:** pílula de couro (bronze a 16%), texto tinta discreta, opacidade cheia — não acende.
- **Ghost:** pílula de couro (bronze a 12%), texto tinta; hover sobe para 20% e o texto vira ouro claro.
- **Danger:** vermelho a 10% (hover 18%); combinável com ícone-só.
- **Toggle ligado** (`data-on="true"`): preenchimento de ouro com tinta escura — estado vivo.
- **Focus:** contorno de 2px em ouro a 65%, afastado 2px. **Active:** afunda 1px.

### Inputs / Fields
**Campo Único.** Uma pele só para todo campo de texto.
- **Style:** pílula de couro (bronze a 12%), sem borda visível (1px transparente reservado para não mudar a altura), tinta de campo, placeholder `#9C8F73`, **40px de altura** (`--campo-h`) — texto, número, data, lista suspensa (SelectPill, MenestrelSelect, select nativo) e seletor de quantidade, também no painel de ação da batalha; área de texto com 12px de canto. Até 19/11/2026 eram três alturas (32, 40 e 46px).
- **Ao lado de um campo:** o botão que mora na mesma linha (enviar imagem) mede a altura do campo.
- **Hover:** fundo sobe para bronze a 20%.
- **Focus:** a borda reservada acende em ouro a 55%.
- **Select nativo:** mesma pele com seta de ouro desenhada.

### Seletor de Quantidade (QuantidadeStepper)
O único seletor de quantidade do sistema. Pílula de 40px em couro de painel com aro de bronze a 35% e desfoque; botões − e + em círculos de 30px nas pontas, ícones em ouro claro, hover com ouro a 16%; valor central em 15px tabular, tinta. O complemento "de N" usa a mesma fonte e cor do número.

### Modal (ModalShell)
Toda janela usa o mesmo esqueleto: cabeçalho (título em Spectral SC à esquerda, fechar à direita) / corpo com rolagem própria / rodapé. Painel sólido (`rgb(var(--chao-rgb))`), aro de régua forte, canto 12px, entrada com subida curta de 6px em 180ms. Réguas de bronze separam cabeçalho e rodapé do corpo. Ao abrir, o foco entra na janela (no `autoFocus`, senão no primeiro campo ou botão do corpo, senão no painel), Tab circula dentro da janela da frente e, ao fechar, o foco volta para quem abriu (`useFocoDaJanela`, 01-core). O nome acessível é o título (`aria-labelledby`); título sem texto pede a prop `rotulo`.

### Rodapé de confirmação
Botões de confirmação vivem no rodapé do modal: Cancelar/Fechar à esquerda (ghost), ação primária à direita. No celular, empilha em largura total com a primária em cima.

**Usar direto no rodapé.** O consumível se usa pelo rodapé, sem aba Usar e sem card do alvo (o alvo é sempre o próprio personagem): seletor de quantidade no centro, Usar (primário) à direita.

### Passe (signature)
O cartão de embarque da entidade em foco. Fileira de células separadas por réguas verticais, dentro de um contorno de régua forte de 10px sobre chão de célula. Cada célula: rótulo em cima, valor grande embaixo. Valor vivo em ouro claro, valor de alerta em brasa, valor vazio em tinta discreta itálica. Quando a escolha muda, o valor novo assenta deslizando 5px de baixo (opacidade 0.4 → 1, 220ms, `cubic-bezier(.16,1,.3,1)`); desligado com movimento reduzido. É o único momento animado do passe.

**Passe do item.** Os números que se consultam no meio da cena saem de Características e sobem para um passe fixo no topo da janela. Ordem: primeiro a célula de texto (onde está, preço, vendedor, magia do pergaminho), depois o número que define o item (dano, defesa) em 32px, depois os demais (grupo, absorção, resistência, armazena, ocupa). Quando Ocupa seria a única célula, não há passe e Ocupa volta para Características.

**The Passe Não Se Repete Rule.** Valor que está no passe não aparece de novo em Características.

### Quadro (signature)
O painel de partidas. Grupos com cabeçalho rotulado (rótulo + contagem, cabeçalhos de coluna à direita) sobre régua forte; linhas de 44px mínimos separadas por régua fina, nome em 700 à esquerda com tipo ao lado na mesma linha, avisos numa segunda linha só quando existem. Hover: bronze a 10%. **Escolhida:** preenchimento de ouro a 15% e aro interno de 1px em ouro vivo, canto 6px; nome e valor-chave viram ouro claro. **Foco:** contorno de 2px em ouro vivo, interno. Seleção é um grupo de rádio com tabindex móvel e setas do teclado.

### Barra de Ações (signature)
"Barra com nome": as ações do item como pílulas de ícone + nome (36px, Source Sans 3 700 15px, ícone 17px em tinta segunda) numa faixa entre o passe e o corpo, com régua embaixo. Ghost em bronze a 13% (hover 24%). A principal (equipar, vestir, estudar/aprender, montar) usa o degradê ouro→cobre do botão primário e vem primeiro; Descartar vem por último. Aberta (etapa em curso): fundo vivo, aro vivo, texto ouro claro. Destrutiva fala em brasa só no hover ou armada (fundo de brasa, aro de brasa a 55%). Desativada: bronze a 7%, tinta discreta. Foco: contorno de 2px em ouro vivo, afastado 2px.
- **Principal bloqueada:** continua no primeiro lugar, apagada com aro de ouro tênue; o motivo fica sempre escrito embaixo da faixa, em brasa (14px, nome da ação em negrito).
- **Secundária bloqueada:** leva um marcador de informação (14px) ao lado do nome; o motivo aparece embaixo da faixa, em tinta segunda, ao tocar, passar o mouse ou focar, e fica fixo depois do toque até novo toque.

**The Principal Primeiro Rule.** A ação principal é escolhida pelo que o item existe para fazer, não pelo estado: vem primeiro e nunca troca de lugar. Bloqueada, apaga e diz o porquê; a barra não se reordena.

### Janela de Item (passe + página única)
Inventário, loja, anúncio e catálogo de itens usam o mesmo esqueleto: título com ícone, passe do item, barra de ações, corpo único. Títulos de seção do corpo (Descrição, Características, Magia) são rótulos de 12px em tinta discreta. Linhas de Características: rótulo 15px tinta segunda à esquerda, valor 15px 700 tinta à direita. Valor em prosa (efeitos, itens do ritual) vira rótulo em cima e texto à esquerda, 16px 400. A magia do item é seção da página, sem caixa. Janelas de catálogo de magia e técnica mantêm abas; no bestiário, os ícones de edição do Mestre seguem ao lado do X por enquanto.

### Navigation (Mesa em Sessão)
No computador é a faixa do topo descrita em Layout (desde 28/11/2026); a ordem dos itens é a mesma da antiga coluna, da esquerda para a direita. No celular é a folha descrita abaixo, com a ordem de cima para baixo: marca, seletor de contexto, grupo Mesa, régua, Livro de Regras, conta. Os detalhes de cada peça:
- **Seletor de contexto:** botão de 52px mínimos no topo, contorno de régua forte, canto 10px, chão de célula (hover: bronze a 15%). À esquerda o brasão de 36px (canto 8px, fundo vivo): Mestre vê a inicial da mesa ativa em Spectral SC 18px ouro vivo; Jogador vê a foto do personagem ativo, ou a inicial. O nome aparece inteiro em até duas linhas (16px 700), nunca cortado na primeira. Abre um menu em couro de folha (régua forte, canto 10px): Mestre — as mesas (a atual com check), régua, "Todas as mesas", "Sair da mesa"; Jogador — "Abrir ficha", "Trocar de personagem".
- **Destino:** ícone de 19px + rótulo, 40px de alvo, canto 8px, tinta segunda com ícone em tinta discreta. Hover: bronze a 12%, texto em tinta. **Ativo:** fundo vivo, texto em tinta, ícone em ouro vivo — sem faixa lateral. Foco: contorno de 2px em ouro vivo, interno.
- **Gaveta (grupo Mesa):** Diário e Itens da Campanha abrem no próprio menu; a seta gira 180°, os filhos entram recuados 31px, sem ícone, 34px de alvo, 15px 500. Gaveta fechada que contém a página atual acende como ativa; navegar para um filho abre a gaveta sozinha.
- **Livro de Regras:** abaixo da régua, o rótulo "Livro de Regras" (rótulo de célula) e os itens Criaturas, Itens, Magias, Técnicas, Habilidades. Clicar no item abre a lista inteira; a seta de 32px à direita abre o painel de filtros ao lado (NavMenuPainel) e fica com fundo vivo e ícone em ouro enquanto ele está aberto.
- **Conta:** botão no pé, sobre régua; avatar redondo de 32px, nome 15px 700, papel (Mestre/Jogador) 13px em tinta discreta; abre o menu da conta.
- **Cabeçalho de página:** faixa de 70px com só o título em Spectral SC; no celular ganha à esquerda o botão que abre o menu.
- **Celular (≤768px):** o menu vira folha de min(320px, 86vw) em couro de folha que desliza da esquerda (240ms, `cubic-bezier(.16,1,.3,1)`) sobre véu a 62%, com X para fechar. A barra inferior traz os quatro primeiros destinos do grupo Mesa (gaveta vale pelo primeiro filho; o Diário fica no "Mais") e "Mais", que abre a folha. Item: 56px, ícone 22px, rótulo 12px 700 em tinta discreta; ativo em ouro vivo sobre fundo vivo.

**Compêndio e Ambientação no Ctrl+K (23/12/2026).** Os dois (e o Diário do Jogador) não têm botão nem página: a busca é o único caminho, com um rótulo por grupo e o "Novo …" (+ em ouro) como primeira linha de cada tipo. Vale sobre o que esta seção ainda diz de Diário e Livro de Regras no menu.

**The Mesa Primeiro Rule.** A navegação nasce da mesa ativa (Mestre: Cena, Batalha, Personagens, Diário, Loja, Jogadores) ou do personagem ativo (Jogador: Ficha, Inventário, Loja, Diário, Mesa). Abaixo da régua, o Livro de Regras; a conta no pé. Itens da Campanha moram na Loja da mesa. Trocar e sair da mesa acontecem só no seletor de contexto.

**The Rótulo Sempre Rule.** No desktop todo destino mostra ícone e rótulo; nome em tooltip não conta como rótulo. O trilho de 64px só de ícones (decisão de 12/09/2026) foi substituído pelo menu de 232px com rótulos por escolha do usuário em 22/10/2026, e este pela faixa do topo, também com rótulos, em 28/11/2026.

**The Título Sozinho Rule.** O cabeçalho de página tem só o título em Spectral SC. Nada de rótulo em caixa-alta acima dele: o seletor de contexto já diz em que mesa ou personagem se está.

### Faixa da Cena (signature)
A cena da mesa à direita da faixa do topo: pílulas de 32px em couro sólido, 15px 600, ícone em ouro: data · local · hora · clima. A hora vem escrita ("15h") ao lado do sol ou da lua; cada trilha do clima traz a palavra ao lado do ícone, que veste a cor do próprio degrau. Para o Mestre as pílulas são editáveis (hover acende o texto em ouro por cima do véu; o clique afunda 1px). A faixa publica a altura real em `--cdj-h` para o cabeçalho e o conteúdo se ajustarem quando ela quebra em linhas.

**The Cena Por Extenso Rule.** Hora e clima se escrevem em palavras ao lado do ícone (usuário, 22/10/2026, revertendo a escolha de só ícone de 20/09/2026). A cena se lê de relance, sem passar o mouse.

### Marca: Selo de Cera
A imagem do selo de cera vermelha com o M (`SeloMenestrel`, 01-core/helpers.jsx; arquivos em `public/marca/selo.webp` e `selo-128.png`, da `img/logo.png` do usuário, 01/12/2026). Ao lado, "Menestrel" em Spectral SC 600. Aparece no login, no topo do menu, na tela de carregamento (200px, respirando; 104px compacto), na aba do navegador e nos ícones do app. Substituiu o selo SVG de 22/10/2026.

### Entrada (login e primeira entrada)
Duas partes: à esquerda a cena (shader, selo, a frase do produto em Spectral SC 600 clamp(30–52px) com no máximo 17ch, e "Feito para Tagmar · Mestres e Jogadores" em 16px 500); à direita o painel opaco (couro #17110A, régua forte à esquerda, 36% da largura, mínimo 420px) com o miolo de 380px centralizado na altura. Título do painel em Spectral SC 30px; botão do Google branco no padrão da marca dele (50px, raio 8). Idioma PT/EN no rodapé do painel, o ativo em ouro vivo sobre fundo vivo. Até 860px a cena sobe (42vh) e o painel vem embaixo.

A primeira entrada usa a mesma moldura e pergunta só o papel: "Vou mestrar" / "Vou jogar", dois botões de linha com ícone em ouro num círculo de 46px, título Spectral SC 20px e uma frase em 15px. A escolha grava perfil_tipo e plano_escolhido_em; o plano gratuito entra sozinho. "Entrar com outra conta" no rodapé é a saída.

**The Sem Rótulo Acima Rule.** Nenhum título de entrada leva rótulo em caixa-alta ou texto em degradê acima dele; a frase do produto e o título carregam o próprio peso.

### A Primeira Mesa (estado vazio)
Mestre sem mesa nenhuma: Cena, Batalha, Loja e Jogadores mostram o selo (56px), "Sua primeira mesa" em Spectral SC 26px, uma frase de 46ch em tinta secundária e o botão primário "Criar mesa". Criada a mesa por ali, o console entra nela sozinho.

### Calendário (CampoData e FantasyDatePicker)
Um campo na pele dos campos vizinhos (--campo-*) que abre o mesmo quadro: couro opaco de 328px, raio 12, régua forte. Cabeçalho com o mês (Source Sans 3 700, clique vira a grade de meses), o ano editável e as setas; semana em rótulo de célula sobre régua; dias de 36px, escolhido em ouro cheio com tinta escura, hoje com aro de ouro. Rodapé com a data por extenso. A data real se digita (dd/mm/aaaa, barras automáticas) e tem Hoje e Limpar; a do mundo mostra a semana do mundo e marca feriados com um ponto, o nome no rodapé ao passar ou focar. Teclado: setas (viram o mês na borda), PageUp/PageDown, Home/End, Esc fecha só o calendário. Navegar não muda o valor; só escolher um dia muda.

### As Cartas da Regra (Guia de criação, 11/11/2026)
Página de leitura no padrão da Ficha: cartão sólido da página (`--pg-fundo`), o trilho dos capítulos DENTRO dele (pílulas do Livro de Regras, régua de borda a borda embaixo), o corpo e o pé (`.pg-rodape`: Anterior · capítulo · carta N de M · Próxima) com a régua em cima. Sem barra vertical na página. Treze capítulos não cabem com nome: só o atual mostra o nome, os outros o ícone, com o nome no balão do sistema (`useTooltip`, abrindo para baixo), nunca o `title` do navegador. O trilho centraliza quando cabe e alinha à esquerda quando rola (`justify-content: safe center`).

**A carta:** chão opaco (`--pg-trilho-fundo`), canto `--pg-cartao-raio`, borda `--regua-forte`. À esquerda a arte vertical da carta (`imagem`, cobrindo a coluna; sem ela, o ícone do capítulo guarda o lugar); no celular a arte vira faixa no alto. À direita o texto: título de cartão da Ficha (`.fp-col-tit`), a regra numa frase em 21px, o passe com o número que importa (`--fs-lider` em ouro na primeira célula) e, depois de uma régua, o porquê com as tabelas no quadro do sistema. O texto rola por dentro e esmaece a borda de baixo enquanto há mais. As miniaturas do capítulo ficam embaixo; o aceso é ouro misturado ao fundo, opaco. Teclado: ← e →.

**The Uma Regra Por Carta Rule.** Cada carta diz uma regra numa frase e um número; o porquê vem logo abaixo, na mesma carta. Sem virar e sem esconder a explicação atrás de um botão.

### Busca no Livro de Regras (Ctrl+K)
Campo "Buscar no livro" logo abaixo do rótulo Livro de Regras (36px, régua, tecla Ctrl K à direita) e o atalho Ctrl+K/⌘K em qualquer tela. Abre no alto da tela (14vh) sobre véu a 66%: couro opaco de até 620px, raio 14, campo de 58px com lupa em ouro, resultados em linhas de 44px separadas por régua: ícone do tipo, nome 16px 600 e o tipo em rótulo de célula à direita; a linha ativa em fundo vivo com ícone em ouro. Ordem: começo do nome, depois começo de palavra, depois o resto; sem acento. O Jogador só acha o que o personagem conhece. Escolher leva à lista inteira (sem a folha do submenu) com a janela da entrada aberta.

**The Título Sozinho Rule (listas).** Dentro das listas o quadro não repete o nome da página: o cabeçalho do quadro traz só a busca (à esquerda, até 440px) e as ferramentas e o + à direita. O título fica só para leitor de tela.

### Barra de Ações da Ficha
Os botões que flutuavam nas bordas (D20, D10, Habilidades, Magias, Itens, Amigos) viram uma barra em pílula acima da ficha: couro opaco, régua forte, sticky a 8px do topo do conteúdo. Cada botão tem ícone em ouro e rótulo 15px 700; grupos separados por régua (dados · atalhos · amigos). Os retratos dos amigos (30px) seguem ao lado do Amigos e continuam sendo onde se solta o item arrastado. Painéis abrem logo abaixo do botão; no celular a barra rola na horizontal e o painel sobe do rodapé.

### Inventário: Janela em Duas Partes
Desde 23/12/2026 o Inventário é uma janela por cima da ficha, não uma página (07-inventario/inventario-janela.jsx): computador até 1640 × 1100, tablet 720 de largura (até 899px) e celular na tela toda (até 768px), sempre na altura que a tela der. O Peso fica no rodapé.
**Guardados sem barra de rolagem.** `ajustarJanela` escolhe a maior casa (44 a 104px) que cabe no espaço, encaixa os recipientes para encher as fileiras e fecha a janela na largura da grade, sem sobra à direita; só rola se nem no mínimo couber. O Em uso é um item por linha, com pintura de 56px (46px no tablet), e rola. No celular, que é lista, rola.
**Em uso** (esquerda): o que está no corpo, em linhas com pintura, das mãos aos pés. **Guardados** (direita): uma seção por recipiente (o que está dentro de outro vem logo depois dele), com o nome, casas usadas/total e as casas do porte dele; Animais, Imóveis, Transportes e Instrumentos são seções ali mesmo, sem aba, e só aparecem quando há item. Arrastar de um recipiente para outro guarda lá; o que vai receber ganha contorno em ouro. No celular são duas abas, Em uso e Guardados, em linhas com pintura de 46px. Clicar abre a janela do item por cima. Substitui a grade única de 70 casas com os blocos ao lado (30/10 e 06/12/2026).

**Recipiente** (seção Conteúdo da janela do item): título à esquerda e medidor de ocupação à direita na mesma linha (barra de 72px, musgo; azul para líquidos; ouro quando cheio; `usado/capacidade` em algarismos). Embaixo, a grade do baú com casas de 50px, só completando a última fileira (as colunas são medidas pela largura). Vazio também aparece: um aviso em caixa tracejada ("Vazio." e, fora da ficha, como guardar).

### Loja: Vitrine em Janela
Desde 23/12/2026 a Loja do personagem é uma janela por cima da ficha, no padrão do Inventário (07-inventario/loja.jsx): computador até 1640 × 1100, tablet 720 de largura (até 899px) e celular na tela toda (até 768px). O Peso fica no rodapé.
**Vitrine:** cada item é pintura grande, nome (até três linhas) e preço, sem moldura; gratuito não mostra preço, e o preço que a bolsa não alcança fica em brasa. O estoque do mercador vem primeiro; os anúncios dos aventureiros depois, com a etiqueta no canto. `ajustarVitrine` escolhe quantos por fileira e o tamanho da pintura (56 a 180px) para caber sem rolar; quando não cabe, rola com pinturas de 112px. No celular são linhas: pintura de 46px, nome e preço à direita. Clicar abre a janela de compra por cima. Loja fechada (o Mestre editando) ou sem itens: a frase no meio da janela.

**A Loja do Mestre** (23/12/2026, 06-historias/estoque-mestre.jsx) é janela dos mesmos tamanhos, aberta por cima do mapa pelo botão Loja da cidade. Cabeçalho: a cidade e a busca (na loja e no catálogo). No computador, fileiras de dez casas com pintura (48 a 132px), quantidade no canto, nome e preço, sem rolar enquanto couber, no mínimo quatro fileiras; a língueta à esquerda abre e fecha cada uma. À direita, sempre à vista, Aberta (Sim | Não) e Propostas, e embaixo o item escolhido; as ações do item seguem no leque. Tablet e celular: uma seção por fileira (cinco por linha; em linhas no celular), Aberta e Propostas no rodapé e o item numa janela por cima. Propostas ocupa a mesma janela, com "Voltar à loja".

### Resumo da Ficha: Tubos e Medalhões
Aprovado em 23/10/2026. **Energia** (esquerda): Física, Heroica e Karma são tubos de alquimista — vidro antigo esverdeado, três aros de ferro com rebite nos quartos (a graduação), remate forjado em cima e taça de três pés embaixo. O número no alto é só o valor; embaixo, só o nome curto, sem ícone. Cores: Física #A3291A, Heroica #4E9A3E, Karma #3558B0. A Física vai até −15 (morte): abaixo de zero o líquido vira vermelho-sangue-seco (#4E0F09) e enche rumo ao −15; o número fica avermelhado. **Condições** (direita): medalhões de 86px — a pintura no meio (por ora o ícone) e, em volta, um tubo de vidro curvado com líquido roxo (#5E2FA0, claro no meio) até a porcentagem, aros de ferro em 25/50/75% e remate no alto. Sem texto: nome e porcentagem no tooltip; condição em zero recua (dessaturada). Todo líquido borbulha (bolhas sobem nos tubos e correm no anel), a superfície balança e um furta-cor oleoso escorre por cima; tudo para com prefers-reduced-motion. **Experiência**: faixa simples no pé do cartão (rótulo, barra fina dourada, XP, estágio). Títulos das colunas (Energia, Condições) no título de cartão da Ficha (`.fp-col-tit`, Spectral SC); a Pirata One saiu em 23/10/2026.

### Preço por Extenso
O valor se grava em latão (1 ouro = 10 prata = 100 cobre = 1000 latão), mas se mostra nas moedas maiores, por extenso: 12000 → "12 moedas de ouro"; 5234 → "5 moedas de ouro, 2 de prata, 3 de cobre e 4 de latão" (precoPorExtenso, 01-core). Vale para a linha Valor das janelas de item, a coluna Valor da gestão da loja e as mensagens de custo. Onde o Mestre digita o valor, a ajuda embaixo do campo mostra a conversão ao vivo ("= 12 moedas de ouro"); o rótulo continua só "Valor", sem "latão". Na vitrine e na bolsa seguem as pílulas de moeda.

### Arte dos Slots de Equipamento
Pinturas no estilo de ícone de inventário de RPG (pincelada visível, luz quente vinda de cima à esquerda, fundo marrom quase preto #17110A que se funde ao couro), uma peça sozinha em três quartos, sem texto ou moldura. Peças em par aparecem como uma peça só. Três versões por peça: leve, médio e pesado pelo tipo de armadura; simples, ornado e nobre para joias e roupas, pelo valor. Arquivos em public/equip/ (WebP 320px); a casa vazia mostra a versão do meio esmaecida. Progresso em .impeccable/arte-equipamentos.md.

### Ícones
Só Tabler Icons (webfont oficial, no `index.html`), todos em contorno, escritos `ti ti-nome` (23/12/2026; as versões preenchidas saíram). As pinturas de itens, condições, energias e criaturas continuam. Conferir se o nome existe no Tabler antes de usar: nome inexistente sai vazio.

### Trilho no topo da janela
A barra de abas no topo do corpo (editores, Compêndio, Editar história, Estudar, Dar item) gruda no topo, rente à régua do cabeçalho, com 14px acima e abaixo da pílula, uma régua de bronze de ponta a ponta embaixo e 20px até o primeiro campo.

### Tooltip
Uma pele só: `.mn-tip` (fundo do painel, aro de bronze a 35%, canto 6px, seta com contorno), aberto por `propsTip`/`Tooltip`, nunca pelo `title` nativo. Título do balão em tinta, negrito — não em ouro.

### Foco, clique e rolagem
- **Foco por teclado:** todo botão, link e elemento focável tem o contorno de 2px em ouro a 65%, afastado 2px (base com força zero; o componente pode ter o seu).
- **Clique:** todo botão afunda 1px (`translate`), menos o tabuleiro.
- **Barra de rolagem:** uma só — fina, trilho transparente, polegar na régua forte (`scrollbar-width`/`scrollbar-color`).

### Janelas: consulta e uso (09/12/2026)
Um padrão só para Compêndio, Ambientação, ficha, inventário, loja, Mestre e Jogador.
- **Janela de consulta:** moldura de 680×600 (`.modal-item-padrao`), corpo que rola, sem abas e sem páginas. Topo: nome e ícones (editar, olho) ao lado do X. Corpo: Descrição, depois Características em UMA coluna (rótulo à esquerda, valor à direita), depois as seções com título, também em uma coluna. O que é do contexto (Total, Nível, Quantidade, Preço, Estoque) entra como primeiras linhas das Características. Um corpo só por tipo: a criatura é igual no Compêndio, na Ambientação e no Mapa, com a tabela de dano completa (L/M/P e 25–100%).
- **Janela de uso:** a mesma, mais o rodapé: secundária à esquerda (Evoluir, Cancelar, Retirar), principal à direita (Rolar, Evocar, Usar, Comprar), quantidade no centro.
- **Listas de fora:** só nome e grupo.
- **Mestre e Jogador:** a mesma janela; muda só o que está revelado e os ícones.
- **Ambientação:** reino, cidade, local e pessoa com a imagem no alto, de ponta a ponta (`.diario-det-arte`).

### Quadro em tabela (05/12/2026)
As listas do Compêndio usam `QuadroTabela` (`src/01-core/quadro-tabela.jsx`): filtros de grupo com contagem no lugar das páginas, colunas próprias de cada grupo, nome inteiro, números à direita, ordenar pelo cabeçalho, réguas sem caixa, linha escolhida em ouro; abaixo de 900px vira lista. A Ambientação usa `QuadroIndice` (`src/01-core/quadro-indice.jsx`): o título do grupo uma vez, com contagem, e o dado ao lado do nome. Na ficha, par rótulo–valor sem caixa, ocupando a largura.

### Fundo sólido (28/11/2026)
Nenhum fundo do sistema é translúcido: janela, painel e faixa de trilho usam cor sólida (`rgb(var(--chao-rgb))`, `--pg-fundo`). O véu atrás da janela é `--veu-janela` (couro a 88%, sem desfoque). O trilho de abas de uma janela mora na prop `trilho` do ModalShell, para a régua ir de borda a borda.

### Pendências conhecidas (não são regras)
- Auditoria de 09/12/2026 (`docs/auditoria-design-2026-12-09.md`): fundos translúcidos e brilhos antigos ainda no CSS, apelidos legados de cor (`--gold`, `--parchment*`), pontos de quebra demais. A tabela de andamento fica no documento.
- O corpo da janela de criatura ainda não foi revisto: segue com texto justificado e o desenho antigo até a etapa do bestiário.
- Há cores legadas sem token espalhadas por `src/index.css` (o detector aponta perto de 1160 achados de cor fora do sistema, quase todos anteriores ao Quadro de Iniciativa). Não servem de referência para tela nova.
- A Política de Privacidade ainda não existe; o aviso do login fica sem link até ela existir.
- A pílula dourada "Novo personagem" deve sumir com a ficha aberta; o código indica que some, falta a confirmação na tela.

## Do's and Don'ts

### Do:
- **Do** mostrar a entidade em foco como passe: células com rótulo de 12px em caixa-alta espaçada e valor de 20–24px tabular.
- **Do** montar listas como quadro: linhas de 44px, régua de bronze entre elas, colunas numéricas de largura fixa alinhadas à direita.
- **Do** marcar a linha escolhida com preenchimento de ouro a 15% e aro interno de 1px em ouro vivo.
- **Do** escrever o motivo do bloqueio na própria linha, em brasa, antes do clique.
- **Do** colocar os botões de confirmação no rodapé do modal: Cancelar à esquerda, primária à direita; empilhados no celular.
- **Do** usar o QuantidadeStepper para toda escolha de quantidade, o Campo Único para todo campo e o sistema de botões para todo botão.
- **Do** usar só ícones Tabler, em contorno.
- **Do** manter o texto em tinta discreta ou mais claro; legibilidade é requisito, não acabamento.
- **Do** abrir a janela de item com o passe fixo (texto primeiro, número líder em 32px) e a barra de ações com nome, principal primeiro e Descartar por último.
- **Do** escrever sempre, em brasa, por que a ação principal está bloqueada; nas secundárias, mostrar o marcador de informação e escrever o motivo ao toque.
- **Do** alinhar texto corrido de modal à esquerda com `text-wrap: pretty`.
- **Do** fazer a navegação nascer da mesa ativa (Mestre) ou do personagem ativo (Jogador), com o Livro de Regras abaixo de uma régua e a conta no pé.
- **Do** mostrar ícone e rótulo em todo destino do menu no desktop; ativo com fundo vivo e ícone em ouro vivo.
- **Do** escrever a hora e o clima por extenso na faixa da cena.

### Don't:
- **Don't** usar Spectral SC abaixo de 18px nem em números.
- **Don't** usar ouro em rótulo, título ou decoração; ouro é só estado vivo.
- **Don't** usar brasa para ênfase; ela significa mudou ou bloqueia.
- **Don't** usar o azul arcano fora de magia nem o roxo fora de condição.
- **Don't** aninhar cards nem cercar grupos com caixas; use régua.
- **Don't** marcar seleção com barra lateral colorida; use preenchimento e aro.
- **Don't** usar glow em seleção, foco ou hover.
- **Don't** criar pele nova de modal, botão, campo ou seletor de quantidade.
- **Don't** trocar a família de cor da paleta couro/ouro/brasa/magia.
- **Don't** reordenar a barra de ações pelo estado nem esconder a principal quando bloqueada.
- **Don't** repetir em Características um valor que já está no passe.
- **Don't** dividir a janela de item em abas nem pôr a magia do item numa caixa.
- **Don't** justificar texto corrido.
- **Don't** pôr rótulo em caixa-alta (kicker) acima do título de página.
- **Don't** voltar ao trilho só de ícones nem deixar o nome do destino só no tooltip.
- **Don't** oferecer "Sair da mesa" fora do seletor de contexto.
