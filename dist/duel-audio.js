/* Recorded English duel calls, with synthesized feedback for other game events. */
(function(root){
'use strict';
let enabled=false,context=null,master=null,voice=null,voiceGain=null,request=0,voiceVolume=85,effectsVolume=100,voiceActivity=()=>{};const nodes=new Set(),buffers=new Map(),loads=new Map();
const recordings=Object.freeze({raise:'assets/audio/raise-the-flag.mp3',buddy:'assets/audio/buddy-call.mp3',call:'assets/audio/call.mp3',attack:'assets/audio/attack.mp3',impact:'assets/audio/impact.mp3'});
const tunes={click:[[480,.06]],raise:[[392,.12],[523,.12],[659,.16],[784,.22]],charge:[[330,.08],[494,.1]],call:[[196,.08],[392,.12],[587,.16]],buddy:[[392,.1],[523,.1],[659,.1],[1047,.25]],attack:[[260,.08],[110,.15]],impact:[[98,.16],[65,.24]],shield:[[880,.09],[1175,.18]],damage:[[130,.12],[82,.15]],phase:[[440,.07],[554,.09]],win:[[523,.1],[659,.1],[784,.12],[1047,.28]]};
function unlock(){if(!context){const Context=root.AudioContext||root.webkitAudioContext;if(!Context)return;context=new Context();master=context.createGain();master.gain.value=.12*effectsVolume/100;master.connect(context.destination);}context.resume?.().catch?.(()=>{});}
function notifyVoice(active){try{voiceActivity(active&&voiceVolume>0);}catch{}}
function setVolumes(values){if(Number.isFinite(values.voice))voiceVolume=Math.max(0,Math.min(100,values.voice));if(Number.isFinite(values.effects))effectsVolume=Math.max(0,Math.min(100,values.effects));if(master)master.gain.value=.12*effectsVolume/100;if(voiceGain)voiceGain.gain.value=voiceVolume/100;notifyVoice(!!voice);}
function stopVoice(){request++;if(voice){const old=voice;voice=null;try{old.stop();}catch{}}notifyVoice(false);}
function suspend(){stopVoice();for(const node of nodes){try{node.stop();}catch{}nodes.delete(node);}}
function loadRecording(kind){if(buffers.has(kind))return Promise.resolve(buffers.get(kind));if(loads.has(kind))return loads.get(kind);if(!context||!root.fetch)return Promise.resolve(null);const task=root.fetch(recordings[kind]).then(r=>{if(!r.ok)throw new Error('Audio unavailable');return r.arrayBuffer();}).then(bytes=>context.decodeAudioData(bytes)).then(buffer=>{buffers.set(kind,buffer);return buffer;}).catch(()=>null).finally(()=>loads.delete(kind));loads.set(kind,task);return task;}
function setEnabled(value){enabled=!!value;if(enabled){try{unlock();for(const kind of Object.keys(recordings))void loadRecording(kind);}catch{}}else suspend();return enabled;}
function tone(kind='click'){
 if(!enabled||root.document?.hidden)return;try{unlock();if(!context)return;let at=context.currentTime;
 for(const [frequency,duration]of tunes[kind]||tunes.click){const oscillator=context.createOscillator(),gain=context.createGain();oscillator.type=['attack','impact','damage'].includes(kind)?'sawtooth':'triangle';oscillator.frequency.setValueAtTime(frequency,at);if(kind==='attack')oscillator.frequency.exponentialRampToValueAtTime(Math.max(40,frequency/3),at+duration);gain.gain.setValueAtTime(.001,at);gain.gain.exponentialRampToValueAtTime(.4,at+.012);gain.gain.exponentialRampToValueAtTime(.001,at+duration);oscillator.connect(gain);gain.connect(master);nodes.add(oscillator);oscillator.onended=()=>{nodes.delete(oscillator);oscillator.disconnect();gain.disconnect();};oscillator.start(at);oscillator.stop(at+duration+.02);at+=duration;}
 }catch{}}
function cue(kind){
 if(!enabled||root.document?.hidden)return;
 if(!recordings[kind]){tone(kind);return;}
 try{unlock();}catch{return;}
 if(!context){tone(kind);return;}
 const priority=['raise','buddy','impact'].includes(kind);if(voice&&!priority)return;if(priority)stopVoice();const ticket=++request;
 void loadRecording(kind).then(buffer=>{if(ticket!==request||!enabled||root.document?.hidden)return;if(!buffer){tone(kind);return;}try{if(!voiceGain){voiceGain=context.createGain();voiceGain.gain.value=voiceVolume/100;voiceGain.connect(context.destination);}const source=context.createBufferSource();source.buffer=buffer;source.connect(voiceGain);voice=source;source.onended=()=>{source.disconnect();if(voice===source){voice=null;notifyVoice(false);}};source.start();notifyVoice(true);}catch{voice=null;notifyVoice(false);tone(kind);}});
}
function snapshot(g){return {turn:g.turn,phase:g.phase,active:g.active,winner:g.winner,attacks:g.attacks||0,pendingType:g.pending?.type,logs:g.log.map(l=>l.text),players:g.players.map(p=>({life:p.life,buddyUsed:p.buddyUsed,hand:p.hand.map(c=>({uid:c.uid,id:c.id})),drop:p.drop.map(c=>({uid:c.uid,id:c.id})),field:[...p.field,p.item].filter(Boolean).map(c=>({uid:c.uid,id:c.id,souls:c.souls.length}))}))};}
function events(before,after,cards={}){
 if(!before||!after)return [];
 if(after.winner!==null&&before.winner===null)return [{kind:'win',text:after.winner===-1?'Draw!':after.winner===0?'You win!':'Fight complete!'}];
 if(after.players.some((p,i)=>p.buddyUsed&&!before.players[i].buddyUsed))return [{kind:'buddy',text:'Buddy call!'}];
 const spent=before.players.flatMap((p,i)=>p.hand.filter(c=>c.uid&&c.id&&!after.players[i].hand.some(x=>x.uid===c.uid)));
 if(spent.some(c=>cards[c.id]?.type==='Impact'))return [{kind:'impact',text:'Impact!'}];
 if(after.players.some((p,i)=>p.field.some(c=>!before.players[i].field.some(x=>x.uid===c.uid))))return [{kind:'call',text:'Call!'}];
 if(after.turn===before.turn&&after.attacks>before.attacks)return [{kind:'attack',text:'Attack!'}];
 const newLogs=after.logs.slice(before.logs.length).join(' ');
 if(/nullif|Soulguard/i.test(newLogs)||before.pendingType==='soulguard'&&after.players.some((p,i)=>p.field.some(c=>before.players[i].field.some(x=>x.uid===c.uid&&x.souls>c.souls))))return [{kind:'shield',text:'Counter!'}];
 if(after.players.some((p,i)=>p.life<before.players[i].life))return [{kind:'damage',text:''}];
 if(after.turn!==before.turn||after.phase!==before.phase)return [{kind:after.phase==='charge'?'charge':'phase',text:({charge:'Charge and draw.',main:'Main phase.',attack:'Attack phase.',final:'Final phase.'})[after.phase]}];
 if(spent.some(c=>cards[c.id]?.type==='Spell'))return [{kind:'shield',text:'Cast!'}];
 return [];
}
const api={setEnabled,setVolumes,setVoiceActivityListener:fn=>{voiceActivity=typeof fn==='function'?fn:()=>{};notifyVoice(!!voice);},tone,cue,suspend,snapshot,events,recordings,isEnabled:()=>enabled};root.BuddyAudio=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
