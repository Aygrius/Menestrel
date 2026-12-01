/* ============================================================
   rodada-no-trilho.test.jsx — a rodada mora no trilho de cima
   ============================================================
   "No campo de batalha, arena, treino, etc, o trilho superior vai aparecer
   inline com 'rodada 1', e centralizado com ele." (usuário, 01/12/2026)

   Com a vaga #batalha-rodada-vaga na tela (trilho do Mestre, da Arena e do
   Jogador), o tabuleiro põe a rodada nela; sem a vaga, a rodada segue
   flutuando no topo do campo.
   ============================================================ */
import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import '../01-core/copy.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import './batalha.jsx';
import './tabuleiro.jsx';

let Tabuleiro;
beforeAll(() => { Tabuleiro = window.TabuleiroBatalha; });
afterEach(cleanup);

const token = { tipo: 'criatura', ref_id: 't', inst_id: 't', nome: 'Haalin', pos: { x: 10, y: 10 }, status: 'ativo',
  ef: 10, ef_max: 10, eh: 8, eh_max: 8, ar: 0, ar_max: 0, vb: 20, pa_rest: 1, pa_max: 1 };
const props = (extra) => ({
  entradas: [{ p: token, i: 0 }], meta: {}, podeSelecionar: () => false, alcanceDe: () => null,
  onMover: () => false, salvando: false, isEn: false, tb: {}, abrirTip: null, fecharTip: null, rodada: 3, ...extra,
});

describe('a rodada no trilho', () => {
  it('com a vaga no trilho, "Rodada 3" entra nela, na mesma linha das ações', () => {
    render(
      <div className="batalha-trilho">
        <span id="batalha-rodada-vaga" className="batalha-rodada-vaga" />
        <div className="best-header-acoes" />
        {React.createElement(Tabuleiro, props())}
      </div>
    );
    const vaga = document.getElementById('batalha-rodada-vaga');
    expect(vaga.querySelector('.batalha-rodada-flut').textContent).toBe('Rodada 3');
    expect(document.querySelector('.batalha-topo-flut')).toBeNull();
  });

  it('o treino vai junto para a vaga', () => {
    render(<div><span id="batalha-rodada-vaga" />{React.createElement(Tabuleiro, props({ treino: true }))}</div>);
    expect(document.querySelectorAll('#batalha-rodada-vaga .batalha-rodada-flut')).toHaveLength(2);
  });

  it('sem a vaga, a rodada segue flutuando no campo', () => {
    render(React.createElement(Tabuleiro, props()));
    expect(document.querySelector('.batalha-topo-flut .batalha-rodada-flut').textContent).toBe('Rodada 3');
  });
});
