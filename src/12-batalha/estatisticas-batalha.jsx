/* ============================================================
   estatisticas-batalha.jsx — o placar da batalha, ao encerrar
   ============================================================
   29/11/2026, usuário: "Vamos fazer as estatísticas, eu quero as informações
   principais, quem provocou mais dano, quem sofreu mais, etc. Quero um gráfico
   estatístico de batalha. Quero sugestão de ganho de experiência por esforço.
   Lembrando que esforço não quer dizer necessariamente matar ou causar dano,
   mas participação em batalha, curar um amigo, etc."

   Tudo sai do LOG da batalha (o mesmo que a revelação e as notificações
   leem), no momento de encerrar — depois disso a linha da batalha é apagada.
   As estatísticas vão para a mesa (mesa_log, meta.estatisticas): o Mestre vê
   a janela na hora; qualquer um a reabre pela notificação ("Ver estatísticas").

   estatisticasDaBatalha(log, participantes, { rodadas }) é pura.
   ============================================================ */

/* ── O ESFORÇO ──────────────────────────────────────────────────────────────
   Pontos por coisa feita, todos na mesma moeda (energia ≈ ponto):
     dano causado        1 por ponto de EF/EH tirado do outro lado
     cura dada           1,5 por ponto devolvido — curar vale mais que bater
     apoio lançado       6 por bênção/maldição (Velocidade, Aura Divina…)
     ação tomada         3 por ação — estar na luta conta
     dano sofrido        0,5 por ponto — segurar a linha também é esforço
     técnica testada     3 por teste
   A XP sugerida reparte um TOTAL entre os personagens: 30% por igual entre
   quem agiu (participar já vale) e 70% pela fatia de esforço. O total padrão
   é a soma dos estágios dos inimigos que caíram (ou metade dos que lutaram,
   se ninguém caiu); o Mestre muda o total na janela. */
const ESFORCO_PESOS = { dano: 1, cura: 1.5, apoio: 6, acao: 3, sofrido: 0.5, tecnica: 3 };
const XP_FATIA_IGUAL = 0.3;

function _chaveDe(p) { return p && (p.inst_id || (p.tipo + ':' + p.ref_id)); }

