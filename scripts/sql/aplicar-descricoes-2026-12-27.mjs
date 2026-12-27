/* Aplica scripts/sql/descricoes-armas-criaturas-2026-12-27.sql pela API (a máquina
   não tem conexão direta com o Postgres). Lê os UPDATE do próprio arquivo. */
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
const env = Object.fromEntries(readFileSync('.env.local', 'utf8').split(/\r?\n/)
  .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^["']|["']$/g, '')]));
const sb = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const src = readFileSync('scripts/sql/descricoes-armas-criaturas-2026-12-27.sql', 'utf8');
const re = /update (itens|criaturas) set descricao=\$t\$([\s\S]*?)\$t\$ where (?:grupo='Armas' and )?nome=\$t\$([\s\S]*?)\$t\$/g;
let m, ok = 0; const falhas = [];
while ((m = re.exec(src))) {
  const [, tab, desc, nome] = m;
  let q = sb.from(tab).update({ descricao: desc }).eq('nome', nome);
  if (tab === 'itens') q = q.eq('grupo', 'Armas');
  const { data, error } = await q.select('id');
  if (error || !data || data.length !== 1) falhas.push(`${tab}/${nome}: ${error ? error.message : (data ? data.length : 0) + ' linhas'}`); else ok++;
}
console.log('ok', ok, 'falhas', falhas);
