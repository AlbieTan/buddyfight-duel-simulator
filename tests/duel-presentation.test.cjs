const {test}=require('node:test'),assert=require('node:assert/strict');
const {changes}=require('../dist/duel-presentation.js');
const bounds={x:10,y:20,width:80,height:110};
const card=(key,zone,rest=false)=>({key,zone,owner:0,name:'Public monster',src:'public.png',rect:bounds,zoneRect:bounds,rest});
const scene=(cards=[],extra={})=>({cards,life:[10,10],drop:[0,0],dropRects:[bounds,bounds],lifeRects:[bounds,bounds],...extra});
test('call feedback follows a physical hand card into a field area once',()=>{
 const before=scene([card('0:1','hand')]),after=scene([card('0:1','field')]);
 assert.deepEqual(changes(before,after).map(e=>e.type),['call']);assert.deepEqual(changes(after,after),[]);
 assert.deepEqual(changes(null,after),[]);
});
test('a click or rejected attack never produces attack feedback',()=>{
 const before=scene([card('0:1','field')]),intent={type:'attack',keys:['0:1'],target:bounds};
 assert.deepEqual(changes(before,before,intent),[]);
 const after=scene([card('0:1','field',true)]);
 assert.equal(changes(before,after,intent)[0].type,'attack');
 assert.deepEqual(changes(before,after),[]);
});
test('field exit feedback requires a public drop increase and does not mislabel return-to-hand',()=>{
 const before=scene([card('0:1','field')]);
 assert.deepEqual(changes(before,scene([card('0:1','hand')],{drop:[1,0]})),[]);
 assert.deepEqual(changes(before,scene()),[]);
 const events=changes(before,scene([],{drop:[1,0]}));assert.equal(events[0].type,'drop');assert.equal(events[0].card.src,'public.png');
});
test('damage and recovery use the confirmed public life delta',()=>{
 const events=changes(scene(),scene([],{life:[7,11]}));
 assert.deepEqual(events.map(e=>[e.type,e.owner,e.delta]),[['life',0,-3],['life',1,1]]);
});
test('an opponent attack can use an unambiguous public response target',()=>{
 const a={...card('1:2','field'),owner:1},before=scene([a]),after=scene([{...a,rest:true}],{incomingTarget:bounds});
 assert.equal(changes(before,after)[0].type,'attack');assert.equal(changes(before,after)[0].target,bounds);
});
