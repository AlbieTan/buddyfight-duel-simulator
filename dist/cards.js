(function(root){
'use strict';
const wiki='https://buddyfight.fandom.com/wiki/';
const C={
 dragonflag:{name:'Dragon World',type:'Flag',cost:0,text:'Your flag permits Dragon World and Generic cards. It starts in the flag area, outside your shuffled 50-card deck. Equip your item over this flag.',page:'Dragon_World'},
 drum:{name:'Drum Bunker Dragon',type:'Monster',size:2,power:5000,critical:3,defense:5000,cost:1,soul:1,guard:true,text:'Call: pay 1 gauge; put the top card of your deck into its soul. Soulguard: discard a soul to keep this monster on the field.',page:'Drum_Bunker_Dragon'},
 jack:{name:'Jackknife Dragon',type:'Monster',size:2,power:5000,critical:3,defense:6000,cost:1,text:'Call: pay 1 gauge. Act: pay 2 gauge to call a Jackknife monster from your deck on top of this card without paying its call cost; shuffle.',page:'Jackknife_Dragon'},
 storm:{name:'Jackknife “Thunder Storm”',type:'Monster',size:2,power:6000,critical:3,defense:6000,cost:1,guard:true,overlay:true,text:'Call: pay 1 gauge; put on top of a Jackknife on your field. Thunder Raid: on the left or right, pay 2 life to destroy an opposing monster. Soulguard.',page:'Jackknife_%22Thunder_Storm%22'},
 jamadhar:{name:'Jamadhar Dragon',type:'Monster',size:2,power:8000,critical:2,defense:4000,cost:0,text:'An Armordragon with no additional abilities.',page:'Jamadhar_Dragon'},
 extreme:{name:'Extreme Sword Dragon',type:'Monster',size:2,power:5000,critical:3,defense:4000,cost:0,text:'An Armordragon with no additional abilities.',page:'Extreme_Sword_Dragon'},
 rapier:{name:'Thousand Rapier Dragon',type:'Monster',size:1,power:5000,critical:2,defense:1000,cost:0,text:'An Armordragon with no additional abilities.',page:'Thousand_Rapier_Dragon'},
 dagger:{name:'Systemic Dagger Dragon',type:'Monster',size:1,power:3000,critical:2,defense:3000,cost:0,text:'An Armordragon with no additional abilities.',page:'Systemic_Dagger_Dragon'},
 bronze:{name:'Bronze Shield Dragon',type:'Monster',size:1,power:2000,critical:1,defense:6000,cost:0,text:'An Armordragon with no additional abilities.',page:'Bronze_Shield_Dragon'},
 green:{name:'Green Dragon Shield',type:'Spell',cost:0,counter:true,text:'During an attack on your opponent’s turn, with your center empty: nullify the attack and gain 1 life.',page:'Green_Dragon_Shield'},
 blue:{name:'Blue Dragon Shield',type:'Spell',cost:0,counter:true,text:'During an attack on your opponent’s turn, with your center empty: nullify the attack; put the top deck card into gauge.',page:'Blue_Dragon_Shield'},
 charge:{name:'Dragonic Charge',type:'Spell',cost:0,counter:true,text:'Put the top two cards of your deck into gauge.',page:'Dragonic_Charge'},
 heal:{name:'Dragonic Heal',type:'Spell',cost:0,text:'Gain 2 life.',page:'Dragonic_Heal'},
 grimoire:{name:'Dragonic Grimoire',type:'Spell',cost:0,text:'At 5 life or less: discard your entire remaining hand, then draw 3 cards. Once per turn.',page:'Dragonic_Grimoire'},
 sword:{name:'Dragonblade, Dragofearless',type:'Item',cost:0,power:3000,critical:2,text:'Equip without a cost. Your item can attack only while your center is empty.',page:'Dragonblade,_Dragofearless'},
 impact:{name:'Gargantua Punisher!!',type:'Impact',cost:4,text:'Final phase only. Opponent at 4 life or less; both centers empty. Pay 4 gauge; deal 4 damage. Cannot be nullified or reduced.',page:'Gargantua_Punisher!!'}
};
const {cards:trialCards,decks:trialDecks}=typeof module!=='undefined'?require('./trial-data.js'):root.BuddyTrials;
const bt01=typeof module!=='undefined'?require('./bt01-data.js'):root.BuddyBT01;
const season=typeof module!=='undefined'?require('./season-data.js'):root.BuddySeason;
const hundredDecks=typeof module!=='undefined'?require('./hundred-decks.js'):root.BuddyHundredDecks;
const DECKS={...trialDecks,...hundredDecks};
Object.assign(C,trialCards,bt01.cards,season.cards);
const makeDeck=(kind)=>{if(DECKS[kind])return DECKS[kind].recipe.flatMap(r=>Array(r.count).fill(r.id));const ids=['drum','jamadhar','extreme','rapier','dagger','bronze','green','blue','charge','heal','grimoire','sword','impact'];return ids.flatMap(id=>Array(id==='heal'?2:4).fill(kind==='jack'?(id==='drum'?'jack':id==='extreme'?'storm':id):id));};
Object.entries(C).forEach(([id,c])=>{c.id=id;c.source??=wiki+c.page;c.image??='assets/'+id+'.png';});
const api={C,makeDeck,DECKS}; if(typeof module!=='undefined')module.exports=api;root.BuddyCards=api;
})(typeof window!=='undefined'?window:globalThis);
