const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const scans=require('../dist/card-clarity.js'),controller=require('./controller-harness.cjs');
test('derived scans preserve orientation and have working local display files',()=>{
 assert.ok(Object.keys(scans).length>1800);
 for(const [id,scan]of Object.entries(scans)){
  const bytes=fs.readFileSync('dist/'+scan.image);assert.equal(bytes.toString('ascii',0,4),'RIFF',id);assert.equal(bytes.toString('ascii',8,12),'WEBP',id);
  assert.ok(fs.existsSync('dist/'+scan.original),id);
  assert.ok(scan.width>=scan.sourceWidth&&scan.height>=scan.sourceHeight,id);
  assert.ok(Math.abs(scan.width/scan.height-scan.sourceWidth/scan.sourceHeight)<.01,id);
 }
});
test('both gameplay and explicit card popup use the enhanced display scan',()=>{
 const h=controller();assert.equal(h.run("image('td010002')"),scans.td010002.image);
 h.run("legacyStart(0);enlarge('td010002')");assert.ok(h.el('#dialog-content').innerHTML.includes(scans.td010002.image));
 assert.ok(!h.el('#dialog-content').innerHTML.includes('card-details/td010002.jpg'));
});
