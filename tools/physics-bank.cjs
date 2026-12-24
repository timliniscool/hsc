/* Builds physics/bank-phys.json, physics/theory.json and copies physics/fig/ from the Physics book and the Cognito
   theory notes. Reuses the maths converter (RecallHSC tools/maths-bank.cjs htmlOf).
   node tools/physics-bank.cjs "<Problems in HSC Physics folder>" [path to maths-bank.cjs] */
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const SRC=process.argv[2],MB=process.argv[3]||path.join(__dirname,'../../main-wt/tools/maths-bank.cjs');
const {htmlOf}=require(path.resolve(MB));
const OUT=path.join(__dirname,'../physics'),FIG=path.join(OUT,'fig');fs.mkdirSync(FIG,{recursive:true});
const figs=new Map(),from=new Map(); // name -> file; file -> where it is in the book's folder (only the pictures used are copied)
for(const d of [path.join(SRC,'fig'),path.join(SRC,'Cognito theory','fig')])if(fs.existsSync(d))for(const f of fs.readdirSync(d)){
  if(!/\.(jpe?g|png|svg|webp)$/i.test(f))continue;figs.set(f.replace(/\.[a-z]+$/i,''),f);from.set(f,path.join(d,f))}
const unwrap=(t,c)=>{t=t.replace(/\\underline\{((?:[^{}]|\{[^{}]*\})+)\}/g,(m,x)=>/\{/.test(x)?'\\underline{'+x.replace(/\\text(bf|it)\{([^{}]*)\}/g,'$2')+'}':m);return unwrap0(t,c)};const unwrap0=(t,c)=>{let i;while((i=t.indexOf('\\'+c+'{'))>=0){const o=arg(t,i+c.length+1),b=arg(t,o[1]);t=t.slice(0,i)+b[0]+t.slice(b[1])}return t};
for(const f of fs.readdirSync(FIG))if(/^(tikz|bk)-.*\.svg$/.test(f))figs.set(f.replace(/\.svg$/,''),f);
// source questions that lean on text the bank doesn't carry: the missing setup written in
const fixSrc=t=>t.replace('Calculate the absolute uncertainty in $T$ from those three trials.','A compound pendulum with $l=0.300$ m is timed for ten oscillations in three trials: 15.17 s, 15.31 s and 15.28 s. Calculate the absolute uncertainty in the period $T$ from these three trials.')
  // Learning Forge 2025 Trial Q26 (d): the coefficient of friction came out of the paper's symbol font as m
  .replace(/(Write your expression in terms of (?:\$g\$|\\\(g\\\)), (?:\$v\$|\\\(v\\\)), )(\$|\\\()m(\$|\\\))(, (?:\$r\$|\\\(r\\\)))/,(_,a,o,c,b)=>a+o+'\\mu'+c+b);
const post=h=>h.replace(/\\multi(?:column|row)\{[^}]*\}\{[^}]*\}\{([^{}]*)\}/g,'$1').replace(/\\textsubscript\{([^}]*)\}/g,'<sub>$1</sub>').replace(/\\textquoteleft\b\s*/g,'\u2018').replace(/\\textquoteright\b\s*/g,'\u2019').replace(/\\url\{([^}]*)\}/g,'$1');
const conv=t=>post(htmlOf(fixSrc(unwrap(unwrap(unwrap(t,'adjustbox'),'resizebox'),'parbox').replace(/\{\\centering\s*([\s\S]*?)\\par\s*\}/g,'\n\n$1\n\n').replace(/\\pfigfile\{([^}]*)\}/g,'\\includegraphics{$1}').replace(/\\uline\{/g,'\\underline{').replace(/\{?\\input\{fig\/([^}]*)\.tikz\.tex\}\}?/g,(_,n)=>fs.existsSync(path.join(FIG,'bk-'+n+'.svg'))?'\\includegraphics{bk-'+n+'}':'').replace(/\{?\\input\{tikz\/([^}]*)\}\}?/g,(_,n)=>fs.existsSync(path.join(FIG,'tikz-'+n+'.svg'))?'\\includegraphics{tikz-'+n+'}':'').replace(/\\ctrc\b/g,'\\circ').replace(/(\\[,;:!])\s*\^/g,'$1{}^').replace(/\\underline\{\s*(?:\\(?:hspace|vspace|phantom)\*?\{[^}]*\}|~|\\quad|\\qquad|\s)*\}|\\rule\{[^}]*\}\{[^}]*\}/g,'\\_\\_\\_\\_\\_\\_\\_\\_'))
  .replace(/\\(?:sub)*section\*?\{([^{}]*)\}|\\paragraph\*?\{([^{}]*)\}/g,(_,x,y)=>'\n\n\\textbf{§§'+(x||y)+'}\n\n').replace(/\\textsuperscript\{([^{}]*)\}/g,'$^{$1}$').replace(/\\textdegree\b/g,'°').replace(/\\o\b/g,'ø').replace(/\\AA\b/g,'Å')
  .replace(/\\textcolor\{[^}]*\}\{/g,'{').replace(/\\fbox\{/g,'{').replace(/\\relax\b/g,'').replace(/\\cline\{[^}]*\}/g,'')
  .replace(/\\(pbtn|backbtn)\{[^}]*\}(\{[^}]*\})?/g,'').replace(/\\mk\{([^}]*)\}/g,' <span class="mq-mk">[$1]</span>').replace(/\\hypertarget\{[^}]*\}\{\}/g,''),
  {drawing:()=>null,included:n=>figs.has(n)?'physics/fig/'+figs.get(n):null}).replace(/<b>§§([\s\S]*?)<\/b>/g,'<h4 class="mq-h">$1</h4>').replace(/[{\[]\s*(<p class="mq-fig">[^<]*<\/p>)\s*(?:<br[^>]*>\s*)?[}\]]?/g,'$1').replace(/&lt;span class="mq-mk"&gt;\[([^\]]*)\]&lt;\/span&gt;/g,'<span class="mq-mk">[$1]</span>'));
