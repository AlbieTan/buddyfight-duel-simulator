const test=require('node:test'),assert=require('node:assert/strict');
const {create,scenarios}=require('../dist/practice-data.js');
const {C}=require('../dist/cards.js');
const {Duel}=require('../dist/expansion-specials.js');
const Rules=require('../dist/deck-rules.js');
function count(g){const uids=new Set();function visit(value){if(!value||typeof value!=='object')return;if(value.id&&Number.isInteger(value.uid))uids.add(value.uid);Object.values(value).forEach(visit);}visit(g.toJSON());return uids.size;}
function settle(g){let limit=80;while(g.pending&&limit--){const a=g.pending;if(a.type==='attack')g.resolveAttack();else if(a.type==='soulguard')g.soulguard(true);else if(a.type==='choice'||a.type==='move'){const option=a.specialKind==='soulRecycle'?a.options.find(o=>o.uid):a.options.find(o=>o.key==='skip')||a.options[0];g.choose(option.key);}else g.decline();}assert.ok(limit>0);}
function preparedAttack(g,fighter=false){g.active=1;g.turn=4;g.phase='attack';g.attacks=0;g.attack([0],fighter?'fighter':0);settle(g);}
test('all nine practice fixtures use legal recipes, conserve 100 cards and restore their opening state',()=>{assert.equal(scenarios.length,9);for(const s of scenarios){const g=create(s.id);assert.equal(count(g),100,s.id);for(const p of g.players)assert.equal(Rules.validate(p.deckDefinition).valid,true,s.id);assert.deepEqual(Duel.restore(g.toJSON()).toJSON(),g.toJSON());assert.equal(s.complete(g),false,s.id+' must start unfinished');}});
const actions={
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
for(const s of scenarios)test('guided scenario reaches its expected result: '+s.title,()=>{const g=create(s.id);actions[s.id](g);assert.ok(s.complete(g),s.id);assert.equal(count(g),100);});
