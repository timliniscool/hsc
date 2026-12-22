/* HSC Question Bank · study tools in the theory (every device; nothing here moves on phones and iPads):
   click an equation for what each symbol means (and a calculator for simple formulas), highlight text, key-term
   flashcards at the end of each lesson, a formula sheet for the open lesson, table crosshairs, and lessons marked done. */
(function(){
'use strict';
const D=document,ls={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch(_){return null}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(_){}}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const kx=t=>{try{return self.katex?katex.renderToString(t,{throwOnError:false}):esc(t)}catch(_){return esc(t)}};

/* ---------- what each symbol means ---------- */
const G={v:['velocity (final)','m s⁻¹'],u:['initial velocity','m s⁻¹'],a:['acceleration','m s⁻²'],s:['displacement','m'],t:['time','s'],x:['horizontal displacement / position','m'],y:['vertical displacement','m'],
  h:['height, or Planck’s constant (6.626 × 10⁻³⁴ J s)','m / J s'],g:['gravitational field strength (acceleration due to gravity)','N kg⁻¹ = m s⁻²'],F:['force','N'],m:['mass','kg'],M:['mass of the central body','kg'],
  r:['radius, or distance between centres','m'],R:['radius of the planet, range, or resistance','m / Ω'],G:['universal gravitational constant (6.67 × 10⁻¹¹)','N m² kg⁻²'],T:['period, or tension','s / N'],f:['frequency','Hz'],
  '\\omega':['angular velocity','rad s⁻¹'],'\\theta':['angle','° or rad'],'\\tau':['torque','N m'],E:['electric field strength, or energy','V m⁻¹ (N C⁻¹) / J'],V:['potential difference (voltage)','V'],d:['distance, or separation of plates / slits','m'],
  q:['charge','C'],B:['magnetic field strength (flux density)','T'],I:['current','A'],L:['length','m'],l:['length','m'],N:['number of turns (or of nuclei)','—'],'\\Phi':['magnetic flux','Wb'],'\\phi':['work function, or phase','J or eV'],
  '\\varepsilon':['emf','V'],'\\epsilon':['emf, or permittivity','V / F m⁻¹'],'\\lambda':['wavelength, or decay constant','m / s⁻¹'],c:['speed of light (3.00 × 10⁸)','m s⁻¹'],p:['momentum','kg m s⁻¹'],K:['kinetic energy','J'],U:['potential energy','J'],
  W:['work, or work function','J'],P:['power','W'],k:['a constant (Coulomb 8.99 × 10⁹, spring, …)','varies'],A:['area, amplitude, or mass number','m² / m / —'],'\\mu':['permeability (μ₀ = 4π × 10⁻⁷), or coefficient of friction','T m A⁻¹ / —'],
  '\\gamma':['Lorentz factor 1/√(1 − v²/c²)','—'],'\\Delta':['change in…','—'],n:['a whole number (order, level, …)','—'],Z:['atomic number','—'],e:['elementary charge (1.602 × 10⁻¹⁹)','C'],'\\rho':['density, or resistivity','kg m⁻³ / Ω m'],
  z:['redshift','—'],H:['Hubble constant, or maximum height','s⁻¹ / m'],b:['Wien’s constant (2.898 × 10⁻³)','m K'],'\\sigma':['Stefan–Boltzmann constant','W m⁻² K⁻⁴'],Q:['charge, or heat','C / J'],'\\alpha':['angle, or alpha particle','°'],'\\beta':['angle, or beta particle','°'],'\\pi':['pi (3.14159…)','—'],
  '\\Omega':['ohms','Ω'],j:['integer','—'],w:['width','m'],D:['distance to the screen','m'],C:['capacitance, or a constant','F']};
const SUB={x:'horizontal',y:'vertical',c:'centripetal',k:'kinetic',p:'potential',max:'maximum',min:'minimum',0:'initial / at rest',i:'initial',f:'final',net:'net',s:'secondary',P:'primary',S:'secondary',p2:'',avg:'average',esc:'escape',orb:'orbital',g:'gravitational',E:'electric',B:'magnetic',e:'electron',
  out:'out',in:'in',T:'total',r:'radial',back:'back',rel:'relativistic',1:'1',2:'2',3:'3'};
const GREEK='alpha|beta|gamma|Gamma|delta|Delta|epsilon|varepsilon|theta|lambda|mu|nu|pi|rho|sigma|tau|phi|Phi|varphi|omega|Omega';
function symbols(tex){let t=tex.replace(/\\(?:text|mathrm|textrm|operatorname|mathbf|textbf|mathit)\s*\{[^{}]*\}/g,' ').replace(/\\max\b/g,'max').replace(/\\min\b/g,'min')
    .replace(new RegExp('\\\\(?!(?:'+GREEK+')\\b)[a-zA-Z]+','g'),' ');const out=[],seen=new Set();
  const re=new RegExp('(\\\\(?:'+GREEK+')\\b|[A-Za-z])(?:\\s*_\\s*(\\{[^{}]*\\}|[A-Za-z0-9]))?','g');let m;
  while((m=re.exec(t))){const base=m[1],sb=m[2]?m[2].replace(/[{}\s]/g,''):'',key=base+(sb?'_'+sb:'');if(base==='\\pi'||seen.has(key))continue;if(!G[base])continue;seen.add(key);out.push({base,sb,tex:base+(sb?'_{'+(sb.length>1&&!/^\d+$/.test(sb)?'\\text{'+sb+'}':sb)+'}':'')})}return out}
const SP={E_k:['kinetic energy','J'],E_K:['kinetic energy','J'],E_p:['potential energy','J'],U_g:['gravitational potential energy','J'],F_c:['centripetal force','N'],a_c:['centripetal acceleration','m s⁻²'],F_g:['gravitational force (weight)','N'],F_E:['electric force','N'],F_B:['magnetic force','N'],
  V_p:['primary voltage','V'],V_s:['secondary voltage','V'],N_p:['primary turns','—'],N_s:['secondary turns','—'],I_p:['primary current','A'],I_s:['secondary current','A'],t_0:['proper time','s'],l_0:['proper length','m'],L_0:['proper length','m'],m_0:['rest mass','kg'],
  f_0:['threshold frequency','Hz'],K_max:['maximum kinetic energy of photoelectrons','J'],v_esc:['escape velocity','m s⁻¹'],v_orb:['orbital velocity','m s⁻¹'],h_max:['maximum height','m'],R_E:['radius of the Earth','m'],M_E:['mass of the Earth','kg'],r_E:['radius of the Earth','m'],
  '\lambda_max':['peak wavelength','m'],'\lambda_{max}':['peak wavelength','m'],'T_1/2':['half-life','s']};
const meaning=s=>{const sp=SP[s.base+'_'+s.sb];if(sp)return sp;const g=G[s.base];if(!g)return null;const q=s.sb&&SUB[s.sb]!=null?SUB[s.sb]:s.sb;return[(q?q+' ':'')+(s.sb?g[0].split(', or ')[0]:g[0]),s.sb?g[1].split(' / ')[0]:g[1]]};

/* ---------- simple formulas as calculators: TeX to a function ---------- */
const CONST={g:9.8,c:3e8,h:6.626e-34,G:6.67e-11,e:1.602e-19};
function compile(tex){let s=tex.replace(/\\left|\\right|\\displaystyle|\\[,;!:]|\\quad|&/g,'').replace(/\\[dt]frac/g,'\\frac').replace(/\\cdot|\\times/g,'*').trim();
  if(/\\text|\\mathrm|\\approx|\\pm|\\mp|<|>|\\le|\\ge|\\propto|\\therefore|\\Rightarrow|\\to|\\\\|\\int|\\sum|\\vec|'/.test(s))return null;const parts=s.split('=');if(parts.length!==2)return null;
  const L=parts[0].trim().match(new RegExp('^(\\\\(?:'+GREEK+')|[A-Za-z])\\s*(?:_\\s*(\\{[^{}]*\\}|[A-Za-z0-9]))?\\s*(\\^\\s*\\{?2\\}?)?$'));if(!L)return null;
  let i=0;const src=parts[1],vars=[],peek=()=>src[i],sp=()=>{while(src[i]===' ')i++};
  const fail=()=>{throw 0};const grp=()=>{sp();if(src[i]!=='{')fail();i++;const e=expr();sp();if(src[i]!=='}')fail();i++;return e};
  function prim(){sp();const c=src[i];if(c==null)fail();
    if(/[0-9.]/.test(c)){const m=/^\d*\.?\d+/.exec(src.slice(i));i+=m[0].length;return m[0]}
    if(c==='{')return'('+grp()+')';if(c==='('||c==='['){i++;const e=expr();sp();if(src[i]!==(c==='('?')':']'))fail();i++;return'('+e+')'}
    if(c==='-'){i++;return'(-'+fac()+')'}
    if(c==='\\'){const m=/^\\([a-zA-Z]+)/.exec(src.slice(i));if(!m)fail();const n=m[1];i+=m[0].length;
      if(n==='frac'){const a=grp(),b=grp();return'(('+a+')/('+b+'))'}if(n==='sqrt'){sp();let k=null;if(src[i]==='['){i++;k=expr();i++}const a=grp();return k?'Math.pow('+a+',1/('+k+'))':'Math.sqrt('+a+')'}
      if(/^(sin|cos|tan)$/.test(n)){const a=fac();return'Math.'+n+'(('+a+')*Math.PI/180)'}if(n==='ln')return'Math.log('+fac()+')';if(n==='log')return'Math.log10('+fac()+')';if(n==='exp')return'Math.exp('+fac()+')';if(n==='pi')return'Math.PI';
      if(new RegExp('^(?:'+GREEK+')$').test(n))return v('\\'+n);fail()}
    if(/[A-Za-z]/.test(c)){i++;return v(c)}fail()}
  function v(base){sp();let sb='';if(src[i]==='_'){i++;sp();if(src[i]==='{'){const j=src.indexOf('}',i);sb=src.slice(i+1,j).replace(/\s/g,'');i=j+1}else{sb=src[i];i++}}const k=base+(sb?'_'+sb:'');let ix=vars.findIndex(x=>x.k===k);if(ix<0){vars.push({k,base,sb});ix=vars.length-1}return'V['+ix+']'}
  function fac(){let b=prim();sp();if(src[i]==='^'){i++;sp();let e;if(src[i]==='{')e=grp();else e=prim();b='Math.pow('+b+','+e+')'}return b}
  function term(){let r=fac();for(;;){sp();const c=src[i];if(c==='*'){i++;r+='*'+fac()}else if(c==='/'){i++;r+='/'+fac()}else if(c!=null&&/[0-9A-Za-z\\({[]/.test(c)&&!/^\\(right|end)/.test(src.slice(i)))r+='*'+fac();else return r}}
  function expr(){sp();let r=src[i]==='-'?(i++,'-'+term()):term();for(;;){sp();const c=src[i];if(c==='+'||c==='-'){i++;r+=c+term()}else return r}}
  try{const js=expr();sp();if(i<src.length)return null;if(!vars.length)return null;const f=new Function('V','return '+js);return{lhs:{base:L[1],sb:L[2]?L[2].replace(/[{}\s]/g,''):''},sq:!!L[3],vars,f}}catch(_){return null}}
const fmt=x=>{if(!isFinite(x))return'—';const a=Math.abs(x);return a!==0&&(a>=1e5||a<1e-3)?x.toExponential(3).replace(/e\+?(-?)(\d+)/,(m,s,d)=>' × 10'+(s?'⁻':'')+d.split('').map(c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('')):+x.toPrecision(4)+''};
const symTex=s=>s.base+(s.sb?'_{'+(s.sb.length>1&&!/^\d+$/.test(s.sb)?'\\text{'+s.sb+'}':s.sb)+'}':'');

function inspector(k){const ann=k.querySelector('annotation');if(!ann)return;const tex=ann.textContent;k.classList.add('th-eq');k.title='Click for what each symbol means';
  k.addEventListener('click',e=>{if(e.target.closest('.th-eq-pop'))return;const open=k.nextElementSibling&&k.nextElementSibling.classList.contains('th-eq-pop');D.querySelectorAll('.th-eq-pop').forEach(p=>p.remove());D.querySelectorAll('.th-eq.on').forEach(x=>x.classList.remove('on'));if(open)return;
    const syms=symbols(tex),calc=compile(tex),pop=D.createElement('div');pop.className='th-eq-pop';k.classList.add('on');
    let h='<button type="button" class="th-x" aria-label="Close">×</button>';if(syms.length)h+='<p class="th-eq-h">What each symbol means</p><dl>'+syms.map(s=>{const m=meaning(s);return m?`<div><dt>${kx(s.tex)}</dt><dd>${esc(m[0])}<span>${esc(m[1])}</span></dd></div>`:''}).join('')+'</dl>';
    if(calc){h+=`<p class="th-eq-h">Try the numbers</p><div class="th-calc">`+calc.vars.map((v,j)=>{const m=meaning(v),c=!v.sb&&CONST[v.base];return`<label><span>${kx(symTex(v))}</span><input type="text" inputmode="decimal" data-j="${j}" value="${c?c:''}" placeholder="${m?esc(m[1]):''}"></label>`}).join('')+`<output>${kx(symTex(calc.lhs))} = <b>—</b></output></div>`}
    if(!syms.length&&!calc)h+='<p class="th-eq-h">No symbols to explain here.</p>';pop.innerHTML=h;k.after(pop);
    pop.querySelector('.th-x').onclick=()=>{pop.remove();k.classList.remove('on')};
    if(calc){const ins=[...pop.querySelectorAll('input')],out=pop.querySelector('output b'),run=()=>{const V=ins.map(i=>parseFloat(i.value.replace(/×\s*10\^?/,'e').replace(/\s/g,'')));if(V.some(x=>!isFinite(x))){out.textContent='—';return}let r=calc.f(V);if(calc.sq)r=Math.sqrt(r);const m=meaning(calc.lhs);out.textContent=fmt(r)+(m&&m[1]!=='—'?' '+m[1].split(' / ')[0].split(' (')[0]:'')};
      ins.forEach(i=>i.addEventListener('input',run));run();const f=ins.find(i=>!i.value);if(f&&matchMedia('(pointer:fine)').matches)f.focus({preventScroll:true})}})}

/* ---------- highlighter ---------- */
const BLK='p,li,td,th,h4';
let bar=null,cur=null;
function blocks(b){return[...b.querySelectorAll(BLK)].filter(x=>!x.closest('.sim,.th-deck,.th-toc,.th-eq-pop,.sim-orig')).sort((x,y)=>!!x.closest('.mq-new')-!!y.closest('.mq-new'))} // highlights are kept by number: the additions come last
function nodesAt(blk,start,len){const w=D.createTreeWalker(blk,NodeFilter.SHOW_TEXT);let pos=0,n,out=[];while((n=w.nextNode())){const L=n.data.length,a=Math.max(start,pos),z=Math.min(start+len,pos+L);if(z>a)out.push([n,a-pos,z-pos]);pos+=L;if(pos>=start+len)break}return out}
function wrap(blk,start,len,col){nodesAt(blk,start,len).reverse().forEach(([n,a,z])=>{if(n.parentElement.closest('.katex,mark'))return;let t=n;if(z<t.data.length)t.splitText(z);if(a>0)t=t.splitText(a);const m=D.createElement('mark');m.className='th-hl c'+col;t.before(m);m.appendChild(t)})}
function one(blk,text,occ,col){const tc=blk.textContent;let p=-1;for(let j=0;j<=occ;j++){p=tc.indexOf(text,p+1);if(p<0)return}wrap(blk,p,text.length,col)}
function restore(b,li){const list=ls.get('hscqb.hl.'+li)||[],bs=blocks(b);list.forEach(([bi,text,occ,col])=>{if(bs[bi])one(bs[bi],text,occ,col)})}
function hideBar(){if(bar)bar.classList.remove('on');cur=null}
function highlighter(b,li){restore(b,li);
  if(!bar){bar=D.createElement('div');bar.className='th-hlbar';bar.innerHTML=[1,2,3,4].map(c=>`<button type="button" class="c${c}" data-c="${c}" aria-label="Highlight"></button>`).join('')+'<button type="button" data-c="0" class="rm">Remove</button>';D.body.appendChild(bar);
    bar.addEventListener('pointerdown',e=>e.preventDefault());bar.addEventListener('click',e=>{const bt=e.target.closest('button');if(!bt||!cur)return;cur.act(+bt.dataset.c);hideBar()});
    D.addEventListener('pointerdown',e=>{if(!e.target.closest('.th-hlbar,mark.th-hl'))hideBar()});addEventListener('scroll',hideBar,{passive:true})}
  const place=r=>{bar.style.left=Math.max(8,Math.min(innerWidth-190,r.left+r.width/2-90))+'px';bar.style.top=Math.max(8,r.top-48)+'px';bar.classList.add('on')};
  b.addEventListener('pointerup',()=>setTimeout(()=>{const sel=getSelection();if(!sel.rangeCount||sel.isCollapsed)return;const r=sel.getRangeAt(0),a=r.startContainer.parentElement,z=r.endContainer.parentElement;if(!a||!z)return;
    const blk=a.closest(BLK);if(!blk||blk!==z.closest(BLK)||!b.contains(blk)||blk.closest('.sim,.th-deck,.th-toc,.th-eq-pop')||a.closest('.katex')||z.closest('.katex'))return;const text=r.toString();if(text.trim().length<2)return;
    const pre=D.createRange();pre.setStart(blk,0);pre.setEnd(r.startContainer,r.startOffset);const start=pre.toString().length;const tc=blk.textContent;let occ=0,p=-1;while((p=tc.indexOf(text,p+1))>=0&&p<start)occ++;
    bar.classList.remove('mk');cur={act(c){if(!c)return;const bi=blocks(b).indexOf(blk);wrap(blk,start,text.length,c);sel.removeAllRanges();const list=ls.get('hscqb.hl.'+li)||[];list.push([bi,text,occ,c]);ls.set('hscqb.hl.'+li,list)}};place(r.getBoundingClientRect())},10));
  b.addEventListener('click',e=>{const m=e.target.closest('mark.th-hl');if(!m||!getSelection().isCollapsed)return;const blk=m.closest(BLK),bi=blocks(b).indexOf(blk),text=m.textContent;bar.classList.add('mk');
    cur={act(){const keep=(ls.get('hscqb.hl.'+li)||[]).filter(h=>!(h[0]===bi&&(h[1].includes(text)||text.includes(h[1]))));ls.set('hscqb.hl.'+li,keep.length?keep:null);
      blk.querySelectorAll('mark.th-hl').forEach(x=>x.replaceWith(...x.childNodes));blk.normalize();keep.filter(h=>h[0]===bi).forEach(h=>one(blk,h[1],h[2],h[3]))}};place(m.getBoundingClientRect())})}

/* ---------- key-term flashcards ---------- */
function deck(b,li){const seen=new Set(),cards=[];
  b.querySelectorAll('p b, p strong, li b, li strong').forEach(el=>{if(el.closest('.mq-tag,.sim,.th-eq-pop,.mq-dp,h4'))return;const term=el.textContent.trim().replace(/[:.]$/,'');if(term.length<3||term.length>45||/^\d|^(note|tip|example|important)$/i.test(term))return;
    const key=term.toLowerCase();if(seen.has(key))return;const host=el.closest('p,li');const txt=(host.innerText||host.textContent).replace(/\s+/g,' ').trim();const ss=txt.split(/(?<=[.!?])\s+(?=[A-Z])/),sen=ss.find(x=>x.toLowerCase().includes(key));
    if(!sen||sen.length<30||sen.length>280||sen.split(' ').length<6)return;const blank=sen.replace(new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi'),'_____');if(blank===sen)return;seen.add(key);cards.push({term,blank})});
  if(cards.length<3)return;const K='hscqb.terms.'+li,known=new Set(ls.get(K)||[]),sec=D.createElement('section');sec.className='th-deck in';
  let order=cards.map((_,j)=>j).sort((x,y)=>(known.has(cards[x].term)-known.has(cards[y].term))||Math.random()-.5),pos=0,shown=false;
  const draw=()=>{const c=cards[order[pos%order.length]];sec.innerHTML=`<header><b>Test yourself: key terms</b><span>${known.size} of ${cards.length} known</span></header><div class="th-card${shown?' flip':''}"><p class="th-q">${esc(c.blank)}</p>${shown?`<p class="th-a">${esc(c.term)}</p>`:''}</div>
    <div class="th-deck-b">${shown?'<button type="button" data-a="no">Not yet</button><button type="button" data-a="yes" class="pri">Knew it</button>':'<button type="button" data-a="show" class="pri">Show the term</button>'}<button type="button" data-a="skip" class="ghost">Skip</button></div><div class="th-dots">${cards.map(x=>`<i class="${known.has(x.term)?'k':''}${x===c?' cur':''}"></i>`).join('')}</div>`};
  sec.addEventListener('click',e=>{const a=e.target.closest('[data-a]');if(!a)return;const c=cards[order[pos%order.length]];if(a.dataset.a==='show'){shown=true;draw();return}
    if(a.dataset.a==='yes'){known.add(c.term);ls.set(K,[...known])}if(a.dataset.a==='no'){known.delete(c.term);ls.set(K,[...known])}shown=false;pos++;draw()});addEventListener('synced',e=>{if(!(K in e.detail))return;known.clear();(ls.get(K)||[]).forEach(x=>known.add(x));draw()});draw();b.appendChild(sec)}

/* ---------- formula sheet for the open lesson ---------- */
let fab=null,sheet=null;
function formulas(b){if(!fab){fab=D.createElement('button');fab.type='button';fab.className='th-fab';D.body.appendChild(fab);sheet=D.createElement('aside');sheet.className='th-sheet';sheet.setAttribute('aria-label','Formula sheet');D.body.appendChild(sheet);
    fab.addEventListener('click',()=>sheet.classList.toggle('on'));sheet.addEventListener('click',e=>{if(e.target.closest('.th-x')){sheet.classList.remove('on');return}const it=e.target.closest('[data-i]');if(!it)return;const k=sheet._ks[+it.dataset.i];if(k){k.scrollIntoView({block:'center',behavior:D.body.classList.contains('reduce')||!D.body.classList.contains('fx-pc')?'auto':'smooth'});k.classList.add('th-flash');setTimeout(()=>k.classList.remove('th-flash'),1600)}});
    addEventListener('keydown',e=>{if(e.key==='Escape')sheet.classList.remove('on')})}
  const ks=[...b.querySelectorAll('.katex-display')].filter(k=>!k.closest('.th-eq-pop,.sim'));sheet._ks=ks;fab.hidden=!ks.length;fab.innerHTML='<b>∑</b> Formulas <span>'+ks.length+'</span>';
  sheet.innerHTML='<header><b>Formula sheet</b><span>this lesson</span><button type="button" class="th-x" aria-label="Close">×</button></header>'+ks.map((k,j)=>{const a=k.querySelector('annotation');return`<button type="button" data-i="${j}" aria-label="Go to formula ${j+1}${a?': '+a.textContent.replace(/[\\{}$]/g,' ').replace(/\s+/g,' ').replace(/["<>&]/g,''):''}">${a?kx(a.textContent):''}</button>`}).join('')}
function sync(){const open=D.querySelector('.mx-les[open] .mx-body');if(fab){fab.hidden=!open||!sheet._ks||!sheet._ks.length||!open.contains(sheet._ks[0]);if(fab.hidden)sheet.classList.remove('on')}}
D.addEventListener('toggle',e=>{if(e.target.classList&&e.target.classList.contains('mx-les'))setTimeout(sync,0)},true);

/* ---------- tables: the row and column under the pointer ---------- */
function tables(b){b.querySelectorAll('table').forEach(t=>{t.classList.add('th-tab');t.addEventListener('pointerover',e=>{const c=e.target.closest('td,th');if(!c)return;t.querySelectorAll('.hx').forEach(x=>x.classList.remove('hx'));const ci=c.cellIndex;c.parentElement.querySelectorAll('td,th').forEach(x=>x.classList.add('hx'));t.querySelectorAll('tr').forEach(r=>{const x=r.cells[ci];if(x)x.classList.add('hx')})});
  t.addEventListener('pointerleave',()=>t.querySelectorAll('.hx').forEach(x=>x.classList.remove('hx')))})}

/* ---------- lessons marked done ---------- */
const DK='hscqb.lessondone';const done=()=>new Set(ls.get(DK)||[]);
function marks(root){const S=done();(root||D).querySelectorAll('.mx-les').forEach(d=>d.classList.toggle('th-ldone',S.has(d.dataset.l)));
  (root||D).querySelectorAll('.mx-th-mod').forEach(m=>{const all=m.querySelectorAll('.mx-les'),n=[...all].filter(d=>S.has(d.dataset.l)).length;let p=m.querySelector('.th-prog');if(!p){p=D.createElement('span');p.className='th-prog';const h=m.querySelector('header');if(h)h.appendChild(p)}
    p.innerHTML=`<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15"/><circle cx="18" cy="18" r="15" class="fg" style="stroke-dasharray:${(n/Math.max(1,all.length)*94.2).toFixed(1)} 94.2"/></svg>${n} of ${all.length} done`})}
function doneBtn(b,li){const w=D.createElement('div');w.className='th-ldone-b in';const set=()=>{const on=done().has(li);w.innerHTML=`<button type="button" aria-pressed="${on}">${on?'✓ Lesson done':'Mark this lesson as done'}</button>`};set();
  w.addEventListener('click',()=>{const S=done();S.has(li)?S.delete(li):S.add(li);ls.set(DK,[...S]);set();marks()});addEventListener('synced',e=>{if(DK in e.detail){set();marks()}});b.appendChild(w)}

/* concept maps and flowcharts: drawn large and interactive by theory-maps.js */
/* margin notes on wide screens: the lesson is a grid (text, notes, contents), so each note is given the row of the
   paragraph it follows and runs down beside the next few; two notes in a row stack instead of overlapping */
function sideRows(b){if(!b.querySelector(':scope>.mq-side'))return;b.classList.add('has-side');let r=1,free=1;
  [...b.children].forEach(x=>{if(x.classList.contains('th-toc'))return;if(x.classList.contains('mq-side')){const st=Math.max(r>1?r-1:1,free);x.style.gridRow=st+' / span 4';free=st+4}else x.style.gridRow=String(r++)})}
let mapsP=null;function maps(b){if(!b.querySelector('img[src*="tikz-t190_1"],img[src*="tikz-t191_0"],img[src*="tikz-t191_1"],img[src*="tikz-t192_1"],img[src*="tikz-t210_04"]'))return;
  mapsP=mapsP||new Promise((ok,no)=>{const s=D.createElement('script');s.src='js/theory-maps.js?v='+self.QBV;s.onload=ok;s.onerror=no;D.head.appendChild(s)});mapsP.then(()=>self.TheoryMaps.attach(b)).catch(()=>{})}
self.TheoryTools={marks,enhance(b,li){li=String(li);const sci=/^(ch|bi)/.test(li);if(!sci)b.querySelectorAll('.katex-display').forEach(k=>{if(!k.closest('.sim'))inspector(k)});highlighter(b,li);tables(b);sideRows(b);deck(b,li);doneBtn(b,li);formulas(b);sync();maps(b)}};
marks();
})();
