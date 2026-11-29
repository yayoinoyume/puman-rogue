(function(){
  const D = window.GAME_DATA, E = window.GameEngine, ICONS = window.__ICONS__ || {};
  const $ = s => document.querySelector(s);
  const roomId = new URLSearchParams(location.search).get('room');
  if (!roomId) { document.body.innerHTML = '<div class="center"><div class="box">缺少 room 参数</div></div>'; return; }
  $('#roomId').textContent = roomId;
  $('#roomTag').textContent = '#' + roomId;

  let V = null, tab = 'events';

  function icon(file) { return ICONS[file] || ''; }
  function time(t) { const d = new Date(t); return ('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2)+':'+('0'+d.getSeconds()).slice(-2); }
  function ago(t) { if (!t) return '—'; const s = Math.max(0, Math.round((Date.now()-t)/1000)); return s < 1 ? '刚刚' : (s < 60 ? s + 's 前' : Math.floor(s/60) + 'm 前'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }

  function boardHtml(board) {
    if (!board) return '';
    const active = new Set();
    const r = E.coreRange(board.core);
    for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) active.add(x + ',' + y);
    (board.extras || []).forEach(([x, y]) => active.add(x + ',' + y));
    const at = {};
    (board.placements || []).forEach(pl => {
      const b = D.BY_ID[pl.id]; if (!b) return;
      E.footprint(b, pl.rot, pl.x, pl.y).forEach(([x, y]) => at[x + ',' + y] = pl);
    });
    let html = '';
    for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
      const k = x + ',' + y, on = active.has(k);
      const plot = (board.plotTypes || {})[k] || 'normal';
      const pl = at[k], b = pl && D.BY_ID[pl.id];
      html += '<div class="cell' + (on ? ' on' : '') + (plot !== 'normal' ? ' plot-' + plot : '') + '">'
        + (b ? '<img src="' + icon(b.icon) + '" alt="">' : '') + '</div>';
    }
    return html;
  }

  function playerCards(v) {
    return v.players.map(p => {
      const state = p.phase === 'dead' ? '<span class="bad">已淘汰</span>' : (p.phase === 'retired' ? '<span class="gold">已退赛</span>' : (p.phase === 'victory' ? '<span class="ok">已通关</span>' : (p.phase === 'shop' ? '商店' : '摆放中')));
      const last = (p.thoughts && p.thoughts.length) ? p.thoughts[p.thoughts.length - 1].text : '';
      return '<div class="pcard"><div class="hd"><div><b>' + esc(p.name) + '</b> <span style="color:var(--muted)">' + state + '</span></div>'
        + '<div style="color:var(--muted)">第 ' + (p.roundIndex + 1) + ' 关 · 目标 ' + p.target + '</div></div>'
        + '<div style="display:flex;gap:12px;color:var(--muted);font-size:12px;margin-bottom:6px;flex-wrap:wrap">'
        + '<span>过关 <b class="ok">' + p.roundsCleared + '</b></span>'
        + '<span>当前 <b>' + p.preview + '</b></span>'
        + '<span>金币 <b class="gold">' + p.coins + '</b></span>'
        + '<span>最后 <b>' + p.lastScore + '</b></span>'
        + '<span>动作 <b>' + p.actions + '</b>' + (p.rejects ? ' <b class="bad">拒' + p.rejects + '</b>' : '') + '</span>'
        + '<span>活跃 <b>' + ago(p.lastActionAt) + '</b></span>'
        + '</div>'
        + (last ? '<div style="color:var(--muted);font-size:12px;margin-bottom:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="' + esc(last) + '">💭 ' + esc(last) + '</div>' : '')
        + '<div class="bd">' + boardHtml(p.board) + '</div></div>';
    }).join('');
  }

  function eventList(v) {
    const names = {};
    v.players.forEach(p => names[p.id] = p.name);
    return v.log.slice().reverse().map(e => {
      let extra = '';
      if (e.data) {
        if (e.data.delta != null && e.type === 'place') extra += ' <b class="' + (e.data.delta >= 0 ? 'ok' : 'bad') + '">' + (e.data.delta >= 0 ? '+' : '') + e.data.delta + ' 分</b>';
        if (e.type === 'pass' || e.type === 'dead') extra += ' <span style="color:var(--muted)">基础 ' + e.data.base + ' ×' + e.data.mult + (e.data.points ? ' +' + e.data.points : '') + '</span>';
        if (e.data.price) extra += ' <span class="gold">-' + e.data.price + ' 金</span>';
        if (e.data.reward) extra += ' <span class="gold">+' + e.data.reward + ' 金</span>';
        if (e.data.cost) extra += ' <span class="gold">-' + e.data.cost + ' 金</span>';
        if (e.type === 'illegal') extra += ' <span class="bad">' + esc(JSON.stringify(e.data.action)) + '</span>';
      }
      const cls = e.type === 'pass' || e.type === 'victory' ? 'ok' : (e.type === 'dead' || e.type === 'illegal' || e.type === 'giveup' ? 'bad' : '');
      return '<div style="padding:4px 0;border-bottom:1px dashed rgba(255,255,255,.05)">'
        + '<span style="color:var(--muted)">' + time(e.t) + '</span> '
        + '<b>' + esc(names[e.playerId] || '?') + '</b> '
        + '<span class="' + cls + '">' + esc(e.detail) + '</span>' + extra + '</div>';
    }).join('') || '<div style="color:var(--muted)">还没有事件</div>';
  }

  function thoughtList(v) {
    const all = [];
    v.players.forEach(p => (p.thoughts || []).forEach(t => all.push({ name: p.name, t: t.t, text: t.text })));
    all.sort((a, b) => b.t - a.t);
    return all.map(x => '<div style="padding:6px 0;border-bottom:1px dashed rgba(255,255,255,.05)">'
      + '<div style="color:var(--muted);font-size:11px">' + time(x.t) + ' · <b>' + esc(x.name) + '</b></div>'
      + '<div style="white-space:pre-wrap">' + esc(x.text) + '</div></div>').join('') || '<div style="color:var(--muted)">还没有思考上报</div>';
  }

  function rankList(v) {
    return v.rank.map(r => '<div class="row"><span>' + r.place + '. ' + esc(r.name) + (r.phase === 'dead' ? ' <span class="bad">淘汰</span>' : (r.phase === 'retired' ? ' <span class="gold">退赛</span>' : '')) + '</span><span>' + r.roundsCleared + ' 关 · ' + r.lastScore + ' 分</span></div>').join('');
  }

  function render(v) {
    V = v;
    $('#pcount').textContent = v.players.length;
    $('#tick').textContent = v.version;
    $('#players').innerHTML = playerCards(v);
    $('#tabBody').innerHTML = tab === 'events' ? eventList(v) : (tab === 'thoughts' ? thoughtList(v) : rankList(v));
  }

  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-tab]');
    if (!b) return;
    tab = b.dataset.tab;
    document.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('active', x === b));
    if (V) render(V);
  });

  const es = new EventSource('/api/rooms/' + roomId + '/watch');
  es.onmessage = e => { try { render(JSON.parse(e.data)); } catch (err) { console.error('[watch] render error', err); } };
})();
