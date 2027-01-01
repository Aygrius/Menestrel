/* ============================================================
   lore-form-campos.test.jsx — o formulário de Reino e Conhecido (26/09/2026)
   ============================================================
   "Em reinos, remova o input 'imagem', 'ícone'."
   "No modal de editar reino, adicione um campo para resumo."
   "No modal conhecidos, adicione um campo para vincular o personagem a um
    reino."
   "No modal de editar conhecidos, remover input de imagem, e o input de
    rumores deve ser inline sozinho." (usuário)

   O banco ganhou as colunas no mesmo dia (reinos.resumo, npcs.reino e os
   campos que o formulário já tinha e se perdiam: idade, família, relação,
   status, rumores) — scripts/sql/lore-reino-resumo-npc-campos-2026-09-26.sql.
   ============================================================ */
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import '../01-core/copy.jsx';
import '../01-core/helpers.jsx';
import '../01-core/game-data.jsx';
import '../01-core/select-pill.jsx';
import '../10-shell/shell.jsx';
import './diario.jsx';

afterEach(cleanup);

const REINOS = [{ id: 'verrogar', nome: 'Verrogar', tipo: 'reino' }, { id: 'abadom', nome: 'Abadom', tipo: 'reino' }];
const CIDADES = [{ id: 'brann', nome: 'Brann', tipo: 'cidade' }];

const montar = (tipo, entrada = {}, onChange = () => {}) => render(
  <div className="menestrel-ui">
    <window.LoreEntradaForm tipo={tipo} entrada={{ nome: 'X', descricao: '', atributos: {}, ...entrada, id: 'x' }}
      onChange={onChange} reinosDaHistoria={REINOS} cidadesDaHistoria={CIDADES} t={window.COPY.pt} lang="pt" />
  </div>
);
const rotulos = () => [...document.querySelectorAll('.diario-field-label')].map((l) => l.textContent.trim());
const campoDe = (rotulo) => [...document.querySelectorAll('.diario-field-label')]
  .find((l) => l.textContent.trim() === rotulo).parentElement;

describe('Reino', () => {
  /* A imagem voltou em 15/11/2026, por UPLOAD (CampoImagemMundo, que este
     teste não carrega): o endereço digitado e o Ícone continuam fora. */
  it('tem Resumo, e não tem endereço de imagem nem Ícone para digitar', () => {
    montar('reino');
    expect(rotulos()).toContain('Resumo');
    expect(rotulos().some((r) => /endereço|URL|Ícone/.test(r))).toBe(false);
  });
  it('a imagem do reino é o campo de upload, na linha do Nome e da Capital', () => {
    const f = require('node:fs').readFileSync(require('node:path').resolve(__dirname, 'diario.jsx'), 'utf8');
    expect(f).toMatch(/diario-form-linha-nome--reino[\s\S]{0,1400}<window\.CampoImagemMundo id="reino-imagem"/);
  });

  it('o Resumo grava em atributos.resumo', () => {
    const onChange = vi.fn();
    montar('reino', {}, onChange);
    const resumo = [...document.querySelectorAll('.diario-field-label')].find((l) => l.textContent.trim() === 'Resumo').nextElementSibling;
    fireEvent.change(resumo, { target: { value: 'Um reino de montanhas.' } });
    expect(onChange.mock.calls.at(-1)[0].atributos.resumo).toBe('Um reino de montanhas.');
  });

  /* 15/11/2026: Fundação · História · Cultura · Governo · Rumores. A História
     Recente saiu do formulário, mas o valor segue em `atributos` ("só não
     exclua nenhuma informação"). */
  it('os tópicos, na ordem, e a história recente guardada', () => {
    const onChange = vi.fn();
    montar('reino', { atributos: { historia_recente: 'A guerra.' } }, onChange);
    const r = rotulos();
    // 01/01/2027: Fundação e Cultura foram unidas à História ('una o conteúdo de "fundação, história, cultura"').
    const ordem = ['História', 'Governo', 'Rumores'].map((t) => r.indexOf(t));
    expect(ordem.every((i) => i >= 0)).toBe(true);
    expect([...ordem].sort((a, b) => a - b)).toEqual(ordem);
    expect(r).not.toContain('História Recente');
    expect(r).not.toContain('Fundação');
    expect(r).not.toContain('Cultura');
    const governo = [...document.querySelectorAll('.diario-field-label')].find((l) => l.textContent.trim() === 'Governo').nextElementSibling;
    fireEvent.change(governo, { target: { value: 'Por Ergon.' } });
    const atr = onChange.mock.calls.at(-1)[0].atributos;
    expect(atr.governo).toBe('Por Ergon.');
    expect(atr.historia_recente).toBe('A guerra.');
  });
});

