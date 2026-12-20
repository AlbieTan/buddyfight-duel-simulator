const test=require('node:test'),assert=require('node:assert/strict');
const {Duel}=require('../dist/hundred-engine.js'),{C,DECKS}=require('../dist/cards.js'),Rules=require('../dist/deck-rules.js');
const make=()=>{const g=new Duel({decks:['td01','td03'],random:()=>.4,strictPriority:true});g.pending=null;g.queue=[];g.autoStandby=[];g.autoFrame=null;g.active=0;g.phase='main';for(const p of g.players){p.field=[null,null,null];p.sets=[];p.item=null;p.hand=[];p.used=[];}return g;};
const restore=g=>Duel.restore(JSON.parse(JSON.stringify(g.toJSON())));
function settle(g){for(let i=0;i<80&&g.pending;i++){if(g.pending.options?.length&&!g.pending.freeCounter)g.choose(g.pending.options[0].key);else g.decline();}assert.equal(g.pending,null);}
test('Hundred inventory has unique IDs, complete numeric releases and no unimplemented card can validate',()=>{
 const {cards}=require('../dist/hundred-data.js');assert.equal(Object.keys(cards).length,950);
 for(const c of Object.values(cards)){assert.ok(C[c.id]);assert.match(c.source,/^https:/);assert.ok(['ready','pending'].includes(c.automation));if(c.type==='Impact'&&c.rules?.spell&&!c.rules.counterImpact)assert.fail(c.number+' uses spell actions for an impact');}
 assert.ok(Object.values(cards).every(c=>c.automation==='ready'));const c=Object.values(C).find(c=>c.world==='Dragon World'&&c.type==='Monster');const original=c.automation;c.automation='pending';const recipe=DECKS.td01.recipe.map(r=>({...r}));recipe[0].count--;recipe.push({id:c.id,count:1});const result=Rules.validate({name:'Unfinished card',flag:DECKS.td01.flag,buddy:DECKS.td01.buddy,recipe});assert.equal(result.valid,false);c.automation=original;assert.ok(result.errors.some(e=>e.includes('still being implemented')));
});
test('Dragon Ein and Parade use attribute permissions; ordinary flags retain their world permissions',()=>{
 const ein='hbt010105',parade='htd020017';assert.equal(C[ein].name,'Dragon Ein');assert.deepEqual(Rules.initialSetup(ein),{life:12,hand:4,gauge:2});
 assert.equal(Rules.compatible('htd010001',ein),true);assert.equal(Rules.compatible('htd020004',parade),true);assert.equal(Rules.compatible('htd010001',parade),false);assert.equal(Rules.compatible('htd010001',DECKS.td01.flag),false);
});
test('Dragon Ein applies its initial setup before the first start phase',()=>{
 const pool=Rules.catalogue.filter(c=>c.type==='Monster'&&c.automation!=='pending'&&Rules.compatible(c.id,'hbt010105')).slice(0,13);
 const deck={name:'Ein setup',flag:'hbt010105',buddy:pool[0].id,recipe:pool.map((c,i)=>({id:c.id,count:i===12?2:4}))};assert.equal(Rules.validate(deck).valid,true);
 const g=new Duel({decks:[deck,'td03'],first:0,random:()=>.4});assert.equal(g.p(0).life,12);assert.equal(g.p(0).hand.length,4);assert.equal(g.p(0).gauge.length,2);
});
test('verified retail recipes separate flag and buddy and all four starters validate',()=>{
 const recipes=require('../tools/research/hundred-retail-recipes.json');assert.equal(recipes.length,4);
 for(const recipe of recipes){assert.equal(recipe.stock.reduce((n,r)=>n+r.count,0),52);const result=Rules.validate(recipe.definition);assert.equal(result.total,50);assert.equal(result.valid,true,recipe.definition.name);}
});
test('Omni Lords are permitted across worlds with a one-copy off-world limit',()=>{
 const c=Object.values(C).find(c=>c.number?.startsWith('H-')&&c.rules?.omniLord&&c.world!=='Dragon World');assert.ok(c);assert.equal(Rules.compatible(c.id,DECKS.td01.flag),true);
 const result=Rules.validate({name:'Omni limit',flag:DECKS.td01.flag,buddy:DECKS.td01.buddy,recipe:[...DECKS.td01.recipe,{id:c.id,count:2}]});assert.ok(result.errors.some(e=>e.includes('at most one copy')));
});
test('Crossnize exposes a main-phase action, permits a Counter, and restores the held declaration',()=>{
 let g=make();const source=g.card('htd010009'),host=g.card('htd010003');g.p(0).field=[source,host,null];const a=g.boosterAbilities(0).find(a=>a.slot===0&&/Crossnize/.test(a.label));assert.ok(a);assert.deepEqual(a.options.map(o=>o.key),['0:1']);g.ability(0,a.kind,'0:1');assert.equal(g.pending.owner,1);assert.equal(g.p(0).field[0].uid,source.uid);g=restore(g);g.decline();assert.equal(g.p(0).field[0],null);assert.equal(g.p(0).field[1].souls[0].uid,source.uid);assert.equal(g.stats(g.p(0).field[1],0,1).defense,C[host.id].defense+2000);
 g.phase='attack';assert.equal(g.boosterAbilities(0).some(a=>/Crossnize/.test(a.label)),false);
});
test('Crossnize cannot attach to a replacement target after a Counter',()=>{
 const g=make(),source=g.card('htd010006'),host=g.card('htd010003');g.p(0).field=[source,host,null];const a=g.boosterAbilities(0).find(a=>a.slot===0);g.ability(0,a.kind,'0:1');g.p(0).field[1]=g.card('htd010001');g.decline();assert.equal(g.p(0).field[0].uid,source.uid);assert.equal(g.p(0).field[1].souls.length,0);
});
test('Crossnize drops the source monster’s old souls instead of nesting them in its new host',()=>{
 const g=make(),source=g.card('htd010009'),host=g.card('htd010003'),oldSoul=g.card('td010002');source.souls.push(oldSoul);g.p(0).field=[source,host,null];const a=g.boosterAbilities(0).find(a=>a.slot===0);g.ability(0,a.kind,'0:1');g.decline();assert.deepEqual(host.souls.map(c=>c.uid),[source.uid]);assert.equal(source.souls.length,0);assert.ok(g.p(0).drop.some(c=>c.uid===oldSoul.uid));
});
test('Move and Penetrate soul grants disappear when the granting soul leaves',()=>{
 const g=make(),host=g.card('htd010003');host.souls=[g.card('htd010007'),g.card('htd010006')];g.p(0).field[1]=host;assert.equal(!!g.canMove(host,0),true);assert.equal(g.stats(host,0,1).penetrate,true);host.souls=[];assert.equal(!!g.canMove(host,0),false);assert.equal(g.stats(host,0,1).penetrate,false);host.abilitiesNullified=true;assert.equal(g.soulGrants(host).length,0);
});
test('printed grants and conditional keywords do not become innate abilities',()=>{
 const g=make(),vogel=g.card('htd010007'),cavalier=g.card('htd010006'),boosted=g.card('hsd010003');g.p(0).field=[vogel,cavalier,boosted];
 assert.equal(!!g.canMove(vogel,0),false);assert.equal(g.stats(cavalier,0,1).penetrate,false);assert.equal(!!g.canMove(boosted,0),false);
 g.p(0).item=g.card('hsd010015');assert.equal(!!g.canMove(boosted,0),true);assert.equal(!!g.canMove(vogel,0),false);
});
test('Thunder Mine tracks physical sources and each turn; unrelated sizes do not trigger it',()=>{
 const g=make();g.p(0).field=[g.card('htd020004'),null,g.card('htd020004')];g.active=1;const entered=g.card('htd010003');assert.equal(C[entered.id].size,2);g.p(1).field[0]=entered;g.enterEffects(entered,0);settle(g);assert.equal(g.p(1).life,8);g.enterEffects(entered,0);settle(g);assert.equal(g.p(1).life,8);g.turn++;g.enterEffects(entered,0);settle(g);assert.equal(g.p(1).life,6);
 const small=g.card('htd020008');g.p(1).field[0]=small;g.turn++;g.enterEffects(small,0);settle(g);assert.equal(g.p(1).life,6);
});
