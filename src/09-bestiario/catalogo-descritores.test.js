/* ============================================================
   catalogo-descritores.test.js — o descritor contra o schema real
   ============================================================
   Este arquivo existe pra impedir o descritor de apodrecer. Coluna nova no
   banco, coluna renomeada, coluna que vira NOT NULL — qualquer uma dessas
   quebra um teste daqui, em vez de virar campo faltando na tela do admin.

   As listas de coluna abaixo são cópias do schema em 10/09/2026.
   ============================================================ */
import { describe, it, expect, beforeAll } from 'vitest';
import '../01-core/constants.jsx';
// REGIOES_EQUIP mora aqui, e é com ela que a lista de slot_equip tem de bater.
import '../01-core/inventario-helpers.jsx';
import '../01-core/game-data.jsx';
/* ANTES do descritor, e de propósito: `forma-raca` REGISTRA Vampiro e
   Lobisomem em GAME_DATA.racas ao carregar, e OPCOES_RACA_REINO é calculada no
   carregamento do descritor. Sem este import o teste do filtro seria vazio —
   as formas nem existiriam para serem filtradas. */
import '../01-core/forma-raca.jsx';
import './catalogo-descritores.jsx';

let MAP, descritorDe;
beforeAll(() => {
  MAP = window.CATALOGO_DESCRITORES;
  descritorDe = window.descritorDe;
  expect(MAP).toBeDefined();
});

// Cópia do schema. `id` e `created_at` NÃO entram em descritor (são do banco).
const COLUNAS = {
  criaturas: ['nome','tipo','estagio','energia_fisica','energia_heroica','absorcao','armadura','defesa','velocidade','peso','ataque','dano_l','dano_m','dano_p','dano_25','dano_50','dano_75','dano_100','intelecto','aura','carisma','forca','fisico','agilidade','percepcao','tipo_armadura','descricao','subtipo','plano','coletivo','habitat','magia','magia_n','tecnicas_especiais','habilidades','equipamento','montaria','altura','elemento','perfil_auto'],
  magias: ['key','nome','evocacao','alcance','duracao','custo','tipo','classe','descricao','nivel_1','nivel_3','nivel_5','nivel_7','nivel_9','dano',
    // Itens do ritual, coluna própria desde 26/09/2026.
    'itens_necessarios',
    // Alvo (01/12/2026): até quantos alvos — nas três tabelas.
    'alvos',
    // As condições (01/12/2026): até 2, jsonb.
    'condicoes',
    // A magia por campos (01/12/2026): forma, elemento, dano base, área e multiplicador. Afeta (02/12/2026).
    'forma', 'elemento', 'dano_base', 'afeta', 'area', 'multiplicador', 'criaturas_invocadas',
    // Os textos dos níveis saíram do editor, mas seguem no banco.
    'nivel_1', 'nivel_3', 'nivel_5', 'nivel_7', 'nivel_9'],
  // tipo no lugar de permissao desde 22/10/2026.
  tecnicas: ['key','nome','custo','tipo','uso','grupo_armas','grupo_armaduras','descricao','efeito','ajuste','alvos',
    // Alcance, Duração e Dificuldade (01/12/2026).
    'alcance','duracao','dificuldade','condicoes',
    // Execução e Rodadas (01/12/2026).
    'execucao','rodadas'],
  habilidades: ['key','nome','grupo','ajuste','custo','nivel_inicial','vantagem','desvantagem','restricao','descricao','alvos',
    'restricao_armas'],   // 09/12/2026: scripts/sql/habilidades-restricao-armas-2026-12-09.sql,
  // `base` (26/10/2026): a BASE do item, separada do exemplar.
  /* `porte` (29/10/2026): as CASAS do recipiente — pequeno 3, médio 6,
     grande 9, muito grande 15. Vive ao lado de `armazena`, que é o peso: os
     dois limitam, e o que estourar primeiro trava. */
  itens: ['slug','nome','base','grupo','ocupa','armazena','porte','tipo','valor_latao','efeito','efeito_positivo','efeito_negativo','forca_ataque','tipo_item','magia','nivel_magia',
    // Técnica que o pergaminho ensina (22/10/2026).
    'tecnica','descricao','magico','categoria_equip','slot_equip','grupo_equipamento','maos_outras','forca_req','dano','alcance','ajuste_atributo','defesa','absorcao','tipo_armadura','dano_l','dano_m','dano_p','grupo_armas','origem','resistencia','icone','consumiveis','consumiveis_peso','doc_url','criatura_id',
    // As peças de um conjunto de armadura e o kit (30/10/2026).
    'conjunto',
    // A pintura do exemplar, que ganha da base (30/10/2026).
    'arte',
    // As condições do item (01/12/2026).
    'condicoes'],
};

