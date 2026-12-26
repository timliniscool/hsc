/* Builds <subject>/bank-<subject>.json and its solutions from a "Problems in HSC …" book (Biology now, Chemistry when it comes).
   Pictures come first: tools/sci/photos.py and tools/sci/bank-figs.py.   node tools/sci-bank.cjs bio "<Problems in HSC Biology.tex>" */
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const [SUB,SRC]=process.argv.slice(2),{htmlOf}=require(path.join(__dirname,'../../main-wt/tools/maths-bank.cjs')),{expand,ce,arg:arg2}=require('./sci/ce.cjs');
const OUT=path.join(__dirname,'..',SUB),FIG=path.join(OUT,'fig'),figs=new Map();for(const f of fs.readdirSync(FIG))figs.set(f.replace(/\.[a-z]+$/i,''),f);
const Y11={bio:{'Cells as the Basis of Life':'m1','Organisation of Living Things':'m2','Biological Diversity':'m3','Ecosystem Dynamics':'m4'},chem:{'Properties and Structure of Matter':'m1','Introduction to Quantitative Chemistry':'m2','Reactive Chemistry':'m3','Drivers of Reactions':'m4'}}[SUB];
const arg=arg2,unwrap=(t,c)=>{let i;while((i=t.indexOf('\\'+c+'{'))>=0){const o=arg(t,i+c.length+1),b=arg(t,o[1]);t=t.slice(0,i)+b[0]+t.slice(b[1])}return t};
const inner=(t,c,f)=>{let i=0;while((i=t.indexOf('\\'+c+'{',i))>=0){const a=arg(t,i+c.length+1),x=f(a[0]);t=t.slice(0,i)+x+t.slice(a[1])}return t};
const SYM=[[/\\textthreequarters(\{\})?/g,'¾'],[/\\textonehalf(\{\})?/g,'½'],[/\\textonequarter(\{\})?/g,'¼'],[/\\textmu(\{\})?/g,'µ'],[/\\textdegree(\{\})?/g,'°'],[/\\textbullet(\{\})?/g,'•'],[/\\textquotedbl(\{\})?/g,'"'],[/\\textbackslash(\{\})?/g,'\u0007'],[/\\allowbreak(\{\})?/g,''],[/\\textrightarrow(\{\})?/g,'→']];
// f on everything outside the maths
const outside=(t,f)=>t.replace(/(<span class="mq-usd">\$<\/span>|\\begin\{(?:align|equation|gather)\*?\}[^]*?\\end\{(?:align|equation|gather)\*?\}|\\\[(?:\\\\|[^])*?\\\]|\\\((?:\\\\|[^])*?\\\)|\$(?:\\[^]|[^$\\])*\$)|\\\\|\\[{}$]|[^\\$<]+|[^]/g,(m,x)=>x?m:f(m));
const lost=new Set();
// an ampersand written in a table (Goods \& Services) is a letter there, not the edge of a column: hidden from the converter, then put back
function conv(t){return conv0(t.replace(/(?<!\\)\\&/g,'\ue026')).replace(/\ue026/g,'&amp;')}
function conv0(t){
  t=t.replace(/(?<!\\)%.*$/gm,'');for(const[a,b]of SYM)t=t.replace(a,b);
  for(const c of['adjustbox','resizebox','parbox','colorbox','raisebox'])t=unwrap(t,c);for(const c of['fbox','uline','shortstack','textcircled'])t=inner(t,c,x=>c==='uline'?'\\underline{'+x+'}':c==='shortstack'?x.replace(/\\\\/g,' '):c==='textcircled'?'('+x+')':x);
  t=inner(t,'textcolor',()=>'');t=inner(t,'phantom',()=>' ');t=inner(t,'textsuperscript',x=>'$^{\\text{'+x.replace(/\$/g,'')+'}}$');t=inner(t,'textsubscript',x=>'$_{\\text{'+x.replace(/\$/g,'')+'}}$');
  t=t.replace(/\\dotfill/g,' ____ ').replace(/\\hspace\*?\{[^}]*\}|\\vspace\*?\{[^}]*\}|\\rule(\[[^\]]*\])?\{[^}]*\}\{[^}]*\}/g,' ').replace(/\\textbar(\{\})?/g,'|').replace(/\\tikz\\draw\[[^\]]*\]\(0,0\)--[^;]*;/g,'▲').replace(/\\tikz\\draw\[[^\]]*\]\(0,0\)rectangle[^;]*;/g,'■').replace(/\\tikz\\draw\[[^\]]*\]\(0,0\)circle[^;]*;/g,'●').replace(/\\cline\{[^}]*\}/g,'').replace(/\\newline\b/g,'\u0002').replace(/\\(ldots|dots)\{\}/g,'\\$1 ').replace(/\\(small|footnotesize|itshape|raggedright|arraybackslash)\b/g,'').replace(/\\checkmark\b/g,'✓');
  t=t.replace(/\$✓\$/g,'✓').replace(/\{\\centering\s*([\s\S]*?)\\par\s*\}/g,'\n\n$1\n\n').replace(/\\pfigfile\{([^}]*)\}/g,'\\includegraphics{$1}').replace(/\{?\\input\{fig\/([^}]*?)\.tikz(?:\.tex)?\}\}?/g,'\\includegraphics{$1}');
  t=t.replace(/\\(?:sub)*section\*?\{([^{}]*)\}|\\paragraph\*?\{([^{}]*)\}/g,(_,x,y)=>'\n\n\\textbf{§§'+(x||y)+'}\n\n').replace(/\\(pbtn|backbtn)\{[^}]*\}(\{[^}]*\})?/g,'').replace(/\\mk\{([^}]*)\}/g,'\u0003$1\u0004').replace(/\\hypertarget\{[^}]*\}\{\}/g,'');
  t=inner(t,'footnote',x=>' ('+x+')');
  // a table inside a table's cell: its rows on lines of their own
  t=t.replace(/\$?\\left\.\\begin\{tabular\}\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}([\s\S]*?)\\end\{tabular\}\\right\\\}\$?/g,(_,b)=>b.replace(/\\\\/g,'\u0002'));
  for(let k=0,w='';k<60&&w!==t;k++)w=t,t=t.replace(/(\\begin\{tabular\}(?:\[[^\]]*\])?\{(?:[^{}]|\{[^{}]*\})*\}(?:(?!\\(?:begin|end)\{tabular\})[\s\S])*)\\begin\{tabular\}(?:\[[^\]]*\])?\{(?:[^{}]|\{[^{}]*\})*\}((?:(?!\\(?:begin|end)\{tabular\})[\s\S])*)\\end\{tabular\}/g,(_,a,b)=>a+b.replace(/\\hline/g,'').replace(/\\\\(\[[^\]]*\])?/g,'\u0002').replace(/(?<!\\)&/g,' \u00a0 '));
  {let i;while((i=t.search(/\\multicolumn\{/))>=0){const n=arg(t,i+12),s=arg(t,n[1]),x=arg(t,s[1]);t=t.slice(0,i)+'\u0005'+n[0]+'\u0006'+x[0]+t.slice(x[1])}} // a cell across n columns
  t=expand(t);
  // a formula inside a formula, and a raised sign with nothing before it
  t=t.replace(/\\\[([\s\S]*?)\\\]/g,(m,x)=>/\$/.test(x)&&!/\\text\{[^}]*\$/.test(x)?'\\['+x.replace(/\$/g,'')+'\\]':m).replace(/(\\[,;:! ]|~)\s*\^/g,'$1{}^').replace(/\\text\{\^\{\\circ\}C\}/g,'{}^{\\circ}\\text{C}');
  // braces: the printed ones are kept, the ones that only group are not
  t=outside(t,x=>x==='\\{'?'\u000e':x==='\\}'?'\u000f':x);
  return htmlOf(t,{drawing:()=>null,included:n=>{if(figs.has(n))return SUB+'/fig/'+figs.get(n);lost.add(n);return null}})
    .replace(/^[^]*$/,h=>outside(h,x=>x.replace(/[{}]|\[-?\d*\.?\d+(?:pt|mm|em|ex)\]/g,'').replace(/\u000e/g,'{').replace(/\u000f/g,'}')))
    .replace(/<b>§§([\s\S]*?)<\/b>/g,'<h4 class="mq-h">$1</h4>').replace(/\u0007/g,'&#92;').replace(/\u0002/g,'<br>').replace(/<td>\s*\u0005(\d+)\u0006/g,'<td colspan="$1">').replace(/\u0005\d+\u0006/g,'').replace(/\u0003([^\u0004]*)\u0004/g,' <span class="mq-mk">[$1]</span>').replace(/\\multi(?:column|row)\{[^}]*\}\{[^}]*\}\{((?:[^{}]|\{[^{}]*\})*)\}/g,'$1');
}
const shape=b=>/mq-choices/.test(b)?'mc':/mq-parts/.test(b)?'multi':'short';
// structural formulas and reaction schemes set in the running text become pictures: named by what they say, drawn by tools/sci/inline-figs.py
const drawn=new Map();
function inlineFigs(t){
  const opt=(i)=>{while(t[i]==='['){let d=0,k=i;for(;k<t.length;k++){if(t[k]==='[')d++;else if(t[k]===']'&&!--d)break}i=k+1}return i};
  const put=(a,b)=>{const x=t.slice(a,b),n='cf-'+crypto.createHash('sha1').update(x).digest('hex').slice(0,10);drawn.set(n,x);t=t.slice(0,a)+'\\includegraphics{'+n+'}'+t.slice(b);return a+20+n.length};
  let i=0;while((i=t.indexOf('\\schemestart',i))>=0){const e=t.indexOf('\\schemestop',i);if(e<0)break;i=put(i,e+11)}
  for(const c of['chemname','chemfig']){i=0;while((i=t.indexOf('\\'+c,i))>=0){let k=opt(i+c.length+1);if(t[k]==='*')k++;if(t[k]!=='{'){i+=5;continue}k=arg(t,k)[1];if(c==='chemname')k=arg(t,k)[1];const p=/^\s*\\polymerdelim\[[^\]]*(?:\[\][^\]]*)?\]\{\w+\}\{\w+\}/.exec(t.slice(k));if(p)k+=p[0].length;i=put(i,k)}}
  return t}
