# Auditoria de design e padronização — 09/12/2026

Pedido do usuário: "Faça uma verificação complexa, profunda e minuciosa de todas
as páginas, todo o design system e a padronização do nosso sistema." Depois:
"Registre e comece a fazer as melhorias. Não precisa do meu aval para terminar
uma etapa e continuar a próxima, pode fazer em sequência."

Método: detector do impeccable sobre `src/` (1.212 achados) e sobre 20 telas da
prévia (`/preview/`) em 1280px e 390px; conferência manual contra `DESIGN.md`,
`src/index.css` e os padrões datados (fundo sólido, borda `--regua-forte`,
janelas de 09/12, página no padrão da Ficha). Não verificado: telas logadas com
dados reais (a prévia não tem login) e gestos de toque em aparelho.

## Nota

| # | Dimensão | Nota | Achado principal |
|---|---|---|---|
| 1 | Acessibilidade | 2 | Foco invisível no SelectPill e no QuantidadeStepper |
| 2 | Desempenho | 2 | CSS de 25 mil linhas, 412 `!important`, 41 desfoques |
| 3 | Tokens | 2 | 858 cores fora do sistema; `--gold` vermelho na raiz |
| 4 | Responsivo | 3 | 31 pontos de quebra; rótulos de batalha a 9–11px |
| 5 | Integridade | 1 | `DESIGN.md` contradiz o código nos pontos centrais |
| | **Total** | **10/20** | Aceitável |

## Etapas e andamento

Estado: atualizar esta tabela a cada etapa concluída.

