'use strict';
const C = require('./core'), G = require('./games'), P = require('./playoffs');
const Party = require('./party');
const {D, requireRule, available, ready, rank, groupsOf, shuffle, active, publicPerson} = C;
function launch(r, now) {
  requireRule(r.phase === 'lobby', 'The tournament has already started.');
  const ids = active(r);
  requireRule(ids.length >= 2 && ids.length <= 20, 'At least two players need to take a seat.');
  r.roster = ids;
  r.totals = Object.fromEntries(ids.map(id => [id, 0]));
  r.phase = 'choose';
  r.chooser = 'host';
  r.until = 0;
  r.note = 'The host picks the opener.';
}
function choose(r, id, now) {
  r.game = null;
  r.bracket = null;
  r.playoffs = null;
  r.phase = 'choose';
  r.chooser = id;
  r.note = '';
  r.until = 0;
  const left = available(r);
  if (left.length === 1 && ready(r, left[0])) G.begin(r, left[0], now);
}
function finishGame(r, now) {
  const g = r.game, rows = G.score(r);
  const result = {type: g.type, rows};
  r.history.push(result);
  r.played.push(g.type);
  for (const row of rows) r.totals[row.id] += row.points;
  r.phase = 'result';
  r.game = null;
  r.until = r.tryGame ? 0 : now + 7500;
}
function finishTournament(r, groups) {
  r.phase = 'final';
  r.until = 0;
  r.game = null;
  r.playoffs = null;
  r.bracket = null;
  r.finalOrder = groups.flat();
  r.finishedAt = Date.now();
}
function afterResult(r, now) {
  const left = available(r);
  if (!left.length) {
    const groups = groupsOf(rank(r.roster, id => [r.totals[id]]));
    if (groups.some(g => g.length > 1))
      P.start(r, 'gift', groups, now);
    else
      finishTournament(r, groups);
    return;
  }
  const winners = r.history.at(-1).rows.filter(row => row.place === 1).map(row => row.id);
  if (winners.length > 1 && left.length > 1) {
    P.start(r, 'pick', [winners], now);
    return;
  }
  choose(r, winners[0], now);
}
// Previously awarded points stay in totals even when a game leaves the schedule.
function restoreSchedule(r, now) {
  // An unfinished tray round has no stocking positions to resume.
  if (r.phase === 'game' && r.game?.trays) G.begin(r,'stocking',now);
  const pending = available(r);
  if (r.phase === 'result' && !C.modeIds.includes(r.history.at(-1).type)) {
    afterResult(r, now);
  } else if (r.phase === 'game' && !C.modeIds.includes(r.game.type)) {
    if (pending.length) choose(r, r.chooser || 'host', now);
    else afterResult(r, now);
  } else if (!pending.length && (r.phase === 'choose' || r.bracket?.purpose === 'pick')) {
    afterResult(r, now);
  }
}
function afterPlayoff(r, now) {
  const {groups, purpose, wave} = r.bracket;
  if (purpose === 'pick') {
    if (groups[0].length === 1)
      choose(r, groups[0][0], now);
    else
      P.start(r, 'pick', [groups[0]], now, wave + 1);
  } else if (groups.some(g => g.length > 1))
    P.start(r, 'gift', groups, now, wave + 1);
  else
    finishTournament(r, groups);
}
function tick(r, now = Date.now()) {
  if (r.phase === 'game' && now >= r.game.end) {
    if (G.advance(r, now)) finishGame(r, now);
    return true;
  }
  if (r.phase === 'result' && r.until && now >= r.until) {
    afterResult(r, now);
    return true;
  }
  if (r.phase === 'playoff') {
    if (P.finishReady(r, now)) {
      P.resolve(r, now);
      return true;
    }
    const stamp = r.playoffs.map(c => P.phase(c, now)).join();
    if (stamp !== r.playoffStamp) {
      r.playoffStamp = stamp;
      return true;
    }
  }
  if (r.phase === 'playoffResult' && r.until && now >= r.until) {
    afterPlayoff(r, now);
    return true;
  }
  if (r.phase === 'choose') {
    const left = available(r);
    if (left.length === 1 && ready(r, left[0])) {
      G.begin(r, left[0], now);
      return true;
    }
  }
  return false;
}
function reboot(r) {
  const prev = {people: r.people, questions: r.questions, serial: r.serial};
  Object.assign(r, C.fresh(r.practice), prev);
  r.bracket = null;
  r.playoffReport = null;
}
function action(r, p, a, host = false, now = Date.now()) {
  requireRule(a && typeof a.type === 'string', 'Choose an action.');
  const id = p?.id;
  if (r.tryGame && ['launch','pick','next','newNight'].includes(a.type))
    throw new C.RuleError('Use the practice controls for this game.');
  if (a.type === 'seat') {
    requireRule(p, 'Enter a name first.');
    C.seatPlayer(r, p);
    return;
  }
  if (a.type === 'leaveSeat') {
    requireRule(p && r.phase === 'lobby', 'Seats are locked during play.');
    p.seat = false;
    return;
  }
  if (a.type === 'question') {
    C.addQuestion(r, p, a);
    return;
  }
  if (a.type === 'removeQuestion') {
    const q = r.questions.find(q => q.id === a.id);
    requireRule(
        p && q?.owner === id && !r.played.includes('trivia') && r.game?.type !== 'trivia',
        'This draft cannot be removed.');
    r.questions = r.questions.filter(q => q.id !== a.id);
    return;
  }
  if (a.type === 'releaseSeat') {
    requireRule(
        host && r.phase === 'lobby' && r.people[a.id], 'Only the host can release an unused lobby seat.',
        403);
    r.people[a.id].seat = false;
    return;
  }
  if (a.type === 'launch') {
    requireRule(host, 'The host launches from the laptop.', 403);
    launch(r, now);
    return;
  }
  if (a.type === 'pick') {
    requireRule(
        r.phase === 'choose' && ((r.chooser === 'host' && host) || (id && r.chooser === id)),
        'The current winner chooses the next game.', 403);
    requireRule(available(r).includes(a.game), 'Choose an unplayed game.');
    G.begin(r, a.game, now);
    return;
  }
  if (a.type === 'next') {
    requireRule(host, 'Use the host laptop.', 403);
    if (r.phase === 'result')
      afterResult(r, now);
    else if (r.phase === 'playoffResult')
      afterPlayoff(r, now);
    else
      throw new C.RuleError('The round is still live.');
    return;
  }
  if (a.type === 'newNight') {
    requireRule(
        host && (r.phase === 'final' || r.practice), 'Finish this tournament before starting another.',
        403);
    reboot(r);
    return;
  }
  if (a.type.startsWith('review')) {
    requireRule(
        host && r.practice && p, 'Rehearsal controls work only in the separate review room.', 403);
    if (r.tryGame) {
      if (a.type === 'reviewFast')
        requireRule(r.phase === 'game' || r.phase === 'playoff', 'Choose Play again for another practice round.');
      else {
        requireRule(a.type === 'reviewReplay', 'Choose another room from All games.');
        const playoff = D.practicePlayoffs[r.tryGame];
        a = playoff ? {type:'reviewPlayoff', count:playoff.players} : {type:'reviewGame', game:r.tryGame};
      }
    }
    if (a.type === 'reviewFast') {
      if (r.phase === 'game') {
        if (G.advance(r, now)) finishGame(r, now);
      } else if (r.phase === 'result')
        afterResult(r, now);
      else if (r.phase === 'playoffResult')
        afterPlayoff(r, now);
      else if (r.phase === 'playoff')
        P.resolve(r, now);
      else
        throw new C.RuleError('Pick a game first.');
      return;
    }
    requireRule(
        ['reviewMenu', 'reviewGame', 'reviewPlayoff'].includes(a.type), 'Unknown rehearsal action.');
    if (a.type === 'reviewGame') requireRule(C.modeIds.includes(a.game), 'Choose a game.');
    if (a.type === 'reviewPlayoff')
      requireRule([2, 4, 6, 20].includes(Number(a.count)), 'Choose a playoff size.');
    reboot(r);
    p.seat = true;
    launch(r, now);
    if (a.type === 'reviewMenu') return;
    if (a.type === 'reviewGame') {
      G.begin(r, a.game, now);
    } else {
      const n = Number(a.count);
      const members = [id, ...r.roster.filter(x => x !== id)];
      const groups = [members.slice(0, n), ...members.slice(n).map(x => [x])];
      P.start(r, 'gift', groups, now);
    }
    return;
  }
  requireRule(p, 'Join with your name first.', 403);
  if (r.phase === 'game') {
    G.action(r, id, a, now);
    return;
  }
  if (r.phase === 'playoff') {
    P.action(r, id, a, now);
    if (P.finishReady(r, now)) P.resolve(r, now);
    return;
  }
  throw new C.RuleError('That round has finished.', 409);
}
function snapshot(r, id, role, host, now = Date.now(), links = []) {
  const player = role === 'play' || role === 'review' ? r.people[id] : null;
  const ids = active(r);
  const v = {
    now,
    room: r.tryGame ? 'try-' + r.tryGame : r.practice ? 'rehearsal' : 'live',
    ...(r.tryGame ? {tryGame:r.tryGame} : {}),
    phase: r.phase,
    revision: r.serial,
    role,
    isHost: host,
    roster: ids.map(x => {
      const member = publicPerson(r.people[x]);
      const face = r.people[x].portrait;
      if (face && role !== 'play') member.portrait = face.key;
      return member;
    }),
    played: r.played.filter(type => C.modeIds.includes(type)),
    questionCount: r.questions.length,
    chooser: r.chooser,
    until: r.until,
    totals: r.totals,
    history: r.history.filter(h => C.modeIds.includes(h.type)).map(h => ({type: h.type, rows: h.rows})),
    finalOrder: r.finalOrder,
    links,
    me: player ? {...publicPerson(player), seat: player.seat} : null
  };
  if (player?.portrait) v.me.portrait = player.portrait.key;
  if (player && (['lobby', 'choose'].includes(r.phase) || !player.seat) &&
      !r.played.includes('trivia') && r.game?.type !== 'trivia')
    v.ownQuestions = r.questions.filter(q => q.owner === player.id)
                         .map(({id, question, answer}) => ({id, question, answer}));
  if (r.phase === 'game') v.game = G.view(r, player?.id);
  if (r.phase === 'result') {
    const h = r.history.at(-1);
    v.result = {type: h.type, rows: h.rows};
  }
  if (r.phase === 'playoff') {
    v.purpose = r.bracket.purpose;
    v.challenges = P.view(r, player?.id, now);
  }
  if (r.phase === 'playoffResult') {
    v.purpose = r.bracket.purpose;
    v.reports = r.playoffReport;
  }
  return v;
}
function bots(r, now) {
  if (!r.practice) return false;
  let changed = false;
  const ids = r.roster.filter(id => r.people[id].bot);
  if (r.phase === 'choose' && ids.includes(r.chooser)) {
    const options = available(r).filter(id => ready(r, id));
    if (options.length) {
      G.begin(r, options[0], now);
      return true;
    }
  }
  if (r.phase === 'game' && r.game.part !== 'intro' && r.game.part !== 'reveal') {
    const g = r.game;
    const t = now - g.start;
    for (const [i, id] of ids.entries()) {
      let a;
      const delay = 1400 + i * 420;
      if (Party.has(g.type) && t > delay && !Object.hasOwn(g.answers,id))
        a = Party.bot(g,id,i);
      if (g.type === 'trivia' && g.part === 'answer' && t > delay && !Object.hasOwn(g.answers, id)) {
        const q = g.deck[g.index];
        a = {
          type: 'answer',
          value: (i + g.index) % 4 ? q.answer : q.choices.find(s => s !== q.answer) || 'Pass'
        };
      }
      if (g.type === 'stocking' && g.part === 'choose' && t > delay && !Object.hasOwn(g.answers,id)) {
        const followed = (i * 3 + g.index * 7) % 19 < 15 - g.index * 2;
        a = {type:'stocking', value:followed ? g.target : (g.target + 1 + i % (g.count-1)) % g.count};
      }
      if (a) {
        const seq = g.seq;
        G.action(r, id, {...a, tag: g.id + '-' + g.seq}, now);
        changed = true;
        if (g.seq !== seq) break;
      }
    }
  }
  if (r.phase === 'playoff') {
    for (const c of r.playoffs) {
      if (P.phase(c, now) !== 'play') continue;
      for (const [i, id] of c.ids.entries()) {
        if (!r.people[id].bot || Object.hasOwn(c.answers, id)) continue;
        let a;
        const t = now - c.recall;
        if (c.kind === 'silent') {
          if (!Object.hasOwn(c.starts, id) && t > 300 + i * 70)
            a = {type: 'silentStart'};
          else if (Object.hasOwn(c.starts, id) && now - c.starts[id] > 10600 + (i * 367) % 2900)
            a = {type: 'silentStop', value: now - c.starts[id]};
        } else if (t > 1700 + i * 300)
          a = c.kind === 'estimate' ? {type: 'estimate', value: c.ornaments.length + (i % 7) - 3} :
                                      {type: 'lineup', value: i % 3 ? c.order : shuffle(c.order)};
        if (a) {
          P.action(r, id, {...a, tag: c.id}, now);
          changed = true;
        }
      }
    }
    if (P.finishReady(r, now)) {
      P.resolve(r, now);
      changed = true;
    }
  }
  return changed;
}
module.exports = {
  restoreSchedule,
  launch,
  choose,
  finishGame,
  afterResult,
  afterPlayoff,
  finishTournament,
  tick,
  action,
  snapshot,
  bots
};
