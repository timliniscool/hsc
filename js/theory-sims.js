/* HSC Question Bank · experiments in the theory. Every diagram on a concept gets a live simulation the student can
   run: sliders, drag, buttons, readouts. Computers only (phones and iPads keep the still diagrams: no motion there).
   Each simulation runs only while it is on screen. */
(function(){
'use strict';
const D=document,TAU=Math.PI*2,PI=Math.PI,cl=(x,a,b)=>x<a?a:x>b?b:x,rnd=(a,b)=>a+Math.random()*(b-a);
const C={};
function pal(){const s=getComputedStyle(D.documentElement),v=(n,d)=>s.getPropertyValue(n).trim()||d,dk=D.documentElement.classList.contains('dark');
  Object.assign(C,{dk,ink:v('--ink',dk?'#e5edf5':'#0f172a'),mut:v('--muted','#64748b'),line:v('--line',dk?'#263241':'#e2e8f0'),bg:v('--surface',dk?'#0f1720':'#fff'),acc:v('--accent','#0ea5e9'),
    red:dk?'#ff7b67':'#d6402b',blue:dk?'#7fa8ff':'#2b5fd0',green:dk?'#4ade80':'#16884a',orange:dk?'#fbbf24':'#d97706',purple:dk?'#c4a1ff':'#7c3aed',grey:dk?'#8a99ab':'#94a3b8',
    font:getComputedStyle(D.body).fontFamily||'system-ui'})}
/* ---------- drawing helpers ---------- */
function T(g,s,x,y,col,al,sz,b){g.fillStyle=col||C.ink;g.font=(b?'600 ':'')+(sz||12)+'px '+C.font;g.textAlign=al||'left';g.textBaseline='middle';g.fillText(s,x,y)}
function L(g,pts,col,lw,dash){if(pts.length<2)return;g.strokeStyle=col;g.lineWidth=lw||1.5;g.setLineDash(dash||[]);g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)g.lineTo(pts[i][0],pts[i][1]);g.stroke();g.setLineDash([])}
function O(g,x,y,r,fill,stroke,lw){g.beginPath();g.arc(x,y,Math.max(0,r),0,TAU);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw||1.5;g.stroke()}}
function A(g,x1,y1,x2,y2,col,lw,lab){const dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy);if(l<2)return;const ux=dx/l,uy=dy/l,h=Math.min(11,l*.45);
  g.strokeStyle=g.fillStyle=col;g.lineWidth=lw||2.2;g.lineCap='round';g.beginPath();g.moveTo(x1,y1);g.lineTo(x2-ux*h*.7,y2-uy*h*.7);g.stroke();
  g.beginPath();g.moveTo(x2,y2);g.lineTo(x2-ux*h-uy*h*.48,y2-uy*h+ux*h*.48);g.lineTo(x2-ux*h+uy*h*.48,y2-uy*h-ux*h*.48);g.closePath();g.fill();
  if(lab)T(g,lab,x2+ux*12-uy*0,y2+uy*12,col,'center',13,1)}
function B(g,x,y,r,col){const gr=g.createRadialGradient(x-r*.4,y-r*.4,r*.1,x,y,r);gr.addColorStop(0,'#ffffff');gr.addColorStop(.35,col);gr.addColorStop(1,col);O(g,x,y,r,gr);
  const sh=g.createRadialGradient(x,y,r*.5,x,y,r);sh.addColorStop(0,'rgba(0,0,0,0)');sh.addColorStop(1,'rgba(0,0,0,.28)');O(g,x,y,r,sh)}
function R(g,x,y,w,h,fill,stroke,rad){g.beginPath();g.roundRect?g.roundRect(x,y,w,h,rad||0):g.rect(x,y,w,h);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=1.5;g.stroke()}}
function alpha(c,a){if(c[0]==='#'){const n=parseInt(c.length===4?c.slice(1).split('').map(x=>x+x).join(''):c.slice(1,7),16);return`rgba(${n>>16},${n>>8&255},${n&255},${a})`}return c}
function wl(nm){let r=0,g=0,b=0;if(nm<380||nm>750)return null;if(nm<440){r=(440-nm)/60;b=1}else if(nm<490){g=(nm-440)/50;b=1}else if(nm<510){g=1;b=(510-nm)/20}else if(nm<580){r=(nm-510)/70;g=1}else if(nm<645){r=1;g=(645-nm)/65}else r=1;
  const f=nm<420?.3+.7*(nm-380)/40:nm>700?.3+.7*(750-nm)/50:1;return`rgb(${Math.round(255*r*f)},${Math.round(255*g*f)},${Math.round(255*b*f)})`}
function kcol(t){t/=100;let r,g,b;if(t<=66){r=255;g=99.47*Math.log(t)-161.1;b=t<=19?0:138.5*Math.log(t-10)-305}else{r=329.7*Math.pow(t-60,-.1332);g=288.1*Math.pow(t-60,-.0755);b=255}return`rgb(${cl(r,0,255)|0},${cl(g,0,255)|0},${cl(b,0,255)|0})`}
// a small 3D projection, turned by dragging
function P3(S,x,y,z,cx,cy,s){let c=Math.cos(S.yaw),n=Math.sin(S.yaw);[x,z]=[x*c+z*n,-x*n+z*c];c=Math.cos(S.pit);n=Math.sin(S.pit);[y,z]=[y*c-z*n,y*n+z*c];const k=7/(7+z);return[cx+x*s*k,cy-y*s*k,z]}
function graph(g,x,y,w,h,xl,yl){g.fillStyle=alpha(C.line,.35);g.fillRect(x,y,w,h);L(g,[[x,y],[x,y+h],[x+w,y+h]],C.mut,1.2);T(g,xl,x+w,y+h+11,C.mut,'right',11);T(g,yl,x+3,y-9,C.mut,'left',11)}
const f2=(x,d)=>{if(!isFinite(x))return'∞';const a=Math.abs(x);d=d==null?(a>=100?0:a>=10?1:2):d;return x.toFixed(d)},sci=x=>{if(!x)return'0';const e=Math.floor(Math.log10(Math.abs(x)));return(x/10**e).toFixed(2)+'×10<sup>'+e+'</sup>'};

/* ---------- the simulations ---------- */
const SIMS={};

SIMS.projectile={name:'Projectile launcher',hint:'Change the launch and watch the horizontal and vertical motions run side by side.',
  p:[{k:'v',l:'Launch speed',min:5,max:40,st:1,v:20,u:' m/s'},{k:'a',l:'Angle',min:0,max:85,st:1,v:45,u:'°'},{k:'h',l:'Launch height',min:0,max:40,st:1,v:0,u:' m'},{k:'g',l:'g',min:1.6,max:25,st:.1,v:9.8,u:' m/s²'}],
  t:[{k:'comp',l:'Velocity components',v:1},{k:'strobe',l:'Strobe',v:1},{k:'shadow',l:'Shadows on axes',v:1}],
  btn:[{l:'Launch',f:S=>{S.t=0;S.run=1}}],
  init:S=>{S.t=0;S.run=1;S.wait=0},change:S=>{S.t=0;S.run=1},
  calc(S){const a=S.a*PI/180,ux=S.v*Math.cos(a),uy=S.v*Math.sin(a),tf=(uy+Math.sqrt(uy*uy+2*S.g*S.h))/S.g;return{ux,uy,tf,R:ux*tf,H:S.h+uy*uy/(2*S.g)}},
  step(S,dt){const c=this.calc(S);if(!S.run){if((S.wait+=dt)>1.3){S.t=0;S.run=1;S.wait=0}return}S.t+=dt*Math.max(1,c.tf/4.5);if(S.t>=c.tf){S.t=c.tf;S.run=0}},
  draw(g,S,W,H){const c=this.calc(S),Rm=Math.max(c.R,12),Hm=Math.max(c.H,6),sc=Math.min((W-80)/Rm,(H-60)/Hm),x0=48,y0=H-30,X=x=>x0+x*sc,Y=y=>y0-y*sc,t=S.t;
    g.fillStyle=alpha(C.green,.08);g.fillRect(0,y0,W,30);L(g,[[0,y0],[W,y0]],C.mut,1.5);
    if(S.h>0){R(g,x0-26,Y(S.h),26,S.h*sc,alpha(C.grey,.35),C.grey)}
    const pts=[];for(let i=0;i<=80;i++){const tt=c.tf*i/80;pts.push([X(c.ux*tt),Y(S.h+c.uy*tt-.5*S.g*tt*tt)])}L(g,pts,alpha(C.acc,.45),1.5,[5,5]);
    const tr=[];for(let i=0;i<=60;i++){const tt=t*i/60;tr.push([X(c.ux*tt),Y(S.h+c.uy*tt-.5*S.g*tt*tt)])}L(g,tr,C.acc,2.5);
    if(S.strobe)for(let tt=0;tt<t;tt+=Math.max(.2,c.tf/14)){O(g,X(c.ux*tt),Y(S.h+c.uy*tt-.5*S.g*tt*tt),4,alpha(C.ink,.18))}
    const x=c.ux*t,y=S.h+c.uy*t-.5*S.g*t*t,vy=c.uy-S.g*t,px=X(x),py=Y(y);
    if(S.shadow){O(g,px,y0+12,5,null,C.blue,2);O(g,x0-36+(S.h?0:10),py,5,null,C.red,2);L(g,[[px,py],[px,y0]],alpha(C.blue,.25),1,[3,4]);L(g,[[px,py],[x0-30,py]],alpha(C.red,.25),1,[3,4])}
    if(t>c.uy/S.g&&c.uy>0){L(g,[[X(c.ux*c.uy/S.g),Y(c.H)],[X(c.ux*c.uy/S.g),y0]],alpha(C.purple,.5),1.2,[2,4]);T(g,'max height '+f2(c.H)+' m',X(c.ux*c.uy/S.g)+6,Y(c.H)-10,C.purple,'left',11)}
    if(!S.run){T(g,'range '+f2(c.R)+' m',X(c.R),y0+18,C.ink,'center',12,1)}
    const k=2.4;if(S.comp){A(g,px,py,px+c.ux*k,py,C.blue,2.4,'vₓ');A(g,px,py,px,py-vy*k,C.red,2.4,'v_y');A(g,px,py,px+c.ux*k,py-vy*k,alpha(C.ink,.6),1.6)}
    B(g,px,py,8,C.orange)},
  read(S){const c=this.calc(S),t=S.t,vy=c.uy-S.g*t;return[['t',f2(t)+' s'],['x',f2(c.ux*t)+' m'],['y',f2(S.h+c.uy*t-.5*S.g*t*t)+' m'],['vₓ (constant)',f2(c.ux)+' m/s'],['v_y',f2(vy)+' m/s'],['Time of flight',f2(c.tf)+' s'],['Range',f2(c.R)+' m'],['Max height',f2(c.H)+' m']]}};

SIMS.circular={name:'Circular motion',hint:'The net force always points to the centre. Cut the string to see where the object really wants to go.',
  m:{k:'mode',v:'flat',list:[['flat','Mass on a string'],['cone','Conical pendulum']]},
  p:[{k:'r',l:S=>S.mode==='cone'?'String length':'Radius',min:.5,max:3,st:.1,v:1.5,u:' m'},{k:'v',l:'Speed',min:.5,max:8,st:.1,v:3,u:' m/s'},{k:'m',l:'Mass',min:.1,max:2,st:.1,v:.5,u:' kg'}],
  btn:[{l:'Cut the string',f:S=>{if(S.mode==='flat'&&!S.cut)S.cut={t:0,a:S.ph}}}],
  init:S=>{S.ph=0;S.cut=null},
  cone(S){const g=9.8,q=S.v*S.v/(g*S.r);let lo=0,hi=PI/2-1e-4;for(let i=0;i<40;i++){const m=(lo+hi)/2;(Math.sin(m)*Math.tan(m)<q)?lo=m:hi=m}return lo},
  step(S,dt){if(S.mode==='flat'){if(S.cut){if((S.cut.t+=dt)>3)S.cut=null}else S.ph+=S.v/S.r*dt}else{const th=this.cone(S);S.ph+=S.v/(S.r*Math.sin(th))*dt}},
  draw(g,S,W,H){if(S.mode==='flat'){const cx=W*.4,cy=H/2,sc=(H/2-30)/3,r=S.r*sc;O(g,cx,cy,r,null,alpha(C.mut,.4),1.2);g.setLineDash([]);O(g,cx,cy,4,C.ink);
      let bx,by,ang=S.ph;if(S.cut){const a=S.cut.a,x0=cx+r*Math.cos(a),y0=cy-r*Math.sin(a),d=S.v*sc*S.cut.t;bx=x0-Math.sin(a)*d;by=y0-Math.cos(a)*d;L(g,[[x0,y0],[x0-Math.sin(a)*900,y0-Math.cos(a)*900]],alpha(C.green,.4),1.2,[5,5]);T(g,'no centripetal force: straight line (Newton 1)',12,18,C.green,'left',12,1)}
      else{bx=cx+r*Math.cos(ang);by=cy-r*Math.sin(ang);L(g,[[cx,cy],[bx,by]],C.ink,1.5);const F=S.m*S.v*S.v/S.r,fl=Math.min(110,10+F*4);A(g,bx,by,bx+(cx-bx)/r*fl,by+(cy-by)/r*fl,C.red,2.6,'F');
        A(g,bx,by,bx-Math.sin(ang)*S.v*12,by-Math.cos(ang)*S.v*12,C.green,2.4,'v')}
      B(g,bx,by,6+S.m*4,C.orange)}
    else{const th=this.cone(S),sc=(H-80)/3.2,px=W*.4,py=34,Rc=S.r*Math.sin(th)*sc,hy=py+S.r*Math.cos(th)*sc,bx=px+Rc*Math.cos(S.ph),by=hy+Rc*.28*Math.sin(S.ph);
      R(g,px-50,py-8,100,8,alpha(C.grey,.5));g.beginPath();g.ellipse(px,hy,Math.max(1,Rc),Math.max(1,Rc*.28),0,0,TAU);g.strokeStyle=alpha(C.mut,.45);g.setLineDash([4,4]);g.stroke();g.setLineDash([]);
      L(g,[[px,py],[px,hy]],alpha(C.mut,.4),1,[2,3]);L(g,[[px,py],[bx,by]],C.ink,1.6);B(g,bx,by,6+S.m*4,C.orange);
      const mg=40,Tn=mg/Math.cos(th),ux=(px-bx),uy=(py-by),ul=Math.hypot(ux,uy);A(g,bx,by,bx,by+mg,C.blue,2.4,'mg');A(g,bx,by,bx+ux/ul*Tn,by+uy/ul*Tn,C.red,2.4,'T');
      const dir=Math.sign(px-bx)||1;A(g,bx,by,bx+dir*mg*Math.tan(th)*Math.abs(Math.cos(S.ph)),by,C.green,2.4,'F net');T(g,'θ = '+f2(th*180/PI,1)+'°',px+8,py+24,C.purple,'left',12,1)}},
  read(S){if(S.mode==='flat'){const F=S.m*S.v*S.v/S.r;return[['Centripetal force',f2(F)+' N'],['a = v²/r',f2(S.v*S.v/S.r)+' m/s²'],['ω = v/r',f2(S.v/S.r)+' rad/s'],['Period',f2(TAU*S.r/S.v)+' s']]}
    const th=this.cone(S),r=S.r*Math.sin(th);return[['Angle θ',f2(th*180/PI,1)+'°'],['Radius of circle',f2(r)+' m'],['Tension',f2(S.m*9.8/Math.cos(th))+' N'],['tan θ = v²/rg',f2(Math.tan(th))],['Period',f2(TAU*r/S.v)+' s']]}};

SIMS.banked={name:'Banked curve',hint:'Find the speed where the car needs no friction at all. Go faster or slower and friction has to help.',
  p:[{k:'th',l:'Bank angle',min:0,max:45,st:1,v:20,u:'°'},{k:'v',l:'Speed',min:1,max:45,st:.5,v:15,u:' m/s'},{k:'r',l:'Radius',min:20,max:200,st:5,v:60,u:' m'},{k:'mu',l:'Friction coefficient μ',min:0,max:1,st:.05,v:.3,u:''}],
  init:S=>{S.ph=0},step(S,dt){S.ph+=S.v/S.r*dt*3},
  f(S){const t=S.th*PI/180,g=9.8,ac=S.v*S.v/S.r,N=g*Math.cos(t)+ac*Math.sin(t),f=ac*Math.cos(t)-g*Math.sin(t);return{t,ac,N,f,v0:Math.sqrt(S.r*g*Math.tan(t)),slip:Math.abs(f)>S.mu*N+1e-9}},
  draw(g,S,W,H){const q=this.f(S),cx=W*.36,cy=H*.62,ux=Math.cos(q.t),uy=Math.sin(q.t);
    g.beginPath();g.moveTo(cx-170*ux,cy+170*uy);g.lineTo(cx+170*ux,cy-170*uy);g.lineTo(cx+170*ux,H);g.lineTo(cx-170*ux,H);g.closePath();g.fillStyle=alpha(C.grey,.25);g.fill();L(g,[[cx-170*ux,cy+170*uy],[cx+170*ux,cy-170*uy]],C.mut,2);
    g.save();g.translate(cx,cy);g.rotate(-q.t);R(g,-26,-22,52,22,C.blue,null,5);O(g,-15,0,6,C.ink);O(g,15,0,6,C.ink);g.restore();
    const ox=cx-11*uy*0,oy=cy-11,k=7;A(g,ox,oy,ox,oy+9.8*k,C.blue,2.4,'mg');A(g,ox,oy,ox-uy*q.N*k,oy-ux*q.N*k,C.red,2.4,'N');
    if(Math.abs(q.f)>.05)A(g,ox,oy,ox-ux*q.f*k,oy+uy*q.f*k,C.orange,2.4,'f');A(g,ox,oy,ox-q.ac*k,oy,C.green,2.6,'');T(g,'net force → centre',ox-q.ac*k-6,oy-12,C.green,'right',11,1);
    T(g,'← centre of the curve',14,22,C.mut,'left',12);
    const mx=W-92,my=70;O(g,mx,my,44,null,alpha(C.mut,.5),8);O(g,mx+44*Math.cos(S.ph),my+44*Math.sin(S.ph),5,C.blue);T(g,'top view',mx,my+60,C.mut,'center',11);
    T(g,q.slip?(q.f>0?'Not enough friction: the car slides up and out':'Not enough friction: the car slides down the bank'):Math.abs(q.f)<.1?'No friction needed at this speed':'Friction holds the car on its line',14,H-16,q.slip?C.red:Math.abs(q.f)<.1?C.green:C.ink,'left',13,1)},
  read(S){const q=this.f(S);return[['Ideal speed √(rg tanθ)',f2(q.v0)+' m/s'],['Friction needed per kg',f2(Math.abs(q.f))+(q.f>0?' N down slope':q.f<0?' N up slope':' N')],['Normal force per kg',f2(q.N)+' N'],['Max friction μN',f2(S.mu*q.N)+' N']]}};

SIMS.torque={name:'Torque on a spanner',hint:'Drag the force arrow. Only the part of the force at right angles to the spanner turns it.',
  p:[{k:'F',l:'Force',min:0,max:100,st:1,v:60,u:' N'},{k:'r',l:'Distance from pivot',min:.05,max:.5,st:.01,v:.3,u:' m'},{k:'a',l:'Angle to spanner',min:0,max:180,st:1,v:90,u:'°'}],
  init:S=>{S.spin=0},step(S,dt){S.spin+=S.r*S.F*Math.sin(S.a*PI/180)*dt*.05},
  drag(S,e,W,H){const px=W*.25,py=H*.55,hx=px+S.r/.5*(W*.5),dx=e.x-hx,dy=py-e.y;if(e.ph==='down'&&Math.hypot(dx,dy)>160)return false;S.a=Math.round(cl(Math.atan2(dy,dx)*180/PI,0,180));S.F=Math.round(cl(Math.hypot(dx,dy)/1.3,0,100));return true},
  draw(g,S,W,H){const px=W*.25,py=H*.55,len=W*.55,hx=px+S.r/.5*(W*.5),a=S.a*PI/180,fl=S.F*1.3,fx=hx+Math.cos(a)*fl,fy=py-Math.sin(a)*fl;
    R(g,px-14,py-12,len+28,24,alpha(C.grey,.5),C.grey,12);g.beginPath();for(let i=0;i<6;i++){const q=i/6*TAU+S.spin*.02;g.lineTo(px+15*Math.cos(q),py+15*Math.sin(q))}g.closePath();g.fillStyle=C.ink;g.fill();O(g,px,py,5,C.bg);
    L(g,[[hx-Math.cos(a)*600,py+Math.sin(a)*600],[hx+Math.cos(a)*600,py-Math.sin(a)*600]],alpha(C.purple,.5),1.2,[6,5]);T(g,'line of action',fx+Math.cos(a)*30,fy-Math.sin(a)*30-8,C.purple,'center',11);
    const t=((px-hx)*Math.cos(a)+(hx*0+0)*0)+0,dot=(px-hx)*Math.cos(a)+(py-py)*(-Math.sin(a)),fxp=hx+Math.cos(a)*dot,fyp=py-Math.sin(a)*dot;
    L(g,[[px,py],[fxp,fyp]],C.green,2.4);T(g,'r⊥ = '+f2(S.r*Math.sin(a))+' m',(px+fxp)/2-8,(py+fyp)/2,C.green,'right',12,1);
    A(g,hx,py,fx,fy,C.red,3,'F');O(g,hx,py,4,C.red);O(g,fx,fy,9,alpha(C.red,.15),C.red,1.2);
    const tq=S.r*S.F*Math.sin(a);if(tq>.2){const rr=40,sw=Math.min(PI*1.4,tq/30*PI);g.strokeStyle=C.orange;g.lineWidth=3;g.beginPath();g.arc(px,py,rr,-PI/2,-PI/2-sw,true);g.stroke();T(g,'anticlockwise',px-rr-8,py-rr,C.orange,'right',11,1)}},
  read(S){const s=Math.sin(S.a*PI/180);return[['τ = rF sinθ',f2(S.r*S.F*s)+' N m'],['F⊥ = F sinθ',f2(S.F*s)+' N'],['r⊥',f2(S.r*s)+' m']]}};

