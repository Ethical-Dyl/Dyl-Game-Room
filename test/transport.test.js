'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {createApp, privateIP} = require('../server');
const C = require('../lib/core');

test('reopening a saved retired round keeps the scores and schedules the remaining tournament', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gift-saved-round-'));
  const room = C.fresh();
  const [first, second] = ['Robin','Finch'].map(name => C.addPerson(room,name));
  room.roster = [first.id,second.id];
  room.played = ['trivia','hippos','bingo'];
  const rows = C.rank(room.roster, id => [id === first.id ? 1 : 0]);
  room.history = room.played.map(type => ({type,rows}));
  room.totals = {[first.id]:6,[second.id]:3};
  room.phase = 'result';
  fs.writeFileSync(path.join(dir,'tournament.json'),JSON.stringify(room));
  const app = createApp({dataDir:dir,linkIPs:['127.0.0.1'],schedule:false});
  t.after(async () => { await app.close(); fs.rmSync(dir,{recursive:true,force:true}); });
  await new Promise(resolve => app.server.listen(0,'127.0.0.1',resolve));
  const state = await (await fetch(app.urls()[0] + '/api/state',{headers:{cookie:'gift_live='+first.token}})).json();
  assert.equal(state.me.id,first.id);
  assert.equal(state.phase,'choose');
  assert.equal(state.chooser,first.id);
  assert.deepEqual(state.played,['trivia']);
  assert.deepEqual(state.history.map(h=>h.type),state.played);
  assert.deepEqual(state.totals,room.totals);
  assert.deepEqual(C.available(app.rooms.live),['stocking','hivemind','ballpark','fib-finder']);
});

