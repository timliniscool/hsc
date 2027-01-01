/* RecallHSC · Maths add-on: the try-it pad. "Try" on a question opens a full-screen sheet to work it out by hand: the
   question pinned at the top (it can be written on too, like the essay prompt) and below it a page that grows as you
   write. Pen and eraser, undo, clear; Esc or Done closes. The ink is kept on this device per question
   (localStorage essayRecall2.mathsInk.<id>), never synced or read.
   The pen works like the answer sheet's (js/handwriting/handwriting.js): pressure sets the width, coalesced events
   keep fast strokes smooth (Apple Pencil), and once a pen is seen a finger scrolls instead of drawing (palm rejection;
   a very large contact never draws; a button lets the finger draw again). Two fingers scroll; a two-finger tap switches pen and eraser.
   A question in parts shows one part at a time under its opening text: swipe the question left or right, or tap (a), (b). The bar under the
   question is dragged to give it more or less of the screen; the text keeps its size and scrolls. Separate pages gives each part a page of its own,
   and Clear then clears only that part. On a wide screen (an iPad on its side) a
   question that needs the room goes beside the page instead of above it, and its solution can be opened under it. Only the canvas is drawn on; the sheet itself moves with transform/opacity. */
(function(){
'use strict';
const KEY='essayRecall2.mathsInk.',GROW=900,PALM=76,HAND=650,PEN='essayRecall2.padPen',SPLIT='essayRecall2.padSplit',OWN='essayRecall2.padOwn',SIDE='essayRecall2.padSide',calm=()=>document.documentElement.classList.contains('reduce')||matchMedia('(prefers-reduced-motion:reduce)').matches; // a contact wider than PALM is a hand, not a fingertip; HAND: ms after the pen lifts in which a touch is still the hand resting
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
const bare=s=>{const o={z:s.z||(s.z=pack(s.pts))};if(s.p!=null)o.p=s.p;if(s.on)o.on=s.on;if(INKS[s.c]&&s.c!=='ink')o.c=s.c;if(s.w)o.w=1;return o},
  back_=s=>{const o={pts:Array.isArray(s.pts)?s.pts:unpack(s.z)};if(s.z)o.z=s.z;if(Number.isInteger(s.p))o.p=s.p;if(s.on>0&&Number.isInteger(s.on))o.on=s.on;if(INKS[s.c]&&s.c!=='ink')o.c=s.c;if(s.w)o.w=1;return o};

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
  const cx=cv.getContext('2d');let dpr=1,cur=null,rolled=-1e4,held=false,oy=0,W=0,H=0,full=0;const S={strokes,cv,erasing:false,ox:0,slide:0,shows:()=>true,busy:()=>!!cur};
  // smooth: the line bends at each point, starting at most 4 px before it, so writing flows and a corner (z, L, =) stays a corner
  const cut=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),t=l?Math.min(.5,4/l):0;return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]},wide_=(s,pr)=>(1.1+pr*2.6)*(s.w?1.9:1);
  function seg(s,last){const p=s.pts,n=p.length;if(!n)return;cx.lineCap=cx.lineJoin='round';cx.strokeStyle=cx.fillStyle=shade(s.c,!paper&&dark());
    if(n===1){cx.beginPath();cx.arc(p[0][0],p[0][1],last?wide_(s,Math.max(.4,p[0][2]))*.7:wide_(s,p[0][2])*.5,0,7);cx.fill();return} // a dot (i, j, a full stop) is a little fuller than a line
    for(let i=Math.max(1,s.drawn||1);i<n;i++){const a=p[i-1],b=p[i],z=i>1?cut(a,p[i-2]):a,m=i>1?cut(a,b):a,e=cut(b,a);cx.lineWidth=wide_(s,(a[2]+b[2])/2);cx.beginPath();cx.moveTo(z[0],z[1]);cx.quadraticCurveTo(a[0],a[1],m[0],m[1]);cx.lineTo(e[0],e[1]);cx.stroke()}
    s.drawn=n;if(last){const e=cut(p[n-1],p[n-2]);cx.lineWidth=wide_(s,(p[n-1][2]+p[n-2][2])/2);cx.beginPath();cx.moveTo(e[0],e[1]);cx.lineTo(p[n-1][0],p[n-1][1]);cx.stroke()}}
  const span=s=>{if(!s.span||s===(cur&&cur.s)){let a=1e9,b=-1e9;for(const p of s.pts){if(p[1]<a)a=p[1];if(p[1]>b)b=p[1]}s.span=[a-6,b+6]}return s.span};
  S.redraw=(from,to)=>{const part=from!=null,y0=part?Math.max(0,Math.floor((from-oy)*dpr)):0,y1=part?Math.min(cv.height,Math.ceil((to-oy)*dpr)):cv.height;if(!part)band=null;if(y1<=y0)return;
    cx.save();cx.setTransform(1,0,0,1,0,0);if(part){cx.beginPath();cx.rect(0,y0,cv.width,y1-y0);cx.clip()}cx.clearRect(0,y0,cv.width,y1-y0);cx.setTransform(dpr,0,0,dpr,S.ox*dpr,-oy*dpr);const lo=oy+y0/dpr,hi=oy+y1/dpr;
    for(const s of S.strokes){const[a,b]=span(s);if(b<lo||a>hi||!S.shows(s))continue;s.drawn=0;const x=s.p?S.slide:0;if(x)cx.translate(x,0);seg(s,!cur||s!==cur.s);if(x)cx.translate(-x,0)}cx.restore();cx.setTransform(dpr,0,0,dpr,S.ox*dpr,-oy*dpr)};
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
  function eraseAt(p){const f=cur.at||p;cur.at=p;const lo=Math.min(f[1],p[1])-12,hi=Math.max(f[1],p[1])+12,hit=S.strokes.filter(s=>{if(!S.shows(s))return false;const[a,b]=span(s);return b>=lo&&a<=hi&&s.pts.some((q,i)=>{const o=i?s.pts[i-1]:q;return near(p,o,q)||near(q,f,p)||i&&cross(f,p,o,q)})});
    if(hit.length){S.strokes=S.strokes.filter(s=>!hit.includes(s));cur.hit.push(...hit);for(const s of hit)soon(...span(s))}}
  const drop=()=>{free();if(cur&&!cur.erase){S.strokes=S.strokes.filter(s=>s!==cur.s);S.redraw()}else if(cur&&cur.hit.length)onChange({erase:cur.hit,surface:S});cur=null};S.drop=drop;
  cv.addEventListener('pointerdown',e=>{
    if(e.pointerType==='pen'){penAt=performance.now();if(fly){cancelAnimationFrame(fly);fly=0}if(cur&&cur.touch)drop(); // the palm landed first: its mark goes
      if(!penNow){penNow=true;finger=false;put(PEN,'off');if(ui)ui.hand()}
      if(performance.now()-rolled<250){scr.style.overflow='hidden';held=true}} // the page was still gliding: it stops under the pen
    if(cur||!draws(e))return;e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}
    const r=cv.getBoundingClientRect(),touch=e.pointerType==='touch';
    if(S.erasing||e.button===5||(e.buttons&32)){cur={erase:true,hit:[],pid:e.pointerId,touch};eraseAt(at(e,r));return}
    const s={pts:[at(e,r)]};if(inkNow!=='ink')s.c=inkNow;if(wide)s.w=1;if(S.onStart)S.onStart(s);cur={s,pid:e.pointerId,touch};S.strokes.push(s);seg(s)});
  cv.addEventListener('pointermove',e=>{if(e.pointerType==='pen'&&(e.buttons||e.pressure>0))penAt=performance.now();if(!cur||e.pointerId!==cur.pid)return;e.preventDefault();
    if(e.pointerType==='pen'&&!(e.buttons&1)&&!(e.buttons&32)&&!(e.pressure>0)){end();return} // Apple Pencil hover: not a stroke
    if(cur.touch&&((+e.width||0)>PALM||(+e.height||0)>PALM)){drop();return} // the contact spread out: a palm landing, not a finger writing
    const r=cv.getBoundingClientRect();if(cur.erase){for(const ev of all(e))eraseAt(at(ev,r));return}
    const p=cur.s.pts;for(const ev of all(e)){const q=at(ev,r),l=p[p.length-1];if(Math.hypot(q[0]-l[0],q[1]-l[1])<.4){if(p.length===1&&q[2]>l[2])l[2]=q[2];continue}q[2]=+(l[2]+(q[2]-l[2])*.45).toFixed(2);p.push(q)}seg(cur.s)});
  const free=()=>{if(held){held=false;scr.style.overflow=''}};
  function end(){free();if(!cur)return;const c=cur;cur=null;penAt=c.touch?penAt:performance.now();if(c.erase){if(c.hit.length)onChange({erase:c.hit,surface:S});return}
    seg(c.s,true);c.s.pts=thin(c.s.pts);c.s.span=null;onChange({add:c.s,surface:S});if(S.onEnd)S.onEnd(Math.max(...c.s.pts.map(p=>p[1])));if(place())S.redraw()}
  const up=e=>{if(cur&&e.pointerId===cur.pid)end()};cv.addEventListener('pointerup',up);cv.addEventListener('lostpointercapture',up);
  cv.addEventListener('pointercancel',e=>{if(cur&&e.pointerId===cur.pid)cur.touch?drop():end()}); // the system took over: what the pen wrote stays
  // iPadOS decides on scrolling, selecting and the magnifier from touch events: a pen's never get that far, nor a palm's while the pen is down.
  // A touch just after the pen lifts, or a broad one while it is in use, may be the hand resting: the page waits until it has plainly moved up
  // or down, then follows it, so a real scroll is never lost
  let two=null,from2=null,maybe=null,fly=0;const ty=e=>[(e.touches[0].clientX+e.touches[1].clientX)/2,(e.touches[0].clientY+e.touches[1].clientY)/2],
    glide=v=>{let t=performance.now();const go=n=>{const d=Math.min(40,n-t);t=n;scr.scrollTop-=v*d;v*=Math.pow(.95,d/16);fly=Math.abs(v)>.04?requestAnimationFrame(go):0};fly=requestAnimationFrame(go)},
    stop=e=>{const pen=[...e.changedTouches].some(t=>t.touchType==='stylus'),now=performance.now(),t=e.touches[0],start=e.type==='touchstart';if(start&&fly){cancelAnimationFrame(fly);fly=0}
    if(e.touches.length===2&&!pen&&(!cur||cur.touch)&&finger){if(start){drop();two=from2=ty(e)}else if(two!=null){const y=ty(e);scr.scrollTop-=y[1]-two[1];scr.scrollLeft-=y[0]-two[0];two=y}}
    if(start){const broad=[...e.touches].some(t=>t.touchType!=='stylus'&&(t.radiusX>PALM/2||t.radiusY>PALM/2)),ago=now-penAt;maybe=!pen&&!cur&&!finger&&(ago<HAND||broad&&ago<3000)?{x:t.clientX,y:t.clientY,at:now,v:0,far:broad?56:18,go:false,one:e.touches.length===1}:null}
    else if(maybe&&(cur||pen))maybe=null;
    else if(maybe&&maybe.one&&e.touches.length===1){const y=t.clientY-maybe.y;if(!maybe.go&&Math.abs(y)>maybe.far&&Math.abs(y)>1.5*Math.abs(t.clientX-maybe.x))maybe.go=true;
      if(maybe.go){scr.scrollTop-=y;maybe.v=maybe.v*.6+y/Math.max(1,now-maybe.at)*.4;maybe.y=t.clientY}else if(now-maybe.at>1200)maybe.one=false;if(maybe.go)maybe.at=now}
    if((pen||cur||finger||maybe)&&e.cancelable)e.preventDefault()};
  cv.addEventListener('touchstart',stop,{passive:false});cv.addEventListener('touchmove',stop,{passive:false});
  const lift=e=>{if(maybe&&!e.touches.length){if(maybe.go&&e.type==='touchend'&&performance.now()-maybe.at<80&&Math.abs(maybe.v)>.15)glide(maybe.v);maybe=null}
    if(e.touches.length<2){if(two&&from2&&S.onSwipe){const x=two[0]-from2[0];if(Math.abs(x)>50&&Math.abs(x)>1.5*Math.abs(two[1]-from2[1]))S.onSwipe(x<0?1:-1)}two=from2=null}};
  cv.addEventListener('touchend',lift);cv.addEventListener('touchcancel',lift);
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
    <span class="mx-pad-sep"></span><button type="button" class="mx-pad-b" data-pad="undo" aria-label="Undo" title="Undo" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5 4.5 9l4 4M4.5 9H14a5.2 5.2 0 0 1 0 10.4H9.5"/></svg></button><button type="button" class="mx-pad-b" data-pad="redo" aria-label="Redo" title="Redo" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15.5 5 4 4-4 4M19.5 9H10a5.2 5.2 0 0 0 0 10.4h4.5"/></svg></button><button type="button" class="mx-pad-b" data-pad="clear">Clear</button>
    <span class="mx-pad-sep mx-pad-gap" style="flex:1"></span><button type="button" class="mx-pad-b" data-pad="finger" aria-label="Draw with finger" title="On: a finger draws. Off: a finger scrolls" hidden>Finger</button>${opt.text?'<button type="button" class="mx-pad-b" data-pad="text" aria-pressed="false">Show text</button>':''}${opt.sol?'<button type="button" class="mx-pad-b" data-pad="sol" aria-pressed="false">Solution</button>':''}${opt.next?'<button type="button" class="mx-pad-b" data-pad="next">Next</button>':''}<button type="button" class="mx-pad-b mx-pad-done" data-pad="close">Done</button></div>
    <div class="mx-pad-q"><div class="mx-body mx-pad-qb">${html}</div><canvas class="mx-pad-cv" aria-hidden="true"></canvas></div>
    <div class="mx-pad-div"><span class="mx-pad-ps" role="group" aria-label="Parts" hidden></span><button type="button" class="mx-pad-grip" role="separator" aria-orientation="horizontal" aria-label="Question height"></button></div>
    <div class="mx-pad-page"><div class="mx-pad-sheet"><canvas class="mx-pad-cv" aria-hidden="true"></canvas></div></div>`;
  document.body.appendChild(root);document.body.classList.add('mx-padding','mx-inking');try{getSelection().removeAllRanges()}catch(_){}
  for(const t of ['selectstart','contextmenu','dragstart'])root.addEventListener(t,e=>e.preventDefault());
  const [qcv,wcv]=root.querySelectorAll('canvas'),sheet=root.querySelector('.mx-pad-sheet'),page=root.querySelector('.mx-pad-page');
  const hist=[],fut=[],undoB=root.querySelector('[data-pad="undo"]'),redoB=root.querySelector('[data-pad="redo"]'),btns=()=>{undoB.disabled=!hist.length;redoB.disabled=!fut.length};let saveT=0;
  let full=false;const keep=()=>{clearTimeout(saveT);const d={q:qS.strokes.map(bare),w:wS.strokes.map(bare),h:sheet.offsetHeight,wd};if(!own&&bands)d.of=bands;if(qw&&d.q.length)d.qw=qw;const ok=put(KEY+q.id,d.q.length||d.w.length?JSON.stringify(d):null);
    if(!ok&&!full){full=true;if(self.toast)toast('This device’s storage for the site is full, so new writing here won’t be kept. Clear some older working')}else if(ok)full=false};
  let own=false,bands=null;
  const save=()=>{clearTimeout(saveT);saveT=setTimeout(function go(){qS.busy()||wS.busy()?saveT=setTimeout(go,400):keep()},900)}; // never in the middle of a line
  const changed=a=>{hist.push(a);if(hist.length>200)hist.shift();fut.length=0;btns();save()};
  const pane=root.querySelector('.mx-pad-q');let solB=null;const qb=root.querySelector('.mx-pad-qb');
  const qS=Surface(qcv,pane,()=>[Math.max(pane.clientWidth,qb.offsetLeft+qb.offsetWidth+18),Math.max(qb.offsetHeight+28+(solB?solB.offsetHeight+18:0),pane.clientHeight)],clean(saved.q),changed),wS=Surface(wcv,page,()=>[sheet.offsetWidth,sheet.offsetHeight],clean(saved.w),changed,true);
  // the page grows downward as you write near its end
  // a long question takes the window's width; one already written on keeps the width it was written at
  let wd=qS.strokes.length&&!saved.wd?0:opt.wide?opt.wide(qb,pane,qS.strokes.length?saved.wd:0):0;
  // once the question has been written on, its text keeps the width and place it had, so the ink stays on its words however the screen is turned
  let qw=qS.strokes.length&&Array.isArray(saved.qw)?saved.qw:null;const hold=()=>{if(qw){qb.style.boxSizing='border-box';qb.style.maxWidth='none';qb.style.width=qw[1]+'px';qS.ox=qb.offsetLeft-qw[0]}};
  /* parts: one at a time. Ink written on the opening text shows with every part (p 0), the rest with its own (p 1, 2 …). A question written on
     before parts came apart has ink without a part: it stays whole, so that ink stays on its words */
  const lists=[...qb.querySelectorAll('ol.mq-parts,ol.mq-sub')].filter(o=>!o.parentElement.closest('li')),ol=lists.length===1&&lists[0].children.length>1&&!qS.strokes.some(s=>s.p==null)?lists[0]:null,
    items=ol?[...ol.children]:[],ps=root.querySelector('.mx-pad-ps');let part=0,sw=null;
  const topOf=()=>ol.getBoundingClientRect().top-pane.getBoundingClientRect().top+pane.scrollTop,
    slide=x=>{qS.slide=x;pane.classList.toggle('sliding',!!x);ol.style.transform=x?'translateX('+x+'px)':'';qS.redraw()},
    settle=(x,then)=>{if(sw)cancelAnimationFrame(sw);if(calm()||!x){sw=null;slide(0);return}const t0=performance.now();const go=n=>{const k=Math.min(1,(n-t0)/190),z=Math.round(x*Math.pow(1-k,3));slide(z);sw=k<1?requestAnimationFrame(go):null};slide(x);sw=requestAnimationFrame(go)},
    turn=(k,dir)=>{if(!ol||k<1||k>items.length||part&&own&&wS.busy())return false;hush();const was=part;if(was&&own)tops[was]=page.scrollTop;part=k;items.forEach((li,i)=>li.hidden=i!==k-1);ol.style.counterReset=(ol.classList.contains('mq-sub')?'pr ':'pa ')+(k-1);
      ps.querySelectorAll('button').forEach((b,i)=>{const on=i===k-1;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});const b=ps.children[k-1],l=b.offsetLeft-ps.offsetLeft;if(l<ps.scrollLeft||l+b.offsetWidth>ps.scrollLeft+ps.clientWidth)ps.scrollLeft=l-40;
      if(was&&own&&was!==k)leaf();
      if(was){const t=topOf()-10;if(pane.scrollTop>t||t>pane.scrollTop+pane.clientHeight*.6)pane.scrollTop=t;qS.fit();settle((dir||Math.sign(k-was))*Math.min(220,pane.clientWidth*.35))}return true};
  /* separate pages: what is written on the page carries its part too (p), and only the part on screen is shown. Put back on one page, the
     parts go under one another, (a) first; bands says where each begins, so that separating them again gives every part its own back */
  let warn=null;const hush=()=>{if(warn){warn.remove();warn=null}}; // the banner at the top (below): gone as soon as anything else is done
  const tops={},low=s=>{let y=0;for(const p of s.pts)if(p[1]>y)y=p[1];return y},high=s=>{let y=1e9;for(const p of s.pts)if(p[1]<y)y=p[1];return y},
    moved=(s,dy,p)=>{const o=back_(bare(s));if(dy){o.pts=o.pts.map(q=>[q[0],q[1]+dy,q[2]]);delete o.z}delete o.p;delete o.on;if(p)o.p=p;else if(s.on||s.p)o.on=s.on||s.p;return o},
    height=()=>{let y=0;for(const s of wS.strokes)if(wS.shows(s))y=Math.max(y,low(s));return Math.max(page.clientHeight+GROW/2,y?y+GROW/2+300:0)},
    leaf=()=>{sheet.style.height=height()+'px';across();wS.fit();page.scrollTop=own?tops[part]||0:bands&&bands[part]||0;wS.fit()},
    apart=()=>{const at=bands&&Object.entries(bands).map(([k,y])=>[Math.min(+k,items.length),y]).sort((a,b)=>a[1]-b[1]);
      // never apart before: each line goes to the part that was on screen as it was written, near the top of its page
      const tp={};for(const s of wS.strokes){const k=Math.min(s.on||part,items.length);if(k>1)tp[k]=Math.min(tp[k]??1e9,Math.max(0,Math.floor((high(s)-30)/52)*52))}
      wS.strokes=wS.strokes.map(s=>{let k=Math.min(s.on||part,items.length),y0=tp[k]||0;if(at){[k,y0]=at[0];const m=(low(s)+high(s))/2;for(const[p,y]of at)if(m>=y)[k,y0]=[p,y]}return moved(s,-y0,k)});bands=null},
    together=()=>{const by={};for(const s of wS.strokes)(by[s.p||1]=by[s.p||1]||[]).push(s);let y=0;bands={};const out=[];
      for(const k of Object.keys(by).map(Number).sort((a,b)=>a-b)){let end=0;bands[k]=y;for(const s of by[k]){out.push(moved(s,y));end=Math.max(end,low(s))}y=Math.ceil((y+end+40)/52)*52}wS.strokes=out;if(!out.length)bands=null};
  if(ol){const name=ol.classList.contains('mq-sub')?i=>['i','ii','iii','iv','v','vi','vii','viii','ix','x','xi','xii'][i]||i+1:i=>String.fromCharCode(97+i);
    ps.hidden=false;ps.innerHTML=items.map((_,i)=>`<button type="button" class="mx-pad-p" data-part="${i+1}" aria-label="Part ${name(i)}">(${name(i)})</button>`).join('');ps.onclick=e=>{const b=e.target.closest('button');if(b&&+b.dataset.part!==part)turn(+b.dataset.part)};
    root.classList.add('parts');qS.shows=s=>!s.p||s.p===part;qS.onSwipe=d=>turn(part+d);turn(1);
    wS.shows=s=>!own||s.p===part;wS.onStart=s=>{if(!s)return;if(own)s.p=part;else s.on=part};bands=!wS.strokes.some(s=>s.p)&&saved.of&&typeof saved.of==='object'&&Object.keys(saved.of).length?saved.of:null;
    // a finger's swipe on the question, when the finger isn't the pen (with Finger on, two fingers do it)
    let g=null;const over=e=>(+e.width||0)>PALM||(+e.height||0)>PALM;
    qcv.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||finger||qS.busy()||wS.busy()||over(e)||!e.isPrimary){g=null;return}g={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),on:false,wide:pane.scrollWidth>pane.clientWidth+2}});
    qcv.addEventListener('pointermove',e=>{if(!g||e.pointerId!==g.id)return;const x=e.clientX-g.x,y=e.clientY-g.y;if(qS.busy()||wS.busy()){if(g.on)slide(0);g=null;return}
      if(!g.on){if(Math.abs(y)>14&&Math.abs(y)>Math.abs(x)){g=null;return}if(Math.abs(x)<12||Math.abs(x)<1.3*Math.abs(y)||g.wide)return;g.on=true;if(sw){cancelAnimationFrame(sw);sw=null}try{qcv.setPointerCapture(e.pointerId)}catch(_){}}
      const end=x<0?part===items.length:part===1;if(!calm())slide(Math.round(end?x*.25:x))});
    const done=e=>{if(!g||e.pointerId!==g.id)return;const x=e.clientX-g.x,f=Math.abs(x)/Math.max(1,performance.now()-g.t),on=g.on;g=null;if(!on)return;const d=x<0?1:-1;if(e.type==='pointerup'&&(Math.abs(x)>Math.min(110,pane.clientWidth*.2)||f>.45&&Math.abs(x)>28)&&turn(part+d,d))return;settle(qS.slide)};
    qcv.addEventListener('pointerup',done);qcv.addEventListener('pointercancel',done)}
  // Settings says whether each part has its own page; working kept the other way is put that way as it opens, nothing lost (also when the question's parts have changed since)
  {const want=!!ol&&get(OWN)==='on';if(wS.strokes.some(s=>s.p)&&(!want||wS.strokes.some(s=>!s.p||s.p>items.length)))together();if(want){if(wS.strokes.some(s=>!s.p))apart();bands=null;own=true}}
  // the bar between the question and the page: dragged like a split screen. It sets the most the question may take (kept for the next one); the text keeps its size
  const grip=root.querySelector('.mx-pad-grip'),bar=root.querySelector('.mx-pad-div'),room=()=>pane.offsetHeight+page.offsetHeight,most=()=>room()-Math.min(140,room()*.3),
    small=()=>{if(!pane.classList.contains('big'))return;const h=pane.offsetHeight,b=root.querySelector('[data-pad="text"]');pane.classList.remove('big');if(b){b.classList.remove('on');b.setAttribute('aria-pressed',false);b.textContent='Show text'}split(h)},
    split=h=>{h=Math.round(Math.max(56,Math.min(most(),h)));pane.style.setProperty('--ph',h+'px');grip.setAttribute('aria-valuenow',Math.round(h/room()*100));return h};
  {const v=+get(SPLIT);if(v>0&&v<1)split(v*room());let d=null;const keepIt=h=>{put(SPLIT,(h/room()).toFixed(3));fitAll()};
    bar.addEventListener('pointerdown',e=>{if(e.button||e.target.closest('.mx-pad-p'))return;e.preventDefault();if(!side)small();d={id:e.pointerId,y:e.clientY,h:pane.offsetHeight,x:e.clientX,w:pane.offsetWidth,to:0};try{bar.setPointerCapture(e.pointerId)}catch(_){}bar.classList.add('on')});
    bar.addEventListener('pointermove',e=>{if(d&&side&&e.pointerId===d.id){if(Math.abs(e.clientX-d.x)>(d.to?-1:3))d.to=across_(d.w+e.clientX-d.x);return}if(d&&e.pointerId===d.id&&Math.abs(e.clientY-d.y)>(d.to?-1:3))d.to=split(d.h+e.clientY-d.y)});
    const end=e=>{if(!d||e.pointerId!==d.id)return;const h=d.to;d=null;bar.classList.remove('on');if(h)side?keepW(h):keepIt(h)};bar.addEventListener('pointerup',end);bar.addEventListener('pointercancel',end);
    bar.addEventListener('touchstart',e=>{if(!e.target.closest('.mx-pad-p')&&e.cancelable)e.preventDefault()},{passive:false});
    grip.addEventListener('keydown',e=>{if(side){const k=e.key==='ArrowLeft'?-40:e.key==='ArrowRight'?40:0;if(k){e.preventDefault();keepW(across_(pane.offsetWidth+k))}return}const k=e.key==='ArrowUp'?-40:e.key==='ArrowDown'?40:0;if(k){e.preventDefault();small();keepIt(split(pane.offsetHeight+k))}})}
  /* beside: the question on the left and the page on the right, when the screen is wide and the question (with all its parts) would take more
     than a quarter of the height, or its solution is open; or always, or never, as Settings says (hscqb.padq). Writing already there decides how much room the page and the question need */
  const where=get('hscqb.padq');let side=false,tall=false,seen='',solOn=false;
  const inkX=()=>{let x=0;for(const s of wS.strokes)for(const p of s.pts)if(p[0]>x)x=p[0];return x},
    across_=w=>{w=Math.round(Math.max(280,Math.min(root.clientWidth*.68,w)));root.style.setProperty('--pw',w+'px');grip.setAttribute('aria-valuenow',Math.round(w/root.clientWidth*100));return w},
    keepW=w=>{put(SIDE,(w/root.clientWidth).toFixed(3));fitAll()},
    beside=()=>{const W=root.clientWidth,H=root.clientHeight;if(W<940||W<H*1.1)return 0;const x=inkX(),most=W-28-(x?Math.max(x+24,420):420),v=+get(SIDE),w=Math.min((v>0&&v<1?v:.42)*W,most),need=qw&&qS.strokes.length?qw[1]+36:0;return Math.max(w,need)>most||most<300?0:Math.max(w,need,300)},
    lay=()=>{const at=root.clientWidth+'x'+root.clientHeight,turned=at!==seen;if(!turned&&(hist.length||tall))return;if(turned)tall=false;seen=at;if(where==='top'){set(false);return}
      if(!solOn&&!side||turned){const was=side;if(was)set(false);items.forEach(li=>li.hidden=false);const h=qb.offsetHeight;items.forEach((li,i)=>li.hidden=i!==part-1);tall=where==='side'||solOn||h>.26*(root.clientHeight-root.querySelector('.mx-pad-bar').offsetHeight)}else tall=true;set(tall)},
    set=on=>{const w=on?beside():0;on=!!w;if(on)across_(w);if(on===side)return;side=on;root.classList.toggle('beside',on);grip.setAttribute('aria-orientation',on?'vertical':'horizontal');grip.setAttribute('aria-label',on?'Question width':'Question height');
      // the parts go in the bar at the top, where there is room for them
      if(on)root.querySelector('.mx-pad-gap').before(ps);else{bar.prepend(ps);const v=+get(SPLIT);if(v>0&&v<1)split(v*room())}};
  qS.onStart=s=>{if(ol&&s)s.p=s.pts[0][1]<topOf()-4?0:part;if(!qw||!qS.strokes.filter(x=>x!==s).length){qw=[qb.offsetLeft,qb.offsetWidth];hold();qS.ox=0}};
  const minH=()=>own||bands?height():Math.max(page.clientHeight+GROW/2,+saved.h||0);
  sheet.style.height=minH()+'px';
  wS.onEnd=y=>{if(y>sheet.offsetHeight-300){sheet.style.height=(sheet.offsetHeight+GROW)+'px';wS.fit()}};
  // written on a wider screen: the page scrolls sideways to the rest
  const across=()=>{let x=0;for(const s of wS.strokes)if(wS.shows(s))for(const p of s.pts)if(p[0]>x)x=p[0];const w=x+24>page.clientWidth;sheet.style.width=w?Math.ceil(x+24)+'px':'';root.classList.toggle('across',w)};
  const fitAll=()=>{if(qS.busy()||wS.busy())return;lay();hold();across();qS.fit();wS.fit();if(ol&&!qS.slide)pane.classList.toggle('wide',pane.scrollWidth>pane.clientWidth+2)};
  requestAnimationFrame(fitAll);const ro=self.ResizeObserver&&new ResizeObserver(()=>requestAnimationFrame(()=>{if(ui&&ui.root===root)fitAll()}));if(ro){ro.observe(qb);ro.observe(pane)} // pictures arriving, turning the iPad
  let rub=false;const tools=()=>{for(const S of [qS,wS])S.erasing=rub;root.classList.toggle('rub',rub);const set=(b,on)=>{b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))};
    root.querySelectorAll('.mx-pad-c').forEach(b=>{const k=b.dataset.ink,n=INKS[k]+' pen';set(b,!rub&&k===inkNow);b.style.setProperty('--c',shade(k,false));b.setAttribute('aria-label',n);b.title=n});
    set(root.querySelector('[data-pad="erase"]'),rub);set(root.querySelector('[data-pad="wide"]'),wide);const f=root.querySelector('[data-pad="finger"]');f.hidden=!penNow;set(f,finger);root.classList.toggle('pen',!finger)};tools();
  const setRub=v=>{rub=v;tools()};
  // Safari doesn't give websites the Pencil's double tap: a two-finger tap on the page switches pen and eraser instead
  {let t0=0,p0=null;root.addEventListener('touchstart',e=>{t0=0;const palm=performance.now()-penAt<700||qS.busy()||wS.busy(); // a hand resting while the pen writes is not a tap
      if(e.touches.length===2&&!palm&&e.target.closest('.mx-pad-cv')&&[...e.touches].every(t=>t.touchType!=='stylus'&&!(t.radiusX>PALM/2||t.radiusY>PALM/2))){t0=performance.now();p0=[...e.touches].map(t=>[t.clientX,t.clientY])}},{passive:true});
    root.addEventListener('touchmove',e=>{if(t0&&[...e.touches].some((t,i)=>p0[i]&&Math.hypot(t.clientX-p0[i][0],t.clientY-p0[i][1])>10))t0=0},{passive:true});
    root.addEventListener('touchend',e=>{if(t0&&!e.touches.length){if(performance.now()-t0<350)setRub(!rub);t0=0}},{passive:true})}
  /* Done with a part not written for: a banner says so, once (someone may not have seen there are more parts). Done again, or its button, leaves.
     A part counts as written for if something was written while it was on screen (s.on on one page); ink kept from before that was noted says nothing */
  const answered=()=>{const a=new Set();for(const s of qS.strokes)if(s.p)a.add(s.p);for(const s of wS.strokes){if(!s.p&&!s.on)return null;a.add(s.p||s.on)}return a};
  const banner=h=>{hush();warn=document.createElement('div');warn.className='mx-pad-warn';warn.setAttribute('role','alert');warn.innerHTML=h;warn.style.top=root.querySelector('.mx-pad-bar').offsetHeight+10+'px';root.append(warn)},ask=()=>{
    const again=warn&&warn.dataset.to;hush();const a=ol&&!again&&(qS.strokes.length||wS.strokes.length)?answered():null,left=a?items.map((_,i)=>i+1).filter(k=>!a.has(k)):[];if(!left.length){close();return}
    const nm=k=>ps.children[k-1].textContent;banner('<p>You haven’t finished '+(left.length>1?left.length+' subparts':'a subpart')+': '+left.map(nm).join(', ')+'</p><div><button type="button" class="mx-pad-b" data-pad="goto">Go to '+nm(left[0])+'</button><button type="button" class="mx-pad-b" data-pad="leave">Leave anyway</button></div>');
    warn.dataset.to=left[0]};
  for(const c of[qcv,wcv])c.addEventListener('pointerdown',hush);
  const see=h=>{const s=h.surface&&(h.add||h.erase&&h.erase[0]),p=s?s.p:h.part;if(p&&p!==part)turn(p)}; // undoing something written on another part shows that part
  const look=new MutationObserver(()=>{qS.redraw()});look.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  root.addEventListener('click',e=>{const b=e.target.closest('[data-pad]');if(!b)return;const a=b.dataset.pad;if(a==='text'){const qa=root.querySelector('.mx-pad-q'),on=qa.classList.toggle('big');b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.textContent=on?'Back to writing':'Show text';qa.scrollTop=0;window.dispatchEvent(new Event('resize'));return}
    if(a==='next'){if(opt.next)opt.next();return}
    if(a==='sol'){solOn=!solOn;b.classList.toggle('on',solOn);b.setAttribute('aria-pressed',solOn);root.classList.toggle('sol',solOn);if(!solOn){solB.remove();solB=null;pane.scrollTop=0;fitAll();return}
      solB=document.createElement('div');solB.className='mx-body mx-pad-sol';pane.append(solB);tall=true;if(where!=='top')set(true);if(ro)ro.observe(solB);opt.sol(solB).catch(()=>{if(solOn)b.click();if(self.toast)toast('Couldn’t load the solution. Check your connection')}).then(()=>{if(solB)requestAnimationFrame(()=>{fitAll();if(solB)pane.scrollTop=Math.max(0,solB.offsetTop-(side?90:12))})});fitAll();return}
    if(!/^(close|leave|goto|keep|clear|wipe)$/.test(a))hush();
    if(a==='ink'){inkNow=b.dataset.ink;rub=false;tools()}else if(a==='erase'){setRub(!rub)}else if(a==='wide'){wide=!wide;tools()}else if(a==='finger'){finger=!finger;put(PEN,finger?'on':'off');tools()}
    else if(a==='close')ask();else if(a==='leave')close();else if(a==='goto'){const k=+warn.dataset.to;hush();turn(k)}
    else if(a==='keep'){hush();root.querySelector('[data-pad=clear]').focus({preventScroll:true})}
    else if(a==='clear'){if([...qS.strokes,...wS.strokes].some(s=>!own||s.p===part)){banner('<p>Clear your working'+(own?' for '+ps.children[part-1].textContent:'')+'?</p><div><button type="button" class="mx-pad-b" data-pad="wipe">Clear</button><button type="button" class="mx-pad-b" data-pad="keep">Cancel</button></div>');warn.querySelector('button').focus({preventScroll:true})}}
    else if(a==='wipe'){hush();const left=s=>own&&s.p!==part,q=qS.strokes.filter(left),w=wS.strokes.filter(left);if(q.length===qS.strokes.length&&w.length===wS.strokes.length)return;changed({clear:[[qS,qS.strokes,q],[wS,wS.strokes,w]],part:own?part:0,bands});if(!own)bands=null;qS.strokes=q;wS.strokes=w;qS.redraw();wS.redraw()}
    else if(a==='undo'){const h=hist.pop();if(!h)return;fut.push(h);see(h);
      if(h.add)h.surface.strokes=h.surface.strokes.filter(s=>s!==h.add);else if(h.erase)h.surface.strokes=h.surface.strokes.concat(h.erase);else{bands=h.bands;for(const[S,st]of h.clear)S.strokes=st}
      qS.redraw();wS.redraw();btns();save()}
    else if(a==='redo'){const h=fut.pop();if(!h)return;hist.push(h);see(h);
      if(h.add)h.surface.strokes=h.surface.strokes.concat([h.add]);else if(h.erase)h.surface.strokes=h.surface.strokes.filter(s=>!h.erase.includes(s));else{if(!own)bands=null;for(const[S,,st]of h.clear)S.strokes=st}
      qS.redraw();wS.redraw();btns();save()}});
  const onKey=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(warn&&!warn.dataset.to)hush();else close()}
    else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();(e.shiftKey?redoB:undoB).click()}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();redoB.click()}
    else if(ol&&e.target!==grip&&/^Arrow(Left|Right)$/.test(e.key)&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)){if(turn(part+(e.key==='ArrowRight'?1:-1)))e.preventDefault()}};
  const onResize=()=>requestAnimationFrame(fitAll);
  addEventListener('keydown',onKey,true);addEventListener('resize',onResize);
  const was=document.activeElement;
  // leaving for another app or closing the tab: what was just written is saved at once. The page behind is out of reach while the pad is open
  const gone=()=>{if(document.visibilityState==='hidden')keep()};document.addEventListener('visibilitychange',gone);addEventListener('pagehide',keep);
  const back=[...document.body.children].filter(e=>e!==root&&!e.inert&&e.id!=='toast'&&!/^(SCRIPT|STYLE|LINK)$/.test(e.tagName));back.forEach(e=>e.inert=true);
  ui={root,q,shut:opt.shut,hand:tools,flush:keep,
    off:()=>{back.forEach(e=>e.inert=false);document.removeEventListener('visibilitychange',gone);removeEventListener('pagehide',keep);look.disconnect();if(ro)ro.disconnect();removeEventListener('keydown',onKey,true);removeEventListener('resize',onResize);if(was&&was.focus)try{was.focus({preventScroll:true})}catch(_){}}};
  root.querySelector('.mx-pad-done').focus({preventScroll:true});
}
function close(){
  if(!ui)return;const u=ui;ui=null;u.flush();u.off();document.body.classList.remove('mx-padding','mx-inking');
  u.root.classList.add('out');setTimeout(()=>u.root.remove(),160);
  if(u.shut)u.shut(u.q.id);
}
const has=id=>!!get(KEY+id);
self.MathsPad={open,close,has,isOpen:()=>!!ui};
})();