function prep(t){t=t.replace(/\\mk\{(\d*)\\\(\\frac\{1\}\{2\}\\\)\}/g,'\\mk{$1½}').replace(/(\\resizebox\{[^}]*\})\{!\}/g,'$1').replace(/\\([\^'`"~])(?:\{([a-zA-Z])\}|([a-zA-Z]))/g,(m,a,x,y)=>((x||y)+{'^':'\u0302',"'":'\u0301','`':'\u0300','"':'\u0308','~':'\u0303'}[a]).normalize('NFC'));t=unwrap(t,'textsf');t=t.replace(/\\xrightarrow\[\\ce/g,'\\xrightarrow[\\,\\ce');
  t=t.replace(/\\definecolor\{[^}]*\}\{[^}]*\}\{[^}]*\}|\\color\{[^}]*\}|\\addtocounter\{[^}]*\}\{[^}]*\}/g,'').replace(/\*\{(\d+)\}\{((?:[^{}]|\{[^{}]*\})*)\}/g,(_,n,x)=>x.repeat(+n)).replace(/\\begin\{description\}([\s\S]*?)\\end\{description\}/g,(_,x)=>x.replace(/\\item\[([^\]]*)\]/g,'\n\n$1. '))
    .replace(/\\tikz\[baseline=\(a\.base\)\]\{\\node\[inner sep=0pt\]\(a\)\{\\\(([\s\S]*?)\\\)\};\\draw[^;]*;\}/g,'\\cancel{$1}').replace(/\\fbox\{\\\(\\ ([A-Z])\\ \\\)\}/g,(m,x,i)=>/\\\[[^\]]*$/.test(t.slice(Math.max(0,i-160),i))||/alcohol/.test(t.slice(Math.max(0,i-60),i))?'\\boxed{'+x+'}':m);
  t=t.replace(/\\\(((?:(?!\\\))[\s\S])*)\\\)|\\\[((?:(?!\\\])[\s\S])*)\\\]/g,m=>m.replace(/\\\$/g,'\\text{\\textdollar}').replace(/\u00a0/g,' '));
  let i;while((i=t.search(/\\texorpdfstring\{/))>=0){const a=arg(t,i+15),b=arg(t,a[1]);t=t.slice(0,i)+(/\\\(|\$/.test(a[0])?b[0][0].toUpperCase()+b[0].slice(1).replace(/, (for example|including but not limited to):?$/,''):a[0])+t.slice(b[1])}
  t=t.replace(/\\typeout\{[^}]*\}/g,'').replace(/\\begin\{multicols\}\{\d\}|\\end\{multicols\}/g,'').replace(/\\shortstack\[[a-z]\]/g,'\\shortstack').replace(/\{\\([oO])\}|\\([oO])(?:\{\}|\s+|(?![a-zA-Z]))/g,(_,a,b)=>(a||b)==='o'?'ø':'Ø')
    .replace(/\\mbox\b/g,'\\text').replace(/\\verb\|[^|]*\|/g,'').replace(/\{@\{\}([lcr]+)@\{\}\}/g,'{$1}').replace(/\\parbox(\[[^\]]*\])+/g,'\\parbox').replace(/\$\^\{?\\circ\}?\$|\\\(\^\{?\\circ\}?\\\)/g,'°');
  // chemistry inside a labelled formula, and an equation lined up at its arrow
  for(const c of['underset','overset'])for(let i=0;(i=t.indexOf('\\'+c+'{',i))>=0;i+=9){const a=arg(t,i+c.length+1);if(t[a[1]]!=='{')continue;const b=arg(t,a[1]);if(b[0].includes('\\ce{')){let x=b[0],k;while((k=x.indexOf('\\ce{'))>=0){const z=arg(x,k+3);x=x.slice(0,k)+ce(z[0])+x.slice(z[1])}t=t.slice(0,a[1])+'{'+x+'}'+t.slice(b[1])}}
  t=t.replace(/\\ce\{((?:[^{}]|\{[^{}]*\})*?)\s*&\s*((?:[^{}]|\{[^{}]*\})*)\}/g,'\\ce{$1} & \\ce{$2}');if(SUB==='chem')t=inlineFigs(t).replace(/(?:\\[(\[]|\$)\s*\\left\s*\[\s*(\\includegraphics\{[^}]*\})\s*\\right\s*\](\S*?)\s*(?:\\[)\]]|\$)/g,(_,p,x)=>'[ '+p+' ]'+(x?'\\({}'+x+'\\)':''));
  t=t.replace(/\\setchemfig\{[^{}]*\}/g,'').replace(/\\tikz(\[[^\]]*\])?(\{((?:\\(?:draw|filldraw|fill)[^;]*;\s*)+)\}|\\(?:draw|filldraw|fill)[^;]*;)/g,(m,_,w)=>/circle/.test(m)?(w||m).split(';').filter(x=>/circle/.test(x)).map(x=>/fill/.test(x)?'●':'○').join(''):m);
  for(const c of['figin','rotatebox','pfigtall'])t=c==='rotatebox'?unwrap(t,c):inner(t,c,x=>/^[\w./ -]+\.(png|jpe?g)$/.test(x.trim())?'\\includegraphics{'+x.trim()+'}':x);
  const U={kilo:'k',joule:'J',kelvin:'K',milli:'m',mole:'mol',litre:'L',per:'/',celsius:'°C',degreeCelsius:'°C',gram:'g',metre:'m',second:'s'};
  const un=u=>u.replace(/\\([a-zA-Z]+)\s*/g,(m,x)=>U[x]||m).replace(/\./g,'\\,');
  t=t.replace(/\\(?:si|unit)\{((?:[^{}]|\{[^{}]*\})*)\}/g,(_,u,i)=>'\\ensuremath{\\mathrm{'+un(u)+'}}').replace(/\\mole\\per\\litre/g,'mol/L');
  t=t.replace(/\\(?:qty|SI)\{([^{}]*)\}\{([^{}]*)\}/g,(_,n,u)=>'\\ensuremath{'+n+'\\,\\mathrm{'+un(u).replace('°C','^\\circ C')+'}}').replace(/\\num\{([^{}]*)\}/g,'$1').replace(/\\celsius\b/g,'^\\circ\\mathrm{C}').replace(/\\tabularnewline\b/g,'\\\\').replace(/\\(tiny|scriptsize|ttfamily|normalsize|large|Large)\b/g,'').replace(/\\cellcolor(\[[^\]]*\])?\{[^}]*\}/g,'').replace(/\\textquoteright(\{\})?/g,'’').replace(/\\textasciitilde(\{\})?/g,'~').replace(/\\(?:textcopyright|copyright)(\{\})?/g,'©').replace(/\\textregistered(\{\})?/g,'®').replace(/\\slash\b/g,'/');
  return t}
