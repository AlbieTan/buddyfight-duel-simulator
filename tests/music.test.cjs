const {test}=require('node:test'),assert=require('node:assert/strict');
const {createMusic}=require('../dist/music.js');
const settle=()=>new Promise(resolve=>setImmediate(resolve));
const file=(name='Battle theme.mp3',size=1024)=>({name,size,type:'audio/mpeg',lastModified:1});
function setup(options={}){
 const rows=options.rows||new Map(),prefs=options.prefs||new Map(),audios=[],revoked=[],urls=[];let serial=0,network=0;
 class Audio{
  constructor(){this.paused=true;this.volume=1;this.currentTime=0;this.plays=0;audios.push(this);}
  play(){this.plays++;this.paused=false;return options.play?options.play(this):Promise.resolve();}
  pause(){const changed=!this.paused;this.paused=true;if(changed)this.onpause?.();}
  load(){}
  removeAttribute(){this.src='';}
 }
 const env={Audio,document:{hidden:false},crypto:{randomUUID:()=>String(++serial)},URL:{createObjectURL:blob=>{urls.push(blob);return 'blob:track-'+urls.length;},revokeObjectURL:url=>revoked.push(url)},localStorage:{getItem:k=>prefs.get(k),setItem:(k,v)=>prefs.set(k,v)},setTimeout,clearTimeout,fetch:()=>{network++;throw Error('Music must never upload or fetch');}};
 const store={all:async()=>{if(options.readFail)throw Error('Blocked');return [...rows.values()];},put:async row=>{if(options.writeFail)throw Error('Quota');rows.set(row.id,row);},remove:async id=>{if(options.removeFail)throw Error('Blocked');rows.delete(id);}};
 const music=createMusic(env,{store,probeFile:async f=>{if(options.corrupt?.(f))throw Error('Could not read the audio.');return 120;}});
 return {music,env,rows,prefs,audios,revoked,network:()=>network};
}

