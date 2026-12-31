/* luva-guante-bracal-2026-12-31.cjs
   Usuário, 31/12/2026: a peça de Mão faltava nos kits leve e médio, e a de
   Braço no pesado. "1 - Seguimos sua sugestão [Luva na leve, Guante na
   média]. 2 - Sim [a pesada ganha a peça de Braço]. 3 - Redistribui."

   Cada kit passa de 8 para 9 peças, e o total de defesa e absorção não muda:
     leve    Luva    0/0/0 (como Ombreira, Caneleira e Coturno)
     média   Guante  igual ao Avambraço; a Greva perde essa absorção
     pesada  Braçal  metade da absorção da Manopla, que fica com o resto
   Os conjuntos naturais (pele, escamas, carapaça) não entram: são corpo de
   criatura, sem escudo. Só insere o que falta; rodar duas vezes não duplica.

   node scripts/itens/luva-guante-bracal-2026-12-31.cjs            (a seco)
   node scripts/itens/luva-guante-bracal-2026-12-31.cjs --aplicar */
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');
const raiz = path.join(__dirname, '..', '..');
const env = Object.fromEntries(fs.readFileSync(path.join(raiz, '.env.local'), 'utf8').split(/\r?\n/)
  .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^["']|["']$/g, '')]));
const sb = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
const APLICAR = process.argv.includes('--aplicar');

const REGRA = {
  L: { irma: 'bracadeira', slug: 'luva', de: 'Braçadeira', para: 'Luva', slot: 'luva', base: 'luvas-leve', lista: ['Braçadeira, Calça', 'Braçadeira, Luva, Calça'],
       desc: [/^A braçadeira(.*?) é uma tira de couro grosso afivelada ao antebraço/, 'A luva$1 é de couro grosso e cobre a mão até o pulso'] },
  M: { irma: 'avambraco', slug: 'guante', de: 'Avambraço', para: 'Guante', slot: 'luva', base: 'luvas-medio', lista: ['Avambraço, Greva', 'Avambraço, Guante, Greva'],
       desc: [/^O avambraço(.*?) é uma calha de aço que protege o antebraço, do pulso ao cotovelo/, 'O guante$1 é uma luva de couro coberta de malha de aço, que protege a mão'] },
  P: { irma: 'manopla', slug: 'bracal', de: 'Manopla', para: 'Braçal', slot: 'braco', base: 'bracal-pesado', lista: ['Manopla, Greva Fechada', 'Braçal, Manopla, Greva Fechada'],
       desc: [/^A manopla(.*?) é uma luva de placas de aço articuladas, que protege a mão e o antebraço/, 'O braçal$1 é uma calha de placas de aço que fecha o braço, do pulso ao cotovelo'] },
};
// A Escama de Dragão é de couro e escamas, não de aço.
const FORA_DO_MOLDE = {
  avambraco_dragao: [/^O avambraço(.*?) é uma calha de couro coberta de escamas de dragão, que protege o antebraço, do pulso ao cotovelo/, 'O guante$1 é uma luva de couro coberta de escamas de dragão, que protege a mão'],
};
const NONA = /^(luva|guante|bracal)_/;
const semChaves = ({ id, created_at, atualizado_em, ...r }) => r;

(async () => {
  let itens = [], de = 0;
  for (;;) { const { data, error } = await sb.from('itens').select('*').eq('grupo', 'Armaduras').range(de, de + 999); if (error) throw error; itens = itens.concat(data); if (data.length < 1000) break; de += 1000; }
  const porSlug = Object.fromEntries(itens.map((i) => [i.slug, i]));
  const novos = [], mudancas = [], avisos = [];
  const mudar = (slug, campos) => mudancas.push({ slug, campos });

  function pecaNova(irma, r) {
    const slug = irma.slug.replace(r.irma, r.slug);
    if (slug === irma.slug) throw new Error('slug: ' + irma.slug);
    const nome = irma.nome.replace(r.de, r.para);
    if (nome === irma.nome) throw new Error('nome: ' + irma.nome);
    const molde = FORA_DO_MOLDE[irma.slug] || r.desc;
    if (!molde[0].test(irma.descricao || '')) throw new Error('descrição fora do molde: ' + irma.slug + ' | ' + irma.descricao);
    let descricao = irma.descricao.replace(molde[0], molde[1]);
    if (r.slug === 'bracal') descricao = descricao.replace(', feita no estilo', ', feito no estilo').replace(', feita ', ', feito ');
    if (r.slug === 'luva') descricao = descricao.replace(', feito ', ', feita ');
    return { ...semChaves(irma), slug, nome, descricao, slot_equip: r.slot, base: r.base, arte: null };
  }

  // 1) As peças sem cultura (as da bancada) e as dos conjuntos.
  const conjuntos = {};
  itens.forEach((i) => { if (i.conjunto) (conjuntos[i.conjunto] = conjuntos[i.conjunto] || []).push(i); });
  const grupos = [['', [porSlug.peca_bracadeira, porSlug.peca_avambraco, porSlug.peca_manopla, porSlug.peca_greva]]]
    .concat(Object.entries(conjuntos).filter(([k]) => !/-natural$/.test(k)).sort());
  for (const [conj, pecas] of grupos) {
    const kit = pecas.find((p) => p.conjunto && !p.slot_equip);
    const classe = kit ? kit.tipo_armadura : null;
    const regras = classe ? [REGRA[classe]] : Object.values(REGRA);
    for (const r of regras) {
      const irma = pecas.find((p) => p.slot_equip && new RegExp('^(peca_)?' + r.irma + '(_|$)').test(p.slug));
      if (!irma) { avisos.push('sem ' + r.irma + ' em ' + (conj || 'bancada')); continue; }
      if (porSlug[irma.slug.replace(r.irma, r.slug)]) continue;   // já aplicado
      const nova = pecaNova(irma, r);
      if (r.slug === 'luva') { nova.defesa = 0; nova.absorcao = 0; nova.resistencia = 0; }
      if (r.slug === 'guante') {
        const greva = pecas.find((p) => /^(peca_)?greva(_|$)/.test(p.slug) && !/fechada/.test(p.slug));
        if (!greva || greva.absorcao < irma.absorcao) throw new Error('greva: ' + conj);
        mudar(greva.slug, { absorcao: greva.absorcao - irma.absorcao });
      }
      if (r.slug === 'bracal') {
        const metade = Math.floor(irma.absorcao / 2);
        nova.absorcao = metade;
        mudar(irma.slug, { absorcao: irma.absorcao - metade, descricao: irma.descricao.replace('que protege a mão e o antebraço', 'que protege a mão e o pulso') });
      }
      novos.push(nova);
      if (kit) {
        if (!kit.descricao.includes(r.lista[0])) avisos.push('descrição do kit sem a lista: ' + kit.slug);
        mudar(kit.slug, { valor_latao: (kit.valor_latao || 0) + (nova.valor_latao || 0), ocupa: (Number(kit.ocupa) || 0) + (Number(nova.ocupa) || 0),
          descricao: kit.descricao.replace(r.lista[0], r.lista[1]) });
      }
    }
  }

  // 2) As receitas das três peças de bancada.
  const { data: recs, error: eR } = await sb.from('receitas').select('*').in('resultado_slug', ['peca_bracadeira', 'peca_avambraco', 'peca_manopla', 'peca_luva', 'peca_guante', 'peca_bracal']);
  if (eR) throw eR;
  const rec = Object.fromEntries(recs.map((x) => [x.resultado_slug, x]));
  const receita = (slug, molde, materiais) => { if (rec[slug]) return null; const { criado_em, atualizado_em, ...m } = molde; return { ...m, resultado_slug: slug, materiais }; };
  const receitas = [
    receita('peca_luva', rec.peca_bracadeira, [{ qtd: 2, slug: 'couro_curtido' }]),
    receita('peca_guante', rec.peca_avambraco, [{ qtd: 2, slug: 'aco' }, { qtd: 2, slug: 'couro_curtido' }]),
    receita('peca_bracal', rec.peca_manopla, [{ qtd: 3, slug: 'aco' }, { qtd: 1, slug: 'couro_curtido' }]),
  ].filter(Boolean);

  // 3) Criatura que veste o conjunto inteiro ganha a peça nova, para não perder o bônus.
  const { data: cria, error: eC } = await sb.from('criaturas').select('id, nome, equipamento');
  if (eC) throw eC;
  const criaturas = [];
  cria.forEach((c) => {
    const eq = Array.isArray(c.equipamento) ? c.equipamento : [];
    const vestidos = new Set(eq.filter((e) => e.slot !== 'mochila').map((e) => e.slug));
    let lista = eq;
    itens.concat(novos).filter((n) => n.conjunto && NONA.test(n.slug)).forEach((n) => {
      const antigas = conjuntos[n.conjunto].filter((p) => p.slot_equip && !NONA.test(p.slug)).map((p) => p.slug);
      if (antigas.every((s) => vestidos.has(s)) && !eq.some((e) => e.slug === n.slug)) lista = [...lista, { slug: n.slug, slot: n.slot_equip }];
    });
    if (lista !== eq) criaturas.push({ id: c.id, nome: c.nome, equipamento: lista });
  });

  console.log('peças novas:', novos.length, '| linhas alteradas:', mudancas.length, '| receitas:', receitas.length, '| criaturas:', criaturas.length);
  console.log('avisos:', avisos.length ? avisos.join('; ') : 'nenhum');
  if (process.argv.includes('--ver')) {
    novos.filter((n) => !n.conjunto || /verrogar|dragao|blur|elemental|pequeninos|celestial/.test(n.conjunto)).forEach((n) => console.log(' +', n.slug, '|', n.nome, '|', n.slot_equip, n.base, (n.defesa || 0) + '/' + n.absorcao + '/' + n.resistencia, '$' + n.valor_latao, 'o' + n.ocupa, '|', n.descricao));
    mudancas.filter((m) => /verrogar|dragao|^peca_/.test(m.slug)).forEach((m) => console.log(' ~', m.slug, JSON.stringify(m.campos).slice(0, 330)));
    criaturas.forEach((c) => console.log(' c', c.id, c.nome, JSON.stringify(c.equipamento.slice(-2)), 'ex:', JSON.stringify((cria.find((x) => x.id === c.id).equipamento || []).slice(0, 2))));
  }
  if (!APLICAR) { console.log('a seco — nada gravado'); return; }

  const copia = path.join(raiz, 'backups', 'itens-armaduras-antes-luva-guante-bracal-2026-12-31.json');
  if (!fs.existsSync(copia)) fs.writeFileSync(copia, JSON.stringify({ itens, criaturas: cria.filter((c) => criaturas.some((x) => x.id === c.id)) }));
  for (let i = 0; i < novos.length; i += 50) { const { error } = await sb.from('itens').insert(novos.slice(i, i + 50)); if (error) throw error; }
  for (const m of mudancas) { const { error } = await sb.from('itens').update(m.campos).eq('slug', m.slug); if (error) throw error; }
  if (receitas.length) { const { error } = await sb.from('receitas').insert(receitas); if (error) throw error; }
  for (const c of criaturas) { const { error } = await sb.from('criaturas').update({ equipamento: c.equipamento }).eq('id', c.id); if (error) throw error; }
  console.log('gravado; cópia do que havia em', copia);
})().catch((e) => { console.error('ERRO', e.message || e); process.exitCode = 1; });
