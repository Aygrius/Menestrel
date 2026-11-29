/* ============================================================
   dado-quantico.jsx — os dados do Menestrel, de um gerador QUÂNTICO
   ============================================================
   29/11/2026, usuário: "Vamos seguir com o projeto do dado." Os números vêm
   do ANU Quantum Numbers (Universidade Nacional da Austrália): a função da
   Vercel (api/qrng-reabastecer.js) enche a reserva do banco (dados_quanticos)
   e este módulo tira um lote dela (RPC pegar_numeros_quanticos) e o guarda
   num estoque local.

   rolarFaces(n) é SÍNCRONO, como o Math.random que substitui: o dado da tela
   não espera a rede. Tira bytes do estoque com rejeição (descarta o byte que
   cairia na sobra de 256 ÷ n, para nenhuma face sair mais que outra). Sem
   estoque — reserva vazia, ANU fora do ar, sem login, ou nos testes —, usa o
   gerador criptográfico do navegador (crypto.getRandomValues), que já é
   justo; e, sem ele, o Math.random.

   origemDoUltimoDado() diz de onde veio a última face: 'quantico',
   'cripto' ou 'pseudo' — para quem quiser mostrar.
   ============================================================ */
(function () {
  const ESTOQUE_MIN = 24;   // abaixo disso, busca mais na reserva
  const LOTE = 128;         // quantos bytes pede por vez (a RPC limita a 256)
  const RESERVA_BAIXA = 300; // a reserva do banco abaixo disso pede reabastecimento

  const estoque = [];
  let buscando = false;
  let ultimaOrigem = 'pseudo';
  let reabastecendo = false;

  function reabastecerReserva() {
    if (reabastecendo || typeof fetch !== 'function') return;
    reabastecendo = true;
    fetch('/api/qrng-reabastecer', { method: 'POST' })
      .catch(() => null)
      .finally(() => { setTimeout(() => { reabastecendo = false; }, 60000); });
  }

  // Nos testes (vitest) não há reserva nem rede: o dado vai direto ao cripto.
  const EM_TESTE = typeof process !== 'undefined' && !!(process.env && process.env.VITEST);
  function buscarEstoque() {
    if (EM_TESTE) return;
    const sb = (typeof window !== 'undefined' && window.supabaseClient) || null;
    if (buscando || !sb || typeof sb.rpc !== 'function') return;
    buscando = true;
    let pedido;
    // O stub dos testes (e uma falha de rede síncrona) lança: sem estoque, o dado segue.
    try { pedido = sb.rpc('pegar_numeros_quanticos', { p_qtd: LOTE }); }
    catch (_) { buscando = false; return; }
    Promise.resolve(pedido)
      .then((r) => {
        const d = r && r.data;
        if (d && d.ok && Array.isArray(d.valores)) {
          d.valores.forEach((v) => { if (Number.isInteger(v) && v >= 0 && v <= 255) estoque.push(v); });
          if ((Number(d.restam) || 0) < RESERVA_BAIXA) reabastecerReserva();
        }
      })
      .catch(() => null)
      .finally(() => { buscando = false; });
  }

  function byteCripto() {
    const c = typeof crypto !== 'undefined' && crypto && typeof crypto.getRandomValues === 'function' ? crypto : null;
    if (!c) return null;
    const a = new Uint8Array(1);
    c.getRandomValues(a);
    return a[0];
  }

  // Uma face de 1 a n, sem viés (rejeição da sobra de 256 ÷ n).
  function rolarFaces(n) {
    const faces = Math.max(1, Math.floor(Number(n) || 0));
    if (faces > 256) return 1 + Math.floor(Math.random() * faces);
    const teto = 256 - (256 % faces);
    for (let tentativas = 0; tentativas < 16 && estoque.length; tentativas++) {
      const b = estoque.shift();
      if (b < teto) {
        if (estoque.length < ESTOQUE_MIN) buscarEstoque();
        ultimaOrigem = 'quantico';
        return 1 + (b % faces);
      }
    }
    if (estoque.length < ESTOQUE_MIN) buscarEstoque();
    for (let tentativas = 0; tentativas < 16; tentativas++) {
      const b = byteCripto();
      if (b == null) break;
      if (b < teto) { ultimaOrigem = 'cripto'; return 1 + (b % faces); }
    }
    ultimaOrigem = 'pseudo';
    return 1 + Math.floor(Math.random() * faces);
  }

  // O estoque começa a encher logo que há sessão (o supabaseClient chega pelo window).
  if (typeof window !== 'undefined') setTimeout(buscarEstoque, 1500);

  Object.assign(window, {
    rolarFaces,
    rolarD20: () => rolarFaces(20),
    rolarD10Quantico: () => rolarFaces(10),
    origemDoUltimoDado: () => ultimaOrigem,
    estoqueQuantico: () => estoque.length,
  });
})();
