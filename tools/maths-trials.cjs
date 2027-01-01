/* The maths trial papers (2019 on): maths/trials-adv.json, trials-mx1.json and trials-mx2.json, from "Problems in HSC Mathematics Trial
   Papers Full.tex". Files of their own beside the main maths banks, so the whole set can be made again or taken away in one go:
     node tools/maths-trials.cjs "<the .tex>"     makes them (word for word; topic and level as the book files them)
     node tools/maths-trials.cjs --off            takes them off the site (the files stay on this computer); --on puts them back
     node tools/maths-trials.cjs --schools "<.tex>"  adds the questions of the five schools' book (Task 1 papers, a tutor's tests) listed by id in
                                                  maths-schools.json: only those the site did not have. Run it again after the first line above
     node tools/maths-trials.cjs --tut1 "<.tex>"     the same for the first tutoring book: maths-tut1.json has the ids, each with the other sheets it is on
     node tools/maths-trials.cjs --tut2 "<.tex>"     and the second (maths-tut2.json)
     node tools/maths-trials.cjs --online "<.tex>"   the online resources at the back of the HSC papers' book (maths-online.json); kept word for word
     node tools/maths-trials.cjs --hsc "<.tex>"      the HSC papers' questions of the same book that the site did not have (maths-hsc.json); word for word too
   A question's id comes from its words alone, so ticks and flags stay with it when its topic or level is changed in a later version.
   Pictures first: tools/sci/photos.py "<tex>" "<fig folder>" maths, tools/sci/bank-figs.py "<tex>" maths <work folder>. */
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),R=path.join(__dirname,'..'),M=path.join(R,'maths'),L=path.join(M,'banks.json'),sha=s=>crypto.createHash('sha1').update(s).digest('hex').slice(0,12);
const KEYS=['adv','mx1','mx2'],list=on=>{const B=JSON.parse(fs.readFileSync(L,'utf8'));B.banks=B.banks.filter(b=>!b.trials);
  if(on)for(const k of KEYS)B.banks.push({file:`trials-${k}.json`,course:k,trials:true,count:JSON.parse(fs.readFileSync(path.join(M,`trials-${k}.json`),'utf8')).questions.length});fs.writeFileSync(L,JSON.stringify(B,null,1)+'\n');console.log(on?'trials on':'trials off')};
