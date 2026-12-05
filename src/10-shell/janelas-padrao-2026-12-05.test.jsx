/* ============================================================
   janelas-padrao-2026-12-05.test.jsx — FASE 2 do padrão: as janelas
   ============================================================
   "Pode aplicar as sugestões." (usuário, 05/12/2026)

   O inventário do dia contou 92 usos de janela. O que este arquivo trava:
   - o foco ENTRA na janela ao abrir, CIRCULA dentro da janela da frente e
     VOLTA para quem abriu;
   - toda janela tem nome acessível (o título, ou a prop `rotulo`);
   - o BestPainelModal respeita a pilha no Esc;
   - o calendário é um diálogo;
   - o véu é sólido (sem backdrop-filter) e o modal legado saiu;
   - as larguras são quatro, em tokens.
   ============================================================ */
import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import { render, cleanup, fireEvent, act } from '@testing-library/react';
import React from 'react';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const ler = (rel) => readFileSync(resolve(aqui, rel), 'utf8');

beforeAll(async () => {
  globalThis.supabaseClient = {
    from: () => { const b = { select: () => b, eq: () => b, order: () => b, then: (ok) => Promise.resolve({ data: [], error: null }).then(ok) }; return b; },
    rpc: async () => ({ data: null, error: null }),
    channel: () => { const ch = { on: () => ch, subscribe: () => ch }; return ch; },
    removeChannel: () => {},
    auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) },
  };
  await import('../01-core/copy.jsx');
  await import('../01-core/constants.jsx');
  await import('../01-core/helpers.jsx');
  await import('../09-bestiario/painel-modal.jsx');
  await import('./shell.jsx');
});

afterEach(() => { cleanup(); document.body.innerHTML = ''; });

/* Uma página com um botão que abre a janela — para o foco ter de onde vir e
   para onde voltar. */
function Pagina({ children, rotuloBotao = 'Abrir' }) {
  const [aberto, setAberto] = React.useState(false);
  return (
    <div>
      <button type="button" onClick={() => setAberto(true)}>{rotuloBotao}</button>
      {aberto && children(() => setAberto(false))}
    </div>
  );
}
const abrir = (texto = 'Abrir') => {
  const b = [...document.querySelectorAll('button')].find((x) => x.textContent === texto);
  b.focus();
  fireEvent.click(b);
  return b;
};
const tab = (shift = false) => fireEvent.keyDown(document.activeElement || document.body, { key: 'Tab', shiftKey: shift });
const nomeDe = (dlg) => {
  const ref = dlg.getAttribute('aria-labelledby');
  if (ref) return (document.getElementById(ref)?.textContent || '').trim();
  return dlg.getAttribute('aria-label') || '';
};

