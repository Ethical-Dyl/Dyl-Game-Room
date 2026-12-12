'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const {games} = require('./session.cjs');
const out = path.join(__dirname, 'dist');
const script = new vm.Script(fs.readFileSync(path.join(out,'demo.js'),'utf8'));

test('only the named workers.dev demo is enabled without preview URLs', () => {
  const config = fs.readFileSync(path.join(__dirname,'wrangler.toml'),'utf8');
  assert.match(config,/^name = "dyl-game-room"$/m);
  assert.match(config,/^workers_dev = true$/m);
  assert.match(config,/^preview_urls = false$/m);
  assert.match(config,/^directory = "\.\/dist"$/m);
});

test('the demo blocks outbound gameplay, framing and device permissions', () => {
  const headers = fs.readFileSync(path.join(out,'_headers'),'utf8');
  assert.ok(headers.startsWith('/*\n'));
  for (const rule of ["default-src 'none';","script-src 'self';","style-src 'self';","worker-src 'none';",
    "connect-src 'none';","form-action 'none'","frame-ancestors 'none';",
    'Cross-Origin-Opener-Policy: same-origin','Cross-Origin-Embedder-Policy: require-corp','Cross-Origin-Resource-Policy: same-origin',
    'Strict-Transport-Security: max-age=31536000','Permissions-Policy: camera=(), microphone=(), geolocation=()',
    'Referrer-Policy: no-referrer','X-Content-Type-Options: nosniff']) assert.ok(headers.includes(rule),rule);
});

test('only static practice routes are built and live decks stay on the laptop', () => {
  const config = fs.readFileSync(path.join(__dirname,'wrangler.toml'),'utf8');
  assert.deepEqual(config.match(/^\[.*\]/gm),['[assets]']);
  assert.doesNotMatch(config,/^\s*(?:main|run_worker_first|binding|routes?)\s*=/m);
  const files = fs.readdirSync(out,{recursive:true}).filter(name=>fs.statSync(path.join(out,name)).isFile());
  assert.ok(files.length <= 20000);
  for (const name of files) {
    assert.ok(fs.statSync(path.join(out,name)).size <= 25 * 1024 * 1024,name);
    assert.doesNotMatch(name,/tournament\.json|enroll\.|\.game-data|\.env|server\.js/);
  }
  const pages = ['try.html', ...[...games.keys()].flatMap(slug=>['try/'+slug+'.html','try/'+slug+'/tv.html'])];
  const approved = fs.readFileSync(path.join(__dirname,'assets.txt'),'utf8').trim().split(/\s+/);
  assert.deepEqual(files.sort(),[...approved,...pages,'demo.js','_headers','_redirects'].sort());
  assert.deepEqual(files.filter(f=>f.endsWith('.html')).sort(),pages.sort());
  for (const name of approved.filter(f=>f.endsWith('.js'))) {
    const code = fs.readFileSync(path.join(out,name),'utf8');
    for (const [,link] of code.matchAll(/(?:from\s*|import\(\s*)['"](\.\.?\/[^'"]+\.js)['"]/g))
      assert.ok(approved.includes(path.posix.join(path.posix.dirname(name),link)),name+' imports '+link);
  }
  for (const name of pages) {
    const page = fs.readFileSync(path.join(out,name),'utf8');
    const scripts = page.match(/<script\b[^>]*>/gi);
    assert.match(scripts[0],/src="\/demo\.js"/);
    for (const tag of [...scripts,...page.match(/<link rel="stylesheet"[^>]*>/gi)]) {
      const link = tag.match(/ (?:src|href)="\/([\w.-]+\.(?:js|css))"/)?.[1];
      assert.ok(files.includes(link),name+' '+tag);
      const hash = require('node:crypto').hash('sha384',fs.readFileSync(path.join(out,link)),'base64');
      assert.ok(tag.includes(' integrity="sha384-'+hash+'"'),name+' '+link);
    }
    for (const [,link] of page.matchAll(/(?:src|href)="\/([^"#]+)"/g)) assert.ok(files.includes(link),link);
  }
  const bundle = fs.readFileSync(path.join(out,'demo.js'),'utf8');
  const party = require('../lib/party');
  for (const [slug,deck] of Object.entries(require('../lib/party-decks'))) {
    const sample = party.deal(slug,true);
    for (const card of deck) assert.equal(bundle.includes(card.question),sample.includes(card),slug);
  }
});

function page(slug, tv=false) {
  // Simulate a spectator requesting updates from the built controller.
  let channel;
  class BroadcastChannel {
    constructor() { channel=this; }
    postMessage(snapshot) {
      assert.equal(snapshot.me,null,slug);
      assert.doesNotMatch(JSON.stringify(snapshot),/"(?:token|cardId|draft|ownQuestions)":/,slug);
    }
  }
  const ctx = {URL,Response,crypto:require('node:crypto').webcrypto,window:{BroadcastChannel},BroadcastChannel,addEventListener(){},
    location:new URL('https://example.invalid/try/' + slug + (tv?'/tv':''))};
  script.runInNewContext(ctx);
  if (!tv) channel.onmessage({data:'watch'});
  return ctx.GameDemo;
}
async function act(controller, type, data={}) {
  const response = await controller.fetch('/api/action',{body:JSON.stringify({type,...data})});
  const s = await response.json();
  assert.equal(response.status,200,s.error);
  return s;
}

for (const [slug,{page:template}] of games) {
  test('built demo starts ' + slug + ' with bots and a read-only TV',async () => {
    const controller = page(slug), tv = page(slug,true);
    const state = async tab => (await tab.fetch('/api/state')).json();
    assert.equal((await tv.fetch('/api/action')).status,403);
    let s;
    if (template==='index') {
      s = await act(controller,'practiceJoin');
      assert.equal(s.phase,s.game?'game':'playoff');
      for(let n=0;n<45 && ['game','playoff'].includes(s.phase);n++) s=await act(controller,'reviewFast');
      assert.ok(['result','playoffResult'].includes(s.phase));
      s=await act(controller,'reviewReplay');
    } else {
      s=await act(controller,'join');
      s=await act(controller,'start',{tag:s.tag});
      if(template==='studio'){
        s=await act(controller,'draw',{tag:s.tag,strokes:[[0,[50,80,90,100]]]});
        assert.equal(s.phase,'vote');
        assert.equal(s.gallery.length,3);
        for (const entry of s.gallery) assert.match(entry.image,/^data:image\/svg\+xml;/);
      } else if(template==='reality'){
        s=await act(controller,'choose',{tag:s.tag,choice:'left'});
        assert.equal(s.phase,'reveal');
        assert.equal(s.count,s.roster.length);
      }
    }
    assert.ok(s.me && s.roster.length>=2);
    assert.notEqual(s.phase,'lobby');
    assert.equal((await state(page(slug))).phase,'lobby');
  });
}
