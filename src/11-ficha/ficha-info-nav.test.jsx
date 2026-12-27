/* ============================================================
   ficha-info-nav.test.jsx — a Identificação da ficha, tudo à vista
   ============================================================
   04/11/2026, pedido do usuário: "No menu identificação, eu não quero mais
   abas internas, quero que todos os campos apareçam sem precisar navegar":
     Coluna 1  Identificação · Armas
     Coluna 2  Caracterizações · Atributos
     Coluna 3  Habilidades Aperfeiçoadas · Derivadas · Grupo de Armas
   No mesmo pedido o Conhecimento saiu ("Não precisamos mais das colunas
   habilidades, técnicas, magias, na aba Conhecimento"): as três são páginas
   de casas do trilho (paginas-ficha.jsx).

   A regressão da seta que não respondia ao clique (ColTitleNav declarado
   dentro do pai) segue travada em ficha-animais.test.jsx: a ficha do bicho
   é quem ainda usa a seta.
   ============================================================ */
import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../10-shell/shell.jsx';   // o ModalShell da janela da célula (03/12/2026)
import './ficha.jsx';

let FichaInfoView;
beforeAll(() => {
  FichaInfoView = window.FichaInfoView;
  expect(FichaInfoView, 'FichaInfoView precisa estar no window').toBeDefined();
});

afterEach(() => cleanup());

function props(over) {
  return {
    pj: {
      nome: 'Yuldrous', sobrenome: 'Ferro', raca: 'Anão', genero: 'M',
      profissao: 'Sacerdote', especializacao: null, reino: null, deus: null,
      caracterizacao: {},
    },
    en: false,
    atributosFinais: {
      intelecto: 2, aura: 1, carisma: 0, forca: 2, fisico: 2, percepcao: 1, agilidade: 1,
    },
    derivadas: {},
    estagioNum: 1,
    xpTotal: 0,
    velocidade: 5,
    pesoPersonagem: null,
    alturaPersonagem: null,
    titulo: null,
    historiaPj: null,
    ...over,
  };
}

function montar(over) {
  return render(<FichaInfoView {...props(over)} />);
}

const titulos = () => [...document.querySelectorAll('.fp-info-tabela .fp-col-title-main')].map((t) => t.textContent);
const celula = (sec, campo) => secao(sec).querySelector(`.fp-celula[data-campo="${campo}"]`);
const secao = (titulo) => [...document.querySelectorAll('.fp-col-title-main')]
  .find((e) => e.textContent === titulo).closest('.fp-info-secao');

