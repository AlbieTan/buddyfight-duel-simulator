import fs from 'node:fs';import {createRequire} from 'node:module';import {build,transform} from 'esbuild';
const require=createRequire(import.meta.url),original=require('../dist/trial-data.js');const keep=['id','number','name','type','world','attribute','size','power','defense','critical','cost','effect','counter','guard','move','double','penetrate','overlay','soul'];
const data={cards:Object.fromEntries(Object.entries(original.cards).map(([id,c])=>[id,Object.fromEntries(Object.entries(c).filter(([k])=>keep.includes(k)))])),decks:original.decks};
const initial='(function(root){root.BuddyTrials='+JSON.stringify(data)+';})(runtime);';
const runtime=initial+'\n'+['cards.js','deck-rules.js','engine.js','trial-engine.js'].map(file=>fs.readFileSync('dist/'+file,'utf8').replaceAll("typeof window!=='undefined'?window:globalThis",'runtime')).join('\n');
const code='const runtime={};const module=undefined;\n'+runtime+'\nexport const {Duel}=runtime.BuddyDuel;export const {C,DECKS}=runtime.BuddyCards;export const DeckRules=runtime.BuddyDecks;\n';
fs.mkdirSync('supabase/functions/_shared',{recursive:true});const out=await transform(code,{format:'esm',minify:true,target:'es2022'});fs.writeFileSync('supabase/functions/_shared/rules.mjs','// Generated from dist rules by npm run build.\n'+out.code);
if(!process.argv.includes('--rules-only'))await build({entryPoints:['src/multiplayer.js'],bundle:true,minify:true,format:'iife',target:'es2022',outfile:'dist/multiplayer.js',legalComments:'eof'});
