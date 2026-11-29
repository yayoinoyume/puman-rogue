/* 游戏状态机（服务器权威）。只依赖 puman 的纯函数引擎。 */
const CONFIG = require('./config');
const { makeRng } = require('./rng');
const JOKER = require('./jokers');

global.window = global.window || global;
const DATA = require('./data_buildings');
require('./data_strategy');
const ENGINE = require('./engine');
const STRAT = global.STRATEGY_DATA;

const BY_ID = DATA.BY_ID;
const LIMIT_IDS = DATA.LIMITS.map(l => l.id);
const BUILDING_IDS = DATA.BUILDINGS.map(b => b.id);
const SCORING_IDS = DATA.BUILDINGS.filter(b => b.cap > 0).map(b => b.id);
const PROVIDER_IDS = DATA.BUILDINGS.filter(b => b.cap <= 0).map(b => b.id);

function roundTo(n, step) { return Math.round(n / step) * step; }

function optionsFor(p, mult) {
  return {
    core: p.layout.core, baseTraffic: 0, adj8: false, poolEnabled: true,
    mult: mult || 1, allowRing2: false, limits: p.roundCfg.limits.slice()
  };
}

function buildRounds(seed) {
  const rng = makeRng(seed + ':rounds');
  const rounds = [];
  for (let i = 1; i <= CONFIG.maxRound; i++) {
    const core = i <= 3 ? 5 : (i <= 6 ? 6 : 7);
    const target = roundTo(CONFIG.targetBase * Math.pow(CONFIG.targetGrowth, i - 1), CONFIG.targetStep);
    const pool = LIMIT_IDS.filter(id => id !== 'jamZero');
    const limits = rng.sample(pool, Math.min(3, Math.max(0, Math.floor((i - 2) / 3))));
    const extras = i >= 2 ? makeExtras(rng, core, Math.min(4, 1 + Math.floor(i / 2))) : [];
    const plotTypes = i >= 3 ? makePlots(rng, core, extras, Math.min(3, Math.floor(i / 2))) : {};
    rounds.push({ index: i, core, target, limits, extras, plotTypes, handSize: CONFIG.handSize });
  }
  return rounds;
}

function makeExtras(rng, core, n) {
  const cells = [];
  for (let y = 0; y < ENGINE.GRID; y++) for (let x = 0; x < ENGINE.GRID; x++) {
    if (ENGINE.ringOf(x, y, core) === 1) cells.push([x, y]);
  }
  return rng.sample(cells, Math.min(n, cells.length));
}

function makePlots(rng, core, extras, n) {
  const r = ENGINE.coreRange(core);
  const cells = [];
  for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) cells.push([x, y]);
  extras.forEach(c => cells.push(c));
  const picks = rng.sample(cells, Math.min(n, cells.length));
  const kinds = ['high', 'high', 'river', 'monument'];
  const out = {};
  picks.forEach(([x, y]) => { out[x + ',' + y] = kinds[rng.int(kinds.length)]; });
  return out;
}

const START_DECK = ['OneCafe', 'BrandHotel', 'Cinema', 'Arcade', 'Gacha', 'CityGarden', 'Bread', 'Metro', 'BikeStation', 'TrafficStation'];
function makeStartDeck() { return START_DECK.slice(); }

function drawHand(deck, n, seed) {
  if (deck.length <= n) return deck.slice();
  return makeRng(seed).sample(deck, n);
}

class Room {
  constructor(id, seed) {
    this.id = id;
    this.seed = String(seed);
    this.createdAt = Date.now();
    this.players = new Map();
    this.log = [];
    this.seq = 0;
    this.rounds = buildRounds(this.seed);
    this.version = 1;
  }

