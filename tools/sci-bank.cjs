/* Builds <subject>/bank-<subject>.json and its solutions from a "Problems in HSC …" book (Biology now, Chemistry when it comes).
   Pictures come first: tools/sci/photos.py and tools/sci/bank-figs.py.   node tools/sci-bank.cjs bio "<Problems in HSC Biology.tex>" */
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const [SUB,SRC]=process.argv.slice(2),{htmlOf}=require(path.join(__dirname,'../../main-wt/tools/maths-bank.cjs')),{expand,arg:arg2}=require('./sci/ce.cjs');
const OUT=path.join(__dirname,'..',SUB),FIG=path.join(OUT,'fig'),figs=new Map();for(const f of fs.readdirSync(FIG))figs.set(f.replace(/\.[a-z]+$/i,''),f);
const Y11={bio:{'Cells as the Basis of Life':'m1','Organisation of Living Things':'m2','Biological Diversity':'m3','Ecosystem Dynamics':'m4'},chem:{'Properties and Structure of Matter':'m1','Introduction to Quantitative Chemistry':'m2','Reactive Chemistry':'m3','Drivers of Reactions':'m4'}}[SUB];
const arg=arg2,unwrap=(t,c)=>{let i;while((i=t.indexOf('\\'+c+'{'))>=0){const o=arg(t,i+c.length+1),b=arg(t,o[1]);t=t.slice(0,i)+b[0]+t.slice(b[1])}return t};
const inner=(t,c,f)=>{let i=0;while((i=t.indexOf('\\'+c+'{',i))>=0){const a=arg(t,i+c.length+1),x=f(a[0]);t=t.slice(0,i)+x+t.slice(a[1])}return t};
const SYM=[[/\\textthreequarters(\{\})?/g,'¾'],[/\\textonehalf(\{\})?/g,'½'],[/\\textonequarter(\{\})?/g,'¼'],[/\\textmu(\{\})?/g,'µ'],[/\\textdegree(\{\})?/g,'°'],[/\\textbullet(\{\})?/g,'•'],[/\\textquotedbl(\{\})?/g,'"'],[/\\textbackslash(\{\})?/g,'\\backslash '],[/\\allowbreak(\{\})?/g,''],[/\\textrightarrow(\{\})?/g,'→']];
const lost=new Set();
function conv(t){
  t=t.replace(/(?<!\\)%.*$/gm,'');for(const[a,b]of SYM)t=t.replace(a,b);
  for(const c of['adjustbox','resizebox','parbox','colorbox','raisebox'])t=unwrap(t,c);for(const c of['fbox','uline','shortstack','textcircled'])t=inner(t,c,x=>c==='uline'?'\\underline{'+x+'}':c==='shortstack'?x.replace(/\\\\/g,' '):c==='textcircled'?'('+x+')':x);
  t=inner(t,'textcolor',()=>'');t=inner(t,'textsuperscript',x=>'$^{\\text{'+x.replace(/\$/g,'')+'}}$');t=inner(t,'textsubscript',x=>'$_{\\text{'+x.replace(/\$/g,'')+'}}$');
  t=t.replace(/\\dotfill/g,' ____ ').replace(/\\hspace\*?\{[^}]*\}|\\vspace\*?\{[^}]*\}|\\rule(\[[^\]]*\])?\{[^}]*\}\{[^}]*\}/g,' ').replace(/\\textbar(\{\})?/g,'|').replace(/\\phantom\{[^}]*\}/g,' ').replace(/\\tikz\\draw\[[^\]]*\]\(0,0\)--[^;]*;/g,'▲').replace(/\\tikz\\draw\[[^\]]*\]\(0,0\)rectangle[^;]*;/g,'■').replace(/\\tikz\\draw\[[^\]]*\]\(0,0\)circle[^;]*;/g,'●').replace(/\\cline\{[^}]*\}/g,'').replace(/\\newline\b/g,'\u0002').replace(/\\(ldots|dots)\{\}/g,'\\$1 ').replace(/\\(small|footnotesize|itshape|raggedright|arraybackslash)\b/g,'').replace(/\\checkmark\b/g,'✓');
  t=t.replace(/\$✓\$/g,'✓').replace(/\{\\centering\s*([\s\S]*?)\\par\s*\}/g,'\n\n$1\n\n').replace(/\\pfigfile\{([^}]*)\}/g,'\\includegraphics{$1}').replace(/\{?\\input\{fig\/([^}]*?)\.tikz(?:\.tex)?\}\}?/g,'\\includegraphics{$1}');
  t=t.replace(/\\(?:sub)*section\*?\{([^{}]*)\}|\\paragraph\*?\{([^{}]*)\}/g,(_,x,y)=>'\n\n\\textbf{§§'+(x||y)+'}\n\n').replace(/\\(pbtn|backbtn)\{[^}]*\}(\{[^}]*\})?/g,'').replace(/\\mk\{([^}]*)\}/g,'\u0003$1\u0004').replace(/\\hypertarget\{[^}]*\}\{\}/g,'');
  t=inner(t,'ensuremath',x=>'$'+x+'$');t=inner(t,'footnote',x=>' ('+x+')');
  // a table inside a table's cell: its rows on lines of their own
  t=t.replace(/\$?\\left\.\\begin\{tabular\}\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}([\s\S]*?)\\end\{tabular\}\\right\\\}\$?/g,(_,b)=>b.replace(/\\\\/g,'\u0002'));
  for(let k=0,w='';k<60&&w!==t;k++)w=t,t=t.replace(/(\\begin\{tabular\}(?:\[[^\]]*\])?\{(?:[^{}]|\{[^{}]*\})*\}(?:(?!\\(?:begin|end)\{tabular\})[\s\S])*)\\begin\{tabular\}(?:\[[^\]]*\])?\{(?:[^{}]|\{[^{}]*\})*\}((?:(?!\\(?:begin|end)\{tabular\})[\s\S])*)\\end\{tabular\}/g,(_,a,b)=>a+b.replace(/\\hline/g,'').replace(/\\\\(\[[^\]]*\])?/g,'\u0002').replace(/(?<!\\)&/g,' \u00a0 '));
  {let i;while((i=t.search(/\\multicolumn\{/))>=0){const n=arg(t,i+12),s=arg(t,n[1]),x=arg(t,s[1]);t=t.slice(0,i)+'\u0005'+n[0]+'\u0006'+x[0]+t.slice(x[1])}} // a cell across n columns
  t=expand(t);
  return htmlOf(t,{drawing:()=>null,included:n=>{if(figs.has(n))return SUB+'/fig/'+figs.get(n);lost.add(n);return null}})
    .replace(/<b>§§([\s\S]*?)<\/b>/g,'<h4 class="mq-h">$1</h4>').replace(/\u0002/g,'<br>').replace(/<td>\s*\u0005(\d+)\u0006/g,'<td colspan="$1">').replace(/\u0005\d+\u0006/g,'').replace(/\u0003([^\u0004]*)\u0004/g,' <span class="mq-mk">[$1]</span>').replace(/\\multi(?:column|row)\{[^}]*\}\{[^}]*\}\{((?:[^{}]|\{[^{}]*\})*)\}/g,'$1');
}
const shape=b=>/mq-choices/.test(b)?'mc':/mq-parts/.test(b)?'multi':'short';
const tex=fs.readFileSync(SRC,'utf8'),solAt=tex.indexOf('\\chapter{Solutions}'),body=tex.slice(tex.indexOf('\\begin{document}'),solAt);
const sols=new Map();for(const b of tex.slice(solAt).split(/\\hypertarget\{s:/).slice(1)){const id=b.slice(0,b.indexOf('}'));sols.set(id,conv(b.slice(b.indexOf('\\par')+4).replace(/\\par\\medskip\s*(\\(sub)*section\*?\{[^}]*\}\s*)*$/,'').replace(/\\end\{document\}[\s\S]*/,'')))}
const qs=[],re=/\\chapter\*?\{([^}]*)\}|\\(section|subsection|subsubsection)\{|\\begin\{(problem|experiment)\}/g;let m,course=null,topic=null,sub=null,note=0;const plain=s=>s.replace(/\\[a-zA-Z]+\s*/g,'').replace(/[{}$]/g,'').replace(/--/g,'–').replace(/\s+/g,' ').trim();
while((m=re.exec(body))){
  if(m[1]!=null){const c=/^Module (\d)/.exec(m[1]);course=c?'m'+c[1]:/Working Sci/.test(m[1])?'ws':/Year 11/.test(m[1])?'y11':/Former/.test(m[1])?'old':null;topic=course==='old'?'Former syllabus':course==='ws'?'Working Scientifically':null;sub=null;continue}
  if(m[2]){const a=arg(body,re.lastIndex-1);re.lastIndex=a[1];const x=plain(a[0]).replace(/:$/,'');if(m[2]==='section'){topic=x;sub=null;if(Y11[x])course=Y11[x]}else if(m[2]==='subsection')sub=x;continue}
  let i=re.lastIndex,a=[];for(let k=0;k<5;k++){while(/\s/.test(body[i]))i++;const r=arg(body,i);a.push(r[0]);i=r[1]}if(!course)continue;
  const end=body.indexOf('\\end{'+m[3]+'}',i),raw=body.slice(i,end).trim();re.lastIndex=end;
  const mk=/(\d+)\s*marks?/.exec(a[3]),q={id:crypto.createHash('sha1').update(SUB+a[1]+a[2]+raw).digest('hex').slice(0,12),course,topic:topic||'General',subtopic:sub,level:null,marks:mk?+mk[1]:null,source:plain(a[1])||null,ref:plain(a[2])||null,oos:course==='old'||/oos/.test(a[3]),body:conv(raw)};
  if(m[3]==='experiment'){q.title='Experiment';q.shape='exp'}else{q.shape=shape(q.body);if(q.marks>=4)q.shape='long'}
  if(sols.has(a[0])&&sols.get(a[0]).trim())q.sol=sols.get(a[0]);qs.push(q)}
const seen=new Map();for(const q of qs){const n=seen.get(q.id)||0;seen.set(q.id,n+1);if(n)q.id=crypto.createHash('sha1').update(q.id+n).digest('hex').slice(0,12)}
// an edited question keeps the id it had (matched by module, source and number), so ticks and flags stay with it
{let old=[];const F=path.join(OUT,`bank-${SUB}.json`);try{old=JSON.parse(fs.readFileSync(F,'utf8')).questions}catch(_){}const now=new Set(qs.map(q=>q.id)),was=new Set(old.map(q=>q.id)),key=q=>[q.course,q.source,q.ref].join('|'),gone=new Map();
  for(const q of old)if(!now.has(q.id))gone.set(key(q),(gone.get(key(q))||[]).concat(q.id));for(const q of qs)if(!was.has(q.id)){const g=gone.get(key(q));if(g&&g.length){q.id=g.shift();note++}}
  const S={};fs.writeFileSync(F,JSON.stringify({v:1,subject:SUB,questions:qs.map(q=>{if(!q.sol)return q;const{sol,...r}=q;S[q.id]=sol;return{...r,s:1}})}));fs.writeFileSync(path.join(OUT,`bank-${SUB}-sol.json`),JSON.stringify(S))}
const c={},l={};for(const q of qs){c[q.course]=(c[q.course]||0)+1}const all=qs.map(q=>q.body+(q.sol||'')).join('\n').replace(/\$[^$]*\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)/g,'');for(const x of all.match(/\\[a-zA-Z]+/g)||[])l[x]=(l[x]||0)+1;
console.log(qs.length,'questions',c,'solutions',qs.filter(q=>q.sol).length,'kept ids',note,'pictures missing',lost.size,[...lost].slice(0,6),'\nLaTeX left over',l);
