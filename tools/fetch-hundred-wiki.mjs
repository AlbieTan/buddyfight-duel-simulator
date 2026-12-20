import fs from 'node:fs';
import crypto from 'node:crypto';
import {releases} from './hundred-releases.mjs';
import {aliases} from './hundred-wiki-aliases.mjs';
fs.mkdirSync('tools/research/hundred',{recursive:true});
const names=[...new Set([...releases.flatMap(r=>JSON.parse(fs.readFileSync('tools/research/tcgplayer-'+(r.alias||r.code)+'.json')).results.filter(p=>p.extendedData.some(x=>x.name==='Number')).map(p=>p.name.replace(/ \((?:SP|RRR|RR|R|U|C|BR|SEC|Secret|Foil|Parallel)[^)]*\)$/i,''))),...Object.values(aliases)])];
const pages={};
for(let start=0;start<names.length;start+=20){
 const titles=names.slice(start,start+20),batch=crypto.createHash('sha256').update(titles.join('|')).digest('hex').slice(0,12),file='tools/research/hundred/wiki-'+start+'-'+batch+'.json';
 if(!fs.existsSync(file)){
  const url='https://buddyfight.fandom.com/api.php?'+new URLSearchParams({action:'query',prop:'revisions',rvprop:'content',rvslots:'main',format:'json',redirects:'1',titles:titles.join('|')});
  const response=await fetch(url,{headers:{'User-Agent':'BuddyfightDuelSimulator/1.0 (fan card catalogue; attribution retained)'},signal:AbortSignal.timeout(30000)});
  if(!response.ok)throw Error(response.status+' '+start);const data=await response.json();if(data.error)throw Error(JSON.stringify(data.error));fs.writeFileSync(file,JSON.stringify(data));
 }
 const data=JSON.parse(fs.readFileSync(file));
 for(const p of Object.values(data.query?.pages||{}))if(p.revisions)pages[p.title]={title:p.title,text:p.revisions[0].slots?.main?.['*']||p.revisions[0]['*'],source:'https://buddyfight.fandom.com/wiki/'+encodeURIComponent(p.title.replaceAll(' ','_'))};
 for(const redirect of data.query?.redirects||[])if(pages[redirect.to])pages[redirect.from]=pages[redirect.to];
 console.log(Math.min(start+20,names.length)+'/'+names.length);await new Promise(r=>setTimeout(r,200));
}
for(const [name,title]of Object.entries(aliases))if(pages[title])pages[name]=pages[title];
fs.writeFileSync('tools/research/hundred-wiki.json',JSON.stringify({attribution:'Future Card Buddyfight Wiki contributors, CC BY-SA; see each source page for revision history.',pages},null,2)+'\n');
console.log('Saved',Object.keys(pages).length,'pages');
