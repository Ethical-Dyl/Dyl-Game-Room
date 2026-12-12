'use strict';
const crypto = require('node:crypto');
const D = require('../public/data');
class RuleError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}
function requireRule(ok, message, status) {
  if (!ok) throw new RuleError(message, status);
}
const uid = () => crypto.randomBytes(8).toString('hex');
function shuffle(values) {
  const a = [...values];
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function clean(value, max = 100) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, max) : '';
}
function normal(value) {
  return String(value ?? '')
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
}
function fresh(practice = false) {
  const r = {
    version: 1,
    practice,
    people: {},
    questions: [],
    phase: 'lobby',
    roster: [],
    played: [],
    history: [],
    totals: {},
    chooser: 'host',
    until: 0,
    game: null,
    playoffs: null,
    finalOrder: [],
    note: '',
    serial: 0
  };
  if (practice) {
    D.botNames.forEach((name, i) => {
      const id = 'bot-' + i;
      r.people[id] = {
        id,
        name,
        token: uid(),
        seat: true,
        bot: true,
        icon: i
      };
    });
    r.questions = D.practiceQuestions.map(
        ([question, answer, ...wrong], i) =>
            ({id: uid(), owner: 'bot-' + i % D.botNames.length, question, answer, wrong}));
  }
  return r;
}
function active(r) {
  return r.phase === 'lobby' ? Object.values(r.people).filter(p => p.seat).map(p => p.id) : r.roster;
}
function person(r, id) {
  return r.people[id];
}
function seatPlayer(r, p) {
  requireRule(r.phase === 'lobby', 'The tournament has started. Your saved seat can reconnect.');
  requireRule(
      p.seat || active(r).length < 20, 'All 20 seats are taken. You can still contribute trivia.');
  p.seat = true;
}
function addPerson(r, name, seat = true) {
  name = clean(name, 24);
  requireRule(name.length > 0, 'Enter your name.');
  requireRule(
      !Object.values(r.people).some(p => normal(p.name) === normal(name)),
      'That name is in use. Add an initial or nickname.');
  if (seat) {
    requireRule(r.phase === 'lobby', 'The tournament is already playing.');
    requireRule(active(r).length < 20, 'All 20 seats are taken.');
  }
  const id = uid(), p = {
    id,
    name,
    token: crypto.randomBytes(24).toString('hex'),
    seat: false,
    bot: false,
    icon: Object.keys(r.people).length
  };
  r.people[id] = p;
  if (seat) seatPlayer(r, p);
  return p;
}
function addQuestion(r, p, body) {
  requireRule(p, 'Join with your name first.', 403);
  requireRule(
      !r.played.includes('trivia') && r.game?.type !== 'trivia',
      'The trivia draw for this tournament is closed.');
  const question = clean(body.question, 180), answer = clean(body.answer, 90);
  const wrong = Array.isArray(body.wrong) ? body.wrong.map(t => clean(t, 90)).filter(Boolean) : [];
  requireRule(
      question.length >= 4 && normal(answer).length > 0, 'Enter a question and its correct answer.');
  requireRule(
      wrong.length === 0 || (wrong.length === 3 && new Set([answer, ...wrong].map(normal)).size === 4),
      'Use three different alternatives, or leave all three blank.');
  requireRule(r.questions.length < 2000, 'The question bank is full.');
  r.questions.push({id: uid(), owner: p.id, question, answer, wrong});
}
function drawQuestions(bank) {
  requireRule(bank.length >= 21, 'Family Trivia needs 21 private questions.');
  const groups = new Map();
  for (const q of shuffle(bank)) {
    if (!groups.has(q.owner)) groups.set(q.owner, []);
    groups.get(q.owner).push(q);
  }
  const drawn = [];
  while (drawn.length < 21) {
    for (const owner of shuffle([...groups.keys()])) {
      const pool = groups.get(owner);
      drawn.push(pool.pop());
      if (!pool.length) groups.delete(owner);
      if (drawn.length === 21) break;
    }
  }
  return drawn.map(q => ({
                     id: q.id,
                     question: q.question,
                     answer: q.answer,
                     choices: q.wrong.length === 3 ? shuffle([q.answer, ...q.wrong]) : []
                   }));
}
function rank(ids, key) {
  const rows = ids.map(id => ({id, key: key(id)}));
  rows.sort((a, b) => {
    for (let i = 0; i < a.key.length; i++) {
      if (a.key[i] !== b.key[i]) return b.key[i] - a.key[i];
    }
    return 0;
  });
  let place = 0;
  return rows.map((a, i) => {
    if (!i || a.key.some((v, j) => v !== rows[i - 1].key[j])) place = i + 1;
    return {...a, place, points: ids.length + 1 - place};
  });
}
function groupsOf(rows) {
  const groups = [];
  for (const row of rows) {
    if (!groups.length || groups.at(-1).place !== row.place) groups.push({place: row.place, ids: []});
    groups.at(-1).ids.push(row.id);
  }
  return groups.map(g => g.ids);
}
const modeIds = Object.keys(D.modes);
function available(r) {
  return modeIds.filter(id => !r.played.includes(id));
}
function ready(r, id) {
  return id !== 'trivia' || r.questions.length >= 21;
}
function pairScore(order, correct) {
  let score = 0;
  for (let i = 0; i < order.length; i++)
    for (let j = i + 1; j < order.length; j++)
      if (correct.indexOf(order[i]) < correct.indexOf(order[j])) score++;
  return score;
}
function publicPerson(p) {
  return {id: p.id, name: p.name, icon: p.icon};
}
module.exports = {
  D,
  RuleError,
  requireRule,
  uid,
  shuffle,
  clean,
  normal,
  fresh,
  active,
  person,
  seatPlayer,
  addPerson,
  addQuestion,
  drawQuestions,
  rank,
  groupsOf,
  modeIds,
  available,
  ready,
  pairScore,
  publicPerson
};
