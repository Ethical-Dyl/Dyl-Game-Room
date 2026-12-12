'use strict';
const {W, twenty, bot, point, gain, effect, requireRule} = require('./field');
function make() {
  return {
    pages: Array.from({length: 10}, () => Array(5).fill(0)),
    pens: twenty(
        i => ({line: [], at: -5, closed: false, next: 1.5 + i % 2 * 1.4 + (i * 8 % 7) * .16, strokes: 0}))
  };
}
function stroke(r, i, points, close) {
  const pen = r.board.pens[i], duel = Math.floor(i / 2), page = r.board.pages[duel], at = r.elapsed;
  if (close && pen.closed && at - pen.at < .32)
    return;
  if (!close && pen.closed && at - pen.at < .1)
    return;
  Object.assign(pen, {line: points, at, closed: close});
  if (!close)
    return;
  pen.strokes++;
  const end = points.at(-1), shape = W.loopShape(points);
  if (shape !== 'closed') {
    const label = shape === 'open' ? 'Close the loop' : shape === 'small' ? 'A little wider' : 'Tighter loop';
    effect(r, i, end.x, end.y, label, 'miss');
    return;
  }
  const enclosed = W.spirits(r.seed, at, duel).filter(g => W.inside(g, points));
  if (enclosed.some(g => g.kind === 'blot')) {
    effect(r, i, end.x, end.y, 'Ink spill!', 'miss');
    return;
  }
  const ghosts = enclosed.filter(g => page[g.id] <= at);
  if (!ghosts.length) {
    effect(r, i, end.x, end.y, 'Slipped away', 'miss');
    return;
  }
  for (const g of ghosts)
    page[g.id] = at + 2.2;
  const n = ghosts.reduce((sum, g) => sum + (g.kind === 'gold' ? 4 : 2), ghosts.length > 1 ? 2 : 0);
  gain(r, i, n, ghosts[0].x, ghosts[0].y, (ghosts.length > 1 ? 'Double! +' : 'Caught +') + n);
}
function move(r, i, a) {
  requireRule(
      (a.type === 'trace' || a.type === 'loop') && Array.isArray(a.path) && a.path.length >= 2 &&
          a.path.length <= 64,
      'Draw a loop on the page.');
  stroke(r, i, a.path.map(point), a.type === 'loop');
}
function step(r) {
  const b = r.board;
  b.pens.forEach((p, i) => {
    if (!bot(r, i) || r.elapsed < p.next)
      return;
    const k = Math.floor(i / 2), all = W.spirits(r.seed, r.elapsed, k);
    const targets = all.filter(g => g.kind !== 'blot' && b.pages[k][g.id] <= r.elapsed);
    const g = targets[Math.floor(W.noise(r.seed, i * 41 + p.strokes) * targets.length)];
    if (!g) {
      p.next = r.elapsed + .5;
      return;
    }
    const offset = (W.noise(r.seed + 10, i + p.strokes * 13) - .5) * 44;
    const pts = Array.from(
        {length: 17},
        (_, j) =>
            ({x: g.x + offset + 18 * Math.cos(j * Math.PI / 8), y: g.y + 18 * Math.sin(j * Math.PI / 8)}));
    stroke(r, i, pts, true);
    p.next = r.elapsed + 3 + W.noise(r.seed, i + p.strokes * 77) * 2.6;
  });
}
function view(r, seats) {
  const pages = [...new Set(seats.map(i => Math.floor(i / 2)))];
  return {
    hidden: Object.fromEntries(pages.map(k => [k, r.board.pages[k]])),
    actors: seats.map(i => {
      const p = r.board.pens[i];
      return {i, line: r.elapsed - p.at < (p.closed ? .85 : 1.2) ? p.line : [], closed: p.closed, at: p.at};
    })
  };
}
module.exports = {
  make,
  move,
  step,
  view
};
