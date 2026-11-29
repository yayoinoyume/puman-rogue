const { Room } = require('../src/game');
const { ENGINE } = require('../src/game');

function firstLegal(room, p) {
  const b = require('../src/game').DATA.BY_ID[p.hand[0]];
  for (let y = 0; y < ENGINE.GRID; y++) for (let x = 0; x < ENGINE.GRID; x++) {
    const chk = ENGINE.validatePlacement(p.layout, { id: b.id, x, y, rot: 0 }, { core: p.layout.core, limits: p.roundCfg.limits });
    if (chk.ok) return { x, y };
  }
  return null;
}

const room = new Room('test123', 'seed-abc');
const a = room.join('Agent A');
const b = room.join('Agent B');
console.log('joined', room.players.size, 'handA', a.hand.length, 'core', a.roundCfg.core, 'target', a.roundCfg.target);
console.log('hand A:', a.hand.join(','));
const pos = firstLegal(room, a);
console.log('first legal', pos);
let v = room.action(a.id, { type: 'place', id: a.hand[0], x: pos.x, y: pos.y, rot: 0 });
console.log('after place', v.me.layout.placements.length, 'preview', v.me.preview);
v = room.action(a.id, { type: 'clear' });
console.log('after clear', v.me.layout.placements.length);
v = room.action(a.id, { type: 'settle' });
console.log('settle phase', v.me.phase, 'score', v.me.lastScore, 'coins', v.me.coins, 'shop', v.me.shop && v.me.shop.offers.map(o => o.name + ':' + o.price).join(','));
if (v.me.phase === 'shop') {
  try { v = room.action(a.id, { type: 'buy', index: 0 }); console.log('buy ok coins', v.me.coins, 'deck', v.me.deck.length); } catch (e) { console.log('buy fail', e.message); }
  v = room.action(a.id, { type: 'next' });
  console.log('next round', v.me.round.index, 'target', v.me.round.target, 'hand', v.me.hand.length);
}
console.log('rank', room.rank());
console.log('watch players', room.watch().players.length);
