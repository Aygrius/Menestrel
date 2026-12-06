/* ============================================================
   dado-d20-critico.test.jsx — rolar de novo só no crítico
   ============================================================
   "Remova os botões 'rolar de novo' dos dados animados." e, depois, "Nos
   dados animados, falhas críticas e sucessos críticos dão direito a rolar o
   dado novamente." (usuário, 26/09/2026)
   ============================================================ */
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import { render, cleanup, act, fireEvent } from '@testing-library/react';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/game-data.jsx';
import './dado-d20.jsx';

let Overlay;
beforeAll(() => { Overlay = window.RolagemD20Overlay; });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

// Fixa o sorteio: 0,99 → 20; 0 → 1; 0,5 → 11.
const rolar = (aleatorio, props = {}) => {
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(aleatorio);
  render(<div className="menestrel-ui"><Overlay nome="Teste" total={5} dificuldade="medio" lang="pt" onClose={() => {}} {...props} /></div>);
  act(() => { vi.advanceTimersByTime(260 + 800); });
};
const botao = () => document.querySelector('[data-rolar-de-novo]');

describe('rolar de novo: só no crítico', () => {
  it('20 (Absurdo) dá direito a rolar de novo', () => {
    rolar(0.99);
    expect(botao()).toBeTruthy();
  });

  it('1 (Falha Crítica) também', () => {
    rolar(0);
    expect(botao()).toBeTruthy();
  });

  it('um resultado comum não tem o botão', () => {
    rolar(0.5);
    expect(botao()).toBeNull();
  });

  it('no modo livre, o 1 e o 20 do dado', () => {
    rolar(0.99, { livre: true });
    expect(botao()).toBeTruthy();
    cleanup(); vi.useRealTimers(); vi.restoreAllMocks();
    rolar(0.5, { livre: true });
    expect(botao()).toBeNull();
  });
});

/* 17/11/2026, usuário: "Rolar novamente, quando o resultado é crítico, não é
   uma escolha. É consequência. Mas o jogador deve clicar para rolar." */
describe('no crítico, rolar de novo é obrigatório (e é no clique)', () => {
  const concluir = () => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Concluir');
  it('no crítico não há Concluir: o único botão é o de rolar', () => {
    rolar(0.99);
    expect(botao()).toBeTruthy();
    expect(concluir()).toBeUndefined();
  });
  it('no crítico o Esc não fecha', () => {
    const onClose = vi.fn();
    rolar(0, { onClose });
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
  });
  it('fora do crítico, Concluir fecha e o Esc também', () => {
    const onClose = vi.fn();
    rolar(0.5, { onClose });
    expect(concluir()).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });
  it('o dado só rola de novo quando o jogador clica', () => {
    const onResultado = vi.fn();
    rolar(0.99, { onResultado });
    act(() => { vi.advanceTimersByTime(5000); });
    expect(botao()).toBeTruthy();                 // parado no crítico, esperando o clique
    Math.random.mockReturnValue(0.5);
    fireEvent.click(botao());
    act(() => { vi.advanceTimersByTime(1200); });
    expect(onResultado).toHaveBeenCalledTimes(1);
  });
});

/* 17/11/2026, usuário: "Quando houver um crítico, o texto será 'Rolar
   novamente'. E o texto é 'Falha Crítica' (falha) ou 'Crítico' (sucesso)." */
describe('os textos do crítico', () => {
  const texto = () => document.body.textContent;
  it('o botão diz "Rolar novamente"', () => {
    rolar(0.99);
    expect(botao().textContent.trim()).toBe('Rolar novamente');
  });
  it('o 20 é "Crítico"', () => {
    rolar(0.99);
    expect(texto()).toMatch(/Crítico/);
    expect(texto()).not.toMatch(/Sucesso/);
  });
  it('o 1 é "Falha Crítica"', () => {
    rolar(0);
    expect(texto()).toMatch(/Falha Crítica/);
  });
  it('no modo livre também', () => {
    rolar(0, { livre: true });
    expect(texto()).toMatch(/Falha Crítica/);
  });
});

/* 17/11/2026, usuário: "duas falhas críticas seguidas vira uma catástrofe,
   dois críticos seguidos vira épico. É apenas texto para mostrar." */
