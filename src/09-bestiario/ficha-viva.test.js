import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// 01/01/2027 — a ficha ao lado do formulário ("opção 3") entrou e saiu no mesmo dia.
// Usuário: 'Ao abrir o modal de edição, não precisamos da coluna da direita "no compêndio"'.
const aqui = dirname(fileURLToPath(import.meta.url));

describe('o editor do Compêndio sem a coluna "No Compêndio"', () => {
  it('não desenha a ficha ao lado nem alarga a janela', () => {
    const fonte = readFileSync(join(aqui, 'catalogo-editor.jsx'), 'utf8');
    expect(fonte).not.toMatch(/<CatalogoFichaViva|className="catalogo-duas"|catalogo-ficha-viva/);
    const css = readFileSync(join(aqui, '..', 'index.css'), 'utf8');
    expect(css).not.toMatch(/--ficha-viva|\.catalogo-duas|\.catalogo-ficha-viva/);
  });
});