// NOT NULL sem default — o descritor tem que marcar obrigatorio.
const OBRIGATORIAS = {
  criaturas: ['nome'],
  // classe NOT NULL desde 22/10/2026 (Feitiço, Milagre, Encanto, Transmutação).
  magias: ['key','nome','classe'],
  tecnicas: ['key','nome','custo'],
  habilidades: ['key','nome','grupo','ajuste','custo'],
  itens: ['slug','nome'],
};

// A coluna que identifica a linha e não pode ser renomeada depois de criada.
// `criaturas` não tem: ela é identificada pelo id do banco, e `nome` é editável.
const CHAVE = { criaturas: null, magias: 'key', tecnicas: 'key', habilidades: 'key', itens: 'slug' };

// `lista` (13/09/2026): nomes escolhidos do catálogo, gravados com vírgula.
// `equipamento` (14/09/2026): armas e armaduras da criatura.
// `referencia` (14/09/2026): uma linha de outra tabela, pelo id (itens.criatura_id).
// 'multiopcoes' (25/09/2026): várias escolhas de uma lista fechada — o elemento da criatura.
const TIPOS = ['texto', 'area', 'numero', 'opcoes', 'multiopcoes', 'derivado', 'lista', 'especie', 'equipamento', 'referencia',
  // vinculo (22/10/2026): lista guardada noutra tabela (livro_pergaminhos).
  'vinculo',
  // efeitos (26/10/2026): a grade de números com sinal do consumível, que se
  // lê e se escreve nas DUAS colunas de prosa (por isso `semColuna`).
  'efeitos',
  // condicoes (01/12/2026): até 2 condições — ícone, valor com sinal, rodadas (jsonb).
  'condicoes'];
// 'itens': os itens do ritual da magia escolhem do catálogo de itens (26/09/2026).
// 'criaturas' (01/12/2026): as criaturas que a magia de invocação traz.
const FONTES_LISTA = ['tecnicas', 'habilidades', 'magias', 'itens', 'criaturas'];

