/* ============================================================
   arte-de-item-por-tipo.test.jsx — uma pintura por TIPO de item
   ============================================================
   Pedido do usuário em 26/10/2026: "Vamos criar as próximas 20 imagens do
   Figma, uma imagem apenas para livro."

   É a mesma regra dos equipáveis levada ao resto do catálogo. Antes a arte de
   item era por SLUG — uma imagem por entrada — e isso não escala: só de
   "Livro de …" e "Manual do …" são quase 160 entradas, todas do mesmo objeto.
   Agora o NOME do item escolhe o tipo, e o tipo tem uma pintura.

   O que este arquivo protege:
     • a tabela é ORDENADA e a ordem importa (a Pérola Fantasma é um navio,
       não uma pérola);
     • item COM região não entra aqui — um "Anel Dourado" não pode cair na
       pintura de minério;
     • todo destino da tabela existe no disco.

   Os nomes são os do catálogo de verdade, conferidos no banco.
   ============================================================ */
import { describe, it, expect, beforeAll } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

beforeAll(async () => {
  await import('../01-core/copy.jsx');
  await import('../01-core/constants.jsx');
  await import('../01-core/helpers.jsx');
  await import('../01-core/inventario-helpers.jsx');
  await import('../01-core/select-pill.jsx');
  await import('../01-core/clima-desgaste.jsx');
  await import('../01-core/game-data.jsx');
  await import('../01-core/forma-raca.jsx');
  await import('../01-core/tecnicas-efeito.jsx');
  await import('../01-core/magias-efeito.jsx');
  await import('../01-core/status-efeito.jsx');
  await import('../01-core/efeito-temporario.jsx');
  await import('../01-core/fabricacao.jsx');
  await import('../09-bestiario/criatura-formulas.jsx');
  await import('../12-batalha/batalha.jsx');
  await import('../10-shell/shell.jsx');
  await import('../07-inventario/inventario.jsx');
  await import('./atalhos-ficha.jsx');
  await import('./ficha.jsx');
});

// Item do catálogo SEM região: é por aí que a pintura de tipo entra.
const arte = (nome, extra = {}) => window.arteDoItem({ nome, slot_equip: null, ...extra });

describe('a obra: uma pintura para as ~160 do catálogo', () => {
  it.each([
    'Livro de Maira', 'Livro de Idiomas Khuzdul', 'Livro do Titã Fogo',
    'Livro da Ordem dos Oráculos', 'Manual do Mago', 'Manual da Guilda de Ladrões',
  ])('%s usa a pintura de livro', (nome) => {
    expect(arte(nome)).toBe('/itens/livro.webp');
  });
});

describe('os outros tipos', () => {
  it.each([
    ['Equipamento de Ferreiro', '/itens/equipamento.webp'],
    ['Equipamentos de Estudo', '/itens/equipamento.webp'],
    ['Elixir de Unicórnio', '/itens/elixir.webp'],
    ['Rubi', '/itens/gema.webp'],
    ['Água Marinha', '/itens/gema.webp'],
    ['Pedra Vidente', '/itens/gema.webp'],
    ['Ferro', '/itens/minerio.webp'],
    ['Aço', '/itens/minerio.webp'],
    ['Pedra', '/itens/minerio.webp'],
    ['Baú Grande', '/itens/bau.webp'],
    ['Arca', '/itens/bau.webp'],
    ['Tonel', '/itens/barril.webp'],
    ['Urna', '/itens/jarra.webp'],
    ['Mochila', '/itens/mochila.webp'],
    ['Saco', '/itens/saco.webp'],
    ['Quadro Rainha Tória', '/itens/quadro.webp'],
    ['Busto de Sivon', '/itens/estatua.webp'],
    ['Estátua de Maira', '/itens/estatua.webp'],
    ['Castelo', '/itens/casa.webp'],
    ['Taverna', '/itens/casa.webp'],
    ['Caravela', '/itens/barco.webp'],
    ['Carruagem Composta', '/itens/carroca.webp'],
    ['Carro de Boi', '/itens/carroca.webp'],
    ['Sela de Guerra', '/itens/sela.webp'],
    ['Cabeçada e Rédeas', '/itens/arreio.webp'],
    ['Virote Envenenado (Peçonha)', '/itens/virote.webp'],
    ['Dardo Envenenado (Toxina)', '/itens/dardo.webp'],
  ])('%s → %s', (nome, caminho) => {
    expect(arte(nome)).toBe(caminho);
  });
});

