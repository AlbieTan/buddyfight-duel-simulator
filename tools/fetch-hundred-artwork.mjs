import fs from 'node:fs';
const file='tools/research/hundred-artwork-sources.json',sources=JSON.parse(fs.readFileSync(file)),missing=[];
async function download(url,path){if(!url)return false;try{const r=await fetch(url,{signal:AbortSignal.timeout(15000)});if(!r.ok||!r.headers.get('content-type')?.startsWith('image/'))return false;const data=Buffer.from(await r.arrayBuffer());if(data.length<1000)return false;fs.writeFileSync(path,data);return true;}catch{return false;}}
for(let i=0;i<sources.length;i+=4){
 await Promise.all(sources.slice(i,i+4).map(async s=>{
  const path='dist/'+s.image;fs.mkdirSync(path.slice(0,path.lastIndexOf('/')),{recursive:true});if(fs.existsSync(path))return;
  for(const url of [s.original,s.alternate])if(await download(url,path)){s.downloadedFrom=url;return;}
  if(s.wikiFile&&!/^https?:/.test(s.wikiFile))try{
   const r=await fetch('https://buddyfight.fandom.com/api.php?'+new URLSearchParams({action:'query',titles:'File:'+s.wikiFile,prop:'imageinfo',iiprop:'url',format:'json'}),{signal:AbortSignal.timeout(15000)}),data=await r.json(),url=Object.values(data.query?.pages||{})[0]?.imageinfo?.[0]?.url;
   if(await download(url,path)){s.downloadedFrom=url;return;}
  }catch{}
  missing.push(s.id);
 }));
 if(i%40===0)console.log(Math.min(i+4,sources.length)+'/'+sources.length,'missing',missing.length);
 await new Promise(r=>setTimeout(r,120));
}
fs.writeFileSync(file,JSON.stringify(sources,null,2)+'\n');fs.writeFileSync('tools/research/hundred-artwork-missing.json',JSON.stringify(missing,null,2)+'\n');console.log('Missing',missing.length);if(missing.length)process.exitCode=1;
