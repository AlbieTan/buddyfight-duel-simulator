import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const metadata={
 hsd01:{code:'H-SD01',description:'Sun Dragon fists and critical pressure'},
 hsd02:{code:'H-SD02',description:'Hero Transform and Call Super Machine'},
 htd01:{code:'H-TD01',description:'Neodragons and Dragonarms Crossnize'},
 htd02:{code:'H-TD02',description:'Hundred Demons and Thunder Mine'}
};
export function buildHundredPresets(){
 const {cards}=require('../dist/hundred-data.js'),rows=JSON.parse(fs.readFileSync('tools/research/hundred-retail-recipes.json','utf8')),decks={};
 for(const {definition,stock,source} of rows){
  const id=definition.id.replace(/^custom-/,''),meta=metadata[id];
  assert.ok(meta,'Unknown Hundred starter: '+id);
  const counts=new Map(stock.map(r=>[r.id,r.count]));
  assert.equal([...counts.values()].reduce((n,v)=>n+v,0),52);
  assert.equal(cards[definition.flag]?.type,'Flag');
  assert.equal(cards[definition.buddy]?.type,'Monster');
  counts.set(definition.flag,counts.get(definition.flag)-1);
  counts.set(definition.buddy,counts.get(definition.buddy)-1);
  const actual=new Map(definition.recipe.map(r=>[r.id,r.count]));
  assert.deepEqual([...counts].filter(([,n])=>n>0).sort(),[...actual].sort(),id+' must separate exactly one flag and buddy');
  assert.equal([...actual.values()].reduce((n,v)=>n+v,0),50);
  decks[id]={...structuredClone(definition),id,...meta,world:cards[definition.flag].world,source};
 }
 assert.deepEqual(Object.keys(decks),Object.keys(metadata));
 const output='/* Generated from verified Hundred retail recipes by npm run build. */\n(function(root){const decks='+JSON.stringify(decks,null,1)+";if(typeof module!=='undefined')module.exports=decks;root.BuddyHundredDecks=decks;})(typeof window!=='undefined'?window:globalThis);\n";
 fs.writeFileSync('dist/hundred-decks.js',output);
 return decks;
}