describe('a tabela é ordenada, e a ordem resolve ambiguidade', () => {
  it('a Pérola Fantasma é um navio, não uma pérola', () => {
    expect(arte('Pérola Fantasma')).toBe('/itens/barco.webp');
    expect(arte('Pérola Negra')).toBe('/itens/gema.webp');
  });
  it('a Moeda de Ouro não vira minério', () => {
    expect(arte('Moeda de Ouro de Alfiates')).toBe('/itens/moeda_ouro.webp');
    expect(arte('Moeda Antiga de Prata')).toBe('/itens/moeda_prata.webp');
    expect(arte('Ouro')).toBe('/itens/minerio.webp');
  });
});

describe('a variante empresta a pintura que já existe', () => {
  it.each([
    ['Pergaminho Bola de Fogo', '/itens/pergaminho.webp'],
    ['Frasco Incendiário', '/itens/frasco.webp'],
    ['Flecha Envenenada (Pandemônio)', '/itens/flecha.webp'],
    ['Banquete Exótico', '/itens/banquete.webp'],   // pintura própria desde 04/12/2026
    ['Vinho Élfico', '/itens/vinho.webp'],
    ['Vinho de Conti', '/itens/vinho.webp'],
    ['Refeição Profana', '/itens/refeicao.webp'],
    ['Caramanhola', '/itens/cantil.webp'],
  ])('%s → %s', (nome, caminho) => {
    expect(arte(nome)).toBe(caminho);
  });
});

/* ── A COLHEITA (28/10/2026) ──────────────────────────────────────────────
   "Todas as ervas devem ter a mesma imagem, todos os cogumelos devem ter a
   mesma imagem." (usuário)

   Antes disto eram duas pinturas por SLUG, `erva_rubashi` e `cogumelo_aria`:
   das três ervas e dos três cogumelos do catálogo, só um de cada tinha
   imagem — os outros quatro ficavam no glifo. Os arquivos viraram
   `erva.webp` e `cogumelo.webp`, e a tabela de tipos leva o nome inteiro a
   eles, como já fazia com Livro e Manual. */
describe('a colheita: uma pintura por tipo', () => {
  it.each(['Erva Amalil', 'Erva Azpha', 'Erva Rubashi'])('%s usa a pintura de erva', (nome) => {
    expect(arte(nome)).toBe('/itens/erva.webp');
  });
  it.each(['Cogumelo Aria', 'Cogumelo Lumenia', 'Cogumelo Rubus'])('%s usa a pintura de cogumelo', (nome) => {
    expect(arte(nome)).toBe('/itens/cogumelo.webp');
  });
  /* Os cogumelos mudaram em 30/12/2026 (usuário: "Precisamos de mais 2 tipos de
     cogumelo"): o Lumenia e o Rubus têm a pintura deles pelo slug; o Aria fica com
     a do tipo. As ervas, em 31/12/2026 ("Criar mais dois tipos de imagens de
     ervas"): a Amalil e a Rubashi têm a delas; a Azpha fica com a do tipo. */
  it('de erva e de cogumelo, só as duas novas de cada estão amarradas a um slug', () => {
    const presos = [...window.ARTE_ITEM_SLUG].filter((x) => /^(erva|cogumelo)_/.test(x));
    expect(presos.sort()).toEqual(['cogumelo_lumenia', 'cogumelo_orichalcum', 'erva_amalil', 'erva_rubashi']);
    expect(arte('Erva Azpha', { slug: 'erva_azpha' })).toBe('/itens/erva.webp');
    expect(arte('Erva Rubashi', { slug: 'erva_rubashi' })).toBe('/itens/erva_rubashi.webp');
    expect(arte('Osso Podre', { slug: 'osso_podre' })).toBe('/itens/marfim_podre.webp');
    expect(arte('Couro', { slug: 'couro_curtido' })).toBe('/itens/couro.webp');
    expect(arte('Madeira', { slug: 'madeira', base: 'lenha' })).toBe('/itens/madeira.webp');
    expect(arte('Cogumelo Lumenia', { slug: 'cogumelo_lumenia' })).toBe('/itens/cogumelo_lumenia.webp');
    expect(arte('Cogumelo Rubus', { slug: 'cogumelo_orichalcum' })).toBe('/itens/cogumelo_orichalcum.webp');
    expect(arte('Cogumelo Aria', { slug: 'cogumelo_aria' })).toBe('/itens/cogumelo.webp');
    expect(arte('Carne', { slug: 'carne' })).toBe('/itens/carne.webp');
    expect(arte('Carne Arcana', { slug: 'carne_mistica' })).toBe('/itens/carne_mistica.webp');
    expect(arte('Carne Sagrada', { slug: 'carne_celestial' })).toBe('/itens/carne_celestial.webp');
  });
  /* Flor e Planta ganharam pintura em 30/10/2026, pela mesma regra: uma para
     todas. O slug da flor é `flolha_*` — quem casa é o nome. */
  it.each(['Flor Griffonia', 'Flor Rubus', 'Flor Vinna'])('%s usa a pintura de flor', (nome) => {
    expect(arte(nome, { slug: 'flolha_x' })).toBe('/itens/flor.webp');
  });
  it.each(['Planta Inina', 'Planta Nex', 'Planta Subella'])('%s usa a pintura de planta', (nome) => {
    expect(arte(nome)).toBe('/itens/planta.webp');
  });
});

