/* RecallHSC · the Maths add-on's selection rules (pure: used by js/maths/maths.js, and by the unit tests).
   A pick is {c, t, s, l, n}:
     c  courses: [] = all, otherwise the chosen ones ('adv', 'mx1', 'mx2')
     t  topics: null = all topics; otherwise the chosen topic keys ('mx2|Complex numbers'); [] = none
     s  subtopic keys ('mx2|Complex numbers|Roots of complex numbers'): a chosen topic with some of its subtopics here
        is narrowed to those; a topic with none here is whole
     l  levels: [] = all, otherwise the chosen ones (1–6)
   Out-of-syllabus questions: with all topics they come up at half the usual chance; a topic or subtopic that's
   chosen always counts all its own questions, out of syllabus or not (so a count never promises what Generate
   can't give). */
(function(root){
'use strict';
// (kept on the question: a pass over every question makes them each time otherwise)
const topicKey=q=>q._tk||(q._tk=q.course+'|'+q.topic),subKey=q=>q._sk||(q._sk=q.course+'|'+q.topic+'|'+(q.subtopic||''));
const parentOf=sk=>sk.split('|').slice(0,2).join('|');

// "Former syllabus topics" in Maths is never part of "all topics": only ticking it brings it in
const FORMER=/\|Former syllabus topics(\||$)/;
// does q fit the pick? skip: groups to leave out ('c', 't' (topics and subtopics), 'l'), for a group's own counts
/* courses on their own: H3 and Integration Bee are never mixed with the HSC courses; with one chosen, only its
   questions count, and topics don't apply (levels do, where it has them) */
const ALONE=['h3','ib'];
const alone=pick=>pick.c.length===1&&ALONE.includes(pick.c[0])?pick.c[0]:null;
function passes(q,pick,skip,done){
  skip=skip||'';
  if(done&&done(q.dup||q.id))return false;
  // an experiment's copy under its module's Investigations: only when that dot point itself is chosen
  if(q.inv&&!skip.includes('t')&&!(pick.s||[]).includes(subKey(q)))return false;
  const a=alone(pick);
  if(a)return q.course===a&&(skip.includes('l')||!pick.l.length||pick.l.includes(q.level));
  if(ALONE.includes(q.course))return false;
  if(!skip.includes('c')&&pick.c.length&&!pick.c.includes(q.course))return false;
  if(!skip.includes('t')&&pick.t){
    const tk=topicKey(q);if(!pick.t.includes(tk))return false;
    const mine=pick.s.filter(k=>parentOf(k)===tk);if(mine.length&&!mine.includes(subKey(q)))return false;
  }
  if(!skip.includes('t')&&!pick.t&&FORMER.test(topicKey(q)))return false;
  if(!skip.includes('l')&&pick.l.length&&!pick.l.includes(q.level))return false;
  return true;
}
const weight=(q,pick)=>q.oos&&!pick.t?.5:1;
// n at random from the pool (weighted sampling without replacement); rnd for tests
function draw(pool,pick,n,rnd){
  rnd=rnd||Math.random;
  return pool.map(q=>({q,k:Math.pow(rnd(),1/weight(q,pick))})).sort((a,b)=>b.k-a.k).slice(0,n).map(x=>x.q);
}

/* ---------- a balanced set: shares of each shape (tools/maths-bank.cjs shapeOf) ---------- */
const SHARES={mc:.25,short:.35,multi:.25,long:.15};
/* how many of each shape for n: each shape gets the whole part of its share; the slots left over go at random, a
   shape's chance being its fraction (so the shares are expected counts, not promises: with n=1 a multiple-choice
   question comes up about a quarter of the time, never every time). Each is capped at what the pool has, the rest
   passed on. */
/* a set of 1-3 has multiple choice a little less often: its weight x0.75 (about 19% for one question, not 25%),
   the difference shared by short and multi-part in proportion. Sets of 4 or more use the shares as they are. */
const SMALL_MC=.75;
function weights(n){
  if(n>3)return SHARES;
  const w=Object.assign({},SHARES),cut=w.mc*(1-SMALL_MC),to=w.short+w.multi;
  w.mc-=cut;w.short+=cut*SHARES.short/to;w.multi+=cut*SHARES.multi/to;return w;
}
function slots(n,have,rnd){
  rnd=rnd||Math.random;
  const W=weights(n),keys=Object.keys(SHARES),out={};keys.forEach(k=>out[k]=0);
  let left=Math.min(n,keys.reduce((s,k)=>s+(have[k]||0),0));
  while(left>0){
    const open=keys.filter(k=>out[k]<(have[k]||0));if(!open.length)break;
    const tot=open.reduce((s,k)=>s+W[k],0),want=open.map(k=>({k,x:left*W[k]/tot}));
    let given=0;
    for(const w of want){const g=Math.min(Math.floor(w.x),(have[w.k]||0)-out[w.k]);out[w.k]+=g;given+=g;w.r=w.x-Math.floor(w.x)}
    // the slots left: drawn one at a time, each shape's chance its fraction (and at most one more each)
    let pool=want.filter(w=>w.r>1e-9&&out[w.k]<(have[w.k]||0));
    while(given<left&&pool.length){
      const tot=pool.reduce((s,w)=>s+w.r,0);let x=rnd()*tot,i=0;while(i<pool.length-1&&(x-=pool[i].r)>0)i++;
      out[pool[i].k]++;given++;pool.splice(i,1);
    }
    if(!given)break;left-=given;
  }
  return out;
}
const shapeOf=q=>SHARES[q.shape]!=null?q.shape:'multi';
// n from the pool in the shares above (random within each shape, out of syllabus at half weight), in a shuffled order
function mix(pool,pick,n,rnd){
  rnd=rnd||Math.random;if(pick.nat)return draw(pool,pick,n,rnd); // as the papers have them, with no fixed share for multiple choice
  const by={};for(const q of pool)(by[shapeOf(q)]=by[shapeOf(q)]||[]).push(q);
  const have={};for(const k in by)have[k]=by[k].length;
  const s=slots(n,have,rnd),out=[];
  for(const k in s)if(s[k])out.push(...draw(by[k],pick,s[k],rnd));
  for(let i=out.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[out[i],out[j]]=[out[j],out[i]]}
  return out;
}

/* ---------- no repeats: n from the pool, counting what has been shown before ----------
   seen(q) says when q, or a copy of it (q.g), was last shown: undefined if never, else a number that grows with time. New ones first,
   in the usual shares (a shape with nothing new gives its place to the others); once everything has been shown, the longest ago.
   A set never holds two copies of one question while there is anything else */
const keyOf=q=>q.g||q.dup||q.id;
function fresh(pool,pick,n,seen,rnd){
  rnd=rnd||Math.random;const by=new Map(),old=[];
  for(const q of pool){const k=keyOf(q),l=by.get(k);l?l.push(q):by.set(k,[q])}
  const nu=[];for(const l of by.values()){const q=l.length>1?l[Math.floor(rnd()*l.length)]:l[0],t=seen(q);t==null?nu.push(q):old.push([t,q])}
  const out=mix(nu,pick,n,rnd);if(out.length<n)out.push(...old.sort((a,b)=>a[0]-b[0]).slice(0,n-out.length).map(x=>x[1]));
  if(out.length<n){const had=new Set(out);for(const q of pool){if(out.length>=n)break;if(!had.has(q))out.push(q)}} // a tiny selection: copies too
  return out}

/* ---------- the sciences: years, modules, and two groups with rules of their own ----------
   S is {y11:[modules],y12:[modules]}. A pick's courses (c) are whole years there, and a module chosen by itself is its topics (t).
     Working Scientifically (course 'ws', on when c has it): a question that belongs to a module comes with that module, whole (an
     investigation also with its topic); a general one with all of Year 12; every one of them when no module is chosen
     Year 11 content in HSC papers (y12 on the question): with all of Year 12, unless pick.y says otherwise (1 on, 0 off). When Year 11
     is chosen too they are there already, under their own modules, so nothing comes twice */
function sci(pick,T,S){
  const on=c=>!pick.c.length||pick.c.includes(c),has=new Map(),part=new Set(pick.s.map(parentOf)),inT=pick.t&&new Set(pick.t),inS=new Set(pick.s);for(const k of T.keys()){const m=k.split('|')[0];has.set(m,(has.get(m)||[]).concat(k))}
  const full=k=>!pick.t||pick.t.includes(k)&&!part.has(k),whole=m=>on(m)&&(has.get(m)||[]).length>0&&has.get(m).every(full);
  const some=[...S.y11,...S.y12].some(m=>on(m)&&(has.get(m)||[]).some(k=>!pick.t||pick.t.includes(k))),all12=S.y12.every(whole),W={};for(const m of S.y11.concat(S.y12))W[m]=whole(m);
  const X={on,has,all12,whole:m=>!!W[m],alone:!some,y12on:S.y12.some(on),y:pick.y!=null?!!pick.y:all12,
    ws:q=>!some||(q.mod?W[q.mod]||q.topic==='Investigations'&&on(q.mod)&&T.has(q.mod+'|'+q.subtopic)&&full(q.mod+'|'+q.subtopic):all12),
    // skip 't': the years only, whatever topics are ticked (a topic's own count)
    fits(q,skip){if(q.course==='ws')return on('ws')&&!skip&&X.ws(q);if(!on(q.course))return !!q.y12&&!skip&&X.y12on&&X.y;
      if(skip||!pick.t)return true;const k=topicKey(q);return inT.has(k)&&(!part.has(k)||inS.has(subKey(q)))}};
  return X}
// a saved pick from before the menu held the modules: part of a year becomes that year with those modules' topics; Working Scientifically comes on
function sciLoad(pick,Q,S){
  if(pick.v===2)return pick;const c=pick.c,mods=c.filter(x=>/^m/.test(x));pick.v=2;pick.y=null;pick.s=pick.s.filter(k=>!/\|Investigations$/.test(k));
  if(!c.length)return pick;const had=pick.t,t=(had||[...tree(Q,{c},1).keys()]).filter(k=>!/^ws\|/.test(k));let grew=false;
  for(const y of[S.y11,S.y12]){const n=y.filter(m=>c.includes(m)).length;if(n&&n<y.length){grew=true;for(const m of y)if(!c.includes(m))c.push(m)}}
  if(mods.length&&!c.includes('ws'))c.push('ws');pick.t=had&&(t.length||mods.length)||grew?t:null;return tidy(pick,tree(Q,pick,1))}
// a whole module ticked or unticked
function toggleModule(pick,T,m){
  const ks=[...T.keys()].filter(k=>k.startsWith(m+'|')),all=ks.every(k=>topicState(pick,k,T.get(k))==='all');
  pick.t=explicit(pick,T).filter(k=>!ks.includes(k));pick.s=pick.s.filter(k=>!ks.includes(parentOf(k)));if(!all)pick.t.push(...ks);return tidy(pick,T)}

/* ---------- the topic tree ---------- */
// every topic key (in the chosen courses) -> its subtopic keys
// sc: the sciences, where Working Scientifically has a line of its own, and what has no dot point is listed as Other
function tree(Q,pick,sc){
  const m=new Map(),bare=new Set();
  for(const q of Q){if(pick.c.length&&!pick.c.includes(q.course))continue;if(!alone(pick)&&ALONE.includes(q.course)||sc&&q.course==='ws')continue;const tk=topicKey(q);if(!m.has(tk))m.set(tk,new Set());if(q.subtopic)m.get(tk).add(subKey(q));else if(sc)bare.add(tk)}
  for(const k of bare)if(m.get(k).size)m.get(k).add(k+'|');
  return m;
}
// 'all' | 'some' | 'none' for a topic; true/false for a subtopic
function topicState(pick,tk,subs){
  if(!pick.t)return FORMER.test(tk)?'none':'all';
  if(!pick.t.includes(tk))return'none';
  const mine=pick.s.filter(k=>parentOf(k)===tk);
  return mine.length&&subs&&mine.length<subs.size?'some':'all';
}
function subOn(pick,sk){const tk=parentOf(sk);if(/\|Investigations$/.test(sk))return (pick.s||[]).includes(sk); // off until chosen
  if(!pick.t)return!FORMER.test(tk);if(!pick.t.includes(tk))return false;const mine=pick.s.filter(k=>parentOf(k)===tk);return !mine.length||mine.includes(sk)}
// all topics chosen one by one is "all topics" again
function tidy(pick,T){
  if(pick.t&&T.size&&pick.t.length&&!pick.t.some(k=>FORMER.test(k))&&[...T.keys()].every(k=>FORMER.test(k)||pick.t.includes(k)&&!pick.s.some(s=>parentOf(s)===k)))pick.t=null;
  if(!pick.t)pick.s=[];
  return pick;
}
const explicit=(pick,T)=>pick.t?pick.t.slice():[...T.keys()].filter(k=>!FORMER.test(k));
// a topic's checkbox: from all (or some) to none; from none to all
function toggleTopic(pick,T,tk){
  const st=topicState(pick,tk,T.get(tk));
  pick.t=explicit(pick,T);pick.s=pick.s.filter(k=>parentOf(k)!==tk);
  if(st==='all')pick.t=pick.t.filter(k=>k!==tk);else if(!pick.t.includes(tk))pick.t.push(tk);
  return tidy(pick,T);
}
function toggleSub(pick,T,sk){
  const tk=parentOf(sk),subs=[...(T.get(tk)||[])];
  let on=subs.filter(k=>subOn(pick,k));
  on=on.includes(sk)?on.filter(k=>k!==sk):on.concat(sk);
  pick.t=explicit(pick,T);pick.s=pick.s.filter(k=>parentOf(k)!==tk);
  if(!on.length)pick.t=pick.t.filter(k=>k!==tk);
  else{if(!pick.t.includes(tk))pick.t.push(tk);if(on.length<subs.length)pick.s.push(...on)}
  return tidy(pick,T);
}
// a course chosen or dropped: topics outside the chosen courses go
function setCourses(pick,c){
  const was=alone(pick);
  pick.c=c;
  // into or out of a course on its own: the other filters start again
  if(alone(pick)||was){if(alone(pick)!==was){pick.t=null;pick.s=[];pick.l=[]}return pick}
  if(pick.t&&c.length){pick.t=pick.t.filter(k=>c.includes(k.split('|')[0]));pick.s=pick.s.filter(k=>pick.t.includes(parentOf(k)));if(!pick.t.length)pick.t=null}
  return pick;
}
// the Topics button: "All topics", one topic's name, or "4 topics, 2 partly"
function topicSummary(pick,T){
  if(!pick.t)return'All topics';
  if(!pick.t.length)return'No topics';
  const some=pick.t.filter(k=>topicState(pick,k,T.get(k))==='some').length;
  if(pick.t.length===1)return pick.t[0].split('|')[1]+(some?' (part)':'');
  return pick.t.length+' topics'+(some?`, ${some} partly`:'');
}
// a saved pick from an older version: topics [] meant all
function load(p){
  const ok=p&&typeof p==='object';
  const arr=(v,f)=>Array.isArray(v)?v.filter(f):[];
  const t=ok&&Array.isArray(p.t)?p.t.filter(x=>typeof x==='string'):null;
  let c=arr(ok&&p.c,x=>typeof x==='string');const a=c.find(x=>ALONE.includes(x));if(a)c=[a];
  return{c,t,s:t?arr(p.s,x=>typeof x==='string'):[],l:arr(ok&&p.l,x=>Number.isInteger(x)),v:ok&&p.v===2?2:0,y:ok&&(p.y===0||p.y===1)?p.y:null,n:ok&&Number.isInteger(p.n)&&p.n>0&&p.n<=50?p.n:1,...(ok&&p.none?{none:1}:{})} // the last count chosen; 1 the first time;
}
const api={fresh,keyOf,sci,sciLoad,toggleModule,tidy,explicit,ALONE,alone,topicKey,subKey,parentOf,passes,weight,draw,mix,slots,SHARES,tree,topicState,subOn,toggleTopic,toggleSub,setCourses,topicSummary,load};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MathsSelect=api;
})(typeof self!=='undefined'?self:this);
