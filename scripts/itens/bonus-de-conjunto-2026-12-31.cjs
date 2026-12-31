/* bonus-de-conjunto-2026-12-31.cjs
   Usuário, 31/12/2026: "Todas as armaduras completas vão conceder um tipo de
   bônus, dos mais simples aos melhores." e, logo depois: "O bônus deve ser
   mostrado em 'Características', não na descrição."

   A regra mora em 01-core/inventario-helpers.jsx e a janela do item a mostra
   nas Características (numerosDoItem, 09-bestiario). Este script TIRA o bônus
   das descrições: a frase "Com todas vestidas, idênticas e inteiras: …" do kit
   e a "Com o conjunto completo e inteiro no corpo: …" de cada peça.

   node scripts/itens/bonus-de-conjunto-2026-12-31.cjs [--ver] [--aplicar] */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { createClient } = require('@supabase/supabase-js');
const raiz = path.join(__dirname, '..', '..');
const env = Object.fromEntries(fs.readFileSync(path.join(raiz, '.env.local'), 'utf8').split(/\r?\n/)
  .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^["']|["']$/g, '')]));
const sb = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

const FRASE_KIT = / ?Com todas vestidas, idênticas e inteiras: [^.]*\./;
const FRASE_PECA = / ?Com o conjunto completo e inteiro no corpo: [^.]*\./;

(async () => {
  let itens = [], de = 0;
  for (;;) { const { data, error } = await sb.from('itens').select('slug, nome, descricao, conjunto, slot_equip, tipo_armadura').eq('grupo', 'Armaduras').not('conjunto', 'is', null).range(de, de + 999); if (error) throw error; itens = itens.concat(data); if (data.length < 1000) break; de += 1000; }
  const mudancas = [], avisos = [];
  void vm;
  itens.forEach((i) => {
    const nova = String(i.descricao || '').replace(i.slot_equip ? FRASE_PECA : FRASE_KIT, '').replace(/\s{2,}/g, ' ').trim();
    if (nova !== i.descricao) mudancas.push({ slug: i.slug, descricao: nova });
  });
  console.log('descrições a mudar:', mudancas.length, '| avisos:', avisos.join('; ') || 'nenhum');
  if (process.argv.includes('--ver')) mudancas.filter((m) => /^(conjunto_(leve|media|pesada)_(verrogar|blur|elemental)|galea_livre|manopla_blator|guante_dragao|luva_elemental)$/.test(m.slug)).forEach((m) => console.log(' ~', m.slug, '|', m.descricao.slice(-240)));
  if (!process.argv.includes('--aplicar')) { console.log('a seco — nada gravado'); return; }
  const copia = path.join(raiz, 'backups', 'itens-descricoes-com-bonus-2026-12-31.json');
  if (!fs.existsSync(copia)) fs.writeFileSync(copia, JSON.stringify(itens.map(({ slug, descricao }) => ({ slug, descricao }))));
  for (let k = 0; k < mudancas.length; k += 20) {
    const r = await Promise.all(mudancas.slice(k, k + 20).map((m) => sb.from('itens').update({ descricao: m.descricao }).eq('slug', m.slug)));
    const erro = r.find((x) => x.error); if (erro) throw erro.error;
  }
  console.log('gravado; cópia em', copia);
})().catch((e) => { console.error('ERRO', e.message || e); process.exitCode = 1; });
