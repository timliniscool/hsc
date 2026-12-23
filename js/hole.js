/* HSC Question Bank · the end of the two stars (js/home.js finale()). While they wind in, the page turns to mother-of-pearl. Then the hole
   takes all of it, not only the orbits: the letters of the name and the buttons one by one, each on a string that stretches and snaps,
   and the page itself, which pulls away from the edges of the window in strands like melted cheese, with holes opening in it.
   Hole.start(hm, star) · frame({t, pearl, turn, take 0-1, x, y, done}) each frame · stop() puts everything back */
(function(){
'use strict';
const TAU=Math.PI*2,cl=x=>Math.max(0,Math.min(1,x)),ease=x=>x*x*(3-2*x),el=(c,t)=>{const e=document.createElement(t||'div');e.className=c;e.setAttribute('aria-hidden','true');return e};let N=null;
// a text in pieces that can go one by one; what it was is kept
function cut(e,by,was){was.push([e,e.innerHTML]);const go=n=>{for(const c of[...n.childNodes])if(c.nodeType===3){const f=document.createDocumentFragment();for(const w of c.nodeValue.split(by))if(w.trim()){const s=document.createElement('span');s.className='hl-c';s.textContent=w;f.append(s)}else f.append(w);c.replaceWith(f)}else if(c.nodeType===1)go(c)};go(e);return[...e.querySelectorAll('.hl-c')]}
function start(hm){
  stop();const p=el('ob-p');p.innerHTML='<i></i><b></b>';hm.prepend(p);N={hm,p,cv:null,L:null,was:[]};
}
function gather(x,y){ // everything on the page that is about to go
  const n=N,q=s=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'),l=[...q('.top .logo')];for(const e of q('.top .wm'))l.push(...cut(e,/(?:)/,n.was));l.push(...q('.top .modebtn'),...q('.top-r>*').filter(e=>e.offsetWidth>4));for(const e of q('.hm-t'))l.push(...cut(e,/(\s+)/,n.was));l.push(...q('.hm-f button'));
  const far=Math.hypot(innerWidth,innerHeight);n.L=l.map(e=>{const r=e.getBoundingClientRect(),X=r.left+r.width/2,Y=r.top+r.height/2;return{e,X,Y,w:r.width,s:Math.hypot(X-x,Y-y)/far*2.1+Math.random()*.7,d:1.9+Math.random()*.5,b:Math.random()<.5?-1:1}});const a=Math.min(...n.L.map(o=>o.s));for(const o of n.L){o.s-=a;o.e.style.willChange='transform'}
  const c=n.cv=el('hl-v','canvas'),k=n.k=Math.min(devicePixelRatio||1,1.5);c.width=innerWidth*k;c.height=innerHeight*k;document.body.append(c);n.g=c.getContext('2d');
  const m=17;n.str=[...Array(m)].map((_,i)=>({a:(i+.2+Math.random()*.6)/m*TAU,s:.5+Math.random()*.42,w:.6+Math.random()*.8}));n.gap=[...Array(26)].map((_,i)=>({a:i*2.4+Math.random()*.5,r:.3+.62*Math.sqrt((i+.5)/26),s:.12+Math.random()*.5,z:24+Math.random()*64}));n.f=[1,2,3,4].map(()=>Math.random()*TAU);
}
const edge=(a,x,y)=>{const c=Math.cos(a),s=Math.sin(a);return Math.min(c>0?(innerWidth-x)/c:c<0?-x/c:1e9,s>0?(innerHeight-y)/s:s<0?-y/s:1e9)};
function frame(o){
  const n=N;if(!n)return;const st=n.p.style;st.opacity=o.pearl;st.setProperty('--a',o.turn.toFixed(3)+'rad');st.setProperty('--x',(o.x/innerWidth*100).toFixed(1)+'%');st.setProperty('--y',(o.y/innerHeight*100).toFixed(1)+'%');
  if(o.t<0)return;if(!n.L)gather(o.x,o.y);const g=n.g,x=o.x,y=o.y,W=innerWidth,H=innerHeight;g.setTransform(n.k,0,0,n.k,0,0);g.clearRect(0,0,W,H);g.lineJoin='round';
  const p=o.take;if(p>0){
    const f=n.f,far=[],M=2400,rr=a=>{const w=.42*Math.sin(3*a+f[0])+.33*Math.sin(5*a+f[1])+.25*Math.sin(9*a+f[2]);return Math.pow(1-Math.pow(p,1.7),1+.75*w)};
    for(let i=0;i<M;i++){const a=i/M*TAU,d=edge(a,x,y)+6;let k=rr(a);for(const s of n.str){let u=a-s.a;u-=Math.round(u/TAU)*TAU;const live=p<s.s,b=(live?.2*Math.pow(1-p/s.s,1.4)+.0045:.0045+.03*cl((p-s.s)/.1))*s.w,h=live?1.03:Math.max(0,1-Math.pow(cl((p-s.s)/.13),.6)),m=1/(1+Math.pow(u/b,2)); // a strand holds on to the edge, thinner and thinner, and then lets go
        if(h>k)k+=(h-k)*m}
      const r=d*k,t=a+1.15*(1-k)*(1-.3*p);far.push([x+Math.cos(t)*r,y+Math.sin(t)*r])}
    const out=()=>{far.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath()},K=Math.pow(1-Math.pow(p,1.7),1),holes=()=>{for(const h of n.gap){const b=cl((p-h.s)/.4);if(b<=0)continue;const R=edge(h.a,x,y)*h.r*K,t=h.a+1.15*(1-K),z=h.z*Math.pow(b,.7)*Math.min(1,K*1.15),X=x+Math.cos(t)*R,Y=y+Math.sin(t)*R,l=z*(1+1.5*p);if(R<l*1.15+118*Math.min(1,K*1.6)||z<2)continue;g.moveTo(X+Math.cos(t)*l,Y+Math.sin(t)*l);g.ellipse(X,Y,l,z*(1-.45*p),t,0,TAU)}};
    g.save();g.beginPath();out();g.clip();for(const[w,al,c]of[[15,.16,o.lit],[7,.3,o.lit],[1.6,1,o.line]]){g.globalAlpha=al;g.strokeStyle=c;g.lineWidth=w;g.beginPath();out();holes();g.stroke()}g.restore();g.globalAlpha=1;
    g.fillStyle=o.dark?'#000':'#140b22';g.beginPath();g.rect(-9,-9,W+18,H+18);out();g.fill('evenodd');g.beginPath();holes();g.fill();}
  // each piece, and the string it is on
  for(const q of n.L){const u=cl((o.t-q.s)/q.d);if(u<=0){continue}const e=Math.pow(u,2.7),vx=q.X-x,vy=q.Y-y,w=q.b*.12+1.25*e,c=Math.cos(w*e),s=Math.sin(w*e),X=x+(vx*c-vy*s)*(1-e),Y=y+(vx*s+vy*c)*(1-e),d=Math.atan2(y-Y,x-X)*180/Math.PI,a=(1+3.6*e)*Math.pow(1-e,.55),b=Math.pow(1-e,1.1)/(1+2.2*e);
    if(e>.985){q.e.style.visibility='hidden';continue}q.e.style.transform=`translate(${(X-q.X).toFixed(1)}px,${(Y-q.Y).toFixed(1)}px) rotate(${d.toFixed(1)}deg) scale(${a.toFixed(3)},${b.toFixed(3)}) rotate(${(-d).toFixed(1)}deg)`;
    const L=Math.hypot(X-q.X,Y-q.Y);if(L<3)continue;const z=cl((u-.62)/.2),x0=q.X+(X-q.X)*ease(z),y0=q.Y+(Y-q.Y)*ease(z);if(z>=1)continue;const w0=Math.min(9,q.w*.35)*(1-z),wm=Math.max(.5,3.2-L*.012),mx=(x0+X)/2,my=(y0+Y)/2+Math.min(46,L*.16)*(1-z),nx=-(Y-y0)/(L||1),ny=(X-x0)/(L||1);g.fillStyle=o.line;g.globalAlpha=.8;g.beginPath();g.moveTo(x0+nx*w0,y0+ny*w0);g.quadraticCurveTo(mx+nx*wm*.3,my+ny*wm*.3,X+nx*2.4*b,Y+ny*2.4*b);g.lineTo(X-nx*2.4*b,Y-ny*2.4*b);g.quadraticCurveTo(mx-nx*wm*.3,my-ny*wm*.3,x0-nx*w0,y0-ny*w0);g.fill()}
  // all gone: one point of light, and then not even that
  if(o.done>0&&o.done<1){const k=1-o.done;g.globalAlpha=1;g.fillStyle='#f3e8ff';g.beginPath();g.arc(x,y,3.4*k,0,TAU);g.fill();g.globalAlpha=.7*k;g.beginPath();g.ellipse(x,y,150*k*k,1.1,-.13,0,TAU);g.fill()}g.globalAlpha=1;
}
function stop(){const n=N;if(!n)return;N=null;if(n.L)for(const q of n.L){q.e.style.transform=q.e.style.visibility=q.e.style.willChange='';if(!q.e.getAttribute('style'))q.e.removeAttribute('style')}for(const[e,h]of n.was)e.innerHTML=h;const f=e=>{e.animate([{opacity:getComputedStyle(e).opacity},{opacity:0}],{duration:260,fill:'forwards'}).onfinish=()=>e.remove()};f(n.p);if(n.cv)f(n.cv)}
self.Hole={start,frame,stop};
})();