SIMS.gravfield={name:'Gravitational field',hint:'Drag the masses. Click empty space to drop a test mass and watch it fall.',
  p:[{k:'M1',l:'Mass A (Earth masses)',min:.5,max:5,st:.1,v:1,u:''},{k:'M2',l:'Mass B (Earth masses)',min:0,max:3,st:.1,v:.3,u:''}],
  t:[{k:'lines',l:'Field lines',v:1}],btn:[{l:'Clear test masses',f:S=>{S.probes=[]}}],
  init(S,W,H){S.m=[{x:W*.38,y:H/2},{x:W*.74,y:H*.45}];S.probes=[]},
  gf(S,x,y){let gx=0,gy=0;[[S.m[0],S.M1],[S.m[1],S.M2]].forEach(([p,M])=>{if(!M)return;const dx=p.x-x,dy=p.y-y,r2=Math.max(dx*dx+dy*dy,400),r=Math.sqrt(r2),gm=9.8*M*1600/r2;gx+=gm*dx/r;gy+=gm*dy/r});return[gx,gy]},
  drag(S,e){if(e.ph==='down'){S.dm=S.m.findIndex((p,i)=>(i||1)&&Math.hypot(p.x-e.x,p.y-e.y)<26&&(i?S.M2:S.M1));if(S.dm<0){S.probes.push({x:e.x,y:e.y,vx:0,vy:0,tr:[]});if(S.probes.length>8)S.probes.shift()}return true}if(S.dm>=0&&S.dm!=null){S.m[S.dm].x=e.x;S.m[S.dm].y=e.y}if(e.ph==='up')S.dm=null;return true},
  step(S,dt){for(const p of S.probes){if(p.dead)continue;for(let i=0;i<6;i++){const[gx,gy]=this.gf(S,p.x,p.y);p.vx+=gx*dt/6*6;p.vy+=gy*dt/6*6;p.x+=p.vx*dt/6;p.y+=p.vy*dt/6;
      if(S.m.some((m,j)=>(j?S.M2:S.M1)&&Math.hypot(m.x-p.x,m.y-p.y)<14+(j?S.M2:S.M1)*4)){p.dead=1;break}}p.tr.push([p.x,p.y]);if(p.tr.length>220)p.tr.shift()}},
  draw(g,S,W,H){for(let y=14;y<H;y+=26)for(let x=14;x<W;x+=26){const[gx,gy]=this.gf(S,x,y),m=Math.hypot(gx,gy),l=cl(Math.log(1+m)*5,2,12);A(g,x-gx/m*l/2,y-gy/m*l/2,x+gx/m*l/2,y+gy/m*l/2,alpha(C.blue,cl(.15+m/30,.15,.8)),1.3)}
    if(S.lines){for(let i=0;i<36;i++){const a=i/36*TAU;let x=W/2+Math.cos(a)*Math.max(W,H),y=H/2+Math.sin(a)*Math.max(W,H);x=cl(x,0,W);y=cl(y,0,H);const pts=[[x,y]];
      for(let s=0;s<260;s++){const[gx,gy]=this.gf(S,x,y),m=Math.hypot(gx,gy)||1;x+=gx/m*4;y+=gy/m*4;pts.push([x,y]);if(S.m.some((q,j)=>(j?S.M2:S.M1)&&Math.hypot(q.x-x,q.y-y)<12))break}L(g,pts,alpha(C.acc,.35),1.2)}}
    for(const p of S.probes){L(g,p.tr,alpha(C.orange,.7),1.8);O(g,p.x,p.y,4,C.orange)}
    S.m.forEach((p,i)=>{const M=i?S.M2:S.M1;if(M)B(g,p.x,p.y,10+M*4,i?C.grey:C.blue);if(M)T(g,i?'B':'A',p.x,p.y-18-M*4,C.ink,'center',12,1)});
    if(S.mx!=null){const[gx,gy]=this.gf(S,S.mx,S.my),m=Math.hypot(gx,gy);A(g,S.mx,S.my,S.mx+gx/m*Math.min(40,m*4),S.my+gy/m*Math.min(40,m*4),C.red,2.2);T(g,f2(m)+' N/kg',S.mx+10,S.my-12,C.red,'left',12,1)}},
  read(S){const d=Math.hypot(S.m[0].x-S.m[1].x,S.m[0].y-S.m[1].y)/40;return[['g = GM/r²','field strength falls with r²'],['Distance A–B',f2(d)+' Earth radii'],['Force between A and B',S.M2?f2(S.M1*S.M2/(d*d))+' × (GM²/R²)':'—']]}};

SIMS.cannon={name:'Newton’s cannon',hint:'Fire from the mountain at different speeds: fall back, orbit, or escape.',
  m:{k:'alt',v:'leo',list:[['leo','Newton’s mountain (2 000 km)'],['geo','Geostationary (35 786 km)']]},
  p:[{k:'v',l:'Launch speed',min:0,max:12,st:.1,v:6.9,u:' km/s'}],btn:[{l:'Fire',f(S){SIMS.cannon.fire(S)}},{l:'Clear',f:S=>{S.shots=[]}}],
  init:S=>{S.shots=[];S.auto=0},change(S,k){if(k==='alt'){S.shots=[];S.v=S.alt==='geo'?3.1:6.9;return'sync'}},
  GM:3.986e14,R:6.371e6,r0(S){return this.R+(S.alt==='geo'?3.5786e7:2e6)},
  fire(S){const r=this.r0(S);S.shots.push({x:0,y:r,vx:S.v*1e3,vy:0,tr:[],st:'',col:[C.orange,C.red,C.green,C.purple,C.blue][S.shots.length%5],ang:0});if(S.shots.length>5)S.shots.shift()},
  step(S,dt){if(!S.shots.length&&(S.auto+=dt)>.6)this.fire(S);const r0=this.r0(S),warp=TAU*Math.sqrt(r0**3/this.GM)/7;
    for(const s of S.shots){if(s.st==='crash'||s.st==='gone')continue;const n=40,h=warp*dt/n;for(let i=0;i<n;i++){const r=Math.hypot(s.x,s.y),a=-this.GM/(r*r*r);s.vx+=a*s.x*h;s.vy+=a*s.y*h;s.x+=s.vx*h;s.y+=s.vy*h;
        const r2=Math.hypot(s.x,s.y);if(r2<this.R){s.st='crash';break}if(r2>r0*6){s.st='gone';break}}s.tr.push([s.x,s.y]);if(s.tr.length>900)s.tr.shift()}},
  draw(g,S,W,H){const r0=this.r0(S),k=Math.min(W,H)*.4/(S.alt==='geo'?r0:r0*1.6),cx=W/2,cy=H/2,X=x=>cx+x*k,Y=y=>cy-y*k,Rp=this.R*k;
    const at=g.createRadialGradient(cx,cy,Rp,cx,cy,Rp*1.12);at.addColorStop(0,alpha(C.acc,.35));at.addColorStop(1,alpha(C.acc,0));O(g,cx,cy,Rp*1.12,at);
    const pg=g.createRadialGradient(cx-Rp*.4,cy-Rp*.4,Rp*.1,cx,cy,Rp);pg.addColorStop(0,'#6fb7ff');pg.addColorStop(.6,'#2563eb');pg.addColorStop(1,'#123a8c');O(g,cx,cy,Rp,pg);
    g.fillStyle='rgba(34,160,90,.75)';[[-.3,-.2,.35],[.25,.3,.3],[.1,-.5,.22]].forEach(([a,b,c])=>{g.beginPath();g.ellipse(cx+a*Rp,cy+b*Rp,c*Rp,c*Rp*.6,a,0,TAU);g.fill()});
    const my=Y(r0);g.beginPath();g.moveTo(cx-14,cy-Rp+2);g.lineTo(cx,my);g.lineTo(cx+14,cy-Rp+2);g.fillStyle=C.grey;g.fill();R(g,cx-2,my-6,16,6,C.ink);
    O(g,cx,cy,r0*k,null,alpha(C.mut,.3),1);
    for(const s of S.shots){L(g,s.tr.map(p=>[X(p[0]),Y(p[1])]),s.col,3);if(s.st==='crash')T(g,'✕',X(s.x),Y(s.y),C.red,'center',14,1);else O(g,X(s.x),Y(s.y),4,s.col)}},
  read(S){const r=this.r0(S),vo=Math.sqrt(this.GM/r)/1e3,ve=vo*Math.SQRT2,v=S.v,E=.5*(v*1e3)**2-this.GM/r;
    return[['Orbital speed √(GM/r)',f2(vo)+' km/s'],['Escape speed √(2GM/r)',f2(ve)+' km/s'],['This shot',v<vo*.98?(v<vo*.75?'falls back to Earth':'ellipse: may hit Earth'):v<vo*1.02?'circular orbit':v<ve?'elliptical orbit':'escapes'],['Total energy per kg',sci(E)+' J (K + U)']]}};

SIMS.kepler={name:'Kepler’s laws',hint:'Equal areas in equal times: the planet speeds up near the Sun. Change the shape and the size of the orbit.',
  p:[{k:'e',l:'Eccentricity',min:0,max:.85,st:.01,v:.55,u:''},{k:'a',l:'Semi-major axis',min:.5,max:2,st:.05,v:1,u:' AU'}],t:[{k:'areas',l:'Equal-area sectors',v:1}],
  init(S){const GM=4*PI*PI,r=S.a*(1-S.e);S.x=-r;S.y=0;S.vx=0;S.vy=-Math.sqrt(GM*(1+S.e)/(S.a*(1-S.e)));S.t=0;S.sec=[];S.cur=[[0,0],[S.x,S.y]];S.lt=0},change(S){this.init(S)},
  step(S,dt){const GM=4*PI*PI,Tp=Math.pow(S.a,1.5),h=dt*Tp/6/30;for(let i=0;i<30;i++){const r=Math.hypot(S.x,S.y),q=-GM/r**3;S.vx+=q*S.x*h;S.vy+=q*S.y*h;S.x+=S.vx*h;S.y+=S.vy*h;S.t+=h;
      if(S.t-S.lt>=Tp/12){S.sec.push(S.cur);if(S.sec.length>12)S.sec.shift();S.cur=[[0,0],[S.x,S.y]];S.lt+=Tp/12}else if(i%5===0)S.cur.push([S.x,S.y])}},
  draw(g,S,W,H){const b=S.a*Math.sqrt(1-S.e*S.e),k=Math.min((W-80)/(2*S.a),(H-40)/(2*b)),cx=W*.5,cy=H/2,sx=cx-S.a*S.e*k,X=x=>sx+x*k,Y=y=>cy-y*k;
    g.beginPath();g.ellipse(cx,cy,S.a*k,b*k,0,0,TAU);g.strokeStyle=alpha(C.mut,.5);g.setLineDash([4,4]);g.lineWidth=1.2;g.stroke();g.setLineDash([]);
    if(S.areas)S.sec.concat([S.cur]).forEach((s,i,arr)=>{g.beginPath();s.forEach((p,j)=>j?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1])));g.closePath();g.fillStyle=alpha(i%2?C.acc:C.purple,i===arr.length-1?.35:.18);g.fill()});
    const sg=g.createRadialGradient(X(0),Y(0),2,X(0),Y(0),22);sg.addColorStop(0,'#fff7c2');sg.addColorStop(.4,'#fbbf24');sg.addColorStop(1,'rgba(251,191,36,0)');O(g,X(0),Y(0),22,sg);
    O(g,cx+S.a*S.e*k,cy,3,alpha(C.mut,.6));T(g,'empty focus',cx+S.a*S.e*k,cy+14,C.mut,'center',10);
    const px=X(S.x),py=Y(S.y),v=Math.hypot(S.vx,S.vy);A(g,px,py,px+S.vx*5,py-S.vy*5,C.green,2.2,'v');B(g,px,py,7,C.blue);T(g,'perihelion',X(-S.a*(1-S.e)),cy-14,C.mut,'center',10);T(g,'aphelion',X(S.a*(1+S.e)),cy-14,C.mut,'center',10)},
  read(S){const r=Math.hypot(S.x,S.y),v=Math.hypot(S.vx,S.vy)*4.74;return[['Distance from Sun',f2(r)+' AU'],['Speed',f2(v)+' km/s'],['Period T',f2(Math.pow(S.a,1.5))+' years'],['T² / a³',f2(1)+' (same for every planet)']]}};

SIMS.efield={name:'Electric field',hint:'Drag the charges. Add more. Lines leave positive charges and end on negative ones.',
  m:{k:'mode',v:'dipole',list:[['dipole','Opposite charges'],['like','Like charges'],['single','One charge']]},
  btn:[{l:'+ charge',f:(S,W,H)=>{S.q.push({x:rnd(W*.2,W*.8),y:rnd(H*.2,H*.8),q:1});S.dirty=1}},{l:'− charge',f:(S,W,H)=>{S.q.push({x:rnd(W*.2,W*.8),y:rnd(H*.2,H*.8),q:-1});S.dirty=1}}],
  t:[{k:'pot',l:'Potential shading',v:1}],
  change(S,k){if(k==='mode')this.init(S,S.W,S.H);else S.dirty=1},init(S,W,H){S.q=S.mode==='single'?[{x:W/2,y:H/2,q:1}]:[{x:W*.36,y:H/2,q:1},{x:W*.64,y:H/2,q:S.mode==='like'?1:-1}];S.dirty=1},
  E(S,x,y){let ex=0,ey=0;for(const c of S.q){const dx=x-c.x,dy=y-c.y,r2=Math.max(dx*dx+dy*dy,30),r=Math.sqrt(r2);ex+=c.q*dx/(r2*r)*1e4;ey+=c.q*dy/(r2*r)*1e4}return[ex,ey]},
  drag(S,e){if(e.ph==='down')S.dg=S.q.find(c=>Math.hypot(c.x-e.x,c.y-e.y)<20)||null;if(S.dg){S.dg.x=e.x;S.dg.y=e.y;S.dirty=1}if(e.ph==='up')S.dg=null;return!!S.dg||e.ph!=='down'},
  build(S,W,H){S.lines=[];const pos=S.q.filter(c=>c.q>0),src=pos.length?pos:S.q,sg=pos.length?1:-1;
    for(const c of src)for(let i=0;i<16;i++){const a=i/16*TAU;let x=c.x+Math.cos(a)*10,y=c.y+Math.sin(a)*10;const pts=[[x,y]];for(let s=0;s<500;s++){const[ex,ey]=this.E(S,x,y),m=Math.hypot(ex,ey)||1;x+=sg*ex/m*3;y+=sg*ey/m*3;pts.push([x,y]);
      if(x<-20||y<-20||x>W+20||y>H+20)break;if(S.q.some(o=>o!==c&&Math.hypot(o.x-x,o.y-y)<8))break}S.lines.push(pts)}
    if(S.pot){const w=96,h=Math.round(96*H/W),im=new ImageData(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=i/w*W,y=j/h*H;let v=0;for(const c of S.q)v+=c.q/Math.max(Math.hypot(x-c.x,y-c.y),6);v=cl(v*40,-1,1);const o=(j*w+i)*4;
      if(v>0){im.data[o]=220;im.data[o+1]=60;im.data[o+2]=40}else{im.data[o]=40;im.data[o+1]=90;im.data[o+2]=220}im.data[o+3]=Math.abs(v)*70}S.pm=im;S.pc=S.pc||D.createElement('canvas');S.pc.width=w;S.pc.height=h;S.pc.getContext('2d').putImageData(im,0,0)}S.dirty=0},
  draw(g,S,W,H){if(S.dirty||S.lw!==W){this.build(S,W,H);S.lw=W}if(S.pot&&S.pc){g.imageSmoothingEnabled=true;g.drawImage(S.pc,0,0,W,H)}
    for(const l of S.lines){L(g,l,alpha(C.ink,.55),1.2);const m=l[Math.floor(l.length/2)],n=l[Math.min(l.length-1,Math.floor(l.length/2)+2)];if(m&&n&&l.length>6)A(g,m[0],m[1],n[0],n[1],alpha(C.ink,.6),1.2)}
    for(const c of S.q){B(g,c.x,c.y,11,c.q>0?C.red:C.blue);T(g,c.q>0?'+':'−',c.x,c.y+1,'#fff','center',15,1)}
    if(S.mx!=null&&!S.dg){const[ex,ey]=this.E(S,S.mx,S.my),m=Math.hypot(ex,ey);if(m>0){const l=cl(Math.log(1+m)*9,8,60);A(g,S.mx,S.my,S.mx+ex/m*l,S.my+ey/m*l,C.orange,2.4,'E')}}},
  read(S){return[['Field lines','start on +, end on −'],['Charges',S.q.length+''],['Arrow at the pointer','force on a + test charge']]}};

SIMS.plates={name:'Charged particle between plates',hint:'The particle bends towards the plate of opposite sign. Add a magnetic field and balance the two forces.',
  m:{k:'pt',v:'e',list:[['e','Electron'],['p','Proton'],['a','Alpha particle']]},
  p:[{k:'V',l:'Plate voltage',min:0,max:1000,st:10,v:300,u:' V'},{k:'v',l:'Entry speed',min:1,max:5,st:.1,v:2.5,u:' ×10⁷ m/s'},{k:'B',l:'Magnetic field (into page)',min:0,max:3,st:.05,v:0,u:' mT'}],
  init(S){S.ph=0;S.dirty=1},change(S){S.dirty=1;S.ph=0},
  P:{e:[9.11e-31,-1.6e-19],p:[1.673e-27,1.6e-19],a:[6.64e-27,3.2e-19]},
  path(S){const[m,q]=this.P[S.pt],L1=.08,Dd=.12,d=.04,E=S.V/d,Bf=S.B*1e-3;let x=0,y=0,vx=S.v*1e7,vy=0;const dt=(L1+Dd)/vx/800,pts=[[0,0]];let hit=false;
    for(let i=0;i<3000&&x<L1+Dd;i++){let ax=0,ay=0;if(x<L1){ay=q*(-E)/m;ax+=q*(vy*Bf)/m*-1;ay+=q*(vx*Bf)/m*1;}vx+=ax*dt;vy+=ay*dt;x+=vx*dt;y+=vy*dt;pts.push([x,y]);if(x<L1&&Math.abs(y)>d/2){hit=true;break}}
    return{pts,hit,y,E,Fe:Math.abs(q)*E,Fb:Math.abs(q)*S.v*1e7*Bf}},
  step(S,dt){S.ph=(S.ph+dt/1.8)%1.25},
  draw(g,S,W,H){if(S.dirty){S.pp=this.path(S);S.dirty=0}const p=S.pp,x0=40,xs=(W-80)/.2,ys=(H*.5)/.04,cy=H/2,X=x=>x0+x*xs,Y=y=>cy-y*ys;
    R(g,X(0),Y(.02)-10,.08*xs,10,C.red);R(g,X(0),Y(-.02),.08*xs,10,C.blue);T(g,'+ + + + + +',X(.04),Y(.02)-5,'#fff','center',11,1);T(g,'− − − − − −',X(.04),Y(-.02)+5,'#fff','center',11,1);
    for(let x=.008;x<.08;x+=.016)A(g,X(x),Y(.016),X(x),Y(-.016),alpha(C.orange,.35),1.2);
    if(S.B>0)for(let x=.012;x<.08;x+=.016)for(let y=-.012;y<=.0121;y+=.012)T(g,'⊗',X(x+.008),Y(y),alpha(C.purple,.6),'center',12);
    R(g,W-40,20,8,H-40,alpha(C.green,.35),C.green);T(g,'screen',W-36,12,C.green,'center',10);
    L(g,p.pts.map(q=>[X(q[0]),Y(q[1])]),alpha(C.acc,.35),1.4,[4,4]);const n=Math.floor(cl(S.ph,0,1)*(p.pts.length-1)),q=p.pts[n];L(g,p.pts.slice(0,n+1).map(q=>[X(q[0]),Y(q[1])]),C.acc,2.4);
    B(g,X(q[0]),Y(q[1]),6,S.pt==='e'?C.blue:C.red);if(!p.hit)O(g,W-36,Y(p.y),5,'rgba(120,255,160,.9)');else if(S.ph>1)T(g,'hits the plate',X(q[0]),Y(q[1])+(q[1]>0?-14:14),C.red,'center',12,1)},
  read(S){const p=S.pp||this.path(S);return[['E = V/d',f2(p.E/1e3,1)+' kV/m'],['Electric force qE',sci(p.Fe)+' N'],['Magnetic force qvB',sci(p.Fb)+' N'],['Speed for no deflection E/B',S.B?sci(p.E/(S.B*1e-3))+' m/s':'add a B field'],['Deflection at screen',p.hit?'hits plate':f2(p.y*1e3,1)+' mm']]}};

