'use strict';
let previousAudioState=null;
const beforeAudioRender=render,beforeAudioWelcome=welcome,beforeAudioStart=start;
playTone=function(kind='click'){BuddyAudio.tone(kind);};
function toggleDuelAudio(){muted=!muted;BuddyAudio.setEnabled(!muted);document.querySelector('#sound').textContent=muted?'Sound off':'Sound on';document.querySelector('#sound').setAttribute('aria-pressed',String(!muted));for(const b of document.querySelectorAll('[data-action="duel-sound"]')){b.textContent=muted?'Sound off':'Sound on';b.setAttribute('aria-pressed',String(!muted));}if(!muted)BuddyAudio.tone('charge');}
document.querySelector('#sound').onclick=toggleDuelAudio;
welcome=function(){previousAudioState=null;BuddyAudio.suspend();return beforeAudioWelcome();};
render=function(){beforeAudioRender();if(!game){previousAudioState=null;return;}const state=BuddyAudio.snapshot(game);for(const event of BuddyAudio.events(previousAudioState,state,C))BuddyAudio.cue(event.kind,event.text);previousAudioState=state;};
start=function(...args){const previous=game;previousAudioState=null;beforeAudioStart(...args);if(game&&game!==previous){const worlds=game.players.map((p,i)=>deckInfo(i).world);BuddyAudio.cue('raise','Raise the flag! '+worlds.join(' versus ')+'.');}};
document.addEventListener('click',e=>{if(e.target.closest?.('[data-action="duel-sound"]'))toggleDuelAudio();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)BuddyAudio.suspend();});
