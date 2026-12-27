/* estatisticas-batalha.test.js — 29/11/2026
   "quem provocou mais dano, quem sofreu mais, etc. … sugestão de ganho de
   experiência por esforço. Esforço não quer dizer necessariamente matar ou
   causar dano, mas participação em batalha, curar um amigo, etc." */
import { describe, it, expect } from 'vitest';
import './estatisticas-batalha.jsx';

const W = window;

const parts = [
  { inst_id: 'pj:1', tipo: 'pj', ref_id: 1, nome: 'Aldren', status: 'ativo' },
  { inst_id: 'pj:2', tipo: 'pj', ref_id: 2, nome: 'Galadar', status: 'ativo' },
  { inst_id: 'pj:3', tipo: 'pj', ref_id: 3, nome: 'Lamarc', status: 'desmaiado' },
  { inst_id: 'cri:9', tipo: 'criatura', ref_id: 9, nome: 'Orc', estagio: 4, status: 'morto' },
];
const log = [
  { rodada: 1, acao: 'arma', autor_inst_id: 'pj:1', alvo_inst_id: 'cri:9', dano: 12, resultado: 'M' },
  { rodada: 1, acao: 'arma', autor_inst_id: 'cri:9', alvo_inst_id: 'pj:3', dano: 9, resultado: 'D', critico: true },
  { rodada: 2, acao: 'apoio', autor_tipo: 'pj', autor_ref_id: 2, autor_nome: 'Galadar', alvo_tipo: 'pj', alvo_ref_id: 3, alvo_nome: 'Lamarc', fase_evocacao: 'resolveu', cura_total: 8 },
  { rodada: 2, acao: 'arma', autor_inst_id: 'pj:1', alvo_inst_id: 'cri:9', resultado: 'FC', dano_self: 2 },
  { rodada: 3, acao: 'arma', autor_inst_id: 'pj:1', alvo_inst_id: 'cri:9', fx_alvos: { 'cri:9': { eh: 3, ef: 7 } }, resultado: 'A' },
];

describe('estatisticasDaBatalha', () => {
  const est = W.estatisticasDaBatalha(log, parts, {});
  const de = (nome) => est.combatentes.find((c) => c.nome === nome);
  it('dano causado e sofrido, com o detalhe por alvo quando há', () => {
    expect(de('Aldren').dano_causado).toBe(22);
    expect(de('Orc').dano_sofrido).toBe(22);
    expect(de('Lamarc').dano_sofrido).toBe(9);
    expect(de('Aldren').dano_sofrido).toBe(2);   // a falha crítica
  });
  it('a cura conta para quem curou e quem recebeu, achando pela entrada antiga', () => {
    expect(de('Galadar').cura_dada).toBe(8);
    expect(de('Lamarc').cura_recebida).toBe(8);
  });
  it('destaques, rodadas e resultado', () => {
    expect(est.rodadas).toBe(3);
    expect(est.resultado).toBe('vitoria');
    expect(est.destaques.mais_dano.nome).toBe('Aldren');
    expect(est.destaques.mais_curou.nome).toBe('Galadar');
    expect(de('Aldren').falhas_criticas).toBe(1);
    expect(de('Orc').criticos).toBe(1);
  });
  it('a XP reparte o total: quem curou ganha mesmo sem causar dano', () => {
    expect(est.xp_total_padrao).toBe(4);   // o estágio do Orc que caiu
    const xp = W.xpSugerida(est, 100);
    const soma = xp.reduce((s, l) => s + l.xp, 0);
    expect(soma).toBe(100);
    expect(xp.find((l) => l.nome === 'Galadar').xp).toBeGreaterThan(0);
    // Lamarc não agiu, mas aguentou dano: leva pouco, e menos que quem lutou.
    const lam = xp.find((l) => l.nome === 'Lamarc').xp;
    expect(lam).toBeGreaterThan(0);
    expect(lam).toBeLessThan(xp.find((l) => l.nome === 'Galadar').xp);
  });
});

describe('quem saiu do campo também entra (29/11/2026)', () => {
  it('o enviado que já partiu aparece, do lado de quem o invocou', () => {
    const lista = [
      { inst_id: 'pj:2', tipo: 'pj', ref_id: 2, nome: 'Galadar', status: 'ativo' },
      { inst_id: 'cri:9', tipo: 'criatura', ref_id: 9, nome: 'Mocna', estagio: 30, status: 'ativo' },
    ];
    const reg = [
      { rodada: 2, acao: 'arma', autor_inst_id: 'inv:5:abc', autor_tipo: 'criatura', autor_ref_id: 5, autor_nome: 'Enviado', alvo_inst_id: 'cri:9', dano: 14, resultado: 'M' },
    ];
    const est = window.estatisticasDaBatalha(reg, lista, {});
    const env = est.combatentes.find((c) => c.nome === 'Enviado');
    expect(env).toBeTruthy();
    expect(env.dano_causado).toBe(14);
    expect(env.lado).toBe('aliados');
  });
});

/* TREINO NÃO SUGERE EXPERIÊNCIA (27/12/2026, usuário: "Não há sugestão de
   experiência para treinos"). Teste de fonte: o fim da batalha marca as
   estatísticas do treino e a janela não monta a seção. */
describe('treino não sugere experiência', async () => {
  const { readFileSync } = await import('node:fs');
  const ler = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  it('o fim da batalha de treino marca as estatísticas', () => {
    expect(ler('./batalha.jsx')).toMatch(/if \(_est && treino\) _est\.treino = true;/);
  });
  it('a janela só mostra a seção para o Mestre e fora do treino', () => {
    expect(ler('./estatisticas-batalha.jsx')).toMatch(/\{ehMestre && !estat\.treino && <section className="est-xp">/);
  });
});