function estatisticasDaBatalha(log, participantes, opcoes) {
  const entradas = Array.isArray(log) ? log : [];
  /* QUEM SAIU DO CAMPO TAMBÉM CONTA (29/11/2026, usuário: "Criaturas que entram
     depois da batalha começar, ou são evocadas, não estão aparecendo nas
     estatísticas"). O enviado que cai volta ao seu plano e sai da lista; o
     morto retirado pelo Mestre também. O log ainda os tem: quem agiu ou
     apanhou e não está na lista entra pelo que o log diz dele. O lado é o
     contrário de quem ele atacou (ou de quem o atacou); sem pista, pelo tipo. */
  const lista = (Array.isArray(participantes) ? participantes : []).filter(Boolean).slice();
  const temNaLista = (inst, tipo, ref, nome) => lista.some((p) => (inst ? p.inst_id === inst
    : (p.tipo === tipo && String(p.ref_id) === String(ref) && (!nome || p.nome === nome))));
  const doLog = new Map();
  const anotar = (inst, tipo, ref, nome) => {
    if (!nome && !inst) return;
    if (temNaLista(inst, tipo, ref, nome)) return;
    const k = inst || (tipo + ':' + ref + ':' + nome);
    if (!doLog.has(k)) doLog.set(k, { inst_id: inst || k, tipo: tipo || 'criatura', ref_id: ref, nome: nome || '—', status: 'fora', _doLog: true });
  };
  entradas.forEach((e) => {
    if (!e) return;
    anotar(e.autor_inst_id, e.autor_tipo, e.autor_ref_id, e.autor_nome);
    anotar(e.alvo_inst_id, e.alvo_tipo, e.alvo_ref_id, e.alvo_nome);
  });
  const ladoDe = (p) => (p.lado === 'aliados' || p.lado === 'inimigos') ? p.lado
    : (p.tipo === 'pj' || p.dono_pj != null ? 'aliados' : 'inimigos');
  doLog.forEach((novo) => {
    const ehEle = (inst, nome) => (inst ? inst === novo.inst_id : nome === novo.nome);
    let lado = null;
    for (const e of entradas) {
      if (!e || (e.acao !== 'arma' && e.acao !== 'magia')) continue;
      const outroInst = ehEle(e.autor_inst_id, e.autor_nome) ? e.alvo_inst_id
        : ehEle(e.alvo_inst_id, e.alvo_nome) ? e.autor_inst_id : null;
      const outro = outroInst && lista.find((p) => p.inst_id === outroInst);
      if (outro) { lado = ladoDe(outro) === 'aliados' ? 'inimigos' : 'aliados'; break; }
    }
    lista.push({ ...novo, lado: lado || ladoDe(novo) });
  });
  const porChave = new Map();
  lista.forEach((p) => {
    porChave.set(_chaveDe(p), {
      chave: _chaveDe(p), nome: p.nome || '—', tipo: p.tipo, ref_id: p.ref_id,
      lado: (p.lado === 'aliados' || p.lado === 'inimigos') ? p.lado
        : (p.tipo === 'pj' || p.dono_pj != null ? 'aliados' : 'inimigos'),
      estagio: Number(p.estagio) || 0, status: p.status || 'ativo',
      dano_causado: 0, dano_sofrido: 0, cura_dada: 0, cura_recebida: 0,
      acoes: 0, ataques: 0, acertos: 0, criticos: 0, falhas_criticas: 0,
      magias: 0, apoios: 0, tecnicas: 0, itens: 0,
    });
  });
  // Quem é quem numa entrada: por instância; nas antigas, por tipo + ref_id (+ nome).
  const achar = (inst, tipo, ref, nome) => {
    if (inst && porChave.has(inst)) return porChave.get(inst);
    const c = lista.find((p) => (inst ? p.inst_id === inst
      : (p.tipo === tipo && String(p.ref_id) === String(ref) && (!nome || p.nome === nome))));
    return c ? porChave.get(_chaveDe(c)) : null;
  };
  let rodadas = Number(opcoes && opcoes.rodadas) || 0;
  entradas.forEach((e) => {
    if (!e || !e.acao) return;
    if (Number(e.rodada) > rodadas) rodadas = Number(e.rodada);
    const autor = achar(e.autor_inst_id, e.autor_tipo, e.autor_ref_id, e.autor_nome);
    const alvo = achar(e.alvo_inst_id, e.alvo_tipo, e.alvo_ref_id, e.alvo_nome);
    if (e.acao === 'sistema') return;
    if (autor && e.acao !== 'perdeu') autor.acoes += 1;
    if (e.acao === 'arma' || e.acao === 'magia') {
      if (e.fase_evocacao === 'iniciou') { if (autor) autor.magias += 1; return; }
      if (autor) {
        autor.ataques += 1;
        if (e.acao === 'magia') autor.magias += 1;
        if (e.resultado === 'FC') autor.falhas_criticas += 1;
        if (e.critico) autor.criticos += 1;
      }
      if (e.resultado === 'FC') {
        const self = Number(e.dano_self) || 0;
        if (autor && self > 0) autor.dano_sofrido += self;
        return;
      }
      // O que cada alvo perdeu de fato (fx_alvos); sem o detalhe, o dano do log.
      const det = e.fx_alvos && typeof e.fx_alvos === 'object' ? e.fx_alvos : null;
      let total = 0;
      if (det) {
        Object.entries(det).forEach(([ch, d]) => {
          const perdeu = (Number(d && d.eh) || 0) + (Number(d && d.ef) || 0);
          if (perdeu <= 0) return;
          total += perdeu;
          const quem = porChave.get(ch) || achar(ch);
          if (quem) quem.dano_sofrido += perdeu;
        });
      } else {
        total = Number(e.dano) || 0;
        if (alvo && total > 0) alvo.dano_sofrido += total;
      }
      if (autor && total > 0) { autor.dano_causado += total; autor.acertos += 1; }
      return;
    }
    if (e.acao === 'apoio') {
      if (e.fase_evocacao === 'iniciou' || e.fase_evocacao === 'pendente') { if (autor) autor.magias += 1; return; }
      if (autor) { autor.apoios += 1; autor.magias += 1; }
      const cura = Number(e.cura_total) || 0;
      if (cura > 0) {
        if (autor) autor.cura_dada += cura;
        if (alvo) alvo.cura_recebida += cura;
      }
      return;
    }
    if (e.acao === 'teste') { if (autor && e.tipo_teste !== 'resistencia') autor.tecnicas += 1; return; }
    if (e.acao === 'item') { if (autor) autor.itens += 1; }
  });

  const combatentes = [...porChave.values()];
  combatentes.forEach((c) => {
    const P = ESFORCO_PESOS;
    c.esforco = Math.round(c.dano_causado * P.dano + c.cura_dada * P.cura + c.apoios * P.apoio
      + c.acoes * P.acao + c.dano_sofrido * P.sofrido + c.tecnicas * P.tecnica);
  });
  const maior = (campo, lado) => {
    const pool = combatentes.filter((c) => (!lado || c.lado === lado) && c[campo] > 0);
    if (!pool.length) return null;
    const top = pool.reduce((a, b) => (b[campo] > a[campo] ? b : a));
    return { nome: top.nome, valor: top[campo], chave: top.chave };
  };
  const caiu = (c) => c.status === 'morto' || c.status === 'desmaiado' || c.status === 'desistiu' || c.status === 'fugiu' || c.status === 'fora';   // 'fora': saiu do campo (retirado ou partiu)
  const inimigos = combatentes.filter((c) => c.lado === 'inimigos');
  const aliados = combatentes.filter((c) => c.lado === 'aliados');
  const resultado = inimigos.length && inimigos.every(caiu) ? 'vitoria'
    : aliados.length && aliados.every(caiu) ? 'derrota' : 'aberto';
  const caidosInimigos = inimigos.filter(caiu);
  const xpTotalPadrao = caidosInimigos.length
    ? caidosInimigos.reduce((s, c) => s + (c.estagio || 1), 0)
    : Math.ceil(inimigos.reduce((s, c) => s + (c.estagio || 1), 0) / 2);
  return {
    rodadas,
    resultado,
    combatentes,
    destaques: {
      mais_dano: maior('dano_causado'),
      mais_sofreu: maior('dano_sofrido'),
      mais_curou: maior('cura_dada'),
      mais_acoes: maior('acoes'),
      mais_criticos: maior('criticos'),
      mais_esforco: maior('esforco', 'aliados'),
    },
    xp_total_padrao: Math.max(0, xpTotalPadrao),
  };
}