function arg(s,i){let d=0;for(let j=i;j<s.length;j++){const c=s[j];if(c==='\\'){j++;continue}if(c==='{')d++;else if(c==='}'&&--d===0)return[s.slice(i+1,j),j+1]}return['',s.length]}
const shape=b=>/mq-choices/.test(b)?'mc':/mq-parts/.test(b)?'multi':'short';
const COURSE=t=>{const m=/^Module (\d)/.exec(t);if(m)return'm'+m[1];if(/Working Scientifically/.test(t))return'ws';if(/Year 11/.test(t))return'y11';if(/Former/.test(t))return'old';return null};
const tex=fs.readFileSync(path.join(SRC,'Problems in HSC Physics.tex'),'utf8');
// solutions and data sets, by problem id
const solAt=tex.indexOf('\\chapter{Solutions}'),dataAt=tex.indexOf('\\chapter{Simulated practice data}');
const sols=new Map(),data=new Map();
for(const blk of tex.slice(solAt).split(/\\hypertarget\{s:/).slice(1)){const id=blk.slice(0,blk.indexOf('}'));let b=blk.slice(blk.indexOf('\\par')+4).replace(/\\par\\medskip\s*$/,'').replace(/\\end\{document\}[\s\S]*/,'');sols.set(id,conv(b))}
for(const blk of tex.slice(dataAt,solAt).split(/\\hypertarget\{d:/).slice(1)){const id=blk.slice(0,blk.indexOf('}'));data.set(id,conv(blk.slice(blk.indexOf('}')+3).replace(/^[^\n]*\n/,'').replace(/\\subsection\*\{[^}]*\}/,'')))}
const qs=[];let course=null,topic=null,sub=null;
const re=/\\chapter\{([^}]*)\}|\\section\{([^}]*)\}|\\subsection\{([^}]*)\}|\\begin\{(problem|experiment)\}/g;let m;
const body=tex.slice(0,dataAt);
while((m=re.exec(body))){
  if(m[1]!=null){course=COURSE(m[1]);topic=course==='old'?'Former syllabus':null;sub=null;continue}
  if(m[2]!=null){topic=m[2].trim();sub=null;const y={Kinematics:'m1',Dynamics:'m2','Waves and Thermodynamics':'m3','Electricity and Magnetism':'m4'}[topic];if(y&&(course==='y11'||/^m[1-4]$/.test(course)))course=y;continue}
  if(m[3]!=null){sub=m[3].trim().replace(/:$/,'');continue}
  let i=re.lastIndex,a=[];for(let k=0;k<5;k++){while(/\s/.test(body[i]))i++;if(body[i]!=='{')break;const r=arg(body,i);a.push(r[0]);i=r[1]}
  if(a.length<5||!course)continue;
  const end=body.indexOf('\\end{'+m[4]+'}',i);const raw=body.slice(i,end).trim();re.lastIndex=end;
  const mk=/(\d+)\s*marks?/.exec(a[3]);
  const q={id:crypto.createHash('sha1').update('phys'+a[0]+raw).digest('hex').slice(0,12),course,topic:topic||'General',subtopic:sub,level:null,
    marks:mk?+mk[1]:null,source:a[1].trim()||null,ref:a[2].replace(/\\[a-z]+\s*/gi,'').trim()||null,oos:course==='old'||/\\oos/.test(a[3]),body:conv(raw),shape:m[4]==='experiment'?'long':null};
  if(!q.shape)q.shape=q.marks>=4?'long':shape(q.body);
  if(/^Cognito/.test(q.source||''))q.cog=1;
  if(sols.has(a[0])&&sols.get(a[0]).trim())q.sol=sols.get(a[0]);
  if(data.has(a[0]))q.data=data.get(a[0]);
  q.isExp=m[4]==='experiment';q.n=a[0];
  qs.push(q);
}
const qn=r=>{const m=/Q\s*(\d+)/.exec(r||'');return m?+m[1]:null},task=r=>{const m=/^(\d{4}\s+(?:Task\s*\d+|Trial)|M\d+L\d+ Investigation)/.exec(r||'');return m?m[1]:null};
const used=new Set(),out=[];let ex=0;
for(const e of qs.filter(q=>q.isExp)){
  const t=task(e.ref),whole=/Task\s*2|Investigation/.test(t||'')||!qn(e.ref)||/Q\s*\d+\s*-/.test(e.ref);
  const mem=qs.filter(q=>!q.isExp&&!used.has(q)&&q.source===e.source&&t&&task(q.ref)===t&&(whole||qn(q.ref)===qn(e.ref)))
    .sort((a,b)=>(qn(a.ref)||0)-(qn(b.ref)||0)||(a.ref||'').localeCompare(b.ref||''));
  mem.forEach(q=>used.add(q));used.add(e);ex++;
  const lab=q=>(q.ref||'').replace(/^.*?(Q\s*\d+.*)$/,'$1')||'';
  const body=e.body+(mem.length?'<ol class="mq-parts mq-exp">'+mem.map(q=>`<li class="mq-l" data-l="${lab(q).replace(/"/g,'')}">${q.body}${q.marks?` <span class="mq-mk">[${q.marks}]</span>`:''}</li>`).join('')+'</ol>':'');
  const sol=[e,...mem].filter(q=>q.sol).map(q=>(q===e?'':`<p><b>${lab(q)}</b></p>`)+q.sol).join('<br class="mq-pb">');
  const g={id:crypto.createHash('sha1').update('exp'+e.id).digest('hex').slice(0,12),course:'ws',topic:'Investigations',subtopic:e.topic,level:null,
    marks:mem.reduce((s,q)=>s+(q.marks||0),e.marks||0)||null,source:e.source,ref:t||e.ref,oos:false,body,shape:'exp',title:'Experiment'};
  if(sol)g.sol=sol;const d=[e,...mem].find(q=>q.data);if(d)g.data=d.data;if(e.cog)g.cog=1;
  out.push(g);
  const home=/^m[1-8]$/.test(e.course)?e.course:(mem.find(q=>/^m[1-8]$/.test(q.course))||{}).course;
  if(home)out.push(Object.assign({},g,{id:g.id+'m',dup:g.id,course:home,topic:(e.course===home?e:mem.find(q=>q.course===home)).topic,subtopic:'Investigations',inv:1}));
}
for(const q of qs){delete q.isExp;delete q.n}
qs.splice(0,qs.length,...qs.filter(q=>!used.has(q)),...out);
console.log('experiments',ex,'questions folded in',used.size-ex);
// an edited question keeps the id it had (matched by course, source and number, in order), so ticks and flags stay with it
{let old=[];try{old=JSON.parse(fs.readFileSync(path.join(OUT,'bank-phys.json'),'utf8')).questions}catch(_){}
  const now=new Set(qs.map(q=>q.id)),was=new Set(old.map(q=>q.id)),key=q=>[q.course,q.topic,q.source,q.ref].join('|'),gone=new Map(),to=new Map();let n=0;
  for(const q of old)if(!now.has(q.id))gone.set(key(q),(gone.get(key(q))||[]).concat(q.id));
  for(const q of qs)if(!was.has(q.id)){const a=gone.get(key(q));if(a&&a.length){to.set(q.id,a.shift());n++}}
  for(const q of qs){if(to.has(q.id))q.id=to.get(q.id);if(q.dup&&to.has(q.dup))q.dup=to.get(q.dup)}
  console.log('edited questions that kept their id',n)}
