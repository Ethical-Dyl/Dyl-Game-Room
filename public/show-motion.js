'use strict';
const ShowMotion = (() => {
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The face uses ease-out cubic. Invert that curve to find when a brass peg reaches the pointer.
  function pegTimes(from, to, duration, sectors) {
    const step = 360 / sectors, half = step / 2;
    const first = (Math.floor((from - half) / step) + 1) * step + half;
    const times = [];
    for (let angle = first; angle < to; angle += step) {
      const distance = (angle - from) / (to - from);
      times.push(duration * (1 - Math.cbrt(1 - distance)));
    }
    return times;
  }

  function spin(main, s, pull, note) {
    const duration = s.end - s.since, age = Math.max(0, s.now - s.since);
    const from = s.from + pull;
    if (pull) main.querySelector('.wheel-face').style.setProperty('--from', from+'deg');
    const contacts = pegTimes(from, s.angle, duration, ShowData.wedges.length);
    const frames = [{offset: 0, transform: 'rotate(0deg)'}];
    let lastSound = -40;
    contacts.forEach((at, i) => {
      const previous = contacts[i - 1] ?? 0, next = contacts[i + 1] ?? duration;
      const lift = Math.min(42, (at - previous) * .48);
      const settle = Math.min(88, (next - at) * .46);
      for (const [time, angle] of [[at-lift, 0], [at, -17], [at+settle*.63, 3], [at+settle, 0]])
        frames.push({offset: time / duration, transform: `rotate(${angle}deg)`});
      if (at >= age && at - lastSound >= 32) {
        note(760, (at - age) / 1000, .033, .042);
        lastSound = at;
      }
    });
    if (!reduced()) {
      const pointer = main.querySelector('.pointer');
      pointer?.animate(frames, {duration, delay: -age});
    }
  }

  function capture(main, s, previous) {
    if (!previous || previous.instance !== s.instance || reduced()) return {};
    const spot = previous.phase === 'pick' && ['reading','starWager'].includes(s.phase)
      ? main.querySelector(`.clue-cell[data-cell="${s.cell}"]`)?.getBoundingClientRect() : null;
    const pull = s.phase === 'spin' ? parseFloat(main.querySelector('.wheel-face')?.style.getPropertyValue('--pull')) || 0 : 0;
    const ranks = new Map();
    if (s.phase !== 'done' && s.standings.some(row => row.score !== previous.standings.find(p => p.id === row.id)?.score)) {
      const list = main.querySelector('.scores ol');
      if (list) {
        const bounds = list.getBoundingClientRect();
        for (const row of list.children) {
          const rect = row.getBoundingClientRect();
          ranks.set(row.dataset.podium, {x: rect.left - bounds.left, y: rect.top - bounds.top});
        }
      }
    }
    return {spot, pull, ranks};
  }

  function openClue(panel, spot, value) {
    const target = panel.getBoundingClientRect();
    if (!spot.width || !target.width || spot.bottom < 0 || spot.top > innerHeight || target.top > innerHeight) return;
    const card = document.createElement('div');
    card.className = 'clue-flight';
    card.textContent = '$' + value;
    card.setAttribute('aria-hidden', 'true');
    Object.assign(card.style, {left: spot.left+'px', top: spot.top+'px', width: spot.width+'px', height: spot.height+'px'});
    document.body.append(card);
    const travel = `translate(${target.left-spot.left}px,${target.top-spot.top}px) scale(${target.width/spot.width},${target.height/spot.height})`;
    const animation = card.animate([
      {transform:'none', opacity:1}, {offset:.64, opacity:.94}, {transform:travel, opacity:0}
    ], {duration:420, easing:'cubic-bezier(.22,.75,.24,1)', fill:'both'});
    animation.onfinish = animation.oncancel = () => card.remove();
  }

  function celebrate(board) {
    for (let i=0;i<22;i++) {
      const fleck=document.createElement('i');
      fleck.className='prize-star';
      fleck.setAttribute('aria-hidden','true');
      fleck.textContent='✦';
      fleck.style.left=(5+i*43%90)+'%';
      board.append(fleck);
      const arc=fleck.animate([
        {transform:'translateY(0) rotate(0deg)',opacity:0},
        {transform:`translateY(-${40+i*17%75}px) rotate(100deg)`,opacity:1,offset:.38},
        {transform:'translateY(72px) rotate(230deg)',opacity:0}
      ],{duration:960+i*19,delay:260+i*23,easing:'ease-out'});
      arc.onfinish=arc.oncancel=()=>fleck.remove();
    }
  }

  function play(main, s, previous, captured, note) {
    if (s.phase === 'spin') spin(main, s, captured.pull || 0, note);
    if (s.show==='peppermint-spin' && previous && s.instance===previous.instance && s.now-s.since<900) {
      if (previous.phase==='spin') {
        const cash=s.phase==='consonant';
        note(cash?523:247,0,.16,.08);
        note(cash?784:165,.085,.2,.085);
      }
      if (s.phase==='turn' && s.lastLetter && s.used!==previous.used) {
        const hits=main.querySelectorAll('.tile.flip').length;
        if (!hits) note(196,0,.23,.075);
        for (let i=0;i<hits;i++) note(660+i*82,.14+i*.05,.19,.065);
      }
    }
    if (reduced()) return;
    if (!previous) {
      if (s.phase === 'lobby') main.querySelector('.premiere>div')?.animate(
        [{opacity:0, transform:'translateY(9px)'}, {opacity:1, transform:'none'}], {duration:480, easing:'ease-out'});
      return;
    }
    if (previous.instance !== s.instance || previous.tag === s.tag) return;
    if (captured.spot) openClue(main.querySelector('.clue-screen'), captured.spot, s.value);
    if (previous.phase === 'spin' && s.spins === previous.spins && s.round === previous.round)
      main.querySelector('.wheel-ticket')?.classList.add('landed');
    if (s.show === 'peppermint-spin') {
      const board=main.querySelector('.letter-case');
      if (s.round !== previous.round) board?.classList.add('puzzle-entry');
      if (s.phase==='reveal' && s.winners.length) celebrate(board);
      if (s.phase==='turn' && s.wallet[s.active] > previous.wallet?.[s.active])
        main.querySelector('.puzzle-cash')?.classList.add('cash-hit');
    } else if (s.phase==='reveal' && s.feedback?.correct) {
      celebrate(main.querySelector('.clue-screen'));
    }
    if (s.phase==='done') celebrate(main.querySelector('.finale'));
    if (s.show === 'aurora-quiz' && s.phase === 'pick') {
      main.querySelectorAll('.clue-cell:not(.spent)').forEach((cell,i) => {
        cell.animate([{transform:'perspective(430px) rotateX(42deg) scale(.94)',filter:'brightness(1.6)'}, {transform:'none',filter:'none'}],
          {duration:280, delay:i*24, easing:'ease-out'});
      });
    }
    if (s.phase === 'buzz') main.querySelector('.buzzer')?.classList.add('open');
    if (['reveal','finalReveal'].includes(s.phase)) main.querySelector('.answer-guide')?.classList.add('unveiling');
    if (s.phase === 'finalReveal') main.querySelectorAll('.wagers li').forEach((row,i) => {
      row.animate([{opacity:0, transform:'translateY(10px)'}, {opacity:1, transform:'none'}],
        {duration:300, delay:360+i*70, fill:'backwards', easing:'ease-out'});
    });
    if (s.phase === 'done') main.querySelector('.finale')?.classList.add('winner-entry');
    if (!captured.ranks?.size) return;
    const list = main.querySelector('.scores ol');
    if (!list) return;
    const bounds = list.getBoundingClientRect();
    for (const row of list.children) {
      const id = row.dataset.podium, origin = captured.ranks.get(id);
      if (!origin) continue;
      const rect = row.getBoundingClientRect(), dx = origin.x - (rect.left-bounds.left), dy = origin.y - (rect.top-bounds.top);
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) row.animate([{transform:`translate(${dx}px,${dy}px)`}, {transform:'none'}],
        {duration:340, easing:'cubic-bezier(.2,.72,.18,1)'});
      if (s.standings.find(r=>r.id===id)?.score !== previous.standings.find(r=>r.id===id)?.score)
        row.querySelector('strong').classList.add('score-settled');
    }
  }
  return {capture, play, pegTimes};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ShowMotion;
