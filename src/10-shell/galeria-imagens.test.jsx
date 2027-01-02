/* ============================================================
   galeria-imagens.test.jsx — a página "Imagens" do Mestre
   ============================================================
   Pedido do usuário em 25/10/2026: "Adicione a página [das pinturas] no nosso
   sistema para controle do mestre, abaixo de Paleta, chamado Imagens."

   E o que reorganizou a página em 26/10/2026: "Os ícones de máscara estão
   vindo escrito 'Máscara Decorativa'… existe a base do item, por exemplo
   'Máscara de Ouro', e existe o exemplar do item."

   É esse o bug que esta página tinha: rótulos digitados à mão, com nome de
   EXEMPLAR na legenda de uma pintura de BASE. Agora a parede é desenhada a
   partir de window.BASES_ITEM, e o placar conta o que existe de verdade —
   nada é digitado duas vezes.
   ============================================================ */
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import { render, cleanup, screen, waitFor, fireEvent } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const shellFonte = readFileSync(
  resolve(dirname(fileURLToPath(import.meta.url)), 'shell.jsx'), 'utf8',
);

const CAT = [
  { slug: 'mascara_verrogari', nome: 'Máscara Verrogari', base: 'mascara-latao', slot_equip: 'rosto', grupo: 'Vestimentas' },
  { slug: 'mascara_decorativa', nome: 'Máscara Decorativa', base: 'mascara-latao', slot_equip: 'rosto', grupo: 'Vestimentas' },
  // O lenço ganhou pintura em 27/11/2026; o teste da base sem pintura a tira do conjunto por um instante.
  { slug: 'lenco_algodao', nome: 'Lenço de Algodão', base: 'lenco-algodao', slot_equip: 'pescoco', grupo: 'Vestimentas' },
  // Sem pintura. Até 31/12/2026 o exemplo era um animal; animal agora é criatura.
  { slug: 'trambolho_zarco', nome: 'Trambolho Zarco', base: null, slot_equip: null, grupo: 'Transportes' },
  { slug: 'avestruz_pardo', nome: 'Avestruz Pardo', base: null, slot_equip: null, grupo: 'Animais', criatura_id: 7 },
  { slug: 'ganso', nome: 'Ganso', base: null, slot_equip: null, grupo: 'Animais', criatura_id: null },
  { slug: 'livro_de_maira', nome: 'Livro de Maira', base: 'livro-milagres', slot_equip: null, grupo: 'Itens' },
  // Armas: uma moldura por arma (28/11/2026).
  { slug: 'espada_longa', nome: 'Espada Longa', base: 'arma-medio', slot_equip: 'mao', grupo: 'Armas', categoria_equip: 'arma', grupo_armas: 'CM' },
  { slug: 'maca_de_guerra', nome: 'Maça de Guerra', base: 'arma-medio', slot_equip: 'mao', grupo: 'Armas', categoria_equip: 'arma', grupo_armas: 'EM' },
];

beforeAll(async () => {
  const tabela = () => {
    const b = {
      select: () => b, eq: () => b, order: () => b, limit: () => b, range: () => b,
      single: async () => ({ data: null, error: null }),
      maybeSingle: async () => ({ data: null, error: null }),
      then: (ok, falha) => Promise.resolve({ data: CAT, error: null }).then(ok, falha),
    };
    return b;
  };
  globalThis.supabaseClient = {
    from: tabela,
    rpc: async () => ({ data: [], error: null }),
    channel: () => { const ch = { on: () => ch, subscribe: () => ch }; return ch; },
    removeChannel: () => {},
    auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) },
  };

  await import('../01-core/copy.jsx');
  await import('../01-core/constants.jsx');
  await import('../01-core/helpers.jsx');
  await import('../01-core/inventario-helpers.jsx');
  await import('../01-core/bases-item.jsx');
  await import('../01-core/arte-criatura.jsx');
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
  await import('./shell.jsx');
  await import('../07-inventario/inventario.jsx');
  await import('../11-ficha/atalhos-ficha.jsx');
  await import('../11-ficha/ficha.jsx');
  await import('./galeria-imagens.jsx');
});

afterEach(cleanup);

const abrir = () => render(<window.GaleriaImagensModal lang="pt" onClose={() => {}} />);
const celula = (rotulo) => screen.getByText(rotulo, { selector: '.mn-rotulo' })
  .closest('.mn-celula').querySelector('.mn-celula-valor').textContent;
