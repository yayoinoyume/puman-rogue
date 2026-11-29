
/* 铺满全城 · 计分与摆放求解引擎（纯逻辑，可在浏览器 / Node 中运行） */
(function (root, factory) {
  const api = factory(root.GAME_DATA || (typeof require !== 'undefined' ? require('./data.js') : null));
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GameEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (DATA) {
  if (!DATA) throw new Error('GameEngine 需要 GAME_DATA');

  const BUILDINGS = DATA.BUILDINGS;
  const BY_ID = DATA.BY_ID;
  const THEMES = DATA.THEMES;

  const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const D8 = D4.concat([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
  const ALL_THEMES = Object.keys(THEMES);
  const GRID = 9;               // 内部坐标 9×9：中心为核心棋盘，外圈为可扩展地块
  const MIN_CORE = 3, MAX_CORE = 7;

  const kk = (x, y) => x + ',' + y;
  const themeName = t => (THEMES[t] ? THEMES[t].name : t);

  /* 河景 / 城市纪念碑是纯加成地块，上面不能盖建筑 */
  const NO_BUILD_PLOTS = { river: '河景地块不能放建筑', monument: '城市纪念碑地块不能放建筑' };

  function normOpt(opt) {
    opt = opt || {};
    return {
      core: clampInt(opt.core || 5, MIN_CORE, MAX_CORE),
      baseTraffic: num(opt.baseTraffic, 0),
      adj8: !!opt.adj8,
      poolEnabled: opt.poolEnabled !== false,
      mult: num(opt.mult, 1),
      allowRing2: opt.allowRing2 !== false,
      prefs: opt.prefs || null,
      limits: Array.isArray(opt.limits) ? opt.limits.slice() : []
    };
  }
  function num(v, d) { return (typeof v === 'number' && isFinite(v)) ? v : d; }
  function clampInt(v, a, b) { v = Math.round(num(v, a)); return Math.max(a, Math.min(b, v)); }

  function coreRange(core) {
    core = clampInt(core, MIN_CORE, MAX_CORE);
    const s = Math.floor((GRID - core) / 2);
    return { x0: s, y0: s, x1: s + core - 1, y1: s + core - 1 };
  }

  /** 距核心棋盘外框的切比雪夫距离：0=核心，1=第一圈，2=第二圈 */
  function ringOf(x, y, core) {
    const r = coreRange(core);
    const dx = Math.max(r.x0 - x, 0, x - r.x1);
    const dy = Math.max(r.y0 - y, 0, y - r.y1);
    return Math.max(dx, dy);
  }

  function footprint(b, rot, x, y) {
    const rotated = (rot || 0) % 2 === 1;
    const w = rotated ? b.h : b.w;
    const h = rotated ? b.w : b.h;
    const cells = [];
    for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) cells.push([x + dx, y + dy]);
    return cells;
  }

  /** 棋盘可用格（核心 + 玩家扩展地块） */
  function activeCells(layout, opt) {
    opt = normOpt(opt || (layout && layout.options));
    const cells = new Set();
    const r = coreRange(opt.core);
    for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) cells.add(kk(x, y));
    (layout && layout.extras || []).forEach(([x, y]) => {
      if (x < 0 || y < 0 || x >= GRID || y >= GRID) return;
      const ring = ringOf(x, y, opt.core);
      if (ring >= 1 && (ring === 1 || opt.allowRing2)) cells.add(kk(x, y));
    });
    return cells;
  }

  function layoutSpan(layout, opt, showRing2) {
    const r = coreRange(normOpt(opt).core);
    const grow = showRing2 ? 2 : 1;
    return {
      x0: Math.max(0, r.x0 - grow), x1: Math.min(GRID - 1, r.x1 + grow),
      y0: Math.max(0, r.y0 - grow), y1: Math.min(GRID - 1, r.y1 + grow)
    };
  }

  function validatePlacement(layout, pl, opt) {
    const b = BY_ID[pl.id]; if (!b) return { ok: false, reason: '未知建筑' };
    const active = activeCells(layout, opt);
    const occ = occupancy(layout);
    const cells = footprint(b, pl.rot, pl.x, pl.y);
    for (const [x, y] of cells) {
      if (!active.has(kk(x, y))) return { ok: false, reason: '越界/无地块' };
      if (NO_BUILD_PLOTS[plotTypeAt(layout, x, y)]) return { ok: false, reason: NO_BUILD_PLOTS[plotTypeAt(layout, x, y)] };
      if (occ.has(kk(x, y))) return { ok: false, reason: '与已有建筑重叠' };
    }
    return { ok: true, cells };
  }

  /**
   * 宽松校验（只给界面用，求解器仍走 validatePlacement）：
   * 允许把建筑摆在「无地块 / 与已有建筑重叠」的位置，但它不参与结算。
   * 返回 { ok, soft, reason, cells }
   *   ok=true         位置合法，正常计分
   *   ok=false soft=true  可以摆下，但会标红、不计入得分
   *   soft=false      完全不允许（跑出棋盘硬边界）
   */
  function softCheck(layout, pl, opt) {
    const b = BY_ID[pl.id]; if (!b) return { ok: false, soft: false, reason: '未知建筑', cells: [] };
    opt = normOpt(opt || (layout && layout.options));
    const active = activeCells(layout, opt);
    const occ = occupancy(layout);
    const cells = footprint(b, pl.rot, pl.x, pl.y);
    const hardOut = cells.some(([x, y]) => x < 0 || y < 0 || x >= GRID || y >= GRID);
    if (hardOut) return { ok: false, soft: false, reason: '超出棋盘范围', cells };
    const noBuild = cells.find(([x, y]) => NO_BUILD_PLOTS[plotTypeAt(layout, x, y)]);
    if (noBuild) return { ok: false, soft: false, reason: NO_BUILD_PLOTS[plotTypeAt(layout, noBuild[0], noBuild[1])], cells };
    const off = cells.filter(([x, y]) => !active.has(kk(x, y))).length;
    const over = cells.filter(([x, y]) => occ.has(kk(x, y))).length;
    if (!off && !over) return { ok: true, soft: false, reason: '', cells };
    return { ok: false, soft: true, reason: over ? '摆放重叠' : '超过限制区域', cells };
  }

  /** 地铁口范围：以自身每格为原点，沿行、沿列各向外延伸 2 格（十字并集） */
  function metroRangeCells(pl, b, opt) {
    const cells = footprint(b, pl.rot, pl.x, pl.y);
    const out = [], seen = new Set();
    const push = (x, y) => { const k = kk(x, y); if (!seen.has(k)) { seen.add(k); out.push([x, y]); } };
    cells.forEach(([cx, cy]) => {
      for (let d = 1; d <= 2; d++) {
        push(cx + d, cy); push(cx - d, cy); push(cx, cy + d); push(cx, cy - d);
      }
    });
    return out;
  }

  function occupancy(layout) {
    const s = new Set();
    (layout.placements || []).forEach(pl => {
      const b = BY_ID[pl.id]; if (!b) return;
      footprint(b, pl.rot, pl.x, pl.y).forEach(([x, y]) => s.add(kk(x, y)));
    });
    return s;
  }

  /* ------------------------------------------------------------------ */
  /* 结算                                                                */
  /* ------------------------------------------------------------------ */

  function plotTypeAt(layout, x, y) {
    const m = layout && layout.plotTypes;
    if (!m) return 'normal';
    return m[x + ',' + y] || 'normal';
  }

  let EVALS = 0;   // 求解过程中 evaluate 的调用次数（用来做「固定工作量」预算，保证任何设备结果一致）
  function evaluate(layout, options) {
    EVALS++;
    const opt = normOpt(options || (layout && layout.options));
    const active = activeCells(layout, opt);
    const occ = new Map();
    const items = [];

    (layout.placements || []).forEach(pl => {
      const b = BY_ID[pl.id]; if (!b) return;
      const cells = footprint(b, pl.rot, pl.x, pl.y);
      if (!cells.every(([x, y]) => active.has(kk(x, y)))) return;
      if (cells.some(([x, y]) => NO_BUILD_PLOTS[plotTypeAt(layout, x, y)])) return;
      if (cells.some(([x, y]) => occ.has(kk(x, y)))) return;
      const fx = b.fx || { type: 'none' };
      items.push({
        pl, b, fx, rot: (pl.rot || 0) % 2, cells, name: b.name, code: b.code, icon: b.icon,
        theme: b.theme, themes: fx.type === 'allTheme' ? ALL_THEMES.slice() : [b.theme],
        scoring: b.cap > 0,
        baseCap: b.cap, baseConv: b.conv,
        cap: b.cap, conv: b.conv,
        auraCap: 0, auraConv: 0, convBonus: 0,
        traffic: b.cap > 0 ? opt.baseTraffic : 0,
        trafficFromTraffic: 0,
        retrigger: fx.type === 'retrigger' || fx.type === 'retriggerGrowth',
        support: 0, arcadeAdj: 0, nameDistinct: 0, mcdMult: 1, firstBonus: 0,
        settlements: b.cap > 0 ? 1 : 0, used: 0, score: 0, coins: 0, notes: []
      });
      cells.forEach(([x, y]) => occ.set(kk(x, y), items.length - 1));
    });

    /* 邻接关系 */
    const nEdge = items.map(() => new Set());
    const n8 = items.map(() => new Set());
    items.forEach((it, i) => {
      it.cells.forEach(([x, y]) => {
        for (const [dx, dy] of D8) {
          const j = occ.get(kk(x + dx, y + dy));
          if (j === undefined || j === i) continue;
          n8[i].add(j);
          if (Math.abs(dx) + Math.abs(dy) === 1) nEdge[i].add(j);
        }
      });
    });
    const adj = opt.adj8 ? n8 : nEdge;

    /* 1) 光环：容量 / 转化率（同类不叠加，取最大值）——范围为四向相邻，不含斜角 */
    items.forEach((it, i) => {
      if (!it.scoring) return;
      let cap = 0, conv = 0;
      for (const j of nEdge[i]) {
        const other = items[j];
        if (other.fx.type === 'auraCap') cap = Math.max(cap, other.fx.value);
        if (other.fx.type === 'auraConv') conv = Math.max(conv, other.fx.value);
        if (other.fx.type === 'auraGod') {
          const linked = [...nEdge[i]].some(k => k !== j && items[k].theme === 'green');
          if (linked) { cap = Math.max(cap, other.fx.cap); conv = Math.max(conv, other.fx.conv); it.notes.push('神赐：+60容量/+60%转化'); }
        }
      }
      it.auraCap = cap; it.auraConv = conv;
    });

    /* 2) 客流来源 */
    const notesFor = (it, text) => { it.notes.push(text); };
    let pool = 0;

    items.forEach((it, i) => {
      const fx = it.fx;
      switch (fx.type) {
        case 'selfTrafficAdjTheme': {
          if (!it.scoring) break;
          const found = [...adj[i]].some(j => j !== i && items[j].themes.indexOf(fx.theme) >= 0);
          if (found) { it.traffic += fx.value; notesFor(it, `相邻${themeName(fx.theme)} +${fx.value}客流`); }
          break;
        }
        case 'selfTrafficPerAdjName': {
          if (!it.scoring) break;
          const names = new Set([...adj[i]].filter(j => j !== i).map(j => items[j].name));
          if (names.size) { const v = names.size * fx.value; it.traffic += v; notesFor(it, `${names.size}种相邻建筑 +${v}客流`); }
          break;
        }
        case 'selfTrafficConvPerAdjThemeName': {
          if (!it.scoring) break;
          const names = new Set([...adj[i]].filter(j => j !== i && items[j].themes.indexOf(fx.theme) >= 0).map(j => items[j].name));
          if (names.size) {
            const t = names.size * fx.value, c = names.size * fx.conv;
            it.traffic += t; it.convBonus += c;
            notesFor(it, `${names.size}种相邻${themeName(fx.theme)} +${t}客流 +${Math.round(c * 100)}%转化`);
          }
          break;
        }
        case 'trafficLine': {
          const targets = new Set();
          metroRangeCells(it.pl, it.b, opt).forEach(([tx, ty]) => {
            const j = occ.get(kk(tx, ty));
            if (j !== undefined && j !== i && items[j].scoring) targets.add(j);
          });
          targets.forEach(j => {
            items[j].traffic += fx.value;
            items[j].trafficFromTraffic += fx.value;
            notesFor(items[j], `地铁口 +${fx.value}客流`);
          });
          break;
        }
        case 'trafficAround': {
          const targets = new Set();
          it.cells.forEach(([cx, cy]) => {
            for (const [dx, dy] of D8) {
              const j = occ.get(kk(cx + dx, cy + dy));
              if (j !== undefined && j !== i && items[j].scoring) targets.add(j);
            }
          });
          targets.forEach(j => {
            items[j].traffic += fx.value;
            items[j].trafficFromTraffic += fx.value;
            notesFor(items[j], `共享骑车站 +${fx.value}客流`);
          });
          break;
        }
        case 'pool': pool += fx.value; break;
        default: break;
      }
    });

    /* 3) 通勤调度室：短边两端的外侧格必须各有一栋计分建筑，且两栋都已受到交通建筑供流，才整体生效 */
    items.forEach((it, i) => {
      if (it.fx.type !== 'trafficShortSide') return;
      const rotated = it.rot === 1;
      const w = rotated ? it.b.h : it.b.w;
      const h = rotated ? it.b.w : it.b.h;
      const spots = (h >= w)
        ? [[it.pl.x, it.pl.y - 1], [it.pl.x, it.pl.y + h]]
        : [[it.pl.x - 1, it.pl.y], [it.pl.x + w, it.pl.y]];
      const jA = occ.get(kk(spots[0][0], spots[0][1]));
      const jB = occ.get(kk(spots[1][0], spots[1][1]));
      const valid = j => j !== undefined && j !== i && items[j].scoring && items[j].trafficFromTraffic > 0;
      if (valid(jA) && valid(jB)) {
        [jA, jB].forEach(j => {
          items[j].traffic += it.fx.traffic;
          items[j].convBonus += it.fx.conv;
          notesFor(items[j], `通勤调度室 +${it.fx.traffic}客流 +${Math.round(it.fx.conv * 100)}%转化`);
        });
        it.notes.push('两端供流成立，调度生效');
      } else {
        const miss = [];
        if (!valid(jA) || !valid(jB)) miss.push('两端未同时具备已受供流的建筑');
        it.notes.push('未生效：' + miss.join(''));
      }
    });

    /* 4) 最终容量 / 转化率（含棋盘限制：限高令 / 污染事件 / 娱乐管制 / 餐饮限令） */
    const LIM = new Set(opt.limits || []);
    const has = id => LIM.has(id);
    items.forEach(it => {
      if (!it.scoring) return;
      // 限高令：占地 2 格及以上，自身基础转化率与附加加成减半（光环加成不受影响）
      const tall = has('heightCap') && (it.b.w * it.b.h >= 2);
      const k2 = tall ? 0.5 : 1;
      it.cap = it.baseCap + it.auraCap;
      it.conv = it.baseConv * k2 + it.convBonus * k2 + it.auraConv;
      // 污染事件：容量 -10，最低 0
      if (has('pollution')) it.cap = Math.max(0, it.cap - 10);
      // 娱乐管制 / 餐饮限令：转化率降到 75%
      if (has('funControl') && it.theme === 'fun') it.conv *= 0.75;
      if (has('foodControl') && it.theme === 'food') it.conv *= 0.75;
    });

    /* 4.5) 高价值地块：计分建筑每覆盖一格，+15 客流 / +15% 转化率 */
    items.forEach(it => {
      if (!it.scoring) return;
      let n = 0;
      it.cells.forEach(([x, y]) => { if (plotTypeAt(layout, x, y) === 'high') n++; });
      if (n > 0) {
        it.traffic += n * 15;
        it.conv += n * 0.15;
        it.notes.push(`高价值地块×${n}：+${n * 15}客流 +${n * 15}%转化`);
      }
    });

    /* 5) 电影院支援 / 种类统计 / 便利快餐倍率 */
    const computeSupport = () => {
      items.forEach(it => { it.support = 0; });
      items.forEach((it, i) => {
        if (it.fx.type !== 'supportAround') return;
        const k = Math.floor(it.traffic / it.fx.per) * it.fx.points;
        if (k <= 0) return;
        for (const j of n8[i]) if (j !== i) items[j].support += k;
      });
    };
    computeSupport();

    items.forEach((it, i) => {
      const names = new Set([...adj[i]].filter(j => j !== i).map(j => items[j].name));
      it.nameDistinct = names.size;
      if (it.fx.type === 'firstSettlePerAdjName') it.firstBonus = names.size * it.fx.value;
      if (it.fx.type === 'selfFinalPerAdjSame') {
        let c = 0; adj[i].forEach(j => { if (items[j].code === it.code) c++; });
        it.mcdMult = 1 + it.fx.per * c;
      }
      if (it.retrigger) {
        let a = 0;
        adj[i].forEach(j => { if (items[j].code === 'Arcade') a += items[j].fx.value; });
        it.arcadeAdj = a;
      }
    });

    /* 6) 客运小站客流池：按边际收益分配 */
    if (opt.poolEnabled && pool > 0) {
      let guard = 0;
      while (guard < pool) {
        let bestI = -1, bestGain = 1e-9;
        items.forEach((it, i) => {
          if (!it.scoring || it.traffic >= it.cap) return;
          const gain = scoreOf(it, it.traffic + 1) - scoreOf(it, it.traffic);
          if (gain > bestGain) { bestGain = gain; bestI = i; }
        });
        if (bestI < 0) break;
        items[bestI].traffic += 1;
        items[bestI].poolUsed = (items[bestI].poolUsed || 0) + 1;
        guard++;
      }
    }

    computeSupport();

    /* 6.5) 河景地块：见 6.7（必须排在「相邻溢出共享」之后：先分享，再算溢出） */

    /* 6.6) 相邻计分建筑的溢出共享：只有「超出自己容量」的那部分客流才会溢流给相邻未满的建筑，
       而且是「转移」不是「复制」——给出去多少，源头就减多少（流量守恒），
       只传一层：接收方最多吃到自己的容量，不会再把这部分传给第三方。
       例：60/30 旁边空着 0/15 → 邻居吃满 15，源头剩 45/30，第三方一点不给；
       两家都没超容量就不共享 */
    {
      const pools = items.map(it => it.scoring ? Math.max(0, it.traffic - it.cap) : 0);
      const recv = items.map(() => 0);
      items.forEach((src, j) => {
        let pool = Math.round(pools[j]);
        if (pool <= 0) return;
        let guard = 0;
        while (pool > 0 && guard++ < 2000) {
          let best = null, bestGain = 1e-9;
          adj[j].forEach(k => {
            const it = items[k];
            if (!it.scoring || it.traffic >= it.cap) return;
            const gain = scoreOf(it, it.traffic + 1) - scoreOf(it, it.traffic);
            if (gain > bestGain) { bestGain = gain; best = { it, k }; }
          });
          if (!best) break;
          best.it.traffic += 1;
          recv[best.k] += 1;
          pool--;
        }
        const sent = Math.round(pools[j]) - pool;
        if (sent > 0) src.traffic -= sent;   // 转移：给出去多少源头减多少
      });
      items.forEach((it, i) => {
        if (recv[i] > 0) it.notes.push('相邻溢出共享 +' + recv[i] + '客流');
      });
    }

    /* 6.7) 河景地块：先做 6.6 的相邻分享，再把相邻建筑「分享后仍然超容量」的剩余溢出
       汇总保存（最多 80 点），转给河景格相邻的未满建筑。
       分享后已经不再超容量 → 没有溢出可存 → 不保存。 */
    if (layout.plotTypes) {
      Object.keys(layout.plotTypes).forEach(k => {
        if (layout.plotTypes[k] !== 'river') return;
        const cx0 = +k.split(',')[0], cy0 = +k.split(',')[1];
        const nbrs = items.filter(it => it.cells.some(([x, y]) => Math.abs(x - cx0) + Math.abs(y - cy0) === 1));
        const took = nbrs.map(() => 0);
        let store = 0;
        nbrs.forEach((it, i) => {
          if (!it.scoring) return;
          const left = Math.max(0, it.traffic - it.cap);
          if (left <= 0) return;
          const take = Math.min(left, 80 - store);
          if (take <= 0) return;
          took[i] = take;
          store += take;
        });
        if (store <= 0) return;             // 没有剩余溢出 → 什么都不存
        nbrs.forEach((it, i) => { if (took[i] > 0) it.traffic -= took[i]; });
        let guard = 0;
        const given = new Map();
        while (store > 0 && guard++ < 2000) {
          let best = null, bestGain = 1e-9;
          nbrs.forEach(it => {
            if (!it.scoring || it.traffic >= it.cap) return;
            const gain = scoreOf(it, it.traffic + 1) - scoreOf(it, it.traffic);
            if (gain > bestGain) { bestGain = gain; best = it; }
          });
          if (!best) break;
          best.traffic += 1;
          given.set(best, (given.get(best) || 0) + 1);
          store--;
        }
        given.forEach((n, it) => it.notes.push('河景溢流 +' + n + '客流'));
        if (store > 0) {                    // 分不出去的退回原主，不凭空消失
          for (let i = 0; i < nbrs.length && store > 0; i++) {
            const back = Math.min(took[i], store);
            if (back <= 0) continue;
            nbrs[i].traffic += back;
            store -= back;
          }
        }
      });
    }

    /* 7) 结算得分（含棋盘限制：外环衰退 / 同业内卷） */
    // 同业内卷：统计同主题建筑「栋数」（重复同名也算，但不含自己）
    const themeCount = {};
    items.forEach(it => { if (it.scoring) themeCount[it.theme] = (themeCount[it.theme] || 0) + 1; });
    // 外环衰退：物理意义上的外环——当前可用棋盘（核心 + 扩展地块）的最外一圈
    let ax0 = 99, ay0 = 99, ax1 = -99, ay1 = -99;
    active.forEach(k => {
      const x = +k.split(',')[0], y = +k.split(',')[1];
      if (x < ax0) ax0 = x; if (x > ax1) ax1 = x;
      if (y < ay0) ay0 = y; if (y > ay1) ay1 = y;
    });
    const outerEdge = ([x, y]) => (x === ax0 || x === ax1 || y === ay0 || y === ay1);
    let total = 0;
    let jammed = false;
    items.forEach(it => {
      if (!it.scoring) { it.score = 0; return; }
      let sc = scoreOf(it, it.traffic);
      let k = 1, why = [];
      if (has('outerDecay') && it.cells.some(outerEdge)) { k *= 0.5; why.push('外环衰退 -50%'); }
      if (has('innerRoll')) {
        const n = Math.max(0, (themeCount[it.theme] || 1) - 1);
        if (n > 0) { k *= Math.max(0, 1 - 0.08 * n); why.push('同业内卷 ' + n + '栋 -' + (8 * n) + '%'); }
      }
      if (it.traffic > it.cap + 1e-9) jammed = true;
      it.score = sc * k;
      if (why.length) it.notes.push(why.join(' · '));
      total += it.score;
      it.coins = coinsOf(it, items);
    });
    const coins = items.reduce((s, it) => s + it.coins, 0);

    /* 8) 城市纪念碑：记录相邻建筑得分，额外获得其 25% */
    let monumentBonus = 0;
    if (layout.plotTypes) {
      Object.keys(layout.plotTypes).forEach(k => {
        if (layout.plotTypes[k] !== 'monument') return;
        const cx0 = +k.split(',')[0], cy0 = +k.split(',')[1];
        const nbrs = items.filter(it => it.scoring && it.cells.some(([x, y]) => Math.abs(x - cx0) + Math.abs(y - cy0) === 1));
        const recorded = nbrs.reduce((s, it) => s + it.score, 0);
        monumentBonus += recorded * 0.25;
      });
    }
    total += monumentBonus;

    /* 9) 棋盘限制：拥堵问责（有人超容量 → 本次结算归零）/ 经营税（总分 -25%） */
    const jamZero = has('jamZero') && jammed;
    if (jamZero) total = 0;
    if (has('tax')) total *= 0.75;

    const rawTotal = total;
    total = total * opt.mult;
    const occupiedCells = items.reduce((s2, it) => s2 + it.cells.length, 0);
    const pref = prefScore(items, occupiedCells, active.size, opt);
    const key = total + pref / 1000;

    return {
      total, key, pref, rawTotal, coins, monumentBonus, items, options: opt,
      placements: items.length,
      occupied: items.reduce((s, it) => s + it.cells.length, 0),
      limits: opt.limits.slice(),
      jammed: !!jammed,
      notes: buildNotes(items)
    };
  }

  function scoreOf(it, traffic) {
    const cap = it.cap, conv = it.conv;
    if (it.retrigger) {
      const fx = it.fx;
      const capped = Math.max(0, Math.min(traffic, cap));
      const n = Math.floor(capped / fx.every) + it.arcadeAdj;
      it.settlements = Math.max(0, n);
      if (n <= 0) return 0;
      let sum = 0;
      if (fx.type === 'retrigger') sum = fx.points * n;
      else for (let k = 0; k < n; k++) sum += fx.first + fx.growth * k;
      it.used = Math.max(0, Math.min(traffic, cap));
      return (sum + it.support * n) * it.mcdMult;
    }
    const used = Math.min(Math.max(0, traffic), cap);
    it.used = used;
    it.settlements = 1;
    return (used * conv + it.support + it.firstBonus) * it.mcdMult;
  }

  function coinsOf(it, items) {
    const fx = it.fx;
    switch (fx.type) {
      case 'coinIfAdjFull': {
        // 四邻有建筑：用全场占用格判断
        const occ = new Set();
        items.forEach(o => o.cells.forEach(([x, y]) => occ.add(kk(x, y))));
        let full = true;
        for (const [dx, dy] of D4) {
          const x = it.cells[0][0] + dx, y = it.cells[0][1] + dy;
          if (!occ.has(kk(x, y))) { full = false; break; }
        }
        return full ? fx.value : 0;
      }
      case 'coinIfCap': return (it.used >= it.cap && it.cap > 0) ? fx.value : 0;
      case 'coinFirstPer2Names': {
        const all = new Set(items.map(o => o.name)).size;
        return fx.value + Math.floor(all / 2);
      }
      case 'coinOnClear': return fx.value;
      default: return 0;
    }
  }

  /* 求解偏好：只作为“同分时挑更像样摆法”的微小权重，绝不盖过真实得分 */
  function prefScore(items, occupied, activeCount, opt) {
    const prefs = opt && opt.prefs;
    if (!prefs) return 0;
    const occ = new Map();
    items.forEach((it, i) => it.cells.forEach(([x, y]) => occ.set(kk(x, y), i)));
    let p = 0;
    items.forEach((it, i) => it.cells.forEach(([x, y]) => {
      [kk(x + 1, y), kk(x, y + 1)].forEach(k => {
        const j = occ.get(k);
        if (j === undefined || j === i || j < i) return;
        const other = items[j];
        if (prefs.trafficAdjacent && it.theme === 'traffic' && other.theme === 'traffic') p += 1;
        if (prefs.foodAdjacent && it.theme === 'food' && other.theme === 'food') p += 0.6;
      });
    }));
    if (prefs.auraCover) {
      items.forEach((it, i) => {
        const fx = it.fx || {};
        if (['auraCap', 'auraConv', 'auraGod'].indexOf(fx.type) < 0) return;
        const cells = rangeOf(it.pl, opt) || [];
        const hit = new Set();
        cells.forEach(([x, y]) => { const j = occ.get(kk(x, y)); if (j !== undefined && j !== i && items[j].scoring) hit.add(j); });
        p += hit.size * 0.25;
      });
    }
    if (prefs.fillBoard) p -= (activeCount - occupied) * 0.4;
    return p;
  }

  function buildNotes(items) {
    const out = [];
    const ignored = items.filter(it => ['drawOnPlace', 'transform', 'trafficOnReroll', 'convFromCoins', 'clearDebuff', 'none'].indexOf(it.fx.type) >= 0);
    if (ignored.length) out.push({ kind: 'warn', text: `以下建筑的特殊效果未计入基础模型：${ignored.map(i => i.name).join('、')}` });
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* 自动求解                                                            */
  /* ------------------------------------------------------------------ */

  function rnd(seedRef) { seedRef.s = (seedRef.s * 1103515245 + 12345) % 2147483648; return seedRef.s / 2147483648; }
  function shuffle(arr, seed) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(seed) * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  function potentialOf(b) {
    if (b.fx && (b.fx.type === 'retrigger' || b.fx.type === 'retriggerGrowth')) {
      const n = Math.floor(b.cap / b.fx.every);
      if (b.fx.type === 'retrigger') return b.fx.points * Math.max(1, n);
      let s = 0; for (let k = 0; k < Math.max(1, n); k++) s += b.fx.first + b.fx.growth * k; return s;
    }
    return Math.max(0, b.cap * b.conv);
  }

  const PRIORITY_PROVIDER = 900, PRIORITY_AURA = 600, PRIORITY_SUPPORT = 420, PRIORITY_LATE = 120;
  function orderWeight(b) {
    const fx = b.fx || {};
    const area = b.w * b.h;
    // 通勤调度室要求短边两端各有一栋「已受供流」的建筑，是所有供流建筑里条件最苛刻的：
    // 排在最后再考虑，避免它插进来改变其它牌的先手顺序（多一张牌反而摆得更差）
    if (fx.type === 'trafficShortSide') return PRIORITY_LATE / area;
    if (fx.type === 'trafficLine' || fx.type === 'trafficAround' || fx.type === 'pool') return PRIORITY_PROVIDER / area;
    if (fx.type === 'auraCap' || fx.type === 'auraConv' || fx.type === 'auraGod') return PRIORITY_AURA / area;
    if (fx.type === 'supportAround' || fx.type === 'retriggerAdj') return PRIORITY_SUPPORT / area;
    return potentialOf(b) / area + 1;
  }

  function optimize(baseLayout, options, inventory, cfg) {
    const opt = normOpt(options);
    EVALS = 0;
    const workCap = (cfg && cfg.workBudget) || Infinity;   // 固定「评估次数」预算：到量即停，与设备快慢无关
    const t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    cfg = cfg || {};
    const restarts = cfg.restarts || 8;
    const activeK = activeCells(baseLayout, opt);
    const core = opt.core;
    const prefs = opt.prefs || null;
    // 搜索阶段一律按纯分数（偏好只在同分时决定摆法，绝不影响能拿多少分）
    const searchOpt = prefs ? Object.assign({}, opt, { prefs: null }) : opt;
    const fillPrefUser = !!(prefs && prefs.on && prefs.fillBoard);
    const fillPref = false;   // 搜索阶段不强塞 0 分牌，免得偏好改变搜索轨迹

    const list = [];
    Object.keys(inventory || {}).forEach(id => {
      const b = BY_ID[id]; if (!b) return;
      const n = Math.max(0, Math.min(cfg.maxEach || 8, Math.round(inventory[id] || 0)));
      for (let i = 0; i < n; i++) list.push(id);
    });
    // 保留棋盘上已有建筑：先扣掉这些牌占用的库存，再用剩下的补空位
    if (cfg.keepExisting) {
      (baseLayout.placements || []).forEach(p => {
        const i = list.indexOf(p.id);
        if (i >= 0) list.splice(i, 1);
      });
    }
    if (!list.length) return { layout: baseLayout, result: evaluate(baseLayout, searchOpt), empty: true, ms: 0 };

    const candCache = {};
    function candidates(id) {
      if (candCache[id]) return candCache[id];
      const b = BY_ID[id];
      const rots = (b.w === b.h) ? [0] : [0, 1];
      const out = [];
      for (const rot of rots) {
        for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
          const cells = footprint(b, rot, x, y);
          if (!cells.every(([cx, cy]) => activeK.has(kk(cx, cy)))) continue;
          if (cells.some(([cx, cy]) => NO_BUILD_PLOTS[plotTypeAt(baseLayout, cx, cy)])) continue;
          out.push({ id, rot, x, y, cells });
        }
      }
      candCache[id] = out;
      return out;
    }

    function place(layout, cand) {
      return {
        core: layout.core, extras: layout.extras, plotTypes: layout.plotTypes,
        placements: layout.placements.concat([{ id: cand.id, x: cand.x, y: cand.y, rot: cand.rot }])
      };
    }

    // 保留棋盘上已有建筑（只补空位模式）
    const seedPlacements = (cfg.keepExisting && baseLayout.placements || [])
      .map(p => ({ id: p.id, x: p.x, y: p.y, rot: p.rot || 0 }))
      .filter(p => BY_ID[p.id]);
    const seedCount = seedPlacements.length;

    // 供流建筑先铺的模式：客流是稀缺资源，先让地铁口 / 骑车站占好覆盖位，再往里填楼
    function coverageScore(layout, occ, c) {
      const cells = rangeOf({ id: c.id, x: c.x, y: c.y, rot: c.rot }, searchOpt) || [];
      let n = 0;
      cells.forEach(([x, y]) => { if (activeK.has(kk(x, y)) && !occ.has(kk(x, y))) n++; });
      return n;
    }

    function greedy(order, seed, mode) {
      const layout = {
        core: core, extras: (baseLayout.extras || []).slice(), plotTypes: baseLayout.plotTypes,
        placements: seedPlacements.map(p => ({ id: p.id, x: p.x, y: p.y, rot: p.rot }))
      };
      const occ = occupancy(layout);
      let ids = order;
      if (mode === 'providersFirst') {
        const provs = order.filter(id => BY_ID[id].cap <= 0);
        const scor = order.filter(id => BY_ID[id].cap > 0);
        provs.forEach(id => {
          let best = null, bestCov = -1;
          for (const c of candidates(id)) {
            if (c.cells.some(([x, y]) => occ.has(kk(x, y)))) continue;
            const cov = coverageScore(layout, occ, c);
            if (cov > bestCov) { bestCov = cov; best = c; }
          }
          if (!best) return;
          layout.placements.push({ id: best.id, x: best.x, y: best.y, rot: best.rot });
          best.cells.forEach(([x, y]) => occ.add(kk(x, y)));
        });
        ids = scor;
      }
      for (const id of ids) {
        const b = BY_ID[id];
        const baseTotal = evaluate(layout, searchOpt).total;
        const cands = candidates(id);
        let best = null, bestTotal = -Infinity;
        for (const c of cands) {
          if (c.cells.some(([x, y]) => occ.has(kk(x, y)))) continue;
          const res = evaluate(place(layout, c), searchOpt);
          if (res.total > bestTotal) { bestTotal = res.total; best = c; }
        }
        if (!best) continue;
        // 供流 / 光环类建筑若在这个位置一点分都加不出来，就不占格子
        if (b.cap <= 0 && bestTotal <= baseTotal + 1e-9) continue;
        layout.placements.push({ id: best.id, x: best.x, y: best.y, rot: best.rot });
        best.cells.forEach(([x, y]) => occ.add(kk(x, y)));
      }
      return layout;
    }

    function localSearch(layout, seed, maxPass) {
      let cur = layout;
      let curKey = evaluate(cur, searchOpt).total;
      for (let pass = 0; pass < (maxPass || 3); pass++) {
        let improved = false;
        const idxs = shuffle(cur.placements.map((_, i) => i).filter(i => i >= seedCount), seed);
        for (const idx of idxs) {
          const pl = cur.placements[idx];
          const rest = cur.placements.filter((_, i) => i !== idx);
          const occRest = occupancy({ placements: rest });
          let best = null, bestKey = curKey;
          for (const c of candidates(pl.id)) {
            if (c.cells.some(([x, y]) => occRest.has(kk(x, y)))) continue;
            const trial = { core: cur.core, extras: cur.extras, plotTypes: cur.plotTypes, placements: rest.concat([{ id: pl.id, x: c.x, y: c.y, rot: c.rot }]) };
            const res = evaluate(trial, searchOpt);
            if (res.total > bestKey + 1e-9) { bestKey = res.total; best = trial; }
          }
          if (best) { cur = best; curKey = bestKey; improved = true; }
        }
        if (!improved) break;
      }
      return { layout: cur, score: evaluate(cur, searchOpt).total, key: curKey };
    }

    // 先摆计分建筑占位，最后把供流 / 光环类建筑塞进收益最大的空位（更符合“先铺楼、再补路”的摆法）
    const scoringIds = list.filter(id => BY_ID[id].cap > 0);
    const providerIds = list.filter(id => BY_ID[id].cap <= 0);
    const scoreWeight = id => { const b = BY_ID[id]; return potentialOf(b) / (b.w * b.h); };
    scoringIds.sort((a, b) => scoreWeight(b) - scoreWeight(a));
    providerIds.sort((a, b) => orderWeight(BY_ID[b]) - orderWeight(BY_ID[a]));

    const seedRef = { s: 20261120 };
    let best = null;
    let monotoneFix = false;

    // 「上次的更优布局」当基线：加一张牌、改个参数，都不该让分数倒退
    // （只捞回当前牌库/棋盘还放得下的那部分，剩下的交给搜索）
    if (cfg.seedLayout && (cfg.seedLayout.placements || []).length) {
      const cntInv = {};
      list.forEach(id => { cntInv[id] = (cntInv[id] || 0) + 1; });
      const usedSeed = {}, occSeed = new Set(), kept = [];
      (cfg.seedLayout.placements || []).forEach(p => {
        const b = BY_ID[p.id]; if (!b) return;
        if ((usedSeed[p.id] || 0) >= (cntInv[p.id] || 0)) return;
        const cells = footprint(b, p.rot || 0, p.x, p.y);
        if (!cells.every(([x, y]) => activeK.has(kk(x, y)))) return;
        if (cells.some(([x, y]) => occSeed.has(kk(x, y)))) return;
        usedSeed[p.id] = (usedSeed[p.id] || 0) + 1;
        cells.forEach(([x, y]) => occSeed.add(kk(x, y)));
        kept.push({ id: p.id, x: p.x, y: p.y, rot: p.rot || 0 });
      });
      if (kept.length) {
        const seedLayout = { core: core, extras: (baseLayout.extras || []).slice(), plotTypes: baseLayout.plotTypes, placements: kept };
        const r = evaluate(seedLayout, searchOpt);
        best = { layout: seedLayout, score: r.total, key: r.key, res: r };
      }
    }

    for (let r = 0; r < restarts; r++) {
      let order;
      if (r === 0) {
        order = scoringIds.concat(providerIds);
      } else if (r === 1) {
        order = shuffle(scoringIds, seedRef).concat(providerIds);
      } else {
        const sc = scoringIds.map(id => ({ id, k: scoreWeight(id) * (0.7 + rnd(seedRef) * 0.7) }))
          .sort((a, b) => b.k - a.k).map(o => o.id);
        order = sc.slice();
        providerIds.forEach(id => {
          const pos = Math.floor(rnd(seedRef) * (order.length + 1));
          order.splice(pos, 0, id);
        });
        if (r % 4 === 0) order = shuffle(order, seedRef);
      }
      const layout = greedy(order, seedRef, r === 2 ? 'providersFirst' : 'normal');
      let res = evaluate(layout, searchOpt);
      if (!best || res.key > best.key) best = { layout, score: res.total, key: res.key, res };
      if (r < 4) {
        const ls = localSearch(layout, seedRef, 3);
        if (ls.key > best.key) best = { layout: ls.layout, score: ls.score, key: ls.key, res: evaluate(ls.layout, searchOpt) };
      }
    }

    // 最优解再精修一轮
    const ls = localSearch(best.layout, seedRef, 8, true);
    if (ls.key >= best.key) best = { layout: ls.layout, score: ls.score, key: ls.key, res: evaluate(ls.layout, searchOpt) };

    // 用剩余牌把空位补满（净收益为正才补；开了「尽量占满」则按 key 补，允许加分少/不加分）
    function remainFor(cur) {
      const wantCount = {}, haveCount = {};
      list.forEach(id => { wantCount[id] = (wantCount[id] || 0) + 1; });
      cur.placements.forEach(p => { haveCount[p.id] = (haveCount[p.id] || 0) + 1; });
      const out = [];
      Object.keys(wantCount).forEach(id => {
        const extra = wantCount[id] - (haveCount[id] || 0);
        for (let i = 0; i < extra; i++) out.push(id);
      });
      return out;
    }

    function refillAll(cur, allowFlat) {
      const remain = remainFor(cur);
      let curKey = evaluate(cur, searchOpt).total;
      for (let guard = 0; guard < 60 && remain.length; guard++) {
        const occ = occupancy(cur);
        let bestAdd = null, bestTotal = evaluate(cur, searchOpt).total;
        const tried = new Set();
        for (let k = 0; k < remain.length; k++) {
          const id = remain[k];
          if (tried.has(id)) continue;
          tried.add(id);
          for (const c of candidates(id)) {
            if (c.cells.some(([x, y]) => occ.has(kk(x, y)))) continue;
            const trial = place(cur, c);
            const res = evaluate(trial, searchOpt);
            const okAdd = allowFlat ? (res.total >= bestTotal - 1e-9) : (res.total > bestTotal + 1e-6);
            if (okAdd) { bestTotal = res.total; bestAdd = { k, trial, res }; }
          }
        }
        if (!bestAdd) break;
        cur = bestAdd.trial; curKey = evaluate(cur, searchOpt).total;
        remain.splice(bestAdd.k, 1);
      }
      return { layout: cur, res: evaluate(cur, searchOpt) };
    }

    // 清掉“拿掉不掉分”的建筑 → 用剩余牌补位 → 再清一轮（反复三遍，稳到不再涨分）
    for (let round = 0; round < 3; round++) {
      const prevBest = evaluate(best.layout, searchOpt).key;
      let cur = best.layout, curKey = evaluate(cur, searchOpt).total;
      if (!cfg.keepExisting) {
        for (let guard = 0; guard < 4; guard++) {
          let pruned = false;
          for (const p of cur.placements.slice()) {
            if (cur.placements.length <= 1) break;
            if (!cur.placements.includes(p)) continue;
            const trial = { core: cur.core, extras: cur.extras, plotTypes: cur.plotTypes, placements: cur.placements.filter(q => q !== p) };
            const sK = evaluate(trial, searchOpt).total;
            if (sK >= curKey - 1e-9) { cur = trial; curKey = sK; pruned = true; }
          }
          if (!pruned) break;
        }
      }

      const filled = refillAll(cur);
      cur = filled.layout; curKey = filled.res.total;

      // dbg
      if (false && typeof process !== 'undefined') console.log('round end', round, 'fillPref', fillPref, 'curPl', cur.placements.length, 'prevBest', prevBest, 'curKey', curKey, 'bestKey', best.key);
      if (cur !== best.layout) {
        const res = evaluate(cur, searchOpt);
        if (false && typeof process !== 'undefined') console.log(' try best', res.key, res.total, res.key >= prevBest - 1e-9);
        if (res.key >= prevBest - 1e-9) best = { layout: cur, score: res.total, key: res.key, res };
      }
      if (best.key <= prevBest + 1e-6) break;
    }

    // 大邻域搜索（ruin & recreate）：随机拆掉 2~3 栋再整体补回，能涨分就接受
    {
      const iters = cfg.rnr != null ? cfg.rnr : 14;
      for (let it = 0; it < iters; it++) {
        const cur = best.layout;
        const idxs = cur.placements.map((_, i) => i).filter(i => i >= seedCount);
        if (idxs.length < 2) break;
        const k = Math.min(idxs.length, 2 + (it % 2));
        const pick = shuffle(idxs, seedRef).slice(0, k);
        const rest = cur.placements.filter((_, i) => pick.indexOf(i) < 0);
        const trial = { core: cur.core, extras: cur.extras, plotTypes: cur.plotTypes, placements: rest };
        const filled = refillAll(trial);
        if (filled.res.key > best.key + 1e-6) {
          best = { layout: filled.layout, score: filled.res.total, key: filled.res.key, res: filled.res };
        }
      }
      const after = localSearch(best.layout, seedRef, 3);
      if (after.key > best.key + 1e-9) best = { layout: after.layout, score: after.score, key: after.key, res: evaluate(after.layout, searchOpt) };
    }

    // 供流 / 光环建筑再走一轮专属重定位：一次只动一栋，穷举它所有能落的位置
    for (let pass = 0; pass < 5; pass++) {
      let moved = false;
      for (let idx = 0; idx < best.layout.placements.length; idx++) {
        const pl = best.layout.placements[idx];
        const b = BY_ID[pl.id];
        if (!b || b.cap > 0) continue;
        const rest = best.layout.placements.filter((_, i) => i !== idx);
        const occRest = occupancy({ placements: rest });
        let bestTrial = null, bestTotal = best.key;
        for (const c of candidates(pl.id)) {
          if (c.cells.some(([x, y]) => occRest.has(kk(x, y)))) continue;
          const trial = { core: best.layout.core, extras: best.layout.extras, plotTypes: best.layout.plotTypes, placements: rest.concat([{ id: pl.id, x: c.x, y: c.y, rot: c.rot }]) };
          const res = evaluate(trial, searchOpt);
          if (res.key > bestTotal + 1e-6) { bestTotal = res.key; bestTrial = { trial, res }; }
        }
        if (bestTrial) {
          best = { layout: bestTrial.trial, score: bestTrial.res.total, key: bestTotal, res: bestTrial.res };
          moved = true;
        }
      }
      if (!moved) break;
    }


    // 「保证两个交通建筑相邻」：定向修复，必要时牺牲极小分数换成立（深度搜索结束后可再调用一次）
    function enforceTrafficAdjacent() {
      if (!(prefs && prefs.on && prefs.trafficAdjacent)) return;
      const cellOf = p => footprint(BY_ID[p.id], p.rot || 0, p.x, p.y);
      const adjacentOk = (layout) => {
        const provs = layout.placements.filter(p => (BY_ID[p.id] || {}).cap <= 0);
        if (provs.length < 2) return true;
        for (let i = 0; i < provs.length; i++) for (let j = i + 1; j < provs.length; j++) {
          for (const [ax, ay] of cellOf(provs[i])) for (const [bx, by] of cellOf(provs[j]))
            if (Math.abs(ax - bx) + Math.abs(ay - by) === 1) return true;
        }
        return false;
      };
      for (let pass = 0; pass < 3 && !adjacentOk(best.layout); pass++) {
        let pick = null;
        for (const p of best.layout.placements) {
          if ((BY_ID[p.id] || {}).cap > 0) continue;
          const rest = best.layout.placements.filter(q => q !== p);
          const base = { core: best.layout.core, extras: best.layout.extras, plotTypes: best.layout.plotTypes, placements: rest };
          const occ = occupancy(base);
          for (const c of candidates(p.id)) {
            if (c.cells.some(([x, y]) => occ.has(kk(x, y)))) continue;
            const trial = { core: base.core, extras: base.extras, plotTypes: base.plotTypes,
              placements: rest.concat([{ id: c.id, x: c.x, y: c.y, rot: c.rot }]) };
            if (!adjacentOk(trial)) continue;
            const res = evaluate(trial, searchOpt);
            if (!pick || res.key > pick.res.key) pick = { trial, res };
          }
        }
        if (!pick) break;
        best = { layout: pick.trial, score: pick.res.total, key: pick.res.key, res: pick.res };
      }
    }
    enforceTrafficAdjacent();


    /* ---------- 深度搜索：束搜索 + 多样解精修 + 大邻域迭代 ---------- */
    if (cfg.deep) {
      const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
      const tDeep = now();
      const budget = cfg.budgetMs || 2600;
      // 安全阀：budgetMs 传 Infinity 时按纯迭代预算跑（结果与设备快慢无关），这里只防极端大盘卡死
      const hardCap = cfg.hardCapMs || (budget === Infinity ? 15000 : budget);
      const capMs = v => Math.min(v, hardCap);

      const cnt = {};
      list.forEach(id => { cnt[id] = (cnt[id] || 0) + 1; });
      const seed0 = {
        core: core, extras: (baseLayout.extras || []).slice(), plotTypes: baseLayout.plotTypes,
        placements: seedPlacements.map(p => ({ id: p.id, x: p.x, y: p.y, rot: p.rot }))
      };
      const base = evaluate(seed0, searchOpt);
      const used0 = {};
      seed0.placements.forEach(p => { used0[p.id] = (used0[p.id] || 0) + 1; });

      function beamRun(width) {
        let beam = [{ layout: seed0, s: base.total, key: base.key, used: used0 }];
        const seen = new Set();
        for (let lv = 0; lv < list.length; lv++) {
          const next = [];
          for (const st of beam) {
            const occ = occupancy(st.layout);
            const tried = new Set();
            for (const id of list) {
              if ((st.used[id] || 0) >= cnt[id]) continue;
              if (tried.has(id)) continue;
              tried.add(id);
              for (const c of candidates(id)) {
                if (c.cells.some(([x, y]) => occ.has(kk(x, y)))) continue;
                const trial = { core: st.layout.core, extras: st.layout.extras, plotTypes: st.layout.plotTypes,
                  placements: st.layout.placements.concat([{ id: id, x: c.x, y: c.y, rot: c.rot }]) };
                const res = evaluate(trial, searchOpt);
                const used = Object.assign({}, st.used);
                used[id] = (used[id] || 0) + 1;
                next.push({ layout: trial, s: res.total, key: res.key, used: used });
              }
            }
          }
          if (!next.length) break;
          next.sort((a, b) => b.key - a.key);
          const kept = [];
          for (const cand of next) {
            const fp = cand.layout.placements.map(p => p.id + '@' + p.x + ',' + p.y).sort().join('|');
            if (seen.has(fp)) continue;
            seen.add(fp);
            kept.push(cand);
            if (kept.length >= width) break;
          }
          beam = kept;
          if (now() - tDeep > capMs(budget * 0.55) || EVALS > workCap) break;
        }
        return beam;
      }

      function polish(layout) {
        const lsA = localSearch(layout, seedRef, 3);
        let cur = lsA.layout;
        for (let pass = 0; pass < 2; pass++) {
          let moved = false;
          for (let idx = 0; idx < cur.placements.length; idx++) {
            const pl = cur.placements[idx];
            if ((BY_ID[pl.id] || {}).cap > 0) continue;
            const rest = cur.placements.filter((_, i) => i !== idx);
            const occRest = occupancy({ placements: rest });
            let bestTrial = null, bestKey = evaluate(cur, searchOpt).key;
            for (const c of candidates(pl.id)) {
              if (c.cells.some(([x, y]) => occRest.has(kk(x, y)))) continue;
              const trial = { core: cur.core, extras: cur.extras, plotTypes: cur.plotTypes,
                placements: rest.concat([{ id: pl.id, x: c.x, y: c.y, rot: c.rot }]) };
              const res = evaluate(trial, searchOpt);
              if (res.key > bestKey + 1e-6) { bestKey = res.key; bestTrial = trial; }
            }
            if (bestTrial) { cur = bestTrial; moved = true; }
          }
          if (!moved) break;
        }
        const filled = refillAll(cur);
        return filled.layout;
      }

      const width = cfg.beam || (list.length <= 14 ? 200 : 56);
      const beams = beamRun(width);
      for (let i = 0; i < beams.length && i < 8; i++) {
        const cand = polish(beams[i].layout);
        const res = evaluate(cand, searchOpt);
        if (!best || res.key > best.key + 1e-9) best = { layout: cand, score: res.total, key: res.key, res };
        if (now() - tDeep > capMs(budget * 0.85) || EVALS > workCap) break;
      }

      let rnrIters = 0;
      const rnrTarget = cfg.rnrIters != null ? cfg.rnrIters : 42;
      while (rnrIters < rnrTarget && EVALS < workCap && now() - tDeep < capMs(budget)) {
        rnrIters++;
        const cur = best.layout;
        const idxs = cur.placements.map((_, i) => i).filter(i => i >= seedCount);
        if (idxs.length < 3) break;
        const kMax = Math.min(idxs.length, 6);
        const k = 3 + Math.floor(rnd(seedRef) * (kMax - 2));
        const pick = shuffle(idxs, seedRef).slice(0, k);
        const rest = cur.placements.filter((_, i) => pick.indexOf(i) < 0);
        const trial = { core: cur.core, extras: cur.extras, plotTypes: cur.plotTypes, placements: rest };
        const filled = refillAll(trial);
        let cand = filled.layout, res = filled.res;
        if (res.key > best.key - 45) {
          cand = polish(cand);
          res = evaluate(cand, searchOpt);
        }
        if (res.key > best.key + 1e-6) best = { layout: cand, score: res.total, key: res.key, res: res };
      }

      const afterDeep = localSearch(best.layout, seedRef, 2);
      if (afterDeep.key > best.key + 1e-9) {
        best = { layout: afterDeep.layout, score: afterDeep.score, key: afterDeep.key, res: evaluate(afterDeep.layout, searchOpt) };
      }
      enforceTrafficAdjacent();

      if (typeof process !== 'undefined' && process.env && process.env.SOLVE_TRACE) {
        console.log('[deep] width=' + width + ' beams=' + beams.length + ' rnr=' + rnrIters + ' best=' + Math.round(best.score));
      }
    }

    /* ---------- 偏好精修：总分不变 / 更高时，才按偏好换摆法 ---------- */
    if (prefs && prefs.on) {
      const prefScore = res => (res.total * 1e6) + (res.pref || 0);
      let cur = best.layout;
      let curRes = evaluate(cur, opt);
      let curRank = prefScore(curRes);
      for (let pass = 0; pass < 3; pass++) {
        let moved = false;
        for (let idx = 0; idx < cur.placements.length; idx++) {
          const pl = cur.placements[idx];
          const rest = cur.placements.filter((_, i) => i !== idx);
          const occRest = occupancy({ placements: rest });
          let bestTrial = null, bestRank = curRank;
          for (const c of candidates(pl.id)) {
            if (c.cells.some(([x, y]) => occRest.has(kk(x, y)))) continue;
            const trial = { core: cur.core, extras: cur.extras, plotTypes: cur.plotTypes,
              placements: rest.concat([{ id: pl.id, x: c.x, y: c.y, rot: c.rot }]) };
            const res = evaluate(trial, opt);
            if (res.total < curRes.total - 1e-9) continue;   // 掉分一律不接受
            const rank = prefScore(res);
            if (rank > bestRank + 1e-9) { bestRank = rank; bestTrial = { trial, res }; }
          }
          if (bestTrial) { cur = bestTrial.trial; curRes = bestTrial.res; curRank = bestRank; moved = true; }
        }
        if (!moved) break;
      }
      if (curRes.total >= best.score - 1e-9) best = { layout: cur, score: curRes.total, key: curRes.key, res: curRes };
      if (fillPrefUser) {
        const filled = refillAll(best.layout, true);
        if (filled.res.total >= best.score - 1e-9) best = { layout: filled.layout, score: filled.res.total, key: filled.res.key, res: filled.res };
      }
      enforceTrafficAdjacent();
    }

    // 单调性保底：牌库里如果有牌一次都没摆上，说明它只把搜索轨迹带偏了（多放牌不该掉分）。
    // 用「不含这些牌」的牌库再跑一次（预算收窄），只要分数更高就采用它。
    if (!cfg.noMonotone) {
      const usedIds = new Set(best.layout.placements.map(p => p.id));
      const unusedIds = list.filter(id => !usedIds.has(id));
      if (unusedIds.length) {
        const subInv = {};
        Object.keys(inventory || {}).forEach(id => {
          const n = Math.max(0, Math.min(cfg.maxEach || 8, Math.round(inventory[id] || 0)));
          const drop = unusedIds.filter(u => u === id).length;
          subInv[id] = Math.max(0, n - drop);
        });
        if (Object.keys(subInv).some(id => subInv[id] > 0)) {
          const alt = optimize(baseLayout, options, subInv, Object.assign({}, cfg, {
            noMonotone: true,
            restarts: restarts,
            budgetMs: Math.max(1100, Math.round((cfg.budgetMs || 2600) * 0.6))
          }));
          if (alt && alt.result && alt.result.key > best.key + 1e-6) {
            best = { layout: alt.layout, score: alt.result.total, key: alt.result.key, res: alt.result };
            monotoneFix = true;
          }
        }
      }
    }

    const t1 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    return { layout: best.layout, result: best.res || evaluate(best.layout, opt), ms: Math.round(t1 - t0), requested: list.length, monotoneFix: !!monotoneFix };
  }

  /* ------------------------------------------------------------------ */

  function createDemo() {
    const pl = (id, x, y, rot) => ({ id, x, y, rot: rot || 0 });
    return {
      core: 5,
      extras: [[2, 7], [3, 7], [4, 7]],
      placements: [
        pl('Arcade', 2, 2),
        pl('Gacha', 3, 2),
        pl('BikeStation', 3, 3),
        pl('OneCafe', 4, 3),
        pl('Metro', 2, 4, 1),
        pl('CityGarden', 2, 3),
        pl('Cinema', 4, 4),
        pl('BrandHotel', 5, 3),
        pl('Bread', 5, 5),
        pl('Metro', 6, 5),
        pl('OneCafe', 4, 6)
      ]
    };
  }

  /** 某栋建筑的作用范围（供流 / 光环 / 调度室两端），用于 UI 高亮校验 */
  function rangeOf(pl, options) {
    const b = BY_ID[pl.id]; if (!b) return [];
    const opt = normOpt(options);
    const fx = b.fx || {};
    const cells = footprint(b, pl.rot, pl.x, pl.y);
    if (fx.type === 'trafficLine') return metroRangeCells(pl, b, opt);
    if (fx.type === 'trafficShortSide') {
      const rotated = (pl.rot || 0) % 2 === 1;
      const w = rotated ? b.h : b.w;
      const h = rotated ? b.w : b.h;
      return (h >= w) ? [[pl.x, pl.y - 1], [pl.x, pl.y + h]] : [[pl.x - 1, pl.y], [pl.x + w, pl.y]];
    }
    if (fx.type === 'trafficAround') {
      const self = new Set(cells.map(([x, y]) => kk(x, y)));
      const out = [];
      cells.forEach(([x, y]) => D8.forEach(([dx, dy]) => {
        const k = kk(x + dx, y + dy);
        if (!self.has(k)) { self.add(k); out.push([x + dx, y + dy]); }
      }));
      return out;
    }
    if (fx.type === 'auraCap' || fx.type === 'auraConv' || fx.type === 'auraGod') {
      const self = new Set(cells.map(([x, y]) => kk(x, y)));
      const out = [];
      cells.forEach(([x, y]) => D4.forEach(([dx, dy]) => {
        const k = kk(x + dx, y + dy);
        if (!self.has(k)) { self.add(k); out.push([x + dx, y + dy]); }
      }));
      return out;
    }
    return [];
  }

  function evalCount() { return EVALS; }
  function resetEvals() { EVALS = 0; }
  /* 固定工作量预算：按棋盘格数摊平（格数越大每次评估越贵），让同样的输入在任何设备跑出同一个解 */
  function workBudgetFor(core) {
    const cells = (core || 5) * (core || 5);
    return Math.round(120000 * 25 / cells / 1000) * 1000;
  }

  return {
    GRID, D4, D8, MIN_CORE, MAX_CORE,
    coreRange, ringOf, footprint, activeCells, layoutSpan, occupancy, validatePlacement, softCheck,
    evaluate, scoreOf, optimize, createDemo, potentialOf, rangeOf, plotTypeAt,
    evalCount, resetEvals, workBudgetFor,
    getBuilding: id => BY_ID[id],
    buildings: BUILDINGS, themes: THEMES
  };
});

