'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const {createApp} = require('../server'), {qrSvg} = require('../lib/qr');

test('Reality Shift reconnects two phones and keeps their doors private until the TV reveal', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gift-reality-'));
  const app = createApp({dataDir:dir, linkIPs:['127.0.0.1'], clock:() => 1000, schedule:false});
  t.after(async () => { await app.close(); fs.rmSync(dir, {recursive:true, force:true}); });
  await new Promise((resolve, reject) => app.server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const base = app.urls()[0], route = base + '/try/reality-shift';
  for (const suffix of ['', '/tv', '/tv/']) {
    const res = await fetch(route + suffix);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-security-policy'), /script-src 'self' 'wasm-unsafe-eval';/);
    assert.match(await res.text(), /src="\/reality\.js"/);
  }
  const wasm = await fetch(base + '/reality.wasm');
  assert.equal(wasm.headers.get('content-type'), 'application/wasm');
  assert.equal(WebAssembly.validate(await wasm.arrayBuffer()), true);
  assert.doesNotMatch((await fetch(base + '/try')).headers.get('content-security-policy'), /unsafe-eval/);
  assert.equal(await (await fetch(base + '/join.svg?room=reality-shift')).text(), qrSvg(route));

  async function request(phone, action, role = 'play', status = 200) {
    const endpoint = action ? 'action' : 'state';
    const res = await fetch(base + '/api/' + endpoint + '?room=reality-shift&role=' + role, {
      method:action ? 'POST' : 'GET', headers:{cookie:phone.cookie || '', 'content-type':'application/json'},
      body:action ? JSON.stringify(action) : undefined
    });
    const state = await res.json();
    assert.equal(res.status, status, state.error);
    if (res.headers.has('set-cookie')) phone.cookie = res.headers.get('set-cookie').split(';')[0];
    return state;
  }
  const a = {}, b = {};
  const first = await request(a, {type:'join', name:'Robin'});
  const second = await request(b, {type:'join', name:'Finch'});
  const {tag} = await request(a, {type:'start', tag:second.tag});
  const left = {type:'choose', choice:'left', tag};
  await request(a, left, 'tv', 403);
  await request(a, left);
  const resumed = await request(a);
  assert.equal(resumed.me.id, first.me.id);
  assert.equal(resumed.me.choice, 'left');
  const tv = await request(a, null, 'tv');
  assert.equal(tv.me, null);
  assert.equal(tv.count, 1);
  for (const view of [tv, await request(b)])
    assert.doesNotMatch(JSON.stringify(view), /"(left|right|token|result|choices|collapsed)"/);
  const reveal = await request(b, {type:'choose', choice:'right', tag});
  assert.equal(reveal.phase, 'reveal');
  assert.deepEqual(reveal.result.choices, {[first.me.id]:'left', [second.me.id]:'right'});
  assert.deepEqual((await request(a, null, 'tv')).result, reveal.result);
});
