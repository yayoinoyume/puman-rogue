/* 无浏览器跑 game-v2 的 PumanAgentAPI：去掉末尾 UI 初始化，用最小 DOM stub */
const fs = require('fs');
const vm = require('vm');

const html = fs.readFileSync(require('path').join(__dirname, '../index.html'), 'utf8');
const m = html.match(/<script>([\s\S]*)<\/script>/);
if (!m) throw new Error('找不到内联脚本');
let code = m[1];
const before = code.length;
code = code.replace(/initArenaRuns\(\);\s*renderAll\(\);\s*\}\)\(\);\s*$/, '})();');
console.log('script bytes', before, 'patched', code.length, 'changed', before !== code.length);

function makeEl() {
  const el = {
    value: '20261129', textContent: '', innerHTML: '', className: '', style: {}, dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    addEventListener() {}, removeEventListener() {}, appendChild() {}, remove() {}, focus() {}, click() {},
    querySelector() { return makeEl(); }, querySelectorAll() { return []; }, closest() { return null; },
    getContext() { return null; }, getBoundingClientRect() { return { left: 0, top: 0, width: 0, height: 0 }; }
  };
  return el;
}
const document = {
  querySelector() { return makeEl(); }, querySelectorAll() { return []; },
  createElement() { return makeEl(); }, body: makeEl(), documentElement: makeEl(),
  addEventListener() {}, removeEventListener() {}
};
const sandbox = {
  console, document, localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
  setTimeout, clearTimeout, setInterval, clearInterval,
  requestAnimationFrame() { return 0; }, cancelAnimationFrame() {},
  matchMedia() { return { matches: false, addListener() {}, addEventListener() {} }; },
  location: { search: '', href: 'file:///index.html' },
  navigator: { userAgent: 'node' },
  AudioContext: function () { return { createOscillator() { return { connect() {}, start() {}, stop() {}, frequency: { value: 0 } }; }, createGain() { return { connect() {}, gain: { value: 0 } }; }, destination: {}, currentTime: 0, resume() {} }; },
  URLSearchParams, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Error, Map, Set, Promise
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.self = sandbox;

vm.createContext(sandbox);
try {
  vm.runInContext(code, sandbox, { filename: 'game-v2.js', timeout: 15000 });
} catch (e) {
  console.error('EXEC FAIL', e.message);
  console.error(e.stack.split('\n').slice(0, 5).join('\n'));
  process.exit(2);
}
const API = sandbox.PumanAgentAPI || (sandbox.window && sandbox.window.PumanAgentAPI);
console.log('API', API ? Object.keys(API) : 'MISSING');
if (!API) process.exit(3);
const s = API.createSession({ seed: 12345, agentName: 'TestA' });
console.log('session', s);
const obs = API.getObservation(s.sessionId);
console.log('phase', obs.phase, 'hand', obs.hand.length, 'coins', obs.coins, 'leaderboard', obs.leaderboard ? 'yes' : 'no');
const legal = API.getLegalActions(s.sessionId);
console.log('legal', legal);
const pv = API.previewPlacement(s.sessionId, { handIndex: 0, x: obs.board.activeCells[0].x, y: obs.board.activeCells[0].y, rot: 0 });
console.log('preview', pv.ok, pv.total);
const st = API.step(s.sessionId, { type: 'settle', thought: 'test settle' }, s.token);
console.log('step ok', st.ok, 'phase', st.observation && st.observation.phase);
