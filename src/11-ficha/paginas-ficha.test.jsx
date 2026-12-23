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
  /* Desde 03/12/2026 a tabela da Nova batalha ("Quero esse mesmo padrão [...]
     Teremos 6 colunas na página"), sem o cartão lateral: "Ao clicar em uma
     magia, habilidade, etc, não vai mostrar o card lateral direito, vai abrir
     o modal com todas as informações". */
  it('Habilidades moram na tabela de linhas, sem cartão lateral', () => {
    render(<window.PaginaHabilidades lang="pt" habilidades={HABS} onRolar={() => {}} />);
    expect(casas()).toEqual(['arrombar', 'correr']);
    const casa = document.querySelector('button[data-casa="correr"]');
    expect(casa.classList.contains('mn-linha')).toBe(true);
    expect(casa.closest('.pc-tabela .mn-linhas')).toBeTruthy();
    expect(document.querySelector('.pc-painel')).toBeNull();
    fireEvent.click(casa);
    expect(document.querySelector('[role="dialog"]').textContent).toContain('Correr');
  });

  it('as aperfeiçoadas moram na janela da habilidade', () => {
    render(<window.PaginaHabilidades lang="pt" habilidades={[
      { key: 'idioma', nome: 'Idiomas', grupo: 'Conhecimento', total: 10,
        aperfeicoadas: [{ nome: 'Khuzdul', nativo: true }, { nome: 'Élfico' }] },
    ]} />);
    fireEvent.click(document.querySelector('button[data-casa="idioma"]'));
    const janela = document.querySelector('[role="dialog"] .pc-aperf');
    expect(janela.textContent).toContain('Khuzdul');
    expect(janela.textContent).toContain('Nativo');
    expect(janela.textContent).toContain('Élfico');
  });
});

/* SEM LEQUE (02/12/2026, usuário: "teremos um botão no card de visualização
   à direita no rodapé. Este botão irá abrir um modal para usar e selecionar o
   nível, etc. Não teremos mais o leque aqui."). Na tela estreita (jsdom), o
   mesmo botão no rodapé da janela da casa. */
const botaoUsar = () => [...document.querySelectorAll('.ms-footer button')].find((b) => b.textContent === 'Usar');
/* UMA JANELA SÓ (03/12/2026, usuário: "adicione o seletor de dificuldade pois
   não precisamos de dois modais"): o clique na habilidade abre direto a janela
   de usar (AtalhosFicha, que tem a dificuldade e o Usar). A bloqueada também
   abre: é a janela que diz o porquê e trava o Usar. */
describe('Habilidades: o clique abre a janela de usar', () => {
  it('sem leque e sem a janela da casa', () => {
    let usou = null;
    render(<window.PaginaHabilidades lang="pt" habilidades={HABS} onUsar={(k) => { usou = k; }} />);
    fireEvent.click(document.querySelector('button[data-casa="correr"]'));
    expect(document.querySelector('.inv-leque-bolha')).toBeNull();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(usou).toBe('correr');
  });

  it('a bloqueada fica apagada na lista', () => {
    render(<window.PaginaHabilidades lang="pt" habilidades={HABS} onUsar={() => {}} />);
    expect(document.querySelector('button[data-casa="arrombar"]').classList.contains('is-apagada')).toBe(true);
  });
});

