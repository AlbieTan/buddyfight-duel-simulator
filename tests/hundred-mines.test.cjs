const test=require('node:test'),assert=require('node:assert/strict');
const {Duel}=require('../dist/hundred-engine.js'),{C}=require('../dist/cards.js');
function make(){const g=new Duel({decks:['td01','td03'],random:()=>.4,strictPriority:true});g.pending=null;g.queue=[];g.autoStandby=[];g.autoFrame=null;g.startFlow=null;g.active=1;g.hundredTurnOwner=1;g.turn=3;g.phase='main';for(const p of g.players){p.field=[null,null,null];p.sets=[];p.item=null;p.hand=[];p.used=[];p.gauge=Array.from({length:6},()=>g.card('td010002'));}return g;}
function settle(g){for(let i=0;g.pending&&i<100;i++){if(g.pending.type==='attack')break;if(g.pending.options?.length&&!g.pending.freeCounter)g.choose(g.pending.options.find(o=>o.key==='skip')?.key||g.pending.options[0].key);else g.decline();}assert.ok(!g.pending||g.pending.type==='attack');}
test('spell-cast mines trigger once per physical card and turn',()=>{
 const g=make();g.p(0).field[0]=g.card('heb030011');let spell=g.card('td030014');g.p(1).hand=[spell];g.spell(spell.uid,{owner:1});settle(g);assert.equal(g.p(1).life,9);spell=g.card(spell.id);g.p(1).hand=[spell];g.spell(spell.uid,{owner:1});settle(g);assert.equal(g.p(1).life,9);g.turn++;g.p(1).hand=[g.card(spell.id)];g.spell(g.p(1).hand[0].uid,{owner:1});settle(g);assert.equal(g.p(1).life,8);
});
test('separate equip and set-spell mines have separate once-per-turn limits',()=>{
 const g=make();g.p(0).field[0]=g.card('hbt030118');for(const id of ['hsd020015','heb040034','hsd020015']){const c=g.card(id);g.p(1).hand=[c];g.spell(c.uid,{owner:1});settle(g);}assert.equal(g.p(1).life,8);
});
test('inherited identical mines trigger twice and declared triggers survive removal of their soul',()=>{
 const g=make(),host=g.card('heb030004');host.souls=[g.card('htd020004'),g.card('htd020004')];g.p(0).field[1]=host;const entered=g.card('htd010003');g.p(1).field[0]=entered;g.triggerHundred(0,'opponentEntry',{card:entered,slot:0});g.p(0).drop.push(host.souls.pop());g.pump();settle(g);assert.equal(g.p(1).life,8);host.abilitiesNullified=true;g.turn++;g.enterEffects(entered,0);settle(g);assert.equal(g.p(1).life,8);
});
test('draw mines fire for each actual card drawn, respect the owner’s life and do not trigger on gauge',()=>{
 const g=make();g.p(0).field[0]=g.card('hbt040008');g.p(0).life=6;g.take(g.p(1),3,g.p(1).hand);g.pump();settle(g);assert.equal(g.p(1).life,7);g.take(g.p(1),2,g.p(1).gauge);g.pump();settle(g);assert.equal(g.p(1).life,7);g.p(0).life=7;g.take(g.p(1),2,g.p(1).hand);g.pump();settle(g);assert.equal(g.p(1).life,7);
});
test('a mine-damage reaction needs damage actually dealt; Call Dragon drops only after a successful hit',()=>{
 const g=make(),source=g.card('heb030020');g.p(0).field[0]=source;g.p(1).chillax=true;g.take(g.p(1),1,g.p(1).gauge);g.pump();settle(g);assert.equal(g.p(0).field[0],source);assert.equal(g.p(1).life,11);g.turn++;g.take(g.p(1),1,g.p(1).gauge);g.pump();settle(g);assert.equal(g.p(0).field[0],null);assert.equal(g.p(1).life,10);
});
test('a soul’s own mine works on a plain Neodragon, even if the host’s abilities are nullified',()=>{
 const g=make(),host=g.card('htd010001');host.souls=[g.card('heb040012')];host.abilitiesNullified=true;g.p(0).field[1]=host;g.p(1).item=g.card('hsd020015');g.phase='attack';g.attack([3],1);settle(g);assert.equal(g.p(1).life,9);assert.equal(g.pending.type,'attack');
});
test('a Set Impact pays its two drop-zone souls, has one Impact Counter window and remains on the field',()=>{
 const g=make();g.active=0;g.hundredTurnOwner=0;g.phase='final';const c=g.card('heb030012');g.p(0).hand=[c];g.p(0).drop=[g.card('htd020004'),g.card('htd020005')];g.impact(c.uid);for(let n=0;g.pending?.type==='choice'&&n<10;n++)g.choose(g.pending.options[0].key);assert.equal(g.pending.type,'impact');assert.equal(g.pending.owner,1);assert.equal(c.souls.length,2);g.decline();settle(g);assert.equal(g.p(0).sets[0].uid,c.uid);assert.equal(g.p(0).sets[0].souls.length,2);assert.equal(g.p(0).gauge.length,4);assert.equal(g.p(0).drop.length,2);
});
test('nullifying a Set Impact drops the paid soul cards and never sets the Impact',()=>{
 const g=make();g.active=0;g.phase='final';const c=g.card('heb030012'),counter=g.card('bt030104');g.p(0).hand=[c];g.p(0).drop=[g.card('htd020004'),g.card('htd020005')];g.p(1).hand=[counter];g.impact(c.uid);for(let n=0;g.pending?.type==='choice'&&n<10;n++)g.choose(g.pending.options[0].key);assert.equal(g.canSpell(counter.uid,1),true);g.spell(counter.uid,{owner:1});settle(g);assert.equal(g.p(0).sets.length,0);assert.equal(c.souls.length,0);assert.equal(g.p(0).drop.length,5);
});
