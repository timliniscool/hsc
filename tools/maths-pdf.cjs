/* One PDF of every Maths question in the bank, set like the original "Problems in HSC Mathematics" books
   (book, 11pt A4: Part per course, Chapter per topic, Section per level, "Problem 3.12" with the source on the right).
   No LaTeX: the maths is pre-rendered with KaTeX, then the page is printed to PDF by Edge or Chrome.
   node tools/maths-pdf.cjs <out folder> */
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const ROOT=path.join(__dirname,'..'),OUT=path.resolve(process.argv[2]||path.join(ROOT,'..','maths-book'));fs.mkdirSync(OUT,{recursive:true});
const katex=require(path.join(ROOT,'js/vendor/katex-0.16.11/katex.min.js'));
const src=fs.readFileSync(path.join(ROOT,'js/maths/maths.js'),'utf8'),MACROS=eval('('+/const MACROS=(\{[\s\S]*?\});/.exec(src)[1]+')');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const un=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
/* the maths is typeset in the page by KaTeX auto-render with the site's own options, text node by text node,
   so a price such as "$32 000" in the words can't swallow the HTML up to the next $ */
const maths=h=>h.replace(/src="maths\//g,'src="'+path.join(ROOT,'maths').replace(/\\/g,'/')+'/').replace(/ loading="lazy"/g,'');
const COURSES=[['adv','Mathematics Advanced'],['mx1','Mathematics Extension 1'],['mx2','Mathematics Extension 2']];
const banks=JSON.parse(fs.readFileSync(path.join(ROOT,'maths/banks.json'),'utf8')).banks;
const Q=[],seen=new Set();for(const b of banks)for(const q of JSON.parse(fs.readFileSync(path.join(ROOT,'maths',b.file),'utf8')).questions)if(!seen.has(q.id)){seen.add(q.id);Q.push(q)}
const LV=banks.find(b=>b.course==='adv').levels||{};
let body='',toc='',ch=0,total=0,cnt=0;const chunks=[];const cut=()=>{if(body){chunks.push(body);body='';cnt=0}}; // printed in pieces of ~600 problems: one browser page for the whole book needs 7 GB+
for(const [c,name] of COURSES){
  const qs=Q.filter(q=>q.course===c);if(!qs.length)continue;
  const topics=[...new Set(qs.map(q=>q.topic||name))];
  cut();body+=`<section class="part" id="p-${c}"><p class="part-k">Part</p><h1>${esc(name)}</h1><p class="part-n">${qs.length.toLocaleString('en-AU')} problems</p></section>`;
  toc+=`<li class="t-part"><a href="#p-${c}">${esc(name)}</a></li>`;
  for(const t of topics){
    ch++;const tq=qs.filter(q=>(q.topic||name)===t);
    body+=`<section class="chap" id="c${ch}"><p class="chap-k">Chapter ${ch}</p><h2>${esc(t)}</h2>`;
    toc+=`<li><a href="#c${ch}"><span>${ch}</span>${esc(t)}</a><em>${tq.length}</em></li>`;
    let n=0;const lvls=[...new Set(tq.map(q=>q.level==null?99:q.level))].sort((a,b)=>a-b);
    for(const l of lvls){
      body+=`<h3>${l===99?'Unrated':'Level '+l}</h3>`;
      for(const q of tq.filter(q=>(q.level==null?99:q.level)===l)){n++;total++;
        const s=q.source?(q.source==='HSC'?'HSC':q.source):'';
        body+=`<div class="prob"><p class="ph"><b>Problem ${ch}.${n}</b><span>(${esc(s.replace(/\\(?=[#&%_$])/g,''))})${q.oos?' <i class="oos">oos</i>':''} <small>${esc((q.ref||'').replace(/\\(?=[#&%_$])/g,''))}</small></span></p><div class="pb">${maths(q.body)}</div></div>`;
      }
    }
    body+='</section>';cnt+=tq.length;if(cnt>=600)cut();
  }
  cut();
}
const lv=Object.entries(LV).map(([k,v])=>`<tr><td>${k}</td><td>${esc(v)}</td></tr>`).join('');
const KX=path.join(ROOT,'js/vendor/katex-0.16.11').replace(/\\/g,'/');

const HEAD=`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Problems in HSC Mathematics</title>
<link rel="stylesheet" href="file:///${KX}/katex.min.css"><script src="file:///${KX}/katex.min.js"></script><script src="file:///${KX}/auto-render.min.js"></script><style>
@page{size:A4;margin:17mm 16mm 18mm}
html{font:12.5pt/1.45 KaTeX_Main,'Latin Modern Roman','CMU Serif',Georgia,serif;color:#111}
body{margin:0}
.title{height:240mm;display:flex;flex-direction:column;justify-content:center;text-align:center;break-after:page}
.title h1{font-size:30pt;font-weight:400;margin:0 0 6mm}.title p{font-size:13pt;margin:2mm 0}.title .sub{font-style:italic}
.front h2,.toc h2{font-size:20pt;font-weight:400;margin:0 0 6mm}
.front{break-after:page}.front table{border-collapse:collapse;margin-top:3mm}.front td{padding:1.2mm 4mm 1.2mm 0;vertical-align:top}.front td:first-child{font-weight:700}
.toc{break-after:page}.toc ol{list-style:none;padding:0;margin:0}.toc li{display:flex;gap:3mm;margin:.6mm 0}.toc li a{flex:1;color:inherit;text-decoration:none}.toc li span{display:inline-block;width:9mm}
.toc li em{font-style:normal;color:#555}.toc .t-part{margin-top:4mm;font-weight:700;font-size:12pt}
.part{height:230mm;display:flex;flex-direction:column;justify-content:center;text-align:center;break-before:page;break-after:page}
.part h1{font-size:28pt;font-weight:400;margin:2mm 0}.part-k{font-size:14pt;margin:0;font-variant:small-caps;letter-spacing:.08em}.part-n{font-style:italic}
.chap{break-before:page}.chap-k{font-size:14pt;margin:14mm 0 2mm}.chap h2{font-size:22pt;font-weight:700;margin:0 0 10mm}
h3{font-size:15pt;margin:7mm 0 3mm;break-after:avoid}
.prob{margin:0 0 4.5mm;break-inside:avoid-page}.ph{display:flex;justify-content:space-between;gap:4mm;margin:0 0 1mm;break-after:avoid}.ph span{font-size:10.5pt}.ph small{font-size:9.5pt}
.oos{color:#8a1f1f;font-style:normal;font-variant:small-caps}
.pb p{margin:0 0 1.2mm}.pb ol{list-style:none;padding:0;margin:1mm 0}.pb ol>li{position:relative;padding-left:7mm;margin:.8mm 0}.pb ol>li::before{position:absolute;left:0}
.pb .mq-parts{counter-reset:a}.pb .mq-parts>li{counter-increment:a}.pb .mq-parts>li::before{content:"(" counter(a,lower-alpha) ")"}
.pb .mq-sub{counter-reset:r}.pb .mq-sub>li{counter-increment:r}.pb .mq-sub>li::before{content:"(" counter(r,lower-roman) ")"}
.pb .mq-choices{counter-reset:c}.pb .mq-choices>li{counter-increment:c}.pb .mq-choices>li::before{content:"(" counter(c,upper-alpha) ")"}
.pb .mq-bullets>li::before{content:"•"}.pb ol>li.mq-l::before{content:attr(data-l)}
.pb .mq-c,.pb .mq-img{text-align:center;margin:1.5mm 0}.pb .mq-img img{max-width:88%;max-height:85mm}.pb .mq-fig{display:none}
.pb .mq-pb{display:block;content:"";margin-top:1.2mm}.pb table{border-collapse:collapse;margin:1.5mm auto}.pb td{border:.3mm solid #999;padding:.6mm 2.5mm}
.katex{font-size:1.07em}.katex-display{margin:1.4mm 0}
</style></head><body>
`,SCRIPT=`<script>const KO={delimiters:[{left:'\\\\[',right:'\\\\]',display:true},{left:'$',right:'$',display:false}],macros:${JSON.stringify(MACROS)},throwOnError:false,strict:'ignore'};let bad=0;document.querySelectorAll('.pb').forEach(el=>{try{renderMathInElement(el,KO)}catch(_){bad++}});document.body.dataset.bad=bad</script>`;
const page=b=>HEAD+b+SCRIPT+'</body></html>';
const br=['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe'].find(f=>fs.existsSync(f));
const docs=[`<section class="title"><h1>Problems in HSC Mathematics</h1><p class="sub">Advanced · Extension 1 · Extension 2</p><p>${total.toLocaleString('en-AU')} problems</p><p style="margin-top:20mm">HSC Question Bank</p></section>
<section class="front"><h2>Difficulty levels</h2><table>${lv}</table></section>
<section class="toc"><h2>Contents</h2><ol>${toc}</ol></section>
`,...chunks],parts=[];
docs.forEach((b,i)=>{const hf=path.join(OUT,`_part${i}.html`),pf=path.join(OUT,`_part${i}.pdf`);fs.writeFileSync(hf,page(b));
  execFileSync(br,['--headless=new','--disable-gpu','--no-pdf-header-footer','--run-all-compositor-stages-before-draw','--virtual-time-budget=300000','--print-to-pdf='+pf,'file:///'+hf.replace(/\\/g,'/')],{stdio:'ignore',timeout:1800000});
  parts.push(pf);console.log('piece',i+1,'of',docs.length,(fs.statSync(pf).size/1e6).toFixed(1),'MB')});
// one PDF: the pieces joined, page numbers stamped (not on the title page), a bookmark per Part and Chapter
const pdf=path.join(OUT,'Problems in HSC Mathematics.pdf');
execFileSync('python',['-W','ignore','-c',`
import fitz,sys,json,re
parts=json.loads(sys.argv[1]);out=fitz.open()
for p in parts: out.insert_pdf(fitz.open(p))
toc=[]
for i,pg in enumerate(out):
  if i: pg.insert_text((pg.rect.width/2-8,pg.rect.height-22),str(i+1),fontsize=10,fontname='tiro')
  t=pg.get_text()
  m=re.match(r'\\s*Part\\s*\\n(.+?)\\n',t)
  if m and 'problems' in t[:200]: toc.append([1,m.group(1).strip(),i+1])
  m=re.match(r'\\s*Chapter (\\d+)\\s*\\n(.+?)\\n',t)
  if m: toc.append([2 if toc else 1,'Chapter '+m.group(1)+': '+m.group(2).strip(),i+1])
out.set_toc(toc);out.save(sys.argv[2],garbage=3,deflate=True);print(len(out),'pages',len(toc),'bookmarks')
`,JSON.stringify(parts),pdf],{stdio:'inherit'});
for(const f of fs.readdirSync(OUT))if(/^_part\d+\.(pdf|html)$/.test(f))fs.unlinkSync(path.join(OUT,f));
console.log(total,'problems,',ch,'chapters, pdf',(fs.statSync(pdf).size/1e6).toFixed(1),'MB');
