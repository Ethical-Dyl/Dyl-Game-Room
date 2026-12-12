'use strict';
window.PlayoffViews = (() => {
  const {e, icon, btn, name, timer, ordinal} = U, D = GiftData;
  const locked = msg => `<p class="tie-locked" role="status">${icon('check')}${msg}</p>`;
  const waiting = '<p>Waiting for the other groups.</p>';

  function night(c) {
    if (!c.playing) return '<p>Keep the room quiet while the players count to twelve. Check your phone for your own challenge.</p>';
    if (c.part === 'intro') return `<p>${e(D.practicePlayoffs.silent.rules)}</p>`;
    if (c.submitted) return locked('Time locked. Keep it quiet!');
    if (c.part === 'closed') return waiting;
    return `<p role="status">${c.started ? 'Counting… Tap Stop at twelve.' : 'Start the clock and count silently to twelve.'}</p>
      ${btn(c.started ? 'Stop' : 'Start', 'silent', {arg:c.id, kind:'primary tie-watch', icon:c.started ? 'clock' : 'play'})}`;
  }

  function estimate(c) {
    // Fit the six rows to the boughs, leaving the star and presents clear.
    const tree = `<div class="tie-fir" role="img" aria-label="A Christmas tree. Count the round ornaments.">
      ${(c.ornaments || []).map(o => `<i class="bauble b${o.style}" style="left:${o.x}%;top:${10 + o.y * .89}%"></i>`).join('')}</div>`;
    let prompt = '<p>How many round ornaments are on the tree?</p>';
    if (c.part === 'intro') prompt = '<p>Count the colorful balls. The closest guess wins.</p>';
    else if (c.submitted) prompt = locked(`Your guess · ${c.mine}`);
    else if (c.part === 'closed') prompt = waiting;
    else if (c.playing) prompt = `<form data-form="estimate" data-tag="${e(c.id)}">
      <label for="estimate-count">How many round ornaments?</label>
      <div><input type="number" inputmode="numeric" id="estimate-count" name="count" min="0" max="999" required autocomplete="off">
      <button class="btn primary">${icon('check',18)}Lock estimate</button></div></form>`;
    return tree + prompt;
  }

  const portrait = i => `<span class="deer-portrait" style="background-position:${i % 3 * 50}% ${Math.floor(i / 3) * 100}%" aria-hidden="true"></span>`;
  function parade(order) {
    return `<ol class="lineup">${order.map((i,j) => `<li>${portrait(i)}<b>${e(D.deer[i][0])}</b><i>${j+1}</i></li>`).join('')}</ol>`;
  }
  function lineup(c, ui) {
    if (c.part === 'study') return `<p>Remember the order from 1 to 6.</p>${parade(c.order)}`;
    if (c.submitted) return locked('Your lineup') + parade(c.mine);
    if (c.part === 'closed') return waiting;
    if (c.part === 'intro' || !c.playing)
      return `<p>${c.part === 'intro' ? 'Study the six reindeer, then put them back in order. Each correctly ordered pair earns a point.' :
        'Players are rebuilding the team from memory.'}</p>
        <div class="lineup tie-mystery" aria-hidden="true">${[1,2,3,4,5,6].map(j => `<span>${j}</span>`).join('')}</div>`;

    const order = ui.orders?.[c.id] || [], tag = e(c.id);
    return `<p>Tap in order. Drag to move or tap a slot to remove.</p>
      <div class="order-slots">${Array.from({length:6}, (_,j) => {
        const i = order[j];
        if (i === undefined) return `<span class="order-slot" data-slot="${j}">${j+1}</span>`;
        return `<button class="order-slot filled" data-slot="${j}" data-act="removeDeer" data-tag="${tag}" data-arg="${j}"
          aria-label="Remove ${e(D.deer[i][0])} from position ${j+1}">${portrait(i)}</button>`;
      }).join('')}</div>
      <div class="lineup">${c.choices.map(i => {
        const j = order.indexOf(i);
        return `<button data-act="deer" data-tag="${tag}" data-arg="${i}" ${j<0 ? '' : 'disabled'}>
          ${portrait(i)}<b>${e(D.deer[i][0])}</b>${j<0 ? '' : `<i>${j+1}</i>`}</button>`;
      }).join('')}</div>
      <div class="tie-actions">${btn('Undo','undoDeer',{arg:c.id,kind:'secondary',disabled:!order.length})}
        ${btn('Lock lineup','lineup',{arg:c.id,icon:'check',disabled:order.length!==6})}</div>`;
  }

  function playoffs(s, ui) {
    const player = s.challenges.find(c => c.playing);
    // A second group's timer or lock count would give the room a timing cue.
    const quiet = s.challenges.find(c => c.kind === 'silent');
    const groups = player ? [player] : quiet ? [quiet] : s.challenges;
    const title = s.tryGame ? 'Practice' : s.purpose === 'pick' ? 'Next game pick' : 'Gift order';
    return `<div class="tie-grid">${groups.map(c => {
      const intro = c.part === 'intro', silent = c.kind === 'silent';
      const phase = intro ? 'Get ready' : c.part === 'study' ? 'Memorize' : 'Tiebreaker';
      const stage = silent ? night(c) : c.kind === 'estimate' ? estimate(c) : lineup(c,ui);
      return `<section class="tie-stage tie-${c.kind}">
        <div class="tie-top"><b>${icon('trophy',17)}${title} · ${phase}</b>${c.end ? timer(c.end) : ''}</div>
        <h1>${e(D.challengeNames[c.kind])}</h1>${stage}
        ${!player && groups.length>1 ? `<small>${c.ids.map(id=>e(name(s,id))).join(' · ')}</small>` : ''}
        ${silent || intro || c.part==='study' ? '' : `<small><span data-challenge-count="${e(c.id)}"></span> of ${c.ids.length} locked</small>`}
      </section>`;
    }).join('')}</div>`;
  }

  function margin(kind, delta) {
    if (delta === undefined) return '';
    if (delta === 0) return 'Exact!';
    if (kind === 'silent') return `${Math.abs(delta)} ms ${delta < 0 ? 'early' : 'late'}`;
    return `${Math.abs(delta)} too ${delta < 0 ? 'few' : 'many'}`;
  }
  function playoffReport(s) {
    return `<div class="tie-grid${s.reports.length>1?' tie-split':''}">${s.reports.map(r => {
      const answer = r.kind === 'lineup' ? 'The parade order' : r.kind === 'silent' ? 'Target · 12.000 s' : `${r.answer} ornaments`;
      const mine = r.rows.some(row => row.id === s.me?.id);
      return `<section class="tie-stage tie-reveal${mine ? ' my-tie' : ''}">
        <div class="tie-top"><b>${icon('trophy',17)}${e(D.challengeNames[r.kind])} · Reveal</b></div>
        <h1>${answer}</h1>${r.kind === 'lineup' ? parade(r.answer) : ''}
        <ol class="tie-results" style="--rows:${Math.ceil(r.rows.length/2)}">${r.rows.map(row => `<li class="${row.place===1?'tie-first':''}">
          <b>${ordinal(row.place)}</b><strong>${e(name(s,row.id))}${s.me?.id===row.id && name(s,row.id)!=='You'?' (you)':''}</strong>
          <span>${e(row.detail)}<small>${margin(r.kind,row.delta)}</small></span></li>`).join('')}</ol>
        ${r.drawn ? '<p>A draw settled the remaining ties.</p>' : ''}</section>`;
    }).join('')}</div>`;
  }
  return {playoffs, playoffReport};
})();
