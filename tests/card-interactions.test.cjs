const test=require('node:test'),assert=require('node:assert/strict'),controller=require('./controller-harness.cjs');
test('left-click selection keeps the duel usable and explicit inspection opens the large popup',()=>{
 const h=controller();h.run('legacyStart(0); selectCard(game.p(0).hand[0].uid)');
 assert.equal(h.el('#dialog').open,false);
 const selected=h.run('selected');
 h.run('enlarge(game.p(0).hand[0].id)');
 assert.equal(h.el('#dialog').open,true);assert.equal(h.run('selected'),selected);
 assert.match(h.el('#dialog-content').innerHTML,/compact-card/);
});
test('field previews switch with turn ownership and hand cards have no stat overlays',()=>{
 const h=controller();h.run(`legacyStart(0);game.phase='attack';game.p(0).field[0]={uid:9999,id:'drum',rest:false,souls:[]};game.p(1).field[0]={uid:9998,id:'jack',rest:false,souls:[]};`);
 const html=h.run('field(0)');assert.match(html,/data-stat-role="offense"/);assert.match(html,/>Power</);assert.match(html,/>Size</);assert.doesNotMatch(html,/>Defense</);
 assert.match(h.run('field(1)'),/data-stat-role="defense"/);
 h.run('game.active=1');assert.match(h.run('field(0)'),/data-stat-role="defense"/);assert.doesNotMatch(h.run('field(0)'),/>Power<|>Size</);
 assert.match(h.run('field(1)'),/data-stat-role="offense"/);
 assert.doesNotMatch(h.run('hand()'),/live-card-stats|field-stat-preview/);
 assert.match(h.run('cardStatBadges(C.drum,{power:12000,critical:4,defense:9000},0)'),/12,000/);
 assert.match(h.run('cardStatBadges(C.drum,{power:12000,critical:4,defense:9000},0)'),/<b>0<\/b>/);
});
test('field preview uses live battle stats and weapons have no defensive box',()=>{
 const h=controller();h.run(`legacyStart(0);game.p(0).field[0]={uid:9999,id:'drum',rest:false,souls:[]};game.stats=()=>({power:12000,defense:9000,critical:4});`);
 assert.match(h.run('fieldStatPreview(game.p(0).field[0],0,0)'),/12,000/);
 h.run('game.active=1');assert.match(h.run('fieldStatPreview(game.p(0).field[0],0,0)'),/9,000/);
 assert.equal(h.run("fieldStatPreview({id:'sword'},0,3)"),'');
 assert.doesNotMatch(h.run('cardStatBadges(C.sword)'),/Defense/);
});
test('the battlefield Decks control opens its viewer while preserving the duel',()=>{
 const h=controller();h.run('legacyStart(0);render()');
 assert.match(h.el('#app').innerHTML,/<button data-action="deck-view" data-owner="0">Decks<\/button>/);
 const before=h.run('JSON.stringify(game)');
 h.listeners.click({target:{closest:selector=>selector==='[data-action]'?{dataset:{action:'deck-view',owner:'0'}}:null}});
 assert.equal(h.el('#dialog').open,true);assert.equal(h.run('JSON.stringify(game)'),before);
});
test('Escape cancels targeting without changing the game or spending resources',()=>{
 const h=controller();h.run('legacyStart(0);selected=game.p(0).hand[0].uid;placing=true;chosen=[0];');
 const before=h.run('JSON.stringify(game)');let prevented=false;
 h.listeners.keydown({key:'Escape',target:{closest:()=>null},preventDefault(){prevented=true;}});
 assert.equal(h.run('selected'),null);assert.equal(h.run('placing'),false);assert.equal(h.run('chosen.length'),0);
 assert.equal(h.run('JSON.stringify(game)'),before);assert.ok(prevented);
});
test('right-click inspects only an exposed face-up card and never selects or issues a command',()=>{
 const h=controller();h.run('legacyStart(0)');const before=h.run('JSON.stringify(game)');let prevented=false;
 const image={dataset:{cardImage:'drum'}};const target={closest:()=>({querySelector:()=>image})};
 h.listeners.contextmenu({target,preventDefault(){prevented=true;}});
 assert.ok(prevented);assert.equal(h.el('#dialog').open,true);assert.equal(h.run('JSON.stringify(game)'),before);assert.equal(h.run('selected'),null);
 h.el('#dialog').open=false;prevented=false;image.dataset.cardImage='unknown-face-down';
 h.listeners.contextmenu({target,preventDefault(){prevented=true;}});
 assert.equal(h.el('#dialog').open,false);assert.equal(prevented,false);
});
