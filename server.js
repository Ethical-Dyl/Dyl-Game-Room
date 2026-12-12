'use strict';
const http = require('node:http'), fs = require('node:fs'), os = require('node:os'),
      path = require('node:path');
const C = require('./lib/core'), R = require('./lib/room');
const Party = require('./lib/party');
const Spooky = require('./lib/spooky');
const Studio = require('./lib/studio');
const Pit = require('./lib/pit-party');
const Reality = require('./lib/reality-shift');
const Shows = require('./lib/shows');
const {qrSvg} = require('./lib/qr');
const ROOT = path.join(__dirname, 'public');
function address(ip = '') {
  return ip.toLowerCase().replace(/^::ffff:/, '').split('%')[0];
}
function privateIP(raw) {
  const ip = address(raw);
  return ip === '::1' || /^f[cd][\da-f]{2}:|^fe[89ab][\da-f]:/.test(ip) ||
      /^127\.|^10\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2\d|3[01])\./.test(ip);
}
function interfaces() {
  return Object.values(os.networkInterfaces())
      .flat()
      .filter(Boolean)
      .filter(v => v.family === 'IPv4' && !v.internal && privateIP(v.address))
      .map(v => v.address);
}
function isFaceCrop(data) {
  if (typeof data !== 'string' || data.length > 30000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) return false;
  const jpg = Buffer.from(data, 'base64');
  if (jpg.length < 12 || jpg.readUInt16BE(0) !== 0xffd8 || jpg.readUInt16BE(jpg.length - 2) !== 0xffd9)
    return false;
  for (let i = 2; i + 9 < jpg.length && jpg[i] === 255;) {
    const marker = jpg[i + 1], length = jpg.readUInt16BE(i + 2);
    if (length < 2 || i + 2 + length > jpg.length) return false;
    if (marker === 0xc0 || marker === 0xc2)
      return length >= 8 && jpg.readUInt16BE(i + 5) === 160 && jpg.readUInt16BE(i + 7) === 160;
    i += 2 + length;
  }
  return false;
}
function readPartyDecks(file) {
  const text = fs.readFileSync(file, 'utf8');
  let decks;
  try {
    decks = JSON.parse(text);
  } catch {
    throw Error('Invalid party-decks.json');
  }
  const word = value => typeof value === 'string' && value.trim().length > 0;
  function valid(type, card) {
    if (!word(card?.question)) return false;
    if (type === 'ballpark')
      return Number.isInteger(card.answer) && card.answer >= 0 && card.answer <= 999999 && word(card.unit);
    if (!Array.isArray(card.samples) || !card.samples.every(word)) return false;
    if (type === 'hivemind') return card.samples.length >= 2;
    return word(card.answer) && new Set([card.answer, ...card.samples].map(C.normal)).size >= 3;
  }
  if (!decks || typeof decks !== 'object' || Array.isArray(decks)) throw Error('Invalid party-decks.json');
  for (const [type, cards] of Object.entries(decks)) {
    if (!Party.has(type) || !Array.isArray(cards) || !cards.every(card => valid(type, card)) ||
        new Set(cards.map(card => card.question)).size < Party.rounds[type])
      throw Error('Invalid party-decks.json');
  }
  return decks;
}
function createApp({
  dataDir = path.join(__dirname, '.game-data'),
  linkIPs = interfaces(),
  clock = () => Date.now(),
  schedule = true
} = {}) {
  fs.mkdirSync(dataDir, {recursive: true, mode: 0o700});
  const file = path.join(dataDir, 'tournament.json');
  const live = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : C.fresh();
  if (live.version !== 1) throw Error('Unsupported tournament save.');
  // Keep the full deck out of saves and snapshots. Only the current round's deal is saved.
  const deckFile = path.join(dataDir, 'party-decks.json');
  if (fs.existsSync(deckFile)) Object.defineProperty(live, 'partyDecks', {value: readPartyDecks(deckFile)});
  R.restoreSchedule(live, clock());
  const rooms = {live, rehearsal: C.fresh(true)}, clients = new Set(), queued = new Map();
  for (const slug of Object.keys(Spooky.games)) rooms['spooky-' + slug] = Spooky.fresh(slug);
  for (const slug of Object.keys(Studio.games)) rooms['studio-' + slug] = Studio.fresh(slug);
  rooms['pit-party'] = Pit.fresh();
  rooms['reality-shift'] = Reality.fresh();
  for (const slug of Object.keys(Shows.games)) rooms['show-' + slug] = Shows.fresh(slug);
  for (const slug of [...C.modeIds, ...Object.keys(C.D.practicePlayoffs)])
    rooms['try-' + slug] = {...C.fresh(true), tryGame:slug};
  let saveTimer = null, timer = null, pitTimer = null, lastBot = 0;
  const save = () => {
    clearTimeout(saveTimer);
    saveTimer = null;
    fs.writeFileSync(file + '.tmp', JSON.stringify(live), {mode: 0o600});
    fs.renameSync(file + '.tmp', file);
  };
  const server = http.createServer((req, res) => {
    void handle(req, res);
  });
  function urls() {
    const port = server.address()?.port ?? Number(process.env.PORT || 4321);
    return (linkIPs.length ? linkIPs : ['127.0.0.1']).map(ip => `http://${ip}:${port}`);
  }
  const instance = C.uid();
  const practiceEngine = room => room.show ? Shows : room.pit ? Pit : room.reality ? Reality : room.studio ? Studio : room.spooky ? Spooky : null;
  function canRelay(room) {
    return room.phase === 'choose' && room.chooser !== 'host' &&
        ![...clients].some(
            c => c.room === room && c.id === room.chooser && (c.role === 'play' || c.role === 'review'));
  }
  function updateHostPresence(room) {
    if (room.phase !== 'choose') return;
    for (const c of clients)
      if (c.room === room && c.role === 'host') emit(c);
  }
  function snapshot(room, id, role, host, now, card) {
    const engine = practiceEngine(room);
    if (engine) {
      const view = {...engine.view(room,id,role,now,urls()),instance};
      if (role === 'play' && card && !view.me) view.playerCard = {name:card.name};
      if (role === 'tv') for (const member of view.roster) {
        const face = live.people[room.people[member.id]?.cardId]?.portrait;
        if (face) member.portrait = face.key;
      }
      return view;
    }
    const view = {...R.snapshot(room, id, role, host, now, urls()), instance};
    if (host && role === 'host') view.canRelayPick = canRelay(room);
    return view;
  }
  function emit(c) {
    const id = practiceEngine(c.room) && c.room.people[c.id]?.token !== c.token ? null : c.id;
    const s = snapshot(c.room, id, c.role, c.host, clock(), c.card);
    if (c.res.writableEnded || c.res.destroyed) return;
    if (c.res.writableLength > 256000) {
      c.res.destroy();
      return;
    }
    c.res.write('data: ' + JSON.stringify(s) + '\n\n');
  }
  function changed(room, urgent = true) {
    room.serial++;
    if (room === live) {
      if (urgent)
        save();
      else if (!saveTimer)
        saveTimer = setTimeout(save, 350);
    }
    if (!queued.has(room)) {
      queued.set(room, setTimeout(() => {
                   queued.delete(room);
                   for (const c of clients)
                     if (c.room === room) emit(c);
                 }, room.pit ? 5 : room.spooky && room.phase === 'play' ? 75 : 30));
    }
  }
  function json(res, code, obj) {
    res.writeHead(
        code, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'});
    res.end(JSON.stringify(obj));
  }
  async function body(req) {
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
      size += chunk.length;
      C.requireRule(size <= 32000, 'Request is too large.', 413);
      chunks.push(chunk);
    }
    try {
      return JSON.parse(Buffer.concat(chunks).toString() || '{}');
    } catch {
      throw new C.RuleError('Invalid request.');
    }
  }
  async function handle(req, res) {
    try {
      const remote = address(req.socket.remoteAddress),
            host = remote === '::1' || remote.startsWith('127.') || linkIPs.includes(remote);
      C.requireRule(privateIP(remote), 'This room is for the local network.', 403);
      const base = new URL('http://' + req.headers.host);
      const validHosts = new Set([
        'localhost', '127.0.0.1', '[::1]', os.hostname().toLowerCase(),
        os.hostname().toLowerCase().replace(/\.local$/, '') + '.local', ...linkIPs
      ]);
      C.requireRule(
          validHosts.has(base.hostname.toLowerCase()), 'Use the laptop’s local join address.', 403);
      C.requireRule(
          !req.headers.forwarded && !req.headers['x-forwarded-for'],
          'Connect directly over the local network.', 403);
      const u = new URL(req.url, base);
      const wasm = /^\/try\/reality-shift(?:\/tv)?\/?$/.test(u.pathname) ? " 'wasm-unsafe-eval'" : '';
      res.setHeader(
          'Content-Security-Policy',
          `default-src 'self'; script-src 'self'${wasm}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; media-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Referrer-Policy', 'no-referrer');
      const roomKey = u.searchParams.get('room') || 'live';
      C.requireRule(Object.hasOwn(rooms, roomKey), 'Room not found.', 404);
      const room = rooms[roomKey];
      const engine = practiceEngine(room);
      const cookieName = 'gift_' + roomKey;
      const cookies = (req.headers.cookie || '').split(';').map(s => s.trim());
      const tokenFor = name => cookies.find(s => s.startsWith(name + '='))?.slice(name.length + 1);
      const token = tokenFor(cookieName);
      const cardToken = engine && tokenFor('gift_live');
      const card = cardToken && Object.values(live.people).find(v => v.token === cardToken);
      function playerForRequest() {
        return (token && Object.values(room.people).find(v => v.token === token)) ||
            (card && Object.values(room.people).find(v => !v.bot && v.cardId === card.id));
      }
      let role = u.searchParams.get('role') || 'play';
      if (!['play', 'tv', 'host', 'review'].includes(role)) role = 'play';
      const reviewing = role === 'review' && room.practice;
      if ((role === 'host' || (role === 'review' && !reviewing) || u.pathname === '/host') && !host)
        throw new C.RuleError(
            'Host controls are on the laptop. Open the player link on this phone.', 403);
      if (req.method === 'POST' && u.pathname === '/api/action') {
        C.requireRule(role !== 'tv' && (!engine || role === 'play'), 'Open the player controller to play.', 403);
        if (room.tryGame) C.requireRule(reviewing, 'Use the practice controller to play.', 403);
        C.requireRule(
            (!req.headers.origin || req.headers.origin === base.origin) &&
                (!req.headers['sec-fetch-site'] || req.headers['sec-fetch-site'] !== 'cross-site'),
            'Use the game page on this laptop’s address.', 403);
        C.requireRule(
            (req.headers['content-type'] || '').startsWith('application/json'), 'Send a game action.',
            415);
        const a = await body(req);
        C.requireRule(a && typeof a.type === 'string', 'Choose an action.');
        const now = clock();
        if ((engine || R).tick(room, now)) changed(room);
        let p = playerForRequest();
        if (engine) {
          if (a.type === 'join') {
            if (!p) {
              let name = card ? card.name : a.name;
              if (card) {
                const taken = new Set(Object.values(room.people).filter(v => !v.bot).map(v => C.normal(v.name)));
                for (let n = 2; taken.has(C.normal(name)); n++) name = card.name.slice(0, 20) + ' ' + n;
              }
              p = engine.claim(room, name);
            }
            if (card) p.cardId = card.id;
            res.setHeader('Set-Cookie', `${cookieName}=${p.token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=15552000`);
            if (a.playNow === true && (room.phase === 'lobby' || room.phase === 'done')) engine.start(room,now);
          } else {
            engine.action(room,p,a,now);
            if (a.type === 'leave') {
              delete p.cardId;
              res.setHeader('Set-Cookie', `${cookieName}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
            }
          }
        } else if (a.type === 'join' || a.type === 'practiceJoin') {
          if (a.type === 'practiceJoin') {
            C.requireRule(reviewing, 'Open the shared rehearsal link.', 403);
            if (!p) {
              p = Object.values(room.people).find(x => !x.bot) || C.addPerson(room, 'You', true);
            }
            if (room.phase === 'lobby') {
              if (room.tryGame) R.action(room, p, {type:'reviewReplay'}, true, now);
              else R.launch(room, now);
            }
          } else if (!p) {
            if (a.photo !== undefined) C.requireRule(room === live && isFaceCrop(a.photo?.data), 'Choose a cropped profile picture.');
            p = C.addPerson(room, a.name, a.seat !== false);
            if (a.photo) p.portrait = {data:a.photo.data, key:C.uid()};
          } else if (a.seat !== false && !p.seat)
            C.seatPlayer(room, p);
          res.setHeader(
              'Set-Cookie',
              `${cookieName}=${p.token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=15552000`);
        } else if (a.type === 'portrait' || a.type === 'myPortrait') {
          if (a.type === 'myPortrait') {
            C.requireRule(room === live && role === 'play' && p && a.id === p.id && room.phase === 'lobby', 'Choose your own lobby picture.', 403);
          } else {
            C.requireRule((host && role === 'host') || reviewing, 'Use the host desk to change cast photos.', 403);
            C.requireRule(C.active(room).includes(a.id), 'Choose someone in this room.');
          }
          const member = room.people[a.id];
          if (a.data === null) delete member.portrait;
          else {
            C.requireRule(isFaceCrop(a.data), 'Choose a photo and save its face crop.');
            member.portrait = {key: C.uid(), data: a.data};
          }
        } else if (a.type === 'relayPick') {
          C.requireRule(
              host && role === 'host' && canRelay(room),
              'The winner can choose on their connected phone.', 403);
          R.action(room, room.people[room.chooser], {type: 'pick', game: a.game}, false, now);
        } else
          R.action(room, p, a, (host && role === 'host') || reviewing, now);
        if ((room.studio && a.type === 'draft') || (room.pit && a.type === 'drive')) {
          res.writeHead(204, {'Cache-Control':'no-store'});
          return res.end();
        }
        changed(room, a.type !== 'chomp');
        if (room.spooky && req.headers.prefer === 'return=minimal' && !['join','leave','start','fast'].includes(a.type)) {
          res.writeHead(204, {'Cache-Control':'no-store'});
          res.end();
          return;
        }
        json(res, 200, snapshot(room, p?.id, role, host, now, card));
        return;
      }
      C.requireRule(req.method === 'GET' || req.method === 'HEAD', 'Method unavailable.', 405);
      const p = playerForRequest();
      if (u.pathname === '/api/pit-track') return json(res,200,Pit.trackView);
      if (u.pathname === '/api/sketch.svg') {
        const card = Studio.drawing(room,u.searchParams.get('card'));
        res.writeHead(200, {'Content-Type':'image/svg+xml','Cache-Control':'private, max-age=600, immutable'});
        return res.end(req.method === 'HEAD' ? undefined : card);
      }
      if (u.pathname === '/api/portrait') {
        const member = room.people[u.searchParams.get('id')];
        const face = member?.cardId ? live.people[member.cardId]?.portrait : member?.portrait;
        C.requireRule(face && face.key === u.searchParams.get('v'), 'Photo not found.', 404);
        res.writeHead(200, {'Content-Type': 'image/jpeg', 'Cache-Control': 'private, no-cache'});
        res.end(req.method === 'HEAD' ? undefined : Buffer.from(face.data, 'base64'));
        return;
      }
      if (u.pathname === '/api/state') {
        json(res, 200, snapshot(room, p?.id, role, host, clock(), card));
        return;
      }
      if (u.pathname === '/api/events') {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-store',
          'Connection': 'keep-alive'
        });
        res.write('retry: 1400\n\n');
        const client = {res, room, id: p?.id, role, host, token:p?.token, card};
        clients.add(client);
        emit(client);
        if (client.id) updateHostPresence(room);
        const pulse = setInterval(() => res.write(': keepalive\n\n'), 15000);
        req.on('close', () => {
          clearInterval(pulse);
          clients.delete(client);
          if (client.id) updateHostPresence(room);
        });
        return;
      }
      if (u.pathname === '/join.svg') {
        const idx = Number(u.searchParams.get('i') || 0), target = urls()[idx] || urls()[0];
        res.writeHead(200, {'Content-Type': 'image/svg+xml', 'Cache-Control': 'no-store'});
        const game = room.show || room.pit || room.reality || room.studio || room.spooky || room.tryGame;
        res.end(qrSvg(target + (game ? '/try/' + game : room.practice ? '/review' : '/')));
        return;
      }
      const routes = ['/', '/host', '/tv', '/review', '/questions'];
      if (/^\/try\/(?:yeti|guess|hippos|bingo|survey|wavelength|auction)(?:\/tv)?\/?$/.test(u.pathname)) {
        res.writeHead(302, {Location: '/try', 'Cache-Control': 'no-store'});
        return res.end();
      }
      const tryPath = /^\/try(?:\/([a-z]+(?:-[a-z]+)*)(?:\/tv)?)?\/?$/.exec(u.pathname);
      const familyGame = tryPath?.[1] && Object.hasOwn(rooms, 'try-' + tryPath[1]);
      const studioGame = tryPath?.[1] && Object.hasOwn(Studio.games,tryPath[1]);
      const pitGame = tryPath?.[1] === 'pit-party';
      const realityGame = tryPath?.[1] === 'reality-shift';
      const showGame = tryPath?.[1] && Object.hasOwn(Shows.games,tryPath[1]);
      if (tryPath?.[1]) C.requireRule(showGame || pitGame || realityGame || familyGame || studioGame || Object.hasOwn(Spooky.games,tryPath[1]), 'Game not found.', 404);
      const enroll = u.pathname === '/join' || (room === live && !p && ['/', '/questions'].includes(u.pathname));
      const name = enroll ? 'enroll.html' : showGame ? 'show.html' : pitGame ? 'pit.html' : realityGame ? 'reality.html' : studioGame ? 'studio.html' : familyGame || routes.includes(u.pathname) ? 'index.html' : tryPath ? 'spooky.html' : decodeURIComponent(u.pathname).slice(1);
      C.requireRule(
          name && !name.includes('..') && !name.includes('\\') && !name.startsWith('.') &&
              !name.includes('\0'),
          'Page not found.', 404);
      const loc = path.resolve(ROOT, name);
      C.requireRule(
          loc.startsWith(ROOT + path.sep) && fs.existsSync(loc) && fs.statSync(loc).isFile(),
          'Page not found.', 404);
      const types = {
        '.html': 'text/html; charset=utf-8',
        '.js': 'text/javascript; charset=utf-8',
        '.wasm': 'application/wasm',
        '.css': 'text/css; charset=utf-8',
        '.txt': 'text/plain; charset=utf-8',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.webp': 'image/webp',
        '.svg': 'image/svg+xml',
        '.ico': 'image/x-icon',
        '.woff2': 'font/woff2'
      };
      res.writeHead(200, {
        'Content-Type': types[path.extname(loc)] || 'application/octet-stream',
        'Cache-Control': 'no-cache',
        ...(['/', '/questions'].includes(u.pathname) ? {Vary:'Cookie'} : {})
      });
      if (req.method === 'HEAD')
        res.end();
      else
        fs.createReadStream(loc).pipe(res);
    } catch (e) {
      if (!(e instanceof C.RuleError)) console.error(e);
      if (!res.headersSent)
        json(
            res, e.status || 500,
            {error: e.status ? e.message : 'The laptop could not complete that action.'});
      else
        res.end();
    }
  }
  function pulse() {
    const now = clock();
    const runBots = now - lastBot >= 430;
    if (runBots) lastBot = now;
    for (const r of Object.values(rooms)) {
      if (r.pit && schedule) continue;
      const engine = practiceEngine(r);
      if (engine) {
        if (engine.tick(r, now)) changed(r);
        continue;
      }
      let ch = R.tick(r, now);
      if (r.practice && runBots) ch = R.bots(r, now) || ch;
      if (ch) changed(r);
    }
  }
  if (schedule) {
    timer = setInterval(pulse, 110);
    const pit = rooms['pit-party'];
    pitTimer = setInterval(() => { if (Pit.tick(pit,clock())) changed(pit); },50);
  }
  function close() {
    clearInterval(timer);
    clearInterval(pitTimer);
    for (const t of queued.values()) clearTimeout(t);
    for (const c of clients) c.res.end();
    if (saveTimer) save();
    server.closeAllConnections?.();
    return new Promise(resolve => server.close(resolve));
  }
  return {server, rooms, close, pulse, urls};
}
if (require.main === module) {
  const app = createApp({dataDir: process.env.GIFT_DATA_DIR || undefined});
  const port = Number(process.env.PORT || 4321);
  app.server.on('error', e => {
    console.error(`Could not start The Gift Games on port ${port}: ${e.message}`);
    process.exit(1);
  });
  app.server.listen(port, process.env.GIFT_BIND || '0.0.0.0', () => {
    console.log(`The Gift Games\nHost on this laptop: http://127.0.0.1:${
        app.server.address().port}/host\nSolo rehearsal: http://127.0.0.1:${
        app.server.address().port}/review\nJoin on Wi-Fi: ${app.urls().join(' or ')}`);
  });
  for (const signal of ['SIGINT', 'SIGTERM'])
    process.on(signal, () => app.close().then(() => process.exit()));
}
module.exports = {
  createApp,
  privateIP
};
