// A Confecção: o grafo da cadeia, o lugar da página na ficha e a bancada (30/12/2026).
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';

beforeAll(async () => {
  globalThis.React = (await import('react')).default;
  await import('../01-core/fabricacao.jsx');
  await import('./diagrama-confeccao.jsx');
});

const R = [
  { resultado_slug: 'lenha', materiais: [{ slug: 'madeira', qtd: 10 }, { slug: 'equipamento_de_lenhador', qtd: 1, ferramenta: true }] },
  { resultado_slug: 'flecha', materiais: [{ slug: 'lenha', qtd: 1 }, { slugs: ['pena', 'pena_mistica'], qtd: 2, nome: 'Penas' }, { slug: 'ferro', qtd: 1 }] },
  { resultado_slug: 'flecha_envenenada', materiais: [{ slug: 'flecha', qtd: 1 }, { slug: 'veneno', qtd: 1 }] },
  { resultado_slug: 'pao', materiais: [{ slug: 'farinha', qtd: 2 }] },
];

describe('o grafo do Diagrama de Confecção', () => {
  it('a ferramenta não vira aresta; o material à escolha vira uma por alternativa', () => {
    const g = window.grafoDaCadeia(R);
    expect(g.arestas.some((a) => a.de === 'equipamento_de_lenhador')).toBe(false);
    expect(g.arestas.filter((a) => a.para === 'flecha' && a.alt).map((a) => a.de)).toEqual(['pena', 'pena_mistica']);
    expect(g.arestas.find((a) => a.de === 'madeira').qtd).toBe(10);
  });

  it('a cadeia do item vai até o primário e até o último produto, e não pega o vizinho', () => {
    const g = window.grafoDaCadeia(R);
    const c = window.cadeiaDoItem(g, 'flecha');
    expect([...c].sort()).toEqual(['ferro', 'flecha', 'flecha_envenenada', 'lenha', 'madeira', 'pena', 'pena_mistica']);
    expect(c.has('veneno')).toBe(false);   // entra na envenenada, não na flecha
    expect(c.has('pao')).toBe(false);
  });

  // "Quando eu clico em um item, eu não quero saber o que ele pode virar".
  it('o item em foco mostra só o que entra nele', () => {
    const g = window.grafoDaCadeia(R);
    expect([...window.cadeiaDoItem(g, 'flecha', true)].sort()).toEqual(['ferro', 'flecha', 'lenha', 'madeira', 'pena', 'pena_mistica']);
    expect(readFileSync('src/10-shell/diagrama-confeccao.jsx', 'utf8')).not.toMatch(/Entra em/);
  });

  it('os livros têm grupo próprio', () => {
    expect(window.grupoNoDiagrama({ grupo: 'Itens', base: 'livro-magias' }, false)).toBe('Livros');
    expect(window.grupoNoDiagrama({ grupo: 'Armas', base: 'espada' }, false)).toBe('Armas');
  });
});

