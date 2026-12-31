/* SAQUE E HABITAT DAS CRIATURAS (31/12/2026)
 * Usuário: "Revise os itens e a variedade de itens que as criaturas carregam.
 * Adicione no mapa, identificando a região (floresta, rio, mar pradaria,
 * montanha) uma identificação de incidência de criaturas, de acordo com nossa
 * ambientação. Apenas criaturas do plano material podem ser mostradas no mapa."
 *
 *   node scripts/criaturas/saque-e-habitat-2026-12-31.cjs            confere, sem gravar
 *   node scripts/criaturas/saque-e-habitat-2026-12-31.cjs --aplicar  grava
 *
 * Antes de aplicar: scripts/sql/criaturas-habitat-2026-12-31.sql (a coluna
 * `habitat` e a cópia backups.criaturas_equipamento_2026_12_31).
 *
 * O QUE MUDA NO SAQUE
 * - As partes do corpo seguem a ANATOMIA, não o elemento: a regra de 06/10
 *   dava pena ao cavalo de Ar e pelo à sucuri de Terra. A quantidade que já
 *   existia fica; parte nova entra pela mesma conta (fração do peso).
 * - Místicos, mortos, demônios e enviados não tinham parte nenhuma.
 * - marfim_draconica (item que não existe mais) vira osso_draconico.
 * - Entram ossos, ovos e secreções (com chance) e o mineral de cada elemental.
 * - Pertences com variedade e chance por criatura, sempre dentro de recipiente.
 */
