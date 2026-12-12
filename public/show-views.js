'use strict';
window.ShowViews=(()=>{
  const {e,icon,name,ordinal}=U, D=ShowData;
  const money=n=>(n<0?'−':'')+'$'+Math.abs(n).toLocaleString('en-US');
  const signed=n=>(n>0?'+':'')+money(n);
  const button=(label,act,kind='action',extra='')=>`<button type="button" class="${kind}" data-act="${act}" ${extra}>${e(label)}</button>`;
  const join=s=>`<form data-form="join">${U.playerCard(s)}<button class="action">Take a podium</button></form>`;
  const qr=s=>`<div class="qr"><img alt="Scan to join on your phone" src="/join.svg?room=${e(s.room)}"><div><strong>Scan to play</strong><span>${e((s.links[0]||location.origin)+'/try/'+s.show)}</span></div></div>`;
  const details=s=>`<details class="rules"><summary>How to play</summary><p>${e(D.games[s.show].rules)}</p></details>`;
  function lobby(s){
    const g=D.games[s.show], tv=s.role==='tv';
    const intro = s.show==='peppermint-spin' ?
      `<section class="festival"><div><p class="eyebrow">Holiday special</p><h1>${e(g.title)}</h1><p>${e(g.hook)}</p></div>${wheel({from:0,angle:0},false)}</section>` :
      `<section class="premiere"><img src="/art/${g.art}.jpg" alt=""><div><p class="eyebrow">Winter quiz night</p><h1>${e(g.title)}</h1><p>${e(g.hook)}</p><div class="quiz-bill"><span>4 categories</span><span>12 clues</span><span>1 final wager</span></div></div></section>`;
    return `${intro}
      <div class="lobby-floor"><section class="panel"><h2>${tv?'Join the show':s.me?'Your podium is ready':'Take a podium'}</h2>
      ${tv?window.GameDemo?.controller||qr(s):s.me?`<p>Welcome, <b>${e(s.me.name)}</b>. ${window.GameDemo?'Two studio guests will join you.':'Start once everyone has joined. Studio guests fill empty podiums up to three.'}</p>${button('Start the show','start')}`:
      s.humans===20?'<p>All 20 podiums are taken. You can watch on the TV display.</p>':window.GameDemo?join(s):`<p>Join from your phone, or play solo with two studio guests.</p>${join(s)}`}${details(s)}</section>
      <section class="panel cast"><h2>Contestants <small>${s.humans}/20</small></h2>${s.roster.length?`<ul>${s.roster.map(p=>`<li>${icon('people',16)} ${e(p.name)}</li>`).join('')}</ul>`:'<p>The first podium is open.</p>'}</section></div>`;
  }
  function standings(s,final=false,page=0){
    const own=s.standings.find(row=>row.id===s.me?.id), pages=!final&&s.role==='tv'&&s.standings.length>6;
    const list=final?s.standings:s.role==='tv'?s.standings.slice(page*6,page*6+6):s.standings.slice(0,3);
    if(!final&&own&&!list.includes(own))list.push(own);
    if(s.show==='aurora-quiz'&&!final){
      const active=s.phase==='pick'?s.control:s.phase.startsWith('final')?null:s.owner;
      return `<section class="scores quiz-scores" aria-label="Podium scores"><ol>${list.map(row=>{
        const player=U.seat(s,row.id),mine=row.id===s.me?.id;
        const face=player.portrait?`<img src="${e(U.faceURL(s,player))}" alt="">`:U.avatar(player);
        return `<li data-podium="${e(row.id)}" class="${mine?'mine ':''}${active===row.id?'active':''}">
          ${face}<span>${e(mine?'You':player.name)}</span><strong>${money(row.score)}</strong></li>`;
      }).join('')}</ol>${pages?`<small>${page*6+1}–${page*6+list.length} of ${s.standings.length}</small>`:''}</section>`;
    }
    return `<section class="scores ${final?'final-scores':''}"><h2>${final?'Final standings':'Podium scores'}${pages?` <small>${page*6+1}–${page*6+list.length} of ${s.standings.length}</small>`:''}</h2><ol>${list.map(r=>
      `<li data-podium="${e(r.id)}"${s.me?.id===r.id?' class="mine"':''}><span class="place">${e(ordinal(r.place))}</span><span>${e(name(s,r.id))}${s.me?.id===r.id?' <small>you</small>':''}</span><strong>${money(r.score)}</strong>${final?`<small>${r.points} gift pts</small>`:''}</li>`).join('')}</ol></section>`;
  }
  function finale(s){
    const first=s.standings.filter(r=>r.place===1), title=first.length===1?name(s,first[0].id)+' wins!':first.length+' share first place!';
    return `<section class="premiere finale"><img src="/art/${D.games[s.show].art}.jpg" alt=""><div><p class="eyebrow">${e(D.games[s.show].title)} · Final standings</p><h1>${e(title)}</h1><p>Winning score <strong>${money(first[0].score)}</strong></p></div></section>
      ${standings(s,true)}${s.role==='tv'?'':`<div class="panel">${s.me?button('Play again','start'):join(s)}</div>`}`;
  }
  const solveForm=(kind,label,max=100,paused=false)=>`<form data-form="${kind}" class="entry-form"><label for="entry">${e(label)}</label><div><input id="entry" name="answer" maxlength="${max}" autocomplete="off" autocapitalize="sentences" enterkeyhint="send" required><button class="action" ${paused?'disabled':''}>Submit</button></div></form>`;
  const who=(s,id)=>s.me?.id===id?'You':name(s,id);
  const wait=text=>`<p class="waiting">${e(text)}</p>`;
  const next=s=>s.me&&s.humans===1?button('Continue','next','quiet'):'';
  const clock=s=>`<span class="show-clock" role="timer">${icon('clock',17)} <b id="clock"></b></span>`;
  function letters(s,previous){
    const before=previous?.instance===s.instance&&previous?.round===s.round&&previous?.me?.id===s.me?.id?previous?.board:'';
    let position=0, flips=0;
    const parts=s.board.split(' ');
    const longest=Math.max(...parts.map(word=>word.length));
    const words=parts.map(word=>{
      const tiles=Array.from(word,char=>{
        const covered=char==='_', opened=!covered&&before?.[position]==='_';
        position++;
        if(!opened)return `<i class="tile${covered?' blank':''}">${covered?'':e(char)}</i>`;
        const delay=Math.min(flips++*48,400);
        return `<i class="tile flip" style="--delay:${delay}ms"><span class="tile-leaf"><b>${e(char)}</b></span></i>`;
      }).join('');
      position++;
      return `<span class="word">${tiles}</span>`;
    });
    return `<div class="letter-case" role="img" aria-label="${e(s.board.replaceAll('_','blank '))}"><div class="letter-field" style="--longest:${longest}">${words.join('')}</div></div>`;
  }
  const palette=['#d72952','#161933','#019589','#3456bd','#c64b1d','#923698','#33273e','#00839d','#b63564','#146850','#553baa','#1468aa'];
  function wheel(s,canSpin){
    const n=D.wedges.length,piece=360/n;
    const bulbs=Array.from({length:n*3},(_,i)=>`<i style="--a:${i*piece/3}deg;--beat:${i%3}"></i>`).join('');
    const fill=palette.map((c,i)=>`${c} ${i*piece}deg ${(i+1)*piece-0.6}deg,#f0cb78 ${(i+1)*piece-0.6}deg ${(i+1)*piece}deg`).join(',');
    const labels=D.wedges.map((v,i)=>{
      const a=i*piece*Math.PI/180,x=50+34*Math.sin(a),y=50-34*Math.cos(a);
      return `<span class="wedge-label ${typeof v==='string'?'special':''}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%;--rot:${i*piece}deg">${typeof v==='number'?v.toLocaleString('en-US'):e(v)}</span>`;
    }).join('');
    const pegs=D.wedges.map((_,i)=>`<i class="wheel-peg" style="--bearing:${piece*(i-.5)}deg"></i>`).join('');
    const spinning=s.phase==='spin', duration=spinning?s.end-s.since:0;
    const landed=s.spins&&!spinning?(typeof D.wedges[s.wedge]==='number'?'payout':'penalty'):'';
    return `<div class="wheel-wrap ${canSpin?'pull-wheel':''}" role="group" aria-label="Prize wheel"><div class="wheel-lights" aria-hidden="true">${bulbs}</div><div class="wheel-rim"${landed?` data-landed="${landed}"`:''}><div class="wheel-face ${spinning?'spinning':''}" style="background:conic-gradient(from -15deg,${fill});--from:${s.from}deg;--to:${s.angle}deg;--spin-time:${duration}ms;--lag:${-Math.max(0,s.now-s.since)}ms" aria-hidden="true">${labels}${pegs}</div></div><span class="pointer" aria-hidden="true"></span>
      ${canSpin?button('Spin','spin','hub-button','aria-label="Spin the wheel"')+'<span class="flick-hint" aria-hidden="true">Release!</span>':`<span class="hub-button fixed" aria-hidden="true">${icon('spark',24)}</span>`}</div>`;
  }
  function keyboard(chars,used,act){
    return `<div class="keys" aria-label="${act==='vowel'?'Buy a vowel':'Choose a letter'}">${[...chars].map(c=>button(c,act,'key',`data-letter="${c}" ${used.includes(c)?'disabled':''}`)).join('')}</div>`;
  }
  function wheelControls(s){
    const mine=s.me?.id===s.active,bonus=s.phase==='bonus';
    if(s.phase==='reveal')return `<h2>${s.winners?.length?(s.round===2?'Bonus winners!':'Puzzle solved!'):'Puzzle reveal'}</h2><p>${e(s.message)}</p>${s.round===2&&s.me?`<p>Your bonus <b>${money(s.winners.includes(s.me.id)?2000:0)}</b></p>`:''}${next(s)}`;
    if(bonus){
      if(!s.me)return `<h2>The bonus round</h2>${wait('Everyone gets the letters in '+D.bonus+'. Players choose four more letters on their phones.')}`;
      if(s.submitted)return `<h2>Solve locked in</h2>${wait('The board turns when everyone is in or time runs out.')}`;
      if(s.picks)return `<h2>Your bonus board</h2>${solveForm('solve','Solve for $2,000')}`;
      return `<h2>Choose your bonus letters</h2><p>The letters in <b>${e(D.bonus)}</b> are free. Pick three consonants and one vowel.</p>${keyboard(D.alphabet,D.bonus,'pickBonus')}<div class="bonus-choice"><output id="chosen">0 of 4 chosen</output>${button('Reveal my tiles','bonusLetters','action','disabled')}</div>`;
    }
    let title=s.phase==='spin'?'Wheel in motion':mine?(s.phase==='consonant'?'Call a consonant':'Your turn at the wheel'):name(s,s.active)+' has the wheel';
    let body=s.message?`<p class="cue">${e(s.message)}</p>`:'';
    if(mine&&s.phase==='turn'){
      if(s.wallet[s.active]>=250&&[...D.vowels].some(c=>!s.used.includes(c)))body+=`<h3>Buy a vowel <small>$250</small></h3>${keyboard(D.vowels,s.used,'vowel')}`;
      else body+=wait('Flick the rim or tap Spin.');
    }
    if(s.role==='tv'&&s.phase==='turn')body+=wait('Anyone can try a solve on their phone.');
    if(mine&&s.phase==='consonant')body+=keyboard([...D.alphabet].filter(c=>!D.vowels.includes(c)).join(''),s.used,'letter');
    const solve=!s.me?'':s.attempted?wait('Your next solve opens on the next turn.'):solveForm('solve',s.phase==='spin'?'Submit when the wheel stops':mine?'Solve the puzzle':'Beat the wheel with a solve',100,s.phase==='spin');
    return `<div class="wheel-cues"><h2>${e(title)}</h2>${body}</div>${solve}`;
  }
  function wheelStage(s,previous){
    const bonus=s.round===2;
    const landed=!!s.spins&&s.phase!=='spin', wedge=D.wedges[s.wedge];
    const canSpin=s.me?.id===s.active&&s.phase==='turn';
    const ticket=landed?`<small>Last spin</small><strong>${e(typeof wedge==='number'?money(wedge):wedge)}</strong>`:
      `<strong>${s.phase==='spin'?'Spinning…':'Ready to spin'}</strong>`;
    const label=bonus?'Bonus puzzle':'Puzzle '+(s.round+1)+' of 2';
    const called=s.used?`<p class="called">${bonus?'Given':'Called'} <b>${e(s.used.split('').join(' '))}</b></p>`:'';
    const picks=bonus&&s.picks?`<p class="called">Your picks <b>${e(s.picks.split('').join(' '))}</b></p>`:'';
    return `<div class="stagebar"><span>${label}</span><span class="show-title">${e(D.games[s.show].title)}</span>${clock(s)}</div>
      <div class="wheel-stage ${bonus?'bonus-stage':''}">
        <section class="board-side"><h1>${e(s.category)}</h1>${letters(s,previous)}<div class="letter-log">${called}${picks}</div></section>
        ${bonus?'':`<section class="spin-side">${wheel(s,canSpin)}<div class="wallet">
          <div class="wheel-ticket">${ticket}</div>
          <p class="puzzle-cash"><span>${e(who(s,s.active))}</span> <small>Puzzle cash</small> <b>${money(s.wallet[s.active])}</b></p>
        </div></section>`}
      </div>
      <div class="play-floor"><section class="panel controls">${wheelControls(s)}${bonus&&s.phase==='bonus'?`<div class="count">${s.count}/${s.roster.length} solves in</div>`:''}</section>${standings(s)}</div>`;
  }
  const symbols={
    'Holiday kitchen':'M6 14h11a4 4 0 1 0-1-8 5 5 0 0 0-9 0 4 4 0 0 0-1 8Zm0 0v6h11v-6M7 17h10',
    'Reel Christmas':'M2 4h20v16H2zM7 4v16M17 4v16M2 9h5M2 15h5M17 9h5M17 15h5M10 9l4 3-4 3z',
    'Winter science':'M12 2v20M4 7l16 10M4 17 20 7M9 4l3 3 3-3M9 20l3-3 3 3M4 11l4-1-1-4M17 18l-1-4 4-1M7 18l1-4-4-1M20 11l-4-1 1-4',
    'Name that place':'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13Zm3-13a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
    'Words at play':'M2 3h20v14H10l-6 4v-4H2zM6 8h12M6 12h8',
    'Music box':'M9 17V6l11-3v12M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm11-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM9 10l11-3'
  };
  const emblem=category=>symbols[category]?
    `<svg class="icon" aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="${symbols[category]}"/></svg>`:
    icon(category==='Toy cupboard'?'gift':'book',24);
  function board(s){
    const can=s.me?.id===s.control;
    const headers=s.categories.map(c=>`<div class="category">${emblem(c)}<b>${e(c)}</b></div>`);
    return `<div class="quiz-board" role="group" aria-label="Clue board">${headers.join('')}${s.cells.map((c,i)=>{
      const label=e(s.categories[c.column]+' for '+money(c.value));
      if(can&&!c.used)return `<button class="clue-cell" data-act="pick" data-cell="${i}" aria-label="${label}">${money(c.value)}</button>`;
      return `<span class="clue-cell ${c.used?'spent':''}" data-cell="${i}" aria-label="${label}${c.used?', played':''}">${c.used?icon('check',22):money(c.value)}</span>`;
    }).join('')}</div>`;
  }
  function wager(min,max,label){
    if(max===0)return '<form data-form="wager" class="entry-form"><input type="number" name="amount" value="0" hidden><button class="action">Lock $0 wager</button><p>You can still answer the final clue.</p></form>';
    const choices=[min,Math.floor(max/2),max];
    const shortcuts=`<div class="stakes">${choices.map((value,i)=>value<min||choices.indexOf(value)!==i?'':button(
      ['Minimum','Half','All in'][i]+' · '+money(value),'stake','quiet',`data-amount="${value}" aria-pressed="${value===min}"`)).join('')}</div>`;
    return `<form data-form="wager" class="entry-form"><label for="entry">${label} · ${money(min)}–${money(max)}</label>
      ${shortcuts}<div><input type="number" id="entry" name="amount" inputmode="numeric" min="${min}" max="${max}" step="1" value="${min}" required><button class="action">Lock wager</button></div></form>`;
  }
  function quizControls(s){
    const myTurn=s.me&&s.me.id===s.owner;
    const count=`<div class="count">${s.count}/${s.roster.length} ${s.phase==='finalWager'?'wagers':'responses'} in</div>`;
    if(s.phase==='pick')return `<h2>${s.me?.id===s.control?'Your pick':e(name(s,s.control))+' chooses'}</h2>`+
      wait(s.me?.id===s.control?'Tap a dollar amount to open a clue.':'Get ready to buzz when the clue lights up.');
    if(s.phase==='reading'||s.phase==='buzz'){
      const reading=s.phase==='reading',rebound=!!s.feedback;
      const title=reading?'Get ready':rebound?'Rebound':s.canBuzz?'Go!':'Buzzers open';
      const message=rebound?name(s,s.feedback.id)+' missed · '+signed(s.feedback.change):
        reading?'Wait for green, then buzz within 3 seconds.':s.canBuzz?'First buzz gets the floor.':'First buzzer gets the clue.';
      const pad=reading||s.canBuzz?button(reading?'Stand by':'Buzz in','buzz',reading?'buzzer standby':'buzzer',reading?'disabled':''):wait('You’ve had a try on this clue.');
      return `<div class="buzz-desk"><div role="status"><h2>${title}</h2>${wait(message)}</div>${s.me?pad:''}</div>`;
    }
    if(s.phase==='starWager')return `<h2>${myTurn?'Your wager':e(name(s,s.owner))+' is wagering'}</h2>${myTurn?wager(1,s.maxWager,'Choose your stake'):wait('Only the player who picked this clue can answer.') }`;
    if(['answer','starAnswer'].includes(s.phase))return `<h2>${myTurn?'You have the floor':e(name(s,s.owner))+' has the floor'}</h2>${myTurn?solveForm('answer',s.typing?'Finish your response':'Start typing for 20 extra seconds',120):wait('Waiting for their answer…')}`;
    if(s.phase==='reveal'){
      const f=s.feedback;
      const title=!f?'Time’s up':f.correct?'Correct!':f.guess?'Missed it':'Time’s up';
      return `<div class="quiz-verdict ${f?.correct?'right':''}"><div><h2>${title}</h2>${f?
        `<p>${e(who(s,f.id))} ${f.guess?'answered “'+e(f.guess)+'”':'ran out of time'} · <strong>${signed(f.change)}</strong></p>`:wait('No one buzzed in.')}</div>${next(s)}</div>`;
    }
    if(s.phase==='finalWager')return `<h2>Final wagers</h2>${s.me&&s.myWager==null?wager(0,s.maxWager,'Your private wager'):
      wait(s.me?'You locked in '+money(s.myWager)+'.':'Contestants wager before seeing the clue.')}${count}`;
    if(s.phase==='finalAnswer')return `<h2>Final responses</h2>${s.me&&!s.submitted?solveForm('answer','Your response for '+money(s.myWager),120):
      wait(s.me?'Your final response is locked.':'Everyone answers on their own phone.')}${count}`;
    return `<h2>Final wagers revealed</h2><ul class="wagers">${s.finalRows.map(row=>`<li class="${row.correct?'right':'miss'}"><span>${e(who(s,row.id))} <small>${e(row.guess||'No response')}</small></span><b>${icon(row.correct?'check':'close',15)} ${signed(row.change)}</b></li>`).join('')}</ul>${next(s)}`;
  }
  function answerGuide(s){
    if(!s.answerMask)return s.solution?`<p class="solution">${e(s.solution)}</p>`:'';
    const words=s.answerMask.split(/\s+/u), solution=s.solution?.normalize('NFC').split(/\s+/u);
    const counts=words.map(word=>word.split('_').length-1);
    const caption=words.length===1?'1 word':words.length+' words';
    const lengths=counts.length===1?String(counts[0]):counts.slice(0,-1).join(', ')+' and '+counts.at(-1);
    const accessible=solution?s.solution:`${caption}, ${lengths} ${counts.length===1&&counts[0]===1?'character':'characters'}`;
    let letter=0;
    const groups=words.map((word,index)=>{
      const glyphs=solution?.[index].match(/[\p{L}\p{N}]\p{M}*|./gu);
      const slots=Array.from(word,(char,i)=>{
        if(char!=='_')return `<i class="answer-punctuation">${e(char)}</i>`;
        const glyph=glyphs?`<b style="--delay:${Math.min(letter++*30,360)}ms">${e(glyphs[i])}</b>`:'';
        return `<i class="answer-slot">${glyph}</i>`;
      });
      return `<span class="answer-word">${slots.join('')}</span>`;
    });
    return `<div class="answer-guide"><span class="answer-caption" aria-hidden="true">${solution?'Correct response':caption}</span><div class="answer-words${solution?' solution':''}" role="img" aria-label="${e(accessible)}">${groups.join(' ')}</div></div>`;
  }
  function quizStage(s){
    const final=s.phase.startsWith('final'),pick=s.phase==='pick',cells=s.cells||[];
    const number=cells.filter(c=>c.used).length+(pick?1:0);
    const current=final?'Final round':'Clue '+number+' of '+cells.length;
    const label=final?'Aurora Finale':s.star?'Star Wager':money(s.value);
    const stake=s.star&&s.stake?`<p class="stake">${money(s.stake)} at stake</p>`:'';
    const screen=pick?board(s):`<section class="clue-screen ${s.star||final?'feature-clue':''}">
      <p class="eyebrow">${e(s.category)}${s.clue?' <b>'+e(label)+'</b>':''}</p>
      <h1${!s.clue&&(s.star||final)?' class="prize-title"':''}>${e(s.clue||label)}</h1>${answerGuide(s)}${stake}</section>`;
    return `<div class="stagebar"><span class="quiz-title">${e(D.games[s.show].title)}</span>
      <span class="quiz-progress">${e(current)}<span aria-hidden="true">${cells.map((_,i)=>`<i class="${i<number?'lit':''}"></i>`).join('')}</span></span>
      ${clock(s)}</div>
      <div class="quiz-stage">${screen}<div class="quiz-time" aria-hidden="true"><i></i></div></div>
      <section class="panel controls">${quizControls(s)}</section>${standings(s)}`;
  }
  return {lobby,finale,wheelStage,quizStage,standings};
})();
