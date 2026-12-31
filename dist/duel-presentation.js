/* Public-state presentation only. Never issues commands or changes a Duel. */
(function(root){
'use strict';
function changes(before,after,intent){
 if(!before||!after)return [];
 const events=[],old=new Map(before.cards.map(c=>[c.key,c])),next=new Map(after.cards.map(c=>[c.key,c]));
 for(const c of after.cards){const previous=old.get(c.key);
  if(previous?.zone==='hand'&&['field','item'].includes(c.zone))events.push({type:c.zone==='item'?'equip':'call',card:c});
 }
 if(intent?.type==='attack'){
  const actors=intent.keys.map(key=>({before:old.get(key),after:next.get(key)}));
  // Selection/clicks are not evidence that an attack was accepted by the rules.
  if(actors.some(c=>c.before&&!c.before.rest&&c.after?.rest))events.push({type:'attack',actors:actors.map(c=>c.after).filter(Boolean),target:intent.target});
 }
 if(!intent&&after.incomingTarget){const actors=after.cards.filter(c=>c.owner===1&&c.rest&&old.get(c.key)&&!old.get(c.key).rest);if(actors.length)events.push({type:'attack',actors,target:after.incomingTarget});}
 for(const c of before.cards)if(c.zone==='field'&&!next.has(c.key)&&after.drop[c.owner]>before.drop[c.owner])events.push({type:'drop',card:c,target:after.dropRects[c.owner]});
 for(let owner=0;owner<2;owner++){const delta=after.life[owner]-before.life[owner];if(Number.isFinite(delta)&&delta)events.push({type:'life',owner,delta,rect:after.lifeRects[owner]});}
 return events;
}
const model={changes};
if(typeof module!=='undefined'&&module.exports)module.exports=model;
root.BuddyPresentation=model;
if(typeof document==='undefined'||typeof document.createElement!=='function'||typeof render!=='function')return;

const motion=window.matchMedia?.('(prefers-reduced-motion: reduce)'),animations=new Set(),timers=new Set();
let intent=null,suppress=false,queue=[],busy=false,layer=null,banner=null,bannerTimer=null;
const rect=el=>{const r=el?.getBoundingClientRect?.();return r?.width&&r?.height?{x:r.x,y:r.y,width:r.width,height:r.height}:null;};
const later=(fn,ms)=>{const id=setTimeout(()=>{timers.delete(id);fn();},ms);timers.add(id);return id;};
function snapshot(){
 if(!document.querySelector('.mat'))return null;
 const cards=[];document.querySelectorAll('.mat [data-card-uid],.hand [data-card-uid]').forEach(el=>{
  const node=el.closest('button'),owner=el.dataset.cardOwner==='1'?1:0,zone=el.closest('.hand')?'hand':el.closest('.monster-zone')?'field':el.closest('.item-zone')?'item':'other';
  cards.push({key:owner+':'+el.dataset.cardUid,owner,zone,name:el.alt.replace(/ original card$/,''),src:el.currentSrc||el.src,rest:!!node?.classList.contains('rested'),rect:rect(el),zoneRect:rect(node)});
 });
 const life=[0,1].map(owner=>Number(document.querySelector('[data-life-owner="'+owner+'"]')?.textContent));
 const lifeRects=[0,1].map(owner=>rect(document.querySelector('[data-life-owner="'+owner+'"]')));
 const drop=[0,1].map(owner=>Number(document.querySelector((owner?'.enemy-field':'.own-field')+' .drop-zone .pile-count')?.textContent||0));
 const dropRects=[0,1].map(owner=>rect(document.querySelector((owner?'.enemy-field':'.own-field')+' .drop-zone')));
 const message=document.querySelector('.response-attack')?.textContent||'',targets=cards.filter(c=>c.owner===0&&c.zone==='field'&&message.includes(c.name));
 const incomingTarget=targets.length===1?targets[0].zoneRect:/Target:\s*(you|fighter)\b/i.test(message)?rect(document.querySelector('.own-field .fighter-area')):null;
 return {cards,life,lifeRects,drop,dropRects,incomingTarget};
}
function host(){
 if(!layer){layer=document.createElement('div');layer.className='duel-feedback-layer';layer.setAttribute('aria-hidden','true');document.body.append(layer);}
 if(!banner){banner=document.createElement('div');banner.className='duel-confirmation';banner.setAttribute('role','status');banner.setAttribute('aria-live','polite');document.body.append(banner);}
}
function clear(){queue=[];busy=false;for(const id of timers)clearTimeout(id);timers.clear();for(const a of animations)a.cancel();animations.clear();layer?.replaceChildren();if(banner){banner.textContent='';banner.classList.remove('visible');}}
function animate(node,frames,duration,easing='cubic-bezier(.16,1,.3,1)'){
 if(!node.animate||motion?.matches){later(()=>node.remove(),400);return;}
 const a=node.animate(frames,{duration,easing,fill:'forwards'});animations.add(a);a.finished.then(()=>{animations.delete(a);node.remove();}).catch(()=>{animations.delete(a);node.remove();});
}
function ring(r,red=false){
 if(!r)return;const el=document.createElement('i');el.className='duel-impact'+(red?' is-attack':'');Object.assign(el.style,{left:r.x+'px',top:r.y+'px',width:r.width+'px',height:r.height+'px'});layer.append(el);
 animate(el,[{opacity:1,transform:'scale(.96)'},{opacity:0,transform:'scale(1.07)'}],360);
}
function announce(title,name){
 if(bannerTimer){clearTimeout(bannerTimer);timers.delete(bannerTimer);}
 const seam=document.querySelector('.table-seam')?.getBoundingClientRect();banner.style.top=Math.max(90,Math.min(innerHeight-210,(seam?.y||innerHeight*.38)-18))+'px';
 banner.replaceChildren();const strong=document.createElement('strong');strong.textContent=title;banner.append(strong);if(name){const span=document.createElement('span');span.textContent=name;banner.append(span);}banner.classList.add('visible');
 bannerTimer=later(()=>banner.classList.remove('visible'),850);
}
function show(event){
 host();
 if(event.type==='call'||event.type==='equip'){
  ring(event.card.zoneRect);announce(event.type==='call'?'Called':'Equipped',event.card.name);return;
 }
 if(event.type==='attack'){
  const target=event.target;if(!target)return;
  for(const card of event.actors){const start=card.zoneRect||card.rect;if(!start)continue;
   if(!motion?.matches){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.classList.add('duel-attack-path');svg.setAttribute('viewBox','0 0 '+innerWidth+' '+innerHeight);
    const line=document.createElementNS(svg.namespaceURI,'path');const sx=start.x+start.width/2,sy=start.y+start.height/2,tx=target.x+target.width/2,ty=target.y+target.height/2;
    line.setAttribute('d',`M ${sx} ${sy} Q ${(sx+tx)/2} ${(sy+ty)/2-30} ${tx} ${ty}`);line.setAttribute('pathLength','1');svg.append(line);layer.append(svg);
    animate(line,[{strokeDashoffset:1,opacity:0},{strokeDashoffset:0,opacity:1,offset:.7},{strokeDashoffset:0,opacity:0}],420,'ease-in-out');later(()=>svg.remove(),440);
   }
  }
  later(()=>ring(target,true),motion?.matches?0:190);announce(event.actors.length>1?'Link attack':'Attack declared',event.actors.map(c=>c.name).join(' + '));return;
 }
 if(event.type==='drop'){
  const {card,target}=event;if(!card.rect||!target)return;
  if(motion?.matches){ring(target);return;}
  const ghost=document.createElement('img');ghost.className='duel-departing-card';ghost.alt='';ghost.src=card.src;Object.assign(ghost.style,{left:card.rect.x+'px',top:card.rect.y+'px',width:card.rect.width+'px',height:card.rect.height+'px'});layer.append(ghost);
  const dx=target.x+target.width/2-card.rect.x-card.rect.width/2,dy=target.y+target.height/2-card.rect.y-card.rect.height/2;
  animate(ghost,[{opacity:.9,transform:'none'},{opacity:.6,transform:`translate(${dx*.5}px,${dy*.5-18}px) scale(.9)`,offset:.5},{opacity:0,transform:`translate(${dx}px,${dy}px) scale(.65)`}],256,'ease-in-out');
  later(()=>ring(target),220);return;
 }
 if(event.type==='life'&&event.rect){
  const el=document.createElement('span');el.className='duel-life-feedback'+(event.delta<0?' is-damage':'');el.textContent=(event.delta>0?'+':'')+event.delta+' life';Object.assign(el.style,{left:Math.max(8,event.rect.x-5)+'px',top:Math.max(8,event.rect.y-30)+'px'});layer.append(el);
  animate(el,[{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none',offset:.2},{opacity:0,transform:'translateY(-12px)'}],800);
 }
}
function drain(){if(busy||!queue.length)return;busy=true;const events=queue.shift();events.forEach((event,i)=>later(()=>show(event),motion?.matches?0:i*60));later(()=>{busy=false;drain();},Math.min(650,240+events.length*60));}
document.addEventListener('click',e=>{
 const b=e.target.closest?.('[data-action]');if(!b)return;
 suppress=['practice-undo','practice-reset','practice-start','rematch','back-lobby','exit-fight'].includes(b.dataset.action);intent=null;
 const actors=Array.from(document.querySelectorAll('.own-field .selected [data-card-uid]')).map(el=>'0:'+el.dataset.cardUid);
 if(!actors.length)return;
 if(b.dataset.action==='zone'&&b.dataset.owner==='1')intent={type:'attack',at:Date.now(),keys:actors,target:rect(b)};
 if(['target-fighter','attack-all'].includes(b.dataset.action))intent={type:'attack',at:Date.now(),keys:actors,target:rect(document.querySelector('.enemy-field '+(b.dataset.action==='attack-all'?'.multi-targeted':'.fighter-area')))};
},true);
const originalRender=render;
render=function(...args){const before=snapshot(),result=originalRender(...args),after=snapshot();if(suppress||!after){clear();intent=null;}else{if(intent&&Date.now()-intent.at>5000)intent=null;const events=changes(before,after,intent);if(events.some(e=>e.type==='attack'))intent=null;if(events.length){queue.push(events.slice(0,6));if(queue.length>4)queue.shift();drain();}}suppress=false;return result;};
const originalWelcome=welcome;
welcome=function(...args){clear();return originalWelcome(...args);};
document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
window.addEventListener?.('resize',clear);motion?.addEventListener?.('change',clear);
})(typeof window!=='undefined'?window:globalThis);
