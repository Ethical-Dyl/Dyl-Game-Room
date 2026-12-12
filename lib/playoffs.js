'use strict';
const C = require('./core');
const {uid, shuffle, rank, groupsOf, requireRule, pairScore} = C;
function start(r, purpose, groups, now, wave = 0) {
  r.phase = 'playoff';
  r.game = null;
  r.until = 0;
  r.bracket = {purpose, groups, wave};
  r.playoffs = [];
  for (const ids of (purpose === 'pick' ? groups.slice(0, 1) : groups)) {
    if (ids.length < 2) continue;
    const kind = purpose === 'pick' || wave || ids.length === 2 ? 'silent' :
        ids.length <= 4                                         ? 'estimate' :
                                                                  'lineup';
    const begins = now + 3800;
    const c = {
      id: uid(),
      ids,
      kind,
      start: begins,
      recall: begins + (kind === 'lineup' ? 6500 : 0),
      end: begins +
          (kind === 'silent'     ? 33000 :
               kind === 'lineup' ? 29000 :
                                   20000),
      answers: {},
      starts: {}
    };
    if (kind === 'estimate') {
      const slots = [];
      for (let row = 0; row < 6; row++)
        for (let col = 0; col < row + 3; col++)
          slots.push({
            x: 50 + (col - (row + 2) / 2) * 9 + (row % 2 ? 1 : -1),
            y: 12 + row * 13,
            style: (row * 3 + col) % 4
          });
      c.ornaments = shuffle(slots).slice(0, 17 + Math.floor(Math.random() * 15));
    }
    if (kind === 'lineup') {
      c.order = shuffle([0, 1, 2, 3, 4, 5]);
      c.choices = shuffle([0, 1, 2, 3, 4, 5]);
      if (c.choices.every((v, i) => v === c.order[i])) c.choices.reverse();
    }
    r.playoffs.push(c);
  }
}
function phase(c, now) {
  return now < c.start ? 'intro' : now < c.recall ? 'study' : now < c.end ? 'play' : 'closed';
}
function action(r, id, a, now) {
  const c = r.playoffs.find(c => c.id === a.tag && c.ids.includes(id));
  requireRule(
      c && phase(c, now) === 'play', 'This challenge is not taking entries.', 409);
  requireRule(!Object.hasOwn(c.answers, id), 'Your result is locked.');
  if (c.kind === 'silent' && a.type === 'silentStart') {
    requireRule(!Object.hasOwn(c.starts, id), 'Your stopwatch has started.');
    c.starts[id] = now;
    return;
  }
  if (c.kind === 'silent') {
    requireRule(
        a.type === 'silentStop' && Object.hasOwn(c.starts, id), 'Start the hidden stopwatch first.');
    const serverElapsed = now - c.starts[id];
    const elapsed = Math.round(a.value);
    requireRule(Number.isFinite(elapsed) && elapsed >= 0, 'Tap Stop to finish.');
    c.answers[id] = Math.abs(elapsed - serverElapsed) <= 1200 ? elapsed : Math.max(0, serverElapsed);
  } else if (c.kind === 'estimate') {
    requireRule(
        a.type === 'estimate' && Number.isInteger(a.value) && a.value >= 0 && a.value <= 999,
        'Enter an ornament count between 0 and 999.');
    c.answers[id] = a.value;
  } else {
    requireRule(
        a.type === 'lineup' && Array.isArray(a.value) && a.value.length === 6 &&
            new Set(a.value).size === 6 && a.value.every(v => Number.isInteger(v) && v >= 0 && v < 6),
        'Place all six reindeer.');
    c.answers[id] = a.value.slice();
  }
}
function finishReady(r, now) {
  return r.playoffs.every(c => now >= c.end || c.ids.every(id => Object.hasOwn(c.answers, id)));
}
function score(c, id) {
  if (!Object.hasOwn(c.answers, id)) return [0, 0];
  const v = c.answers[id];
  return [
    1,
    c.kind === 'silent'       ? -Math.abs(v - 12000) :
        c.kind === 'estimate' ? -Math.abs(v - c.ornaments.length) :
                                pairScore(v, c.order)
  ];
}
function resolve(r, now) {
  const br = r.bracket;
  const next = [];
  const reports = [];
  for (const ids of br.groups) {
    const c = r.playoffs.find(g => g.ids === ids || g.ids[0] === ids[0]);
    if (!c) {
      next.push(ids);
      continue;
    }
    const ranked = rank(ids, id => score(c, id));
    const groups = groupsOf(ranked);
    let drawn = false;
    for (const group of groups) {
      if (br.wave >= 1 && group.length > 1) {
        drawn = true;
        next.push(...shuffle(group).map(id => [id]));
      } else
        next.push(group);
    }
    const rows = ranked.map(row => {
      let detail = 'No entry';
      if (row.key[0]) {
        const val = c.answers[row.id];
        detail = c.kind === 'silent' ? `${(val / 1000).toFixed(3)} s` :
            c.kind === 'estimate' ? `Guessed ${val}` :
                                    `${row.key[1]} / 15 pairs`;
      }
      const result = {id: row.id, detail, place: row.place};
      if (row.key[0] && c.kind === 'silent') result.delta = c.answers[row.id] - 12000;
      if (row.key[0] && c.kind === 'estimate') result.delta = c.answers[row.id] - c.ornaments.length;
      return result;
    });
    reports.push({
      kind: c.kind,
      rows,
      drawn,
      answer: c.kind === 'estimate' ? c.ornaments.length :
          c.kind === 'lineup'       ? c.order :
                                      null
    });
  }
  br.groups = next;
  r.phase = 'playoffResult';
  r.playoffReport = reports;
  r.until = r.tryGame ? 0 : now + 6500;
  r.playoffs = null;
}
function view(r, id, now) {
  return r.playoffs.map(c => {
    const part = phase(c, now), v = {
      id: c.id,
      kind: c.kind,
      ids: c.ids,
      part,
      locked: Object.keys(c.answers).length,
      playing: c.ids.includes(id),
      submitted: Object.hasOwn(c.answers, id)
    };
    if (c.kind !== 'silent') {
      if (part !== 'closed') v.end = part === 'intro' ? c.start : part === 'study' ? c.recall : c.end;
      if (v.submitted) v.mine = c.answers[id];
    }
    if (c.kind === 'silent' && v.playing) v.started = Object.hasOwn(c.starts, id);
    if (c.kind === 'estimate' && part !== 'intro') v.ornaments = c.ornaments;
    if (c.kind === 'lineup' && part === 'study') v.order = c.order;
    if (c.kind === 'lineup' && part === 'play') v.choices = c.choices;
    return v;
  });
}
module.exports = {
  start,
  phase,
  action,
  finishReady,
  resolve,
  view
};
