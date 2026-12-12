'use strict';
window.Broadcast = (() => {
  const {e, icon, faceURL} = U;
  const guests = [
    {id:'pip', name:'Pip', icon:0}, {id:'fig', name:'Figgy', icon:1}, {id:'clove', name:'Clove', icon:2}
  ];
  const costumes = ['elf', 'guard', 'snow', 'skater'];
  const acts = [
    ['chase', 'The runaway peppermint'], ['toss', 'A very serious snowball match'],
    ['skate', 'The great ribbon slip']
  ];
  let state, stage, stats, renderRail, rotation = 0, page = 0, lastCast = '', lastStats = '', paused = false;
  function puppet(s, p, crop = '') {
    const face = crop || (p.portrait ? `<img src="${e(faceURL(s,p))}" alt="">` : '<i class="toy-smile"></i>');
    return `<span class="puppet ${costumes[p.icon % costumes.length]}" aria-hidden="true">
      <i class="limb stem left"></i><i class="limb stem right"></i>
      <i class="limb arm left"></i><i class="limb arm right"></i><i class="coat"></i>
      <i class="toy-ear left"></i><i class="toy-ear right"></i><span class="toy-face">${face}</span>
      <i class="toy-hat"></i><i class="toy-collar"></i></span>`;
  }
  function tournamentRail() {
    const s = state, games = s.history, latest = games.at(-1);
    const participants = s.tryGame && (s.challenges?.[0]?.ids || s.reports?.[0]?.rows.map(row => row.id));
    const members = participants ? s.roster.filter(p => participants.includes(p.id)) : s.roster;
    const rows = members.map(p => {
      const finishes = games.map(g => g.rows.find(row => row.id === p.id));
      const points = s.totals[p.id] || 0;
      return {p, points, prior:points - (finishes.at(-1)?.points || 0),
              wins:finishes.filter(row => row?.place === 1).length};
    }).sort((a,b) => b.points - a.points);
    const pages = Math.max(1, Math.ceil(rows.length / 6)), index = page % pages;
    const pageRows = rows.slice(index * 6, index * 6 + 6);
    const heading = s.tryGame ? (games.length ? 'Practice standings' : participants ? 'In the playoff' : 'Practice players') :
      games.length ? 'Race to unwrap' : 'Tonight’s players';
    const column = games.length ? '<div class="rail-columns"><span>Place · Player</span><span>Wins</span><span>Pts</span></div>' : '';
    const leaderRows = pageRows.map(row => {
      const place = 1 + rows.filter(r => r.points > row.points).length;
      const previous = 1 + rows.filter(r => r.prior > row.prior).length;
      const rise = previous - place;
      const movement = games.length > 1 && rise > 0 ? `<small class="place-gain" aria-label="Up ${rise} places">↑${rise}</small>` : '';
      const portrait = row.p.portrait ? `<img class="rail-face" alt="" src="${e(faceURL(s,row.p))}">` : U.avatar(row.p);
      return `<li><span class="rail-name">${games.length ? `<i>${place}</i>` : ''}${portrait}<b>${e(row.p.name)}</b>${movement}</span>${games.length ? `<span>${row.wins}</span><strong>${row.points}</strong>` : ''}</li>`;
    }).join('');
    let recap = '';
    if (latest) {
      const names = latest.rows.filter(row => row.place === 1).map(row => U.name(s,row.id));
      const winners = names.length > 2 ? `${names[0]} + ${names.length-1} others` : names.join(' & ');
      recap = `<div class="rail-recap"><span>${e(GiftData.modes[latest.type].name)}</span><b>${e(winners)} ${names.length === 1 ? 'took' : 'shared'} first</b></div>`;
    } else if (s.phase === 'lobby' && !s.tryGame) {
      recap = `<div class="rail-recap"><span>Family Trivia</span><b>${s.questionCount} / 21 questions ready</b></div>`;
    }
    const progress = s.tryGame ? `<div class="rail-progress"><span>Practice</span><b>${e(GiftData.modes[s.tryGame]?.name || GiftData.challengeNames[s.tryGame])}</b></div>` :
      `<div class="rail-progress"><span>Tournament</span><b>${games.length} / ${Object.keys(GiftData.modes).length} games scored</b></div>
      <div class="rail-track" aria-hidden="true">${Object.keys(GiftData.modes).map((_,i)=>`<i class="${i<games.length?'scored':''}"></i>`).join('')}</div>`;
    return `${progress}<div class="rail-heading"><h2>${heading}</h2>${games.length?'':`<span>${rows.length}${s.tryGame ? ' players' : ' / 20'}</span>`}</div>
      ${column}<ol class="rail-rows">${leaderRows}</ol>${rows.length ? '' : '<p>Scan the code to put your name on the board.</p>'}
      ${pages > 1 ? `<button type="button" id="rail-page" aria-label="Next standings page">Page ${index + 1} of ${pages} ${icon('arrow',16)}</button>` : ''}${recap}`;
  }
  function statsBoard() {
    const markup = renderRail(state, page);
    if (markup !== lastStats) {
      stats.innerHTML = markup;
      lastStats = markup;
    }
  }
  function cast() {
    const s = state, quiet = s.challenges?.some(c => c.kind === 'silent');
    let [act, caption] = acts[rotation % acts.length];
    let pool = s.roster.length ? [...s.roster] : [...guests];
    if (s.phase === 'result' || s.phase === 'final' || s.phase === 'done') {
      act = 'bow';
      caption = s.phase === 'final' ? 'The gift-opening curtain call' : 'A bow for the round winners';
      const ids = s.phase === 'final' ? s.finalOrder : (s.standings || s.result.rows).filter(r=>r.place===1).map(r=>r.id);
      const featured = ids.map(id => s.roster.find(p=>p.id===id)).filter(Boolean);
      if (featured.length) pool = featured;
    }
    const members = Array.from({length:Math.min(3,pool.length)}, (_,i)=>pool[(rotation * 3 + i) % pool.length]);
    if (act !== 'bow' && s.roster.length) members.push(...guests.slice(0,3-members.length));
    const key = JSON.stringify([act, members.map(p=>[p.id,p.name,p.portrait,p.icon])]);
    if (key !== lastCast) {
      stage.querySelector('.company').innerHTML = members.map((p,i) =>
        `<div class="actor lane-${i}"><div class="puppet-motion">${puppet(s,p)}</div><b class="actor-name">${e(p.name)}</b></div>`).join('') +
        '<i class="stage-prop" aria-hidden="true"></i>';
      stage.dataset.scene = act;
      lastCast = key;
    }
    stage.querySelector('.act-name').textContent = quiet ? 'Quiet on set' : caption;
    stage.classList.toggle('cast-paused', Boolean(paused || quiet || document.hidden));
    const toggle = stage.querySelector('.cast-toggle');
    toggle.textContent = paused ? 'Play cast' : 'Pause cast';
    toggle.setAttribute('aria-pressed', String(paused));
  }
  function update(s, scoreboard = tournamentRail) {
    renderRail = scoreboard;
    if (!stage) {
      stage = document.getElementById('cast-stage');
      stats = document.getElementById('tv-stats');
      stage.hidden = stats.hidden = false;
      const motion = matchMedia('(prefers-reduced-motion: reduce)');
      paused = motion.matches;
      motion.addEventListener?.('change', event => { paused = event.matches; cast(); });
      stage.innerHTML = '<div class="stage-heading"><div><span>Christmas cast</span><h2 class="act-name"></h2></div><button class="cast-toggle" type="button"></button></div><div class="company"></div>';
      stage.querySelector('.cast-toggle').onclick = () => { paused = !paused; cast(); };
      stats.onclick = ev => { if (ev.target.closest('#rail-page')) { page++; statsBoard(); } };
      document.addEventListener('visibilitychange', cast);
      setInterval(() => {
        if (document.hidden || state.challenges?.some(c=>c.kind==='silent')) return;
        page++;
        if (!paused) rotation++;
        cast(); statsBoard();
      }, 10000);
    }
    if (!state || state.instance !== s.instance || state.round !== s.round || state.history?.length !== s.history?.length) {
      page = 0; rotation = 0;
    }
    state = s;
    cast(); statsBoard();
  }
  function editPhotos(s, open, post, close, notify) {
    open('Cast photos', `<p>Choose a player for a face cutout on the TV.</p><div class="cast-picker">${s.roster.map(p =>
      `<button type="button" data-member="${e(p.id)}">${p.portrait ? `<img class="rail-face" src="${e(faceURL(s,p))}" alt="">` : U.avatar(p)}${e(p.name)}</button>`).join('')}</div>${s.roster.length ? '' : '<p>Players appear here as they join.</p>'}`);
    document.querySelector('.cast-picker').onclick = ev => {
      const button = ev.target.closest('[data-member]');
      if (button) editFace(s, s.roster.find(p=>p.id===button.dataset.member), open, post, close, notify);
    };
  }
  function editFace(s, p, open, post, close, notify) {
    const canvas = '<canvas id="crop-face" width="160" height="160" hidden></canvas>';
    open('Cast photo · ' + p.name, `<form id="face-editor">
      <div class="crop-stage">${puppet(s,p, canvas + (p.portrait ? `<img src="${e(faceURL(s,p))}" alt="">` : '<i class="toy-smile"></i>'))}</div>
      ${FaceCrop.controls()}
      <div class="actions"><button class="btn primary" id="save-face" disabled>Save face</button>${p.portrait ? '<button type="button" class="btn secondary" id="remove-face">Use toy face</button>' : ''}</div></form>`);
    const form = document.getElementById('face-editor'), find = id => form.querySelector('#'+id);
    const save = find('save-face'), status = find('crop-status');
    let saving = false, selected = false, loading = false;
    function update() { save.disabled = saving || loading || !selected; }
    const crop = FaceCrop.mount(form, (hasImage, busy) => { selected = hasImage; loading = busy; update(); });
    async function upload(data) {
      if (saving) return;
      saving = true;
      save.disabled = true;
      try {
        await post({type:'portrait',id:p.id,data});
        if (form.isConnected) close();
        notify('Cast photo saved.');
      } catch (err) {
        saving = false;
        if (form.isConnected) { status.textContent = err.message; update(); }
      }
    }
    form.onsubmit = ev => {
      ev.preventDefault();
      if (!save.disabled) upload(crop.data());
    };
    if (find('remove-face')) find('remove-face').onclick = () => upload(null);
  }
  return {update, editPhotos, editFace};
})();
