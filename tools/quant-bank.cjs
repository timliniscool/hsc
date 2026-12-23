/* Builds quant/bank-quant.json, quant/bank-quant-sol.json and quant/fig/ from "quant-interview-problems.tex".
   Reuses the maths converter (RecallHSC tools/maths-bank.cjs htmlOf). Drawings are compiled from their TikZ with TinyTeX.
   node tools/quant-bank.cjs "<quant-interview-problems.tex>" [--figs work-folder]
     --figs  compiles the drawings into quant/fig/ first (only needed when they have changed) */
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),cp=require('child_process'),os=require('os');
const {htmlOf}=require(path.join(__dirname,'../../main-wt/tools/maths-bank.cjs'));
const OUT=path.join(__dirname,'../quant'),FIG=path.join(OUT,'fig');fs.mkdirSync(FIG,{recursive:true});
const all=fs.readFileSync(process.argv[2],'utf8').replace(/\r\n/g,'\n'),tex=all.slice(all.indexOf('\\topic{'),all.lastIndexOf('\\end{document}')).replace(/\\closesol\s*$/,'');
const sha=s=>crypto.createHash('sha1').update(s.replace(/\s+/g,' ').trim()).digest('hex').slice(0,12);
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function arg(s,i){let d=0;for(let j=i;j<s.length;j++){const c=s[j];if(c==='\\'){j++;continue}if(c==='{')d++;else if(c==='}'&&--d===0)return[s.slice(i+1,j),j+1]}return['',s.length]}

/* ---------- drawings ---------- */
const TIKZ=/\\begin\{tikzpicture\}[\s\S]*?\\end\{tikzpicture\}/g,pics=[...new Set(tex.match(TIKZ)||[])],figOf=p=>'q-'+sha(p)+'.svg';
const at=process.argv.indexOf('--figs');
if(at>0){
  const W=path.resolve(process.argv[at+1]);fs.mkdirSync(W,{recursive:true});const bin=path.join(os.homedir(),'TinyTeX/bin/windows/');
  const pre=all.slice(0,all.indexOf('\\begin{document}')),keep=(pre.match(/^\\(definecolor|tikzset|usetikzlibrary).*$/gm)||[]).join('\n'),mac='';
  fs.writeFileSync(path.join(W,'q.tex'),'\\def\\pgfsysdriver{pgfsys-dvisvgm.def}\\documentclass[10pt]{article}\\usepackage[T1]{fontenc}\\usepackage{lmodern,amsmath,amssymb,xcolor,tikz}\n'+keep+'\n'+mac+'\n\\newcommand{\\E}{\\mathbb E}\\renewcommand{\\P}{\\mathbb P}\n\\usepackage[active,tightpage]{preview}\\setlength{\\PreviewBorder}{2pt}\n\\begin{document}\n'+pics.map(p=>'\\begin{preview}'+p+'\\end{preview}\\clearpage').join('\n')+'\n\\end{document}\n');
  cp.spawnSync(bin+'latex.exe',['-interaction=nonstopmode','q.tex'],{cwd:W});const log=fs.readFileSync(path.join(W,'q.log'),'latin1');console.log('drawings',pics.length,'errors',(log.match(/^!.*/gm)||[]).slice(0,5));
  cp.spawnSync(bin+'dvisvgm.exe',['--page=1-','--no-fonts','--exact-bbox','--precision=2','-o','%4p.svg','q.dvi'],{cwd:W});
  for(const f of fs.readdirSync(FIG))fs.unlinkSync(path.join(FIG,f));
  pics.forEach((p,i)=>{const f=path.join(W,String(i+1).padStart(4,'0')+'.svg');if(fs.existsSync(f))fs.copyFileSync(f,path.join(FIG,figOf(p)));else console.log('no picture',i+1)});
}