const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)
  .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^["']|["']$/g, '')]));
const sb = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

// ── Partes do corpo ──────────────────────────────────────────────────────
const FAMILIA = { Animal: 'animal', Civilizado: 'animal', 'Místico': 'mistico', Morto: 'podre', Infernal: 'demoniaco', Celestial: 'celestial', 'Dragão': 'draconico' };
const SLUG = {
  animal:    { C: 'carne', S: 'sangue_animal', K: 'couro_animal', O: 'osso_animal', P: 'pelo', N: 'pena', M: 'marfim_animal', L: 'oleo', V: 'ovo' },
  mistico:   { C: 'carne_mistica', S: 'sangue_mistico', K: 'couro_mistico', O: 'osso_mistico', P: 'pelo_dourado', N: 'pena_mistica', L: 'oleo_mistico', V: 'ovo_mistico' },
  podre:     { C: 'carne_podre', S: 'sangue_podre', K: 'couro_podre', O: 'osso_podre', P: 'pelo_podre', N: 'pena_podre', L: 'oleo_podre' },
  demoniaco: { C: 'carne_demoniaca', S: 'sangue_demoniaco', K: 'couro_demoniaco', O: 'osso_demoniaco', P: 'pelo_maldito', N: 'pena_demoniaca', L: 'oleo_demoniaco', V: 'ovo_demoniaco' },
  celestial: { C: 'carne_celestial', S: 'sangue_celestial', K: 'couro_celestial', O: 'osso_celestial', P: 'pelo_abencoado', N: 'pena_celestial', L: 'oleo_celestial', V: 'ovo_celestial' },
  draconico: { C: 'carne_draconica', S: 'sangue_draconico', K: 'couro_draconico', O: 'osso_draconico', P: 'pelo_de_fogo', N: 'pena_draconica', L: 'oleo_draconico', V: 'ovo_draconico' },
};
const FRACAO = { C: 0.15, S: 0.05, K: 0.05, O: 0.03, P: 0.02, N: 0.03, M: 0.02, L: 0.02 };   // do peso, como em 06/10
const VENENO = { peconha: 'secrecao_blueta', toxina: 'secrecao_leopis', pandemonio: 'secrecao_theonia' };
const PARTE_RE = /^(carne|sangue|couro|pelo|pena|marfim|osso|oleo|ovo|secrecao)(_|$)/;

/* Por criatura: `corpo` (letras de SLUG; null = não mexe nas partes),
   `veneno`, `soltos` (essência ou mineral que fica solto: [slug, qtd, chance]),
   `pertences` ([slug, qtd, chance]), `tira` (pertence a remover) e `habitat`. */
const R = {};
const por = (nomes, regra) => nomes.split('|').forEach((n) => { R[n] = { ...(R[n] || {}), ...regra }; });
// Animais
por('Águia-careca', { corpo: 'CSNOV', habitat: 'Montanha, Rio' });
por('Canário-belga', { corpo: 'CNV', habitat: 'Floresta' });
por('Coruja-orelhuda', { corpo: 'CSNOV', habitat: 'Floresta' });
por('Corvo-de-conti', { corpo: 'CSNO', habitat: 'Floresta, Montanha' });
por('Falcão-peregrino', { corpo: 'CSNOV', habitat: 'Montanha, Pradaria' });
por('Gavião-peneira', { corpo: 'CSNOV', habitat: 'Pradaria, Floresta' });
por('Pombo-das-rochas', { corpo: 'CNV', habitat: 'Pradaria, Montanha' });
por('Avestruz Pardo', { corpo: 'CSKNOV', habitat: 'Pradaria, Deserto' });
por('Morcego-negro', { corpo: 'CSP', habitat: 'Montanha, Floresta' });
por('Cascavel', { corpo: 'CSK', veneno: 'peconha', habitat: 'Deserto, Pradaria' });
por('Sucuri', { corpo: 'CSKO', habitat: 'Rio, Floresta' });
por('Andaluz|Ardennes|Cavalo do Rei|Cavalo Selvagem|Pônei-de-telas|Touro Angus|Vaca-Abrasileira', { corpo: 'CSKPO', habitat: 'Pradaria' });
por('Cavalo Puro-Sangue Élfico', { corpo: 'CSKPO', habitat: 'Floresta, Pradaria' });
por('Mula-somali', { corpo: 'CSKPO', habitat: 'Pradaria, Montanha' });
por('Camelo Bactriano', { corpo: 'CSKPO', habitat: 'Deserto' });
por('Búfalo Lanoso', { corpo: 'CSKPO', habitat: 'Pradaria, Gelo' });
por('Búfalo Mediterrâneo', { corpo: 'CSKPO', habitat: 'Pradaria, Rio' });
por('Baleia Orca', { corpo: 'CSKMOL', habitat: 'Mar' });
por('Baleia Tagmariana', { corpo: 'CSKOL', habitat: 'Mar' });
por('Tubarão-branco|Tubarão-tigre', { corpo: 'CSKML', habitat: 'Mar' });
por('Crocodilo-do-frefo', { corpo: 'CSKMOV', habitat: 'Rio' });
// Usuário, 31/12: "Sobek é um animal de água salgada super raro".
por('Sobek', { corpo: 'CSKMOV', habitat: 'Mar' });
por('Elefante Leva', { corpo: 'CSKMO', habitat: 'Pradaria, Floresta' });
por('Rinoceronte-branco', { corpo: 'CSKMO', habitat: 'Pradaria' });
por('Mamute das Geleiras', { corpo: 'CSKPMO', habitat: 'Gelo' });
por('Javali Queixada', { corpo: 'CSKPMO', habitat: 'Floresta' });
por('Tigre-dente-de-sabre', { corpo: 'CSKPMO', habitat: 'Gelo, Montanha' });
por('Gato-de-bengala|Labrador', { corpo: 'CSKP', habitat: 'Pradaria' });
por('Jaguatirica Dourada|Tigre-de-bengala|Gorila-ocidental|Urso Negro', { corpo: 'CSKPO', habitat: 'Floresta' });
por('Lince Abadrim', { corpo: 'CSKPO', habitat: 'Montanha, Floresta' });
// Só montanha (usuário, 31/12: "Você colocou gorila das montanhas na floresta de aberdim, não faz sentido.")
por('Gorila das Montanhas', { corpo: 'CSKPO', habitat: 'Montanha' });
por('Lobo-cinzento|Urso Pardo', { corpo: 'CSKPO', habitat: 'Floresta, Montanha' });
por('Raposa-vermelha', { corpo: 'CSKP', habitat: 'Floresta, Pradaria' });
por('Leão do Império', { corpo: 'CSKPO', habitat: 'Pradaria' });
por('Onça-parda', { corpo: 'CSKPO', habitat: 'Montanha' });
por('Onça-pintada', { corpo: 'CSKPO', habitat: 'Floresta, Rio' });
por('Urso Negro|Urso Pardo|Urso Polar', { corpo: 'CSKPOL' });
por('Urso Polar', { habitat: 'Gelo' });
// Civilizados: as partes ficam como estão; os pertences ganham variedade.
por('Goblin', { pertences: [['fumo_de_rolo', 1, 30]], habitat: 'Floresta, Montanha' });
por('Goblin Líder', { pertences: [['dardo', 5, 50], ['quartzo', 1, 20]], habitat: 'Floresta, Montanha' });
por('Goblin Rei', { pertences: [['jade', 1, 30], ['colar_prata', 1, 25]], habitat: 'Floresta, Montanha' });
por('Orc', { pertences: [['fumo_de_rolo', 1, 25]], habitat: 'Montanha, Pradaria' });
por('Orc Capitão', { pertences: [['corda_material', 1, 0], ['ametista', 1, 20]], habitat: 'Montanha, Pradaria' });
por('Orc Rei', { pertences: [['berrante', 1, 50], ['anel_ouro', 1, 30], ['rubi', 1, 25]], habitat: 'Montanha, Pradaria' });
por('Ogro', { pertences: [['pedra', 2, 0]], habitat: 'Montanha, Floresta' });
por('Ogro Líder', { pertences: [['tambor', 1, 30]], habitat: 'Montanha, Floresta' });
por('Ogro Rei', { pertences: [['colar_ouro', 1, 25], ['topazio', 1, 25]], habitat: 'Montanha, Floresta' });
por('Gigante da Colina', { pertences: [['pedra', 3, 0], ['ambar', 1, 20]], habitat: 'Montanha, Pradaria' });
por('Gigante da Neve', { pertences: [['agua_marinha', 1, 20]], habitat: 'Gelo, Montanha' });
por('Gigante do Deserto', { pertences: [['sal', 3, 0], ['topazio', 1, 20]], habitat: 'Deserto' });
por('Dragoniano', { pertences: [['quartzo', 1, 25]], habitat: 'Montanha' });
por('Dragoniano Jovem', { habitat: 'Montanha' });
por('Dragoniano Guerreiro', { pertences: [['turmalina', 1, 20]], habitat: 'Montanha' });
por('Dragoniano Líder', { pertences: [['safira', 1, 25], ['anel_ouro', 1, 30]], habitat: 'Montanha' });
// Dragões (plano Elemental: fora do mapa)
por('Dradenar|Dragão|Drake|Draquae', { corpo: 'CSKOPNLV' });
por('Dradenar Ancião|Dragão Ancião|Drake Ancião|Draquae Ancião', { corpo: 'CSKOPNLV' });
por('Dradenar Jovem|Dragão Jovem|Drake Jovem|Draquae Jovem', { corpo: 'CSKOPNL' });
// Místicos
por('Basilisco', { corpo: 'CSKOV', veneno: 'pandemonio', habitat: 'Deserto, Montanha' });
por('Centauro', { corpo: 'CSKPO', habitat: 'Pradaria, Floresta' });
por('Centauro Capitão', { corpo: 'CSKPO', pertences: [['moeda_prata', 2, 0], ['erva_azpha', 1, 0]], habitat: 'Pradaria, Floresta' });
por('Centauro Rei', { corpo: 'CSKPO', pertences: [['moeda_ouro', 1, 0], ['erva_rubashi', 1, 0], ['colar_ouro', 1, 30]], habitat: 'Pradaria, Floresta' });
por('Ciclope', { corpo: 'CSKO', pertences: [['pedra', 3, 0]], habitat: 'Montanha' });
por('Minotauro', { corpo: 'CSKPO', tira: ['machado_de_guerra'], habitat: 'Montanha' });
por('Trol', { corpo: 'CSKO', habitat: 'Montanha, Floresta' });
por('Djin', { soltos: [['energia_cinetica', 1, 0], ['aerilium', 1, 25]], habitat: 'Deserto' });
por('Ifrit', { soltos: [['fogo_vivo', 1, 0], ['ignivar', 1, 25]], habitat: 'Deserto, Montanha' });
por('Duende', { pertences: [['flauta', 1, 30], ['esmeralda', 1, 15]], habitat: 'Floresta' });
por('Gnomo', { pertences: [['quartzo', 2, 0], ['moeda_prata', 2, 0], ['esmeralda', 1, 20]], habitat: 'Montanha, Floresta' });
por('Ent', { pertences: [], soltos: [['madeira', 20, 0], ['mel', 2, 40]], habitat: 'Floresta' });
por('Esfinge', { corpo: 'CSKPNO', habitat: 'Deserto' });
por('Estátua Animada', { soltos: [['pedra', 10, 0], ['quartzo', 2, 30]] });
por('Gárgula', { soltos: [['pedra', 6, 0], ['obsidiana', 1, 25]], habitat: 'Montanha' });
por('Fada', { soltos: [['luminar', 1, 20]], habitat: 'Floresta' });
por('Fênix', { corpo: 'N', soltos: [['fogo_vivo', 2, 0]], habitat: 'Montanha, Deserto' });
por('Feratus', { corpo: 'CSKPO', habitat: 'Floresta' });
por('Grifo', { corpo: 'CSKPNOV', habitat: 'Montanha' });
por('Harpia', { corpo: 'CSNOV', habitat: 'Montanha' });   // em mar aberto, não
por('Laracna', { corpo: 'CSV', veneno: 'toxina', habitat: 'Floresta' });
por('Lobisomem', { corpo: 'CSKPO', habitat: 'Floresta' });
por('Medusa', { corpo: 'CSK', veneno: 'peconha', habitat: 'Rio' });
por('Megalodonte', { corpo: 'CSKOL', habitat: 'Mar' });
por('Quimera', { corpo: 'CSKPO', habitat: 'Montanha' });
por('Sereia', { corpo: 'CS', soltos: [['perola', 1, 30]], habitat: 'Mar, Rio' });
por('Shai-Hulud', { corpo: 'CSK', habitat: 'Deserto' });
por('Unicórnio', { corpo: 'CSKPO', habitat: 'Floresta' });
por('Pégaso', { corpo: 'CSKPNO' });
// Mortos
por('Zumbi|Reanimado|Abominação', { corpo: 'CSKO' });
por('Esqueleto|Vingador', { corpo: 'O' });
por('Múmia', { corpo: 'KO', pertences: [['tecido_de_linho', 2, 0], ['incenso', 1, 50], ['ambar', 1, 40], ['moeda_ouro', 1, 30]], habitat: 'Deserto' });
por('Vampiro', { corpo: 'SO', pertences: [['anel_prata', 1, 30]], habitat: 'Montanha' });
por('Vampiro I', { corpo: 'SO', pertences: [['anel_prata', 1, 30]], habitat: 'Montanha' });
por('Vampiro II', { corpo: 'SO', pertences: [['anel_ouro', 1, 30], ['rubi', 1, 15]], habitat: 'Montanha' });
por('Vampiro III', { corpo: 'SO', pertences: [['colar_ouro', 1, 30], ['rubi', 1, 25], ['moeda_ouro', 2, 0]], habitat: 'Montanha' });
por('Vladimir', { corpo: 'SO', pertences: [['moeda_ouro', 5, 0], ['rubi', 1, 50], ['colar_ouro', 1, 0], ['vinho', 2, 0]] });
por('Necroarcano', { corpo: 'O', pertences: [['pergaminho', 3, 0], ['tinta', 1, 0], ['vela', 2, 0], ['obsidiana', 1, 50], ['perola_negra', 1, 20]] });
por('Aparição|Assombração|Fantasma|Sombra', { soltos: [['arcanitro', 1, 20]] });
// Infernais
por('Demônio Menor|Demônio I|Demônio II|Demônio III|Demônio IV|Demônio V|Haalin|Mocna|Ricutatis', { corpo: 'CSKO', soltos: [['inferium', 1, 25]] });
por('Cérberus|Bulgae|Cavalum', { corpo: 'CSKPO', soltos: [['inferium', 1, 25]] });
por('Simbionte|Simbionte I|Simbionte II|Simbionte III', { corpo: 'SL' });
// Celestiais
por('Enviado Menor|Enviado I|Enviado II|Enviado III|Enviado IV|Enviado V', { soltos: [['pena_celestial', 2, 0], ['luminar', 1, 25]] });
por('Águia Real', { corpo: 'CSNOV' });
por('Planindea', { corpo: 'CSKPO' });
por('Cronomante', { soltos: [['luminar', 2, 0], ['arcanitro', 1, 30]] });
// Elementais: a essência já está; entra o mineral do elemento.
const MINERAL = { Fogo: 'ignivar', 'Água': 'nautilium', Ar: 'aerilium', Terra: 'gravornita' };

const SOLTOS_OK = new Set(['fogo_vivo', 'karma_liquido', 'energia_cinetica', 'po_de_diamante']);
(async () => {
  const tudo = async (t, cols) => { let o = [], de = 0; for (;;) { const { data, error } = await sb.from(t).select(cols).range(de, de + 999); if (error) throw error; o = o.concat(data); if (data.length < 1000) return o; de += 1000; } };
  const itens = await tudo('itens', 'slug,nome,grupo,tipo,armazena,tipo_item,ocupa');
  const cat = Object.fromEntries(itens.map((i) => [i.slug, i]));
  const criaturas = await tudo('criaturas', 'id,nome,tipo,plano,elemento,peso,estagio,equipamento,habitat');
  const faltam = new Set(), semRegra = [], mudancas = [];
  const existe = (s) => { if (!cat[s]) faltam.add(s); return !!cat[s]; };
  const ehRec = (c) => !!c && Number(c.armazena) > 0;
  const sl = (c) => (c && c.tipo === 'L' ? 'L' : 'S');
  const aceita = (rc, ic, conteudo) => {
    if (!ehRec(rc) || sl(rc) !== sl(ic)) return false;
    const ok = String(rc.tipo_item || '').split(',').map((t) => t.trim()).filter(Boolean);
    if (ok.length && !ok.includes(ic.grupo)) return false;
    return !(sl(rc) === 'L' && conteudo.some((e) => e.slug !== ic.slug));
  };
  const comChance = (e, ch) => (ch > 0 && ch < 100 ? { ...e, chance: ch } : e);

  for (const c of criaturas) {
    const tipo1 = String(c.tipo || '').split(',')[0].trim();
    const regra = R[c.nome] || (tipo1 === 'Elemental' ? {} : null);
    if (!regra) { semRegra.push(c.nome); continue; }
    let lista = Array.isArray(c.equipamento) ? c.equipamento.map((e) => ({ ...e })) : [];
    const fam = FAMILIA[tipo1];
    // 1. item que não existe mais
    lista = lista.map((e) => (/^marfim_(draconica|mistica|demoniaca|celestial|podre)$/.test(e.slug) ? { ...e, slug: 'osso_' + { draconica: 'draconico', mistica: 'mistico', demoniaca: 'demoniaco', celestial: 'celestial', podre: 'podre' }[e.slug.slice(7)] } : e));
    // 2. partes do corpo pela anatomia
    if (regra.corpo && fam) {
      const quero = new Map();
      [...regra.corpo].forEach((l) => { const s = SLUG[fam][l]; if (s && existe(s)) quero.set(s, l); });
      if (regra.veneno && existe(VENENO[regra.veneno])) quero.set(VENENO[regra.veneno], 'X');
      lista = lista.filter((e) => !(e.slot === 'mochila' && !e.dentro && !e.recipiente && PARTE_RE.test(e.slug) && !quero.has(e.slug)));
      const peso = Number(c.peso) || 0;
      quero.forEach((l, s) => {
        if (lista.some((e) => e.slug === s && e.slot === 'mochila')) return;
        if (l === 'V') lista.push({ slug: s, slot: 'mochila', qtd: peso > 200 ? 2 : 1, chance: 20 });
        else if (l === 'X') lista.push({ slug: s, slot: 'mochila', qtd: peso > 500 ? 3 : peso > 50 ? 2 : 1, chance: 50 });
        else lista.push({ slug: s, slot: 'mochila', qtd: Math.max(l === 'N' ? 2 : 1, Math.round(peso * FRACAO[l])) });
      });
    }
    // 3. o que fica solto (essência, mineral, matéria do corpo de pedra ou madeira)
    const soltos = [...(regra.soltos || [])];
    if (tipo1 === 'Elemental') String(c.elemento || '').split(',').map((x) => x.trim()).forEach((el) => { if (MINERAL[el]) soltos.push([MINERAL[el], 1, 30]); });
    soltos.forEach(([s, q, ch]) => { if (existe(s) && !lista.some((e) => e.slug === s && e.slot === 'mochila')) { SOLTOS_OK.add(s); lista.push(comChance({ slug: s, slot: 'mochila', qtd: q }, ch)); } });
    // 4. pertences: tira o que não faz sentido, guarda o novo em recipiente
    (regra.tira || []).forEach((s) => { lista = lista.filter((e) => !(e.slug === s && e.slot === 'mochila' && e.dentro)); });
    (regra.pertences || []).forEach(([s, q, ch]) => {
      if (!existe(s) || lista.some((e) => e.slug === s && e.slot === 'mochila')) return;
      const ic = cat[s];
      const cabem = lista.filter((e) => e.recipiente && aceita(cat[e.slug], ic, lista.filter((x) => x.dentro === e.recipiente)));
      // moeda e gema preferem a algibeira (recipiente que só aceita o grupo delas)
      let rec = cabem.find((e) => String(cat[e.slug].tipo_item || '').trim()) || cabem[0];
      if (!rec) {
        const qual = sl(ic) === 'L' ? 'odre' : ['Moedas', 'Minerais'].includes(ic.grupo) ? 'algibeira' : 'mochila';
        const n = lista.reduce((m, e) => Math.max(m, Number(String(e.recipiente || '').replace(/^r/, '')) || 0), 0);
        rec = { slug: qual, slot: 'mochila', qtd: 1, recipiente: 'r' + (n + 1) };
        if (!aceita(cat[qual], ic, [])) throw new Error(`${c.nome}: ${qual} não aceita ${s}`);
        lista.push(rec);
      }
      lista.push(comChance({ slug: s, slot: 'mochila', qtd: q, dentro: rec.recipiente }, ch));
    });
    const habitat = regra.habitat || null;
    // Animal sem plano gravado é do plano material (Sobek, Urso Polar).
    const plano = !c.plano && tipo1 === 'Animal' ? 'Material' : c.plano;
    const mudou = JSON.stringify(lista) !== JSON.stringify(c.equipamento || []) || (habitat || null) !== (c.habitat || null) || plano !== c.plano;
    if (mudou) mudancas.push({ id: c.id, nome: c.nome, equipamento: lista, habitat, plano, antes: (c.equipamento || []).length });
  }
  console.log('item que não existe:', [...faltam].join(', ') || 'nenhum');
  console.log('criatura sem regra (não muda):', semRegra.join(', ') || 'nenhuma');
  console.log('soltos fora da regra das partes do corpo:', [...SOLTOS_OK].join(', '));
  console.log('a mudar:', mudancas.length, 'de', criaturas.length);
  mudancas.filter((m) => /^(Lobo-cinzento|Grifo|Múmia|Orc Rei|Elemental do Fogo I|Demônio I|Dragão|Vladimir|Avestruz Pardo)$/.test(m.nome)).forEach((m) =>
    console.log(' ', m.nome, '[' + (m.habitat || '-') + ']', m.equipamento.filter((e) => e.slot === 'mochila').map((e) => `${e.qtd} ${e.slug}${e.chance ? '%' + e.chance : ''}${e.dentro ? '>' : ''}`).join(', ')));
  if (process.argv[2] !== '--aplicar') return;
  if (faltam.size) throw new Error('há item que não existe: não aplico');
  for (const m of mudancas) {
    const { error } = await sb.from('criaturas').update({ equipamento: m.equipamento, habitat: m.habitat, plano: m.plano }).eq('id', m.id);
    if (error) throw new Error(m.nome + ': ' + error.message);
  }
  console.log('aplicadas:', mudancas.length);
})().catch((e) => { console.error(e.message); process.exit(1); });
