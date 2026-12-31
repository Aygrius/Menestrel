/* ============================================================
   fichas-em-lista.test.jsx — toda ficha em LISTA, por extenso
   ============================================================
   "Eu quero que esse mesmo tipo de alteração seja feito para magias, itens,
    criaturas, etc. Sem minicards, e com listas por extenso." (usuário,
    26/09/2026)

   O que já valia para a janela da criatura do bestiário (ver
   criatura-ficha-secoes.test.jsx) passou a valer para as janelas de magia,
   técnica, habilidade e item, e para a ficha de criatura do Diário: nenhum
   quadro de valor (.best-detail-stats, .cficha-stat, .cficha-pill), linhas
   nome · valor, e as siglas do banco escritas por extenso.
   ============================================================ */
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../10-shell/shell.jsx';
import './ataques-criatura.jsx';
import './criatura-formulas.jsx';
import './conhecido-jogador.jsx';
import './catalogo-descritores.jsx';
import './catalogo-editor.jsx';
import './bestiario.jsx';
import { linhaEmQualquerGrupo } from '../test/compendio-tabela.js';
import '../13-diario/diario.jsx';

const TABELAS = {
  magias: [
    { key: 'bola', nome: 'Bola de Fogo', custo: 2, tipo: 'Básica', classe: 'Feitiço', evocacao: 'Instantânea', alcance: '30m',
      duracao: null, custo: 2, permissao: 'Mago', descricao: 'Uma esfera de fogo.', nivel_1: 'Um alvo.' },
    // Ritual: só nele aparecem os itens necessários (22/10/2026).
    { key: 'aprisionar', nome: 'Aprisionar', tipo: 'Perdida', evocacao: 'Ritual', custo: 3,
      descricao: 'Prende o alvo num círculo.\nItens necessários: Vela (7), Hidromel (1), Sangue Demoníaco (1).' },
  ],
  tecnicas: [{ key: 'lanca', nome: 'Carga de Lança', custo: 3, uso: 'Único', grupo_armas: 'CM,CL', grupo_armaduras: 'L,M',
    custo: 3, tipo: 'Especializada', descricao: 'Investida montada.',
    efeito: 'Um teste de Carga (Difícil) ignora a energia heroica de 1 alvo por 1 rodada.' }],
  habilidades: [{ key: 'alq', nome: 'Alquimia', custo: 1, grupo: 'Conhecimento', ajuste: 'intelecto', vantagem: 'Poções',
    desvantagem: null, custo: 2, descricao: null }],
  itens: [
    { slug: 'estalagem', nome: 'Diária em Estalagem Popular', valor_latao: 30, grupo: 'Serviços', icone: 'ti-home',
      descricao: null, efeito_positivo: 'Aumenta 1 de Energia Física.' },
    { slug: 'adaga', nome: 'Adaga', grupo: 'Armas', dano: 4, ajuste_atributo: 'FOR', valor_latao: 50, descricao: 'Lâmina curta.',
    ocupa: 1, categoria_equip: 'arma', grupo_armas: 'CL' },
    { slug: 'agua', nome: 'Água', grupo: 'Consumíveis', ocupa: 0.1, descricao: 'Um gole.' },
    { slug: 'livro_do_mago', nome: 'Livro do Mago', grupo: 'Itens', descricao: 'Grimório.' },
    { slug: 'livro_do_elementalista', nome: 'Livro Do Colégio Elemental', grupo: 'Itens', descricao: 'Grimório.' }],
  // De onde se aprende (22/10/2026): no lugar da Exclusividade.
  livro_pergaminhos: [
    { livro_slug: 'livro_do_mago', pergaminho_slug: 'pergaminho_bola' },
    { livro_slug: 'livro_do_elementalista', pergaminho_slug: 'pergaminho_bola' },
  ],
};

