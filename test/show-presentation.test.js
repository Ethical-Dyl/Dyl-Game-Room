'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {pegTimes}=require('../public/show-motion');
const context=vm.createContext({});
context.window=context;
for(const file of ['ui','show-data','show-views'])
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../public',file+'.js'),'utf8'),context);
const {quizStage,wheelStage}=context.ShowViews;
const tv={instance:'party',role:'tv',roster:[],standings:[],me:null,now:100,since:100,end:10000};

test('Aurora Quiz draws a separate dash for each character slot and keeps punctuation and word boundaries',()=>{
  const clue={...tv,show:'aurora-quiz',phase:'reading',value:400,category:'Toy cupboard',clue:'Name the puzzle.',answerMask:'_____’_ ____'};
  const html=quizStage(clue);
  assert.equal((html.match(/class="answer-slot"/g)||[]).length,10);
  assert.equal((html.match(/class="answer-word"/g)||[]).length,2);
  assert.match(html,/class="answer-punctuation">’/);assert.match(html,/2 words, 6 and 4 characters/);
  assert.doesNotMatch(html,/Rubik|Cube|class="[^"]*solution/);
  const reveal=quizStage({...clue,phase:'reveal',solution:'Rubik’s Cube'});
  assert.equal((reveal.match(/class="answer-slot"/g)||[]).length,10);
  assert.match(reveal,/aria-label="Rubik’s Cube"/);
  assert.doesNotMatch(quizStage({...tv,show:'aurora-quiz',phase:'finalWager',category:'Toys'}),/class="answer-guide"/);
});
test('the quiz board lets only the chooser open unplayed amounts and keeps a trailing player on their podium',()=>{
  const roster=Array.from({length:8},(_,id)=>({id:String(id),name:'Guest '+id}));
  const s={...tv,show:'aurora-quiz',phase:'pick',control:'7',roster,standings:roster.map(p=>({id:p.id,score:0})),
    categories:['Toy cupboard','Music box','Festive fiction','Reel Christmas'],
    cells:Array.from({length:12},(_,i)=>({column:i%4,value:200*(1+Math.floor(i/4)),used:i===0}))};
  const player={...s,role:'play',me:roster[7]},html=quizStage(player);
  assert.match(html,/Clue 2 of 12/);
  assert.equal((html.match(/data-act="pick"/g)||[]).length,11);
  assert.match(html,/Toy cupboard for \$200, played/);
  assert.match(html,/aria-label="Music box for \$400"/);
  assert.equal((html.match(/data-podium=/g)||[]).length,4);
  assert.match(html,/data-podium="7" class="mine active"/);
  assert.doesNotMatch(quizStage({...player,me:roster[0]}),/data-act="pick"/);
  assert.doesNotMatch(quizStage(s),/data-act="pick"/);
  assert.match(context.ShowViews.standings(s,false,1),/7–8 of 8/);
});
test('the buzzer waits for the signal and a rebound only opens to untried players',()=>{
  const clue={...tv,show:'aurora-quiz',phase:'reading',role:'play',me:{id:'a'},clue:'Name this instrument.',answerMask:'____'};
  assert.match(quizStage(clue),/data-act="buzz" disabled/);
  const open={...clue,phase:'buzz',canBuzz:true,feedback:{id:'b',change:-400}};
  assert.match(quizStage(open),/Rebound/);
  assert.match(quizStage(open),/data-act="buzz" *>Buzz in/);
  assert.doesNotMatch(quizStage({...open,canBuzz:false}),/data-act="buzz"/);
  assert.doesNotMatch(quizStage({...open,role:'tv',me:null}),/data-act="buzz"/);
  const owned={...clue,phase:'answer',owner:'a'};
  assert.match(quizStage(owned),/Start typing/);
  assert.match(quizStage({...owned,typing:true}),/Finish your response/);
  assert.doesNotMatch(quizStage({...owned,owner:'b'}),/Start typing|data-form="answer"/);
});
test('Star Wager shortcuts respect the owner and the final wager stays private until reveal',()=>{
  const star={...tv,show:'aurora-quiz',phase:'starWager',category:'Toys',star:true,owner:'p',role:'play',me:{id:'p'},maxWager:601};
  const form=quizStage(star);
  assert.match(form,/class="quiz-title">Aurora Quiz/);
  assert.match(form,/class="prize-title">Star Wager/);
  assert.doesNotMatch(quizStage({...star,phase:'starAnswer',clue:'Name this toy.'}),/prize-title/);
  assert.match(form,/min="1" max="601"/);
  assert.deepEqual([...form.matchAll(/data-amount="(\d+)"/g)].map(m=>Number(m[1])),[1,300,601]);
  assert.doesNotMatch(quizStage({...star,me:{id:'q'}}),/data-form="wager"/);
  const final={...star,phase:'finalWager',star:false,count:1,maxWager:0};
  assert.match(quizStage(final),/class="prize-title">Aurora Finale/);
  assert.match(quizStage(final),/Lock \$0 wager/);
  assert.doesNotMatch(quizStage({...final,myWager:0}),/data-form="wager"/);
  assert.doesNotMatch(quizStage({...final,me:null,role:'tv'}),/data-form="wager"|locked in|\$0/);
});
test('wheel tiles turn only for newly uncovered positions on the same player’s puzzle',()=>{
  const s={...tv,show:'peppermint-spin',phase:'turn',round:0,category:'Kitchen',board:'C_C__ M__',wallet:{},used:'CM',from:0,angle:0,spins:0};
  const count=html=>(html.match(/class="tile flip"/g)||[]).length;
  assert.equal(count(wheelStage(s)),0);
  assert.equal(count(wheelStage(s,{...s,board:'C_C__ ___'})),1);
  assert.equal(count(wheelStage(s,s)),0);
  assert.equal(count(wheelStage({...s,phase:'reveal',board:'COCOA MUG'},s)),5);
  assert.equal(count(wheelStage(s,{...s,round:1,board:'_____ ___'})),0);
  assert.equal(count(wheelStage(s,{...s,me:{id:'another-player'},board:'_____ ___'})),0);
});
test('wheel clicks and flapper deflections occur at actual peg crossings as the wheel slows',()=>{
  for(const from of [-33,0,30,267,354,389]){
    const to=1440,duration=2500,times=pegTimes(from,to,duration,12);
    const angles=Array.from({length:50},(_,i)=>15+(i-2)*30).filter(a=>a>from&&a<to);
    assert.equal(times.length,angles.length);
    times.forEach((ms,i)=>{
      const progress=1-(1-ms/duration)**3;
      assert.ok(Math.abs(from+(to-from)*progress-angles[i])<1e-7);
      assert.ok(ms>0&&ms<duration);
      if(i>1)assert.ok(ms-times[i-1]>times[i-1]-times[i-2]);
    });
  }
});
test('the holiday wheel displays the landed wedge and only exposes spin on the active phone',()=>{
  const s={...tv,show:'peppermint-spin',round:0,phase:'turn',active:'p',category:'Kitchen',board:'_____ ___',
    wallet:{p:250},roster:[{id:'p',name:'Pat'}],used:'',from:0,angle:1230,spins:1,wedge:7};
  const screen=wheelStage(s);
  assert.match(screen,/class="show-title">Peppermint Spin/);
  assert.match(screen,/data-landed="payout"/);
  assert.match(wheelStage({...s,wedge:1}),/data-landed="penalty"/);
  assert.doesNotMatch(screen,/flick-hint/);
  assert.match(screen,/Last spin<\/small><strong>\$900/);
  assert.equal((screen.match(/class="wedge-label/g)||[]).length,context.ShowData.wedges.length);
  assert.doesNotMatch(screen,/data-act="spin"/);
  const phone={...s,role:'play',me:{id:'p'}};
  assert.match(wheelStage(phone),/data-act="spin"/);
  assert.match(wheelStage(phone),/flick-hint/);
  assert.doesNotMatch(wheelStage({...phone,phase:'spin'}),/data-act="spin"|flick-hint|data-landed/);
  assert.match(wheelStage({...phone,phase:'reveal',winners:['p']}),/Puzzle solved!/);
  assert.match(wheelStage({...phone,phase:'reveal',winners:[]}),/Puzzle reveal/);
  const puzzle={...phone,round:2,phase:'bonus',used:'WINTER'};
  const choices=wheelStage(puzzle);
  assert.match(choices,/letters in <b>WINTER<\/b> are free/);
  assert.deepEqual([...choices.matchAll(/data-letter="([A-Z])" disabled/g)].map(m=>m[1]),[...'EINRTW']);
  const bonus=wheelStage({...puzzle,picks:'CDMA'});
  assert.match(bonus,/Your picks <b>C D M A/);
  assert.doesNotMatch(bonus,/wheel-wrap/);
});
