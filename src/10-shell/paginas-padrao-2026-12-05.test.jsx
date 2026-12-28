/* ============================================================
   paginas-padrao-2026-12-05.test.jsx — o padrão de páginas (fase 3)
   ============================================================
   Usuário (05/12/2026), sobre a proposta de padronização: "Pode aplicar as
   sugestões." A fase 3 acerta o que não tinha dono nas páginas:

   1. A ALTURA DO CARTÃO em Jogadores e no Início sem mesa: sem a Ficha
      medida (--pg-altura) o piso virava 0 e o cartão encolhia até o
      conteúdo. Agora o piso é a altura que cabe (--pg-cabe), como na Cena,
      no Diário e na Batalha — nunca mais alto que a janela (03/12/2026).
   2. O TÍTULO DA JANELA "ESCREVER": dizia "Editar mesa" com só o texto de
      um capítulo dentro (02/12/2026).
   3. A MESA DO JOGADOR vazia e carregando, no cartão de toda página e sem
      o glifo.
   4. O VAZIO COM AÇÃO, só em Jogadores e em Itens da Campanha — as duas
      páginas que têm o "criar" na própria barra.
   5. ITENS DA CAMPANHA no cartão padrão, sem o rótulo dourado.
   6. UM TOKEN DE MOVIMENTO (--mov) para a abertura de janela e a linha dos
      quadros.

   E guarda o que NÃO entra, porque já tinha dono: o vazio de Capítulos,
   Batalhas e Personagens segue sem botão (02/12/2026, o "Novo" mora na
   lista do menu), e a lâmina dos trilhos segue na curva dela.
   ============================================================ */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import './shell.jsx';
import '../05-convites/convites.jsx';
import '../06-historias/historias.jsx';
import '../09-bestiario/bestiario.jsx';
import '../09-bestiario/itens-campanha.jsx';

const ler = (f) => readFileSync(resolve(__dirname, '..', f), 'utf8');
const css = ler('index.css');
const convites = ler('05-convites/convites.jsx');
const itens = ler('09-bestiario/itens-campanha.jsx');
const historias = ler('06-historias/historias.jsx');
afterEach(() => { cleanup(); });

