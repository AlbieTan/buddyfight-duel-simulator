'use strict';
let previousAudioState=null;
const beforeAudioRender=render,beforeAudioWelcome=welcome,beforeAudioStart=start;
playTone=function(kind='click'){BuddyAudio.tone(kind);};
function toggleDuelAudio(){muted=!muted;BuddyAudio.setEnabled(!muted);BuddyMusic.setMasterEnabled(!muted);document.querySelector('#sound').textContent=muted?'Sound off':'Sound on';document.querySelector('#sound').setAttribute('aria-pressed',String(!muted));for(const b of document.querySelectorAll('[data-action="duel-sound"]')){b.textContent=muted?'Sound off':'Sound on';b.setAttribute('aria-pressed',String(!muted));}updateAudioSettings();if(!muted)BuddyAudio.tone('charge');}
document.querySelector('#sound').onclick=toggleDuelAudio;
welcome=function(){previousAudioState=null;BuddyAudio.suspend();return beforeAudioWelcome();};
render=function(){beforeAudioRender();if(!game){previousAudioState=null;return;}const state=BuddyAudio.snapshot(game);for(const event of BuddyAudio.events(previousAudioState,state,C))BuddyAudio.cue(event.kind,event.text);previousAudioState=state;};
start=function(...args){const previous=game;previousAudioState=null;beforeAudioStart(...args);if(game&&game!==previous){const worlds=game.players.map((p,i)=>deckInfo(i).world);BuddyAudio.cue('raise','Raise the flag! '+worlds.join(' versus ')+'.');}};
function audioSettings(){
 viewerContext='audio';
 modal(`<section class="audio-panel" aria-labelledby="audio-title"><h2 id="audio-title">Audio</h2><label class="audio-master"><span>Sound</span><span><input id="audio-enabled" type="checkbox" ${muted?'':'checked'}><span id="audio-enabled-text">${muted?'Off':'On'}</span></span></label><div class="audio-levels">${[['music','Music'],['voice','Voices'],['effects','Effects']].map(([key,label])=>`<div class="audio-level"><label for="audio-volume-${key}">${label}</label><output id="audio-value-${key}" for="audio-volume-${key}"></output><input id="audio-volume-${key}" type="range" min="0" max="100" step="1" data-audio-volume="${key}"></div>`).join('')}</div><section class="music-section" aria-labelledby="music-title"><h3 id="music-title">Soundtracks</h3><p id="music-empty">Add a music file to play behind your duels.</p><div id="music-library" hidden><label for="music-track">Selected track</label><select id="music-track" aria-describedby="music-track-name"></select><p id="music-track-name"></p><div class="music-actions"><button id="music-play" data-action="music-play" class="primary">Play music</button><button id="music-remove" data-action="music-remove">Remove track</button></div></div><input id="music-files" type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.opus,.flac,.aac" multiple hidden><button id="music-add" data-action="music-add">Add music files</button><p class="audio-note">MP3, M4A, WAV or OGG · up to 40 MB per file.<br>Files stay in this browser and are never uploaded.</p><p class="audio-note">The selected track loops. Music lowers during voice calls.</p><p id="music-status" class="music-status" role="status" aria-live="polite"></p><p id="music-error" class="music-error" role="alert"></p></section></section>`);
 updateAudioSettings();
 dialog.setAttribute('aria-label','Audio settings');
}
function updateAudioSettings(){
 if(viewerContext!=='audio'||!dialog.open)return;
 const s=BuddyMusic.state(),get=id=>document.querySelector('#'+id),current=s.tracks.find(t=>t.id===s.selected);
 get('audio-enabled').checked=!muted;get('audio-enabled-text').textContent=muted?'Off':'On';
 for(const key of ['music','voice','effects']){get('audio-volume-'+key).value=s[key];get('audio-value-'+key).textContent=s[key]+'%';}
 get('music-empty').hidden=!!s.tracks.length;get('music-library').hidden=!s.tracks.length;
 const choices=s.tracks.map(t=>`<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('');if(get('music-track').innerHTML!==choices)get('music-track').innerHTML=choices;get('music-track').value=s.selected||'';get('music-track').disabled=s.busy;
 get('music-track-name').textContent=current?.name.length>45?current.name:'';
 get('music-play').textContent=s.playing||s.wanted&&s.enabled&&!s.error?'Pause music':'Play music';get('music-play').disabled=s.busy||!current;get('music-remove').disabled=s.busy||!current;get('music-add').disabled=s.busy;get('music-add').textContent=s.busy?'Reading music…':'Add music files';
 get('music-status').textContent=s.busy?'Loading your music…':s.notice||(s.playing?'Playing · repeats automatically':current?(muted?'Sound is off. Turn it on to hear music.':s.wanted?'Starting music…':'Music paused.'):'');
 get('music-error').textContent=s.error;
}
BuddyAudio.setVoiceActivityListener(BuddyMusic.setDucking);
BuddyAudio.setVolumes(BuddyMusic.state());
BuddyMusic.onChange(s=>{BuddyAudio.setVolumes(s);updateAudioSettings();});
document.addEventListener('click',e=>{
 const a=e.target.closest?.('[data-action]')?.dataset.action;
 if(a==='duel-sound')toggleDuelAudio();
 if(a==='audio-settings')audioSettings();
 if(a==='music-add')document.querySelector('#music-files').click();
 if(a==='music-remove')void BuddyMusic.removeSelected();
 if(a==='music-play'){const s=BuddyMusic.state();if(s.playing||s.wanted&&s.enabled&&!s.error)BuddyMusic.setWanted(false);else{BuddyMusic.setWanted(true);if(muted)toggleDuelAudio();}}
});
document.addEventListener('input',e=>{const key=e.target.dataset?.audioVolume;if(['music','voice','effects'].includes(key))BuddyMusic.setVolumes({[key]:Number(e.target.value)});});
document.addEventListener('change',e=>{
 if(e.target.id==='audio-enabled')toggleDuelAudio();
 if(e.target.id==='music-track')BuddyMusic.select(e.target.value);
 if(e.target.id==='music-files'){void BuddyMusic.addFiles(Array.from(e.target.files||[]));e.target.value='';}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)BuddyAudio.suspend();BuddyMusic.setHidden(document.hidden);});
dialog.addEventListener('close',()=>dialog.setAttribute('aria-label','Card and game information'));
