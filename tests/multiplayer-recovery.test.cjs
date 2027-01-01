const {test}=require('node:test'),assert=require('node:assert/strict');
test('server-confirmed calls, attacks and impacts are applied exactly once after a lost reply',async()=>{
 const api=await import('../supabase/functions/_shared/match.mjs');
 for(const method of ['call','attack','impact']){
  let room=api.joinRoom(api.newRoom('alice',crypto.randomUUID(),'Alice','td01'),'bob','Bob');
  const g=new api.Duel({decks:['td01','td01'],first:0,random:()=>.4});
  g.pending=null;g.queue=[];g.phase=method==='impact'?'final':method==='attack'?'attack':'main';g.active=0;g.turn=3;
  const p=g.p(0),q=g.p(1);p.hand=[];p.field=[null,null,null];q.field=[null,null,null];q.life=4;
  p.gauge=Array.from({length:4},()=>g.card('td010007'));
  let args;if(method==='call'){const card=g.card('td010007');p.hand.push(card);args=[card.uid,0];}
  else if(method==='attack'){p.field[0]=g.card('td010007');args=[[0],'fighter'];}
  else{const card=g.card('td010015');p.hand.push(card);args=[card.uid];}
  room.state=g.toJSON();room.status='playing';const command={id:crypto.randomUUID(),version:room.version,method,args};
  room=api.applyCommand(room,'alice',command,()=>.4).room;
  const before=JSON.stringify(room),retry=api.applyCommand(room,'alice',command,()=>.4);
  assert.equal(retry.duplicate,true,method);assert.equal(JSON.stringify(retry.room),before,method);
  if(method==='call'){assert.ok(room.state.pending,'call Counter window is preserved');for(let i=0;room.state.pending&&i<12;i++)room=api.applyCommand(room,room.state.pending.owner===0?'alice':'bob',{id:crypto.randomUUID(),version:room.version,method:'decline',args:[]}).room;assert.equal(room.state.players[0].field[0].id,'td010007');}
  if(method==='attack'){assert.equal(room.state.attacks,1);assert.equal(room.state.pending.type,'attack');}
  if(method==='impact'){assert.equal(room.state.players[0].gauge.length,0);assert.ok(room.state.pending,'impact response is preserved');}
 }
});