beforeAll(() => {
  window.UI = { Table: 'table', TableHeader: 'thead', TableBody: 'tbody', TableRow: 'tr', TableHead: 'th', TableCell: 'td', Badge: 'span', Input: 'input' };
  window.supabaseClient = {
    from: (tabela) => {
      const resposta = () => Promise.resolve({ data: TABELAS[tabela] || [], error: null });
      const box = {
        select: () => box, eq: () => box, order: () => box,
        range: () => resposta(),
        like: () => Promise.resolve({ data: [], error: null }),
        then: (ok, falha) => resposta().then(ok, falha),
      };
      return box;
    },
    rpc: async () => ({ data: false, error: null }),
    auth: { getUser: async () => ({ data: { user: { id: 'u1' } }, error: null }) },
  };
  window.useConhecidoDoJogador = () => ({ carregando: false, erro: null, conhecido: {
    magias: new Map(), tecnicas: new Set(), habilidades: new Set(), itens: new Set(), criaturas: new Set(),
  } });
});
afterEach(() => { cleanup(); });

const abrir = async (Lista, nome) => {
  render(<div className="menestrel-ui"><Lista ac={{}} lang="pt" /></div>);
  const linha = await vi.waitFor(() => {
    const tr = linhaEmQualquerGrupo(nome);   // um grupo por vez (05/12/2026)
    expect(tr).toBeTruthy();
    return tr;
  });
  fireEvent.click(linha);
  return vi.waitFor(() => {
    const det = document.querySelector('.best-detail');
    expect(det).toBeTruthy();
    return det;
  });
};
const linhas = (raiz) => [...raiz.querySelectorAll('.best-stat--linha')].map((li) => [
  li.querySelector('.best-stat-lbl').textContent.trim(),
  (li.querySelector('.best-stat-val') || { textContent: '' }).textContent.trim(),
]);
const passe = () => Object.fromEntries([...document.querySelectorAll('.item-passe .mn-celula')]
  .map((c) => [c.getAttribute('data-celula'), c.querySelector('.mn-celula-valor').textContent]));
const semMiniCard = (raiz) => {
  expect(raiz.querySelector('.best-detail-stats'), 'sobrou faixa de mini-cards').toBeNull();
  expect(raiz.querySelectorAll('.best-stat:not(.best-stat--linha)'), 'sobrou mini-card').toHaveLength(0);
};

/* "No caso das magias, Itens necessários será extraído da descrição e irá
   virar um item na lista." (usuário, 26/09/2026) */
describe('separarItensNecessarios', () => {
  const sep = (t) => window.separarItensNecessarios(t);
  it('a frase do fim sai do texto e vira a lista, sem o ponto', () => {
    expect(sep('Localiza abrigos.\nItens necessários: Água (2).')).toEqual({ texto: 'Localiza abrigos.', itens: 'Água (2)' });
  });
  it('"para:" e "para o ritual:" também', () => {
    expect(sep('X. \nItens necessários para: Vela (7), Água (10).').itens).toBe('Vela (7), Água (10)');
    expect(sep('X.\nItens necessários para o ritual: Carcaça (1).').itens).toBe('Carcaça (1)');
  });
  it('na mesma linha do parágrafo', () => {
    expect(sep('Não poderá deixar o local. Itens necessários: Vela (3).')).toEqual({ texto: 'Não poderá deixar o local.', itens: 'Vela (3)' });
  });
  it('sem a frase, nada muda', () => {
    expect(sep('Só texto.')).toEqual({ texto: 'Só texto.', itens: null });
    expect(sep(null)).toEqual({ texto: null, itens: null });
  });
});

