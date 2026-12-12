'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const Studio = require('../lib/studio'), Sketch = require('../lib/studio-sketch');
const {createApp} = require('../server'), {qrSvg} = require('../lib/qr');
const stroke = i => [[i%6,[10,10,50+i,50]]];
test('brush widths, curved lines and erasing survive a draft reconnect and anonymous gallery',()=>{
  const r=Studio.fresh('sketch-spot'), p=Studio.claim(r,'Artist');
  Studio.start(r,1000);
  const strokes=[[4,[12,27,50,55,70,8],2],[1,[81,9],0],[7,[21,42,26,43],2],[0,[90,33]]];
  const send=type=>Studio.action(r,p,{type,tag:r.tag,strokes},1100);
  send('draft');
  assert.deepEqual(Studio.view(r,p.id,'play',1100,[]).me.strokes,strokes);
  assert.equal(Studio.view(r,p.id,'tv',1100,[]).me,null);
  send('draw');
  const svg=Studio.drawing(r,Studio.view(r,p.id,'play',1100,[]).me.own);
  assert.match(svg,/M12 27Q50 55 60 31.5L70 8" stroke="#2570d9" stroke-width="8"/);
  assert.match(svg,/r="0.9" fill="#e42b4d"/);
  assert.match(svg,/stroke="#fffaf0" stroke-width="8"/);
  assert.match(svg,/cx="90" cy="33" r="1.8"/);
  assert.doesNotMatch(svg,/Artist/);
  for(const size of [-1,3,0.5,'1',null])assert.throws(()=>Sketch.validate([[1,[45,45],size]]));
});
test('both studio guests can submit a valid drawing for every prompt',()=>{
  for(const [subject] of Sketch.prompts)for(const pose of [0,1]){
    const art=Sketch.guestDrawing(subject,pose);
    Sketch.validate(art);
    assert.ok(art.length>5);
  }
});

test('leaving discards an unfinished sketch but keeps hung work and collects active drafts at timeout',()=>{
  const r=Studio.fresh('sketch-spot');
  const [left,hung,active]=['Robin','Finch','Sparrow'].map(name=>Studio.claim(r,name));
  Studio.start(r,1000);
  const send=(p,type,strokes)=>Studio.action(r,p,{type,tag:r.tag,strokes},1100);
  send(left,'draft',stroke(0)); send(hung,'draw',stroke(1)); send(active,'draft',stroke(2));
  send(left,'leave'); send(hung,'leave');
  Studio.tick(r,r.end);
  assert.equal(r.phase,'vote');
  const images=r.gallery.map(card=>Studio.drawing(r,card.key));
  assert.equal(images.length,3);
  assert.ok(!images.includes(Sketch.svg(stroke(0))));
  assert.ok(images.includes(Sketch.svg(stroke(1))));
  assert.ok(images.includes(Sketch.svg(stroke(2))));
});

test('a 20-phone studio gallery keeps drafts and artists private, scores tied places, and replays independently', async t=>{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'gift-studio-'));
  let now=1000;
  const app=createApp({dataDir:dir,linkIPs:['127.0.0.1'],clock:()=>now,schedule:false});
  await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{await app.close();fs.rmSync(dir,{recursive:true,force:true});});
  const base=app.urls()[0], slug='sketch-spot', endpoint='/api/action?room=studio-'+slug;
  const url=name=>`${base}/api/${name}?room=studio-${slug}`;
  for (const suffix of ['','/tv','/tv/']) {
    const page=await fetch(base+'/try/'+slug+suffix);
    assert.equal(page.status,200); assert.match(await page.text(),/src="\/studio\.js"/);
  }
  assert.equal(await (await fetch(`${base}/join.svg?room=studio-${slug}`)).text(),qrSvg(base+'/try/'+slug));
  const action=async (data,cookie='',role='play')=>fetch(base+endpoint+'&role='+role,{method:'POST',headers:{'content-type':'application/json',cookie},body:JSON.stringify(data)});
  const state=async(cookie='',role='play')=>(await fetch(url('state')+'&role='+role,{headers:{cookie}})).json();
  const clients=await Promise.all(Array.from({length:20},async(_,i)=>{
    const res=await action({type:'join',name:'Artist '+i}); assert.equal(res.status,200);
    return {cookie:res.headers.get('set-cookie').split(';')[0],id:(await res.json()).me.id};
  }));
  assert.equal((await action({type:'join',name:'Extra'})).status,400);
  const first=clients[0].cookie;
  assert.equal((await action({type:'start',tag:(await state()).tag},first,'tv')).status,403);
  const opened=await (await action({type:'start',tag:(await state()).tag},first)).json();
  assert.equal(opened.roster.length,20); assert.equal(opened.roster.filter(p=>p.bot).length,0);
  let tag=opened.tag;
  for(let round=0;round<3;round++) {
    assert.equal((await action({type:'draft',tag,strokes:stroke(0)},first)).status,204);
    assert.deepEqual((await state(first)).me.strokes,stroke(0));
    const publicState=await state(first,'tv');
    assert.equal(publicState.me,null); assert.deepEqual(publicState.gallery,[]); assert.ok(!JSON.stringify(publicState).includes('"strokes"'));
    const draws=await Promise.all(clients.map((p,i)=>action({type:'draw',tag,strokes:stroke(i)},p.cookie)));
    assert.ok(draws.every(res=>res.status===200));
    const vote=await state(first);
    assert.equal(vote.phase,'vote'); assert.equal(vote.gallery.length,20);
    assert.ok(vote.gallery.every(card=>Object.keys(card).join()==='key'));
    assert.equal((await action({type:'draw',tag,strokes:stroke(0)},first)).status,409);
    assert.equal((await action({type:'vote',tag:vote.tag,choice:vote.me.own},first)).status,400);
    const gallery=await fetch(url('sketch.svg')+'&card='+vote.me.own); assert.match(await gallery.text(),/<polyline points="10 10 50 50"/);
    const cards=await Promise.all(clients.map(async p=>(await state(p.cookie)).me.own));
    const votes=await Promise.all(clients.map((p,i)=>action({type:'vote',tag:vote.tag,choice:cards[(i+1)%20]},p.cookie)));
    assert.ok(votes.every(res=>res.status===200));
    const reveal=await state(first,'tv');
    assert.equal(reveal.phase,'reveal'); assert.ok(reveal.gallery.every(c=>c.artist && c.votes===1));
    assert.ok(reveal.standings.every(r=>r.place===1 && r.points===20));
    now+=10000;
    assert.equal((await action({type:'next',tag:reveal.tag},first,'tv')).status,403);
    assert.equal((await state(first)).phase,'reveal');
    app.pulse(); tag=(await state(first)).tag;
  }
  const done=await state(first);
  assert.equal(done.phase,'done'); assert.ok(done.standings.every(r=>r.score===200));
  assert.equal(app.rooms.live.phase,'lobby');
  assert.equal((await (await action({type:'start',tag:done.tag},first)).json()).round,0);
});
test('solo play fills exactly two guest seats, falls back on timeouts and can finish and replay Sketch & Spot',()=>{
  for(const slug of Object.keys(Studio.games)) {
    const r=Studio.fresh(slug), p=Studio.claim(r,'You'); let now=1000;
    const act=a=>Studio.action(r,p,{...a,tag:r.tag},now), tick=()=>{now=r.end;Studio.tick(r,now);};
    Studio.start(r,now); assert.equal(r.roster.length,3);
    act({type:'draft',strokes:stroke(0)}); tick();
    assert.equal(r.phase,'vote'); assert.equal(r.gallery.length,3);
    const other=r.gallery.find(c=>c.artist!==p.id);
    act({type:'vote',choice:other.key}); assert.equal(r.phase,'reveal');
    assert.ok(r.drawings[r.roster[1]].length>5);
    assert.notDeepEqual(r.drawings[r.roster[1]],r.drawings[r.roster[2]]);
    for(let count=0; count<30 && r.end; count++) tick();
    assert.equal(r.phase,'done');
    act({type:'start'}); assert.equal(r.round,0); assert.equal(r.scores[p.id],0);
    act({type:'leave'}); assert.equal(r.phase,'lobby'); assert.equal(Object.keys(r.people).length,0);
  }
  assert.equal(Sketch.points(3,3,true),3000); assert.equal(Sketch.points(0,20,true),0);
  assert.ok(Sketch.points(1,20,false) > Sketch.points(0,20,false));
  assert.throws(()=>Sketch.validate([[8,[0,0]]])); assert.throws(()=>Sketch.validate([[0,[0,201]]]));
});
