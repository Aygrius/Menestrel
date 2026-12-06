/* ============================================================
   setup-fases.ts — bootstrap de globals para testar arquivos de FASE
   ============================================================
   Os arquivos de fase (src/NN-*) não são ES modules: dependem de
   window.React, hooks soltos (useState etc.) e window.supabaseClient,
   providos no app real por src/bootstrap-globals.ts + 01-core/helpers.jsx.

   Este setup reproduz o mínimo disso pra que um teste possa fazer
   `import '../12-batalha/batalha.jsx'` e ler funções do window.

   REGRA: testes UNITÁRIOS não tocam rede — o stub de supabaseClient
   explode com mensagem clara se alguma função tentar usá-lo.
   ============================================================ */
import React from 'react';
import * as ReactDOMClient from 'react-dom/client';
import * as ReactDOMMain from 'react-dom';

const g = globalThis as any;

g.React = React;
// Mesmo merge de bootstrap-globals.ts: 'react-dom/client' sozinho não tem
// createPortal, e as fases usam ReactDOM.createPortal (tooltip, dropdown de
// estado, menu do token no tabuleiro).
g.ReactDOM = Object.assign({}, ReactDOMMain, ReactDOMClient);

// Hooks soltos — espelha a desestruturação única de 01-core/helpers.jsx
Object.assign(g, {
  useState: React.useState,
  useEffect: React.useEffect,
  useLayoutEffect: React.useLayoutEffect,
  useRef: React.useRef,
  useMemo: React.useMemo,
  useCallback: React.useCallback,
  useContext: React.useContext,
});

// Supabase: proibido em teste unitário — falha alto e cedo.
g.supabaseClient = new Proxy(
  {},
  {
    get(_t, prop) {
      throw new Error(
        `supabaseClient.${String(prop)} chamado em teste unitário — ` +
          'funções puras não devem tocar rede; se o teste é de integração, troque o stub.'
      );
    },
  }
);

/* O dropdown único do sistema (25/09/2026) — as fases o usam como global,
   como no app (main.tsx). Só define funções na carga: não depende da ordem
   dos imports acima. */
import '../01-core/select-pill.jsx';

/* As nove condições (01/12/2026) — o motor da batalha, a ficha e o card as
   leem pelo window, como no app (main.tsx carrega cedo). Puro: só define. */
import '../01-core/condicoes.jsx';

/* A tabela de linhas (03/12/2026) — Compêndio, Ambientação e Ficha a leem
   pelo window, como no app (main.tsx). Só define. */
import '../01-core/quadro-linhas.jsx';

/* A tabela do Compêndio (05/12/2026) — as cinco listas a leem pelo window,
   como no app (main.tsx). Só define. */
import '../01-core/quadro-tabela.jsx';

/* O índice da Ambientação (05/12/2026) — as páginas do Diário o leem pelo
   window, como no app (main.tsx). Só define. */
import '../01-core/quadro-indice.jsx';
