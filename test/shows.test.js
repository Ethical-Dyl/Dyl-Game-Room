'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const Shows=require('../lib/shows'),D=require('../public/show-data'),{createApp}=require('../server'),{qrSvg}=require('../lib/qr');
function setup(slug,n=3){
  const r=Shows.fresh(slug),players=Array.from({length:n},(_,i)=>Shows.claim(r,'Player '+(i+1)));
  Shows.start(r,1000);
  const act=(p,type,args={},now=r.since+1)=>Shows.action(r,p,{type,tag:r.tag,...args},now);
  const view=(p,role=p?'play':'tv')=>Shows.view(r,p?.id,role,r.since,[]);
  const expire=()=>assert.equal(Shows.tick(r,r.end),true);
  return {r,players,act,view,expire};
}
test('the wheel awards each consonant, charges for vowels and banks only at the solve',()=>{
  const {r,players:[a,b,c],act,view,expire}=setup('peppermint-spin');
  r.deck[0]=['Holiday kitchen','COCOA MUG'];assert.equal(view().board,'_____ ___');
  assert.throws(()=>act(b,'spin'));assert.throws(()=>act(a,'vowel',{letter:'O'}));
  act(a,'spin');r.wedge=0;expire();assert.equal(r.phase,'consonant');
  act(a,'letter',{letter:'C'});assert.equal(r.wallet[a.id],1000);assert.equal(r.scores[a.id],0);
  act(a,'vowel',{letter:'O'});assert.equal(r.wallet[a.id],750);assert.equal(view().board,'COCO_ ___');
  assert.throws(()=>act(a,'vowel',{letter:'O'}));act(b,'solve',{answer:'wrong'});assert.equal(view(b).attempted,true);
  assert.throws(()=>act(b,'solve',{answer:'COCOA MUG'}));
  act(c,'solve',{answer:'Cocoa mug!'});assert.equal(r.phase,'reveal');assert.equal(r.scores[c.id],1000);
  assert.equal(r.scores[a.id],0);assert.equal(view().board,'COCOA MUG');expire();assert.equal(r.active,b.id);
  r.wallet[b.id]=900;r.scores[b.id]=1400;act(b,'spin');r.wedge=D.wedges.indexOf('MELTDOWN');expire();
  assert.equal(r.wallet[b.id],0);assert.equal(r.scores[b.id],1400);assert.equal(r.active,c.id);
  r.wallet[c.id]=750;act(c,'spin');r.wedge=D.wedges.indexOf('SKIP TURN');expire();
  assert.equal(r.wallet[c.id],750);assert.equal(r.active,a.id);
});
test('twenty individual bonus boards stay private and all final solves close the wheel early',()=>{
  const {r,players,act,view,expire}=setup('peppermint-spin',20);
  for(let i=0;i<2;i++){
    act(players[i],'solve',{answer:r.deck[i][1]});expire();
  }
  r.deck[2]=['Under the tree','CANDY BOX'];
  assert.equal(view().used,'WINTER');assert.equal(view().board,'__N__ ___');
  assert.throws(()=>act(players[0],'bonusLetters',{letters:'CDWA'}));
  assert.throws(()=>act(players[0],'bonusLetters',{letters:'ABIO'}));
  for(const p of players){
    act(p,'bonusLetters',{letters:'CDMA'});assert.equal(view(p).board,'CAND_ ___');
    if(p===players[0]){assert.equal(view(players[1]).board,'__N__ ___');assert.equal(view().picks,'');}
    act(p,'solve',{answer:'Candy box'});
  }
  assert.equal(r.phase,'reveal');assert.equal(r.winners.length,20);expire();assert.equal(r.phase,'done');
  const s=view();assert.deepEqual(s.standings.slice(0,3).map(r=>[r.place,r.points]),[[1,20],[1,20],[3,18]]);
  act(players[0],'start');assert.equal(r.round,0);assert.equal(r.roster.length,20);assert.equal(view().standings[0].score,0);
});
test('the board allows a full read, three seconds to ring in and five to begin a response',()=>{
  const {r,players:[a,b],act,view,expire}=setup('aurora-quiz');
  r.cells[0].clue='Find this holiday treat.';
  r.cells[1].clue='This winter treat comes in a mug with marshmallows and a sprinkling of cinnamon on top.';
  act(a,'pick',{cell:0});
  assert.equal(r.end-r.since,6000);
  expire();
  assert.equal(r.end-r.since,3000);
  act(a,'buzz',{},r.end-1);
  assert.equal(r.end-r.since,5000);
  assert.throws(()=>act(b,'typing'));
  const deadline=r.end, tag=r.tag;
  act(a,'typing',{},deadline-1);
  assert.equal(r.end,deadline+20000);
  assert.equal(r.tag,tag);
  assert.equal(view(a).typing,true);
  assert.equal(view().guess,undefined);
  act(a,'typing',{},deadline+300);
  assert.equal(r.end,deadline+20000);
  act(a,'answer',{answer:'wrong'},deadline+14000);
  assert.equal(r.end-r.since,3000);
  act(b,'buzz');
  assert.equal(r.end-r.since,5000);
  assert.equal(view(b).typing,false);
  assert.throws(()=>act(b,'typing',{},r.end));
  expire();assert.equal(r.scores[b.id],-200);
  expire();expire();
  act(a,'pick',{cell:1});
  assert.ok(r.end-r.since>6000);
});
test('studio guests give people the entire buzzer window before ringing in',()=>{
  const {r,players:[a],act,expire}=setup('aurora-quiz',1);
  act(a,'pick',{cell:0});expire();
  assert.equal(Shows.tick(r,r.end-1),false);
  expire();
  assert.equal(r.phase,'answer');
  assert.ok(r.people[r.owner].bot);
});
test('first buzzer owns a clue, a miss reopens it and a correct rebound wins the board',()=>{
  const {r,players:[a,b,c],act,view,expire}=setup('aurora-quiz');
  r.cells[0].answers=['crème brûlée'];assert.equal(view().cells[0].clue,undefined);
  assert.throws(()=>act(b,'pick',{cell:0}));act(a,'pick',{cell:0});assert.equal(r.phase,'reading');
  assert.throws(()=>act(a,'buzz'));assert.equal(view().solution,undefined);expire();
  const old=r.tag;act(b,'buzz');assert.throws(()=>act(c,'buzz',{tag:old}));assert.throws(()=>act(a,'answer',{answer:'crème brûlée'}));
  act(b,'answer',{answer:'snow'});assert.equal(r.scores[b.id],-200);assert.equal(r.phase,'buzz');
  assert.equal(view(b).canBuzz,false);assert.equal(view(c).canBuzz,true);assert.throws(()=>act(b,'buzz'));
  act(c,'buzz');act(c,'answer',{answer:'What’s the Creme Brulee?'});assert.equal(r.scores[c.id],200);
  assert.equal(view().solution,'crème brûlée');expire();assert.equal(r.control,c.id);
  assert.throws(()=>act(c,'pick',{cell:0}));
});
test('each public clue gives one blank per canonical letter or digit, grouped by word, through the reveal',()=>{
  const {r,players:[a,b],act,view,expire}=setup('aurora-quiz');
  const examples=[
    ['candy cane','_____ ____'],['crème brûlée'.normalize('NFD'),'_____ ______'],
    ['Rubik’s Cube','_____’_ ____'],['A twenty-one','_ ______-___'],['64','__']
  ];
  for(const [answer,mask] of examples){
    const index=r.cells.findIndex((cell,i)=>!cell.used&&i!==r.star);
    r.cells[index].answers=[answer,'alternate'];
    assert.equal(view().answerMask,undefined);
    act(a,'pick',{cell:index});
    for(const get of [()=>view(a),()=>view(b),()=>view()]){
      assert.equal(get().answerMask,mask);assert.equal(get().solution,undefined);
      assert.ok(get().cells.every(cell=>!('answerMask' in cell)));
    }
    expire();act(b,'buzz');act(b,'answer',{answer:'wrong'});assert.equal(view().answerMask,mask);
    act(a,'buzz');act(a,'answer',{answer:'alternate'});
    assert.equal(view().answerMask,mask);assert.equal(view().solution,answer);expire();
  }
  r.cells[r.star].answers=['candy cane'];act(a,'pick',{cell:r.star});
  assert.equal(view().answerMask,undefined);act(a,'wager',{amount:100});
  assert.equal(view().answerMask,'_____ ____');expire();r.cells.forEach(cell=>cell.used=true);
  r.final=['Holiday kitchen','Name this frozen dessert.','ice cream'];expire();
  assert.equal(view(a).answerMask,undefined);assert.equal(view().clue,undefined);
  expire();assert.equal(view().answerMask,'___ _____');assert.equal(view().solution,undefined);
  expire();assert.equal(view().solution,'ice cream');
});
test('Star Wager hides its clue until the bet, and Aurora Finale settles twenty private wagers exactly once',()=>{
  const {r,players,act,view,expire}=setup('aurora-quiz',20),a=players[0],b=players[1];
  r.scores[a.id]=1800;r.scores[b.id]=400;
  act(a,'pick',{cell:r.star});assert.equal(r.phase,'starWager');assert.equal(view(a).clue,undefined);
  assert.equal(r.end-r.since,30000);
  assert.equal(view(a).maxWager,1800);assert.throws(()=>act(a,'wager',{amount:1801}));assert.throws(()=>act(b,'wager',{amount:100}));
  act(a,'wager',{amount:800});assert.equal(view().stake,800);assert.ok(view().clue);
  assert.equal(r.end-r.since,8000);
  act(a,'typing');
  assert.equal(r.end-r.since,28000);
  expire();assert.equal(r.scores[a.id],1000);assert.equal(r.phase,'reveal');
  r.cells.forEach(c=>c.used=true);expire();assert.equal(r.phase,'finalWager');assert.equal(view().clue,undefined);
  assert.equal(r.end-r.since,60000);
  for(const p of players){
    act(p,'wager',{amount:Math.max(0,r.scores[p.id])});
    if(p===a){assert.throws(()=>act(a,'wager',{amount:2}));assert.equal(view(b).myWager,null);assert.equal(view().myWager,undefined);}
  }
  assert.equal(r.phase,'finalAnswer');const deadline=r.end;
  assert.throws(()=>act(a,'typing'));
  assert.equal(deadline-r.since,30000);
  for(const p of players){
    act(p,'answer',{answer:p===a?r.final[2]:'wrong'});
    if(p===a){assert.equal(view().finalRows,undefined);assert.throws(()=>act(a,'answer',{answer:'again'}));}
  }
  assert.equal(r.phase,'finalReveal');assert.ok(r.since<deadline);assert.equal(view().finalRows.length,20);
  assert.equal(r.scores[a.id],2000);assert.equal(r.scores[b.id],0);expire();
  assert.equal(r.phase,'done');assert.equal(Shows.tick(r,r.since+100000),false);assert.equal(r.scores[a.id],2000);
});
test('the live clock brings unattended solo shows to complete standings; leaving releases the podium',()=>{
  for(const slug of Object.keys(Shows.games)){
    const {r,players:[a],view,act}=setup(slug,1);assert.equal(r.roster.length,3);
    let sawGuest=false;
    for(let n=1;n<900&&r.phase!=='done';n++){
      const before=r.tag;Shows.tick(r,1000+n*1000);
      if(before!==r.tag&&r.people[r.active||r.owner||r.control]?.bot)sawGuest=true;
    }
    assert.equal(r.phase,'done');assert.equal(sawGuest,true);assert.equal(view().standings.length,3);
    if(slug==='aurora-quiz')assert.equal(r.cells.filter(c=>c.used).length,12);
    act(a,'leave');assert.equal(r.phase,'lobby');assert.equal(view().roster.length,0);
  }
});
test('both game-show controllers, QR codes, room cookies and read-only TV work over local HTTP',async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gift-show-test-')),app=createApp({dataDir:dir,linkIPs:['127.0.0.1'],schedule:false});
  t.after(async()=>{await app.close();fs.rmSync(dir,{recursive:true,force:true});});
  await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));const base=app.urls()[0];
  const stage=await fetch(base+'/art/aurora-stage.jpg',{method:'HEAD'});
  assert.equal(stage.status,200);assert.equal(stage.headers.get('content-type'),'image/jpeg');
  for(const slug of Object.keys(Shows.games)){
    const route='/try/'+slug,room='show-'+slug;
    for(const suffix of ['','/tv','/tv/'])assert.match(await(await fetch(base+route+suffix)).text(),/src="\/show.js"/);
    assert.equal(await(await fetch(base+'/join.svg?room='+room)).text(),qrSvg(base+route));
    const post=(data,cookie='',role='play')=>fetch(base+'/api/action?room='+room+'&role='+role,{method:'POST',headers:{'content-type':'application/json',cookie},body:JSON.stringify(data)});
    const controller=await post({type:'join',name:'Family player'}),cookie=controller.headers.get('set-cookie').split(';')[0],s=await controller.json();
    const group=await Promise.all(Array.from({length:19},(_,i)=>post({type:'join',name:'Contestant '+i})));
    assert.ok(group.every(res=>res.ok));assert.equal((await post({type:'join',name:'One more'})).status,400);
    const match=await(await post({type:'start',tag:s.tag},cookie)).json();assert.equal(match.roster.length,20);
    assert.equal((await post({type:'start',tag:match.tag},cookie,'tv')).status,403);
    const read=async role=>(await(await fetch(base+'/api/state?room='+room+'&role='+role,{headers:{cookie}})).json());
    assert.equal((await read('play')).me.id,s.me.id);assert.equal((await read('tv')).me,null);
    if(slug==='aurora-quiz'){
      const pick=await(await post({type:'pick',cell:0,tag:match.tag},cookie)).json();
      Shows.tick(app.rooms[room],pick.end);
      const tag=app.rooms[room].tag, contenders=[controller,...group].slice(0,10);
      const arrivals=await Promise.all(contenders.map(x=>post({type:'buzz',tag},x.headers.get('set-cookie').split(';')[0])));
      assert.equal(arrivals.filter(x=>x.status===200).length,1);assert.equal(arrivals.filter(x=>x.status===409).length,9);
    }
  }
  assert.equal(app.rooms.live.phase,'lobby');assert.equal(fs.existsSync(path.join(dir,'tournament.json')),false);
});
