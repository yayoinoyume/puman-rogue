/* game-v2 LLM 观战服务器：两个 Agent 自动对局 + 局域网观战页 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { loadGameV2 } = require('./src/gv2_harness');

const PORT = Number(process.env.PORT || 5180);
const SEED = Number(process.env.SEED || 20261129);
const MODEL = process.env.PUMAN_MODEL || 'group/hy4-flash';
const REASONING = process.env.PUMAN_REASONING || 'high';
const BASE = process.env.MAGPIE_BASE || 'https://magpie.yayoi.uk/v1';
const MAX_STEPS = Number(process.env.MAX_STEPS || 600);

function loadKey() {
  if (process.env.MAGPIE_API_KEY) return process.env.MAGPIE_API_KEY;
  const d = JSON.parse(fs.readFileSync('/root/.pi/agent/models.json', 'utf8'));
  return d.providers.cpamp.apiKey;
}
const KEY = loadKey();

function extractObj(html, name) {
  const i = html.indexOf('const ' + name + ' =');
  if (i < 0) return {};
  const start = html.indexOf('{', i);
  if (start < 0) return {};
  let depth = 0, end = start;
  for (; end < html.length; end++) {
    if (html[end] === '{') depth++;
    else if (html[end] === '}') { depth--; if (depth === 0) { end++; break; } }
  }
  try { return JSON.parse(html.slice(start, end)); } catch (e) { return {}; }
}

const API = loadGameV2();
const htmlSrc = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
function extractArr(html, name) {
  const i = html.indexOf('const ' + name + ' =');
  if (i < 0) return [];
  const start = html.indexOf('[', i);
  if (start < 0) return [];
  let depth = 0, end = start;
  for (; end < html.length; end++) {
    if (html[end] === '[') depth++;
    else if (html[end] === ']') { depth--; if (depth === 0) { end++; break; } }
  }
  try { return require('vm').runInNewContext('(' + html.slice(start, end) + ')', {}, { timeout: 1000 }); } catch (e) { return []; }
}

const ASSETS = { B_ICONS: extractObj(htmlSrc, 'B_ICONS'), ASSETS_B: extractObj(htmlSrc, 'ASSETS_B'), ASSETS_J: extractObj(htmlSrc, 'ASSETS_J'), BUILDINGS: extractArr(htmlSrc, 'BUILDINGS') };

const state = {
  seed: SEED, model: MODEL, reasoning: REASONING, running: true, startedAt: Date.now(),
  steps: 0, log: [], players: {
    A: { name: 'AgentA', obs: null, thought: '', lastAction: '', steps: 0, done: false },
    B: { name: 'AgentB', obs: null, thought: '', lastAction: '', steps: 0, done: false }
  }
};

function addLog(agent, text, thought) {
  state.log.push({ t: Date.now(), agent, text, thought: thought || '' });
  if (state.log.length > 400) state.log.shift();
}

async function llm(messages, maxTokens) {
  const r = await fetch(BASE + '/chat/completions', {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MODEL, messages, max_tokens: maxTokens || 1200, temperature: 0.7, reasoning_effort: REASONING })
  });
  const d = await r.json();
  if (!r.ok) throw new Error('LLM ' + r.status + ' ' + JSON.stringify(d).slice(0, 300));
  const m = d.choices && d.choices[0] && d.choices[0].message;
  return (m && m.content) || '';
}

function parseAction(text) {
  if (!text) return null;
  const cleaned = text.replace(/^\s*```(?:json)?/i, '').replace(/```\s*$/, '');
  const m = cleaned.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]); } catch (e) { return null; }
}

function topPreviews(id, obs, limit) {
  const out = [];
  for (let hi = 0; hi < obs.hand.length; hi++) {
    const c = obs.hand[hi];
    if (c.kind !== 'building') continue;
    const rots = c.w === c.h ? [0] : [0, 1];
    for (const cell of obs.board.activeCells) {
      for (const rot of rots) {
        const pv = API.previewPlacement(id, { handIndex: hi, x: cell.x, y: cell.y, rot });
        if (pv && pv.ok) out.push({ handIndex: hi, x: cell.x, y: cell.y, rot, total: pv.total });
      }
    }
  }
  out.sort((a, b) => b.total - a.total);
  return out.slice(0, limit || 12);
}

function promptFor(obs) {
  const slim = {
    phase: obs.phase, stageNumber: obs.stageNumber, blindName: obs.blindName, isBoss: obs.isBoss,
    coins: obs.coins, targetScore: obs.targetScore, stageScore: obs.stageScore, totalRunScore: obs.totalRunScore,
    settlesLeft: obs.settlesLeft, rerollsLeft: obs.rerollsLeft,
    limits: obs.limits, jokers: (obs.jokers || []).map(j => ({ name: j.name, ability: j.ability })),
    hand: (obs.hand || []).map(c => ({ handIndex: c.handIndex, kind: c.kind, id: c.id, name: c.name, w: c.w, h: c.h, cap: c.cap, conv: c.conv, ability: c.ability })),
    board: { core: obs.board.core, extras: obs.board.extras, placements: obs.board.placements, activeCells: obs.board.activeCells },
    preview: obs.preview
  };
  return '当前状态：\n' + JSON.stringify(slim);
}

const SYSTEM = '你在玩《铺满全城》：把建筑摆到棋盘上吃客流，结算分达到目标就过关。\n' +
  '只输出一个 JSON 动作对象，不要解释、不要 Markdown、不要代码围栏。\n' +
  '常用动作：\n' +
  '{"type":"place_building","handIndex":0,"x":2,"y":2,"rot":0,"thought":"..."}\n' +
  '{"type":"settle","thought":"..."}\n' +
  '优先从候选里挑总分最高的位置；没有可放的就 settle。';

async function runAgent(key) {
  const p = state.players[key];
  const sess = API.createSession({ seed: SEED, agentName: p.name });
  p.token = sess.token;
  let failures = 0;
  while (state.running && state.steps < MAX_STEPS) {
    let obs;
    try { obs = API.getObservation(sess.sessionId); } catch (e) { break; }
    p.obs = obs;
    if (obs.phase === 'gameover' || obs.phase === 'victory') { p.done = true; break; }
    if (obs.phase === 'shop') {
      const st = API.step(sess.sessionId, { type: 'leave_shop', thought: '先不买，进入下一关' }, p.token);
      p.steps++; state.steps++;
      if (st.ok) addLog(key, '离开商店');
      continue;
    }
    if (obs.phase === 'event') {
      const st = API.step(sess.sessionId, { type: 'choose_event', index: 0, thought: '选第一个' }, p.token);
      p.steps++; state.steps++;
      if (st.ok) addLog(key, '选择事件 #1');
      continue;
    }
    const previews = topPreviews(sess.sessionId, obs, 12);
    let action = null, lastErr = '';
    for (let attempt = 0; attempt < 3 && !action; attempt++) {
      let text = '';
      try {
        text = await llm([
          { role: 'system', content: SYSTEM },
          { role: 'user', content: promptFor(obs) + '\n\n候选（预估总分降序）：\n' + JSON.stringify(previews) + (lastErr ? '\n\n上次被拒绝：' + lastErr : '') }
        ], 1200);
      } catch (e) { lastErr = e.message; continue; }
      action = parseAction(text);
      if (!action) lastErr = '输出不是合法 JSON';
    }
    if (!action) { failures++; addLog(key, 'LLM 没有返回合法动作，重试'); if (failures > 3) break; continue; }
    const st = API.step(sess.sessionId, action, p.token);
    p.thought = action.thought || '';
    p.lastAction = action.type;
    p.steps++; state.steps++;
    addLog(key, (st.ok ? '✓ ' : '✗ ') + action.type + (action.thought ? '：' + action.thought : ''), action.thought);
    if (!st.ok) { failures++; addLog(key, '拒绝：' + (st.error || '')); } else failures = 0;
  }
  p.done = true;
  p.obs = API.getObservation(sess.sessionId);
  addLog(key, '对局结束');
}

function viewObs(o) {
  if (!o) return null;
  return {
    phase: o.phase, stageNumber: o.stageNumber, blindName: o.blindName, isBoss: o.isBoss,
    coins: o.coins, targetScore: o.targetScore, stageScore: o.stageScore, totalRunScore: o.totalRunScore,
    settlesLeft: o.settlesLeft, limits: o.limits,
    board: o.board, hand: o.hand, jokers: (o.jokers || []).map(j => ({ name: j.name })),
    shop: o.shop ? { buildings: o.shop.buildings, jokers: o.shop.jokers, relics: o.shop.relics } : null,
    event: o.event ? { title: o.event.title, choices: o.event.choices } : null,
    preview: o.preview
  };
}

function publicState() {
  return {
    seed: state.seed, model: state.model, reasoning: state.reasoning, running: state.running,
    steps: state.steps, startedAt: state.startedAt, log: state.log.slice(-120),
    players: Object.keys(state.players).map(k => {
      const p = state.players[k];
      return { key: k, name: p.name, thought: p.thought, lastAction: p.lastAction, steps: p.steps, done: p.done, obs: viewObs(p.obs) };
    })
  };
}

const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://localhost');
  if (u.pathname === '/api/state') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
    return res.end(JSON.stringify(publicState()));
  }
  if (u.pathname === '/api/assets') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
    return res.end(JSON.stringify(ASSETS));
  }
  if (u.pathname === '/' || u.pathname === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(fs.readFileSync(path.join(__dirname, 'public/gv2_watch.html')));
  }
  res.writeHead(404); res.end('Not Found');
});

server.listen(PORT, '0.0.0.0', () => {
  const os = require('os');
  const lan = [];
  Object.values(os.networkInterfaces()).forEach(list => (list || []).forEach(n => { if (n.family === 'IPv4' && !n.internal) lan.push(n.address); }));
  console.log('观战: http://localhost:' + PORT);
  lan.forEach(ip => console.log('局域网: http://' + ip + ':' + PORT));
  console.log('seed', SEED, 'model', MODEL, 'reasoning', REASONING);
  Promise.all([runAgent('A'), runAgent('B')]).then(() => {
    state.running = false;
    console.log('对局结束，steps=' + state.steps);
  }).catch(e => { console.error(e); state.running = false; });
});
