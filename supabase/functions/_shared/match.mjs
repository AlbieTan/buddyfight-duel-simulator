import {Duel,C,DECKS,DeckRules} from './rules.mjs';
export {Duel,C,DECKS};
const clone=value=>JSON.parse(JSON.stringify(value));
const integer=(n,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const check=(test,message,status=400)=>{if(!test){const e=new Error(message);e.status=status;throw e;}};
export function cleanName(value){return String(value||'Fighter').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,24)||'Fighter';}
export function secureRandom(){const n=new Uint32Array(1);crypto.getRandomValues(n);return n[0]/4294967296;}
export function newRoom(user,id,name,deck='td01'){
 const definition=DeckRules.resolve(deck);return {id,host_id:user,guest_id:null,host_name:cleanName(name),guest_name:'Friend',host_deck:definition.custom?definition.base:deck,host_recipe:definition.custom?definition:null,guest_recipe:null,guest_deck:'td03',host_ready:false,guest_ready:false,status:'waiting',version:0,state:null,operations:[],created_at:new Date().toISOString()};
}
export function seatOf(room,user){if(room.host_id===user)return 0;if(room.guest_id===user)return 1;return -1;}
export function joinRoom(room,user,name){const next=clone(room);check(next.status==='waiting'||seatOf(next,user)>=0,'This room has already started.',409);if(seatOf(next,user)>=0)return next;check(!next.guest_id,'This room already has two players.',409);next.guest_id=user;next.guest_name=cleanName(name);next.guest_ready=false;return next;}
function flipKey(key,seat){return seat===1&&/^[01]:/.test(String(key))?(1-Number(key[0]))+String(key).slice(1):key;}
function mapOwners(value,seat){if(!value||typeof value!=='object')return value;const out=Array.isArray(value)?[]:{};for(const [key,v]of Object.entries(value)){if(['owner','targetOwner','defender','actor'].includes(key)&&[0,1].includes(v))out[key]=seat?v===0?1:0:v;else if(key==='key')out[key]=flipKey(v,seat);else out[key]=mapOwners(v,seat);}return out;}
export function applyCommand(room,user,command,random=secureRandom){
 const seat=seatOf(room,user);check(seat>=0,'You do not have a seat in this room.',403);check(command&&typeof command==='object','Invalid command.');check(typeof command.id==='string'&&/^[0-9a-f-]{36}$/i.test(command.id),'Invalid command ID.');if((room.operations||[]).includes(command.id))return {room:clone(room),duplicate:true};check(integer(command.version)&&command.version===room.version,'The match changed. Refreshing the latest position.',409);
 const next=clone(room),method=command.method,args=Array.isArray(command.args)?clone(command.args):[];check(args.length<=4,'Invalid command arguments.');
 if(method==='deck'){check(next.status==='waiting','Decks are locked once the duel starts.',409);const definition=DeckRules.resolve(args[0]);next[seat?'guest_deck':'host_deck']=definition.custom?definition.base:args[0];next[seat?'guest_recipe':'host_recipe']=definition.custom?definition:null;next[seat?'guest_ready':'host_ready']=false;
 }else if(method==='ready'){check(next.status==='waiting','The duel has already started.',409);check(typeof args[0]==='boolean','Invalid ready state.');next[seat?'guest_ready':'host_ready']=args[0];if(next.host_ready&&next.guest_ready&&next.guest_id){const g=new Duel({decks:[next.host_recipe||next.host_deck,next.guest_recipe||next.guest_deck],first:random()<.5?0:1,random,strictPriority:true});g.strictPriority=true;g.p(0).name=next.host_name;g.p(1).name=next.guest_name;next.state=g.toJSON();next.status='playing';}
 }else if(method==='rematch'){check(next.status==='finished','Finish the duel before requesting a rematch.');next.status='waiting';next.state=null;next.host_ready=false;next.guest_ready=false;
 }else if(method==='resign'){check(next.status==='playing','There is no active duel.');const g=Duel.restore(next.state);g.winner=1-seat;g.pending=null;g.queue=[];g.say(g.p(seat).name+' conceded.');next.state=g.toJSON();next.status='finished';
 }else{
 check(next.status==='playing'&&next.state,'The duel has not started.',409);const g=Duel.restore(next.state);g.random=random;g.strictPriority=true;check((g.pending?.owner??g.active)===seat,'Wait for your turn or response window.',403);
 const uid=n=>check(integer(n,1),'Choose a valid card.');const slot=n=>check(integer(n,0,2),'Choose a monster area.');
 switch(method){
 case 'charge':if(args[0]!==null)uid(args[0]);g.charge(args[0]);break;
 case 'advance':g.advance();break;
 case 'passPriority':g.passPriority();break;
 case 'call':uid(args[0]);slot(args[1]);check(args[2]===undefined||typeof args[2]==='boolean','Invalid buddy call.');g.call(args[0],args[1],!!args[2]);break;
 case 'dropExcess':slot(args[0]);g.dropExcess(args[0]);break;
 case 'spellMany':{check(Array.isArray(args[0])&&args[0].length>=1&&args[0].length<=50,'Choose a valid group of spells.');const selections=args[0].map(s=>{check(s&&typeof s==='object'&&!Array.isArray(s),'Invalid spell selection.');uid(s.uid);check(typeof s.choice==='string'&&s.choice.length<=120,'Choose a spell target.');return {uid:s.uid,choice:flipKey(s.choice,seat)};});g.spellMany(selections,{owner:seat});break;}
 case 'spell':case 'impact':{uid(args[0]);const option=args[1]||{};check(typeof option==='object'&&!Array.isArray(option),'Invalid effect choice.');const choice=option.choice;check(choice===undefined||typeof choice==='string'&&choice.length<=120,'Invalid effect choice.');g[method](args[0],{owner:seat,choice:flipKey(choice,seat)});break;}
 case 'attack':check(Array.isArray(args[0])&&args[0].length>=1&&args[0].length<=5&&args[0].every(n=>integer(n,0,55)),'Choose valid attackers.');check(args[1]==='fighter'||integer(args[1],0,2),'Choose a valid attack target.');g.attack(args[0],args[1]);break;
 case 'resolveAttack':g.resolveAttack();break;
 case 'soulguard':check(typeof args[0]==='boolean','Choose whether to use Soulguard.');g.soulguard(args[0]);break;
 case 'evolve':slot(args[0]);check(C[args[1]],'Choose an available evolution.');g.evolve(args[0],args[1]);break;
 case 'raid':slot(args[0]);slot(args[1]);g.raid(args[0],args[1]);break;
 case 'ability':check(integer(args[0],0,100000),'Choose a field card.');check(/^exp(?:\d+|Secret|Soul|Ride|BuddyRide|CounterCall|SoulAct\d+:\d+)$/.test(args[1])||['gunrod','bypass','absorb','fullfire','shadowflash','volcanic','stradivarius','nightWild','danceroom','dragonSeal','auraBoost','infernoShoot','surpriseAttack','buntline','kanonenvogel','fireWand'].includes(args[1]),'Unknown monster ability.');g.ability(args[0],args[1],flipKey(args[2],seat));break;
 case 'choose':check(typeof args[0]==='string'&&args[0].length<=40,'Choose an available option.');g.choose(flipKey(args[0],seat));break;
 case 'decline':g.decline();break;
 case 'secret':uid(args[0]);g.secret(args[0]);break;
 default:check(false,'Unknown game action.');
 }
 next.state=g.toJSON();if(g.winner!==null)next.status='finished';
 }
 next.version=room.version+1;next.operations=[...(room.operations||[]),command.id].slice(-64);return {room:next,duplicate:false};
}
const hidden=()=>({id:null,uid:null,rest:false,souls:[],hidden:true});
function publicDeck(d){return {id:d.id,name:d.name,world:d.world,flag:d.flag,buddy:d.buddy,custom:!!d.custom,code:d.custom?'Saved':d.code};}
export function projectRoom(room,user){
 const seat=seatOf(room,user);check(seat>=0,'You do not have access to this room.',403);const result={id:room.id,version:room.version,status:room.status,seat,host:seat===0,players:[{name:room.host_name,deck:room.host_deck,selection:room.host_recipe?.id||room.host_deck,deckInfo:publicDeck(room.host_recipe||DECKS[room.host_deck]),ready:room.host_ready,joined:true},{name:room.guest_name,deck:room.guest_deck,selection:room.guest_recipe?.id||room.guest_deck,deckInfo:publicDeck(room.guest_recipe||DECKS[room.guest_deck]),ready:room.guest_ready,joined:!!room.guest_id}].map((_,i,a)=>a[seat?1-i:i]),game:null,choices:{spells:{},evolutions:{},abilities:[]}};
 if(!room.state)return result;const g=Duel.restore(room.state),state=clone(room.state),own=g.p(seat),opponent=1-seat;
 state.players=[state.players[seat],state.players[opponent]];for(let i=0;i<2;i++){const p=state.players[i];if(i===1&&p.deckDefinition)p.deckDefinition=publicDeck(p.deckDefinition);p.deck=p.deck.map(hidden);p.gauge=p.gauge.map(hidden);if(i===1)p.hand=p.hand.map(hidden);p.field=p.field.map((c,slot)=>{if(!c)return null;const original=g.p(i===0?seat:opponent).field[slot],card={...c,publicStats:g.stats(original,i===0?seat:opponent,slot),publicSoulguard:g.hasSoulguard(original),souls:i===1?c.souls.map(hidden):c.souls};if(i===1)delete card.originalId;return card;});if(p.item){const original=g.p(i===0?seat:opponent).item;p.item.publicStats=g.stats(original,i===0?seat:opponent,3);p.item.publicSoulguard=g.hasSoulguard(original);if(i===1)p.item.souls=p.item.souls.map(hidden);}for(const [index,set]of (p.sets||[]).entries())if(C[set.id]?.type==='Item'){const original=g.p(i===0?seat:opponent).sets[index];set.publicStats=g.stats(original,i===0?seat:opponent,4+index);set.publicSoulguard=g.hasSoulguard(original);}if(i===1)for(const set of p.sets||[]){set.souls=set.souls.map(hidden);delete set.searchChoice;}}
 state.active=seat?1-state.active:state.active;state.first=seat?1-state.first:state.first;if(state.winner!==null&&state.winner!==-1)state.winner=seat?1-state.winner:state.winner;state.pending=mapOwners(state.pending,seat);if(state.pending?.owner===1&&state.pending.options)state.pending.options=[];if(state.pending){delete state.pending.legacyAbility;delete state.pending.ability;delete state.pending.call;delete state.pending.cast;delete state.pending.batch;delete state.pending.batchWindow;delete state.pending.batchAction;delete state.pending.firstChoice;delete state.pending.leaveOperation;delete state.pending.previous;delete state.pending.damageContext;delete state.pending.costState;delete state.pending.callState;delete state.pending.specialContext;delete state.pending.ruleContext;delete state.pending.ruleAction;delete state.pending.revealedUids;delete state.pending.picked;delete state.pending.topUid;delete state.pending.expansionAttack;}state.queue=[];delete state.hundredDestructionCosts;delete state.zeroLifeFrame;delete state.hundredFortFrame;delete state.hundredBatchFrame;delete state.hundredProtectedAttack;delete state.hundredTurnOwner;delete state.autoFrame;delete state.autoStandby;delete state.nextAutomaticId;delete state.counterExchange;delete state.declaredEffect;delete state.nextUid;state.online=true;
 // Only legal, owner-visible choices are projected. Neither deck order is transmitted.
 for(const c of own.hand){const legal=g.canSpell(c.uid,seat);result.choices.spells[c.uid]={legal,options:legal?mapOwners(g.spellOptions(c.uid,seat),seat).sort((a,b)=>String(a.key).localeCompare(String(b.key))):[]};}
 own.field.forEach((c,slot)=>{if(c&&C[c.id].effect==='jack')result.choices.evolutions[slot]=[...new Set(own.deck.filter(x=>C[x.id].name.includes('Jackknife')).map(x=>x.id))].sort();});
 result.choices.abilities=mapOwners(g.boosterAbilities?.(seat)||[],seat);for(const p of state.players)for(const set of p.sets||[])if(['dragonSeal','ark'].includes(C[set.id].effect))set.souls=set.souls.map(hidden);result.game=state;return result;
}
