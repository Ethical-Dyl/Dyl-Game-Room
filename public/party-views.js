'use strict';
window.PartyViews = (() => {
  const {e, icon, avatar, seat, name, faceURL, timer} = U;
  const number = n => n.toLocaleString('en-US');
  const amount = (g,value) => g.unit === 'year' ? String(value) : number(value)+' '+g.unit;
  const votes = n => n + (n === 1 ? ' vote' : ' votes');
  function person(s,id) {
    const p = seat(s,id);
    return p.portrait ? `<img src="${e(faceURL(s,p))}" alt="">` : avatar(p);
  }
  function intro(s) {
    const g = s.game;
    const steps = {
      hivemind: [
        ['Think alike','Send one short answer in each of five rounds.'],
        ['Find your swarm','Score up to 1,000 points for matching everyone else.'],
        ['Meet the hive',s.roster.length===2?'A secret house answer joins the two of you.':'A unique answer earns zero. Aim for the crowd.']
      ],
      ballpark: [
        ['Make a guess','Enter one whole number in each of five rounds.'],
        ['Get close','Earn up to 1,000 points. The closest guesses earn 250 extra.'],
        ['Double up','Both the score and the bonus double in the final round.']
      ],
      'fib-finder': [
        ['Plant a bluff','Invent a convincing answer. You get a new table each round.'],
        ['Spot the truth','Pick the real answer for 1,000 points.'],
        ['Fool the table','Each vote for your bluff pays 500, split if bluffs match. Round four pays double.']
      ]
    };
    return `<ol class="party-steps">${steps[g.type].map(([title,detail],i) =>
      `<li><b>${i+1}</b><div><strong>${title}</strong><p>${detail}</p></div></li>`).join('')}</ol>`;
  }
  function entry(g, double) {
    const numeric = g.type === 'ballpark', fib = g.type === 'fib-finder';
    const hint = numeric ? `The closest guesses earn ${double?'500':'250'} extra points.` :
        fib ? 'Make up an answer your table might believe.' : 'What will the others say? Try to match them.';
    const label = numeric ? (g.unit==='year'?'Your year':'Your estimate') : fib ? 'Your bluff' : 'Your answer';
    const unit = numeric && g.unit!=='year' ? g.unit : '';
    return `<form class="party-form" data-form="party" data-tag="${e(g.tag)}" autocomplete="off">
      <p>${hint}</p><label><input name="guess" required aria-label="${unit?label+' in '+e(unit):label}" placeholder="${label}" ${numeric ?
        'type="number" min="0" max="999999" inputmode="numeric" step="1"' : 'maxlength="40"'}>${
        unit?`<b>${e(unit)}</b>`:''}</label>
      <button class="btn primary">${icon('check',19)} Lock<span> ${numeric?'estimate':fib?'bluff':'answer'}</span></button></form>`;
  }
  function ballot(g) {
    return `<p>Which answer is true? Tap to vote.</p>
      <div class="fib-ballot">${g.choices.map((o,i) =>
        `<button class="fib-option" data-act="vote" data-arg="${i}" data-tag="${e(g.tag)}" ${o.own?'disabled':''}>
          <span>${'ABCDEF'[i]}</span><b>${e(o.text)}${o.own?'<small>Your bluff</small>':''}</b></button>`).join('')}</div>`;
  }
  function playing(s, player, double) {
    const g = s.game, vote = g.part==='vote', fib = g.type==='fib-finder', numeric = g.type==='ballpark';
    let controls;
    if (!player) {
      const hint = vote ? 'Pick the truth on your phone.' : fib ? 'Invent a believable answer on your phone.' :
          numeric ? (g.unit === 'year' ? 'Enter a year on your phone.' : `Enter your estimate in ${e(g.unit)}.`) :
          'Send one short answer. Try to match the room.';
      controls = `<p class="party-hint">${icon('phone',24)} ${hint}</p>`;
    } else if (g.mine!=null) {
      const guess = vote ? g.choices[g.mine].text : numeric ? amount(g,g.mine) : g.mine;
      controls = `<div class="party-lock" role="status">${icon('check',24)}<div><small>${
        vote?'Vote':numeric?'Estimate':fib?'Bluff':'Answer'} locked</small><strong>${e(guess)}</strong></div></div>`;
    } else controls = vote ? ballot(g) : entry(g, double);
    const progress = s.roster.map((_,i)=>`<i style="--seat:${i}"></i>`).join('');
    return controls+`<div class="party-progress">
      <div class="party-lights" aria-hidden="true">${progress}</div>
      <div><span><b data-live="locked"></b> of ${s.roster.length} ${vote?'voted':'answered'}</span>
      ${player?`<strong>${number(g.score)} points</strong>`:''}</div></div>`;
  }
  function hive(s,player) {
    const g = s.game, cards = player ? g.clusters : g.clusters.slice(0,6);
    if (!cards.length) return '<p>No answers this time.</p>';
    return `<div class="answer-board hive-board">${cards.map(c => {
      const own = c.ids.includes(s.me?.id), total = c.ids.length + Number(c.house);
      const faces = c.ids.slice(0,4).map(id =>
        `<span title="${e(name(s,id))}">${person(s,id)}</span>`).join('');
      return `<div class="board-tile uncover ${own?'matched':''}">
        <strong>${total}</strong><div><b>${e(c.label)}</b>${own?'<small>Your answer</small>':''}${c.house?'<small>Includes the house</small>':''}</div>
        <span class="matches">${faces}${c.ids.length>4?' +'+(c.ids.length-4):''}</span></div>`;
    }).join('')}</div>${g.clusters.length>cards.length?`<p>Plus ${g.clusters.length-cards.length} more answers</p>`:''}`;
  }
  function ballpark(s) {
    const g = s.game, closest = g.marks.filter(m=>m.closest);
    const tick = n => g.unit === 'year' ? n : number(n);
    const values = [g.answer,...g.marks.map(m=>m.value)];
    const low = Math.max(0, Math.min(...values)-1), high = Math.max(...values)+1;
    const position = n => 100*(n-low)/(high-low);
    const best = closest.length > 3 ? closest.length+' players' : closest.map(m=>m.id===s.me?.id?'You':name(s,m.id)).join(' & ');
    const guesses = [...new Set(closest.map(m=>tick(m.value)))].join(' & ');
    const lanes = [-10,-10,-10,-10];
    const pins = g.marks.map(m=>{
      const x = position(m.value);
      let row = lanes.findIndex(last=>x-last>5);
      if (row===-1) row = lanes.indexOf(Math.min(...lanes));
      lanes[row] = x;
      return `<i class="guess-pin ${m.closest?'closest':''} ${m.id===s.me?.id?'personal':''}"
        style="left:${x}%;bottom:${18+row*13}px" title="${e(name(s,m.id))} · ${tick(m.value)}"></i>`;
    });
    return `<div class="truth-banner uncover"><small>Actual answer</small><strong>${e(amount(g,g.answer))}</strong></div>
      <div class="estimate-scale" role="img" aria-label="Guesses from ${tick(low)} to ${tick(high)}. Gold marks the closest.">
        ${pins.join('')}
        <i class="true-pin" style="left:${position(g.answer)}%"></i></div>
      <div class="scale-labels"><span>${tick(low)}</span><span>${tick(high)}</span></div>
      <p class="nearest">${best ? `${icon('trophy')} Closest · ${e(best)} · ${guesses}` : 'No guesses this time.'}</p>`;
  }
  function fibs(s,player) {
    const g = s.game, options = player ? g.choices : g.bluffs.slice(0,4);
    return `<div class="truth-banner uncover"><small>The truth · ${g.found} of ${s.roster.length} found it</small><strong>${e(g.answer)}</strong></div>
      ${options.length?`<h3>${player?'Your table':'Most convincing bluffs'}</h3>`:'<p>Nobody fell for a player’s bluff.</p>'}
      <div class="answer-board fib-results">${options.map((o,i) => {
        const names = o.authors.map(id=>id===s.me?.id?'You':name(s,id)).join(' & ');
        return `<div class="board-tile uncover ${o.text===g.answer?'matched':''}"><div><b>${e(o.text)}</b>
          <small>${o.table?'Table '+o.table+' · ':''}${e(names || (o.text===g.answer?'Truth':'House bluff'))}${g.mine===i?' · Your pick':''}</small></div>
          <strong>${votes(o.votes)}</strong></div>`;
      }).join('')}</div>`;
  }
  function recap(s) {
    const g = s.game;
    let verdict;
    if (g.type==='hivemind') {
      const cluster = g.clusters.find(c=>c.ids.includes(s.me.id));
      const n = cluster ? cluster.ids.length + Number(cluster.house) - 1 : 0;
      verdict = !cluster ? 'No answer' : n ? `${n} ${n===1?'match':'matches'} for “${g.mine}”` : `Only you said “${g.mine}”`;
    } else if (g.type==='ballpark') {
      const m = g.marks.find(m=>m.id===s.me.id);
      verdict = !m ? 'No estimate' : m.error===0 ? 'Exactly right!' :
        `${amount(g,m.value)} · ${number(m.error)} too ${m.value>g.answer?'high':'low'}`;
    } else {
      const own = g.choices.find(o=>o.own);
      verdict = g.mine==null?'No vote':g.choices[g.mine].text===g.answer?'Found it!':'Fooled!';
      if (own) verdict += ` · Your bluff got ${votes(own.votes)}`;
    }
    return `<div class="party-pay" role="status"><div><strong>+${number(g.gain)}</strong> this round</div>
      <b>${number(g.score)} total</b><p>${e(verdict)}</p></div>`;
  }
  function game(s,player) {
    const g = s.game, mode = GiftData.modes[g.type], start = g.part==='intro', reveal = g.part==='reveal';
    const double = g.index+1===g.rounds && g.type!=='hivemind';
    const step = reveal?'Reveal':g.mine!=null?'Waiting':g.part==='vote'?'Vote':!start && g.type==='fib-finder'?'Write a bluff':'';
    const kicker = start ? mode.theme : `Round ${g.index+1} of ${g.rounds}${g.table?' · Table '+g.table:''}`;
    const action = double ? 'Double points' : step;
    let body;
    if (start) body = intro(s);
    else if (reveal) body = (player?recap(s):'') + ({hivemind:hive, ballpark, 'fib-finder':fibs})[g.type](s,player);
    else body = playing(s,player,double);
    return `<section class="party-round party-${e(g.type)} party-${e(g.part)}">
      <header class="party-scene"><span class="kicker">${e(kicker)}</span>
        ${start?`<h1>${e(mode.name)}</h1>`:`<strong>${e(mode.name)}</strong>`}
        <div class="party-clock">${start?'Starts in ':''}${timer(g.end)}${action?`<b>${action}</b>`:''}</div>
      </header>
      <div class="round-fuse" aria-hidden="true"></div>
      <div class="party-board">${start?'':`<h1>${e(g.question)}</h1>`}${body}</div></section>`;
  }
  return {game};
})();
