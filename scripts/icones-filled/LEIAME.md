# Ícones preenchidos que o Tabler não tem (02/12/2026)

Usuário: "Quero que você transforme todos que usamos em nosso sistema em filled
(os que não são)."

O Tabler só tem versão preenchida de ~1 000 ícones (`src/tabler-filled.css`).
Os outros, quando usados no Menestrel, ganham aqui um preenchido gerado do
contorno do próprio Tabler (`@tabler/icons@3.48.0`, mesma versão):

1. `gen.mjs` rasteriza o contorno (240 px = 24 unidades) e preenche tudo o
   que o traço cerca; cada traço que fica DENTRO da silhueta dos outros vira
   um vão de 1,5 (ponto: 2,4), como no estilo filled do Tabler. Sem área
   cercada (setas, chevrons) ou texto (`number-*`, `letter-*`), o traço só
   engrossa para 2,6. `ajustes.json` (opcional) muda um ícone:
   `{ "nome": { "manter": [i], "semVao": true, "vao": 2, "margem": 1, "peso": 2, "texto": true } }`.
2. `fonte.mjs` vetoriza (potrace) cada ícone em `svg-final/`. A fonte que ele
   mesmo grava tapa os furos — use a do passo seguinte.
3. `montar.mjs` monta a fonte `menestrel-filled` a partir de `svg-final/`:
   métricas da tabler-icons (1000/em, ascendente 900), um glifo por ícone a
   partir de U+E000, cada contorno orientado pelo aninhamento (o potrace conta
   com evenodd; a fonte usa nonzero e taparia os vãos), e as regras
   `.ti.ti-nome::before`.
4. `folha.mjs` desenha a folha de conferência (contorno × preenchido).

Para incluir um ícone novo: acrescentar o nome em `alvo.txt` (só se ele NÃO
estiver em `src/tabler-filled.css`), rodar numa pasta temporária com
`npm i @tabler/icons@3.48.0 @resvg/resvg-js@2.6.2 potrace@2.1.8 opentype.js@1.3.4 wawoff2@2.0.1`
(o `sharp` vem do projeto), `node fonte.mjs && node montar.mjs`, e copiar
`menestrel-filled.woff2` para `public/fonts/menestrel-filled/` e
`regras.css` para o fim de `src/tabler-filled-menestrel.css`
(substituindo as regras antigas). Leva ~15 min para os 222.
