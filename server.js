/* 零依赖裁判服务器：静态页 + HTTP API + SSE 推送 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Room } = require('./src/game');

const PORT = process.env.PORT || 5173;
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const SRC = path.join(ROOT, 'src');
const rooms = new Map();
const clients = new Set();
const lastAction = new Map();
const lastThought = new Map();
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon' };

function json(res, code, obj) {
  const s = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' });
  res.end(s);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let n = 0; const chunks = [];
    req.on('data', c => { n += c.length; if (n > 1e6) { reject(new Error('body too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}

function newId(n) { return crypto.randomBytes(n).toString('hex'); }

function serveFile(res, file, fallback404) {
  fs.readFile(file, (err, data) => {
    if (err) { if (fallback404) return serveFile(res, path.join(PUBLIC, '404.html'), false); res.writeHead(404); return res.end('Not Found'); }
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': (ext === '.html' || ext === '.js' || ext === '.css') ? 'no-store' : 'public, max-age=3600' });
    res.end(data);
  });
}

function safeJoin(base, rel) {
  const p = path.normalize(path.join(base, rel));
  return p.startsWith(base + path.sep) ? p : null;
}

function sseOpen(req, res, room, playerId) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*',
    'X-Accel-Buffering': 'no'
  });
  res.write('retry: 1500\n\n');
  const client = { res, room, playerId, last: -1, alive: true };
  clients.add(client);
  const hb = setInterval(() => { if (!client.alive) return; try { res.write(': ping\n\n'); } catch (e) { client.alive = false; } }, 20000);
  req.on('close', () => { client.alive = false; clearInterval(hb); clients.delete(client); });
}

function send(client, payload) {
  if (!client.alive) return;
  try { client.res.write('data: ' + JSON.stringify(payload) + '\n\n'); }
  catch (e) { client.alive = false; clients.delete(client); }
}

setInterval(() => {
  for (const c of clients) {
    try {
      const v = c.playerId ? c.room.view(c.playerId) : c.room.watch();
      if (v.version !== c.last) { c.last = v.version; send(c, v); }
    } catch (e) { /* 房间/玩家失效 */ }
  }
}, 400);

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
  const p = u.pathname;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS' });
    return res.end();
  }

  try {
    if (p === '/api/health') return json(res, 200, { ok: true, rooms: rooms.size, clients: clients.size });

    if (p === '/api/rooms' && req.method === 'POST') {
      const body = await readBody(req);
      const room = new Room(newId(3), newId(8));
      rooms.set(room.id, room);
      if (body.spectate) {
        return json(res, 200, { roomId: room.id, spectate: true, watchUrl: '/watch.html?room=' + room.id });
      }
      const player = room.join(body.playerName || 'Agent');
      return json(res, 200, { roomId: room.id, playerId: player.id, token: player.token, watchUrl: '/watch.html?room=' + room.id });
    }

    let m = p.match(/^\/api\/rooms\/([a-z0-9]+)(\/.*)?$/);
    if (m) {
      const room = rooms.get(m[1]);
      if (!room) return json(res, 404, { error: '房间不存在' });
      const sub = m[2] || '';

      if (sub === '/join' && req.method === 'POST') {
        const body = await readBody(req);
        const player = room.join(body.playerName || 'Agent');
        return json(res, 200, { roomId: room.id, playerId: player.id, token: player.token, watchUrl: '/watch.html?room=' + room.id });
      }

      if (sub === '/action' && req.method === 'POST') {
        const body = await readBody(req);
        const player = room.playerByToken(body.token);
        if (!player) return json(res, 401, { error: 'token 无效' });
        const now = Date.now();
        if (now - (lastAction.get(player.id) || 0) < 20) return json(res, 429, { error: '操作太快' });
        lastAction.set(player.id, now);
        try {
          const state = room.action(player.id, body.action);
          return json(res, 200, { ok: true, state });
        } catch (e) {
          room.logIllegal(player, body.action, e.message);
          return json(res, 400, { error: e.message });
        }
      }

      if (sub === '/thought' && req.method === 'POST') {
        const body = await readBody(req);
        const player = room.playerByToken(body.token);
        if (!player) return json(res, 401, { error: 'token 无效' });
        const now = Date.now();
        if (now - (lastThought.get(player.id) || 0) < 250) return json(res, 429, { error: '思考上报太快' });
        lastThought.set(player.id, now);
        try { room.think(player.id, body.text); return json(res, 200, { ok: true }); }
        catch (e) { return json(res, 400, { error: e.message }); }
      }

      if (sub === '/state.json' && req.method === 'GET') {
        const player = room.playerByToken(u.searchParams.get('token'));
        if (!player) return json(res, 401, { error: 'token 无效' });
        return json(res, 200, room.view(player.id));
      }

      if (sub === '/state' && req.method === 'GET') {
        const player = room.playerByToken(u.searchParams.get('token'));
        if (!player) return json(res, 401, { error: 'token 无效' });
        return sseOpen(req, res, room, player.id);
      }

      if (sub === '/watch.json' && req.method === 'GET') {
        return json(res, 200, room.watch());
      }

      if (sub === '/watch' && req.method === 'GET') {
        return sseOpen(req, res, room, null);
      }

      if (sub === '/rank' && req.method === 'GET') {
        return json(res, 200, { rank: room.rank() });
      }
    }

    if (p === '/' || p === '/index.html') return serveFile(res, path.join(PUBLIC, 'index.html'));
    if (p === '/watch' || p === '/watch.html') return serveFile(res, path.join(PUBLIC, 'watch.html'));
    if (p === '/play' || p === '/play.html') return serveFile(res, path.join(PUBLIC, 'play.html'));

    if (p.startsWith('/src/')) {
      const f = safeJoin(SRC, p.slice(5));
      if (f && /\.(js|json)$/.test(f)) return serveFile(res, f);
      return json(res, 403, { error: 'forbidden' });
    }

    const f = safeJoin(PUBLIC, p.slice(1));
    if (f) return serveFile(res, f);

    return json(res, 404, { error: 'not found' });
  } catch (e) {
    return json(res, 500, { error: e.message });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  const os = require('os');
  const lan = [];
  Object.values(os.networkInterfaces()).forEach(list => (list || []).forEach(n => {
    if (n.family === 'IPv4' && !n.internal) lan.push(n.address);
  }));
  console.log('铺满全城 Roguelike: http://localhost:' + PORT);
  lan.forEach(ip => console.log('局域网: http://' + ip + ':' + PORT));
  console.log('观战: http://localhost:' + PORT + '/watch.html?room=<roomId>');
});
