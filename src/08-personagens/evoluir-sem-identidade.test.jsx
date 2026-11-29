/* ============================================================
   evoluir-sem-identidade.test.jsx — o Evoluir abre só o que muda
   ============================================================
   "Quando um personagem clica no menu evoluir, não vai aparecer a aba
    identidade no modal, apenas atributos e armas, que são as informações
    que ele pode alterar." (usuário, 29/11/2026)
   ============================================================ */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, cleanup, act, fireEvent } from '@testing-library/react';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../10-shell/shell.jsx';
import './personagens.jsx';
import fs from 'node:fs';
import path from 'node:path';

// Supabase falso mínimo: lê vazio e guarda o que for gravado em personagens.
let gravados;
beforeEach(() => {
  gravados = [];
  const box = (tabela) => {
    const b = {
      select: () => b, eq: () => b, in: () => b, order: () => b, limit: () => b, single: () => b,
      range: () => Promise.resolve({ data: [], error: null }),
      update: (p) => { gravados.push({ tabela, op: 'update', payload: p }); return b; },
      insert: (p) => { gravados.push({ tabela, op: 'insert', payload: p }); return b; },
      then: (ok, f) => Promise.resolve({ data: [], error: null }).then(ok, f),
    };
    return b;
  };
  window.supabaseClient = {
    from: box,
    rpc: async () => ({ data: [], error: null }),
    auth: { getSession: async () => ({ data: { session: { user: { id: 'u' } } } }) },
  };
});
afterEach(cleanup);

const PJ = {
  id: 'p1', user_id: 'u', nome: 'Thalia', sobrenome: '', raca: 'Humano', genero: 'Feminino',
  reino: 'Verrogar', profissao: 'Mago', experiencia: 0, data_nasc: { dia: 3, mes: 2, ano: 1180 },
  intelecto_base: 0, aura_base: 0, carisma_base: 0, forca_base: 0, fisico_base: 0, agilidade_base: 0, percepcao_base: 0,
  habilidades: {}, magias: { luz: 1 }, tecnicas: {}, grupos_armas: {}, aprimoramentos: {}, caracterizacao: {},
};

async function montar(props) {
  render(<div className="menestrel-ui"><window.NovoPersonagemModal lang="pt" onClose={() => {}} onSaved={() => {}} {...props} /></div>);
  await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
}
// As fases do topo e o passo atual (23/10/2026: os tracinhos viraram fases com nome).
const passos = () => [...document.querySelectorAll('.wiz-fase')].map((b) => b.getAttribute('aria-label'))
  .concat([...document.querySelectorAll('.wiz-passo-nome')].map((s) => s.textContent));

describe('Evoluir: só Atributos e Armas', () => {
  it('o Evoluir não tem a fase Identidade', async () => {
    await montar({ personagemExistente: PJ, soEvolucao: true });
    expect([...document.querySelectorAll('.wiz-fase')].map((b) => b.getAttribute('aria-label'))).toEqual(['Atributos', 'Armas']);
  });
  it('o Editar segue com a Identidade', async () => {
    await montar({ personagemExistente: PJ, isMaster: true });
    expect([...document.querySelectorAll('.wiz-fase')].map((b) => b.getAttribute('aria-label'))).toEqual(['Identidade', 'Atributos', 'Armas']);
  });
  it('o Evoluir da ficha abre o modo de evolução', () => {
    const fonte = fs.readFileSync(path.resolve(__dirname, './personagens.jsx'), 'utf8');
    expect(fonte).toContain('() => { setEvoluindo(true); setToEdit(pjAtivoObj); }');
    expect(fonte).toContain('soEvolucao={evoluindo}');
  });
});
