/* Dragoenergy's printed simultaneous-casting exception; each card keeps its own target. */
(function(root){
'use strict';
const node=typeof module!=='undefined';
const {Duel:Base}=node?require('./timing-engine.js'):root.BuddyDuel;
const {C}=node?require('./cards.js'):root.BuddyCards;
class Duel extends Base {
 static restore(data){const g=super.restore(data);Object.setPrototypeOf(g,Duel.prototype);return g;}
 isDragoenergy(c){return C[c?.id]?.name==='Dragoenergy'&&this.cardDefinition(c).effect==='energy';}
 isSpellNullifier(c){return C[c?.id]?.effect==='abra'||!!this.rule(c).cancelSpell;}
 batchRole(battle,owner){return owner===(battle.actor??1-(battle.defender??battle.owner))?'attacker':'defender';}
 batchUsage(b){return {attacker:!!(b.attackerCounterUsed||b.attackerWindow&&b.counterUsed),defender:!!(b.attackerWindow?b.defenderCounterUsed:b.counterUsed)};}
 replyBattle(a,owner){return {...a.batch.battle,owner,attackerWindow:this.batchRole(a.batch.battle,owner)==='attacker',counterUsed:false,defenderCounterUsed:a.batch.used.defender,batchReplyProxy:true};}
 withReplyBattle(a,owner,fn){const previous=this.pending;this.pending=this.replyBattle(a,owner);try{return fn();}finally{this.pending=previous;}}
 validateSpell(uid,owner){
  const a=this.pending,c=this.p(owner).hand.find(c=>c.uid===uid);
  if(!a?.batch)return super.validateSpell(uid,owner);
  this.require(a.owner===owner&&!a.batch.used[this.batchRole(a.batch.battle,owner)],'Your Counter opportunity has already been used.');
  if(this.isSpellNullifier(c))return super.validateSpell(uid,owner);
  return this.withReplyBattle(a,owner,()=>({...super.validateSpell(uid,owner),a}));
 }
 spellOptions(uid,owner=this.pending?.owner??this.active){
  const a=this.pending,c=this.p(owner).hand.find(c=>c.uid===uid);
  if(!a?.batch)return super.spellOptions(uid,owner);
  if(this.isSpellNullifier(c))return a.batch.records.map((r,i)=>({key:'spell:'+r.c.uid,id:r.c.id,label:'Dragoenergy '+(i+1)+' → '+C[r.target.id].name}));
  return this.withReplyBattle(a,owner,()=>super.spellOptions(uid,owner));
 }
 boosterAbilities(owner=this.pending?.owner??this.active){
  const a=this.pending;
  if(!a?.batch)return super.boosterAbilities(owner);
  if(owner!==a.owner||a.batch.used[this.batchRole(a.batch.battle,owner)])return [];
  const out=super.boosterAbilities(owner),battle=this.withReplyBattle(a,owner,()=>super.boosterAbilities(owner));
  return [...out,...battle.filter(b=>!out.some(a=>a.slot===b.slot&&a.kind===b.kind))];
 }
 spell(uid,opts={}){
  const owner=opts.owner??this.pending?.owner??this.active,c=this.p(owner).hand.find(c=>c.uid===uid),a=this.pending;
  if(this.isDragoenergy(c))return this.spellMany([{uid,choice:opts.choice}],{owner});
  if(!a?.batch)return super.spell(uid,opts);
  this.validateSpell(uid,owner);
  if(this.isSpellNullifier(c)){
   const chosen=a.batch.records.find(r=>'spell:'+r.c.uid===opts.choice);
   this.require(chosen,'Choose which Dragoenergy to nullify.');a.cast.c=chosen.c;
  }
  this.counterExchange={window:a};this.counterBusy=(this.counterBusy||0)+1;
  if(!this.isSpellNullifier(c))this.pending=this.replyBattle(a,owner);
  try{return super.spell(uid,opts);}finally{this.counterBusy--;this.pump();}
 }
 spellMany(selections,opts={}){
  const a=this.pending,owner=opts.owner??a?.owner??this.active,p=this.p(owner),battle=a?.batch?.battle||a;
  this.require(this.winner===null&&battle?.type==='attack'&&a.owner===owner,'Choose Dragoenergy during your battle Counter opportunity.');
  this.require(Array.isArray(selections)&&selections.length>=1&&selections.length<=50&&new Set(selections.map(s=>s.uid)).size===selections.length,'Choose distinct Dragoenergy cards from your hand.');
  if(a.batch)this.require(!a.batch.used[this.batchRole(battle,owner)],'Your Counter opportunity has already been used.');
  const previous=this.pending;this.pending=a.batch?this.replyBattle(a,owner):a;
  let records;
  try{
   records=selections.map(s=>{
    const c=p.hand.find(c=>c.uid===s.uid);this.require(this.isDragoenergy(c),'Only Dragoenergy has this simultaneous-casting permission.');
    super.validateSpell(c.uid,owner);
    const target=super.spellOptions(c.uid,owner).find(t=>t.key===String(s.choice));this.require(target,'Choose an Armordragon in this battle for each copy.');
    return {c,target:{...target,uid:this.p(target.owner).field[target.slot].uid}};
   });
  }finally{this.pending=previous;}
  const gauge=records.reduce((n,r)=>n+this.spellCost(C[r.c.id],owner),0),life=records.reduce((n,r)=>n+(this.spellLifeCost?.(C[r.c.id],owner)??C[r.c.id].costLife??0),0);
  this.require(p.gauge.length>=gauge&&p.life>=life,'Not enough gauge or life for the whole declaration.');
  const group={owner,battle,records,used:a.batch?a.batch.used:this.batchUsage(battle)};
  group.used[this.batchRole(battle,owner)]=true;
  this.counterBusy=(this.counterBusy||0)+1;
  try{
   if(a.batch)this.counterExchange={window:a};
   this.pay(p,gauge);p.life-=life;for(const r of records)p.hand.splice(p.hand.indexOf(r.c),1);
   this.pending=null;
   for(const r of records)this.prepareCast({owner,c:r.c,a:battle,choice:r.target,opts:{choice:r.target.key}});
   this.say(p.name+' declared '+records.length+' Dragoenergy'+(records.length>1?' cards together.':'.'));
   if(a.batch){this.resolveDragoenergy(group);return;}
   const response={type:'spellWindow',owner:1-owner,freeCounter:true,batch:group,cast:{owner,c:records[0].c,a:battle},batchSpells:records.map((r,i)=>({uid:r.c.uid,id:r.c.id,label:'Dragoenergy '+(i+1),target:r.target})),title:records.length+' Dragoenergy · choose one Counter response'};
   if(!group.used[this.batchRole(battle,1-owner)]&&(this.strictPriority||this.counterAvailable(response)))this.pending=response;
   else this.finishDragoenergy(group);
  }finally{this.counterBusy--;this.pump();}
 }
 resolveDragoenergy(group){
  for(const {c,target:t}of group.records){
   const p=this.p(group.owner);if(p.drop.some(x=>x.uid===c.uid))continue;
   p.drop.push(c);
   const target=this.p(t.owner).field[t.slot],b=group.battle,defender=b.defender??(b.attackerWindow?1-b.owner:b.owner);
   const inBattle=t.owner===defender?(b.target===t.slot||b.multiTargets?.includes(t.slot)):b.slots.includes(t.slot);
   if(group.battleEnded||target?.uid!==t.uid||!inBattle||!this.cardDefinition(target).attribute?.includes('Armordragon'))continue;
   target.battlePower=(target.battlePower||0)+3000;target.turnDefense=(target.turnDefense||0)+3000;target.counterattack=true;
   this.say(this.cardDefinition(c).name+' gave '+this.cardDefinition(target).name+' +3000 power and defense for this battle.');
  }
 }
 finishDragoenergy(group){
  this.pending=null;this.resolveDragoenergy(group);
  const b=group.battle,actor=b.actor??1-(b.defender??b.owner),defender=b.defender??1-actor;
  b.slots=b.slots.filter(s=>this.fieldCard(this.p(actor),s));
  if(!b.slots.length||b.target!=='fighter'&&!this.p(defender).field[b.target])group.battleEnded=true;
  if(group.battleEnded){b.nullified=true;super.finishBattle(b);this.pump();return;}
  b.attackerCounterUsed=group.used.attacker;b.defenderCounterUsed=group.used.defender;
  b.power=b.slots.reduce((n,s)=>{const c=this.fieldCard(this.p(actor),s);return n+(c?this.stats(c,actor,s).power:0);},0);
  if(b.attackerWindow||group.used.attacker){b.attackerWindow=true;b.owner=actor;b.counterUsed=group.used.attacker;}
  else{b.owner=defender;b.counterUsed=group.used.defender;}
  this.pending=b;this.check();this.pump();
 }
 finishCounter(a,used=false){if(a.batch){if(used)a.batch.used[this.batchRole(a.batch.battle,a.owner)]=true;this.finishDragoenergy(a.batch);return;}return super.finishCounter(a,used);}
 ability(slot,kind,choice){
  const a=this.pending;if(!a?.batch)return super.ability(slot,kind,choice);
  const entry=this.boosterAbilities(a.owner).find(x=>x.slot===slot&&x.kind===kind);this.require(entry,'Choose a legal response ability.');
  this.require(!entry.options.length||entry.options.some(o=>o.key===choice),'Choose a listed ability target or cost.');
  const source=slot>=30000?this.p(a.owner).drop.find(c=>c.uid===slot-30000):slot>=1000?this.p(a.owner).hand.find(c=>c.uid===slot-1000):slot<3?this.p(a.owner).field[slot]:slot===3?this.p(a.owner).item:this.p(a.owner).sets[slot-4];
  const act=/^exp\d+$/.test(kind)?this.rule(source).acts?.[Number(kind.slice(3))]:null;
  if(act?.cancelSpell&&a.batch.records.length>1&&!a.batchCancelChosen){
   this.pending={type:'choice',owner:a.owner,effect:'bt01:batchNullify',title:'Choose one Dragoenergy to nullify',options:a.batch.records.map((r,i)=>({key:'spell:'+r.c.uid,id:r.c.id,label:'Dragoenergy '+(i+1)+' → '+C[r.target.id].name})),batchWindow:a,batchAction:{slot,kind,choice}};return;
  }
  this.counterExchange={window:a};
  this.counterBusy=(this.counterBusy||0)+1;if(!act?.cancelSpell)this.pending=this.replyBattle(a,a.owner);
  try{return super.ability(slot,kind,choice);}finally{this.counterBusy--;this.pump();}
 }
 choose(key){
  const a=this.pending;
  if(a?.effect==='bt01:batchNullify'){
   const r=a.batchWindow.batch.records.find(r=>'spell:'+r.c.uid===key);this.require(r,'Choose one declared spell.');
   this.pending=a.batchWindow;this.pending.cast.c=r.c;this.pending.batchCancelChosen=true;return this.ability(a.batchAction.slot,a.batchAction.kind,a.batchAction.choice);
  }
  return super.choose(key);
 }
 sameBatchBattle(a,b){return !!a&&(a===b||a.batchReplyProxy||a.ruleId!==undefined&&a.ruleId===b.ruleId);}
 adoptBatchBattle(a,group){if(a?.batchReplyProxy){for(const key of ['target','slots','multiTargets','retargeted','nullified'])if(a[key]!==undefined)group.battle[key]=a[key];}}
 boosterJob(j){const group=this.counterExchange?.window?.batch;if(group&&this.sameBatchBattle(j.battle,group.battle)&&(j.kind==='resume'||j.action==='expansionResume')){if(j.retarget){const r=j.retarget,c=this.p(r.owner).field[r.slot];if(c?.uid===r.uid){j.battle.target=r.slot;c.counterattack=true;}}this.adoptBatchBattle(j.battle,group);return true;}return super.boosterJob(j);}
 finishBattle(a){const group=this.counterExchange?.window?.batch;if(group&&this.sameBatchBattle(a,group.battle)){group.battleEnded=true;return;}return super.finishBattle(a);}
 pump(){const group=this.counterExchange?.window?.batch;if(group&&this.pending?.type==='attack'&&this.sameBatchBattle(this.pending,group.battle)){this.adoptBatchBattle(this.pending,group);this.pending=null;}return super.pump();}
}
root.BuddyDuel={Duel};if(node)module.exports={Duel};
})(typeof window!=='undefined'?window:globalThis);
