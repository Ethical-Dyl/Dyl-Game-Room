'use strict';
const C = require('../lib/core'), Room = require('../lib/room');
const Studio = require('../lib/studio'), Pit = require('../lib/pit-party');
const Reality = require('../lib/reality-shift');
const Shows = require('../lib/shows'), Arcade = require('../lib/spooky');

// The build and browser both derive their allowed routes from the practice catalogue.
const games = new Map([['pit-party', {page:'pit', engine:Pit}], ['reality-shift', {page:'reality', engine:Reality}]]);
for (const [page, engine] of [['studio',Studio], ['show',Shows], ['spooky',Arcade]])
  for (const slug of Object.keys(engine.games)) games.set(slug, {page,engine});
for (const slug of [...C.modeIds, ...Object.keys(C.D.practicePlayoffs)])
  games.set(slug, {page:'index',engine:Room});

function createSession(slug) {
  const {engine} = games.get(slug);
  const practice = engine === Room;
  const room = practice ? {...C.fresh(true),tryGame:slug} : engine.fresh(slug);
  const instance = C.uid();
  let player, lastBot = 0;
  function view(tv, now) {
    const role = tv ? 'tv' : practice ? 'review' : 'play';
    const id = tv ? null : player?.id;
    const s = practice ? Room.snapshot(room,id,role,true,now,[]) : engine.view(room,id,role,now,[]);
    if (s.gallery) for (const card of s.gallery)
      card.image = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(Studio.drawing(room,card.key));
    return {...s,instance};
  }
  function tick(now) {
    let changed = engine.tick(room,now);
    if (practice && now - lastBot >= 430) {
      lastBot = now;
      changed = Room.bots(room,now) || changed;
    }
    if (changed) room.serial++;
    return changed;
  }
  function act(action, now) {
    tick(now);
    if (practice) {
      if (action.type === 'practiceJoin') {
        player ??= C.addPerson(room,'You',true);
        if (room.phase === 'lobby') Room.action(room,player,{type:'reviewReplay'},true,now);
      } else {
        Room.action(room,player,action,true,now);
      }
    } else if (action.type === 'join') {
      player ??= engine.claim(room,'You');
      if (action.playNow && ['lobby','done'].includes(room.phase)) engine.start(room,now);
    } else {
      engine.action(room,player,action,now);
      if (action.type === 'leave') player = null;
    }
    room.serial++;
  }
  return {instance,view,tick,act,interval:engine===Pit ? 50 : 110};
}
module.exports = {games,createSession,trackView:Pit.trackView};
