'use strict';
const {randomInt} = require('node:crypto');
const C = require('./core'), Sketch = require('./studio-sketch');
const {humans,claim} = require('./practice-seats');
const {games} = require('../public/studio-data');

function fresh(studio) {
  return {studio, people:{}, roster:[], scores:{}, phase:'lobby', round:0, tag:C.uid(), serial:0, end:0};
}
function phase(r, name, now, seconds = 0) {
  r.phase = name; r.tag = C.uid(); r.end = seconds ? now + seconds * 1000 : 0;
}
function newRound(r, now) {
  r.drawings = {}; r.ready = {}; r.gallery = [];
  r.ballots = {}; r.gains = {};
  phase(r, 'draw', now, 75);
  guestInputs(r);
}
function start(r, now) {
  C.requireRule(['lobby','done'].includes(r.phase), 'This game is already running.', 409);
  const players = humans(r);
  C.requireRule(players.length, 'Take a seat first.');
  r.people = Object.fromEntries(players.map(p => [p.id, p]));
  for (const name of ['Pip', 'Figgy']) {
    if (Object.keys(r.people).length >= 3) break;
    const id = 'guest-' + name;
    r.people[id] = {id, name:name + ' (studio guest)', icon:Object.keys(r.people).length, bot:true};
  }
  r.roster = Object.keys(r.people); r.round = 0;
  r.scores = Object.fromEntries(r.roster.map(id => [id, 0]));
  r.deck = C.shuffle(Sketch.prompts).slice(0, games[r.studio].rounds);
  newRound(r, now);
}
function eligibleVoters(r) {
  return r.roster.filter(id => r.gallery.some(entry => entry.artist !== id));
}
function guestInputs(r) {
  for (const id of r.roster) {
    const guest = r.people[id];
    if (!guest.bot) continue;
    if (r.phase === 'draw' && !r.ready[id]) {
      r.drawings[id] = Sketch.guestDrawing(r.deck[r.round][0], guest.icon % 2);
      r.ready[id] = true;
    } else if (r.phase === 'vote' && !r.ballots[id]) {
      const choices = r.gallery.filter(g => g.artist !== id);
      if (choices.length) r.ballots[id] = choices[randomInt(choices.length)].key;
    }
  }
}
function reveal(r, now) {
  const votes = Object.values(r.ballots);
  for (const entry of r.gallery) {
    entry.votes = votes.filter(key => key === entry.key).length;
    r.gains[entry.artist] = Sketch.points(entry.votes, votes.length, r.round === r.deck.length - 1);
  }
  for (const [id, points] of Object.entries(r.gains)) r.scores[id] += points;
  phase(r, 'reveal', now, 9);
}
function next(r, now) {
  if (r.round + 1 === r.deck.length) phase(r, 'done', now);
  else { r.round++; newRound(r, now); }
}
function tick(r, now) {
  if (!r.end) return false;
  const time = now >= r.end;
  if (r.phase === 'draw' && (time || r.roster.every(id => r.ready[id]))) {
    r.gallery = C.shuffle(r.roster.filter(id => r.drawings[id]?.length)).map(artist => ({artist, key:C.uid()}));
    phase(r, 'vote', now, 35); guestInputs(r);
    if (!eligibleVoters(r).length) reveal(r, now);
  } else if (r.phase === 'vote' && (time || eligibleVoters(r).every(id => r.ballots[id]))) {
    reveal(r, now);
  } else if (r.phase === 'reveal' && time) next(r, now);
  else return false;
  return true;
}
function action(r, p, a, now) {
  C.requireRule(p && !p.bot, 'Take a seat first.', 403);
  if (a.type === 'leave') {
    if (r.roster.includes(p.id)) {
      p.bot = true; delete p.token;
      if (r.end) guestInputs(r);
    } else delete r.people[p.id];
    if (!humans(r).length) Object.assign(r, fresh(r.studio), {serial:r.serial});
    return;
  }
  C.requireRule(a.tag === r.tag, 'This turn has ended. Use the current controls.', 409);
  if (a.type === 'start') return start(r, now);
  C.requireRule(r.end && now < r.end, 'This turn has closed.', 409);
  if (a.type === 'next' && r.phase === 'reveal') {
    C.requireRule(humans(r).length === 1, 'The next round starts after the reveal.');
    return next(r, now);
  }
  if ((a.type === 'draft' || a.type === 'draw') && r.phase === 'draw') {
    C.requireRule(!r.ready[p.id], 'Your drawing is already on the wall.', 409);
    Sketch.validate(a.strokes);
    if (a.type === 'draw') C.requireRule(a.strokes.length, 'Draw something before hanging it up.');
    r.drawings[p.id] = a.strokes;
    if (a.type === 'draft') return;
    r.ready[p.id] = true;
  } else if (a.type === 'vote' && r.phase === 'vote') {
    C.requireRule(r.gallery.some(entry => entry.key === a.choice && entry.artist !== p.id), 'Choose another artist’s drawing.');
    C.requireRule(!r.ballots[p.id], 'Your vote is in.', 409);
    r.ballots[p.id] = a.choice;
  } else throw new C.RuleError('Use the controls for this turn.', 409);
  tick(r, now);
}
function view(r, id, role, now, links) {
  const p = role === 'play' && r.people[id] && !r.people[id].bot ? r.people[id] : null;
  const roster = (r.phase === 'lobby' ? humans(r) : r.roster.map(id => r.people[id]))
    .map(({id,name,icon,bot}) => ({id,name,icon,bot}));
  const s = {studio:r.studio, room:'studio-' + r.studio, role, phase:r.phase, tag:r.tag, round:r.round,
    revision:r.serial, now, end:r.end, links, roster, humans:humans(r).length, me:p ? {id:p.id,name:p.name} : null};
  s.standings = C.rank(r.roster, id => [r.scores[id]]).map(row => ({id:row.id,score:row.key[0],place:row.place,points:row.points}));
  if (r.phase === 'lobby') return s;
  const revealed = r.phase === 'reveal' || r.phase === 'done';
  s.gains = revealed ? r.gains : {};
  s.prompt = r.deck[r.round][1];
  s.count = Object.keys(r.phase === 'draw' ? r.ready : r.ballots).length;
  s.expected = r.phase === 'draw' ? r.roster.length : eligibleVoters(r).length;
  s.gallery = r.gallery.map(({key,artist,votes}) => revealed ? {key,artist,votes} : {key});
  if (p) {
    if (r.phase === 'draw') { s.me.strokes = r.drawings[id] || []; s.me.ready = !!r.ready[id]; }
    s.me.own = r.gallery.find(entry => entry.artist === id)?.key;
    s.me.vote = r.ballots[id];
  }
  return s;
}
function drawing(r, key) {
  const entry = ['vote','reveal','done'].includes(r.phase) && r.gallery.find(g => g.key === key);
  C.requireRule(entry, 'This gallery card has closed.', 404);
  return Sketch.svg(r.drawings[entry.artist]);
}
module.exports = {games, fresh, claim, start, action, tick, view, drawing};
