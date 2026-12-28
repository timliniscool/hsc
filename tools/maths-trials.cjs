/* The maths trial papers (2019 on): maths/trials-adv.json, trials-mx1.json and trials-mx2.json, from "Problems in HSC Mathematics Trial
   Papers Full.tex". Files of their own beside the main maths banks, so the whole set can be made again or taken away in one go:
     node tools/maths-trials.cjs "<the .tex>"     makes them (word for word; topic and level as the book files them)
     node tools/maths-trials.cjs --off            takes them off the site (the files stay on this computer); --on puts them back
     node tools/maths-trials.cjs --schools "<.tex>"  adds the questions of the five schools' book (Task 1 papers, Tutoring's tests) listed by id in
                                                  maths-schools.json: only those the site did not have. Run it again after the first line above
   A question's id comes from its words alone, so ticks and flags stay with it when its topic or level is changed in a later version.
   Pictures first: tools/sci/photos.py "<tex>" "<fig folder>" maths, tools/sci/bank-figs.py "<tex>" maths <work folder>. */
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),R=path.join(__dirname,'..'),M=path.join(R,'maths'),L=path.join(M,'banks.json'),sha=s=>crypto.createHash('sha1').update(s).digest('hex').slice(0,12);
const KEYS=['adv','mx1','mx2'],list=on=>{const B=JSON.parse(fs.readFileSync(L,'utf8'));B.banks=B.banks.filter(b=>!b.trials);
  if(on)for(const k of KEYS)B.banks.push({file:`trials-${k}.json`,course:k,trials:true,count:JSON.parse(fs.readFileSync(path.join(M,`trials-${k}.json`),'utf8')).questions.length});fs.writeFileSync(L,JSON.stringify(B,null,1)+'\n');console.log(on?'trials on':'trials off')};
