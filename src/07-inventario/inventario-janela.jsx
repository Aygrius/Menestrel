/* eslint-disable react-refresh/only-export-components -- projeto expõe globais via window */
import React from 'react';

/* ============================================================
   inventario-janela.jsx — o Inventário é uma janela (23/12/2026)
   ============================================================
   "A página 'inventário' vai ser a partir de agora um modal. Atualmente
    devido a possibilidade de vários tamanhos de tela, ela fica
    inconsistente. Então teremos tamanhos de modal padrão para navegação,
    tablet e celular." (usuário) — dos três modelos, o 2, "Em uso e
    guardados", com as casas por recipiente.

   Três tamanhos, e só três (index.css, .modal-inventario):
     computador  1320 × 860 (era 972 × 640: "ficou muito pequena", 23/12/2026)
     tablet      720 × 860   (até 1011px)
     celular     a tela toda (até 768px)

   EM USO, à esquerda: tudo que está no corpo, em linhas com a pintura.
   GUARDADOS, à direita: cada recipiente com o seu nome, as casas do porte
   dele e o que há dentro. Desde 03/12/2026 nenhum item fica solto, então a
   grade única de 70 casas mostrava a mochila e 69 vazias.
   Animais, Imóveis, Transportes e Instrumentos viram abas, e a aba só
   existe quando há algo nela. No celular tudo é linha (09/12/2026) e o Em
   uso é a primeira aba.

   Esta peça só desenha. Os dados, as regras e as janelas do item seguem no
   InventarioList (inventario.jsx), que a monta com a prop `janela`.
   ============================================================ */

// Da cabeça aos pés, com as mãos na frente: arma e escudo são o que mais se procura.
const ORDEM_DO_CORPO = ['mao', 'cabeca', 'rosto', 'orelha', 'pescoco', 'ombro', 'costas', 'dorso', 'peito',
  'braco', 'pulso', 'dedo', 'cintura', 'perna', 'canela', 'pe', 'alforje', 'saque'];

const estaEmUso = (it) => !!(it && (it.equipado || it.slot || it.vestido || it.montado));

/* Separa a mochila no que a janela mostra. Pura.
   emUso       no corpo (o animal montado fica na aba dele)
   recipientes [{ inst, filhos, casas }] — em uso primeiro; o que mora nos
               blocos (a Casa, que também guarda coisas) fica no bloco
   soltos      fora de recipiente e fora de uso (dado de antes de 03/12/2026)
   blocos      [{ chave, pt, en, itens }], só os que têm item */
function separarInventario(itens, catalogoBySlug) {
  const cats = catalogoBySlug || {};
  const lista = (Array.isArray(itens) ? itens : []).filter(Boolean);
  const bloco = (it) => window.blocoDoGrupo((cats[it.slug] || {}).grupo);
  const fora = lista.filter((it) => !it.containerId);
  const regiao = (it) => {
    const r = String(window.vesteSlotDe(it.vesteSlot || String(it.slot || '').replace(/_[de]$/, '')) || '');
    const i = ORDEM_DO_CORPO.indexOf(r);
    return i < 0 ? ORDEM_DO_CORPO.length : i;
  };
  const casa = (it) => (Number.isInteger(it.casa) ? it.casa : 1e9);
  const emUso = fora.filter((it) => estaEmUso(it) && !(it.montado || bloco(it) === 'animais'))
    .sort((a, b) => regiao(a) - regiao(b) || casa(a) - casa(b));
  const noCorpo = new Set(emUso);
  const recipientes = fora.filter((it) => window.ehContainer(cats[it.slug]) && !bloco(it))
    .sort((a, b) => (noCorpo.has(b) ? 1 : 0) - (noCorpo.has(a) ? 1 : 0) || casa(a) - casa(b))
    .map((inst) => {
      const c = window.capacidadeContainer(inst, lista, cats);
      return { inst, filhos: [...c.filhos].sort((a, b) => casa(a) - casa(b)), casas: Math.max(c.casas, c.usadas) };
    });
  const soltos = fora.filter((it) => !noCorpo.has(it) && !bloco(it) && !window.ehContainer(cats[it.slug]));
  const blocos = (window.INV_BLOCOS || [])
    .map((b) => ({ ...b, itens: fora.filter((it) => bloco(it) === b.chave && !noCorpo.has(it)).sort((x, y) => casa(x) - casa(y)) }))
    .filter((b) => b.itens.length > 0);
  return { emUso, recipientes, soltos, blocos };
}

function nomeNaLinha(it, cat) {
  if (!cat) return it.slug;
  const b = window.bonusDoItem(it);
  return window.nomeComVeneno(window.nomeDaPecaFabricada(it, cat), it) + (b > 0 ? ' +' + b : '');
}

function LinhaDoItem({ it, cat, lang, onAbrir, recebe = false }) {
  const en = lang === 'en';
  const q = window.quantidadeDe(it);
  return (
    <button type="button" className="invj-linha" data-item={it.instanceId}
      data-recipiente-id={recebe ? it.instanceId : undefined} onClick={() => onAbrir(it.instanceId)}>
      <span className="invj-pintura" aria-hidden="true">
        <window.ItemIcone cat={cat} icon={window.invItemIcon(cat)} brilho={window.brilhoDoItem(cat, it)} />
      </span>
      <span className="invj-nome">{nomeNaLinha(it, cat)}</span>
      {window.estaAVenda(it) && (
        <span className="inv-pill inv-pill--venda" role="img" aria-label={en ? 'For sale' : 'À venda'}><i className="ti ti-tag" aria-hidden="true" /></span>
      )}
      {q > 1 && <span className="invj-qtd">×{q}</span>}
    </button>
  );
}

