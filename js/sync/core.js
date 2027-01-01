/* HSC Question Bank · sync, the rules only (no page, no network, no clock: tests/sync.test.cjs runs it in Node).
   Everything kept is an entry of its own, merged one by one against what this device last synced (the shadow). Changed on one side:
   that side's version, whatever either clock says. Changed on both sides, a conflict:
     ticks and flags          each is taken from the side that changed it
     highlights, terms known  what either side added is kept, what either side removed goes
     typed answers            both kept: the paragraphs they share once, then each side's own under a line that says so
     cleared here, edited there  the edited one
     Maths sets               each is an entry of its own; one edited on both sides is merged part by part (name, courses, topics, levels,
                              sources), topic by topic. Deleted is '-', never null: a page from before sets sends null for one it was
                              sent, which means nothing
     the subjects chosen      the account's, always: this device's go up only if they were changed here since it last synced, and the
                              account's weren't. So a device with more subjects never adds them to the others
     practice settings        "set#padq" and so on, the later one. '' is the usual choice; null, from a page before these, means nothing
     anything else (a filled blank, a lesson marked done)  the later one
   Syncing twice changes nothing.
     marks  {question id: [state, time]}          as the site already keeps them
     notes  {storage key: [text or null, time]}   typed answers, blanks, highlights, terms known; null = cleared. A lesson marked
                                                  done is an entry of its own ("done#mu12")
     aural  {hist: [scores], lib: {excerpt: progress}, cleared: time}
   The subjects are a note too, "hscqb.subjects", but in the shadow they are "@subjects": pages from before this keep every note
   they are sent in theirs, and would then take it for one that was cleared.
   The shadow is {note: [hash, time, text (lists only)], "hscqb.marks": {question: state}, "@hist": [how many, time cleared]}. */
(function(root){
'use strict';
const NOTE=/^hscqb\.(fill|got|hl|terms|typed)\.[\w.-]{1,80}$/,DONE='hscqb.lessondone',HIST='essayRecall2.aural.hist',LIB='essayRecall2.aural.lib',MARKS='hscqb.marks',SUB='hscqb.subjects',SUBS='@subjects',MSET=/^hscqb\.mset\.[\w-]{1,40}$/,ours=k=>NOTE.test(k)||MSET.test(k);
// the choices in Settings, Practice: {storage key: entry}. How a screen looks (theme, text size, motion) stays with the device
const SETS={'essayRecall2.mathsSrc':'set#src','hscqb.padq':'set#padq','essayRecall2.padOwn':'set#padown','essayRecall2.padWide':'set#padwide','hscqb.nextq':'set#nextq','hscqb.nokeys':'set#nokeys'},SETK=Object.fromEntries(Object.entries(SETS).map(([k,v])=>[v,k])),SET=/^set#/;
const synced=k=>ours(k)||k in SETS||k===DONE||k===HIST||k===LIB||k===MARKS||k===SUB;
const hash=s=>{let a=2166136261,b=5381;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b,33)^c}return(a>>>0).toString(36)+(b>>>0).toString(36)};
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},J=s=>{try{return JSON.parse(s)}catch(_){return null}},num=v=>Number.isFinite(v)?v:0;
/* what this device holds, from its storage ({key: text}) and its shadow. first: it has never synced with this account, so nothing
   here has a known time: such notes get time 1, and fill gaps in the account without replacing what is there */
