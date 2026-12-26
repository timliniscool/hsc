/* The pages people share and search engines list: a real address for each page of the site (physics/, maths/ib/ …), because the part of
   an address after # is never sent to them. Each is a copy of index.html with its own title, text, picture and canonical address, so it
   opens as that page; ?q=<id> opens a question. Run after tools/stamp.cjs, whose version numbers they carry (stamp --check looks).
   Also draws the pictures (icons/share/*.png, 1200 x 630) with a real question or experiment from the page.
   node tools/share-cards.cjs            writes the pages and draws the pictures (needs RecallHSC's Playwright)
   node tools/share-cards.cjs --pages    writes the pages only */
'use strict';
const fs=require('fs'),path=require('path'),http=require('http'),crypto=require('crypto');
const R=path.join(__dirname,'..'),SITE='https://timliniscool.github.io/hsc/',J=f=>JSON.parse(fs.readFileSync(path.join(R,f),'utf8')).questions;
const maths=[...J('maths/bank-adv.json'),...J('maths/bank-mx1.json'),...J('maths/bank-mx2.json'),...JSON.parse(fs.readFileSync(path.join(R,'maths/banks.json'),'utf8')).banks.filter(b=>b.trials).flatMap(b=>J('maths/'+b.file))],ib=J('maths/bank-ib.json'),h3=J('maths/bank-h3.json'),phys=J('physics/bank-phys.json').filter(q=>!q.inv),eng=J('english/bank-eng.json'),quant=J('quant/bank-quant.json'),bio=J('bio/bank-bio.json'),chem=J('chem/bank-chem.json');
const n=x=>x.toLocaleString('en-AU');
/* dir: its address; go: the page; big: the picture's title; hue: its colour; the picture is the subject's symbol (SYM below) */
const PAGES=[
  {dir:'',big:'HSC Question Bank',title:'HSC Question Bank',text:'',hue:205},
  {dir:'maths',go:'maths',big:'Mathematics',title:'Mathematics · HSC Question Bank',text:`${n(maths.length)} questions for Advanced, Extension 1 and Extension 2, from HSC papers, school trials and textbooks. Pick a topic and a level from 1 to 6.`,hue:212},
  {dir:'maths/ib',go:'maths/ib',big:'Integration Bee',title:'Integration Bee · HSC Question Bank',text:`${n(ib.length)} integrals from MIT, Berkeley, UK, Caltech and other integration bees, from a first substitution to olympiad finals.`,hue:265},
  {dir:'maths/h3',go:'maths/h3',big:'H3 Mathematics',title:'H3 Mathematics · HSC Question Bank',text:`${n(h3.length)} Singapore H3 problems: proof, number theory, inequalities and functions, for students who want more than Extension 2.`,hue:345},
  {dir:'physics',go:'physics',big:'Physics',title:'Physics · HSC Question Bank',text:`${n(phys.length)} HSC Physics questions from HSC papers, trials and practice sets by module and dot point, with marks and worked solutions.`,hue:190},
  {dir:'physics/theory',go:'physics/theory',big:'Physics theory',title:'Physics theory · HSC Question Bank',text:'Modules 5 to 8 lesson by lesson, with 38 experiments to run in the browser: Newton’s cannon, motors, the photoelectric effect, the life of a star and more.',hue:168},
  {dir:'chem',go:'chem',big:'Chemistry',title:'Chemistry · HSC Question Bank',text:`${n(chem.length)} HSC Chemistry questions from HSC papers and trials by module and dot point, with marks and worked solutions.`,hue:262},
  {dir:'chem/theory',go:'chem/theory',big:'Chemistry theory',title:'Chemistry theory · HSC Question Bank',text:'Modules 5 to 8 in syllabus order, with 22 experiments to run in the browser: titrations, equilibrium, galvanic cells, spectra, a Haber plant and more.',hue:262},
  {dir:'bio',go:'bio',big:'Biology',title:'Biology · HSC Question Bank',text:`${n(bio.length)} HSC Biology questions from HSC papers and trials by module and dot point, with marks and worked solutions.`,hue:140},
  {dir:'bio/theory',go:'bio/theory',big:'Biology theory',title:'Biology theory · HSC Question Bank',text:'Modules 5 to 8 dot point by dot point, with 25 experiments to run in the browser: meiosis, mutations, gels, outbreaks, the nephron and more.',hue:128},
  {dir:'english',go:'english',big:'English',title:'English · HSC Question Bank',text:`${n(eng.length)} HSC English Advanced questions from HSC papers and trials: short answers with their texts, and extended responses by module.`,hue:28},
  {dir:'music',go:'music',big:'Music',title:'Music guides · HSC Question Bank',text:'HSC Music 2 guides: the aural exam concept by concept, and Sculthorpe, Kats-Chernin and Fauré bar by bar, with engraved examples that play.',hue:322},
  {dir:'music/aural',go:'music/aural',big:'Aural',title:'Aural training · HSC Question Bank',text:`Melodic dictation from ${JSON.parse(fs.readFileSync(path.join(R,'js/aural/library.json'),'utf8')).items.filter(x=>!x.hidden).length} real recordings, practice melodies and sight-singing, with your answers marked. For HSC Music.`,hue:300},
  {dir:'quant',go:'quant',big:'Quant',title:'Quant interview problems · HSC Question Bank',text:`${n(quant.length)} quant interview problems with worked solutions: brainteasers, probability, markets and coding, tagged with the firms that asked them.`,hue:150}];
{const B={legal:['Legal Studies',24,'Crime, Human Rights and the options'],economics:['Economics',158,'all four topics'],business:['Business Studies',44,'Operations, Marketing, Finance and Human Resources'],history:['History',8,'Ancient, Modern and Extension']};
  const UP=JSON.parse(fs.readFileSync(path.join(__dirname,'extra.json'),'utf8'));for(const k in B){if(!UP.includes(k))continue;const Q=J(`${k}/bank-${k}.json`),[name,hue,what]=B[k],q=Q.find(q=>q.shape==='mc'&&q.source==='HSC'&&!/<img|<table/.test(q.body)&&q.body.length<620)||Q[0];
    PAGES.push({dir:k,go:k,big:name,title:name+' · HSC Question Bank',text:`${n(Q.length)} HSC ${name} questions from HSC papers and trials, on ${what}, with answers and notes.`,hue},
      ...['essays','library'].map(x=>({dir:k+'/'+x,go:k+'/'+x,big:name+(x==='essays'?' essays':' class notes'),title:name+(x==='essays'?' essays':' class notes')+' · HSC Question Bank',text:(x==='essays'?'Exemplar essays':'Class notes')+` for HSC ${name}, by topic.`,hue})),
      {dir:k+'/theory',go:k+'/theory',big:name+' theory',title:name+' theory · HSC Question Bank',text:`Notes for HSC ${name}, syllabus point by syllabus point.`,hue})}}
