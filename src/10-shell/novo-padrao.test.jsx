/* "Nova ambientação" e "Novo compêndio" (02/12/2026): os tipos de cada grupo,
   o pedido de criação que a página ouve, e o campo Tipo. */
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup, act } from '@testing-library/react';
import React from 'react';
import '../01-core/select-pill.jsx';
import './novo-padrao.jsx';

afterEach(() => { cleanup(); window.__novoPedido = null; });

function Pagina({ secao, onAbrir }) {
  window.useNovoPedido(secao, onAbrir, true);
  return null;
}

describe('novo padrão', () => {
  it('os tipos dependem de quem olha', () => {
    const s = (l) => l.map((t) => t.secao);
    expect(s(window.tiposDeNovo('ambientacao', { admin: false }))).toEqual(['lugares', 'cidades', 'locais', 'npcs']);
    expect(s(window.tiposDeNovo('ambientacao', { admin: true }))).toEqual(['lugares', 'cidades', 'locais', 'npcs', 'entidades', 'grupos']);
    expect(s(window.tiposDeNovo('ambientacao', { jogador: true }))).toEqual(['lugares', 'cidades', 'locais', 'npcs', 'memorias']);
    expect(window.tiposDeNovo('compendio', { admin: false })).toHaveLength(0);
    expect(s(window.tiposDeNovo('compendio', { admin: true }))).toEqual(['criaturas', 'itens', 'magias', 'tecnicas', 'habilidades']);
    expect(window.grupoDoNovo('magias')).toBe('compendio');
    expect(window.grupoDoNovo('cena')).toBeNull();
  });
  it('a página montada ouve o pedido dela, e só o dela', () => {
    let aberto = 0;
    render(<Pagina secao="cidades" onAbrir={() => { aberto += 1; }} />);
    act(() => window.pedirNovo('locais'));
    expect(aberto).toBe(0);
    act(() => window.pedirNovo('cidades'));
    expect(aberto).toBe(1);
  });
  it('o pedido feito antes de a página montar vale quando ela chega', () => {
    let aberto = 0;
    window.pedirNovo('grupos');
    render(<Pagina secao="grupos" onAbrir={() => { aberto += 1; }} />);
    expect(aberto).toBe(1);
    expect(window.__novoPedido).toBeNull();
  });
});
