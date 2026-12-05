/* ============================================================
   compendio-tabela-2026-12-05.test.jsx — as cinco listas do Compêndio na
   tabela da proposta
   ============================================================
   "Troque pelo artifact." (usuário, 05/12/2026). As listas de itens,
   criaturas, magias, técnicas e habilidades saem do quadro de 6 colunas
   (03/12) e passam à tabela: o grupo é um filtro, as colunas são as do grupo,
   o cabeçalho ordena e a linha abre a mesma janela.

   O componente sozinho está em 01-core/quadro-tabela.test.jsx; aqui é o que
   cada lista entrega com os dados do catálogo.
   ============================================================ */
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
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

const TABELAS = {
  itens: [
    { slug: 'adaga', nome: 'Adaga', grupo: 'Armas', categoria_equip: 'arma', grupo_armas: 'CL', dano: 10, alcance: 10,
      dano_l: 0, dano_m: -2, dano_p: -4, maos_outras: 1, forca_req: -1, ocupa: 3, valor_latao: 400, descricao: 'Lâmina curta.' },
    { slug: 'espada_longa', nome: 'Espada Longa', grupo: 'Armas', categoria_equip: 'arma', grupo_armas: 'CP', dano: 28, alcance: 0,
      dano_l: -4, dano_m: 0, dano_p: 4, maos_outras: 1, forca_req: 1, ocupa: 7, valor_latao: 1200 },
    { slug: 'montante', nome: 'Montante', grupo: 'Armas', categoria_equip: 'arma', grupo_armas: 'CP', dano: 30, alcance: null,
      dano_l: -4, dano_m: 0, dano_p: 4, maos_outras: 2, forca_req: 2, ocupa: 7, valor_latao: 2800 },
    { slug: 'avambraco', nome: 'Avambraço', grupo: 'Armaduras', categoria_equip: 'armadura', slot_equip: 'braco', tipo_armadura: 'M',
      defesa: 0, absorcao: 1, resistencia: 1, ocupa: 1, valor_latao: 400, dano_l: 0, dano_m: 0, dano_p: 0 },
    { slug: 'peitoral', nome: 'Peitoral de Placas', grupo: 'Armaduras', categoria_equip: 'armadura', slot_equip: 'dorso', tipo_armadura: 'P',
      defesa: 3, absorcao: 6, resistencia: 8, ocupa: 12, valor_latao: 9000 },
    { slug: 'agua', nome: 'Água', grupo: 'Consumíveis', ocupa: 0.1, valor_latao: 1, efeito_positivo: 'Reduz 35 de Sede.', descricao: 'Um gole.' },
    { slug: 'elixir', nome: 'Elixir da Euforia', grupo: 'Consumíveis', ocupa: 0.1, valor_latao: 375, efeito_duracao_horas: 6 },
    { slug: 'mochila', nome: 'Mochila', grupo: 'Recipientes', armazena: 20, tipo_item: null, valor_latao: 700 },
    { slug: 'aljava', nome: 'Aljava', grupo: 'Recipientes', armazena: 4, tipo_item: 'Armas', valor_latao: 150 },
    { slug: 'corda', nome: 'Corda', grupo: 'Itens', tipo: 'S', ocupa: 2, valor_latao: 30 },
    { slug: 'tocha', nome: 'Tocha', grupo: 'Itens', tipo: 'S', ocupa: 1, valor_latao: 5 },
    { slug: 'andaluz', nome: 'Andaluz', grupo: 'Animais', criatura_id: 160, valor_latao: 4000 },
  ],
  criaturas: [
    { id: 160, nome: 'Andaluz', tipo: 'Animal', subtipo: 'Cavalo', estagio: 1, energia_fisica: 53, energia_heroica: 12, defesa: 2, velocidade: 20, peso: 500 },
    { id: 2, nome: 'Dragão Feérico', tipo: 'Místico, Dragão', estagio: 9, energia_fisica: 80, energia_heroica: 190, defesa: 4, velocidade: 30 },
    { id: 3, nome: 'Abominação', tipo: 'Morto', estagio: 10, energia_fisica: 52, energia_heroica: 130, defesa: -1, velocidade: 32 },
  ],
  magias: [
    { id: 1, key: 'bola', nome: 'Bola de Fogo', custo: 2, tipo: 'Básica', classe: 'Feitiço', evocacao: '1 rodada', alcance: '20 metros', duracao: 'Instantânea' },
    { id: 2, key: 'cura', nome: 'Cura', custo: 1, tipo: 'Básica', classe: 'Milagre', evocacao: '2 rodadas', alcance: 'Toque', duracao: 'Instantânea' },
    { id: 3, key: 'voo', nome: 'Vôo', custo: 4, tipo: 'Perdida', classe: 'Feitiço', evocacao: 'Ritual', alcance: 'Pessoal', duracao: '1 hora' },
  ],
  tecnicas: [
    { key: 'aparar', nome: 'Aparar', tipo: 'Básica', uso: 'Intermitente', grupo_armas: 'CM, CP', grupo_armaduras: 'L, M', dificuldade: 'Difícil', custo: 2 },
    { key: 'carga', nome: 'Carga de Lança', tipo: 'Especializada', uso: 'Único', grupo_armas: 'PM', grupo_armaduras: 'Livre', dificuldade: null, custo: 3 },
  ],
  habilidades: [
    { key: 'furt', nome: 'Furtividade', grupo: 'Subterfúgio', ajuste: 'agilidade', restricao: 'M, P, N', custo: 1 },
    { key: 'alq', nome: 'Alquimia', grupo: 'Profissional', ajuste: 'intelecto', restricao: 'N', custo: 2 },
  ],
};

