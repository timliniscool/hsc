/* HSC Question Bank · the home page and the subject picker, drawn as orbits.
   Computers: a sheet of space seen from the side, sinking into a well round a star (a sphere drawn in dots, turning). Each subject is
   a word on an orbit of its own and makes a small dent. They go slower the nearer the pointer is, never quite stopping. Two that pass
   close tug on each other; now and then one drifts over to another and they go round each other, and more may join (one dropped on another
   does the same), until they wind in and go off. All the subjects there are, in one group: see finale(). A subject can be
   pulled to another orbit, swings past and settles; let go over the star, it falls in, and a moment later out of the sky. Dragging the space between spins everything. In
   the picker the same words are dragged in from the side (they bounce, then carry on round) and out again.
   Less motion: all of it stands still, and a click does everything. Phones and tablets: a list that scrolls under one glass lens, with
   a tick of vibration as each name passes. One colour; nothing runs while the page is hidden.
   Home.show(box, subjects, {open, still}) · Home.pick(box, subjects, chosen Set, {still, change}) · Home.stop() */
(function(){
'use strict';
const DENT=8,TAU=Math.PI*2,K=.56,TILT=-.13,CT=Math.cos(TILT),ST=Math.sin(TILT),RINGS='hscqb.orbits',live=new Set();
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
function orbits(box,subs,o){
  const edit=!!o.edit,still=!!o.still,hm=el('div','ob'+(edit?' ob-edit':'')),cv=el('canvas'),g=cv.getContext('2d');cv.setAttribute('aria-hidden','true');hm.append(cv);
  const L=el('ul','ob-l');hm.append(L);box.replaceChildren(hm);let saved={};try{saved=JSON.parse(localStorage.getItem(RINGS))||{}}catch(_){}
  const N=subs.length+1,S={W:0,H:0,cx:0,cy:0,R0:0,R1:0,t:4,ts:1,last:0,raf:0,grab:null,px:-1e4,py:-1e4,col:{},pulse:[],near:0,spin:0,turn:0,hand:false,boom:[]};
  const B=subs.map((s,i)=>{const li=el('li'),a=el(edit?'button':'a','ob-s',`<i></i><span>${s.name}</span>${s.beta?'<span class="tag beta">Beta</span>':''}`);if(edit){a.type='button'}else a.href='./#'+s.id;a.draggable=false;a.dataset.id=s.id;li.append(a);L.append(li);
    return{id:s.id,name:s.name,cool:{},a,in:!edit||o.set.has(s.id),ring:-1,r:0,vr:0,th:-1.15+i*2.4,w:0,x:0,y:0,vx:0,vy:0,k:10,z:.32,wd:0,flip:false,slot:i,stuck:0,ease:1}});
  {const free=new Set([...Array(N).keys()]);for(const b of B)if(b.in&&free.has(saved[b.id])){b.ring=saved[b.id];free.delete(b.ring)}for(const b of B)if(b.in&&b.ring<0){b.ring=[...free][0];free.delete(b.ring)}}
  const keep=()=>{try{const m={...saved};for(const b of B)if(b.in)m[b.id]=b.ring;localStorage.setItem(RINGS,JSON.stringify(m))}catch(_){}};
  // room for everybody: past eight, the more there are the closer in the first orbit starts, the further out the last one lies, and the
  // smaller the letters; and what counts as near goes by how far apart the orbits are
  const MANY=Math.max(0,Math.min(1,(N-8)/4)),IN=.36-.07*MANY,close=()=>Math.max(.55,Math.min(1,(R(1)-R(0))/50));if(MANY)hm.style.setProperty('--ob-k',(1-.16*MANY).toFixed(3));
  const R=i=>S.R0+(S.R1-S.R0)*i/Math.max(1,N-1),dep=r=>S.A*(1/(r/S.R0+.2)-1/(S.R1/S.R0+.2)),flat=(u,v)=>[S.cx+u*CT-v*K*ST,S.cy+u*ST+v*K*CT],out=(r,th)=>{const[x,y]=flat(Math.cos(th)*r,Math.sin(th)*r);return[x,y+dep(r)+DENT]},
    back=(x,y)=>{let r=0,th=0,y2=y;for(let n=0;n<4;n++){const dx=x-S.cx,dy=y2-S.cy,u=dx*CT+dy*ST,v=(dy*CT-dx*ST)/K;r=Math.hypot(u,v);th=Math.atan2(v,u);y2=y-dep(Math.max(r,S.R0*.3))-DENT}return[r,th]};
  const slow=r=>TAU/(44*Math.max(.4,r/S.R0)); // nearer the centre, faster
  const tray=b=>{const l=B.filter(x=>!x.in&&x!==S.grab||x===b),i=l.indexOf(b),n=l.length,top=178,gap=Math.min(62,(S.L-top-26)/Math.max(n-1,1));return[46,Math.max(top+(n-1)/2*gap,S.L/2)+(i-(n-1)/2)*gap]};
  const colors=()=>{const c=getComputedStyle(document.documentElement),v=k=>c.getPropertyValue(k).trim();S.col={line:v('--line-2'),ink:v('--ink'),acc:v('--accent-ink'),bg:v('--bg')}};
  // a word never lies across the point in the middle: it goes to the other side of its dot
  const mid=(b,m)=>b.x<S.cx&&b.x+b.wd+m>S.cx-S.star-16&&Math.abs(b.y-S.sy)<S.star+22+m;
  const put=b=>{const w=b.wd,fl=!b.in&&b!==S.grab||b.sky?false:b.two&&b!==S.grab?b.x<(b.two.x||b.x)+(b.flip?6:-6):b.in&&b!==S.grab?(b.flip?b.x-w<30?false:b.x+w>S.W-60||mid(b,24):b.x+w>S.W-22||mid(b,0)):b.flip;if(fl!==b.flip){b.flip=fl;b.a.classList.toggle('flip',fl)}b.a.style.transform=`translate(${b.x.toFixed(2)}px,${b.y.toFixed(2)}px)`+(b.sky?` scale(${b.sky.sc.toFixed(3)})`:'')};
  // where the view is and how close: everything on the sheet scales with it
  const lens=(cx,cy,R1)=>{const k=S.R1?R1/S.R1:1;for(const b of B)if(b.in&&k!==1){b.r*=k;b.vr*=k}for(const p of new Set(B.map(b=>b.two).filter(Boolean)))p.r*=k;S.cx=cx;S.cy=cy;S.R1=R1;S.R0=R1*IN;const z=S.T?R1/S.T.R1:1;S.A=S.L*.062*z;S.star=Math.max(28,Math.min(60,(S.T?S.T.R1:R1)*.36*.31))*z;S.sy=cy+dep(S.R0*.5)*.62};
  function size(){
    const fresh=!S.W;if(!fresh&&S.W===hm.clientWidth&&S.H===hm.clientHeight)return;S.W=hm.clientWidth;S.H=hm.clientHeight;S.L=S.H-(edit?76:0);if(!S.W||!S.H)return;const k=Math.min(devicePixelRatio||1,2);cv.width=Math.round(S.W*k);cv.height=Math.round(S.H*k);g.setTransform(k,0,0,k,0,0);
    const T={cx:S.W*(edit?.6:.47),cy:S.L*.5,R1:Math.min(S.W*(edit?.33:.4+.03*MANY),S.L*(edit?.4:.41+.015*MANY)/K)};S.T=T;
    if(fresh&&o.from&&!still){ // the camera starts where the last view left it (the home page's, or the picker's), or from close in
      const h=hm.getBoundingClientRect(),f=o.from;S.cam=f.R1?{p:0,cx:f.cx-h.left,cy:f.cy-h.top,R1:f.R1,z:.95}:{p:0,cx:T.cx,cy:T.cy,R1:T.R1*3.1,z:0};lens(S.cam.cx,S.cam.cy,S.cam.R1);
      for(const b of B){const q=f.B&&f.B[b.id];if(b.in&&q){b.th=q.th;b.ring=q.ring}}{const u=new Set();for(const b of B)if(b.in){while(u.has(b.ring)||b.ring>=N)b.ring=(b.ring+1)%N;u.add(b.ring)}}
    }else if(S.cam)S.cam.p=1,lens(T.cx,T.cy,T.R1);else lens(T.cx,T.cy,T.R1);
    S.fs=B[0]?parseFloat(getComputedStyle(B[0].a).fontSize):28;for(const b of B){b.wd=b.a.offsetWidth;if(fresh){b.r=R(b.ring);b.w=slow(b.r);const q=S.cam&&o.from.B&&o.from.B[b.id];if(b.in&&q)b.r=q.q*S.R1;if(!b.in){[b.x,b.y]=tray(b);if(S.cam)b.x=-240}}if(still&&b.in)b.r=R(b.ring);if(b.in)[b.x,b.y]=out(b.r,b.th);else if(still)[b.x,b.y]=tray(b);b.a.classList.toggle('out',!b.in)}
    if(still||fresh)apart(60);B.forEach(put);draw();
  }
  // two words that would sit on each other move apart along their orbits
  function apart(n){while(n-->0){let hit=false;for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i],b=B[j];if(!a.in||!b.in||a===S.grab||b===S.grab||a.two||b.two||a.sky||b.sky||a.lure||b.lure||a.sink||b.sink||(a.pass||0)>S.t&&(b.pass||0)>S.t)continue;const al=a.flip?a.x-a.wd:a.x,bl=b.flip?b.x-b.wd:b.x,dy=a.y-b.y;if(Math.abs(dy)>38||al>bl+b.wd+14+18*MANY||bl>al+a.wd+14+18*MANY)continue;hit=true;if(!S.end&&!still&&!S.cam&&!S.mih){a.hit=b;b.hit=a}const s=dy>=0?1:-1,q=((38-Math.abs(dy))/38*.012+.0008)*(1+MANY);for(const[m,d]of[[a,s],[b,-s]]){const up=Math.cos(m.th)*K*CT-Math.sin(m.th)*ST;m.th+=d*(up>=0?1:-1)*q;[m.x,m.y]=out(m.r,m.th)}}if(!hit)return}}
  // how finely the sheet is drawn: less so while time runs away, and coarsely once it is a blur anyway
  function fine(){const h=S.hv,b=S.soft||0,d=devicePixelRatio||1,k=!h?Math.min(d,2):(h.low=h.low?b>2:b>=4)?Math.min(d,.6):Math.min(d,1.25),w=Math.round(S.W*k),y=Math.round(S.H*k);if(!w||!y||cv.width===w&&cv.height===y)return;let o=null;if(h&&cv.width){o=el('canvas');o.width=cv.width;o.height=cv.height;o.getContext('2d').drawImage(cv,0,0)}cv.width=w;cv.height=y;g.setTransform(k,0,0,k,0,0);if(o)g.drawImage(o,0,0,S.W,S.H)}
  function draw(){
    fine();
    const t=S.t,D=document.documentElement.classList.contains('dark'),pe=S.end&&S.end.pearl||0,c=pe>.01?{line:mix(S.col.line,D?'#7a5fa8':'#b79bdc',pe),ink:mix(S.col.ink,D?'#f3e8ff':'#2a1145',pe),acc:mix(S.col.acc,D?'#d8b4fe':'#6d28d9',pe),bg:mix(S.col.bg,D?'#1e1433':'#ece0fc',pe)}:S.hv&&S.hv.n>.01?{line:mix(S.col.line,D?'#6f86a0':'#6f8fb5',S.hv.n),ink:S.col.ink,acc:D?S.col.acc:mix(S.col.acc,'#0b3f6b',S.hv.n),bg:S.col.bg}:S.col;const hv=S.hv,om=Math.abs(hv?hv.om:S.spin);
    if(hv&&hv.smear>.01){g.globalCompositeOperation='destination-out';g.globalAlpha=1-Math.exp(-(S.dt||16)/1000/hv.smear);g.fillRect(0,0,S.W,S.H);g.globalCompositeOperation='source-over'}else g.clearRect(0,0,S.W,S.H);g.lineWidth=1;g.lineCap='round';
    const W=B.filter(b=>(b.in||b===S.grab)&&!b.sky).map(b=>{const h=b===S.grab;let q=b.r,a=b.th;if(h)[q,a]=back(b.x,b.y);return[Math.cos(a)*q,Math.sin(a)*q,h?22:DENT+.5,h?2*60*60:2*32*32]});
    const Z=S.end,fast=!!hv&&om>13,W0=Z&&Z.on||fast?[]:W;if(Z&&Z.on&&!Z.bh){const a=Z.sep*(1-Z.own);W0.push([Math.cos(Z.a)*a,Math.sin(Z.a)*a,46,2*58*58])}const pt=(u,v)=>{if(Z&&Z.twist){let q=Math.hypot(u,v),a=Math.atan2(v,u)+Z.twist*S.R0/(q+S.R0*.45);q*=Z.mih||Z.born?1-Z.fall:Math.pow(1-Z.fall,1+.55*Math.sin(3*a+1)+.3*Math.sin(8*a+2));u=Math.cos(a)*q;v=Math.sin(a)*q}const[x,y]=flat(u,v);let z=dep(Math.max(Math.hypot(u,v),S.R0*.17))*(Z?Z.deep*(1-Z.fall):1);for(const m of W0){const a=u-m[0],b=v-m[1],d=a*a+b*b;if(d<m[3]*4)z+=m[2]*Math.exp(-d/m[3])}for(const q of S.boom){const h=Math.hypot(u-q.u,v-q.v)-q.r;if(Math.abs(h)<90)z-=q.f*Math.cos(h/22)*Math.exp(-h*h/1500)}return[x,y+z]};
    const ring=(r,style,al,cu,cv)=>{g.beginPath();const nr=fast?66:132;for(let i=0;i<=nr;i++){const a=i/nr*TAU,[x,y]=pt((cu||0)+Math.cos(a)*r,(cv||0)+Math.sin(a)*r);i?g.lineTo(x,y):g.moveTo(x,y)}g.strokeStyle=style;g.globalAlpha=al;g.stroke()};
    // the sheet: lines falling in towards the star, then the orbits
    g.strokeStyle=c.line;g.globalAlpha=(D?.55:.5)*(1-.92*Math.max(0,Math.min(1,(om-7)/22)));g.beginPath();if(!hv||om<26||Z)for(let k=0;k<72;k+=fast?2:1){const a=k/72*TAU+S.turn*.35;for(let i=k%2?7:0;i<=24;i++){const q=S.R0*.17+(S.R1*1.02-S.R0*.17)*Math.pow(i/24,1.5),[x,y]=pt(Math.cos(a)*q,Math.sin(a)*q);i?g.lineTo(x,y):g.moveTo(x,y)}}g.stroke();
    for(const q of[.24,.33,.45,.6,.8])ring(S.R0*q,c.line,.6);for(let i=0;i<N-1;i++)for(const q of(N<7?[.33,.67]:N<10?[.5]:[]))ring(R(i+q),c.line,.42);const aim=S.grab&&S.aim;for(let i=0;i<N;i++)ring(R(i),aim===i?c.acc:c.line,1);
    S.pulse=S.pulse.filter(p=>(p.a-=.016*(S.dt||16)/16)>0);for(const p of S.pulse)ring(p.r+(1-p.a)*46,c.acc,p.a*.6);
    // the pull between two that are near each other
    g.strokeStyle=c.acc;if(!S.end)for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i],b=B[j];if(a.sky||b.sky||!(a.in||a===S.grab)||!(b.in||b===S.grab)||a.two&&a.two===b.two)continue;const L=a.lure&&a.lure.b===b||b.lure&&b.lure.b===a;if(!L&&a!==S.grab&&b!==S.grab)continue;const d=Math.hypot(a.x-b.x,(a.y-b.y)/K),far=L?210:130;if(d<far){g.globalAlpha=(1-d/far)*.85;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()}}
    // a group: the path they share, and the waves it sends out
    if(!Z)for(const p of pairs()){const u=Math.cos(p.th)*p.r,v=Math.sin(p.th)*p.r;ring(p.rad,c.acc,.7,u,v);for(let k=0;k<2;k++){const f=(t*.5+k/2)%1;ring(p.rad+f*74,c.acc,.4*(1-f)*(1-f),u,v)}}
    // a boom: what flies off it
    g.fillStyle=c.acc;for(const q of S.boom){const k=q.t/1.5;if(k>=1)continue;g.globalAlpha=(1-k)*.95;g.beginPath();for(const[a,v,z]of q.bits){const d=v*(1-Math.exp(-q.t*2.6)),[x,y]=pt(q.u+Math.cos(a)*d,q.v+Math.sin(a)*d),h=y-z*Math.sin(Math.min(1,q.t/.9)*Math.PI),m=2.6*(1-k);g.moveTo(x+m,h);g.arc(x,h,m,0,TAU)}g.fill()}
    // going round fast, a body is a streak along its orbit, and in the end the whole orbit; its name goes with it
    if(om>2.5&&!(Z&&!hv)){const d=Math.sign(hv?hv.d:S.spin),L=Math.min(TAU*.98,om*(.03+(hv?hv.long:0))),al=Math.min(1,(om-2.5)/5)*(Z&&Z.fall>.9?(1-Z.fall)*10:1);g.strokeStyle=c.acc;g.lineCap='butt';for(const b of B){if(!b.in||b===S.grab||b.sky)continue;const n=fast?18:30;for(let i=0;i<n;i++){const a0=b.th-d*L*i/n,a1=b.th-d*L*(i+1.15)/n;g.globalAlpha=al*.85*Math.pow(1-i/n,L>5?.35:1.3);g.lineWidth=4.2*(1-.6*i/n);g.beginPath();g.moveTo(...pt(Math.cos(a0)*b.r,Math.sin(a0)*b.r));g.lineTo(...pt(Math.cos(a1)*b.r,Math.sin(a1)*b.r));g.stroke()}
        if(hv&&!Z&&om<33){g.fillStyle=c.ink;g.font='400 '+S.fs+'px Literata, Georgia, serif';g.textBaseline='middle';for(let i=0;i<7;i++){const a=b.th-d*Math.min(L,1.5)*i/7,[x,y]=pt(Math.cos(a)*b.r,Math.sin(a)*b.r);g.globalAlpha=(i?.3:.85)*Math.pow(.72,i)*Math.max(0,1-om/34);g.fillText(b.name,x+14,y)}g.textBaseline='alphabetic'}}g.lineCap='round';g.lineWidth=1}
    const H=hv&&self.Heaven&&Heaven.ok?{t:hv.t,T:hv.T,dt:(S.dt||0)/1000,W:S.W,H:S.H,cx:S.cx,cy:S.cy,sy:S.sy,star:S.star,R1:S.R1,bg:c.bg,fg:c.ink,acc:c.acc,paper:S.col.bg,ink:S.col.acc,put:pt,om,fall:Z&&!Z.born?Z.fall||0:0,born:!!(Z&&Z.born),gulp:hv.gulp||0,dark:hv.dark||0}:null;if(H)Heaven.draw(g,H,'back');star(c,t,D);if(H){Heaven.draw(g,H,'front');const w=hv.cv,k=Math.min(devicePixelRatio||1,1.5),x=Math.round(S.W*k),y=Math.round(S.H*k);if(w.width!==x||w.height!==y){w.width=x;w.height=y}hv.g.setTransform(k,0,0,k,0,0);Heaven.over(hv.g,H);page(hv,c,D)}if(S.dive){const v=S.dive;ball(c,D,v.b.x,v.b.y,v.q,t*.5,v.al)}
  }
  /* the star: a sphere of dots, turning on a leaning axis. On light paper the dots are the shade towards its rim; in the dark they are its
     light. Round it, short strokes that come and go */
  const DOTS=[...Array(1900)].map((_,i)=>{const z=1-2*(i+.5)/1900,a=i*2.39996,q=Math.sqrt(1-z*z),n=Math.sin(a*3.1+z*7)*Math.cos(z*11-a*1.7);return[Math.cos(a)*q,z,Math.sin(a)*q,.62+.38*n]});
  function ball(c,D,x0,y0,q,sp,al){
    const cs=Math.cos(sp),sn=Math.sin(sp),ct=Math.cos(.38),st=Math.sin(.38);g.globalAlpha=1;g.fillStyle=c.bg;g.beginPath();g.arc(x0,y0,q+2.5,0,TAU);g.fill();
    g.fillStyle=c.acc;g.globalAlpha=(D?.95:.9)*al;g.beginPath();const m=q/50,few=S.hv&&S.hv.om>20;let odd=0;for(const[a,b,d,n]of DOTS){if(few&&(odd^=1))continue;const X=a*cs+d*sn,Z0=d*cs-a*sn,Y=b*ct-Z0*st,Z=b*st+Z0*ct;if(Z<=0)continue;const f=D?(.22+Math.pow(Z,.7)*1.02)*(.35+.85*n):(.36+Math.pow(1-Z,1.05)*.95)*(.42+.95*(1-n));if(f<.24)continue;const x=x0+X*q,y=y0+Y*q;g.moveTo(x+f*m,y);g.arc(x,y,f*m,0,TAU)}g.fill();
    g.strokeStyle=c.acc;g.lineWidth=1;g.globalAlpha=.85*al;g.beginPath();g.arc(x0,y0,q+.8,0,TAU);g.stroke();g.globalAlpha=1;
  }
  function star(c,t,D){
    const Z=S.end;if(Z&&Z.on){last(c,t,D,Z);return}if(Z){const[x,y]=out(Z.r,Z.th);if(Z.mass)ball(c,D,x,y,3+S.star*.62*Z.mass,t*.8,1)}
    const x0=S.cx,y0=S.sy,q=S.star*(1+S.near*.16+(S.flare||0)*.07)*(Z&&Z.born?Z.size:1);if(q<1)return;ball(c,D,x0,y0,q,t*.34+S.turn,1);
    g.strokeStyle=c.acc;g.lineWidth=1;for(let i=0;i<84;i++){const a=i/84*TAU,w=Math.sin(i*2.7+t*.9)*Math.sin(i*1.3-t*.55),l=q*(.07+.2*w*w)+S.near*7+(S.flare||0)*16;g.globalAlpha=.28+.5*w*w;g.beginPath();g.moveTo(x0+Math.cos(a)*(q+4.5),y0+Math.sin(a)*(q+4.5));g.lineTo(x0+Math.cos(a)*(q+4.5+l),y0+Math.sin(a)*(q+4.5+l));g.stroke()}
    g.globalAlpha=1;
  }
  // the whole system turned by hand: every body goes round by the same angle, and it coasts on after
  const spin=d=>{S.turn+=Math.max(-.07,Math.min(.07,d));for(const b of B)if(b.in&&b!==S.grab)b.th+=d;for(const p of pairs())p.th+=d};
  const pairs=()=>new Set(B.map(b=>b.two).filter(Boolean));
  /* bodies going round each other: a group G has the orbit of the first; each member keeps in mind the orbit it had (home) */
  const wide=n=>24+n*15.5,taken=b=>{const u=new Set();for(const x of B)if(x.in&&x!==b&&!(x.two&&x.two===b.two))u.add(x.ring);return u},open=(b,want)=>{const u=taken(b),l=[...Array(N).keys()].filter(i=>!u.has(i));return l.length?l.sort((x,y)=>Math.abs(x-want)-Math.abs(y-want))[0]:want};
  function join(b,q){
    if(b.two&&b.two===q.two)return;part(b);const fresh=!b.in;b.in=true;let G=q.two;if(!G){G={m:[q],ring:q.ring,r:q.r,vr:0,th:q.th,ph:0,rad:12,age:0,w:slow(q.r)};q.home=q.ring;q.two=G;q.to=q.lure=null}
    b.home=fresh||b.ring<0?null:b.ring;b.ring=G.ring;b.two=G;b.to=b.lure=null;b.gx=b.gy=null;b.sink=q.sink=0;G.m.push(b);G.age=0;b.a.classList.remove('out');S.pulse.push({r:G.r,a:.8});return G}
  function part(b){const G=b.two;b.lure=null;if(!G)return;G.m=G.m.filter(x=>x!==b);b.two=null;const back1=x=>{x.two=null;x.ring=-1;x.ring=open(x,x.home!=null?x.home:G.ring);x.vr=60;x.w=slow(x.r)*3;x.k=3.6;x.z=.26};if(b!==S.grab)back1(b);else b.ring=-1;if(G.m.length===1){const q=G.m[0];G.m=[];back1(q)}}
  const say=t=>{if(self.announce)announce(t)};
  function camera(dt){const c=S.cam,T=S.T;c.p=Math.min(1,c.p+dt/(c.z?1.15:.95));const p=c.p,e=p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;lens(c.cx+(T.cx-c.cx)*e,c.cy+(T.cy-c.cy)*e,(c.R1+(T.R1-c.R1)*e)*(1+c.z*Math.pow(Math.sin(Math.PI*p),1.6)));if(p>=1){S.cam=null;lens(T.cx,T.cy,T.R1)}for(const b of B)if(b.in&&b!==S.grab)[b.x,b.y]=out(b.r,b.th);S.idle=8}
  // the two stars, then the hole: a black disc, the ring of light round it, the disc of matter seen from the side and bent over the top
  function last(c,t,D,Z){
    if(!Z.bh){const o1=Z.sep*(1-Z.own),o2=Z.sep*Z.own,[x,y]=flat(Math.cos(Z.a)*o1,Math.sin(Z.a)*o1),[x2,y2]=flat(-Math.cos(Z.a)*o2,-Math.sin(Z.a)*o2),h=S.sy-S.cy,l=[[x,y+h,S.star*.65,1],[x2,y2+h,S.star,0]].sort((a,b)=>a[1]-b[1]);for(const q of l)ball(c,D,q[0],q[1],q[2],t*(q[3]?1.3:.5),1);
      // what each pulls off the other: strings between them, thicker the nearer they are
      const[A,E]=l,dx=E[0]-A[0],dy=E[1]-A[1],d=Math.hypot(dx,dy)||1,gp=d-A[2]-E[2],k=Math.max(0,Math.min(1,1-gp/(S.star*4.2)));if(k>0&&gp>0){const a=Math.atan2(dy,dx),n=13;g.strokeStyle=c.acc;for(let i=0;i<n;i++){const w=(i/(n-1)-.5)*2,f=w*(.35+.75*k),x1=A[0]+Math.cos(a+f)*(A[2]+1),y1=A[1]+Math.sin(a+f)*(A[2]+1),x2=E[0]-Math.cos(a-f)*(E[2]+1),y2=E[1]-Math.sin(a-f)*(E[2]+1),m=w*S.star*(.06+.4*k*k)*Math.sin(t*3+i)*.25+w*S.star*.45*k*k;g.globalAlpha=k*(.9-.35*Math.abs(w));g.lineWidth=.8+1.2*k;g.beginPath();g.moveTo(x1,y1);g.quadraticCurveTo((x1+x2)/2-Math.sin(a)*m,(y1+y2)/2+Math.cos(a)*m,x2,y2);g.stroke()}g.lineWidth=1}return}
    const PT=Z.mih?PH:PC,k=Math.max(0,1-Z.fall),q=S.star*1.12*(1+(Z.ate||0)*.9)*Math.min(1,(Z.t-PT[1])*2.4+.25)*Math.pow(k,.55),x=S.cx,y=S.sy+(1-k)*0;if(Z.t>=PT[3]){const p=(Z.t-PT[3])/.42;if(p<1){g.globalAlpha=1;g.fillStyle=c.ink;g.beginPath();g.arc(x,y,2.4*(1-p),0,TAU);g.fill()}return}
    const ink=D?'#000':Z.pearl?'#140b22':c.ink,arc=(f,n,al)=>{g.strokeStyle=c.acc;for(let i=0;i<n;i++){const w=q*(1.5+i*.13);g.globalAlpha=al*(1-i/n)*k;g.beginPath();if(f)g.ellipse(x,y,w,w*.24,TILT,0,Math.PI);else g.ellipse(x,y,w,w*.24,TILT,Math.PI,TAU);g.stroke()}};
    arc(false,9,.8);g.globalAlpha=1;g.fillStyle=c.bg;g.beginPath();g.arc(x,y,q*1.3,0,TAU);g.fill();g.strokeStyle=c.acc;for(let i=0;i<5;i++){g.globalAlpha=(.95-i*.17)*k;g.beginPath();g.arc(x,y,q*(1.08+i*.055),0,TAU);g.stroke()}g.globalAlpha=1;g.fillStyle=ink;g.beginPath();g.arc(x,y,Math.max(2.4,q),0,TAU);g.fill();arc(true,9,.95);g.globalAlpha=1;
  }
  /* too close for too long: a clump (or a pair, once it has wound in) goes off. The sheet carries the wave, and each one is thrown back to a
     place of its own, spread round the star */
  const disc=b=>{const[q,a]=b.two?[b.r,b.th]:back(b.x,b.y);return[Math.cos(a)*q,Math.sin(a)*q]};
  function boom(l){
    let u=0,v=0;for(const b of l){const q=disc(b);u+=q[0]/l.length;v+=q[1]/l.length}S.boom.push({u,v,r:6,f:26+l.length*5,t:0,bits:[...Array(34+l.length*10)].map(()=>[Math.random()*TAU,60+Math.random()*190,Math.random()*46])});S.flare=1;
    for(const b of l)part(b);const all=B.filter(b=>b.in&&b!==S.grab&&!b.sky),n=all.length,t0=Math.atan2(v,u);all.sort((x,y)=>x.ring-y.ring).forEach((b,i)=>{const hit=l.includes(b);b.ease=0;b.stuck=0;b.to=t0+Math.PI*.5+i*2.4;b.k=3.4;b.z=.3;const[x,y]=disc(b),h=Math.hypot(x-u,y-v)||1,m=Math.hypot(x,y)||1,out=((x-u)*x+(y-v)*y)/h/m;if(hit)b.vr+=(out>=0?1:-1)*(240+Math.random()*160)});
  }
  /* dropped on the star: it winds in and is gone; then it comes down from above the page, faster and faster, onto its orbit */
  function fall(b){const had=b.in;b.in=true;if(b.ring<0){const u=new Set(B.filter(x=>x.in&&x!==b).map(x=>x.ring));b.ring=[...Array(N).keys()].find(i=>!u.has(i))}b.to=null;b.sky={t:0,x:b.x,y:b.y,sc:1,had,hit:false};b.a.classList.remove('out');b.a.classList.add('sky');if(self.buzz)self.buzz('bad')}
  /* wound up far enough (by turning it round and round, or flick after flick), it stops slowing down: time runs away by itself, faster and
     faster until it is all a blur, and nothing that is done here stops it. Somebody turns up, never twice the same way (js/heaven.js,
     fetched once it is wound up a little); a hole takes everything; and then there is another universe, with every subject somewhere else */
  const call=()=>S.pics||(S.pics=lazyScript('js/heaven.js?v='+self.QBV).then(()=>Heaven.load()).catch(()=>{S.pics=null}));
  const WIND=36;function wind(d){if(edit||S.mih||S.end||S.hv)return;S.wind=(S.wind||0)+d*(d*(S.wind||0)<0?2:1);if(Math.abs(S.wind)>7)call()}
  // the loops the hand draws count wherever they are on the page, not only round the star
  function loop(d){if(edit||S.mih||S.end||S.hv)return;S.loop=(S.loop||0)+d*(d*(S.loop||0)<0?2:1);if(Math.abs(S.loop)>7)call()}
  function away(d){if(edit||still||S.mih||S.end||S.dive||S.hv)return;S.cam&&(S.cam.p=1);S.mih={t:0,d,v:Math.max(6,Math.abs(S.spin))};S.hand=false;S.wind=S.loop=0;hm.classList.remove('dragging');if(self.buzz)self.buzz('done')}
  function heaven(dt){const q=S.mih;call();
    if(!S.hv){S.spin=q.d*q.v;if(!(self.Heaven&&Heaven.ok)){q.w=(q.w||0)+dt;if(q.w>14){S.mih=null}return}const P=Heaven.plan(),w=el('canvas');w.setAttribute('aria-hidden','true');w.style.zIndex=3;w.style.pointerEvents='none';hm.append(w);for(const b of B){part(b);b.sink=0}S.hv={t:0,T:P.T,d:q.d,om:q.v,smear:0,long:0,n:0,cv:w,g:w.getContext('2d')};hm.classList.add('heaven');const me=S.hv;lazyScript('js/hole.js?v='+self.QBV).then(()=>{if(S.hv===me&&!me.old){Hole.age(hm);me.on2=1}}).catch(()=>{})}
    const h=S.hv,cl=x=>Math.max(0,Math.min(1,x));h.t+=dt;const f=h.t/h.T;h.om=q.v*Math.pow(46/q.v,cl(f/.72));S.spin=q.d*h.om;h.long=.14*cl(f/.8);h.smear=.075*cl((f-.2)/.6);soft(11*Math.pow(cl((f-.5)/.5),1.5));S.flare=Math.max(S.flare,Math.min(.8,h.t*.12));if(f>=1)again()}
  /* day and night over the page as the sun goes round; once they would come faster than about one a second they run together into one dusk, so
     that it never flashes */
  function page(h,c,D){if(!h.on2||S.end&&S.end.born)return;const cl=x=>Math.max(0,Math.min(1,x)),k=Heaven.sky(),a=1-cl((k.sw-2.4)/3.2),f=S.end?S.end.fall||0:0,n=.5+a*(cl(.5-k.up*1.6)-.5),q=hm.getBoundingClientRect(),al=cl(h.t/2.5)*Math.pow(1-f,.7)*(h.dark?0:1);h.n=(D?1-n:n)*al;Hole.dust({t:h.t,T:h.T,x:S.cx+q.left,y:S.sy+q.top,night:n,glow:(1-a)*.95+a*Math.max(0,.55-Math.abs(k.up)*1.7),al,gone:cl(f*1.6-.6),ink:c.ink})}
  const soft=v=>{v=Math.round(v*2)/2;if(v!==S.soft){S.soft=v;cv.style.filter=v?'blur('+v+'px)':''}};
  // everything into a point (the end of finale()), the priest last of all
  function again(){const l=B.filter(b=>b.in);for(const b of l){part(b);b.sky=null;b.sink=0;b.a.classList.remove('sky')}S.mih=null;S.spin=0;S.boom=[];S.end={t:PH[2]-2.2,mih:1,G:{m:l,ph:0,rad:20},r:0,th:0,on:1,bh:1,sep:1,own:.5,a:0,wave:0};hm.classList.add('ending')}
  // and out of it again: all of it a blur, then slower, and there they are, on other orbits than before
  function other(){const z=S.end,l=z.G.m,was=l.map(b=>b.ring);let q=was,n=0;do{q=[...Array(N).keys()].sort(()=>Math.random()-.5).slice(0,l.length)}while(l.length>1&&q.some((x,i)=>x===was[i])&&n++<200);l.forEach((b,i)=>{b.two=b.lure=b.to=null;b.gx=null;b.ring=q[i];b.stuck=0;b.ease=0;b.vr=0;b.k=3.6;b.z=.3;b.th=Math.random()*TAU;b.w=slow(R(q[i]))});
    S.hv.t=0;S.hv.gulp=S.hv.dark=0;S.hv.smear=0;S.end={born:1,t:0,G:z.G,twist:4,fall:1,deep:1,size:0};S.flare=1;S.boom=[{u:0,v:0,r:5,f:60,t:0,bits:[...Array(170)].map(()=>[Math.random()*TAU,140+Math.random()*640,Math.random()*110])}];if(self.buzz)self.buzz('done');keep()}
  function birth(dt){const z=S.end,h=S.hv,ea=x=>1-Math.pow(1-Math.max(0,Math.min(1,x)),4);z.t+=dt;h.t+=dt;S.t+=dt;const t=z.t;z.fall=Math.min(.999,1-ea(t/2.2));z.twist=4*Math.pow(Math.max(0,1-t/2.6),3);z.size=ea(t/1.1);h.om=44*Math.exp(-t*1.05);h.long=.1*Math.exp(-t);soft(9*Math.max(0,1-t/1.5));spin(h.d*h.om*dt);
    for(const b of z.G.m){b.r=R(b.ring)*(1-z.fall);b.th+=slow(R(b.ring))*dt;[b.x,b.y]=out(Math.max(b.r,S.star),b.th)}if(t>1.5&&!h.old){h.old=1;if(h.on2){Hole.stop();Hole.odd(z.G.m,()=>{for(const b of B)b.wd=b.a.offsetWidth})}}if(t>2&&!z.seen){z.seen=1;hm.classList.remove('heaven','ending')}if(t>4.4){for(const b of z.G.m){b.r=R(b.ring);b.w=slow(b.r)}S.end=null;S.spin=h.d*h.om;over()}}
  function over(){if(!S.hv)return;S.hv.cv.remove();S.hv=null;soft(0);if(self.Heaven)Heaven.after();S.wind=0;S.idle=14;hm.classList.remove('heaven','ending')}
  function sink(b,dt){
    const l=.35+.65*S.ts;b.sink+=dt*l;const k=Math.min(1,b.sink/6);b.r-=dt*l*(S.R0-S.star)*(.05+.42*k*k*k+.1*k);b.w=TAU/44*Math.pow(S.R0/Math.max(b.r,S.star*.8),2.1)*(1+k);b.vr=0;b.th+=b.w*dt*l;[b.x,b.y]=out(b.r,b.th);
    if(b.r<S.star*1.35){b.sink=0;if(!pairs().size){B.filter(x=>x.in&&x!==b).sort((x,y)=>x.ring-y.ring).forEach((x,i)=>{x.ring=i;x.k=1.6;x.z=.7});b.ring=N-1}fall(b)} // the others each move in by one, and it comes back on the outside
  }
  function sky(b,dt){
    const q=b.sky;q.t+=dt;const IN=.7,WAIT=.65;
    if(q.t<IN){const e=Math.pow(q.t/IN,2.2),a=e*5.2,x=q.x-S.cx,y=(q.y-S.sy)/.8,k=1-e;b.x=S.cx+(x*Math.cos(a)-y*Math.sin(a))*k;b.y=S.sy+(x*Math.sin(a)+y*Math.cos(a))*k*.8;q.sc=Math.max(.02,1-e*1.02);return}
    if(!q.hit){q.hit=true;S.flare=1;S.pulse.push({r:S.R0*.3,a:1});b.r=R(b.ring);b.th=Math.atan2(Math.sin(b.th),Math.cos(b.th))+1.9;b.w=slow(b.r);b.vr=0}
    b.th+=b.w*dt;const[x,y]=out(b.r,b.th);b.x=x;const f=q.t-IN-WAIT;if(f<0){b.y=-120;q.sc=.02;return}q.sc=1;b.y=-120+1500*f*f;
    if(b.y>=y){b.y=y;b.sky=null;b.a.classList.remove('sky');b.ease=0;b.stuck=0;b.k=6;b.z=.16;b.vr=(b.ring<N/2?1:-1)*210;S.boom.push({u:Math.cos(b.th)*b.r,v:Math.sin(b.th)*b.r,r:4,f:20,t:0,bits:[...Array(22)].map(()=>[Math.random()*TAU,30+Math.random()*110,10+Math.random()*50])});if(self.buzz)self.buzz('done');keep();if(!q.had)changed(b)}
  }
  /* left to themselves. Nothing pulls from far away: two bodies have to come past each other first (now and then one that is close behind
     another on the next orbit hurries a little, so that they do). Then it is settled at once: either the pull catches them, and within a
     second or so they are going round each other, or they swing past, one thrown ahead and the other held back */
  const turnTo=(a,b)=>{const d=a-b;return d-Math.round(d/TAU)*TAU},gap=(a,b)=>{const p=disc(a),q=disc(b);return Math.hypot(p[0]-q[0],p[1]-q[1])};
  function fling(a,b){if(turnTo(a.th,b.th)<0)[a,b]=[b,a];a.lure=b.lure=a.rush=b.rush=null;a.stuck=b.stuck=0;const k=250/Math.max(150,a.r);a.w=slow(a.r)+.95*k;b.w=slow(b.r)*.15-.12*k;const o=a.r>=b.r?1:-1;a.vr+=o*70;b.vr-=o*55;a.cool[b.id]=b.cool[a.id]=S.t+16;a.pass=b.pass=S.t+2.5}
  function meet(a,b){ // a or b may be in a group already
    if((a.cool[b.id]||0)>S.t)return;const g=a.two||b.two,G=[...pairs()][0],c=B.filter(x=>x.in).length,n=g?g.m.length+1:2,ok=(g?n<=4:!G)&&n<c&&n<(o.total||99);if(ok&&Math.random()<(n===2?.6:n===3?.75:.4)){if(a.two)[a,b]=[b,a];a.lure={b,t:0};a.rush=b.rush=null;if(g)g.age=Math.min(g.age,2)}
    else if(g){const x=a.two?b:a;for(const m of g.m)x.cool[m.id]=m.cool[x.id]=S.t+16;x.w=slow(x.r)+.8*(turnTo(x.th,g.th)>0?1:-.45);x.vr+=x.r>=g.r?90:-90;x.pass=S.t+2.5;x.stuck=0}else fling(a,b)}
  function drift(dt){
    for(const b of B){const q=b.lure;if(!q)continue;const x=q.b,G=x.two;if(b===S.grab||b.two||b.sky||b.sink||!b.in||!x.in||x===S.grab||x.sky||x.sink){b.lure=null;continue}q.t+=dt;const r=G?G.r:x.r,th=G?G.th:x.th,d=turnTo(th,b.th),D=Math.hypot(Math.cos(b.th)*b.r-Math.cos(th)*r,Math.sin(b.th)*b.r-Math.sin(th)*r);
      if(D<(G?G.rad+30:50)){b.lure=null;join(b,x);continue}if(q.t>2.6||D>230){b.lure=null;if(G)b.cool[x.id]=S.t+16;else fling(b,x);continue}
      const p=(150+260*Math.min(1,q.t/.9))*dt,e=(r-b.r)*(G?1:.5),k=Math.min(1,p/D);b.th+=d*k*(G?1:.6);b.r+=e*k;b.vr+=((R(b.ring)-b.r)*-b.k*b.k)*dt-b.vr*Math.min(1,dt*6);if(!G){x.th-=d*k*.4;x.r-=e*k;x.vr+=((R(x.ring)-x.r)*-x.k*x.k)*dt-x.vr*Math.min(1,dt*6)}}
    if(S.mih||Math.abs(S.spin)>4||S.hand)return;
    const l=B.filter(b=>b.in&&b!==S.grab&&!b.two&&!b.sky&&!b.sink&&!b.lure&&b.ease>.7&&!B.some(x=>x.lure&&x.lure.b===b));
    for(let i=0;i<l.length;i++){const a=l[i];for(const G of pairs()){const u=Math.cos(a.th)*a.r-Math.cos(G.th)*G.r,v=Math.sin(a.th)*a.r-Math.sin(G.th)*G.r;if(Math.hypot(u,v)<G.rad+58&&!a.lure&&G.m.every(m=>m!==S.grab))meet(a,G.m[0])}for(let j=i+1;j<l.length;j++){const b=l[j];if(a.lure||b.lure)continue;const D=gap(a,b);if(D<88*close()||a.hit===b&&D<185*close())meet(a,b);else if(a.hit===b||b.hit===a)fling(a,b);if(a.hit===b)a.hit=null;if(b.hit===a)b.hit=null}}
    for(const b of l){const q=b.rush;if(!q)continue;q.t+=dt;const d=turnTo(q.b.th,b.th);if(q.t>15||!q.b.in||q.b.sky||Math.abs(d)>1.7){b.rush=null;continue}b.th+=Math.sign(d)*Math.min(.1,q.t*.05)*dt*(.3+.7*S.ts)}
    S.idle=(S.idle==null?3+Math.random()*4:S.idle)-dt*(.3+.7*S.ts);if(S.idle>0||S.grab||S.cam||S.boom.length||B.some(b=>b.lure||b.sky||b.sink||b.rush))return;S.idle=5+Math.random()*7;
    // the closest orbit is the one that decays: whoever is on it may wind down into the star
    const G=[...pairs()][0];if(!G&&l.length>2&&Math.random()<.22){const b=l.find(x=>x.ring===0);if(b){b.sink=.001;S.idle=9;return}}
    let best=null;for(const a of l)for(const b of B){if(a===b||!b.in||b.sky||b.sink||Math.abs(a.ring-b.ring)>1||G&&!b.two||(a.cool[b.id]||0)>S.t)continue;const d=turnTo(b.th,a.th);if(d<.15||d>1.5)continue;if(!best||d<best.d)best={a,b,d}}if(best)best.a.rush={b:best.b,t:0};
  }
  function crowd(dt){if(S.mih||Math.abs(S.spin)>4)return;
    const l=B.filter(b=>b.in&&b!==S.grab&&!b.two&&!b.sky&&!b.sink&&!b.lure),P=l.map(disc),near=l.map(()=>[]);for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++)if(Math.hypot(P[i][0]-P[j][0],P[i][1]-P[j][1])<92*close()){near[i].push(j);near[j].push(i)}
    l.forEach((b,i)=>{b.stuck=near[i].length?b.stuck+dt*(near[i].length>1?1.35:1):Math.max(0,b.stuck-dt*2);b.ease=Math.min(1,b.ease+dt/5)});
    const i=l.findIndex(b=>b.stuck>3);if(i>=0){const seen=new Set([i]),q=[i];while(q.length)for(const j of near[q.pop()])if(!seen.has(j)){seen.add(j);q.push(j)}boom([...seen].map(j=>l[j]))}
  }
  /* every subject there is, gathered in one group: they melt into a second star; the two go round each other, faster as they close, and
     merge into a black hole; the sheet is drawn into it, down to a point; nothing at all; and then everything is back. A click ends it */
  const PH=[1.7,8.2,11,13.4,14.9],PC=[1.7,8.2,10.6,15.9,17.1],mix=(a,b,k)=>`color-mix(in oklab, ${b} ${Math.round(k*50)*2}%, ${a})`;
  function finale(dt){
    const z=S.end;if(z.born){for(const q of S.boom){q.t+=dt*.7;q.r+=dt*520;q.f*=Math.exp(-dt*1.2)}S.boom=S.boom.filter(q=>q.t<3);S.flare=Math.max(0,(S.flare||0)-dt*.4);birth(dt);return}const[M,Y,H,Q,E]=z.mih?PH:PC;z.t+=dt;if(z.mih){const h=S.hv;h.t+=dt;h.smear=Math.max(0,h.smear-dt*.05);soft(Math.max(0,(S.soft||0)-dt*7));for(const b of z.G.m)b.th+=h.d*h.om*dt;h.gulp=Math.max(0,Math.min(1,(z.t-H-.3)/(Q-H-.1)));h.dark=Math.max(0,Math.min(1,(z.t-Q-.45)/1.6));if(z.t>Q+1.25){other();return}}S.t+=dt;const t=z.t,ea=x=>x*x*(3-2*x),cl=x=>Math.max(0,Math.min(1,x));for(const q of S.boom){q.t+=dt;q.r+=dt*430;q.f*=Math.exp(-dt*1.5)}S.boom=S.boom.filter(q=>q.t<3);S.flare=Math.max(0,(S.flare||0)-dt*.7);
    const u=Math.cos(z.th)*z.r,v=Math.sin(z.th)*z.r;if(t<M){const k=1-ea(cl(t/M));z.G.m.forEach((b,i)=>{const a=z.G.ph+i/z.G.m.length*TAU+t*3.4,x=u+Math.cos(a)*z.G.rad*k,y=v+Math.sin(a)*z.G.rad*k;b.r=Math.hypot(x,y);b.th=Math.atan2(y,x);[b.x,b.y]=out(b.r,b.th)});z.mass=ea(cl(t/M))}
    if(t>=M&&t<Y){if(!z.on){z.on=1;S.flare=1;z.a=z.th;z.wave=0;S.boom.push({u,v,r:4,f:24,t:0,bits:[]})}const p=(t-M)/(Y-M);z.sep=z.r+(S.star*.75-z.r)*(1-Math.pow(1-p,1.15));z.own=ea(cl(p*2.2))*.5;const om=1.5*Math.pow(z.r/z.sep,1.5)*1.25;z.a+=om*dt;z.wave+=om*dt;if(z.wave>Math.PI*1.5){z.wave=0;S.boom.push({u:0,v:0,r:z.sep*.6,f:10+p*12,t:0,bits:[]})}}
    if(t>=Y&&!z.bh){z.bh=1;S.flare=1;S.boom=[{u:0,v:0,r:5,f:46,t:0,bits:[...Array(110)].map(()=>[Math.random()*TAU,90+Math.random()*420,Math.random()*70])}]}
    z.deep=t<Y?1+.25*cl((t-M)/(Y-M)):1.25+2.1*ea(cl((t-Y)/(H-Y)));if(!z.mih){z.twist=0;if(!z.pg){z.pg=1;lazyScript('js/hole.js?v='+self.QBV).then(()=>{if(S.end===z){Hole.start(hm);z.on2=1}}).catch(()=>{})}z.pearl=ea(cl((t-.3)/(Y-1.8)));z.ate=cl((t-Y-.8)/4.6);z.turn=(z.turn||0)+dt*(.12+.5*Math.pow(cl(t/Y),3)+(t>Y?.5*cl((t-Y)/3):0));}
    z.twist=t<Y?.5*Math.pow(cl((t-M)/(Y-M)),3):.5+3.4*Math.pow((t-Y)*(z.mih?1:.66),1.35)*.5;z.fall=t<H?0:Math.pow(cl((t-H)/(Q-H)),2.4);
    if(z.on2){const q=hm.getBoundingClientRect(),D=document.documentElement.classList.contains('dark');Hole.frame({t:t-Y-.7,pearl:z.pearl,turn:z.turn,take:cl((t-H-.2)/(Q-H-.2)),done:(t-Q)/.7,x:S.cx+q.left,y:S.sy+q.top,dark:D,line:D?'#d8b4fe':'#6d28d9',lit:D?'#f5d0fe':'#ffffff'})}
    if(t>=E&&!z.mih)reset();
  }
  function reset(){if(self.Hole)Hole.stop();const G=S.end.G,l=G.m.slice();S.end=null;S.boom=[];S.pulse=[];S.flare=0;S.idle=14;G.m=[];hm.classList.remove('ending');l.forEach((b,i)=>{b.two=b.lure=b.to=null;b.gx=null;b.ring=i%N;b.stuck=0;b.ease=0;b.vr=0;b.k=3.6;b.z=.3});l.forEach((b,i)=>{b.r=R(b.ring);b.th=-1.15+b.slot*2.4;b.w=slow(b.r);[b.x,b.y]=out(b.r,b.th)});apart(60);keep()}
  /* into a planet: the view closes in on the subject that was chosen while its dot grows into a world and past the edges of the screen */
  function dive(dt){
    const v=S.dive,b=v.b;v.p=Math.min(1,v.p+dt/.9);const p=v.p,e=p*p*(3-2*p),k=Math.pow(8,Math.pow(p,1.7));lens(S.cx,S.cy,v.R1*k);const[x,y]=out(b.r,b.th);lens(S.cx+v.x+(S.W/2-v.x)*e-x,S.cy+v.y+(S.H/2-v.y)*e-y,S.R1);
    for(const q of B)if(q.in&&!q.sky)[q.x,q.y]=out(q.r,q.th);v.q=5*Math.pow(Math.hypot(S.W,S.H)*.66/5,Math.pow(p,1.35));v.al=Math.min(1,(1-p)*3.2);S.t+=dt;if(p>=1&&!v.done){v.done=true;o.open(b.id,null)}
  }
  function step(dt){
    for(const q of S.boom){q.t+=dt;q.r+=dt*430;q.f*=Math.exp(-dt*1.5)}S.boom=S.boom.filter(q=>q.t<3);S.flare=Math.max(0,(S.flare||0)-dt*.9);
    if(S.mih)heaven(dt);else if(!edit){const moving=S.hand&&performance.now()-(S.wt||0)<220,ke=Math.exp(-dt/(S.hand?moving?10:1.4:6));S.wind=(S.wind||0)*ke;S.loop=(S.loop||0)*ke;const w=Math.abs(S.loop)>Math.abs(S.wind)?S.loop:S.wind;
      if(S.hand&&moving){const x=Math.min(1,Math.abs(w)/WIND);S.ext=Math.sign(w)*9*x*x;spin(S.ext*dt)}else if(!S.hand&&S.spin)wind(S.spin*dt*.55);
      if(Math.abs(w)>WIND||!S.hand&&Math.abs(S.spin)>15)away(Math.sign(w||S.spin))}
    if(!S.hand&&S.spin){spin(S.spin*dt);if(!S.mih)S.spin*=Math.exp(-dt/1.5);if(Math.abs(S.spin)<.01)S.spin=0}
    let d=1e9;if(S.px>-1e3)for(const b of B)if(b.in){const l=b.flip?b.x-b.wd:b.x,dx=Math.max(l-S.px,0,S.px-l-b.wd),dy=Math.max(0,Math.abs(S.py-b.y)-16);d=Math.min(d,Math.hypot(dx,dy))}
    const want=S.grab?.3:d<26?.16:Math.min(1,.16+(d-26)/210),f=hm.querySelector('.ob-s:focus-visible')?Math.min(.16,want):want;S.ts+=(f-S.ts)*Math.min(1,dt*5);S.near+=((S.grab&&S.drop?1:0)-S.near)*Math.min(1,dt*9);S.t+=dt*(.35+.65*S.ts);
    for(const p of pairs()){
      const n=p.m.length,all=n===o.total&&n>2,l=.35+.65*S.ts;p.age+=dt*l;p.vr+=((Math.max(R(p.ring),Math.min(S.R1*.72,S.star*1.25+p.rad+26))-p.r)*9-3.2*p.vr)*dt;p.r+=p.vr*dt;p.w=slow(p.r);p.th+=p.w*dt*S.ts;const wind=all?0:Math.max(0,Math.min(1,(p.age-3)/7));
      p.rad+=(wide(n)*(1-.77*wind*wind)-p.rad)*Math.min(1,dt*3);p.ph+=dt*1.15*l*Math.pow(wide(n)/Math.max(10,p.rad),1.5)*(n>2?.8:1);const u=Math.cos(p.th)*p.r,v=Math.sin(p.th)*p.r;[p.x]=out(p.r,p.th);
      p.m.forEach((b,i)=>{if(b===S.grab)return;const a=p.ph+i/n*TAU+(n>2?.28*Math.sin(p.ph*1.31+i*2.3):0),q=p.rad*(n>2?1+.2*Math.sin(p.ph*1.73+i*1.9):1),x=u+Math.cos(a)*q,y=v+Math.sin(a)*q;if(b.gx==null){b.gx=Math.cos(b.th)*b.r;b.gy=Math.sin(b.th)*b.r}const k=Math.min(1,dt*5+wind*.4);b.gx+=(x-b.gx)*k;b.gy+=(y-b.gy)*k;b.r=Math.hypot(b.gx,b.gy);b.th=Math.atan2(b.gy,b.gx);b.w=slow(b.r);[b.x,b.y]=out(b.r,b.th)});
      if(all&&p.age>1.6&&!S.grab){S.end={t:0,G:p,r:p.r,th:p.th};hm.classList.add('ending');return}
      if(p.age>10.2){boom(p.m.slice());continue}}
    drift(dt);
    // one that is carried past others pulls them a little off their orbits
    for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i],b=B[j];if(a!==S.grab&&b!==S.grab||!a.in||!b.in||a.two||b.two||a.sky||b.sky||a.sink||b.sink)continue;let ga=back(a.x,a.y),gb=back(b.x,b.y);const ax=Math.cos(ga[1])*ga[0],ay=Math.sin(ga[1])*ga[0],bx=Math.cos(gb[1])*gb[0],by=Math.sin(gb[1])*gb[0],dx=bx-ax,dy=by-ay,q2=dx*dx+dy*dy;if(q2>16900)continue;const f=9e5*a.ease*b.ease*(b===S.grab||a===S.grab?2.6:1)/(q2+2600)/Math.sqrt(q2+400)*dt;for(const[m,x,y,s]of[[a,ax,ay,1],[b,bx,by,-1]]){if(m===S.grab)continue;const h=Math.hypot(x,y)||1;m.vr+=s*f*(dx*x+dy*y)/h;m.w+=s*f*(dy*x-dx*y)/h/h}}
    for(const b of B){if(b===S.grab||b.two)continue;if(b.sky){sky(b,dt);continue}if(b.sink){sink(b,dt);continue}
      if(!b.in){const[tx,ty]=tray(b);b.vx+=((tx-b.x)*90-b.vx*13)*dt;b.vy+=((ty-b.y)*90-b.vy*13)*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;continue}
      const to=R(b.ring);b.vr+=((to-b.r)*b.k*b.k-2*b.z*b.k*b.vr)*dt;b.r+=b.vr*dt;const calm=Math.min(1,dt*.9);b.w+=(slow(b.r)-b.w)*calm;if(b.to!=null){let d=b.to-b.th;d-=Math.round(d/TAU)*TAU;b.th+=d*Math.min(1,dt*2.6);if(Math.abs(d)<.04)b.to=null} // one that was clicked in flies round to a place of its own
      const kick=Math.abs(b.w)>slow(b.r)*3;b.th+=b.w*dt*(kick?1:S.ts);[b.x,b.y]=out(b.r,b.th)}
    apart(2);crowd(dt);
  }
  function frame(now){S.raf=requestAnimationFrame(frame);let dt=Math.min(.05,(now-(S.last||now))/1000);S.last=now;S.dt=dt*1000;if(!edit&&document.body.classList.contains('locked')&&!document.getElementById('subp').hidden)return;if(S.dive){dive(dt);B.forEach(put);draw();return}if(S.end){finale(dt);B.forEach(put);draw();return}if(S.cam)camera(dt);for(let n=Math.ceil(dt/.012);n>0&&dt;n--)step(dt/Math.ceil(dt/.012));B.forEach(put);draw()}
  /* putting a subject on a ring: the nearest one; whoever is there moves to the place it came from, or the nearest that's free */
  const nearest=r=>{let m=0;for(let i=1;i<N;i++)if(Math.abs(R(i)-r)<Math.abs(R(m)-r))m=i;return m};
  function settle(b,ring,bounce){part(b);const was=b.in?b.ring:-1;{const p=[...pairs()].find(x=>x.ring===ring);if(p){const used=new Set(B.filter(x=>x.in&&x!==b).map(x=>x.ring));ring=[...Array(N).keys()].filter(i=>!used.has(i)).sort((x,y)=>Math.abs(x-ring)-Math.abs(y-ring))[0]}}const q=B.find(x=>x!==b&&x.in&&x.ring===ring);b.in=true;b.ring=ring;if(q){const used=new Set(B.filter(x=>x.in&&x!==q).map(x=>x.ring));q.ring=was>=0&&!used.has(was)?was:[...Array(N).keys()].filter(i=>!used.has(i)).sort((x,y)=>Math.abs(x-ring)-Math.abs(y-ring))[0];q.k=3.4;q.z=.5}
    b.k=bounce?11:3.6;b.z=bounce?.2:.26;if(self.buzz)self.buzz('tap');S.pulse.push({r:R(ring),a:1});b.a.classList.remove('out');keep()}
  const state=b=>{if(edit)b.a.setAttribute('aria-pressed',b.in)};
  function toggle(b){if(b.sky||S.end)return;b.sink=0;if(b.in){part(b);b.in=false;b.ring=-1;b.vx=b.vy=0;b.a.classList.add('out');if(b.flip){b.flip=false;b.a.classList.remove('flip')}}else{const used=new Set(B.filter(x=>x.in).map(x=>x.ring)),r=[...Array(N).keys()].find(i=>!used.has(i));[b.r,b.th]=back(b.x,b.y);b.vr=0;b.w=slow(R(r));b.to=-1.15+b.slot*2.4;settle(b,r,true)}changed(b)}
  function changed(b){state(b);if(edit){b.in?o.set.add(b.id):o.set.delete(b.id);o.change&&o.change();say(b.a.textContent+(b.in?' in your menu':' taken out'))}if(still)rest()}
  const rest=()=>{for(const b of B){if(b.in){b.r=R(b.ring);[b.x,b.y]=out(b.r,b.th)}else[b.x,b.y]=tray(b)}apart(60);B.forEach(put);draw()};
  const go=b=>{if(!still&&!edit){if(S.dive||b.sky||S.end||S.mih)return;S.cam=null;S.grab=null;S.dive={b,p:0,q:5,al:1,x:b.x,y:b.y,R1:S.R1};hm.classList.add('diving');b.a.classList.add('to');return}const r=b.a.getBoundingClientRect();o.open(b.id,{clientX:r.left+r.width/2,clientY:r.top+r.height/2})};
  let moved=0;
  B.forEach(b=>{state(b);
    b.a.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.button)return;e.preventDefault();e.stopPropagation();if(moved>6&&e.detail){moved=0;return}edit?toggle(b):go(b)});
    b.a.addEventListener('dragstart',e=>e.preventDefault());
    b.a.addEventListener('keydown',e=>{if(!b.in||b.sky||!/^Arrow(Up|Down)$/.test(e.key))return;e.preventDefault();settle(b,Math.max(0,Math.min(N-1,b.ring+(e.key==='ArrowUp'?1:-1))));if(still)rest();say('Orbit '+(b.ring+1)+' of '+N)});
    if(still)return;
    b.a.addEventListener('pointerdown',e=>{if(e.button||e.pointerType==='touch'||b.sky||S.dive||S.end||S.mih)return;moved=0;b.lure=null;b.sink=0;b.to=null;b.a.setPointerCapture(e.pointerId);const h=hm.getBoundingClientRect(),ox=e.clientX-h.left-b.x,oy=e.clientY-h.top-b.y,sx=e.clientX,sy=e.clientY;let tr=[];
      const mv=ev=>{moved=Math.max(moved,Math.hypot(ev.clientX-sx,ev.clientY-sy));if(moved<=6)return;if(S.grab!==b){part(b);S.grab=b;hm.classList.add('dragging');b.a.classList.add('held')}
        b.x=Math.max(8,Math.min(S.W-30,ev.clientX-h.left-ox));b.y=Math.max(20,Math.min(S.L-20,ev.clientY-h.top-oy));tr.push([performance.now(),b.x,b.y]);tr=tr.slice(-6);const[r]=back(b.x,b.y);S.gone=edit&&r>S.R1*1.22;const[br,bt]=back(b.x,b.y),bu=Math.cos(bt)*br,bv=Math.sin(bt)*br,far=x=>x.two?Math.max(0,Math.hypot(bu-Math.cos(x.two.th)*x.two.r,bv-Math.sin(x.two.th)*x.two.r)-x.two.rad-34):Math.hypot(x.x-b.x,x.y-b.y)-46; // anywhere inside a group's circle will do, and it comes before the star
        S.mate=S.gone?null:B.filter(x=>x!==b&&x.in&&!x.sky&&!x.sink&&far(x)<=0).sort((x,y)=>(y.two?1:0)-(x.two?1:0)||far(x)-far(y))[0]||null;S.drop=!S.mate&&Math.hypot(b.x-S.cx,b.y-S.sy)<S.star+18;S.aim=S.drop||S.gone?-1:S.mate?S.mate.ring:nearest(r)};
      const up=()=>{b.a.removeEventListener('pointermove',mv);b.a.removeEventListener('pointerup',up);b.a.removeEventListener('pointercancel',up);if(S.grab!==b)return;S.grab=null;hm.classList.remove('dragging');b.a.classList.remove('held');if(S.drop){S.drop=false;fall(b);return}
        if(S.mate){const q=S.mate,had=b.in;S.mate=null;b.r=back(b.x,b.y)[0];b.th=back(b.x,b.y)[1];const G=join(b,q);if(self.buzz)self.buzz('done');say(b.a.textContent+' joins '+q.a.textContent+(G?', '+G.m.length+' together':''));if(!had)changed(b);return}
        const f=tr[0],z=tr[tr.length-1],dt=f&&z&&performance.now()-z[0]<80?Math.max(.016,(z[0]-f[0])/1000):0,vx=dt?(z[1]-f[1])/dt:0,vy=dt?(z[2]-f[2])/dt:0;
        if(S.gone){S.gone=false;const was=b.in;b.in=false;b.ring=-1;b.vx=vx*.3;b.vy=vy*.3;b.a.classList.add('out');if(was)changed(b);return}
        const had=b.in,[r,th]=back(b.x,b.y),[r2,th2]=back(b.x+vx*.05,b.y+vy*.05);b.r=r;b.th=th;b.vr=Math.max(-700,Math.min(700,(r2-r)/.05*.7));let dth=th2-th;dth-=Math.round(dth/TAU)*TAU;b.w=Math.max(-2.4,Math.min(2.4,dth/.05*.5))||slow(r);settle(b,nearest(r+b.vr*.12),edit&&!had);if(!had)changed(b)};
      b.a.addEventListener('pointermove',mv);b.a.addEventListener('pointerup',up);b.a.addEventListener('pointercancel',up)})});
  const mv=e=>{const h=hm.getBoundingClientRect();S.px=e.clientX-h.left;S.py=e.clientY-h.top},lv=()=>{S.px=S.py=-1e4},vis=()=>{cancelAnimationFrame(S.raf);S.last=0;if(!still&&!document.hidden)S.raf=requestAnimationFrame(frame)};
  if(!still){
    hm.addEventListener('pointerdown',e=>{if(e.button||e.pointerType==='touch'||S.dive||S.hv||S.mih||!S.end&&e.target.closest('.ob-s'))return;if(S.end){reset();return}e.preventDefault();const h=hm.getBoundingClientRect(),at=ev=>back(ev.clientX-h.left,ev.clientY-h.top),wrap=d=>d-Math.round(d/TAU)*TAU;let[r,th]=at(e),tr=[],sum=0;if(r<8)return;
      const was=S.spin,t0=performance.now();S.hand=true;S.wt=0;S.ext=0;S.spin=0;hm.setPointerCapture(e.pointerId);hm.classList.add('dragging');for(const b of B){b.to=null}
      let lx=e.clientX,ly=e.clientY,dir=null;const m=ev=>{const l=ev.getCoalescedEvents?ev.getCoalescedEvents():[];for(const q of l.length?l:[ev])one(q)},one=ev=>{if(!S.hand)return;{const x=ev.clientX-lx,y=ev.clientY-ly;if(Math.hypot(x,y)>7){const n=Math.atan2(y,x);if(dir!=null){const t=wrap(n-dir);if(Math.abs(t)<2.3){loop(t);if(Math.abs(t)>.002)S.wt=performance.now()}}dir=n;lx=ev.clientX;ly=ev.clientY}}const[r2,t2]=at(ev);if(r2<14)return;const d=wrap(t2-th);th=t2;spin(d);if(Math.abs(d)>.002)S.wt=performance.now();wind(Math.max(-.6,Math.min(.6,d)));sum+=d;tr.push([performance.now(),sum]);tr=tr.slice(-7)},u=()=>{hm.removeEventListener('pointermove',m);hm.removeEventListener('pointerup',u);hm.removeEventListener('pointercancel',u);if(!S.hand)return;S.hand=false;hm.classList.remove('dragging');const f=tr[0],z=tr[tr.length-1];if(f&&z!==f&&performance.now()-z[0]<90){let k=Math.max(-8.5,Math.min(8.5,(z[1]-f[1])/Math.max(.016,(z[0]-f[0])/1000)));const old=was*Math.exp((t0-performance.now())/1500);if(k*old>0)k+=old*.72;if(k*(S.ext||0)>0)k+=S.ext;S.spin=k;if(!edit&&Math.abs(k)>5)call()}};
      hm.addEventListener('pointermove',m);hm.addEventListener('pointerup',u);hm.addEventListener('pointercancel',u)});
    if(!edit)document.addEventListener('keydown',S.key=e=>{if(e.key!=='F8'||e.repeat||e.ctrlKey||e.altKey||e.metaKey||!hm.clientWidth||document.body.classList.contains('locked'))return;e.preventDefault();away(1)}); // to show it to somebody
    hm.addEventListener('pointermove',mv,{passive:true});hm.addEventListener('pointerleave',lv);document.addEventListener('visibilitychange',vis)}
  const ro=new ResizeObserver(size),mo=new MutationObserver(()=>{colors();draw()});colors();size();ro.observe(hm);mo.observe(document.documentElement,{attributes:true,attributeFilter:['class']});if(document.fonts)document.fonts.ready.then(()=>{B.forEach(b=>b.wd=b.a.offsetWidth)});vis();
  const me={state(){const h=hm.getBoundingClientRect(),m={};for(const b of B)if(b.in)m[b.id]={th:b.th,q:b.r/S.R1,ring:b.ring};return{cx:S.cx+h.left,cy:S.cy+h.top,R1:S.R1,B:m}},all(){let i=0;for(const b of B)if(!b.in)still?toggle(b):setTimeout(()=>{if(!b.in&&live.has(me))toggle(b)},90*i++)},focus:()=>B[0]&&B[0].a.focus({preventScroll:true}),stop(){cancelAnimationFrame(S.raf);if(self.Hole){if(S.end||S.hv)Hole.stop();Hole.right()}ro.disconnect();mo.disconnect();document.removeEventListener('visibilitychange',vis);if(S.key)document.removeEventListener('keydown',S.key);live.delete(me)}};live.add(me);return me;
}
/* a tick under a dragging finger on an iPhone. Safari has no vibration, but its switches tick when a finger drags their thumb over the
   middle. So a very wide, unseen one lies over the dial, and for each tick it is moved so that the finger, where it is, has crossed over
   (the idea is from github.com/ilyassesalama/vibration, MIT). Nothing elsewhere */
