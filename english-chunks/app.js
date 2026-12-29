(async function(){

'use strict';
const $=id=>document.getElementById(id);
const controller = new AbortController();
const timeout = setTimeout(() => controller.abort(), 20000);
let bank;
try {
 const response = await fetch('./data/chunks.json?v=c4d854ef8e', {signal:controller.signal});
 if(!response.ok) throw new Error('Corpus unavailable, HTTP ' + response.status);
 bank = await response.json();
 if(!bank.rows?.length||bank.tracks?.length!==3)throw new Error('Missing data');
} finally {clearTimeout(timeout)}
const {rows,tracks}=bank;
window.studyVoice.setBank(rows);
const Q=window.ChunkQ,S=window.StudySchedule,V=window.studyVoice;
const byId=new Map(rows.map(r=>[r.id,r]));
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt=n=>n.toLocaleString('en-US');
const KEY='english.chunks.study.v2';
const paths={
 home:'M3 10 12 2.7 21 10v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
 review:'M3.4 10a8.8 8.8 0 1 1 1 6M3.4 4.5V10H9M12 7v5l3 2',
 library:'M3 4h4v16H3zm7 0h3v16h-3zm6 1 3-1 3 15-3 1z',
 pause:'M8 5v14M16 5v14',
 swap:'M3 7h17m-5-4 5 4-5 4M21 17H4m5-4-5 4 5 4',
 filter:'M3 5h18M6 12h12M10 19h4',
 stack:'m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
 idea:'M9 17c0-3-3-4-3-8a6 6 0 1 1 12 0c0 4-3 5-3 8zm1 4h4',

 book:'M3 4.5Q8 3 12 6Q16 3 21 4.5V20Q16 18.5 12 21Q8 18.5 3 20ZM12 6V21',
 sound:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
 star:'M6 3.5h12a1 1 0 0 1 1 1v17L12 17l-7 4.5v-17a1 1 0 0 1 1-1Z',
 back:'m14.5 5-7 7 7 7',next:'m9 5 7 7-7 7',down:'m5 9 7 7 7-7',
 arrow:'M3.5 12h16M13 5l7 7-7 7',close:'m6 6 12 12M6 18 18 6',
 clock:'M12 2.6a9.4 9.4 0 1 1 0 18.8 9.4 9.4 0 1 1 0-18.8M12 7v5l3 2',
 settings:'M3 7h4m5 0h9M3 17h9m5 0h4M7 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M12 17a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
 ok:'m4.5 12.5 5 5L20 7',write:'M4 16 16.2 3.8a2.8 2.8 0 0 1 4 4L8 20l-5 1ZM14 6l4 4M12.5 20.5H21',
 undo:'M9 5 3 11l6 6M4 11h10q7 0 7 8',
 info:'M12 2.4a9.6 9.6 0 1 1 0 19.2 9.6 9.6 0 1 1 0-19.2M12 11v5.5M12 7.5v.5',
 ear:'M3 16v-5a9 9 0 1 1 18 0v5M3 13h3a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2ZM21 13h-3a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1h1a2 2 0 0 0 2-2Z',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 play:'M7 4 20 12 7 20Z',wave:'M2 10v4M6 6v12M10 3v18M14 7v10M18 5v14M22 9v6',
 again:'M4 9a8.5 8.5 0 1 1 .4 7M4 3v6h6',
 eye:'M2 12q10-15 20 0-10 15-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0'
};
const icon=(k,size=20)=>`<svg width="${size}" height="${size}" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`;
const btn=(act,body,cl='',more='')=>`<button type="button" class="${cl}" data-act="${act}" ${more}>${body}</button>`;
const ib=(act,k,title,cl='',more='')=>btn(act,icon(k),'icon '+cl,`title="${title}" aria-label="${title}" ${more}`);
const disabled=v=>v?'disabled':'';
const pressed=v=>`aria-pressed="${Boolean(v)}"`;
const prefs=(key,values,labels,cur,title)=>`<div class="seg" role="group" aria-label="${title}">${values.map((v,i)=>btn(key,labels[i],'',`data-val="${v}" ${pressed(cur===v)}`)).join('')}</div>`;
const mode=()=>prefs('mode',['text','audio'],['文字',icon('ear',17)+'听音'],db.mode,'辨认方式');
let toastTimer,playing,lastDue,view='home',summary,imported,afterConfirm,previousFocus,playlist,preferred='',draft,libDraft;
const lib={level:-1,scene:'',term:'',pg:0,filter:'all'};
const perPage=10;
function say(text){
 $('toast').textContent=text;$('toast').classList.add('show');
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3100)
}
function save(){
 try{localStorage.setItem(KEY,JSON.stringify(db));$('notice').hidden=true}
 catch{warn()}
}
function warn(){
 $('notice').hidden=false;$('notice').textContent='浏览器无法保存进度。离开前请在设置里导出备份。'
}
function load(){
 let initial={v:2,level:0,n:5,mode:'text',cards:{},stars:[],notes:{},run:null};
 try {
  const raw=localStorage.getItem(KEY);
  if(raw)return check(JSON.parse(raw));
  const starred=JSON.parse(localStorage.getItem('chunks.mysg.v1')||'[]');
  if(Array.isArray(starred))initial.stars=starred.filter(x=>byId.has(x));
 }catch{warn()}
 return initial
}
const dict=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const ids=xs=>Array.isArray(xs)&&xs.length<=rows.length&&xs.every(x=>byId.has(x))&&new Set(xs).size===xs.length;
const dateOK=n=>Number.isSafeInteger(n)&&n>0&&n<8640000000000000;
function check(d){
 function ok(v){if(!v)throw new Error('格式错误')}
 ok(dict(d)&&d.v===2&&[0,1,2].includes(d.level)&&[3,5,10].includes(d.n)&&['text','audio'].includes(d.mode));
 ok(dict(d.cards)&&ids(d.stars)&&dict(d.notes));
 for(const [id,c] of Object.entries(d.cards)){
  ok(byId.has(id)&&dict(c)&&[c.first,c.last,c.next].every(dateOK)&&[c.level,c.reps,c.lapses].every(n=>Number.isSafeInteger(n)&&n>=0)&&c.level<S.intervals.length);
 }
 for(const [id,note] of Object.entries(d.notes))ok(byId.has(id)&&typeof note==='string'&&note.length<=350);
 const s=d.run;
 if(s!==null){
  ok(dict(s)&&ids(s.ids)&&s.ids.length>0&&s.ids.length<=10&&['learn','review','custom'].includes(s.kind)&&dateOK(s.start));
  ok(Array.isArray(s.jobs)&&s.jobs.length<=50&&s.jobs.every(j=>s.ids.includes(j.id)&&['pick','build','write'].includes(j.stage)));
  ok(Number.isInteger(s.pos)&&s.pos>=0&&s.pos<s.jobs.length&&ids(s.retry)&&s.retry.every(x=>s.ids.includes(x)));
  ok(dict(s.done)&&dict(s.issues)&&Object.keys(s.done).every(i=>s.ids.includes(i)&&d.cards[i]&&dateOK(s.done[i].next)));
  ok(!s.result||dict(s.result)&&typeof s.result.input==='string');
  const q=s.question,j=s.jobs[s.pos];
  if(q){
   ok(dict(q)&&Array.isArray(q.used)&&Array.isArray(q.played)&&typeof q.input==='string');
   ok(Array.isArray(q.words)&&q.words.every(w=>typeof w==='string')&&q.used.every(i=>Number.isInteger(i)&&i>=0&&i<q.words.length));
   ok(ids(q.options)&&(j.stage!=='pick'||q.options.length===4&&q.options.includes(j.id)));
   if(j.stage==='build')ok(q.words.slice().sort().join(' ')===Q.pieces(byId.get(j.id).c).sort().join(' '));
  }
 }
 return d
}
let db=load();
if(typeof db.topic==='string'&&rows.some(r=>r.a===tracks[db.level]&&r.g===db.topic&&!db.cards[r.id]))preferred=db.topic;
const pending=()=>S.dueList(db.cards);
const date=(t,year=false)=>new Date(t).toLocaleDateString('zh-CN',{...(year?{year:'numeric'}:{}),month:'long',day:'numeric'});
const time=t=>new Date(t).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function dayDiff(t){
 const calendar=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate());
 return Math.round((calendar(new Date(t))-calendar(new Date()))/86400000)
}
function when(t,precise=true){
 if(t<=Date.now())return '现在可复习';
 const days=dayDiff(t);
 const day=days===0?'今天':days===1?'明天':date(t,new Date(t).getFullYear()!==new Date().getFullYear());
 return day+(!days||precise?' '+time(t):'')
}
function starred(r){
 const b=db.stars.includes(r.id);
 return ib('star','star',b?'取消收藏':'收藏语块','star',`data-id="${r.id}" ${pressed(b)}`)
}
const speech=(r,kind='normal',label='')=>btn('speak',(kind==='slow'?'':icon('sound',20))+label,'speak '+(label?'named':'icon'),`data-id="${r.id}" data-kind="${kind}" aria-label="${kind==='sentence'?'朗读例句':kind==='slow'?'慢速播放':'朗读语块'}"`);
function stop(){
 V.stop();playing?.classList.remove('playing');playing=null;
 if(playlist){playlist=null;document.querySelectorAll('.clip.now').forEach(el=>el.classList.remove('now'));if($('listenAll'))$('listenAll').innerHTML=icon('play',16)+'听整组'}
}
function speak(b,text,slow,heard){
 stop(); playing=b;
 V.play(text,{slow,onStart(){b.classList.add('playing');heard?.()},onEnd(){b.classList.remove('playing');playing=null},onError(){
  if(heard){db.mode='text';save();draw();say('暂时无法播放，已改为文字辨认。')}
  else{stop();say('暂时无法播放，请检查网络或稍后重试。')}
 }})
}
function example(r,masked=false){
 const [a,b,c]=Q.split(r);
 return `<span lang="en">${esc(a)}${masked?'<span class="gap" aria-label="空格"></span>':`<mark>${esc(b)}</mark>`}${esc(c)}</span>`
}
const brand=`<svg class="brandmark" aria-hidden="true" width="38" height="38" viewBox="0 0 40 40"><path fill="#116556" stroke="none" d="M2 8q8-1 16 5v23Q11 30 2 30Zm36 0q-8-1-16 5v23q7-6 16-6Z"/><path d="M11 3q8 2 9 8 3-6 9-8" stroke="#bf8243" stroke-width="3.3" /></svg>`;
function header(){
 const n=pending().length;lastDue=n;
 const nav=[['home','学习'],['review','复习'],['library','语块库']];
 $('top').innerHTML=`<div class="wrap topline">${btn('home',brand+'<b>英语语块</b>','brand')}
 <nav aria-label="主导航">${nav.map(([k,t])=>btn(k,icon(k,22)+`<span>${t}</span>`+(k==='review'&&n?`<b class="badge">${n}</b>`:''),'',view===k?'aria-current="page"':'')).join('')}</nav>
 <div class="group">${view==='home'&&!db.run?btn('plan',tracks[db.level]+icon('down',15),'level','aria-label="更改难度和每组条数"'):''}${ib('settings','settings','学习设置与进度备份')}</div></div>`
}
function goto(v,fromBack=false){
 if(!fromBack&&view!==v){
  if(v==='home'&&history.state?.coursePage&&!$('modal').open){
   history.back();return
  }
  if(v!=='home'&&view==='home'&&!history.state?.coursePage)history.pushState({coursePage:true},'');
 }
 clearTimeout(toastTimer);$('toast').classList.remove('show');
 stop();view=v;draw();window.scrollTo(0,0);
 $('screen').setAttribute('tabindex','-1');
 if(v==='session'&&$('answer')&&matchMedia('(pointer:fine)').matches)$('answer').focus({preventScroll:true});
 else $('screen').focus({preventScroll:true})
}
function draw(){
 stop();const focus=view==='session'||view==='summary';
 $('top').hidden=focus;
 if(!focus)header();
 $('screen').className=focus?'lesson '+view:'wrap '+view;
 $('screen').innerHTML=({home,library,review,session,summary:report})[view]();
 updateDock()
}
function updateDock(){
 const bar=document.querySelector('.preview .listhead'),hero=document.querySelector('.feature .launch');
 if(!bar||!hero)return;
 bar.classList.toggle('floating',hero.getBoundingClientRect().bottom<6)
}
window.addEventListener('scroll',updateDock,{passive:true});
window.addEventListener('popstate',()=>{
 if($('modal').open)shut();
 goto('home',true)
});
function pop(title,body){
 const d=$('modal');
 if(!d.open)previousFocus=document.activeElement;
 d.innerHTML=`<div class="row"><h2 id="dlgTitle">${title}</h2>${ib('close','close','关闭')}</div>${body}`;
 if(!d.open)d.showModal()
}
function shut(){
 $('modal').close();previousFocus?.focus?.({preventScroll:true})
}