describe('CATALOGO_DESCRITORES', () => {
  it('cobre exatamente as 5 tabelas', () => {
    expect(Object.keys(MAP).sort()).toEqual(['criaturas','habilidades','itens','magias','tecnicas']);
  });

  it('toda coluna declarada existe na tabela', () => {
    for (const [tab, d] of Object.entries(MAP)) {
      for (const c of d.campos) {
        // semColuna: só mostrado (RF/RM da criatura), nunca gravado.
        if (c.semColuna) continue;
        expect(COLUNAS[tab], `${tab}.${c.col} não existe no schema`).toContain(c.col);
      }
    }
  });

  it('nenhum descritor declara `id` ou `created_at`', () => {
    for (const [tab, d] of Object.entries(MAP)) {
      const cols = d.campos.map((c) => c.col);
      expect(cols, tab).not.toContain('id');
      expect(cols, tab).not.toContain('created_at');
    }
  });

  it('toda coluna NOT NULL sem default tem campo obrigatório', () => {
    for (const [tab, obrig] of Object.entries(OBRIGATORIAS)) {
      for (const col of obrig) {
        const campo = MAP[tab].campos.find((c) => c.col === col);
        expect(campo, `${tab}.${col} sem campo no descritor`).toBeDefined();
        expect(campo.obrigatorio, `${tab}.${col} devia ser obrigatório`).toBe(true);
      }
    }
  });

  it('todo campo tem tipo válido e rótulo', () => {
    for (const [tab, d] of Object.entries(MAP)) {
      for (const c of d.campos) {
        expect(TIPOS, `${tab}.${c.col}`).toContain(c.tipo);
        if (c.tipo === 'lista') expect(FONTES_LISTA, `${tab}.${c.col} sem fonte válida`).toContain(c.fonte);
        expect(typeof c.rotuloKey === 'string' && c.rotuloKey.length > 0, `${tab}.${c.col}`).toBe(true);
      }
    }
  });

  it('campo de opções tem lista não vazia', () => {
    for (const [tab, d] of Object.entries(MAP)) {
      for (const c of d.campos.filter((x) => x.tipo === 'opcoes' || x.tipo === 'multiopcoes')) {
        /* `opcoesDe` (26/10/2026): a lista depende da LINHA — as bases que
           cabem num item saem da região (ou do grupo) dele. Aí a lista não
           mora no descritor, e o que se exige é a função. */
        if (c.opcoesDe) { expect(typeof c.opcoesDe, `${tab}.${c.col}`).toBe('function'); continue; }
        expect(Array.isArray(c.opcoes) && c.opcoes.length > 0, `${tab}.${c.col}`).toBe(true);
      }
    }
  });

  it('a coluna-chave é somenteNovo, e criaturas não tem chave', () => {
    for (const [tab, chave] of Object.entries(CHAVE)) {
      expect(MAP[tab].chave, tab).toBe(chave);
      if (chave === null) {
        expect(MAP[tab].campos.some((c) => c.somenteNovo), tab).toBe(false);
      } else {
        const campo = MAP[tab].campos.find((c) => c.col === chave);
        expect(campo.somenteNovo, `${tab}.${chave}`).toBe(true);
      }
    }
  });

  // Os valores fechados vieram de um SELECT DISTINCT no banco em 10/09/2026.
  it('as listas de opções batem com os valores reais do banco', () => {
    const uso = MAP.tecnicas.campos.find((c) => c.col === 'uso');
    expect(uso.opcoes.sort()).toEqual(['Intermitente','Livre','Único'].sort());

    const grupoHab = MAP.habilidades.campos.find((c) => c.col === 'grupo');
    expect(grupoHab.opcoes.sort())
      .toEqual(['Conhecimento','Geral','Influência','Manobra','Profissional','Subterfúgio'].sort());

    const grupoItem = MAP.itens.campos.find((c) => c.col === 'grupo');
    expect(grupoItem.opcoes).toContain('Armas');
    expect(grupoItem.opcoes).toContain('Armaduras');
    expect(grupoItem.opcoes.length).toBe(14);
  });

  it('ajuste usa os 7 atributos do sistema', () => {
    for (const tab of ['tecnicas', 'habilidades']) {
      const campo = MAP[tab].campos.find((c) => c.col === 'ajuste');
      expect(window.opcoesNormalizadas(campo).map((o) => o.value).sort(), tab)
        .toEqual([...window.ATRIBUTOS_KEYS].sort());
    }
  });

  // "No input 'ajuste', deve mostrar o atributo com a primeira letra maiúscula." (14/09/2026)
  it('ajuste grava a chave e mostra o nome com maiúscula e acento', () => {
    for (const tab of ['tecnicas', 'habilidades']) {
      const campo = MAP[tab].campos.find((c) => c.col === 'ajuste');
      expect(window.opcoesNormalizadas(campo), tab).toEqual([
        { value: 'intelecto', label: 'Intelecto' }, { value: 'aura', label: 'Aura' },
        { value: 'carisma', label: 'Carisma' }, { value: 'forca', label: 'Força' },
        { value: 'fisico', label: 'Físico' }, { value: 'agilidade', label: 'Agilidade' },
        { value: 'percepcao', label: 'Percepção' },
      ]);
    }
  });

  it('criaturas tem os campos derivados, e eles NÃO são obrigatórios', () => {
    const derivados = MAP.criaturas.campos.filter((c) => c.tipo === 'derivado').map((c) => c.col);
    expect(derivados.sort()).toEqual(
      // 14/09/2026: ataque e armadura passam a ser calculados; RF e RM entram só para mostrar.
      ['absorcao','armadura','ataque','dano_100','dano_25','dano_50','dano_75','dano_l','dano_m','dano_p','defesa','energia_fisica','energia_heroica','resistencia_fisica','resistencia_magica','velocidade'].sort()
    );
    for (const c of MAP.criaturas.campos.filter((x) => x.tipo === 'derivado')) {
      expect(c.obrigatorio, c.col).not.toBe(true);
    }
  });

  // Este teste existe porque a versão original deste descritor fazia
  // Object.keys(GRUPOS_ARMAS) — e GRUPOS_ARMAS é um ARRAY de objetos, então
  // as opções teriam saído como '0','1','2'… em vez das siglas. O teste antigo
  // ("lista não vazia") passava do mesmo jeito.
  it('grupo_armas oferece as siglas reais do catálogo, não índices', () => {
    for (const [tab, col] of [['tecnicas', 'grupo_armas'], ['itens', 'grupo_armas']]) {
      const campo = MAP[tab].campos.find((c) => c.col === col);
      expect(campo, `${tab}.${col}`).toBeDefined();
      // Na técnica a opção é { value: sigla, label: nome por extenso } (01/12/2026).
      const valores = campo.opcoes.map((o) => (o && typeof o === 'object' ? o.value : o));
      expect(valores, `${tab}.${col}`).toContain('Livre');
      expect(valores, `${tab}.${col}`).toContain('CM');
      expect(valores, `${tab}.${col}`).toContain('PL');
      // Nenhuma opção pode ser um índice numérico em forma de string.
      for (const o of valores) {
        expect(/^\d+$/.test(String(o)), `${tab}.${col} tem opção "${o}"`).toBe(false);
      }
    }
  });

  /* Sigla no banco, palavra na tela desde 26/09/2026 ("'L' vira 'Armaduras
     leves'"). */
  it('grupo_armaduras oferece Livre, L, M e P — com as palavras na tela', () => {
    const campo = MAP.tecnicas.campos.find((c) => c.col === 'grupo_armaduras');
    expect(opcoesNormalizadas(campo)).toEqual([
      { value: 'Livre', label: 'Livre' },
      { value: 'L', label: 'Armaduras leves' },
      { value: 'M', label: 'Armaduras médias' },
      { value: 'P', label: 'Armaduras pesadas' },
    ]);
  });

  it('na técnica, grupo de armas e de armaduras dividem a linha', () => {
    const larg = (col) => MAP.tecnicas.campos.find((c) => c.col === col).largura;
    expect([larg('grupo_armas'), larg('grupo_armaduras')]).toEqual(['meia', 'meia']);
  });

  it('no item, a descrição é o último campo', () => {
    expect(MAP.itens.campos.at(-1).col).toBe('descricao');
  });
});

