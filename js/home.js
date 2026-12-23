/* HSC Question Bank · the home page: a soft orb that breathes and sends out ripples, with the student's subjects slowly circling it.
   A click opens a subject; on a computer resting the pointer on one for a moment does too (a ring fills as it goes). The orbit waits
   while the pointer or the keyboard is on a subject. With less motion, on phones, tablets and light graphics it is one still picture.
   Home.show(box, subjects, {hue, open, still}) and Home.stop(); nothing runs while the page is hidden. */
(function(){
'use strict';
const TAU=Math.PI*2,DWELL=750,TURN=95e3;let on=null;
function show(box,subs,o){
  stop();box.innerHTML='<div class="hm"><canvas aria-hidden="true"></canvas><h1 class="hm-h" tabindex="-1">Pick a<br>subject</h1><ul class="hm-l">'+subs.map(s=>`<li style="--h:${o.hue[s.id]||205}"><a href="./#${s.id}" data-id="${s.id}"><svg class="hm-r" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48.5"/></svg><svg class="hm-i" aria-hidden="true"><use href="#${s.icon}"/></svg><span>${s.name}</span></a></li>`).join('')+'</ul></div>';
  const hm=box.firstChild,cv=hm.querySelector('canvas'),g=cv.getContext('2d'),li=[...hm.querySelectorAll('li')],n=li.length,dark=()=>document.documentElement.classList.contains('dark');
  const S={raf:0,ang:-Math.PI/2,spd:1,last:0,t:8,hov:null,amp:0,hue:205,mix:0,moved:0,since:performance.now(),dw:0,w:0};on=S;
  const size=()=>{S.w=hm.clientWidth;const k=Math.min(devicePixelRatio||1,2);cv.width=cv.height=Math.round(S.w*k);g.setTransform(k,0,0,k,0,0);S.R=S.w/2;S.b=Math.max(64,Math.min(108,S.w*(S.w<480?.212:.158),TAU*S.R*.74/Math.max(n,1)*.8));S.orb=S.R*(S.w<480?.3:.33);S.ring=S.R-S.b/2-6;hm.style.setProperty('--b',S.b.toFixed(1)+'px');place();paint()};
  const place=()=>li.forEach((e,i)=>{const a=S.ang+i/n*TAU;e.style.transform=`translate(${(S.R+Math.cos(a)*S.ring-S.b/2).toFixed(2)}px,${(S.R+Math.sin(a)*S.ring-S.b/2).toFixed(2)}px)`});
  function blob(r,amp,p,seed){g.beginPath();for(let i=0;i<=72;i++){const a=i/72*TAU,d=r*(1+amp*(Math.sin(a*2+p+seed)*.5+Math.sin(a*3-p*1.3+seed*2)*.32+Math.sin(a*5+p*.7-seed)*.18));const x=S.R+Math.cos(a)*d,y=S.R+Math.sin(a)*d;i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath()}
  function paint(){
    const t=S.t,D=dark(),h=205+(S.hue-205)*S.mix,R=S.R,r=S.orb*(1+.025*Math.sin(t*1.1)+S.amp*.05);g.clearRect(0,0,S.w,S.w);
    for(let i=0;i<4;i++){const k=(t*.11+i/4)%1,rr=r*1.05+(R-S.b*.1-r)*k;g.beginPath();g.arc(R,R,rr,0,TAU);g.lineWidth=1+1.6*(1-k);g.strokeStyle=`hsla(${h+k*30},${D?80:75}%,${D?66:48}%,${(Math.sin(Math.PI*Math.min(1,k*1.25))*(1-k)*(D?.5:.42)*(1+S.amp*.6)).toFixed(3)})`;g.stroke()}
    const gl=g.createRadialGradient(R,R,r*.6,R,R,r*2.1);gl.addColorStop(0,`hsla(${h},90%,${D?55:62}%,${D?.42:.36})`);gl.addColorStop(1,`hsla(${h+40},90%,60%,0)`);g.fillStyle=gl;g.beginPath();g.arc(R,R,r*2.1,0,TAU);g.fill();
    [[1.24,.11,.55,.16,42],[1.14,.09,-.7,.24,18],[1.06,.07,.9,.34,-12]].forEach(([k,a,s,al,dh],i)=>{blob(r*k,a*(1+S.amp*1.4),t*s,i*2.1);g.fillStyle=`hsla(${h+dh},88%,${D?58:56}%,${al})`;g.fill()});
    blob(r,.028*(1+S.amp*2),t*.8,1);const c=g.createLinearGradient(R-r,R-r,R+r*.8,R+r);c.addColorStop(0,`hsl(${h},86%,40%)`);c.addColorStop(.6,`hsl(${h+18},80%,36%)`);c.addColorStop(1,`hsl(${h+52},66%,40%)`);g.fillStyle=c;g.fill();
    g.save();g.clip();const x=R+Math.cos(t*.5)*r*.35,y=R-r*.5+Math.sin(t*.7)*r*.12,l=g.createRadialGradient(x,y,0,x,y,r*1.05);l.addColorStop(0,'rgba(255,255,255,.3)');l.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=l;g.fillRect(R-r*1.3,R-r*1.3,r*2.6,r*2.6);g.restore();
    g.beginPath();g.arc(R,R,r*.985,Math.PI*1.08,Math.PI*1.62);g.lineWidth=1.4;g.strokeStyle='rgba(255,255,255,.45)';g.lineCap='round';g.stroke();
  }
  function frame(now){
    S.raf=requestAnimationFrame(frame);const dt=Math.min(60,now-(S.last||now));S.last=now;S.t+=dt/1000;const busy=!!S.hov||hm.contains(document.activeElement)&&document.activeElement.matches(':focus-visible')&&document.activeElement.tagName==='A';
    const ease=(k,to,v)=>k+(to-k)*Math.min(1,dt*v);S.spd=ease(S.spd,busy?0:1,.006);S.amp=ease(S.amp,busy?1:0,.005);S.mix=ease(S.mix,S.hov?1:0,.006);S.ang+=dt/TURN*TAU*S.spd;if(S.spd>.002)place();paint();
  }
  const go=(a,e)=>{const r=a.getBoundingClientRect();clearTimeout(S.dw);o.open(a.dataset.id,{clientX:r.left+r.width/2,clientY:r.top+r.height/2})};
  hm.addEventListener('click',e=>{const a=e.target.closest('a');if(!a||e.button||e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();e.stopPropagation();go(a)});
  if(!o.still){
    // only a pointer that is really moving counts: not a subject drifting under one that is resting, nor one there as the page opened
    addEventListener('pointermove',S.mv=e=>{S.moved=performance.now()},{passive:true});
    li.forEach(e=>{const a=e.firstChild;a.addEventListener('pointerenter',ev=>{if(ev.pointerType!=='mouse')return;S.hov=a;S.hue=o.hue[a.dataset.id]||205;const t=performance.now();if(t-S.since<700||t-S.moved>250)return;a.classList.add('go');S.dw=setTimeout(()=>{if(S.hov===a&&on===S)go(a)},DWELL)});
      a.addEventListener('pointerleave',()=>{clearTimeout(S.dw);a.classList.remove('go');if(S.hov===a)S.hov=null})});
    document.addEventListener('visibilitychange',S.vis=()=>{cancelAnimationFrame(S.raf);S.last=0;if(!document.hidden&&on===S)S.raf=requestAnimationFrame(frame)});
  }
  S.ro=new ResizeObserver(size);S.ro.observe(hm);S.mo=new MutationObserver(()=>paint());S.mo.observe(document.documentElement,{attributes:true,attributeFilter:['class']});size();
  if(!o.still&&!document.hidden)S.raf=requestAnimationFrame(frame);return hm;
}
function stop(){if(!on)return;cancelAnimationFrame(on.raf);clearTimeout(on.dw);on.ro.disconnect();on.mo.disconnect();if(on.mv)removeEventListener('pointermove',on.mv);if(on.vis)document.removeEventListener('visibilitychange',on.vis);on=null}
self.Home={show,stop};
})();
