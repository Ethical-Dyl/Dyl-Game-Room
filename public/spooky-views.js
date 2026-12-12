'use strict';
window.SpookyViews = (() => {
  const {e, icon, btn, link, avatar, ordinal} = U, games = SpookyGames;
  const art = (tile, label = '') => `<span class="spook-art tile-${tile}" ${
      label ? `role="img" aria-label="${e(label)}"` : 'aria-hidden="true"'}></span>`;
  const who = (s, id) => s.roster.find(p => p.id === id)?.name || 'Nobody';
  const tag = text => `<span class="arc-label">${e(text)}</span>`;
  function hub() {
    const demo = window.GameDemo;
    const photo = file => `<img src="/art/${e(file)}.jpg" alt="" decoding="async">`;
    const poster = (id, title, description, picture, format = '') => {
      const path = '/try/' + e(id);
      return `<article class="room-card room-${e(id)}"><div class="room-art" aria-hidden="true">${picture}</div>
        <div class="room-copy">${format ? `<small>${e(format)}</small>` : ''}<h3>${e(title)}</h3><p>${e(description)}</p></div>
        <div class="room-actions"><a class="room-play" href="${path}" aria-label="Play ${e(title)}">${icon('play', 15)} Play</a>
        <a class="room-tv" href="${path}/tv" aria-label="TV display for ${e(title)}">${icon('screen', 17)} TV display</a></div></article>`;
    };
    const shows = Object.entries(ShowData.games).map(([id, g]) =>
      poster(id, g.title, g.hook, photo(g.art), g.format));
    const studio = Object.entries(StudioData.games).map(([id, g]) =>
      poster(id, g.title, g.hook, `<span class="studio-art art-${e(id)}"></span>`, g.format));
    studio.push(poster('pit-party', PitData.title, PitData.hook, photo('pit-party'), 'Five grids of four'));
    studio.push(poster('reality-shift', 'Reality Shift', 'Pick a door in each dimension. Every door has a 10% chance of ending your run.', photo('reality-cover'), 'Two doors · One winner'));
    const family = Object.entries(GiftData.modes).map(([id, m]) =>
      poster(id, m.name, id === 'trivia' ? 'Try 21 Christmas questions with the rehearsal family.' : m.description, U.art(id)));
    const spooky = Object.entries(games).map(([id, g]) => poster(id, g.title, g.hook, art(g.tile), g.format));
    const playoffs = Object.entries(GiftData.practicePlayoffs).map(([id, p]) =>
      poster(id, GiftData.challengeNames[id], p.rules, `<span class="playoff-art practice-${e(id)}"></span>`, p.players + ' players'));
    const shelves = [
      ['shows', 'Game shows', demo ? 'Take a podium against two studio guests.' : 'Take a podium with up to 20 players. Studio guests will join a small room.', shows],
      ['studio', 'Party studio', demo ? 'Draw, race or jump between dimensions with computer guests.' : 'Draw, race or jump between dimensions with up to 20 players.', studio],
      ['tournament', 'Tournament games', 'Rehearse any tournament game with 19 simulated relatives.', family],
      ['arcade', 'Spooky arcade', demo ? 'Play against the house in three haunted rooms.' : 'Play solo or invite friends. Bots fill the open seats in each arena.', spooky],
      ['tiebreakers', 'Tiebreakers', 'Practice a gift-order playoff against simulated opponents.', playoffs]
    ];
    const total = shelves.reduce((sum, shelf) => sum + shelf[3].length, 0);
    return `<section class="library-hero" aria-labelledby="library-title">
      <img class="library-cover" src="/art/winter-theater.jpg" alt="" width="1672" height="941" fetchpriority="high">
      <div class="library-intro"><span class="library-edition">${icon('cards', 15)} ${total} games <i aria-hidden="true"></i> ${demo ? 'Solo demo' : 'Local Wi-Fi'}</span>
      <h1 id="library-title">The Game <em>Room.</em></h1>
      <p>${demo ? 'Play against bots in this tab. Open the TV display in another tab of the same browser.' : 'Pick a game on your phone. Open its TV display for everyone on the couch.'}</p></div></section>
      <nav class="library-jump" aria-label="Game categories">${shelves.map(([id, title, , cards]) =>
        `<a href="#${id}">${title}<span aria-hidden="true">${cards.length}</span></a>`).join('')}</nav>
      ${shelves.map(([id, title, note, cards]) =>
        `<section class="library-shelf" id="${id}" aria-labelledby="shelf-${id}"><header><h2 id="shelf-${id}">${title}</h2><p>${note}</p></header>
        <div class="room-grid">${cards.join('')}</div></section>`).join('')}`;
  }
  function join(s) {
    if (s.humans === 20)
      return `<p>All 20 seats are taken.</p>${
          link('Watch on TV', '/try/' + s.spooky + '/tv', 'secondary', 'screen')}`;
    const active = !['lobby', 'done'].includes(s.phase);
    return `<form id="arc-join" class="arc-join">${U.playerCard(s)}
      <div class="actions"><button class="btn primary" type="submit" value="play">${icon('play', 17)} ${
        active ? 'Take a bot seat' : 'Play now'}</button>
      ${
        s.phase === 'lobby' && !window.GameDemo ?
            '<button class="btn secondary" type="submit" value="wait">Join lobby first</button>' :
            ''}</div>
      <p>${
        active ?
            'You’ll take over that bot’s current turn and score.' :
            s.phase === 'done' ?
            'Play now starts a fresh run for this room.' :
            window.GameDemo ? 'Bots fill the other seats.' : 'Play now with bots or meet friends in the lobby.'}</p></form>`;
  }
  function joinAddress(s) {
    if (window.GameDemo) return GameDemo.controller;
    const url = (s.links[0] || location.origin) + '/try/' + s.spooky;
    return `<div class="arc-qr"><img width="96" height="96" src="/join.svg?room=${
        s.room}" alt="Scan to join this game"><div>${tag('On the same Wi-Fi')}<a href="${e(url)}">${
        e(url.replace('http://', ''))}</a></div></div>`;
  }
  const prizes = g => `<div class="arc-prizes">${g.prizes.map((prize,i) =>
    `<span>${icon(['spark','gift','trophy'][i], 14)}${e(prize)}</span>`).join('')}</div>`;
  function lobby(s, tv) {
    const g = games[s.spooky];
    const action = tv ? joinAddress(s) : s.me ?
        `<div class="actions">${btn('Start game', 'start', {icon:'play'})}</div>${joinAddress(s)}` : join(s);
    return `<section class="arc-lobby"><div class="arc-marquee">${art(g.tile)}
      <div>${tag(g.format)}<h1>${e(g.title)}</h1><p>${e(g.hook)}</p></div></div>
      <div class="arc-entry"><p class="arc-lesson">${e(g.control)}</p>${prizes(g)}
      ${action}<details><summary>Rules &amp; scoring</summary><p>${e(g.rules)}</p><p>${e(g.keyboard)}</p></details>
      </div></section>`;
  }
  function clock(s) {
    return `<span class="arc-clock">${icon('clock', 16)}<b data-clock="${s.end}"></b></span>`;
  }
  function head(s) {
    const g = games[s.spooky], mark = g.unit + ' ' + (s.round + 1) + ' / ' + g.rounds;
    return `<div class="arc-stagebar"><span>${art(g.tile)}<span><small class="arc-label">${
        e(mark)}</small><b>${e(g.short)}</b></span></span>${clock(s)}</div><div class="arc-countdown" aria-hidden="true"><i></i></div>`;
  }
  function field(s, tv) {
    if (!s.me && !tv)
      return join(s);
    const sound = '<button type="button" data-sound aria-pressed="false">Sound off</button>';
    const g = games[s.spooky],
          camera = tv ?
        `<div class="field-camera">${
              sound}<button type="button" data-camera="-1" aria-label="Previous arena">${
              icon('back', 17)}</button><button type="button" data-camera="1" aria-label="Next arena">${
              icon('arrow', 17)}</button></div>` :
        '';
    return `<section class="field-shell"><div class="field-banner"><strong class="field-score"></strong><span class="field-status"></span></div>
      <div class="field-board"><canvas class="arc-field" width="300" height="300" tabindex="${tv ? '-1' : '0'}" aria-label="${
        e(g.short)} playing field" aria-describedby="field-help">${e(g.control)}</canvas></div>
      <div class="field-bottom"><p id="field-help" class="field-hint" aria-live="polite"></p>${
        camera}</div></section>
      ${tv ? '' : prizes(g)}
      <div class="field-options">${
        tv ? '' :
             '<details><summary>Controls</summary><p>' + e(g.rules) + '</p><p>' + e(g.keyboard) +
                '</p></details>' + sound}</div>`;
  }
  function reveal(s, tv) {
    const g = games[s.spooky], high = Math.max(...s.gains),
          leaders = s.roster.filter(p => s.gains[p.icon] === high);
    const headline = s.spooky === 'manor' ? (s.firstEscape ? who(s, s.firstEscape) + ' escaped first!' : 'Time ran out at the manor') :
        high <= 0 ? 'A scoreless heat' :
        leaders.length === 1   ? leaders[0].name + ' takes the heat' :
                                 leaders.length + ' share the heat';
    const best = s.roster.slice().sort((a, b) => s.gains[b.icon] - s.gains[a.icon]).slice(0, 3);
    const crown = s.manorChampion ? `<p>${e(who(s, s.manorChampion))} won the manor crown · +${g.crownPoints} overall</p>` : '';
    return `<section class="heat-recap">${art(g.tile)}<div>${tag(g.unit + ' complete')}<h1>${
        e(headline)}</h1><p>${
        s.me ? 'Your heat · ' + s.gains[s.me.icon] + ' ' + (g.metric === 'points' && s.gains[s.me.icon] === 1 ? 'point' : g.metric) :
               'Best heat score · ' + high + ' ' + g.metric}</p>${crown}</div></section>
      <ol class="heat-podium">${
        best.map(
                p => `<li>${avatar(p)}<b>${e(p.name)}</b><strong>${s.gains[p.icon]} ${
                    e(g.metric)}</strong></li>`)
            .join('')}</ol>
      <p class="heat-next">${
        s.round + 1 === g.rounds ?
            'Final standings' :
            'Next ' + g.unit.toLowerCase()} in ${clock(s)}</p>${!tv && !s.me ? join(s) : ''}`;
  }
  function results(s, tv) {
    const g = games[s.spooky], leaders = s.standings.filter(r => r.place === 1);
    const title =
        leaders.length === 1 ? who(s, leaders[0].id) + ' wins!' : leaders.length + ' players share first!';
    const detail = s.manorChampion ? 'Includes the ' + g.crownPoints + '-point crown for escaping all three floors first.' :
        'Practice gift points use the family tournament’s tied-place rule.';
    const table = rows => `<table class="arc-table"><thead><tr><th>Place</th><th>Player</th><th>${
        e(g.metric)}</th><th>Gift pts</th></tr></thead>
      <tbody>${
        rows.map(
                row => `<tr class="${row.id === s.me?.id ? 'mine' : ''}"><td>${
                    ordinal(row.place)}</td><th scope="row">${e(who(s, row.id))}</th><td>${
                    row.score}</td><td>${row.points}</td></tr>`)
            .join('')}</tbody></table>`;
    return `<section class="arc-finale">${art(g.tile)}<div>${tag(g.short + ' · Final standings')}<h1>${
        e(title)}</h1><p>${leaders[0].score} ${
        g.metric} · ${detail}</p></div></section>
      ${
    !tv ? `<div class="actions">${s.me ? btn('Play again', 'start', {icon: 'play'}) : ''}${
              link('All games', '/try', 'secondary', 'cards')}</div>` :
          ''}
      ${
        !tv &&
        !s.me ? join(s) : ''}<section class="arc-panel arc-tables" aria-label="Final places">${
        tv ? table(s.standings.slice(0, 10)) + table(s.standings.slice(10)) : table(s.standings)}</section>`;
  }
  function rail(s, page) {
    const index = page % 4, metric = games[s.spooky].metric;
    return `<div class="rail-progress"><span>Spooky Arcade</span><b>${s.humans} ${
        s.humans === 1 ? 'person' : 'people'} · ${
        20 - s.humans} bots</b></div><div class="rail-heading"><h2>Overall standings</h2></div>
    <div class="arc-rail-head"><span>Place · Player</span><b>${e(metric)}</b></div><ol class="rail-rows">${
        s.standings.slice(6 * index, 6 * index + 6)
            .map(row => {
              const p = s.roster.find(p => p.id === row.id);
              return `<li><span class="rail-name"><i>${row.place}</i>${p.portrait ?
                    `<img class="rail-face" src="${e(U.faceURL(s,p))}" alt="">` : avatar(p)}<b>${
                  e(p.name)}</b></span><strong>${row.score}</strong></li>`;
            })
            .join('')}</ol><button id="rail-page" type="button" aria-label="Next standings page">Page ${
        index + 1} of 4 ${icon('arrow', 16)}</button>`;
  }
  return {hub, lobby, head, field, reveal, results, rail};
})();
