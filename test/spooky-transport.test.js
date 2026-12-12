'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {createApp} = require('../server');
const {games} = require('../lib/spooky');

test(
    'three LAN rooms serve independent controllers and TVs while twenty phones play and reconnect',
    {timeout: 30000}, async t => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gift-arcade-test-'));
      let now = 100000;
      const app = createApp({dataDir: dir, linkIPs: ['127.0.0.1'], clock: () => now, schedule: false});
      const feeds = new AbortController();
      t.after(async () => {
        feeds.abort();
        await app.close();
        fs.rmSync(dir, {recursive: true, force: true});
      });
      await new Promise(
          (resolve, reject) => app.server.once('error', reject).listen(0, '127.0.0.1', resolve));
      const base = 'http://127.0.0.1:' + app.server.address().port;
      const endpoint = (slug, route, role = 'play') =>
          base + '/api/' + route + '?room=' + (slug ? 'spooky-' + slug : 'live') + '&role=' + role;
      async function state(slug, client = {}, role = 'play') {
        const response = await fetch(endpoint(slug, 'state', role), {headers: {cookie: client.cookie || ''}});
        assert.equal(response.status, 200);
        return response.json();
      }
      async function post(slug, client, action, status = 200, role = 'play') {
        const response = await fetch(endpoint(slug, 'action', role), {
          method: 'POST',
          headers: {'Content-Type': 'application/json', cookie: client.cookie || ''},
          body: JSON.stringify(action)
        });
        const result = await response.json();
        assert.equal(response.status, status, result.error);
        const cookie = response.headers.get('set-cookie');
        if (cookie)
          client.cookie = cookie.split(';')[0];
        return result;
      }
      async function stream(slug, client, role = 'play') {
        const res = await fetch(
            endpoint(slug, 'events', role), {headers: {cookie: client.cookie || ''}, signal: feeds.signal});
        assert.equal(res.status, 200);
        const reader = res.body.getReader(), decoder = new TextDecoder();
        let buffer = '';
        return async predicate => {
          for (;;) {
            const end = buffer.indexOf('\n\n');
            if (end < 0) {
              const part = await reader.read();
              assert.equal(part.done, false);
              buffer += decoder.decode(part.value, {stream: true});
              continue;
            }
            const event = buffer.slice(0, end);
            buffer = buffer.slice(end + 2);
            if (!event.startsWith('data: '))
              continue;
            const view = JSON.parse(event.slice(6));
            if (predicate(view))
              return view;
          }
        };
      }
      const liveClient = {};
      await post(null, liveClient, {type: 'join', name: 'Family guest', seat: true});
      const liveFile = path.join(dir, 'tournament.json'), liveBefore = fs.readFileSync(liveFile);
      const slugs = Object.keys(games);
      assert.deepEqual(slugs, ['manor', 'seance', 'guestbook']);
      for (const retired of ['/try/yeti', '/try/yeti/tv', '/try/auction', '/try/auction/tv']) {
        const res = await fetch(base + retired, {redirect: 'manual'});
        assert.equal(res.status, 302);
        assert.equal(res.headers.get('location'), '/try');
      }
      for (const route of ['state', 'events', 'action']) {
        const method = route === 'action' ? 'POST' : 'GET';
        for (const slug of ['yeti', 'auction'])
          assert.equal((await fetch(endpoint(slug, route), {method})).status, 404);
      }
      for (const route
               of ['/try', '/spooky.js', '/spooky-views.js', '/spooky.css', '/art/spooky-arcade.jpg',
                   '/art/phantom-boards.jpg', '/art/midnight-arcade.jpg', '/arcade-models.js',
                   '/vendor/three/three.module.min.js', '/vendor/three/three.core.min.js', '/arcade-world.js', '/arcade-paint.js', '/arcade-controller.js',
                   ...slugs.flatMap(
                       slug => ['/try/' + slug, '/try/' + slug + '/tv', '/join.svg?room=spooky-' + slug])]) {
        const res = await fetch(base + route, {method: 'HEAD'});
        assert.equal(res.status, 200, route);
        assert.match(res.headers.get('content-security-policy'), /connect-src 'self'/);
      }
      assert.equal((await fetch(base + '/try/missing')).status, 404);
      assert.equal((await fetch(base + '/api/state?room=spooky-missing')).status, 404);
      const clients = Array.from({length: 20}, () => ({}));
      const joined =
          await Promise.all(clients.map((c, i) => post('manor', c, {type: 'join', name: 'Player ' + i})));
      const ids = joined.map(s => s.me.id);
      assert.equal(new Set(ids).size, 20);
      await post('manor', {}, {type: 'join'}, 400);
      const streams = await Promise.all(clients.map(c => stream('manor', c)));
      await Promise.all(streams.map((next, i) => next(s => s.me?.id === ids[i])));
      const tv = await stream('manor', clients[0], 'tv');
      assert.equal((await tv(s => s.phase === 'lobby')).me, null);
      await post('manor', clients[0], {type: 'start', tag: joined[0].tag}, 403, 'tv');
      const manor = await post('manor', clients[0], {type: 'start', tag: joined[0].tag});
      assert.equal((await tv(s => s.phase === 'play')).arena.actors.length, 20);
      await Promise.all(streams.map(
          (next, i) => next(s => s.phase === 'play' && s.me?.id === ids[i] && s.arena.actors.length === 10)));
      await post('manor', clients[0], {type: 'fast', tag: manor.tag}, 400);
      const neighbor = require('../public/arcade-world').maze(manor.arena.seed).open[0] & 2 ? {x: 74, y: 36} :
                                                                                              {x: 36, y: 74};
      for (let burst = 0; burst < 8; burst++) {
        await Promise.all(clients.map(async c => {
          const res = await fetch(endpoint('manor', 'action'), {
            method: 'POST',
            headers: {cookie: c.cookie, 'Content-Type': 'application/json', Prefer: 'return=minimal'},
            body: JSON.stringify({type: 'steer', tag: manor.tag, ...neighbor})
          });
          assert.equal(res.status, 204);
        }));
        now += 75;
        app.pulse();
      }
      const moving = await tv(s => s.phase === 'play' && s.arena.time >= .5);
      assert.ok(moving.arena.actors.every(p => Math.hypot(p.x - 36, p.y - 36) > 15));
      now = manor.end;
      app.pulse();
      const reveal = await tv(s => s.phase === 'reveal');
      assert.equal(reveal.gains.length, 20);
      await post('manor', clients[0], {type: 'steer', ...neighbor, tag: manor.tag}, 409);
      // A released browser's open event stream must never inherit the next person's private hand.
      const oldCookie = clients[0].cookie;
      await post('manor', clients[0], {type: 'leave'});
      const replacement = {},
            replaced = await post('manor', replacement, {type: 'join', name: 'New arrival'});
      assert.equal(replaced.me.id, ids[0]);
      assert.equal(
          replaced.standings.find(row => row.id === ids[0]).score,
          reveal.standings.find(row => row.id === ids[0]).score);
      assert.equal((await state('manor', replacement)).me.id, ids[0]);
      assert.equal((await state('manor', {cookie: oldCookie})).me, null);
      const revoked = await streams[0](s => s.revision >= replaced.revision);
      assert.equal(revoked.me, null);
      assert.equal(revoked.arena, undefined);
      await post('manor', {cookie: oldCookie}, {type: 'steer', x: 5, y: 3, tag: reveal.tag}, 403);

      const others = slugs.filter(s => s !== 'manor'), solos = {};
      for (const slug of others) {
        assert.equal((await state(slug, replacement)).me, null);
        assert.equal((await state(slug)).phase, 'lobby');
        solos[slug] = {};
        const start = await post(slug, solos[slug], {type: 'join', playNow: true});
        assert.equal(start.humans, 1);
        assert.equal(start.me.name, 'Tester');
        assert.ok(start.arena.actors.length);
      }
      await Promise.all(others.map(async slug => {
        let s = await state(slug, solos[slug]), phases = 0;
        while (s.phase !== 'done') {
          assert.ok(phases++ < 50);
          s = await post(slug, solos[slug], {type: 'fast', tag: s.tag});
        }
        assert.deepEqual((await state(slug, {}, 'tv')).standings, s.standings);
        const again = await post(slug, solos[slug], {type: 'start', tag: s.tag});
        assert.equal(again.round, 0);
      }));
      assert.equal((await state('manor', replacement)).phase, 'reveal');
      now = reveal.end;
      app.pulse();
      assert.equal((await tv(s => s.round === 1)).phase, 'play');
      assert.deepEqual(fs.readFileSync(liveFile), liveBefore);
    });
