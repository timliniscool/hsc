/* Run after any bank is built (tools/physics-bank.cjs, sci-bank.cjs, english-bank.py, quant-bank.cjs, or RecallHSC's maths-bank):
   adds what the site needs to know about questions taken together. It changes no wording, no ids and removes nothing.
     y12  1 on a Year 11 question (modules 1 to 4) that belongs in Year 12 practice too: from a Year 12 paper or task since 2019,
          when the present syllabus was first examined, or older and on something Year 12 takes as known
     mod  the module a Working Scientifically question belongs to (none: it is about method in general)
     g    the same on every copy of one question, so that showing one counts as showing them all
   The choices that needed reading are in tools/bank-tags.json.   node tools/bank-tags.cjs [--report] */
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{spawnSync}=require('child_process');
const R=path.join(__dirname,'..'),T=JSON.parse(fs.readFileSync(path.join(__dirname,'bank-tags.json'),'utf8')),rep=process.argv.includes('--report');
const SETS=[['physics/bank-phys.json'],['chem/bank-chem.json'],['bio/bank-bio.json'],['english/bank-eng.json'],['quant/bank-quant.json'],['maths/bank-adv.json','maths/bank-mx1.json','maths/bank-mx2.json'],['maths/bank-h3.json'],['maths/bank-ib.json']];
const year=q=>+(/\b(19|20)\d\d/.exec((q.ref||'')+' '+(q.source||''))||[0])[0],own=q=>q.body.replace(/<details[\s\S]*?<\/details>/g,'');
const plain=h=>h.replace(/<img[^>]*>/g,' ').replace(/<[^>]+>/g,' ').replace(/&(nbsp|amp|lt|gt|quot);/g,' ').replace(/\\(mathrm|text|displaystyle|left|right|dfrac|tfrac|,|;|!|quad|qquad)\b|\\[,;! ]/g,m=>/frac/.test(m)?'\\frac':'').toLowerCase();

/* ---------- years and Working Scientifically (the sciences) ---------- */
function years(Q,t){
  const n={y12:0,mod:0,moved:0},at=(o,q)=>Object.keys(o).find(k=>q.id.startsWith(k));
  for(const q of Q){delete q.y12;delete q.mod;
    const mv=at(t.move||{},q);if(mv){const[c,top]=t.move[mv];if(q.course!==c||q.topic!==top){q.course=c;q.topic=top;q.subtopic=null}n.moved++}
    if(/^m[1-4]$/.test(q.course)){
      const y=year(q),paper=q.source+' '+q.ref,first=/year 11|yearly|prelim/i.test(paper);
      const now=!first&&(!y||y>=2019||/2018 Task 1/.test(paper)&&q.source==='James Ruse'); // Task 1 for the first new HSC was sat late in 2018
      const known=!first&&!now&&((t.known.all||[]).includes(q.course)||t.known.ids.some(k=>q.id.startsWith(k))||(t.known.words||[]).some(([c,re])=>c===q.course&&new RegExp(re,'i').test(plain(q.body))));
      if(now||known){q.y12=1;n.y12++}}
    if(q.course==='ws'){let m=null;for(const[k,v]of Object.entries(t.ws||{}))if((q.topic+'|'+(q.subtopic||'')).startsWith(k)||q.id.startsWith(k))m=v;if(m){q.mod=m;n.mod++}}}
  return n}

