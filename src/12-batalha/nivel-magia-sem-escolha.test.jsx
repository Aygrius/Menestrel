/* ============================================================
   nivel-magia-sem-escolha.test.jsx — a barra sem nível escolhido (22/12/2026)
   ============================================================
   Usuário: 'Porque não consigo evocar magia "Oferenda" como Yuldrous? O botão
   diz para selecionar o nível.' A janela da ficha abre sem nível (03/12/2026),
   e a barra pintava o maior como escolhido: tocar nele não avisava ninguém, e
   com um nível só o ponto ficava desativado — a magia nunca saía.
   ============================================================ */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/game-data.jsx';
import '../01-core/magias-efeito.jsx';
import './batalha.jsx';

describe('NivelMagiaBarra sem nível escolhido', () => {
  afterEach(cleanup);
  const ponto = (n) => document.querySelector(`[data-nivel="${n}"]`);
  const montar = (props) => {
    const onChange = vi.fn();
    render(<window.NivelMagiaBarra onChange={onChange} {...props} />);
    return onChange;
  };

  it('um nível só: não vem marcado e dá para escolher', () => {
    const cb = montar({ niveis: [1], valor: null });
    expect(ponto(1).getAttribute('aria-checked')).toBe('false');
    expect(ponto(1).disabled).toBe(false);
    fireEvent.click(ponto(1));
    expect(cb).toHaveBeenCalledWith(1);
  });

  it('vários níveis: nenhum marcado, e o maior é escolhível', () => {
    const cb = montar({ niveis: [1, 3], valor: null });
    expect(document.querySelector('.on, .alcancado')).toBeNull();
    expect(document.querySelector('.nivel-barra-cheio').style.width).toBe('0%');
    fireEvent.click(ponto(3));
    expect(cb).toHaveBeenCalledWith(3);
  });

  it('com nível dado (a batalha), segue como era', () => {
    montar({ niveis: [1], valor: 1 });
    expect(ponto(1).getAttribute('aria-checked')).toBe('true');
    expect(ponto(1).disabled).toBe(true);
  });
});
