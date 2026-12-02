/* A espécie da invocação (02/12/2026, usuário: "Ao selecionar uma criatura, vai
   trazer todas da mesma espécie por nível. No caso de apelo, seleciona apenas
   'enviado'"). O campo escolhe o subtipo; a coluna recebe as criaturas dele
   pelo estágio, no máximo cinco. */
import { describe, it, expect } from 'vitest';
import '../01-core/copy.jsx';
import '../01-core/constants.jsx';
import '../01-core/helpers.jsx';
import '../01-core/game-data.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/bases-item.jsx';
import '../10-shell/shell.jsx';
import './criatura-formulas.jsx';
import './catalogo-descritores.jsx';
import './catalogo-editor.jsx';

const ESPECIES = {
  Enviado: ['Enviado Menor', 'Enviado I', 'Enviado II', 'Enviado III', 'Enviado IV', 'Enviado V'],
  Lobo: ['Lobo'],
};

describe('espécie da invocação', () => {
  it('Enviado traz as cinco primeiras pelo estágio', () => {
    expect(window.criaturasDaEspecie(ESPECIES, 'Enviado')).toBe('Enviado Menor, Enviado I, Enviado II, Enviado III, Enviado IV');
    expect(window.criaturasDaEspecie(ESPECIES, '')).toBe('');
  });
  it('a lista gravada diz a espécie pela primeira criatura', () => {
    expect(window.especieDaLista(ESPECIES, 'Enviado I, Enviado II')).toBe('Enviado');
    expect(window.especieDaLista(ESPECIES, 'Dragão')).toBe('');
    expect(window.especieDaLista(ESPECIES, '')).toBe('');
  });
  it('o campo da magia é de espécie', () => {
    const c = window.CATALOGO_DESCRITORES.magias.campos.find((x) => x.col === 'criaturas_invocadas');
    expect(c.tipo).toBe('especie');
  });
});