function collect(all,shadow,now,first){
  shadow=obj(shadow);const sh={},notes={},put=(k,v)=>{const h=v==null?'':hash(v),o=shadow[k],t=o?(o[0]===h?o[1]:now):first?1:now;notes[k]=[v,t];sh[k]=shade(k,v,t)};
  for(const k in all)if(ours(k))put(k,all[k]);
  for(const id of [].concat(J(all[DONE])||[]))if(/^[\w-]{1,20}$/.test(id))put('done#'+id,'1');
  for(const k in SETS)if(all[k]!=null||shadow[SETS[k]])put(SETS[k],all[k]??'');
  // none chosen yet ('later') is not a choice: the account's come here
  const pick=J(all[SUB]);if(Array.isArray(pick)&&pick.length){const h=hash(all[SUB]),o=shadow[SUBS],t=o?(o[0]===h?o[1]:now):1;notes[SUB]=[all[SUB],t];sh[SUBS]=[h,t]}
  for(const k in shadow)if(!(k in sh)&&!MSET.test(k)&&k!=='@hist'&&k!==MARKS&&k!==SUB&&k!==SUBS)put(k,null); // held before, gone now: cleared
  const marks={};for(const[id,v]of Object.entries(obj(J(all[MARKS]))))if(Array.isArray(v))marks[id]=[v[0]&3,num(+v[1])];
  sh[MARKS]={};for(const id in marks)sh[MARKS][id]=marks[id][0];
  const hist=(J(all[HIST])||[]).filter(e=>e&&num(e.at)),o=shadow['@hist']||['0',0],cleared=!hist.length&&o[0]!=='0'?now:o[1];sh['@hist']=[String(hist.length),cleared];
  return{marks,notes,aural:{hist,lib:obj(J(all[LIB])),cleared},shadow:sh,base:shadow,first:!!first};
}
const LIST=/^hscqb\.(hl|terms)\./,TYPED=/^hscqb\.typed\./,shade=(k,v,t)=>LIST.test(k)||MSET.test(k)?[v==null?'':hash(v),t,v]:[v==null?'':hash(v),t];
const newer=(a,b)=>b[1]>a[1]||b[1]===a[1]&&String(b[0])>String(a[0]);
// entry by entry; rule settles the ones that differ. up: the account needs the result, down: this device does
function entries(L,R,rule){
  const out={};let up=false,down=false;R=obj(R);
  for(const k of new Set([...Object.keys(L),...Object.keys(R)])){const l=L[k],r=Array.isArray(R[k])?R[k]:null;
    if(!r){if(l){out[k]=l;up=true}continue}if(!l){out[k]=r;down=true;continue}
    if(l[0]===r[0]){out[k]=l[1]>=r[1]?l:r;if(l[1]>r[1]&&l[1]!==1)up=true;continue}
    const c=out[k]=rule(k,l,r);if(c[0]!==r[0]||c[1]!==r[1])up=true;if(c[0]!==l[0])down=true}
  return{out,up,down};
}
const over=(v,l,r)=>v===r[0]?r:[v,Math.max(v===l[0]?l[1]:l[1]+1,r[1]+1)],later=(l,r)=>newer(l,r)?r:l;
// the two bits of a mark (1 ticked, 2 flagged) are settled separately
const markRule=(base,first)=>(id,l,r)=>{const a=l[0],b=r[0]&3;if(!base)return first&&a&&b?over(a|b,l,r):later(l,r);const o=base[id]|0;return over(o^((a^o)|(b^o)),l,r)};
const inside=(a,b)=>{let i=0;for(const x of b)if(i<a.length&&a[i]===x)i++;return i===a.length}; // a's paragraphs, in order, among b's
const SPLIT='— Also written on another device —';
function joined(l,r){
  const a=l.split('\n'),b=r.split('\n');if(inside(a.filter(x=>x.trim()),b))return r;if(inside(b.filter(x=>x.trim()),a))return l;
  let i=0,j=0;while(i<a.length&&i<b.length&&a[i]===b[i])i++;while(j<a.length-i&&j<b.length-i&&a[a.length-1-j]===b[b.length-1-j])j++;
  return[...b.slice(0,b.length-j),'',SPLIT,'',...a.slice(i,a.length-j),...(j?['',...a.slice(a.length-j)]:[])].join('\n');
}
function lists(l,r,o){
  const A=J(l),B=J(r),O=J(o);if(!Array.isArray(A)||!Array.isArray(B))return null;const s=x=>JSON.stringify(x),a=new Set(A.map(s)),b=new Set(B.map(s)),was=new Set((Array.isArray(O)?O:[]).map(s));
  const z=[...B.filter(x=>a.has(s(x))||!was.has(s(x))),...A.filter(x=>!b.has(s(x))&&!was.has(s(x)))];return z.length?s(z):null;
}
/* one set edited on both sides since they last met (o: as it was then). A part only one side changed is that side's. Changed on both:
   topics, courses, levels and sources keep what either added and lose what either took off; where "all" ([] or null) is involved, or
   for the name, the later side's. A topic is none, whole, or some of its subtopics, and is settled by itself */
