/* HSC Question Bank · RecallHSC's motion (its js/fx.js, fx2.js and fx3.js, for this page): buttons that press in and spring back,
   the glass pill that flows under the chosen or pointed-at item, Jump to with its stars, dialogs and menus with a way in and a way
   out, pages that slide in, a theme that spreads from the click, a sheen and a small pull under the pointer, a ring on a click.
   Computers only: phones, iPads and reduced motion get none of it. Transform and opacity, run by the Web Animations API. */
(function(){
'use strict';
const body=document.body,root=document.documentElement,$=id=>document.getElementById(id);
const gfx=root.dataset.gfx; // Settings > Display > Graphics: low has none of this; medium leaves out the glass that bends, the pull, the light and the rings
if(!body.classList.contains('fx-pc')||body.classList.contains('reduce')||gfx==='low')return;
body.classList.add('fx-full');
const EASE='cubic-bezier(.2,.8,.2,1)',anim=(el,k,o)=>{try{return el.animate(k,Object.assign({easing:EASE,fill:'backwards'},o))}catch(_){return null}};
/* a damped spring from a to b, sampled for a linear-eased keyframe animation */
function spring(a,b,{zeta=.36,w=24,ms=560,n=28}={}){const wd=w*Math.sqrt(1-zeta*zeta),out=[];for(let i=0;i<=n;i++){const t=i/n*ms/1000,e=Math.exp(-zeta*w*t);out.push(b+(a-b)*e*(Math.cos(wd*t)+zeta*w/wd*Math.sin(wd*t)))}out[n]=b;return out}

/* ---------- presses spring back ---------- */
const PRESS='.btn,.ib,.nav,.side-search,.mx-chip,.mx-tab,.mx-ddb,.mx-pm,.mx-ic,.mx-try,.mx-printb,.ptab,.seg>button,.stab,.sim-btn,.mx-th-jump button',held=new WeakMap();
function press(b){if(held.has(b))return;if(b._sp){b._sp.cancel();b._sp=null}const a=b.animate({scale:['1','0.94']},{duration:90,easing:'cubic-bezier(.3,.7,.4,1)',fill:'forwards'});held.set(b,{a,t:performance.now()})}
function release(b){const st=held.get(b);if(!st)return;held.delete(b);const k=Math.min(1,(performance.now()-st.t)/90);st.a.cancel();const a=b.animate(spring(1-.06*k,1).map(v=>({scale:v.toFixed(4)})),{duration:560,easing:'linear'});b._sp=a}
document.addEventListener('pointerdown',e=>{if(e.button>0)return;const b=e.target.closest&&e.target.closest(PRESS);if(!b||b.disabled)return;press(b);const up=()=>{removeEventListener('pointerup',up,true);removeEventListener('pointercancel',up,true);release(b)};addEventListener('pointerup',up,true);addEventListener('pointercancel',up,true)},{capture:true,passive:true});

/* ---------- liquid glass ---------- */
// where backdrop-filter can take an SVG filter (Chromium), Jump to bends what is behind it a little
try{if(gfx==='high'&&/Chrome\//.test(navigator.userAgent)&&CSS.supports('backdrop-filter','url(#lg-refract) blur(2px)')){
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('aria-hidden','true');s.style.cssText='position:absolute;width:0;height:0';
  s.innerHTML='<filter id="lg-refract" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.011" numOctaves="2" seed="11" result="n"/><feGaussianBlur in="n" stdDeviation="3" result="nb"/><feDisplacementMap in="SourceGraphic" in2="nb" scale="34" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="0.6"/></filter>';
  body.appendChild(s);body.classList.add('lg-refract');
  // the Generate bar bends what passes under its rim, as thick glass does: a map of the bar's own size, neutral in the middle
  const NS='http://www.w3.org/2000/svg',f=document.createElementNS(NS,'filter');f.id='lg-rim';f.setAttribute('color-interpolation-filters','sRGB');s.appendChild(f);let was='';
  const lens=()=>{const g=[...document.querySelectorAll('.mx-gen')].find(x=>x.offsetParent);if(!g||innerWidth<641)return;const w=Math.round(g.offsetWidth),h=Math.round(g.offsetHeight),k=w+'x'+h;if(!w||k===was)return;was=k;
    const m=`<svg xmlns="${NS}" width="${w}" height="${h}"><defs><linearGradient id="a" x1="1" x2="0"><stop stop-color="#f00"/><stop offset="1" stop-color="#000"/></linearGradient><linearGradient id="b" x2="0" y2="1"><stop stop-color="#00f"/><stop offset="1" stop-color="#000"/></linearGradient></defs><rect width="100%" height="100%"/><rect width="100%" height="100%" rx="18" fill="url(#a)"/><rect width="100%" height="100%" rx="18" fill="url(#b)" style="mix-blend-mode:difference"/><rect x="9" y="9" width="${w-18}" height="${h-18}" rx="12" fill="hsl(0 0% 50% / .94)" style="filter:blur(7px)"/></svg>`;
    f.innerHTML=`<feImage href="data:image/svg+xml,${encodeURIComponent(m)}" x="0" y="0" width="${w}" height="${h}" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="-56" xChannelSelector="R" yChannelSelector="B"/>`;body.classList.add('lg-rim')};
  let t=0;const later=()=>{clearTimeout(t);t=setTimeout(lens,160)};new MutationObserver(later).observe(document.getElementById('roots'),{childList:true,subtree:true});addEventListener('resize',later);later()}}catch(_){}
function place(p,box,el,was,o){
  const bx=box.getBoundingClientRect(),r=el.getBoundingClientRect(),own=el.offsetParent===box,x=own?el.offsetLeft:r.left-bx.left+box.scrollLeft,y=own?el.offsetTop:r.top-bx.top+box.scrollTop; // (its own layout, not its place mid-animation)
  Object.assign(p.style,{left:x+'px',top:y+'px',width:(own?el.offsetWidth:r.width)+'px',height:(own?el.offsetHeight:r.height)+'px',opacity:'1'});
  if(was&&(Math.abs(was.y-y)>1||Math.abs(was.x-x)>1)){const dy=was.y-y,dx=was.x-x,sy=was.h/r.height,st=Math.min(o.st,Math.abs(dy)/(r.height*5));if(p._b)p._b.cancel();
    p._b=anim(p,spring(0,1,{zeta:o.zeta,ms:o.ms}).map(k=>{const s=Math.sin(Math.min(1,k)*Math.PI)*st;return{transform:'translate('+(dx*(1-k)).toFixed(2)+'px,'+(dy*(1-k)).toFixed(2)+'px) scale('+(1-s*.22).toFixed(4)+','+((sy+(1-sy)*k)*(1+s)).toFixed(4)+')'}}),{duration:o.ms,easing:'linear'})}}
const at=p=>p.isConnected&&p.style.opacity!=='0'&&p.style.top?{x:parseFloat(p.style.left),y:parseFloat(p.style.top),h:parseFloat(p.style.height)}:null;
const bead=c=>{const p=document.createElement('i');p.className='lg-pill '+(c||'');p.setAttribute('aria-hidden','true');return p};
// under the chosen page in the sidebar
document.querySelectorAll('.side-sec').forEach(box=>{const p=bead();let cur=null;
  const sync=go=>{const el=box.querySelector('.nav.on');if(!el||!el.offsetParent){p.style.opacity='0';cur=null;return}if(!p.isConnected){box.classList.add('lg-host');box.prepend(p)}const was=go&&cur?at(p):null;place(p,box,el,was,{st:.5,zeta:.58,ms:560});cur=el};
  new MutationObserver(m=>{if(m.every(x=>x.target===p))return;requestAnimationFrame(()=>sync(true))}).observe(box,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden']});addEventListener('resize',()=>sync(false));sync(false);
  box.addEventListener('pointermove',e=>{if(!cur)return;const t=e.target.closest('.nav');p.style.translate=t&&t!==cur?'0 '+Math.max(-5,Math.min(5,(t.getBoundingClientRect().top-cur.getBoundingClientRect().top)*.08)).toFixed(1)+'px':''});box.addEventListener('pointerleave',()=>{p.style.translate=''})});
// inside the dropdowns and Jump to: flows to the item under the pointer (or chosen with the arrow keys)
function hoverPill(box,items,sel){const p=bead('lg-hover');let cur=null;
  const go=el=>{if(!el||!el.offsetParent){p.style.opacity='0';cur=null;return}if(!p.isConnected){box.classList.add('lg-host');box.prepend(p);cur=null}place(p,box,el,cur?at(p):null,{st:.35,zeta:.62,ms:420});cur=el};
  box.addEventListener('pointermove',e=>{const t=e.target.closest(items);if(t&&t!==cur&&box.contains(t))go(t)},{passive:true});
  box.addEventListener('pointerleave',()=>{const s=sel&&box.querySelector(sel);s?go(s):(p.style.opacity='0',cur=null)});
  if(sel)new MutationObserver(()=>{const s=box.querySelector(sel);if(s&&s!==cur)requestAnimationFrame(()=>s.isConnected&&go(s))}).observe(box,{subtree:true,attributes:true,attributeFilter:['aria-selected'],childList:true})}
hoverPill($('cmdList'),'.co','.co[aria-selected="true"]');
// a dropdown drops in when it opens (not each time a choice redraws it)
let popKind='';new MutationObserver(()=>{const m=$('mxPop'),k=m?(m.getAttribute('aria-label')||'x'):'';
  if(m&&!m._fx){m._fx=1;const b=m.querySelector('.mx-pop-body');if(b)hoverPill(b,'.mx-opt');if(k!==popKind)anim(m,[{opacity:0,transform:'translateY(-6px) scale(.98)'},{opacity:1,transform:'none'}],{duration:200,easing:'cubic-bezier(.22,1,.36,1)'})}popKind=k}).observe($('roots'),{subtree:true,childList:true});

/* ---------- Jump to: stars pull in behind it as it opens; choosing a result jumps past them ---------- */
let cv=null,raf=0;
function warp(dir){cancelAnimationFrame(raf);if(cv)cv.remove();const c=document.createElement('canvas');c.className='fx-warp';c.setAttribute('aria-hidden','true');cv=c;
  const d=Math.min(2,devicePixelRatio||1),W=innerWidth,H=innerHeight;c.width=W*d;c.height=H*d;body.appendChild(c);const g=c.getContext('2d');g.scale(d,d);
  const acc=getComputedStyle(root).getPropertyValue('--accent').trim()||'#0ea5e9',ink=root.classList.contains('dark')?'#e5e7eb':'#334155',cx=W/2,cy=H*.42,R=Math.hypot(W,H)/2,S=[];
  for(let i=0;i<(dir>0?170:110);i++)S.push({a:Math.random()*Math.PI*2,r:.04+Math.random()*.96,w:.6+Math.random()*1.6,c:Math.random()<.35?acc:ink});
  const T=dir>0?620:460,t0=performance.now(),frame=t=>{const k=Math.max(0,Math.min(1,(t-t0)/T));g.clearRect(0,0,W,H);const e=dir>0?k*k*k:1-Math.pow(1-k,3),f=dir>0?(k<.7?1:1-(k-.7)/.3):(k<.6?k/.6*.8:.8*(1-(k-.6)/.4));
    for(const s of S){let r0,r1;if(dir>0){r0=s.r*R*(1+e*2.4);r1=r0*(1.02+e*.9)}else{r1=s.r*R*(1-e*.85);r0=r1*(1-(1-e)*.35)}const ca=Math.cos(s.a),sa=Math.sin(s.a);g.globalAlpha=Math.max(0,f)*(.35+s.r*.65);g.strokeStyle=s.c;g.lineWidth=s.w*(dir>0?1+e:1);g.lineCap='round';g.beginPath();g.moveTo(cx+ca*r0,cy+sa*r0);g.lineTo(cx+ca*r1,cy+sa*r1);g.stroke()}
    if(k<1)raf=requestAnimationFrame(frame);else{c.remove();if(cv===c)cv=null}};raf=requestAnimationFrame(frame)}
const cm=$('cmdk');let was=cm.hidden,jumpT=-1e4;
$('cmdQ').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&$('cmdList').querySelector('.co'))jumpT=performance.now()},true);$('cmdList').addEventListener('click',e=>{if(e.target.closest('.co'))jumpT=performance.now()},true);
function ghost(m,far){const g=m.cloneNode(true);g.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));g.removeAttribute('id');g.hidden=false;g.classList.add('fx-ghost','on');g.setAttribute('aria-hidden','true');g.inert=true;body.appendChild(g);
  anim(g.querySelector('.sheet'),[{opacity:1,transform:'none',filter:'none'},far?{opacity:0,transform:'scale(1.35)',filter:'blur(4px)'}:{opacity:0,transform:'translateY(-10px) scale(.98)'}],{duration:far?380:240,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'});
  anim(g,[{opacity:1},{opacity:0}],{duration:260,easing:'linear',fill:'forwards'});setTimeout(()=>g.remove(),far?400:280)}
new MutationObserver(()=>{const now=cm.hidden;if(now===was)return;was=now;
  if(now){const j=performance.now()-jumpT<300;ghost(cm,j);if(j){warp(1);const v=$('main');setTimeout(()=>anim(v,[{transform:'scale(.92)',opacity:.2,filter:'blur(6px)'},{transform:'none',opacity:1,filter:'none'}],{duration:520,delay:100,easing:'cubic-bezier(.16,1,.3,1)'}),20)}return}
  warp(-1);anim(cm.querySelector('.sheet'),[{opacity:0,transform:'translateY(-12px) scale(.98)'},{opacity:1,transform:'none'}],{duration:420})}).observe(cm,{attributes:true,attributeFilter:['hidden']});

/* ---------- Settings zooms up from just below, and back ---------- */
{const m=$('setm');let h=m.hidden;new MutationObserver(()=>{if(m.hidden===h)return;h=m.hidden;if(h){const g=m.cloneNode(true);g.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));g.removeAttribute('id');g.hidden=false;g.classList.add('fx-ghost');g.inert=true;g.setAttribute('aria-hidden','true');body.appendChild(g);
  anim(g.firstElementChild,[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(10px) scale(.95)'}],{duration:240,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'});anim(g,[{opacity:1},{opacity:0}],{duration:240,fill:'forwards'});setTimeout(()=>g.remove(),260)}
  else{anim(m,[{opacity:0},{opacity:1}],{duration:200});anim(m.firstElementChild,[{opacity:0,transform:'translateY(18px) scale(.94)'},{opacity:1,transform:'none'}],{duration:420})}}).observe(m,{attributes:true,attributeFilter:['hidden']})}

