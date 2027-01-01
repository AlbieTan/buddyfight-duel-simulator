/* Read-only presentation helpers. Rules and multiplayer commands remain authoritative. */
function selectedActionStatus(){
 const card=game?.p(0).hand.find(c=>c.uid===selected);
 if(!card||game.active!==0||game.pending)return null;
 const definition=C[card.id];
 if(game.phase==='main'&&definition.type==='Monster'&&!isOnline()){
  const callable=game.canCall(card.uid,0)&&[0,1,2].some(slot=>game.canCallTo(card.uid,slot,0));
  return {callable,message:callable?'Choose Call monster, then a highlighted area.':'Call conditions are not met. Open Details to check the call cost and requirements.'};
 }
 return null;
}
const refinementHandActions=handActions;
handActions=function(){
 let html=refinementHandActions();
 if(selectedActionStatus()?.callable===false)html=html.replace(/<button([^>]*data-action="(?:place|buddy-place)"[^>]*)>/g,'<button disabled aria-disabled="true" title="Call conditions are not met"$1>');
 return html;
};
const refinementActionbar=actionbar;
actionbar=function(){
 let html=refinementActionbar();
 const card=game?.p(0).hand.find(c=>c.uid===selected),status=selectedActionStatus();
 if(status)html=html.replace('Choose how to play the selected card.',esc(status.message));
 else if(card&&game.active===0&&!game.pending&&['main','attack','final'].includes(game.phase)&&!placing&&raidSlot===null&&!chosen.length&&!handActions()){
  html=html.replace('Choose how to play the selected card.','This card has no playable action in this window. Open Details for its conditions.');
  if(game.phase==='final')html=html.replace('Play an impact, or finish your turn.','This card cannot be played now. Choose a legal impact, or end your turn.');
 }
 return html;
};

function declaredBattle(){
 const a=game?.pending;
 if(a?.type!=='attack')return null;
 const actor=a.actor??game.active,defender=a.defender??1-actor;
 return {actor,defender,slots:a.slots||[],targets:a.multiTargets?.length?a.multiTargets:[a.target]};
}
const refinementField=field;
field=function(owner){
 const battle=declaredBattle();let html=refinementField(owner);
 if(!battle)return html;
 return html.replace(/<button class="([^"]*)"([^>]*data-action="(zone|item|extra-item)"[^>]*)>([\s\S]*?)<\/button>/g,(all,classes,attributes,action,contents)=>{
  const slot=action==='item'?3:Number(attributes.match(/data-slot="(\d+)"/)?.[1]);
  const attacker=owner===battle.actor&&battle.slots.includes(slot),target=owner===battle.defender&&battle.targets.includes(slot);
  if(!attacker&&!target)return all;
  const body=contents.replace(/(<span class="field-stat-preview[^"]*"[^>]*>)/,`$1<span class="battle-cue">${attacker?'Attacking':'Under attack'}</span>`);
  return `<button class="${classes} ${attacker?'battle-attacker':'battle-defender'}"${attributes}>${body}</button>`;
 });
};

const refinementResponse=trialResponse;
trialResponse=function(){
 let html=refinementResponse();if(!html)return html;
 // Reaction cards remain inspectable while the redundant hand fan is tucked away.
 html=html.replace(/(<button[^>]*data-action="(?:counter|secret)"[^>]*data-uid="(\d+)"[^>]*>)/g,(all,tag,uid)=>{
  const card=game.p(0).hand.find(c=>c.uid===Number(uid))||game.p(0).sets.find(c=>c.uid===Number(uid));
  return tag+(card?img(card.id,'response-card-thumb',card.uid,0):'');
 });
 return html;
};
const refinementRender=render;
render=function(){
 refinementRender();if(!game)return;
 const battle=declaredBattle();
 if(battle?.targets.includes('fighter'))document.querySelector(battle.defender===0?'.player-hud.you':'.player-hud.opponent')?.classList.add('fighter-under-attack');
};

// Holding Enter on phase progression must not skip several phases.
document.addEventListener('keydown',event=>{
 if(event.repeat&&event.target?.closest?.('[data-action="next"]'))event.preventDefault();
},true);

// Occupied cards keep decision captions with their stats, rather than floating
// captions over the opposite-facing Defense value. Empty placement zones retain theirs.
const decisionCaptionField=field;
field=function(owner){
 return decisionCaptionField(owner).replace(/<button\b[^>]*>[\s\S]*?<\/button>/g,button=>{
  const cue=button.match(/<span class="zone-cue">[\s\S]*?<\/span>/)?.[0];
  if(!cue||!button.includes('class="field-stat-preview'))return button;
  return button.replace(cue,'').replace(/(<span class="field-stat-preview[^"]*"[^>]*>)/,'$1'+cue);
 });
};
