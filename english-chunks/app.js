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
let toastTimer,playing,lastDue,view='home',index=0,summary,imported,afterConfirm,previousFocus;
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
function stop(){V.stop();playing?.classList.remove('playing');playing=null}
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
 $('top').innerHTML=`<div class="wrap topline">${btn('home',brand+'<b>英语语块</b>','brand')}<nav aria-label="主导航">${[['home','学习'],['review','复习'],['library','语块库']].map(([k,t])=>btn(k,t+(k==='review'&&n?`<span class="count">${n}</span>`:''),'',view===k?'aria-current="page"':'')).join('')}</nav>${ib('settings','settings','学习设置与进度备份')}</div>`
}
function goto(v){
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
 $('screen').className=focus?'lesson':'wrap';
 $('screen').innerHTML=({home,library,review,session,summary:report})[view]();
}
function pop(title,body){
 const d=$('modal');
 if(!d.open)previousFocus=document.activeElement;
 d.innerHTML=`<div class="row"><h2 id="dlgTitle">${title}</h2>${ib('close','close','关闭')}</div>${body}`;
 if(!d.open)d.showModal()
}
function shut(){
 $('modal').close();previousFocus?.focus?.({preventScroll:true})
}



function batch(){
 return rows.filter(r=>r.a===tracks[db.level]&&!db.cards[r.id]).slice(0,db.n)
}
function glimpse(list){
 const r=list[index]||list[0];
 if(!r)return `<div class="cover empty"><h2>这个等级已经学完了</h2><p>换一个等级继续，或查看复习计划。</p></div>`;
 return `<div class="cover" aria-label="本组预览">
 <div class="row flip"><span>本组预览</span><div class="group">${ib('prev','back','上一条')}<span aria-live="polite">${index+1} / ${list.length}</span>${ib('forward','next','下一条')}</div></div>
 <div class="wordline"><h2 lang="en">${esc(r.c)}</h2>${speech(r)}</div>
 <p class="meaning">${esc(r.z)}</p>
 <div class="context"><div class="sentence">${example(r)}</div><p>${esc(r.t)}</p></div>
 <div class="row foot"><span>${esc(r.g)}</span>${starred(r)}</div></div>`
}
function dueStrip(){
 const ids=pending(),cs=Object.values(db.cards).sort((a,b)=>a.next-b.next);
 const line=ids.length?`有 ${ids.length} 条到期，先试着凭记忆写出来。`:cs.length?`下一次复习在${when(cs[0].next)}。`:'完成第一组后，每条语块都会有自己的复习时间。';
 return `<section class="strip"><div class="info">${icon('clock',24)}<div><h3>间隔复习</h3><p>${line}</p></div></div>${btn(ids.length?'due':'review',ids.length?'开始复习'+icon('arrow',17):'查看计划'+icon('next',16),'minor')}</section>`
}
const stages={pick:'辨认',build:'组词',write:'默写'};
function home(){
 const list=batch(),all=rows.filter(r=>r.a===tracks[db.level]);
 const studied=all.filter(r=>db.cards[r.id]).length;
 const pause=db.run,due=pending(),today=new Date();
 const dateText=`${date(today)}　星期${'日一二三四五六'[today.getDay()]}`;
 const title=`<div class="row intro"><h1>今日学习</h1><time>${dateText}</time></div>`;
 if(pause){
  const j=pause.jobs[pause.pos];
  return `${title}<section class="resume panel"><div class="row"><h2>${pause.kind==='learn'?'继续学习':pause.kind==='review'?'继续复习':'继续练习'}</h2><span class="muted">共 ${pause.ids.length} 条</span></div>
  ${progress(pause)}
  <p>上次停在${j.extra?'巩固练习的':''}${stages[j.stage]}环节，作答进度已保留。</p>
  <div class="row">${btn('leave','结束这组','quiet')}${btn('resume','继续'+icon('arrow'),'primary')}</div></section>${dueStrip()}<details class="guide"><summary>学习与复习规则 ${icon('down',16)}</summary>${how()}</details>`
 }
 return `${title}${due.length?dueStrip():''}
 <div class="spread">${glimpse(list)}
 <section class="plan">
 <div class="row"><h2>学习安排</h2>${ib('how','info','学习方法')}</div>
 <div class="setting"><h3>难度</h3>${prefs('level',[0,1,2],['一级 · 基础','二级 · 进阶','三级 · 高阶'],db.level,'选择难度')}</div>
 <div class="setting paired"><h3>每组语块</h3>${prefs('number',[3,5,10],['3 条','5 条','10 条'],db.n,'每组语块数')}</div>
 <div class="setting paired"><h3>辨认方式</h3>${mode()}</div>
 <div class="push"><div class="flow"><span>辨认</span>${icon('arrow',16)}<span>组词</span>${icon('arrow',16)}<span>独立默写</span></div>
 ${btn('start',list.length?`开始学习 · ${list.length} 条 ${icon('arrow')}`:'本级已学完','primary wide',disabled(!list.length))}</div>
 </section></div>
 ${due.length?'':dueStrip()}
 <div class="row under"><span>${tracks[db.level].replace(' · ','')}　已学 ${fmt(studied)} / ${fmt(all.length)} 条</span>${btn('library','按场景选词'+icon('next',16),'quiet')}</div>`
}
function how(){
 return `<div class="guide"><h3>怎样学一组语块</h3><p>先翻看例句，听读不熟的表达。开始后，先从文字或语音中选答案，再排列单词，最后把完整语块打出来。每轮会调整题目顺序。</p>
 <h3>答不出来时</h3><p>看首字母或直接看答案。默写时用过提示或没写对的语块，本组末尾会再做一次组词和默写。练习按本条语块核对，不评判其他表达是否也说得通。</p>
 <h3>把它用在自己身上</h3><p>对完答案，换个时间、地点或人物，用刚才的语块说一句。比如用 <span lang="en">book a table</span> 讲讲周末打算约谁吃饭。想留作复习，可以写在「用自己的经历造句」里。</p>
 <h3>每条语块单独安排复习</h3><p>整组里某条语块出现错答或用过提示，约 10 分钟后再练这条。独立写对后，复习间隔从 1 天逐步拉长至 3、7、14、30、60、120 天。提前练对不顺延原日期。</p>
 <p>这些是练习用的默认间隔。到期后会在学习页提醒，复习直接从默写开始。连续独立写对两轮后，只保留华文语境。需要时可点开英文例句作为提示。</p>
 <p class="sources"><a href="https://pubmed.ncbi.nlm.nih.gov/18276894/" target="_blank" rel="noopener">主动回忆研究</a><a href="https://pubmed.ncbi.nlm.nih.gov/19076480/" target="_blank" rel="noopener">间隔学习研究</a></p></div>`
}
function review(){
 const ids=pending(),cards=Object.values(db.cards);
 const future=cards.filter(c=>c.next>Date.now()).sort((a,b)=>a.next-b.next);
 const buckets=new Map();
 for(const {next} of future){
  const label=dayDiff(next)===0?'今天稍后':dayDiff(next)===1?'明天':date(next,new Date(next).getFullYear()!==new Date().getFullYear());
  if(!buckets.has(label))buckets.set(label,{n:0,first:time(next)});
  buckets.get(label).n++;
 }
 const resume=db.run?.kind==='review';
 const items=[...buckets].slice(0,7);
 return `<div class="row intro"><h1>复习计划</h1>${btn('how','复习规则'+icon('info',17),'quiet')}</div>
 <div class="review-grid"><div class="panel">
 <h2>${resume?'有一组复习尚未完成':ids.length?`${ids.length} 条语块到期了`:future.length?'暂时没有到期的语块':'从第一组开始'}</h2>
 <p>${resume?'从刚才停下的地方继续。':ids.length?'先凭记忆默写。想不起来时可以看提示，稍后再练一次。':future.length?'下一次复习在'+when(future[0].next)+'。':'学完一组语块，这里就会显示每次的复习时间。'}</p>
 ${resume?btn('resume','继续复习'+icon('arrow'),'primary'):ids.length?btn('due',`先复习 ${Math.min(ids.length,10)} 条`+icon('arrow'),'primary'):btn('home','回到学习'+icon('arrow'),'primary')}
 <div class="metrics"><span>已学 <b>${fmt(cards.length)}</b> 条</span><span>待巩固 <b>${cards.filter(c=>c.level===0).length}</b> 条</span></div>
 </div><section class="times"><h3>接下来的复习</h3>${!items.length?`<p class="muted">${ids.length?'完成这轮复习后会排入下次练习。':'还没有安排。'}</p>`:items.map(([key,{n,first}])=>`<div class="row"><span>${key}<small>从 ${first} 开始</small></span><strong>${n} 条</strong></div>`).join('')}${buckets.size>7?'<small>仅列出最近 7 个有复习任务的日期</small>':''}</section></div>
 <div class="row strip under"><span>到期时在这里复习，答案会先隐藏。</span>${btn('learned','查看已学语块'+icon('next',16),'minor')}</div>`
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
function library(){
 const scenes=[...new Set(rows.filter(r=>lib.level<0||r.a===tracks[lib.level]).map(r=>r.g))].sort((a,b)=>a.localeCompare(b,'zh-CN'));
 return `<div class="row intro"><h1>语块库</h1><span class="muted">共 ${fmt(rows.length)} 条</span></div>
 <div class="toolbar">
 <label class="finder">${icon('search',19)}<input type="search" placeholder="搜英文、华文或例句" aria-label="搜索语块" id="term" value="${esc(lib.term)}"></label>
 ${choicesSelect('levels',[[-1,'全部难度'],...tracks.map((t,i)=>[i,t])],lib.level,'难度')}
 ${choicesSelect('scenes',[['','全部场景'],...scenes.map(s=>[s,s])],lib.scene,'场景')}
 ${choicesSelect('filters',[['all','全部语块'],['stars','我的收藏'],['learned','已学'],['new','未学'],['weak','待巩固'],['notes','我的造句']],lib.filter,'学习状态')}</div>
 <div id="found">${results()}</div>`
}
function results(){
 const items=filters(),total=items.length,pages=Math.ceil(total/perPage);
 lib.pg=Math.max(0,Math.min(lib.pg,pages-1));const start=lib.pg*perPage;
 const amount=Math.min(total-start,db.n);
 return `<div class="row matching"><div class="group"><span>找到 ${fmt(total)} 条</span>${btn('clear','重置','quiet')}</div><div class="group">${ib('csv','download','导出筛选结果 CSV','',disabled(!total))}${btn('filtered',amount?`从本页练 ${amount} 条`:'开始练习','primary compact',disabled(!amount))}</div></div>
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
 return `<details class="journal"><summary>${icon('write',17)}${db.notes[r.id]?'我的造句':'用自己的经历造句'}${icon('down',16)}</summary><textarea data-for="${r.id}" lang="en" maxlength="350" aria-label="我的英语例句" placeholder="Try using “${esc(r.c)}” in a sentence.">${esc(db.notes[r.id]||'')}</textarea><small>可以先说再写。笔记自动保存在本机，供自己回顾。</small></details>`
}



function launch(list,kind='learn'){
 if(!list.length)return goto('home');
 if(db.run){
  afterConfirm=()=>{db.run=null;launch(list,kind)};
  return confirmEnd('结束并开始新组')
 }
 db.run=S.create(list.map(r=>r.id),kind);index=0;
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
function progress(s){
 const done=s.pos+Number(!!s.result),total=s.jobs.length;
 return `<progress value="${done}" max="${total}" aria-label="本组进度"></progress>`
}
function session(){
 const s=db.run,j=current(),r=byId.get(j.id),q=initQuestion();
 const step=s.jobs.filter(t=>!!t.extra===!!j.extra&&t.stage===j.stage);
 const now=step.indexOf(j)+1;
 const steps=j.extra?['build','write']:s.kind==='learn'?['pick','build','write']:['write'];
 const label=j.extra?'错题巩固':s.kind==='review'?'到期复习':s.kind==='custom'?'自主练习':'学习';
 const detail=steps.map((k,i)=>`<span class="${k===j.stage?'active':i<steps.indexOf(j.stage)?'done':''}">${i<steps.indexOf(j.stage)?icon('ok',15):''}${stages[k]}</span>`).join(icon('next',15));
 return `<div class="row lesson-head">${btn('home',icon('close',22)+'<span>暂停</span>','exit')}<div class="group steps">${steps.length===1||j.extra?`<strong>${label}</strong>`:''}${detail}</div><span class="ratio">${now} / ${step.length}</span></div>${progress(s)}
 <section class="paper"><div class="row overline"><span>${r.a.slice(0,2)}　${esc(r.g)}</span>${s.result?starred(r):j.stage==='pick'?mode():starred(r)}</div>
 ${s.result?feedback(s,j,r):question(j,r,q)}</section>`
}
function question(j,r,q){
 const late=j.stage==='write'&&!j.extra&&db.run.kind==='review'&&db.cards[j.id]?.level>=2;
 return `<div class="prompt"><h1>${esc(r.z)}</h1>
 ${late&&!q.reveal?`<div class="meaning">${esc(r.t)}</div>${btn('reveal',icon('eye',17)+'提示英文句型','quiet')}`:`<div class="sentence">${example(r,true)}</div>`}</div>
 ${j.stage==='pick'?optionUI(q):j.stage==='build'?`<div id="assembly">${assembly(q)}</div>`:typing(q,r)}
 <div class="row tools">${btn('skip',j.stage==='pick'?'先看答案':'想不起来','quiet')}${j.stage==='pick'?'':btn('submit','检查答案'+icon('arrow',19),'primary',`id="submit" ${disabled(j.stage==='build'?q.used.length<q.words.length:!q.input.trim())}`)}</div>`
}
function optionUI(q){
 const audio=db.mode==='audio';
 const label=audio?'点声波试听，再选择对应的语块。':'选出符合句意的语块';
 return `<p class="instruction">${label}</p><div class="answers ${audio?'listening':''}">${q.options.map((id,i)=>{
  const key='ABCD'[i];
  if(!audio)return btn('choose',`<span class="key">${key}</span><span lang="en">${esc(byId.get(id).c)}</span>`,'option',`data-idx="${i}"`);
  return `<div class="audio-option">
   ${btn('hear',`<span class="key">${key}</span>${icon('wave',26)}${q.played.includes(i)?icon('ok',16):''}`,'hear',`aria-label="播放选项 ${key}" data-idx="${i}"`)}
   ${btn('choose',`选 ${key}`,'choose',`id="answer${i}" data-idx="${i}" ${disabled(!q.played.includes(i))}`)}</div>`
 }).join('')}</div>`
}
function assembly(q){
 return `<div class="row instruction"><span>依次选词，点已选的词可撤回</span>${ib('undo','undo','撤回上一个词','',disabled(!q.used.length))}</div>
 <div class="arranged" aria-live="polite">${q.used.map(i=>btn('remove',esc(q.words[i]),'piece',`lang="en" data-idx="${i}"`)).join('')||'<span>在这里组成语块</span>'}</div>
 <div class="pieces">${q.words.map((w,i)=>btn('piece',esc(w),'piece',`data-idx="${i}" lang="en" ${disabled(q.used.includes(i))}`)).join('')}</div>`
}
function typing(q,r){
 const firsts=r.c.replaceAll(',','').split(' ').map(w=>w.slice(0,1)+'·'.repeat(Math.max(1,w.length-1))).join('  ');
 return `<label for="answer" class="instruction">默写完整语块</label><input type="text" lang="en" inputmode="text" enterkeyhint="done" id="answer" placeholder="Type the chunk here" maxlength="130" spellcheck="false" autocapitalize="none" autocomplete="off" autocorrect="off" value="${esc(q.input)}">
 ${q.hint?`<p class="initials" lang="en">${esc(firsts)}</p>`:btn('hint','提示首字母','quiet hint')}`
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
 const issued=s.issues[j.id];
 const lead=ok?assisted?'提示后写对了':j.extra&&j.stage==='write'?'这次写对了':({pick:'选对了',build:'词序正确',write:'默写正确'})[j.stage]:input?'再看一次这个搭配':'先熟悉这个搭配';
 const planned=s.done[j.id];
 const from=qAnswer(s.question,input);
 const previous=!ok&&input?`<p class="attempt">你的答案　<span lang="en">${esc(input)}</span>${from?'　'+esc(from.z):''}</p>${j.stage!=='pick'?contrast(input,r.c):''}`:'';
 const note=j.stage==='write'?(planned.stayed?'提前练习，原复习时间保留。':issued?(j.extra?'约 10 分钟后再复习。':!ok||assisted?'这组末尾再练一次，约 10 分钟后复习。':'这条曾经用过提示或答错，约 10 分钟后复习。'):`下次复习　${when(planned.next)}`):(!ok?'稍后还会再练这条。':'');
 const upcoming=s.jobs[s.pos+1];
 const action=!upcoming?'查看小结':upcoming.extra&&!j.extra?'巩固错题':upcoming.stage!==j.stage?'开始'+stages[upcoming.stage]:'下一题';
 return `<div class="feedback"><div role="status" class="verdict ${ok?'':'revisit'}">${icon(ok?'ok':'again')}${lead}</div>
 ${previous}<div class="wordline"><h1 lang="en">${esc(r.c)}</h1><div class="group">${speech(r)}${speech(r,'slow','慢速')}</div></div>
 <p class="meaning">${esc(r.z)}</p>${context(r)}${j.stage==='write'?journal(r):''}</div>
 <div class="row tools end"><span class="muted">${note}</span>${btn('next',action+icon('arrow',18),'primary')}</div>`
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
 const upcoming=pending();
 return `<section class="paper recap"><div class="row"><h1>本组小结</h1>${ib('home','close','回到学习')}</div>
 <p>首次独立默写答对 ${count} / ${s.ids.length} 条。${rest?`有 ${rest} 条在练习中出错或用过提示，约 10 分钟后再练。`:'下次复习直接从默写开始。'}</p>
 <div class="row recapTitles"><span>本组语块</span><span>下次复习</span></div>
 ${s.ids.map(id=>{
   const r=byId.get(id);
   return `<div class="row recapLine"><div class="group">${speech(r)}<div><strong lang="en">${esc(r.c)}</strong><small>${esc(r.z)}</small></div></div><span class="${s.issues[id]?'soon':''}">${when(s.done[id].next)}</span></div>`
 }).join('')}
 <div class="row tools">${btn('review','复习计划','quiet')}${upcoming.length?btn('due','继续复习'+icon('arrow'),'primary'):btn('home','回到学习'+icon('arrow'),'primary')}</div></section>`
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
 pop('学习设置',`<div class="settings"><div class="row"><h3>辨认方式</h3>${mode()}</div>
 <p>点播放时才加载该条语块的美式英语合成语音。整句朗读需要浏览器提供英文语音。</p>
 <div class="row"><h3>每组新语块</h3>${prefs('number',[3,5,10],['3 条','5 条','10 条'],db.n,'每组语块数')}</div>
 <h3>进度备份</h3><p>已学 ${Object.keys(db.cards).length} 条，收藏 ${db.stars.length} 条。进度、造句和未完成练习保存在此浏览器。换设备、换浏览器或清理网页数据前，请先导出备份。</p>
 <div class="group">${btn('export',icon('download',17)+'导出备份','primary compact')}${btn('import','导入备份','minor')}</div>
 <div class="row">${btn('how','学习与复习规则'+icon('next',16),'quiet')}</div></div>`)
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
 if(a!=='speak'&&a!=='hear'&&a!=='star')stop();
 switch(a){
  case 'home':case 'review':case 'library':return goto(a);
  case 'learned':Object.assign(lib,{term:'',level:-1,scene:'',filter:'learned',pg:0});return goto('library');
  case 'close':return shut();
  case 'settings':return settings();
  case 'how':return pop('学习与复习',how());
  case 'export':return backup();
  case 'import':return $('restore').click();
  case 'replace':db=imported;imported=null;index=0;summary=null;shut();save();goto('home');return say('已导入学习进度');
  case 'star':return toggleStar(b);
  case 'speak':{
   const r=byId.get(b.dataset.id);
   return speak(b,b.dataset.kind==='sentence'?r.e:r.c,b.dataset.kind==='slow')
  }
  case 'level':db.level=Number(v);index=0;save();return draw();
  case 'number':db.n=Number(v);index=0;save();draw();if($('modal').open)settings();return;
  case 'mode':
   if(v==='audio'&&!V.available()){
     db.mode='text';save();
     if($('modal').open)pop('暂时无法听音','<p>当前浏览器无法播放语音。可以切换到文字辨认。</p>'+btn('settings','返回设置','minor'));
     else say('当前设备无法播放语音，请使用文字辨认。');
     return draw()
   }
   db.mode=v;save();draw();if($('modal').open)settings();return;
  case 'prev':case 'forward':index=(index+(a==='prev'?-1:1)+batch().length)%batch().length;return draw();
  case 'start':{
   const list=batch();
   if(list.length>1)list.push(list.splice(index,1)[0]);
   return launch(list)
  }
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
    if(b.querySelectorAll('svg').length===1)b.insertAdjacentHTML('beforeend',icon('ok',16))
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
 if(id==='levels'){lib.level=Number(value);lib.scene=''}
 else if(id==='scenes')lib.scene=value;
 else if(id==='filters')lib.filter=value;
 else return;
 lib.pg=0;draw()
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
 if(pending().length!==lastDue){
  if(view==='library')header();
  else draw()
 }
}
setInterval(tick,15000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else tick()});
window.addEventListener('pageshow',tick);
draw();

})().catch(error=>{
 console.error(error);
 const main=document.getElementById('screen');
 main.innerHTML='<div class="boot"><h1>语块库加载失败</h1><p>请检查网络连接后再试。原有进度保留在浏览器中。</p><button class="primary" type="button">重新加载</button></div>';
 main.querySelector('button').onclick=()=>location.reload();
});