let conhecidoDuble;
beforeAll(() => {
  window.UI = { Table: 'table', TableHeader: 'thead', TableBody: 'tbody', TableRow: 'tr', TableHead: 'th', TableCell: 'td', Badge: 'span',
    Input: (p) => <input {...p} /> };
  window.supabaseClient = {
    from: (tabela) => {
      const resposta = () => Promise.resolve({ data: TABELAS[tabela] || [], error: null });
      const box = { select: () => box, eq: () => box, order: () => box, in: () => box, range: () => resposta(),
        like: () => Promise.resolve({ data: [], error: null }), maybeSingle: () => Promise.resolve({ data: null, error: null }),
        then: (ok, falha) => resposta().then(ok, falha) };
      return box;
    },
    rpc: async () => ({ data: false, error: null }),
    auth: { getUser: async () => ({ data: { user: { id: 'u1' } }, error: null }) },
  };
  window.useConhecidoDoJogador = () => conhecidoDuble;
});
beforeEach(() => {
  try { localStorage.clear(); } catch (e) { /* sem storage */ }
  conhecidoDuble = { carregando: false, erro: null,
    conhecido: { magias: new Map(), tecnicas: new Set(), habilidades: new Set(), itens: new Set(), criaturas: new Set() } };
});
afterEach(cleanup);

const montar = async (Lista, props = {}) => {
  render(<div className="menestrel-ui"><Lista ac={{}} lang="pt" {...props} /></div>);
  await vi.waitFor(() => expect(document.querySelector('.mn-tabela tbody tr') || document.querySelector('.best-empty')).toBeTruthy());
};
const chips = () => [...document.querySelectorAll('.mn-tabela-chip')];
const chip = (nome) => chips().find((c) => c.textContent.startsWith(nome));
const rotulosDosChips = () => chips().map((c) => c.textContent.replace(/\s+/g, ' ').trim());
const escolhido = () => chips().find((c) => c.getAttribute('aria-pressed') === 'true').textContent.replace(/\s*\d+$/, '').trim();
const cabecalho = () => [...document.querySelectorAll('.mn-tabela thead th')].map((t) => t.textContent.trim());
const nomes = () => [...document.querySelectorAll('.mn-tabela-nome')].map((n) => n.textContent.trim());
const linha = (nome) => [...document.querySelectorAll('.mn-tabela tbody tr')].find((t) => t.querySelector('.mn-tabela-nome').textContent.trim() === nome);
const celula = (nome, col) => linha(nome).querySelector('[data-col="' + col + '"]');
const th = (rotulo) => [...document.querySelectorAll('.mn-tabela thead th')].find((t) => t.textContent.trim() === rotulo);
const buscar = (texto) => fireEvent.change(document.querySelector('.best-search input'), { target: { value: texto } });