describe('críticos em série: Épico e Catástrofe', () => {
  const texto = () => document.body.textContent;
  const deNovo = () => { fireEvent.click(botao()); act(() => { vi.advanceTimersByTime(1200); }); };
  it('dois críticos seguidos: Épico', () => {
    rolar(0.99);
    deNovo();
    expect(texto()).toMatch(/Épico/);
  });
  it('duas falhas críticas seguidas: Catástrofe', () => {
    rolar(0);
    deNovo();
    expect(texto()).toMatch(/Catástrofe/);
  });
  /* 06/12/2026, usuário: "Um resultado 20 no dado é um crítico, se eu rolar
     depois e tirar um 1, o resultado final não é uma falha. Só diz que meu
     sucesso não foi tão bom. [...] Mesma coisa se eu tirar um 1 como falha
     crítica depois tirar um 20, isso quer dizer que minha falha não foi tão
     ruim". O segundo dado só qualifica o primeiro e não pede um terceiro. */
  it('20 e depois 1: Sucesso (não vira falha) e não rola de novo', () => {
    rolar(0.99);
    Math.random.mockReturnValue(0);
    deNovo();
    expect(texto()).toMatch(/Sucesso/);
    expect(texto()).not.toMatch(/Falha|Catástrofe|Épico/);
    expect(botao()).toBeNull();
  });
  it('1 e depois 20: Falha (não vira sucesso) e não rola de novo', () => {
    rolar(0);
    Math.random.mockReturnValue(0.99);
    deNovo();
    expect(texto()).toMatch(/Falha/);
    expect(texto()).not.toMatch(/Sucesso|Crítica|Épico|Catástrofe/);
    expect(botao()).toBeNull();
  });
  it('20 e depois um comum: o Crítico fica', () => {
    rolar(0.99);
    Math.random.mockReturnValue(0.5);
    deNovo();
    expect(texto()).toMatch(/Crítico/);
    expect(botao()).toBeNull();
  });
  it('dois 20 não pedem um terceiro dado', () => {
    rolar(0.99);
    deNovo();
    expect(botao()).toBeNull();
  });
});

/* 17/11/2026, usuário: "Quando rolar dois dados assim, ele é considerado uma
   ação só, ou seja, na barra de notificação vai mostrar apenas uma
   notificação mostrando que o primeiro dado foi crítico." */
describe('crítico + rolar novamente = uma entrega só', () => {
  const deNovo = (aleatorio) => { Math.random.mockReturnValue(aleatorio); fireEvent.click(botao()); act(() => { vi.advanceTimersByTime(1200); }); };
  it('o crítico não é entregue; o dado final sai com o crítico do primeiro', () => {
    const onResultado = vi.fn();
    rolar(0.99, { onResultado });
    expect(onResultado).not.toHaveBeenCalled();
    deNovo(0.5);
    expect(onResultado).toHaveBeenCalledTimes(1);
    expect(onResultado.mock.calls[0][0]).toMatchObject({ d20: 11, criticoAntes: 'sucesso', emSerie: false, dadosAntes: [20] });
  });
  it('duas falhas críticas: entrega no segundo dado, em série (Catástrofe)', () => {
    const onResultado = vi.fn();
    rolar(0, { onResultado });
    expect(onResultado).not.toHaveBeenCalled();
    deNovo(0);
    expect(onResultado).toHaveBeenCalledTimes(1);
    expect(onResultado.mock.calls[0][0]).toMatchObject({ criticoAntes: 'falha', emSerie: true, confirmacao: 'serie', sucesso: false, dadosAntes: [1] });
  });
  it('20 e depois 1: entregue como sucesso, atenuado', () => {
    const onResultado = vi.fn();
    rolar(0.99, { onResultado });
    deNovo(0);
    expect(onResultado).toHaveBeenCalledTimes(1);
    expect(onResultado.mock.calls[0][0]).toMatchObject({ d20: 1, criticoAntes: 'sucesso', confirmacao: 'atenuado', sucesso: true });
  });
  it('1 e depois 20: entregue como falha, atenuada', () => {
    const onResultado = vi.fn();
    rolar(0, { onResultado });
    deNovo(0.99);
    expect(onResultado).toHaveBeenCalledTimes(1);
    expect(onResultado.mock.calls[0][0]).toMatchObject({ d20: 20, criticoAntes: 'falha', confirmacao: 'atenuado', sucesso: false });
  });
  it('sem crítico, a entrega de sempre (sem criticoAntes)', () => {
    const onResultado = vi.fn();
    rolar(0.5, { onResultado });
    expect(onResultado).toHaveBeenCalledTimes(1);
    expect(onResultado.mock.calls[0][0].criticoAntes).toBeUndefined();
  });
});