SIMS.bfield={name:'Charge in a magnetic field',hint:'The force is always at right angles to the velocity, so the charge moves in a circle. Tilt the velocity for a helix.',
  m:{k:'mode',v:'flat',list:[['flat','Circle'],['helix','Helix (3D, drag to turn)']]},
  p:[{k:'v',l:'Speed',min:1,max:10,st:.1,v:5,u:''},{k:'B',l:'Field strength',min:.3,max:3,st:.05,v:1,u:''},{k:'m',l:'Mass',min:1,max:4,st:.1,v:1,u:''},{k:'al',l:'Angle of v to B',min:5,max:90,st:1,v:60,u:'°',when:'helix'}],
  t:[{k:'neg',l:'Negative charge',v:0},{k:'into',l:'B into the page',v:1}],rot:1,
  init(S,W,H){S.x=W*.45;S.y=H*.5;S.vx=1;S.vy=0;S.tr=[];S.t=0},change(S,k){if(k==='mode'||k==='neg'||k==='into')this.init(S,S.W,S.H)},
  w(S){return(S.neg?-1:1)*(S.into?1:-1)*S.B/S.m*1.9},
  step(S,dt){const w=this.w(S);S.t+=dt;if(S.mode==='flat'){const sp=S.v*30,a=w*dt,c=Math.cos(a),s=Math.sin(a),vx=S.vx*c-S.vy*s,vy=S.vx*s+S.vy*c;S.vx=vx;S.vy=vy;S.x+=vx*sp*dt;S.y-=vy*sp*dt;
      S.tr.push([S.x,S.y]);if(S.tr.length>500)S.tr.shift();if(S.x<-40||S.x>S.W+40||S.y<-40||S.y>S.H+40)this.init(S,S.W,S.H)}},
  draw(g,S,W,H){const w=this.w(S);if(S.mode==='flat'){for(let y=20;y<H;y+=40)for(let x=20;x<W;x+=40)T(g,S.into?'×':'•',x,y,alpha(C.purple,.45),'center',S.into?16:22);
      L(g,S.tr,alpha(C.acc,.7),2);const r=S.v*30/Math.abs(w);const fx=-S.vy*Math.sign(w),fy=-S.vx*Math.sign(w);
      A(g,S.x,S.y,S.x+S.vx*S.v*7,S.y-S.vy*S.v*7,C.green,2.4,'v');A(g,S.x,S.y,S.x+fx*38,S.y+fy*38,C.red,2.4,'F');B(g,S.x,S.y,7,S.neg?C.blue:C.red);T(g,S.neg?'−':'+',S.x,S.y+1,'#fff','center',11,1);
      T(g,'r = mv/qB = '+f2(r/30)+' units',12,H-14,C.ink,'left',12,1)}
    else{const cx=W/2,cy=H/2,s=Math.min(W,H)/6,al=S.al*PI/180,vp=S.v*Math.cos(al)*.12,vr=S.v*Math.sin(al)/Math.abs(w)*.18,pts=[];
      for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z+=2){const a=P3(S,-3,y*1.2,z*1.2,cx,cy,s),b=P3(S,3,y*1.2,z*1.2,cx,cy,s);A(g,a[0],a[1],b[0],b[1],alpha(C.purple,.35),1.2)}const bl=P3(S,3,1.5,1.2,cx,cy,s);T(g,'B',bl[0],bl[1],C.purple,'center',13,1);
      for(let i=0;i<=400;i++){const tt=S.t-4+i/100,x=((vp*tt*4)%6+9)%6-3;pts.push(P3(S,x,vr*Math.cos(w*tt),vr*Math.sin(w*tt),cx,cy,s))}
      for(let i=1;i<pts.length;i++){if(Math.abs(pts[i][0]-pts[i-1][0])>s*2)continue;L(g,[pts[i-1],pts[i]],alpha(C.acc,.2+.8*i/pts.length),2)}const e=pts[pts.length-1];B(g,e[0],e[1],7,S.neg?C.blue:C.red)}},
  read(S){const w=Math.abs(this.w(S)),al=S.mode==='helix'?S.al*PI/180:PI/2;return[['Radius r = mv⊥/qB',f2(S.v*Math.sin(al)*30/w/30)+' units'],['Period T = 2πm/qB',f2(TAU/w)+' s'],['Force',(S.neg?'negative':'positive')+' charge, F = qv×B']]}};

SIMS.wire={name:'Force on a current-carrying wire',hint:'F = BIL sinθ. Turn the wire against the field; drag the scene to look around it.',
  m:{k:'mode',v:'one',list:[['one','Wire in a field'],['par','Two parallel wires']]},
  p:[{k:'th',l:'Angle to field',min:0,max:180,st:1,v:90,u:'°',when:'one'},{k:'I',l:'Current I',min:0,max:10,st:.1,v:5,u:' A',when:'one'},{k:'B',l:'Field B',min:0,max:1,st:.01,v:.5,u:' T',when:'one'},
     {k:'I1',l:'Current in wire 1',min:-10,max:10,st:.5,v:6,u:' A',when:'par'},{k:'I2',l:'Current in wire 2',min:-10,max:10,st:.5,v:6,u:' A',when:'par'}],rot:1,
  init(S,W){S.t=0;S.w1=W*.38;S.w2=W*.62},step(S,dt){S.t+=dt},
  drag(S,e,W,H){if(S.mode!=='par')return false;if(e.ph==='down'){S.dw=Math.abs(e.x-S.w1)<24&&Math.abs(e.y-H/2)<30?1:Math.abs(e.x-S.w2)<24&&Math.abs(e.y-H/2)<30?2:0;return!!S.dw}if(S.dw===1)S.w1=cl(e.x,20,S.w2-30);if(S.dw===2)S.w2=cl(e.x,S.w1+30,W-20);if(e.ph==='up')S.dw=0;return true},
  draw(g,S,W,H){if(S.mode==='one'){const cx=W*.45,cy=H*.55,s=Math.min(W,H)/5.5,t=S.th*PI/180;
      const n=P3(S,-2.6,0,0,cx,cy,s),so=P3(S,2.6,0,0,cx,cy,s);R(g,n[0]-24,n[1]-30,30,60,C.red,null,4);T(g,'N',n[0]-9,n[1],'#fff','center',14,1);R(g,so[0]-6,so[1]-30,30,60,C.blue,null,4);T(g,'S',so[0]+9,so[1],'#fff','center',14,1);
      for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){if(!y&&!z)continue;const a=P3(S,-2.2,y*.7,z*.7,cx,cy,s),b=P3(S,2.2,y*.7,z*.7,cx,cy,s);A(g,a[0],a[1],b[0],b[1],alpha(C.purple,.3),1.2)}
      const d=[Math.cos(t),Math.sin(t)],w1=P3(S,-d[0]*1.6,-d[1]*1.6,0,cx,cy,s),w2=P3(S,d[0]*1.6,d[1]*1.6,0,cx,cy,s);L(g,[w1,w2],C.orange,6);
      for(let i=0;i<6;i++){const f=((S.t*.35*Math.max(.2,S.I/5)+i/6)%1)*2-1,p=P3(S,d[0]*1.6*f,d[1]*1.6*f,0,cx,cy,s);O(g,p[0],p[1],2.5,'#fff')}
      const F=S.B*S.I*Math.sin(t),o=P3(S,0,0,0,cx,cy,s),fe=P3(S,0,0,-F*.55,cx,cy,s);if(Math.abs(F)>.02)A(g,o[0],o[1],fe[0],fe[1],C.green,3,'F');T(g,'I',w2[0]+10,w2[1],C.orange,'left',13,1)}
    else{const cy=H/2,k=2e-7;for(let y=12;y<H;y+=24)for(let x=12;x<W;x+=24){let bx=0,by=0;[[S.w1,S.I1],[S.w2,S.I2]].forEach(([wx,I])=>{const dx=x-wx,dy=y-cy,r2=Math.max(dx*dx+dy*dy,80);bx+=-I*dy/r2;by+=I*dx/r2});const m=Math.hypot(bx,by);if(m<1e-4)continue;const l=8;A(g,x-bx/m*l/2,y+by/m*l/2*-1,x+bx/m*l/2,y-by/m*l/2*-1,alpha(C.purple,cl(m*12,.15,.75)),1.2)}
      const d=(S.w2-S.w1)/1000,F=k*S.I1*S.I2/d,att=S.I1*S.I2>0;[[S.w1,S.I1,1],[S.w2,S.I2,-1]].forEach(([wx,I,sg])=>{O(g,wx,cy,14,C.bg,C.orange,3);T(g,I>0?'•':I<0?'×':'',wx,cy+1,C.orange,'center',I>0?26:18,1);
        if(S.I1&&S.I2){const L2=cl(Math.abs(F)*6e5,10,70)*(att?sg:-sg);A(g,wx+sg*16*(att?1:-1)*0+ (att?sg*16:-sg*16),cy,wx+L2+(att?sg*16:-sg*16),cy,C.green,2.6,'F')}});
      T(g,att?'Same direction: the wires attract':'Opposite directions: the wires repel',12,18,C.ink,'left',13,1);T(g,'• out of page   × into page   drag a wire',12,H-14,C.mut,'left',11)}},
  read(S){if(S.mode==='one')return[['F = BIL sinθ (per metre)',f2(S.B*S.I*Math.sin(S.th*PI/180))+' N'],['Direction','right-hand palm rule'],['Largest when','wire ⟂ field']];const d=(S.w2-S.w1)/1000;return[['Separation d',f2(d*100,1)+' cm'],['F/l = μ₀I₁I₂/(2πd)',sci(Math.abs(2e-7*S.I1*S.I2/d))+' N/m']]}};

SIMS.flux={name:'Magnetic flux and induction',hint:'Flux Φ = BA cosθ. A changing flux induces an emf; the induced current opposes the change (Lenz).',
  m:{k:'mode',v:'loop',list:[['loop','Rotating loop'],['magnet','Magnet and coil (drag the magnet)']]},
  p:[{k:'w',l:'Rotation speed',min:0,max:4,st:.1,v:1,u:' rad/s',when:'loop'},{k:'B',l:'Field B',min:.1,max:1,st:.05,v:.5,u:' T',when:'loop'},{k:'N',l:'Turns in coil',min:1,max:20,st:1,v:8,u:'',when:'magnet'}],
  t:[{k:'auto',l:'Move the magnet for me',v:1,when:'magnet'},{k:'flip',l:'S pole first',v:0,when:'magnet'}],rot:1,pit:.25,yaw:.5,
  init(S,W){S.ph=0;S.hist=[];S.mxp=W*.18;S.lp=null;S.emf=0;S.t=0},change(S,k){if(k==='mode')this.init(S,S.W)},
  drag(S,e,W,H){if(S.mode!=='magnet')return false;if(e.ph==='down'){if(Math.abs(e.x-S.mxp)>70||Math.abs(e.y-H/2)>30)return false;S.dmg=1;S.auto=0;S.ui&&S.ui.sync()}if(S.dmg)S.mxp=cl(e.x,40,W*.75);if(e.ph==='up')S.dmg=0;return true},
  phi(S){if(S.mode==='loop')return S.B*Math.cos(S.ph);const cx=S.W*.62,d=(S.mxp+40-cx)/60;return(S.flip?-1:1)/Math.pow(1+d*d,1.5)},
  step(S,dt){S.t+=dt;if(S.mode==='loop')S.ph+=S.w*dt;else if(S.auto)S.mxp=S.W*.38+Math.sin(S.t*1.3)*S.W*.2;const f=this.phi(S);if(S.lp!=null&&dt>0){const e=-(S.mode==='magnet'?S.N:1)*(f-S.lp)/dt;S.emf+=(e-S.emf)*.25}S.lp=f;
    S.hist.push([f,S.emf]);if(S.hist.length>240)S.hist.shift()},
  draw(g,S,W,H){const gw=Math.min(240,W*.34),gx=W-gw-12;
    if(S.mode==='loop'){const cx=(W-gw)*.48,cy=H*.55,s=Math.min(W-gw,H)/5;for(let x=-2;x<=2;x+=1)for(let z=-1;z<=1;z+=1){const a=P3(S,x*.8,-1.8,z*.8,cx,cy,s),b=P3(S,x*.8,1.8,z*.8,cx,cy,s);A(g,a[0],a[1],b[0],b[1],alpha(C.purple,.35),1.2)}
      const pv=[Math.cos(S.ph),-Math.sin(S.ph),0],c=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([a,b])=>P3(S,pv[0]*a*.9,pv[1]*a*.9,b*.9,cx,cy,s));g.beginPath();c.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();
      g.fillStyle=alpha(C.acc,.1+.35*Math.abs(Math.cos(S.ph)));g.fill();g.strokeStyle=C.orange;g.lineWidth=4;g.stroke();const o=P3(S,0,0,0,cx,cy,s),nn=P3(S,Math.sin(S.ph)*1.3,Math.cos(S.ph)*1.3,0,cx,cy,s);A(g,o[0],o[1],nn[0],nn[1],C.green,2,'n');
      const ax1=P3(S,0,0,-1.6,cx,cy,s),ax2=P3(S,0,0,1.6,cx,cy,s);L(g,[ax1,ax2],alpha(C.ink,.4),1.2,[4,4]);T(g,'B',P3(S,1.6,1.9,0,cx,cy,s)[0],P3(S,1.6,1.9,0,cx,cy,s)[1],C.purple,'center',13,1)}
    else{const cx=W*.62-gw*.35,cy=H/2;for(let i=0;i<S.N;i++){const x=cx-30+i*(60/Math.max(1,S.N-1||1));g.beginPath();g.ellipse(x,cy,8,46,0,0,TAU);g.strokeStyle=C.orange;g.lineWidth=2.4;g.stroke()}
      const mx=S.mxp-gw*.0;R(g,mx-60,cy-16,50,32,S.flip?C.blue:C.red,null,4);R(g,mx-10,cy-16,50,32,S.flip?C.red:C.blue,null,4);T(g,S.flip?'S':'N',mx+15,cy,'#fff','center',14,1);T(g,S.flip?'N':'S',mx-35,cy,'#fff','center',14,1);
      const e=S.emf;if(Math.abs(e)>.05){const toward=(e>0)!==!!S.flip;T(g,'induced '+(toward?(S.flip?'S':'N'):(S.flip?'N':'S'))+' pole faces the magnet',cx-30,cy-64,C.green,'center',12,1);T(g,toward?'(repels the approaching magnet)':'(attracts the leaving magnet)',cx-30,cy-48,C.green,'center',11)}
      for(let i=0;i<5;i++){const f=((S.t*Math.abs(e)*.6+i/5)%1),y=cy-46+f*92;if(Math.abs(e)>.05)O(g,cx-30+ (e>0?f:1-f)*60,e>0?y:cy+46-f*92,2.6,C.orange)}
      const gx0=cx-30,gy0=34;g.beginPath();g.arc(gx0,gy0+20,26,PI*1.15,PI*1.85);g.strokeStyle=C.mut;g.lineWidth=1.5;g.stroke();const na=-PI/2+cl(e/3,-1,1)*.7;A(g,gx0,gy0+20,gx0+Math.cos(na)*24,gy0+20+Math.sin(na)*24,C.red,2);T(g,'G',gx0,gy0+28,C.mut,'center',10,1)}
    graph(g,gx,30,gw,H-70,'time','');T(g,'Φ',gx+8,40,C.blue,'left',12,1);T(g,'emf',gx+24,40,C.red,'left',12,1);const mf=S.mode==='loop'?Math.max(S.B,.1)*1.1:1.1,me=Math.max(.5,...S.hist.map(h=>Math.abs(h[1])))*1.1,yc=30+(H-70)/2;
    L(g,[[gx,yc],[gx+gw,yc]],alpha(C.mut,.4),1);L(g,S.hist.map((h,i)=>[gx+i/240*gw,yc-h[0]/mf*(H-70)/2]),C.blue,2);L(g,S.hist.map((h,i)=>[gx+i/240*gw,yc-h[1]/me*(H-70)/2]),C.red,2)},
  read(S){const f=this.phi(S);return S.mode==='loop'?[['θ (B to normal)',f2(((S.ph*180/PI)%360+360)%360,0)+'°'],['Φ = BA cosθ (A = 1 m²)',f2(f)+' Wb'],['emf = −ΔΦ/Δt',f2(S.emf)+' V']]:[['Flux through coil',f2(f)+' (rel.)'],['emf = −N ΔΦ/Δt',f2(S.emf)+' (rel.)'],['Lenz','the induced field opposes the change']]}};

SIMS.machine={name:'Motors and generators',hint:'Spin the coil in the field. Slip rings give AC; a split-ring commutator gives DC. As a motor, watch back emf limit the current.',
  m:{k:'mode',v:'ac',list:[['ac','AC generator'],['dc','DC generator'],['motor','DC motor']]},
  p:[{k:'w',l:'Rotation speed',min:.2,max:4,st:.1,v:1.2,u:' rev/s',when:S=>S.mode!=='motor'},{k:'V',l:'Supply voltage',min:0,max:24,st:.5,v:12,u:' V',when:'motor'},{k:'ld',l:'Load torque',min:0,max:.25,st:.01,v:.05,u:' N m',when:'motor'}],
  init(S){S.ph=0;S.om=0;S.hist=[]},change(S,k){if(k==='mode')this.init(S)},
  step(S,dt){let y;if(S.mode==='motor'){const k=.05,R=2,I=(S.V-k*S.om)/R,tq=k*I-S.ld-1e-4*S.om;S.om=Math.max(0,S.om+tq/.004*dt);S.I=I;S.ph+=S.om/60*dt;y=[k*S.om,I]}
    else{S.ph+=S.w*TAU*dt;const e=Math.sin(S.ph);y=[S.mode==='dc'?Math.abs(e):e,0]}S.hist.push(y);if(S.hist.length>260)S.hist.shift()},
  draw(g,S,W,H){const gw=Math.min(240,W*.36),gx=W-gw-12,cx=(W-gw)*.46,cy=H*.48,hw=Math.min(90,(W-gw)*.24),hh=70;
    R(g,cx-hw-70,cy-60,44,120,C.red,null,6);T(g,'N',cx-hw-48,cy,'#fff','center',16,1);R(g,cx+hw+26,cy-60,44,120,C.blue,null,6);T(g,'S',cx+hw+48,cy,'#fff','center',16,1);
    for(let y=-45;y<=45;y+=22.5)A(g,cx-hw-24,cy+y,cx+hw+24,cy+y,alpha(C.purple,.25),1.2);
    const c=Math.cos(S.ph),w=hw*c,front=Math.sin(S.ph)>0;g.beginPath();g.moveTo(cx-w,cy-hh/2);g.lineTo(cx+w,cy-hh/2);g.lineTo(cx+w,cy+hh/2);g.lineTo(cx-w,cy+hh/2);g.closePath();g.fillStyle=alpha(C.acc,.1+.25*Math.abs(c));g.fill();
    L(g,[[cx-w,cy-hh/2],[cx-w,cy+hh/2]],front?C.orange:alpha(C.orange,.5),5);L(g,[[cx+w,cy-hh/2],[cx+w,cy+hh/2]],front?alpha(C.orange,.5):C.orange,5);L(g,[[cx-w,cy-hh/2],[cx+w,cy-hh/2]],C.orange,3);L(g,[[cx,cy+hh/2],[cx,cy+hh/2+28]],C.ink,2);
    if(S.mode==='ac'){O(g,cx,cy+hh/2+32,9,null,C.ink,2);O(g,cx,cy+hh/2+48,9,null,C.ink,2);T(g,'slip rings',cx+16,cy+hh/2+40,C.mut,'left',11)}else{g.beginPath();g.arc(cx,cy+hh/2+40,11,S.ph+.2,S.ph+PI-.2);g.strokeStyle=C.ink;g.lineWidth=3;g.stroke();g.beginPath();g.arc(cx,cy+hh/2+40,11,S.ph+PI+.2,S.ph+TAU-.2);g.stroke();T(g,'split-ring commutator',cx+18,cy+hh/2+40,C.mut,'left',11)}
    if(S.mode==='motor'){T(g,'shown slowed down',12,H-12,C.mut,'left',11)}
    graph(g,gx,30,gw,H-70,'time','');const yc=30+(H-70)/2,h=(H-70)/2;L(g,[[gx,yc],[gx+gw,yc]],alpha(C.mut,.4),1);
    if(S.mode==='motor'){const m=Math.max(1,...S.hist.map(q=>Math.max(q[0],q[1]*2)));L(g,S.hist.map((q,i)=>[gx+i/260*gw,30+(H-70)-q[0]/m*(H-70)]),C.red,2);L(g,S.hist.map((q,i)=>[gx+i/260*gw,30+(H-70)-q[1]*2/m*(H-70)]),C.blue,2);T(g,'back emf',gx+6,40,C.red,'left',11,1);T(g,'current',gx+70,40,C.blue,'left',11,1)}
    else{L(g,S.hist.map((q,i)=>[gx+i/260*gw,yc-q[0]*h*.9]),C.red,2.2);T(g,'emf',gx+6,40,C.red,'left',11,1)}},
  read(S){if(S.mode==='motor'){const k=.05;return[['Speed',f2(S.om*60/TAU,0)+' rpm'],['Back emf = kω',f2(k*S.om)+' V'],['Current (V − back emf)/R',f2(S.I||0)+' A'],['Torque = kI',f2(k*(S.I||0),3)+' N m']]}
    return[['emf = NBAω sin(ωt)','peak ∝ speed'],['Frequency',f2(S.w)+' Hz'],['Output',S.mode==='ac'?'alternating':'direct (pulsing)']]}};

