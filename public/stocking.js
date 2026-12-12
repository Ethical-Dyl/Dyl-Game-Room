'use strict';
window.Stocking = (() => {
  const {timer,icon,e} = U;
  const labels = ['A','B','C','D','E'];
  const sock = `<svg viewBox="0 0 100 140" aria-hidden="true">
    <path fill="#c61937" stroke="#8d122d" stroke-width="3" d="M40 26H83V99Q83 130 61 130H26C-2 130-3 92 24 89Q40 87 40 73Z"/>
    <path fill="#fff4d5" d="M33 14Q61 9 90 14V37Q61 43 33 37ZM80 97V116Q77 129 56 128Q51 96 80 97M26 91Q-3 98 13 121L23 127Q40 110 26 91"/>
    <path fill="none" stroke="#ffd46e" stroke-width="4" d="M52 21Q61 -17 70 21M39 45H83M39 76H83"/>
    <path stroke="ivory" stroke-width="4" d="M61 49V72M49 60H73M53 52L69 68M53 68L69 52"/></svg>`;
  function game(s, player) {
    const g = s.game, n = g.count || 3, intro = g.part === 'intro', reveal = g.part === 'reveal';
    const chosen = g.mine != null, win = chosen && g.mine === g.star;
    const pick = player && !chosen && g.part === 'choose';
    const [title, hint] = {
      intro:['Follow the golden star','Watch it drop in. Follow the swaps. Tap its stocking.'],
      study:['Watch where it lands','Remember the stocking holding the star.'],
      shuffle:['Keep your eyes on it','Wait for the stockings to stop.'],
      choose:[chosen ? `You chose ${labels[g.mine]}` : 'Where’s the star?',pick ? 'Tap one stocking to lock it in.' : 'Picks stay hidden until the reveal.'],
      reveal:[win ? `You found it! +${g.prize}` : `The star was in ${labels[g.star]}`,
        `${g.hits} of ${s.roster.length} found the star${chosen && !win ? ' · You chose '+labels[g.mine] : ''}`]
    }[g.part];
    return `<section class="game-stage mantel">
      <div class="fest-header"><span>${intro ? '5 rounds' : `Round ${g.index+1}/5`}</span><b>Stocking Switcheroo</b>${timer(g.end)}</div>
      <div class="round-fuse"></div>
      <div class="mantel-copy"><h1>${e(title)}</h1><p>${e(hint)}</p></div>
      <div class="hearth" style="--slots:${n}">
        <div class="sock-stage" aria-hidden="true"></div>
        <div class="pegs">${labels.slice(0,n).map((label,i) =>
          `<button data-act="stocking" data-tag="${e(g.tag)}" data-arg="${i}" aria-label="Stocking ${label}" aria-pressed="${g.mine === i}"
            class="${g.star === i ? 'marked' : ''}" ${pick ? '' : 'disabled'}><b>${label}</b></button>`).join('')}</div>
        <span class="swap-call" role="status"></span>
      </div>
      <div class="mantel-score">${icon('spark',19)}
        ${intro ? 'Faster each round · 9 stars to win' : `${g.prize} star${g.prize===1?'':'s'} at stake`}
        ${player && !intro ? `<b>Your stars · ${g.score}</b>` : ''}
        ${g.part==='choose' ? `<span><b data-live="locked"></b>/${s.roster.length} locked</span>` : ''}</div></section>`;
  }

  // On both renderers the swaps are indexed by position, never by the hidden star.
  function poses(g, progress, reduced) {
    const n = g.count || 3;
    const all = Array.from({length:n}, (_,i) => ({x:i, lift:0, spin:0, depth:0}));
    if (!g.swaps) return all;
    const turn = Math.min(progress*g.swaps.length, g.swaps.length-.0001);
    const [a,b] = g.swaps[Math.floor(turn)], t = turn % 1;
    if (reduced) return all;
    const arc = Math.sin(Math.PI*t), ease = .5-.5*Math.cos(Math.PI*t);
    for (const [from,to,sign] of [[a,b,1],[b,a,-1]]) {
      all[from] = {x:from+ease*(to-from), lift:sign*arc*.146,
        spin:Math.sign(to-from)*arc*.28, depth:sign*arc};
    }
    return all;
  }

  let scene, frame, board, lastSwap, observer;
  function mount(root,g,offset) {
    const stage = root.querySelector('.sock-stage');
    if (!stage && !board) return;
    cancelAnimationFrame(frame);
    observer?.disconnect();
    if (!stage) {
      scene?.dispose();
      board = scene = null;
      return;
    }
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const n = g.count || 3, star = g.part === 'intro' ? 1 : g.star;
    const call = stage.parentElement.querySelector('.swap-call');
    const fallback = Array.from({length:n},() => sock).join('') + '<i>★</i>';
    if (!board) {
      board = document.createElement('div');
      const layer = board;
      if (window.WebGL2RenderingContext) import('./stocking-models.js').then(({createScene})=>{
        if (board !== layer) return;
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl2',{alpha:true,antialias:true});
        if (!gl) return;
        scene = createScene(canvas,gl);
        canvas.addEventListener('webglcontextlost',()=>{
          if (board === layer && scene) {
            scene.dispose();
            scene = null;
            canvas.remove();
            layer.classList.remove('lit');
          }
        },{once:true});
        layer.append(canvas);
      }).catch(err=>console.warn('Using the illustrated stockings.',err));
    }
    const layer = board;
    layer.className = '';
    layer.querySelectorAll('svg,i').forEach(el=>el.remove());
    layer.insertAdjacentHTML('afterbegin',fallback);
    stage.append(layer);
    const socks = layer.querySelectorAll('svg'), sparkle = layer.querySelector('i');
    let w,h;
    observer = new ResizeObserver(()=>{w=stage.clientWidth;h=stage.clientHeight;});
    observer.observe(stage);
    lastSwap = -1;
    function draw() {
      const now = Date.now()+offset;
      const t = Math.max(0,Math.min(1,(now-g.start)/(g.end-g.start)));
      const posesNow = poses(g,t,reduced);
      if (g.swaps) {
        const swap = Math.min(g.swaps.length-1,Math.floor(t*g.swaps.length));
        if (lastSwap!==swap) {
          lastSwap = swap;
          const [a,b] = g.swaps[swap];
          call.textContent = labels[a]+' ↔ '+labels[b];
        }
      }
      if (w && h && !document.hidden) {
        const size = Math.min(w/n*.93,h*.4);
        const lift = g.part === 'study' && !reduced ? Math.max(0,Math.min(1,(.87-t)*4)) : 1;
        const time = reduced ? 0 : now/1000;
        const starY = h*.205 + size*(.17-lift*.34);
        posesNow.forEach((p,i)=>{
          p.x = (p.x+.5)*w/n;
          p.y = h*(.205-p.lift);
          p.spin += .045*Math.sin(time*2+i);
          const style = socks[i].style;
          style.width=size+'px';
          style.zIndex=String(Math.round(10+p.depth*8));
          style.transform=`translate(${p.x-size*.56}px,${p.y}px) rotate(${p.spin}rad) scale(${1+p.depth*.11})`;
        });
        sparkle.hidden = star == null;
        if (star != null) {
          sparkle.style.fontSize = size*.63+'px';
          sparkle.style.transform = `translate(${posesNow[star].x}px,${starY}px) translate(-50%,-50%) scale(${lift})`;
        }
        if (scene) {
          scene.draw(w,h,posesNow,size,star,starY,lift,time);
          layer.classList.add('lit');
        }
      }
      frame=requestAnimationFrame(draw);
    }
    draw();
  }
  return {game,mount,poses};
})();
