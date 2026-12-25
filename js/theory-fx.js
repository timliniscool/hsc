/* HSC Question Bank · the theory, alive. On computers (a fine pointer, no reduced motion): a 3D scene on each module
   card, lessons that rise in as they're read, section summaries that write themselves in, diagrams that tilt and
   open full-size. On every device: blanks to fill in (kept per lesson), a reading bar and the lesson's contents.
   Phones and iPads get no motion at all. */
(function(){
'use strict';
const body=document.body,FX=body.classList.contains('fx-pc')&&!body.classList.contains('reduce')&&document.documentElement.dataset.gfx!=='low'&&'IntersectionObserver' in self;
if(FX)body.classList.add('th-fx');
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim()||'#0ea5e9';

/* ---------- 3D scenes on the module cards ---------- */
function scene(cv,kind){
  const ctx=cv.getContext('2d');let W=0,H=0,t=0,on=false,raf=0,last=0,dy=0,dx=0,vy=0,drag=null;
  cv.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY,dy,dx];cv.setPointerCapture(e.pointerId);cv.classList.add('grab')});
  cv.addEventListener('pointermove',e=>{if(!drag)return;const ny=drag[2]+(e.clientX-drag[0])*.012;vy=ny-dy;dy=ny;dx=Math.max(-.9,Math.min(.9,drag[3]+(e.clientY-drag[1])*.01))});
  cv.addEventListener('pointerup',()=>{drag=null;cv.classList.remove('grab')});
  const size=()=>{const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;cv.width=W*d;cv.height=H*d;ctx.setTransform(d,0,0,d,0,0)};
  const P=(x,y,z,ry,rx)=>{ry+=dy;rx+=dx;const cy=Math.cos(ry),sy=Math.sin(ry),cx=Math.cos(rx),sx=Math.sin(rx);let X=x*cy+z*sy,Z=-x*sy+z*cy,Y=y*cx-Z*sx;Z=y*sx+Z*cx;const f=260/(260+Z);return[W/2+X*f,H/2+Y*f,f,Z]};
  const line=(pts,col,w)=>{ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke()};
  const ball=(p,r,c1,c2)=>{const g=ctx.createRadialGradient(p[0]-r*.35,p[1]-r*.35,r*.1,p[0],p[1],r);g.addColorStop(0,c1);g.addColorStop(1,c2);ctx.fillStyle=g;ctx.beginPath();ctx.arc(p[0],p[1],r,0,7);ctx.fill()};
  const A=css('--accent'),dark=document.documentElement.classList.contains('dark'),INK=dark?'rgba(237,236,231,.55)':'rgba(11,19,36,.35)',RED='#f97362';
  const draw={
    m5(){const ry=t*.25,rx=-.45;ball(P(0,0,0,ry,rx),26,'#9fd5f4','#0369a1');
      const orb=[];for(let a=0;a<=6.3;a+=.12)orb.push(P(Math.cos(a)*78,0,Math.sin(a)*78,ry,rx));line(orb,INK,1);
      const a=t*1.1,s=P(Math.cos(a)*78,0,Math.sin(a)*78,ry,rx);ball(s,5*s[2],'#fff',A);
      const tr=[];for(let k=0;k<14;k++){const b=a-k*.09;tr.push(P(Math.cos(b)*78,0,Math.sin(b)*78,ry,rx))}ctx.globalAlpha=.5;line(tr,A,2.5);ctx.globalAlpha=1},
    m6(){const ry=t*.35,rx=-.35,pts=[];for(let k=0;k<=160;k++){const s=k/160,a=s*6.28*4+t*2;pts.push(P(Math.cos(a)*26,(s-.5)*-120+0,Math.sin(a)*26,ry,rx).concat())}
      for(let i=-2;i<=2;i++){const a=P(i*28,-62,0,ry,rx),b=P(i*28,62,0,ry,rx);ctx.globalAlpha=.35;line([a,b],INK,1);ctx.globalAlpha=1}
      for(let k=1;k<pts.length;k++){ctx.globalAlpha=.25+.75*(pts[k][2]-.6);line([pts[k-1],pts[k]],A,2)}ctx.globalAlpha=1;const e=pts[pts.length-1];ball(e,5,'#fff',RED)},
    m7(){const ry=-.7+Math.sin(t*.3)*.25,rx=-.3,E=[],B=[];for(let k=0;k<=120;k++){const x=(k/120-.5)*200,ph=x*.07-t*3;E.push(P(x,Math.sin(ph)*-38,0,ry,rx));B.push(P(x,0,Math.sin(ph)*38,ry,rx))}
      line([P(-100,0,0,ry,rx),P(100,0,0,ry,rx)],INK,1);line(E,A,2.4);line(B,RED,2.4)},
    /* a free electron's wave function travelling in 3D: Re(psi) up, Im(psi) out of the page, so psi turns as a helix
       inside its |psi| envelope; the packet moves along x and spreads as it goes (dispersion) */
    m8(){const ry=-.55+Math.sin(t*.25)*.2,rx=-.32,T=(t*.16)%1,c=-110+T*220,sg=18+T*16,k=.32,am=40*Math.sqrt(18/sg),N=200,H=[],U=[],D=[];
      line([P(-120,0,0,ry,rx),P(120,0,0,ry,rx)],INK,1);
      for(let n=0;n<=N;n++){const x=-120+240*n/N,e=am*Math.exp(-((x-c)*(x-c))/(2*sg*sg)),ph=k*x-t*4-((x-c)*(x-c))*T*.004;
        H.push(P(x,-e*Math.cos(ph),e*Math.sin(ph),ry,rx));U.push(P(x,-e,0,ry,rx));D.push(P(x,e,0,ry,rx))}
      ctx.globalAlpha=.4;line(U,INK,1);line(D,INK,1);ctx.globalAlpha=1;
      for(let n=1;n<H.length;n++){ctx.globalAlpha=Math.max(.15,Math.min(1,.2+1.4*(H[n][2]-.75)));line([H[n-1],H[n]],A,2.2)}ctx.globalAlpha=1},
    // Music: a sound wave, a stave with notes going by, four strings, piano keys
    mwave(){const ry=-.55+Math.sin(t*.3)*.2,rx=-.35;for(let k=0;k<5;k++){const L=[];for(let i=0;i<=90;i++){const x=(i/90-.5)*220,e=Math.exp(-x*x/5200);L.push(P(x,Math.sin(x*.09*(1+k*.35)-t*(2+k*.4))*(34-k*5)*e,(k-2)*22,ry,rx))}ctx.globalAlpha=1-k*.16;line(L,k%2?RED:A,2-k*.2)}ctx.globalAlpha=1},
    mstaff(){const ry=-.45+Math.sin(t*.25)*.15,rx=-.3,wv=x=>Math.sin(x*.025+t*.9)*12;for(let l=0;l<5;l++){const L=[];for(let i=0;i<=60;i++){const x=(i/60-.5)*240;L.push(P(x,(l-2)*11+wv(x),0,ry,rx))}line(L,INK,1.2)}
      const N=[2,0,-1,1,3,-2,0,2];for(let i=0;i<8;i++){const x=((i*30-t*18)%240+240)%240-120,y=N[i]*5.5+wv(x),a=P(x,y,0,ry,rx),b=P(x+5,y-32,0,ry,rx),c=P(x+5,y,0,ry,rx);line([c,b],A,1.8);ctx.save();ctx.translate(a[0],a[1]);ctx.rotate(-.35);ctx.beginPath();ctx.ellipse(0,0,6.4,4.6,0,0,7);ctx.fillStyle=A;ctx.fill();ctx.restore()}},
    mstring(){const ry=-.5+Math.sin(t*.25)*.2,rx=-.5;for(let s=0;s<4;s++){const amp=Math.max(0,Math.sin(t*1.1-s*1.3))*13,n=s%3+1;for(const g of[-1,1]){const L=[];for(let i=0;i<=60;i++){const u=i/60;L.push(P((u-.5)*230,g*Math.sin(u*Math.PI*n)*amp*Math.cos(t*22+s),(s-1.5)*24,ry,rx))}ctx.globalAlpha=g>0?1:.3;line(L,s%2?RED:A,2.4-s*.35)}ctx.globalAlpha=1}for(const x of[-115,115])line([P(x,0,-46,ry,rx),P(x,0,46,ry,rx)],INK,3)},
    mkeys(){const ry=-.42+Math.sin(t*.25)*.12,rx=-.75,box=(x,w,z0,z1,h,c)=>{const q=[[x,z0],[x+w,z0],[x+w,z1],[x,z1]].map(([a,b])=>P(a,h,b,ry,rx));ctx.beginPath();q.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=c;ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=.8;ctx.stroke()};
      const on=[0,2,4,7,4,2][Math.floor(t*2.4)%6];for(let i=0;i<10;i++)box(-110+i*22,21,-34,40,i===on?6:0,i===on?A:dark?'#d9d7d0':'#fff');for(let i=0;i<9;i++)if(![2,6].includes(i%7))box(-110+i*22+15,12,-34,8,-7,dark?'#0f0f0e':'#1e293b')},
    // …and one for each guide: a lone line over a horizon, a flock, a bow on strings, a landscape at sunrise, pages of music, six concepts
    // in orbit, levels of sound, two strands that part and meet, a melody being written down, a metronome, a record
    mlone(){const ry=-.3+Math.sin(t*.2)*.1,rx=-.35;for(let k=0;k<6;k++)line([P(-130,34,-60+k*26,ry,rx),P(130,34,-60+k*26,ry,rx)],INK,.7);const L=[];for(let i=0;i<=90;i++){const u=i/90,x=(u-.5)*230,s=x*.045+t*.8;L.push(P(x,-14+Math.sin(s)*15+Math.sin(s*2.3)*6,0,ry,rx))}for(let i=1;i<L.length;i++){ctx.globalAlpha=.12+.88*i/L.length;line([L[i-1],L[i]],A,2.4)}ctx.globalAlpha=1;ball(L[90],5,'#fff',A)},
    mbirds(){for(let i=0;i<9;i++){const c=Math.ceil(i/2)*(i%2?1:-1),k=1-Math.abs(c)*.09,x=W*.66-Math.abs(c)*W*.115+Math.sin(t*.4)*10,y=H*.46+c*H*.085-Math.abs(c)*3+Math.sin(t*.9+i)*3,w=Math.sin(t*4.6+i*.8),s=13*k,q=u=>{ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+u*s*.55,y-s*.75-w*5,x+u*s*1.5,y-w*s*.75);ctx.stroke()};ctx.strokeStyle=i?A:RED;ctx.lineWidth=2.6*k;ctx.lineCap='round';q(-1);q(1)}ctx.lineCap='butt'},
    mbow(){const ry=-.55,rx=-.55;for(let s=0;s<4;s++){const on=s===2,L=[];for(let i=0;i<=50;i++){const u=i/50;L.push(P((u-.5)*220,on?Math.sin(u*Math.PI)*7*Math.cos(t*26):0,(s-1.5)*22,ry,rx))}line(L,on?A:INK,on?2.6:1.6)}const d=Math.sin(t*1.1)*62;line([P(26,-9,d-92,ry,rx),P(26,-9,d+92,ry,rx)],RED,3.2);line([P(26,-18,d-92,ry,rx),P(26,-22,d,ry,rx),P(26,-18,d+92,ry,rx)],INK,1.6)},
    mland(){const y=H*.62,r=20,s=W/2+Math.sin(t*.15)*12,h=y-12-Math.sin(t*.4)*6;const g=ctx.createRadialGradient(s,h,2,s,h,r*2.6);g.addColorStop(0,'rgba(249,150,98,.55)');g.addColorStop(1,'rgba(249,150,98,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(s,h,r*2.6,0,7);ctx.fill();ctx.save();ctx.beginPath();ctx.rect(0,0,W,y);ctx.clip();ball([s,h],r,'#ffd9a8',RED);ctx.restore();
      for(let k=0;k<6;k++){const L=[];for(let i=0;i<=50;i++){const x=i/50*W;L.push([x,y+k*k*1.7+k*3+Math.sin(x*.03+k*1.4+t*.5)*(1.5+k)])}ctx.globalAlpha=1-k*.13;line(L,k?A:INK,1.6)}ctx.globalAlpha=1},
    mpage(){for(let p=2;p>=0;p--){const ry=-.6+Math.sin(t*.35+p*.5)*.25,rx=-.18,ox=(p-1)*52,Q=(x,y)=>P(x+ox,y+(p-1)*-5,p*16,ry,rx),q=[Q(-26,-36),Q(26,-36),Q(26,36),Q(-26,36)];ctx.beginPath();q.forEach((a,i)=>i?ctx.lineTo(a[0],a[1]):ctx.moveTo(a[0],a[1]));ctx.closePath();ctx.fillStyle=dark?'#26262a':'#fff';ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=1;ctx.stroke();for(let s=0;s<3;s++){for(let l=0;l<4;l++)line([Q(-20,-26+s*21+l*3.4),Q(20,-26+s*21+l*3.4)],INK,.6);for(let n=0;n<4;n++){const a=Q(-14+n*9.5,-24+s*21+((n*5+s*3+p)%4)*2.6);ctx.fillStyle=(n+s+p)%5?A:RED;ctx.beginPath();ctx.arc(a[0],a[1],2,0,7);ctx.fill()}}}},
    morbit(){const ry=t*.35,rx=-.5,N=[];ball(P(0,0,0,ry,rx),13,'#fff',A);for(let i=0;i<6;i++){const a=i*Math.PI/3+t*.3;N.push(P(Math.cos(a)*82,Math.sin(a*2+t)*9,Math.sin(a)*82,ry*.2,rx))}for(let i=0;i<6;i++){line([P(0,0,0,ry,rx),N[i]],INK,1);line([N[i],N[(i+1)%6]],INK,.8)}N.slice().sort((a,b)=>b[3]-a[3]).forEach(p=>ball(p,7*p[2],'#fff',N.indexOf(p)%2?RED:A))},
    mbars(){const ry=-.6+Math.sin(t*.25)*.12,rx=-.4;for(let r=2;r>=0;r--)for(let i=0;i<13;i++){const x=(i-6)*16,z=(r-1)*24,h=8+Math.abs(Math.sin(i*.55+t*(1.4+r*.35)+r))*46*(1-Math.abs(i-6)*.07);ctx.globalAlpha=1-r*.3;line([P(x,30,z,ry,rx),P(x,30-h,z,ry,rx)],r===1?RED:A,6)}ctx.globalAlpha=1},
    mbraid(){const ry=-.25,rx=-.25;const S=[[],[]];for(let i=0;i<=100;i++){const x=(i/100-.5)*240,a=x*.05-t*1.1,m=.45+.55*Math.abs(Math.sin(x*.013+t*.25));for(const k of[0,1])S[k].push(P(x,Math.sin(a+k*Math.PI)*30*m,Math.cos(a+k*Math.PI)*30*m,ry,rx))}for(let i=0;i<100;i++){const o=S[0][i][3]>S[1][i][3]?[0,1]:[1,0];for(const k of o)line([S[k][i],S[k][i+1]],k?RED:A,3.4)}for(let i=4;i<100;i+=8)line([S[0][i],S[1][i]],INK,.8)},
    mdict(){const ry=-.2,rx=-.15,N=[3,2,0,1,-1,0,2,1],p=(t*1.3)%11;for(let l=0;l<5;l++)line([P(-112,(l-2)*12,0,ry,rx),P(112,(l-2)*12,0,ry,rx)],INK,1.2);for(let i=0;i<8;i++){const g=Math.min(1,Math.max(0,p-i));if(!g)continue;const x=-88+i*24,y=N[i]*6,a=P(x,y,0,ry,rx);ctx.globalAlpha=g*(p>9.5?Math.max(0,1-(p-9.5)/1.5):1);line([P(x+5,y,0,ry,rx),P(x+5,y-34*g,0,ry,rx)],A,1.8);ctx.save();ctx.translate(a[0],a[1]);ctx.rotate(-.35);ctx.beginPath();ctx.ellipse(0,0,6.6*g,4.7*g,0,0,7);ctx.fillStyle=A;ctx.fill();ctx.restore()}ctx.globalAlpha=1;if(p<8.4){const x=-88+Math.min(8,p)*24,b=P(x-6,-38+Math.sin(t*9)*3,0,ry,rx),e=P(x+16,-62+Math.sin(t*9)*3,0,ry,rx);line([b,e],RED,3)}},
    mmetro(){const x=W/2,y=H-14,a=Math.sin(t*2.6)*.55,L=H*.72;ctx.beginPath();ctx.moveTo(x-34,y);ctx.lineTo(x-15,y-H*.74);ctx.lineTo(x+15,y-H*.74);ctx.lineTo(x+34,y);ctx.closePath();ctx.fillStyle=dark?'#26262a':'#fff';ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=1.6;ctx.stroke();for(let k=1;k<6;k++)line([[x-5,y-k*14],[x+5,y-k*14]],INK,1);for(let k=4;k>0;k--){const b=Math.sin((t-k*.045)*2.6)*.55;ctx.globalAlpha=.12;line([[x,y-8],[x+Math.sin(b)*L,y-8-Math.cos(b)*L]],A,2)}ctx.globalAlpha=1;const e=[x+Math.sin(a)*L,y-8-Math.cos(a)*L];line([[x,y-8],e],A,2.6);ball([x+Math.sin(a)*L*.66,y-8-Math.cos(a)*L*.66],7,'#fff',RED)},
    mdisc(){const rx=-1.05+Math.sin(t*.3)*.08,ry=0,ring=(r,c,w)=>{const L=[];for(let i=0;i<=60;i++){const a=i/60*6.2832;L.push(P(Math.cos(a)*r,0,Math.sin(a)*r,ry,rx))}line(L,c,w);return L};const o=ring(78,INK,1);ctx.beginPath();o.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.fillStyle=dark?'#0c0c0e':'#1e293b';ctx.fill();for(let r=34;r<76;r+=6)ring(r,'rgba(255,255,255,.14)',.8);for(const k of[0,Math.PI]){const L=[];for(let i=0;i<=8;i++){const a=t*1.6+k+i*.05;L.push(P(Math.cos(a)*72,0,Math.sin(a)*72,ry,rx))}for(let i=8;i>=0;i--){const a=t*1.6+k+i*.05;L.push(P(Math.cos(a)*32,0,Math.sin(a)*32,ry,rx))}ctx.beginPath();L.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.fillStyle='rgba(255,255,255,.16)';ctx.fill()}
      const l=ring(26,A,1);ctx.beginPath();l.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.fillStyle=A;ctx.fill();const m=P(Math.cos(t*1.6)*16,0,Math.sin(t*1.6)*16,ry,rx);ball(m,2.6,'#fff',RED);ball(P(0,0,0,ry,rx),2.4,'#fff','#94a3b8');const w=Math.sin(t*.7)*3;line([[W/2+96,H*.12],[W/2+70+w,H*.52]],INK,3)},
    // Chemistry: an equilibrium swapping partners, protons handed over, a turning carbon chain, a spectrum with its lines
    c5(){const ry=t*.3,rx=-.3,N=[];for(let i=0;i<14;i++){const a=i*2.4,r=34+(i%4)*17,k=(Math.sin(t*.9+i*1.7)+1)/2,x=Math.cos(a+t*.2)*r*1.3,y=Math.sin(i*1.9+t*.3)*34,z=Math.sin(a+t*.2)*r,d=6+k*13;N.push([P(x-d/2,y,z,ry,rx),A],[P(x+d/2,y,z,ry,rx),k>.5?RED:A]);if(k<.5)line([P(x-d/2,y,z,ry,rx),P(x+d/2,y,z,ry,rx)],INK,3)}N.sort((a,b)=>b[0][3]-a[0][3]).forEach(([p,c])=>ball(p,6.5*p[2],'#fff',c))},
    c6(){const ry=-.4+Math.sin(t*.25)*.2,rx=-.25,k=(t*.35)%1,e=k<.5?0:Math.min(1,(k-.5)*4),a=P(-62,0,0,ry,rx),b=P(62,0,0,ry,rx),h=P(-40+80*e,-Math.sin(e*3.14)*34,14,ry,rx);ctx.globalAlpha=.3;for(let i=0;i<=20;i++){const u=i/20,q=P(-40+80*u,-Math.sin(u*3.14)*34,14,ry,rx);ctx.beginPath();ctx.arc(q[0],q[1],1.4,0,7);ctx.fillStyle=INK;ctx.fill()}ctx.globalAlpha=1;ball(a,22*a[2],'#cfe6ff','#2b5fd0');ball(b,22*b[2],'#fff',A);ball(h,10*h[2],'#ffe0da',RED)},
    c7(){const ry=t*.5,rx=-.25,N=[],E=[];for(let i=0;i<7;i++){const x=(i-3)*27,y=i%2?11:-11,c=P(x,y,0,ry,rx);N.push([c,8,i===6?RED:dark?'#8b97a6':'#475569']);if(i)E.push([N.filter(n=>n[1]===8)[i-1][0],c]);if(i<6)for(const z of[-1,1]){const h=P(x,y*2.4,z*17,ry,rx);N.push([h,4.4,'#d7dee6']);E.push([c,h])}}E.forEach(([a,b])=>line([a,b],INK,2.6));N.sort((a,b)=>b[0][3]-a[0][3]).forEach(([p,r,c])=>ball(p,r*p[2],'#fff',c))},
    c8(){const w=W*.74,x0=(W-w)/2,y=H*.22,h=H*.56;for(let i=0;i<w;i+=2){ctx.fillStyle=`hsl(${280-280*i/w} 80% ${dark?52:58}%)`;ctx.fillRect(x0+i,y,2.4,h)}[.13,.31,.36,.52,.7,.86].forEach((u,i)=>{ctx.fillStyle=dark?'#0d1114':'#101820';ctx.globalAlpha=.55+.45*Math.sin(t*1.4+i*1.3);ctx.fillRect(x0+u*w,y,2.6+i%3,h)});ctx.globalAlpha=1},
    // Biology: a DNA helix, the same with one base pair swapped, a virus, a heartbeat
    b5(){const ry=t*.6,rx=-.12,S=[[],[]];for(let i=0;i<=26;i++){const a=i*.5,x=(i-13)*8.6;for(const k of[0,1])S[k].push(P(x,Math.sin(a+t*.9+k*3.14)*27,Math.cos(a+t*.9+k*3.14)*27,Math.sin(t*.2)*.3,rx))}for(let i=0;i<=26;i++){ctx.globalAlpha=.75;const m=[(S[0][i][0]+S[1][i][0])/2,(S[0][i][1]+S[1][i][1])/2];line([S[0][i],m],['#e5533c','#e0a52a','#3f86d8','#3aa06a'][i*7%4],2.6);line([m,S[1][i]],['#3aa06a','#3f86d8','#e0a52a','#e5533c'][i*7%4],2.6)}ctx.globalAlpha=1;line(S[0],A,3.4);line(S[1],INK,3.4)},
    b6(){const S=[[],[]],rx=-.12;for(let i=0;i<=26;i++){const a=i*.5,x=(i-13)*8.6,j=i===15?Math.sin(t*7)*4:0;for(const k of[0,1])S[k].push(P(x,Math.sin(a+t*.7+k*3.14)*27+j,Math.cos(a+t*.7+k*3.14)*27,Math.sin(t*.2)*.3,rx))}for(let i=0;i<=26;i++)line([S[0][i],S[1][i]],i===15?RED:INK,i===15?5:2);line(S[0],A,3.4);line(S[1],A,3.4);const p=S[0][15],q=S[1][15];ball(p,7,'#fff',RED);ball(q,7,'#fff',RED)},
    b7(){const ry=t*.4,rx=-.3,N=[],n=34;for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),a=i*2.39996,d=[Math.cos(a)*r,y,Math.sin(a)*r];N.push([P(d[0]*30,d[1]*30,d[2]*30,ry,rx),P(d[0]*45,d[1]*45,d[2]*45,ry,rx)])}N.filter(q=>q[1][3]>0).forEach(([a,b])=>{line([a,b],RED,2.4);ball(b,4*b[2],'#fff',RED)});ball([W/2,H/2],33,dark?'#7aa7b8':'#e7f3f8',A);N.filter(q=>q[1][3]<=0).forEach(([a,b])=>{line([a,b],RED,2.4);ball(b,4.4*b[2],'#fff',RED)})},
    b8(){const L=[],f=u=>{u=((u%1)+1)%1;return u<.1?Math.sin(u/.1*3.14)*7:u>.2&&u<.23?-9*(u-.2)/.03:u>=.23&&u<.27?-9+62*(u-.23)/.04:u>=.27&&u<.32?53-71*(u-.27)/.05:u>=.32&&u<.36?-18+18*(u-.32)/.04:u>.5&&u<.68?Math.sin((u-.5)/.18*3.14)*12:0};const x1=((t*.32)%1.15)*W;for(let x=0;x<=W;x+=2){if(x>x1&&x<x1+34){if(L.length>1)line(L.splice(0),A,2.6);continue}L.push([x,H*.58-f(x/W*2.6)])}if(L.length>1)line(L,A,2.6);ball([Math.min(x1,W),H*.58-f(Math.min(x1,W)/W*2.6)],5,'#fff',RED)},
    ws(){const L=78,a=Math.sin(t*1.6)*.7,px=W/2,py=14,bx=px+Math.sin(a)*L,by=py+Math.cos(a)*L;
      ctx.globalAlpha=.25;for(let k=1;k<10;k++){const b=Math.sin((t-k*.05)*1.6)*.7;ctx.beginPath();ctx.arc(px+Math.sin(b)*L,py+Math.cos(b)*L,9,0,7);ctx.fillStyle=A;ctx.fill()}ctx.globalAlpha=1;
      line([[px-24,py],[px+24,py]],INK,2);line([[px,py],[bx,by]],INK,1.4);ball([bx,by],10,'#fff',A)}
  }[kind]||(()=>{});
  const frame=n=>{raf=0;if(!on)return;t+=Math.min(.05,(n-(last||n))/1000);last=n;if(!drag&&Math.abs(vy)>.0005){dy+=vy;vy*=.94}ctx.clearRect(0,0,W,H);draw();raf=requestAnimationFrame(frame)};
  size();addEventListener('resize',size);
  new IntersectionObserver(es=>{on=es[0].isIntersecting&&!document.hidden;last=0;if(on&&!raf)raf=requestAnimationFrame(frame)}).observe(cv);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)on=false});
  t=Math.random()*10;ctx.clearRect(0,0,W,H);draw();
}

