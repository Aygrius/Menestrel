// src/main.tsx — entry do Vite (Fase 1: + React Query)
// ─────────────────────────────────────────────────────────────────────────────
// Mudanças da Fase 1 em relação à Fase 0:
//   - importa a hook-ponte (src/data/bridge.ts), que expõe useHistoriasData /
//     usePersonagensData / useInvalidar no window;
//   - envolve o <App/> com <QueryClientProvider>, pra que esses hooks funcionem
//     quando chamados pelas telas antigas (que renderizam dentro do App).
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from './data/queryClient'

import './zoom-ui'                // 0º: a ampliação dos monitores muito grandes, antes de qualquer medida (03/12/2026)
import './bootstrap-globals'      // 1º: popula os globais antes das fases
import './index.css'              // Tailwind v4 + tokens + re-skins "Grimório" (ESSENCIAL)
import './padrao-forum-jogadores.css'  // Fórum e Jogadores na tabela do Compêndio (09/12/2026)
import './tabler-filled.css'      // ícones Tabler PREENCHIDOS onde houver (27/09/2026)
import './tabler-filled-menestrel.css' // e os que o Tabler não tem preenchido, desenhados aqui (02/12/2026)
import './components/ui-bridge'   // expõe o kit shadcn no window.UI (depois do bootstrap)

// ── fases + app.jsx, NA ORDEM EXATA do index.html antigo ──
import './01-core/copy.jsx'
import './01-core/constants.jsx'
import './01-core/condicoes.jsx'      // as nove condições: ícone, valor e rodadas (01/12/2026)
import './01-core/entidades.jsx'       // deuses, titãs e príncipes; fonte dos feriados deles (08/11/2026)
import './01-core/grupos.jsx'          // colégios de magia (13/11/2026)
import './01-core/helpers.jsx'
import './01-core/inventario-helpers.jsx'
import './01-core/bases-item.jsx'      // a BASE do item, separada do exemplar (26/10/2026)
import './01-core/arte-criatura.jsx'   // o rosto pintado de cada TIPO de criatura (28/11/2026)
// A BANCADA (06/10/2026, ligada ao app em 26/10/2026): receita, teste de
// habilidade, consumo de material e dias de construção. As 226 receitas
// moram no banco (scripts/sql/fabricacao-2026-10-06.sql).
import './01-core/fabricacao.jsx'
/* Os cinco módulos que faltavam chegar ao app (26/10/2026). Os quatro
   primeiros só registram funções no window — nada corre no carregamento.
   `forma-raca` é o diferente: ele REGISTRA Vampiro e Lobisomem em
   GAME_DATA.racas ao carregar, e por isso só pôde entrar depois de duas
   travas: o teto de bonusPontosRaca passou a ignorar formas (game-data.jsx) e
   o wizard passou a listar só racasJogaveis() (08-personagens). */