  join(name) {
    if (this.players.size >= CONFIG.maxPlayers) throw new Error('房间已满');
    const id = 'p' + (this.players.size + 1) + '_' + Math.random().toString(36).slice(2, 8);
    const token = require('crypto').randomBytes(24).toString('hex');
    const p = {
      id, name: String(name || 'Agent').slice(0, 24), token,
      coins: CONFIG.startCoins, deck: makeStartDeck(), jokers: [],
      roundIndex: 0, roundCfg: null, phase: 'playing',
      layout: null, hand: [], used: {}, shop: null,
      roundsCleared: 0, lastScore: 0, alive: true, actions: 0,
      preview: null, thoughts: [], lastActionAt: Date.now(), rejects: 0
    };
    this.players.set(id, p);
    this.beginRound(p);
    this.pushLog(id, 'join', p.name + ' 加入');
    return p;
  }

  beginRound(p) {
    const cfg = this.rounds[p.roundIndex];
    if (!cfg) { p.phase = 'victory'; return; }
    p.roundCfg = cfg;
    p.phase = 'playing';
    p.shop = null;
    p.used = {};
    p.actions = 0;
    p.layout = { core: cfg.core, extras: cfg.extras.map(c => c.slice()), plotTypes: Object.assign({}, cfg.plotTypes), placements: [] };
    p.hand = drawHand(p.deck, cfg.handSize, this.seed + ':hand:' + p.id + ':' + cfg.index);
    this.refreshPreview(p);
    this.pushLog(p.id, 'round', '第' + cfg.index + '关开始，目标 ' + cfg.target, { round: cfg.index, target: cfg.target, hand: p.hand.slice() });
  }

  refreshPreview(p) {
    const base = ENGINE.evaluate(p.layout, optionsFor(p, 1));
    const jm = JOKER.computeAll(base, p.layout, p.jokers, p.deck, ENGINE, BY_ID, STRAT, { coins: p.coins, hand: p.hand });
    p.preview = { base: base.total, mult: jm.mult, points: jm.points, total: base.total * jm.mult + jm.points, rows: jm.rows };
  }

  playerByToken(token) {
    for (const p of this.players.values()) if (p.token === token) return p;
    return null;
  }

  pushLog(playerId, type, detail, data) {
    this.version++;
    const p = this.players.get(playerId);
    this.log.push({
      seq: ++this.seq, t: Date.now(), playerId, type, detail: detail || '',
      data: data || null,
      score: p ? Math.round(p.preview ? p.preview.total : p.lastScore) : 0,
      coins: p ? p.coins : 0
    });
    if (this.log.length > 600) this.log.shift();
  }

  logIllegal(p, action, error) {
    p.rejects = (p.rejects || 0) + 1;
    this.pushLog(p.id, 'illegal', error, { action, rejects: p.rejects });
  }

  think(playerId, text) {
    const p = this.players.get(playerId);
    if (!p) throw new Error('玩家不存在');
    const t = String(text || '').slice(0, 2000);
    if (!t.trim()) return;
    p.thoughts.push({ t: Date.now(), text: t });
    if (p.thoughts.length > 30) p.thoughts.shift();
    this.version++;
  }

  action(playerId, act) {
    const p = this.players.get(playerId);
    if (!p) throw new Error('玩家不存在');
    if (p.phase === 'dead' || p.phase === 'victory' || p.phase === 'retired') throw new Error('本局已结束');
    if (!act || typeof act.type !== 'string') throw new Error('动作格式错误');
    p.actions++;
    p.lastActionAt = Date.now();
    if (p.actions > CONFIG.maxActionsPerRound) throw new Error('本关动作次数超限');

    switch (act.type) {
      case 'place': return this.doPlace(p, act);
      case 'pickup': return this.doPickup(p, act);
      case 'clear': return this.doClear(p);
      case 'settle': return this.doSettle(p);
      case 'buy': return this.doBuy(p, act);
      case 'reroll': return this.doReroll(p);
      case 'next': return this.doNext(p);
      case 'giveup': return this.doGiveup(p);
      default: throw new Error('未知动作: ' + act.type);
    }
  }

