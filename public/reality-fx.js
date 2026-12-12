'use strict';
window.RealityFX = (() => {
  const worlds = [
    'Saturn’s Shore', 'Jellyfish City', 'The Obsidian Sun', 'Cloudfall',
    'Glowcap Hollow', 'Neon Downpour', 'Inverted Sands', 'The Ice Cathedral',
    'Maple Moon', 'Event Horizon', 'The Clockworks', 'Crystal Storm',
    'Sugar Rush', 'Whale Sky', 'The Lost Temple', 'The Ghost Fleet',
    'The Infinite Library', 'Bubble Lake', 'Midnight Express', 'Checkmate',
    'Sunflower Valley', 'Frostwing', 'City of Gold', 'Lotus Palace',
    'The Mainframe', 'Midnight Carnival', 'Mars Station', 'Prism Hall',
    'Lantern Grove', 'The Pearl Coast', 'Ink & Paper', 'The World Tree',
    'The Watcher'
  ];
  // Start with ten worlds, then remix the order and light after each complete circuit.
  const cycle = level => Math.floor((level - 1) / worlds.length);
  function index(level) {
    const pass = cycle(level);
    if (!pass) return level === 3 ? 32 : level === 33 ? 2 : level - 1;
    return ((level - 1) * 7 + 5 * pass) % worlds.length;
  }
  const canvas = document.getElementById('atmosphere'), ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const motes = Array.from({length:86}, () => ({x:Math.random(),y:Math.random(),z:Math.random()}));
  let world = 0, stage = '', frame, audio, playing = false, ambience;
  function resize() {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
  }
  resize();
  addEventListener('resize',resize);
  function draw(time) {
    if (document.documentElement.classList.contains('rendered')) return;
    const w = canvas.width, h = canvas.height, t = time / 1000, victory = stage === 'done';
    const rain = !victory && [5,11,15,24].includes(world);
    const snow = !victory && [7,8,21,23].includes(world);
    const bubbles = !victory && [1,13,17,29].includes(world);
    const falling = victory || rain || snow;
    ctx.clearRect(0,0,w,h);
    for (const {x,y,z} of motes) {
      const speed = (0.35 + z) * (rain ? 380 : victory ? 110 : snow ? 42 : 22);
      const dy = (y * h + t * speed) % (h + 40);
      const dx = rain ? -dy * .13 : Math.sin(t + y * 100) * (snow ? 40 : 15);
      ctx.save();
      ctx.translate((x * w + dx + w) % w,falling ? dy-20 : h-dy+20);
      ctx.globalAlpha = .5 + .35 * Math.sin(x*200 + t*2);
      ctx.fillStyle = world === 32 ? '#ff392a' : victory ? (z < .5 ? '#ffce60' : '#fffac4') :
        rain ? '#adf4ff' : '#ffefd4';
      if (bubbles) {
        ctx.strokeStyle = '#c9ffff';
        ctx.beginPath(); ctx.arc(0,0,z*6+1,0,Math.PI*2); ctx.stroke();
      } else if (victory || rain) {
        ctx.rotate(rain ? .13 : t * 3 * x);
        ctx.fillRect(0,0,rain ? 1 : z*6+1, rain ? 14*z : 9);
      } else {
        const r = 1.7*z+.4;
        ctx.beginPath(); ctx.arc(0,0,r,0,Math.PI*2); ctx.fill();
        if (z > .82 && !snow) {
          ctx.fillRect(-r*3,-.45,r*6,.9); ctx.fillRect(-.45,-r*3,.9,r*6);
        }
      }
      ctx.restore();
    }
    if (!reduced.matches) frame = requestAnimationFrame(draw);
  }
  function animate() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  }
  reduced.addEventListener('change',animate);

  function note(frequency, delay, length, volume, end = frequency) {
    const wave = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime + delay;
    wave.frequency.setValueAtTime(frequency,t);
    wave.frequency.exponentialRampToValueAtTime(end,t+length);
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(volume*.49,t+.044);
    gain.gain.exponentialRampToValueAtTime(.0001,t+length);
    wave.connect(gain).connect(audio.destination);
    wave.start(t); wave.stop(t+length);
  }
  // One looping track per visit. Filtered noise supplies wind, surf and rain.
  function environment() {
    const sound = [
      'surf','deep','wind','wind','birds','rain','wind','ice',
      'birds','hum','machine','rain','ice','deep','birds','surf',
      'wind','deep','machine','hum','birds','ice','hum','birds',
      'machine','ice','wind','ice','birds','surf','wind','ice','heart'
    ][world];
    const rate = 16000, buffer = audio.createBuffer(1,rate*6,rate);
    const data = buffer.getChannelData(0), tau = Math.PI*2;
    const cutoff = {rain:.62,surf:.23,birds:.13,deep:.022,heart:.018}[sound] || .055;
    let air = 0;
    for (let j=0;j<data.length;j++) {
      const t = j/rate, a = tau*t/6;
      const swell = .64+.26*Math.sin(2*a)+.1*Math.cos(3*a);
      air += cutoff*(Math.random()*2-1-air);
      let sample = air*(sound==='rain' ? .047 : sound==='surf' ? .14 : .081)*swell;
      if (sound==='hum' || sound==='machine' || sound==='heart') {
        const phase = tau*(43+world)*t;
        sample += (.014*Math.sin(phase)+.009*Math.sin(2*phase+Math.sin(3*a)))*swell;
      }
      data[j] = sample*Math.min(1,t*40,(6-t)*40);
    }
    function sweep(start,length,hz,change,volume) {
      const first = Math.round(start*rate);
      for (let j=0;j<length*rate;j++) {
        const t = j/rate, u = t/length;
        data[first+j] += volume*Math.sin(Math.PI*u)*(1-u)*Math.sin(tau*t*(hz+.5*change*u));
      }
    }
    for (let j=0;j<6;j++) {
      const t = j+.08, f = 1+(world%7)*.047;
      if (sound==='heart') {
        sweep(t,.29,110,-73,.27);
        sweep(t+.21,.34,97,-62,.18);
      } else if (sound==='birds' && j%3===0) {
        sweep(t+.36,.16,1440*f,670,.021);
        sweep(t+.53,.21,2050*f,-870,.014);
      } else if (sound==='deep' && j%2===0) {
        sweep(t+.17,.13,270*f,420,.036);
        sweep(t+.39,.14,375*f,560,.022);
      } else if (sound==='rain') sweep(t+Math.random()*.6,.07,800+Math.random()*460,-370,.019);
      else if (sound==='machine') sweep(t,.061,465*f,-210,.048);
      else if (sound==='ice' && j%2===0) sweep(t,1.74,[659,988,880][j/2]*f,2,.019);
    }
    return buffer;
  }
  function cue(lost) {
    if (!playing) return;
    const quiet = stage==='fast' || stage==='done' || (world===32 && stage!=='choose');
    const now = audio.currentTime;
    if (ambience && (quiet || ambience.world!==world)) {
      ambience.gain.gain.setTargetAtTime(0,now,.052);
      ambience.source.stop(now+.3);
      ambience = null;
    }
    if (!quiet && !ambience) {
      const source = audio.createBufferSource(), gain = audio.createGain();
      source.buffer = environment();
      source.loop = true;
      gain.gain.setValueAtTime(0,now);
      gain.gain.setTargetAtTime(1,now,.13);
      source.connect(gain).connect(audio.destination);
      source.start();
      ambience = {world,source,gain};
    }
    if (stage==='fast') return;
    if (lost) return note(185,0,1.1,.2,44);
    if (stage==='done') [1,1.25,1.5,2].forEach((n,j)=>note(261.63*n,j*.18,1.4,.102));
    else if (stage==='reveal') note(330,0,.84,.083,495);
  }
  function toggleSound() {
    playing = !playing;
    if (playing) {
      audio = new AudioContext();
      audio.resume();
      cue(false);
    } else {
      ambience?.source.stop();
      ambience = null;
      audio.close();
    }
    return playing;
  }
  function update(s, fast, changed) {
    const level = fast || s.phase === 'done' ? 1 : s.level;
    world = index(level);
    document.body.style.setProperty('--hue', (world*47+265)%360);
    document.body.classList.toggle('watcher',world === 32);
    stage = fast ? 'fast' : s.phase;
    if (changed) {
      animate();
      cue(s.phase === 'reveal' && (s.result.retry || s.result.out.includes(s.me?.id)));
    } else if (playing && s.me?.choice && s.phase === 'choose')
      note(s.me.choice === 'left' ? 440 : 660,0,.38,.1);
  }
  return {index, world:level => worlds[index(level)], update, toggleSound};
})();
