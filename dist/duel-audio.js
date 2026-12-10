/* Original synthesized cues and the browser's own announcer voice; no sampled anime audio. */
(function(root){
'use strict';
let enabled=false,context=null,master=null;const nodes=new Set();
const tunes={click:[[480,.06]],raise:[[392,.12],[523,.12],[659,.16],[784,.22]],charge:[[330,.08],[494,.1]],call:[[196,.08],[392,.12],[587,.16]],buddy:[[392,.1],[523,.1],[659,.1],[1047,.25]],attack:[[260,.08],[110,.15]],impact:[[98,.16],[65,.24]],shield:[[880,.09],[1175,.18]],damage:[[130,.12],[82,.15]],phase:[[440,.07],[554,.09]],win:[[523,.1],[659,.1],[784,.12],[1047,.28]]};
function unlock(){if(!context){const Context=root.AudioContext||root.webkitAudioContext;if(!Context)return;context=new Context();master=context.createGain();master.gain.value=.12;master.connect(context.destination);}context.resume?.().catch?.(()=>{});}
function setEnabled(value){enabled=!!value;if(enabled){try{unlock();}catch{}}else{for(const node of nodes){try{node.stop();}catch{}nodes.delete(node);}root.speechSynthesis?.cancel();}return enabled;}
function tone(kind='click'){
 if(!enabled||root.document?.hidden)return;try{unlock();if(!context)return;let at=context.currentTime;
 for(const [frequency,duration]of tunes[kind]||tunes.click){const oscillator=context.createOscillator(),gain=context.createGain();oscillator.type=['attack','impact','damage'].includes(kind)?'sawtooth':'triangle';oscillator.frequency.setValueAtTime(frequency,at);if(kind==='attack')oscillator.frequency.exponentialRampToValueAtTime(Math.max(40,frequency/3),at+duration);gain.gain.setValueAtTime(.001,at);gain.gain.exponentialRampToValueAtTime(.4,at+.012);gain.gain.exponentialRampToValueAtTime(.001,at+duration);oscillator.connect(gain);gain.connect(master);nodes.add(oscillator);oscillator.onended=()=>{nodes.delete(oscillator);oscillator.disconnect();gain.disconnect();};oscillator.start(at);oscillator.stop(at+duration+.02);at+=duration;}
 }catch{}}
function speak(text,priority=false){
 if(!enabled||root.document?.hidden||!text||!root.speechSynthesis||!root.SpeechSynthesisUtterance)return;
 try{if(root.speechSynthesis.speaking&&!priority)return;if(priority)root.speechSynthesis.cancel();const utterance=new root.SpeechSynthesisUtterance(text);utterance.lang='en-US';utterance.rate=1.08;utterance.volume=.7;const voice=root.speechSynthesis.getVoices().find(v=>/^en[-_]/i.test(v.lang));if(voice)utterance.voice=voice;root.speechSynthesis.speak(utterance);}catch{}}
function cue(kind,text){tone(kind);speak(text,['raise','buddy','win'].includes(kind));}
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
const api={setEnabled,tone,cue,snapshot,events,isEnabled:()=>enabled};root.BuddyAudio=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