describe('janelas do catálogo', () => {
  it('Magia que não é Ritual não mostra itens necessários, mesmo com itens gravados', async () => {
    TABELAS.magias.push({ key: 'sobrev', nome: 'Sobrevivente', tipo: 'Básica', evocacao: '10 rodadas', custo: 1, itens_necessarios: 'Água (2)' });
    const det = await abrir(window.MagiasList, 'Sobrevivente');
    TABELAS.magias.pop();
    expect(linhas(det).map((l) => l[0])).not.toContain('Itens necessários');
  });

  it('Magia com componentes: a descrição perde a frase e a lista ganha a linha, larga', async () => {
    const det = await abrir(window.MagiasList, 'Aprisionar');
    expect(det.querySelector('.best-desc').textContent).not.toMatch(/Itens necess/);
    const li = [...det.querySelectorAll('.best-stat--linha')].find((l) => l.textContent.startsWith('Itens necessários'));
    expect(li.querySelector('.best-stat-val').textContent).toBe('Vela (7), Hidromel (1), Sangue Demoníaco (1)');
    expect(li.classList.contains('best-stat--largo')).toBe(true);
  });

  /* A Exclusividade (permissão) saiu em 22/10/2026: qualquer profissão aprende
     pelo item. No lugar, os LIVROS que ensinam a magia (livro_pergaminhos). */
  it('Magia: lista com tipo, classe, evocação, alcance, custo e os livros — sem linha vazia', async () => {
    const det = await abrir(window.MagiasList, 'Bola de Fogo');
    semMiniCard(det);
    await vi.waitFor(() => expect(linhas(det)).toEqual([
      ['Tipo', 'Básica'], ['Classe', 'Feitiço'], ['Evocação', 'Instantânea'], ['Alcance', '30m'],
      // Sem a linha dos livros desde 30/11/2026.
      ['Custo', '2'],
    ]));
    expect(det.textContent).not.toMatch(/Livros/);
    expect(det.textContent).not.toMatch(/Exclusividade/);
  });

  it('Técnica: armas e armaduras em sigla; sem Categoria nem Custo', async () => {
    const det = await abrir(window.TecnicasList, 'Carga de Lança');
    semMiniCard(det);
    const mapa = Object.fromEntries(linhas(det));
    // 01/12/2026: sem "Categoria" e "Custo"; "Grupo de armas" e "Grupo de armaduras".
    expect(mapa['Categoria']).toBeUndefined();
    expect(mapa['Custo']).toBeUndefined();
    // "Pode abreviar as armas 'PL, PM'" (26/09/2026).
    expect(mapa['Grupo de armas']).toBe('CM, CL');
    expect(mapa['Grupo de armaduras']).toBe('AL, AM');   // sigla, como as armas (01/12/2026)
    // A permissão saiu das técnicas (22/10/2026), como das magias.
    expect(det.textContent).not.toMatch(/Exclusividade/);
  });

  /* O efeito em texto saiu (01/12/2026, usuário: "não precisamos mais da
     parte de efeito. Pois todos os efeitos vão ser informados nos campos"). */
  it('Técnica não mostra mais o efeito em texto', async () => {
    const det = await abrir(window.TecnicasList, 'Carga de Lança');
    expect(det.querySelector('.best-secao--efeito')).toBeNull();
    expect(det.textContent).not.toMatch(/ignora a energia heroica/);
  });

  it('Habilidade sem descrição também abre, com o atributo por extenso', async () => {
    const det = await abrir(window.HabilidadesList, 'Alquimia');
    expect(Object.fromEntries(linhas(det))).toEqual({
      // No Compêndio, o Grupo e a Restrição de armadura voltaram (09/12/2026, usuário).
      Grupo: 'Conhecimento', Atributo: 'Intelecto', 'Restrição de armadura': 'Nenhuma', 'Restrição de arma': 'Nenhuma', Vantagem: 'Poções', Custo: '2',
    });
  });

  /* 28/09/2026: "o botão ocupa deve mostrar o '3.0' como '3', mantenha apenas
     o '0.1' como '0.1' [...] O card de atributo, deve mostrar 'Agi' ao invés
     de 'AGI'. Adicione o 'Grupo', 'CL' como card." */
  /* Passe do item (22/10/2026): dano, grupo e ocupa sobem para o passe do
     topo e saem da lista — "nada rotulado duas vezes". */
  it('Item: sem mini-card; atributo em sigla curta na lista; dano, ocupa sem ",0" e grupo no passe', async () => {
    const det = await abrir(window.ItensList, 'Adaga');
    semMiniCard(det);
    const mapa = Object.fromEntries(linhas(det));
    /* 27/10/2026: o atributo voltou a ser por extenso — 'For' virou 'Força'
       (pedido do usuário: 'Atributo "Per" vira "Percepção"'). A abreviação
       de 28/09 resolvia o CAIXA ALTA gritando; o nome inteiro resolve isso
       E a decifração das três letras. */
    // Desde 30/10/2026 o atributo é dito na frase das Características.
    expect(mapa['Atributo']).toBeUndefined();
    // 15/11/2026: "Seu ataque é ajustado pelo atributo agilidade, e seu grupo é o de corte leve."
    // Sem a frase da arma desde 03/12/2026 (usuário): Ajuste e Grupo viram linhas.
    expect(det.textContent).not.toMatch(/ajustado pelo atributo/);
    // No Compêndio o Dano é linha da lista de duas colunas (15/11/2026, "como é feito com 'criaturas', etc.").
    expect(mapa['Dano']).toBe('4');
    /* SEM O PASSE (15/11/2026, usuário: "Remove o card e transforme em lista,
       dano, resistência e ocupa"): o passe fica só para a magia do item. */
    expect(document.querySelector('.item-passe')).toBeNull();
    const numero = (k) => det.querySelector(`[data-numero="${k}"] .item-numero-valor`).textContent;
    expect(numero('dano')).toBe('4');
    expect(numero('ocupa')).toBe('+1');   // com o + desde 30/12/2026
  });

  /* Item cujo único número é Ocupa não ganha passe (uma faixa vazia): o
     Ocupa fica em Características. */
  it('Item: ocupa fracionário mantém a casa decimal', async () => {
    const det = await abrir(window.ItensList, 'Água');
    expect(document.querySelector('.item-passe')).toBeNull();
    /* Desde 30/10/2026 o "Ocupa" é dito na frase das Características ("1 de
       peso livre por unidade"), com a mesma vírgula decimal. */
    expect(Object.fromEntries(linhas(det))['Ocupa']).toBeUndefined();
    // Célula "Carga" desde 07/11/2026, com a vírgula decimal.
    // Com o + desde 30/12/2026 (usuário: "+0,5 de Peso").
    expect(document.querySelector('[data-numero="ocupa"] .item-numero-valor').textContent).toBe('+0,1');
  });
});

