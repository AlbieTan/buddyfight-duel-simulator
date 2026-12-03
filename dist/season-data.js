(function(root){
'use strict';
const cp01=typeof module!=='undefined'?require('./cp01-data.js'):root.BuddyCP01;
const api={cards:{...cp01.cards},sets:[{code:'CP01',name:'Burning Valor'}]};
if(typeof module!=='undefined')module.exports=api;root.BuddySeason=api;
})(typeof window!=='undefined'?window:globalThis);
