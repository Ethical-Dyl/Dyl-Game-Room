'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const Pit=require('../lib/pit-party'),{createApp}=require('../server'),{qrSvg}=require('../lib/qr');
const command=(steer=0)=>({type:'drive',steer,gas:true,brake:false,drift:false,item:false});
test('both peppermint rails contain a kart at every sample, even under boost or another kart pushing',()=>{
  const {stepKart}=require('../lib/pit-sim/physics');
  const r=Pit.fresh(),p=Pit.claim(r,'Driver');Pit.start(r,0);
  const race=r.races[0], track=race.track, driver=race.getKart(p.id);
  const other=race.karts.find(k=>k!==driver);
  race.karts=[driver,other];
  assert.ok(track.barrier.every(mask=>mask===3));
  // A hairpin can change the nearest sample during impact. Check the rendered segments directly.
  const rails=track.rails.flat();
  const inside=()=>{
    for(const {x,z,dx,dz,length2} of rails){
      const a=driver.x-x,b=driver.z-z;
      const t=Math.max(0,Math.min(1,(a*dx+b*dz)/length2));
      assert.ok((a-dx*t)**2+(b-dz*t)**2>=4,'kart clipped rail at '+driver.idx);
    }
  };
  for(const [idx,s] of track.samples.entries()) for(const side of [-1,1]){
    const place=(k,d)=>Object.assign(k,{idx,x:s.x+side*s.rx*d,z:s.z+side*s.rz*d,
      heading:Math.atan2(side*s.rx,side*s.rz),offroad:false,wallCd:0});
    for(const speed of [30,49]){
      place(driver,7);
      driver.speed=speed;driver.boostT=speed>34?1:0;
      const events=[];
      stepKart(track,driver,1/30,true,events);
      inside();
      assert.ok(events.some(e=>e.kind==='wall'));
    }
    place(driver,7.2);place(other,6.5);
    race.kartCollisions();
    inside();
  }
});
test('Peppermint Circuit fits the simulated road and builds finite geometry for every kart and pickup',()=>{
  const page={window:{},PitData:require('../public/pit-data')};
  require('node:vm').runInNewContext(fs.readFileSync(path.join(__dirname,'../public/pit-models.js'),'utf8'),page);
  const models=page.window.PitModels, course=Pit.trackView, track=models.circuit(course);
  const check=mesh=>{
    assert.ok(mesh.length>0 && mesh.length%36===0);
    assert.ok(mesh.every(Number.isFinite));
  };
  check(track);
  const road=[];
  for(let i=0;i<track.length;i+=12)if(track[i+9]===1)road.push([track[i],track[i+2]]);
  assert.equal(road.length,course.points.length*6);
  course.points.forEach(([x,z],i)=>{
    const [left,right]=road.slice(i*6,i*6+2);
    assert.ok(Math.abs(Math.hypot(left[0]-right[0],left[1]-right[1])-course.width)<.001);
    assert.ok(Math.hypot((left[0]+right[0])/2-x,(left[1]+right[1])/2-z)<.001);
  });
  for(const type of Object.keys(page.PitData.karts))check(models.kart(0,type));
  for(const item of ['present','shade','jet','slick','bolt','charge','snow'])check(models.prop(item));
});