describe('opcoesNormalizadas — sigla no banco, palavra na tela', () => {
  /* O descritor sempre gravou O PRÓPRIO RÓTULO no banco, porque `opcoes` era
     uma lista de strings e o editor mapeava `{ value: o, label: o }`. Isso
     impede mostrar "Sólido" e gravar "S".

     A lista passa a aceitar as duas formas: string (valor = rótulo, como
     sempre) e { value, label }. Normalizar num lugar só evita que cada
     consumidor tenha que saber disso. */
  let opcoesNormalizadas;
  beforeAll(() => {
    opcoesNormalizadas = window.opcoesNormalizadas;
    expect(opcoesNormalizadas).toBeTypeOf('function');
  });

  it('string vira value e label iguais — a forma antiga não muda', () => {
    expect(opcoesNormalizadas({ opcoes: ['Sim', 'Não'] }))
      .toEqual([{ value: 'Sim', label: 'Sim' }, { value: 'Não', label: 'Não' }]);
  });

  it('objeto passa direto', () => {
    expect(opcoesNormalizadas({ opcoes: [{ value: 'S', label: 'Sólido' }] }))
      .toEqual([{ value: 'S', label: 'Sólido' }]);
  });

  it('lista mista funciona', () => {
    expect(opcoesNormalizadas({ opcoes: ['Livre', { value: 'L', label: 'Leve' }] }))
      .toEqual([{ value: 'Livre', label: 'Livre' }, { value: 'L', label: 'Leve' }]);
  });

  it('campo sem opções devolve lista vazia, sem lançar', () => {
    expect(opcoesNormalizadas({})).toEqual([]);
    expect(opcoesNormalizadas(null)).toEqual([]);
  });
});

