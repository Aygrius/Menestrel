/* ============================================================
   faixas-de-carga.test.js — o que o peso custa (07/11/2026)
   ============================================================
   "Se um personagem tem 10/31, quer dizer que ele não pode passar de 31. A
    porcentagem ocupada que vai aplicar os efeitos de peso." As faixas
   aprovadas pelo usuário no mesmo dia (Velocidade em porcentagem; defesa e
   Agilidade entram; fome, sede e sono aceleram; bloqueio acima de 100%):
     0–50 nada · 51–75 Vel −25%, Def −1 · 76–90 Vel −50%, Def −2, Agi −2,
     consumo +25% · 91–100 Vel −75%, Def −4, Agi −2, consumo +50%, sem ação
     extra · >100 nada entra.
   ============================================================ */
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import './constants.jsx';
import './helpers.jsx';
import './inventario-helpers.jsx';
import './game-data.jsx';
import './clima-desgaste.jsx';
import '../07-inventario/inventario.jsx';

let W;
beforeAll(() => { W = window; });

/* A REGRA NOVA (03/12/2026, usuário: "Entre 0 e 25 carregado = Nenhuma
   penalidade. Entre 26 e 50 = -10 velocidade e -5 defesa. Entre 51 e 75 = -13
   velocidade e -7 defesa. Acima de 76 = -15 velocidade e -10 defesa";
   respondendo: velocidade em pontos, e os extras saem). */
describe('as faixas (peso carregado)', () => {
  it('cada peso cai na faixa da regra', () => {
    expect([0, 25, 26, 50, 51, 75, 76, 100, 130].map((p) => W.faixaDeCarga(p).id))
      .toEqual(['leve', 'leve', 'carregado', 'carregado', 'pesado', 'pesado', 'no_limite', 'no_limite', 'no_limite']);
  });

  it('a Velocidade cai em pontos, nunca abaixo de zero', () => {
    expect(W.velocidadeComCarga(20, W.faixaDeCarga(20))).toBe(20);
    expect(W.velocidadeComCarga(20, W.faixaDeCarga(40))).toBe(10);
    expect(W.velocidadeComCarga(20, W.faixaDeCarga(60))).toBe(7);
    expect(W.velocidadeComCarga(20, W.faixaDeCarga(90))).toBe(5);
    expect(W.velocidadeComCarga(12, W.faixaDeCarga(90))).toBe(0);
  });

  it('a defesa por faixa; os extras saíram', () => {
    const f = (p) => W.faixaDeCarga(p);
    expect([f(20).defesa, f(40).defesa, f(60).defesa, f(90).defesa]).toEqual([0, 5, 7, 10]);
    expect([f(90).agilidade, f(90).consumoPct, f(90).semAcaoExtra]).toEqual([0, 0, false]);
  });

  // "O tooltip vai mostrar apenas a situação atual" (03/12/2026, usuário).
  it('o balão da barra diz só a situação de agora, pelo peso', () => {
    expect(W.situacaoDaCarga(10, false)).toEqual({ titulo: 'Peso 0–25', efeito: 'Nenhuma penalidade' });
    expect(W.situacaoDaCarga(60, false)).toEqual({ titulo: 'Peso 51–75', efeito: '−13 velocidade e −7 defesa' });
    expect(W.situacaoDaCarga(90, false)).toEqual({ titulo: 'Peso 76 ou mais', efeito: '−15 velocidade e −10 defesa' });
  });
});

describe('as habilidades de Agilidade', () => {
  const HABS = { furt: { key: 'furt', ajuste: 'agilidade', grupo: 'Subterfúgio' } };
  const tot = (pesado) => W.totalHabilidadeComCondicoes('furt', { furt: 3 }, { agilidade: 2 }, {}, HABS, { pesado });
  it('a carga não tira mais das habilidades de Agilidade', () => {
    expect(tot(95)).toBe(tot(10));
  });
});

describe('fome, sede e sono andam mais rápido', () => {
  it('+25% e +50% sobre a parte do tempo', () => {
    const d = (pct) => W.decaimentoPorHoras({}, 12, 4, null, null, pct);
    // 4 h de 50/24 (fome) e 75/24 (sede) desde 03/12/2026, × 1,25 e × 1,5.
    expect(d(0)).toMatchObject({ nutricao: 8.3333, hidratacao: 12.5 });
    expect(d(25)).toMatchObject({ nutricao: 10.4167, hidratacao: 15.625 });
    expect(d(50)).toMatchObject({ nutricao: 12.5, hidratacao: 18.75 });
  });
});

describe('acima de 100% nada entra', () => {
  const CAT = { pedra: { slug: 'pedra', ocupa: 5 }, pena: { slug: 'pena', ocupa: 0.1 } };
  // Capacidade com Força 0 e Físico 0 = 10.
  it('ganhar o que passa de 100% é barrado', () => {
    const antes = [{ instanceId: 'a', slug: 'pedra', quantidade: 1 }];
    const depois = [...antes, { instanceId: 'b', slug: 'pedra', quantidade: 2 }];
    expect(W.cargaEstourouCom(antes, depois, CAT, 0, 0)).toBe(true);
  });
  it('dentro do limite, e largar ou reorganizar acima dele, passam', () => {
    const antes = [{ instanceId: 'a', slug: 'pedra', quantidade: 1 }];
    expect(W.cargaEstourouCom(antes, [...antes, { instanceId: 'b', slug: 'pena', quantidade: 1 }], CAT, 0, 0)).toBe(false);
    const cheio = [{ instanceId: 'a', slug: 'pedra', quantidade: 3, equipado: true }];
    expect(W.cargaEstourouCom(cheio, [{ ...cheio[0], equipado: false }], CAT, 0, 0)).toBe(false);
  });
  it('a gravação central, a compra e a transferência conferem', () => {
    const conc = readFileSync(resolve(__dirname, 'inventario-concorrencia.jsx'), 'utf8');
    expect(conc.match(/await cargaEstoura\(pjId,/g)).toHaveLength(2);
    expect(readFileSync(resolve(__dirname, '../07-inventario/loja.jsx'), 'utf8')).toMatch(/motivo: 'carga_maxima'/);
    expect(readFileSync(resolve(__dirname, '../11-ficha/ficha.jsx'), 'utf8')).toMatch(/recebimentoEstouraCarga\(pjDestinoId/);
  });
});
