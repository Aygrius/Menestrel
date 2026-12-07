/* ============================================================
   navegacao-padrao-2026-12-05.test.jsx — o padrão de navegação (fase 4)
   ============================================================
   Usuário (05/12/2026), sobre a proposta de padronização: "Pode aplicar as
   sugestões." A fase 4 acerta o que não tinha dono:

   1. O INVENTÁRIO NA BARRA DO CELULAR do Jogador (Ficha, Inventário, Mesa,
      Compêndio e "Mais"). É o que o jogador abre o tempo todo numa cena, e
      no celular só existia dentro do trilho da ficha.
   2. BUSCA E MAPA COM NOME. Abaixo de 1440px os dois são só o ícone, e o nome
      some com `display: none` — o leitor de tela lia "botão". O nome vai no
      próprio botão (aria-label).
   3. O VAZIO DOS CAPÍTULOS mandava começar "pelo +", que saiu da página em
      02/12/2026. Agora aponta o "Novo capítulo" da lista Capítulos.

   E guarda o que a proposta mudaria mas JÁ TINHA DONO, com a frase dele —
   quem reabrir o assunto precisa passar por aqui:
     · o olho na busca (23/10/2026) e a busca só em ícone no topo (28/11/2026);
     · Capítulos, Batalhas e Personagens como lista com o "Novo" (02/12/2026);
     · Jogadores no menu da conta (29/11/2026);
     · a Loja do Mestre só pelo Mapa (15/11/2026);
     · o Inventário fora do menu do Jogador, no trilho da ficha (30/10/2026).
   ============================================================ */
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import './shell.jsx';
import '../06-historias/historias.jsx';

const ler = (f) => readFileSync(resolve(__dirname, '..', f), 'utf8');
const shell = ler('10-shell/shell.jsx');
afterEach(() => { cleanup(); });

// Os destinos da faixa, como o console os monta (sem Fórum, Jogadores e Mapa).
const daFaixa = (perfil) => window.NAV_MESA[perfil].mesa
  .filter((n) => !['forum', 'jogadores', 'mapa'].includes(n.secao));
const chave = (n) => n.secao || n.id;

