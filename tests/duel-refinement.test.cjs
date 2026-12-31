const test=require('node:test'),assert=require('node:assert/strict'),controller=require('./controller-harness.cjs');
test('unpayable calls explain their availability without issuing a command',()=>{
 const h=controller();h.run("legacyStart(0);game.pending=null;game.phase='main';game.p(0).gauge=[];game.p(0).hand=[{uid:10001,id:'drum'}];selected=10001;");
 const before=h.run('JSON.stringify(game)');assert.equal(h.run('selectedActionStatus().callable'),false);
 assert.match(h.run('handActions()'),/disabled[^>]*data-action="place"/);
 assert.match(h.run('actionbar()'),/Call conditions are not met/);assert.equal(h.run('JSON.stringify(game)'),before);
});
test('declared attacks mark both the attacking and defending monster, including attacker response windows',()=>{
 const h=controller();h.run("legacyStart(0);game.phase='attack';game.p(0).field[0]={id:'drum',uid:10001,souls:[],rest:true};game.p(1).field[1]={id:'jack',uid:10002,souls:[],rest:false};game.pending={type:'attack',owner:0,actor:0,defender:1,attackerWindow:true,slots:[0],target:1,power:5000,critical:3};");
 assert.match(h.run('field(0)'),/battle-attacker/);assert.match(h.run('field(1)'),/battle-defender/);
 assert.match(h.run('field(1)'),/Under attack/);
 h.run("game.pending.actor=1;game.pending.defender=0;game.pending.slots=[1];game.pending.target=0;");
 assert.match(h.run('field(0)'),/battle-defender/);assert.match(h.run('field(1)'),/battle-attacker/);
});
test('multi-target declarations mark all three monsters and clear after the battle',()=>{
 const h=controller();h.run("legacyStart(0);game.phase='attack';game.p(1).field=[0,1,2].map(i=>({id:'jack',uid:10001+i,souls:[],rest:false}));game.pending={type:'attack',owner:0,actor:0,defender:1,slots:[0],target:0,multiTargets:[0,1,2],power:5000,critical:3};");
 assert.equal((h.run('field(1)').match(/battle-defender/g)||[]).length,3);
 h.run('game.pending=null');assert.doesNotMatch(h.run('field(1)'),/battle-defender/);
});
test('legal reactions have inspectable thumbnails and repeated phase keys are suppressed',()=>{
 const h=controller();h.run("legacyStart(0);game.p(0).hand=[{id:'green',uid:10001}];game.p(0).gauge=[];game.pending={type:'attack',owner:0,actor:1,defender:0,slots:[0],target:'fighter',power:5000,critical:2,counterUsed:false};");
 assert.match(h.run('trialResponse()'),/Incoming attack/);assert.match(h.run('trialResponse()'),/response-card-thumb/);
 let prevented=false;h.listeners.keydown({key:'Enter',repeat:true,target:{closest:selector=>selector==='[data-action="next"]'?{}:null},preventDefault(){prevented=true;}});assert.ok(prevented);
});