/* "Ao clicar em um item, mostrar nas características as restrições de mana
   que a armadura tem" (usuário, 11/11/2026): o mod_kar entra como a linha
   Karma, com sinal e no azul do karma; sem restrição, a linha não aparece. */
describe('a restrição de karma nas características do item', () => {
  it('cota média: Karma −10, no azul', () => {
    const { container } = render(<window.BestItemFicha lang="pt"
      it={{ nome: 'Cota', descricao: 'Cota de malha.', defesa: 2, absorcao: 3, mod_kar: -10 }} />);
    const linha = container.querySelector('[data-numero="karma"]');
    expect(linha.querySelector('dt').textContent).toBe('Karma');
    expect(linha.querySelector('.item-numero-valor').textContent).toBe('-10');
    expect(linha.querySelector('.item-numero-valor').classList.contains('st-tom--azul')).toBe(true);
  });
  it('colete de couro, sem restrição: nenhuma linha de karma', () => {
    const { container } = render(<window.BestItemFicha lang="pt"
      it={{ nome: 'Colete', descricao: 'Colete de couro.', defesa: 1, absorcao: 1, mod_kar: 0 }} />);
    expect(container.querySelector('[data-numero="karma"]')).toBeNull();
  });
  it('joia que abre karma: +2', () => {
    expect(window.numerosDoItem({ mod_kar: 2 }, 'pt').find((c) => c.chave === 'karma').valor).toBe('+2');
  });
  // 31/12/2026, usuário: "O bônus deve ser mostrado em 'Características', não na descrição."
  it('peça e kit de armadura dizem o bônus do conjunto completo', () => {
    const conj = (it) => (window.numerosDoItem({ grupo: 'Armaduras', ...it }, 'pt').find((c) => c.chave === 'conjunto') || {}).valor;
    expect(conj({ conjunto: 'leve-calco', tipo_armadura: 'L', slot_equip: 'cabeca' })).toBe('+2 Absorção, +2 Defesa, +10 Energia Heroica');
    expect(conj({ conjunto: 'pesada-verrogar', tipo_armadura: 'P' })).toBe('+4 Absorção, +4 Energia Física');
    expect(conj({ conjunto: 'media-natural', tipo_armadura: 'M', slot_equip: 'dorso' })).toBe('+3 Absorção, +1 Defesa');
    expect(conj({ tipo_armadura: 'L', slot_equip: 'cabeca' })).toBeUndefined();
  });
});

