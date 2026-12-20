/* Start steps and automatic abilities are serialized checkpoints, not nested Counters. */
(function(root){
'use strict';
const node=typeof module!=='undefined';
const {Duel:Base}=node?require('./counter-engine.js'):root.BuddyDuel;
const {Duel:Trial}=node?require('./trial-engine.js'):{Duel:null};
const {C}=node?require('./cards.js'):root.BuddyCards;
const triggerKeys=['entry','equip','beginTurn','mainStart','attackPhaseStart','finalStart','endTurn','attack','attackCenter','battleEnd','damageToOpponent','deathSideDestroyed','destroyByAttack','destroyed','destroyedByMonsterEffect','destroyedByOpponent','destroyedOwnAdventurer','discarded','onOpponentEntry','ownAttackNullified','spellCast','whenCastActions'];
const stepNames={beforeStand:'Before standing',beforeDraw:'After standing',beforeCharge:'After normal draw',afterCharge:'After charge & draw'};
class Duel extends Base {
 static restore(data){const g=super.restore(data);Object.setPrototypeOf(g,Duel.prototype);g.autoStandby??=[];return g;}
 toJSON(){return {...super.toJSON(),startFlow:this.startFlow||null,autoStandby:this.autoStandby||[],autoFrame:this.autoFrame||null,nextAutomaticId:this.nextAutomaticId||0,forceStartStops:!!this.forceStartStops,expirationHandledTurn:this.expirationHandledTurn??null};}
 beginStartPhase(){
  if(!this.players.some(p=>p.deckId))return false;
  this.startFlow={stage:'beforeStand'};return true;
 }
 begin(){
  if(this.turn>0&&this.expirationHandledTurn!==this.turn&&this.players.some(p=>p.deckId)){
   const expired=this.players.flatMap((p,owner)=>p.field.flatMap((c,slot)=>c?.expireAfter===this.turn?[{owner,c,slot}]:[]));
   if(expired.length){
    this.expirationHandledTurn=this.turn;
    for(const {owner,c,slot}of expired)this.queueAutomaticActions(owner,[{op:'timingExpire',slot,uid:c.uid}],{uid:c.uid,triggerSource:c});
    this.queue??=[];this.queue.push({kind:'beginAfterExpiration'});this.pump();return;
   }
  }
  this.timingCollect=(this.timingCollect||0)+1;
  try{super.begin();}finally{this.timingCollect--;}
  if(this.startFlow)this.queue.push({kind:'startTiming',stage:'beforeStand'});
  this.pump();
 }
 charge(uid){
  if(!this.startFlow){this.timingCollect=(this.timingCollect||0)+1;try{super.charge(uid);}finally{this.timingCollect--;}this.pump();return;}
  this.require(this.startFlow.stage==='charge'&&!this.pending,'Finish the start-phase opportunity first.');
  this.timingCollect=(this.timingCollect||0)+1;
  try{super.charge(uid);this.phase='charge';this.startFlow.stage='afterCharge';this.queue.push({kind:'startTiming',stage:'afterCharge'});}finally{this.timingCollect--;}
  this.pump();
 }
 validateSpell(uid,owner){
  const c=this.p(owner).hand.find(c=>c.uid===uid),d=C[c?.id];
  if(!this.pending&&this.phase==='charge'&&owner===this.active&&d?.counter&&!d.setSpell){
   this.pending={type:'counterWindow',owner,freeCounter:true};
   try{return {...super.validateSpell(uid,owner),a:null};}finally{this.pending=null;}
  }
  return super.validateSpell(uid,owner);
 }
 startOpportunity(stage){
  this.startFlow.stage=stage;
  if(!this.strictPriority&&!this.forceStartStops&&![this.active,1-this.active].some(owner=>this.counterAvailable({type:'counterWindow',owner,freeCounter:true,idle:true,startGate:stage}))){this.finishStartOpportunity(stage);return;}
  this.pending={type:'counterWindow',owner:this.active,idle:true,freeCounter:true,startGate:stage,title:stepNames[stage]};
 }
 finishStartOpportunity(stage){
  this.pending=null;
  if(stage==='beforeStand'){
   for(const c of this.fieldCards(this.active))c.rest=false;
   this.say(this.p().name+' stood all field cards.');
   this.queue.push({kind:'startTiming',stage:'beforeDraw'});
  }else if(stage==='beforeDraw'){
   this.normalRuleDraw=true;
   try{if(this.turn>1)this.take(this.p(),1,this.p().hand);}finally{this.normalRuleDraw=false;}
   this.say(this.turn===1?'First turn: no normal draw.':this.p().name+' drew for the turn.');
   this.queue.push({kind:'startTiming',stage:'beforeCharge'});
  }else if(stage==='beforeCharge')this.startFlow.stage='charge';
  else{
   this.startFlow=null;this.phase='main';this.say(this.p().name+': main phase.');
   this.timingCollect=(this.timingCollect||0)+1;
   try{for(const c of this.fieldCards(this.active))this.schedule(this.active,this.rule(c).mainStart,{uid:c.uid});}finally{this.timingCollect--;}
  }
  this.pump();
 }
 finishCounter(a,used=false){
  if(a.startGate){
   this.pending=null;
   if(used){this.startOpportunity(a.startGate);return;}
   if(a.owner===this.active)this.pending={...a,owner:1-this.active};
   else this.finishStartOpportunity(a.startGate);
   return;
  }
  if(a.automaticId){this.pending=null;this.resolveAutomatic(a.automaticId);return;}
  this.timingCollect=(this.timingCollect||0)+1;
  try{return super.finishCounter(a,used);}finally{this.timingCollect--;this.pump();}
 }
 advance(){this.timingCollect=(this.timingCollect||0)+1;try{return super.advance();}finally{this.timingCollect--;this.pump();}}
 automaticSource(owner,uid){const p=this.p(owner);return this.findCard(owner,uid)||p.deck.find(c=>c.uid===uid);}
 publicTargetCard(t){const p=this.p(t.owner);return t.slot<3?p.field[t.slot]:t.slot===3?p.item:p.sets[t.slot-4];}
 enqueueAutomatic(owner,data){
  this.autoStandby??=[];
  const source=data.triggerSource||this.automaticSource(owner,data.context?.uid||data.job?.uid);
  const t=data.context?.target;if(t?.owner!==undefined&&t.slot!==undefined)t.automaticUid=this.publicTargetCard(t)?.uid;
  this.nextAutomaticId=(this.nextAutomaticId||0)+1;
  const slot=this.p(owner).field.findIndex(c=>c?.uid===source?.uid);
  this.autoStandby.push({id:this.nextAutomaticId,owner,...data,triggerSource:source,sourceSlot:slot>=0?slot:source?.lastFieldSlot});
 }
 queueAutomaticActions(owner,actions,context){if(actions?.length)this.enqueueAutomatic(owner,{kind:'actions',actions,context,triggerSource:context?.triggerSource});}
 leftField(owner,c){
  if(this.suppressLifelinkUid===c.uid)return;
  const n=this.rule(c).lifelink;
  if(n)this.queueAutomaticActions(owner,[n==='lose'?{op:'lose'}:{op:'damageSelf',n}],{uid:c.uid,triggerSource:c});
 }
 queueAutomaticJobs(jobs){
  const groups=new Map();
  for(const job of jobs){
   if(job.action!=='expansion'){this.enqueueAutomatic(job.owner,{kind:'legacyJob',job});continue;}
   const source=this.automaticSource(job.owner,job.context.uid),r=C[source?.id]?.rules||{};
   const event=triggerKeys.find(k=>r[k]?.includes?.(job.ruleAction))||(r.link?.actions?.includes(job.ruleAction)?'link':job.ruleAction.op);
   const key=job.owner+':'+job.context.uid+':'+event;
   if(!groups.has(key))groups.set(key,{owner:job.owner,kind:'actions',context:job.context,actions:[],triggerSource:source});
   groups.get(key).actions.push(job.ruleAction);
  }
  for(const group of groups.values())this.enqueueAutomatic(group.owner,group);
 }
 schedule(owner,actions,ctx={},front=false){
  const source=this.automaticSource(owner,ctx.uid),r=C[source?.id]?.rules||{};
  if(actions?.length&&triggerKeys.some(key=>r[key]===actions)&&!ctx.resolvingAutomatic){
   this.enqueueAutomatic(owner,{kind:'actions',actions,context:{...ctx},triggerSource:source});this.pump();return;
  }
  return super.schedule(owner,actions,ctx,front);
 }
 deferTrialEntry(c,slot){
  if(this.resolvingTrialEntry)return false;
  const owner=this.active,e=this.cardDefinition(c).effect;
  if(['dance','letsplay','noble','linzo','entryDestroy','malice','wrestler'].includes(e))this.enqueueAutomatic(owner,{kind:'trialEntry',slot,triggerSource:c});
  this.queue??=[];this.queue.push({kind:'enter',owner,slot});return true;
 }
 enterEffects(c,slot){
  this.timingCollect=(this.timingCollect||0)+1;
  try{super.enterEffects(c,slot);}finally{this.timingCollect--;}
  this.pump();
 }
 addJobs(jobs){return super.addJobs(this.resolvingTrialEntry?jobs.filter(j=>j.kind!=='enter'):jobs);}
 queueB(owner,action,data={}){
  if(action==='cp01:entry'){
   const source=this.automaticSource(owner,data.uid);
   if(C[source?.id]?.effect==='inferno')this.enqueueAutomatic(owner,{kind:'legacyJob',job:{kind:'booster',owner,action,...data,skipMarch:true},triggerSource:source});
   if(data.slot!==1&&C[source?.id]?.attribute?.includes('Armordragon'))for(const set of this.p(owner).sets)if(this.cardDefinition(set).effect==='burningMarch'&&!this.p(owner).used.includes('march:'+set.uid)&&this.p(owner).gauge.length)this.enqueueAutomatic(owner,{kind:'legacyJob',job:{kind:'booster',owner,action:'cp01:march',setUid:set.uid},triggerSource:set});
   this.pump();return;
  }
  if(['entry','cp01:entry','glassart','cp01:march','cp01:hammurabi'].includes(action)){
   const source=this.automaticSource(owner,data.uid||data.setUid);
   if(action==='entry'&&!['belial','asmodai','maximilian','gusion','beastAura','buer','fullfool'].includes(C[source?.id]?.effect))return;
   if(action==='cp01:entry'&&C[source?.id]?.effect!=='inferno')return super.queueB(owner,action,data);
   this.enqueueAutomatic(owner,{kind:'legacyJob',job:{kind:'booster',owner,action,...data},triggerSource:source});this.pump();return;
  }
  return super.queueB(owner,action,data);
 }
 automaticTitle(job){return (C[job.triggerSource?.id]?.name||'Card')+(job.sourceSlot!==undefined?' · '+['Left','Center','Right'][job.sourceSlot]:'')+' · automatic ability';}
 beginAutomatic(job){
  this.autoFrame={job,stage:'preparing',heldPending:this.pending,heldQueue:this.queue};this.pending=null;this.queue=[];
  const e=C[job.triggerSource?.id]?.effect;
  if(job.kind==='legacyJob'&&job.job.action==='entry'&&e==='asmodai'){
   const options=this.p(job.owner).hand.map(c=>({key:String(c.uid),id:c.id,label:'Discard '+this.cardDefinition(c).name}));
   if(options.length&&this.allFieldTargets().some(t=>t.slot<3)){
    this.pending={type:'choice',effect:'bt01:timingDiscard',owner:job.owner,title:this.automaticTitle(job)+' — choose the discard',options:[{key:'skip',label:'Do not use this ability'},...options]};return;
   }
  }
  if(job.kind==='legacyJob'&&(job.job.action==='cp01:hammurabi'||job.job.action==='cp01:entry'&&e==='inferno'&&job.triggerSource.souls.some(c=>this.cardDefinition(c).attribute?.includes('Armordragon')))){
   const options=this.allFieldTargets().filter(t=>t.owner!==job.owner&&t.slot<3);
   if(options.length){job.directDestroy=true;this.pending={type:'choice',effect:'bt01:timingTarget',owner:job.owner,title:this.automaticTitle(job)+' — choose a target',options};return;}
  }
  if(job.kind==='trialEntry'&&['entryDestroy','malice'].includes(e)){
   const options=this.effectTargets(e==='entryDestroy'?'entryDestroy':'deathDamage',job.owner);
   if(options.length){this.pending={type:'choice',effect:'bt01:timingTarget',owner:job.owner,title:this.automaticTitle(job)+' — choose a target',options};return;}
  }
  this.prepareAutomaticTargets();
 }
 prepareAutomaticTargets(){
  const job=this.autoFrame.job;
  for(let i=job.targetIndex||0;i<(job.actions?.length||0);i++){
   const action=job.actions[i];job.targetIndex=i+1;
   if(action.op!=='selectDestroy'&&!(action.op==='select'&&action.zone==='field'))continue;
   const filter=action.op==='selectDestroy'?{...action,zone:'field',type:action.type||(action.types?undefined:'Monster')}:action;
   const options=this.targets(filter,job.owner,job.context);
   if(options.length){this.pending={type:'choice',effect:'bt01:timingActionTarget',owner:job.owner,title:this.automaticTitle(job)+' — choose a target',options:action.optional?[{key:'skip',label:'Do not choose a target'},...options]:options,actionIndex:i,filter};return;}
   job.actions=job.actions.map((a,index)=>index===i?{op:'timingNoop'}:a);
  }
  this.declareAutomatic();
 }
 declareAutomatic(){
  const frame=this.autoFrame,job=frame.job;frame.stage='declared';
  const targets=[...(job.target?[job.target]:[]),...(job.actions||[]).filter(a=>a.selected).map(a=>a.selected)];
  const sourceSlot=this.p(job.owner).field.findIndex(c=>c?.uid===job.triggerSource?.uid);
  const a={type:'counterWindow',owner:1-job.owner,freeCounter:true,automaticId:job.id,title:this.automaticTitle(job),automaticTargets:targets,promptSource:sourceSlot<0?undefined:{owner:job.owner,slot:sourceSlot,id:job.triggerSource.id,uid:job.triggerSource.uid}};
  if(this.strictPriority||this.counterAvailable(a))this.pending=a;
  else this.resolveAutomatic(job.id);
 }
 resolveAutomatic(id){
  const frame=this.autoFrame;this.require(frame?.job.id===id,'This automatic ability is no longer waiting.');
  frame.stage='resolving';const job=frame.job,owner=job.owner;
  this.timingCollect=(this.timingCollect||0)+1;
  try{
   const actual=this.automaticSource(owner,job.triggerSource?.uid);if(actual)job.triggerSource=actual;
   const source=this.fieldCards(owner).find(c=>c.uid===job.triggerSource?.uid);
   if(source?.abilitiesNullified)return;
   if(job.discardUid){
    const p=this.p(owner),i=p.hand.findIndex(c=>c.uid===job.discardUid);
    if(i>=0){this.discard(p,p.hand.splice(i,1));const t=job.target;if(this.p(t.owner).field[t.slot]?.uid===t.uid)this.destroy(t.owner,t.slot);}
   }
   else if(job.target){const p=this.p(job.target.owner),c=p.field[job.target.slot],effect=C[job.triggerSource.id].effect;if(c?.uid===job.target.uid&&(job.directDestroy||this.effectTargets(effect==='entryDestroy'?'entryDestroy':'deathDamage',owner).some(t=>t.owner===job.target.owner&&t.slot===job.target.slot)))this.destroy(job.target.owner,job.target.slot);}
   else if(job.kind==='actions')super.schedule(owner,job.actions,{...job.context,resolvingAutomatic:true,triggerSource:job.triggerSource});
   else if(job.kind==='legacyJob')super.boosterJob({...job.job,triggerSource:job.triggerSource});
   else if(job.kind==='trialEntry'){
    this.resolvingTrialEntry=true;const previous=this.active;this.active=owner;
    try{this.runTrialEntry(job.triggerSource,job.slot);}finally{this.active=previous;this.resolvingTrialEntry=false;}
   }
  }finally{this.timingCollect--;this.pump();}
 }
 runTrialEntry(c,slot){
  // Browser builds keep the captured implementation on the prototype, not in state.
  return (Trial?.prototype.enterEffects||root.BuddyTrialEntry).call(this,c,slot);
 }
 choose(key){
  const a=this.pending;
  if(a?.effect==='bt01:timingDiscard'){
   this.require(a.options.some(o=>o.key===key),'Choose a listed discard.');this.pending=null;
   if(key==='skip'){this.autoFrame.stage='resolving';this.pump();return;}
   this.autoFrame.job.discardUid=Number(key);
   this.pending={type:'choice',effect:'bt01:timingTarget',owner:a.owner,title:this.automaticTitle(this.autoFrame.job)+' — choose a target',options:this.allFieldTargets().filter(t=>t.slot<3)};return;
  }
  if(a?.effect==='bt01:timingActionTarget'){
   const t=a.options.find(o=>o.key===key);this.require(t,'Choose a listed target.');
   const job=this.autoFrame.job;
   job.actions=job.actions.map((action,i)=>i===a.actionIndex?(key==='skip'?{op:'timingNoop'}:{op:'automaticSelected',selected:{...t,uid:this.publicTargetCard(t)?.uid},original:action,filter:a.filter}):action);
   this.pending=null;this.prepareAutomaticTargets();this.pump();return;
  }
  if(a?.effect==='bt01:timingOrder'){
   const job=this.autoStandby.find(j=>String(j.id)===key&&j.owner===a.owner);this.require(job,'Choose a waiting automatic ability.');
   this.pending=a.previous||null;this.autoStandby.splice(this.autoStandby.indexOf(job),1);this.beginAutomatic(job);this.pump();return;
  }
  if(a?.effect==='bt01:timingTarget'){
   const t=a.options.find(o=>o.key===key);this.require(t,'Choose a listed target.');
   this.autoFrame.job.target={...t,uid:this.p(t.owner).field[t.slot]?.uid};this.pending=null;this.declareAutomatic();this.pump();return;
  }
  return super.choose(key);
 }
 boosterJob(j){
  if(j.kind==='beginAfterExpiration'){this.begin();return true;}
  if(j.kind==='startTiming'){
   if(this.autoStandby?.length&&!this.autoFrame){this.queue.unshift(j);this.drainAutomatic();return true;}
   this.startOpportunity(j.stage);return true;
  }
  if(j.automatic){this.enqueueAutomatic(j.owner,{kind:'actions',actions:[j.ruleAction],context:j.context});return true;}
  if(['cp01:march','cp01:hammurabi','glassart'].includes(j.action)&&!j.autoResolved){this.enqueueAutomatic(j.owner,{kind:'legacyJob',job:{...j,autoResolved:true},triggerSource:this.automaticSource(j.owner,j.setUid||j.uid)});return true;}
  return super.boosterJob(j);
 }
 action(owner,a,ctx={}){
  if(a.op==='timingExpire'){if(this.p(owner).field[a.slot]?.uid===a.uid)this.destroy(owner,a.slot);return;}
  if(a.op==='timingNoop')return;
  if(a.op==='automaticSelected'){
   const t=a.selected,c=this.publicTargetCard(t);
   if(c?.uid!==t.uid||!this.targets(a.filter,owner,ctx).some(x=>x.owner===t.owner&&x.slot===t.slot))return;
   if(a.original.op==='selectDestroy')this.destroyField(t.owner,t.slot);
   else if(a.original.dest==='damage')this.damage(t.owner,a.original.n||1);
   else this.moveRuleTarget(t,a.original.dest||'hand',ctx);
   return;
  }
  if(ctx.target?.automaticUid&&this.publicTargetCard(ctx.target)?.uid!==ctx.target.automaticUid&&['destroy','buff','bounce','moveTargetToSoul'].includes(a.op))return;
  return super.action(owner,a,ctx);
 }
 attackEvents(a){this.timingCollect=(this.timingCollect||0)+1;try{super.attackEvents(a);}finally{this.timingCollect--;}this.pump();}
 pump(){
  this.queue??=[];
  if(this.winner!==null){this.autoStandby=[];this.autoFrame=null;this.startFlow=null;this.queue=[];return;}
  if(this.timingCollect||this.timingPumping||this.pumping)return;
  if(!this.autoFrame&&!this.pending&&this.autoStandby?.length&&!this.counterBusy&&!this.counterExchange&&!this.resolvingDeclaration){
   this.drainAutomatic();
   if(this.pending||this.autoFrame)return;
  }
  super.pump();
  if(this.winner!==null){this.autoStandby=[];this.autoFrame=null;this.startFlow=null;this.queue=[];return;}
  if(this.counterBusy||this.pumping||this.counterExchange||this.resolvingDeclaration)return;
  this.timingPumping=true;
  try{
   if(this.autoFrame?.stage==='resolving'&&!this.pending&&!this.queue.length){
    const frame=this.autoFrame;this.autoFrame=null;this.queue=frame.heldQueue;this.pending=frame.heldPending;
   }
   if(this.autoFrame)return;
   if((!this.pending||this.pending.type==='attack')&&this.autoStandby?.length){
    this.drainAutomatic();
   }else if(!this.pending&&this.startFlow&&this.startFlow.stage!=='charge'&&!this.queue.length)this.startOpportunity(this.startFlow.stage);
  }finally{this.timingPumping=false;}
  // A synchronous ability may have finished while the queue guard was held.
  if(!this.pending&&(this.autoFrame?.stage==='resolving'||this.queue.length))this.pump();
 }
 drainAutomatic(){
  const owner=this.autoStandby.some(j=>j.owner===this.active)?this.active:1-this.active,jobs=this.autoStandby.filter(j=>j.owner===owner);
  if(jobs.length>1){this.pending={type:'choice',effect:'bt01:timingOrder',owner,title:'Choose the next automatic ability',options:jobs.map(j=>({key:String(j.id),id:j.triggerSource?.id,label:this.automaticTitle(j)})),previous:this.pending};return;}
  const job=jobs[0];this.autoStandby.splice(this.autoStandby.indexOf(job),1);this.beginAutomatic(job);
 }
}
root.BuddyDuel={Duel};if(node)module.exports={Duel};
})(typeof window!=='undefined'?window:globalThis);
