/* Legal Studies, Economics, Business Studies and History from their upload (a folder for each, with "Problems in HSC ….tex" and "… Notes -
   Full Syllabus.tex"): <subject>/bank-<subject>.json, its solutions, and <subject>/theory.json. Word for word. What was written by AI says
   so, a chapter nobody has checked yet says so, and every question keeps its source.
   A book in many files is put together first (tools/sci/hsie-join.py). Pictures next: tools/sci/hsie-figs.py.   node tools/hsie.cjs "<upload folder>" [legal economics business history] */
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),[UP,...ONLY]=process.argv.slice(2),R=path.join(__dirname,'..'),sha=(s,n)=>crypto.createHash('sha1').update(s).digest('hex').slice(0,n);
const SUBS={
  legal:{dir:'Legal Studies',notes:[['','Legal Studies Notes']],where(k,x){let m;if(k==='chapter'){if(m=/^Crime: (.*)/.exec(x))return['crime',m[1]];if(m=/^Human Rights: (.*)/.exec(x))return['hr',m[1]];if(m=/^Option: (.*)/.exec(x))return[{Consumers:'cons','Global environmental protection':'env',Family:'fam','Indigenous peoples':'ind',Shelter:'shel',Workplace:'work','World order':'wo'}[m[1]]||'old',m[1]];if(/^Preliminary/.test(x))return['y11','Preliminary course'];if(/^Former/.test(x))return['old','Former syllabus'];return[null]}}},
  economics:{dir:'Economics',notes:[['','Economics Notes']],ch:{'The Global Economy':'t1',"Australia's Place in the Global Economy":'t2','Economic Issues':'t3','Economic Policies and Management':'t4','Year 11 content':'y11','Former syllabus':'old'}},
  business:{dir:'Business Studies',notes:[['','Business Studies Notes']],ch:{Operations:'ops',Marketing:'mkt',Finance:'fin','Human Resources':'hr','Year 11 content':'y11','Former syllabus':'old'}},
  history:{dir:'History',notes:[['Ancient','Ancient History Notes'],['Modern','Modern History Notes'],['Extension','Extension History Notes']],parts:{'Ancient History':'anc','Modern History':'mod','History Extension':'ext','Year 11 practice (one school)':'y11'}}};
