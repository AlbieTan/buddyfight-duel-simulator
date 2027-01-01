import {createClient} from '@supabase/supabase-js';
const config=window.BUDDYFIGHT_ONLINE||{};
const pendingKey='buddyfight-pending-command';
class Multiplayer{
 constructor(){
  this.configured=!!(config.url&&config.publishableKey);
  this.room=null;this.busy=false;this.connected=false;this.error='';this.notice='';
  this.client=null;this.channel=null;this.refreshing=null;this.timer=null;this.generation=0;
  this.pendingCommand=null;this.onChange=()=>{};
  window.addEventListener?.('offline',()=>{if(this.room){this.connected=false;this.onChange(this.room);}});
  window.addEventListener?.('focus',()=>{if(this.room)this.retry();});
  window.addEventListener?.('online',()=>{if(this.room){this.connected=false;this.onChange(this.room);this.retry();}});
 }
 get offline(){return window.navigator?.onLine===false;}
 get blocked(){return this.busy||!!this.pendingCommand||!this.connected||this.offline;}
 get connectionState(){return this.offline?'offline':!this.connected?'reconnecting':this.pendingCommand?(this.busy?'sending':'confirming'):'connected';}
 async session(){if(!this.configured)throw Error('Online play is not available yet. Computer matches still work.');this.client??=createClient(config.url,config.publishableKey,{auth:{storageKey:'buddyfight-multiplayer-auth'}});let {data:{session}}=await this.client.auth.getSession();if(!session){const r=await this.client.auth.signInAnonymously();if(r.error)throw Error('Could not start your guest session. Please try again shortly.');session=r.data.session;}return session;}
 async request(body){
  const session=await this.session(),controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),20000);
  try{
   const r=await fetch(config.url+'/functions/v1/duel',{method:'POST',signal:controller.signal,headers:{apikey:config.publishableKey,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify(body)});
   const data=await r.json();
   if(!r.ok){const e=Error(data.error||'Could not reach your match.');e.status=r.status;throw e;}
   return data;
  }finally{clearTimeout(timeout);}
 }
 rememberPending(command){
  this.pendingCommand=command;
  try{if(command)window.sessionStorage?.setItem(pendingKey,JSON.stringify({room:this.room.id,command}));else window.sessionStorage?.removeItem(pendingKey);}catch{}
 }
 restorePending(){
  try{const saved=JSON.parse(window.sessionStorage?.getItem(pendingKey)||'null');if(saved?.room===this.room.id&&typeof saved.command?.id==='string'&&Number.isInteger(saved.command.version)&&typeof saved.command.method==='string'&&Array.isArray(saved.command.args))this.pendingCommand=saved.command;}catch{}
 }
 apply(room){
  if(this.room&&room.id===this.room.id&&room.version<this.room.version)return;
  const changed=!this.room||room.id!==this.room.id||room.version!==this.room.version||!this.connected||!!this.error;
  this.room=room;this.connected=true;this.error='';
  try{localStorage.setItem('buddyfight-online-room',room.id);}catch{}
  if(changed)this.onChange(room);
 }
 async enter(action,values){
  if(this.busy)return;this.busy=true;this.error='';this.notice='';const generation=this.generation;
  try{
   const room=await this.request({action,...values});if(generation!==this.generation)return;
   this.room=room;this.restorePending();this.apply(room);await this.subscribe();
  }catch(e){if(generation===this.generation)this.error=e.message;throw e;}
  finally{if(generation===this.generation){this.busy=false;this.onChange(this.room);}}
  if(this.pendingCommand)await this.retry();
 }
 async subscribe(){
  const generation=this.generation,id=this.room.id;
  if(this.channel)await this.client.removeChannel(this.channel);
  clearInterval(this.timer);
  try{
   await this.client.realtime.setAuth();
   if(generation!==this.generation||this.room?.id!==id)return;
   this.channel=this.client.channel('duel:'+id,{config:{private:true}}).on('broadcast',{event:'changed'},()=>this.refresh()).subscribe(status=>{
    if(generation!==this.generation||this.room?.id!==id)return;
    // HTTP polling remains a valid connection when the realtime channel is unavailable.
    if(['SUBSCRIBED','CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(status))this.refresh();
   });
  }catch{/* Polling below also works without a realtime subscription. */}
  if(generation===this.generation)this.timer=setInterval(()=>this.retry(),5000);
 }
 async refresh(){
  if(!this.room||this.refreshing)return this.refreshing;
  if(this.offline){this.connected=false;this.onChange(this.room);return;}
  const id=this.room.id,generation=this.generation;
  const current=this.request({action:'view',room:id}).then(r=>{
   if(generation===this.generation&&this.room?.id===id){this.apply(r);return r;}
  }).catch(e=>{
   if(generation===this.generation&&this.room?.id===id){this.connected=false;this.error=e.status===403?'This room is no longer accessible with this browser’s guest seat.':'';this.onChange(this.room);}
  }).finally(()=>{if(this.refreshing===current)this.refreshing=null;});
  this.refreshing=current;return current;
 }
 async retry(){
  if(this.busy)return;
  const room=await this.refresh();
  if(room&&this.pendingCommand&&!this.busy){try{await this.send(this.pendingCommand,false);}catch{/* Status and notice explain recovery in the UI. */}}
 }
 async command(method,args=[]){
  if(this.busy)throw Error('Waiting for your previous move.');
  if(!this.room)throw Error('Join a room first.');
  if(this.pendingCommand)throw Error('Confirm your last action before making another move.');
  if(!this.connected||this.offline)throw Error('Reconnect before making a move. Your duel is saved.');
  return this.send({id:crypto.randomUUID(),version:this.room.version,method,args},true);
 }
 async send(command,lobbyRetry){
  this.busy=true;this.notice='';this.rememberPending(command);
  const roomId=this.room.id,generation=this.generation;
  const current=()=>generation===this.generation&&this.room?.id===roomId;
  this.onChange(this.room);
  try{
   let data;
   try{data=await this.request({action:'command',room:roomId,command});}
   catch(e){
    if(e.status!==409)throw e;
    await this.refresh();
    if(!current()||!this.connected||!lobbyRetry||this.room.status!=='waiting'||!['ready','deck'].includes(command.method))throw e;
    command.version=this.room.version;this.rememberPending(command);
    data=await this.request({action:'command',room:roomId,command});
   }
   if(current()){this.rememberPending(null);this.apply(data);}
   return data;
  }catch(e){
   if(current()){
    if(e.status&&e.status<500){this.rememberPending(null);this.notice=e.status===409?'The position changed. Review the battlefield before choosing your next action.':e.message;}
    else{this.connected=false;this.error='';}
   }
   if(!e.status)throw Error('Connection interrupted. Your last action will be checked when you reconnect.');
   throw e;
  }finally{if(current()){this.busy=false;this.onChange(this.room);}}
 }
 disconnect(){
  this.generation++;clearInterval(this.timer);this.timer=null;
  if(this.channel)this.client?.removeChannel(this.channel);
  this.channel=null;this.room=null;this.pendingCommand=null;this.refreshing=null;this.busy=false;this.connected=false;this.error='';this.notice='';
 }
}
window.BuddyOnline=new Multiplayer();
