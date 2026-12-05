/* ============================================================
   ux-avaliacao-2026-12-05.test.js — item 6 da avaliação de 04/12/2026
   ============================================================
   Usuário (05/12/2026): "Faça o próximo item." Três frentes de UX:

   1. AVISO DE AÇÃO E ERRO TRADUZIDO. Não havia aviso de ação: erro do banco
      aparecia cru ("permission denied for table…", "Failed to fetch") ou só
      no console, e a hora da mesa falhava calada. Agora há traduzirErro (o
      que o banco disse vira frase de gente) e avisarNaTela, que mostra o
      aviso no MESMO cartão das notificações da mesa — um desenho só.
   2. ENDEREÇO POR TELA. A página e a folha do menu vão para a URL
      (?pagina=…&folha=…): o Voltar do navegador volta de tela em vez de sair
      do app, e dá para mandar o link de uma página.
   3. A PORTA DO MESTRE. "Vou mestrar" segue fechado para a conta Plebeu, mas
      a tela diz o caminho (a Assinatura) e para de prometer "dá para trocar
      depois" a quem não pode.
   ============================================================ */
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import '../01-core/helpers.jsx';

const ler = (f) => readFileSync(resolve(__dirname, '..', f), 'utf8');

describe('1. traduzirErro', () => {
  let t;
  beforeAll(() => { t = window.traduzirErro; });
  it('rede, sessão e permissão viram frase', () => {
    expect(t).toBeTypeOf('function');
    expect(t({ message: 'TypeError: Failed to fetch' })).toBe('Sem conexão com o servidor. Confira a internet e tente de novo.');
    expect(t({ message: 'JWT expired' })).toBe('Sua sessão expirou. Entre de novo para continuar.');
    expect(t({ message: 'permission denied for table aventuras' })).toBe('Você não tem permissão para fazer isso.');
    expect(t({ message: 'new row violates row-level security policy for table "batalhas"' })).toBe('Você não tem permissão para fazer isso.');
  });
  it('os motivos das RPCs do jogo', () => {
    expect(t({ message: 'nao_e_sua_vez' })).toBe('Ainda não é a sua vez.');
    expect(t('cortina_aguardando')).toBe('Aguarde o Mestre revelar a vez.');
    expect(t({ motivo: 'batalha_nao_encontrada' })).toBe('Esta batalha não existe mais.');
  });
  it('a dica do banco, que já é escrita para gente, passa inteira', () => {
    expect(t({ message: 'batalha_so_do_mestre', hint: 'Só o Mestre da história abre batalha; o Jogador abre a Arena (treino) da mesa em que joga.' }))
      .toBe('Só o Mestre da história abre batalha; o Jogador abre a Arena (treino) da mesa em que joga.');
    expect(t({ message: 'Contas Plebeu não abrem mesas. Para ser Mestre, a conta precisa ser Nobre ou Conselheiro.' }))
      .toBe('Contas Plebeu não abrem mesas. Para ser Mestre, a conta precisa ser Nobre ou Conselheiro.');
  });
  it('o que ninguém entende vira a frase padrão — nunca o texto cru', () => {
    expect(t({ message: 'invalid input syntax for type bigint: "self"' })).toBe('Não foi possível concluir. Tente de novo.');
    expect(t({ message: 'x' }, true)).toBe('Something went wrong. Try again.');
    expect(t(null)).toBe('');
  });
});

describe('1. avisarNaTela', () => {
  it('manda o aviso para quem desenha os cartões', () => {
    expect(window.avisarNaTela).toBeTypeOf('function');
    let recebido = null;
    const ouvir = (ev) => { recebido = ev.detail; };
    window.addEventListener('menestrel:aviso-local', ouvir);
    window.avisarNaTela('A hora não foi gravada.', 'erro');
    window.removeEventListener('menestrel:aviso-local', ouvir);
    expect(recebido).toEqual({ texto: 'A hora não foi gravada.', tipo: 'erro' });
  });
  it('a central de mensagens mostra o aviso no cartão das notificações', () => {
    const shell = ler('10-shell/shell.jsx');
    expect(shell).toContain("window.addEventListener('menestrel:aviso-local', aoAvisar);");
    expect(shell).toContain('mostrarCardRef.current(linhaParaMensagem({');
  });
  it('a hora, o clima e a data da mesa avisam quando falham; a exclusão não usa mais alert()', () => {
    const shell = ler('10-shell/shell.jsx');
    expect(shell.split('window.avisarNaTela(window.traduzirErro(error').length - 1).toBeGreaterThanOrEqual(3);
    expect(ler('08-personagens/personagens.jsx')).not.toMatch(/\balert\(/);
  });
  it('a batalha traduz o erro de gravação', () => {
    const b = ler('12-batalha/batalha.jsx');
    expect(b).toContain('setError(window.traduzirErro(err, isEn));');
    expect(b).toContain('MOTIVOS_GRAVACAO[motivo] || window.traduzirErro({ message: motivo }, isEn)');
  });
});

describe('2. endereço por tela', () => {
  let ler2, escrever;
  beforeAll(() => { ler2 = window.telaDaUrl; escrever = window.urlDaTela; });
  it('telaDaUrl lê a página e a folha', () => {
    expect(ler2).toBeTypeOf('function');
    expect(ler2('?pagina=magias&folha=B%C3%A1sica')).toEqual({ pagina: 'magias', folha: 'Básica' });
    expect(ler2('?code=abc')).toEqual({ pagina: '', folha: '' });
    expect(ler2('')).toEqual({ pagina: '', folha: '' });
  });
  it('urlDaTela guarda os outros parâmetros e a âncora, e tira a folha vazia', () => {
    expect(escrever('https://m.app/?x=1#topo', 'ficha', '')).toBe('/?x=1&pagina=ficha#topo');
    expect(escrever('https://m.app/?pagina=ficha&folha=a', 'magias', 'Básica')).toBe('/?pagina=magias&folha=B%C3%A1sica');
    expect(escrever('https://m.app/preview/?tela=console', 'cena', '')).toBe('/preview/?tela=console&pagina=cena');
  });
  it('o console escreve a URL ao navegar e a lê no Voltar', () => {
    const shell = ler('10-shell/shell.jsx');
    expect(shell).toContain("window.addEventListener('popstate', aoVoltarNoHistorico);");
    expect(shell).toContain('window.history.pushState(');
    expect(shell).toContain('window.history.replaceState(');
  });
});

describe('3. a porta do Mestre', () => {
  it('a tela diz o caminho e não promete a troca a quem não pode', () => {
    const auth = ler('04-auth/auth.jsx');
    expect(auth).not.toContain('Dá para trocar depois, no menu da sua conta.');
    expect(auth).toContain('entrada-assinatura');
    expect(auth).toContain('setAssinaturaAberta(true)');
  });
});
