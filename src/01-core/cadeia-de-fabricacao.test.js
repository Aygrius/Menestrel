// O nível do item na cadeia e a ferramenta que não se gasta (30/12/2026).
import { describe, it, expect, beforeAll } from 'vitest';

beforeAll(async () => { await import('./fabricacao.jsx'); });

const R = [
  { resultado_slug: 'lenha', materiais: [{ slug: 'madeira', qtd: 10 }, { slugs: ['machado', 'espada'], qtd: 1, ferramenta: true, sem_desgaste: true, nome: 'Arma de corte' }] },
  { resultado_slug: 'flecha', materiais: [{ slug: 'lenha', qtd: 1 }, { slugs: ['pena', 'pena_mistica'], qtd: 2, nome: 'Penas' }, { slug: 'ferro', qtd: 1 }] },
  { resultado_slug: 'ferro', materiais: [{ slug: 'minerio', qtd: 10 }, { slug: 'forja', qtd: 1, ferramenta: true }] },
];

describe('a cadeia de fabricação', () => {
  it('madeira é primário, lenha secundário, flecha terciário', () => {
    expect(window.nivelNaCadeia('madeira', R)).toBe(1);
    expect(window.nivelNaCadeia('lenha', R)).toBe(2);
    expect(window.nivelNaCadeia('flecha', R)).toBe(3);
    expect(window.nomeDoNivel(1)).toBe('Primário');
    expect(window.nomeDoNivel(3)).toBe('Terciário');
  });

  it('a ferramenta não sobe o nível', () => {
    expect(window.nivelNaCadeia('ferro', R)).toBe(2);
  });

  it('a arma de corte serve empunhada e não perde uso', () => {
    const itens = [
      { instanceId: 'a', slug: 'madeira', quantidade: 10 },
      { instanceId: 'b', slug: 'machado', quantidade: 1, equipado: true },
    ];
    expect(window.conferirMateriais(R[0], itens).ok).toBe(true);
    const depois = window.consumirMateriais(itens, R[0]);
    const machado = depois.find((i) => i.slug === 'machado');
    expect(machado).toEqual(itens[1]);
    expect(depois.find((i) => i.slug === 'madeira')).toBeUndefined();
  });

  it('sem a arma, não fabrica', () => {
    expect(window.conferirMateriais(R[0], [{ instanceId: 'a', slug: 'madeira', quantidade: 10 }]).ok).toBe(false);
  });
});

describe('o nível guardado para as janelas', () => {
  it('só tem nível o item que está na cadeia', () => {
    window.guardarCadeia(R);
    expect(window.nivelGuardado('madeira')).toBe(1);
    expect(window.nivelGuardado('pena_mistica')).toBe(1);
    expect(window.nivelGuardado('flecha')).toBe(3);
    expect(window.nivelGuardado('machado')).toBeNull();
    expect(window.nivelGuardado('quadro')).toBeNull();
  });
});

describe('o material que dá bônus à peça (30/12/2026)', () => {
  const COURO = { resultado_slug: 'couro_curtido', materiais: [{ slugs: ['couro_animal', 'couro_mistico', 'couro_podre'], qtd: 2, nome: 'Couros' }] };
  const BOTA = { resultado_slug: 'bota', materiais: [{ slug: 'couro_curtido', qtd: 2 }] };
  const hab = {};
  const fab = (itens, r, contra) => window.fabricar(itens, r, hab, true, 0, () => 'novo', [r.resultado_slug], undefined, contra);

  it('a variante diz a classe; o comum não', () => {
    expect(window.contraDoMaterial('couro_mistico')).toBe('Morto');
    expect(window.contraDoMaterial('osso_podre')).toBe('Celestial');
    expect(window.contraDoMaterial('oleo_draconico')).toBe('Místico');
    expect(window.contraDoMaterial('couro_animal')).toBeNull();
    expect(window.contraDoMaterial('pena_mistica')).toBeNull();
  });

  it('só oferece a classe que fecha a quantidade', () => {
    const itens = [{ instanceId: 'a', slug: 'couro_animal', quantidade: 2 }, { instanceId: 'b', slug: 'couro_mistico', quantidade: 2 }, { instanceId: 'c', slug: 'couro_podre', quantidade: 1 }];
    expect(window.classesDaReceita(COURO, itens)).toEqual(['Morto']);
  });

  it('pedida a classe, gasta o material dela e a peça herda; atravessa o intermediário', () => {
    const itens = [{ instanceId: 'a', slug: 'couro_animal', quantidade: 2 }, { instanceId: 'b', slug: 'couro_mistico', quantidade: 2 }];
    const r = fab(itens, COURO, 'Morto');
    expect(r.ok).toBe(true);
    expect(r.itens.find((i) => i.slug === 'couro_animal').quantidade).toBe(2);
    expect(r.itens.find((i) => i.slug === 'couro_mistico')).toBeUndefined();
    const couro = r.itens.find((i) => i.slug === 'couro_curtido');
    expect(couro.contra).toBe('Morto');
    const r2 = fab([{ ...couro, quantidade: 2 }], BOTA, 'Morto');
    expect(r2.itens.find((i) => i.slug === 'bota').contra).toBe('Morto');
  });

  it('sem pedido, o comum vai primeiro e a peça sai comum', () => {
    const itens = [{ instanceId: 'b', slug: 'couro_mistico', quantidade: 2 }, { instanceId: 'a', slug: 'couro_animal', quantidade: 2 }];
    const r = fab(itens, COURO, null);
    expect(r.itens.find((i) => i.slug === 'couro_mistico').quantidade).toBe(2);
    expect(r.itens.find((i) => i.slug === 'couro_curtido').contra).toBeUndefined();
  });

  it('classe pedida sem material que feche: peça comum', () => {
    const itens = [{ instanceId: 'a', slug: 'couro_animal', quantidade: 2 }];
    expect(fab(itens, COURO, 'Morto').itens.find((i) => i.slug === 'couro_curtido').contra).toBeUndefined();
  });
});
