/* bonus-de-conjunto-2026-12-31.cjs
   Usuário, 31/12/2026: "Todas as armaduras completas vão conceder um tipo de
   bônus, dos mais simples aos melhores. Para incentivar o jogador a usar todas
   as peças." A regra mora em 01-core/inventario-helpers.jsx
   (BONUS_CONJUNTO, BONUS_CONJUNTO_MAGICO, BONUS_CONJUNTO_DO_NOME); este script
   só escreve o bônus nas descrições: a do kit e a de cada peça. De passagem
   acerta a defesa que a descrição do kit ainda dizia de antes de 07/11/2026.

   node scripts/itens/bonus-de-conjunto-2026-12-31.cjs [--ver] [--aplicar] */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { createClient } = require('@supabase/supabase-js');
const raiz = path.join(__dirname, '..', '..');
const env = Object.fromEntries(fs.readFileSync(path.join(raiz, '.env.local'), 'utf8').split(/\r?\n/)
  .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^["']|["']$/g, '')]));
const sb = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

// As tabelas vêm da fonte, para o texto não divergir da regra.
const fonte = fs.readFileSync(path.join(raiz, 'src/01-core/inventario-helpers.jsx'), 'utf8');
const tabela = (nome) => vm.runInNewContext('(' + fonte.match(new RegExp('const ' + nome + ' = (\\{[\\s\\S]*?\\r?\\n\\});'))[1] + ')');
const CLASSE = tabela('BONUS_CONJUNTO'), MAGICO = tabela('BONUS_CONJUNTO_MAGICO'), NOME = tabela('BONUS_CONJUNTO_DO_NOME');
const pocos = (c) => MAGICO[c] || NOME[c] || NOME[c.replace(/^(leve|media|pesada)-/, '')] || null;
const ROTULO = { ka: 'Karma', eh: 'Energia Heroica', ef: 'Energia Física', vb: 'Velocidade' };
const dito = (p) => Object.entries(p).map(([k, v]) => '+' + v + ' de ' + ROTULO[k]);
const lista = (xs) => (xs.length > 1 ? xs.slice(0, -1).join(', ') + ' e ' + xs[xs.length - 1] : xs[0]);
const FRASE_KIT = /Com todas vestidas, idênticas e inteiras: [^.]*\./;
const FRASE_PECA = / ?Com o conjunto completo e inteiro no corpo: [^.]*\./;

(async () => {
  let itens = [], de = 0;
  for (;;) { const { data, error } = await sb.from('itens').select('slug, nome, descricao, conjunto, slot_equip, tipo_armadura').eq('grupo', 'Armaduras').not('conjunto', 'is', null).range(de, de + 999); if (error) throw error; itens = itens.concat(data); if (data.length < 1000) break; de += 1000; }
  const mudancas = [], avisos = [];
  itens.forEach((i) => {
    const p = pocos(i.conjunto), b = CLASSE[i.tipo_armadura];
    if (!p || !b) return;
    let nova;
    if (!i.slot_equip) {
      if (!FRASE_KIT.test(i.descricao || '')) { avisos.push('kit sem a frase: ' + i.slug); return; }
      const partes = ['+' + b.abs + ' de Absorção'].concat(b.def ? ['+' + b.def + ' de Defesa'] : [], dito(p));
      nova = i.descricao.replace(FRASE_KIT, 'Com todas vestidas, idênticas e inteiras: ' + lista(partes) + '.');
    } else {
      const frase = 'Com o conjunto completo e inteiro no corpo: ' + lista(dito(p)) + '.';
      nova = FRASE_PECA.test(i.descricao || '') ? i.descricao.replace(FRASE_PECA, ' ' + frase).trim() : (String(i.descricao || '').trim() + ' ' + frase).trim();
    }
    if (nova !== i.descricao) mudancas.push({ slug: i.slug, descricao: nova });
  });
  console.log('descrições a mudar:', mudancas.length, '| avisos:', avisos.join('; ') || 'nenhum');
  if (process.argv.includes('--ver')) mudancas.filter((m) => /^(conjunto_(leve|media|pesada)_(verrogar|blur|elemental)|galea_livre|manopla_blator|guante_dragao|luva_elemental)$/.test(m.slug)).forEach((m) => console.log(' ~', m.slug, '|', m.descricao.slice(-240)));
  if (!process.argv.includes('--aplicar')) { console.log('a seco — nada gravado'); return; }
  const copia = path.join(raiz, 'backups', 'itens-descricoes-antes-bonus-de-conjunto-2026-12-31.json');
  if (!fs.existsSync(copia)) fs.writeFileSync(copia, JSON.stringify(itens.map(({ slug, descricao }) => ({ slug, descricao }))));
  for (let k = 0; k < mudancas.length; k += 20) {
    const r = await Promise.all(mudancas.slice(k, k + 20).map((m) => sb.from('itens').update({ descricao: m.descricao }).eq('slug', m.slug)));
    const erro = r.find((x) => x.error); if (erro) throw erro.error;
  }
  console.log('gravado; cópia em', copia);
})().catch((e) => { console.error('ERRO', e.message || e); process.exitCode = 1; });
