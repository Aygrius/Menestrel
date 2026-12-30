const sharp=require('sharp'),fs=require('fs');const dir=process.argv[2],out=process.argv[3];
const fs2=fs.readdirSync(dir).filter(f=>/^mn-.*\.png$/.test(f)).sort();const C=4,T=300;
(async()=>{const comp=[];for(let i=0;i<fs2.length;i++){comp.push({input:await sharp(dir+'/'+fs2[i]).resize(T,T).toBuffer(),left:(i%C)*T,top:Math.floor(i/C)*T})}
await sharp({create:{width:C*T,height:Math.ceil(fs2.length/C)*T,channels:3,background:'#000'}}).composite(comp).jpeg({quality:80}).toFile(out);console.log(fs2.join(' '))})();
