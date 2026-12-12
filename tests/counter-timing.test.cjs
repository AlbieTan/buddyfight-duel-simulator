const test=require('node:test'),assert=require('node:assert/strict');
const {Duel}=require('../dist/counter-engine.js'),{C}=require('../dist/cards.js');
function fresh(){const g=new Duel({decks:['td07','td01'],first:0});g.pending=null;g.queue=[];g.phase='main';g.turn=3;for(const p of g.players){p.hand=[];p.field=[null,null,null];p.gauge=Array.from({length:10},()=>g.card('td010001'));p.drop=[];p.item=null;p.sets=[];}return g;}
function hand(g,id,owner=0){const c=g.card(id);g.p(owner).hand.push(c);return c;}
function field(g,id,owner=0,slot=0){const c=g.card(id);g.p(owner).field[slot]=c;return c;}
const restored=g=>Duel.restore(JSON.parse(JSON.stringify(g.toJSON())));
test('idle main-phase priority allows Speed Summon, keeps the phase open and survives restore',()=>{
 let g=fresh();const summon=hand(g,'td070011',1),monster=hand(g,'td010001',1);g.advance();assert.equal(g.phase,'main');assert.equal(g.pending.idle,true);assert.equal(g.canSpell(summon.uid,1),true);g=restored(g);g.spell(summon.uid,{owner:1,choice:monster.uid+',0'});assert.equal(g.p(1).field[0].uid,monster.uid);assert.equal(g.stats(g.p(1).field[0],1,0).power,C[monster.id].power+2000);assert.equal(g.phase,'main');assert.equal(g.active,0);assert.equal(g.pending,null);
});
test('Dragon Barrier responds to Ragnarok before its destruction and keeps Soulguard intact',()=>{
 let g=fresh();const ragnarok=hand(g,'bt040032'),barrier=hand(g,'bt030027',1);g.p(0).sets.push(g.card('bt040059'));const drum=field(g,'bt010021',1);drum.souls.push(g.card('td010007'));g.spell(ragnarok.uid);assert.equal(g.pending.type,'spellWindow');assert.equal(g.canSpell(barrier.uid,1),true);assert.equal(g.p(0).gauge.length,7);g=restored(g);g.spell(barrier.uid,{owner:1});assert.equal(g.pending,null);assert.equal(g.p(1).field[0].uid,drum.uid);assert.equal(g.hasSoulguard(g.p(1).field[0]),true);assert.equal(g.p(0).drop.filter(c=>c.uid===ragnarok.uid).length,1);
});
test('a Counter cannot be Countered back and the original declaration resolves only once',()=>{
 const g=fresh(),original=hand(g,'td030014'),reply=hand(g,'td030014',1);hand(g,'bt010059',0);const before=g.p(0).gauge.length;g.spell(original.uid);g.spell(reply.uid,{owner:1});assert.equal(g.pending,null);assert.equal(g.p(0).gauge.length,before+2);assert.equal(g.p(1).gauge.length,12);assert.equal(g.p(0).hand.length,1);assert.equal(g.p(0).drop.filter(c=>c.uid===original.uid).length,1);
});
test('call costs stay paid while a generic Counter resolves before entry',()=>{
 const g=fresh(),monster=hand(g,'bt010021');hand(g,'td030014',1);g.call(monster.uid,0);assert.equal(g.p(0).field[0],null);assert.equal(g.pending.type,'callWindow');g.decline();assert.equal(g.p(0).field[0].uid,monster.uid);assert.equal(g.pending,null);
});
test('battle-only and event-only spells remain unavailable during idle priority',()=>{
 const g=fresh();const ids=['td010012','td010011','td040013','bt010058','bt040101','bt010059'];const cards=ids.map(id=>hand(g,id,1));g.passPriority();for(const c of cards)assert.equal(g.canSpell(c.uid,1),false,c.id);assert.throws(()=>g.spell(cards[0].uid,{owner:0}));g.decline();assert.equal(g.phase,'main');
});
test('passing both fighters advances exactly once; a response to an idle Counter is allowed',()=>{
 const g=fresh();g.strictPriority=true;g.advance();g.decline();assert.equal(g.phase,'attack');g.passPriority();const c=hand(g,'td030014',1),abra=hand(g,'bt010059');g.spell(c.uid,{owner:1});assert.equal(g.pending.owner,0);assert.equal(g.canSpell(abra.uid,0),true);g.spell(abra.uid,{owner:0});assert.equal(g.pending,null);assert.ok(g.p(1).drop.some(x=>x.uid===c.uid));assert.equal(g.p(1).gauge.length,10);assert.equal(g.phase,'attack');
});
test('free Counter Act abilities retain costs, targets and once-per-turn restrictions',()=>{
 let g=fresh();const muraku=field(g,'eb010020',1),discard=hand(g,'td010001',1);g.passPriority();const entry=g.boosterAbilities(1).find(a=>a.slot===0&&a.kind==='exp0');assert.ok(entry);g=restored(g);g.ability(entry.slot,entry.kind,entry.options[0].key);assert.equal(g.pending,null);assert.ok(g.p(1).drop.some(c=>c.uid===discard.uid));assert.equal(g.stats(g.p(1).field[0],1,0).power,C[muraku.id].power+C[discard.id].power);g.passPriority();assert.ok(!g.boosterAbilities(1).some(a=>a.slot===0&&a.kind==='exp0'));
});
test('unrestricted Counters can begin an exchange in own Attack and Final',()=>{
 for(const phase of ['attack','final']){const g=fresh();g.phase=phase;const c=hand(g,'td030014');hand(g,'td030014',1);assert.equal(g.canSpell(c.uid,0),true);g.spell(c.uid);assert.equal(g.pending.owner,1);g.decline();assert.equal(g.phase,phase);assert.equal(g.p(0).gauge.length,12);}
});
test('Begone cannot nullify size 3 calls and Abra cannot nullify an equip declaration',()=>{
 const g=fresh(),monster=hand(g,'td010001'),begone=hand(g,'bt010030',1);hand(g,'td030014',1);g.call(monster.uid,0);assert.equal(g.canSpell(begone.uid,1),false);g.decline();const item=hand(g,'td010014'),abra=hand(g,'bt010059',1);g.spell(item.uid);assert.equal(g.pending.type,'counterWindow');assert.equal(g.canSpell(abra.uid,1),false);g.decline();assert.equal(g.p(0).item.uid,item.uid);
});
test('declared target leaving during a Counter does not move its replacement or lose the spell',()=>{
 const g=fresh(),original=hand(g,'td070009'),reply=hand(g,'td070009',1),monster=field(g,'td010001',1);g.spell(original.uid,{choice:'1:0'});g.spell(reply.uid,{owner:1,choice:'1:0'});assert.equal(g.pending,null);assert.ok(g.p(1).hand.some(c=>c.uid===monster.uid));assert.equal(g.p(0).drop.filter(c=>c.uid===original.uid).length,1);
});
test('a paid field Act declaration can be answered before its effect',()=>{
 const g=fresh(),muraku=field(g,'eb010020'),discard=hand(g,'td010001'),reply=hand(g,'td030014',1);const a=g.boosterAbilities(0).find(a=>a.kind==='exp0');g.ability(a.slot,a.kind,a.options[0].key);assert.ok(g.p(0).drop.some(c=>c.uid===discard.uid));assert.equal(g.stats(muraku,0,0).power,C[muraku.id].power);g.spell(reply.uid,{owner:1});assert.equal(g.pending,null);assert.equal(g.stats(muraku,0,0).power,C[muraku.id].power+C[discard.id].power);
});
test('online priority is independent of the opponent hand and rejects wrong-seat commands',async()=>{
 const api=await import('../supabase/functions/_shared/match.mjs');const states=[];
 for(const hasCounter of [false,true]){
  const g=fresh(),c=hand(g,'td030014');if(hasCounter)hand(g,'td030014',1);
  let room=api.newRoom('alice',crypto.randomUUID(),'Alice','td07');room=api.joinRoom(room,'bob','Bob');room.state=g.toJSON();room.status='playing';
  const send=(user,method,args=[])=>{room=api.applyCommand(room,user,{id:crypto.randomUUID(),version:room.version,method,args},()=>.4).room;};
  send('alice','spell',[c.uid]);states.push(room.state.pending.type);assert.equal(room.state.pending.owner,1);
  assert.throws(()=>send('alice','decline'),/Wait for your turn/);
  room.state.counterExchange={window:{privateSentinel:'do-not-project',cast:{c:g.p(1).deck[0]}}};
  for(const user of ['alice','bob']){const view=api.projectRoom(room,user);assert.equal(view.game.counterExchange,undefined);assert.equal(view.game.pending.cast,undefined);assert.ok(!JSON.stringify(view).includes('do-not-project'));}
  room.state.counterExchange=null;send('bob','decline');assert.equal(room.state.pending,null);assert.equal(room.state.players[0].gauge.length,12);
 }
 assert.deepEqual(states,['spellWindow','spellWindow']);
});
test('older Dragonic Thunder can respond to a spell declaration outside battle',()=>{
 const g=fresh(),original=hand(g,'td030014'),counter=hand(g,'cp010037',1);field(g,'td010007');g.spell(original.uid);assert.equal(g.canSpell(counter.uid,1),true);g.spell(counter.uid,{owner:1,choice:'0:0'});assert.equal(g.p(0).field[0],null);assert.equal(g.pending,null);assert.equal(g.p(0).gauge.length,12);
});
test('older Aura Boost pays life before an opponent response, then grants its power',()=>{
 const g=fresh(),source=field(g,'cp010008');hand(g,'td030014',1);g.ability(0,'auraBoost');assert.equal(g.p(0).life,9);assert.equal(g.stats(source,0,0).power,C[source.id].power);assert.equal(g.pending.owner,1);g.decline();assert.equal(g.stats(source,0,0).power,C[source.id].power+3000);
});
test('Dragon’s Seal can be used at idle timing and retains a private reveal choice across restore',()=>{
 let g=fresh();g.p(1).life=3;const seal=g.card('bt010025'),monster=g.card('td010007');seal.souls.push(monster);g.p(1).sets.push(seal);g.passPriority();assert.ok(g.boosterAbilities(1).some(a=>a.kind==='dragonSeal'));g.ability(4,'dragonSeal');assert.equal(g.pending.effect,'bt01:sealCall');g=restored(g);g.choose(monster.uid+',0');assert.equal(g.p(1).field[0].uid,monster.uid);assert.equal(g.pending,null);assert.equal(g.phase,'main');
});
test('a generic Counter can precede an impact, and Emperor Shield cancels a nullifiable impact',()=>{
 for(const id of ['td030014','bt030104']){const g=fresh();g.phase='final';field(g,'td070001',0,1);const impact=hand(g,'bt010013'),counter=hand(g,id,1);const hardcore=Object.values(C).find(c=>c.effect==='hardcore');impact.id=hardcore.id;g.impact(impact.uid);assert.equal(g.pending.type,'impact');assert.equal(g.canSpell(counter.uid,1),true);g.spell(counter.uid,{owner:1});assert.equal(g.pending,null);assert.equal(g.p(1).life,id==='bt030104'?10:7);}
});
