'use strict';
const {randomBytes, randomInt} = require('node:crypto');
const C = require('../core'), games = require('../../public/spooky-data');
const modes = {
  manor: require('./manor'),
  seance: require('./seance'),
  guestbook: require('./guestbook')
};
const botNames = [...C.D.botNames, 'Pepper'];
function fresh(spooky) {
  const people = {};
  botNames.forEach((name, i) => {
    const id = 'seat-' + (i + 1);
    people[id] = {id, icon: i, name, bot: true};
  });
  return {
    spooky,
    people,
    roster: Object.keys(people),
    phase: 'lobby',
    round: 0,
    serial: 0,
    run: C.uid(),
    seq: 0,
    scores: Array(20).fill(0),
    end: 0
  };
}
function claim(r, name) {
  const people = Object.values(r.people), available = people.filter(p => p.bot);
  C.requireRule(available.length, 'All 20 seats are taken. The TV view is open.');
  name = C.clean(name, 24);
  if (!name) {
    let n = 1;
    name = 'Tester';
    while (people.some(p => !p.bot && C.normal(p.name) === C.normal(name)))
      name = 'Tester ' + ++n;
  }
  C.requireRule(
      !people.some(p => !p.bot && C.normal(p.name) === C.normal(name)),
      'That name is in use. Add an initial.');
  const p = available.find(x => C.normal(x.name) === C.normal(name)) || available[0];
  Object.assign(p, {name, bot: false, token: randomBytes(24).toString('hex')});
  if (r.phase === 'play')
    modes[r.spooky].takeover?.(r, p.icon);
  return p;
}
const tag = r => r.run + '-' + r.seq;
const humans = r => Object.values(r.people).filter(p => !p.bot).length;
function phase(r, name, now, seconds) {
  r.phase = name;
  r.start = now;
  r.end = seconds ? now + seconds * 1000 : 0;
  r.seq++;
}
function heat(r, now) {
  r.seed = randomInt(0x40000000);
  r.steps = 0;
  r.elapsed = 0;
  r.broadcastAt = now;
  r.baseline = [...r.scores];
  r.effects = [];
  r.effectSeq = 0;
  r.board = modes[r.spooky].make(r);
  phase(r, 'play', now, games[r.spooky].seconds);
}
function start(r, now) {
  C.requireRule(r.phase === 'lobby' || r.phase === 'done', 'This rehearsal is already playing.', 409);
  r.run = C.uid();
  r.round = 0;
  r.scores = Array(20).fill(0);
  heat(r, now);
}
function advance(r, now) {
  if (r.phase === 'play')
    phase(r, 'reveal', now, 5);
  else if (r.round + 1 === games[r.spooky].rounds)
    phase(r, 'done', now, 0);
  else {
    r.round++;
    heat(r, now);
  }
}
function tick(r, now) {
  if (!r.end)
    return false;
  if (r.phase === 'play') {
    // Fixed-size physics steps keep collisions and scoring identical at any network update rate.
    const target = Math.floor((Math.min(now, r.end) - r.start) / 50);
    while (r.steps < target) {
      r.elapsed = ++r.steps / 20;
      modes[r.spooky].step(r, .05);
    }
  }
  if (now >= r.end || (r.phase === 'play' && modes[r.spooky].complete?.(r))) {
    advance(r, now);
    return true;
  }
  if (r.phase === 'play' && now - r.broadcastAt >= 90) {
    r.broadcastAt = now;
    return true;
  }
  return false;
}
function action(r, p, a, now) {
  C.requireRule(p && !p.bot, 'Join this rehearsal first.', 403);
  if (a.type === 'leave') {
    Object.assign(p, {bot: true, name: botNames[p.icon]});
    delete p.token;
    return;
  }
  C.requireRule(a.tag === tag(r), 'That heat has ended. Use the current controls.', 409);
  if (a.type === 'start') {
    start(r, now);
    return;
  }
  C.requireRule(r.end && now < r.end, 'This heat is closed.', 409);
  if (a.type === 'fast') {
    C.requireRule(humans(r) === 1, 'Fast-forward is available when you test solo.');
    advance(r, now);
    return;
  }
  C.requireRule(r.phase === 'play', 'The heat is over.', 409);
  modes[r.spooky].move(r, p.icon, a);
}
function view(r, id, role, now, links) {
  const p = role === 'play' && r.people[id] && !r.people[id].bot ? r.people[id] : null;
  const roster = Object.values(r.people).map(({id, icon, name, bot}) => ({id, icon, name, bot}));
  const standings = C.rank(r.roster, id => [r.scores[r.people[id].icon]])
                        .map(row => ({id: row.id, score: row.key[0], place: row.place, points: row.points}));
  const s = {
    spooky: r.spooky,
    room: 'spooky-' + r.spooky,
    role,
    phase: r.phase,
    round: r.round,
    tag: tag(r),
    now,
    end: r.end,
    start: r.start || 0,
    revision: r.serial,
    roster,
    standings,
    humans: humans(r),
    me: p ? roster[p.icon] : null,
    links
  };
  if (r.phase !== 'lobby') {
    s.gains = r.scores.map((score, i) => score - r.baseline[i]);
    if (r.spooky === 'manor') {
      s.firstEscape = r.roster[r.board.order[0]] ?? null;
      s.manorChampion = r.roster[r.board.champion] ?? null;
      if (r.board.champion !== null)
        s.gains[r.board.champion] -= games.manor.crownPoints;
    }
  }
  if (r.phase === 'play') {
    const group = games[r.spooky].group,
          seats =
              roster.map(x => x.icon).filter(i => !p || Math.floor(i / group) === Math.floor(p.icon / group));
    s.arena = {
      seed: r.seed,
      time: r.elapsed,
      ...modes[r.spooky].view(r, seats),
      effects: r.effects.filter(f => r.elapsed - f.t < 1.25 && seats.includes(f.i))
    };
  }
  return s;
}
module.exports = {
  games,
  fresh,
  claim,
  start,
  tick,
  action,
  view,
  tag
};