/* ---------- copies ---------- */
const hashes=new Map(),sha=f=>{if(!hashes.has(f)){let h='gone:'+f;try{const b=fs.readFileSync(path.join(R,f));h=/\.svg$/.test(f)?crypto.createHash('sha1').update(b.toString().replace(/\b(id|href|clip-path|xlink:href)="[^"]*"/g,'').replace(/\s+/g,' ')).digest('hex'):crypto.createHash('sha1').update(b).digest('hex')}catch(_){}hashes.set(f,h)}return hashes.get(f)};
const looks=new Map(); // photographs and scans: how they look, 256 bits
function look(files){const need=[...new Set(files)].filter(f=>!/\.svg$/.test(f)&&!looks.has(f));if(!need.length)return;
  const py=`import sys,json\nfrom PIL import Image\nout={}\nfor f in json.load(sys.stdin):\n  try:\n    i=Image.open(f).convert('RGBA');b=Image.new('RGBA',i.size,'white');b.alpha_composite(i);i=b.convert('L').resize((17,16),Image.LANCZOS);p=list(i.getdata());out[f]=''.join('1' if p[r*17+c]>p[r*17+c+1]+2 else '0' for r in range(16) for c in range(16))\n  except Exception: pass\nprint(json.dumps(out))`;
  const r=spawnSync('python',['-c',py],{cwd:R,input:JSON.stringify(need),maxBuffer:1e9,encoding:'utf8'});if(r.status)throw new Error(r.stderr);for(const[f,h]of Object.entries(JSON.parse(r.stdout)))looks.set(f,h)}
const samePic=(a,b)=>{if(sha(a)===sha(b))return true;const x=looks.get(a),y=looks.get(b);if(!x||!y)return false;let d=0;for(let i=0;i<256;i++)if(x[i]!==y[i])d++;return d<=20};
const samePics=(a,b)=>{if(a.length!==b.length)return false;const left=b.slice();return a.every(f=>{const k=left.findIndex(g=>samePic(f,g));if(k<0)return false;left.splice(k,1);return true})};
function copies(Q,maths){
  const D=Q.map(q=>{const h=own(q),t=plain(h);return{q,x:t.replace(/[^a-z0-9\\{}+\-=^_*/().<>|]/g,''),w:t.match(/[a-z0-9\\^_+=.-]+/g)||[],num:(t.match(/\d+|\\[a-z]+/g)||[]).join(),p:[...h.matchAll(/<img[^>]*src="([^"]+)"/g)].map(m=>m[1])}});
  const up=D.map((_,i)=>i),find=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},pairs=[];
  const by=new Map();D.forEach((d,i)=>{if(!d.x&&!d.p.length)return;by.has(d.x)?by.get(d.x).push(i):by.set(d.x,[i])});
  let exact=0,near=0;for(const l of by.values())for(let i=1;i<l.length;i++)for(let j=0;j<i&&j<40;j++)pairs.push([l[j],l[i],1]);
  const sh=new Map(),runs=D.map((d,i)=>{const s=new Set();if(d.w.length>=16)for(let k=0;k+5<=d.w.length;k++)s.add(d.w.slice(k,k+5).join(' '));for(const x of s){const l=sh.get(x);l?l.push(i):sh.set(x,[i])}return s.size});
  const n=new Map();for(const l of sh.values())if(l.length>1&&l.length<80)for(let i=1;i<l.length;i++)for(let j=0;j<i;j++){const k=l[j]*1e5+l[i];n.set(k,(n.get(k)||0)+1)}
  for(const[k,c]of n){const a=Math.floor(k/1e5),b=k%1e5;if(D[a].x!==D[b].x&&c/Math.max(runs[a],runs[b])>.7)pairs.push([a,b,0])}
  look(pairs.flatMap(([a,b])=>D[a].p.length===D[b].p.length?D[a].p.concat(D[b].p):[]));
  let diff=0;for(const[a,b,e]of pairs){if(D[a].q.dup===D[b].q.id||D[b].q.dup===D[a].q.id)continue;if(maths&&!e&&D[a].num!==D[b].num)continue; // the next part of an exercise: the same words, another function
    // redrawn for another school's paper: a copy, when the words are many and the papers differ. In one paper, other pictures make another question
    if(!samePics(D[a].p,D[b].p)&&!(D[a].p.length===D[b].p.length&&D[a].w.length>=25&&D[a].q.source!==D[b].q.source)){diff++;continue}e?exact++:near++;up[find(b)]=find(a)}
  const G=new Map();D.forEach((_,i)=>{const r=find(i);G.has(r)?G.get(r).push(i):G.set(r,[i])});let groups=0,extra=0,big=0;
  for(const q of Q)delete q.g;for(const l of G.values())if(l.length>1){const key=l.map(i=>D[i].q.id).sort()[0].slice(0,7);for(const i of l)D[i].q.g=key;groups++;extra+=l.length-1;big=Math.max(big,l.length)}
  return{pairs:pairs.length,sameWordsOtherPicture:diff,exact,near,groups,extra,largest:big}}

for(const files of SETS){
  const B=files.map(f=>JSON.parse(fs.readFileSync(path.join(R,f),'utf8'))),Q=B.flatMap(b=>b.questions),sub=files[0].split('/')[0];
  const y=T[sub]?years(Q,T[sub]):'';console.log(files[0],Q.length,JSON.stringify(y),JSON.stringify(copies(Q,/maths|quant/.test(sub))));
  if(!rep)files.forEach((f,i)=>fs.writeFileSync(path.join(R,f),JSON.stringify(B[i])))}
