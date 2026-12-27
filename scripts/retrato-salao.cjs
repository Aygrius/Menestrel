// uso: node retrato.cjs <png> <chave>  — converte, registra em SALAO_RETRATOS e marca ✔
const sharp=require('sharp'),fs=require('fs');const [src,k]=process.argv.slice(2);
(async()=>{const m=await sharp(src).metadata();
const i=await sharp(src).resize(1024,1536,{fit:'cover'}).webp({quality:86}).toFile('public/retratos/'+k+'.webp');
const p='src/08-personagens/personagens.jsx';let s=fs.readFileSync(p,'utf8');
if(!s.includes("'"+k+"'")){const re=/(const SALAO_RETRATOS = \{[\s\S]*?)(\r?\n\};)/;if(!re.test(s))throw new Error('SALAO_RETRATOS');
s=s.replace(re,(_,a,b)=>a+(/,\s*$/.test(a)?'':',')+"\n  '"+k+"': '/retratos/"+k+".webp',"+b);fs.writeFileSync(p,s)}
const d='.impeccable/retratos-salao.md';let t=fs.readFileSync(d,'utf8');t=t.replace('☐ '+k,'✔ '+k+' (27/12)');fs.writeFileSync(d,t);
console.log(k,m.width+'x'+m.height,'->',i.size)})().catch(e=>{console.error(e);process.exit(1)});
