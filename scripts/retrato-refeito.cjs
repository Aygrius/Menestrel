// uso: node scripts/retrato-refeito.cjs <png> <chave> — registra o retrato refeito e marca [x] na lista "Refazer"
const {execFileSync}=require('child_process'),fs=require('fs'),path=require('path');const [src,k]=process.argv.slice(2);
execFileSync(process.execPath,['scripts/retrato-salao.cjs',src,k],{stdio:'inherit'});
const p='.impeccable/retratos-salao.md';let t=fs.readFileSync(p,'utf8');
t=t.replace('- [ ] '+k,'- [x] '+k).replace(/\s*$/,'\n✔ '+k+' ('+new Date().toLocaleDateString('pt-BR').slice(0,5)+') — '+path.basename(src)+'\n');fs.writeFileSync(p,t);