  doPlace(p, act) {
    if (p.phase !== 'playing') throw new Error('当前阶段不能摆放');
    const id = String(act.id || '');
    if (!p.hand.includes(id)) throw new Error('这张牌不在手牌里');
    const limit = p.hand.filter(x => x === id).length;
    if ((p.used[id] || 0) >= limit) throw new Error('这张牌已经用完了');
    const x = Math.round(act.x), y = Math.round(act.y), rot = act.rot ? 1 : 0;
    const chk = ENGINE.validatePlacement(p.layout, { id, x, y, rot }, optionsFor(p, 1));
    if (!chk.ok) throw new Error(chk.reason || '位置不合法');
    const before = p.preview ? p.preview.total : 0;
    p.layout.placements.push({ id, x, y, rot });
    p.used[id] = (p.used[id] || 0) + 1;
    this.refreshPreview(p);
    const b = BY_ID[id];
    this.pushLog(p.id, 'place', '放置「' + (b ? b.name : id) + '」', {
      id, name: b ? b.name : id, x, y, rot,
      delta: Math.round((p.preview.total - before) * 10) / 10,
      total: Math.round(p.preview.total)
    });
    return this.view(p.id);
  }

  doPickup(p, act) {
    if (p.phase !== 'playing') throw new Error('当前阶段不能操作棋盘');
    const x = Math.round(act.x), y = Math.round(act.y);
    const idx = p.layout.placements.findIndex(pl => {
      const b = BY_ID[pl.id];
      return b && ENGINE.footprint(b, pl.rot, pl.x, pl.y).some(([cx, cy]) => cx === x && cy === y);
    });
    if (idx < 0) throw new Error('这里没有建筑');
    const before = p.preview ? p.preview.total : 0;
    const pl = p.layout.placements.splice(idx, 1)[0];
    p.used[pl.id] = Math.max(0, (p.used[pl.id] || 0) - 1);
    this.refreshPreview(p);
    const b = BY_ID[pl.id];
    this.pushLog(p.id, 'pickup', '收回「' + (b ? b.name : pl.id) + '」', {
      id: pl.id, x, y, delta: Math.round((p.preview.total - before) * 10) / 10, total: Math.round(p.preview.total)
    });
    return this.view(p.id);
  }

  doClear(p) {
    if (p.phase !== 'playing') throw new Error('当前阶段不能操作棋盘');
    p.layout.placements = [];
    p.used = {};
    this.refreshPreview(p);
    this.pushLog(p.id, 'clear', '清空棋盘', { total: 0 });
    return this.view(p.id);
  }

  doSettle(p) {
    if (p.phase !== 'playing') throw new Error('当前阶段不能结算');
    const base = ENGINE.evaluate(p.layout, optionsFor(p, 1));
    const jm = JOKER.computeAll(base, p.layout, p.jokers, p.deck, ENGINE, BY_ID, STRAT, { coins: p.coins, hand: p.hand });
    const res = ENGINE.evaluate(p.layout, optionsFor(p, jm.mult));
    const score = res.total + jm.points;
    p.lastScore = score;
    p.preview = { base: res.rawTotal, mult: jm.mult, points: jm.points, total: score, rows: jm.rows };
    const breakdown = {
      base: Math.round(res.rawTotal), mult: Math.round(jm.mult * 1000) / 1000,
      points: Math.round(jm.points), score: Math.round(score), target: p.roundCfg.target,
      coins: p.coins, jokers: p.jokers.slice(), limits: p.roundCfg.limits.slice()
    };
    if (score >= p.roundCfg.target) {
      p.roundsCleared++;
      const reward = CONFIG.passRewardBase + Math.floor((score - p.roundCfg.target) / CONFIG.passRewardPer) + (jm.coinsOnPass || 0);
      p.coins = Math.min(CONFIG.maxCoins, p.coins + reward);
      p.phase = 'shop';
      p.shop = this.genShop(p);
      this.pushLog(p.id, 'pass', '第' + p.roundCfg.index + '关通过 ' + Math.round(score) + '/' + p.roundCfg.target + '，+' + reward + ' 金币', Object.assign({ passed: true, reward }, breakdown));
    } else {
      p.alive = false;
      p.phase = 'dead';
      this.pushLog(p.id, 'dead', '第' + p.roundCfg.index + '关失败 ' + Math.round(score) + '/' + p.roundCfg.target, Object.assign({ passed: false }, breakdown));
    }
    return this.view(p.id);
  }

