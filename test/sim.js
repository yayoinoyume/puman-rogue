const { Room, DATA, ENGINE } = require('../src/game');
const BY_ID = DATA.BY_ID;

function pot(id) { const b = BY_ID[id]; return (b.cap * Math.max(1, b.conv)) / (b.w * b.h); }

function greedyPlace(room, p) {
  const opts = { core: p.layout.core, limits: p.roundCfg.limits.slice(), allowRing2: false, mult: 1 };
  const max = {}; p.hand.forEach(id => max[id] = (max[id] || 0) + 1);
  const used = {};
  const order = p.hand.slice().sort((a, b) => {
    const pa = BY_ID[a].cap <= 0 ? 1 : 0, pb = BY_ID[b].cap <= 0 ? 1 : 0;
    if (pa !== pb) return pb - pa;
    return pot(b) - pot(a);
  });
  for (const id of order) {
    if ((used[id] || 0) >= max[id]) continue;
    const b = BY_ID[id];
    let best = null, bt = -1;
    for (let rot = 0; rot <= (b.w === b.h ? 0 : 1); rot++) {
      for (let y = 0; y < ENGINE.GRID; y++) for (let x = 0; x < ENGINE.GRID; x++) {
        if (!ENGINE.validatePlacement(p.layout, { id, x, y, rot }, opts).ok) continue;
        const trial = { core: p.layout.core, extras: p.layout.extras, plotTypes: p.layout.plotTypes, placements: p.layout.placements.concat([{ id, x, y, rot }]) };
        const t = ENGINE.evaluate(trial, opts).total;
        if (t > bt) { bt = t; best = { id, x, y, rot }; }
      }
    }
    if (best) { room.action(p.id, { type: 'place', id: best.id, x: best.x, y: best.y, rot: best.rot }); used[id] = (used[id] || 0) + 1; }
  }
}

function sim(seed) {
  const room = new Room('sim', seed);
  const p = room.join('A');
  let guard = 0;
  while (guard++ < 40) {
    const v = room.view(p.id);
    if (v.me.phase === 'dead' || v.me.phase === 'victory') break;
    if (v.me.phase === 'playing') {
      greedyPlace(room, p);
      room.action(p.id, { type: 'settle' });
    } else if (v.me.phase === 'shop') {
      const s = v.me.shop;
      // 先买策略牌，再买建筑，买得起就买
      const order = s.offers.map((o, i) => ({ o, i })).filter(x => !x.o.sold).sort((a, b) => (a.o.kind === 'joker' ? -1 : 1) - (b.o.kind === 'joker' ? -1 : 1));
      for (const x of order) {
        try { room.action(p.id, { type: 'buy', index: x.i }); } catch (e) {}
      }
      room.action(p.id, { type: 'next' });
    } else break;
  }
  const v = room.view(p.id);
  return { rounds: v.me.roundsCleared, last: Math.round(v.me.lastScore), phase: v.me.phase, deck: v.me.deck.length, jokers: v.me.jokers.length, coins: v.me.coins };
}

const N = 30;
const out = [];
for (let i = 0; i < N; i++) out.push(sim('sim-' + i));
console.log(out.map(o => o.rounds + '关 ' + o.last + '分 ' + o.phase + ' 牌' + o.deck + ' 策' + o.jokers).join('\n'));
const cleared = out.map(o => o.rounds);
console.log('avg rounds', (cleared.reduce((a, b) => a + b, 0) / N).toFixed(1), 'max', Math.max(...cleared), 'min', Math.min(...cleared), 'victory', out.filter(o => o.phase === 'victory').length);