describe('J1 — o foco entra, circula e volta (ModalShell)', () => {
  it('ao abrir, o foco vai para o primeiro campo do corpo', () => {
    const MS = window.ModalShell;
    render(<Pagina>{(fechar) => (
      <MS title="Renomear" onClose={fechar} onCancel={fechar} onConfirm={() => {}}>
        <p>Texto</p>
        <input aria-label="Nome" />
        <button type="button">Outro</button>
      </MS>
    )}</Pagina>);
    abrir();
    expect(document.activeElement.getAttribute('aria-label')).toBe('Nome');
  });

  it('quem tem autoFocus fica com o foco', () => {
    const MS = window.ModalShell;
    render(<Pagina>{(fechar) => (
      <MS title="Dois campos" onClose={fechar}>
        <input aria-label="Primeiro" />
        <input aria-label="Segundo" autoFocus />
      </MS>
    )}</Pagina>);
    abrir();
    expect(document.activeElement.getAttribute('aria-label')).toBe('Segundo');
  });

  it('sem nada focável no corpo, o foco vai para o painel (tabIndex -1), não para o X', () => {
    const MS = window.ModalShell;
    render(<Pagina>{(fechar) => (
      <MS title="Excluir história" onClose={fechar} onCancel={fechar} onConfirm={() => {}}>
        <p>Tem certeza?</p>
      </MS>
    )}</Pagina>);
    abrir();
    const painel = document.querySelector('.ms-modal');
    expect(painel.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement).toBe(painel);
  });

  it('Tab e Shift+Tab circulam dentro da janela', () => {
    const MS = window.ModalShell;
    render(<Pagina>{(fechar) => (
      <MS title="Excluir história" onClose={fechar} onCancel={fechar} onConfirm={() => {}} confirmLabel="Excluir">
        <p>Tem certeza?</p>
      </MS>
    )}</Pagina>);
    abrir();
    const painel = document.querySelector('.ms-modal');
    const focaveis = [...painel.querySelectorAll('button')];
    const ultimo = focaveis[focaveis.length - 1];
    const primeiro = focaveis[0];
    // do painel, Shift+Tab cai no último; do último, Tab volta ao primeiro
    tab(true);
    expect(document.activeElement).toBe(ultimo);
    tab(false);
    expect(document.activeElement).toBe(primeiro);
    tab(true);
    expect(document.activeElement).toBe(ultimo);
    // foco perdido para fora (clique na página): o Tab o traz de volta
    document.body.focus();
    [...document.querySelectorAll('button')].find((x) => x.textContent === 'Abrir').focus();
    tab(false);
    expect(painel.contains(document.activeElement)).toBe(true);
  });

  it('ao fechar, o foco volta para quem abriu', () => {
    const MS = window.ModalShell;
    render(<Pagina>{(fechar) => (
      <MS title="Renomear" onClose={fechar}><input aria-label="Nome" /></MS>
    )}</Pagina>);
    const botao = abrir();
    expect(document.activeElement).not.toBe(botao);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(botao);
  });

  it('com duas janelas, o Tab circula só na da frente e o foco volta para a de trás', () => {
    const MS = window.ModalShell;
    function Duas() {
      const [b, setB] = React.useState(false);
      return (
        <MS title="De trás" onClose={() => {}}>
          <button type="button" onClick={() => setB(true)}>Abrir a segunda</button>
          {b && ReactDOM.createPortal(
            <MS title="Da frente" onClose={() => setB(false)} onCancel={() => setB(false)}>
              <input aria-label="Quantidade" />
            </MS>, document.body)}
        </MS>
      );
    }
    render(<Duas />);
    const gatilho = abrir('Abrir a segunda');
    expect(document.activeElement.getAttribute('aria-label')).toBe('Quantidade');
    const frente = [...document.querySelectorAll('.ms-modal')].find((m) => nomeDe(m) === 'Da frente');
    for (let i = 0; i < 6; i++) { tab(false); expect(frente.contains(document.activeElement)).toBe(true); }
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(document.activeElement).toBe(gatilho);
  });
});

describe('J1 — toda janela tem nome', () => {
  it('título em texto: aria-labelledby aponta para o título', () => {
    const MS = window.ModalShell;
    render(<MS title="Nova história" onClose={() => {}}><p>x</p></MS>);
    const dlg = document.querySelector('[role="dialog"]');
    const id = dlg.getAttribute('aria-labelledby');
    expect(id).toBeTruthy();
    expect(document.getElementById(id).textContent).toBe('Nova história');
    expect(document.getElementById(id).classList.contains('ms-title')).toBe(true);
  });

  it('título com ícone e texto: o nome é o texto', () => {
    const MS = window.ModalShell;
    render(<MS title={<><i className="ti ti-sword" aria-hidden="true" /> Espada longa</>} onClose={() => {}}><p>x</p></MS>);
    expect(nomeDe(document.querySelector('[role="dialog"]'))).toBe('Espada longa');
  });

  it('título sem texto: vale a prop rotulo', () => {
    const MS = window.ModalShell;
    render(<MS title={<i className="ti ti-dice" aria-hidden="true" />} rotulo="Rolagem" onClose={() => {}}><p>x</p></MS>);
    const dlg = document.querySelector('[role="dialog"]');
    expect(dlg.getAttribute('aria-label')).toBe('Rolagem');
    expect(dlg.getAttribute('aria-labelledby')).toBeNull();
  });

  it('título sem texto e sem rotulo: ainda assim não fica sem nome', () => {
    const MS = window.ModalShell;
    render(<MS title={<i className="ti ti-dice" aria-hidden="true" />} onClose={() => {}}><p>x</p></MS>);
    const dlg = document.querySelector('[role="dialog"]');
    expect((dlg.getAttribute('aria-label') || '').length).toBeGreaterThan(0);
    expect(dlg.getAttribute('aria-labelledby')).toBeNull();
  });
});

