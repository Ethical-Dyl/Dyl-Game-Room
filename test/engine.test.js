'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), C = require('../lib/core'),
      R = require('../lib/room'), G = require('../lib/games'), P = require('../lib/playoffs');
function room(n = 20) {
  const r = C.fresh();
  for (let i = 0; i < n; i++) C.addPerson(r, 'Relative ' + (i + 1));
  R.launch(r, 1000);
  return r;
}
function game(r, type) {
  G.begin(r, type, 2000);
  R.tick(r, r.game.end);
  return r.game;
}
function move(r, i, action, t) {
  return R.action(r, r.people[r.roster[i]], {tag: r.game?.id + '-' + r.game?.seq, ...action}, false, t);
}
test('a waiting contributor does not take a seat and cannot expose another contributor’s drafts', () => {
  const r = C.fresh(), a = C.addPerson(r, 'Oak', false), b = C.addPerson(r, 'Ash', false);
  C.addQuestion(r, a, {question: 'Where did we meet?', answer: 'Maple Hall', wrong: []});
  assert.equal(C.active(r).length, 0);
  assert.equal(R.snapshot(r, a.id, 'play', false).ownQuestions.length, 1);
  assert.equal(R.snapshot(r, b.id, 'play', false).ownQuestions.length, 0);
  for (const role of ['host', 'tv'])
    assert.doesNotMatch(
        JSON.stringify(R.snapshot(r, a.id, role, true)), /Maple Hall|Where did we meet|token/);
  C.seatPlayer(r, a);
  assert.equal(C.active(r).length, 1);
  assert.throws(() => C.drawQuestions(r.questions), /21/);
});
test('balanced draws give every contributor one turn per pass, also in a partial pass', () => {
  const qs = [];
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 4; j++)
      qs.push({id: i + '-' + j, owner: 'p' + i, question: 'q', answer: 'a', wrong: []});
  for (let attempt = 0; attempt < 15; attempt++) {
    const deck = C.drawQuestions(qs);
    assert.equal(deck.length, 21);
    assert.equal(new Set(deck.slice(0, 12).map(q => q.id.split('-')[0])).size, 12);
    assert.equal(new Set(deck.slice(12).map(q => q.id.split('-')[0])).size, 9);
    assert.equal(new Set(deck.map(q => q.id)).size, 21);
  }
});
test('competition ranking awards 20/19/19/17 and scales for a smaller room', () => {
  const ids = Array.from({length: 20}, (_, i) => i);
  const k = i => [i === 2 ? 19 : 20 - i];
  assert.deepEqual(
      C.rank(ids, k).slice(0, 4).map(r => [r.place, r.points]), [[1, 20], [2, 19], [2, 19], [4, 17]]);
  assert.deepEqual(C.rank([1, 2, 3], id => [id]).map(v => v.points), [3, 2, 1]);
});
test('an older tournament resumes after a retired game without losing its players or points', () => {
  const r = room(3), [winner, other, third] = r.roster;
  assert.deepEqual(C.modeIds, ['trivia','stocking','hivemind','ballpark','fib-finder']);
  for (const id of ['guess','hippos','bingo','survey'])
    assert.throws(() => G.begin(r,id,1000), /not ready/);
  const rows = C.rank(r.roster, id => [id === winner ? 2 : id === other ? 1 : 0]);
  r.played = ['guess']; r.history = [{type:'guess', rows}];
  r.totals = Object.fromEntries(rows.map(row => [row.id, row.points]));
  r.phase = 'result';
  R.restoreSchedule(r,2000);
  assert.equal(r.phase,'choose');
  assert.equal(r.chooser,winner);
  r.phase = 'game'; r.game = {type:'bingo'};
  R.restoreSchedule(r,3000);
  assert.equal(r.phase,'choose');
  const tv = R.snapshot(r,null,'tv',false);
  assert.deepEqual(tv.played,[]); assert.deepEqual(tv.history,[]);
  assert.deepEqual(tv.totals,{[winner]:3,[other]:2,[third]:1});
  r.played.push(...C.modeIds); r.game = {type:'survey'}; r.phase = 'game';
  R.restoreSchedule(r,4000);
  assert.equal(r.phase,'final');
  assert.deepEqual(r.finalOrder,[winner,other,third]);
});
test('trivia counts the latest saved choice through the deadline while any player is still thinking', () => {
  const r = room(3);
  r.questions = C.fresh(true).questions;
  const g = game(r, 'trivia'), t = g.start, tag = G.view(r).tag;
  const q = g.deck[0], wrong = q.choices.find(v => v !== q.answer);
  assert.equal(g.end - t, 15000);
  assert.equal(G.view(r, r.roster[0]).correct, undefined);
  move(r, 0, {type: 'answer', value: wrong, version: 1}, t + 100);
  move(r, 0, {type: 'answer', value: q.answer, version: 3}, t + 14997);
  move(r, 0, {type: 'answer', value: wrong, version: 2}, t + 14998);
  move(r, 0, {type: 'answer', value: wrong, version: 3}, t + 14999);
  assert.equal(G.view(r, r.roster[0]).mine, q.answer);
  assert.equal(G.view(r, r.roster[1]).mine, null);
  assert.equal(G.view(r).locked, 1);
  assert.equal(R.tick(r, t + 14999), false);
  assert.throws(() => move(r, 0, {type: 'answer', value: wrong}, t + 15000), /closed/);
  R.tick(r, t + 15000);
  assert.equal(G.view(r).correct, q.answer);
  assert.deepEqual(Object.values(g.points), [1, 0, 0]);
  assert.equal(g.end - g.start, 5000);
  R.tick(r, t + 19999);
  assert.equal(g.index, 0);
  R.tick(r, t + 20000);
  assert.equal(g.index, 1);
  assert.equal(G.view(r).part, 'answer');
  assert.equal(G.view(r).locked, 0);
  assert.equal(G.view(r, r.roster[0]).mineVersion, 0);
  assert.throws(() => move(r, 0, {type: 'answer', tag, value: wrong}, t + 20001), /ended/);
});
test('the last distinct seated answer immediately starts the five-second reveal and freezes written answers', () => {
  const r = room(3);
  r.questions = C.fresh(true).questions.map(q => ({...q, answer: 'Café', wrong: []}));
  const spectator = C.addPerson(r, 'Question contributor', false);
  const g = game(r, 'trivia'), t = g.start, tag = G.view(r).tag;
  const write = (i, value, offset) => move(r, i, {type: 'answer', value, tag}, t + offset);
  write(0, 'Café', 100);
  write(0, 'Kitchen', 200);
  write(1, 'Library', 300);
  write(1, '  cafe  ', 400);
  assert.throws(() => write(2, ' ', 500), /Choose an answer/);
  assert.throws(() => R.action(r, spectator, {type: 'answer', value: 'cafe', tag}, false, t + 600), /seat/);
  assert.equal(G.view(r).locked, 2);
  assert.equal(g.part, 'answer');
  write(2, 'Café', 1000);
  assert.equal(g.part, 'reveal');
  assert.equal(g.start, t + 1000);
  assert.equal(g.end, t + 6000);
  assert.equal(G.view(r, r.roster[0]).mine, 'Kitchen');
  assert.deepEqual(Object.values(g.points), [0, 1, 1]);
  assert.throws(() => write(0, 'Café', 1001), /ended/);
  assert.equal(R.tick(r, t + 5999), false);
  R.tick(r, t + 6000);
  assert.equal(g.index, 1);
  assert.equal(g.end - g.start, 15000);
});
test('stockings trade places in five rounds, accept one private pick, then reveal the star', () => {
  const r = room(3), g = game(r, 'stocking');
  for (const n of [3,3,4,4,5]) {
    const study = G.view(r);
    assert.equal(study.count,n);
    assert.ok(study.star >= 0 && study.star < n);
    assert.equal(study.swaps,undefined);
    R.tick(r,g.end);
    const {swaps,star} = G.view(r);
    assert.equal(star,undefined);
    assert.throws(() => move(r,0,{type:'stocking',value:0},g.start+1));
    assert.equal(swaps.length,3+g.index);
    let target = study.star;
    for (const [a,b] of swaps) {
      assert.ok(a !== b && [a,b].every(i=>i>=0 && i<n));
      target = target === a ? b : target === b ? a : target;
    }
    R.tick(r,g.end);
    assert.equal(G.view(r).star,undefined);
    assert.equal(G.view(r).swaps,undefined);
    for (const value of [-1,n,0.5,'0']) assert.throws(()=>move(r,0,{type:'stocking',value},g.start+1));
    move(r,0,{type:'stocking',value:target},g.start+3);
    move(r,1,{type:'stocking',value:(target+1)%n},g.start+4);
    assert.throws(()=>move(r,0,{type:'stocking',value:0},g.start+5));
    assert.equal(G.view(r,r.roster[0]).mine,target);
    assert.equal(G.view(r).mine,null);
    R.tick(r,g.end);
    assert.equal(G.view(r).star,target);
    assert.equal(G.view(r).hits,1);
    assert.equal(g.points[r.roster[1]],0);
    R.tick(r,g.end);
  }
  assert.equal(r.phase,'result');
  assert.equal(r.history[0].rows[0].detail,'9 / 9 stars');
});
test('trivia reveals anonymous totals and personal streaks without disclosing guesses', () => {
  const r=C.fresh(true);
  R.launch(r,1000);
  const g=game(r,'trivia');
  for (let i=0;i<3;i++) {
    const q=g.deck[i];
    if (i<2) move(r,0,{type:'answer',value:q.answer},g.start+2);
    assert.equal(G.view(r).votes,undefined);
    assert.equal(G.view(r).hits,undefined);
    R.tick(r,g.end);
    const tv=G.view(r), me=G.view(r,r.roster[0]);
    assert.equal(tv.mine,null);
    assert.equal(tv.streak,undefined);
    assert.equal(tv.hits,i<2?1:0);
    assert.equal(me.streak,i<2?i+1:0);
    if(q.choices.length) assert.equal(tv.votes[q.choices.indexOf(q.answer)],tv.hits);
    R.tick(r,g.end);
  }
});
test('each group gets its own built-in final playoff for every tie size from 2 through 20', () => {
  for (let n = 2; n <= 20; n++) {
    const r = room(n);
    P.start(r, 'gift', [r.roster], 5000);
    const c = r.playoffs[0], expected = n === 2 ? 'silent' : n <= 4 ? 'estimate' : 'lineup';
    assert.equal(c.kind, expected);
    assert.equal(P.view(r, null, 5000)[0].order, undefined);
    if (expected === 'lineup') {
      const study = P.view(r, r.roster[0], c.start)[0], recall = P.view(r, r.roster[0], c.recall)[0];
      assert.equal(study.order.length, 6);
      assert.equal(recall.order, undefined);
      assert.equal(C.pairScore(c.order, c.order), 15);
      assert.equal(C.pairScore([...c.order].reverse(), c.order), 0);
    }
    if (expected === 'silent') assert.equal(P.view(r, r.roster[0], c.start)[0].end, undefined);
  }
});
test('a shared first earns full points and a private Silent Night chooses the next picker', () => {
  const r = room(4), g = game(r, 'stocking');
  g.points[r.roster[0]] = g.points[r.roster[1]] = 3;
  R.finishGame(r, 50000);
  R.afterResult(r, 51000);
  assert.equal(r.bracket.purpose, 'pick');
  const c = r.playoffs[0];
  assert.equal(c.kind, 'silent');
  assert.equal(r.totals[r.roster[0]], 4);
  assert.equal(r.totals[r.roster[1]], 4);
  for (let i = 0; i < 2; i++) P.action(r, r.roster[i], {tag: c.id, type: 'silentStart'}, c.start + 100);
  for (const [i, d] of [[0, 12300], [1, 12005]])
    P.action(r, r.roster[i], {tag: c.id, type: 'silentStop', value: d}, c.start + 100 + d);
  P.resolve(r, c.end);
  R.afterPlayoff(r, c.end + 7000);
  assert.equal(r.chooser, r.roster[1]);
  assert.throws(
      () => R.action(r, r.people[r.roster[0]], {type: 'pick', game: 'ballpark'}, false), /winner/);
});
test(
    'parallel final groups fill only their own slots; unanswered repeated ties always terminate', () => {
      const r = room(12);
      const groups = [[r.roster[0]], r.roster.slice(1, 3), r.roster.slice(3, 7), r.roster.slice(7)];
      P.start(r, 'gift', groups, 100);
      assert.deepEqual(r.playoffs.map(c => c.kind), ['silent', 'estimate', 'lineup']);
      P.resolve(r, 50000);
      R.afterPlayoff(r, 60000);
      assert.ok(r.playoffs.every(c => c.kind === 'silent'));
      P.resolve(r, 120000);
      R.afterPlayoff(r, 140000);
      assert.equal(r.phase, 'final');
      assert.equal(r.finalOrder[0], r.roster[0]);
      assert.equal(new Set(r.finalOrder).size, 12);
      assert.deepEqual(new Set(r.finalOrder.slice(3, 7)), new Set(groups[2]));
    });

test(
    'the last game still waits for the twenty-first private question and then opens automatically',
    () => {
      const r = room(3);
      r.played = C.modeIds.filter(id => id !== 'trivia');
      for (let i = 0; i < 20; i++)
        C.addQuestion(
            r, r.people[r.roster[i % 3]], {question: 'Where was picnic ' + i + '?', answer: 'Home'});
      R.choose(r, r.roster[2], 4000);
      assert.equal(r.phase, 'choose');
      assert.equal(R.tick(r, 150000), false);
      C.addQuestion(r, r.people[r.roster[0]], {question: 'Who made the biscuits?', answer: 'Mum'});
      assert.equal(R.tick(r, 150001), true);
      assert.equal(r.game.type, 'trivia');
      assert.equal(r.game.deck.length, 21);
    });