if(process.argv[2]==='--off'||process.argv[2]==='--on'){list(process.argv[2]==='--on');process.exit(0)}
const figs=new Map();for(const f of fs.readdirSync(path.join(M,'fig')))figs.set(f.replace(/\.[a-z]+$/i,''),f);
const{prep,conv,lost,arg}=require('./sci/conv.cjs')('maths',figs),{isMC}=require('./mc.cjs');
const SCH=process.argv[2]==='--schools',WANT=SCH&&new Set(JSON.parse(fs.readFileSync(path.join(__dirname,'maths-schools.json'),'utf8')));
const tex=fs.readFileSync(process.argv[SCH?3:2],'utf8').replace(/\r\n/g,'\n'),body=tex.slice(tex.indexOf('\\mainmatter'));
const own=t=>t.replace(/\\par\\needspace\{[^}]*\}/g,'').replace(/\\needspace\{[^}]*\}/g,'').replace(/\{\\footnotesize\\itshape Also in: ([\s\S]*?)\}\s*$/,'').replace(/\\clipbox\{[^}]*\}/g,'').replace(/\\makebox(\[[^\]]*\])*\{([^{}]*)\}/g,'$2').replace(/\\scalebox\{[^}]*\}\{/g,'\\mbox{').replace(/\\rlap\{([^{}]*)\}/g,'$1').replace(/\\textbackslash(\{\})?/g,'\\textbackslash{}')
  .replace(/ph\\rlap\{(?:[^{}]|\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\})*\}o\\rlap\{(?:[^{}]|\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\})*\}/g,'phở').replace(/\\,\s*'/g,"'").replace(/\\begin\{array\}\[t\]/g,'\\begin{array}').replace(/\\ae(?=[ \\{])\s*(\{\})?/g,'æ').replace(/\\leavevmode\b/g,'').replace(/\\(?:end)?center(?![a-z])/g,'').replace(/\\hfill(?=\s*,?\s*&)/g,'');
const C={'Mathematics Advanced':'adv','Mathematics Extension 1':'mx1','Mathematics Extension 2':'mx2'},out={adv:[],mx1:[],mx2:[]},re=/\\(part|chapter|section)\{([^}]*)\}|\\subsection\*\{Level (\d)\}|\\begin\{problem\}/g;let m,course='',topic='',sub=null,level=null,also=0;
// the five schools' book: chapters are a school's course, sections its papers, and each question has its topic and level on it. It goes in the course its topic is in
const HAVE={},TOP={},SUBS=new Set();if(SCH)for(const k of KEYS){HAVE[k]=JSON.parse(fs.readFileSync(path.join(M,`trials-${k}.json`),'utf8')).questions.filter(q=>!q.sch);for(const q of [...HAVE[k],...JSON.parse(fs.readFileSync(path.join(M,`bank-${k}.json`),'utf8')).questions]){if(!/^Former/.test(q.topic))TOP[q.topic]=k;if(q.subtopic)SUBS.add(q.topic+': '+q.subtopic)}}
const odd=[];while((m=re.exec(body))){
  if(SCH&&m[1]){if(m[1]==='chapter')course=/Advanced/.test(m[2])?'adv':/Extension 1/.test(m[2])?'mx1':'mx2';else if(m[1]==='section'&&/^Extension \d$/.test(m[2]))course='mx'+m[2].slice(-1);continue}
  if(m[1]==='part'){course=C[m[2]];continue}if(m[1]==='chapter'){topic=m[2];sub=null;level=null;continue}if(m[1]==='section'){sub=m[2];level=null;continue}if(m[3]){level=+m[3];continue}
  let i=re.lastIndex;const a=[];for(let k=0;k<5;k++){while(/\s/.test(body[i]))i++;const r=arg(body,i);a.push(r[0]);i=r[1]}
  const e=body.indexOf('\\end{problem}',i),all0=body.slice(i,e).trim(),hd=SCH&&/^\{\\footnotesize\\itshape ([\s\S]*?)\\par\}\\nopagebreak\s*/.exec(all0),raw=hd?all0.slice(hd[0].length):all0;re.lastIndex=e;
  let crs=course;if(SCH){const x=hd[1].split(': ');topic=x[0];sub=x[1]||null;level=+/Level (\d)/.exec(a[3])[1];crs=TOP[topic]||course;if(!TOP[topic]&&!/^Former/.test(topic)||sub&&!SUBS.has(hd[1]))odd.push(hd[1])}
  const mk=/(\d+)(?:~|\\,|\s)*marks?/.exec(a[3]),al=/Also in: ([\s\S]*?)\}\s*$/.exec(raw),old=topic==='Former syllabus topics',q={id:sha('trial'+raw.replace(/\{\\footnotesize\\itshape Also in[\s\S]*$/,'').replace(/\s+/g,' ').trim()),course:crs,topic,subtopic:sub,level,marks:mk?+mk[1]:null,source:a[1].trim(),ref:a[2].trim(),oos:old||/\\oos/.test(a[3]),tr:1,body:conv(prep(own(raw))).replace(/\\endcenter/g,'').trim()};
  if(al){q.ref+=' (also '+al[1].replace(/\.\s*$/,'').trim()+')';also++}
  if(SCH){if(!WANT.has(q.id))continue;q.sch=1;if(q.source==='Tutoring')delete q.tr}
  require('./maths-typos.cjs')(q);q.shape=isMC(q)?'mc':/mq-parts|mq-sub/.test(q.body)?'multi':q.marks>=4?'long':'short';out[crs].push(q)}
const seen=new Map();let twice=0;for(const k of KEYS)for(const q of out[k]){const n=seen.get(q.id)||0;seen.set(q.id,n+1);if(n){q.id=sha(q.id+n);twice++}}
const all=KEYS.flatMap(k=>out[k]),left={},c={};for(const q of all){c[q.shape]=(c[q.shape]||0)+1;for(const x of q.body.replace(/<span class="mq-usd">\$<\/span>/g,'').replace(/\$[^$]*\$|\\\[[\s\S]*?\\\]/g,'').match(/\\[a-zA-Z]+/g)||[])left[x]=(left[x]||0)+1}
for(const k of KEYS)fs.writeFileSync(path.join(M,`trials-${k}.json`),JSON.stringify({v:1,course:k,questions:SCH?[...HAVE[k],...out[k]]:out[k]}));
if(SCH)console.log('of the list',all.length,'of',WANT.size,'| topics the site does not have',[...new Set(odd)]);
console.log(all.length,'questions of',(body.match(/\\begin\{problem\}/g)||[]).length,KEYS.map(k=>k+' '+out[k].length).join(', '),JSON.stringify(c),'| levels',JSON.stringify(all.reduce((a,q)=>(a[q.level]=(a[q.level]||0)+1,a),{})),'| also in',also,'| outside the syllabus',all.filter(q=>q.oos).length,'| no course/topic/level',all.filter(q=>!q.course||!q.topic||!q.level).length,'| same words twice',twice,'| pictures missing',lost.size,[...lost].slice(0,6),'| LaTeX left',JSON.stringify(left));
list(true);
