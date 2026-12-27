/* ============================================================
   carne-apodrece.test.js — a carne que apodrece
   ============================================================
   'O item tipo "Carne" apodrece em 24 horas, caso não seja preparado ou se
    transformado em outro tipo de item. Virando carne podre.' (usuário,
   27/12/2026)

   O que este arquivo protege:
     • as cinco carnes de preparo apodrecem; o prato pronto, não;
     • a carne antiga (sem `frescor`) começa com as 24 horas inteiras;
     • no zero a pilha vira Carne Podre no mesmo lugar e na mesma quantidade;
     • à venda não muda;
     • sem carne, volta o MESMO objeto (o compare-and-swap não grava nada);
     • o relógio da mesa chama a regra.
   ============================================================ */
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';

let comCarneApodrecendo, frescorDaCarne, HORAS_DA_CARNE, CARNE_PODRE, RECEITAS_CARNE;

beforeAll(async () => {
  await import('./inventario-helpers.jsx');
  ({ comCarneApodrecendo, frescorDaCarne, HORAS_DA_CARNE, CARNE_PODRE, RECEITAS_CARNE } = window);
});

const carne = (extra = {}) => ({ instanceId: 'c1', slug: 'carne', quantidade: 3, containerId: 'm1', ...extra });

describe('a carne apodrece em 24 horas de relógio', () => {
  it('são 24 horas, e a carne antiga começa com todas', () => {
    expect(HORAS_DA_CARNE).toBe(24);
    expect(frescorDaCarne(carne())).toBe(24);
    expect(frescorDaCarne(carne({ frescor: 7 }))).toBe(7);
    expect(frescorDaCarne({ slug: 'racao', quantidade: 1 })).toBeNull();
  });

  it('a barra do perecível: quanto resta e de quanto; nada para o que não perece', () => {
    expect(window.validadeDoItem(carne({ frescor: 6 }))).toEqual({ resta: 6, total: 24, fracao: 0.25 });
    expect(window.validadeDoItem({ slug: 'racao', quantidade: 1 })).toBeNull();
    // A linha escrita saiu; a janela leva a barra para a pintura.
    const inv = readFileSync('src/07-inventario/inventario.jsx', 'utf8');
    expect(inv).not.toMatch(/Apodrece em/);
    expect(inv).toMatch(/pinturaBarra=/);
  });

  it('as horas saem do frescor da pilha', () => {
    const out = comCarneApodrecendo([carne()], 10);
    expect(out[0]).toMatchObject({ slug: 'carne', quantidade: 3, frescor: 14 });
  });

  it('no zero vira Carne Podre: mesmo lugar, mesma quantidade, sem o contador', () => {
    const out = comCarneApodrecendo([carne({ frescor: 5 })], 5);
    expect(out[0]).toEqual({ instanceId: 'c1', slug: CARNE_PODRE, quantidade: 3, containerId: 'm1' });
    expect(comCarneApodrecendo([carne()], 30)[0].slug).toBe('carne_podre');
  });

  it('toda carne de preparo apodrece; o prato pronto não', () => {
    Object.keys(RECEITAS_CARNE).forEach((slug) => {
      expect(comCarneApodrecendo([carne({ slug })], 24)[0].slug).toBe('carne_podre');
    });
    const pratos = [{ instanceId: 'r1', slug: 'racao', quantidade: 2 }, { instanceId: 'p1', slug: 'carne_podre', quantidade: 1 }];
    expect(comCarneApodrecendo(pratos, 48)).toBe(pratos);
  });

  /* 'Os itens tipo "sangue" também são perecíveis, sangue comum 12 horas,
     sangue titânico 48 horas, os demais 24 horas, depois desse tempo todos
     viram sangue podre.' (usuário, 27/12/2026) */
  it('os sangues: comum 12 h, titânico 48 h, os demais 24 h; todos viram Sangue Podre', () => {
    const prazo = { sangue_animal: 12, sangue_draconico: 48, sangue_celestial: 24, sangue_demoniaco: 24, sangue_mistico: 24 };
    Object.entries(prazo).forEach(([slug, horas]) => {
      const s = { instanceId: 's1', slug, quantidade: 2, containerId: 'f1' };
      expect(window.validadeDoItem(s)).toEqual({ resta: horas, total: horas, fracao: 1 });
      const quase = comCarneApodrecendo([s], horas - 1)[0];
      expect(quase).toMatchObject({ slug, frescor: 1 });
      expect(comCarneApodrecendo([quase], 1)[0]).toEqual({ instanceId: 's1', slug: 'sangue_podre', quantidade: 2, containerId: 'f1' });
    });
    const podre = [{ instanceId: 's2', slug: 'sangue_podre', quantidade: 1 }];
    expect(comCarneApodrecendo(podre, 100)).toBe(podre);
    expect(window.validadeDoItem(podre[0])).toBeNull();
  });

  it('à venda não muda', () => {
    const itens = [carne({ anuncio_id: 9 })];
    expect(comCarneApodrecendo(itens, 48)).toBe(itens);
  });

  it('aceita o { moedas, itens } do alterarInventario e devolve o mesmo objeto sem mudança', () => {
    const semCarne = { moedas: { ouro: 1 }, itens: [{ instanceId: 'e1', slug: 'espada', quantidade: 1 }] };
    expect(comCarneApodrecendo(semCarne, 6)).toBe(semCarne);
    const comCarne = { moedas: { ouro: 1 }, itens: [carne()] };
    expect(comCarneApodrecendo(comCarne, 0)).toBe(comCarne);
    const out = comCarneApodrecendo(comCarne, 6);
    expect(out.moedas).toBe(comCarne.moedas);
    expect(out.itens[0].frescor).toBe(18);
    expect(comCarneApodrecendo(null, 6)).toBeNull();
  });

  it('o relógio da mesa chama a regra na escrita do inventário', () => {
    const shell = readFileSync('src/10-shell/shell.jsx', 'utf8');
    expect(shell).toMatch(/alterarInventario\(pjId, \(inv\) =>\r?\n\s*window\.comCarneApodrecendo\(window\.comDesgasteNosAnimais\(/);
  });
});
