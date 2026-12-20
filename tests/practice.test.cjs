const test=require('node:test'),assert=require('node:assert/strict');
const {create,scenarios}=require('../dist/practice-data.js');
const {C}=require('../dist/cards.js');
const {Duel}=require('../dist/hundred-engine.js');
const Rules=require('../dist/deck-rules.js');
function count(g){const uids=new Set();function visit(value){if(!value||typeof value!=='object')return;if(value.id&&Number.isInteger(value.uid))uids.add(value.uid);Object.values(value).forEach(visit);}visit(g.toJSON());return uids.size;}
function settle(g){let limit=80;while(g.pending&&limit--){const a=g.pending;if(a.type==='attack')g.resolveAttack();else if(a.type==='soulguard')g.soulguard(true);else if(a.type==='choice'||a.type==='move'){const option=a.specialKind==='soulRecycle'?a.options.find(o=>o.uid):a.options.find(o=>o.key==='skip')||a.options[0];g.choose(option.key);}else g.decline();}assert.ok(limit>0);}
function preparedAttack(g,fighter=false){g.active=1;g.turn=4;g.phase='attack';g.attacks=0;g.attack([0],fighter?'fighter':0);settle(g);}
test('all practice fixtures use legal recipes, conserve 100 cards and restore their opening state',()=>{assert.equal(scenarios.length,31);for(const s of scenarios){const g=create(s.id);assert.equal(count(g),100,s.id);for(const p of g.players)assert.equal(Rules.validate(p.deckDefinition).valid,true,s.id);assert.deepEqual(Duel.restore(g.toJSON()).toJSON(),g.toJSON());assert.equal(s.complete(g),false,s.id+' must start unfinished');}});
const actions={
 'dragoenergy-together'(g){g.spellMany(g.p(0).hand.map(c=>({uid:c.uid,choice:'0:1'})));settle(g);},
 'dragoenergy-nullify-one'(g){g.spellMany(g.p(0).hand.map(c=>({uid:c.uid,choice:'0:1'})));const c=g.p(1).hand[0];g.spell(c.uid,{owner:1,choice:g.spellOptions(c.uid,1)[1].key});settle(g);},
 'start-checkpoints'(g){g.spell(g.p(0).hand.find(c=>c.id==='td050013').uid);settle(g);g.charge(null);settle(g);},
 'auto-source-return'(g){g.choose('1:0');const c=g.p(1).hand.find(c=>c.id==='bt010015');g.spell(c.uid,{owner:1,choice:'0:0'});settle(g);},
 'auto-target-return'(g){g.choose('1:0');g.spell(g.p(1).hand[0].uid,{owner:1});settle(g);},
 'auto-order'(g){g.choose(g.pending.options[1].key);settle(g);},
 'counter-speed-summon'(g){const c=g.p(0).hand.find(c=>c.id==='td070011');g.spell(c.uid,{owner:0,choice:g.spellOptions(c.uid,0)[0].key});settle(g);},
 'counter-ragnarok'(g){g.spell(g.p(0).hand[0].uid,{owner:0});settle(g);},
 'counter-muraku'(g){const a=g.boosterAbilities(0).find(a=>a.kind==='exp0');g.ability(a.slot,a.kind,a.options[0].key);settle(g);},
 'dullahan-late-call'(g){g.spell(g.p(0).hand[0].uid);g.call(g.p(0).hand[0].uid,0);g.advance();g.attack([0],'fighter');settle(g);},
 'fimbulwinter-last-soul'(g){g.call(g.p(0).hand[0].uid,0);g.choose('1:4:0');settle(g);},
 'ragnarok-survivor'(g){g.spell(g.p(0).hand[0].uid);settle(g);},
 'ragnarok-lifelink'(g){g.spell(g.p(0).hand[0].uid);settle(g);},
 'prydwen-counter-equip'(g){g.spell(g.p(0).hand[0].uid,{owner:0});g.ability(3,'exp0');settle(g);},
 move(g){g.advance();g.choose('1');g.choose('skip');},
 'buddy-soul'(g){g.spell(g.p(0).hand[0].uid,{choice:'0:0'});assert.equal(g.hasSoulguard(g.p(0).field[0]),true);preparedAttack(g);},
 'multi-attack'(g){g.attack([0],1);settle(g);},
 successor(g){g.choose(String(g.p(0).hand[0].uid));assert.equal(g.p(0).gauge.length,5);},
 shikigami(g){g.ability(0,'exp0',String(g.p(0).hand[0].uid));g.choose('2');},
 'secret-sword'(g){const a=g.boosterAbilities(0).find(a=>a.kind==='expSecret');g.ability(a.slot,a.kind,a.options[0].key);},
 ride(g){g.ability(1000+g.p(0).hand[0].uid,'expRide');assert.equal(g.p(0).gauge.length,6);preparedAttack(g,true);assert.ok(g.log.some(l=>l.text==='The attack dealt no damage.'));assert.ok(!g.log.some(l=>l.text==='You took 2 damage.'));},
 'death-tallica'(g){g.ability(0,'exp0');settle(g);},
 'extra-turn'(g){g.spell(g.p(0).hand[0].uid);g.advance();g.advance();g.advance();}
};
for(const s of scenarios.filter(s=>actions[s.id]))test('guided scenario reaches its expected result: '+s.title,()=>{const g=create(s.id);actions[s.id](g);assert.ok(s.complete(g),s.id);assert.equal(count(g),100);});