SIMS.transformer={name:'Transformer',hint:'Vs/Vp = Ns/Np. Step up the voltage and the current steps down: power in is power out (if ideal).',
  p:[{k:'Np',l:'Primary turns',min:10,max:500,st:10,v:100,u:''},{k:'Ns',l:'Secondary turns',min:10,max:500,st:10,v:300,u:''},{k:'Vp',l:'Primary voltage (AC)',min:1,max:240,st:1,v:24,u:' V'},{k:'R',l:'Load resistance',min:5,max:500,st:5,v:100,u:' Ω'},{k:'eff',l:'Efficiency',min:50,max:100,st:1,v:100,u:'%'}],
  init:S=>{S.t=0},step(S,dt){S.t+=dt},
  q(S){const Vs=S.Vp*S.Ns/S.Np*Math.sqrt(S.eff/100),Is=Vs/S.R,Ps=Vs*Is,Pp=Ps/(S.eff/100);return{Vs,Is,Ps,Pp,Ip:Pp/S.Vp}},
  draw(g,S,W,H){const q=this.q(S),x0=W*.12,x1=W*.56,y0=40,y1=H-50,th=26;g.fillStyle=alpha(C.grey,.55);g.fillRect(x0,y0,x1-x0,th);g.fillRect(x0,y1-th,x1-x0,th);g.fillRect(x0,y0,th,y1-y0);g.fillRect(x1-th,y0,th,y1-y0);
    if(S.eff<100){g.fillStyle=`rgba(255,110,40,${(100-S.eff)/120})`;g.fillRect(x0,y0,x1-x0,th);g.fillRect(x0,y1-th,x1-x0,th)}
    const coil=(x,n,col)=>{const k=cl(Math.round(n/20),2,22),h=(y1-y0-2*th-10)/k;for(let i=0;i<k;i++){g.beginPath();g.ellipse(x+th/2,y0+th+8+i*h+h/2,th*.9,h/2*.8,0,0,TAU);g.strokeStyle=col;g.lineWidth=2;g.stroke()}};coil(x0,S.Np,C.orange);coil(x1-th,S.Ns,C.green);
    const per=2*(x1-x0+y1-y0-2*th),s=Math.sin(S.t*TAU*.8);for(let i=0;i<14;i++){let d=((i/14+S.t*.25*Math.sign(s||1))%1+1)%1*per;const w=x1-x0-th,h=y1-y0-th;let px,py;
      if(d<w){px=x0+th/2+d;py=y0+th/2}else if((d-=w)<h){px=x1-th/2;py=y0+th/2+d}else if((d-=h)<w){px=x1-th/2-d;py=y1-th/2}else{d-=w;px=x0+th/2;py=y1-th/2-d}O(g,px,py,2.6,alpha(C.purple,.35+.6*Math.abs(s)))}
    const lx=W*.72,ly=H*.36,br=cl(q.Ps/60,0,1);O(g,lx,ly,22+br*20,alpha('#fde047',br*.5));O(g,lx,ly,14,alpha('#fde047',.25+br*.75),C.ink,1.5);L(g,[[x1,ly+30],[lx,ly+30],[lx,ly+14]],C.ink,1.5);T(g,'load',lx,ly+46,C.mut,'center',11);
    const sx=W*.64,sw=W*.34,sy=H-46;[[S.Vp,C.orange,'Vp'],[q.Vs,C.green,'Vs']].forEach(([v,col,lab],j)=>{const m=Math.max(S.Vp,q.Vs);L(g,Array.from({length:90},(_,i)=>[sx+i/89*sw,sy-Math.sin(i/89*TAU*2-S.t*TAU*.8)*v/m*24]),col,2);T(g,lab,sx+sw+4,sy-12+j*14,col,'left',11,1)});
    T(g,S.Ns>S.Np?'step-up':S.Ns<S.Np?'step-down':'1 : 1',(x0+x1)/2,y0-14,C.ink,'center',13,1)},
  read(S){const q=this.q(S);return[['Vs = Vp·Ns/Np',f2(q.Vs)+' V'],['Is',f2(q.Is)+' A'],['Ip',f2(q.Ip)+' A'],['Power in → out',f2(q.Pp)+' W → '+f2(q.Ps)+' W'],['Lost as heat',f2(q.Pp-q.Ps)+' W']]}};

SIMS.emwave={name:'Electromagnetic wave',hint:'Perpendicular electric and magnetic fields, in phase, travelling at c. Drag to look around; slide through the spectrum.',
  p:[{k:'lg',l:'Wavelength (log₁₀ m)',min:-12,max:3,st:.05,v:-6.3,u:''}],rot:1,yaw:.75,pit:.3,
  init:S=>{S.t=0},step(S,dt){S.t+=dt},
  band(l){return l<1e-11?'gamma rays':l<1e-8?'X-rays':l<3.8e-7?'ultraviolet':l<7.5e-7?'visible light':l<1e-3?'infrared':l<1?'microwaves':'radio waves'},
  draw(g,S,W,H){const cx=W/2,cy=H*.44,s=Math.min(W/8,H/4.2),l=10**S.lg,nm=l*1e9,vc=wl(nm),ce=vc||C.red,pe=[],pb=[];
    const ax1=P3(S,-3.5,0,0,cx,cy,s),ax2=P3(S,3.8,0,0,cx,cy,s);A(g,ax1[0],ax1[1],ax2[0],ax2[1],alpha(C.ink,.5),1.4,'c');
    for(let i=0;i<=160;i++){const x=-3.5+i/160*7,v=Math.sin(x*2.2-S.t*4);pe.push(P3(S,x,v*1.1,0,cx,cy,s));pb.push(P3(S,x,0,v*1.1,cx,cy,s));if(i%8===0){const o=P3(S,x,0,0,cx,cy,s);L(g,[o,pe[i]],alpha(ce,.45),1.2);L(g,[o,pb[i]],alpha(C.blue,.45),1.2)}}
    L(g,pe,ce,2.6);L(g,pb,C.blue,2.6);T(g,'E',pe[0][0]-12,pe[0][1],ce,'center',14,1);T(g,'B',pb[0][0]-12,pb[0][1],C.blue,'center',14,1);
    const bx=30,bw=W-60,by=H-34,bands=[[-12,-11,'γ'],[-11,-8,'X-ray'],[-8,-6.42,'UV'],[-6.42,-6.12,''],[-6.12,-3,'IR'],[-3,0,'micro'],[0,3,'radio']],X=v=>bx+(v+12)/15*bw;
    bands.forEach(([a,b,n])=>{if(n===''){const gr=g.createLinearGradient(X(a),0,X(b),0);[380,450,500,560,600,700].forEach((w,i)=>gr.addColorStop(i/5,wl(w)));g.fillStyle=gr}else g.fillStyle=alpha(C.grey,.25);g.fillRect(X(a),by,X(b)-X(a),12);T(g,n,(X(a)+X(b))/2,by+22,C.mut,'center',10)});
    A(g,X(S.lg),by-14,X(S.lg),by-1,C.ink,2)},
  read(S){const l=10**S.lg,f=3e8/l,E=6.626e-34*f/1.6e-19;return[['Region',this.band(l)],['λ',sci(l)+' m'],['f = c/λ',sci(f)+' Hz'],['Photon energy hf',sci(E)+' eV']]}};

SIMS.waves={name:'Diffraction and interference',hint:'Waves spread from each slit and overlap. Bright fringes where path difference = mλ.',
  p:[{k:'N',l:'Number of slits',min:1,max:8,st:1,v:2,u:''},{k:'d',l:'Slit separation',min:10,max:70,st:1,v:34,u:' px'},{k:'lam',l:'Wavelength',min:6,max:30,st:.5,v:14,u:' px'},{k:'sw',l:'Slit width',min:2,max:40,st:1,v:4,u:' px'}],t:[{k:'int',l:'Show intensity',v:0}],
  init:S=>{S.t=0},step(S,dt){S.t+=dt},
  src(S,H){const out=[],n=S.N>1?1:Math.max(1,Math.round(S.sw/5)+1);for(let i=0;i<S.N;i++){const y=H/2+(i-(S.N-1)/2)*S.d;for(let j=0;j<n;j++)out.push(y+(n>1?(j/(n-1)-.5)*S.sw:0))}return out},
  draw(g,S,W,H){const bx=W*.22,sc=this.src(S,H),k=TAU/S.lam,w=S.t*6,gw=150,gh=Math.round(150*H/(W-bx)),im=S.im&&S.im.width===gw&&S.im.height===gh?S.im:(S.im=new ImageData(gw,gh)),cw=(W-bx-40)/gw,ch=H/gh;
    for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){const x=(i+.5)*cw,y=(j+.5)*ch;let re=0,imv=0;for(const sy of sc){const r=Math.hypot(x,y-sy)+1,a=1/Math.sqrt(r);re+=Math.cos(k*r-w)*a;imv+=Math.sin(k*r-w)*a}
      let v=S.int?Math.min(1,(re*re+imv*imv)/(sc.length*sc.length)*6):re/sc.length*2.2;const o=(j*gw+i)*4;if(S.int){im.data[o]=60+195*v;im.data[o+1]=120+135*v;im.data[o+2]=255;im.data[o+3]=255*v}
      else{v=cl(v,-1,1);im.data[o]=v>0?40:20;im.data[o+1]=v>0?140:60;im.data[o+2]=v>0?255:160;im.data[o+3]=Math.abs(v)*230}}
    S.cv=S.cv||D.createElement('canvas');S.cv.width=gw;S.cv.height=gh;S.cv.getContext('2d').putImageData(im,0,0);g.imageSmoothingEnabled=true;g.drawImage(S.cv,bx,0,W-bx-40,H);
    for(let x=bx-S.lam*Math.floor(bx/S.lam);x<bx;x+=S.lam){const p=((x+w/k)%S.lam);L(g,[[x+ (w/k)%S.lam- S.lam,0],[x+(w/k)%S.lam-S.lam,H]],alpha(C.blue,.35),2)}
    g.fillStyle=C.ink;g.fillRect(bx-4,0,8,H);g.globalCompositeOperation='destination-out';for(let i=0;i<S.N;i++){const y=H/2+(i-(S.N-1)/2)*S.d;g.fillRect(bx-5,y-S.sw/2,10,S.sw)}g.globalCompositeOperation='source-over';
    const sxp=W-34;R(g,sxp,0,6,H,alpha(C.grey,.5));const pts=[];for(let y=0;y<=H;y+=2){let re=0,imv=0;for(const sy of sc){const r=Math.hypot(sxp-bx,y-sy);re+=Math.cos(k*r)/Math.sqrt(r);imv+=Math.sin(k*r)/Math.sqrt(r)}pts.push([sxp+8+(re*re+imv*imv)/(sc.length*sc.length)*(sxp-bx)*22*.8,y])}
    L(g,pts.map(p=>[Math.min(p[0],W-2),p[1]]),C.orange,2);T(g,'screen',sxp-4,10,C.mut,'right',10)},
  read(S){return[['Bright fringes','d sinθ = mλ'],['λ / d',f2(S.lam/S.d,3)],['First bright fringe',S.N>1?f2(Math.asin(Math.min(1,S.lam/S.d))*180/PI,1)+'°':'single slit: central maximum'],['Pattern',S.N===1?'single-slit diffraction':S.N===2?'double slit (Young)':'diffraction grating: sharper maxima']]}};

SIMS.polariser={name:'Polarisation and Malus’ law',hint:'The first polariser halves unpolarised light. The second passes I = I₁cos²θ. Try three polarisers.',
  p:[{k:'th',l:'Angle of second polariser',min:0,max:180,st:1,v:45,u:'°'}],t:[{k:'mid',l:'Polariser at 45° in the middle',v:0}],rot:1,yaw:.6,pit:.25,
  init:S=>{S.t=0},step(S,dt){S.t+=dt},
  I(S){const t=S.th*PI/180;return S.mid?.5*Math.cos(PI/4)**2*Math.cos(t-PI/4)**2:.5*Math.cos(t)**2},
  draw(g,S,W,H){const cx=W*.42,cy=H*.5,s=Math.min(W/9,H/3.6),pol=S.mid?[[-1.6,0],[0,45],[1.6,S.th]]:[[-1,0],[1.2,S.th]];
    const disc=(x,a)=>{const pts=[];for(let i=0;i<=40;i++){const q=i/40*TAU;pts.push(P3(S,x,Math.cos(q)*1.2,Math.sin(q)*1.2,cx,cy,s))}g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.fillStyle=alpha(C.grey,.18);g.fill();g.strokeStyle=C.mut;g.lineWidth=1.5;g.stroke();
      const r=a*PI/180;for(let k=-3;k<=3;k++){const o=k*.3,p1=P3(S,x,Math.cos(r)*1.1-Math.sin(r)*o*0+(-Math.sin(r))*o,Math.sin(r)*1.1*0+Math.cos(r)*o*0+0,cx,cy,s);}const e1=P3(S,x,Math.cos(r)*1.15,Math.sin(r)*1.15,cx,cy,s),e2=P3(S,x,-Math.cos(r)*1.15,-Math.sin(r)*1.15,cx,cy,s);L(g,[e1,e2],C.ink,2.4)};
    let x0=-4,amp=1,ang=null;const segs=[];pol.forEach(([x,a])=>{segs.push([x0,x,amp,ang]);const r=a*PI/180;if(ang==null)amp=amp*Math.SQRT1_2;else amp=amp*Math.abs(Math.cos(r-ang));ang=r;x0=x});segs.push([x0,4,amp,ang]);
    segs.forEach(([a,b,am,an],si)=>{if(an==null){for(let k=0;k<4;k++){const r=k*PI/4+S.t*.7,pts=[];for(let i=0;i<=30;i++){const x=a+(b-a)*i/30,v=Math.sin(x*4-S.t*5)*am*.9;pts.push(P3(S,x,Math.cos(r)*v,Math.sin(r)*v,cx,cy,s))}L(g,pts,alpha('#f59e0b',.55),1.6)}}
      else{const pts=[];for(let i=0;i<=40;i++){const x=a+(b-a)*i/40,v=Math.sin(x*4-S.t*5)*am*1.1;pts.push(P3(S,x,Math.cos(an)*v,Math.sin(an)*v,cx,cy,s))}L(g,pts,'#f59e0b',2.4)}});
    pol.forEach(([x,a])=>disc(x,a));const gx=W-150,gy=40,gw2=130,gh=H-90;graph(g,gx,gy,gw2,gh,'θ','I/I₀');L(g,Array.from({length:61},(_,i)=>{const th=i*3;return[gx+th/180*gw2,gy+gh-(S.mid?.5*.5*Math.cos((th-45)*PI/180)**2:.5*Math.cos(th*PI/180)**2)/.5*gh]}),C.acc,2);O(g,gx+S.th/180*gw2,gy+gh-this.I(S)/.5*gh,5,C.red)},
  read(S){return[['After first polariser','I₀/2'],['Transmitted I/I₀',f2(this.I(S),3)],['Malus’ law','I = I₁ cos²θ']]}};

SIMS.blackbody={name:'Black body radiation',hint:'Hotter objects glow brighter and bluer. The classical prediction blows up in the ultraviolet.',
  p:[{k:'T',l:'Temperature',min:2000,max:12000,st:50,v:5800,u:' K'}],t:[{k:'cl',l:'Classical prediction (Rayleigh–Jeans)',v:0},{k:'ref',l:'Reference curves',v:1}],
  P(l,T){l*=1e-9;return 1/(l**5*(Math.exp(.014388/(l*T))-1))},
  draw(g,S,W,H){const gx=50,gy=24,gw=W-170,gh=H-70,lm=3000,Ym=this.P(2.898e6/S.T,S.T)*1.15,X=l=>gx+l/lm*gw,Y=v=>gy+gh-Math.min(v/Ym,1.4)*gh;graph(g,gx,gy,gw,gh,'wavelength (nm)','intensity');
    const gr=g.createLinearGradient(X(380),0,X(750),0);[380,440,490,540,590,650,750].forEach((w,i)=>gr.addColorStop(i/6,alpha(wl(w)||'#000',.22)));g.fillStyle=gr;g.fillRect(X(380),gy,X(750)-X(380),gh);
    [0,500,1000,1500,2000,2500,3000].forEach(l=>T(g,l+'',X(l),gy+gh+11,C.mut,'center',10));
    if(S.ref)[3000,4000,5000,7000].forEach(t=>{if(Math.abs(t-S.T)<200)return;L(g,Array.from({length:150},(_,i)=>{const l=10+i*20;return[X(l),Y(this.P(l,t))]}).filter(p=>p[1]>=gy-1),alpha(C.mut,.5),1.2);});
    const pts=Array.from({length:300},(_,i)=>{const l=5+i*10;return[X(l),Y(this.P(l,S.T))]});g.beginPath();g.moveTo(X(5),gy+gh);pts.forEach(p=>g.lineTo(p[0],p[1]));g.lineTo(X(lm),gy+gh);g.closePath();g.fillStyle=alpha(kcol(S.T),.25);g.fill();L(g,pts,C.ink,2.4);
    if(S.cl){const ck=Array.from({length:300},(_,i)=>{const l=60+i*10,v=S.T/(.014388*(l*1e-9)**4);return[X(l),Y(v)]});L(g,ck.filter(p=>p[1]>gy-30).map(p=>[p[0],Math.max(p[1],gy)]),C.red,2,[6,4]);T(g,'ultraviolet catastrophe ↑',X(120),gy+8,C.red,'left',12,1)}
    const pk=2.898e6/S.T;L(g,[[X(pk),gy],[X(pk),gy+gh]],alpha(C.purple,.6),1.2,[4,4]);T(g,'λmax = '+f2(pk,0)+' nm',X(pk)+6,gy+12,C.purple,'left',12,1);
    const sx=W-60,sy=H/2-10,sg=g.createRadialGradient(sx,sy,4,sx,sy,48);sg.addColorStop(0,'#fff');sg.addColorStop(.35,kcol(S.T));sg.addColorStop(1,alpha(kcol(S.T).replace('rgb','rgba').replace(')',',0)'),0));O(g,sx,sy,48,sg);T(g,'colour',sx,sy+60,C.mut,'center',11)},
  read(S){return[['Wien: λmax = b/T',f2(2.898e6/S.T,0)+' nm'],['Power ∝ T⁴ (vs Sun)',f2((S.T/5772)**4)+'×'],['Looks',S.T<3500?'red':S.T<5000?'orange':S.T<6500?'yellow-white':S.T<8500?'white':'blue-white']]}};

