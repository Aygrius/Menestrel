/* ============================================================
   magia-forma.test.js — a magia descrita por campos (01/12/2026)
   ============================================================
   Usuário: "Magia direta é aquela que não se pode resistir, são magias de
   ataque. Magia indireta, é aquelas que podem ser resistidas, magias de
   interpretação." A direta tem elemento, dano base, área e multiplicador:
   "Bola de Fogo, é elemento fogo, seu dano base é 12, sua área diz ao redor
   do alvo o dano será aplicado e seu multiplicador é 6 (a cada nível seu dano
   base aumenta 6)". Respostas: multiplicador por nível da lista (1, 3, 5, 7,
   9 → 12, 18, 24, 30, 36); área em metros; dano E condições; os textos dos
   níveis não são mais lidos.
   ============================================================ */
import { describe, it, expect, beforeAll } from 'vitest';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../01-core/condicoes.jsx';
import './batalha.jsx';
import './tabuleiro.jsx';

let M;
beforeAll(() => { M = window.MotorBatalha; expect(M.alvosNaAreaDoGolpe).toBeTypeOf('function'); });

const BOLA = {
  key: 'bola_de_fogo', nome: 'Bola de Fogo', forma: 'Direta', elemento: 'fogo',
  dano_base: -12, multiplicador: 6, area: 3, alvos: 1, duracao: '2 rodadas',
  nivel_1: 'Causa 99 de dano de água.',   // o texto não manda mais
  condicoes: [{ chave: 'velocidade', valor: -2, rodadas: 2 }],
};
const lutador = (nome, extra) => ({
  tipo: 'pj', ref_id: nome, inst_id: nome, nome, ordem: 1, status: 'ativo', vb: 20,
  pa_max: 2, pa_rest: 2, ef: 20, ef_max: 20, eh: 0, eh_max: 0, ar: 0, ar_max: 0,
  karma: 0, karma_max: 0, res: 0, res_max: 0, status_temp: [], ...extra,
});

describe('magia direta', () => {
  it('o dano sobe o multiplicador a cada nível da lista', () => {
    expect([1, 3, 5, 7, 9].map((n) => M.danoMagiaNoNivel(BOLA, n))).toEqual([12, 18, 24, 30, 36]);
  });
  it('não se resiste', () => {
    expect(M.exigeResistencia({ ...BOLA, descricao: 'Se o alvo passar num teste de resistência mágica, nada sofre.' })).toBeNull();
  });
  it('dano e condições: a velocidade entra inteira depois do golpe', () => {
    const p = M.aplicarEfeitoMagia(lutador('B'), BOLA, 1, { pularDanoEf: false });
    expect(M.vbEfetivo(p)).toBe(18);
  });
  it('a área pega quem está ao redor do alvo, não quem lançou', () => {
    const arr = [
      lutador('A', { pos: { x: 0, y: 0 } }),
      lutador('B', { pos: { x: 20, y: 20 } }),
      lutador('C', { pos: { x: 23, y: 20 } }),   // 1 casa de borda a borda
      lutador('D', { pos: { x: 30, y: 20 } }),   // longe
      lutador('E', { pos: { x: 20, y: 23 }, status: 'morto' }),
    ];
    expect(M.alvosNaAreaDoGolpe(arr, 0, 1, 3, [])).toEqual([2]);
    expect(M.alvosNaAreaDoGolpe(arr, 0, 1, 3, ['C'])).toEqual([]);
    expect(M.alvosNaAreaDoGolpe(arr, 0, 1, 0, [])).toEqual([]);
  });
});

describe('magia indireta', () => {
  const MEDO = { key: 'medo', nome: 'Medo', forma: 'Indireta', elemento: 'infernal',
    condicoes: [{ chave: 'ataque', valor: -3, rodadas: 2 }] };
  it('não causa dano de golpe e se resiste pela resistência mágica', () => {
    expect(M.danoMagiaNoNivel(MEDO, 5)).toBe(0);
    expect(M.exigeResistencia(MEDO)).toBe('rm');
  });
  it('o efeito são as condições', () => {
    const p = M.aplicarEfeitoMagia(lutador('B'), MEDO, 1);
    expect(M.somaModAtaque(p, 'CM')).toBe(-3);
  });
  it('sem condições e com Forma, o texto dos níveis não vale mais', () => {
    const p = M.aplicarEfeitoMagia(lutador('B'), { key: 'velocidade', nome: 'Velocidade', forma: 'Indireta', nivel_1: 'Aumente 5 de velocidade.' }, 1);
    expect(M.vbEfetivo(p)).toBe(20);
  });
});

describe('magia de invocação (01/12/2026)', () => {
  /* "Adicione uma terceira forma de magia, 'invocação' [...] Elemento,
     Criatura (magia nível 1 invoca a criatura mais fraca, assim por diante).
     Por exemplo: Apelo 1 invoca Enviado Menor, Apelo 3 evoca Enviado Tipo I." */
  const APELO = { key: 'apelo_x', nome: 'Apelo', forma: 'Invocação', elemento: 'celestial',
    criaturas_invocadas: 'Enviado Menor, Enviado I, Enviado II' };
  it('o nível escolhe a criatura, da mais fraca para a mais forte', () => {
    expect(M.criaturasDaInvocacao(APELO)).toEqual({ 1: 'Enviado Menor', 3: 'Enviado I', 5: 'Enviado II' });
    const nivel = (n) => M.aplicarEfeitoMagia(lutador('A'), APELO, n).invocacao_pendente.criatura;
    expect([1, 3, 5, 9].map(nivel)).toEqual(['Enviado Menor', 'Enviado I', 'Enviado II', 'Enviado II']);
  });
  it('não ataca, não se resiste e mira quem lança', () => {
    expect(M.danoMagiaNoNivel(APELO, 9)).toBe(0);
    expect(M.exigeResistencia(APELO)).toBeNull();
    expect(M.alvoDaMagiaPorCampos(APELO)).toBe('self');
  });
  it('sem criatura escolhida, nada é invocado', () => {
    expect(M.aplicarEfeitoMagia(lutador('A'), { ...APELO, criaturas_invocadas: '' }, 1).invocacao_pendente).toBeUndefined();
  });
});

describe('valor base com sinal e rodadas da duração (02/12/2026)', () => {
  /* "Dano base" vira "Valor base": negativo é dano, positivo é cura. E as
     condições da magia não têm rodadas próprias: "já temos o campo 'duração'
     que vale para todas as condições". */
  it('positivo cura na EF do alvo e não vira golpe', () => {
    const CURA = { key: 'cura_d', nome: 'Cura D', forma: 'Direta', dano_base: 8, multiplicador: 2 };
    expect(M.danoMagiaNoNivel(CURA, 3)).toBe(0);
    expect(M.valorDiretoNoNivel(CURA, 3)).toBe(10);
    expect(M.aplicarEfeitoMagia(lutador('B', { ef: 5 }), CURA, 3).ef).toBe(15);
  });
  it('as condições duram o que a Duração diz', () => {
    expect(M.rodadasDaDuracao({ duracao: '3 rodadas' })).toBe(3);
    expect(M.rodadasDaDuracao({ duracao: 'Instantânea' })).toBe(1);
    expect(M.rodadasDaDuracao({ duracao: 'Variável' })).toBeNull();
    const p = M.aplicarEfeitoMagia(lutador('B'), { ...BOLA, duracao: '3 rodadas' }, 1);
    expect(p.status_temp.find((s) => s.condicao === 'velocidade').rodadas_rest).toBe(3);
  });
});
