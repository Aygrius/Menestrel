/* ============================================================
   cartoes-ambientacao.test.js — a tabela de linhas da Ambientação
   ============================================================
   Pedido do usuário (03/12/2026): "A tabela usada em 'nova batalha, novo
   treino, etc' com o nome das criaturas ou dos personagens ficou muito boa.
   Quero esse mesmo padrão substituindo os cards de compêndio, ambientação
   [...] Teremos 6 colunas na página." Os 18 cartões de 04/11/2026 viraram 48
   linhas por folha: 8 fileiras de 6, como as 8 da janela Nova batalha.
   Leitura de fonte: o desenho é o do .mn-linhas (01-core/quadro-linhas.jsx).
   ============================================================ */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const diario = readFileSync(resolve(__dirname, 'diario.jsx'), 'utf8');
const entidades = readFileSync(resolve(__dirname, 'entidades.jsx'), 'utf8');
const grupos = readFileSync(resolve(__dirname, 'grupos.jsx'), 'utf8');
const livro = readFileSync(resolve(__dirname, '../09-bestiario/bestiario.jsx'), 'utf8');
const css = readFileSync(resolve(__dirname, '../index.css'), 'utf8');

describe('a tabela de linhas da Ambientação e do Compêndio', () => {
  it('quarenta e oito por folha, no Mestre, no Diário do Jogador e no Compêndio', () => {
    expect(diario).toMatch(/const PAGE_SIZE_FALLBACK = 48;/);
    expect(diario).toMatch(/const POR_PAGINA_CARTOES = 48;/);
    expect(entidades).toMatch(/const POR_PAGINA = 48;/);
    expect(grupos).toMatch(/const POR_PAGINA = 48;/);
    expect(livro).toMatch(/const LIVRO_POR_PAGINA = 48;/);
  });

  it('seis colunas, a linha de 56px da Nova batalha', () => {
    expect(css).toMatch(/\.mn-linhas \{\s*display: grid; grid-template-columns: repeat\(6, minmax\(0, 1fr\)\)/);
    expect(css).toMatch(/\.mn-linha \{[^}]*height: 56px;/);
  });

  it('o nome não quebra: uma linha só, com reticências', () => {
    expect(css).toMatch(/\.mn-linha-nome \{[^}]*text-overflow: ellipsis; white-space: nowrap;/);
  });

  it('nenhuma grade de cartões sobrou na Ambientação', () => {
    expect(diario).not.toMatch(/className="pjs-grid diario-cartoes"/);
    expect(entidades).not.toMatch(/pj-card-wrap/);
    expect(grupos).not.toMatch(/pj-card-wrap/);
  });
});