const nomesNaParede = () => [...document.querySelectorAll('.gi-nome')].map((n) => n.textContent);

/* A PAREDE SAI DO CATÁLOGO (28/11/2026). Usuário: "Ainda está aparecendo
   máscara de prata, etc. […] Não tem como essa página de imagens só mostrar
   os itens que existem? As armas não vão mostrar por tipo, vão mostrar por
   arma." */
const carregada = () => waitFor(() => expect(document.querySelectorAll('.gi-peca').length).toBeGreaterThan(0));

describe('a parede mostra só o que o catálogo usa', () => {
  it('a base sem item nenhum não aparece — só a que algum exemplar usa', async () => {
    abrir();
    await carregada();
    const nomes = nomesNaParede();
    // 31/12/2026: a moldura é do item, não mais da base.
    expect(nomes).toContain('Máscara Decorativa');
    expect(nomes).not.toContain('Máscara de Latão');
    for (const fora of ['Máscara de Marfim', 'Coroa de Ouro', 'Tiara de Prata', 'Elmo Pesado']) {
      expect(nomes, fora).not.toContain(fora);
    }
  });
  /* 31/12/2026, usuário: "mostrar a imagem e o item que ela usa. Quero todos os itens
     sendo mostrados, pode repetir a imagem [...] Remova o texto abaixo '3 itens'". */
  it('cada item tem a sua moldura, com o nome dele, e a pintura se repete', async () => {
    abrir();
    await carregada();
    const pecas = [...document.querySelectorAll('.gi-peca')];
    const de = (nome) => pecas.find((p) => p.querySelector('.gi-nome').textContent === nome);
    const a = de('Máscara Decorativa'), b = de('Máscara Verrogari');
    expect(a && b).toBeTruthy();
    expect(a.querySelector('img').getAttribute('src')).toBe(b.querySelector('img').getAttribute('src'));
    expect(a.querySelector('.gi-arq')).toBeNull();
  });
  it('clicar na moldura amplia a pintura; clicar de novo fecha', async () => {
    abrir();
    await carregada();
    const peca = [...document.querySelectorAll('.gi-peca')].find((p) => p.querySelector('button.gi-moldura'));
    fireEvent.click(peca.querySelector('button.gi-moldura'));
    const grande = document.querySelector('.gi-ampliada');
    expect(grande.querySelector('img').getAttribute('src')).toBe(peca.querySelector('img').getAttribute('src'));
    fireEvent.click(grande);
    expect(document.querySelector('.gi-ampliada')).toBeNull();
  });
  it('o item sem pintura aparece com a moldura vazia', async () => {
    abrir();
    await carregada();
    expect(document.querySelectorAll('.gi-moldura--vazia').length).toBe(2);   // o trambolho e o ganso (animal sem criatura e sem pintura; o Coelho ganhou a dele em 01/01/2027)
  });
  it('as armas aparecem uma a uma, pelo nome da arma', async () => {
    abrir();
    await carregada();
    const sec = [...document.querySelectorAll('.gi-sec')].find((s) => s.querySelector('.gi-sec-titulo').textContent === 'Outras armas');
    const nomes = [...sec.querySelectorAll('.gi-nome')].map((n) => n.textContent);
    expect(nomes).toEqual(['Espada Longa', 'Maça de Guerra']);
    const img = [...sec.querySelectorAll('.gi-peca')].map((p) => p.querySelector('img').getAttribute('src'));
    expect(img).toEqual(['/equip/arma-espada-medio.webp', '/equip/arma-maca-medio.webp']);
  });
  // 02/01/2027, usuário: "Separe as armas por tipo" e "Separe os itens de vestir por tipo, roupas,
  // armaduras leves, armaduras médias, armaduras pesadas".
  it('as armas são separadas pelo tipo, e o que se veste por roupa e classe de armadura', async () => {
    const anterior = window.fetchTabelaPaginada;
    window.fetchTabelaPaginada = vi.fn(async () => ({ error: null, data: [
      { slug: 'espada_longa', nome: 'Espada Longa', base: 'arma-medio', slot_equip: 'mao', grupo: 'Armas', categoria_equip: 'arma', grupo_armas: 'CM' },
      { slug: 'espada_curta', nome: 'Espada Curta', base: 'arma-leve', slot_equip: 'mao', grupo: 'Armas', categoria_equip: 'arma', grupo_armas: 'CL' },
      { slug: 'rede', nome: 'Rede', base: 'arma-leve', slot_equip: 'mao', grupo: 'Armas', categoria_equip: 'arma', grupo_armas: 'EL' },
      { slug: 'mascara_verrogari', nome: 'Máscara Verrogari', base: 'mascara-latao', slot_equip: 'rosto', grupo: 'Vestimentas' },
      { slug: 'elmo_l', nome: 'Elmo Leve', base: 'elmo-leve', slot_equip: 'cabeca', grupo: 'Armaduras', tipo_armadura: 'L' },
      { slug: 'bota_l', nome: 'Bota Leve', base: 'botas-leve', slot_equip: 'pe', grupo: 'Armaduras', tipo_armadura: 'L' },
      { slug: 'elmo_p', nome: 'Elmo Pesado', base: 'elmo-pesado', slot_equip: 'cabeca', grupo: 'Armaduras', tipo_armadura: 'P' },
    ] }));
    abrir();
    await carregada();
    await waitFor(() => expect(document.querySelectorAll('.gi-peca').length).toBeGreaterThan(0));
    const titulos = [...document.querySelectorAll('.gi-sec-titulo')].map((t) => t.textContent);
    expect(titulos.slice(0, 5)).toEqual(['Espadas', 'Outras armas', 'Roupas', 'Armaduras leves', 'Armaduras pesadas']);
    expect(titulos).not.toContain('Cabeça');
    const leves = [...document.querySelectorAll('.gi-sec')].find((s) => s.querySelector('.gi-sec-titulo').textContent === 'Armaduras leves');
    // De cima para baixo no corpo: o elmo vem antes da bota, apesar do alfabeto.
    expect([...leves.querySelectorAll('.gi-nome')].map((n) => n.textContent)).toEqual(['Elmo Leve', 'Bota Leve']);
    window.fetchTabelaPaginada = anterior;
  });
  it('os frascos pela metade são imagens do sistema, não sobra', async () => {
    abrir();
    await carregada();
    await waitFor(() => expect(document.querySelectorAll('.gi-peca').length).toBeGreaterThan(0));
    const sec = (t) => [...document.querySelectorAll('.gi-sec')].find((s) => s.querySelector('.gi-sec-titulo').textContent === t);
    expect([...sec('Frascos').querySelectorAll('img')].map((i) => i.getAttribute('src'))).toContain('/itens/frasco_azul_meio.webp');
    expect([...sec('Sobrando').querySelectorAll('img')].map((i) => i.getAttribute('src'))).not.toContain('/itens/frasco_azul_meio.webp');
  });
  it('o placar conta pinturas e itens do catálogo', async () => {
    abrir();
    await carregada();
    expect(celula('Itens pintados')).toBe(String(CAT.length - 3));   // o trambolho não tem pintura; os dois animais não são itens da parede
    expect(celula('Itens sem pintura')).toBe('1');
    expect(celula('Criaturas')).toBe(String(window.rostosDeCriatura().length));
  });
  it('as imagens do sistema seguem na parede: criaturas, condições e energias', async () => {
    abrir();
    await carregada();
    const srcs = new Set([...document.querySelectorAll('.gi-peca img')].map((i) => i.getAttribute('src')));
    expect(srcs.has('/criaturas/enviado_menor.webp')).toBe(true);
    expect(srcs.has('/cond/cond-sono.webp')).toBe(true);
    expect(srcs.has('/energia/gema-bruta.webp')).toBe(true);
  });
});

