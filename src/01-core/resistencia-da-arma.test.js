/* A arma tem a resistência do catálogo (04/12/2026, usuário: "Na página
   'Ficha' está faltando mostrar a barra de resistência das armas."). A metade
   da absorção é regra da armadura; a arma, sem absorção, dava 0. */
import { describe, it, expect } from 'vitest';
import './inventario-helpers.jsx';

describe('resistenciaDaPeca da arma', () => {
  it('vem da coluna resistencia do catálogo', () => {
    expect(window.resistenciaDaPeca({ slug: 'arco' }, { slug: 'arco', grupo: 'Armas', resistencia: 7 })).toBe(7);
    expect(window.durabilidadeDaPeca({ slug: 'arco', res: 3 }, { slug: 'arco', grupo: 'Armas', resistencia: 7 }))
      .toEqual({ max: 7, atual: 3, quebrada: false });
  });
  it('a armadura segue com a metade da absorção', () => {
    expect(window.resistenciaDaPeca({ slug: 'elmo' }, { slug: 'elmo', grupo: 'Armaduras', absorcao: 5, resistencia: 99 })).toBe(3);
  });
});
