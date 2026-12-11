/* Optional first-visit guidance. Never issues game or multiplayer commands. */
'use strict';
const GUIDE_KEY='buddyfight-player-guide-v1';
const GUIDE_STEPS=[
 {id:'decks',title:'Choose your first matchup',intro:'Pick your deck and the computer’s deck, then choose Play computer.',steps:['Start with either Dragon World trial deck if you want a straightforward first fight.','View 52-card setup shows the full trial recipe: 50 draw cards, a flag and a buddy.','Use Decks to build, edit and save your own decks for later fights.'],note:'Your aim: reduce the opposing fighter’s life to 0. Running out of deck also loses the fight.',art:'buddy'},
 {id:'inspect',title:'Select a card, then choose its action',intro:'Click a card to read its name, type and effect. Hand cards also become selected for play.',steps:['The small card inspector leaves the battlefield available. You can take your next action without closing it.','Use the action strip at the bottom to charge, call, equip or cast the selected card.','Red buttons commit a card action. Blue outlined controls offer abilities or counters. Dark buttons advance the turn.'],note:'Clicking a card reads or selects it; the labelled battlefield controls perform its action.',art:'buddy'},
 {id:'charge',title:'Build your gauge',intro:'During Charge, select one hand card and choose Charge & draw.',steps:['The selected card goes face down into your gauge, then you draw one card. Gauge pays card costs.','You can choose Skip charge instead.','Normal turn-start drawing is automatic. The starting fighter does not get a normal draw on the very first turn.'],note:'Charge & draw is optional once per turn. It is separate from the normal draw.',art:'back'},
 {id:'main',title:'Call your monsters',intro:'In Main, select a monster in hand, choose Call, then choose a highlighted area on your mat.',steps:['Your monster areas are Left, Center and Right. The normal total size limit is 3.','Buddy call uses a copy of your chosen buddy and gains 1 life, once per fight. Its printed call cost still applies.','Equip items, cast spells or open Field abilities when their conditions allow it. Call over an occupied area to replace its monster; there is no free retire action.'],note:'A center monster normally protects you from direct attacks, but also prevents your item from attacking.',art:'buddy'},
 {id:'attack',title:'Choose an attacker and its target',intro:'Choose Go to Attack, select a standing monster on your mat, then click an opposing monster or choose Attack fighter.',steps:['The highlighted zones show legal targets. A center monster normally blocks a direct attack on its fighter.','Power at least equal to defense destroys a monster. A direct hit deals the attacker’s critical as life damage.','Select several attackers for a link attack, or click one again to deselect it. Move choices resolve before you choose attackers.'],note:'On the very first turn, the starting fighter gets one attack and cannot link attack. Card effects may change normal targeting.',art:'buddy'},
 {id:'counter',title:'Respond when a window opens',intro:'When a counter or effect is available, a response panel appears above your hand.',steps:['Read the source card and prompt, then choose a legal response. Printed conditions and costs still apply.','Continue without a counter passes the response window. Soulguard can spend a soul to save a monster when offered.','Resolve one choice at a time. If several monsters have abilities, each prompt identifies the card it belongs to.'],note:'In an online match, opening this guide does not pause your friend. Finish any response that is waiting for you.',art:'back'},
 {id:'final',title:'Finish your turn',intro:'Choose Go to Final after your attacks. Play a legal Impact if you have one, or choose End turn.',steps:['Impacts have their own conditions and costs; read the selected card before committing.','The bottom action strip always tells you what the current phase is waiting for.','Reopen How to play from the lobby, or Guide beside the duel actions. It opens at your current phase.'],note:'You’re ready to try a fight. This guide never changes your cards, deck choices or saved duel.',art:'buddy'}
];
let guideSeen=false,guideStep=0,guideReturnFocus=null;
try{guideSeen=!!localStorage.getItem(GUIDE_KEY);}catch{}
function rememberGuide(){guideSeen=true;try{localStorage.setItem(GUIDE_KEY,'seen');}catch{}}
function guideInvite(){return guideSeen?'':`<aside class="guide-invite" aria-label="First-time player guide"><div><strong>New to the table?</strong><p>Learn the controls, from choosing a deck to your first attack.</p></div><div><button class="primary" data-action="guide-start">Show me how</button><button class="textbutton" data-action="guide-skip">Not now</button></div></aside>`;}
function guidePhase(){if(game?.pending)return 5;return {charge:2,main:3,attack:4,final:6}[game?.phase]??0;}
function openPlayerGuide(step=guidePhase()){
 if(viewerContext!=='guide')guideReturnFocus=document.activeElement;
 rememberGuide();guideStep=Math.max(0,Math.min(GUIDE_STEPS.length-1,Number(step)||0));viewerContext='guide';
 const s=GUIDE_STEPS[guideStep],buddy=game?.p(0)?.buddy||deckChoice(selections[0])?.buddy||DECKS.td01.buddy;
 const art=s.art==='back'?'<img src="assets/official-cardback.png" alt="Face-down Buddyfight card">':img(buddy);
 modal(`<section class="player-guide" aria-labelledby="guide-title"><h2 id="guide-title" tabindex="-1">${s.title}</h2><nav class="guide-chapters" aria-label="Guide chapters">${GUIDE_STEPS.map((x,i)=>`<button data-action="guide-step" data-step="${i}" ${i===guideStep?'aria-current="step"':''}>${['Decks','Cards','Charge','Main','Attack','Counters','Final'][i]}</button>`).join('')}</nav><p class="guide-progress">Step ${guideStep+1} of ${GUIDE_STEPS.length}</p><div class="guide-lesson"><div class="guide-art">${art}<span>${s.art==='back'?'Face-down card':'Your buddy'}</span></div><div><p class="guide-intro">${s.intro}</p><ol>${s.steps.map(t=>`<li>${t}</li>`).join('')}</ol></div></div><p class="guide-note">${s.note}</p><footer class="guide-footer"><button data-action="guide-step" data-step="${guideStep-1}" ${guideStep===0?'disabled':''}>Back</button><a href="https://en.fc-buddyfight.com/rules/" target="_blank" rel="noreferrer">Official rules</a>${guideStep===GUIDE_STEPS.length-1?'<button class="primary" data-action="guide-done">Back to the game</button>':`<button class="primary" data-action="guide-step" data-step="${guideStep+1}">Next</button>`}</footer></section>`);
 dialog.setAttribute('aria-labelledby','guide-title');document.querySelector('#guide-title')?.focus?.();
}
const beforeGuideWelcome=welcome;
welcome=function(){beforeGuideWelcome();if(!onlineScreen&&!guideSeen){const heading=app.querySelector?.('.lobby-heading');heading?.insertAdjacentHTML('afterend',guideInvite());}};
document.addEventListener('click',e=>{
 const b=e.target.closest?.('[data-action]');if(!b)return;
 const a=b.dataset.action;
 if(a==='guide-start')openPlayerGuide(0);
 if(a==='player-guide')openPlayerGuide();
 if(a==='guide-step')openPlayerGuide(b.dataset.step);
 if(a==='guide-skip'){rememberGuide();b.closest?.('.guide-invite')?.remove();}
 if(a==='guide-done')closeModal();
 if(a==='guide-start')document.querySelector('.guide-invite')?.remove();
});
dialog.addEventListener('close',()=>{if(viewerContext!=='guide')return;viewerContext=null;dialog.removeAttribute?.('aria-labelledby');const target=guideReturnFocus?.isConnected?guideReturnFocus:document.querySelector(game?'[data-action="player-guide"]':'#help');target?.focus?.();guideReturnFocus=null;});
if(!game&&!onlineScreen&&!location.hash)welcome();