/* ---------- sources: the document's own macros, as links ---------- */
const A=(u,t)=>`<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`,SA=A('https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA 4.0'),NC=A('https://creativecommons.org/licenses/by-nc-sa/4.0/','CC BY-NC-SA 4.0');
const SRC={CL:()=>'Classic',GB:()=>'Green Book',PB:()=>'Fifty Challenging Problems in Probability',FQ:()=>'Wilmott, Frequently Asked Questions',QQ:()=>'Interview Questions PDF',sHS:()=>'Heard on the Street',
  PR:()=>A('https://github.com/dwcoder/QuantitativePrimer','Quantitative Primer')+' ('+SA+')',SW:()=>A('https://www.streetofwalls.com/finance-training-courses/quantitative-hedge-fund-training/quant-interview-questions-answers/','Street of Walls'),
  NC:()=>A('https://puzzles.nigelcoldwell.co.uk/','Nigel Coldwell'),GM:()=>A('https://gurmeet.net/puzzles/','Gurmeet Manku'),sPQ:()=>A('https://www.puzzledquant.com/','PuzzledQuant'),sQT:()=>A('https://www.quantt.co.uk/tools/interview-question-generator','Quantt'),
  OQ:x=>A('https://openquant.co/questions','OpenQuant')+' (rated '+x+'/10)',OA:x=>A('https://openquant.co/questions','OpenQuant')+' (rated '+x+'/10)',GR:x=>A('https://gurmeet.net/puzzles/'+x+'/','Gurmeet Manku'),
  PE:x=>A('https://projecteuler.net/problem='+x,'Project Euler '+x)+' ('+NC+')',PQ:x=>'asked in: '+x,sQP:x=>A('https://quantprof.org/problems','QuantProf')+' ('+x+'/10)',sBS:x=>A('https://brainstellar.com/puzzles/'+x+'/','Brainstellar'),
  sQV:x=>A('https://quantvault.org/problems.html?id='+x,'QuantVault'),sQG:x=>A('https://www.quantguide.io/questions/'+x,'QuantGuide')};
