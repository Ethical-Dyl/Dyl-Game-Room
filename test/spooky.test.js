'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const S = require('../lib/spooky'), W = require('../public/arcade-world');
function room(slug, seats = 20, seed = 639) {
  const r = S.fresh(slug), players = Array.from({length: seats}, (_, i) => S.claim(r, 'Tester ' + (i + 1)));
  let now = 100000;
  S.start(r, now);
  r.seed = seed;
  r.board = require('../lib/spooky/' + slug).make(r);
  return {
    r,
    players,
    move(i, type, fields = {}) {
      S.action(r, players[i], {tag: S.tag(r), type, ...fields}, now);
    },
    advance(ms) {
      now += ms;
      S.tick(r, now);
    },
    expire() {
      now = r.end;
      S.tick(r, now);
    },
    view(i, role = 'play') {
      return S.view(r, players[i]?.id, role, now, []);
    }
  };
}
const circle = (x, y, r = 16) => Array.from(
    {length: 25}, (_, j) => ({x: x + r * Math.cos(j * Math.PI / 12), y: y + r * Math.sin(j * Math.PI / 12)}));
function approachDoor(q, i, gap = 2, beyond = 4) {
  const {maze, players} = q.r.board, p = players[i], door = W.center(maze.exit);
  const hall = W.center(W.path(maze, 0, maze.exit).at(-2));
  const along = distance => ({x: door.x + distance * Math.sign(hall.x - door.x),
                              y: door.y + distance * Math.sign(hall.y - door.y)});
  // Stage a lantern that already earned both keys, then let normal movement cross the threshold.
  Object.assign(p, along(12 + gap), {keys: 3});
  q.r.scores[i] += 4;
  q.move(i, 'steer', along(12 - beyond));
}
test(
    'all three timed games finish with active bots, competitive places, reconnectable seats and fresh replays',
    () => {
      for (const [slug, g] of Object.entries(S.games)) {
        const q = room(slug, 1), r = q.r, tag = S.tag(r), heats = new Set();
        while (r.end) {
          heats.add(r.round);
          q.expire();
        }
        assert.equal(r.phase, 'done');
        assert.equal(heats.size, g.rounds);
        assert.ok(Math.max(...r.scores) > 2, slug + ' bots should earn their scores');
        const standings = q.view(0).standings;
        assert.equal(standings.length, 20);
        for (const row of standings) {
          assert.equal(row.place, 1 + standings.filter(x => x.score > row.score).length);
          assert.equal(row.points, 21 - row.place);
        }
        assert.throws(() => q.move(0, 'start', {tag}), /ended/);
        q.move(0, 'start');
        assert.equal(r.round, 0);
        assert.deepEqual(r.scores, Array(20).fill(0));
        assert.equal(q.view(0).me.id, q.players[0].id);
      }
    });
test(
    'maze layouts connect all cells, enforce walls, and reward key collection, escape order and crew finishes',
    () => {
      for (let seed = 0; seed < 35; seed++) {
        const m = W.maze(seed);
        assert.equal(new Set([0, ...m.keys, m.exit]).size, 4);
        for (let i = 0; i < 49; i++) {
          assert.ok(W.path(m, 0, i).length);
          for (let d = 0; d < 4; d++) {
            const n = W.neighbor(i, d);
            if (n < 0)
              continue;
            assert.equal(!!(m.open[i] & (1 << d)), !!(m.open[n] & (1 << ((d + 2) % 4))));
            if (!(m.open[i] & (1 << d))) {
              const a = W.center(i), b = W.center(n);
              assert.equal(W.canWalk(m, (a.x + b.x) / 2, (a.y + b.y) / 2), false);
            }
          }
        }
      }
      const q = room('manor'), b = q.r.board;
      assert.throws(() => q.move(0, 'steer', {x: Infinity, y: 100}), /inside/);
      const route = W.path(b.maze, 0, b.maze.exit);
      for (const cell of route.slice(1)) {
        if (cell === b.maze.patrol[0]) {
          let wisp = W.wisp(b.maze, q.r.elapsed);
          while (wisp.state !== 'clear' || wisp.untilReturn < 2) {
            q.advance(50);
            wisp = W.wisp(b.maze, q.r.elapsed);
          }
        }
        const target = W.center(cell);
        for (const i of [0, 1, 2])
          q.move(i, 'steer', target);
        for (let n = 0; n < 40 && (!b.players[0].out && W.distance(b.players[0], target) > 1); n++)
          q.advance(50);
      }
      assert.equal(b.players[0].keys, 3);
      assert.equal(b.players[0].out, true);
      assert.deepEqual(q.r.scores.slice(0, 5).sort((a, b) => b - a), [13, 11, 11, 1, 1]);
      const first = b.order[0];
      assert.equal(q.r.scores[first], 13);
      assert.equal(q.view(0).firstEscape, q.players[first].id);
      assert.ok(q.r.scores.slice(5).every(x => x === 0));
      assert.equal(q.view(0).arena.actors.length, 10);
      assert.equal(q.view(0, 'tv').arena.actors.length, 20);
    });
