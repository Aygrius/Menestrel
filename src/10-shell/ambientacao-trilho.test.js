/* ============================================================
   ambientacao-trilho.test.js — a Ambientação navega por um trilho
   ============================================================
   Pedido do usuário (04/11/2026): "Ao clicar no menu ambientação, a
   navegação pelas páginas será por um trilho superior parecido com o trilho
   da ficha. Mas os menus serão reinos, cidades, etc."

   No menu lateral a Ambientação é UM item, sem gaveta; as folhas (Reinos,
   Cidades, Locais, Pessoas) são os botões do trilho no topo das páginas. Os
   filhos continuam na árvore do menu — é deles que vem o título da página.
   ============================================================ */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const constantes = readFileSync(resolve(__dirname, '../01-core/constants.jsx'), 'utf8');
const shell = readFileSync(resolve(__dirname, 'shell.jsx'), 'utf8');

const nav = (() => {
  const janela = {};
  // eslint-disable-next-line no-new-func
  new Function('window', constantes)(janela);
  return janela;
})();

/* 23/12/2026, usuário: "Ambientação e Compêndio também vão para o control+k,
   assim como o botão de nova criatura, novo item, etc. Depois que finalizado,
   não teremos o botão no topo e assim não teremos a página com as colunas." */
describe('Ambientação e Compêndio só no Ctrl+K', () => {
  it('nenhum dos dois no menu, nem as folhas deles', () => {
    ['master', 'player'].forEach((p) => {
      expect(nav.NAV_MESA[p].mesa.map((n) => n.id), p).not.toContain('compendio');
      expect(nav.NAV_MESA[p].mesa.map((n) => n.id), p).not.toContain('diario');
      const folhas = nav.folhasDoMenu(nav.NAV_MESA[p].mesa).map((f) => f.secao);
      ['lugares', 'memorias', 'entidades', 'criaturas', 'itens'].forEach((s) => expect(folhas, p).not.toContain(s));
    });
  });
  it('as seções deixam de ser página: o endereço antigo cai na primeira', () => {
    expect(shell).toContain("const SECOES_DO_COMPENDIO = ['criaturas', 'itens', 'magias', 'tecnicas', 'habilidades'];");
    expect(shell).toContain("const SECOES_DO_MUNDO = ['lugares', 'cidades', 'locais', 'npcs', 'memorias', 'entidades', 'grupos'];");
    expect(shell).toMatch(/const SECTIONS_OCULTAS = SECOES_DA_BUSCA;/);
    expect(shell).not.toMatch(/PaginaDeColunas/);
  });
  it('pedir uma delas (o campo Tipo do editor) abre fora da vista, sem trocar de página', () => {
    expect(shell).toMatch(/if \(SECOES_DA_BUSCA\.includes\(secao\)\) \{\s*setUsoAvulso\(null\);\s*setLivroFlutuante\([^\n]*\);\s*return;\s*\}\s*setCurrentId\(secao\);/);
  });
  it('a busca recebe o mundo e o que quem olha pode criar', () => {
    expect(shell).toMatch(/<BuscaLivro [^\n]*\n\s*abrirMundo=/);
    expect(shell).toMatch(/criaveis=\{window\.tiposDeNovo \?/);
  });
});

/* CENA, BATALHA E LOJA NUMA PÁGINA SÓ (04/11/2026, usuário: "Cena, Batalha e
   Loja do mestre também vão ficar na mesma página com trilho superior"). */
describe('a Mesa do Mestre', () => {
  const mesa = nav.NAV_MESA.master.mesa;
  /* A Loja saiu do trilho em 15/11/2026 (usuário: "agora ele só deve aparecer
     no mapa ao clicar na cidade"): o passe da cidade leva a loja_mesa.
     A Mesa se dividiu em Capítulos e Batalhas (02/12/2026): duas listas no
     primeiro andar do menu. */
  it('Capítulos e Batalhas são listas no menu; a Loja abre pelo mapa', () => {
    expect(mesa.find((n) => n.id === 'mesa_mestre')).toBeUndefined();
    const caps = mesa.find((n) => n.secao === 'cena');
    const bats = mesa.find((n) => n.secao === 'batalha');
    expect(caps.lista && caps.rotulo.pt).toBe('Capítulos');
    expect(bats.lista && bats.rotulo.pt).toBe('Batalhas');
    expect(shell).toMatch(/<MapaView [^\n]*\n[^\n]*onLoja=\{profile === 'master' && mesaAtivaId \? \(\) => ir\('loja_mesa'\) : null\}/);
    expect(mesa.filter((n) => n.secao === 'loja_mesa')).toHaveLength(0);
  });

  it('o trilho chega à Cena e à Batalha, no início da pílula delas', () => {
    expect(shell).toMatch(/<HistoriasList[\s\S]{0,700}trilhoPaginas=\{trilhoPaginas\}/);
    const hist = readFileSync(resolve(__dirname, '../06-historias/historias.jsx'), 'utf8');
    expect(hist).toMatch(/<CenaCronica [^\n]*trilhoPaginas=\{trilhoPaginas\}/);
    expect(hist).toMatch(/antes=\{trilhoPaginas\}/);
    const bat = readFileSync(resolve(__dirname, '../12-batalha/batalha.jsx'), 'utf8');
    expect(bat).toMatch(/antes=\{trilhoPaginas\}/);
  });

  /* 23/12/2026, usuário: 'A página "loja mesa" precisa de uma reformulação,
     para ser também um modal para o mestre controlar os itens da loja.' */
  it('a Loja é janela por cima do mapa, não página', () => {
    expect(shell).toMatch(/if \(secao === 'loja_mesa'\) \{ setLojaDoMestre\(true\); return; \}/);
    expect(shell).toMatch(/<window\.LojaDoMestre key=\{mesaAtivaId\} historiaId=\{mesaAtivaId\}/);
    expect(shell).toMatch(/loja_mesa: 'mapa'/);   // quem parou na página antiga entra no mapa
    expect(constantes).not.toMatch(/id: 'loja_mesa'/);
  });
});

/* O RODAPÉ DA CENA EM BATALHA E LOJA (04/11/2026, usuário: "O rodapé com
   data, localização, etc que tem na página cena, se repete em batalha, loja,
   etc."). Sempre dentro da página (soNoRodape), nunca fixo no alto. */
describe('o rodapé da Mesa nas três páginas', () => {
  /* 06/12/2026, usuário: 'O trilho de "localização, temperatura, etc" vai
     ficar no topo, ao lado de mapa, notificação como ícone único.' A faixa da
     mesa mora no painel do ícone do topo, em toda página com mesa. */
  it('o shell monta a faixa da mesa no ícone do topo', () => {
    expect(shell).toMatch(/\{mesaAtivaId && current\.id !== 'historias' && \(\n\s*<CardDataJogoAtual\n\s*lang=\{lang\}\n\s*soNoRodape\n\s*historiaId=\{mesaAtivaId\}/);
    expect(shell).toMatch(/\{mesaAtivaId && <MesaNoTopo /);
    expect(shell).toMatch(/<div id="mc-mesa-pop-slot" className="mc-mesa-pop-slot" \/>/);
  });
  /* Sempre aberto desde 28/11/2026: era o trilho das páginas que dizia
     'estou na Mesa', e ele saiu. Vazio, o .pg-rodape some sozinho. */
  it('a Batalha abre o espaço do rodapé, como a Cena', () => {
    const bat = readFileSync(resolve(__dirname, '../12-batalha/batalha.jsx'), 'utf8');
    expect(bat).toMatch(/\n\s*<div id="pg-rodape-slot" className="pg-rodape" \/>/);
  });
});

/* 15/11/2026, usuário: "Para o jogador, o menu 'Mesa' ficará inativo se não
   houver personagem vinculado a nenhuma mesa. E o menu 'Diário' ficará
   inativo se não houver personagem criado." */
describe('Mesa e Diário do Jogador inativos', () => {
  it('Mesa apaga sem personagem em mesa; o Diário saiu do menu (23/12/2026)', () => {
    expect(shell).toMatch(/no\.secao === 'aventuras' && !acessoJogador\.temMesa/);
    expect(shell).not.toMatch(/no\.id === 'diario'/);
  });
  it('vale qualquer personagem do Jogador, não só o ativo', () => {
    expect(shell).toMatch(/from\('personagens'\)\.select\('id'\)\.eq\('user_id', user\.id\)/);
    expect(shell).toMatch(/overlaps\('protagonista_ids', ids\)/);
  });
  it('o item inativo não navega e diz o porquê no balão', () => {
    expect(shell).toMatch(/aria-disabled=\{bloqueio \? true : undefined\}\s*\{\.\.\.propsTip\(abrirNavTip, fecharNavTip, bloqueio\)\}\s*onClick=\{\(\) => \{ if \(!bloqueio\) irPara\(no\); \}\}/);
  });
});
