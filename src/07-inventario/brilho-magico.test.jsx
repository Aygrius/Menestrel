/* O brilho de diamante da peça mágica (02/12/2026): o degrau é o bônus da
   peça (+1…+9); mágica pelo catálogo, sem bônus, brilha no +1; comum não brilha. */
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import '../01-core/inventario-helpers.jsx';
import './inventario.jsx';

describe('brilho de diamante', () => {
  it('o degrau segue o bônus da peça', () => {
    const f = window.nivelDoBrilhoMagico;
    expect(f({ magico: false }, {})).toBe(0);
    expect(f({ magico: true }, {})).toBe(1);
    [1, 3, 5, 7, 9].forEach((b) => expect(f({}, { bonus: b })).toBe(b));
    expect(f({}, { bonus: 4 })).toBe(0);   // fora da escada da Sagração
  });

  it('mais faíscas e a classe do degrau conforme o bônus', () => {
    const B = window.BrilhoMagico;
    [[1, 1], [3, 2], [5, 3], [7, 4], [9, 5]].forEach(([nivel, n]) => {
      const { container, unmount } = render(<B nivel={nivel} />);
      const raiz = container.querySelector('.mn-brilho');
      expect(raiz.classList.contains('mn-brilho--' + nivel)).toBe(true);
      expect(raiz.getAttribute('aria-hidden')).toBe('true');
      expect(container.querySelectorAll(".mn-brilho-faisca:not(.mn-brilho-faisca--miuda)").length).toBe(n);
      expect(container.querySelectorAll(".mn-brilho-faisca--miuda").length).toBe(n + 1);
      expect(container.querySelector(".mn-brilho-lamina")).toBeNull();
      unmount();
    });
  });

  it('o ícone do item só leva a camada quando há brilho', () => {
    const I = window.ItemIcone;
    expect(render(<I cat={null} icon="ti-box" />).container.querySelector('.mn-brilho')).toBeNull();
    expect(render(<I cat={null} icon="ti-box" brilho={5} />).container.querySelector('.mn-brilho--5')).not.toBeNull();
  });
});
