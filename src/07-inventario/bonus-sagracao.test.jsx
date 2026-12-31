/* ============================================================
   bonus-sagracao.test.jsx — o bônus de Sagração mora no item
   ============================================================
   "A magia Sagração concede bônus a equipamentos de defesa e equipamentos de
    ataque, esse bônus é permanente. [...] preciso de uma forma do mestre
    alterar o bônus manualmente." (usuário, 15/09/2026)

   Decisões dele:
     1. arma                → soma no DANO
     2. escudo conta como defesa; armadura e escudo → soma na ABSORÇÃO
     3. valores             → 0, 1, 3, 5, 7 e 9 (o 1 veio numa correção)

   O bônus mora na INSTÂNCIA do inventário (it.bonus). O que existia antes,
   estado_atual.bonusArmas[slug], era por slug e só de arma.
   ============================================================ */
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../10-shell/shell.jsx';
import '../01-core/select-pill.jsx';
import '../07-inventario/inventario.jsx';
// O modal de item é o BestDetalheModal do bestiário desde 26/09/2026.
import '../09-bestiario/ataques-criatura.jsx';
import '../09-bestiario/criatura-formulas.jsx';
import '../09-bestiario/conhecido-jogador.jsx';
import '../09-bestiario/catalogo-descritores.jsx';
import '../09-bestiario/catalogo-editor.jsx';
import '../09-bestiario/bestiario.jsx';

let Modal;
beforeAll(() => {
  Modal = window.DetalhesItemModal;
  expect(Modal).toBeTypeOf('function');
});
// Sagração virou linha de Características (26/09/2026): o <li> tem o rótulo.
/* `[data-bonus]` e não `.det-bonus` (28/10/2026): o seletor do Mestre deixou
   a caixa `.det-bonus` — que forçava 200px de largura — para vestir o
   `.fp-pop-stepper`, o mesmo seletor de quantidade do resto do sistema
   ("o trilho de sagração está muito grande", usuário). O atributo é o que os
   dois modos, Mestre e jogador, continuam tendo em comum. */
const bonusLi = () => { const b = document.querySelector('[data-bonus]'); return b ? b.closest('li') : null; };
afterEach(cleanup);

const ESPADA = { slug: 'espada_longa', nome: 'Espada Longa', grupo: 'Armas', categoria_equip: 'arma', slot_equip: 'maos', dano: 28, dano_l: -4, dano_m: 0, dano_p: 4, ajuste_atributo: 'FOR' };
const PEITORAL = { slug: 'peitoral_de_aco', nome: 'Peitoral de Aço', grupo: 'Armaduras', categoria_equip: 'armadura', slot_equip: 'peito', absorcao: 8, defesa: 3, tipo_armadura: 'P', resistencia: 8 };
const ESCUDO = { slug: 'escudo_broquel', nome: 'Escudo Broquel', grupo: 'Armaduras', categoria_equip: 'arma', slot_equip: 'maos', absorcao: 2, defesa: 1, resistencia: 2 };
const CORDA = { slug: 'corda', nome: 'Corda', grupo: 'Itens' };
const CAT = { espada_longa: ESPADA, peitoral_de_aco: PEITORAL, escudo_broquel: ESCUDO, corda: CORDA };

