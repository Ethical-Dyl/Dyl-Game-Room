'use strict';
const {W, twenty, bot, tenth, point, gain, requireRule} = require('./field');
const rules = require('../../public/spooky-data').manor;
function make(r) {
  const maze = W.maze(r.seed), home = W.center(0);
  return {
    maze,
    first: [null, null],
    order: [],
    champion: null,
    players: twenty(i => ({...home, target: home, keys: 0, out: false, resetAt: null, route: [],
                           floors: r.round === 0 ? 0 : r.board.players[i].floors}))
  };
}
function move(r, i, a) {
  requireRule(a.type === 'steer', 'Drag to move your lantern.');
  const p = r.board.players[i], target = point(a);
  if (a.resetAt === undefined || a.resetAt === p.resetAt)
    p.target = target;
}
function botSteer(r, i, p) {
  const maze = r.board.maze;
  const to = maze.keys.find((_, k) => !(p.keys & (1 << k))) ?? maze.exit;
  if (p.route.length && W.distance(p, p.route[0]) < 2)
    p.route.shift();
  if (!p.route.length || p.goal !== to) {
    p.goal = to;
    p.route = W.path(maze, W.cell(p.x, p.y), to).map(W.center);
    if (p.route.length > 1 && W.distance(p, p.route[0]) < 2)
      p.route.shift();
  }
  p.target = p.route[0] || W.center(to);
}
// Fraction of this movement when the lantern first reaches the circular doorway.
function doorCrossing(x, y, p, door) {
  const dx = p.x - x, dy = p.y - y, rx = x - door.x, ry = y - door.y;
  const outside = rx * rx + ry * ry - 12 * 12;
  if (outside <= 0)
    return 0;
  const toward = -(rx * dx + ry * dy);
  if (toward <= 0)
    return null;
  const discriminant = toward * toward - (dx * dx + dy * dy) * outside;
  if (discriminant < 0)
    return null;
  const fraction = outside / (toward + Math.sqrt(discriminant));
  return fraction <= 1 ? fraction : null;
}
function step(r, dt) {
  const b = r.board, m = b.maze, spirit = W.wisp(m, r.elapsed);
  const door = W.center(m.exit), arrivals = [];
  b.players.forEach((p, i) => {
    if (p.out)
      return;
    const ai = bot(r, i);
    if (ai) {
      if (r.elapsed < .8 + (i * 7 % 17) * .24)
        return;
      botSteer(r, i, p);
      // Wait outside the patrol until there is time to walk through both cells.
      if (!m.patrol.includes(W.cell(p.x, p.y)) && m.patrol.includes(W.cell(p.target.x, p.target.y)) &&
          (spirit.state === 'hunting' || spirit.untilReturn < 2.2))
        return;
    }
    const x = p.x, y = p.y, dx = p.target.x - x, dy = p.target.y - y, d = Math.hypot(dx, dy);
    const stride = dt * (ai ? 58 + (i * 9) % 22 : 105);
    if (d > .01) {
      const step = Math.min(1, stride / d);
      if (W.canWalk(m, p.x + dx * step, p.y))
        p.x += dx * step;
      if (W.canWalk(m, p.x, p.y + dy * step))
        p.y += dy * step;
    }
    if (spirit.state === 'hunting' && W.distance(p, spirit) <= 11) {
      const lost = (p.keys & 1 ? 2 : 0) + (p.keys & 2 ? 2 : 0);
      gain(r, i, -lost, p.x, p.y, lost ? 'Back to start · −' + lost : 'Back to start');
      const home = W.center(0);
      Object.assign(p, {...home, target: home, keys: 0, resetAt: r.elapsed, route: [], goal: null});
      return;
    }
    m.keys.forEach((key, k) => {
      if (!(p.keys & (1 << k)) && W.distance(p, W.center(key)) < 11) {
        p.keys |= 1 << k;
        gain(r, i, 2, p.x, p.y, 'Key +2');
      }
    });
    if (p.keys === 3) {
      const at = doorCrossing(x, y, p, door);
      if (at !== null)
        arrivals.push({i, at: at * Math.min(1, d / stride)});
    }
  });
  // Both rooms use the same clock. Draw only when the crossing instants are identical.
  arrivals.sort((a, b) => a.at - b.at || W.noise(r.seed, a.i) - W.noise(r.seed, b.i));
  for (const {i} of arrivals) {
    const p = b.players[i], place = b.order.push(i);
    p.out = true;
    p.floors++;
    const prize = place === 1 ? 8 : place <= 3 ? 6 : place <= 6 ? 5 : 4;
    gain(r, i, prize, p.x, p.y, place === 1 ? 'First out! +8' : 'Escape +' + prize);
    if (p.floors === rules.rounds && b.champion === null) {
      b.champion = i;
      gain(r, i, rules.crownPoints, p.x, p.y, 'Manor crown +' + rules.crownPoints);
    }
  }
  for (let match = 0; match < 2; match++) {
    if (b.first[match] !== null)
      continue;
    const crews = [2 * match, 2 * match + 1].filter(
        team => b.players.slice(team * 5, team * 5 + 5).filter(p => p.out).length >= 3);
    if (!crews.length)
      continue;
    b.first[match] = crews;
    for (const team of crews)
      for (let j = team * 5; j < team * 5 + 5; j++)
        gain(r, j, 1, door.x, door.y, 'Crew +1');
  }
}
function takeover(r, i) {
  const p = r.board.players[i];
  p.target = {x: p.x, y: p.y};
  p.route = [];
}
function view(r, seats) {
  return {
    actors: seats.map(i => {
      const p = r.board.players[i];
      return {i, x: tenth(p.x), y: tenth(p.y), keys: p.keys, out: p.out, resetAt: p.resetAt,
              place: r.board.order.indexOf(i) + 1};
    })
  };
}
module.exports = {
  make,
  move,
  step,
  takeover,
  view,
  complete : r => r.board.players.every(p => p.out)
};
