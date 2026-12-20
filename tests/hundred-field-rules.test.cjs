const test=require('node:test'),assert=require('node:assert/strict');
const {Duel}=require('../dist/hundred-engine.js'),{C}=require('../dist/cards.js');
function make(){const g=new Duel({decks:['td01','td03'],random:()=>.4,strictPriority:true});g.pending=null;g.queue=[];g.autoStandby=[];g.autoFrame=null;g.startFlow=null;g.active=0;g.turn=3;g.phase='main';for(const p of g.players){p.field=[null,null,null];p.sets=[];p.item=null;p.hand=[];p.used=[];p.gauge=Array.from({length:8},()=>g.card('td010002'));}return g;}
function settle(g){for(let n=0;g.pending&&n<100;n++){if(g.pending.type==='size')break;if(g.pending.type==='attack')g.resolveAttack();else if(g.pending.type==='soulguard')g.soulguard(false);else if(g.pending.options?.length&&!g.pending.freeCounter)g.choose(g.pending.options.find(o=>o.key==='skip')?.key||g.pending.options[0].key);else g.decline();}}
test('Dragon Throne requires Dragon Ein and protects itself and items without protecting monsters',()=>{
 const g=make(),throne=g.card('hbt010103');g.p(0).hand=[throne];assert.equal(g.canSpell(throne.uid,0),false);g.p(0).flag='hbt010105';g.spell(throne.uid,{owner:0});settle(g);assert.equal(g.sizeLimit(0),4);throne.abilitiesNullified=true;assert.equal(g.sizeLimit(0),4);g.p(0).item=g.card('hsd020015');g.destroyField(0,4);assert.equal(g.p(0).sets[0],throne);g.destroyField(0,3);assert.ok(g.p(0).item);g.moveRuleTarget({owner:0,slot:4},'hand');assert.equal(g.p(0).sets[0],throne);g.moveRuleTarget({owner:0,slot:3},'hand');assert.ok(g.p(0).item);
});
test('Azi Dahaka cannot sacrifice its only size-limit permission to pay its call cost',()=>{
 const g=make(),throne=g.card('hbt010103'),azi=g.card('hbt010101');g.p(0).flag='hbt010105';g.p(0).sets=[throne];g.p(0).hand=[azi];assert.equal(g.canCall(azi.uid,0),false);const older=g.card('td010007');g.p(0).field[0]=older;assert.equal(g.canCall(azi.uid,0),true);g.call(azi.uid,1);assert.equal(g.pending.effect,'bt01:expansionCall');assert.deepEqual(g.pending.options.map(o=>o.uid),[older.uid]);g.choose(String(older.uid));settle(g);assert.equal(g.p(0).field[1].uid,azi.uid);assert.equal(g.pending,null);
});
test('losing Dragon Throne rechecks size and allows the size-four monster itself to be dropped',()=>{
 const g=make(),throne=g.card('hbt010103'),azi=g.card('hbt010101');g.p(0).sets=[throne];g.p(0).field[1]=azi;g.payFieldRequirement(0,throne.uid,'drop');g.check();assert.equal(g.pending.type,'size');assert.equal(g.pending.last,undefined);g.dropExcess(1);assert.equal(g.p(0).field[1],null);assert.equal(g.p(0).item,null);
});
test('a normal call above size four still protects the newly called monster',()=>{
 const g=make(),c=g.card('td010002');g.p(0).sets=[g.card('hbt010103')];g.p(0).field=[g.card('td010002'),g.card('td010002'),null];g.p(0).hand=[c];g.call(c.uid,2);settle(g);assert.equal(g.pending.type,'size');assert.equal(g.pending.last,2);assert.throws(()=>g.dropExcess(2));g.dropExcess(0);assert.equal(g.pending,null);assert.equal(g.p(0).field[2].uid,c.uid);
});
test('zero defense stays on the field and later battle buffs use the complete signed calculation',()=>{
 const g=make(),target=g.card('hbt010018');assert.equal(C[target.id].defense,4000);g.p(1).field[1]=target;g.action(0,{op:'hundredBuffEnemy',defense:-5000},{});g.check();assert.equal(g.p(1).field[1],target);assert.equal(g.stats(target,1,1).defense,0);g.action(1,{op:'buff',defense:3000,battle:true},{owner:1,target:{owner:1,slot:1}});assert.equal(g.stats(target,1,1).defense,2000);
});
test('Aqulta Gwaneff cannot be equipped normally and nullifies the attacked monster’s Soulguard for the turn',()=>{
 const g=make(),sword=g.card('hbt010104'),target=g.card('td010001');g.p(0).hand=[sword];assert.equal(g.canSpell(sword.uid,0),false);g.p(0).hand=[];g.p(0).item=sword;target.souls=[g.card('td010002')];g.p(1).field[1]=target;g.phase='attack';g.attack([3],1);assert.equal(g.hasSoulguard(target),false);settle(g);assert.equal(g.p(1).field[1],null);
});
test('Aqulta Gwaneff can nullify a solo fighter attack using its field Counter ability',()=>{
 const g=make();g.p(0).item=g.card('hbt010104');g.p(1).field[0]=g.card('td010007');g.active=1;g.phase='attack';g.attack([0],'fighter');const a=g.boosterAbilities(0).find(a=>a.slot===3);assert.ok(a);g.ability(3,a.kind);settle(g);assert.equal(g.p(0).life,10);assert.equal(g.pending,null);
});
test('Superior Buddy grants Penetrate to a buddy monster but not to a transformed buddy item',()=>{
 const g=make(),buddy=g.card('hsd020006');g.p(0).buddy=buddy.id;g.p(0).sets=[g.card('hbt010048')];g.p(0).field[0]=buddy;assert.equal(g.stats(buddy,0,0).penetrate,true);g.p(0).field[0]=null;g.p(0).item=buddy;buddy.ridden=true;assert.equal(g.stats(buddy,0,3).penetrate,false);
});
test('Hero Hunter Sieben pays gauge on attacking as either a monster or transformed item, and can attack at zero gauge',()=>{
 for(const equipped of [false,true]){const g=make(),c=g.card('hbt010061');if(equipped){g.p(0).item=c;c.ridden=true;}else g.p(0).field[0]=c;g.phase='attack';g.p(0).gauge=[g.card('td010002')];g.attack([equipped?3:0],'fighter');settle(g);assert.equal(g.p(0).gauge.length,0);g.turn++;g.attacks=0;c.rest=false;g.attack([equipped?3:0],'fighter');settle(g);assert.equal(g.p(0).gauge.length,0);}
});
