import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import {createClient} from '@supabase/supabase-js';
const ctx={window:{}};vm.runInNewContext(fs.readFileSync('dist/multiplayer-config.js','utf8'),ctx);const {url,publishableKey:key}=ctx.window.BUDDYFIGHT_ONLINE;
const players=[];const channels=[];
async function guest(){const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});const r=await client.auth.signInAnonymously();assert.ifError(r.error);const p={client,token:r.data.session.access_token};players.push(p);return p;}
async function request(player,body,expected=200){const r=await fetch(url+'/functions/v1/duel',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+player.token,'Content-Type':'application/json'},body:JSON.stringify(body)});const data=await r.json();assert.equal(r.status,expected,JSON.stringify(data));return data;}
let roomId;
try{
const [a,b,outsider]=await Promise.all([guest(),guest(),guest()]);
const made=await request(a,{action:'create',name:'Verification A',deck:'td06'});roomId=made.id;assert.equal(made.status,'waiting');
await a.client.realtime.setAuth();let notices=0;const channel=a.client.channel('duel:'+roomId,{config:{private:true}}).on('broadcast',{event:'changed'},()=>notices++);channels.push([a.client,channel]);await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('Realtime subscription timed out')),10000);channel.subscribe((status,error)=>{if(status==='SUBSCRIBED'){clearTimeout(timeout);resolve();}if(['CHANNEL_ERROR','TIMED_OUT'].includes(status)){clearTimeout(timeout);reject(Error('Realtime '+status+': '+(error?.message||'')));}});});
await request(outsider,{action:'view',room:roomId},403);
const joined=await request(b,{action:'join',room:roomId,name:'Verification B'});assert.equal(joined.players[0].name,'Verification B');
const send=async(p,method,args=[])=>{const view=await request(p,{action:'view',room:roomId});return request(p,{action:'command',room:roomId,command:{id:crypto.randomUUID(),version:view.version,method,args}});};
await send(b,'deck',['td07']);await send(a,'ready',[true]);await send(b,'ready',[true]);
let av=await request(a,{action:'view',room:roomId}),bv=await request(b,{action:'view',room:roomId});assert.equal(av.status,'playing');assert.equal(bv.status,'playing');assert.equal(av.game.active,1-bv.game.active);for(const v of [av,bv]){assert.ok(v.game.players[1].hand.every(c=>c.id===null&&c.uid===null));for(const p of v.game.players)assert.ok(p.deck.every(c=>c.id===null&&c.uid===null));}
const active=av.game.active===0?a:b,inactive=active===a?b:a;const wrong=await request(inactive,{action:'view',room:roomId});await request(inactive,{action:'command',room:roomId,command:{id:crypto.randomUUID(),version:wrong.version,method:'advance',args:[]}},403);
await send(active,'charge',[null]);const current=await request(active,{action:'view',room:roomId});assert.equal(current.game.phase,'main');
await request(active,{action:'command',room:roomId,command:{id:crypto.randomUUID(),version:0,method:'advance',args:[]}},409);
const read=await a.client.from('duel_rooms').select('*');assert.ok(read.error,'Authoritative room table must be inaccessible to the browser');
await send(a,'resign');const result=await request(b,{action:'view',room:roomId});assert.equal(result.game.winner,0);await send(b,'rematch');const reset=await request(a,{action:'view',room:roomId});assert.equal(reset.status,'waiting');assert.equal(reset.players[0].ready,false);assert.equal(reset.players[1].ready,false);
assert.ok(notices>0,'Expected live Realtime notifications');console.log(JSON.stringify({guestAuthentication:true,roomCreateJoin:true,independentDecks:true,turnEnforcement:true,hiddenCardsProtected:true,staleMovesRejected:true,databasePrivate:true,realtimeNotifications:notices,reconnectView:true,concedeRematch:true}));
}finally{for(const [client,ch]of channels)await client.removeChannel(ch);for(const p of players){p.client.realtime.disconnect();await p.client.auth.signOut({scope:'local'});}}
