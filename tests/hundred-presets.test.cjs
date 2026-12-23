const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {C,DECKS}=require('../dist/cards'),Rules=require('../dist/deck-rules'),{Duel}=require('../dist/hundred-engine');
const retail=require('../tools/research/hundred-retail-recipes.json');
const ids=['hsd01','hsd02','htd01','htd02'];
const cardCount=p=>['deck','hand','gauge','drop'].reduce((n,k)=>n+p[k].length,0)+[...p.field,p.item,...p.sets].filter(Boolean).reduce((n,c)=>n+1+c.souls.length,0);
for(const id of ids)test(id+' preset preserves the verified retail list, setup and save restoration',()=>{
 const d=DECKS[id],r=retail.find(r=>r.definition.id==='custom-'+id);
 assert.equal(d.custom,undefined);assert.equal(d.code,'H-'+id.slice(1).toUpperCase());
 assert.deepEqual(d.recipe,r.definition.recipe);assert.equal(d.flag,r.definition.flag);assert.equal(d.buddy,r.definition.buddy);
 assert.deepEqual(Rules.validate({...d,id:'custom-copy'}).errors,[]);
 const stock=new Map(d.recipe.map(r=>[r.id,r.count]));stock.set(d.flag,1);stock.set(d.buddy,(stock.get(d.buddy)||0)+1);
 assert.deepEqual([...stock].sort(),r.stock.map(({id,count})=>[id,count]).sort());
 for(const card of [...d.recipe.map(r=>r.id),d.flag,d.buddy])assert.ok(fs.existsSync(path.join(__dirname,'../dist',C[card].image)),card+' artwork');
 const g=new Duel({decks:[id,id],first:0,random:()=>.4,strictPriority:true});
 for(const p of g.players){assert.equal(p.deckId,id);assert.equal(p.flag,d.flag);assert.equal(p.buddy,d.buddy);assert.equal(p.deck.length,42);assert.equal(p.hand.length,6);assert.equal(p.gauge.length,2);assert.equal(cardCount(p),50);}
 const saved=Duel.restore(JSON.parse(JSON.stringify(g.toJSON())));assert.equal(saved.p(0).deckId,id);assert.equal(saved.p(0).flag,d.flag);assert.equal(cardCount(saved.p(0)),50);
});
test('browser entrypoint loads all eleven presets before the selectors and preserves preset payloads',()=>{
 const html=fs.readFileSync('dist/index.html','utf8'),scripts=[...html.matchAll(/<script defer src="([^"]+)"/g)].map(m=>m[1]);
 assert.ok(scripts.indexOf('hundred-decks.js')<scripts.indexOf('cards.js'));assert.ok(scripts.indexOf('cards.js')<scripts.indexOf('app.js'));
 const context={localStorage:{getItem:()=>null}};context.window=context;vm.createContext(context);
 for(const file of scripts.slice(scripts.indexOf('trial-data.js'),scripts.indexOf('deck-store.js')+1))vm.runInContext(fs.readFileSync('dist/'+file,'utf8'),context,{filename:file});
 assert.equal(context.BuddyDeckStore.all().length,11);
 for(const id of ids){assert.equal(context.BuddyDeckStore.payload(id),id);assert.equal(context.BuddyDeckStore.get(id).name,DECKS[id].name);}
});
test('multiplayer accepts all four presets, keeps hidden cards private and retains choices for rematches',async()=>{
 const api=await import('../supabase/functions/_shared/match.mjs');
 for(let i=0;i<ids.length;i++){
  const host=ids[i],guest=ids[(i+1)%ids.length];let room=api.newRoom('a',crypto.randomUUID(),'A',host);room=api.joinRoom(room,'b','B');
  const send=(user,method,args=[])=>room=api.applyCommand(room,user,{id:crypto.randomUUID(),version:room.version,method,args},()=>.4).room;
  assert.equal(room.host_deck,host);assert.equal(room.host_recipe,null);send('b','deck',[guest]);
  send('a','ready',[true]);send('b','ready',[true]);assert.equal(room.status,'playing');
  assert.equal(room.state.players[0].deckId,host);assert.equal(room.state.players[1].deckId,guest);
  for(const user of ['a','b']){const view=api.projectRoom(room,user);assert.ok(view.game.players[1].hand.every(c=>c.id===null));assert.ok(view.game.players.every(p=>p.deck.every(c=>c.id===null)));}
  send('a','resign');send('a','rematch');assert.equal(room.host_deck,host);assert.equal(room.guest_deck,guest);assert.equal(room.host_ready,false);assert.equal(room.guest_ready,false);
 }
});