/* ---------- pages slide in: from the right going down the sidebar, from the left going back up ---------- */
let page=Route.hash(),ord=()=>[...document.querySelectorAll('#subNav a.nav[href^="./"]')].map(a=>'#'+a.getAttribute('href').replace(/^\.\/|\/$/g,''));
const seg=h=>{const m=/^#(\w+)(?:\/(h3|ib|theory|flagged|ticked|aural))?/.exec(h);return m?'#'+m[1]+(m[2]?'/'+m[2]:''):'#maths'};
addEventListener('route',()=>{const a=seg(page),b=seg(Route.hash());page=Route.hash();if(a===b||performance.now()-jumpT<700)return;const L=ord(),d=L.indexOf(b)>=L.indexOf(a)?1:-1;
  requestAnimationFrame(()=>anim($('vMaths').hidden?$('vSoon'):$('vMaths'),[{opacity:0,transform:`translateX(${d*48}px) scale(.985)`},{opacity:1,transform:'none'}],{duration:520}))});

/* ---------- the theme spreads out in a circle from the click ---------- */
self.themeFrom=(e,go)=>{if(!document.startViewTransition){go();return}const x=e&&e.clientX||innerWidth-60,y=e&&e.clientY||30,r=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
  document.startViewTransition(go).ready.then(()=>root.animate({clipPath:[`circle(0px at ${x}px ${y}px)`,`circle(${r}px at ${x}px ${y}px)`]},{duration:700,easing:'cubic-bezier(.65,0,.35,1)',pseudoElement:'::view-transition-new(root)'})).catch(()=>{})};

/* ---------- a small pull and a soft light under the pointer; a ring from a click ---------- */
if(gfx==='high'){const MAG='.btn.primary,.ib',SPOT='.btn,.nav,.mx-ddb,.mx-chip',RING='.btn,.nav,.ib,.mx-chip,.mx-ddb,.mx-tab';let mag=null,spot=null;
const magOff=el=>{if(!el)return;const t=el._m||[0,0];anim(el,spring(1,0,{ms:520}).map(k=>({translate:(t[0]*k).toFixed(2)+'px '+(t[1]*k).toFixed(2)+'px'})),{duration:520,easing:'linear'});el.style.translate=''};
addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||!e.target.closest)return;const m=e.target.closest(MAG);if(m!==mag){magOff(mag);mag=m}
  if(m&&!m.disabled){const r=m.getBoundingClientRect(),q=v=>Math.max(-6,Math.min(6,v*.2)),x=q(e.clientX-r.left-r.width/2),y=q(e.clientY-r.top-r.height/2);m._m=[x,y];m.style.translate=x.toFixed(2)+'px '+y.toFixed(2)+'px'}
  const s=e.target.closest(SPOT);if(s!==spot){if(spot)spot.classList.remove('fx-spot');spot=s}if(s&&!s.disabled){const r=s.getBoundingClientRect();s.style.setProperty('--mx',(e.clientX-r.left).toFixed(0)+'px');s.style.setProperty('--my',(e.clientY-r.top).toFixed(0)+'px');s.classList.add('fx-spot')}},{passive:true});
addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button||!e.target.closest)return;const t=e.target.closest(RING);if(!t||t.disabled)return;const r=t.getBoundingClientRect(),d=document.createElement('i'),z=Math.max(r.width,r.height)*1.1;d.className='fx-ring';d.setAttribute('aria-hidden','true');d.style.cssText=`left:${e.clientX}px;top:${e.clientY}px;width:${z}px;height:${z}px`;body.appendChild(d);
  anim(d,[{transform:'translate(-50%,-50%) scale(.1)',opacity:.55},{transform:'translate(-50%,-50%) scale(1)',opacity:0}],{duration:560,easing:'cubic-bezier(.2,.7,.3,1)',fill:'forwards'});setTimeout(()=>d.remove(),600)},{capture:true,passive:true});
}

/* ---------- a message drops in like a bead ---------- */
const ts=$('toast');let up=false;new MutationObserver(()=>{const on=ts.classList.contains('show');if(on&&!up)anim(ts,spring(0,1,{zeta:.5,ms:620}).map((k,i,a)=>({scale:(.55+.45*k).toFixed(4)+' '+(.35+.65*k).toFixed(4),opacity:Math.min(1,i/(a.length*.25))})),{duration:620,easing:'linear'});up=on}).observe(ts,{attributes:true,attributeFilter:['class']});
self.FXR=true;
})();