  genShop(p) {
    const rng = makeRng(this.seed + ':shop:' + p.id + ':' + p.roundCfg.index + ':' + p.coins);
    const offers = [];
    for (let i = 0; i < 2; i++) {
      const id = rng.pick(BUILDING_IDS);
      const b = BY_ID[id];
      offers.push({ kind: 'building', id, name: b.name, theme: b.theme, price: b.price || 4, sold: false });
    }
    const owned = new Set(p.jokers);
    const jPool = STRAT.cards.filter(c => !owned.has(c.code) && (JOKER.FLAT_KEYS.has(c.code) || (c.spec && (c.spec.add || c.spec.mul || c.spec.copy || c.spec.eatAbove)))).map(c => c.code);
    if (jPool.length) {
      const code = rng.pick(jPool);
      const c = STRAT.BY_CODE[code];
      offers.push({ kind: 'joker', code, name: c.name, theme: c.theme, price: c.price || 4, sold: false });
    }
    this.pushLog(p.id, 'shop', '商店刷新：' + offers.map(o => o.name + '(' + o.price + ')').join('、'), { offers: offers.map(o => ({ kind: o.kind, name: o.name, price: o.price })) });
    return { offers, rerollCost: CONFIG.rerollCost };
  }

  doBuy(p, act) {
    if (p.phase !== 'shop') throw new Error('当前不是商店阶段');
    const i = Math.round(act.index);
    const o = p.shop && p.shop.offers[i];
    if (!o) throw new Error('没有这个商品');
    if (o.sold) throw new Error('已经买过了');
    if (p.coins < o.price) throw new Error('金币不够');
    const before = p.coins;
    if (o.kind === 'building') {
      if (p.deck.length >= CONFIG.maxDeck) throw new Error('牌库已满');
      p.deck.push(o.id);
    } else {
      if (p.jokers.length >= CONFIG.maxJokers) throw new Error('策略牌槽已满');
      if (p.jokers.includes(o.code)) throw new Error('已经拥有这张策略牌');
      p.jokers.push(o.code);
    }
    p.coins -= o.price;
    o.sold = true;
    this.refreshPreview(p);
    this.pushLog(p.id, 'buy', '购买「' + o.name + '」 ' + o.price + ' 金币', {
      kind: o.kind, id: o.id || o.code, name: o.name, price: o.price,
      coinsBefore: before, coinsAfter: p.coins, jokers: p.jokers.slice(), deckSize: p.deck.length
    });
    return this.view(p.id);
  }

  doReroll(p) {
    if (p.phase !== 'shop') throw new Error('当前不是商店阶段');
    if (p.coins < p.shop.rerollCost) throw new Error('金币不够');
    p.coins -= p.shop.rerollCost;
    const before = p.coins + p.shop.rerollCost;
    p.shop = this.genShop(p);
    this.pushLog(p.id, 'reroll', '商店重 roll（-' + CONFIG.rerollCost + ' 金币）', { coinsBefore: before, coinsAfter: p.coins });
    return this.view(p.id);
  }

  doNext(p) {
    if (p.phase !== 'shop') throw new Error('当前不是商店阶段');
    p.roundIndex++;
    if (p.roundIndex >= CONFIG.maxRound) {
      p.phase = 'victory';
      this.pushLog(p.id, 'victory', '通关', { roundsCleared: p.roundsCleared, score: Math.round(p.lastScore) });
      return this.view(p.id);
    }
    this.beginRound(p);
    return this.view(p.id);
  }

