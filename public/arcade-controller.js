'use strict';
window.ArcadeController = (() => {
  const W = ArcadeWorld, sounds = {manor: 587, seance: 784, guestbook: 494};
  let audio = null, soundOn = false;
  function tone(hz, delay = 0) {
    if (!soundOn || !audio || audio.state !== 'running')
      return;
    const t = audio.currentTime + delay, o = audio.createOscillator(), g = audio.createGain();
    o.type = hz < 300 ? 'triangle' : 'sine';
    o.frequency.setValueAtTime(hz, t);
    o.frequency.exponentialRampToValueAtTime(hz * (hz < 300 ? .5 : 1.012), t + .15);
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(.07, t + .015);
    g.gain.exponentialRampToValueAtTime(.0001, t + .29);
    o.connect(g);
    g.connect(audio.destination);
    o.start(t);
    o.stop(t + .31);
  }
  function mount(root, initial, send) {
    const canvas = root.querySelector('.arc-field'), ctx = canvas.getContext('2d');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)'), tv = initial.role === 'tv',
          id = initial.spooky;
    const game = SpookyGames[id], mine = initial.me?.icon, playable = mine !== undefined && !tv;
    const maze = id === 'manor' ? W.maze(initial.arena.seed) : null,
          pin = id === 'seance' ? W.pinTable(initial.arena.seed) : null;
    const keys = new Set(), trail = [];
    let s = initial, previous = null, received = performance.now(),
        focus = mine ?? initial.roster.find(p => !p.bot)?.icon ?? 0;
    let manual = false, switched = received, drag = null, pointerId = null, cursor = null, lastSent = -500,
        frame = 0, lastFrame = 0, aimTimer = 0;
    let lastEffect = initial.arena.effects.at(-1)?.n ?? 0, feedbackUntil = 0, stopped = false;
    let models = null;
    // The 2D board stays playable while the local WebGL module loads, and on older phones.
    if (window.WebGL2RenderingContext) {
      import('./arcade-models.js').then(({cabinet}) => {
        if (stopped) return;
        const layer = document.createElement('canvas');
        const gl = layer.getContext('webgl2', {alpha:true, antialias:true});
        if (!gl) return;
        models = cabinet(layer, gl, id);
        layer.className = 'cabinet-models';
        layer.setAttribute('aria-hidden','true');
        layer.addEventListener('webglcontextlost', () => {
          if (!stopped) {
            models.dispose();
            models = null;
            layer.remove();
          }
        }, {once:true});
        canvas.before(layer);
      }).catch(error => console.warn('Using the 2D arcade board.', error));
    }
    const hint = root.querySelector('.field-hint'), status = root.querySelector('.field-status'),
          sound = root.querySelector('[data-sound]');
    const camera = root.querySelector('.field-camera'), score = root.querySelector('.field-score');
    function tell(text) {
      hint.textContent = text;
      feedbackUntil = performance.now() + 1500;
    }
    function text(node, value) {
      if (node && node.textContent !== value)
        node.textContent = value;
    }
    function updateInfo() {
      const person = s.roster[focus], row = s.standings.find(row => row.id === person.id);
      text(score, U.ordinal(row.place) + ' · ' + row.score + ' ' + (row.score === 1 ? game.metric.slice(0,-1) : game.metric));
      const group = Math.floor(focus / game.group) + 1, actor = s.arena.actors.find(p => p.i === focus);
      let label = '';
      if (id === 'manor') {
        const count = (actor.keys & 1 ? 1 : 0) + (actor.keys & 2 ? 1 : 0);
        const back = actor.resetAt !== null && s.arena.time - actor.resetAt < 1.3;
        label = (back ? 'Back at entrance' : 'Match ' + group) + ' · ' + (actor.out ? U.ordinal(actor.place) + ' out of 20' : count + '/2 keys');
      }
      if (id === 'seance')
        label = 'Table ' + group + ' · ' +
            (actor.flying ? 'Puck in play' : actor.ready > s.arena.time ? 'Puck returning' : 'Ready to shoot');
      if (id === 'guestbook')
        label = (tv ? 'Duel ' + group + ' · ' + person.name + ' ' + row.score : 'You ' + row.score) + ' vs ' + s.roster[focus ^ 1].name +
            ' ' + s.standings.find(row => row.id === s.roster[focus ^ 1].id).score;
      text(status, label);
      if (performance.now() >= feedbackUntil) {
        const leader = s.manorChampion || s.firstEscape;
        if (leader && (tv || actor.out)) {
          const name = s.roster.find(p => p.id === leader).name;
          text(hint, s.manorChampion ? name + ' won the manor crown' : name + ' escaped first');
        } else
          text(hint, tv ? 'Watching ' + person.name : game.control);
      }
      if (sound) {
        sound.setAttribute('aria-pressed', String(soundOn));
        sound.textContent = soundOn ? 'Sound on' : 'Sound off';
      }
    }
    function update(next) {
      previous = s.arena;
      s = next;
      received = performance.now();
      const caught = id === 'manor' &&
          previous.actors.find(p => p.i === focus).resetAt !== s.arena.actors.find(p => p.i === focus).resetAt;
      if (caught && playable) {
        cancel();
        keys.clear();
        cursor = null;
      }
      if (tv && !manual && received - switched > 9000) {
        const humanBoards =
            [...new Set(s.roster.filter(p => !p.bot).map(p => Math.floor(p.icon / game.group)))];
        if (humanBoards.length) {
          const idx = (humanBoards.indexOf(Math.floor(focus / game.group)) + 1) % humanBoards.length;
          focus = s.roster.find(p => !p.bot && Math.floor(p.icon / game.group) === humanBoards[idx]).icon;
        }
        switched = received;
      }
      for (const f of s.arena.effects)
        if (f.n > lastEffect) {
          lastEffect = f.n;
          if (f.i === focus) {
            if (f.kind === 'miss') tone(210);
            else {
              tone(sounds[id]);
              tone(sounds[id]*1.5, .065);
              if (/\+[4-9]|crown/.test(f.label)) tone(sounds[id]*2, .13);
            }
            if (!tv)
              tell(f.label);
          }
        }
      updateInfo();
      // Some TV receivers throttle animation frames while mirroring a tab.
      // Keep a current still from the server in that case.
      if (caught || received - lastFrame > (document.hidden ? (tv ? 250 : 900) : 200))
        renderFrame(received);
    }
    function resize() {
      const rect = canvas.getBoundingClientRect(), scale = Math.min(2, window.devicePixelRatio || 1);
      const size = Math.max(1, Math.round(rect.width * scale));
      if (canvas.width !== size || canvas.height !== size) {
        canvas.width = size;
        canvas.height = size;
        renderFrame(performance.now());
      }
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    function point(ev) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: Math.round(W.clamp((ev.clientX - rect.left) * 300 / rect.width, 0, 300)),
        y: Math.round(W.clamp((ev.clientY - rect.top) * 300 / rect.height, 0, 300))
      };
    }
    function thin(points) {
      if (points.length <= 60)
        return points.slice();
      return Array.from({length: 60}, (_, i) => points[Math.round(i * (points.length - 1) / 59)]);
    }
    function aim(p, force = false) {
      const wait = 85 - (performance.now() - lastSent);
      clearTimeout(aimTimer);
      if (!force && wait > 0) {
        // Send the final sample if a player holds a shot or a closed loop still.
        if (id === 'seance' || id === 'guestbook')
          aimTimer = setTimeout(() => aim(p, true), wait);
        return;
      }
      lastSent = performance.now();
      if (id === 'manor')
        send({type: 'steer', x: p.x, y: p.y, resetAt: s.arena.actors.find(a => a.i === focus).resetAt});
      if (id === 'seance') {
        const puck = s.arena.actors.find(a => a.i === focus);
        if (!puck.flying && puck.ready <= s.arena.time)
          send({type: 'aim', ...W.shotVector(puck, drag?.from, p)});
      }
      if (id === 'guestbook' && drag?.path.length >= 2)
        send({type: 'trace', path: thin(drag.path)});
    }
    function down(ev) {
      if (!playable || pointerId !== null || ev.button > 0)
        return;
      ev.preventDefault();
      canvas.focus({preventScroll: true});
      cursor = null;
      const p = point(ev);
      pointerId = ev.pointerId;
      drag = {from: p, to: p, path: [p]};
      try {
        canvas.setPointerCapture(ev.pointerId);
      } catch {
      }
      aim(p, true);
    }
    function moved(ev) {
      if (!drag || ev.pointerId !== pointerId)
        return;
      const p = point(ev);
      drag.to = p;
      if (id === 'guestbook' && W.distance(drag.path.at(-1), p) >= 2) {
        drag.path.push(p);
        if (drag.path.length >= 180)
          drag.path = thin(drag.path);
      }
      aim(p);
    }
    function up(ev) {
      if (!drag || ev.pointerId !== pointerId)
        return;
      const p = point(ev), a = drag.from;
      if (id === 'seance') {
        const dx = p.x - a.x, dy = p.y - a.y;
        if (Math.hypot(dx, dy) >= 8)
          send({type: 'launch', dx, dy});
        else {
          send({type: 'aim', dx: 0, dy: 0});
          tell('Make a longer flick.');
        }
      } else if (id === 'guestbook') {
        if (W.distance(drag.path.at(-1), p) > 1)
          drag.path.push(p);
        if (drag.path.length >= 2)
          send({type: 'loop', path: thin(drag.path)});
        else
          tell('Trace around a ghost, then lift.');
      } else
        aim(p, true);
      cancel();
    }
    function cancel() {
      clearTimeout(aimTimer);
      pointerId = null;
      drag = null;
    }
    function abandon() {
      if ((drag || cursor) && id === 'seance')
        send({type: 'aim', dx: 0, dy: 0});
      cancel();
      cursor = null;
    }
    function keydown(ev) {
      if (!playable || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Enter'].includes(ev.key))
        return;
      ev.preventDefault();
      if (ev.repeat && !keys.has(ev.key))
        return;
      if (!cursor) {
        const actor = s.arena.actors.find(a => a.i === focus);
        cursor = id === 'seance' ? {x: 150, y: 52} : {x: actor?.x ?? 150, y: actor?.y ?? 150};
      }
      keys.add(ev.key);
      if (ev.repeat || ![' ', 'Enter'].includes(ev.key))
        return;
      if (id === 'seance') {
        const p = s.arena.actors.find(a => a.i === focus);
        send({type: 'launch', ...W.shotVector(p, null, cursor)});
      }
      if (id === 'guestbook') {
        const path = Array.from({length: 17}, (_, j) => ({
                                                x: W.clamp(cursor.x + 20 * Math.cos(j * Math.PI / 8), 0, 300),
                                                y: W.clamp(cursor.y + 20 * Math.sin(j * Math.PI / 8), 0, 300)
                                              }));
        send({type: 'loop', path});
      }
    }
    function keyboard(dt) {
      if (!cursor || !keys.size)
        return;
      const dx = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft')),
            dy = Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp'));
      if (!dx && !dy)
        return;
      if (id === 'manor') {
        const p = s.arena.actors.find(a => a.i === focus);
        cursor = {x: W.clamp(p.x + 22 * dx, 0, 300), y: W.clamp(p.y + 22 * dy, 0, 300)};
      } else
        cursor = {x: W.clamp(cursor.x + dx * 180 * dt, 0, 300), y: W.clamp(cursor.y + dy * 180 * dt, 0, 300)};
      aim(cursor);
    }
    if (playable) {
      if (matchMedia('(pointer:fine)').matches) canvas.focus({preventScroll:true});
      canvas.addEventListener('pointerdown', down);
      canvas.addEventListener('pointermove', moved);
      canvas.addEventListener('pointerup', up);
      canvas.addEventListener('pointercancel', abandon);
      canvas.addEventListener('lostpointercapture', abandon);
      canvas.addEventListener('keydown', keydown);
      canvas.addEventListener('keyup', e => keys.delete(e.key));
      canvas.addEventListener('blur', () => {
        abandon();
        keys.clear();
      });
    }
    if (camera)
      camera.onclick = e => {
        const b = e.target.closest('[data-camera]');
        if (!b)
          return;
        const count = 20 / game.group,
              n = (Math.floor(focus / game.group) + Number(b.dataset.camera) + count) % count;
        focus = s.roster.find(p => !p.bot && Math.floor(p.icon / game.group) === n)?.icon ?? n * game.group;
        manual = true;
        cursor = null;
        updateInfo();
      };
    if (sound)
      sound.onclick = async () => {
        try {
          const A = window.AudioContext || window.webkitAudioContext;
          if (!A)
            return;
          soundOn = !soundOn;
          if (soundOn) {
            audio ??= new A();
            await audio.resume();
            tone(sounds[id]);
          }
        } catch {
          soundOn = false;
        }
        updateInfo();
      };
    function renderFrame(now) {
      const dt = W.clamp((now - lastFrame) / 1000, 0, .05);
      lastFrame = now;
      if (!document.hidden)
        keyboard(dt);
      const lag = Math.max(0, (now - received) / 1000), f = Math.min(1, lag / .105),
            group = Math.floor(focus / game.group);
      const actors = s.arena.actors.filter(a => Math.floor(a.i / game.group) === group)
                         .map(a => {
                           const old = previous?.actors.find(p => p.i === a.i);
                           if (!old || f >= 1 || a.flying !== old.flying || a.resetAt !== old.resetAt ||
                               a.x === undefined)
                             return a;
                           return {
                             ...a,
                             x: old.x + (a.x - old.x) * f,
                             y: a.y === undefined ? undefined : old.y + (a.y - old.y) * f
                           };
                         })
                         .sort((a, b) => Number(a.i === focus) - Number(b.i === focus));
      // Follow the actual interpolated path, including banks. Never bridge a reset or TV cut.
      if (id !== 'guestbook' && !reduced.matches) {
        const actor = actors.at(-1), last = trail.at(-1);
        if (actor.out || actor.flying === false || last && (last.i !== focus || W.distance(actor,last) > 42))
          trail.length = 0;
        while (trail.length && now - trail[0].time > 240) trail.shift();
        if (!last || W.distance(actor,last) > 2)
          trail.push({x:actor.x, y:actor.y, time:now, i:focus});
      }
      ctx.setTransform(canvas.width / 300, 0, 0, canvas.height / 300, 0, 0);
      ArcadePaint.frame(ctx, {
        models,
        s,
        focus,
        group,
        t: s.arena.time + Math.min(.16, lag),
        actors,
        trail,
        maze,
        pin,
        drag: drag && id === 'guestbook' ? {...drag, path: thin(drag.path)} : drag,
        cursor,
        tv,
        reduced: reduced.matches
      });
    }
    function draw(now) {
      if (stopped)
        return;
      if (!document.hidden)
        renderFrame(now);
      frame = requestAnimationFrame(draw);
    }
    updateInfo();
    renderFrame(performance.now());
    frame = requestAnimationFrame(draw);
    return {
      update,
      stop() {
        stopped = true;
        cancel();
        cancelAnimationFrame(frame);
        observer.disconnect();
        models?.dispose();
      }
    };
  }
  return {mount};
})();