// the solutions go in a file of their own (a third of the bank): the page fetches them once questions are on screen
const solMap={};fs.writeFileSync(path.join(OUT,'bank-phys.json'),JSON.stringify({v:1,subject:'physics',questions:qs.map(q=>{if(!q.sol)return q;const{sol,...r}=q;solMap[q.id]=sol;return{...r,s:1}})}));
fs.writeFileSync(path.join(OUT,'bank-phys-sol.json'),JSON.stringify(solMap));
// theory: chapter = module, section = lesson
const T=fs.readFileSync(path.join(SRC,'Cognito theory','Cognito HSC Physics - Homework Theory.tex'),'utf8');
// the lesson text as real paragraphs, with dot points, examples and tips set apart
const tidy=h=>{h=h.replace(/\{\\centering\s*/g,'').replace(/(\$[^$]*\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\])|(^|[\s>])[{}](?=[\s<]|$)/g,(m,x,p)=>x||p).replace(/\\par\b/g,'');
  h=h.split(/<br class="mq-pb">|(?=<h4 class="mq-h">)|(?<=<\/h4>)|(?=<ol\b|<p class="mq-img"|<p class="mq-fig"|<div class="mq-c"|<table)|(?<=<\/ol>|<\/div>|<\/table>|<\/p>)/).map(x=>x.trim()).filter(Boolean)
    .map(x=>/^<(h4|ol|p|div|table)\b/.test(x)?x:'<p>'+x.replace(/^(<br>\s*)+|(\s*<br>)+$/g,'')+'</p>').join('');
  h=sidebars(h);
  return h.replace(/<p><b>DOT POINT ([\d.]+):?<\/b>:?\s*/g,'<p class="mq-dp"><span class="mq-tag">Dot point $1</span>')
    .replace(/<h4 class="mq-h">\s*(Examples?|Tips?|Notes?|Important|Remember|Hints?)\s*[.:]?\s*<\/h4>\s*<p>/gi,(_,k)=>'<p><b>'+k.replace(/s$/i,'').toUpperCase()+':</b> ')
    .replace(/<p><b>(EXAMPLE|TIP|NOTE|IMPORTANT|REMEMBER|HINT)S?\s*[:.]?<\/b>\s*[:.]?\s*/gi,(_,k)=>'<p class="mq-call mq-'+k.toLowerCase()+'"><span class="mq-tag">'+k[0]+k.slice(1).toLowerCase()+'</span>')
    .replace(/(\$[^$]*\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\])|_{4,}|(?:\\_){4,}/g,(m,x)=>x?mathBlanks(x.replace(/(?:\\_){4,}/g,'\\underline{\\hspace{3em}}')):'<span class="mq-blank"></span>').replace(/<p>\s*<\/p>/g,'')};
