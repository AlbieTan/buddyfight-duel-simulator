// Conservative clause compiler. A card is enabled only when its complete cost
// and every printed clause have a supported mapping. Unmatched text is retained.
const numbers={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10};
export const normalize=text=>text.normalize('NFKC').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[«]/g,'《').replace(/[»]/g,'》').replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten)\b(?= (?:cards?|monsters?|gauge|life|or|different))/gi,n=>numbers[n.toLowerCase()]).replace(/\r/g,'');
const add=(rule,key,action)=>(rule[key]??=[]).push(action);
const statText=s=>{const stats={};for(const m of s.matchAll(/(power|defense|critical)\s*\+\s*(\d+)/g))stats[m[1]]=+m[2];return stats;};
const filterText=s=>{const filter={};let m;if((m=s.match(/《([^》]+)》/)))filter.attr=m[1];if((m=s.match(/"([^"]+)" in (?:its|their|the) card name/)))filter.namePart=m[1];if((m=s.match(/size (\d+) or less/)))filter.maxSize=+m[1];else if((m=s.match(/size (\d+)/)))filter.size=+m[1];if(/monsters?/.test(s))filter.type='Monster';else if(/items?/.test(s))filter.type='Item';else if(/spells?/.test(s))filter.type='Spell';return filter;};
function costRule(text,rule,type){
 const m=text.match(/\[(Call|Cast|Equip) Cost\]\s*\[([^\]]*)\]/);if(!m)return {text,valid:!text.includes(' Cost]')};
 let cost=m[2].replace(/Pay \d+ (?:gauge|life)/gi,'').replace(/Put the top (?:\d+ cards?|card) (?:of|from) your deck into this (?:card|monster)'s soul/gi,'').replace(/^[ &]+|[ &]+$/g,'').trim();
 if(cost){let v,req;
  if((v=cost.match(/^Put (a|an|\d+|one or more|1 or more|up to \d+) (.+?) from your (drop zone|hand|field) into this card's soul$/i))){const amount=v[1],count=+amount.match(/\d+/)?.[0]||1;req={zone:v[3]==='drop zone'?'drop':v[3],filter:filterText(v[2]),min:/up to/.test(amount)?0:count,max:/or more/.test(amount)?3:count,dest:'soul'};}
  else if((v=cost.match(/^Put (a|an|\d+) (.+?) from your field into (?:your|the) drop zone$/i)))req={zone:'field',filter:filterText(v[2]),min:+v[1]||1,max:+v[1]||1,dest:'drop',anyField:!v[2].includes('monster')};
  else if((v=cost.match(/^Discard (?:a|1) card from your hand$/i)))req={zone:'hand',filter:{},min:1,max:1,dest:'drop'};
  if(!req)return {text,valid:false};
  rule[m[1]==='Call'?'callCosts':'castCosts']=[req];
 }
 return {text:text.replace(m[0],''),valid:true};
}
export function compileHundred(text,type,name){
 let body=normalize(text),rule={},m;
 if(/\{\{/.test(body))return null;
 const cost=costRule(body,rule,type);if(!cost.valid)return null;body=cost.text;
 // Reminders explain already-recognized keywords; they do not grant those
 // keywords to a card that only grants them to a host or another monster.
 body=body.replace(/\([^)]*\)/g,'');
 const equip=body.match(/\[(Transform|Ride)\]\s*\[Pay (\d+) gauge\]/);if(equip){rule[equip[1].toLowerCase()]=+equip[2];body=body.replace(equip[0],'');}
 const clauses=body.split(/■|\n/).map(s=>s.trim()).filter(Boolean);
 for(let line of clauses){
  line=line.replace(/[!.]+$/,'').trim();
  if(/^\s*(?:\[(?:Move|Double Attack|Triple Attack|Penetrate|Soulguard|Counterattack|Omni Lord|Lifelink \d+)\]\s*)+$/.test(line)){const life=line.match(/\[Lifelink (\d+)\]/);if(life)rule.lifelink=+life[1];continue;}
  if(line==='[Set]'){rule.spell??=[];continue;}
  if((m=line.match(/^You may only (?:cast|\[Set\]|set) (?:1 |one )?"[^"]+" (?:on your field|once per turn)$/i))){if(/once per turn$/.test(line))rule.once=true;else rule.unique=true;continue;}
  if((m=line.match(/^You may only cast this card if you have (\d+) life or less$/))){rule.condition={...rule.condition,maxLife:+m[1]};continue;}
  if(/^You may only cast this card during your opponent's turn$/.test(line)){rule.opponentTurn=true;continue;}
  if(/^You may only cast this card if you are being attacked$/.test(line)){rule.incoming=true;continue;}
  if(/^This card cannot be called to the center$/.test(line)){rule.noCenter=true;continue;}
  if(/^This card can attack even if (?:there is|you have) a monster in your center$/.test(line)){rule.attackThroughCenter=true;continue;}
  if((m=line.match(/^"Shadow Dive" This card can attack your opponent even if there is a monster in your opponent's center$/))){rule.legacy='shadowDive';continue;}
  if((m=line.match(/^When this card enters the field, destroy (?:a|1) (.+?) on your opponent's field$/))){add(rule,'entry',{op:'selectDestroy',side:'enemy',...(m[1]==='card'?{types:['Monster','Item','Spell']}:filterText(m[1]))});continue;}
  if(/^When this card enters the field, destroy all monsters on your opponent's field$/.test(line)){add(rule,'entry',{op:'destroyAll',side:'enemy',type:'Monster'});continue;}
  if((m=line.match(/^When this card enters the field, you gain (\d+) life$/))){add(rule,'entry',{op:'life',n:+m[1]});continue;}
  if(/^When this card enters the field, put a card from your opponent's gauge into his or her drop zone, and put the top card of your deck into your gauge$/.test(line)){add(rule,'entry',{op:'dropEnemyGauge'});add(rule,'entry',{op:'gauge'});continue;}
  if((m=line.match(/^When (?:an attack by )?this card attacks and destroys your opponent's monster, (.+)$/))||(m=line.match(/^When an attack by this card destroys your opponent's monster, (.+)$/))){
   const end=m[1];if(/^put the top card of your deck into your gauge$/.test(end)){add(rule,'destroyByAttack',{op:'gauge'});continue;}if(/^draw a card$/.test(end)){add(rule,'destroyByAttack',{op:'draw'});continue;}if(/^for this turn, this card gets \[Double Attack\]$/.test(end)){add(rule,'destroyByAttack',{op:'buff',self:true,double:true});continue;}
  }
  if((m=line.match(/^"Spectral Strike" When an attack by this card destroys your opponent's monster, deal (\d+) damage to your opponent$/))){add(rule,'destroyByAttack',{op:'damage',n:+m[1],spectral:true});continue;}
  if(/^At the end of the battle of this card, destroy this card$/.test(line)){add(rule,'battleEnd',{op:'destroySelf'});continue;}
  if((m=line.match(/^When this card deals damage to your opponent, you may destroy (?:a|1) (monster or item|monster|item|spell) on your opponent's field$/))){add(rule,'damageToOpponent',{op:'selectDestroy',side:'enemy',types:m[1].split(' or ').map(s=>s[0].toUpperCase()+s.slice(1)),optional:true});continue;}
  if((m=line.match(/^Items on your field with "([^"]+)" in (?:its|their) card name get critical\s*\+(\d+)$/))){rule.aura={type:'Item',namePart:m[1],critical:+m[2]};continue;}
  if((m=line.match(/^If you have (?:a card|an item) equipped with "([^"]+)" in its card name, this card gets \[(Move|Penetrate)\]$/))){rule[m[2]==='Move'?'hundredMoveItemName':'hundredPenetrateItemName']=m[1];continue;}
  if((m=line.match(/^If you have another (?:card|monster) (?:on your field )?with "([^"]+)" in its card name(?: on (?:your|the) field)?, this card gets \[(Move|Penetrate)\]$/))){if(m[2]==='Move')rule.moveIfOtherName=m[1];else rule.hundredPenetrateOtherName=m[1];continue;}
  let once=false;line=line.replace(/\.?\s*You may only (?:cast "[^"]+"|use this ability) once per turn[.!]*$/i,()=>{once=true;return '';}).trim().replace(/[!.]+$/,'');
  let actions=null;
  if((m=line.match(/^(?:\[Counter\]\s*)?(?:You gain|Gain) (\d+) life$/)))actions=[{op:'life',n:+m[1]}];
  else if((m=line.match(/^(?:\[Counter\]\s*)?Draw (\d+) cards$/)))actions=[{op:'draw',n:+m[1]}];
  else if((m=line.match(/^Put (?:the top (\d+) cards|(\d+) cards from the top) of your deck into your gauge$/)))actions=[{op:'gauge',n:+(m[1]||m[2])}];
  else if(/^Put the top card of your deck into your gauge, and you gain 1 life$/.test(line))actions=[{op:'gauge'},{op:'life'}];
  else if((m=line.match(/^(?:\[Counter\]\s*)?Destroy (?:a|1) (.+?) on your opponent's field$/))){actions=[{op:'destroy'}];rule.target={zone:'field',side:'enemy',...filterText(m[1])};}
  else if((m=line.match(/^Search your deck for (?:a|1) (.+?), put it into your hand, and shuffle your deck$/)))actions=[{op:'select',zone:'deck',filter:filterText(m[1]),dest:'hand',optional:true}];
  else if(/^\[Counter\]\s*Nullify the attack$/.test(line)){actions=[];rule.cancelAttack=true;rule.incoming=true;}
  else if((m=line.match(/^Deal (\d+) damage to your opponent$/)))actions=[{op:'damage',n:+m[1]}];
  if(actions&&['Spell','Impact'].includes(type)){if(once)rule.once=true;for(const a of actions)add(rule,type==='Impact'?'impact':'spell',a);if(!actions.length)rule[type==='Impact'?'impact':'spell']??=[];continue;}
  if((m=line.match(/^(?:【Act】|\[Act\]|〖Act〗)\s*Pay (\d+) gauge\. If you do, destroy (?:a|1) (monster|card|item|spell) on your opponent's field$/))){add(rule,'acts',{label:'Pay gauge · destroy',cost:{gauge:+m[1]},once,actions:[{op:'destroy'}],target:{zone:'field',side:'enemy',...(m[2]==='card'?{}:filterText(m[2]))}});continue;}
  return null;
 }
 return rule;
}
