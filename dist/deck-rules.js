/* Shared custom-deck validation. The server trusts card IDs and quantities only. */
(function(root){
'use strict';
const {C,DECKS}=typeof module!=='undefined'?require('./cards.js'):root.BuddyCards;
const nameKey=s=>String(s).normalize('NFKC').replace(/[“”]/g,'"').replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim().toLowerCase();
const catalogue=Object.values(C).filter(c=>c.number);
const canonical=new Map();
for(const c of catalogue){const key=nameKey(c.name)+'|'+c.world;if(!canonical.has(key))canonical.set(key,c.id);}
const canonicalId=id=>C[id]?.number?canonical.get(nameKey(C[id].name)+'|'+C[id].world):null;
const flags=[...new Map(catalogue.filter(c=>c.type==='Flag').map(c=>[c.world,canonicalId(c.id)])).values()];
const nativeCompatible=(id,flag)=>!!C[id]&&!!C[flag]&&(C[id].world==='Generic'||(C[flag].rules?.deckPermission==='dragon'?/dragon/i.test(C[id].attribute||''):C[flag].rules?.deckPermission==='hundred'?C[id].attribute?.includes('Hundred Demons'):C[id].world===C[flag].world));
const compatible=(id,flag)=>nativeCompatible(id,flag)||!!C[flag]&&!!C[id]?.rules?.omniLord;
const initialSetup=flag=>({life:C[flag]?.rules?.initialLife||10,hand:C[flag]?.rules?.initialHand||6,gauge:2});
function validate(input){
 const errors=[],counts=new Map(),names=new Map();let total=0;
 const name=typeof input?.name==='string'?input.name.trim():'';
 if(!name||name.length>60)errors.push('Give your deck a name of 1–60 characters.');
 const flag=canonicalId(input?.flag),buddy=canonicalId(input?.buddy);
 if(!flags.includes(flag))errors.push('Choose an available world flag.');
 if(!buddy||C[buddy].type!=='Monster'&&!C[buddy].rules?.canBuddy)errors.push('Choose a monster as your buddy.');
 else if(flag&&!compatible(buddy,flag))errors.push('Choose a buddy that can be played with your flag.');
 if(!Array.isArray(input?.recipe)||input.recipe.length>catalogue.length)errors.push('The card list is not valid.');
 else for(const row of input.recipe){
  const id=canonicalId(row?.id),n=row?.count;
  if(!id||C[id].type==='Flag'){errors.push('The draw deck contains an unavailable card or a flag.');continue;}
  if(!Number.isSafeInteger(n)||n<1||n>4){errors.push('Card quantities must be whole numbers from 1 to 4.');continue;}
  if(C[id].automation==='pending')errors.push(C[id].name+' has rules still being implemented.');counts.set(id,(counts.get(id)||0)+n);total+=n;
  const key=nameKey(C[id].name);names.set(key,(names.get(key)||0)+n);
  if(flag&&!compatible(id,flag))errors.push(C[id].name+' cannot be played with this flag. Use world-compatible cards in this builder.');
 }
 if(total<50)errors.push('Add '+(50-total)+' more '+(50-total===1?'card':'cards')+' to reach the 50-card minimum.');
 for(const [key,n]of names)if(n>4)errors.push('Use at most four copies of '+catalogue.find(c=>nameKey(c.name)===key).name+', across all printings.');
 for(const [id,n]of counts)if(C[id].rules?.omniLord&&C[id].world!==C[flag]?.world&&n>1)errors.push('Use at most one copy of '+C[id].name+' with a flag of a different world.');
 const myBuddy=names.get(nameKey('My Buddy!'))||0,buddies=buddy?(names.get(nameKey(C[buddy].name))||0):0;
 if(myBuddy>1)errors.push('You may include only one My Buddy! in the draw deck.');
 if(myBuddy&&buddies>=4)errors.push('My Buddy! requires fewer than four copies of your buddy in the draw deck.');
 const base=Object.values(DECKS).find(d=>d.world===C[flag]?.world)?.id||'td01';
 const definition={id:typeof input?.id==='string'&&/^custom-[a-zA-Z0-9-]{1,80}$/.test(input.id)?input.id:'custom-deck',name,flag,buddy,world:C[flag]?.world,base,custom:true,code:'Saved',description:'Your custom deck',recipe:[...counts].map(([id,count])=>({id,count}))};
 return {valid:!errors.length,errors:[...new Set(errors)],total,definition};
}
function resolve(input){if(typeof input==='string'){if(!Object.hasOwn(DECKS,input))throw Error('Choose an available deck.');return DECKS[input];}const result=validate(input);if(!result.valid)throw Error(result.errors.join(' '));return result.definition;}
const api={validate,resolve,canonicalId,compatible,nativeCompatible,initialSetup,flags,nameKey,catalogue:[...canonical.values()].map(id=>C[id])};
if(typeof module!=='undefined')module.exports=api;root.BuddyDecks=api;
})(typeof window!=='undefined'?window:globalThis);