function sets(l,r,o,mine){
  const A=J(l),B=J(r),O=J(o);if(!A||!B||!O)return mine?l:r;
  const s=JSON.stringify,ar=v=>Array.isArray(v)?v:[],win=mine?A:B,pick=(a,b,z,f)=>s(a)===s(z)?b:s(b)===s(z)||s(a)===s(b)?a:f();
  const list=k=>{const a=ar(A[k]),b=ar(B[k]),z=ar(O[k]);return pick(a,b,z,()=>{if(!a.length||!b.length||!z.length)return ar(win[k]);const v=[...b.filter(x=>a.includes(x)||!z.includes(x)),...a.filter(x=>!b.includes(x)&&!z.includes(x))];return v.length?v:ar(win[k])})};
  const top=x=>x.split('|').slice(0,2).join('|'),sel=X=>[X.none?1:0,X.t,ar(X.s)],[none,t,sub]=pick(sel(A),sel(B),sel(O),()=>{
    if(![A,B,O].every(X=>Array.isArray(X.t)))return sel(win);
    const st=(X,k)=>X.t.includes(k)?ar(X.s).filter(x=>top(x)===k).sort():null,T=[],S=[];
    for(const k of new Set([...B.t,...A.t])){const a=st(A,k),b=st(B,k),v=pick(a,b,st(O,k),()=>!a||!b?a||b:!a.length||!b.length?[]:[...new Set([...b,...a])].sort());if(v){T.push(k);S.push(...v)}}
    return[T.length||!A.none&&!B.none?0:1,T,S]});
  let c=list('c');if(c.length&&t)for(const k of t){const x=k.split('|')[0];if(!c.includes(x))c=c.concat(x)}
  return s({n:pick(A.n,B.n,O.n,()=>win.n),c,t,s:sub,l:list('l'),...(none?{none:1}:{}),src:list('src')});
}
const noteRule=(base,kept)=>(k,l,r)=>{
  const o=base[k===SUB?SUBS:k],h=v=>v==null?'':hash(v);
  if(k===SUB)return r[0]==null||o&&h(r[0])===o[0]?over(l[0],l,r):r;
  if((MSET.test(k)||SET.test(k))&&r[0]==null)return over(l[0],l,r);
  if(o){if(h(r[0])===o[0]||r[1]<o[1])return over(l[0],l,r);if(h(l[0])===o[0])return r}
  if(MSET.test(k))return l[0]==='-'?r:r[0]==='-'?over(l[0],l,r):over(sets(l[0],r[0],o&&o[2],newer(l,r)),l,r);
  if(LIST.test(k)){if(l[0]!=null&&r[0]!=null){const v=lists(l[0],r[0],o&&o[2]);return over(v,l,r)}}
  if(LIST.test(k)||NOTE.test(k)&&!/^hscqb\.got\./.test(k)){if(l[0]==null)return r;if(r[0]==null)return over(l[0],l,r)}
  if(TYPED.test(k)){const v=joined(l[0],r[0]);if(v!==l[0]&&v!==r[0])kept.push(k);return over(v,l,r)}
  return later(l,r);
};
function aural(L,R){
  R=obj(R);const cleared=Math.max(num(L.cleared),num(R.cleared)),m=new Map();for(const e of[...(Array.isArray(R.hist)?R.hist:[]),...L.hist])if(e&&num(e.at)>cleared)m.set(e.at+'|'+e.m,e);
  const hist=[...m.values()].sort((a,b)=>a.at-b.at).slice(-400),lib={},rl=obj(R.lib);
  for(const k of new Set([...Object.keys(L.lib),...Object.keys(rl)])){const a=L.lib[k],b=rl[k];if(!a||!b){lib[k]=a||b;continue}const n=num(b.last)>num(a.last)?b:a;lib[k]=Object.assign({},n,{best:Math.max(a.best|0,b.best|0),att:Math.max(a.att|0,b.att|0)})}
  const s=x=>{const o={};for(const k of Object.keys(obj(x)).sort())o[k]=JSON.stringify(Object.entries(obj(x[k])).sort());return JSON.stringify(o)},H=h=>JSON.stringify((Array.isArray(h)?h:[]).map(e=>e.at+'|'+e.m).sort());
  return{out:{hist,lib,cleared},up:H(hist)!==H(R.hist)||s(lib)!==s(rl)||cleared!==num(R.cleared),down:H(hist)!==H(L.hist)||s(lib)!==s(L.lib)};
}
// kept: the typed answers that now hold two versions
function merge(local,remote){remote=obj(remote);const b=obj(local.base),kept=[];return{marks:entries(local.marks,remote.marks,markRule(b[MARKS],local.first)),notes:entries(local.notes,remote.notes,noteRule(b,kept)),aural:aural(local.aural,remote.aural),kept}}
// the storage writes that bring this device up to date ({key: text or null}), and its new shadow
function writes(all,m,shadow){
  const w={},sh=Object.assign({},shadow);
  if(m.marks.down)w[MARKS]=JSON.stringify(m.marks.out);
  sh[MARKS]={};for(const id in m.marks.out)sh[MARKS][id]=m.marks.out[id][0]&3;
  const done=[];for(const[k,v]of Object.entries(m.notes.out)){if(k===SUB){delete sh[SUB];if(v[0]!=null){sh[SUBS]=[hash(v[0]),v[1]];if(all[k]!==v[0])w[k]=v[0]}continue}if((MSET.test(k)||SET.test(k))&&v[0]==null){delete sh[k];continue}sh[k]=shade(k,v[0],v[1]);if(k.startsWith('done#')){if(v[0]!=null)done.push(k.slice(5));continue}if(SETK[k]){if((all[SETK[k]]??'')!==v[0])w[SETK[k]]=v[0]||null;continue}if(!ours(k))continue;if((all[k]==null?null:all[k])!==v[0])w[k]=v[0]}
  const was=[].concat(J(all[DONE])||[]);if(JSON.stringify(was.slice().sort())!==JSON.stringify(done.slice().sort()))w[DONE]=JSON.stringify(done);
  if(m.aural.down){w[HIST]=JSON.stringify(m.aural.out.hist);w[LIB]=JSON.stringify(m.aural.out.lib)}sh['@hist']=[String(m.aural.out.hist.length),m.aural.out.cleared];
  return{w,shadow:sh};
}
/* something was saved here while the account was being written: what was read (then) stays the base for that key, so the next sync
   merges it like any other change */
function skip(k,shadow,then){for(const x of k===DONE?Object.keys(Object.assign({},shadow,then)).filter(x=>x.startsWith('done#')):[k===HIST||k===LIB?'@hist':k===SUB?SUBS:SETS[k]||k])if(then[x])shadow[x]=then[x];else delete shadow[x]}
// everything kept, as one short code: the same only when nothing at all differs
const digest=all=>{const k=Object.keys(all).filter(x=>all[x]!=null).sort();return k.length+'.'+hash(JSON.stringify(k.map(x=>[x,all[x]])))};
const api={synced,digest,collect,merge,writes,skip,MARKS,SUB,SUBS};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.QBSyncCore=api;
})(typeof self!=='undefined'?self:this);
