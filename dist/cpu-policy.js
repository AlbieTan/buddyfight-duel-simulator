/* Bounded one-ply search. Unknown cards are replaced before any simulation. */
(function(root){
'use strict';
const {C}=typeof module!=='undefined'?require('./cards.js'):root.BuddyCards;
const neutral='td010007';
function cardValue(g,c,owner,slot){
 if(!c)return 0;const s=g.stats(c,owner,slot),d=C[c.id]||{};
 return 3+(s.power||0)/4000+(s.defense||0)/6000+(s.critical||0)*.65+(c.souls?.length||0)*.8+(d.double||d.triple||c.turnDouble?1:0)+(s.penetrate?.4:0)+(c.bypass&&g.p(1-owner).field[1]?(s.critical||0)*1.2:0)+(c.rest?0:.35);
}
function handValue(c){const d=C[c.id]||{};return 2.1+(d.type==='Monster'?Math.min(1,(d.power||0)/15000):0)+(d.counter?.6:0);}
function evaluate(g,owner,known){
 if(g.winner!==null)return g.winner===owner?10000:g.winner===-1?0:-10000;
 const value=i=>{const p=g.p(i);let n=p.life*2.4+Math.min(p.gauge.length,3)*1.1+Math.max(0,p.gauge.length-3)*.35+p.hand.reduce((n,c)=>n+(i===owner&&known.has(c.uid)?handValue(c):1.65),0);
  p.field.forEach((c,slot)=>n+=cardValue(g,c,i,slot));n+=cardValue(g,p.item,i,3);n+=(p.sets?.length||0)*2;
  if(p.item&&p.field[1])n-=1.1;
  if(p.field[1]&&p.life<=4)n+=1;
  if(i===g.active&&['main','attack'].includes(g.phase)&&!g.pending)for(const x of g.attackers())n+=(g.stats(x.card,i,x.slot).critical||0)*(g.p(1-i).field[1]?.35:1.3);
  return n;};return value(owner)-value(1-owner);
}
function publicState(g,owner){
 const data=JSON.parse(JSON.stringify({...g.toJSON(),log:[]}));
 const hidden=c=>({id:neutral,uid:c.uid,rest:false,souls:[]});
 for(const [i,p]of data.players.entries()){
  // Deck composition is known to its owner; its shuffled order is not.
  p.deck=i===owner?p.deck.sort((a,b)=>a.id.localeCompare(b.id)||a.uid-b.uid):p.deck.map(hidden);
  p.gauge=p.gauge.map(hidden);
  if(i!==owner){p.hand=p.hand.map(hidden);if(p.deckDefinition){const {flag,buddy,world}=p.deckDefinition;p.deckDefinition={flag,buddy,world};}p.buddy=p.buddy||neutral;
   for(const c of [...p.field,p.item,...(p.sets||[])].filter(Boolean)){c.souls=(c.souls||[]).map(hidden);delete c.originalId;delete c.searchChoice;}
  }
 }
 return data;
}
function optionScore(g,a,o,owner){
 const d=C[o.id]||{},own=o.owner===owner,action=a.ruleAction||a.ruleContext?.action;
 const cost=o.discardUids?.reduce((n,uid)=>n+handValue(g.p(owner).hand.find(c=>c.uid===uid)||{}),0)||0;
 if(o.discardUids?.length&&String(o.key).startsWith('cost|'))return -cost;
 if(o.key==='skip'||o.key==='done')return -1;
 if(String(o.key).startsWith('spell:'))return 2;
 if(o.zone==='hand'&&(action?.dest==='drop'||/discard/i.test(a.title||'')))return -handValue({id:o.id});
 const beneficial=action?.dest==='hand'||['buff','soul','call','callFrom'].includes(action?.op);
 const harmful=action?.dest==='drop'||['destroy','bounce','bottom','stripSoul'].includes(action?.op)||/destroy|return.*oppos|opposing/i.test(a.title||'');
 return ((harmful?!own:beneficial?own:o.owner===undefined||!own)?1:-1)*(2+(d.power||0)/3000+(d.defense||0)/5000+(d.critical||0)*.5)-cost;
}
function orderedOptions(g,a,owner,limit=6){return [...(a.options||[])].sort((x,y)=>optionScore(g,a,y,owner)-optionScore(g,a,x,owner)||String(x.id||'').localeCompare(String(y.id||''))||String(x.key).localeCompare(String(y.key))).slice(0,limit);}
function settle(g,owner){
 for(let n=0;n<36&&g.pending&&g.winner===null;n++){
  const a=g.pending;
  if(a.type==='attack')g.resolveAttack();
  else if(a.type==='soulguard')g.soulguard(true);
  else if(a.type==='size'){const p=g.p(a.owner),choices=p.field.map((c,slot)=>({c,slot})).filter(x=>x.c&&x.slot!==a.last&&!a.lasts?.includes(x.c.uid)).sort((x,y)=>cardValue(g,x.c,a.owner,x.slot)-cardValue(g,y.c,a.owner,y.slot));if(!choices.length)break;g.dropExcess(choices[0].slot);}
  else if(a.type==='choice'){const option=orderedOptions(g,a,a.owner,1)[0];if(!option)break;g.choose(option.key);}
  else if(a.type==='move')g.choose('skip');
  else g.decline();
 }
}
function plan(g,owner=1){
 if(g.online||g.winner!==null||(g.pending?.owner??g.active)!==owner)return null;
 const commands=[],known=new Set(g.p(owner).hand.map(c=>c.uid)),data=publicState(g,owner),serialized=JSON.stringify(data);
 g=g.constructor.restore(JSON.parse(serialized));const a=g.pending,p=g.p(owner);
 const add=(method,args=[],reason='')=>commands.push({method,args,reason});
 if(a){
  if(a.type==='choice')for(const o of orderedOptions(g,a,owner,10))add('choose',[o.key],'Resolve the effect');
  else if(a.type==='move'){add('choose',['skip'],'Keep position');for(const o of a.options||[])if(o.key!=='skip')add('choose',[o.key],'Reposition');}
  else if(a.type==='size'){p.field.forEach((c,slot)=>{if(c&&slot!==a.last&&!a.lasts?.includes(c.uid))add('dropExcess',[slot],'Keep the strongest field');});}
  else if(a.type==='soulguard'){add('soulguard',[true],'Protect the monster');add('soulguard',[false],'Preserve souls for another use');}
  else add(a.type==='attack'?'resolveAttack':'decline',[],'Save resources');
 }else if(g.phase==='charge'){
  const gauge=p.gauge.length;
  const keep=c=>{const d=C[c.id],copies=p.hand.filter(x=>C[x.id].name===d.name).length;return handValue(c)+(d.type==='Monster'&&!p.field.some(Boolean)?3:0)+(d.type==='Item'&&!p.item?2:0)+(d.counter&&p.life<=4?2:0)+(d.type==='Impact'&&g.p(1-owner).life<=4&&d.cost<=gauge?3:0)-(copies-1)*.7-(d.cost>gauge+2?1.2:0);};
  const card=[...p.hand].sort((x,y)=>keep(x)-keep(y)||x.uid-y.uid)[0];return {method:'charge',args:[gauge>=5||!card?null:card.uid],reason:gauge>=5?'Keep the hand with ample gauge':'Charge a less useful or duplicate card'};
 }else if(g.phase==='attack'){
  add('advance',[],'Keep an unfavorable attack');const attackers=g.attackers(),targets=['fighter',...g.p(1-owner).field.flatMap((c,i)=>c?[i]:[])];
  for(let mask=1;mask<(1<<attackers.length);mask++){const slots=attackers.filter((_,i)=>mask&(1<<i)).map(x=>x.slot);if(g.turn===1&&(slots.length>1||g.attacks))continue;for(const target of targets)add('attack',[slots,target],'Choose a profitable attack');}
 }else if(g.phase==='main'||g.phase==='final')add('advance',[],'Save cards for a better opportunity');
 if(!a||!['choice','move','size','soulguard'].includes(a.type)){
  const spells=p.hand.filter(c=>g.canSpell(c.uid,owner));
  const seenSpells=new Set();
  for(const c of spells){if(C[c.id].name==='Dragoenergy')continue;const identity=c.id+':'+!!c.freeCast;if(seenSpells.has(identity))continue;seenSpells.add(identity);const options=g.spellOptions(c.uid,owner);if(!options.length)add('spell',[c.uid,{owner}],'Use a useful spell');else for(const o of orderedOptions(g,{options},owner))add('spell',[c.uid,{owner,choice:o.key}],'Choose an effective spell target');}
  const energy=spells.filter(c=>C[c.id].name==='Dragoenergy');
  if(energy.length){const options=g.spellOptions(energy[0].uid,owner).filter(o=>o.owner===owner);for(const target of options)for(let n=1;n<=Math.min(energy.length,4);n++)add('spellMany',[energy.slice(0,n).map(c=>({uid:c.uid,choice:target.key})),{owner}],'Use only the Dragoenergy copies needed');}
  for(const b of g.boosterAbilities(owner)){if(!b.options.length)add('ability',[b.slot,b.kind],'Use a useful ability');else for(const o of orderedOptions(g,{options:b.options},owner,4))add('ability',[b.slot,b.kind,o.key],'Choose an effective ability target');}
  if(!a&&g.phase==='main'){
   if(C[p.item?.id]?.effect==='gunrod'&&!p.item.rest)add('ability',[3,'gunrod'],'Use the weapon’s damage ability');
   p.field.forEach((c,slot)=>{if(!c)return;const effect=C[c.id].effect;
    if(effect==='jack'&&p.gauge.length>=2)for(const id of [...new Set(p.deck.filter(c=>C[c.id].overlay&&C[c.id].name.includes('Jackknife')).map(c=>c.id))].sort().slice(0,4))add('evolve',[slot,id],'Evolve Jackknife');
    if(effect==='raid'&&slot!==1&&p.life>2)g.p(1-owner).field.forEach((target,i)=>{if(target)add('raid',[slot,i],'Use Thunder Raid on a valuable target');});
    if(effect==='bypass'&&!c.bypass&&p.gauge.length&&g.p(1-owner).field[1])add('ability',[slot,'bypass'],'Prepare Shadow Maneuver');
    if(effect==='cerberus'){
     if(c.souls.length)for(const target of g.effectTargets('fullfire',owner))add('ability',[slot,'fullfire',target.key],'Use Full Fire');
     else p.field.forEach((ally,i)=>{if(ally&&i!==slot&&C[ally.id].size<=1&&C[ally.id].attribute?.includes('Armorknight'))for(const target of g.effectTargets('fullfire',owner))commands.push({method:'ability',args:[slot,'absorb',String(i)],reason:'Prepare Full Fire',followUp:{method:'ability',args:[slot,'fullfire',target.key]}});});
    }
   });
   const seenCalls=new Set();for(const c of p.hand.filter(c=>C[c.id].type==='Monster'&&g.canCall(c.uid,owner))){if(seenCalls.has(c.id))continue;seenCalls.add(c.id);for(const slot of [0,2,1])if(!p.field[slot]&&(!g.canCallTo||g.canCallTo(c.uid,slot,owner)))add('call',[c.uid,slot,!p.buddyUsed&&C[c.id].name===C[p.buddy]?.name],'Develop the field');}
  }
  if(!a&&g.phase==='final')for(const c of p.hand.filter(c=>C[c.id].type==='Impact'))add('impact',[c.uid],'Finish with an Impact');
  if(a?.type==='attack'||a?.type==='impact')for(const c of g.secretOptions(owner,a.type==='impact'?'moon':'shooting'))add('secret',[c.uid],'Use a defensive Secret Sword');
 }
 let best=null,bestScore=-Infinity;
 for(const command of commands.slice(0,100)){
  try{const trial=g.constructor.restore(JSON.parse(serialized));trial.random=()=>.5;trial[command.method](...command.args);settle(trial,owner);if(command.followUp&&!trial.pending&&trial.winner===null){trial[command.followUp.method](...command.followUp.args);settle(trial,owner);}const score=evaluate(trial,owner,known);
   if(score>bestScore+.03){bestScore=score;best={...command,score};}
  }catch{/* Candidate legality is decided by the existing engine. */}
 }
 return best;
}
const api={plan,publicState,evaluate};root.BuddyCPU=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
