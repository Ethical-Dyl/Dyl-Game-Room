'use strict';
const {randomInt}=require('node:crypto');
const C=require('../core');
const {categories,finals}=require('./content');
const {phase,response,amount}=require('./rules');

const current=r=>r.cells[r.cell];
const accepts=(answers,guess)=>!!response(guess)&&answers.some(a=>response(a)===response(guess));
const starMax=r=>Math.max(600,r.scores[r.control]);
// Allow a second to find the clue, then read at about two words per second.
const readingTime=clue=>Math.max(6,1+Math.ceil(clue.split(/\s+/).length/2));
function select(r,now) {
  if(r.cells.every(c=>c.used)){phase(r,'finalWager',now,60);return;}
  r.cell=null;r.owner=null;r.feedback=null;phase(r,'pick',now,25);
}
function start(r,now) {
  r.categories=C.shuffle(Object.keys(categories)).slice(0,4);
  r.cells=[0,1,2].flatMap(row=>r.categories.map((category,column)=>{
    const [clue,...answers]=C.shuffle(categories[category][row])[0];
    return {column,value:(row+1)*200,clue,answers,used:false};
  }));
  r.star=randomInt(4,12);r.final=C.shuffle(finals)[0];r.wagers={};r.entries={};r.finalRows=[];
  r.control=r.roster[0];select(r,now);
}
function open(r,index,now) {
  C.requireRule(Number.isInteger(index)&&r.cells[index]&&!r.cells[index].used,'Pick an available clue.');
  r.cell=index;current(r).used=true;r.tried=[];r.feedback=null;r.owner=null;r.stake=0;
  if(index===r.star){r.owner=r.control;phase(r,'starWager',now,30);}
  else phase(r,'reading',now,readingTime(current(r).clue));
}
function buzz(r,id,now) {
  C.requireRule(!r.tried.includes(id),'You already tried this clue.',409);
  r.tried.push(id);r.owner=id;r.typing=false;phase(r,'answer',now,5);
}
function starBet(r,value,now) {
  r.stake=amount(value,starMax(r),1);r.typing=false;phase(r,'starAnswer',now,8);
}
function grade(r,guess,now) {
  const id=r.owner, star=r.phase==='starAnswer', value=star?r.stake:current(r).value;
  const correct=accepts(current(r).answers,guess), change=correct?value:-value;
  r.scores[id]+=change;r.feedback={id,guess,correct,change};
  if(correct)r.control=id;
  r.owner=null;
  if(correct||star||r.tried.length===r.roster.length)phase(r,'reveal',now,10);
  else phase(r,'buzz',now,3);
}
function finalReveal(r,now) {
  r.finalRows=r.roster.map(id=>{
    const wager=r.wagers[id]??0, guess=r.entries[id]||'', correct=accepts(r.final.slice(2),guess);
    const change=correct?wager:-wager;r.scores[id]+=change;
    return {id,wager,guess,correct,change};
  });
  phase(r,'finalReveal',now,15);
}
function next(r,now) {
  if(r.phase==='finalReveal')phase(r,'done',now);
  else select(r,now);
}
function action(r,p,a,now) {
  if(a.type==='pick'&&r.phase==='pick'){
    C.requireRule(p.id===r.control,'Another player is choosing.',403);return open(r,a.cell,now);
  }
  if(a.type==='buzz'&&r.phase==='buzz')return buzz(r,p.id,now);
  if(a.type==='typing'&&['answer','starAnswer'].includes(r.phase)){
    C.requireRule(p.id===r.owner,'The buzzer is with another player.',403);
    // Starting a typed response is the equivalent of beginning to speak.
    if(!r.typing){r.typing=true;r.end+=20000;}
    return;
  }
  if(a.type==='wager'&&r.phase==='starWager'){
    C.requireRule(p.id===r.owner,'The Star Wager belongs to another player.',403);return starBet(r,a.amount,now);
  }
  if(a.type==='wager'&&r.phase==='finalWager'){
    C.requireRule(!Object.hasOwn(r.wagers,p.id),'Your wager is locked.',409);
    r.wagers[p.id]=amount(a.amount,Math.max(0,r.scores[p.id]));return;
  }
  if(a.type==='answer'&&['answer','starAnswer','finalAnswer'].includes(r.phase)){
    const guess=C.clean(a.answer,120);C.requireRule(response(guess),'Type a response first.');
    if(r.phase==='finalAnswer'){
      C.requireRule(!Object.hasOwn(r.entries,p.id),'Your response is locked.',409);r.entries[p.id]=guess;return;
    }
    C.requireRule(p.id===r.owner,'The buzzer is with another player.',403);return grade(r,guess,now);
  }
  throw new C.RuleError('Use the controls for the current clue.',409);
}
function tick(r,now) {
  const expired=now>=r.end,age=now-r.since;
  if(r.phase==='pick'&&(expired||(r.people[r.control].bot&&age>=1700))){
    const choices=r.cells.map((c,i)=>c.used?null:i).filter(i=>i!==null);
    open(r,choices[randomInt(choices.length)],now);
  } else if(r.phase==='reading'&&expired)phase(r,'buzz',now,3);
  else if(r.phase==='buzz'&&expired){
    const guest=r.roster.find(id=>r.people[id].bot&&!r.tried.includes(id));
    if(guest)buzz(r,guest,now);else phase(r,'reveal',now,10);
  } else if(r.phase==='starWager'&&(expired||(r.people[r.owner].bot&&age>=2000)))
    starBet(r,expired?1:Math.max(200,Math.floor(starMax(r)/2)),now);
  else if(['answer','starAnswer'].includes(r.phase)&&(expired||(r.people[r.owner].bot&&age>=(r.phase==='starAnswer'?6500:3000))))
    grade(r,!expired&&randomInt(4)!==0?current(r).answers[0]:'',now);
  else if(['reveal','finalReveal'].includes(r.phase)&&expired)next(r,now);
  else if(r.phase==='finalWager'||r.phase==='finalAnswer'){
    const betting=r.phase==='finalWager', entries=betting?r.wagers:r.entries;
    let changed=false;
    if(age>=3200)for(const id of r.roster)if(r.people[id].bot&&!Object.hasOwn(entries,id)){
      entries[id]=betting?Math.max(0,Math.round(r.scores[id]/2)):(randomInt(3)?r.final[2]:'');
      changed=true;
    }
    if(!expired&&!r.roster.every(id=>Object.hasOwn(entries,id)))return changed;
    if(betting)phase(r,'finalAnswer',now,30);else finalReveal(r,now);
  } else return false;
  return true;
}
function view(r,p) {
  const f=['finalWager','finalAnswer','finalReveal','done'].includes(r.phase);
  const revealed=['reveal','finalReveal','done'].includes(r.phase), c=current(r);
  const s={categories:r.categories,cells:r.cells.map(({column,value,used})=>({column,value,used})),
    cell:r.cell,control:r.control,owner:r.owner,feedback:f?null:r.feedback,
    category:f?r.final[0]:c?r.categories[c.column]:'',star:!f&&r.cell===r.star,
    value:f?0:c?.value??0,canBuzz:!!p&&r.phase==='buzz'&&!r.tried.includes(p.id)};
  if(f){
    if(r.phase!=='finalWager')s.clue=r.final[1];
    if(p){s.myWager=r.wagers[p.id]??null;s.submitted=Object.hasOwn(r.entries,p.id);s.maxWager=Math.max(0,r.scores[p.id]);}
    s.count=Object.keys(r.phase==='finalWager'?r.wagers:r.entries).length;
    if(revealed){s.solution=r.final[2];s.finalRows=r.finalRows;}
  } else if(c){
    if(r.phase!=='starWager')s.clue=c.clue;
    if(r.phase==='answer'||r.phase==='starAnswer')s.typing=r.typing;
    if(s.star){s.stake=r.stake;if(p?.id===r.control)s.maxWager=starMax(r);}
    if(revealed)s.solution=c.answers[0];
  }
  if(s.clue){
    const answer=f?r.final[2]:c.answers[0];
    s.answerMask=answer.normalize('NFC').replace(/[\p{L}\p{N}]\p{M}*/gu,'_');
  }
  return s;
}
module.exports={start,action,tick,view,next};