// the home page counts every subject's questions, as the subjects' own pages do
{const all={};for(const p of PAGES){const m=/^([\d,]+) /.exec(p.text);if(p.dir&&!p.dir.includes('/')&&m)all[p.dir]=+m[1].replace(/,/g,'')}const k=Object.keys(all).length;const all_=n(Object.values(all).reduce((a,b)=>a+b,0));PAGES[0].text=`Always free: ${all_} practice questions for the HSC, by topic, in ${k} subjects, with worked solutions and theory notes. No ads, no sign-up.`;PAGES[0].card=`${all_} questions in ${k} subjects. Always free.`}
// every page says so: it costs nothing and needs no account
for(const p of PAGES.slice(1))p.text=p.text.replace(/\s*$/,'')+' Always free, no sign-up.';
// Flagged and Ticked off have an address too (for a refresh), with their subject's picture
for(const p of PAGES.filter(p=>/^(maths|physics|chem|bio|english|quant|legal|economics|business|history)$/.test(p.dir)))for(const[k,l]of[['flagged','Flagged'],['ticked','Ticked off']])PAGES.push({...p,dir:p.dir+'/'+k,go:p.dir+'/'+k,big:p.big+': '+l,title:l+' · '+p.title,img:p.dir});
const esc=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'),pic=p=>'icons/share/'+((p.img||p.dir).replace(/\//g,'-')||'home')+'.png';

