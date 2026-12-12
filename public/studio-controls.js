'use strict';
window.StudioControls = (function(){
  const {inks,widths,curve,maxStrokes,maxPoints} = StudioData;
  function paper(strokes, onDraft, onMessage) {
    const canvas = document.getElementById('paper'), ctx = canvas.getContext('2d');
    const undo = document.getElementById('undo'), redo = document.getElementById('redo'), hang = document.getElementById('hang');
    const nib = document.getElementById('nib'), tool = document.getElementById('tool-name');
    const paths = new WeakMap();
    const future = [], eraser = inks.length-1;
    let active = null, pointer = null, pencil = 0, size = 1, dirty = false, timer = 0;
    let total = strokes.reduce((n,[,xy]) => n + xy.length / 2, 0);
    function render() {
      ctx.setTransform(canvas.width/300,0,0,canvas.height/200,0,0);
      ctx.clearRect(0,0,300,200); ctx.lineJoin = ctx.lineCap = 'round';
      for (const [ink, xy, brush = 1] of strokes) {
        ctx.lineWidth = widths[brush];
        ctx.fillStyle = ctx.strokeStyle = inks[ink][1];
        if (xy.length === 2) {
          ctx.beginPath(); ctx.arc(xy[0],xy[1],ctx.lineWidth/2,0,Math.PI*2); ctx.fill();
        } else {
          // Only the active line changes as the stylus moves.
          if (!paths.has(xy) || xy===active) paths.set(xy,new Path2D(curve(xy)));
          ctx.stroke(paths.get(xy));
        }
      }
      undo.disabled = hang.disabled = strokes.length === 0;
      redo.disabled = future.length === 0;
      const left = Math.ceil(100*(1-Math.max(total/maxPoints,strokes.length/maxStrokes)));
      document.getElementById('ink-left').value = left;
      document.getElementById('ink-percent').textContent = left+'%';
    }
    function flush() {
      clearTimeout(timer); timer = 0;
      if (dirty) { dirty = false; onDraft(strokes); }
    }
    function mark() {
      dirty = true;
      if (!timer) timer = setTimeout(flush, 350);
      render();
    }
    function xy(ev) {
      const box = canvas.getBoundingClientRect(), clamp = (v,max) => Math.round(Math.max(0,Math.min(max,v)));
      return [clamp((ev.clientX-box.left)/box.width*300,300),clamp((ev.clientY-box.top)/box.height*200,200)];
    }
    function begin(x,y) {
      if (strokes.length >= maxStrokes || total >= maxPoints) {
        onMessage('The page is full. Undo a stroke or hang your drawing.'); return false;
      }
      if (!strokes.length && pencil === eraser) return false;
      future.length = 0;
      active = [x,y]; strokes.push([pencil,active,size]); total++; mark(); return true;
    }
    function move(x,y) {
      if (!active || total >= maxPoints || Math.hypot(x-active.at(-2),y-active.at(-1)) < 1.9) return;
      active.push(x,y); total++; mark();
    }
    canvas.onpointerdown = ev => {
      if (pointer !== null || ev.button !== 0 || !begin(...xy(ev))) return;
      pointer = ev.pointerId; canvas.setPointerCapture?.(pointer); ev.preventDefault();
    };
    function cursor(x,y) {
      nib.hidden = false;
      nib.style.left = (x/3)+'%'; nib.style.top = (y/2)+'%';
    }
    canvas.onpointermove = ev => {
      const point=xy(ev);
      if (ev.pointerType!=='touch') cursor(...point);
      if (ev.pointerId === pointer) move(...point);
    };
    canvas.onpointerleave = canvas.onblur = () => { nib.hidden=true; };
    canvas.onlostpointercapture = canvas.onpointercancel = canvas.onpointerup = ev => {
      if (ev.pointerId !== pointer) return;
      if (ev.type === 'pointerup') move(...xy(ev));
      pointer = active = null; flush();
    };
    let cursorX = 150, cursorY = 100;
    canvas.onkeydown = ev => {
      if ((ev.metaKey||ev.ctrlKey) && ev.key.toLowerCase()==='z') {
        ev.preventDefault(); (ev.shiftKey?redo:undo).click(); return;
      }
      if (ev.key === ' ' || ev.key === 'Enter') {
        ev.preventDefault();
        if (ev.repeat) return;
        cursor(cursorX,cursorY);
        if (active) { active = null; flush(); } else begin(cursorX,cursorY);
        return;
      }
      const delta = {ArrowUp:[0,-5],ArrowDown:[0,5],ArrowLeft:[-5,0],ArrowRight:[5,0]}[ev.key];
      if (!delta) return;
      ev.preventDefault(); cursorX = Math.max(0,Math.min(300,cursorX+delta[0])); cursorY = Math.max(0,Math.min(200,cursorY+delta[1]));
      cursor(cursorX,cursorY); move(cursorX,cursorY);
    };
    function history(from,to,sign) {
      const last = from.pop(); if (!last) return;
      to.push(last); total += sign * last[1].length / 2; active = pointer = null; mark(); flush();
    }
    undo.onclick = () => history(strokes,future,-1);
    redo.onclick = () => history(future,strokes,1);
    function updateTool() {
      canvas.parentElement.style.setProperty('--ink-color',inks[pencil][1]);
      nib.style.width = widths[size]/3+'%';
      tool.textContent = inks[pencil][0]+' · '+['Fine','Medium','Bold'][size];
    }
    for (const button of document.querySelectorAll('[data-ink]')) button.onclick = () => {
      pencil = Number(button.dataset.ink);
      for (const b of document.querySelectorAll('[data-ink]')) b.setAttribute('aria-pressed', b === button);
      updateTool();
    };
    for (const button of document.querySelectorAll('[data-size]')) button.onclick = () => {
      size = Number(button.dataset.size);
      for (const b of document.querySelectorAll('[data-size]')) b.setAttribute('aria-pressed', b === button);
      updateTool();
    };
    updateTool(); render();
    return {strokes, close:() => { clearTimeout(timer); }};
  }
  return {paper};
})();