/* A XP sugerida dos PERSONAGENS para um total: fatia igual entre quem agiu e
   o resto pela parte do esforço. Arredonda e devolve o que sobrou ao maior. */
function xpSugerida(estat, total) {
  const pjs = ((estat && estat.combatentes) || []).filter((c) => c.tipo === 'pj');
  const t = Math.max(0, Math.floor(Number(total) || 0));
  if (!pjs.length || !t) return pjs.map((c) => ({ chave: c.chave, nome: c.nome, esforco: c.esforco, xp: 0 }));
  const ativos = pjs.filter((c) => c.acoes > 0);
  const somaEsf = pjs.reduce((s, c) => s + (c.esforco || 0), 0);
  const igual = ativos.length ? (t * XP_FATIA_IGUAL) / ativos.length : 0;
  const porEsf = ativos.length ? t * (1 - XP_FATIA_IGUAL) : t;
  const linhas = pjs.map((c) => ({
    chave: c.chave, nome: c.nome, esforco: c.esforco,
    xp: (c.acoes > 0 ? igual : 0) + (somaEsf > 0 ? porEsf * ((c.esforco || 0) / somaEsf) : (ativos.length ? 0 : t / pjs.length)),
  }));
  const arred = linhas.map((l) => ({ ...l, xp: Math.floor(l.xp) }));
  const sobra = t - arred.reduce((s, l) => s + l.xp, 0);
  if (sobra > 0 && arred.length) {
    const iMax = arred.reduce((im, l, i, arr) => (l.esforco > arr[im].esforco ? i : im), 0);
    arred[iMax] = { ...arred[iMax], xp: arred[iMax].xp + sobra };
  }
  return arred;
}

