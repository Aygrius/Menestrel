/* ============================================================
   atividades-menu.test.jsx — Atividades no trilho, em lista suspensa
   ============================================================
   "O menu 'atividades' terá uma lista suspensa, ao clicar, abrirá um modal
    com a explicação sobre a atividade e um botão para confirmar no modal,
    parecido com o modal de usar magia." (usuário, 29/11/2026)
   ============================================================ */
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import { render, cleanup, act } from '@testing-library/react';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/clima-desgaste.jsx';
import '../01-core/fabricacao.jsx';
import '../01-core/game-data.jsx';
import '../10-shell/shell.jsx';
import '../07-inventario/inventario.jsx';
import './ficha.jsx';

let Menu;
beforeAll(() => { Menu = window.FichaAtividadesMenu; expect(Menu).toBeDefined(); });
afterEach(cleanup);

const botao = () => document.querySelector('[data-acao-ficha="atividades"]');
const itens = () => Array.from(document.querySelectorAll('.fp-ativ-menu .mc-menu-item'));
const modal = () => document.querySelector('.modal-atividade');
const rodape = () => Array.from(document.querySelectorAll('.ms-footer button')).map((b) => b.textContent.trim());
const clicarRodape = (txt) => {
  const b = Array.from(document.querySelectorAll('.ms-footer button')).find((x) => x.textContent.trim() === txt);
  act(() => { b.click(); });
};

describe('FichaAtividadesMenu', () => {
  it('o botão abre a lista com as sete atividades', () => {
    render(<Menu atividade={null} podeEditar lang="pt" onEscolher={() => {}} />);
    expect(itens()).toHaveLength(0);
    act(() => { botao().click(); });
    expect(itens().map((b) => b.textContent)).toEqual([
      'Dormir (Recuperar as energias)',
      'Meditar (Aprender novas transmutações)',
      'Orar (Aprender novos milagres)',
      'Estudar (Aprender novas magias)',
      'Treinar (Aprender novas técnicas)',
      'Praticar (Aprender novos encantamentos)',
      'Fabricar (Fabricar novos itens)',
    ]);
  });

  it('a atividade abre o modal com a explicação e confirma pelo verbo', () => {
    const onEscolher = vi.fn();
    render(<Menu atividade={null} podeEditar lang="pt" onEscolher={onEscolher} />);
    act(() => { botao().click(); });
    act(() => { itens()[0].click(); });
    expect(itens()).toHaveLength(0);
    expect(modal()).not.toBeNull();
    expect(modal().querySelector('.mn-janela-corpo')).not.toBeNull();
    expect(rodape()).toEqual(['Cancelar', 'Dormir']);
    clicarRodape('Dormir');
    expect(onEscolher).toHaveBeenCalledWith('dormindo');
    expect(modal()).toBeNull();
  });

  it('Cancelar fecha sem escolher', () => {
    const onEscolher = vi.fn();
    render(<Menu atividade={null} podeEditar lang="pt" onEscolher={onEscolher} />);
    act(() => { botao().click(); });
    act(() => { itens()[1].click(); });
    clicarRodape('Cancelar');
    expect(onEscolher).not.toHaveBeenCalled();
    expect(modal()).toBeNull();
  });

  it('a ligada vem marcada e o verbo vira Parar', () => {
    const onEscolher = vi.fn();
    render(<Menu atividade={{ tipo: 'orando' }} podeEditar lang="pt" onEscolher={onEscolher} />);
    act(() => { botao().click(); });
    const orar = itens().find((b) => b.dataset.atividade === 'orando');
    expect(orar.getAttribute('aria-checked')).toBe('true');
    act(() => { orar.click(); });
    expect(rodape()).toEqual(['Cancelar', 'Parar']);
    clicarRodape('Parar');
    expect(onEscolher).toHaveBeenCalledWith(null);
  });

  it('Fabricar leva à bancada para escolher a receita', () => {
    const onEscolher = vi.fn();
    const onAbrirBancada = vi.fn();
    render(<Menu atividade={null} podeEditar lang="pt" onEscolher={onEscolher} onAbrirBancada={onAbrirBancada} />);
    act(() => { botao().click(); });
    act(() => { itens().find((b) => b.dataset.atividade === 'fabricando').click(); });
    expect(rodape()).toEqual(['Cancelar', 'Escolher a receita']);
    clicarRodape('Escolher a receita');
    expect(onAbrirBancada).toHaveBeenCalled();
    expect(onEscolher).not.toHaveBeenCalled();
  });

  it('quem só olha lê a explicação, sem confirmar', () => {
    render(<Menu atividade={{ tipo: 'dormindo' }} podeEditar={false} lang="pt" onEscolher={() => {}} />);
    act(() => { botao().click(); });
    act(() => { itens()[0].click(); });
    expect(modal()).not.toBeNull();
    expect(rodape()).toEqual([]);
  });
});