/* ---------- reveal on scroll ---------- */
/* a whole section (heading to the next heading) appears at once as it comes near, not block by block */
const show=el=>{io.unobserve(el);el.classList.add('in');if(el.classList.contains('mq-sumblk'))write(el);if(el.matches('.mq-call,.mq-dp'))el.classList.add('pop')};
const io=FX&&new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;const sec=e.target._sec||[e.target];sec.forEach((x,i)=>{if(x.classList.contains('in')&&!x._pend)return;x.style.transitionDelay=Math.min(i*30,180)+'ms';show(x)})}),{rootMargin:'0px 0px 25% 0px'});
const SUMS=new Set(),DRAWS=new Set(),LINES=new Set();let sraf=0,uid=0;
const clamp=x=>x<0?0:x>1?1:x;
/* a diagram drawn on as it's scrolled to (Manim's Create): strokes trace themselves in drawing order, fills and labels follow */
const MAPRE=/tikz-t(?:190_1[12]|191_0[78]|191_1[12]|192_1[678]|210_04)\.svg/; // drawn as interactive maps by theory-maps.js
async function inline(img){
  let t;try{t=await (await fetch(img.src,{cache:"no-cache"})).text()}catch(_){return}
  const u='d'+(uid++)+'_',w=document.createElement('div');w.className='th-svg mq-img in';if(/tikz-t(187_04|188_0[34]|196_|197_08|199_04|204_05|205_0[2-8]|207_02)/.test(img.getAttribute('src')))w.classList.add('th-spec');
  w.innerHTML=t.replace(/<\?xml[^>]*>/,'').replace(/id="([^"]+)"/g,'id="'+u+'$1"').replace(/url\(#([^)]+)\)/g,'url(#'+u+'$1)').replace(/href="#([^"]+)"/g,'href="#'+u+'$1"');
  const svg=w.querySelector('svg');if(!svg)return;const vw=parseFloat(svg.getAttribute('width'))||300;
  svg.removeAttribute('width');svg.removeAttribute('height');svg.style.width='min(100%,'+Math.round(vw*1.45)+'px)';svg.setAttribute('role','img');svg.setAttribute('aria-label','Diagram');
  const box=img.closest('.mq-img');(box||img).replaceWith(w);w.addEventListener('click',()=>zoom(img));
  const els=[...svg.querySelectorAll('path,use,image,text')].filter(e=>!e.closest('defs,clipPath,mask,pattern,symbol'));
  for(const e of els){const cs=getComputedStyle(e);if(e.tagName==='path'&&cs.stroke&&cs.stroke!=='none'&&parseFloat(cs.strokeWidth)>0){try{const L=e.getTotalLength();if(L>0){e._len=L;e.style.strokeDasharray=L+' '+L;e.style.strokeDashoffset=L}}catch(_){}}if(!e._len)e.style.opacity=0}
  w._els=els;w._n=-1;DRAWS.add(w);scrub();
}
const drawDiagram=w=>{if(w._t0!=null)return;const r=w.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight*.95)return;w._t0=performance.now();
  const tick=t=>{const p=clamp((t-w._t0)/1100);drawAt(w,1-(1-p)*(1-p));if(p<1)requestAnimationFrame(tick);else DRAWS.delete(w)};requestAnimationFrame(tick)};
