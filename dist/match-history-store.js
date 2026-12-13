/* Local summaries only: no hands, deck order, room credentials or deck recipes. */
(function(root){
'use strict';
const KEY='buddyfight-match-history-v1',LIMIT=50;
const text=(v,max)=>typeof v==='string'&&v.length<=max;
function validDeck(d){return d&&text(d.id,160)&&text(d.name,100)&&text(d.world,80)&&text(d.buddy,100);}
function clean(r){
 if(!r||!text(r.id,200)||!r.id||!['win','loss','draw'].includes(r.result)||!['computer','friend'].includes(r.mode)||!Number.isInteger(r.turns)||r.turns<0||r.turns>100000||!text(r.endedAt,40)||!Number.isFinite(Date.parse(r.endedAt))||!validDeck(r.own)||!validDeck(r.opponent)||!text(r.opponentName,100)||!Array.isArray(r.recent)||r.recent.length>3||r.recent.some(l=>!Number.isInteger(l.turn)||l.turn<0||!text(l.text,10000)))throw Error('Invalid match record.');
 return {id:r.id,result:r.result,mode:r.mode,turns:r.turns,endedAt:r.endedAt,own:{id:r.own.id,name:r.own.name,world:r.own.world,buddy:r.own.buddy},opponent:{id:r.opponent.id,name:r.opponent.name,world:r.opponent.world,buddy:r.opponent.buddy},opponentName:r.opponentName,recent:r.recent.map(l=>({turn:l.turn,text:l.text}))};
}
function create(storage){
 let memory={version:1,items:[],seen:[]},problem='',unreadable=false,dirty=false;
 function read(){try{const raw=storage.getItem(KEY);let d=raw?JSON.parse(raw):{version:1,items:[],seen:[]};if(d.version!==1||!Array.isArray(d.items)||d.items.length>LIMIT||!Array.isArray(d.seen)||d.seen.length>200||d.seen.some(id=>!text(id,200)))throw Error();d={version:1,items:d.items.map(clean),seen:d.seen};if(dirty){d.items=[...new Map([...memory.items,...d.items].map(r=>[r.id,r])).values()].sort((a,b)=>Date.parse(b.endedAt)-Date.parse(a.endedAt)).slice(0,LIMIT);d.seen=[...new Set([...memory.seen,...d.seen])].slice(0,200);}memory=d;if(!dirty)problem='';unreadable=false;}catch{problem='History could not be read. New results will stay in this session until browser storage is available.';unreadable=true;}return memory.items.map(clean);}
 function write(){if(unreadable){dirty=true;return false;}try{storage.setItem(KEY,JSON.stringify(memory));problem='';dirty=false;return true;}catch{dirty=true;problem='This result is available for this session, but your browser could not save it. Free some browser storage and try again.';return false;}}
 function record(entry){const r=clean(entry);read();if(memory.seen.includes(r.id))return {saved:dirty?write():!problem,duplicate:true,cleared:!memory.items.some(x=>x.id===r.id)};
  memory.items=[r,...memory.items].sort((a,b)=>Date.parse(b.endedAt)-Date.parse(a.endedAt)).slice(0,LIMIT);memory.seen=[r.id,...memory.seen].slice(0,200);return {saved:write(),duplicate:false};}
 function clear(){read();const previous=memory;memory={version:1,items:[],seen:[...new Set([...memory.items.map(r=>r.id),...memory.seen])].slice(0,200)};unreadable=false;if(write())return true;memory=previous;problem='Your browser could not clear history. Your existing history is unchanged.';return false;}
 return {read,record,clear,error:()=>problem};
}
function stats(items){const rows=new Map();for(const r of items){let d=rows.get(r.own.id);if(!d){d={...r.own,win:0,loss:0,draw:0};rows.set(r.own.id,d);}d[r.result]++;}return [...rows.values()];}
const api={KEY,LIMIT,create,clean,stats};root.BuddyMatchHistory=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
