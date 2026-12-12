'use strict';
const C = require('./core'), {humans,claim} = require('./practice-seats');
const D = require('../public/pit-data'), {Race} = require('./pit-sim/race');
const {bakeTrack} = require('./pit-sim/track');
const {PHYS,respawnAtCheckpoint} = require('./pit-sim/physics');
const lapLimit = 105, stepMs = 1000/30, baseStats = {topSpeed:1,accel:1,handling:1,traction:1,weight:1,miniTurbo:1};
// Doot's Sprue Foundry control polygon, scaled for a two-lap family sprint.
const control = [[-160,-135],[-40,-145],[85,-145],[165,-115],[185,-45],[140,5],[185,60],[160,120],
  [60,145],[-50,145],[-115,175],[-180,140],[-150,75],[-200,0],[-185,-80]].map(([x,z])=>[x*.5,0,z*.5]);
const track = bakeTrack({control, samples:510, checkpoints:12, roadW:13, voidFall:false, barrier:'rails',
  scatter:[{kind:'fir',count:28,collideR:1.15,scaleMin:.85,scaleMax:1.3,gapMin:4,bandMax:27}]},'peppermint');
const round = (v,scale=100)=>Math.round(v*scale)/scale;
const trackView = {width:track.roadW,railOffset:track.railOffset,length:round(track.length),points:track.samples.filter((_,i)=>i%3===0).map(s=>[round(s.x),round(s.z)]),
  trees:track.obstacles.map(o=>[round(o.x),round(o.z),round(o.scale)]),boxes:track.itemBoxes.map(b=>[round(b.x),round(b.z)])};
