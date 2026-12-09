/* ============================================================
   uso-caracteristicas-2026-12-09.test.jsx — a janela de uso da ficha mostra
   as Características do Compêndio
   ============================================================
   09/12/2026, usuário: "Ao abrir habilidade, magia, item, técnica no
   personagem, mostre as características. Padronização." O corpo da janela de
   uso é o mesmo da janela do Compêndio (Best*Ficha), uma coluna, com o valor
   do personagem na primeira linha.
   ============================================================ */
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../09-bestiario/bestiario.jsx';
import '../10-shell/shell.jsx';
import './atalhos-ficha.jsx';
import './paginas-ficha.jsx';

afterEach(cleanup);

const HAB = { key: 'alquimia', nome: 'Alquimia', grupo: 'Conhecimento', ajuste: 'INT', vantagem: 'Poções', custo: 2, descricao: 'Preparar poções.' };
const MAG = { key: 'cura', nome: 'Cura', tipo: 'Básica', alcance: 'Toque', duracao: 'Instantânea', descricao: 'Fecha feridas.', nivel_1: 'Cura 5' };

const linhas = () => [...document.querySelectorAll('.modal-uso .best-stat--linha')]
  .map((li) => [li.querySelector('.best-stat-lbl').textContent.trim(), li.querySelector('.best-stat-val').textContent.trim()]);
const abrir = (tipo, id, extra) => render(
  <div className="menestrel-ui mc-root">
    <window.AtalhosFicha lang="pt" semBotoes direto={{ tipo, id }} onFecharDireto={() => {}}
      habilidades={[{ key: 'alquimia', nome: 'Alquimia', total: 9, descricao: HAB.descricao, cat: HAB }]}
      magias={[{ key: 'cura', nome: 'Cura', nivel: 3, descricao: MAG.descricao, niveis: [{ n: 1, titulo: 'Cura 5' }], cat: MAG }]}
      magiaPasso={() => ({ alvos: [{ id: 'eu', nome: 'Eu' }], euId: 'eu', semAlvo: false })}
      onHabilidade={() => {}} onMagia={() => {}} {...extra} />
  </div>,
  { container: document.getElementById('root') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'root' })) });

describe('a janela de uso da ficha mostra as Características do Compêndio', () => {
  it('habilidade: Total primeiro, depois as do Compêndio (Grupo, Atributo, Restrição…)', () => {
    abrir('habilidade', 'alquimia');
    const m = document.querySelector('.ms-modal.modal-uso');
    expect(m.classList.contains('modal-compendio')).toBe(true);
    expect([...m.querySelectorAll('.best-secao-titulo')].map((t) => t.textContent.trim()))
      .toEqual(expect.arrayContaining(['Descrição', 'Características']));
    const l = linhas();
    expect(l[0]).toEqual(['Total', '9']);
    expect(Object.fromEntries(l)).toMatchObject({ Grupo: 'Conhecimento', 'Restrição de armadura': 'Nenhuma', Vantagem: 'Poções' });
    // A dificuldade continua embaixo: é a escolha do uso.
    expect(m.textContent).toMatch(/Dificuldade/);
  });

  it('magia: Seu nível primeiro, e o alcance nas Características', () => {
    abrir('magia', 'cura');
    const l = linhas();
    expect(l[0]).toEqual(['Seu nível', '3']);
    expect(Object.fromEntries(l)).toMatchObject({ Alcance: 'Toque', Duração: 'Instantânea' });
    // Sem a caixa dos níveis antes da escolha (03/12/2026).
    expect(document.querySelector('.modal-uso .best-niveis')).toBeNull();
  });
});