test('twenty separate phones drive five isolated grids concurrently, recover their seats, and share a read-only TV',async t=>{
  let now=10000;const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gift-pit-test-'));
  const app=createApp({dataDir:dir,linkIPs:['127.0.0.1'],clock:()=>now,schedule:false});
  await new Promise(ok=>app.server.listen(0,'127.0.0.1',ok));
  t.after(async()=>{await app.close();fs.rmSync(dir,{recursive:true,force:true});});
  const base=app.urls()[0],endpoint=key=>`${base}/api/${key}?room=pit-party`;
  const act=(body,cookie='',role='play')=>fetch(endpoint('action')+'&role='+role,{method:'POST',headers:{'content-type':'application/json',cookie},body:JSON.stringify(body)});
  const state=async(cookie='',role='play')=>(await fetch(endpoint('state')+'&role='+role,{headers:{cookie}})).json();
  const clients=await Promise.all(Array.from({length:20},async(_,i)=>{
    const res=await act({type:'join',name:'Driver '+(i+1)});assert.equal(res.status,200);
    return {cookie:res.headers.get('set-cookie').split(';')[0],id:(await res.json()).me.id};
  }));
  assert.equal((await act({type:'join',name:'Extra'})).status,400);
  let tag=(await state()).tag;
  assert.equal((await act({type:'startSolo',tag},clients[0].cookie)).status,409);
  assert.equal((await state()).phase,'lobby');
  assert.equal((await act({type:'kart',tag,kart:'drifter'},clients[0].cookie)).status,200);
  assert.equal((await act({type:'start',tag},clients[0].cookie,'tv')).status,403);
  const run=await(await act({type:'start',tag},clients[0].cookie)).json();tag=run.tag;
  const tv=await state(clients[0].cookie,'tv');assert.equal(tv.me,null);assert.equal(tv.grids.length,5);
  assert.deepEqual(tv.grids.map(g=>g.karts.length),[4,4,4,4,4]);
  assert.equal(new Set(tv.grids.flatMap(g=>g.karts.map(k=>k.id))).size,20);
  const seats=await Promise.all(clients.map(p=>state(p.cookie)));
  seats.forEach((s,i)=>{assert.equal(s.start,tv.start);assert.equal(s.tag,tag);assert.equal(s.grids.length,1);
    assert.equal(s.grids[0].index,s.me.grid);assert.ok(s.grids[0].karts.some(k=>k.id===clients[i].id));});
  now+=3050;app.pulse();
  const r=app.rooms['pit-party'];
  const cheat={...command(.75),tag,grid:4,id:clients[1].id};
  assert.equal((await act(cheat,clients[0].cookie)).status,204);
  assert.equal(r.races[r.gridOf[clients[0].id]].getKart(clients[0].id).input.steer,.75);
  assert.equal(r.races[r.gridOf[clients[1].id]].getKart(clients[1].id).input.steer,0);
  const inputs=await Promise.all(clients.map(p=>act({...command(),tag},p.cookie)));
  assert.ok(inputs.every(x=>x.status===204));now+=600;app.pulse();
  assert.ok((await state('','tv')).grids.every(g=>g.karts.every(k=>k.speed>0)));
  const resumed=await state(clients[0].cookie);assert.equal(resumed.me.id,clients[0].id);assert.equal(resumed.me.kart,'drifter');
  assert.equal((await act({...command(),tag},clients[0].cookie,'tv')).status,403);
  assert.equal((await act({...command(),tag:'previous'},clients[0].cookie)).status,409);
  for(const route of ['/try/pit-party','/try/pit-party/tv','/try/pit-party/tv/'])assert.match(await(await fetch(base+route)).text(),/src="\/pit\.js"/);
  for(const route of ['/try/sketch-spot','/try/sketch-spot/tv'])assert.match(await(await fetch(base+route)).text(),/src="\/studio\.js"/);
  assert.equal(await(await fetch(base+'/join.svg?room=pit-party')).text(),qrSvg(base+'/try/pit-party'));
  now=r.end;app.pulse();const result=await state('','tv');assert.equal(result.phase,'done');assert.equal(result.standings.length,20);
  assert.equal(app.rooms.live.phase,'lobby');assert.equal(app.rooms['studio-sketch-spot'].phase,'lobby');
});
test('twenty simulated steering controllers complete both laps; the overall winner has the fastest verified time across the five grids',()=>{
  const r=Pit.fresh(),drivers=Array.from({length:20},(_,i)=>Pit.claim(r,'Driver '+i));
  let now=1000;Pit.start(r,now);
  for(let iteration=0;iteration<1100 && r.phase==='race';iteration++){
    now+=100;Pit.tick(r,now);if(r.phase!=='race')break;
    for(const p of drivers){
      const race=r.races[r.gridOf[p.id]],k=race.getKart(p.id);if(k.finished)continue;
      const ahead=race.track.samples[(k.idx+14+Math.round(Math.abs(k.speed)*.37))%race.track.n];
      const angle=Math.atan2(ahead.x-k.x,ahead.z-k.z)-k.heading,err=Math.atan2(Math.sin(angle),Math.cos(angle));
      Pit.action(r,p,{...command(Math.max(-1,Math.min(1,err*2.3))),tag:r.tag,brake:Math.abs(err)>.9&&k.speed>19,item:!!k.item},now);
    }
  }
  const s=Pit.view(r,null,'tv',now,[]),karts=s.grids.flatMap(g=>g.karts);
  assert.equal(s.phase,'done');assert.ok(karts.every(k=>k.time>0 && k.lap===2));
  const times=karts.map(k=>k.time),best=Math.min(...times);
  for(const row of s.standings){const k=karts.find(v=>v.id===row.id);assert.equal(row.place,times.filter(time=>time<k.time).length+1);assert.equal(row.points,21-row.place);if(row.place===1)assert.equal(k.time,best);}
});
test('smaller parties share balanced four-kart grids, a released seat drives as a CPU, and replay has a fresh clock',()=>{
  const r=Pit.fresh(),people=Array.from({length:5},(_,i)=>Pit.claim(r,'Driver '+i));Pit.start(r,0);
  assert.deepEqual(r.races.map(g=>g.karts.filter(k=>k.human).length),[3,2]);
  const [p]=people;const seat=r.races[r.gridOf[p.id]].getKart(p.id);
  Pit.action(r,p,{type:'leave'},1);assert.ok(seat.ai);assert.equal(p.token,undefined);
  Pit.tick(r,r.end);assert.equal(r.phase,'done');const old=r.tag;Pit.start(r,200000);
  assert.equal(r.races.length,1);assert.ok(r.races[0].karts.every(k=>k.human&&!k.finished));assert.notEqual(r.tag,old);
  const solo=Pit.fresh(),you=Pit.claim(solo,'You');Pit.start(solo,0);
  assert.equal(solo.races[0].karts.filter(k=>k.ai).length,3);
  Pit.tick(solo,3100);Pit.action(solo,you,{...command(-1),tag:solo.tag},3100);Pit.tick(solo,4200);
  assert.equal(solo.races[0].getKart(you.id).input.steer,0);
  Pit.tick(solo,solo.end);assert.equal(solo.phase,'done');assert.equal(solo.races[0].getKart(you.id).finishTime,0);
});

