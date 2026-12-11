const {test}=require('node:test'),assert=require('node:assert/strict');
const Tools=require('../dist/builder-tools.js'),Rules=require('../dist/deck-rules.js'),{C,DECKS}=require('../dist/cards.js');
const deck=id=>({...structuredClone(DECKS[id]),id:'custom-test'});
test('all trial decks round-trip through portable exports without saved identity or fight state',()=>{
 for(const id of Object.keys(DECKS)){const d=deck(id),text=Tools.serialize({...d,hand:['hidden'],updatedAt:'private'}),parsed=Tools.parse(text);assert.deepEqual(Rules.validate(parsed).definition.recipe,Rules.validate(d).definition.recipe);assert.equal(Rules.validate(parsed).total,50);assert.equal(parsed.name,d.name);assert.equal(parsed.id,undefined);assert.doesNotMatch(text,/hidden|updatedAt|custom-test/);}
});
test('imports reject corrupt, unsupported and oversized files without silently dropping cards',()=>{
 assert.throws(()=>Tools.parse('{'),/valid JSON/);assert.throws(()=>Tools.parse('{}'),/version 1/);assert.throws(()=>Tools.parse('x'.repeat(Tools.MAX_IMPORT_BYTES+1)),/256 KB/);
 const file=JSON.parse(Tools.serialize(deck('td01')));
 for(const row of [{id:'missing',count:1},{id:file.deck.flag,count:1},{id:file.deck.recipe[0].id,count:1.5},{id:file.deck.recipe[0].id,count:-1}]){const d=structuredClone(file);d.deck.recipe.push(row);assert.throws(()=>Tools.parse(JSON.stringify(d)),/unavailable|whole numbers/);}
 file.deck.recipe=[{...file.deck.recipe[0],count:4},{...file.deck.recipe[0],count:1}];assert.throws(()=>Tools.parse(JSON.stringify(file)),/four copies/);
});
test('incomplete and incompatible recipes remain reviewable drafts with their exact counts',()=>{
 const d=deck('td01');d.recipe=d.recipe.slice(0,2);d.buddy='';const parsed=Tools.parse(Tools.serialize(d));assert.equal(parsed.buddy,'');assert.equal(Rules.validate(parsed).valid,false);assert.equal(parsed.recipe.reduce((n,r)=>n+r.count,0),d.recipe.reduce((n,r)=>n+r.count,0));
 d.buddy=DECKS.td02.buddy;const other=Tools.parse(Tools.serialize(d));assert.match(Rules.validate(other).errors.join(' '),/buddy/);
});
test('statistics count only draw cards with weighted types, sizes and base costs',()=>{
 for(const id of Object.keys(DECKS)){const d=deck(id),s=Tools.statistics(d.recipe);assert.equal(s.total,50);assert.equal(Object.values(s.types).reduce((a,b)=>a+b,0),50);assert.equal(s.sizes.reduce((a,b)=>a+b,0),s.types.Monster);assert.equal(s.costs.reduce((a,b)=>a+b,0),50);assert.equal(s.averageCost,d.recipe.reduce((n,r)=>n+(C[r.id].cost||0)*r.count,0)/50);}
 assert.equal(Tools.statistics([]).averageCost,0);
});
test('filters combine compatibility, effect text, world and set while retaining equivalent printings',()=>{
 const flag=DECKS.td01.flag;
 const all=Tools.catalogue({flag});assert.ok(all.length);assert.ok(all.every(c=>Rules.compatible(c.id,flag)));assert.ok(Tools.catalogue({flag,compatibleOnly:false}).length>all.length);
 const shields=Tools.catalogue({flag,query:'shield',type:'Spell',effect:'counter',set:'BT01'});assert.ok(shields.length);assert.ok(shields.every(c=>c.counter&&Tools.printing(c.id,'BT01').number.startsWith('BT01/')));
 const printed=Tools.catalogue({flag,query:'BT01/0105EN'});assert.equal(printed.length,1);assert.equal(printed[0].name,'Jackknife Dragon');assert.equal(Tools.catalogue({flag,query:'zz-no-card'}).length,0);
});
test('sorting uses numeric values, puts cards without sizes last, and orders selected printing numbers',()=>{
 const flag=DECKS.td01.flag;
 for(const sort of ['cost','size','power']){const cards=Tools.catalogue({flag,sort});for(let i=1;i<cards.length;i++)assert.ok(Tools.comparator(sort)(cards[i-1],cards[i])<=0);}
 const cards=Tools.catalogue({flag,set:'BT01',sort:'number'});for(let i=1;i<cards.length;i++)assert.ok(Tools.printing(cards[i-1].id,'BT01').number<=Tools.printing(cards[i].id,'BT01').number);
});