describe('Magias: o botão Usar no rodapé', () => {
  /* UMA JANELA SÓ (03/12/2026, usuário: "Não precisamos de dois modais, o
     seletor de nível fica no mesmo modal"): o clique na magia já abre a
     janela de evocar — sem a janela da casa no meio. */
  it('o clique na magia abre direto a janela de evocar', () => {
    let ev = null;
    render(<window.PaginaMagias lang="pt" magias={[{ key: 'luz', nome: 'Luz', nivel: 1 }]} onEvocar={(k) => { ev = k; }} />);
    fireEvent.click(document.querySelector('button[data-casa="luz"]'));
    expect(document.querySelector('.inv-leque-bolha')).toBeNull();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(ev).toBe('luz');
  });

  it('o quadro da magia: duas colunas, e a criatura só pelo tipo', () => {
    render(<window.QuadroDaMagia lang="pt" m={{ alcance: '10 m', duracao: '1 hora', forma: 'Invocação',
      criaturas_invocadas: 'Enviado Menor, Enviado I, Enviado II' }} />);
    expect(document.querySelector('.mn-janela-quadro.pc-quadro-duas')).toBeTruthy();
    const linhas = Object.fromEntries([...document.querySelectorAll('.mn-janela-linha')]
      .map((l) => [l.querySelector('dt').textContent, l.querySelector('dd').textContent]));
    expect(linhas['Criatura']).toBe('Enviado');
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
    // Habilidades e Combate saíram em 23/12/2026: moram no Ctrl+K.
    ['habilidades', 'combate'].forEach((aba) => {
      expect(ficha, aba).not.toMatch(new RegExp(`botaoPagina\\('${aba}'`));
    });
    // 06/12/2026: "Remove o sistema de amigos."
    expect(ficha).not.toMatch(/botaoPagina\('amigos'/);
    expect(ficha).not.toMatch(/<AmigosFab|<PaginaAmigos/);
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
  /* 06/12/2026, usuário: 'remova o texto "Tot." e coloque o número do total à
     direita. Igual é em "identificação"'. */
  it('uma linha por técnica, com o total à direita e sem "Tot."', () => {
    render(<window.PaginaTecnicas lang="pt" tecnicas={TECS} />);
    expect(casas()).toEqual(['esquiva', 'furia']);
    const linha = document.querySelector('button[data-casa="esquiva"]');
    expect(linha.querySelector('.mn-linha-valor').textContent).toBe('7');
    expect(linha.lastElementChild.className).toBe('mn-linha-valor');
    expect(linha.textContent).not.toMatch(/Tot./);
    // Duas colunas por tipo (03/12/2026).
    expect(document.querySelector('.pc-tabela-grupo--2 .mn-linhas.is-colunas-2')).toBeTruthy();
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
describe('os pontos acima das tabelas', () => {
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
    return { nome: casa.querySelector('.mn-linha-nome'), glifo: casa.querySelector('i.ti') };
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
    // Sem onEvocar (quem só olha), o clique abre a janela da casa, com o quadro da magia.
    render(<window.PaginaMagias lang="pt"
      magias={[{ key: 'piromanipulacao', nome: 'Piromanipulação', nivel: 3, item: 'Anel Narya' }]} />);
    fireEvent.click(document.querySelector('button[data-casa="piromanipulacao"]'));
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
    const grupos = [...document.querySelectorAll('.pc-tabela-grupo')].map((g) => [
      g.querySelector('.pc-tabela-tit').textContent, [...g.querySelectorAll('button[data-casa]')].map((b) => b.dataset.casa)]);
    expect(grupos).toEqual([['Profissional', ['agricultura', 'artesanato']], ['Subterfúgio', ['arrombar']], ['Manobra', ['correr', 'escalar']]]);
  });

  /* Os três cartões de lista de 29/11/2026 deram lugar a uma tabela por grupo
     (03/12/2026): o grupo não se parte mais entre colunas. */
  it('um grupo grande fica numa tabela só', () => {
    const H = (i) => ({ key: 'h' + i, nome: 'h' + i, grupo: 'Geral', total: 1 });
    render(<window.PaginaHabilidades lang="pt" habilidades={Array.from({ length: 40 }, (_, i) => H(i))} onRolar={() => {}} />);
    const grupos = [...document.querySelectorAll('.pc-tabela-grupo')];
    expect(grupos).toHaveLength(1);
    expect(grupos[0].querySelectorAll('button[data-casa]')).toHaveLength(40);
  });
});

/* 29/11/2026, usuário: "Na página magia, teremos as colunas Magia Básica, Magia
   Perdida e Magia Ancestral. Na página técnica, teremos as colunas Técnica
   Básica, Técnica Especializada e Técnica Especial." */
describe('Magias e Técnicas: uma coluna por tipo', () => {
  const titulos = () => [...document.querySelectorAll('.pc-tabela-grupo')].map((c) => [
    c.querySelector('.pc-tabela-tit').textContent,
    [...c.querySelectorAll('button[data-casa]')].map((b) => b.dataset.casa)]);
  it('Magias: Básica, Perdida e Ancestral, pelo tipo do catálogo', () => {
    render(<window.PaginaMagias lang="pt" onEvocar={() => {}} magias={[
      { key: 'luz', nome: 'Luz', nivel: 1, tipo: 'Básica' },
      { key: 'eco', nome: 'Eco Antigo', nivel: 2, tipo: 'Ancestral' },
      { key: 'bola', nome: 'Bola de Fogo', nivel: 3 },
    ]} />);
    // 06/12/2026 ("Quando não houver técnica ou magia especializada, nem
    // precisa mostrar a coluna"): a Perdida, vazia, não aparece.
    expect(titulos()).toEqual([['Magia Básica', ['bola', 'luz']], ['Magia Ancestral', ['eco']]]);
  });
  it('Técnicas: Básica, Especializada e Especial', () => {
    render(<window.PaginaTecnicas lang="pt" tecnicas={[
      { key: 'desviar', nome: 'Desviar', tipo: 'Básica', total: 3 },
      { key: 'furia', nome: 'Fúria', tipo: 'Especializada', total: 1 },
    ]} />);
    expect(titulos()).toEqual([['Técnica Básica', ['desviar']], ['Técnica Especializada', ['furia']]]);
  });
  it('sem nada em coluna nenhuma, fica só a primeira', () => {
    render(<window.PaginaTecnicas lang="pt" tecnicas={[]} />);
    expect(titulos()).toEqual([['Técnica Básica', []]]);
  });
});

/* COMBATE (09/12/2026, usuário: "Vamos transformar as páginas 'Técnicas' e
   'Magias' em uma página chamada 'Combate'. Teremos 6 colunas nessa página, 3
   para técnicas sem especificar o tipo delas e 3 para magias"). */
describe('Combate: técnicas e magias numa página', () => {
  const TECS = [
    { key: 'golpe', nome: 'Golpe Duplo', tipo: 'Especializada', total: 7 },
    { key: 'bloqueio', nome: 'Bloqueio', tipo: 'Básica', total: 3 },
  ];
  const MAGS = [{ key: 'luz', nome: 'Luz', nivel: 1, tipo: 'Perdida' }];
  it('dois blocos, Técnicas e Magias, de três colunas cada, sem o tipo', () => {
    render(<window.PaginaCombate lang="pt" tecnicas={TECS} magias={MAGS} onEvocar={() => {}} />);
    const tits = [...document.querySelectorAll('.pc-tabela-tit')].map((h) => h.textContent);
    expect(tits).toEqual(['Técnicas', 'Magias']);
    expect(document.querySelectorAll('.pc-tabela-grupo--3').length).toBe(2);
    expect(document.querySelectorAll('.mn-linhas.is-colunas-3').length).toBe(2);
    expect(document.body.textContent).not.toMatch(/Especializada|Básica|Perdida/);
    expect(casas()).toEqual(['t:bloqueio', 't:golpe', 'm:luz']);
  });
  it('a magia abre a janela de evocar; a técnica, a janela dela', () => {
    let ev = null;
    render(<window.PaginaCombate lang="pt" tecnicas={TECS} magias={MAGS} onEvocar={(k) => { ev = k; }} />);
    fireEvent.click(document.querySelector('button[data-casa="m:luz"]'));
    expect(ev).toBe('luz');
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    fireEvent.click(document.querySelector('button[data-casa="t:golpe"]'));
    expect(document.querySelector('[role="dialog"]')).toBeTruthy();
  });
});
