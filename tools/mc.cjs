/* Which questions are multiple choice. The importers know the ones whose choices are a list; the rest have them in a table (a row or a
   column for each of A to D), typed out in the text, or in pictures, and were filed with the written questions.
   isMC(question, answer) says how the choices are given: 'list', 'rows', 'columns', 'text', 'pictures', or '' for a written question */
'use strict';
const text=h=>h.replace(/<[^>]+>/g,' ').replace(/&nbsp;|\u00a0/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
const letter=s=>{const m=/^[([]?\s*(?:\\(?:text|mathbf|textbf|mathrm)\{)?([A-Da-d])\}?\s*[)\].:]?$/.exec(s.replace(/\$/g,'').trim());return m?m[1].toUpperCase():''};
const inOrder=l=>{let k=0;for(const x of l)if(x==='ABCD'[k])k++;return k===4};
function tables(b){return[...b.matchAll(/<table\b[\s\S]*?<\/table>/g)].map(t=>[...t[0].matchAll(/<tr\b[\s\S]*?<\/tr>/g)].map(r=>[...r[0].matchAll(/<t([dh])\b[^>]*>([\s\S]*?)<\/t\1>/g)].map(c=>text(c[2]))))}
// the letter an answer opens with, if it opens with one ("C", "B. Because …", "D Statement I …"), not the word "A" of a sentence
const key=sol=>{const t=text(String(sol||'')).replace(/^(?:(?:Correct )?Answer|Solution|Student response)s?:?\s*/i,'');let m=/^[([]?([A-D])(?:[)\].:,;]|\s*$|\s+(?:because|as|since|[–—-])\s)/.exec(t);if(m)return m[1];m=/^([B-D])\s+(?=[A-Z$\\(\d])/.exec(t)||/^(A)\s+(?=(?:The|This|These|It|If|As|In|When|Since|Because|Only|For|By|At|All|From|Both|Using|There|Statement|Option|An?)\s|[$\\(])/.exec(t);return m?m[1]:''};
// asks for something to be written: a sentence that opens with an instruction
const WRITE=/(?:^|[.?!:)\]]\s+|\band (?:hence )?)(?:With reference[^.]{0,60}, |Using[^.]{0,80}, )?(?:Explain|Describe|Outline|Calculate|Discuss|Justify|Evaluate|Assess|Compare|Analyse|Draw|Sketch|Construct|Show|Write|Account|Plot|Graph|Propose|Design|Determine|explain|describe|justify|calculate)\b/;
const ASK=/\b(?:which|what|how|who|where|when|why|identif(?:y|ies)|correct(?:ly)?|best|most likely|would|is|are|will)\b/i;
function isMC(q,sol){const b=q.body||'',marks=(b.match(/class="mq-mk"/g)||[]).length,parts=/<ol class="mq-parts/.test(b),k=key(sol);
  if(/class="mq-choices/.test(b)){const after=text(b.slice(b.lastIndexOf('</ol>')));return/\b(?:Show your working|Explain|Justify|Give reasons?)\b/.test(after)?'':'list'}
  if(/\bDraw the struct|[Jj]ustify your|[Bb]riefly explain/.test(text(b)))return'';
  if(marks>1||+q.marks>1||parts&&!k||q.shape==='exp')return'';
  const T=tables(b),s=text(b.replace(/<table\b[\s\S]*?<\/table>/g,' ')),written=WRITE.test(s);let how='';
  for(const t of T){const first=t.map(r=>r.map(letter).find(Boolean)||'').filter(Boolean);if(inOrder(first)&&first.length<=5)how='rows';else if(t.some(r=>inOrder(r.map(letter))))how=how||'columns'}
  if(how==='rows')return k||!written&&!marks&&ASK.test(s)&&!text(String(sol||''))||!written&&/\b(?:which|what)\b/i.test(s)&&!marks?'rows':'';
  if(how==='columns')return k&&!written||/\bwhich (?:of the following )?(?:column|option)/i.test(s)?'columns':'';
  if(!written&&marks<2&&(/<img/.test(b)&&/\bwhich (?:one )?of the (?:following|graphs|diagrams|options)\b/i.test(s)||T.length&&/\bwhich row\b/i.test(s)))return T.length?'rows':'pictures';
  if(!k||written||marks)return'';
  if(/<img/.test(b))return'pictures';
  return T.length||/not shown|blank in the source/i.test(s)||/\bwhich\b/i.test(s)?'lost':''}
module.exports={isMC,key,text,tables,letter};

/* node tools/mc.cjs [--say]: files every bank's questions rightly (run after an import, like bank-tags.cjs) */
if(require.main===module){const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..'),F=['maths/bank-adv','maths/bank-mx1','maths/bank-mx2','physics/bank-phys','chem/bank-chem','bio/bank-bio','legal/bank-legal','economics/bank-economics','business/bank-business','history/bank-history'];
  for(const f of F){const p=path.join(R,f+'.json');if(!fs.existsSync(p))continue;const D=JSON.parse(fs.readFileSync(p,'utf8')),held=[],sp=path.join(R,f+'-sol.json'),S=fs.existsSync(sp)?JSON.parse(fs.readFileSync(sp,'utf8')):{},c={},hs=/^(legal|economics|business|history)/.test(f);let out=0;
    // choices that are all in one picture leave an empty list behind; choices that nobody has can't be answered, so the question waits
    D.questions=D.questions.filter(q=>{const m=/<ol class="mq-choices[^"]*">((?:<li[^>]*>(?:<p class="mq-(?:img|fig)">(?:(?!<\/p>)[\s\S])*<\/p>)?<\/li>\s*)+)<\/ol>/.exec(q.body);
      if(m&&(m[1].match(/<li[^>]*><\/li>/g)||[]).length>=3){const pic=(m[1].match(/<p class="mq-img">[\s\S]*?<\/p>/)||[''])[0],rest=q.body.replace(m[0],pic);if(/<img/.test(rest)&&!/notshowninthesource/.test(m[0]))q.body=rest;else{held.push(q.source+' '+q.ref);return false}q.shape='mc'}
      if(q.shape!=='exp'&&isMC(q,S[q.id]||q.sol)==='lost'&&/not shown|blank in the source/i.test(q.body)){held.push(q.source+' '+q.ref);return false}return true});
    for(const q of D.questions){const w=isMC(q,S[q.id]||q.sol);if(w&&q.shape!=='mc'){q.shape='mc';if(hs)q.level=1;c[w]=(c[w]||0)+1}else if(!w&&q.shape==='mc'&&/class="mq-choices/.test(q.body)){q.shape='short';if(hs&&q.level===1)q.level=2;out++}}
    fs.writeFileSync(p,JSON.stringify(D));console.log(f,'now multiple choice',JSON.stringify(c),'| now written',out,'| held back, no choices',held.join('; '))}}
