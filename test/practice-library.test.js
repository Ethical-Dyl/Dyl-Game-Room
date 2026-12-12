'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), vm = require('node:vm');
const {createApp} = require('../server'), {qrSvg} = require('../lib/qr');
const D = require('../public/data'), arcade = require('../public/spooky-data');
const {games:studio} = require('../public/studio-data');
const {games:shows} = require('../public/show-data');
const familyGames = [...Object.keys(D.modes), ...Object.keys(D.challengeNames)];

test('the Game Room links every game to its controller and TV and every category to its shelf', () => {
  const page = vm.createContext({});
  page.window = page;
  for (const script of ['data', 'ui', 'spooky-data', 'studio-data', 'pit-data', 'show-data', 'spooky-views'])
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../public', script + '.js'), 'utf8'), page);
  const html = page.SpookyViews.hub();
  const links = [...html.matchAll(/href="\/try\/([a-z-]+)"/g)].map(m => m[1]);
  assert.deepEqual(links.sort(), [...familyGames, ...Object.keys(arcade), ...Object.keys(studio), ...Object.keys(shows), 'pit-party', 'reality-shift'].sort());
  assert.equal(new Set(links).size, 16);
  assert.equal(links.length, 16);
  const displays = [...html.matchAll(/href="\/try\/([a-z-]+)\/tv"/g)].map(m => m[1]);
  assert.deepEqual(displays.sort(), links);
  const categories = [...html.matchAll(/href="#([a-z-]+)"/g)].map(m => m[1]);
  assert.deepEqual(categories, ['shows', 'studio', 'tournament', 'arcade', 'tiebreakers']);
  for (const category of categories) assert.ok(html.includes('id="' + category + '"'));
});

test('each family practice launches once, runs bots, retains its results and replays independently', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gift-library-test-'));
  let now = 100000;
  const app = createApp({dataDir:dir, linkIPs:['127.0.0.1'], clock:() => now, schedule:false});
  t.after(async () => { await app.close(); fs.rmSync(dir, {recursive:true, force:true}); });
  await new Promise(resolve => app.server.listen(0, '127.0.0.1', resolve));
  const base = app.urls()[0], cookies = new Map();
  const state = async (room, role = 'tv') =>
    (await fetch(base + '/api/state?room=' + room + '&role=' + role, {headers:{cookie:cookies.get(room) || ''}})).json();
  async function act(room, action, role = 'review', status = 200) {
    const res = await fetch(base + '/api/action?room=' + room + '&role=' + role, {
      method:'POST', headers:{'content-type':'application/json', cookie:cookies.get(room) || ''}, body:JSON.stringify(action)
    });
    const result = await res.json();
    assert.equal(res.status, status, result.error);
    if (res.headers.has('set-cookie')) cookies.set(room, res.headers.get('set-cookie').split(';')[0]);
    return result;
  }
  const marker = s => s.game?.id || s.challenges[0].id, first = new Map();
  await act('live', {type:'join', name:'Family player'}, 'play');
  const saveFile = path.join(dir, 'tournament.json'), before = fs.readFileSync(saveFile);
  for (const slug of familyGames) {
    const room = 'try-' + slug, route = '/try/' + slug;
    for (const suffix of ['', '/tv', '/tv/']) {
      const res = await fetch(base + route + suffix);
      assert.equal(res.status, 200);
      assert.match(await res.text(), /src="\/app.js"/);
    }
    assert.equal(await (await fetch(base + '/join.svg?room=' + room)).text(), qrSvg(base + route));
    assert.equal((await state(room)).phase, 'lobby');
    const s = await act(room, {type:'practiceJoin'});
    assert.equal(s.room, room);
    assert.equal(s.tryGame, slug);
    assert.equal(s.roster.length, 20);
    if (D.modes[slug]) assert.equal(s.game.type, slug);
    else {
      assert.equal(s.challenges[0].kind, slug);
      assert.equal(s.challenges[0].ids.length, D.practicePlayoffs[slug].players);
      assert.ok(s.challenges[0].playing);
    }
    first.set(slug, marker(s));
    assert.equal(marker(await act(room, {type:'practiceJoin'})), marker(s));
    assert.equal((await state(room)).me, null);
    await act(room, {type:'reviewReplay'}, 'tv', 403);
  }
  now += 6500; app.pulse();
  now += 5900; app.pulse();
  assert.ok((await state('try-trivia')).game.locked > 0);
  for (const slug of ['guess','hippos','bingo','survey','wavelength']) {
    for (const suffix of ['','/tv','/tv/']) {
      const res = await fetch(base + '/try/' + slug + suffix, {redirect:'manual'});
      assert.equal(res.status,302); assert.equal(res.headers.get('location'),'/try');
    }
    const room = (slug === 'wavelength' ? 'studio-' : 'try-') + slug;
    assert.equal((await fetch(base + '/api/state?room=' + room)).status,404);
  }
  for (const slug of familyGames) {
    const room = 'try-' + slug;
    let s = await state(room, 'review');
    assert.equal(marker(s), first.get(slug));
    for (let step = 0; step < 45 && ['game','playoff'].includes(s.phase); step++)
      s = await act(room, {type:'reviewFast'});
    assert.equal(s.phase, D.modes[slug] ? 'result' : 'playoffResult');
  }
  now += 3600000; app.pulse();
  for (const slug of familyGames) {
    const room = 'try-' + slug;
    assert.equal((await act(room, {type:'practiceJoin'})).phase, D.modes[slug] ? 'result' : 'playoffResult');
    assert.notEqual(marker(await act(room, {type:'reviewReplay'})), first.get(slug));
  }
  assert.equal((await state('rehearsal')).phase, 'lobby');
  assert.equal((await state('live')).phase, 'lobby');
  assert.deepEqual(fs.readFileSync(saveFile), before);
});