SIMS.photo={name:'Photoelectric effect',hint:'Below the threshold frequency nothing happens, however bright the light. Above it, electrons fly out with KE = hf − φ.',
  m:{k:'met',v:'Na',list:[['Cs','Caesium'],['Na','Sodium'],['Zn','Zinc'],['Cu','Copper']]},
  p:[{k:'f',l:'Frequency',min:3,max:15,st:.1,v:7,u:' ×10¹⁴ Hz'},{k:'I',l:'Intensity',min:0,max:100,st:1,v:60,u:'%'},{k:'Vs',l:'Stopping voltage',min:0,max:4,st:.05,v:0,u:' V'}],
  W:{Cs:2.1,Na:2.28,Zn:4.3,Cu:4.7},init:S=>{S.ph=[];S.el=[];S.acc=0;S.cnt=0;S.cur=0;S.ct=0},
  step(S,dt){const W=S.W,H=S.H,px=W*.16,cx=W*.5;S.acc+=dt*S.I*.25;while(S.acc>1){S.acc--;S.ph.push({x:30,y:20,tx:px,ty:rnd(H*.3,H*.75)})}
    const hf=4.136e-15*S.f*1e14,ke=hf-this.W[S.met];
    S.ph=S.ph.filter(p=>{const dx=p.tx-p.x,dy=p.ty-p.y,l=Math.hypot(dx,dy);if(l<6){if(ke>0&&Math.random()<.7)S.el.push({x:px+4,y:p.ty,v:Math.sqrt(ke)*90,ke});return false}p.x+=dx/l*300*dt;p.y+=dy/l*300*dt;return true});
    S.el=S.el.filter(e=>{const a=S.Vs*90*90/2/(cx-px);e.v-=a*dt;e.x+=e.v*dt;if(e.x>=cx-4){S.cnt++;return false}return e.x>px});S.ct+=dt;if(S.ct>.5){S.cur=S.cnt/S.ct;S.cnt=0;S.ct=0}},
  draw(g,S,W,H){const px=W*.16,cx=W*.5,nm=3e8/(S.f*1e14)*1e9,col=wl(nm)||(nm<380?'#a78bfa':'#b91c1c');
    O(g,30,20,14,alpha(col,.5),C.ink,1.2);R(g,px-6,H*.25,10,H*.55,C.grey);R(g,cx-4,H*.25,10,H*.55,C.grey);T(g,S.met,px-1,H*.22,C.ink,'center',12,1);T(g,'collector',cx,H*.22,C.mut,'center',11);
    L(g,[[px-1,H*.8],[px-1,H-18],[cx+1,H-18],[cx+1,H*.8]],C.ink,1.5);O(g,(px+cx)/2,H-18,12,C.bg,C.ink);T(g,'A',(px+cx)/2,H-18,C.ink,'center',11,1);
    for(const p of S.ph){O(g,p.x,p.y,3,col)}for(const e of S.el){O(g,e.x,e.y,3,C.blue)}
    const gx=W*.62,gy=26,gw=W*.34,gh=H-70;graph(g,gx,gy,gw,gh,'f (×10¹⁴ Hz)','KE max (eV)');const X=f=>gx+(f-3)/12*gw,Y=k=>gy+gh-k/6*gh,w0=this.W[S.met],f0=w0/4.136e-15/1e14;
    L(g,[[X(f0),Y(0)],[X(15),Y(4.136e-15*15e14-w0)]],C.acc,2.2);O(g,X(f0),Y(0),4,C.purple);T(g,'f₀',X(f0),Y(0)+12,C.purple,'center',11,1);const ke=4.136e-15*S.f*1e14-w0;O(g,X(S.f),Y(Math.max(0,ke)),5,ke>0?C.red:C.mut);
    T(g,'gradient = h',X(13),Y(4.136*1.3-w0)-14,C.mut,'center',10)},
  read(S){const hf=4.136e-15*S.f*1e14,w=this.W[S.met],ke=hf-w;return[['Photon energy hf',f2(hf)+' eV'],['Work function φ',f2(w)+' eV'],['KE max = hf − φ',ke>0?f2(ke)+' eV':'no emission'],['Threshold f₀',f2(w/4.136e-15/1e14)+'×10¹⁴ Hz'],['Current',ke>S.Vs?f2(S.cur,0)+' e/s (∝ intensity)':'0']]}};

SIMS.relativity={name:'Special relativity',hint:'Light travels at c for everyone, so a moving clock ticks slowly and a moving ship is shorter.',
  m:{k:'mode',v:'time',list:[['time','Time dilation (light clock)'],['len','Length contraction']]},
  p:[{k:'b',l:'Speed (fraction of c)',min:0,max:.99,st:.01,v:.6,u:' c'}],
  init:S=>{S.t=0;S.x=0;S.n0=0;S.n1=0;S.tr=[]},change(S,k){if(k==='mode')this.init(S)},
  step(S,dt){S.t+=dt},
  draw(g,S,W,H){const g2=1/Math.sqrt(1-S.b*S.b),c=150;if(S.mode==='time'){const Lh=H-110,T0=2*Lh/c,x0=70,xm=((S.t*S.b*c*.6)%(W-260))+200;
      [[x0,S.t/T0,'clock at rest'],[xm,S.t/(T0*g2),'moving clock']].forEach(([x,ph,lab],i)=>{L(g,[[x-24,40],[x+24,40]],C.ink,4);L(g,[[x-24,40+Lh],[x+24,40+Lh]],C.ink,4);const f=ph%1,y=40+Lh*(f<.5?f*2:2-f*2);B(g,x,y,6,'#fde047');T(g,lab,x,26,C.mut,'center',11,1);T(g,'ticks: '+Math.floor(ph),x,H-40,C.ink,'center',13,1)});
      const pts=[];for(let k=0;k<=60;k++){const tt=S.t-k*.03;if(tt<0)break;const ph=tt/(T0*g2),f=ph%1,xx=((tt*S.b*c*.6)%(W-260))+200;if(xx>xm)break;pts.push([xx,40+Lh*(f<.5?f*2:2-f*2)])}L(g,pts,alpha('#f59e0b',.6),2)}
    else{const L0=Math.min(240,W*.4),y1=H*.32,y2=H*.7,x=((S.t*S.b*120)%(W+L0))-L0;const ship=(x,y,len,lab)=>{g.beginPath();g.moveTo(x,y-14);g.lineTo(x+len-20,y-14);g.lineTo(x+len,y);g.lineTo(x+len-20,y+14);g.lineTo(x,y+14);g.closePath();g.fillStyle=alpha(C.acc,.35);g.fill();g.strokeStyle=C.acc;g.lineWidth=2;g.stroke();T(g,lab,x+len/2,y-26,C.mut,'center',11,1)};
      ship(40,y1,L0,'at rest: L₀');ship(x,y2,L0/g2,'moving at '+f2(S.b)+'c: L = L₀/γ')}},
  read(S){const g2=1/Math.sqrt(1-S.b*S.b);return[['γ = 1/√(1 − v²/c²)',f2(g2,3)],[S.mode==='time'?'Δt = γΔt₀':'L = L₀/γ',S.mode==='time'?'1 s → '+f2(g2,3)+' s':f2(1/g2,3)+' L₀'],['Momentum p = γmv',f2(g2*S.b,3)+' mc']]}};

SIMS.bohr={name:'Bohr model and spectra',hint:'Click an energy level to move the electron. Falling emits a photon of exactly ΔE = hf, one spectral line.',
  t:[{k:'auto',l:'Random transitions',v:1},{k:'deb',l:'de Broglie standing waves',v:0}],btn:[{l:'Clear spectrum',f:S=>{S.lines=[]}}],
  init:S=>{S.n=1;S.ph=0;S.lines=[];S.fx=null;S.at=0;S.last=null},
  E:n=>-13.6/(n*n),
  go(S,n){if(n===S.n)return;const dE=Math.abs(this.E(n)-this.E(S.n)),lam=1240/dE;S.fx={from:S.n,to:n,t:0,lam,em:n<S.n};S.last=S.fx;if(n<S.n){S.lines.push(lam);if(S.lines.length>40)S.lines.shift()}S.n=n},
  drag(S,e,W,H){if(e.ph!=='down')return true;const lx=W*.56;if(e.x<lx-10)return true;for(let n=1;n<=6;n++){if(Math.abs(e.y-this.ly(n,H))<9){S.auto=0;S.ui&&S.ui.sync();this.go(S,n)}}return true},
  ly(n,H){return 24+(this.E(n)/-13.6)*(H-110)},
  step(S,dt){S.ph+=dt*3/S.n;if(S.fx&&(S.fx.t+=dt)>1.2)S.fx=null;if(S.auto&&(S.at+=dt)>1.1){S.at=0;this.go(S,S.n===1?2+Math.floor(Math.random()*4):Math.floor(Math.random()*(S.n-1))+1)}},
  draw(g,S,W,H){const cx=W*.26,cy=(H-60)/2+6,k=(Math.min(W*.24,(H-70)/2)-14)/36,rr=n=>10+n*n*k;O(g,cx,cy,6,C.red);
    for(let n=1;n<=6;n++){if(S.deb&&n===S.n){const pts=[];for(let i=0;i<=200;i++){const a=i/200*TAU,r=rr(n)+5*Math.sin(n*a)*Math.cos(S.ph*3);pts.push([cx+r*Math.cos(a),cy+r*Math.sin(a)])}L(g,pts,C.acc,2)}else O(g,cx,cy,rr(n),null,alpha(C.mut,n===S.n?.7:.25),1)}
    const ex=cx+rr(S.n)*Math.cos(S.ph),ey=cy+rr(S.n)*Math.sin(S.ph);B(g,ex,ey,5,C.blue);
    if(S.fx&&S.fx.em){const c=wl(S.fx.lam)||C.grey,d=S.fx.t*160,pts=[];for(let i=0;i<40;i++){const s=d-i*2;if(s<0)break;pts.push([ex+s,ey+Math.sin(s*.25)*5])}L(g,pts,c,2.2)}
    const lx=W*.56,lw=W*.38;for(let n=1;n<=6;n++){const y=this.ly(n,H);L(g,[[lx,y],[lx+lw,y]],n===S.n?C.blue:alpha(C.ink,.6),n===S.n?3:1.5);T(g,'n='+n,lx-6,y,C.mut,'right',11);T(g,f2(this.E(n))+' eV',lx+lw+4,y,C.mut,'left',10)}
    L(g,[[lx,24],[lx+lw,24]],alpha(C.ink,.3),1,[3,3]);T(g,'0 eV (ionised)',lx+lw/2,16,C.mut,'center',10);
    if(S.last){const y1=this.ly(S.last.from,H),y2=this.ly(S.last.to,H);A(g,lx+lw*.5,y1,lx+lw*.5,y2,wl(S.last.lam)||C.grey,2.6)}
    const sy=H-40,sx=20,sw=W-40,X=l=>sx+(l-80)/(1900-80)*sw;g.fillStyle=C.dk?'#05070a':'#0b0f14';g.fillRect(sx,sy,sw,22);
    for(const l of S.lines){g.fillStyle=wl(l)||'rgba(200,200,220,.55)';g.fillRect(X(l)-1,sy,2.5,22)}T(g,'UV ← Lyman',sx+4,sy+32,C.mut,'left',10);T(g,'visible: Balmer',X(560),sy+32,C.mut,'center',10);T(g,'Paschen → IR',sx+sw-4,sy+32,C.mut,'right',10)},
  read(S){const l=S.last;return[['Electron level','n = '+S.n+' ('+f2(this.E(S.n))+' eV)'],['Last transition',l?l.from+' → '+l.to:'—'],['ΔE = hf',l?f2(Math.abs(this.E(l.to)-this.E(l.from)))+' eV':'—'],['λ',l?f2(l.lam,0)+' nm'+(l.em?'':' (absorbed)'):'—'],['Series',l&&l.em?['','Lyman (UV)','Balmer (visible)','Paschen (IR)','Brackett (IR)','Pfund (IR)'][l.to]:'—']]}};

SIMS.rutherford={name:'Gold foil experiment',hint:'Most alpha particles pass straight through. A few bounce right back: the positive charge sits in a tiny nucleus.',
  m:{k:'mod',v:'r',list:[['r','Rutherford (nucleus)'],['p','Plum pudding']]},
  p:[{k:'E',l:'Alpha energy',min:1,max:10,st:.5,v:4,u:' MeV'}],init:S=>{S.a=[];S.n=0;S.n10=0;S.n90=0;S.acc=0},change(S,k){if(k==='mod')this.init(S)},
  step(S,dt){const W=S.W,H=S.H,cx=W*.5,cy=H/2;if((S.acc+=dt*14)>1){S.acc=0;S.a.push({x:0,y:cy+(Math.random()-.5)*H*.9*Math.random(),vx:200,vy:0,tr:[]})}
    const K=S.mod==='r'?6e5/S.E:0,Rp=90;for(const p of S.a){if(p.out)continue;for(let i=0;i<10;i++){const dx=p.x-cx,dy=p.y-cy,r=Math.max(Math.hypot(dx,dy),4);let f;if(S.mod==='r')f=K/(r*r);else f=r<Rp?2e4/S.E*r/(Rp**3)*Rp*.8:0;p.vx+=f*dx/r*dt/10;p.vy+=f*dy/r*dt/10;p.x+=p.vx*dt/10;p.y+=p.vy*dt/10}
      p.tr.push([p.x,p.y]);if(p.tr.length>90)p.tr.shift();if(p.x<-10||p.x>W+10||p.y<-10||p.y>H+10){p.out=1;const ang=Math.abs(Math.atan2(p.vy,p.vx))*180/PI;S.n++;if(ang>10)S.n10++;if(ang>90)S.n90++}}S.a=S.a.filter(p=>!p.out||p.tr.length&&(p.tr.shift(),p.tr.length))},
  draw(g,S,W,H){const cx=W*.5,cy=H/2;if(S.mod==='r'){const gr=g.createRadialGradient(cx,cy,0,cx,cy,16);gr.addColorStop(0,'#fde68a');gr.addColorStop(1,'rgba(251,191,36,0)');O(g,cx,cy,16,gr);B(g,cx,cy,5,C.red);T(g,'gold nucleus',cx,cy+22,C.mut,'center',11)}
    else{O(g,cx,cy,90,alpha(C.red,.12),alpha(C.red,.4));for(let i=0;i<14;i++){const a=i*2.4,r=20+(i*37)%65;O(g,cx+r*Math.cos(a),cy+r*Math.sin(a),3,C.blue)}T(g,'spread-out positive charge',cx,cy+104,C.mut,'center',11)}
    for(const p of S.a){L(g,p.tr,alpha(C.orange,.65),1.4);if(!p.out)O(g,p.x,p.y,2.5,C.orange)}T(g,'α source →',8,14,C.mut,'left',11)},
  read(S){return[['Fired',S.n+''],['Deflected > 10°',S.n?f2(S.n10/S.n*100,1)+'%':'—'],['Bounced back > 90°',S.n90+''],['Conclusion',S.mod==='r'?'tiny, dense, positive nucleus':'model predicts almost no deflection']]}};

SIMS.decay={name:'Radioactive decay',hint:'Each nucleus decays at random, but half of them go in every half-life.',
  p:[{k:'h',l:'Half-life',min:1,max:10,st:.5,v:3,u:' s'}],btn:[{l:'Restart',f:S=>SIMS.decay.init(S)}],
  init(S){S.g=new Array(400).fill(1);S.t=0;S.hist=[[0,400]]},change(S){this.init(S)},
  step(S,dt){if(S.t>S.h*6){if((S.t+=dt)>S.h*6+2)this.init(S);return}S.t+=dt;const p=1-Math.pow(.5,dt/S.h);for(let i=0;i<400;i++)if(S.g[i]&&Math.random()<p)S.g[i]=0;S.hist.push([S.t,S.g.reduce((a,b)=>a+b,0)])},
  draw(g,S,W,H){const n=20,cs=Math.min((W*.42)/n,(H-30)/n);for(let i=0;i<400;i++){const x=16+(i%n)*cs+cs/2,y=16+Math.floor(i/n)*cs+cs/2;O(g,x,y,cs*.38,S.g[i]?C.orange:alpha(C.grey,.35))}
    const gx=W*.52,gy=24,gw=W*.44,gh=H-60,tm=S.h*6;graph(g,gx,gy,gw,gh,'time','N');for(let k=1;k<=6;k++){L(g,[[gx+k/6*gw,gy],[gx+k/6*gw,gy+gh]],alpha(C.mut,.2),1);T(g,k+'t½',gx+k/6*gw,gy+gh+11,C.mut,'center',10)}
    L(g,Array.from({length:100},(_,i)=>{const t=i/99*tm;return[gx+t/tm*gw,gy+gh-400*Math.pow(.5,t/S.h)/400*gh]}),alpha(C.acc,.6),1.6,[5,4]);L(g,S.hist.map(([t,v])=>[gx+t/tm*gw,gy+gh-v/400*gh]),C.red,2.2)},
  read(S){const N=S.g.reduce((a,b)=>a+b,0);return[['Undecayed N',N+' of 400'],['Time',f2(S.t)+' s = '+f2(S.t/S.h)+' half-lives'],['Expected N = N₀(½)^(t/t½)',f2(400*Math.pow(.5,S.t/S.h),0)],['Decay constant λ = ln2/t½',f2(Math.LN2/S.h,3)+' s⁻¹']]}};

SIMS.hubble={name:'Expanding universe',hint:'Every galaxy moves away from every other. Click any galaxy to stand on it: the view looks the same (Hubble’s law).',
  p:[{k:'H0',l:'Expansion rate',min:.05,max:.4,st:.01,v:.15,u:''}],
  init(S){S.g=Array.from({length:70},()=>[rnd(-1,1),rnd(-1,1)]);S.home=0;S.a=1},
  drag(S,e,W,H){if(e.ph!=='down')return true;const cx=W*.36,cy=H/2,sc=Math.min(W*.36,H/2)*.5;let b=-1,bd=1e9;S.g.forEach((p,i)=>{const h=S.g[S.home],x=cx+(p[0]-h[0])*S.a*sc,y=cy+(p[1]-h[1])*S.a*sc,d=Math.hypot(x-e.x,y-e.y);if(d<bd){bd=d;b=i}});if(bd<20)S.home=b;return true},
  step(S,dt){S.a*=1+S.H0*dt;if(S.a>3.2)S.a=1},
  draw(g,S,W,H){const cx=W*.36,cy=H/2,sc=Math.min(W*.36,H/2)*.5,h=S.g[S.home];g.save();g.beginPath();g.rect(0,0,W*.68,H);g.clip();
    S.g.forEach((p,i)=>{const dx=(p[0]-h[0])*S.a,dy=(p[1]-h[1])*S.a,x=cx+dx*sc,y=cy+dy*sc;if(i!==S.home&&Math.hypot(dx,dy)<2.4)A(g,x,y,x+dx*S.H0*60,y+dy*S.H0*60,alpha(C.red,.5),1.3);g.beginPath();g.ellipse(x,y,i===S.home?7:4,i===S.home?4:2.4,i,0,TAU);g.fillStyle=i===S.home?C.acc:C.ink;g.fill()});g.restore();
    T(g,'you are here',cx,cy-16,C.acc,'center',11,1);const gx=W*.72,gy=30,gw=W*.25,gh=H-80;graph(g,gx,gy,gw,gh,'distance d','speed v');
    S.g.forEach((p,i)=>{if(i===S.home)return;const d=Math.hypot(p[0]-h[0],p[1]-h[1])*S.a;if(d>2.8)return;O(g,gx+d/2.8*gw,gy+gh-d*S.H0/(2.8*.4)*gh,2.5,C.red)});L(g,[[gx,gy+gh],[gx+gw,gy+gh-S.H0/.4*gh]],C.acc,1.6);T(g,'v = H₀d',gx+gw-4,gy+gh-S.H0/.4*gh-10,C.acc,'right',11,1)},
  read(S){return[['Hubble’s law','v = H₀d'],['Age estimate t ≈ 1/H₀',f2(1/S.H0)+' (sim units)'],['Scale factor',f2(S.a)]]}};