const drawAt=(w,p)=>{const N=w._els.length;w._els.forEach((e,i)=>{const a=clamp((p-i/N*.62)/.38);if(e._len)e.style.strokeDashoffset=(e._len*(1-a)).toFixed(1);else e.style.opacity=a<.6?0:((a-.6)/.4).toFixed(2)});
  w.classList.toggle('drawn',p>=1)};
/* an equation written in from the left as it's scrolled to; the line being written glows */
const writeLine=el=>{const r=el.getBoundingClientRect();if(r.bottom<-50||r.top>innerHeight+50)return;const a=clamp((innerHeight*.82-r.top)/(innerHeight*.3));
  if(a===el._a)return;el._a=a;el.style.clipPath=a>=1?'':'inset(-20% '+((1-a)*100).toFixed(1)+'% -20% -2%)';el.classList.toggle('writing',a>0&&a<1)};
const scrub=()=>{sraf=0;for(const w of DRAWS){if(!w.isConnected){DRAWS.delete(w);continue}drawDiagram(w)}for(const l of LINES){if(!l.isConnected){LINES.delete(l);continue}writeLine(l)}for(const el of SUMS){if(!el.isConnected){SUMS.delete(el);continue}const r=el.getBoundingClientRect();if(r.bottom<-200||r.top>innerHeight+200)continue;
  const p=Math.max(0,Math.min(1,(innerHeight*.9-r.top)/(r.height+innerHeight*.3))),n=Math.round(p*el._w.length);
  if(n!==el._n){el._w.forEach((w,i)=>w.classList.toggle('on',i<n));el._n=n}}};
