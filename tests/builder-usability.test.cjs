const {test}=require('node:test'),assert=require('node:assert/strict');
const controller=require('./controller-harness.cjs');
const Tools=require('../dist/builder-tools.js'),Rules=require('../dist/deck-rules.js'),{C,DECKS}=require('../dist/cards.js');
function click(h,action,id){const button={dataset:{action,id}};h.listeners.click({target:{closest:selector=>selector==='[data-action]'?button:null},preventDefault(){}});}
function change(h,id,value,dataset={}){const target={id,value,dataset,closest:()=>null};h.listeners.change({target});return target;}

test('attribute, size and base-cost filters compose with text and compatibility, including zero',()=>{
 const flag=DECKS.td01.flag,zero=Tools.catalogue({flag,attribute:'Armordragon',size:'1',cost:'0',type:'Monster'});
 assert.ok(zero.length);assert.ok(zero.every(c=>Tools.attributes(c).includes('Armordragon')&&c.size===1&&(c.cost||0)===0));
 assert.equal(Tools.catalogue({flag,attribute:'Armordrag'}).length,0);
 const large=Tools.catalogue({flag,compatibleOnly:false,size:'3+',cost:'3+'});assert.ok(large.length);assert.ok(large.every(c=>c.type==='Monster'&&c.size>=3&&c.cost>=3));
 assert.equal(Tools.catalogue({flag,type:'Spell',size:'0'}).length,0,'spells are not size-zero monsters');
});
test('disabled additions explain shared printing limits, worlds, My Buddy and off-world Omni Lord',()=>{
 const d=Rules.validate({...DECKS.td01,name:'Limits'}).definition,buddy=d.buddy,my=d.recipe.find(r=>C[r.id].effect==='mybuddy').id;
 d.recipe=d.recipe.filter(r=>C[r.id].effect!=='mybuddy');d.recipe.find(r=>r.id===buddy).count=4;
 assert.match(Tools.addReason(buddy,d),/Four-copy/);assert.match(Tools.addReason(my,d),/fewer than four/);
 const original=Rules.catalogue.find(c=>c.type==='Monster'&&Rules.compatible(c.id,d.flag)&&Object.values(C).some(p=>p.number&&p.id!==c.id&&p.name===c.name&&p.world===c.world));assert.ok(original);const printing=Object.values(C).find(c=>c.id!==original.id&&c.number&&c.name===original.name&&c.world===original.world);d.recipe=d.recipe.filter(r=>C[r.id].name!==original.name);d.recipe.push({id:original.id,count:4});assert.match(Tools.addReason(printing.id,d),/across all printings/);
 assert.match(Tools.addReason(DECKS.td02.buddy,d),/Not playable/);
 const omni=Rules.catalogue.find(c=>c.rules?.omniLord&&c.world!==C[d.flag].world);assert.ok(omni);d.recipe.push({id:omni.id,count:1});assert.match(Tools.addReason(omni.id,d),/one copy/);
 d.recipe.find(r=>r.id===buddy).count=3;d.recipe.push({id:my,count:1});assert.match(Tools.addReason(buddy,d),/With My Buddy/);assert.match(Tools.addReason(my,d),/limited to one/);
});
test('direct quantities reject invalid edits atomically and undo/redo restores the exact recipe',()=>{
 const h=controller();h.run("builderOpen(builderClone('td01'))");const id=h.run("builderDraft.recipe.find(r=>C[r.id].type==='Monster'&&r.id!==builderDraft.buddy).id");h.ctx.cardId=id;
 const before=h.run('JSON.stringify(builderDraft)');for(const value of [-1,1.5,5,NaN]){h.ctx.quantity=value;assert.equal(h.run('builderSetCount(cardId,quantity)'),false);assert.equal(h.run('JSON.stringify(builderDraft)'),before);}
 assert.equal(h.run('builderUndoStack.length'),0);assert.equal(h.run('builderSetCount(cardId,0)'),true);assert.equal(h.run('builderCount(cardId)'),0);
 h.run('builderHistory()');assert.equal(h.run('JSON.stringify(builderDraft)'),before);h.run('builderHistory(true)');assert.equal(h.run('builderCount(cardId)'),0);
 h.run('builderHistory();builderChange(cardId,-1)');assert.equal(h.run('builderRedoStack.length'),0,'a new edit discards redo');
});
test('a failed bulk addition cannot partially increase quantities or spend an undo step',()=>{
 const h=controller();h.run("builderOpen(builderClone('td01'))");const id=h.run("builderDraft.recipe.find(r=>C[r.id].effect==='mybuddy').id");h.ctx.cardId=id;
 const before=h.run('JSON.stringify(builderDraft)');assert.equal(h.run('builderSetCount(cardId,4)'),false);assert.equal(h.run('JSON.stringify(builderDraft)'),before);assert.equal(h.run('builderUndoStack.length'),0);assert.match(h.el('[data-builder-feedback="'+id+'"]').textContent,/limited to one/);
});
test('name typing groups one undo step and flag undo restores its buddy without losing filters',()=>{
 const h=controller();h.run("builderOpen(builderClone('td01'))");const name=h.run('builderDraft.name'),flag=h.run('builderDraft.flag'),buddy=h.run('builderDraft.buddy');
 for(const value of ['A','Al','Alpha'])h.listeners.input({target:{id:'builder-name',value,closest:()=>null}});
 assert.equal(h.run('builderUndoStack.length'),1);h.run('builderHistory()');assert.equal(h.run('builderDraft.name'),name);h.run('builderHistory(true)');assert.equal(h.run('builderDraft.name'),'Alpha');
 h.run("builderAttribute='Armordragon';builderCost='0'");change(h,'builder-flag',h.run('DECKS.td02.flag'));assert.equal(h.run('builderDraft.buddy'),'');h.run('builderHistory()');assert.equal(h.run('builderDraft.flag'),flag);assert.equal(h.run('builderDraft.buddy'),buddy);assert.equal(h.run('builderAttribute'),'Armordragon');assert.equal(h.run('builderCost'),'0');
});
test('saved state follows the saved baseline, while invalid recipes remain drafts and cannot be used',()=>{
 const h=controller();h.run("builderOpen(builderClone('td01'))");click(h,'builder-save');assert.equal(h.el('#builder-save-state').textContent,'Saved in this browser');
 h.run('builderChange(builderDraft.recipe[1].id,-1)');assert.equal(h.run('builderDirty'),true);assert.match(h.el('#builder-status').innerHTML,/50-card minimum/);click(h,'builder-save');assert.equal(h.run('BuddyDeckStore.choices().length'),0);assert.match(h.el('#toast').textContent,/Draft saved/);
 h.run('builderHistory()');assert.equal(h.run('builderDirty'),true,'undo differs from the now-saved 49-card draft');click(h,'builder-save');h.run('builderChange(builderDraft.recipe[1].id,-1);builderHistory()');assert.equal(h.run('builderDirty'),false);assert.equal(h.run('BuddyDeckStore.choices().length'),1);
});
test('saved-deck search and readiness retain drafts with actionable errors and reversible deletion',()=>{
 const h=controller();h.run("start(0);BuddyDeckStore.save({...builderClone('td01'),id:'custom-ready',name:'Ruby Dragon'});BuddyDeckStore.save({...builderClone('td02'),id:'custom-draft',name:'Steel Draft',buddy:'',recipe:[]});builderHome()");
 const savedFight=h.storage.get('buddyfight-dragon-duel-v1');h.run("builderSavedQuery='ruby';builderSavedUpdate()");assert.match(h.el('.saved-decks').innerHTML,/Ruby Dragon/);assert.doesNotMatch(h.el('.saved-decks').innerHTML,/Steel Draft/);
 h.run("builderSavedQuery='';builderSavedFilter='Draft';builderSavedUpdate()");assert.match(h.el('.saved-decks').innerHTML,/What needs fixing/);assert.match(h.el('.saved-decks').innerHTML,/Choose a monster as your buddy/);assert.doesNotMatch(h.el('.saved-decks').innerHTML,/Ruby Dragon/);
 click(h,'builder-delete-ask','custom-draft');assert.match(h.el('.saved-decks').innerHTML,/Keep deck/);assert.equal(h.run('BuddyDeckStore.read().length'),2);click(h,'builder-delete-cancel');assert.equal(h.run('BuddyDeckStore.read().length'),2);
 click(h,'builder-delete','custom-draft');assert.equal(h.run('BuddyDeckStore.read().length'),1);assert.match(h.el('#app').innerHTML,/Undo deletion/);click(h,'builder-delete-undo');assert.equal(h.run('BuddyDeckStore.read().length'),2);assert.equal(h.run("BuddyDeckStore.read().find(d=>d.id==='custom-draft').buddy"),'');assert.equal(h.storage.get('buddyfight-dragon-duel-v1'),savedFight);
});
test('failed deletion writes preserve saved decks and restoration never overwrites an existing identity',()=>{
 const h=controller();h.run("BuddyDeckStore.save({...builderClone('td01'),id:'custom-ready'});builderHome()");const before=h.storage.get('buddyfight-custom-decks-v1'),set=h.ctx.localStorage.setItem;
 h.ctx.localStorage.setItem=()=>{throw Error('full');};h.run("builderDelete('custom-ready')");assert.equal(h.storage.get('buddyfight-custom-decks-v1'),before);assert.match(h.el('#toast').textContent,/could not save/);h.ctx.localStorage.setItem=set;
 h.run("builderDelete('custom-ready');BuddyDeckStore.save({...builderDeleted,name:'Newer version'});builderUndoDelete()");assert.equal(h.run('BuddyDeckStore.read()[0].name'),'Newer version');assert.match(h.el('#toast').textContent,/not been overwritten/);
});

