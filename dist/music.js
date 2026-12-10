/* User-supplied soundtrack, hosted locally. Sound stays off until enabled. */
(function(root){
'use strict';
const PREF_KEY='buddyfight-audio-v1',TRACK_URL='assets/audio/english-openings.mp3';
const defaults={music:25,voice:85,effects:100,wanted:true};
const clamp=(value,fallback)=>Number.isFinite(Number(value))?Math.max(0,Math.min(100,Number(value))):fallback;

function createMusic(env){
 const listeners=new Set();
 let prefs={...defaults},master=false,hidden=!!env.document?.hidden,playing=false,error='',media=null,generation=0,ducked=false,fade=null;
 try{const saved=JSON.parse(env.localStorage?.getItem(PREF_KEY)||'null');if(saved&&typeof saved==='object'){for(const key of ['music','voice','effects'])prefs[key]=clamp(saved[key]??defaults[key],defaults[key]);prefs.wanted=saved.wanted!==false;}}catch{}
 const emit=()=>{for(const fn of listeners){try{fn(state());}catch{}}};
 function state(){return {music:prefs.music,voice:prefs.voice,effects:prefs.effects,wanted:prefs.wanted,enabled:master,playing,error};}
 function savePrefs(){try{env.localStorage?.setItem(PREF_KEY,JSON.stringify(prefs));}catch{}}
 function clearFade(){if(fade!==null){env.clearTimeout?.(fade);fade=null;}}
 const targetVolume=()=>prefs.music/100*(ducked?.25:1);
 function volume(smooth=false){
  clearFade();if(!media)return;const target=targetVolume();if(!smooth||media.paused){media.volume=target;return;}
  const initial=media.volume,start=Date.now(),duration=ducked?80:200;
  const step=()=>{const t=Math.min(1,(Date.now()-start)/duration),e=t*t*(3-2*t);media.volume=initial+(target-initial)*e;if(t<1)fade=env.setTimeout(step,16);else fade=null;};step();
 }
 function pause(){generation++;clearFade();media?.pause();playing=false;}
 function release(){pause();if(media){media.onerror=media.onpause=null;media.removeAttribute?.('src');media.load?.();media=null;}}
 function sync(){
  if(!master||hidden||!prefs.wanted){pause();emit();return;}
  if(!media){try{media=new env.Audio();media.preload='none';media.loop=true;media.src=TRACK_URL;media.onerror=()=>{pause();error='Music could not load. Check your connection and press Play music to retry.';emit();};media.onpause=()=>{playing=false;emit();};}catch{release();error='Music playback is unavailable in this browser.';emit();return;}}
  volume();if(playing&&!media.paused){emit();return;}
  const ticket=++generation;
  try{Promise.resolve(media.play()).then(()=>{if(ticket!==generation)return;playing=true;error='';emit();}).catch(()=>{if(ticket!==generation)return;playing=false;error='Press Play music to start this track.';emit();});}catch{error='Press Play music to start this track.';playing=false;}emit();
 }
 function setMasterEnabled(value){master=!!value;sync();}
 function setHidden(value){hidden=!!value;sync();}
 function setDucking(value){const next=!!value;if(next===ducked)return;ducked=next;volume(true);}
 function setVolumes(values){for(const key of ['music','voice','effects'])if(key in values)prefs[key]=clamp(values[key],prefs[key]);savePrefs();volume();emit();}
 function setWanted(value){prefs.wanted=!!value;if(prefs.wanted&&error)release();error='';savePrefs();sync();}
 return {state,setMasterEnabled,setHidden,setDucking,setVolumes,setWanted,onChange:fn=>{listeners.add(fn);return()=>listeners.delete(fn);},destroy:()=>{release();listeners.clear();}};
}
if(typeof module!=='undefined')module.exports={createMusic,TRACK_URL};else root.BuddyMusic=createMusic(root);
})(typeof window!=='undefined'?window:globalThis);