describe('Conhecido', () => {
  it('não tem Imagem; tem Reino, com os reinos da mesa', () => {
    montar('npc');
    expect(rotulos().some((r) => /Imagem/.test(r))).toBe(false);
    expect(rotulos()).toContain('Reino');
    fireEvent.click(campoDe('Reino').querySelector('.select-pill-btn'));
    const opcoes = [...document.querySelectorAll('.select-pill-drop li')].map((li) => li.textContent.trim());
    expect(opcoes).toEqual(['—', 'Verrogar', 'Abadom']);
  });

  it('escolher o reino grava o slug em atributos.reino', () => {
    const onChange = vi.fn();
    montar('npc', {}, onChange);
    fireEvent.click(campoDe('Reino').querySelector('.select-pill-btn'));
    fireEvent.click([...document.querySelectorAll('.select-pill-drop li')].find((li) => li.textContent.trim() === 'Abadom'));
    expect(onChange.mock.calls.at(-1)[0].atributos.reino).toBe('abadom');
  });

  /* 30/12/2026: "ao selecionar um reino, o campo 'cidade natal' deve mostrar
     apenas as cidades daquele reino." */
  describe('a Cidade Natal segue o Reino', () => {
    const CID = [
      { id: 'brann', nome: 'Brann', tipo: 'cidade', atributos: { reino: 'verrogar' } },
      { id: 'telas', nome: 'Telas', tipo: 'cidade', atributos: { reino: 'abadom' } },
      { id: 'solta', nome: 'Solta', tipo: 'cidade', atributos: {} },
    ];
    const montarNpc = (atributos, onChange = () => {}) => render(
      <div className="menestrel-ui">
        <window.LoreEntradaForm tipo="npc" entrada={{ id: 'x', nome: 'X', descricao: '', atributos }}
          onChange={onChange} reinosDaHistoria={REINOS} cidadesDaHistoria={CID} t={window.COPY.pt} lang="pt" />
      </div>
    );
    const opcoesDe = (rotulo) => {
      fireEvent.click(campoDe(rotulo).querySelector('.select-pill-btn'));
      return [...document.querySelectorAll('.select-pill-drop li')].map((li) => li.textContent.trim());
    };

    it('sem reino, o campo fica desabilitado; com reino, habilita', () => {
      montarNpc({});
      expect(campoDe('Cidade Natal').querySelector('.select-pill-btn').disabled).toBe(true);
      cleanup();
      montarNpc({ reino: 'abadom' });
      expect(campoDe('Cidade Natal').querySelector('.select-pill-btn').disabled).toBe(false);
    });

    it('tirar o reino solta a cidade natal', () => {
      const onChange = vi.fn();
      montarNpc({ reino: 'abadom', origem: 'telas' }, onChange);
      fireEvent.click(campoDe('Reino').querySelector('.select-pill-btn'));
      fireEvent.click([...document.querySelectorAll('.select-pill-drop li')].find((li) => li.textContent.trim() === '—'));
      expect(onChange.mock.calls.at(-1)[0].atributos).toMatchObject({ reino: '', origem: null });
    });

    it('com reino, só as cidades dele', () => {
      montarNpc({ reino: 'abadom' });
      expect(opcoesDe('Cidade Natal')).toEqual(['—', 'Telas']);
    });

    it('a cidade do mundo vale para a cópia de mesa do reino', () => {
      expect(window.cidadesDoReinoLore(CID, 'abadom-h13').map((c) => c.id)).toEqual(['telas']);
    });

    it('trocar o reino solta a cidade natal que não é dele, e mantém a que é', () => {
      const onChange = vi.fn();
      montarNpc({ reino: 'verrogar', origem: 'brann' }, onChange);
      fireEvent.click(campoDe('Reino').querySelector('.select-pill-btn'));
      fireEvent.click([...document.querySelectorAll('.select-pill-drop li')].find((li) => li.textContent.trim() === 'Abadom'));
      expect(onChange.mock.calls.at(-1)[0].atributos).toMatchObject({ reino: 'abadom', origem: null });
      cleanup();
      const outro = vi.fn();
      montarNpc({ reino: 'abadom-h13', origem: 'telas' }, outro);
      fireEvent.click(campoDe('Reino').querySelector('.select-pill-btn'));
      fireEvent.click([...document.querySelectorAll('.select-pill-drop li')].find((li) => li.textContent.trim() === 'Abadom'));
      expect(outro.mock.calls.at(-1)[0].atributos).toMatchObject({ reino: 'abadom', origem: 'telas' });
    });
  });

  it('Rumores ocupa a linha sozinho', () => {
    montar('npc');
    expect(campoDe('Rumores').classList.contains('diario-form-col-span')).toBe(true);
  });
});

/* 26/09/2026: "no modal de editar/nova cidade, remover input de url de
   imagem. O campo capital é um dropdown sim ou não. O input 'reino' fica
   inline com nome." */