test('resuming a browser draft compares its edits against the actual saved deck',()=>{const h=controller();h.run("builderOpen(builderClone('td01'))");click(h,'builder-save');h.run('builderChange(builderDraft.recipe[1].id,-1);builderOpen(BuddyDeckStore.draft())');assert.equal(h.run('builderDirty'),true);assert.equal(h.run('BuddyDecks.validate(builderDraft).total'),49);assert.equal(h.run('BuddyDecks.validate(BuddyDeckStore.read()[0]).total'),50);assert.match(h.el('#builder-save-state').textContent,/Unsaved changes/);});

test('committing an existing quantity retains its native input instead of replacing the focused row',()=>{const h=controller();h.run("builderOpen(builderClone('td01'))");const id=h.run('builderDraft.recipe[1].id');h.ctx.cardId=id;const input={dataset:{builderCount:id},value:4},add={disabled:true},row={querySelector:selector=>selector==='[data-builder-count]'?input:add,remove(){throw Error('Existing row unexpectedly removed');}};const markup=h.el('#builder-list').innerHTML;h.ctx.document.querySelectorAll=selector=>selector==='#builder-list .builder-list-row'?[row]:[];assert.equal(h.run('builderSetCount(cardId,2,true)'),true);assert.equal(input.value,2);assert.equal(add.disabled,false);assert.equal(h.el('#builder-list').innerHTML,markup,'the recipe DOM is retained for keyboard navigation');assert.match(h.el('#builder-status').innerHTML,/48/);});
