import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{cards}=require('../dist/hundred-data.js'),{C}=require('../dist/cards.js');
const art=fs.existsSync('tools/research/hundred-artwork-repairs.json')?JSON.parse(fs.readFileSync('tools/research/hundred-artwork-repairs.json')):{},missing=[];
for(const c of Object.values(cards)){
 if(c.type!=='Impact')continue;
 const [set,serial]=c.number.split('/'),url='https://en.fc-buddyfight.com/wordpress/wp-content/images/cardlist/s/'+set.toLowerCase().replace('-','').replace(/([a-z]+)(\d+)$/,'$1_$2')+'_'+serial.replace(/EN$/,'')+'.png',image='assets/'+set.toLowerCase()+'/'+c.id+'-display.png',path='dist/'+image;
 if(!fs.existsSync(path))try{const r=await fetch(url,{signal:AbortSignal.timeout(15000)});if(r.ok&&r.headers.get('content-type')?.startsWith('image/')){const bytes=Buffer.from(await r.arrayBuffer());if(bytes[0]===137){if(bytes.readUInt32BE(16)>bytes.readUInt32BE(20))fs.writeFileSync(path,bytes);else{
   // Browser presentation transform; the embedded publisher PNG stays byte-for-byte intact.
   const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20),sourceImage=image.replace('-display.png','-display-source.png'),display=image.replace('.png','.svg');fs.writeFileSync('dist/'+sourceImage,bytes);
   fs.writeFileSync('dist/'+display,`<svg xmlns="http://www.w3.org/2000/svg" width="${height}" height="${width}" viewBox="0 0 ${height} ${width}"><image width="${width}" height="${height}" transform="translate(0 ${width}) rotate(-90)" href="data:image/png;base64,${bytes.toString('base64')}"/></svg>`);
   art[c.id]={image:display,sourceImage,rotation:-90,source:c.source,original:url,reason:'Browser orientation of unchanged sideways publisher scan'};
  }}}}catch{}
 if(fs.existsSync(path))art[c.id]={image,source:c.source,original:url,reason:'Unchanged landscape publisher Impact scan'};else if(!art[c.id]){const donor=Object.values(cards).find(d=>d.id!==c.id&&d.name===c.name&&art[d.id]);if(donor)art[c.id]={...art[donor.id],printing:donor.number,reason:'Clear unchanged scan of the same Impact'};else missing.push(c.id);}
}
// Flag preview printings can share a clear original scan of the same flag.
for(const c of Object.values(cards).filter(c=>c.type==='Flag'))if(!fs.existsSync('dist/'+c.image)){
 const donor=Object.values(C).find(x=>x.id!==c.id&&x.name===c.name&&x.type==='Flag'&&fs.existsSync('dist/'+x.image));
 if(donor){fs.copyFileSync('dist/'+donor.image,'dist/'+c.image);art[c.id]={image:c.image,source:donor.source,printing:donor.number,reason:'Clear original scan of the same flag'};}
}
fs.writeFileSync('dist/hundred-art.js',"(function(root){const art="+JSON.stringify(art)+";if(typeof module!=='undefined')module.exports=art;root.BuddyHundredArt=art;})(typeof window!=='undefined'?window:globalThis);\n");
console.log('Display scans',Object.keys(art).length,'missing impacts',missing);if(missing.length)process.exitCode=1;