describe('Itens: o grupo no lugar da página', () => {
  it('os grupos são chips com a contagem, em ordem alfabética', async () => {
    await montar(window.ItensList);
    expect(rotulosDosChips()).toEqual(['Animais 1', 'Armaduras 2', 'Armas 3', 'Consumíveis 2', 'Itens 2', 'Recipientes 2']);
  });

  it('o Mestre abre em Armas, e vê só as armas', async () => {
    await montar(window.ItensList);
    expect(escolhido()).toBe('Armas');
    expect(nomes()).toEqual(['Adaga', 'Espada Longa', 'Montante']);
  });

  it('o Jogador abre no primeiro grupo do que conhece', async () => {
    conhecidoDuble.conhecido.itens = new Set(['agua', 'corda']);
    await montar(window.ItensList, { modoJogador: true });
    expect(rotulosDosChips()).toEqual(['Consumíveis 1', 'Itens 1']);
    expect(escolhido()).toBe('Consumíveis');
  });

  it('lembra o último grupo visto', async () => {
    await montar(window.ItensList);
    fireEvent.click(chip('Recipientes'));
    cleanup();
    await montar(window.ItensList);
    expect(escolhido()).toBe('Recipientes');
  });

  it('sem paginação nem grade de 6 colunas', async () => {
    await montar(window.ItensList);
    expect(document.querySelector('.mn-grupos')).toBeNull();
    expect(document.querySelector('.best-pag')).toBeNull();
  });
});

describe('Itens: as colunas de cada grupo', () => {
  it('Armas', async () => {
    await montar(window.ItensList);
    expect(cabecalho()).toEqual(['Nome', 'Grupo', 'Dano', 'Leve / Média / Pesada', 'Alcance', 'Mãos', 'Força', 'Carga', 'Preço']);
    expect(celula('Adaga', 'grupo').textContent).toBe('Corte Leve');
    expect(celula('Adaga', 'dano').classList.contains('is-lider')).toBe(true);
    expect(celula('Adaga', 'lmp').textContent).toBe('0 / −2 / −4');
    expect(celula('Adaga', 'alcance').textContent).toBe('10 m');
    expect(celula('Espada Longa', 'alcance').textContent).toBe('corpo a corpo');
    expect(celula('Montante', 'alcance').textContent).toBe('corpo a corpo');
    expect(celula('Adaga', 'forca').textContent).toBe('−1');
    expect(celula('Montante', 'forca').textContent).toBe('+2');
  });

  it('Armaduras: região e classe por extenso, a defesa é o número maior', async () => {
    await montar(window.ItensList);
    fireEvent.click(chip('Armaduras'));
    expect(cabecalho()).toEqual(['Nome', 'Região', 'Classe', 'Defesa', 'Absorção', 'Resistência', 'Carga', 'Preço']);
    expect(celula('Avambraço', 'regiao').textContent).toBe('Braço');
    expect(celula('Avambraço', 'classe').textContent).toBe('Média');
    expect(celula('Peitoral de Placas', 'classe').textContent).toBe('Pesada');
    expect(celula('Peitoral de Placas', 'defesa').classList.contains('is-lider')).toBe(true);
    expect(celula('Avambraço', 'defesa').textContent).toBe('0');
  });

  it('Consumíveis: o efeito numa linha e a duração', async () => {
    await montar(window.ItensList);
    fireEvent.click(chip('Consumíveis'));
    expect(cabecalho()).toEqual(['Nome', 'Efeito', 'Duração', 'Carga', 'Preço']);
    expect(celula('Água', 'efeito').textContent).toBe('Sede −35');
    expect(celula('Elixir da Euforia', 'efeito').textContent).toBe('—');
    expect(celula('Elixir da Euforia', 'duracao').textContent).toBe('6 horas');
    expect(celula('Água', 'ocupa').textContent).toBe('0,1');
  });

  it('Recipientes: a capacidade é o número maior; sem carga gravada, a coluna some', async () => {
    await montar(window.ItensList);
    fireEvent.click(chip('Recipientes'));
    expect(cabecalho()).toEqual(['Nome', 'Capacidade', 'O que aceita', 'Preço']);
    expect(celula('Mochila', 'armazena').classList.contains('is-lider')).toBe(true);
    expect(celula('Mochila', 'aceita').textContent).toBe('—');
    expect(celula('Aljava', 'aceita').textContent).toBe('Armas');
  });

  it('Animais: o subtipo, a velocidade e a carga vêm da criatura do item', async () => {
    await montar(window.ItensList);
    fireEvent.click(chip('Animais'));
    await vi.waitFor(() => expect(cabecalho()).toContain('Subtipo'));
    expect(celula('Andaluz', 'subtipo').textContent).toBe('Cavalo');
    expect(celula('Andaluz', 'velocidade').textContent).toBe('20');
  });

  it('demais grupos: o Tipo que é igual em todas as linhas não vira coluna', async () => {
    await montar(window.ItensList);
    fireEvent.click(chip('Itens'));
    expect(cabecalho()).toEqual(['Nome', 'Carga', 'Preço']);
  });

  it('o preço é o valor com a moeda pequena ao lado', async () => {
    await montar(window.ItensList);
    expect(celula('Adaga', 'preco').textContent).toBe('4prata');
    expect(celula('Adaga', 'preco').querySelector('.mn-tabela-moeda').textContent).toBe('prata');
    expect(celula('Espada Longa', 'preco').textContent).toBe('1,2ouro');
    expect(document.querySelector('.part-estagio-rot'), 'a casinha "PRATA 4" saiu').toBeNull();
  });
});

