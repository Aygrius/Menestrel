/* ============================================================
   paginas-ficha.test.jsx — Status, Atividades, Habilidades… em casas
   ============================================================
   Pedido do usuário (02/11/2026): "As páginas status, atividades,
   habilidades, magias, companheiros, amigos, vão abrir uma página igual
   'inventário', com casas para selecionar o conteúdo, e mostrar os detalhes
   do conteúdo à direita, com os botões de ações em forma de leque."
   ============================================================ */
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../01-core/condicoes.jsx';
import '../01-core/status-efeito.jsx';
import '../01-core/clima-desgaste.jsx';
import '../10-shell/shell.jsx';
import '../07-inventario/inventario.jsx';
import './atalhos-ficha.jsx';
import './paginas-ficha.jsx';

// A grade mede o espaço (useGridDimensions); o jsdom não tem ResizeObserver.
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
}
afterEach(cleanup);

const casas = () => Array.from(document.querySelectorAll('button[data-casa]')).map((b) => b.dataset.casa);
const HABS = [
  { key: 'correr', nome: 'Correr', grupo: 'Manobra', total: 4 },
  { key: 'arrombar', nome: 'Arrombar', grupo: 'Subterfúgio', total: -5, bloqueio: 'Precisa comprar.' },
];

describe('a moldura é a do Inventário', () => {
  // Desde 28/11/2026 Habilidades, Técnicas, Magias e Atividades são uma lista em duas colunas.
  it('Habilidades moram na lista, ao lado do painel', () => {
    render(<window.PaginaHabilidades lang="pt" habilidades={HABS} onRolar={() => {}} />);
    expect(casas()).toEqual(['arrombar', 'correr']);
    const casa = document.querySelector('button[data-casa="correr"]');
    expect(casa.classList.contains('pc-linha')).toBe(true);
    expect(casa.closest('.pc-lista')).toBeTruthy();
  });
});

/* SEM LEQUE (02/12/2026, usuário: "teremos um botão no card de visualização
   à direita no rodapé. Este botão irá abrir um modal para usar e selecionar o
   nível, etc. Não teremos mais o leque aqui."). Na tela estreita (jsdom), o
   mesmo botão no rodapé da janela da casa. */
const botaoUsar = () => [...document.querySelectorAll('.ms-footer button')].find((b) => b.textContent === 'Usar');
describe('Habilidades: o botão Usar no rodapé', () => {
  it('sem leque; Usar chama a janela da habilidade', () => {
    let usou = null;
    render(<window.PaginaHabilidades lang="pt" habilidades={HABS} onUsar={(k) => { usou = k; }} />);
    fireEvent.click(document.querySelector('button[data-casa="correr"]'));
    expect(document.querySelector('.inv-leque-bolha')).toBeNull();
    fireEvent.click(botaoUsar());
    expect(usou).toBe('correr');
  });

  it('a bloqueada fica apagada e o Usar não age', () => {
    let usou = false;
    render(<window.PaginaHabilidades lang="pt" habilidades={HABS} onUsar={() => { usou = true; }} />);
    const casa = document.querySelector('button[data-casa="arrombar"]');
    expect(casa.classList.contains('is-apagada')).toBe(true);
    fireEvent.click(casa);
    fireEvent.click(botaoUsar());
    expect(usou).toBe(false);
  });
});

describe('Magias: o botão Usar no rodapé', () => {
  it('Usar abre a janela de evocar da magia', () => {
    let ev = null;
    render(<window.PaginaMagias lang="pt" magias={[{ key: 'luz', nome: 'Luz', nivel: 1 }]} onEvocar={(k) => { ev = k; }} />);
    fireEvent.click(document.querySelector('button[data-casa="luz"]'));
    expect(document.querySelector('.inv-leque-bolha')).toBeNull();
    fireEvent.click(botaoUsar());
    expect(ev).toBe('luz');
  });
});