describe('as regras', () => {
  it('só 0, 1, 3, 5, 7 e 9 valem; o resto é 0', () => {
    expect([0, 1, 3, 5, 7, 9].map((b) => window.bonusDoItem({ bonus: b }))).toEqual([0, 1, 3, 5, 7, 9]);
    expect([2, 4, 6, 10, -3, 'x', undefined].map((b) => window.bonusDoItem({ bonus: b }))).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });

  it('a escada sobe e desce 0 → 1 → 3 → 5 → 7 → 9, parando nas pontas', () => {
    expect(window.passoBonusItem(0, 1)).toBe(1);
    expect(window.passoBonusItem(1, 1)).toBe(3);
    expect(window.passoBonusItem(1, -1)).toBe(0);
    expect(window.passoBonusItem(3, 1)).toBe(5);
    expect(window.passoBonusItem(9, 1)).toBe(9);
    expect(window.passoBonusItem(5, -1)).toBe(3);
    expect(window.passoBonusItem(3, -1)).toBe(1);
    expect(window.passoBonusItem(0, -1)).toBe(0);
  });

  // Armadura e escudo: só a resistência desde 03/12/2026 (usuário).
  it('arma → dano; armadura e escudo → resistência; o resto não tem bônus', () => {
    expect(window.destinoBonusItem(ESPADA)).toBe('dano');
    expect(window.destinoBonusItem(PEITORAL)).toBe('resistencia');
    expect(window.destinoBonusItem(ESCUDO)).toBe('resistencia');
    expect(window.destinoBonusItem(CORDA)).toBeNull();
  });
});

describe('a conta: absorção na ficha, dano no ataque', () => {
  const pj = (itens) => ({
    raca: 'Humano', forca_base: 2, fisico_base: 2, agilidade_base: 1, percepcao_base: 1,
    intelecto_base: 1, aura_base: 1, carisma_base: 0, experiencia: 0,
    inventario: { itens },
  });

  // "Não vai aumentar sua defesa ou absorção" (usuário, 03/12/2026).
  it('armadura e escudo consagrados NÃO somam na Absorção', () => {
    const p = pj([
      { instanceId: 'a', slug: 'peitoral_de_aco', equipado: true, slot: 'peito', bonus: 5 },
      { instanceId: 'b', slug: 'escudo_broquel', equipado: true, slot: 'mao_e', bonus: 3 },
    ]);
    expect(window.calcArmadura(p, CAT)).toBe(8 + 2);
    expect(window.calcularFicha(p, CAT, {}).derivadas.absorcao).toBe(10);
  });

  it('arma consagrada NÃO mexe na absorção, e a peça na mochila não conta', () => {
    const p = pj([
      { instanceId: 'a', slug: 'espada_longa', equipado: true, slot: 'mao_d', bonus: 9 },
      { instanceId: 'b', slug: 'peitoral_de_aco', equipado: false, slot: null, bonus: 9 },
    ]);
    expect(window.calcArmadura(p, CAT)).toBe(0);
  });

  it('o ataque da arma leva o bônus da INSTÂNCIA — duas espadas, cada uma o seu', () => {
    const p = pj([
      { instanceId: 'a', slug: 'espada_longa', equipado: true, slot: 'mao_d', bonus: 7 },
      { instanceId: 'b', slug: 'espada_longa', equipado: true, slot: 'mao_e' },
    ]);
    const ataques = window.gerarAtaques(p, CAT, {}, { forca: 2 });
    expect(ataques.map((a) => [a.slot, a.dano, a.bonus])).toEqual([['mao_d', 28, 7], ['mao_e', 28, 0]]);
  });
});

/* O BÔNUS SAIU DA JANELA PARA O LEQUE (30/10/2026, usuário: "Remova o campo
   bônus ao selecionar o item no inventário, o mestre irá editar esse campo
   com um novo menu circular no leque, chamado bônus"). A bolha Bônus troca o
   leque pelo dos degraus da Sagração; escolher um aplica e fecha. */
const bolha = (chave) => document.querySelector(`[data-acao-leque="${chave}"]`);

