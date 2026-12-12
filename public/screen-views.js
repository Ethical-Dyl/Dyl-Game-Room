'use strict';
window.ScreenViews = (() => {
  const {e, icon, btn, link, art, name, avatar, ordinal, heading, board} = U, D = GiftData;
  function hero(host = false) {
    return `<section class="hero"><div class="hero-copy"><span class="hero-label"><i></i> Family Christmas tournament</span><h1>The Gift<br><em>Games<span>.</span></em></h1><p>Five games decide the gift-opening order.<br>Who gets to unwrap first?</p><div class="hero-actions">${
        host ?
            `${btn('Start tournament', 'launch', {disabled: App.s.roster.length < 2, icon: 'play'})}${
                link('Try a rehearsal', '/review', 'hero-link', 'spark')}${link('All practice games', '/try', 'hero-link', 'cards')}` :
            `<a href="#join-form" class="btn cream">Join the room ${
                icon(
                    'arrow',
                    17)}</a>`}</div></div><div class="hero-image" role="img" aria-label="A Christmas present with a wooden reindeer and a peppermint hippo"></div></section>`;
  }
  function collection() {
    return `<section class="collection">${heading('', 'Tonight’s games')}<div class="mode-strip">${
        Object.entries(D.modes)
            .map(
                ([id, m]) =>
                    `<div class="mode-tile">${art(id, m.name + ' miniature')}<b>${e(m.name)}</b></div>`)
            .join('')}</div></section>`;
  }
  function entrance() {
    return `<section class="panel join-panel" id="join-form"><h2>Your player card</h2><div class="actions">${
        link('Join the tournament', '/join', 'primary', 'people')}${link('Submit private trivia', '/questions', 'secondary', 'book')}</div></section>`;
  }
  function questions(s) {
    return `<section class="panel">${
        heading(
            'Saved on the host laptop', 'Your family questions',
            `Other players see a question only if it comes up in Trivia. The room has ${
                s.questionCount} of the 21 questions needed. The draw takes one per contributor before it uses anyone’s second.`)}<form data-form="question"><label for="family-question">Question</label><textarea id="family-question" name="question" rows="2" maxlength="180" required></textarea><label for="family-answer">Correct answer</label><input id="family-answer" name="answer" maxlength="90" required><details><summary>Add multiple-choice alternatives</summary><p>Leave all three blank for a written answer, or add three different decoys.</p>${
            [1, 2, 3]
                .map(i => `<label>Alternative ${i}<input name="wrong${i}" maxlength="90"></label>`)
                .join('')}</details><button class="btn primary">${
        icon('check', 18)} Save question</button></form>${
        s.ownQuestions?.length ?
            `<h3>Your saved questions</h3>${
                s.ownQuestions
                    .map(
                        q => `<div class="draft-row"><span><b>${e(q.question)}</b><small>${
                            e(q.answer)}</small></span><button class="text-btn" data-act="removeQuestion" data-arg="${
                            e(q.id)}">Remove</button></div>`)
                    .join('')}` :
            ''}</section>`;
  }
  function qr(s) {
    if (window.GameDemo) return `<section class="panel"><h2>${e(D.modes[s.tryGame]?.name || D.challengeNames[s.tryGame])}</h2>${GameDemo.controller}</section>`;
    const practice = s.room !== 'live', path = s.tryGame ? '/try/' + s.tryGame : practice ? '/review' : '/';
    const address = (s.links?.[0] || location.origin) + path;
    return `<section class="panel qr-panel"><img src="/join.svg${practice ? '?room=' + e(s.room) : ''}" alt="QR code for the player lobby" width="112" height="112"><div><span class="kicker">Join on Wi-Fi</span><h2>${s.tryGame ? e(D.modes[s.tryGame]?.name || D.challengeNames[s.tryGame]) : 'Scan to play'}</h2><p>Connect to the host’s Wi-Fi, then scan or open</p><a class="local-address" href="${
        e(address)}">${e(address.replace('http://', ''))}</a>${
        s.links?.length > 1 ? `<details><summary>Other local addresses</summary>${
                                  s.links.slice(1).map(x => `<p>${e(x)}</p>`).join('')}</details>` :
                              ''}</div></section>`;
  }
  function roster(s, admin = false) {
    return `<section class="panel"><div class="panel-top"><h2>Players in the room</h2><span class="count">${
        s.roster.length} / 20</span></div>${
        s.roster.length ?
            `<div class="seat-grid">${
                s.roster
                    .map(
                        p => `<span class="seat">${avatar(p)}${e(p.name)}${
                            admin ? `<button class="seat-release" data-act="releaseSeat" data-arg="${
                                        e(p.id)}" aria-label="Release ${e(p.name)}’s seat">×</button>` :
                                    ''}</span>`)
                    .join('')}</div>` :
            '<p class="muted">The first name will appear here when someone joins.</p>'}</section>`;
  }
  function hostLobby(s) {
    return hero(true) +
        `<div class="dashboard"><div>${qr(s)}${
               roster(
                   s,
                   true)}</div><div><section class="panel readiness"><div class="panel-top"><h2>Family Trivia</h2>${
               icon('book', 22)}</div><div class="big-count">${
               s.questionCount}<span> / 21 questions</span></div><div class="meter"><i style="width:${
               Math.min(100, s.questionCount / 21 * 100)}%"></i></div><p>${
               s.questionCount >= 21 ?
                   'Ready for the family draw.' :
                   `${
                       21 -
                       s.questionCount} more private questions to unlock Trivia.`} The host sees the count.</p>${
               link(
                   'Join as a player', '/', 'secondary',
                   'phone')}</section></div></div>` +
        collection();
  }
  function playerLobby(s, ui) {
    if (!s.me)
      return hero() +
          `<div class="dashboard entry"><div>${entrance()}</div><div>${roster(s)}</div></div>` +
          collection();
    return `<div class="page-title"><span class="kicker">Family lobby</span><h1>Welcome, <em>${
        e(s.me.name)}.</em></h1><p>${
        s.me.seat ?
            'Your seat is saved. The host will choose the first game.' :
            'Your private notebook is ready. Take a seat when you’re here to play.'}</p></div><div class="two-tabs"><button data-act="panel" data-arg="play" class="${
        ui.tab !== 'questions' ?
            'active' :
            ''}">My seat</button><button data-act="panel" data-arg="questions" class="${
        ui.tab === 'questions' ? 'active' :
                                 ''}">Private trivia · ${s.ownQuestions?.length || 0}</button></div>${
        ui.tab === 'questions' ?
            questions(s) :
            `<div class="dashboard"><section class="panel"><h2>My player card</h2>
              <p class="seat">${s.me.portrait ? `<img class="rail-face" alt="" src="${e(U.faceURL(s, s.me))}">` : avatar(s.me)}<b>${e(s.me.name)}</b></p>
              <div class="actions">${btn('My picture', 'myPicture', {kind:'secondary',icon:'people'})}${
                s.me.seat ? btn('Release my seat','leaveSeat',{kind:'secondary'}) :
                btn('Take a seat','seat',{icon:'people',disabled:s.roster.length >= 20})}</div>${
                !s.me.seat && s.roster.length >= 20 ? '<p>All 20 seats are taken.</p>' : ''}</section>${roster(s)}</div>`}`;
  }
  function picker(s, role) {
    const can = (s.chooser === 'host' && (role === 'host' || role === 'review')) ||
        s.chooser === s.me?.id || s.canRelayPick;
    const who = s.chooser === 'host' ? 'The host' : name(s, s.chooser);
    return `<div class="page-title"><span class="kicker">Game ${s.played.length + 1} of ${Object.keys(D.modes).length}</span><h1>${
        s.canRelayPick ? `Enter ${e(who)}’s choice.` :
            can ? 'Pick the next game.' :
                  `${e(who)} ${who === 'You' ? 'are' : 'is'} choosing.`}</h1><p>${
        s.canRelayPick ? 'Their phone is disconnected. Ask which game they want and enter it here.' :
            can        ? 'Choose any unplayed game that’s ready.' :
                  'The room starts together when the game is chosen.'}</p></div><div class="pick-grid">${
        Object.entries(D.modes)
            .map(([id, m]) => {
              const played = s.played.includes(id), waiting = id === 'trivia' && s.questionCount < 21;
              return `<div class="pick-card ${played ? 'played' : ''}">${art(id)}<div><h2>${
                  e(m.name)}</h2><p>${e(m.description)}</p>${
                  played ? '<span class="locked">Already played</span>' :
                      waiting ?
                           `<span class="locked">Needs ${21 - s.questionCount} more questions</span>` :
                      can ? btn('Play ' + m.short, s.canRelayPick ? 'relayPick' : 'pick',
                                {arg: id, kind: 'secondary', arrow: true}) :
                            '<span class="chip">Ready</span>'}</div></div>`;
            })
            .join('')}</div>${
        s.me && !s.played.includes('trivia') ?
            `<details class="panel"><summary>Contribute private trivia · ${
                s.questionCount} saved</summary>${questions(s)}</details>` :
            ''}`;
  }
  function totalBoard(s) {
    const ids = [...s.roster].sort((a, b) => (s.totals[b.id] || 0) - (s.totals[a.id] || 0));
    let place = 1;
    return board(s, ids.map((p, i) => {
      if (i && s.totals[p.id] !== s.totals[ids[i - 1].id]) place = i + 1;
      return {id: p.id, place, points: s.totals[p.id] || 0};
    }));
  }
  function results(s) {
    const h = s.result, top = h.rows.filter(r => r.place === 1),
          me = h.rows.find(r => r.id === s.me?.id), names = top.map(r => name(s, r.id));
    const title = names.length > 3 ?
        `${names.length} players share first!` :
        `${names.join(' & ')} ${
            names.length === 1 ? (names[0] === 'You' ? 'win' : 'wins') : 'share first'}!`;
    const banner = `<section class="winner-banner theme-${D.modes[h.type].color}">${
        art(h.type)}<div><span class="kicker">${e(D.modes[h.type].name)} · Results</span><h1>${
        e(title)}</h1><p>${
        me ? `You placed ${ordinal(me.place)} and earned ${me.points} ${s.tryGame ? 'practice' : 'tournament'} points.` :
             s.tryGame ? 'Practice points are on the board.' : 'Tournament points are on the board.'}</p></div></section>`;
    if (s.role === 'tv')
      return banner +
          `<section class="panel broadcast-results"><div class="panel-top"><h2>Round standings</h2><span>${
                 s.tryGame ? 'Practice' : 'Game ' + s.played.length + ' of ' + Object.keys(D.modes).length}</span></div><ol class="broadcast-board">${
                 h.rows
                     .map(
                         r => `<li><span class="rank">${r.place}</span>${
                             avatar(s.roster.find(p => p.id === r.id))}<b>${
                             e(name(s, r.id))}</b><span>+${r.points}</span><strong>${
                             s.totals[r.id]} <small>total</small></strong></li>`)
                     .join('')}</ol></section>`;
    return banner +
        `<div class="dashboard"><section class="panel">${heading('', 'Round standings')}${
               board(s, h.rows, true)}</section><section class="panel">${
               heading('', s.tryGame ? 'Practice totals' : 'Tournament totals')}${totalBoard(s)}</section></div>`;
  }
  function final(s, role) {
    const mine = s.finalOrder.indexOf(s.me?.id);
    return `<section class="final-hero"><div class="final-spark">${
        icon('gift', 56)}</div><span class="kicker">The gift-opening order</span><h1>${
        e(name(s, s.finalOrder[0]))}<br><em>${
        name(s, s.finalOrder[0]) === 'You' ? 'open' : 'opens'} first.</em></h1><p>${
        mine >= 0 ? `Your gift slot is ${ordinal(mine + 1)}. ` :
                    ''}The tournament is complete.</p></section><section class="panel final-list">${
        heading('', 'Everyone’s turn')}${
        board(s, s.finalOrder.map((id, i) => ({id, place: i + 1, points: s.totals[id]})))}${
        role === 'host' ? btn('Prepare another tournament', 'newNight', {kind: 'secondary'}) :
                          ''}</section>`;
  }
  function reviewTools(s) {
    if (s.tryGame) {
      const playing = s.phase === 'game' || s.phase === 'playoff';
      return `<nav class="practice-tools" aria-label="Practice controls">${
        playing ? btn(s.phase === 'playoff' ? 'Finish challenge' : 'Advance phase', 'reviewFast', {kind:'small', arrow:true}) : ''}${
        btn(playing ? 'Restart' : 'Play again', 'reviewReplay', {kind:playing ? 'small' : 'primary', icon:'play'})}</nav>`;
    }
    return `<details class="review-tools" id="review-tools"><summary>${
        icon(
            'spark',
            16)} Rehearsal controls <span>19 simulated relatives</span></summary><div><p>Practice questions and scores stay in this room. Jump to any game or playoff.</p><div class="mini-actions">${
        Object.entries(D.modes)
            .map(([id, m]) => btn(m.short, 'reviewGame', {arg: id, kind: 'small'}))
            .join('')}${
            Object.entries(D.practicePlayoffs)
                .map(([slug, p]) => btn(D.challengeNames[slug], 'reviewPlayoff', {arg:p.players, kind:'small'}))
                .join('')}</div><div class="actions">${link('All practice games','/try','secondary','cards')}${btn('Cast photos', 'castPhotos', {kind:'secondary', icon:'people'})}${
            ['game', 'result', 'playoff', 'playoffResult'].includes(s.phase) ?
            btn('Advance this phase', 'reviewFast', {kind: 'secondary', arrow: true}) :
            ''}${
        s.phase !== 'choose' ? btn('Back to game selection', 'reviewMenu', {kind: 'secondary'}) :
                               ''}</div></div></details>`;
  }
  function body(s, ui, role) {
    let content = '';
    if (s.phase === 'lobby')
      content = role === 'host' ? hostLobby(s) :
          role === 'tv' ? qr(s) :
                          playerLobby(s, ui);
    else if (!s.me && role === 'play')
      content =
          hero() +
          `<div class="dashboard entry">${
              entrance()}<section class="panel"><h2>Game night is underway</h2><p>Use the browser with your original seat to reconnect. Private questions can still be added until Trivia starts.</p></section></div>`;
    else if (role === 'play' && s.me && !s.me.seat && s.phase !== 'lobby')
      content = Array.isArray(s.ownQuestions) ?
          questions(s) :
          `<section class="panel"><h1>The trivia draw is complete.</h1><p>Your contributions are saved on the laptop for the next tournament.</p></section>`;
    else if (s.phase === 'choose')
      content = picker(s, role);
    else if (s.phase === 'game')
      content = GiftViews.game(s, ui);
    else if (s.phase === 'result')
      content = results(s);
    else if (s.phase === 'playoff')
      content = GiftViews.playoffs(s, ui);
    else if (s.phase === 'playoffResult')
      content = GiftViews.playoffReport(s);
    else if (s.phase === 'final')
      content = final(s, role);
    if (role === 'host' && ['result', 'playoffResult'].includes(s.phase))
      content += `<div class="host-next">${btn('Continue', 'next', {arrow: true})}</div>`;
    if (role === 'review' && s.phase === 'choose') {
      const address = (s.links[0] || location.origin) + '/review';
      content +=
          `<section class="panel qr-panel review-pair"><img src="/join.svg?room=rehearsal" width="110" height="110" alt="QR code for this rehearsal">
      <div><span class="kicker">Phone controller</span><h2>Try it on your phone</h2><p>Scan on the same Wi-Fi. Both screens share your rehearsal seat.</p><a class="local-address" href="${
              e(address)}">${e(address.replace('http://', ''))}</a></div></section>`;
    }
    return (role === 'review' ? reviewTools(s) : '') + content;
  }
  return {body};
})();
