/* The HSIE notes to lessons, one for each section (used by tools/hsie.cjs). The reader is the one of tools/sci-notes.cjs, with these notes'
   own boxes: the syllabus point, key terms, examples, advice, warnings, and the numbered blanks with their answers under the lesson */
const path=require('path'),crypto=require('crypto'),{expand,arg}=require('./ce.cjs');
module.exports=(SUB,figs)=>{const NEXT='';let ANS=[];
const BOX={dotpoint:['mq-dp','Syllabus'],notebox:['mq-note','Key terms'],examplebox:['mq-eg','Example'],tipbox:['mq-tip','For the marks'],warningbox:['mq-warn','Watch out']};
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
    if(c==='$'&&shut(s,i+1)<0){para+='$';i++;continue}if(c==='$'){const dd=s[i+1]==='$',e=dd?s.indexOf('$$',i+2):shut(s,i+1),x=s.slice(i+(dd?2:1),e);if(dd)put('<p>\\[ '+esc(x.replace(/\\\$/g,'\\text{\\textdollar}'))+' \\]</p>');else para+='$'+esc(x.replace(/\\\$/g,'\\text{\\textdollar}'))+'$';i=e+(dd?2:1);continue}
    if(c==='~'){para+=' ';i++;continue}if(c==='`'){para+=s[i+1]==='`'?'“':'‘';i+=s[i+1]==='`'?2:1;continue}if(c==="'"&&s[i+1]==="'"){para+='”';i+=2;continue}if(c==='-'&&s[i+1]==='-'){const n=s[i+2]==='-';para+=n?'—':'–';i+=n?3:2;continue}
    if(c==='{'){const a=arg(s,i),h=blocks(a[0]),m=/^<p>((?:(?!<\/?p>)[\s\S])*)<\/p>$/.exec(h);if(m)para+=(/^\s/.test(a[0])?' ':'')+m[1]+(/\s$/.test(a[0])?' ':'');else if(h)put(h);i=a[1];continue}
    if(c==='}'){i++;continue}
    if(c!=='\\'){para+=esc(c==='\n'?' ':c);i++;continue}
    const m=/^\\([a-zA-Z]+\*?|[\s\S])/.exec(s.slice(i,i+40)),k=m[1];let j=i+m[0].length;
    if(k==='['||k==='('){const e=s.indexOf(k==='['?'\\]':'\\)',j),x=s.slice(j,e);if(k==='[')put('<p>\\[ '+esc(x.trim().replace(/\\\$/g,'\\text{\\textdollar}'))+' \\]</p>');else para+='$'+esc(x.replace(/\\\$/g,'\\text{\\textdollar}'))+'$';i=e+2;continue}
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
      if(BOX[e]){b=b.replace(/^\s+/,'');let tag=BOX[e][1];const g=/^\\boxtag\{/.exec(b);if(g){const y=arg(b,7);tag=inl(y[0]);b=b.slice(y[1])}put(e==='dotpoint'?`<p class="mq-dp"><span class="mq-tag">${tag}</span>${inl(b)}</p>`:`<div class="mq-call ${BOX[e][0]}"><span class="mq-tag">${tag}</span>${blocks(b)}</div>`);continue}
      if(e==='theoryfig'){const n='n-'+crypto.createHash('sha1').update(b.trim()).digest('hex').slice(0,10);if(figs.has(n))put(`<p class="mq-img"><img src="${SUB}/fig/${figs.get(n)}" alt="Diagram" loading="lazy"></p>`);else gone.add(n);continue}
      if(e==='newsyllabus'){put('<div class="mq-new"><p class="mq-newlab">Next syllabus</p>'+blocks(b)+'</div>');continue}
      lost['env '+e]=1;put(blocks(b));continue}
    if(WRAP[k]){while(s[j]===' ')j++;const a=arg(s,j);const h=blocks(a[0]),t=WRAP[k];if(/<(p|ol|div)\b/.test(h.replace(/^<p>((?:(?!<\/?p>)[\s\S])*)<\/p>$/,'$1')))put(h);else para+=`<${t}>${h.replace(/^<p>|<\/p>$/g,'')}</${t}>`+(/\s$/.test(a[0])?' ':'');i=a[1];continue}
    if(k==='textcolor'||k==='colorbox'){const a=arg(s,j),b=arg(s,a[1]);para+=inl(b[0]);i=b[1];continue}
    if(k==='text'||k==='mbox'||k==='makebox'||k==='textrm'||k==='textnormal'){const o=opt(s,j);if(k==='makebox'&&o[0]!=null)j=o[1];const a=arg(s,j);para+=inl(a[0]);i=a[1];continue}
    if(k==='adjustbox'||k==='resizebox'||k==='fcolorbox'){let a=arg(s,j);if(k!=='adjustbox')a=arg(s,a[1]);const b=arg(s,a[1]);put(blocks(b[0]));i=b[1];continue}
    if(k==='usefig'||k==='nfig'){const a=arg(s,j);put(img(a[0]));i=a[1];continue}if(k==='includegraphics'){const o=opt(s,j),a=arg(s,o[0]==null?j:o[1]);put(img(a[0]));i=a[1];continue}
    if(k==='src'){const a=arg(s,j);put('<div class="mq-by">Sources: '+inl(a[0])+'</div>');i=a[1];continue}
    if(k==='ans'){const a=arg(s,j);ANS.push(inl(a[0]));para+='<sup>'+ANS.length+'</sup>________';i=a[1];continue}if(k==='blank'){para+='________';i=j;continue}
    if(k==='url'){const a=arg(s,j),u=a[0].replace(/\\([%#&_~])/g,'$1');para+=/^https?:\/\//.test(u)?`<a href="${esc(u).replace(/"/g,'%22')}" target="_blank" rel="noopener">${esc(u.replace(/^https?:\/\/(www\.)?/,'').replace(/^([^/]*).*$/,'$1'))}</a>`:esc(u);i=a[1];continue}
    if(k==='boxtag'){const a=arg(s,j);put('<p class="mq-sh"><b>'+inl(a[0])+'</b></p>');i=a[1];continue}if(k==='theoryphoto'){const a=arg(s,j);put(img(a[0]));i=a[1];continue}
    if(k==='pounds'){para+='£';i=j;if(s.startsWith('{}',i))i+=2;continue}
    if(k==='dotpoint'){const a=arg(s,j),b=arg(s,a[1]),t=arg(s,b[1]),x=arg(s,t[1]);put(`<h4 class="mq-h">${esc(a[0].replace(/^M/,''))} ${inl(t[0])}</h4><p class="mq-dp"><span class="mq-tag">Dot point ${esc(a[0].replace(/^M/,''))} · ${b[0]==='both'?'in both syllabuses':'current syllabus only'}</span>${inl(x[0])}</p>`);i=x[1];continue}
    if(k==='subpoint'){const a=arg(s,j),b=arg(s,a[1]);put(`<p class="mq-sp"><b>${esc(a[0].replace(/^M/,''))}</b> ${inl(b[0])}</p>`);i=b[1];continue}
    if(k==='alsonext'){const a=arg(s,j);put('<p class="mq-by"><b>Next syllabus:</b> the notes here also cover '+inl(a[0])+'</p>');i=a[1];continue}if(k==='src'){const a=arg(s,j);put('<p class="mq-by">Source: '+inl(a[0])+'</p>');i=a[1];continue}
    if(/^sub(sub)?section\*?$/.test(k)){const a=arg(s,j);put(k.startsWith('subsub')?'<p class="mq-sh"><b>'+inl(a[0])+'</b></p>':'<h4 class="mq-h">'+inl(a[0])+'</h4>');i=a[1];continue}
    if(k==='texorpdfstring'){const a=arg(s,j),b=arg(s,a[1]);para+=inl(a[0]);i=b[1];continue}
    if(k==='centerline'){const a=arg(s,j);put(blocks(a[0]));i=a[1];continue}
    if(k==='renewcommand'||k==='setlength'){let a=s[j]==='{'?arg(s,j):[0,j+/^\s*\\[a-zA-Z]+/.exec(s.slice(j))[0].length];a=arg(s,a[1]);i=a[1];continue}
    if(k==='rule'){const o=opt(s,j),a=arg(s,o[0]==null?j:o[1]);i=arg(s,a[1])[1];continue}
    if(DROP0.has(k)){i=j+(s[j]===' '?1:0);continue}if(DROP1.has(k.replace('*',''))){while(s[j]==='['){j=opt(s,j)[1]}i=s[j]==='{'?arg(s,j)[1]:j;continue}
    if(CH[k]!=null){para+=CH[k];if(s.startsWith('{}',j))j+=2;else if(/^\s/.test(s.slice(j))&&!/^(quad|qquad|newline)$/.test(k)){while(/\s/.test(s[j]||''))j++;para+=/[A-Za-z0-9(]/.test(s[j]||'')&&/^(ldots|dots|rightarrow|to|div|times|bullet)$/.test(k)?' ':''}i=j;continue}
    lost[k]=(lost[k]||0)+1;i=j}
  flush();return out.replace(/\u00a0/g,' ')}

// where a formula ends: at a $ that isn't a printed dollar
function shut(s,i){for(;;i++){i=s.indexOf('$',i);if(i<0||s[i-1]!=='\\')return i}}
function lessons(t,part){
  t=t.replace(/\\begin\{theoryfig\}([\s\S]*?)\\end\{theoryfig\}/g,(m,b)=>'\\theoryphoto{n-'+crypto.createHash('sha1').update(b.trim()).digest('hex').slice(0,10)+'}'); // drawn by hsie-figs.py under this name
  t=t.slice(t.indexOf('\\mainmatter')+11,t.lastIndexOf('\\end{document}')).replace(/(^|[^\\])%.*$/gm,'$1');t=t.replace(/\\addlinespace(\[[^\]]*\])?/g,'').replace(/\\(normalfont|backmatter)\b/g,'').replace(/\\setcounter\{[^}]*\}\{[^}]*\}/g,'').replace(/\\([\^'`"~=])(?:\{\\?([a-zA-Z])\}|([a-zA-Z]))/g,(m,a,x,y)=>((x||y)+{'^':'\u0302',"'":'\u0301','`':'\u0300','"':'\u0308','~':'\u0303','=':'\u0304'}[a]).normalize('NFC')).replace(/\\c\{([a-zA-Z])\}/g,(m,x)=>(x+'\u0327').normalize('NFC')).replace(/\\textsc\{/g,'\\mbox{');t=expand(require('./accents.cjs')(t));const l=[];let mod=null,pend='',n=0,j=0;
  for(const p of t.split(/(?=\\(?:chapter|section)\*?\{)/)){const m=/^\\(chapter|section)(\*?)\{/.exec(p);if(!m)continue;const a=arg(p,m[0].length-1),title=inl(a[0]).replace(/<[^>]+>/g,'');
    if(m[1]==='chapter'){mod=/^Answers to/.test(title)?null:title;pend=mod?blocks(p.slice(a[1])):'';n=0;j++;continue}if(!mod)continue;
    ANS=[];let h=blocks(p.slice(a[1]));if(ANS.length)h+='<details class="mq-key"><summary>Answers to the summary</summary><ol class="mq-parts">'+ANS.map((x,i)=>`<li class="mq-l" data-l="${i+1}.">${x}</li>`).join('')+'</ol></details>';
    const draft=/Not checked yet/.test(pend+h);l.push({...(part?{doc:part}:{}),k:part?part==='Extension'?'History Extension':part+' History':/^Option/.test(mod)?'Option':'Topic',short:part||mod.replace(/^Option: /,''),lesson:++n,module:mod.replace(/^Option: /,'').replace(/^Core: /,''),title,kind:'lesson',html:pend+h,...(draft?{draft:1}:{})})}
  return l}
/* the essays and the typed-up notes of students: one entry for each, in pieces when it is very long. Word for word, but for links to
   somebody's own files, which are taken out */
const own=/https?:\/\/(?:www\.)?(?:drive|docs|forms|sites)\.google\.com[^\s{}]*|(?:drive|docs)\.google\.com[^\s{}]*/g;let cutLinks=0;
function shelf(t,kind,part){
  t=t.replace(/\\begin\{tikzpicture\}([\s\S]*?)\\end\{tikzpicture\}/g,(m,b)=>'\\theoryphoto{n-'+crypto.createHash('sha1').update(m.trim()).digest('hex').slice(0,10)+'}');
  t=t.slice(t.indexOf('\\mainmatter')>0?t.indexOf('\\mainmatter')+11:t.indexOf('\\begin{document}')+16,t.lastIndexOf('\\end{document}')).replace(/\\ailabel(?![a-zA-Z])/g,'\n\n\\textbf{AI-GENERATED MODEL ANSWER: not a student’s essay, never marked}\n\n').replace(/(^|[^\\])%.*$/gm,'$1').replace(/^.*(?:\\penalty-100|\\ifdim).*$/gm,'').replace(/^\\(?:ifinclude\w+|fi|else)\s*$/gm,'').replace(own,()=>(cutLinks++,'(link taken out)'));
  t=t.replace(/\\(?:needspace|addtocontents|LTpre|LTpost)\{(?:[^{}]|\{[^{}]*\})*\}/g,'').replace(/\\addcontentsline\{[^}]*\}\{[^}]*\}\{(?:[^{}]|\{[^{}]*\})*\}/g,'').replace(/\\(?:global)?\\?(?:nocleartrue|noclearfalse|firstessaytrue|global)\b/g,'').replace(/\\setlength\{?\\[a-zA-Z]+\}?\{[^}]*\}/g,'').replace(/\\textbar(\{\})?/g,'|').replace(/\\textasciicircum(\{\})?/g,'^').replace(/\\ensuremath\{((?:[^{}]|\{[^{}]*\})*)\}/g,(_,x)=>'$'+x+'$').replace(/\\setcounter\{[^}]*\}\{[^}]*\}/g,'').replace(/\\addlinespace(\[[^\]]*\])?/g,'')
    .replace(/\\([\^'`"~=])(?:\{\\?([a-zA-Z])\}|([a-zA-Z]))/g,(m,a,x,y)=>((x||y)+{'^':'\u0302',"'":'\u0301','`':'\u0300','"':'\u0308','~':'\u0303','=':'\u0304'}[a]).normalize('NFC')).replace(/\\nha\{/g,'\\subsection*{').replace(/\\nh[bc]\{/g,'\\subsubsection*{').replace(/\\begin\{(whyitworks|outofdate|markercomments)\}/g,(_,k)=>({whyitworks:'\\begin{tipbox}\\boxtag{Why it works (written by AI)}',outofdate:'\\begin{warningbox}\\boxtag{Out of date, or watch out (written by AI, not checked)}',markercomments:"\\begin{notebox}\\boxtag{Marker's comments}"})[k]).replace(/\\end\{(whyitworks|outofdate|markercomments)\}/g,(_,k)=>({whyitworks:'\\end{tipbox}',outofdate:'\\end{warningbox}',markercomments:'\\end{notebox}'})[k]);
  t=t.replace(/\\texteuro(\{\})?/g,'€').replace(/\\textcent(\{\})?/g,'¢').replace(/\\(sffamily|normalfont)\b/g,'').replace(/\\textup\{/g,'\\mbox{');t=expand(require('./accents.cjs')(t));const l=[],num={};let mod=null,book='';
  // links to people's own files, however the book broke them up, and a name the book had missed
  const clean=h=>h.replace(/<a href="[^"]*(?:google\.com|1drv\.ms|onedrive|sharepoint|dropbox|notion\.so|padlet)[^"]*"[^>]*>[^<]*<\/a>/g,()=>(cutLinks++,'(link taken out)')).replace(/(?:https?:\/\/)?(?:[\w-]+\.)*(?:google\.com|1drv\.ms|sharepoint\.com|dropbox\.com|notion\.so|padlet\.com)(?:\/[^\s<>"]*)?/g,()=>(cutLinks++,'(link taken out)')).replace(/\bMark Ju\b/g,'(name taken out)').replace(/(?:[A-Z]:)?[^\s<>]*(?:Users|Documents|Desktop)(?:\\|&#92;|\/)[^<\n]{0,160}?\.(?:docx?|pdf|pptx?)/g,'').replace(/\bJamie Kennedy\b/g,'').replace(/\bKennedy(?= Last Updated)/g,'');
  const add=(title,html,src,ev)=>{html=clean(html);const tx=h=>clean(h||'').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').trim();src=tx(src);ev=tx(ev);title=title.replace(/<[^>]+>/g,'').trim();const MAX=90000,bits=[];if(html.length>MAX*1.3){let cur='';for(const x of html.split(/(?=<h4 class="mq-h">)/)){if(cur&&cur.length+x.length>MAX){bits.push(cur);cur=''}cur+=x}if(cur)bits.push(cur)}else bits.push(html);
    const m=(part?part+': ':'')+mod+book;bits.forEach((h,i)=>{if(!h.replace(/<[^>]+>/g,'').trim())return;num[m]=(num[m]||0)+1;l.push({part:kind,k:kind==='essays'?'Exemplar essays':'Notes library',short:m,lesson:num[m],module:m,title:title+(bits.length>1?` (part ${i+1} of ${bits.length})`:''),kind:'lesson',...(src?{src}:{}),...(ev?{ev}:{}),html:h})})};
  for(const p of t.split(/(?=\\(?:part|chapter|section)\*?\{|\\essayhead\{|\\begin\{essay\})/)){let m;
    if(m=/^\\part\*?\{/.exec(p)){book=/published/i.test(p.slice(0,80))?' (published collections)':'';continue}
    if(m=/^\\chapter\*?\{/.exec(p)){const a=arg(p,m[0].length-1);mod=inl(a[0]).replace(/<[^>]+>/g,'');if(/^(Preface|How to use)/.test(mod))mod=null;continue}
    if(!mod)continue;
    if(m=/^\\begin\{essay\}/.exec(p)){const a=arg(p,m[0].length),b=arg(p,a[1]),c=arg(p,b[1]);add(inl(a[0]),blocks(p.slice(c[1]).replace('\\end{essay}','')),inl(b[0]),inl(c[0]));continue}
    if(m=/^\\essayhead/.exec(p)){const a=arg(p,m[0].length),b=arg(p,a[1]),c=arg(p,b[1]);add(inl(a[0]),blocks(p.slice(c[1])),inl(b[0]),inl(c[0]));continue}
    if(m=/^\\section\*?\{/.exec(p)){const a=arg(p,m[0].length-1);let r=p.slice(a[1]),h='';const s=/^\s*\\setinfo\{/.exec(r);if(s){const x=arg(r,s[0].length-1),y=arg(r,x[1]),z=arg(r,y[1]);h=`<p class="mq-by">${inl(x[0])}. <b>Covers:</b> ${inl(y[0])}. ${inl(z[0])}</p>`;r=r.slice(z[1])}add(inl(a[0]),h+blocks(r))}}
  return l}
return{lessons,shelf,lost,gone,links:()=>cutLinks}};
