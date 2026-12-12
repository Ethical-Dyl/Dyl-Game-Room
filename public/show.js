'use strict';
(()=>{
  const {fetch, EventSource} = window.GameDemo || window;
  const [,slug,display]=location.pathname.split('/').filter(Boolean);
  const game=ShowData.games[slug],tv=display==='tv',route='/try/'+slug,role=tv?'tv':'play';
  const api=path=>'/api/'+path+'?room=show-'+slug+'&role='+role;
  const {e,icon}=U, main=document.getElementById('main'),notice=document.getElementById('notice'),connection=document.getElementById('connection');
  let state,stream,layout='',busy=false,offset=0,chosen='',toast,drag,scorePage=-1,audio,typingTag;
  document.body.className=(slug==='aurora-quiz'?'quiz':'wheel')+(tv?' tv':'');
  if(slug==='aurora-quiz')document.querySelector('meta[name="theme-color"]').content='#051531';
  document.title=game.title+(tv?' · TV':'')+' · The Gift Games';
  document.getElementById('top').innerHTML=`<div class="nav"><a class="brand" href="/try" aria-label="The Gift Games, all games">${icon('spark',23)} <b>The Gift Games</b></a><nav>${window.AudioContext?'<button id="audio" aria-pressed="false">Sound off</button>':''}<a href="/try">All games</a><a href="${route+(tv?'':'/tv')}" ${tv?'':'target="gift-show-tv"'}>${icon(tv?'phone':'screen',16)} ${tv?'Controller':'TV display'}</a></nav></div>`;
  function note(hz,at,duration,volume=.12){
    if(audio?.state!=='running')return;
    const oscillator=audio.createOscillator(),gain=audio.createGain(),start=audio.currentTime+at;
    oscillator.frequency.value=hz;gain.gain.setValueAtTime(.001,start);
    gain.gain.exponentialRampToValueAtTime(volume,start+.008);gain.gain.exponentialRampToValueAtTime(.001,start+duration);
    oscillator.connect(gain);gain.connect(audio.destination);oscillator.start(start);oscillator.stop(start+duration+.02);
  }
  document.getElementById('audio')?.addEventListener('click',async ev=>{
    const b=ev.currentTarget;b.disabled=true;
    try{
      if(audio){await audio.close();audio=null;}
      else{audio=new AudioContext();await audio.resume();note(660,0,.12);}
      b.textContent=audio?'Sound on':'Sound off';b.setAttribute('aria-pressed',String(!!audio));
    }catch{audio=null;say('The browser could not start audio.');}
    finally{b.disabled=false;}
  });
  function cue(s){
    if(!audio||s.now-s.since>950)return;
    if(s.show==='aurora-quiz'){
      const notes={
        pick:[523,784],reading:[523],buzz:s.feedback?[261,392,784]:[659,988],answer:[392,294],
        starWager:[392,523,659,784],starAnswer:[784],reveal:s.feedback?.correct?[659,784,1047]:[294,220],
        finalWager:[523,659,784,988],finalAnswer:[784,1047],finalReveal:[523,659,784,1047],done:[784,988,1175,1568]
      };
      notes[s.phase]?.forEach((hz,i)=>note(hz,i*.083,.27,.095));
      return;
    }
    if(s.phase==='bonus'){[392,494,659].forEach((f,i)=>note(f,i*.11,.22));}
    if(s.phase==='reveal' && s.winners.length) [523,659,784,1047].forEach((hz,i)=>note(hz,i*.09,.23));
  }
  function say(message){
    notice.textContent=message;clearTimeout(toast);toast=setTimeout(()=>notice.textContent='',3600);
  }
  function clock(){
    const el=document.getElementById('clock');if(!el||!state)return;
    const t=Math.max(0,Math.ceil((state.end-Date.now()-offset)/1000));
    el.textContent=t+'s';el.parentElement.classList.toggle('urgent',t<=5);
    const line=main.querySelector('.quiz-time i');
    if(line){
      const remaining=Math.max(0,Math.min(1,(state.end-Date.now()-offset)/(state.end-state.since)));
      line.style.transform='scaleX('+remaining+')';
    }
    if(tv&&state.standings.length>6){
      const page=Math.floor((Date.now()+offset)/6000)%Math.ceil(state.standings.length/6);
      if(page!==scorePage){const table=main.querySelector('.scores');if(table){table.outerHTML=ShowViews.standings(state,false,page);scorePage=page;}}
    }
  }
  function bonusSelection(){
    for(const key of main.querySelectorAll('[data-act="pickBonus"]:not(:disabled)')){
      const selected=chosen.includes(key.dataset.letter);
      key.setAttribute('aria-pressed',String(selected));key.classList.toggle('chosen',selected);
    }
    const out=document.getElementById('chosen');
    if(out){out.textContent=chosen?chosen.split('').join(' · '):'0 of 4 chosen';main.querySelector('[data-act="bonusLetters"]').disabled=chosen.length!==4;}
  }
  function updateWheelAroundSolve(s,previous,content){
    const form=main.querySelector('form[data-form="solve"]');
    if(s.show!=='peppermint-spin'||s.round===2||!form||!s.me||s.me.id!==previous?.me?.id||
      s.round!==previous.round||s.instance!==previous.instance||s.attempted||!['turn','spin','consonant'].includes(s.phase))return false;
    // Keep the same focused input and on-screen keyboard while someone else spins or calls a letter.
    const template=document.createElement('template');template.innerHTML=content;
    for(const selector of ['.stagebar','.wheel-stage','.wheel-cues','.scores'])
      main.querySelector(selector).replaceWith(template.content.querySelector(selector));
    const replacement=template.content.querySelector('form[data-form="solve"]');
    form.querySelector('label').textContent=replacement.querySelector('label').textContent;
    form.querySelector('button').disabled=replacement.querySelector('button').disabled;
    return true;
  }
  function accept(s){
    if(!s||s.show!==slug||(state?.instance===s.instance&&s.revision<state.revision))return;
    const previous=state,epoch=previous?.instance!==s.instance||s.tag!==previous?.tag;
    state=s;offset=s.now-Date.now();if(epoch){chosen='';drag=null;if(previous)cue(s);}
    const key=JSON.stringify([s.instance,s.tag,s.me?.id,s.attempted,s.submitted,s.picks,s.myWager,s.phase==='lobby'&&s.roster.map(p=>p.id)]);
    const rendering=key!==layout;
    const captured=rendering?ShowMotion.capture(main,s,previous):null;
    if(rendering){
      const keep=!epoch&&previous?.me?.id===s.me?.id;
      const input=keep&&main.querySelector('#entry'), draft=input?.value, focused=input&&input===document.activeElement;
      const form=input?.form?.dataset.form, rulesOpen=keep&&main.querySelector('details')?.open;
      layout=key;scorePage=-1;main.dataset.phase=s.phase;
      const content=s.phase==='lobby'?ShowViews.lobby(s):s.phase==='done'?ShowViews.finale(s):slug==='aurora-quiz'?ShowViews.quizStage(s):ShowViews.wheelStage(s,previous);
      if(!updateWheelAroundSolve(s,previous,content))
        main.innerHTML=content+(s.me?'<footer><button type="button" class="exit" data-act="leave">Leave podium</button></footer>':'');
      const after=main.querySelector('#entry');
      if(epoch&&s.show==='aurora-quiz'){
        if(!tv)window.scrollTo(0,0);
        if(after?.name==='answer')after.focus({preventScroll:true});
      }
      if(after&&after.form?.dataset.form===form&&draft!==undefined){after.value=draft;if(focused)after.focus({preventScroll:true});}
      if(rulesOpen&&main.querySelector('details'))main.querySelector('details').open=true;
      bonusSelection();
    }
    if(s.typing&&!previous?.typing&&s.me?.id===s.owner)
      main.querySelector('form[data-form=answer] label').textContent='Finish your response';
    const count=main.querySelector('.count');
    if(count){const unit=s.phase==='finalWager'?'wagers':s.phase==='bonus'?'solves':'responses';count.textContent=s.count+'/'+s.roster.length+' '+unit+' in';}
    clock();
    if(rendering)ShowMotion.play(main,s,previous,captured,note);
  }
  function connect(){
    stream=new EventSource(api('events'));
    stream.onmessage=ev=>{connection.textContent='';accept(JSON.parse(ev.data));};
    stream.onerror=()=>{connection.textContent='Reconnecting to the laptop…';};
  }
  async function act(data){
    const typing=data.type==='typing';
    if(tv||!state||(busy&&!typing))return;
    if(!typing)busy=true;
    const membership=['join','leave'].includes(data.type),tag=state.tag;
    if(membership){stream?.close();stream=null;}
    try {
      const res=await fetch(api('action'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,tag})}),out=await res.json();
      if(typing&&state.tag!==tag)return;
      if(!res.ok)throw Error(out.error||'Try that again.');
      accept(out);
      const entry=main.querySelector('form[data-form="solve"] input');
      if(data.type==='solve'&&entry?.value===data.answer)entry.value='';
    } catch(err){
      say(err.message);
      try{const res=await fetch(api('state'));if(res.ok)accept(await res.json());}catch{}
    } finally{if(!typing)busy=false;if(membership)connect();}
  }
  main.addEventListener('submit',ev=>{
    const f=ev.target;if(!f.dataset.form)return;ev.preventDefault();if(f.querySelector('button')?.disabled)return;
    const type=f.dataset.form;
    if(type==='join')void act({type});
    else if(type==='wager')void act({type,amount:f.elements.amount.valueAsNumber});
    else void act({type,answer:f.elements.answer.value});
  });
  main.addEventListener('pointerdown',ev=>{
    if(ev.target.closest('.buzzer:enabled')&&ev.isPrimary&&ev.button===0){
      ev.preventDefault();
      void act({type:'buzz'});
      return;
    }
    const rim=ev.target.closest('.pull-wheel .wheel-rim');
    if(!rim||!ev.isPrimary||ev.button!==0)return;
    const box=rim.getBoundingClientRect(),cx=box.left+box.width/2,cy=box.top+box.height/2;
    drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY,rim,cx,cy,
      angle:Math.atan2(ev.clientY-cy,ev.clientX-cx),face:rim.querySelector('.wheel-face')};
    rim.setPointerCapture(ev.pointerId);rim.classList.add('gripped');
  });
  main.addEventListener('pointermove',ev=>{
    if(drag?.id!==ev.pointerId)return;
    const distance=Math.hypot(ev.clientX-drag.x,ev.clientY-drag.y);
    if(distance>=18&&!drag.rim.classList.contains('armed'))note(940,0,.07,.05);
    drag.rim.classList.toggle('armed',distance>=18);
    drag.rim.style.setProperty('--wind',Math.min(360,distance*20)+'deg');
    const angle=Math.atan2(ev.clientY-drag.cy,ev.clientX-drag.cx)-drag.angle;
    const degrees=Math.atan2(Math.sin(angle),Math.cos(angle))*180/Math.PI;
    drag.face.style.setProperty('--pull',Math.max(-75,Math.min(75,degrees))+'deg');
  });
  function release(ev){
    if(drag?.id!==ev.pointerId)return;
    const flick=ev.type==='pointerup'&&Math.hypot(ev.clientX-drag.x,ev.clientY-drag.y)>=18;
    const face=drag.face;
    drag.rim.style.removeProperty('--wind');
    drag.rim.classList.remove('gripped','armed');drag=null;
    if(flick)void act({type:'spin'}).finally(()=>face.style.removeProperty('--pull'));
    else face.style.removeProperty('--pull');
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])main.addEventListener(event,release);
  main.addEventListener('click',ev=>{
    const b=ev.target.closest('button[data-act]');if(!b||b.disabled)return;
    const type=b.dataset.act,c=b.dataset.letter;
    if(type==='buzz'&&ev.detail&&window.PointerEvent)return;
    if(type==='stake'){
      const input=b.form.elements.amount;
      input.value=b.dataset.amount;
      input.dispatchEvent(new Event('input',{bubbles:true}));
      return;
    }
    if(type==='pickBonus'){
      if(chosen.includes(c))chosen=chosen.replace(c,'');
      else {
        const v=ShowData.vowels.includes(c),count=[...chosen].filter(k=>ShowData.vowels.includes(k)===v).length;
        if(count>=(v?1:3))return say(v?'Choose one vowel. Tap it again to exchange it.':'Choose three consonants. Tap one again to exchange it.');
        chosen+=c;
      }
      bonusSelection();return;
    }
    if(type==='bonusLetters')void act({type,letters:chosen});
    else if(type==='letter'||type==='vowel')void act({type,letter:c});
    else if(type==='pick')void act({type,cell:Number(b.dataset.cell)});
    else void act({type});
  });
  if(slug==='aurora-quiz'&&!tv){
    main.addEventListener('input',ev=>{
      if(ev.target.name==='answer'&&state.typing===false&&typingTag!==state.tag&&ev.target.value.trim()){
        typingTag=state.tag;
        void act({type:'typing'});
      }
      if(ev.target.name!=='amount')return;
      for(const b of main.querySelectorAll('[data-amount]'))
        b.setAttribute('aria-pressed',String(b.dataset.amount===ev.target.value));
    });
    document.addEventListener('keydown',ev=>{
      if(ev.code!=='Space'||ev.repeat||!state?.canBuzz||ev.target.closest('a,button,input,summary'))return;
      ev.preventDefault();
      void act({type:'buzz'});
    });
  }
  setInterval(clock,200);connect();
})();