const TAKES=/^(OQ|OA|GR|PE|PQ|sQP|sBS|sQV|sQG)$/;
function srcHtml(s){let out='';for(let i=0;i<s.length;){const m=/^\\([a-zA-Z]+)/.exec(s.slice(i));if(m&&SRC[m[1]]){i+=m[0].length;if(TAKES.test(m[1])){let x;if(s[i]==='{'){const r=arg(s,i);x=r[0];i=r[1]}else x=s[i++];out+=SRC[m[1]](x)}else{if(s.startsWith('{}',i))i+=2;out+=SRC[m[1]]()}}
    else if(s[i]==='\\'&&/[&%#$_ ]/.test(s[i+1]||'')){out+=esc(s[i+1]);i+=2}else if(/[{}]/.test(s[i])){i++}else{out+=s[i]==='~'?' ':esc(s[i]);i++}}return out.replace(/\\emph/g,'').replace(/\s+/g,' ').trim()}
const plain=h=>h.replace(/<[^>]+>/g,'').replace(/&amp;/g,'&');
// "…, asked in: A, B" is split off: the firms are a list of their own
function firms(h){const m=/[,;]?\s*asked in: (.*)$/.exec(h);if(!m)return[h,[]];return[h.slice(0,m.index),plain(m[1]).replace(/,? completed$/,'').split(/\s*,\s*/).map(x=>x.trim()).filter(Boolean)]}

/* ---------- text ---------- */
const un=s=>s.replace(/\\hspace\{[^{}]*\}/g,'').replace(/\\textquotesingle(\{\}|\s)?/g,"'").replace(/\\textbackslash(\{\}|\s)?/g,'\\').replace(/\\\^\{\}/g,'^').replace(/\\~\{\}/g,'~').replace(/\\([&%#$_{}])/g,'$1').replace(/~/g,' ');
const PRIMES=(/\\begin\{lstlisting\}\n(def primes[\s\S]*?)\\end\{lstlisting\}/.exec(tex)||[])[1];
function conv(t){
  const F=h=>'\u0000F'+h+'\u0000',kept=[],hold=h=>'\uE000'+(kept.push(h)-1)+'\uE001', // code is put back at the very end: its spaces, line breaks and symbols are its own
    code=c=>F('<div class="mq-cw">'+hold('<pre class="mq-code" tabindex="0"><code>'+esc(c.replace(/^\n+|\s+$/g,''))+'</code></pre>')+'</div>'),tt=c=>F(hold('<code>'+esc(c)+'</code>'));
  t=t.replace(TIKZ,p=>fs.existsSync(path.join(FIG,figOf(p)))?F('<p class="mq-img"><img src="quant/fig/'+figOf(p)+'" alt="Diagram" loading="lazy"></p>'):'\\begin{tikzpicture}\\end{tikzpicture}')
    .replace(/\\begin\{lstlisting\}(?:\[[^\]]*\])?([\s\S]*?)\\end\{lstlisting\}/g,(_,c)=>code((/\bprimes\(/.test(c)&&!/def primes/.test(c)?PRIMES+'\n':'')+c.replace(/^\n+/,'')))
    .replace(/\\lstinline([|!+])([\s\S]*?)\1/g,(_,d,c)=>tt(c))
    // grids of digits
    .replace(/\\begin\{center\}\s*(?:\\(?:tiny|scriptsize|small|footnotesize)\s*)?\\ttfamily([\s\S]*?)\\end\{center\}/g,(_,c)=>code(c.replace(/\\newline|\\\\|\\qquad|\\quad/g,'\n').replace(/\{?\\color\{[^}]*\}|\\(?:textbf|mathbf)|[{}]/g,'').replace(/~/g,' ').replace(/\$/g,'').replace(/ *\n\s*/g,'\n')));
  for(let i;(i=t.indexOf('\\texttt{'))>=0;){const r=arg(t,i+7);t=t.slice(0,i)+tt(un(r[0]))+t.slice(r[1])}
  for(let i;(i=t.indexOf('\\href{'))>=0;){const u=arg(t,i+5),x=arg(t,u[1]);t=t.slice(0,i)+F(A(esc(un(u[0])),esc(un(x[0]).replace(/\\emph|[{}]/g,''))))+t.slice(x[1])}
  t=t.replace(/\\(sQG|sQV|sBS|sQP|sPQ|sHS|sQT|GR|PE|GB|PB|PR|NC|SW|CL)\b(\{[^{}]*\})?/g,m=>F(srcHtml(m)))
    .replace(/\\E(?![a-zA-Z])/g,'\\mathbb{E}').replace(/\\P(?![a-zA-Z])/g,'\\mathbb{P}').replace(/\\R(?![a-zA-Z])/g,'\\mathbb{R}').replace(/\\(Var|Cov)(?![a-zA-Z])/g,'\\operatorname{$1}').replace(/\\dd(?![a-zA-Z])/g,'\\,\\mathrm{d}')
    .replace(/\{\\raggedright\s*([\s\S]*?)\\par\}/g,'$1').replace(/\\\^\{?([aeiouAEIOU])\}?/g,(_,c)=>(c+'\u0302').normalize('NFC')).replace(/\\'\{?([a-zA-Z])\}?/g,(_,c)=>(c+'\u0301').normalize('NFC')).replace(/\\"\{?([a-zA-Z])\}?/g,(_,c)=>(c+'\u0308').normalize('NFC'))
    .replace(/\\(small|footnotesize|scriptsize|tiny|scshape|raggedright|Large)(?![a-zA-Z])\s*/g,'').replace(/\\begin\{enumerate\}\[[^\]]*\]/g,'\\begin{enumerate}').replace(/\\kern-?[\d.]*pt\s*/g,'').replace(/\\textquotesingle(\{\}|\s)?/g,"'")
    .replace(/\\newline\s*/g,'\\\\ ').replace(/\\par(?![a-zA-Z])\s*/g,'\n\n').replace(/\\enspace\s*/g,' ').replace(/\\pounds\s*(?![a-zA-Z])/g,'£').replace(/\\textsuperscript\{([^{}]*)\}/g,(_,x)=>F('<sup>'+x+'</sup>'))
    .replace(/\\hspace\*?\{[^{}]*\}/g,'').replace(/p\{\.\d+\\linewidth\}/g,'l').replace(/\\colon(?![a-zA-Z])/g,':');
  return htmlOf(t,{drawing:()=>null,included:()=>null}).replace(/\\ /g,' ').replace(/<p>\s*<\/p>/g,'').replace(/\uE000(\d+)\uE001/g,(_,k)=>kept[+k]);
}

/* ---------- the problems ---------- */
const LV={B:1,E:2,M:3,H:4},qs=[],sols={},seen=new Set(),bad=[];let topic=null;
const re=/^\\topic\{([^}]*)\}|^\\s?prob(?=[[{])|^\\level\{([^}]*)\}/gm;const starts=[];for(let m;(m=re.exec(tex));)starts.push([m.index,m[1],re.lastIndex,m[2]]);let group=null;
starts.forEach(([i,t,at,lv],k)=>{
  if(lv){group=/^(Basic|Easy|Medium|Hard)$/.test(lv)?null:lv;return} // "Grid Puzzles", "Project Euler": groups inside a topic
  if(t)group=null;
  if(t){topic=t.replace(/^Programming Problems from /,'');return}
  let j=at,name=null;if(tex[j]==='['){const e=tex.indexOf(']',j);name=tex.slice(j+1,e);j=e+1}
  const L=arg(tex,j),S=arg(tex,L[1]);let raw=tex.slice(S[1],starts[k+1]?starts[k+1][0]:tex.length);
  const extra=[];raw=raw.replace(/^\s*(?:\\(also|asked)\{)/,m=>m);
  for(let m;(m=/^\s*\\(also|asked)\{/.exec(raw));){const r=arg(raw,m[0].length-1);extra.push((m[1]==='asked'?'asked in: ':'')+r[0]);raw=raw.slice(r[1])}
  const s=raw.search(/\\sol(?![a-zA-Z])/);if(s<0){bad.push(k);return}
  const st=raw.slice(0,s).trim(),so=raw.slice(s+4).trim(),fm=new Set(),parts=[];
  for(const x of[S[0],...extra]){const[h,f]=firms(srcHtml(x));f.forEach(v=>fm.add(v));if(h.trim())parts.push(h.trim().replace(/[;,]$/,'').replace(/, (title only|completed)$/,''))}
  let id=sha('quant'+st);while(seen.has(id))id=sha(id);seen.add(id);
  const body=conv(st),q={id,course:'quant',topic,subtopic:group,level:LV[L[0]]||null,marks:null,source:plain(parts[0]||'').replace(/ \((rated|CC|\d+\/10).*?\)/g,''),ref:null,srcx:parts.join(' · '),oos:false,
    shape:body.replace(/<[^>]+>/g,'').length<=260?'short':'multi',s:1,body};
  if(name)q.name=name.replace(/'/g,'’');if(fm.size)q.firms=[...fm];
  qs.push(q);sols[id]=conv(so);
});
// a reworded problem keeps the id it had (the old problem whose question and solution share most words with it), so ticks and flags stay with it
{let old=[],os={};try{old=JSON.parse(fs.readFileSync(path.join(OUT,'bank-quant.json'),'utf8')).questions;os=JSON.parse(fs.readFileSync(path.join(OUT,'bank-quant-sol.json'),'utf8'))}catch(_){}
  const W=(q,S)=>[q.body,S[q.id]||''].map(h=>new Set(h.replace(/<[^>]+>/g,' ').toLowerCase().match(/[a-z]{3,}|\d+/g)||[])),sim=(a,b)=>{let k=0;for(const x of a)if(b.has(x))k++;return k/(a.size+b.size-k||1)},now=new Set(qs.map(q=>q.id)),was=new Set(old.map(q=>q.id)),gone=old.filter(q=>!now.has(q.id)).map(q=>[q,W(q,os)]),pairs=[];let n=0;
  for(const q of qs)if(!was.has(q.id)){const w=W(q,sols);for(const[o,v]of gone){const j=sim(w[0],v[0]),k=sim(w[1],v[1]);if(j>=.55||k+.6*j>=.62)pairs.push([j+k,q,o.id])}}
  const used=new Set(),done=new Set();for(const[,q,id]of pairs.sort((a,b)=>b[0]-a[0])){if(used.has(id)||done.has(q))continue;used.add(id);done.add(q);sols[id]=sols[q.id];delete sols[q.id];q.id=id;n++}
  console.log('was',old.length,'| unchanged',qs.filter(q=>was.has(q.id)).length-n,'| reworded, id kept',n,'| new',qs.filter(q=>!was.has(q.id)).length,'| removed',gone.length-n)}
fs.writeFileSync(path.join(OUT,'bank-quant.json'),JSON.stringify({v:1,course:'quant',levels:{1:'A one-step puzzle or a known trick.',2:'One idea, worked out in a few lines.',3:'Several steps, or an idea that takes finding.',4:'The hardest interview questions.'},questions:qs}));
fs.writeFileSync(path.join(OUT,'bank-quant-sol.json'),JSON.stringify(sols));
const c={};for(const q of qs)c[q.topic]=(c[q.topic]||0)+1;const F={};for(const q of qs)for(const f of q.firms||[])F[f]=(F[f]||0)+1;
console.log(qs.length,'questions',c,'\nfirms',Object.keys(F).length,Object.entries(F).sort((a,b)=>b[1]-a[1]).slice(0,12).map(x=>x.join(' ')).join(', '),'\nno solution',bad.length,'missing figures',JSON.stringify(qs).split('[Diagram').length-1);