| Etapa | Itens | Estado |
|---|---|---|
| 1. harden | Foco visível em `select-pill-btn`, `fp-step-btn`, seletor de mesa, selects de Armazenar/Transferir; `role="dialog"` na janela do bestiário | feito (60f1a3c) |
| 2. typeset | Piso de 12px nos rótulos de batalha, selos e contadores (23 regras); dado 3D sem a Cinzel | feito (60f1a3c); placar da Nova batalha também saiu da fonte de título |
| 3. document | `DESIGN.md` e `CLAUDE.md` com o estado real (menu no topo, Spectral SC + Source Sans 3, magia azul, modal 12px, janelas de 09/12, QuadroTabela) | feito; também .impeccable/design.json e a surface src-index-css |
| 4. quieter | Brilhos, barras laterais, justificado, ouro em rótulo, fundos translúcidos — conferir pedido datado de cada um antes | feito: fundos sólidos (botões flutuantes, aviso, listas da cena), halo do ponto da loja, 3 justificados, filete da nota, ouro no capítulo. Ficam por decisão: brilhos de estado do jogo (vez, dano, aura, crítico), filete colorido do log (cor de quem fala), filete da citação nas sugestões; CSS morto (.dado, .motor-*, .cv-mng-page-eyebrow, .amg-*, .acao-tecnica-efeito) |
| 5. extract | `--gold`/`--gold-bright` = `rgb(150,0,0)` na raiz (`index.css` ~5557); apelidos legados | feito: a raiz não define mais ouro vermelho (os apelidos valem fora do #root); ~560 usos de --gold/--parchment/--rule/--ink-bg/--ember/--bone trocados pelos tokens do sistema, mesmo valor |
| 6. adapt | Alvos de toque de 44px no `pointer: coarse`; pontos de quebra | sem mudança: o mínimo de 40px no toque já existia desde 05/12 (bloco "No toque, o alvo mínimo é o médio"). Os pontos de quebra são quase todos pares complementares (768/769, 899/900/901, 1279/1280); juntar o resto pede conferência das telas logadas |
| 7. optimize | Desfoques, transições de layout | feito: sem o blur(16px) atrás da faixa sólida do menu no computador. As transições de largura são barras de progresso pequenas (custo desprezível). three.js no carregamento inicial continua: os shaders leem window.THREE de forma síncrona |
| 8. prévia | Páginas da prévia quebradas (dar-item, pagina-magias, arena, inv-ficha) | feito (09/12, fora do git): a causa era a cópia dos imports do main.tsx em cada página, que envelheceu. `preview/_fases.ts` carrega as fases na ordem lida do próprio main.tsx, e `preview/_banco-mudo.ts` é um banco falso que aceita qualquer encadeamento (range, overlaps...). Consertadas dar-item, pagina-magias, arena, paletas e tecnicas-390 (essas duas achadas numa varredura das 109 páginas); inv-ficha abre o personagem e clica no Inventário do menu do topo; 20 HTMLs com acento quebrado no título. `zz-pintura.tsx` (em edição, falta um `}` na linha 108) ficou como estava |
| 11. prova da poda (10/12) | O usuário: "Olhar é um teste muito fraco." | feito: `preview/_compara-css.js` mede o estilo final de cada elemento com a folha de antes e a de depois da poda, na mesma árvore. 107 telas da prévia (inclui o console de Mestre e de Jogador com dados falsos) × 1280 e 390px = 214 medições, 39.727 elementos: nenhuma diferença real. Três telas mudaram só em marcação das maquetes da prévia (`fundos`, `mesa-cheia`); `conduzir` muda igual com a MESMA folha dos dois lados (o zoom do tabuleiro), e `zz-combate` não repetiu em 3 rodadas. A ferramenta foi testada com uma cor trocada de propósito (1.545 diferenças). Para as telas logadas com dados reais: `scripts/sentinela-css.js`, colado no console de produção, avisa se aparecer alguma das 1.092 classes que perderam a regra |
| 13. pontos de quebra medidos (10/12) | Escala proposta 380/480/640/768/1024/1280/1600 (39 valores de largura hoje) | medido; as seis trocas sem efeito aplicadas em 10/12 (39 → 31 valores de largura): 16 telas × 20 larguras entre o valor velho e o novo, CSS atual × CSS com a escala. Sem efeito: 440/441→480, 700→640, 800/860/880→768, 1180→1280; efeito mínimo: 359→380, 520→480. Com efeito visível (decisão do usuário): 900/980/1023/1100→1024 (tabelas do Compêndio, Ambientação e Dar item viram cartões entre 901 e 1024; acima de 1024 a grade de 6 colunas e o menu mudam até 1100); 1279/1300/1439→1280 (o menu do topo mostra os rótulos a partir de 1281); 560/620→640 (rodapé das janelas empilha os botões entre 561 e 640); 720/760→768 (a cena vira uma coluna entre 721 e 768) |
| 12. citação (10/12) | Brilhos de estado, filete do log, filete da citação | brilhos e filete do log ficam (dizem estado e quem fala); a citação das sugestões perdeu o filete de ouro e ficou com recuo e itálico |
| 10. quando possível (usuário, 10/12) | three.js fora do carregamento inicial; as 103 páginas da prévia ainda com a cópia dos imports passarem para `preview/_fases.ts` | pendente |
| 9. limpeza (P3) | `<button>` sem `type` (item 13); código sem uso (item 12) | botões feitos (e193b0f): os 59 com `type="button"` (o app não tem `<form>`, comportamento igual). Código sem uso apagado (7756ab5, usuário em 09/12: "Apague o que não está em uso."): a grade de grupos, `CartaoDiario`, `jornal-aventuras.jsx` com os dois testes (a tabela `aventuras` no banco ficou) e 2.165 regras de CSS de classes que nenhum componente usa (24.929 → ~20.700 linhas) |

## Achados detalhados

### P1
1. `index.css` ~3105 e ~3146: `outline:none !important` no `:focus-visible` de
   `button.select-pill-btn` e `button.fp-step-btn`, sem substituto. Também
   `.cm-mesa-seletor select` (~6468) e `.det-armazenar/.det-transf select:focus`.
2. `bestiario.jsx:532` — `.ms-modal` com `aria-label` mas sem `role="dialog"`.
3. Texto abaixo de 12px em 23 regras (`.batalha-cel-rot` 9,5–10px, selos 9px,
   contadores 11px); na batalha a 390px as ações saem em 10,5px.
4. `DESIGN.md` desatualizado (navegação lateral × menu no topo de 28/11; fontes;
   magia roxa × azul `#7D9FEA`; modal 6px × 12px; véu/translúcido × fundo
   sólido; falta o padrão de janelas de 09/12).

### P2
5. Brilhos (13), barras laterais (6), `text-align: justify` (3), ouro em rótulo
   (`.cv-mesa-titulo`, `.cv-mesa-capitulo-titulo`).
6. Fundos translúcidos com desfoque: `.mc-sidebar`, painéis a .50, `.ma-panel`,
   `.amg-panel`.
7. Tokens legados: `--gold` 139 usos, `--gold-bright` 85, `--parchment*` 180+;
   a raiz define `--gold` vermelho.
8. 31 pontos de quebra; só 4 regras `pointer: coarse`; `.btn-icon.btn-sm` 32px.
9. `dado-3d.jsx` desenha o número em "Cinzel", que não é mais carregada.
10. 41 `backdrop-filter`; 19 transições de `width/height/top/left`; three.js no
    carregamento inicial.

### P3
11. Prévia com erro de script em 4 páginas (simulador sem `range`/`overlaps`).
12. Código sem uso: `GradeQueCabe`, `QuadroPorGrupo`, `CartaoDiario`;
    `jornal-aventuras.jsx` fora do `main.tsx`.
13. 59 `<button>` sem `type`.

## O que está bom
`useFocoDaJanela`, 368 `aria-label`, nenhuma imagem sem `alt`, 48 blocos de
movimento reduzido, tokens de tinta com contraste medido, `--janela-p/m/g`,
ModalShell como esqueleto único (49 usos), algarismos tabulares, nenhum
problema de contraste nas 20 telas renderizadas.