if(FX)addEventListener('scroll',()=>{if(!sraf)sraf=requestAnimationFrame(scrub)},{passive:true});
// a summary writes itself in, word by word
function write(el){
  const w=[];const walk=n=>{for(const c of [...n.childNodes]){if(c.nodeType===3&&c.textContent.trim()){const f=document.createDocumentFragment();c.textContent.split(/(\s+)/).forEach(s=>{if(!s.trim()){f.append(s);return}const sp=document.createElement('span');sp.className='th-w';sp.textContent=s;w.push(sp);f.append(sp)});c.replaceWith(f)}
    else if(c.nodeType===1&&!c.classList.contains('katex')&&c.tagName!=='INPUT')walk(c)}};
  walk(el);el.classList.add('th-writing');el._w=w;el._n=-1;SUMS.add(el);scrub();
}

/* ---------- a lesson, once it's drawn ---------- */
const toolsP=new Promise(ok=>{const sc=document.createElement('script');sc.src='js/theory-tools.js?v='+self.QBV;sc.onload=ok;document.head.appendChild(sc)});
function lesson(d){
  const b=d.querySelector('.mx-body');if(!b||b.dataset.thfx||b.querySelector(':scope>.mx-wait'))return;b.dataset.thfx=1;const li=d.dataset.l; // 'mu12' in Music, so what is kept for a lesson never mixes with Physics
  toolsP.then(()=>self.TheoryTools.enhance(b,li));
  // blanks to fill in, kept per lesson
  // the new syllabus's additions (.mq-new) count their own, so what was saved for the rest never moves
  const cnt={},num=(x,t)=>{const w=x.closest('.mq-new'),n=w?w.dataset.ns:'',c=t+n;cnt[c]=(cnt[c]||0)+1;return(n?n+'.':'')+(cnt[c]-1)};
  b.querySelectorAll('.mq-blank').forEach(s=>{const key='hscqb.fill.'+li+'.'+num(s,'f'),i=document.createElement('input');i.className='mq-fill';i.type='text';i.placeholder=' ';i.setAttribute('aria-label','Fill in the blank');i.spellcheck=false;
    try{i.value=localStorage.getItem(key)||''}catch(_){}const fit=()=>{i.style.width=Math.max(6,i.value.length+1.5)+'ch'};fit();
    i.addEventListener('input',()=>{fit();try{i.value?localStorage.setItem(key,i.value):localStorage.removeItem(key)}catch(_){}});addEventListener('synced',e=>{if(key in e.detail){i.value=e.detail[key]||'';fit()}});s.replaceWith(i)});
  // notes and tips: a 'Got it' tick, remembered
  b.querySelectorAll('.mq-call,.mq-dp').forEach(c=>{const key='hscqb.got.'+li+'.'+num(c,'g'),g=document.createElement('button');g.type='button';g.className='th-got';
    const set=v=>{c.classList.toggle('got',v);g.setAttribute('aria-pressed',v);g.innerHTML=(v?'✓ Got it':'Got it?')};let v=false;try{v=localStorage.getItem(key)==='1'}catch(_){}set(v);
    g.addEventListener('click',()=>{v=!v;set(v);try{v?localStorage.setItem(key,'1'):localStorage.removeItem(key)}catch(_){}});addEventListener('synced',e=>{if(key in e.detail)set(v=e.detail[key]==='1')});c.appendChild(g)});
  // section summaries
  let inSum=false;[...b.children].forEach(c=>{if(c.matches('h4.mq-h'))inSum=/summary/i.test(c.textContent);else if(inSum&&!c.matches('.mq-new'))c.classList.add('mq-sumblk')});
  // the lesson's contents and reading bar
  const hs=[...b.querySelectorAll('h4.mq-h')];hs.forEach((h,i)=>h.id='th'+li+'-'+i);
  const bar=document.createElement('div');bar.className='th-bar';bar.innerHTML='<span></span>';d.insertBefore(bar,b);
  if(hs.length>2){const nav=document.createElement('nav');nav.className='th-toc';nav.setAttribute('aria-label','In this lesson');
    nav.innerHTML='<p>In this lesson</p>'+hs.map(h=>`<a href="#${h.id}">${h.textContent}</a>`).join('');b.prepend(nav);
    nav.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;e.preventDefault();document.getElementById(a.getAttribute('href').slice(1)).scrollIntoView({behavior:FX?'smooth':'auto',block:'start'})});
    const links=[...nav.querySelectorAll('a')],tio=tocIO(links);hs.forEach(h=>tio.observe(h))}
  const upd=()=>{if(!d.open)return;const r=b.getBoundingClientRect(),p=Math.min(1,Math.max(0,(innerHeight*.35-r.top)/Math.max(1,r.height-innerHeight*.3)));bar.firstChild.style.transform='scaleX('+p.toFixed(3)+')'};
  addEventListener('scroll',upd,{passive:true});upd();
  // diagrams: tilt, and full size on a click
  b.querySelectorAll('.mq-img img').forEach(img=>{if(MAPRE.test(img.getAttribute('src')))return;img.addEventListener('click',()=>zoom(img));img.title='Open full size';
    if(FX&&document.documentElement.dataset.gfx==='high'){const box=img.parentElement;box.classList.add('th-3d');let rx=0,ry=0,dr=null,moved=false;
      const put=()=>{img.style.transform=`perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateZ(30px)`;box.style.setProperty('--sx',(50+ry*2)+'%');box.style.setProperty('--sy',(50-rx*2)+'%')};
      img.addEventListener('pointerdown',e=>{dr=[e.clientX,e.clientY,rx,ry];moved=false;img.setPointerCapture(e.pointerId);e.preventDefault()});
      img.addEventListener('pointermove',e=>{if(dr){const dxp=e.clientX-dr[0],dyp=e.clientY-dr[1];if(Math.abs(dxp)+Math.abs(dyp)>4)moved=true;ry=Math.max(-40,Math.min(40,dr[3]+dxp*.35));rx=Math.max(-30,Math.min(30,dr[2]-dyp*.3));put();return}
        const r=img.getBoundingClientRect();ry=((e.clientX-r.left)/r.width-.5)*16;rx=-((e.clientY-r.top)/r.height-.5)*16;put()});
      img.addEventListener('pointerup',()=>{dr=null});
      img.addEventListener('click',e=>{if(moved){e.stopImmediatePropagation();moved=false}},true);
      img.addEventListener('pointerleave',()=>{if(dr)return;rx=ry=0;img.style.transform=''})}});
  if(FX){let sec=[];[...b.children].forEach(c=>{if(c.classList.contains('th-toc'))return;if(c.matches('h4.mq-h'))sec=[];if(c.classList.contains('in')||/tikz-/.test(c.innerHTML.slice(0,400))){c.classList.add('in');return}sec.push(c);c._sec=sec;io.observe(c)});
    // experiments: a live simulation beside every diagram on a concept (computers only)
    {const sub=(/^#(physics|chem|bio)\b/.exec(Route.hash())||[])[1];if(sub)(self.simsP||(self.simsP=lazyScript('js/theory-sims.js?v='+self.QBV))).then(()=>sub==='physics'?self.TheorySims.attach(b,+li):lazyScript('js/sims-'+sub+'.js?v='+self.QBV).then(()=>self.TheorySims.attachTo(b,sub))).catch(()=>{})}
    b.querySelectorAll('img[src*="tikz-"]').forEach(i=>{if(!MAPRE.test(i.getAttribute('src')))inline(i)});
    const inD=derivs(b);scrub()}
}
const tocIO=links=>new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)links.forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id))}),{rootMargin:'-15% 0px -75% 0px'});
function zoom(img){const o=document.createElement('div');o.className='th-zoom';o.setAttribute('role','dialog');o.setAttribute('aria-label','Diagram');o.innerHTML='<img alt="">';o.firstChild.src=img.src;
  const close=()=>{o.classList.remove('on');setTimeout(()=>o.remove(),FX?220:0);removeEventListener('keydown',k,true)},k=e=>{if(e.key==='Escape'){e.stopPropagation();close()}};
  o.addEventListener('click',close);addEventListener('keydown',k,true);body.appendChild(o);requestAnimationFrame(()=>o.classList.add('on'))}

