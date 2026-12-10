import fs from 'node:fs';import crypto from 'node:crypto';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{C}=require('../dist/cards.js');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const placeholder=sha(fs.readFileSync('dist/assets/pp01/pp010058.jpg')),art={};
const records=['bt01','cp01','bt02','eb01','bt03','eb02','bt04','bt05','pp01'].flatMap(set=>JSON.parse(fs.readFileSync('tools/research/'+set+'-official.json')));
fs.mkdirSync('dist/assets/display-art',{recursive:true});
for(const c of Object.values(C).filter(c=>c.number&&c.type==='Impact')){
 if(c.number.startsWith('TD')){art[c.id]={image:c.image,source:c.source||'https://en.fc-buddyfight.com/cardlist/',reason:'Upright publisher Impact scan'};continue;}
 const r=records.find(r=>r.no===c.number);if(!r)throw Error('Missing publisher record: '+c.number);
 const original=new URL(r.image,r.source).href,image='assets/display-art/'+c.id+'.png';
 if(!fs.existsSync('dist/'+image)){const response=await fetch(original);if(!response.ok)throw Error(c.number+' '+response.status);fs.writeFileSync('dist/'+image,Buffer.from(await response.arrayBuffer()));}
 art[c.id]={image,source:r.source,original,reason:'Upright publisher Impact scan'};
}
for(const c of Object.values(C).filter(c=>c.image&&fs.existsSync('dist/'+c.image)&&sha(fs.readFileSync('dist/'+c.image))===placeholder)){
 const other=Object.values(C).find(x=>x.id!==c.id&&x.name===c.name&&x.world===c.world&&x.image&&fs.existsSync('dist/'+x.image)&&sha(fs.readFileSync('dist/'+x.image))!==placeholder);
 if(other){art[c.id]={image:other.image,source:other.source,printing:other.number,reason:'Real same-card artwork replaces a SECRET placeholder'};continue;}
 if(c.name!=='Captain Answer')throw Error('No verified replacement for '+c.name);
 const original='https://en.fc-buddyfight.com/wordpress/wp-content/images/cardlist/s/hbt_01_0008.png',source='https://en.fc-buddyfight.com/cardlist/cardDetail/?cardno=H-BT01%2F0008EN',image='assets/display-art/captain-answer.png';
 if(!fs.existsSync('dist/'+image)){const response=await fetch(original);if(!response.ok)throw Error(response.status);fs.writeFileSync('dist/'+image,Buffer.from(await response.arrayBuffer()));}
 art[c.id]={image,source,original,printing:'H-BT01/0008EN',reason:'Same Captain Answer; official later-printing art replaces the SECRET preview. Game rules stay PP01.'};
}
fs.writeFileSync('dist/card-art.js','(function(root){const art='+JSON.stringify(art)+';root.BUDDY_CARD_ART=art;if(typeof module!=="undefined")module.exports=art;})(typeof window!=="undefined"?window:globalThis);\n');
fs.writeFileSync('tools/research/display-art-sources.json',JSON.stringify(art,null,2));
console.log('Verified display art:',Object.keys(art).length);
