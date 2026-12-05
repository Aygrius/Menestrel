/* ============================================================
   ao-voltar.test.js — item 5 da avaliação de 04/12/2026
   ============================================================
   Usuário (05/12/2026): "Faça o 5." Nenhuma tela relia o banco depois de uma
   queda de rede, do notebook suspenso ou da aba em segundo plano: o tempo real
   reentra nos canais sozinho, mas o que aconteceu no intervalo se perde, e a
   tela ficava com dado velho até o próximo evento. Agora há um aviso único
   ('menestrel:voltei') e as telas de sessão releem nele.
   ============================================================ */
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import './helpers.jsx';

function alvoFalso() {
  const ouvintes = {};
  return {
    hidden: false,
    addEventListener: (t, f) => { (ouvintes[t] = ouvintes[t] || []).push(f); },
    removeEventListener: (t, f) => { ouvintes[t] = (ouvintes[t] || []).filter((x) => x !== f); },
    dispatchEvent: (ev) => { (ouvintes[ev.type] || []).forEach((f) => f(ev)); return true; },
    disparar: (t) => (ouvintes[t] || []).forEach((f) => f({ type: t })),
    CustomEvent: function (type) { this.type = type; },
  };
}

describe('o vigia da volta', () => {
  let instalar;
  beforeAll(() => { instalar = window.instalarVigiaDeVolta; });

  it('avisa quando a aba volta depois de 30 s oculta — e não antes', () => {
    expect(instalar).toBeTypeOf('function');
    const doc = alvoFalso(), win = alvoFalso();
    let t = 1000, avisos = 0;
    win.addEventListener('menestrel:voltei', () => { avisos += 1; });
    instalar(doc, win, () => t);
    doc.hidden = true; doc.disparar('visibilitychange');
    t += 5000; doc.hidden = false; doc.disparar('visibilitychange');
    expect(avisos).toBe(0);                 // olhou outra aba um instante
    doc.hidden = true; doc.disparar('visibilitychange');
    t += 45000; doc.hidden = false; doc.disparar('visibilitychange');
    expect(avisos).toBe(1);
  });

  it('avisa quando a rede volta', () => {
    const doc = alvoFalso(), win = alvoFalso();
    let avisos = 0;
    win.addEventListener('menestrel:voltei', () => { avisos += 1; });
    instalar(doc, win, () => 0);
    win.disparar('online');
    expect(avisos).toBe(1);
  });

  it('aoVoltar chama a função no aviso e para quando a tela sai', () => {
    let n = 0;
    const parar = window.aoVoltar(() => { n += 1; });
    window.dispatchEvent(new CustomEvent('menestrel:voltei'));
    expect(n).toBe(1);
    parar();
    window.dispatchEvent(new CustomEvent('menestrel:voltei'));
    expect(n).toBe(1);
  });

  it('uma função que falha não derruba as outras', () => {
    let n = 0;
    const p1 = window.aoVoltar(() => { throw new Error('x'); });
    const p2 = window.aoVoltar(() => { n += 1; });
    window.dispatchEvent(new CustomEvent('menestrel:voltei'));
    expect(n).toBe(1);
    p1(); p2();
  });
});

describe('as telas de sessão releem ao voltar', () => {
  const ler = (f) => readFileSync(resolve(__dirname, '..', f), 'utf8');
  it('o trilho da cena, o sino, a ficha e as duas telas de batalha', () => {
    const shell = ler('10-shell/shell.jsx');
    expect(shell).toContain('const pararDeVoltar = window.aoVoltar(carregarDataDaMesa);');
    expect(shell).toContain('const pararDeVoltar = window.aoVoltar(carregarEventosDaMesa);');
    expect(ler('11-ficha/ficha.jsx')).toContain('const pararDeVoltar = window.aoVoltar(relerPersonagem);');
    expect(ler('08-personagens/personagens.jsx')).toContain('const pararDeVoltar = window.aoVoltar(buscarBatalhaDoPj);');
    expect(ler('12-batalha/batalha.jsx')).toContain('const pararDeVoltar = window.aoVoltar(relerBatalha);');
  });
  it('os três canais de nome fixo ganham nome único', () => {
    const shell = ler('10-shell/shell.jsx');
    expect(shell).toContain(".channel('mesa_log_' + historiaId + '_' + Math.random().toString(36).slice(2))");
    expect(shell).toContain(".channel('historia_data_' + historiaId + '_' + Math.random().toString(36).slice(2))");
    expect(ler('07-inventario/loja.jsx')).toContain(".channel('loja_edicao_' + historiaDaLoja + '_' + Math.random().toString(36).slice(2))");
  });
});