describe('itens — os campos que mudaram em 11/09/2026', () => {
  const campoDe = (col) => MAP.itens.campos.find((c) => c.col === col);

  /* Até 30/10/2026 era somenteLeitura (coluna GERADA a partir de `magia`).
     "a escolha do item ser mágico deve ser de quem o criou" (usuário): a
     coluna virou comum (scripts/sql/magico-escolha-de-quem-cria-2026-10-30.sql)
     e o campo, um Sim/Não que grava true/false. */
  // 01/01/2027 — 'O campo "mágico" não precisa existir, uma vez que temos o campo "origem"'.
  it('magico não é mais campo: sai da origem Mágico ou da magia que o item carrega', () => {
    expect(campoDe('magico')).toBeUndefined();
    const eh = window.catalogoEhMagico;
    expect(eh({ origem: 'Mágico' })).toBe(true);
    expect(eh({ origem: 'Comum', magia: 'Acalanto' })).toBe(true);
    expect(eh({ origem: 'Alquímico', magia: 'Névoa Cáustica' })).toBe(true);
    expect(eh({ origem: 'Raro', magia: '' })).toBe(false);
    expect(eh({ origem: 'Comum' })).toBe(false);
    expect(eh(null)).toBe(false);
  });

  it('tipo mostra Sólido/Líquido e grava S/L', () => {
    const campo = campoDe('tipo');
    expect(campo.tipo).toBe('opcoes');
    expect(window.opcoesNormalizadas(campo))
      .toEqual([{ value: 'S', label: 'Sólido' }, { value: 'L', label: 'Líquido' }]);
  });

  it('tipo_armadura mostra Leve/Médio/Pesado e grava L/M/P', () => {
    const campo = campoDe('tipo_armadura');
    expect(campo.tipo).toBe('opcoes');
    expect(window.opcoesNormalizadas(campo).map((o) => o.value)).toEqual(['L', 'M', 'P']);
    expect(window.opcoesNormalizadas(campo).map((o) => o.label))
      .toEqual(['Leve', 'Médio', 'Pesado']);
  });

  it('origem é dropdown com os valores do banco (Alquímico desde 28/09/2026)', () => {
    const campo = campoDe('origem');
    expect(campo.tipo).toBe('opcoes');
    expect(window.opcoesNormalizadas(campo).map((o) => o.value))
      .toEqual(['Comum', 'Raro', 'Mágico', 'Alquímico']);
  });
});

describe('descritorDe', () => {
  it('devolve o descritor da tabela', () => {
    expect(descritorDe('tecnicas').tabela).toBe('tecnicas');
  });

  it('devolve null pra tabela desconhecida, sem lançar', () => {
    expect(descritorDe('inexistente')).toBeNull();
    expect(descritorDe(null)).toBeNull();
    expect(descritorDe(undefined)).toBeNull();
  });
});

/* "'estágio' fica inline com 'nome', 'tipo', etc." (usuário, 14/09/2026):
   na grade de 4 colunas, a primeira linha é Nome · Tipo · Subtipo · Estágio. */
describe('criaturas — ordem e equipamento', () => {
  // Nome · Subtipo · Estágio · Montaria · Peso · Altura na mesma linha, Tipo
  // (botões) logo depois — 25/09/2026. Os quatro últimos da linha são curtos.
  it('a primeira linha é nome, subtipo, estágio, montaria, peso e altura; depois o tipo', () => {
    expect(MAP.criaturas.campos.slice(0, 7).map((c) => c.col))
      .toEqual(['nome', 'subtipo', 'estagio', 'montaria', 'peso', 'altura', 'tipo']);
    expect(MAP.criaturas.campos.filter((c) => c.largura === 'curta').map((c) => c.col))
      .toEqual(['estagio', 'montaria', 'peso', 'altura']);
  });
  it('tem o campo de equipamento, antes dos calculados', () => {
    const cols = MAP.criaturas.campos.map((c) => c.col);
    expect(MAP.criaturas.campos.find((c) => c.col === 'equipamento').tipo).toBe('equipamento');
    expect(cols.indexOf('equipamento')).toBeLessThan(cols.indexOf('ataque'));
  });
  it('RF e RM não vão para o banco', () => {
    for (const col of ['resistencia_fisica', 'resistencia_magica']) {
      expect(MAP.criaturas.campos.find((c) => c.col === col).semColuna, col).toBe(true);
    }
  });
});