/* ── O TICKET E OS EMPRÉSTIMOS (30/10/2026) ──────────────────────────────
   "Crie mais uma imagem: um ticket (para diárias). Reaproveite algumas
   imagens para usar em itens." (usuário) Nomes do catálogo de verdade. */
describe('o ticket das diárias e os materiais emprestados', () => {
  it.each(['Diária em Estalagem Popular', 'Diária em Hospital', 'Diária no Estábulo'])('%s usa o ticket', (nome) => {
    expect(arte(nome)).toBe('/itens/ticket.webp');
  });
  it.each([
    ['Carne Podre', 'carne_draconica'], ['Couro Arcano', 'couro_draconico'], ['Marfim Sagrado', 'marfim_draconica'],
    ['Óleo', 'oleo_draconico'], ['Pena Podre', 'pena_celestial'],
  ])('%s empresta %s', (nome, arquivo) => {
    expect(arte(nome)).toBe('/itens/' + arquivo + '.webp');
  });
  // Quem tem pintura própria por slug não cai no empréstimo do nome.
  it('a pintura por slug vem antes do empréstimo', () => {
    expect(arte('Carne Profana', { slug: 'carne_demoniaca' })).toBe('/itens/carne_demoniaca.webp');
  });
});

/* ── A GOTA E OS PELOS (30/10/2026) ──────────────────────────────────────
   "Água ('gota' para usar no item Água e Água Suja), pêlos" (usuário). Um
   pelo por material; slugs conferidos no banco. */
describe('a gota e os pelos: uma pintura por slug', () => {
  it.each([
    // As gotas (agua, agua_suja) saíram em 04/12/2026: Água usa a do Karmaquoso, pela base.
    ['pelo', 'Pêlo'], ['pelo_dourado', 'Pêlo Arcano'], ['pelo_podre', 'Pêlo Podre'],
    ['pelo_maldito', 'Pêlo Profano'], ['pelo_abencoado', 'Pêlo Sagrado'], ['pelo_de_fogo', 'Pêlo Titânico'],
  ])('%s (%s) tem pintura própria no disco', (slug, nome) => {
    expect(arte(nome, { slug })).toBe('/itens/' + slug + '.webp');
    expect(existsSync(resolve(raiz, 'public/itens', slug + '.webp'))).toBe(true);
  });
});

