/* A PDF per course (Advanced, Extension 1, Extension 2) of every Maths question in the bank, set like the original "Problems in HSC Mathematics" books
   (book, 11pt A4: Part per course, Chapter per topic, Section per level, "Problem 3.12" with the source on the right).
   No LaTeX: the maths is pre-rendered with KaTeX, then the page is printed to PDF by Edge or Chrome.
   Contents: each chapter, its subtopics and a button per difficulty level, all linked, with page numbers.
   node tools/maths-pdf.cjs [out folder] [adv mx1 mx2] */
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
/* invisible markers ("QZ" tokens in 2px white) stand where every link, link target and contents page number goes: the book is
   printed in pieces, so the links are put in afterwards by PyMuPDF from where the markers landed, and the markers removed */
const mk=t=>`<i class="mk">QZ${t}</i>`,btn=(id,txt,w)=>`<span class="btn ${w}">${mk('T'+id+'_'+w)}${txt}</span>`;
const lvOf=q=>q.level==null?99:q.level,lvName=l=>l===99?'Unrated':'Level '+l,sortL=a=>[...new Set(a)].sort((x,y)=>x-y);
function course(c,name){
  const qs=Q.filter(q=>q.course===c),LV=(banks.find(b=>b.course===c)||{}).levels||{};let body='',toc='',ch=0,cnt=0;const names={toc:'Contents'};const chunks=[];const cut=()=>{if(body){chunks.push(body);body='';cnt=0}};
  for(const t of [...new Set(qs.map(q=>q.topic||name))]){
    ch++;names['c'+ch]='Chapter '+ch+': '+t;const tq=qs.filter(q=>(q.topic||name)===t),subs=[...new Set(tq.map(q=>q.subtopic).filter(Boolean))];
    const groups=subs.length?subs.map((s,k)=>[s,'c'+ch+'s'+(k+1),tq.filter(q=>q.subtopic===s)]).concat(tq.some(q=>!q.subtopic)?[['Other','c'+ch+'s0',tq.filter(q=>!q.subtopic)]]:[]):[[null,'c'+ch,tq]];
    const nav=subs.length?'<table class="subs">'+groups.map(([s,id,g])=>`<tr><td class="sn">${mk('T'+id+'_row')}<i>${esc(s)}</i></td><td>${sortL(g.map(lvOf)).map(l=>btn(id+'l'+l,l===99?'U':l,'n')).join('')}</td><td class="pn">${mk('P'+id)}</td></tr>`).join('')+'</table>'
      :'<p class="nav">'+sortL(tq.map(lvOf)).map(l=>btn('c'+ch+'l'+l,lvName(l),'w')).join('')+'</p>';
    toc+=`<li class="t-ch"><span class="cn">${ch}</span><span class="ct">${mk('Tc'+ch+'_row')}${esc(t)}</span><span class="pn">${mk('Pc'+ch)}</span></li><li class="t-nav">${nav}</li>`;
    body+=`<section class="chap">${mk('Ac'+ch)}<p class="chap-k">Chapter ${ch}</p><h2>${esc(t)}</h2><div class="chnav">${nav}</div>`;
    let n=0;
    for(const [s,id,g] of groups){
      if(s)names[id]=s;for(const l of sortL(g.map(lvOf)))names[id+'l'+l]=lvName(l);
      if(s)body+=`<h3 class="sub">${mk('A'+id)}${esc(s)}</h3>`;
      for(const l of sortL(g.map(lvOf))){
        body+=`<h${s?4:3}>${mk('A'+id+'l'+l)}${lvName(l)}</h${s?4:3}>`;
        for(const q of g.filter(q=>lvOf(q)===l)){n++;
          const src=q.source?(q.source==='HSC'?'HSC':q.source):'';
          body+=`<div class="prob"><p class="ph"><b>Problem ${ch}.${n}</b><span>(${esc(src.replace(/\\(?=[#&%_$])/g,''))})${q.oos?' <i class="oos">oos</i>':''} <small>${esc((q.ref||'').replace(/\\(?=[#&%_$])/g,''))}</small></span></p><div class="pb">${maths(q.body)}</div></div>`}
      }
    }
    body+='</section>';cnt+=tq.length;if(cnt>=600)cut();
  }
  cut();
  const lv=Object.entries(LV).map(([k,v])=>`<tr><td>${k}</td><td>${esc(v)}</td></tr>`).join('');
  return {name,names,total:qs.length,chapters:ch,docs:[`<section class="title"><h1>Problems in HSC Mathematics</h1><p class="sub">${esc(name)}</p><p>${qs.length.toLocaleString('en-AU')} problems</p><p style="margin-top:20mm">HSC Question Bank</p></section>
<section class="front"><h2>Difficulty levels</h2><table>${lv}</table></section>
<section class="toc">${mk('Atoc')}<h2>Contents</h2><ol>${toc}</ol></section>`,...chunks]};
}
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
.toc{break-after:page}.toc ol{list-style:none;padding:0;margin:0}
.mk{position:absolute;left:0;top:0;font:normal 1px/1 Arial,sans-serif;color:#fff;white-space:nowrap}.ct>.mk,.sn>.mk{left:-5mm}h3>.mk,h4>.mk{top:-2.5mm}.toc{padding-top:3mm;position:relative}
.t-ch{display:flex;gap:2mm;margin:3.2mm 0 .8mm;font-weight:700;break-after:avoid}.t-ch .cn{width:8mm}.t-ch .ct{flex:1;position:relative}.t-ch em{font:normal 10pt/1.6 inherit;color:#666}
.pn{position:relative;width:12mm;text-align:right}.t-nav{margin:0 0 0 10mm;break-inside:avoid}
.nav{margin:.5mm 0}.btn{position:relative;display:inline-block;box-sizing:border-box;height:5mm;line-height:4.6mm;border:.3mm solid #9aa3ad;background:#f1f4f7;border-radius:.8mm;text-align:center;font-size:9pt;margin:0 1.2mm .8mm 0}
.btn.w{width:16mm}.btn.n{width:6mm}
.subs{border-collapse:collapse;width:100%}.subs td{padding:.3mm 0;vertical-align:middle}.subs .sn{position:relative;width:58%;font-size:10.5pt;padding-right:2mm}.subs .pn{font-size:10.5pt}
.chnav{margin:-4mm 0 9mm}.chnav .pn{display:none}
h3.sub{font-size:16pt;margin:9mm 0 2mm;border-bottom:.3mm solid #bbb;padding-bottom:1mm;position:relative}h4{font-size:13.5pt;margin:5mm 0 2.5mm;break-after:avoid;position:relative}
h3,h2{position:relative}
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
.chap{position:relative}.katex{font-size:1.07em}.katex-display{margin:1.4mm 0}
</style></head><body>
`,SCRIPT=`<script>const KO={delimiters:[{left:'\\\\[',right:'\\\\]',display:true},{left:'$',right:'$',display:false}],macros:${JSON.stringify(MACROS)},throwOnError:false,strict:'ignore'};let bad=0;document.querySelectorAll('.pb').forEach(el=>{try{renderMathInElement(el,KO)}catch(_){bad++}});document.body.dataset.bad=bad</script>`;
const page=b=>HEAD+b+SCRIPT+'</body></html>';
const br=['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe'].find(f=>fs.existsSync(f));
const only=process.argv.slice(3);
for(const [c,cname] of COURSES){if(only.length&&!only.includes(c))continue;
  const C=course(c,cname),parts=[];
  C.docs.forEach((b,i)=>{const hf=path.join(OUT,`_${c}${i}.html`),pf=path.join(OUT,`_${c}${i}.pdf`);fs.writeFileSync(hf,page(b));
    execFileSync(br,['--headless=new','--disable-gpu','--no-pdf-header-footer','--run-all-compositor-stages-before-draw','--virtual-time-budget=300000','--print-to-pdf='+pf,'file:///'+hf.replace(/\\/g,'/')],{stdio:'ignore',timeout:1800000});
    parts.push(pf);console.log(c,'piece',i+1,'of',C.docs.length)});
  const pdf=path.join(OUT,'Problems in HSC Mathematics '+cname.replace(/^Mathematics /,'')+'.pdf');
  execFileSync('python',['-W','ignore',path.join(__dirname,'maths-pdf-links.py'),JSON.stringify(parts),pdf,JSON.stringify(C.names)],{stdio:'inherit'});
  console.log(C.total,'problems,',C.chapters,'chapters ->',path.basename(pdf),(fs.statSync(pdf).size/1e6).toFixed(1),'MB')}
for(const f of fs.readdirSync(OUT))if(/^_\w+\d+\.(pdf|html)$/.test(f))fs.unlinkSync(path.join(OUT,f));
