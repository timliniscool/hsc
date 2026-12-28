/* RecallHSC · Maths add-on: the try-it pad. "Try" on a question opens a full-screen sheet to work it out by hand: the
   question pinned at the top (it can be written on too, like the essay prompt) and below it a page that grows as you
   write. Pen and eraser, undo, clear; Esc or Done closes. The ink is kept on this device per question
   (localStorage essayRecall2.mathsInk.<id>), never synced or read.
   The pen works like the answer sheet's (js/handwriting/handwriting.js): pressure sets the width, coalesced events
   keep fast strokes smooth (Apple Pencil), and once a pen is seen a finger scrolls instead of drawing (palm rejection;
   a very large contact never draws; a button lets the finger draw again). Two fingers scroll; a two-finger tap switches pen and eraser. Only the canvas is drawn on; the sheet itself moves with transform/opacity. */
(function(){
'use strict';
const KEY='essayRecall2.mathsInk.',GROW=900,PALM=76,HAND=650,PEN='essayRecall2.padPen'; // a contact wider than PALM is a hand, not a fingertip; HAND: ms after the pen lifts in which a touch is still the hand resting
const get=k=>{try{return localStorage.getItem(k)}catch(_){return null}},put=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v);return true}catch(_){return false}};
// like the answer sheet in Recall: the page is always light paper with dark ink, in dark mode too. Only what is written on the
// question itself follows the theme, since the question's own background does. Strokes keep the name of the ink, not the shade
const INKS={ink:'Black',blue:'Blue',red:'Red'},dark=()=>document.documentElement.classList.contains('dark'),
  shade=(c,d)=>c==='blue'?(d?'#6cc4ff':'#0b63c5'):c==='red'?(d?'#ff8f85':'#dc2626'):(d?'#f1f1ee':'#2a2c31');
let penNow=!!get(PEN),finger=get(PEN)!=='off',ui=null,inkNow='ink',wide=false,penAt=-1e4;

/* how a stroke is kept: its points as text, five letters each (how far it moved across and down in quarter pixels, then the pressure),
   about a quarter of what the numbers written out would take. Ink kept before that (pts) still opens */
const AB='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',AT=Object.fromEntries([...AB].map((c,i)=>[c,i])),two=n=>AB[n>>6&63]+AB[n&63];
function pack(p){let x=0,y=0,z='';for(const q of p){let X=Math.round(q[0]*4),Y=Math.round(q[1]*4);if(!z){z=two(X+131072>>12)+two(X+131072&4095)+two(Y+131072>>12)+two(Y+131072&4095)+AB[Math.round(q[2]*63)];x=X;y=Y;continue}
  const n=Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y),1)/2000),x0=x,y0=y;for(let i=1;i<=n;i++){const a=Math.round(x0+(X-x0)*i/n),b=Math.round(y0+(Y-y0)*i/n);z+=two(a-x+2048)+two(b-y+2048)+AB[Math.round(q[2]*63)];x=a;y=b}}return z}
function unpack(z){const v=i=>AT[z[i]]*64+AT[z[i+1]],p=[];if(typeof z!=='string'||z.length<9||/[^\w-]/.test(z))return p;let x=(v(0)<<12)+v(2)-131072,y=(v(4)>>0)*4096+v(6)-131072;p.push([x/4,y/4,AT[z[8]]/63]);for(let i=9;i+4<z.length;i+=5){x+=v(i)-2048;y+=v(i+2)-2048;p.push([x/4,y/4,AT[z[i+4]]/63])}return p}
const bare=s=>{const o={z:s.z||(s.z=pack(s.pts))};if(INKS[s.c]&&s.c!=='ink')o.c=s.c;if(s.w)o.w=1;return o},
  back_=s=>{const o={pts:Array.isArray(s.pts)?s.pts:unpack(s.z)};if(s.z)o.z=s.z;if(INKS[s.c]&&s.c!=='ink')o.c=s.c;if(s.w)o.w=1;return o};

/* what a stroke keeps: an Apple Pencil gives 240 points a second, far more than its line needs, and this browser's storage is
   small. Points that lie on the line between the ones kept (within a third of a pixel, with the same pressure) are left out */