describe('os consumíveis de 27/11/2026', () => {
  it('cada nome cai na pintura do seu tipo', () => {
    const casos = {
      'Osso Animal': 'osso', 'Osso Titânico': 'osso', 'Ovo': 'ovo', 'Ovo Dracônico': 'ovo',
      'Tecido de Seda': 'tecido', 'Algodão': 'fibra', 'Linho': 'fibra', 'Cânhamo': 'fibra',
      'Seda': 'fibra', 'Corda': 'corda', 'Feno': 'feno', 'Vela': 'vela', 'Vidro': 'vidro',
      'Incenso': 'incenso',
    };
    for (const [nome, arquivo] of Object.entries(casos)) {
      expect(arte(nome), nome).toBe('/itens/' + arquivo + '.webp');
    }
  });
  it('Bicho de Seda não é fibra', () => {
    expect(arte('Bicho de Seda')).toBe('/itens/bicho_de_seda.webp');
  });
  it('o resto dos consumíveis e os objetos, com o mágico na pintura do comum', () => {
    const casos = {
      'Algodoeiro': 'algodoeiro', 'Condimento': 'condimento', 'Fogueira': 'fogueira',
      'Pó de Diamante': 'po_de_diamante',
      'Bússola': 'bussola', 'Astralícia': 'bussola', 'Luneta': 'luneta', 'Olhos de Ganis': 'luneta',
      'Espelho': 'espelho', 'Portão de Cruine': 'espelho', 'Gaiola': 'gaiola', 'Jaula': 'gaiola',
      'Chave': 'chave', 'Escada': 'escada', 'Sarcófago': 'sarcofago', 'Moeda de Ferro': 'moeda_ferro',
    };
    for (const [nome, arquivo] of Object.entries(casos)) {
      expect(arte(nome), nome).toBe('/itens/' + arquivo + '.webp');
    }
  });
});

describe('o que vai na mão sem ser arma (27/11/2026)', () => {
  const naMao = (nome, extra = {}) => window.arteDoItem({ nome, slot_equip: 'mao', ...extra });
  it('o ataque natural de criatura (grupo Livre) mostra a parte do corpo', () => {
    const livre = { categoria_equip: 'arma', grupo_armas: 'Livre' };
    for (const n of ['Bico', 'Cauda', 'Chifre', 'Coice', 'Garra', 'Mordida', 'Patada', 'Toque']) {
      expect(naMao(n, livre), n).toBe('/itens/ataque_' + n.toLowerCase() + '.webp');
    }
    // O Hálito saiu em 04/12/2026: nenhum ataque do catálogo se chama assim, e a pintura sobrava.
  });
  it('na casa da mão da ficha também — não a espada média da base', () => {
    const garra = { nome: 'Garra', slot_equip: 'mao', categoria_equip: 'arma', grupo_armas: 'Livre', base: 'arma-medio' };
    expect(window.arteDoSlot('mao_d', garra)).toBe('/itens/ataque_garra.webp');
    expect(window.arteDoSlot('mao_d', { nome: 'Alaúde', slot_equip: 'mao' })).toBe('/itens/alaude.webp');
  });
  it('o instrumento usa a pintura da sua família', () => {
    const casos = {
      'Alaúde': 'alaude', 'Bandolim': 'alaude', 'Sonho de Helena': 'alaude', 'Zeena': 'alaude',
      'Banjo': 'violao', 'Harpa': 'harpa', 'Saltério': 'harpa', 'Rabeca': 'rabeca', 'Viela': 'viela',
      'Flauta': 'flauta', 'Charamela': 'flauta', 'Clarineta': 'flauta', 'Gaita': 'flauta',
      'Apito': 'apito', 'Berrante': 'berrante', 'Tambor': 'tambor', 'Atabaque': 'tambor',
      'Tormund': 'tambor', 'Pandeiro': 'pandeiro', 'Sino': 'sino', 'Triângulo': 'triangulo',
      'Chocalho': 'chocalho',
    };
    for (const [nome, arquivo] of Object.entries(casos)) {
      expect(naMao(nome), nome).toBe('/itens/' + arquivo + '.webp');
    }
    // O Violão do catálogo não tem região: cai na mesma tabela.
    expect(arte('Violão')).toBe('/itens/violao.webp');
  });
});

