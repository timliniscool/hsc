/* The Chemistry and Biology notes ("… Notes - Full Syllabus.tex") to <subject>/theory.json: a lesson for each topic, in syllabus order, the
   notes word for word. Whose words they are stays marked: a named source, written by AI to fill a gap, the next syllabus, good to know.
   Pictures first: tools/sci/notes-figs.py and photos.py.   node tools/sci-notes.cjs chem "<notes .tex>" */
const fs=require('fs'),path=require('path'),{expand,arg}=require('./sci/ce.cjs');
const [SUB,SRC]=process.argv.slice(2),OUT=path.join(__dirname,'..',SUB),figs=new Map();for(const f of fs.readdirSync(path.join(OUT,'fig')))figs.set(f.replace(/\.[a-z]+$/i,''),f);
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const CH={textless:'&lt;',textgreater:'&gt;',textdegree:'°',textmu:'µ',textbullet:'•',textquotedbl:'"',textquoteright:'’',textquoteleft:'‘',textbackslash:'\\',textasciicircum:'^',textasciitilde:'~',textendash:'–',textemdash:'—',ldots:'…',dots:'…',quad:' &emsp;',qquad:' &emsp;&emsp;',enspace:' ',thinspace:' ',textrightarrow:'→',textthreequarters:'¾',textonehalf:'½',newline:'<br>',linebreak:'<br>',textbar:'|',S:'§',checkmark:'✓',div:'÷',times:'×',rightarrow:'→',to:'→',bullet:'•',o:'ø',O:'Ø',AA:'Å'};
const WRAP={textbf:'b',textit:'i',emph:'i',uline:'u',underline:'u',textsubscript:'sub',textsuperscript:'sup',texttt:'code'},DROP0=new Set('small footnotesize scriptsize normalsize large Large centering raggedright arraybackslash noindent medskip smallskip bigskip nopagebreak nobreak hfil hfill hline relax itshape bfseries vfill allowbreak clearpage newpage penalty protect leavevmode strut'.split(' ')),DROP1=new Set('needspace vspace hspace label phantomsection thispagestyle rowcolor cline color setcounter cellcolor'.split(' ')),lost={},gone=new Set();
const opt=(s,i)=>{while(/\s/.test(s[i]||''))i++;if(s[i]!=='[')return[null,i];let d=0,j=i;for(;j<s.length;j++){if(s[j]==='{')d++;else if(s[j]==='}')d--;else if(s[j]===']'&&!d)break}return[s.slice(i+1,j),j+1]};
const envEnd=(s,i,e)=>{const re=new RegExp('\\\\(begin|end)\\{'+e.replace('*','\\*')+'\\}','g');re.lastIndex=i;let d=1,m;while((m=re.exec(s))){d+=m[1]==='begin'?1:-1;if(!d)return[m.index,re.lastIndex]}throw new Error('no end '+e+' '+s.slice(i,i+80))};
const top=(s,sep)=>{const o=[];let d=0,e=0,b=0,m=0;for(let i=0;i<s.length;i++){const c=s[i];if(c==='\\'){if(s.startsWith('\\begin{',i))e++;else if(s.startsWith('\\end{',i))e--;if(sep==='\\\\'&&s[i+1]==='\\'&&!d&&!e&&!m){o.push(s.slice(b,i));i+=2;if(s[i]==='*')i++;const q=/^\[[^\]]*\]/.exec(s.slice(i));if(q)i+=q[0].length;b=i;i--;continue}i++;continue}if(c==='$')m^=1;if(c==='{')d++;else if(c==='}')d--;else if(c===sep&&!d&&!e&&!m){o.push(s.slice(b,i));b=i+1}}o.push(s.slice(b));return o};
const img=(n,w)=>{const k=path.basename(n).replace(/\.(png|jpe?g|svg)$/i,'');if(!figs.has(k)){gone.add(k);return''}return`<p class="mq-img"><img src="${SUB}/fig/${figs.get(k)}" alt="Diagram" loading="lazy"></p>`};
function table(b){const rows=top(b.replace(/\\\\\*/g,'\\\\'),'\\\\').map(r=>r.replace(/\\(hline|toprule|midrule|bottomrule|endhead|endfirsthead|nopagebreak)\b/g,'').replace(/\\cline\{[^}]*\}/g,'')).filter(r=>r.trim());
  return'<div class="mq-c" tabindex="0"><table class="mq-tab">'+rows.map(r=>'<tr>'+top(r,'&').map(c=>{let sp='';const m=/^\s*\\multicolumn\{/.exec(c);if(m){const a=arg(c,m[0].length-1),x=arg(c,a[1]),y=arg(c,x[1]);sp=` colspan="${a[0]}"`;c=y[0]+c.slice(y[1])}return`<td${sp}>${cell(c)}</td>`}).join('')+'</tr>').join('')+'</table></div>'}
