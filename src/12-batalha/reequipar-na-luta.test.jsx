/* ============================================================
   reequipar-na-luta.test.jsx — o equipamento muda no meio da luta (28/12/2026)
   ============================================================
   Usuário: "Eu quero que equipar um escudo durante a batalha surta efeito, e
   se o personagem de fato trocar de escudo ou armadura em combate? Inclusive,
   se uma armadura ou escudo são quebrados, o sistema precisa atualizar isso."
   ============================================================ */
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import '../01-core/copy.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../01-core/tecnicas-efeito.jsx';
import '../01-core/magias-efeito.jsx';
import './batalha.jsx';
import './tabuleiro.jsx';

const aqui = dirname(fileURLToPath(import.meta.url));
let fonte;
beforeAll(() => { fonte = readFileSync(resolve(aqui, 'batalha.jsx'), 'utf8'); });

const peca = (id, extra = {}) => ({ instanceId: id, slug: id, res: 4, res_max: 4, abs: 3, def: 1, ...extra });
const VELHO = {
  tipo: 'pj', ref_id: 1, inst_id: 'pj:1', nome: 'Eco', ef: 12, ef_max: 30, eh: 5, eh_max: 20, pos: { x: 3, y: 4 }, atual: true,
  status: 'ativo', defesa_sigla: 'L', defesa_valor: 2, ar: 6, ar_max: 6, res: 8, res_max: 8,
  armadura_pecas: [peca('peitoral'), peca('elmo')], conjunto_bonus: null, carga_pct: 20, sem_acao_extra: false,
};

