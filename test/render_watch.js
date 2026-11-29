/* 用极简 DOM stub 跑 watch.js，确认「事件」面板能渲染出内容 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

global.window = global;
require('../src/data_buildings');
global.GameEngine = require('../src/engine');
global.__ICONS__ = {};

const els = {};
function makeEl(sel) {
  return {
    innerHTML: '', textContent: '', dataset: {},
    classList: { toggle() {}, add() {}, remove() {} },
    style: {}
  };
}
const doc = {
  querySelector(sel) { if (!els[sel]) els[sel] = makeEl(sel); return els[sel]; },
  querySelectorAll() { return []; },
  addEventListener() {},
  body: { innerHTML: '' }
};
global.document = doc;
global.location = { search: '?room=test' };
let esInstance = null;
global.EventSource = class { constructor() { esInstance = this; } };

const code = fs.readFileSync(path.join(__dirname, '../public/watch.js'), 'utf8');
vm.runInThisContext(code, { filename: 'watch.js' });

const payload = JSON.parse(fs.readFileSync(process.argv[2] || '/tmp/watch.json', 'utf8'));
if (!esInstance) throw new Error('EventSource 没有创建');
try { esInstance.onmessage({ data: JSON.stringify(payload) }); } catch (e) { console.error('onmessage threw', e); }
console.log('els keys', Object.keys(els));

const tab = els['#tabBody'].innerHTML;
const players = els['#players'].innerHTML;
console.log('players html length', players.length);
console.log('tabBody html length', tab.length);
console.log('tabBody head:', tab.slice(0, 160).replace(/\s+/g, ' '));
if (!tab.length) process.exit(2);
