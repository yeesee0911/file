(function(){
'use strict';
const intervals=[0,1,3,7,14,30,60,120];
const short=10*60*1000;
function dueList(cards,now=Date.now()){
 return Object.keys(cards).filter(k=>cards[k].next<=now).sort((a,b)=>cards[a].next-cards[b].next)
}
function plan(card,fragile,now,early){
 if(card && !fragile && early) return card;
 let level=fragile?0:Math.min((card?.level||0)+1,intervals.length-1);
 let later=new Date(now);
 if(level)later.setDate(later.getDate()+intervals[level]);
 else later=new Date(now+short);
 return {level,next:later.getTime(),first:card?.first??now,last:now,reps:(card?.reps||0)+1,lapses:(card?.lapses||0)+Number(fragile)};
}
function mix(ids,avoid){
 const next=ids.slice();
 for(let i=ids.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [next[i],next[j]]=[next[j],next[i]]
 }
 if(next.length>1 && next[0]===avoid) next.push(next.shift());
 return next;
}
function create(ids,kind,now=Date.now()){
 const jobs=[];
 for(const stage of (kind==='learn'?['pick','build','write']:['write'])){
  for(const id of (jobs.length?mix(ids,jobs.at(-1).id):ids)) jobs.push({id,stage})
 }
 return {ids,jobs,kind,start:now,pos:0,issues:{},done:{},retry:[],result:null,question:null}
}
function answer(s,cards,{ok,assisted,input},now=Date.now()){
 if(s.result||s.pos>=s.jobs.length)return;
 const {id,stage,extra}=s.jobs[s.pos];
 const helped=(!ok||assisted);
 if(helped)s.issues[id]=true;
 s.result={ok,assisted,input};
 if(stage==='write'&&!extra){
   const old=cards[id];
   const updated=plan(old,!!s.issues[id],now,old?.next>s.start);
   cards[id]=updated;
   s.done[id]={next:updated.next,firstTry:!helped,stayed:updated===old};
   if(helped)s.retry.push(id);
   if(s.pos===s.jobs.length-1 && s.retry.length) {
    const group=mix(s.retry,id);
    for(const x of group)s.jobs.push({id:x,stage:'build',extra:true});
    for(const x of mix(group,group.at(-1)))s.jobs.push({id:x,stage:'write',extra:true});
   }
 }
 if(stage==='write'&&extra){
  s.done[id].fixed=!helped;
  cards[id].last=now;
  s.done[id].next=cards[id].next=now+short;
 }
}
function advance(s){
 if(!s.result)return false;
 s.result=null;s.question=null;
 return ++s.pos>=s.jobs.length
}
window.StudySchedule={intervals,dueList,plan,create,answer,advance};
})();