describe('Itens: ordenar, buscar e abrir', () => {
  it('ordena pelo dano no cabeçalho; o segundo clique inverte', async () => {
    await montar(window.ItensList);
    fireEvent.click(th('Dano').querySelector('button'));
    expect(nomes()).toEqual(['Adaga', 'Espada Longa', 'Montante']);
    fireEvent.click(th('Dano').querySelector('button'));
    expect(nomes()).toEqual(['Montante', 'Espada Longa', 'Adaga']);
    expect(th('Dano').getAttribute('aria-sort')).toBe('descending');
  });

  it('o preço ordena pelo valor, não pelo texto', async () => {
    await montar(window.ItensList);
    fireEvent.click(th('Preço').querySelector('button'));
    expect(nomes()).toEqual(['Adaga', 'Espada Longa', 'Montante']); // 400, 1200, 2800 latões
  });

  it('a busca procura em todos os grupos e os chips mostram a contagem filtrada', async () => {
    await montar(window.ItensList);
    buscar('mochila');
    await vi.waitFor(() => expect(rotulosDosChips()).toEqual(['Recipientes 1']));
    expect(nomes()).toEqual(['Mochila']);
    // A busca é passageira: apagou, volta o grupo de antes.
    buscar('');
    await vi.waitFor(() => expect(escolhido()).toBe('Armas'));
  });

  it('a busca que casa com mais de um grupo deixa os chips para escolher', async () => {
    await montar(window.ItensList);
    buscar('a');   // Adaga, Espada Longa, Avambraço, Água…
    await vi.waitFor(() => expect(chips().length).toBeGreaterThan(1));
    expect(escolhido()).toBe('Armas');
  });

  it('o clique na linha abre a janela do item', async () => {
    await montar(window.ItensList);
    fireEvent.click(linha('Adaga'));
    await vi.waitFor(() => expect(document.querySelector('.best-detail')).toBeTruthy());
    expect(document.querySelector('[role="dialog"]').textContent).toContain('Adaga');
    expect(linha('Adaga').getAttribute('aria-selected')).toBe('true');
  });

  it('Enter na linha abre a mesma janela', async () => {
    await montar(window.ItensList);
    fireEvent.keyDown(linha('Montante'), { key: 'Enter' });
    await vi.waitFor(() => expect(document.querySelector('.best-detail')).toBeTruthy());
    expect(document.querySelector('[role="dialog"]').textContent).toContain('Montante');
  });
});

