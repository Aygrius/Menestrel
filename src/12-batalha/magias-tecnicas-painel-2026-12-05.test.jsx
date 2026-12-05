/* ============================================================
   magias-tecnicas-painel-2026-12-05.test.jsx — a aba Técnica, renderizada
   ============================================================
   Irmão de magias-tecnicas-2026-12-05.test.js (as funções puras). Aqui o
   AcaoPanel de verdade, para o que só a tela prova (05/12/2026):

     T4. com espada e adaga, a técnica que pede o grupo da adaga é usável —
         a aba escolhe sozinha a arma que serve (armaParaTecnica);
     T5. a Resistência à Dor não é oferecida na aba (é da janela de desmaio);
     T7. a jogada do automático com técnica PRÓPRIA (sem alvo) é aplicada
         pelo caminho real — setAtaqueContra({ id: null, aba, auto: { tecKey } }).
   ============================================================ */
import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import { render, cleanup, fireEvent, waitFor } from '@testing-library/react';
import '../01-core/copy.jsx';
import '../01-core/helpers.jsx';
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
import '../01-core/tecnicas-efeito.jsx';
import '../02-shell/dado-d20.jsx';
import './batalha.jsx';
import './tabuleiro.jsx';

let AcaoPanel, M;
beforeAll(() => { AcaoPanel = window.AcaoPanel; M = window.MotorBatalha; expect(AcaoPanel).toBeDefined(); });
afterEach(cleanup);

const CATALOGO = {
  espada_longa: { slug: 'espada_longa', nome: 'Espada Longa', dano: 15, dano_l: 0, dano_m: 1, dano_p: 3,
    ajuste_atributo: 'FOR', grupo_armas: 'CM', alcance: 0 },
  adaga: { slug: 'adaga', nome: 'Adaga', dano: 8, dano_l: 0, dano_m: 1, dano_p: 2,
    ajuste_atributo: 'AGI', grupo_armas: 'CL', alcance: 0 },
};
const TECNICAS = {
  furia: { key: 'furia', nome: 'Fúria', custo: 2, uso: 'Único', grupo_armas: 'Livre', grupo_armaduras: 'Livre', ajuste: 'percepcao',
    efeito: 'Seu total de Fúria é adicionado à sua coluna de ataque por 5 rodadas.' },
  desviar: { key: 'desviar', nome: 'Desviar', custo: 2, uso: 'Intermitente', grupo_armas: 'Livre', grupo_armaduras: 'Livre', ajuste: 'agilidade',
    efeito: 'Um teste de Desviar (Difícil) permite ignorar 50% do dano recebido por 3 rodadas.' },
  esquiva: { key: 'esquiva', nome: 'Esquiva', custo: 2, uso: 'Intermitente', grupo_armas: 'CD, CI, CL', grupo_armaduras: 'Livre', ajuste: 'agilidade',
    efeito: 'Você desvia do próximo golpe.' },
  mira: { key: 'mira', nome: 'Mira', custo: 2, uso: 'Intermitente', grupo_armas: 'PL, PM, PP', grupo_armaduras: 'Livre', ajuste: 'percepcao',
    efeito: 'Seu total de Mira é adicionado à sua coluna de ataque por 1 rodada.' },
  resistencia_a_dor: { key: 'resistencia_a_dor', nome: 'Resistência à Dor', custo: 2, uso: 'Único', grupo_armas: 'Livre', grupo_armaduras: 'Livre', ajuste: 'fisico',
    efeito: 'Ao cair a zero de energia física, você pode seguir lutando.' },
};
const PJ = {
  id: 7, nome: 'Duelista', raca: 'Humano', reino: 'Verrogar', profissao: 'Guerreiro',
  intelecto_base: 2, aura_base: 2, carisma_base: 0, forca_base: 2, fisico_base: 2, agilidade_base: 3, percepcao_base: 4,
  experiencia: 60, habilidades: {}, habilidades_bonus: {},
  tecnicas: { furia: 4, desviar: 3, esquiva: 3, mira: 2, resistencia_a_dor: 2 },
  aprimoramentos: {}, caracterizacao: {}, grupos_armas: { CM: 2, CL: 1 },
  estado_atual: { bonusArmas: {}, condicoes: {} },
  // A espada vem primeiro: é a arma "padrão" da aba Arma.
  inventario: { itens: [{ slug: 'espada_longa', slot: 'mao_d', equipado: true }, { slug: 'adaga', slot: 'mao_e', equipado: true }] },
};
const ATOR = {
  tipo: 'pj', ref_id: 7, inst_id: 'pj:7', nome: 'Duelista', ordem: 1, status: 'ativo', atual: true, vb: 20,
  pa_max: 2, pa_rest: 2, mov_rest: 5, ef: 30, ef_max: 30, eh: 20, eh_max: 20, ar: 0, ar_max: 0, karma: 0, karma_max: 0,
  rf: 8, rm: 6, defesa_sigla: 'L', defesa_valor: 12, status_temp: [], tecnicas_usadas: [], condicoes: {}, pos: { x: 0, y: 0 },
};
const INIMIGO = {
  tipo: 'criatura', ref_id: 'lobo', inst_id: 'criatura:lobo', nome: 'Lobo', ordem: 2, status: 'ativo', atual: false, vb: 18,
  pa_max: 1, pa_rest: 1, ef: 30, ef_max: 30, eh: 12, eh_max: 12, ar: 0, ar_max: 0, defesa_sigla: 'L', defesa_valor: 11,
  rf: 10, rm: 8, status_temp: [], tecnicas_usadas: [], pos: { x: 1, y: 0 },
};
const CATALOGOS = { pjById: { 7: PJ }, catalogoBySlug: CATALOGO, magiasByKey: {}, tecnicasByKey: TECNICAS };

