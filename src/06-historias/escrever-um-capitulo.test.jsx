/* ESCREVER SÓ O CAPÍTULO DA FOLHA (02/12/2026, usuário: 'Ao clicar em
   "escrever", será possível alterar apenas o texto daquele capítulo
   selecionado'). A janela de editar a história abre só com o texto dele: sem
   abas, sem "Adicionar capítulo", sem título, data, mover ou remover. */
import { describe, it, expect, afterEach, beforeAll } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../10-shell/shell.jsx';
import './historias.jsx';

afterEach(cleanup);
beforeAll(() => {
  // A janela busca os reinos da mesa ao abrir: um banco mudo basta aqui.
  const q = { select: () => q, eq: () => q, is: () => q, in: () => q, order: () => q, maybeSingle: () => Promise.resolve({ data: null, error: null }),
    then: (ok) => Promise.resolve({ data: [], error: null }).then(ok) };
  window.supabaseClient = { rpc: async () => ({ data: [], error: null }), from: () => q };
});

const HIST = {
  id: 1, titulo: 'A Torre', mestre_id: 'm1', protagonista_ids: [], capitulos: [
    { id: 'c1', titulo: 'A Estrada', texto: 'Partimos ao amanhecer.' },
    { id: 'c2', titulo: 'A Ponte', texto: 'O rio subiu.' },
  ],
};

describe('Escrever um capítulo', () => {
  it('só o texto do capítulo escolhido', () => {
    render(<window.NovaHistoriaModal t={window.COPY.pt} lang="pt" personagens={[]}
      currentUserId="m1" historiaExistente={HIST} paginaInicial="capitulos" soCapitulo={2}
      onClose={() => {}} onSaved={() => {}} />);
    const areas = document.querySelectorAll('textarea');
    expect(areas).toHaveLength(1);
    expect(areas[0].value).toBe('O rio subiu.');
    expect(document.body.textContent).toMatch(/A Ponte/);
    expect(document.querySelector('.form-abas-barra')).toBeNull();
    expect(document.querySelector('.hist-cap-row')).toBeNull();
    fireEvent.change(areas[0], { target: { value: 'O rio levou a ponte.' } });
    expect(document.querySelector('textarea').value).toBe('O rio levou a ponte.');
  });
});

/* O "Novo capítulo" (02/12/2026, usuário: 'O modal de "novo capítulo" é apenas
   um modal para escolher título, data, local e o texto'). */
describe('Novo capítulo', () => {
  it('só título, data, local e texto do capítulo em branco', () => {
    render(<window.NovaHistoriaModal t={window.COPY.pt} lang="pt" personagens={[]}
      currentUserId="m1" historiaExistente={HIST} paginaInicial="capitulos" novoCapitulo
      onClose={() => {}} onSaved={() => {}} />);
    expect(document.querySelector('.form-abas-barra')).toBeNull();
    expect(document.querySelector('.hist-cap-row')).toBeNull();
    const novo = document.querySelector('.hist-cap-novo');
    expect(novo).toBeTruthy();
    expect(novo.querySelectorAll('textarea')).toHaveLength(1);
    expect(novo.querySelector('textarea').value).toBe('');
    expect(novo.querySelector('input[type="text"]').value).toBe('');
    expect(novo.textContent).toMatch(/Local/);
    expect(document.body.textContent).toMatch(/Novo capítulo/);
  });
});
