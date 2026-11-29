(function(){
  const D = window.GAME_DATA, E = window.GameEngine, STRAT = window.STRATEGY_DATA, ICONS = window.__ICONS__ || {};
  const $ = s => document.querySelector(s);
  const qs = new URLSearchParams(location.search);
  const roomId = qs.get('room') || localStorage.getItem('puman.room');
  const token = localStorage.getItem('puman.token');
  if (!roomId || !token) { location.href = '/'; return; }
  $('#roomTag').textContent = '#' + roomId;

  let V = null, sel = null, rot = 0, es = null;

  function icon(file) { return ICONS[file] || ''; }
  function jokerIcon(file) { return (window.__JOKER_ICONS__ || {})[file] || ''; }
  function toast(msg) {
    const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg; document.body.appendChild(d);
    setTimeout(() => d.remove(), 2200);
  }

  async function act(action) {
    try {
      const r = await fetch('/api/rooms/' + roomId + '/action', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, action })
      });
      const d = await r.json();
      if (!r.ok) toast(d.error || '操作失败');
      else if (d.state) render(d.state);
    } catch (e) { toast('网络错误'); }
  }

  function activeSet(me) {
    const s = new Set();
    const r = E.coreRange(me.layout.core);
    for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) s.add(x + ',' + y);
    (me.layout.extras || []).forEach(([x, y]) => s.add(x + ',' + y));
    return s;
  }

  function placementAt(me, x, y) {
    for (const pl of me.layout.placements) {
      const b = D.BY_ID[pl.id]; if (!b) continue;
      if (E.footprint(b, pl.rot, pl.x, pl.y).some(([cx, cy]) => cx === x && cy === y)) return pl;
    }
    return null;
  }

  function renderBoard(me) {
    const board = $('#board');
    const active = activeSet(me);
    const opt = { core: me.layout.core, limits: (me.round && me.round.limits) || [], allowRing2: false, mult: 1 };
    const hint = new Set();
    if (sel && me.phase === 'playing') {
      for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
        if (E.validatePlacement(me.layout, { id: sel, x, y, rot }, opt).ok) hint.add(x + ',' + y);
      }
    }
    let html = '';
    for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
      const k = x + ',' + y;
      const on = active.has(k);
      const plot = (me.layout.plotTypes || {})[k] || 'normal';
      const pl = placementAt(me, x, y);
      const b = pl && D.BY_ID[pl.id];
      html += '<div class="cell' + (on ? ' on' : '') + (plot !== 'normal' ? ' plot-' + plot : '') + (hint.has(k) ? ' hint' : '') + '" data-x="' + x + '" data-y="' + y + '" title="' + (plot !== 'normal' ? plot : '') + '">'
        + (b ? '<img src="' + icon(b.icon) + '" alt="">' : '') + '</div>';
    }
    board.innerHTML = html;
  }

  function renderHand(me) {
    const counts = {};
    me.hand.forEach(id => counts[id] = (counts[id] || 0) + 1);
    const used = me.used || {};
    let html = '';
    Object.keys(counts).forEach(id => {
      const b = D.BY_ID[id]; if (!b) return;
      const left = counts[id] - (used[id] || 0);
      html += '<div class="card' + (sel === id ? ' sel' : '') + (left <= 0 ? ' used' : '') + '" data-id="' + id + '">'
        + '<div class="qty">' + left + '/' + counts[id] + '</div>'
        + '<img src="' + icon(b.icon) + '" alt=""><div class="nm">' + b.name + '</div></div>';
    });
    $('#hand').innerHTML = html || '<div style="color:var(--muted)">牌库是空的</div>';
  }

  function renderSide(me) {
    const L = (me.round && me.round.limits) || [];
    const BY_LIMIT = {};
    (D.LIMITS || []).forEach(l => BY_LIMIT[l.id] = l);
    $('#limits').innerHTML = L.length ? L.map(id => '<span class="tag warn" title="' + (BY_LIMIT[id] ? BY_LIMIT[id].rule : '') + '">' + (BY_LIMIT[id] ? BY_LIMIT[id].name : id) + '</span>').join('') : '<span class="tag">无</span>';
    $('#jokers').innerHTML = me.jokers.length ? me.jokers.map(code => {
      const c = STRAT.BY_CODE[code]; if (!c) return '';
      return '<span class="tag" title="' + c.effect + '">' + c.name + '</span>';
    }).join('') : '<span class="tag">无</span>';
    $('#jokerCount').textContent = me.jokers.length;
    $('#rank').innerHTML = (V.rank || []).map(r => '<div class="row"><span>' + r.place + '. ' + r.name + '</span><span>' + r.roundsCleared + ' 关 · ' + r.lastScore + ' 分</span></div>').join('');
    $('#log').innerHTML = (V.log || []).slice().reverse().map(x => {
      const d = x.data && x.data.delta != null ? ' <b class="' + (x.data.delta >= 0 ? 'ok' : 'bad') + '">' + (x.data.delta >= 0 ? '+' : '') + x.data.delta + '</b>' : '';
      return '<div>' + (x.detail || x.type) + d + '</div>';
    }).join('');
  }

  function renderShop(me) {
    const mask = $('#shopMask');
    if (me.phase !== 'shop' || !me.shop) { mask.innerHTML = ''; return; }
    const s = me.shop;
    let html = '<div class="shop-mask"><div class="shop"><h2 style="margin:0 0 4px">第 ' + me.round.index + ' 关通过</h2>'
      + '<div style="color:var(--muted)">得分 ' + me.lastScore + ' / 目标 ' + me.round.target + ' · 金币 <b class="gold">' + me.coins + '</b></div>'
      + '<div class="offers">';
    s.offers.forEach((o, i) => {
      const b = o.kind === 'building' ? D.BY_ID[o.id] : STRAT.BY_CODE[o.code];
      const src = o.kind === 'building' ? icon(b && b.icon) : jokerIcon(b && b.icon);
      html += '<div class="offer' + (o.sold ? ' sold' : '') + '"><img src="' + src + '" alt=""><div>' + o.name + '</div>'
        + '<div style="color:var(--muted);font-size:11px">' + (o.kind === 'building' ? '建筑' : '策略牌') + '</div>'
        + '<div class="p">' + o.price + ' 金币</div>'
        + (o.sold ? '<div class="ok">已购买</div>' : '<button data-buy="' + i + '">购买</button>')
        + '</div>';
    });
    html += '</div><div style="display:flex;gap:8px;justify-content:flex-end">'
      + '<button id="btnReroll">重 roll（' + s.rerollCost + '）</button>'
      + '<button class="primary" id="btnNext">下一关</button></div></div></div>';
    mask.innerHTML = html;
  }

  function render(v) {
    V = v; const me = v.me;
    $('#roundNo').textContent = me.round ? me.round.index : '-';
    $('#target').textContent = me.round ? me.round.target : '-';
    $('#preview').textContent = me.preview ? me.preview.total : 0;
    $('#coins').textContent = me.coins;
    $('#mult').textContent = '×' + (me.preview ? (Math.round(me.preview.mult * 100) / 100) : 1);
    $('#btnSettle').disabled = me.phase !== 'playing';
    $('#btnClear').disabled = me.phase !== 'playing';
    renderBoard(me); renderHand(me); renderSide(me); renderShop(me);
    if (me.phase === 'dead' || me.phase === 'victory' || me.phase === 'retired') showEnd(me);
  }

  function showEnd(me) {
    if ($('#endMask')) return;
    const div = document.createElement('div');
    div.id = 'endMask'; div.className = 'shop-mask';
    div.innerHTML = '<div class="shop" style="text-align:center"><h2>' + (me.phase === 'victory' ? '通关！' : '本局结束') + '</h2>'
      + '<div style="color:var(--muted);margin:8px 0 16px">过关 ' + me.roundsCleared + ' 关 · 最后一关 ' + me.lastScore + ' 分</div>'
      + '<div class="rank" style="text-align:left">' + (V.rank || []).map(r => '<div class="row"><span>' + r.place + '. ' + r.name + '</span><span>' + r.roundsCleared + ' 关 · ' + r.lastScore + ' 分</span></div>').join('') + '</div>'
      + '<div style="margin-top:16px;display:flex;gap:8px;justify-content:center"><a href="/watch.html?room=' + roomId + '"><button>去观战</button></a><a href="/"><button class="primary">再来一局</button></a></div></div>';
    document.body.appendChild(div);
  }

  document.addEventListener('click', ev => {
    const buy = ev.target.closest('[data-buy]');
    if (buy) return act({ type: 'buy', index: +buy.dataset.buy });
    const reroll = ev.target.closest('#btnReroll');
    if (reroll) return act({ type: 'reroll' });
    const next = ev.target.closest('#btnNext');
    if (next) return act({ type: 'next' });
    const card = ev.target.closest('.card');
    if (card) { sel = card.dataset.id; rot = 0; render(V); return; }
    const cell = ev.target.closest('.cell');
    if (!cell) return;
    const x = +cell.dataset.x, y = +cell.dataset.y;
    const me = V.me;
    if (me.phase !== 'playing') return;
    const pl = placementAt(me, x, y);
    if (pl) return act({ type: 'pickup', x, y });
    if (!sel) return toast('先点一张手牌');
    act({ type: 'place', id: sel, x, y, rot });
  });

  $('#btnRot').onclick = () => { rot = rot ? 0 : 1; toast('旋转 ' + (rot ? '90°' : '0°')); if (V) renderBoard(V.me); };
  $('#btnClear').onclick = () => act({ type: 'clear' });
  $('#btnSettle').onclick = () => act({ type: 'settle' });

  es = new EventSource('/api/rooms/' + roomId + '/state?token=' + encodeURIComponent(token));
  es.onmessage = e => { try { render(JSON.parse(e.data)); } catch (err) {} };
  es.onerror = () => { /* EventSource 自动重连 */ };
})();
