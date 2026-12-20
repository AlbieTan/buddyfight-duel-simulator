(function(root){
'use strict';
const cp01=typeof module!=='undefined'?require('./cp01-data.js'):root.BuddyCP01;
const expansions=typeof module!=='undefined'?require('./expansion-data.js'):root.BuddyExpansions;
const hundred=typeof module!=='undefined'?require('./hundred-data.js'):root.BuddyHundred;
const flags=typeof module!=='undefined'?require('./world-flag-data.js'):root.BuddyWorldFlags;
const tokens={'seimei-shikigami':{id:'seimei-shikigami',name:'Shikigami',token:true,type:'Monster',world:'Katana World',attribute:'',size:1,power:6000,defense:6000,critical:2,cost:0,effect:'',image:'assets/official-cardback.png',text:'A face-down size 1 monster created by Cyber Onmyoji, Seimei. Power 6000, defense 6000, critical 2.'}};
const api={cards:{...cp01.cards,...expansions.cards,...flags.cards,...hundred.cards,...tokens},sets:[{code:'CP01',name:'Burning Valor'},...expansions.sets,...hundred.sets]};
if(typeof module!=='undefined')module.exports=api;root.BuddySeason=api;
})(typeof window!=='undefined'?window:globalThis);
