/* PERSONAGENS VIRA LISTA SUSPENSA (02/12/2026, usuário: 'O menu "Personagens"
   será uma lista suspensa para selecionar o personagem, ou seja, não teremos
   mais a página personagens com os cards'). Lê a fonte do shell. */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const shell = readFileSync(resolve(__dirname, 'shell.jsx'), 'utf8');

describe('Personagens no menu do Mestre', () => {
  it('é botão de lista, não navegação', () => {
    expect(shell).toMatch(/profile === 'master' && no\.secao === 'personagens_m' && !no\.filhos/);
    expect(shell).toMatch(/setGrupoMenu\(\(g\) => \(g && g\.id === 'personagens_m' \? null : \{ id: 'personagens_m', rect \}\)\)/);
  });
  it('a lista traz os personagens da mesa e escolher abre a ficha', () => {
    expect(shell).toMatch(/pjsDoMenu\.map\(\(p\) =>/);
    expect(shell).toMatch(/abrirFichaDoPj\(p\.id, 'ficha'\); ir\('personagens_m', '', true\);/);
  });
  it('sem a página de cartões: sem personagem escolhido, abre o primeiro', () => {
    expect(shell).toMatch(/abrirFichaDoPj\(pjsDoMenu\[0\]\.id, 'ficha'\)/);
  });
});
