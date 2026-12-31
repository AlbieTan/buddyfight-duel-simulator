/* Inspection is separate from play: never issue a game command from this module. */
function cardStatBadges(card,stats=card,size=card?.size,compact=false){
 if(!card||!['Monster','Item','Impact Monster'].includes(card.type))return '';
 const values=[...(size!==undefined?[['Size',size]]:[]),['Power',stats.power],['Critical',stats.critical],...(stats.defense!==undefined&&card.type!=='Item'?[['Defense',stats.defense]]:[])].filter(([,v])=>v!==undefined);
 return `<span class="live-card-stats">${values.map(([label,value])=>`<span><small>${label}</small><b>${compact&&value>=1000?Number(value)/1000+'k':Number(value).toLocaleString('en-US')}</b></span>`).join('')}</span>`;
}

// Existing click handlers may request a peek after selecting an attacker or hand card.
// Those calls intentionally do nothing; explicit inspection uses enlarge() instead.
showCardPeek=function(){};

const cardInteractionField=field;
function fieldStatPreview(card,owner,slot){
 if(!card||!C[card.id])return '';
 const definition=C[card.id],stats=game.stats(card,owner,slot),attacking=owner===game.active;
 // Weapons cannot defend attacks; only show their power on their owner's turn.
 if(!attacking&&definition.type==='Item')return '';
 const value=attacking?stats.power:stats.defense;
 if(value===undefined)return '';
 const size=definition.type==='Item'?undefined:game.monsterSize?.(card,owner)??definition.size;
 return `<span class="field-stat-preview ${attacking?'is-offense':'is-defense'}" data-stat-role="${attacking?'offense':'defense'}">${attacking&&size!==undefined?`<span class="field-stat-size"><small>Size</small><b>${Number(size)}</b></span>`:''}<span class="field-stat-value"><small>${attacking?'Power':'Defense'}</small><b>${Number(value).toLocaleString('en-US')}</b></span></span>`;
}
field=function(owner){
 let html=cardInteractionField(owner);
 for(const [slot,card] of game.p(owner).field.entries()){
  if(!card||!C[card.id])continue;
  // One label per occupied monster, in the same order as the field cards.
  html=html.replace(/<span class="zone-label">[^<]*<\/span>/,`<span class="zone-label card-stat-label">${fieldStatPreview(card,owner,slot)}</span>`);
 }
 const items=[...(game.p(owner).item?[{card:game.p(owner).item,slot:3}]:[]),...game.p(owner).sets.flatMap((card,i)=>C[card.id]?.type==='Item'?[{card,slot:i+4}]:[])];
 for(const {card,slot}of items){
  const marker=`data-card-uid="${card.uid}" data-card-owner="${owner}"`;
  const at=html.indexOf(marker);if(at<0)continue;
  const end=html.indexOf('>',at)+1;
  html=html.slice(0,end)+fieldStatPreview(card,owner,slot)+html.slice(end);
 }
 return html;
};

function inspectCardElement(element){
 if(!game)return false;
 const control=element?.closest?.('[data-action]');
 const imageElement=control?.querySelector?.('[data-card-image]')||element?.closest?.('[data-card-image]');
 const id=imageElement?.dataset.cardImage;
 // Face-down cards and unknown/private cards expose no card identity.
 if(!id||!C[id])return false;
 enlarge(id);return true;
}
document.addEventListener('contextmenu',event=>{
 if(dialog.open||!game)return;
 if(inspectCardElement(event.target))event.preventDefault();
});
document.addEventListener('keydown',event=>{
 if(!game||dialog.open||event.repeat||event.ctrlKey||event.metaKey||event.altKey)return;
 if(event.target?.closest?.('input,textarea,select,[contenteditable]'))return;
 if(event.key?.toLowerCase()==='i'&&inspectCardElement(document.activeElement))event.preventDefault();
 if(event.key==='Escape'&&(placing||raidSlot!==null||chosen.length||selected!==null)){
  placing=false;raidSlot=null;chosen=[];selected=null;render();event.preventDefault();
 }
});

// Touch users can inspect the selected card without a secondary mouse button.
const cardInteractionSummary=selectionSummary;
selectionSummary=function(){return cardInteractionSummary().replace('</div>',`<button class="inspect-selected" data-action="enlarge" title="Right-click any face-up card, or focus it and press I">Card details</button></div>`);};