/* 29/11/2026, usuário: 'remova o texto ... e remova o filtro e botão de buscar'. */
describe('sem texto, busca nem faixas', () => {
  it('a parede abre sem a introdução, a busca e os chips', async () => {
    abrir();
    await carregada();
    expect(document.querySelector('.gi-intro')).toBeNull();
    expect(document.querySelector('.gi-barra')).toBeNull();
    expect(document.querySelector('.gi-chip')).toBeNull();
  });
});

/* 31/12/2026, usuário: "Os Animais devem usar a mesma imagem das criaturas ...
   precisamos unir como se fossem uma coisa só" e "Porque na página imagem as
   criaturas não foram unificadas". */
describe('animal é criatura', () => {
  it('o item de animal não tem seção nem moldura própria; o sem criatura vai para Criaturas', async () => {
    abrir();
    await waitFor(() => expect(screen.getAllByText(/Trambolho Zarco/).length).toBeGreaterThan(0));
    const titulos = [...document.querySelectorAll('.gi-secao-titulo, .gi-secao h2, .gi-secao h3')].map((t) => t.textContent);
    expect(titulos.join(' ')).not.toMatch(/Animais/);
    const legendas = [...document.querySelectorAll('.gi-nome')].map((n) => n.textContent);
    expect(legendas).not.toContain('Avestruz Pardo');
    expect(legendas).toContain('Ganso');
    const faltam = [...document.querySelectorAll('.gi-falta-regiao')].map((n) => n.textContent);
    expect(faltam).not.toContain('Animais');
  });

  it('o catálogo da página pede o vínculo com a criatura', () => {
    const fonte = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'galeria-imagens.jsx'), 'utf8');
    expect(fonte).toMatch(/colunas: '[^']*criatura_id/);
  });
});