import './01-core/forca-minima.jsx'
import './01-core/efeito-temporario.jsx'
import './01-core/grupo-afetado.jsx'
import './01-core/animal-condicao.jsx'
import './01-core/animal-experiencia.jsx'
import './01-core/forma-raca.jsx'
import './01-core/nomes-criatura.jsx'    // o nome próprio da criatura na batalha (14/11/2026)
import './01-core/select-pill.jsx'       // o dropdown único do sistema (25/09/2026)
import './01-core/quadro-linhas.jsx'     // a tabela de linhas da Nova batalha, em toda página (03/12/2026)
import './01-core/quadro-tabela.jsx'     // a tabela do Compêndio: grupos, colunas e ordenação (05/12/2026)
import './01-core/quadro-indice.jsx'     // o índice da Ambientação: título com contagem, nome e um dado (05/12/2026)
import './01-core/abas-formulario.jsx'   // as abas dos editores longos (17/11/2026)
import './01-core/supabase.jsx'
import './01-core/dado-quantico.jsx'     // os dados saem do gerador quântico da ANU (29/11/2026)
import './01-core/clima-desgaste.jsx'   // o relógio da mesa desgasta o PJ (20/09/2026)
import './01-core/game-data.jsx'
import './01-core/tecnicas-efeito.jsx'
import './01-core/magias-efeito.jsx'
import './01-core/ritual-de-sangue.jsx'  // o conhecimento roubado por dez dias (07/11/2026)
import './01-core/status-efeito.jsx'   // status que sobrevive à batalha (17/09/2026)
import './09-bestiario/ataques-criatura.jsx'
import './09-bestiario/criatura-formulas.jsx'
import './09-bestiario/catalogo-descritores.jsx'
import './09-bestiario/catalogo-editor.jsx'
import './02-shell/shaders.jsx'
import './02-shell/dado-3d.jsx'     // o d20 em 3D por cima da tela (17/11/2026); o DadoD20 o chama
import './02-shell/dado-d20.jsx'
import './02-shell/dado-d10.jsx'
import './02-shell/tweaks-panel.jsx'
import './04-auth/auth.jsx'
import './05-convites/convites.jsx'
import './06-historias/historias.jsx'
import './06-historias/inicio.jsx'               // a página do Mestre sem mesa (15/11/2026)
import './07-inventario/inventario.jsx'
import './07-inventario/inventario-janela.jsx'  // o Inventário em janela: Em uso e Guardados (23/12/2026)
import './07-inventario/loja.jsx'
import './07-inventario/fabricar.jsx'          // o corpo da receita (a bancada mora na atividade Fabricar)
import './06-historias/estoque-mestre.jsx'        
import './08-personagens/personagens.jsx'
import './08-personagens/guia_personagem.jsx'
import './09-bestiario/conhecido-jogador.jsx'
import './09-bestiario/painel-modal.jsx'
import './09-bestiario/bestiario.jsx'
// Sugestões de magias: lê docs/sugestoes-magias.md (?raw) e mostra na página de Magias.
import './09-bestiario/sugestoes-magias.jsx'
import './09-bestiario/itens-campanha.jsx'
import './10-shell/shell.jsx'
import './10-shell/novo-padrao.jsx'          // os "Novo …" da busca: o pedido e o campo Tipo (02/12/2026)
import './10-shell/ritual-de-sangue-modal.jsx'   // a janela do Mestre no Ritual de Sangue (07/11/2026)
// A galeria das pinturas ("Imagens", menu do usuário) — usa o ModalShell do shell.
import './10-shell/galeria-imagens.jsx'
import './10-shell/testes-combate.jsx'        // a simulação de batalha, para o Mestre (06/11/2026)
import './10-shell/contas.jsx'                // os tipos de conta, só o Imperador (15/11/2026)
import './10-shell/assinatura.jsx'            // o Pix das contas, QR estático (17/11/2026)
// Atalhos flutuantes (Habilidade/Magia/Item) ANTES da ficha, que os monta.
import './11-ficha/atalhos-ficha.jsx'
import './11-ficha/paginas-ficha.jsx'       // Status, Atividades, Habilidades… em casas (02/11/2026)
import './11-ficha/ficha.jsx'
import '../app.jsx'
// A aprovação do Mestre entre as vezes e os efeitos da revelação (10/11/2026).
import './12-batalha/efeitos-da-vez.css'
import './12-batalha/efeitos-catalogo.jsx'   // o desenho de cada efeito da revelação (17/11/2026)
import './12-batalha/efeitos-da-vez.jsx'
import './12-batalha/narracao-golpe.jsx'   // a narração do golpe para o Mestre (11/11/2026)
import './12-batalha/batalha.jsx'
// Tabuleiro DEPOIS de batalha.jsx: usa mesmoParticipante/statusTemEfeito dele.
import './12-batalha/tabuleiro.jsx'
import './12-batalha/falas-batalha.jsx'          // o grito a cada 3 rodadas (29/11/2026)
import './12-batalha/estatisticas-batalha.jsx'   // o placar ao encerrar a batalha (29/11/2026)
import './12-batalha/arena.jsx'                  // a Arena do jogador: usa ConduzirBatalhaView e montarSnapshots (01/12/2026)
import './13-diario/diario.jsx'
import './13-diario/catalogo-mundo.jsx' // Entidades e Grupos editáveis: código + banco (15/11/2026)
import './13-diario/entidades.jsx'    // a página Entidades da Ambientação (08/11/2026)
import './13-diario/grupos.jsx'       // a página Grupos da Ambientação; usa EntidadeLista (13/11/2026)
import './13-diario/mundo-da-busca.jsx' // a Ambientação dentro do Ctrl+K (23/12/2026)
import './13-diario/mapa.css'
import './13-diario/mapa.jsx'         // a página Mapa: a pintura em ladrilhos e o que o Mestre desenha (15/11/2026)
// Fórum (15/11/2026): salas, tópicos e respostas; usa o ModalShell do shell e o BestBuscaENovo do bestiário.
import './14-forum/forum.jsx'

// ── data layer (Fase 1): expõe os hooks-ponte no window ──
import './data/bridge'

// ── mount: roda DEPOIS de todas as fases (inclui batalha) estarem no window ──
const App = (window as unknown as { App: React.ComponentType }).App
createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={queryClient}>
    <App />
  </QueryClientProvider>,
)

/* ── A VERSÃO NOVA ENTRA SOZINHA (30/11/2026) ─────────────────────────────
   O usuário publicava e a mesa seguia na versão antiga ("Eu ainda não estou
   vendo a resistência da armadura"): o service worker do PWA só procurava
   código novo ao navegar, e a aba da batalha fica aberta por horas — às vezes
   eram precisas duas recargas. Agora o registro é nosso (injectRegister: false
   no vite.config.ts): procura a versão nova a cada minuto e, com
   registerType 'autoUpdate', a página recarrega quando ela assume. O estado
   da mesa mora no banco, então a recarga não perde a batalha. */
import { registerSW } from 'virtual:pwa-register'
registerSW({
  immediate: true,
  onRegisteredSW(_url, reg) {
    if (!reg) return
    setInterval(() => { reg.update().catch(() => {}) }, 60 * 1000)
  },
})
