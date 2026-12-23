/* HSC Question Bank · the home page and the subject picker, drawn as orbits.
   Computers: thin tilted orbits round a point that is itself an orbit (a slowly turning rosette, the path of a body whose ellipse
   precesses). Each subject is a word on an orbit of its own; the nearer the pointer, the slower they go. A subject can be pulled to
   another orbit: the lines bend towards it, it swings past and settles; let go over the centre, it opens. In the picker the same words
   are dragged in from the side (they bounce, then carry on round) and out again.
   Less motion: all of it stands still, and a click does everything. Phones and tablets: a list that scrolls under one glass lens, with
   a tick of vibration as each name passes. One colour; nothing runs while the page is hidden.
   Home.show(box, subjects, {open, still}) · Home.pick(box, subjects, chosen Set, {still, change}) · Home.stop() */
(function(){
'use strict';
const TAU=Math.PI*2,K=.56,TILT=-.13,CT=Math.cos(TILT),ST=Math.sin(TILT),RINGS='hscqb.orbits',live=new Set();
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
function orbits(box,subs,o){
  const edit=!!o.edit,still=!!o.still,hm=el('div','ob'+(edit?' ob-edit':'')),cv=el('canvas'),g=cv.getContext('2d');cv.setAttribute('aria-hidden','true');hm.append(cv);
  const L=el('ul','ob-l');hm.append(L);box.replaceChildren(hm);let saved={};try{saved=JSON.parse(localStorage.getItem(RINGS))||{}}catch(_){}
  const N=subs.length+1,S={W:0,H:0,cx:0,cy:0,R0:0,R1:0,t:4,ts:1,last:0,raf:0,grab:null,px:-1e4,py:-1e4,col:{},pulse:[],near:0,spin:0,turn:0,hand:false};
  const B=subs.map((s,i)=>{const li=el('li'),a=el(edit?'button':'a','ob-s',`<i></i><span>${s.name}</span>`);if(edit){a.type='button'}else a.href='./#'+s.id;a.draggable=false;a.dataset.id=s.id;li.append(a);L.append(li);
    return{id:s.id,a,in:!edit||o.set.has(s.id),ring:-1,r:0,vr:0,th:-1.15+i*2.4,w:0,x:0,y:0,vx:0,vy:0,k:10,z:.32,wd:0,flip:false,slot:i}});
  {const free=new Set([...Array(N).keys()]);for(const b of B)if(b.in&&free.has(saved[b.id])){b.ring=saved[b.id];free.delete(b.ring)}for(const b of B)if(b.in&&b.ring<0){b.ring=[...free][0];free.delete(b.ring)}}
  const keep=()=>{try{const m={...saved};for(const b of B)if(b.in)m[b.id]=b.ring;localStorage.setItem(RINGS,JSON.stringify(m))}catch(_){}};
  const R=i=>S.R0+(S.R1-S.R0)*i/Math.max(1,N-1),out=(r,th)=>{const u=Math.cos(th)*r,v=Math.sin(th)*r*K;return[S.cx+u*CT-v*ST,S.cy+u*ST+v*CT]},back=(x,y)=>{const dx=x-S.cx,dy=y-S.cy,u=dx*CT+dy*ST,v=(dy*CT-dx*ST)/K;return[Math.hypot(u,v),Math.atan2(v,u)]};
  const slow=r=>TAU/(78*Math.max(.4,r/S.R0)); // nearer the centre, faster
  const tray=b=>{const l=B.filter(x=>!x.in&&x!==S.grab||x===b),i=l.indexOf(b),n=l.length,top=178,gap=Math.min(62,(S.H-top-26)/Math.max(n-1,1));return[46,Math.max(top+(n-1)/2*gap,S.H/2)+(i-(n-1)/2)*gap]};
  const colors=()=>{const c=getComputedStyle(document.documentElement),v=k=>c.getPropertyValue(k).trim();S.col={line:v('--line-2'),ink:v('--ink'),acc:v('--accent-ink'),bg:v('--bg')}};
  // a word never lies across the point in the middle: it goes to the other side of its dot
  const mid=(b,m)=>b.x<S.cx&&b.x+b.wd+m>S.cx-70&&Math.abs(b.y-S.cy)<62+m;
  const put=b=>{const w=b.wd,fl=b.in&&b!==S.grab?(b.flip?b.x-w<30?false:b.x+w>S.W-60||mid(b,24):b.x+w>S.W-22||mid(b,0)):b.flip;if(fl!==b.flip){b.flip=fl;b.a.classList.toggle('flip',fl)}b.a.style.transform=`translate(${b.x.toFixed(2)}px,${b.y.toFixed(2)}px)`};
  function size(){
    const fresh=!S.W;S.W=hm.clientWidth;S.H=hm.clientHeight;if(!S.W||!S.H)return;const k=Math.min(devicePixelRatio||1,2);cv.width=Math.round(S.W*k);cv.height=Math.round(S.H*k);g.setTransform(k,0,0,k,0,0);
    S.cx=S.W*(edit?.6:.47);S.cy=S.H*.5;const was=S.R1;S.R1=Math.min(S.W*(edit?.33:.4),S.H*.455/K);S.R0=S.R1*.34;
    for(const b of B){b.wd=b.a.offsetWidth;if(fresh){b.r=R(b.ring);b.w=slow(b.r);if(!b.in)[b.x,b.y]=tray(b)}else if(was&&b.in)b.r*=S.R1/was;if(still&&b.in)b.r=R(b.ring);if(b.in)[b.x,b.y]=out(b.r,b.th);else if(still)[b.x,b.y]=tray(b);b.a.classList.toggle('out',!b.in)}
    if(still||fresh)apart(60);B.forEach(put);draw();
  }
  // two words that would sit on each other move apart along their orbits
  function apart(n){while(n-->0){let hit=false;for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i],b=B[j];if(!a.in||!b.in||a===S.grab||b===S.grab)continue;const al=a.flip?a.x-a.wd:a.x,bl=b.flip?b.x-b.wd:b.x,dy=a.y-b.y;if(Math.abs(dy)>38||al>bl+b.wd+14||bl>al+a.wd+14)continue;hit=true;const s=dy>=0?1:-1,q=(38-Math.abs(dy))/38*.012+.0008;for(const[m,d]of[[a,s],[b,-s]]){const up=Math.cos(m.th)*K*CT-Math.sin(m.th)*ST;m.th+=d*(up>=0?1:-1)*q;[m.x,m.y]=out(m.r,m.th)}}if(!hit)return}}
  function draw(){
    const c=S.col,t=S.t;g.clearRect(0,0,S.W,S.H);g.lineWidth=1;g.lineCap='round';const mass=B.filter(b=>b.in||b===S.grab).map(b=>[b.x,b.y,b===S.grab?30:9,b===S.grab?95:58]);if(S.px>-1e3&&!still)mass.push([S.px,S.py,5,80]);
    const ring=(r,style,al,bend)=>{g.beginPath();for(let i=0;i<=150;i++){let[x,y]=out(r,i/150*TAU);if(bend)for(const m of mass){const dx=m[0]-x,dy=m[1]-y,d2=dx*dx+dy*dy,s=m[3]*m[3]*2;if(d2<s*4){const f=m[2]*Math.exp(-d2/s)/(Math.sqrt(d2)+12);x+=dx*f*.55;y+=dy*f*.55}}i?g.lineTo(x,y):g.moveTo(x,y)}g.strokeStyle=style;g.globalAlpha=al;g.stroke()};
    const aim=S.grab&&S.aim;for(let i=0;i<N;i++)ring(R(i),aim===i?c.acc:c.line,aim===i?.95:1,true);
    for(let i=0;i<3;i++){const k=(t*.055+i/3)%1;ring(S.R0*(.42+k*1.9),c.acc,.42*Math.sin(Math.PI*Math.min(1,k*1.1))*(1-k),false)}
    S.pulse=S.pulse.filter(p=>(p.a-=.016*(S.dt||16)/16)>0);for(const p of S.pulse)ring(p.r+(1-p.a)*46,c.acc,p.a*.6,false);
    // the point: one line, an ellipse that never quite closes
    const ro=Math.min(60,S.R0*.36)*(1+S.near*.18),e=.74,n=1200,head=t*.9;let lx,ly;for(let q=0;q<10;q++){g.beginPath();for(let i=0;i<=n/10;i++){const a=head-(q*n/10+i)/n*TAU*13,rr=ro*(1-e*e)/(1+e*Math.cos(a))/(1+e),b=a*14/13+S.turn*.6,x=S.cx+Math.cos(b)*rr*1.72,y=S.cy+Math.sin(b)*rr*1.72;if(!q&&!i){lx=x;ly=y}i?g.lineTo(x,y):g.moveTo(x,y)}g.strokeStyle=c.acc;g.globalAlpha=.9*(1-q/12);g.stroke()}
    g.globalAlpha=1;g.fillStyle=c.acc;g.beginPath();g.arc(lx,ly,3.2,0,TAU);g.fill();
  }
  // the whole system turned by hand: every body goes round by the same angle, and it coasts on after
  const spin=d=>{S.turn+=d;for(const b of B)if(b.in&&b!==S.grab)b.th+=d};
  function step(dt){
    if(!S.hand&&S.spin){spin(S.spin*dt);S.spin*=Math.exp(-dt/1.5);if(Math.abs(S.spin)<.01)S.spin=0}
    let d=1e9;if(S.px>-1e3)for(const b of B)if(b.in){const l=b.flip?b.x-b.wd:b.x,dx=Math.max(l-S.px,0,S.px-l-b.wd),dy=Math.max(0,Math.abs(S.py-b.y)-16);d=Math.min(d,Math.hypot(dx,dy))}
    const want=S.grab?.25:d<26?0:Math.min(1,(d-26)/230),f=hm.querySelector('.ob-s:focus-visible')?0:want;S.ts+=(f-S.ts)*Math.min(1,dt*5);S.near+=((S.grab&&S.drop?1:0)-S.near)*Math.min(1,dt*9);S.t+=dt*(.35+.65*S.ts);
    for(const b of B){if(b===S.grab)continue;
      if(!b.in){const[tx,ty]=tray(b);b.vx+=((tx-b.x)*90-b.vx*13)*dt;b.vy+=((ty-b.y)*90-b.vy*13)*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;continue}
      const to=R(b.ring);b.vr+=((to-b.r)*b.k*b.k-2*b.z*b.k*b.vr)*dt;b.r+=b.vr*dt;const calm=Math.min(1,dt*.9);b.w+=(slow(b.r)-b.w)*calm;if(b.to!=null){let d=b.to-b.th;d-=Math.round(d/TAU)*TAU;b.th+=d*Math.min(1,dt*2.6);if(Math.abs(d)<.04)b.to=null} // one that was clicked in flies round to a place of its own
      const kick=Math.abs(b.w)>slow(b.r)*3;b.th+=b.w*dt*(kick?1:S.ts);[b.x,b.y]=out(b.r,b.th)}
    apart(1);
  }
  function frame(now){S.raf=requestAnimationFrame(frame);let dt=Math.min(.05,(now-(S.last||now))/1000);S.last=now;S.dt=dt*1000;for(let n=Math.ceil(dt/.012);n>0&&dt;n--)step(dt/Math.ceil(dt/.012));B.forEach(put);draw()}
  /* putting a subject on a ring: the nearest one; whoever is there moves to the place it came from, or the nearest that's free */
  const nearest=r=>{let m=0;for(let i=1;i<N;i++)if(Math.abs(R(i)-r)<Math.abs(R(m)-r))m=i;return m};
  function settle(b,ring,bounce){const was=b.in?b.ring:-1,q=B.find(x=>x!==b&&x.in&&x.ring===ring);b.in=true;b.ring=ring;if(q){const used=new Set(B.filter(x=>x.in&&x!==q).map(x=>x.ring));q.ring=was>=0&&!used.has(was)?was:[...Array(N).keys()].filter(i=>!used.has(i)).sort((x,y)=>Math.abs(x-ring)-Math.abs(y-ring))[0];q.k=3.4;q.z=.5}
    b.k=bounce?11:3.6;b.z=bounce?.2:.26;if(self.buzz)self.buzz('tap');S.pulse.push({r:R(ring),a:1});b.a.classList.remove('out');keep()}
  const say=t=>{if(self.announce)announce(t)},state=b=>{if(edit)b.a.setAttribute('aria-pressed',b.in)};
  function toggle(b){if(b.in){b.in=false;b.ring=-1;b.vx=b.vy=0;b.a.classList.add('out');if(b.flip){b.flip=false;b.a.classList.remove('flip')}}else{const used=new Set(B.filter(x=>x.in).map(x=>x.ring)),r=[...Array(N).keys()].find(i=>!used.has(i));[b.r,b.th]=back(b.x,b.y);b.vr=0;b.w=slow(R(r));b.to=-1.15+b.slot*2.4;settle(b,r,true)}changed(b)}
  function changed(b){state(b);if(edit){b.in?o.set.add(b.id):o.set.delete(b.id);o.change&&o.change();say(b.a.textContent+(b.in?' in your menu':' taken out'))}if(still)rest()}
  const rest=()=>{for(const b of B){if(b.in){b.r=R(b.ring);[b.x,b.y]=out(b.r,b.th)}else[b.x,b.y]=tray(b)}apart(60);B.forEach(put);draw()};
  const go=b=>{const r=b.a.getBoundingClientRect();o.open(b.id,{clientX:r.left+r.width/2,clientY:r.top+r.height/2})};
  let moved=0;
  B.forEach(b=>{state(b);
    b.a.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.button)return;e.preventDefault();e.stopPropagation();if(moved>6&&e.detail){moved=0;return}edit?toggle(b):go(b)});
    b.a.addEventListener('dragstart',e=>e.preventDefault());
    b.a.addEventListener('keydown',e=>{if(!b.in||!/^Arrow(Up|Down)$/.test(e.key))return;e.preventDefault();settle(b,Math.max(0,Math.min(N-1,b.ring+(e.key==='ArrowUp'?1:-1))));if(still)rest();say('Orbit '+(b.ring+1)+' of '+N)});
    if(still)return;
    b.a.addEventListener('pointerdown',e=>{if(e.button||e.pointerType==='touch')return;moved=0;b.to=null;b.a.setPointerCapture(e.pointerId);const h=hm.getBoundingClientRect(),ox=e.clientX-h.left-b.x,oy=e.clientY-h.top-b.y,sx=e.clientX,sy=e.clientY;let tr=[];
      const mv=ev=>{moved=Math.max(moved,Math.hypot(ev.clientX-sx,ev.clientY-sy));if(moved<=6)return;if(S.grab!==b){S.grab=b;hm.classList.add('dragging');b.a.classList.add('held')}
        b.x=Math.max(8,Math.min(S.W-30,ev.clientX-h.left-ox));b.y=Math.max(20,Math.min(S.H-20,ev.clientY-h.top-oy));tr.push([performance.now(),b.x,b.y]);tr=tr.slice(-6);const[r]=back(b.x,b.y);S.drop=!edit&&Math.hypot(b.x-S.cx,b.y-S.cy)<64;S.gone=edit&&r>S.R1*1.22;S.aim=S.drop||S.gone?-1:nearest(r)};
      const up=()=>{b.a.removeEventListener('pointermove',mv);b.a.removeEventListener('pointerup',up);b.a.removeEventListener('pointercancel',up);if(S.grab!==b)return;S.grab=null;hm.classList.remove('dragging');b.a.classList.remove('held');if(S.drop){S.drop=false;go(b);return}
        const f=tr[0],z=tr[tr.length-1],dt=f&&z&&performance.now()-z[0]<80?Math.max(.016,(z[0]-f[0])/1000):0,vx=dt?(z[1]-f[1])/dt:0,vy=dt?(z[2]-f[2])/dt:0;
        if(S.gone){S.gone=false;const was=b.in;b.in=false;b.ring=-1;b.vx=vx*.3;b.vy=vy*.3;b.a.classList.add('out');if(was)changed(b);return}
        const had=b.in,[r,th]=back(b.x,b.y),[r2,th2]=back(b.x+vx*.05,b.y+vy*.05);b.r=r;b.th=th;b.vr=Math.max(-700,Math.min(700,(r2-r)/.05*.7));let dth=th2-th;dth-=Math.round(dth/TAU)*TAU;b.w=Math.max(-2.4,Math.min(2.4,dth/.05*.5))||slow(r);settle(b,nearest(r+b.vr*.12),edit&&!had);if(!had)changed(b)};
      b.a.addEventListener('pointermove',mv);b.a.addEventListener('pointerup',up);b.a.addEventListener('pointercancel',up)})});
  const mv=e=>{const h=hm.getBoundingClientRect();S.px=e.clientX-h.left;S.py=e.clientY-h.top},lv=()=>{S.px=S.py=-1e4},vis=()=>{cancelAnimationFrame(S.raf);S.last=0;if(!still&&!document.hidden)S.raf=requestAnimationFrame(frame)};
  if(!still){
    hm.addEventListener('pointerdown',e=>{if(e.button||e.pointerType==='touch'||e.target.closest('.ob-s'))return;e.preventDefault();const h=hm.getBoundingClientRect(),at=ev=>back(ev.clientX-h.left,ev.clientY-h.top),wrap=d=>d-Math.round(d/TAU)*TAU;let[r,th]=at(e),tr=[],sum=0;if(r<8)return;
      S.hand=true;S.spin=0;hm.setPointerCapture(e.pointerId);hm.classList.add('dragging');for(const b of B)b.to=null;
      const m=ev=>{const[r2,t2]=at(ev);if(r2<14)return;const d=wrap(t2-th);th=t2;spin(d);sum+=d;tr.push([performance.now(),sum]);tr=tr.slice(-7)},u=()=>{hm.removeEventListener('pointermove',m);hm.removeEventListener('pointerup',u);hm.removeEventListener('pointercancel',u);S.hand=false;hm.classList.remove('dragging');const f=tr[0],z=tr[tr.length-1];if(f&&z!==f&&performance.now()-z[0]<90)S.spin=Math.max(-9,Math.min(9,(z[1]-f[1])/Math.max(.016,(z[0]-f[0])/1000)))};
      hm.addEventListener('pointermove',m);hm.addEventListener('pointerup',u);hm.addEventListener('pointercancel',u)});
    hm.addEventListener('pointermove',mv,{passive:true});hm.addEventListener('pointerleave',lv);document.addEventListener('visibilitychange',vis)}
  const ro=new ResizeObserver(size),mo=new MutationObserver(()=>{colors();draw()});colors();size();ro.observe(hm);mo.observe(document.documentElement,{attributes:true,attributeFilter:['class']});if(document.fonts)document.fonts.ready.then(()=>{B.forEach(b=>b.wd=b.a.offsetWidth)});vis();
  const me={all(){let i=0;for(const b of B)if(!b.in)still?toggle(b):setTimeout(()=>{if(!b.in&&live.has(me))toggle(b)},90*i++)},focus:()=>B[0]&&B[0].a.focus({preventScroll:true}),stop(){cancelAnimationFrame(S.raf);ro.disconnect();mo.disconnect();document.removeEventListener('visibilitychange',vis);live.delete(me)}};live.add(me);return me;
}
/* phones and tablets: big names scrolling under a lens. The lens holds its own copy of the list, a little larger, moved with the scroll */
function list(box,subs,o){
  const row=s=>`<span>${s.name}</span>`,hm=el('div','wh',`<svg class="wh-d" aria-hidden="true"></svg><ul class="wh-l">${subs.map(s=>`<li><a href="./#${s.id}" data-id="${s.id}">${s.name}</a></li>`).join('')}</ul><div class="wh-g" aria-hidden="true"><div>${subs.map(row).join('')}</div></div><button type="button" class="btn primary wh-go"></button>`);box.replaceChildren(hm);
  const l=hm.querySelector('.wh-l'),dr=hm.firstChild,inn=hm.querySelector('.wh-g>div'),go=hm.querySelector('.wh-go'),A=[...l.querySelectorAll('a')];let cur=-1,h=80,q=0,D={R:900,x:60};
  const buzz=k=>self.buzz&&self.buzz(k||'tick');
  const look=()=>{q=0;const y=l.scrollTop;inn.style.transform=`translate3d(0,${(-y).toFixed(1)}px,0)`;A.forEach((a,j)=>{const d=j*h-y;if(Math.abs(d)<innerHeight*.7)a.style.setProperty('--x',(D.x-D.R+Math.sqrt(Math.max(0,D.R*D.R-d*d))).toFixed(1)+'px')});const i=Math.max(0,Math.min(A.length-1,Math.round(y/h)));if(i!==cur){if(cur>=0)buzz();cur=i;A.forEach((a,j)=>a.classList.toggle('on',j===i));go.textContent='Open '+subs[i].name;try{sessionStorage.setItem('hscqb.homeat',subs[i].id)}catch(_){}}};
  const size=()=>{
    h=l.querySelector('li').offsetHeight||80;const W=hm.clientWidth,H=hm.clientHeight-92,cy=H/2;D={R:Math.max(H*1.02,W*1.1),x:Math.min(74,W*.17)};hm.style.setProperty('--x0',D.x+'px');
    // circles about a point off the left edge; the rim the names stand on is the blue one. Near the point, the rosette of the big screen
    const cx=D.x-20-D.R;let s='';for(let i=0;i<9;i++)s+=`<circle cx="${cx}" cy="${cy}" r="${(D.R+(i-3)*W*.115*(1+i*.05)).toFixed(1)}"${i===3?' class="a"':''}/>`;
    dr.innerHTML=s;look()};l.addEventListener('scroll',()=>{if(!q)q=requestAnimationFrame(look)},{passive:true});
  const open=(id,t)=>{const r=t.getBoundingClientRect();if(t!==go)buzz('go');o.open(id,{clientX:r.left+r.width/2,clientY:r.top+r.height/2})};
  l.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;e.preventDefault();e.stopPropagation();open(a.dataset.id,a)});go.onclick=()=>open(subs[cur].id,go);
  A.forEach((a,i)=>a.addEventListener('focus',()=>{l.scrollTop=i*h}));
  let at=-1;try{at=subs.findIndex(s=>s.id===sessionStorage.getItem('hscqb.homeat'))}catch(_){}if(at<0)at=Math.floor((subs.length-1)/2);const ro=new ResizeObserver(size);size();l.scrollTop=at*h;look();ro.observe(hm);const me={stop(){ro.disconnect();live.delete(me)}};live.add(me);return me;
}
const small=()=>!matchMedia('(hover:hover) and (pointer:fine)').matches||innerWidth<761;
let shown=null;
function show(box,subs,o){
  stop();const put=()=>{const s=small();box.classList.toggle('is-list',s);return s?list(box,subs,o):orbits(box,subs,o)};let was=small(),now=put();
  const rs=()=>{if(small()!==was){was=small();now.stop();now=put()}};addEventListener('resize',rs);shown={stop(){removeEventListener('resize',rs);now.stop()}};
}
function stop(){if(shown){shown.stop();shown=null}}
self.Home={show,stop,small,pick:(box,subs,set,o)=>orbits(box,subs,{...o,edit:true,set})};
})();
