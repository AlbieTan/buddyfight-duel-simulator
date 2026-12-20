// Fill publisher outages from attributed wiki CardTable records, only when the
// English printing number is explicitly present on the card's source page.
import fs from 'node:fs';
import {releases} from './hundred-releases.mjs';
const wiki=JSON.parse(fs.readFileSync('tools/research/hundred-wiki.json'));
const clean=s=>s.replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g,'$2').replace(/\[\[([^\]]+)\]\]/g,'$1').replace(/<br\s*\/?\s*>/gi,'\n').replace(/<[^>]*>/g,'').replace(/'''?/g,'').replace(/&amp;/g,'&').trim();
const templates=s=>s.replace(/\{\{(Move|DoubleAttack|TripleAttack|Penetrate|Soulguard|Counterattack|Crossnize|OmniLord)(?:\|[^{}]*)?\}\}/gi,(_,k)=>'['+({doubleattack:'Double Attack',tripleattack:'Triple Attack',omnilord:'Omni Lord'}[k.toLowerCase()]||k)+']');
const report=[];
const productsFor=r=>JSON.parse(fs.readFileSync('tools/research/tcgplayer-'+(r.alias||r.code)+'.json')).results;
const productName=p=>p.name.replace(/ \((?:SP|RRR|RR|R|U|C|BR|SEC|Secret|Foil|Parallel)[^)]*\)$/i,'');
for(const r of releases){
 const file='tools/research/'+r.code.toLowerCase()+'-official.json',records=JSON.parse(fs.readFileSync(file)).filter(c=>!c.supplement),known=new Set(records.map(c=>c.no));
 const retail=productsFor(r);
 for(const p of Object.values(wiki.pages)){
  const f={};for(const m of p.text.matchAll(/^\|[ \t]*([^=\n]+?)[ \t]*=[ \t]*(.*)$/gm))f[m[1].trim()]=m[2].trim();
  let numbers=[...new Set(((Object.entries(f).filter(([k])=>/^set\d+$/.test(k)).map(([,v])=>v).join(' ')).match(new RegExp(r.code+'/[0-9★☆]+(?:EN)?','g'))||[]).map(n=>n.replace(/EN$/,'').replace(/\/(\d+)$/,(_,v)=>'/'+v.padStart(4,'0'))+'EN'))];
  for(const product of retail.filter(product=>wiki.pages[productName(product)]?.title===p.title)){
   const number=product.extendedData.find(x=>x.name==='Number')?.value?.replace(/EM$/,'EN');
   if(number&&new RegExp('^'+r.code+'/[0-9]+EN$').test(number)&&!numbers.includes(number)&&number!=='H-EB02/0068EN')numbers.push(number);
  }
  numbers=numbers.map(no=>no==='H-EB02/0068EN'?'H-EB02/0064EN':no).filter(no=>{
   const product=retail.find(product=>product.extendedData.some(x=>x.name==='Number'&&x.value.replace('H-EB02/0068EN','H-EB02/0064EN')===no));
   const expected=product&&wiki.pages[productName(product)];
   return !expected||expected.title===p.title;
  });
  for(const no of numbers){if(known.has(no))continue;
   const fields={'Card No.':no,'Card Type':f.type,World:clean(f.world||'-'),Attribute:Object.entries(f).filter(([k])=>/^attribute\d+$/.test(k)).map(([,v])=>clean(v)).join(' / '),Size:f.size||'-',Power:f.power||'-',Defense:f.defense||'-',Critical:f.critical||'-','Ability/Effect':clean(templates(f.ability||'-'))};
   if(!fields['Card Type'])continue;
   const product=retail.find(product=>wiki.pages[productName(product)]?.title===p.title&&product.extendedData.some(x=>x.name==='Number'&&x.value.replace(/EM$/,'EN')===no));
   const printed=product?.extendedData.find(x=>x.name==='Description')?.value;
   if(printed)fields['Ability/Effect']=clean(printed);
   records.push({no,name:p.title,fields,image:f.image,source:p.source,supplement:true});known.add(no);
  }
 }
 for(const product of retail){const name=productName(product),no=product.extendedData.find(x=>x.name==='Number')?.value;if(!no||known.has(no)||!/^H-[A-Z0-9]+\/\d+EN$/.test(no)||!['Dragon World','Star Dragon World'].includes(name))continue;records.push({no,name,fields:{'Card Type':'Flag',World:name,Attribute:'-', 'Ability/Effect':'You may use <'+name+'> and <Generic> cards.'},image:product.imageUrl,source:product.url,supplement:true});known.add(no);}
 for(const product of retail){
  const serial=product.extendedData.find(x=>x.name==='Number')?.value||'',index=Number(serial.match(/(?:STAR)(\d)/i)?.[1]||serial.match(/\/(\d)Star/i)?.[1]);
  if(!index)continue;const no=r.code+'/'+'☆'.repeat(index-1)+'★'+'☆'.repeat(5-index)+'EN';if(known.has(no))continue;
  const name=product.name.replace(/ \([^)]*\)$/,'');records.push({no,name,fields:{'Card Type':'Flag',World:name,Attribute:'-','Ability/Effect':name==='Dragon Ein'?'You may use cards with Dragon in their attribute, and Generic cards. Your initial hand is four cards, gauge two and life 12.':'You may use <'+name+'> and <Generic> cards.'},image:product.imageUrl,source:product.url,supplement:true});known.add(no);
 }
 records.sort((a,b)=>a.no.localeCompare(b.no));fs.writeFileSync(file,JSON.stringify(records,null,2)+'\n');
 report.push({code:r.code,records:records.length,publisher:records.filter(c=>!c.supplement).length,wiki:records.filter(c=>c.supplement).length});
}
fs.writeFileSync('tools/research/hundred-source-coverage.json',JSON.stringify({attribution:wiki.attribution,releases:report},null,2)+'\n');console.log(report);