test('solo practice runs the driver and 19 CPU rivals through five simultaneous races and can be replayed',()=>{
  const r=Pit.fresh(),driver=Pit.claim(r,'Rudolph');
  const act=(type,now)=>Pit.action(r,driver,{type,tag:r.tag},now);
  act('startSolo',1000);
  const tv=()=>Pit.view(r,null,'tv',r.start+r.steps*1000/30,[]);
  const phone=Pit.view(r,driver.id,'play',1000,[]);
  const start=tv(),bots=start.roster.filter(p=>p.bot);
  assert.equal(start.humans,1);
  assert.deepEqual(start.grids.map(g=>g.karts.length),[4,4,4,4,4]);
  assert.equal(new Set(bots.map(p=>p.name)).size,19);
  assert.equal(new Set(start.roster.map(p=>p.id)).size,20);
  assert.equal(phone.me.id,driver.id);assert.equal(phone.grids.length,1);
  assert.equal(phone.grids[0].karts.filter(k=>k.id!==driver.id).length,3);
  assert.ok(bots.every(p=>r.races[p.grid].getKart(p.id).ai));
  Pit.tick(r,5500);
  const moving=tv();
  assert.ok(moving.grids.every(g=>g.karts.filter(k=>k.id!==driver.id).every(k=>k.speed>0)));
  Pit.action(r,driver,{...command(-.5),tag:r.tag},5500);
  const grid=r.races[phone.me.grid],kart=grid.getKart(driver.id);
  assert.equal(kart.input.steer,-.5);
  grid.finishKart(kart);
  Pit.tick(r,5700);
  assert.equal(tv().phase,'race','the other grids keep racing after the human finishes');
  Pit.tick(r,r.end);
  const result=tv();
  assert.equal(result.phase,'done');assert.equal(result.standings.length,20);
  assert.deepEqual(result.standings[0],{id:driver.id,place:1,points:20});
  assert.ok(result.grids.every(g=>g.karts.some(k=>k.id!==driver.id && k.time>0)));
  act('startSolo',200000);
  assert.equal(tv().grids.length,5);assert.notEqual(tv().tag,start.tag);
  Pit.tick(r,r.end);act('start',400000);
  assert.equal(tv().grids.length,1);assert.equal(tv().roster.length,4);
});