const stages={pick:'辨认',build:'组词',write:'默写'};
const firstTopics=['日常 · 餐饮点单','新加坡职场 · 工作电邮','雅思 · 阅读论证'];
const groups=tracks.map((t,i)=>{
 const m=new Map();
 for(const r of rows)if(r.a===t){if(!m.has(r.g))m.set(r.g,[]);m.get(r.g).push(r)}
 return m
});
function remaining(level){
 return Array.from(groups[level],([g,all])=>({g,all,list:all.filter(r=>!db.cards[r.id])})).filter(o=>o.list.length)
}
function batch(level=db.level,n=db.n,scene=preferred){
 const pool=remaining(level);
 const pick=pool.find(o=>o.g===scene)||pool.find(o=>o.g===firstTopics[level]&&o.list.length===o.all.length)||
 pool.find(o=>o.list.length>=n&&o.list.length===o.all.length)||pool.find(o=>o.list.length>=n)||pool[0];
 return pick?pick.list.slice(0,n):[]
}
function subject(list){
 if(!list.length)return '本级已学完';
 const g=list[0].g;
 if(list.some(r=>r.g!==g))return '综合练习';
 return ({'日常 · 餐饮点单':'在餐厅点单','新加坡职场 · 工作电邮':'工作电邮','雅思 · 阅读论证':'分析作者观点'})[g]||g.split(' · ').at(-1)
}
function cover(title,meta,act,label,cafe=false,sub=''){
 return `<section class="feature"><div class="scene">
 <div class="sceneCopy"><div class="sceneMeta">${esc(meta)}</div><h2>${esc(title)}</h2>${sub}</div>
 <img src="./art/${cafe?'cafe':'book'}.svg" width="216" height="180" alt=""></div>
 ${btn(act,label+icon('arrow',20),'primary launch')}</section>`
}
function previewList(list){
 return `<section class="preview"><div class="row listhead"><h2>本组语块</h2>${btn('start','开始学习'+icon('arrow',16),'dock-start')}${btn('playall',icon('play',16)+'听整组','quiet','id="listenAll"')}</div>
 ${list.map(r=>`<div class="clip" id="clip-${r.id}">${speech(r)}
 <details><summary><div class="clipword"><strong lang="en">${esc(r.c)}</strong><span>${esc(r.z)}</span></div>${icon('down',17)}</summary>
 <div class="clipmore">${context(r)}<div class="group">${speech(r,'slow','慢速朗读')}${starred(r)}</div></div></details></div>`).join('')}</section>`
}
function playall(){
 const list=batch();stop();if(!$('listenAll'))return;
 const token={};playlist=token;
 $('listenAll').innerHTML=icon('pause',16)+'停止';
 function playAt(i){
  if(playlist!==token)return;
  const r=list[i];if(!r)return stop();
  const el=$('clip-'+r.id);if(!el)return stop();
  const b=el.querySelector('button');playing=b;
  V.play(r.c,{onStart(){
    el.classList.add('now');b.classList.add('playing');
    const rect=b.getBoundingClientRect();
    if(rect.top<55||rect.bottom>innerHeight-92)b.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
   },onEnd(){
    b.classList.remove('playing');el.classList.remove('now');playing=null;
    setTimeout(()=>playAt(i+1),400)
  },onError(){stop();say('暂时无法播放，请稍后再试。')}})
 }
 playAt(0)
}
function stepAt(s){
 const j=s.jobs[s.pos],set=s.jobs.filter(t=>!!t.extra===!!j.extra&&t.stage===j.stage);
 const steps=j.extra?['build','write']:s.kind==='learn'?['pick','build','write']:['write'];
 return {steps,at:steps.indexOf(j.stage),num:set.indexOf(j)+1,len:set.length,j}
}
function stepper(s){
 const {steps,at,num,len,j}=stepAt(s);
 return `<ol class="stages" aria-label="练习进度">${steps.map((k,i)=>`<li class="${i===at?'current':i<at?'past':''}" ${i===at?'aria-current="step"':''}><span>${i<at?icon('ok',15):''}${stages[k]}${i===at?`<b>${num}/${len}</b>`:''}</span><progress aria-label="${stages[k]}" value="${i===at?num:i<at?len:0}" max="${len}"></progress></li>`).join('')}</ol>`
}
function home(){
 const due=pending(),s=db.run,ready=!s&&!due.length,list=batch();
 const remainingCount=remaining(db.level).reduce((n,g)=>n+g.list.length,0);
 const all=rows.filter(r=>r.a===tracks[db.level]).length;
 const h=`<div class="row intro"><h1>${s?'接着学':due.length?'今日复习':'今日学习'}</h1>${s?btn('leave','结束这组','quiet muted'):ready&&list.length?btn('plan',icon('swap',17)+'换主题','quiet'):''}</div>`;
 if(s){
  const {j}=stepAt(s),lesson=s.ids.map(i=>byId.get(i));
  return h+`<div class="studygrid"><div>${cover(subject(lesson),(j.extra?'错题巩固':s.kind==='review'?'到期复习':'本组练习')+' · '+s.ids.length+' 条','resume',s.kind==='review'?'继续复习':'继续学习',lesson[0].g.includes('餐饮'))}</div>
  <section class="nextbox"><h2>练习进度</h2>${stepper(s)}<div class="location">${icon('write')}<div><small>${s.result?'上次已作答':'上次练到'}</small><p>${esc(byId.get(j.id).z)}</p></div></div></section></div>`
 }
 if(due.length)return h+`<div class="studygrid"><div>${cover(`复习 ${Math.min(10,due.length)} 条`,'到期 '+due.length+' 条 · 独立默写','due','开始复习')}</div><section class="nextbox"><h2>复习之后</h2>${list.length?btn('start',`<span><strong>${esc(subject(list))}</strong><small>${tracks[db.level]} · 新学 ${list.length} 条</small></span>${icon('next')}`,'linkrow'):'<p>本级全部学完了</p>'}${btn('review','查看复习安排'+icon('next',17),'quiet')}</section></div>`;
 const hero=cover(subject(list),list.length?`${list[0].g.split(' · ')[0]} · 新学 ${list.length} 条`:`已学 ${fmt(all)} 条`,list.length?'start':'plan',list.length?'开始学习':'选择其他难度',!!list[0]?.g.includes('餐饮'));
 return h+`<div class="studygrid"><div>${hero}
 <div class="pcstat"><div class="row"><span>${tracks[db.level]}</span><span>已学 ${fmt(all-remainingCount)} / ${fmt(all)}</span></div><progress aria-label="本级已学" value="${all-remainingCount}" max="${all}"></progress></div></div>
 ${list.length?previewList(list):`<section class="nextbox"><h2>接下来</h2>${btn('review','查看复习安排'+icon('next'),'quiet')}</section>`}</div>`
}
function plan(){
 const available=remaining(draft.level);
 const areas=[...new Set(available.map(o=>o.g.split(' · ')[0]))].sort((a,b)=>a.localeCompare(b,'zh-CN'));
 const opts=available.filter(o=>!draft.area||o.g.startsWith(draft.area+' · ')).map(o=>[o.g,`${draft.area?o.g.split(' · ')[1]:o.g}（${o.list.length}）`]).sort((a,b)=>a[1].localeCompare(b[1],'zh-CN'));
 const sample=batch(draft.level,draft.n,draft.scene);
 pop('选择学习内容',`<div class="formstack">
 <section><h3>难度</h3>${prefs('level',[0,1,2],tracks,draft.level,'难度')}</section>
 <section><h3>主题</h3><div class="topic-select">${choicesSelect('area',[['','全部类别'],...areas.map(a=>[a,a])],draft.area,'类别')}${choicesSelect('subject',draft.area?opts:[['','自动推荐'],...opts],draft.scene,'学习主题')}</div></section>
 <section><h3>每组条数</h3>${prefs('size',[3,5,10],['3 条','5 条','10 条'],draft.n,'每组条数')}</section>
 ${btn('applyPlan',sample.length?`查看本组 · ${sample.length} 条`:'本级已学完','wide primary',disabled(!sample.length))}</div>`)
}
function review(){
 const ids=pending(),cards=Object.values(db.cards),resume=db.run?.kind==='review';
 const future=cards.filter(c=>c.next>Date.now()).sort((a,b)=>a.next-b.next);
 const buckets=new Map();
 for(const {next} of future){
  const label=dayDiff(next)===0?'今天稍后':dayDiff(next)===1?'明天':date(next,new Date(next).getFullYear()!==new Date().getFullYear());
  if(!buckets.has(label))buckets.set(label,{n:0,first:time(next)});
  buckets.get(label).n++;
 }
 const items=[...buckets].slice(0,7),list=batch();
 const title=resume?'上次的复习':ids.length?`${ids.length} 条待复习`:future.length?'暂时不用复习':'先学一组';
 const subtitle=resume?'进度已保存':ids.length?'直接默写':future.length?'下次 · '+when(future[0].next):'学完自动安排复习';
 const hero=cover(title,subtitle,resume?'resume':ids.length?'due':db.run?'resume':list.length?'start':'home',resume?'继续复习':ids.length?`复习 ${Math.min(10,ids.length)} 条`:db.run?'继续学习':list.length?cards.length?'学新语块':'学第一组':'回到学习');
 const folders=[['weak','待巩固','again',cards.filter(c=>c.level===0).length],['stars','我的收藏','star',db.stars.length],['learned','全部已学','book',cards.length]];
 return `<div class="row intro"><h1>复习</h1></div><div class="studygrid"><div>${hero}${items.length?`<section class="times"><h2>接下来</h2>${items.map(([key,{n,first}])=>`<div class="row"><span>${key} <small>${first} 起</small></span><strong>${n} 条</strong></div>`).join('')}</section>`:''}</div>
 <section class="nextbox"><h2>专项练习</h2>${folders.map(([k,t,ic,n])=>btn('folder',`<span class="group">${icon(ic)}${t}</span><span class="group">${n} ${icon('next',17)}</span>`,'linkrow',`data-val="${k}" ${disabled(!n)}`)).join('')}</section></div>`
}
function filters(){
 let subset=rows.filter(r=>(lib.level<0||r.a===tracks[lib.level])&&(!lib.scene||lib.scene===r.g));
 const terms=lib.term.trim().toLowerCase().replace(/[‘’]/g,"'").split(/\s+/);
 const chosen=subset.filter(r=>lib.filter==='all'||lib.filter==='stars'&&db.stars.includes(r.id)||lib.filter==='learned'&&db.cards[r.id]||lib.filter==='new'&&!db.cards[r.id]||lib.filter==='weak'&&db.cards[r.id]?.level===0||lib.filter==='notes'&&db.notes[r.id]);
 return chosen.filter(r=>{
  const full=[r.c,r.z,r.e,r.t,r.g,r.u,db.notes[r.id]].join(' ').toLowerCase();
  return terms.every(x=>full.includes(x))
 })
}
function choicesSelect(key,options,cur,label){
 return `<select id="${key}" aria-label="${label}">${options.map(([v,t])=>`<option value="${esc(v)}" ${v===cur?'selected':''}>${esc(t)}</option>`).join('')}</select>`
}
const filterTags=[['all','全部'],['stars','收藏'],['weak','待巩固'],['learned','已学'],['new','未学'],['notes','造句']];
function filterPanel(){
 const scenes=[...new Set(rows.filter(r=>libDraft.level<0||r.a===tracks[libDraft.level]).map(r=>r.g))].sort((a,b)=>a.localeCompare(b,'zh-CN'));
 pop('筛选语块',`<div class="formstack">
 <section><h3>难度</h3>${choicesSelect('levels',[[-1,'全部难度'],...tracks.map((t,i)=>[i,t])],libDraft.level,'难度')}</section>
 <section><h3>场景</h3>${choicesSelect('scenes',[['','全部场景'],...scenes.map(s=>[s,s])],libDraft.scene,'场景')}</section>
 <section><h3>学习状态</h3>${choicesSelect('filters',filterTags,libDraft.filter,'学习状态')}</section>
 <div class="row">${btn('resetFilters','重置','quiet')}${btn('applyFilters','查看结果','primary')}</div></div>`)
}
function library(){
 const narrowed=lib.scene||lib.level>=0;
 return `<div class="row intro"><h1>语块库</h1>${btn('filter',icon('filter',18)+(narrowed?'已筛选':'筛选'),'quiet')}</div>
 <label class="finder">${icon('search',20)}<input type="search" placeholder="搜语块、华文或例句" aria-label="搜索语块" id="term" value="${esc(lib.term)}"></label>
 <div class="tabs">${filterTags.map(([k,t])=>btn('tag',t,'',`data-val="${k}" ${pressed(k===lib.filter)}`)).join('')}</div>
 ${narrowed?btn('undoFilter',esc([tracks[lib.level],lib.scene].filter(Boolean).join(' • '))+icon('close',16),'tag'):''}
 <div id="found">${results()}</div>`
}
function results(){
 const items=filters(),total=items.length,pages=Math.ceil(total/perPage);
 lib.pg=Math.max(0,Math.min(lib.pg,pages-1));const start=lib.pg*perPage;
 const amount=Math.min(total-start,db.n);
 return `<div class="row matching"><div class="group"><span>${fmt(total)} 条</span>${lib.term||lib.filter!=='all'||lib.scene||lib.level>=0?btn('clear','重置','quiet'):''}</div><div class="group">${ib('csv','download','导出筛选结果 CSV','',disabled(!total))}${btn('filtered',amount?`练这 ${amount} 条`:'开始练习','primary compact',disabled(!amount))}</div></div>
 ${items.slice(start,start+perPage).map(r=>{
  const card=db.cards[r.id];
  return `<details class="entry"><summary><div><p class="meta">${r.a.slice(0,2)}　${esc(r.g)}</p><strong lang="en">${esc(r.c)}</strong><span>${esc(r.z)}</span></div><div class="group">${db.stars.includes(r.id)?icon('star',17):''}${icon('down')}</div></summary>
  <div class="inside"><div class="row"><div class="group">${speech(r,'normal','朗读')}${speech(r,'slow','慢速')}${starred(r)}</div>${btn('single',card?'默写这条':'学这条','minor',`data-id="${r.id}"`)}</div>${context(r)}${journal(r)}${card?`<p class="meta">复习时间　${when(card.next)}</p>`:''}</div></details>`
 }).join('')||'<div class="empty"><h3>没有符合条件的语块</h3><p>试试其他关键词，或重置筛选。</p></div>'}
 ${pages>1?`<div class="pagination group">${ib('pgprev','back','上一页','',disabled(!lib.pg))}${choicesSelect('pages',Array.from({length:pages},(_,i)=>[i,`${i+1} / ${pages} 页`]),lib.pg,'跳转页码')}${ib('pgnext','next','下一页','',disabled(lib.pg===pages-1))}</div>`:''}`
}
function context(r){
 return `<div class="model"><div class="sentence">${example(r)} ${V.hasVoice()?speech(r,'sentence'):''}</div><p>${esc(r.t)}</p><div class="tip">${icon('info',17)}<span>${esc(r.u)}</span></div></div>`
}
function journal(r){
 return `<details class="journal"><summary>${icon('write',17)}${db.notes[r.id]?'我的造句':'试写一句'}${icon('down',16)}</summary><textarea data-for="${r.id}" lang="en" maxlength="350" aria-label="我的英语例句" placeholder="Try using “${esc(r.c)}” in a sentence.">${esc(db.notes[r.id]||'')}</textarea><small>自动保存在本机</small></details>`
}

