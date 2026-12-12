'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const {createApp} = require('../server');

test('a LAN player enrolls once, owns their cropped photo and can use the same card in other rooms', async t => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gift-enrollment-'));
  let app, base;
  async function start() {
    app = createApp({dataDir, linkIPs:['127.0.0.1'], schedule:false});
    await new Promise(resolve => app.server.listen(0, '127.0.0.1', resolve));
    base = app.urls()[0];
  }
  await start();
  t.after(async () => { await app.close(); fs.rmSync(dataDir, {recursive:true,force:true}); });
  const cookieOf = res => res.headers.get('set-cookie').split(';')[0];
  const request = (room, cookie = '', body, role = 'play') => fetch(base + '/api/' +
    (body ? 'action' : 'state') + '?room=' + room + '&role=' + role, {
      method:body ? 'POST' : 'GET', headers:{cookie,'content-type':'application/json'},
      body:body ? JSON.stringify(body) : undefined
    });
  for (const url of ['/', '/questions', '/join?game=aurora-quiz'])
    assert.match(await (await fetch(base + url)).text(), /src="\/enroll\.js"/);
  assert.equal((await fetch(base + '/enroll.js')).status,200);
  assert.equal((await request('live', '', {type:'join', name:'Robin', photo:{data:'bad'}})).status, 400);
  assert.equal(Object.keys(app.rooms.live.people).length, 0);
  const data = fs.readFileSync(path.join(__dirname,'fixtures','cast-face.jpg')).toString('base64');
  const joined = await request('live', '', {type:'join',name:'Robin',seat:false,photo:{data}});
  assert.equal(joined.status,200);
  const cookie = cookieOf(joined), own = await joined.json(), id = own.me.id;
  assert.equal(own.me.name,'Robin');
  assert.ok(own.me.portrait);
  assert.equal(own.me.traits,undefined);
  assert.equal(own.roster.length,0);
  assert.match(await (await fetch(base+'/',{headers:{cookie}})).text(),/src="\/app\.js"/);
  assert.equal((await request('live',cookie,{type:'seat'})).status,200);
  assert.equal((await (await request('live',cookie,{type:'join',name:'Robin'})).json()).roster.length,1);
  const other = await request('live','',{type:'join',name:'Finch'});
  const tv = await (await request('live',cookie,undefined,'tv')).json();
  assert.equal(tv.roster.find(p=>p.id===id).portrait,own.me.portrait);
  assert.equal((await request('live',cookieOf(other),{type:'myPortrait',id,data:null})).status,403);
  for (const room of ['show-aurora-quiz','show-peppermint-spin','studio-sketch-spot','pit-party','reality-shift','spooky-manor','spooky-seance','spooky-guestbook']) {
    const player = await (await request(room,cookie)).json();
    assert.equal(player.playerCard.name,'Robin',room);
    assert.equal((await (await request(room)).json()).playerCard,undefined);
    assert.equal((await (await request(room,cookie,undefined,'tv')).json()).playerCard,undefined);
    const res = await request(room,cookie,{type:'join'});
    assert.equal(res.status,200,room);
    const seat = (await res.json()).me;
    assert.equal(seat.name,'Robin',room);
    assert.equal((await (await request(room,cookie)).json()).me.id,seat.id,'reconnect with player card');
    const audience = await (await request(room,'',undefined,'tv')).json();
    assert.equal(audience.roster.find(member => member.id === seat.id).portrait,own.me.portrait);
    const picture = await fetch(base + '/api/portrait?' + new URLSearchParams({room,id:seat.id,v:own.me.portrait}));
    assert.equal(Buffer.from(await picture.arrayBuffer()).toString('base64'),data);
    const again = await request(room,cookie,{type:'join'});
    assert.equal((await again.json()).me.id,seat.id,room);
  }
  await app.close(); await start();
  const saved = await (await request('live',cookie)).json();
  assert.equal(saved.me.id,id); assert.equal(saved.me.portrait,own.me.portrait);
  const changed = await (await request('live',cookie,{type:'myPortrait',id,data})).json();
  assert.notEqual(changed.me.portrait,saved.me.portrait);
  assert.equal((await (await request('live',cookie,{type:'myPortrait',id,data:null})).json()).me.portrait,undefined);
});