/* O resumo de uma linha para o card da mesa. */
function textoResumoDaBatalha(estat, en) {
  if (!estat) return '';
  const d = estat.destaques || {};
  const partes = [];
  const fim = estat.resultado === 'vitoria' ? (en ? 'Victory' : 'Vitória')
    : estat.resultado === 'derrota' ? (en ? 'Defeat' : 'Derrota') : (en ? 'Battle over' : 'Batalha encerrada');
  partes.push(`${fim} ${en ? 'in' : 'em'} ${estat.rodadas} ${en ? (estat.rodadas === 1 ? 'round' : 'rounds') : (estat.rodadas === 1 ? 'rodada' : 'rodadas')}.`);
  if (d.mais_dano) partes.push(`${en ? 'Most damage' : 'Mais dano'}: ${d.mais_dano.nome} (${d.mais_dano.valor}).`);
  if (d.mais_curou) partes.push(`${en ? 'Most healing' : 'Mais cura'}: ${d.mais_curou.nome} (${d.mais_curou.valor}).`);
  return partes.join(' ');
}

/* ── A JANELA ────────────────────────────────────────────────────────────── */
function EstBarras({ titulo, cor, linhas, campo }) {
  const max = Math.max(1, ...linhas.map((c) => c[campo] || 0));
  return (
    <section className="est-grafico" aria-label={titulo}>
      <h4 className="mn-rotulo">{titulo}</h4>
      <ul className="est-barras">
        {linhas.map((c) => {
          const v = c[campo] || 0;
          return (
            <li key={c.chave} className="est-barra">
              <span className="est-barra-nome">{c.nome}</span>
              <span className="est-barra-trilho">
                {v > 0 && <i style={{ width: Math.max(2, (v / max) * 100) + '%', background: cor }} />}
              </span>
              <span className="est-barra-valor">{v}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* A XP SUGERIDA É DO MESTRE (01/12/2026, usuário: "Não mostre 'Experiência
   sugerida' para o jogador, nunca. Nem fora da arena."). Sem `ehMestre`, a
   seção não monta — o padrão é escondido. */
function EstatisticasBatalhaModal({ estat, lang = 'pt', onClose, ehMestre = false }) {
  const en = lang === 'en';
  const [total, setTotal] = React.useState(estat ? estat.xp_total_padrao : 0);
  const Janela = (typeof ModalShell !== 'undefined' ? ModalShell : null) || window.ModalShell;
  if (!estat || !Janela) return null;
  const d = estat.destaques || {};
  // Aliados primeiro, depois inimigos; dentro de cada lado, pelo esforço.
  const linhas = [...estat.combatentes].sort((a, b) => (a.lado === b.lado ? b.esforco - a.esforco : (a.lado === 'aliados' ? -1 : 1)));
  const xp = xpSugerida(estat, total);
  const celula = (rotulo, item) => (
    <div className="mn-celula est-destaque">
      <span className="mn-rotulo">{rotulo}</span>
      <b>{item ? item.nome : '—'}</b>
      {item && <small>{item.valor}</small>}
    </div>
  );
  const fim = estat.resultado === 'vitoria' ? (en ? 'Victory' : 'Vitória')
    : estat.resultado === 'derrota' ? (en ? 'Defeat' : 'Derrota') : (en ? 'Battle over' : 'Batalha encerrada');
  return ReactDOM.createPortal(
    <Janela title={<><i className="ti ti-chart-bar det-title-ic" aria-hidden="true" /> {en ? 'Battle statistics' : 'Estatísticas da batalha'}</>}
      lang={lang} size="lg" extraClass="modal-estatisticas" onClose={onClose}>
      <div className="est-corpo">
        <p className="est-resultado">{fim} · {estat.rodadas} {en ? 'rounds' : (estat.rodadas === 1 ? 'rodada' : 'rodadas')} · {estat.combatentes.length} {en ? 'fighters' : 'combatentes'}</p>
        <div className="mn-passe est-destaques">
          {celula(en ? 'Most damage dealt' : 'Mais dano causado', d.mais_dano)}
          {celula(en ? 'Most damage taken' : 'Mais dano sofrido', d.mais_sofreu)}
          {celula(en ? 'Most healing' : 'Mais curou', d.mais_curou)}
          {celula(en ? 'Most actions' : 'Mais ações', d.mais_acoes)}
          {celula(en ? 'Most criticals' : 'Mais críticos', d.mais_criticos)}
          {celula(en ? 'Greatest effort' : 'Maior esforço', d.mais_esforco)}
        </div>

        <div className="est-graficos">
          <EstBarras titulo={en ? 'Damage dealt' : 'Dano causado'} cor="var(--vivo)" linhas={linhas} campo="dano_causado" />
          <EstBarras titulo={en ? 'Damage taken' : 'Dano sofrido'} cor="var(--alerta)" linhas={linhas} campo="dano_sofrido" />
          <EstBarras titulo={en ? 'Healing given' : 'Cura dada'} cor="#3FBF72" linhas={linhas} campo="cura_dada" />
        </div>

        <section className="est-tabela-sec">
          <h4 className="mn-rotulo">{en ? 'By fighter' : 'Por combatente'}</h4>
          <div className="est-tabela-rolagem">
            <table className="est-tabela">
              <thead><tr>
                <th>{en ? 'Fighter' : 'Combatente'}</th>
                <th>{en ? 'Actions' : 'Ações'}</th>
                <th>{en ? 'Hits' : 'Acertos'}</th>
                <th>{en ? 'Crits' : 'Críticos'}</th>
                <th>{en ? 'Fumbles' : 'Falhas críticas'}</th>
                <th>{en ? 'Spells' : 'Magias'}</th>
                <th>{en ? 'Effort' : 'Esforço'}</th>
              </tr></thead>
              <tbody>
                {linhas.map((c) => (
                  <tr key={c.chave} className={c.lado === 'inimigos' ? 'is-inimigo' : ''}>
                    <td>{c.nome}</td>
                    <td>{c.acoes}</td>
                    <td>{c.acertos}<span className="est-de">/{c.ataques}</span></td>
                    <td>{c.criticos}</td>
                    <td>{c.falhas_criticas}</td>
                    <td>{c.magias}</td>
                    <td>{c.esforco}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Treino não sugere experiência (27/12/2026): estat.treino vem do fim da batalha. */}
        {ehMestre && !estat.treino && <section className="est-xp">
          <div className="est-xp-cab">
            <h4 className="mn-rotulo">{en ? 'Suggested experience' : 'Experiência sugerida'}</h4>
            <label className="est-xp-total">
              <span>{en ? 'Total' : 'Total'}</span>
              <input type="number" min={0} className="diario-input" value={total}
                onChange={(e) => setTotal(Math.max(0, Math.floor(Number(e.target.value) || 0)))} />
            </label>
          </div>
          <dl className="mn-janela-quadro">
            {xp.map((l) => (
              <div key={l.chave} className="mn-janela-linha">
                <dt>{l.nome} <small>{en ? 'effort' : 'esforço'} {l.esforco}</small></dt>
                <dd>{l.xp}</dd>
              </div>
            ))}
          </dl>
          <p className="est-nota">
            {en
              ? 'Effort counts damage dealt, healing (worth more), support spells, every action taken and damage endured. 30% of the total is split evenly among those who acted; 70% by share of effort. The default total is the sum of the stages of the fallen enemies.'
              : 'O esforço soma dano causado, cura (vale mais), magias de apoio, cada ação tomada e o dano aguentado. 30% do total vai por igual para quem agiu; 70% pela parte de esforço. O total padrão é a soma dos estágios dos inimigos que caíram.'}
          </p>
        </section>}
      </div>
    </Janela>,
    (document.querySelector('#root .menestrel-ui.mc-root') || document.querySelector('#root .menestrel-ui')) || document.body,
  );
}

/* O anfitrião: montado uma vez no shell, abre a janela quando alguém pede
   (o fim da batalha do Mestre, ou "Ver estatísticas" numa notificação). */
function EstatisticasBatalhaHost({ lang = 'pt', ehMestre = false }) {
  const [estat, setEstat] = React.useState(null);
  React.useEffect(() => {
    const abrir = (ev) => { if (ev && ev.detail) setEstat(ev.detail); };
    window.addEventListener('menestrel:estatisticas-batalha', abrir);
    return () => window.removeEventListener('menestrel:estatisticas-batalha', abrir);
  }, []);
  if (!estat) return null;
  return <EstatisticasBatalhaModal key={estat.gerado_em || 'est'} estat={estat} lang={lang} ehMestre={ehMestre} onClose={() => setEstat(null)} />;
}
function abrirEstatisticasBatalha(estat) {
  if (estat) window.dispatchEvent(new CustomEvent('menestrel:estatisticas-batalha', { detail: estat }));
}

Object.assign(window, {
  estatisticasDaBatalha, xpSugerida, textoResumoDaBatalha, ESFORCO_PESOS,
  EstatisticasBatalhaModal, EstatisticasBatalhaHost, abrirEstatisticasBatalha,
});
