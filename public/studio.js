'use strict';
(function(){
  const {fetch, EventSource} = window.GameDemo || window;
  const [,slug,display] = location.pathname.split('/').filter(Boolean);
  const game = StudioData.games[slug], tv = display === 'tv', role = tv ? 'tv' : 'play';
  const route = '/try/' + slug, api = name => '/api/' + name + '?room=studio-' + slug + '&role=' + role;
  const {e,icon,btn,link,name,timer} = U;
  const main = document.getElementById('main'), connection = document.getElementById('connection'), notice = document.getElementById('notice');
  const draftKey = 'gift-studio-' + slug;
  let state, stream, layout = '', pad, offset = 0, busy = false, toast, pendingDraft = null, saving = false;
  let galleryPage = 0, pageSince = 0;
  document.title = game.title + (tv ? ' · TV' : '') + ' · The Gift Games';
  document.getElementById('top').innerHTML = `<div class="nav-inner"><a class="brand" href="/try"><span class="brand-icon">${icon('spark',23)}</span> Party Studio</a><nav aria-label="Game navigation">${
    link('All games','/try','nav-link','cards')}${link(tv?'Controller':'TV display',route + (tv?'':'/tv'),'nav-link',tv?'phone':'screen',tv?'':'studio-tv')}</nav></div>`;
  function tell(message) {
    notice.textContent = message; notice.classList.add('visible'); clearTimeout(toast);
    toast = setTimeout(() => notice.classList.remove('visible'), 3800);
  }
  function remember(value) {
    if (!state?.me || window.GameDemo) return;
    try { sessionStorage.setItem(draftKey,JSON.stringify({tag:state.tag,id:state.me.id,value})); } catch {}
  }
  function recalled(fallback) {
    if (window.GameDemo) return fallback;
    try {
      const d = JSON.parse(sessionStorage.getItem(draftKey));
      if (d?.tag === state.tag && d.id === state.me?.id) return d.value;
    } catch {}
    return fallback;
  }
  const drawingURL = key => api('sketch.svg') + '&card=' + encodeURIComponent(key);
  const waiting = str => `<p class="waiting" role="status">${e(str)}</p>`;
  function form(s) {
    return `<form class="join-form" id="join">${U.playerCard(s)}<button class="btn primary" type="submit">${icon('people',18)} Take a seat</button></form>`;
  }
  function lobby(s) {
    const address = (s.links[0] || location.origin) + route;
    const action = tv ? window.GameDemo?.controller || `<div class="join-tv"><img src="/join.svg?room=${e(s.room)}" alt="QR code to join ${e(game.title)}"><div><h2>Scan to take a seat</h2><p class="qr-address">${e(address)}</p></div></div>`
      : s.me ? `<h2>You're in, ${e(s.me.name)}.</h2><p>${window.GameDemo?'Two studio guests will join you.':'Start when everyone playing has taken a seat. With fewer than three people, studio guests fill the table.'}</p><div class="lobby-actions">${btn('Start game','start',{icon:'play'})}</div>`
      : `<h2>Take a seat</h2><p>${window.GameDemo?'Draw and vote with two studio guests.':'Everyone opens this room on the same Wi-Fi. You can also play solo with two studio guests.'}</p>${form(s)}`;
    return `<div class="sketch-cover"><span>Christmas art club</span><h1>Sketch <em>&amp;</em> Spot</h1><p>${e(game.hook)}</p></div>
      <div class="studio-content">${action}<p class="progress-line" id="lobby-count"></p><ul class="players" id="players"></ul><p class="scoring-note">${e(game.rules)}</p></div>`;
  }
  function header(s, label, title) {
    return `<div class="stagebar"><span>Sketch &amp; Spot</span><b>${s.round===2?'Round 3 · 2× points':'Round '+(s.round+1)+' / 3'}</b>${s.end?timer(s.end):''}</div>
      <div class="brief"><div class="kicker">${e(label)}</div><h1 class="stage-title">${e(title)}</h1></div>`;
  }
  function gallery(s, reveal) {
    if (!s.gallery.length) return waiting('The gallery is empty this round.');
    const cards = reveal ? [...s.gallery].sort((a,b)=>b.votes-a.votes) : s.gallery;
    const pages = tv ? Math.ceil(cards.length / 10) : 1;
    const visible = pages > 1 ? cards.slice(galleryPage*10,galleryPage*10+10) : cards;
    const best = reveal && cards[0].votes;
    return `${pages>1?`<p class="gallery-page">Gallery ${galleryPage+1} of ${pages} · ${cards.length} drawings</p>`:''}<div class="wall ${cards.length >= 7 ? 'big' : ''}" style="--columns:${Math.min(visible.length,visible.length>6?5:visible.length>3?3:visible.length)}">${visible.map((entry,i) => {
      const own = s.me?.own === entry.key, chosen = s.me?.vote === entry.key;
      const number = s.gallery.findIndex(item=>item.key===entry.key)+1;
      const winner = best>0 && entry.votes===best;
      const label = reveal ? `${entry.votes} ${entry.votes===1?'vote':'votes'} · +${s.gains[entry.artist]} pts` :
        own ? 'Your drawing' : chosen ? 'Your pick' : s.me && !s.me.vote ? 'View & vote' : '';
      const caption = reveal ? own?'You':name(s,entry.artist) : 'Drawing '+number;
      const inside = `<img src="${e(entry.image || drawingURL(entry.key))}" alt="Drawing ${number} for ${e(s.prompt)}"><span><b>${winner?icon('trophy',17)+' ':''}${e(caption)}</b>${e(label)}</span>${reveal && chosen?'<small>Your pick</small>':''}`;
      const style=`class="card ${chosen?'chosen':''} ${winner?'favorite':''}" style="--i:${i}"`;
      return !reveal && s.me && !own && !s.me.vote ?
        `<button ${style} type="button" data-preview="${e(entry.key)}">${inside}</button>` : `<div ${style}>${inside}</div>`;
    }).join('')}</div>`;
  }
  function sketchPad() {
    const swatches = StudioData.inks.map(([label,color],i) => {
      const eraser = label==='Eraser';
      return `<button class="pencil ${eraser?'eraser':''}" type="button" data-ink="${i}" aria-label="${e(label)}" title="${e(label)}" aria-pressed="${i===0}" style="--pencil:${color}">${eraser?'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 15 14 3l7 7-10 11H8zM8 10l7 7m-5 4h12"/></svg>':''}</button>`;
    }).join('');
    const brushes = StudioData.widths.map((width,i) =>
      `<button type="button" data-size="${i}" aria-label="${['Fine','Medium','Bold'][i]} tip" aria-pressed="${i===1}" style="--nib:${Math.round(width*1.9)+2}px"></button>`).join('');
    const historyIcon = '<svg class="icon" aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4 3 10l6 6M3 10h11a6 6 0 0 1 6 6v3"/></svg>';
    return `<div class="sketch-pad"><div class="art-paper"><canvas id="paper" tabindex="0" width="900" height="600" aria-label="Drawing paper. Drag to draw. With a keyboard, use arrows to move and Space to lower or lift the pencil."></canvas>
      <i id="nib" hidden></i><div class="pencil-label"><b id="tool-name" role="status"></b>
      <label>Ink <span id="ink-percent"></span><progress id="ink-left" max="100" value="100"></progress></label></div></div>
      <div class="drawing-tools"><div class="pencils" role="group" aria-label="Pencil colors and eraser">${swatches}</div>
      <div class="brushes" role="group" aria-label="Brush size">${brushes}</div>
      <div class="history"><button type="button" id="undo">${historyIcon} Undo</button><button type="button" id="redo">${historyIcon} Redo</button></div></div>
      <button type="button" class="btn primary" data-act="draw" id="hang" disabled>${icon('check',18)} Hang my drawing</button></div>`;
  }
  function sketch(s) {
    if (s.phase === 'draw') {
      const busy = `<div class="art-wait"><div class="sample-art" aria-hidden="true"></div>${waiting(s.me?'Your drawing is hung. The gallery opens when everyone finishes.':'Pencils out! Draw on your phone. Everyone’s art stays secret until the gallery opens.')}</div>`;
      return header(s,'Draw this',s.prompt) + (s.me&&!s.me.ready?sketchPad():busy);
    }
    if (s.phase === 'vote') return header(s,'Blind gallery',s.prompt) +
      `<p>${s.me?.vote?'Your vote is in.':s.me?'Tap a drawing to see it up close and vote.':'Pick a favorite on your phone.'}</p><div id="gallery">${gallery(s,false)}</div>
        ${s.me&&!s.me.vote?`<dialog id="preview" aria-labelledby="preview-title">
          <div class="preview-head"><button type="button" data-browse="-1" aria-label="Previous drawing">${icon('back')}</button>
          <h2 id="preview-title"></h2><button type="button" data-browse="1" aria-label="Next drawing">${icon('arrow')}</button></div>
          <img alt=""><div><button type="button" class="btn secondary" data-act="back">Back</button>${timer(s.end)}
          <button type="button" class="btn primary" data-vote="">Vote for this</button></div></dialog>`:''}`;
    const best = Math.max(0,...s.gallery.map(item=>item.votes));
    const favorites = s.gallery.filter(entry=>best && entry.votes===best);
    const winner = favorites.length===1 ? favorites[0] : null;
    const label = winner ? winner.key===s.me?.own?'Your drawing won!':name(s,winner.artist)+' wins the round!' :
      favorites.length ? favorites.length+' drawings tied for first!' : 'Gallery reveal';
    return header(s,'Gallery reveal',label) + `<p>${e(s.prompt)}</p><div id="gallery">${gallery(s,true)}</div>`;
  }
  function finale(s) {
    const winners = s.standings.filter(r=>r.place===1);
    const title = winners.length===1 ? name(s,winners[0].id)+' wins!' : `${winners.length} players share first!`;
    const table = rows => `<table class="leader-table"><thead><tr><th>Place</th><th>Player</th><th>Game score</th><th>Gift pts</th></tr></thead><tbody>${rows.map(r=>
      `<tr class="${s.me?.id===r.id?'mine':''}"><td>${e(U.ordinal(r.place))}</td><th scope="row">${e(name(s,r.id))}</th><td>${r.score}</td><td>${r.points}</td></tr>`).join('')}</tbody></table>`;
    const boards = tv && s.standings.length>10 ? `<div class="final-boards">${table(s.standings.slice(0,10))}${table(s.standings.slice(10))}</div>` : table(s.standings);
    return header(s,'Final standings',title) + `<p>Game scores decide places. Tied places share the same practice gift points.</p>${boards}
      ${tv?'':s.me?`<div class="lobby-actions">${btn('Play again','start',{icon:'play'})}</div>`:form(s)}`;
  }
  function rail(s, page) {
    const rows = s.standings.length ? s.standings : s.roster.map(p=>({id:p.id,score:0}));
    const pages = Math.max(1, Math.ceil(rows.length/6)), index = page % pages;
    return `<div class="rail-progress">Party studio · ${s.humans}/20 seats</div><div class="rail-heading"><h2>${s.phase==='lobby'?'In the studio':'Game scores'}</h2></div>
      <ol class="rail-rows">${rows.slice(index*6,index*6+6).map(r=>`<li><span>${e(name(s,r.id))}</span><b>${r.score}</b></li>`).join('')}</ol>
      ${pages>1?`<button type="button" id="rail-page">Page ${index+1} of ${pages}</button>`:''}`;
  }
  function clocks() {
    if (!state?.end) return;
    const left = Math.max(0,Math.ceil((state.end-Date.now()-offset)/1000));
    for (const label of main.querySelectorAll('[data-clock]')) {
      label.textContent = left+'s';
      label.parentElement.classList.toggle('urgent',left<=10 && state.phase!=='reveal');
    }
    if (tv && state.gallery?.length>10 && Date.now()-pageSince>=4000) {
      const wall = document.getElementById('gallery');
      if (wall) {
        galleryPage = (galleryPage+1) % Math.ceil(state.gallery.length/10); pageSince=Date.now();
        wall.innerHTML = gallery(state,state.phase==='reveal');
      }
    }
  }
  function accept(s) {
    if (state?.instance===s.instance && state.revision > s.revision) return;
    state = s; offset = s.now-Date.now();
    document.body.className = `arcade studio theme-${slug} phase-${s.phase}${tv?' view-tv':''}`;
    const key = [s.instance,s.tag,s.me?.id,s.me?.ready,s.me?.vote,s.humans===1&&s.phase==='reveal'].join('|');
    if (layout !== key) {
      layout = key; pad?.close(); pad = null;
      galleryPage = 0; pageSince = Date.now();
      const gameView = s.phase==='done' ? finale : sketch;
      let content = s.phase==='lobby'?lobby(s):`<div class="studio-content">${gameView(s)}<p class="progress-line" id="progress"></p>${
        s.phase==='reveal'&&s.humans===1&&s.me?btn(s.round+1===game.rounds?'See final standings':'Next round','next',{kind:'secondary',icon:'arrow'}):''}</div>`;
      main.innerHTML = `<section class="studio-panel stage-enter">${content}</section>${s.me?`<div class="studio-tools"><span>Playing as ${e(s.me.name)}</span><button type="button" data-act="leave">Leave seat</button></div>`:''}`;
      window.scrollTo(0,0);
      if (document.getElementById('paper')) pad=StudioControls.paper(recalled(s.me.strokes),queueDraft,tell);
    }
    if (s.phase === 'lobby') {
      document.getElementById('lobby-count').textContent = `${s.humans} of 20 seats taken`;
      document.getElementById('players').innerHTML = s.roster.map(p=>`<li>${e(p.name)}</li>`).join('');
    }
    const progress = document.getElementById('progress');
    if (progress) {
      const action = {draw:'drawings hung',vote:'votes in'}[s.phase];
      progress.textContent = action ? `${s.count} of ${s.expected} ${action}` : '';
    }
    if (tv) Broadcast.update(s,rail);
    clocks();
  }
  function connect() {
    stream?.close();
    const source = new EventSource(api('events')); stream=source;
    source.onmessage = event => { if (stream===source) { connection.textContent=''; accept(JSON.parse(event.data)); } };
    source.onerror = () => { if (stream===source) connection.textContent='Reconnecting to the studio laptop…'; };
  }
  async function send(data) {
    const res = await fetch(api('action'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
    if (res.status===204) return;
    const s=await res.json();
    if (!res.ok) throw Error(s.error||'The laptop could not confirm that move.');
    return s;
  }
  function queueDraft(strokes) {
    remember(strokes);
    pendingDraft={type:'draft',tag:state.tag,strokes:strokes.map(([ink,xy,size=1])=>[ink,[...xy],size])};
    if (!saving) void flushDraft();
  }
  async function flushDraft() {
    saving=true;
    while (pendingDraft) {
      const draft=pendingDraft; pendingDraft=null;
      if (state.tag!==draft.tag || state.me?.ready) continue;
      try { await send(draft); }
      catch { if (state.tag===draft.tag && !state.me?.ready) connection.textContent='Sketch kept on this phone. Hang it to submit.'; }
    }
    saving=false;
  }
  async function act(data) {
    if (busy || tv) return;
    busy=true;
    const membership = data.type==='join'||data.type==='leave';
    if (membership) { stream?.close(); stream=null; }
    try { accept(await send({...data,tag:state.tag})); }
    catch (err) {
      tell(err.message);
      try { const res=await fetch(api('state')); if (res.ok) accept(await res.json()); } catch {}
    } finally { busy=false; if (membership) connect(); }
  }
  main.addEventListener('submit',ev=>{
    ev.preventDefault();
    if (ev.target.id==='join') void act({type:'join'});
  });
  main.addEventListener('click',ev=>{
    let button=ev.target.closest('button');
    if (!button || button.disabled) return;
    if (button.dataset.preview || button.dataset.browse) {
      const modal=document.getElementById('preview');
      const cards=[...main.querySelectorAll('[data-preview]')];
      if (button.dataset.browse) {
        const current=cards.findIndex(card=>card.dataset.preview===modal.querySelector('[data-vote]').dataset.vote);
        button=cards[(current+Number(button.dataset.browse)+cards.length)%cards.length];
      }
      for (const arrow of modal.querySelectorAll('[data-browse]')) arrow.disabled=cards.length<2;
      const image=button.querySelector('img');
      modal.querySelector('img').src=image.src;
      modal.querySelector('img').alt=image.alt;
      modal.querySelector('h2').textContent=button.querySelector('b').textContent;
      modal.querySelector('[data-vote]').dataset.vote=button.dataset.preview;
      if (!modal.open) modal.showModal();
      return;
    }
    if (button.dataset.act==='back') return button.closest('dialog').close();
    if (button.dataset.vote) return void act({type:'vote',choice:button.dataset.vote});
    const type=button.dataset.act;
    if (type==='draw' && pad) void act({type,strokes:pad.strokes});
    else if (['start','leave','next'].includes(type)) void act({type});
  });
  setInterval(clocks,200);
  connect();
})();
