'use strict';
const C = require('./core');
const Party = require('./party');
const {requireRule, uid, shuffle, normal, drawQuestions, rank} = C;
const pointMap = ids => Object.fromEntries(ids.map(id => [id, 0]));
function part(g, name, now, ms) {
  g.part = name;
  g.start = now;
  g.end = now + ms;
  g.seq++;
}
function hideStar(g) {
  g.count = 3 + Math.floor(g.index / 2);
  g.prize = g.count - 2;
  const slots = Array.from({length:g.count}, (_,i) => i);
  g.swaps = [];
  // Always involve a new slot so two consecutive swaps never cancel each other.
  for (let j=0; j<g.index+3; j++) {
    const previous = g.swaps.at(-1) || [];
    const a = shuffle(slots.filter(i => !previous.includes(i)))[0];
    g.swaps.push([a, shuffle(slots.filter(i => i !== a))[0]]);
  }
  g.star = shuffle([...new Set(g.swaps.flat())])[0];
  g.target = g.swaps.reduce((pos,[a,b]) => pos === a ? b : pos === b ? a : pos,g.star);
}
function begin(r, type, now) {
  requireRule(C.modeIds.includes(type) && C.ready(r, type), 'That game is not ready.');
  requireRule(!r.played.includes(type), 'That game has already been played.');
  r.phase = 'game';
  r.note = '';
  r.until = 0;
  const ids = r.roster;
  const g = {id: uid(), type, seq: 0, index: 0, points: pointMap(ids), answers: {}};
  r.game = g;
  if (Party.has(type)) g.deck = Party.deal(type, r.practice, r.partyDecks);
  if (type === 'trivia') g.deck = drawQuestions(r.questions);
  part(g, 'intro', now, Party.has(type) ? 8500 : 5500);
}
function activePart(g, now) {
  g.answers = {};
  if (g.type === 'trivia') {
    g.answerVersions = {};
    part(g,'answer',now,15000);
  } else {
    hideStar(g);
    part(g,'study',now,3500);
  }
}
function settleAnswers(g) {
  const trivia = g.type === 'trivia';
  g.hits = 0;
  if (trivia) g.streaks ??= {};
  for (const id of Object.keys(g.points)) {
    const correct = trivia ? normal(g.answers[id] || '') === normal(g.deck[g.index].answer) && !!g.answers[id] :
                             g.answers[id] === g.target;
    if (trivia) g.streaks[id] = correct ? (g.streaks[id] || 0) + 1 : 0;
    if (correct) {
      g.points[id] += trivia ? 1 : g.prize;
      g.hits++;
    }
  }
}
function advance(r, now) {
  const g = r.game;
  if (Party.has(g.type)) return Party.advance(r, now, part);
  if (g.part === 'intro') {
    activePart(g, now);
    return false;
  }
  if (g.part === 'study') {
    part(g,'shuffle',now,g.swaps.length * (1300 - 125*g.index));
  } else if (g.part === 'shuffle') {
    part(g,'choose',now,10000);
  } else if (g.part === 'answer' || g.part === 'choose') {
    settleAnswers(g);
    part(g,'reveal',now,g.type === 'trivia' ? 5000 : 4000);
  } else if (++g.index < (g.type === 'trivia' ? 21 : 5)) {
    activePart(g, now);
  } else return true;
  return false;
}
function action(r, id, a, now) {
  const g = r.game;
  requireRule(r.roster.includes(id), 'Take a seat before the tournament.', 403);
  requireRule(a.tag === g.id + '-' + g.seq, 'That part of the round has ended.', 409);
  requireRule(now < g.end && g.part !== 'intro' && g.part !== 'reveal', 'This round is closed.', 409);
  if (Party.has(g.type)) {
    Party.submit(g, id, a);
    if (Object.keys(g.answers).length === r.roster.length) advance(r, now);
  } else if (g.type === 'trivia') {
    requireRule(a.type === 'answer' && g.part === 'answer', 'This question has ended.');
    const q = g.deck[g.index], value = C.clean(a.value, 90);
    requireRule(value && (!q.choices.length || q.choices.includes(value)), 'Choose an answer.');
    g.answerVersions ??= {};
    const previous = g.answerVersions[id] || 0;
    const version = a.version === undefined ? previous + 1 : a.version;
    requireRule(Number.isSafeInteger(version) && version > 0, 'Please choose your answer again.');
    if (version <= previous) return false;
    g.answerVersions[id] = version;
    g.answers[id] = value;
    if (r.roster.every(playerId => Object.hasOwn(g.answers, playerId))) advance(r, now);
  } else if (g.type === 'stocking') {
    requireRule(a.type === 'stocking' && g.part === 'choose' && !Object.hasOwn(g.answers,id),
                'Pick once after the shuffle.');
    requireRule(Number.isInteger(a.value) && a.value >= 0 && a.value < g.count,'Choose a stocking.');
    g.answers[id] = a.value;
    if (Object.keys(g.answers).length === r.roster.length) advance(r,now);
  }
}
function score(r) {
  const g = r.game;
  return rank(r.roster, id => [g.points[id]]).map(row => {
    const k = row.key;
    let detail;
    if (g.type === 'trivia')
      detail = `${k[0]} / 21 correct`;
    else if (g.type === 'stocking')
      detail = `${k[0]} / 9 stars`;
    else
      detail = `${k[0].toLocaleString('en-US')} game points`;
    return {id: row.id, place: row.place, points: row.points, detail};
  });
}
function view(r, id) {
  const g = r.game;
  const v = {
    id: g.id,
    tag: g.id + '-' + g.seq,
    type: g.type,
    part: g.part,
    index: g.index,
    start: g.start,
    end: g.end
  };
  if (g.part === 'intro') return v;
  if (Party.has(g.type)) return Object.assign(v, Party.view(g, id));
  v.mine = g.answers[id] ?? null;
  v.locked = Object.keys(g.answers).length;
  if (id) v.score = g.points[id];
  if (g.part === 'reveal') v.hits = g.hits;
  if (g.type === 'trivia') {
    const q = g.deck[g.index];
    if (id) v.streak = g.streaks?.[id] || 0;
    Object.assign(v, {
      question: q.question,
      choices: q.choices,
      mineVersion: g.answerVersions?.[id] || 0
    });
    if (g.part === 'reveal') {
      v.correct = q.answer;
      const answers = Object.values(g.answers);
      v.votes = q.choices.map(choice => answers.filter(a => a === choice).length);
    }
  }
  if (g.type === 'stocking') {
    v.count = g.count;
    v.prize = g.prize;
    if (g.part === 'study') v.star = g.star;
    if (g.part === 'shuffle') v.swaps = g.swaps;
    if (g.part === 'reveal') v.star = g.target;
  }
  return v;
}
module.exports = {
  begin,
  advance,
  action,
  view,
  score
};
