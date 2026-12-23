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
console.log(bad?bad+' failed':'all pass');process.exit(bad?1:0);
