/* One declaration, with an explicit target for every physical copy. */
'use strict';
function dragoenergyChoices(){return game?.pending?.owner===0?game.p(0).hand.filter(c=>C[c.id]?.name==='Dragoenergy'&&game.canSpell(c.uid,0)):[];}
function simultaneousPicker(){
 const cards=dragoenergyChoices();if(!cards.length)return;
 modal('<h2>Cast Dragoenergy</h2><p class="dialog-intro">Choose one or more copies. Uncheck any copies you want to keep, then choose an Armordragon in battle for each selected copy. Each copy gives +3000 power, +3000 defense and Counterattack for this battle. Your opponent can nullify one copy with a spell-nullifying Counter.</p><div class="simultaneous-list">'+cards.map((c,i)=>`<div class="simultaneous-row">${img(c.id)}<label><input type="checkbox" data-drago-copy="${c.uid}" checked> Copy ${i+1}</label><label>Target<select data-drago-target="${c.uid}" aria-label="Target for Dragoenergy copy ${i+1}">${game.spellOptions(c.uid,0).map(t=>`<option value="${esc(t.key)}">${t.owner?'Opponent’s':'Your'} ${areaName(t.slot).toLowerCase()} · ${esc(C[t.id].name)}</option>`).join('')}</select></label></div>`).join('')+'</div><p id="simultaneous-summary" aria-live="polite">'+cards.length+' copies selected · one Counter opportunity</p><div class="dialog-actions"><button data-action="dismiss">Cancel</button><button class="primary" data-action="cast-simultaneous">Cast selected copies</button></div>');
}
function castSimultaneous(){
 const list=[...dialogContent.querySelectorAll('[data-drago-copy]:checked')].map(el=>({uid:Number(el.dataset.dragoCopy),choice:dialogContent.querySelector('[data-drago-target="'+el.dataset.dragoCopy+'"]').value}));
 if(!list.length)return toast('Choose at least one Dragoenergy.');
 dialog.close();run(()=>game.spellMany(list,{owner:0}));
}
const beforeSimultaneousResponse=trialResponse;
trialResponse=function(){let html=beforeSimultaneousResponse();const cards=dragoenergyChoices();if(cards.length<2)return html;let added=false;for(const c of cards)html=html.replace(new RegExp('<button[^>]*data-action="counter"[^>]*data-uid="'+c.uid+'"[^>]*>[^<]*</button>'),()=>{if(added)return '';added=true;return '<button class="secondary" data-action="simultaneous-picker">Cast Dragoenergy ('+cards.length+')</button>';});return html;};
const beforeSimultaneousHand=playHand;
playHand=function(uid,...args){if(dragoenergyChoices().length>1&&game.p(0).hand.some(c=>c.uid===uid&&C[c.id].name==='Dragoenergy'))return simultaneousPicker();return beforeSimultaneousHand(uid,...args);};
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-action]');if(b?.dataset.action==='simultaneous-picker')simultaneousPicker();if(b?.dataset.action==='cast-simultaneous')castSimultaneous();});
document.addEventListener('change',e=>{if(!e.target.matches?.('[data-drago-copy]'))return;const uid=e.target.dataset.dragoCopy;dialogContent.querySelector('[data-drago-target="'+uid+'"]').disabled=!e.target.checked;const count=dialogContent.querySelectorAll('[data-drago-copy]:checked').length;dialogContent.querySelector('#simultaneous-summary').textContent=count+' '+(count===1?'copy':'copies')+' selected · one Counter opportunity';dialogContent.querySelector('[data-action="cast-simultaneous"]').disabled=!count;});
