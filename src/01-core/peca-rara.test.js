// A marca do material fora da luta e a peça rara do saque e da compra (30/12/2026).
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';

beforeAll(async () => {
  await import('./game-data.jsx');
  await import('./inventario-helpers.jsx');
});

const CAT = {
  espada: { slug: 'espada', dano: 5 }, elmo: { slug: 'elmo', defesa: 2, slot_equip: 'cabeca' },
  manto: { slug: 'manto', slot_equip: 'costas' }, pao: { slug: 'pao' },
  garra: { slug: 'garra', dano: 3, grupo_armas: 'Livre' }, cajado: { slug: 'cajado', dano: 2, magico: true },
};

describe('a marca na peça que não luta', () => {
  it('cada peça tem um papel', () => {
    expect(window.papelDaMarca(CAT.espada)).toBe('bate');
    expect(window.papelDaMarca(CAT.elmo)).toBe('apara');
    expect(window.papelDaMarca(CAT.manto)).toBe('protege');
    expect(window.papelDaMarca(CAT.pao)).toBe(null);
  });
  it('roupa de dragão protege do Calor', () => {
    expect(window.protecaoDaMarca('Místico').key).toBe('calor');
    expect(window.protecaoDaMarca('Celestial').key).toBe('frio');
    expect(window.protecaoDaMarca('Animal')).toBe(null);
  });
  it('a proteção entra nas vestidas, e soma por peça', () => {
    const itens = [
      { slug: 'manto', contra: 'Místico', vestido: true }, { slug: 'manto', contra: 'Místico', equipado: true },
      { slug: 'manto', contra: 'Místico' }, { slug: 'elmo', contra: 'Místico', vestido: true },
    ];
    expect(window.protecoesVestidas(itens, CAT)).toEqual({ calor: 20 });
  });
});