const cell=c=>{const h=blocks(c);const m=/^<p>((?:(?!<\/?p>)[\s\S])*)<\/p>$/.exec(h);return m?m[1]:h};
const inl=s=>cell(s).replace(/^<p>|<\/p>$/g,'');
function blocks(s){let out='',para='',i=0;const flush=()=>{const p=para.replace(/^(\s|<br>)+|(\s|<br>)+$/g,'');if(p)out+='<p>'+p+'</p>';para=''},put=h=>{flush();out+=h};
  while(i<s.length){const c=s[i];
    if(c==='%'){while(i<s.length&&s[i]!=='\n')i++;i++;continue}
    if(c==='\n'&&/^\n[ \t]*\n/.test(s.slice(i,i+40))){flush();i++;continue}
    if(c==='$'){const dd=s[i+1]==='$',e=s.indexOf(dd?'$$':'$',i+(dd?2:1)),x=s.slice(i+(dd?2:1),e);if(dd)put('<p>\\[ '+esc(x)+' \\]</p>');else para+='$'+esc(x)+'$';i=e+(dd?2:1);continue}
    if(c==='~'){para+=' ';i++;continue}if(c==='`'){para+=s[i+1]==='`'?'“':'‘';i+=s[i+1]==='`'?2:1;continue}if(c==="'"&&s[i+1]==="'"){para+='”';i+=2;continue}if(c==='-'&&s[i+1]==='-'){const n=s[i+2]==='-';para+=n?'—':'–';i+=n?3:2;continue}
    if(c==='{'){const a=arg(s,i),h=blocks(a[0]),m=/^<p>((?:(?!<\/?p>)[\s\S])*)<\/p>$/.exec(h);if(m)para+=(/^\s/.test(a[0])?' ':'')+m[1]+(/\s$/.test(a[0])?' ':'');else if(h)put(h);i=a[1];continue}
    if(c==='}'){i++;continue}
    if(c!=='\\'){para+=esc(c==='\n'?' ':c);i++;continue}
    const m=/^\\([a-zA-Z]+\*?|[\s\S])/.exec(s.slice(i,i+40)),k=m[1];let j=i+m[0].length;
    if(k==='['||k==='('){const e=s.indexOf(k==='['?'\\]':'\\)',j),x=s.slice(j,e);if(k==='[')put('<p>\\[ '+esc(x.trim())+' \\]</p>');else para+='$'+esc(x)+'$';i=e+2;continue}
    if(k==='\\'){const o=opt(s,s[j]==='*'?j+1:j);para+='<br>';i=/^\s*\[/.test(s.slice(j,j+3))?o[1]:s[j]==='*'?j+1:j;continue}
    if(/^[%&#_{}$]$/.test(k)){para+=k==='$'?'<span class="mq-usd">$</span>':esc(k);i=j;continue}if(/^[,;: !\/\n]$/.test(k)){para+=k==='!'||k==='/'?'':' ';i=j;continue}
    if(k==='par'){flush();i=j;continue}
    if(k==='begin'){const e=arg(s,j)[0];j+=e.length+2;const z=envEnd(s,j,e);let b=s.slice(j,z[0]);i=z[1];
      if(e==='itemize'||e==='enumerate'){const its=[];let d=0,re=/\\(begin|end)\{(?:itemize|enumerate)\}|\\item(?![a-zA-Z])/g,q,last=-1;while((q=re.exec(b))){if(q[1]==='begin')d++;else if(q[1]==='end')d--;else if(!d){if(last>=0)its.push(b.slice(last,q.index));last=re.lastIndex}}if(last>=0)its.push(b.slice(last));
        const L=its.map(x=>{const o=opt(x,0);let y=x.slice(o[0]==null?0:o[1]).replace(/^\s*\{\}/,'');return[o[0]==null?null:inl(o[0]).replace(/<[^>]+>/g,''),cell(y)]}),num=L.some(x=>x[0]);
        put(`<ol class="${num||e==='enumerate'?'mq-parts':'mq-bullets'}">`+L.map(x=>x[0]?`<li class="mq-l" data-l="${x[0].replace(/"/g,'')}">${x[1]}</li>`:num?`<li class="mq-l" data-l="">${x[1]}</li>`:`<li>${x[1]}</li>`).join('')+'</ol>');continue}
      if(e==='fromnotes'){const a=arg(b,0),l=arg(b,a[1]);put(`<div class="mq-from">${blocks(b.slice(l[1]))}<p class="mq-by">From: ${inl(l[0])}</p></div>`);continue}
      if(e==='added'){put('<div class="mq-add">'+blocks(b)+'<p class="mq-by">Written by AI</p></div>');continue}
      if(e==='extra'){const a=arg(b,0);put(`<div class="mq-call mq-extra"><span class="mq-tag">Good to know, not in the syllabus: ${inl(a[0])}</span>${blocks(b.slice(a[1]))}</div>`);continue}
      if(e==='nextpoint'){const a=arg(b,0),t=arg(b,a[1]),x=arg(b,t[1]),id=a[0].replace(/[^\w-]/g,'');put(`<div class="mq-new" data-ns="${id}"><p class="mq-newlab">Next syllabus (first HSC ${NEXT})</p><h4 class="mq-h">${inl(t[0])}</h4><p class="mq-dp"><span class="mq-tag">${esc(a[0])}</span>${inl(x[0])}</p>${blocks(b.slice(x[1]))}</div>`);continue}
      if(e==='sidefig'){const a=arg(b,0);put(img(a[0])+blocks(b.slice(a[1])));continue}
      if(e==='sylbox'){put('<p class="mq-dp">'+inl(b)+'</p>');continue}
      if(e==='ntable'){b=b.slice(arg(b,0)[1]);put(table(b));continue}
      if(e==='tabularx'){let a=arg(b,0);a=arg(b,a[1]);put(table(b.slice(a[1])));continue}
      if(/^(longtable|tabular)$/.test(e)){const o=opt(b,0),a=arg(b,b.indexOf('{',o[0]==null?0:o[1]));put(table(b.slice(a[1])));continue}
      if(/^align/.test(e)){put('<p>\\[ \\begin{aligned}'+esc(b.replace(/\\(quad|qquad)?\s*$/,''))+'\\end{aligned} \\]</p>');continue}
      if(/^(center|flushleft|minipage|quote)$/.test(e)){put(blocks(b.replace(/^(\[[^\]]*\])?(\{[^}]*\})?/,x=>e==='minipage'?'':x)));continue}
      lost['env '+e]=1;put(blocks(b));continue}
    if(WRAP[k]){while(s[j]===' ')j++;const a=arg(s,j);const h=blocks(a[0]),t=WRAP[k];if(/<(p|ol|div)\b/.test(h.replace(/^<p>((?:(?!<\/?p>)[\s\S])*)<\/p>$/,'$1')))put(h);else para+=`<${t}>${h.replace(/^<p>|<\/p>$/g,'')}</${t}>`+(/\s$/.test(a[0])?' ':'');i=a[1];continue}
    if(k==='textcolor'||k==='colorbox'){const a=arg(s,j),b=arg(s,a[1]);para+=inl(b[0]);i=b[1];continue}
    if(k==='text'||k==='mbox'||k==='makebox'||k==='textrm'||k==='textnormal'){const o=opt(s,j);if(k==='makebox'&&o[0]!=null)j=o[1];const a=arg(s,j);para+=inl(a[0]);i=a[1];continue}
    if(k==='adjustbox'||k==='resizebox'||k==='fcolorbox'){let a=arg(s,j);if(k!=='adjustbox')a=arg(s,a[1]);const b=arg(s,a[1]);put(blocks(b[0]));i=b[1];continue}
    if(k==='usefig'||k==='nfig'){const a=arg(s,j);put(img(a[0]));i=a[1];continue}if(k==='includegraphics'){const o=opt(s,j),a=arg(s,o[0]==null?j:o[1]);put(img(a[0]));i=a[1];continue}
    if(k==='dotpoint'){const a=arg(s,j),b=arg(s,a[1]),t=arg(s,b[1]),x=arg(s,t[1]);put(`<h4 class="mq-h">${esc(a[0].replace(/^M/,''))} ${inl(t[0])}</h4><p class="mq-dp"><span class="mq-tag">Dot point ${esc(a[0].replace(/^M/,''))} · ${b[0]==='both'?'in both syllabuses':'current syllabus only'}</span>${inl(x[0])}</p>`);i=x[1];continue}
    if(k==='subpoint'){const a=arg(s,j),b=arg(s,a[1]);put(`<p class="mq-sp"><b>${esc(a[0].replace(/^M/,''))}</b> ${inl(b[0])}</p>`);i=b[1];continue}
    if(k==='alsonext'){const a=arg(s,j);put('<p class="mq-by"><b>Next syllabus:</b> the notes here also cover '+inl(a[0])+'</p>');i=a[1];continue}if(k==='src'){const a=arg(s,j);put('<p class="mq-by">Source: '+inl(a[0])+'</p>');i=a[1];continue}
    if(/^sub(sub)?section\*?$/.test(k)){const a=arg(s,j);put('<p class="mq-sh"><b>'+inl(a[0])+'</b></p>');i=a[1];continue}
    if(k==='texorpdfstring'){const a=arg(s,j),b=arg(s,a[1]);para+=inl(a[0]);i=b[1];continue}
    if(k==='centerline'){const a=arg(s,j);put(blocks(a[0]));i=a[1];continue}
    if(k==='renewcommand'||k==='setlength'){let a=s[j]==='{'?arg(s,j):[0,j+/^\s*\\[a-zA-Z]+/.exec(s.slice(j))[0].length];a=arg(s,a[1]);i=a[1];continue}
    if(k==='rule'){const o=opt(s,j),a=arg(s,o[0]==null?j:o[1]);i=arg(s,a[1])[1];continue}
    if(DROP0.has(k)){i=j+(s[j]===' '?1:0);continue}if(DROP1.has(k.replace('*',''))){while(s[j]==='['){j=opt(s,j)[1]}i=s[j]==='{'?arg(s,j)[1]:j;continue}
    if(CH[k]!=null){para+=CH[k];if(s.startsWith('{}',j))j+=2;else if(/^\s/.test(s.slice(j))&&!/^(quad|qquad|newline)$/.test(k)){while(/\s/.test(s[j]||''))j++;para+=/[A-Za-z0-9(]/.test(s[j]||'')&&/^(ldots|dots|rightarrow|to|div|times|bullet)$/.test(k)?' ':''}i=j;continue}
    lost[k]=(lost[k]||0)+1;i=j}
  flush();return out.replace(/\u00a0/g,' ')}
let t=fs.readFileSync(SRC,'utf8');const NEXT=/\\newcommand\\nexthsc\{(\d+)\}/.exec(t)[1],AUTH=/\\origauthor\{([^}]*)\}/.exec(t)[1];t=t.slice(t.indexOf('\\begin{document}')+16,t.lastIndexOf('\\end{document}'));
t=expand(t.replace(/(^|[^\\])%.*$/gm,'$1'));
const lessons=[];const parts=t.split(/(?=\\(?:chapter|section)\*?\{)/);let mod=null,pend='';
const INTRO=`<p>Everything is in syllabus order: module, topic, dot point, then sub dot point, with the syllabus wording above the notes for it. Original notes by ${esc(AUTH)}, kept word for word.</p><table class="mq-tab"><tr><td>No line</td><td>The original notes by ${esc(AUTH)}, word for word, typos included.</td></tr><tr><td><b class="mq-k1">Blue line</b></td><td>Taken word for word from other class notes and slides. The source is named underneath.</td></tr><tr><td><b class="mq-k2">Green line</b></td><td>Not from any of the notes. Written by Claude (AI) to fill a gap, add a worked example or correct a mistake.</td></tr><tr><td><b class="mq-k3">Orange line</b></td><td>The next syllabus (first HSC ${NEXT}). Not examined under the current one. Mostly written by Claude.</td></tr><tr><td><b class="mq-k4">Good to know</b></td><td>Not in the syllabus.</td></tr></table><p>Text in green and orange has been checked in part, not line by line. Look up a statistic before you quote it in an assessment.</p>`;
for(const p of parts){const m=/^\\(chapter|section)(\*?)\{/.exec(p);if(!m)continue;const a=arg(p,m[0].length-1),rest=p.slice(a[1]),title=inl(a[0]).replace(/<[^>]+>/g,'');
  if(m[1]==='chapter'){if(m[2])continue;const x=/^(?:M|Module )(\d):?\s*(.*)$/.exec(title);mod=x?`Module ${x[1]}: ${x[2]}`:title.replace(/^Next Syllabus:\s*(.*?)\s*\(extra content\)$/i,'Next syllabus: $1');pend=blocks(rest);continue}
  lessons.push({module:mod,lesson:null,title:/^[A-Z ]+$/.test(title)?title[0]+title.slice(1).toLowerCase():title,kind:'lesson',html:pend+blocks(rest)});pend=''}
{const M=SUB==='chem'?{5:['c5','Equilibrium and acid reactions'],6:['c6'],7:['c7'],8:['c8']}:{5:['b5'],6:['b6'],7:['b7'],8:['b8']},num={};
  for(const l of lessons){const x=/^Module (\d)/.exec(l.module);l.lesson=num[l.module]=(num[l.module]||0)+1;l.k=x?'Module '+x[1]:'Next syllabus';l.short=x?'M'+x[1]:'Next';l.scene=x?M[x[1]][0]:'c8';if(!x)l.module=l.module.replace(/^Next syllabus: /,'');else l.module=l.module.replace(/^Module \d: /,'')}}
lessons.push({k:'About',short:'About',scene:'mpage',lesson:1,module:'About these notes',lesson:null,title:'How to read these notes',kind:'lesson',html:INTRO});
fs.writeFileSync(path.join(OUT,'theory.json'),JSON.stringify({v:1,lessons}));
console.log(SUB,lessons.length,'lessons',Math.round(JSON.stringify(lessons).length/1024)+' KB','pictures missing',[...gone],'not understood',lost);
