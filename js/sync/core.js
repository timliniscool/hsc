/* HSC Question Bank · sync, the rules only (no page, no network, no clock: tests/sync.test.cjs runs it in Node).
   Everything kept is an entry with the time it last changed, and the newer entry wins, one by one: two devices never overwrite
   each other's work, and syncing twice changes nothing.
     marks  {question id: [state, time]}          as the site already keeps them
     notes  {storage key: [text or null, time]}   typed answers, blanks, highlights, terms known; null = cleared. A lesson marked
                                                  done is an entry of its own ("done#mu12")
     aural  {hist: [scores], lib: {excerpt: progress}, cleared: time}
   The site saves notes without a time, so a shadow ({key: [hash, time]}) remembers what each held at the last sync: a note that
   differs from its shadow has changed since. */
(function(root){
'use strict';
const NOTE=/^hscqb\.(fill|got|hl|terms|typed)\.[\w.-]{1,80}$/,DONE='hscqb.lessondone',HIST='essayRecall2.aural.hist',LIB='essayRecall2.aural.lib',MARKS='hscqb.marks';
const synced=k=>NOTE.test(k)||k===DONE||k===HIST||k===LIB||k===MARKS;
const hash=s=>{let a=2166136261,b=5381;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b,33)^c}return(a>>>0).toString(36)+(b>>>0).toString(36)};
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},J=s=>{try{return JSON.parse(s)}catch(_){return null}},num=v=>Number.isFinite(v)?v:0;
/* what this device holds, from its storage ({key: text}) and its shadow. first: it has never synced with this account, so nothing
   here has a known time: such notes get time 1, and fill gaps in the account without replacing what is there */
function collect(all,shadow,now,first){
  shadow=obj(shadow);const sh={},notes={},put=(k,v)=>{const h=v==null?'':hash(v),o=shadow[k],t=o?(o[0]===h?o[1]:now):first?1:now;notes[k]=[v,t];sh[k]=[h,t]};
  for(const k in all)if(NOTE.test(k))put(k,all[k]);
  for(const id of [].concat(J(all[DONE])||[]))if(/^[\w-]{1,20}$/.test(id))put('done#'+id,'1');
  for(const k in shadow)if(!(k in sh)&&k!=='@hist')put(k,null); // held before, gone now: cleared
  const marks={};for(const[id,v]of Object.entries(obj(J(all[MARKS]))))if(Array.isArray(v))marks[id]=[v[0]|0,num(+v[1])];
  const hist=(J(all[HIST])||[]).filter(e=>e&&num(e.at)),o=shadow['@hist']||['0',0],cleared=!hist.length&&o[0]!=='0'?now:o[1];sh['@hist']=[String(hist.length),cleared];
  return{marks,notes,aural:{hist,lib:obj(J(all[LIB])),cleared},shadow:sh,first:!!first};
}
const newer=(a,b)=>b[1]>a[1]||b[1]===a[1]&&String(b[0])>String(a[0]);
// entry by entry; tells which side needs the result
function entries(L,R,clash){
  const out={};let up=false,down=false;R=obj(R);
  for(const k of new Set([...Object.keys(L),...Object.keys(R)])){const l=L[k],r=Array.isArray(R[k])?R[k]:null;
    if(!r){out[k]=l;up=true;continue}if(!l){out[k]=r;down=true;continue}
    if(l[0]===r[0]){out[k]=l[1]>=r[1]?l:r;if(l[1]>r[1]&&l[1]!==1)up=true;continue}
    const c=clash&&clash(k,l,r);if(c){out[k]=c;up=down=true;continue}
    if(newer(l,r)){out[k]=r;down=true}else{out[k]=l;up=true}}
  return{out,up,down};
}
function aural(L,R){
  R=obj(R);const cleared=Math.max(num(L.cleared),num(R.cleared)),m=new Map();for(const e of[...(Array.isArray(R.hist)?R.hist:[]),...L.hist])if(e&&num(e.at)>cleared)m.set(e.at+'|'+e.m,e);
  const hist=[...m.values()].sort((a,b)=>a.at-b.at).slice(-400),lib={},rl=obj(R.lib);
  for(const k of new Set([...Object.keys(L.lib),...Object.keys(rl)])){const a=L.lib[k],b=rl[k];if(!a||!b){lib[k]=a||b;continue}const n=num(b.last)>num(a.last)?b:a;lib[k]=Object.assign({},n,{best:Math.max(a.best|0,b.best|0),att:Math.max(a.att|0,b.att|0)})}
  const s=x=>{const o={};for(const k of Object.keys(obj(x)).sort())o[k]=JSON.stringify(Object.entries(obj(x[k])).sort());return JSON.stringify(o)},H=h=>JSON.stringify((Array.isArray(h)?h:[]).map(e=>e.at+'|'+e.m).sort());
  return{out:{hist,lib,cleared},up:H(hist)!==H(R.hist)||s(lib)!==s(rl)||cleared!==num(R.cleared),down:H(hist)!==H(L.hist)||s(lib)!==s(L.lib)};
}
// a typed answer written on both sides before they ever synced: both are kept
const both=(k,l,r)=>/^hscqb\.typed\./.test(k)&&l[1]===1&&l[0]&&r[0]?[r[0]+'\n\n— Also written on another device —\n\n'+l[0],r[1]+1]:null;
function merge(local,remote){remote=obj(remote);return{marks:entries(local.marks,remote.marks),notes:entries(local.notes,remote.notes,local.first&&both),aural:aural(local.aural,remote.aural)}}
// the storage writes that bring this device up to date ({key: text or null}), and its new shadow
function writes(all,m,shadow){
  const w={},sh=Object.assign({},shadow);
  if(m.marks.down)w[MARKS]=JSON.stringify(m.marks.out);
  const done=[];for(const[k,v]of Object.entries(m.notes.out)){sh[k]=[v[0]==null?'':hash(v[0]),v[1]];if(k.startsWith('done#')){if(v[0]!=null)done.push(k.slice(5));continue}if(!NOTE.test(k))continue;if((all[k]==null?null:all[k])!==v[0])w[k]=v[0]}
  const was=[].concat(J(all[DONE])||[]);if(JSON.stringify(was.slice().sort())!==JSON.stringify(done.slice().sort()))w[DONE]=JSON.stringify(done);
  if(m.aural.down){w[HIST]=JSON.stringify(m.aural.out.hist);w[LIB]=JSON.stringify(m.aural.out.lib)}sh['@hist']=[String(m.aural.out.hist.length),m.aural.out.cleared];
  return{w,shadow:sh};
}
const api={synced,collect,merge,writes,MARKS};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.QBSyncCore=api;
})(typeof self!=='undefined'?self:this);