/* a blank inside inline maths ("$v = \underline{\hspace{3em}}$") becomes a box the student can type in: the maths is split
   around it, as long as every piece keeps its braces balanced */
function mathBlanks(x){if(!/^\$[^$]*\$$/.test(x)||!/\\underline\{\\hspace\{[^}]*\}\}/.test(x))return x;
  const parts=x.slice(1,-1).split(/\\underline\{\\hspace\{[^}]*\}\}/),ok=parts.every(t=>(t.match(/\{/g)||[]).length===(t.match(/\}/g)||[]).length&&!/\\(left|right|frac|sqrt)\b/.test(t));
  if(!ok)return x;return parts.map(t=>{t=t.replace(/^\s*\\,|\\,\s*$/g,'');return t.trim()?'$'+t.trim()+'$':''}).join(' <span class="mq-blank"></span> ').trim()}
/* "\item[] \textbf{WARNING} (sidebar): ..." in the Cognito notes: margin notes in the original. Each becomes a note box
   (class mq-side), set in the right margin on wide screens and in the text on phones */
function sidebars(h){const nest=[];h=h.replace(/(<ol class="mq-bullets"><li class="mq-l"[^>]*><b>[^<]*<\/b>\s*\(sidebar\)[^<]*?)(<ol\b(?:(?!<\/?ol\b)[\s\S])*<\/ol>)/g,(_,a,o)=>a+'\u0001'+(nest.push(o)-1)+'\u0001');
  const back=x=>x.replace(/\u0001(\d+)\u0001/g,(_,i)=>nest[i].replace(/<li>/g,'<li class="mq-l" data-l="">'));
  return h.replace(/<ol class="mq-bullets">((?:(?!<\/?ol\b)[\s\S])*?\(sidebar\)[\s\S]*?)<\/ol>/g,(all,inner)=>{
  const items=inner.split(/<li\b[^>]*>/).slice(1).map(x=>back(x.replace(/<\/li>\s*$/,'').trim()));
  if(!items.length||items.some(x=>!/\(sidebar\)/.test(x)))return all;
  return items.map(x=>{const m=/^<b>([^<]*)<\/b>\s*\(sidebar\)\s*:?\s*([\s\S]*)$/.exec(x);if(!m)return '<p>'+x.replace(/\s*\(sidebar\)/,'')+'</p>';
    const lab=m[1].trim(),t=m[2].trim(),dp=/^dot point/i.test(lab);
    const tag=dp?lab.replace(/^dot point/i,'Dot point').replace(/\(CONT'D\)/i,"(cont'd)"):lab[0]+lab.slice(1).toLowerCase();
    const k=/warn/i.test(lab)?'warning':/note/i.test(lab)?'note':/tip/i.test(lab)?'tip':'note';
    const P=/<ol\b/.test(t)?'div':'p';if(P==='div')return '<div class="'+(dp?'mq-dp':'mq-call mq-'+k+' mq-side')+'"><span class="mq-tag">'+tag+'</span>'+t+'</div>';
    return dp?'<p class="mq-dp"><span class="mq-tag">'+tag+'</span>'+t+'</p>':'<p class="mq-call mq-'+k+' mq-side"><span class="mq-tag">'+tag+'</span>'+t+'</p>'}).join('')}).replace(/\u0001(\d+)\u0001/g,(_,i)=>nest[i]).replace(/<p>\s*<\/div>\s*<\/p>/g,'</div>')}
const th=[];let mod=null;const tre=/\\chapter\{([^}]*)\}|\\section\{([^}]*)\}/g;let last=null,tm;
const flush=e=>{if(last){last.html=conv(T.slice(last.at,e).replace(/\\subsection\*\{M\d\s*\|[^}]*\}/g,'').replace(/\\end\{document\}[\s\S]*/,'').replace(/\\begin\{problem\}\{[^}]*\}\{[^}]*\}\{[^}]*\}\{[^}]*\}\{[^}]*\}|\\end\{problem\}/g,''));last.html=tidy(last.html);delete last.at;th.push(last);last=null}};
while((tm=tre.exec(T))){flush(tm.index);if(tm[1]!=null){mod=tm[1].trim();continue}if(!mod)continue;
  const sec=tm[2].trim(),n=/Lesson\s*(\d+)/.exec(sec),end=T.slice(tre.lastIndex).search(/\\(chapter|section)\{/),chunk=T.slice(tre.lastIndex,end<0?undefined:tre.lastIndex+end);
  const named=/\\subsection\*\{M\d[^}]*?Lesson\s*\d+\s*:\s*([^}]+)\}/.exec(chunk),first=/\\subsection\*\{(?!M\d\s*\|)([^}]+)\}/.exec(chunk);
  const own=sec.replace(/^Lesson\s*\d+\s*:?\s*/,'').replace(/Prerequisite Homework Questions/i,'').trim();
  last={module:mod,lesson:n?+n[1]:null,title:(own||(named&&named[1].trim())||(first&&first[1].trim())||sec).replace(/^M\d[^:]*:\s*Lesson\s*\d+\s*:?\s*/,''),kind:/exam preparation/i.test(sec)?'exam':/^Booklet/.test(sec)?'booklet':'lesson',at:tre.lastIndex}}
