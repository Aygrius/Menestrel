/* ============================================================
   jogadores-ficha.test.jsx — editar e excluir a ficha pelo card
   ============================================================
   Usuário (08/11/2026): "Para editar ou excluir uma ficha, será necessário
   clicar no card em 'jogadores'." O card de quem entrou com um personagem
   abre o leque com Editar ficha e Excluir ficha; o convite ainda sem
   ninguém segue copiando o código.
   ============================================================ */
import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import { render, cleanup, fireEvent, waitFor } from '@testing-library/react';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../01-core/quadro-tabela.jsx';
import '../10-shell/shell.jsx';
import '../07-inventario/inventario.jsx';
import '../05-convites/convites.jsx';
import { fakeSupabase } from '../test/fake-supabase.js';

const stubOriginal = globalThis.supabaseClient;
afterEach(() => { cleanup(); globalThis.supabaseClient = stubOriginal; });

const CONVITES = [
  { id: 1, codigo: 'ABC123', status: 'usado', status_real: 'usado', usado_por: 'u-ana', usado_por_nome: 'Ana',
    personagem_id: 7, personagem_nome: 'Lirael', usado_em: '2026-11-01', expira_em: '2026-11-08' },
  { id: 2, codigo: 'XYZ789', status: 'ativo', status_real: 'ativo', usado_por: null, personagem_id: null,
    expira_em: '2026-11-15' },
];

let View;
beforeAll(() => { View = window.ConvitesHistoriaView; expect(View).toBeTypeOf('function'); });

function montar() {
  globalThis.supabaseClient = fakeSupabase({
    personagens: [{ id: 7, nome: 'Lirael', foto_url: null, user_id: 'u-ana' }],
    __rpc: { listar_convites_da_historia: CONVITES },
  });
  return render(<div className="menestrel-ui"><View historia={{ id: 9 }} t={window.COPY ? window.COPY.pt : { convites: { mng: {}, status: {} } }}
    lang="pt" onClose={() => {}} onChanged={() => {}} /></div>);
}

/* 28/12/2026, usuário: 'Na página "jogadores" não tem leque ao clicar sob um
   convite. O botão de "gerar convite" é um botão escrito.' Editar e excluir a
   ficha são dois ícones na ponta da linha; o leque de 08/11 saiu. */
describe('Jogadores: a ficha pela linha, sem leque', () => {
  it('clicar na linha de quem já entrou não abre leque nenhum', async () => {
    const { container } = montar();
    await waitFor(() => expect(container.querySelector('[data-pj="7"]')).toBeTruthy());
    fireEvent.click(container.querySelector('[data-pj="7"]').closest('tr'));
    expect(document.querySelector('[data-acao-leque]')).toBeNull();
  });

  it('a linha com personagem tem Editar ficha e Excluir ficha na ponta', async () => {
    const { container } = montar();
    await waitFor(() => expect(container.querySelector('[data-pj="7"]')).toBeTruthy());
    const linha = container.querySelector('[data-pj="7"]').closest('tr');
    expect([...linha.querySelectorAll('[data-acao-ficha]')].map((b) => b.getAttribute('aria-label'))).toEqual(['Editar ficha', 'Excluir ficha']);
  });

  it('o convite sem personagem não abre leque e mantém a lixeira dele', async () => {
    const { container } = montar();
    await waitFor(() => expect(container.querySelectorAll('.convite-cartao').length).toBe(2));
    const semPj = [...container.querySelectorAll('.convite-cartao')].find((a) => !a.dataset.pj).closest('tr');
    fireEvent.click(semPj);
    expect(document.querySelector('[data-acao-leque]')).toBeNull();
    expect(semPj.querySelector('.jog-lixeira')).toBeTruthy();
    expect(semPj.querySelector('[data-acao-ficha]')).toBeNull();
  });

  it('gerar convite é um botão escrito, não o + redondo', async () => {
    const { container } = montar();
    await waitFor(() => expect(container.querySelector('.jog-gerar')).toBeTruthy());
    expect(container.querySelector('.jog-gerar').textContent.trim()).toBe('Gerar convite');
    expect(container.querySelector('.cartoes-barra .best-botao-novo')).toBeNull();
  });
});