test(
    '20 connected phones complete five games, recover a seat and keep their gift order across a restart',
    {timeout: 60000}, async (t) => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gift-games-test-'));
      let now = 100000;
      const settings = {dataDir: dir, linkIPs: ['127.0.0.1'], clock: () => now, schedule: false};
      const app = createApp(settings);
      const shutdown = new AbortController();
      let live = true;
      t.after(async () => {
        shutdown.abort();
        if (live) await app.close();
        fs.rmSync(dir, {recursive: true, force: true});
      });
      const listen = async (server) => {
        await new Promise((resolve, reject) => {
          server.once('error', reject);
          server.listen(0, '127.0.0.1', resolve);
        });
        return 'http://127.0.0.1:' + server.address().port;
      };
      let base = await listen(app.server);
      const host = {role: 'host'}, tv = {role: 'tv'};
      async function state(session) {
        const res = await fetch(
            base + '/api/state?role=' + (session.role || 'play'),
            {headers: {cookie: session.cookie || ''}});
        assert.equal(res.status, 200);
        return res.json();
      }
      async function post(session, action, expected = 200) {
        const res = await fetch(base + '/api/action?role=' + (session.role || 'play'), {
          method: 'POST',
          headers: {'Content-Type': 'application/json', cookie: session.cookie || ''},
          body: JSON.stringify(action)
        });
        const cookie = res.headers.getSetCookie()[0];
        if (cookie) session.cookie = cookie.split(';')[0];
        const result = await res.json();
        assert.equal(res.status, expected, JSON.stringify({action: action.type, result: result.error}));
        return result;
      }
      const players = Array.from({length: 20}, () => ({}));
      await Promise.all(players.map(async (p, i) => {
        const s = await post(p, {type: 'join', name: 'Relative ' + (i + 1)});
        p.id = s.me.id;
      }));
      assert.equal((await state(host)).roster.length, 20);
      const crop = fs.readFileSync(path.join(__dirname, 'fixtures/cast-face.jpg'));
      const portrait = {type:'portrait',id:players[0].id,data:crop.toString('base64')};
      await post(tv,portrait,403);
      await post(players[0],portrait,403);
      await post(host,{...portrait,data:'Not a JPEG'},400);
      await post(host,portrait);
      const photoKey = async () => (await state(tv)).roster.find(p=>p.id===players[0].id).portrait;
      const imageURL = key => base + '/api/portrait?id=' + players[0].id + '&v=' + key;
      const firstKey = await photoKey();
      await post(host,portrait);
      const savedKey = await photoKey();
      assert.notEqual(firstKey,savedKey);
      assert.equal((await fetch(imageURL(firstKey))).status,404);
      assert.equal((await fetch(imageURL(savedKey)+'&room=rehearsal')).status,404);
      assert.equal((await state(players[1])).roster.find(p=>p.id===players[0].id).portrait,undefined);
      assert.ok(!JSON.stringify(await state(tv)).includes(portrait.data));
      await post({}, {type: 'join', name: 'Extra seat'}, 400);
      const visitor = {};
      await post(visitor, {type: 'join', name: 'Private contributor', seat: false});
      const questions = Array.from({length: 21}, (_, i) => ({
                                                   question: 'Where was family picnic ' + i + ' held?',
                                                   answer: 'Private answer ' + i,
                                                   wrong: ['Barn', 'Beach', 'Creek']
                                                 }));
      await Promise.all(
          questions.map((q, i) => post(i === 20 ? visitor : players[i], {type: 'question', ...q})));
      const freshGuest = await state(tv), hostLobby = await state(host);
      assert.equal(hostLobby.questionCount, 21);
      assert.doesNotMatch(
          JSON.stringify([hostLobby, freshGuest]), /Private answer|Where was family picnic/);
      assert.equal((await state(players[8])).ownQuestions.length, 1);
      const cors = await fetch(base + '/', {method: 'HEAD'});
      assert.match(cors.headers.get('content-security-policy'), /connect-src 'self'/);
      for (const asset
               of ['/join.svg', '/art/gift-stage.jpg', '/art/game-toys.jpg', '/art/reindeer.jpg',
                   '/stocking.js', '/stocking-models.js', '/art/hearth.jpg', '/art/trivia-stage.jpg', '/fireside.css',
                   '/art/stocking-objects.jpg', '/art/party-toys.jpg', '/party-views.js', '/party.css',
                   '/enroll.js', '/face-crop.js']) {
        const response = await fetch(base + asset, {method: 'HEAD'});
        assert.equal(response.status, 200, asset);
      }

      // Hold a distinct event stream for every cookie while the real HTTP action handlers run.
      const openStream = async (p) => {
        const individual = new AbortController(),
              signal = AbortSignal.any([shutdown.signal, individual.signal]);
        const response = await fetch(base + '/api/events', {headers: {cookie: p.cookie}, signal});
        assert.equal(response.status, 200);
        const reader = response.body.getReader(), decoder = new TextDecoder();
        let partial = '', initial = false;
        let received, opening = new Promise(r => received = r);
        const observed = new Set();
        const done = (async () => {
          try {
            while (true) {
              const part = await reader.read();
              if (part.done) break;
              partial += decoder.decode(part.value, {stream: true});
              let index;
              while ((index = partial.indexOf('\n\n')) >= 0) {
                const event = partial.slice(0, index);
                partial = partial.slice(index + 2);
                if (!event.startsWith('data: ')) continue;
                const data = JSON.parse(event.slice(6));
                assert.equal(data.me.id, p.id);
                observed.add(data.phase);
                if (!initial) {
                  initial = true;
                  received();
                }
              }
            }
          } catch (e) {
            if (!signal.aborted) throw e;
          }
        })();
        await opening;
        return {observed, done, disconnect: () => individual.abort()};
      };
      const streams = await Promise.all(players.map(openStream));
      const bump = ms => {
        now += ms;
        app.pulse();
      };
      const advance = async () => {
        const s = await state(host);
        assert.ok(s.game || s.until);
        bump((s.game?.end || s.until) - now);
      };
      const batch = (s, make) =>
          Promise.all(players.map((p, i) => post(p, {tag: s.game.tag, ...make(i)})));
      const actions = (s, p, a) => post(p, {tag: s.game.tag, ...a});
      const start = async (who, game) => {
        let s = await state(host);
        if (s.phase === 'choose') s = await post(who, {type: 'pick', game});
        assert.equal(s.game.type, game);
        assert.equal(s.game.part, 'intro');
        await advance();
        return state(host);
      };
      const delay = ms => new Promise(r => setTimeout(r, ms));
      await post({...tv, cookie: players[0].cookie}, {type: 'leaveSeat'}, 403);
      await post(tv, {type: 'launch'}, 403);
      await post(players[0], {type: 'launch'}, 403);
      await post(host, {type: 'launch'});
      await start(host, 'trivia');
      await delay(55);
      assert.ok(streams.every(s => s.observed.has('game')));
      for (let i = 0; i < 21; i++) {
        const s = await state(host);
        assert.equal(s.game.index, i);
        assert.equal(s.game.part, 'answer');
        assert.equal(s.game.correct, undefined);
        const correct = questions.find(q => q.question === s.game.question).answer;
        if (i === 0) {
          const early = await actions(s, players[0], {type: 'answer', value: 'Barn'});
          assert.equal(early.game.locked, 1);
          assert.equal((await state(players[1])).game.mine, null);
          bump(1000);
        }
        await batch(s, j => ({type: 'answer', value: j < 2 || i < j % 5 ? correct : 'Barn'}));
        if (i === 4) {
          const reconnect = await state({cookie: players[10].cookie});
          assert.equal(reconnect.game.mine, 'Barn');
          assert.equal(reconnect.me.id, players[10].id);
        }
        const reveal = await state(host);
        assert.equal(reveal.game.part, 'reveal');
        assert.equal(reveal.game.start, now);
        assert.equal(reveal.game.locked, 20);
        assert.equal(reveal.game.correct, correct);
        assert.equal(reveal.game.end - reveal.game.start, 5000);
        if (i === 0) {
          assert.equal(reveal.game.start - s.game.start, 1000);
          assert.equal((await state(players[0])).game.mine, correct);
          await post(players[0], {type: 'answer', tag: s.game.tag, value: 'Creek'}, 409);
        }
        await advance();
      }
      let s = await state(host);
      assert.equal(s.phase, 'result');
      assert.deepEqual(s.result.rows.slice(0, 2).map(r => r.points), [20, 20]);
      await post(host, {type: 'next'});
      s = await state(players[0]);
      assert.equal(s.purpose, 'pick');
      assert.equal(s.challenges[0].kind, 'silent');
      bump(4000);
      const silent = s.challenges[0].id;
      await Promise.all(players.slice(0, 2).map(p => post(p, {tag: silent, type: 'silentStart'})));
      bump(11980);
      await post(players[0], {tag: silent, type: 'silentStop', value: 11980});
      bump(120);
      await post(players[1], {tag: silent, type: 'silentStop', value: 12100});
      await post(host, {type: 'next'});
      assert.equal((await state(host)).chooser, players[0].id);
      bump(40000);
      assert.equal((await state(host)).phase, 'choose');
      await post(players[1], {type: 'pick', game: 'stocking'}, 403);
      await post(host, {type: 'relayPick', game: 'ballpark'}, 403);
      streams[0].disconnect();
      await streams[0].done;
      for (let i = 0; i < 25 && !(await state(host)).canRelayPick; i++) await delay(10);
      assert.equal((await state(host)).canRelayPick, true);
      await post(host, {type: 'relayPick', game: 'ballpark'});
      streams[0] = await openStream(players[0]);
      for (const game of ['ballpark','hivemind','fib-finder']) {
        s = await start(players[0], game);
        const rounds = s.game.rounds;
        for (let i = 0; i < rounds; i++) {
          const card = app.rooms.live.game.deck[i];
          assert.equal(s.game.part,'answer');
          assert.equal(s.game.question,card.question);
          assert.equal(s.game.answer,undefined);
          await batch(s, j => {
            let value = 'Unique answer ' + j;
            if (game === 'ballpark') value = j === 0 ? card.answer : 0;
            if (game === 'hivemind' && (j === 0 || j === i+1)) value = 'Shared answer';
            return {type:'answer',value};
          });
          if (game === 'fib-finder') {
            s = await state(tv);
            assert.equal(s.game.part,'vote');
            assert.doesNotMatch(JSON.stringify(s.game),/Unique answer/);
            const ballots = await Promise.all(players.map(state));
            assert.equal(new Set(ballots.map(b=>b.game.table)).size,4);
            for (const b of ballots) assert.equal(b.game.choices.length,6);
            const again = await state({cookie:players[7].cookie});
            assert.deepEqual(again.game.choices,ballots[7].game.choices);
            await batch(s,j=>({type:'vote',value:ballots[j].game.choices.findIndex(c=>c.text===card.answer)}));
          }
          s = await state(tv);
          assert.equal(s.game.part,'reveal');
          if (game === 'fib-finder') assert.equal(s.game.found,20);
          await advance();
          s = await state(host);
        }
        assert.equal(s.phase,'result');
        assert.equal(s.result.type,game);
        assert.equal(s.result.rows.length,20);
        assert.equal(s.result.rows[0].points,20);
        if (game !== 'fib-finder') assert.equal(s.result.rows[0].id,players[0].id);
        await post(host, {type:'next'});
      }
      await start(players[2], 'stocking');
      for (let i = 0; i < 5; i++) {
        let star = (await state(players[5])).game.star;
        await advance();
        for (const [a,b] of (await state(tv)).game.swaps)
          star = star === a ? b : star === b ? a : star;
        await advance();
        s = await state(players[5]);
        await batch(s, () => ({type:'stocking', value:star}));
        assert.equal((await state(tv)).game.hits,20);
        await advance();
      }
      s = await state(host);
      assert.equal(s.history.length, 5);
      assert.equal(s.result.rows[0].detail, '9 / 9 stars');
      await post(host, {type: 'next'});
      s = await state(host);
      assert.equal(s.phase, 'playoff');
      assert.equal(s.purpose, 'gift');
      for (let wave = 0; s.phase === 'playoff' && wave < 3; wave++) {
        bump(4000);
        const studying = await state(tv);
        bump(6600);
        s = await state(tv);
        const silentPlayers = [];
        for (const challenge of s.challenges) {
          const members = challenge.ids.map(id => players.find(p => p.id === id));
          if (challenge.kind === 'silent') {
            await Promise.all(members.map(p => post(p, {type: 'silentStart', tag: challenge.id})));
            silentPlayers.push(...members.map((p, i) => ({p, tag: challenge.id, i})));
            continue;
          }
          if (challenge.kind === 'estimate') {
            await Promise.all(members.map(
                (p, i) => post(
                    p, {type: 'estimate', tag: challenge.id, value: challenge.ornaments.length + i})));
            continue;
          }
          const order = studying.challenges.find(c => c.id === challenge.id).order;
          await Promise.all(members.map(
              (p, i) => post(
                  p, {type: 'lineup', tag: challenge.id, value: i % 2 ? order : [...order].reverse()})));
        }
        if (silentPlayers.length) {
          bump(11000);
          for (const entry of silentPlayers.sort((a, b) => a.i - b.i)) {
            bump(30);
            const own = await state(entry.p);
            if (own.phase === 'playoff')
              await post(entry.p, {type: 'silentStop', tag: entry.tag, value: 11000 + entry.i * 30});
          }
        }
        s = await state(host);
        assert.equal(s.phase, 'playoffResult');
        s = await post(host, {type: 'next'});
      }
      assert.equal(s.phase, 'final');
      assert.equal(s.finalOrder.length, 20);
      assert.equal(new Set(s.finalOrder).size, 20);
      for (const id of s.finalOrder)
        assert.equal(
            s.totals[id], s.history.reduce((sum, h) => sum + h.rows.find(v => v.id === id).points, 0));
      assert.deepEqual(
          s.finalOrder.map(id => s.totals[id]), Object.values(s.totals).sort((a, b) => b - a));
      await delay(65);
      assert.ok(streams.every(s => s.observed.has('final')));
      shutdown.abort();
      await Promise.all(streams.map(s => s.done));
      await app.close();
      live = false;
      const restored = createApp(settings);
      t.after(() => restored.close());
      base = await listen(restored.server);
      const after = await state(players[7]);
      assert.equal(after.me.id, players[7].id);
      assert.deepEqual(after.finalOrder, s.finalOrder);
      assert.notEqual(after.instance, s.instance);
      assert.deepEqual(after.totals, s.totals);
      const face = await fetch(imageURL(savedKey));
      assert.equal(face.headers.get('content-type'),'image/jpeg');
      assert.deepEqual(Buffer.from(await face.arrayBuffer()),crop);
      await post(host,{...portrait,data:null});
      assert.equal(await photoKey(),undefined);
      assert.equal((await fetch(imageURL(savedKey))).status,404);
      const rehearsal = await fetch(base + '/api/action?room=rehearsal&role=review', {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({type: 'practiceJoin'})
      });
      const preview = await rehearsal.json();
      assert.equal(preview.roster.length, 20);
      const otherScreen = await fetch(base + '/api/action?room=rehearsal&role=review', {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({type: 'practiceJoin'})
      });
      assert.equal((await otherScreen.json()).me.id, preview.me.id);
      await post(host, {type: 'practiceJoin'}, 403);
      await post(host, {type: 'reviewGame', game: 'stocking'}, 403);
      assert.deepEqual((await state(host)).finalOrder, s.finalOrder);
    });
test('only loopback and local-network addresses qualify for a game connection', () => {
  for (const ip of ['127.0.0.1', '::1', '::ffff:192.168.2.8', '10.2.3.4', '172.31.9.8', 'fd00::abcd'])
    assert.equal(privateIP(ip), true);
  for (const ip of ['8.8.8.8', '172.32.1.1', '2001:4860:4860::8888']) assert.equal(privateIP(ip), false);
});