function slide(hm){
  if(navigator.vibrate||!('switch' in HTMLInputElement.prototype)||!CSS.supports('-webkit-touch-callout','none'))return null;
  const box=el('div','wh-s'),i=el('input');box.setAttribute('aria-hidden','true');i.type='checkbox';i.setAttribute('switch','');i.tabIndex=-1;box.append(i);hm.append(box);const Wd=4000;let x=0,side=.25,due=false,down=false;
  const lay=()=>{i.style.left=(x-box.getBoundingClientRect().left-Wd*side)+'px'},at=e=>{x=e.touches[0].clientX;if(due){due=false;side=side<.5?.75:.25}lay()};
  addEventListener('touchstart',e=>{if(!box.isConnected||!box.contains(e.target)||e.touches.length>1)return;down=true;side=.25;due=false;at(e)},{capture:true,passive:true});
  hm.addEventListener('touchmove',e=>{if(down&&e.touches.length)at(e)},{passive:true});const up=()=>{if(!down)return;down=false;due=false;i.style.display='none';setTimeout(()=>{i.style.display='';side=.25;i.style.left=-Wd*.25+innerWidth/2+'px'},280)};hm.addEventListener('touchend',up);hm.addEventListener('touchcancel',up);i.style.left=-Wd*.25+innerWidth/2+'px';
  return{el:box,tick(){let ok=true;try{ok=localStorage.getItem('hscqb.buzz')!=='0'}catch(_){}if(!down)return false;if(ok)due=true;return true}};
}
/* phones and tablets: big names scrolling under a lens. The lens holds its own copy of the list, a little larger, moved with the scroll */
function list(box,subs,o){
  const row=s=>`<span>${s.name}${s.beta?'<span class="tag beta">Beta</span>':''}</span>`,hm=el('div','wh',`<svg class="wh-d" aria-hidden="true"></svg><ul class="wh-l">${subs.map(s=>`<li><a href="./#${s.id}" data-id="${s.id}">${s.name}${s.beta?'<span class="tag beta">Beta</span>':''}</a></li>`).join('')}</ul><div class="wh-g" aria-hidden="true"><div>${subs.map(row).join('')}</div></div><button type="button" class="btn primary wh-go"></button>`);box.replaceChildren(hm);
  const l=hm.querySelector('.wh-l'),dr=hm.firstChild,inn=hm.querySelector('.wh-g>div'),go=hm.querySelector('.wh-go'),A=[...l.querySelectorAll('a')];let cur=-1,h=80,q=0,D={R:900,x:60};
  const buzz=k=>{if(k||!hap||!hap.tick())self.buzz&&self.buzz(k||'tick')};let hap=null;
  const look=()=>{q=0;const y=l.scrollTop;inn.style.transform=`translate3d(0,${(-y).toFixed(1)}px,0)`;A.forEach((a,j)=>{const d=j*h-y;if(Math.abs(d)<innerHeight*.7)a.style.setProperty('--x',(D.x-D.R+Math.sqrt(Math.max(0,D.R*D.R-d*d))).toFixed(1)+'px')});const i=Math.max(0,Math.min(A.length-1,Math.round(y/h)));if(i!==cur){if(cur>=0)buzz();cur=i;A.forEach((a,j)=>a.classList.toggle('on',j===i));go.textContent='Open '+subs[i].name;try{sessionStorage.setItem('hscqb.homeat',subs[i].id)}catch(_){}}};
  const size=()=>{
    h=l.querySelector('li').offsetHeight||80;const W=hm.clientWidth,H=hm.clientHeight-92,cy=H/2;D={R:Math.max(H*1.02,W*1.1),x:Math.min(74,W*.17)};hm.style.setProperty('--x0',D.x+'px');
    // circles about a point off the left edge; the rim the names stand on is the blue one. Near the point, the rosette of the big screen
    const cx=D.x-20-D.R;let s='';for(let i=0;i<9;i++)s+=`<circle cx="${cx}" cy="${cy}" r="${(D.R+(i-3)*W*.115*(1+i*.05)).toFixed(1)}"${i===3?' class="a"':''}/>`;
    dr.innerHTML=s;look()};l.addEventListener('scroll',()=>{if(!q)q=requestAnimationFrame(look)},{passive:true});
  const open=(id,t)=>{const r=t.getBoundingClientRect();if(t!==go)buzz('go');o.open(id,{clientX:r.left+r.width/2,clientY:r.top+r.height/2})};
  l.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;e.preventDefault();e.stopPropagation();open(a.dataset.id,a)});go.onclick=()=>open(subs[cur].id,go);
  /* the finger turns it, not the browser's own scrolling: a phone lets a page vibrate only after a touch that isn't a scroll, and an iPhone
     only while a finger drags one of its switches (see slide()). Let go, it runs on and stops on a name */
  const mine=matchMedia('(pointer:coarse)').matches;if(mine){hm.classList.add('turn');hap=slide(hm);let id=null,y0=0,s0=0,far=0,tr=[],raf=0;const stopRun=()=>{cancelAnimationFrame(raf);raf=0},max=()=>(A.length-1)*h,set=v=>{l.scrollTop=v;look()};
    const pad=hap?hap.el:l;pad.addEventListener('touchstart',e=>{if(e.touches.length>1)return;stopRun();const t=e.touches[0];id=t.identifier;y0=t.clientY;s0=l.scrollTop;far=0;tr=[[performance.now(),y0]]},{passive:true});
    pad.addEventListener('touchmove',e=>{const t=[...e.touches].find(x=>x.identifier===id);if(!t)return;if(!hap&&e.cancelable)e.preventDefault();far=Math.max(far,Math.abs(t.clientY-y0));if(far<5)return;let v=s0+y0-t.clientY;if(v<0)v*=.35;else if(v>max())v=max()+(v-max())*.35;set(v);tr.push([performance.now(),t.clientY]);tr=tr.slice(-6)},{passive:false});
    const end=e=>{if(id==null||[...e.touches].some(x=>x.identifier===id))return;id=null;if(far<8){if(e.type!=='touchend')return;const t=e.changedTouches[0],a=A.find(x=>{const r=x.parentNode.getBoundingClientRect();return t.clientY>=r.top&&t.clientY<r.bottom});if(a){if(e.cancelable)e.preventDefault();open(a.dataset.id,a)}return}
      const f=tr[0],z=tr[tr.length-1],v=performance.now()-z[0]<70&&z[0]>f[0]?-(z[1]-f[1])/(z[0]-f[0]):0,from=l.scrollTop,to=Math.max(0,Math.min(max(),Math.round((from+v*260)/h)*h)),T=Math.max(180,Math.min(900,Math.abs(to-from)*2.1)),t0=performance.now();const go=n=>{const p=Math.min(1,(n-t0)/T);set(from+(to-from)*(1-Math.pow(1-p,3)));raf=p<1?requestAnimationFrame(go):0};raf=requestAnimationFrame(go)};
    pad.addEventListener('touchend',end);pad.addEventListener('touchcancel',end)}
  A.forEach((a,i)=>a.addEventListener('focus',()=>{l.scrollTop=i*h}));
  let at=-1;try{at=subs.findIndex(s=>s.id===sessionStorage.getItem('hscqb.homeat'))}catch(_){}if(at<0)at=Math.floor((subs.length-1)/2);const ro=new ResizeObserver(size);size();l.scrollTop=at*h;look();ro.observe(hm);const me={stop(){ro.disconnect();live.delete(me)}};live.add(me);return me;
}
const small=()=>!matchMedia('(hover:hover) and (pointer:fine)').matches||innerWidth<761;
let shown=null;
function show(box,subs,o){
  stop();const put=()=>{const s=small();box.classList.toggle('is-list',s);const from=Home.next;Home.next=null;return s?list(box,subs,o):orbits(box,subs,{...o,from})};let was=small(),now=put();
  const rs=()=>{if(small()!==was){was=small();now.stop();now=put()}};addEventListener('resize',rs);shown={stop(){removeEventListener('resize',rs);now.stop()},state:()=>now.state?now.state():null};
}
function stop(){if(shown){shown.stop();shown=null}}
self.Home={show,stop,small,next:null,state:()=>shown?shown.state():null,pick:(box,subs,set,o)=>orbits(box,subs,{...o,edit:true,set})};
})();
