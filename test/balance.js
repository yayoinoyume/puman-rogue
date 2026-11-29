const { buildRounds, DATA, ENGINE } = require('../src/game');
const { makeRng } = require('../src/rng');

const BY_ID = DATA.BY_ID;
const SCORING = DATA.BUILDINGS.filter(b => b.cap > 0).map(b => b.id);

function pot(id) { const b = BY_ID[id]; return (b.cap * Math.max(1, b.conv)) / (b.w * b.h); }

function greedy(hand, cfg) {
  const layout = { core: cfg.core, extras: cfg.extras.map(c => c.slice()), plotTypes: Object.assign({}, cfg.plotTypes), placements: [] };
  const opts = { core: cfg.core, limits: cfg.limits.slice(), allowRing2: false, mult: 1 };
  const maxCount = {};
  hand.forEach(id => maxCount[id] = (maxCount[id] || 0) + 1);
  const used = {};
  const order = hand.slice().sort((a, b) => pot(b) - pot(a));
  for (const id of order) {
    if ((used[id] || 0) >= maxCount[id]) continue;
    const b = BY_ID[id];
    let best = null, bestTotal = -1;
    for (let rot = 0; rot <= (b.w === b.h ? 0 : 1); rot++) {
      for (let y = 0; y < ENGINE.GRID; y++) for (let x = 0; x < ENGINE.GRID; x++) {
        if (!ENGINE.validatePlacement(layout, { id, x, y, rot }, opts).ok) continue;
        const trial = { core: layout.core, extras: layout.extras, plotTypes: layout.plotTypes, placements: layout.placements.concat([{ id, x, y, rot }]) };
        const t = ENGINE.evaluate(trial, opts).total;
        if (t > bestTotal) { bestTotal = t; best = { id, x, y, rot }; }
      }
    }
    if (best) { layout.placements.push(best); used[id] = (used[id] || 0) + 1; }
  }
  return { score: ENGINE.evaluate(layout, opts).total, placed: layout.placements.length };
}

const N = 25;
const rows = [];
for (let s = 0; s < N; s++) {
  const seed = 'bal-' + s;
  const rng = makeRng(seed + ':deck');
  const hand = rng.sample(SCORING, 6).concat(['Metro', 'BikeStation']);
  const rounds = buildRounds(seed);
  const r = [1, 2, 3, 4, 5].map(i => {
    const cfg = rounds[i - 1];
    const h = i === 1 ? hand : rng.sample(SCORING, Math.min(9, 5 + i)).concat(['Metro', 'BikeStation']);
    const g = greedy(h, cfg);
    return Math.round(g.score) + '/' + cfg.target + '(' + g.placed + ')';
  });
  rows.push(r.join('  '));
}
console.log(rows.join('\n'));
const first = rows.map(r => +r.split('/')[0]);
console.log('round1 avg', Math.round(first.reduce((a, b) => a + b, 0) / first.length), 'min', Math.min(...first), 'max', Math.max(...first));
