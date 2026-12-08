const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');
const store = require('./store');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json'
};

const sseClients = new Set();

store.on('update', (eventData) => {
  const chunk = `event: ${eventData.event}\ndata: ${JSON.stringify(eventData.payload)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(chunk);
    } catch {
      sseClients.delete(res);
    }
  }
});

setInterval(() => {
  for (const res of sseClients) {
    try { res.write(': ping\n\n'); } catch { sseClients.delete(res); }
  }
}, 20000);

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) reject(new Error('Body too large'));
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch { reject(new Error('Invalid JSON payload')); }
    });
    req.on('error', reject);
  });
}

function serveStaticFile(res, filePath) {
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    const cache = ext === '.html' || ext === '.js' ? 'no-cache' : 'public, max-age=86400';
    res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': cache });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;
  const method = req.method.toUpperCase();

  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  try {
    if (pathname === '/api/health' && method === 'GET') {
      return sendJson(res, 200, { ok: true, service: 'S(#)CIAL OS v2.1', clients: sseClients.size });
    }

    if (pathname === '/api/state' && method === 'GET') {
      return sendJson(res, 200, store.getPublicSnapshot());
    }

    if (pathname === '/api/events' && method === 'GET') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*'
      });
      res.write(`event: init\ndata: ${JSON.stringify(store.getPublicSnapshot())}\n\n`);
      sseClients.add(res);
      req.on('close', () => sseClients.delete(res));
      return;
    }

    // Entry QR / Waitlist
    if (pathname === '/api/waitlist' && method === 'POST') {
      const body = await readJsonBody(req);
      const entry = store.joinWaitlist(body);
      return sendJson(res, 201, { entry, state: store.getPublicSnapshot() });
    }

    const wlMatch = pathname.match(/^\/api\/waitlist\/([^/]+)$/);
    if (wlMatch && method === 'GET') {
      return sendJson(res, 200, { status: store.getWaitlistStatus(decodeURIComponent(wlMatch[1])) });
    }

    if (wlMatch && method === 'PATCH') {
      const body = await readJsonBody(req);
      const entry = store.updateWaitlist(decodeURIComponent(wlMatch[1]), body);
      return sendJson(res, 200, { entry, state: store.getPublicSnapshot() });
    }

    // Table QR Co-Order Join
    const joinTableMatch = pathname.match(/^\/api\/tables\/([^/]+)\/join$/);
    if (joinTableMatch && method === 'POST') {
      const body = await readJsonBody(req);
      const table = store.joinTableMate(decodeURIComponent(joinTableMatch[1]), body.name);
      return sendJson(res, 200, { table, state: store.getPublicSnapshot() });
    }

    // Table Service Pings
    const tablePingDeleteMatch = pathname.match(/^\/api\/tables\/([^/]+)\/ping\/([^/]+)$/);
    if (tablePingDeleteMatch && method === 'DELETE') {
      const ping = store.resolveTablePing(decodeURIComponent(tablePingDeleteMatch[1]), decodeURIComponent(tablePingDeleteMatch[2]));
      return sendJson(res, 200, { ping, state: store.getPublicSnapshot() });
    }

    const tablePingMatch = pathname.match(/^\/api\/tables\/([^/]+)\/ping$/);
    if (tablePingMatch && method === 'POST') {
      const body = await readJsonBody(req);
      const ping = store.addTablePing(decodeURIComponent(tablePingMatch[1]), body);
      return sendJson(res, 201, { ping, state: store.getPublicSnapshot() });
    }

    const tableMatch = pathname.match(/^\/api\/tables\/([^/]+)$/);
    if (tableMatch && method === 'PATCH') {
      const body = await readJsonBody(req);
      const table = store.updateTable(decodeURIComponent(tableMatch[1]), body);
      return sendJson(res, 200, { table, state: store.getPublicSnapshot() });
    }

    // Orders, Nudge (+20% Grace) & Timer Fast-Forward
    if (pathname === '/api/orders' && method === 'POST') {
      const body = await readJsonBody(req);
      const result = store.placeOrderRound(body);
      return sendJson(res, 201, { ...result, state: store.getPublicSnapshot() });
    }

    const nudgeMatch = pathname.match(/^\/api\/orders\/items\/([^/]+)\/nudge$/);
    if (nudgeMatch && method === 'POST') {
      const item = store.nudgeOrderItem(decodeURIComponent(nudgeMatch[1]));
      return sendJson(res, 200, { item, state: store.getPublicSnapshot() });
    }

    const ffMatch = pathname.match(/^\/api\/orders\/items\/([^/]+)\/fast-forward$/);
    if (ffMatch && method === 'POST') {
      const item = store.fastForwardItemTimer(decodeURIComponent(ffMatch[1]));
      return sendJson(res, 200, { item, state: store.getPublicSnapshot() });
    }

    const itemMatch = pathname.match(/^\/api\/orders\/items\/([^/]+)$/);
    if (itemMatch && method === 'PATCH') {
      const body = await readJsonBody(req);
      const item = store.advanceItemStatus(decodeURIComponent(itemMatch[1]), body);
      return sendJson(res, 200, { item, state: store.getPublicSnapshot() });
    }

    // 86 Board — sold-out toggle
    const menuAvailMatch = pathname.match(/^\/api\/menu\/([^/]+)\/availability$/);
    if (menuAvailMatch && method === 'PATCH') {
      const body = await readJsonBody(req);
      const item = store.setMenuAvailability(decodeURIComponent(menuAvailMatch[1]), body.available);
      return sendJson(res, 200, { item, state: store.getPublicSnapshot() });
    }

    // Happenings calendar (moment marketing & rituals)
    if (pathname === '/api/happenings' && method === 'GET') {
      const outlet = parsedUrl.searchParams.get('outlet');
      const list = (store.state.happenings || []).filter((h) => !outlet || h.outlets.includes('all') || h.outlets.includes(outlet));
      return sendJson(res, 200, { happenings: list });
    }
    const rsvpMatch = pathname.match(/^\/api\/happenings\/([^/]+)\/rsvp$/);
    if (rsvpMatch && method === 'POST') {
      const happening = store.rsvpHappening(decodeURIComponent(rsvpMatch[1]));
      return sendJson(res, 200, { happening, state: store.getPublicSnapshot() });
    }

    // Smart Bar Batch Action
    if (pathname === '/api/bar/batch-action' && method === 'POST') {
      const body = await readJsonBody(req);
      const result = store.advanceBarBatch(body);
      return sendJson(res, 200, { ...result, state: store.getPublicSnapshot() });
    }

    // Payable Lock / 1-Time Reopen / Pay
    const lockMatch = pathname.match(/^\/api\/bills\/([^/]+)\/lock$/);
    if (lockMatch && method === 'POST') {
      const bill = store.lockTableBill(decodeURIComponent(lockMatch[1]));
      return sendJson(res, 200, { bill, state: store.getPublicSnapshot() });
    }

    const reopenMatch = pathname.match(/^\/api\/bills\/([^/]+)\/reopen$/);
    if (reopenMatch && method === 'POST') {
      const bill = store.reopenTableBill(decodeURIComponent(reopenMatch[1]));
      return sendJson(res, 200, { bill, state: store.getPublicSnapshot() });
    }

    const payMatch = pathname.match(/^\/api\/bills\/([^/]+)\/pay$/);
    if (payMatch && method === 'POST') {
      const body = await readJsonBody(req);
      const result = store.payTableBill(decodeURIComponent(payMatch[1]), body);
      return sendJson(res, 200, { ...result, state: store.getPublicSnapshot() });
    }

    // Gamified SOCIAL Club Endpoints
    if (pathname === '/api/club/quest-claim' && method === 'POST') {
      const body = await readJsonBody(req);
      const loyaltyProfile = store.claimQuest(body.questId);
      return sendJson(res, 200, { loyaltyProfile, state: store.getPublicSnapshot() });
    }

    if (pathname === '/api/club/scratch' && method === 'POST') {
      const loyaltyProfile = store.claimMysteryScratch();
      return sendJson(res, 200, { loyaltyProfile, state: store.getPublicSnapshot() });
    }

    if (pathname === '/api/club/tier' && method === 'POST') {
      const body = await readJsonBody(req);
      const loyaltyProfile = store.setLoyaltyTierDemo(body.level);
      return sendJson(res, 200, { loyaltyProfile, state: store.getPublicSnapshot() });
    }

    if (pathname === '/api/club/minigame-win' && method === 'POST') {
      const body = await readJsonBody(req);
      const loyaltyProfile = store.awardMiniGamePoints(body.points || 25);
      return sendJson(res, 200, { loyaltyProfile, state: store.getPublicSnapshot() });
    }

    if (pathname === '/api/reset' && method === 'POST') {
      const snapshot = store.reset();
      return sendJson(res, 200, { ok: true, state: snapshot });
    }
  } catch (err) {
    const notFound = /not found/i.test(err.message);
    return sendJson(res, notFound ? 404 : 400, { error: err.message });
  }

  const pageRoutes = {
    '/': 'index.html',
    '/app': 'app.html',
    '/app/': 'app.html',
    '/ops': 'ops.html',
    '/ops/': 'ops.html',
    '/pitch': 'pitch.html',
    '/pitch/': 'pitch.html',
    '/brand': 'brand.html',
    '/brand/': 'brand.html'
  };

  if (pageRoutes[pathname]) {
    return serveStaticFile(res, path.join(PUBLIC_DIR, pageRoutes[pathname]));
  }

  const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(PUBLIC_DIR, safePath);
  if (fullPath.startsWith(PUBLIC_DIR) && fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
    return serveStaticFile(res, fullPath);
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('404 Not Found');
});

server.listen(PORT, () => {
  console.log(`\n  S(#)CIAL OS v2 running on http://localhost:${PORT}`);
  console.log(`  ├─ Brand Website & Splash   : http://localhost:${PORT}/`);
  console.log(`  ├─ Guest Mobile App (PWA)   : http://localhost:${PORT}/app`);
  console.log(`  ├─ Staff Ops & Bar KDS      : http://localhost:${PORT}/ops`);
  console.log(`  ├─ Executive Pitch Deck     : http://localhost:${PORT}/pitch`);
  console.log(`  └─ Brand Language Book      : http://localhost:${PORT}/brand\n`);
});