function launch(list,kind='learn'){
 if(!list.length)return goto('home');
 if(db.run){
  afterConfirm=()=>{db.run=null;launch(list,kind)};
  return confirmEnd('结束并开始新组')
 }
 db.run=S.create(list.map(r=>r.id),kind);if(kind==='learn'){preferred='';delete db.topic}
 save();goto('session')
}
function confirmEnd(label){
 pop('结束未完成的练习？',`<p>已经提交的默写结果会保留。还没默写的语块下次会重新开始。</p><div class="row">${btn('resume','继续上一组','quiet')}${btn('confirm',label,'primary compact')}</div>`)
}
function current(){return db.run?.jobs[db.run.pos]}
function initQuestion(){
 const s=db.run,job=current(),r=byId.get(job.id);
 if(!s.question){
  s.question={options:job.stage==='pick'?Q.choices(r,rows).map(x=>x.id):[],words:job.stage==='build'?Q.pieces(r.c):[],used:[],played:[],input:'',hint:false};
  save()
 }
 return s.question
}
function session(){
 const s=db.run,{j,steps}=stepAt(s),r=byId.get(j.id),q=initQuestion();
 const title=j.extra?'错题巩固':s.kind==='review'?'到期复习':s.kind==='custom'?'自主练习':subject(s.ids.map(id=>byId.get(id)));
 return `<div class="lesson-head"><div class="row">
 ${btn('home',icon('pause',18)+'暂停','exit')}<strong>${esc(title)}</strong>${starred(r)}</div>
 ${stepper(s)}</div><section class="paper">${s.result?feedback(s,j,r):question(j,r,q)}</section>`
}
function question(j,r,q){
 const late=j.stage==='write'&&!j.extra&&db.run.kind==='review'&&db.cards[j.id]?.level>=2;
 const label=j.stage==='pick'?(db.mode==='audio'?'听一听，选出答案':'选出对应的语块'):j.stage==='build'?'按顺序点选单词':'写出完整语块';
 return `<div class="row instruction"><span>${label}</span>${j.stage==='pick'?mode():j.stage==='write'&&!q.hint?btn('hint',icon('idea',16)+'首字母提示','quiet hint'):''}</div>
 <div class="prompt"><h1>${esc(r.z)}</h1>
 ${late&&!q.reveal?`<div class="meaning">${esc(r.t)}</div>${btn('reveal',icon('eye',17)+'看英文提示','quiet')}`:`<div class="sentence">${example(r,true)}</div>`}</div>
 ${j.stage==='pick'?optionUI(q):j.stage==='build'?`<div id="assembly">${assembly(q)}</div>`:typing(q,r)}
 <div class="tools ${j.stage==='pick'?'skipbar':''}">${btn('skip','先看答案','quiet muted')}${j.stage==='pick'?'':btn('submit','检查答案','primary',`id="submit" ${disabled(j.stage==='build'?q.used.length<q.words.length:!q.input.trim())}`)}</div>`
}
function optionUI(q){
 const audio=db.mode==='audio';
 return `<div class="answers ${audio?'listening':''}">${q.options.map((id,i)=>{
  const key='ABCD'[i];
  if(!audio)return btn('choose',`<span class="key">${key}</span><span lang="en">${esc(byId.get(id).c)}</span>`,'option',`data-idx="${i}"`);
  return `<div class="audio-option">${btn('hear',`<span class="key">${key}</span>${icon('wave',24)}<span class="hearlabel">${q.played.includes(i)?'重听':'播放'}</span>`,'hear',`aria-label="播放选项 ${key}" data-idx="${i}"`)}
   ${btn('choose',`选 ${key}`,'choose',`id="answer${i}" data-idx="${i}" ${disabled(!q.played.includes(i))}`)}</div>`
 }).join('')}</div>`
}
function assembly(q){
 return `<div class="arranged"><div class="assembled" aria-live="polite">${q.used.map(i=>btn('remove',esc(q.words[i]),'piece',`lang="en" data-idx="${i}"`)).join('')||'<span>点下方的词，拼成语块</span>'}</div>
 ${ib('undo','undo','撤回上一个词','',disabled(!q.used.length))}</div>
 <div class="pieces">${q.words.map((w,i)=>btn('piece',esc(w),'piece',`data-idx="${i}" lang="en" ${disabled(q.used.includes(i))}`)).join('')}</div>`
}
function typing(q,r){
 const firsts=r.c.replaceAll(',','').split(' ').map(w=>w.slice(0,1)+'·'.repeat(Math.max(1,w.length-1))).join('  ');
 return `<input type="text" lang="en" inputmode="text" enterkeyhint="done" id="answer" aria-label="默写完整语块" placeholder="Type your answer" maxlength="130" spellcheck="false" autocapitalize="none" autocomplete="off" autocorrect="off" value="${esc(q.input)}">
 ${q.hint?`<p class="initials" lang="en">${esc(firsts)}</p>`:''}`
}
function contrast(input,chunk){
 const clean=s=>s.normalize('NFKC').replace(/[‘’]/g,"'").replace(/[,，?!。.!：;“”"]+/g,' ').trim().split(/\s+/);
 const target=clean(chunk),typed=clean(input);
 const word=t=>`<strong lang="en">${esc(t)}</strong>`;
 const same=(a,b)=>a.length===b.length&&a.every((t,i)=>Q.matches(t,b[i]));
 const without=(arr,i)=>arr.filter((_,k)=>k!==i);
 let hint='';
 if(target.length===typed.length+1){
  const at=target.findIndex((_,i)=>same(without(target,i),typed));
  if(at>=0)hint=at===0?`开头漏了 ${word(target[at])}。`:`${word(target[at-1])} 后面漏了 ${word(target[at])}。`
 }else if(target.length+1===typed.length){
  const at=typed.findIndex((_,i)=>same(without(typed,i),target));
  if(at>=0)hint=`这个搭配里不用 ${word(typed[at])}。`
 }else if(target.length===typed.length){
  const diff=target.map((_,i)=>i).filter(i=>!Q.matches(typed[i],target[i]));
  const [i]=diff;
  if(diff.length===1)hint=`第 ${i+1} 个词用 ${word(target[i])}。`;
  if(diff.length>1&&same(typed.map(x=>x.toLowerCase()).sort(),target.map(x=>x.toLowerCase()).sort()))hint=`留意词序，${word(target[i])} 在 ${word(typed[i])} 前面。`;
 }
 return hint?`<p class="correction">${hint}</p>`:''
}
function feedback(s,j,r){
 const {ok,input,assisted}=s.result;
 const lead=ok?assisted?'提示后答对了':({pick:'选对了',build:'词序正确',write:'默写正确'})[j.stage]:input?'再看一下':'记住这个搭配';
 const from=qAnswer(s.question,input);
 const previous=!ok&&input?`<p class="attempt">你的答案　<span lang="en">${esc(input)}</span>${from?'　'+esc(from.z):''}</p>${j.stage!=='pick'?contrast(input,r.c):''}`:'';
 const upcoming=s.jobs[s.pos+1];
 const action=!upcoming?'查看小结':upcoming.extra&&!j.extra?'再练错题':upcoming.stage!==j.stage?'开始'+stages[upcoming.stage]:'下一题';
 return `<div class="feedback"><div role="status" class="verdict ${ok?'':'revisit'}">${icon(ok?'ok':'again',19)}${lead}</div>
 <div class="solution"><h1 lang="en">${esc(r.c)}</h1><p class="meaning">${esc(r.z)}</p><div class="group">${speech(r,'normal','朗读')}${speech(r,'slow','慢速')}</div></div>
 ${previous}${context(r)}${j.stage==='write'?journal(r):''}</div>
 <div class="tools end">${btn('next',action+icon('arrow',19),'primary wide')}</div>`
}
function qAnswer(q,str){
 return q.options.map(id=>byId.get(id)).find(x=>x.c===str)
}
function grade(b,skip=false){
 const s=db.run,j=current();
 if(!j||s.result)return;
 const r=byId.get(j.id),q=s.question;
 let input='';
 if(!skip){
  if(j.stage==='pick'){
   if(!b||b.dataset.act!=='choose')return;
   input=byId.get(q.options[Number(b.dataset.idx)]).c
  }else if(j.stage==='build'){
   if(q.used.length<q.words.length)return;
   input=q.used.map(i=>q.words[i]).join(' ')
  }else input=$('answer').value.trim();
  if(!input)return
 }
 S.answer(s,db.cards,{ok:Q.matches(input,r.c),assisted:q.hint,input});
 save();goto('session')
}
function advance(){
 const s=db.run;
 if(!s?.result)return;
 if(S.advance(s)){
  summary=s;db.run=null;save();goto('summary')
 }else{
  save();goto('session')
 }
}
function report(){
 const s=summary,rest=s.ids.filter(id=>s.issues[id]).length;
 const count=s.ids.filter(id=>s.done[id]?.firstTry).length;
 const upcoming=pending(),list=batch();
 const action=upcoming.length?btn('due','继续复习'+icon('arrow'),'primary'):list.length?btn('start','学下一组'+icon('arrow'),'primary'):btn('review','查看复习','primary');
 return `<section class="paper recap"><div class="row"><h1>这组完成了</h1>${ib('home','close','回到学习')}</div>
 <div class="recapStats"><div>独立默写正确 <strong>${count} / ${s.ids.length}</strong></div><div>待巩固 <strong>${rest} 条</strong></div></div>
 <div class="row recapTitles"><span>本组语块</span><span>下次复习</span></div>
 ${s.ids.map(id=>{
   const r=byId.get(id);
   return `<div class="row recapLine"><div class="group">${speech(r)}<div><strong lang="en">${esc(r.c)}</strong><small>${esc(r.z)}</small></div></div><span class="${s.issues[id]?'soon':''}">${when(s.done[id].next)}</span></div>`
 }).join('')}
 <div class="tools">${btn('home','回到首页','quiet')}${action}</div></section>`
}
function download(name,text,type){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function backup(){
 const stamp=new Date().toLocaleDateString('sv-SE');
 download('Chunks-'+stamp+'.json',JSON.stringify(db),'application/json')
}
function exportList(){
 const subset=filters();
 const table=[['编号','难度','场景','英语语块','华文','例句','翻译','用法','我的造句'],...subset.map(r=>[r.id,r.a,r.g,r.c,r.z,r.e,r.t,r.u,db.notes[r.id]||''])];
 const csv=table.map(row=>row.map(s=>'"'+(/^\s*[=+\-@]/.test(s)?"'":'')+s.replaceAll('"','""')+'"').join(',')).join('\r\n');
 download('English-Chunks-'+subset.length+'.csv','\ufeff'+csv,'text/csv;charset=utf-8')
}
function settings(){
 pop('学习设置',`<div class="formstack">
 <section><h3>辨认方式</h3>${mode()}</section>
 <section><h3>每组条数</h3>${prefs('number',[3,5,10],['3 条','5 条','10 条'],db.n,'每组语块数')}</section>
 <div><h3>本机进度</h3><p>已学 ${Object.keys(db.cards).length} 条，收藏 ${db.stars.length} 条。换设备前先导出备份。</p>
 <div class="group">${btn('export',icon('download',17)+'导出备份','minor')}${btn('import','导入备份','minor')}</div></div>
 ${btn('close','完成','wide primary')}</div>`)
}
$('restore').addEventListener('change',async e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';
 try{
  if(file.size>8000000)throw new Error();
  imported=check(JSON.parse(await file.text()));
  pop('导入学习进度？',`<p>备份包含 ${Object.keys(imported.cards).length} 条学习进度、${imported.stars.length} 条收藏和 ${Object.keys(imported.notes).length} 条造句。导入会替换这个浏览器中的记录。</p><div class="row">${btn('export','先备份当前进度','quiet')}${btn('replace','确认导入','primary compact')}</div>`)
 }catch{
  pop('无法导入',`<p>请选择从学习设置导出的完整 JSON 备份。原有记录已保留。</p>${btn('settings','返回设置','minor')}`)
 }
});
function toggleStar(b){
 const id=b.dataset.id;
 if(db.stars.includes(id))db.stars=db.stars.filter(x=>x!==id);
 else db.stars.push(id);
 save();
 if(view==='library'){
  if(lib.filter==='stars')$('found').innerHTML=results();
  else{
   const group=b.closest('.entry').querySelector('summary .group');
   group.innerHTML=(db.stars.includes(id)?icon('star',17):'')+icon('down')
  }
 }
 b.outerHTML=starred(byId.get(id));
 say(db.stars.includes(id)?'已加入收藏':'已取消收藏')
}
function setPage(n){lib.pg=n;draw();window.scrollTo(0,0)}
function learnDue(){
 const due=pending().slice(0,10);
 if(db.run?.kind==='review')return goto('session');
 if(!due.length)return goto('review');
 launch(due.map(id=>byId.get(id)),'review')
}
function click(b){
 const a=b.dataset.act,v=b.dataset.val,i=Number(b.dataset.idx),q=db.run?.question;
 if(a!=='speak'&&a!=='hear'&&a!=='star'&&a!=='playall')stop();
 switch(a){
  case 'home':case 'review':case 'library':return goto(a);
  case 'learned':Object.assign(lib,{term:'',level:-1,scene:'',filter:'learned',pg:0});return goto('library');
  case 'close':return shut();
  case 'settings':return settings();
  case 'plan':draft={level:db.level,n:db.n,scene:preferred,area:preferred.split(' · ')[0]};return plan();
  case 'applyPlan':db.level=draft.level;db.n=draft.n;preferred=draft.scene;db.topic=preferred;save();shut();return goto('home');
  case 'size':draft.n=Number(v);return plan();
  case 'playall':return playlist?stop():playall();
  case 'tag':lib.filter=v;lib.pg=0;return draw();
  case 'filter':libDraft={...lib};return filterPanel();
  case 'resetFilters':libDraft={...lib,level:-1,scene:'',filter:'all'};return filterPanel();
  case 'applyFilters':Object.assign(lib,libDraft,{pg:0});shut();return draw();
  case 'undoFilter':Object.assign(lib,{level:-1,scene:'',pg:0});return draw();
  case 'folder':Object.assign(lib,{level:-1,scene:'',term:'',pg:0,filter:v});return goto('library');
  case 'export':return backup();
  case 'import':return $('restore').click();
  case 'replace':db=imported;imported=null;preferred=typeof db.topic==='string'&&groups[db.level].has(db.topic)?db.topic:'';summary=null;shut();save();goto('home');return say('已导入学习进度');
  case 'star':return toggleStar(b);
  case 'speak':{
   const r=byId.get(b.dataset.id);
   return speak(b,b.dataset.kind==='sentence'?r.e:r.c,b.dataset.kind==='slow')
  }
  case 'level':draft.level=Number(v);draft.scene='';draft.area='';return plan();
  case 'number':db.n=Number(v);save();draw();if($('modal').open)settings();return;
  case 'mode':
   if(v==='audio'&&!V.available()){
     db.mode='text';save();
     if($('modal').open)pop('暂时无法听音','<p>当前浏览器无法播放语音。可以切换到文字辨认。</p>'+btn('settings','返回设置','minor'));
     else say('当前设备无法播放语音，请使用文字辨认。');
     return draw()
   }
   db.mode=v;save();draw();if($('modal').open)settings();return;
  case 'start':return launch(batch());
  case 'due':return learnDue();
  case 'resume':if($('modal').open)shut();return goto(db.run?'session':'home');
  case 'leave':afterConfirm=()=>{db.run=null;save();goto('home')};return confirmEnd('结束这组');
  case 'confirm':shut();afterConfirm?.();afterConfirm=null;return;
  case 'clear':Object.assign(lib,{level:-1,scene:'',term:'',pg:0,filter:'all'});return draw();
  case 'csv':return exportList();
  case 'filtered':{
   const start=perPage*lib.pg;
   const list=filters().slice(start,start+db.n);
   return launch(list,list.every(r=>db.cards[r.id])?'custom':'learn')
  }
  case 'single':return launch([byId.get(b.dataset.id)],db.cards[b.dataset.id]?'custom':'learn');
  case 'pgprev':return setPage(lib.pg-1);
  case 'pgnext':return setPage(lib.pg+1);
  case 'reveal':q.reveal=true;q.hint=true;save();return draw();
  case 'hear':return speak(b,byId.get(q.options[i]).c,false,()=>{
    if(!q.played.includes(i))q.played.push(i);save();
    const key=$('answer'+i);if(key)key.disabled=false;
    b.querySelector('.hearlabel').textContent='重听'
  });
  case 'skip':return grade(b,true);
  case 'submit':case 'choose':return grade(b);
  case 'next':return advance();
  case 'piece':case 'remove':case 'undo':{
   if(a==='undo')q.used.pop();
   if(a==='piece'&&!q.used.includes(i))q.used.push(i);
   if(a==='remove')q.used=q.used.filter(k=>k!==i);
   $('assembly').innerHTML=assembly(q);
   $('submit').disabled=q.used.length<q.words.length;save();return
  }
  case 'hint':
   q.hint=true;save();draw();$('answer').focus();$('answer').setSelectionRange(q.input.length,q.input.length);return
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-act]');
 if(b&&!b.disabled)click(b)
});
document.addEventListener('change',e=>{
 const {id,value}=e.target;
 if(id==='pages')return setPage(Number(value));
 if(id==='area'){
  draft.area=value;
  draft.scene=value?remaining(draft.level).find(o=>o.g.startsWith(value+' · '))?.g||'':'';
  return plan()
 }
 if(id==='subject'){draft.scene=value;return plan()}
 if(id==='levels'){libDraft.level=Number(value);libDraft.scene='';return filterPanel()}
 if(id==='scenes')libDraft.scene=value;
 if(id==='filters')libDraft.filter=value;
});
document.addEventListener('input',e=>{
 const b=e.target;
 if(b.id==='term'){lib.term=b.value;lib.pg=0;$('found').innerHTML=results()}
 if(b.id==='answer'){
  db.run.question.input=b.value;$('submit').disabled=!b.value.trim();save()
 }
 if(b.dataset.for){
  if(b.value.trim())db.notes[b.dataset.for]=b.value;
  else delete db.notes[b.dataset.for];
  save()
 }
});
document.addEventListener('keydown',e=>{
 if(e.repeat||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||$('modal').open||view!=='session'||e.target.matches('textarea'))return;
 if(e.key==='Escape'){e.preventDefault();goto('home');return}
 if(e.key==='Enter'){
  if(e.target.matches('button, summary'))return;
  e.preventDefault();
  if(db.run.result)return advance();
  if(current().stage!=='pick')grade()
 }else if(!db.run.result&&current().stage==='pick'&&/^[1-4]$/.test(e.key)){
  document.querySelector(`button[data-act="choose"][data-idx="${Number(e.key)-1}"]`)?.click()
 }
});
function tick(){
 if(view==='session'||view==='summary'||document.hidden||$('modal').open)return;
 if(!playlist&&pending().length!==lastDue){
  if(view==='library')header();
  else draw()
 }
}
setInterval(tick,15000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else tick()});
window.addEventListener('pageshow',tick);
$('modal').addEventListener('click',e=>{
 if(e.target!==$('modal'))return;
 const box=$('modal').getBoundingClientRect();
 if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)shut()
});
function fitKeyboard(){
 const vv=window.visualViewport;
 if(!vv)return;
 // Keep the action bar still between the field losing focus and the tap landing.
 const shrunk=!!$('answer')&&window.innerHeight-vv.height>110&&
   (document.activeElement?.id==='answer'||document.body.classList.contains('keyboard'));
 document.body.classList.toggle('keyboard',shrunk);
 document.documentElement.style.setProperty('--typing-space',shrunk?Math.max(0,window.innerHeight-vv.height-vv.offsetTop)+'px':'0px')
}
window.visualViewport?.addEventListener('resize',fitKeyboard);
window.visualViewport?.addEventListener('scroll',fitKeyboard);
document.addEventListener('focusin',fitKeyboard);
document.addEventListener('focusout',()=>setTimeout(fitKeyboard,80));
draw();

})().catch(error=>{
 console.error(error);
 const main=document.getElementById('screen');
 main.innerHTML='<div class="boot"><h1>语块库加载失败</h1><p>请检查网络连接后再试。原有进度保留在浏览器中。</p><button class="primary" type="button">重新加载</button></div>';
 main.querySelector('button').onclick=()=>location.reload();
});
