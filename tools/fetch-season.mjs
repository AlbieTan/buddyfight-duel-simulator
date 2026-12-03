import fs from 'node:fs';
const releases=[['BT02','Cyber Ninja Squad',1754,105],['EB01','Immortal Entities',1751,48],['BT03',"Drum’s Adventures",1753,105],['EB02','Great Clash!! Dragon VS Danger',1741,48],['BT04','Darkness Fable',1752,105],['BT05','Break to the Future',1739,135],['PP01','Golden Buddy Pack ver.E',1767,62]];
const clean=s=>s.replace(/<br\s*\/?\s*>/gi,'\n').replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&#8217;|&#8216;/g,"'").replace(/&#8220;|&#8221;|&quot;/g,'"').replace(/&[^;]+;/g,' ').trim();
for(const [code,name,group,count]of releases){
 const dir='tools/research/'+code.toLowerCase();fs.mkdirSync(dir,{recursive:true});const productFile='tools/research/tcgplayer-'+code+'.json';
 if(!fs.existsSync(productFile)){const r=await fetch('https://tcgcsv.com/tcgplayer/19/'+group+'/products',{headers:{'User-Agent':'BuddyfightDuelSimulator-CardCatalogue/1.0 (research asset import)'}});if(!r.ok)throw Error(code+' catalogue '+r.status);fs.writeFileSync(productFile,await r.text());}
 const records=[];for(let start=1;start<=count;start+=4){await Promise.all(Array.from({length:Math.min(4,count-start+1)},(_,j)=>start+j).map(async n=>{
  const no=code+'/'+String(n).padStart(4,'0')+'EN',file=dir+'/'+String(n).padStart(4,'0')+'.html',url='https://en.fc-buddyfight.com/cardlist/cardDetail/?cardno='+encodeURIComponent(no);
  if(!fs.existsSync(file)){const r=await fetch(url);if(!r.ok)throw Error(no+' '+r.status);fs.writeFileSync(file,await r.text());}
  const h=fs.readFileSync(file,'utf8'),fields={};for(const m of h.matchAll(/<th[^>]*>([\s\S]*?)<\/th>\s*<td[^>]*>([\s\S]*?)<\/td>/gi))fields[clean(m[1])]=clean(m[2]);
  const record={no,name:clean(h.match(/class="card_name">([\s\S]*?)<\/p>/)?.[1]||''),fields,image:h.match(/<img src="([^"]+)" alt="card"/)?.[1],source:url};if(!record.name)throw Error('Missing publisher record '+no);records.push(record);
 }));if(start%20===1)console.log(code,'through',Math.min(start+3,count));}
 records.sort((a,b)=>a.no.localeCompare(b.no));fs.writeFileSync('tools/research/'+code.toLowerCase()+'-official.json',JSON.stringify(records,null,2));console.log('Verified',code,name,records.length);
}
