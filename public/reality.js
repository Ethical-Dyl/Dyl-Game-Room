'use strict';
(() => {
  const {fetch, EventSource} = window.GameDemo || window;
  const {e, btn, link, name, seat} = U;
  const tv = location.pathname.split('/').includes('tv'), route = '/try/reality-shift';
  const api = method => '/api/' + method + '?room=reality-shift&role=' + (tv ? 'tv' : 'play');
  const main = document.querySelector('main'), nav = document.querySelector('nav');
  const notice = document.getElementById('notice'), connection = document.getElementById('connection');
  const rules = document.querySelector('dialog'), fx = RealityFX;
  const doors = {left:'Sun', right:'Moon'};
  let state, stream, stage, busy = false, offset = 0, toast;

  if (window.WebGL2RenderingContext) {
    import('./reality-stage.js').then(async ({createStage}) => {
      stage = await createStage();
      if (state) stage?.update(state);
    }).catch(error => console.warn('Using the basic door controls.',error));
  }

  if (tv) document.title = 'Reality Shift · TV';
  nav.innerHTML = link('‹  Game Room','/try','back') +
    btn('How to play','rules',{kind:'help'}) +
    '<button data-act="sound" aria-label="Sound" aria-pressed="false"><i aria-hidden="true">♫</i><span>Sound off</span></button>' +
    link(tv ? 'Controller' : 'TV display',route + (tv ? '' : '/tv'),'display','',tv ? '' : 'reality-tv') +
    '<button data-act="leave" hidden>Leave seat</button>';
  const leave = nav.querySelector('[data-act="leave"]');
  const sound = nav.querySelector('[data-act="sound"]');

  function admission(s) {
    if (tv) {
      if (window.GameDemo) return GameDemo.controller;
      const url = (s.links[0] || location.origin) + route;
      return `<div class="qr"><canvas role="img" aria-label="QR code to join Reality Shift" width="410" height="410"></canvas>
        <div><strong>Scan to join</strong><p>${e(url.replace('http://',''))}</p></div></div>`;
    }
    if (s.me) return `<div class="actions">${btn(s.phase === 'done' ? 'Play again' : 'Start game','start')}</div>
      <p>${e(s.me.name)} · ${s.humans === 1 ? 'Playing with 7 bots' : s.humans + ' players ready'}</p>`;
    if (s.humans === 20) return '<p>Room full · Watch this run here</p>';
    const demo = window.GameDemo;
    return `<div class="actions">${s.humans ? '' : btn('Play solo','solo')}
      ${demo ? '' : btn(s.phase === 'done' ? 'Join next run' : 'Join lobby','join',{kind:s.humans ? 'primary' : 'secondary'})}</div>
      ${U.playerCard(s)}`;
  }
  function travelers(s, players) {
    if (!players.length) return '';
    return `<ul class="travelers" aria-label="Players">${players.map(p => {
      const choice = s.phase === 'reveal' && s.result.choices[p.id], out = p.out && s.phase !== 'done';
      const who = p.id === s.me?.id ? 'You' : p.name;
      const face = p.portrait ? `<img src="${e(U.faceURL(s,p))}" alt="">` : U.avatar(p);
      return `<li class="${choice || ''} ${out ? 'lost' : ''} ${p.id === s.me?.id ? 'me' : ''}">
        ${face}<span>${e(who)}</span>${s.phase === 'done' ? '<b>Lv ' + p.out + '</b>' :
          choice ? '<b>' + (out ? '× ' : '') + doors[choice] + '</b>' : ''}</li>`;
    }).join('')}</ul>`;
  }
  function door(s, side, enabled) {
    const title = doors[side], selected = s.me?.choice === side;
    const down = s.result?.collapsed[side], open = s.result && !down;
    const label = s.result ? (down ? 'Collapsed' : 'Safe') : selected ? 'Locked in' : title;
    const status = down ? '× ' : open || selected ? '✓ ' : '';
    const tag = enabled ? 'button' : 'div';
    const action = enabled ? `type="button" data-act="choose" data-side="${side}" aria-label="Enter ${title}, ${side} door"` : '';
    return `<${tag} ${action} class="door ${side} ${selected ? 'chosen' : ''} ${down ? 'collapsed' : open ? 'open' : ''}">
      <span class="frame" aria-hidden="true">
        <span class="sigil">${down ? '×' : open ? '✧' : side==='left' ? '☀︎' : '☽'}</span>
      </span>
      ${s.phase === 'lobby' ? '' : `<span class="label">${status}${label}</span>`}
    </${tag}>`;
  }
  function lobby(s) {
    return `<header><h1 class="title">Reality Shift</h1><p class="ornament">Two doors · One survivor</p></header>
      <div class="gates" aria-hidden="true">${door(s,'left')}${door(s,'right')}</div>
      <section><p class="intro">${s.me ? 'Start once everyone has joined.' : 'Each door has a 10% chance of collapsing.'}</p>
      ${admission(s)}${travelers(s,s.roster)}${tv ? '' : '<p class="look">Drag to look around</p>'}</section>`;
  }
  function verdict(s, mine, alive) {
    if (s.winner) return s.winner === s.me?.id ? 'You win!' : name(s,s.winner) + ' wins!';
    if (s.result.retry) return 'Everyone fell! Try again';
    if (mine?.out === s.level) return 'Your door collapsed';
    if (mine && !mine.out) return 'You made it through';
    return s.result.out.length ? s.result.out.length + ' out · ' + alive + ' left' : 'Everyone made it';
  }
  function play(s, mine, fast) {
    const alive = s.roster.filter(p => !p.out), choosing = s.phase === 'choose';
    const enabled = choosing && mine && !mine.out && !s.me.choice;
    const solo = s.me && s.humans === 1;
    const status = choosing ? enabled ? 'Choose your door' : s.me?.choice ? doors[s.me.choice] + ' locked in' :
      (mine ? 'You’re out · ' : '') + 'Watching ' + alive.length + ' players' : verdict(s,mine,alive.length);
    const level = (s.level > 10 ? 'Sudden death · ' : '') + 'Level\u00a0' + String(s.level).padStart(2,'0');
    const subtitle = choosing ? `<span id="count">${s.count}</span> of ${alive.length} locked in · 10% risk per door` :
      s.result.retry ? 'Replaying level ' + s.level : s.winner ? 'Last player standing' :
      mine?.out ? 'Out on level ' + mine.out + ' · ' + alive.length + ' still in' :
      (s.result.out.length ? s.result.out.length + ' out · ' : '') + alive.length + ' still in';
    const next = s.winner ? 'See results' : s.result?.retry ? 'Retry level' : 'Next level';
    const skip = solo && mine.out && !s.winner ? btn('New run','restart') :
      solo && !choosing ? btn(next,'next',{kind:'secondary'}) : '';
    const players = s.roster.filter(p => !p.out || s.result?.out.includes(p.id));
    const header = fast ? '<h1>Bot showdown</h1>' :
      `<p class="ornament">${level}${s.attempt > 1 ? ' · Retry ' + (s.attempt - 1) : ''}</p><h1>${fx.world(s.level)}</h1>`;
    return `<header>${header}</header>
      ${fast ? '<div class="showdown"><p>' + level + '</p></div>' :
        `<div class="gates ${s.me?.choice ? 'locked' : ''}">
          ${door(s,'left',enabled)}${door(s,'right',enabled)}</div>`}
      <section>
        <div class="feedback"><div role="status"><h2>${e(status)}</h2><p>${subtitle}</p></div>${skip}</div>
        ${travelers(s,players)}
      </section>`;
  }
  function results(s) {
    const champion = seat(s,s.winner), mine = champion.id === s.me?.id;
    const others = s.roster.filter(p => p.out).sort((a,b) => b.out - a.out);
    return `<header><p class="ornament">Reality Shift</p></header>
      <div class="champion">
        <div class="crown" aria-hidden="true">♛</div>
        <h1 class="title">${e(champion.name)}</h1>
        <h2>${mine ? 'You won' : 'Last player standing'} · Level ${s.level}</h2>
      </div>
      <section>${admission(s)}${travelers(s,others)}</section>`;
  }
  function clocks() {
    if (!state?.end) return;
    const remaining = Math.max(0,state.end - Date.now() - offset);
    const clock = document.getElementById('clock');
    if (clock) {
      clock.textContent = Math.ceil(remaining/1000) + 's';
      clock.classList.toggle('urgent', remaining <= 3000);
    }
    main.style.setProperty('--time',remaining/(state.end-state.start));
  }
  function accept(s) {
    if (state?.instance === s.instance && (state.revision > s.revision ||
        (state.revision === s.revision && state.me?.id === s.me?.id))) return;
    const previous = state;
    state = s;
    offset = s.now - Date.now();
    if (previous?.tag === s.tag && s.phase === 'choose' && previous.me?.id === s.me?.id &&
        previous.me?.choice === s.me?.choice) {
      document.getElementById('count').textContent = s.count;
      return;
    }
    const mine = seat(s,s.me?.id), fast = s.phase === 'reveal' && s.end - s.start < 1000;
    const active = s.phase === 'choose' || s.phase === 'reveal';
    leave.hidden = !s.me;
    document.body.className = s.phase + (tv ? ' tv' : '') + (fast ? ' fast' : '');
    main.innerHTML = (s.phase === 'lobby' ? lobby(s) : s.phase === 'done' ? results(s) : play(s,mine,fast)) +
      (active && !fast ? '<div id="clock" aria-label="Time remaining"></div><div class="timer"></div>' : '');
    const qr = main.querySelector('.qr canvas');
    if (qr) {
      const ctx = qr.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0,0,410,410);
      ctx.fillStyle = '#110d27';
      qrGrid((s.links[0] || location.origin) + route).forEach((row,y) =>
        row.forEach((dark,x) => { if (dark) ctx.fillRect(40+x*10,40+y*10,10,10); }));
    }
    fx.update(s,fast,previous?.tag !== s.tag);
    stage?.update(s);
    if (previous?.phase !== s.phase || previous.me?.id !== s.me?.id) window.scrollTo(0,0);
    clocks();
  }
  function connect() {
    stream?.close();
    const source = stream = new EventSource(api('events'));
    source.onmessage = event => {
      if (source !== stream) return;
      connection.textContent = '';
      accept(JSON.parse(event.data));
    };
    source.onerror = () => { connection.textContent = 'Reconnecting to the game…'; };
  }
  async function post(type, choice) {
    if (busy || tv || !state) return;
    const join = type === 'solo' || type === 'join', membership = join || type === 'leave';
    busy = true;
    if (membership) stream.close();
    try {
      const response = await fetch(api('action'), {method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({type:join ? 'join' : type, playNow:type === 'solo', choice, tag:state.tag})});
      const data = await response.json();
      if (!response.ok) throw Error(data.error);
      accept(data);
    } catch (err) {
      notice.textContent = err.message || 'Could not confirm your move.';
      clearTimeout(toast);
      toast = setTimeout(() => { notice.textContent = ''; },3500);
      if (!membership) connect();
    } finally {
      busy = false;
      if (membership) connect();
    }
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-act]');
    if (!button) return;
    const act = button.dataset.act;
    if (act === 'rules') return rules.showModal();
    if (act === 'sound') {
      const enabled = fx.toggleSound();
      sound.setAttribute('aria-pressed',String(enabled));
      sound.querySelector('span').textContent = enabled ? 'Sound on' : 'Sound off';
      return;
    }
    post(act,button.dataset.side);
  });
  document.addEventListener('keydown', event => {
    if (rules.open || event.repeat || event.altKey || event.metaKey || event.ctrlKey) return;
    const side = {ArrowLeft:'left',ArrowRight:'right'}[event.key];
    if (side) main.querySelector('button.' + side)?.click();
  });
  window.addEventListener('pageshow', event => { if (event.persisted) connect(); });
  setInterval(clocks,100);
  connect();
})();