/* the picture: the name on the left; on the right the subject's own symbol, where the star is on the home page, with the orbits round it */
const SYM={maths:'i-maths','maths/ib':'i-int','maths/h3':'i-star',physics:'i-physics',chem:'i-chem',bio:'i-bio',english:'i-english',music:'i-music','music/aural':'i-ear',quant:'i-quant',legal:'i-legal',economics:'i-econ',business:'i-biz',history:'i-history'};
const HTML=fs.readFileSync(path.join(R,'index.html'),'utf8'),glyph=id=>{const l=[...HTML.matchAll(new RegExp('<symbol id="'+id+'" viewBox="([^"]+)">([\\s\\S]*?)</symbol>','g'))].pop();if(!l)throw new Error('no symbol '+id);return l};
const CARD=p=>{const id=SYM[p.dir]||SYM[p.dir.split('/')[0]],g=id&&glyph(id),rings=[218,268,325,388,455].map((r,i)=>`<ellipse cx="860" cy="315" rx="${r*1.12}" ry="${r*.63}" transform="rotate(-7 860 315)" stroke-opacity="${(.62-.08*i).toFixed(2)}"/>`).join(''),
    dots=[[218,.4],[268,2.5],[325,4.3],[388,5.6]].map(([r,a])=>{const x=Math.cos(a)*r*1.12,y=Math.sin(a)*r*.63,t=-7*Math.PI/180;return`<circle cx="${(860+x*Math.cos(t)-y*Math.sin(t)).toFixed(1)}" cy="${(315+x*Math.sin(t)+y*Math.cos(t)).toFixed(1)}" r="5"/>`}).join('');
  const logo='<rect width="512" height="512" rx="144" fill="#0369a1"/><rect x="136" y="140" width="240" height="56" rx="28" fill="#fff"/><rect x="136" y="228" width="176" height="56" rx="28" fill="#fff" opacity=".7"/><rect x="136" y="316" width="112" height="56" rx="28" fill="#fff" opacity=".42"/>';
  return`<!doctype html><html><head><meta charset="utf-8"><base href="/"><link rel="stylesheet" href="css/site.css"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Literata:opsz,wght@7..72,400&display=block"><style>
html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#f4f9ff!important}body::before,body::after{display:none!important}
.o{position:absolute;inset:0;fill:none;stroke:#9cc3e2;stroke-width:1.5}.o circle{fill:#0b1324;stroke:none}.d{position:absolute;left:730px;top:185px;width:260px;height:260px;border-radius:50%;background:#f4f9ff}
.g{position:absolute;left:760px;top:215px;width:200px;height:200px;overflow:visible;fill:none;stroke:#0369a1;stroke-width:1.15;stroke-linecap:round;stroke-linejoin:round}.g.h{stroke:none}
.l{position:absolute;left:64px;top:56px;bottom:56px;width:500px;display:flex;flex-direction:column;color:#0b1324}.b{display:flex;align-items:center;gap:14px;font:600 24px Inter,sans-serif}.b svg{width:44px;height:44px}
h1{margin:auto 0 0;font:400 ${p.big.length>18?58:p.big.length>12?68:90}px/1.06 Literata,Georgia,serif;letter-spacing:-.025em;color:#0b1324;text-shadow:0 0 14px #f4f9ff,0 0 14px #f4f9ff}.t{margin:20px 0 auto;max-width:430px;text-wrap:balance;font:400 26px/1.4 Inter,sans-serif;color:#475569;text-shadow:0 0 10px #f4f9ff,0 0 10px #f4f9ff}
</style></head><body><svg class="o" viewBox="0 0 1200 630">${rings}${dots}</svg><div class="d"></div>${g?`<svg class="g" viewBox="${g[1]}">${g[2]}</svg>`:`<svg class="g h" viewBox="0 0 512 512">${logo}</svg>`}
<div class="l"><div class="b"><svg viewBox="0 0 512 512">${logo}</svg>${p.dir?'HSC Question Bank':'timliniscool.github.io/hsc'}</div><h1>${p.big}</h1><p class="t">${p.card||p.text.split(/[:.](?= )|, from |, with | from /)[0]}</p></div></body></html>`};

