/* ============================================================
   api/qrng-reabastecer.js — enche a reserva de números QUÂNTICOS
   ============================================================
   29/11/2026, usuário: "Vamos seguir com o projeto do dado." Os dados do
   Menestrel saem do ANU Quantum Numbers (gerador quântico da Universidade
   Nacional da Austrália).

   O plano gratuito da ANU dá 100 pedidos por mês (1 por segundo), cada um com
   até 1024 números. Por isso ninguém pede à ANU por rolagem: esta função traz
   um lote de 1024 bytes (0–255) e o guarda na tabela dados_quanticos; o
   navegador tira deles pela RPC pegar_numeros_quanticos.

   Só pede à ANU quando a reserva está BAIXA (< LIMIAR): chamar à toa não gasta
   a cota. A chave da ANU e a chave de serviço do Supabase moram nas variáveis
   da Vercel (QRNG_API_KEY, SUPABASE_SERVICE_ROLE_KEY, VITE_SUPABASE_URL) —
   nunca no código nem no navegador.
   ============================================================ */
const LIMIAR = 300;
const LOTE = 1024;

export default async function handler(req, res) {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const servico = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const chaveAnu = process.env.QRNG_API_KEY;
  if (!url || !servico || !chaveAnu) {
    res.status(500).json({ ok: false, motivo: 'sem_configuracao' });
    return;
  }
  const cabecalhos = { apikey: servico, Authorization: 'Bearer ' + servico };
  try {
    // Quanto sobra? (count exato no cabeçalho Content-Range)
    const contagem = await fetch(`${url}/rest/v1/dados_quanticos?select=id`, {
      method: 'HEAD', headers: { ...cabecalhos, Prefer: 'count=exact' },
    });
    const faixa = contagem.headers.get('content-range') || '';
    const restam = Number(faixa.split('/')[1]) || 0;
    if (restam >= LIMIAR) {
      res.status(200).json({ ok: true, restam, buscou: 0 });
      return;
    }
    const anu = await fetch(`https://api.quantumnumbers.anu.edu.au?length=${LOTE}&type=uint8`, {
      headers: { 'x-api-key': chaveAnu },
    });
    const corpo = await anu.json().catch(() => null);
    if (!anu.ok || !corpo || !corpo.success || !Array.isArray(corpo.data)) {
      res.status(502).json({ ok: false, motivo: 'anu_falhou', status: anu.status });
      return;
    }
    const linhas = corpo.data
      .filter((v) => Number.isInteger(v) && v >= 0 && v <= 255)
      .map((valor) => ({ valor }));
    const grava = await fetch(`${url}/rest/v1/dados_quanticos`, {
      method: 'POST',
      headers: { ...cabecalhos, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(linhas),
    });
    if (!grava.ok) {
      res.status(502).json({ ok: false, motivo: 'gravar_falhou', status: grava.status });
      return;
    }
    res.status(200).json({ ok: true, restam: restam + linhas.length, buscou: linhas.length });
  } catch (e) {
    res.status(500).json({ ok: false, motivo: 'erro', detalhe: String(e && e.message || e) });
  }
}