const read=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');
for(const SUB of Object.keys(SUBS)){if(ONLY.length&&!ONLY.includes(SUB))continue;
  const C=SUBS[SUB],D=path.join(UP,C.dir),OUT=path.join(R,SUB),figs=new Map();for(const f of fs.readdirSync(path.join(OUT,'fig')))figs.set(f.replace(/\.[a-z]+$/i,''),f);
  const{prep,conv,lost,arg}=require('./sci/conv.cjs')(SUB,figs),all=fs.readdirSync(D),book=read(path.join(D,all.find(f=>/^Problems/.test(f))));
  const args=(t,i,n)=>{const a=[];for(let k=0;k<n;k++){while(/\s/.test(t[i]))i++;const r=arg(t,i);a.push(r[0]);i=r[1]}return[a,i]},cmd=(t,c,n,f)=>{let i=0;while((i=t.indexOf('\\'+c+'{',i))>=0){const[a,j]=args(t,i+c.length+1,n),x=f(...a);t=t.slice(0,i)+x+t.slice(j);i+=0}return t};
  const plain=s=>s.replace(/\\texorpdfstring\{((?:[^{}]|\{[^{}]*\})*)\}\{((?:[^{}]|\{[^{}]*\})*)\}/g,'$2').replace(/\\[a-zA-Z]+\s*/g,'').replace(/\\([&%#])/g,'$1').replace(/[{}$]/g,'').replace(/---/g,'—').replace(/--/g,'–').replace(/``/g,'“').replace(/''/g,'”').replace(/'/g,'’').replace(/\s+/g,' ').trim();
  // the books' own commands
  const own=t=>{t=require('./sci/accents.cjs')(t).replace(/(?<!\\)\$(?:\\[^]|[^$\\])+?\$/g,m=>m.replace(/\\\$/g,'\\text{\\textdollar}')).replace(/\\aineed\{[^}]*\}/g,'').replace(/\\mk\{\\\((\d*)\\frac\{1\}\{2\}\\\)\}/g,'\\mk{$1½}').replace(/\\textdollar(?:\{\}|\s+|(?=[^a-zA-Z])|(?=(?:bn|m)\b))/g,(m,i,w)=>/\\text\{$/.test(w.slice(0,i))?m:'\\$').replace(/\\raggedleft\b/g,'').replace(/\\url\{([^{}]*)\}/g,(_,u)=>u.replace(/\\([%#&_~])/g,'$1').replace(/([%#&_])/g,'\\$1').replace(/~/g,'\\textasciitilde{}')).replace(/\\v\{([a-zA-Z])\}|\\v ([a-zA-Z])/g,(_,x,y)=>((x||y)+'\u030c').normalize('NFC')).replace(/\\textcent(\{\})?/g,'¢').replace(/\\textperiodcentered(\{\})?/g,'·').replace(/\\smash\{/g,'\\mbox{').replace(/\\texttrademark(\{\})?/g,'™').replace(/\\sharedcrit\{(\w+)\}/g,(_,k)=>shared.has(k)?'\n\n'+shared.get(k)+'\n\n':(lost.add('criteria '+k),'')).replace(/^\\(?:ifinclude\w+|fi|else)\s*$/gm,'').replace(/\\(?:begin|end)\{mcq\}/g,'').replace(/\\srctag\b/g,'').replace(/\\fromcentre\b/g,'\n\n\\textit{Comments from the marking centre}\n\n').replace(/\\addlinespace(?:\[[^\]]*\])?/g,'').replace(/\\cmidrule(?:\([^)]*\))?\{[^}]*\}/g,'').replace(/\\(?:toprule|midrule|bottomrule)(?:\[[^\]]*\])?/g,'\\hline ').replace(/\\(?:begin|end)\{criteria\}/g,'\n\n').replace(/\\(?:enspace|blacklozenge)\b/g,' ');
    t=cmd(t,'crow',2,(n,x)=>`\n\n\\textbf{${n.trim()} mark${n.trim()==='1'?'':'s'}}\n\n${x}\n\n`);t=cmd(t,'ainote',2,(a,x)=>`\n\n\\textbf{AI-generated answer: ${a}.} ${x}\n\n`);t=t.replace(/\\textcolor\{aiq\}\{/g,'\\textit{').replace(/\\textup\{/g,'\\mbox{');return t};
  // what the converter leaves behind: a link's command, and a dollar sign on its own in brackets
  const done=h=>h.replace(/\\url(?=https?:)/g,'').replace(/\(\\textdollar(bn|m)?\)/g,(_,b)=>'(<span class="mq-usd">$</span>'+(b||'')+')');
  const shared=new Map();for(const m of book.matchAll(/\\hypertarget\{cr:(\w+)\}\{\}\\subsection\*\{[^}]*\}\s*([\s\S]*?\\end\{criteria\})/g))shared.set(m[1],m[2]);
  const b0=book.indexOf('\\begin{document}'),sAt=book.indexOf('\\chapter{Solutions}'),body=book.slice(b0,sAt).replace(/(?<!\\)%.*$/gm,'');let rest=book.slice(sAt);{const e=rest.search(/\\chapter\{(?:Shared marking|What is missing)/);if(e>0)rest=rest.slice(0,e)}
  const sols=new Map();for(const b of rest.split(/\\hypertarget\{s:/).slice(1)){const id=b.slice(0,b.indexOf('}')),x=b.slice(b.indexOf('\\par',b.indexOf('\\backbtn'))+4).replace(/\\par\\medskip[\s\S]*$/,'').replace(/\\end\{document\}[\s\S]*/,'');sols.set(id,x)}
  const RANGE=t=>/^Multiple/.test(t)?1:/^Short response \(1/.test(t)?2:/^Short response \(6/.test(t)?3:/^Long/.test(t)?4:/^Short/.test(t)?2:0; // the books' own sections: multiple choice, 1-5 marks, 6-14, 15 and over
  const qs=[],re=/\\(part|chapter|section)\{|\\dphead\{|\\partheading\{\\subsection\}\{([^}]*)\}|\\begin\{(problem|writtenproblem)\}/g;let m,part=null,course=null,topic=null,sub=null,sec=0;
  while((m=re.exec(body))){
    if(m[2]!=null){sec=RANGE(m[2]);continue}
    if(!m[3]){const a=arg(body,re.lastIndex-1),x=plain(a[0]);re.lastIndex=a[1];
      if(m[1]==='chapter')sec=0;if(m[1]==='section'&&RANGE(x))sec=RANGE(x);
      if(m[1]==='part'){part=C.parts?C.parts[a[0].trim()]||null:null;course=part}
      else if(m[1]==='chapter'){sub=null;if(C.where){[course,topic]=C.where('chapter',x)}else if(C.parts){course=part;topic=x}else{course=C.ch[a[0].trim()]||null;topic=course==='old'?'Former syllabus':null}}
      else if(m[1]==='section'){if(C.ch&&course&&course!=='old'){topic=x;sub=null}else if(!C.ch)sub=null}
      else sub=x;continue}
    const ai=m[3]==='writtenproblem',[a,i]=args(body,re.lastIndex,ai?3:5),end=body.indexOf('\\end{'+m[3]+'}',i),raw=body.slice(i,end).trim()
      // the paper's own instructions for filling in the answer sheet, printed before its first question
      .replace(/^[\s\S]*?crossed out what you consider[\s\S]*?drawing an arrow as follows\.\s*correct\s*(?:\\noindent)?\\adjustbox\{(?:[^{}]|\{[^{}]*\})*\}\{\\begin\{tabular\}[\s\S]*?\\end\{tabular\}\}\s*/,'').replace(/\s*Use Source [A-Z] to answer questions? \d+\s*[-–]+\s*\d+\.?\s*(?=\\end\{choices\})/,'\n');re.lastIndex=end;if(!course)continue;
    // History's old topics are a course of their own, like every other subject's: off until somebody asks for them
    let kc=course,kt=topic;if(C.parts&&topic==='Former syllabus'){kc='old';kt={anc:'Ancient History',mod:'Modern History',ext:'History Extension'}[course]}
    const src=ai?'AI-generated':plain(a[1]),ref=ai?'':plain(a[2]),mk=/(\d+)\s*marks?/.exec(ai?a[1]:a[3]),old=course==='old'||kc==='old'||topic==='Former syllabus'||/oos/.test(ai?a[1]:a[3]),h=done(conv(prep(own(raw))));
    const q={id:sha(SUB+src+ref+raw,12),course:kc,topic:kt||'General',subtopic:sub,level:null,marks:mk?+mk[1]:null,source:src||null,ref:ref||null,oos:old,body:h};
    q.shape=/mq-choices/.test(h)||q.marks===1&&/<td>\s*A\s*<\/td>/.test(h)?'mc':/mq-parts/.test(h)?'multi':'short';if(q.shape!=='mc'&&q.marks>=(SUB==='history'||SUB==='legal'?6:4))q.shape='long';
    q.level=q.shape==='mc'?1:q.marks?q.marks<=5?2:q.marks<15?3:4:sec||null;if(SUB==='business'&&q.level===4)q.level=/business report|(?:write|prepare|present)[^.]{0,40}report|in report form|report format/i.test(h.replace(/<[^>]+>/g,' '))?4:5;
    const s=sols.get(a[0]);if(s&&s.trim()){const z=done(conv(prep(own(s))));if(z.trim())q.sol=z}if(ai)q.ai=1;qs.push(q)}
  const seen=new Map();for(const q of qs){const n=seen.get(q.id)||0;seen.set(q.id,n+1);if(n)q.id=sha(q.id+n,12)}
  // an edited question keeps the id it had (matched by course, source and number, then by its first words), so ticks and flags stay with it
  let note=0;{let old=[];try{old=JSON.parse(fs.readFileSync(path.join(OUT,`bank-${SUB}.json`),'utf8')).questions}catch(_){}const now=new Set(qs.map(q=>q.id)),was=new Set(old.map(q=>q.id)),gone=new Map(),txt=q=>q.body.replace(/<[^>]+>|[^a-z]/gi,'').toLowerCase().slice(0,60);
    for(const k of[q=>[q.source,q.ref,txt(q)].join('|'),q=>q.ref?[q.course,q.source,q.ref].join('|'):null]){gone.clear();for(const q of old)if(!now.has(q.id)&&k(q))gone.set(k(q),(gone.get(k(q))||[]).concat(q.id));for(const q of qs)if(!was.has(q.id)){const g=k(q)&&gone.get(k(q));if(g&&g.length){now.delete(q.id);q.id=g.shift();now.add(q.id);note++}}}}
  const S={};fs.writeFileSync(path.join(OUT,`bank-${SUB}.json`),JSON.stringify({v:1,subject:SUB,questions:qs.map(q=>{if(!q.sol)return q;const{sol,...r}=q;S[q.id]=sol;return{...r,s:1}})}));fs.writeFileSync(path.join(OUT,`bank-${SUB}-sol.json`),JSON.stringify(S));
  const left={},c={},sh={};for(const q of qs){c[q.course]=(c[q.course]||0)+1;sh['L'+q.level]=(sh['L'+q.level]||0)+1}for(const x of qs.map(q=>q.body+(q.sol||'')).join('\n').replace(/<span class="mq-usd">\$<\/span>/g,'').replace(/\$[^$]*\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)/g,'').match(/\\[a-zA-Z]+/g)||[])left[x]=(left[x]||0)+1;
  console.log(SUB,qs.length,'questions of',(body.match(/\\begin\{(?:written)?problem\}/g)||[]).length,JSON.stringify(c),JSON.stringify(sh),'AI',qs.filter(q=>q.ai).length,'| kept ids',note,'| solutions',Object.keys(S).length,'of',sols.size,'| topics',new Set(qs.map(q=>q.course+q.topic)).size,'| pictures missing',lost.size,[...lost].slice(0,5),'| LaTeX left',JSON.stringify(left));
  // ---- the notes
  const N=require('./sci/hsie-notes.cjs')(SUB,figs),lessons=[];for(const[k]of C.notes){const f=all.find(f=>/Full Syllabus/.test(f)&&f.includes(k));lessons.push(...N.lessons(read(path.join(D,f)),k))}
  // the students' essays and typed-up notes: only their titles come with the notes; each is fetched when it is opened (library-sol). One is
  // left out: a whole History Extension project of 2026 that tells the reader about its writer
  const lib={};let kept=0,held=0;for(const f of all.filter(f=>/(Essays|Notes Library)\.tex$/.test(f))){const part=SUB==='history'?(/Ancient|Modern|Extension/.exec(f)||[''])[0]:'';for(const e of N.shelf(read(path.join(D,f)),/Essays/.test(f)?'essays':'library',part)){
    if(/Extension: History Project/i.test(e.module)){held++;continue}const id=sha(SUB+e.part+e.module+e.title+e.lesson,12);lib[id]=e.html;lessons.push({...e,html:'',ref:id});kept++}}
  fs.writeFileSync(path.join(OUT,'library-sol.json'),JSON.stringify(lib));console.log('   library:',lessons.filter(l=>l.part==='essays').length,'essays,',lessons.filter(l=>l.part==='library').length,'sets of notes,',Math.round(JSON.stringify(lib).length/1048576*10)/10,'MB, left out',held,', links taken out',N.links());
  fs.writeFileSync(path.join(OUT,'theory.json'),JSON.stringify({v:1,lessons}));console.log('   each lesson apart:',JSON.stringify(require('./theory-split.cjs')(SUB)));console.log('   notes:',lessons.length,'lessons',Math.round(JSON.stringify(lessons).length/1024)+' KB','not checked yet',lessons.filter(l=>l.draft).length,'| pictures missing',[...N.gone].length,'| not understood',JSON.stringify(N.lost));
}
