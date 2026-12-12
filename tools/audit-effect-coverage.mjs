import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{C}=require('../dist/cards.js'),Rules=require('../dist/deck-rules.js');
const numbered=Object.values(C).filter(c=>c.number),manifest=require('./research/season-rule-coverage.json');
const source=['engine.js','trial-engine.js','bt01-engine.js','season-engine.js','expansion-engine.js','expansion-specials.js','counter-engine.js','timing-engine.js','simultaneous-engine.js'].map(f=>fs.readFileSync(new URL('../dist/'+f,import.meta.url),'utf8')).join('\n');
const ops=new Set(),missing=[],keys=new Set();
function walk(value,c){if(!value||typeof value!=='object')return;if(value.op){ops.add(value.op);if(!source.includes("a.op==='"+value.op+"'")&&!source.includes("rule.op==='"+value.op+"'"))missing.push({card:c.number,op:value.op});}for(const v of Object.values(value))walk(v,c);}
for(const c of numbered){Object.keys(c.rules||{}).forEach(k=>keys.add(k));walk(c.rules,c);}
const report={reviewedOn:'2026-12-13',scope:'Structural audit of the current original-season pool plus directed interaction tests. This is not certification of complete TCG timing or every card combination.',counts:{numberedPrintings:numbered.length,uniqueCards:Rules.catalogue.length,nonFlagChoices:Rules.catalogue.filter(c=>c.type!=='Flag').length,manifestPrintings:manifest.length,manifestReady:manifest.filter(c=>c.status==='ready').length,pendingPrintings:numbered.filter(c=>c.automation==='pending').length,declaredActionKinds:ops.size},missingActionHandlers:missing,unreferencedRuleKeys:[...keys].filter(k=>!new RegExp('\\b'+k+'\\b').test(source)),directedCases:[
 {card:'BT04/0034EN',issue:'Decree of Dullahan did not grant Double Attack to matching monsters called later in the turn.',status:'fixed-and-regression-tested',scenario:'dullahan-late-call',source:'https://en.fc-buddyfight.com/rules/question/search?page=160',ruling:'Q359'},
 {card:'BT04/0059EN',issue:'Fimbulwinter did not draw when Zanzara removed its final soul.',status:'fixed-and-regression-tested',scenario:'fimbulwinter-last-soul',source:'https://en.fc-buddyfight.com/cardlist/cardsearch/exec?page=111'},
 {card:'BT04/0032EN',issue:'A protected survivor retained Ragnarok nullification beyond spell resolution.',status:'fixed-and-regression-tested',scenario:'ragnarok-survivor',source:'https://en.fc-buddyfight.com/rules/question/search?page=160',ruling:'Q354–Q358'},
 {card:'BT04/0032EN',status:'supported-regression-scenario',scenario:'ragnarok-lifelink',ruling:'Q355–Q357'},
 {card:'BT04/0037EN',status:'supported-regression-scenario',scenario:'prydwen-counter-equip'}
,
 {card:'TD07/0011EN',status:'supported-regression-scenario',scenario:'counter-speed-summon'},
 {card:'BT03/0027EN',status:'supported-regression-scenario',scenario:'counter-ragnarok'},
 {card:'EB01/0020EN',status:'supported-regression-scenario',scenario:'counter-muraku'}
,
 {card:'TD05/0013EN',status:'supported-regression-scenario',scenario:'start-checkpoints'},
 {card:'TD01/0003EN',status:'supported-regression-scenario',scenario:'auto-source-return'},
 {card:'BT05/0093EN',status:'supported-regression-scenario',scenario:'auto-target-return'},
 {card:'BT05/0027EN',status:'supported-regression-scenario',scenario:'auto-order'}
,
 {card:'TD01/0011EN',status:'supported-regression-scenario',scenario:'dragoenergy-together',ruling:'Official errata, 17 May 2014'},
 {card:'TD01/0011EN',status:'supported-regression-scenario',scenario:'dragoenergy-nullify-one',ruling:'Q185'}
 ],remainingLimitations:[{id:'unverified-card-combinations',status:'requires-further-testing',description:'Dragoenergy simultaneous casting is implemented for all three printings. Directed tests and structural coverage do not certify every card combination or generalize permission to other spells.',nextStep:'Continue directed interaction testing; two-person multiplayer acceptance testing remains deferred.'}],practiceRoute:'/#practice'};
fs.writeFileSync(new URL('./research/engine-coverage-audit.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({counts:report.counts,missingActionHandlers:missing,unreferencedRuleKeys:report.unreferencedRuleKeys,remainingLimitations:report.remainingLimitations.map(x=>x.id)},null,2));
if(missing.length||report.unreferencedRuleKeys.length)process.exitCode=1;
