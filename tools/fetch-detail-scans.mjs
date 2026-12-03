// One-time local asset import. Never request the catalogue from the game client.
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{cards}=require('../dist/trial-data.js');
const size=b=>{if(b[0]===137)return [b.readUInt32BE(16),b.readUInt32BE(20)];let p=2;while(p<b.length){if(b[p]!==255){p++;continue;}const tag=b[p+1];if([192,193,194].includes(tag))return [b.readUInt16BE(p+7),b.readUInt16BE(p+5)];if(tag===216||tag===217){p+=2;continue;}const n=b.readUInt16BE(p+2);if(n<2)break;p+=2+n;}return [0,0];};
const products=Array.from({length:7},(_,i)=>JSON.parse(fs.readFileSync('tools/research/tcgplayer-TD0'+(i+1)+'.json')).results).flat();
const catalogue={},report={improved:0,original:0,missing:[]};fs.mkdirSync('dist/assets/card-details',{recursive:true});
for(const [id,c]of Object.entries(cards)){
 const matches=products.filter(p=>p.extendedData?.some(x=>x.name==='Number'&&x.value.replace(/\s/g,'').toUpperCase()===c.number.toUpperCase())).sort((a,b)=>Number(/foil/i.test(a.name))-Number(/foil/i.test(b.name)));
 const product=matches[0];if(!product){report.missing.push(c.number);continue;}
 const image=product.imageUrl.replace('_200w','_in_1000x1000'),path='dist/assets/card-details/'+id+'.jpg';
 if(!fs.existsSync(path)){await new Promise(r=>setTimeout(r,110));const r=await fetch(image);if(!r.ok){report.missing.push(c.number);continue;}fs.writeFileSync(path,Buffer.from(await r.arrayBuffer()));}
 const [width,height]=size(fs.readFileSync(path)),[oldWidth]=size(fs.readFileSync('dist/'+c.image));
 if(width>oldWidth&&height>width){catalogue[id]={image:path.slice(5),width,height,source:product.url,original:image,number:c.number};report.improved++;}else{report.original++;fs.rmSync(path);}
}
fs.writeFileSync('dist/detail-images.js','/* Original TCGplayer scans, matched by exact trial-deck printing. */\nwindow.BUDDY_CARD_DETAILS='+JSON.stringify(catalogue)+';\n');
fs.writeFileSync('tools/research/detail-scan-report.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({...report,widths:[...new Set(Object.values(catalogue).map(c=>c.width))]}));
