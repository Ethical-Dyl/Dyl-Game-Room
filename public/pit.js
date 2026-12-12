'use strict';
(function(){
  const {fetch, EventSource} = window.GameDemo || window;
  const D=PitData,{e,btn,link,icon,ordinal}=U,route='/try/pit-party',tv=/\/tv\/?$/.test(location.pathname);
  const main=document.getElementById('main'),notice=document.getElementById('notice'),connection=document.getElementById('connection');
  const api=(name)=>'/api/'+name+'?room=pit-party&role='+(tv?'tv':'play');
  let state,course,geo,stream,layout='',people=new Map(),previous=null,arrival=0,gap=50,offset=0,toast=0;
  let busy=false,driveBusy=false,dirty=false,fire=false,lastFrame=0,lastRows=0,joinEpoch=0;
  const held=new Map();
  let paintRace,watching,audio,motor,volume;
  document.title='Pit Party'+(tv?' · TV':'')+' · The Gift Games';
  const sound=window.AudioContext?`<button type="button" id="engine" class="btn nav-link" aria-pressed="false" aria-label="Race sound" title="Race sound">${icon('sound',18)}</button>`:'';
  document.getElementById('top').innerHTML=`<div class="nav-inner"><a class="brand" href="/try"><span class="brand-icon">${icon('spark',23)}</span> Pit Party</a><nav aria-label="Game navigation">${sound}${link('All games','/try','nav-link','cards')}${link(tv?'Controller':'TV display',route+(tv?'':'/tv'),'nav-link',tv?'phone':'screen',tv?'':'pit-tv')}</nav></div>`;
  const find=id=>document.getElementById(id);
  find('engine')?.addEventListener('click',async ev=>{
    const button=ev.currentTarget;button.disabled=true;
    try{
      if(audio){
        const context=audio;audio=null;await context.close();
      }else{
        audio=new AudioContext();motor=audio.createOscillator();volume=audio.createGain();
        motor.type='triangle';motor.frequency.value=56;volume.gain.value=0;
        motor.connect(volume).connect(audio.destination);motor.start();
        await audio.resume();chime(660);
      }
    }catch{audio=null;message('Race audio is unavailable.');}
    button.setAttribute('aria-pressed',String(!!audio));button.disabled=false;
  });
  function chime(frequency){
    if(!audio||document.hidden)return;
    const tone=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
    tone.frequency.value=frequency;gain.gain.setValueAtTime(.1,now);
    gain.gain.exponentialRampToValueAtTime(.001,now+.28);
    tone.connect(gain).connect(audio.destination);tone.start();tone.stop(now+.3);
  }
  function muteMotor(){if(audio)volume.gain.setTargetAtTime(0,audio.currentTime,.025);}
  const labelTime=ms=>`${Math.floor(ms/60000)}:${String(Math.floor(ms/1000)%60).padStart(2,'0')}.${String(Math.floor(ms%1000/10)).padStart(2,'0')}`;
  function message(text){
    clearTimeout(toast);notice.textContent=text;notice.classList.add('visible');
    toast=setTimeout(()=>notice.classList.remove('visible'),3000);
  }
  function garage(){
    const groupLabel=window.GameDemo?'Race 3 computer drivers':state.phase==='lobby'?'Start all races':state.solo?'Start a group race':'Race again';
    return `<div class="garage-form"><label for="chassis">Choose your kart</label><select id="chassis">${Object.entries(D.karts).map(([key,k])=>`<option value="${e(key)}" ${state.me?.kart===key?'selected':''}>${e(k.name)} · ${e(k.note)}</option>`).join('')}</select>
      ${btn(groupLabel,'start',{icon:'play'})}
      ${btn('Race 19 computer drivers','startSolo',{kind:'secondary',icon:'screen'})}
      <small id="solo-note"></small></div>`;
  }
  function join(){
    return `<form id="join" class="garage-form">${U.playerCard(state)}<button class="btn primary" type="submit">${icon('people',18)} Take a driver seat</button></form>`;
  }
  function lobby(){
    const s=state,address=(s.links[0]||location.origin)+route;
    const controls=tv?window.GameDemo?.controller || `<div class="qr"><img src="/join.svg?room=pit-party" alt="QR code to join Pit Party"><div><h2>Scan to drive</h2><p>${e(address)}</p></div></div>`:
      s.me?`<h2>You're in, ${e(s.me.name)}.</h2>${garage()}`:
      `<h2>Join the starting grid</h2>${join()}`;
    return `<section class="panel"><div class="garage-hero"><div class="pad"><span class="eyebrow">${D.course}</span><h1>Pit Party</h1><p>Drift around candy canes, grab a present and boost past the pack.</p></div><img src="/art/pit-party.jpg" alt="Toy karts taking a snowy bend"></div>
      <div class="lobby-body pad"><div>${controls}</div><div><h2 id="seat-count"></h2><ul class="names" id="seat-list"></ul><p>Two laps. Four karts per grid. The fastest time across all grids wins.</p><p>Auto-accelerate is on. Steer into a turn, hold Drift, then release for a boost.</p></div></div></section>`;
  }
  function pad(key,label,desc){
    return `<button type="button" class="drive ${key==='item'?'item':''}" data-key="${key}" aria-label="${e(desc)}">${label}</button>`;
  }
  function camera(){
    return `<section class="cabinet"><div class="glass"><canvas id="windshield" aria-label="Live chase view on Peppermint Circuit"></canvas>
      <div class="hud"><span id="position"></span><span id="lap"></span><strong class="time" id="clock"></strong></div>
      <div class="lamps" id="lamps" aria-label="Starting lights"><i></i><i></i><i></i></div>
      <div class="signal" id="signal" role="status"></div>
      <div class="drift-meter" id="drift-meter" hidden><i></i></div>
      <div class="dashboard"><span id="seat"></span><strong class="speed" id="speed"></strong></div></div></section>`;
  }
  function driver(){
    return `<h1 class="race-title">${D.course} <span>${D.grids[state.me.grid]} grid</span></h1>
      ${camera()}<canvas id="track-map" aria-label="Live map of your grid"></canvas>
      <div class="pads"><div class="steering">${pad('left',icon('back',32),'Steer left')}${pad('right',icon('arrow',32),'Steer right')}</div><div class="pedals">${pad('brake','Brake','Brake or reverse')}${pad('drift','Drift','Hold to drift, release for a boost')}${pad('item','Item','Use your item')}</div></div>
      <div class="driver-options"><details><summary>Driving controls</summary><p>Your kart accelerates automatically. Steer into a bend and hold Drift. Release once charged for a boost. Drive through a present to pick up an item. On a keyboard use ← and →, ↓ to brake, Space to drift, and E for your item.</p></details><button class="text-btn" data-act="rescue">Recover kart</button></div>`;
  }
  function wall(){
    return `<h1 class="race-title">${D.course} <span>Live race</span></h1>
      <div class="feed">${camera()}<section class="race-wall">${state.grids.map(g=>`<article class="grid-card" id="grid-${g.index}"><h2>${e(D.grids[g.index])} grid</h2><div class="grid-body"><canvas class="minimap" id="map-${g.index}" aria-label="${e(D.grids[g.index])} live course map"></canvas><ol class="grid-list" id="list-${g.index}"></ol></div></article>`).join('')}
      <article class="grid-card leaders"><h2>Overall leaders</h2><ol id="leaders"></ol><p id="flags"></p></article></section>
      </div>${tv?'':'<p>The race is underway. Take a seat after the checkered flag.</p>'}`;
  }
  function results(){
    const s=state,all=new Map(s.grids.flatMap(g=>g.karts.map(k=>[k.id,k])));
    const front=s.standings.filter(row=>row.place===1);
    const headline=front.length===1?people.get(front[0].id).name+' wins!':front.length+' drivers share first!';
    const table=rows=>`<table><thead><tr><th>Place</th><th>Driver</th><th>Finish</th><th>Gift pts</th></tr></thead><tbody>${rows.map(row=>{
      const p=people.get(row.id),kart=all.get(row.id);
      return `<tr class="${p.id===s.me?.id?'mine':''}"><td>${ordinal(row.place)}</td><th scope="row">${e(p.name)} <small>${e(D.grids[p.grid])} · ${ordinal(kart.place)}</small></th><td>${kart.time?labelTime(kart.time):Math.floor(kart.meters)+' m'}</td><td>${row.points}</td></tr>`;
    }).join('')}</tbody></table>`;
    return `<section class="panel pad"><span class="eyebrow">Checkered flag · Combined standings</span><h1>${e(headline)}</h1><p>Finishers rank by time. Drivers still racing at the cutoff rank by course distance.</p><div class="finish-board">${tv && s.standings.length>10?table(s.standings.slice(0,10))+table(s.standings.slice(10)):table(s.standings)}</div>
      ${tv?'':s.me?garage():join()}</section>`;
  }
  function text(id,value){const el=find(id);if(el&&el.textContent!==value)el.textContent=value;}
  function accept(s) {
    if(state?.instance===s.instance && state.revision>s.revision)return;
    const same=state?.instance===s.instance && state.tag===s.tag;
    previous=same&&state?.phase==='race'?state:null;
    const now=performance.now();if(previous)gap=Math.max(35,Math.min(130,now-arrival));
    arrival=now;state=s;offset=s.now-Date.now();people=new Map(s.roster.map(p=>[p.id,p]));
    const key=[s.instance,s.tag,s.phase,s.me?.id].join('/');
    if(key!==layout){
      held.clear();dirty=fire=false;layout=key;lastRows=0;
      const racing=s.phase==='race', wheel=racing && s.me && !tv;
      document.body.className='pit phase-'+s.phase+(tv?' on-tv':'');
      main.className=wheel?'driver':(tv||racing)?'broadcast':'';
      main.innerHTML=(s.phase==='lobby'?lobby():s.phase==='done'?results():wheel?driver():wall())+
        (s.me?'<button type="button" class="text-btn" data-act="leave">Leave driver seat</button>':'');
      paintRace=racing?PitRenderer.create(find('windshield'),course,geo):null;
      watching=null;
      muteMotor();
      if(s.phase==='done')chime(1046);
      if(racing)window.scrollTo({top:0,behavior:'instant'});
      if(wheel){bindWheel();scheduleDrive();}
    }
    if(s.phase==='lobby'){
      text('seat-count',`${s.humans} of 20 drivers seated`);
      find('seat-list').innerHTML=s.roster.map(p=>`<li>${e(p.name)}</li>`).join('');
    }
    if(s.me&&find('chassis')){
      find('chassis').value=s.me.kart;
      main.querySelector('[data-act=startSolo]').disabled=s.humans!==1;
      text('solo-note',s.humans===1?'Solo practice starts five races on the TV.':'Solo practice is available when only one driver is seated.');
    }
  }
  function blend(g,t){
    const prev=previous?.grids?.find(o=>o.index===g.index);
    if(!prev)return g.karts;
    return g.karts.map((k,i)=>{
      const a=prev.karts[i];
      if(!a||a.id!==k.id||Math.hypot(k.x-a.x,k.z-a.z)>8)return k;
      const delta=Math.atan2(Math.sin(k.h-a.h),Math.cos(k.h-a.h));
      return {...k,x:a.x+(k.x-a.x)*t,z:a.z+(k.z-a.z)*t,h:a.h+delta*t};
    });
  }
  function render(now){
    requestAnimationFrame(render);
    if(!course||state?.phase!=='race'||document.hidden||now-lastFrame<(tv?36:15))return;
    lastFrame=now;
    const synced=Date.now()+offset,left=Math.max(0,Math.ceil((state.end-synced)/1000)),count=Math.ceil((state.start+3000-synced)/1000);
    text('clock',count>0?`Start in ${count}`:`${Math.floor(left/60)}:${String(left%60).padStart(2,'0')} left`);
    const t=Math.max(0,Math.min(1,(now-arrival)/gap));
    const driving=state.me&&!tv;
    const shot=Math.floor(state.elapsed/8500);
    if(!watching||shot!==watching.shot){
      const racers=state.grids.flatMap(g=>g.karts).filter(k=>!k.time);
      const humans=racers.filter(k=>!people.get(k.id).bot);
      const pool=humans.length?humans:racers;
      watching={shot,id:driving?state.me.id:pool[shot%pool.length]?.id||state.leaders[0].id};
    }
    const p=people.get(watching.id),g=state.grids.find(g=>g.index===p.grid);
    const frame=blend(g,t),k=frame.find(k=>k.id===p.id);
    paintRace(g,frame,p.id,people,now);
    if(driving&&(!lastRows||now-lastRows>90)){
      PitPaint.map(find('track-map'),course,frame,people,p.id);lastRows=now;
    }
    if(audio){
      const speed=Math.abs(k.speed);
      motor.frequency.setTargetAtTime(53+speed*3.2+(k.boost?40:0),audio.currentTime,.09);
      volume.gain.setTargetAtTime(k.time?0:.024+speed*.00065,audio.currentTime,.04);
      if(watching.count!==count && count>=0)chime(count===0?880:440);
      if(k.item&&!watching.item)chime(988);
      if(k.drift>watching.drift)chime(440+k.drift*146);
      if(k.impact&&!watching.impact)chime(92);
      if(k.boost&&!watching.boost)chime(740);
      if(k.lap>watching.lap)chime(1175);
      watching.drift=k.drift;watching.impact=k.impact;watching.boost=k.boost;
      watching.count=count;watching.item=k.item;
    }
    text('position',`${ordinal(k.place)} of 4`);text('lap',`Lap ${k.lap}/${D.laps}`);
    text('speed',Math.round(Math.abs(k.speed)*3.6)+' km/h');
    text('seat',driving?`#${p.slot+1} · ${D.karts[p.kart].name}`:`${D.grids[p.grid]} · ${p.name}`);
    const meter=find('drift-meter');
    meter.hidden=!k.charge||!!k.time;
    if(!meter.hidden){
      meter.style.setProperty('--charge',k.charge/100);
      meter.style.setProperty('--spark',['#ffeea6','#61eeff','#ffa134','#ff70d5'][k.drift]);
    }
    text('signal',k.time?'Finished · '+labelTime(k.time):count>0?'Get ready':count===0?'GO!':k.wrong?'Wrong way · turn around':k.spin?'Spinout!':k.boost?'Boost!':k.drift?'Drift '+k.drift+(driving?' · release to boost':''):k.charge?'Charging drift':k.off?'On the snow':'');
    const lamps=find('lamps');lamps.hidden=count<0;lamps.classList.toggle('go',count===0);
    [...lamps.children].forEach((l,i)=>l.classList.toggle('on',i<4-count));
    if(driving){
      const item=main.querySelector('[data-key=item]');
      const disabled=!k.item||!!k.time,label=D.items[k.item]||'Item';
      if(item.disabled!==disabled)item.disabled=disabled;
      if(item.textContent!==label){item.textContent=label;item.setAttribute('aria-label','Use '+label);}
    } else {
      for(const g of state.grids){
        PitPaint.map(find('map-'+g.index),course,blend(g,t),people);
        if(now-lastRows>250||!lastRows){
          find('grid-'+g.index).classList.toggle('on-air',g.index===p.grid);
          const rows=[...g.karts].sort((a,b)=>a.place-b.place);
          const list=find('list-'+g.index),markup=rows.map(k=>{
            const p=people.get(k.id);
            return `<li${state.solo&&!p.bot?' class="human-driver"':''}><span class="car-no" style="--paint:${D.colors[p.slot]}">${p.slot+1}</span><b>${e(p.bot?p.name.replace(/ · CPU$/,''):p.name)}</b><span>${k.time?'✓':ordinal(k.place)}</span></li>`;
          }).join('');
          if(list.dataset.rows!==markup){list.innerHTML=markup;list.dataset.rows=markup;}
        }
      }
      if(now-lastRows>250||!lastRows){
        const karts=state.grids.flatMap(g=>g.karts);
        const rows=state.leaders.map(row=>{
          const p=people.get(row.id),k=karts.find(k=>k.id===row.id);
          return `<li><span>${ordinal(row.place)}</span><b>${e(p.name)}</b><small>${e(D.grids[p.grid])} · ${k.time?labelTime(k.time):Math.floor(k.meters)+' m'}</small></li>`;
        }).join('');
        const leaders=find('leaders');if(leaders.dataset.rows!==rows){leaders.innerHTML=rows;leaders.dataset.rows=rows;}
        text('flags',`${karts.filter(k=>k.time).length} of ${karts.length} at the flag`);lastRows=now;
      }
    }
  }
  function connect(){
    stream?.close();const src=new EventSource(api('events'));stream=src;
    src.onmessage=ev=>{if(stream===src){connection.textContent='';accept(JSON.parse(ev.data));}};
    src.onerror=()=>{if(stream===src)connection.textContent='Reconnecting to the race laptop…';};
  }
  async function post(data){
    const res=await fetch(api('action'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
    if(res.status===204)return;
    const value=await res.json();
    if(!res.ok)throw Error(value.error||'The laptop could not confirm that action.');
    return value;
  }
  async function act(data){
    if(busy||tv)return;
    busy=true;
    const membership=['join','leave'].includes(data.type);
    if(membership){joinEpoch++;stream?.close();stream=null;}
    try{accept(await post({...data,tag:state.tag}));}
    catch(err){message(err.message);try{const res=await fetch(api('state'));if(res.ok)accept(await res.json());}catch{}}
    finally{busy=false;if(membership)connect();}
  }
  const isDriving=()=>state?.phase==='race'&&state.me&&!tv&&!state.grids[0].karts.find(k=>k.id===state.me.id)?.time;
  function scheduleDrive(){
    if(!isDriving())return;
    dirty=true;if(!driveBusy)void flushDrive();
  }
  async function flushDrive(){
    driveBusy=true;const epoch=joinEpoch;
    while(dirty && isDriving() && epoch===joinEpoch) {
      dirty=false;const keys=new Set(held.values()),item=fire;fire=false;
      try{
        await post({type:'drive',tag:state.tag,steer:Number(keys.has('right'))-Number(keys.has('left')),
          gas:!document.hidden,brake:keys.has('brake'),drift:keys.has('drift'),item});
      }catch{break;}
    }
    driveBusy=false;
  }
  function press(source,key){
    if(held.has(source) || (key==='item' && main.querySelector('[data-key=item]')?.disabled!==false))return;
    held.set(source,key);if(key==='item')fire=true;updatePads();scheduleDrive();
  }
  function release(source){
    if(!held.delete(source))return;
    updatePads();scheduleDrive();
  }
  function updatePads(){
    const values=new Set(held.values());
    main.querySelectorAll('[data-key]').forEach(b=>b.classList.toggle('held',values.has(b.dataset.key)));
  }
  function bindWheel(){
    main.querySelector('.pads').addEventListener('touchstart',ev=>ev.preventDefault(),{passive:false});
    for(const b of main.querySelectorAll('[data-key]')){
      b.onpointerdown=ev=>{if(ev.button!==0)return;ev.preventDefault();b.setPointerCapture(ev.pointerId);press(ev.pointerId,b.dataset.key);};
      b.onpointerup=b.onpointercancel=b.onlostpointercapture=ev=>release(ev.pointerId);
      b.oncontextmenu=ev=>ev.preventDefault();
      // Keyboard and switch controls activate native buttons with a click.
      b.onclick=ev=>{if(ev.detail===0){press('activate',b.dataset.key);setTimeout(()=>release('activate'),180);}};
    }
  }
  const keys={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowDown:'brake',s:'brake',' ':'drift',e:'item'};
  window.addEventListener('keydown',ev=>{
    if(!isDriving()||ev.altKey||ev.metaKey||ev.ctrlKey||!keys[ev.key]||ev.target.closest('summary,select,input,button:not([data-key])'))return;
    ev.preventDefault();press('kbd-'+ev.key,keys[ev.key]);
  });
  window.addEventListener('keyup',ev=>{if(keys[ev.key])release('kbd-'+ev.key);});
  function resetInput(){held.clear();fire=false;updatePads();scheduleDrive();if(document.hidden)muteMotor();}
  window.addEventListener('blur',resetInput);document.addEventListener('visibilitychange',resetInput);
  main.addEventListener('submit',ev=>{if(ev.target.id==='join'){ev.preventDefault();void act({type:'join'});}});
  main.addEventListener('click',ev=>{const b=ev.target.closest('[data-act]');if(b)void act({type:b.dataset.act});});
  main.addEventListener('change',ev=>{if(ev.target.id==='chassis')void act({type:'kart',kart:ev.target.value});});
  setInterval(()=>{if(!document.hidden)scheduleDrive();},270);
  async function boot(){
    try{const res=await fetch(api('pit-track'));if(!res.ok)throw Error();
      course=await res.json();geo=PitPaint.geometry(course);connect();requestAnimationFrame(render);
    }catch{connection.textContent='Waiting for the race laptop…';setTimeout(boot,1500);}
  }
  void boot();
})();
