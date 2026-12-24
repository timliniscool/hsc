/* RecallHSC · Maths add-on: the try-it pad. "Try" on a question opens a full-screen sheet to work it out by hand: the
   question pinned at the top (it can be written on too, like the essay prompt) and below it a page that grows as you
   write. Pen and eraser, undo, clear; Esc or Done closes. The ink is kept on this device per question
   (localStorage essayRecall2.mathsInk.<id>), never synced or read.
   The pen works like the answer sheet's (js/handwriting/handwriting.js): pressure sets the width, coalesced events
   keep fast strokes smooth (Apple Pencil), and once a pen is seen a finger scrolls instead of drawing (palm rejection;
   a very large contact never draws; a button lets the finger draw again). Two fingers scroll; a two-finger tap switches pen and eraser. Only the canvas is drawn on; the sheet itself moves with transform/opacity. */
(function(){
'use strict';
const KEY='essayRecall2.mathsInk.',GROW=900,PALM=30,MAXPX=15e6;
const get=k=>{try{return localStorage.getItem(k)}catch(_){return null}},put=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(_){}};
// like the answer sheet in Recall: the page is always light paper with dark ink, in dark mode too. Only what is written on the
// question itself follows the theme, since the question's own background does. Strokes keep the name of the ink, not the shade
const INKS={ink:'Black',blue:'Blue',red:'Red'},dark=()=>document.documentElement.classList.contains('dark'),
  shade=(c,d)=>c==='blue'?(d?'#6cc4ff':'#0b63c5'):c==='red'?(d?'#ff8f85':'#dc2626'):(d?'#f1f1ee':'#2a2c31');
let penNow=false,finger=true,ui=null,inkNow='ink',wide=false;

const bare=s=>{const o={pts:s.pts};if(INKS[s.c]&&s.c!=='ink')o.c=s.c;if(s.w)o.w=1;return o};

// one drawing surface: a canvas over a box, strokes in CSS px [x,y,pressure]
function Surface(cv,strokes,onChange,paper){
  const cx=cv.getContext('2d');let dpr=1,cur=null;const S={strokes,cv,erasing:false};
  // smooth: each piece runs from one midpoint to the next, bending at the point between them
  const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
  function seg(s,last){const p=s.pts,n=p.length;if(!n)return;const k=s.w?1.9:1;cx.lineCap=cx.lineJoin='round';cx.strokeStyle=cx.fillStyle=shade(s.c,!paper&&dark());
    if(n===1){cx.beginPath();cx.arc(p[0][0]*dpr,p[0][1]*dpr,(1+p[0][2]*1.6)*k*dpr,0,7);cx.fill();return}
    const line=(a,q,b,pr)=>{cx.lineWidth=(1.1+pr*2.6)*k*dpr;cx.beginPath();cx.moveTo(a[0]*dpr,a[1]*dpr);cx.quadraticCurveTo(q[0]*dpr,q[1]*dpr,b[0]*dpr,b[1]*dpr);cx.stroke()};
    for(let i=Math.max(1,s.drawn||1);i<n;i++){const a=p[i-1],b=p[i],z=i>1?mid(p[i-2],a):a;line(z,a,mid(a,b),(a[2]+b[2])/2)}
    s.drawn=n;if(last)line(mid(p[n-2],p[n-1]),p[n-1],p[n-1],p[n-1][2])}
  S.redraw=()=>{cx.clearRect(0,0,cv.width,cv.height);for(const s of S.strokes){s.drawn=0;seg(s,true)}};
  S.fit=()=>{const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
    dpr=Math.min(2,devicePixelRatio||1,Math.sqrt(MAXPX/(w*h))); // long pages: keep the canvas within the browser's limits
    const W=Math.round(w*dpr),H=Math.round(h*dpr);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}S.redraw()};
  const at=(e,r)=>[+(e.clientX-r.left).toFixed(1),+(e.clientY-r.top).toFixed(1),e.pressure>0&&e.pointerType!=='mouse'?+e.pressure.toFixed(2):.5];
  const draws=e=>e.pointerType==='pen'||(e.pointerType==='mouse'&&e.button===0)||(e.pointerType==='touch'&&finger&&!((+e.width||0)>PALM||(+e.height||0)>PALM));
  // rubbed out: any line that passes within reach of the eraser, not only its points
  const near=(p,a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],l=x*x+y*y,t=l?Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/l)):0;return Math.hypot(p[0]-a[0]-x*t,p[1]-a[1]-y*t)<11};
  function eraseAt(p){const hit=S.strokes.filter(s=>s.pts.some((q,i)=>near(p,i?s.pts[i-1]:q,q)));
    if(hit.length){S.strokes=S.strokes.filter(s=>!hit.includes(s));cur.hit.push(...hit);S.redraw()}}
  const drop=()=>{if(cur&&!cur.erase){S.strokes=S.strokes.filter(s=>s!==cur.s);S.redraw()}else if(cur&&cur.hit.length)onChange({erase:cur.hit,surface:S});cur=null};S.drop=drop;
  cv.addEventListener('pointerdown',e=>{
    if(e.pointerType==='pen'){if(cur&&cur.touch)drop(); // the palm landed first: its mark goes
      if(!penNow){penNow=true;finger=false;if(ui)ui.hand()}}
    if(cur||!draws(e))return;e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}
    const r=cv.getBoundingClientRect(),touch=e.pointerType==='touch';if(Math.abs(cv.width-Math.round(r.width*dpr))>1||Math.abs(cv.height-Math.round(r.height*dpr))>1)S.fit(); // never draw on a stale size
    if(S.erasing||e.button===5||(e.buttons&32)){cur={erase:true,hit:[],pid:e.pointerId,touch};eraseAt(at(e,r));return}
    const s={pts:[at(e,r)]};if(inkNow!=='ink')s.c=inkNow;if(wide)s.w=1;cur={s,pid:e.pointerId,touch};S.strokes.push(s);seg(s)});
  cv.addEventListener('pointermove',e=>{if(!cur||e.pointerId!==cur.pid)return;e.preventDefault();
    if(e.pointerType==='pen'&&!(e.buttons&1)&&!(e.buttons&32)&&!(e.pressure>0)){end();return} // Apple Pencil hover: not a stroke
    if(cur.touch&&((+e.width||0)>PALM||(+e.height||0)>PALM)){drop();return} // the contact spread out: a palm landing, not a finger writing
    const r=cv.getBoundingClientRect();if(cur.erase){eraseAt(at(e,r));return}
    let evs=e.getCoalescedEvents?e.getCoalescedEvents():[];if(!evs.length)evs=[e];
    for(const ev of evs)cur.s.pts.push(at(ev,r));seg(cur.s)});
  function end(){if(!cur)return;const c=cur;cur=null;if(c.erase){if(c.hit.length)onChange({erase:c.hit,surface:S});return}
    seg(c.s,true);onChange({add:c.s,surface:S});if(S.onEnd)S.onEnd(Math.max(...c.s.pts.map(p=>p[1])))}
  const up=e=>{if(cur&&e.pointerId===cur.pid)end()};cv.addEventListener('pointerup',up);cv.addEventListener('lostpointercapture',up);
  cv.addEventListener('pointercancel',e=>{if(cur&&e.pointerId===cur.pid)cur.touch?drop():end()}); // the system took over: what the pen wrote stays
  // iPadOS decides on scrolling, selecting and the magnifier from touch events: a pen's never get that far, nor a palm's while the pen is down
  let two=null;const ty=e=>(e.touches[0].clientY+e.touches[1].clientY)/2,stop=e=>{const pen=[...e.changedTouches].some(t=>t.touchType==='stylus');
    if(e.touches.length===2&&!pen&&(!cur||cur.touch)&&finger){if(e.type==='touchstart'){drop();two=ty(e)}else if(two!=null){const y=ty(e);cv.closest('.mx-pad-page,.mx-pad-q').scrollTop-=y-two;two=y}}
    if((pen||cur||finger)&&e.cancelable)e.preventDefault()};
  cv.addEventListener('touchstart',stop,{passive:false});cv.addEventListener('touchmove',stop,{passive:false});cv.addEventListener('touchend',e=>{if(e.touches.length<2)two=null});
  return S;
}

