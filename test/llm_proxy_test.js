const { loadGameV2 } = require('../src/gv2_harness');
const API = loadGameV2();
const s = API.createSession({ seed: 42, agentName: 'T' });
const obs = API.getObservation(s.sessionId);
const previews = [];
for (let hi = 0; hi < obs.hand.length; hi++) {
  const c = obs.hand[hi];
  if (c.kind !== 'building') continue;
  for (const cell of obs.board.activeCells) for (const rot of (c.w === c.h ? [0] : [0, 1])) {
    const pv = API.previewPlacement(s.sessionId, { handIndex: hi, x: cell.x, y: cell.y, rot });
    if (pv && pv.ok) previews.push({ handIndex: hi, x: cell.x, y: cell.y, rot, total: pv.total });
  }
}
previews.sort((a, b) => b.total - a.total);
(async () => {
  const r = await fetch('http://127.0.0.1:5180/api/llm', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ obs, previews: previews.slice(0, 5) })
  });
  console.log('status', r.status);
  console.log(JSON.stringify(await r.json()).slice(0, 500));
})();