const ONLY=process.argv.filter(a=>a.startsWith('--only=')).flatMap(a=>a.slice(7).split(',')); // --only=legal,history draws just those
async function draw(){
  const {chromium}=require(path.join(R,'../main-wt/node_modules/playwright')),MT={'.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'};
  const srv=http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]),m=/^\/card\/(\d+)$/.exec(u);if(m){s.writeHead(200,{'content-type':'text/html'});return s.end(CARD(PAGES[+m[1]]))}
    const at=path.join(R,u);fs.readFile(fs.existsSync(at)?at:path.join(R,'../hsc-media',u),(e,b)=>{if(e){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':MT[path.extname(u)]||'text/plain'});s.end(b)})});
  await new Promise(r=>srv.listen(8820,'127.0.0.1',r));fs.mkdirSync(path.join(R,'icons/share'),{recursive:true});
  const b=await chromium.launch({channel:'msedge'}),p=await b.newPage({viewport:{width:1200,height:630}});p.on('pageerror',e=>console.log('ERR',e.message));
  for(let i=0;i<PAGES.length;i++){if(PAGES[i].img||ONLY.length&&!ONLY.includes(PAGES[i].dir))continue;await p.goto('http://127.0.0.1:8820/card/'+i);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(250);await p.screenshot({path:path.join(R,pic(PAGES[i]))})}
  await b.close();srv.close();
}
function pages(){const pagesOf=[];
  for(const p of PAGES){
    const f=path.join(R,pic(p)),img=SITE+pic(p)+'?v='+crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0,8),url=SITE+(p.dir?p.dir+'/':'');
    const meta=`<meta name="description" content="${esc(p.text)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="HSC Question Bank">
<meta property="og:title" content="${esc(p.title.replace(/ · HSC Question Bank$/,''))}">
<meta property="og:description" content="${esc(p.text)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(p.big)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${img}">`;
    if(!p.dir){const I=path.join(R,'index.html');let t=fs.readFileSync(I,'utf8');const c=t.includes('\r\n');t=t.replace(/\r\n/g,'\n').replace(/<!-- share -->[\s\S]*?<!-- \/share -->/,()=>'<!-- share -->\n<link rel="canonical" href="'+url+'">\n'+meta+'\n<!-- /share -->');fs.writeFileSync(I,c?t.replace(/\n/g,'\r\n'):t);continue}
    pagesOf.push([p,meta,url])}
  // every page: the site's own index.html with this page's title, description, address and preview. A student's own lists stay out of search
  const T=fs.readFileSync(path.join(R,'index.html'),'utf8').replace(/\r\n/g,'\n'),swap=(t,a,b)=>{if(!t.includes(a))throw new Error('index.html has no '+a);return t.replace(a,()=>b)};
  for(const[p,meta,url]of pagesOf){const own=/(^|\/)(flagged|ticked)$/.test(p.dir);
    let t=T.replace(/<!-- share -->[\s\S]*?<!-- \/share -->/,()=>'<!-- share -->\n<!-- made from index.html by tools/share-cards.cjs: change that one -->\n'+(own?'<meta name="robots" content="noindex">':'<link rel="canonical" href="'+url+'">')+'\n'+meta+'\n<!-- /share -->');
    t=swap(t,'<meta charset="utf-8">','<meta charset="utf-8">\n<base href="'+'../'.repeat(p.dir.split('/').length)+'">'); // before the script below sets it, for what the browser fetches ahead
    t=swap(t,'<title>HSC Question Bank</title>','<title>'+esc(p.title)+'</title>');if(!own)t=swap(t,'<p class="about" id="about" hidden></p>','<p class="about" id="about" data-p="#'+p.go+'">'+esc(p.text)+'</p>');
    t=swap(t,'<h1>HSC Question Bank</h1>','<h1>'+esc(p.big)+'</h1>');fs.mkdirSync(path.join(R,p.dir),{recursive:true});fs.writeFileSync(path.join(R,p.dir,'index.html'),t)}
  // the map for search engines: every page but a student's own lists; the date is this version's (QBT, tools/stamp.cjs)
  const day=new Date((+(/QBT=(\d+)/.exec(fs.readFileSync(path.join(R,'index.html'),'utf8'))||[])[1]||0)*1000).toISOString().slice(0,10),map=PAGES.filter(p=>!/(^|\/)(flagged|ticked)$/.test(p.dir));
  fs.writeFileSync(path.join(R,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+map.map(p=>`  <url><loc>${SITE}${p.dir?p.dir+'/':''}</loc><lastmod>${day}</lastmod></url>`).join('\n')+'\n</urlset>\n');
  console.log(PAGES.length,'pages,',map.length,'in the sitemap');
}
(async()=>{if(!process.argv.includes('--pages'))await draw();pages()})();
