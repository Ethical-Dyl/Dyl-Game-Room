'use strict';
(() => {
  const {fetch, EventSource} = window.GameDemo || window;
  const [, slug, display] = location.pathname.split('/').filter(Boolean);
  const tv = display === 'tv', role = tv ? 'tv' : 'play';
  const game = SpookyGames[slug], V = SpookyViews, main = document.getElementById('main');
  const connection = document.getElementById('connection'), notice = document.getElementById('notice');
  const {icon, link, btn, e} = U;
  const api = path => '/api/' + path + '?room=spooky-' + slug + '&role=' + role;
  let state, source, scope = '', clockOffset = 0, busy = false, noticeTimer, session = 0;
  const rendered = new WeakMap();
  let cabinet = null, pending = [], sending = false;
  function message(text) {
    clearTimeout(noticeTimer);
    notice.textContent = text;
    notice.classList.add('visible');
    noticeTimer = setTimeout(() => notice.classList.remove('visible'), 3500);
  }
  function header() {
    const nav = !game ? window.GameDemo ? '' : link('Tournament lobby', '/', 'nav-link', 'gift') :
                        link('All games', '/try', 'nav-link', 'cards') +
            (tv ? link('Controller', '/try/' + slug, 'nav-link', 'phone') :
                  link('TV display', '/try/' + slug + '/tv', 'nav-link', 'screen', 'spooky-tv'));
    document.getElementById('top').innerHTML =
        `<div class="nav-inner"><a class="brand" href="/try"><span class="brand-icon">${
            icon('spark', 23)}</span> ${game ? 'Spooky Arcade' : window.GameDemo ? 'Dyl-Game-Room' : 'The Gift Games'}</a><nav aria-label="Game navigation">${nav}</nav></div>`;
  }
  function paint(node, markup) {
    if (rendered.get(node) === markup)
      return;
    const input = node.querySelector('input,textarea');
    const draft = input && {
      id: input.id,
      value: input.value,
      focus: input === document.activeElement,
      from: input.selectionStart,
      to: input.selectionEnd
    };
    node.innerHTML = markup;
    rendered.set(node, markup);
    const field = draft && document.getElementById(draft.id);
    if (field && node.contains(field)) {
      field.value = draft.value;
      if (draft.focus) {
        field.focus({preventScroll: true});
        if (draft.from !== null)
          field.setSelectionRange(draft.from, draft.to);
      }
    }
  }
  function clocks() {
    for (const label of main.querySelectorAll('[data-clock]')) {
      const seconds = Math.max(0, Math.ceil((Number(label.dataset.clock) - Date.now() - clockOffset) / 1000));
      label.parentElement.classList.toggle('running-out', seconds <= 5);
      if (label.textContent !== seconds + 's')
        label.textContent = seconds + 's';
    }
    const countdown = main.querySelector('.arc-countdown i');
    if (countdown)
      countdown.style.transform = 'scaleX(' + ArcadeWorld.clamp((state.end - Date.now() - clockOffset) / (state.end - state.start),0,1) + ')';
  }
  function toolbar(s) {
    const membership =
        s.humans + (s.humans === 1 ? ' person' : ' people') + ' · ' + (20 - s.humans) + ' bots';
    const fast = s.me && s.humans === 1 && s.end ? btn(s.phase === 'reveal' ? 'Continue now' : 'End heat now',
                                                       'fast', {kind: 'secondary', icon: 'arrow'}) :
                                                   '';
    const status = fast ? s.me.name : membership + (s.me ? ' · ' + s.me.name : '');
    return `<div class="arc-tools"><span title="${e(membership)}">${icon('people', 17)}<b>${e(status)}</b></span>${fast}${
        s.me ? '<button type="button" class="arc-leave" data-act="leave">Leave seat</button>' : ''}</div>`;
  }
  function accept(s) {
    if (state?.instance === s.instance && state.revision > s.revision)
      return;
    const next = [s.instance, s.tag, s.me?.id, role].join('/');
    state = s;
    clockOffset = s.now - Date.now();
    document.body.className = 'arcade spooky-room theme-' + slug + (tv ? ' view-tv' : '') + ' phase-' + s.phase;
    const active = s.phase !== 'lobby' && s.phase !== 'done';
    if (scope !== next) {
      cabinet?.stop();
      cabinet = null;
      pending = [];
      scope = next;
      if (!tv) window.scrollTo(0, 0);
      main.innerHTML = active ?
          '<article class="arc-game"><header id="arc-head"></header><section id="arc-controls"></section></article><div id="arc-footer"></div>' :
          '<div id="arc-body"></div><div id="arc-footer"></div>';
      main.dataset.tag = s.tag;
    }
    if (active) {
      paint(document.getElementById('arc-head'), V.head(s));
      const controls = document.getElementById('arc-controls');
      const playing = s.phase === 'play';
      paint(controls, playing ? V.field(s, tv) : V.reveal(s, tv));
      if (playing && (s.me || tv)) {
        if (cabinet)
          cabinet.update(s);
        else
          cabinet = ArcadeController.mount(controls, s, gesture);
      }
    } else {
      paint(document.getElementById('arc-body'), s.phase === 'lobby' ? V.lobby(s, tv) : V.results(s, tv));
    }
    paint(document.getElementById('arc-footer'), tv ? '' : toolbar(s));
    if (tv)
      Broadcast.update(s, V.rail);
    clocks();
  }
  function connect() {
    source?.close();
    const stream = new EventSource(api('events'));
    source = stream;
    stream.onmessage = ev => {
      if (source !== stream)
        return;
      connection.textContent = '';
      accept(JSON.parse(ev.data));
    };
    stream.onerror = () => {
      if (source === stream)
        connection.textContent = 'Reconnecting to the game laptop…';
    };
  }
  async function refresh() {
    const generation = session;
    try {
      const res = await fetch(api('state'));
      if (res.ok && generation === session) {
        const s = await res.json();
        if (generation === session)
          accept(s);
      }
    } catch {
      if (generation === session)
        connection.textContent = 'Waiting for the game laptop…';
    }
  }
  async function post(action) {
    if (busy || tv)
      return;
    busy = true;
    const membership = action.type === 'join' || action.type === 'leave';
    if (membership) {
      session++;
      source?.close();
      source = null;
    }
    try {
      const res = await fetch(api('action'), {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({...action, tag: main.dataset.tag})
      });
      const s = await res.json();
      if (!res.ok) {
        message(s.error || 'Please try again.');
        if (res.status === 409 || res.status === 403)
          await refresh();
      } else
        accept(s);
    } catch {
      message('The laptop did not confirm that move. Check the current turn.');
      await refresh();
    } finally {
      busy = false;
      if (membership)
        connect();
    }
  }
  function gesture(action) {
    if (!state?.me || state.phase !== 'play')
      return;
    const item = {...action, tag: state.tag};
    const last = pending.at(-1);
    if (last?.type === item.type && ['aim', 'steer', 'trace'].includes(item.type))
      pending[pending.length - 1] = item;
    else
      pending.push(item);
    if (!sending)
      void sendGestures();
  }
  async function sendGestures() {
    sending = true;
    try {
      while (pending.length) {
        const item = pending.shift();
        if (item.tag !== state?.tag || !state.me)
          continue;
        const response = await fetch(api('action'), {
          method: 'POST',
          headers: {'Content-Type': 'application/json', 'Prefer': 'return=minimal'},
          body: JSON.stringify(item)
        });
        if (!response.ok && item.tag === state?.tag) {
          const error = await response.json();
          pending = [];
          message(error.error || 'Try that move again.');
          await refresh();
        }
      }
    } catch {
      pending = [];
      message('Reconnecting to the playing field…');
      await refresh();
    } finally {
      sending = false;
    }
  }
  header();
  if (!game) {
    document.title = window.GameDemo ? 'Dyl-Game-Room' : 'Game Room · The Gift Games';
    document.body.classList.add('game-library');
    document.querySelector('meta[name="theme-color"]').content = '#080f1d';
    document.querySelector('.skip-link').textContent = 'Skip to games';
    document.querySelector('footer').innerHTML = '<span>The Gift Games</span><a href="#main">Back to top</a>';
    main.innerHTML = V.hub();
    const nav = main.querySelector('.library-jump'), links = [...nav.querySelectorAll('a')];
    const shelves = links.map(link => document.getElementById(link.hash.slice(1)));
    let active, frame;
    function markCategory() {
      frame = 0;
      const bounds = nav.getBoundingClientRect(), atBottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      let index = 0;
      for (let i = 1; i < shelves.length; i++) {
        if (atBottom || shelves[i].getBoundingClientRect().top <= bounds.bottom + 24) index = i;
      }
      const next = links[index];
      if (next === active) return;
      active?.removeAttribute('aria-current');
      next.setAttribute('aria-current', 'location');
      active = next;
      const chip = next.getBoundingClientRect();
      if (chip.left < bounds.left) nav.scrollLeft += chip.left - bounds.left - 4;
      if (chip.right > bounds.right) nav.scrollLeft += chip.right - bounds.right + 4;
    }
    function scheduleMark() {
      if (!frame) frame = requestAnimationFrame(markCategory);
    }
    window.addEventListener('scroll', scheduleMark, {passive:true});
    window.addEventListener('resize', scheduleMark);
    markCategory();
    if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const arrival = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) {
          entry.target.classList.add('shelf-arrived');
          arrival.unobserve(entry.target);
        }
      });
      shelves.forEach(shelf => arrival.observe(shelf));
    }
    return;
  }
  document.querySelector('meta[name="theme-color"]').content = '#081525';
  document.title = game.short + (tv ? ' · TV' : '') + ' · Spooky Arcade';
  main.addEventListener('submit', ev => {
    ev.preventDefault();
    if (ev.target.id === 'arc-join')
      post({type: 'join', playNow: ev.submitter?.value !== 'wait'});
  });
  main.addEventListener('click', ev => {
    const button = ev.target.closest('[data-act]');
    if (button && !button.disabled)
      post({type: button.dataset.act});
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden)
      refresh();
  });
  // EventSource sends a full private or public snapshot on every connection, including reconnects.
  connect();
  setInterval(clocks, 220);
})();
