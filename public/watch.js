(function(){
  const D = window.GAME_DATA, E = window.GameEngine, ICONS = window.__ICONS__ || {};
  const $ = s => document.querySelector(s);
  const roomId = new URLSearchParams(location.search).get('room');
  if (!roomId) { document.body.innerHTML = '<div class="center"><div class="box">缺少 room 参数</div></div>'; return; }
  $('#roomId').textContent = roomId;
  $('#roomTag').textContent = '#' + roomId;

  function icon(file) { return ICONS[file] || ''; }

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

  function render(v) {
    $('#pcount').textContent = v.players.length;
    $('#tick').textContent = v.version;
    $('#players').innerHTML = v.players.map(p => {
      const state = p.phase === 'dead' ? '<span class="bad">已淘汰</span>' : (p.phase === 'victory' ? '<span class="ok">已通关</span>' : (p.phase === 'shop' ? '商店' : '摆放中'));
      return '<div class="pcard"><div class="hd"><div><b>' + p.name + '</b> <span style="color:var(--muted)">' + state + '</span></div>'
        + '<div style="color:var(--muted)">第 ' + (p.roundIndex + 1) + ' 关 · 目标 ' + p.target + '</div></div>'
        + '<div style="display:flex;gap:12px;color:var(--muted);font-size:12px;margin-bottom:8px">'
        + '<span>过关 <b class="ok">' + p.roundsCleared + '</b></span>'
        + '<span>当前 <b>' + p.preview + '</b></span>'
        + '<span>金币 <b class="gold">' + p.coins + '</b></span>'
        + '<span>最后 <b>' + p.lastScore + '</b></span></div>'
        + '<div class="bd">' + boardHtml(p.board) + '</div></div>';
    }).join('');
    $('#rank').innerHTML = v.rank.map(r => '<div class="row"><span>' + r.place + '. ' + r.name + '</span><span>' + r.roundsCleared + ' 关 · ' + r.lastScore + ' 分</span></div>').join('');
    $('#log').innerHTML = v.log.slice().reverse().map(x => {
      const p = v.players.find(q => q.id === x.playerId);
      return '<div><span style="color:var(--muted)">' + (p ? p.name : '?') + '</span> ' + (x.detail || x.type) + '</div>';
    }).join('');
  }

  const es = new EventSource('/api/rooms/' + roomId + '/watch');
  es.onmessage = e => { try { render(JSON.parse(e.data)); } catch (err) {} };
})();
