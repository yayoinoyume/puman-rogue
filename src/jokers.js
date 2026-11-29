/* 策略牌倍率 + 固定加分：移植自 puman 计算器（06_ui.js 的 jokerCtx / applySpec / computeJokerMult） */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.JokerEval = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function buildCtx(result, layout, jokers, deck, ENGINE, BY_ID, STRAT) {
    const sc = (result.items || []).filter(it => it.scoring);
    const ctx = {
      count: sc.length, themeCount: {}, themeNames: {}, themePairs: {},
      joker: jokers.length, jokerPriceOther: 0, big: 0, one: 0, unique: 0,
      empty: Math.max(0, (layout.extras || []).length + layout.core * layout.core - (result.occupied || 0)),
      trafficProvider: 0, trafficFed: 0, trafficFull: 0, greenFed: 0,
      settleSum: 0, maxSettle: 0, funMaxSettle: 0, foodScoreMax: 0,
      enclosed: 0, riverAdj: 0, foodNeighborName: 0, twoTrafficAdj: false,
      topRarity: '', bottomRarity: '', deckBuilding: 0, deckShop: 0, shopDistinct: 0
    };
    sc.forEach(it => {
      ctx.themeCount[it.theme] = (ctx.themeCount[it.theme] || 0) + 1;
      const tn = (ctx.themeNames[it.theme] = ctx.themeNames[it.theme] || {});
      tn[it.name] = (tn[it.name] || 0) + 1;
      if (it.cells.length >= 2) ctx.big++;
      if (it.cells.length === 1) ctx.one++;
      if (it.settlements) { ctx.settleSum += it.settlements; ctx.maxSettle = Math.max(ctx.maxSettle, it.settlements); }
      if (it.theme === 'fun') ctx.funMaxSettle = Math.max(ctx.funMaxSettle, it.settlements || 1);
      if (it.theme === 'food') ctx.foodScoreMax = Math.max(ctx.foodScoreMax, it.score || 0);
      if (it.trafficFromTraffic > 0) { ctx.trafficFed++; if (it.traffic >= it.cap) ctx.trafficFull++; }
      if (it.theme !== 'green' && (it.auraCap > 0 || it.auraConv > 0)) ctx.greenFed++;
    });
    (result.items || []).forEach(it => { if (!it.scoring && it.theme === 'traffic') ctx.trafficProvider++; });
    Object.keys(ctx.themeNames).forEach(t => {
      ctx.themePairs[t] = Object.keys(ctx.themeNames[t]).filter(n => ctx.themeNames[t][n] >= 2).length;
    });
    ctx.unique = Object.keys(ctx.themeNames).reduce((s, t) => s + Object.keys(ctx.themeNames[t]).length, 0);

    const occ = ENGINE.occupancy(layout);
    const at = (x, y) => x + ',' + y;
    const itemAt = new Map();
    sc.forEach(it => it.cells.forEach(([x, y]) => itemAt.set(at(x, y), it)));

    sc.forEach(it => {
      let enclosed = true, riverAdj = false;
      it.cells.forEach(([x, y]) => {
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
          const nx = x + dx, ny = y + dy;
          if (ENGINE.plotTypeAt(layout, nx, ny) === 'river') riverAdj = true;
          if (!occ.has(at(nx, ny))) enclosed = false;
        });
      });
      if (enclosed) ctx.enclosed++;
      if (riverAdj) ctx.riverAdj++;
      if (it.theme === 'food') {
        let diffName = false;
        it.cells.forEach(([x, y]) => {
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
            const other = itemAt.get(at(x + dx, y + dy));
            if (other && other !== it && other.theme === 'food' && other.name !== it.name) diffName = true;
          });
        });
        if (diffName) ctx.foodNeighborName++;
      }
    });

    const traffic = sc.filter(it => it.theme === 'traffic');
    traffic.forEach(a => {
      if (ctx.twoTrafficAdj) return;
      traffic.forEach(b => {
        if (ctx.twoTrafficAdj || a === b) return;
        a.cells.forEach(([x, y]) => b.cells.forEach(([bx, by]) => {
          if (Math.abs(x - bx) + Math.abs(y - by) === 1) ctx.twoTrafficAdj = true;
        }));
      });
    });

    let priceOther = 0;
    jokers.forEach(code => { const c = STRAT.BY_CODE[code]; if (c) priceOther += c.price; });
    ctx.jokerPriceTotal = priceOther;

    (deck || []).forEach(id => { const b = BY_ID[id]; if (!b) return; ctx.deckBuilding++; if (b.theme === 'shop') ctx.deckShop++; });
    ctx.shopDistinct = Object.keys(ctx.themeNames['shop'] || {}).length;
    const bottom = STRAT.BY_CODE[jokers[0]];
    const top = STRAT.BY_CODE[jokers[jokers.length - 1]];
    ctx.bottomRarity = bottom ? bottom.rarity : '';
    ctx.topRarity = top ? top.rarity : '';
    return ctx;
  }

  function perCount(entry, ctx) {
    const per = entry.per;
    if (!per) return 1;
    let n = 0;
    switch (per.unit) {
      case 'theme': n = ctx.themeCount[per.theme] || 0; break;
      case 'themeNamed': n = Object.keys(ctx.themeNames[per.theme] || {}).length; break;
      case 'themePairs': n = ctx.themePairs[per.theme] || 0; break;
      case 'joker': n = ctx.joker; break;
      case 'jokerOther': n = Math.max(0, ctx.joker - 1); break;
      case 'jokerPriceOther': n = ctx.jokerPriceTotal; break;
      case 'count': n = ctx.count; break;
      case 'big': n = ctx.big; break;
      case 'one': n = ctx.one; break;
      case 'unique': n = ctx.unique; break;
      case 'empty': n = Math.max(0, ctx.empty); break;
      case 'trafficProvider': n = ctx.trafficProvider; break;
      case 'trafficFed': n = ctx.trafficFed; break;
      case 'trafficFull': n = ctx.trafficFull; break;
      case 'greenFed': n = ctx.greenFed; break;
      case 'deckBuilding': n = ctx.deckBuilding; break;
      case 'deckShop': n = ctx.deckShop; break;
      case 'shopDistinct': n = ctx.shopDistinct; break;
      case 'enclosed': n = ctx.enclosed; break;
      case 'riverAdj': n = ctx.riverAdj; break;
      case 'foodNeighborName': n = ctx.foodNeighborName; break;
      default: n = 0;
    }
    return per.div ? n / per.div : n;
  }

  function condOK(cond, ctx) {
    if (!cond || cond === 'always') return true;
    if (cond === 'first') return true;
    if (cond === 'full') return ctx.empty <= 0;
    if (cond === 'bookend') return ctx.joker >= 3 && !!ctx.topRarity && ctx.topRarity === ctx.bottomRarity;
    if (cond === 'jokers<=4') return ctx.joker <= 4;
    if (cond === 'twoTrafficAdj') return ctx.twoTrafficAdj;
    let m;
    if ((m = cond.match(/^count<=(\d+)$/))) return ctx.count <= +m[1];
    if ((m = cond.match(/^count>=(\d+)$/))) return ctx.count >= +m[1];
    if ((m = cond.match(/^most:(\w+)$/))) {
      const mine = ctx.themeCount[m[1]] || 0;
      const max = Math.max(0, ...Object.keys(ctx.themeCount).map(k => ctx.themeCount[k]));
      return mine > 0 && mine >= max;
    }
    if ((m = cond.match(/^trafficFed>=(\d+)$/))) return ctx.trafficFed >= +m[1];
    if ((m = cond.match(/^greenFed>=(\d+)$/))) return ctx.greenFed >= +m[1];
    if ((m = cond.match(/^funMax>=(\d+)$/))) return ctx.funMaxSettle >= +m[1];
    if ((m = cond.match(/^foodPairs>=(\d+)$/))) return (ctx.themePairs['food'] || 0) >= +m[1];
    if ((m = cond.match(/^shopNames>=(\d+)$/))) return ctx.shopDistinct >= +m[1];
    if ((m = cond.match(/^foodScore>=(\d+)$/))) return ctx.foodScoreMax >= +m[1];
    if ((m = cond.match(/^settleSum>=(\d+)$/))) return ctx.settleSum >= +m[1];
    if ((m = cond.match(/^settleSum>(\d+)$/))) return ctx.settleSum > +m[1];
    return false;
  }

  function applySpec(spec, ctx) {
    let add = 0, mul = 1, any = false;
    (spec.add || []).forEach(entry => {
      if (!condOK(entry.cond, ctx)) return;
      any = true; add += entry.v * perCount(entry, ctx);
    });
    (spec.mul || []).forEach(entry => {
      if (!condOK(entry.cond, ctx)) return;
      any = true; mul *= entry.v * perCount(entry, ctx);
    });
    return { add, mul, any };
  }

  /* 结算时直接加分的策略牌（只实现不依赖额外系统的） */
  const FLAT = {
    GluttonJoker: c => ({ points: 15 * (c.themeCount.food || 0) }),
    CityObserver: c => ({ points: 10 * c.unique }),
    MicroDistrict: c => ({ points: 12 * c.one }),
    EmptyLand: c => ({ points: 10 * Math.max(0, c.empty) }),
    StreetPerformance: c => ({ points: 15 * (c.themeCount.fun || 0) }),
    ArrivalTraffic: c => ({ points: 15 * c.trafficFed }),
    ComboMeal: c => ({ points: 20 * c.foodNeighborName }),
    WorkingCapital: (c, m) => ({ points: 25 * Math.floor((m.coins || 0) / 10) }),
    IceCream: () => ({ points: 120 }),
    SpareRoom: (c, m) => ({ points: (m.hand && m.hand.length) ? 100 : 0 }),
    PlayJoker: c => ({ points: 10 * c.settleSum }),
    EcoNetwork: c => ({ points: 15 * c.greenFed }),
    ClearanceSale: (c, m) => ({ points: (m.coins < 10 ? 30 * (c.themeCount.shop || 0) : 0) }),
    PickySelection: () => ({ points: 250 }),
    GoldenJoker: () => ({ coinsOnPass: 3 }),
    GreenCredit: c => ({ coinsOnPass: Math.floor(c.greenFed / 2) }),
    MerchSales: c => ({ coinsOnPass: (c.funMaxSettle >= 3 ? 2 : 0) })
  };
  const FLAT_KEYS = new Set(Object.keys(FLAT));

  function flatFromCtx(ctx, jokers, me) {
    let points = 0, coinsOnPass = 0;
    jokers.forEach(code => {
      const fn = FLAT[code];
      if (!fn) return;
      const out = fn(ctx, me || {});
      points += out.points || 0;
      coinsOnPass += out.coinsOnPass || 0;
    });
    return { points, coinsOnPass };
  }

  function multFromCtx(ctx, jokers, STRAT) {
    const rows = [];
    let v = 1, skip = -1;
    for (let i = 0; i < jokers.length; i++) {
      const card = STRAT.BY_CODE[jokers[i]];
      if (!card) { rows.push({ active: false, why: '未知策略牌' }); continue; }
      if (i === skip) { rows.push({ active: false, why: '被吞噬' }); continue; }
      let spec = card.spec, note = '';
      if (spec && spec.eatAbove) {
        const above = STRAT.BY_CODE[jokers[i + 1]];
        if (above) {
          skip = i + 1;
          const saved = ctx.jokerPriceTotal;
          ctx.jokerPriceTotal = above.price;
          const add = applySpec({ add: [{ v: spec.eatAbove, per: { unit: 'jokerPriceOther' } }] }, ctx).add;
          ctx.jokerPriceTotal = saved;
          v += add;
          rows.push({ active: true, label: '+' + add, note: '吞噬「' + above.name + '」' });
          continue;
        }
      }
      if (spec && spec.copy) {
        const targetCode = spec.copy === 'above' ? jokers[i + 1] : jokers[0];
        const target = STRAT.BY_CODE[targetCode];
        spec = target && target.spec && !target.spec.copy ? target.spec : null;
        note = spec ? '复制「' + target.name + '」' : '复制失败';
      }
      if (!spec || (!spec.add && !spec.mul)) { rows.push({ active: false, why: '无倍率' }); continue; }
      const out = applySpec(spec, ctx);
      if (!out.any) { rows.push({ active: false, why: '条件未满足' }); continue; }
      v = (v + out.add) * out.mul;
      rows.push({ active: true, label: (out.add ? '+' + out.add.toFixed(2) : '') + (out.mul !== 1 ? ' ×' + out.mul.toFixed(2) : '') });
    }
    return { mult: Math.max(0, v), rows };
  }

  function computeMult(result, layout, jokers, deck, ENGINE, BY_ID, STRAT) {
    return multFromCtx(buildCtx(result, layout, jokers, deck, ENGINE, BY_ID, STRAT), jokers, STRAT);
  }

  function computeAll(result, layout, jokers, deck, ENGINE, BY_ID, STRAT, me) {
    const ctx = buildCtx(result, layout, jokers, deck, ENGINE, BY_ID, STRAT);
    const m = multFromCtx(ctx, jokers, STRAT);
    const f = flatFromCtx(ctx, jokers, me);
    return { mult: m.mult, rows: m.rows, points: f.points, coinsOnPass: f.coinsOnPass, ctx };
  }

  return { computeMult, computeAll, buildCtx, applySpec, condOK, FLAT_KEYS };
});
