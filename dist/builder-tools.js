/* Catalogue helpers and portable recipes, independent of live fights or storage. */
(function(root){
'use strict';
const rules=typeof module!=='undefined'?require('./deck-rules.js'):root.BuddyDecks;
const {C}=typeof module!=='undefined'?require('./cards.js'):root.BuddyCards;
const MAX_IMPORT_BYTES=256*1024,format='buddyfight-deck';
const effects=[['All','Any effect'],['counter','Counter'],['crossnize','Crossnize'],['thunderMine','Thunder Mine'],['omniLord','Omni Lord'],['move','Move'],['double','Double Attack'],['penetrate','Penetrate'],['soulguard','Soulguard'],['set','Set spell'],['draw','Draw (card text)'],['destroy','Destroy (card text)'],['life','Gain life (card text)']];
const printings=new Map();
for(const c of Object.values(C)){if(!c.number)continue;const id=rules.canonicalId(c.id);if(!printings.has(id))printings.set(id,[]);printings.get(id).push(c);}
function effectMatches(c,effect){const t=c.text||'';switch(effect){
 case 'counter':return !!c.counter||/\[Counter\]|【Counter】/i.test(t);
 case 'crossnize':return !!c.rules?.crossnize||/Crossnize/i.test(t);
 case 'thunderMine':return !!c.rules?.thunderMine||/Thunder Mine/i.test(t);
 case 'omniLord':return !!c.rules?.omniLord||/Omni Lord/i.test(t);
 case 'move':return !!c.move||/\bMove\b/i.test(t);
 case 'double':return !!c.double||/Double Attack/i.test(t);
 case 'penetrate':return !!c.penetrate||/Penetrate/i.test(t);
 case 'soulguard':return /Soulguard/i.test(t);
 case 'set':return !!c.setSpell||/\[Set\]|【Set】/i.test(t);
 case 'draw':return /\bdraw\b/i.test(t);
 case 'destroy':return /\bdestroy\b/i.test(t);
 case 'life':return /gain\s+(?:\d+|one|two|three)\s+life|life\s*\+/i.test(t);
 default:return true;
}}
function comparator(sort='name'){const name=(a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id);return (a,b)=>{
 if(sort==='size')return (a.size??Infinity)-(b.size??Infinity)||name(a,b);
 if(sort==='cost')return (a.cost||0)-(b.cost||0)||name(a,b);
 if(sort==='power')return (b.power||0)-(a.power||0)||name(a,b);
 if(sort==='number')return (a.number||'').localeCompare(b.number||'')||name(a,b);
 return name(a,b);
};}
function printing(id,set='All'){return (set!=='All'?(printings.get(id)||[]).find(p=>p.number.startsWith(set+'/')):null)||C[id];}
const attributes=c=>String(c.attribute||'').normalize('NFKC').split(/\s*\/\s*/).map(s=>s.trim()).filter(s=>s&&s!=='-');
function addReason(id,deck){
 const c=C[id];if(!c||c.type==='Flag')return 'Choose an available draw card.';
 if(!rules.compatible(id,deck.flag))return 'Not playable with '+(C[deck.flag]?.name||'this flag')+'.';
 const count=deck.recipe.reduce((n,r)=>n+(rules.nameKey(C[r.id]?.name)===rules.nameKey(c.name)?r.count:0),0);
 if(c.rules?.omniLord&&c.world!==C[deck.flag]?.world&&count>=1)return 'Off-world Omni Lord: one copy per name.';
 if(c.effect==='mybuddy'&&count>=1)return 'My Buddy! is limited to one draw-deck copy.';
 if(count>=4)return 'Four-copy limit reached across all printings; the separate buddy is excluded.';
 const buddyCount=deck.recipe.reduce((n,r)=>n+(rules.nameKey(C[r.id]?.name)===rules.nameKey(C[deck.buddy]?.name)?r.count:0),0),myBuddy=deck.recipe.some(r=>C[r.id]?.effect==='mybuddy'&&r.count>0);
 if(c.effect==='mybuddy'&&buddyCount>=4)return 'My Buddy! needs fewer than four draw-deck copies of your buddy.';
 if(myBuddy&&rules.nameKey(c.name)===rules.nameKey(C[deck.buddy]?.name)&&count>=3)return 'With My Buddy!, keep fewer than four draw-deck copies of your buddy.';
 return '';
}
function catalogue({query='',type='All',set='All',world='',effect='All',attribute='',size='All',cost='All',sort='name',flag,compatibleOnly=true}={}){
 const words=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 return rules.catalogue.filter(c=>c.type!=='Flag'&&(!compatibleOnly||rules.compatible(c.id,flag))&&(!world||c.world===world||c.world==='Generic')&&(type==='All'||c.type===type)&&(set==='All'||(printings.get(c.id)||[]).some(p=>p.number.startsWith(set+'/')))&&effectMatches(c,effect)&&(!attribute||attributes(c).includes(attribute))&&(size==='All'||c.type==='Monster'&&(size==='3+'?c.size>=3:c.size===Number(size)))&&(cost==='All'||(cost==='3+'?(c.cost||0)>=3:(c.cost||0)===Number(cost)))&&words.every(w=>[c.name,c.attribute,c.text,...(printings.get(c.id)||[]).map(p=>p.number)].join(' ').toLowerCase().includes(w))).sort(sort==='number'?(a,b)=>comparator(sort)(printing(a.id,set),printing(b.id,set)):comparator(sort));
}
function statistics(recipe){
 const types={Monster:0,Spell:0,Item:0,Impact:0},sizes=[0,0,0,0],costs=[0,0,0,0];let total=0,gauge=0;
 for(const r of recipe||[]){const c=C[r.id];if(!c||!Object.hasOwn(types,c.type)||!Number.isSafeInteger(r.count)||r.count<1)continue;total+=r.count;types[c.type]+=r.count;if(c.type==='Monster')sizes[Math.min(3,Math.max(0,c.size||0))]+=r.count;const cost=Math.max(0,Number(c.cost)||0);costs[Math.min(3,cost)]+=r.count;gauge+=cost*r.count;}
 return {total,types,sizes,costs,averageCost:total?gauge/total:0};
}
function parse(text){
 if(typeof text!=='string'||text.length>MAX_IMPORT_BYTES)throw Error('Choose a deck JSON file under 256 KB.');
 let file;try{file=JSON.parse(text.replace(/^\uFEFF/,''));}catch{throw Error('This is not valid JSON. Choose a file exported from this deck builder.');}
 if(file?.format!==format||file.version!==1||!file.deck)throw Error('Choose a Buddyfight deck export (version 1).');
 const d=file.deck,name=typeof d.name==='string'?d.name.trim():'';
 if(!name||name.length>60)throw Error('The deck name must contain 1–60 characters.');
 const flag=rules.canonicalId(d.flag),buddy=d.buddy===''?'':rules.canonicalId(d.buddy);
 if(!rules.flags.includes(flag))throw Error('The file needs an available world flag.');
 if(buddy!==''&&(!buddy||C[buddy].type!=='Monster'&&!C[buddy].rules?.canBuddy))throw Error('The file contains an unavailable buddy.');
 if(!Array.isArray(d.recipe)||d.recipe.length>rules.catalogue.length)throw Error('The file contains an invalid card list.');
 const counts=new Map();
 for(const row of d.recipe){const id=rules.canonicalId(row?.id);if(!id||C[id].type==='Flag')throw Error('The file contains an unavailable draw card.');if(!Number.isSafeInteger(row.count)||row.count<1||row.count>4)throw Error('Card quantities must be whole numbers from 1 to 4.');counts.set(id,(counts.get(id)||0)+row.count);if(counts.get(id)>4)throw Error('The file has more than four copies of '+C[id].name+'.');}
 return {name,flag,buddy,recipe:[...counts].map(([id,count])=>({id,count}))};
}
function serialize(deck){
 const file={format,version:1,deck:{name:deck.name?.trim()||'Untitled deck',flag:deck.flag,buddy:deck.buddy||'',recipe:deck.recipe.map(r=>({id:r.id,number:C[r.id]?.number,count:r.count}))}};
 const text=JSON.stringify(file,null,2);parse(text);return text;
}
const api={effects,attributes,addReason,comparator,printing,catalogue,statistics,parse,serialize,MAX_IMPORT_BYTES};
if(typeof module!=='undefined')module.exports=api;else root.BuddyBuilderTools=api;
})(typeof window!=='undefined'?window:globalThis);