/* As CHECK de `itens` no banco (leitura de 14/09/2026). Campo que o banco
   restringe tem que ser lista com EXATAMENTE esses valores — texto livre
   deixava o admin digitar algo que o insert recusava. */
describe('itens — campos que o banco restringe', () => {
  const valores = (col) => window.opcoesNormalizadas(MAP.itens.campos.find((c) => c.col === col)).map((o) => o.value).sort();
  it('categoria_equip = itens_categoria_equip_chk', () => {
    expect(valores('categoria_equip')).toEqual(['arma', 'armadura', 'escudo']);
  });
  /* slot_equip é o único campo em que a lista da tela é MENOR que a CHECK, e
     de propósito (29/10/2026). A `itens_slot_equip_chk` aceita 25 valores: as
     17 regiões da proposta de 26/10 mais os 8 nomes antigos (`maos`, `bracos`,
     `pernas`, `pes`, `ombros`, `orelhas`, `dedos`, `corpo`), que ficaram para
     as instâncias já gravadas validarem. A CHECK diz o que o banco TOLERA; o
     dropdown diz o que se deve escrever — oferecer os velhos fazia um item
     editado voltar ao vocabulário que a migração removeu. Valor antigo que
     ainda esteja no banco aparece pelo recuo "(fora da lista)" do editor. */
  it('slot_equip = o lado canônico da itens_slot_equip_chk (as 17 regiões)', () => {
    expect(valores('slot_equip')).toEqual(['alforje', 'braco', 'cabeca', 'canela', 'cintura',
      'costas', 'dedo', 'dorso', 'mao', 'orelha', 'pe', 'peito', 'perna', 'pescoco',
      'luva', 'rosto', 'ombro'].sort());
  });

  it('e nenhum nome do vocabulário antigo volta à tela', () => {
    const oferecidos = valores('slot_equip');
    for (const velho of ['maos', 'bracos', 'pernas', 'pes', 'ombros', 'orelhas', 'dedos', 'corpo']) {
      expect(oferecidos, velho).not.toContain(velho);
    }
  });

  /* A lista da tela é exatamente as regiões que o 01-core conhece: é de lá que
     saem as casas, os rótulos e as bases do item. Duas listas divergentes
     dariam um slot que o editor grava e a ficha não sabe desenhar. */
  it('e bate, uma a uma, com as REGIOES_EQUIP do 01-core', () => {
    expect(valores('slot_equip')).toEqual(Object.keys(window.REGIOES_EQUIP).sort());
  });
  it('icone passa pelo normalizador, e todo valor válido casa a itens_icone_formato_chk', () => {
    // 01/01/2027 — 'Remova o campo "ícone" dos itens, não usamos mais isso': o campo saiu do editor; o normalizador segue para quem o chama.
    expect(MAP.itens.campos.find((c) => c.col === 'icone')).toBeUndefined();
    const chk = /^ti-[a-z0-9-]+$/;
    for (const t of ['ti-paw', 'ti ti-paw', '<i class="ti ti-file-star"></i>', 'Paw Print', 'Garra Ácida']) {
      const r = window.normalizarIcone(t);
      expect(r.valido, t).toBe(true);
      expect(chk.test(r.valor), t).toBe(true);
    }
    expect(window.normalizarIcone('')).toEqual({ valor: null, valido: true });
    expect(window.normalizarIcone('garras!').valido).toBe(false);
  });
});

/* "Nas habilidades, [...] remova o input de 'nível inicial'." (usuário, 14/09/2026) */
describe('habilidades — sem nível inicial no formulário', () => {
  it('o descritor não declara nivel_inicial (o banco tem default 0)', () => {
    expect(MAP.habilidades.campos.map((c) => c.col)).not.toContain('nivel_inicial');
  });

  // "Ainda há um campo escrito 'restrição' no modal de editar habilidades." (14/09/2026)
  it('nem restricao', () => {
    expect(MAP.habilidades.campos.map((c) => c.col)).not.toContain('restricao');
  });
});

/* Editor de magias (26/09/2026): Tipo, Evocação, Alcance, Duração e Custo
   viram dropdown com as listas do usuário; Dano ao lado de Custo; Itens
   necessários logo abaixo de Permissão. */
