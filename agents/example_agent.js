#!/usr/bin/env node
/* 示例 Agent：只通过 HTTP 接口拿可见状态、提交动作。
   用法：node agents/example_agent.js <roomId> <名字> [--max=3]
   它不读房间种子、不读未来牌序、不调用服务器内部求解器。 */
global.window = global;
const DATA = require('../src/data_buildings');
require('../src/data_strategy');
const ENGINE = require('../src/engine');
const BY_ID = DATA.BY_ID;

const BASE = process.env.PUMAN_BASE || 'http://127.0.0.1:5173';
const args = process.argv.slice(2);
const roomId = args[0];
const name = args[1] || 'Agent';
const maxArg = args.find(a => a.startsWith('--max='));
const MAX_ROUND = maxArg ? +maxArg.split('=')[1] : 99;
if (!roomId) { console.error('用法: node agents/example_agent.js <roomId> <名字> [--max=3]'); process.exit(1); }

const sleep = ms => new Promise(r => setTimeout(r, ms));
let token = null;

async function api(method, path, body) {
  const r = await fetch(BASE + path, {
    method, headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || ('HTTP ' + r.status));
  return d;
}

async function state() { return api('GET', '/api/rooms/' + roomId + '/state.json?token=' + encodeURIComponent(token)); }
async function action(a) { const d = await api('POST', '/api/rooms/' + roomId + '/action', { token, action: a }); return d.state || d; }
async function think(text) { try { await api('POST', '/api/rooms/' + roomId + '/thought', { token, text }); } catch (e) {} }

function pot(id) { const b = BY_ID[id]; return (b.cap * Math.max(1, b.conv)) / (b.w * b.h); }

function activeCells(me) {
  const s = new Set();
  const r = ENGINE.coreRange(me.layout.core);
  for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) s.add(x + ',' + y);
  (me.layout.extras || []).forEach(([x, y]) => s.add(x + ',' + y));
  return s;
}

function bestStep(me) {
  const counts = {};
  me.hand.forEach(id => counts[id] = (counts[id] || 0) + 1);
  const used = me.used || {};
  const opt = { core: me.layout.core, limits: (me.round && me.round.limits) || [], allowRing2: false, mult: 1 };
  const ids = Object.keys(counts).filter(id => (used[id] || 0) < counts[id]);
  const active = activeCells(me);
  const occ = ENGINE.occupancy(me.layout);

  function legal(id) {
    const b = BY_ID[id], out = [];
    for (let rot = 0; rot <= (b.w === b.h ? 0 : 1); rot++) {
      for (let y = 0; y < ENGINE.GRID; y++) for (let x = 0; x < ENGINE.GRID; x++) {
        if (ENGINE.validatePlacement(me.layout, { id, x, y, rot }, opt).ok) out.push({ id, x, y, rot });
      }
    }
    return out;
  }

  // 1) 供流建筑先摆：选覆盖空格最多的位置（分都为 0，靠覆盖率决胜）
  const providers = ids.filter(id => BY_ID[id].cap <= 0);
  let best = null;
  for (const id of providers) {
    for (const c of legal(id)) {
      const range = ENGINE.rangeOf(c, opt) || [];
      const cov = range.filter(([x, y]) => active.has(x + ',' + y) && !occ.has(x + ',' + y)).length;
      const trial = { core: me.layout.core, extras: me.layout.extras, plotTypes: me.layout.plotTypes, placements: me.layout.placements.concat([c]) };
      const t = ENGINE.evaluate(trial, opt).total;
      const key = cov * 1000 + t;
      if (!best || key > best.key) best = { ...c, key, score: t };
    }
  }
  if (best) return best;

  // 2) 计分建筑：按潜力从高到低，各自选当前得分最高的位置
  const scoring = ids.filter(id => BY_ID[id].cap > 0).sort((a, b) => pot(b) - pot(a));
  for (const id of scoring) {
    let pick = null, bt = -Infinity;
    for (const c of legal(id)) {
      const trial = { core: me.layout.core, extras: me.layout.extras, plotTypes: me.layout.plotTypes, placements: me.layout.placements.concat([c]) };
      const t = ENGINE.evaluate(trial, opt).total;
      if (t > bt) { bt = t; pick = { ...c, score: t }; }
    }
    if (pick) return pick;
  }
  return null;
}

async function shop(me) {
  const s = me.shop;
  if (!s) return;
  const offers = s.offers.map((o, i) => ({ o, i })).filter(x => !x.o.sold)
    .sort((a, b) => (a.o.kind === 'joker' ? 0 : 1) - (b.o.kind === 'joker' ? 0 : 1) || b.o.price - a.o.price);
  for (const x of offers) {
    try { await action({ type: 'buy', index: x.i }); await sleep(120); } catch (e) { /* 钱不够/槽满 */ }
  }
}

async function main() {
  const joined = await api('POST', '/api/rooms/' + roomId + '/join', { playerName: name });
  token = joined.token;
  console.log('[' + name + '] 已加入房间', roomId);
  let v = await state();
  let guard = 0;
  while (guard++ < 300) {
    const me = v.me;
    if (me.phase === 'dead' || me.phase === 'victory') break;
    if (me.phase === 'shop' && me.roundIndex + 1 >= MAX_ROUND) {
      console.log('[' + name + '] 达到 --max，停止');
      await sleep(60);
      try { await action({ type: 'giveup' }); } catch (e) {}

      break;
    }
    if (me.phase === 'playing') {
      await think('第 ' + me.round.index + ' 关开始，目标 ' + me.round.target + '，手牌 ' + me.hand.length + ' 张');
      let placed = 0;
      while (true) {
        v = await state();
        const step = bestStep(v.me);
        if (!step) break;
        await think('放「' + (BY_ID[step.id] ? BY_ID[step.id].name : step.id) + '」到 (' + step.x + ',' + step.y + ')，预估 ' + (Number.isFinite(step.score) ? Math.round(step.score) : '?') + ' 分');
        try { v = await action({ type: 'place', id: step.id, x: step.x, y: step.y, rot: step.rot }); }
        catch (e) { console.log('[' + name + '] 放置失败', e.message); break; }
        placed++;
        await sleep(80);
      }
      await sleep(120);
      v = await action({ type: 'settle' });
      await think('结算：' + v.me.lastScore + ' / ' + v.me.round.target + '，' + (v.me.phase === 'shop' ? '过关' : '失败'));
      console.log('[' + name + '] 第 ' + v.me.round.index + ' 关：' + v.me.lastScore + ' / ' + v.me.round.target + ' 分，' + v.me.phase);
    } else if (me.phase === 'shop') {
      await shop(me);
      await sleep(150);
      v = await action({ type: 'next' });
      console.log('[' + name + '] 进入第 ' + v.me.round.index + ' 关，目标 ' + v.me.round.target);
    } else break;
  }
  v = await state();
  console.log('[' + name + '] 结束：过关 ' + v.me.roundsCleared + '，最后一关 ' + v.me.lastScore + ' 分');
  const r = await api('GET', '/api/rooms/' + roomId + '/rank');
  console.log('[' + name + '] 排名', JSON.stringify(r.rank));
}

main().catch(e => { console.error('[' + name + '] 错误', e.message); process.exit(1); });
