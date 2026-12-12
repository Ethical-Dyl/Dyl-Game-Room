'use strict';
const ArcadeWorld = (() => {
  const size = 300, clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function noise(seed, n) {
    let h = Math.imul((seed ^ Math.imul(n + 1, 0x45d9f3b)) >>> 0, 0x7feb352d);
    h = Math.imul(h ^ h >>> 16, 0x846ca68b);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
  const grid = 7, tile = 38, edge = (size - grid * tile) / 2;
  const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const cell = (x, y) => clamp(Math.floor((y - edge) / tile), 0, grid - 1) * grid +
      clamp(Math.floor((x - edge) / tile), 0, grid - 1);
  const center = i => ({x: edge + (i % grid + .5) * tile, y: edge + (Math.floor(i / grid) + .5) * tile});
  function neighbor(i, d) {
    const x = i % grid + directions[d][0], y = Math.floor(i / grid) + directions[d][1];
    return x < 0 || x >= grid || y < 0 || y >= grid ? -1 : y * grid + x;
  }
  function path(maze, from, to) {
    const queue = [from], parent = new Map([[from, -1]]);
    for (let k = 0; k < queue.length && !parent.has(to); k++) {
      const i = queue[k];
      for (let d = 0; d < 4; d++) {
        const j = neighbor(i, d);
        if ((maze.open[i] & (1 << d)) && !parent.has(j)) {
          parent.set(j, i);
          queue.push(j);
        }
      }
    }
    const walk = [];
    for (let i = to; parent.has(i); i = parent.get(i))
      walk.push(i);
    return walk.reverse();
  }
  function maze(seed) {
    const open = Array(grid * grid).fill(0), stack = [0], seen = new Set(stack);
    let n = 0;
    while (stack.length) {
      const i = stack[stack.length - 1];
      const available = [0, 1, 2, 3].filter(d => neighbor(i, d) >= 0 && !seen.has(neighbor(i, d)));
      if (!available.length) {
        stack.pop();
        continue;
      }
      const d = available[Math.floor(noise(seed, n++) * available.length)], j = neighbor(i, d);
      open[i] |= 1 << d;
      open[j] |= 1 << ((d + 2) % 4);
      seen.add(j);
      stack.push(j);
    }
    for (let k = 0; k < 3; k++) {
      const i = Math.floor(noise(seed, n++) * open.length), d = Math.floor(noise(seed, n++) * 4),
            j = neighbor(i, d);
      if (j >= 0) {
        open[i] |= 1 << d;
        open[j] |= 1 << ((d + 2) % 4);
      }
    }
    const route = path({open}, 0, grid * grid - 1);
    const at = f => route[Math.floor((route.length - 1) * f)];
    const patrol = Math.floor((route.length - 1) * .5);
    return {open, keys: [at(.30), at(.70)], exit: route.at(-1), patrol: route.slice(patrol, patrol + 2)};
  }
  function canWalk(maze, x, y) {
    const r = 4.5;
    if (x < edge + r || y < edge + r || x > size - edge - r || y > size - edge - r)
      return false;
    const i = cell(x, y), left = edge + (i % grid) * tile, top = edge + Math.floor(i / grid) * tile,
          open = maze.open[i];
    if ((y - top < r && !(open & 1)) || (left + tile - x < r && !(open & 2)) ||
        (top + tile - y < r && !(open & 4)) || (x - left < r && !(open & 8)))
      return false;
    // Keep the lantern clear of the corner post where four corridor edges meet.
    return !(Math.min(x - left, left + tile - x) < r && Math.min(y - top, top + tile - y) < r);
  }
  function wisp(maze, t) {
    const [a, b] = maze.patrol.map(center), beat = t % 7;
    const hunting = beat < 4, f = hunting ? (1 - Math.cos(beat * Math.PI / 2)) / 2 : 0;
    return {x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f,
            state: hunting ? 'hunting' : beat < 6.3 ? 'clear' : 'returning', untilReturn: 7 - beat};
  }
  function pinTable(seed) {
    const shift = (noise(seed, 1) - .5) * 20;
    return {
      bumpers:
          [{x: 73 + shift, y: 120, r: 14}, {x: 223 - shift, y: 110, r: 14}, {x: 146, y: 165 + shift, r: 16}],
      holes: [{x: 53, y: 53, r: 15}, {x: 149, y: 49, r: 17}, {x: 247, y: 53, r: 15}],
      gold: Math.floor(noise(seed, 3) * 3)
    };
  }
  const shotLife = 3.1;
  function shotVector(puck, from, to) {
    if (from)
      return {dx: to.x - from.x, dy: to.y - from.y};
    return {dx: (to.x - puck.x) * .65, dy: (to.y - puck.y) * .65};
  }
  function shotVelocity(dx, dy) {
    const length = Math.hypot(dx, dy), speed = clamp(length * 3.3, 155, 370);
    return {vx: dx / length * speed, vy: dy / length * speed};
  }
  // The aiming guide and the server advance a shot through the same fixed board geometry.
  function pinStep(table, p, dt) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const damping = Math.exp(-.27 * dt);
    p.vx *= damping;
    p.vy *= damping;
    let rail = false, bank = -1;
    for (const [pos, vel] of [['x', 'vx'], ['y', 'vy']]) {
      if (p[pos] < 15 || p[pos] > 285) {
        p[pos] = clamp(p[pos], 15, 285);
        p[vel] *= -.86;
        rail = true;
      }
    }
    table.bumpers.forEach((bumper, k) => {
      const dx = p.x - bumper.x, dy = p.y - bumper.y, d = Math.hypot(dx, dy);
      if (d >= bumper.r + 6)
        return;
      const nx = d ? dx / d : 0, ny = d ? dy / d : -1, along = p.vx * nx + p.vy * ny;
      p.x = bumper.x + nx * (bumper.r + 6);
      p.y = bumper.y + ny * (bumper.r + 6);
      if (along < 0) {
        p.vx -= 1.94 * along * nx;
        p.vy -= 1.94 * along * ny;
        bank = k;
      }
    });
    return {rail, bank, hole: table.holes.findIndex(h => distance(p, h) < h.r)};
  }
  function shotGuide(table, start, dx, dy) {
    if (Math.hypot(dx, dy) < 8)
      return null;
    const puck = {x: start.x, y: start.y, ...shotVelocity(dx, dy)};
    let bounce = null, limit = Math.round(shotLife * 60);
    for (let n = 0; n < limit; n++) {
      const hit = pinStep(table, puck, 1 / 60);
      if (hit.hole !== -1)
        break;
      if (hit.rail || hit.bank !== -1) {
        if (bounce)
          break;
        bounce = {x: puck.x, y: puck.y};
        limit = Math.min(limit, n + 14);
      }
    }
    return {bounce, end: {x: puck.x, y: puck.y}};
  }
  function spirits(seed, t, duel) {
    const anchors = [[65, 84], [130, 112], [222, 77], [84, 213], [222, 202], [149, 52], [153, 213]];
    return anchors.map(([x, y], i) => {
      const a = noise(seed + duel * 701, i * 2) * Math.PI * 2,
            b = noise(seed + duel * 701, i * 2 + 1) * Math.PI * 2;
      return {
        id: i,
        x: x + 25 * Math.sin(t * .52 + a),
        y: y + 27 * Math.cos(t * .43 + b),
        kind: i >= 5 ? 'blot' :
            i === 2  ? 'gold' :
                       'ghost'
      };
    });
  }
  function inside(p, points) {
    let hit = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const a = points[i], b = points[j];
      if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x)
        hit = !hit;
    }
    return hit;
  }
  function area(points) {
    let sum = 0;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++)
      sum += points[j].x * points[i].y - points[i].x * points[j].y;
    return Math.abs(sum) / 2;
  }
  function loopShape(points) {
    if (points.length < 5 || distance(points[0], points.at(-1)) > 26)
      return 'open';
    const size = area(points);
    if (size < 150)
      return 'small';
    if (size > 11800)
      return 'large';
    return 'closed';
  }
  return {
    size,
    clamp,
    distance,
    noise,
    grid,
    tile,
    edge,
    cell,
    center,
    neighbor,
    path,
    maze,
    canWalk,
    wisp,
    pinTable,
    shotLife,
    shotVector,
    shotVelocity,
    pinStep,
    shotGuide,
    spirits,
    inside,
    loopShape
  };
})();
if (typeof module !== 'undefined' && module.exports)
  module.exports = ArcadeWorld;
else
  window.ArcadeWorld = ArcadeWorld;