/* "Já que você colocou o texto 'Efeito', coloque acima o texto 'Descrição'.
   Isso vale para habilidades, magias, etc." (usuário, 26/09/2026) */
describe('a descrição tem título em toda janela', () => {
  const titulos = (det) => [...det.querySelectorAll('.best-secao-titulo')].map((t) => t.textContent.trim());
  it.each([
    ['MagiasList', 'Bola de Fogo'], ['TecnicasList', 'Carga de Lança'], ['ItensList', 'Adaga'],
  ])('%s: "Descrição" é o primeiro título', async (lista, nome) => {
    const det = await abrir(window[lista], nome);
    expect(titulos(det)[0]).toBe('Descrição');
  });

  // O Efeito em texto saiu em 01/12/2026: depois da Descrição vêm as Características.
  it('Técnica: Descrição, sem Efeito', async () => {
    const det = await abrir(window.TecnicasList, 'Carga de Lança');
    expect(titulos(det)[0]).toBe('Descrição');
    expect(titulos(det)).not.toContain('Efeito');
  });

  it('sem descrição, a seção some — não fica um título sozinho', async () => {
    const det = await abrir(window.HabilidadesList, 'Alquimia');
    expect(titulos(det)).not.toContain('Descrição');
  });
});

describe('ficha de criatura do Diário', () => {
  const ENTRADA = {
    id: 7, tipo: 'criatura', nome: 'Lobo', estagio: 2, plano: 'Material', elemento: 'Terra',
    coletivo: 'Grupo Médio', peso: 40, intelecto: 'a', aura: 0, carisma: 1, forca: 3, fisico: 2,
    agilidade: 3, percepcao: 4, energia_fisica: 12, energia_heroica: 8, armadura: 'L', defesa: 2,
    absorcao: 1, velocidade: 18, ataque: 'Mordida', dano_l: 4, dano_100: 12,
    tecnicas_especiais: 'Ataque Oportuno, Esquiva', habilidades: 'Rastrear',
  };
  const montar = () => render(<div className="menestrel-ui"><window.CriaturaFicha entrada={ENTRADA} lang="pt" /></div>);
  const secao = (titulo) => [...document.querySelectorAll('.best-secao')]
    .find((s) => s.querySelector('.best-secao-titulo').textContent.trim() === titulo);

  it('a descrição vem com o título', () => {
    render(<div className="menestrel-ui"><window.CriaturaFicha entrada={{ ...ENTRADA, descricao: 'Caçador de matilha.' }} lang="pt" /></div>);
    const sec = document.querySelector('.best-secao--descricao');
    expect(sec.querySelector('.best-secao-titulo').textContent).toBe('Descrição');
    expect(sec.textContent).toMatch(/Caçador de matilha/);
  });

  it('sem bolha, caixa, selo nem pílula', () => {
    montar();
    for (const sel of ['.cficha-stat', '.cficha-pill', '.cficha-dano', '.cficha-thresh', '.diario-det-attr']) {
      expect(document.querySelector(sel), sel).toBeNull();
    }
  });

  /* O PADRÃO DE JANELAS (09/12/2026, usuário): a criatura da Ambientação é o
     MESMO corpo do Compêndio (CriaturaCorpo) — mesmas seções, mesmos rótulos. */
  it('o corpo é o do Compêndio: Características, Informações, Atributos, por extenso', async () => {
    montar();
    await vi.waitFor(() => expect(secao('Características')).toBeTruthy());
    expect(Object.fromEntries(linhas(secao('Características')))).toMatchObject({
      Plano: 'Material', Elemento: 'Terra', Grupo: 'Médio', Peso: '40kg',
    });
    expect(linhas(secao('Atributos')).map(([l]) => l)).toEqual(
      ['Intelecto', 'Aura', 'Carisma', 'Força', 'Físico', 'Agilidade', 'Percepção']);
    expect(Object.fromEntries(linhas(secao('Informações')))).toMatchObject({
      Estágio: '2', 'Energia Física': '12', 'Energia Heroica': '8', Armadura: 'L2',
    });
  });

  it('sem a seção Combate da cópia antiga, que chamava a coluna de ataque de dano', async () => {
    montar();
    await vi.waitFor(() => expect(secao('Características')).toBeTruthy());
    expect(secao('Combate')).toBeUndefined();
    expect(document.body.textContent).not.toMatch(/Dano contra armadura/);
  });
});