// O bloco novo: do título dele até o fim do arquivo.
const iBloco = css.indexOf('O PADRÃO DE PÁGINAS — FASE 3 (05/12/2026)');
const bloco = iBloco > 0 ? css.slice(iBloco) : '';
// Só as regras, sem os comentários (que citam os seletores ao explicar).
const regras = bloco.replace(/\/\*[\s\S]*?\*\//g, '');

/* Um banco mudo: toda consulta devolve vazio; os RPCs ficam anotados. */
let rpcs;
beforeEach(() => {
  rpcs = [];
  const q = { select: () => q, eq: () => q, is: () => q, in: () => q, order: () => q,
    maybeSingle: () => Promise.resolve({ data: null, error: null }),
    then: (ok) => Promise.resolve({ data: [], error: null }).then(ok) };
  window.supabaseClient = { rpc: async (nome) => { rpcs.push(nome); return { data: [], error: null }; }, from: () => q };
});

describe('o bloco da fase 3 existe, no fim do index.css', () => {
  it('tem o título datado', () => {
    expect(iBloco).toBeGreaterThan(0);
    expect(iBloco).toBeGreaterThan(css.indexOf('O QUADRO DE ÍNDICE E A FICHA SEM CAIXA (05/12/2026)'));
  });
});

describe('1. Jogadores e o Início sem mesa ocupam a altura da página', () => {
  const piso = /min-height: min\(var\(--pg-altura, var\(--pg-cabe\)\), var\(--pg-cabe\)\) !important;/;
  const regra = (seletor) => {
    const i = regras.indexOf(seletor);
    return i < 0 ? '' : regras.slice(i, regras.indexOf('}', i));
  };
  it('o cartão de Jogadores é o .convites-cartoes-pagina', () => {
    expect(convites).toMatch(/<div className="pjs convites-cartoes-pagina">/);
  });
  it('o piso é o que cabe na janela, com ou sem a Ficha medida', () => {
    expect(regra('.pjs.convites-cartoes-pagina')).toMatch(piso);
    expect(regra('.mc-content > .hist > .inicio')).toMatch(piso);
  });
  it('nunca mais alto que a janela (03/12/2026): o teto do piso segue --pg-cabe', () => {
    expect(regras).not.toMatch(/min-height: var\(--pg-altura/);
    // a regra de 03/12 fica como estava
    expect(css).toMatch(/#root \.menestrel-ui \.mc-content > \.hist > \.inicio \{\r?\n  min-height: min\(var\(--pg-altura, 0px\), var\(--pg-cabe\)\) !important;/);
  });
  it('o Início segue sem rolagem (15/11 e 02/12/2026)', () => {
    expect(css).toMatch(/#root \.menestrel-ui \.mc-content > \.hist > \.inicio \{ overflow: hidden; \}/);
    expect(css).toMatch(/\.mc-main:has\(\.mc-content > \.hist > \.inicio\) \{ overflow-y: hidden; \}/);
    // A exceção de 09/12/2026: no celular (até 760px) as Novidades rolam.
    const celular = /#root \.menestrel-ui \.mc-content > \.hist > \.inicio \{ overflow: visible; height: auto; \}/;
    expect(regras).toMatch(celular);
    expect(regras.replace(celular, '')).not.toMatch(/\.inicio[^{]*\{[^}]*overflow/);
  });
});

describe('2. a janela "Escrever" diz o que faz', () => {
  const HIST = { id: 1, titulo: 'A Torre', mestre_id: 'm1', protagonista_ids: [], capitulos: [
    { id: 'c1', titulo: 'A Estrada', texto: 'Partimos ao amanhecer.' },
    { id: 'c2', titulo: 'A Ponte', texto: 'O rio subiu.' },
  ] };
  const abrir = (lang, props) => render(<window.NovaHistoriaModal t={window.COPY[lang]} lang={lang} personagens={[]}
    currentUserId="m1" historiaExistente={HIST} onClose={() => {}} onSaved={() => {}} {...props} />);
  it('o texto vem do copy.jsx, nas duas línguas', () => {
    expect(window.COPY.pt.historias.novaModal.escreverTitulo).toBe('Escrever capítulo');
    expect(window.COPY.en.historias.novaModal.escreverTitulo).toBe('Write chapter');
  });
  it('com soCapitulo: "Escrever capítulo", e não "Editar mesa"', () => {
    abrir('pt', { paginaInicial: 'capitulos', soCapitulo: 2 });
    expect(document.querySelector('.ms-title').textContent).toBe('Escrever capítulo');
    expect(document.body.textContent).not.toMatch(/Editar mesa/);
  });
  it('em inglês', () => {
    abrir('en', { paginaInicial: 'capitulos', soCapitulo: 2 });
    expect(document.querySelector('.ms-title').textContent).toBe('Write chapter');
  });
  it('editar a mesa inteira segue "Editar mesa"; o novo capítulo, "Novo capítulo"', () => {
    abrir('pt', {});
    expect(document.querySelector('.ms-title').textContent).toBe('Editar mesa');
    cleanup();
    abrir('pt', { paginaInicial: 'capitulos', novoCapitulo: true });
    expect(document.querySelector('.ms-title').textContent).toBe('Novo capítulo');
  });
});

describe('3. a Mesa do Jogador vazia e carregando, no padrão', () => {
  const mesa = () => render(<div id="root"><div className="menestrel-ui">
    <window.AventurasJogador t={window.COPY.pt} lang="pt" currentUserId="u1" reloadToken={0} />
  </div></div>);
  it('carregando: o Carregando do sistema', () => {
    window.supabaseClient.rpc = () => new Promise(() => {});
    mesa();
    expect(document.querySelector('.mn-carregando')).toBeTruthy();
    expect(document.querySelector('.mn-carregando').textContent).toBe('Carregando');
  });
  it('vazio: a frase no .best-empty, dentro do cartão da página', async () => {
    mesa();
    await waitFor(() => expect(document.querySelector('.best-empty')).toBeTruthy());
    const vazio = document.querySelector('.best-empty');
    expect(vazio.closest('.hist > .pjs.mesa-jogador-pagina')).toBeTruthy();
    expect(vazio.textContent).toBe('Nenhuma aventura ainda. Aceite um convite pelo botão Convites no menu.');
    expect(vazio.querySelector('button')).toBeNull();
    expect(document.querySelector('.mn-carregando')).toBeNull();
  });
  it('sem o glifo e sem estilo na linha', () => {
    const t = convites.slice(convites.indexOf('function AventurasJogador'), convites.indexOf('A MESA DO JOGADOR NO PADRÃO NOVO'));
    expect(t.length).toBeGreaterThan(200);
    expect(t).not.toMatch(/✦/);
    expect(t).not.toMatch(/style=\{\{/);
    expect(t).not.toMatch(/<svg/);
  });
  it('o cartão da Mesa vazia tem a altura da página', () => {
    expect(regras).toMatch(/\.mc-content > \.hist > \.pjs\.mesa-jogador-pagina/);
  });
});

describe('4. o vazio com ação, só em Jogadores e em Itens da Campanha', () => {
  it('Jogadores: a frase do estado e UM botão que gera o convite', async () => {
    render(<div className="menestrel-ui">
      <window.ConvitesHistoriaView historia={{ id: 7 }} t={window.COPY.pt} lang="pt" onClose={() => {}} onChanged={() => {}} />
    </div>);
    await waitFor(() => expect(document.querySelector('.best-empty')).toBeTruthy());
    const vazio = document.querySelector('.best-empty');
    expect(vazio.textContent).toContain('Você ainda não gerou nenhum convite.');
    const botoes = vazio.querySelectorAll('button');
    expect(botoes).toHaveLength(1);
    expect(botoes[0].className).toBe('btn-primary btn-md');
    expect(botoes[0].textContent.trim()).toBe('Gerar convite');
    fireEvent.click(botoes[0]);
    await waitFor(() => expect(rpcs).toContain('gerar_convite_historia'));
  });
  it('Jogadores: o botão chama a mesma função do botão da barra', () => {
    // 28/12/2026: o + da barra virou o botão escrito "Gerar convite" (.jog-gerar).
    expect(convites).toMatch(/jog-gerar" disabled=\{loading\} onClick=\{gerarConvite\}/);
    const i = convites.indexOf('className="best-empty best-empty--acao"');
    expect(i).toBeGreaterThan(0);
    expect(convites.slice(i, i + 700)).toMatch(/onClick=\{gerarConvite\}/);
  });
  it('Jogadores: a busca sem resultado não ganha botão', () => {
    expect(convites).toMatch(/termo \? \(\r?\n\s*<div className="best-empty">/);
  });
  describe('Itens da Campanha', () => {
    const kit = (tag) => ({ children, ...p }) => React.createElement(tag, p, children);
    let antes;
    beforeEach(() => {
      antes = window.UI;
      window.UI = { ...window.UI, Table: kit('table'), TableHeader: kit('thead'), TableBody: kit('tbody'), TableRow: kit('tr'),
        TableHead: kit('th'), TableCell: kit('td'), Input: (p) => <input {...p} /> };
    });
    afterEach(() => { window.UI = antes; });
    it('a frase do estado e UM botão', async () => {
      render(<div className="menestrel-ui">
        <window.ItensCampanhaManager ac={window.ADMIN_COPY.pt} lang="pt" historiaId={7} tituloHistoria="A Torre" />
      </div>);
      await waitFor(() => expect(document.querySelector('.best-empty')).toBeTruthy());
      const vazio = document.querySelector('.best-empty');
      expect(vazio.textContent).toContain('Nenhum item nesta campanha ainda.');
      const botoes = vazio.querySelectorAll('button');
      expect(botoes).toHaveLength(1);
      expect(botoes[0].className).toBe('btn-primary btn-md');
      expect(botoes[0].textContent.trim()).toBe('Novo item');
    });
    it('o botão chama a mesma ação do + da barra', () => {
      const pagina = itens.slice(itens.indexOf('function ItensCampanhaManager'));
      expect(pagina).toMatch(/const novoItem = \(\) => setEditing\('new'\);/);
      expect(pagina).toMatch(/onNovo=\{novoItem\}/);
      const i = pagina.indexOf('className="best-empty best-empty--acao"');
      expect(i).toBeGreaterThan(0);
      expect(pagina.slice(i, i + 500)).toMatch(/onClick=\{novoItem\}/);
    });
  });
  it('Capítulos, Batalhas e Personagens seguem sem botão no vazio (02/12/2026)', () => {
    for (const f of ['06-historias/historias.jsx', '08-personagens/personagens.jsx', '12-batalha/batalha.jsx', '06-historias/inicio.jsx']) {
      expect(ler(f), f).not.toMatch(/best-empty--acao/);
    }
  });
  it('o vazio com ação empilha a frase e o botão', () => {
    expect(regras).toMatch(/\.best-empty\.best-empty--acao \{[^}]*flex-direction: column/);
  });
});

describe('5. Itens da Campanha no cartão padrão', () => {
  const pagina = itens.slice(itens.indexOf('function ItensCampanhaManager'));
  it('a página é o cartão das listas, com a barra dentro', () => {
    expect(pagina).toMatch(/<div className="pjs itens-campanha-pagina">/);
    expect(pagina).toMatch(/<div className="cartoes-barra">/);
  });
  it('sem o rótulo dourado, sem cabeçalho de janela e sem o botão solto', () => {
    expect(pagina).not.toMatch(/gold-bright/);
    expect(pagina).not.toMatch(/className="ms-(header|title|close)/);
    expect(pagina).not.toMatch(/btn-primary btn-sm/);
    expect(pagina).not.toMatch(/ti-backpack/);
  });
  it('a ação primária na barra: a busca e o + de toda lista', () => {
    expect(pagina).toMatch(/<BuscaENovo[\s\S]{0,400}podeCriar=\{historiaId != null\}/);
    expect(pagina).toMatch(/dicaNovo=\{en \? 'New item' : 'Novo item'\}/);
  });
  it('a tabela é a mesma', () => {
    expect(pagina).toMatch(/<div className="best-table-wrap" ref=\{wrapRef\}>\r?\n\s*<Table>/);
  });
  it('os nomes de função não mudaram', () => {
    for (const n of ['function ItemCampanhaModal', 'function ConfirmarExclusaoItemModal', 'function ItensCampanhaManager']) {
      expect(itens).toContain(n);
    }
  });
  it('o cartão dos Itens tem a altura da página', () => {
    expect(regras).toMatch(/\.mc-content > \.pjs\.itens-campanha-pagina/);
  });
  it('o vazio no alto e a paginação no pé do cartão, com a régua de ponta a ponta', () => {
    expect(regras).toMatch(/\.itens-campanha-pagina \.best-empty \{ flex: 0 0 auto; \}/);
    expect(regras).toMatch(/\.itens-campanha-pagina > \.best > \.best-pag \{[^}]*margin: auto [^}]*border-top: var\(--pg-regua\)/);
  });
  it('no celular a conta de linhas guarda o pé da página (sem rolagem, 05/12/2026)', () => {
    expect(pagina).toMatch(/useIcFitPageSize\(wrapRef, noCelular \? \{ reserved: 140 \} : undefined\)/);
  });
});

describe('6. um token de movimento, para janela e linha', () => {
  it('--mov: 160ms e uma curva de saída', () => {
    expect(regras).toMatch(/--mov: 160ms;/);
    expect(regras).toMatch(/--mov-saida: cubic-bezier\(/);
  });
  it('a janela abre no token', () => {
    expect(regras).toMatch(/\.ms-backdrop[^{]*\{[^}]*animation-duration: var\(--mov\)/);
    expect(regras).toMatch(/\.ms-modal[^{]*\{[^}]*animation-duration: var\(--mov\)[^}]*animation-timing-function: var\(--mov-saida\)/);
  });
  it('a linha dos quadros marca e acende no token', () => {
    for (const s of ['.mn-quadro-linha', '.mn-tabela tbody td', '.mn-indice-linha']) {
      const i = regras.indexOf(s);
      expect(i, s).toBeGreaterThan(0);
    }
    expect(regras).toMatch(/transition: background-color var\(--mov\) var\(--mov-saida\)/);
  });
  it('quem pede menos movimento não tem nenhum', () => {
    expect(regras).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*#root \.menestrel-ui \{ --mov: 0ms; \}/);
  });
  it('a lâmina dos trilhos, os laços e a troca de aba ficam fora', () => {
    expect(css).toMatch(/transform \.26s cubic-bezier\(\.16, 1, \.3, 1\)/);
    expect(regras).not.toMatch(/lamina/);
    expect(regras).not.toMatch(/infinite/);
    expect(regras).not.toMatch(/\[role="tab"\]|\.form-aba|\.mc-acao/);
    expect(regras).not.toMatch(/@keyframes/);
  });
});
