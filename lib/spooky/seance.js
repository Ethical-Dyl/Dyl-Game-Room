'use strict';
const {W, twenty, bot, tenth, requireRule, gain} = require('./field');
const cradle = i => ({x: 53 + 48 * (i % 5), y: 252});
function make(r) {
  return {
    table: W.pinTable(r.seed),
    players: twenty(i => ({...cradle(i), vx: 0, vy: 0, aim: null, flying: false, ready: 0, start: 0, hit: 0, shots: 0}))
  };
}
function home(r, i, p) {
  Object.assign(p, cradle(i), {vx: 0, vy: 0, flying: false, ready: r.elapsed + .38});
}
function launch(r, p, dx, dy) {
  Object.assign(p, {
    ...W.shotVelocity(dx, dy),
    aim: null,
    flying: true,
    start: r.elapsed,
    hit: 0,
    shots: p.shots + 1
  });
}
function move(r, i, a) {
  const p = r.board.players[i];
  const valid = Number.isFinite(a.dx) && Number.isFinite(a.dy) && Math.abs(a.dx) <= 300 && Math.abs(a.dy) <= 300;
  const longEnough = valid && Math.hypot(a.dx, a.dy) >= 8;
  requireRule(valid && (a.type === 'aim' || a.type === 'launch' && longEnough),
              'Swipe farther to launch the puck.');
  if (p.flying || r.elapsed < p.ready)
    return;
  if (a.type === 'aim')
    p.aim = longEnough ? {dx: a.dx, dy: a.dy} : null;
  else
    launch(r, p, a.dx, a.dy);
}
function integrate(r, i, p, dt) {
  const table = r.board.table;
  const {bank, hole} = W.pinStep(table, p, dt);
  if (bank >= 0 && !(p.hit & (1 << bank))) {
    p.hit |= 1 << bank;
    gain(r, i, 1, p.x, p.y, 'Bank +1');
  }
  if (hole >= 0) {
    const n = hole === table.gold ? 5 : 3;
    gain(r, i, n, p.x, p.y, 'Portal +' + n);
    home(r, i, p);
  } else if (r.elapsed - p.start > W.shotLife || Math.hypot(p.vx, p.vy) < 32)
    home(r, i, p);
}
function collide(a, b) {
  if (!a.flying || !b.flying)
    return;
  const x = b.x - a.x, y = b.y - a.y, d = Math.hypot(x, y);
  if (d >= 12 || d === 0)
    return;
  const nx = x / d, ny = y / d, over = (12 - d) / 2;
  a.x -= nx * over;
  a.y -= ny * over;
  b.x += nx * over;
  b.y += ny * over;
  const speed = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (speed > 0) {
    a.vx -= speed * nx;
    a.vy -= speed * ny;
    b.vx += speed * nx;
    b.vy += speed * ny;
  }
}
function step(r, dt) {
  const b = r.board;
  b.players.forEach((p, i) => {
    if (!p.flying && bot(r, i) && r.elapsed >= p.ready + .9 + W.noise(r.seed, i + p.shots * 71) * 1.65) {
      const target = b.table.holes[(i + p.shots) % 3], drift = 70 * (W.noise(r.seed, i * 59 + p.shots) - .5);
      launch(r, p, (target.x - p.x) * .55 + drift, (target.y - p.y) * .55);
    }
  });
  for (let sub = 0; sub < 3; sub++) {
    b.players.forEach((p, i) => {
      if (p.flying)
        integrate(r, i, p, dt / 3);
    });
    b.players.forEach((p, i) => {
      for (let j = i + 1; j < (Math.floor(i / 5) + 1) * 5; j++)
        collide(p, b.players[j]);
    });
  }
}
function view(r, seats) {
  return {
    actors: seats.map(i => {
      const p = r.board.players[i];
      return {i, x: tenth(p.x), y: tenth(p.y), vx: tenth(p.vx), vy: tenth(p.vy),
              flying: p.flying, ready: p.ready, shots: p.shots, aim: p.aim};
    })
  };
}
module.exports = {
  make,
  move,
  step,
  view
};
