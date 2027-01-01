/* Browser-only recipes. Never persist live match state in a saved deck. */
(function(root){
'use strict';
const key='buddyfight-custom-decks-v1',draftKey='buddyfight-builder-draft-v1';
let problem='';
function read(){try{const raw=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(raw))throw Error();return raw.filter(d=>d&&typeof d.id==='string'&&d.id.startsWith('custom-')&&Array.isArray(d.recipe));}catch{problem='Saved decks could not be read. Your browser data has not been overwritten.';return [];}}
function write(decks){try{localStorage.setItem(key,JSON.stringify(decks));problem='';}catch{throw Error('Your browser could not save this deck. Free some browser storage and try again.');}}
function save(deck){const result=BuddyDecks.validate(deck);if(!result.definition.name||result.definition.name.length>60)throw Error('Give your deck a name of 1–60 characters.');const saved={...deck,updatedAt:new Date().toISOString()},all=read();if(problem)throw Error(problem);const i=all.findIndex(d=>d.id===deck.id);if(i<0)all.push(saved);else all[i]=saved;write(all);return saved;}
function remove(id){const all=read();if(problem)throw Error(problem);const deck=all.find(d=>d.id===id);if(!deck)return null;write(all.filter(d=>d.id!==id));return deck;}
function choices(){return read().map(d=>BuddyDecks.validate(d)).filter(r=>r.valid).map(r=>r.definition);}
function get(id){return (Object.hasOwn(root.BuddyCards.DECKS,id)?root.BuddyCards.DECKS[id]:null)||choices().find(d=>d.id===id);}
function all(){return [...Object.values(root.BuddyCards.DECKS),...choices()];}
function payload(id){const d=get(id);if(!d)throw Error('This saved deck is no longer available or needs fixing.');return d.custom?d:id;}
function draft(value){if(value===undefined){try{return JSON.parse(localStorage.getItem(draftKey)||'null');}catch{return null;}}try{localStorage.setItem(draftKey,JSON.stringify(value));}catch{throw Error('Your browser could not keep this draft. Save after freeing browser storage.');}}
root.BuddyDeckStore={read,save,remove,choices,get,all,payload,draft,error:()=>problem};
})(typeof window!=='undefined'?window:globalThis);
