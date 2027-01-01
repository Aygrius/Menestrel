/* mapa-janela-do-lugar.test.js (10/12/2026)
   Usuário: "Na página 'Mapa', ao clicar em um reino, local, etc deve abrir o
   modal do lugar. Por isso, pode remover o botão 'Abrir ficha' do lado
   esquerdo. Ao abrir o modal, eu quero os botões 'Mover, Excluir' no rodapé,
   então não teremos mais nenhum botão do lado esquerdo. O botão 'trazer
   comitiva' não precisa existir."

   31/12/2026, usuário: "Assim como funciona no Google Maps [...] abre um menu
   lateral esquerdo [...] com as informações do local. Eu quero isso em nosso
   sistema. Ou seja, não vai mostrar os jogadores se eles não estiverem lá, e
   o menu lateral é um pouco mais largo". A janela saiu: a ficha desce no
   painel, e Mover e Excluir voltam para baixo do passe. */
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
  it('tocar no lugar abre a ficha no painel da esquerda, não numa janela', () => {
    expect(mapa).toContain('if (l) { focar(focoDoLugar(l), false); abrirFichaDoFoco(); return; }');
    expect(mapa).toContain('<Ficha inline entrada={fichaAberta.ficha}');
    expect(mapa).not.toContain('<Ficha entrada={fichaAberta.ficha}');
    expect(mapa).toContain("if (fichaNoPainel && fichaNoPainel !== chaveDoFoco()) { fichaNoPainel = null; if (cfg.aoAbrirCidade) cfg.aoAbrirCidade(null); }");
    expect(mapa).toContain("data-ficha={fichaAberta && Ficha ? '1' : undefined}");
  });
  // 30/12/2026, usuário: "mostre o nome dos personagens daquela cidade e sua
  // profissão, além de seus rumores (se houver)".
  // 01/01/2027: a lista ficou só com nome e classe; o rumor saiu dela.
  it('a janela recebe as pessoas, e a lista mostra só nome e classe', () => {
    expect(mapa).toContain("sb().rpc('listar_catalogo_global', { p_tipo: 'npc' })");
    expect(mapa).toContain("map((e) => ({ ...e, tipo: 'npc' }))");
    expect(diario).not.toContain('className="diario-pessoa-rumor"');
    expect(diario).toContain('className="diario-pessoa-meta"');
  });
  it('Mover e Excluir pelo motor; com lugar escolhido, só quem está nele', () => {
    expect(mapa).toContain("out.push({ acao: 'mover'");
    expect(mapa).toContain("tr('Excluir', 'Delete')");
    expect(mapa).toContain("const turmaDoPainel = noLugar ? gente.filter(");
    expect(diario).toContain('acoesTopo={todasAcoes} rodape={rodape}');
  });
});