describe('no inventário de verdade: o Mestre ajusta, o banco grava', () => {
  const USER = 'user-1';
  const PJ_ID = 64;
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  }
  const montar = async (isMestre) => {
    const { fakeSupabase } = await import('../test/fake-supabase.js');
    window.UI = { ...window.UI, Input: (props) => <input {...props} /> };
    const pjs = [{
      id: PJ_ID, user_id: USER, nome: 'Galadar', raca: 'Humano', profissao: 'Guerreiro', forca_base: 3, fisico_base: 3,
      inventario: { moedas: { ouro: 0, prata: 0, cobre: 0, latao: 0 }, itens: [
        { instanceId: 'e1', slug: 'espada_longa', quantidade: 1, equipado: false, slot: null, containerId: null },
      ] },
      estado_atual: {},
    }];
    globalThis.supabaseClient = fakeSupabase({
      personagens: pjs, itens: Object.values(CAT), historias: [{ id: 9, protagonista_ids: [PJ_ID] }],
      __authUserId: 'mestre-1', __rpc: { get_pjs_historia: [], get_loja_pj: { ok: true, historia_titulo: 'Mesa' } },
    });
    const r = render(<window.InventarioList ac={{}} lang="pt" currentUserId={USER} pjIdFixo={PJ_ID}
      maximos={{ ef: 20, eh: 14, ka: 0, ar: 0 }} isMestre={isMestre} />);
    const card = await vi.waitFor(() => {
      const c = r.container.querySelector('.inv-grid-wrap .inv-card');
      expect(c).toBeTruthy();
      return c;
    });
    fireEvent.click(card);
    // O clique abre a janela do item (06/12/2026: o leque saiu do inventário).
    await vi.waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeTruthy());
    return pjs;
  };

  // O botão Bônus da janela abre os degraus em leque junto dele (06/12/2026).
  const botaoBonus = () => document.querySelector('[role="dialog"] [data-acao="bonus"]');
  it('Mestre: Bônus na janela, +5 nos degraus, e o banco grava bonus 5', async () => {
    const pjs = await montar(true);
    fireEvent.click(await vi.waitFor(() => { const b = botaoBonus(); expect(b).toBeTruthy(); return b; }));
    const cinco = await vi.waitFor(() => { const b = bolha('bonus-5'); expect(b).toBeTruthy(); return b; });
    // O degrau atual (+0) é o aceso.
    expect(bolha('bonus-0').getAttribute('aria-current')).toBe('true');
    fireEvent.click(cinco);
    await vi.waitFor(() => expect(pjs[0].inventario.itens[0].bonus).toBe(5), { timeout: 2000 });
  });

  it('jogador: sem o botão Bônus', async () => {
    await montar(false);
    expect(botaoBonus()).toBeNull();
  });
});