/* "Mude o texto 'quem aprende' para 'Exclusividade', e informe o nome das
   profissões de forma abreviada com 3 letras [...] mostre o título abreviado
   'Arq'" e "'5 quilômetros' vira '5 km'" (usuário, 26/09/2026). */
describe('abreviações', () => {
  it('alcance: quilômetros → km, metros → m', () => {
    expect(window.abreviarAlcance('5 quilômetros')).toBe('5 km');
    expect(window.abreviarAlcance('20 metros')).toBe('20 m');
    expect(window.abreviarAlcance('Toque')).toBe('Toque');
    expect(window.abreviarAlcance('10 km')).toBe('10 km');
  });
});

/* 26/09/2026: "na tabela de itens, eu quero que mostre o ícone do item junto
   com o nome" e "o campo descrição não está aparecendo nos itens do tipo
   serviço" — o texto dessas diárias mora no efeito positivo, que a janela
   nunca mostrava. */
describe('itens: ícone na tabela e efeitos na janela', () => {
  /* A linha da tabela (03/12/2026, usuário: "Quero esse mesmo padrão [da
     Nova batalha] substituindo os cards"): sem pintura nem ícone; a casinha
     antes do nome leva o preço na moeda maior. */
  /* 05/12/2026 ("Troque pelo artifact."): a casinha saiu; o preço é a coluna
     Preço, o valor com a moeda pequena ao lado. Continua sem pintura nem ícone. */
  // Só nome e grupo do lado de fora (09/12/2026, usuário): o preço mora na janela.
  it('a linha leva só o nome e o grupo, sem ícone nem preço', async () => {
    render(<div className="menestrel-ui"><window.ItensList ac={{}} lang="pt" /></div>);
    const tr = await vi.waitFor(() => {
      const t = linhaEmQualquerGrupo('Diária em Estalagem');
      expect(t).toBeTruthy();
      return t;
    });
    expect(tr.querySelector('i.ti')).toBeNull();
    expect(tr.querySelector('[data-col="preco"]')).toBeNull();
    expect(tr.querySelector('.part-estagio-rot')).toBeNull();
  });

  it('o serviço sem descrição mostra o efeito positivo', async () => {
    const det = await abrir(window.ItensList, 'Diária em Estalagem');
    // Em Características desde 26/09/2026 (as abas de efeito foram unidas a ela).
    /* "Efeito positivo"/"Efeito negativo" viraram uma linha "Efeitos" só, em
       rótulo e número (28/10/2026) — ver item-modal-icones.test.jsx. */
    /* E desde 30/10/2026, dito na frase das Características ("Este item
       protege 30 de frio, mas causa 1 de má fama.", usuário). */
    // Em Características desde 03/12/2026 (usuário): "Energia Física +1".
    expect(det.textContent).not.toMatch(/Este item/);
    expect(det.textContent).toMatch(/Energia Física\s*\+1/);
    expect(det.querySelector('.best-secao--efeito')).toBeNull();
  });
});

/* "Ao abrir um item de arma, é preciso informar se a arma é boa contra
   armaduras leves, armaduras médias e armaduras pesadas." (usuário, 26/09/2026) */
