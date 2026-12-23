/* novo-padrao.jsx — "Nova ambientação" e "Novo compêndio" (02/12/2026).
   Depende de: React (global), window.SelectPill (01-core) e window.useEhAdmin
   (09-bestiario), lidos na hora do render. */
/* ── "NOVA AMBIENTAÇÃO" E "NOVO COMPÊNDIO" (02/12/2026) ─────────────────────
   Usuário: 'Adicione um botão "Nova ambientação" na lista suspensa
   "ambientação" e remova o botão "+" no buscar. Então nesse novo modal
   padronizado, teremos um campo para selecionar o tipo de ambientação. Faça o
   mesmo em compêndio.'

   Cada tipo continua com o editor dele (o lore, a entidade, o grupo, o
   catálogo); o que é comum mora aqui:
     · TIPOS_DE_NOVO — os tipos de cada grupo, na ordem da lista do menu;
     · pedirNovo(secao) — o pedido de criação: a página daquele tipo abre o
       editor vazio. Vai por evento e por carimbo (window.__novoPedido),
       porque a página pode ainda nem ter montado quando o menu pede;
     · useNovoPedido(secao, abrir) — a página ouve o pedido dela;
     · SeletorTipoNovo — o campo "Tipo" no topo do editor de criação. Trocar
       fecha este editor, leva à página do outro tipo e pede o editor dele. */
const TIPOS_DE_NOVO = {
  ambientacao: [
    { secao: 'lugares',   pt: 'Reino',    en: 'Kingdom' },
    { secao: 'cidades',   pt: 'Cidade',   en: 'City' },
    { secao: 'locais',    pt: 'Local',    en: 'Place' },
    { secao: 'npcs',      pt: 'Pessoa',   en: 'Person' },
    { secao: 'memorias',  pt: 'Memória',  en: 'Memory', soJogador: true },
    { secao: 'entidades', pt: 'Entidade', en: 'Entity', soAdmin: true },
    { secao: 'grupos',    pt: 'Grupo',    en: 'Group',  soAdmin: true },
  ],
  compendio: [
    { secao: 'criaturas',   pt: 'Criatura',   en: 'Creature',  soAdmin: true },
    { secao: 'itens',       pt: 'Item',       en: 'Item',      soAdmin: true },
    { secao: 'magias',      pt: 'Magia',      en: 'Spell',     soAdmin: true },
    { secao: 'tecnicas',    pt: 'Técnica',    en: 'Technique', soAdmin: true },
    { secao: 'habilidades', pt: 'Habilidade', en: 'Skill',     soAdmin: true },
  ],
};
// O grupo (ambientacao/compendio) de uma seção, ou null.
function grupoDoNovo(secao) {
  return Object.keys(TIPOS_DE_NOVO).find((g) => TIPOS_DE_NOVO[g].some((t) => t.secao === secao)) || null;
}
// Os tipos que QUEM OLHA pode criar no grupo (Mestre × Jogador, admin).
function tiposDeNovo(grupo, { jogador = false, admin = false } = {}) {
  return (TIPOS_DE_NOVO[grupo] || []).filter((t) => (!t.soAdmin || admin) && (!t.soJogador || jogador)
    && !(jogador && (t.secao === 'entidades' || t.secao === 'grupos')));
}
function pedirNovo(secao) {
  if (typeof window === 'undefined') return;
  window.__novoPedido = { secao, ts: Date.now() };
  window.dispatchEvent(new CustomEvent('menestrel:novo', { detail: { secao } }));
}
function useNovoPedido(secao, abrir, ativo = true) {
  const abrirRef = React.useRef(abrir);
  abrirRef.current = abrir;
  React.useEffect(() => {
    if (!ativo || !secao) return undefined;
    const atender = () => { window.__novoPedido = null; if (abrirRef.current) abrirRef.current(); };
    const p = window.__novoPedido;
    if (p && p.secao === secao && Date.now() - p.ts < 5000) atender();
    const ouvir = (e) => { if (e.detail && e.detail.secao === secao) atender(); };
    window.addEventListener('menestrel:novo', ouvir);
    return () => window.removeEventListener('menestrel:novo', ouvir);
  }, [secao, ativo]);
}
/* O campo Tipo do editor de criação. `onTrocar` fecha o editor atual; a ida à
   outra página é da barra (window.__irParaSecao, posto pelo shell). */
