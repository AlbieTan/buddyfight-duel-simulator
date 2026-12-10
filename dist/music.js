/* Browser-local soundtrack files. No uploads, remote streams or bundled songs. */
(function(root){
'use strict';
const PREF_KEY='buddyfight-audio-v1',MAX_FILE=40*1024*1024,MAX_TOTAL=150*1024*1024,MAX_TRACKS=10;
const defaults={music:25,voice:85,effects:100,wanted:true,selected:null};
const clamp=(value,fallback)=>Number.isFinite(Number(value))?Math.max(0,Math.min(100,Number(value))):fallback;

function browserStore(env){
 let opened=null;
 function open(){
  if(opened)return opened;
  opened=new Promise((resolve,reject)=>{
   if(!env.indexedDB){reject(new Error('Storage unavailable'));return;}
   const request=env.indexedDB.open('buddyfight-music-v1',1);
   request.onupgradeneeded=()=>request.result.createObjectStore('tracks',{keyPath:'id'});
   request.onsuccess=()=>{request.result.onversionchange=()=>{request.result.close();opened=null;};resolve(request.result);};
   request.onerror=request.onblocked=()=>{opened=null;reject(new Error('Storage unavailable'));};
  });return opened;
 }
 async function transaction(mode,action){const db=await open();return new Promise((resolve,reject)=>{let result;const tx=db.transaction('tracks',mode),request=action(tx.objectStore('tracks'));request.onsuccess=()=>{result=request.result;};tx.oncomplete=()=>resolve(result);tx.onabort=tx.onerror=()=>reject(new Error('Could not save music'));});}
 return {all:()=>transaction('readonly',s=>s.getAll()),put:item=>transaction('readwrite',s=>s.put(item)),remove:id=>transaction('readwrite',s=>s.delete(id))};
}

function createMusic(env,options={}){
 const store=options.store||browserStore(env),listeners=new Set(),tracks=new Map();
 let prefs={...defaults},master=false,hidden=!!env.document?.hidden,playing=false,busy=true,error='',issues='',notice='',media=null,sourceId=null,sourceURL=null,generation=0,ducked=false,fade=null;
 try{const saved=JSON.parse(env.localStorage?.getItem(PREF_KEY)||'null');if(saved&&typeof saved==='object'){for(const key of ['music','voice','effects'])prefs[key]=clamp(saved[key]??defaults[key],defaults[key]);prefs.wanted=saved.wanted!==false;prefs.selected=typeof saved.selected==='string'?saved.selected:null;}}catch{}
 const emit=()=>{for(const fn of listeners){try{fn(state());}catch{}}};
 function state(){return {tracks:[...tracks.values()].map(t=>({id:t.id,name:t.name,duration:t.duration,stored:t.stored})),selected:prefs.selected,music:prefs.music,voice:prefs.voice,effects:prefs.effects,wanted:prefs.wanted,enabled:master,playing,busy,error:[issues,error].filter(Boolean).join('\n'),notice};}
 function savePrefs(){try{env.localStorage?.setItem(PREF_KEY,JSON.stringify(prefs));}catch{}}
 function clearFade(){if(fade!==null){env.clearTimeout?.(fade);fade=null;}}
 const targetVolume=()=>prefs.music/100*(ducked?.25:1);
 function volume(smooth=false){
  clearFade();if(!media)return;const target=targetVolume();if(!smooth||media.paused){media.volume=target;return;}
  const initial=media.volume,start=Date.now(),duration=ducked?80:200;
  const step=()=>{const t=Math.min(1,(Date.now()-start)/duration),e=t*t*(3-2*t);media.volume=initial+(target-initial)*e;if(t<1)fade=env.setTimeout(step,16);else fade=null;};step();
 }
 function pause(){generation++;clearFade();media?.pause();playing=false;}
 function release(){pause();if(media){media.onerror=media.onpause=null;media.removeAttribute?.('src');media.load?.();media=null;}if(sourceURL){env.URL.revokeObjectURL(sourceURL);sourceURL=null;}sourceId=null;}
 function sync(){
  if(!master||hidden||!prefs.wanted||!tracks.has(prefs.selected)){pause();emit();return;}
  if(sourceId!==prefs.selected){release();try{media=new env.Audio();sourceURL=env.URL.createObjectURL(tracks.get(prefs.selected).blob);media.preload='metadata';media.loop=true;media.src=sourceURL;sourceId=prefs.selected;media.onerror=()=>{pause();error='This file could not play. Try an MP3 or M4A recording.';emit();};media.onpause=()=>{playing=false;emit();};}catch{release();error='Music playback is unavailable in this browser.';emit();return;}}
  volume();if(playing&&!media.paused){emit();return;}
  const ticket=++generation;
  try{Promise.resolve(media.play()).then(()=>{if(ticket!==generation)return;playing=true;error='';emit();}).catch(()=>{if(ticket!==generation)return;playing=false;error='Press Play music to start this track.';emit();});}catch{error='Press Play music to start this track.';playing=false;}emit();
 }
 function setMasterEnabled(value){master=!!value;sync();}
 function setHidden(value){hidden=!!value;sync();}
 function setDucking(value){const next=!!value;if(next===ducked)return;ducked=next;volume(true);}
 function setVolumes(values){for(const key of ['music','voice','effects'])if(key in values)prefs[key]=clamp(values[key],prefs[key]);savePrefs();volume();emit();}
 function setWanted(value){prefs.wanted=!!value;error='';savePrefs();sync();}
 function select(id){if(!tracks.has(id))return;prefs.selected=id;error='';savePrefs();sync();}

 function probe(file){
  if(options.probeFile)return options.probeFile(file);
  return new Promise((resolve,reject)=>{
   let audio,url,timer;
   function finish(ok){if(timer)env.clearTimeout(timer);if(audio){audio.onloadedmetadata=audio.onerror=null;audio.removeAttribute?.('src');audio.load?.();}if(url)env.URL.revokeObjectURL(url);ok?resolve(ok):reject(new Error('Could not read the audio. Try MP3, M4A, WAV or OGG.'));}
   try{audio=new env.Audio();url=env.URL.createObjectURL(file);audio.preload='metadata';audio.onloadedmetadata=()=>finish(Number.isFinite(audio.duration)&&audio.duration>0?audio.duration:0);audio.onerror=()=>finish(0);timer=env.setTimeout(()=>finish(0),8000);audio.src=url;audio.load();}catch{finish(0);}
  });
 }

 const ready=(async()=>{
  try{for(const item of (await store.all()||[]).slice(0,MAX_TRACKS)){if(typeof item.id!=='string'||typeof item.name!=='string'||!item.blob?.size||item.blob.size>MAX_FILE||!Number.isFinite(item.duration)||item.duration<=0)continue;tracks.set(item.id,{...item,stored:true});}}catch{notice='Your browser could not open saved music. New files can play for this visit.';}
  if(!tracks.has(prefs.selected))prefs.selected=tracks.keys().next().value||null;
  busy=false;emit();
 })();

 async function addFiles(files){
  await ready;if(busy)return 0;busy=true;error='';issues='';notice='';emit();let count=0;const failures=[];
  for(const file of Array.from(files||[])){
   if(!file?.size||(!String(file.type).startsWith('audio/')&&!/\.(mp3|m4a|wav|ogg|opus|flac|aac|webm)$/i.test(file.name||''))){failures.push((file?.name||'File')+': choose an audio file.');continue;}
   if(file.size>MAX_FILE){failures.push(file.name+': keep each file under 40 MB.');continue;}
   const signature=[file.name,file.size,file.lastModified||0].join(':');if([...tracks.values()].some(t=>t.signature===signature))continue;
   if(tracks.size>=MAX_TRACKS||[...tracks.values()].reduce((n,t)=>n+t.blob.size,0)+file.size>MAX_TOTAL){failures.push(file.name+': the library holds up to 10 tracks and 150 MB. Remove a track first.');continue;}
   try{const duration=await probe(file),id=env.crypto?.randomUUID?.()||'music-'+Date.now()+'-'+Math.random().toString(36).slice(2),record={id,name:String(file.name||'Soundtrack').replace(/\.[^.]+$/,'').slice(0,500),duration,blob:file,signature};let stored=true;try{await store.put(record);}catch{stored=false;notice='Some files can play only for this visit because browser storage is unavailable or full.';}tracks.set(id,{...record,stored});if(!prefs.selected)prefs.selected=id;count++;}catch(e){failures.push(file.name+': '+e.message);}
  }
  busy=false;issues=failures.join('\n');if(!count&&!failures.length)notice='Those tracks are already in your library.';savePrefs();sync();return count;
 }
 async function removeSelected(){
  await ready;const record=tracks.get(prefs.selected);if(!record||busy)return false;busy=true;error='';issues='';emit();
  try{if(record.stored)await store.remove(record.id);}catch{busy=false;error='The saved track could not be removed. Please try again.';emit();return false;}
  release();tracks.delete(record.id);prefs.selected=tracks.keys().next().value||null;busy=false;savePrefs();sync();return true;
 }
 return {ready,state,addFiles,removeSelected,select,setMasterEnabled,setHidden,setDucking,setVolumes,setWanted,onChange:fn=>{listeners.add(fn);return()=>listeners.delete(fn);},destroy:()=>{release();listeners.clear();}};
}
if(typeof module!=='undefined')module.exports={createMusic,browserStore};else root.BuddyMusic=createMusic(root);
})(typeof window!=='undefined'?window:globalThis);
