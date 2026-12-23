/* The pages people share: a real address for each page of the site (physics/, maths/ib/ …), because the part of an address
   after # is never sent to the app that draws a link's preview. Each is a small index.html with its own title, text and
   picture that goes straight on to the page itself (../#physics); ?q=<id> opens that question.
   Also draws the pictures (icons/share/*.png, 1200 x 630) with a real question or experiment from the page.
   node tools/share-cards.cjs            writes the pages and draws the pictures (needs RecallHSC's Playwright)
   node tools/share-cards.cjs --pages    writes the pages only */
'use strict';
const fs=require('fs'),path=require('path'),http=require('http'),crypto=require('crypto');
const R=path.join(__dirname,'..'),SITE='https://timliniscool.github.io/hsc/',J=f=>JSON.parse(fs.readFileSync(path.join(R,f),'utf8')).questions;
const maths=[...J('maths/bank-adv.json'),...J('maths/bank-mx1.json'),...J('maths/bank-mx2.json')],ib=J('maths/bank-ib.json'),h3=J('maths/bank-h3.json'),phys=J('physics/bank-phys.json').filter(q=>!q.inv),eng=J('english/bank-eng.json'),quant=J('quant/bank-quant.json'),bio=J('bio/bank-bio.json'),chem=J('chem/bank-chem.json');
const n=x=>x.toLocaleString('en-AU'),by=(Q,id)=>{const q=Q.find(q=>q.id===id);if(!q)throw new Error('no question '+id);return q.body};
const code=`def winner(n):
    alive = list(range(1, n + 1))
    while len(alive) > 1:
        alive.append(alive.pop(0))
        alive.pop(0)
    return alive[0]`;