test('music waits for Sound on, loops locally and resumes the same position after mute or hiding',async()=>{
 const h=setup();await h.music.ready;await h.music.addFiles([file()]);assert.equal(h.audios.length,0);assert.equal(h.music.state().playing,false);
 h.music.setMasterEnabled(true);await settle();const media=h.audios[0];assert.equal(media.loop,true);assert.equal(h.music.state().playing,true);media.currentTime=24;
 h.music.setMasterEnabled(false);assert.equal(media.paused,true);h.music.setMasterEnabled(true);await settle();assert.equal(h.audios.length,1);assert.equal(media.currentTime,24);
 h.music.setHidden(true);assert.equal(media.paused,true);h.music.setHidden(false);await settle();assert.equal(media.paused,false);assert.equal(h.network(),0);h.music.destroy();
});
test('tracks, selected music, pause preference and independent volume levels survive reload without autoplay',async()=>{
 const h=setup();await h.music.ready;await h.music.addFiles([file(),file('Second.mp3')]);h.music.select('2');h.music.setWanted(false);h.music.setVolumes({music:30,voice:60,effects:10});
 const other=setup({rows:h.rows,prefs:h.prefs});await other.music.ready;const state=other.music.state();assert.equal(state.tracks.length,2);assert.equal(state.selected,'2');assert.equal(state.wanted,false);assert.deepEqual([state.music,state.voice,state.effects],[30,60,10]);assert.equal(other.audios.length,0);
 other.music.setMasterEnabled(true);await settle();assert.equal(other.audios.length,0);h.music.destroy();other.music.destroy();
});
test('voice ducking lowers only music and restores its chosen volume, including a live slider change',async()=>{
 const h=setup();await h.music.ready;await h.music.addFiles([file()]);h.music.setMasterEnabled(true);await settle();const media=h.audios[0];h.music.setVolumes({music:40});assert.equal(media.volume,.4);
 h.music.setDucking(true);await new Promise(resolve=>setTimeout(resolve,110));assert.ok(Math.abs(media.volume-.1)<.001);assert.equal(h.music.state().voice,85);assert.equal(h.music.state().effects,100);
 h.music.setVolumes({music:20});assert.equal(media.volume,.05);h.music.setDucking(false);await new Promise(resolve=>setTimeout(resolve,240));assert.equal(media.volume,.2);h.music.destroy();
});
test('unsupported, empty, corrupt and oversized files show actionable errors without replacing good music',async()=>{
 const h=setup({corrupt:f=>f.name==='Broken.mp3'});await h.music.ready;await h.music.addFiles([file()]);const selected=h.music.state().selected;
 await h.music.addFiles([{name:'Notes.txt',size:100,type:'text/plain'},file('Empty.mp3',0),file('Huge.mp3',41*1024*1024),file('Broken.mp3')]);
 assert.equal(h.music.state().tracks.length,1);assert.equal(h.music.state().selected,selected);assert.match(h.music.state().error,/Notes.txt/);assert.match(h.music.state().error,/40 MB/);assert.match(h.music.state().error,/Could not read/);h.music.destroy();
});
test('duplicate files do not consume library slots and the ten-track limit is enforced',async()=>{
 const h=setup();await h.music.ready;await h.music.addFiles([file(),file()]);assert.equal(h.music.state().tracks.length,1);
 await h.music.addFiles(Array.from({length:11},(_,i)=>file('Track '+i+'.mp3')));assert.equal(h.music.state().tracks.length,10);assert.match(h.music.state().error,/10 tracks/);h.music.destroy();
});
test('storage failure keeps new music playable for the visit and clearly reports that it was not saved',async()=>{
 const h=setup({readFail:true,writeFail:true});await h.music.ready;assert.equal(await h.music.addFiles([file()]),1);assert.equal(h.music.state().tracks[0].stored,false);assert.match(h.music.state().notice,/only for this visit/);
 h.music.setMasterEnabled(true);await settle();assert.equal(h.music.state().playing,true);assert.equal(await h.music.removeSelected(),true);assert.equal(h.music.state().tracks.length,0);assert.equal(h.music.state().playing,false);h.music.destroy();
});
test('removing a saved track switches cleanly and releases its object URL; failed removal retains the track',async()=>{
 const h=setup();await h.music.ready;await h.music.addFiles([file(),file('Other.mp3')]);h.music.setMasterEnabled(true);await settle();assert.equal(await h.music.removeSelected(),true);await settle();assert.equal(h.music.state().selected,'2');assert.equal(h.rows.size,1);assert.equal(h.revoked.length,1);assert.equal(h.audios[0].paused,true);
 const blocked=setup({rows:h.rows,removeFail:true});await blocked.music.ready;assert.equal(await blocked.music.removeSelected(),false);assert.equal(blocked.music.state().tracks.length,1);assert.match(blocked.music.state().error,/try again/);h.music.destroy();blocked.music.destroy();
});
test('a late play promise cannot override mute and an autoplay rejection leaves a retryable Play action',async()=>{
 let resolvePlay;const h=setup({play:()=>new Promise(resolve=>{resolvePlay=resolve;})});await h.music.ready;await h.music.addFiles([file()]);h.music.setMasterEnabled(true);h.music.setMasterEnabled(false);resolvePlay();await settle();assert.equal(h.music.state().playing,false);assert.equal(h.audios[0].paused,true);h.music.destroy();
 const rejected=setup({play:()=>Promise.reject(Error('NotAllowed'))});await rejected.music.ready;await rejected.music.addFiles([file()]);rejected.music.setMasterEnabled(true);await settle();assert.equal(rejected.music.state().playing,false);assert.match(rejected.music.state().error,/Press Play music/);rejected.music.destroy();
});
test('corrupt saved preferences are clamped and malformed saved tracks never autoplay',async()=>{
 const prefs=new Map([['buddyfight-audio-v1',JSON.stringify({music:999,voice:-10,effects:'bad',selected:'missing'})]]),rows=new Map([['bad',{id:'bad',name:'No file',duration:12}]]),h=setup({prefs,rows});await h.music.ready;assert.deepEqual([h.music.state().music,h.music.state().voice,h.music.state().effects],[100,0,100]);assert.equal(h.music.state().selected,null);assert.equal(h.audios.length,0);h.music.destroy();
});
