const {test}=require('node:test'),assert=require('node:assert/strict');
const {createMusic,TRACK_URL}=require('../dist/music.js');
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function setup(options={}){
 const prefs=options.prefs||new Map(),audios=[];
 class Audio{
  constructor(){this.paused=true;this.volume=1;this.currentTime=0;audios.push(this);}
  play(){this.paused=false;return options.play?options.play(this):Promise.resolve();}
  pause(){const changed=!this.paused;this.paused=true;if(changed)this.onpause?.();}
  load(){}
  removeAttribute(){this.src='';}
 }
 const env={Audio,document:{hidden:!!options.hidden},localStorage:{getItem:k=>prefs.get(k),setItem:(k,v)=>prefs.set(k,v)},setTimeout,clearTimeout,indexedDB:{open:()=>{throw Error('Old music library must not be read');}}};
 const music=createMusic(env);return {music,prefs,audios};
}
test('supplied soundtrack waits for sound enable, loops, and resumes after mute or hidden tab',async()=>{
 const h=setup();assert.equal(h.audios.length,0);h.music.setMasterEnabled(true);await settle();const media=h.audios[0];
 assert.equal(media.src,TRACK_URL);assert.equal(media.loop,true);assert.equal(h.music.state().playing,true);media.currentTime=24;
 h.music.setMasterEnabled(false);assert.equal(media.paused,true);h.music.setMasterEnabled(true);await settle();assert.equal(h.audios.length,1);assert.equal(media.currentTime,24);
 h.music.setHidden(true);assert.equal(media.paused,true);h.music.setHidden(false);await settle();assert.equal(media.paused,false);h.music.destroy();
});
test('pause and independent volume preferences survive reload, but sound never autoplays',async()=>{
 const h=setup();h.music.setWanted(false);h.music.setVolumes({music:30,voice:60,effects:10});const other=setup({prefs:h.prefs});
 assert.equal(other.music.state().wanted,false);assert.deepEqual([other.music.state().music,other.music.state().voice,other.music.state().effects],[30,60,10]);other.music.setMasterEnabled(true);await settle();assert.equal(other.audios.length,0);
 other.music.setWanted(true);await settle();assert.equal(other.music.state().playing,true);h.music.destroy();other.music.destroy();
});
test('voice ducking lowers only music and restores its chosen volume, including a live slider change',async()=>{
 const h=setup();h.music.setMasterEnabled(true);await settle();const media=h.audios[0];h.music.setVolumes({music:40});assert.equal(media.volume,.4);
 h.music.setDucking(true);await new Promise(resolve=>setTimeout(resolve,110));assert.ok(Math.abs(media.volume-.1)<.001);assert.equal(h.music.state().voice,85);assert.equal(h.music.state().effects,100);
 h.music.setVolumes({music:20});assert.equal(media.volume,.05);h.music.setDucking(false);await new Promise(resolve=>setTimeout(resolve,240));assert.equal(media.volume,.2);h.music.destroy();
});

test('pending playback cannot override mute and blocked autoplay can be retried',async()=>{
 let resolvePlay;const h=setup({play:()=>new Promise(resolve=>{resolvePlay=resolve;})});h.music.setMasterEnabled(true);h.music.setMasterEnabled(false);resolvePlay();await settle();assert.equal(h.music.state().playing,false);assert.equal(h.audios[0].paused,true);h.music.destroy();
 let blocked=true;const rejected=setup({play:()=>blocked?Promise.reject(Error('NotAllowed')):Promise.resolve()});rejected.music.setMasterEnabled(true);await settle();assert.match(rejected.music.state().error,/Press Play music/);blocked=false;rejected.music.setWanted(true);await settle();assert.equal(rejected.music.state().playing,true);rejected.music.destroy();
});
test('media load failure has a working retry and hidden-at-start never creates audio',async()=>{
 const hidden=setup({hidden:true});hidden.music.setMasterEnabled(true);assert.equal(hidden.audios.length,0);hidden.music.destroy();
 const h=setup();h.music.setMasterEnabled(true);await settle();h.audios[0].onerror();assert.equal(h.music.state().playing,false);assert.match(h.music.state().error,/could not load/);h.music.setWanted(true);await settle();assert.equal(h.audios.length,2);assert.equal(h.music.state().playing,true);h.music.destroy();
});
test('legacy library selection is ignored and malformed volume preferences are clamped',()=>{
 const prefs=new Map([['buddyfight-audio-v1',JSON.stringify({music:999,voice:-10,effects:'bad',selected:'old-private-file'})]]),h=setup({prefs});assert.deepEqual([h.music.state().music,h.music.state().voice,h.music.state().effects],[100,0,100]);assert.equal(h.audios.length,0);h.music.destroy();
});
test('soundtrack is the supplied file and public controls no longer offer music imports',()=>{
 const fs=require('node:fs');assert.ok(fs.statSync(require('node:path').join(__dirname,'../dist',TRACK_URL)).size>0);
 const ui=fs.readFileSync(require('node:path').join(__dirname,'../dist/audio-ui.js'),'utf8');assert.doesNotMatch(ui,/music-add|music-remove|music-files|music-track/);
});
