/* ============================================================
   notificacao-perdida.test.jsx — o que chegou com a conexão caída (22/12/2026)
   ============================================================
   Usuário: "As notificações da mesa não estão aparecendo para o mestre. Na
   verdade, estão demorando para aparecer." A aba escondida perde o tempo real
   e a biblioteca só reconecta quando ela volta; o evento gravado no intervalo
   era relido em silêncio: ia para o histórico, sem card, som nem contador.
   ============================================================ */
import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { render, cleanup, act } from '@testing-library/react';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/game-data.jsx';
import '../01-core/magias-efeito.jsx';
import './shell.jsx';

describe('evento gravado com o tempo real caído', () => {
  let original, rows, handler, status;
  beforeAll(() => { original = globalThis.supabaseClient; });
  afterAll(() => { globalThis.supabaseClient = original; });
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  const linha = (id, meta = {}) => ({
    id, created_at: new Date(Date.UTC(2026, 11, 22, 21, 0, id)).toISOString(), tipo: 'teste', texto: 'E' + id, meta,
  });
  const assentar = () => act(async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); });
  const montar = async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-22T22:00:00Z'));
    rows = [linha(1)];
    globalThis.supabaseClient = {
      rpc: vi.fn(async () => ({ data: [...rows], error: null })),
      channel: () => {
        const ch = { on: (_e, _f, cb) => { handler = cb; return ch; }, subscribe: (cb) => { status = cb; return ch; } };
        return ch;
      },
      removeChannel: () => {},
    };
    render(<div id="root"><window.CentralMensagens lang="pt" historiaId={24} ehMestre /></div>);
    await assentar();
  };
  const cards = () => [...document.querySelectorAll('.cm-card')].map((c) => c.textContent.match(/E\d+/)[0]);
  const contador = () => { const b = document.querySelector('.cm-fab-badge'); return b ? b.textContent : null; };
  const voltar = async () => { act(() => { window.dispatchEvent(new CustomEvent('menestrel:voltei')); }); await assentar(); };

  it('a volta da aba mostra o que se perdeu, com card e contador, uma vez só', async () => {
    await montar();
    expect(cards()).toEqual([]);            // o histórico da abertura não vira card
    rows.push(linha(2));
    await voltar();
    expect(cards()).toEqual(['E2']);
    expect(contador()).toBe('1');
    await voltar();
    act(() => handler({ new: linha(2) }));  // o tempo real entrega atrasado o mesmo evento
    expect(cards()).toEqual(['E2']);
    expect(contador()).toBe('1');
  });

  it('o tempo real que reconecta também relê', async () => {
    await montar();
    expect(status).toBeTypeOf('function');
    act(() => status('SUBSCRIBED')); await assentar();
    expect(cards()).toEqual([]);
    act(() => status('CHANNEL_ERROR'));
    rows.push(linha(2));
    act(() => status('SUBSCRIBED')); await assentar();
    expect(cards()).toEqual(['E2']);
  });

  it('muitos perdidos: os 3 últimos viram card, todos contam', async () => {
    await montar();
    [2, 3, 4, 5, 6].forEach((id) => rows.push(linha(id)));
    await voltar();
    expect(cards()).toEqual(['E4', 'E5', 'E6']);
    expect(contador()).toBe('5');
  });

  it('o evento da arena de outra pessoa não vira card nem conta', async () => {
    await montar();
    rows.push(linha(2, { arena_dono: 'outro' }));
    await voltar();
    expect(cards()).toEqual([]);
    expect(contador()).toBeNull();
  });

  it('o pedido antigo ao Mestre, fora das 12 horas, não reaparece como novo', async () => {
    await montar();
    cleanup();
    rows = [{ ...linha(1), created_at: '2026-12-20T10:00:00Z', meta: { pendente: true } }];
    render(<div id="root"><window.CentralMensagens lang="pt" historiaId={24} /></div>);
    await assentar();
    await voltar();
    expect(cards()).toEqual([]);
  });
});