test('Dullahan survives restore, grants only matching later entries, and expires next turn',()=>{
 let g=create('dullahan-late-call');g.spell(g.p(0).hand[0].uid);g=Duel.restore(g.toJSON());
 const other=g.p(0).deck.find(c=>C[c.id].type==='Monster'&&!C[c.id].attribute?.includes('Wydar Sarkal')&&C[c.id].size<=2);
 assert.ok(other);g.p(0).deck.splice(g.p(0).deck.indexOf(other),1);g.p(0).hand.push(other);g.call(other.uid,0);settle(g);assert.equal(!!other.turnDouble,false);
 // Replace the non-matching test monster with the prepared Cetus.
 const cetus=g.p(0).hand.find(c=>C[c.id].name==='Colossal Sea Monster, Cetus');g.call(cetus.uid,0);settle(g);assert.equal(g.attackLimit(cetus,0),2);g.advance();g.attack([0],'fighter');settle(g);assert.equal(cetus.rest,false);g.advance();g.advance();assert.equal(g.attackLimit(cetus,0),1);assert.equal(g.p(0).fieldTurnBuffs,undefined);assert.equal(count(g),100);
});
test('Fimbulwinter draws only on a positive-to-zero soul transition, including a restored choice',()=>{
 let g=create('fimbulwinter-last-soul'),set=g.p(1).sets[0];set.souls.push(g.p(1).deck.pop());g.call(g.p(0).hand[0].uid,0);g=Duel.restore(g.toJSON());g.choose('1:4:0');assert.equal(g.p(1).hand.length,0);assert.equal(g.p(1).sets[0].souls.length,1);
 set=g.p(1).sets[0];g.schedule(1,[{op:'fimbulwinter'}],{owner:1,uid:set.uid});assert.equal(g.p(1).hand.length,1);g.schedule(1,[{op:'fimbulwinter'}],{owner:1,uid:set.uid});assert.equal(g.p(1).hand.length,1);assert.equal(count(g),100);
});
test('Ragnarok clears temporary nullification from surviving and destroyed physical cards',()=>{
 const g=create('ragnarok-survivor');actions['ragnarok-survivor'](g);const survivor=g.p(1).field[0];assert.equal(g.hasSoulguard(survivor),true);assert.equal(g.p(0).life,8);assert.equal(g.p(0).gauge.length,5);assert.equal(survivor.souls.length,1);
 const wiped=create('ragnarok-lifelink');actions['ragnarok-lifelink'](wiped);assert.equal(wiped.p(1).life,10);assert.ok(wiped.p(1).drop.every(c=>!c.abilitiesNullified));assert.ok(wiped.queue.every(j=>j.action!=='restoreMonsterAbilities'));assert.equal(count(wiped),100);
});
test('shared server rules reproduce all five audited scenarios without private client-only state',async()=>{
 const server=await import('../supabase/functions/_shared/rules.mjs');
 for(const id of ['dragoenergy-together','dragoenergy-nullify-one','dullahan-late-call','fimbulwinter-last-soul','ragnarok-survivor','ragnarok-lifelink','prydwen-counter-equip','counter-speed-summon','counter-ragnarok','counter-muraku','start-checkpoints','auto-source-return','auto-target-return','auto-order']){const g=server.Duel.restore(create(id).toJSON());actions[id](g);assert.equal(scenarios.find(s=>s.id===id).complete(g),true,id);assert.equal(count(g),100,id);}
});