SIMS.pendulum={name:'Measure g',hint:'Time 10 swings, record a point, change the length and repeat. The gradient of T² against L gives g.',
  m:{k:'mode',v:'pend',list:[['pend','Simple pendulum'],['spring','Mass on a spring']]},
  p:[{k:'L',l:'Length',min:.1,max:2,st:.05,v:1,u:' m',when:'pend'},{k:'amp',l:'Release angle',min:2,max:80,st:1,v:10,u:'°',when:'pend'},{k:'g',l:'g (the planet)',min:1.6,max:25,st:.1,v:9.8,u:' m/s²',when:'pend'},
     {k:'mass',l:'Mass',min:.1,max:2,st:.05,v:.5,u:' kg',when:'spring'},{k:'k',l:'Spring constant',min:5,max:100,st:1,v:20,u:' N/m',when:'spring'}],
  t:[{k:'react',l:'Human reaction time',v:1}],btn:[{l:'Time 10 swings',f:S=>{S.timing={t:0,c:0,last:Math.sign(S.th||S.x||1)};S.meas=null}},{l:'Record point',f(S){SIMS.pendulum.rec(S)}},{l:'Clear graph',f:S=>{S.pts=[]}}],
  init(S){S.th=S.amp*PI/180;S.w=0;S.x=.1;S.vx=0;S.pts=[];S.timing=null;S.meas=null},change(S,k){if(k==='mode'){this.init(S);return}if(k==='amp'||k==='L'){S.th=S.amp*PI/180;S.w=0}if(k==='mass'||k==='k'){S.x=.1;S.vx=0}S.timing=null;S.meas=null},
  rec(S){const T=S.meas?S.meas/10:this.Tth(S);S.pts.push(S.mode==='pend'?[S.L,T*T]:[S.mass,T*T]);if(S.pts.length>12)S.pts.shift()},
  Tth(S){return S.mode==='pend'?TAU*Math.sqrt(S.L/S.g):TAU*Math.sqrt(S.mass/S.k)},
  step(S,dt){const n=20,h=dt/n;for(let i=0;i<n;i++){if(S.mode==='pend'){S.w+=-S.g/S.L*Math.sin(S.th)*h;S.th+=S.w*h}else{S.vx+=-S.k/S.mass*S.x*h;S.x+=S.vx*h}}
    if(S.timing){S.timing.t+=dt;const s=Math.sign(S.mode==='pend'?S.th:S.x);if(s&&s!==S.timing.last){S.timing.c++;S.timing.last=s}if(S.timing.c>=20){S.meas=S.timing.t+(S.react?rnd(-.18,.18):0);S.timing=null}}},
  fit(S){const n=S.pts.length;if(n<2)return null;let sx=0,sy=0,sxx=0,sxy=0;for(const[x,y]of S.pts){sx+=x;sy+=y;sxx+=x*x;sxy+=x*y}const m=(n*sxy-sx*sy)/(n*sxx-sx*sx);return{m,c:(sy-m*sx)/n}},
  draw(g,S,W,H){const px=W*.25,py=26;if(S.mode==='pend'){R(g,px-40,py-8,80,8,alpha(C.grey,.6));const l=S.L/2*(H-70),bx=px+l*Math.sin(S.th),by=py+l*Math.cos(S.th);L(g,[[px,py],[px,py+l+10]],alpha(C.mut,.35),1,[3,4]);L(g,[[px,py],[bx,by]],C.ink,1.5);B(g,bx,by,10,C.orange)}
    else{R(g,px-40,py-8,80,8,alpha(C.grey,.6));const y=py+(H*.45)+S.x*300;const pts=[[px,py]];for(let i=1;i<20;i++)pts.push([px+(i%2?-10:10),py+(y-py-20)*i/20]);pts.push([px,y-20]);L(g,pts,C.ink,1.5);R(g,px-18-S.mass*6,y-20,36+S.mass*12,26,C.blue,null,4)}
    const tt=S.timing?S.timing.t:S.meas;T(g,'⏱ '+(tt!=null?f2(tt)+' s':'—'),14,H-16,S.timing?C.red:C.ink,'left',15,1);if(S.timing)T(g,'swings: '+Math.floor(S.timing.c/2),110,H-16,C.mut,'left',12);
    const gx=W*.55,gy=26,gw=W*.41,gh=H-70,xm=S.mode==='pend'?2:2,ym=S.mode==='pend'?TAU*TAU*2/1.6*.5:TAU*TAU*2/5*.5,fy=Math.max(4,...S.pts.map(p=>p[1]))*1.15;graph(g,gx,gy,gw,gh,S.mode==='pend'?'L (m)':'m (kg)','T² (s²)');
    for(const[x,y]of S.pts)O(g,gx+x/xm*gw,gy+gh-y/fy*gh,4,C.red);const f=this.fit(S);if(f)L(g,[[gx,gy+gh-f.c/fy*gh],[gx+gw,gy+gh-(f.c+f.m*xm)/fy*gh]],C.acc,2)},
  read(S){const f=this.fit(S),T=this.Tth(S);return[['T (small-angle theory)',f2(T,3)+' s'],['Measured 10T',S.meas?f2(S.meas)+' s → T = '+f2(S.meas/10,3)+' s':'press “Time 10 swings”'],['Points recorded',S.pts.length+''],[S.mode==='pend'?'g from gradient 4π²/m':'k from gradient 4π²/m',f?f2(TAU*TAU/f.m)+(S.mode==='pend'?' m/s²':' N/m'):'record 2+ points']]}};

SIMS.millikan={name:'Millikan’s oil drop',hint:'Adjust the voltage until the drop hangs still. Then qE = mg, so q = mgd/V. Every charge is a whole number of e.',
  p:[{k:'V',l:'Plate voltage',min:0,max:3000,st:5,v:800,u:' V'}],btn:[{l:'New drop',f:S=>SIMS.millikan.init(S)}],
  init(S){S.n=1+Math.floor(Math.random()*5);S.r=rnd(.8,1.05)*1e-6;S.m=870*4/3*PI*S.r**3;S.y=.5;S.v=0},
  net(S){return S.n*1.6e-19*S.V/.01-S.m*9.8},
  step(S,dt){const v=this.net(S)/(S.m*9.8)*.18;S.v+=(v-S.v)*.2;S.y=cl(S.y-S.v*dt,.04,.96)},
  draw(g,S,W,H){const x0=W*.08,x1=W*.6,yt=34,yb=H-34;R(g,x0,yt-10,x1-x0,10,C.red);R(g,x0,yb,x1-x0,10,C.blue);T(g,'+',x0-10,yt-5,C.red,'center',14,1);T(g,'−',x0-10,yb+5,C.blue,'center',14,1);
    const cx=(x0+x1)/2,cy=(yt+yb)/2,rr=Math.min((x1-x0)/2,(yb-yt)/2)-6;O(g,cx,cy,rr,alpha(C.dk?'#000':'#0b1220',.85));for(let i=-4;i<=4;i++)L(g,[[cx-rr*.6,cy+i*rr/5],[cx-rr*.5,cy+i*rr/5]],alpha('#9fb3c8',.6),1);
    const dy=yt+(yb-yt)*S.y;O(g,cx,dy,5,'#fde68a');const k=Math.abs(this.net(S))/(S.m*9.8);A(g,cx+20,dy,cx+20,dy+30,C.blue,2,'mg');A(g,cx-20,dy,cx-20,dy-30*(S.n*1.6e-19*S.V/.01)/(S.m*9.8),C.red,2,'qE');
    if(k<.03)T(g,'balanced!',cx,yt+18,C.green,'center',14,1)},
  read(S){const bal=Math.abs(this.net(S))/(S.m*9.8)<.03,q=S.m*9.8*.01/Math.max(S.V,1);return[['Drop mass',sci(S.m)+' kg'],['Weight mg',sci(S.m*9.8)+' N'],['Status',bal?'balanced: qE = mg':this.net(S)>0?'rising':'falling'],['q = mgd/V',bal?sci(q)+' C = '+f2(q/1.6e-19,2)+' e':'balance the drop first']]}};

SIMS.binding={name:'Binding energy per nucleon',hint:'Iron-56 sits at the peak. Fusing light nuclei or splitting heavy ones moves towards it and releases energy.',
  m:{k:'mode',v:'fis',list:[['fis','Fission'],['fus','Fusion']]},init:S=>{S.t=0},step(S,dt){S.t+=dt},
  ba(A){if(A<1)return 0;const pts={1:0,2:1.11,3:2.57,4:7.07,6:5.33,7:5.6,9:6.46,10:6.47,12:7.68,14:7.48,16:7.98,20:8.03};if(pts[A]!=null)return pts[A];if(A<20){const ks=Object.keys(pts).map(Number);let lo=1,hi=20;ks.forEach(k=>{if(k<=A)lo=Math.max(lo,k);if(k>=A)hi=Math.min(hi,k)});return pts[lo]+(pts[hi]-pts[lo])*(A-lo)/((hi-lo)||1)}
    const Z=A/(1.98+.0155*Math.pow(A,2/3));return(15.8*A-18.3*Math.pow(A,2/3)-.714*Z*(Z-1)/Math.pow(A,1/3)-23.2*(A-2*Z)**2/A)/A},
  draw(g,S,W,H){const gx=50,gy=24,gw=W*.62-50,gh=H-70,X=a=>gx+a/240*gw,Y=b=>gy+gh-b/9.5*gh;graph(g,gx,gy,gw,gh,'mass number A','B/A (MeV)');
    L(g,Array.from({length:240},(_,i)=>[X(i+1),Y(this.ba(i+1))]),C.acc,2.4);[[4,'He-4'],[12,'C-12'],[56,'Fe-56'],[235,'U-235'],[2,'H-2']].forEach(([a,n])=>{O(g,X(a),Y(this.ba(a)),4,C.red);T(g,n,X(a),Y(this.ba(a))-12,C.ink,'center',11,1)});
    if(S.mx!=null&&S.mx>gx&&S.mx<gx+gw){const a=Math.round((S.mx-gx)/gw*240);if(a>0){O(g,X(a),Y(this.ba(a)),5,null,C.orange,2);T(g,'A='+a+': '+f2(this.ba(a))+' MeV',X(a)+8,Y(this.ba(a))+14,C.orange,'left',11,1)}}
    if(S.mode==='fis'){A(g,X(230),Y(7.3),X(150),Y(8.05),C.purple,2,'');A(g,X(230),Y(7.3),X(100),Y(8.3),C.purple,2,'')}else A(g,X(3),Y(1.5),X(4),Y(6.8),C.purple,2,'');
    const cx=W*.82,cy=H*.45,t=S.t%3.2,ph=Math.min(1,Math.max(0,(t-1)/1.2));const blob=(x,y,n,col)=>{for(let i=0;i<n;i++){const a=i*2.39996,r=Math.sqrt(i)*5;B(g,x+r*Math.cos(a),y+r*Math.sin(a),5,i%2?C.red:C.grey)}};
    if(S.mode==='fis'){if(ph<=0){blob(cx,cy,40);A(g,cx-90,cy,cx-40,cy,C.blue,2,'n')}else{blob(cx-ph*50,cy-ph*20,22);blob(cx+ph*50,cy+ph*20,18);for(let k=0;k<3;k++)O(g,cx+Math.cos(k*2.1)*ph*90,cy+Math.sin(k*2.1)*ph*90,4,C.blue);T(g,'≈ 200 MeV',cx,cy+70,C.orange,'center',13,1)}}
    else{if(ph<=0){blob(cx-40,cy,2);blob(cx+40,cy,3)}else{blob(cx,cy,4);O(g,cx+ph*80,cy-ph*40,4,C.blue);T(g,'17.6 MeV',cx,cy+50,C.orange,'center',13,1)}if(ph<=0){A(g,cx-30,cy,cx-14,cy,C.mut,1.5);A(g,cx+30,cy,cx+14,cy,C.mut,1.5)}}},
  read(S){return S.mode==='fis'?[['U-235 + n → Ba-141 + Kr-92 + 3n',''],['Released',f2((141*this.ba(141)+92*this.ba(92))-235*this.ba(235),0)+' MeV'],['Why','products have more binding energy per nucleon']]:[['H-2 + H-3 → He-4 + n',''],['Released','17.6 MeV'],['Why','He-4 is far more tightly bound']]}};

SIMS.measure={name:'Accuracy and precision',hint:'Bias moves every result the same way (accuracy). Scatter spreads them out (precision). Repeats shrink random error, not bias.',
  p:[{k:'bias',l:'Systematic error (bias)',min:0,max:60,st:1,v:20,u:''},{k:'sc',l:'Random error (scatter)',min:2,max:50,st:1,v:12,u:''}],btn:[{l:'Take 10 readings',f(S){for(let i=0;i<10;i++)SIMS.measure.shot(S)}},{l:'Clear',f:S=>{S.s=[]}}],
  init:S=>{S.s=[];S.acc=0},change(S){S.s=[]},
  shot(S){const u=Math.random()||1e-9,v=Math.random(),r=Math.sqrt(-2*Math.log(u))*S.sc;S.s.push([S.bias*.7+r*Math.cos(TAU*v),-S.bias*.5+r*Math.sin(TAU*v)]);if(S.s.length>120)S.s.shift()},
  step(S,dt){if(S.s.length<40&&(S.acc+=dt)>.15){S.acc=0;this.shot(S)}},
  draw(g,S,W,H){const cx=W*.36,cy=H/2,rr=Math.min(W*.33,H/2-10);for(let i=5;i>=1;i--)O(g,cx,cy,rr*i/5,i%2?alpha(C.red,.12):C.bg,alpha(C.red,.4));L(g,[[cx-8,cy],[cx+8,cy]],C.ink,2);L(g,[[cx,cy-8],[cx,cy+8]],C.ink,2);
    for(const[x,y]of S.s)O(g,cx+x,cy+y,3.2,C.blue);if(S.s.length){const mx=S.s.reduce((a,p)=>a+p[0],0)/S.s.length,my=S.s.reduce((a,p)=>a+p[1],0)/S.s.length;g.save();g.translate(cx+mx,cy+my);g.rotate(PI/4);R(g,-6,-6,12,12,C.orange);g.restore();T(g,'mean',cx+mx+10,cy+my-12,C.orange,'left',11,1)}
    const v=S.bias<10?(S.sc<15?'accurate and precise':'accurate, not precise'):(S.sc<15?'precise, not accurate':'neither accurate nor precise');T(g,v,W*.72,H/2,C.ink,'left',14,1);T(g,'+ = true value',W*.72,H/2+22,C.mut,'left',11)},
  read(S){const n=S.s.length;if(!n)return[['Readings','0']];const mx=S.s.reduce((a,p)=>a+p[0],0)/n,my=S.s.reduce((a,p)=>a+p[1],0)/n,sd=Math.sqrt(S.s.reduce((a,p)=>a+(p[0]-mx)**2+(p[1]-my)**2,0)/n);
    return[['Readings',n+''],['Bias of the mean (accuracy)',f2(Math.hypot(mx,my),1)],['Spread (precision)',f2(sd,1)],['Uncertainty of the mean ≈ s/√n',f2(sd/Math.sqrt(n),1)]]}};

SIMS.hr={name:'Life of a star',hint:'Choose a mass and watch the star cross the Hertzsprung–Russell diagram. Mass decides everything: how hot, how bright, how long and how it ends.',
  p:[{k:'M',l:'Mass',min:.2,max:40,st:.1,v:1,u:' M☉'}],btn:[{l:'Replay',f:S=>{S.t=0}}],init:S=>{S.t=0},change(S){S.t=0},step(S,dt){S.t+=dt/9;if(S.t>1.25)S.t=0},
  path(M){const T=Math.min(42000,5772*Math.pow(M,.55)),Lm=Math.pow(M,M<.43?2.3:3.5)*(M<.43?.23:1)/(M>20?Math.pow(M/20,1.2):1),P=[[0,T,Lm],[.45,T*.97,Lm*1.6]];
    if(M<.5)P.push([.8,T*1.25,Lm*1.2],[1,9000,.002]);else if(M<8)P.push([.6,4600,Lm*3+4],[.75,3300,Math.min(6e4,1800*Math.pow(M,1.2))],[.82,9000,Math.min(6e4,1500*Math.pow(M,1.2))],[.88,42000,800],[1,16000,.006]);else P.push([.65,12000,Lm*1.8],[.85,3600,Lm*2],[1,3700,Lm*2.1]);return P},
  at(S){const P=this.path(S.M),t=Math.min(1,S.t);let i=1;while(i<P.length-1&&P[i][0]<t)i++;const a=P[i-1],b=P[i],k=cl((t-a[0])/(b[0]-a[0]),0,1);return[Math.exp(Math.log(a[1])+(Math.log(b[1])-Math.log(a[1]))*k),Math.exp(Math.log(a[2])+(Math.log(b[2])-Math.log(a[2]))*k)]},
  stage(S){const t=S.t,M=S.M;return t<.45?'Main sequence':M<.5?(t<.9?'Slowly using up its hydrogen':'White dwarf'):M<8?(t<.62?'Leaving the main sequence':t<.79?'Red giant':t<.9?'Planetary nebula':'White dwarf'):t<.7?'Leaving the main sequence':t<1?'Red supergiant':M<25?'Supernova → neutron star':'Supernova → black hole'},
  draw(g,S,W,H){const gx=52,gy=22,gw=W*.66-52,gh=H-64,X=T=>gx+(Math.log(45000)-Math.log(T))/(Math.log(45000)-Math.log(2200))*gw,Y=l=>gy+(6-Math.log10(l))/(6+4)*gh;graph(g,gx,gy,gw,gh,'temperature (K), hotter to the left','luminosity (L☉)');
    [40000,20000,10000,5000,3000].forEach(T0=>T(g,(T0/1000)+'k',X(T0),gy+gh-9,C.mut,'center',10));[1e4,1e2,1,1e-2].forEach(l=>T(g,l>=1?''+l:'0.01',gx-6,Y(l),C.mut,'right',10));
    for(let m=.22;m<40;m*=1.13){const p=this.path(m)[0];O(g,X(p[1]),Y(p[2]),3+Math.log10(m+1)*3,alpha(C.dk?'#9fb4c8':'#64748b',.3))}
    T(g,'main sequence',X(9500),Y(9)+26,C.mut,'right',11);T(g,'giants',X(3600),Y(1500)-20,C.mut,'center',11);T(g,'supergiants',X(6500),Y(3e5),C.mut,'center',11);T(g,'white dwarfs',X(13000),Y(.0012),C.mut,'center',11);
    L(g,this.path(S.M).map(p=>[X(p[1]),Y(p[2])]),alpha(C.acc,.55),1.6,[5,4]);const[Tn,l]=this.at(S),boom=S.M>=8&&S.t>=1,c=kcol(cl(Tn,1500,40000));
    O(g,X(Tn),Y(l),7,c,C.ink,1.4);const cx=W*.84,cy=H*.46,r=cl(6+13*Math.log10(1+Math.sqrt(l)*Math.pow(5772/Tn,2)*4),5,Math.min(W*.14,H*.34));
    if(boom){const k=Math.min(1,(S.t-1)*6);O(g,cx,cy,k*H*.4,alpha('#ffb86b',.35*(1-k*.6)));O(g,cx,cy,k*H*.26,alpha('#ffffff',.5*(1-k)));if(S.M<25)O(g,cx,cy,5,'#a5d8ff',C.ink,1);else{O(g,cx,cy,9,'#000',C.orange,2)}}
    else{const G=g.createRadialGradient(cx,cy,r*.5,cx,cy,r*1.6);G.addColorStop(0,c);G.addColorStop(1,'rgba(255,255,255,0)');O(g,cx,cy,r*1.6,G);O(g,cx,cy,r,c)}
    T(g,this.stage(S),cx,H-34,C.ink,'center',12.5,1);T(g,'size not to scale',cx,H-16,C.mut,'center',10)},
  read(S){const[Tn,l]=this.at(S),y=1e10*Math.pow(S.M,-2.5);return[['Time on the main sequence',y>=1e9?f2(y/1e9)+' billion years':f2(y/1e6,0)+' million years'],['Main fusion process',S.M<1.3?'proton–proton chain':'CNO cycle'],['Surface now',S.M>=8&&S.t>=1?'gone':Math.round(Tn/100)*100+' K'],['Ends as',S.M<8?'a white dwarf':S.M<25?'a neutron star':'a black hole']]}};

SIMS.chain={name:'Fission chain reaction',hint:'Hold the reaction steady (k = 1). Control rods absorb neutrons; the moderator slows them so uranium-235 can catch them.',
  p:[{k:'rod',l:'Control rods in',min:0,max:100,st:1,v:36,u:'%'}],t:[{k:'mod',l:'Moderator (water)',v:1}],btn:[{l:'Fire neutrons',f:S=>{for(let i=0;i<6;i++)SIMS.chain.add(S)}}],
  init(S,W,H){S.n=[];S.f=[];S.h=[];S.T=0;S.hot=0;S.w=W*.6;S.hh=H;for(let i=0;i<14;i++)this.add(S)},
  add(S,x,y){const a=rnd(0,TAU);S.n.push({x:x??rnd(30,S.w-30),y:y??rnd(30,S.hh-30),a,l:rnd(.5,1.3)})},
  k(S){return 2.43*(S.mod?.57:.2)*(1-S.rod/100*.78)},
  step(S,dt){S.T+=dt;const pf=this.k(S)/2.43,sp=S.mod?90:190,born=[];S.n=S.n.filter(n=>{n.x+=Math.cos(n.a)*sp*dt;n.y+=Math.sin(n.a)*sp*dt;if(n.x<8||n.x>S.w-8)n.a=PI-n.a;if(n.y<8||n.y>S.hh-8)n.a=-n.a;n.x=cl(n.x,8,S.w-8);n.y=cl(n.y,8,S.hh-8);
      if((n.l-=dt)>0)return true;if(Math.random()<pf){S.f.push({x:n.x,y:n.y,t:0});S.hot++;const c=Math.random()<.43?3:2;for(let i=0;i<c;i++)born.push([n.x,n.y])}return false});
    for(const b of born)if(S.n.length<320)this.add(S,b[0],b[1]);S.f=S.f.filter(f=>(f.t+=dt)<.5);if((S.lh=(S.lh||0)+dt)>.12){S.lh=0;S.h.push(S.n.length);if(S.h.length>110)S.h.shift()}},
  draw(g,S,W,H){const w=S.w;R(g,4,4,w-8,H-8,S.mod?alpha(C.blue,.1):alpha(C.grey,.1),C.line,10);for(let i=0;i<9;i++)for(let j=0;j<6;j++)O(g,28+i*(w-56)/8,26+j*(H-52)/5,7,alpha(C.green,.4));
    const rh=(H-8)*S.rod/100;for(let i=0;i<4;i++)R(g,w*(.17+i*.22)-5,4,10,rh,C.dk?'#5b6b7d':'#475569',null,3);for(const f of S.f){O(g,f.x,f.y,8+f.t*50,alpha(C.orange,.55*(1-f.t*2)))}for(const n of S.n)O(g,n.x,n.y,2.6,C.blue);
    const gx=w+34,gw=W-gx-12,gy=30,gh=H*.52;graph(g,gx,gy,gw,gh,'time','neutrons');L(g,S.h.map((v,i)=>[gx+i/110*gw,gy+gh-Math.min(1,v/320)*gh]),C.blue,2);const k=this.k(S),s=k>1.03?'supercritical':k<.97?'subcritical':'critical';
    T(g,s,gx+gw/2,gy+gh+38,k>1.03?C.red:k<.97?C.blue:C.green,'center',16,1);T(g,k>1.03?'each generation is bigger':k<.97?'the reaction dies out':'steady power',gx+gw/2,gy+gh+60,C.mut,'center',11.5)},
  read(S){const k=this.k(S);return[['Free neutrons',S.n.length+''],['Multiplication factor k',f2(k,2)],['Energy so far',f2(S.hot*200,0)+' MeV'],['Fission','U-235 + n → 2 nuclei + 2 or 3 n + ~200 MeV']]}};