describe('o modal do item', () => {
  const noop = () => {};
  const abrir = (cat, instance, extra) => render(
    <Modal
      instance={instance} catalogoBySlug={CAT} raca="Humano"
      slotsState={{}} todosItens={[instance]} containersDisponiveis={[]} pjsHistoria={[]}
      lang="pt" onClose={noop} onEquipar={noop} onDesequipar={noop} onUsar={noop}
      onDestruir={noop} onObservacao={noop} onMoverParaContainer={noop} onTransferir={noop}
      onTransferReset={noop} onVestir={noop} onDespir={noop} onRemoverDoContainer={noop}
      onAbrirDetalhesFilho={noop}
      {...extra}
    />,
  );
  // O leque precisa de uma casa onde nascer.
  const comLeque = () => ({ leque: { ancora: document.body.appendChild(document.createElement('button')), onJanela: noop } });

  it('a janela não tem mais a linha Bônus — nem para o Mestre', () => {
    abrir(ESPADA, { instanceId: 'e1', slug: 'espada_longa', quantidade: 1, bonus: 3 }, { onBonus: noop });
    expect(bonusLi()).toBeNull();
    expect(document.querySelector('[data-bonus]')).toBeNull();
  });

  // 31/12/2026, usuário: o bônus da peça escrito no bloco Características.
  it('a peça com bônus diz o degrau nas Características, a qualquer um', () => {
    abrir(ESPADA, { instanceId: 'e1', slug: 'espada_longa', quantidade: 1, bonus: 3 });
    const li = document.querySelector('[data-numero="bonus"]');
    expect(li.textContent).toBe('Bônus de dano+3');
    cleanup();
    abrir(PEITORAL, { instanceId: 'p1', slug: 'peitoral_de_aco', quantidade: 1, bonus: 5 });
    expect(document.querySelector('[data-numero="bonus"]').textContent).toBe('Bônus de resistência+5');
    cleanup();
    abrir(ESPADA, { instanceId: 'e2', slug: 'espada_longa', quantidade: 1 });
    expect(document.querySelector('[data-numero="bonus"]')).toBeNull();
  });

  it('o Mestre: degrau escolhido vira os passos da escada', () => {
    const onBonus = vi.fn();
    abrir(ESPADA, { instanceId: 'e1', slug: 'espada_longa', quantidade: 1, bonus: 3 }, { onBonus, ...comLeque() });
    fireEvent.click(bolha('bonus'));
    expect(bolha('bonus-3').getAttribute('aria-current')).toBe('true');
    fireEvent.click(bolha('bonus-7'));            // 3 → 5 → 7: dois passos para cima
    expect(onBonus.mock.calls).toEqual([['e1', 1], ['e1', 1]]);
  });

  it('descer também anda de degrau em degrau', () => {
    const onBonus = vi.fn();
    abrir(PEITORAL, { instanceId: 'p1', slug: 'peitoral_de_aco', quantidade: 1, bonus: 9 }, { onBonus, ...comLeque() });
    fireEvent.click(bolha('bonus'));
    fireEvent.click(bolha('bonus-1'));            // 9 → 7 → 5 → 3 → 1
    expect(onBonus.mock.calls).toEqual([['p1', -1], ['p1', -1], ['p1', -1], ['p1', -1]]);
  });

  it('o jogador continua vendo "+5" no título', () => {
    abrir(ESCUDO, { instanceId: 's1', slug: 'escudo_broquel', quantidade: 1, bonus: 5 });
    expect(document.body.textContent).toMatch(/Escudo Broquel \+5/);
  });

  it('item que não é arma nem armadura: sem a bolha, nem para o Mestre', () => {
    abrir(CORDA, { instanceId: 'c1', slug: 'corda', quantidade: 1 }, { onBonus: noop, ...comLeque() });
    expect(bolha('bonus')).toBeNull();
  });
});

/* A RESISTÊNCIA NO LEQUE (30/10/2026, usuário: "o mestre irá editar esse
   campo com um novo menu circular no leque, chamado resistência"). Um degrau
   por valor, de 0 ao máximo, com o atual aceso. */
describe('o leque da Resistência', () => {
  const noop = () => {};
  const abrirLeque = (instance, extra) => render(
    <Modal
      instance={instance} catalogoBySlug={CAT} raca="Humano"
      slotsState={{}} todosItens={[instance]} containersDisponiveis={[]} pjsHistoria={[]}
      lang="pt" onClose={noop} onEquipar={noop} onDesequipar={noop} onUsar={noop}
      onDestruir={noop} onMoverParaContainer={noop} onTransferir={noop}
      onVestir={noop} onDespir={noop} onRemoverDoContainer={noop} onAbrirDetalhesFilho={noop}
      leque={{ ancora: document.body.appendChild(document.createElement('button')), onJanela: noop }}
      {...extra}
    />,
  );

  it('o Mestre escolhe o valor, e o atual vem aceso', () => {
    const onResistencia = vi.fn();
    // Peitoral de Aço: resistência = metade da absorção 8 → degraus de 0 a 4 (30/11/2026).
    abrirLeque({ instanceId: 'p1', slug: 'peitoral_de_aco', quantidade: 1, res: 3 }, { onResistencia });
    fireEvent.click(bolha('resistencia'));
    expect(document.querySelectorAll('[data-acao-leque^="res-"]')).toHaveLength(5);
    expect(bolha('res-3').getAttribute('aria-current')).toBe('true');
    fireEvent.click(bolha('res-0'));
    expect(onResistencia).toHaveBeenCalledWith('p1', 0);
  });

  it('o jogador não tem a bolha', () => {
    abrirLeque({ instanceId: 'p1', slug: 'peitoral_de_aco', quantidade: 1 });
    expect(bolha('resistencia')).toBeNull();
  });
});