flush(T.length);
// a 'Module exam preparation' that is only a short note about harder questions: left out
for(let i=th.length-1;i>=0;i--)if(th[i].kind==='exam')th.splice(i,1);
fs.writeFileSync(path.join(OUT,'theory.json'),JSON.stringify({v:1,lessons:th}));
console.log(require('child_process').execFileSync('python',[path.join(__dirname,'physics-new','build.py')],{encoding:'utf8'}).trim()); // the new syllabus's additions go back in
const c={};for(const q of qs)c[q.course]=(c[q.course]||0)+1;
console.log(qs.length,'questions',c,'cognito',qs.filter(q=>q.cog).length,'with solutions',qs.filter(q=>q.sol).length,'data',qs.filter(q=>q.data).length,'lessons',th.length,'missing figs',(JSON.stringify(qs)+JSON.stringify(th)).split('[Figure').length-1);
{let n=0;const used=new Set(['bank-phys.json','bank-phys-sol.json','theory.json'].flatMap(x=>fs.readFileSync(path.join(OUT,x),'utf8').match(/physics\/fig\/[^"\\]*/g)||[]));
  for(const u of used){const b=path.basename(u),o=path.join(FIG,b);if(!fs.existsSync(o)&&from.has(b)){fs.copyFileSync(from.get(b),o);n++}}console.log('pictures copied',n)}
