// Import unchanged full-resolution wiki originals, matched by exact English printing.
// A smaller, missing or non-portrait source never replaces an existing scan.
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{cards}=require('../dist/trial-data.js');
const context={window:{}};vm.runInNewContext(fs.readFileSync('dist/detail-images.js','utf8'),context);
const catalogue=context.window.BUDDY_CARD_DETAILS;
function dimensions(b){if(b[0]===137)return [b.readUInt32BE(16),b.readUInt32BE(20)];let p=2;while(p+8<b.length){if(b[p]!==255){p++;continue;}const t=b[p+1];if([192,193,194].includes(t))return [b.readUInt16BE(p+7),b.readUInt16BE(p+5)];const n=b.readUInt16BE(p+2);if(n<2)break;p+=2+n;}return [0,0];}
const entries=Object.entries(cards),report={upgraded:[],unavailable:[],kept:[]};
fs.mkdirSync('dist/assets/card-details',{recursive:true});
for(let offset=0;offset<entries.length;offset+=35){
 const batch=entries.slice(offset,offset+35),titles=batch.map(([,c])=>'File:'+c.number.replace('/','-')+'.png');
 const url='https://buddyfight.fandom.com/api.php?'+new URLSearchParams({action:'query',titles:titles.join('|'),prop:'imageinfo',iiprop:'url|size',format:'json'});
 const response=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!response.ok)throw Error('Wiki catalogue '+response.status);
 const pages=Object.values((await response.json()).query?.pages||{});
 for(let i=0;i<batch.length;i++){
  const [id,c]=batch[i],info=pages.find(p=>p.title===titles[i])?.imageinfo?.[0];
  const current=catalogue[id]?.image||c.image,old=dimensions(fs.readFileSync('dist/'+current));
  if(!info){report.unavailable.push(id);continue;}
  if(info.width<=old[0]||info.height<=old[1]||info.height<=info.width){report.kept.push(id);continue;}
  try{
   const r=await fetch(info.url,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error(String(r.status));
   const bytes=Buffer.from(await r.arrayBuffer()),[width,height]=dimensions(bytes);
   if(width!==info.width||height!==info.height)throw Error('Unexpected image dimensions');
   const image='assets/card-details/'+id+'-original.png';fs.writeFileSync('dist/'+image,bytes);
   catalogue[id]={image,width,height,number:c.number,source:info.descriptionurl,original:info.url};
   report.upgraded.push({id,number:c.number,from:old,to:[width,height],source:info.descriptionurl});
  }catch(error){report.unavailable.push({id,error:error.message,candidate:{width:info.width,height:info.height,source:info.descriptionurl,original:info.url}});}
 }
 console.log('Checked',Math.min(offset+35,entries.length),'of',entries.length,'upgraded',report.upgraded.length);
}
fs.writeFileSync('dist/detail-images.js','/* Unchanged English scans matched by exact card printing. */\nwindow.BUDDY_CARD_DETAILS='+JSON.stringify(catalogue)+';\n');
fs.writeFileSync('tools/research/card-resolution-upgrades.json',JSON.stringify(report,null,2));
console.log('Upgraded',report.upgraded.length,'unavailable',report.unavailable.length,'kept',report.kept.length);
