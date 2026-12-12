'use strict';
const W = require('../../public/arcade-world');
const {requireRule} = require('../core');
const twenty = make => Array.from({length: 20}, (_, i) => make(i));
const bot = (r, i) => r.people[r.roster[i]].bot;
const tenth = n => Math.round(n * 10) / 10;
const coord = v => Number.isFinite(v) && v >= 0 && v <= W.size;
function point(p) {
  requireRule(p && coord(p.x) && coord(p.y), 'Touch inside the playing field.');
  return {x: p.x, y: p.y};
}
function effect(r, i, x, y, label, kind = 'good') {
  r.effects.push({n: ++r.effectSeq, i, x: tenth(x), y: tenth(y), t: r.elapsed, label, kind});
  if (r.effects.length > 60)
    r.effects.shift();
}
function gain(r, i, points, x, y, label) {
  r.scores[i] = Math.max(0, r.scores[i] + points);
  effect(r, i, x, y, label, points > 0 ? 'good' : 'miss');
}
module.exports = {
  W,
  requireRule,
  twenty,
  bot,
  tenth,
  point,
  effect,
  gain
};