SIMS.relmom={name:'Why nothing reaches light speed',hint:'Push the speed towards c. The momentum and the energy needed climb without limit.',
  m:{k:'mode',v:'p',list:[['p','Momentum'],['ke','Kinetic energy']]},p:[{k:'b',l:'Speed',min:0,max:.999,st:.001,v:.8,u:' c'}],change(){},
  draw(g,S,W,H){const gx=50,gy=24,gw=W*.62-50,gh=H-68,mx=S.mode==='p'?6:5,X=b=>gx+b/1.02*gw,Y=v=>gy+gh-Math.min(1,v/mx)*gh,ga=b=>1/Math.sqrt(1-b*b),rel=S.mode==='p'?b=>b*ga(b):b=>ga(b)-1,cla=S.mode==='p'?b=>b:b=>b*b/2;
    graph(g,gx,gy,gw,gh,'speed v (as a fraction of c)',S.mode==='p'?'p (in units of m₀c)':'K (in units of m₀c²)');L(g,[[X(1),gy],[X(1),gy+gh]],C.red,1.4,[5,4]);T(g,'c',X(1)-4,gy+12,C.red,'right',13,1);
    const P=[];for(let b=0;b<.9995;b+=.0025){if(rel(b)>mx)break;P.push([X(b),Y(rel(b))])}L(g,[0,.25,.5,.75,1].map(b=>[X(b),Y(cla(b))]).length?Array.from({length:41},(_,i)=>[X(i/40),Y(cla(i/40))]):[],C.mut,1.8,[6,4]);L(g,P,C.acc,2.8);
    T(g,'relativity',X(.62),Y(rel(.62))-26,C.acc,'right',12,1);T(g,'classical',X(.55),Y(cla(.55))+20,C.mut,'left',12,1);O(g,X(S.b),Y(cla(S.b)),4.5,C.mut);const over=rel(S.b)>mx;if(over)A(g,X(S.b),gy+30,X(S.b),gy+4,C.orange,2.4);else O(g,X(S.b),Y(rel(S.b)),6,C.orange);
    const cx=W*.82,cy=H*.44;S.ph=(S.ph||0)+S.b*.045;const x=W*.68+((S.ph*60)%(W*.28));L(g,[[W*.68,cy],[W*.97,cy]],C.line,2);B(g,x,cy,9,C.red);A(g,cx-40,cy+48,cx-40+Math.min(100,14*rel(S.b)),cy+48,C.orange,3);T(g,S.mode==='p'?'momentum':'energy put in',cx,cy+70,C.mut,'center',11.5)},
  read(S){const g=1/Math.sqrt(1-S.b*S.b),b=S.b,m=1.673e-27,c=2.998e8;return S.mode==='p'?[['Lorentz factor γ',f2(g,3)],['Classical p = m₀v',f2(b,3)+' m₀c'],['p = γm₀v',f2(b*g,3)+' m₀c'],['For a proton',sci(g*m*b*c)+' kg m/s']]:[['Lorentz factor γ',f2(g,3)],['Classical ½m₀v²',f2(b*b/2,3)+' m₀c²'],['K = (γ − 1)m₀c²',f2(g-1,3)+' m₀c²'],['For a proton',f2((g-1)*938.3,0)+' MeV']]}};

SIMS.refract={name:'Newton’s and Huygens’ light',hint:'Both models bend light towards the normal in water. They disagree about its speed there, and Foucault’s 1850 measurement decided it.',
  m:{k:'mode',v:'wave',list:[['wave','Huygens: waves'],['part','Newton: particles']]},p:[{k:'i',l:'Angle of incidence',min:0,max:80,st:1,v:45,u:'°'},{k:'n',l:'Refractive index',min:1,max:2.4,st:.01,v:1.33,u:''}],init:S=>{S.t=0},change(){},step(S,dt){S.t+=dt},
  draw(g,S,W,H){const cx=W*.5,cy=H*.48,i=S.i*PI/180,r=Math.asin(Math.sin(i)/S.n),l=Math.max(W,H);R(g,0,cy,W,H-cy,alpha(C.blue,.13));L(g,[[0,cy],[W,cy]],C.mut,1.4);L(g,[[cx,12],[cx,H-12]],C.mut,1,[5,5]);T(g,'air',12,cy-14,C.mut);T(g,'medium, n = '+f2(S.n,2),12,cy+16,C.mut);T(g,'normal',cx+8,18,C.mut,'left',11);
    const d1=[Math.sin(i),Math.cos(i)],d2=[Math.sin(r),Math.cos(r)];
    if(S.mode==='wave'){const lam=26,ph=(S.t*46)%lam;for(const top of[1,0]){g.save();g.beginPath();g.rect(0,top?0:cy,W,top?cy:H-cy);g.clip();const d=top?d1:d2,L1=top?lam:lam/S.n,off=top?ph:ph/S.n;for(let k=-30;k<30;k++){const s=k*L1+off,x=cx+d[0]*s,y=cy+d[1]*s;L(g,[[x-d[1]*l,y+d[0]*l],[x+d[1]*l,y-d[0]*l]],alpha(C.acc,.6),1.6)}g.restore()}}
    else for(let k=0;k<9;k++){const s=((S.t*70+k*46)%414)-207,v=s<0?s:s*S.n;const d=s<0?d1:d2;if(Math.abs(v)<l)B(g,cx+d[0]*v,cy+d[1]*v,5,C.orange)}
    A(g,cx-d1[0]*cy*.9,cy-d1[1]*cy*.9,cx,cy,C.red,2.4);const q=(H-cy)*.88;A(g,cx,cy,cx+d2[0]*q,cy+d2[1]*q,C.red,2.4);T(g,'θ₁ = '+S.i+'°',cx+12,cy-34,C.ink,'left',13,1);T(g,'θ₂ = '+f2(r*180/PI,1)+'°',cx-12,cy+40,C.ink,'right',13,1)},
  read(S){const w=S.mode==='wave',v=w?1/S.n:S.n;return[['θ₂ (sinθ₁ = n sinθ₂)',f2(Math.asin(Math.sin(S.i*PI/180)/S.n)*180/PI,1)+'°'],['Speed in the medium, this model',f2(v,2)+' c'],['Why it bends',w?'each wavefront slows on entering, so it turns':'the medium pulls particles in, so they speed up'],['Measured',S.n>1?'slower than in air: '+(w?'this model fits':'this model fails'):'no change']]}};

SIMS.orbitE={name:'Energy of a satellite',hint:'Move a 1000 kg satellite further out. It slows down, yet its total energy rises.',
  p:[{k:'r',l:'Orbital radius',min:6.6,max:50,st:.1,v:12,u:' ×10⁶ m'}],init:S=>{S.a=0},change(){},GM:3.986e14,
  step(S,dt){S.a+=dt*2.2*Math.pow(12/S.r,1.5)},
  draw(g,S,W,H){const gx=58,gy=24,gw=W*.58-58,gh=H-68,X=r=>gx+(r-6)/(50-6)*gw,mx=6.4,Y=e=>gy+gh*(3.4-e)/(3.4+mx),E=r=>this.GM*1000/(r*1e6)/1e10;graph(g,gx,gy,gw,gh,'orbital radius','energy (×10¹⁰ J)');L(g,[[gx,Y(0)],[gx+gw,Y(0)]],C.mut,1,[4,4]);T(g,'0',gx-6,Y(0),C.mut,'right',11);
    [[r=>E(r)/2,C.green,'K'],[r=>-E(r)/2,C.orange,'total'],[r=>-E(r),C.blue,'U']].forEach(([f,c,n])=>{const P=[];for(let r=6.6;r<=50;r+=.4)P.push([X(r),Y(f(r))]);L(g,P,c,2.4);O(g,X(S.r),Y(f(S.r)),5,c);T(g,n,X(20),Y(f(20))+(n==='U'?16:-12),c,'left',12,1)});L(g,[[X(S.r),gy],[X(S.r),gy+gh]],alpha(C.mut,.5),1,[3,3]);
    const cx=W*.8,cy=H*.48,k=Math.min(W*.18,H*.42)/50,rr=S.r*k+8;B(g,cx,cy,6.4*k+8,'#3b82c4');O(g,cx,cy,rr+6,null,alpha(C.mut,.5),1.2);const x=cx+Math.cos(S.a)*(rr+6),y=cy-Math.sin(S.a)*(rr+6);O(g,x,y,5,C.orange);const v=26*Math.sqrt(12/S.r);A(g,x,y,x-Math.sin(S.a)*v,y-Math.cos(S.a)*v,C.green,2)},
  read(S){const E=this.GM*1000/(S.r*1e6);return[['Speed v = √(GM/r)',f2(Math.sqrt(this.GM/(S.r*1e6))/1000)+' km/s'],['K = GMm/2r',sci(E/2)+' J'],['U = −GMm/r',sci(-E)+' J'],['Total = −GMm/2r',sci(-E/2)+' J']]}};

SIMS.cyclotron={name:'Cyclotron',hint:'The electric field in the gap speeds the proton up; the magnetic field only turns it. Each half turn takes the same time.',
  p:[{k:'B',l:'Magnetic field',min:.4,max:2,st:.05,v:1.2,u:' T'},{k:'V',l:'Gap voltage',min:20,max:200,st:5,v:80,u:' kV'}],btn:[{l:'New proton',f:S=>{SIMS.cyclotron.init(S)}}],init:S=>{S.n=1;S.a=0;S.tr=[];S.out=0},change(S){this.init(S)},Rm:.5,
  r(S,n){return Math.sqrt(2*1.673e-27*n*S.V*1e3*1.6e-19)/(1.6e-19*S.B)},
  step(S,dt){if(S.out){if((S.out+=dt)>1.8)this.init(S);return}S.a+=dt*(3+3*S.B);if(S.a>=PI){S.a-=PI;S.n++;if(this.r(S,S.n)>this.Rm)S.out=1e-3}},
  draw(g,S,W,H){const cx=W*.42,cy=H/2,k=Math.min(W*.36,H*.44)/this.Rm,R0=this.Rm*k;for(const s of[-1,1]){g.beginPath();g.arc(cx+s*7,cy,R0,s<0?PI/2:-PI/2,s<0?PI*1.5:PI/2);g.closePath();g.fillStyle=alpha(C.purple,.12);g.fill();g.strokeStyle=C.mut;g.lineWidth=1.6;g.stroke()}
    for(let y=-R0+18;y<R0;y+=34)for(let x=-R0+18;x<R0;x+=34)if(Math.hypot(x,y)<R0-8&&Math.abs(x)>12)T(g,'×',cx+x,cy+y,alpha(C.purple,.45),'center',11);
    const up=S.n%2;A(g,up?cx-6:cx+6,cy-R0-12,up?cx+8:cx-8,cy-R0-12,C.red,2.2);T(g,'E in the gap',cx+18,cy-R0-12,C.red,'left',11,1);
    // each half turn is a half circle, whose centre steps along the gap so the path stays joined
    const cen=[];let y0=cy,s=1;const N=Math.min(S.n,400),pts=[];let yy=cy;for(let n=1;n<=N;n++){const r=this.r(S,n)*k,c=yy-(s>0?-r:r)*1,e=n===N?S.a:PI,m=n===N?16:16;for(let j=0;j<=m;j++){const t=j/m*e;pts.push([cx+s*(7+Math.sin(t)*r),s>0?yy+r-Math.cos(t)*r:yy-r+Math.cos(t)*r])}yy=s>0?yy+2*r:yy-2*r;s=-s}
    L(g,pts.slice(-1400),alpha(C.acc,.7),1.5);const p=pts[pts.length-1];if(!S.out)B(g,p[0],p[1],6,C.red);else{A(g,p[0],p[1],p[0]+(S.n%2?1:-1)*0+0,p[1]-70,C.orange,2.4);T(g,'out to the target',cx,cy+R0+4,C.orange,'center',12,1)}},
  read(S){const r=this.r(S,S.n),E=S.n*S.V/1000,Em=(1.6e-19*S.B*this.Rm)**2/(2*1.673e-27)/1.6e-13;return[['Times across the gap',S.n+''],['Energy now',f2(E,2)+' MeV'],['Radius r = mv/qB',f2(r*100,1)+' cm'],['Frequency qB/2πm',f2(1.6e-19*S.B/(TAU*1.673e-27)/1e6,1)+' MHz'],['Top energy (set by B and size)',f2(Em,1)+' MeV']]}};

SIMS.rotfield={name:'AC induction motor',hint:'Three currents, a third of a cycle apart, add to one field that turns. The rotor chases it and never quite catches up.',
  p:[{k:'f',l:'Supply frequency',min:10,max:60,st:1,v:50,u:' Hz'},{k:'ld',l:'Load on the motor',min:0,max:100,st:1,v:30,u:'%'}],init:S=>{S.a=0;S.ro=0},change(){},slip:S=>.01+S.ld/100*.09,
  step(S,dt){const w=S.f/50*2.2;S.a+=w*dt;S.ro+=w*(1-this.slip(S)*3)*dt},
  draw(g,S,W,H){const cx=W*.33,cy=H/2,r=Math.min(W*.28,H*.42),cs=[C.red,C.orange,C.blue];O(g,cx,cy,r+8,alpha(C.grey,.12),C.mut,1.5);O(g,cx,cy,r*.62,C.bg,C.mut,1.2);
    let bx=0,by=0;for(let i=0;i<3;i++){const th=i*TAU/3+PI/2,I=Math.cos(S.a-i*TAU/3),x=Math.cos(th),y=-Math.sin(th);for(const s of[1,-1]){R(g,cx+s*x*r*.82-13,cy+s*y*r*.82-13,26,26,alpha(cs[i],.15+.7*Math.abs(I)),cs[i],6);T(g,'ABC'[i],cx+s*x*r*.82,cy+s*y*r*.82,C.ink,'center',12,1)}bx+=x*I;by+=y*I;A(g,cx,cy,cx+x*I*r*.33,cy+y*I*r*.33,alpha(cs[i],.7),1.8)}
    A(g,cx,cy,cx+bx/1.5*r*.58,cy+by/1.5*r*.58,C.green,4);for(let i=0;i<8;i++){const a=S.ro+i*TAU/8;O(g,cx+Math.cos(a)*r*.5,cy-Math.sin(a)*r*.5,5,i?C.grey:C.purple)}T(g,'turning field',cx,cy+r+22>H-6?H-8:cy+r+20,C.green,'center',11.5,1);
    const gx=W*.67,gw=W-gx-12,gy=30,gh=H*.42;graph(g,gx,gy,gw,gh,'time','current');for(let i=0;i<3;i++)L(g,Array.from({length:60},(_,k)=>[gx+k/59*gw,gy+gh/2-Math.cos(S.a+(k/59-.5)*TAU*1.2-i*TAU/3)*gh*.42]),cs[i],2);L(g,[[gx+gw/2,gy],[gx+gw/2,gy+gh]],C.mut,1,[3,3]);
    T(g,'The field sweeps past the rotor bars,',gx,gy+gh+36,C.mut,'left',11.5);T(g,'inducing currents that drag them round.',gx,gy+gh+53,C.mut,'left',11.5)},
  read(S){const ns=S.f*60,s=this.slip(S);return[['Field speed',f2(ns,0)+' rpm'],['Rotor speed',f2(ns*(1-s),0)+' rpm'],['Slip',f2(s*100,1)+'%'],['If there were no slip','no changing flux, no current, no torque']]}};

SIMS.quarks={name:'Build a hadron',hint:'Click a quark to change it. Three quarks make a baryon; a quark and an antiquark make a meson. The charge always comes out whole.',
  m:{k:'mode',v:'b',list:[['b','Baryon (3 quarks)'],['m','Meson (quark + antiquark)']]},F:[['u',2,'up'],['d',-1,'down'],['s',-1,'strange']],init(S){S.q=S.mode==='m'?[0,1]:[0,0,1];S.t=0},change(S){this.init(S)},step(S,dt){S.t+=dt},
  pos(S,W,H){const n=S.q.length,cx=W*.36,cy=H*.48,r=Math.min(W*.13,H*.24);return S.q.map((_,i)=>{const a=-PI/2+i*TAU/n+(n===2?PI/2:0)+Math.sin(S.t*.8+i)*.05;return[cx+Math.cos(a)*r,cy+Math.sin(a)*r]})},
  drag(S,e,W,H){if(e.ph!=='down')return true;const i=this.pos(S,W,H).findIndex(p=>Math.hypot(p[0]-e.x,p[1]-e.y)<34);if(i<0)return false;S.q[i]=(S.q[i]+1)%3;return true},
  called(S){const k=S.mode==='m'?S.q.join(''):S.q.slice().sort().join('');return S.mode==='b'?({'000':'Δ⁺⁺ (delta)','001':'proton','011':'neutron','111':'Δ⁻ (delta)','002':'Σ⁺ (sigma)','012':'Λ⁰ (lambda) or Σ⁰','112':'Σ⁻ (sigma)','022':'Ξ⁰ (xi)','122':'Ξ⁻ (xi)','222':'Ω⁻ (omega)'})[k]:({'00':'π⁰ (pion, part of)','11':'π⁰ (pion, part of)','01':'π⁺ (pion)','10':'π⁻ (pion)','02':'K⁺ (kaon)','20':'K⁻ (kaon)','12':'K⁰ (kaon)','21':'K̄⁰ (kaon)','22':'φ (phi)'})[k]},
  draw(g,S,W,H){const P=this.pos(S,W,H),cx=W*.36,cy=H*.48,col=[C.red,C.blue,C.green];O(g,cx,cy,Math.min(W*.24,H*.44),alpha(C.acc,.08),alpha(C.acc,.4),1.5);
    P.forEach((p,i)=>{const q=P[(i+1)%P.length];if(P.length===2&&i)return;const n=26,pts=[];for(let k=0;k<=n;k++){const t=k/n,dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy),w=Math.sin(t*PI*10+S.t*9)*5*Math.sin(t*PI);pts.push([p[0]+dx*t-dy/l*w,p[1]+dy*t+dx/l*w])}L(g,pts,C.orange,1.8)});
    P.forEach((p,i)=>{const f=this.F[S.q[i]],an=S.mode==='m'&&i===1,c=an?-f[1]:f[1];B(g,p[0],p[1],25,col[S.q[i]]);T(g,f[0]+(an?'\u0304':''),p[0],p[1]-3,'#fff','center',18,1);T(g,(c>0?'+':'−')+(Math.abs(c)===2?'⅔':'⅓'),p[0],p[1]+13,'#fff','center',10.5,1)});
    const Q=this.Q(S);T(g,this.called(S)||'',W*.78,H*.4,C.ink,'center',19,1);T(g,'charge '+(Q>0?'+'+Q:Q<0?'−'+-Q:'0'),W*.78,H*.4+28,C.mut,'center',13);T(g,'gluons (orange) carry the strong force',cx,H-12,C.mut,'center',11)},
  Q:S=>S.q.reduce((a,q,i)=>a+SIMS.quarks.F[q][1]*(S.mode==='m'&&i===1?-1:1),0)/3,
  read(S){return[['Quarks',S.q.map((q,i)=>this.F[q][2]+(S.mode==='m'&&i===1?' antiquark':'')).join(', ')],['Total charge',f2(this.Q(S),0)+' e'],['Family',S.mode==='b'?'baryon: feels the strong force':'meson: feels the strong force'],['Leptons','electrons and neutrinos have no quarks inside']]}};

