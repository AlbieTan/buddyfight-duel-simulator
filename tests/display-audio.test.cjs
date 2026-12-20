const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const art=require('../dist/card-art.js'),{C}=require('../dist/cards.js'),audio=require('../dist/duel-audio.js'),{create}=require('../dist/practice-data.js');
const hash=path=>crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex');
const vm=require('node:vm');
test('every SECRET preview has a real same-card replacement and every Impact uses publisher display art',()=>{const placeholder=hash('dist/assets/pp01/pp010058.jpg');for(const c of Object.values(C)){if(!c.image)continue;const original='dist/'+c.image;if(c.type==='Impact'&&c.number)assert.ok(art[c.id],c.number);if(fs.existsSync(original)&&hash(original)===placeholder){assert.ok(art[c.id],c.name);assert.notEqual(hash('dist/'+art[c.id].image),placeholder,c.name);}}for(const item of Object.values(art))assert.ok(fs.statSync('dist/'+item.image).size>1000);assert.equal(art.pp010058.printing,'H-BT01/0008EN');});
test('gameplay audio distinguishes phases, calls, attacks, buddy calls and damage without repeating on inspection',()=>{const g=create('move'),initial=audio.snapshot(g);assert.deepEqual(audio.events(initial,audio.snapshot(g),C),[]);g.advance();assert.equal(audio.events(initial,audio.snapshot(g),C)[0].kind,'phase');const before=audio.snapshot(g);g.p(0).buddyUsed=true;assert.equal(audio.events(before,audio.snapshot(g),C)[0].kind,'buddy');g.p(0).buddyUsed=false;const preAttack=audio.snapshot(g);g.attacks++;assert.equal(audio.events(preAttack,audio.snapshot(g),C)[0].kind,'attack');const preDamage=audio.snapshot(g);g.p(1).life-=2;assert.equal(audio.events(preDamage,audio.snapshot(g),C)[0].kind,'damage');});
test('audio is silent by default and gracefully handles an environment without audio or speech APIs',()=>{assert.equal(audio.isEnabled(),false);assert.doesNotThrow(()=>audio.cue('raise','Raise the flag!'));audio.setEnabled(true);assert.doesNotThrow(()=>audio.cue('buddy','Buddy call!'));audio.setEnabled(false);assert.equal(audio.isEnabled(),false);});
test('Impact publisher scans share a readable landscape format without changing source pixels',()=>{for(const c of Object.values(C).filter(c=>c.number&&c.type==='Impact')){const entry=art[c.id],bytes=fs.readFileSync('dist/'+(entry.sourceImage||entry.image));assert.equal(bytes[0],137,c.id);if(entry.rotation===-90){assert.ok(bytes.readUInt32BE(16)<bytes.readUInt32BE(20),c.id);const svg=fs.readFileSync('dist/'+entry.image,'utf8');assert.ok(svg.includes('rotate(-90)'),c.id);const embedded=Buffer.from(svg.match(/base64,([^"]+)/)[1],'base64');assert.deepEqual(embedded,bytes,c.id);}else assert.ok(bytes.readUInt32BE(16)>bytes.readUInt32BE(20),c.id);}});

function audioHarness(fetch){
 const started=[],stopped=[],requests=[],gains=[],document={hidden:false};
 class Context{
  constructor(){this.destination={};this.currentTime=0;}
  resume(){return Promise.resolve();}
  createGain(){const node={gain:{value:0},connect(){}};gains.push(node);return node;}
  decodeAudioData(bytes){return Promise.resolve({bytes});}
  createBufferSource(){const node={connect(){},disconnect(){},start(){started.push(node);},stop(){stopped.push(node);node.onended?.();}};return node;}
 }
 const root={document,AudioContext:Context,fetch:async path=>{requests.push(path);return fetch?fetch(path):{ok:true,arrayBuffer:async()=>new ArrayBuffer(1)};}};
 Object.defineProperty(root,'speechSynthesis',{get(){assert.fail('Computer voice must never be used');}});
 vm.runInNewContext(fs.readFileSync('dist/duel-audio.js','utf8'),{window:root});
 return {audio:root.BuddyAudio,started,stopped,requests,gains,document};
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));
test('recorded calls preload only after enabling sound and do not queue over each other',async()=>{
 const h=audioHarness();h.audio.cue('raise');assert.equal(h.requests.length,0);
 h.audio.setEnabled(true);await settle();assert.equal(h.requests.length,5);
 h.audio.cue('call');await settle();assert.equal(h.started.length,1);
 h.audio.cue('attack');await settle();assert.equal(h.started.length,1,'ordinary calls do not overlap');
 h.audio.cue('buddy');await settle();assert.equal(h.started.length,2);assert.equal(h.stopped.length,1);
 h.audio.setEnabled(false);assert.equal(h.stopped.length,2);
 h.audio.cue('raise');await settle();assert.equal(h.started.length,2);
});
test('muting and hiding invalidate a recording still loading',async()=>{
 let finish;const h=audioHarness(()=>new Promise(resolve=>{finish=resolve;}));
 h.audio.setEnabled(true);h.audio.cue('impact');h.audio.setEnabled(false);
 finish({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)});await settle();assert.equal(h.started.length,0);
 const visible=audioHarness();visible.audio.setEnabled(true);await settle();visible.audio.cue('raise');visible.document.hidden=true;visible.audio.suspend();await settle();assert.equal(visible.started.length,0);
});
test('all five recorded calls are small local MP3s with source provenance',()=>{
 const provenance=JSON.parse(fs.readFileSync('tools/research/duel-voice-sources.json','utf8'));
 assert.deepEqual(Object.keys(audio.recordings).sort(),['attack','buddy','call','impact','raise']);
 for(const [kind,path]of Object.entries(audio.recordings)){const bytes=fs.readFileSync('dist/'+path);assert.ok(bytes.length>1500&&bytes.length<100000,kind);assert.equal(bytes.subarray(0,3).toString(),'ID3');assert.equal(hash('dist/'+path),provenance.clips[kind].sha256);assert.ok(provenance.clips[kind].end>provenance.clips[kind].start);}
});
test('voice and effects volume are independent and voice activity releases music ducking on end or mute',async()=>{
 const h=audioHarness(),activity=[];h.audio.setVoiceActivityListener(active=>activity.push(active));h.audio.setVolumes({voice:40,effects:50});h.audio.setEnabled(true);await settle();h.audio.cue('call');await settle();assert.equal(h.gains[0].gain.value,.06);assert.equal(h.gains[1].gain.value,.4);assert.equal(activity.at(-1),true);
 h.started[0].onended();assert.equal(activity.at(-1),false);h.audio.cue('buddy');await settle();assert.equal(activity.at(-1),true);h.audio.setVolumes({voice:0});assert.equal(activity.at(-1),false);h.audio.setEnabled(false);assert.equal(activity.at(-1),false);
});