describe('a peça rara', () => {
  it('só arma, defesa e peça de vestir aceitam; natural e mágico não', () => {
    expect(['espada', 'elmo', 'manto', 'pao', 'garra', 'cajado'].map((s) => window.pecaAceitaMarca(CAT[s])))
      .toEqual([true, true, true, false, false, false]);
  });
  it('o sorteio da criatura é sempre o mesmo, e raro', () => {
    const slugs = ['espada', 'elmo', 'pao'];
    let saiu = 0;
    for (let i = 0; i < 4000; i += 1) {
      const a = window.pecaRaraDaCriatura(77, 'cri-' + i, slugs, CAT);
      expect(window.pecaRaraDaCriatura(77, 'cri-' + i, slugs, CAT)).toEqual(a);
      if (a) { saiu += 1; expect(['espada', 'elmo']).toContain(a.slug); }
    }
    expect(saiu).toBeGreaterThan(120);   // 5% de 4000 = 200
    expect(saiu).toBeLessThan(290);
    expect(window.pecaRaraDaCriatura(77, 'cri-1', ['pao'], CAT)).toBe(null);
  });
  it('quanto mais forte a criatura, maior a chance', () => {
    expect(window.chancePecaRaraPorEstagio(1)).toBe(0.01);
    expect(window.chancePecaRaraPorEstagio(12)).toBe(0.12);
    expect(window.chancePecaRaraPorEstagio(45)).toBe(0.30);
    expect(window.chancePecaRaraPorEstagio(null)).toBe(0.05);
    const conta = (est) => { let n = 0; for (let i = 0; i < 3000; i += 1) if (window.pecaRaraDaCriatura(5, 'x' + i, ['espada'], CAT, est)) n += 1; return n; };
    expect(conta(2)).toBeLessThan(conta(10));
    expect(conta(10)).toBeLessThan(conta(30));
  });
  it('na compra, uma chance por compra', () => {
    expect(window.pecaRaraNaCompra(CAT.espada, () => 0.5)).toBe(null);
    expect(window.pecaRaraNaCompra(CAT.espada, () => 0.01)).toBe('Celestial');
    expect(window.pecaRaraNaCompra(CAT.pao, () => 0.01)).toBe(null);
  });
  it('a marca vai em UMA unidade, que sai da pilha', () => {
    const inv = { itens: [{ instanceId: 'a', slug: 'espada', quantidade: 3, containerId: 'm' }, { instanceId: 'b', slug: 'espada', quantidade: 1, equipado: true }] };
    const r = window.marcarPecaRara(inv, 'espada', 'Morto', () => 'novo');
    expect(r.itens).toEqual([
      { instanceId: 'a', slug: 'espada', quantidade: 2, containerId: 'm' },
      { instanceId: 'b', slug: 'espada', quantidade: 1, equipado: true },
      { instanceId: 'novo', slug: 'espada', quantidade: 1, containerId: 'm', contra: 'Morto' },
    ]);
    expect(window.marcarPecaRara({ itens: [{ instanceId: 'x', slug: 'elmo', quantidade: 1 }] }, 'elmo', 'Morto').itens[0].contra).toBe('Morto');
    expect(window.marcarPecaRara(inv, 'manto', 'Morto')).toBe(null);
  });
  it('o saque e a compra entregam a peça', () => {
    const bat = readFileSync('src/12-batalha/batalha.jsx', 'utf8');
    expect(bat.match(/rara = await entregarPecaRara\(/g).length).toBe(2);
    expect(readFileSync('src/07-inventario/loja.jsx', 'utf8')).toMatch(/pecaRaraNaCompra\(catalogoBySlug\[slug\]\)/);
  });
});

describe('a chance de cair no saque', () => {
  let F;
  beforeAll(async () => { await import('../09-bestiario/criatura-formulas.jsx'); F = window.CriaturaFormulas; });
  it('sem chance, ou sem a criatura da luta, cai sempre', () => {
    expect(F.chanceDeCair({ slug: 'x' })).toBe(100);
    expect(F.chanceDeCair({ slug: 'x', chance: 25 })).toBe(25);
    expect(F.chanceDeCair({ slug: 'x', chance: 0 })).toBe(100);
    expect(F.caiuNoSaque(null, { slug: 'x', chance: 1 }, 0)).toBe(true);
    expect(F.saqueDisponivel([{ slug: 'x', slot: 'mochila', qtd: 2, chance: 1 }], {})).toEqual([{ slug: 'x', qtd: 2 }]);
  });
  it('o sorteio é o mesmo a cada leitura e segue a chance', () => {
    const e = { slug: 'couro', slot: 'mochila', qtd: 3, chance: 25 };
    let caiu = 0;
    for (let i = 0; i < 8000; i += 1) {
      const sem = { batalhaId: 91, instId: 'cri:5:1767000000000:' + i + ':k9x2a' };
      const r = F.caiuNoSaque(sem, e, 2);
      expect(F.caiuNoSaque(sem, e, 2)).toBe(r);
      if (r) caiu += 1;
    }
    expect(caiu / 8000).toBeGreaterThan(0.22);
    expect(caiu / 8000).toBeLessThan(0.28);
  });
  it('o que não caiu some da lista; a entrada cai inteira', () => {
    const eq = [{ slug: 'espada', slot: 'mao_d' }, { slug: 'couro', slot: 'mochila', qtd: 3, chance: 50 }];
    const vistos = new Set();
    for (let i = 0; i < 60; i += 1) {
      const r = F.saqueDisponivel(eq, {}, { batalhaId: 1, instId: 'c' + i });
      expect(r[0]).toEqual({ slug: 'espada', qtd: 1 });
      vistos.add(r.length === 2 ? r[1].qtd : 0);
    }
    expect([...vistos].sort()).toEqual([0, 3]);
  });
});

describe('a chance no editor da criatura', () => {
  it('cada item tem a sua linha abaixo da grade, e 100 não se grava', () => {
    const src = readFileSync('src/09-bestiario/catalogo-editor.jsx', 'utf8');
    expect(src).toMatch(/<ChanceDeCair valor=\{F\.chanceDeCair\(e\)\}/);
    expect(src).toMatch(/n >= 1 && n < 100 \? \{ \.\.\.resto, chance: n \} : resto/);
  });
});

describe('mãos e pés na ficha', () => {
  it('a peça abre a janela dela direto, com o Voltar para a região', () => {
    const src = readFileSync('src/11-ficha/ficha.jsx', 'utf8');
    expect(src).toMatch(/const REGIOES_ITEM_DIRETO = \['mao', 'pe'\];/);
    expect(src).toMatch(/if \(it && REGIOES_ITEM_DIRETO\.includes\(regiaoDoClique\)\) \{\r?\n\s*setVoltarPara\(\{ regiao: regiaoDoClique, peca: it\.instanceId \}\);\r?\n\s*setAcaoFicha\(null\);\r?\n\s*setDetalheCintoId\(it\.instanceId\);/);
  });
});
