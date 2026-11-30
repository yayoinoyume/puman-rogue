/* game-v2 页面 + /api/llm 代理：观战界面完全使用页面自身 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT || 5180);
const MODEL = process.env.PUMAN_MODEL || 'group/hy4-flash';
const REASONING = process.env.PUMAN_REASONING || 'high';
const BASE = process.env.MAGPIE_BASE || 'https://magpie.yayoi.uk/v1';
const INDEX = path.join(__dirname, 'index.html');
const KEY = (() => {
  if (process.env.MAGPIE_API_KEY) return process.env.MAGPIE_API_KEY;
  const d = JSON.parse(fs.readFileSync('/root/.pi/agent/models.json', 'utf8'));
  return d.providers.cpamp.apiKey;
})();

const SYSTEM = '你在玩《铺满全城》：把建筑摆到棋盘上吃客流，结算分达到目标就过关。\n' +
  '只输出一个 JSON 动作对象，不要解释、不要 Markdown、不要代码围栏。\n' +
  '常用动作：\n' +
  '{"type":"place_building","handIndex":0,"x":2,"y":2,"rot":0,"thought":"..."}\n' +
  '{"type":"settle","thought":"..."}\n' +
  '优先从候选里挑总分最高的位置；没有可放的就 settle。';

function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function parseAction(text) {
  if (!text) return null;
  const cleaned = text.replace(/^\s*```(?:json)?/i, '').replace(/```\s*$/, '');
  const m = cleaned.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]); } catch (e) { return null; }
}

function promptFor(obs, previews) {
  const slim = {
    phase: obs.phase, stageNumber: obs.stageNumber, blindName: obs.blindName, isBoss: obs.isBoss,
    coins: obs.coins, targetScore: obs.targetScore, stageScore: obs.stageScore, totalRunScore: obs.totalRunScore,
    settlesLeft: obs.settlesLeft, rerollsLeft: obs.rerollsLeft,
    limits: obs.limits, jokers: (obs.jokers || []).map(j => ({ name: j.name, ability: j.ability })),
    hand: (obs.hand || []).map(c => ({ handIndex: c.handIndex, kind: c.kind, id: c.id, name: c.name, w: c.w, h: c.h, cap: c.cap, conv: c.conv, ability: c.ability })),
    board: { core: obs.board.core, extras: obs.board.extras, placements: obs.board.placements, activeCells: obs.board.activeCells },
    preview: obs.preview
  };
  return '当前状态：\n' + JSON.stringify(slim) + '\n\n候选（预估总分降序）：\n' + JSON.stringify(previews || []);
}

async function llm(messages, maxTokens) {
  const r = await fetch(BASE + '/chat/completions', {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MODEL, messages, max_tokens: maxTokens || 1200, temperature: 0.7, reasoning_effort: REASONING }),
    signal: AbortSignal.timeout(90000)
  });
  const d = await r.json();
  if (!r.ok) throw new Error('LLM ' + r.status + ' ' + JSON.stringify(d).slice(0, 300));
  const m = d.choices && d.choices[0] && d.choices[0].message;
  return (m && m.content) || '';
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost');
  if (u.pathname === '/' || u.pathname === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(fs.readFileSync(INDEX));
  }
  if (u.pathname === '/api/health') return json(res, 200, { ok: true, model: MODEL, reasoning: REASONING });
  if (u.pathname === '/api/llm' && req.method === 'POST') {
    const chunks = [];
    req.on('data', c => { chunks.push(c); if (chunks.reduce((n, b) => n + b.length, 0) > 2e6) req.destroy(); });
    req.on('end', async () => {
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
        if (!body.obs) return json(res, 400, { error: 'missing obs' });
        const text = await llm([
          { role: 'system', content: SYSTEM },
          { role: 'user', content: promptFor(body.obs, body.previews) }
        ], 1200);
        const action = parseAction(text);
        if (!action) return json(res, 502, { error: '模型没有返回合法 JSON', raw: text.slice(0, 400) });
        return json(res, 200, { action });
      } catch (e) {
        return json(res, 500, { error: e.message });
      }
    });
    return;
  }
  res.writeHead(404); res.end('Not Found');
});

server.listen(PORT, '0.0.0.0', () => {
  const os = require('os');
  const lan = [];
  Object.values(os.networkInterfaces()).forEach(list => (list || []).forEach(n => { if (n.family === 'IPv4' && !n.internal) lan.push(n.address); }));
  console.log('game-v2 观战: http://localhost:' + PORT + '/?llm=1');
  lan.forEach(ip => console.log('局域网: http://' + ip + ':' + PORT + '/?llm=1'));
  console.log('model', MODEL, 'reasoning', REASONING);
});
