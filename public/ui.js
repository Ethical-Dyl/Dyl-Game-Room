'use strict';
const U = (() => {
  const e = v => String(v ?? '').replace(
      /[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;'}[c]));
  const paths = {
    gift:
        '<rect x="3" y="9" width="18" height="4" rx="1"/><path d="M5 13v8h14v-8M12 9v12M12 9C6 10 5 7 6 5c2-3 6 1 6 4Zm0 0c0-3 4-7 6-4 1 2 0 5-6 4Z"/>',
    arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
    back: '<path d="M20 12H5m6-6-6 6 6 6"/>',
    screen: '<rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 21h8m-4-3v3"/>',
    people:
        '<circle cx="10" cy="8" r="3"/><path d="M3 20v-2a7 7 0 0 1 14 0v2M16 5a3 3 0 0 1 0 6m2 3c2 1 3 3 3 6"/>',
    spark: '<path d="m12 2 2.3 7.7L22 12l-7.7 2.3L12 22l-2.3-7.7L2 12l7.7-2.3Z"/>',
    wifi:
        '<path d="M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0m-11 4a6 6 0 0 1 8 0"/><circle cx="12" cy="20" r="1"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/>',
    play: '<path d="m8 4 12 8-12 8Z"/>',
    close: '<path d="m5 5 14 14M19 5 5 19"/>',
    trophy:
        '<path d="M7 3h10v6a5 5 0 0 1-10 0ZM7 5H3v3a4 4 0 0 0 5 4m9-7h4v3a4 4 0 0 1-5 4m-4 2v5m-4 2h8"/>',
    cards: '<rect x="7" y="6" width="13" height="15" rx="2"/><path d="M4 17 2 4l13-2"/>',
    book: '<path d="M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3ZM12 6v15"/>',
    sound: '<path d="M3 10h4l5-5v14l-5-5H3Zm12-2a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
    chev: '<path d="m8 10 4 4 4-4"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 18h4"/>'
  };
  const icon = (name, size = 20) => `<svg aria-hidden="true" class="icon" width="${size}" height="${
      size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${
      paths[name] || paths.spark}</svg>`;
  const btn = (label, act, opts = {}) =>
      `<button type="button" class="btn ${e(opts.kind || 'primary')}" data-act="${e(act)}"${
          opts.arg !== undefined ?
              ` data-arg="${e(opts.arg)}"` :
              ''} ${opts.disabled ? 'disabled' : ''}>${opts.icon ? icon(opts.icon, 18) : ''}${e(label)}${
          opts.arrow ? icon('arrow', 17) : ''}</button>`;
  const link = (label, url, kind = 'secondary', ic = '', target = '') =>
      `<a class="btn ${e(kind)}" href="${e(url)}" ${target ? `target="${e(target)}"` : ''}>${
          ic ? icon(ic, 18) : ''}${e(label)}</a>`;
  const name = (s, id) => s.roster.find(p => p.id === id)?.name ?? 'Player';
  const art = (id, label = '') => `<span class="toy toy-${e(id)}" ${
      label ? `role="img" aria-label="${e(label)}"` : 'aria-hidden="true"'}></span>`;
  const initials = value => value.trim().split(/\s+/u).slice(0,2).map(word => Array.from(word)[0]).join('').toLocaleUpperCase();
  const avatar = (p) => `<span class="avatar av${(p?.icon ?? 0) % 7}" aria-hidden="true">${e(initials(p?.name || '?'))}</span>`;
  function playerCard(s) {
    if (window.GameDemo) return '<p>Solo demo · Your game stays in this tab.</p>';
    if (s.playerCard) return `<p>Playing as <strong>${e(s.playerCard.name)}</strong></p>`;
    const game = s.show || s.pit || s.reality || s.studio || s.spooky;
    return `<p><a href="/join?game=${e(game)}">Create a player card</a> or take a guest seat.</p>`;
  }
  const seat = (s, id) => s.roster.find(p => p.id === id);
  const faceURL = (s, p, key = p.portrait) => '/api/portrait?' + new URLSearchParams({room:s.room, id:p.id, v:key});
  const timer = end =>
      `<span class="clock">${icon('clock', 17)}<span data-clock="${Number(end)}">—</span></span>`;
  const ordinal = n =>
      `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({1: 'st', 2: 'nd', 3: 'rd'}[n % 10] || 'th')}`;
  const heading = (over, title, text = '') =>
      `<div class="section-head">${over ? `<span class="kicker">${e(over)}</span>` : ''}<h2>${
          e(title)}</h2>${text ? `<p>${e(text)}</p>` : ''}</div>`;
  const board = (s, rows, detail = false) => `<ol class="rank-list">${
      rows.map((r, i) => {
            const p = seat(s, r.id);
            return `<li class="${r.id === s.me?.id ? 'mine' : ''}"><span class="rank">${
                r.place ?? i + 1}</span>${avatar(p)}<span class="rank-name">${e(p?.name)}${
                r.id === s.me?.id ?
                    ' <small>You</small>' :
                    ''}${detail && r.detail ? `<em>${e(r.detail)}</em>` : ''}</span><strong>${
                e(r.points ?? s.totals[r.id] ?? 0)} <small>pts</small></strong></li>`;
          })
          .join('')}</ol>`;
  return {e, icon, btn, link, name, art, avatar, initials, playerCard, seat, faceURL, timer, ordinal, heading, board};
})();
window.U = U;

// Mobile Safari can leave the submit button behind its keyboard accessory bar.
window.visualViewport?.addEventListener('resize', () => {
  const view = window.visualViewport;
  const form = document.activeElement?.closest('.party-form,.entry-form,.tie-estimate form,.inline-form');
  const keyboard = window.innerHeight - view.height;
  const typing = form && view.scale === 1 && keyboard > 120;
  document.documentElement.style.paddingBottom = typing ? keyboard + 'px' : '';
  if (typing) requestAnimationFrame(() => {
    const bottom = form.getBoundingClientRect().bottom;
    const amount = bottom + 54 - view.height - view.offsetTop;
    if (amount > 0) window.scrollBy({top:amount,behavior:'instant'});
  });
});
