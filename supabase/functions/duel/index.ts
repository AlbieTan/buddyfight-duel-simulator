import {newRoom,joinRoom,applyCommand,projectRoom} from '../_shared/match.mjs';
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Vary':'Origin'};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,'Content-Type':'application/json','Cache-Control':'no-store'}});
const url=Deno.env.get('SUPABASE_URL')!;
const secrets=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}');
const secret=secrets.default||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
async function db(path:string,options:RequestInit={}){const r=await fetch(url+'/rest/v1/'+path,{...options,headers:{apikey:secret,Authorization:'Bearer '+secret,'Content-Type':'application/json',...(options.headers||{})}});const data=await r.json().catch(()=>null);if(!r.ok){const e=new Error(data?.code==='40001'?'The match changed. Refreshing the latest position.':'Could not save the room.');(e as any).status=data?.code==='40001'?409:500;throw e;}return data;}
Deno.serve(async(req:Request)=>{if(req.method==='OPTIONS')return new Response('ok',{headers:cors});if(req.method!=='POST')return json({error:'Use POST.'},405);
 try{const auth=req.headers.get('Authorization')||'';if(!auth.startsWith('Bearer '))return json({error:'Join as a guest to continue.'},401);const verified=await fetch(url+'/auth/v1/user',{headers:{apikey:secret,Authorization:auth}});if(!verified.ok)return json({error:'Your session expired. Reconnect to continue.'},401);const user=(await verified.json()).id;if(!user)return json({error:'Invalid session.'},401);
 const text=await req.text();if(text.length>12000)return json({error:'Request too large.'},413);const body=JSON.parse(text);let room;
 if(body.action==='create'){const recent=await db('duel_rooms?host_id=eq.'+encodeURIComponent(user)+'&created_at=gte.'+encodeURIComponent(new Date(Date.now()-3600000).toISOString())+'&select=id');if(recent.length>=12)return json({error:'You have created several rooms recently. Reuse a room or try again later.'},429);room=newRoom(user,crypto.randomUUID(),body.name,body.deck);await db('rpc/duel_write_room',{method:'POST',body:JSON.stringify({p_room:room,p_expected:-1})});}
 else{if(typeof body.room!=='string'||!/^[0-9a-f-]{36}$/i.test(body.room))return json({error:'Enter a valid room link.'},400);const rows=await db('duel_rooms?id=eq.'+body.room+'&select=*');room=rows[0];if(!room)return json({error:'That room could not be found.'},404);
 if(body.action==='join'){const next=joinRoom(room,user,body.name);if(![room.host_id,room.guest_id].includes(user)){next.version=room.version+1;await db('rpc/duel_write_room',{method:'POST',body:JSON.stringify({p_room:next,p_expected:room.version})});}room=next;}
 else if(body.action==='command'){const result=applyCommand(room,user,body.command);if(!result.duplicate)await db('rpc/duel_write_room',{method:'POST',body:JSON.stringify({p_room:result.room,p_expected:room.version})});room=result.room;}
 else if(body.action!=='view')return json({error:'Unknown request.'},400);}
 return json(projectRoom(room,user));
 }catch(e){return json({error:(e as Error).message||'Could not update the match.'},(e as any).status||400);}
});