describe('o que falta sai do catálogo', () => {
  it('o item sem pintura entra na lista, agrupado pelo grupo', async () => {
    abrir();
    await waitFor(() => expect(screen.getAllByText(/Trambolho Zarco/).length).toBeGreaterThan(0));
    const linhas = [...document.querySelectorAll('.gi-falta-linha')]
      .map((l) => l.querySelector('.gi-falta-regiao').textContent);
    expect(linhas).toContain('Transportes');
    const nomes = [...document.querySelectorAll('.gi-falta-nomes')].map((n) => n.textContent).join(' ');
    expect(nomes).not.toContain('Máscara Verrogari');
    expect(nomes).not.toContain('Livro de Maira');
  });
});

/* O UserMenu não é um global, então o que dá para afirmar é o contrato na
   fonte — mesmo caminho de armadura-karma-ficha.test.jsx. O que importa aqui
   é o LUGAR ("abaixo de Paleta") e quem vê. */
describe('a entrada no menu do usuário', () => {
  /* Nas Configurações (11/11/2026, usuário: "Os testes de combate, imagens e
     perfil também vão ficar dentro de configurações"). */
  it('saiu do menu da conta e mora nas Configurações', () => {
    const cfg = shellFonte.indexOf('function ConfiguracoesModal(');
    const menu = shellFonte.slice(shellFonte.indexOf('function UserMenu('), cfg);
    expect(menu).not.toMatch(/'Imagens'/);
    expect(shellFonte.indexOf("en ? 'Images' : 'Imagens'", cfg)).toBeGreaterThan(cfg);
  });
  it('é só do Mestre — a galeria é pauta de produção', () => {
    // Do Imperador desde 15/11/2026: Nobres e Conselheiros também mestram.
    expect(shellFonte).toMatch(/const ferramentasMestre = profile === 'master' && ehImperador;/);
  });
  it('o modal é montado quando a entrada é clicada', () => {
    expect(shellFonte).toMatch(/onImagens=\{\(\) => setImagensAberto\(true\)\}/);
    expect(shellFonte).toMatch(/imagensAberto && typeof GaleriaImagensModal !== 'undefined'/);
  });
});

/* "Lista na página imagens, as imagens que estão sobrando" (28/11/2026). */
describe('a seção Sobrando', () => {
  it('lista a pintura registrada que nenhum item usa, e não a que algum usa', async () => {
    abrir();
    await carregada();
    await waitFor(() => expect(document.querySelectorAll('.gi-peca').length).toBeGreaterThan(0));
    const sec = [...document.querySelectorAll('.gi-sec')].find((x) => x.querySelector('.gi-sec-titulo')?.textContent === 'Sobrando');
    const srcs = [...sec.querySelectorAll('.gi-peca img')].map((i) => i.getAttribute('src'));
    expect(srcs).toContain('/equip/mascara-couro.webp');      // nenhum item é máscara de couro
    expect(srcs).not.toContain('/equip/mascara-latao.webp');  // a máscara de latão usa
    expect(srcs).not.toContain('/equip/arma-espada-medio.webp'); // a Espada Longa usa
  });
});

/* O catálogo passa de 1000 itens, e o PostgREST corta em 1000 sem avisar:
   a página lê em blocos, como o resto do app (28/11/2026). */
describe('o catálogo vem inteiro', () => {
  it('a página usa a leitura paginada, não um select cru', () => {
    const fonte = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'galeria-imagens.jsx'), 'utf8');
    expect(fonte).toMatch(/fetchTabelaPaginada/);
    expect(fonte).not.toMatch(/supabaseClient\s*\r?\n?\s*\.from\('itens'\)/);
  });
});
