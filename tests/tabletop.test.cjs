const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const controller = require('./controller-harness.cjs');
const source = fs.readFileSync(require('node:path').join(__dirname, '../dist/tabletop.js'), 'utf8');

function layout(withObserver = true) {
 const values = new Map(), observers = [];
 let height = 68, present = true, writes = 0, welcomes = 0;
 const bar = {getBoundingClientRect: () => ({height})};
 const context = {
  document: {
   createElement() {},
   body: {style: {
    setProperty(k, v) {values.set(k, v);writes++;},
    getPropertyValue: k => values.get(k) || '',
    removeProperty: k => values.delete(k)
   }},
   querySelector: () => present ? bar : null
  },
  render() {},
  welcome() {welcomes++;}
 };
 if (withObserver) context.ResizeObserver = class {
  constructor(fn) {this.notify = fn;observers.push(this);}
  observe(target) {this.target = target;}
  disconnect() {this.disconnected = true;}
 };
 vm.createContext(context);
 vm.runInContext(source, context);
 return {context, values, observers, setHeight: n => height = n, exit: () => present = false, writes: () => writes, welcomes: () => welcomes};
}

test('wrapped command controls reserve their measured height without a resize feedback loop', () => {
 const h = layout();
 assert.equal(h.values.get('--command-height'), '68px');
 h.setHeight(151.6);h.observers[0].notify();
 assert.equal(h.values.get('--command-height'), '152px');
 const writes = h.writes();h.observers[0].notify();
 assert.equal(h.writes(), writes);
 h.context.render();
 assert.equal(h.observers[0].disconnected, true);
 assert.equal(h.observers.length, 2);
 h.exit();h.context.render();
 assert.equal(h.observers[1].disconnected, true);
 assert.equal(h.values.has('--command-height'), false);
});

test('the command surface is measured even without ResizeObserver support', () => {
 const h = layout(false);
 assert.equal(h.values.get('--command-height'), '68px');
 h.setHeight(82);h.context.render();
 assert.equal(h.values.get('--command-height'), '82px');
});

test('returning to the lobby releases measurements and ignores detached bar callbacks', () => {
 const h = layout();
 h.context.welcome();
 assert.equal(h.welcomes(), 1);
 assert.equal(h.observers[0].disconnected, true);
 assert.equal(h.values.has('--command-height'), false);
 h.observers[0].notify();
 assert.equal(h.values.has('--command-height'), false);
});

test('expanding the battle log preserves the duel and escapes card/action text', () => {
 const h = controller();
 h.run("legacyStart(0);game.log.push({turn:3,text:'<b>public action</b>'});render()");
 assert.match(h.el('#app').innerHTML, /aria-label="Open battle log"/);
 const before = h.run('JSON.stringify(game)');
 h.run('battleLog()');
 assert.equal(h.el('#dialog').open, true);
 assert.match(h.el('#dialog-content').innerHTML, /&lt;b&gt;public action&lt;\/b&gt;/);
 assert.equal(h.run('JSON.stringify(game)'), before);
});