test('one floor winner beats every later escape across both rooms, including the winning crews', () => {
  const q = room('manor'), r = q.r;
  approachDoor(q, 1, 3);
  approachDoor(q, 11, .5, .25); // Earlier crossing, although this player stops just inside the door.
  q.advance(50);
  assert.deepEqual(r.board.order, [11, 1]);
  assert.equal(q.view(1).firstEscape, q.players[11].id);
  assert.equal(q.view(11).arena.actors.find(a => a.i === 11).place, 1);
  assert.equal(q.view(0, 'tv').arena.actors.find(a => a.i === 1).place, 2);
  for (const i of [2, 3, 15, 16, 17, ...r.roster.map((_, i) => i)]) {
    if (!r.board.players[i].out) {
      approachDoor(q, i);
      q.advance(50);
    }
  }
  assert.equal(r.phase, 'reveal');
  assert.equal(r.scores[11], 12);
  assert.equal(r.scores[1], 11);
  assert.ok(r.scores.every((score, i) => i === 11 || score < r.scores[11]));
  assert.equal(r.board.order.length, 20);
});
test('an exact doorway dead heat draws one winner once with no permanent seat priority', () => {
  function race(seed) {
    const q = room('manor', 20, seed);
    for (let i = 0; i < 20; i++)
      approachDoor(q, i);
    q.advance(50);
    const s = q.view(0, 'tv'), winners = s.standings.filter(x => x.place === 1);
    assert.equal(winners.length, 1);
    assert.equal(winners[0].id, s.firstEscape);
    assert.equal(new Set(q.r.board.order).size, 20);
    return s.firstEscape;
  }
  assert.equal(race(639), race(639));
  assert.ok(new Set(Array.from({length: 8}, (_, seed) => race(seed))).size > 1);
});
test('first through all three floors leads the final scores even after trailing or losing the last floor', () => {
  const q = room('manor'), r = q.r;
  const finish = i => { approachDoor(q, i); q.advance(50); };
  for (let floor = 0; floor < 2; floor++) {
    for (const i of [0, 1, 2, 3, 4, 5, 13])
      finish(i);
    q.expire();
    q.expire();
  }
  assert.deepEqual([r.scores[0], r.scores[13]], [26, 16]);
  finish(17); // Did not escape either earlier floor.
  assert.equal(q.view(0).manorChampion, null);
  finish(13);
  const champ = q.players[13].id;
  for (const i of [0, 1, 2, 3, 4, 5])
    finish(i);
  const live = q.view(13);
  assert.equal(live.firstEscape, q.players[17].id);
  assert.equal(live.manorChampion, champ);
  assert.equal(live.gains[17], 12);
  assert.equal(live.gains[13], 10);
  assert.equal(r.scores[13], 46);
  assert.equal(r.effects.filter(f => f.label.includes('crown')).length, 1);
  q.expire();
  assert.ok(q.view(0).gains.every((n, i) => i === 17 || n < q.view(0).gains[17]));
  q.expire();
  const final = q.view(0, 'tv');
  assert.equal(final.phase, 'done');
  assert.equal(final.standings[0].id, champ);
  assert.equal(final.standings[0].points, 20);
  assert.ok(final.standings.slice(1).every(row => row.score < final.standings[0].score && row.points < 20));
  assert.deepEqual(final.standings, q.view(13).standings);
  q.move(0, 'start');
  assert.equal(q.view(13).manorChampion, null);
  assert.equal(q.view(13).firstEscape, null);
  assert.ok(r.board.players.every(p => p.floors === 0));
});
test('skipped floors award no crown and the normal point standings decide an unfinished race', () => {
  const q = room('manor', 20);
  for (let i = 0; i < 3; i++) {
    approachDoor(q, i);
    q.advance(50);
    q.expire();
    q.expire();
  }
  const final = q.view(0);
  assert.equal(final.manorChampion, null);
  assert.equal(final.standings.filter(p => p.place === 1).length, 3);
  assert.equal(final.standings[0].score, 12);
});
test('a ghost restarts only the caught lantern, restores its keys and reverses just their points', () => {
  const q = room('manor'), r = q.r, b = r.board, home = W.center(0), end = r.end;
  const stage = (i, pos) => Object.assign(b.players[i], {x: pos.x, y: pos.y, target: pos});
  for (const i of [0, 1, 2]) {
    r.baseline[i] = 15;
    r.scores[i] = 16; // Previous floors and this crew's finish bonus.
  }
  stage(1, W.center(b.maze.keys[0]));
  stage(2, W.center(b.maze.keys[0]));
  stage(3, W.center(b.maze.keys[0]));
  q.advance(50);
  stage(2, W.center(b.maze.keys[1]));
  q.advance(50);
  assert.deepEqual(r.scores.slice(0, 4), [16, 18, 20, 2]);
  for (const i of [0, 1, 2])
    stage(i, W.wisp(b.maze, .15));
  q.advance(50);
  assert.deepEqual(r.scores.slice(0, 4), [16, 16, 16, 2]);
  assert.equal(b.players[3].keys, 1);
  assert.deepEqual(q.view(0).gains.slice(0, 3), [1, 1, 1]);
  const labels = r.effects.slice(-3).map(f => f.label);
  assert.deepEqual(labels, ['Back to start', 'Back to start · −2', 'Back to start · −4']);
  for (const i of [0, 1, 2]) {
    const p = b.players[i];
    assert.deepEqual([p.x, p.y, p.keys, p.out, p.target, p.route], [home.x, home.y, 0, false, home, []]);
    assert.equal(q.view(i).arena.actors[i].resetAt, .15);
    assert.deepEqual(q.view(i).arena.actors[i], q.view(i, 'tv').arena.actors[i]);
  }
  const route = W.path(b.maze, 0, b.maze.keys[0]).slice(1);
  q.move(1, 'steer', {...W.center(route[0]), resetAt: null});
  q.advance(300);
  assert.deepEqual(b.players[1].target, home);
  for (const cell of route) {
    q.move(1, 'steer', {...W.center(cell), resetAt: .15});
    q.advance(400);
  }
  assert.equal(r.scores[1], 18);
  assert.equal(b.players[1].keys, 1);
  assert.equal(r.end, end);
  assert.equal(r.round, 0);
});
test('the Blackout patrol opens a safe crossing and warns before becoming dangerous again', () => {
  const q = room('manor'), b = q.r.board, a = W.center(b.maze.patrol[0]), p = b.players[0];
  q.advance(4050);
  Object.assign(p, {...a, target: a});
  assert.equal(W.wisp(b.maze, q.r.elapsed).state, 'clear');
  q.advance(2400);
  assert.equal(W.wisp(b.maze, q.r.elapsed).state, 'returning');
  assert.equal(p.resetAt, null);
  q.advance(550);
  assert.equal(W.wisp(b.maze, q.r.elapsed).state, 'hunting');
  assert.equal(p.resetAt, 7);
  assert.deepEqual(p.target, W.center(0));
});
test(
    'pinball physics banks off candles once per shot, pockets a puck and collides only on its own table',
    () => {
      const q = room('seance'), b = q.r.board, p = b.players[0], h = b.table.holes[b.table.gold];
      assert.throws(() => q.move(0, 'launch', {dx: 1, dy: 0}), /Swipe/);
      Object.assign(p, {x: h.x, y: h.y + 42});
      q.move(0, 'launch', {dx: 0, dy: -110});
      q.move(0, 'launch', {dx: 38, dy: 80});
      assert.equal(p.shots, 1);
      q.advance(150);
      assert.equal(q.r.scores[0], 5);
      assert.equal(p.flying, false);
      q.advance(450);
      const bump = b.table.bumpers[0];
      Object.assign(p, {x: bump.x, y: bump.y + 35});
      q.move(0, 'launch', {dx: 0, dy: -100});
      q.advance(100);
      assert.equal(q.r.scores[0], 6);
      assert.ok(p.vy > 0);
      const same = b.players[1], other = b.players[5];
      Object.assign(p, {x: 90, y: 200, vx: 120, vy: 0, flying: true});
      Object.assign(same, {x: 104, y: 200, vx: 0, vy: 45, flying: true});
      Object.assign(other, {x: 104, y: 200, vx: 0, vy: 45, flying: true});
      q.advance(50);
      assert.ok(same.vx > 70);
      assert.equal(other.vx, 0);
    });