describe('a regra não invade o equipável', () => {
  it('"Anel Dourado" é joia de dedo, não minério', () => {
    expect(window.arteDoItem({ nome: 'Anel Dourado', slot_equip: 'dedo', tipo_equip: 'adorno' }))
      .toBe('/equip/anel-nobre.webp');
  });
  it('"Coroa de Ouro" é coroa, não minério', () => {
    expect(window.arteDoItem({ nome: 'Coroa de Ouro', slot_equip: 'cabeca', tipo_equip: 'adorno' }))
      .toBe('/equip/coroa-ouro.webp');
  });
  it('o nome fora de qualquer tipo continua sem pintura', () => {
    expect(arte('Avestruz Pardo')).toBe(null);
    expect(arte('Búfalo Lanoso')).toBe(null);
  });
});

describe('as pinturas declaradas estão no disco', () => {
  it('toda pintura declarada em ARTE_ITEM_NOVA existe', () => {
    const faltando = [...window.ARTE_ITEM_NOVA]
      .filter((n) => !existsSync(resolve(raiz, 'public/itens', n + '.webp')));
    expect(faltando).toEqual([]);
  });

  /* Eram "as 20" até 27/10/2026, quando o arreamento acrescentou oito. O
     registro é uma lista viva — contar o total só sabe quebrar a cada
     encomenda nova. O que importa é que AS 20 DESTA ENCOMENDA continuem lá:
     é esta tabela que a página Imagens e arteDoItemPorTipo consultam. */
  it('as 20 pinturas de TIPO de 26/10/2026 continuam registradas', () => {
    const asVinte = [
      'livro', 'equipamento', 'gema', 'minerio', 'elixir', 'bau', 'barril', 'mochila',
      'saco', 'jarra', 'quadro', 'estatua', 'carroca', 'barco', 'sela', 'arreio',
      'casa', 'virote', 'dardo',
    ];
    // 19 desde 01/01/2027: o "cavalo" saiu (usuário: "Não precisamos da imagem cavalo porque já fizemos a imagem dos cavalos").
    expect(asVinte).toHaveLength(19);
    const fora = asVinte.filter((n) => !window.ARTE_ITEM_NOVA.has(n));
    expect(fora).toEqual([]);
  });
});

/* 30/12/2026, usuário: "Refaça as imagens de elixir usando um único tipo de frasco, use
   as cores azul, laranja, roxo, verde, preto e branco, eles serão usados para todos os
   elixires, venenos, etc." */
describe('o frasco de elixir: um vidro, seis cores', () => {
  it.each([
    ['elixir_espirito_2', 'elixir', 'azul'], ['elixir_de_palier', 'elixir', 'azul'], ['frasco_de_gelo', 'frasco', 'azul'],
    ['elixir_coragem_1', 'elixir', 'laranja'], ['frasco_incendiario', 'frasco', 'laranja'],
    ['elixir_euforia_3', 'elixir', 'roxo'], ['frasco_caustico', 'frasco', 'roxo'],
    ['elixir_venenoso', 'elixir', 'verde'], ['frasco_de_espinhos', 'frasco', 'verde'],
    ['karma_liquido', null, 'azul'], ['fogo_vivo', null, 'laranja'],
    ['elixir_de_morrigalti', 'elixir', 'preto'], ['frasco_de_putrefacao', 'frasco', 'preto'],
    ['elixir_cura_1', 'elixir', 'branco'], ['antidoto_de_veneno', 'elixir', 'branco'], ['frasco_de_luz_ofuscante', 'frasco', 'branco'],
    ['elixir_novo_qualquer', 'elixir', 'azul'],
  ])('%s (%s) é o %s', (slug, base, cor) => {
    expect(window.arteDoItem({ slug, nome: slug, base, slot_equip: null })).toBe('/itens/elixir_' + cor + '.webp');
  });
  it('o Frasco comum segue com o vidro dele, e o Suco passa à pintura do vinho', () => {
    expect(window.arteDoElixir({ slug: 'frasco', base: 'frasco' })).toBe(null);
    expect(arte('Suco')).toBe('/itens/vinho.webp');
    // O veneno fica com a pintura dele (usuário, 30/12/2026).
    expect(window.arteDoItem({ slug: 'secrecao_blueta', nome: 'Peçonha', base: 'veneno', slot_equip: null })).toBe('/itens/veneno.webp');
    expect(arte('Sangue Sagrado', { slug: 'sangue_celestial' })).toBe('/itens/sangue_celestial.webp');
  });
});