let payloads;
function montar(extra = {}) {
  payloads = [];
  return render(
    <div className="menestrel-ui">
      <AcaoPanel ator={ATOR} participantes={[ATOR, INIMIGO]} catalogos={CATALOGOS} lang="pt"
        onAplicar={() => {}} onAplicarTeste={(p) => { payloads.push(p); }}
        onAplicarItem={() => {}} onAplicarApoio={() => {}} onCancel={() => {}}
        onRolagemPendenteChange={() => {}} rolagemSalva={null} onRolagemSalvaChange={() => {}}
        {...extra} />
    </div>
  );
}
const opcoesDaTecnica = () => {
  for (const pill of Array.from(document.querySelectorAll('.select-pill-btn'))) {
    fireEvent.click(pill);
    const nomes = Array.from(document.querySelectorAll('.select-pill-drop li')).map((el) => (el.textContent || '').trim());
    fireEvent.click(pill);
    if (nomes.includes('Fúria')) return nomes;
  }
  return [];
};
const escolher = (nome) => {
  for (const pill of Array.from(document.querySelectorAll('.select-pill-btn'))) {
    fireEvent.click(pill);
    const li = Array.from(document.querySelectorAll('.select-pill-drop li')).find((el) => (el.textContent || '').trim() === nome);
    if (li) { fireEvent.click(li); return; }
    fireEvent.click(pill);
  }
  throw new Error('opção não encontrada: ' + nome);
};
const texto = (re) => re.test(document.body.textContent || '');

describe('T5. a Resistência à Dor fica fora da aba Técnica', () => {
  it('a lista não a oferece; as outras seguem', () => {
    montar({ abaInicial: 'tecnica_teste', abaUnica: 'tecnica_teste' });
    const nomes = opcoesDaTecnica();
    expect(nomes).toEqual(expect.arrayContaining(['Fúria', 'Desviar', 'Esquiva']));
    expect(nomes).not.toContain('Resistência à Dor');
  });
  it('a janela de desmaio segue contando com ela', () => {
    expect(M.tecnicasDoAtor(ATOR, CATALOGOS).some((t) => t.key === 'resistencia_a_dor')).toBe(true);
  });
});

describe('T4. a aba Técnica escolhe a arma que serve', () => {
  it('espada na frente, adaga na outra mão: a Esquiva (CD, CI, CL) não fica bloqueada', () => {
    montar({ abaInicial: 'tecnica_teste', abaUnica: 'tecnica_teste' });
    escolher('Esquiva');
    expect(texto(/Exige arma do grupo/)).toBe(false);
  });
  it('nenhuma arma serve: o motivo fala da arma preferida', () => {
    montar({ abaInicial: 'tecnica_teste', abaUnica: 'tecnica_teste' });
    escolher('Mira');
    expect(texto(/Exige arma do grupo PL .* — Espada Longa é do grupo CM/)).toBe(true);
  });
});

describe('T7. a técnica própria do automático sai pelo caminho real do painel', () => {
  const auto = (tecKey) => ({ armaSlug: null, armaNome: null, magiaKey: null, tecKey, apoio: false, karmaTudo: false });
  it('ativação livre (Fúria): aplica sozinha, sem alvo e sem dado', async () => {
    let falhou = false;
    montar({ alvoInicialId: null, abaInicial: 'tecnica_teste', abaUnica: 'tecnica_teste', auto: auto('furia'), onAutoFalhou: () => { falhou = true; } });
    await waitFor(() => expect(payloads.length).toBe(1), { timeout: 3000 });
    expect(falhou).toBe(false);
    expect(payloads[0]).toMatchObject({ tipo_teste: 'tecnica', chave: 'furia', sem_dado: true, alvos_efeito: [] });
    // O que a mesa faz com o payload: marca a gratuita, põe o status — e sobra a ação do ataque.
    let p = M.debitarCustoTecnica(ATOR, 'furia');
    p = M.aplicarEfeitoTecnica(p, payloads[0].tecnica, payloads[0].valor_total, { fonteInstId: p.inst_id });
    expect(p.pa_rest).toBe(2);
    expect(p.status_temp.some((s) => s.id === 'tec_furia')).toBe(true);
    expect(M.temAcaoRestante(p)).toBe(true);
  });
  it('técnica de teste (Desviar): o dado abre sozinho — não trava nem avisa falha', async () => {
    let falhou = false;
    montar({ alvoInicialId: null, abaInicial: 'tecnica_teste', abaUnica: 'tecnica_teste', auto: auto('desviar'), onAutoFalhou: () => { falhou = true; } });
    await waitFor(() => expect(document.querySelector('.dado-overlay-backdrop')).toBeTruthy(), { timeout: 3000 });
    expect(falhou).toBe(false);
  });
});