// Use the actual painted edges. The inner rail folds tightly at the village hairpin.
const line = D.centerline(trackView.points);
track.rails = [-1,1].map(side => {
  const d = side * (track.roadW/2 + track.railOffset);
  const edge = line.map(p=>({x:p.x+p.rx*d,z:p.z+p.rz*d}));
  return edge.map(({x,z},i)=>{
    const next=edge[(i+1)%edge.length], dx=next.x-x, dz=next.z-z;
    return {x,z,dx,dz,length2:dx*dx+dz*dz};
  });
});
const cpuNames = [
  'Pip','Figgy','Nutmeg','Pepper','Biscuit','Fudge','Truffle','Ginger',
  'Jingle','Taffy','Mittens','Twinkle','Clover','Spruce','Berry','Ivy',
  'Flurry','Frost','Blizzard','Snowball'
];
function fresh() {
  return {pit:'pit-party',phase:'lobby',solo:false,people:{},roster:[],races:[],gridOf:{},tag:C.uid(),serial:0,start:0,end:0};
}
function start(r,now,solo=false) {
  C.requireRule(['lobby','done'].includes(r.phase),'The starting lights are already on.',409);
  const players = C.shuffle(humans(r));
  C.requireRule(players.length,'Take a driver seat first.');
  C.requireRule(!solo || players.length===1,'Solo practice needs one seated driver. Start a group race with everyone here.',409);
  r.people = Object.fromEntries(players.map(p=>[p.id,p]));
  const count = solo ? D.grids.length : Math.ceil(players.length/4), groups = Array.from({length:count},()=>[]);
  players.forEach((p,i)=>groups[i%count].push(p));
  r.tag=C.uid(); r.start=now; r.end=now+3000+lapLimit*1000; r.steps=0; r.sent=now;
  r.phase='race'; r.solo=solo; r.gridOf={}; r.roster=[];
  r.races=groups.map((group,i)=>{
    while(group.length<4) {
      const slot=group.length, seat=i*4+slot, id=`cpu-${i}-${slot}`;
      const p={id,name:cpuNames[seat]+' · CPU',bot:true,icon:seat,kart:'standard'};
      r.people[id]=p; group.push(p);
    }
    const race=new Race(track,{laps:D.laps,totalRacers:4,seed:r.tag+'-'+i});
    group.forEach((p,slot)=>{
      const model=p.kart || 'standard';
      race.addKart({id:p.id,name:p.name,human:!p.bot,charId:'driver',cartId:model,paint:slot,
        stats:{...baseStats,...D.karts[model].bias}},slot);
      r.gridOf[p.id]=i; r.roster.push(p.id); p.slot=slot; p.inputAt=-Infinity; p.rescueAt=-Infinity;
    });
    race.startCountdown();
    return race;
  });
}
// Only distance inside the next ordered checkpoint interval can improve a DNF.
function distance(k) {
  const start=track.checkpoints[k.lastCp].index, next=track.checkpoints[k.nextCp].index;
  const span=(next-start+track.n)%track.n, moved=(k.idx-start+track.n)%track.n;
  const fraction=moved>track.n/2 ? 0 : Math.min(span,moved);
  return Math.round(((k.lap-1)+(start+fraction)/track.n)*track.length*10);
}
function order(r,ids) {
  return C.rank(ids,id=>{
    const k=r.races[r.gridOf[id]].getKart(id);
    return k.finishTime>0 ? [1,-Math.round(k.finishTime)] : [0,distance(k)];
  }).map(({id,place,points})=>({id,place,points}));
}
function finish(r) {
  for(const race of r.races) if(race.state!=='finish') race.endRace();
  r.phase='done'; r.end=0; r.tag=C.uid();
}
function tick(r,now) {
  if(r.phase!=='race') return false;
  const target=Math.floor((Math.min(now,r.end)-r.start)/stepMs);
  while(r.steps<target) {
    const simTime=r.start+(++r.steps)*stepMs;
    for(const race of r.races) {
      if(race.state==='finish') continue;
      for(const k of race.karts) if(k.human && !k.finished && simTime-r.people[k.id].inputAt>850) {
        k.input.steer=0; k.input.gas=0; k.input.brake=0; k.input.drift=0;
      }
      race.step(stepMs/1000); race.drainEvents();
    }
    const done=r.solo ? r.races.every(race=>race.state==='finish') :
      humans(r).every(p=>r.races[r.gridOf[p.id]].getKart(p.id).finishTime>0);
    if(done) {finish(r);return true;}
  }
  if(now>=r.end) {finish(r);return true;}
  if(now-r.sent>=45) {r.sent=now;return true;}
  return false;
}
function action(r,p,a,now) {
  C.requireRule(p && !p.bot,'Take a driver seat first.',403);
  if(a.type==='leave') {
    if(r.roster.includes(p.id)) {
      if(r.phase==='race') r.races[r.gridOf[p.id]].handToCpu(p.id);
      p.bot=true; delete p.token;
    } else delete r.people[p.id];
    if(!humans(r).length) Object.assign(r,fresh(),{serial:r.serial});
    return;
  }
  C.requireRule(a.tag===r.tag,'That race is over. Use the current controls.',409);
  if(a.type==='start' || a.type==='startSolo') return start(r,now,a.type==='startSolo');
  if(a.type==='kart') {
    C.requireRule(r.phase!=='race' && Object.hasOwn(D.karts,a.kart),'Choose a kart in the garage.');
    p.kart=a.kart;return;
  }
  C.requireRule(r.phase==='race','The track is closed.',409);
  const race=r.races[r.gridOf[p.id]], k=race.getKart(p.id);
  C.requireRule(!k.finished,'You have taken the checkered flag.',409);
  if(a.type==='rescue') {
    C.requireRule(race.state==='race' && now-p.rescueAt>3000,'Wait a moment before recovering again.');
    p.rescueAt=now; respawnAtCheckpoint(track,k,[]);return;
  }
  C.requireRule(a.type==='drive' && Number.isFinite(a.steer) && Math.abs(a.steer)<=1 &&
    [a.gas,a.brake,a.drift,a.item].every(v=>typeof v==='boolean'),'Use the driving controls.');
  k.input.steer=a.steer; k.input.brake=+a.brake; k.input.gas=+(a.gas&&!a.brake);
  k.input.drift=+a.drift; k.input.itemQueued ||= a.item; p.inputAt=now;
}
function view(r,id,role,now,links) {
  const p=role==='play' && r.people[id] && !r.people[id].bot ? r.people[id] : null;
  const ids=r.phase==='lobby' ? humans(r).map(p=>p.id) : r.roster;
  const roster=ids.map(id=>{const {name,icon,bot,kart='standard',slot}=r.people[id];return {id,name,icon,bot,kart,slot,grid:r.gridOf[id]};});
  const s={pit:r.pit,room:r.pit,phase:r.phase,solo:r.solo,tag:r.tag,revision:r.serial,now,start:r.start,end:r.end,links,
    humans:humans(r).length,roster,me:p?{id:p.id,name:p.name,kart:p.kart||'standard',grid:r.gridOf[p.id]}:null};
  if(r.phase==='lobby') return s;
  s.elapsed=Math.max(0,Math.round(r.steps*stepMs)-3000);
  const visible=r.phase==='race'&&p ? [r.gridOf[id]] : r.races.map((_,i)=>i);
  s.grids=visible.map(index=>{
    const race=r.races[index];
    const ranks=order(r,race.karts.map(k=>k.id));
    return {index,karts:race.karts.map(k=>({id:k.id,x:round(k.x),z:round(k.z),h:round(k.heading,1000),
      speed:round(k.speed,10),lap:Math.min(D.laps,k.lap),place:ranks.find(v=>v.id===k.id).place,time:Math.round(k.finishTime),
      meters:distance(k)/10,item:k.item,drift:k.driftTier,
      charge:k.drifting ? Math.min(100,Math.round(100*k.driftCharge/PHYS.driftTier.at(-1))) : 0,
      impact:k.wallCd>.14,boost:k.boostT>0,spin:k.spinT>0,off:k.offroad,wrong:k.wrongT>.65})),
      ...(r.phase==='race' && {boxes:race.boxes.map(b=>b.active),slicks:race.slicks.map(o=>[round(o.x),round(o.z)]),
        shots:race.projectiles.map(o=>[round(o.x),round(o.z)])})};
  });
  if(r.phase==='done') s.standings=order(r,r.roster);
  else if(!p) s.leaders=order(r,r.roster).slice(0,3);
  return s;
}
module.exports={fresh,claim,start,tick,action,view,trackView};
