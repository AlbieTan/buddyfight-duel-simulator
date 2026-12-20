import fs from 'node:fs';
import {createRequire} from 'node:module';
import {releases,cardId,source} from './hundred-releases.mjs';
import {specs,simpleRule} from './hundred-specs.mjs';
import {textCorrections} from './hundred-text-corrections.mjs';
import {compileHundred} from './hundred-compiler.mjs';
const require=createRequire(import.meta.url),baseline=require('../dist/cards.js').C;
const key=s=>String(s).normalize('NFKC').replace(/[“”]/g,'"').replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim().toLowerCase();
const prior=new Map(Object.values(baseline).filter(c=>!c.number?.startsWith('H-')).map(c=>[key(c.name)+'|'+c.world,c]));
const cards={},sources=[],coverage=[],wiki=JSON.parse(fs.readFileSync('tools/research/hundred-wiki.json')).pages;
for(const release of releases){
 const records=JSON.parse(fs.readFileSync('tools/research/'+release.code.toLowerCase()+'-official.json'));
 if(records.length<release.count)throw Error(release.code+': publisher inventory incomplete ('+records.length+'). Retry fetch before import.');
 const products=JSON.parse(fs.readFileSync('tools/research/tcgplayer-'+(release.alias||release.code)+'.json')).results;
 for(const r of records){
  const f=r.fields,id=cardId(r.no),type=f['Card Type'];
  const corrected=release.code==='H-EB01'?products.find(p=>p.extendedData.some(x=>x.name==='Number'&&key(x.value)===key(r.no)))?.extendedData.find(x=>x.name==='Description')?.value:null;
  let text=(corrected?corrected.replace(/<<([^>]+)>>/g,'《$1》').replace(/<br\s*\/?\s*>/gi,'\n').replace(/<[^>]*>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&'):f['Ability/Effect']||'').normalize('NFKC').replace(/【\[Counter\] 】/g,'[Counter]');
  text=text.replace(/\{\{(Call|Cast|Equip) Cost\|([^{}]*)\}\}/g,(_,k,v)=>'['+k+' Cost] ['+v+']').replace(/\{\{(Counter|Act|Transform|Ride|Omni Lord|Shadow Dive)\}\}/g,'[$1]').replace(/Counterattack If this card is still on the field after an attack, choose a monster that attacked with defense less than or equal to this monster's power, and destroy it[.!]*/g,'[Counterattack]');
  if(release.code==='H-EB01'&&Number(r.no.split('/')[1].replace(/EN$/,''))===58)text=text.replace(/《Hero》/g,'《Superhero》');
  if(release.code==='H-EB01'&&r.no==='H-EB01/0005EN')text=text.replace(/Counterattack If.*$/s,'[Counterattack]');
  if(release.code==='H-BT02'&&r.no==='H-BT02/0105EN')text=text.replace('two or more  monsters','two or more <Generic> monsters');
  text=text.replace(/(^|\n)(Call|Cast|Equip) Cost\]/gi,'$1[$2 Cost]').replace(/\[(Call|Cast|Equip) cost\]/gi,(_,k)=>'['+k+' Cost]');
  text=text.replace(/\[(Call|Cast|Equip) Cost\]\s*(Pay \d+ gauge)\./gi,(_,k,v)=>'['+k[0].toUpperCase()+k.slice(1)+' Cost] ['+v+']');
  text=text.replace(/\{\{Set\|Text\}\}/g,'[Set]').replace(/\{\{AT\|([^|}]+)(?:\|[^}]*)?\}\}/g,'《$1》').replace(/\{\{AN\|([^}]+)\}\}/g,'“$1”').replace(/\{\{Once\|1\}\}/g,'This ability only activates once per turn.').replace(/\{\{Once\|Set\}\}/g,'You may only set one copy of this card.').replace(/\{\{Once\|AN\}\}/g,'You may only use this ability once per turn.').replace(/\{\{Call Cost\}\}/g,'[Call Cost]');
  text=text.replace(/(\[(?:Call|Cast|Equip) Cost\])\s+(Pay[^\n]*?)\]/g,'$1 [$2]');
  if(textCorrections[r.no])text=textCorrections[r.no].text;
  if(!['Monster','Spell','Impact','Item','Flag'].includes(type))throw Error(r.no+': unknown card type '+type);
  const world=type==='Flag'?r.name:!f.World||f.World==='-'?'Hundred Demons':f.World.replace(/\bworld\b/i,'World');
  const costText=text.match(/\[(?:Call|Cast|Equip)\s*Cost\]\s*(?:"[^"]*"\s*)?\[([^\]]*)\]/)?.[1]||'';
  // A keyword in another ability's explanation is not innate: Dragonarms grant
  // Move/Penetrate to their host; Boosted Dragon only gains Move with a Fist.
  const keywords=text.replace(/\[(?:Call|Cast|Equip)\s*Cost\]\s*(?:"[^"]*"\s*)?\[[^\]]*\]/g,'').replace(/\[(?:Transform|Ride)\]\s*\[(?=(?:Pay|Put|Discard|Return|Drop|You)\b)[^\]]*\]/g,'').replace(/\[(?:Transform|Ride)\]/g,'').replace(/\([^)]*\)/g,'').replace(/\[Lifelink\s*\d+\]/g,'').split(/\r?\n/).filter(line=>/^\s*(?:■\s*)?(?:\[(?:Move|Double Attack|Triple Attack|Penetrate|Soulguard|Counterattack)\]\s*)+[.!]?\s*$/.test(line)).join(' ');
  const strippedCost=costText.replace(/Pay\s*\d+\s*(?:gauge|life)/gi,'').replace(/Put the top (?:(?:one|two|three|1|2|3) cards?|card) (?:from |of )?your deck into this (?:card|monster)'s soul/gi,'').replace(/\[(?:Move|Double Attack|Triple Attack|Penetrate|Soulguard|Counterattack)\]/g,'').replace(/\([^)]*\)/g,'').replace(/[\s\[\]&.,]/g,'');
  const body=text.replace(/■?\s*\[(?:Call|Cast|Equip)\s*Cost\]\s*\[[^\]]*\]/g,'').replace(/\[(?:Move|Double Attack|Triple Attack|Penetrate|Soulguard|Counterattack)\]/g,'').replace(/\([^)]*\)/g,'').replace(/[■\s.\-]/g,'');
  const old=prior.get(key(r.name)+'|'+world),spec=specs[release.code+'/'+Number(r.no.split('/')[1].replace(/EN$/,''))]||compileHundred(text,type,r.name);
  const vanilla=['Monster','Item'].includes(type)&&!strippedCost&&!body;
  let rules=old?.rules?structuredClone(old.rules):spec?structuredClone(spec):null;
  if(type==='Impact'&&rules?.spell){rules.impact??=rules.spell;if(!rules.counterImpact)delete rules.spell;}
  if(/\[Omni Lord\]/.test(text))rules={...rules,omniLord:true};
  if(type==='Flag')rules={...rules,...(r.name==='Dragon Ein'?{deckPermission:'dragon',initialLife:12,initialHand:4}:r.name==='Parade of Hundred Demons'?{deckPermission:'hundred'}:{})};
  // Explicit spec costs must be implemented; keyword-only monsters do not hide costs.
  const ready=!!old&&old.automation!=='pending'||!!spec||vanilla||type==='Flag';
  const product=products.find(p=>p.extendedData.some(x=>x.name==='Number'&&key(x.value).replace(/em$/,'en').replace('h-eb02/0068en','h-eb02/0064en')===key(r.no))&&!/\(SP\)/.test(p.name))||products.find(p=>key(p.name.replace(/ \([^)]*\)$/,''))===key(r.name));
  const archived='https://en.fc-buddyfight.com/wordpress/wp-content/images/cardlist/s/'+release.code.toLowerCase().replace('-','').replace(/([a-z]+)(\d+)$/,'$1_$2')+'_'+r.no.split('/')[1].replace(/EN$/,'')+'.png';
  const original=r.supplement?(/\/\d+EN$/.test(r.no)?archived:product?.imageUrl?.replace('_200w','_400w')):new URL(r.image,r.source).href,image='assets/'+release.code.toLowerCase()+'/'+id+'.jpg';
  cards[id]={id,number:r.no,name:r.name,type,world,attribute:(f.Attribute||'').replace(/\s+/g,' ').trim(),size:type==='Monster'?Number(f.Size):undefined,power:Number(f.Power)||0,defense:Number(f.Defense)||0,critical:Number(f.Critical)||0,cost:old?.cost??Number(costText.match(/Pay\s*(\d+) gauge/i)?.[1]||0),costLife:old?.costLife??Number(costText.match(/Pay\s*(\d+) life/i)?.[1]||0),text,effect:old?.effect||spec?.legacy||(rules?'expansion':''),counter:/\[Counter\]/.test(text),guard:old?.guard??/\[Soulguard\s*\]/.test(keywords),double:old?.double??/\[Double Attack\]/.test(keywords),triple:old?.triple??/\[Triple Attack\]/.test(keywords),penetrate:old?.penetrate??/\[Penetrate\]/.test(keywords),move:old?.move??/\[Move\]/.test(keywords),overlay:old?.overlay||false,soul:/top (?:two|2) cards/.test(costText)?2:/top (?:three|3) cards/.test(costText)?3:/top card/.test(costText)?1:0,intrinsicCounterattack:old?.intrinsicCounterattack??/\[Counterattack\s*\]/.test(keywords),setSpell:/\[Set\]/.test(text),automation:ready?'ready':'pending',rules,image,source:textCorrections[r.no]?.source||r.source};
  sources.push({id,number:r.no,source:r.source,image,original,alternate:product?.imageUrl,wikiFile:r.supplement?r.image:wiki[r.name]?.text?.match(/^\|image[ \t]*=[ \t]*(.*)$/m)?.[1]?.trim(),rights:'© Bushiroad and credited artists. Original scan unchanged.'});
  coverage.push({id,number:r.no,name:r.name,status:ready?'ready':'pending',basis:old?'same-name reprint':spec?'explicit rules':vanilla?'printed keywords and cost':type==='Flag'?'flag permission':'requires effect implementation'});
  if(ready&&!prior.has(key(r.name)+'|'+world))prior.set(key(r.name)+'|'+world,cards[id]);
 }
 console.log(release.code,records.length,'records');
}
fs.writeFileSync('dist/hundred-data.js',"/* Verified English Hundred catalogue. Unsupported effects remain unavailable for duels. */\n(function(root){const cards="+JSON.stringify(cards)+",sets="+JSON.stringify(releases.map(({code,name})=>({code,name})))+";const api={cards,sets};if(typeof module!=='undefined')module.exports=api;root.BuddyHundred=api;})(typeof window!=='undefined'?window:globalThis);\n");
fs.writeFileSync('tools/research/hundred-artwork-sources.json',JSON.stringify(sources,null,2)+'\n');
fs.writeFileSync('tools/research/hundred-rule-coverage.json',JSON.stringify({source,releases,cards:coverage},null,2)+'\n');
console.log('Total',coverage.length,'ready',coverage.filter(c=>c.status==='ready').length,'pending',coverage.filter(c=>c.status==='pending').length);
