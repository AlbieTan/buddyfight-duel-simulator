import fs from 'node:fs';
import {releases} from './hundred-releases.mjs';
const agent={'User-Agent':'BuddyfightDuelSimulator/1.0 (publisher card catalogue research)'};
const clean=s=>s.replace(/<br\s*\/?\s*>/gi,'\n').replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&nbsp;|&#160;/g,' ').replace(/&#8217;|&#8216;|&apos;/g,"'").replace(/&#8220;|&#8221;|&quot;/g,'"').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)).trim();
fs.mkdirSync('tools/research/hundred',{recursive:true});
for(const release of releases){
 const records=[],missing=[],numbers=Array.from({length:release.count},(_,i)=>String(i+1).padStart(4,'0'));
 for(let n=1;n<=(release.stars||0);n++)numbers.push('☆'.repeat(n-1)+'★'+'☆'.repeat(5-n));
 for(let start=0;start<numbers.length;start+=4){
  await Promise.all(numbers.slice(start,start+4).map(async number=>{
   const no=release.code+'/'+number+'EN',file='tools/research/hundred/'+release.code.toLowerCase()+'-'+number+'.html',url='https://en.fc-buddyfight.com/cardlist/cardDetail/?cardno='+encodeURI(no);
   if(!fs.existsSync(file)||!fs.readFileSync(file,'utf8').includes('class="card_name"')){let response;for(let retry=0;retry<3;retry++){try{response=await fetch(retry?url+'&lang=en':url,{headers:agent,signal:AbortSignal.timeout(12000)});if(response.ok)break;}catch{}await new Promise(r=>setTimeout(r,500*(retry+1)));}if(!response?.ok&&response?.status!==404)throw Error('Could not fetch '+no+' '+response?.status);fs.writeFileSync(file,await response.text());}
   const html=fs.readFileSync(file,'utf8'),name=clean(html.match(/class="card_name">([\s\S]*?)<\/p>/)?.[1]||'');
   if(!name){missing.push(no);return;}
   const fields={};for(const m of html.matchAll(/<th[^>]*>([\s\S]*?)<\/th>\s*<td[^>]*>([\s\S]*?)<\/td>/gi))fields[clean(m[1])]=clean(m[2]);
   records.push({no,name,fields,image:html.match(/<img src="([^"]+)" alt="card"/)?.[1],source:url});
  }));
  if(start%40===0)console.log(release.code,'through',Math.min(start+4,numbers.length));
  await new Promise(r=>setTimeout(r,100));
 }
 const previous='tools/research/'+release.code.toLowerCase()+'-official.json';
 if(fs.existsSync(previous)){const fetched=new Set(records.map(c=>c.no));records.push(...JSON.parse(fs.readFileSync(previous)).filter(c=>!fetched.has(c.no)));}
 records.sort((a,b)=>a.no.localeCompare(b.no));
 fs.writeFileSync('tools/research/'+release.code.toLowerCase()+'-official.json',JSON.stringify(records,null,2)+'\n');
 fs.writeFileSync('tools/research/hundred/'+release.code.toLowerCase()+'-missing.json',JSON.stringify(missing,null,2)+'\n');
 console.log('Verified',release.code,records.length,'missing',missing.length);
}
