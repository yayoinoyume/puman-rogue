#!/usr/bin/env node
/* 两个 LLM Agent 玩 game-v2：通过 PumanAgentAPI，无浏览器。
   用法：node agents/llm_agent_gv2.js [--steps=6] [--seed=20261129] [--model=group/hy4-flash] */
const fs = require('fs');
const path = require('path');
const { loadGameV2 } = require('../src/gv2_harness');

const args = process.argv.slice(2);
const arg = (k, d) => { const a = args.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const STEPS = Number(arg('steps', 6));
const SEED = Number(arg('seed', 20261129));
const MODEL = arg('model', process.env.PUMAN_MODEL || 'group/hy4-flash');
const BASE = process.env.MAGPIE_BASE || 'https://magpie.yayoi.uk/v1';
const REASONING = arg('reasoning', 'high');

function loadKey() {
  if (process.env.MAGPIE_API_KEY) return process.env.MAGPIE_API_KEY;
  try {
    const d = JSON.parse(fs.readFileSync('/root/.pi/agent/models.json', 'utf8'));
    return d.providers.cpamp.apiKey;
  } catch (e) { throw new Error('没有 MAGPIE_API_KEY'); }
}
const KEY = loadKey();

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

function topPreviews(API, id, obs, limit) {
  const out = [];
  for (let hi = 0; hi < obs.hand.length; hi++) {
    const c = obs.hand[hi];
    if (c.kind !== 'building') continue;
    const rots = c.w === c.h ? [0] : [0, 1];
    for (const cell of obs.board.activeCells) {
      for (const rot of rots) {
        const pv = API.previewPlacement(id, { handIndex: hi, x: cell.x, y: cell.y, rot });
        if (pv && pv.ok) out.push({ handIndex: hi, x: cell.x, y: cell.y, rot, total: pv.total, gain: pv.total - (obs.preview ? obs.preview.total : 0) });
      }
    }
  }
  out.sort((a, b) => b.total - a.total);
  return out.slice(0, limit || 12);
}

function obsForPrompt(obs) {
  return {
    phase: obs.phase, stageNumber: obs.stageNumber, isBoss: obs.isBoss, blindName: obs.blindName,
    coins: obs.coins, targetScore: obs.targetScore, stageScore: obs.stageScore, totalRunScore: obs.totalRunScore,
    settlesLeft: obs.settlesLeft, rerollsLeft: obs.rerollsLeft, handSize: obs.handSize,
    limits: obs.limits, jokers: (obs.jokers || []).map(j => ({ name: j.name, ability: j.ability })),
    hand: (obs.hand || []).map(c => ({ handIndex: c.handIndex, kind: c.kind, id: c.id, name: c.name, theme: c.theme, w: c.w, h: c.h, cap: c.cap, conv: c.conv, ability: c.ability })),
    board: { core: obs.board.core, extras: obs.board.extras, placements: obs.board.placements, activeCells: obs.board.activeCells },
    preview: obs.preview,
    shop: obs.shop ? { coins: obs.coins, buildings: obs.shop.buildings, jokers: obs.shop.jokers, actions: obs.shop.actions, upgrades: obs.shop.upgrades, relics: obs.shop.relics } : null,
    event: obs.event ? { title: obs.event.title, choices: obs.event.choices } : null
  };
}

function systemPrompt() {
  return '你在玩《铺满全城》：每关把建筑摆到棋盘上吃客流，结算分达到目标就过关。\n' +
    '只输出一个 JSON 动作对象，不要输出解释、Markdown 或代码围栏。\n' +
    '可用动作：\n' +
    '- {"type":"place_building","handIndex":0,"x":2,"y":2,"rot":0,"thought":"..."} 摆放建筑\n' +
    '- {"type":"play_action_card","handIndex":0,"targetX":2,"targetY":2,"thought":"..."} 打出功能牌（可选）\n' +
    '- {"type":"move_building","fromX":2,"fromY":2,"toX":3,"toY":3,"thought":"..."} 移动\n' +
    '- {"type":"recall_building","x":2,"y":2} 收回\n' +
    '- {"type":"settle","thought":"..."} 结算本轮\n' +
    '- {"type":"leave_shop","thought":"..."} 离开商店\n' +
    '- {"type":"choose_event","index":0,"thought":"..."} 选事件\n' +
    '优先从 preview 列表里挑收益最高的位置；没有可放的就 settle。';
}

async function runOne(API, sess, name, steps) {
  const log = [];
  for (let i = 0; i < steps; i++) {
    const obs = API.getObservation(sess.sessionId);
    if (obs.phase === 'gameover' || obs.phase === 'victory') break;
    if (obs.phase === 'shop') {
      const st = API.step(sess.sessionId, { type: 'leave_shop', thought: '先不买，进入下一关' }, sess.token);
      log.push({ i, phase: 'shop', action: 'leave_shop', ok: st.ok, score: obs.stageScore });
      continue;
    }
    if (obs.phase === 'event') {
      const st = API.step(sess.sessionId, { type: 'choose_event', index: 0, thought: '选第一个' }, sess.token);
      log.push({ i, phase: 'event', action: 'choose_event', ok: st.ok });
      continue;
    }
    const previews = topPreviews(API, sess.sessionId, obs, 12);
    const prompt = '当前状态：\n' + JSON.stringify(obsForPrompt(obs)) + '\n\n候选摆法（按预估总分降序）：\n' + JSON.stringify(previews);
    let action = null, lastErr = '';
    for (let attempt = 0; attempt < 2 && !action; attempt++) {
      const text = await llm([
        { role: 'system', content: systemPrompt() },
        { role: 'user', content: prompt + (lastErr ? ('\n\n上一次动作被拒绝：' + lastErr) : '') }
      ], 1200);
      action = parseAction(text);
      if (!action) lastErr = '输出不是合法 JSON';
    }
    if (!action) { log.push({ i, error: 'LLM 没有返回合法动作' }); break; }
    const st = API.step(sess.sessionId, action, sess.token);
    log.push({ i, action: action.type, thought: action.thought || '', ok: st.ok, error: st.error || '', score: st.observation ? st.observation.stageScore : obs.stageScore });
    console.log('[' + name + '] ' + i + ' ' + action.type + ' ok=' + st.ok + ' score=' + (st.observation ? st.observation.stageScore : obs.stageScore) + '/' + obs.targetScore + (action.thought ? ' | ' + action.thought.slice(0, 80) : ''));
  }
  const obs = API.getObservation(sess.sessionId);
  return { name, stage: obs.stageNumber, score: obs.stageScore, total: obs.totalRunScore, phase: obs.phase, log };
}

(async () => {
  const API = loadGameV2();
  const A = API.createSession({ seed: SEED, agentName: 'AgentA' });
  const B = API.createSession({ seed: SEED, agentName: 'AgentB' });
  console.log('seed', SEED, 'model', MODEL, 'reasoning', REASONING, 'steps', STEPS);
  const ra = await runOne(API, A, 'A', STEPS);
  const rb = await runOne(API, B, 'B', STEPS);
  console.log('--- result ---');
  console.log(JSON.stringify({ A: { stage: ra.stage, score: ra.score, total: ra.total, phase: ra.phase }, B: { stage: rb.stage, score: rb.score, total: rb.total, phase: rb.phase } }, null, 2));
  fs.writeFileSync(path.join(__dirname, '../test/llm_run.json'), JSON.stringify({ seed: SEED, model: MODEL, a: ra, b: rb }, null, 2));
})().catch(e => { console.error(e); process.exit(1); });