/* dir: its address; go: the page; big: the picture's title; hue: its colour; art: what the picture shows */
const PAGES=[
  {dir:'',big:'HSC Question Bank',title:'HSC Question Bank',text:`${n(maths.length+phys.length+chem.length+bio.length+eng.length)} HSC Maths, Physics, Chemistry, Biology and English questions, with notes and experiments. Free, no sign-up.`,hue:205,
    art:`<h4>Question 14</h4><p>Let $z_2=1+i$ and, for $n>2$, let</p>\\[z_n=z_{n-1}\\left(1+\\frac{i}{|z_{n-1}|}\\right).\\]<p>Use mathematical induction to prove that $|z_n|=\\sqrt{n}$ for all integers $n\\ge 2$.</p><i>HSC 2013, Extension 2</i>`},
  {dir:'maths',go:'maths',big:'Mathematics',title:'Mathematics · HSC Question Bank',text:`${n(maths.length)} questions for Advanced, Extension 1 and Extension 2, from HSC papers, school trials and textbooks. Pick a topic and a level from 1 to 6.`,hue:212,
    art:`<h4>Question 11</h4><p>Three positive numbers $a$, $b$, $c$ satisfy the conditions that $a\\ge b\\ge c$ and that $a+b+c\\le 1$. By considering $(a+b+c)^2$ or otherwise, prove that</p>\\[a^2+3b^2+5c^2\\le 1.\\]<i>Extension 2 · Inequalities · Level 4</i>`},
  {dir:'maths/ib',go:'maths/ib',big:'Integration Bee',title:'Integration Bee · HSC Question Bank',text:`${n(ib.length)} integrals from MIT, Berkeley, UK, Caltech and other integration bees, from a first substitution to olympiad finals.`,hue:265,
    art:`<div class="huge">\\[\\int_{-\\frac{\\pi}{4}}^{\\frac{\\pi}{4}}\\frac{\\cos x+1-x^{2}}{(1+x\\sin x)\\sqrt{1-x^{2}}}\\,dx\\]</div><i>CMI Integration Bee 2025</i>`},
  {dir:'maths/h3',go:'maths/h3',big:'H3 Mathematics',title:'H3 Mathematics · HSC Question Bank',text:`${n(h3.length)} Singapore H3 Mathematics problems: proof, number theory, inequalities and functions, for students who want more than Extension 2.`,hue:345,
    art:`<h4>Question 1</h4><p>For $n=2^k$ with $k$ a positive integer, prove by mathematical induction that</p>\\[\\frac{x_1+x_2+\\cdots+x_n}{n}\\ge (x_1x_2\\cdots x_n)^{1/n},\\]<p>where $x_1,x_2,\\ldots,x_n$ are positive real numbers.</p><i>H3 · Inequalities</i>`},
  {dir:'physics',go:'physics',big:'Physics',title:'Physics · HSC Question Bank',text:`${n(phys.length)} HSC Physics questions from HSC papers, trials and practice sets by module and dot point, with marks and worked solutions.`,hue:190,
    art:by(phys,'1cd43c2c6937').split('<ol')[0]},
  {dir:'physics/theory',go:'physics/theory',big:'Physics theory',title:'Physics theory · HSC Question Bank',text:'Modules 5 to 8 lesson by lesson, with 38 experiments to run in the browser: Newton’s cannon, motors, the photoelectric effect, the life of a star and more.',hue:168,sim:['cannon',{v:7.6},150]},
  {dir:'chem',go:'chem',big:'Chemistry',title:'Chemistry · HSC Question Bank',text:`${n(chem.length)} HSC Chemistry questions from HSC papers and trials by module and dot point, with marks and worked solutions.`,hue:262,
    art:'<h4>Question 15</h4>'+by(chem,'5e57f3736a6a')},
  {dir:'chem/theory',go:'chem/theory',big:'Chemistry theory',title:'Chemistry theory · HSC Question Bank',text:'Modules 5 to 8 in syllabus order, with 22 experiments to run in the browser: titrations, equilibrium, galvanic cells, spectra, a Haber plant and more.',hue:262,sim:['titr',{mode:'ws',v:25},20,'chem']},
  {dir:'bio',go:'bio',big:'Biology',title:'Biology · HSC Question Bank',text:`${n(bio.length)} HSC Biology questions from HSC papers and trials by module and dot point, with marks and worked solutions.`,hue:140,
    art:by(bio,'6dc2aee362fc').replace(/<ol[\s\S]*$/,'')},
  {dir:'bio/theory',go:'bio/theory',big:'Biology theory',title:'Biology theory · HSC Question Bank',text:'Modules 5 to 8 dot point by dot point, with 25 experiments to run in the browser: meiosis, mutations, gels, outbreaks, the nephron and more.',hue:128,sim:['divide',{mode:'mei',s:30,run:0},6,'bio']},
  {dir:'english',go:'english',big:'English',title:'English · HSC Question Bank',text:`${n(eng.length)} HSC English Advanced questions from HSC papers and trials: short answers with their texts, and extended responses by module.`,hue:28,
    art:`<h4>Question 3</h4><p>Explain how imagery is used in <i class="in">Life</i> to convey the emotions arising from human experiences.</p><div class="poem">Life, believe, is not a dream<br>So dark as sages say;<br>Oft a little morning rain<br>Foretells a pleasant day.<br>Sometimes there are clouds of gloom,<br>But these are transient all;</div><i>Charlotte Brontë</i>`},
  {dir:'music',go:'music',big:'Music',title:'Music guides · HSC Question Bank',text:'HSC Music 2 guides: the aural exam concept by concept, and Sculthorpe, Kats-Chernin and Fauré bar by bar, with engraved examples that play.',hue:322,vrv:'FAU-01',
    art:'<h4>Fauré, Élégie</h4><p>Falling theme, first statement</p>'},
  {dir:'music/aural',go:'music/aural',big:'Aural',title:'Aural training · HSC Question Bank',text:`Melodic dictation from ${JSON.parse(fs.readFileSync(path.join(R,'js/aural/library.json'),'utf8')).items.filter(x=>!x.hidden).length} real recordings, practice melodies and sight-singing, with your answers marked. For HSC Music.`,hue:300,vrv:'LON-01',
    art:'<h4>Excerpt 1</h4><p>Listen, then write the melody. You have six playings.</p>'},
  {dir:'quant',go:'quant',big:'Quant',title:'Quant interview problems · HSC Question Bank',text:`${n(quant.length)} quant interview problems with worked solutions: brainteasers, probability, markets and coding, tagged with the firms that asked them.`,hue:150,
    art:`<h4>Josephus problem</h4><p>People numbered 1 to 100 stand in a circle. Number 1 eliminates 2 and passes the sword to 3, who eliminates 4, and so on. Who is left?</p><pre>${code}</pre>`}];
// new and still being checked: kept out of search engines (noindex) until they are not
{const B={legal:['Legal Studies',24,'Crime, Human Rights and the options'],economics:['Economics',158,'all four topics'],business:['Business Studies',44,'Operations, Marketing, Finance and Human Resources'],history:['History',8,'Ancient, Modern and Extension']};
  const UP=JSON.parse(fs.readFileSync(path.join(__dirname,'beta.json'),'utf8'));for(const k in B){if(!UP.includes(k))continue;const Q=J(`${k}/bank-${k}.json`),[name,hue,what]=B[k],q=Q.find(q=>q.shape==='mc'&&q.source==='HSC'&&!/<img|<table/.test(q.body)&&q.body.length<620)||Q[0];
    PAGES.push({dir:k,go:k,noindex:1,big:name,title:name+' · HSC Question Bank',text:`${n(Q.length)} HSC ${name} questions from HSC papers and trials, on ${what}, with answers and notes. In beta: still being checked.`,hue,art:'<h4>'+q.source+' '+q.ref+'</h4>'+q.body},
      ...['essays','library'].filter(x=>k!=='business'||x!=='essays').map(x=>({dir:k+'/'+x,go:k+'/'+x,noindex:1,img:k,big:name+(x==='essays'?' essays':' class notes'),title:name+(x==='essays'?' essays':' class notes')+' · HSC Question Bank',text:(x==='essays'?'Exemplar essays':'Class notes')+` for HSC ${name}, by topic. In beta: still being checked.`,hue})),
      {dir:k+'/theory',go:k+'/theory',noindex:1,img:k,big:name+' theory',title:name+' theory · HSC Question Bank',text:`Notes for HSC ${name}, syllabus point by syllabus point. In beta: still being checked.`,hue})}}