let src=fs.readFileSync(SRC,'utf8').replace(/\r\n/g,'\n');{const b=src.indexOf('\\begin{document}');let body=src.slice(b);for(const m of[...body.matchAll(/\\newcommand\{\\(\w+)\}\{([^{}]*)\}%?\n/g)])body=body.replace(m[0],'').replace(new RegExp('\\\\'+m[1]+'(?![a-zA-Z])(\\{\\})?','g'),()=>m[2]);src=src.slice(0,b)+body}
const tex=src.split(/(?=\\typeout\{QQ|\\hypertarget\{s:|\\needspace|\n\\(?:sub)*section)/).map(prep).join(''),solAt=tex.indexOf('\\chapter{Solutions}'),body=tex.slice(tex.indexOf('\\begin{document}'),solAt);
const sols=new Map();for(const b of tex.slice(solAt).split(/\\hypertarget\{s:/).slice(1)){const id=b.slice(0,b.indexOf('}'));sols.set(id,conv(b.slice(b.indexOf('\\par')+4).replace(/\\par\\medskip\s*(\\(sub)*section\*?\{[^}]*\}\s*)*$/,'').replace(/\\end\{document\}[\s\S]*/,'')))}
const qs=[],re=/\\chapter\*?\{([^}]*)\}|\\(section|subsection|subsubsection)\{|\\begin\{(problem|experiment)\}/g;let m,course=null,topic=null,sub=null,note=0;const plain=s=>s.replace(/\\[a-zA-Z]+\s*/g,'').replace(/[{}$]/g,'').replace(/--/g,'–').replace(/\s+/g,' ').trim();
while((m=re.exec(body))){
  if(m[1]!=null){const c=/^Module (\d)/.exec(m[1]);course=c?'m'+c[1]:/Working Sci/.test(m[1])?'ws':/Year 11/.test(m[1])?'y11':/Former/.test(m[1])?'old':null;topic=course==='old'?'Former syllabus':course==='ws'?'Working Scientifically':null;sub=null;continue}
  if(m[2]){const a=arg(body,re.lastIndex-1);re.lastIndex=a[1];const x=plain(a[0]).replace(/:$/,'');if(m[2]==='section'){topic=x.replace(/^Module \d: /,'');sub=null;if(Y11[topic])course=Y11[topic]}else if(m[2]==='subsection')sub=x;continue}
  let i=re.lastIndex,a=[];for(let k=0;k<5;k++){while(/\s/.test(body[i]))i++;const r=arg(body,i);a.push(r[0]);i=r[1]}if(!course)continue;
  const end=body.indexOf('\\end{'+m[3]+'}',i),raw=body.slice(i,end).trim();re.lastIndex=end;
  const mk=/(\d+)\s*marks?/.exec(a[3]),q={id:crypto.createHash('sha1').update(SUB+a[1]+a[2]+raw).digest('hex').slice(0,12),course,topic:topic||'General',subtopic:sub,level:null,marks:mk?+mk[1]:null,source:plain(a[1])||null,ref:plain(a[2])||null,oos:course==='old'||/oos/.test(a[3]),body:conv(raw)};
  if(m[3]==='experiment'){q.title='Experiment';q.shape='exp'}else{q.shape=shape(q.body);if(q.marks>=4)q.shape='long'}
  if(sols.has(a[0])&&sols.get(a[0]).trim())q.sol=sols.get(a[0]);qs.push(q)}
const seen=new Map();for(const q of qs){const n=seen.get(q.id)||0;seen.set(q.id,n+1);if(n)q.id=crypto.createHash('sha1').update(q.id+n).digest('hex').slice(0,12)}
// an edited question keeps the id it had (matched by module, source and number), so ticks and flags stay with it
{let old=[];const F=path.join(OUT,`bank-${SUB}.json`);try{old=JSON.parse(fs.readFileSync(F,'utf8')).questions}catch(_){}const now=new Set(qs.map(q=>q.id)),was=new Set(old.map(q=>q.id)),key=q=>[q.course,q.source,q.ref].join('|'),gone=new Map();
  for(const q of old)if(!now.has(q.id))gone.set(key(q),(gone.get(key(q))||[]).concat(q.id));for(const q of qs)if(!was.has(q.id)){const g=gone.get(key(q));if(g&&g.length){q.id=g.shift();note++}}
  // held back until their formulas can be drawn: two questions, and the answer of a third
  if(SUB==='chem'){for(let i=qs.length-1;i>=0;i--)if(/^(7705c5137c02|24254853c81c)$/.test(qs[i].id))qs.splice(i,1);for(const q of qs){if(q.id==='79d509738c60')delete q.sol;if(q.sol)q.sol=q.sol.replace(/\\text\{conc\.\\\}\\ /g,'\\text{conc.}\\ ')}}
  const S={};fs.writeFileSync(F,JSON.stringify({v:1,subject:SUB,questions:qs.map(q=>{if(!q.sol)return q;const{sol,...r}=q;S[q.id]=sol;return{...r,s:1}})}));fs.writeFileSync(path.join(OUT,`bank-${SUB}-sol.json`),JSON.stringify(S))}
const c={},l={};for(const q of qs){c[q.course]=(c[q.course]||0)+1}const all=qs.map(q=>q.body+(q.sol||'')).join('\n').replace(/\$[^$]*\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)/g,'');for(const x of all.match(/\\[a-zA-Z]+/g)||[])l[x]=(l[x]||0)+1;
fs.writeFileSync(path.join(require('os').tmpdir(),'inline-'+SUB+'.json'),JSON.stringify([...drawn].filter(([n])=>!figs.has(n))));console.log('inline drawings',drawn.size);
console.log(qs.length,'questions',c,'solutions',qs.filter(q=>q.sol).length,'kept ids',note,'pictures missing',lost.size,[...lost].slice(0,6),'\nLaTeX left over',l);
