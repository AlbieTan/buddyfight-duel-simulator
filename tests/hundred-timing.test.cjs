const test=require('node:test'),assert=require('node:assert/strict');
const {Duel}=require('../dist/hundred-engine.js'),{C}=require('../dist/cards.js');
function make(){const g=new Duel({decks:['td01','td03'],random:()=>.4,strictPriority:true});g.pending=null;g.queue=[];g.autoStandby=[];g.autoFrame=null;g.startFlow=null;g.active=0;g.phase='main';for(const p of g.players){p.field=[null,null,null];p.sets=[];p.item=null;p.hand=[];p.used=[];p.gauge=Array.from({length:6},()=>g.card('td010002'));}return g;}
const restore=g=>Duel.restore(JSON.parse(JSON.stringify(g.toJSON())));
function responses(g){for(let n=0;g.pending&&g.pending.type!=='attack'&&n<50;n++){if(g.pending.options?.length&&!g.pending.freeCounter)g.choose(g.pending.options[0].key);else g.decline();}}
test('field Transform pays once, permits a Counter, preserves identity and grants Buddy Gift once',()=>{
 let g=make(),c=g.card('hsd020006');g.p(0).buddy=c.id;g.p(0).field[0]=c;const a=g.boosterAbilities(0).find(a=>a.slot===0&&a.label.endsWith(' · Buddy Transform'));assert.ok(a);g.ability(0,a.kind);assert.equal(g.p(0).gauge.length,5);assert.equal(g.pending.owner,1);assert.equal(g.p(0).item,null);g=restore(g);g.decline();assert.equal(g.p(0).item.uid,c.uid);assert.equal(g.p(0).field[0],null);assert.equal(g.p(0).life,11);assert.equal(g.p(0).buddyUsed,true);assert.equal(g.boosterAbilities(0).some(a=>a.slot===3&&/Transform/.test(a.label)),false);
 assert.ok(g.targets({zone:'field',side:'own',type:'Item'},0).some(t=>t.slot===3));assert.equal(g.targets({zone:'field',side:'own',type:'Monster'},0).some(t=>t.slot===3),false);
});
test('a Transform source removed by a Counter does not reappear from the drop zone',()=>{const g=make(),c=g.card('hsd020006');g.p(0).hand=[c];const a=g.boosterAbilities(0).find(a=>a.label.endsWith(' · Transform'));g.ability(a.slot,a.kind);g.p(0).hand=[];g.p(0).drop.push(c);g.decline();assert.equal(g.p(0).item,null);assert.equal(g.p(0).gauge.length,5);});
test('a lethal life checkpoint restores safely, spends three gauge and can only save once per game',()=>{
 let g=make(),c=g.card('hsd020014');g.p(0).hand=[c];g.damage(0,12);g.check();assert.equal(g.winner,null);assert.equal(g.pending.eventKind,'lifeZero');g=restore(g);g.spell(c.uid,{owner:0});assert.equal(g.p(0).life,1);assert.equal(g.p(0).gauge.length,3);assert.equal(g.pending,null);assert.equal(g.zeroLifeFrame,null);g.p(0).hand=[g.card(c.id)];g.damage(0,1);g.check();assert.equal(g.winner,1);
});
test('declining a life checkpoint loses immediately and an unaffordable rescue never opens one',()=>{let g=make();g.p(0).hand=[g.card('hsd020014')];g.p(0).life=0;g.check();g.decline();assert.equal(g.winner,1);g=make();g.p(0).hand=[g.card('hsd020014')];g.p(0).gauge=[];g.p(0).life=0;g.check();assert.equal(g.winner,1);});
test('the life rescue cannot be cast as an ordinary Counter or main-phase spell',()=>{const g=make(),c=g.card('hsd020014');g.p(0).hand=[c];assert.equal(g.canSpell(c.uid,0),false);});
test('Solarpanelman discounts spells and its battle trigger chooses an own Superhero',()=>{
 const g=make(),source=g.card('hsd020003'),spell=g.card('hsd020010');g.p(0).field[1]=source;g.p(0).hand=[spell];assert.equal(g.spellCost(C.hsd020011,0),0);g.p(1).field[0]=g.card('td010002');g.active=1;g.hundredTurnOwner=1;g.turn=3;g.phase='attack';g.attack([0],1);g.spell(spell.uid,{owner:0,choice:'0:1'});responses(g);assert.equal(g.pending.type,'attack');assert.equal(g.stats(source,0,1).defense,C[source.id].defense+4000);assert.equal(g.p(0).used.filter(s=>s.startsWith('solarPanel:')).length,1);
});
