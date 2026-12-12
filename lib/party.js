'use strict';
// Local adaptation of Doot Games 120cc83. See public/doot-LICENSE.txt.
const {clean, normal, requireRule, shuffle} = require('./core');
const decks = require('./party-decks');
const rounds = {
  hivemind: 5,
  ballpark: 5,
  'fib-finder': 4
};
const seconds = {
  hivemind: 24,
  ballpark: 22,
  'fib-finder': 35
};
const has = type => Object.hasOwn(decks, type);
const label = sample => sample.split('|')[0];
const key = value => normal(value).replace(/^(the|an|a) /, '').replaceAll(' ', '');
const tableFor = (g, id) => g.tables.find(t => t.ids.includes(id));

function deal(type, practice, tournament) {
  const n = rounds[type], cards = decks[type];
  return shuffle(practice ? cards.slice(0, n) : tournament?.[type] ?? cards.slice(n)).slice(0, n);
}

// Doot's typo allowance applies to the house vocabulary, never to arbitrary pairs of bluffs.
function closeSpelling(a, b) {
  const limit = b.length <= 3 ? 0 : b.length <= 7 ? 1 : 2;
  if (!limit || Math.abs(a.length - b.length) > limit) return false;
  const row = Array.from({length: b.length + 1}, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const above = row[j];
      row[j] = Math.min(above + 1, row[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return row[b.length] <= limit;
}
function match(samples, value) {
  const word = key(value), names = samples.map(s => s.split('|').map(key));
  const exact = names.findIndex(list => list.includes(word));
  return exact >= 0 ? exact : names.findIndex(list => list.some(s => closeSpelling(word, s)));
}
function hive(g, card, pair) {
  const groups = new Map();
  function add(id, text) {
    const sample = card.samples[match(card.samples, text)];
    const answer = sample ? label(sample) : text, k = key(answer);
    if (!groups.has(k)) groups.set(k, {label: answer, ids: [], house: false});
    if (id)
      groups.get(k).ids.push(id);
    else
      groups.get(k).house = true;
  }
  for (const [id, text] of Object.entries(g.answers)) add(id, text);
  if (pair) add(null, label(card.samples[0]));
  const count = c => c.ids.length + Number(c.house);
  const clusters = [...groups.values()].sort((a, b) => count(b) - count(a));
  const others = Math.max(1, Object.keys(g.answers).length + Number(pair) - 1);
  for (const c of clusters)
    for (const id of c.ids) g.gains[id] = Math.round(1000 * (count(c) - 1) / others);
  return {clusters};
}
function ballpark(g, card, multiplier) {
  const marks = Object.entries(g.answers).map(([id, value]) =>
                                                  ({id, value, error: Math.abs(value - card.answer)}));
  const errors = marks.map(m => m.error), best = Math.min(...errors), worst = Math.max(...errors);
  for (const m of marks) {
    m.closest = m.error === best;
    const points = worst ? Math.round(1000 * (worst - m.error) / worst) : 1000;
    g.gains[m.id] = (points + (m.closest ? 250 : 0)) * multiplier;
  }
  return {answer: card.answer, marks: marks.sort((a, b) => a.value - b.value)};
}
function ballots(g, card) {
  for (const table of g.tables) {
    const options = new Map();
    function add(text, id) {
      const k = key(text);
      if (!options.has(k)) options.set(k, {text, authors: [], votes: 0});
      if (id && k !== key(card.answer)) options.get(k).authors.push(id);
    }
    add(card.answer);
    for (const id of table.ids)
      if (g.answers[id]) add(g.answers[id], id);
    // Even the author of the only bluff needs a choice besides the truth.
    for (const sample of shuffle(card.samples)) {
      if (options.size >= 3) break;
      add(sample);
    }
    table.options = shuffle(options.values());
  }
}
function fibFinder(g, card, multiplier) {
  let found = 0;
  const bluffs = [];
  for (const [i, table] of g.tables.entries()) {
    for (const id of table.ids) {
      const pick = table.options[g.answers[id]];
      if (!pick) continue;
      pick.votes++;
      if (pick.text === card.answer) {
        found++;
        g.gains[id] += 1000 * multiplier;
      }
    }
    for (const option of table.options) {
      if (!option.authors.length || !option.votes) continue;
      for (const id of option.authors)
        g.gains[id] += Math.round(500 * multiplier * option.votes / option.authors.length);
      bluffs.push({...option, table: i + 1});
    }
  }
  return {answer: card.answer, found, bluffs: bluffs.sort((a, b) => b.votes - a.votes)};
}
function advance(r, now, part) {
  const g = r.game;
  if (g.part === 'intro' || g.part === 'reveal') {
    if (g.part === 'reveal' && ++g.index === g.deck.length) return true;
    g.answers = {};
    g.reveal = null;
    if (g.type === 'fib-finder') {
      g.tables = Array.from({length: Math.ceil(r.roster.length / 5)}, () => ({ids: []}));
      shuffle(r.roster).forEach((id, i) => g.tables[i % g.tables.length].ids.push(id));
    }
    part(g, 'answer', now, seconds[g.type] * 1000);
    return false;
  }
  const card = g.deck[g.index];
  if (g.type === 'fib-finder' && g.part === 'answer') {
    ballots(g, card);
    g.answers = {};
    part(g, 'vote', now, 20000);
    return false;
  }
  g.gains = Object.fromEntries(r.roster.map(id => [id, 0]));
  const multiplier = g.index === g.deck.length - 1 ? 2 : 1;
  if (g.type === 'hivemind') g.reveal = hive(g, card, r.roster.length === 2);
  if (g.type === 'ballpark') g.reveal = ballpark(g, card, multiplier);
  if (g.type === 'fib-finder') g.reveal = fibFinder(g, card, multiplier);
  for (const id of r.roster) g.points[id] += g.gains[id];
  part(g, 'reveal', now, g.type === 'fib-finder' ? 10000 : 8000);
  return false;
}
function submit(g, id, a) {
  requireRule(a.type === g.part, 'That part of the round has ended.', 409);
  requireRule(!Object.hasOwn(g.answers, id), 'Your answer is locked.', 409);
  let value = a.value;
  if (g.part === 'vote') {
    const option = Number.isInteger(value) && tableFor(g, id).options[value];
    requireRule(option && !option.authors.includes(id), 'Choose someone else’s answer.');
  } else if (g.type === 'ballpark') {
    requireRule(Number.isInteger(value) && value >= 0 && value <= 999999,
                'Enter a whole number from 0 to 999,999.');
  } else {
    value = clean(value, 40);
    requireRule(key(value), 'Enter a short answer.');
  }
  g.answers[id] = value;
}
function view(g, id) {
  const card = g.deck[g.index], revealed = g.part === 'reveal';
  const v = {
    question: card.question,
    rounds: g.deck.length,
    locked: Object.keys(g.answers).length,
    mine: g.answers[id] ?? null,
    score: g.points[id]
  };
  if (card.unit) v.unit = card.unit;
  const table = g.tables && tableFor(g, id);
  if (table) {
    v.table = g.tables.indexOf(table) + 1;
    if (table.options)
      v.choices = table.options.map(o => ({
                                      text: o.text,
                                      own: o.authors.includes(id),
                                      ...(revealed ? {authors: o.authors, votes: o.votes} : {})
                                    }));
  }
  if (revealed) Object.assign(v, g.reveal, {gain: g.gains[id]});
  return v;
}
function bot(g, id, i) {
  const card = g.deck[g.index], j = i + g.index;
  if (g.part === 'vote') {
    const options = tableFor(g, id).options;
    const picks = options.map((_, k) => k).filter(k => !options[k].authors.includes(id));
    const truth = options.findIndex(o => o.text === card.answer);
    return {type: 'vote', value: j % 3 ? picks[j % picks.length] : truth};
  }
  let value;
  if (g.type === 'hivemind') value = label(card.samples[j % 3 ? j % 2 : j % card.samples.length]);
  if (g.type === 'ballpark') {
    const offset = (j * 7) % 19 - 9;
    value =
        card.unit === 'year' ? card.answer + offset * 7 : Math.round(card.answer * (1 + offset / 20));
  }
  if (g.type === 'fib-finder') value = card.samples[tableFor(g, id).ids.indexOf(id)];
  return {type: 'answer', value};
}
module.exports = {
  has,
  rounds,
  deal,
  advance,
  submit,
  view,
  bot
};
