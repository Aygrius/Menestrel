// uso: node scripts/arma-magica.cjs <png> <arte> [pasta]  (ex.: arma-sagae; pasta = equip (padrão) ou itens)
// Guarda o PNG em preview/equip-arte/<arte>-chatgpt.png, guarda a pintura antiga em
// preview/equip-arte/antigas-figma/, garante que o objeto ocupe no máximo 80% do quadro
// (encolhe e completa com a cor do fundo), iguala o fundo ao das outras pinturas e grava
// public/equip/<arte>.webp em 640px (29/12/2026: em 320 a pintura ficava mole nas casas grandes
// da ficha; MN_LADO muda o lado e MN_DEST grava em outra pasta, para conferir antes de trocar).
const sharp=require('sharp'),fs=require('fs');const [src,k,pasta='equip']=process.argv.slice(2);const ALVO=[24,16,8],MAX=0.80;
(async()=>{const LADO=+process.env.MN_LADO||640;const dst=(process.env.MN_DEST||'public/'+pasta)+'/'+k+'.webp',ant='preview/equip-arte/antigas-figma'+(pasta==='equip'?'':'/'+pasta);fs.mkdirSync(ant,{recursive:true});
if(fs.existsSync(dst)&&!fs.existsSync(ant+'/'+k+'.webp'))fs.copyFileSync(dst,ant+'/'+k+'.webp');
const png='preview/equip-arte/'+k+'-chatgpt.png';if(src!==png)fs.copyFileSync(src,png);
const {data,info}=await sharp(png).removeAlpha().raw().toBuffer({resolveWithObject:true});const W=info.width,H=info.height;
const cs=[[12,12],[W-13,12],[12,H-13],[W-13,H-13]].map(([x,y])=>{const i=(y*W+x)*3;return [data[i],data[i+1],data[i+2]]});
const b=[0,1,2].map(c=>Math.round(cs.reduce((s,p)=>s+p[c],0)/4));const esp=Math.max(...cs.map(p=>Math.abs(p[0]-b[0])+Math.abs(p[1]-b[1])+Math.abs(p[2]-b[2])));
let x0=W,x1=0,y0=H,y1=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*3;if(Math.abs(data[i]-b[0])+Math.abs(data[i+1]-b[1])+Math.abs(data[i+2]-b[2])>45){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
const oc=Math.max((x1-x0)/W,(y1-y0)/H);let img=sharp(png).removeAlpha();let f=1;
const forca=+process.env.MN_FATOR||0; /* MN_FATOR=0.94 força a escala quando a medida erra (fundo com vinheta) */ if(forca||oc>MAX){f=forca||MAX/oc;const n=Math.round(W*f),p=Math.floor((W-n)/2);img=sharp(await img.resize(n,n).extend({top:p,bottom:W-n-p,left:p,right:W-n-p,background:{r:b[0],g:b[1],b:b[2]}}).png().toBuffer())}
await img.linear([1,1,1],[ALVO[0]-b[0],ALVO[1]-b[1],ALVO[2]-b[2]]).resize(LADO,LADO).webp({quality:86}).toFile(dst);
console.log(k,'fundo',b.join(','),'(variação entre cantos '+esp+')','ocupava',Math.round(oc*100)+'%',f<1?'-> encolhida para 80%':'ok')})().catch(e=>{console.error(e);process.exit(1)});
