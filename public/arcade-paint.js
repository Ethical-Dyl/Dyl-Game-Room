'use strict';
window.ArcadePaint = (() => {
  const W = ArcadeWorld, TAU = Math.PI * 2, ink = '#252234', gold = '#ffdd84';
  const colors = [
    '#edaa80', '#8bd9cc', '#bfacf8', '#eb8ca3', '#82c6f5', '#e4d37d', '#b2da8a', '#f0a6d7', '#a8c6dd',
    '#e29c72'
  ];
  function disc(c, x, y, r, fill, stroke, width = 1) {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke();
    }
  }
  function line(c, points, color, width = 1, close = false) {
    if (!points.length)
      return;
    c.beginPath();
    c.moveTo(points[0].x, points[0].y);
    for (const p of points.slice(1))
      c.lineTo(p.x, p.y);
    if (close)
      c.closePath();
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  function box(c, x, y, w, h, r, fill, stroke) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = 1;
      c.stroke();
    }
  }
  function star(c, x, y, r, fill = gold) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .47 : r;
      const xx = x + rr * Math.cos(a), yy = y + rr * Math.sin(a);
      if (i)
        c.lineTo(xx, yy);
      else
        c.moveTo(xx, yy);
    }
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }
  function eyes(c, x, y, gap = 3) {
    disc(c, x - gap, y, 1.2, ink);
    disc(c, x + gap, y, 1.2, ink);
  }
  function ghost(c, x, y, s, color, time) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.fillStyle = color;
    c.strokeStyle = '#302b39';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(-8, 7);
    c.bezierCurveTo(-10, -11, 7, -14, 9, -1);
    c.quadraticCurveTo(9, 3, 12, 6 + Math.sin(time) * 1.4);
    c.quadraticCurveTo(9, 10, 6, 6);
    c.quadraticCurveTo(3, 13, 0, 7);
    c.quadraticCurveTo(-3, 12, -5, 7);
    c.quadraticCurveTo(-8, 11, -8, 7);
    c.fill();
    c.stroke();
    eyes(c, 0, -2, 2.6);
    disc(c, 1, 2, 1.3, '#654555');
    c.restore();
  }
  function ring(c, x, y, r, color) {
    disc(c, x, y, r, null, color, 2);
  }
  function pointer(c, x, y) {
    c.beginPath();
    c.moveTo(x, y - 12);
    c.lineTo(x - 3, y - 17);
    c.lineTo(x + 3, y - 17);
    c.closePath();
    c.fillStyle = '#fff7cf';
    c.fill();
    c.strokeStyle = '#55412f';
    c.lineWidth = 1;
    c.stroke();
  }
  function captions(c, text, x, y, bg = '#2a2635', fg = '#fff4da') {
    c.font = 'bold 9px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const w = c.measureText(text).width + 9;
    x = W.clamp(x, w / 2 + 3, 297 - w / 2);
    y = W.clamp(y, 10, 290);
    box(c, x - w / 2, y - 7, w, 14, 5, bg);
    c.fillStyle = fg;
    c.fillText(text, x, y + .3);
  }
  function lantern(c, p, focus) {
    c.save();
    c.translate(p.x, p.y);
    const light = c.createRadialGradient(0, 0, 1, 0, 0, focus ? 18 : 10);
    light.addColorStop(0, focus ? '#ffe791d9' : '#ffdf8638');
    light.addColorStop(1, '#ffd26c00');
    c.fillStyle = light;
    c.fillRect(-19, -19, 38, 38);
    c.strokeStyle = '#e9c783';
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(0, -5, 3.1, Math.PI, TAU);
    c.stroke();
    box(c, -4.6, -5, 9.2, 11, 2, focus ? '#ffe78f' : colors[p.i % 10], '#352d2e');
    c.fillStyle = '#6c553c';
    c.fillRect(-4.2, -5, 8.4, 2);
    c.fillRect(-4.5, 4, 9, 2);
    c.fillStyle = '#fff9cb';
    c.fillRect(-1.3, -2, 2.6, 4.8);
    if (focus)
      pointer(c, 0, 0);
    c.restore();
  }
  function flatMaze(c, v, owner, door) {
    const {maze: m} = v, sz = W.tile, o = W.edge;
    function walls(color, width) {
      c.beginPath();
      m.open.forEach((bits, i) => {
        const x = o + i % W.grid * sz, y = o + Math.floor(i / W.grid) * sz;
        if (!(bits & 1)) {
          c.moveTo(x, y);
          c.lineTo(x + sz, y);
        }
        if (!(bits & 8)) {
          c.moveTo(x, y);
          c.lineTo(x, y + sz);
        }
        if (i % W.grid === 6) {
          c.moveTo(x + sz, y);
          c.lineTo(x + sz, y + sz);
        }
        if (i >= 42) {
          c.moveTo(x, y + sz);
          c.lineTo(x + sz, y + sz);
        }
      });
      c.strokeStyle = color;
      c.lineWidth = width;
      c.lineCap = 'round';
      c.stroke();
    }
    walls('#142d31', 5);
    walls('#b6ca9e', 2.6);
    box(c, door.x - 11, door.y - 14, 22, 27, [9, 9, 2, 2], owner?.keys === 3 ? '#eec16c' : '#674c43',
        '#f4d493');
    for (let j = -1; j <= 1; j++) {
      c.fillStyle = '#402e3c69';
      c.fillRect(door.x + j * 5, door.y - 6, 1, 16);
    }
    disc(c, door.x + 5, door.y + 2, 1.7, '#ffe6a1');
    m.keys.forEach((id, j) => {
      if (owner?.keys & (1 << j))
        return;
      const {x, y} = W.center(id);
      c.save();
      c.translate(x, y);
      c.rotate(-.6);
      ring(c, -3, 0, 3.7, gold);
      line(c, [{x: .5, y: 0}, {x: 9, y: 0}, {x: 9, y: 3}], gold, 2.5);
      c.restore();
    });
  }
  function manor(c, v) {
    const m = v.maze, owner = v.actors.find(p => p.i === v.focus), door = W.center(m.exit);
    const home = W.center(0), [a,b] = m.patrol.map(W.center), w = W.wisp(m, v.t);
    if (v.models) v.models.render(v, w, c.canvas.width);
    else flatMaze(c, v, owner, door);
    if (W.distance(owner, home) > 12) {
      ring(c, home.x, home.y, 11, '#a6bb97');
      star(c, home.x, home.y, 5, '#e4d8a7');
    }
    const open = w.state === 'clear', warning = w.state === 'returning';
    const inlay = open ? '#b6f4cc' : warning ? '#ffd27f' : '#ff8a9ecc';
    c.setLineDash([2, 4]);
    line(c, [a, b], inlay, 2);
    c.setLineDash([]);
    if (w.state === 'hunting') {
      ring(c, w.x, w.y, 11, '#ff849999');
      if (!v.models) ghost(c, w.x, w.y, .96, '#ffa4ce', v.reduced ? 0 : v.t * 3);
    } else {
      c.save();
      c.translate((a.x + b.x) / 2, (a.y + b.y) / 2);
      c.rotate(Math.atan2(b.y - a.y, b.x - a.x));
      for (const x of [-4, 4])
        line(c, [{x: x - 2, y: -4}, {x: x + 2, y: 0}, {x: x - 2, y: 4}], inlay, 2);
      c.restore();
      if (warning)
        ring(c, a.x, a.y, v.reduced ? 9 : 7 + 4 * w.untilReturn / .7, inlay);
      captions(c, open ? 'Passage open' : 'Ghost returning', 150, 290, open ? '#22534a' : '#69402d');
    }
    if (owner?.resetAt != null && v.t - owner.resetAt < 1.2)
      ring(c, home.x, home.y, v.reduced ? 13 : 7 + 9 * (v.t - owner.resetAt), gold);
    if (v.models && !owner.out) {
      ring(c, owner.x, owner.y, 10, '#ffeb8f');
      pointer(c, owner.x, owner.y);
    } else if (!v.models) for (const p of v.actors) {
      if (p.out)
        continue;
      c.globalAlpha = p.i === v.focus ? 1 : .48;
      lantern(c, p, p.i === v.focus);
    }
    c.globalAlpha = 1;
    if (owner?.out)
      captions(c, owner.place === 1 ? 'First out!' : U.ordinal(owner.place) + ' out', door.x, door.y - 20);
    if (v.drag && !v.tv)
      ring(c, v.drag.to.x, v.drag.to.y, 4.5, '#fff1b3');
  }
  function flatTable(c, v) {
    const table = v.pin;
    table.holes.forEach((h, i) => {
      const win = i === table.gold;
      disc(c, h.x, h.y, h.r + 5, '#291827', win ? '#ffcc68' : '#bb91ca', 2.6);
      disc(c, h.x, h.y, h.r + 1, '#1b2433', win ? '#eb992d' : '#5da7a2', 1.7);
      for (let j = 0; j < 4; j++) {
        const a = j * TAU / 4 + v.t * (v.reduced ? 0 : .7);
        disc(c, h.x + (h.r - 3) * Math.cos(a), h.y + (h.r - 3) * Math.sin(a), 1.5, win ? gold : '#b3f7de');
      }
      if (win)
        star(c, h.x, h.y, 5.3, gold);
      else
        disc(c, h.x, h.y, 3, '#ae97bb');
    });
    table.bumpers.forEach(b => {
      disc(c, b.x, b.y + 3, b.r + 3, '#321d35');
      disc(c, b.x, b.y, b.r + 1, '#a26679', '#ecc283', 1.8);
      disc(c, b.x, b.y, b.r - 3, '#6a3961', '#c898b5', 1);
      box(c, b.x - 4, b.y - 4, 8, 10, 2, '#ffdf9f');
      disc(c, b.x, b.y - 6, 3.2, '#ff9a59');
      disc(c, b.x, b.y - 7, 1.6, '#fff2a0');
    });
  }
  function seance(c, v) {
    const table = v.pin;
    if (v.models) v.models.render(v, null, c.canvas.width);
    else flatTable(c, v);
    table.holes.forEach((h,i) => captions(c, i === table.gold ? '+5' : '+3', h.x, h.y + 27,
        i === table.gold ? '#754008' : '#13353f'));
    for (let j = 0; j < 5; j++) {
      const x = 53 + j * 48;
      line(c, [{x: x - 10, y: 263}, {x: x + 10, y: 263}], '#d3abc0', 1.6);
    }
    for (const p of v.actors) {
      const local = p.i === v.focus;
      if (local && !p.flying && p.ready <= v.t) {
        const to = v.drag?.to || v.cursor;
        const aim = to ? W.shotVector(p, v.drag?.from, to) : v.tv && p.aim;
        const path = aim && W.shotGuide(table, p, aim.dx, aim.dy);
        if (path) {
          const speed = W.shotVelocity(aim.dx, aim.dy);
          const power = Math.hypot(speed.vx,speed.vy) / 370;
          box(c, 84, 273, 132, 7, 3.5, ink, '#f5d797');
          box(c, 85, 274, 130*power, 5, 2.5, power > .92 ? '#89ffe8' : gold);
          c.setLineDash([4, 4]);
          line(c, [p, path.bounce || path.end], '#ffe4a4', 1.8);
          if (path.bounce)
            line(c, [path.bounce, path.end], '#b5f4e6', 2.5);
          c.setLineDash([]);
          if (path.bounce)
            ring(c, path.bounce.x, path.bounce.y, 4, '#b5f4e6');
          disc(c, path.end.x, path.end.y, 2.5, path.bounce ? '#b5f4e6' : gold);
        }
      }
      if (p.flying && !local && !v.reduced)
        line(c, [{x:p.x-p.vx*.055,y:p.y-p.vy*.055},p], '#cdb3d383',3);
      if (!v.models) {
        disc(c, p.x, p.y + 2, 7, '#21192977');
        disc(c, p.x, p.y, local ? 7.4 : 6, local ? gold : colors[p.i % 5], ink, 1.3);
        if (local) star(c, p.x, p.y, 4.7, '#955637');
        else disc(c, p.x - 1, p.y - 1, 2, '#fff5da');
      }
      if (local) {
        ring(c, p.x, p.y, 9, p.ready > v.t ? '#bca59b' : '#ffeaa1');
        pointer(c, p.x, p.y);
      }
    }
  }
  function guestbook(c, v) {
    const hidden = v.s.arena.hidden[v.group] || [];
    const spirits = W.spirits(v.s.arena.seed, v.t, v.group).filter(g => g.kind === 'blot' || hidden[g.id] <= v.t);
    if (v.models) v.models.render(v, spirits, c.canvas.width);
    else for (const g of spirits) {
      if (g.kind === 'blot') {
        disc(c, g.x, g.y, 11, '#ff537e');
        c.beginPath();
        for (let k = 0; k < 22; k++) {
          const a = k * TAU / 22, r = (k % 2 ? 7 : 11) + 2 * Math.sin(k * 3 + g.id);
          const x = g.x + r * Math.cos(a), y = g.y + r * Math.sin(a);
          if (k)
            c.lineTo(x, y);
          else
            c.moveTo(x, y);
        }
        c.closePath();
        c.fillStyle = '#332b41';
        c.fill();
        disc(c, g.x + 13, g.y - 6, 1.6, ink);
        disc(c, g.x - 8, g.y + 13, 1, ink);
      } else {
        ghost(c, g.x, g.y, 1.05, g.kind === 'gold' ? '#f4c35e' : '#9bdfce', v.reduced ? 0 : v.t * 3 + g.id);
        if (g.kind === 'gold')
          star(c, g.x + 5, g.y - 11, 4, '#a57232');
      }
    }
    const pen = v.actors.find(p => p.i === v.focus);
    const path = v.drag?.path || (pen && !pen.closed ? pen.line : []);
    for (const p of v.actors) {
      if (!p.line?.length || p.i === v.focus && (v.drag || !p.closed))
        continue;
      c.globalAlpha = p.closed ? W.clamp(1 - (v.t - p.at) / .86, 0, .9) : .7;
      line(c, p.line, p.i === v.focus ? gold : '#b29bff', 2.2, p.closed);
    }
    c.globalAlpha = 1;
    if (!path.length)
      return;
    const start = path[0], tip = path.at(-1), shape = W.loopShape(path);
    line(c, path, '#ffcb5c44', 6);
    line(c, path, gold, 2.1);
    ring(c, start.x, start.y, 6, gold);
    disc(c, tip.x, tip.y, 2.6, '#fff3c0');
    if (!v.reduced) {
      for (let j=0;j<4;j++) {
        const a = v.t*3 + j*TAU/4;
        star(c,tip.x+8*Math.cos(a),tip.y+8*Math.sin(a),1.6,gold);
      }
    }
    if (shape === 'closed') {
      const caught = spirits.filter(g => W.inside(g, path));
      const spill = caught.some(g => g.kind === 'blot'), ready = caught.length > 0 && !spill;
      const color = spill ? '#ff6182' : ready ? '#65ffe3' : gold;
      line(c, path, color, 2.5);
      c.fillStyle = color+'33';
      c.fill('evenodd');
      c.setLineDash([2, 3]);
      line(c, [tip, start], color, 2);
      c.setLineDash([]);
      disc(c, start.x, start.y, 6, ink, color);
      if (spill) {
        for (const sign of [-1, 1])
          line(c, [{x: start.x - 2, y: start.y + 2 * sign}, {x: start.x + 2, y: start.y - 2 * sign}], '#ffedc9', 1.5);
      } else if (ready)
        line(c, [{x: start.x - 3, y: start.y}, {x: start.x - 1, y: start.y + 2},
                 {x: start.x + 3, y: start.y - 2}], '#ffedc9', 1.6);
      const cue = spill ? 'Inkblot inside' : !ready ? 'Empty loop' : v.tv ? 'Catch lined up' : 'Lift to catch';
      captions(c, cue, 150, 280, ink, color);
    } else if (shape === 'large' || shape === 'small' && path.length >= 8)
      captions(c, shape === 'large' ? 'Tighter loop' : 'A little wider', 150, 290, '#694757');
  }
  const scenes = {manor, seance, guestbook};
  function frame(c, v) {
    c.clearRect(0, 0, 300, 300);
    if (!v.reduced && v.trail?.length > 1) {
      const path=v.trail;
      c.save();
      c.shadowColor = v.pin ? '#d066ff' : '#ff9835';
      c.shadowBlur = 8;
      for (let i=1; i<path.length; i++) {
        const f=i/path.length;
        c.globalAlpha=f*.76;
        line(c,[path[i-1],path[i]], v.pin ? '#f2d3ff' : '#ffdb74', f*5);
        if (i%3 === 1) star(c,path[i].x+4*Math.sin(i),path[i].y-4,1.6,gold);
      }
      c.restore();
    }
    scenes[v.s.spooky](c, v);
    for (const fx of v.s.arena.effects) {
      const age = Math.max(0, v.t - fx.t);
      if (Math.floor(fx.i / SpookyGames[v.s.spooky].group) !== v.group || age > 1.17)
        continue;
      if (!v.tv && fx.i !== v.focus)
        continue;
      if (v.tv && v.s.spooky === 'guestbook' && age > .85)
        continue;
      if (!v.reduced && age < .55) {
        const color = fx.kind === 'miss' ? '#ff6f85' : gold;
        const f=age/.55;
        c.globalAlpha=.6*(1-f);
        ring(c,fx.x,fx.y,6+32*(1-(1-f)**3),color);
        c.globalAlpha = 1 - f;
        for (let j = 0; j < 12; j++) {
          const a = j * TAU / 12, r = 7 + age*(j%2 ? 29 : 44);
          star(c, fx.x + r*Math.cos(a), fx.y + r*Math.sin(a) + 18*age*age, 2.5, color);
        }
      }
      c.globalAlpha = W.clamp((1.15 - age) * 2.4, 0, 1);
      captions(
          c, fx.label, fx.x, fx.y - 13 - (v.reduced ? 0 : age * 13),
          fx.kind === 'miss' ? '#753b50' : '#20524b');
    }
    c.globalAlpha = 1;
    if (v.cursor && !v.drag && !v.tv) {
      ring(c, v.cursor.x, v.cursor.y, 8, '#fff3bd');
      ring(c, v.cursor.x, v.cursor.y, 9.4, '#594253');
    }
  }
  return {frame};
})();
