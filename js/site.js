/* HSC Question Bank · the shell: subjects, routes, the menu drawer, theme, Jump to (Ctrl K), toasts, liquid-glass light.
   The question engine (js/maths/*, from RecallHSC's Maths add-on) expects a few globals: SET, saveSettings, toast, announce. */
(function(){
const $=id=>document.getElementById(id),doc=document.documentElement,body=document.body;
const fine=matchMedia('(hover:hover) and (pointer:fine)').matches,reduce=doc.classList.contains('reduce');
body.classList.toggle('fx-pc',fine);if(reduce)body.classList.add('reduce');
const isDark=()=>doc.classList.contains('dark');
const syncDark=()=>{body.classList.toggle('dark',isDark());document.querySelector('meta[name=theme-color]').content=isDark()?'#131312':'#f4f9ff'};syncDark();

/* ---------- subjects: add one here (and its bank) to bring it to life ---------- */
const SUBJECTS=[
  {id:'maths',name:'Mathematics',icon:'i-maths',live:true},
  {id:'physics',name:'Physics',icon:'i-physics'},
  {id:'chemistry',name:'Chemistry',icon:'i-chem'},
  {id:'english',name:'English',icon:'i-english'}];
$('subjects').innerHTML=SUBJECTS.map(s=>s.live
  ?`<a class="nav" href="./" data-s="${s.id}"><svg><use href="#${s.icon}"/></svg><span class="nl">${s.name}</span></a>`
  :`<a class="nav soon-nav" href="./#${s.id}" data-s="${s.id}"><svg><use href="#${s.icon}"/></svg><span class="nl">${s.name}</span><span class="tag">Soon</span></a>`).join('');

/* ---------- the engine's globals ---------- */
const K='hscqb.marks';let mq={};try{mq=JSON.parse(localStorage.getItem(K))||{}}catch(_){}
self.SET={view:'maths',mq};
self.saveSettings=()=>{try{localStorage.setItem(K,JSON.stringify(SET.mq))}catch(_){}};
self.toast=t=>{const el=$('toast');el.textContent=t;el.classList.add('show');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('show'),2400)};
let at=0;self.announce=m=>{const el=$('sr');clearTimeout(at);el.textContent='';at=setTimeout(()=>{el.textContent=m},60)};

/* ---------- routes: ./ (practice), #flagged, #ticked, #h3, #ib, #physics … (old #maths/… links still work) ---------- */
const route=()=>{const m=/^#(?:maths\/)?([\w-]+)/.exec(location.hash);return m?m[1]:''};
const soonOf=r=>SUBJECTS.find(s=>s.id===r&&!s.live);
const LABEL={flagged:'Flagged',ticked:'Ticked off',h3:'H3',ib:'Integration Bee'};
let shown='';
function show(){
  const r=route(),s=soonOf(r),v=s?'soon':'maths';
  SET.view=v;
  if(v!==shown){
    const el=$(v==='soon'?'vSoon':'vMaths');$('vSoon').hidden=v!=='soon';$('vMaths').hidden=v!=='maths';
    if(shown&&!reduce){el.classList.remove('fade');void el.offsetWidth;el.classList.add('fade')}
    shown=v;
  }
  if(s){$('soonH').textContent=s.name;$('soonIc').setAttribute('href','#'+s.icon);document.title=s.name+' · HSC Question Bank'}
  else document.title=(LABEL[r]?LABEL[r]+' · ':'')+'HSC Question Bank';
  const sub=s?s.id:'maths';
  document.querySelectorAll('#subjects .nav').forEach(a=>a.classList.toggle('on',a.dataset.s===sub));
  $('mathsNav').hidden=!!s;
  const mr=LABEL[r]?r:'practice';
  document.querySelectorAll('#mathsNav .nav').forEach(a=>{const on=a.dataset.r===mr;a.classList.toggle('on',on);on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
  $('crumb').innerHTML=s?`<span>${s.name}</span>`:`<span>Mathematics</span>${LABEL[r]?'<svg><use href="#i-right"/></svg><b>'+LABEL[r]+'</b>':''}`;
  glide();
}
addEventListener('hashchange',()=>{show();closeSide()});
// the engine rewrites the address without a hashchange (replaceState): follow it after each tap
$('mathsRoot').addEventListener('click',()=>setTimeout(show,0));
document.addEventListener('keyup',()=>{if(SET.view==='maths')setTimeout(show,0)});

/* ---------- the drawer (phones and tablets) ---------- */
const side=$('side'),scrim=$('scrim'),mq1=matchMedia('(max-width:1023px)');
function openSide(){side.classList.add('open');scrim.hidden=false;requestAnimationFrame(()=>scrim.classList.add('on'));$('openSide').setAttribute('aria-expanded','true');body.classList.add('locked');setTimeout(()=>$('closeSide').focus(),50)}
function closeSide(){if(!side.classList.contains('open'))return;side.classList.remove('open');scrim.classList.remove('on');$('openSide').setAttribute('aria-expanded','false');body.classList.remove('locked');setTimeout(()=>{if(!side.classList.contains('open'))scrim.hidden=true},reduce?0:240)}
$('openSide').onclick=openSide;$('closeSide').onclick=closeSide;scrim.onclick=closeSide;
side.addEventListener('click',e=>{if(e.target.closest('a.nav')&&mq1.matches)closeSide()});
mq1.addEventListener('change',()=>{if(!mq1.matches)closeSide()});

/* ---------- theme ---------- */
$('theme').onclick=()=>{
  const go=()=>{doc.classList.toggle('dark');syncDark();try{localStorage.setItem('hscqb.theme',isDark()?'dark':'light')}catch(_){}};
  if(document.startViewTransition&&!reduce)document.startViewTransition(go);else go();
  toast(isDark()?'Dark theme':'Light theme');
};
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',e=>{let t;try{t=localStorage.getItem('hscqb.theme')}catch(_){}if(!t){doc.classList.toggle('dark',e.matches);syncDark()}});

/* ---------- the header gains a line once the page scrolls ---------- */
const onScroll=()=>body.classList.toggle('scrolled',scrollY>4);addEventListener('scroll',onScroll,{passive:true});onScroll();

/* ---------- Jump to (Ctrl K) ---------- */
const CMDS=[
  {l:'Practice',d:'Mathematics',h:'./#practice',i:'i-list'},
  {l:'Flagged questions',d:'Mathematics',h:'./#flagged',i:'i-flag'},
  {l:'Ticked off',d:'Mathematics',h:'./#ticked',i:'i-check'},
  {l:'H3',d:'Mathematics · standalone',h:'./#h3',i:'i-star'},
  {l:'Integration Bee',d:'Mathematics · 4,690 integrals',h:'./#ib',i:'i-int'},
  ...SUBJECTS.filter(s=>!s.live).map(s=>({l:s.name,d:'Coming soon',h:'./#'+s.id,i:s.icon})),
  {l:'Switch theme',d:'Light or dark',f:()=>$('theme').click(),i:'i-moon'},
  {l:'RecallHSC',d:'Opens the sister app',h:'https://timliniscool.github.io/recallhsc/',i:'i-out'}];
let cs=[],ci=0,lastFocus=null;
function drawCmd(){
  const q=$('cmdQ').value.trim().toLowerCase();
  cs=CMDS.filter(c=>!q||(c.l+' '+c.d).toLowerCase().includes(q));ci=Math.min(ci,Math.max(0,cs.length-1));
  $('cmdList').innerHTML=cs.length?cs.map((c,i)=>`<div class="co" role="option" id="co${i}" data-i="${i}" aria-selected="${i===ci}"><svg><use href="#${c.i}"/></svg><span class="co-l">${c.l}</span><span class="co-d">${c.d}</span></div>`).join(''):'<p class="co-none">Nothing matches.</p>';
  $('cmdQ').setAttribute('aria-activedescendant',cs.length?'co'+ci:'');
}
function openCmd(){lastFocus=document.activeElement;closeSide();$('cmdk').hidden=false;$('cmdQ').value='';ci=0;drawCmd();requestAnimationFrame(()=>{$('cmdk').classList.add('on');$('cmdQ').focus()});body.classList.add('locked')}
function closeCmd(){$('cmdk').classList.remove('on');body.classList.remove('locked');setTimeout(()=>{$('cmdk').hidden=true},reduce?0:160);if(lastFocus&&lastFocus.focus)lastFocus.focus()}
function runCmd(c){if(!c)return;closeCmd();if(c.f)c.f();else if(/^https?:/.test(c.h))location.href=c.h;else location.href=c.h}
$('openCmd').onclick=openCmd;$('cmdTop').onclick=openCmd;
$('cmdk').addEventListener('pointerdown',e=>{if(e.target===$('cmdk'))closeCmd()});
$('cmdQ').addEventListener('input',()=>{ci=0;drawCmd()});
$('cmdList').addEventListener('click',e=>{const o=e.target.closest('.co');if(o)runCmd(cs[+o.dataset.i])});
$('cmdList').addEventListener('pointermove',e=>{const o=e.target.closest('.co');if(o&&+o.dataset.i!==ci){ci=+o.dataset.i;$('cmdList').querySelectorAll('.co').forEach((x,i)=>x.setAttribute('aria-selected',i===ci));$('cmdQ').setAttribute('aria-activedescendant','co'+ci)}});
$('cmdQ').addEventListener('keydown',e=>{
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!cs.length)return;ci=(ci+(e.key==='ArrowDown'?1:-1)+cs.length)%cs.length;drawCmd();const o=$('co'+ci);if(o)o.scrollIntoView({block:'nearest'})}
  else if(e.key==='Enter'){e.preventDefault();runCmd(cs[ci])}
  else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeCmd()}
  else if(e.key==='Tab')e.preventDefault();
});
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('cmdk').hidden?openCmd():closeCmd();return}
  if(e.key==='Escape'&&side.classList.contains('open')){closeSide();$('openSide').focus()}
},true);
if(/Mac|iPhone|iPad/.test(navigator.platform))document.querySelectorAll('.k-ctrl').forEach(k=>k.textContent='⌘ K');