function SeletorTipoNovo({ secao, lang, onTrocar, jogador = false }) {
  const en = lang === 'en';
  const admin = typeof window !== 'undefined' && typeof window.useEhAdmin === 'function' ? window.useEhAdmin() : false;
  const grupo = grupoDoNovo(secao);
  const Pill = (typeof window !== 'undefined' && window.SelectPill) || null;
  if (!grupo || !Pill) return null;
  const tipos = tiposDeNovo(grupo, { jogador, admin });
  if (tipos.length < 2) return null;
  return (
    <div className="novo-tipo-campo">
      {/* O rótulo é o grupo, não "Tipo": a magia e o item já têm um campo Tipo. */}
      <Pill label={grupo === 'compendio' ? (en ? 'Compendium' : 'Compêndio') : (en ? 'Setting' : 'Ambientação')} value={secao}
        options={tipos.map((t) => ({ value: t.secao, label: en ? t.en : t.pt }))}
        onChange={(nova) => {
          if (!nova || nova === secao) return;
          if (onTrocar) onTrocar();
          if (typeof window.__irParaSecao === 'function') window.__irParaSecao(nova);
          pedirNovo(nova);
        }} />
    </div>
  );
}
/* A ENTRADA PEDIDA PELO CTRL+K (23/12/2026): a lista do mundo monta fora da
   vista (.livro-flutuante, no shell) e abre a janela da entrada, ou o editor
   vazio. pedido = { chave, novo, token }; `pronto` = os dados chegaram;
   `podeNovo` pode virar verdade depois (a conta de admin é lida do banco).
   `abrir` devolve false quando a entrada não está mais lá. Fora da vista, o
   erro da lista não tem onde aparecer: vai para o aviso da tela. */
function usePedidoDaBusca(pedido, { pronto, abrir, novo, podeNovo = true, erro = null, lang = 'pt' }) {
  const visto = React.useRef(null);
  const avisar = (t) => { if (window.avisarNaTela) window.avisarNaTela(t); };
  React.useEffect(() => {
    if (!pedido || !pronto || visto.current === pedido.token) return;
    if (pedido.novo) { if (!podeNovo) return; visto.current = pedido.token; novo(); return; }
    visto.current = pedido.token;
    if (pedido.chave != null && abrir(pedido.chave) === false) {
      avisar(lang === 'en' ? 'This entry is no longer available.' : 'Esta entrada não está mais disponível.');
    }
  }, [pedido, pronto, podeNovo]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (pedido && erro) avisar(erro); }, [pedido, erro]);   // eslint-disable-line react-hooks/exhaustive-deps
}
Object.assign(window, { usePedidoDaBusca, TIPOS_DE_NOVO, grupoDoNovo, tiposDeNovo, pedirNovo, useNovoPedido, SeletorTipoNovo });

/* ── ABRIR UM ITEM PELA LISTA DO MENU (02/12/2026) ─────────────────────────
   Usuário: 'O menu "Mesa" se chamará "Capítulos", e teremos um menu
   "Batalhas" [...] eles serão lista suspensa'. A lista do menu traz os
   capítulos e as batalhas da mesa; escolher um pede à página que o abra. O
   mesmo molde do pedido de criação: evento + carimbo. `abrir(id)` devolve
   false quando ainda não pode (a lista de batalhas não chegou): o pedido fica
   guardado e é atendido quando `pronto` mudar. */
function pedirAbrir(secao, id) {
  if (typeof window === 'undefined') return;
  window.__abrirPedido = { secao, id, ts: Date.now() };
  window.dispatchEvent(new CustomEvent('menestrel:abrir', { detail: { secao, id } }));
}
function useAbrirPedido(secao, abrir, pronto = true) {
  const abrirRef = React.useRef(abrir);
  abrirRef.current = abrir;
  React.useEffect(() => {
    if (!secao || !pronto) return undefined;
    const atender = (id) => {
      const ok = abrirRef.current ? abrirRef.current(id) : false;
      if (ok !== false) window.__abrirPedido = null;
    };
    const p = window.__abrirPedido;
    if (p && p.secao === secao && Date.now() - p.ts < 8000) atender(p.id);
    const ouvir = (e) => { if (e.detail && e.detail.secao === secao) atender(e.detail.id); };
    window.addEventListener('menestrel:abrir', ouvir);
    return () => window.removeEventListener('menestrel:abrir', ouvir);
  }, [secao, pronto]);
}
Object.assign(window, { pedirAbrir, useAbrirPedido });
