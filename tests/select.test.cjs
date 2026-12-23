/* What a choice of years, modules and topics gives, on the real banks (js/maths/select.js).   node tests/select.test.cjs */
'use strict';
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..'),M=require(path.join(R,'js/maths/select.js'));
const S={y11:['m1','m2','m3','m4'],y12:['m5','m6','m7','m8']},DEF=[...S.y12,'ws'];let bad=0;const ok=(c,m)=>{if(!c){bad++;console.log('FAIL',m)}};
for(const[n,f]of[['physics','physics/bank-phys.json'],['chemistry','chem/bank-chem.json'],['biology','bio/bank-bio.json']]){
  const Q=JSON.parse(fs.readFileSync(path.join(R,f),'utf8')).questions.filter(q=>!q.inv),P=(c,o)=>Object.assign({c,t:null,s:[],l:[],n:1,v:2,y:null},o);
  const run=p=>{const T=M.tree(Q,p,1),X=M.sci(p,T,S),r=Q.filter(q=>X.fits(q,''));ok(new Set(r.map(q=>q.id)).size===r.length,n+': something twice');return r};
  const num=(r,f)=>r.filter(f).length,ws=q=>q.course==='ws',own=q=>/^m[5-8]$/.test(q.course),e11=q=>/^m[1-4]$/.test(q.course),all=x=>num(Q,x);
  const def=run(P(DEF.slice()));ok(num(def,own)===all(own),n+' default: all of Year 12');ok(num(def,e11)===all(q=>e11(q)&&q.y12),n+' default: Year 11 content in HSC papers');ok(num(def,ws)===all(q=>ws(q)&&!/^m[1-4]$/.test(q.mod||'')),n+' default: ws');
  const one=P(DEF.slice()),T=M.tree(Q,one,1);one.t=[];M.toggleModule(one,T,'m5');const r1=run(one);ok(num(r1,q=>q.course==='m5')===all(q=>q.course==='m5')&&!num(r1,e11)&&num(r1,ws)===all(q=>q.mod==='m5'),n+' one module');ok(r1.length===num(r1,q=>q.course==='m5'||ws(q)),n+' one module: nothing else');
  const no=run({...one,c:S.y12.slice()});ok(no.length===all(q=>q.course==='m5'),n+' one module, ws off');
  ok(run(P(['ws'])).length===all(ws),n+' ws alone');ok(run(P(DEF.slice(),{t:[]})).length===all(ws),n+' ws alone, from the menu');
  const y11=run(P([...S.y11,'ws']));ok(num(y11,e11)===all(e11)&&!num(y11,own)&&num(y11,ws)===all(q=>/^m[1-4]$/.test(q.mod||'')),n+' Year 11 only');
  ok(run(P([])).length===Q.length,n+' everything');ok(run(P(DEF.slice(),{y:0})).length===def.length-num(def,e11),n+' Year 11 content off');
  ok(num(run({...one,y:1}),e11)===all(q=>e11(q)&&q.y12),n+' Year 11 content asked for beside one module');
  const both=run(P([...S.y11,...S.y12,'ws']));ok(num(both,e11)===all(e11)&&num(both,own)===all(own),n+' both years');
  // saved choices from before
  const load=p=>M.sciLoad(M.load(p),Q,S);let a=load({c:['m5'],t:null,s:[]});ok(run(a).length===r1.length&&a.c.length===5,n+' saved: one module');
  a=load({c:['ws']});ok(run(a).length===all(ws),n+' saved: ws alone');a=load({c:S.y12.slice(),t:null});ok(run(a).length===def.length,n+' saved: Year 12');a=load({c:['old']});ok(run(a).length===all(q=>q.course==='old'),n+' saved: former syllabus');a=load({c:[],t:null});ok(run(a).length===Q.length,n+' saved: everything');
  const tk=[...T.keys()].find(k=>k.startsWith('m5|')&&T.get(k).size>1),sk=[...T.get(tk)][0];a=load({c:S.y12.slice(),t:[tk],s:[sk]});ok(num(run(a),q=>!ws(q))===all(q=>M.subKey(q)===sk),n+' saved: one dot point');
  // every question can be reached by its own dot point (or Other)
  const TT=M.tree(Q,P([]),1);let lost=0;for(const q of Q)if(!ws(q)&&TT.get(M.topicKey(q)).size&&!TT.get(M.topicKey(q)).has(M.subKey(q)))lost++;ok(!lost,n+': '+lost+' not under any dot point');
  let p=P(DEF.slice());M.toggleTopic(p,T,tk);ok(M.topicState(p,tk,T.get(tk))==='none',n+' toggle');M.toggleSub(p,T,sk);ok(M.topicState(p,tk,T.get(tk))==='some',n+' part');M.toggleTopic(p,T,tk);ok(p.t===null,n+' back to all');
  console.log(n,'default',def.length,'one module',r1.length,'its ws off',no.length,'ws alone',all(ws),'Year 11',y11.length,'both years',both.length,'everything',Q.length)}
