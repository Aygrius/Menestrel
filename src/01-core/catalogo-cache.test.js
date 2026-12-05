/* ============================================================
   catalogo-cache.test.js — item 5 da avaliação de 04/12/2026
   ============================================================
   Usuário (05/12/2026): "Faça o 5." O catálogo de itens (1.909 linhas,
   2,5 MB de JSON, duas páginas) era baixado inteiro por cada tela que o usa —
   ficha, inventário, loja, batalha, estoque, bestiário — sem cache: abrir a
   ficha e ir à Loja eram duas cargas completas, e entrar na batalha, outra.
   Agora fetchCatalogoCompleto guarda a carga por 5 minutos, e o editor de
   catálogo a derruba quando grava.
   ============================================================ */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import './helpers.jsx';
import './inventario-helpers.jsx';

const original = globalThis.supabaseClient;
afterEach(() => { globalThis.supabaseClient = original; window.invalidarCatalogo(); });

/* Um cliente que conta as idas ao banco e devolve `linhas` (ou o erro). */
function cliente(linhas, erro) {
  const c = { idas: 0 };
  c.from = () => {
    const q = {
      select: () => q, eq: () => q, order: () => q,
      range: async () => { c.idas += 1; return erro ? { data: null, error: erro } : { data: linhas, error: null }; },
    };
    return q;
  };
  return c;
}

describe('fetchCatalogoCompleto guarda a carga', () => {
  beforeEach(() => { window.invalidarCatalogo(); });

  it('duas telas, uma ida ao banco — e cada uma recebe a SUA lista', async () => {
    const c = cliente([{ slug: 'adaga' }, { slug: 'mochila' }]);
    globalThis.supabaseClient = c;
    const [a, b] = await Promise.all([window.fetchCatalogoCompleto(), window.fetchCatalogoCompleto()]);
    const d = await window.fetchCatalogoCompleto();
    expect(c.idas).toBe(1);
    expect(a.data.map((x) => x.slug)).toEqual(['adaga', 'mochila']);
    expect(a.data).not.toBe(b.data);      // ordenar ou filtrar a lista de uma tela não mexe na da outra
    a.data.pop();
    expect(d.data).toHaveLength(2);
  });

  it('o editor de catálogo derruba o cache', async () => {
    const c = cliente([{ slug: 'adaga' }]);
    globalThis.supabaseClient = c;
    await window.fetchCatalogoCompleto();
    window.invalidarCatalogo();
    await window.fetchCatalogoCompleto();
    expect(c.idas).toBe(2);
  });

  it('carga que falhou não fica guardada', async () => {
    const ruim = cliente(null, { message: 'rede fora' });
    globalThis.supabaseClient = ruim;
    const r = await window.fetchCatalogoCompleto();
    expect(r.error).toBeTruthy();
    await window.fetchCatalogoCompleto();
    expect(ruim.idas).toBe(2);
  });

  it('outro cliente (outra sessão, outro teste) não herda a carga', async () => {
    const um = cliente([{ slug: 'adaga' }]);
    globalThis.supabaseClient = um;
    await window.fetchCatalogoCompleto();
    const dois = cliente([{ slug: 'espada' }]);
    globalThis.supabaseClient = dois;
    const r = await window.fetchCatalogoCompleto();
    expect(dois.idas).toBe(1);
    expect(r.data[0].slug).toBe('espada');
  });
});
