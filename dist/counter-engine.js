/* One response to a declaration; Counters are not a recursively chained stack. */
(function(root){
'use strict';
const {Duel:Base}=typeof module!=='undefined'?require('./expansion-specials.js'):root.BuddyDuel;
const {C}=typeof module!=='undefined'?require('./cards.js'):root.BuddyCards;
class Duel extends Base {
 static restore(data){const g=super.restore(data);Object.setPrototypeOf(g,Duel.prototype);return g;}
 toJSON(){return {...super.toJSON(),strictPriority:!!this.strictPriority,counterExchange:this.counterExchange||null,declaredEffect:!!this.declaredEffect};}
 validateSpell(uid,owner){
  const c=this.p(owner).hand.find(c=>c.uid===uid),d=C[c?.id];
  if(this.pending?.freeCounter&&d?.effect==='begone')this.require(C[this.pending.call?.c.id]?.size<=2,'Begone requires a size 2 or less call.');
  if(!this.pending&&owner===this.active&&['attack','final'].includes(this.phase)&&d?.counter&&!(d.setSpell||d.effect==='dragonSeal')){
   this.pending={type:'counterWindow',owner,freeCounter:true};
   try{return {...super.validateSpell(uid,owner),a:null};}finally{this.pending=null;}
  }
  return super.validateSpell(uid,owner);
 }
 counterAvailable(window){
  const previous=this.pending;this.pending=window;
  try{return this.p(window.owner).hand.some(c=>this.canSpell(c.uid,window.owner))||this.boosterAbilities(window.owner).length>0;}
  finally{this.pending=previous;}
 }
 offerCounter(window,force=false){
  window.freeCounter=true;
  if(this.winner!==null||this.counterExchange||this.resolvingDeclaration||this.declaredEffect)return false;
  if(!force&&!this.strictPriority&&!this.counterAvailable(window))return false;
  this.pending=window;return true;
 }
 passPriority(){
  this.require(!this.pending&&this.winner===null&&['main','attack','final'].includes(this.phase),'Finish the current action before passing.');
  this.offerCounter({type:'counterWindow',owner:1-this.active,idle:true,title:'Counter opportunity',phase:this.phase},true);
  this.say(this.p().name+' passed the opportunity to play a Counter.');
 }
 advance(){
  this.require(!this.pending&&this.winner===null,'Resolve the current effect first.');
  if(this.players.some(p=>p.deckId)&&['main','attack','final'].includes(this.phase)&&this.offerCounter({type:'counterWindow',owner:1-this.active,idle:true,endPhase:true,phase:this.phase,title:'Before leaving '+this.phase+' phase'}))return;
  return super.advance();
 }
 deferCall(ctx){
  if(!C[ctx.c.id].number)return super.deferCall(ctx);
  if(this.counterExchange||this.resolvingDeclaration||this.declaredEffect||this.pumping)return false;
  return this.offerCounter({type:'callWindow',owner:1-ctx.owner,call:ctx,title:'Calling '+C[ctx.c.id].name});
 }
 deferSpell(ctx){
  // A card played after both fighters' idle priority begins a new declaration.
  if(ctx.a?.idle)ctx.a=null;
  this.rememberTarget(ctx);
  const deferred=super.deferSpell(ctx);
  if(deferred){if(this.pending?.cast===ctx)this.pending.freeCounter=true;return true;}
  if(ctx.a||this.counterExchange||this.resolvingDeclaration)return false;
  return this.offerCounter({type:C[ctx.c.id].type==='Item'?'counterWindow':'spellWindow',owner:1-ctx.owner,cast:ctx,title:(C[ctx.c.id].type==='Item'?'Equipping ':'Casting ')+C[ctx.c.id].name});
 }
 deferAbility(ctx){
  if(ctx.battle?.idle)ctx.battle=null;
  this.rememberTarget(ctx);
  if(ctx.battle||ctx.act.noCounter)return false;
  return this.offerCounter({type:'counterWindow',owner:1-ctx.owner,ability:ctx,title:C[ctx.c.id].name+' · '+ctx.act.label});
 }
 spell(uid,opts={}){
  const a=this.pending;
  if(a?.freeCounter&&!a.idle){
   this.validateSpell(uid,opts.owner??a.owner);
   const options=this.spellOptions(uid,opts.owner??a.owner);
   this.require(!options.length||options.some(o=>o.key===String(opts.choice)),'Choose a listed target or cost card.');
   this.counterExchange={window:a};
  }
  this.counterBusy=(this.counterBusy||0)+1;
  try{return super.spell(uid,opts);}finally{this.counterBusy--;this.pump();}
 }
 ability(slot,kind,choice){
  const a=this.pending;
  if(a?.freeCounter&&!a.idle){
   const entry=this.boosterAbilities(a.owner).find(x=>x.slot===slot&&x.kind===kind);
   this.require(entry&&(!entry.options.length||entry.options.some(o=>o.key===choice)),'Choose a legal ability and target.');
   this.counterExchange={window:a};
  }
  this.counterBusy=(this.counterBusy||0)+1;
  try{
   if(['dragonSeal','auraBoost'].includes(kind))return this.legacyCounterAbility(slot,kind);
   return super.ability(slot,kind,choice);
  }finally{this.counterBusy--;this.pump();}
 }
 legacyCounterAbility(slot,kind){
  const owner=this.pending?.owner??this.active,p=this.p(owner),a=this.pending;
  this.require(this.boosterAbilities(owner).some(x=>x.slot===slot&&x.kind===kind),'This ability cannot be used now.');
  const c=slot<3?p.field[slot]:p.sets[slot-4];
  if(kind==='auraBoost')p.life--;
  const ctx={owner,uid:c.uid,slot,kind,battle:a?.type==='attack'?a:null};
  if(!a||a.idle){this.pending=null;if(this.offerCounter({type:'counterWindow',owner:1-owner,legacyAbility:ctx,title:this.cardDefinition(c).name+' · '+(kind==='auraBoost'?'Aura Boost':'Dragon’s Seal')}))return;}
  if(a&&!a.idle)a.counterUsed=true;
  this.pending=ctx.battle;this.declaredEffect=true;this.resolveLegacyAbility(ctx);
 }
 resolveLegacyAbility(ctx){
  const {owner,uid,slot,kind,battle}=ctx,p=this.p(owner),c=slot<3?p.field[slot]:p.sets.find(x=>x.uid===uid);
  if(c?.uid!==uid)return;
  if(kind==='auraBoost'){c.boostPower=(c.boostPower||0)+3000;return;}
  this.say('Dragon’s Seal revealed: '+c.souls.map(x=>this.cardDefinition(x).name).join(', ')+'.');
  const options=[{key:'skip',label:'Call no monster'},...c.souls.filter(x=>this.cardDefinition(x).type==='Monster'&&this.cardDefinition(x).attribute?.includes('Armordragon')&&p.gauge.length>=this.cardDefinition(x).cost).flatMap(x=>[0,1,2].map(slot=>({key:x.uid+','+slot,id:x.id,label:'Call '+this.cardDefinition(x).name+' to '+['left','center','right'][slot]})))];
  this.offer(owner,'Dragon’s Seal: choose a revealed monster','sealCall',options,{setUid:uid,battle});
 }
 boosterJob(j){
  if(j.action==='expansionResume'&&j.battle?.freeCounter){return true;}
  return super.boosterJob(j);
 }
 resolveCast(ctx){
  if(this.counterExchange&&ctx.a?.type==='impact'&&this.rule(ctx.c).cancelImpact&&!ctx.a.unnullifiable)this.counterExchange.cancelled=true;
  this.counterBusy=(this.counterBusy||0)+1;
  this.declaredEffect=true;
  try{return super.resolveCast(ctx);}finally{this.counterBusy--;this.pump();}
 }
 resolveAbility(ctx){
  this.counterBusy=(this.counterBusy||0)+1;
  this.declaredEffect=true;
  try{return super.resolveAbility(ctx);}finally{this.counterBusy--;this.pump();}
 }
 rememberTarget(ctx){const t=ctx.choice||ctx.target;if(t?.owner!==undefined&&t.slot!==undefined){const p=this.p(t.owner);ctx.targetUid??=(t.slot<3?p.field[t.slot]:t.slot===3?p.item:p.sets[t.slot-4])?.uid;}}
 targetRemains(ctx){if(!ctx.targetUid)return true;const t=ctx.choice||ctx.target,p=this.p(t.owner),c=t.slot<3?p.field[t.slot]:t.slot===3?p.item:p.sets[t.slot-4];return c?.uid===ctx.targetUid;}
 pump(){
  if(this.pending?.freeCounter&&this.pending.counterUsed)this.pending=null;
  super.pump();
  if(!this.counterBusy&&!this.pumping&&!this.pending&&!this.queue?.length&&!this.resolvingDeclaration)delete this.declaredEffect;
  if(this.counterBusy||this.pumping||this.pending||this.queue?.length||!this.counterExchange)return;
  const {window,cancelled}=this.counterExchange;delete this.counterExchange;
  if(this.winner===null&&!cancelled)this.finishCounter(window,true);
 }
 finishCounter(a,used=false){
  this.pending=null;
  if(a.idle){if(a.endPhase&&!used)super.advance();return;}
  if(a.type==='impact'){this.pending={...a,freeCounter:false};super.decline();return;}
  const held=a.cast||a.call,alreadyDropped=held&&this.p(held.owner).drop.some(c=>c.uid===held.c.uid);
  if(alreadyDropped){this.pump();return;}
  if((a.cast||a.ability)&&!this.targetRemains(a.cast||a.ability)){
   if(a.cast)this.p(a.cast.owner).drop.push(a.cast.c);
   this.say('The declared target has left the field. Costs remain paid.');this.pump();return;
  }
  this.resolvingDeclaration=true;
  this.declaredEffect=true;
  try{
   if(a.call){const previous=this.active;this.active=a.call.owner;try{this.enterMonster(a.call);this.enterEffects(a.call.c,a.call.slot);}finally{this.active=previous;}}
   else if(a.cast)this.resolveCast(a.cast);
   else if(a.ability)this.resolveAbility(a.ability);
   else if(a.legacyAbility)this.resolveLegacyAbility(a.legacyAbility);
  }finally{delete this.resolvingDeclaration;}
  this.pump();
 }
 decline(){
  if(this.pending?.freeCounter){const a=this.pending;this.finishCounter(a);return;}
  return super.decline();
 }
 impactCounterWindow(a){a.freeCounter=true;a.type='impact';return !!this.strictPriority||this.counterAvailable(a);}
}
root.BuddyDuel={Duel};if(typeof module!=='undefined')module.exports={Duel};
})(typeof window!=='undefined'?window:globalThis);