/* repeats: 40 single questions one after another, how many had been seen before (old: only what is on screen is left out) */
const J=f=>JSON.parse(fs.readFileSync(path.join(R,f),'utf8')).questions,mw=(s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296})(7);
const PH=J('physics/bank-phys.json'),pk={c:[],t:null,s:[],l:[]},CASES=[['Physics Year 12',PH.filter(q=>/^m[5-8]|ws/.test(q.course)&&!q.inv)],['Physics module 5',PH.filter(q=>q.course==='m5'&&!q.inv)],['Chemistry',J('chem/bank-chem.json')],['Biology Year 12',J('bio/bank-bio.json').filter(q=>/^m[5-8]/.test(q.course))],['English',J('english/bank-eng.json')],['Quant',J('quant/bank-quant.json')],['Maths',['adv','mx1','mx2'].flatMap(c=>J('maths/bank-'+c+'.json'))],['H3',J('maths/bank-h3.json')],['Integration Bee',J('maths/bank-ib.json')],['one topic, 12 questions',PH.filter(q=>q.course==='m5').slice(0,12)],['one question',PH.slice(0,1)]];
for(const[n,Q]of CASES){const go=(nu)=>{let rep=0,near=0;const RUNS=nu?10:25;for(let r=0;r<RUNS;r++){const last=new Map();let prev=null;for(let i=0;i<40;i++){const q=(nu?M.fresh(Q,pk,1,q=>last.get(M.keyOf(q)),mw):M.mix(Q.filter(x=>x!==prev).length?Q.filter(x=>x!==prev):Q,pk,1,mw))[0];const k=M.keyOf(q);if(last.has(k)){rep++;if(i-last.get(k)<=5)near++}last.set(k,i);prev=q}}return[(rep/RUNS).toFixed(2),(near/RUNS).toFixed(2)]};
  const a=go(0),b=go(1);console.log(n.padEnd(24),String(Q.length).padStart(5),'repeats in 40: before',a[0],'(within 5: '+a[1]+')  now',b[0],'(within 5: '+b[1]+')');const u=new Set(Q.map(M.keyOf)).size;ok(+b[0]===Math.max(0,40-u),n+' repeats '+b[0]+' with '+u+' to show')}
{const Q=J('maths/bank-h3.json'),last=new Map();let t=0;for(let i=0;i<30;i++){const s=M.fresh(Q,pk,10,q=>last.get(M.keyOf(q)),mw);ok(s.length===10&&new Set(s.map(M.keyOf)).size===10,'a set of 10 with two the same');for(const q of s)last.set(M.keyOf(q),t++)}ok(last.size===new Set(Q.map(M.keyOf)).size,'every question comes up before any comes back')}
console.log(bad?bad+' failed':'all pass');process.exit(bad?1:0);
