/* PERSONAGENS VIRA LISTA SUSPENSA (02/12/2026, usuário: 'O menu "Personagens"
   será uma lista suspensa para selecionar o personagem, ou seja, não teremos
   mais a página personagens com os cards'). Lê a fonte do shell. */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const shell = readFileSync(resolve(__dirname, 'shell.jsx'), 'utf8');

describe('Personagens no menu do Mestre', () => {
  it('é botão de lista, não navegação', () => {
    // O mesmo botão vale para Capítulos e Batalhas (`lista: true`, 02/12/2026).
    expect(shell).toMatch(/profile === 'master' && \(no\.secao === 'personagens_m' \|\| no\.lista\) && !no\.filhos/);
    expect(shell).toMatch(/setGrupoMenu\(\(g\) => \(g && g\.id === idLista \? null : \{ id: idLista, rect \}\)\)/);
  });
  it('Capítulos e Batalhas: escolher abre o item; o Novo abre a janela de criar', () => {
    expect(shell).toMatch(/window\.pedirAbrir\('cena', i \+ 1\)/);
    expect(shell).toMatch(/window\.pedirAbrir\('batalha', b\.id\)/);
    expect(shell).toMatch(/window\.pedirNovo\(grupoMenu\.id\)/);
    expect(shell).toMatch(/'New chapter' : 'Novo capítulo'/);
    expect(shell).toMatch(/'New battle' : 'Nova batalha'/);
  });
  it('a lista traz os personagens da mesa e escolher abre a ficha', () => {
    expect(shell).toMatch(/pjsDoMenu\.map\(\(p\) =>/);
    expect(shell).toMatch(/abrirFichaDoPj\(p\.id, 'ficha'\); ir\('personagens_m', '', true\);/);
  });
  it('sem a página de cartões: sem personagem escolhido, abre o primeiro', () => {
    // 30/12/2026: antes do primeiro, a ficha lembrada do F5, se for desta mesa.
    expect(shell).toMatch(/localStorage\.getItem\('menestrel\.fichaMestre'\)/);
    expect(shell).toMatch(/pjsDoMenu\.some\(\(p\) => p\.id === lembrada\) \? lembrada : pjsDoMenu\[0\]\.id;/);
    expect(shell).toMatch(/abrirFichaDoPj\(volta, 'ficha'\)/);
  });
});
