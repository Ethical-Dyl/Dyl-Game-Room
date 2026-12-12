'use strict';
(() => {
  const {fetch, EventSource} = window.GameDemo || window;
  const {e, icon, btn, link} = U, D = GiftData;
  const path = location.pathname, practicePath = /^\/try\/([a-z-]+)(\/tv)?\/?$/.exec(path),
        tryGame = practicePath?.[1],
        role = tryGame ? (practicePath[2] ? 'tv' : 'review') : path === '/host' ? 'host' :
      path === '/tv'            ? 'tv' :
      path === '/review'        ? 'review' :
                                  'play',
        room = tryGame ? 'try-' + tryGame : role === 'review' || new URLSearchParams(location.search).get('room') === 'rehearsal' ?
      'rehearsal' :
      'live';
  const api = r => `/api/${r}?room=${room}&role=${role}`,
        url = p => tryGame ? '/try/' + tryGame + p : p + (room === 'rehearsal' ? '?room=rehearsal' : '');
  if (tryGame) document.title = (D.modes[tryGame]?.name || D.challengeNames[tryGame]) + (role === 'tv' ? ' · TV' : '') + ' · Game Room';
  const main = document.getElementById('main'), top = document.getElementById('top'),
        footer = document.getElementById('footer'), dialogRoot = document.getElementById('dialog');
  const ui = {tab: path === '/questions' ? 'questions' : 'play', orders: {}};
  let state = null, stream = null, clockOffset = 0, lastMain = '', lastTop = '', scope = '',
      busy = false, noticeTimer = null, sound = false, audioCtx = null,
      modalContext = null, answerTag = null, answerVersion = 0, watchStart;
  window.App = {
    get s() {
      return state;
    }
  };
  function notify(msg) {
    const el = document.getElementById('notice');
    el.textContent = msg;
    el.className = 'visible';
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => {
      el.className = '';
    }, 3800);
  }
  function tone(celebrate = false) {
    if (!sound || state?.challenges?.some(c => c.kind === 'silent')) return;
    try {
      audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
      audioCtx.resume();
      (celebrate ? [523, 659, 784] : [554]).forEach((hz, i) => {
        const o = audioCtx.createOscillator(), v = audioCtx.createGain(),
              t = audioCtx.currentTime + i * .09;
        o.type = 'sine';
        o.frequency.value = hz;
        v.gain.setValueAtTime(.001, t);
        v.gain.exponentialRampToValueAtTime(.06, t + .015);
        v.gain.exponentialRampToValueAtTime(.001, t + .18);
        o.connect(v);
        v.connect(audioCtx.destination);
        o.start(t);
        o.stop(t + .2);
      });
    } catch {
    }
  }
  function header(s) {
    const home = tryGame ? '/try' : role === 'tv' ? url('/tv') : role === 'play' ? '/' : '/' + role;
    let nav = '';
    if (role === 'host' || role === 'review')
      nav = (role === 'host' ? btn('Cast photos', 'castPhotos', {kind: 'nav-link', icon: 'people'}) : '') + link(
          'TV display', url('/tv'), 'nav-link', 'screen',
          tryGame ? room + '-tv' : role === 'review' ? 'rehearsal-tv' : 'gift-tv');
    else if (role === 'tv' && document.fullscreenEnabled)
      nav =
          btn(document.fullscreenElement ? 'Exit full screen' : 'Full screen', 'fullScreen',
              {kind: 'nav-link', icon: 'screen'});
    else if (role === 'play' && s.isHost)
      nav = link('Host desk', '/host', 'nav-link', 'screen');
    return `<div class="nav-inner"><a class="brand" href="${e(home)}"><span class="brand-icon">${
        icon(tryGame ? 'back' : 'gift', 25)}</span><span>${tryGame ? 'All games' : 'The Gift Games<span class="brand-dot">.</span>'}</span></a>
    <nav aria-label="Room navigation"><span class="network">${icon('wifi', 15)} ${
        tryGame ? 'Practice' : s.room === 'rehearsal' ? 'Rehearsal' : 'Local room'}</span>${nav}
    <button class="icon-btn" data-act="sound" aria-label="Turn sound ${
        sound ? 'off' : 'on'}" title="Sound ${sound ? 'on' : 'off'}">${icon('sound', 18)}<i class="${
        sound ? 'on' : ''}"></i></button></nav></div>`;
  }
  function closeDialog() {
    const d = dialogRoot.querySelector('dialog');
    if (d?.open) d.close();
    dialogRoot.innerHTML = '';
    modalContext = null;
  }
  function openDialog(title, html) {
    closeDialog();
    modalContext = state.game?.tag || state.phase;
    dialogRoot.innerHTML = `<dialog><div class="dialog-top"><h2>${
        e(title)}</h2><button class="icon-btn" data-act="dismiss" aria-label="Close">${
        icon('close')}</button></div>${html}</dialog>`;
    const d = dialogRoot.querySelector('dialog');
    d.addEventListener('cancel', () => {
      modalContext = null;
    });
    d.showModal();
  }
  function updateClocks() {
    const now = Date.now() + clockOffset;
    const rail = main.querySelector('.round-fuse');
    if (rail) {
      const {start,end} = state.game;
      rail.style.setProperty('--remaining',Math.max(0,Math.min(1,(end-now)/(end-start))));
      rail.classList.toggle('urgent',end-now<4500);
    }
    document.querySelectorAll('[data-clock]').forEach(el => {
      const left = Math.max(0, Math.ceil((Number(el.dataset.clock) - now) / 1000));
      const txt =
          left >= 60 ? Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') : left + 's';
      if (el.textContent !== txt) el.textContent = txt;
    });
  }
  function updateCounters(s) {
    if (s.game?.rounds) main.querySelector('.party-round')?.style.setProperty('--locked',s.game.locked);
    const crowd = main.querySelector('.crowd-progress');
    if (crowd) crowd.style.setProperty('--fraction',s.game.locked/s.roster.length);
    document.querySelectorAll('[data-live]').forEach(el => {
      el.textContent = s.game?.[el.dataset.live] ?? 0;
    });
    document.querySelectorAll('[data-challenge-count]').forEach(el => {
      el.textContent = s.challenges?.find(c => c.id === el.dataset.challengeCount)?.locked ?? 0;
    });
  }
  function animateChange(el, frames, ms, delay = 0, fill = 'none') {
    if (el && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      el.animate?.(frames, {duration: ms, delay, fill, easing: 'cubic-bezier(.2,.7,.2,1)'});
  }
  function celebrate(stage) {
    if (!stage?.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (let i=0; i<18; i++) {
      const spark = document.createElement('span');
      spark.className = 'gold-spark';
      spark.setAttribute('aria-hidden','true');
      spark.textContent = '✦';
      spark.style.left = (i%2 ? 100-i*.9 : i*.9) + '%';
      stage.append(spark);
      spark.animate([
        {transform:'translateY(100%) scale(.35)'},
        {opacity:1,offset:.35},
        {transform:'translateY(-'+(80+Math.random()*170)+'px) rotate(150deg)',opacity:0}
      ],{duration:900+Math.random()*450,delay:Math.random()*280,fill:'both',easing:'ease-out'}).onfinish = () => spark.remove();
    }
  }
  function animateGame(s, changedPhase) {
    const g = s.game;
    if (changedPhase) {
      if (g?.rounds && g.part === 'reveal')
        main.querySelectorAll('.uncover').forEach((tile,i) => animateChange(tile,
            [{transform:'translateY(6px) scale(.96)'},{transform:'scale(1.02)'},{transform:'none'}],
            330, i * 75));
      if (g?.type === 'trivia' && g.part === 'reveal')
        animateChange(
            main.querySelector('.correct,.reveal-answer'),
            [{transform: 'scale(.97)'}, {transform: 'scale(1.018)'}, {transform: 'none'}], 320);
      if (g?.part === 'reveal' && (g.type === 'stocking' || g.type === 'trivia')) {
        const won = g.type === 'stocking' ? g.mine === g.star : g.streak > 0;
        if (won || (s.role === 'tv' && g.hits)) {
          tone(true);
          celebrate(main.querySelector('.game-stage'));
        }
      }
      if (s.phase === 'result') celebrate(main.querySelector('.winner-banner'));
      if (s.phase === 'playoffResult') main.querySelectorAll('.tie-reveal').forEach(celebrate);
      if (s.phase === 'final')
        animateChange(
            main.querySelector('.final-spark'),
            [
              {opacity: .4, transform: 'translateY(-9px) rotate(-10deg)'},
              {opacity: 1, transform: 'none'}
            ],
            450);
      if (s.challenges?.some(c => c.kind === 'lineup' && c.part === 'study'))
        animateChange(
            main.querySelector('.lineup'),
            [{opacity: .4, transform: 'translateX(-10px)'}, {opacity: 1, transform: 'none'}], 220);
    }
  }
  function render(force = false) {
    if (!state) return;
    const s = state;
    document.body.className = 'view-' + role + ' phase-' + s.phase +
        (s.game ? ' game-' + s.game.type : '') +
        (s.challenges?.some(c => c.kind === 'silent') ? ' silent-round' : '');
    const hdr = header(s);
    if (hdr !== lastTop) {
      top.innerHTML = hdr;
      lastTop = hdr;
    }
    const mine = s.challenges?.find(c => c.playing);
    const key = [s.phase, s.game?.tag, (mine ? [mine] : s.challenges)?.map(c => c.id + '-' + c.part).join(), ui.tab].join(
              '|'),
          same = scope === key;
    if (!same) {
      ui.orders = {};
      if (modalContext && modalContext !== 'cast') closeDialog();
      scope = key;
    }
    const h = ScreenViews.body(s, ui, role);
    if (force || h !== lastMain) {
      const oldFocus = document.activeElement, fn = main.contains(oldFocus) ? oldFocus.name : null,
            ff = oldFocus?.closest?.('form')?.dataset.form;
      const fieldKey = v => v.type === 'checkbox' ? v.name + ':' + v.value : v.name;
      const drafts = {}, opened = new Set();
      if (same)
        main.querySelectorAll('form').forEach(f => {
          const draft = new Map();
          for (const v of f.elements) {
            if (!v.name) continue;
            if (v.type === 'checkbox') {
              if (v.checked !== v.defaultChecked) draft.set(fieldKey(v), v.checked);
            } else if (v.value !== v.defaultValue) draft.set(fieldKey(v), v.value);
          }
          drafts[f.dataset.form] = draft;
        });
      main.querySelectorAll('details[open]')
          .forEach(d => opened.add(d.id || d.querySelector('summary')?.textContent));
      const caret =
          fn && ['text', 'textarea', 'search'].includes(oldFocus.type) ? oldFocus.selectionStart : null;
      main.innerHTML = h;
      Stocking.mount(main,s.game,clockOffset);
      lastMain = h;
      if (same)
        main.querySelectorAll('form').forEach(f => {
          const draft = drafts[f.dataset.form];
          if (!draft) return;
          for (const v of f.elements) {
            const key = fieldKey(v);
            if (!v.name || !draft.has(key)) continue;
            if (v.type === 'checkbox') v.checked = draft.get(key);
            else v.value = draft.get(key);
          }
        });
      main.querySelectorAll('details').forEach(d => {
        if (opened.has(d.id || d.querySelector('summary')?.textContent)) d.open = true;
      });
      if (same && fn) {
        const f = [...main.querySelectorAll('form')].find(v => v.dataset.form === ff),
              field = f && [...f.elements].find(v => fieldKey(v) === fieldKey(oldFocus));
        if (field?.focus) {
          field.focus({preventScroll: true});
          if (caret !== null && field.setSelectionRange) field.setSelectionRange(caret, caret);
        }
      } else if (same && oldFocus?.dataset.act === 'answer') {
        [...main.querySelectorAll('button')].find(v => v.dataset.act === oldFocus.dataset.act &&
            v.dataset.arg === oldFocus.dataset.arg)?.focus({preventScroll: true});
      }
      if (!same) window.scrollTo(0, 0);
      animateGame(s, !same);
    }
    const ft = `<span>${icon('gift', 15)} The Gift Games</span><span>${
        role === 'tv'              ? 'TV presentation' :
            tryGame ? 'Game practice' : s.room === 'rehearsal' ? 'Separate rehearsal room' :
                                     'Family Christmas Game Night'}</span>`;
    if (footer.innerHTML !== ft) footer.innerHTML = ft;
    updateClocks();
    updateCounters(s);
    if (role === 'tv') Broadcast.update(s);
  }
  function accept(s) {
    if (!s || s.error || (state?.instance === s.instance && state && s.revision < state.revision))
      return;
    const previous = state;
    state = s;
    if (s.challenges?.some(c => c.kind === 'lineup' && c.part === 'intro') &&
        previous?.phase !== 'playoff')
      new Image().src = '/art/reindeer.jpg';
    clockOffset = s.now - Date.now();
    render();
    if (previous && previous.phase !== s.phase && ['result', 'final'].includes(s.phase)) tone(true);
  }
  function connect() {
    stream?.close();
    stream = new EventSource(api('events'));
    stream.onmessage = ev => {
      try {
        const incoming = JSON.parse(ev.data);
        if (role === 'review' && !incoming.me) {
          stream.close();
          post({type: 'practiceJoin'}).then(connect).catch(err => notify(err.message));
          return;
        }
        accept(incoming);
        document.getElementById('connection').textContent = '';
      } catch (err) {
        console.error(err);
      }
    };
    stream.onerror = () => {
      document.getElementById('connection').textContent =
          'Reconnecting to the laptop… Your saved seat is here.';
    };
  }
  async function post(a) {
    const resp = await fetch(
        api('action'),
        {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(a)});
    const s = await resp.json();
    if (!resp.ok) throw Error(s.error || 'That action could not be saved.');
    accept(s);
    return s;
  }
  async function saveTrivia(value, tag) {
    const g = state?.game;
    if (g?.type !== 'trivia' || g.part !== 'answer' || g.tag !== tag) {
      notify('That question has closed.');
      return;
    }
    if (answerTag !== tag) {
      answerTag = tag;
      answerVersion = 0;
    }
    answerVersion = Math.max(answerVersion, g.mineVersion || 0) + 1;
    await post({type: 'answer', value, tag, version: answerVersion});
    tone();
  }
  async function act(type, arg, el) {
    if (type === 'myPicture' && state.me) {
      Broadcast.editFace(state, state.me, openDialog, a => post({...a, type:'myPortrait'}), closeDialog, notify);
      return;
    }
    if (type === 'castPhotos') {
      Broadcast.editPhotos(state, (title, html) => {
        openDialog(title, html);
        dialogRoot.querySelector('dialog').classList.add('cast-dialog');
        modalContext = 'cast';
      }, post, closeDialog, notify);
      return;
    }
    if (type === 'answer') return saveTrivia(arg, el.dataset.tag);
    if (type === 'fullScreen') {
      if (document.fullscreenElement)
        await document.exitFullscreen();
      else
        await document.documentElement.requestFullscreen();
      render(true);
      return;
    }
    if (type === 'sound') {
      sound = !sound;
      if (sound) tone();
      render(true);
      return;
    }
    if (type === 'panel') {
      ui.tab = arg;
      render(true);
      return;
    }
    if (type === 'dismiss') {
      closeDialog();
      return;
    }
    if (type === 'deer') {
      const id = el.dataset.tag;
      ui.orders[id] ??= [];
      if (!ui.orders[id].includes(+arg)) ui.orders[id].push(+arg);
      render(true);
      return;
    }
    if (type === 'removeDeer') {
      ui.orders[el.dataset.tag]?.splice(Number(arg), 1);
      render(true);
      return;
    }
    if (type === 'undoDeer') {
      ui.orders[arg]?.pop();
      render(true);
      return;
    }
    if (busy) return;
    if (['newNight', 'releaseSeat', 'removeQuestion'].includes(type)) {
      openDialog(
          type === 'newNight'        ? 'Start another tournament?' :
              type === 'releaseSeat' ? 'Release this seat?' :
                                       'Remove this question?',
          `<p>${
              type === 'newNight' ?
                  'Scores will start fresh. Family questions and profiles stay saved.' :
                  type === 'releaseSeat' ?
                  'This relative can take their seat again in the lobby.' :
                  'This draft will leave your private question bank.'}</p><div class="actions">${
              btn('Cancel', 'dismiss', {kind: 'secondary'})}${
              btn('Confirm', 'confirmAction', {arg: type + '|' + (arg || '')})}</div>`);
      return;
    }
    let a = {type, tag: state.game?.tag};
    if (type === 'confirmAction') {
      const [t, id] = arg.split('|');
      a = {type: t, id};
    }
    if (type === 'pick' || type === 'relayPick' || type === 'reviewGame') a.game = arg;
    if (type === 'reviewPlayoff') a.count = Number(arg);
    if (type === 'stocking') a = {type, tag:el.dataset.tag, value:Number(arg)};
    if (type === 'vote') a = {type, tag:el.dataset.tag, value:Number(arg)};
    if (type === 'lineup') {
      a.tag = arg;
      a.value = (ui.orders[arg] || []).slice();
    }
    if (type === 'silent') {
      const c = state.challenges.find(x => x.id === arg);
      a.tag = arg;
      const k = 'gift-watch-' + arg;
      const now = performance.timeOrigin + performance.now();
      if (c.started) {
        a.type = 'silentStop';
        a.value = Math.max(0, now - (window.GameDemo ? watchStart : Number(sessionStorage.getItem(k) || now)));
      } else {
        a.type = 'silentStart';
        watchStart = now;
        if (!window.GameDemo) sessionStorage.setItem(k, String(now));
      }
    }
    busy = true;
    try {
      await post(a);
      if (type === 'confirmAction') closeDialog();
      if (type !== 'silent' && type !== 'reviewFast')
        tone();
    } finally {
      busy = false;
    }
  }
  let drag = null, ignoreSlotClick = false;
  document.addEventListener('pointerdown', ev => {
    const slot = ev.target.closest('.order-slot.filled');
    if (!slot) return;
    ignoreSlotClick = false;
    drag = {slot, id: ev.pointerId, from: Number(slot.dataset.slot), x: ev.clientX, y: ev.clientY};
    slot.setPointerCapture(ev.pointerId);
  });
  document.addEventListener('pointermove', ev => {
    if (!drag || drag.id !== ev.pointerId) return;
    if (Math.abs(ev.clientX - drag.x) + Math.abs(ev.clientY - drag.y) < 6) return;
    drag.moved = true;
    document.querySelector('.slot-over')?.classList.remove('slot-over');
    document.elementFromPoint(ev.clientX, ev.clientY)
        ?.closest('.order-slot')
        ?.classList.add('slot-over');
  });
  document.addEventListener('pointerup', ev => {
    if (!drag || drag.id !== ev.pointerId) return;
    const d = drag;
    drag = null;
    document.querySelector('.slot-over')?.classList.remove('slot-over');
    if (!d.moved) return;
    ignoreSlotClick = true;
    const target = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.order-slot');
    const order = ui.orders[d.slot.dataset.tag];
    if (target && order) {
      const moved = order.splice(d.from, 1)[0];
      order.splice(Math.min(Number(target.dataset.slot), order.length), 0, moved);
      render(true);
    }
  });
  document.addEventListener('pointercancel', () => {
    drag = null;
    document.querySelector('.slot-over')?.classList.remove('slot-over');
  });
  document.addEventListener('click', ev => {
    if (ignoreSlotClick && ev.target.closest('.order-slot')) {
      ignoreSlotClick = false;
      return;
    }
    const el = ev.target.closest('[data-act]');
    if (!el || el.disabled) return;
    ev.preventDefault();
    act(el.dataset.act, el.dataset.arg, el).catch(err => notify(err.message));
  });
  document.addEventListener('submit', async ev => {
    const f = ev.target.closest('[data-form]');
    if (!f) return;
    ev.preventDefault();
    const fd = new FormData(f), t = f.dataset.form;
    if (t === 'typed') {
      try { await saveTrivia(fd.get('answer'), f.dataset.tag); }
      catch (err) { notify(err.message); }
      return;
    }
    if (busy) return;
    busy = true;
    let a;
    if (t === 'question')
      a = {
        type: 'question',
        question: fd.get('question'),
        answer: fd.get('answer'),
        wrong: [1, 2, 3].map(i => fd.get('wrong' + i))
      };
    if (t === 'estimate') a = {type: 'estimate', value: Number(fd.get('count')), tag: f.dataset.tag};
    if (t === 'party') {
      const game = state.game.type;
      const value = game === 'ballpark' ? Number(fd.get('guess')) : fd.get('guess');
      a = {type:'answer', tag:f.dataset.tag, value};
    }
    try {
      await post(a);
      if (t === 'question') {
        main.querySelector('form[data-form=question]')?.reset();
        notify('Your private question is saved.');
      }
      tone();
    } catch (err) {
      notify(err.message);
    } finally {
      busy = false;
    }
  });
  async function boot() {
    try {
      if (role === 'review')
        await post({type: 'practiceJoin'});
      else {
        const resp = await fetch(api('state'));
        const s = await resp.json();
        if (!resp.ok) throw Error(s.error);
        accept(s);
      }
      connect();
    } catch (err) {
      main.innerHTML =
          `<section class="panel offline"><span class="kicker">Local room</span><h1>Couldn’t open the game.</h1><p>${
              e(err.message)}</p><a class="btn primary" href="${tryGame ? '/try' : '/'}">${tryGame ? 'All games' : 'Open the player lobby'}</a> <button class="btn secondary" id="retry-room">Retry</button></section>`;
      document.getElementById('retry-room').onclick = boot;
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state)
      fetch(api('state')).then(r => r.ok ? r.json() : null).then(s => s && accept(s)).catch(() => {});
  });
  document.addEventListener('fullscreenchange', () => render());
  setInterval(updateClocks, 200);
  boot();
})();
