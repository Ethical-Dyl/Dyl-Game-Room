'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const C = require('../lib/core'), R = require('../lib/room'), G = require('../lib/games');
const decks = require('../lib/party-decks');

function start(type, n, card) {
  const r = C.fresh();
  for (let i = 0; i < n; i++) C.addPerson(r, 'Player ' + i);
  R.launch(r, 1000);
  G.begin(r, type, 2000);
  if (card) r.game.deck[0] = card;
  R.tick(r, r.game.end);
  return r;
}
function send(r, i, value, type = 'answer') {
  const g = r.game;
  R.action(r, r.people[r.roster[i]], {type, tag: G.view(r).tag, value}, false, g.start + 1);
}
const phone = (r, i) => G.view(r, r.roster[i]);

test('Hivemind keeps answers private and awards the share of other players matched', () => {
  const r = start('hivemind', 5, {question: 'A drink?', samples: ['Hot chocolate|cocoa', 'Tea']});
  const tag = G.view(r).tag;
  assert.throws(() => send(r, 0, '  ! '), C.RuleError);
  send(r, 0, 'the Cocoa!');
  assert.equal(phone(r, 0).mine, 'the Cocoa!');
  for (const role of ['host', 'tv', 'play'])
    assert.doesNotMatch(JSON.stringify(R.snapshot(r, r.roster[1], role, true)), /Cocoa|Hot chocolate/);
  assert.throws(() => send(r, 0, 'new answer'), C.RuleError);
  for (const [i, value] of ['HOT Chocolate', 'hot choclate', 'Tea', 'Coffee'].entries())
    send(r, i + 1, value);
  assert.equal(r.game.part, 'reveal');
  assert.deepEqual(G.view(r).clusters.map(c => c.ids.length), [3, 1, 1]);
  assert.equal(phone(r, 0).gain, 500);
  assert.equal(phone(r, 3).gain, 0);
  R.tick(r, r.game.end);
  assert.throws(
      () => R.action(r, r.people[r.roster[0]], {type: 'answer', tag, value: 'old'}, false, r.game.start),
      C.RuleError);
  assert.equal(G.view(r).clusters, undefined);
  assert.equal(phone(r, 0).mine, null);
  assert.equal(phone(r, 0).score, 500);
});

test('a house answer lets two people compete in Hivemind without taking a seat', () => {
  const r = start('hivemind', 2, {question: 'A pie?', samples: ['Apple', 'Cherry']});
  send(r, 0, 'apple');
  send(r, 1, 'other');
  assert.equal(phone(r, 0).gain, 500);
  assert.equal(phone(r, 1).gain, 0);
  assert.equal(G.view(r).clusters[0].house, true);
  assert.equal(G.score(r).length, 2);
});

test('Ballpark scores distance, every tied closest, zero and double points on the final number', () => {
  const r = start('ballpark', 4, {question: 'Count?', answer: 100, unit: 'lights'});
  for (const bad of [null, '', '123', -1, 0.2, 1000000])
    assert.throws(() => send(r, 0, bad), C.RuleError);
  send(r, 0, 0);
  assert.equal(phone(r, 0).mine, 0);
  assert.equal(phone(r, 1).mine, null);
  assert.equal(G.view(r).answer, undefined);
  send(r, 1, 90);
  send(r, 2, 110);
  send(r, 3, 150);
  assert.equal(G.view(r).answer, 100);
  assert.deepEqual(r.roster.map((_, i) => phone(r, i).gain), [0, 1150, 1150, 500]);
  assert.equal(G.view(r).marks.filter(m => m.closest).length, 2);
  r.game.index = r.game.deck.length - 2;
  R.tick(r, r.game.end);
  for (let i = 0; i < 4; i++) send(r, i, r.game.deck.at(-1).answer);
  assert.equal(phone(r, 2).gain, 2500);
  R.tick(r, r.game.end);
  assert.deepEqual(r.history[0].rows.map(row => row.points), [4, 4, 2, 1]);
});

test(
    'Fib Finder hides the truth and authors, merges duplicates, rejects self votes and restores ballots',
    () => {
      const r = start('fib-finder', 5,
                      {question: 'Name a color', answer: 'blue', samples: ['white', 'pink', 'black']});
      send(r, 0, 'Red');
      assert.doesNotMatch(JSON.stringify(phone(r, 1)), /Red|blue|white/);
      send(r, 1, 'the RED!');
      send(r, 2, 'blue');
      send(r, 3, 'green');
      send(r, 4, 'gold');
      assert.equal(r.game.part, 'vote');
      assert.equal(G.view(r).choices, undefined);
      assert.equal(phone(r, 3).answer, undefined);
      const choices = phone(r, 0).choices;
      assert.equal(choices.length, 4);
      assert.ok(choices.every(c => c.authors === undefined));
      const red = choices.findIndex(c => c.own), truth = choices.findIndex(c => c.text === 'blue');
      assert.throws(() => send(r, 0, red, 'vote'), C.RuleError);
      assert.throws(() => send(r, 1, red, 'vote'), C.RuleError);
      assert.throws(() => send(r, 2, choices.length, 'vote'), C.RuleError);
      assert.throws(() => send(r, 2, 'late bluff'), C.RuleError);
      send(r, 0, truth, 'vote');
      const saved = JSON.parse(JSON.stringify(r));
      assert.deepEqual(phone(saved, 0), phone(r, 0));
      assert.throws(() => send(saved, 0, truth, 'vote'), C.RuleError);
      send(saved, 1, truth, 'vote');
      send(saved, 2, red, 'vote');
      send(saved, 3, red, 'vote');
      send(saved, 4, truth, 'vote');
      assert.equal(G.view(saved).answer, 'blue');
      assert.equal(G.view(saved).found, 3);
      assert.deepEqual(saved.roster.map((_, i) => phone(saved, i).gain), [1500, 1500, 0, 0, 1000]);
      assert.equal(phone(saved, 2).choices[red].votes, 2);
    });