describe('J1 — BestPainelModal', () => {
  function Painel() {
    const BP = window.BestPainelModal;
    const MS = window.ModalShell;
    const [aberto, setAberto] = React.useState(false);
    const [cima, setCima] = React.useState(false);
    return (
      <BP lang="pt" rotulo="Verificação" titulo="Verificação do catálogo" aberto={aberto}
        onAbrir={() => setAberto(true)} onFechar={() => setAberto(false)}>
        <button type="button" onClick={() => setCima(true)}>Detalhar</button>
        {cima && ReactDOM.createPortal(
          <MS title="Por cima" onClose={() => setCima(false)}><p>x</p></MS>, document.body)}
      </BP>
    );
  }
  const dialogos = () => [...document.querySelectorAll('[role="dialog"]')].map(nomeDe);

  it('o Esc fecha só a janela da frente', () => {
    render(<Painel />);
    abrir('Verificação');
    abrir('Detalhar');
    expect(dialogos()).toEqual(['Verificação do catálogo', 'Por cima']);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(dialogos()).toEqual(['Verificação do catálogo']);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(dialogos()).toEqual([]);
  });

  it('o foco entra no painel e volta para o botão que o abriu', () => {
    render(<Painel />);
    const botao = abrir('Verificação');
    expect(document.activeElement.textContent).toBe('Detalhar');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(document.activeElement).toBe(botao);
  });
});

describe('J1 — o calendário é um diálogo', () => {
  it('a fonte declara role, aria-modal e nome no .cal-modal', () => {
    const fonte = ler('shell.jsx');
    /* No invólucro do .cal-modal: a linha do .cal-modal é fixada, letra por
       letra, por calendario-navegacao.test.js. */
    const de = fonte.indexOf('className="cal-overlay"');
    const ate = fonte.indexOf('className="cal-modal"', de);
    expect(de).toBeGreaterThan(0);
    const trecho = fonte.slice(de, ate);
    expect(trecho).toMatch(/role="dialog"/);
    expect(trecho).toMatch(/aria-modal="true"/);
    expect(trecho).toMatch(/aria-label(ledby)?=/);
  });
});

describe('J2 — o véu é sólido', () => {
  const css = ler('../index.css');
  const bloco = css.slice(css.indexOf('O PADRÃO DE JANELAS — FASE 2'));
  it('o bloco da fase 2 existe e cita a aprovação', () => {
    expect(bloco.length).toBeGreaterThan(200);
    expect(bloco).toContain('Pode aplicar as sugestões.');
  });
  it('os cinco véus perdem o desfoque e leem o mesmo token', () => {
    const m = bloco.match(/([^{}]*\.ms-backdrop[^{}]*)\{([^}]*)\}/);
    expect(m).toBeTruthy();
    for (const v of ['.ms-backdrop', '.modal-backdrop', '.busca-livro-veu', '.dado-overlay-backdrop', '.cal-overlay']) expect(m[1]).toContain(v);
    expect(m[2]).toMatch(/background:\s*var\(--veu-janela\)/);
    expect(m[2]).toMatch(/backdrop-filter:\s*none/);
  });
  it('o véu fica entre 82% e 88% de opacidade', () => {
    const a = bloco.match(/--veu-janela:\s*rgba\(.*,\s*(0\.\d+)\)\s*;/);
    expect(a).toBeTruthy();
    expect(Number(a[1])).toBeGreaterThanOrEqual(0.82);
    expect(Number(a[1])).toBeLessThanOrEqual(0.88);
  });
});

