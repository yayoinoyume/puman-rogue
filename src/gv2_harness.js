/* 无浏览器运行 game-v2（index.html）的 PumanAgentAPI */
const fs = require('fs');
const vm = require('vm');
const path = require('path');

let cached = null;

function makeEl() {
  return {
    value: '20261129', textContent: '', innerHTML: '', className: '', style: {}, dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    addEventListener() {}, removeEventListener() {}, appendChild() {}, remove() {}, focus() {}, click() {},
    querySelector() { return makeEl(); }, querySelectorAll() { return []; }, closest() { return null; },
    getContext() { return null; }, getBoundingClientRect() { return { left: 0, top: 0, width: 0, height: 0 }; }
  };
}

function loadGameV2(file) {
  if (cached) return cached;
  const target = file || path.join(__dirname, '../index.html');
  const html = fs.readFileSync(target, 'utf8');
  const m = html.match(/<script>([\s\S]*)<\/script>/);
  if (!m) throw new Error('找不到内联脚本');
  let code = m[1];
  // 去掉页面末尾的 UI 初始化（需要真实 DOM）
  code = code.replace(/initArenaRuns\(\);\s*renderAll\(\);\s*\}\)\(\);\s*$/, '})();');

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
    AudioContext: function () {
      return {
        createOscillator() { return { connect() {}, start() {}, stop() {}, frequency: { value: 0 } }; },
        createGain() { return { connect() {}, gain: { value: 0 } }; },
        destination: {}, currentTime: 0, resume() {}
      };
    },
    URLSearchParams, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Error, Map, Set, Promise
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: 'game-v2.js', timeout: 20000 });
  const API = sandbox.PumanAgentAPI;
  if (!API) throw new Error('PumanAgentAPI 未导出');
  cached = API;
  return API;
}

module.exports = { loadGameV2 };
