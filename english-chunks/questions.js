(function(){
  'use strict';
  const words = line => new Set(line.split(' '));
  const british = {
    adviser:'advisor', apologise:'apologize', colour:'color', colours:'colors',
    enrol:'enroll', enquire:'inquire', favour:'favor', flavour:'flavor',
    instalments:'installments', itemised:'itemized', learnt:'learned', levelled:'leveled',
    licence:'license', metre:'meter', neighbourhood:'neighborhood', organising:'organizing',
    practise:'practice', specialities:'specialties', theatre:'theater', towards:'toward', tyre:'tire'
  };
  const closed = words('wi-fi make-up trade-off first-hand north-west check-out long-standing faint-hearted mix-up blow-dry');
  function clean(value) {
    return String(value ?? '').normalize('NFKC').toLowerCase()
      .replace(/[‘’ʼ′`]/g,"'").replace(/[‐‑‒–—−]/g,'-')
      .replace(/[.,，、?!:;。…“”"「」]+/g,' ').trim()
      .replace(/^'\s*(.+?)\s*'$/,"$1").replace(/\s*([/'-])\s*/g,'$1')
      .replace(/\s+/g,' ');
  }

  function matches(input,chunk) {
    const typed=clean(input), target=clean(chunk);
    if (!typed || !target) return false;
    if (typed===target) return true;
    // Only expand the model answer. For example “practise” can be “practice”
    // as a verb but “put into practise” is not a valid noun spelling.
    const tokens=typed.split(' ');
    let i=0;
    for (const word of target.split(' ')) {
      const token=tokens[i++];
      if (word===token || (Object.prototype.hasOwnProperty.call(british,word) && token===british[word])) continue;
      if (closed.has(word) && word.replace('-','')===token) continue;
      if (word==='email' && token==='e-mail') continue;
      if (word==='timeframe' && token==='time' && tokens[i]==='frame') { ++i; continue; }
      if (/[-/]/.test(word) && word.replace(/[-/]/g,' ')===token+' '+tokens[i]) { ++i; continue; }
      return false;
    }
    return i===tokens.length;
  }
  function shuffled(input) {
    const result=input.slice();
    for(let i=result.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [result[i],result[j]]=[result[j],result[i]];
    }
    return result;
  }
  function pieces(chunk) {
    const original=chunk.replace(/[,!?;:.]/g,' ').trim().split(/\s+/);
    const result=shuffled(original);
    // Retry-free even when two or more tokens are identical.
    if(matches(result.join(' '),chunk)){
      const other=result.findIndex(w=>w.toLowerCase()!==result[0].toLowerCase());
      if(other>0) [result[0],result[other]]=[result[other],result[0]];
    }
    return result;
  }
  function split(row) {
    const index=row.e.toLowerCase().indexOf(row.c.toLowerCase());
    if(index<0) return [row.e,'',''];
    const end=index+row.c.length;
    return [row.e.slice(0,index),row.e.slice(index,end),row.e.slice(end)];
  }

  // Coarse syntactic families are enough to avoid most obvious giveaways.
  // These heuristics are tuned for short expressions in the bilingual bank.
  const wh=words("who what's who's what where how's how which why");
  const aux=words('am is are should do did does have has can could would shall will may');
  const starters=words('i you he she it we they anyone everyone everything now this that there the either friday');
  const subj=words("i i'd i'm i'll i've you you'd you're you've it it's that that's we we'd we're we've we'll there's there this these");
  const preps=words('about above across after against along among around as at before behind below beneath between beyond by despite during for from in inside into of off on over outside per past since through throughout to towards under until unlike up with within without out near');
  const link=words('when while unless if once whether because although so even provided otherwise regardless owing according depending despite except only having rather apart since instead');
  const adj=words('absent happy full willing glad bad proud pleased grateful keen aware tired disappointed impressed annoyed ashamed curious excited afraid worried angry sure familiar allergic late reluctant eager anxious hopeful fed surprised fond committed interested free opposed concerned dependent independent responsible short accustomed available suitable eligible capable worthy confident sensitive prone exposed stuck essential typical good relevant worth ready kind different similar subject fresh low hard');
  const noun=words('a an the my your her his our their any some every another such both each most one strong bright spare public household driving registration school academic official shoulder-length basic practical take-home step-free monthly fresh one-way natural open-ended private multiple-choice delivery utility raw local common rising low-income parking fossil compulsory next-day hidden single-use native oral extreme vocational renewable consumer disposable fixed-term long-term job first-hand direct poor itemised noise instant ticket green high low response upfront greenhouse skilled traffic urban vehicle economic critical maintenance probation freedom cultural weather mobile interest contactless volcanic soil ocean tidal advertising power profile electricity biodegradable equal proof campus reference bills short sensitive cloudy wrong off-peak reasonable overnight roadside battery transport affordable habitat news flash rough rote supply economies supporting marking starring misleading outstanding purchasing unlimited required dedicated endangered');
  const past=words('was were took lost sent brought got ran went did had left drew caught felt held made fell grew met hit burst gave taught rose spent learnt came kept froze stood broke won lit struck found given shown paid gone stuck overtook fallen done taken');
  const third=words('raises smells tastes looks needs builds captures plays draws tends finds sounds runs goes gives revolves focuses compares brings falls steals casts stops takes comes suggests makes warrants passes');
  const replies=words("sorry thanks thank well yes no congratulations and either neither fair exactly anyway same perhaps luckily guess fancy now small maybe nice");
  const degree=words('more less fewer much enough too two three twice faster far slightly nearly quite roughly very deeply highly nowhere better second');
  const particles=words('down up out back in through off on over away along across apart aside around ahead');
  const det=words('a an the my our your her his their its some these those this that each me us you him them it');
  function family(t,w,next,row) {
    if(/^(?:what a |so (?:do i|far so)|first come |many thanks |one by one|one after another)/.test(t)) return 'reply';
    if(/^(?:what (?:stands|drew|actually|i|concerns|matters)|word has|chances are|my heart|a place becomes|the (?:screen froze|question remains|benefits outweigh)|breakfast is|people tend|payment is|position still)\b/.test(t)) return 'statement';
    if(wh.has(w) || (w==='when' && aux.has(next)) || (aux.has(w) && starters.has(next))) return 'ask';
    if(subj.has(w) || /^(?:the|your|my) \S+(?: \S+)? (?:is|are|was|has|came|went|broke|won't|isn't|don't|compares|includes|suggests|show|may)\b/.test(t)) return 'statement';
    if(/^(?:let me down|feed|speed|proceed|shed|free up|back up|take|live|resume|go|get|be)\b/.test(t)) return 'verb';
    if(/^(?:please|let's|let me|let us|don't|remember to|mind (?:if|your))\b/.test(t)) return 'request';
    if(row.focus==='时间与方位' || /^(?:out of|back (?:in|to)|all (?:day|at|over)|every (?:now|other)|side by|once a|ahead of|halfway|still in|ever since|time and|sooner or|ten minutes)\b/.test(t)) return 'circumstance';
    if(link.has(w) || /^(?:first of all|long story|further to|contrary to|due to|first on)\b/.test(t) ||
      (row.focus==='措辞与衔接' && /^(?:to|in|by|as|for|on|at|speaking|going|just|before)\b/.test(t))) return 'link';
    if(preps.has(w)) return 'circumstance';
    if((adj.has(w) && (preps.has(next)||next==='that'||row.g?.endsWith('形容词搭配') || w==='worth'||w==='ready'||w==='fed')) ||
      /^(?:open to|good at|well (?:worth|aware)|naturally|fully|hot and|shorter|fast asleep|wide awake|finely|environmentally|due for|perfectly|relative to|loosely based|included in|closed for)\b/.test(t)) return 'adjective';
    if(degree.has(w)&&t!=='very funny') return 'degree';
    if(replies.has(w) || /^(?:not|just|all|anything|nothing|spoiler alert)\b/.test(t)) return 'reply';
    if(noun.has(w) || /^(?:free delivery|working days|running costs|thick|room for|freshly baked|good value|densely populated|current affairs|word of|lost property|paid internship)\b/.test(t)) return 'noun';
    if((aux.has(w) && w!=='do' && w!=='have') || /^(?:won't|can't|couldn't|cannot|must|might)\b/.test(w)) return 'auxiliary';
    if(past.has(w)||w.endsWith('ed')||/^reportedly agreed/.test(t)) return 'past';
    if(third.has(w)) return 'third';
    if(w.endsWith('ing') && !/^(?:bring|ring|sing|swing|spring)$/.test(w)) return 'gerund';
    return 'verb';
  }

  function describe(row) {
    const key=clean(row.c);
    const ws=key.split(' '), [first,second]=ws, end=ws[ws.length-1];
    const zh=row.z.toLowerCase().replace(/[^\u3400-\u9fffa-z0-9]/g,'').replace(/须/g,'需');
    const pairs=[];
    for(let i=1;i<zh.length;i++) pairs.push(zh.slice(i-1,i+1));
    const form=family(key,first,second,row);
    const [,match,after]=split(row);
    const open=/^\s+[a-z0-9]/i.test(after);
    const tail= /^(?:that|if|whether|unless|how|why|when|where|which|what|until|since|because)$/.test(end)?'clause'
      :end==='to'&&open?'to' : preps.has(end)&&open?'prep' : open&&det.has(end)?'det' : 'other';
    const detail=/^(?:an?|the)$/.test(second)?'article':det.has(second)?'object':particles.has(second)?'particle':preps.has(second)?'prep':second;
    return {row,key,phrase:' '+key+' ',zh,pairs,form,first,detail,end,tail,open,len:ws.length,chars:key.length,capital:/^[A-Z]/.test(match)};
  }
  const cache=new WeakMap();
  function indexFor(rows) {
    let index=cache.get(rows);
    if(!index || index.all.length!==rows.length) {
      const all=rows.map(describe), byForm=new Map(),byId=new Map();
      for(const desc of all) {
        byId.set(desc.row.id,desc);
        if(!byForm.has(desc.form)) byForm.set(desc.form,[]);
        byForm.get(desc.form).push(desc);
      }
      index={all,byId,byForm};
      cache.set(rows,index);
    }
    return index;
  }
  function similar(a,b) {
    // Exclude aliases, longer versions of the same expression and shared
    // Chinese meaning fragments. This does not attempt semantic translation.
    if(a.row.id===b.row.id || a.phrase.includes(b.phrase)||b.phrase.includes(a.phrase)) return true;
    if(a.zh.includes(b.zh)||b.zh.includes(a.zh)) return true;
    for(const pair of a.pairs) if(b.zh.includes(pair)) return true;
    if(a.end===b.end && !preps.has(a.end) && !det.has(a.end) && a.end.length>=4) return true;
    return false;
  }
  function score(a,b) {
    return (a.row.a===b.row.a?3:0)
      + (a.row.focus===b.row.focus?1.1:0) + (a.row.g===b.row.g?1.1:0)
      + (a.tail===b.tail?3.15:0) + (a.open===b.open?1.9:0)
      + (a.detail===b.detail?1.9:0) + (a.first===b.first?1.6:0)
      + (a.capital===b.capital?0.75:0)
      - Math.abs(a.len-b.len)*1.9 - Math.abs(a.chars-b.chars)*0.09
      - Math.max(0, Math.abs(a.len-b.len)-2)*3
      + Math.random()*4.5;
  }
  function choices(row,rows) {
    const index=indexFor(rows);
    const target=index.byId.get(row.id)||describe(row);
    const selected=[target], sentence=' '+clean(row.e)+' ';
    function fill(pool,strict) {
      const rated=[];
      for(const item of pool) {
        if(row.id===item.row.id || selected.includes(item) || (strict&&sentence.includes(item.phrase)))continue;
        rated.push({item,points:score(target,item)});
      }
      rated.sort((a,b)=>b.points-a.points);
      for(const {item} of rated) {
        if(strict && selected.some(other=>similar(item,other)))continue;
        selected.push(item);
        if(selected.length===4) return;
      }
    }
    fill(index.byForm.get(target.form)||[],true);
    if(selected.length<4)fill(index.all,true);
    if(selected.length<4)fill(index.all,false);
    return shuffled(selected.map((item,i)=>i===0?row:item.row));
  }
  window.ChunkQ=Object.freeze({choices,pieces,matches,split});
})();