if(process.argv[2]==='--off'||process.argv[2]==='--on'){list(process.argv[2]==='--on');process.exit(0)}
const figs=new Map();for(const f of fs.readdirSync(path.join(M,'fig')))figs.set(f.replace(/\.[a-z]+$/i,''),f);
const{prep,conv,lost,arg}=require('./sci/conv.cjs')('maths',figs),{isMC}=require('./mc.cjs');
const HSCQ=process.argv[2]==='--hsc',NETQ=HSCQ||process.argv[2]==='--online',DU=process.argv[2]==='--tut2',TUT=DU||process.argv[2]==='--tut1',SCH=NETQ||TUT||process.argv[2]==='--schools',SN=HSCQ?5:NETQ?4:DU?3:TUT?2:1,LIST=SCH&&JSON.parse(fs.readFileSync(path.join(__dirname,HSCQ?'maths-hsc.json':NETQ?'maths-online.json':DU?'maths-tut2.json':TUT?'maths-tut1.json':'maths-schools.json'),'utf8')),WANT=SCH&&new Set(TUT?Object.keys(LIST):LIST);
const tex=fs.readFileSync(process.argv[SCH?3:2],'utf8').replace(/\r\n/g,'\n'),body=tex.slice(tex.indexOf('\\mainmatter'));
const own=t=>t.replace(/\\par\\needspace\{[^}]*\}/g,'').replace(/\\needspace\{[^}]*\}/g,'').replace(/\{\\footnotesize\\itshape Also in: ([\s\S]*?)\}\s*$/,'').replace(/\\clipbox\{[^}]*\}/g,'').replace(/\\makebox(\[[^\]]*\])*\{([^{}]*)\}/g,'$2').replace(/\\scalebox\{[^}]*\}\{/g,'\\mbox{').replace(/\\rlap\{([^{}]*)\}/g,'$1').replace(/\\textbackslash(\{\})?/g,'\\textbackslash{}')
  .replace(/ph\\rlap\{(?:[^{}]|\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\})*\}o\\rlap\{(?:[^{}]|\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\})*\}/g,'phở').replace(/\\,\s*'/g,"'").replace(/\\begin\{array\}\[t\]/g,'\\begin{array}').replace(/\\ae(?=[ \\{])\s*(\{\})?/g,'æ').replace(/\\(?:leavevmode|strut)\b/g,'').replace(/\\(?:end)?center(?![a-z])/g,'').replace(/\\hfill(?=\s*,?\s*&)/g,'');
const C={'Mathematics Advanced':'adv','Mathematics Extension 1':'mx1','Mathematics Extension 2':'mx2'},out={adv:[],mx1:[],mx2:[]},re=/\\(part|chapter|section)\{([^}]*)\}|\\subsection\*\{Level (\d)\}|\\begin\{problem\}/g;let m,course='',topic='',sub=null,level=null,also=0;
// the five schools' book: chapters are a school's course, sections its papers, and each question has its topic and level on it. It goes in the course its topic is in
const HAVE={},TOP={},SUBS=new Set();if(SCH)for(const k of KEYS){HAVE[k]=JSON.parse(fs.readFileSync(path.join(M,`trials-${k}.json`),'utf8')).questions.filter(q=>q.sch!==SN);for(const q of [...HAVE[k],...JSON.parse(fs.readFileSync(path.join(M,`bank-${k}.json`),'utf8')).questions]){if(!/^Former/.test(q.topic))TOP[q.topic]=k;if(q.subtopic)SUBS.add(q.topic+': '+q.subtopic)}}
let part='';const odd=[];while((m=re.exec(body))){
  if(SCH&&m[1]){if(m[1]==='part')part=m[2];else if(m[1]==='chapter')course=TUT?(/3 Unit|Year 11|Extension 1/.test(part)?'mx1':'mx2'):/Advanced/.test(m[2])?'adv':/Extension 1/.test(m[2])?'mx1':'mx2';else if(m[1]==='section'&&/^Extension \d$/.test(m[2]))course='mx'+m[2].slice(-1);continue}
  if(m[1]==='part'){course=C[m[2]];continue}if(m[1]==='chapter'){topic=m[2];sub=null;level=null;continue}if(m[1]==='section'){sub=m[2];level=null;continue}if(m[3]){level=+m[3];continue}
  let i=re.lastIndex;const a=[];for(let k=0;k<5;k++){while(/\s/.test(body[i]))i++;const r=arg(body,i);a.push(r[0]);i=r[1]}
  if(NETQ&&a[1]!==(HSCQ?'HSC':'Online Resource')){re.lastIndex=i;continue}
  const e=body.indexOf('\\end{problem}',i),all0=body.slice(i,e).trim(),hd=SCH&&/^\{\\footnotesize\\itshape ([\s\S]*?)\\par\}\\nopagebreak\s*/.exec(all0),raw=hd?all0.slice(hd[0].length):all0;re.lastIndex=e;
  let crs=course;if(SCH){const x=hd[1].split(': ');topic=x[0];sub=x[1]||null;level=+/Level (\d)/.exec(a[3])[1];if(HSCQ)course=/ (Extension 2|4 Unit) /.test(a[2])?'mx2':/ (Extension 1|3 Unit) /.test(a[2])?'mx1':'adv';crs=TOP[topic]||course;if(!TOP[topic]&&!/^Former/.test(topic)||sub&&!SUBS.has(hd[1]))odd.push(hd[1])}
  const mk=/(\d+)(?:~|\\,|\s)*marks?/.exec(a[3]),al=/Also in: ([\s\S]*?)\}\s*$/.exec(raw),old=topic==='Former syllabus topics',q={id:sha('trial'+raw.replace(/\{\\footnotesize\\itshape Also in[\s\S]*$/,'').replace(/\s+/g,' ').trim()),course:crs,topic,subtopic:sub,level,marks:mk?+mk[1]:null,source:a[1].trim(),ref:a[2].trim(),oos:old||/\\oos/.test(a[3]),tr:1,body:conv(prep(own(raw))).replace(/\\endcenter/g,'').trim()};
  if(al){q.ref+=' (also '+al[1].replace(/\.\s*$/,'').trim()+')';also++}
  if(SCH){if(!WANT.delete(q.id))continue;q.sch=SN;if(TUT&&LIST[q.id].length)q.ref+=' (also '+LIST[q.id].join(', ')+')';if(NETQ&&!HSCQ){q.source='Online Resources';q.ref='';q.body=q.body.replace('hence conclude using (b) that','hence conclude using (a) that')}if(new RegExp(JSON.parse(fs.readFileSync(require('path').join(__dirname,'../../hsc-data-backup/source-names.json'),'utf8')).tutoring).test(q.source||'')||DU||NETQ)delete q.tr}
  require('./maths-typos.cjs')(q);q.shape=isMC(q)?'mc':/mq-parts|mq-sub/.test(q.body)?'multi':q.marks>=4?'long':'short';out[crs].push(q)}
const seen=new Map();let twice=0;for(const k of KEYS)for(const q of out[k]){const n=seen.get(q.id)||0;seen.set(q.id,n+1);if(n){q.id=sha(q.id+n);twice++}}
const all=KEYS.flatMap(k=>out[k]),left={},c={};for(const q of all){c[q.shape]=(c[q.shape]||0)+1;for(const x of q.body.replace(/<span class="mq-usd">\$<\/span>/g,'').replace(/\$[^$]*\$|\\\[[\s\S]*?\\\]/g,'').match(/\\[a-zA-Z]+/g)||[])left[x]=(left[x]||0)+1}
if(SCH){const SR=require('./sources.cjs'),KP=path.join(R,'..','hsc-data-backup','sources.json'),A=fs.existsSync(KP)?JSON.parse(fs.readFileSync(KP,'utf8')):{};for(const k of KEYS){const b=A[`maths/trials-${k}.json`]=A[`maths/trials-${k}.json`]||{};for(const q of out[k])SR.one(q,true,b)}fs.writeFileSync(KP,JSON.stringify(A))}
for(const k of KEYS)fs.writeFileSync(path.join(M,`trials-${k}.json`),JSON.stringify({v:1,course:k,questions:SCH?[...HAVE[k],...out[k]]:out[k]}));
if(SCH)console.log('of the list',all.length,'not found',WANT.size,'| topics the site does not have',[...new Set(odd)]);
console.log(all.length,'questions of',(body.match(/\\begin\{problem\}/g)||[]).length,KEYS.map(k=>k+' '+out[k].length).join(', '),JSON.stringify(c),'| levels',JSON.stringify(all.reduce((a,q)=>(a[q.level]=(a[q.level]||0)+1,a),{})),'| also in',also,'| outside the syllabus',all.filter(q=>q.oos).length,'| no course/topic/level',all.filter(q=>!q.course||!q.topic||!q.level).length,'| same words twice',twice,'| pictures missing',lost.size,[...lost].slice(0,6),'| LaTeX left',JSON.stringify(left));
list(true);