describe('o lugar da página', () => {
  const shell = readFileSync('src/10-shell/shell.jsx', 'utf8');
  const ficha = readFileSync('src/11-ficha/ficha.jsx', 'utf8');
  it('saiu do menu da conta e da rota do shell', () => {
    expect(shell).not.toMatch(/Diagrama de Confecção|diagrama_confeccao|onDiagrama/);
  });
  it('é a página Confecção da ficha, logo depois da Loja', () => {
    expect(ficha).toMatch(/\{botaoPagina\('loja', 'ti-building-store', 'Loja', 'Shop'\)\}[\s\S]{0,400}\{botaoPagina\('confeccao', 'ti-binary-tree-2', 'Confecção', 'Crafting'\)\}/);
    // Janela de tamanho fixo desde 30/12/2026 ("Confecção será um modal").
    expect(ficha).toMatch(/aba === 'info' \|\| aba === 'confeccao';/);
    // A vista monta a própria janela: título = item em foco, botões no rodapé.
    expect(ficha).toMatch(/\{confeccaoAberta && _Confeccao && \(\r?\n\s+<_Confeccao lang=\{lang\} janela=\{\{ onClose: fecharJanela \}\}/);
    const vista = readFileSync('src/10-shell/diagrama-confeccao.jsx', 'utf8');
    expect(vista).toMatch(/<Janela title=\{noFoco \? noFoco\.cat\.nome : [^\n]*\r?\n\s+extraClass="modal-vitrine modal-confeccao" onClose=\{janela\.onClose\}\r?\n\s+headerExtra=\{voltarNoCabecalho\} footerCenter=\{rodape\}>/);
    // 31/12/2026: o Voltar é ícone ao lado do X; o Fabricar não tem ícone.
    expect(vista).toMatch(/className="ms-close ms-acao confeccao-voltar" aria-label=\{en \? 'Back' : 'Voltar'\}/);
    expect(vista).not.toMatch(/ti-dice-5|footerLeft=/);
    // 31/12/2026, "Vitrine como a Loja": a janela é a .modal-vitrine, sem tamanho próprio.
    const css = readFileSync('src/index.css', 'utf8');
    expect(css).not.toMatch(/\.ms-modal\.modal-confeccao \{\r?\n\s+width/);
    expect(css).not.toMatch(/confeccao-quadro|confeccao-fio/);
    expect(vista).toMatch(/<div className="vitrine confeccao-vitrine">/);
    // "O tamanho das imagens deve ser padronizado": um tamanho só, no CSS.
    expect(vista).not.toMatch(/ajustarVitrine'\)/);
    expect(css).toMatch(/\.confeccao-vitrine \{\r?\n\s+--vit-pintura: 144px; padding: 18px;\r?\n\s+grid-template-columns: repeat\(auto-fill, var\(--vit-pintura\)\); justify-content: space-between;/);
    expect(vista).not.toMatch(/DiagramaFios|confeccao-nivel/);
  });
  it('a ficha entrega a bancada: mochila, habilidades e quem rola o dado', () => {
    expect(ficha).toMatch(/onFabricar: podeEditarInv && podeEscolherAtividade \? pedirFabricacao : null,/);
  });
  it('carrega antes de o app montar', () => {
    expect(readFileSync('src/main.tsx', 'utf8')).toMatch(/import '\.\/10-shell\/diagrama-confeccao\.jsx'/);
  });
});

describe('a bancada no diagrama', () => {
  const src = readFileSync('src/10-shell/diagrama-confeccao.jsx', 'utf8');
  it('o botão rola o dado da receita em foco, com a classe do material', () => {
    expect(src).toMatch(/onClick=\{\(\) => bancada\.onFabricar\(receita, contra, sagrar\)\}/);
    expect(src).toMatch(/disabled=\{!estado\.ok \|\| !bancada\.onFabricar\}/);
  });
  it('sem bancada a página só mostra', () => {
    expect(src).toMatch(/\{receita && bancada && \(/);
  });
});

// 31/12/2026, usuário: "o item final [...] deve ficar como lista suspensa nos
// botões de navegação".
describe('o menu dos itens finais', () => {
  const cat = {
    gibao: { slug: 'gibao', nome: 'Gibão', grupo: 'Armaduras', tipo_armadura: 'L', slot_equip: 'peito' },
    cota: { slug: 'cota', nome: 'Cota', grupo: 'Armaduras', tipo_armadura: 'M', slot_equip: 'peito' },
    galea: { slug: 'galea', nome: 'Gálea', grupo: 'Armaduras', tipo_armadura: 'L', slot_equip: 'cabeca' },
    placa: { slug: 'placa', nome: 'Placa', grupo: 'Armaduras' },
    adaga: { slug: 'adaga', nome: 'Adaga', grupo: 'Armas', grupo_armas: 'CL' },
  };
  const RM = [
    { resultado_slug: 'placa', materiais: [{ slug: 'aco', qtd: 2 }] },
    { resultado_slug: 'gibao', materiais: [{ slug: 'couro', qtd: 2 }] },
    { resultado_slug: 'galea', materiais: [{ slug: 'couro', qtd: 1 }] },
    { resultado_slug: 'cota', materiais: [{ slug: 'placa', qtd: 4 }] },
    { resultado_slug: 'adaga', materiais: [{ slug: 'aco', qtd: 1 }] },
  ];
  const nos = Object.values(cat).map((c) => ({ slug: c.slug, cat: c, grupo: c.grupo }));
  it('a armadura abre por classe de peso', () => {
    const m = window.menuDosFinais(nos, window.grafoDaCadeia(RM), 'Armaduras', false);
    expect(m.map((s) => s.sub)).toEqual(['Armadura Leve', 'Armadura Média', 'Outras']);
    expect(m[0].itens.map((n) => n.slug)).toEqual(['galea', 'gibao']);
    expect(m[1].itens.map((n) => n.slug)).toEqual(['cota']);
  });
  // 'Porque ao clicar no menu "moedas" só aparece "moeda de ferro"?'
  it('o que entra em outro item também aparece: tudo o que se fabrica do grupo', () => {
    const m = window.menuDosFinais(nos, window.grafoDaCadeia(RM), 'Armaduras', false);
    expect(m[2].itens.map((n) => n.slug)).toEqual(['placa']);   // a Placa entra na Cota e está na lista
  });
  // "ao clicar em banquete, a lista fecha e mostra os itens para fabricá-la"
  it('consumível não tem subgrupo: a lista abre direto nos itens', () => {
    expect(window.subgrupoNoDiagrama({ grupo: 'Consumíveis', base: 'banquete' }, false)).toBe('');
    const src = readFileSync('src/10-shell/diagrama-confeccao.jsx', 'utf8');
    expect(src).toMatch(/<ul className="select-pill-drop confeccao-lista-suspensa" role="menu"/);
    expect(src).toMatch(/<Drop key=\{menu\.grupo\} anchorRef=\{ancoraRef\} dropRef=\{dropRef\}>/);
  });
  it('o rodapé é fixo: a contagem ou o resultado à esquerda, o Fabricar à direita', () => {
    const src = readFileSync('src/10-shell/diagrama-confeccao.jsx', 'utf8');
    expect(src).toMatch(/headerExtra=\{voltarNoCabecalho\} footerCenter=\{rodape\}>/);
    expect(readFileSync('src/index.css', 'utf8')).toMatch(/\.ms-modal\.modal-confeccao > \.ms-footer \{ padding: 20px; \}/);
  });
});

// 31/12/2026, usuário: 'Quando um personagem possuir a magia "Sagração", ele
// poderá criar um item mágico aqui'.
describe('a Sagração na bancada', () => {
  const espada = { slug: 'espada', nome: 'Espada', grupo: 'Armas', dano: 8, ocupa: 2 };
  const receita = { resultado_slug: 'espada', habilidade_key: 'metalurgia', dificuldade: 'D', materiais: [{ slug: 'aco', qtd: 2 }] };
  const mochila = (sangue, q = 3) => [
    { instanceId: 'a', slug: 'aco', quantidade: 2 }, { instanceId: 's', slug: sangue, quantidade: q },
  ];
  it('o bônus é o nível da magia: 1, 3, 5, 7, 9', () => {
    expect([0, 1, 2, 3, 4, 5].map(window.bonusDaSagracao)).toEqual([0, 1, 3, 5, 7, 9]);
  });
  it('sem a magia, sem as 3 doses ou em peça que não se consagra: nada', () => {
    expect(window.sagracaoDaPeca(espada, mochila('sangue_animal'), {}, 'sangue_animal')).toBe(null);
    expect(window.sagracaoDaPeca(espada, mochila('sangue_animal', 2), { sagracao: 2 }, 'sangue_animal')).toBe(null);
    expect(window.sagracaoDaPeca({ grupo: 'Consumíveis' }, mochila('sangue_animal'), { sagracao: 2 }, 'sangue_animal')).toBe(null);
    expect(window.sagracaoDaPeca(espada, mochila('erva_amalil'), { sagracao: 2 }, 'erva_amalil')).toBe(null);
  });
  it('o sangue dá a classe; o comum só consagra', () => {
    expect(window.sagracaoDaPeca(espada, mochila('sangue_animal'), { sagracao: 2 }, 'sangue_animal'))
      .toEqual({ slug: 'sangue_animal', qtd: 3, bonus: 3, contra: null });
    expect(window.sagracaoDaPeca(espada, mochila('sangue_draconico'), { sagracao: 3 }, 'sangue_draconico'))
      .toMatchObject({ bonus: 5, contra: 'Místico' });
  });
  it('a peça nasce com o bônus e a classe, e o sangue é gasto', () => {
    const itens = mochila('sangue_draconico', 4);
    const s = window.sagracaoDaPeca(espada, itens, { sagracao: 2 }, 'sangue_draconico');
    const r = window.fabricar(itens, receita, { metalurgia: 1 }, true, 0, () => 'novo', undefined, null, s);
    expect(r.ok).toBe(true);
    expect(r.itens.find((i) => i.instanceId === 'novo')).toMatchObject({ slug: 'espada', bonus: 3, contra: 'Místico' });
    expect(r.itens.find((i) => i.slug === 'sangue_draconico').quantidade).toBe(1);
    expect(r.itens.some((i) => i.slug === 'aco')).toBe(false);
  });
  it('o teste falho leva o sangue junto', () => {
    const itens = mochila('sangue_animal');
    const s = window.sagracaoDaPeca(espada, itens, { sagracao: 1 }, 'sangue_animal');
    const r = window.fabricar(itens, receita, { metalurgia: 1 }, false, 0, undefined, undefined, null, s);
    expect(r).toMatchObject({ ok: true, sucesso: false });
    expect(r.itens).toEqual([]);
  });
  it('sem sagrar, fabrica como antes', () => {
    const r = window.fabricar(mochila('sangue_animal'), receita, { metalurgia: 1 }, true, 0, () => 'novo');
    expect(r.itens.find((i) => i.instanceId === 'novo').bonus).toBeUndefined();
    expect(r.itens.find((i) => i.slug === 'sangue_animal').quantidade).toBe(3);
  });
  it('a ficha entrega as magias e leva o reagente até a gravação', () => {
    const ficha = readFileSync('src/11-ficha/ficha.jsx', 'utf8');
    expect(ficha).toMatch(/pjMagias: pjUso\.magias \|\| \{\},/);
    expect(ficha).toMatch(/window\.sagracaoDaPeca\(cat, \(inv && inv\.itens\) \|\| \[\], pjUso\.magias \|\| \{\}, b\.sagrar\)/);
  });
});
