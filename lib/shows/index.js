'use strict';
const C=require('../core'), wheel=require('./peppermint-spin'), quiz=require('./aurora-quiz');
const {games}=require('../../public/show-data'),{claim,humans}=require('../practice-seats');
const game=r=>r.show==='aurora-quiz'?quiz:wheel;
function fresh(show) {
  return {show,people:{},roster:[],scores:{},phase:'lobby',tag:C.uid(),since:0,end:0,serial:0};
}
function start(r,now) {
  C.requireRule(['lobby','done'].includes(r.phase),'This show is already on air.',409);
  const players=humans(r);C.requireRule(players.length,'Take a podium first.');
  r.people=Object.fromEntries(players.map(p=>[p.id,p]));
  for(const [i,name] of ['Clementine','Jasper'].entries()){
    if(Object.keys(r.people).length>=3)break;
    const id='guest-'+i;r.people[id]={id,name,bot:true,icon:players.length+i};
  }
  r.roster=Object.keys(r.people);r.scores=Object.fromEntries(r.roster.map(id=>[id,0]));
  game(r).start(r,now);
}
function tick(r,now){return !!r.end&&game(r).tick(r,now);}
function action(r,p,a,now) {
  C.requireRule(p&&!p.bot,'Take a podium first.',403);
  if(a.type==='leave'){
    if(r.roster.includes(p.id)){p.bot=true;delete p.token;}else delete r.people[p.id];
    if(!humans(r).length)Object.assign(r,fresh(r.show),{serial:r.serial});
    return;
  }
  C.requireRule(a.tag===r.tag,'This turn has ended.',409);
  if(a.type==='start')return start(r,now);
  C.requireRule(r.end&&now<r.end,'This turn has closed.',409);
  if(a.type==='next'&&['reveal','finalReveal'].includes(r.phase)){
    C.requireRule(humans(r).length===1,'Everyone gets time to read the reveal.');return game(r).next(r,now);
  }
  game(r).action(r,p,a,now);tick(r,now);
}
function view(r,id,role,now,links) {
  const p=role==='play'&&r.people[id]&&!r.people[id].bot?r.people[id]:null;
  const roster=(r.phase==='lobby'?humans(r):r.roster.map(id=>r.people[id])).map(({id,name,bot,icon})=>({id,name,bot,icon}));
  const standings=C.rank(r.roster,id=>[r.scores[id]]).map(row=>({id:row.id,score:row.key[0],place:row.place,points:row.points}));
  const s={show:r.show,room:'show-'+r.show,role,phase:r.phase,tag:r.tag,revision:r.serial,now,since:r.since,
    end:r.end,links,roster,standings,humans:humans(r).length,me:p?{id:p.id,name:p.name}:null};
  return r.phase==='lobby'?s:{...s,...game(r).view(r,p)};
}
module.exports={games,fresh,claim,start,action,tick,view};
