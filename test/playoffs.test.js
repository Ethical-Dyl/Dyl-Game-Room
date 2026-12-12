'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const C = require('../lib/core'), R = require('../lib/room'), P = require('../lib/playoffs');
const page = vm.createContext({});
page.window = page;
for (const file of ['data', 'ui', 'playoff-views'])
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../public', file + '.js'), 'utf8'), page);
const {playoffs, playoffReport} = page.PlayoffViews;

function parallel() {
  const r = C.fresh();
  for (let i=1; i<=11; i++) C.addPerson(r, 'Relative ' + i);
  R.launch(r, 1000);
  P.start(r, 'gift', [r.roster.slice(0,2), r.roster.slice(2,5), r.roster.slice(5)], 2000);
  return r;
}

test('Silent Night keeps parallel timers and submission counts off the public stage', () => {
  const r = parallel(), [watch] = r.playoffs, [a,b] = watch.ids, t = watch.start;
  const screen = id => playoffs(R.snapshot(r,id,id ? 'play' : 'tv',false,t),{});
  assert.match(screen(a),/>Start</);
  P.action(r,a,{type:'silentStart',tag:watch.id},t);
  assert.match(screen(a),/>Stop</);
  P.action(r,a,{type:'silentStop',tag:watch.id,value:11980},t+11980);
  assert.equal(P.view(r,a,t+12000)[0].mine,undefined);
  for (const id of [null,a,b]) assert.doesNotMatch(screen(id),/data-clock|data-challenge-count|11980/);
  P.resolve(r,watch.end);
  assert.match(playoffReport(R.snapshot(r,a,'play',false,watch.end)),/20 ms early/);
});

test('every ornament appears once and an earlier deadline closes just that group', () => {
  const r = parallel(), [,tree,team] = r.playoffs, [a,b] = tree.ids;
  const view = (id,t) => R.snapshot(r,id,'play',false,t);
  assert.equal(view(a,tree.start-1).challenges[1].end,tree.start);
  assert.doesNotMatch(playoffs(view(a,tree.start-1),{}),/class="bauble/);
  const active = playoffs(view(a,tree.start),{});
  assert.equal((active.match(/class="bauble/g)||[]).length,tree.ornaments.length);
  P.action(r,a,{type:'estimate',tag:tree.id,value:0},tree.start+10);
  assert.match(playoffs(view(a,tree.start+10),{}),/Your guess · 0/);
  assert.equal(view(b,tree.start+10).challenges[1].mine,undefined);
  R.tick(r,tree.end-1);
  assert.equal(R.tick(r,tree.end),true);
  assert.equal(r.phase,'playoff');
  assert.doesNotMatch(playoffs(view(b,tree.end),{}),/data-form="estimate"/);
  assert.throws(()=>P.action(r,b,{type:'estimate',tag:tree.id,value:1},tree.end),/not taking entries/);
  assert.equal(P.phase(team,tree.end),'play');
});

test('lineup hides the solution after study and only restores a submitted parade to its owner', () => {
  const r = parallel(), [,,team] = r.playoffs, [a,b] = team.ids;
  const view = (id,t) => R.snapshot(r,id,'play',false,t);
  assert.deepEqual(view(a,team.start).challenges[2].order,team.order);
  const recall = view(a,team.recall);
  assert.equal(recall.challenges[2].order,undefined);
  const partial = playoffs(recall,{orders:{[team.id]:[0,2]}});
  assert.equal((partial.match(/data-act="deer"/g)||[]).length,6);
  assert.equal((partial.match(/class="order-slot filled"/g)||[]).length,2);
  assert.match(partial,/data-act="lineup"[^>]*disabled/);
  const filled = playoffs(recall,{orders:{[team.id]:team.choices}});
  assert.doesNotMatch(filled,/data-act="lineup"[^>]*disabled/);
  P.action(r,a,{type:'lineup',tag:team.id,value:team.choices},team.recall+100);
  assert.deepEqual(view(a,team.recall+101).challenges[2].mine,team.choices);
  assert.equal(view(b,team.recall+101).challenges[2].mine,undefined);
  assert.doesNotMatch(playoffs(view(a,team.recall+101),{}),/data-act="deer"/);
});