describe('Criaturas', () => {
  it('os grupos são os tipos; a criatura de dois tipos aparece nos dois', async () => {
    await montar(window.CriaturasList);
    expect(rotulosDosChips()).toEqual(['Animal 1', 'Dragão 1', 'Místico 1', 'Morto 1']);
    fireEvent.click(chip('Dragão'));
    expect(nomes()).toEqual(['Dragão Feérico']);
    fireEvent.click(chip('Místico'));
    expect(nomes()).toEqual(['Dragão Feérico']);
  });

  it('as colunas: o estágio maior, as energias, a defesa e a velocidade', async () => {
    await montar(window.CriaturasList);
    fireEvent.click(chip('Morto'));
    expect(cabecalho()).toEqual(['Nome', 'Estágio', 'Energia física', 'Energia heroica', 'Defesa', 'Velocidade']);
    expect(celula('Abominação', 'estagio').classList.contains('is-lider')).toBe(true);
    expect(celula('Abominação', 'energia_heroica').textContent).toBe('130');
    expect(celula('Abominação', 'defesa').textContent).toBe('−1');
  });
});

describe('Magias, Técnicas e Habilidades', () => {
  it('magias: os grupos são os tipos, na ordem do livro; o custo é "Aprender"', async () => {
    await montar(window.MagiasList);
    expect(rotulosDosChips()).toEqual(['Básica 2', 'Perdida 1']);
    expect(cabecalho()).toEqual(['Nome', 'Classe', 'Evocação', 'Alcance', 'Duração', 'Aprender']);
    expect(celula('Bola de Fogo', 'alcance').textContent).toBe('20 m');
    expect(celula('Bola de Fogo', 'custo').textContent).toBe('2');
  });

  it('técnicas: grupo de arma, armadura, uso, dificuldade e "Aprender"', async () => {
    await montar(window.TecnicasList);
    expect(rotulosDosChips()).toEqual(['Básica 1', 'Especializada 1']);
    expect(cabecalho()).toEqual(['Nome', 'Grupo de arma', 'Armadura', 'Uso', 'Dificuldade', 'Aprender']);
    expect(celula('Aparar', 'grupo_armaduras').textContent).toBe('AL, AM');
    fireEvent.click(chip('Especializada'));
    expect(cabecalho(), 'sem dificuldade no grupo, a coluna some').toEqual(['Nome', 'Grupo de arma', 'Armadura', 'Uso', 'Aprender']);
  });

  it('nenhuma das duas chama o custo de aprender de karma', async () => {
    await montar(window.MagiasList);
    expect(cabecalho().join(' ')).not.toMatch(/karma|custo/i);
  });

  it('habilidades: o atributo por extenso e as armaduras que dificultam', async () => {
    await montar(window.HabilidadesList);
    expect(rotulosDosChips()).toEqual(['Profissional 1', 'Subterfúgio 1']);
    fireEvent.click(chip('Subterfúgio'));
    expect(cabecalho()).toEqual(['Nome', 'Atributo', 'Restrição de armadura']);
    expect(celula('Furtividade', 'ajuste').textContent).toBe('Agilidade');
    expect(celula('Furtividade', 'restricao').textContent).toBe('Média, Pesada');
    // "N" (exige ter comprado) não é restrição de armadura: no grupo em que só há N, a coluna some.
    fireEvent.click(chip('Profissional'));
    expect(cabecalho()).toEqual(['Nome', 'Atributo']);
  });
});

describe('o que ficou onde estava', () => {
  const fonte = (arq) => readFileSync(resolve(__dirname, arq), 'utf8');
  it('a busca continua com o olho', () => {
    expect(fonte('bestiario.jsx')).toMatch(/<i className="ti ti-eye busca-ic" aria-hidden="true" \/>/);
  });
  it('o quadro de linhas e a grade de 6 seguem no 01-core, para as outras telas', () => {
    expect(fonte('../01-core/quadro-linhas.jsx')).toMatch(/Object\.assign\(window, \{ QuadroDeLinhas, QuadroPorGrupo, GradeDeGrupos, GradeQueCabe,/);
  });
  it('a tabela carrega logo depois do quadro de linhas', () => {
    expect(fonte('../main.tsx')).toMatch(/quadro-linhas\.jsx'[^\r\n]*\r?\nimport '\.\/01-core\/quadro-tabela\.jsx'/);
  });
  it('o CSS mora num bloco próprio e cita o pedido', () => {
    const css = fonte('../index.css');
    expect(css).toMatch(/O QUADRO DE TABELA — COMPÊNDIO \(05\/12\/2026\)[\s\S]{0,200}Troque pelo\s+artifact\./);
  });
});
