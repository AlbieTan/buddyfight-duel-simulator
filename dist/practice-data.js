/* Offline fixtures use the production rules and legal 50-card recipes. */
(function(root){
'use strict';
const node=typeof module!=='undefined';
const {C}=node?require('./cards.js'):root.BuddyCards;
const Rules=node?require('./deck-rules.js'):root.BuddyDecks;
const {Duel}=node?require('./hundred-engine.js'):root.BuddyDuel;
const material=Rules.catalogue.find(c=>c.world==='Katana World'&&c.type==='Spell').id;
const deep=Rules.catalogue.find(c=>c.world==='Darkness Dragon World'&&c.attribute?.includes('Deep')).id;
const wizards=Rules.catalogue.filter(c=>c.world==='Magic World'&&c.type==='Monster'&&c.attribute?.includes('Wizard')).slice(0,6).map(c=>c.id);
const definitions=[
 {id:'move',title:'Move, one monster at a time',card:'td050008',world:'Katana World',own:['td050008','td050008'],enemy:[],
  summary:'Two identical monsters, two separate choices.',
  steps:['Go to Attack.','Move the first Hayate to Center, or keep its position.','Resolve the second Hayate’s Move separately.'],
  expected:'Each physical monster gets its own Move choice. The prompt identifies its area and progress.',
  setup(g,h){h.field(0,'td050008',0);h.field(0,'td050008',2);},
  complete:g=>g.phase==='attack'&&!g.pending},
 {id:'buddy-soul',title:'Grant your buddy Soulguard',card:'bt020044',world:'Dragon World',own:['cp010004','bt020044'],enemy:['td010001'],
  summary:'Put Ultimate Buddy! into soul, then test its protection.',
  steps:['Select Ultimate Buddy! and cast it on your buddy.','Choose Send test attack.','Resolve the attack and use Soulguard to keep your buddy.'],
  expected:'Your buddy gains 5000 power. Discarding Ultimate Buddy! for Soulguard keeps the monster and removes that bonus.',
  setup(g,h){h.field(0,'cp010004',0);h.hand(0,'bt020044');h.field(1,'td010001',0);},
  test:g=>g.active===0&&!g.pending&&g.p(0).field[0]?.souls.some(c=>C[c.id].name==='Ultimate Buddy!'),
  complete:g=>!g.pending&&g.p(0).field[0]&&g.p(0).drop.some(c=>C[c.id].name==='Ultimate Buddy!')},
 {id:'multi-attack',title:'One attack, three targets',card:'bt030005',world:'Katana World',own:['bt030005'],enemy:['bt020030','bt020030','bt020030'],enemyWorld:'Danger World',
  summary:'Try Wanderer’s multi-target attack and Remote Punishment.',
  steps:['Select Wanderer, the Gold.','Choose Attack all 3 monsters.','Use Resolve opponent as needed to finish each response window.'],
  expected:'All three opposing monsters are attacked. Destroying all three deals 3 effect damage to the opponent.',
  setup(g,h){h.field(0,'bt030005',0);for(let i=0;i<3;i++)h.field(1,'bt020030',i);g.phase='attack';},
  complete:g=>!g.pending&&g.p(1).field.every(c=>!c)&&g.p(1).life===7},
 {id:'successor',title:'Duel Sieger’s successor',card:'eb010012',world:'Ancient World',own:['bt020105','eb010012'],enemy:[],
  summary:'A destruction has just happened. Respond with Spartand.',
  steps:['Choose Duel Sieger “Spartand” in the pending effect.','Check your life, gauge and Spartand’s soul.'],
  expected:'Pay 3 gauge, cancel the old Duel Sieger’s Lifelink, and call Spartand with the old monster in its soul. Life stays at 10.',
  setup(g,h){h.field(0,'bt020105',0);h.hand(0,'eb010012');},
  trigger:g=>g.destroy(0,0),
  complete:g=>!g.pending&&C[g.p(0).field[0]?.id]?.name==='Duel Sieger "Spartand"'&&g.p(0).life===10},
 {id:'shikigami',title:'Create a face-down Shikigami',card:'bt020035',world:'Katana World',own:['bt020035',material],enemy:[],
  summary:'Turn a real hand card into Seimei’s face-down monster.',
  steps:['Open Field abilities and choose Seimei’s Electron Deity.','Choose the prepared hand card, then an empty area.','Inspect the face-down monster’s public stats.'],
  expected:'The Shikigami is size 1, with 6000 power, 6000 defense and 2 critical. Its original card remains hidden.',
  setup(g,h){h.field(0,'bt020035',0);h.hand(0,material);},
  complete:g=>!g.pending&&g.p(0).field.some(c=>c?.id==='seimei-shikigami')},
 {id:'secret-sword',title:'Counter with Star Crusher',card:'bt020008',world:'Katana World',own:['td050017','bt020008'],enemy:['bt020047'],
  summary:'Your opponent has cast a spell. Your Secret Sword is ready.',
  steps:['In the response panel, choose the Star Crusher ability.','Select Star Crusher from the formation’s soul if prompted.'],
  expected:'Star Crusher spends 3 gauge, nullifies the held spell and deals 3 damage to the opponent.',
  setup(g,h){const formation=h.take(0,'td050017');formation.souls.push(h.take(0,'bt020008'));g.p(0).sets.push(formation);h.hand(1,'bt020047');g.active=1;},
  trigger:g=>g.spell(g.p(1).hand[0].uid,{owner:1}),
  complete:g=>!g.pending&&g.p(1).life===7&&g.p(1).nextReduction!==2},
 {id:'ride',title:'Transform into Captain Answer',card:'pp010058',world:'Hero World',own:['pp010058'],enemy:['td010007'],
  summary:'Equip a Hero monster, then test its defense.',
  steps:['Open Field abilities and choose Transform into Captain Answer.','Choose Send test attack.','Resolve the incoming attack.'],
  expected:'Transform costs 2 gauge. The weaker attack fails against Captain Answer’s defense, so you keep 10 life.',
  setup(g,h){h.hand(0,'pp010058');h.field(1,'td010007',0);},
  test:g=>g.active===0&&!g.pending&&g.p(0).item?.ridden,
  fighterTarget:true,
  complete:g=>g.active===1&&g.attacks>0&&!g.pending&&g.p(0).item?.ridden&&g.p(0).life===10},
 {id:'death-tallica',title:'Death Tallica’s protection',card:'bt050008',world:'Darkness Dragon World',own:['bt050008',deep,deep,deep],enemy:['td010001'],
  summary:'An incoming attack meets three prepared souls.',
  steps:['Use Death Tallica’s option to return three souls to the bottom of your deck.','Choose each soul and resolve any remaining responses.'],
  expected:'The attack is nullified. Death Tallica stays, its three souls return to your deck, and no Soulguard is involved.',
  setup(g,h){const c=h.field(0,'bt050008',0);for(let i=0;i<3;i++)c.souls.push(h.take(0,deep));h.field(1,'td010001',0);g.active=1;g.phase='attack';},
  trigger:g=>g.attack([0],0),
  complete:g=>!g.pending&&g.attacks>0&&g.p(0).field[0]?.souls.length===0&&g.p(0).life===10},
 {id:'dullahan-late-call',title:'Dullahan: call after the spell',card:'bt040034',world:'Legend World',own:['bt040034','bt040025'],enemy:[],
  summary:'Cast Decree before calling your Wydar Sarkal monster.',
  steps:['Cast Decree of Dullahan at the prepared 6 life.','Call Colossal Sea Monster, Cetus to Left.','Go to Attack, select Cetus, and Attack fighter. Resolve opponent until the battle finishes.'],
  expected:'Cetus stands again after its first battle. The spell also grants Double Attack to matching monsters called later this turn.',
  setup(g,h){h.hand(0,'bt040034');h.hand(0,'bt040025');g.p(0).life=6;},
  complete:g=>!g.pending&&g.p(0).field[0]?.attackCount===1&&!g.p(0).field[0].rest},
 {id:'fimbulwinter-last-soul',title:'Fimbulwinter: remove the last soul',card:'bt040059',world:'Darkness Dragon World',own:['bt050120'],enemy:['bt040059','bt040025'],enemyWorld:'Legend World',
  summary:'Zanzara can remove a set spell’s final soul.',
  steps:['Call Thirsting Creature, Zanzara to Left.','Choose the soul of Great Spell, Fimbulwinter in the entry effect.'],
  expected:'Fimbulwinter loses its last soul and its controller immediately draws one card, even though this is not their turn-start effect.',
  setup(g,h){h.hand(0,'bt050120');const set=h.take(1,'bt040059');set.souls.push(h.take(1,'bt040025'));g.p(1).sets.push(set);},
  complete:g=>!g.pending&&g.p(1).sets[0]?.souls.length===0&&g.p(1).hand.length===1},
 {id:'ragnarok-survivor',title:'Ragnarok: a protected survivor',card:'bt040032',world:'Legend World',own:['bt040032','bt040059'],enemy:['bt010021','td010007','bt030027'],
  summary:'Dragon Barrier has already protected the opposing Drum.',
  steps:['Cast Great Spell, Ragnarok.','Inspect the surviving Drum Bunker Dragon after the spell finishes.'],
  expected:'Pay 3 gauge and 2 life. Drum survives because of Dragon Barrier, keeps its soul, and regains Soulguard immediately after Ragnarok finishes.',
  setup(g,h){h.hand(0,'bt040032');g.p(0).sets.push(h.take(0,'bt040059'));const drum=h.field(1,'bt010021',0);drum.souls.push(h.take(1,'td010007'));g.p(1).drop.push(h.take(1,'bt030027'));g.p(1).protectLarge=true;},
  complete:g=>!g.pending&&g.p(0).drop.some(c=>c.id==='bt040032')&&!!g.p(1).field[0]&&!g.p(1).field[0].abilitiesNullified&&g.hasSoulguard(g.p(1).field[0])},
 {id:'ragnarok-lifelink',title:'Ragnarok: no Soulguard or Lifelink',card:'bt040032',world:'Legend World',own:['bt040032','bt040059'],enemy:['bt020105','eb010024'],enemyWorld:'Ancient World',
  summary:'Duel Sieger has a soul, but Ragnarok blanks its abilities first.',
  steps:['Cast Great Spell, Ragnarok.','Resolve opponent if a response is offered, then check the empty field and opposing life.'],
  expected:'Duel Sieger cannot use Soulguard. It and its soul go to the drop zone, and its nullified Lifelink deals no damage. Opposing life stays 10.',
  setup(g,h){h.hand(0,'bt040032');g.p(0).sets.push(h.take(0,'bt040059'));const c=h.field(1,'bt020105',0);c.souls.push(h.take(1,'eb010024'));},
  complete:g=>!g.pending&&!g.p(1).field.some(Boolean)&&g.p(1).life===10&&g.p(1).drop.some(c=>C[c.id].name==='Martial Arts Dragon Emperor, Duel Sieger')},
 {id:'prydwen-counter-equip',title:'Prydwen: equip during damage',card:'bt040037',world:'Legend World',own:['bt040037'],enemy:['td010007'],
  summary:'Equip from hand while a direct attack is dealing damage.',
  steps:['In the damage response, choose Divine Protection, Prydwen from your hand.','Open the offered Prydwen protection ability and pay 2 gauge.','Resolve the remaining attack responses.'],
  expected:'The item equips during the damage window. Paying 2 gauge reduces the prepared 2 damage to 0 and keeps your life at 10.',
  setup(g,h){h.hand(0,'bt040037');h.field(1,'td010007',0);g.active=1;g.phase='attack';},
  trigger(g){g.attack([0],'fighter');if(g.pending?.type==='attack')g.resolveAttack();},
  complete:g=>!g.pending&&C[g.p(0).item?.id]?.name==='Divine Protection, Prydwen'&&g.p(0).gauge.length===6&&g.p(0).life===10},
 {id:'extra-turn',title:'Earn an extra turn',card:'bt020003',world:'Magic World',own:['bt020003',...wizards],enemy:[],
  summary:'Six Wizards are already in your drop zone for Grandfather Clock.',
  steps:['Cast Great Spell, My Grandfather Clock.','Proceed through Attack and Final, then End turn.'],
  expected:'The next turn is yours again, with standing cards and a normal draw.',
  setup(g,h){h.hand(0,'bt020003');for(const id of wizards)g.p(0).drop.push(h.take(0,id));},
  complete:g=>g.turn===4&&g.active===0&&g.phase==='charge'}
];
definitions.push(
 {id:'counter-speed-summon',title:'Counter: Speed Summon before battle',card:'td070011',world:'Magic World',own:['td070011','td070001'],enemy:[],
  summary:'The opponent passes during Main. Call a monster before any attack.',
  steps:['Choose Speed Summon in the Counter opportunity.','Choose the monster in your hand and an area.'],
  expected:'The monster enters with +2000 power and defense for this turn. The opponent stays in Main; no attack was needed.',
  setup(g,h){h.hand(0,'td070011');h.hand(0,'td070001');g.active=1;},trigger:g=>g.passPriority(),
  complete:g=>!g.pending&&g.phase==='main'&&g.active===1&&g.p(0).field.some(c=>c&&c.turnPower===2000&&c.speedDefense===2000)},
 {id:'counter-ragnarok',title:'Counter: Dragon Barrier against Ragnarok',card:'bt030027',world:'Dragon World',own:['bt030027','bt010021','td010007'],enemy:['bt040032','bt040059'],enemyWorld:'Legend World',
  summary:'Ragnarok is declared. Protect Drum before the spell resolves.',
  steps:['Choose Dragon Barrier in the response window.','Inspect Drum after both cards resolve.'],
  expected:'Dragon Barrier resolves first. Drum survives Ragnarok, retains its soul and regains Soulguard. Ragnarok’s costs stay paid.',
  setup(g,h){h.hand(0,'bt030027');const drum=h.field(0,'bt010021',0);drum.souls.push(h.take(0,'td010007'));h.hand(1,'bt040032');g.p(1).sets.push(h.take(1,'bt040059'));g.active=1;},trigger:g=>g.spell(g.p(1).hand[0].uid),
  complete:g=>!g.pending&&g.p(1).drop.some(c=>c.id==='bt040032')&&!!g.p(0).field[0]&&g.p(0).field[0].souls.length===1&&g.hasSoulguard(g.p(0).field[0])},
 {id:'counter-muraku',title:'Counter Act: Muraku outside battle',card:'eb010020',world:'Katana World',own:['eb010020','td050001'],enemy:[],
  summary:'Use a field Counter ability during the opponent’s Main phase.',
  steps:['Choose Muraku’s Philosophical transformation.','Discard the monster in your hand.'],
  expected:'Muraku gains the discarded card’s power, defense and critical for this turn. Its once-per-turn ability is spent.',
  setup(g,h){h.field(0,'eb010020',0);h.hand(0,'td050001');g.active=1;},trigger:g=>g.passPriority(),
  complete:g=>!g.pending&&g.p(0).drop.some(c=>c.id==='td050001')&&g.p(0).used.some(k=>k.startsWith('act:'))}
);
definitions.push(
 {id:'start-checkpoints',title:'Start phase: stand, draw, charge',card:'td050013',world:'Katana World',own:['td050013','td050008'],enemy:[],
  summary:'Hayate starts rested. Use Clear Serenity before standing, then follow each start step.',
  steps:['Cast Clear Serenity before standing. Hayate should stay rested.','Pass to the opponent, then use Resolve opponent. Hayate stands.','Pass through the next opportunity to draw one card.','Pass through the next opportunity, then charge a card or skip.','Pass after charge-and-draw to enter Main.'],
  expected:'Serenity adds 3 gauge once. Standing happens before the normal draw. The normal draw happens once. Main starts only after both fighters pass after charge-and-draw.',
  setup(g,h){h.hand(0,'td050013');h.field(0,'td050008',0).rest=true;g.active=1;g.forceStartStops=true;},trigger:g=>g.begin(),
  complete:g=>g.turn===4&&g.phase==='main'&&!g.pending&&!g.startFlow&&!g.p(0).field[0].rest&&g.p(0).gauge.length>=11},
 {id:'auto-source-return',title:'Automatic ability: source returns to hand',card:'td010003',world:'Dragon World',own:['td010003'],enemy:['bt010015','td070002'],enemyWorld:'Magic World',
  summary:'Rising Flare has entered. Its ability is waiting to choose a target.',
  steps:['Choose the opposing monster for Rising Flare’s automatic ability.','Use Resolve opponent. Magical Goodbye returns Rising Flare to your hand.'],
  expected:'The declared automatic ability still destroys its chosen target, even though Rising Flare has left the field.',
  setup(g,h){h.field(0,'td010003',0);h.field(1,'td070002',0);h.hand(1,'bt010015');},trigger:g=>g.enterEffects(g.p(0).field[0],0),
  complete:g=>!g.pending&&g.p(0).hand.some(c=>c.id==='td010003')&&!g.p(1).field[0]},
 {id:'auto-target-return',title:'Automatic ability: target leaves first',card:'bt050093',world:'Dragon World',own:['bt050093'],enemy:['bt010050','td010007'],
  summary:'Bonblade’s ability chooses a monster, then gains you 1 life.',
  steps:['Choose the opposing size 1 monster.','Use Resolve opponent. The Skies in your Hand returns it to hand.'],
  expected:'The missing target is not destroyed. The next instruction still gains you 1 life. There is one response window for the whole ability.',
  setup(g,h){h.field(0,'bt050093',0);g.p(0).life=7;h.field(1,'td010007',0);h.hand(1,'bt010050');},trigger:g=>g.enterEffects(g.p(0).field[0],0),
  complete:g=>!g.pending&&g.p(0).life===8&&g.p(1).hand.some(c=>c.id==='td010007')},
 {id:'auto-order',title:'Automatic abilities: choose their order',card:'bt050027',world:'Dragon Ein',own:['bt050027','bt050027','hbt010103'],enemy:['td030014'],
  summary:'Dragon Throne allows both size 2 Motonari to stay on field. Their abilities trigger at the start of Main.',
  steps:['Choose which Motonari resolves first; Left and Right identify the physical cards.','Use Resolve opponent if a Counter is offered.','Resolve the other Motonari separately.'],
  expected:'Each physical Motonari adds 1 gauge once. Each automatic ability has its own response window.',
  setup(g,h){g.p(0).sets.push(h.take(0,'hbt010103'));h.field(0,'bt050027',0);h.field(0,'bt050027',2);h.hand(1,'td030014');g.phase='charge';},trigger:g=>g.charge(null),
  complete:g=>!g.pending&&!g.autoStandby.length&&!g.autoFrame&&g.p(0).gauge.length===10}
);
definitions.push(
 {id:'dragoenergy-together',title:'Dragoenergy: cast two together',card:'td010011',world:'Dragon World',own:['bt010021','td010011','td010011'],enemy:['td010001'],
  summary:'Two copies share one declaration and one Counter opportunity.',
  steps:['Choose Cast Dragoenergy. Keep both copies checked and target your center Drum with each.','Cast the selected copies, then resolve the attack.'],
  expected:'Drum gains +6000 power and defense for this battle. It survives and destroys Gigant Sword Dragon with Counterattack. Both spells go to your drop zone.',
  setup(g,h){h.field(0,'bt010021',1);h.hand(0,'td010011');h.hand(0,'td010011');h.field(1,'td010001',0);g.active=1;g.turn=4;g.phase='attack';},trigger:g=>g.attack([0],1),
  complete:g=>!g.pending&&!!g.p(0).field[1]&&!g.p(1).field[0]&&g.p(0).drop.filter(c=>C[c.id].name==='Dragoenergy').length===2},
 {id:'dragoenergy-nullify-one',title:'Dragoenergy: nullify one copy',card:'bt010059',world:'Dragon World',own:['bt010021','td010011','td010011'],enemy:['td070001','bt010059'],enemyWorld:'Magic World',
  summary:'The opponent holds Abra Cadabra! Only one declared copy is nullified.',
  steps:['Cast both Dragoenergy copies together, targeting your center Drum.','Use Resolve opponent for Abra Cadabra!, then resolve the attack.'],
  expected:'One copy is nullified. Drum gets only +3000 defense, so Asmodai’s 9000 power destroys it. Both spells are spent; the whole group is not nullified.',
  setup(g,h){h.field(0,'bt010021',1);h.hand(0,'td010011');h.hand(0,'td010011');h.field(1,'td070001',0);h.hand(1,'bt010059');g.active=1;g.turn=4;g.phase='attack';},trigger:g=>g.attack([0],1),
  complete:g=>!g.pending&&!g.p(0).field[1]&&!!g.p(1).field[0]&&g.p(0).drop.filter(c=>C[c.id].name==='Dragoenergy').length===2&&g.p(1).drop.some(c=>C[c.id].effect==='abra')}
);
// Hundred scenarios remain available through the tester route only.
definitions.push(
 {id:'hundred-crossnize',title:'Hundred: Crossnize',card:'htd010006',world:'Star Dragon World',own:['htd010003','htd010006'],enemy:[],summary:'Put a Dragonarms into a Neodragon’s soul.',steps:['Select the Dragonarms on the right.','Use Crossnize and choose your left Neodragon.','Pass the Counter opportunity.'],expected:'The Dragonarms becomes one soul and grants Penetrate to its host.',setup(g,h){h.field(0,'htd010003',0);h.field(0,'htd010006',2);},complete:g=>g.p(0).field[0]?.souls.length===1&&!g.p(0).field[2]&&!g.pending},
 {id:'hundred-mine',title:'Hundred: Thunder Mine',card:'htd020004',world:'Danger World',own:['htd020004'],enemy:['td010002'],summary:'A size 2 call triggers the mine once for this physical monster.',steps:['Use Resolve opponent to finish the size 2 call.','Resolve the mine’s separate automatic ability.'],expected:'The opponent loses one life; the size 2 monster remains on the field.',setup(g,h){h.field(0,'htd020004',0);h.hand(1,'td010002');g.active=1;g.strictPriority=true;},trigger:g=>g.call(g.p(1).hand[0].uid,0),complete:g=>g.p(1).life===9&&!g.pending},
 {id:'hundred-transform',title:'Hundred: Transform from hand',card:'hpp010035',world:'Hero World',own:['hpp010035'],enemy:[],summary:'Become Lord Lancer by paying its Transform cost.',steps:['Select Lord Lancer in hand.','Choose Transform.','Pass the opposing Counter opportunity.'],expected:'Lord Lancer becomes your equipped item and one gauge is paid.',setup(g,h){h.hand(0,'hpp010035');},complete:g=>!!g.p(0).item?.ridden&&C[g.p(0).item.id].name==='Blue Valor, Lord Lancer'&&!g.pending},
 {id:'hundred-burn-nova',title:'Hundred: Burn Nova at zero life',card:'hbt030006',world:'Ancient World',own:['hbt030006'],enemy:[],summary:'Opponent damage would bring your life below zero.',steps:['Accept the emergency Burn Nova call and choose an area.','Resolve the entry ability.'],expected:'Life becomes one; three gauge is paid. Burn Nova discards your remaining hand and prevents more damage this turn.',setup(g,h){h.hand(0,'hbt030006');g.p(0).life=1;g.active=1;},trigger:g=>{g.damageContext={kind:'effect',actor:1};g.damage(0,2);g.check();},complete:g=>g.p(0).life===1&&g.p(0).field.some(c=>c&&C[c.id].name.includes('Burn Nova'))&&!g.pending},
 {id:'hundred-gratos',title:'Hundred: Gratos soul payment',card:'hbt040006',world:'Darkness Dragon World',own:['hbt040006','hbt040063','hbt040064','hbt040065'],enemy:['td010002'],summary:'Choose a monster and an ordered number of souls to put beneath your deck.',steps:['Use Gratos’s Counter ability on the opposing size 2 monster.','Choose at least two souls in bottom-deck order.','Pass the Counter opportunity.'],expected:'The selected souls go under the deck before the opposing monster is destroyed.',setup(g,h){const c=h.field(0,'hbt040006',0);c.souls=['hbt040063','hbt040064','hbt040065'].map(id=>h.take(0,id));h.field(1,'td010002',0);},complete:g=>!g.p(1).field[0]&&g.p(0).field[0].souls.length<=1&&!g.pending},
 {id:'hundred-dual-weapons',title:'Hundred: two equipped weapons',card:'hbt030019',world:'Dungeon World',own:['hbt030019','hbt030045'],enemy:[],summary:'Equip Blitz Tiger and Eisen Tiger together.',steps:['Equip the two weapons from hand, one at a time.','Pass each Counter opportunity.'],expected:'Both weapons stay equipped and can be selected separately to attack.',setup(g,h){h.hand(0,'hbt030019');h.hand(0,'hbt030045');},complete:g=>g.equippedItems(0).length===2&&!g.pending},
 {id:'hundred-main-start',title:'Hundred: main-start timing',card:'hbt040073',world:'Star Dragon World',own:['hbt040073'],enemy:[],summary:'Your first main-phase action can trade the rest of Main for resources.',steps:['Cast the spell before making another main-phase action.','Pass the Counter opportunity.'],expected:'Gain two gauge, draw two cards, and enter Attack directly.',setup(g,h){h.hand(0,'hbt040073');g.p(0).hundredMainStartTurn=g.turn;},complete:g=>g.phase==='attack'&&g.p(0).gauge.length===10&&!g.pending},
 {id:'hundred-hell-gate',title:'Hundred: simultaneous calls',card:'hbt040039',world:'Darkness Dragon World',own:['hbt040039','hbt040036','hbt040062'],enemy:[],summary:'Call two Death monsters of different sizes and return to Attack.',steps:['Cast Hell Gate Walter! in Final.','Choose both monsters and separate areas before either enters.','Finish the call costs and any automatic abilities.'],expected:'Both monsters enter together. Their different sizes total three, then a new Attack phase starts.',setup(g,h){h.hand(0,'hbt040039');g.p(0).drop.push(h.take(0,'hbt040036'),h.take(0,'hbt040062'));g.phase='final';},complete:g=>g.phase==='attack'&&g.p(0).field.filter(Boolean).length===2&&!g.pending}
);
function recipe(world,required,id){
 const flag=Rules.flags.find(id=>C[id].world===world),counts=new Map();
 for(const id of required){const key=Rules.canonicalId(id);counts.set(key,(counts.get(key)||0)+1);}
 const pool=Rules.catalogue.filter(c=>['Monster','Spell','Item','Impact'].includes(c.type)&&Rules.compatible(c.id,flag)&&c.effect!=='mybuddy');
 let total=[...counts.values()].reduce((a,b)=>a+b,0);
 for(const c of pool){while(total<50&&(counts.get(c.id)||0)<4){counts.set(c.id,(counts.get(c.id)||0)+1);total++;}if(total===50)break;}
 const buddy=required.find(id=>C[id].type==='Monster')||pool.find(c=>c.type==='Monster').id;
 return Rules.resolve({id:'custom-practice-'+id,name:'Practice · '+world,flag,buddy,recipe:[...counts].map(([id,count])=>({id,count}))});
}
function create(id){
 const s=definitions.find(s=>s.id===id);if(!s)throw Error('Choose an available practice scenario.');
 const g=new Duel({decks:[recipe(s.world,s.own,s.id+'-own'),recipe(s.enemyWorld||'Dragon World',s.enemy,s.id+'-enemy')],first:0,random:()=>.42});
 g.pending=null;g.queue=[];g.startFlow=null;g.autoStandby=[];g.autoFrame=null;g.turn=3;g.phase='main';g.active=0;g.attacks=0;g.log=[];
 for(const [i,p]of g.players.entries()){p.deck.push(...p.hand.splice(0),...p.gauge.splice(0));p.name=i?'Practice opponent':'You';}
 const h={take(owner,id){const p=g.p(owner),key=Rules.canonicalId(id),i=p.deck.findIndex(c=>c.id===key);if(i<0)throw Error('The scenario is missing '+C[id].name);return p.deck.splice(i,1)[0];},hand(owner,id){const c=h.take(owner,id);g.p(owner).hand.push(c);return c;},field(owner,id,slot){const c=h.take(owner,id);g.p(owner).field[slot]=c;return c;}};
 s.setup(g,h);g.hundredTurnOwner=g.active;for(const p of g.players)p.gauge=p.deck.splice(-8);s.trigger?.(g);g.say('Practice: '+s.title+'.');return g;
}
root.BuddyPractice={scenarios:definitions,create};if(node)module.exports=root.BuddyPractice;
})(typeof window!=='undefined'?window:globalThis);