test('Fib Finder tables balance 2–20 seats and a timeout always leaves a playable ballot', () => {
  for (let n = 2; n <= 20; n++) {
    const r = start('fib-finder', n);
    const groups = r.game.tables.map(t => t.ids);
    assert.equal(groups.length, Math.ceil(n / 5));
    assert.deepEqual(new Set(groups.flat()), new Set(r.roster));
    assert.ok(groups.every(ids => ids.length >= 2 && ids.length <= 5));
    send(r, 0, 'Private invention');
    R.tick(r, r.game.end);
    for (let i = 0; i < n; i++) {
      const p = phone(r, i);
      assert.ok(p.choices.filter(c => !c.own).length >= 2);
      assert.equal(p.choices.some(c => c.text === 'Private invention'), p.table === phone(r, 0).table);
    }
    R.tick(r, r.game.end);
    assert.ok(Object.values(r.game.points).every(n => n === 0));
    R.tick(r, r.game.end);
    assert.equal(G.view(r).part, 'answer');
    assert.equal(phone(r, 0).choices, undefined);
  }
});

test('Fib Finder doubles both ways to score in the last round', () => {
  const r = start('fib-finder', 2);
  for (let i = 0; i < 4; i++) {
    send(r, 0, 'Lemon');
    send(r, 1, 'Lime');
    send(r, 0, phone(r, 0).choices.findIndex(c => c.text === r.game.deck[i].answer), 'vote');
    send(r, 1, phone(r, 1).choices.findIndex(c => c.text === 'Lemon'), 'vote');
    assert.equal(phone(r, 0).gain, i === 3 ? 3000 : 1500);
    assert.equal(phone(r, 1).gain, 0);
    R.tick(r, r.game.end);
  }
  assert.deepEqual(r.history[0].rows.map(row => row.points), [2, 1]);
});

function renderer(r) {
  const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
  const page = vm.createContext({});
  page.window = page;
  for (const file of ['data', 'ui', 'party-views', 'game-views'])
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../public', file + '.js'), 'utf8'), page);
  return role => page.GiftViews.game(R.snapshot(r, r.roster[0], role, false), {});
}
test('a Hivemind answer field survives other locks and its recap counts the secret house match', () => {
  const r = start('hivemind', 2, {question: 'A drink?', samples: ['Hot chocolate|cocoa', 'Coffee']});
  const render = renderer(r), entry = render('play');
  send(r, 1, 'Coffee');
  assert.equal(render('play'), entry);
  assert.doesNotMatch(render('tv'), /Coffee|Hot chocolate|name="guess"/);
  send(r, 0, 'cocoa');
  assert.match(render('play'), /1 match for “cocoa”/);
  assert.match(render('play'), /\+500/);
  assert.match(render('tv'), /Includes the house/);
  assert.doesNotMatch(render('tv'), /Your answer/);
});
test('Ballpark shows a locked zero and plots every guess, both closest players and only my marker', () => {
  const r = start('ballpark', 3, {question: 'How far?', unit: 'feet', answer: 100});
  const render = renderer(r);
  send(r, 0, 0);
  assert.match(render('play'), /Estimate locked<\/small><strong>0 feet/);
  assert.doesNotMatch(render('tv'), /Actual answer|guess-pin/);
  send(r, 1, 110);
  send(r, 2, 90);
  assert.match(render('play'), /0 feet · 100 too low/);
  assert.equal((render('play').match(/guess-pin [^"]*personal/g)||[]).length, 1);
  const tv = render('tv');
  assert.equal((tv.match(/guess-pin/g)||[]).length, 3);
  assert.equal((tv.match(/guess-pin closest/g)||[]).length, 2);
  assert.doesNotMatch(tv, /personal|NaN|Infinity/);
});
test('the TV and phone reveal typed answers as text and never render an unlocked ballot on TV', () => {
  const r = start('fib-finder', 2), render = renderer(r);
  send(r, 0, '<b>Ribbons</b>');
  send(r, 1, 'Gold');
  assert.doesNotMatch(render('tv'), /Ribbons|data-act="vote"/);
  assert.match(render('play'), /&lt;b&gt;Ribbons&lt;\/b&gt;/);
  send(r, 1, phone(r, 1).choices.findIndex(c => c.text.includes('Ribbons')), 'vote');
  R.tick(r, r.game.end);
  assert.match(render('play'), /Your bluff got 1 vote/);
  assert.doesNotMatch(render('tv'), /Your bluff/);
  for (const role of ['tv', 'play']) {
    assert.doesNotMatch(render(role), /<b>Ribbons<\/b>/);
    assert.match(render(role), /&lt;b&gt;Ribbons&lt;\/b&gt;/);
  }
});

test('each party game has separate practice prompts, scoring bots and a finite unattended finish',
     () => {
       for (const type of Object.keys(decks)) {
         const live = start(type, 20);
         const r = C.fresh(true), p = C.addPerson(r, 'You');
         R.action(r, p, {type: 'reviewGame', game: type}, true, 1000);
         const questions = r.game.deck.map(c => c.question);
         assert.ok(!live.game.deck.some(c => questions.includes(c.question)));
         assert.equal(new Set(questions).size, questions.length);
         for (let i = 0; i < 20 && r.game; i++) {
           R.tick(r, r.game.end);
           if (r.game) R.bots(r, r.game.start + 10000);
         }
         assert.equal(r.phase, 'result');
         assert.ok(r.history[0].rows.some(row => row.place > 1), type);
       }
     });
