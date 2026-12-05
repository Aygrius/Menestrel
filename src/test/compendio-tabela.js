/* ============================================================
   compendio-tabela.js — ajudantes de teste da tabela do Compêndio
   ============================================================
   Desde 05/12/2026 ("Troque pelo artifact.") as listas do Compêndio mostram
   UM GRUPO POR VEZ: a linha de outro grupo não está no DOM até o seu chip ser
   escolhido. Estes ajudantes fazem o que o usuário faria — passam pelos
   chips — para os testes continuarem dizendo "a lista tem X" sem saber em
   que grupo X mora.
   ============================================================ */
import { fireEvent } from '@testing-library/react';

const chips = () => [...document.querySelectorAll('.mn-tabela-chip')];
const linhasAVista = () => [...document.querySelectorAll('.mn-tabela tbody tr')];

/* A linha com esse nome, em qualquer grupo; o grupo dela fica escolhido.
   Primeiro o nome exato ("Águia" não pode casar com "Águia Real" só porque o
   grupo da Real estava à vista); sem ele, a linha que contém o texto. */
export function linhaEmQualquerGrupo(nome) {
  const exata = (tr) => { const n = tr.querySelector('.mn-tabela-nome'); return !!n && (n.textContent || '').trim() === nome; };
  const contem = (tr) => (tr.textContent || '').includes(nome);
  for (const casa of [exata, contem]) {
    const aVista = linhasAVista().find(casa);
    if (aVista) return aVista;
    for (let i = 0; i < chips().length; i += 1) {
      fireEvent.click(chips()[i]);
      const tr = linhasAVista().find(casa);
      if (tr) return tr;
    }
  }
  return undefined;
}

/* Os nomes de todos os grupos, sem repetir (a entrada de dois grupos aparece
   nos dois). Volta ao grupo que estava escolhido. */
export function nomesDeTodosOsGrupos() {
  const antes = chips().findIndex((c) => c.getAttribute('aria-pressed') === 'true');
  const nomes = new Set();
  const colher = () => document.querySelectorAll('.mn-tabela-nome').forEach((el) => nomes.add((el.textContent || '').trim()));
  colher();
  for (let i = 0; i < chips().length; i += 1) { fireEvent.click(chips()[i]); colher(); }
  if (antes >= 0 && chips()[antes]) fireEvent.click(chips()[antes]);
  return [...nomes];
}