describe('arma: eficácia contra cada armadura', () => {
  it('positivo é Boa, zero Normal, negativo Fraca — com o número', () => {
    expect(window.eficaciaContraArmadura(4, false)).toBe('Boa (+4)');
    expect(window.eficaciaContraArmadura(0, false)).toBe('Normal (0)');
    expect(window.eficaciaContraArmadura(-2, false)).toBe('Fraca (−2)');
    expect(window.eficaciaContraArmadura(null, false)).toBeNull();
  });

  /* Desde 30/10/2026 é dito na frase das Características ("O dano máximo
     base é 20, possui +2 contra armaduras pesadas, 0 contra armaduras médias
     e -2 contra armaduras leves.", usuário), de pesada para leve. */
  it('a janela da arma diz as três, numa linha "Destreza"', async () => {
    TABELAS.itens = [...TABELAS.itens, { slug: 'lanca', nome: 'Lança', grupo: 'Armas', categoria_equip: 'arma', dano: 20, dano_l: -4, dano_m: 0, dano_p: 4 }];
    const det = await abrir(window.ItensList, 'Lança');
    // Pesada/Média/Leve numa linha só, sem sinal (07/11/2026, usuário: "vira 'Destreza' e o valor aparece 7/4/6").
    expect(det.querySelector('[data-numero="eficacia"] .best-stat-lbl').textContent).toBe('Destreza');
    expect(det.querySelector('[data-numero="eficacia"] .item-numero-valor').textContent).toBe('4/0/-4');
  });

  it('item que não é arma não mostra', async () => {
    const det = await abrir(window.ItensList, 'Diária em Estalagem');
    expect(Object.keys(Object.fromEntries(linhas(det)))).not.toContain('Contra armaduras leves');
  });
});

/* O ÍCONE AO LADO DO NOME SAIU (03/12/2026): a linha da tabela é só a
   casinha do número e o nome — o custo, na magia, na técnica e na habilidade. */
/* 05/12/2026 ("Troque pelo artifact."): a casinha virou coluna — "Aprender"
   na magia e na técnica (o custo é o de aprendizado). A habilidade não tem
   coluna de custo na proposta: a linha dela é o nome e o atributo. */
describe('a casinha do número, em cada tabela', () => {
  const casinhaDe = async (Lista, nome) => {
    render(<div className="menestrel-ui"><Lista ac={{}} lang="pt" /></div>);
    const tr = await vi.waitFor(() => {
      const t = linhaEmQualquerGrupo(nome);
      expect(t).toBeTruthy();
      return t;
    });
    expect(tr.querySelector('i.ti')).toBeNull();
    expect(tr.querySelector('.mn-linha-num')).toBeNull();
    return tr.querySelector('[data-col="custo"]') || tr.querySelector('[data-col="ajuste"]');
  };
  // Só o nome e o grupo do lado de fora, nas três (09/12/2026, usuário).
  it('magia', async () => { expect(await casinhaDe(window.MagiasList, 'Bola de Fogo')).toBeNull(); });
  it('técnica', async () => { expect(await casinhaDe(window.TecnicasList, 'Carga de Lança')).toBeNull(); });
  it('habilidade', async () => { expect(await casinhaDe(window.HabilidadesList, 'Alquimia')).toBeNull(); });
});

describe('item com resistência', () => {
  it('a janela mostra a Resistência', async () => {
    TABELAS.itens = [...TABELAS.itens, { slug: 'escudo', nome: 'Escudo de Madeira', grupo: 'Armaduras', resistencia: 12 }];
    await abrir(window.ItensList, 'Escudo de Madeira');
    // Na lista desde 15/11/2026 (o passe ficou para a magia).
    expect(document.querySelector('[data-numero="resistencia"] .item-numero-valor').textContent).toBe('12');
  });
});

/* "Em todos os modais de conhecidos, reinos, itens, magias, técnicas, etc,
   use as abas de navegação para cada título." (usuário, 26/09/2026) — as abas
   saem das seções desenhadas (useAbasDoCorpo). */
