/* The table distinguishes committing an action, choosing a target and advancing a phase. */
'use strict';
const areaName=slot=>['Left','Center','Right','Item'][slot]||'Set card';
function abilitySource(slot,owner=0){const p=game.p(owner);return slot>=30000?p.drop.find(c=>c.uid===slot-30000):slot>=1000?p.hand.find(c=>c.uid===slot-1000):slot<3?p.field[slot]:slot===3?p.item:p.sets?.[slot-4];}
function abilityLocation(slot){return slot>=30000?'In drop zone':slot>=1000?'In hand':slot<3?areaName(slot)+' monster area':slot===3||C[game.p(0).sets?.[slot-4]?.id]?.type==='Item'?'Equipped item':'Set spell';}
const inheritedAbilityMenu=abilityMenu;
abilityMenu=function(){
 inheritedAbilityMenu();
 const groups=new Map();
 for(const b of dialogContent.querySelectorAll?.('[data-action="bt01-ability"],[data-action="trial-ability"],[data-action="evolve"]')||[]){const slot=Number(b.dataset.slot);if(!groups.has(slot))groups.set(slot,[]);groups.get(slot).push(b.outerHTML);}
 if(!groups.size)return;
 modal('<h2>Choose an ability</h2><p class="dialog-intro">Choose the monster first, then its ability. Costs are paid when you use it.</p><div class="ability-sources">'+[...groups].map(([slot,buttons],i)=>{const c=abilitySource(slot);return `<section class="ability-source" style="--row:${Math.min(i,8)}">${c?img(c.id):''}<div><h3>${esc(C[c?.id]?.name||'Field card')}</h3><p>${abilityLocation(slot)}</p><div class="ability-actions">${buttons.join('')}</div></div></section>`;}).join('')+'</div>');
};
function responseSource(a){
 const owner=a.owner??0,p=game.p(owner);
 if(a.promptSource){const s=a.promptSource;return {c:abilitySource(s.slot,s.owner),slot:s.slot,owner:s.owner};}
 if(a.type==='move'||a.type==='soulguard')return {c:a.slot===3?p.item:p.field[a.slot],slot:a.slot,owner};
 const uid=a.ruleContext?.uid||a.specialContext?.ctx?.uid||a.specialContext?.hostUid;
 if(uid)for(const i of [owner,1-owner]){const q=game.p(i),slot=q.field.findIndex(c=>c?.uid===uid);if(slot>=0)return {c:q.field[slot],slot,owner:i};if(q.item?.uid===uid)return {c:q.item,slot:3,owner:i};}
 return null;
}
const inheritedResponse=trialResponse;
trialResponse=function(){
 let html=inheritedResponse();const a=game.pending;if(!html||a?.owner!==0)return html;
 if(a.startGate){html=html.replace('You may play a matching counter, or continue.','Play a Counter, or pass back. Playing a card keeps this phase open.').replace('>Continue</button>','>Pass</button>');const next={beforeStand:'stand',beforeDraw:'draw',beforeCharge:'charge & draw',afterCharge:'Main phase'}[a.startGate];html=html.replace('Play a Counter, or pass back. Playing a card keeps this phase open.',a.owner===game.active?'Your opportunity before the next start step. Play a Counter, or pass to your opponent.':'Your opponent passed. Play a Counter, or continue to the next start step.').replace('>Pass</button>','>'+(a.owner===game.active?'Pass to opponent':'Continue to '+next)+'</button>');}
 if(a.freeCounter&&!a.startGate)html=html.replace('You may play a matching counter, or continue.',a.idle?'Play a Counter, or pass back. Playing a card keeps this phase open.':'Play one Counter, or pass. Your Counter resolves before the declared action.').replace('>Continue</button>','>Pass</button>');
 if(a.automaticTargets?.length)html=html.replace('</h3>','</h3><p>Target'+(a.automaticTargets.length>1?'s':'')+': '+a.automaticTargets.map(t=>esc(C[t.id]?.name||'card')+' · '+(t.owner?'opponent’s':'your')+' '+areaName(t.slot).toLowerCase()).join('; ')+'</p>');
 const source=responseSource(a),count=a.moveTotal>1?`<span class="effect-progress">Move ${a.moveIndex} of ${a.moveTotal}</span>`:'';
 const context=source?.c?`<div class="effect-source">${img(source.c.id)}<div><strong>${esc(C[source.c.id].name)}</strong><span>${source.owner?'Opponent’s':'Your'} ${areaName(source.slot).toLowerCase()}${source.slot<3?' monster area':''}</span></div>${count}</div>`:'';
 html=html.replace('<section class="response-panel">',`<section class="response-panel response-${a.type}" role="region" aria-label="Resolve ${esc(a.type==='move'?'Move':a.type==='soulguard'?'Soulguard':'card effect')}">${context}`);
 if(a.multiTargets?.length>1){const targets=a.multiTargets.map(t=>t==='fighter'?'Fighter':areaName(t)).join(' · ');html=html.replace('</h3>',`</h3><p class="multi-target-summary"><strong>Targets: ${targets}</strong> — attacked together</p>`).replace(/ · Target: [^<]*?\./,'.');}
 if(a.type==='move'){
  html=html.replace(/<h3>.*?<\/h3>/,'<h3>Choose where to move</h3><p>Choose a highlighted area on your mat, or keep this monster here.</p>');
  html=html.replace(/>(Left|Center|Right)<\/button>/g,'>Move to $1</button>');
 }
 html=html.replace(/<button([^>]*data-key="(?:skip|done)"[^>]*)>/g,'<button class="quiet-action"$1>');
 html=html.replace(/<button([^>]*data-action="(?:counter|secret|bt01-ability)"[^>]*)>/g,'<button class="counter-action"$1>');
 html=html.replace(/>Continue<\/button>/g,'>Continue without a counter</button>');
 return html;
};
function selectionSummary(){const c=game.p(0).hand.find(c=>c.uid===selected);return c?`<div class="selection-summary">${img(c.id)}<span><strong>${esc(C[c.id].name)}</strong><small>${esc(C[c.id].type)} selected</small></span></div>`:'';}
function multiAttackSelection(){
 if(game?.phase!=='attack'||game.pending||chosen.length!==1)return null;
 const c=abilitySource(chosen[0]),r=game.rule?.(c)||C[c?.id]?.rules||{};
 if(!r.attackAllMonsters&&!r.attackAllFighter)return null;
 const blocked=game.players.some(p=>p.sets?.some(c=>game.rule?.(c)?.protectSidesFromAttack));
 const slots=game.p(1).field.flatMap((c,slot)=>c&&(!blocked||slot===1)?[slot]:[]);
 if(!slots.length&&!r.attackAllFighter)return null;
 return {slots,fighter:!!r.attackAllFighter};
}
actionbar=function(){
 const own=game.active===0,a=game.pending;let prompt='',hint='',actions='',advance='';
 if(game.winner!==null){prompt='Fight complete.';actions='<button class="primary" data-action="rematch">Rematch</button>';}
 else if(a){prompt=a.owner===0?'Resolve the highlighted effect above.':isOnline()?'Your friend is responding…':'Computer is responding…';}
 else if(!own){prompt=isOnline()?'Waiting for your friend…':'Computer is thinking…';hint='Response choices appear when you can act.';}
 else if(placing||raidSlot!==null){prompt=placing?'Choose an area on your mat.':'Choose an opposing monster.';hint=placing?'Use an empty area, or call over an occupied area to replace its monster. Replacement is not destruction.':'';actions='<button class="quiet-action" data-action="cancel">Cancel selection</button>';}
 else if(game.phase==='charge'){prompt='Charge & draw';hint=selected?'Put the selected hand card into gauge, then draw one.':'Select a hand card to put into gauge, or skip.';actions=`<button class="primary" data-action="charge" ${!selected?'disabled':''}>Charge & draw</button>`;advance='<button class="phase-action" data-action="next">Skip charge</button>';}
 else if(game.phase==='main'){prompt='Main phase';hint=selected?'Choose how to play the selected card.':'Select a hand card to call, equip or cast.';actions=handActions()+fieldAbilities();advance='<button class="phase-action" data-action="next">Go to Attack</button>';}
 else if(game.phase==='attack'){actions=handActions()+fieldAbilities();const multi=multiAttackSelection();prompt=multi&&(multi.slots.length||multi.fighter)?`All ${multi.slots.length} monsters${multi.fighter?' + fighter':''} targeted`:chosen.length?`${chosen.length} attacker${chosen.length===1?'':'s'} selected`:'Choose an attacker';hint=multi?'The marked targets are attacked together. Each gets its own response window.':chosen.length?'Choose a highlighted opposing monster, or attack the fighter.':game.turn===1?'First turn: one attack, with one card.':'Select standing monsters or your item. Select several for a link attack.';if(chosen.length){actions=(multi&&(multi.slots.length||multi.fighter)?`<button class="primary" data-action="attack-all">${multi.fighter?'Attack fighter + '+multi.slots.length+' monsters':'Attack all '+multi.slots.length+' monsters'}</button>`:'')+(!multi?.fighter&&(!game.p(1).field[1]||chosen.every(slot=>game.p(0).field[slot]?.bypass))?'<button class="primary" data-action="target-fighter">Attack fighter</button>':'')+'<button class="quiet-action" data-action="cancel">Clear attackers</button>';}advance='<button class="phase-action" data-action="next">Go to Final</button>';}
 else{prompt='Final phase';hint='Play an impact, or finish your turn.';actions=handActions()+fieldAbilities();advance='<button class="phase-action" data-action="next">End turn</button>';}
 if(own&&!a&&game.winner===null&&['main','attack','final'].includes(game.phase)&&!placing&&raidSlot===null)advance='<button class="quiet-action" data-action="pass-priority">Offer Counter</button>'+advance;
 return `<div class="actionbar ${a?'has-response':''}"><div class="prompt"><strong>${prompt}</strong>${hint?`<small>${hint}</small>`:''}</div>${own&&!a?selectionSummary():''}<div class="actions">${actions?`<div class="play-actions" aria-label="Card actions">${actions}</div>`:''}<div class="phase-actions" aria-label="Turn progression">${advance}<button class="guide-open" data-action="player-guide" aria-label="How to play: open player guide">Guide</button></div></div></div>`;
};
function moveDestination(owner,slot){const a=game?.pending;return a?.owner===0&&a.type==='move'&&owner===0?a.options.find(o=>o.slot===slot):null;}
const inheritedZone=zone;
zone=function(owner,slot){const option=moveDestination(owner,slot);if(option)return run(()=>game.choose(option.key));return inheritedZone(owner,slot);};
const inheritedField=field;
field=function(owner){let html=inheritedField(owner);const a=game.pending,source=a&&responseSource(a),preview=multiAttackSelection(),multiSlots=a?.multiTargets?.filter(s=>Number.isInteger(s))||preview?.slots||[],multiOwner=a?(a.defender??(a.attackerWindow?1-a.owner:a.owner)):1;return html.replace(/<button class="zone ([^"]*)"([^>]*data-slot="(\d)"[^>]*)>/g,(all,classes,attrs,s)=>{const slot=Number(s),move=moveDestination(owner,slot),active=source?.owner===owner&&source.slot===slot,target=owner===1&&chosen.length&&!a&&game.p(1).field[slot],place=owner===0&&placing&&!a,multi=multiSlots.includes(slot)&&owner===multiOwner&&game.p(owner).field[slot];const tag=move?'Move here':active?'Resolving':multi?`Target ${multiSlots.indexOf(slot)+1} / ${multiSlots.length}`:target?'Attack target':place?(game.p(owner).field[slot]?'Replace monster':'Call here'):owner===0&&chosen.includes(slot)?'Attacker selected':'';return `<button class="zone ${classes} ${move?'move-destination':''} ${active?'effect-origin':''} ${target?'attack-target':''} ${multi?'multi-targeted':''}"${attrs}>${tag?`<span class="zone-cue">${tag}</span>`:''}`;});};
let responseIdentity='',responseGateUntil=0;
const inheritedRender=render;
render=function(){
 const a=game?.pending,key=a?.owner===0?JSON.stringify([a.promptId,a.type,a.effect,a.slot,a.uid,a.moveIndex,a.title,a.ruleContext?.uid,a.specialContext?.ctx?.uid,a.options?.map(o=>o.key)]):'',changed=key!==responseIdentity;
 const old=document.querySelector('.response-panel'),snapshot=changed&&old?.cloneNode?{node:old.cloneNode(true),rect:old.getBoundingClientRect()}:null;
 inheritedRender();responseIdentity=key;if(changed&&key)responseGateUntil=Date.now()+200;
 const panel=document.querySelector('.response-panel');if(!changed)return;
 if(!reducedMotion()&&panel?.animate){
  panel.animate([{opacity:0,transform:'translateY(8px) scale(.95)'},{opacity:1,transform:'none'}],{duration:200,delay:snapshot?144:0,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'});
  panel.querySelectorAll('button').forEach((b,i)=>b.animate?.([{opacity:.3,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:180,delay:(snapshot?144:0)+Math.min(i,8)*30,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'}));
 }
 if(snapshot&&!reducedMotion()&&document.body?.append){const {node,rect}=snapshot;node.classList.add('response-leaving');node.inert=true;node.setAttribute('aria-hidden','true');Object.assign(node.style,{position:'fixed',left:rect.x+'px',top:rect.y+'px',width:rect.width+'px',height:rect.height+'px',margin:'0'});document.body.append(node);const animation=node.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(6px) scale(.95)'}],{duration:160,easing:'ease-in',fill:'forwards'});animation.finished.then(()=>node.remove()).catch(()=>node.remove());}
};
// A second click from the previous prompt must never choose an option for the next monster.
document.addEventListener('click',e=>{if(Date.now()<responseGateUntil&&e.target.closest?.('.response-panel [data-action],.move-destination')){e.preventDefault();e.stopImmediatePropagation();}},true);
document.addEventListener('click',e=>{if(e.target.closest?.('[data-action="attack-all"]')){const multi=multiAttackSelection();if(multi&&(multi.slots.length||multi.fighter))run(()=>game.attack(chosen,multi.fighter?'fighter':multi.slots[0]));}});

document.addEventListener('click',e=>{if(e.target.closest?.('[data-action="pass-priority"]'))run(()=>game.passPriority());});