  doGiveup(p) {
    p.alive = false;
    p.gaveUp = true;
    p.phase = 'retired';
    this.pushLog(p.id, 'giveup', '退赛（不是结算失败）', { roundsCleared: p.roundsCleared, score: Math.round(p.lastScore) });
    return this.view(p.id);
  }

  rank() {
    return [...this.players.values()].sort((a, b) =>
      b.roundsCleared - a.roundsCleared ||
      b.lastScore - a.lastScore ||
      String(a.id).localeCompare(String(b.id))
    ).map((p, i) => ({
      place: i + 1, id: p.id, name: p.name, roundsCleared: p.roundsCleared,
      lastScore: Math.round(p.lastScore), alive: p.alive, phase: p.phase, gaveUp: !!p.gaveUp,
      actions: p.actions, rejects: p.rejects || 0, lastActionAt: p.lastActionAt || 0
    }));
  }

  view(playerId) {
    const p = this.players.get(playerId);
    if (!p) throw new Error('玩家不存在');
    const cfg = p.roundCfg || this.rounds[0];
    const me = {
      id: p.id, name: p.name, coins: p.coins, deck: p.deck.slice(), jokers: p.jokers.slice(),
      roundIndex: p.roundIndex, round: cfg, phase: p.phase, layout: p.layout,
      hand: p.hand.slice(), used: Object.assign({}, p.used), shop: p.shop,
      roundsCleared: p.roundsCleared, lastScore: Math.round(p.lastScore), alive: p.alive, gaveUp: !!p.gaveUp,
      preview: p.preview ? { base: Math.round(p.preview.base), mult: p.preview.mult, points: Math.round(p.preview.points || 0), total: Math.round(p.preview.total), rows: p.preview.rows } : null,
      actions: p.actions, rejects: p.rejects || 0,
      thoughts: p.thoughts.slice(-20)
    };
    const players = [...this.players.values()].map(o => ({
      id: o.id, name: o.name, coins: o.coins, roundIndex: o.roundIndex,
      roundsCleared: o.roundsCleared, lastScore: Math.round(o.lastScore),
      alive: o.alive, phase: o.phase, cards: o.layout ? o.layout.placements.length : 0,
      actions: o.actions, rejects: o.rejects || 0, lastActionAt: o.lastActionAt || 0,
      board: o.layout ? { core: o.layout.core, extras: o.layout.extras, plotTypes: o.layout.plotTypes, placements: o.layout.placements } : null,
      thoughts: o.thoughts.slice(-10)
    }));
    return {
      roomId: this.id, version: this.version, me, players,
      rank: this.rank(),
      log: this.log.slice(-80)
    };
  }

  watch() {
    return {
      roomId: this.id, version: this.version,
      rounds: this.rounds.map(r => ({ index: r.index, core: r.core, target: r.target, limits: r.limits })),
      players: [...this.players.values()].map(o => ({
        id: o.id, name: o.name, coins: o.coins, roundIndex: o.roundIndex,
        roundsCleared: o.roundsCleared, lastScore: Math.round(o.lastScore),
        alive: o.alive, phase: o.phase, gaveUp: !!o.gaveUp,
        board: o.layout ? { core: o.layout.core, extras: o.layout.extras, plotTypes: o.layout.plotTypes, placements: o.layout.placements } : null,
        preview: o.preview ? Math.round(o.preview.total) : 0,
        target: o.roundCfg ? o.roundCfg.target : 0,
        actions: o.actions, rejects: o.rejects || 0, lastActionAt: o.lastActionAt || 0,
        thoughts: o.thoughts.slice(-10)
      })),
      rank: this.rank(),
      log: this.log.slice(-120)
    };
  }
}

module.exports = { Room, buildRounds, CONFIG, DATA, ENGINE, STRAT };
