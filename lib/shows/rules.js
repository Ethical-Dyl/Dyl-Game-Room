'use strict';
const C=require('../core');
function phase(r, name, now, seconds=0) {
  Object.assign(r,{phase:name,tag:C.uid(),since:now,end:seconds?now+seconds*1000:0});
}
function response(text) {
  const words=C.clean(text,120).replace(/\b(what|who|where)[’']s\b/gi,'$1 is').replace(/[’']/g,'');
  return C.normal(words).replace(/^(what|who|where) (is|are|was|were) /,'').replace(/^(the|an|a) /,'').replaceAll(' ','');
}
function amount(value,max,min=0) {
  C.requireRule(Number.isInteger(value)&&value>=min&&value<=max,`Choose a whole-dollar wager from $${min} to $${max}.`);
  return value;
}
module.exports={phase,response,amount};
