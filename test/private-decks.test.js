'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const {createApp} = require('../server');
const C = require('../lib/core'), R = require('../lib/room'), G = require('../lib/games');
const examples = require('../lib/party-decks');

function directory(t) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'game-decks-'));
  t.after(() => fs.rmSync(dataDir, {recursive: true, force: true}));
  return dataDir;
}

function start(room, type) {
  C.addPerson(room, 'Red');
  if (!room.practice) C.addPerson(room, 'Blue');
  R.launch(room, 1000);
  G.begin(room, type, 2000);
  return room.game.deck;
}

test('only the live game deals from its own private file and saved rounds survive reload', async t => {
  for (const [type, cards] of Object.entries(examples)) {
    const dataDir = directory(t);
    const deck = cards.map((card, i) => ({...card, question:'Local only ' + i}));
    fs.writeFileSync(path.join(dataDir, 'party-decks.json'), JSON.stringify({[type]:deck}));
    const app = createApp({dataDir, schedule:false});
    t.after(() => app.close());
    const {live} = app.rooms;
    assert.doesNotMatch(JSON.stringify(live), /Local only/);
    const dealt = start(live, type);
    assert.equal(dealt.length, type === 'fib-finder' ? 4 : 5);
    assert.ok(dealt.every(card => card.question.startsWith('Local only')));
    assert.doesNotMatch(JSON.stringify(R.snapshot(live, null, 'tv', false, 2001)), /Local only/);
    assert.doesNotMatch(JSON.stringify(start(app.rooms.rehearsal, type)), /Local only/);
    assert.doesNotMatch(JSON.stringify(start(C.fresh(), type)), /Local only/);
    const save = JSON.stringify(live);
    assert.equal(save.match(/Local only/g).length, dealt.length);
    fs.writeFileSync(path.join(dataDir, 'tournament.json'), save);
    const resumed = createApp({dataDir, schedule:false});
    t.after(() => resumed.close());
    assert.deepEqual(resumed.rooms.live.game.deck, dealt);
  }
});

test('a malformed private deck fails at startup without printing private contents', t => {
  const dataDir = directory(t);
  for (const data of ['{"private content"', '{"ballpark":[]}', '{"hivemind":[null]}']) {
    fs.writeFileSync(path.join(dataDir, 'party-decks.json'), data);
    assert.throws(() => createApp({dataDir, schedule:false}), {message:/^Invalid party-decks\.json/});
  }
});