// 02/01/2027, usuário: "Imagem própria para as moedas antigas", "para as residências", "para os
// transportes", "Crie item e imagem: queijo, leite [...] sementes". Pelo slug do catálogo, e o arquivo existe.
describe('moedas antigas, propriedades, transportes e alimentos novos têm pintura própria', () => {
  it.each([
    ['moeda_cobre2', 'moeda_cobre'], ['moeda_ouro2', 'moeda_ouro'], ['castelo', 'casa'], ['taverna', 'casa'],
    ['torreao', 'casa'], ['caravela', 'barco'], ['canoa_10', 'barco'], ['carruagem', 'carroca'], ['treno', 'carroca'],
    ['queijo', null], ['leite', null], ['sementes', null],
  ])('%s', async (slug, base) => {
    const { existsSync } = await import('node:fs');
    expect(window.arteDoItem({ slug, base, nome: slug })).toBe('/itens/' + slug + '.webp');
    expect(existsSync('public/itens/' + slug + '.webp')).toBe(true);
  });
  it('a Casa, o Barco e a Carroça seguem com a pintura da base', () => {
    expect(window.arteDoItem({ slug: 'casa', base: 'casa', nome: 'Casa' })).toBe('/itens/casa.webp');
    expect(window.arteDoItem({ slug: 'barco', base: 'barco', nome: 'Barco' })).toBe('/itens/barco.webp');
    expect(window.arteDoItem({ slug: 'carroca', nome: 'Carroça' })).toBe('/itens/carroca.webp');
  });
});

// 02/01/2027, usuário: "Crie imagens próprias para os itens Livre e Selvagem"; "Crie uma imagem própria
// para as adagas"; "Coração de Lena não é um cajado, é um martelo". Ligadas por itens.arte.
describe('Livre, Selvagem e armas com desenho próprio', () => {
  it('são 27 peças de cada povo, todas com arquivo', () => {
    for (const povo of ['livre', 'selvagem']) {
      const pecas = [...window.ARTE_PINTADA].filter((a) => a.startsWith('armadura-' + povo + '-'));
      expect(pecas).toHaveLength(27);
      pecas.forEach((a) => expect(existsSync('public/equip/' + a + '.webp'), a).toBe(true));
    }
  });
  it.each(['arma-adaga', 'arma-faca', 'arma-faca-de-arremesso', 'arma-punhal', 'arma-lanca-de-cavalaria',
    'arma-martelo-de-guerra', 'arma-marreta-de-guerra', 'arma-mangual-duplo'])('%s', (arte) => {
    const cat = { slug: 'x', nome: 'Adaga', categoria_equip: 'arma', slot_equip: 'mao', base: 'arma-leve', arte };
    expect(window.arteDoItem(cat)).toBe('/equip/' + arte + '.webp');
    expect(existsSync('public/equip/' + arte + '.webp')).toBe(true);
  });
  it('Coração de Lena é martelo', () => {
    expect(window.tipoDaArma({ nome: 'Coração de Lena', categoria_equip: 'arma' })).toBe('martelo');
  });
});

// 02/01/2027, usuário: "Crie uma imagem para cada equipamento de agricultor, alfaiate, alpinista, etc".
describe('cada equipamento de ofício tem a sua pintura', () => {
  it('são 27, pelo slug, e o arquivo existe', () => {
    const eq = [...window.ARTE_ITEM_SLUG].filter((s) => /^equipamento(_|s_)/.test(s));
    expect(eq).toHaveLength(27);
    eq.forEach((slug) => {
      expect(window.arteDoItem({ slug, nome: 'Equipamento', base: 'equipamento', slot_equip: null })).toBe('/itens/' + slug + '.webp');
      expect(existsSync('public/itens/' + slug + '.webp'), slug).toBe(true);
    });
  });
});