// Flagged and Ticked off have an address too (for a refresh), with their subject's picture
for(const p of PAGES.filter(p=>/^(maths|physics|chem|bio|english|quant|legal|economics|business|history)$/.test(p.dir)))for(const[k,l]of[['flagged','Flagged'],['ticked','Ticked off']])PAGES.push({...p,dir:p.dir+'/'+k,go:p.dir+'/'+k,big:p.big+': '+l,title:l+' · '+p.title,img:p.dir});
const esc=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'),pic=p=>'icons/share/'+((p.img||p.dir).replace(/\//g,'-')||'home')+'.png';

const CARD=p=>`<!doctype html><html><head><meta charset="utf-8"><base href="/"><link rel="stylesheet" href="css/site.css"><link rel="stylesheet" href="css/maths.css"><link rel="stylesheet" href="js/vendor/katex-0.16.11/katex.min.css"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Literata:opsz,wght@7..72,400&display=block"><style>
html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:radial-gradient(circle,hsl(${p.hue} 45% 55%/.16) 1.3px,transparent 1.4px) 0 0/24px 24px,radial-gradient(760px 520px at 8% 0,hsl(${p.hue} 90% 88%/.95),transparent 72%),#f7fafd!important}body::before,body::after{display:none!important}
.l{position:absolute;left:64px;top:56px;bottom:56px;width:460px;color:#0b1324;display:flex;flex-direction:column}
.b{display:flex;align-items:center;gap:14px;font:600 24px var(--sans)}.b svg{width:44px;height:44px}
h1{margin:auto 0 0;font:400 ${p.big.length>14?66:p.big.length>10?72:88}px/1.06 Literata,Georgia,serif;letter-spacing:-.025em;color:#0b1324}
.t{margin:20px 0 auto;font:400 26px/1.4 var(--sans);color:#475569}
.s{position:absolute;left:590px;top:64px;width:680px;height:640px;box-sizing:border-box;padding:44px 118px 0 48px;border-radius:14px 0 0 0;border:1px solid hsl(${p.hue} 35% 82%);background:#fff;color:#0f172a;font:400 28px/1.5 'STIX Two Text',STIXTwoText,Georgia,serif}
.s h4{margin:0 0 14px;font:600 21px var(--sans);letter-spacing:0;text-transform:none;color:hsl(${p.hue} 72% 32%)}.s p{margin:0 0 14px}.s>i{display:block;margin-top:22px;font:italic 400 20px var(--sans);color:#64748b}
.s .katex-display{margin:.75em 0}.s .katex{font-size:1.08em}.huge{padding-top:96px}.huge .katex{font-size:1.38em}.s img{display:block;width:460px!important;max-width:100%;height:auto;margin:22px auto}
.poem{margin:6px 0 0 22px;line-height:1.5}pre{margin:22px 0 0;padding:20px 24px;border-radius:12px;background:hsl(${p.hue} 40% 96%);font:20px/1.55 Consolas,Menlo,monospace}
.eng{margin:30px 0 0;width:500px}.eng svg{max-width:100%;height:auto;color:#0b1324;fill:currentColor;stroke:none}.simbox{padding:0;overflow:hidden}.simbox .sim{margin:0;border:0;box-shadow:none;border-radius:0;padding:24px 118px 0 28px;opacity:1!important;transform:none!important}.simbox .sim-ctl,.simbox .sim-read,.simbox .sim-hint,.simbox .sim-badge{display:none}.simbox figcaption b{font:700 26px var(--sans)}
</style></head><body><div class="l"><div class="b"><svg viewBox="0 0 512 512"><rect width="512" height="512" rx="144" fill="hsl(${p.hue} 72% 40%)"/><rect x="136" y="140" width="240" height="56" rx="28" fill="#fff"/><rect x="136" y="228" width="176" height="56" rx="28" fill="#fff" opacity=".7"/><rect x="136" y="316" width="112" height="56" rx="28" fill="#fff" opacity=".42"/></svg>${p.dir?'HSC Question Bank':'timliniscool.github.io/hsc'}</div><h1>${p.big}</h1><p class="t">${p.card||p.text.split(/[:.](?= )|, from |, with | from /)[0]}</p></div>
<div class="s${p.sim?' simbox':''}" id="s">${p.art||''}</div><script src="js/vendor/katex-0.16.11/katex.min.js"></script><script src="js/vendor/katex-0.16.11/auto-render.min.js"></script><script>if(document.getElementById('s').textContent)renderMathInElement(document.getElementById('s'),{delimiters:[{left:'\\\\[',right:'\\\\]',display:true},{left:'$',right:'$',display:false}]})</script></body></html>`;