function thin(p){if(p.length<3)return p;const keep=new Uint8Array(p.length),st=[[0,p.length-1]];keep[0]=keep[p.length-1]=1;
  while(st.length){const[a,b]=st.pop(),A=p[a],B=p[b],x=B[0]-A[0],y=B[1]-A[1],l=x*x+y*y;let m=0,k=0;
    for(let i=a+1;i<b;i++){const q=p[i],t=l?Math.max(0,Math.min(1,((q[0]-A[0])*x+(q[1]-A[1])*y)/l)):0,d=Math.max(Math.hypot(q[0]-A[0]-x*t,q[1]-A[1]-y*t),Math.abs(q[2]-A[2]-(B[2]-A[2])*t)*3);if(d>m){m=d;k=i}}
    if(m>.33){keep[k]=1;st.push([a,k],[k,b])}}
  return p.filter((_,i)=>keep[i])}

/* one drawing surface: a canvas over a box that scrolls, strokes in the box's own CSS px [x,y,pressure]. The canvas covers what is on
   screen and some way past it, and moves along as the box scrolls, so a long page is as sharp and as quick as a short one.
   size() gives the box's full width and height; S.ox shifts the ink sideways with the text it was written on */
function Surface(cv,scr,size,strokes,onChange,paper){
  const cx=cv.getContext('2d');let dpr=1,cur=null,rolled=-1e4,held=false,oy=0,W=0,H=0,full=0;const S={strokes,cv,erasing:false,ox:0,busy:()=>!!cur};
  // smooth: the line bends at each point, starting at most 4 px before it, so writing flows and a corner (z, L, =) stays a corner
  const cut=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),t=l?Math.min(.5,4/l):0;return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]},wide_=(s,pr)=>(1.1+pr*2.6)*(s.w?1.9:1);
  function seg(s,last){const p=s.pts,n=p.length;if(!n)return;cx.lineCap=cx.lineJoin='round';cx.strokeStyle=cx.fillStyle=shade(s.c,!paper&&dark());
    if(n===1){cx.beginPath();cx.arc(p[0][0],p[0][1],last?wide_(s,Math.max(.4,p[0][2]))*.7:wide_(s,p[0][2])*.5,0,7);cx.fill();return} // a dot (i, j, a full stop) is a little fuller than a line
    for(let i=Math.max(1,s.drawn||1);i<n;i++){const a=p[i-1],b=p[i],z=i>1?cut(a,p[i-2]):a,m=i>1?cut(a,b):a,e=cut(b,a);cx.lineWidth=wide_(s,(a[2]+b[2])/2);cx.beginPath();cx.moveTo(z[0],z[1]);cx.quadraticCurveTo(a[0],a[1],m[0],m[1]);cx.lineTo(e[0],e[1]);cx.stroke()}
    s.drawn=n;if(last){const e=cut(p[n-1],p[n-2]);cx.lineWidth=wide_(s,(p[n-1][2]+p[n-2][2])/2);cx.beginPath();cx.moveTo(e[0],e[1]);cx.lineTo(p[n-1][0],p[n-1][1]);cx.stroke()}}
  const span=s=>{if(!s.span||s===(cur&&cur.s)){let a=1e9,b=-1e9;for(const p of s.pts){if(p[1]<a)a=p[1];if(p[1]>b)b=p[1]}s.span=[a-6,b+6]}return s.span};
  S.redraw=(from,to)=>{const part=from!=null,y0=part?Math.max(0,Math.floor((from-oy)*dpr)):0,y1=part?Math.min(cv.height,Math.ceil((to-oy)*dpr)):cv.height;if(!part)band=null;if(y1<=y0)return;
    cx.save();cx.setTransform(1,0,0,1,0,0);if(part){cx.beginPath();cx.rect(0,y0,cv.width,y1-y0);cx.clip()}cx.clearRect(0,y0,cv.width,y1-y0);cx.setTransform(dpr,0,0,dpr,S.ox*dpr,-oy*dpr);const lo=oy+y0/dpr,hi=oy+y1/dpr;
    for(const s of S.strokes){const[a,b]=span(s);if(b<lo||a>hi)continue;s.drawn=0;seg(s,!cur||s!==cur.s)}cx.restore();cx.setTransform(dpr,0,0,dpr,S.ox*dpr,-oy*dpr)};
  // rubbing out: only the band that changed is drawn again, once a frame
  let band=null;const soon=(a,b)=>{if(band){band[0]=Math.min(band[0],a);band[1]=Math.max(band[1],b);return}band=[a,b];requestAnimationFrame(()=>{const w=band;band=null;if(w)S.redraw(w[0],w[1])})};
  // the canvas follows the scrolling; while a line is being drawn it stays
  const place=now=>{const v=scr.clientHeight,want=Math.max(0,Math.min(full-H,Math.round(scr.scrollTop-(H-v)/2)));if(!now&&(cur||Math.abs(want-oy)<Math.max(40,(H-v)*.28)))return false;oy=want;cv.style.top=oy+'px';return true};
  scr.addEventListener('scroll',()=>{rolled=performance.now();if(place())S.redraw()},{passive:true});
  S.fit=()=>{const[w,h]=size();if(!w||!h)return;W=Math.round(w);full=Math.round(h);H=Math.min(full,Math.ceil(scr.clientHeight*2.4));dpr=Math.min(2,Math.max(1,devicePixelRatio||1));
    cv.style.width=W+'px';cv.style.height=H+'px';const a=Math.round(W*dpr),b=Math.round(H*dpr);if(cv.width!==a||cv.height!==b){cv.width=a;cv.height=b}if(!cur)place(true);S.redraw()};
  const at=(e,r)=>[+(e.clientX-r.left-S.ox).toFixed(1),+(e.clientY-r.top+oy).toFixed(1),e.pointerType==='mouse'?.5:e.pressure>0?+e.pressure.toFixed(2):e.pointerType==='pen'?.12:.5]; // a Pencil's first touch reads 0: thin, not a blob
  const all=e=>{const l=e.getCoalescedEvents?e.getCoalescedEvents():[];return l.length?l:[e]}; // some browsers return none
  const draws=e=>e.pointerType==='pen'||(e.pointerType==='mouse'&&e.button===0)||(e.pointerType==='touch'&&finger&&!((+e.width||0)>PALM||(+e.height||0)>PALM));
  // rubbed out: any line within reach of the eraser's own path, however fast it moves
  const near=(p,a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],l=x*x+y*y,t=l?Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/l)):0;return Math.hypot(p[0]-a[0]-x*t,p[1]-a[1]-y*t)<11};
  const cross=(a,b,c,d)=>{const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0};
  function eraseAt(p){const f=cur.at||p;cur.at=p;const lo=Math.min(f[1],p[1])-12,hi=Math.max(f[1],p[1])+12,hit=S.strokes.filter(s=>{const[a,b]=span(s);return b>=lo&&a<=hi&&s.pts.some((q,i)=>{const o=i?s.pts[i-1]:q;return near(p,o,q)||near(q,f,p)||i&&cross(f,p,o,q)})});
    if(hit.length){S.strokes=S.strokes.filter(s=>!hit.includes(s));cur.hit.push(...hit);for(const s of hit)soon(...span(s))}}
  const drop=()=>{free();if(cur&&!cur.erase){S.strokes=S.strokes.filter(s=>s!==cur.s);S.redraw()}else if(cur&&cur.hit.length)onChange({erase:cur.hit,surface:S});cur=null};S.drop=drop;
  cv.addEventListener('pointerdown',e=>{
    if(e.pointerType==='pen'){penAt=performance.now();if(cur&&cur.touch)drop(); // the palm landed first: its mark goes
      if(!penNow){penNow=true;finger=false;put(PEN,'off');if(ui)ui.hand()}
      if(performance.now()-rolled<250){scr.style.overflow='hidden';held=true}} // the page was still gliding: it stops under the pen
    if(cur||!draws(e))return;e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}
    const r=cv.getBoundingClientRect(),touch=e.pointerType==='touch';
    if(S.erasing||e.button===5||(e.buttons&32)){cur={erase:true,hit:[],pid:e.pointerId,touch};eraseAt(at(e,r));return}
    const s={pts:[at(e,r)]};if(inkNow!=='ink')s.c=inkNow;if(wide)s.w=1;if(S.onStart)S.onStart();cur={s,pid:e.pointerId,touch};S.strokes.push(s);seg(s)});
  cv.addEventListener('pointermove',e=>{if(e.pointerType==='pen')penAt=performance.now();if(!cur||e.pointerId!==cur.pid)return;e.preventDefault();
    if(e.pointerType==='pen'&&!(e.buttons&1)&&!(e.buttons&32)&&!(e.pressure>0)){end();return} // Apple Pencil hover: not a stroke
    if(cur.touch&&((+e.width||0)>PALM||(+e.height||0)>PALM)){drop();return} // the contact spread out: a palm landing, not a finger writing
    const r=cv.getBoundingClientRect();if(cur.erase){for(const ev of all(e))eraseAt(at(ev,r));return}
    const p=cur.s.pts;for(const ev of all(e)){const q=at(ev,r),l=p[p.length-1];if(Math.hypot(q[0]-l[0],q[1]-l[1])<.4){if(p.length===1&&q[2]>l[2])l[2]=q[2];continue}q[2]=+(l[2]+(q[2]-l[2])*.45).toFixed(2);p.push(q)}seg(cur.s)});
  const free=()=>{if(held){held=false;scr.style.overflow=''}};
  function end(){free();if(!cur)return;const c=cur;cur=null;penAt=c.touch?penAt:performance.now();if(c.erase){if(c.hit.length)onChange({erase:c.hit,surface:S});return}
    seg(c.s,true);c.s.pts=thin(c.s.pts);c.s.span=null;onChange({add:c.s,surface:S});if(S.onEnd)S.onEnd(Math.max(...c.s.pts.map(p=>p[1])));if(place())S.redraw()}
  const up=e=>{if(cur&&e.pointerId===cur.pid)end()};cv.addEventListener('pointerup',up);cv.addEventListener('lostpointercapture',up);
  cv.addEventListener('pointercancel',e=>{if(cur&&e.pointerId===cur.pid)cur.touch?drop():end()}); // the system took over: what the pen wrote stays
  // iPadOS decides on scrolling, selecting and the magnifier from touch events: a pen's never get that far, nor a palm's while the pen is down
  let two=null;const ty=e=>[(e.touches[0].clientX+e.touches[1].clientX)/2,(e.touches[0].clientY+e.touches[1].clientY)/2],stop=e=>{const pen=[...e.changedTouches].some(t=>t.touchType==='stylus');
    if(e.touches.length===2&&!pen&&(!cur||cur.touch)&&finger){if(e.type==='touchstart'){drop();two=ty(e)}else if(two!=null){const y=ty(e);scr.scrollTop-=y[1]-two[1];scr.scrollLeft-=y[0]-two[0];two=y}}
    const hand=performance.now()-penAt<HAND||[...e.touches].some(t=>t.touchType!=='stylus'&&(t.radiusX>PALM/2||t.radiusY>PALM/2)); // a hand resting between words doesn't move the page
    if((pen||cur||finger||hand)&&e.cancelable)e.preventDefault()};
  cv.addEventListener('touchstart',stop,{passive:false});cv.addEventListener('touchmove',stop,{passive:false});cv.addEventListener('touchend',e=>{if(e.touches.length<2)two=null});
  return S;
}