/* O nome do recipiente abre a janela dele (descrição, equipar, guardar…); o
   número é de casas, o limite que o porte dá (3, 6, 9 ou 15). */
function TopoDoRecipiente({ inst, cat, usadas, casas, onAbrir }) {
  return (
    <button type="button" className="invj-topo" data-recipiente-id={inst.instanceId} onClick={() => onAbrir(inst.instanceId)}>
      <span className="invj-topo-nome">{nomeNaLinha(inst, cat)}</span>
      <span className="invj-topo-num">{usadas}/{casas}</span>
    </button>
  );
}

function InventarioJanela({ itens, catalogoBySlug, lang, carga, onAbrir, onMoverCasa, onGuardarEm, longeDe, acoes = null, aviso = null, onClose }) {
  const en = lang === 'en';
  const { ModalShell } = window;
  const celular = window.useEmLinhasNoCelular();
  const [aba, setAba] = React.useState(null);
  const partes = React.useMemo(() => separarInventario(itens, catalogoBySlug), [itens, catalogoBySlug]);
  const { emUso, recipientes, soltos, blocos } = partes;
  const cat = (it) => catalogoBySlug[it.slug];

  const abas = [
    ...(celular ? [{ id: 'uso', rotulo: en ? 'In use' : 'Em uso' }] : []),
    { id: 'guardados', rotulo: en ? 'Stored' : 'Guardados' },
    ...blocos.map((b) => ({ id: b.chave, rotulo: en ? b.en : b.pt })),
  ];
  // A aba some com o último item dela, ou quando a tela muda de tamanho.
  const ativa = abas.some((a) => a.id === aba) ? aba : abas[0].id;
  const bloco = blocos.find((b) => b.chave === ativa);

  const linhas = (lista) => lista.map((it) => (
    <LinhaDoItem key={it.instanceId} it={it} cat={cat(it)} lang={lang} onAbrir={onAbrir} recebe={window.ehContainer(cat(it))} />
  ));
  const casas = (props) => (
    <window.InvItemsTable itens={itens} catalogoBySlug={catalogoBySlug} lang={lang} semFerramentas
      onAbrirDetalhes={onAbrir} onMoverCasa={onMoverCasa} onGuardarEm={onGuardarEm} {...props} />
  );

  const emUsoEl = (
    <section className="invj-uso" aria-label={en ? 'In use' : 'Em uso'}>
      {!celular && (
        <h4 className="invj-rotulo"><span>{en ? 'In use' : 'Em uso'}</span><span>{emUso.length}</span></h4>
      )}
      {emUso.length ? linhas(emUso) : <p className="invj-vazio">{en ? 'Nothing equipped.' : 'Nada equipado.'}</p>}
    </section>
  );
  const guardadosEl = (
    <section className="invj-guardados" aria-label={en ? 'Stored' : 'Guardados'}>
      {recipientes.map(({ inst, filhos, casas: n }) => {
        const longe = longeDe ? longeDe(inst) : null;
        return (
          <div key={inst.instanceId} className="invj-recipiente" data-largura={n <= 3 ? 3 : n <= 6 ? 6 : 9}
            data-recipiente-id={inst.instanceId}>
            <TopoDoRecipiente inst={inst} cat={cat(inst)} usadas={filhos.length} casas={n} onAbrir={onAbrir} />
            {celular ? linhas(filhos)
              : casas({ lugar: inst.instanceId, casasFixas: n, ...(longe ? { onMoverCasa: null, onGuardarEm: null } : {}) })}
          </div>
        );
      })}
      {soltos.length > 0 && (
        <div className="invj-recipiente" data-largura="9">
          <h4 className="invj-rotulo"><span>{en ? 'Loose' : 'Soltos'}</span><span>{soltos.length}</span></h4>
          {celular ? linhas(soltos) : casas({ itens: soltos, casasFixas: soltos.length, onMoverCasa: null })}
        </div>
      )}
      {!recipientes.length && !soltos.length && (
        <p className="invj-vazio">{en ? 'Nothing stored.' : 'Nada guardado.'}</p>
      )}
    </section>
  );
  const blocoEl = bloco && (
    <section className="invj-guardados" aria-label={en ? bloco.en : bloco.pt}>
      <div className="invj-recipiente" data-largura="9">
        {celular ? linhas(bloco.itens)
          : casas({ itens: bloco.itens, casasFixas: Math.max(window.INV_CASAS_BLOCO || 7, bloco.itens.length), onMoverCasa: null, onGuardarEm: null })}
      </div>
    </section>
  );
  const parte = ativa === 'uso' ? emUsoEl : ativa === 'guardados' ? guardadosEl : blocoEl;

  return (
    <ModalShell
      title={<><i className="ti ti-treasure-chest det-title-ic" aria-hidden="true" /> {en ? 'Inventory' : 'Inventário'}</>}
      lang={lang} size="lg" extraClass="modal-inventario is-pronta" onClose={onClose}
      headerExtra={acoes}
      trilho={abas.length > 1
        ? <window.AbasDoFormulario abas={abas} ativa={ativa} onTrocar={setAba} rotulo={en ? 'Inventory' : 'Inventário'} /> : null}
      footerCenter={<div className="fp3-rodape-trilho"><window.PesoNoRodape carga={carga} lang={lang} /></div>}>
      <div className="invj">
        {!celular && emUsoEl}
        {parte}
      </div>
      {aviso}
    </ModalShell>
  );
}

Object.assign(window, { InventarioJanela, separarInventario });
