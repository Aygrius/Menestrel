/* ============================================================
   data-nasc-travada.test.jsx — a data de nascimento não se edita depois
   ============================================================
   Pedido do usuário (12/09/2026): "os inputs de data de nascimento não devem
   ficar disponíveis para editar depois de criar o personagem, pode bloquear
   (mesmo para o mestre)".

   Exceção guardada aqui também: personagem antigo SEM data. A Identidade só
   avança com data preenchida, então travar um campo vazio deixaria a edição
   impossível de salvar.
   ============================================================ */
import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import { render, cleanup, act } from '@testing-library/react';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../10-shell/shell.jsx';
import './personagens.jsx';

beforeAll(() => {
  const box = () => {
    const b = {
      select: () => b, eq: () => b, in: () => b, order: () => b, limit: () => b,
      range: () => Promise.resolve({ data: [], error: null }),
      then: (ok, f) => Promise.resolve({ data: [], error: null }).then(ok, f),
    };
    return b;
  };
  window.supabaseClient = { from: box, rpc: async () => ({ data: [], error: null }) };
});
afterEach(cleanup);

const PJ = { id: 'p1', user_id: 'u', nome: 'Thalia', raca: 'Humano', profissao: 'Guerreiro', reino: 'Verrogar', experiencia: 0 };

async function montar(props) {
  render(<div className="menestrel-ui"><window.NovoPersonagemModal lang="pt" onClose={() => {}} onSaved={() => {}} {...props} /></div>);
  await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
  /* Desde 22/10/2026 o seletor do mundo é UM campo que abre o calendário
     (antes: pílulas de dia e mês e um input de ano). Travar o campo trava tudo. */
  return { campo: document.querySelector('button.fdp-campo') };
}

describe('data de nascimento', () => {
  it('na criação, os campos ficam livres', async () => {
    const { campo } = await montar({});
    expect(campo).toBeTruthy();
    expect(campo.disabled).toBe(false);
  });

  it('ao editar, trava — inclusive para o Mestre', async () => {
    const { campo } = await montar({ personagemExistente: { ...PJ, data_nasc: { dia: 3, mes: 2, ano: 1180 } }, isMaster: true });
    expect(campo.disabled).toBe(true);
    // dd/mm/aaaa desde 27/12/2026 (usuário: "O seletor de data de nascimento terá o padrão 11/01/1990 de data").
    expect(campo.textContent).toContain('03/02/1180');
  });

  it('personagem antigo sem data pode preencher uma vez', async () => {
    const { campo } = await montar({ personagemExistente: { ...PJ, data_nasc: null }, isMaster: true });
    expect(campo.disabled).toBe(false);
  });
});
