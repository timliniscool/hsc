/* Builds physics/bank-phys.json, physics/theory.json and copies physics/fig/ from the Physics book and the Cognito
   theory notes. Reuses the maths converter (RecallHSC tools/maths-bank.cjs htmlOf).
   node tools/physics-bank.cjs "<Problems in HSC Physics folder>" [path to maths-bank.cjs] */
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const SRC=process.argv[2],MB=process.argv[3]||path.join(__dirname,'../../main-wt/tools/maths-bank.cjs');
const {htmlOf}=require(path.resolve(MB));
const OUT=path.join(__dirname,'../physics'),FIG=path.join(OUT,'fig');fs.mkdirSync(FIG,{recursive:true});
const figs=new Map();
for(const d of [path.join(SRC,'fig'),path.join(SRC,'Cognito theory','fig')])if(fs.existsSync(d))for(const f of fs.readdirSync(d)){
  if(!/\.(jpe?g|png|svg|webp)$/i.test(f))continue;figs.set(f.replace(/\.[a-z]+$/i,''),f);const o=path.join(FIG,f);if(!fs.existsSync(o))fs.copyFileSync(path.join(d,f),o)}
const unwrap=(t,c)=>{t=t.replace(/\\underline\{((?:[^{}]|\{[^{}]*\})+)\}/g,(m,x)=>/\{/.test(x)?'\\underline{'+x.replace(/\\text(bf|it)\{([^{}]*)\}/g,'$2')+'}':m);return unwrap0(t,c)};const unwrap0=(t,c)=>{let i;while((i=t.indexOf('\\'+c+'{'))>=0){const o=arg(t,i+c.length+1),b=arg(t,o[1]);t=t.slice(0,i)+b[0]+t.slice(b[1])}return t};
const conv=t=>htmlOf(unwrap(unwrap(t,'adjustbox'),'resizebox').replace(/\\pfigfile\{([^}]*)\}/g,'\\includegraphics{$1}').replace(/\\uline\{/g,'\\underline{').replace(/\{?\\input\{tikz\/[^}]*\}\}?/g,'\\diagram{diagram not shown yet}').replace(/\\underline\{\s*(?:\\(?:hspace|vspace|phantom)\*?\{[^}]*\}|~|\\quad|\\qquad|\s)*\}|\\rule\{[^}]*\}\{[^}]*\}/g,'\\_\\_\\_\\_\\_\\_\\_\\_')
  .replace(/\\(?:sub)*section\*?\{([^{}]*)\}|\\paragraph\*?\{([^{}]*)\}/g,(_,x,y)=>'\n\n\\textbf{§§'+(x||y)+'}\n\n').replace(/\\textsuperscript\{([^{}]*)\}/g,'$^{$1}$').replace(/\\textdegree\b/g,'°').replace(/\\o\b/g,'ø').replace(/\\AA\b/g,'Å')
  .replace(/\\textcolor\{[^}]*\}\{/g,'{').replace(/\\fbox\{/g,'{').replace(/\\relax\b/g,'').replace(/\\cline\{[^}]*\}/g,'')
  .replace(/\\(pbtn|backbtn)\{[^}]*\}(\{[^}]*\})?/g,'').replace(/\\mk\{([^}]*)\}/g,' <span class="mq-mk">[$1]</span>').replace(/\\hypertarget\{[^}]*\}\{\}/g,''),
  {drawing:()=>null,included:n=>figs.has(n)?'physics/fig/'+figs.get(n):null}).replace(/<b>§§([\s\S]*?)<\/b>/g,'<h4 class="mq-h">$1</h4>').replace(/[{\[]\s*(<p class="mq-fig">[^<]*<\/p>)\s*(?:<br[^>]*>\s*)?[}\]]?/g,'$1').replace(/&lt;span class="mq-mk"&gt;\[([^\]]*)\]&lt;\/span&gt;/g,'<span class="mq-mk">[$1]</span>');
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
  if(m[2]!=null){topic=m[2].trim();sub=null;continue}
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
  qs.push(q);
}
fs.writeFileSync(path.join(OUT,'bank-phys.json'),JSON.stringify({v:1,subject:'physics',questions:qs}));
// theory: chapter = module, section = lesson
const T=fs.readFileSync(path.join(SRC,'Cognito theory','Cognito HSC Physics - Homework Theory.tex'),'utf8');
const th=[];let mod=null;const tre=/\\chapter\{([^}]*)\}|\\section\{([^}]*)\}/g;let last=null,tm;
const flush=e=>{if(last){last.html=conv(T.slice(last.at,e).replace(/\\subsection\*\{M\d\s*\|[^}]*\}/g,'').replace(/\\end\{document\}[\s\S]*/,'').replace(/\\begin\{problem\}\{[^}]*\}\{[^}]*\}\{[^}]*\}\{[^}]*\}\{[^}]*\}|\\end\{problem\}/g,''));delete last.at;th.push(last);last=null}};
while((tm=tre.exec(T))){flush(tm.index);if(tm[1]!=null){mod=tm[1].trim();continue}if(!mod)continue;
  const sec=tm[2].trim(),n=/Lesson\s*(\d+)/.exec(sec),end=T.slice(tre.lastIndex).search(/\\(chapter|section)\{/),chunk=T.slice(tre.lastIndex,end<0?undefined:tre.lastIndex+end);
  const named=/\\subsection\*\{M\d[^}]*?Lesson\s*\d+\s*:\s*([^}]+)\}/.exec(chunk),first=/\\subsection\*\{(?!M\d\s*\|)([^}]+)\}/.exec(chunk);
  const own=sec.replace(/^Lesson\s*\d+\s*:?\s*/,'').replace(/Prerequisite Homework Questions/i,'').trim();
  last={module:mod,lesson:n?+n[1]:null,title:own||(named&&named[1].trim())||(first&&first[1].trim())||sec,kind:/exam preparation/i.test(sec)?'exam':/Prerequisite Homework/i.test(sec)?'homework':/^Booklet/.test(sec)?'booklet':'lesson',at:tre.lastIndex}}
flush(T.length);
fs.writeFileSync(path.join(OUT,'theory.json'),JSON.stringify({v:1,lessons:th}));
const c={};for(const q of qs)c[q.course]=(c[q.course]||0)+1;
console.log(qs.length,'questions',c,'cognito',qs.filter(q=>q.cog).length,'with solutions',qs.filter(q=>q.sol).length,'data',qs.filter(q=>q.data).length,'lessons',th.length,'missing figs',(JSON.stringify(qs)+JSON.stringify(th)).split('[Figure').length-1);