function open(q,html,opt){opt=opt||{};
  close();
  let saved={};try{saved=JSON.parse(get(KEY+q.id)||'{}')||{}}catch(_){}
  const clean=a=>(Array.isArray(a)?a:[]).filter(Boolean).map(back_).filter(s=>s.pts.length);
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
  let full=false;const keep=()=>{clearTimeout(saveT);const d={q:qS.strokes.map(bare),w:wS.strokes.map(bare),h:sheet.offsetHeight,wd};if(qw&&d.q.length)d.qw=qw;const ok=put(KEY+q.id,d.q.length||d.w.length?JSON.stringify(d):null);
    if(!ok&&!full){full=true;if(self.toast)toast('This device’s storage for the site is full, so new writing here won’t be kept. Clear some older working')}else if(ok)full=false};
  const save=()=>{clearTimeout(saveT);saveT=setTimeout(function go(){qS.busy()||wS.busy()?saveT=setTimeout(go,400):keep()},900)}; // never in the middle of a line
  const changed=a=>{hist.push(a);if(hist.length>200)hist.shift();fut.length=0;btns();save()};
  const pane=root.querySelector('.mx-pad-q'),qb=root.querySelector('.mx-pad-qb');
  const qS=Surface(qcv,pane,()=>[Math.max(pane.clientWidth,qb.offsetLeft+qb.offsetWidth+18),Math.max(qb.offsetHeight+28,pane.clientHeight)],clean(saved.q),changed),wS=Surface(wcv,page,()=>[sheet.offsetWidth,sheet.offsetHeight],clean(saved.w),changed,true);
  // the page grows downward as you write near its end
  // a long question takes the window's width; one already written on keeps the width it was written at
  let wd=qS.strokes.length&&!saved.wd?0:opt.wide?opt.wide(qb,pane,qS.strokes.length?saved.wd:0):0;
  // once the question has been written on, its text keeps the width and place it had, so the ink stays on its words however the screen is turned
  let qw=qS.strokes.length&&Array.isArray(saved.qw)?saved.qw:null;const hold=()=>{if(qw){qb.style.boxSizing='border-box';qb.style.maxWidth='none';qb.style.width=qw[1]+'px';qS.ox=qb.offsetLeft-qw[0]}};
  qS.onStart=()=>{if(!qw||!qS.strokes.length){qw=[qb.offsetLeft,qb.offsetWidth];hold();qS.ox=0}};
  const minH=()=>Math.max(page.clientHeight+GROW/2,+saved.h||0);
  sheet.style.height=minH()+'px';
  wS.onEnd=y=>{if(y>sheet.offsetHeight-300){sheet.style.height=(sheet.offsetHeight+GROW)+'px';wS.fit()}};
  // written on a wider screen: the page scrolls sideways to the rest
  const across=()=>{let x=0;for(const s of wS.strokes)for(const p of s.pts)if(p[0]>x)x=p[0];const w=x+24>page.clientWidth;sheet.style.width=w?Math.ceil(x+24)+'px':'';root.classList.toggle('across',w)};
  const fitAll=()=>{if(qS.busy()||wS.busy())return;hold();across();qS.fit();wS.fit()};
  requestAnimationFrame(fitAll);const ro=self.ResizeObserver&&new ResizeObserver(()=>requestAnimationFrame(()=>{if(ui&&ui.root===root)fitAll()}));if(ro)ro.observe(qb); // pictures arriving, turning the iPad
  let rub=false;const tools=()=>{for(const S of [qS,wS])S.erasing=rub;root.classList.toggle('rub',rub);const set=(b,on)=>{b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))};
    root.querySelectorAll('.mx-pad-c').forEach(b=>{const k=b.dataset.ink,n=INKS[k]+' pen';set(b,!rub&&k===inkNow);b.style.setProperty('--c',shade(k,false));b.setAttribute('aria-label',n);b.title=n});
    set(root.querySelector('[data-pad="erase"]'),rub);set(root.querySelector('[data-pad="wide"]'),wide);const f=root.querySelector('[data-pad="finger"]');f.hidden=!penNow;set(f,finger);root.classList.toggle('pen',!finger)};tools();
  const setRub=v=>{rub=v;tools()};
  // Safari doesn't give websites the Pencil's double tap: a two-finger tap on the page switches pen and eraser instead
  {let t0=0,p0=null;root.addEventListener('touchstart',e=>{t0=0;const palm=performance.now()-penAt<700||qS.busy()||wS.busy(); // a hand resting while the pen writes is not a tap
      if(e.touches.length===2&&!palm&&e.target.closest('.mx-pad-cv')&&[...e.touches].every(t=>t.touchType!=='stylus'&&!(t.radiusX>PALM/2||t.radiusY>PALM/2))){t0=performance.now();p0=[...e.touches].map(t=>[t.clientX,t.clientY])}},{passive:true});
    root.addEventListener('touchmove',e=>{if(t0&&[...e.touches].some((t,i)=>p0[i]&&Math.hypot(t.clientX-p0[i][0],t.clientY-p0[i][1])>10))t0=0},{passive:true});
    root.addEventListener('touchend',e=>{if(t0&&!e.touches.length){if(performance.now()-t0<350)setRub(!rub);t0=0}},{passive:true})}
  const look=new MutationObserver(()=>{qS.redraw()});look.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  root.addEventListener('click',e=>{const b=e.target.closest('[data-pad]');if(!b)return;const a=b.dataset.pad;if(a==='text'){const qa=root.querySelector('.mx-pad-q'),on=qa.classList.toggle('big');b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.textContent=on?'Back to writing':'Show text';qa.scrollTop=0;window.dispatchEvent(new Event('resize'));return}
    if(a==='ink'){inkNow=b.dataset.ink;rub=false;tools()}else if(a==='erase'){setRub(!rub)}else if(a==='wide'){wide=!wide;tools()}else if(a==='finger'){finger=!finger;put(PEN,finger?'on':'off');tools()}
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
  // leaving for another app or closing the tab: what was just written is saved at once. The page behind is out of reach while the pad is open
  const gone=()=>{if(document.visibilityState==='hidden')keep()};document.addEventListener('visibilitychange',gone);addEventListener('pagehide',keep);
  const back=[...document.body.children].filter(e=>e!==root&&!e.inert&&e.id!=='toast'&&!/^(SCRIPT|STYLE|LINK)$/.test(e.tagName));back.forEach(e=>e.inert=true);
  ui={root,q,hand:tools,flush:keep,
    off:()=>{back.forEach(e=>e.inert=false);document.removeEventListener('visibilitychange',gone);removeEventListener('pagehide',keep);look.disconnect();if(ro)ro.disconnect();removeEventListener('keydown',onKey,true);removeEventListener('resize',onResize);if(was&&was.focus)try{was.focus({preventScroll:true})}catch(_){}}};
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
