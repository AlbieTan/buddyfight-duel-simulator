const test=require('node:test'),assert=require('node:assert/strict');
const {Duel}=require('../dist/timing-engine.js'),{C}=require('../dist/cards.js');
const restore=g=>Duel.restore(JSON.parse(JSON.stringify(g.toJSON())));
function fresh(){const g=new Duel({decks:['td01','td07'],first:0,random:()=>.42});Object.assign(g,{pending:null,queue:[],startFlow:null,autoStandby:[],autoFrame:null,forceStartStops:true,phase:'main',turn:3});for(const p of g.players){p.hand=[];p.field=[null,null,null];p.sets=[];p.drop=[];p.gauge=Array.from({length:8},()=>g.card('td010001'));}return g;}
function hand(g,id,owner=0){const c=g.card(id);g.p(owner).hand.push(c);return c;}
function field(g,id,owner=0,slot=0){const c=g.card(id);g.p(owner).field[slot]=c;return c;}
function passBoth(g){assert.ok(g.pending?.startGate);g.decline();g.decline();}
test('start checkpoints stand and draw in order, survive restore, and preserve first-turn no-draw',()=>{
 let g=fresh();g.active=1;g.turn=2;const c=field(g,'td010007');c.rest=true;const before=g.p(0).hand.length,deck=g.p(0).deck.length;g.begin();assert.equal(c.rest,true);assert.equal(g.pending.startGate,'beforeStand');assert.equal(g.p(0).hand.length,before);
 g=restore(g);passBoth(g);assert.equal(g.p(0).field[0].rest,false);assert.equal(g.pending.startGate,'beforeDraw');assert.equal(g.p(0).hand.length,before);passBoth(g);assert.equal(g.p(0).hand.length,before+1);assert.equal(g.p(0).deck.length,deck-1);passBoth(g);assert.equal(g.startFlow.stage,'charge');g.charge(null);assert.equal(g.pending.startGate,'afterCharge');assert.equal(g.phase,'charge');passBoth(g);assert.equal(g.phase,'main');assert.equal(g.p(0).hand.length,before+1);
 const first=new Duel({decks:['td01','td07'],first:0});while(first.pending?.startGate)passBoth(first);assert.equal(first.p(0).hand.length,6);
});
test('a Counter during a start opportunity restarts priority without standing or drawing early',()=>{
 const g=fresh();g.active=1;g.turn=2;const monster=field(g,'td010007');monster.rest=true;hand(g,'td030014');g.begin();const card=g.p(0).hand[0],before=g.p(0).gauge.length;g.spell(card.uid);assert.equal(g.pending.startGate,'beforeStand');assert.equal(g.pending.owner,0);assert.equal(monster.rest,true);assert.equal(g.p(0).gauge.length,before+2);passBoth(g);assert.equal(monster.rest,false);
});
test('a declared entry ability retains its chosen target when its source returns to hand',()=>{
 let g=fresh();const flare=hand(g,'td010003'),target=field(g,'td010007',1),reply=hand(g,'bt010015',1);g.call(flare.uid,0);g.decline();assert.equal(g.pending.effect,'bt01:timingTarget');g.choose('1:0');assert.ok(g.pending.automaticId);g=restore(g);g.spell(reply.uid,{owner:1,choice:'0:0'});assert.equal(g.p(1).field[0],null);assert.ok(g.p(0).hand.some(c=>c.uid===flare.uid));assert.equal(g.pending,null);assert.equal(g.autoFrame,null);
});
test('targets are rechecked after a Counter and later instructions in the same ability still resolve',()=>{
 const g=fresh();const source=field(g,'bt050093'),target=field(g,'td010007',1);hand(g,'td030014',1);g.p(0).life=7;g.enterEffects(source,0);assert.equal(g.pending.effect,'bt01:timingActionTarget');g.choose('1:0');assert.ok(g.pending.automaticId);g.bounce(1,0);g.decline();assert.equal(g.p(0).life,8);assert.ok(g.p(1).hand.some(c=>c.uid===target.uid));assert.equal(g.pending,null);
});
test('multi-part automatic abilities offer one Counter window and resolve all their actions',()=>{
 const g=fresh(),source=field(g,'bt030014');hand(g,'td030014',1);const a=g.p(0).gauge.length,b=g.p(1).gauge.length;g.enterEffects(source,0);assert.ok(g.pending.automaticId);g.decline();assert.equal(g.p(0).gauge.length,a+1);assert.equal(g.p(1).gauge.length,b+2);assert.equal(g.pending,null);assert.equal(g.autoFrame,null);
});
test('simultaneous physical sources can be ordered; turn-fighter abilities precede opponent abilities',()=>{
 const g=fresh(),a=field(g,'bt030014',0,0),b=field(g,'bt030014',0,2),enemy=field(g,'bt030014',1);hand(g,'td030014',1);g.timingCollect=1;for(const [owner,c]of [[1,enemy],[0,a],[0,b]])g.queueAutomaticActions(owner,C[c.id].rules.entry,{uid:c.uid});g.timingCollect=0;g.pump();assert.equal(g.pending.effect,'bt01:timingOrder');assert.equal(g.pending.owner,0);const second=g.autoStandby.find(j=>j.triggerSource.uid===b.uid);g.choose(String(second.id));assert.equal(g.autoFrame.job.triggerSource.uid,b.uid);assert.equal(g.pending.owner,1);g.decline();assert.equal(g.autoFrame.job.triggerSource.uid,a.uid);g.decline();assert.equal(g.autoStandby.length,0);assert.equal(g.pending,null);
});
test('Demon Lord Asmodai declares its target before the response and pays its discard only on resolution',()=>{
 const g=fresh();const asmodai=hand(g,'bt010006'),cost=hand(g,'td010007');field(g,'td010007',1);hand(g,'td030014',1);g.call(asmodai.uid,0);g.decline();assert.equal(g.pending.effect,'bt01:timingDiscard');g.choose(String(cost.uid));g.choose('1:0');assert.ok(g.pending.automaticId);assert.ok(g.p(0).hand.includes(cost));g.decline();assert.ok(g.p(0).drop.includes(cost));assert.equal(g.p(1).field[0],null);
});
test('a nullified automatic ability finishes its checkpoint without leaving an unresolved frame',()=>{
 const g=fresh(),source=field(g,'bt030014');hand(g,'td030014',1);const gauge=g.p(0).gauge.length;g.enterEffects(source,0);source.abilitiesNullified=true;g.decline();assert.equal(g.p(0).gauge.length,gauge);assert.equal(g.pending,null);assert.equal(g.autoFrame,null);
});
test('Lifelink waits for its response window and respects previously cast damage protection',()=>{
 for(const protectedDamage of [false,true]){const g=fresh(),source=field(g,'eb010021');if(protectedDamage){const chillax=hand(g,'td070014');g.spell(chillax.uid);}g.strictPriority=true;g.p(0).life=4;g.bounce(0,0);g.pump();assert.ok(g.pending.automaticId);assert.equal(g.p(0).life,4);g.decline();assert.equal(g.p(0).life,protectedDamage?5:3);assert.ok(g.p(0).hand.some(c=>c.uid===source.uid));}
});
test('the shared server preserves start ownership and hides complete automatic continuations',async()=>{
 const api=await import('../supabase/functions/_shared/match.mjs');let room=api.newRoom('alice',crypto.randomUUID(),'Alice','td01');room=api.joinRoom(room,'bob','Bob');
 const send=(user,method,args=[])=>{room=api.applyCommand(room,user,{id:crypto.randomUUID(),version:room.version,method,args},()=>.4).room;};
 send('alice','ready',[true]);send('bob','ready',[true]);assert.equal(room.state.pending.startGate,'beforeStand');
 assert.throws(()=>send(room.state.pending.owner?'alice':'bob','decline'),/Wait/);
 while(room.state.pending?.startGate)send(room.state.pending.owner?'bob':'alice','decline');
 const active=room.state.active?'bob':'alice';send(active,'charge',[null]);assert.equal(room.state.pending.startGate,'afterCharge');
 while(room.state.pending?.startGate)send(room.state.pending.owner?'bob':'alice','decline');assert.equal(room.state.phase,'main');
 const g=fresh(),source=field(g,'bt030014');hand(g,'td030014',1);g.enterEffects(source,0);g.autoFrame.heldQueue.push({secretMarker:'private-continuation'});room.state=g.toJSON();
 for(const user of ['alice','bob']){const view=api.projectRoom(room,user);assert.equal(view.game.autoFrame,undefined);assert.equal(view.game.autoStandby,undefined);assert.ok(!JSON.stringify(view).includes('private-continuation'));assert.ok(view.game.players[1].hand.every(c=>c.id===null));}
 const a=api.Duel.restore(g.toJSON());a.decline();assert.equal(a.autoFrame,null);assert.equal(a.p(0).gauge.length,9);
});
test('end-of-turn expiration resolves before the next fighter starts their turn',()=>{
 let g=fresh();const buer=field(g,Object.values(C).find(c=>c.effect==='buer').id,1);buer.expireAfter=g.turn;hand(g,'td030014');g.phase='final';g.begin();assert.equal(g.turn,3);assert.ok(g.pending.automaticId);assert.equal(g.pending.owner,0);g=restore(g);g.decline();assert.equal(g.p(1).field[0],null);assert.equal(g.turn,4);assert.equal(g.active,1);
});
test('public item targets retain their physical UID through an automatic declaration',()=>{
 const g=fresh(),source=field(g,'bt030014'),item=g.card('td010014');g.p(1).item=item;hand(g,'td030014',1);g.queueAutomaticActions(0,[{op:'select',zone:'field',side:'enemy',type:'Item',dest:'drop'}],{uid:source.uid});g.pump();g.choose('1:3');assert.equal(g.pending.automaticTargets[0].uid,item.uid);g.decline();assert.equal(g.p(1).item,null);assert.ok(g.p(1).drop.some(c=>c.uid===item.uid));
});