describe('magias: dropdowns e ordem do editor', () => {
  const campo = (col) => descritorDe('magias').campos.find((c) => c.col === col);
  const valores = (col) => campo(col).opcoes.map((o) => (typeof o === 'object' ? o.value : o));
  it('as cinco listas fechadas', () => {
    expect(valores('tipo')).toEqual(['Básica', 'Perdida', 'Ancestral']);
    expect(valores('evocacao')).toEqual(['Instantânea', '1 rodada', '2 rodadas', '3 rodadas', '4 rodadas', '5 rodadas', '10 rodadas', '15 rodadas', '30 rodadas', 'Ritual']);
    expect(valores('alcance')).toEqual(['Pessoal', 'Toque', '2 metros', '5 metros', '10 metros', '15 metros', '20 metros', '50 metros', '100 metros', '1 quilômetro']);
    expect(valores('duracao')).toEqual(['Variável', 'Instantânea', '1 rodada', '2 rodadas', '3 rodadas', '4 rodadas', '5 rodadas', '10 rodadas', '15 rodadas', '30 rodadas']);
    expect(valores('custo')).toEqual(['1', '2', '3', '4']);
    ['tipo', 'evocacao', 'alcance', 'duracao', 'custo'].forEach((c) => expect(campo(c).tipo).toBe('opcoes'));
  });
  /* Dano saiu do editor em 29/09/2026 ("Eu quero que você remova este campo"):
     o dano da magia vem do texto de cada nível. */
  // Sem Permissão desde 22/10/2026: os itens vêm logo depois do Custo.
  it('sem Dano nem Permissão; Itens necessários depois do Custo', () => {
    const ordem = descritorDe('magias').campos.map((c) => c.col);
    expect(ordem).not.toContain('dano');
    expect(ordem).not.toContain('permissao');
    expect(ordem.indexOf('itens_necessarios')).toBe(ordem.indexOf('custo') + 1);
  });
});

describe('habilidades: vantagem e desvantagem por Raça e Reino', () => {
  /* SEM AS FORMAS (26/10/2026): Vampiro e Lobisomem estão em GAME_DATA.racas
     para a ficha saber calculá-los, mas vantagem "para Vampiro" não é vantagem
     de raça — é de estado. A conta é contra `racasJogaveis`, que é o mesmo
     filtro do wizard de personagem. */
  it('multisseleção com as raças JOGÁVEIS e os reinos do GAME_DATA', () => {
    const jogaveis = window.racasJogaveis
      ? window.racasJogaveis() : Object.keys(window.GAME_DATA.racas);
    ['vantagem', 'desvantagem'].forEach((col) => {
      const c = descritorDe('habilidades').campos.find((x) => x.col === col);
      expect(c.tipo).toBe('multiopcoes');
      expect(c.opcoes).toContain('Anão');
      expect(c.opcoes).toContain('Porto Livre');
      expect(c.opcoes).not.toContain('Vampiro');
      expect(c.opcoes).not.toContain('Lobisomem');
      expect(c.opcoes.length).toBe(jogaveis.length + window.GAME_DATA.reinos.length);
    });
  });
});

describe('itens: Técnica do pergaminho (22/10/2026)', () => {
  it('dropdown com as técnicas, só nos Consumíveis', () => {
    const c = descritorDe('itens').campos.find((x) => x.col === 'tecnica');
    expect(c, 'campo tecnica').toBeTruthy();
    expect(c.tipo).toBe('opcoes');
    expect(c.fonte).toBe('tecnicas');
    expect(c.grupos).toEqual(['Consumíveis']);
    expect(window.ADMIN_COPY.pt.campoTecnica).toBe('Técnica');
  });
});

describe('técnicas: Tipo no lugar da Permissão (22/10/2026)', () => {
  it('sem permissão; tipo Básica ou Especializada', () => {
    const campos = descritorDe('tecnicas').campos;
    expect(campos.map((c) => c.col)).not.toContain('permissao');
    const t = campos.find((c) => c.col === 'tipo');
    expect(t.tipo).toBe('opcoes');
    expect(t.opcoes).toEqual(['Básica', 'Especializada']);
  });
});