describe('reequiparSnapshot', () => {
  const R = () => window.reequiparSnapshot;

  it('o escudo posto na mão entra na defesa, na absorção e nas peças; o estado da luta fica', () => {
    const novo = { ...VELHO, ef: 30, eh: 20, pos: null, atual: false, defesa_sigla: 'M', defesa_valor: 5, ar_max: 10, res_max: 14,
      armadura_pecas: [peca('peitoral'), peca('elmo'), peca('escudo', { res: 6, res_max: 6, abs: 4, def: 3 })], carga_pct: 35 };
    const out = R()(VELHO, novo);
    expect([out.defesa_sigla, out.defesa_valor, out.ar_max, out.ar, out.res, out.res_max]).toEqual(['M', 5, 10, 10, 14, 14]);
    expect(out.armadura_pecas.map((pc) => pc.instanceId)).toEqual(['peitoral', 'elmo', 'escudo']);
    expect(out.carga_pct).toBe(35);
    // Energias, posição e vez são da luta.
    expect([out.ef, out.eh, out.pos, out.atual]).toEqual([12, 5, { x: 3, y: 4 }, true]);
  });

  it('a peça que já quebrou nesta luta continua quebrada e fora da conta', () => {
    const quebrado = { ...VELHO, defesa_valor: 1, ar: 3, ar_max: 3, res: 2,
      armadura_pecas: [peca('peitoral', { res: 0, quebrada: true }), peca('elmo', { res: 2 })] };
    // A ficha ainda diz peitoral inteiro (o desgaste só vai para ela no fim da luta).
    const novo = { ...VELHO, defesa_valor: 5, ar_max: 10, res_max: 14,
      armadura_pecas: [peca('peitoral'), peca('elmo'), peca('escudo', { res: 6, res_max: 6, abs: 4, def: 3 })] };
    const out = R()(quebrado, novo);
    expect(out.armadura_pecas.map((pc) => [pc.instanceId, pc.res, !!pc.quebrada])).toEqual([['peitoral', 0, true], ['elmo', 2, false], ['escudo', 6, false]]);
    expect(out.defesa_valor).toBe(4);   // 5 − 1 do peitoral quebrado
    expect(out.ar_max).toBe(7);         // 10 − 3
    expect(out.res).toBe(8);            // 2 + 6
  });

  it('a peça quebrada do conjunto leva o bônus dele; tirar a armadura zera a absorção', () => {
    const quebrado = { ...VELHO, armadura_pecas: [peca('peitoral', { res: 0, quebrada: true, conjunto: 'leve-livre' }), peca('elmo', { conjunto: 'leve-livre' })] };
    const novo = { ...VELHO, defesa_valor: 6, ar_max: 12, conjunto_bonus: { conjunto: 'leve-livre', abs: 2, def: 1 },
      armadura_pecas: [peca('peitoral', { conjunto: 'leve-livre' }), peca('elmo', { conjunto: 'leve-livre' })] };
    const out = R()(quebrado, novo);
    expect([out.defesa_valor, out.ar_max, out.conjunto_bonus]).toEqual([4, 7, null]);   // 6 − 1 − 1 · 12 − 3 − 2
    const nu = R()(VELHO, { ...VELHO, defesa_valor: 0, ar_max: 0, res_max: 0, armadura_pecas: [] });
    expect([nu.defesa_valor, nu.ar_max, nu.ar, nu.res, nu.armadura_pecas]).toEqual([0, 0, 0, 0, []]);
  });

  it('a absorção acima do máximo (o elixir) se mantém na troca', () => {
    const out = R()({ ...VELHO, ar: 9 }, { ...VELHO, ar_max: 10, defesa_valor: 5, armadura_pecas: VELHO.armadura_pecas });
    expect(out.ar).toBe(13);
  });

  it('a assinatura só muda quando muda o que está no corpo ou nas mãos', () => {
    const A = window.assinaturaDoEquipamento;
    const pj = (itens) => ({ inventario: { itens } });
    const base = [{ instanceId: 'a', slot: 'mao_d', equipado: true }, { instanceId: 'b', quantidade: 3 }];
    expect(A(pj(base))).toBe(A(pj([{ instanceId: 'b', quantidade: 1 }, { instanceId: 'a', slot: 'mao_d', equipado: true }])));
    expect(A(pj(base))).not.toBe(A(pj([...base, { instanceId: 'e', slot: 'mao_e', equipado: true }])));
    expect(A(pj(base))).not.toBe(A(pj([{ instanceId: 'a', slot: 'mao_d', equipado: true, quebrada: true }])));
  });

  /* 28/12/2026, usuário: "Armas e Escudos podem ser trocados 1 vez por rodada
     sem consumir ação, trocar armadura consome sempre 1 ação." */
  it('mãos: a primeira troca da rodada é de graça; armadura: sempre 1 ação', () => {
    const C = window.custoDaTroca, K = window.cobrarTroca;
    const pj = (itens) => ({ inventario: { itens } });
    const espada = { instanceId: 'espada', slot: 'mao_d', equipado: true };
    const escudo = { instanceId: 'escudo', slot: 'mao_e', equipado: true };
    const elmo = { instanceId: 'elmo', slot: 'cabeca', equipado: true };
    const p = { tipo: 'pj', pa_rest: 2 };
    // Pôs o escudo: de graça, e a rodada fica marcada.
    const t1 = C(pj([espada, elmo]), pj([espada, escudo, elmo]), p, 3);
    expect(t1).toEqual({ maos: true, corpo: false, custo: 0 });
    const p1 = K(p, t1, 3);
    expect([p1.pa_rest, p1.troca_maos_rodada]).toEqual([2, 3]);
    // Segunda troca de mãos na mesma rodada: 1 ação. Na rodada seguinte, de graça de novo.
    expect(C(pj([espada, escudo, elmo]), pj([espada, elmo]), p1, 3).custo).toBe(1);
    expect(C(pj([espada, escudo, elmo]), pj([espada, elmo]), p1, 4).custo).toBe(0);
    // Tirar o elmo: 1 ação, mesmo sem ter trocado nada antes.
    const t2 = C(pj([espada, elmo]), pj([espada]), p, 3);
    expect(t2).toEqual({ maos: false, corpo: true, custo: 1 });
    expect(K(p, t2, 3).pa_rest).toBe(1);
    // Nada mudou no corpo nem nas mãos (só a mochila): não custa nem marca.
    expect(C(pj([espada, elmo]), pj([espada, elmo, { instanceId: 'pocao' }]), p, 3)).toEqual({ maos: false, corpo: false, custo: 0 });
  });

  it('com o catálogo, só peça de armadura custa ação: anel e mochila não', () => {
    const C = window.custoDaTroca;
    const cat = { elmo: { categoria_equip: 'armadura' }, anel: { categoria_equip: 'acessorio' } };
    const pj = (itens) => ({ inventario: { itens } });
    const elmo = { instanceId: 'e1', slug: 'elmo', slot: 'cabeca', equipado: true };
    const anel = { instanceId: 'a1', slug: 'anel', slot: 'anel', equipado: true };
    expect(C(pj([elmo]), pj([elmo, anel]), { pa_rest: 1 }, 1, cat)).toEqual({ maos: false, corpo: false, custo: 0 });
    expect(C(pj([elmo, anel]), pj([anel]), { pa_rest: 1 }, 1, cat)).toEqual({ maos: false, corpo: true, custo: 1 });
    // Quebrar não é trocar: muda a assinatura (a luta se atualiza), mas não custa.
    const quebrado = { ...elmo, quebrada: true };
    expect(window.assinaturaDoEquipamento(pj([elmo]))).not.toBe(window.assinaturaDoEquipamento(pj([quebrado])));
    expect(C(pj([elmo]), pj([quebrado]), { pa_rest: 1 }, 1, cat)).toEqual({ maos: false, corpo: false, custo: 0 });
  });

  it('peça que só quebrou muda a assinatura (a luta atualiza), mas não custa ação', () => {
    const pj = (itens) => ({ inventario: { itens } });
    const elmo = { instanceId: 'e1', slug: 'elmo', slot: 'cabeca', equipado: true };
    const antes = pj([elmo]), depois = pj([{ ...elmo, quebrada: true }]);
    expect(window.assinaturaDoEquipamento(antes)).not.toBe(window.assinaturaDoEquipamento(depois));
    expect(window.custoDaTroca(antes, depois, { pa_rest: 1 }, 1)).toEqual({ maos: false, corpo: false, custo: 0 });
  });

  it('sem ação na rodada, a troca de armadura fica devendo uma para a próxima', () => {
    const K = window.cobrarTroca;
    const semAcao = K({ tipo: 'pj', pa_rest: 0, pa_max: 2, vb: 10 }, { maos: false, corpo: true, custo: 1 }, 3);
    expect([semAcao.pa_rest, semAcao.pa_divida]).toEqual([0, 1]);
    const nova = window.acoesDaRodadaNova(semAcao);
    expect([nova.pa_rest, nova.pa_divida]).toEqual([1, 0]);
  });

  it('as duas telas ouvem a ficha; a do Mestre refaz o participante', () => {
    expect(fonte).toMatch(/channel\('batalha_fichas_' \+ batalha\.id/);
    expect(fonte).toMatch(/reequiparRef\.current\(id, nova\)/);
    // A linha é relida nas duas telas: o aviso pode vir sem o jsonb grande (TOAST).
    expect(fonte).toMatch(/from\('personagens'\)\.select\('\*'\)\.eq\('id', id\)\.maybeSingle\(\);\s*const cat = catalogosRef\.current;/);
    expect(fonte).toMatch(/from\('personagens'\)\.select\('id, inventario'\)\.eq\('id', pjAtivoId\)/);
    // Na Arena compara-se a ficha em forma com a ficha em forma.
    expect(fonte).toMatch(/custoDaTroca\(cat\.pjById && cat\.pjById\[pjId\], pronta, velho, rodadaRef\.current, cat\.catalogoBySlug\)/);
    expect(fonte).toMatch(/channel\('batalha_minha_ficha_' \+ batalha\.id/);
  });
});