describe('FichaInfoView — Identificação sem páginas internas', () => {
  /* Uma faixa por seção, cada uma uma tabela de 6 colunas (03/12/2026, usuário:
     "Quero esse mesmo padrão [a tabela da Nova batalha] substituindo os cards
     de [...] identificação [...] Teremos 6 colunas na página"). As
     Aperfeiçoadas saíram para a janela da habilidade. */
  it('uma faixa por seção, sem as Aperfeiçoadas', () => {
    montar();
    // Sem Armas (03/12/2026, usuário: 'remova a coluna "armas"').
    // "Informações" desde 03/12/2026 ("mude essa coluna para informações").
    expect(titulos()).toEqual(['Informações', 'Atributos', 'Derivadas', 'Grupo de Armas', 'Caracterizações']);   // Condições entrou em 09/12 e saiu em 27/12/2026
    expect(document.querySelectorAll('.fp-info-tabela .mn-linhas').length).toBeGreaterThan(0);
  });

  /* 03/12/2026, usuário: "separe raça de sub-raça, separe profissão de
     especialidade. Data de nascimento não será por extenso, será 01/10/1419". */
  /* 03/12/2026: 'remova "80 anos" deixe apenas a data de nascimento' — a idade
     vai para a janela da célula. */
  it('raça e sub-raça, profissão e especialidade em células; nascimento só a data', () => {
    montar({
      pj: { ...props().pj, raca: 'Elfo', especializacao: 'Clérigo', data_nasc: { dia: 3, mes: 2, ano: 1180 } },
      historiaPj: { data_jogo_atual: { ano: 1200 } },
      subracaInfo: { atual: 'lobisomem', venceEm: null }, onEscolherSubraca: () => {},
    });
    expect(celula('Informações', 'raca').querySelector('.mn-linha-nome').textContent).toBe('Elfo');
    expect(celula('Informações', 'subraca')).toBeTruthy();
    expect(celula('Informações', 'profissao').querySelector('.mn-linha-nome').textContent).toBe('Sacerdote');
    // Sem Especialidade: o título já diz (03/12/2026).
    expect(celula('Informações', 'especialidade')).toBeNull();
    expect(celula('Informações', 'nascimento').querySelector('.mn-linha-nome').textContent).toBe('03/02/1180');
    fireEvent.click(celula('Informações', 'nascimento'));
    expect(document.querySelector('.modal-item-padrao').textContent).toMatch(/20 anos/);
    expect(celula('Informações', 'idade')).toBeNull();
  });

  it('não há seta nem traços de página: nada para navegar', () => {
    montar();
    expect(document.querySelector('.fp-col-title-nav-btn')).toBeNull();
    expect(document.querySelector('.fp-col-title-dots')).toBeNull();
  });

  it('todos os campos aparecem de uma vez', () => {
    montar({ pj: { ...props().pj, grupos_armas: { CmL: 2 } } });
    const txt = document.body.textContent;
    expect(secao('Informações').textContent).toContain('Yuldrous');
    expect(secao('Atributos').textContent).toContain('Intelecto');
    expect(secao('Derivadas').textContent).toContain('Velocidade');
    expect(secao('Grupo de Armas').textContent).toMatch(/2/);
    expect(txt).toContain('Nenhuma caracterização.');
  });

  /* 03/12/2026, usuário: "Nome não é clicável"; o Título e a Raça com o texto dele. */
  it('o nome não abre janela; título e raça abrem com o texto', () => {
    montar({ pj: { ...props().pj, raca: 'Anão', especializacao: 'Colégio Ilusionista' }, titulo: 'Ilusionista' });
    expect(celula('Informações', 'nome').getAttribute('role')).toBeNull();
    fireEvent.click(celula('Informações', 'titulo'));
    expect(document.querySelector('.modal-item-padrao').textContent)
      .toContain('Por pertencer ao(à) Colégio Ilusionista, você ostenta o título de Ilusionista.');
    cleanup();
    montar({ pj: { ...props().pj, raca: 'Anão' } });
    fireEvent.click(celula('Informações', 'raca'));
    const txt = document.querySelector('.modal-item-padrao').textContent;
    expect(txt).toContain('O idioma do seu povo é o Khuzdul');
    // Sem os ajustes de atributo (03/12/2026, usuário: "não precisa mostrar os ajustes").
    expect(txt).not.toMatch(/Força \+2/);
  });

  /* Clicar numa célula abre a janela que a explica (03/12/2026). */
  it.each([['Atributos', 'forca', /Capacidade de levantar pesos/], ['Derivadas', 'rf', /atributo físico \(FIS\) somado ao seu estágio atual/],
    ['Grupo de Armas', 'CM', /corte médio \(CM\) concede proficiência em espadas/]])('%s: a janela explica', (sec, campo, texto) => {
    montar({ pj: { ...props().pj, grupos_armas: { CmL: 2 } } });
    fireEvent.click(celula(sec, campo));
    expect(document.querySelector('.modal-item-padrao').textContent).toMatch(texto);
  });

  // 08/11/2026: "Adicione absorção total da armadura em 'derivadas'."
  it('Derivadas mostra a absorção total da armadura', () => {
    montar({ derivadas: { armadura: 14 } });
    expect(celula('Derivadas', 'absorcao').querySelector('.mn-linha-nome').textContent).toBe('14');
  });

  // A Identificação não tem mais as Aperfeiçoadas; o cálculo mora em aperfeicoadasDaHabilidade.
  it('as Aperfeiçoadas de cada habilidade: idiomas (com o Nativo), religião, arte', () => {
    const pj = { ...props().pj, reino: 'Portis', aprimoramentos: { religiao: ['Blator'], arte: ['Música'] } };
    const idiomas = window.aperfeicoadasDaHabilidade(pj, 'idioma');
    expect(idiomas.some((a) => a.nome === 'Khuzdul' && a.nativo)).toBe(true);
    expect(window.aperfeicoadasDaHabilidade(pj, 'religiao')).toEqual([{ nome: 'Blator' }]);
    expect(window.aperfeicoadasDaHabilidade(pj, 'arte')).toEqual([{ nome: 'Música' }]);
    expect(window.aperfeicoadasDaHabilidade(pj, 'correr')).toBeNull();
    expect(document.body.textContent).not.toMatch(/Aperfeiçoadas/);
  });
});

/* A COLUNA ARMAS SAIU DA IDENTIFICAÇÃO (03/12/2026, usuário: 'remova a coluna
   "armas", e distribua igualmente as colunas'). */
describe('sem a coluna Armas', () => {
  it('nem o título, nem a arma equipada', () => {
    montar({ catalogoBySlug: { marreta: { slug: 'marreta', nome: 'Marreta', grupo: 'Armas', dano: 30 } },
      pj: { ...props().pj, inventario: { itens: [{ instanceId: 'm', slug: 'marreta', equipado: true, slot: 'mao_d' }] } } });
    expect(titulos()).not.toContain('Armas');
    expect(document.body.textContent).not.toMatch(/Marreta/);
  });
});

/* O Conhecimento do PERSONAGEM saiu; Técnicas entrou no trilho. */
describe('o trilho da ficha', () => {
  const fonte = readFileSync(resolve(__dirname, 'ficha.jsx'), 'utf8');
  /* 09/12/2026, usuário: "Vamos transformar as páginas 'Técnicas' e 'Magias' em
     uma página chamada 'Combate'". Em 23/12/2026 os botões Habilidades e Combate
     saíram do trilho ("o mesmo conteúdo aparece no control+k"), também do Mestre. */
  it('sem Conhecimento, Técnicas, Magias, Habilidades nem Combate', () => {
    expect(fonte).not.toMatch(/botaoPagina\('conhecimento'/);
    expect(fonte).not.toMatch(/data-aba-ficha="conhecimento"/);
    expect(fonte).not.toMatch(/botaoPagina\('habilidades'/);
    expect(fonte).not.toMatch(/botaoPagina\('combate'/);
    expect(fonte).not.toMatch(/botaoPagina\('tecnicas'/);
    expect(fonte).not.toMatch(/botaoPagina\('magias'/);
    expect(fonte).toMatch(/<PaginaCombate lang=\{lang\} tecnicas=\{paginaTecnicas\} magias=\{atalhoMagias\}/);
    expect(fonte).toMatch(/onSubir=\{podeEditarFoto \? \(tipo, key\) => pedirSubir\(tipo, key\)/);
    expect(fonte).toMatch(/Pontos disponíveis/);
  });
});