/* ---------- module cards ---------- */
function cards(root){
  root.querySelectorAll('.mx-th-mod:not([data-th])').forEach(m=>{m.dataset.th=1;
    const k=(/Module (\d)/.exec(m.querySelector('header p')?.textContent||'')||[])[1],kind=m.dataset.scene||(k?'m'+k:'ws');
    if(FX&&!m.closest('#root-legal,#root-economics,#root-business,#root-history')){const cv=document.createElement('canvas');cv.className='th-scene';cv.setAttribute('aria-hidden','true');m.querySelector('header').appendChild(cv);scene(cv,kind);
      m.addEventListener('pointermove',e=>{if(e.target.closest('.mx-les[open]'))return;const r=m.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=Math.min(.5,(e.clientY-r.top)/Math.min(r.height,500)-.5);m.style.setProperty('--tx',(x*3).toFixed(2)+'deg');m.style.setProperty('--ty',(-y*3).toFixed(2)+'deg')});
      m.addEventListener('pointerleave',()=>{m.style.removeProperty('--tx');m.style.removeProperty('--ty')})}});
}
/* watch the page: theory drawn, lessons opened */
const mo=new MutationObserver(()=>{const th=document.querySelector('.mx-theory');if(th){cards(th);if(self.TheoryTools&&!th.querySelector('.th-prog'))TheoryTools.marks(th)}});
mo.observe(document.getElementById('roots')||body,{childList:true,subtree:true});
/* one lesson open at a time: opening one closes the rest, and the opened lesson stays where it was on screen */
document.addEventListener('toggle',e=>{const d=e.target;if(!d.classList||!d.classList.contains('mx-les')||!d.open)return;
  const others=[...document.querySelectorAll('.mx-les[open]')].filter(x=>x!==d);if(others.length){const t0=d.getBoundingClientRect().top;others.forEach(x=>x.open=false);const dy=d.getBoundingClientRect().top-t0;if(Math.abs(dy)>1)scrollBy(0,dy)}
  setTimeout(()=>lesson(d),0)},true);
