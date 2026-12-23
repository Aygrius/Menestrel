/* ============================================================
   SHELL — Componentes raiz da aplicação
   ============================================================
   O último arquivo da árvore de extração. Concentra tudo que
   ainda não tinha tema próprio:

   - FantasyDatePicker — campo de data do mundo (abre o calendário
                         do mundo, com dia da semana e feriados).
   - CampoData         — campo de data real ('AAAA-MM-DD'), digitável,
                         com o mesmo quadro de calendário.
   - Icon              — namespace de ícones SVG ornamentais
                         (Skull, Sword, Crown, Flame, ...). É o
                         único símbolo deste arquivo exposto também
                         via `window.Icon` pra consumo retrocompat.
   - AdminEmpty        — estado vazio reutilizável (com ornamento)
   - AdminConsole      — layout principal do console (sidebar com
                         abas + main com a aba ativa). Onde quase
                         todas as features extraídas se encontram.
   - App               — raiz da aplicação. Estado de auth, callbacks
                         OAuth e a bifurcação login/console: deslogado
                         vê a LoginPage (04-auth), logado vê o console.
                         A lógica de auth foi mantida inline (decisão de
                         não refatorar agora — `useAuth` fica pra depois).

   Depende de:
   - Tudo o que foi extraído nas fases anteriores (LoginPage,
     ConvitesJogador, ItensList, etc).
   - TWEAKS_DEFAULTS (no app.jsx, último script) — resolvido em
     runtime quando App() é renderizado.

   Carregar imediatamente antes do app.jsx (que só tem TWEAKS_DEFAULTS
   + bootstrap ReactDOM).
   ============================================================ */



// ─── Calendários: CampoData (data real) e FantasyDatePicker (data do mundo) ───
/* 22/10/2026 — "Os seletores de data, fictício ou não, podem ser melhores,
   uma versão melhorada da versão de seletor de data do navegador" (usuário).

   Antes eram duas coisas sem parentesco: o <input type="date"> nativo (cada
   navegador desenha um calendário diferente, em claro, fora da identidade) e
   o FantasyDatePicker como quatro pílulas soltas — dia, mês, dia da semana e
   ano —, sem nunca mostrar o MÊS como mês. Agora os dois são um campo só que
   abre o mesmo quadro de calendário: grade da semana, dia escolhido em ouro,
   setas para andar de mês, o título que vira a lista de meses, o ano
   editável no cabeçalho e o teclado de um calendário de verdade (setas,
   PageUp/PageDown, Home/End, Enter, Esc).

   O que o navegador não faz e este faz: o calendário do mundo mostra o dia
   da semana do mundo e os FERIADOS (ponto no dia, nome no rodapé); a data
   real se digita direto (dd/mm/aaaa) ou se escolhe no quadro.

   Navegar no quadro NÃO muda o valor — só escolher um dia muda. */

/* O quadro abre num portal com position:fixed: os modais têm overflow e o
   cortariam. Abre embaixo do campo; sem espaço, abre em cima. O clique fora
   e o Esc fecham — o Esc é capturado antes do modal, para fechar só o
   calendário e não a janela inteira. */
function CalPopover({ anchorRef, onClose, children, rotulo }) {
  const [pos, setPos] = React.useState(null);
  const boxRef = React.useRef(null);

  React.useLayoutEffect(() => {
    const posicionar = () => {
      const a = anchorRef.current; const b = boxRef.current;
      if (!a) return;
      const r = a.getBoundingClientRect();
      const w = b ? b.offsetWidth : 328; const h = b ? b.offsetHeight : 360;
      const vw = window.innerWidth; const vh = window.innerHeight;
      let top = r.bottom + 6;
      if (top + h > vh - 8 && r.top - h - 6 > 8) top = r.top - h - 6;
      const left = Math.max(8, Math.min(r.left, vw - w - 8));
      setPos({ top, left });
    };
    posicionar();
    const id = requestAnimationFrame(posicionar);   // mede de novo já com o tamanho real
    window.addEventListener('resize', posicionar);
    window.addEventListener('scroll', posicionar, true);
    return () => { cancelAnimationFrame(id); window.removeEventListener('resize', posicionar); window.removeEventListener('scroll', posicionar, true); };
  }, [anchorRef]);

  React.useEffect(() => {
    const fora = (e) => {
      if (anchorRef.current && anchorRef.current.contains(e.target)) return;
      if (boxRef.current && boxRef.current.contains(e.target)) return;
      onClose(false);
    };
    const esc = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation(); e.preventDefault();
      onClose(true);
    };
    document.addEventListener('mousedown', fora);
    document.addEventListener('keydown', esc, true);
    return () => { document.removeEventListener('mousedown', fora); document.removeEventListener('keydown', esc, true); };
  }, [anchorRef, onClose]);

  const alvo = document.querySelector('.menestrel-ui') || document.body;
  return ReactDOM.createPortal(
    <div ref={boxRef} className="cal-pop" role="dialog" aria-label={rotulo}
      style={{ top: pos ? pos.top : -9999, left: pos ? pos.left : -9999, visibility: pos ? 'visible' : 'hidden' }}>
      {children}
    </div>,
    alvo
  );
}

/* QuadroCalendario — o quadro em si, sem saber de que calendário se trata.
   Quem chama diz quantos dias o mês tem, em que coluna cai o dia 1, os nomes
   das colunas e dos meses, e o que marcar. */
function QuadroCalendario({
  lang, mes, ano, meses, semana, inicio, totalDias, anoMin = null,
  selecionado = null, hoje = null, marcas = null, rotuloDia, diasDe,
  onMes, onAno, onEscolher, rodape = null, acoes = null, semAno = false,
}) {
  const en = lang === 'en';
  const [modo, setModo] = React.useState('dias');   // 'dias' | 'meses'
  const [foco, setFoco] = React.useState(selecionado || hoje || 1);
  const [anoTxt, setAnoTxt] = React.useState(String(ano));
  const gradeRef = React.useRef(null);
  const focarDepois = React.useRef(true);

  React.useEffect(() => { setAnoTxt(String(ano)); }, [ano]);
  React.useEffect(() => { setFoco((f) => Math.min(Math.max(1, f), totalDias)); }, [totalDias]);
  React.useEffect(() => {
    if (!focarDepois.current || modo !== 'dias') return;
    focarDepois.current = false;
    const b = gradeRef.current && gradeRef.current.querySelector('[data-dia="' + foco + '"]');
    if (b) b.focus({ preventScroll: true });
  }, [foco, modo, mes, ano]);

  const nMeses = meses.length;
  const andar = (delta) => {
    let m = mes + delta; let a = ano;
    if (m < 1) { m = nMeses; a -= 1; }
    if (m > nMeses) { m = 1; a += 1; }
    if (anoMin != null && a < anoMin) return null;
    onMes(m, a);
    return { m, a };
  };
  const confirmarAno = () => {
    const n = parseInt(anoTxt, 10);
    if (Number.isNaN(n) || (anoMin != null && n < anoMin)) { setAnoTxt(String(ano)); return; }
    if (n !== ano) onAno(n);
  };

  const teclado = (e) => {
    const mover = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    let alvo = null;
    if (mover) alvo = foco + mover;
    else if (e.key === 'Home') alvo = 1;
    else if (e.key === 'End') alvo = totalDias;
    else if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault(); focarDepois.current = true; andar(e.key === 'PageUp' ? -1 : 1); return;
    } else return;
    e.preventDefault();
    focarDepois.current = true;
    // Passou da borda do mês: vira o mês e cai no dia correspondente dele.
    if (alvo < 1) { const v = andar(-1); if (v) setFoco(Math.max(1, diasDe(v.m, v.a) + alvo)); return; }
    if (alvo > totalDias) { const v = andar(1); if (v) setFoco(Math.min(diasDe(v.m, v.a), alvo - totalDias)); return; }
    setFoco(alvo);
  };

  const celulas = [];
  for (let i = 0; i < inicio; i++) celulas.push(<span key={'v' + i} className="cal-vazio" aria-hidden="true" />);
  for (let d = 1; d <= totalDias; d++) {
    const nomes = marcas ? marcas(d) : null;
    celulas.push(
      <button key={d} type="button" data-dia={d} tabIndex={d === foco ? 0 : -1}
        className={'cal-dia' + (d === selecionado ? ' is-escolhido' : '') + (d === hoje ? ' is-hoje' : '') + (nomes && nomes.length ? ' tem-marca' : '')}
        aria-pressed={d === selecionado}
        aria-label={rotuloDia(d) + (nomes && nomes.length ? ' — ' + nomes.join(', ') : '')}
        onFocus={() => setFoco(d)} onMouseEnter={() => setFoco(d)}
        onClick={() => onEscolher(d)}>
        {d}
      </button>
    );
  }

  const nomesFoco = marcas ? marcas(foco) : null;
  return (
    <div className="cal-quadro">
      <div className="cal-topo">
        <button type="button" className="cal-titulo" aria-expanded={modo === 'meses'}
          onClick={() => setModo((m) => (m === 'dias' ? 'meses' : 'dias'))}>
          <span>{meses[mes - 1]?.nome}</span>
          <i className="ti ti-chevron-down" aria-hidden="true" />
        </button>
        {!semAno && <input className="cal-ano" type="text" inputMode="numeric" value={anoTxt}
          aria-label={en ? 'Year' : 'Ano'}
          onChange={(e) => setAnoTxt(e.target.value.replace(/[^0-9-]/g, ''))}
          onBlur={confirmarAno}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); confirmarAno(); }
            if (e.key === 'ArrowUp') { e.preventDefault(); onAno(ano + 1); }
            if (e.key === 'ArrowDown' && (anoMin == null || ano - 1 >= anoMin)) { e.preventDefault(); onAno(ano - 1); }
          }} />}
        <div className="cal-setas">
          <button type="button" className="cal-seta" aria-label={en ? 'Previous month' : 'Mês anterior'}
            disabled={anoMin != null && ano <= anoMin && mes === 1} onClick={() => andar(-1)}>
            <i className="ti ti-chevron-left" aria-hidden="true" />
          </button>
          <button type="button" className="cal-seta" aria-label={en ? 'Next month' : 'Próximo mês'} onClick={() => andar(1)}>
            <i className="ti ti-chevron-right" aria-hidden="true" />
          </button>
        </div>
      </div>

      {modo === 'meses' ? (
        <div className={'cal-meses' + (nMeses > 12 ? ' cal-meses--13' : '')}>
          {meses.map((m) => (
            <button key={m.n} type="button" className={'cal-mes' + (m.n === mes ? ' is-escolhido' : '')}
              aria-pressed={m.n === mes}
              onClick={() => { focarDepois.current = true; onMes(m.n, ano); setModo('dias'); }}>
              {m.curto || m.nome}
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className="cal-semana" aria-hidden="true">
            {semana.map((s, i) => <span key={i}>{s.curto}</span>)}
          </div>
          <div className="cal-grade" ref={gradeRef} role="group" aria-label={(meses[mes - 1]?.nome || '') + ' ' + ano} onKeyDown={teclado}>
            {celulas}
          </div>
          {marcas && (
            <p className="cal-marca-txt" aria-live="polite">
              {nomesFoco && nomesFoco.length ? <><i className="ti ti-star" aria-hidden="true" /> {nomesFoco.join(' · ')}</> : ' '}
            </p>
          )}
        </>
      )}

      {(rodape || acoes) && (
        <div className="cal-rodape">
          <span className="cal-rodape-txt">{rodape}</span>
          {acoes}
        </div>
      )}
    </div>
  );
}

/* ── CampoData — data REAL, valor 'AAAA-MM-DD' (o mesmo do input nativo, para
   trocar um pelo outro sem mexer em quem grava). Digita-se dd/mm/aaaa (ou
   mm/dd/yyyy em inglês) ou escolhe-se no quadro. */
const MESES_REAIS = {
  pt: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
const SEMANA_REAL = {
  pt: ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};
function isoDeData(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function partesDeIso(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return null;
  const a = +m[1], mes = +m[2], d = +m[3];
  if (mes < 1 || mes > 12 || d < 1 || d > new Date(a, mes, 0).getDate()) return null;
  return { a, mes, d };
}
function textoDeIso(s, en) {
  const p = partesDeIso(s);
  if (!p) return '';
  const dd = String(p.d).padStart(2, '0'), mm = String(p.mes).padStart(2, '0');
  return en ? `${mm}/${dd}/${p.a}` : `${dd}/${mm}/${p.a}`;
}
function isoDeTexto(t, en) {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec((t || '').trim());
  if (!m) return null;
  const [d, mes] = en ? [+m[2], +m[1]] : [+m[1], +m[2]];
  const iso = m[3] + '-' + String(mes).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  return partesDeIso(iso) ? iso : null;
}
// Põe as barras sozinho enquanto se digita: "23102026" → "23/10/2026".
function mascaraData(t) {
  const n = t.replace(/\D/g, '').slice(0, 8);
  if (n.length <= 2) return n;
  if (n.length <= 4) return n.slice(0, 2) + '/' + n.slice(2);
  return n.slice(0, 2) + '/' + n.slice(2, 4) + '/' + n.slice(4);
}

function CampoData({ value, onChange, lang = 'pt', disabled = false, id, 'aria-label': ariaLabel }) {
  const en = lang === 'en';
  const [txt, setTxt] = React.useState(textoDeIso(value, en));
  const [invalido, setInvalido] = React.useState(false);
  const [aberto, setAberto] = React.useState(false);
  const campoRef = React.useRef(null);
  const botaoRef = React.useRef(null);
  const p = partesDeIso(value);
  const agora = new Date();
  const [vista, setVista] = React.useState({ mes: p ? p.mes : agora.getMonth() + 1, ano: p ? p.a : agora.getFullYear() });

  React.useEffect(() => { setTxt(textoDeIso(value, en)); setInvalido(false); }, [value, en]);

  const confirmar = () => {
    if (!txt.trim()) { setInvalido(false); if (value) onChange(''); return; }
    const iso = isoDeTexto(txt, en);
    if (!iso) { setInvalido(true); return; }
    setInvalido(false);
    if (iso !== value) onChange(iso);
  };
  const abrir = () => {
    if (disabled) return;
    const q = partesDeIso(value);
    setVista({ mes: q ? q.mes : agora.getMonth() + 1, ano: q ? q.a : agora.getFullYear() });
    setAberto(true);
  };
  const fechar = React.useCallback((devolverFoco) => {
    setAberto(false);
    if (devolverFoco && botaoRef.current) botaoRef.current.focus();
  }, []);

  const nomesMes = MESES_REAIS[en ? 'en' : 'pt'];
  const nomesSemana = SEMANA_REAL[en ? 'en' : 'pt'];
  const ehVistaAtual = (q) => q && q.mes === vista.mes && q.a === vista.ano;
  const hojeP = { a: agora.getFullYear(), mes: agora.getMonth() + 1, d: agora.getDate() };
  const escolher = (d) => {
    onChange(vista.ano + '-' + String(vista.mes).padStart(2, '0') + '-' + String(d).padStart(2, '0'));
    fechar(true);
  };
  const legivel = p
    ? (en ? `${nomesSemana[new Date(p.a, p.mes - 1, p.d).getDay()]}, ${nomesMes[p.mes - 1]} ${p.d}, ${p.a}`
          : `${nomesSemana[new Date(p.a, p.mes - 1, p.d).getDay()]}, ${p.d} de ${nomesMes[p.mes - 1]} de ${p.a}`)
    : null;

  return (
    <div ref={campoRef} className={'cal-campo' + (invalido ? ' is-invalido' : '') + (disabled ? ' is-travado' : '') + (aberto ? ' is-aberto' : '')}>
      <input id={id} className="cal-campo-txt" type="text" inputMode="numeric" autoComplete="off"
        placeholder={en ? 'mm/dd/yyyy' : 'dd/mm/aaaa'} value={txt} disabled={disabled}
        aria-label={ariaLabel} aria-invalid={invalido || undefined}
        onChange={(e) => { setTxt(mascaraData(e.target.value)); setInvalido(false); }}
        onBlur={confirmar}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); confirmar(); }
          if (e.key === 'ArrowDown' && e.altKey) { e.preventDefault(); abrir(); }
        }} />
      <button ref={botaoRef} type="button" className="cal-campo-btn" disabled={disabled}
        aria-label={en ? 'Open calendar' : 'Abrir calendário'} aria-expanded={aberto}
        onClick={() => (aberto ? fechar(false) : abrir())}>
        <i className="ti ti-calendar" aria-hidden="true" />
      </button>
      {aberto && (
        <CalPopover anchorRef={campoRef} onClose={fechar} rotulo={en ? 'Calendar' : 'Calendário'}>
          <QuadroCalendario
            lang={lang} mes={vista.mes} ano={vista.ano}
            meses={nomesMes.map((nome, i) => ({ n: i + 1, nome: nome[0].toUpperCase() + nome.slice(1), curto: (nome[0].toUpperCase() + nome.slice(1, 3)) }))}
            semana={nomesSemana.map((s) => ({ curto: s[0].toUpperCase(), inteiro: s }))}
            inicio={new Date(vista.ano, vista.mes - 1, 1).getDay()}
            totalDias={new Date(vista.ano, vista.mes, 0).getDate()}
            diasDe={(m, a) => new Date(a, m, 0).getDate()}
            anoMin={1}
            selecionado={ehVistaAtual(p) ? p.d : null}
            hoje={ehVistaAtual(hojeP) ? hojeP.d : null}
            rotuloDia={(d) => en ? `${nomesMes[vista.mes - 1]} ${d}, ${vista.ano}` : `${d} de ${nomesMes[vista.mes - 1]} de ${vista.ano}`}
            onMes={(m, a) => setVista({ mes: m, ano: a })}
            onAno={(a) => setVista((v) => ({ ...v, ano: a }))}
            onEscolher={escolher}
            rodape={legivel}
            acoes={<>
              {value && <button type="button" className="cal-acao" onClick={() => { onChange(''); fechar(true); }}>{en ? 'Clear' : 'Limpar'}</button>}
              <button type="button" className="cal-acao cal-acao--forte" onClick={() => { onChange(isoDeData(agora)); fechar(true); }}>{en ? 'Today' : 'Hoje'}</button>
            </>}
          />
        </CalPopover>
      )}
      {invalido && <span className="cal-erro" role="alert">{en ? 'Invalid date' : 'Data inválida'}</span>}
    </div>
  );
}

/* ── FantasyDatePicker — data do MUNDO, valor { dia, mes, ano }. O ano tem
   12 meses de 30 dias e o Dia de Cruine (mês 13, um dia só); a semana tem
   sete dias com nome próprio (FANTASY_WEEKDAYS), e o dia 1 de cada mês cai
   onde calcDiaSemanaFantasy disser.

   `disabled` (12/09/2026): a data de nascimento trava depois que o personagem
   existe — "não devem ficar disponíveis para editar depois de criar o
   personagem, mesmo para o mestre" (usuário). O campo continua visível. */
/* `semAno` e `placeholder` (17/11/2026): o feriado de uma entidade é um dia do
   ano, todo ano — o campo mostra só o dia e o mês, sem o dia da semana (que
   muda de um ano para o outro) e sem o ano no quadro. Sem valor, mostra o
   placeholder em vez de fingir que a data é 1º do primeiro mês. */
function FantasyDatePicker({ value, onChange, disabled = false, lang = 'pt', semAno = false, placeholder = null }) {
  const en = lang === 'en';
  const vazio = !value;
  const val = value || { dia: 1, mes: 1, ano: 0 };
  const [aberto, setAberto] = React.useState(false);
  const [vista, setVista] = React.useState({ mes: val.mes, ano: val.ano });
  const campoRef = React.useRef(null);
  const botaoRef = React.useRef(null);

  const nomeMes = (n) => FANTASY_MONTHS[n - 1]?.nome || '';
  const semanaDe = (ano, mes, dia) => calcDiaSemanaFantasy(ano, mes, dia);
  const feriados = typeof feriadosDoDia === 'function' ? feriadosDoDia : () => [];
  const abrir = () => { if (disabled) return; setVista({ mes: val.mes, ano: val.ano }); setAberto(true); };
  const fechar = React.useCallback((devolverFoco) => {
    setAberto(false);
    if (devolverFoco && botaoRef.current) botaoRef.current.focus();
  }, []);
  // Cruine não é "de mês": é o próprio dia.
  const extenso = (d, m, a) => (semAno
    ? (m === 13 ? nomeMes(13) : `${d} ${en ? 'of' : 'de'} ${nomeMes(m)}`)
    : (m === 13
      ? `${nomeMes(13)}, ${en ? 'year' : 'ano'} ${a}`
      : `${d} ${en ? 'of' : 'de'} ${nomeMes(m)}, ${en ? 'year' : 'ano'} ${a}`));

  const ehVista = val.mes === vista.mes && val.ano === vista.ano;
  const feriadosVal = vazio ? [] : feriados(val.dia, val.mes);

  return (
    <div ref={campoRef} className="fdp-campo-wrap">
      <button ref={botaoRef} type="button" className={'cal-campo cal-campo--botao fdp-campo' + (aberto ? ' is-aberto' : '')}
        disabled={disabled} aria-haspopup="dialog" aria-expanded={aberto}
        onClick={() => (aberto ? fechar(false) : abrir())}>
        <span className={'cal-campo-valor' + (vazio && placeholder ? ' is-vazio' : '')}>{vazio && placeholder ? placeholder : extenso(val.dia, val.mes, val.ano)}</span>
        {!semAno && !vazio && <span className="cal-campo-semana">{semanaDe(val.ano, val.mes, val.dia)}</span>}
        {feriadosVal.length > 0 && <i className="ti ti-star cal-campo-feriado" aria-label={feriadosVal.join(', ')} />}
        <i className="ti ti-calendar cal-campo-icone" aria-hidden="true" />
      </button>
      {aberto && (
        <CalPopover anchorRef={campoRef} onClose={fechar} rotulo={en ? 'World calendar' : 'Calendário do mundo'}>
          <QuadroCalendario
            lang={lang} mes={vista.mes} ano={vista.ano} anoMin={0} semAno={semAno}
            meses={FANTASY_MONTHS.map((m) => ({ n: m.n, nome: m.nome, curto: m.nome.replace(/^(Mês d[aoe]s? |Dia de )/, '') }))}
            semana={FANTASY_WEEKDAYS.map((s) => ({ curto: s.slice(0, 3), inteiro: s }))}
            inicio={Math.max(0, FANTASY_WEEKDAYS.indexOf(semanaDe(vista.ano, vista.mes, 1)))}
            totalDias={FANTASY_MONTHS[vista.mes - 1]?.dias || 30}
            diasDe={(m) => FANTASY_MONTHS[m - 1]?.dias || 30}
            selecionado={ehVista && !vazio ? val.dia : null}
            marcas={(d) => feriados(d, vista.mes)}
            rotuloDia={(d) => (semAno ? extenso(d, vista.mes, vista.ano) : `${semanaDe(vista.ano, vista.mes, d)}, ${extenso(d, vista.mes, vista.ano)}`)}
            onMes={(m, a) => setVista({ mes: m, ano: a })}
            onAno={(a) => setVista((v) => ({ ...v, ano: a }))}
            onEscolher={(d) => { onChange({ dia: d, mes: vista.mes, ano: vista.ano }); fechar(true); }}
            rodape={vazio ? (placeholder || '') : (semAno ? extenso(val.dia, val.mes, val.ano) : `${semanaDe(val.ano, val.mes, val.dia)}, ${extenso(val.dia, val.mes, val.ano)}`)}
          />
        </CalPopover>
      )}
    </div>
  );
}

/* ============================== [02] Icons — Tabler Icons (via CSS) ============================== */

// Ícones do Tabler Icons (MIT License) — mesma abordagem do inventario.jsx:
// <i className="ti ti-nome-do-icone" /> em vez de SVG inline.
// O font/CSS do Tabler deve estar carregado na página (CDN ou bundle).
//
// Cada helper aceita { style, className } e os repassa para o <i>.
// O Ornament é mantido como SVG pois é um visual decorativo único, não existente no Tabler.

const TI_cls = (tiClass) => ({ style, className, ...rest } = {}) => (
  <i
    className={['ti', tiClass, className].filter(Boolean).join(' ')}
    style={style}
    aria-hidden="true"
    {...rest}
  />
);

const Icon = {
  // ── Menu lateral ────────────────────────────────────────────────────────────
  Scroll:   TI_cls('ti-book-2'),         // Histórias / Inventário
  Crown:    TI_cls('ti-mail'),           // Convites
  Compass:  TI_cls('ti-user'),          // Personagens (jogador)
  Tower:    TI_cls('ti-bat'),           // Criaturas
  Chest:    TI_cls('ti-backpack'),      // Itens
  Flame:    TI_cls('ti-meteor'),        // Magias
  Sword:    TI_cls('ti-bow'),           // Técnicas
  Shield:   TI_cls('ti-tools'),         // Habilidades
  Sheet:    TI_cls('ti-file-description'), // Itens (lista)
  /* A Loja tinha o MESMO icone de Itens. Nao incomodava enquanto a barra
     mostrava o nome de cada secao; com a barra so de icones (12/09/2026)
     virou duas portas identicas. Um teste agora exige icones distintos. */
  Store:    TI_cls('ti-building-store'), // Loja
  BookOpen: TI_cls('ti-book'),          // Aventuras (histórias do jogador)
  // As três que vieram do Diário em 12/09/2026 — ver ADMIN_SECTIONS.
  MapPin:   TI_cls('ti-map-pin'),       // Lugares
  Users:    TI_cls('ti-users'),         // Personagens (NPCs) conhecidos
  Feather:  TI_cls('ti-feather'),       // Memórias
  // Os três grupos do menu (26/09/2026) — ver ADMIN_MENU em 01-core/constants.jsx.
  Treino:   TI_cls('ti-target-arrow'),  // Treinamento (Magias, Técnicas, Habilidades)
  Comercio: TI_cls('ti-scale'),         // Comércio (Itens por grupo)
  Diario:   TI_cls('ti-notebook'),      // Diário (Reinos, Cidades, Conhecidos, Memórias)
  Cidade:   TI_cls('ti-building-castle'), // Cidades (26/09/2026)
  Local:    TI_cls('ti-mountain'),      // Locais (22/10/2026)
  Entidade: TI_cls('ti-sun'),           // Entidades: deuses, titãs, príncipes (08/11/2026)
  Grupo:    TI_cls('ti-flag'),          // Grupos: colégios de magia (13/11/2026)
  Mapa:     TI_cls('ti-map'),           // Mapa de Tagmar da mesa (15/11/2026)

  // ── Logo / cabeçalho ─────────────────────────────────────────────────────────
  Skull:   TI_cls('ti-id'),           // Logo ornamental

  // ── Utilitários ──────────────────────────────────────────────────────────────
  Dice:    TI_cls('ti-icosahedron'),          // Dado
  Coin:    TI_cls('ti-coin'),            // Moeda

  // Ornamento (mantido como SVG — visual decorativo único, não disponível no Tabler)
  Ornament: (props) => (
    <svg viewBox="0 0 60 24" fill="none" stroke="currentColor" strokeWidth="1.2" {...props}>
      <path d="M0 12 L20 12" />
      <path d="M40 12 L60 12" />
      <path d="M22 12 C24 8 28 8 30 12 C32 16 36 16 38 12" />
      <path d="M30 12 L30 6 M30 12 L30 18" strokeWidth="0.8" />
      <circle cx="30" cy="3" r="1" fill="currentColor" />
      <circle cx="30" cy="21" r="1" fill="currentColor" />
    </svg>
  ),

  // ── Utilitários adicionais ───────────────────────────────────────────────────
  Check:      TI_cls('ti-check'),               // Confirmação
  Info:       TI_cls('ti-file-description'),    // Informação / ver ficha
  ArrowOut:   TI_cls('ti-upload'),              // Exportar / upload
  ArrowSwap:  TI_cls('ti-arrows-left-right'),   // Transferir / trocar
  Drop:       TI_cls('ti-droplet'),             // Líquido
  Logo:       TI_cls('ti-music'),               // Logo / música

  // ── Console (ações de UI) ────────────────────────────────────────────────────
  Logout:       TI_cls('ti-logout'),             // Sair
  ChevronLeft:  TI_cls('ti-menu-2'),             // Recolher/expandir sidebar
  ChevronRight: TI_cls('ti-chevron-right'),      // Indica que a linha abre um menu (rodapé da sidebar)

  // ── Menu de usuário ──────────────────────────────────────────────────────────
  Profile:     TI_cls('ti-user-circle'),        // Editar perfil
  Language:    TI_cls('ti-world'),              // Idioma
  Help:        TI_cls('ti-help'),               // Ajuda
};

window.Icon = Icon;

// ---------- AdminEmpty: estado vazio (migrado · Pedra & Bronze) ----------
function AdminEmpty({ ac, sectionLabel }) {
  const [tip, abrirTip, fecharTip, manterTip] = useNavTooltip(60);
  const lineL = { flex: 1, height: 1, maxWidth: 90, background: 'linear-gradient(90deg, transparent, rgba(var(--ouro-rgb),0.45))' };
  const lineR = { flex: 1, height: 1, maxWidth: 90, background: 'linear-gradient(90deg, rgba(var(--ouro-rgb),0.45), transparent)' };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '64px 24px', minHeight: 280 }}>
      <div aria-hidden="true" style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14, width: '100%', maxWidth: 300, color: 'var(--vivo)' }}>
        <span style={lineL} />
        <Icon.Ornament style={{ width: 56, height: 22, flex: '0 0 auto' }} />
        <span style={lineR} />
      </div>
      <p style={{ margin: 0, fontSize: 'var(--fs-base)', color: 'var(--tinta-2)', lineHeight: 1.6, maxWidth: 420 }}>{ac.empty_sub}</p>
      <button type="button"
        disabled
        {...propsTip(abrirTip, fecharTip, ac.coming_soon)}
        style={{ marginTop: 16, fontFamily: "var(--font-body)", fontWeight: 400, fontSize: 'var(--fs-base)', color: 'var(--tinta-2)', background: 'rgba(var(--tinta-rgb),0.05)', border: '1px solid rgba(var(--tinta-rgb),0.12)', borderRadius: 6, padding: '11px 20px', cursor: 'not-allowed', opacity: 0.7 }}>
        + {ac.create} {sectionLabel ? `· ${sectionLabel}` : ''}
      </button>
      <div style={{ marginTop: 10, fontSize: 'var(--fs-base)', color: 'rgba(var(--tinta3-rgb), 1)' }}>{ac.coming_soon}</div>
      <NavTooltip tip={tip} onEnter={manterTip} onLeave={fecharTip} />
    </div>
  );
}

/* ============================== [10] ModalShell — padrão único de modal do projeto (header / body / footer) ==============================
   Substitui a função ModalShell em src/10-shell/shell.jsx (procure por `function ModalShell({`).

   Estrutura fixa, não improvisar:
   - HEADER: título à esquerda + botão "x" de fechar à direita (ícone Tabler `ti-x`).
   - BODY: conteúdo livre (children), com scrollbar customizada (mesmo padrão visual de
     .bestiario-wrap/.inv-table-wrap já usados no projeto).
   - FOOTER: botão "Cancelar" (ghost) sempre à ESQUERDA + botão de ação primária à DIREITA.
     Footer só aparece se onCancel e/ou onConfirm forem passados.

   Comportamento:
   - Clique no backdrop NÃO fecha o modal (decisão do produto — evita fechar sem querer
     no meio de um formulário). Só fecha via "x", via Cancelar, ou via Escape.
   - Escape fecha (chama onClose). Scroll do body trancado enquanto o modal está aberto.
   - O foco entra na janela ao abrir, circula nela (Tab) e volta para quem abriu
     (05/12/2026 — useFocoDaJanela, 01-core/helpers.jsx).

   Props:
     title          — string ou node, vai no header
     onClose        — opcional: handler do "x" e do Escape. Se omitido, o modal
                      NÃO mostra "x" e Escape não faz nada — usar só em casos
                      de produto deliberadamente bloqueantes (ex.: o antigo PlanoEscolhaModal,
                      onboarding obrigatório). Na grande maioria dos modais, passar sempre.
     onCancel       — opcional: se presente, mostra botão Cancelar (footer, esquerda)
     cancelLabel    — opcional, default 'Cancelar' / 'Cancel' conforme `lang`
     cancelDisabled — opcional, desabilita o botão Cancelar (ex.: durante uma operação
                      que não pode ser interrompida)
     onConfirm      — opcional: se presente, mostra botão de ação primária (footer, direita)
     confirmLabel   — opcional, default 'Salvar' / 'Save' conforme `lang`
     confirmDisabled— opcional, desabilita o botão de ação primária (ex.: durante saving)
     size           — 'sm' | 'md' | 'lg' | 'full' (default 'md') — controla max-width
     headerExtra    — opcional: node extra no header, à direita do título (ex.: stepper)
     footerCenter   — opcional: node centralizado no footer, entre Cancelar e a ação
                      primária (ex.: saldo de pontos de um wizard)
     footerLeft     — opcional: node no lado esquerdo do footer, NO LUGAR do Cancelar
                      (ex.: o Excluir dos editores de catálogo, 15/11/2026)
     footerBeforeConfirm — opcional: node inserido no lado direito do footer, ANTES do
                      botão de ação primária (ex.: botão "Voltar" de um wizard)
     extraClass     — opcional: classe extra no .ms-modal, para overrides pontuais
     rotulo         — opcional: o nome acessível da janela quando o título NÃO tem texto
                      (só ícone ou retrato). Com texto no título, o nome é o título.
     lang           — 'pt' | 'en', default 'pt' — só usado pros rótulos default dos botões
     children       — conteúdo do body

   Uso típico:
     <ModalShell
       title="Confirmar exclusão"
       lang={lang}
       onClose={onClose}
       onCancel={onClose}
       onConfirm={handleConfirm}
       confirmLabel={lang === 'en' ? 'Delete' : 'Excluir'}
       confirmDisabled={saving}
     >
       <p>Conteúdo do corpo aqui.</p>
     </ModalShell>
*/
// Modais abertos no momento. Só o de CIMA responde ao Escape — ver o
// useEffect de teclado dentro de ModalShell.
//
// O critério é ordem no documento: vale quem vier por último. Serve tanto pro
// modal aninhado (descendente sempre vem depois do ancestral) quanto pro que
// entra por portal (anexado ao fim de .mc-root, depois de quem o abriu).
//
// Não dá pra usar ordem de montagem: os efeitos do React rodam de baixo pra
// cima, então numa árvore <Wizard><Detalhe/></Wizard> quem se registra
// primeiro é o Detalhe, e "o último a entrar" elegeria o Wizard — o contrário
// do que se quer.
const MODAIS_ABERTOS = [];

/* As folhas da Ambientação e do Compêndio que são COLUNAS da página de colunas
 (09/12/2026, 10-shell/pagina-colunas.jsx). */
const COLUNAS_DA_AMBIENTACAO = ['lugares', 'cidades', 'locais', 'npcs', 'entidades', 'grupos'];
const COLUNAS_DO_COMPENDIO = ['criaturas', 'itens', 'magias', 'tecnicas', 'habilidades'];

function ModalShell({
  title,
  onClose = null,
  onCancel,
  cancelLabel,
  cancelDisabled = false,
  onConfirm,
  confirmLabel,
  confirmDisabled = false,
  /* A confirmação que APAGA (05/12/2026, padrão de botões): vermelho, não o
     ouro de "Salvar". Sete janelas de exclusão confirmavam em ouro. */
  confirmPerigo = false,
  size = 'md',
  headerExtra = null,
  footerCenter = null,
  footerBeforeConfirm = null,
  footerLeft = null,
  extraClass = '',
  lang = 'pt',
  trilho = null,
  /* O NOME DA JANELA (05/12/2026, fase 2 do padrão: "Pode aplicar as
     sugestões."). O nome acessível é o próprio título (aria-labelledby). Só
     quando o título não tem texto nenhum — um ícone, um retrato — a janela
     precisa de `rotulo`. */
  rotulo = null,
  children,
}) {
  const en = lang === 'en';
  const finalCancelLabel = cancelLabel || (en ? 'Cancel' : 'Cancelar');
  const finalConfirmLabel = confirmLabel || (en ? 'Save' : 'Salvar');
  const hasFooter = !!(onCancel || onConfirm || footerCenter || footerBeforeConfirm || footerLeft);

  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);
  const backdropRef = useRef(null);   // usado pra saber quem é o modal mais interno
  /* O título dá o nome; se ele não tiver texto (só ícone), vale `rotulo` e,
     na falta dele, "Janela" — sem nome a janela não fica. */
  const idTitulo = React.useId();
  const tituloRef = useRef(null);
  const [tituloMudo, setTituloMudo] = useState(false);
  useEffect(() => {
    const mudo = !((tituloRef.current && tituloRef.current.textContent) || '').trim();
    if (mudo !== tituloMudo) setTituloMudo(mudo);
  });
  const nomeAvulso = rotulo || (tituloMudo ? (en ? 'Dialog' : 'Janela') : null);

  useEffect(() => {
    // Sem onClose, o modal é bloqueante de propósito (ex.: o antigo PlanoEscolhaModal —
    // onboarding obrigatório) — Escape não faz nada nesse caso.
    //
    // O Escape só vale pro modal mais INTERNO. Cada instância registra o
    // listener em window, então com dois modais abertos um Escape fechava os
    // dois — e no wizard de personagem isso significava perder o PJ em
    // construção ao fechar a explicação de um atributo (08/09/2026).
    //
    // "De cima" = nenhum outro modal aberto vem depois dele no documento.
    // DOCUMENT_POSITION_FOLLOWING (4) cobre os dois arranjos: descendente
    // aninhado (vem como FOLLOWING|CONTAINED_BY) e irmão posterior por portal.
    const entrada = backdropRef;
    MODAIS_ABERTOS.push(entrada);
    const onKey = (e) => {
      if (e.key !== 'Escape' || !onCloseRef.current) return;
      /* 'De cima' = a aberta por último (pilha de janelas, 26/09/2026 — ver
         empilharJanela em 01-core/helpers.jsx). Pela posição no documento, o
         modal de item (portal no fim da página) roubava o Esc da janela de
         quantidade aberta por cima dele. */
      if (!window.ehJanelaDaFrente(backdropRef.current)) return;
      onCloseRef.current();
    };
    window.empilharJanela(backdropRef.current);
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      const i = MODAIS_ABERTOS.indexOf(entrada);
      if (i !== -1) MODAIS_ABERTOS.splice(i, 1);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, []);
  /* O foco entra, circula e volta (05/12/2026) — DEPOIS do efeito acima, que
     põe a janela na pilha: o hook pergunta quem é a da frente. */
  (typeof useFocoDaJanela === 'function' ? useFocoDaJanela : window.useFocoDaJanela)(backdropRef);

  // A janela não é coluna da página de colunas (09/12/2026): ver ColunaDaPagina (01-core/quadro-tabela).
  const _SemCol = (typeof window !== 'undefined' && window.SemColunaDaPagina) || React.Fragment;
  return (
    <_SemCol>
    <div className="menestrel-ui ms-backdrop" ref={backdropRef}>
      {/* Sem onClick aqui de propósito: clique fora NÃO fecha o modal
          (decisão de produto — ver cabeçalho do componente). Fechar só
          via "x", via Cancelar, ou via Escape. */}
      <div
        className={['ms-modal', `ms-${size}`, trilho ? 'ms-com-trilho' : '', extraClass].filter(Boolean).join(' ')}
        role="dialog"
        aria-modal="true"
        aria-labelledby={nomeAvulso ? undefined : idTitulo}
        aria-label={nomeAvulso || undefined}
        tabIndex={-1}
      >
        {/* ── Header ── */}
        <div className="ms-header">
          <h3 className="ms-title" id={idTitulo} ref={tituloRef}>{title}</h3>
          {headerExtra && <div className="ms-header-extra">{headerExtra}</div>}
          {/* O TRILHO NA LINHA DO TÍTULO E DO X (29/11/2026, usuário: "No modal, o
              trilho vai ficar inline com o nome e x [...] Aumente o modal e
              padronize o tamanho, para ficar do tamanho da tela"). Quem tem
              trilho vira janela do tamanho da tela (.ms-com-trilho, index.css). */}
          {trilho && <div className="ms-header-trilho">{trilho}</div>}
          {onClose && (
            <button
              type="button"
              className="ms-close"
              onClick={onClose}
              aria-label={en ? 'Close' : 'Fechar'}
            >
              <i className="ti ti-x" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* ── Trilho (28/11/2026) ── entre o cabeçalho e o corpo, FORA dele:
            dentro do corpo, a régua de baixo parava no espaço reservado da
            barra de rolagem (usuário: "a linha separadora do trilho não está
            indo de um extremo ao outro do modal"). Fora, ela vai de borda a
            borda, e o trilho fica parado enquanto o corpo rola. Desde
            29/11/2026 ele mora no cabeçalho, acima. */}

        {/* ── Body ── */}
        <div className="ms-body">
          {children}
        </div>

        {/* ── Footer ── */}
        {hasFooter && (
          <div className="ms-footer">
            <div className="ms-footer-left">
              {/* footerLeft (15/11/2026) toma o lugar do Cancelar — o Excluir dos editores de catálogo. */}
              {footerLeft || (onCancel && (
                <button type="button" className="btn-ghost btn-md" onClick={onCancel} disabled={cancelDisabled}>
                  {finalCancelLabel}
                </button>
              ))}
            </div>
            {footerCenter && <div className="ms-footer-center">{footerCenter}</div>}
            <div className="ms-footer-right">
              {footerBeforeConfirm}
              {onConfirm && (
                <button type="button" className={(confirmPerigo ? 'btn-danger' : 'btn-primary') + ' btn-md'} onClick={onConfirm} disabled={confirmDisabled}>
                  {finalConfirmLabel}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
    </_SemCol>
  );
}

/* ============================== [09] UserMenu — popup do avatar (estilo Claude) ==============================
   Menu flutuante ancorado ACIMA do avatar, aberto ao clicar no avatar no rodapé da sidebar.
   Renderizado via portal (document.body) com posição fixa calculada a partir do anchor —
   necessário porque .mc-sidebar tem overflow:hidden (usado na animação de collapse) e cortaria
   um popup posicionado normalmente dentro dela.
   Fecha ao clicar fora, em Escape, ou em scroll/resize.
   Cabeçalho: avatar + nome + email.
   Seletor inline de perfil (Mestre/Jogador) que persiste na hora, sem botão Salvar.
   Itens: Idioma (expande inline) + Plano + Ajuda + Sair.
*/

// Estilo-base das linhas do menu de usuário.
/* As linhas do menu da conta são botões do trilho (16/11/2026, usuário: "Os
   botões 'configurações, ajuda, sair, etc' não estão com nosso padrão novo"):
   34px, rótulo 700/15px na tinta-2, 7px até o ícone (ouro, ver index.css). */
const MENU_ITEM_STYLE = {
  display: 'flex', alignItems: 'center', gap: 7, width: '100%', height: 34,
  padding: '0 12px 0 10px', borderRadius: 999, border: 'none', background: 'transparent',
  color: 'var(--tinta-2)', fontFamily: "var(--font-body)", fontSize: 15, fontWeight: 700,
  cursor: 'pointer', textAlign: 'left', transition: 'color .15s ease',
};

// Linha de menu com hover via ESTADO (não via CSS :hover). O reset global do projeto,
// `.menestrel-ui :where(button){background: none}`, define o fundo do botão como estilo de baixa
// especificidade, mas qualquer `background` inline (como o `transparent` do estilo-base) venceria
// um `.mc-usermenu button:hover` de CSS. Aplicando o fundo do hover INLINE via estado, a iluminação
// sempre vence. Definido FORA do UserMenu para ser um tipo de componente estável (não remonta a
// cada render do pai, o que resetaria o estado de hover ao abrir/fechar o submenu de idioma).
function MenuRow({ children, onClick, disabled, danger, extraStyle, title }) {
  const [tip, abrirTip, fecharTip, manterTip] = useNavTooltip(60);
  const [hover, setHover] = useState(false);
  // Sem véu próprio (16/11/2026): quem acende a linha é a lâmina do menu
  // (.mc-usermenu); o Sair só ganha a tinta de alerta na passagem. Pílula,
  // como os botões do trilho.
  const corPassagem = hover && !disabled ? (danger ? 'var(--alerta)' : 'var(--tinta)') : undefined;
  return (
    <button type="button"
      role="menuitem"
      {...propsTip(abrirTip, fecharTip, title)}
      disabled={disabled}
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{ ...MENU_ITEM_STYLE, background: 'transparent', borderRadius: 999, cursor: disabled ? 'not-allowed' : 'pointer', ...(corPassagem ? { color: corPassagem } : {}), ...extraStyle }}>
      {children}
      <NavTooltip tip={tip} onEnter={manterTip} onLeave={fecharTip} />
    </button>
  );
}

/* AS PALETAS (23/10/2026). A ordem e os nomes são os do estudo; a amostra é
   fundo, chão, tinta e a cor viva. O CSS de cada uma mora no fim de index.css
   (:root[data-paleta="…"]). Sem escolha, vale PALETA_PADRAO.
   NOMES DE DEUSES (15/11/2026, usuário): "Couro e Ouro" virou Crezir e
   "Ferro e Brasa" virou Crizagom; Ganis (azul e roxo) e Maira (verde) são
   novas. O `id` das duas antigas NÃO mudou: é ele que está guardado no
   navegador de cada um, e trocá-lo devolveria todo mundo à padrão. */
const PALETAS = [
  { id: 'couro', pt: 'Crezir', en: 'Crezir', amostra: ['#120D06', '#17110A', '#F1E6CF', '#E0BE68'] },
  { id: 'ferro', pt: 'Crizagom', en: 'Crizagom', amostra: ['#181A1D', '#202326', '#8E8B85', '#C9D3DE'] },
  // Nácar e Malaquita (16/11/2026): as cores novas das duas — ver index.css.
  { id: 'ganis', pt: 'Ganis', en: 'Ganis', amostra: ['#110F1D', '#2A2540', '#6E7FC8', '#9FCFE6'] },
  { id: 'maira', pt: 'Maira', en: 'Maira', amostra: ['#0A1513', '#1D332E', '#C27B52', '#8FD3A6'] },
];
const PALETA_PADRAO = 'couro';
function aplicarPaleta(id) {
  const v = PALETAS.some((p) => p.id === id) ? id : PALETA_PADRAO;
  document.documentElement.dataset.paleta = v;
  try { localStorage.setItem('menestrel.paleta', v); } catch (e) {}
  return v;
}
/* A FONTE DOS TÍTULOS (15/11/2026, usuário: "Vamos continuar usando Spectral SC
   mesmo, mas deixe a fonte salva. E coloque uma opção de mudar a fonte no menu
   configurações"). Como a paleta: :root[data-fonte="…"] troca --font-title
   (index.css); o perfil guarda (profiles.fonte), o navegador lembra. A Goudy
   entra na DemiBold — a Regular e a Alternate não têm "ç" nem "õ". */
const FONTES = [
  { id: 'spectral', pt: 'Spectral', en: 'Spectral' },
  { id: 'goudy', pt: 'Goudy', en: 'Goudy' },
];
const FONTE_PADRAO = 'spectral';
function aplicarFonte(id) {
  const v = FONTES.some((f) => f.id === id) ? id : FONTE_PADRAO;
  document.documentElement.dataset.fonte = v;
  try { localStorage.setItem('menestrel.fonte', v); } catch (e) {}
  return v;
}

function UserMenu({ anchorRef, email, fullName, avatarUrl, firstName, lang, profile, conta = null, contaValidaAte = null, onConfiguracoes = null, onJogadores = null, onForum = null, onAssinatura = null, onHelp, onConvites, onLogout, onClose }) {
  const ref = React.useRef(null);
  const [pos, setPos] = useState(null);

  useEffect(() => {
    const updatePos = () => {
      const el = anchorRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      /* No topo (28/11/2026, o menu no topo) a conta abre para baixo, rente à
         borda direita do avatar; na folha do celular, ela segue no pé e abre
         para cima. */
      if (r.top < window.innerHeight / 2) setPos({ right: window.innerWidth - r.right, top: r.bottom + 8 });
      else setPos({ left: r.left, bottom: window.innerHeight - r.top + 8 });
    };
    updatePos();

    const onDocClick = (e) => {
      if (ref.current && !ref.current.contains(e.target) && anchorRef.current && !anchorRef.current.contains(e.target)) {
        onClose();
      }
    };
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };

    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onClose, true);
    window.addEventListener('resize', onClose);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onClose, true);
      window.removeEventListener('resize', onClose);
    };
  }, [onClose, anchorRef]);

  const t = {
    help:      lang === 'en' ? 'Help'     : 'Ajuda',
    logout:    lang === 'en' ? 'Sign out' : 'Sair',
    soon:      lang === 'en' ? 'Coming soon' : 'Em breve',
    langLabel: lang === 'pt' ? 'PT-BR' : 'EN',
  };

  if (!pos) return null;

  return ReactDOM.createPortal(
    <div
      ref={ref}
      className="menestrel-ui mc-usermenu"
      role="menu"
      // Eventos do React propagam pela ÁRVORE REACT, não pela do DOM. Como o <UserMenu> é filho do
      // <div className="mc-user" onClick={toggleMenu}> na árvore (mesmo sendo portado pro body no DOM),
      // um clique aqui dentro subia até esse onClick e fazia setUserMenuOpen(v=>!v) → fechava o menu
      // inteiro ao clicar em "Perfil"/"Idioma". Conter o clique na raiz do menu impede esse vazamento;
      // os onClick internos (que já dispararam antes na fase de bubble) seguem funcionando normalmente.
      onClick={(e) => e.stopPropagation()}
      style={{ position: 'fixed', left: pos.left, right: pos.right, top: pos.top, bottom: pos.bottom, zIndex: 1000 }}
    >
      {/* ── Cabeçalho: avatar + nome/email ── */}
      <div className="mc-um-header">
        {avatarUrl ? (
          <img src={avatarUrl} alt={firstName || ''} referrerPolicy="no-referrer"
            className="mc-um-avatar-img" />
        ) : (
          <div className="mc-um-avatar-initials">
            {(firstName || email || '?').charAt(0).toUpperCase()}
          </div>
        )}
        <div className="mc-um-names">
          {fullName && fullName !== email && (
            <div className="mc-um-fullname">{fullName}</div>
          )}
          {email && (
            <div className="mc-um-email">{email}</div>
          )}
          {/* O TIPO DA CONTA (15/11/2026): Imperador, Conselheiro, Nobre (e
              até quando vale) ou Plebeu. */}
          {conta && (
            <div className={'mc-um-conta' + (conta === 'imperador' ? ' is-imperador' : '')}>
              {({ imperador: ['Imperador', 'Emperor'], conselheiro: ['Conselheiro', 'Counselor'], nobre: ['Nobre', 'Noble'], plebeu: ['Plebeu', 'Commoner'] }[conta] || ['Plebeu', 'Commoner'])[lang === 'en' ? 1 : 0]}
              {contaValidaAte && !Number.isNaN(new Date(contaValidaAte).getTime()) && (
                <span className="mc-um-conta-ate">
                  {(lang === 'en' ? ' · until ' : ' · até ') + new Date(contaValidaAte).toLocaleDateString(lang === 'en' ? 'en-US' : 'pt-BR')}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Configurações (11/11/2026): "Adicionar um botão entre 'Perfil' e
          'Paleta' no menu inferior esquerdo chamado 'Configurações', ao
          clicar, abrir um modal para trocar a paleta, trocar idioma, trocar
          modo de notificação." (usuário) — ver ConfiguracoesModal. Paleta e
          Idioma saíram do menu no mesmo dia ("Deixe só no modal."), e depois
          Perfil, Testes de combate e Imagens ("também vão ficar dentro de
          configurações"). ── */}
      {onConfiguracoes && (
        <MenuRow onClick={() => { onConfiguracoes(); onClose(); }}>
          <i className="ti ti-settings" style={{ fontSize: 16, lineHeight: 1 }} aria-hidden="true" />
          {lang === 'en' ? 'Settings' : 'Configurações'}
        </MenuRow>
      )}

      {/* Jogadores (29/11/2026, usuário: 'O menu "jogadores" deve ficar no
          menu entre "configurações" e "fórum"'). Só o Mestre o tem. */}
      {onJogadores && (
        <MenuRow onClick={() => { onJogadores(); onClose(); }}>
          <i className="ti ti-mail" style={{ fontSize: 16, lineHeight: 1 }} aria-hidden="true" />
          {lang === 'en' ? 'Players' : 'Jogadores'}
        </MenuRow>
      )}

      {/* Fórum (29/11/2026): saiu da faixa do topo e mora aqui, entre
          Configurações e Convites. */}
      {onForum && (
        <MenuRow onClick={() => { onForum(); onClose(); }}>
          <i className="ti ti-messages" style={{ fontSize: 16, lineHeight: 1 }} aria-hidden="true" />
          {lang === 'en' ? 'Forum' : 'Fórum'}
        </MenuRow>
      )}

      {/* ── Convites (12/09/2026) ────────────────────────────────────
          Saiu da barra lateral e veio para cá, a pedido do usuário. Convite
          não é um lugar do mundo do jogo — como criaturas, itens ou magias
          são; é administração da conta, e aqui já moram perfil e idioma.

          Só para o Jogador: quem convida é o Mestre, de dentro da história. */}
      {profile !== 'master' && onConvites && (
        <MenuRow onClick={() => { onConvites(); onClose(); }}>
          <Icon.Crown style={{ fontSize: 16, lineHeight: 1 }} />
          {lang === 'en' ? 'Invites' : 'Convites'}
        </MenuRow>
      )}

      <hr />

      {/* O item Plano saiu em 23/10/2026: não há mais plano gratuito nem Premium.
          Assinatura (17/11/2026): o Pix das contas Nobre e Conselheiro, por QR
          estático (ver 10-shell/assinatura.jsx). O Conselheiro já é vitalício. */}
      {onAssinatura && conta !== 'conselheiro' && (
        <MenuRow onClick={() => { onAssinatura(); onClose(); }}>
          <i className="ti ti-qrcode" style={{ fontSize: 16, lineHeight: 1 }} aria-hidden="true" />
          {lang === 'en' ? 'Subscription' : 'Assinatura'}
        </MenuRow>
      )}
      <MenuRow onClick={() => { onClose(); if (onHelp) onHelp(); }}>
        <Icon.Help style={{ fontSize: 16, lineHeight: 1 }} />
        {t.help}
      </MenuRow>

      <hr />

      <MenuRow danger onClick={() => { onClose(); onLogout(); }}>
        <Icon.Logout style={{ fontSize: 16, lineHeight: 1 }} />
        {t.logout}
      </MenuRow>
    </div>,
    document.body
  );
}

/* ── OS MODOS DE NOTIFICAÇÃO (11/11/2026) ─────────────────────────────────
   "Os modos de notificação serão 'Visível' ou 'Escondido'. No modo visível,
    vai continuar como está, no modo escondido, não vai aparecer mensagem na
    tela, apenas será possível ver as notificações clicando no menu lateral
    esquerdo 'notificações'." (usuário). Sem escolha, vale o visível. */
const MODOS_NOTIFICACAO = [
  { id: 'visivel',   pt: 'Visível',   en: 'Visible' },
  { id: 'escondido', pt: 'Escondido', en: 'Hidden' },
];
const MODO_NOTIFICACAO_PADRAO = 'visivel';
function modoNotificacaoValido(v) {
  return MODOS_NOTIFICACAO.some((m) => m.id === v) ? v : MODO_NOTIFICACAO_PADRAO;
}

/* ── ConfiguracoesModal (11/11/2026) ─────────────────────────────────────
   Paleta, idioma e notificações numa janela só; no mesmo dia vieram para cá
   o Perfil (só o administrador troca) e as ferramentas do Mestre — Testes de
   combate e Imagens —, e a janela passou ao tamanho grande ("pelo menos o
   triplo desse tamanho", usuário): .ms-full, 960px.

   Grupos de linhas, como o quadro: rótulo do grupo sobre régua forte, e cada
   linha com o nome e uma frase à esquerda e o controle à direita. A escolha
   é a pílula do Sim | Não da loja (a mesma pergunta, o mesmo desenho): a
   valendo acende em ouro, clicar na outra troca na hora — não há o que
   salvar, e por isso não há rodapé. A ferramenta do Mestre abre por cima
   desta janela; fechá-la devolve a Configurações. */
// A Reforma do Grimório (página do claude.ai, privada do dono da conta).
const URL_CONFERENCIA_MAGIAS = 'https://claude.ai/artifact/Ksg62jNXu9aB3WBQQLy5u4';
function ConfiguracoesModal({ lang, setLang, paleta, onSetPaleta, fonte = FONTE_PADRAO, onSetFonte = null, modoNotificacao, onSetModoNotificacao,
  profile = 'player', podeTrocarPerfil = false, onSetProfile = null, onTestesCombate = null, onImagens = null, onContas = null, ehImperador = false, onClose }) {
  const en = lang === 'en';
  const Janela = (typeof ModalShell === 'function' ? ModalShell : window.ModalShell);
  const pilula = (rotulo, opcoes, valor, escolher) => (
    <div className="fp-pop-stepper estoque-sim-nao cfg-pilula" role="radiogroup" aria-label={rotulo}>
      {opcoes.map((o) => {
        const marcada = o.id === valor;
        return (
          <button key={o.id} type="button" role="radio" aria-checked={marcada}
            className={'estoque-sim-nao-op' + (marcada ? ' is-on' : '') + (o.classe ? ' ' + o.classe : '')}
            onClick={() => { if (!marcada) escolher(o.id); }}>
            {o.amostra && (
              <span className="mc-um-paleta-amostra" aria-hidden="true">
                {o.amostra.map((c, i) => <i key={i} style={{ background: c }} />)}
              </span>
            )}
            {en ? o.en : o.pt}
          </button>
        );
      })}
    </div>
  );
  const linha = (nome, frase, controle) => (
    <div className="cfg-linha">
      <div className="cfg-linha-txt">
        <span className="cfg-linha-nome">{nome}</span>
        <span className="cfg-linha-frase">{frase}</span>
      </div>
      <div className="cfg-linha-ctrl">{controle}</div>
    </div>
  );
  const abrir = (icone, rotulo, onClick) => (
    <button type="button" className="btn-ghost cfg-abrir" onClick={onClick}>
      <i className={'ti ' + icone} aria-hidden="true" />{rotulo}
    </button>
  );
  const modo = modoNotificacaoValido(modoNotificacao);
  /* Testes de combate, Imagens e a Conferência das magias são do dono do
     sistema, não de todo Mestre (15/11/2026: Nobres e Conselheiros também
     mestram, e a Conferência é uma página privada do Imperador). */
  const ferramentasMestre = profile === 'master' && ehImperador;
  return (
    <Janela title={en ? 'Settings' : 'Configurações'} lang={lang} size="full" extraClass="cfg-modal" onClose={onClose}>
      <section className="cfg-grupo" aria-label={en ? 'Preferences' : 'Preferências'}>
        <h4 className="mn-rotulo cfg-grupo-cab">{en ? 'Preferences' : 'Preferências'}</h4>
        {onSetPaleta && linha(en ? 'Palette' : 'Paleta',
          en ? 'The colors of the whole Menestrel.' : 'As cores de todo o Menestrel.',
          pilula(en ? 'Palette' : 'Paleta', PALETAS, paleta, onSetPaleta))}
        {/* A fonte dos títulos (15/11/2026): Spectral, a de sempre, ou Goudy. Cada
            opção escrita na própria fonte, para a escolha se ver. */}
        {onSetFonte && linha(en ? 'Font' : 'Fonte',
          en ? 'The lettering of titles and of the Menestrel name.' : 'A letra dos títulos e do nome Menestrel.',
          pilula(en ? 'Font' : 'Fonte', FONTES.map((f) => ({ ...f, classe: 'cfg-fonte-' + f.id })), fonte, onSetFonte))}
        {linha(en ? 'Language' : 'Idioma',
          en ? 'The language of menus and messages.' : 'A língua dos menus e das mensagens.',
          pilula(en ? 'Language' : 'Idioma', [
            { id: 'pt', pt: 'Português', en: 'Português' },
            { id: 'en', pt: 'English', en: 'English' },
          ], lang, setLang))}
        {linha(en ? 'Notifications' : 'Notificações',
          modo === 'escondido'
            ? (en ? 'Nothing pops up on screen. Read them under Notifications, in the side menu.'
                  : 'Nada aparece na tela. Veja em Notificações, no menu lateral.')
            : (en ? 'Each notification shows at the bottom of the screen for a few seconds.'
                  : 'Cada notificação aparece no pé da tela por alguns segundos.'),
          pilula(en ? 'Notifications' : 'Notificações', MODOS_NOTIFICACAO, modo, onSetModoNotificacao))}
      </section>

      {/* Perfil (Mestre / Jogador) — só o administrador troca (23/10/2026). */}
      {podeTrocarPerfil && onSetProfile && (
        <section className="cfg-grupo" aria-label={en ? 'Account' : 'Conta'}>
          <h4 className="mn-rotulo cfg-grupo-cab">{en ? 'Account' : 'Conta'}</h4>
          {linha(en ? 'Role' : 'Perfil',
            en ? 'See the Menestrel as the Game Master or as a Player.' : 'Ver o Menestrel como Mestre ou como Jogador.',
            pilula(en ? 'Role' : 'Perfil', [
              { id: 'master', pt: 'Mestre', en: 'Master' },
              { id: 'player', pt: 'Jogador', en: 'Player' },
            ], profile, onSetProfile))}
        </section>
      )}

      {/* O IMPERADOR (15/11/2026): as contas — quem é Plebeu, Nobre ou
          Conselheiro, e até quando vale o Nobre. Só o Imperador vê; o banco
          recusa os outros do mesmo jeito (ver 10-shell/contas.jsx). */}
      {onContas && (
        <section className="cfg-grupo" aria-label={en ? 'Emperor' : 'Imperador'}>
          <h4 className="mn-rotulo cfg-grupo-cab">{en ? 'Emperor' : 'Imperador'}</h4>
          {linha(en ? 'Accounts' : 'Contas',
            en ? 'Who is a Commoner, a Noble or a Counselor, and until when each Noble lasts.'
               : 'Quem é Plebeu, Nobre ou Conselheiro, e até quando vale cada Nobre.',
            abrir('ti-users', en ? 'Open' : 'Abrir', onContas))}
        </section>
      )}

      {/* As ferramentas do Mestre — só ele vê: Testes de combate (06/11/2026)
          e Imagens (26/10/2026), a galeria das pinturas, pauta de produção. */}
      {ferramentasMestre && (
        <section className="cfg-grupo" aria-label={en ? 'Game Master' : 'Mestre'}>
          <h4 className="mn-rotulo cfg-grupo-cab">{en ? 'Game Master' : 'Mestre'}</h4>
          {onTestesCombate && linha(en ? 'Combat tests' : 'Testes de combate',
            en ? 'Simulated battles, to check the balance of the fights.' : 'Batalhas simuladas, para conferir o equilíbrio das lutas.',
            abrir('ti-swords', en ? 'Open' : 'Abrir', onTestesCombate))}
          {onImagens && linha(en ? 'Images' : 'Imagens',
            en ? 'The gallery of the system paintings.' : 'A galeria das pinturas do sistema.',
            abrir('ti-photo', en ? 'Open' : 'Abrir', onImagens))}
          {/* A CONFERÊNCIA DAS MAGIAS (11/11/2026, usuário: "incluir abaixo de
              testes de combate e imagens, a página de conferência das magias
              que estamos fazendo"). É a Reforma do Grimório, uma página do
              claude.ai que guarda as decisões lá mesmo — abre numa aba nova. */}
          {linha(en ? 'Spell review' : 'Conferência das magias',
            en ? 'The Grimoire Reform: what stays, what merges and what goes, and which profession gets each spell.'
               : 'A Reforma do Grimório: o que fica, o que entra em outra magia e o que sai, e a profissão de cada uma.',
            <a className="btn-ghost cfg-abrir" href={URL_CONFERENCIA_MAGIAS} target="_blank" rel="noopener noreferrer">
              <i className="ti ti-external-link" aria-hidden="true" />{en ? 'Open' : 'Abrir'}
            </a>)}
        </section>
      )}
    </Janela>
  );
}

// ── Tooltip local do AdminConsole ────────────────────────────────────────────
// useTooltip e Tooltip são definidos em 01-core mas não ficam no window.
// Como shell.jsx carrega antes de inventario/ficha, implementação local autônoma —
// mesmo padrão visual (.mn-tip + .mn-tip-title/.mn-tip-desc), sem dependência externa.
function useNavTooltip(delay) {
  const [tip, setTip] = React.useState(null);
  const timerRef = React.useRef(null);
  const abrirTip = React.useCallback((e, content) => {
    clearTimeout(timerRef.current);
    const rect = e.currentTarget.getBoundingClientRect();
    timerRef.current = setTimeout(() => {
      setTip({ rect, content });
    }, delay || 0);
  }, [delay]);
  const fecharTip = React.useCallback(() => {
    clearTimeout(timerRef.current);
    setTip(null);
  }, []);
  const manterTip = React.useCallback(() => {
    clearTimeout(timerRef.current);
  }, []);
  return [tip, abrirTip, fecharTip, manterTip];
}
/* ── NavMenuPainel — o submenu da barra lateral (26/09/2026) ──────────────
   A barra é só de ícones, então os grupos do ADMIN_MENU (Diário, Comércio,
   Treinamento) abrem um painel AO LADO dela: primeira coluna com os filhos do
   grupo; filho que também tem filhos (Magias, Técnicas, Habilidades) abre uma
   segunda coluna ao passar o mouse. Escolher uma folha navega e fecha. Clique
   fora ou Escape fecha sem navegar.

   TRÊS COLUNAS desde 29/09/2026: nó `navega` (ADMIN_MENU) navega no clique e
   abre a coluna seguinte no mouse — Magias (todas) › Básicas (só básicas) ›
   Mago (as básicas do Mago). Pelo teclado, a seta para a direita abre.

   Portal para #root: a .mc-sidebar tem backdrop-filter, e um position:fixed
   dentro dela seria posicionado — e recortado — por ela, não pela janela. */
function NavMenuPainel({ grupo, ancora, lang, folhaAtual, onEscolher, onFechar }) {
  const ref = useRef(null);
  const fecharRef = useRef(onFechar);
  useEffect(() => { fecharRef.current = onFechar; }, [onFechar]);
  const rot = (n) => (n.rotulo && (n.rotulo[lang] || n.rotulo.pt)) || '';
  // Em qualquer profundidade — e o próprio nó conta, quando ele é o destino.
  const contemAtual = (n) => !!folhaAtual && !!n.filhos && folhasDoMenu([n]).includes(folhaAtual);
  // Abre já no caminho da página atual ("Magias › Básicas", se estou nas Básicas do Mago).
  const subInicial = () => grupo.filhos.find(contemAtual) || null;
  const sub2Inicial = (de) => (de && de.filhos.find((n) => n.filhos && contemAtual(n))) || null;
  const [sub, setSub] = useState(subInicial);
  const [sub2, setSub2] = useState(() => sub2Inicial(subInicial()));
  useEffect(() => {
    const s1 = subInicial(); setSub(s1); setSub2(sub2Inicial(s1));
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [grupo]);

  const margem = 16;
  const [top, setTop] = useState(Math.max(margem, ancora.top - 8));
  /* Comércio tem 15 linhas: aberto pelo ícone de baixo, o painel passaria da
     janela. Depois de medir, sobe o quanto faltar — sem sair do topo. */
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const alto = el.getBoundingClientRect().height;
    const ideal = Math.max(margem, ancora.top - 8);
    setTop(Math.max(margem, Math.min(ideal, window.innerHeight - alto - margem)));
  }, [ancora, sub, sub2]);

  useEffect(() => {
    const onDown = (e) => {
      if (ref.current && ref.current.contains(e.target)) return;
      // O próprio ícone de grupo decide (abre outro ou fecha este) no seu clique.
      if (e.target.closest && e.target.closest('.mc-navgrupo')) return;
      fecharRef.current();
    };
    const onKey = (e) => { if (e.key === 'Escape') fecharRef.current(); };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); window.removeEventListener('keydown', onKey); };
  }, []);
  /* Teclado: o foco entra no painel ao abrir, no item da página atual se ele
     estiver à vista. Subgrupo NÃO abre por foco — só por mouse ou Enter —,
     senão este foco inicial abriria o primeiro subgrupo por cima do atual. */
  useEffect(() => {
    const el = ref.current;
    const alvo = el && (el.querySelector('.mc-menu-item.is-atual') || el.querySelector('.mc-menu-item'));
    if (alvo) alvo.focus();
  }, [grupo]);

  const chave = (n, i) => (n.secao || n.id || '') + ':' + (n.filtro || '') + ':' + i;
  const folha = (n, i) => (
    <button key={chave(n, i)} type="button" role="menuitem"
      className={'mc-menu-item' + (n === folhaAtual ? ' is-atual' : '')}
      aria-current={n === folhaAtual ? 'page' : undefined}
      onClick={() => onEscolher(n)}>
      <span>{rot(n)}</span>
    </button>
  );

  // Item que abre a coluna seguinte. Clique: navega se o nó é destino
  // (`navega`), senão só abre. Mouse e seta para a direita: abre.
  const pai = (n, i, abrir, aberto) => (
    <button key={chave(n, i)} type="button" role="menuitem"
      aria-haspopup="menu" aria-expanded={aberto}
      aria-current={n === folhaAtual ? 'page' : undefined}
      className={'mc-menu-item mc-menu-item--pai' + (aberto ? ' is-open' : '') + (contemAtual(n) ? ' is-atual' : '')}
      onMouseEnter={abrir}
      onClick={() => (n.navega ? onEscolher(n) : abrir())}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); abrir(); } }}>
      <span>{rot(n)}</span>
      <i className="ti ti-chevron-right" aria-hidden="true" />
    </button>
  );
  // Folha numa coluna fecha a coluna seguinte ao passar o mouse.
  const folhaQueFecha = (n, i, fechar) => (
    <div key={chave(n, i)} onMouseEnter={fechar}>{folha(n, i)}</div>
  );

  const painel = (
    <div className="menestrel-ui mc-menu-painel" ref={ref} role="menu" aria-label={rot(grupo)}
      style={{ top, left: ancora.right + 12, maxHeight: `calc(calc(100vh / var(--uz, 1)) - ${margem * 2}px)` }}>
      <div className="mc-menu-col">
        {/* Sem título em cima (26/09/2026: "remova o treinamento e deixe apenas
            os menus") — o nome do grupo segue no aria-label do painel. */}
        {grupo.filhos.map((n, i) => (n.filhos
          ? pai(n, i, () => { if (sub !== n) { setSub(n); setSub2(null); } }, sub === n)
          : folhaQueFecha(n, i, () => { setSub(null); setSub2(null); })))}
      </div>
      {sub && (
        <div className="mc-menu-col mc-menu-col--sub" role="menu" aria-label={rot(sub)}>
          {sub.filhos.map((n, i) => (n.filhos
            ? pai(n, i, () => setSub2(n), sub2 === n)
            : folhaQueFecha(n, i, () => setSub2(null))))}
        </div>
      )}
      {sub && sub2 && sub.filhos.includes(sub2) && (
        <div className="mc-menu-col mc-menu-col--sub mc-menu-col--sub2" role="menu" aria-label={rot(sub2)}>
          {sub2.filhos.map(folha)}
        </div>
      )}
    </div>
  );
  const alvo = document.getElementById('root') || document.body;
  return ReactDOM.createPortal(painel, alvo);
}

function NavTooltip({ tip, onEnter, onLeave, abaixo = false }) {
  if (!tip) return null;
  const { rect, content } = tip;
  /* Nos trilhos (23/10/2026): o balão padrão do sistema (.mn-tip), abaixo do
     botão — ao lado, ele cobria o botão vizinho do trilho. */
  if (abaixo) {
    const rotulo = typeof content === 'string' ? content : (content?.title || '');
    if (!rotulo) return null;
    return ReactDOM.createPortal(
      <div className="mn-tip" data-tip-abaixo=""
        style={{ left: rect.left + rect.width / 2, top: rect.bottom, zIndex: 9999, pointerEvents: 'none' }}>
        <div className="mn-tip-title">{rotulo}</div>
      </div>,
      (document.querySelector('#root .menestrel-ui.mc-root') || document.querySelector('#root .menestrel-ui')) || document.body
    );
  }
  const left = rect.right + 10;
  const top  = rect.top + rect.height / 2;
  // content pode ser string ou { title }
  const label = typeof content === 'string' ? content : (content?.title || '');
  if (!label) return null;
  /* CONTRASTE (16/09/2026): "o fundo está muito parecido com o fundo do site".
     Estava mesmo — #141009 contra a página #15120C é a mesma cor a olho nu, e
     não havia borda nem sombra para desenhar a silhueta.

     Veste a mesma pele que o .mn-tip recebeu e que .at-panel/.cdj-mesa-lista já
     usavam: quase preto, aro castanho e sombra funda. As duas famílias de
     tooltip do projeto têm que combinar — o usuário não sabe (nem deve saber)
     que são componentes diferentes; o pill do clima usa esta, o slot do
     inventário usa a outra. Por isso o fundo OPACO de 17/09/2026 chegou aqui
     junto com o do CSS: ver o comentário de .mn-tip em index.css.

     As cores vivem em constantes porque a seta repete as duas, e seta fora de
     sincronia com o balão é o defeito clássico deste arranjo. */
  const TIP_FUNDO = 'var(--p-fundo)';
  const TIP_ARO   = 'rgba(var(--bronze-rgb),0.35)';
  return ReactDOM.createPortal(
    <div
      style={{
        position: 'fixed', left, top, transform: 'translateY(-50%)',
        zIndex: 9999,
        background: TIP_FUNDO,
        border: '1px solid ' + TIP_ARO, boxShadow: '0 8px 32px rgba(0,0,0,0.55)',
        borderRadius: 6, padding: '10px 12px',
        pointerEvents: 'none', whiteSpace: 'nowrap',
        animation: 'fpItemTipIn .12s ease-out',
        fontFamily: "var(--font-body)", fontSize: 'var(--fs-xs)', color: 'var(--tinta)',
      }}
    >
      {/* Seta apontando para a esquerda — duas camadas: a de trás (6px) faz o
          contorno, a da frente (5px) o miolo, senão o bico sai sem aro. */}
      <div style={{
        position: 'absolute', right: '100%', top: '50%', transform: 'translateY(-50%)',
        borderWidth: 6, borderStyle: 'solid',
        borderColor: 'transparent ' + TIP_ARO + ' transparent transparent',
        width: 0, height: 0,
      }} />
      <div style={{
        position: 'absolute', right: '100%', top: '50%', transform: 'translateY(-50%)',
        borderWidth: 5, borderStyle: 'solid',
        borderColor: 'transparent ' + TIP_FUNDO + ' transparent transparent',
        width: 0, height: 0,
      }} />
      {label}
    </div>,
    document.body
  );
}

/* ============================== [9] CentralMensagens — feed retrátil de eventos da mesa ==============================
   Notifica TODOS na mesma mesa (Mestre + Jogadores) sobre avisos/ações
   uns dos outros (ex.: "Victor usou Alfabetização (Médio) e obteve uma
   falha."). Aparece em qualquer tela do AdminConsole, montada uma única
   vez fora do switch de seções — para ambos os perfis (ver chamada no
   fim do AdminConsole).

   ESTADO ATUAL: dados reais via Supabase. Histórico vem de
   listar_eventos_mesa(historiaId) (RPC, SECURITY DEFINER — já valida
   que o usuário é Mestre da história ou tem PJ vinculado); eventos novos
   chegam por Realtime (subscrição em mesa_log filtrada por historia_id).
   Quem GRAVA evento usa registrar_evento_mesa (RPC) — ver
   src/11-ficha/ficha.jsx (aoResolverTesteHabilidade) para o primeiro
   produtor real (teste de habilidade).

   Sem historiaId (Mestre sem mesa selecionada, ou Jogador sem PJ
   vinculado a uma história) o componente não monta nada — não tem o
   que mostrar.

   Tipos de evento (`tipo`) — mesmo enum da tabela mesa_log:
   magia, ataque, tecnica, item, teste, sistema, aviso.

   Comportamento (27/09/2026 — a gaveta do rodapé saiu):
   - Sino flutuante (canto inferior direito) com badge de não-lidas (e dos
     pedidos esperando o Mestre).
   - Evento novo chega → um CARD no centro da tela, na cor da categoria
     (LOG_CATEGORIAS); o anterior sai com fade-out, e o card sai sozinho.
   - O sino abre o HISTÓRICO num modal (BestDetalheModal), em lista, com a
     fila de aprovação do Mestre no topo. Mais recente primeiro; as últimas
     100 (a tabela no banco não tem teto — ver listar_eventos_mesa).
   - Cada notificação fica no histórico por 12 horas e some sozinha ao
     completá-las (01/12/2026 — ver VIDA_NOTIFICACAO_MS).
*/
const MSG_TIPO_ICON = {
  magia: 'ti-meteor',
  ataque: 'ti-bow',
  tecnica: 'ti-sword',
  item: 'ti-backpack',
  teste: 'ti-icosahedron',
  sistema: 'ti-info-circle',
  aviso: 'ti-bell',
};

/* Eventos em DESTAQUE (15/09/2026): "Adicione no log da mesa com destaque
   quando um personagem evoluir um estágio." O evento marca `meta.destaque` e a
   linha ganha moldura dourada e o próprio ícone — subir de estágio acontece
   poucas vezes numa campanha e não pode passar batido no meio do feed. */
/* ── CATEGORIAS DO LOG, cada uma com a sua cor (27/09/2026) ──────────────
   "Cada tipo de log terá uma cor: Batalha: vermelho. Informativo: Azul. Crie
    os demais." (usuário). A categoria sai do `tipo` da mesa_log e do meta:
   tudo o que a batalha grava leva meta.batalha_id, então rodada, fuga,
   desistência e teste de combate caem em Batalha, qualquer que seja o tipo.
     batalha      vermelho  ataque, técnica e tudo com batalha_id
     magia        verde-água (arcano)
     item         verde     itens, compra e venda
     teste        âmbar     testes de habilidade fora da luta
     aviso        laranja   avisos
     informativo  azul      sistema (clima, relógio, atividade…)
     destaque     ouro      meta.destaque (subir de estágio) */
const LOG_CATEGORIAS = {
  /* A COR PELA AÇÃO (30/11/2026, usuário: "Mude a cor das notificações com
     base no tipo de ação, magia, técnica, ataque, etc."). Na luta, o ataque é
     vermelho, a técnica violeta, a magia verde-água, o teste âmbar e o item
     verde; o resto da batalha (rodada, fuga, falas) fica no bronze. */
  ataque:      { cor: '#D0583F', pt: 'Ataque',      en: 'Attack',  icone: 'ti-sword' },
  tecnica:     { cor: '#A784D8', pt: 'Técnica',     en: 'Technique', icone: 'ti-bolt' },
  batalha:     { cor: '#B8875A', pt: 'Batalha',     en: 'Battle',  icone: 'ti-swords' },
  magia:       { cor: '#4FB3A5', pt: 'Magia',       en: 'Magic',   icone: 'ti-meteor' },
  item:        { cor: '#7FB05A', pt: 'Item',        en: 'Item',    icone: 'ti-backpack' },
  teste:       { cor: '#D9A441', pt: 'Teste',       en: 'Test',    icone: 'ti-icosahedron' },
  aviso:       { cor: '#E07B39', pt: 'Aviso',       en: 'Warning', icone: 'ti-alert-triangle' },
  informativo: { cor: '#5B92CF', pt: 'Informativo', en: 'Info',    icone: 'ti-info-circle' },
  destaque:    { cor: '#E0BE68', pt: 'Destaque',    en: 'Highlight', icone: 'ti-star' },
};
function categoriaDoLog(tipo, meta) {
  const m = meta && typeof meta === 'object' ? meta : {};
  if (m.destaque) return 'destaque';
  if (tipo === 'ataque') return 'ataque';
  // O teste de técnica chega como 'teste' com meta.tipo_teste 'tecnica'.
  if (tipo === 'tecnica' || (tipo === 'teste' && m.tipo_teste === 'tecnica')) return 'tecnica';
  if (tipo === 'magia') return 'magia';
  if (tipo === 'item') return 'item';
  if (tipo === 'teste') return 'teste';
  if (tipo === 'aviso') return 'aviso';
  if (m.batalha_id != null) return 'batalha';
  return 'informativo';
}

/* A LINHA DO QUADRO (23/10/2026, modal de notificações no padrão novo): a
   hora e o texto, numa régua. Eram três sinais para a mesma coisa — a faixa
   colorida, o ícone e o rótulo "INFORMATIVO" em todas as linhas, em azul fora
   da paleta. A categoria só aparece quando diz algo (não em "Informativo"),
   em texto discreto; o aviso, em brasa. A data virou o cabeçalho do dia. */
/* ── O DETALHE DO MESTRE (11/11/2026) ────────────────────────────────────
   "Para o jogador ele vai ser mais sucinto (como é hoje), para o mestre será
    mais completo, informando bônus do dano por elemento, bônus de coluna,
    resultado do dado, etc." (usuário). Os números saem do meta do evento,
   que a batalha grava (metaDetalheDoGolpe, 12-batalha/batalha.jsx). Cada
   número é uma célula — rótulo em cima, valor embaixo —, e o bônus vai ao
   lado do valor, do mesmo tamanho e peso, só no tom: verde soma, brasa tira.
   Evento sem número nenhum (clima, relógio) não ganha célula. */
const NOME_ELEMENTO = {
  fogo: ['Fogo', 'Fire'], agua: ['Água', 'Water'], ar: ['Ar', 'Air'], terra: ['Terra', 'Earth'],
  luz: ['Luz', 'Light'], escuridao: ['Escuridão', 'Darkness'], trevas: ['Trevas', 'Darkness'],
};
function nomeDoElemento(el, lang) {
  const i = lang === 'en' ? 1 : 0;
  return String(el || '').split(',').map((x) => x.trim()).filter(Boolean).map((x) => {
    const k = x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return NOME_ELEMENTO[k] ? NOME_ELEMENTO[k][i] : x.charAt(0).toUpperCase() + x.slice(1);
  }).join(', ');
}
function detalheDoEvento(meta, lang) {
  const m = meta && typeof meta === 'object' ? meta : {};
  const en = lang === 'en';
  const num = (v) => v != null && v !== '' && Number.isFinite(Number(v));
  const sinal = (n) => (n > 0 ? '+' : '−') + Math.abs(n);
  const cel = [];
  if (num(m.forca_ataque) && num(m.forca_defesa)) {
    cel.push({ chave: 'forca', rotulo: en ? 'Attack × defense' : 'Ataque × defesa', valor: m.forca_ataque + ' × ' + m.forca_defesa });
  }
  if (num(m.coluna)) {
    const bonus = num(m.coluna_base) ? Number(m.coluna) - Number(m.coluna_base) : 0;
    cel.push({ chave: 'coluna', rotulo: en ? 'Column' : 'Coluna', valor: String(m.coluna),
      extra: bonus ? sinal(bonus) : null, tom: bonus > 0 ? 'bom' : 'ruim' });
  }
  if (num(m.d20)) cel.push({ chave: 'd20', rotulo: en ? 'Die' : 'Dado', valor: String(m.d20) });
  const resultado = m.resultado_nome
    || (m.resultado === 'resistiu' ? (en ? 'Resisted' : 'Resistiu')
      : (m.forca_ataque != null && m.resultado ? (en ? 'Did not resist' : 'Não resistiu') : null));
  if (resultado) cel.push({ chave: 'resultado', rotulo: en ? 'Result' : 'Resultado', valor: resultado });
  if (num(m.d20_critico)) cel.push({ chave: 'd20_critico', rotulo: en ? 'Critical die' : 'Dado do crítico', valor: String(m.d20_critico) });
  if (m.critico_resultado_nome) cel.push({ chave: 'critico', rotulo: en ? 'Critical' : 'Crítico', valor: m.critico_resultado_nome });
  if (num(m.dano) && (m.acao_nome || m.autor_nome)) {
    const pct = Number(m.bonus_elemental_pct) || 0;
    cel.push({ chave: 'dano', rotulo: en ? 'Damage' : 'Dano', valor: String(m.dano),
      extra: pct ? '+' + pct + '% ' + nomeDoElemento(m.elemento, lang) : null, tom: 'bom' });
  }
  if (num(m.custo_karma) && Number(m.custo_karma) > 0) cel.push({ chave: 'karma', rotulo: 'Karma', valor: String(m.custo_karma) });
  return cel;
}
function DetalheDoEvento({ meta, lang }) {
  const cel = detalheDoEvento(meta, lang);
  if (!cel.length) return null;
  return (
    <dl className="cm-detalhe">
      {cel.map((c) => (
        <div key={c.chave} className="cm-detalhe-cel">
          <dt className="mn-rotulo">{c.rotulo}</dt>
          <dd>
            {c.valor}
            {c.extra && <span className={'cm-detalhe-extra is-' + c.tom}>{c.extra}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function MensagemEvento({ msg, lang, ehMestre = false }) {
  const cat = LOG_CATEGORIAS[msg.categoria] || LOG_CATEGORIAS.informativo;
  const categoria = msg.categoria || 'informativo';
  return (
    <div className={'cm-msg cm-msg--' + categoria + (msg.destaque ? ' cm-msg--destaque' : '')}>
      <span className="cm-msg-hora">{msg.horaCurta || msg.hora}</span>
      <div className="cm-msg-body">
        {(categoria !== 'informativo' || msg.icone) && (
          <span className="cm-msg-cat">
            {/* Ícone só quando o evento pede um próprio (meta.icone). */}
            {msg.icone && <i className={'ti ' + msg.icone} aria-hidden="true" />}
            {categoria !== 'informativo' && (lang === 'en' ? cat.en : cat.pt)}
          </span>
        )}
        <span className="cm-msg-texto">{textoDoEvento(msg, ehMestre)}</span>
        <BotaoEstatisticas meta={msg.meta} lang={lang} />
        {ehMestre && <DetalheDoEvento meta={msg.meta} lang={lang} />}
      </div>
    </div>
  );
}
/* Os dias do quadro: "Hoje", "Ontem" ou a data. */
function rotuloDoDia(iso, lang) {
  const d = new Date(iso);
  const hoje = new Date();
  const ontem = new Date(); ontem.setDate(hoje.getDate() - 1);
  const mesmo = (a, b) => a.toDateString() === b.toDateString();
  if (mesmo(d, hoje)) return lang === 'en' ? 'Today' : 'Hoje';
  if (mesmo(d, ontem)) return lang === 'en' ? 'Yesterday' : 'Ontem';
  return d.toLocaleDateString(lang === 'en' ? 'en-US' : 'pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
}

/* ── O CARD NO CENTRO DA TELA (27/09/2026) ────────────────────────────────
   "Cada log será um card, que irá aparecer no centro da tela. Assim que um
    novo log aparecer, o log anterior desaparece com fade-out." Um card por
   evento que CHEGA (o histórico da carga não vira card). Ele também sai
   sozinho depois de alguns segundos, para não ficar sobre a mesa; e não
   pega clique — a tela embaixo continua usável. */
/* SEM TÍTULO (11/11/2026, usuário: "quero que ele não tenha título
   'Informativo' por exemplo"). A categoria segue na cor do filete e do
   ícone, que abre a linha do texto; o rótulo saiu. O Mestre ganha embaixo o
   detalhe dos números (DetalheDoEvento); o Jogador fica só com o texto. */
/* O fim da batalha traz as estatísticas no meta (29/11/2026): o botão reabre a
   janela delas (12-batalha/estatisticas-batalha.jsx), no card e no histórico. */
function BotaoEstatisticas({ meta, lang }) {
  if (!meta || !meta.estatisticas || typeof window.abrirEstatisticasBatalha !== 'function') return null;
  return (
    <button type="button" className="btn-ghost btn-sm cm-ver-estatisticas"
      onClick={() => window.abrirEstatisticasBatalha(meta.estatisticas)}>
      <i className="ti ti-chart-bar" aria-hidden="true" />
      {lang === 'en' ? 'See statistics' : 'Ver estatísticas'}
    </button>
  );
}

/* O TEXTO E A NARRAÇÃO NUM SÓ (29/11/2026, usuário: "você também pode unir os
   dois textos"). A narração do golpe (11/11/2026) continua só do Mestre; ela
   entra no mesmo parágrafo do fato, em vez de um segundo bloco abaixo. */
function textoDoEvento(m, ehMestre) {
  const t = (m && m.texto) || '';
  const n = ehMestre && m && m.meta && typeof m.meta.narracao === 'string' ? m.meta.narracao.trim() : '';
  return n ? (t ? t + ' ' + n : n) : t;
}

function LogCard({ msg, saindo, lang, ehMestre = false, extras = null }) {
  const cat = LOG_CATEGORIAS[msg.categoria] || LOG_CATEGORIAS.informativo;
  const iconClass = msg.icone || cat.icone;
  /* O lance resumido (29/11/2026): os eventos da mesma batalha que chegaram
     juntos viram linhas do mesmo card — até 4 à vista, o resto em "+N". */
  const mais = Array.isArray(extras) ? extras : [];
  const MAX_LINHAS = 4;
  const visiveis = mais.slice(0, MAX_LINHAS);
  const resto = mais.length - visiveis.length;
  return (
    <div className={'cm-card' + (saindo ? ' is-saindo' : '') + (mais.length ? ' cm-card--resumo' : '')} style={{ '--log-cor': cat.cor }}
      data-categoria={msg.categoria} role="status">
      <div className="cm-card-linha">
        <i className={'ti ' + iconClass} aria-hidden="true" />
        <p className="cm-card-texto">{textoDoEvento(msg, ehMestre)}</p>
      </div>
      {visiveis.map((m) => {
        const c2 = LOG_CATEGORIAS[m.categoria] || LOG_CATEGORIAS.informativo;
        return (
          <div key={m.id} className="cm-card-linha cm-card-linha--mais" style={{ '--log-cor': c2.cor }}>
            <i className={'ti ' + (m.icone || c2.icone)} aria-hidden="true" />
            <p className="cm-card-texto">{textoDoEvento(m, ehMestre)}</p>
          </div>
        );
      })}
      {resto > 0 && (
        <p className="cm-card-resto">{lang === 'en' ? `+${resto} more in notifications` : `+${resto} nas notificações`}</p>
      )}
      <BotaoEstatisticas meta={msg.meta} lang={lang} />
      {ehMestre && <DetalheDoEvento meta={msg.meta} lang={lang} />}
    </div>
  );
}

// Converte uma linha de mesa_log (banco) pro formato de exibição da gaveta.
function linhaParaMensagem(row, lang) {
  const dt = new Date(row.created_at);
  const locale = lang === 'en' ? 'en-US' : 'pt-BR';
  const dataHora = dt.toLocaleString(locale, {
    day: '2-digit', month: '2-digit', year: '2-digit',
    hour: '2-digit', minute: '2-digit',
  });
  const meta = (row.meta && typeof row.meta === 'object') ? row.meta : {};
  return {
    id: 'db-' + row.id,
    tipo: row.tipo,
    texto: row.texto,
    hora: dataHora,
    horaCurta: dt.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }),
    criadoEm: row.created_at,
    // Quem grava o evento decide o destaque e pode pedir um ícone próprio.
    destaque: !!meta.destaque,
    categoria: categoriaDoLog(row.tipo, meta),
    icone: typeof meta.icone === 'string' && /^ti-[a-z0-9-]+$/.test(meta.icone) ? meta.icone : null,
    // Os números do detalhe do Mestre (11/11/2026) — ver detalheDoEvento.
    meta,
  };
}

/* ============================================================
   FILA DE APROVAÇÃO DO MESTRE — degrau 2, 12/09/2026
   ============================================================
   "Magias que aplicam efeitos em outros jogadores precisam de aprovação do
   Mestre." — decisão do usuário.

   Isso não contorna a regra do banco: torna-a desnecessária de contornar. A
   política `personagens_update_own_or_vinculado` já autoriza o Mestre a
   escrever em todo protagonista da história dele, então a escrita acontece na
   sessão de alguém que JÁ PODIA. A alternativa seria uma RPC SECURITY DEFINER
   reimplementando em código quem pode conjurar em quem — uma segunda cópia de
   uma regra que o banco já enuncia. Ver docs/fora-de-combate.md §2.

   O que o Mestre vê: os pedidos abertos, com quem evocou, o quê, em quem. Ele
   aplica ou dispensa. A resposta é um SEGUNDO evento no log apontando para o
   primeiro (`meta.responde_pedido`), porque mesa_log é append-only — e assim o
   histórico da mesa guarda quem aprovou o quê.

   O karma JÁ FOI COBRADO do conjurador no momento da evocação, na linha dele.
   Aqui só pousa o efeito no alvo. ============================================================ */
function FilaAprovacaoMagia({ lang, historiaId, pedidos, onRespondido }) {
  const en = lang === 'en';
  const [ocupado, setOcupado] = useState(null);   // id do pedido em trânsito
  const [erro, setErro] = useState(null);
  /* RITUAL DE SANGUE (07/11/2026): "Aplicar" num pedido dele abre a janela
     em que o Mestre escolhe o conhecimento e o estágio (RitualDeSangueModal).
     O alvo do pedido é o próprio evocador — é nele que o roubo pousa. */
  const [ritualPedido, setRitualPedido] = useState(null);

  if (!pedidos || pedidos.length === 0) return null;

  const responderRitual = async (pedido, roubo) => {
    setOcupado(pedido.id);
    setErro(null);
    try {
      const { data: alvoPj, error: e1 } = await supabaseClient
        .from('personagens').select('id, estado_atual').eq('id', pedido.alvo_id).maybeSingle();
      if (e1 || !alvoPj) throw (e1 || new Error('evocador não encontrado'));
      const { data: hist } = await supabaseClient
        .from('historias').select('data_jogo_atual').eq('id', historiaId).maybeSingle();
      const novo = window.comConhecimentoRoubado(alvoPj.estado_atual, roubo, hist && hist.data_jogo_atual);
      const { error: e2 } = await supabaseClient
        .from('personagens').update({ estado_atual: novo }).eq('id', pedido.alvo_id);
      if (e2) throw e2;
      const quem = pedido.conjurador || pedido.alvo_nome;
      const tipoTxt = { habilidade: en ? 'skill' : 'a habilidade', magia: en ? 'spell' : 'a magia', tecnica: en ? 'technique' : 'a técnica' }[roubo.tipo];
      const texto = en
        ? `The GM gave ${quem} the ${tipoTxt} ${roubo.nome} at level ${roubo.nivel}${roubo.alvo ? `, stolen from ${roubo.alvo}` : ''}, by the Blood Ritual, for ten days.`
        : `O Mestre deu a ${quem} ${tipoTxt} ${roubo.nome} no estágio ${roubo.nivel}${roubo.alvo ? `, roubada de ${roubo.alvo}` : ''}, pelo Ritual de Sangue, por dez dias.`;
      const { error: e3 } = await supabaseClient.rpc('registrar_evento_mesa', {
        p_historia_id: historiaId,
        p_tipo: 'magia',
        p_texto: texto,
        p_meta: { responde_pedido: pedido.id, aplicado: true,
                  magia_key: pedido.magia_key, alvo_id: pedido.alvo_id, conhecimento_roubado: novo.conhecimento_roubado },
      });
      if (e3) throw e3;
      setRitualPedido(null);
      if (onRespondido) onRespondido();
    } finally {
      setOcupado(null);
    }
  };

  const responder = async (pedido, aplicar) => {
    setOcupado(pedido.id);
    setErro(null);
    try {
      let texto;
      if (aplicar) {
        /* Lê a ficha do alvo AGORA: o estado pode ter mudado entre a evocação
           e a aprovação, e aplicar sobre um retrato velho sobrescreveria o que
           aconteceu no meio. */
        const { data: alvoPj, error: e1 } = await supabaseClient
          .from('personagens').select('*').eq('id', pedido.alvo_id).maybeSingle();
        if (e1 || !alvoPj) throw (e1 || new Error('alvo não encontrado'));

        const { data: mag, error: e2 } = await supabaseClient
          .from('magias').select('*').eq('key', pedido.magia_key).maybeSingle();
        if (e2 || !mag) throw (e2 || new Error('magia não encontrada'));

        /* calcularFicha SEM catálogo de itens: EH, EF e Karma vêm dos
           atributos, e só a armadura dependeria do catálogo — que nenhuma
           magia instantânea toca. Evita carregar 747 itens para curar 20. */
        const fichaAlvo = calcularFicha(alvoPj, null,
          (alvoPj.estado_atual && alvoPj.estado_atual.condicoes) || null);
        const dv = fichaAlvo.derivadas || {};
        const maximos = {
          ef: Number(dv.energiaFisica) || 0,
          eh: Number(dv.energiaHeroica) || 0,
          ka: Number(dv.karmamax) || 0,
        };

        /* A MESMA porta da ficha (aplicarMagiaNoEstado, 01-core). Antes esta
           aprovação aplicava só o instantâneo: uma magia de calendário aprovada
           no colega curava e esquecia de ficar ativa. A data do jogo é lida
           AGORA, pelo mesmo motivo da ficha do alvo acima. */
        const { data: hist } = await supabaseClient
          .from('historias').select('data_jogo_atual').eq('id', historiaId).maybeSingle();
        const novo = aplicarMagiaNoEstado(alvoPj.estado_atual, mag, pedido.nivel, maximos,
          hist && hist.data_jogo_atual);
        if (novo !== alvoPj.estado_atual) {
          const { error: e3 } = await supabaseClient
            .from('personagens').update({ estado_atual: novo }).eq('id', pedido.alvo_id);
          if (e3) throw e3;
        }
        texto = en
          ? `The GM applied ${pedido.magia} level ${pedido.nivel} on ${pedido.alvo_nome}.`
          : `O Mestre aplicou ${pedido.magia} nível ${pedido.nivel} em ${pedido.alvo_nome}.`;
      } else {
        texto = en
          ? `The GM did not apply ${pedido.magia} on ${pedido.alvo_nome}.`
          : `O Mestre não aplicou ${pedido.magia} em ${pedido.alvo_nome}.`;
      }

      const { error: e4 } = await supabaseClient.rpc('registrar_evento_mesa', {
        p_historia_id: historiaId,
        p_tipo: 'magia',
        p_texto: texto,
        // `responde_pedido` é o que tira o pedido da fila — não há update em
        // mesa_log, e não deveria haver.
        p_meta: { responde_pedido: pedido.id, aplicado: !!aplicar,
                  magia_key: pedido.magia_key, alvo_id: pedido.alvo_id },
      });
      if (e4) throw e4;
      if (onRespondido) onRespondido();
    } catch (err) {
      setErro(err.message || String(err));
    } finally {
      setOcupado(null);
    }
  };

  return (
    <div className="cm-fila">
      <div className="cm-fila-titulo">
        <i className="ti ti-hand-stop" aria-hidden="true" />
        {en ? 'Waiting for you' : 'Esperando você'} · {pedidos.length}
      </div>
      {pedidos.map((p) => (
        <div key={p.id} className="cm-fila-item">
          <span className="cm-fila-texto">
            {p.conjurador ? `${p.conjurador} → ` : ''}
            <strong>{p.magia}</strong> {en ? 'lv' : 'nv'} {p.nivel}
            {p.alvo_nome ? ` · ${p.alvo_nome}` : ''}
          </span>
          <span className="cm-fila-acoes">
            <button type="button" className="btn-primary btn-sm"
              disabled={ocupado === p.id}
              onClick={() => (window.ehRitualDeSangue && window.ehRitualDeSangue(p.magia_key)
                ? setRitualPedido(p) : responder(p, true))}>
              {en ? 'Apply' : 'Aplicar'}
            </button>
            <button type="button" className="btn-ghost btn-sm"
              disabled={ocupado === p.id} onClick={() => responder(p, false)}>
              {en ? 'Dismiss' : 'Dispensar'}
            </button>
          </span>
        </div>
      ))}
      {erro && <div className="err-msg">{erro}</div>}
      {ritualPedido && window.RitualDeSangueModal && (
        <window.RitualDeSangueModal lang={lang}
          conjurador={ritualPedido.conjurador || ritualPedido.alvo_nome}
          nivelEvocado={ritualPedido.nivel}
          onConfirmar={(roubo) => responderRitual(ritualPedido, roubo)}
          onClose={() => setRitualPedido(null)} />
      )}
    </div>
  );
}

/* A FILA DE VENDAS (negociação com o Mestre) saiu em 27/09/2026: vender
   agora é publicar na loja da aventura (07-inventario/loja.jsx). */

/* O prazo de uma notificação no histórico do sino: 12 horas desde que foi
   gravada (01/12/2026). Sem data, fica — não há como contar o prazo. */
const VIDA_NOTIFICACAO_MS = 12 * 60 * 60 * 1000;
function dentroDasDozeHoras(row) {
  const t = row && row.created_at ? new Date(row.created_at).getTime() : NaN;
  return !Number.isFinite(t) || Date.now() - t < VIDA_NOTIFICACAO_MS;
}

function CentralMensagens({ lang, historiaId, sidebarLargura = 208, ehMestre = false, modoNotificacao = 'visivel' }) {
  /* MODO ESCONDIDO (11/11/2026): nenhum card na tela; o evento entra no
     histórico e no contador do menu lateral como sempre. A ref é porque quem
     entrega é a assinatura do Realtime, montada uma vez por mesa. */
  const escondido = modoNotificacao === 'escondido';
  const escondidoRef = React.useRef(escondido);
  escondidoRef.current = escondido;
  /* ONDE MORA O SINO (23/10/2026): "para os jogadores na ficha deles, para o
     mestre, no menu lateral esquerdo". O Jogador o tem na barra de ações da
     ficha; o Mestre, como item do menu lateral. Sem nenhum dos dois na tela,
     segue flutuando no canto. */
  /* 26/10/2026: o sino passou para o TRILHO DA CENA (data · local · hora ·
     clima), que está em toda tela da mesa — vale para Mestre e Jogador. Os
     alvos antigos (menu lateral do Mestre, barra da ficha do Jogador) ficam
     de reserva para quando o trilho não estiver na tela. */
  /* ── O SINO MORA NO MENU LATERAL (30/10/2026) ──────────────────────────
     "O botão de notificação, tanto para mestre como para jogador, vai sair do
     trilho e vai ficar no menu lateral esquerdo." (usuário)

     Até aqui ele pulava de casa conforme a tela — trilho da ficha, trilho da
     cena, menu lateral do Mestre como reserva — e cada mudança de tela o
     levava para outro lugar. O menu lateral está em toda tela da mesa, para
     os dois papéis: é a casa fixa. Sem ele na tela, segue o botão flutuante. */
  const alvoLateral = useAlvoPortal('mc-sino-lateral');
  const alvoBarra = alvoLateral;
  const [mensagens, setMensagens] = useState([]);
  // Linhas CRUAS do log — o `meta` que a fila de aprovação lê. As mensagens
  // acima são formato de exibição e perdem o meta de propósito.
  const [linhasCruas, setLinhasCruas] = useState([]);
  /* Só o Mestre tem fila, e só ela justifica varrer o log inteiro. Para o
     jogador o cálculo nem roda. */
  const pedidosAbertos = React.useMemo(
    () => (ehMestre && typeof pedidosDeMagiaAbertos === 'function'
      ? pedidosDeMagiaAbertos(linhasCruas) : []),
    [ehMestre, linhasCruas]
  );
  const [aberto, setAberto] = useState(false);   // o modal do histórico
  const [naoLidas, setNaoLidas] = useState(0);
  // Os cards no centro: o atual e, por um instante, o anterior saindo.
  const [cards, setCards] = useState([]);
  const cardTimersRef = React.useRef([]);
  const retrairTimeoutRef = React.useRef(null);
  const vistosRef = React.useRef(new Set()); // ids já inseridos — evita duplicar entre carga inicial e Realtime
  /* A CORTINA DA BATALHA (10/11/2026, usuário: "somente essa aprovação que vai
     aparecer o efeito do golpe ou magia"). O evento de uma batalha aberta com
     a aprovação do Mestre (12-batalha/efeitos-da-vez.jsx marca o id em
     window.__menestrelCortinas) fica guardado aqui e só entra na revelação,
     um por vez, no compasso dos efeitos. Pedido ao Mestre nunca espera. */
  const seguradosRef = React.useRef([]);
  // AudioContext reutilizável. Criado (e desbloqueado) na primeira interação
  // do usuário com o FAB — browsers bloqueiam AudioContext sem gesto prévio.
  const audioCtxRef = React.useRef(null);

  // Limpa timeout pendente ao desmontar.
  useEffect(() => () => {
    if (retrairTimeoutRef.current) clearTimeout(retrairTimeoutRef.current);
    cardTimersRef.current.forEach(clearTimeout);
    if (audioCtxRef.current) { try { audioCtxRef.current.close(); } catch (_) {} }
  }, []);

  // Desbloqueia o AudioContext no primeiro clique em qualquer lugar da página.
  // Browsers exigem gesto do usuário — registrar no document garante que qualquer
  // interação (não só o FAB) seja suficiente para liberar o contexto.
  useEffect(() => {
    const desbloquear = () => {
      try {
        if (!audioCtxRef.current) {
          audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtxRef.current.state === 'suspended') {
          audioCtxRef.current.resume();
        }
      } catch (_) {}
      // Remove o listener após o primeiro clique — não precisa mais.
      document.removeEventListener('click', desbloquear);
    };
    document.addEventListener('click', desbloquear);
    return () => document.removeEventListener('click', desbloquear);
  }, []);

  // Toca dois beeps curtos estilo notificação de sistema (notebook).
  // Beep 1: 1046 Hz (Dó5), Beep 2: 1318 Hz (Mi5) — intervalo de terça maior,
  // mesmo padrão de alertas do Windows/macOS. Cada beep: attack 5ms, sustain
  // 80ms, release 40ms. Volume baixo (0.14) para não assustar.
  const tocarSino = () => {
    try {
      const ctx = audioCtxRef.current;
      if (!ctx || ctx.state !== 'running') return;
      const beep = (freq, startTime) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);
        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(0.14, startTime + 0.005);
        gain.gain.setValueAtTime(0.14, startTime + 0.085);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.125);
        osc.start(startTime);
        osc.stop(startTime + 0.13);
      };
      const t = ctx.currentTime;
      beep(1046, t);        // Dó5 — primeiro beep
      beep(1318, t + 0.16); // Mi5  — segundo beep (160ms depois)
    } catch (_) {}
  };

  const abrirHistorico = () => { setAberto(true); setNaoLidas(0); };
  /* A BATALHA PEDE O HISTÓRICO (08/11/2026, usuário: "Eu quero uma opção de
     ver as notificações na batalha"). Em tela cheia o menu lateral some, e o
     sino junto; a batalha tem o próprio sino no trilho e dispara este evento. */
  useEffect(() => {
    const abrir = () => { setAberto(true); setNaoLidas(0); };
    window.addEventListener('menestrel:abrir-notificacoes', abrir);
    return () => window.removeEventListener('menestrel:abrir-notificacoes', abrir);
  }, []);
  const fecharHistorico = () => setAberto(false);

  /* Chegou um evento: o card novo entra embaixo da pilha (09/11/2026,
     usuário: "mostre no máximo as 3 últimas mensagens antes de sumir"). Com
     MAX_CARDS à vista, o mais antigo começa a sumir (fade-out). Cada um sai
     sozinho em CARD_MS e é removido quando o fade acaba. */
  const CARD_MS = 6000, FADE_MS = 450, MAX_CARDS = 3;
  const removerDepoisDoFade = (ids) => {
    cardTimersRef.current.push(setTimeout(() => {
      setCards((prev) => prev.filter((c) => !(c.saindo && ids.has(c.msg.id))));
    }, FADE_MS));
  };
  /* ATÉ O MESTRE REVELAR (11/11/2026, usuário: "O modal de notificação vai
     ficar ativo até o mestre revelar a ação"). O card de um evento de batalha
     com revelação (a tela dela marca o id em window.__menestrelRevelacao, ver
     12-batalha/efeitos-da-vez.jsx) não some no tempo: fica PRESO até chegar
     'menestrel:revelacao' daquela batalha. O que a própria revelação solta
     (`liberado`) segue o tempo de sempre. A pilha de 3 continua valendo. */
  /* UM CARD POR LANCE DA BATALHA (29/11/2026, usuário: "No campo de batalha,
     summarize a notificação ao invés de enviar várias ao mesmo tempo"). O que
     chega da MESMA batalha até JUNTAR_MS depois do card aberto entra nele como
     mais uma linha (extras), e o card estica o tempo na tela. Fora da batalha,
     um card por evento, como antes. */
  const JUNTAR_MS = 2500;
  /* Sem relógio: cada evento ganha um número (seqCardRef), o card guarda o do
     último que entrou nele (ultimo), e o tempo de um evento só tira o card da
     tela se nenhum outro tiver entrado depois. A janela de juntar (juntando)
     fecha JUNTAR_MS depois de o card abrir. O que a revelação solta no compasso
     dos efeitos (liberado) não se junta: cada um é um passo. */
  const seqCardRef = React.useRef(0);
  const expirarCard = (n) => {
    setCards((prev) => prev.map((c) => (!c.saindo && !c.preso && c.ultimo === n ? { ...c, saindo: true } : c)));
    // O fim do fade, agendado AQUI (fora da atualização de estado, que o React roda depois).
    cardTimersRef.current.push(setTimeout(() => {
      setCards((prev) => prev.filter((c) => !(c.saindo && c.ultimo === n)));
    }, FADE_MS));
  };
  const mostrarCard = (msg, liberado = false) => {
    const bid = msg.meta && msg.meta.batalha_id != null ? String(msg.meta.batalha_id) : null;
    const rev = window.__menestrelRevelacao;
    const preso = !liberado && !!bid && !!rev && rev.has(bid);
    const n = ++seqCardRef.current;
    setCards((prev) => {
      if (bid && !liberado) {
        const alvo = [...prev].reverse().find((c) => !c.saindo && c.bid === bid && c.preso === preso && c.juntando);
        if (alvo) return prev.map((c) => (c === alvo ? { ...c, extras: [...(c.extras || []), msg], ultimo: n } : c));
      }
      const vivos = prev.filter((c) => !c.saindo);
      const sobra = Math.max(0, vivos.length - (MAX_CARDS - 1));
      const sair = new Set(vivos.slice(0, sobra).map((c) => c.msg.id));
      if (sair.size) removerDepoisDoFade(sair);
      return [...prev.map((c) => (sair.has(c.msg.id) ? { ...c, saindo: true } : c)),
        { msg, saindo: false, preso, bid, juntando: !!bid && !liberado, abriu: n, ultimo: n }];
    });
    if (bid && !liberado) {
      cardTimersRef.current.push(setTimeout(() => setCards((prev) => prev.map((c) => (c.abriu === n ? { ...c, juntando: false } : c))), JUNTAR_MS));
    }
    if (!preso) {
      cardTimersRef.current.push(setTimeout(() => expirarCard(n), CARD_MS));
    }
    /* A PAUSA DO AUTOMÁTICO (09/11/2026, usuário: "Adicione no modo
       automático, uma pausa entre cada notificação, para o mestre ler e
       narrar"). A batalha não age de novo enquanto a última notificação não
       cumpriu o seu tempo na tela — ver o efeito do modo automático. */
    window.__menestrelCardAte = Date.now() + CARD_MS;
    window.dispatchEvent(new Event('menestrel:card-mostrado'));
  };

  // Carrega histórico (listar_eventos_mesa) e assina Realtime sempre que a
  // mesa (historiaId) muda — troca de mesa do Mestre, ou troca de PJ ativo
  // do Jogador. Limpa estado e desfaz a assinatura anterior antes de montar a nova.
  useEffect(() => {
    vistosRef.current = new Set();
    setMensagens([]);
    setNaoLidas(0);
    setAberto(false);
    setCards([]);
    if (!historiaId) return undefined;

    let cancel = false;
    let abriu = false;   // a primeira leitura já veio?
    /* Na montagem, a cada volta da rede ou da aba (aoVoltar, 05/12/2026) e
       cada vez que o tempo real entra no canal.

       O QUE SE PERDEU APARECE (22/12/2026, usuário: "As notificações da mesa
       não estão aparecendo para o mestre. Na verdade, estão demorando para
       aparecer."). Com a aba escondida a conexão cai e só volta com ela; o
       evento gravado no intervalo era relido calado, direto no histórico. Só
       a PRIMEIRA leitura é histórico: da segunda em diante, linha nova é
       notificação atrasada e entra pela mesma porta do tempo real. */
    const carregarEventosDaMesa = async () => {
      const { data, error } = await supabaseClient.rpc('listar_eventos_mesa', { p_historia_id: historiaId });
      if (cancel || error || !data) return;
      if (abriu) {
        const perdidas = data.filter((row) => !vistosRef.current.has(row.id) && dentroDasDozeHoras(row))
          .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
        // A RPC traz também a arena dos outros, que o tempo real não entrega.
        const daMesa = perdidas.filter((row) => !(row.meta && row.meta.arena_dono));
        // Um sino só, e card só para as últimas: as outras contam e ficam no histórico.
        daMesa.forEach((row, i) => receber(row, i > 0, i < daMesa.length - MAX_CARDS));
        return;
      }
      abriu = true;
      data.forEach((row) => vistosRef.current.add(row.id));
      // O modal do sino mostra as últimas 100 (antes a gaveta mostrava 20).
      const ordenado = [...data].filter(dentroDasDozeHoras)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 100);
      setMensagens(ordenado.map((row) => linhaParaMensagem(row, lang)));
      /* A FILA DO MESTRE (degrau 2, 12/09/2026). Varre o log INTEIRO, não só
         as 20 da janela: um pedido feito há meia hora continua esperando, e
         sumir da lista não o resolve. Ver pedidosDeMagiaAbertos. */
      setLinhasCruas(data);
    };
    carregarEventosDaMesa();
    const pararDeVoltar = window.aoVoltar(carregarEventosDaMesa);

    const channel = supabaseClient
      .channel('mesa_log_' + historiaId + '_' + Math.random().toString(36).slice(2))
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'mesa_log',
        filter: 'historia_id=eq.' + historiaId,
      }, (payload) => receber(payload.new))
      // Entrou (ou reentrou) no canal: relê o que foi gravado enquanto estava fora.
      .subscribe((status) => { if (status === 'SUBSCRIBED' && !cancel) carregarEventosDaMesa(); });

    // A porta de todo evento novo: o do tempo real e o que se perdeu na queda.
    function receber(row, semSino, semCard) {
      if (!row || vistosRef.current.has(row.id)) return;
      vistosRef.current.add(row.id);
      const msg = linhaParaMensagem(row, lang);
      const meta = (row.meta && typeof row.meta === 'object') ? row.meta : {};
      const bid = meta.batalha_id != null ? String(meta.batalha_id) : null;
      const cortinas = window.__menestrelCortinas;
      if (bid && cortinas && cortinas.has(bid) && meta.motivo !== 'aprovacao_mestre') {
        seguradosRef.current.push({ row, msg, bid });
        return;
      }
      entregar(row, msg, semSino, false, semCard);
    }

    /* A revelação solta o que estava guardado daquela batalha: o primeiro na
       hora, os outros no intervalo dos efeitos (0 = tudo junto, a tela saiu). */
    const soltar = (ev) => {
      const d = (ev && ev.detail) || {};
      // Os cards presos desta batalha saem: o Mestre revelou (11/11/2026).
      const idBat = String(d.batalhaId);
      setCards((prev) => {
        const sair = new Set(prev.filter((c) => c.preso && !c.saindo && c.bid === idBat).map((c) => c.msg.id));
        if (!sair.size) return prev;
        removerDepoisDoFade(sair);
        return prev.map((c) => (sair.has(c.msg.id) ? { ...c, saindo: true, preso: false } : c));
      });
      const meus = seguradosRef.current.filter((s) => s.bid === String(d.batalhaId));
      if (!meus.length) return;
      seguradosRef.current = seguradosRef.current.filter((s) => s.bid !== String(d.batalhaId));
      const passo = Number(d.intervalo) || 0;
      meus.forEach((s, i) => {
        if (!passo || i === 0) entregar(s.row, s.msg, i > 0, true);
        else cardTimersRef.current.push(setTimeout(() => entregar(s.row, s.msg, true, true), i * passo));
      });
    };
    window.addEventListener('menestrel:revelacao', soltar);

    function entregar(row, msg, semSino, liberado = false, semCard = false) {
        setMensagens((prev) => [msg, ...prev].slice(0, 100));
        // A fila acompanha em tempo real: um pedido novo aparece para o
        // Mestre sem recarregar, e a resposta some da fila do mesmo jeito.
        setLinhasCruas((prev) => [...prev, row]);
        setNaoLidas((n) => n + 1);
        if (!semSino) tocarSino(); // sino suave — AudioContext já desbloqueado pelo FAB
        if (semCard) return;
        /* A FALA DO COMBATENTE VIRA BALÃO (30/11/2026, usuário: "As falas dos
           combatentes devem aparecer em um balão no próprio campo de batalha,
           saindo do seu avatar"). O tabuleiro desenha (12-batalha/tabuleiro.jsx,
           'menestrel:fala'); o card no pé da tela não sai. O histórico do sino
           continua com ela. */
        const metaF = (row.meta && typeof row.meta === 'object') ? row.meta : {};
        if (metaF.fala && metaF.autor_inst_id) {
          const m = /“([^”]*)”/.exec(String(row.texto || ''));
          const frase = metaF.frase || (m ? m[1] : String(row.texto || ''));
          window.dispatchEvent(new CustomEvent('menestrel:fala', {
            detail: { instId: metaF.autor_inst_id, texto: frase, gesto: !!metaF.gesto, batalhaId: metaF.batalha_id },
          }));
          return;
        }
        // O card no pé da tela (27/09/2026) — só no modo visível (11/11/2026).
        if (!escondidoRef.current) mostrarCard(msg, liberado);
    }

    return () => {
      cancel = true; pararDeVoltar(); supabaseClient.removeChannel(channel);
      window.removeEventListener('menestrel:revelacao', soltar);
      seguradosRef.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historiaId, lang]);

  /* SOMEM UMA A UMA AOS 12 HORAS (01/12/2026, usuário: "As mensagens de
     notificações ficam salvas no máximo por 12 horas, isso quer dizer que à
     medida que elas alcancem exatamente 12 horas, elas vão sumindo uma por
     uma"). Um só relógio, marcado para o instante em que a mais antiga
     completa 12 horas; ela sai, a lista muda e o relógio se arma de novo para
     a próxima. Só o histórico do sino perde a linha: a fila de pedidos do
     Mestre (linhasCruas) continua lendo o log inteiro, porque um pedido sem
     resposta não se resolve por ter envelhecido. */
  useEffect(() => {
    if (!mensagens.length) return undefined;
    const maisVelha = mensagens.reduce((min, m) => {
      const t = m.criadoEm ? new Date(m.criadoEm).getTime() : NaN;
      return Number.isFinite(t) && t < min ? t : min;
    }, Infinity);
    if (!Number.isFinite(maisVelha)) return undefined;
    const espera = Math.max(0, maisVelha + VIDA_NOTIFICACAO_MS - Date.now());
    const t = setTimeout(() => {
      const viva = (m) => dentroDasDozeHoras({ created_at: m.criadoEm });
      setMensagens((prev) => prev.filter(viva));
      // Não lida que venceu sai da conta do contador também.
      setNaoLidas((n) => Math.min(n, mensagens.filter(viva).length));
    }, espera);
    return () => clearTimeout(t);
  }, [mensagens]);

  // Escondeu com cards à vista: saem junto, sem esperar o tempo deles.
  useEffect(() => { if (escondido) setCards([]); }, [escondido]);
  /* O AVISO DE AÇÃO (05/12/2026): avisarNaTela (01-core/helpers) manda o
     texto para cá, e ele sai no cartão das notificações — erro como aviso
     (brasa), o resto como informativo. É local: não entra no histórico do
     sino nem conta como não lida, e aparece mesmo com as notificações da
     mesa escondidas, porque responde a um clique de quem está olhando. */
  const mostrarCardRef = useRef(null);
  mostrarCardRef.current = mostrarCard;
  useEffect(() => {
    let n = 0;
    const aoAvisar = (ev) => {
      const d = (ev && ev.detail) || {};
      if (!d.texto || !mostrarCardRef.current) return;
      n += 1;
      mostrarCardRef.current(linhaParaMensagem({
        id: 'local-' + Date.now() + '-' + n, tipo: d.tipo === 'ok' ? 'sistema' : 'aviso',
        texto: d.texto, created_at: new Date().toISOString(), meta: {},
      }, lang), true);
    };
    window.addEventListener('menestrel:aviso-local', aoAvisar);
    return () => window.removeEventListener('menestrel:aviso-local', aoAvisar);
  }, [lang]);

  if (!historiaId) return null; // sem mesa resolvida — nada pra acompanhar

  const Janela = window.BestDetalheModal;
  const en = lang === 'en';
  const qtdSino = Math.max(naoLidas, pedidosAbertos.length);
  const rotuloSino = en ? 'Notifications' : 'Notificações';
  /* A linha de menu, como os outros destinos do menu lateral. O contador é
     <b>, e não <span>: com o menu recolhido, todo `.mc-navitem > span` some
     (é o nome do item), e o contador tem de continuar à vista no ícone. */
  const sinoNaBarra = alvoLateral ? ReactDOM.createPortal(
    <button type="button" className={'mc-navitem cm-nav' + (aberto ? ' is-aberto' : '')}
      onClick={() => (aberto ? fecharHistorico() : abrirHistorico())}
      aria-label={rotuloSino} aria-expanded={aberto}>
      <i className="ti ti-bell" aria-hidden="true" />
      <span>{rotuloSino}</span>
      {qtdSino > 0 && <b className="cm-nav-badge">{qtdSino > 9 ? '9+' : qtdSino}</b>}
    </button>, alvoLateral) : null;
  return (
    <div className="menestrel-ui cm-root" style={{ '--cm-sidebar': sidebarLargura + 'px' }}>
      {/* O card do evento que acabou de chegar, no centro da área da página. */}
      <div className="cm-cards" aria-live="polite">
        {cards.map((c) => <LogCard key={c.msg.id} msg={c.msg} extras={c.extras} saindo={c.saindo} lang={lang} ehMestre={ehMestre} />)}
      </div>

      {/* O sino abre o HISTÓRICO num modal (27/09/2026): "Ao clicar o ícone
          do sino para ver os logs antigos, abrir um modal com os logs em lista." */}
      {sinoNaBarra}
      {!alvoBarra && <button
        type="button"
        className={'cm-fab' + (aberto ? ' is-active' : '')}
        onClick={() => (aberto ? fecharHistorico() : abrirHistorico())}
        aria-label={en ? 'Notifications' : 'Notificações'}
        aria-expanded={aberto}
      >
        <i className="ti ti-bell" aria-hidden="true" />
        {(naoLidas > 0 || pedidosAbertos.length > 0) && (
          <span className="cm-fab-badge">{Math.max(naoLidas, pedidosAbertos.length) > 9 ? '9+' : Math.max(naoLidas, pedidosAbertos.length)}</span>
        )}
      </button>}

      {aberto && Janela && (
        <Janela
          title={en ? 'Notifications' : 'Notificações'}
          lang={lang}
          onClose={fecharHistorico}>
          <div className="cm-log-lista" role="log" aria-label={en ? 'Notifications' : 'Notificações'}>
            {/* A fila do Mestre vem antes: é a única coisa aqui que pede ação. */}
            {ehMestre && (
              <FilaAprovacaoMagia
                lang={lang}
                historiaId={historiaId}
                pedidos={pedidosAbertos}
                onRespondido={() => { /* o realtime traz a resposta e a fila encolhe */ }}
              />
            )}
            {mensagens.length === 0 ? (
              <div className="cm-empty">{en ? 'No messages yet.' : 'Nenhuma mensagem ainda.'}</div>
            ) : (
              mensagens.map((m, i) => {
                const dia = m.criadoEm ? rotuloDoDia(m.criadoEm, lang) : null;
                const anterior = i > 0 && mensagens[i - 1].criadoEm ? rotuloDoDia(mensagens[i - 1].criadoEm, lang) : null;
                return (
                  <React.Fragment key={m.id}>
                    {dia && dia !== anterior && <p className="cm-dia">{dia}</p>}
                    <MensagemEvento msg={m} lang={lang} ehMestre={ehMestre} />
                  </React.Fragment>
                );
              })
            )}
          </div>
        </Janela>
      )}
    </div>
  );
}

/* ============================== [9.4] Calendário Fantasy — feriados e visualizador ==============================
   FERIADOS_FANTASY: lista fixa de feriados do calendário do mundo.
   Formato: { dia, mes, nome }. Meses 1–12 são os meses normais; mês 13 é o
   mês especial "Cruine" (1 dia). Espelha FANTASY_MONTHS de 01-core.
*/
/* 08/11/2026: os feriados de Maira, Palier e Plandis saíram desta lista e
   vêm das ENTIDADES (01-core/entidades.jsx) — uma fonte só por feriado. O
   Festival de Renascimento de Maira estava em 3 do mês do Sangue; o livro diz
   "3º dia do mês da Rosa" (deuses.pdf, Maira), e passou para 3/10. */
const FERIADOS_ESTACOES = [
  /* Aqui ficam só as estações. Toda festa de deus ou de príncipe vem da
     ENTIDADE dela (01-core/entidades.jsx), com o nome do livro — uma fonte
     só por feriado: os deuses saíram daqui em 08 e 13/11/2026, e as duas
     festas de Morrigalti (Prisão Dourada e Retorno à Escuridão) em
     13/11/2026, quando ele virou entidade. */
  { dia:  5, mes:  2, nome: 'Solstício de Verão' },
  { dia:  5, mes:  5, nome: 'Equinócio de Outono' },
  { dia:  5, mes:  8, nome: 'Solstício de Inverno' },
  { dia:  6, mes: 11, nome: 'Equinócio de Primavera' },
];
const FERIADOS_FANTASY = [
  ...FERIADOS_ESTACOES,
  ...((typeof feriadosDasEntidades === 'function' ? feriadosDasEntidades
    : (typeof window !== 'undefined' && window.feriadosDasEntidades) || (() => []))()),
];
/* O CALENDÁRIO SEGUE AS ENTIDADES EDITADAS (15/11/2026, escolha do usuário:
   "Sim, o calendário segue"). Quem edita uma entidade é o admin, pela tela
   (13-diario/catalogo-mundo.jsx); quando o catálogo do banco chega ou muda,
   ele manda aqui os feriados de todas as entidades, e a lista é refeita NO
   LUGAR — quem já a leu (proximoFeriado, feriadosDoDia) vê a nova. */
function refazerFeriadosDoCalendario(dasEntidades) {
  FERIADOS_FANTASY.length = 0;
  FERIADOS_FANTASY.push(...FERIADOS_ESTACOES, ...(dasEntidades || []));
}

// Converte (dia, mes) em número sequencial dentro do ano fantasy.
// Assume meses 1–12 com 30 dias cada + mês 13 com 1 dia = 361 dias/ano.
// Usa FANTASY_MONTHS para dias reais se disponível (window global de 01-core).
function _diaDaData(dia, mes) {
  const meses = typeof FANTASY_MONTHS !== 'undefined' ? FANTASY_MONTHS : null;
  let acc = 0;
  for (let m = 1; m < mes; m++) {
    acc += (meses ? (meses[m - 1]?.dias || 30) : 30);
  }
  return acc + dia;
}

// Retorna o próximo feriado a partir de (dia, mes) — exclusive, ou seja,
// se hoje É feriado, retorna o PRÓXIMO (não o atual).
// Volta ao início do ano se não houver feriado nos meses restantes.
function proximoFeriado(dia, mes) {
  const hoje = _diaDaData(dia, mes);
  // Feriados ordenados por dia sequencial
  const ordenados = [...FERIADOS_FANTASY].sort((a, b) => _diaDaData(a.dia, a.mes) - _diaDaData(b.dia, b.mes));
  // Próximo estritamente depois de hoje
  const proximo = ordenados.find((f) => _diaDaData(f.dia, f.mes) > hoje);
  if (proximo) return proximo;
  // Nenhum encontrado → retorna o primeiro do próximo ano (volta ao início)
  return ordenados[0] || null;
}

// Retorna array com os nomes dos feriados de um dia/mês específico (pode haver mais de um)
function feriadosDoDia(dia, mes) {
  return FERIADOS_FANTASY.filter((f) => f.dia === dia && f.mes === mes).map((f) => f.nome);
}

/* ============================== [9.4a] O tempo da mesa vira evento no log ==============================
   "As mudanças de data, hora e condições climáticas devem ser informadas no
    log da aventura para todos. Quando a data mudar, informe quando houver um
    feriado naquele dia." (usuário, 20/09/2026)

   O log já existia (RPC registrar_evento_mesa → mesa_log → Realtime). O que
   nasce aqui são os TEXTOS, puros e testáveis sem montar tela nenhuma — ver
   10-shell/log-tempo-mesa.test.js.

   Os nomes dos feriados ficam em português mesmo na versão inglesa: são nomes
   próprios da ambientação, como Farzelo ou Cruine, não rótulos de interface. */

/* A data por extenso. Esta função existe para o log e a BARRA DO TOPO nunca
   divergirem — a barra escrevia isto inline no JSX, e duas formatações da
   mesma data em lugares diferentes é o tipo de coisa que ninguém percebe até
   estar errada. Data incompleta devolve string vazia: quem chama decide se
   isso vira evento ou silêncio. */
function rotuloDataJogo(data) {
  const dia = data && Number(data.dia);
  const mes = data && Number(data.mes);
  const ano = data && Number(data.ano);
  if (!Number.isFinite(dia) || !Number.isFinite(mes) || !Number.isFinite(ano)) return '';
  const mesData = FANTASY_MONTHS[mes - 1];
  if (!mesData) return '';
  const nomeMes = mesData.nome.replace(/^Mês /, '');
  const semana = calcDiaSemanaFantasy(ano, mes, dia);
  const semanaCap = semana.charAt(0).toUpperCase() + semana.slice(1).toLowerCase();
  return `${semanaCap}, ${dia} ${nomeMes} de ${ano}`;
}

/* O feriado entra na MESMA frase da data, e no plural quando há mais de um —
   dia 5 do Mês da Água tem dois. Anunciar só o primeiro esconderia metade do
   calendário, e é por isso que feriadosDoDia devolve array. */
function textoEventoData(data, en) {
  const rotulo = rotuloDataJogo(data);
  if (!rotulo) return '';
  const base = en ? `The adventure is now ${rotulo}.` : `A aventura agora é ${rotulo}.`;
  const feriados = feriadosDoDia(Number(data.dia), Number(data.mes));
  if (feriados.length === 0) return base;
  const lista = feriados.length === 1
    ? feriados[0]
    : feriados.slice(0, -1).join(', ') + (en ? ' and ' : ' e ') + feriados[feriados.length - 1];
  return base + (en ? ` Today is ${lista}.` : ` Hoje é ${lista}.`);
}

/* DE ONDE PARA ONDE (20/09/2026): "use 'O tempo mudou de 12h para 13h.'"

   Dizia só o destino. Quem lê o log da aventura depois não estava na mesa
   quando aconteceu — sem o ponto de partida, não dá para saber se passou uma
   hora ou doze, e é justamente isso que o desgaste por hora cobra.

   Mesa que ainda não tinha hora não tem "de onde", e a frase vira só o
   destino em vez de inventar um ponto de partida. */
/* "Agora são 13h da tarde." (27/09/2026, no lugar de "A hora da mesa agora é
   13h." e de "O tempo mudou de 12h para 13h."). O período do dia dá o
   contexto que o "de onde" dava; 0h e 12h viram meia-noite e meio-dia. */
function periodoDoDia(h, en) {
  if (h >= 1 && h <= 4) return en ? 'at night' : 'da madrugada';
  if (h >= 5 && h <= 11) return en ? 'in the morning' : 'da manhã';
  if (h >= 13 && h <= 17) return en ? 'in the afternoon' : 'da tarde';
  return en ? 'in the evening' : 'da noite';
}
/* A HORA POR EXTENSO (26/10/2026, pedido do usuário): "ao invés de 'Horário
   12h Dia' será 'Meio-Dia'". O balão do trilho diz a hora como o log já a
   diz — meia-noite, meio-dia, e o resto com o período (periodoDoDia acima),
   que é o vocabulário que o jogador já leu em "Agora são 13h da tarde". */
function horaPorExtenso(h, en) {
  const n = Number(h);
  if (!Number.isFinite(n)) return '';
  if (n === 0) return en ? 'Midnight' : 'Meia-Noite';
  if (n === 12) return en ? 'Noon' : 'Meio-Dia';
  return `${n}h ${periodoDoDia(n, en)}`;
}
function textoEventoHora(horaAnterior, horaNova, en) {
  const nova = Number(horaNova);
  if (!Number.isFinite(nova)) return '';
  const antes = Number(horaAnterior);
  if (Number.isFinite(antes) && antes === nova) return '';
  if (nova === 0) return en ? 'It is now midnight.' : 'Agora é meia-noite.';
  if (nova === 12) return en ? 'It is now noon.' : 'Agora é meio-dia.';
  if (en) return `It is now ${nova}h ${periodoDoDia(nova, true)}.`;
  return `${nova === 1 ? 'Agora é' : 'Agora são'} ${nova}h ${periodoDoDia(nova, false)}.`;
}

/* ── O RELÓGIO ANDA COM A BATALHA (14/11/2026) ─────────────────────────────
   "Esse cálculo pode ser usado para passar o tempo de forma automática depois
   da batalha" (usuário). Ao encerrar, o Mestre confirma "Avançar 25 min" e a
   duração da luta (30 s × combatentes por rodada, 12-batalha) entra aqui.

   MINUTOS POR DENTRO: `data_jogo_atual.minuto` guarda o que a hora cheia não
   mostra — o pill segue só com a hora (decisão de 20/09/2026). Duas lutas de
   30 min somam uma hora. A fome e a sede seguem cobrando HORA CHEIA
   (horasEntre conta as horas cruzadas), então 13h40 → 14h10 cobra uma.

   Quem cobra é o CardDataJogoAtual, que tem a máquina do desgaste. Montado
   (tela da mesa), ele se registra em `window.__menestrelCobrarHoras` e a
   cobrança sai na hora, com a âncora andando junto. Desmontado, o relógio
   anda e a âncora fica: as horas ficam DEVENDO e o próximo movimento do
   relógio as cobra — é o contrato da âncora (ver ancoraDe). */
function instanteDoRelogio(data) {
  if (!data || data.dia == null || data.mes == null || data.ano == null) return null;
  const m = Number(data.minuto);
  return { ano: data.ano, mes: data.mes, dia: data.dia, hora: horaDoJogo(data),
    minuto: Number.isInteger(m) && m >= 0 && m <= 59 ? m : 0 };
}

// O jsonb do relógio depois de `minutos` (puro). Sem data, não anda.
function relogioDepoisDe(data, minutos) {
  const inst = instanteDoRelogio(data);
  const n = Math.trunc(Number(minutos) || 0);
  if (!inst || n <= 0 || typeof somarMinutosAoInstante !== 'function') return null;
  const novo = somarMinutosAoInstante(inst, n);
  return novo ? { ...data, ...novo, periodo: periodoDaHora(novo.hora) } : null;
}

function textoEventoBatalhaDurou(minutos, en) {
  const n = Math.trunc(Number(minutos) || 0);
  if (n <= 0) return '';
  const h = Math.floor(n / 60), m = n % 60;
  const dur = h > 0 ? `${h}h${m ? String(m).padStart(2, '0') : ''}` : `${m} min`;
  return en ? `The battle lasted ${dur}.` : `A batalha durou ${dur}.`;
}

async function avancarRelogioDaMesa(historiaId, minutos, en) {
  if (!historiaId) return { ok: false, motivo: 'sem_historia' };
  const { data: hist, error } = await supabaseClient
    .from('historias').select('data_jogo_atual').eq('id', historiaId).maybeSingle();
  if (error || !hist) return { ok: false, error };
  const anterior = hist.data_jogo_atual || null;
  const payload = relogioDepoisDe(anterior, minutos);
  if (!payload) return { ok: false, motivo: 'sem_data' };
  const reg = window.__menestrelCobrarHoras;
  const cobrador = reg && String(reg.historiaId) === String(historiaId) && typeof reg.cobrar === 'function' ? reg : null;
  /* A âncora (decaimento_em) só anda junto quando há quem cobre agora; sem
     cobrador, ela fica onde estava e as horas ficam devendo. Mesa sem âncora
     ancora no relógio de antes — senão o próximo movimento não veria a dívida. */
  const ancora = (anterior && anterior.decaimento_em) || instanteDoRelogio(anterior);
  const novoInst = instanteDoRelogio(payload);
  const gravar = { ...payload, decaimento_em: cobrador ? novoInst : ancora };
  const { error: erroUp } = await supabaseClient
    .from('historias').update({ data_jogo_atual: gravar }).eq('id', historiaId);
  if (erroUp) return { ok: false, error: erroUp };
  const evento = (texto, meta) => texto && supabaseClient.rpc('registrar_evento_mesa', {
    p_historia_id: historiaId, p_tipo: 'sistema', p_texto: texto, p_meta: meta || {},
  }).then(({ error: e }) => { if (e) console.error('[relogio] registrar_evento_mesa falhou:', e); });
  evento(textoEventoBatalhaDurou(minutos, en), { batalha_minutos: Math.trunc(Number(minutos) || 0) });
  const horaAntes = horaDoJogo(anterior);
  if (payload.hora !== horaAntes) evento(textoEventoHora(horaAntes, payload.hora, en), { de: horaAntes, para: payload.hora });
  if (payload.dia !== anterior.dia) {
    evento(textoEventoData(payload, en), { data: { dia: payload.dia, mes: payload.mes, ano: payload.ano } });
  }
  if (cobrador) {
    try { await cobrador.cobrar(ancora, novoInst, anterior.tempo); }
    catch (e) { console.error('[relogio] cobrança das horas da batalha falhou:', e); }
  }
  return { ok: true, data: gravar };
}

function textoEventoLocal(local, en) {
  const l = (local || '').trim();
  if (!l) return '';
  return en ? `The table is now at ${l}.` : `A mesa agora está em ${l}.`;
}

/* "O clima mudou de Desértico para Árido." (usuário, 20/09/2026)

   A TRILHA SAIU DA FRASE. Dizer "Água · Árido" obrigava quem lê a saber que
   Árido é um degrau da trilha da Água; os nomes dos degraus já identificam o
   eixo sozinhos, e o par "de X para Y" conta o que de fato aconteceu.

   E "CLIMA", não "tempo": o usuário separou os dois vocabulários no mesmo
   pedido — tempo é o relógio, clima é a condição atmosférica.

   Sem degrau anterior, parte do PADRÃO da trilha: é o que a barra já mostrava
   antes de alguém tocar nela, então dizer "de Fresco" é verdade, e "de nada"
   não seria. Degrau desconhecido ou igual não vira evento — o id vem de um
   jsonb do banco e pode ser de uma versão anterior da trilha. */
function textoEventoTempo(trilhaChave, degrauAnterior, degrauNovo, en) {
  const trilha = TEMPO_TRILHAS.find((t) => t.chave === trilhaChave);
  if (!trilha) return '';
  const novo = trilha.degraus.find((d) => d.id === degrauNovo);
  if (!novo) return '';
  const antes = trilha.degraus.find((d) => d.id === degrauAnterior)
    || trilha.degraus.find((d) => d.id === trilha.padrao);
  if (!antes || antes.id === novo.id) return '';
  /* "O clima era desértico e agora ficou árido." (27/09/2026) */
  const de = (en ? antes.en : antes.pt).toLowerCase();
  const para = (en ? novo.en : novo.pt).toLowerCase();
  return en
    ? `The weather was ${de} and is now ${para}.`
    : `O clima era ${de} e agora ficou ${para}.`;
}

// Modal de calendário fantasy — visão de todos os meses com feriados destacados.
// Notas pessoais: armazenadas em historias.notas_calendario (JSONB) com chave "MES:DIA".
// Carregadas ao montar / trocar de mês; salvas/apagadas inline via Supabase.
function CalendarioFantasyModal({ dataAtual, dataNasc, lang, historiaId, podeEditar, userId, onDefinirDataAtual, onClose }) {
  const [tip, abrirTip, fecharTip, manterTip] = useNavTooltip(60);
  const en = lang === 'en';
  const meses = typeof FANTASY_MONTHS !== 'undefined' ? FANTASY_MONTHS : null;
  const totalMeses = meses ? meses.length : 13;

  // Mês inicial: o mês atual da data do jogo, ou 1
  const [mesFoco, setMesFoco] = useState(dataAtual ? dataAtual.mes : 1);
  const [anoFoco, setAnoFoco] = useState(dataAtual?.ano ?? 0);

  const mesAtual = meses ? meses[mesFoco - 1] : null;
  const nomeMes = mesAtual?.nome || `Mês ${mesFoco}`;
  const diasNoMes = mesAtual?.dias || (mesFoco === 13 ? 1 : 30);

  // Aniversário do PJ neste mês (se dataNasc fornecida)
  const ehMesAniversario = dataNasc && Number(dataNasc.mes) === mesFoco;
  const diaAniversario = ehMesAniversario ? Number(dataNasc.dia) : null;

  // Dias da semana do mês (para cabeçalho de grade)
  // FANTASY_WEEKDAYS: ['Anaesi','Basvo','Calcato','Moldio','Saegaeti','Saverieto','Sivonte']
  // Âncora: Dia 1, Mês 1, Ano 0 = Moldio (índice 3). Ano tem 361 dias (30×12 + 1 Dia de Cruine).
  const _wd = typeof FANTASY_WEEKDAYS !== 'undefined' ? FANTASY_WEEKDAYS : ['Anaesi','Basvo','Calcato','Moldio','Saegaeti','Saverieto','Sivonte'];
  const DIAS_SEMANA_FULL = _wd;
  const primeiroDiaSemana = (() => {
    const mesesArr = typeof FANTASY_MONTHS !== 'undefined' ? FANTASY_MONTHS : null;
    let acc = anoFoco * 361;
    for (let m = 1; m < mesFoco; m++) acc += (mesesArr ? (mesesArr[m - 1]?.dias || 30) : 30);
    return (acc + 3) % 7;
  })();

  const feriadosPorDia = useMemo(() => {
    const map = {};
    FERIADOS_FANTASY.filter((f) => f.mes === mesFoco).forEach((f) => {
      if (!map[f.dia]) map[f.dia] = [];
      map[f.dia].push(f.nome);
    });
    return map;
  }, [mesFoco]);

  // ── Notas ────────────────────────────────────────────────────────────────────
  // Mestre  → lê/escreve historias.notas_calendario  (JSONB { "mes:dia": texto })
  // Jogador → lê historias.notas_calendario (só leitura, notas do mestre)
  //          + lê/escreve profiles.notas_calendario  (JSONB { "historiaId:mes:dia": texto },
  //            isolado por user via RLS — cada jogador vê só as próprias notas)
  //
  // notasMestre:  { [dia]: string } — notas do mestre para o mês atual (leitura para todos)
  // notasProprias: { [dia]: string } — notas do jogador para o mês atual (só jogador)
  // notasPorDia:  { [dia]: string } — merge para exibição (mestre tem prioridade visual)
  const [notasMestre,   setNotasMestre]   = useState({});
  const [notasProprias, setNotasProprias] = useState({});
  const [todasMestre,   setTodasMestre]   = useState({}); // cache JSONB mestre
  const [todasProprias, setTodasProprias] = useState({}); // cache JSONB jogador
  const [carregandoNotas, setCarregandoNotas] = useState(false);

  // notasPorDia: merge para grade e legenda — notas próprias do jogador sobrepõem as do mestre no mesmo dia
  const notasPorDia = useMemo(() => ({ ...notasMestre, ...notasProprias }), [notasMestre, notasProprias]);

  // Carrega notas ao montar e ao trocar de mês
  useEffect(() => {
    if (!historiaId) return;
    let cancel = false;
    setNotasMestre({});
    setNotasProprias({});
    setCarregandoNotas(true);
    (async () => {
      try {
        // Notas do mestre — todos leem
        const { data: hData } = await supabaseClient
          .from('historias')
          .select('notas_calendario')
          .eq('id', historiaId)
          .single();
        if (cancel) return;
        const todasM = hData?.notas_calendario || {};
        setTodasMestre(todasM);
        const mapM = {};
        Object.entries(todasM).forEach(([k, v]) => {
          const [m, d] = k.split(':').map(Number);
          if (m === mesFoco) mapM[d] = v;
        });
        if (!cancel) setNotasMestre(mapM);

        // Notas próprias do jogador — só jogador carrega
        if (!podeEditar && userId) {
          const { data: pData } = await supabaseClient
            .from('profiles')
            .select('notas_calendario')
            .eq('id', userId)
            .single();
          if (cancel) return;
          const todasP = pData?.notas_calendario || {};
          setTodasProprias(todasP);
          const prefixo = `${historiaId}:${mesFoco}:`;
          const mapP = {};
          Object.entries(todasP).forEach(([k, v]) => {
            if (k.startsWith(prefixo)) {
              const d = Number(k.replace(prefixo, ''));
              if (d > 0) mapP[d] = v;
            }
          });
          if (!cancel) setNotasProprias(mapP);
        }
      } catch (_) {}
      if (!cancel) setCarregandoNotas(false);
    })();
    return () => { cancel = true; };
  }, [mesFoco, historiaId, podeEditar, userId]);

  // ── Dia selecionado + input de nota ─────────────────────────────────────────
  const [diaFoco, setDiaFoco] = useState(null);
  const [inputAtivo, setInputAtivo] = useState(false);
  const [rascunho, setRascunho] = useState('');
  const [salvando, setSalvando] = useState(false);
  const inputRef = useRef(null);

  // Ao focar um dia: preencher rascunho com nota própria existente (jogador) ou do mestre
  const selecionarDia = (dia) => {
    if (diaFoco === dia) { setDiaFoco(null); setInputAtivo(false); setRascunho(''); return; }
    setDiaFoco(dia);
    setInputAtivo(false);
    setRascunho(podeEditar ? (notasMestre[dia] || '') : (notasProprias[dia] || ''));
  };

  /* A NAVEGAÇÃO DO CALENDÁRIO (04/11/2026, usuário: "melhore com impeccable o
     calendário quando abre, principalmente a navegação dos meses e ano").
     Era um trilho de quatro setas — ‹ › do mês e « Ano » do ano, lado a
     lado e iguais — que só andava um passo por vez e travava no primeiro e
     no último mês do ano. Agora:
       · o MÊS é o título, entre as suas duas setas, e clicar nele abre a
         grade dos treze meses para pular direto;
       · as setas do mês VIRAM O ANO (Dia de Cruine → Mês do Conflito do ano
         seguinte) — só para o Mestre, que é quem anda pelos anos;
       · o ANO tem linha própria, com o número editável para pular;
       · "Hoje" aparece fora do mês da data atual e volta a ele.
     Trocar de mês desseleciona o dia, como antes. */
  const [escolhendoMes, setEscolhendoMesBruto] = useState(false);
  /* A GRADE DOS MESES ABRE NO ESPAÇO DOS DIAS: a janela mede o conteúdo, e
     a grade pedia 839px contra os 647 dos dias — o calendário inteiro pulava
     ao abrir e ao fechar (medido na prévia). A medida é travada antes de
     abrir e solta ao fechar. */
  const modalRef = React.useRef(null);
  const [medidaTravada, setMedidaTravada] = useState(null);
  const setEscolhendoMes = (v) => {
    const abrir = typeof v === 'function' ? v(escolhendoMes) : v;
    if (abrir && modalRef.current) {
      const r = modalRef.current.getBoundingClientRect();
      setMedidaTravada({ width: Math.ceil(r.width), height: Math.ceil(r.height) });
    }
    if (!abrir) setMedidaTravada(null);
    setEscolhendoMesBruto(abrir);
  };
  const irParaMes = (m, a) => {
    setMesFoco(m); setAnoFoco(Math.max(0, a));
    setDiaFoco(null); setInputAtivo(false); setRascunho('');
  };
  const andarMes = (delta) => {
    let m = mesFoco + delta; let a = anoFoco;
    if (m < 1) { if (!podeEditar || a <= 0) return; m = totalMeses; a -= 1; }
    if (m > totalMeses) { if (!podeEditar) return; m = 1; a += 1; }
    irParaMes(m, a);
  };
  const podeMesAnterior = mesFoco > 1 || (podeEditar && anoFoco > 0);
  const podeMesSeguinte = mesFoco < totalMeses || podeEditar;
  const [anoTxt, setAnoTxt] = useState(String(anoFoco));
  useEffect(() => { setAnoTxt(String(anoFoco)); }, [anoFoco]);
  const confirmarAno = () => {
    const n = parseInt(anoTxt, 10);
    if (Number.isNaN(n) || n < 0) { setAnoTxt(String(anoFoco)); return; }
    if (n !== anoFoco) irParaMes(mesFoco, n);
  };
  // O nome curto do mês, para a grade: "Mês do Ouro" → "Ouro"; o Dia de Cruine fica inteiro.
  const nomeCurtoMes = (m) => String((m && m.nome) || '').replace(/^Mês d[aeo]s? /i, '');

  // Abre o input e foca
  const abrirInput = () => {
    setInputAtivo(true);
    setTimeout(() => inputRef.current?.focus(), 40);
  };

  // Salvar nota
  const salvarNota = async () => {
    if (!historiaId || diaFoco == null) return;
    const texto = rascunho.trim().slice(0, 25);
    setSalvando(true);
    try {
      if (podeEditar) {
        // Mestre → grava em historias.notas_calendario
        const chave = `${mesFoco}:${diaFoco}`;
        const novasNotas = { ...todasMestre };
        if (texto) novasNotas[chave] = texto;
        else delete novasNotas[chave];
        const { error } = await supabaseClient
          .from('historias')
          .update({ notas_calendario: novasNotas })
          .eq('id', historiaId);
        if (!error) {
          setTodasMestre(novasNotas);
          setNotasMestre((prev) => { const n = { ...prev }; if (texto) n[diaFoco] = texto; else delete n[diaFoco]; return n; });
        }
      } else if (userId) {
        // Jogador → grava em profiles.notas_calendario
        const chave = `${historiaId}:${mesFoco}:${diaFoco}`;
        const novasNotas = { ...todasProprias };
        if (texto) novasNotas[chave] = texto;
        else delete novasNotas[chave];
        const { error } = await supabaseClient
          .from('profiles')
          .update({ notas_calendario: novasNotas })
          .eq('id', userId);
        if (!error) {
          setTodasProprias(novasNotas);
          setNotasProprias((prev) => { const n = { ...prev }; if (texto) n[diaFoco] = texto; else delete n[diaFoco]; return n; });
        }
      }
    } catch (_) {}
    setSalvando(false);
    setInputAtivo(false);
  };

  // Apagar nota
  const apagarNota = async () => {
    if (!historiaId || diaFoco == null) return;
    setSalvando(true);
    try {
      if (podeEditar) {
        const chave = `${mesFoco}:${diaFoco}`;
        const novasNotas = { ...todasMestre };
        delete novasNotas[chave];
        const { error } = await supabaseClient
          .from('historias')
          .update({ notas_calendario: novasNotas })
          .eq('id', historiaId);
        if (!error) {
          setTodasMestre(novasNotas);
          setNotasMestre((prev) => { const n = { ...prev }; delete n[diaFoco]; return n; });
        }
      } else if (userId) {
        const chave = `${historiaId}:${mesFoco}:${diaFoco}`;
        const novasNotas = { ...todasProprias };
        delete novasNotas[chave];
        const { error } = await supabaseClient
          .from('profiles')
          .update({ notas_calendario: novasNotas })
          .eq('id', userId);
        if (!error) {
          setTodasProprias(novasNotas);
          setNotasProprias((prev) => { const n = { ...prev }; delete n[diaFoco]; return n; });
        }
      }
    } catch (_) {}
    setSalvando(false);
    setRascunho('');
    setInputAtivo(false);
  };

  // Definir a data atual da aventura (mestre) a partir do dia focado no calendário
  const [definindoData, setDefinindoData] = useState(false);
  /* PULAR A DATA PERGUNTA ANTES (05/12/2026): um clique no dia errado cobrava
     centenas de horas de fome, sede e sono, comia a comida da mochila e
     concluía a fila de treino — sem volta. Acima de 24 horas a janela diz
     quantas são e espera o "Avançar". */
  const [confirmarSalto, setConfirmarSalto] = useState(null);   // as horas, ou null
  const definirComoDataAtual = async (confirmado) => {
    if (!onDefinirDataAtual || diaFoco == null) return;
    const horas = typeof window.horasDoSaltoDeData === 'function'
      ? window.horasDoSaltoDeData(dataAtual, { dia: diaFoco, mes: mesFoco, ano: anoFoco }, dataAtual ? horaDoJogo(dataAtual) : null) : 0;
    if (confirmado !== true && horas > 24) { setConfirmarSalto(horas); return; }
    setConfirmarSalto(null);
    setDefinindoData(true);
    try { await onDefinirDataAtual({ dia: diaFoco, mes: mesFoco, ano: anoFoco }); } catch (_) {}
    setDefinindoData(false);
  };

  // Grade de dias: offset + dias
  const celulas = Array(primeiroDiaSemana).fill(null).concat(
    Array.from({ length: diasNoMes }, (_, i) => i + 1)
  );

  const hoje = dataAtual ? { dia: dataAtual.dia, mes: dataAtual.mes, ano: dataAtual.ano ?? 0 } : null;

  // O painel aparece para qualquer dia selecionado — sempre há pelo menos o botão de nota
  const temConteudoPainel = diaFoco != null;

  return ReactDOM.createPortal(
    <div
      className="cal-overlay"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* O calendário é um diálogo (05/12/2026, fase 2 do padrão): não tinha
          papel nem nome para o leitor de tela. */}
      <div className="menestrel-ui" role="dialog" aria-modal="true" aria-label={en ? 'Calendar' : 'Calendário'}>
      <div className="cal-modal" ref={modalRef} style={medidaTravada || undefined}>

        {/* O CALENDÁRIO NO NOVO PADRÃO (23/10/2026): "Quero algo bonito,
            moderno e condizente com nosso novo layout." O mês em destaque no
            cabeçalho, a navegação num trilho (mês e ano), a grade de dias à
            esquerda e a agenda à direita — o dia escolhido ou, sem dia, o que
            acontece no mês. Mesmas ações e dados de antes. */}
        <div className="cal-header">
          <div className="cal-nav">
            {/* O mês: o título entre as suas setas; clicar nele abre os treze. */}
            <div className="cal-nav-mes" role="group" aria-label={en ? 'Month' : 'Mês'}>
              <button type="button" className="cal-nav-seta" onClick={() => andarMes(-1)}
                disabled={!podeMesAnterior} aria-label={en ? 'Previous month' : 'Mês anterior'}>
                <i className="ti ti-chevron-left" aria-hidden="true" />
              </button>
              <button type="button" className={'cal-nav-titulo' + (escolhendoMes ? ' is-aberto' : '')}
                aria-expanded={escolhendoMes} aria-haspopup="true"
                aria-label={(en ? 'Choose month — ' : 'Escolher mês — ') + nomeMes}
                onClick={() => setEscolhendoMes((v) => !v)}>
                <span className="cal-titulo-mes">{nomeMes}</span>
                <i className="ti ti-chevron-down cal-nav-titulo-ic" aria-hidden="true" />
              </button>
              <button type="button" className="cal-nav-seta" onClick={() => andarMes(1)}
                disabled={!podeMesSeguinte} aria-label={en ? 'Next month' : 'Próximo mês'}>
                <i className="ti ti-chevron-right" aria-hidden="true" />
              </button>
            </div>
            {/* O ano: linha própria. O Mestre anda e digita; o Jogador lê. */}
            <div className="cal-nav-ano" role="group" aria-label={en ? 'Year' : 'Ano'}>
              <span className="cal-nav-ano-rotulo">{en ? 'Year' : 'Ano'}</span>
              {podeEditar ? (
                <>
                  <button type="button" className="cal-nav-seta cal-nav-seta--ano" onClick={() => irParaMes(mesFoco, anoFoco - 1)}
                    disabled={anoFoco <= 0} aria-label={en ? 'Previous year' : 'Ano anterior'}>
                    <i className="ti ti-chevron-left" aria-hidden="true" />
                  </button>
                  <input className="cal-nav-ano-num" type="text" inputMode="numeric" value={anoTxt}
                    aria-label={en ? 'Year' : 'Ano'} size={Math.max(3, anoTxt.length)}
                    onChange={(e) => setAnoTxt(e.target.value.replace(/[^0-9]/g, ''))}
                    onBlur={confirmarAno}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') { e.preventDefault(); confirmarAno(); }
                      if (e.key === 'ArrowUp') { e.preventDefault(); irParaMes(mesFoco, anoFoco + 1); }
                      if (e.key === 'ArrowDown' && anoFoco > 0) { e.preventDefault(); irParaMes(mesFoco, anoFoco - 1); }
                    }} />
                  <button type="button" className="cal-nav-seta cal-nav-seta--ano" onClick={() => irParaMes(mesFoco, anoFoco + 1)}
                    aria-label={en ? 'Next year' : 'Próximo ano'}>
                    <i className="ti ti-chevron-right" aria-hidden="true" />
                  </button>
                </>
              ) : (
                <span className="cal-nav-ano-num is-leitura">{anoFoco}</span>
              )}
              {/* Fora do mês da data atual, o caminho de volta — ao lado do ano,
                  como um botão do trilho (17/11/2026, usuário: "O botão hoje está
                  fora do padrão também, ele pode ficar ao lado do seletor de ano"). */}
              {hoje && (hoje.mes !== mesFoco || hoje.ano !== anoFoco) && (
                <button type="button" className="cal-nav-hoje" onClick={() => { setEscolhendoMes(false); irParaMes(hoje.mes, hoje.ano); }}>
                  <i className="ti ti-calendar-event" aria-hidden="true" />
                  <span>{en ? 'Today' : 'Hoje'}</span>
                </button>
              )}
            </div>
          </div>
          <button type="button" className="cal-header-close ms-close" onClick={onClose} aria-label={en ? 'Close' : 'Fechar'}>
            <i className="ti ti-x" aria-hidden="true" />
          </button>
        </div>

        <div className="cal-corpo">
        <div className="cal-mes-quadro">
        {escolhendoMes ? (
          /* OS TREZE MESES PARA PULAR DIRETO (04/11/2026). O mês da data atual
             do jogo leva o ponto de ouro; o que se está vendo, a casa acesa.
             Escolher fecha a grade e mostra os dias dele. */
          <div className="cal-meses-grade" role="listbox" aria-label={en ? 'Months' : 'Meses'}
            onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setEscolhendoMes(false); } }}>
            {(meses || []).map((m) => {
              const visto = m.n === mesFoco;
              const daData = hoje && hoje.mes === m.n && hoje.ano === anoFoco;
              return (
                <button key={m.n} type="button" role="option" aria-selected={visto}
                  className={'cal-meses-casa' + (visto ? ' is-visto' : '') + (daData ? ' is-da-data' : '') + (m.dias === 1 ? ' is-dia-avulso' : '')}
                  onClick={() => { irParaMes(m.n, anoFoco); setEscolhendoMes(false); }}>
                  <span className="cal-meses-nome">{nomeCurtoMes(m)}</span>
                  {daData && <span className="cal-meses-ponto" aria-label={en ? 'Current date' : 'Data atual'} />}
                </button>
              );
            })}
          </div>
        ) : (<>
        {/* Cabeçalho dos dias da semana: as três primeiras letras. */}
        <div className="cal-weekdays">
          {DIAS_SEMANA_FULL.map((d) => (
            <div key={d} className="cal-weekday">{String(d).slice(0, 3)}</div>
          ))}
        </div>

        {/* Grade de dias */}
        <div className="cal-grid">
          {celulas.map((dia, idx) => {
            if (dia === null) return <div key={`off-${idx}`} className="cal-dia-vazio" aria-hidden="true" />;
            const ehHoje   = hoje && hoje.ano === anoFoco && hoje.mes === mesFoco && hoje.dia === dia;
            const feriados = feriadosPorDia[dia] || [];
            const temFeriado = feriados.length > 0;
            const ehAniv   = diaAniversario === dia;
            const temNota  = !!notasPorDia[dia];
            const focado   = diaFoco === dia;
            const classes  = [
              'cal-dia',
              ehHoje   ? 'is-hoje'        : '',
              ehAniv   ? 'is-aniversario' : '',
              focado   ? 'is-focado'      : '',
            ].filter(Boolean).join(' ');
            return (
              <button type="button"
                key={dia}
                className={classes}
                onClick={() => selecionarDia(dia)}
                aria-pressed={focado}
                aria-label={`${dia}${temFeriado ? ' — ' + feriados.join(', ') : ''}${ehAniv ? (en ? ' — Birthday' : ' — Aniversário') : ''}${temNota ? ' — ' + notasPorDia[dia] : ''}`}
              >
                <span className="cal-dia-num">{dia}</span>
                {(temFeriado || ehAniv || temNota) && (
                  <div className="cal-dia-dots">
                    {temFeriado && <span className="cal-dot cal-dot-feriado" />}
                    {ehAniv     && <span className="cal-dot cal-dot-aniv" />}
                    {temNota    && <span className="cal-dot cal-dot-nota" />}
                  </div>
                )}
              </button>
            );
          })}
        </div>
        </>)}
        </div>{/* cal-mes-quadro */}

        <aside className="cal-agenda">
        {/* Painel de detalhe do dia selecionado */}
        {temConteudoPainel && (
          <div className="cal-painel">
            <div className="cal-painel-eyebrow">
              <span className="cal-painel-dia-label">
                <span className="cal-painel-dia-num">{diaFoco}</span>
                <span className="cal-painel-dia-semana">{DIAS_SEMANA_FULL[(primeiroDiaSemana + diaFoco - 1) % 7]}</span>
              </span>
              <div className="cal-painel-acoes">
                {!inputAtivo && (
                  <button type="button"
                    className="cal-nota-del"
                    onClick={abrirInput}
                    {...propsTip(abrirTip, fecharTip, notasPorDia[diaFoco] ? (en ? 'Edit note' : 'Editar nota') : (en ? 'Add note' : 'Adicionar nota'))}
                    aria-label={notasPorDia[diaFoco] ? (en ? 'Edit note' : 'Editar nota') : (en ? 'Add note' : 'Adicionar nota')}
                  >
                    <i className={`ti ${notasPorDia[diaFoco] ? 'ti-pencil' : 'ti-plus'}`} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {podeEditar && onDefinirDataAtual && (
              (dataAtual && dataAtual.dia === diaFoco && dataAtual.mes === mesFoco && (dataAtual.ano ?? 0) === anoFoco) ? (
                <span className="cal-data-atual-tag">
                  <i className="ti ti-map-pin" aria-hidden="true" />
                  {en ? 'Current date' : 'Data atual'}
                </span>
              ) : (
                <button type="button"
                  className="cal-definir-data-btn"
                  onClick={definirComoDataAtual}
                  disabled={definindoData}
                >
                  <i className="ti ti-calendar-check" aria-hidden="true" />
                  <span>{definindoData ? (en ? 'Setting…' : 'Definindo…') : (en ? 'Set as current date' : 'Definir como data atual')}</span>
                </button>
              )
            )}

            {confirmarSalto != null && (
              <ModalShell lang={lang} size="sm"
                title={en ? 'Advance the date' : 'Avançar a data'}
                onClose={() => setConfirmarSalto(null)}
                onCancel={() => setConfirmarSalto(null)}
                onConfirm={() => definirComoDataAtual(true)}
                confirmLabel={en ? 'Advance' : 'Avançar'}
                confirmDisabled={definindoData}>
                <p className="acao-efeito-texto">
                  {en
                    ? <>That is <strong>{confirmarSalto} hours</strong> ({Math.round(confirmarSalto / 24)} days). Hunger, thirst, sleep, training and crafting are charged to every character at the table at once, and it cannot be undone.</>
                    : <>São <strong>{confirmarSalto} horas</strong> ({Math.round(confirmarSalto / 24)} dias). Fome, sede, sono, treino e fabricação de todos os personagens da mesa são cobrados de uma vez, e não há como desfazer.</>}
                </p>
              </ModalShell>
            )}

            {/* Aniversário */}
            {diaFoco === diaAniversario && (
              <div className="cal-evento cal-evento-aniv">
                <i className="ti ti-cake" aria-hidden="true" />
                <span>
                  {en ? 'Birthday' : 'Aniversário do personagem'}
                  {dataAtual?.ano && dataNasc?.ano ? ` (${Number(dataAtual.ano) - Number(dataNasc.ano)} ${en ? 'years' : 'anos'})` : ''}
                </span>
              </div>
            )}

            {/* Feriados */}
            {(feriadosPorDia[diaFoco] || []).map((nome, i) => (
              <div key={i} className="cal-evento cal-evento-feriado">
                <i className="ti ti-sparkles" aria-hidden="true" />
                <span>{nome}</span>
              </div>
            ))}

            {/* Nota existente */}
            {notasPorDia[diaFoco] && !inputAtivo && (
              <div className="cal-nota-row">
                <i className="ti ti-notebook" aria-hidden="true" />
                <span className="cal-nota-texto">{notasPorDia[diaFoco]}</span>
                <button type="button"
                  className="cal-nota-del"
                  onClick={apagarNota}
                  disabled={salvando}
                  aria-label={en ? 'Delete note' : 'Apagar nota'}
                >
                  <i className="ti ti-trash" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Input inline de nota */}
            {inputAtivo && (
              <div className="cal-input-row">
                <input
                  ref={inputRef}
                  type="text"
                  className="cal-input"
                  maxLength={25}
                  value={rascunho}
                  onChange={(e) => setRascunho(e.target.value.slice(0, 25))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter')  { e.preventDefault(); salvarNota(); }
                    if (e.key === 'Escape') { setInputAtivo(false); setRascunho(notasPorDia[diaFoco] || ''); }
                  }}
                  placeholder={en ? 'Up to 25 characters…' : 'Até 25 caracteres…'}
                />
                <button type="button"
                  className="cal-input-ok"
                  onClick={salvarNota}
                  disabled={salvando}
                  aria-label={en ? 'Save' : 'Salvar'}
                >
                  {salvando ? '…' : (en ? 'Save' : 'Salvar')}
                </button>
                <button type="button"
                  className="cal-input-cancel"
                  onClick={() => { setInputAtivo(false); setRascunho(notasPorDia[diaFoco] || ''); }}
                  aria-label={en ? 'Cancel' : 'Cancelar'}
                >
                  <i className="ti ti-x" aria-hidden="true" />
                </button>
              </div>
            )}

            {!(feriadosPorDia[diaFoco] || []).length && diaFoco !== diaAniversario && !notasPorDia[diaFoco] && !inputAtivo && (
              <p className="cal-agenda-vazio">{en ? 'Nothing on this day.' : 'Nada neste dia.'}</p>
            )}
          </div>
        )}

        {/* O mês — visível quando nenhum dia está selecionado */}
        {!diaFoco && (() => {
          // Mescla feriados, aniversário e notas numa lista plana ordenada por dia
          const itens = [];
          if (ehMesAniversario) itens.push({ dia: diaAniversario, tipo: 'aniv', texto: en ? 'Birthday' : 'Aniversário do personagem' });
          Object.entries(feriadosPorDia).forEach(([dia, nomes]) =>
            nomes.forEach((nome, i) => itens.push({ dia: Number(dia), tipo: 'feriado', texto: nome, i }))
          );
          Object.entries(notasPorDia).forEach(([dia, texto]) =>
            itens.push({ dia: Number(dia), tipo: 'nota', texto })
          );
          itens.sort((a, b) => a.dia - b.dia);
          return (
            <div className="cal-legenda">
              <p className="cal-agenda-rotulo">{en ? 'This month' : 'Neste mês'}</p>
              {itens.length === 0 ? (
                <p className="cal-agenda-vazio">{en ? 'No holidays this month' : 'Nenhum feriado neste mês'}</p>
              ) : itens.map((item, idx) => (
                <button key={idx} type="button" className={'cal-legenda-row is-' + item.tipo} onClick={() => selecionarDia(item.dia)}>
                  <span className="cal-legenda-num">{item.dia}</span>
                  <span className="cal-legenda-nome">{item.texto}</span>
                </button>
              ))}
            </div>
          );
        })()}
        </aside>
        </div>{/* cal-corpo */}
      </div>{/* cal-modal */}
      </div>{/* menestrel-ui */}
      <NavTooltip tip={tip} onEnter={manterTip} onLeave={fecharTip} />
    </div>,
    /* Dentro do #root (17/11/2026): o CSS da lâmina e do padrão novo mora em
       `#root .menestrel-ui`; aberta no body, a janela ficava fora dele. */
    document.getElementById('root') || document.body
  );
}

/* ============================== [9.4b] Condição do tempo — três trilhas de cinco degraus ==============================
   Mora ao lado de data e local, na mesma barra do topo, e é gravada no MESMO
   jsonb (historias.data_jogo_atual.tempo) — por isso já chega em todo mundo
   pelo realtime que o CardDataJogoAtual assina, sem coluna nova nem migração.

   Um botão por trilha, e o botão CICLA — mesmo trato da iluminação da batalha
   ativa (VISIBILIDADE_ORDEM em 12-batalha/batalha.jsx): são degraus numa
   escada, o ícone diz em qual você está e o Mestre avança a chuva no meio da
   narração sem abrir menu. O tooltip nomeia a trilha e o degrau, que é o que
   o ícone sozinho não consegue dizer.

   Só o Mestre cicla; o Jogador vê. E a leitura é o motivo de NÃO usar
   `disabled` no botão do Jogador: botão desabilitado não dispara mouseenter,
   e sem tooltip o ícone fica mudo justamente pra quem não pode clicar.

   Os ícones foram conferidos contra o tabler-icons.min.css que o index.html
   carrega — mesma disciplina do VISIBILIDADE_ICONE, onde um `ti-cloud-moon`
   inventado virou quadrado vazio na tela. */
const TEMPO_TRILHAS = [
  {
    chave: 'agua',
    rotulo: { pt: 'Água', en: 'Water' },
    degraus: [
      { id: 'desertico',  ic: 'ti-cactus',      pt: 'Desértico',   en: 'Desert' },
      { id: 'arido',      ic: 'ti-droplet-off', pt: 'Árido',       en: 'Arid' },
      { id: 'fresco',     ic: 'ti-droplet',     pt: 'Fresco',      en: 'Fresh' },
      { id: 'chuva_fina', ic: 'ti-cloud-rain',  pt: 'Chuva fina',  en: 'Light rain' },
      { id: 'tempestade', ic: 'ti-cloud-storm', pt: 'Tempestade',  en: 'Storm' },
    ],
    padrao: 'fresco',
  },
  {
    chave: 'vento',
    rotulo: { pt: 'Vento', en: 'Wind' },
    degraus: [
      { id: 'sem_vento', ic: 'ti-wind-off', pt: 'Sem vento',    en: 'No wind' },
      { id: 'leves',     ic: 'ti-wind',     pt: 'Ventos leves', en: 'Light winds' },
      { id: 'ventania',  ic: 'ti-windsock', pt: 'Ventania',     en: 'Strong wind' },
      { id: 'vendaval',  ic: 'ti-storm',    pt: 'Vendaval',     en: 'Gale' },
      { id: 'tornado',   ic: 'ti-tornado',  pt: 'Tornado',      en: 'Tornado' },
    ],
    padrao: 'sem_vento',
  },
  {
    chave: 'temperatura',
    rotulo: { pt: 'Temperatura', en: 'Temperature' },
    degraus: [
      { id: 'frio_extremo',  ic: 'ti-snowflake',        pt: 'Frio extremo',  en: 'Extreme cold' },
      { id: 'frio_leve',     ic: 'ti-temperature-snow', pt: 'Frio leve',     en: 'Mild cold' },
      { id: 'agradavel',     ic: 'ti-temperature',      pt: 'Agradável',     en: 'Pleasant' },
      { id: 'calor_leve',    ic: 'ti-temperature-sun',  pt: 'Calor leve',    en: 'Mild heat' },
      { id: 'calor_extremo', ic: 'ti-flame',            pt: 'Calor extremo', en: 'Extreme heat' },
    ],
    padrao: 'agradavel',
  },
];

/* Degrau em que a trilha está. Mesa antiga (sem `tempo` no jsonb) e valor
   desconhecido caem no padrão da trilha em vez de sumir da tela. */
function degrauTempo(trilha, tempo) {
  const id = tempo && tempo[trilha.chave];
  return trilha.degraus.find((d) => d.id === id)
    || trilha.degraus.find((d) => d.id === trilha.padrao);
}

/* O botão ABRE A LISTA em vez de ciclar (16/09/2026): "ao clicar em um botão,
   abre as opções para escolher". Ciclar obrigava a passar por Tempestade para
   voltar de Chuva fina a Fresco, e o Mestre não navega o clima em escada — ele
   já sabe onde quer parar. Some, com isso, o `proximoDegrauTempo`. */

/* "Água · Chuva fina" — a trilha antes do degrau, porque três ícones lado a
   lado só se distinguem quando o tooltip diz de qual eixo cada um fala. */
function textoTempo(trilha, degrau, en) {
  return `${en ? trilha.rotulo.en : trilha.rotulo.pt} · ${en ? degrau.en : degrau.pt}`;
}

/* ============================== [9.4b2] O clima pinta o fundo do console ==============================
   "Água: efeito de chuva mais forte em tempestade, e efeito de areia mais
    forte em desértico. Vento: efeito de vento mais forte em tornado, e ir
    diminuindo. Temperatura: efeito de insolação mais forte em calor extremo,
    e efeito de neve mais forte em frio extremo." (usuário, 20/09/2026)

   Duas das três trilhas são EIXOS, não escadas: a água vai de deserto a
   tempestade passando por um meio seco-nem-molhado, e a temperatura vai de
   frio a calor passando por agradável. Nesses dois, o degrau do meio não
   desenha nada, e os lados desenham coisas DIFERENTES — areia e chuva não são
   o mesmo efeito com o sinal trocado, e por isso o mapa é explícito em vez de
   uma conta sobre o índice do degrau. Vento é a única escada de verdade.

   A tabela repete os ids de TEMPO_TRILHAS de propósito: quem mexer num degrau
   lá precisa decidir o que ele pinta aqui, e um id órfão simplesmente não
   desenha (ver efeitosDoTempo) em vez de derrubar a tela. */
const CLIMA_EFEITOS = {
  agua: {
    desertico:  { tipo: 'areia', intensidade: 2 },
    arido:      { tipo: 'areia', intensidade: 1 },
    fresco:     null,
    chuva_fina: { tipo: 'chuva', intensidade: 1 },
    tempestade: { tipo: 'chuva', intensidade: 2 },
  },
  vento: {
    sem_vento: null,
    leves:     { tipo: 'vento', intensidade: 1 },
    ventania:  { tipo: 'vento', intensidade: 2 },
    vendaval:  { tipo: 'vento', intensidade: 3 },
    tornado:   { tipo: 'vento', intensidade: 4 },
  },
  temperatura: {
    frio_extremo:  { tipo: 'neve', intensidade: 2 },
    frio_leve:     { tipo: 'neve', intensidade: 1 },
    agradavel:     null,
    calor_leve:    { tipo: 'insolacao', intensidade: 1 },
    calor_extremo: { tipo: 'insolacao', intensidade: 2 },
  },
};

/* `hasOwnProperty` e não `mapa[id]` direto: o id vem de um jsonb do banco, e
   um valor como "constructor" acharia algo no protótipo e viraria um efeito
   sem tipo na tela. */
function efeitoDoDegrau(chave, id) {
  const mapa = CLIMA_EFEITOS[chave];
  return Object.prototype.hasOwnProperty.call(mapa, id) ? mapa[id] : null;
}

/* O que o fundo desenha, na ordem em que as camadas entram. Recebe o jsonb
   inteiro, não só `.tempo`, porque é assim que é chamada — e mesa sem clima
   definido, que é a maioria, tem que abrir com a tela limpa: os padrões das
   três trilhas (fresco, sem vento, agradável) são justamente os neutros. */
function efeitosDoTempo(data) {
  const tempo = (data && data.tempo) || {};
  const ventoEfeito = efeitoDoDegrau('vento', tempo.vento);
  const vento = ventoEfeito ? ventoEfeito.intensidade : 0;
  return ['agua', 'vento', 'temperatura'].reduce((acc, chave) => {
    const e = efeitoDoDegrau(chave, tempo[chave]);
    if (!e) return acc;
    // Chuva e neve caem tortas quando venta — o nível viaja junto na camada
    // em vez de ela ter que ir buscá-lo.
    const caiDoCeu = e.tipo === 'chuva' || e.tipo === 'neve';
    acc.push(caiDoCeu ? { ...e, vento } : { ...e });
    return acc;
  }, []);
}

/* ============================== [9.4c] Dia ou noite — o botão ao lado do clima ==============================
   "Juntamente com os cards de local, data e mesa do topo, adicione um botão
    para selecionar se é dia ou se é noite." (usuário, 17/09/2026)

   Mesmo arranjo do clima: mora no jsonb `historias.data_jogo_atual` (chave
   `periodo`), e por isso já chega a todo mundo pelo realtime que o card já
   assina — sem coluna nova nem migração.

   Diferente do clima, aqui o botão ALTERNA em vez de abrir lista: são dois
   estados, e uma lista de duas opções custa um clique a mais para dizer o que
   o ícone já diz. Mesa antiga (sem `periodo` no jsonb) é dia. */
const PERIODOS = [
  { id: 'dia',   ic: 'ti-sun',  pt: 'Dia',   en: 'Day' },
  { id: 'noite', ic: 'ti-moon', pt: 'Noite', en: 'Night' },
];

/* ============================== [9.4d] A hora do jogo e a luz que ela lança ==============================
   "a iluminação dourada mais à direita representa o sol nascendo no leste, e a
    luz mais à esquerda se pondo no oeste. (…) Para ambos, a iluminação ao meio
    representa meio dia e meia noite, horário onde a luz ficará mais forte."
   (usuário, 20/09/2026)

   A hora (0–23) mora no MESMO jsonb da data (`data_jogo_atual.hora`), como o
   clima e o período antes dela — nenhuma coluna nova, e o realtime que o card
   já assina entrega a mudança a todo mundo.

   O PERÍODO DEIXOU DE SER ESCOLHA e virou consequência: 6h–17h é dia, 18h–5h
   é noite. O sol/lua da barra continua lá, agora como leitura do que a hora
   diz. Isso põe meio-dia e meia-noite no centro exato de cada travessia, que é
   o que o efeito pede — o dia e a noite precisam ter a mesma duração pra luz
   chegar ao auge no meio dos dois.

   Mesa antiga não tem `hora`, e é aí que o `periodo` já gravado ainda serve:
   vale como fallback até alguém definir a hora. Sem isso, toda mesa em curso
   amanheceria à meia-noite no dia em que este código subisse. */
const HORA_NASCER = 6;          // primeira hora de dia
const HORAS_POR_PERIODO = 12;   // dia e noite têm a mesma duração

function periodoDaHora(hora) {
  return (hora >= HORA_NASCER && hora < HORA_NASCER + HORAS_POR_PERIODO) ? 'dia' : 'noite';
}

/* 0 no nascente (leste, à direita), 0.5 no meio da travessia (meio-dia ou
   meia-noite, no centro), 1 no poente (oeste, à esquerda).

   O `+ 24` antes do módulo é a virada das 23h para as 0h: sem ele a noite
   ganha fase negativa depois da meia-noite e a luz salta para fora da tela. */
function faseDoPeriodo(hora) {
  const inicio = periodoDaHora(hora) === 'dia' ? HORA_NASCER : HORA_NASCER + HORAS_POR_PERIODO;
  return ((hora - inicio + 24) % 24) / HORAS_POR_PERIODO;
}

/* Hora utilizável a partir do jsonb, que pode vir de mesa antiga, de mesa sem
   data nenhuma, ou com lixo — a barra do topo nunca pode sumir por causa disso. */
function horaDoJogo(data) {
  const h = data && data.hora;
  if (Number.isInteger(h) && h >= 0 && h <= 23) return h;
  return (data && data.periodo === 'noite') ? 0 : 12;
}

/* O que o fundo do console precisa saber. `origemX` é a posição horizontal da
   fonte de luz em %, e `forca` a intensidade — nunca 0, senão a tela fica
   chapada no nascer e no pôr do sol, onde ainda há luz rasante. `inclinacao`
   deixa os raios verticais no auge (sol a pino) e deitados no horizonte. */
function luzDaHora(data) {
  const hora = horaDoJogo(data);
  const periodo = periodoDaHora(hora);
  const fase = faseDoPeriodo(hora);
  const quente = periodo === 'dia';
  return {
    hora,
    periodo,
    fase,
    quente,
    origemX: (1 - fase) * 100,
    forca: 0.35 + 0.65 * Math.sin(Math.PI * fase),
    inclinacao: -45 + fase * 90,
    /* Luar de aço à noite. A luz do DIA é da paleta (11/11/2026, usuário: "O
       fundo continua marrom quente"): os raios de ouro e bronze fixos tingiam
       a tela toda de marrom mesmo no Ferro e Brasa. Cada paleta dá a sua em
       --luz-dia-rgb/--luz-dia2-rgb (index.css, PALETAS); sem paleta, o ouro
       e o bronze de sempre. */
    cor: quente ? 'var(--luz-dia-rgb, 201,164,78)' : '143,166,196',
    cor2: quente ? 'var(--luz-dia2-rgb, 184,112,46)' : '92,115,146',
  };
}

/* O fundo do console pronto para aplicar: o AdminConsole não faz conta, só
   pinta. É o que permite provar a iluminação sem montar o console inteiro,
   com sessão, perfil e mesa. Os cinco valores são exatamente os que mudam com
   a hora — máscara (de onde a luz vem), inclinação (quão rasante ela é),
   opacidade (quão forte) e o par de cores dos filetes. */
function estiloLuzFundo(data) {
  const luz = luzDaHora(data);
  const doisDec = (n) => Math.round(n * 100) / 100;
  const rgba = (cor, a) => `rgba(${cor},${a})`;
  const filete = (cor) => `linear-gradient(${rgba(cor, 1)} 0%, ${rgba(cor, 0)} 100%)`;
  /* O AUGE É O PONTO ALTO (20/09/2026, "torne os horários 12h e 24h mais
     claros"). Duas coisas acontecem no meio da travessia, e nenhuma delas é
     levantar o dia inteiro:

     - a opacidade é o QUADRADO da força, não ela mesma. O teto subiu de 0.1
       para 0.24, mas o quadrado segura o horizonte onde ele já estava (0.03) e
       estreita a corcova, então o meio-dia se destaca das horas vizinhas em
       vez de arrastar a tarde toda com ele.
     - a máscara ABRE de 125% para 175%: a pino, a luz não é só mais forte,
       ela alcança mais tela. */
  const auge = Math.sin(Math.PI * luz.fase);
  return {
    mask: `radial-gradient(${doisDec(125 + 50 * auge)}% 100% at ${doisDec(luz.origemX)}% 0%, #000 0%, rgba(0,0,0,0.22) 88%, transparent 100%)`,
    transform: `skewX(${doisDec(luz.inclinacao)}deg)`,
    opacity: 0.24 * luz.forca * luz.forca,
    corA: rgba(luz.cor, 1),
    corB: rgba(luz.cor2, 1),
    gradA: filete(luz.cor),
    gradB: filete(luz.cor2),
  };
}

function periodoDoJogo(data) {
  const id = luzDaHora(data).periodo;
  return PERIODOS.find((p) => p.id === id) || PERIODOS[0];
}

/* ============================== [9.5] CardDataJogoAtual — card flutuante com data/local atual da mesa ==============================
   Mostra sempre (Mestre e Jogador) onde a aventura está agora — separado
   da "data de início" (data_inicio/data_jogo, fixas, só editadas na criação
   da história em NovaHistoriaModal). Este card lê/escreve historias.data_jogo_atual
   (jsonb: { dia, mes, ano, local }), que avança manualmente conforme o Mestre
   narra a passagem do tempo/viagem da mesa.

   Fixo no TOPO da tela (barra), igual decisão combinada com o usuário —
   diferente da CentralMensagens (FAB no rodapé). Convive bem com a Topbar
   porque só aparece dentro do AdminConsole (sessão/mesa ativa resolvida),
   nunca na landing.

   Mestre: clique no card → vira formulário inline (FantasyDatePicker + input
   de local) → Salvar grava direto em historias.data_jogo_atual (update
   simples, sem RPC — mesmo padrão de campo solto que NovaHistoriaModal usa
   pra data_inicio/data_jogo).
   Jogador: mesmo card, somente leitura (sem affordance de clique).

   Sem historiaId (mesa não resolvida) não monta nada — mesmo contrato da
   CentralMensagens.
*/
/* ── O CATÁLOGO MÍNIMO DOS ANIMAIS (06/10/2026) ────────────────────────────
   O desgaste do bicho precisa de UMA coisa do catálogo: quais slugs são
   animais (`criatura_id` não nulo). São ~60 linhas contra as 1.162 do catálogo
   inteiro, e não mudam durante a sessão — então é lido uma vez por aba e
   guardado aqui, fora do componente, para o relógio da mesa não puxar o
   catálogo completo a cada hora que o Mestre avança. */
/* O catálogo dos itens que estes PJs carregam (07/11/2026), para a carga.
   Uma leitura por virada de hora, só com os slugs que existem nos inventários. */
async function catalogoDosItensDe(pjs) {
  const slugs = new Set();
  (pjs || []).forEach((pj) => ((pj.inventario && pj.inventario.itens) || []).forEach((it) => { if (it && it.slug) slugs.add(it.slug); }));
  if (slugs.size === 0) return {};
  const { data, error } = await supabaseClient.from('itens').select('*').in('slug', [...slugs]);
  if (error || !data) { console.error('[desgaste] catálogo da carga:', error); return null; }
  return Object.fromEntries(data.map((r) => [r.slug, r]));
}

let _animaisDoCatalogo = null;
async function catalogoDosAnimais() {
  if (_animaisDoCatalogo) return _animaisDoCatalogo;
  const { data, error } = await supabaseClient
    .from('itens').select('slug, criatura_id').not('criatura_id', 'is', null);
  if (error || !data) { console.error('[desgaste] catálogo dos animais:', error); return {}; }
  _animaisDoCatalogo = Object.fromEntries(data.map((r) => [r.slug, r]));
  return _animaisDoCatalogo;
}

/* `soNoRodape` (02/11/2026): na ficha a faixa só existe dentro do trilho de
   baixo (#pg-rodape-slot); sem o espaço — a lista de personagens do Mestre,
   o instante antes de a ficha montar —, não aparece no alto da tela. */
// Quem o relógio não conseguiu cobrar — vai para a mesa, não só para o console.
function textoHorasNaoCobradas(nomes, en) {
  const lista = (nomes || []).join(', ');
  return en
    ? `The clock could not charge the hours of ${lista}. Adjust the conditions on the sheet.`
    : `O relógio não conseguiu cobrar as horas de ${lista}. Ajuste as condições na ficha.`;
}

/* ── MesaNoTopo — a mesa num ícone (06/12/2026) ─────────────────────────
   Usuário: 'O trilho de "localização, temperatura, etc" vai ficar no topo, ao
   lado de mapa, notificação como ícone único.' O círculo do topo (o mesmo da
   busca e do Mapa) abre um painel com a faixa da mesa (CardDataJogoAtual,
   que entra por portal em #mc-mesa-pop-slot). O painel fica montado e só
   escondido: a faixa carrega a data e o relógio da mesa mesmo fechada.
   Fecha no clique fora, no Esc e ao mudar o tamanho da janela; as listas
   da faixa (lugar, hora, clima) e o calendário contam como dentro. */
function MesaNoTopo({ lang, tipProps, fecharTip }) {
  const en = lang === 'en';
  const [aberto, setAberto] = useState(false);
  const [pos, setPos] = useState(null);
  const btnRef = useRef(null);
  const popRef = useRef(null);
  const posicionar = React.useCallback(() => {
    const b = btnRef.current, p = popRef.current;
    if (!b || !p) return;
    const r = b.getBoundingClientRect();
    const w = p.offsetWidth || 0;
    const vw = window.innerWidth || document.documentElement.clientWidth;
    setPos({ top: Math.round(r.bottom + 8), left: Math.round(Math.max(8, Math.min(r.left + r.width / 2 - w / 2, vw - w - 8))) });
  }, []);
  React.useLayoutEffect(() => { if (aberto) posicionar(); }, [aberto, posicionar]);
  useEffect(() => {
    if (!aberto) return undefined;
    const dentro = (el) => !!(el && el.closest && el.closest('.mc-mesa-pop, .select-pill-drop-portal, .cal-overlay, .ms-overlay, .mn-tip'));
    const fora = (e) => {
      if (btnRef.current && btnRef.current.contains(e.target)) return;
      if (!dentro(e.target)) setAberto(false);
    };
    const esc = (e) => { if (e.key === 'Escape' && !document.querySelector('.ms-overlay, .cal-overlay')) setAberto(false); };
    const fechar = () => setAberto(false);
    document.addEventListener('mousedown', fora);
    document.addEventListener('keydown', esc);
    window.addEventListener('resize', fechar);
    // A faixa muda de largura (abriu uma lista, trocou o texto): recentra.
    const ro = typeof ResizeObserver !== 'undefined' && popRef.current ? new ResizeObserver(posicionar) : null;
    if (ro) ro.observe(popRef.current);
    return () => {
      document.removeEventListener('mousedown', fora);
      document.removeEventListener('keydown', esc);
      window.removeEventListener('resize', fechar);
      if (ro) ro.disconnect();
    };
  }, [aberto, posicionar]);
  const rotulo = en ? 'Date, place and weather' : 'Data, local e clima';
  /* O PAINEL MORA DENTRO DA ÁREA PRINCIPAL (09/12/2026, usuário: "continuo sem
     abrir a lista suspensa de armas e armaduras" na Arena, e "ao clicar no
     botão de 'sair da arena', a tela fica congelada"). Pendurado direto no
     #root, o painel entrava ANTES do .mc-root na primeira montagem (o React
     põe o portal no #root antes de pôr a árvore nele) e virava o primeiro
     .menestrel-ui do documento. As listas suspensas, as janelas e os balões
     procuram esse primeiro .menestrel-ui para se desenhar — e iam parar
     dentro deste painel, escondido ([hidden]): a lista "abria" sem aparecer,
     a janela de sair nunca surgia. Medido no Chrome 158 a 2560 × 1440. Agora
     o alvo é o .mc-root, escolhido depois da montagem; dentro dele, o painel
     vem sempre depois. */
  const [raiz, setRaiz] = useState(null);
  React.useLayoutEffect(() => {
    if (typeof document === 'undefined') return;
    setRaiz(document.querySelector('#root .menestrel-ui.mc-root') || document.getElementById('root') || document.body);
  }, []);
  return (
    <>
      <button ref={btnRef} type="button"
        className={'mc-navbusca mc-navbusca--topo mc-mesa-topo' + (aberto ? ' is-active' : '')}
        aria-haspopup="dialog" aria-expanded={aberto} aria-label={rotulo}
        {...(aberto ? {} : tipProps(rotulo))}
        onClick={() => { fecharTip(); setAberto((v) => !v); }}>
        <i className="ti ti-map-pin" aria-hidden="true" />
      </button>
      {raiz && ReactDOM.createPortal(
        <div ref={popRef} className="menestrel-ui mc-mesa-pop" role="dialog" aria-label={rotulo}
          hidden={!aberto}
          style={pos ? { top: pos.top, left: pos.left } : undefined}>
          <div id="mc-mesa-pop-slot" className="mc-mesa-pop-slot" />
        </div>,
        raiz,
      )}
    </>
  );
}

function CardDataJogoAtual({ lang, historiaId, podeEditar, userId, minhasHistorias, mesaAtivaId, setMesaAtivaId, profile, onNovaHistoria, esconderSeletorEBotaoNovo, sidebarLargura = 208, onNovoPersonagem, esconderBotaoPersonagem, dataNascPjAtivo = null, onDataAtual = null, soNoRodape = false }) {
  /* A ALTURA REAL DA PÍLULA (revisão, 22/10/2026): no celular e no tablet ela
     quebra em linhas — e "Novo personagem" pode abrir mais uma. Um número fixo
     deixava o conteúdo por baixo dela. Ref de callback: acompanha o elemento
     mesmo quando ele é recriado; publica a altura em --cdj-h no #root. */
  const roCdj = React.useRef(null);
  const medirCdj = React.useCallback((el) => {
    if (roCdj.current) { roCdj.current.disconnect(); roCdj.current = null; }
    /* Sem a faixa (fora de mesa), a altura dela é zero — e não o último valor
       medido nem o padrão do CSS, que deixavam um vão acima do conteúdo. */
    if (!el) { const r = document.getElementById('root'); if (r) r.style.setProperty('--cdj-h', '0px'); return; }
    if (typeof ResizeObserver === 'undefined') return;
    const raiz = el.closest('#root') || document.documentElement;
    const ro = new ResizeObserver(() => raiz.style.setProperty('--cdj-h', Math.ceil(el.getBoundingClientRect().height) + 'px'));
    ro.observe(el);
    roCdj.current = ro;
  }, []);
  const [tip, abrirTip, fecharTip, manterTip] = useNavTooltip(60);
  /* NO TRILHO DE BAIXO DA CENA (02/11/2026): com a página da Cena num cartão
     ("Este novo padrão de página com os cards dentro de uma página"), a data,
     o lugar, a hora e o tempo descem para o pé dele, no lugar da Experiência
     da Ficha. A Cena abre o espaço (#pg-rodape-slot, 06-historias); nas
     outras telas a faixa segue fixa no alto, como antes. */
  const _usarAlvo = (typeof useAlvoPortal === 'function' ? useAlvoPortal : window.useAlvoPortal || (() => null));
  const alvoDoPe = _usarAlvo('pg-rodape-slot');
  /* NO TOPO, NUM ÍCONE (06/12/2026, usuário: 'O trilho de "localização,
     temperatura, etc" vai ficar no topo, ao lado de mapa, notificação como
     ícone único'): com mesa, a faixa mora no painel do ícone (MesaNoTopo);
     o pé das páginas fica para o que é delas. */
  const alvoTopo = _usarAlvo('mc-mesa-pop-slot');
  const alvoRodape = (historiaId && alvoTopo) || alvoDoPe;
  // No pé da Cena, a faixa não ocupa o alto da tela: a altura dela é zero.
  React.useEffect(() => {
    if (!alvoRodape && !soNoRodape) return;
    const r = document.getElementById('root');
    if (r) r.style.setProperty('--cdj-h', '0px');
  }, [alvoRodape, soNoRodape]);
  const [dataAtual, setDataAtual] = useState(null); // { dia, mes, ano, local } | null
  const [carregando, setCarregando] = useState(true);
  const [editando, setEditando] = useState(null); // null | 'data' | 'local'
  const [rascunho, setRascunho] = useState({ dia: 1, mes: 1, ano: 0, local: '' });
  /* LUGARES DO CATÁLOGO para o local (26/09/2026): "no input de selecionar o
     local, na história, eu quero um dropdown menu com os lugares do
     catálogo". Reinos e cidades do mundo mais as cópias desta aventura,
     carregados quando o campo abre. O local continua gravado como TEXTO (o
     nome), então o que já estava salvo segue valendo — e, se não estiver no
     catálogo, aparece como primeira opção. */
  const [lugares, setLugares] = useState(null);
  /* RECARREGA A CADA ABERTURA (26/09/2026): 'criei vários reinos e cidades, mas
     eles não aparecem no seletor'. A lista era carregada na primeira vez e
     guardada até recarregar a página. Ao fechar o campo ela é descartada, e a
     próxima abertura busca de novo — o que foi criado no Diário entra. */
  useEffect(() => { if (editando !== 'local') setLugares(null); }, [editando, historiaId]);
  useEffect(() => {
    if (editando !== 'local' || lugares) return undefined;
    let cancel = false;
    /* TODOS OS LUGARES (27/09/2026): "ainda não está buscando todos os lugares
       do catálogo". A lista vinha só do mundo + da mesa aberta, e os reinos
       criados no Diário de OUTRA aventura do mesmo Mestre ficavam de fora
       (os 18 da aventura 24 não apareciam nas outras). Agora: o mundo e todas
       as aventuras deste Mestre. A RLS de reinos/cidades deixa ler tudo; o
       filtro por dono é daqui, para não listar o mundo de outros Mestres. */
    (async () => {
      let meus = [];
      try {
        const { data: au } = await supabaseClient.auth.getUser();
        const uid = au && au.user && au.user.id;
        if (uid) {
          const { data: hs } = await supabaseClient.from('historias').select('id').eq('mestre_id', uid);
          meus = (hs || []).map((h) => h.id);
        }
      } catch (_) { meus = []; }
      if (historiaId && !meus.includes(historiaId)) meus.push(historiaId);
      const filtro = meus.length ? `historia_id.is.null,historia_id.in.(${meus.join(',')})` : 'historia_id.is.null';
      const buscar = async (tabela, cols) => {
        try { return await supabaseClient.from(tabela).select(cols).or(filtro); } catch (_) { return { data: null }; }
      };
      const [r, c] = await Promise.all([
        buscar('reinos', 'slug,nome,historia_id'),
        buscar('cidades', 'slug,nome,reino,historia_id'),
      ]);
      if (cancel) return;
      const modelos = new Set(['novo-reino', 'nova-cidade']);
      const reinos = ((r && r.data) || []).filter((e) => !modelos.has(e.slug));
      const cidades = ((c && c.data) || []).filter((e) => !modelos.has(e.slug));
      const nomePorSlug = {};
      reinos.forEach((e) => { if (e.slug) nomePorSlug[e.slug] = e.nome; });
      const vistos = new Set();
      const lista = [];
      const incluir = (nome, reinoSlug) => {
        const n = String(nome || '').trim();
        if (!n || vistos.has(n.toLowerCase())) return;
        vistos.add(n.toLowerCase());
        const reino = reinoSlug ? (nomePorSlug[reinoSlug] || reinoSlug) : null;
        lista.push({ value: n, label: reino ? `${n} — ${reino}` : n, labelBotao: n });
      };
      reinos.forEach((e) => incluir(e.nome, null));
      cidades.forEach((e) => incluir(e.nome, e.reino));
      lista.sort((a, b) => a.value.localeCompare(b.value, 'pt'));
      setLugares(lista);
    })();
    return () => { cancel = true; };
  }, [editando, lugares, historiaId]);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(null);
  // O seletor de local fecha ao clicar fora (ou Esc) sem ter escolhido.
  const localRef = useRef(null);
  useEffect(() => {
    if (editando !== 'local') return undefined;
    const fora = (e) => {
      if (localRef.current && localRef.current.contains(e.target)) return;
      if (e.target.closest && e.target.closest('.select-pill-drop-portal')) return;
      setEditando(null);
    };
    const esc = (e) => { if (e.key === 'Escape') setEditando(null); };
    document.addEventListener('mousedown', fora);
    window.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', fora); window.removeEventListener('keydown', esc); };
  }, [editando]);
  const [tempoAberto, setTempoAberto] = useState(null); // chave da trilha com a lista aberta
  const [horaAberta, setHoraAberta] = useState(false); // lista das 24 horas
  const [calendarioAberto, setCalendarioAberto] = useState(false);
  const tempoDropRef = React.useRef(null);
  const horaDropRef = React.useRef(null);
  // Espelho de `editando` para o ouvinte de realtime, que é montado uma vez
  // por mesa e não pode depender do estado da edição em curso.
  const editandoRef = React.useRef(null);
  useEffect(() => { editandoRef.current = editando; }, [editando]);

  /* O fundo do console é iluminado pela hora da mesa (ver luzDaHora), e quem
     carrega e assina esse jsonb é este card — não o AdminConsole, que é o pai
     e só tem a pintura. Sem este aviso, o Mestre avançaria o relógio e a luz
     só mudaria no F5 seguinte. Vale para o Jogador também: a hora chega a ele
     pelo realtime, e o fundo dele tem que acompanhar. */
  useEffect(() => { if (onDataAtual) onDataAtual(dataAtual); }, [dataAtual, onDataAtual]);

  /* Mesmo trato para a lista do clima, mais o Escape: o grupo inteiro divide um
     ref, então clicar no pill do Vento com a lista da Água aberta troca de lista
     em vez de fechar — é um clique dentro do grupo, e o onClick do pill resolve. */
  useEffect(() => {
    if (!tempoAberto) return undefined;
    const fora = (e) => {
      if (tempoDropRef.current && !tempoDropRef.current.contains(e.target)) setTempoAberto(null);
    };
    const esc = (e) => { if (e.key === 'Escape') setTempoAberto(null); };
    document.addEventListener('mousedown', fora);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', fora);
      document.removeEventListener('keydown', esc);
    };
  }, [tempoAberto]);

  // Idem para a lista das horas, que tem o próprio ref por ser um pill só.
  useEffect(() => {
    if (!horaAberta) return undefined;
    const fora = (e) => {
      if (horaDropRef.current && !horaDropRef.current.contains(e.target)) setHoraAberta(false);
    };
    const esc = (e) => { if (e.key === 'Escape') setHoraAberta(false); };
    document.addEventListener('mousedown', fora);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', fora);
      document.removeEventListener('keydown', esc);
    };
  }, [horaAberta]);

  // Carrega data_jogo_atual sempre que a mesa ativa muda (troca de história do
  // Mestre, ou troca de PJ ativo do Jogador) — mesmo gatilho de CentralMensagens.
  useEffect(() => {
    setEditando(null);
    setErro(null);
    if (!historiaId) { setDataAtual(null); setCarregando(false); return undefined; }
    let cancel = false;
    setCarregando(true);
    /* Na montagem e a cada volta da rede ou da aba (aoVoltar, 05/12/2026): o
       tempo real só traz o que muda DEPOIS de reconectar. Na volta, quem está
       com o formulário aberto não perde o que digitou. */
    const carregarDataDaMesa = async (primeira) => {
      const { data, error } = await supabaseClient
        .from('historias').select('data_jogo_atual').eq('id', historiaId).maybeSingle();
      if (cancel) return;
      setCarregando(false);
      if (error) { console.error('[data-jogo-atual] carga falhou:', error); return; }
      const nova = data && data.data_jogo_atual ? data.data_jogo_atual : null;
      setDataAtual((atual) => (primeira !== true && editandoRef.current ? atual : nova));
    };
    carregarDataDaMesa(true);
    const pararDeVoltar = window.aoVoltar(carregarDataDaMesa);

    /* A data é DA MESA, não de quem olha (15/09/2026): o Mestre avança o dia e
       todo mundo tem que ver o mesmo dia, sem recarregar a página.

       Antes a carga acontecia uma vez, quando a mesa era resolvida — o jogador
       ficava com a data velha na tela até dar F5. `historias` já está na
       publicação de realtime (a mesma que mesa_log e batalhas usam), então é
       só ouvir o UPDATE da linha desta mesa.

       O `select` acima continua sendo a fonte da primeira pintura: realtime
       traz o que MUDA, não o que já estava lá. */
    const canal = (typeof supabaseClient.channel === 'function')
      ? supabaseClient
        .channel('historia_data_' + historiaId + '_' + Math.random().toString(36).slice(2))
        .on('postgres_changes', {
          event: 'UPDATE', schema: 'public', table: 'historias', filter: 'id=eq.' + historiaId,
        }, (payload) => {
          if (cancel) return;
          const nova = payload && payload.new && payload.new.data_jogo_atual;
          // Editando: não puxa o tapete de quem está com o formulário aberto.
          setDataAtual((atual) => (editandoRef.current ? atual : (nova || null)));
        })
        .subscribe()
      : null;

    return () => {
      cancel = true;
      pararDeVoltar();
      if (canal) supabaseClient.removeChannel(canal);
    };
  }, [historiaId]);

  const abrirEdicao = (modo) => {
    if (!podeEditar) return;
    setRascunho({
      dia: (dataAtual && dataAtual.dia) || 1,
      mes: (dataAtual && dataAtual.mes) || 1,
      ano: (dataAtual && dataAtual.ano) || 0,
      local: (dataAtual && dataAtual.local) || '',
    });
    setErro(null);
    setEditando(modo);
  };

  /* O TEMPO DA MESA VIRA EVENTO NO LOG (20/09/2026). Mesmo padrão de
     registrarEventoMesa em 11-ficha e 07-inventario: RPC SECURITY DEFINER que
     grava em mesa_log, e o Realtime distribui para Mestre e Jogadores.

     Não bloqueia nem desfaz nada: a data, a hora e o clima já foram gravados e
     já estão na tela de todo mundo quando isto dispara. Falhar aqui custa uma
     linha no log, não a mudança — por isso o erro só vai para o console.

     `meta` guarda o valor estruturado ao lado do texto já escrito. O texto é
     renderizado no idioma de QUEM MEXEU (é assim que todo evento de mesa já
     funciona); o meta é o que permitiria, um dia, reescrever o evento no
     idioma de quem lê. */
  const registrarEventoMesa = (texto, meta) => {
    if (!historiaId || !texto) return;
    supabaseClient
      .rpc('registrar_evento_mesa', {
        p_historia_id: historiaId,
        p_tipo: 'sistema',
        p_texto: texto,
        p_meta: meta || {},
      })
      .then(({ data, error }) => {
        if (error || (data && data.ok === false)) {
          console.error('[data-jogo-atual] registrar_evento_mesa falhou:', error || data);
        }
      });
  };

  /* ============================== O RELÓGIO DESGASTA A MESA ==============================
     Implementa docs/superpowers/specs/2026-09-20-clima-desgaste-design.md. As
     regras todas moram em 01-core/clima-desgaste.jsx, puras; o que está aqui é
     só a ida ao banco.

     Escreve nos PJs dos OUTROS: a policy personagens_update_own_or_vinculado
     autoriza o Mestre a mexer em quem está em `protagonista_ids` da história
     dele. Não é preciso RPC — foi conferido em pg_policies antes de desenhar.

     Nada disto bloqueia a barra: a hora e o clima já foram gravados e já estão
     na tela de todo mundo quando estas funções rodam. Falhar aqui deixa horas
     PENDENTES, não perdidas — é para isso que serve a âncora. */

  // O instante em que a mesa está, ou null quando ela ainda não tem data.
  const instanteDe = (d) => {
    if (!d || d.dia == null || d.mes == null || d.ano == null) return null;
    return { ano: d.ano, mes: d.mes, dia: d.dia, hora: horaDoJogo(d) };
  };

  /* A ÂNCORA é o instante até onde o desgaste já foi cobrado, e não o relógio
     anterior. A diferença importa quando uma escrita falha: com o relógio como
     referência, aquelas horas sumiriam para sempre; com a âncora, elas ficam
     devendo e são cobradas no próximo movimento.

     Mesa sem âncora (todas, no dia em que isto subir) ancora no relógio atual:
     ninguém acorda devendo quinhentas horas de fome. */
  const ancoraDe = (d) => (d && d.decaimento_em) || instanteDe(d);

  /* ── O CLIMA DESGASTA O BICHO TAMBÉM (06/10/2026) ────────────────────────
     "Eu espero que os efeitos do tempo e do clima também estejam afetando os
      animais." (usuário)

     O estado do animal mora na INSTÂNCIA do inventário, e `personagens
     .inventario` é um jsonb gravado inteiro por três telas (Inventário, Ficha
     e batalha). Por isso a escrita passa por `alterarInventario` —
     compare-and-swap em `inventario_versao`
     (01-core/inventario-concorrencia.jsx): a primeira versão disto gravava num
     UPDATE direto junto do `estado_atual`, e o Mestre avançando o relógio
     apagava o que o jogador acabara de mexer na ficha.

     `comDesgasteNosAnimais` devolve a MESMA lista quando não há animal nenhum,
     e `alterarInventario` não grava nada nesse caso — a esmagadora maioria dos
     PJs não tem bicho, e nenhum deles paga uma escrita por hora de relógio. */
  const desgastarAnimaisDoPj = async (pjId, horas, horaInicial, tempo) => {
    if (!pjId || horas <= 0) return;
    const cat = await catalogoDosAnimais();
    const r = await window.alterarInventario(pjId, (inv) =>
      window.comDesgasteNosAnimais(inv, horas, horaInicial, tempo, cat));
    if (r && !r.ok) console.error('[desgaste] animais do PJ', pjId, r.error);
  };

  /* A BANCADA ANDA COM O RELÓGIO (31/10/2026, atividade Fabricar): as horas
     vão para o item em construção, pela mesma porta do compare-and-swap.
     avancarFabricacao devolve a MESMA lista quando não há nada na bancada, e
     aí alterarInventario não grava. */
  const avancarBancadaDoPj = async (pjId, horas) => {
    if (!pjId || horas <= 0 || typeof window.avancarFabricacao !== 'function') return;
    const r = await window.alterarInventario(pjId, (inv) => {
      // O inventário é o objeto { itens, … }; a fila mexe só na lista.
      const itens = inv && Array.isArray(inv.itens) ? inv.itens : [];
      const andou = window.avancarFabricacao(itens, horas).itens;
      return andou === itens ? inv : { ...inv, itens: andou };
    });
    if (r && !r.ok) console.error('[fabricar] bancada do PJ', pjId, r.error);
  };

  // O mesmo par do personagem: o tique cobra SÓ o degrau do clima que mudou.
  const tiqueNosAnimaisDoPj = async (pjId, trilhaChave, degrauId) => {
    if (!pjId) return;
    const cat = await catalogoDosAnimais();
    const r = await window.alterarInventario(pjId, (inv) =>
      window.comTiqueDeClimaNosAnimais(inv, trilhaChave, degrauId, cat));
    if (r && !r.ok) console.error('[desgaste] tique nos animais do PJ', pjId, r.error);
  };

  /* Devolve { nadaCobrado } quando não conseguiu LER (nada foi cobrado de
     ninguém — a âncora pode voltar) ou { falhas: [nomes] } com quem ficou sem
     gravar (05/12/2026). */
  const aplicarDesgasteNosPJs = async (horas, horaInicial, tempo, instanteNovo) => {
    if (horas <= 0) return { falhas: [] };
    const { data: hist, error } = await supabaseClient
      .from('historias').select('protagonista_ids').eq('id', historiaId).maybeSingle();
    if (error || !hist) { console.error('[desgaste] não consegui ler os protagonistas:', error); return { nadaCobrado: true }; }
    const ids = Array.isArray(hist.protagonista_ids) ? hist.protagonista_ids : [];
    if (ids.length === 0) return { falhas: [] };
    const falhas = [];
    // A linha INTEIRA: a atividade (dormir, meditar…) recupera energia até o
    // máximo da ficha e soma atributo, e os dois saem de calcularFicha.
    const { data: pjs, error: erroPjs } = await supabaseClient
      .from('personagens').select('*').in('id', ids);
    if (erroPjs || !pjs) { console.error('[desgaste] não consegui ler os PJs:', erroPjs); return { nadaCobrado: true }; }
    const semKarma = window.SEM_KARMA || new Set();   // vazio desde 23/10/2026: todos podem ter Karma
    /* A CARGA ACELERA FOME, SEDE E SONO (07/11/2026): o catálogo só dos itens
       que eles carregam, para a faixa de cada um (faixaDeCarga). */
    const catCarga = await catalogoDosItensDe(pjs);
    const consumoDe = (pj) => {
      if (!catCarga || typeof window.calcCarga !== 'function' || typeof window.faixaDeCarga !== 'function') return 0;
      const atr = typeof window.atributosEfetivosPJ === 'function' ? window.atributosEfetivosPJ(pj) : {};
      const c = window.calcCarga(pj.inventario && pj.inventario.itens, catCarga, atr.forca, atr.fisico);
      return window.faixaDeCarga(c.pct).consumoPct;
    };
    /* A hora absoluta da âncora, para a balança da semana (03/12/2026). */
    const _absNovo = typeof window.instanteAbsoluto === 'function' ? window.instanteAbsoluto(instanteNovo) : null;
    const absInicio = _absNovo != null ? _absNovo - horas : null;
    await Promise.all(pjs.map(async (pj) => {
      /* A Licantropia que venceu nesta virada sai do estado (22/10/2026): é o
         que devolve o lobisomem à forma normal em telas que leem o PJ sem a
         data da mesa (card do Mestre, por exemplo). */
      const est = limparTransformacoesVencidas(pj.estado_atual || {}, instanteNovo);
      const tipoAtividade = est.atividade && est.atividade.tipo;
      const mortoAntes = Number(est.vitalidade && est.vitalidade.ef) <= -15
        || (Array.isArray(est.status) && est.status.some((st) => (window.tipoDoStatus || (() => null))(st) === 'morto'));
      /* COMER E BEBER SOZINHO E A BALANÇA DA SEMANA (03/12/2026, usuário: "Se
         o mestre passar o tempo da mesa, os itens consumíveis que diminuem a
         fome e a sede serão consumidos"). desgasteComRefeicoes (01-core/
         clima-desgaste) anda hora a hora: come ao chegar em 50% de fome, bebe
         ao chegar em 75% de sede, e vira a semana no peso. O inventário passa
         pelo compare-and-swap — a conta roda DENTRO dele, sobre a lista que o
         banco tem agora; nada comido, a lista é a mesma e não há escrita. */
      const rodar = (itens) => window.desgasteComRefeicoes({
        condicoes: est.condicoes, itens: mortoAntes ? [] : itens, catalogoBySlug: catCarga || {},
        horaInicial, horas, tempo, atividade: tipoAtividade, consumoPct: consumoDe(pj),
        absInicio, pesoDelta: est.peso_delta,
        pesoBase: typeof window.peso === 'function'
          ? window.peso(pj.raca, pj.genero, typeof window.subracaEfetiva === 'function' ? window.subracaEfetiva(pj) : null) : 0,
      });
      let refeicao = null;
      if (typeof window.desgasteComRefeicoes === 'function') {
        if (!mortoAntes && catCarga && typeof window.alterarInventario === 'function') {
          const rInv = await window.alterarInventario(pj.id, (inv) => {
            const itens = inv && Array.isArray(inv.itens) ? inv.itens : [];
            refeicao = rodar(itens);
            return refeicao.comidos.length ? { ...inv, itens: refeicao.itens } : inv;
          });
          if (rInv && !rInv.ok) { console.error('[fome] inventário do PJ', pj.id, rInv.error); refeicao = rodar([]); }
        }
        if (!refeicao) refeicao = rodar([]);
      }
      const desgastado = refeicao
        ? { ...est, condicoes: refeicao.condicoes, ...(refeicao.pesoDelta ? { peso_delta: refeicao.pesoDelta } : {}) }
        : { ...est, condicoes: decaimentoPorHoras(est.condicoes, horaInicial, horas, tempo, tipoAtividade, consumoDe(pj)) };
      if (refeicao && !refeicao.pesoDelta && 'peso_delta' in desgastado) delete desgastado.peso_delta;
      /* O descanso vem DEPOIS do desgaste: o máximo de EF/EH/KA depende das
         condições (fome tira karma, por exemplo), e vale o das condições que
         a hora deixou. */
      // Morto não descansa nem treina: EF no piso da batalha (EF_MORTE, −15)
      // ou a marca manual de "morto" do Mestre.
      const morto = Number(est.vitalidade && est.vitalidade.ef) <= -15
        || (Array.isArray(est.status) && est.status.some((st) => (window.tipoDoStatus || (() => null))(st) === 'morto'));
      let novo = desgastado;
      if (tipoAtividade) {
        const ficha = calcularFicha({ ...pj, estado_atual: est }, null, desgastado.condicoes);
        const d = ficha.derivadas || {};
        novo = recuperacaoPorAtividade(desgastado, horas, {
          atributos: ficha.atributos,
          maximos: { ef: Number(d.energiaFisica) || 0, eh: Number(d.energiaHeroica) || 0, ka: Number(d.karmamax) || 0 },
          semKarma: semKarma.has(pj.profissao),
          morto,
        });
      }
      /* FILA DE TREINO (22/10/2026): as horas na atividade ligada treinam as
         técnicas e magias compradas; o nível concluído vira usável. A fila
         anda NO BANCO (RPC avancar_treinos, linha travada) — regravar a
         coluna daqui apagava a compra feita entre a leitura e a escrita. */
      const treina = tipoAtividade && !morto && Array.isArray(pj.treinos) && pj.treinos.length > 0;
      const fabrica = tipoAtividade === 'fabricando' && !morto;
      /* O AVISO DA CONDIÇÃO RUIM (08/11/2026): a barra que cruzou para o
         primeiro degrau que cobra vira UM aviso na notificação da mesa —
         ver avisosDeCondicao (01-core/game-data.jsx). Morto não recebe. */
      const _avisos = window.avisosDeCondicao;
      const _prot = window.protecoesVestidas;
      const avisos = (!morto && typeof _avisos === 'function')
        ? _avisos(est.condicoes, novo.condicoes,
            (catCarga && typeof _prot === 'function') ? _prot((pj.inventario && pj.inventario.itens) || [], catCarga) : {},
            [pj.nome, pj.sobrenome].filter(Boolean).join(' '))
        : [];
      return Promise.all([
        /* SÓ O QUE A HORA MUDOU (05/12/2026), sobre a linha de AGORA: entre a
           leitura lá em cima e esta gravação há várias idas ao banco, e gravar
           o estado inteiro apagava o que o jogador salvou nesse meio (poção,
           atividade, status, magia ativa). */
        gravarEstadoAtual(pj.id, patchDeEstadoComRemocoes(pj.estado_atual || {}, novo))
          .then(({ error: e }) => {
            if (!e) return;
            console.error('[desgaste] PJ', pj.id, e);
            falhas.push([pj.nome, pj.sobrenome].filter(Boolean).join(' ') || ('#' + pj.id));
          }),
        ...avisos.map((a) => Promise.resolve(supabaseClient.rpc('registrar_evento_mesa', {
          p_historia_id: historiaId, p_tipo: 'aviso', p_texto: a.texto,
          p_meta: { pj_id: pj.id, condicao: a.condicao },
        })).then(({ error: e }) => { if (e) console.error('[aviso] PJ', pj.id, e); })),
        treina && Promise.resolve(supabaseClient.rpc('avancar_treinos', { p_pj_id: pj.id, p_atividade: tipoAtividade, p_horas: horas }))
          .then(({ error: e }) => { if (e) console.error('[treino] PJ', pj.id, e); }),
        // Os bichos do PJ e a bancada, pela porta do compare-and-swap (ver
        // acima) — um depois do outro: os dois gravam o mesmo inventário.
        desgastarAnimaisDoPj(pj.id, horas, horaInicial, tempo)
          .then(() => fabrica && avancarBancadaDoPj(pj.id, horas)),
      ]);
    }));
    return { falhas };
  };

  /* Chuva coletada. A entrada da água é somada à que existir — e nasce com
     preço nenhum, herdando o do catálogo, porque água da chuva não tem dono.
     CORREÇÃO de 02/10/2026: isto lia estoque_loja como array flat (formato
     antigo); no formato de comércios virava "[]" e a gravação apagava a loja
     inteira da mesa. A conta agora é somarAguaNaLoja (01-core/clima-desgaste),
     que conhece os dois formatos e não toca em nenhum outro item. */
  const aplicarChuvaNaLoja = async (horas, tempo) => {
    const porHora = aguaPorHoraDeChuva(tempo && tempo.agua);
    if (porHora <= 0 || horas <= 0) return;
    const ganho = porHora * horas;
    const { data: hist, error } = await supabaseClient
      .from('historias').select('estoque_loja').eq('id', historiaId).maybeSingle();
    if (error || !hist) { console.error('[desgaste] não consegui ler a loja:', error); return; }
    const novo = somarAguaNaLoja(hist.estoque_loja, ganho, novoInstanceId);
    const { error: erroUp } = await supabaseClient
      .from('historias').update({ estoque_loja: novo }).eq('id', historiaId);
    if (erroUp) console.error('[desgaste] não consegui gravar a loja:', erroUp);
  };

  /* O desgaste de N horas: as condições dos PJs e a água da loja. `horaInicial`
     é a hora da ÂNCORA, não a nova — é dela que o motor parte para saber
     quantas das horas cruzadas caem na janela do sono. */
  /* A cobrança avulsa de mudar o clima: uma hora daquele degrau, em todos os
     PJs da mesa. Percorre os mesmos passos de aplicarDesgasteNosPJs, mas
     chamando tiqueDeClima — que cobra SÓ o efeito do clima, sem a fome, a sede
     de base e o sono, porque o relógio não andou. */
  const aplicarTiqueDeClima = async (trilhaChave, degrauId) => {
    if (trilhaChave !== 'temperatura') return;
    const { data: hist, error } = await supabaseClient
      .from('historias').select('protagonista_ids').eq('id', historiaId).maybeSingle();
    if (error || !hist) { console.error('[desgaste] tique: protagonistas', error); return; }
    const ids = Array.isArray(hist.protagonista_ids) ? hist.protagonista_ids : [];
    if (ids.length === 0) return;
    const { data: pjs, error: erroPjs } = await supabaseClient
      .from('personagens').select('id, estado_atual').in('id', ids);
    if (erroPjs || !pjs) { console.error('[desgaste] tique: PJs', erroPjs); return; }
    await Promise.all(pjs.map((pj) => {
      const est = pj.estado_atual || {};
      const novo = { ...est, condicoes: tiqueDeClima(est.condicoes, trilhaChave, degrauId) };
      return Promise.all([
        gravarEstadoAtual(pj.id, patchDeEstadoComRemocoes(est, novo))
          .then(({ error: e }) => { if (e) console.error('[desgaste] tique PJ', pj.id, e); }),
        tiqueNosAnimaisDoPj(pj.id, trilhaChave, degrauId),
      ]);
    }));
  };

  /* NADA FOI COBRADO: A ÂNCORA VOLTA (05/12/2026). A âncora é gravada junto
     com o relógio, antes da cobrança; se a cobrança nem conseguiu ler os
     personagens (rede fora), ela volta para onde estava e as horas ficam
     DEVENDO de verdade — entram no próximo movimento do relógio. */
  const devolverAncora = async (ancora) => {
    const { data: h, error } = await supabaseClient
      .from('historias').select('data_jogo_atual').eq('id', historiaId).maybeSingle();
    if (error || !h || !h.data_jogo_atual) { console.error('[desgaste] não consegui devolver a âncora:', error); return; }
    const { error: erroUp } = await supabaseClient.from('historias')
      .update({ data_jogo_atual: { ...h.data_jogo_atual, decaimento_em: ancora } }).eq('id', historiaId);
    if (erroUp) { console.error('[desgaste] não consegui devolver a âncora:', erroUp); return; }
    setDataAtual((d) => (d ? { ...d, decaimento_em: ancora } : d));
  };
  const cobrarAgora = async (ancora, instanteNovo, tempo) => {
    const horas = horasEntre(ancora, instanteNovo);
    if (horas <= 0) return;
    const r = await aplicarDesgasteNosPJs(horas, horaDoJogo(ancora), tempo, instanteNovo);
    if (r && r.nadaCobrado) await devolverAncora(ancora);
    if (r && r.nadaCobrado) return;   // a chuva dessas horas entra junto, na próxima
    await aplicarChuvaNaLoja(horas, tempo);
    if (r && r.falhas && r.falhas.length) {
      registrarEventoMesa(textoHorasNaoCobradas(r.falhas, lang === "en"), { horas_nao_cobradas: r.falhas });
    }
  };
  /* UMA COBRANÇA DE CADA VEZ (05/12/2026): avançar a hora duas vezes seguidas
     rodava duas cobranças em paralelo, as duas sobre a mesma leitura dos
     personagens — uma hora de fome sumia e a refeição podia sair em dobro. */
  const filaDaCobranca = useRef(Promise.resolve());
  const cobrarHoras = (ancora, instanteNovo, tempo) => {
    const p = filaDaCobranca.current.then(() => cobrarAgora(ancora, instanteNovo, tempo));
    filaDaCobranca.current = p.catch((e) => { console.error('[desgaste] a cobrança falhou:', e); });
    return filaDaCobranca.current;
  };

  const salvar = async (sobrepor) => {
    const rascunhoFinal = { ...rascunho, ...(sobrepor || {}) };
    setSalvando(true);
    setErro(null);
    // Guardado ANTES do update: é com ele que se decide o que mudou de fato e,
    // portanto, o que merece virar evento no log.
    const anteriorSalvar = dataAtual;
    /* O jsonb é reescrito inteiro pelo update, então TUDO que mora nele tem
       que entrar no payload — inclusive o tempo, que este formulário nem
       mostra. Sem isso, editar o local apagava a condição do tempo. */
    const payload = {
      ...(dataAtual || {}),
      dia: rascunhoFinal.dia, mes: rascunhoFinal.mes, ano: rascunhoFinal.ano, local: String(rascunhoFinal.local || '').trim(),
      tempo: (dataAtual && dataAtual.tempo) || undefined,
    };
    const { error } = await supabaseClient
      .from('historias').update({ data_jogo_atual: payload }).eq('id', historiaId);
    setSalvando(false);
    if (error) {
      console.error('[data-jogo-atual] salvar falhou:', error);
      setErro(error.hint || error.message);
      return;
    }
    setDataAtual(payload);
    setEditando(null);
    /* Data E local numa mesma edição viram DOIS eventos: são duas informações
       diferentes para quem lê o log, e quem só mexeu no local não deve fazer o
       calendário parecer que andou. Por isso cada um só dispara se mudou de
       verdade — comparando com o que estava antes, não com o vazio. */
    const mudouData = !anteriorSalvar
      || anteriorSalvar.dia !== payload.dia
      || anteriorSalvar.mes !== payload.mes
      || anteriorSalvar.ano !== payload.ano;
    const mudouLocal = ((anteriorSalvar && anteriorSalvar.local) || '') !== payload.local;
    if (mudouData) {
      registrarEventoMesa(textoEventoData(payload, lang === "en"),
        { data: { dia: payload.dia, mes: payload.mes, ano: payload.ano } });
    }
    if (mudouLocal) registrarEventoMesa(textoEventoLocal(payload.local, lang === "en"), { local: payload.local });
  };

  // Define a data atual da aventura a partir do calendário (mestre) — preserva o local
  const definirDataAtual = async ({ dia, mes, ano }) => {
    const anterior = dataAtual;
    const ancora = ancoraDe(anterior);
    const instanteNovo = { ano, mes, dia, hora: horaDoJogo(anterior) };
    const payload = {
      ...(anterior || {}),
      dia, mes, ano,
      local: (anterior && anterior.local) || '',
      tempo: (anterior && anterior.tempo) || undefined,
      decaimento_em: instanteNovo,
    };
    const { error } = await supabaseClient
      .from('historias').update({ data_jogo_atual: payload }).eq('id', historiaId);
    if (error) {
      console.error('[data-jogo-atual] definir data falhou:', error);
      window.avisarNaTela(window.traduzirErro(error, lang === "en"), 'erro');
      return { error };
    }
    setDataAtual(payload);
    /* Avançar três dias no calendário são 72 horas de desgaste — data e
       relógio contam igual. Para TRÁS não cobra nada (horasEntre devolve 0) e
       só re-ancora: tempo que passou, passou. */
    await cobrarHoras(ancora, instanteNovo, anterior && anterior.tempo);
    registrarEventoMesa(textoEventoData(payload, lang === "en"), { data: { dia, mes, ano } });
    return {};
  };

  /* Grava UM degrau de UMA trilha. Otimista: a barra já mostra o degrau novo
     enquanto o update viaja — a lista fecha no clique, e esperar o banco para
     repintar deixaria o pill no valor velho por um tempo visível. Falhou, volta
     ao que estava e registra. */
  const definirTempo = async (trilha, prox) => {
    if (!podeEditar || !historiaId) return;
    setTempoAberto(null);
    const anterior = dataAtual;
    if (degrauTempo(trilha, anterior && anterior.tempo) === prox) return;
    /* Espalha o que já estava no jsonb em vez de remontar campo a campo: numa
       mesa que ainda não tem data, remontar inventaria um 1/1/0 e a barra
       passaria a exibir uma data que o Mestre nunca definiu. Mexer no tempo
       tem que mexer SÓ no tempo. */
    const payload = {
      ...(anterior || {}),
      tempo: { ...((anterior && anterior.tempo) || {}), [trilha.chave]: prox.id },
    };
    setDataAtual(payload);
    const { error } = await supabaseClient
      .from('historias').update({ data_jogo_atual: payload }).eq('id', historiaId);
    if (error) {
      console.error('[data-jogo-atual] definir tempo falhou:', error);
      window.avisarNaTela(window.traduzirErro(error, lang === "en"), 'erro');
      setDataAtual(anterior);
      return;   // desfeito na tela, não anuncia no log o que não aconteceu
    }
    /* O TIQUE IMEDIATO. Mudar o degrau cobra UMA HORA daquele clima na hora,
       como se ela tivesse passado sob a condição nova — foi o que o usuário
       pediu depois de mudar o clima e ver as barras paradas.

       A ÂNCORA NÃO ANDA: o relógio não se moveu, e uma âncora adiantada faria
       a próxima virada de hora cobrar de menos. Esta é uma cobrança avulsa,
       por evento, fora da contagem de horas.

       Só a trilha que mudou tique, e na prática só a temperatura desgasta
       condição — água abastece a loja, vento penaliza a VB. Corrigir um clima
       clicado errado cobra assim mesmo: não há desfazer, pela mesma razão que
       o relógio para trás não devolve fome. */
    await aplicarTiqueDeClima(trilha.chave, prox.id);
    if (aguaPorHoraDeChuva(prox.id) > 0) await aplicarChuvaNaLoja(1, payload.tempo);
    const degrauAntes = (anterior && anterior.tempo && anterior.tempo[trilha.chave]) || null;
    registrarEventoMesa(textoEventoTempo(trilha.chave, degrauAntes, prox.id, lang === "en"),
      { tempo: { trilha: trilha.chave, de: degrauAntes, para: prox.id } });
  };

  /* Acerta o relógio da mesa. Mesmo otimismo e mesmo cuidado do definirTempo:
     o jsonb é ESPALHADO, não remontado — remontar inventaria um 1/1/0 numa mesa
     que ainda não definiu data.

     `periodo` continua sendo gravado, agora DERIVADO da hora: é o que uma mesa
     antiga lê enquanto ninguém acerta o relógio dela, e deixar o valor velho
     apodrecendo no jsonb ao lado de uma hora nova seria contradição pura. */
  const definirHora = async (hora) => {
    if (!podeEditar || !historiaId) return;
    setHoraAberta(false);
    const anterior = dataAtual;
    /* A hora de ONDE se partiu, para o log dizer "de 12h para 13h". Vem de
       horaDoJogo e não de `anterior.hora` cru: mesa antiga sem hora gravada
       cai no fallback do período, que é o que a barra estava mostrando. */
    const horaAntes = anterior ? horaDoJogo(anterior) : null;
    /* HORA MENOR VIRA O DIA. Data e relógio são uma linha do tempo só, e o
       tempo só anda para frente: às 22h, escolher 2h são quatro horas depois,
       não vinte antes. Quem precisa voltar usa o calendário. */
    const instanteNovo = proximoInstante(anterior, hora);
    const ancora = ancoraDe(anterior);
    const payload = {
      ...(anterior || {}),
      ...instanteNovo,
      /* Os minutos que a batalha deixou (14/11/2026) zeram ao escolher outra
         hora: "14h" é 14h00. A mesma hora não mexe em nada. */
      // Mesa sem data não ganha minuto: ela nem tem instante.
      ...(instanteNovo.dia != null
        ? { minuto: (anterior && horaAntes === hora && Number.isInteger(anterior.minuto)) ? anterior.minuto : 0 }
        : {}),
      periodo: periodoDaHora(hora),
      decaimento_em: instanteDe(instanteNovo) || undefined,
    };
    setDataAtual(payload);
    const { error } = await supabaseClient
      .from('historias').update({ data_jogo_atual: payload }).eq('id', historiaId);
    if (error) {
      console.error('[data-jogo-atual] definir hora falhou:', error);
      window.avisarNaTela(window.traduzirErro(error, lang === "en"), 'erro');
      setDataAtual(anterior);
      return;   // desfeito na tela, não anuncia no log o que não aconteceu
    }
    /* A âncora já foi gravada acima; o desgaste roda depois e pode falhar sem
       derrubar a hora. Se falhar, as horas ficam devendo — e é justamente por
       isso que a âncora é gravada JUNTO com o relógio, e não depois. */
    const virouODia = instanteNovo.dia != null && anterior && anterior.dia !== instanteNovo.dia;
    await cobrarHoras(ancora, instanteDe(instanteNovo), anterior && anterior.tempo);
    registrarEventoMesa(textoEventoHora(horaAntes, hora, lang === "en"), { de: horaAntes, para: hora });
    // O dia virou junto: quem lê o log precisa saber, e é onde o feriado entra.
    if (virouODia) {
      registrarEventoMesa(textoEventoData(payload, lang === "en"),
        { data: { dia: payload.dia, mes: payload.mes, ano: payload.ano } });
    }
  };

  /* O COBRADOR DA BATALHA (14/11/2026): enquanto este card está montado para
     o Mestre, o encerramento da batalha cobra as horas da luta por aqui — ver
     avancarRelogioDaMesa. Re-registra a cada render para a função nunca ser a
     de um historiaId velho; ao desmontar, sai. */
  useEffect(() => {
    if (!podeEditar || !historiaId) return undefined;
    const reg = { historiaId, cobrar: cobrarHoras };
    window.__menestrelCobrarHoras = reg;
    return () => { if (window.__menestrelCobrarHoras === reg) window.__menestrelCobrarHoras = null; };
  });

  // Carregando ainda bloqueia tudo (evita flash). Sem historiaId mas com
  // onNovoPersonagem disponível, segue renderizando — é exatamente o caso de
  // um Jogador sem nenhum PJ ainda (sem PJ não há história vinculada, então
  // historiaId fica null), e o botão "Novo personagem" precisa aparecer pra
  // ele poder criar o primeiro. Sem historiaId e sem onNovoPersonagem (ex.:
  // outras abas, ou Mestre sem histórias), não há nada útil pra mostrar.
  if (soNoRodape && !alvoRodape) return null;
  if (carregando) return null;
  /* NO PÉ DA MESA, SÓ O MESTRE (02/12/2026, usuário: 'O trilho inferior
     "experiência, peso, etc" vai aparecer apenas na ficha [...] também não vai
     aparecer em "mesa, batalha, etc"', e, perguntado, "Sumir só para o
     Jogador"): é por ali que o Mestre conduz data, lugar, hora e clima. Para o
     Jogador, o pé da Mesa, da Batalha e da Loja fica vazio (o .pg-rodape vazio
     some). As máquinas acima seguem montadas. */
  if (!podeEditar && alvoRodape && alvoRodape.classList && alvoRodape.classList.contains('pg-rodape')) return null;
  /* O BOTÃO ESCONDIDO TAMBÉM CONTA (27/10/2026, pedido do usuário: "acima da
     ficha ainda há um círculo marrom, parece que há um card invisível na tela
     no topo"). Na ficha do Jogador não há mesa (`historiaId` nulo) mas há
     `onNovoPersonagem` — e com o PJ ativo o botão dele vem escondido. O que
     sobrava era um trilho VAZIO: uma pílula de raio 999px com o chão e a
     borda do sistema, do tamanho do próprio respiro. Um círculo marrom. */
  const temBotaoPj = profile === 'player' && !!onNovoPersonagem && !esconderBotaoPersonagem;
  if (!historiaId && !temBotaoPj) return null;

  const en = lang === 'en';
  /* Aparece sempre que o Mestre ESTÁ numa mesa — inclusive quando ele só tem
     uma história. O dropdown antigo se escondia com `length > 1` (uma lista de
     um item não serve pra nada), mas a porta de saída serve: sem ela, um
     Mestre de mesa única entrava e nunca mais via a tela de escolha. */
  /* O "Sair" da mesa saiu da pílula em 22/10/2026 (usuário): mora no seletor
     da mesa, no topo do menu lateral, junto de trocar de mesa e "Todas as
     mesas". O bloco abaixo fica desligado em vez de apagado — a decisão de
     20/09 e o porquê dela seguem no comentário. */
  const mostrarSairMesa = false;

  /* SÓ ÍCONES NO PÉ DA FICHA (17/11/2026): lá o CSS esconde os textos (a linha
     é dividida com Experiência e Peso), então a dica de cada botão leva o valor. */
  const soIcones = !!(alvoRodape && alvoRodape.classList && alvoRodape.classList.contains('fp3-rodape-dados'));
  const faixa = (
    <div className={'menestrel-ui cdj-root' + (alvoRodape ? ' cdj-root--rodape' : '')}
      ref={alvoRodape ? null : medirCdj}
      style={alvoRodape ? undefined : { left: sidebarLargura, transition: 'left .32s cubic-bezier(.4,0,.2,1)' }}>
      {/* O TRILHO (23/10/2026): data, lugar, hora e tempo num trilho só, como a
          barra de ações da ficha. A faixa .cdj-root continua da largura toda;
          o trilho encolhe ao conteúdo dentro dela. */}
      <div className="cdj-trilho">
      {/* SAIR DA MESA, no lugar do dropdown (20/09/2026). "Assim como o
          jogador escolhe o personagem, e continua com ele enquanto não clicar
          no botão sair. Isso deve acontecer com o mestre para a escolha a
          história" (usuário).

          O dropdown listava todas as mesas e trocava com um clique. Agora
          entrar numa mesa é clicar no card dela, e este botão é a porta de
          volta — a mesma gramática do PJ ativo do Jogador.

          O rótulo é a PALAVRA "Sair", não o título da mesa nem um ícone.
          Cheguei a pôr os dois achando que o botão deveria dizer onde o Mestre
          está; ele diz o que o clique FAZ, e quem diz onde a mesa está é a
          própria tela — a lista de histórias já mostra só a mesa ativa. Mesma
          palavra e mesma pele do "Sair" da ficha do Jogador. */}
      {mostrarSairMesa && (() => {
        const historiaAtiva = minhasHistorias.find((h) => h.id === mesaAtivaId);
        return (
          <button
            type="button"
            className="cdj-bar cdj-mesa-sair is-editavel"
            onClick={() => setMesaAtivaId(null)}
            aria-label={(en ? 'Leave table' : 'Sair da mesa') + (historiaAtiva ? ' · ' + historiaAtiva.titulo : '')}
          >
            {en ? 'Leave' : 'Sair'}
          </button>
        );
      })()}
      {/* `dataAtual` pode existir carregando SÓ o tempo (Mestre que mexeu no
          clima antes de definir a data). Data mesmo é a que tem dia. */}
      {/* A barra fica de pé enquanto o local é escolhido (02/10/2026): "A
          barra de localização no topo deve ter o comportamento como as
          demais." Antes, clicar no local trocava a barra INTEIRA por um
          seletor; agora ele abre a lista embaixo do pill, como a hora e o
          clima. */}
      {historiaId && (
          <>
            <button
              type="button"
              className="cdj-bar is-editavel"
              onClick={() => { fecharTip(); setCalendarioAberto(true); }}
              disabled={false}
              aria-label={en ? 'Current in-game date' : 'Data atual do jogo'}
              /* Os balões do trilho do topo dizem O QUE é cada botão (23/10/2026):
                 Calendário, Localização, Horário, Umidade, Vento, Temperatura. */
              {...propsTip(abrirTip, fecharTip, soIcones && dataAtual && dataAtual.dia ? `${en ? 'Calendar' : 'Calendário'} · ${dataAtual.dia}/${dataAtual.mes}/${dataAtual.ano}` : (en ? 'Calendar' : 'Calendário'))}
            >
              <i className="ti ti-calendar-event" aria-hidden="true" />
              {dataAtual && dataAtual.dia ? (
                <span className="cdj-data">
                  {(() => {
                    const nomeMes = FANTASY_MONTHS[dataAtual.mes - 1]?.nome || '';
                    const diaSemana = calcDiaSemanaFantasy(dataAtual.ano, dataAtual.mes, dataAtual.dia);
                    const nomeMesShort = nomeMes.replace(/^Mês /, '');
                    const diaSemanaCap = diaSemana.charAt(0).toUpperCase() + diaSemana.slice(1).toLowerCase();
                    return (<>
                      {/* EM NÚMEROS (10/11/2026, usuário: "No calendário do rodapé, vamos
                          mostrar a data assim: 'Calcato, 3/3/1499'... ao abrir o calendário
                          poderá ser visto o nome do mês"). O nome do mês fica no calendário. */}
                      <span className="cdj-data-longa">{`${diaSemanaCap}, ${dataAtual.dia}/${dataAtual.mes}/${dataAtual.ano}`}</span>
                      {/* No celular, a forma curta — a pílula inteira cabe. */}
                      <span className="cdj-data-curta">{`${dataAtual.dia}/${dataAtual.mes}`}</span>
                    </>);
                  })()}
                </span>
              ) : (
                <span className="cdj-vazio">
                  {podeEditar
                    ? (en ? 'Set the current date' : 'Definir data atual')
                    : (en ? 'Date not set yet' : 'Data ainda não definida')}
                </span>
              )}
            </button>
            {dataAtual && dataAtual.local && (
              <div className="cdj-local-wrap" ref={localRef}>
                <button
                  type="button"
                  className={'cdj-bar' + (podeEditar ? ' is-editavel' : '') + (editando === 'local' ? ' is-open' : '')}
                  onClick={() => {
                    if (!podeEditar) return;
                    if (editando === 'local') { setEditando(null); return; }
                    // O tooltip do pill taparia a primeira linha da lista.
                    fecharTip();
                    abrirEdicao('local');
                  }}
                  aria-disabled={!podeEditar || undefined}
                  aria-label={en ? 'Current in-game location' : 'Local atual do jogo'}
                  {...propsTip(abrirTip, fecharTip, soIcones && dataAtual && dataAtual.local ? `${en ? 'Location' : 'Localização'} · ${dataAtual.local}` : (en ? 'Location' : 'Localização'))}
                  aria-haspopup={podeEditar ? 'listbox' : undefined}
                  aria-expanded={podeEditar ? editando === 'local' : undefined}
                >
                  {/* O TEXTO JUNTO DO ÍCONE (16/11/2026, usuário: "No trilho
                      inferior do rodapé, mostre o texto junto com o ícone em
                      localização, temperatura, etc."). Desfaz o "só o ícone"
                      de 26/10/2026: a informação volta à pílula, e o balão
                      passa a dizer O QUE é o botão, como o do Calendário. */}
                  <i className="ti ti-map-pin" aria-hidden="true" />
                  <span className="cdj-rotulo">{dataAtual.local}</span>
                  {podeEditar && <i className="ti ti-chevron-down mc-navseta" aria-hidden="true" />}
                </button>
                {/* Os lugares do catálogo (26/09/2026), na pele da lista do
                    clima. ESCOLHER JÁ GRAVA (27/09/2026); clicar fora ou Esc
                    fecha sem mudar (efeito localFora, acima). */}
                {editando === 'local' && (
                  <ul className="cdj-local-lista" role="listbox" aria-label={en ? 'Current location' : 'Local atual'}>
                    {lugares === null ? (
                      <li className="cdj-local-aviso">{en ? 'Loading…' : 'Carregando…'}</li>
                    ) : (() => {
                      const atual = String(dataAtual.local || '').trim();
                      const ops = lugares.some((o) => o.value === atual) ? lugares : [{ value: atual, label: atual }, ...lugares];
                      return ops.map((o) => {
                        const ativa = o.value === atual;
                        return (
                          <li
                            key={o.value}
                            role="option"
                            aria-selected={ativa}
                            aria-disabled={salvando || undefined}
                            className={'cdj-tempo-opcao' + (ativa ? ' is-ativa' : '')}
                            onClick={() => {
                              if (salvando) return;
                              setRascunho((r) => ({ ...r, local: o.value }));
                              salvar({ local: o.value });
                            }}
                          >
                            <span className="cdj-tempo-opcao-nome">{o.label}</span>
                            {ativa && <i className="ti ti-check cdj-tempo-check" aria-hidden="true" />}
                          </li>
                        );
                      });
                    })()}
                    {erro && <li className="cdj-local-aviso cdj-local-aviso--erro" role="alert">{erro}</li>}
                  </ul>
                )}
              </div>
            )}
            {/* A HORA DO JOGO — ao lado da data, do local e do clima.
                Era o botão que ALTERNAVA dia↔noite (17/09/2026); virou o
                relógio da mesa (20/09/2026, "um controle apenas da hora, não
                precisa de minutos e segundos"). O sol e a lua continuam aqui,
                agora derivados da hora em vez de escolhidos — ver luzDaHora.

                Clicar ABRE A LISTA das 24, como os pills do clima: ninguém
                avança 14 cliques pra sair das 6h da manhã e chegar às 20h.
                O Jogador só lê, e o pill dele NÃO usa `disabled` — botão
                desabilitado não dispara mouseenter e o tooltip ficaria mudo
                justo pra quem não pode clicar. */}
            <div className="cdj-hora-wrap" ref={horaDropRef}>
              {(() => {
                const luz = luzDaHora(dataAtual);
                const periodo = periodoDoJogo(dataAtual);
                const texto = `${luz.hora}h · ${en ? periodo.en : periodo.pt}`;
                return (<>
                  <button
                    type="button"
                    className={'cdj-bar cdj-periodo cdj-hora' + (podeEditar ? ' is-editavel' : '') + (horaAberta ? ' is-open' : '')}
                    data-periodo={periodo.id}
                    aria-label={(en ? 'In-game hour' : 'Hora do jogo') + ' · ' + texto}
                    aria-haspopup={podeEditar ? 'listbox' : undefined}
                    aria-expanded={podeEditar ? horaAberta : undefined}
                    onClick={() => {
                      if (!podeEditar) return;
                      // O tooltip do pill taparia a primeira linha da lista.
                      fecharTip();
                      setHoraAberta((v) => !v);
                    }}
                    {...propsTip(abrirTip, fecharTip, soIcones ? `${en ? 'Time' : 'Horário'} · ${horaPorExtenso(luz.hora, en)}` : (en ? 'Time' : 'Horário'))}
                  >
                    {/* SÓ O ÍCONE. A regra foi e voltou duas vezes: nasceu
                        assim em 20/09/2026 ("no botão de horário, não precisa
                        do texto '12h', deixe apenas o ícone"), ganhou a hora
                        escrita em 22/10 ("Escrever") e voltou ao ícone em
                        26/10 — "Localização, Horário, Umidade, Vento,
                        Temperatura, Notificações vão ser somente ícones, e o
                        tooltip será a informação dele". O sol e a lua dizem o
                        período; a hora exata vive no balão. */}
                    <i className={'ti ' + periodo.ic} aria-hidden="true" />
                    {/* O texto ao lado (16/11/2026): a hora por extenso, "Meio-Dia". */}
                    <span className="cdj-rotulo">{horaPorExtenso(luz.hora, en)}</span>
                    {podeEditar && <i className="ti ti-chevron-down mc-navseta" aria-hidden="true" />}
                  </button>
                  {horaAberta && (
                    <ul className="cdj-hora-lista" role="listbox" aria-label={en ? 'In-game hour' : 'Hora do jogo'}>
                      {Array.from({ length: 24 }, (_, h) => (
                        <li
                          key={h}
                          role="option"
                          aria-selected={h === luz.hora}
                          data-hora={h}
                          data-periodo={periodoDaHora(h)}
                          className={'cdj-hora-opcao' + (h === luz.hora ? ' is-ativa' : '')}
                          onClick={() => definirHora(h)}
                        >
                          {h}h
                        </li>
                      ))}
                    </ul>
                  )}
                </>);
              })()}
            </div>
            {/* CONDIÇÃO DO TEMPO — ao lado de data e local (16/09/2026).
                Um pill por trilha; clicar abre a lista dos cinco degraus, no
                mesmo molde do seletor de mesa aqui ao lado. Ver TEMPO_TRILHAS. */}
            <div className="cdj-tempo-grupo" role="group" ref={tempoDropRef}
              aria-label={en ? 'Weather' : 'Condição do tempo'}>
              {TEMPO_TRILHAS.map((trilha) => {
                const degrau = degrauTempo(trilha, dataAtual && dataAtual.tempo);
                const texto = textoTempo(trilha, degrau, en);
                const aberta = tempoAberto === trilha.chave;
                const nomeTrilha = en ? trilha.rotulo.en : trilha.rotulo.pt;
                return (
                  <div key={trilha.chave} className="cdj-tempo-wrap">
                    <button
                      type="button"
                      className={'cdj-bar cdj-tempo' + (podeEditar ? ' is-editavel' : '') + (aberta ? ' is-open' : '')}
                      data-tempo={degrau.id}
                      aria-label={texto}
                      aria-haspopup={podeEditar ? 'listbox' : undefined}
                      aria-expanded={podeEditar ? aberta : undefined}
                      onClick={() => {
                        if (!podeEditar) return;
                        // O tooltip do pill taparia a primeira linha da lista.
                        fecharTip();
                        setTempoAberto(aberta ? null : trilha.chave);
                      }}
                      {...propsTip(abrirTip, fecharTip, (trilha.chave === 'agua' ? (en ? 'Humidity' : 'Umidade') : nomeTrilha) + (soIcones ? ' · ' + (en ? degrau.en : degrau.pt) : ''))}
                    >
                      {/* SÓ O ÍCONE (26/10/2026): a palavra do clima saiu da
                          pílula e foi para o balão, que `texto` já monta como
                          "Umidade · Seco". */}
                      <i className={'ti ' + degrau.ic} aria-hidden="true" />
                      {/* O texto ao lado (16/11/2026): o degrau, "Fresco". */}
                      <span className="cdj-rotulo">{en ? degrau.en : degrau.pt}</span>
                      {podeEditar && <i className="ti ti-chevron-down mc-navseta" aria-hidden="true" />}
                    </button>
                    {aberta && (
                      <ul className="cdj-tempo-lista" role="listbox" aria-label={nomeTrilha}>
                        {trilha.degraus.map((d) => (
                          <li
                            key={d.id}
                            role="option"
                            aria-selected={d.id === degrau.id}
                            data-tempo={d.id}
                            className={'cdj-tempo-opcao' + (d.id === degrau.id ? ' is-ativa' : '')}
                            onClick={() => definirTempo(trilha, d)}
                          >
                            <i className={'ti ' + d.ic + ' cdj-tempo-ic'} aria-hidden="true" />
                            <span className="cdj-tempo-opcao-nome">{en ? d.en : d.pt}</span>
                            {d.id === degrau.id && <i className="ti ti-check cdj-tempo-check" aria-hidden="true" />}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
            {calendarioAberto && (
              <CalendarioFantasyModal
                dataAtual={dataAtual}
                dataNasc={dataNascPjAtivo}
                lang={lang}
                historiaId={historiaId}
                podeEditar={podeEditar}
                userId={podeEditar ? null : userId}
                onDefinirDataAtual={definirDataAtual}
                onClose={() => setCalendarioAberto(false)}
              />
            )}
          </>
      )}
      {/* "Nova história" só FORA de uma mesa (20/09/2026). Dentro dela a lista
          mostra um card só — o da mesa ativa — e um botão de criar ali dentro
          convida a sair do lugar sem dizer que sai. Criar pertence à tela de
          escolha, junto com os outros cards, que é para onde o "Sair" leva.
          Mesma gramática do Jogador: ele cria personagem na lista, não de
          dentro da ficha de um. */}
      {profile === 'master' && onNovaHistoria && !editando && !esconderSeletorEBotaoNovo && !mesaAtivaId && (
        <button
          type="button"
          className="cdj-pill-btn-salvar"
          onClick={onNovaHistoria}
          style={{
            pointerEvents: 'auto',
            background: 'linear-gradient(135deg,var(--ouro) 0%,var(--ouro-2) 100%)',
            border: 'none', borderRadius: 999, height: 32, outline: 'none',
            fontFamily: "var(--font-body)", fontSize: 'var(--fs-sm)', fontWeight: 600, flexShrink: 0,
            color: 'var(--sobre-vivo)',
            padding: '0 18px 0 14px', cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 6,
          }}
        >
          {en ? 'New story' : 'Nova história'}
        </button>
      )}
      {profile === 'player' && onNovoPersonagem && !editando && !esconderBotaoPersonagem && (
        <button
          type="button"
          className="cdj-pill-btn-salvar"
          onClick={onNovoPersonagem}
          style={{
            pointerEvents: 'auto',
            background: 'linear-gradient(135deg,var(--ouro) 0%,var(--ouro-2) 100%)',
            border: 'none', borderRadius: 999, height: 32, outline: 'none',
            fontFamily: "var(--font-body)", fontSize: 'var(--fs-sm)', fontWeight: 600, flexShrink: 0,
            color: 'var(--sobre-vivo)',
            padding: '0 18px 0 14px', cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 6,
          }}
        >
          {en ? 'New character' : 'Novo personagem'}
        </button>
      )}
      {/* O sino morou aqui de 26 a 30/10/2026; foi para o menu lateral
          (ver CentralMensagens). */}
      </div>
      <NavTooltip tip={tip} onEnter={manterTip} onLeave={fecharTip} abaixo={!alvoRodape} />
    </div>
  );
  return alvoRodape ? ReactDOM.createPortal(faixa, alvoRodape) : faixa;
}

/* ============================== [9.6] RolagemLivreFab — botões flutuantes D20 e D10 ==============================
   Dois botões independentes no canto superior direito da tela:
     - Fab principal (ícone ti-icosahedron, .rl-fab) → D20 livre
     - Fab secundário (label "D10", .rl-fab-d10) → D10 livre, posicionado
       abaixo do principal com a mesma pele visual (vidro escuro + blur + dourado)

   Cada botão abre seu próprio overlay. Ambos disparam registrar_evento_mesa
   ao assentar (sem historiaId, notificação silenciosa — igual comportamento
   anterior).

   Globals defensivos (typeof + window) igual ficha.jsx:
     - RolagemD20Overlay  (dado-d20.jsx, Fase 02)
     - RolagemD10Overlay  (dado-d10.jsx, Fase 02)

   NOTA (07/2026): a cópia inline do DadoD10/RolagemD10Overlay que vivia aqui
   (antiga seção 9.5) foi removida — o canônico é src/02-shell/dado-d10.jsx,
   importado no main.tsx logo após dado-d20.jsx (mesmo padrão do D20). */
function RolagemLivreFab({ lang, historiaId, nomeUsuario }) {
  const [tip, abrirTip, fecharTip, manterTip] = useNavTooltip(60);
  const [abertoD20, setAbertoD20] = useState(false);
  const [abertoD10, setAbertoD10] = useState(false);
  const en = lang === 'en';

  /* Na barra de ações da ficha (22/10/2026), quando o console a oferece. */
  const alvoAcoes = useAlvoPortal('mc-acoes-ficha');
  const _RolagemD20Overlay = (typeof RolagemD20Overlay !== 'undefined' ? RolagemD20Overlay : null) || window.RolagemD20Overlay || null;
  const _RolagemD10Overlay = (typeof RolagemD10Overlay !== 'undefined' ? RolagemD10Overlay : null) || window.RolagemD10Overlay || null;

  const aoResultado = (res) => {
    if (!historiaId) return;
    const nome  = primeiroNome(nomeUsuario) || (en ? 'Someone' : 'Alguém');
    const valor = res.d20 ?? res.d10;
    const tipo  = res.d20 != null ? 'd20' : 'd10';
    const faces = tipo === 'd20' ? 20 : 10;
    /* "Lirael fez um rolamento livre e obteve 17 de 20." (27/09/2026)
       Com crítico, uma notificação só para os dois dados (17/11/2026): o
       RolagemD20Overlay entrega o final com o do primeiro em res.criticoAntes. */
    /* O épico e a catástrofe saem do SEGUNDO dado (06/12/2026: ele só
       qualifica o primeiro), então o primeiro é sempre "um crítico" ou "uma
       falha crítica", e o em série vai no fim da frase. */
    const rotuloCrit = res.criticoAntes
      ? (res.criticoAntes === 'falha' ? (en ? 'a critical failure' : 'uma falha crítica') : (en ? 'a critical' : 'um crítico'))
      : null;
    const serieTxt = res.emSerie
      ? (res.criticoAntes === 'falha' ? (en ? ': a catastrophe' : ': uma catástrofe') : (en ? ': an epic' : ': um épico'))
      : '';
    const texto = rotuloCrit
      ? (en
        ? `${nome} made a free roll, got ${rotuloCrit}, rolled again and got ${valor} out of ${faces}${serieTxt}.`
        : `${nome} fez um rolamento livre, tirou ${rotuloCrit}, rolou novamente e obteve ${valor} de ${faces}${serieTxt}.`)
      : en
      ? `${nome} made a free roll and got ${valor} out of ${faces}.`
      : `${nome} fez um rolamento livre e obteve ${valor} de ${faces}.`;
    supabaseClient
      .rpc('registrar_evento_mesa', {
        p_historia_id: historiaId,
        p_tipo: 'teste',
        p_texto: texto,
        p_meta: { [tipo]: valor, livre: true, ...(res.criticoAntes ? { critico_antes: res.criticoAntes, em_serie: !!res.emSerie, d20_antes: res.dadosAntes } : {}) },
      })
      .then(({ error }) => {
        if (error) console.error('[RolagemLivreFab] registrar_evento_mesa falhou:', error);
      });
  };

  return (
    <>
      {(() => { const dados = (
      <div className={'menestrel-ui rl-root' + (alvoAcoes ? ' mc-acao-grupo' : '')}>
        {/* Fab D20 — .rl-fab garante pointer-events:auto */}
        <button
          type="button"
          className="rl-fab"
          onClick={() => setAbertoD20(true)}
          aria-label={en ? 'Free roll D20' : 'Rolamento livre D20'}
          {...(alvoAcoes ? {} : propsTip(abrirTip, fecharTip, 'D20'))}
        >
          {/* Na barra, com o nome, como Habilidades e Magias (23/10/2026). */}
          <i className="ti ti-number-20-small" aria-hidden="true" />
          {alvoAcoes && <span className="mc-acao-rotulo">D20</span>}
        </button>

        {/* Fab D10 — também usa .rl-fab para herdar pointer-events:auto;
            sobrescreve top para empilhar abaixo do D20 */}
        <button
          type="button"
          className="rl-fab"
          style={alvoAcoes ? undefined : { top: 76 }}
          onClick={() => setAbertoD10(true)}
          aria-label={en ? 'Free roll D10' : 'Rolamento livre D10'}
          {...(alvoAcoes ? {} : propsTip(abrirTip, fecharTip, 'D10'))}
        >
          <i className="ti ti-number-10-small" aria-hidden="true" />
          {alvoAcoes && <span className="mc-acao-rotulo">D10</span>}
        </button>
        <NavTooltip tip={tip} onEnter={manterTip} onLeave={fecharTip} />
      </div>); /* Os dados SAÍRAM da barra de ações da ficha (23/10/2026, pedido do usuário); fora da ficha seguem flutuando. */ return alvoAcoes ? null : dados; })()}

      {/* Overlay D20 */}
      {abertoD20 && _RolagemD20Overlay && (() => {
        const D20Overlay = _RolagemD20Overlay;
        return (
          <D20Overlay
            nome={en ? 'Free Roll' : 'Rolamento Livre'}
            livre
            lang={lang}
            onClose={() => setAbertoD20(false)}
            onResultado={aoResultado}
          />
        );
      })()}

      {/* Overlay D10 */}
      {abertoD10 && _RolagemD10Overlay && (() => {
        const D10Overlay = _RolagemD10Overlay;
        return (
          <D10Overlay
            nome={en ? 'Free Roll' : 'Rolamento Livre'}
            lang={lang}
            onClose={() => setAbertoD10(false)}
            onResultado={aoResultado}
          />
        );
      })()}
    </>
  );
}

/* ============================== [10] AdminConsole — moldura migrada (Grimório do dragão) ==============================
   Substitui a função AdminConsole inteira em src/10-shell/shell.jsx
   (de `function AdminConsole(...) {` até o `}` logo antes de `function App() {`).
   NÃO mexer no Object.assign(window, { ... AdminConsole ... }) do fim do arquivo.

   O que mudou: SÓ a moldura (fundo + glows + sidebar + container do main) virou visual novo,
   inline + tokens (regra de ouro). Toda a lógica (perfil, seções, persistência) e o SWITCH das abas
   continuam idênticos — o conteúdo de cada aba segue no estilo legado, pra migrarmos um a um depois.
*/
/* Decide se a troca de perfil (Mestre/Jogador) deve ir pro banco.
   `noServidor` é o que sabemos estar gravado em profiles.perfil_tipo;
   null/undefined = ainda NÃO sabemos, e nesse estado nunca se escreve —
   é essa a guarda que impede o palpite da montagem de virar verdade.

   `noServidor` é acompanhado à parte (estado próprio, atualizado a cada
   escrita) em vez de sair da prop userProfile: a prop nunca é refetchada, e
   compará-la faria master→player→master pular a segunda escrita. */
/* Qual mesa deve ficar ativa depois que a lista de histórias chega.

   Devolve o id novo, ou `undefined` quando não há nada a mudar — e essa
   distinção é o recurso inteiro: `null` é "saia da mesa", `undefined` é "não
   toque no estado". Confundir os dois é o que fazia o console reentrar na mesa
   logo depois do Mestre sair dela.

   Lista `null`/`undefined` significa "a busca ainda não voltou", e é diferente
   de lista vazia: tratar carregamento como vazio apagava a mesa salva a cada
   recarga da página. Ver 10-shell/mesa-ativa.test.js. */
function proximaMesaAtiva(minhasHistorias, mesaAtivaId) {
  if (!Array.isArray(minhasHistorias)) return undefined;   // ainda carregando
  if (!mesaAtivaId) return undefined;                      // fora de mesa, por escolha
  if (minhasHistorias.some((h) => h.id === mesaAtivaId)) return undefined;
  return null;                                             // a mesa salva sumiu
}

/* A CONTA QUE VALE AGORA (15/11/2026) — o espelho, na tela, de
   public.conta_efetiva (scripts/sql/tipos-de-conta-e-forum-2026-11-15.sql):
   o Nobre com a validade vencida vale Plebeu. Quem decide é o banco; isto só
   evita oferecer o que ele vai recusar. */
const LIMITES_DA_CONTA = {
  imperador:   { mestre: true,  historias: null, personagens: null },
  conselheiro: { mestre: true,  historias: null, personagens: null },
  nobre:       { mestre: true,  historias: 1,    personagens: 4 },
  plebeu:      { mestre: false, historias: 0,    personagens: 1 },
};
function contaEfetivaDoPerfil(perfil) {
  const tipo = perfil && perfil.tipo_conta;
  if (!LIMITES_DA_CONTA[tipo]) return 'plebeu';
  if (tipo === 'nobre' && perfil.conta_valida_ate && new Date(perfil.conta_valida_ate).getTime() < Date.now()) return 'plebeu';
  return tipo;
}
/* "A conta Plebeu permite 1 personagem…" — a mesma frase do banco, antes do clique. */
function avisoLimitePersonagens(conta, lang) {
  const en = lang === 'en';
  // O Plebeu não vê aviso (17/11/2026, usuário: "Remova esse texto 'A conta Plebeu permite 1 personagem…' da conta de plebeu").
  if (conta === 'nobre') return en ? 'A Noble account has up to 4 characters. Delete one to create another.' : 'A conta Nobre permite 4 personagens. Exclua um para criar outro.';
  return null;
}

function devePersistirPerfil(noServidor, local) {
  if (noServidor === null || noServidor === undefined) return false;
  return noServidor !== local;
}

/* ── A BARRA INFERIOR DO CELULAR (padrão de navegação, 05/12/2026) ──────────
   Usuário, sobre a proposta de padronização: "Pode aplicar as sugestões."
   Os quatro primeiros destinos da faixa e, no Jogador, o INVENTÁRIO logo
   depois da Ficha: é o que ele abre o tempo todo numa cena, e no celular só
   existia dentro do trilho da ficha. Já era a intenção de 23/10/2026 ("os
   quatro atalhos do Jogador são Ficha, Inventário, Loja e Mesa"); o
   Inventário caiu da barra de carona quando saiu do MENU, em 30/10/2026
   ("vai sair do menu lateral esquerdo e vai ficar no trilho") — e do menu
   ele continua fora: entra só aqui, na barra.
   O Diário fica no "Mais" (várias folhas de mesmo peso), como antes. */
function destinosDaBarraInferior(nos, profile) {
  return (nos || [])
    .filter((n) => n.id !== 'diario' && !(n.secao === 'ficha' && n.filtro && n.filtro !== 'ficha'))
    .flatMap((n) => (profile === 'player' && n.secao === 'ficha' ? [n, { secao: 'inventario' }] : [n]))
    .slice(0, 4);
}
Object.assign(window, { destinosDaBarraInferior });

function AdminConsole({ user, userProfile, onLogout, t, lang, setLang }) {
  const ac = ADMIN_COPY[lang] || ADMIN_COPY.pt;
  const [navTip, abrirNavTip, fecharNavTip, manterNavTip] = useNavTooltip(60);
  /* O MENU LATERAL (23/10/2026): sempre recolhido na coluna dos ícones e
     expandido por cima da página ao passar o mouse (ou ao navegar com o
     teclado dentro dele) — "Remova o botão de expandir o menu lateral, ele vai
     ficar sempre retraído, e vai expandir ao passar o mouse." Só CSS
     (.mc-sidebar:hover / :focus-within); ver index.css. */

  // Perfil persistido.
  // Prioridade de restauração: Supabase (userProfile prop) > localStorage > 'player' (novo usuário).
  // O valor inicial é um PALPITE: o AdminConsole monta antes de userProfile
  // chegar (App faz setUser(u) e só então `await carregarProfile(u)`).
  /* MESTRE SÓ O ADMINISTRADOR (23/10/2026): "Apenas a conta richardnanet@gmail.com
     poderá ser mestre ou jogador, todas as outras contas serão jogadores
     automaticamente." O banco garante o mesmo (trg_mestre_somente_admin). */
  const ehAdmin = String((user && user.email) || '').toLowerCase() === 'richardnanet@gmail.com';
  const [profileEscolhido, setProfile] = useState(() => {
    if (userProfile && typeof userProfile.perfil_tipo === 'string') return userProfile.perfil_tipo;
    try { const s = localStorage.getItem('menestrel.profile'); if (s === 'master' || s === 'player') return s; }
    catch (e) {}
    return 'player'; // padrão para contas novas
  });

  /* MESTRE É DE QUEM PAGA (15/11/2026): "Teremos a conta gratuita chamada de
     Plebeu, que não poderá mudar seu perfil para mestre" (usuário). Nobre em
     dia, Conselheiro e Imperador escolhem; Plebeu é sempre Jogador. O banco
     garante o mesmo (trg_mestre_somente_admin). */
  const contaEfetiva = ehAdmin ? 'imperador' : contaEfetivaDoPerfil(userProfile);
  const podeMestrar = LIMITES_DA_CONTA[contaEfetiva].mestre;
  const profile = podeMestrar ? profileEscolhido : 'player';
  // As outras fases leem a conta daqui (Personagens: o limite antes do +).
  if (typeof window !== 'undefined') window.contaDoUsuario = { efetiva: contaEfetiva, limites: LIMITES_DA_CONTA[contaEfetiva] };

  /* A PALETA DO USUÁRIO (23/10/2026): a do perfil no servidor manda; antes
     dela chegar, a da última visita (localStorage, já aplicada no index.html
     para não piscar). Escolher grava em profiles.paleta. */
  const [paleta, setPaleta] = useState(() => {
    try { const v = localStorage.getItem('menestrel.paleta'); return PALETAS.some((p) => p.id === v) ? v : PALETA_PADRAO; } catch (e) { return PALETA_PADRAO; }
  });
  useEffect(() => { aplicarPaleta(paleta); }, [paleta]);
  useEffect(() => {
    if (userProfile && PALETAS.some((p) => p.id === userProfile.paleta)) setPaleta(userProfile.paleta);
  }, [userProfile && userProfile.paleta]);
  const escolherPaleta = async (id) => {
    setPaleta(id);
    const { error } = await supabaseClient.from('profiles').update({ paleta: id }).eq('id', user.id);
    if (error) console.error('[paleta] não gravou:', error);
  };
  // A fonte dos títulos, do mesmo jeito (15/11/2026).
  const [fonte, setFonte] = useState(() => {
    try { const v = localStorage.getItem('menestrel.fonte'); return FONTES.some((f) => f.id === v) ? v : FONTE_PADRAO; } catch (e) { return FONTE_PADRAO; }
  });
  useEffect(() => { aplicarFonte(fonte); }, [fonte]);
  useEffect(() => {
    if (userProfile && FONTES.some((f) => f.id === userProfile.fonte)) setFonte(userProfile.fonte);
  }, [userProfile && userProfile.fonte]);
  const escolherFonte = async (id) => {
    setFonte(id);
    const { error } = await supabaseClient.from('profiles').update({ fonte: id }).eq('id', user.id);
    if (error) console.error('[fonte] não gravou:', error);
  };

  /* O MODO DE NOTIFICAÇÃO (11/11/2026), como a paleta: o do perfil no
     servidor manda quando existe (profiles.notificacoes); antes dele, e no
     aparelho, o da última escolha (localStorage). */
  const [modoNotificacao, setModoNotificacao] = useState(() => {
    try { return modoNotificacaoValido(localStorage.getItem('menestrel.notificacoes')); } catch (e) { return MODO_NOTIFICACAO_PADRAO; }
  });
  useEffect(() => {
    if (userProfile && MODOS_NOTIFICACAO.some((m) => m.id === userProfile.notificacoes)) setModoNotificacao(userProfile.notificacoes);
  }, [userProfile && userProfile.notificacoes]);
  const escolherModoNotificacao = async (id) => {
    const v = modoNotificacaoValido(id);
    setModoNotificacao(v);
    try { localStorage.setItem('menestrel.notificacoes', v); } catch (e) {}
    const { error } = await supabaseClient.from('profiles').update({ notificacoes: v }).eq('id', user.id);
    if (error) console.error('[notificacoes] não gravou no perfil (fica no aparelho):', error);
  };
  const [configAberto, setConfigAberto] = useState(false);

  // O que sabemos estar GRAVADO no servidor. null = ainda não sabemos — e
  // nesse estado não se escreve nada (ver devePersistirPerfil).
  const [perfilNoServidor, setPerfilNoServidor] = useState(null);
  // O usuário clicou no seletor nesta sessão? Se sim, a escolha dele vence o
  // valor que vier do servidor — que é mais velho que o clique.
  const trocaManualRef = React.useRef(false);
  const escolherPerfil = React.useCallback((novo) => {
    trocaManualRef.current = true;
    setProfile(novo);
  }, []);

  // Primeira chegada de userProfile: registra o que o servidor tem e adota
  // esse valor, a menos que o usuário já tenha trocado à mão nesta sessão.
  useEffect(() => {
    if (perfilNoServidor !== null) return;   // já sabemos
    if (!userProfile) return;                // ainda não carregou: não sabemos nada
    const doServidor = userProfile.perfil_tipo;
    if (doServidor !== 'master' && doServidor !== 'player') {
      // Carregou, mas a coluna está vazia/inválida (linha antiga, ou trigger
      // que nasceu sem default). Isso É saber o que há lá: nada. Marca com ''
      // pra que devePersistirPerfil libere a gravação e o palpite local vire
      // o valor de verdade — sem isso a guarda de null travaria a escrita
      // para sempre nessas contas.
      setPerfilNoServidor('');
      return;
    }
    setPerfilNoServidor(doServidor);
    if (!trocaManualRef.current) setProfile(doServidor);
  }, [userProfile, perfilNoServidor]);

  useEffect(() => {
    try { localStorage.setItem('menestrel.profile', profile); } catch (e) {}
  }, [profile]);

  // Persiste no Supabase para restaurar entre dispositivos/sessões.
  //
  // ⚠️ A guarda de devePersistirPerfil é o que fecha uma corrida real: este
  // efeito rodava na MONTAGEM e mandava o palpite inicial pro banco antes de
  // userProfile chegar. Num dispositivo novo (sem localStorage) o palpite é
  // 'player', e esse UPDATE podia ganhar do SELECT do carregarProfile — o
  // Mestre entrava como jogador, e de forma PERSISTENTE, porque o valor errado
  // já tinha sido gravado. Cobertura: 10-shell/perfil-persistencia.test.js.
  useEffect(() => {
    if (!user || !user.id) return;
    if (!devePersistirPerfil(perfilNoServidor, profile)) return;
    // Otimista: assume gravado pra não reescrever em loop. Se falhar, a tela
    // fica certa e o banco velho — a próxima troca tenta de novo.
    setPerfilNoServidor(profile);
    supabaseClient
      .from('profiles')
      .update({ perfil_tipo: profile })
      .eq('id', user.id)
      .then(({ error: err }) => {
        if (err) console.error('[perfil] update de perfil_tipo falhou:', err);
      });
  }, [profile, perfilNoServidor, user]);

  // Seção atual também persiste. Se trocou de perfil e a seção não existe mais lá, cai na primeira.
  // "inventario" e "loja" foram removidos do menu lateral.
  // "guia_personagem" é tratada como seção especial (fora do ADMIN_SECTIONS) — não aparece
  // no menu lateral, só é acessada via onHelp. Por isso o useEffect de guarda não a reverte.
  /* MESA EM SESSÃO (22/10/2026): os destinos novos (Cena, Batalha, Loja da
     mesa, Jogadores; Ficha, Inventário, Loja) vêm de SECOES_DA_MESA e entram
     na FRENTE — a primeira seção é a porta de entrada de cada perfil. */
  const SECTIONS_OCULTAS = [];
  const SECTIONS_ESPECIAIS = ['guia_personagem', 'historias'];
  const _extras = ((typeof SECOES_DA_MESA !== 'undefined' && SECOES_DA_MESA[profile]) || []).map((e) => ({ id: e.id, icone: e.icone, rotulo: e.rotulo }));
  const sections = [
    ..._extras,
    ...(ADMIN_SECTIONS[profile] || []).filter((s) => !SECTIONS_OCULTAS.includes(s.id) && !_extras.some((e) => e.id === s.id)),
  ];
  const [currentId, setCurrentId] = useState(() => {
    /* A porta antiga vira a nova (22/10/2026): quem parou em Histórias entra
       na Cena; quem parou em Meus Personagens, na Ficha. */
    const MIGRA = { historias: 'cena', personagens_j: 'ficha' };
    /* O ENDEREÇO vence a memória (05/12/2026): quem abre um link com
       ?pagina=… cai nela; a guarda logo abaixo devolve à primeira se a página
       não existir para este perfil. */
    const daUrl = typeof window.telaDaUrl === 'function' ? window.telaDaUrl(window.location.search).pagina : '';
    if (daUrl) return MIGRA[daUrl] || daUrl;
    try { const v = localStorage.getItem('menestrel.section'); return (v && (MIGRA[v] || v)) || sections[0].id; }
    catch (e) { return sections[0].id; }
  });
  /* A BARRA NA LINHA DO CARTÃO (03/12/2026, usuário: "Escolher mesa do lado
     esquerdo, e o botão de conta do lado direito, precisam ficar alinhados com
     o card central abaixo"). A barra calculava a sua margem para uma coluna
     fixa de 1680px; o cartão segue a coluna da página (outra largura em tela
     grande, na Ficha, na batalha) e ainda perde a barra de rolagem da área.
     Agora ela MEDE: as bordas do .mc-content viram --barra-esq/--barra-dir na
     raiz, e o CSS da faixa as usa. Só no computador (a barra do celular é
     outra). */
  useEffect(() => {
    if (typeof window === 'undefined' || typeof ResizeObserver !== 'function') return undefined;
    const raiz = document.querySelector('#root .menestrel-ui.mc-root');
    const conteudo = document.querySelector('#root .mc-main > .mc-content');
    const area = document.querySelector('#root .mc-main');
    if (!raiz || !conteudo) return undefined;
    const medir = () => {
      if (window.innerWidth <= 768) { raiz.style.removeProperty('--barra-esq'); raiz.style.removeProperty('--barra-dir'); return; }
      const r = conteudo.getBoundingClientRect();
      const largura = document.documentElement.clientWidth || window.innerWidth;
      if (!(r.width > 0)) return;
      raiz.style.setProperty('--barra-esq', Math.max(0, Math.round(r.left)) + 'px');
      raiz.style.setProperty('--barra-dir', Math.max(0, Math.round(largura - r.right)) + 'px');
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(conteudo);
    if (area) ro.observe(area);
    window.addEventListener('resize', medir);
    return () => { ro.disconnect(); window.removeEventListener('resize', medir); };
  }, [currentId]);
  useEffect(() => {
    // Não reverte seções especiais (guia_personagem etc.) — navegadas via onHelp,
    // não precisam estar no ADMIN_SECTIONS.
    if (SECTIONS_ESPECIAIS.includes(currentId)) return;
    if (!sections.find((s) => s.id === currentId)) {
      setCurrentId(sections[0].id);
    }
    // `sections` FORA das deps de propósito: é derivado de `profile` por um
    // .filter() que devolve array novo a cada render, então listá-lo fazia
    // este efeito rodar em TODO render sem nunca ter o que fazer. `profile` é
    // a única entrada que muda o conteúdo dele.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, currentId]);
  useEffect(() => {
    try { localStorage.setItem('menestrel.section', currentId); } catch (e) {}
  }, [currentId]);

  /* O FILTRO da folha do menu (26/09/2026): "Magias Básicas" é a seção
     `magias` com filtro 'Básica'. Vazio = a lista inteira. Persiste como a
     seção, para o F5 voltar à mesma página. */
  const [secaoFiltro, setSecaoFiltro] = useState(() => {
    const daUrl = typeof window.telaDaUrl === 'function' ? window.telaDaUrl(window.location.search) : null;
    if (daUrl && daUrl.pagina) return daUrl.folha;
    try { return localStorage.getItem('menestrel.sectionFiltro') || ''; }
    catch (e) { return ''; }
  });
  /* A TELA NA URL (05/12/2026). Navegar empilha uma entrada no histórico; o
     Voltar do navegador a lê de volta — antes ele saía do app. A primeira
     gravação SUBSTITUI a entrada (não cria um degrau a mais), e a que veio do
     próprio Voltar não é empilhada de novo. */
  const urlEscrita = useRef(false);
  const veioDoHistorico = useRef(false);
  useEffect(() => {
    if (typeof window.urlDaTela !== 'function' || !window.history || !window.history.pushState) return;
    const alvo = window.urlDaTela(window.location.href, currentId, secaoFiltro);
    const atual = window.location.pathname + window.location.search + window.location.hash;
    if (veioDoHistorico.current) { veioDoHistorico.current = false; urlEscrita.current = true; return; }
    if (alvo === atual) { urlEscrita.current = true; return; }
    if (urlEscrita.current) window.history.pushState(null, '', alvo);
    else window.history.replaceState(null, '', alvo);
    urlEscrita.current = true;
  }, [currentId, secaoFiltro]);
  useEffect(() => {
    if (typeof window.telaDaUrl !== 'function') return undefined;
    const aoVoltarNoHistorico = () => {
      const t = window.telaDaUrl(window.location.search);
      if (!t.pagina) return;
      veioDoHistorico.current = true;
      setCurrentId(t.pagina);
      setSecaoFiltro(t.folha);
    };
    window.addEventListener('popstate', aoVoltarNoHistorico);
    return () => window.removeEventListener('popstate', aoVoltarNoHistorico);
  }, []);
  useEffect(() => {
    try { localStorage.setItem('menestrel.sectionFiltro', secaoFiltro); } catch (e) {}
  }, [secaoFiltro]);
  /* Os personagens da mesa, para o submenu de Personagens do Mestre
     (26/10/2026). Quem os reporta é a própria PersonagensList — ela já os
     busca para a lista, e uma segunda query aqui mostraria outra coisa no
     menu e na tela no instante entre as duas. `pjPedido` é o caminho de volta:
     o menu pede a ficha, a lista abre. O token faz pedir o MESMO personagem de
     novo valer como pedido. */
  const [pjsDaMesa, setPjsDaMesa] = useState([]);
  const [pjPedido, setPjPedido] = useState({ id: null, token: 0 });
  const [abaFichaMestre, setAbaFichaMestre] = useState(null);
  const [abaTokenMestre, setAbaTokenMestre] = useState(0);
  /* Editar/Excluir pelo menu (26/10/2026): o mesmo par pedido+token das
     fichas. A ação ABRE a ficha do personagem junto — é a PersonagensList com
     a ficha aberta que hospeda os dois modais, e abrir mostra de quem é a
     ficha que está prestes a ser editada ou apagada. */
  const [acaoPj, setAcaoPj] = useState({ id: null, acao: null, token: 0 });
  // "Novo personagem" da lista do menu (02/12/2026): a PersonagensList abre o assistente.
  const [novoPjToken, setNovoPjToken] = useState(0);
  /* Os companheiros do personagem aberto, relatados pela ficha (26/10/2026).
     Vêm de lá, e não de uma consulta própria, pelo mesmo motivo da lista de
     PJs: a ficha já os tem resolvidos (nome dado pelo dono ou raça), e uma
     segunda busca aqui mostraria outra coisa no menu e na tela. */
  const [compsDaMesa, setCompsDaMesa] = useState([]);
  const [compPedido, setCompPedido] = useState({ id: null, parte: null, token: 0 });
  const abrirFichaDoPj = (pjId, aba) => {
    setAbaFichaMestre(aba || 'ficha');
    setAbaTokenMestre((n) => n + 1);
    setPjPedido((p) => ({ id: pjId, token: p.token + 1 }));
  };
  const pedirAcaoNoPj = (pjId, acao) => {
    abrirFichaDoPj(pjId, 'ficha');
    setAcaoPj((a) => ({ id: pjId, acao, token: a.token + 1 }));
  };
  const navBase = (typeof NAV_MESA !== 'undefined' && NAV_MESA[profile]) || { mesa: [], regras: [] };
  const menu = [...navBase.mesa, ...navBase.regras];
  const folhas = typeof folhasDoMenu === 'function' ? folhasDoMenu(menu) : [];
  /* A folha aberta. Filtro que não existe na seção atual (ficou de uma visita
     antiga, ou a seção veio por outro caminho) cai na PRIMEIRA folha da
     seção — não há "Todas" desde 26/09/2026. */
  /* No Livro de Regras (23/10/2026) filtro vazio quer dizer TODOS: o filtro
     agora é escolhido no trilho, e sem ele a página abria só a primeira folha
     (Criaturas mostrava só os animais, sem dizer). */
  const LIVRO_SECOES = ['criaturas', 'itens', 'magias', 'tecnicas', 'habilidades'];
  const folhaAtual = folhas.find((f) => f.secao === currentId && (f.filtro || '') === secaoFiltro)
    || (LIVRO_SECOES.includes(currentId) ? null : folhas.find((f) => f.secao === currentId)) || null;
  const filtroAtual = folhaAtual ? (folhaAtual.filtro || '') : '';
  const tituloDaFolha = folhaAtual && (folhaAtual.titulo || (folhaAtual.filtro ? folhaAtual.rotulo : null));
  const tituloPagina = tituloDaFolha ? (tituloDaFolha[lang] || tituloDaFolha.pt) : undefined;
  const [painelMenu, setPainelMenu] = useState(null); // { grupo, rect } | null

  const current = sections.find((s) => s.id === currentId) || { id: currentId };
  /* A página da mesa: "Cena" para o Mestre, "Mesa" (aventuras) para o
     Jogador — os dois nomes do mesmo lugar, o único em que o trilho de
     data/local/clima tem o que conduzir. */
  const telaDaMesa = profile === 'master' ? currentId === 'cena' : currentId === 'aventuras';
  /* BATALHA E LOJA DO MESTRE COM O RODAPÉ DA CENA (04/11/2026, usuário: "O
     rodapé com data, localização, etc que tem na página cena, se repete em
     batalha, loja, etc."). As três são uma página só (o grupo Mesa), então o
     trilho de baixo é o mesmo nas três — sempre DENTRO da página (soNoRodape),
     nunca fixo no alto. */
  const rodapeDaMesa = profile === 'master' && ['batalha', 'loja_mesa'].includes(currentId);
  // As telas em que uma ficha pode estar aberta (o trilho de baixo dela leva a data).
  const fichaNaTela = profile === 'master' ? currentId === 'personagens_m' : ['ficha', 'inventario', 'loja', 'personagens_j'].includes(currentId);
  const sectionMeta = ac.sections[current.id] || { label: current.id };
  /* O TETO DE 860px SAIU (28/11/2026, com o menu no topo: "todo o conteúdo
     do sistema será centralizado de forma igual"). Toda seção usa a mesma
     coluna do .mc-content (index.css, "O MENU NO TOPO"). */

  // ── Modal de convite (botão "Convites" na sidebar) ───────────
  const [conviteModalAberto, setConviteModalAberto] = useState(false);
  // A galeria das pinturas (26/10/2026) — abre pelo menu do usuário, Mestre.
  const [imagensAberto, setImagensAberto] = useState(false);
  const [contasAberto, setContasAberto] = useState(false);
  const [assinaturaAberta, setAssinaturaAberta] = useState(false);
  const [testesCombateAberto, setTestesCombateAberto] = useState(false);
  // Token que incrementa quando um convite é aceito — força AventurasJogador a recarregar.
  const [aventurasReloadToken, setAventurasReloadToken] = useState(0);

  // ── Mesa ativa (p/ Central de Mensagens) ────────────────────
  // Jogador: a mesa é resolvida automaticamente pelo PJ ativo (1 PJ -> 1
  // história via protagonista_ids), igual já faz a Ficha. Mestre pode ter
  // N histórias simultâneas — minhasHistorias alimenta um seletor simples
  // (dropdown) pra ele escolher qual mesa acompanhar agora. Persistido em
  // localStorage só pra não perder a escolha ao trocar de aba (mesmo
  // padrão de menestrel.profile/section acima).
  const [minhasHistorias, setMinhasHistorias] = useState(null); // null = ainda não carregou; [] = carregou mas vazio; [{id, titulo}] = lista real
  const tetoHistorias = LIMITES_DA_CONTA[contaEfetiva].historias;
  const limiteDeHistoriasAtingido = tetoHistorias != null && Array.isArray(minhasHistorias) && minhasHistorias.length >= tetoHistorias;
  // Sobe a cada clique na barra lateral — ver o onClick do .mc-navitem.
  const [navToken, setNavToken] = useState(0);
  const [mesaAtivaId, setMesaAtivaId] = useState(() => {
    try { const v = localStorage.getItem('menestrel.mesaAtivaId'); return v ? Number(v) : null; }
    catch (e) { return null; }
  });
  /* PERSONAGENS VIRA LISTA SUSPENSA (02/12/2026, usuário: 'O menu "Personagens"
     será uma lista suspensa para selecionar o personagem, ou seja, não teremos
     mais a página personagens com os cards'). A lista sai do mesmo cache da
     PersonagensList (usePersonagensData, a mesma chave do React Query), já
     filtrada pela mesa ativa — assim ela existe antes de a página montar. */
  // Quem pode criar no Compêndio, Entidades e Grupos (a lista do menu, 02/12/2026).
  const ehAdminShell = ((typeof window !== 'undefined' && window.useEhAdmin) || (() => false))();
  const _usePjsData = (typeof window !== 'undefined' && window.usePersonagensData) || (() => ({ data: null }));
  const { data: pjsMestreData } = _usePjsData('master', profile === 'master' ? user.id : null);
  const pjsDoMenu = React.useMemo(() => {
    if (profile !== 'master' || !pjsMestreData) return [];
    const todos = pjsMestreData.personagens || [];
    const daMesa = mesaAtivaId
      ? todos.filter((p) => (pjsMestreData.historiaIdPorPersonagem || {})[p.id] === mesaAtivaId)
      : todos;
    return [...daMesa].sort((a, b) => String(a.nome || '').localeCompare(String(b.nome || ''), 'pt'));
  }, [profile, pjsMestreData, mesaAtivaId]);
  /* Sem a página de cartões: em Personagens sempre há uma ficha aberta. Chegou
     sem personagem escolhido (recarregou a página, trocou de mesa), abre o
     primeiro da mesa. Mesa sem personagem fica no aviso de vazio de sempre. */
  useEffect(() => {
    if (profile !== 'master' || currentId !== 'personagens_m' || !pjsDoMenu.length) return;
    if (pjPedido.id && pjsDoMenu.some((p) => p.id === pjPedido.id)) return;
    abrirFichaDoPj(pjsDoMenu[0].id, 'ficha');
  },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [profile, currentId, pjsDoMenu, pjPedido.id]);
  /* SEM MESA, SÓ O QUE NÃO DEPENDE DELA (23/10/2026): "Quando não há mesa
     selecionada, não precisa mostrar o menu cena, batalha, personagens, loja,
     jogadores." Fica a Ambientação (o catálogo do mundo abre sem mesa). */
  const SECOES_SO_COM_MESA = ['cena', 'batalha', 'personagens_m', 'loja_mesa', 'jogadores'];
  /* O MENU SEM OS PERSONAGENS (08/11/2026, usuário: "No menu lateral
     esquerdo, remova os botões editar e excluir do personagem, assim como a
     página de cada personagem. Ao clicar em personagem, vai aparecer a página
     com os cards. Para editar ou excluir uma ficha, será necessário clicar no
     card em 'jogadores'"). "Personagens" volta a ser o item simples que abre
     a lista de cards; Editar e Excluir moram no leque do card em Jogadores
     (05-convites/convites.jsx). */
  /* O Jogador não pendura mais os companheiros no menu (04/11/2026): o
     item Companheiros saiu — ver NAV_MESA.player, 01-core/constants.jsx. */
  const navComPjs = navBase;
  const nav = profile === 'master' && !mesaAtivaId
    /* Grupo de trilho (Mesa do Mestre, 04/11/2026) não tem `secao` própria:
       sai quando TODAS as folhas dele precisam de mesa. */
    ? { ...navComPjs, mesa: navComPjs.mesa.filter((n) => (n.trilho && n.filhos
      ? !n.filhos.every((f) => SECOES_SO_COM_MESA.includes(f.secao))
      : !SECOES_SO_COM_MESA.includes(n.secao))) }
    : navComPjs;
  /* O FÓRUM SAI DA FAIXA (29/11/2026, usuário: "O menu fórum vai sair do trilho
     superior, e vai ficar no menu entre configurações e convite"). Continua
     no NAV_MESA — é por ele que a página passa no "está no menu?" —, mas a
     faixa (e o seu "Mais") não o desenha: a entrada mora no UserMenu. */
  // Fórum e Jogadores moram no menu da conta (29/11/2026).
  /* O Mapa também sai da faixa (29/11/2026, usuário: 'quero o menu mapa apenas
     como ícone, do lado de notificações e ctrl+k'): é o círculo .mc-mapa-topo. */
  const navTopo = nav.mesa.filter((no) => !['forum', 'jogadores', 'mapa'].includes(no.secao));
  const temMapa = nav.mesa.some((no) => no.secao === 'mapa');
  const temJogadores = nav.mesa.some((no) => no.secao === 'jogadores');
  // Ref pra abrir o modal "Nova história" de fora — o botão fica no pill do
  // topo (CardDataJogoAtual), mas quem dono do modal continua sendo a
  // HistoriasList (regra de limite do plano free fica encapsulada lá).
  const abrirNovaHistoriaRef = React.useRef(null);
  // Mesma regra de limite que a HistoriasList aplica internamente — calculada
  // aqui também só pra decidir o estado visual (disabled + tooltip) do botão
  // do pill, que vive fora da HistoriasList.
  // Quando a HistoriasList está dentro de um menu interno da aventura (loja,
  // lore, batalhas, convites), o pill do topo inteiro (seletor de mesa +
  // "Nova história") fica escondido — esses controles só existem na tela
  // inicial de Histórias, pra nunca mostrar uma mesa no pill diferente da
  // que está sendo gerenciada na tela abaixo.
  const [historiasDentroDeMenu, setHistoriasDentroDeMenu] = useState(false);
  // Mesmo padrão pra "Novo personagem" (visão Jogador, aba personagens_j):
  // ref pra abrir o modal de fora, flag de "dentro da ficha" (esconde o
  // botão) e flag de limite do plano free — calculadas dentro da própria
  // PersonagensList (que tem os dados) e reportadas via callback, já que o
  // AdminConsole não tem uma query própria de personagens.
  const abrirNovoPersonagemRef = React.useRef(null);
  const [personagensDentroDeMenu, setPersonagensDentroDeMenu] = useState(false);
  // true quando FichaPersonagem está montada (PersonagensList reporta via onFichaAberta)
  const [fichaAtiva, setFichaAtiva] = useState(false);
  // nome do PJ ativo (PersonagensList reporta via onNomePjAtivo) — usado na notificação de rolamento livre
  const [nomePjAtivo, setNomePjAtivo] = useState(null);
  // data de nascimento do PJ ativo — passada ao CalendarioFantasyModal para marcar o aniversário
  const [dataNascPjAtivo, setDataNascPjAtivo] = useState(null);
  // O PJ ativo inteiro — as secoes Lugares/Personagens/Memorias (ex-Diario)
  // precisam dele. null = jogador sem personagem ativo, e as telas dizem isso.
  const [pjAtivo, setPjAtivo] = useState(null);
  useEffect(() => {
    if (!user || !user.id) return;
    let cancel = false;
    (async () => {
      if (profile === 'master') {
        const { data, error } = await supabaseClient
          .from('historias').select('id, titulo, pausada').eq('mestre_id', user.id)
          .order('created_at', { ascending: false });
        if (cancel) return;
        /* Falha na busca NÃO vira lista vazia (15/09/2026: "às vezes o sistema
           muda de mesa sem minha autorização"). Lista vazia zera a mesa ativa, e
           o carregamento seguinte caía na primeira história — trocando a mesa do
           Mestre sozinho. Erro agora preserva o que já estava. */
        if (error) { console.error('[mesa] não consegui listar as histórias:', error); return; }
        setMinhasHistorias(data || []);
      } else {
        // Jogador: resolve a história do PJ ativo e busca data_nasc para o calendário.
        const { data: prof } = await supabaseClient.from('profiles').select('pj_ativo_id').eq('id', user.id).maybeSingle();
        if (cancel) return;
        /* SEM ATIVO, O PRIMEIRO DA CONTA (17/11/2026, usuário: "Estou conectado na
           conta que tem o personagem Aygrius, mas não vejo ele no mapa"). O
           personagem mudou de conta e o pj_ativo_id da conta nova ficou vazio:
           sem ativo, não havia mesa nem mapa. Sem ativo (ou com um ativo que
           não é desta conta), vale o personagem mais antigo dela, e ele é
           gravado como ativo. */
        let pjAtivoId = prof && prof.pj_ativo_id;
        if (pjAtivoId) {
          const { data: dono } = await supabaseClient.from('personagens').select('id').eq('id', pjAtivoId).eq('user_id', user.id).maybeSingle();
          if (cancel) return;
          if (!dono) pjAtivoId = null;
        }
        if (!pjAtivoId) {
          const { data: primeiro } = await supabaseClient.from('personagens').select('id').eq('user_id', user.id)
            .order('created_at', { ascending: true }).limit(1).maybeSingle();
          if (cancel) return;
          pjAtivoId = primeiro ? primeiro.id : null;
          if (pjAtivoId) supabaseClient.from('profiles').update({ pj_ativo_id: pjAtivoId }).eq('id', user.id).then(() => {}, () => {});
        }
        if (!pjAtivoId) { setMinhasHistorias([]); setDataNascPjAtivo(null); setPjAtivo(null); return; }
        const [histRes, pjRes] = await Promise.all([
          // O PJ pode estar em mais de uma história: vale a mais nova (como o bridge.ts). Sem o limit, o maybeSingle dava erro e a tela ficava vazia (02/10/2026).
          supabaseClient.from('historias').select('id, titulo').contains('protagonista_ids', [pjAtivoId]).order('created_at', { ascending: false }).limit(1).maybeSingle(),
          // A linha INTEIRA agora: as seções Lugares/Personagens/Memórias
          // (ex-Diário) precisam do PJ, não só da data de nascimento.
          supabaseClient.from('personagens').select('*').eq('id', pjAtivoId).maybeSingle(),
        ]);
        if (cancel) return;
        // Mesmo critério do Mestre: erro preserva a mesa; sem história, zera.
        if (histRes.error) { console.error('[mesa] não consegui resolver a história do PJ:', histRes.error); }
        else setMinhasHistorias(histRes.data ? [histRes.data] : []);
        setDataNascPjAtivo(pjRes.data?.data_nasc ?? null);
        setPjAtivo(pjRes.data || null);
      }
    })();
    return () => { cancel = true; };
  }, [user, profile]);
  /* MESA E DIÁRIO SÓ QUANDO HÁ O QUE MOSTRAR (15/11/2026). Usuário: "Para o
     jogador, o menu 'Mesa' ficará inativo se não houver personagem vinculado
     a nenhuma mesa. E o menu 'Diário' ficará inativo se não houver personagem
     criado." Vale QUALQUER personagem do Jogador, não só o ativo. Reconfere a
     cada troca de página (criar um personagem ou aceitar um convite muda a
     resposta) e a cada convite aceito. null = ainda não sabe: tudo ativo,
     para o menu não piscar apagado na entrada. */
  /* O catálogo do mundo editado (Entidades e Grupos, 15/11/2026) chega logo na
     entrada: os feriados das entidades editadas valem no calendário mesmo
     para quem nunca abriu a página Entidades. */
  useEffect(() => {
    if (!user || !user.id) return;
    const carregar = (typeof carregarCatalogoMundo === 'function' ? carregarCatalogoMundo : window.carregarCatalogoMundo);
    if (carregar) carregar();
  }, [user]);
  /* `capitulos` (17/11/2026): quantos capítulos tem cada mesa do Jogador, por
     id — a Mesa esmaece quando a dele ainda não tem nenhum (ver bloqueioJogador). */
  const [acessoJogador, setAcessoJogador] = useState(null);   // { temPj, temMesa, capitulos: {id: n} }
  useEffect(() => {
    if (profile !== 'player' || !user || !user.id) { setAcessoJogador(null); return undefined; }
    let cancel = false;
    (async () => {
      const { data: pjs, error } = await supabaseClient.from('personagens').select('id').eq('user_id', user.id);
      if (cancel || error) return;                  // erro não apaga o menu
      const ids = (pjs || []).map((p) => p.id);
      if (!ids.length) { setAcessoJogador({ temPj: false, temMesa: false, capitulos: {} }); return; }
      const { data: hs, error: e2 } = await supabaseClient.from('historias').select('id, capitulos').overlaps('protagonista_ids', ids);
      if (cancel || e2) return;
      const capitulos = {};
      (hs || []).forEach((h) => { capitulos[h.id] = Array.isArray(h.capitulos) ? h.capitulos.length : 0; });
      setAcessoJogador({ temPj: true, temMesa: (hs || []).length > 0, capitulos });
    })();
    return () => { cancel = true; };
  }, [user, profile, currentId, aventurasReloadToken]);
  /* AS PÁGINAS VAZIAS ESMAECEM (17/11/2026, usuário: "Quando não houver nenhum
     reino, capítulo, itens, magias que o personagem conheça, o menu fica
     esmaecido e não abre"). Para o Jogador, cada página do Diário e do
     Compêndio que não tem nada para o personagem ativo fica apagada no trilho.
     MEMÓRIAS TAMBÉM APAGA (09/12/2026, usuário: "Na página 'Memórias', quando
     não houver entrada, a página não vai abrir"); era sempre aberta, por ser o
     Jogador quem as escreve. A primeira memória nasce pelo "Nova memória" do
     menu de criar (novo-padrao), que não passa por aqui. Entidades, Grupos e Mapa
     são o catálogo do mundo e nunca estão vazios.

     As contas são as mesmas das páginas: o Compêndio pela regra de
     conhecidoDoJogador/criaturasLiberadas (09-bestiario), o Diário pelos
     dois RPCs do DiarioView (o que o personagem tem e o que o Mestre
     liberou). null = ainda não sabe: nada apaga. */
  const [paginasVazias, setPaginasVazias] = useState(null);   // Set de seções
  const pjAtivoIdMenu = pjAtivo && pjAtivo.id;
  useEffect(() => {
    if (profile !== 'player' || !user || !user.id) { setPaginasVazias(null); return undefined; }
    if (!pjAtivoIdMenu) { setPaginasVazias(new Set(['lugares', 'cidades', 'locais', 'npcs', 'criaturas', 'itens', 'magias', 'tecnicas', 'habilidades', 'memorias'])); return undefined; }
    let cancel = false;
    (async () => {
      const [{ data: pjs, error: e1 }, { data: hs, error: e2 }, { data: lore, error: e3 }, { data: disp, error: e4 }] = await Promise.all([
        supabaseClient.from('personagens').select('id, magias, tecnicas, habilidades, inventario').eq('id', pjAtivoIdMenu),
        supabaseClient.from('historias').select('id, criatura_ids, lore_acesso_pj').overlaps('protagonista_ids', [pjAtivoIdMenu]),
        supabaseClient.rpc('listar_diario_lore', { p_personagem_id: pjAtivoIdMenu }),
        supabaseClient.rpc('listar_diario_disponivel', { p_personagem_id: pjAtivoIdMenu }),
      ]);
      if (cancel) return;
      const vazias = new Set();
      // Uma consulta que falhou não apaga nada: na dúvida, a página abre.
      if (!e1 && !e2 && window.conhecidoDoJogador && window.criaturasLiberadas) {
        const c = window.conhecidoDoJogador(pjs || []);
        if (!c.magias.size) vazias.add('magias');
        if (!c.tecnicas.size) vazias.add('tecnicas');
        if (!c.habilidades.size) vazias.add('habilidades');
        if (!c.itens.size) vazias.add('itens');
        if (!window.criaturasLiberadas(hs || [], [pjAtivoIdMenu]).size) vazias.add('criaturas');
      }
      if (!e3 && !e4 && lore && lore.ok !== false && disp && disp.ok !== false) {
        const tipos = [...(lore.entradas || []), ...(disp.lore || [])].map((e) => e && e.tipo);
        [['reino', 'lugares'], ['cidade', 'cidades'], ['local', 'locais'], ['npc', 'npcs']]
          .forEach(([tipo, secao]) => { if (!tipos.includes(tipo)) vazias.add(secao); });
        // As memórias do personagem: o mesmo filtro do DiarioView (as escritas por ele).
        const minhas = (disp.memorias || []).filter((m) => m && (m.autor_id == null || String(m.autor_id) === String(pjAtivoIdMenu)));
        if (!minhas.length) vazias.add('memorias');
      }
      setPaginasVazias(vazias);
    })();
    return () => { cancel = true; };
  }, [user, profile, pjAtivoIdMenu, currentId]);
  /* O QUE O PERSONAGEM CONHECE DO MUNDO (17/11/2026, usuário: "só será possível
     ver as informações das entidades e grupos que conhece" — escolha:
     "Automático pela ficha"). Conhece o deus que cultua (personagens.deus) e o
     grupo da especialização (personagens.especializacao: o colégio do mago, a
     ordem do sacerdote...). O nome da especialização casa com o do grupo sem
     acento; "Colégio Ilusionista" é o "Colégio das Ilusões" do catálogo.
     null para o Mestre: ele vê tudo. */
  const conheceNoMundo = (tipo) => {
    if (profile !== 'player') return null;
    const sem = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const ALIAS = { 'colegio ilusionista': 'colegio das ilusoes' };
    const deus = sem(pjAtivo && pjAtivo.deus);
    const esp = sem(pjAtivo && pjAtivo.especializacao);
    const espNome = ALIAS[esp] || esp;
    if (tipo === 'entidade') return (e) => !!deus && sem(e && e.nome) === deus;
    return (g) => !!espNome && sem(g && g.nome) === espNome;
  };
  /* O porquê da página apagada, no balão. */
  const motivoPaginaVazia = (secao) => {
    if (profile !== 'player' || !paginasVazias || !paginasVazias.has(secao)) return null;
    const en = lang === 'en';
    const M = {
      lugares: ['Your character does not know any kingdom yet.', 'Seu personagem ainda não conhece nenhum reino.'],
      cidades: ['Your character does not know any city yet.', 'Seu personagem ainda não conhece nenhuma cidade.'],
      locais: ['Your character does not know any place yet.', 'Seu personagem ainda não conhece nenhum local.'],
      npcs: ['Your character does not know anyone yet.', 'Seu personagem ainda não conhece ninguém.'],
      criaturas: ['No creature has been revealed to your character yet.', 'Nenhuma criatura foi revelada ao seu personagem.'],
      itens: ['Your character has no items yet.', 'Seu personagem ainda não tem nenhum item.'],
      magias: ['Your character does not know any spell yet.', 'Seu personagem ainda não conhece nenhuma magia.'],
      tecnicas: ['Your character does not know any technique yet.', 'Seu personagem ainda não conhece nenhuma técnica.'],
      habilidades: ['Your character has no skills yet.', 'Seu personagem ainda não tem nenhuma habilidade.'],
      memorias: ['Your character has not written any memory yet.', 'Seu personagem ainda não escreveu nenhuma memória.'],
    }[secao];
    return M ? M[en ? 0 : 1] : null;
  };
  /* O porquê do item apagado, no balão do menu. */
  const bloqueioJogador = (no) => {
    if (profile !== 'player' || !acessoJogador) return null;
    const en = lang === 'en';
    // A Arena e a lista da Mesa (01/12/2026) fecham junto com a página da mesa.
    if ((no.secao === 'aventuras' && !acessoJogador.temMesa) || ((no.secao === 'arena' || no.id === 'mesa_jogador') && !acessoJogador.temMesa)) {
      return acessoJogador.temPj
        ? (en ? 'None of your characters is at a table yet. Accept an invitation to join one.' : 'Nenhum personagem seu está numa mesa. Aceite um convite para entrar em uma.')
        : (en ? 'Create a character and join a table to open it.' : 'Crie um personagem e entre numa mesa para abrir.');
    }
    /* Mesa sem capítulo (17/11/2026): a mesa que a página mostraria é a ativa,
       ou a primeira (AventurasJogador, 05-convites). */
    if (no.secao === 'aventuras' && acessoJogador.capitulos) {
      const caps = acessoJogador.capitulos, ids = Object.keys(caps);
      const daMesa = mesaAtivaId != null && caps[mesaAtivaId] != null ? caps[mesaAtivaId] : (ids.length ? caps[ids[0]] : 0);
      if (!daMesa) return en ? 'The table has no chapter yet.' : 'A mesa ainda não tem nenhum capítulo.';
    }
    if (no.id === 'diario' && !acessoJogador.temPj) return en ? 'Create a character to open the journal.' : 'Crie um personagem para abrir o diário.';
    // Grupo de trilho com TODAS as páginas vazias (o Compêndio de quem não sabe nada).
    if (no.trilho && no.filhos && no.filhos.every((f) => motivoPaginaVazia(f.secao))) {
      return en ? 'Your character does not know anything here yet.' : 'Seu personagem ainda não conhece nada daqui.';
    }
    return null;
  };
  /* ENTRAR NUMA MESA É GESTO DO MESTRE (20/09/2026). Este efeito ESCOLHIA uma
     mesa sozinho (`minhasHistorias[0]`) sempre que o id salvo não casava com a
     lista. Fazia sentido enquanto existia o dropdown de mesas; com o botão de
     sair, virava uma porta trancada — o clique zerava o id e o efeito reentrava
     na mesma mesa no quadro seguinte.

     Agora ele só LIMPA o que não existe mais. A regra mora em
     proximaMesaAtiva, pura e testada em 10-shell/mesa-ativa.test.js, porque
     montada dentro do console ela só se deixaria observar montando o console
     inteiro. */
  useEffect(() => {
    /* O JOGADOR SEGUE A MESA DO PERSONAGEM (23/10/2026): "em um navegador
       aparece a trilha no topo, no outro não". A mesa do Jogador só vinha do
       que estava salvo NAQUELE navegador; onde nunca tinha sido salva, ficava
       sem mesa — e sem o trilho de data, clima e hora. O Jogador não escolhe
       mesa: ela é a do personagem ativo (minhasHistorias, resolvida pelo PJ). */
    if (profile === 'player' && Array.isArray(minhasHistorias) && minhasHistorias.length > 0) {
      const doPj = minhasHistorias[0].id;
      if (mesaAtivaId !== doPj) setMesaAtivaId(doPj);
      return;
    }
    const prox = proximaMesaAtiva(minhasHistorias, mesaAtivaId);
    if (prox !== undefined) setMesaAtivaId(prox);
  }, [minhasHistorias, mesaAtivaId, profile]);
  /* Sair precisa SOBREVIVER à recarga, e para isso a chave tem que sumir do
     localStorage — não basta parar de gravar. Sem o remove, o Mestre saía da
     mesa, recarregava a página e voltava para dentro dela. */
  useEffect(() => {
    try {
      if (mesaAtivaId) localStorage.setItem('menestrel.mesaAtivaId', String(mesaAtivaId));
      else localStorage.removeItem('menestrel.mesaAtivaId');
    } catch (e) {}
  }, [mesaAtivaId]);

  /* SIDEBAR SEMPRE PEQUENA — decisão do usuário, 12/09/2026: "remova o botão
     'expandir menu', esta opção não será mais permitida" e "o menu não irá se
     expandir mais porque ele sempre será pequeno".

     Era um estado persistido em localStorage com um botão de recolher. O
     estado inteiro saiu, não só o botão: sobrar a variável com um único valor
     possível convidaria alguém a religá-la, e a largura vira um número fixo em
     vez de um ternário repetido em quatro lugares. Quem tinha a chave antiga
     no navegador simplesmente a ignora daqui em diante.

     Só ícones, então o NOME de cada seção passa a viver inteiramente no
     tooltip — que já existia e já era acionado no hover (abrirNavTip). */
  // 232px com rótulos desde 22/10/2026 (Mesa em Sessão) — ver o comentário acima,
  // que registra a decisão anterior (64px só de ícones) e por que mudou.
  // A coluna recolhida (23/10/2026): o menu abre por cima, a página não anda.
  /* O MENU NO TOPO (28/11/2026, usuário: "o menu lateral esquerdo será um
     menu no topo, e todo o conteúdo do sistema será centralizado de forma
     igual"). Não há mais coluna à esquerda: nada desconta largura dela — a
     faixa da cena, os avisos do sino e as janelas centram na tela inteira. */
  const SIDEBAR_LARGURA = 0;

  /* A LUZ DO FUNDO SEGUE O RELÓGIO DA MESA (20/09/2026). Quem carrega e assina
     `historias.data_jogo_atual` é o CardDataJogoAtual, lá embaixo na barra do
     topo — este console só pinta o que ele avisa. `useCallback` com deps vazias
     porque o aviso é um efeito lá dentro: uma função nova a cada render faria
     o efeito re-disparar sem parar. */
  const [dataMesa, setDataMesa] = useState(null);
  const receberDataMesa = React.useCallback((d) => setDataMesa(d), []);
  const luzFundo = estiloLuzFundo(dataMesa);

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const avatarRef = React.useRef(null);

  /* ── MESA EM SESSÃO (22/10/2026): estado da navegação nova ── */
  // A aba que a ficha está mostrando (ela avisa) — o menu marca o item certo
  // mesmo quando a troca de aba é feita lá dentro.
  const [abaFichaAtual, setAbaFichaAtual] = useState(null);
  const [sairToken, setSairToken] = useState(0);     // "Trocar de personagem"
  const [sairTratado, setSairTratado] = useState(0); // o último pedido que a lista atendeu
  const [identAberto, setIdentAberto] = useState(false);
  // Ação da mesa pedida pelo menu (Pausar/Editar/Excluir, 23/10/2026): a Cena executa.
  const [acaoMesa, setAcaoMesa] = useState(null);
  /* "Criar mesa" no menu da mesa (15/11/2026): o pedido fica de pé até a
     lista de histórias (dona do modal) montar e abrir a janela. */
  const [pedirNovaMesa, setPedirNovaMesa] = useState(false);
  const novaMesaAtendida = React.useCallback(() => setPedirNovaMesa(false), []);
  /* A lista de histórias avisa as mesas que tem (a recém-criada entra no menu). */
  const aoListarHistorias = React.useCallback((hs) => {
    if (profile !== 'master') return;
    setMinhasHistorias(hs.map((h) => ({ id: h.id, titulo: h.titulo, pausada: h.pausada })));
  }, [profile]);
  // Gavetas do grupo da mesa (Diário; a Loja do Mestre): quais estão abertas.
  const [gavetas, setGavetas] = useState({});
  const [navAberta, setNavAberta] = useState(false); // celular: a folha "Mais"
  /* ── O MENU EXPANDIDO NÃO FECHA NO PRIMEIRO DESLIZE (26/10/2026) ──────────
     "Quando o menu lateral esquerdo expande, muito facilmente ele se fecha.
      Revise o comportamento dele." (usuário)

     Era `:hover` puro no CSS, e `:hover` não perdoa: o menu some no instante
     em que o ponteiro sai da caixa, e a caixa é um alvo móvel. Três jeitos de
     perder o menu sem querer, todos medidos no mesmo desenho:

       1. ENQUANTO ELE ABRE. A faixa vai de 72px a 232px em 200ms; um
          movimento na diagonal, em direção a um item, chega à posição final
          antes da faixa — e sai pela direita de uma caixa que ainda é
          estreita.
       2. O PAINEL DE FILTROS. Ele é um portal `position: fixed` AO LADO do
          menu, não dentro dele: atravessar o vão para alcançá-lo já era sair
          do `:hover`.
       3. O CAMINHO ATÉ A GAVETA. Descer a lista roçando a borda direita custa
          o menu inteiro, e com ele o lugar para onde se estava indo.

     A correção é intenção de hover: abre na hora, fecha depois de uma pausa,
     e qualquer volta do ponteiro cancela o fechamento. `FECHAR_MENU_MS` é
     curto o bastante para não parecer travado e longo o bastante para cobrir
     o vão até o painel. O foco continua no CSS (`:focus-within`): teclado não
     tem deslize para perdoar. */
  const FECHAR_MENU_MS = 420;
  /* O CORREDOR (26/10/2026, segunda rodada): "ao expandir os submenus, eu
     passo o mouse em cima e não consigo selecioná-lo, há um problema de
     hover." A pausa sozinha não bastava, e o motivo é geométrico: os itens do
     submenu são CURTOS e RECUADOS, então o caminho natural do ponteiro até um
     deles — na diagonal, de um item de cima para um filho mais abaixo — sai
     pela direita da faixa e volta. Saiu: `mouseleave`; e como o ponteiro
     nunca voltou a ENTRAR por cima de outro elemento, nenhum `mouseenter`
     cancelava a pausa. O menu fechava embaixo da mão a caminho do alvo.

     Por isso a conta não é mais "está sobre o elemento?", e sim "está dentro
     da faixa mais um corredor de folga?" — medido a cada movimento do
     ponteiro enquanto o menu está aberto. */
  /* 28 → 56px (26/10/2026, segunda queixa: "ainda estou tendo problemas com o
     hover, acho que é o alcance do menu expansível"). E, antes da geometria,
     uma pergunta mais confiável: o ponteiro está sobre ALGUMA COISA do menu?
     O painel de filtros é um portal `position: fixed` fora da faixa, e medir
     só a caixa da faixa nunca o alcançaria. */
  const CORREDOR_MENU = 56;
  const SELETOR_MENU = '.mc-sidebar, .mc-menu-painel, .mc-navfilhos';
  const [navExpandida, setNavExpandida] = useState(false);
  const fecharNavRef = React.useRef(null);
  const sidebarRef = React.useRef(null);
  /* A lista aberta de um destino do topo (28/11/2026): { id, rect } do botão.
     Fecha no clique fora, no Esc, ao rolar ou mudar a janela. */
  const [grupoMenu, setGrupoMenu] = useState(null);
  /* AS LISTAS DE CAPÍTULOS E BATALHAS (02/12/2026): lidas do banco quando a
     lista abre, para trazer o que a Cena e a Batalha acabaram de gravar.
     null = carregando. */
  const [capsMenu, setCapsMenu] = useState(null);
  const [batsMenu, setBatsMenu] = useState(null);
  useEffect(() => {
    const id = grupoMenu && grupoMenu.id;
    if (!mesaAtivaId || (id !== 'cena' && id !== 'batalha')) return undefined;
    let vivo = true;
    if (id === 'cena') {
      setCapsMenu(null);
      supabaseClient.from('historias').select('capitulos').eq('id', mesaAtivaId).maybeSingle()
        .then(({ data }) => { if (vivo) setCapsMenu(Array.isArray(data && data.capitulos) ? data.capitulos : []); });
    } else {
      setBatsMenu(null);
      supabaseClient.from('batalhas').select('id, estado, treinamento, arena, created_at')
        .eq('historia_id', mesaAtivaId).order('created_at', { ascending: false })
        .then(({ data }) => { if (vivo) setBatsMenu((data || []).filter((b) => !b.arena)); });
    }
    return () => { vivo = false; };
  }, [grupoMenu && grupoMenu.id, mesaAtivaId]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!grupoMenu) return undefined;
    const fora = (e) => { if (!(e.target.closest && e.target.closest('.mc-grupo-menu, .mc-navitem--lista'))) setGrupoMenu(null); };
    const esc = (e) => { if (e.key === 'Escape') setGrupoMenu(null); };
    const fechar = () => setGrupoMenu(null);
    document.addEventListener('mousedown', fora);
    document.addEventListener('keydown', esc);
    window.addEventListener('resize', fechar);
    return () => { document.removeEventListener('mousedown', fora); document.removeEventListener('keydown', esc); window.removeEventListener('resize', fechar); };
  }, [grupoMenu]);
  // O "Mais" da barra do topo (28/11/2026): fecha no clique fora e no Esc.
  const [maisTopoAberto, setMaisTopoAberto] = useState(false);
  const maisTopoRef = React.useRef(null);
  useEffect(() => {
    if (!maisTopoAberto) return undefined;
    const fora = (e) => { if (maisTopoRef.current && !maisTopoRef.current.contains(e.target)) setMaisTopoAberto(false); };
    const esc = (e) => { if (e.key === 'Escape') setMaisTopoAberto(false); };
    document.addEventListener('mousedown', fora);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', fora); document.removeEventListener('keydown', esc); };
  }, [maisTopoAberto]);
  const abrirNavLateral = () => {
    if (fecharNavRef.current) { clearTimeout(fecharNavRef.current); fecharNavRef.current = null; }
    setNavExpandida(true);
  };
  const fecharNavLateral = () => {
    if (fecharNavRef.current) clearTimeout(fecharNavRef.current);
    fecharNavRef.current = setTimeout(() => { fecharNavRef.current = null; setNavExpandida(false); }, FECHAR_MENU_MS);
  };
  useEffect(() => {
    if (!navExpandida) return undefined;
    const aoMover = (e) => {
      const el = sidebarRef.current;
      if (!el) return;
      const alvo = e.target;
      if (alvo && alvo.closest && alvo.closest(SELETOR_MENU)) { abrirNavLateral(); return; }
      const r = el.getBoundingClientRect();
      const perto = e.clientX >= r.left - CORREDOR_MENU && e.clientX <= r.right + CORREDOR_MENU
        && e.clientY >= r.top - CORREDOR_MENU && e.clientY <= r.bottom + CORREDOR_MENU;
      if (perto) abrirNavLateral(); else fecharNavLateral();
    };
    document.addEventListener('mousemove', aoMover);
    return () => document.removeEventListener('mousemove', aoMover);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navExpandida]);
  useEffect(() => () => { if (fecharNavRef.current) clearTimeout(fecharNavRef.current); }, []);
  /* Busca no Livro de Regras (22/10/2026): Ctrl+K em qualquer tela, ou o
     campo do menu. `pedidoLivro` leva à lista a entrada escolhida, para ela
     abrir a janela daquela linha (ver useAbrirDoLivro em 09-bestiario). */
  const [buscaAberta, setBuscaAberta] = useState(false);
  const [fichaTemAnimais, setFichaTemAnimais] = useState(false);
  const [pedidoLivro, setPedidoLivro] = useState(null);
  // A entrada escolhida na busca, aberta só em janela (23/10/2026).
  const [livroFlutuante, setLivroFlutuante] = useState(null);
  /* A JANELA DE USAR, PELA BUSCA (23/12/2026, usuário: "Quando um personagem
     aperta control+k e digita o nome de uma habilidade, magia, etc, deve abrir
     o mesmo modal que abre quando ele vai em suas habilidades, magias, etc, com
     opção de usar"). { secao, chave, nome, pjId, token }: a ficha montada só com
     as janelas, por cima da página aberta. Trocar de página a desmonta. */
  const [usoAvulso, setUsoAvulso] = useState(null);
  useEffect(() => { setUsoAvulso(null); }, [currentId]);
  useEffect(() => {
    const atalho = (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setBuscaAberta((v) => !v);
      }
    };
    document.addEventListener('keydown', atalho);
    return () => document.removeEventListener('keydown', atalho);
  }, []);
  const identRef = React.useRef(null);
  useEffect(() => {
    if (!identAberto) return undefined;
    // O menu da mesa pode estar fora da faixa (portal, menu sempre recolhido — 15/11/2026).
    const fora = (e) => {
      if (e.target && e.target.closest && e.target.closest('.mc-ident-menu')) return;
      if (identRef.current && !identRef.current.contains(e.target)) setIdentAberto(false);
    };
    const esc = (e) => { if (e.key === 'Escape') setIdentAberto(false); };
    document.addEventListener('mousedown', fora);
    window.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', fora); window.removeEventListener('keydown', esc); };
  }, [identAberto]);

  const ABAS_DA_FICHA = { ficha: 'ficha', inventario: 'inventario', loja: 'loja' };
  // A seção que o menu MARCA: dentro da ficha, a aba aberta lá decide.
  const secaoMarcada = (profile === 'player' && ABAS_DA_FICHA[currentId] && abaFichaAtual)
    ? (abaFichaAtual === 'inventario' || abaFichaAtual === 'loja' ? abaFichaAtual : 'ficha')
    : currentId;
  /* `semVoltar` (26/10/2026): o navToken vira `voltarToken` na PersonagensList
     e FECHA a ficha aberta do Mestre — é o "Personagens é a saída" de
     17/09/2026. Quando o clique é justamente para ABRIR uma ficha
     (Personagens › Eco › Ficha), bumpar o token mandaria fechar e abrir na
     mesma rodada; então aqui ele não sobe. */
  const ir = (secao, filtro, semVoltar) => {
    setPainelMenu(null); setNavAberta(false); setIdentAberto(false);
    setPedidoLivro(null);
    setCurrentId(secao);
    setSecaoFiltro(filtro || '');
    if (!semVoltar) setNavToken((n) => n + 1);
  };
  // A ida à página de outro tipo, pelo campo Tipo do editor de criação (02/12/2026).
  if (typeof window !== 'undefined') window.__irParaSecao = (s) => ir(s);
  // Ícones que dizem o que são (a crítica achou balança, alvo e morcego opacos).
  const ICONE_NAV = {
    cena: 'ti-building-castle', batalha: 'ti-sword', personagens_m: 'ti-users', loja_mesa: 'ti-building-store',
    jogadores: 'ti-mail', ficha: 'ti-id', inventario: 'ti-treasure-chest', loja: 'ti-building-store',
    ficha_ficha: 'ti-layout-dashboard', ficha_ident: 'ti-id', ficha_conhec: 'ti-book', ficha_comp: 'ti-paw',
    /* AMIGOS (27/10/2026, pedido do usuário: "o ícone de 'amigos' no menu
       lateral esquerdo está estranho"). Ele não tinha entrada aqui e caía no
       recuo de `iconeDe`, que é `ti-point` — um PONTINHO, ao lado de itens
       todos com glifo. O item também não tem `secao` (de propósito: para não
       acender junto com "Ficha"), então nem pelo segundo caminho do mapa ele
       achava um. O glifo é o do próprio pacto, o mesmo do AmigosFab: o item
       do menu e a janela que ele abre passam a ser o mesmo símbolo. */
    aventuras: 'ti-map-2', criaturas: 'ti-skull', itens: 'ti-backpack', magias: 'ti-sparkles',
    tecnicas: 'ti-sword', habilidades: 'ti-bolt', itens_campanha: 'ti-box', diario: 'ti-notebook',
    bestiario: 'ti-skull', comercio: 'ti-backpack', historias: 'ti-books',
    /* As folhas da Ambientação no trilho do topo (04/11/2026): todas com
       versão filled (src/tabler-filled.css). */
    lugares: 'ti-crown', cidades: 'ti-building', locais: 'ti-map-pin', npcs: 'ti-user', entidades: 'ti-sun', grupos: 'ti-flag', mapa: 'ti-map', forum: 'ti-messages', memorias: 'ti-feather',
    // A Mesa do Mestre (Cena, Batalha, Loja): o glifo da Mesa do Jogador.
    mesa_mestre: 'ti-map-2',
    // A Mesa do Jogador virou lista (01/12/2026): a página da mesa e a Arena.
    mesa_jogador: 'ti-map-2', arena: 'ti-trophy',
    // Compêndio (15/11/2026): as listas do livro — Criaturas, Itens, Magias…
    compendio: 'ti-book',
  };
  const iconeDe = (no) => ICONE_NAV[no.id] || ICONE_NAV[no.secao] || 'ti-point';
  const rotuloDe = (no) => {
    if (no.rotulo) return no.rotulo[lang] || no.rotulo.pt;
    const e = _extras.find((x) => x.id === no.secao);
    if (e) return e.rotulo[lang] || e.rotulo.pt;
    if (profile === 'player' && no.secao === 'aventuras') return lang === 'en' ? 'Table' : 'Mesa';
    return (ac.sections[no.secao] || { label: no.secao }).label;
  };
  // Destino de um nó com filhos: ele mesmo (se navega) ou a primeira folha.
  const destinoDe = (no) => (no.navega ? no : (folhasDoMenu([no])[0] || no));
  const contemSecao = (no) => folhasDoMenu([no]).some((f) => f.secao === secaoMarcada);
  const mesaAtiva = (minhasHistorias || []).find((h) => h.id === mesaAtivaId) || null;
  const nomePersonagem = (pjAtivo && [pjAtivo.nome, pjAtivo.sobrenome].filter(Boolean).join(' ')) || nomePjAtivo || null;
  /* Vindo da busca, a lista abre INTEIRA (sem a folha do submenu): a entrada
     escolhida pode ser de qualquer grupo, e não existe folha "Todos". */
  const viaBusca = !!(pedidoLivro && pedidoLivro.secao === current.id);
  const tituloAtual = (viaBusca ? null : tituloPagina) || rotuloDe({ secao: secaoMarcada });
  useEffect(() => {
    const g = nav.mesa.find((n) => n.filhos && contemSecao(n));
    if (g) setGavetas((v) => (v[g.id] ? v : { ...v, [g.id]: true }));
  },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [secaoMarcada]);

  /* Ir para um nó. Folha de personagem (Personagens › Eco › Ficha) pede a
     ficha daquele PJ naquela aba; o resto navega como sempre. */
  /* As folhas que viraram COLUNA (09/12/2026) saem da lista do botão do topo;
     a lista só abre se sobrar alguma folha ou o "Novo". */
  const emColunaNoGrupo = (grupo, f) => (grupo.id === 'diario' && COLUNAS_DA_AMBIENTACAO.includes(f.secao))
    || (grupo.id === 'compendio' && COLUNAS_DO_COMPENDIO.includes(f.secao));
  const temListaDoGrupo = (grupo) => {
    if ((grupo.filhos || []).some((f) => podeMostrarFilho(f) && !emColunaNoGrupo(grupo, f))) return true;
    const g = grupo.id === 'compendio' ? 'compendio' : 'ambientacao';
    return !!(window.tiposDeNovo && window.tiposDeNovo(g, { jogador: profile !== 'master', admin: ehAdminShell }).length);
  };
  const irPara = (no) => {
    const d = destinoDe(no);
    /* FOLHA DE AÇÃO POR EVENTO (27/10/2026): o item não é página nenhuma —
       ele chega à tela certa e AVISA quem sabe fazer. É o caso de "Amigos",
       que saiu do trilho da ficha: o AmigosFab (11-ficha) ouve e abre o
       modal do pacto. O carimbo em `window.__amigosPedido` cobre a corrida
       do primeiro clique, quando a ficha ainda não montou para ouvir: quem
       monta logo depois lê o pedido recente e abre do mesmo jeito. */
    if (no.evento) {
      if (no.pj) { abrirFichaDoPj(no.pj, no.aba || 'ficha'); ir('personagens_m', '', true); }
      else if (no.abre) ir(no.abre.secao, no.abre.filtro);
      window.__amigosPedido = Date.now();
      window.dispatchEvent(new CustomEvent(no.evento));
      return;
    }
    if (no.acao) { pedirAcaoNoPj(no.pj, no.acao); ir('personagens_m', '', true); return; }
    if (no.pj) { abrirFichaDoPj(no.pj, no.aba); ir('personagens_m', '', true); return; }
    ir(d.secao, d.filtro);
  };
  /* AS PÁGINAS SAÍRAM DO TRILHO DA PÁGINA (28/11/2026, usuário: "Agora que o
     menu está no topo, ao selecionar os menus [...] deve abrir um menu lista
     igual é no seletor de mesa. Isso quer dizer que o trilho 'cena, batalha'
     não vai existir mais, teremos apenas a barra de busca"). Quem troca de
     página agora é a lista do destino no menu do topo (grupoMenu). Desde
     04/11/2026 as folhas iam para a pílula da busca; a prop segue nas páginas,
     vazia, e cada uma desenha só a busca e o +. */
  const trilhoPaginas = null;
  /* O COMPÊNDIO IGUAL À AMBIENTAÇÃO (15/11/2026, usuário: "ao abrir eu tenho
     menu de 'verificação' que eu não quero, o botão de buscar está do lado
     errado, há uma lista com visualização, ou seja, não está igual
     ambientação"). O trilho das cinco listas é o da Ambientação: as páginas
     (as folhas do Compêndio, `trilhoPaginas`), a busca e o +, numa pílula só,
     DENTRO da página — cada lista o desenha (BestPageHeader, 09-bestiario).
     O FILTRO SAIU (15/11/2026, usuário: "Remova o filtro do compêndio, deixe
     apenas o botão de buscar"); sem ele, as listas abrem sempre inteiras. */
  const ehLivro = ['criaturas', 'itens', 'magias', 'tecnicas', 'habilidades'].includes(current.id);
  const trilhoLivro = ehLivro ? { antes: trilhoPaginas } : null;
  const itemNav = (no, extraClasse) => {
    // As partes da ficha dividem a seção; quem marca é a aba aberta (23/10/2026).
    const ativo = !no.filhos && no.secao === secaoMarcada
      && (no.secao !== 'ficha' || !no.filtro || no.filtro === (abaFichaAtual || 'ficha'));
    const bloqueio = bloqueioJogador(no);
    return (
      <button key={(no.secao || no.id) + ':' + (no.filtro || '')} type="button"
        className={'mc-navitem' + (extraClasse ? ' ' + extraClasse : '') + (ativo ? ' is-active' : '') + (bloqueio ? ' is-inativo' : '')}
        aria-current={ativo ? 'page' : undefined}
        aria-disabled={bloqueio ? true : undefined}
        {...propsTip(abrirNavTip, fecharNavTip, bloqueio)}
        onClick={() => { if (!bloqueio) irPara(no); }}>
        <i className={'ti ' + iconeDe(no)} aria-hidden="true" />
        <span>{rotuloDe(no)}</span>
      </button>
    );
  };
  // Companheiros só quando o personagem tem algum (como Animais antes).
  const podeMostrarFilho = (f) => !(f.secao === 'ficha' && f.filtro === 'animais' && !fichaTemAnimais);
  /* ── A GAVETA, EM QUALQUER PROFUNDIDADE (26/10/2026) ───────────────────────
     O menu tinha três níveis escritos à mão, e o quarto chegou com o pedido
     "os botões para selecionar o animal vão ficar no menu da esquerda como
     submenu de companheiros": Personagens › Eco › Companheiros › Trovão.
     Escrever o quarto à mão pediria o quinto amanhã, então a gaveta virou
     recursiva — o mesmo desenho vale para qualquer profundidade, e o recuo
     vem do aninhamento das próprias caixas.

     Um nó com filhos abre ao clicar; se ele mesmo é destino, o clique também
     navega (o personagem abre a ficha, Companheiros abre a aba). */
  const renderSub = (f) => {
    if (f.filhos && f.filhos.length) {
      /* `!f.comp` (27/10/2026): o nó do companheiro passou a carregar o `pj`
         do dono, e sem esta guarda a regra "abre sozinho quando a ficha deste
         PJ está aberta" valia para TODOS os bichos dele — as gavetas de todos
         os companheiros nasciam escancaradas de uma vez. Quem abre sozinho,
         entre os bichos, é só o que está na tela. */
      const estaAberto = (f.comp
        ? compPedido.id === f.comp
        : (f.pj && pjPedido.id === f.pj && !f.aba)) || !!gavetas[f.id];
      return (
        <div key={f.id} className="mc-navgaveta mc-navgaveta--neta">
          <button type="button"
            className={'mc-navitem mc-navitem--filho' + (estaAberto ? ' is-active' : '')}
            aria-expanded={estaAberto}
            onClick={() => {
              setGavetas((v) => ({ ...v, [f.id]: !estaAberto }));
              /* O COMPANHEIRO É DESTINO SEMPRE (27/10/2026). Ele virou galho
                 ao ganhar as quatro páginas, e isso o pôs em dois recuos
                 errados de uma vez:

                 1. `f.filhos[0]` — clicar no NOME do bicho abria a
                    Identificação dele, e não a ficha;
                 2. `if (!estaAberto)` — com a gaveta já aberta (e ela abre
                    sozinha no bicho da tela), clicar no nome não fazia NADA.
                    Era o caminho de volta de Inventário para o boneco.

                 Os outros galhos seguem como eram: navegam ao abrir. */
              if (f.comp) irPara(f);
              else if (!estaAberto) irPara((f.aba || f.secao) ? f : f.filhos[0]);
            }}>
            <span>{rotuloDe(f)}</span>
            <i className={'ti ti-chevron-down mc-navseta' + (estaAberto ? ' is-aberta' : '')} aria-hidden="true" />
          </button>
          {estaAberto && (
            <div className="mc-navfilhos mc-navfilhos--neta">
              {f.filhos.filter(podeMostrarFilho).map(renderSub)}
            </div>
          )}
        </div>
      );
    }
    /* Folha. Na gaveta da Ficha (23/10/2026) as folhas dividem a seção, e quem
       marca é a aba aberta; no submenu do Mestre, o par PJ + aba. */
    /* A FOLHA DO COMPANHEIRO MARCA PELO PAR (27/10/2026): com as páginas do
       bicho no menu, `comp` sozinho acendia as QUATRO de uma vez — todas são
       do mesmo companheiro. Quem distingue é a parte, e a ficha é a parte
       sem nome (clicar no bicho abre o boneco). */
    const ativo = f.comp
      ? (compPedido.id === f.comp && (f.parte || 'ficha') === (compPedido.parte || 'ficha'))
      : (f.pj
        ? (currentId === 'personagens_m' && pjPedido.id === f.pj && !f.acao && abaFichaMestre === f.aba)
        : (f.secao === secaoMarcada
          && (f.secao !== 'ficha' || !f.filtro || f.filtro === (abaFichaAtual || 'ficha'))));
    return (
      <button key={f.id || (f.secao + ':' + (f.filtro || ''))} type="button"
        className={'mc-navitem mc-navitem--filho'
          + (f.separa ? ' mc-navitem--separa' : '')
          + (f.perigo ? ' mc-navitem--perigo' : '')
          + (ativo ? ' is-active' : '')}
        aria-current={ativo ? 'page' : undefined}
        onClick={() => irPara(f)}>
        <span>{rotuloDe(f)}</span>
      </button>
    );
  };
  const renderNo = (no) => {
    if (!podeMostrarFilho(no)) return null;
    /* PERSONAGENS, A LISTA DOS PERSONAGENS DA MESA (02/12/2026): o mesmo botão
       de lista dos destinos do topo; a lista (grupoMenu 'personagens_m') traz
       os personagens, e escolher um abre a ficha dele. */
    // Capítulos e Batalhas também (02/12/2026): `lista: true` no NAV_MESA.
    if (profile === 'master' && (no.secao === 'personagens_m' || no.lista) && !no.filhos) {
      const idLista = no.secao;
      const contem = currentId === idLista;
      const aberto = grupoMenu && grupoMenu.id === idLista;
      return (
        <button key={idLista} type="button" className={'mc-navitem mc-navitem--lista' + (contem ? ' is-active' : '') + (aberto ? ' is-aberto' : '')}
          aria-current={contem ? 'page' : undefined}
          aria-haspopup="menu" aria-expanded={!!aberto}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setGrupoMenu((g) => (g && g.id === idLista ? null : { id: idLista, rect }));
          }}>
          <i className={'ti ' + iconeDe(no)} aria-hidden="true" />
          <span>{rotuloDe(no)}</span>
          <i className="ti ti-chevron-down mc-navseta" aria-hidden="true" />
        </button>
      );
    }
    if (!no.filhos) return itemNav(no);
    /* GRUPO DE TRILHO (Ambientação e Mesa do Mestre, 04/11/2026): um item só, sem gaveta. O
       clique leva à primeira folha; quem troca de página é o trilho do topo
       (desde 28/11/2026 é a lista do grupoMenu). Aceso em qualquer uma das folhas. */
    /* A LISTA NO MENU DO TOPO (28/11/2026, usuário: "ao selecionar os menus
       'mesa, personagens, ambientação, etc', deve abrir um menu lista igual é
       no seletor de mesa"). O clique não navega mais para a primeira folha:
       abre a lista das folhas logo abaixo do botão (grupoMenu, desenhada
       depois do <nav>), e as páginas saíram do trilho da página. */
    if (no.trilho) {
      const contem = contemSecao(no);
      const bloqueio = bloqueioJogador(no);
      const aberto = grupoMenu && grupoMenu.id === no.id;
      return (
        <button key={no.id} type="button" className={'mc-navitem mc-navitem--lista' + (contem ? ' is-active' : '') + (bloqueio ? ' is-inativo' : '') + (aberto ? ' is-aberto' : '')}
          aria-current={contem ? 'page' : undefined}
          aria-disabled={bloqueio ? true : undefined}
          aria-haspopup="menu" aria-expanded={!!aberto}
          {...propsTip(abrirNavTip, fecharNavTip, bloqueio)}
          onClick={(e) => {
            if (bloqueio) return;
            const rect = e.currentTarget.getBoundingClientRect();
            /* A PÁGINA DE COLUNAS (09/12/2026): Ambientação e Compêndio levam à
               página das colunas; a lista abaixo do botão fica só com o "Nova
               ambientação"/"Novo compêndio" (e as Memórias do Jogador). */
            if (no.id === 'diario' || no.id === 'compendio') {
              const emColuna = no.id === 'compendio' ? COLUNAS_DO_COMPENDIO : COLUNAS_DA_AMBIENTACAO;
              const primeira = no.filhos.find((f) => emColuna.includes(f.secao) && podeMostrarFilho(f));
              if (primeira && !emColuna.includes(currentId)) irPara(primeira);
              if (!temListaDoGrupo(no)) { setGrupoMenu(null); return; }
            }
            setGrupoMenu((g) => (g && g.id === no.id ? null : { id: no.id, rect }));
          }}>
          <i className={'ti ' + iconeDe(no)} aria-hidden="true" />
          <span>{rotuloDe(no)}</span>
          <i className="ti ti-chevron-down mc-navseta" aria-hidden="true" />
        </button>
      );
    }
    // Grupo da MESA (Diário, Loja do Mestre): abre ali mesmo, como gaveta —
    // são poucas folhas.
    if (nav.mesa.includes(no)) {
      const contem = contemSecao(no);
      const aberta = !!gavetas[no.id];
      /* O GRUPO QUE TAMBÉM É PÁGINA ACENDE SOZINHO (27/10/2026). `contem &&
         !aberta` basta para gaveta pura: o pai apaga quando um filho acende.
         Mas "Ficha" e "Mesa" viraram gaveta E destino — e, estando na página
         deles, a gaveta está aberta (ela abre sozinha na seção atual) e nenhum
         filho é aquela página. Resultado: o menu inteiro apagado justamente na
         página em que se está. O predicado é o mesmo das folhas, em itemNav. */
      const souAPagina = !!no.navega && no.secao === secaoMarcada
        && (no.secao !== 'ficha' || !no.filtro || no.filtro === (abaFichaAtual || 'ficha'));
      return (
        <div key={no.id} className="mc-navgaveta">
          <button type="button" className={'mc-navitem' + (souAPagina || (contem && !aberta) ? ' is-active' : '')}
            aria-expanded={aberta}
            onClick={() => {
              setGavetas((v) => ({ ...v, [no.id]: !v[no.id] }));
              /* Personagens continua sendo a SAÍDA do Mestre (17/09/2026): o
                 toque volta à lista e fecha a ficha aberta (é o navToken que
                 vira voltarToken na PersonagensList). Sem isto, a gaveta teria
                 engolido o único caminho de volta. */
              /* `no.filtro` junto (27/10/2026): "Personagens" não tem filtro e
                 nada muda para ele, mas "Companheiros" é `ficha` + `animais` —
                 sem o filtro o clique abria a aba Ficha no lugar da dele. */
              if (no.navega && no.secao) { setPjPedido((p) => ({ id: null, token: p.token })); ir(no.secao, no.filtro); }
            }}>
            <i className={'ti ' + iconeDe(no)} aria-hidden="true" />
            <span>{rotuloDe(no)}</span>
            <i className={'ti ti-chevron-down mc-navseta' + (aberta ? ' is-aberta' : '')} aria-hidden="true" />
          </button>
          {aberta && (
            <div className="mc-navfilhos">
              {no.filhos.filter(podeMostrarFilho).map(renderSub)}
            </div>
          )}
        </div>
      );
    }
    // Livro de Regras: clicar abre a lista; a seta abre os filtros ao lado.
    const aberto = !!(painelMenu && painelMenu.grupo === no);
    const contem = contemSecao(no);
    return (
      <div key={(no.secao || no.id) + ':grupo'} className="mc-navlinha">
        <button type="button" className={'mc-navitem' + (contem ? ' is-active' : '')}
          aria-current={contem ? 'page' : undefined}
          onClick={() => { const d = destinoDe(no); ir(d.secao, d.filtro); }}>
          <i className={'ti ' + iconeDe(no)} aria-hidden="true" />
          <span>{rotuloDe(no)}</span>
        </button>
        <button type="button" className={'mc-navgrupo mc-navmais' + (aberto ? ' is-open' : '')}
          aria-haspopup="menu" aria-expanded={aberto}
          aria-label={(lang === 'en' ? 'Filters of ' : 'Filtros de ') + rotuloDe(no)}
          onClick={(e) => {
            const rect = e.currentTarget.closest('.mc-navlinha').getBoundingClientRect();
            setPainelMenu(aberto ? null : { grupo: no, rect });
          }}>
          <i className="ti ti-chevron-right" aria-hidden="true" />
        </button>
      </div>
    );
  };

  const fullName = (user.user_metadata && user.user_metadata.full_name) || user.email;
  const firstName = fullName.split(' ')[0];
  const avatarUrl = user.user_metadata && (user.user_metadata.avatar_url || user.user_metadata.picture);

  return (
    <>
      <div className="menestrel-ui mc-root" style={{ '--sidebar-w': SIDEBAR_LARGURA + 'px' }}>

        {/* ── Fundo animado — baseado em DarkGradientBg (paleta Pedra & Bronze) ── */}
        <div aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: 0, pointerEvents: 'none', overflow: 'hidden' }}>

          {/* Gradiente base: a máscara é a FONTE DE LUZ, e ela atravessa o céu
              com a hora da mesa — à direita no nascente, no centro ao meio-dia
              (e à meia-noite), à esquerda no poente. Ver estiloLuzFundo. */}
          <div style={{
            position: 'absolute', inset: 0, opacity: 1,
            /* A base segue a paleta (11/11/2026): era #000 fixo, e cobria o
               fundo da paleta justo onde a luz bate — trocar de paleta não
               mudava o fundo. */
            background: 'var(--p-fundo, #000)',
            mask: luzFundo.mask,
            transition: 'mask 1.2s ease, -webkit-mask 1.2s ease',
          }} >

            {/* Filetes inclinados — os "raios". Os dois primeiros são a cor
                principal da hora (ouro de dia, luar de aço à noite), os três
                últimos a secundária. O desenho de cada máscara é o que dá o
                espaçamento irregular entre eles, e por isso continua fixo:
                quem responde à hora é a cor, a opacidade e a inclinação. */}
            {[
              { grad: luzFundo.gradA, mask: 'linear-gradient(90deg, transparent 0%, #000 20%, transparent 36%, #000 55%, rgba(0,0,0,0.13) 67%, #000 78%, transparent 97%)' },
              { grad: luzFundo.gradA, mask: 'linear-gradient(90deg, transparent 11%, #000 25%, rgba(0,0,0,0.55) 41%, rgba(0,0,0,0.13) 67%, #000 78%, transparent 97%)' },
              { grad: luzFundo.gradB, mask: 'linear-gradient(90deg, transparent 9%, #000 20%, rgba(0,0,0,0.55) 28%, rgba(0,0,0,0.42) 40%, #000 48%, rgba(0,0,0,0.27) 54%, rgba(0,0,0,0.13) 78%, #000 88%, transparent 97%)' },
              { grad: luzFundo.gradB, mask: 'linear-gradient(90deg, transparent 0%, #000 17%, rgba(0,0,0,0.55) 26%, #000 35%, transparent 47%, rgba(0,0,0,0.13) 69%, #000 79%, transparent 97%)' },
              { grad: luzFundo.gradB, mask: 'linear-gradient(90deg, transparent 0%, #000 20%, rgba(0,0,0,0.55) 27%, #000 42%, transparent 48%, rgba(0,0,0,0.13) 67%, #000 74%, #000 82%, rgba(0,0,0,0.47) 88%, transparent 97%)' },
            ].map((filete, i) => (
              <div key={i} style={{
                position: 'absolute', inset: 0,
                opacity: luzFundo.opacity,
                background: filete.grad,
                mask: filete.mask,
                transform: luzFundo.transform,
                transition: 'opacity 1.2s ease, transform 1.2s ease, background 1.2s ease',
              }} />
            ))}
          </div>

          {/* O CLIMA DA MESA, por cima da luz (20/09/2026). Uma camada por
              trilha acesa — chuva ou areia, vento, neve ou insolação. O
              desenho inteiro é CSS (.mc-clima em index.css): daqui saem só o
              tipo, o degrau e, pra chuva e a neve, o quanto está ventando,
              que é o que as inclina.

              O <i> é a TERCEIRA camada de profundidade: ::before e ::after
              dão duas, e chuva e neve precisam de três pra não parecerem um
              papel de parede rolando. */}
          {/* No guia não há clima (11/11/2026, usuário: "Neste guia não precisamos
              mostrar o clima"): é página de leitura, sem chuva por cima. */}
          {(current.id === 'guia_personagem' ? [] : efeitosDoTempo(dataMesa)).map((e) => (
            <div
              key={e.tipo}
              className={'mc-clima mc-clima-' + e.tipo}
              data-int={e.intensidade}
              style={e.vento != null ? { '--clima-vento': e.vento } : undefined}
            >
              <i aria-hidden="true" />
            </div>
          ))}

          {/* Grade de pontos sutil */}
          <div style={{ position: 'absolute', inset: 0, opacity: 0.1, backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(var(--ouro-rgb),0.6) 1px, transparent 0)', backgroundSize: '20px 20px' }} />
        </div>

        {/* MENU LATERAL — Mesa em Sessão (22/10/2026). Era um trilho de 64px só
            de ícones, com o nome no tooltip ("sempre será pequeno", 12/09/2026).
            A crítica de 22/10 mostrou o custo — ícones opacos, nada no toque — e
            o usuário escolheu o menu com rótulos, nascendo da mesa (Mestre) ou do
            personagem (Jogador). No celular ele vira a folha "Mais". */}
        {/* `is-menu-aberto` agora inclui o PAINEL DE FILTROS (painelMenu): ele
            é um portal ao lado do menu, e sem isto alcançá-lo fechava a faixa
            que o abriu. */}
        <aside
          ref={sidebarRef}
          className={'mc-sidebar' + (navAberta ? ' is-aberta' : '')
            + (navExpandida ? ' is-expandida' : '')
            + (identAberto || userMenuOpen || painelMenu ? ' is-menu-aberto' : '')}
          aria-label={lang === 'en' ? 'Navigation' : 'Navegação'}>
          <div className="mc-marca">
            {/* O LOGO LEVA À TELA PRINCIPAL (15/11/2026, usuário: "Ao clicar no
                ícone 'Menestrel' no menu da lateral esquerda, vai para a tela
                principal"). A do Mestre são as Novidades, que só existem fora
                de mesa — por isso o clique sai da mesa, como o "Sair" do menu
                dela. O Jogador vai para a primeira página dele. */}
            <button type="button" className="mc-marca-nome mc-marca-inicio"
              aria-label={lang === 'en' ? 'Menestrel — home' : 'Menestrel — tela principal'}
              onClick={() => {
                setNavAberta(false);
                if (profile === 'master') { setMesaAtivaId(null); ir('historias'); return; }
                const primeiro = nav.mesa[0];
                if (primeiro) irPara(primeiro);
              }}>
              <SeloMenestrel size={28} /><span className="mc-marca-texto">Menestrel</span>
            </button>
            <button type="button" className="mc-navfechar" aria-label={lang === 'en' ? 'Close menu' : 'Fechar menu'}
              onClick={() => setNavAberta(false)}>
              <i className="ti ti-x" aria-hidden="true" />
            </button>
          </div>

          {/* IDENTIDADE: a mesa ativa (Mestre) ou o personagem ativo (Jogador). */}
          <div className="mc-ident-wrap" ref={identRef}>
            <button type="button" className="mc-ident" aria-haspopup="menu" aria-expanded={identAberto}
              aria-label={(profile === 'master' ? (lang === 'en' ? 'Table: ' : 'Mesa: ') : (lang === 'en' ? 'Character: ' : 'Personagem: ')) + (profile === 'master' ? (mesaAtiva ? mesaAtiva.titulo : '—') : (nomePersonagem || '—'))}
             
              onClick={() => setIdentAberto((v) => !v)}>
              {/* O ESTÁGIO NO RETRATO (23/10/2026): saiu da faixa de experiência
                  da ficha e virou um medalhão de ouro no canto da foto do
                  personagem ativo — lido junto com quem ele é. */}
              {/* SEM O CÍRCULO DA INICIAL NA MESA (28/11/2026, usuário: "Remova o círculo
                  com a letra inicial do seletor de aventuras"): o Mestre vê só o nome
                  da mesa. O Jogador segue com o retrato e o estágio do personagem. */}
              {/* O ESTÁGIO NO CÍRCULO (06/12/2026, usuário: "No botão de seletor de
                  personagem, remova a inicial, e coloque o número do estágio ali, a
                  cor do círculo deve ser a mesma cor do círculo de 'mapa'"). Sem
                  foto, o círculo é o do Mapa (só a régua) com o estágio dentro, e
                  o medalhão do canto sai — o número já está à vista. Com foto,
                  segue a foto com o medalhão. */}
              {profile === 'player' && (() => {
                const estagio = pjAtivo && typeof calcEstagio === 'function' ? calcEstagio(Number(pjAtivo.experiencia) || 0) : null;
                const rotEstagio = estagio != null ? (lang === 'en' ? 'Stage ' : 'Estágio ') + estagio : null;
                const comFoto = !!(pjAtivo && pjAtivo.foto_url);
                /* SEM O MEDALHÃO NA FOTO (09/12/2026, usuário: "Remova o número do
                   estágio da foto do personagem, e adicione o estágio na página
                   'ficha'"): com foto, só a foto; o estágio está na base do
                   retrato da Ficha. */
                return (
                  <span className="mc-ident-retrato">
                    {comFoto
                      ? <span className="mc-ident-brasao" aria-hidden="true"><img src={pjAtivo.foto_url} alt="" /></span>
                      : estagio != null
                        ? <span className="mc-ident-brasao mc-ident-brasao--estagio" aria-label={rotEstagio}>{estagio}</span>
                        : <span className="mc-ident-brasao mc-ident-brasao--estagio" aria-hidden="true"><i className="ti ti-user" /></span>}
                  </span>
                );
              })()}
              <span className="mc-ident-txt">
                <span className="mc-ident-nome">
                  {profile === 'master'
                    ? (mesaAtiva ? mesaAtiva.titulo : (lang === 'en' ? 'Choose a table' : 'Escolher mesa'))
                    : (nomePersonagem || (lang === 'en' ? 'Choose a character' : 'Escolher personagem'))}
                </span>
              </span>
              {/* A seta de lista suspensa dos outros menus do topo (01/12/2026). */}
              <i className={'ti ti-chevron-down mc-navseta mc-ident-seta' + (identAberto ? ' is-aberta' : '')} aria-hidden="true" />
            </button>
            {/* O MENU SEMPRE RECOLHIDO (15/11/2026, usuário: "O menu lateral esquerdo não
                vai expandir mais, ele ficará sempre retraído"): no computador o menu da
                mesa abre AO LADO da coluna dos ícones (portal no #root, posição da
                faixa), porque dentro dela não cabe e o overflow da faixa o cortaria.
                No celular a faixa é uma folha larga: fica dentro, como antes. */}
            {identAberto && (() => {
              const solto = typeof window !== 'undefined' && window.innerWidth > 768 && identRef.current;
              const r = solto ? identRef.current.getBoundingClientRect() : null;
              /* Com o menu no topo (28/11/2026), o menu da mesa desce do seletor. */
              const menu = (
              <div className={'mc-ident-menu' + (solto ? ' mc-ident-menu--solto menestrel-ui' : '')} role="menu"
                style={solto ? { position: 'fixed', top: r.bottom + 8, left: r.left } : undefined}>
                {/* DENTRO DA MESA, SÓ ELA (01/12/2026, usuário: "após entrar em uma
                    aventura só vamos ver as opções 'pausar, editar, excluir, sair'.
                    Ao sair, teremos a lista de mesas criadas, e um botão separado
                    'criar mesa', sem o ícone de +"). */}
                {profile === 'master' && mesaAtivaId ? (() => {
                  const pedir = (acao) => { setIdentAberto(false); setAcaoMesa((a) => ({ acao, token: (a ? a.token : 0) + 1 })); ir('cena'); };
                  return (
                    <>
                      {/* SEM PAUSAR E SEM ÍCONES (02/12/2026, usuário: "No menu de lista
                          suspensa de aventura, remova 'pausar', remova o ícone dos
                          menus"). Só o texto, como as outras listas do topo. */}
                      <button type="button" role="menuitem" className="mc-menu-item" onClick={() => pedir('editar')}>
                        <span>{lang === 'en' ? 'Edit' : 'Editar'}</span>
                      </button>
                      {/* Excluir saiu daqui (02/12/2026): mora no rodapé de Editar. */}
                      <button type="button" role="menuitem" className="mc-menu-item" onClick={() => { setIdentAberto(false); setMesaAtivaId(null); ir('historias'); }}>
                        <span>{lang === 'en' ? 'Leave' : 'Sair'}</span>
                      </button>
                    </>
                  );
                })() : profile === 'master' ? (
                  <>
                    {(minhasHistorias || []).map((h) => (
                      <button key={h.id} type="button" role="menuitemradio" aria-checked={h.id === mesaAtivaId}
                        className={'mc-menu-item' + (h.id === mesaAtivaId ? ' is-atual' : '')}
                        onClick={() => { setMesaAtivaId(h.id); ir('cena'); }}>
                        <span>{h.titulo}</span>
                      </button>
                    ))}
                    {/* CRIAR MESA (15/11/2026; separado da lista e sem o +, 01/12/2026).
                        Quem tem o modal é a HistoriasList, montada na página inicial e
                        na Cena; de outra página, vai para uma delas antes. */}
                    {(minhasHistorias || []).length > 0 && <div className="mc-menu-regua" role="separator" />}
                    <button type="button" role="menuitem" className="mc-menu-item mc-menu-item--criar"
                      onClick={() => {
                        setIdentAberto(false);
                        if (current.id !== 'historias' && current.id !== 'cena') ir('historias');
                        setPedirNovaMesa(true);
                      }}>
                      {/* "Nova mesa" (02/12/2026, usuário), como Novo personagem. */}
                      <span>{lang === 'en' ? 'New table' : 'Nova mesa'}</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button type="button" role="menuitem" className="mc-menu-item" onClick={() => ir('ficha')}>
                      <span>{lang === 'en' ? 'Open sheet' : 'Abrir ficha'}</span>
                    </button>
                    <button type="button" role="menuitem" className="mc-menu-item"
                      onClick={() => { setIdentAberto(false); setSairToken((n) => n + 1); ir('ficha'); }}>
                      <span>{lang === 'en' ? 'Switch character' : 'Trocar de personagem'}</span>
                    </button>
                  </>
                )}
              </div>
              );
              return solto ? ReactDOM.createPortal(menu, document.getElementById('root') || document.body) : menu;
            })()}
          </div>

          {/* MENU LATERAL REDESENHADO (23/10/2026, aprovado na prévia): a busca
              no livro logo abaixo da mesa, sempre à mão; Criaturas, Itens,
              Magias, Técnicas e Habilidades saíram do menu — a busca (Ctrl K)
              acha qualquer entrada e o "Ver todos" de cada tipo abre a lista. */}
          <button type="button" className="mc-navbusca mc-navbusca--topo" onClick={() => { fecharNavTip(); setNavAberta(false); setBuscaAberta(true); }}
            aria-keyshortcuts="Control+K"
            /* O NOME NO BOTÃO (05/12/2026): abaixo de 1440px o <span> some com
               `display: none`, e o leitor de tela lia só "botão". */
            aria-label={lang === 'en' ? 'Search' : 'Buscar'}>
            <i className="ti ti-eye" aria-hidden="true" />
            <span>{lang === 'en' ? 'Search' : 'Buscar'}</span>
            <kbd>Ctrl K</kbd>
          </button>
          {/* O MAPA, SÓ O ÍCONE (29/11/2026), entre a busca e o sino: o mesmo círculo
              da busca, aceso em ouro quando a página aberta é ele. */}
          {temMapa && (
            <button type="button" className={'mc-navbusca mc-navbusca--topo mc-mapa-topo' + (currentId === 'mapa' ? ' is-active' : '')}
              aria-current={currentId === 'mapa' ? 'page' : undefined}
              aria-label={lang === 'en' ? 'Map' : 'Mapa'}
              {...propsTip(abrirNavTip, fecharNavTip, lang === 'en' ? 'Map' : 'Mapa')}
              onClick={() => { fecharNavTip(); setNavAberta(false); setCurrentId('mapa'); }}>
              <i className="ti ti-map" aria-hidden="true" />
              <span>{lang === 'en' ? 'Map' : 'Mapa'}</span>
            </button>
          )}
          {/* ATIVIDADES NO TOPO (03/12/2026, usuário: 'O menu "atividades" vai ser
              apenas um ícone, entre "notificação" e "mapa"'). A ficha põe aqui,
              por portal, o botão dela (FichaAtividadesMenu, noTopo); fora da
              ficha a vaga fica vazia e some. */}
          {mesaAtivaId && <MesaNoTopo lang={lang} tipProps={(t) => propsTip(abrirNavTip, fecharNavTip, t)} fecharTip={fecharNavTip} />}
          <div id="mc-atividades-topo" className="mc-atividades-topo" />
          <nav className="mc-nav">
            {/* O rótulo "Personagem"/"Mesa" saiu (23/10/2026): só aparecia com
                o menu aberto e empurrava os itens para baixo no hover. */}
            {navTopo.map(renderNo)}
          </nav>
          {/* A lista do destino aberto (28/11/2026): o mesmo menu do seletor de
              mesa (.mc-ident-menu--solto), por portal, logo abaixo do botão. As
              páginas vazias para o personagem seguem esmaecidas (17/11/2026). */}
          {grupoMenu && grupoMenu.id === 'personagens_m' && (() => {
            const r = grupoMenu.rect;
            return ReactDOM.createPortal(
              <div className="mc-ident-menu mc-ident-menu--solto mc-grupo-menu menestrel-ui" role="menu"
                aria-label={lang === 'en' ? 'Characters' : 'Personagens'}
                style={{ position: 'fixed', top: r.bottom + 8, left: r.left, width: 'auto', minWidth: Math.max(220, r.width) }}>
                {pjsDoMenu.length === 0 && (
                  <span className="mc-menu-item is-inativo" role="menuitem" aria-disabled="true">
                    <span>{lang === 'en' ? 'No characters at this table' : 'Nenhum personagem nesta mesa'}</span>
                  </span>
                )}
                {pjsDoMenu.map((p) => {
                  const atual = currentId === 'personagens_m' && pjPedido.id === p.id;
                  return (
                    <button key={p.id} type="button" role="menuitemradio" aria-checked={atual}
                      className={'mc-menu-item' + (atual ? ' is-atual' : '')}
                      onClick={() => { setGrupoMenu(null); setNavAberta(false); abrirFichaDoPj(p.id, 'ficha'); ir('personagens_m', '', true); }}>
                      <span>{p.nome || (lang === 'en' ? 'Unnamed' : 'Sem nome')}</span>
                    </button>
                  );
                })}
                {/* O último, depois da régua do seletor de aventura (02/12/2026, usuário). */}
                {mesaAtivaId && pjsDoMenu.length > 0 && <div className="mc-menu-regua" role="separator" />}
                {mesaAtivaId && (
                  <button type="button" role="menuitem" className="mc-menu-item mc-menu-item--criar"
                    onClick={() => { setGrupoMenu(null); setNavAberta(false); ir('personagens_m', '', true); setNovoPjToken((n) => n + 1); }}>
                    <span>{lang === 'en' ? 'New character' : 'Novo personagem'}</span>
                  </button>
                )}
              </div>,
              document.getElementById('root') || document.body
            );
          })()}
          {/* CAPÍTULOS E BATALHAS (02/12/2026): os da mesa ativa e, depois da régua,
              "Novo capítulo" / "Nova batalha". Escolher abre o item na página
              (pedirAbrir); o Novo abre a janela de criar (pedirNovo). */}
          {grupoMenu && (grupoMenu.id === 'cena' || grupoMenu.id === 'batalha') && (() => {
            const r = grupoMenu.rect;
            const en = lang === 'en';
            const ehCena = grupoMenu.id === 'cena';
            const itens = ehCena ? capsMenu : batsMenu;
            const ESTADO_BAT = { setup: en ? 'Being set up' : 'Em montagem', ativa: en ? 'In progress' : 'Em andamento', encerrada: en ? 'Finished' : 'Encerrada' };
            const rotuloBat = (b) => {
              const data = b.created_at ? new Date(b.created_at).toLocaleDateString(en ? 'en-US' : 'pt-BR', { day: '2-digit', month: 'short' }) : '';
              return [b.treinamento ? (en ? 'Training' : 'Treino') : null, data, ESTADO_BAT[b.estado] || b.estado].filter(Boolean).join(' · ');
            };
            const ir2 = (fn) => { setGrupoMenu(null); setNavAberta(false); fn(); };
            return ReactDOM.createPortal(
              <div className="mc-ident-menu mc-ident-menu--solto mc-grupo-menu menestrel-ui" role="menu"
                aria-label={ehCena ? (en ? 'Chapters' : 'Capítulos') : (en ? 'Battles' : 'Batalhas')}
                style={{ position: 'fixed', top: r.bottom + 8, left: r.left, width: 'auto', minWidth: Math.max(220, r.width), maxHeight: 'min(calc(70vh / var(--uz, 1)), 520px)', overflowY: 'auto' }}>
                {itens === null && (
                  <span className="mc-menu-item is-inativo" role="menuitem" aria-disabled="true"><span>{en ? 'Loading…' : 'Carregando…'}</span></span>
                )}
                {itens && itens.length === 0 && (
                  <span className="mc-menu-item is-inativo" role="menuitem" aria-disabled="true">
                    <span>{ehCena ? (en ? 'No chapters yet' : 'Nenhum capítulo ainda') : (en ? 'No battles yet' : 'Nenhuma batalha ainda')}</span>
                  </span>
                )}
                {itens && (ehCena
                  ? itens.map((c, i) => (
                    <button key={c.id || i} type="button" role="menuitem" className="mc-menu-item"
                      onClick={() => ir2(() => { ir('cena'); if (window.pedirAbrir) window.pedirAbrir('cena', i + 1); })}>
                      <span>{(i + 1) + '. ' + (String(c.titulo || '').trim() || (en ? 'Untitled' : 'Sem título'))}</span>
                    </button>
                  ))
                  : itens.map((b) => (
                    <button key={b.id} type="button" role="menuitem" className="mc-menu-item"
                      onClick={() => ir2(() => { ir('batalha'); if (window.pedirAbrir) window.pedirAbrir('batalha', b.id); })}>
                      <span>{rotuloBat(b)}</span>
                    </button>
                  )))}
                {itens && itens.length > 0 && <div className="mc-menu-regua" role="separator" />}
                <button type="button" role="menuitem" className="mc-menu-item mc-menu-item--criar"
                  onClick={() => ir2(() => { ir(grupoMenu.id); if (window.pedirNovo) window.pedirNovo(grupoMenu.id); })}>
                  <span>{ehCena ? (en ? 'New chapter' : 'Novo capítulo') : (en ? 'New battle' : 'Nova batalha')}</span>
                </button>
              </div>,
              document.getElementById('root') || document.body
            );
          })()}
          {grupoMenu && !['personagens_m', 'cena', 'batalha'].includes(grupoMenu.id) && (() => {
            const grupo = nav.mesa.find((n) => n.id === grupoMenu.id);
            if (!grupo || !grupo.filhos) return null;
            const r = grupoMenu.rect;
            return ReactDOM.createPortal(
              <div className="mc-ident-menu mc-ident-menu--solto mc-grupo-menu menestrel-ui" role="menu"
                aria-label={rotuloDe(grupo)}
                style={{ position: 'fixed', top: r.bottom + 8, left: r.left, width: 'auto', minWidth: Math.max(220, r.width) }}>
                {grupo.filhos.filter(podeMostrarFilho).filter((f) => !emColunaNoGrupo(grupo, f)).map((f) => {
                  const atual = f.secao === secaoMarcada;
                  /* O BLOQUEIO DO JOGADOR NA LISTA (06/12/2026, usuário: "Quando
                     não houver capítulo escrito, o menu ficará desativado"): a
                     Mesa sem capítulo (bloqueioJogador) apaga aqui também, não
                     só no menu lateral. */
                  const vazia = (!atual && motivoPaginaVazia(f.secao)) || bloqueioJogador(f);
                  return (
                    <button key={f.secao} type="button" role="menuitemradio" aria-checked={atual}
                      aria-disabled={vazia ? true : undefined}
                      {...(vazia ? propsTip(abrirNavTip, fecharNavTip, vazia) : {})}
                      className={'mc-menu-item' + (atual ? ' is-atual' : '') + (vazia ? ' is-inativo' : '')}
                      onClick={() => { if (vazia) return; setGrupoMenu(null); setNavAberta(false); irPara(f); }}>
                      {/* Só o texto (29/11/2026, usuário: 'a lista suspensa que aparece ao
                          clicar nos menus não terá ícones, apenas texto'). */}
                      <span>{rotuloDe(f)}</span>
                    </button>
                  );
                })}
                {/* "NOVA AMBIENTAÇÃO" / "NOVO COMPÊNDIO" (02/12/2026, usuário: 'Adicione
                    um botão "Nova ambientação" na lista suspensa "ambientação"'; "deve
                    ter uma lista separadora dos outros menus, igual no seletor de
                    aventura"). Vai à página do tipo — a aberta, se for do grupo — e
                    pede o editor vazio (pedirNovo). */}
                {(() => {
                  const g = grupo.id === 'compendio' ? 'compendio' : grupo.id === 'diario' ? 'ambientacao' : null;
                  if (!g) return null;
                  const tipos = window.tiposDeNovo ? window.tiposDeNovo(g, { jogador: profile !== 'master', admin: ehAdminShell }) : [];
                  if (!tipos.length) return null;
                  const alvo = (tipos.find((t) => t.secao === currentId) || tipos[0]).secao;
                  /* A régua só separa quando há folhas acima (09/12/2026, usuário: "está
                     aparecendo um espaçamento no topo do menu que sobrou"). */
                  const temFolhaAcima = grupo.filhos.some((f) => podeMostrarFilho(f) && !emColunaNoGrupo(grupo, f));
                  return (
                    <>
                      {temFolhaAcima && <div className="mc-menu-regua" role="separator" />}
                      <button type="button" role="menuitem" className="mc-menu-item mc-menu-item--criar"
                        onClick={() => { setGrupoMenu(null); setNavAberta(false); ir(alvo); if (window.pedirNovo) window.pedirNovo(alvo); }}>
                        <span>{g === 'compendio'
                          ? (lang === 'en' ? 'New compendium entry' : 'Novo compêndio')
                          : (lang === 'en' ? 'New setting entry' : 'Nova ambientação')}</span>
                      </button>
                    </>
                  );
                })()}
              </div>,
              document.getElementById('root') || document.body
            );
          })()}
          {/* O "MAIS" DA BARRA DO TOPO (28/11/2026): na tela estreita do
              computador (tablet deitado, notebook pequeno) os últimos destinos
              não cabem na faixa e moram aqui. Quais saem é CSS (.mc-mais-topo
              em index.css): a lista traz todos e esconde os que estão à vista. */}
          <div className="mc-mais-topo" ref={maisTopoRef} data-destinos={navTopo.length}>
            <button type="button" className="mc-navitem mc-mais-topo-btn" aria-haspopup="menu" aria-expanded={maisTopoAberto}
              onClick={() => setMaisTopoAberto((v) => !v)}>
              <i className="ti ti-dots" aria-hidden="true" />
              <span>{lang === 'en' ? 'More' : 'Mais'}</span>
            </button>
            {maisTopoAberto && (
              /* Os mesmos botões da faixa (renderNo): bloqueio, ícone e aceso
                 iguais. O clique em qualquer um fecha a lista. */
              <div className="mc-mais-topo-menu" onClickCapture={() => setMaisTopoAberto(false)}>
                {navTopo.map(renderNo)}
              </div>
            )}
          </div>
          {/* O sino (23/10/2026 no Mestre; 30/10/2026 também no Jogador): a
              CentralMensagens desenha aqui, e só aqui. No topo (28/11/2026)
              ele fica à direita, entre a busca e a conta. */}
          {mesaAtivaId && <div id="mc-sino-lateral" className="mc-sino-lateral" />}
          {buscaAberta && (
            <BuscaLivro lang={lang} modoJogador={profile === 'player'} onClose={() => setBuscaAberta(false)}
              onEscolher={(r) => {
                /* Só a janela da entrada, sem sair da página (23/10/2026, "ao
                   clicar em um item, ele volta a mostrar tabela, o certo
                   deveria mostrar o modal, apenas"). A lista do tipo monta
                   escondida (.livro-flutuante, abaixo) e abre a entrada; a
                   janela vem por portal. A lista fica montada até a próxima
                   escolha: Editar abre o editor a partir dela. */
                setBuscaAberta(false);
                setUsoAvulso(null);
                setLivroFlutuante(null);
                /* O que é do personagem abre para USAR (23/12/2026). A ficha na
                   tela atende primeiro; sem ficha, ela vem só como janela. Na
                   batalha e na Arena fica a consulta: lá se usa pela luta. */
                if (profile === 'player' && pjAtivo && !r.novo && r.secao !== 'criaturas') {
                  const uso = { secao: r.secao, chave: r.chave, nome: r.nome, pjId: pjAtivo.id };
                  const atendido = !window.dispatchEvent(new CustomEvent('menestrel:usar-da-ficha', { cancelable: true, detail: uso }));
                  if (atendido) return;
                  if (window.FichaPersonagem && !ABAS_DA_FICHA[current.id] && !['personagens_j', 'arena'].includes(current.id)) {
                    setUsoAvulso({ ...uso, token: Date.now() });
                    return;
                  }
                }
                setLivroFlutuante({ secao: r.secao, chave: r.novo ? null : r.chave, nome: r.novo ? null : r.nome, novo: !!r.novo, token: Date.now() });
              }} />
          )}
          {/* Por portal na raiz do app: dentro do menu lateral, a janela fixa ficava presa a ele. */}
          {livroFlutuante && ReactDOM.createPortal(
            <div className="livro-flutuante" key={livroFlutuante.token}>
              {(() => {
                const Lista = { criaturas: CriaturasList, magias: MagiasList, habilidades: HabilidadesList,
                  tecnicas: TecnicasList, itens: ItensList }[livroFlutuante.secao];
                const Ctx = window.PainelLivroCtx;
                const lista = Lista ? (
                  <Lista ac={ac} lang={lang} modoJogador={profile === 'player'} historiaId={mesaAtivaId}
                    filtro="" pedido={livroFlutuante} />
                ) : null;
                // Escondida: nem painel, nem trilho — só a janela da entrada.
                return Ctx ? <Ctx.Provider value={{ el: null, desligado: true, dentro: false }}>{lista}</Ctx.Provider> : lista;
              })()}
            </div>,
            (document.querySelector('#root .menestrel-ui.mc-root') || document.querySelector('#root .menestrel-ui')) || document.body
          )}
          {usoAvulso && window.FichaPersonagem && ReactDOM.createPortal(
            <window.FichaPersonagem key={usoAvulso.token} ac={ac} lang={lang} currentUserId={user.id} pjAtivoId={usoAvulso.pjId}
              soJanela pedidoUso={usoAvulso}
              onSemUso={() => { setUsoAvulso(null); setLivroFlutuante({ secao: usoAvulso.secao, chave: usoAvulso.chave, nome: usoAvulso.nome, novo: false, token: Date.now() }); }} />,
            (document.querySelector('#root .menestrel-ui.mc-root') || document.querySelector('#root .menestrel-ui')) || document.body
          )}
          {painelMenu && (
            <NavMenuPainel
              grupo={painelMenu.grupo}
              ancora={painelMenu.rect}
              lang={lang}
              folhaAtual={folhaAtual}
              onEscolher={(folha) => ir(folha.secao, folha.filtro)}
              onFechar={() => setPainelMenu(null)}
            />
          )}

          {/* A CONTA: um botão de verdade (a crítica achou um <div> sem teclado). */}
          <div className="mc-user-wrap">
            <button type="button" className="mc-user" aria-haspopup="menu" aria-expanded={userMenuOpen}
             
              onClick={() => { fecharNavTip(); setUserMenuOpen((v) => !v); }}>
              {avatarUrl ? (
                <img ref={avatarRef} className="mc-user-foto" src={avatarUrl} alt="" referrerPolicy="no-referrer" />
              ) : (
                <span ref={avatarRef} className="mc-user-foto mc-user-foto--vazia" aria-hidden="true">{firstName.charAt(0).toUpperCase()}</span>
              )}
              <span className="mc-user-txt">
                <span className="mc-user-name">{firstName}</span>
                <span className="mc-user-papel">{profile === 'master' ? (lang === 'en' ? 'Game Master' : 'Mestre') : (lang === 'en' ? 'Player' : 'Jogador')}</span>
              </span>
              <i className="ti ti-dots-vertical" aria-hidden="true" />
            </button>
            {userMenuOpen && (
              <UserMenu
                anchorRef={avatarRef}
                email={user.email}
                fullName={fullName !== user.email ? fullName : null}
                avatarUrl={avatarUrl}
                firstName={firstName}
                conta={contaEfetiva}
                contaValidaAte={contaEfetiva === 'nobre' && userProfile ? userProfile.conta_valida_ate : null}
                onConfiguracoes={() => { setUserMenuOpen(false); setConfigAberto(true); }}
                onJogadores={temJogadores ? () => { setUserMenuOpen(false); setCurrentId('jogadores'); } : null}
                onForum={() => { setUserMenuOpen(false); setCurrentId('forum'); }}
                onAssinatura={typeof AssinaturaModal !== 'undefined' ? () => { setUserMenuOpen(false); setAssinaturaAberta(true); } : null}
                profile={profile}
                lang={lang}
                onHelp={() => { setUserMenuOpen(false); setCurrentId('guia_personagem'); }}
                onConvites={() => { setUserMenuOpen(false); setConviteModalAberto(true); }}
                onLogout={onLogout}
                onClose={() => setUserMenuOpen(false)}
              />
            )}
          </div>
        </aside>

        {/* Tooltip do menu lateral */}
        <NavTooltip tip={navTip} onEnter={manterNavTip} onLeave={fecharNavTip} abaixo />

        {/* CABEÇALHO DE PÁGINA (22/10/2026): a faixa do topo diz onde se está —
            a trilha (mesa ou personagem, e o grupo) e o título da página. A
            pílula de data, clima e ações (CardDataJogoAtual) mora à direita
            desta mesma faixa. */}
        <header className="mc-topo">
          <button type="button" className="mc-topo-menu" aria-label={lang === 'en' ? 'Open menu' : 'Abrir menu'}
            onClick={() => setNavAberta(true)}>
            <i className="ti ti-menu-2" aria-hidden="true" />
          </button>
          {/* Só o título (revisão, 22/10/2026): o rótulo em caixa-alta acima
              dele era um "kicker" — o seletor do menu já diz a mesa ou o
              personagem. */}
          <div className="mc-topo-txt">
            <h1 className="mc-topo-titulo">{tituloAtual}</h1>
          </div>
        </header>
        {navAberta && <div className="mc-nav-veu" aria-hidden="true" onClick={() => setNavAberta(false)} />}

        {/* CELULAR: barra inferior com os quatro primeiros destinos e "Mais". */}
        <nav className="mc-barra-inferior" aria-label={lang === 'en' ? 'Quick navigation' : 'Navegação rápida'}>
          {/* Gaveta conta pelo primeiro destino dela (Loja → Estoque); o
              Diário fica no "Mais" — são várias folhas de mesmo peso. */}
          {/* No celular (23/10/2026): as partes da ficha (Identificação,
              Conhecimento, Companheiros) ficam no Mais — os quatro atalhos do
              Jogador são Ficha, Inventário, Loja e Mesa —, e o destaque segue a
              aba da ficha, como no menu lateral (antes as quatro acendiam juntas). */}
          {/* O Inventário do Jogador entra aqui, e só aqui (05/12/2026): ver
              destinosDaBarraInferior. */}
          {destinosDaBarraInferior(navTopo, profile).map((no) => {
            const d = destinoDe(no);
            const ativo = no.filhos ? contemSecao(no) : (no.secao === secaoMarcada
              && (no.secao !== 'ficha' || !no.filtro || no.filtro === (abaFichaAtual || 'ficha')));
            // Apaga o que o menu apaga; o balão abre no toque (06/12/2026).
            const bloqueio = bloqueioJogador(no);
            return (
              <button key={no.secao || no.id} type="button" className={'mc-barra-item' + (ativo ? ' is-active' : '') + (bloqueio ? ' is-inativo' : '')}
                aria-disabled={bloqueio ? true : undefined}
                {...propsTip(abrirNavTip, fecharNavTip, bloqueio)}
                /* Sem personagem não há inventário: o toque leva à Ficha, que
                   é a porta do Jogador (cria ou escolhe o personagem). */
                aria-current={ativo ? 'page' : undefined}
                onClick={(e) => {
                  if (bloqueio) { abrirNavTip(e, bloqueio); return; }
                  ir(d.secao === 'inventario' && !pjAtivo ? 'ficha' : d.secao, d.filtro);
                }}>
                <i className={'ti ' + iconeDe(no)} aria-hidden="true" />
                <span>{rotuloDe(no)}</span>
              </button>
            );
          })}
          <button type="button" className="mc-barra-item" aria-expanded={navAberta} onClick={() => setNavAberta(true)}>
            <i className="ti ti-dots" aria-hidden="true" />
            <span>{lang === 'en' ? 'More' : 'Mais'}</span>
          </button>
        </nav>

        <main className="mc-main">
          {/* O RESPIRO DO PÉ MUDOU-SE PARA O CSS (27/10/2026). Ele era um
              `paddingBottom: 80` embutido aqui — e estilo embutido ganha de
              qualquer folha, então a ficha não tinha como pedir outro. Era
              esse o chão que, somado aos 40px de margem do .fp-page, punha
              120px de vazio debaixo de um cartão que já não cabia na tela do
              notebook: a barra de rolagem que o usuário viu. O valor é o
              mesmo para todo mundo; quem precisa de outro agora consegue. */}
          <div className={'mc-content' + (profile === 'player' && ABAS_DA_FICHA[current.id] ? ' mc-content--ficha' : '')}>
            {/* BARRA DE AÇÕES DA FICHA (22/10/2026): dados, atalhos e amigos
                entram aqui por portal; vazia, ela some (:empty). Eram botões
                redondos flutuando nas bordas, por cima do título e da marca. */}
            {(fichaAtiva || current.id === 'personagens_m') && <div id="mc-acoes-ficha" className="mc-acoes-ficha" role="toolbar" aria-label={lang === 'en' ? 'Sheet actions' : 'Ações da ficha'} />}
            {(COLUNAS_DA_AMBIENTACAO.includes(current.id) || COLUNAS_DO_COMPENDIO.includes(current.id)) && window.PaginaDeColunas ? (
              /* AMBIENTAÇÃO E COMPÊNDIO EM COLUNAS (09/12/2026, usuário: "clicando em
                 ambientação teremos as 6 colunas 'Reinos, Cidades, Locais, Pessoas,
                 Entidades, Grupos'. E clicando em compêndio teremos 5 colunas
                 'Criaturas, Itens, Magias, Técnicas, Habilidades'"). Qualquer folha
                 do grupo abre a mesma página; cada coluna é a lista de antes, que
                 segue abrindo a janela, editando e atendendo o "Novo"
                 (10-shell/pagina-colunas.jsx). */
              <window.PaginaDeColunas lang={lang} key={COLUNAS_DO_COMPENDIO.includes(current.id) ? 'compendio' : 'ambientacao'}
                colunas={COLUNAS_DO_COMPENDIO.includes(current.id) ? [
                  { chave: 'criaturas', titulo: lang === 'en' ? 'Creatures' : 'Criaturas', el: <CriaturasList ac={ac} lang={lang} modoJogador={profile === 'player'} historiaId={mesaAtivaId} filtro="" pedido={pedidoLivro && pedidoLivro.secao === 'criaturas' ? pedidoLivro : null} /> },
                  { chave: 'itens', titulo: lang === 'en' ? 'Items' : 'Itens', el: <ItensList ac={ac} lang={lang} modoJogador={profile === 'player'} filtro="" pedido={pedidoLivro && pedidoLivro.secao === 'itens' ? pedidoLivro : null} /> },
                  { chave: 'magias', titulo: lang === 'en' ? 'Spells' : 'Magias', el: <MagiasList ac={ac} lang={lang} modoJogador={profile === 'player'} filtro="" pedido={pedidoLivro && pedidoLivro.secao === 'magias' ? pedidoLivro : null} /> },
                  { chave: 'tecnicas', titulo: lang === 'en' ? 'Techniques' : 'Técnicas', el: <TecnicasList ac={ac} lang={lang} modoJogador={profile === 'player'} filtro="" pedido={pedidoLivro && pedidoLivro.secao === 'tecnicas' ? pedidoLivro : null} /> },
                  { chave: 'habilidades', titulo: lang === 'en' ? 'Skills' : 'Habilidades', el: <HabilidadesList ac={ac} lang={lang} modoJogador={profile === 'player'} filtro="" pedido={pedidoLivro && pedidoLivro.secao === 'habilidades' ? pedidoLivro : null} /> },
                ] : [
                  ...[['lugares', 'reino', 'Reinos', 'Kingdoms'], ['cidades', 'cidade', 'Cidades', 'Cities'], ['locais', 'local', 'Locais', 'Places'], ['npcs', 'npc', 'Pessoas', 'People']].map(([secao, tipo, pt, ing]) => ({
                    chave: secao, titulo: lang === 'en' ? ing : pt,
                    el: profile === 'master'
                      ? <LoreDaMesa historiaId={mesaAtivaId} lang={lang} tipoFixo={tipo} />
                      : (pjAtivo ? <DiarioView pj={pjAtivo} lang={lang} currentUserId={user.id} isMestre={false} tipoFixo={tipo} key={secao + ':' + pjAtivo.id} /> : null),
                  })),
                  { chave: 'entidades', titulo: lang === 'en' ? 'Entities' : 'Entidades', el: <EntidadesView lang={lang} conhece={conheceNoMundo('entidade')} /> },
                  { chave: 'grupos', titulo: lang === 'en' ? 'Groups' : 'Grupos', el: <GruposView lang={lang} conhece={conheceNoMundo('grupo')} /> },
                ]} />
            ) : current.id === 'criaturas' ? (
              /* `historiaId` (17/09/2026): habilita o botão de OLHO na tabela
                 — quem pode ver cada criatura NA MESA ATIVA. Disponibilizar
                 criatura pra história era a aba "Criatura" do Lore, que só se
                 alcançava por Histórias → card da mesa → botão "Lore"; o
                 botão saiu no mesmo dia e a função veio pra cá. O Jogador
                 recebe o id igual e a CriaturasList ignora (modoJogador). */
              <CriaturasList trilho={trilhoLivro} ac={ac} lang={lang} modoJogador={profile === 'player'} historiaId={mesaAtivaId} filtro="" titulo={viaBusca ? undefined : tituloPagina} pedido={pedidoLivro && pedidoLivro.secao === 'criaturas' ? pedidoLivro : null} />
            ) : (profile === 'player' && ABAS_DA_FICHA[current.id]) ? (
              /* Ficha, Inventário e Loja (22/10/2026): a ficha do personagem
                 ativo, aberta na aba que o menu pediu. Sem personagem ativo, a
                 lista para escolher — "Ficha" é a porta do Jogador. */
              <PersonagensList ac={ac} t={t} lang={lang} profile="player" convidarPrimeiro={current.id === 'ficha'} currentUserId={user.id} userProfile={userProfile} soAcoes={['modal', 'editar', 'evoluir', 'deletar']} abrirNovoPersonagemRef={abrirNovoPersonagemRef} onDentroDeMenu={setPersonagensDentroDeMenu} onFichaAberta={setFichaAtiva} onNomePjAtivo={setNomePjAtivo}
                /* Amigos é página da ficha (02/11/2026) mas não é folha do menu Ficha:
                   o filtro cru passa, senão cairia na primeira folha. */
                abaFicha={current.id === 'ficha' ? ((secaoFiltro === 'amigos' ? 'amigos' : filtroAtual) || 'ficha') : ABAS_DA_FICHA[current.id]} abaToken={navToken}
                onAbaFicha={(aba, extra) => { setAbaFichaAtual(aba); if (extra) setFichaTemAnimais(!!extra.temAnimais); }} sairToken={sairToken} sairTratado={sairTratado} onSairTratado={setSairTratado} />
            ) : (profile === 'master' && ['cena', 'batalha', 'loja_mesa', 'jogadores'].includes(current.id)) ? (
              /* A MESA ATIVA (22/10/2026): Cena é o card da história; Batalha,
                 Loja e Jogadores abrem direto as páginas que eram botões dentro
                 dele. Sem mesa escolhida, todas as mesas para escolher uma. */
              <HistoriasList ac={ac} t={t} lang={lang} currentUserId={user.id} userProfile={userProfile} mesaAtivaId={mesaAtivaId} abrirNovaHistoriaRef={abrirNovaHistoriaRef} onDentroDeMenu={setHistoriasDentroDeMenu}
                pedirNova={pedirNovaMesa && !['batalha', 'loja_mesa', 'jogadores'].includes(current.id)} onNovaAtendida={novaMesaAtendida} onHistorias={aoListarHistorias}
                onEntrarMesa={(id) => { setMesaAtivaId(id); }}
                acaoMesa={acaoMesa}
                vista={{ batalha: 'batalha', loja_mesa: 'loja', jogadores: 'convites' }[current.id] || null}
                trilhoPaginas={trilhoPaginas}
                onFecharVista={() => ir('cena')} />
            ) : current.id === 'personagens_j' ? (
              <PersonagensList ac={ac} t={t} lang={lang} profile="player" currentUserId={user.id} userProfile={userProfile} soAcoes={['modal', 'editar', 'evoluir', 'deletar']} abrirNovoPersonagemRef={abrirNovoPersonagemRef} onDentroDeMenu={setPersonagensDentroDeMenu} onFichaAberta={setFichaAtiva} onNomePjAtivo={setNomePjAtivo}
                onCompanheiros={setCompsDaMesa}
                compPedidoId={compPedido.id} compPedidoToken={compPedido.token}
                compPedidoParte={compPedido.parte} />
            ) : current.id === 'personagens_m' ? (
              /* `voltarToken`: o Mestre sai da ficha pelo próprio menu, e não
                 por um botão dentro dela — "quem persiste no personagem
                 escolhido é o jogador". Por isso o token só chega aqui. */
              <PersonagensList ac={ac} t={t} lang={lang} profile="master" currentUserId={user.id} userProfile={userProfile} mesaAtivaId={mesaAtivaId} voltarToken={navToken}
                /* O submenu Personagens › Eco › Ficha (26/10/2026): a lista
                   diz quem são, o menu pede quem abrir e em que aba. */
                onPersonagens={setPjsDaMesa}
                novoPjToken={novoPjToken} onNovoPjTratado={() => setNovoPjToken(0)}
                pjPedidoId={pjPedido.id} pjPedidoToken={pjPedido.token}
                acaoPjId={acaoPj.id} acaoPj={acaoPj.acao} acaoPjToken={acaoPj.token}
                abaFicha={abaFichaMestre} abaToken={abaTokenMestre} onAbaFicha={setAbaFichaMestre}
                onCompanheiros={setCompsDaMesa}
                compPedidoId={compPedido.id} compPedidoToken={compPedido.token}
                compPedidoParte={compPedido.parte} />
            ) : current.id === 'magias' ? (
              <MagiasList trilho={trilhoLivro} ac={ac} lang={lang} modoJogador={profile === 'player'} filtro="" titulo={viaBusca ? undefined : tituloPagina} pedido={pedidoLivro && pedidoLivro.secao === 'magias' ? pedidoLivro : null} />
            ) : current.id === 'habilidades' ? (
              <HabilidadesList trilho={trilhoLivro} ac={ac} lang={lang} modoJogador={profile === 'player'} filtro="" titulo={viaBusca ? undefined : tituloPagina} pedido={pedidoLivro && pedidoLivro.secao === 'habilidades' ? pedidoLivro : null} />
            ) : current.id === 'tecnicas' ? (
              <TecnicasList trilho={trilhoLivro} ac={ac} lang={lang} modoJogador={profile === 'player'} filtro="" titulo={viaBusca ? undefined : tituloPagina} pedido={pedidoLivro && pedidoLivro.secao === 'tecnicas' ? pedidoLivro : null} />
            ) : current.id === 'itens' ? (
              <ItensList trilho={trilhoLivro} ac={ac} lang={lang} modoJogador={profile === 'player'} filtro="" titulo={viaBusca ? undefined : tituloPagina} pedido={pedidoLivro && pedidoLivro.secao === 'itens' ? pedidoLivro : null} />
            ) : current.id === 'itens_campanha' ? (
              /* A mesa ativa (23/10/2026): sem ela a página buscava os itens de
                 história nenhuma e ficava sempre vazia. */
              <ItensCampanhaManager ac={ac} lang={lang} historiaId={mesaAtivaId}
                tituloHistoria={((minhasHistorias || []).find((h) => h.id === mesaAtivaId) || {}).titulo} />
            ) : current.id === 'historias' ? (
              /* "Todas as mesas" (seletor do topo): a lista inteira; entrar
                 numa leva à Cena dela. */
              <HistoriasList ac={ac} t={t} lang={lang} currentUserId={user.id} userProfile={userProfile} mesaAtivaId={null} abrirNovaHistoriaRef={abrirNovaHistoriaRef} onDentroDeMenu={setHistoriasDentroDeMenu} onEntrarMesa={(id) => { setMesaAtivaId(id); ir('cena'); }}
                pedirNova={pedirNovaMesa} onNovaAtendida={novaMesaAtendida} onHistorias={aoListarHistorias} />
            ) : current.id === 'entidades' ? (
              /* ENTIDADES (08/11/2026): deuses, titãs e príncipes. Catálogo do
                 mundo, igual para Mestre e Jogador e sem mesa nem PJ — o que
                 um deus é não muda de uma aventura para outra. */
              <EntidadesView lang={lang} trilhoPaginas={trilhoPaginas} conhece={conheceNoMundo('entidade')} />
            ) : current.id === 'grupos' ? (
              /* GRUPOS (13/11/2026): os colégios de magia. Catálogo do mundo,
                 como Entidades — mesma página, outro catálogo. */
              <GruposView lang={lang} trilhoPaginas={trilhoPaginas} conhece={conheceNoMundo('grupo')} />
            ) : current.id === 'mapa' ? (
              /* MAPA (15/11/2026): o mapa de Tagmar DA MESA. O Mestre desenha
                 sobre a mesa ativa (cidades, pontos, caminhos, rotas, onde está
                 cada personagem); o Jogador acompanha pela mesa do personagem
                 ativo, mede distâncias e marca interesses. `key`: trocar de
                 mesa ou de personagem é outro mapa, não o mesmo atualizado. */
              <MapaView lang={lang} profile={profile} historiaId={mesaAtivaId} pj={profile === 'player' ? pjAtivo : null}
                trilhoPaginas={trilhoPaginas} onLoja={profile === 'master' && mesaAtivaId ? () => ir('loja_mesa') : null} key={'mapa:' + (mesaAtivaId || 0) + ':' + ((profile === 'player' && pjAtivo && pjAtivo.id) || 0)} />
            ) : current.id === 'forum' ? (
              /* FÓRUM (15/11/2026): as salas de conversa (14-forum/forum.jsx).
                 Não depende de mesa nem de personagem: é da conta. */
              typeof ForumView !== 'undefined' ? <ForumView lang={lang} /> : null
            ) : (current.id === 'lugares' || current.id === 'cidades' || current.id === 'locais' || current.id === 'npcs' || current.id === 'memorias') ? (
              /* AS TRÊS QUE VIERAM DO DIÁRIO. Para o JOGADOR são o mesmo
                 DiarioView travado num tipo (ver `tipoFixo`), e sem personagem
                 ativo não há diário de ninguém — a tela diz isso em vez de
                 aparecer vazia.

                 Para o MESTRE (17/09/2026) Lugares e NPCs são outra coisa: o
                 lore DA MESA, o mesmo que ele já administrava em Histórias →
                 "Lore", agora também no menu lateral e preso à mesa ativa. Ele
                 não tem PJ, então o que falta aqui é mesa, não personagem.
                 Memórias segue só do Jogador: memória é do personagem. */
              profile === 'master' && current.id !== 'memorias' ? (
                <LoreDaMesa
                  historiaId={mesaAtivaId}
                  lang={lang}
                  tipoFixo={{ lugares: 'reino', cidades: 'cidade', locais: 'local' }[current.id] || 'npc'}
                  trilhoPaginas={trilhoPaginas}
                />
              ) : !pjAtivo ? (
                <AdminEmpty ac={ac} sectionLabel={sectionMeta.label} />
              ) : (
                <DiarioView
                  pj={pjAtivo}
                  lang={lang}
                  currentUserId={user.id}
                  isMestre={false}
                  tipoFixo={{ lugares: 'reino', cidades: 'cidade', locais: 'local', npcs: 'npc' }[current.id] || 'memoria'}
                  trilhoPaginas={trilhoPaginas}
                  key={current.id + ':' + pjAtivo.id}
                />
              )
            ) : current.id === 'aventuras' ? (
              <AventurasJogador t={t} lang={lang} currentUserId={user.id} reloadToken={aventurasReloadToken}
                mesaAtivaId={mesaAtivaId} pjAtivoId={pjAtivo ? pjAtivo.id : null} />
            ) : current.id === 'arena' ? (
              /* A ARENA (01/12/2026): a luta de mentira do personagem ativo
                 contra os colegas de mesa (12-batalha/arena.jsx, carregado
                 depois do shell — por isso pelo window). `key`: outro
                 personagem ou outra mesa é outra arena. */
              window.ArenaView ? <window.ArenaView lang={lang} currentUserId={user.id} historiaId={mesaAtivaId} pj={pjAtivo}
                key={'arena:' + (mesaAtivaId || 0) + ':' + ((pjAtivo && pjAtivo.id) || 0)} /> : null
            ) : current.id === 'guia_personagem' ? (
              <GuiaPersonagem lang={lang} />
            ) : (
              <AdminEmpty ac={ac} sectionLabel={sectionMeta.label} />
            )}
          </div>
        </main>

        {/* Card flutuante com data/local atuais do jogo — topo da tela.
            A barra de data/local em si fica sempre visível. O seletor de
            mesa (Mestre, >1 história) e o botão "Nova história" — que vivem
            dentro do mesmo CardDataJogoAtual — desaparecem quando o Mestre
            entra num menu interno da aventura (loja/lore/batalhas/convites),
            via esconderSeletorEBotaoNovo: esses dois controles só existem na
            tela inicial de Histórias, pra nunca mostrar uma mesa diferente da
            que está sendo gerenciada na tela abaixo. Mesmo padrão pro botão
            "Novo personagem" (visão Jogador, aba personagens_j): só existe na
            view de lista — some quando o Jogador está vendo a ficha de um PJ
            ativo (esconderBotaoPersonagem). */}
        {/* ── O TRILHO NEM MONTA FORA DAS TRÊS TELAS DELE (27/10/2026) ──────
            Pedido do usuário: "a ficha do personagem ainda está sendo cortada
            por algum elemento invisível no topo da tela, onde ficava o trilho
            com a data, local, etc."

            Zerar a `historiaId` não bastava: o componente seguia montando —
            `.cdj-root` é `position: fixed` no alto, e mesmo sem dados o
            trilho dentro dele punha um chão translúcido por cima do começo da
            ficha. O corte que ele via era essa faixa.

            As telas em que o trilho tem o que dizer são três: a MESA (cena,
            no Mestre; aventuras, no Jogador), onde ele conduz data, lugar,
            clima e hora; a lista de PERSONAGENS do Jogador, pelo botão "Novo
            personagem"; e HISTÓRIAS, no Mestre, pelo "Nova história". Em
            qualquer outra, não existe. */}
        {/* E NA FICHA, NO TRILHO DE BAIXO (02/11/2026): "Experiência, Peso e
            'Data, Localização, Clima, etc'" (usuário). Lá a faixa só existe
            dentro do trilho (soNoRodape) — nunca fixa no alto, pelo motivo
            acima. */}
        {/* A MESA NO ÍCONE DO TOPO (06/12/2026): data, lugar, hora e clima em
            toda página com mesa, dentro do painel de MesaNoTopo (soNoRodape:
            nunca fixa no alto). Os botões de criar seguem na montagem de baixo. */}
        {mesaAtivaId && current.id !== 'historias' && (
        <CardDataJogoAtual
          lang={lang}
          soNoRodape
          historiaId={mesaAtivaId}
          podeEditar={profile === 'master'}
          userId={user.id}
          minhasHistorias={minhasHistorias}
          mesaAtivaId={mesaAtivaId}
          setMesaAtivaId={setMesaAtivaId}
          profile={profile}
          onNovaHistoria={null}
          esconderSeletorEBotaoNovo
          sidebarLargura={SIDEBAR_LARGURA}
          onNovoPersonagem={null}
          esconderBotaoPersonagem
          dataNascPjAtivo={dataNascPjAtivo}
          onDataAtual={receberDataMesa}
        />
        )}
        {(current.id === 'personagens_j' || current.id === 'historias' || (current.id === 'cena' && !mesaAtivaId)) && (
        <CardDataJogoAtual
          lang={lang}
          soNoRodape={false}
          /* A Mesa do jogador mostra a mesa ativa desde 23/10/2026 — o trilho
             de data, clima e hora volta a aparecer nela. */
          /* ── O TRILHO SÓ NA PÁGINA DA MESA (26/10/2026, pedido do usuário)
             "Para o mestre, o trilho de menu com data, localização, etc, só
              ficará visível quando estiver em 'cena'." · "Para o jogador, [...]
              só ficará visível quando estiver em 'mesa'."

             Ele é o painel de CONDUÇÃO da mesa — data, local, clima, hora. Em
             cima do Livro de Regras, do inventário ou da ficha, era uma barra
             de comando de outra coisa pairando sobre a tela que se está
             lendo. Sem `historiaId` o card não monta nada (contrato dele). */
          historiaId={null}
          podeEditar={profile === 'master'}
          userId={user.id}
          minhasHistorias={minhasHistorias}
          mesaAtivaId={mesaAtivaId}
          setMesaAtivaId={setMesaAtivaId}
          profile={profile}
          /* O Nobre abre 1 história (15/11/2026): com ela aberta, o botão
             some — o banco recusaria a segunda. */
          onNovaHistoria={(current.id === 'historias' || current.id === 'cena') && !limiteDeHistoriasAtingido ? () => abrirNovaHistoriaRef.current && abrirNovaHistoriaRef.current() : null}
          esconderSeletorEBotaoNovo={(current.id === 'historias' || current.id === 'cena') && historiasDentroDeMenu}
          sidebarLargura={SIDEBAR_LARGURA}
          onNovoPersonagem={current.id === 'personagens_j' ? () => abrirNovoPersonagemRef.current && abrirNovoPersonagemRef.current() : null}
          esconderBotaoPersonagem={current.id === 'personagens_j' && personagensDentroDeMenu}
          dataNascPjAtivo={dataNascPjAtivo}
        />
        )}

        {/* Central de mensagens da mesa — Mestre e Jogador.
            Resolve a história via mesaAtivaId (Mestre: seletor acima;
            Jogador: PJ ativo, automático). Sem mesa resolvida, o próprio
            componente decide não montar nada. */}
        {/* O SINO SÓ NA MESA, PARA O JOGADOR (26/10/2026, pedido do usuário:
            "o ícone de notificação vai ficar apenas na página 'mesa' para o
            jogador"). Ele avisa o que acontece NA MESA; na ficha, no
            inventário ou no Livro de Regras era um alerta de outro lugar
            pairando sobre a leitura. O Mestre segue com ele em toda parte:
            é ele quem conduz, e o pedido falou do Jogador.

            Não basta zerar a história: o sino do Jogador mora por portal na
            barra de ações da ficha, e um sino sozinho ali desenhava um
            CÍRCULO MARROM no topo da ficha (a própria barra, redonda, com um
            botão só) — foi o que o usuário viu em 26/10/2026. Então o
            componente inteiro não monta fora da mesa. */}
        {/* A FICHA DO JOGADOR TAMBÉM CONTA (28/10/2026, usuário: "na página
            ficha, o botão de notificação não aparece no trilho").

            O sino já sabia ir para o trilho da ficha — mas o componente que o
            desenha não montava ali: para o Jogador, `telaDaMesa` é só a tela
            Aventuras. Na ficha dele não havia sino nenhum para colocar em
            lugar algum.

            O medo que gerou a trava continua respeitado: o sino SOZINHO numa
            barra redonda virava um círculo marrom no topo. Por isso a
            condição pede `fichaAtiva && mesaAtivaId` — dentro de uma mesa, e
            com a ficha montada, o trilho de verdade (Status, Atividades,
            Habilidades, Magias, Itens) está lá para recebê-lo. */}
        {/* NO MENU LATERAL, A TRAVA SAI (30/10/2026). O círculo marrom era o
            sino sozinho numa barra redonda; no menu ele é uma linha entre as
            outras, e o menu está em toda tela da mesa. Basta haver mesa. */}
        {mesaAtivaId && (
          <CentralMensagens lang={lang}
            historiaId={mesaAtivaId}
            sidebarLargura={SIDEBAR_LARGURA}
            ehMestre={profile === 'master'}
            modoNotificacao={modoNotificacao} />
        )}
        {/* As estatísticas da batalha (29/11/2026): abrem ao encerrar e pelo
            "Ver estatísticas" da notificação — ver 12-batalha/estatisticas-batalha.jsx. */}
        {window.EstatisticasBatalhaHost && <window.EstatisticasBatalhaHost lang={lang} ehMestre={profile === 'master'} />}

        {/* Botão de rolagem de d20 livre — só aparece quando a FichaPersonagem
            está montada (fichaAtiva=true). O dado é vinculado ao PJ ativo, não
            à conta — fora da ficha o botão não existe. */}
        {fichaAtiva && (
          <RolagemLivreFab lang={lang} historiaId={mesaAtivaId} nomeUsuario={nomePjAtivo || firstName} />
        )}

        {/* Modal de aceite de convite — abre via botão "Convites" na sidebar */}
        {conviteModalAberto && typeof ConviteModal !== 'undefined' && (
          <ConviteModal
            t={t}
            lang={lang}
            currentUserId={user.id}
            onClose={() => setConviteModalAberto(false)}
            onAccepted={() => {
              setAventurasReloadToken((n) => n + 1);
              setConviteModalAberto(false);
            }}
          />
        )}

        {/* "Configurações", no menu do usuário (11/11/2026): paleta, idioma,
            notificações, perfil e as ferramentas do Mestre. Monta ANTES delas,
            que abrem por cima desta janela. */}
        {configAberto && (
          <ConfiguracoesModal lang={lang} setLang={setLang}
            paleta={paleta} onSetPaleta={escolherPaleta} fonte={fonte} onSetFonte={escolherFonte}
            modoNotificacao={modoNotificacao} onSetModoNotificacao={escolherModoNotificacao}
            profile={profile} podeTrocarPerfil={podeMestrar} onSetProfile={escolherPerfil} ehImperador={ehAdmin}
            onTestesCombate={() => setTestesCombateAberto(true)}
            onImagens={() => setImagensAberto(true)}
            onContas={ehAdmin && typeof ContasModal !== 'undefined' ? () => setContasAberto(true) : null}
            onClose={() => setConfigAberto(false)} />
        )}

        {/* As contas — "Contas", nas Configurações, só o Imperador (15/11/2026) */}
        {contasAberto && ehAdmin && typeof ContasModal !== 'undefined' && (
          <ContasModal lang={lang} onClose={() => setContasAberto(false)} />
        )}

        {/* A assinatura — o Pix das contas, no menu da conta (17/11/2026) */}
        {assinaturaAberta && typeof AssinaturaModal !== 'undefined' && (
          <AssinaturaModal lang={lang} userId={user && user.id} onClose={() => setAssinaturaAberta(false)} />
        )}

        {/* A simulação de batalha — "Testes de combate", nas Configurações (06/11/2026) */}
        {testesCombateAberto && typeof TestesCombateModal !== 'undefined' && (
          <TestesCombateModal lang={lang} onClose={() => setTestesCombateAberto(false)} />
        )}

        {/* A galeria das pinturas — "Imagens", nas Configurações (26/10/2026) */}
        {imagensAberto && typeof GaleriaImagensModal !== 'undefined' && (
          <GaleriaImagensModal lang={lang} onClose={() => setImagensAberto(false)} />
        )}
      </div>
    </>
  );
}

/* ── O AVISO DE ATUALIZAÇÃO (07/11/2026) ─────────────────────────────────
   Usuário: "Quando um usuário logar no sistema, mostre um modal de aviso que
   o sistema foi atualizado, como boas vindas." Uma vez por VERSÃO e por
   usuário: quem já viu esta versão não vê de novo; a próxima atualização
   troca VERSAO_NOVIDADES e as linhas, e o aviso volta para todos.

   A marca de "já vi" mora no navegador (localStorage, por usuário). É
   conveniência de quem olha: se o navegador esquecer, o aviso aparece outra
   vez, e nada se perde. Sem localStorage (janela privada), mostra e segue. */
const VERSAO_NOVIDADES = '2026-11-07';
const NOVIDADES = [
  {
    pt: ['Livro inicial', 'Todo personagem novo começa com o livro da sua profissão — o Sacerdote, com o do seu deus — com 10 magias, 10 técnicas e 10 habilidades para aprender.'],
    en: ['Starting book', 'Every new character starts with the book of their profession — a Priest, with their god\'s — holding 10 spells, 10 techniques and 10 skills to learn.'],
  },
  {
    pt: ['Estudar em abas', 'Magias, técnicas e habilidades ficam separadas, cada uma com o seu saldo e com quanto tempo leva para aprender.'],
    en: ['Study in tabs', 'Spells, techniques and skills are now apart, each with its own points and how long it takes to learn.'],
  },
  {
    pt: ['Fabricar', 'Os materiais da receita aparecem como itens da bolsa, com o que você tem e o que falta.'],
    en: ['Crafting', 'Recipe materials show up as bag items, with what you have and what is missing.'],
  },
  {
    pt: ['Bolsas e mochilas', 'Clique num item guardado para vê-lo no painel, sem tirá-lo de lá.'],
    en: ['Bags and backpacks', 'Click a stored item to see it in the panel, without taking it out.'],
  },
  {
    pt: ['Preparar carne', 'Veja o prato, a descrição e os benefícios antes de preparar.'],
    en: ['Cooking meat', 'See the dish, its description and benefits before you cook.'],
  },
  {
    pt: ['Criar personagem', 'O assistente ficou mais curto: a etapa de revisão saiu.'],
    en: ['Character creation', 'The wizard is shorter: the review step is gone.'],
  },
];
const chaveNovidades = (userId) => 'menestrel.novidades.' + (userId || 'anon');
function novidadesJaVistas(userId) {
  try { return localStorage.getItem(chaveNovidades(userId)) === VERSAO_NOVIDADES; } catch (e) { return false; }
}
function AvisoDeAtualizacao({ userId, nome, lang }) {
  const en = lang === 'en';
  const [aberto, setAberto] = useState(() => !novidadesJaVistas(userId));
  if (!aberto) return null;
  const fechar = () => {
    try { localStorage.setItem(chaveNovidades(userId), VERSAO_NOVIDADES); } catch (e) {}
    setAberto(false);
  };
  return (
    <ModalShell
      title={en ? 'Menestrel has been updated' : 'O Menestrel foi atualizado'}
      lang={lang}
      size="md"
      extraClass="modal-novidades"
      onClose={fechar}
      onConfirm={fechar}
      confirmLabel={en ? 'Start' : 'Começar'}
    >
      <p className="mn-janela-frase novidades-saudacao">
        {nome
          ? (en ? `Welcome back, ${nome}! Here is what changed:` : `Que bom ter você de volta, ${nome}! Veja o que mudou:`)
          : (en ? 'Welcome back! Here is what changed:' : 'Que bom ter você de volta! Veja o que mudou:')}
      </p>
      <ul className="mn-quadro novidades-lista">
        {NOVIDADES.map((n) => {
          const [titulo, texto] = en ? n.en : n.pt;
          return (
            <li key={titulo} className="mn-quadro-linha novidades-linha">
              <span className="novidades-titulo">{titulo}</span>
              <span className="novidades-texto">{texto}</span>
            </li>
          );
        })}
      </ul>
    </ModalShell>
  );
}
Object.assign(window, { AvisoDeAtualizacao, VERSAO_NOVIDADES, novidadesJaVistas });


/* ============================== [25] App — Raiz da aplicação ============================== */
function App() {
  const [tweaks, setTweak] = useTweaks(TWEAKS_DEFAULTS);
  const [user, setUser] = useState(null);  // sessão Supabase
  const [profile, setProfile] = useState(null); // { plano, plano_escolhido_em }

  // Carrega/recarrega o profile do usuário (chamada depois do login e
  // depois da escolha na PrimeiraEntrada).
  const carregarProfile = async (authUser) => {
    const userId = authUser && authUser.id;
    if (!userId) { setProfile(null); return; }
    const { data, error } = await supabaseClient
      .from('profiles')
      .select('plano, plano_escolhido_em, pj_ativo_id, perfil_tipo, paleta, notificacoes, tipo_conta, conta_valida_ate, fonte')
      .eq('id', userId)
      .maybeSingle();
    if (error) {
      console.error('[profile] carga falhou:', error);
      setProfile({ plano: 'free', plano_escolhido_em: new Date().toISOString(), perfil_tipo: 'player' });
      return;
    }
    if (data) {
      setProfile(data);
    } else {
      // Trigger de signup ainda não criou a linha (corrida) ou não rodou.
      // Cria via upsert JÁ COM os metadados do OAuth pra a linha nunca nascer
      // sem esses campos. NÃO toca plano_escolhido_em (preserva o onboarding).
      //
      // ⚠️ `ignoreDuplicates: true` (ON CONFLICT DO NOTHING) NÃO é detalhe.
      // Com o `onConflict:'id'` sozinho isto virava um UPDATE que sobrescrevia
      // a linha existente com plano:'free' e perfil_tipo:'player' — REBAIXANDO
      // quem já era pago ou Mestre. E o gatilho deste bloco não é "a linha não
      // existe": é "o SELECT acima não devolveu linha", que é coisa diferente.
      // O SELECT volta vazio sempre que a RLS não casa naquele instante (JWT
      // expirando, refresh de token, evento de auth com sessão ainda não
      // aplicada) — e carregarProfile roda em TODO onAuthStateChange, inclusive
      // TOKEN_REFRESHED. Ou seja: um soluço de sessão bastava pra derrubar o
      // plano e o perfil de uma conta boa.
      //
      // Reproduzido em transação abortada no banco: sem proteção, o upsert
      // levava paid→free e master→player. Hoje o gatilho
      // trg_plano_somente_admin segura o PLANO; o perfil_tipo dependia só
      // disto aqui.
      const meta = (authUser && authUser.user_metadata) || {};
      const { error: insErr } = await supabaseClient
        .from('profiles')
        .upsert({
          id: userId,
          plano: 'free',
          perfil_tipo: 'player',   // ← primeiro login sempre começa como jogador
          email: authUser.email || null,
          full_name: meta.full_name || meta.name || null,
          avatar_url: meta.avatar_url || meta.picture || null,
        }, { onConflict: 'id', ignoreDuplicates: true });
      if (insErr) console.error('[profile] upsert fallback falhou:', insErr);
      setProfile({ plano: 'free', plano_escolhido_em: null, perfil_tipo: 'player' });
    }
  };

  // ── Tema: NÃO existe claro/escuro (decisão de 05-06/2026 — light removido
  // do CSS). A máquina dark/light/auto que vivia aqui era código zumbi
  // (Topbar nem aceitava as props) e foi removida em 07/2026. O único eixo
  // visual vivo é o data-mode (grimoire/modern) abaixo.
  const lang = tweaks.lang || 'pt';
  const mode = tweaks.mode || 'grimoire';
  const t = COPY[lang] || COPY.pt;

  useEffect(() => {
    document.body.setAttribute('data-mode', mode);
    document.documentElement.lang = lang === 'en' ? 'en' : 'pt-BR';
  }, [mode, lang]);

  // Escutar sessão do Supabase
  useEffect(() => {
    (async () => {
      // 1. Se a URL tem #access_token=..., processa manualmente
      const hash = window.location.hash;
      if (hash.includes('access_token=')) {
        const params = new URLSearchParams(hash.slice(1)); // tira o #
        const access_token = params.get('access_token');
        const refresh_token = params.get('refresh_token');
        if (access_token && refresh_token) {
          const { data, error } = await supabaseClient.auth.setSession({
            access_token,
            refresh_token,
          });
          if (error) {
            console.error('[auth] setSession falhou:', error);
          } else {
            console.log('[auth] sessão criada manualmente:', data.session?.user?.email);
            // Limpa o hash da URL pra não ficar feio
            window.history.replaceState(null, '', window.location.pathname);
          }
        }
      }

      // 2. Pega sessão (agora deve existir, seja do localStorage seja da que acabamos de criar)
      const { data: { session } } = await supabaseClient.auth.getSession();
      console.log('[auth] sessão final:', session?.user?.email);
      const u = session ? session.user : null;
      setUser(u);
      if (u) await carregarProfile(u);
      else setProfile(null);
    })();

    const { data: { subscription } } = supabaseClient.auth.onAuthStateChange((_event, session) => {
      const u = session ? session.user : null;
      setUser(u);
      if (u) {
        carregarProfile(u);
      } else {
        setProfile(null);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const authCopy = AUTH_COPY[lang] || AUTH_COPY.pt;
  const adminCopy = ADMIN_COPY[lang] || ADMIN_COPY.pt;
  const logout = async () => {
    await supabaseClient.auth.signOut();
  };
  const setLang = (l) => setTweak('lang', l);

  // Logado → Admin Console. Deslogado → tela de login (única página pública).
  if (user) {
    /* Primeiro login (onboarding ainda não feito) → a PrimeiraEntrada NO
       LUGAR do console, não por cima dele (22/10/2026). O console só monta
       depois da escolha, já com o perfil certo em userProfile — se montasse
       antes, adotaria o 'player' do servidor e não veria a troca para Mestre
       (o AdminConsole só lê o perfil do servidor na primeira chegada). */
    // A escolha Mestre/Jogador só existe para o administrador (23/10/2026); as
    // outras contas entram direto como Jogador.
    if (profile && !profile.plano_escolhido_em && String(user.email || '').toLowerCase() === 'richardnanet@gmail.com') {
      const meta = user.user_metadata || {};
      const nome = String(meta.full_name || meta.name || '').trim().split(/\s+/)[0] || null;
      return (
        <PrimeiraEntrada
          lang={lang}
          setLang={setLang}
          userId={user.id}
          nome={nome}
          shader={tweaks.shader}
          shaderKind={tweaks.shaderKind}
          mode={mode}
          onSair={logout}
          onEscolhido={(papel) => {
            try { localStorage.setItem('menestrel.profile', papel); } catch (e) {}
            setProfile((p) => ({ ...p, perfil_tipo: papel, plano_escolhido_em: new Date().toISOString() }));
          }}
        />
      );
    }
    const metaAviso = user.user_metadata || {};
    const nomeAviso = String(metaAviso.full_name || metaAviso.name || '').trim().split(/\s+/)[0] || null;
    return (
      <>
        <AdminConsole
          user={user}
          userProfile={profile}
          onLogout={logout}
          t={t}
          lang={lang}
          setLang={setLang}
        />
        {/* Boas-vindas com as novidades (07/11/2026): uma vez por versão. */}
        <AvisoDeAtualizacao userId={user.id} nome={nomeAviso} lang={lang} />
      </>
    );
  }

  // Deslogado → a única página pública do app: o login com Google.
  return (
    <>
      <LoginPage
        lang={lang}
        setLang={setLang}
        authCopy={authCopy}
        shader={tweaks.shader}
        shaderKind={tweaks.shaderKind}
        mode={mode}
      />

      <TweaksPanel title="Tweaks">
        <TweakSection label={lang === 'en' ? 'Atmosphere' : 'Atmosfera'}>
          <TweakToggle
            label={lang === 'en' ? 'Shader background' : 'Fundo animado'}
            value={!!tweaks.shader}
            onChange={(v) => setTweak('shader', v)} />

          <TweakRadio
            label={lang === 'en' ? 'Effect' : 'Efeito'}
            value={tweaks.shaderKind || 'mesh'}
            options={[
              { value: 'mesh', label: lang === 'en' ? 'Mesh' : 'Mesh' },
              { value: 'rays', label: lang === 'en' ? 'Rays' : 'Raios' }]
            }
            onChange={(v) => setTweak('shaderKind', v)} />

          <TweakRadio
            label={lang === 'en' ? 'Mode' : 'Modo'}
            value={mode}
            options={[
              { value: 'grimoire', label: lang === 'en' ? 'Grimoire' : 'Grimório' },
              { value: 'modern', label: lang === 'en' ? 'Modern' : 'Moderno' }]
            }
            onChange={(v) => setTweak('mode', v)} />

          <TweakRadio
            label={lang === 'en' ? 'Language' : 'Idioma'}
            value={lang}
            options={[
              { value: 'pt', label: 'PT-BR' },
              { value: 'en', label: 'EN' }]
            }
            onChange={(v) => setTweak('lang', v)} />

        </TweakSection>
      </TweaksPanel>

    </>);

}

Object.assign(window, {
  ModalShell, NavMenuPainel,
  FantasyDatePicker, CampoData, AdminEmpty, AdminConsole, App,
  CentralMensagens, CardDataJogoAtual, MesaNoTopo, RolagemLivreFab,
  // A linha do feed e o conversor de evento — expostos para o teste do
  // destaque (log-eventos.test.jsx) montar só eles.
  LOG_CATEGORIAS, categoriaDoLog, LogCard, MensagemEvento, linhaParaMensagem,
  // O detalhe do Mestre e as Configurações (11/11/2026, log-cards.test.jsx).
  detalheDoEvento, ConfiguracoesModal, MODOS_NOTIFICACAO, modoNotificacaoValido,
  // Puras, expostas pro teste da luz por horário (10-shell/luz-do-horario.test.js).
  periodoDaHora, faseDoPeriodo, horaDoJogo, luzDaHora, estiloLuzFundo,
  // Pura, exposta pro teste do clima (10-shell/clima-efeitos.test.js).
  efeitosDoTempo,
  proximaMesaAtiva,
  // Puras, expostas pro teste do log de tempo (10-shell/log-tempo-mesa.test.js).
  feriadosDoDia, refazerFeriadosDoCalendario, rotuloDataJogo, textoEventoData, textoEventoHora, textoEventoLocal, textoEventoTempo,
  // O relógio anda com a batalha (14/11/2026) — 12-batalha chama no encerramento.
  instanteDoRelogio, relogioDepoisDe, textoEventoBatalhaDurou, avancarRelogioDaMesa,
  // Pura, exposta pro teste da corrida de perfil_tipo
  // (10-shell/perfil-persistencia.test.js).
  devePersistirPerfil,
  // A conta que vale e os limites dela (15/11/2026) — Personagens os lê.
  LIMITES_DA_CONTA, contaEfetivaDoPerfil, avisoLimitePersonagens,
});
/* ══ A LÂMINA DOS TRILHOS (04/11/2026) ════════════════════════════════════════
   Pedido do usuário: "Crie uma animação no trilho ao passar o mouse entre um
   menu e outro, remova a borda amarela do botão ativo, crie um efeito novo."

   Cada trilho (o da ficha, o das páginas — Livro, Mesa, Ambientação, Diário —,
   o do Estoque, as abas do Mestre) ganha UMA lâmina: a pílula de luz que
   desliza de um botão a outro sob o ponteiro (e sob o foco do teclado) e
   volta a pousar no botão da página aberta quando ele sai. A página aberta
   não tem mais aro de ouro: quem a marca é a lâmina pousada nela, com a brasa
   de ouro que nasce da base (index.css, "A LÂMINA DOS TRILHOS").

   A lâmina é o ::before do próprio trilho, posicionado por variáveis CSS.
   Nada é inserido no DOM: os trilhos são do React, e um nó estrangeiro entre
   os filhos dele é convite a erro de reconciliação. A marca de que a lâmina
   está ligada é `data-lamina` (atributo que o React não conhece, e por isso
   não apaga), e não uma classe — o React reescreve o className inteiro.

   Uma instalação só, por delegação no document: os trilhos nascem e morrem a
   cada página, e escutar cada um seria reescutar a cada troca. O pouso no
   botão ativo acompanha a navegação por um MutationObserver com um quadro de
   animação de folga — várias mutações num mesmo quadro viram uma conta só. */
/* O MAPA E A BUSCA TAMBÉM (15/11/2026, usuário: "O trilho do mapa ainda não
   está com o mesmo efeito de brilho, adicione o efeito de brilho na barra de
   busca"). `.mp-grupo` são as pílulas sobre o mapa (ferramentas e zoom); a
   busca acende como um botão do trilho quando o ponteiro ou o foco está nela. */
/* EM TODOS OS TRILHOS (15/11/2026, usuário: "Eu quero o efeito de brilho em
   todos os trilhos do sistema, inclusive na página 'configurações'"): o
   rodapé da data (.cdj-trilho) e as pílulas de escolha (.estoque-sim-nao —
   Configurações, Contas, a loja Aberta Sim/Não). Os botões redondos do
   trilho da ficha (.at-fab, .amg-fab, .rl-fab) e as abas dela também. */
/* O MENU LATERAL E O ASSISTENTE (15/11/2026, usuário: "Eu quero o estilo de
   brilho no botão, no menu lateral esquerdo. Vamos começar a padronizar o
   sistema [...] Inclusive o botão de buscar ctrl + k. Os botões de navegação
   em 'editar personagem'"). O menu (.mc-nav) é um trilho em pé: a lâmina
   desce de um item a outro e pousa na página aberta (.is-active). O Buscar
   (.mc-navbusca) é trilho e botão ao mesmo tempo — acende sob o ponteiro.
   As fases do assistente (.wiz-fases) pousam na fase atual (.is-ativa).
   O seletor de mesa (.mc-ident) e a conta (.mc-user), como o Buscar: trilho
   e botão ao mesmo tempo (15/11/2026, usuário: "Use o mesmo estilo de botão
   com brilho no seletor de aventura, no botão da conta inferior esquerdo"). */
// A busca do Ctrl + K (.busca-livro-lista, 17/11/2026, usuário: "Adicione o efeito de brilho no menu ctrl + k"):
// a lista é um trilho em pé — a lâmina desce de linha em linha e pousa na escolhida (.is-ativa), pelo
// ponteiro ou pelas setas.
// A paginação também (.best-pag, 16/11/2026: "Aplique o efeito de brilho nos botões de navegação das páginas").
// O quadro do calendário dos campos de data (.cal-pop, 16/11/2026, usuário: "O modal que abre da lista suspensa
// continua fora do padrão, veja o seletor de mesa"): o topo, a grade dos dias, a dos meses e o rodapé são trilhos.
// As listas dos campos nas janelas (.select-pill-drop, 16/11/2026, usuário: "Arrume o estilo nos modais, veja
// editar mesa"): o mesmo menu solto do seletor de mesa, com a lâmina pousando na opção escolhida.
// As listas suspensas do trilho do rodapé (16/11/2026, usuário: "A lista suspensa no trilho inferior está fora do
// padrão"): clima, hora e local são menus soltos — a lâmina desliza entre as opções e pousa na escolhida (.is-ativa).
// A janela Dar item (16/11/2026, usuário: "Coloque os efeitos de brilho, padrão"): o topo (busca e o −/+ da
// quantidade) e a lista, um trilho em pé — a lâmina desce de linha em linha e pousa no item escolhido (.is-on).
const TRILHO_SELETOR = '.mc-acoes-ficha, .cartoes-barra .best-header-acoes, .fp-abas-trilho, .mp-grupo, .cdj-trilho, .mc-nav, .mc-navbusca, .wiz-fases, .mc-ident, .mc-user, .best-pag, .mc-ident-menu, .mc-usermenu, .trilho-solto, .batalha-zoom, .dar-item-topo, .dar-item-lista, .cdj-tempo-lista, .cdj-hora-lista, .cdj-local-lista, .select-pill-drop, .cal-topo, .cal-grade, .cal-meses, .cal-rodape, .estudar-abas, .venda-moeda, .cal-nav-mes, .cal-nav-ano, .cal-grid, .cal-meses-grade, .cal-legenda, .form-abas, .busca-livro-lista';
// O "+" também (15/11/2026, usuário: "O botão de '+' nos trilhos também precisam entrar no padrão com brilho, cor, etc.").
const TRILHO_BOTOES = ['.mc-acao', '.best-search', '.best-botao-novo', '.cdj-bar', '.at-fab', '.amg-fab', '.rl-fab', '.fp-aba-trilho', '.mc-navitem', '.mc-navbusca', '.wiz-fase', '.mc-ident', '.mc-user', '.best-page-btn', '.mc-menu-item', '.mc-usermenu [role="menuitem"]', '.batalha-zoom-btn', '.dar-item-linha', '.dar-item-qtd .fp-step-btn', '.cdj-tempo-opcao', '.cdj-hora-opcao', '.select-pill-drop li', '.cal-titulo', '.cal-seta', '.cal-dia', '.cal-mes', '.cal-acao', '.nb-pagina-op', '.venda-moeda .fp-step-btn', '.cal-nav-seta', '.cal-nav-titulo', '.cal-nav-hoje', '.cal-meses-casa', '.cal-legenda-row', '.busca-livro-linha'];
const TRILHO_BOTAO = TRILHO_BOTOES.join(', ');
// O marcado de cada família: .is-ativo nos trilhos, .is-on nas pílulas de escolha, .is-active no menu, .is-ativa nas fases.
// .is-atual: a mesa escolhida no menu da mesa (16/11/2026: 'Os botões internos de selecionar aventura também terão brilho, assim como os botões no menu da conta').
// .active: a opção escolhida das listas dos campos (SelectPill), 16/11/2026 — "veja o seletor de mesa".
// .is-escolhido: o dia e o mês escolhidos no quadro do calendário (16/11/2026).
// .is-focado / .is-visto: o dia e o mês escolhidos na janela do calendário (17/11/2026).
const TRILHO_MARCAS = ['is-ativo', 'is-on', 'is-active', 'is-ativa', 'is-atual', 'active', 'is-escolhido', 'is-focado', 'is-visto'];
const TRILHO_ATIVO = TRILHO_BOTOES.flatMap((b) => TRILHO_MARCAS.map((m) => b + '.' + m)).join(', ');
const _laminaEhAtivo = (b) => TRILHO_MARCAS.some((m) => b.classList.contains(m));
function _laminaPousar(trilho, alvo, modo) {
  if (!trilho) return;
  const st = trilho.style;
  if (!alvo || !alvo.isConnected || alvo.offsetParent === null) {
    st.setProperty('--lamina-o', '0');
    trilho.removeAttribute('data-lamina-modo');
    return;
  }
  const tr = trilho.getBoundingClientRect();
  const r = alvo.getBoundingClientRect();
  const primeira = !trilho.hasAttribute('data-lamina');
  trilho.setAttribute('data-lamina', '');
  // A primeira vez pousa sem deslizar: a lâmina não "chega voando" do canto.
  if (primeira) trilho.setAttribute('data-lamina-parada', '');
  // + a rolagem do próprio trilho: o ::before mora no conteúdo que rola (o menu
  // lateral rola em pé; o trilho do Estoque, de lado).
  st.setProperty('--lamina-x', (r.left - tr.left - trilho.clientLeft + trilho.scrollLeft) + 'px');
  st.setProperty('--lamina-y', (r.top - tr.top - trilho.clientTop + trilho.scrollTop) + 'px');
  st.setProperty('--lamina-w', r.width + 'px');
  st.setProperty('--lamina-h', r.height + 'px');
  st.setProperty('--lamina-o', '1');
  trilho.setAttribute('data-lamina-modo', modo);
  if (primeira) requestAnimationFrame(() => trilho.removeAttribute('data-lamina-parada'));
}
function _laminaAtivoDe(trilho) {
  // O ativo DESTE trilho, não o de um trilho aninhado (o da página dentro do da ficha).
  return [...trilho.querySelectorAll(TRILHO_ATIVO)]
    .find((b) => b.closest(TRILHO_SELETOR) === trilho) || null;
}
function _laminaRepousar(trilho) {
  const ativo = _laminaAtivoDe(trilho);
  _laminaPousar(trilho, ativo, 'ativo');
}
function instalarLaminaDosTrilhos() {
  if (typeof document === 'undefined' || typeof window === 'undefined' || window.__laminaDosTrilhos) return;
  window.__laminaDosTrilhos = true;
  const botaoNoTrilho = (alvo) => {
    const b = alvo && alvo.closest ? alvo.closest(TRILHO_BOTAO) : null;
    // O selo de pontos (Técnicas, Magias) tem a pele de botão, mas é só leitura.
    // .is-inativo: o item do menu sem mesa e a Loja vazia — esmaecidos, não acendem.
    if (!b || b.disabled || b.getAttribute('aria-disabled') === 'true' || b.classList.contains('pc-pontos') || b.classList.contains('is-inativo') || (b.matches('.select-pill-drop li') && b.classList.contains('disabled'))) return null;
    const trilho = b.closest(TRILHO_SELETOR);
    return trilho ? { b, trilho } : null;
  };
  const sobre = (e) => {
    const x = botaoNoTrilho(e.target);
    if (!x) return;
    _laminaPousar(x.trilho, x.b, _laminaEhAtivo(x.b) ? 'ativo' : 'passagem');
  };
  const saiu = (e) => {
    const trilho = e.target && e.target.closest ? e.target.closest(TRILHO_SELETOR) : null;
    if (!trilho) return;
    /* Ainda no trilho: noutro botão dele, ou no vão entre os botões. Fora disso
       — as casas vazias antes do dia 1 do calendário, por exemplo — a luz volta
       ao lugar dela (17/11/2026, usuário: "ao selecionar um outro mês e passar
       o mouse, o brilho fica preso no meio dos dias"). */
    const rt = e.relatedTarget;
    if (rt && trilho.contains(rt)) {
      const noBotao = botaoNoTrilho(rt);
      if (rt === trilho || (noBotao && noBotao.trilho === trilho)) return;
    }
    // O ponteiro saiu, mas o foco ficou (quem digita na busca): a luz fica nele.
    if (e.type === 'pointerout') {
      /* Só o foco de teclado ou de digitação (:focus-visible) segura a luz
         (17/11/2026): o dia clicado no calendário guardava o foco do clique, e a
         luz ficava nele depois de desmarcado, como se seguisse escolhido. */
      const ae = document.activeElement;
      const visivel = !!(ae && ae.matches && (() => { try { return ae.matches(':focus-visible'); } catch (_) { return true; } })());
      const f = visivel ? botaoNoTrilho(ae) : null;
      if (f && f.trilho === trilho) { _laminaPousar(trilho, f.b, _laminaEhAtivo(f.b) ? 'ativo' : 'passagem'); return; }
    }
    _laminaRepousar(trilho);
  };
  document.addEventListener('pointerover', sobre, true);
  document.addEventListener('focusin', sobre, true);
  document.addEventListener('pointerout', saiu, true);
  document.addEventListener('focusout', saiu, true);
  // A navegação muda o ativo (e os trilhos nascem e morrem): repousa todos.
  let pedido = 0;
  const repousarTodos = () => {
    pedido = 0;
    document.querySelectorAll(TRILHO_SELETOR).forEach((t) => {
      /* Na busca do Ctrl + K a linha escolhida (.is-ativa) já segue o ponteiro e as setas:
         a luz vai sempre com ela, mesmo com o ponteiro parado sobre a lista. */
      if (!t.matches('.busca-livro-lista') && (t.matches(':hover') || t.contains(document.activeElement))) return;   // quem está sob o ponteiro manda
      _laminaRepousar(t);
    });
  };
  const agendar = () => { if (!pedido) pedido = (typeof requestAnimationFrame === "function" ? requestAnimationFrame : (f) => setTimeout(f, 16))(repousarTodos); };
  if (typeof MutationObserver === 'function') {
    new MutationObserver(agendar).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  }
  window.addEventListener('resize', agendar);
  /* Janela que abre animando (ms-rise: sobe e cresce) mede o trilho no meio
     do caminho, e a lâmina pousava torta ou sumia (16/11/2026). Ao fim de cada
     animação ou transição, repousa de novo. */
  document.addEventListener('animationend', agendar, true);
  agendar();
}
instalarLaminaDosTrilhos();
