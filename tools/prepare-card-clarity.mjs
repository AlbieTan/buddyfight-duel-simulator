// Resolve the same unchanged source scans used by the browser. No network access.
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{C}=require('../dist/cards.js'),art=require('../dist/card-art.js');
const context={window:{}};vm.runInNewContext(fs.readFileSync('dist/detail-images.js','utf8'),context);
const details=context.window.BUDDY_CARD_DETAILS||{};
const source=id=>art[id]?.image||details[id]?.image||C[id].image;
const normalized=name=>name.replace(/[“”]/g,'"');
const entries=Object.entries(C).map(([id,c])=>{
 const donor=fs.existsSync('dist/'+source(id))?c:Object.values(C).find(other=>other.id!==id&&other.type===c.type&&normalized(other.name)===normalized(c.name)&&fs.existsSync('dist/'+source(other.id)));
 const sourceId=donor?.id||id;
 return {id,number:c.number,type:c.type,image:source(sourceId),sourceImage:art[sourceId]?.sourceImage,rotation:art[sourceId]?.rotation||0};
});
fs.mkdirSync('artifacts',{recursive:true});
fs.writeFileSync('artifacts/card-clarity-input.json',JSON.stringify(entries,null,2));
console.log('Resolved',entries.length,'card images');