/* ---------- liquid glass: the rim and the soft highlight follow the pointer (computers only, never with reduced motion) ---------- */
let px=-1e4,py=-1e4,raf=0;
function light(){raf=0;
  document.querySelectorAll('.glass,.mx-pop,.mx-gen,.mx-tabs,.top').forEach(el=>{
    const r=el.getBoundingClientRect();if(!r.width||r.bottom<0||r.top>innerHeight)return;
    const cx=r.left+r.width/2,cy=r.top+r.height/2,dx=px-cx,dy=py-cy;
    const dist=Math.max(0,Math.hypot(Math.max(Math.abs(dx)-r.width/2,0),Math.max(Math.abs(dy)-r.height/2,0)));
    el.style.setProperty('--lx',(px-r.left).toFixed(0)+'px');el.style.setProperty('--ly',(py-r.top).toFixed(0)+'px');
    el.style.setProperty('--la',(Math.atan2(dy,dx)*180/Math.PI+90).toFixed(1)+'deg');el.style.setProperty('--lp',Math.max(0,1-dist/320).toFixed(3));
  })}
if(fine&&!reduce)addEventListener('pointermove',e=>{px=e.clientX;py=e.clientY;if(!raf)raf=requestAnimationFrame(light)},{passive:true});

/* ---------- the sidebar's selection pill glides between items ---------- */
function glide(){
  document.querySelectorAll('.side-sec').forEach(sec=>{
    let p=sec.querySelector('.pill');const on=sec.querySelector('.nav.on');
    if(!on||sec.hidden){if(p)p.style.opacity=0;return}
    if(!p){p=document.createElement('span');p.className='pill glass';sec.prepend(p);p.style.transition='none'}
    p.style.opacity=1;p.style.transform=`translateY(${on.offsetTop}px)`;p.style.height=on.offsetHeight+'px';
    if(p.style.transition==='none')requestAnimationFrame(()=>requestAnimationFrame(()=>p.style.transition=''));
  })}

/* ---------- start ---------- */
show();
const root=$('mathsRoot');
Promise.all([lazyStyle('css/maths.css'),lazyScript(['js/maths/select.js','js/maths/maths.js'])])
  .then(()=>{MathsApp.show(root);show();
    const t=()=>{const Q=MathsApp.questions;if(!Q){setTimeout(t,200);return}
      $('lede').textContent=Q.length.toLocaleString('en-AU')+' questions from HSC papers, school trials and textbooks: Advanced, Extension 1 and Extension 2, with H3 and the Integration Bee. Choose topics and a difficulty, then generate a set.'};t()})
  .catch(()=>{root.innerHTML='<p class="mx-empty">Couldn’t load the questions. Check your connection and reload.</p>'});

/* ---------- offline ---------- */
if('serviceWorker' in navigator&&isSecureContext)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
})();
