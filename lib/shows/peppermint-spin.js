'use strict';
const {randomInt}=require('node:crypto'), C=require('../core'), D=require('../../public/show-data');
const {puzzles,bonuses}=require('./content'),{phase}=require('./rules');
const phrase=r=>r.deck[r.round][1];
const mask=(answer,letters)=>answer.replace(/[A-Z]/g,c=>letters.includes(c)?c:'_');
const exact=value=>C.normal(C.clean(value,100)).replaceAll(' ','');
function turn(r,now,pass=false) {
  if(pass)r.active=r.roster[(r.roster.indexOf(r.active)+1)%r.roster.length];
  r.attempted={};phase(r,'turn',now,18);
}
function newPuzzle(r,now) {
  r.used='';r.lastLetter='';r.wedgesMoved=0;r.from=0;r.angle=0;r.wedge=null;
  r.wallet=Object.fromEntries(r.roster.map(id=>[id,0]));r.picks={};r.entries={};r.winners=[];
  r.active=r.roster[r.round%r.roster.length];r.message='';r.roundEnd=now+95000;
  if(r.round===2){r.used=D.bonus;phase(r,'bonus',now,50);}
  else turn(r,now);
}
function start(r,now) {
  r.deck=[...C.shuffle(puzzles).slice(0,2),C.shuffle(bonuses)[0]];r.round=0;newPuzzle(r,now);
}
function reveal(r,now,solver) {
  if(solver){
    const pay=Math.max(1000,r.wallet[solver]);r.scores[solver]+=pay;r.winners=[solver];
    r.message=r.people[solver].name+' solved it and banked $'+pay.toLocaleString('en-US')+'.';
  } else if(r.round===2){
    r.winners=r.roster.filter(id=>r.entries[id] && exact(r.entries[id])===exact(phrase(r)));
    for(const id of r.winners)r.scores[id]+=2000;
    const who=r.winners.length===r.roster.length?'Everyone':r.winners.length>3?r.winners.length+' players':r.winners.map(id=>r.people[id].name).join(', ');
    r.message=who?who+' earned the $2,000 bonus.':'The bonus puzzle held out.';
  } else r.message='Time is up on this puzzle.';
  phase(r,'reveal',now,7);
}
function next(r,now){
  if(r.round===2)phase(r,'done',now);else {r.round++;newPuzzle(r,now);}
}
function spin(r,now){
  r.wedge=randomInt(D.wedges.length);r.from=r.angle%360;
  const target=(360-r.wedge*360/D.wedges.length)%360;
  r.angle=r.from+1080+(target-r.from+360)%360;r.wedgesMoved++;r.lastLetter='';
  r.message=r.people[r.active].name+' spun the wheel.';phase(r,'spin',now,2.5);
}
function land(r,now){
  const value=D.wedges[r.wedge];
  if(typeof value==='number'){
    r.message='$'+value+' for each matching consonant.';phase(r,'consonant',now,14);
  } else {
    const player=r.people[r.active].name;
    if(value==='MELTDOWN')r.wallet[r.active]=0;
    r.message=value==='MELTDOWN'?player+' hit Meltdown and lost their puzzle cash.':player+' landed on Skip Turn.';
    turn(r,now,true);
  }
}
function letter(r,key,buy,now) {
  C.requireRule(typeof key==='string' && /^[A-Z]$/.test(key) && !r.used.includes(key),'Pick an unused letter.');
  C.requireRule(buy===D.vowels.includes(key),buy?'Choose a vowel.':'Choose a consonant.');
  if(buy){C.requireRule(r.wallet[r.active]>=250,'A vowel costs $250 in puzzle cash.');r.wallet[r.active]-=250;}
  const hits=[...phrase(r)].filter(c=>c===key).length;
  r.used+=key;r.lastLetter=key;
  if(hits&&!buy)r.wallet[r.active]+=hits*D.wedges[r.wedge];
  r.message=hits?`${hits} ${key} ${hits===1?'tile':'tiles'}${buy?'.':' · +$'+(hits*D.wedges[r.wedge]).toLocaleString('en-US')+'.'}`:'No '+key+' on the board.';
  if(!mask(phrase(r),r.used).includes('_'))return reveal(r,now,r.active);
  turn(r,now,!hits);
}
function action(r,p,a,now){
  if(r.phase==='bonus'){
    if(a.type==='bonusLetters'){
      const value=a.letters;
      C.requireRule(!r.picks[p.id]&&typeof value==='string'&&/^[A-Z]{4}$/.test(value)&&new Set(value).size===4&&
        [...value].every(c=>!D.bonus.includes(c))&&[...value].filter(c=>D.vowels.includes(c)).length===1,'Pick three new consonants and one new vowel.');
      r.picks[p.id]=value;return;
    }
    C.requireRule(a.type==='solve'&&r.picks[p.id]&&!Object.hasOwn(r.entries,p.id),'Choose your bonus letters, then submit one solve.',409);
    const guess=C.clean(a.answer,100);C.requireRule(exact(guess),'Enter your solve.');r.entries[p.id]=guess;return;
  }
  C.requireRule(['turn','consonant'].includes(r.phase),'Wait for the wheel to stop.',409);
  if(a.type==='solve'){
    C.requireRule(!r.attempted[p.id],'You have already tried this turn.',409);
    const answer=exact(a.answer);C.requireRule(answer,'Enter your solve.');
    if(answer===exact(phrase(r)))return reveal(r,now,p.id);
    r.attempted[p.id]=true;
    if(p.id===r.active){r.message=p.name+' missed the solve.';turn(r,now,true);}
    return;
  }
  C.requireRule(p.id===r.active,'The wheel is with another player.',403);
  if(a.type==='spin'&&r.phase==='turn')return spin(r,now);
  if(a.type==='letter'&&r.phase==='consonant')return letter(r,a.letter,false,now);
  if(a.type==='vowel'&&r.phase==='turn')return letter(r,a.letter,true,now);
  throw new C.RuleError('Use the current wheel controls.',409);
}
function tick(r,now){
  if(r.phase==='reveal'){if(now<r.end)return false;next(r,now);return true;}
  if(r.phase==='bonus'){
    let changed=false;
    for(const id of r.roster)if(r.people[id].bot&&!Object.hasOwn(r.entries,id)&&now-r.since>=6500){
      r.picks[id]='CDMA';r.entries[id]=randomInt(3)===0?phrase(r):'';changed=true;
    }
    if(now<r.end&&!r.roster.every(id=>Object.hasOwn(r.entries,id)))return changed;
    reveal(r,now);return true;
  }
  if(now>=r.roundEnd){reveal(r,now);return true;}
  if(r.phase==='spin'){if(now<r.end)return false;land(r,now);return true;}
  if(now>=r.end){r.message=r.people[r.active].name+' ran out of time.';turn(r,now,true);return true;}
  if(!r.people[r.active].bot||now-r.since<2400)return false;
  const remaining=mask(phrase(r),r.used).split('_').length-1;
  if(r.phase==='turn'){
    if(remaining<=Math.max(2,phrase(r).length*.32)){reveal(r,now,r.active);return true;}
    const vowel=[...D.vowels].find(c=>!r.used.includes(c));
    if(vowel&&r.wallet[r.active]>=250&&randomInt(3)===0)letter(r,vowel,true,now);else spin(r,now);
  } else {
    const choices=[...'STRLNCDMPHBGFWYKVXJQZ'].filter(c=>!r.used.includes(c));
    if(choices.length)letter(r,choices[randomInt(Math.min(3,choices.length))],false,now);else reveal(r,now,r.active);
  }
  return true;
}
function view(r,p){
  const open=['reveal','done'].includes(r.phase);
  const extra=r.phase==='bonus'&&p?r.picks[p.id]||'':'';
  return {round:r.round,category:r.deck[r.round][0],board:open?phrase(r):mask(phrase(r),r.used+extra),
    used:r.used,lastLetter:r.lastLetter,active:r.active,wallet:r.wallet,message:r.message,winners:r.winners,
    wedge:r.wedge,from:r.from,angle:r.angle,spins:r.wedgesMoved,roundEnd:r.roundEnd,
    attempted:!!(p&&r.attempted?.[p.id]),picks:extra,submitted:!!p&&Object.hasOwn(r.entries,p.id),
    count:Object.keys(r.entries).length};
}
module.exports={start,action,tick,view,next};