describe('1. a barra inferior do celular', () => {
  it('Jogador: Ficha, Inventário, Mesa e Compêndio', () => {
    expect(window.destinosDaBarraInferior).toBeTypeOf('function');
    const nos = window.destinosDaBarraInferior(daFaixa('player'), 'player');
    expect(nos.map(chave)).toEqual(['ficha', 'inventario', 'mesa_jogador', 'compendio']);
  });
  it('o Inventário leva à seção do inventário, sem filtro', () => {
    const inv = window.destinosDaBarraInferior(daFaixa('player'), 'player')[1];
    expect(inv.secao).toBe('inventario');
    expect(inv.filtro).toBeUndefined();
    expect(inv.filhos).toBeUndefined();
    // O rótulo e o ícone vêm de onde os outros destinos da ficha já vêm.
    const extra = window.SECOES_DA_MESA.player.find((s) => s.id === 'inventario');
    expect(extra.rotulo.pt).toBe('Inventário');
    expect(extra.icone).toBe('ti-treasure-chest');
  });
  it('Mestre: como estava — nada de inventário', () => {
    const nos = window.destinosDaBarraInferior(daFaixa('master'), 'master');
    expect(nos.map(chave)).toEqual(['cena', 'batalha', 'personagens_m', 'compendio']);
  });
  it('nunca passa de quatro (o quinto lugar é o "Mais")', () => {
    const muitos = [...daFaixa('player'), { secao: 'forum' }, { secao: 'arena' }];
    expect(window.destinosDaBarraInferior(muitos, 'player')).toHaveLength(4);
  });
  it('sem Ficha na faixa, não inventa o Inventário', () => {
    const nos = window.destinosDaBarraInferior([{ secao: 'aventuras' }], 'player');
    expect(nos.map(chave)).toEqual(['aventuras']);
  });
  const barra = shell.slice(shell.indexOf('className="mc-barra-inferior"')).slice(0, 2000);
  it('a barra do console desenha o que a função devolve', () => {
    expect(barra).toMatch(/destinosDaBarraInferior\(navTopo, profile\)\.map\(/);
  });
  it('sem personagem ativo, o Inventário leva à Ficha (a porta do Jogador)', () => {
    expect(barra).toMatch(/ir\(d\.secao === 'inventario' && !pjAtivo \? 'ficha' : d\.secao, d\.filtro\)/);
  });
});

describe('2. busca e mapa com nome para o leitor de tela', () => {
  const botao = (classe) => {
    const i = shell.indexOf('className=' + classe);
    expect(i, classe).toBeGreaterThan(-1);
    return shell.slice(i, shell.indexOf('</button>', i));
  };
  it('a busca do topo', () => {
    expect(botao('"mc-navbusca mc-navbusca--topo"')).toMatch(/aria-label=\{lang === 'en' \? 'Search' : 'Buscar'\}/);
  });
  it('o mapa do topo', () => {
    expect(botao("{'mc-navbusca mc-navbusca--topo mc-mapa-topo'")).toMatch(/aria-label=\{lang === 'en' \? 'Map' : 'Mapa'\}/);
  });
});

describe('3. o vazio dos capítulos aponta um caminho que existe', () => {
  const montar = (props) => render(
    <div className="menestrel-ui">
      <window.CenaCronica h={{ id: 7, mestre_id: 'm', capitulos: [] }} personagens={[]} lang="pt"
        onEscrever={() => {}} onNovoCapitulo={() => {}} {...props} />
    </div>);
  it('Mestre: "Novo capítulo", na lista Capítulos — e não mais "pelo +"', () => {
    const { container } = montar();
    const vazio = container.querySelector('.best-empty').textContent;
    expect(vazio).toContain('Novo capítulo');
    expect(vazio).toContain('Capítulos');
    expect(vazio).not.toMatch(/\+/);
  });
  // 06/12/2026 ("não terá a mensagem 'Nenhum capítulo ainda...'"): o Jogador não vê frase.
  it('Jogador: sem capítulo, sem frase', () => {
    const { container } = montar({ somenteLeitura: true });
    expect(container.querySelector('.best-empty')).toBeNull();
    expect(container.textContent).not.toMatch(/A crônica começa quando o Mestre/);
  });
});

describe('o que ficou como o usuário fixou', () => {
  const css = ler('index.css');
  it('23/10/2026 — o olho é o ícone da busca ("Esse é o botão de busca e pesquisar")', () => {
    const i = shell.indexOf('className="mc-navbusca mc-navbusca--topo"');
    expect(shell.slice(i, shell.indexOf('</button>', i))).toMatch(/className="ti ti-eye"/);
    expect(css).toMatch(/o ícone virou o OLHO \(ti-eye\)/);
  });
  it('02/12/2026 — Capítulos e Batalhas são lista, com o "Novo" depois da régua', () => {
    const [cena, batalha] = window.NAV_MESA.master.mesa;
    expect([cena.secao, cena.lista, batalha.secao, batalha.lista]).toEqual(['cena', true, 'batalha', true]);
    expect(shell).toMatch(/'New chapter' : 'Novo capítulo'/);
    expect(shell).toMatch(/'New battle' : 'Nova batalha'/);
    expect(shell).toMatch(/'New character' : 'Novo personagem'/);
  });
  it('29/11/2026 — Jogadores mora no menu da conta, fora da faixa', () => {
    expect(shell).toMatch(/navTopo = nav\.mesa\.filter\(\(no\) => !\['forum', 'jogadores', 'mapa'\]\.includes\(no\.secao\)\)/);
    expect(shell).toMatch(/onJogadores=\{temJogadores \?/);
  });
  it('15/11/2026 — a Loja do Mestre não é destino do menu (só pelo Mapa)', () => {
    const folhas = window.folhasDoMenu(window.NAV_MESA.master.mesa).map((f) => f.secao);
    expect(folhas).not.toContain('loja_mesa');
  });
  it('30/10/2026 — o Inventário não volta ao menu do Jogador (segue no trilho da ficha)', () => {
    const folhas = window.folhasDoMenu(window.NAV_MESA.player.mesa).map((f) => f.secao);
    expect(folhas).not.toContain('inventario');
    expect(folhas).not.toContain('loja');
  });
});

/* 06/12/2026, usuário: "Quando não houver capítulo escrito, o menu ficará
   desativado". A lista suspensa da Mesa também consulta bloqueioJogador. */
describe('a Mesa sem capítulo apaga também na lista suspensa', () => {
  it('a lista do grupo usa bloqueioJogador', () => {
    const shell = readFileSync(resolve(__dirname, 'shell.jsx'), 'utf8');
    expect(shell).toMatch(/const vazia = \(!atual && motivoPaginaVazia\(f\.secao\)\) \|\| bloqueioJogador\(f\);/);
  });
});