describe('Status: o que está valendo fica aceso', () => {
  it('o status vigente ganha o ponto e o leque de remover', () => {
    const removidos = [];
    // As condições (01/12/2026): a casa é a da condição, e acende verde ou roxo.
    render(<window.PaginaStatus lang="pt" lista={[{ id: 'cond_energia_fisica:abc', condicao: 'energia_fisica', valor: -2 }]}
      podeEditar onAplicar={() => {}} onRemover={(id) => removidos.push(id)} />);
    const casa = document.querySelector('button[data-casa="energia_fisica"]');
    expect(casa.querySelector('.mn-condicao.is-negativa')).toBeTruthy();
    expect(casa.classList.contains('is-acesa')).toBe(true);
    fireEvent.click(casa);
    fireEvent.click(document.querySelector('[data-acao-leque="remover"]'));
    expect(removidos).toEqual(['cond_energia_fisica:abc']);
  });

  it('o Jogador só olha: sem leque', () => {
    render(<window.PaginaStatus lang="pt" lista={[]} podeEditar={false} />);
    fireEvent.click(document.querySelector('button[data-casa="energia_fisica"]'));
    expect(document.querySelector('.inv-leque-bolha')).toBeNull();
  });
});

describe('o trilho da ficha', () => {
  const ficha = readFileSync(resolve(__dirname, './ficha.jsx'), 'utf8');
  it('Itens saiu: os atalhos não desenham mais botão', () => {
    // A janela aberta pelo botão Usar do cartão (02/12/2026): magia ou habilidade.
    expect(ficha).toMatch(/semBotoes direto=\{atalhoDireto\}/);
  });
  it('as páginas novas têm botão no trilho', () => {
    // Atividades virou lista suspensa (29/11/2026): FichaAtividadesMenu.
    expect(ficha).toContain('<FichaAtividadesMenu');
    ['habilidades', 'tecnicas', 'magias', 'amigos'].forEach((aba) => {
      expect(ficha, aba).toMatch(new RegExp(`botaoPagina\\('${aba}'`));
    });
  });
  /* 04/11/2026, usuário: "Remova o menu 'status' da ficha do personagem,
     mesmo para o mestre, esse status irá acontecer apenas em batalha." */
  it('Status saiu da ficha: nem botão, nem página', () => {
    expect(ficha).not.toMatch(/botaoPagina\('status'/);
    expect(ficha).not.toMatch(/fpTab === 'status'/);
    expect(ficha).not.toMatch(/<FichaStatusSeletor/);
  });
  it('o main carrega as páginas antes da ficha', () => {
    const main = readFileSync(resolve(__dirname, '../main.tsx'), 'utf8');
    expect(main.indexOf('paginas-ficha.jsx')).toBeGreaterThan(-1);
    expect(main.indexOf('paginas-ficha.jsx')).toBeLessThan(main.indexOf('11-ficha/ficha.jsx'));
  });
});

/* TÉCNICAS VIRARAM PÁGINA (04/11/2026, usuário: "adicione a aba Técnicas").
   Só leitura: o clique escolhe, o leque não abre, e o painel conta a técnica. */
describe('Técnicas: casas e painel, sem leque', () => {
  const TECS = [
    { key: 'esquiva', nome: 'Esquiva', tipo: 'Básica', total: 7, nivel: 2, descricao: 'Desvia do golpe.', uso: '1 por rodada', custo: 2 },
    { key: 'furia', nome: 'Fúria', tipo: 'Especializada', total: 3, nivel: 1 },
  ];
  it('uma casa por técnica, com o total no canto', () => {
    render(<window.PaginaTecnicas lang="pt" tecnicas={TECS} />);
    expect(casas()).toEqual(['esquiva', 'furia']);
    expect(document.querySelector('button[data-casa="esquiva"] .pc-casa-marca').textContent).toBe('7');
  });
  it('clicar não abre leque de ações', () => {
    render(<window.PaginaTecnicas lang="pt" tecnicas={TECS} />);
    fireEvent.click(document.querySelector('button[data-casa="esquiva"]'));
    expect(document.querySelector('.inv-leque-bolha')).toBeNull();
  });
  /* 01/12/2026: "Grupo de armas" e "Grupo de armaduras" no painel; sem Custo e Categoria. */
  it('o painel mostra os dois grupos e não mostra Custo nem Categoria', () => {
    render(<window.PaginaTecnicas lang="pt" tecnicas={[{ ...TECS[0], grupo_armas: 'Livre', grupo_armaduras: 'L, M' }]} />);
    fireEvent.click(document.querySelector('button[data-casa="esquiva"]'));
    const linhas = Object.fromEntries([...document.querySelectorAll('.mn-janela-linha')]
      .map((l) => [l.querySelector('dt').textContent, l.querySelector('dd').textContent]));
    expect(linhas['Grupo de armas']).toBe('Livre');
    expect(linhas['Grupo de armaduras']).toBe('AL, AM');   // sigla (01/12/2026)
    expect(linhas['Custo']).toBeUndefined();
    expect(linhas['Categoria']).toBeUndefined();
    // Só o Total, sem o Nível (01/12/2026).
    expect(linhas['Total']).toBe('7');
    expect(linhas['Nível']).toBeUndefined();
  });
});

/* O SELO DE PONTOS SAIU (17/11/2026) e VOLTOU AO CARTÃO DA DIREITA (29/11/2026,
   usuário: "mostre no card à direita a quantidade de pontos disponíveis para
   distribuir"): "sobra/total". */
describe('os pontos no cartão da direita', () => {
  it.each([
    ['Habilidades', 'Pontos de habilidade', '14/14', () => <window.PaginaHabilidades lang="pt" habilidades={[]} onRolar={() => {}} pontos={{ gasto: 0, total: 14 }} />],
    ['Técnicas', 'Pontos de técnica', '12/14', () => <window.PaginaTecnicas lang="pt" tecnicas={[]} pontos={{ gasto: 2, total: 14 }} />],
    ['Magias', 'Pontos de magia', '-1/5', () => <window.PaginaMagias lang="pt" magias={[]} onEvocar={() => {}} pontos={{ gasto: 6, total: 5 }} />],
  ])('%s: o selo com o saldo', (_, rotulo, valor, el) => {
    render(el());
    const selo = document.querySelector('.pc-pontos');
    expect(selo).not.toBeNull();
    expect(selo.textContent).toContain(rotulo);
    expect(selo.dataset.pontos).toBe(valor);
    expect(selo.classList.contains('is-excedido')).toBe(valor.startsWith('-'));
  });
  it('sem pontos, sem selo', () => {
    render(<window.PaginaTecnicas lang="pt" tecnicas={[]} />);
    expect(document.querySelector('.pc-pontos')).toBeNull();
  });
});

/* O NOME NO LUGAR DO ÍCONE (06/11/2026, usuário: "eu quero o nome do item ao
   invés de um ícone, dentro do card"). Atividades, Habilidades, Técnicas e
   Magias. */
describe('a casa mostra o nome, não o ícone', () => {
  const nomeDaCasa = (id) => {
    const casa = document.querySelector(`button[data-casa="${id}"]`);
    return { nome: casa.querySelector('.pc-casa-nome'), glifo: casa.querySelector('.pc-casa-ic i.ti') };
  };
  it('Habilidades', () => {
    render(<window.PaginaHabilidades lang="pt" habilidades={HABS} onRolar={() => {}} />);
    const c = nomeDaCasa('correr');
    expect(c.nome.textContent).toBe('Correr');
    expect(c.glifo).toBeNull();
  });
  it('Técnicas', () => {
    render(<window.PaginaTecnicas lang="pt" tecnicas={[{ key: 'desviar', nome: 'Desviar', tipo: 'Básica', total: 3 }]} />);
    expect(nomeDaCasa('desviar').nome.textContent).toBe('Desviar');
    expect(nomeDaCasa('desviar').glifo).toBeNull();
  });
  it('Magias', () => {
    render(<window.PaginaMagias lang="pt" magias={[{ key: 'luz', nome: 'Luz', nivel: 1 }]} onEvocar={() => {}} />);
    expect(nomeDaCasa('luz').nome.textContent).toBe('Luz');
    expect(nomeDaCasa('luz').glifo).toBeNull();
  });
});

/* MAGIA EMPRESTADA POR ITEM (06/11/2026, usuário: "ao equipar um item que
   possui uma magia, esta magia deve aparecer na lista de magias do personagem
   pra ele usar, sem gasto de karma"). */
describe('magia de item na página Magias', () => {
  it('o painel diz de qual item ela vem e que não gasta karma', () => {
    render(<window.PaginaMagias lang="pt" onEvocar={() => {}}
      magias={[{ key: 'piromanipulacao', nome: 'Piromanipulação', nivel: 3, item: 'Anel Narya' }]} />);
    fireEvent.click(document.querySelector('button[data-casa="piromanipulacao"]'));
    // Tela estreita (jsdom): sem leque, o clique abre a janela da casa.
    const ap = document.body.textContent;
    expect(ap).toMatch(/Vem de Anel Narya enquanto ele estiver em uso\. Evocar não gasta karma\./);
  });
});

describe('a ficha liga as magias dos itens (fonte)', () => {
  const ficha = readFileSync(resolve(__dirname, 'ficha.jsx'), 'utf8');
  it('usa a mesma porta da batalha', () => {
    expect(ficha).toMatch(/window\.MotorBatalha && window\.MotorBatalha\.magiasDeItensDoAtor/);
    // pjUso desde 07/11/2026: o pj com o conhecimento do Ritual de Sangue somado.
    expect(ficha).toMatch(/new Set\(\[\.\.\.Object\.keys\(pjUso\.magias \|\| \{\}\), \.\.\.Object\.keys\(magiasDeItemPj\)\]\)/);
  });
  it('evocar a magia do item não cobra karma, nem sobe nível', () => {
    expect(ficha).toMatch(/const doItem = !!magiasDeItemPj\[chave\];/);
    // Desde 07/11/2026 o karma é um número só (nível + coluna da magia de dano),
    // e o item zera o nível na origem.
    expect(ficha).toContain('deDano ? karmaTotalDaEvocacao(doItem ? 0 : nivel, kColuna)');
    expect(ficha).toContain(": (!doItem && typeof karmaDaEvocacaoForaDeCombate === 'function'");
    expect(ficha).toContain("karma > 0 ? [{ scope: 'vitalidade', key: 'ka', delta: -karma }] : []");
    // A roubada pelo Ritual de Sangue também não sobe (07/11/2026).
    expect(ficha).toMatch(/subir: doItem \|\| _ehRoubado\('magia', m\.key\) \? null : subirDe\('magia', m\)/);
  });
});


describe('explicacaoDosPontos refaz a conta com os números do personagem', () => {
  it('habilidade: base da profissão × estágio', () => {
    const t = window.explicacaoDosPontos('habilidade', { profissao: 'Guerreiro' }, 3, 12, false);
    const total = window.pontosHabilidadesTotal('Guerreiro', 3);
    expect(t).toContain(`Estágio 3: ${total / 3} × 3 = ${total}.`);
    expect(t).toContain(`Gastos: 12`);
    expect(t).toContain(`Sobram ${total - 12}.`);
  });
  it('técnica: base + Intelecto, negativo conta 0', () => {
    const t = window.explicacaoDosPontos('tecnica', { profissao: 'Guerreiro', intelecto_base: 2 }, 3, 0, false);
    expect(t).toContain('Por estágio: 10 de Guerreiro + 2 de Intelecto = 12.');
    expect(t).toContain('Estágio 3: 12 × 3 = 36.');
    const neg = window.explicacaoDosPontos('tecnica', { profissao: 'Ladino', intelecto_base: -1 }, 1, 0, false);
    expect(neg).toContain('Por estágio: 8 de Ladino + 0 de Intelecto = 8. Intelecto negativo conta 0.');
  });
  it('magia: base + Intelecto; Aura negativa zera a base', () => {
    const t = window.explicacaoDosPontos('magia', { profissao: 'Mago', intelecto_base: 3, aura_base: -1 }, 1, 0, false);
    expect(t).toContain('Por estágio: 0 de Mago + 3 de Intelecto = 3.');
    expect(t).toContain('Aura negativa zera a base da profissão.');
  });
});

/* 08/11/2026: "A ordem que as habilidades aparecem nas casas, deve ser por
   linha e por tipo, por exemplo, habilidades de profissão primeira linha." */
describe('Habilidades: um grupo por linha, na ordem do jogo', () => {
  it('Profissional primeiro; cada grupo com o seu título', () => {
    const H = (key, grupo) => ({ key, nome: key, grupo, total: 1 });
    render(<window.PaginaHabilidades lang="pt" habilidades={[
      H('correr', 'Manobra'), H('artesanato', 'Profissional'), H('arrombar', 'Subterfúgio'),
      H('escalar', 'Manobra'), H('agricultura', 'Profissional'),
    ]} onRolar={() => {}} />);
    expect(casas()).toEqual(['agricultura', 'artesanato', 'arrombar', 'correr', 'escalar']);
    const grupos = [...document.querySelectorAll('.pc-lista-grupo')].map((g) => [
      g.querySelector('.pc-lista-grupo-tit').textContent, [...g.querySelectorAll('button[data-casa]')].map((b) => b.dataset.casa)]);
    expect(grupos).toEqual([['Profissional', ['agricultura', 'artesanato']], ['Subterfúgio', ['arrombar']], ['Manobra', ['correr', 'escalar']]]);
  });

  /* 29/11/2026: "mais parecidas com a página identificação [...] um fundo mais
     claro em cada coluna. E com a mesma largura de coluna" — três cartões de
     lista; grupo que cabe numa coluna não se parte, o que não cabe continua
     no cartão seguinte com o título repetido. */
  it('a lista vira três cartões; a curta fica no primeiro', () => {
    const H = (key, grupo) => ({ key, nome: key, grupo, total: 1 });
    render(<window.PaginaHabilidades lang="pt" habilidades={[
      H('correr', 'Manobra'), H('artesanato', 'Profissional'), H('arrombar', 'Subterfúgio'),
      H('escalar', 'Manobra'), H('agricultura', 'Profissional'),
    ]} onRolar={() => {}} />);
    const cols = [...document.querySelectorAll('.pc-lista-col')].map((c) =>
      [...c.querySelectorAll('.pc-lista-grupo-tit')].map((t) => t.textContent));
    expect(cols).toEqual([['Profissional', 'Subterfúgio', 'Manobra'], [], []]);
  });

  it('um grupo maior que a coluna continua no cartão seguinte', () => {
    const H = (i) => ({ key: 'h' + i, nome: 'h' + i, grupo: 'Geral', total: 1 });
    render(<window.PaginaHabilidades lang="pt" habilidades={Array.from({ length: 40 }, (_, i) => H(i))} onRolar={() => {}} />);
    const cols = [...document.querySelectorAll('.pc-lista-col')];
    expect(cols).toHaveLength(3);
    expect(cols.map((c) => c.querySelectorAll('button[data-casa]').length).reduce((a, b) => a + b)).toBe(40);
    cols.forEach((c) => expect(c.querySelector('.pc-lista-grupo-tit').textContent).toBe('Geral'));
  });
});

/* 29/11/2026, usuário: "Na página magia, teremos as colunas Magia Básica, Magia
   Perdida e Magia Ancestral. Na página técnica, teremos as colunas Técnica
   Básica, Técnica Especializada e Técnica Especial." */
describe('Magias e Técnicas: uma coluna por tipo', () => {
  const titulos = () => [...document.querySelectorAll('.pc-lista-col')].map((c) => [
    c.querySelector('.pc-lista-grupo-nome').textContent,
    [...c.querySelectorAll('button[data-casa]')].map((b) => b.dataset.casa)]);
  it('Magias: Básica, Perdida e Ancestral, pelo tipo do catálogo', () => {
    render(<window.PaginaMagias lang="pt" onEvocar={() => {}} magias={[
      { key: 'luz', nome: 'Luz', nivel: 1, tipo: 'Básica' },
      { key: 'eco', nome: 'Eco Antigo', nivel: 2, tipo: 'Ancestral' },
      { key: 'bola', nome: 'Bola de Fogo', nivel: 3 },
    ]} />);
    expect(titulos()).toEqual([['Magia Básica', ['bola', 'luz']], ['Magia Perdida', []], ['Magia Ancestral', ['eco']]]);
    expect(document.querySelectorAll('.pc-lista-col')[1].textContent).toContain('Nenhuma.');
  });
  it('Técnicas: Básica, Especializada e Especial', () => {
    render(<window.PaginaTecnicas lang="pt" tecnicas={[
      { key: 'desviar', nome: 'Desviar', tipo: 'Básica', total: 3 },
      { key: 'furia', nome: 'Fúria', tipo: 'Especializada', total: 1 },
    ]} />);
    expect(titulos()).toEqual([['Técnica Básica', ['desviar']], ['Técnica Especializada', ['furia']], ['Técnica Especial', []]]);
  });
});
