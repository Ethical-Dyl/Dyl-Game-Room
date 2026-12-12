'use strict';
const crypto = require('node:crypto'), C = require('./core');
const {humans,claim} = require('./practice-seats');

function fresh() {
  return {reality:'reality-shift', people:{}, roster:[], phase:'lobby', serial:0, tag:C.uid(), start:0, end:0,
    level:1, attempt:1, choices:{}, out:{}, result:null, winner:null};
}
const alive = r => r.roster.filter(id => !r.out[id]);
const pick = () => crypto.randomInt(2) ? 'right' : 'left';
function phase(r, name, now, duration) {
  r.phase = name; r.tag = C.uid(); r.start = now; r.end = duration ? now + duration : 0;
}
function openDoors(r, now) {
  r.choices = {}; r.result = null;
  const active = alive(r);
  if (active.every(id => r.people[id].bot)) return reveal(r, now, active);
  for (const id of active) if (r.people[id].bot) r.choices[id] = pick();
  phase(r, 'choose', now, r.level > 10 ? 7000 : 12000);
}
function start(r, now) {
  const players = humans(r);
  C.requireRule(players.length, 'Take a seat first.');
  C.requireRule(['lobby','done'].includes(r.phase) || (players.length === 1 && r.out[players[0].id]),
    'This run is already underway.', 409);
  if (players.length === 1) {
    for (const name of C.D.botNames) {
      if (C.normal(name) !== C.normal(players[0].name)) players.push({id:'bot-' + name, name, bot:true});
      if (players.length === 8) break;
    }
  }
  players.forEach((p, i) => { p.icon = i; });
  r.people = Object.fromEntries(players.map(p => [p.id, p]));
  r.roster = Object.keys(r.people);
  r.level = 1; r.attempt = 1; r.out = {}; r.winner = null;
  openDoors(r, now);
}
function reveal(r, now, active) {
  for (const id of active) r.choices[id] ??= pick();
  // Roll once per door. If everyone would be lost, replay with the same survivors.
  const collapsed = {left:crypto.randomInt(10) === 0, right:crypto.randomInt(10) === 0};
  const fallen = active.filter(id => collapsed[r.choices[id]]);
  const retry = fallen.length === active.length;
  const out = retry ? [] : fallen;
  for (const id of out) r.out[id] = r.level;
  r.result = {choices:r.choices, collapsed, out, retry};
  const survivors = alive(r);
  if (survivors.length === 1) r.winner = survivors[0];
  const botsOnly = active.every(id => r.people[id].bot);
  phase(r, 'reveal', now, botsOnly ? 650 : r.level > 10 ? 2500 : 3800);
}
function next(r, now) {
  if (r.winner) return phase(r, 'done', now, 0);
  if (r.result.retry) r.attempt++;
  else { r.level++; r.attempt = 1; }
  openDoors(r, now);
}
function tick(r, now) {
  if (!r.end) return false;
  if (r.phase === 'choose') {
    const active = alive(r);
    if (now < r.end && active.some(id => !r.choices[id])) return false;
    reveal(r, now, active);
  } else if (now >= r.end) next(r, now);
  else return false;
  return true;
}
function action(r, p, a, now) {
  C.requireRule(p && !p.bot, 'Take a seat first.', 403);
  if (a.type === 'leave') {
    if (r.roster.includes(p.id)) {
      p.bot = true; delete p.token;
      if (r.phase === 'choose' && !r.out[p.id]) r.choices[p.id] ??= pick();
    } else delete r.people[p.id];
    if (!humans(r).length) Object.assign(r, fresh(), {serial:r.serial});
    else tick(r, now);
    return;
  }
  C.requireRule(a.tag === r.tag, 'That choice has closed. Use the current doors.', 409);
  if (a.type === 'start') {
    C.requireRule(!r.end, 'This run is already underway.', 409);
    return start(r, now);
  }
  C.requireRule(r.end && now < r.end, 'The doors have closed.', 409);
  if (a.type === 'restart') return start(r, now);
  if (a.type === 'next' && r.phase === 'reveal') {
    C.requireRule(humans(r).length === 1, 'Wait for the next level.', 409);
    return next(r, now);
  }
  C.requireRule(a.type === 'choose' && r.phase === 'choose' && !r.out[p.id], 'Watch for the next run.', 409);
  C.requireRule(!r.choices[p.id], 'Your door is locked in.', 409);
  C.requireRule(['left','right'].includes(a.choice), 'Choose the left or right door.');
  r.choices[p.id] = a.choice;
  tick(r, now);
}
function view(r, id, role, now, links) {
  const p = role === 'play' && r.people[id] && !r.people[id].bot ? r.people[id] : null;
  const players = humans(r);
  const roster = (r.phase === 'lobby' ? players : r.roster.map(id => r.people[id]))
    .map(({id,name,icon,bot}) => ({id,name,icon,bot,out:r.out[id] ?? null}));
  const s = {reality:r.reality, room:r.reality, role, phase:r.phase, tag:r.tag, revision:r.serial, now,
    start:r.start, end:r.end, links, roster, humans:players.length, level:r.level, attempt:r.attempt,
    count:Object.keys(r.choices).length, winner:r.winner, me:p ? {id, name:p.name, choice:r.choices[id] ?? null} : null};
  if (r.result) s.result = r.result;
  return s;
}
module.exports = {fresh, claim, start, action, tick, view};
