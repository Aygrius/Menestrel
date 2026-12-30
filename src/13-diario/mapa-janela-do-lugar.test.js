/* mapa-janela-do-lugar.test.js (10/12/2026)
   Usuário: "Na página 'Mapa', ao clicar em um reino, local, etc deve abrir o
   modal do lugar. Por isso, pode remover o botão 'Abrir ficha' do lado
   esquerdo. Ao abrir o modal, eu quero os botões 'Mover, Excluir' no rodapé,
   então não teremos mais nenhum botão do lado esquerdo. O botão 'trazer
   comitiva' não precisa existir." */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const mapa = readFileSync(join(__dirname, 'mapa.jsx'), 'utf8');
const diario = readFileSync(join(__dirname, 'diario.jsx'), 'utf8');

describe('Mapa — a janela do lugar', () => {
  it('sem "Abrir a ficha" e sem "Trazer a comitiva"', () => {
    expect(mapa).not.toContain("bt('ficha'");
    expect(mapa).not.toContain("bt('trazer'");
  });
  it('tocar no lugar abre a janela, e o passe fica sem botões', () => {
    expect(mapa).toContain('if (l) { focar(focoDoLugar(l), false); abrirFichaDoFoco(); return; }');
    expect(mapa).toMatch(/acoes = '';\r?\n\s*\}/);
  });
  // 30/12/2026, usuário: "mostre o nome dos personagens daquela cidade e sua
  // profissão, além de seus rumores (se houver)".
  it('a janela recebe as pessoas, e a lista mostra o rumor de cada uma', () => {
    expect(mapa).toContain("sb().rpc('listar_catalogo_global', { p_tipo: 'npc' })");
    expect(mapa).toContain("map((e) => ({ ...e, tipo: 'npc' }))");
    expect(diario).toContain('className="diario-pessoa-rumor"');
  });
  it('Mover e Excluir no rodapé, pelo motor', () => {
    expect(mapa).toContain("out.push({ acao: 'mover'");
    expect(mapa).toContain("tr('Excluir', 'Delete')");
    expect(mapa).toContain('motor.current.acao(b.acao)');
    expect(diario).toContain('acoesTopo={todasAcoes} rodape={rodape}');
  });
});
