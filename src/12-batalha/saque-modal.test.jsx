/* ============================================================
   saque-modal.test.jsx — a janela de saque
   ============================================================
   Lista o que a criatura ainda tem (cadastro menos o já saqueado desta
   instância), deixa escolher a quantidade e entrega ao PJ escolhido.
   ============================================================ */
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../09-bestiario/criatura-formulas.jsx';
import '../10-shell/shell.jsx';
import './batalha.jsx';
import './tabuleiro.jsx';

let Saque;
beforeAll(() => { Saque = window.SaqueModal; expect(Saque).toBeTypeOf('function'); });
afterEach(cleanup);

const CAT = {
  espada: { slug: 'espada', nome: 'Espada', grupo: 'Armas' },
  corda: { slug: 'corda', nome: 'Corda', grupo: 'Itens' },
  peitoral: { slug: 'peitoral', nome: 'Peitoral', grupo: 'Armaduras' },
};
const CRIATURA = { id: 7, equipamento: [
  { slug: 'espada', slot: 'arma' }, { slug: 'peitoral', slot: 'peito' }, { slug: 'corda', slot: 'mochila', qtd: 3 },
] };
const alvo = (extra) => ({ tipo: 'criatura', ref_id: 7, inst_id: 'cri:7:a', nome: 'Goblin', status: 'morto', ...extra });
const eco = { tipo: 'pj', ref_id: '66', inst_id: 'pj:66', nome: 'Eco', status: 'ativo' };
const itens = () => Array.from(document.querySelectorAll('.saque-item')).map((li) => li.getAttribute('data-slug'));

const montar = (props) => render(
  <div className="menestrel-ui">
    <Saque alvo={alvo()} criatura={CRIATURA} catalogoBySlug={CAT} saqueadores={[eco]}
      isEn={false} lang="pt" onPegar={async () => ({})} onClose={() => {}} {...props} />
  </div>,
);

describe('SaqueModal', () => {
  it('lista tudo o que a criatura tem', () => {
    montar();
    expect(itens()).toEqual(['espada', 'peitoral', 'corda']);
  });

  it('esconde o que já saiu desta instância', () => {
    montar({ alvo: alvo({ saqueado: { espada: 1, corda: 3 } }) });
    expect(itens()).toEqual(['peitoral']);
  });

  it('Pegar entrega ao PJ, na quantidade escolhida', async () => {
    const onPegar = vi.fn(async () => ({}));
    montar({ onPegar });
    const corda = document.querySelector('[data-slug="corda"]');
    fireEvent.click(corda.querySelector('[aria-label="Um a mais"]'));
    fireEvent.click(corda.querySelector('.saque-pegar'));
    await vi.waitFor(() => expect(onPegar).toHaveBeenCalledWith(eco, 'corda', 2, 0));   // 0 = nada tirado antes (08/11/2026)
  });

  it('erro na gravação aparece na janela', async () => {
    montar({ onPegar: async () => ({ error: new Error('sem permissão') }) });
    fireEvent.click(document.querySelector('[data-slug="espada"] .saque-pegar'));
    expect((await screen.findByRole('alert')).textContent).toBe('sem permissão');
  });

  it('nada sobrando diz isso', () => {
    montar({ criatura: { id: 7, equipamento: [] } });
    expect(screen.getByText('Nada para saquear.')).toBeTruthy();
  });
});

/* 08/11/2026: arma natural (grupo Livre) não se saqueia. */
describe('SaqueModal — sem armas naturais', () => {
  it('a Garra da criatura não aparece para pegar', () => {
    render(<div className="menestrel-ui"><window.SaqueModal
      alvo={{ inst_id: 'x', nome: 'Haalin', saqueado: {} }}
      criatura={{ equipamento: [{ slug: 'garra', slot: 'arma' }, { slug: 'corda', slot: 'mochila', qtd: 1 }] }}
      catalogoBySlug={{ garra: { slug: 'garra', nome: 'Garra', grupo_armas: 'Livre' }, corda: { slug: 'corda', nome: 'Corda' } }}
      saqueadores={[]} isEn={false} lang="pt" onPegar={async () => ({})} onClose={() => {}} /></div>);
    expect(document.querySelector('[data-slug="garra"]')).toBeNull();
    expect(document.querySelector('[data-slug="corda"]')).toBeTruthy();
  });
});

// 30/11/2026: "A armadura natural não será um item saqueado."
describe('SaqueModal — sem armadura natural', () => {
  it('a peça do conjunto natural não aparece para pegar', () => {
    render(<div className="menestrel-ui"><window.SaqueModal
      alvo={{ inst_id: 'x', nome: 'Lobo', saqueado: {} }}
      criatura={{ equipamento: [{ slug: 'pele_grossa_dorso', slot: 'dorso' }, { slug: 'corda', slot: 'mochila', qtd: 1 }] }}
      catalogoBySlug={{ pele_grossa_dorso: { slug: 'pele_grossa_dorso', nome: 'Pele Grossa do Dorso', grupo: 'Armaduras', conjunto: 'leve-natural' },
        corda: { slug: 'corda', nome: 'Corda' } }}
      saqueadores={[]} isEn={false} lang="pt" onPegar={async () => ({})} onClose={() => {}} /></div>);
    expect(document.querySelector('[data-slug="pele_grossa_dorso"]')).toBeNull();
    expect(document.querySelector('[data-slug="corda"]')).toBeTruthy();
  });
});

// 30/11/2026: "Em treinamento não há espólio, então nenhum item pode ser coletado dos inimigos."
describe('treino não tem saque', () => {
  it('toda porta do saque na tela confere a batalha de treino', () => {
    const fonte = require('node:fs').readFileSync(require('node:path').resolve(__dirname, './batalha.jsx'), 'utf8');
    expect((fonte.match(/!batalha\.treinamento && saqueadoresDe\(/g) || []).length).toBe(1);
    expect(fonte).toMatch(/catalogos && !batalha\.treinamento && p && saqueadoresDe\(/);
    expect((fonte.match(/!batalha\.treinamento && podeSaquear\(/g) || []).length).toBe(2);
    expect(fonte).toMatch(/saqueDe && catalogos && !batalha\.treinamento/);
    expect(fonte).toMatch(/batalha\.treinamento \|\| !podeSaquear\(meuParticipante, alvo\)/);
  });
});