SIMS.starspec={name:'Reading a star’s spectrum',hint:'Move the star towards or away from us and spin it. The hydrogen lines shift and widen; the laboratory lines above don’t.',
  m:{k:'mode',v:'abs',list:[['abs','Absorption (a star)'],['em','Emission (hot gas)']]},p:[{k:'v',l:'Speed (away is +)',min:-12,max:12,st:.1,v:4,u:'% of c'},{k:'sp',l:'Spin',min:0,max:100,st:1,v:10,u:'%'},{k:'T',l:'Surface temperature',min:3000,max:20000,st:100,v:9000,u:' K',when:'abs'}],change(){},H:[656.3,486.1,434.0,410.2],
  draw(g,S,W,H){const x0=20,w=W-40,X=n=>x0+(n-380)/(750-380)*w,z=1+S.v/100,wd=1+S.sp*.09;const band=(y,h,em,k,s)=>{for(let i=0;i<w;i++){const n=380+i/w*370;let a=0;for(const l0 of this.H){const d=(n-l0*k)/s;a=Math.max(a,Math.exp(-d*d)*(s>3?.55+.45*3/s:1))}g.fillStyle=em?'#050608':(wl(n)||'#000');g.fillRect(x0+i,y,1.4,h);g.fillStyle=em?(wl(n)||'#000'):'#000';g.globalAlpha=em?a:a*.92;g.fillRect(x0+i,y,1.4,h);g.globalAlpha=1}};
    T(g,'Hydrogen in the laboratory',x0,14,C.mut,'left',11.5,1);band(24,34,true,1,1.1);T(g,S.mode==='abs'?'The star':'The gas cloud',x0,76,C.ink,'left',11.5,1);band(86,54,S.mode==='em',z,wd);
    for(const l0 of this.H){const a=X(l0),b=X(l0*z);if(b>x0&&b<x0+w)L(g,[[a,58],[b,86]],alpha(C.mut,.8),1,[3,3])}[400,500,600,700].forEach(n=>T(g,n+' nm',X(n),152,C.mut,'center',10));
    const gy=172,gh=H-gy-22;graph(g,x0,gy,w,gh,'','intensity');const pl=n=>{const x=1.4388e7/(n*S.T);return Math.pow(n/500,-5)/(Math.exp(x)-1)};let m=0;for(let n=380;n<=750;n+=5)m=Math.max(m,pl(n));const P=[];for(let n=380;n<=750;n+=.8){let a=0;for(const l0 of this.H){const d=(n-l0*z)/wd;a=Math.max(a,Math.exp(-d*d)*.6*Math.min(1,2/Math.sqrt(wd)))}P.push([X(n),gy+gh-(S.mode==='em'?.03+a*1.4:pl(n)/m*(1-a)*.92)*gh])}L(g,P,C.acc,1.8)},
  read(S){const z=1+S.v/100;return[['H-alpha: 656.3 nm seen at',f2(656.3*z,1)+' nm'],['Shift',S.v>0?'redshift: moving away':S.v<0?'blueshift: coming closer':'none'],['Line width',S.sp>40?'broad: one edge approaches, the other recedes':'narrow: slow spin'],[S.mode==='abs'?'Peak wavelength (Wien)':'Source',S.mode==='abs'?f2(2.898e6/S.T,0)+' nm':'hot, thin gas']]}};

SIMS.mm={name:'Michelson and Morley',hint:'Turn the apparatus. If Earth moved through an ether, the fringes would slide. They never did.',
  m:{k:'mode',v:'pred',list:[['pred','With an ether (predicted)'],['obs','What was seen']]},p:[{k:'v',l:'Speed through the ether',min:0,max:60,st:1,v:30,u:' km/s'},{k:'L',l:'Arm length',min:1,max:22,st:1,v:11,u:' m'}],t:[{k:'spin',l:'Keep turning',v:1}],init:S=>{S.a=0;S.t=0},change(){},
  step(S,dt){S.t+=dt;if(S.spin)S.a+=dt*.5},drag(S,e,W,H){const cx=W*.36,cy=H/2;if(e.ph==='down'&&Math.hypot(e.x-cx,e.y-cy)>H*.48)return false;S.spin=0;if(e.ph==='down'&&S.ui)S.ui.sync();S.a=-Math.atan2(e.y-cy,e.x-cx);return true},
  sh(S){return S.mode==='obs'?0:S.L*(S.v*1e3)**2/(5.5e-7*8.988e16)*Math.cos(2*S.a)},
  draw(g,S,W,H){const cx=W*.36,cy=H/2,r=Math.min(W*.26,H*.38);if(S.mode==='pred')for(let y=24;y<H;y+=44){const o=(S.t*S.v*1.2)%60;for(let x=-60+o;x<W*.68;x+=60)A(g,x,y,x+26,y,alpha(C.purple,.28),1.4)}
    O(g,cx,cy,r*1.16,C.bg,C.mut,1.4);const c=Math.cos(S.a),s=-Math.sin(S.a),P=(x,y)=>[cx+(x*c-y*s)*r,cy+(x*s+y*c)*r];const M=(x1,y1,x2,y2,col,w)=>L(g,[P(x1,y1),P(x2,y2)],col,w);M(-1,0,.92,0,alpha(C.orange,.9),2.2);M(0,-.92,0,.9,alpha(C.orange,.9),2.2);M(.94,-.16,.94,.16,C.ink,5);M(-.16,-.94,.16,-.94,C.ink,5);M(-.15,.15,.15,-.15,C.blue,4);
    const a=P(-1,0),d=P(0,.92);O(g,a[0],a[1],8,C.orange);O(g,d[0],d[1],8,C.green);T(g,'light source',a[0],a[1]+18,C.mut,'center',10.5);T(g,'eyepiece',d[0],d[1]+18,C.mut,'center',10.5);
    const fx=W*.7,fw=W*.27,fy=40,fh=H*.42,q=this.sh(S);for(let i=0;i<fw;i++){const v=.5+.5*Math.cos(TAU*(i/fw*4.5-q));g.fillStyle=`rgba(250,204,60,${v})`;g.fillRect(fx+i,fy,1.3,fh)}g.strokeStyle=C.mut;g.lineWidth=1;g.strokeRect(fx,fy,fw,fh);L(g,[[fx+fw/2,fy-6],[fx+fw/2,fy+fh+6]],C.red,1.6);T(g,'fringes in the eyepiece',fx+fw/2,fy-16,C.mut,'center',11);
    T(g,S.mode==='obs'?'no shift at any angle':'shift '+(q>=0?'+':'−')+f2(Math.abs(q),2)+' fringe',fx+fw/2,fy+fh+28,S.mode==='obs'?C.green:C.orange,'center',14,1)},
  read(S){const n=2*S.L*(S.v*1e3)**2/(5.5e-7*8.988e16);return[['Predicted shift on a 90° turn',f2(n,2)+' fringe'],['Smallest shift they could see','about 0.01 fringe'],['Seen in 1887','none that fits an ether'],['Einstein’s answer','light travels at c in every inertial frame']]}};

/* ---------- the shell around a simulation ---------- */
const live=new Set();let raf=0,lt=0;
function loop(n){raf=0;const dt=Math.min(.05,(n-(lt||n))/1000);lt=n;for(const s of live)s.frame(dt);if(live.size)raf=requestAnimationFrame(loop);else lt=0}
const io=new IntersectionObserver(es=>es.forEach(e=>{const s=e.target._sim;if(!s)return;if(e.isIntersecting)live.add(s);else live.delete(s);if(live.size&&!raf)raf=requestAnimationFrame(loop)}),{rootMargin:'60px'});
let themeT=0;new MutationObserver(()=>{clearTimeout(themeT);themeT=setTimeout(pal,30)}).observe(D.documentElement,{attributes:true,attributeFilter:['class']});

// a slider's value: as many decimals as its steps have; none for one that picks from a list (its label says which)
const val=(p,v)=>typeof p.l==='function'&&!p.u?'':+(+v).toFixed(p.st>=1?0:Math.abs(p.st*10%1)<1e-6?1:p.st>=.01?2:3)+(p.u||'');
function make(id,pre){const def=SIMS[id];if(!def)return null;pal();
  const S={yaw:def.yaw??.6,pit:def.pit??.35,mx:null,my:null};(def.p||[]).forEach(p=>S[p.k]=p.v);(def.t||[]).forEach(t=>S[t.k]=!!t.v);if(def.m)S[def.m.k]=def.m.v;Object.assign(S,pre||{});
  const el=D.createElement('figure');el.className='sim';
  el.innerHTML=`<figcaption><span class="sim-badge">Try it</span><b>${def.name}</b><span class="sim-hint">${def.hint||''}</span></figcaption>`+(def.m?`<div class="sim-seg" role="group">${def.m.list.map(([v,l])=>`<button type="button" data-v="${v}">${l}</button>`).join('')}</div>`:'')+
    `<div class="sim-stage"><canvas></canvas></div><div class="sim-ctl"></div><div class="sim-read" aria-live="polite"></div>`;
  const cv=el.querySelector('canvas'),g=cv.getContext('2d'),ctl=el.querySelector('.sim-ctl'),rd=el.querySelector('.sim-read'),stage=el.querySelector('.sim-stage');let W=600,H=def.h||320,fr=0,inited=false;
  const vis=w=>!w?true:typeof w==='function'?w(S):S.mode===w||S[def.m&&def.m.k]===w;
  let sig='';const ui={sync(){const ns=JSON.stringify([(def.p||[]).filter(p=>vis(p.when)).map(p=>[p.k,typeof p.l==='function'?p.l(S):p.l]),(def.t||[]).filter(t=>vis(t.when)).map(t=>t.k)]);
    el.querySelectorAll('.sim-seg button').forEach(b=>b.setAttribute('aria-pressed',S[def.m.k]===b.dataset.v));
    if(ns===sig){ctl.querySelectorAll('[data-k]').forEach(i=>{const k=i.dataset.k;if(i.type==='checkbox')i.checked=!!S[k];else if(+i.value!==+S[k]){i.value=S[k];const p=def.p.find(q=>q.k===k);i.nextElementSibling.textContent=val(p,S[k])}});return}
    sig=ns;const top=el.getBoundingClientRect().top;ctl.style.minHeight=ctl.offsetHeight+'px';ctl.innerHTML='';(def.p||[]).forEach(p=>{if(!vis(p.when))return;const lab=typeof p.l==='function'?p.l(S):p.l,w=D.createElement('label');w.className='sim-sl';
      w.innerHTML=`<span>${lab}</span><input type="range" data-k="${p.k}" min="${p.min}" max="${p.max}" step="${p.st}" value="${S[p.k]}"><output>${val(p,S[p.k])}</output>`;const i=w.querySelector('input'),o=w.querySelector('output');
      i.addEventListener('input',()=>{S[p.k]=+i.value;o.textContent=val(p,i.value);if(def.change&&def.change(S,p.k)==='sync')ui.sync();if(!live.has(api))api.frame(0)});ctl.appendChild(w)});
    (def.t||[]).forEach(t=>{if(!vis(t.when))return;const w=D.createElement('label');w.className='sim-tg';w.innerHTML=`<input type="checkbox" data-k="${t.k}"${S[t.k]?' checked':''}> ${t.l}`;w.firstChild.addEventListener('change',e=>{S[t.k]=e.target.checked;if(def.change)def.change(S,t.k);if(def.build)S.dirty=1});ctl.appendChild(w)});
    (def.btn||[]).forEach(b=>{const w=D.createElement('button');w.type='button';w.className='sim-btn';w.textContent=b.l;w.addEventListener('click',()=>{b.f(S,W,H);ui.sync()});ctl.appendChild(w)});
    ctl.style.minHeight='';const dy=el.getBoundingClientRect().top-top;if(Math.abs(dy)>.5)scrollBy(0,dy)}};S.ui=ui;
  el.querySelectorAll('.sim-seg button').forEach(b=>b.addEventListener('click',()=>{S[def.m.k]=b.dataset.v;if(def.change&&def.change(S,def.m.k)==='sync');else if(def.init&&def.m.k==='mode'&&!def.change)def.init(S,W,H);ui.sync()}));
  const size=()=>{const w=Math.round(stage.clientWidth)||600;if(w===W&&cv.width)return;W=w;S.W=W;S.H=H;const dpr=Math.min(2,devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;cv.style.height=H+'px';g.setTransform(dpr,0,0,dpr,0,0);if(!inited){inited=true;def.init&&def.init(S,W,H)}};
  const api={frame(dt){size();if(dt&&def.step)def.step(S,dt);g.clearRect(0,0,W,H);g.lineCap='butt';def.draw(g,S,W,H);if((fr++)%6===0&&def.read)rd.innerHTML=def.read(S).map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join('')}};
  // pointer: the simulation's own drag first, else turn a 3D scene
  let dn=null;const pos=e=>{const r=cv.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
  cv.addEventListener('pointerdown',e=>{const p=pos(e);p.ph='down';const own=def.drag&&def.drag(S,p,W,H)!==false;dn={own,x:e.clientX,y:e.clientY,yaw:S.yaw,pit:S.pit};if(own||def.rot){cv.setPointerCapture(e.pointerId);e.preventDefault()}if(!live.has(api))api.frame(0)});
  cv.addEventListener('pointermove',e=>{const p=pos(e);S.mx=p.x;S.my=p.y;if(!dn)return;if(dn.own){p.ph='move';def.drag(S,p,W,H)}else if(def.rot){S.yaw=dn.yaw+(e.clientX-dn.x)*.01;S.pit=cl(dn.pit+(e.clientY-dn.y)*.01,-1.2,1.2)}});
  const up=e=>{if(dn&&dn.own){const p=pos(e);p.ph='up';def.drag(S,p,W,H)}dn=null;ui.sync&&def.drag&&(def===SIMS.torque)&&ui.sync()};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('pointerleave',()=>{S.mx=null});
  if(def.rot||def.drag)cv.style.cursor=def.drag?'crosshair':'grab';
  ui.sync();el._sim=api;requestAnimationFrame(()=>{size();api.frame(0);io.observe(el)});return el}

/* ---------- which simulation belongs to which heading ---------- */
const MAP=[
  [/hertzsprung|stellar evolution|classifying stars|nuclear reactions in stars/i,'hr'],[/spectra of stars|emission spectra by stars|light spectra/i,'starspec'],
  [/fission/i,'chain'],[/relativistic momentum|speed limit|kinetic energy in special/i,'relmom'],[/michelson|frames of reference/i,'mm'],
  [/huygens|newton's model/i,'refract'],[/total energy of sat|gravitational potential energy|work done in grav|further analysis of gravity/i,'orbitE'],
  [/particle accelerator|testing the standard/i,'cyclotron'],[/three phase|induction motor|^ac motors?$|further applications of electro/i,'rotfield'],[/standard model|fundamental parti|subatomic particles$|^spin$/i,'quarks'],
  [/launch height|which height/i,'projectile',{h:15}],[/projectile|launch angle|horizontal range|final velocity|vertical and horizontal|one ball/i,'projectile'],
  [/hanging mass|conical/i,'circular',{mode:'cone'}],[/uniform circular|mass on a string|angular quantit|point inward|horizontal circle|circular motion$/i,'circular'],
  [/banked/i,'banked'],[/torque in dc|back emf|dc motor|ac motor|induction motor|how simple dc|max speed and loads|motor effect\)/i,'machine',{mode:'motor'}],[/torque|line of action/i,'torque'],
  [/dc generator|dc vs ac/i,'machine',{mode:'dc'}],[/ac generator|three phase|generator/i,'machine',{mode:'ac'}],
  [/gravitational field|gravitational force|weight vs mass|variations in grav/i,'gravfield'],
  [/geostationary/i,'cannon',{alt:'geo',v:3.1}],[/thought experiment on orbit|orbital velocity|escape velocity|types of orbit|low earth|total energy of sat|gravitational potential energy/i,'cannon'],
  [/ellipse|kepler|barycentre|elliptical orbit/i,'kepler'],
  [/thomson|cathode|electric and magnetic traj/i,'plates',{B:1}],[/uniform electric|trajectory of charged/i,'plates'],[/electric field|electric potential energy/i,'efield'],
  [/helical/i,'bfield',{mode:'helix'}],[/magnetic fields?$|moving charge|circular motion of charges|particle accelerator/i,'bfield'],
  [/parallel current/i,'wire',{mode:'par'}],[/current-carrying wire|force on a current|on a current-car/i,'wire'],
  [/lenz|eddy|magnetic braking/i,'flux',{mode:'magnet'}],[/magnetic flux|faraday|dot point 6\.3/i,'flux'],
  [/transformer/i,'transformer'],
  [/electromagnetic|speed of light|production and propagation/i,'emwave'],
  [/double slit|diffraction|huygens|grating|newton's model|evidence for the model/i,'waves'],[/polaris/i,'polariser'],
  [/black body|wien|ultraviolet catastrophe|spectra of stars|classifying stars|hertzsprung|stellar evolution/i,'blackbody'],
  [/photoelectric|photon model|light as photons/i,'photo'],
  [/length contraction/i,'relativity',{mode:'len'}],[/time dilation|michelson|relativistic/i,'relativity'],
  [/matter wave|de broglie|schr/i,'bohr',{deb:true}],[/bohr|balmer|atomic spectr|sources of spectra|absorption and emission|limitations of rutherford/i,'bohr'],
  [/geiger|rutherford's atomic|plum pudding/i,'rutherford'],[/radioactive decay|half.life/i,'decay'],[/big bang|expanding universe|hubble/i,'hubble'],
  [/binding energy|fission|fusion|transmutation|nucleosynthesis|energy released|strong nuclear/i,'binding'],[/millikan/i,'millikan'],
  [/spring.mass|spring/i,'pendulum',{mode:'spring'}],[/pendulum|time the same event|two lengths|investigation of g|find the fault|build a discussion/i,'pendulum'],
  [/one reading|read a scale|bias from scatter|offset from scale|repeats into|error bars/i,'measure']];
const match=t=>{for(const[re,id,pre]of MAP)if(re.test(t))return[id,pre];return null};
/* each experiment appears once in the whole theory: at the first diagram whose heading fits it, else the first whose lesson does */
let plan=null;
function getPlan(){return plan||(plan=fetch('physics/theory.json?v='+self.QBV).then(r=>r.json()).then(j=>{const Ls=j.lessons||j,dp=new DOMParser(),slots=[];
  Ls.forEach((l,li)=>{const doc=dp.parseFromString('<div>'+l.html+'</div>','text/html');let head='',fi=0;doc.querySelectorAll('h4.mq-h,h3,.mq-img').forEach(c=>{if(c.matches('h4.mq-h,h3')){head=c.textContent.trim();return}if(!/tikz-/.test(c.innerHTML))return;slots.push({k:li+':'+(fi++),head,title:l.title||''})})});
  const got=new Set(),out=new Map();for(const pass of[0,1])for(const sl of slots){if(out.has(sl.k))continue;const m=match(pass?sl.title:sl.head);if(!m||got.has(m[0]))continue;got.add(m[0]);out.set(sl.k,m)}return out}))}

/* Chemistry and Biology bring sets of their own (sims-chem.js, sims-bio.js), each experiment placed under the heading it belongs to:
   the one that starts with the dot point's number, or with these words */
const PLACES={};function place(sub,list){PLACES[sub]=list}
function attachTo(b,sub){(PLACES[sub]||[]).forEach(([w,id,pre])=>{const h=[...b.querySelectorAll('h4.mq-h')].find(x=>{const t=x.textContent.trim();return t===w||t.startsWith(w+' ')||!/^\d/.test(w)&&t.startsWith(w)});if(!h||h.dataset.sim)return;h.dataset.sim=id;
  let at=h;while(at.nextElementSibling&&at.nextElementSibling.matches('.mq-dp'))at=at.nextElementSibling;const s=make(id,pre);if(!s)return;s.classList.add('in');at.after(s)})}
self.TheorySims={h:{T,L,O,A,B,R,P3,graph,alpha,f2,sci,cl,rnd,C,wl,PI,TAU},place,attachTo,places:PLACES,make,list:SIMS,plan:()=>getPlan(),attach(b,li){return getPlan().then(P=>{let fi=0;
  [...b.querySelectorAll('.mq-img,.th-svg')].forEach(c=>{if(c.closest('.sim-orig,.th-toc,.sim')||!/tikz-|th-svg/.test(c.outerHTML.slice(0,600)))return;const m=P.get(li+':'+(fi++));if(!m)return;
    const s=make(m[0],m[1]);if(!s)return;s.classList.add('in');const det=D.createElement('details');det.className='sim-orig in';det.innerHTML='<summary>Original diagram</summary>';c.before(s);c.before(det);det.appendChild(c)})})}};
})();