describe('Cidade', () => {
  it('sem Imagem', () => {
    montar('cidade');
    expect(rotulos().some((r) => /Imagem/.test(r))).toBe(false);
  });

  it('Nome e Reino na mesma linha, e o Reino não se repete embaixo', () => {
    montar('cidade');
    const linha = document.querySelector('.diario-form-linha-nome--cidade');
    expect([...linha.querySelectorAll('.diario-field-label')].map((l) => l.textContent.trim())).toEqual(['Nome', 'Reino', 'População', 'Religião'])   // População e Religião subiram em 01/01/2027;
    expect(rotulos().filter((r) => r === 'Reino')).toHaveLength(1);
  });

  // 28/09/2026: "Remova do card de criação de cidades, o campo 'capital' pois
  // ele é informado na criação do reino."
  it('a cidade não tem mais o campo Capital', () => {
    montar('cidade', { atributos: { capital: false } });
    expect(document.querySelector('input[type="checkbox"]')).toBeNull();
    expect(rotulos()).not.toContain('Capital');
  });

  // 01/01/2027 — 'Remova o campo "Governante" e coloque os campos "população" e "religião" inline com nome e reino.'
  it('Religião, Rumores e População; sem Governante e sem Defesas; População e Religião na linha do Nome', () => {
    montar('cidade');
    expect(rotulos()).toEqual(expect.arrayContaining(['Religião', 'Rumores', 'População']));
    expect(rotulos()).not.toContain('Defesas');
    expect(rotulos()).not.toContain('Governante');
    const linha = Array.from(document.querySelectorAll('.diario-form-linha-nome--cidade4 > div > .diario-field-label')).map((l) => l.textContent.trim());
    expect(linha).toEqual(['Nome', 'Reino', 'População', 'Religião']);
  });
  // 15/11/2026: Fundação · História · Cultura · Pessoas · Rumores. A Economia saiu do formulário (a Cultura nasceu dela).
  // 01/01/2027: um texto só (História) e Rumores; Pessoas vem de quem mora na cidade.
  it('os tópicos: História e Rumores — sem Fundação, Cultura nem Pessoas', () => {
    montar('cidade');
    const r = rotulos();
    ['Fundação', 'Cultura', 'Pessoas'].forEach((t) => expect(r).not.toContain(t));
    const ordem = ['História', 'Rumores'].map((t) => r.indexOf(t));
    expect(ordem.every((i) => i >= 0)).toBe(true);
    expect([...ordem].sort((a, b) => a - b)).toEqual(ordem);
    expect(r).not.toContain('Economia');
    expect(r).not.toContain('Descrição');
  });
});

/* 22/10/2026: "adicione um novo chamado locais, parecido com cidades. Mas em
   locais não há governante, religião, economia, defesas". */
describe('Local', () => {
  it('Nome e Reino na mesma linha, População e Rumores — nada de governante, religião, economia ou defesas', () => {
    montar('local');
    const linha = document.querySelector('.diario-form-linha-nome--cidade');
    expect([...linha.querySelectorAll('.diario-field-label')].map((l) => l.textContent.trim())).toEqual(['Nome', 'Reino']);
    // 01/01/2027: História · Rumores — Fundação e Pessoas saíram também do Local.
    expect(rotulos()).toEqual(expect.arrayContaining(['População', 'História', 'Rumores']));
    ['Governante', 'Religião', 'Economia', 'Defesas', 'Fundação', 'Pessoas'].forEach((r) => expect(rotulos()).not.toContain(r));
  });
});

/* 26/09/2026: "remova os inputs relação, status, localização e família" e
   "Nome, Raça e Idade ficam inline, sendo Raça e Idade input menores". */
describe('Conhecido: o formulário enxuto', () => {
  it('Relação, Status, Localização e Família saíram', () => {
    montar('npc');
    for (const r of ['Relação', 'Status', 'Localização', 'Família']) expect(rotulos(), r).not.toContain(r);
  });

  // 30/12/2026: a Idade virou duas datas ("Altere o campo 'idade' das pessoas para
  // 'Data de Nascimento' e inclua 'Data da Morte'", usuário).
  it('Nome, Raça e as duas datas dividem a mesma linha, nessa ordem', () => {
    montar('npc');
    const linha = document.querySelector('.diario-form-linha-nome');
    expect([...linha.querySelectorAll('.diario-field-label')].map((l) => l.textContent.trim()))
      .toEqual(['Nome', 'Raça', 'Data de Nascimento', 'Data da Morte']);
    // E não se repetem na grade de baixo.
    expect(rotulos().filter((r) => r === 'Raça')).toHaveLength(1);
    expect(rotulos().filter((r) => r === 'Data de Nascimento')).toHaveLength(1);
    expect(rotulos()).not.toContain('Idade');
  });

  // O reino ganhou a Capital na linha do Nome em 26/09/2026 — ver lugar-tipo-unico.test.jsx.
  it('o reino tem Nome e Capital na mesma linha', () => {
    montar('reino');
    expect(document.querySelector('.diario-form-linha-nome').textContent).toContain('Capital');
  });
});