describe('J3 — o modal legado saiu', () => {
  it('nenhuma tela monta mais uma janela com .modal-backdrop', () => {
    for (const arq of ['../09-bestiario/itens-campanha.jsx', '../12-batalha/batalha.jsx']) {
      expect(ler(arq), arq).not.toMatch(/className="modal-backdrop/);
    }
  });
  it('o editor e a exclusão do item da campanha usam o ModalShell, e a exclusão é vermelha', () => {
    const f = ler('../09-bestiario/itens-campanha.jsx');
    const exc = f.slice(f.indexOf('function ConfirmarExclusaoItemModal'), f.indexOf('function ItensCampanhaManager'));
    // só as duas janelas: a página usa .ms-header no próprio cabeçalho
    const janelas = f.slice(f.indexOf('function ItemCampanhaModal'), f.indexOf('function ItensCampanhaManager'));
    expect(janelas).not.toMatch(/className="ms-(modal|header|body|footer|close)/);
    expect((janelas.match(/<Janela /g) || []).length).toBe(2);
    expect(exc).toMatch(/<Janela[^>]*size="sm"/);
    expect(exc).toMatch(/confirmPerigo/);
  });
  it('Encerrar batalha: ModalShell, cancelar à esquerda e o botão que encerra em vermelho', () => {
    const f = ler('../12-batalha/batalha.jsx');
    const i = f.indexOf('extraClass="batalha-encerrar-modal"');
    expect(i).toBeGreaterThan(0);
    const t = f.slice(i - 80, i + 1200);
    expect(t).toMatch(/<ModalShell/);
    expect(t).toMatch(/onCancel=\{fecharModal\}/);
    expect(t).toMatch(/className="btn-danger btn-md"/);
    expect(t).toMatch(/Sair da arena/);
  });
  it('montada: X de ícone, rodapé padrão e Esc pela pilha', () => {
    const MS = window.ModalShell;
    let fechou = 0;
    render(<MS title="Excluir item" size="sm" onClose={() => { fechou += 1; }} onCancel={() => {}} onConfirm={() => {}} confirmPerigo confirmLabel="Excluir"><p>x</p></MS>);
    expect(document.querySelector('.ms-close i.ti-x')).toBeTruthy();
    const botoes = [...document.querySelectorAll('.ms-footer button')];
    expect(botoes.map((b) => b.textContent)).toEqual(['Cancelar', 'Excluir']);
    expect(botoes[1].className).toContain('btn-danger');
    // clique no véu não fecha
    fireEvent.click(document.querySelector('.ms-backdrop'));
    expect(fechou).toBe(0);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(fechou).toBe(1);
  });
});

describe('J4 — o ocupado é o próprio verbo', () => {
  it('Ritual de Sangue: "Dar o conhecimento" → "Dando o conhecimento…"', () => {
    const f = ler('./ritual-de-sangue-modal.jsx');
    expect(f).not.toContain('Gravando…');
    expect(f).toContain("'Dando o conhecimento…'");
    expect(f).toContain("'Giving the knowledge…'");
  });
  it('nova mesa e novo personagem: "Criar" → "Criando…", nos dois idiomas', () => {
    const copy = ler('../01-core/copy.jsx');
    expect(copy).toMatch(/criar: 'Criar',\n\s*criando: 'Criando…',/);
    expect(copy).toMatch(/criar: 'Create',\n\s*criando: 'Creating…',/);
    expect(ler('../08-personagens/personagens.jsx')).toContain("(lang === 'en' ? 'Creating…' : 'Criando…')");
  });
});

describe('J5 — as larguras saem de tokens', () => {
  const css = ler('../index.css');
  it('P 440, M 680, G 980', () => {
    expect(css).toMatch(/--janela-p: 440px; --janela-m: 680px; --janela-g: 980px;/);
  });
  it('sm é P; lg e a janela grande são G', () => {
    expect(css).toMatch(/\.ms-modal\.ms-sm\s*\{ max-width: var\(--janela-p\); \}/);
    expect(css).toMatch(/\.ms-modal\.ms-lg\s*\{ max-width: var\(--janela-g\); \}/);
    expect(css).toMatch(/\.ms-modal\.ms-full \{ max-width: 100%; width: min\(var\(--janela-g\),/);
    expect(css).toMatch(/\.ms-modal\.acao-modal \{ width: min\(var\(--janela-m\),/);
    expect(css).toMatch(/\.ms-modal\.modal-catalogo \{ max-width: var\(--janela-g\);/);
  });
  it('o que tem dono não mudou: trilho na tela, detalhe em 728, ambientação em 980', () => {
    expect(css).toMatch(/\.ms-modal\.ms-com-trilho \{\s*width: calc\(calc\(100vw \/ var\(--uz, 1\)\) - 48px\) !important; max-width: none !important;/);
    expect(css).toMatch(/\.ms-modal\.modal-best-detalhe \{ max-width: 728px; \}/);
    expect(css).toMatch(/\.modal-best-detalhe\.modal-ambientacao \{ max-width: 980px; \}/);
    expect(css).toMatch(/data-tabela="magias"\]\) \{ max-width: 1240px; \}/);
  });
  it('confirmar e escolher em P: os convites e o "Dar a ficha"', () => {
    const conv = ler('../05-convites/convites.jsx');
    expect((conv.match(/lang=\{lang\} size="sm"/g) || []).length).toBe(5);
    expect(ler('../08-personagens/personagens.jsx')).toMatch(/`Dar \$\{nomePj\} para`\}\n\s*lang=\{lang\} size="sm"/);
  });
});