function open(q,html,opt){opt=opt||{};
  close();
  let saved={};try{saved=JSON.parse(get(KEY+q.id)||'{}')||{}}catch(_){}
  const clean=a=>(Array.isArray(a)?a:[]).filter(s=>s&&Array.isArray(s.pts)).map(bare);
  const root=document.createElement('div');root.className='mx-pad'+(penNow?' pen':'');root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Try it: work out the question by hand');
  root.innerHTML=`<div class="mx-pad-bar" role="toolbar" aria-label="Pen tools">
    <span class="mx-pad-g" role="group" aria-label="Pen colour">${Object.keys(INKS).map(k=>`<button type="button" class="mx-pad-c" data-pad="ink" data-ink="${k}"><i></i></button>`).join('')}</span>
    <button type="button" class="mx-pad-b" data-pad="wide">Thick</button><button type="button" class="mx-pad-b" data-pad="erase">Eraser</button>
    <span class="mx-pad-sep"></span><button type="button" class="mx-pad-b" data-pad="undo" disabled>Undo</button><button type="button" class="mx-pad-b" data-pad="redo" disabled>Redo</button><button type="button" class="mx-pad-b" data-pad="clear">Clear</button>
    <span class="mx-pad-sep" style="flex:1"></span><button type="button" class="mx-pad-b" data-pad="finger" aria-label="Draw with finger" title="On: a finger draws. Off: a finger scrolls" hidden>Finger</button>${opt.text?'<button type="button" class="mx-pad-b" data-pad="text" aria-pressed="false">Show text</button>':''}<button type="button" class="mx-pad-b mx-pad-done" data-pad="close">Done</button></div>
    <div class="mx-pad-q"><div class="mx-body mx-pad-qb">${html}</div><canvas class="mx-pad-cv" aria-hidden="true"></canvas></div>
    <div class="mx-pad-page"><div class="mx-pad-sheet"><canvas class="mx-pad-cv" aria-hidden="true"></canvas></div></div>`;
  document.body.appendChild(root);document.body.classList.add('mx-padding','mx-inking');try{getSelection().removeAllRanges()}catch(_){}
  for(const t of ['selectstart','contextmenu','dragstart'])root.addEventListener(t,e=>e.preventDefault());
  const [qcv,wcv]=root.querySelectorAll('canvas'),sheet=root.querySelector('.mx-pad-sheet'),page=root.querySelector('.mx-pad-page');
  const hist=[],fut=[],undoB=root.querySelector('[data-pad="undo"]'),redoB=root.querySelector('[data-pad="redo"]'),btns=()=>{undoB.disabled=!hist.length;redoB.disabled=!fut.length};let saveT=0;
  const save=()=>{clearTimeout(saveT);saveT=setTimeout(()=>{const d={q:qS.strokes.map(bare),w:wS.strokes.map(bare),h:sheet.offsetHeight,wd};put(KEY+q.id,d.q.length||d.w.length?JSON.stringify(d):null)},300)};
  const changed=a=>{hist.push(a);if(hist.length>200)hist.shift();fut.length=0;btns();save()};
  const qS=Surface(qcv,clean(saved.q),changed),wS=Surface(wcv,clean(saved.w),changed,true);
  // the page grows downward as you write near its end
  // a long question takes the window's width; one already written on keeps the width it was written at
  const qb=root.querySelector('.mx-pad-qb');let wd=qS.strokes.length&&!saved.wd?0:opt.wide?opt.wide(qb,root.querySelector('.mx-pad-q'),qS.strokes.length?saved.wd:0):0;
  const minH=()=>Math.max(page.clientHeight+GROW/2,+saved.h||0);
  sheet.style.height=minH()+'px';
  wS.onEnd=y=>{if(y>sheet.offsetHeight-300){sheet.style.height=(sheet.offsetHeight+GROW)+'px';wS.fit()}};
  const fitAll=()=>{qcv.style.height=Math.max(root.querySelector('.mx-pad-qb').offsetHeight+28,root.querySelector('.mx-pad-q').clientHeight)+'px';qS.fit();wS.fit()};
  requestAnimationFrame(fitAll);const ro=self.ResizeObserver&&new ResizeObserver(()=>requestAnimationFrame(()=>{if(ui&&ui.root===root)fitAll()}));if(ro)ro.observe(qb); // pictures arriving, turning the iPad
  let rub=false;const tools=()=>{for(const S of [qS,wS])S.erasing=rub;root.classList.toggle('rub',rub);const set=(b,on)=>{b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))};
    root.querySelectorAll('.mx-pad-c').forEach(b=>{const k=b.dataset.ink,n=INKS[k]+' pen';set(b,!rub&&k===inkNow);b.style.setProperty('--c',shade(k,false));b.setAttribute('aria-label',n);b.title=n});
    set(root.querySelector('[data-pad="erase"]'),rub);set(root.querySelector('[data-pad="wide"]'),wide);const f=root.querySelector('[data-pad="finger"]');f.hidden=!penNow;set(f,finger);root.classList.toggle('pen',!finger)};tools();
  const setRub=v=>{rub=v;tools()};
  // Safari doesn't give websites the Pencil's double tap: a two-finger tap on the page switches pen and eraser instead
  {let t0=0,p0=null;root.addEventListener('touchstart',e=>{t0=0;if(e.touches.length===2&&e.target.closest('.mx-pad-cv')&&[...e.touches].every(t=>t.touchType!=='stylus')){t0=performance.now();p0=[...e.touches].map(t=>[t.clientX,t.clientY])}},{passive:true});
    root.addEventListener('touchmove',e=>{if(t0&&[...e.touches].some((t,i)=>p0[i]&&Math.hypot(t.clientX-p0[i][0],t.clientY-p0[i][1])>10))t0=0},{passive:true});
    root.addEventListener('touchend',e=>{if(t0&&!e.touches.length){if(performance.now()-t0<350)setRub(!rub);t0=0}},{passive:true})}
  const look=new MutationObserver(()=>{qS.redraw()});look.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  root.addEventListener('click',e=>{const b=e.target.closest('[data-pad]');if(!b)return;const a=b.dataset.pad;if(a==='text'){const qa=root.querySelector('.mx-pad-q'),on=qa.classList.toggle('big');b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.textContent=on?'Back to writing':'Show text';qa.scrollTop=0;window.dispatchEvent(new Event('resize'));return}
    if(a==='ink'){inkNow=b.dataset.ink;rub=false;tools()}else if(a==='erase'){setRub(!rub)}else if(a==='wide'){wide=!wide;tools()}else if(a==='finger'){finger=!finger;tools()}
    else if(a==='close')close();
    else if(a==='clear'){if(!qS.strokes.length&&!wS.strokes.length)return;const was=[[qS,qS.strokes],[wS,wS.strokes]];changed({clear:was});qS.strokes=[];wS.strokes=[];qS.redraw();wS.redraw()}
    else if(a==='undo'){const h=hist.pop();if(!h)return;fut.push(h);
      if(h.add)h.surface.strokes=h.surface.strokes.filter(s=>s!==h.add);else if(h.erase)h.surface.strokes=h.surface.strokes.concat(h.erase);else for(const[S,st]of h.clear)S.strokes=st;
      qS.redraw();wS.redraw();btns();save()}
    else if(a==='redo'){const h=fut.pop();if(!h)return;hist.push(h);
      if(h.add)h.surface.strokes=h.surface.strokes.concat([h.add]);else if(h.erase)h.surface.strokes=h.surface.strokes.filter(s=>!h.erase.includes(s));else for(const[S]of h.clear)S.strokes=[];
      qS.redraw();wS.redraw();btns();save()}});
  const onKey=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}
    else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();(e.shiftKey?redoB:undoB).click()}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();redoB.click()}};
  const onResize=()=>requestAnimationFrame(fitAll);
  addEventListener('keydown',onKey,true);addEventListener('resize',onResize);
  const was=document.activeElement;
  ui={root,q,hand:tools,flush:()=>{clearTimeout(saveT);const d={q:qS.strokes.map(bare),w:wS.strokes.map(bare),h:sheet.offsetHeight,wd};put(KEY+q.id,d.q.length||d.w.length?JSON.stringify(d):null)},
    off:()=>{look.disconnect();if(ro)ro.disconnect();removeEventListener('keydown',onKey,true);removeEventListener('resize',onResize);if(was&&was.focus)try{was.focus({preventScroll:true})}catch(_){}}};
  root.querySelector('.mx-pad-done').focus({preventScroll:true});
}
function close(){
  if(!ui)return;const u=ui;ui=null;u.flush();u.off();document.body.classList.remove('mx-padding','mx-inking');
  u.root.classList.add('out');setTimeout(()=>u.root.remove(),160);
  if(self.MathsApp&&MathsApp._inked)MathsApp._inked(u.q.id);
}
const has=id=>!!get(KEY+id);
self.MathsPad={open,close,has,isOpen:()=>!!ui};
})();