const ONLY=process.argv.filter(a=>a.startsWith('--only=')).flatMap(a=>a.slice(7).split(',')); // --only=legal,history draws just those
async function draw(){
  const {chromium}=require(path.join(R,'../main-wt/node_modules/playwright')),MT={'.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'};
  const srv=http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]),m=/^\/card\/(\d+)$/.exec(u);if(m){s.writeHead(200,{'content-type':'text/html'});return s.end(CARD(PAGES[+m[1]]))}
    const at=path.join(R,u);fs.readFile(fs.existsSync(at)?at:path.join(R,'../hsc-media',u),(e,b)=>{if(e){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':MT[path.extname(u)]||'text/plain'});s.end(b)})});
  await new Promise(r=>srv.listen(8820,'127.0.0.1',r));fs.mkdirSync(path.join(R,'icons/share'),{recursive:true});
  const b=await chromium.launch({channel:'msedge'}),p=await b.newPage({viewport:{width:1200,height:630}});p.on('pageerror',e=>console.log('ERR',e.message));
  for(let i=0;i<PAGES.length;i++){if(PAGES[i].img||ONLY.length&&!ONLY.includes(PAGES[i].dir))continue;await p.goto('http://127.0.0.1:8820/card/'+i);const S=PAGES[i].sim;if(PAGES[i].img)continue;
    if(S){await p.addScriptTag({url:'/js/theory-sims.js'});if(S[3])await p.addScriptTag({url:'/js/sims-'+S[3]+'.js'});await p.evaluate(async([id,o,k])=>{const e=TheorySims.make(id,o);document.getElementById('s').appendChild(e);await new Promise(r=>setTimeout(r,300));TheorySims.list[id].h=440;for(let j=0;j<k;j++)e._sim.frame(.04)},S)}
    if(PAGES[i].vrv){const ex=JSON.parse(fs.readFileSync(path.join(R,'js/music/guide-scores.json'),'utf8')).ex[PAGES[i].vrv];if(!ex)throw new Error('no example '+PAGES[i].vrv);
      await p.evaluate(()=>{self.QBV='x'});await p.addScriptTag({url:'/js/music/vrv.js'});
      await p.evaluate(async m=>{const d=document.createElement('div');d.className='eng';d.innerHTML=await MusicVrv.svg(m,{width:250});const v=d.querySelector('svg');v.removeAttribute('height');v.setAttribute('width','500');document.getElementById('s').appendChild(d)},ex.mei)}
    await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(250);await p.screenshot({path:path.join(R,pic(PAGES[i]))})}
  await b.close();srv.close();
}
function pages(){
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
<meta property="og:image:alt" content="${esc(p.big)}, with an example from the page">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${img}">`;
    if(!p.dir){const I=path.join(R,'index.html');let t=fs.readFileSync(I,'utf8');const c=t.includes('\r\n');t=t.replace(/\r\n/g,'\n').replace(/<!-- share -->[\s\S]*?<!-- \/share -->/,()=>'<!-- share -->\n'+meta+'\n<!-- /share -->');fs.writeFileSync(I,c?t.replace(/\n/g,'\r\n'):t);continue}
    const up='../'.repeat(p.dir.split('/').length);fs.mkdirSync(path.join(R,p.dir),{recursive:true});
    fs.writeFileSync(path.join(R,p.dir,'index.html'),`<!doctype html>
<html lang="en">
<head>
<!-- made by tools/share-cards.cjs: this page's own link preview, then straight on to the page itself -->
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)}</title>
${meta}
${p.noindex?'<meta name="robots" content="noindex">\n':''}<meta name="theme-color" content="#0ea5e9">
<link rel="icon" href="${up}icons/icon.svg" type="image/svg+xml">
<script>var q=/[?&]q=(\\w+)/.exec(location.search);location.replace('${up}'+(!q&&location.hash?location.hash:'#${p.go.split('/')[0]}'+(q?'/q-'+q[1]:'${p.go.includes('/')?'/'+p.go.split('/')[1]:''}')))</script>
</head>
<body><p><a href="${up}#${p.go}">${esc(p.title)}</a></p></body>
</html>
`)}
  console.log(PAGES.length,'pages');
}
(async()=>{if(!process.argv.includes('--pages'))await draw();pages()})();
