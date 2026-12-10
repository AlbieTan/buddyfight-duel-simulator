/* Guided, local-only testing. Normal saved fights and online rooms are untouched. */
'use strict';
let practice=null;
const practiceDefinition=()=>BuddyPractice.scenarios.find(s=>s.id===practice?.id);
const beforePracticeSave=save,beforePracticeStart=start,beforePracticeResume=resume,beforePracticeAI=scheduleAI,beforePracticeRun=run,beforePracticeWelcome=welcome,beforePracticeActionbar=actionbar;
save=function(){if(!practice)return beforePracticeSave();};
start=function(...args){practice=null;return beforePracticeStart(...args);};
resume=function(...args){practice=null;return beforePracticeResume(...args);};
scheduleAI=function(){if(practice){clearTimeout(timer);return;}return beforePracticeAI();};
run=function(fn){
 if(!practice||isOnline())return beforePracticeRun(fn);
 const previous=JSON.stringify(game.toJSON()),session=practice;
 const result=beforePracticeRun(fn);
 if(practice===session&&JSON.stringify(game.toJSON())!==previous){session.history.push(previous);if(session.history.length>40)session.history.shift();render();}
 return result;
};
welcome=function(){
 if(!game)practice=null;
 beforePracticeWelcome();

};
function practiceHome(id='move'){
 if(isOnline())return toast('Leave the online duel before starting offline practice.');
 history.replaceState(null,'',location.pathname+location.search+'#practice');clearTimeout(timer);practice=null;game=null;hideCardPeek();dialog.close();
 document.body?.classList?.remove('in-duel');document.body?.classList?.remove('in-builder');
 const s=BuddyPractice.scenarios.find(s=>s.id===id)||BuddyPractice.scenarios[0];
 app.innerHTML=`<section class="practice-home"><div class="practice-heading"><div><h1>Try a card effect</h1><p>Ready-made situations. No waiting for the right draw.</p></div><button data-action="practice-exit">Back to duels</button></div><label for="practice-scenario">Choose a scenario</label><select id="practice-scenario">${BuddyPractice.scenarios.map(x=>`<option value="${x.id}" ${x.id===s.id?'selected':''}>${esc(x.title)}</option>`).join('')}</select><div class="practice-preview">${img(s.card,'practice-card')}<div><h2>${esc(s.title)}</h2><p>${esc(s.summary)}</p><ol>${s.steps.map(step=>`<li>${esc(step)}</li>`).join('')}</ol><h3>What should happen</h3><p>${esc(s.expected)}</p><button class="primary" data-action="practice-start" data-id="${s.id}">Start scenario</button></div></div><p class="practice-note">Offline practice uses the same game rules. The opponent waits for you; use Resolve opponent when needed. Undo and Restart are always available. Your saved duel and decks stay unchanged.</p></section>`;
 fallbackImages();
}
function practiceStart(id){
 if(isOnline())return toast('Practice is available offline only.');
 try{const prepared=BuddyPractice.create(id);clearTimeout(timer);network?.disconnect();onlineScreen=false;practice={id,history:[]};game=prepared;practiceClearSelection();dialog.close();render();}
 catch(e){toast(e.message);}
}
function practiceClearSelection(){selected=null;chosen=[];placing=false;raidSlot=null;hideCardPeek();}
function practiceUndo(){
 if(!practice||isOnline()||!practice.history.length)return;
 game=Duel.restore(JSON.parse(practice.history.pop()));practiceClearSelection();dialog.close();render();
}
function practiceStep(){
 if(!practice||isOnline())return;
 const s=practiceDefinition();
 if(s.test?.(game))return run(()=>{game.active=1;game.turn=4;game.phase='attack';game.attacks=0;game.say('Practice opponent sends the prepared attack.');game.attack([0],s.fighterTarget?'fighter':0);});
 if((game.pending?.owner??game.active)===1)return run(()=>aiStep());
}
function practiceSteps(){const s=practiceDefinition();if(!s)return;modal(`<h2>${esc(s.title)}</h2><ol class="practice-steps">${s.steps.map(x=>`<li>${esc(x)}</li>`).join('')}</ol><h3>What should happen</h3><p>${esc(s.expected)}</p><button data-action="dismiss">Back to practice</button>`);}
actionbar=function(){
 let html=beforePracticeActionbar();if(!practice)return html;
 html=html.replace(/Computer is (?:thinking|responding)…/g,'Opponent paused — use Resolve opponent.');
 const s=practiceDefinition(),complete=!!s.complete(game),opponent=(game.pending?.owner??game.active)===1;
 return `<div class="practice-toolbar" role="region" aria-label="Practice controls"><div class="practice-goal"><strong>${complete?'Scenario complete':esc(s.title)}</strong><span>${complete?'Expected result reached. Undo to compare, or try another scenario.':esc(s.summary)}</span></div><div class="practice-actions">${s.test?.(game)?'<button class="primary" data-action="practice-step">Send test attack</button>':opponent&&game.winner===null?'<button class="primary" data-action="practice-step">Resolve opponent</button>':''}<button data-action="practice-steps">Steps</button><button data-action="practice-undo" ${practice.history.length?'':'disabled'}>Undo</button><button data-action="practice-reset">Restart</button><button data-action="practice-home">Scenarios</button></div></div>${html}`;
};
document.addEventListener('change',e=>{if(e.target.id==='practice-scenario'){practiceHome(e.target.value);document.querySelector('#practice-scenario')?.focus?.();}});
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-action]');if(!b)return;switch(b.dataset.action){case 'practice-home':return practiceHome(practice?.id);case 'practice-start':return practiceStart(b.dataset.id);case 'practice-exit':practice=null;game=null;history.replaceState(null,'',location.pathname+location.search);return welcome();case 'practice-reset':if(practice&&!isOnline())return practiceStart(practice.id);break;case 'practice-undo':return practiceUndo();case 'practice-step':return practiceStep();case 'practice-steps':return practiceSteps();}});
document.addEventListener('click',e=>{if(practice&&e.target.closest?.('[data-action="rematch"]')){e.preventDefault();e.stopImmediatePropagation();practiceStart(practice.id);}},true);
if(!game&&!onlineScreen){if(location.hash==='#practice')practiceHome();else welcome();}
window.addEventListener?.('hashchange',()=>{if(location.hash==='#practice'&&!isOnline())practiceHome();});
