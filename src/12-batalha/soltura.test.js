/* AS DUAS SAÍDAS DO PRESO (04/12/2026) — usuário: "Para sair de condições em
   que o personagem está preso em batalha, pode usar a habilidade 'escapar' e a
   técnica de combate 'remover debilitações', a diferença é que para sair usando
   escapar, é preciso tirar no mínimo o mesmo nível de resultado, com a técnica,
   pode ser um nível a menos." */
import { describe, it, expect, beforeAll } from 'vitest';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../01-core/tecnicas-efeito.jsx';
import '../01-core/magias-efeito.jsx';
import '../02-shell/dado-d20.jsx';
import './batalha.jsx';
import './tabuleiro.jsx';

let M;
beforeAll(() => { M = window.MotorBatalha; });

// Preso por um Prender que tirou Difícil (q 4).
const preso = () => ({ inst_id: 'a', nome: 'Yuldrous', status: 'ativo',
  status_temp: [{ id: 'tec_prender', nome: 'Prender (Difícil)', rodadas_rest: 3,
    escapar_q: 4, escapar_nome: 'Difícil', efeito: { tipo: 'preso', valor: true } }] });

describe('soltura do preso', () => {
  it('Escapar: precisa do mesmo resultado de quem prendeu', () => {
    expect(M.estaPreso(M.soltarSeEscapou(preso(), 'Escapar', 3))).toBe(true);
    expect(M.estaPreso(M.soltarSeEscapou(preso(), 'Escapar', 4))).toBe(false);
  });
  it('Remover Debilitação: um resultado abaixo já solta', () => {
    expect(M.estaPreso(M.soltarPelaTecnica(preso(), 'remover_debilitacao', 2))).toBe(true);
    expect(M.estaPreso(M.soltarPelaTecnica(preso(), 'remover_debilitacao', 3))).toBe(false);
  });
  it('outra técnica não solta', () => {
    expect(M.estaPreso(M.soltarPelaTecnica(preso(), 'pugilato', 7))).toBe(true);
  });
  it('o resultado que solta, com o nome, para a nota do painel', () => {
    expect(M.resultadoQueSolta(preso(), 0)).toMatchObject({ q: 4, pt: 'Difícil' });
    expect(M.resultadoQueSolta(preso(), 1)).toMatchObject({ q: 3, pt: 'Médio' });
  });
  it('preso, só a técnica que solta segue liberada', () => {
    expect(M.ehTecnicaDeSoltura({ key: 'remover_debilitacao' })).toBe(true);
    expect(M.ehTecnicaDeSoltura({ key: 'pugilato' })).toBe(false);
    expect(M.podeUsarTecnicaAgora(preso())).toBe(false);          // sem catálogo, nada
    expect(M.podeUsarTecnicaAgora({ status_temp: [] })).toBe(true);
  });
});
