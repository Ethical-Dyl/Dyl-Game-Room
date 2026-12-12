'use strict';
const {randomBytes} = require('node:crypto');
const C = require('./core');
const humans = room => Object.values(room.people).filter(p => !p.bot);
function claim(room, name) {
  C.requireRule(['lobby','done'].includes(room.phase), 'This game is underway. Join after the final standings.', 409);
  const players = humans(room);
  C.requireRule(players.length < 20, 'All 20 seats are taken.');
  name = C.clean(name, 24);
  if (!name) {
    let n = 1;
    do { name = 'Player ' + n++; } while (players.some(p => C.normal(p.name) === C.normal(name)));
  }
  C.requireRule(!players.some(p => C.normal(p.name) === C.normal(name)), 'That name is in use. Add an initial.');
  const id = C.uid();
  return room.people[id] = {id, name, icon:players.length, bot:false, token:randomBytes(24).toString('hex')};
}
module.exports = {humans,claim};