describe('abas nos modais de detalhe', () => {
  const abas = () => [...document.querySelectorAll('.best-abas [role="tab"]')].map((b) => b.textContent);
  const visivel = (sel) => { const el = document.querySelector(sel); return !!el && !el.closest('[hidden]'); };

  // Os níveis moram na Descrição em toda janela de magia (26/09/2026).
  /* 30/11/2026: "'descrição', 'efeito', 'característica', etc, sejam uma aba
     só, o trilho superior sai, e teremos 4 colunas". */
  it('magia: Descrição e Características na mesma página, sem trilho', async () => {
    await abrir(window.MagiasList, 'Bola de Fogo');
    expect(abas()).toEqual([]);
    expect(visivel('.best-secao--descricao')).toBe(true);
    expect(visivel('.best-secao--lista')).toBe(true);
    expect(document.querySelector('.modal-ficha-unica')).toBeTruthy();
  });

  /* Item é página única desde 22/10/2026 ("passe + página única", usuário). */
  it('técnica e item são página única', async () => {
    await abrir(window.TecnicasList, 'Carga de Lança');
    expect(abas()).toEqual([]);
    cleanup();
    await abrir(window.ItensList, 'Adaga');
    expect(abas()).toEqual([]);
    expect(document.querySelector('.modal-best-detalhe .best-secao--lista')).toBeTruthy();
  });
});

/* ── AS TRÊS LEITURAS DO CARD DO ITEM (27/10/2026) ─────────────────────────
   Pedidos do usuário sobre o card de visualização do item: "Alcance adicione
   o 'm' após o número", 'Atributo "Per" vira "Percepção"', 'Grupo "PM" vira
   "Perfuração Média"'.

   As três eram a mesma coisa: um número ou uma sigla sem nada que os
   explicasse. Os nomes já existiam no projeto — SIGLA_ATRIBUTO_EXTENSO aqui e
   GRUPOS_ARMAS em 01-core/game-data.jsx —, só não eram lidos no card.
   Conferido no navegador: "Alcance 1 m", "Atributo Percepção", "Grupo Corte
   Médio". */
describe('o item se explica sem tabela ao lado', () => {
  const bestiario = readFileSync(resolve(__dirname, './bestiario.jsx'), 'utf8');

  it('o alcance diz a unidade', () => {
    expect(bestiario).toMatch(/function alcanceEmMetros\(v\) \{/);
    // Na frase desde 30/10/2026, por extenso: "seu alcance é de 5 metros."
    expect(bestiario).toMatch(/\$\{metros === 1 \? 'metro' : 'metros'\}/);
    expect(bestiario).toMatch(/return `\$\{String\(n\)\.replace\('\.', ','\)\} m`;/);
  });

  it('o atributo vem por extenso, da tabela que já existia', () => {
    // Na frase desde 30/10/2026, na cor do atributo.
    expect(bestiario).toMatch(/const atributo = atributoPorExtenso\(it\.ajuste_atributo, en\);/);
  });

  /* O passe e a linha são o MESMO dado, e quando o passe mostra o Grupo a
     linha some (ver `omitir`): a sigla no passe seria a única leitura
     possível em metade dos casos. */
  it('o grupo vem por extenso na linha E no passe', () => {
    expect(bestiario).toMatch(/function gruposDeArmaPorExtenso\(v, en\) \{/);
    // A linha virou frase em 30/10/2026: "Pertence ao grupo de armas Corte Médio."
    expect(bestiario).toMatch(/const grupos = sai\('grupo'\) \? null : gruposDeArmaPorExtenso\(it\.grupo_armas, en\);/);
    expect(bestiario).toMatch(/valor: gruposDeArmaPorExtenso\(it\.grupo_armas, en\)/);
  });

  /* Sigla fora da tabela passa inteira: dado estranho no catálogo aparece
     como está, em vez de sumir da tela. */
  it('e a sigla desconhecida não some', () => {
    const f = window.gruposDeArmaPorExtenso;
    expect(f).toBeTypeOf('function');
    expect(f('CM', false)).toBe('Corte Médio');
    expect(f('PM', false)).toBe('Perfuração Média');
    expect(f('PM', true)).toBe('Medium Piercing');
    expect(f('CM, PL', false)).toBe('Corte Médio, Perfuração Leve');
    expect(f('XX', false)).toBe('XX');
    expect(f(null, false)).toBeNull();
  });

  it('e o alcance zero continua sem linha', () => {
    const a = window.alcanceEmMetros;
    expect(a(0)).toBeNull();
    expect(a(null)).toBeNull();
    expect(a(30)).toBe('30 m');
  });
});