test('the pinball guide follows a candle rebound, a rail and a pocket at the actual shot speed', () => {
  const q = room('seance'), b = q.r.board, p = b.players[0], candle = b.table.bumpers[0];
  const start = {x: candle.x, y: candle.y + 52};
  const guide = W.shotGuide(b.table, start, 0, -100);
  assert.equal(guide.bounce.y, candle.y + candle.r + 6);
  assert.ok(guide.end.y > guide.bounce.y);
  Object.assign(p, start);
  q.move(0, 'aim', {dx: 0, dy: -100});
  assert.deepEqual(q.view(0, 'tv').arena.actors[0].aim, {dx: 0, dy: -100});
  assert.equal(p.shots, 0);
  q.move(0, 'aim', {dx: 0, dy: 0});
  assert.equal(q.view(0, 'tv').arena.actors[0].aim, null);
  q.move(0, 'aim', {dx: 0, dy: -100});
  q.move(0, 'launch', {dx: 0, dy: -100});
  assert.equal(q.view(0, 'tv').arena.actors[0].aim, null);
  q.advance(150);
  assert.equal(q.r.scores[0], 1);
  assert.ok(q.view(0).arena.actors[0].vy > 0);
  const rail = W.shotGuide(b.table, {x: 250, y: 240}, 80, 0);
  assert.equal(rail.bounce.x, 285);
  assert.ok(rail.end.x < rail.bounce.x);
  const h = b.table.holes[0], pocket = W.shotGuide(b.table, {x: h.x, y: 91}, 0, -60);
  assert.equal(pocket.bounce, null);
  assert.ok(W.distance(pocket.end, h) < h.r);
  assert.equal(W.shotGuide(b.table, start, 3, 3), null);
});
test('ink duels validate loop geometry and inkblots, share captured ghosts and respawn them', () => {
  const q = room('guestbook'), b = q.r.board;
  let objects = W.spirits(q.r.seed, 0, 0), g = objects[0], loop = circle(g.x, g.y);
  q.move(0, 'trace', {path: loop.slice(0, 5)});
  assert.equal(W.loopShape(loop), 'closed');
  assert.equal(W.loopShape(loop.slice(0, 2)), 'open');
  assert.equal(W.loopShape(circle(g.x, g.y, 4)), 'small');
  assert.equal(W.loopShape(circle(150, 150, 80)), 'large');
  assert.equal(q.view(1).arena.actors[0].line.length, 5);
  q.move(
      0, 'loop', {path: [{x: 10, y: 10}, {x: 35, y: 17}, {x: 55, y: 40}, {x: 90, y: 80}, {x: 130, y: 150}]});
  assert.equal(q.r.scores[0], 0);
  q.advance(350);
  q.move(0, 'loop', {path: [{x: 0, y: 0}, {x: 300, y: 0}, {x: 300, y: 300}, {x: 0, y: 300}, {x: 0, y: 0}]});
  assert.equal(q.r.scores[0], 0);
  q.advance(350);
  objects = W.spirits(q.r.seed, q.r.elapsed, 0);
  g = objects[0];
  loop = circle(g.x, g.y);
  q.move(0, 'loop', {path: loop});
  q.move(1, 'loop', {path: loop});
  assert.equal(q.r.scores[0], 2);
  assert.equal(q.r.scores[1], 0);
  assert.equal(q.view(1).arena.hidden[0][0], q.r.elapsed + 2.2);
  assert.equal(q.view(2).arena.hidden[0], undefined);
  q.advance(2500);
  g = W.spirits(q.r.seed, q.r.elapsed, 0)[0];
  q.move(1, 'loop', {path: circle(g.x, g.y)});
  assert.equal(q.r.scores[1], 2);
  q.advance(350);
  const blot = W.spirits(q.r.seed, q.r.elapsed, 0)[6];
  q.move(1, 'loop', {path: circle(blot.x, blot.y)});
  assert.equal(q.r.scores[1], 2);
  assert.equal(q.r.effects.at(-1).label, 'Ink spill!');
  assert.throws(() => q.move(1, 'loop', {path: [{x: -1, y: 0}, {x: 0, y: 90}]}), /inside/);
  assert.ok(b.pages[0].length === 5);
});
test('time step grouping gives identical physics and keeps the TV read-only when a seat is reclaimed', () => {
  const a = room('seance', 1), b = room('seance', 1);
  a.move(0, 'launch', {dx: 20, dy: -90});
  b.move(0, 'launch', {dx: 20, dy: -90});
  for (let i = 0; i < 200; i++)
    a.advance(50);
  b.advance(10000);
  assert.deepEqual(a.r.scores, b.r.scores);
  assert.deepEqual(a.view(0).arena.actors, b.view(0).arena.actors);
  assert.equal(a.view(0, 'tv').me, null);
  const joined = S.claim(a.r, 'Second');
  assert.throws(() => a.move(0, 'fast'), /solo/);
  const token = joined.token;
  S.action(a.r, joined, {type: 'leave'}, a.r.start + 10000);
  const reclaimed = S.claim(a.r, 'Third');
  assert.equal(reclaimed.id, joined.id);
  assert.notEqual(reclaimed.token, token);
});