// a lesson fetched when it was opened: its tools are added once its text is there
document.addEventListener('lesson',e=>setTimeout(()=>lesson(e.target),0),true);

/* ---------- derivations: the page holds still and each scroll writes the next line ---------- */
const DER=[];let dAct=null,dLast=0,dAcc=0,dHint=null;
function rowsOf(k){const t=k.querySelector('.mtable');if(!t||t.closest('.mord.mtight'))return null;const cols=[...t.children].filter(c=>/col-align/.test(c.className)).map(c=>c.querySelector('.vlist'));if(!cols.length||cols.some(v=>!v))return null;
  const n=Math.min(...cols.map(v=>v.children.length));if(n<2)return null;return Array.from({length:n},(_,i)=>cols.map(v=>v.children[i]))}
function derivs(b){const seen=new Set();if(!FX||!/^#physics/.test(Route.hash()))return seen;const ks=[...b.querySelectorAll('.katex-display')].filter(k=>!k.closest('.sim,.mx-sol,.th-toc'));let run=[];
  const between=(a,z)=>{const r=document.createRange();r.setStartAfter(a);r.setEndBefore(z);const f=r.cloneContents();if(f.querySelector&&f.querySelector('img,svg:not(.katex svg),h3,h4,.mq-img,.mq-call,.mq-dp,table'))return 1e9;return f.textContent.replace(/\s+/g,'').length};
  const flush=()=>{const lines=[];run.forEach(k=>{const r=rowsOf(k);if(r)r.forEach(x=>lines.push({els:x}));else lines.push({els:[k]})});
    if(lines.length>=2){run.forEach(k=>seen.add(k));run[0].classList.add('th-der');const D={box:run[0],run:run.slice(),lines,n:0};DER.push(D);lines.forEach(l=>l.els.forEach(e=>e.classList.add('th-dl')));setN(D,0)}run=[]};
  ks.forEach((k,i)=>{if(run.length&&between(run[run.length-1],k)>30)flush();run.push(k)});flush();return seen}
function setN(D,n){D.n=n;D.lines.forEach((l,i)=>l.els.forEach(e=>{e.classList.toggle('on',i<n);e.classList.toggle('now',i===n-1)}));}
const centre=D=>{const a=D.run[0].getBoundingClientRect(),z=D.run[D.run.length-1].getBoundingClientRect(),mid=(a.top+z.bottom)/2;return{top:a.top,bottom:z.bottom,mid}};
function hint(D){if(!dHint){dHint=document.createElement('div');dHint.className='th-dhint';document.body.appendChild(dHint)}
  if(!D){dHint.classList.remove('on');return}dHint.innerHTML='<b>Derivation</b> line '+D.n+' of '+D.lines.length+'<span>'+(D.n<D.lines.length?'scroll for the next line':'scroll on')+'</span>';dHint.classList.add('on')}
function pickD(dir){for(const D of DER){if(!D.box.isConnected)continue;const c=centre(D);const band=dir>0?(c.top<innerHeight*.72&&c.bottom>innerHeight*.2):(c.top<innerHeight*.8&&c.bottom>innerHeight*.15);if(band&&(dir>0?D.n<D.lines.length:D.n>0))return D}return null}
function stepD(dir,e){const D=dAct&&dAct.box.isConnected&&(dir>0?dAct.n<dAct.lines.length:dAct.n>0)?dAct:pickD(dir);if(!D){if(dAct){dAct=null;hint(null)}return false}
  e.preventDefault();const now=performance.now();if(now-dLast<420)return true;dLast=now;dAct=D;setN(D,D.n+dir);
  const c=centre(D);window.scrollBy({top:c.mid-innerHeight*.5,behavior:'smooth'});hint(D);if(D.n===D.lines.length||D.n===0)setTimeout(()=>{if(dAct===D&&(D.n===D.lines.length||D.n===0)){dAct=null;setTimeout(()=>hint(null),900)}},500);return true}
if(FX){addEventListener('wheel',e=>{if(e.ctrlKey||!DER.length||Math.abs(e.deltaY)<Math.abs(e.deltaX))return;if(Math.abs(e.deltaY)<2)return;stepD(e.deltaY>0?1:-1,e)},{passive:false});
  addEventListener('keydown',e=>{if(!DER.length||e.target.closest&&e.target.closest('input,textarea,[contenteditable]'))return;const k=e.key,dir=(k==='ArrowDown'||k==='PageDown'||(k===' '&&!e.shiftKey))?1:(k==='ArrowUp'||k==='PageUp'||(k===' '&&e.shiftKey))?-1:0;if(dir)stepD(dir,e)});
  // jumped past one (scrollbar, a contents link): it is shown whole
  addEventListener('scroll',()=>{for(const D of DER){if(D.n<D.lines.length&&D.box.isConnected&&centre(D).bottom<0)setN(D,D.lines.length)}},{passive:true})}
const th=document.querySelector('.mx-theory');if(th)cards(th);document.querySelectorAll('.mx-les[open]').forEach(d=>setTimeout(()=>lesson(d),0));
})();
