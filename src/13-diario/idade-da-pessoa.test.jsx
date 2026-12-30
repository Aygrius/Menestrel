/* idade-da-pessoa.test.jsx (30/12/2026)
   Usuário: "Arrume todos considerando o ano de nascimento e o ano da mesa."
   A pessoa guarda a Data de Nascimento; a idade é a conta com o ano da mesa. */
import { describe, it, expect, beforeAll } from 'vitest';
import '../01-core/copy.jsx';
import '../01-core/helpers.jsx';
import '../01-core/game-data.jsx';
import '../01-core/select-pill.jsx';
import '../10-shell/shell.jsx';
import './diario.jsx';

let idade;
beforeAll(() => { idade = window.idadeDaPessoa; });

describe('idadeDaPessoa', () => {
  it('ano de nascimento contra o ano da mesa', () => {
    expect(idade('1483 D.C.', null, 1500)).toBe('17');
    expect(idade('1483 D.C.', null, 1499)).toBe('16');
  });
  it('a data por extenso do personagem também vale', () => {
    expect(idade('16 de Mês da Paz, ano 1314', null, 1500)).toBe('186');
  });
  it('"Cerca de" continua aproximado', () => {
    expect(idade('Cerca de 1454 D.C.', null, 1500)).toBe('Cerca de 46');
  });
  it('com Data da Morte, é a idade ao morrer, seja qual for a mesa', () => {
    expect(idade('290 D.C.', '351 D.C.', 1500)).toBe('61 ao morrer');
    expect(idade('290 D.C.', '351 D.C.', null)).toBe('61 ao morrer');
  });
  it('sem o que contar, não há idade', () => {
    expect(idade(null, null, 1500)).toBeNull();
    expect(idade('Velho', null, 1500)).toBeNull();
    expect(idade('1483 D.C.', null, null)).toBeNull();              // sem mesa
    expect(idade('1483 D.C.', null, 1500, 'Morto')).toBeNull();     // morto sem data
    expect(idade('1510 D.C.', null, 1500)).toBeNull();              // ainda não nasceu
  });
});
