'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const crypto = require('node:crypto'), Shift = require('../lib/reality-shift');

function game(count) {
  const room = Shift.fresh();
  const players = Array.from({length:count}, (_, i) => Shift.claim(room, 'Player ' + (i+1)));
  Shift.start(room, 1000);
  const send = (i, type, choice, tag = room.tag) =>
    Shift.action(room, players[i], {type, choice, tag}, room.start + 1);
  const view = (i, role = 'play') => Shift.view(room, players[i]?.id, role, room.start, []);
  return {room, players, send, view};
}

test('each door collapses on 10 of the 100 equally likely pairs, including one total collapse', t => {
  let rolls;
  t.mock.method(crypto, 'randomInt', bound => { assert.equal(bound, 10); return rolls.shift(); });
  let left = 0, right = 0, retries = 0;
  for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) {
    rolls = [a,b];
    const {send, view} = game(2);
    send(0, 'choose', 'left');
    send(1, 'choose', 'right');
    const {collapsed, retry} = view().result;
    assert.equal(rolls.length, 0);
    left += collapsed.left;
    right += collapsed.right;
    retries += retry;
  }
  assert.deepEqual([left,right,retries], [10,10,1]);
});

test('choices stay private and lock once, a door takes its whole group, and one survivor wins', t => {
  const rolls = [0,1,1,0];
  t.mock.method(crypto, 'randomInt', () => rolls.shift());
  const {room, players, send, view} = game(4);
  const firstTag = room.tag;
  assert.throws(() => send(0, 'choose', 'center'));
  send(0, 'choose', 'left');
  assert.throws(() => send(0, 'choose', 'right'));
  assert.equal(view(0).me.choice, 'left');
  assert.equal(view(1).count, 1);
  assert.equal(view(0, 'tv').me, null);
  for (const s of [view(1), view(0, 'tv')])
    assert.doesNotMatch(JSON.stringify(s), /left|right|token|collapsed|result/);
  send(1, 'choose', 'left');
  send(2, 'choose', 'right');
  send(3, 'choose', 'right');
  assert.deepEqual(view().result.out, players.slice(0,2).map(p => p.id));
  assert.equal(view().winner, null);
  assert.throws(() => send(0, 'restart'));
  assert.throws(() => send(2, 'next'));
  Shift.tick(room, room.end);
  assert.equal(view().level, 2);
  assert.throws(() => send(0, 'choose', 'left'));
  assert.throws(() => send(2, 'choose', 'left', firstTag));
  send(2, 'choose', 'left');
  send(3, 'choose', 'right');
  Shift.tick(room, room.end);
  assert.equal(view().phase, 'done');
  assert.equal(view().winner, players[2].id);
  assert.deepEqual(view().roster.map(p => p.out), [1,1,null,2]);
  send(0, 'start');
  assert.equal(view().winner, null);
  assert.equal(view().level, 1);
  assert.equal(view().count, 0);
  assert.ok(view().roster.every(p => p.out === null));
});

test('a wipeout replays the level and a safe pair keeps the game going past ten', t => {
  const rolls = [0,1,...Array(20).fill(1),0,0,0,1];
  t.mock.method(crypto, 'randomInt', bound => { assert.equal(bound, 10); return rolls.shift(); });
  const {room, players, send, view} = game(2);
  function play(other = 'right') {
    send(0, 'choose', 'left');
    send(1, 'choose', other);
    const {retry} = view().result;
    Shift.tick(room, room.end);
    return retry;
  }
  assert.equal(play('left'), true);
  assert.equal(view().level, 1);
  assert.equal(view().attempt, 2);
  for (let level = 1; level <= 10; level++) assert.equal(play(), false);
  assert.equal(view().level, 11);
  assert.equal(view().attempt, 1);
  assert.equal(play(), true);
  assert.equal(view().level, 11);
  assert.equal(play(), false);
  assert.equal(view().winner, players[1].id);
});

test('timeouts pick for missing phones and leaving never strands a run', t => {
  t.mock.method(crypto, 'randomInt', () => 1);
  const {room, send, view} = game(3);
  send(0, 'choose', 'left');
  assert.equal(Shift.tick(room, room.end - 1), false);
  assert.equal(Shift.tick(room, room.end), true);
  assert.equal(view().phase, 'reveal');
  assert.equal(view().count, 3);
  Shift.tick(room, room.end);
  send(0, 'choose', 'left');
  send(1, 'choose', 'right');
  send(2, 'leave');
  assert.equal(view().phase, 'reveal');
  assert.equal(view(2).me, null);
  send(1, 'leave');
  send(0, 'leave');
  assert.equal(view().phase, 'lobby');
  assert.equal(view().roster.length, 0);
});

test('solo has seven instant rivals, a skippable reveal and a fresh run after elimination', t => {
  const rolls = [1,1,0,1,1,1];
  t.mock.method(crypto, 'randomInt', bound => bound === 2 ? 1 : rolls.shift());
  const {room, send, view} = game(1);
  assert.equal(view().count, 7);
  assert.equal(view().roster.length, 8);
  assert.throws(() => send(0, 'restart'));
  send(0, 'choose', 'right');
  send(0, 'next');
  send(0, 'choose', 'left');
  assert.equal(view().roster[0].out, 2);
  Shift.tick(room, room.end);
  assert.equal(view().phase, 'reveal');
  assert.ok(room.end - room.start < 1000);
  send(0, 'restart');
  assert.equal(view().level, 1);
  assert.equal(view().roster[0].out, null);
  assert.equal(view().roster.length, 8);
});
