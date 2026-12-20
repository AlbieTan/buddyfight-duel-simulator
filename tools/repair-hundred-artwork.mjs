import fs from 'node:fs';import crypto from 'node:crypto';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{C}=require('../dist/cards.js'),sources=JSON.parse(fs.readFileSync('tools/research/hundred-artwork-sources.json'));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex'),placeholder=hash(fs.readFileSync('dist/assets/pp01/pp010058.jpg'));
const clear=path=>fs.existsSync(path)&&hash(fs.readFileSync(path))!==placeholder;
const fixes=fs.existsSync('tools/research/hundred-artwork-repairs.json')?JSON.parse(fs.readFileSync('tools/research/hundred-artwork-repairs.json')):{},missing=[];
for(const source of sources){const c=C[source.id],path='dist/'+c.image;if(clear(path))continue;
 const donor=Object.values(C).find(d=>d.id!==c.id&&d.name===c.name&&clear('dist/'+d.image));
 if(donor){fs.copyFileSync('dist/'+donor.image,path);fixes[c.id]={image:c.image,source:donor.source,printing:donor.number,reason:'Clear unchanged scan of the same card'};continue;}
 let found=false;
 for(const url of [source.alternate?.replace('_200w','_400w'),source.alternate,fixes[c.id]?.original||fixes[c.id]?.source]){if(!url)continue;try{const r=await fetch(url,{signal:AbortSignal.timeout(15000)});if(r.ok&&r.headers.get('content-type')?.startsWith('image/')){const bytes=Buffer.from(await r.arrayBuffer());if(bytes.length>1000&&hash(bytes)!==placeholder){fs.writeFileSync(path,bytes);fixes[c.id]={image:c.image,source:url,reason:'Clear unchanged same-card scan replaces SECRET preview'};found=true;break;}}}catch{}}
 if(!found)missing.push({id:c.id,name:c.name,number:c.number});
}
fs.writeFileSync('tools/research/hundred-artwork-repairs.json',JSON.stringify(fixes,null,2)+'\n');fs.writeFileSync('tools/research/hundred-artwork-missing.json',JSON.stringify(missing,null,2)+'\n');console.log('Repaired',Object.keys(fixes).length,'missing',missing);if(missing.length)process.exitCode=1;
