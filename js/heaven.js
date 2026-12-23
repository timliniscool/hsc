/* HSC Question Bank · what turns up when the orbits are spun too fast (js/home.js heaven()). The ink drawings (icons/heaven-*.webp: how
   dark in the colour, the outline in the alpha), inked in the theme's own colours. The rider is a jointed figure: the drawing is cut into
   small triangles that follow its bones, so it gallops, its cable whips, its feathers shake and the hands of its clocks turn. It goes
   round the orbit, nearer and larger in front, until its after-images close into a ring; the sun goes over until it is a strip of light.
   Heaven.load() · plan() before each run · draw(g, state, side) on the sheet · over(g, state) above it, sharp: the priest */
(function(){
'use strict';
const TAU=Math.PI*2,W=725,H=1163,NX=16,NY=25,FH=700;let src=[],look=[],next=null,ink=['',''],fig=null,men=[],tri=null,vert=null,F=null,Fx=null,loading=null;
// bones: a region of the drawing (polygon), the joint it turns about, and how far beyond the region it still pulls
const BONES={
  arm:{at:[232,190],soft:46,in:[[-20,150],[225,120],[262,190],[250,330],[300,420],[262,520],[120,500],[-20,480]]},
  head:{at:[400,405],soft:60,in:[[235,-10],[420,-10],[520,120],[500,300],[420,400],[330,400],[262,330],[240,160]]},
  plume:{at:[470,330],soft:55,in:[[500,90],[725,60],[725,400],[560,420],[480,330]]},
  tail:{at:[612,640],soft:40,in:[[584,395],[725,395],[725,640],[640,650],[600,600]]},
  body:{at:[455,690],soft:90,in:[[-20,-10],[725,-10],[725,640],[560,660],[420,620],[330,560],[300,440],[120,520],[-20,500]]},
  neck:{at:[345,800],soft:70,in:[[60,455],[300,440],[318,560],[330,700],[300,880],[200,975],[60,960],[30,700]]},
  fore:{at:[215,940],soft:44,in:[[40,925],[200,955],[300,960],[310,1080],[170,1120],[60,1040]]},
  leg:{at:[470,905],soft:80,in:[[380,955],[540,935],[520,1060],[330,1180],[160,1180],[230,1090],[350,1010]]}};
const DIAL=[[338,349,30],[147,694,38],[228,786,15],[172,436,13],[343,563,17],[519,470,22],[560,862,42],[510,705,14],[36,396,13]];
const seg=(p,a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y)));return Math.hypot(p[0]-a[0]-x*t,p[1]-a[1]-y*t)};
const inside=(p,q)=>{let c=false;for(let i=0,j=q.length-1;i<q.length;j=i++)if(q[i][1]>p[1]!==q[j][1]>p[1]&&p[0]<(q[j][0]-q[i][0])*(p[1]-q[i][1])/(q[j][1]-q[i][1])+q[i][0])c=!c;return c};
const weigh=p=>{const w={};for(const k in BONES){const b=BONES[k];if(inside(p,b.in)){w[k]=1;continue}let d=1e9;b.in.forEach((q,i)=>d=Math.min(d,seg(p,q,b.in[(i+1)%b.in.length])));const x=Math.max(0,1-d/b.soft);w[k]=x*x*(3-2*x)}w.neck*=1-w.body*.75;return w};
const got=[],pic=k=>got[k]||(got[k]=new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=e=>{got[k]=null;no(e)};i.src='icons/heaven-'+(k+1)+'.webp?v='+self.QBV}));
const rest1=()=>new Promise(r=>setTimeout(r,24));
// the drawings of a run: fetched together, then read and inked one by one with a pause between, long before they are on the screen
const need=async q=>{const l=[...new Set([0,...q.shots.flatMap(o=>o.ims)])],a=await Promise.all(l.map(pic));for(let n=0;n<l.length;n++){const k=l[n];if(src[k])continue;await rest1();const c=document.createElement('canvas');c.width=a[n].naturalWidth;c.height=a[n].naturalHeight;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(a[n],0,0);src[k]=x.getImageData(0,0,c.width,c.height);await rest1();const v=getComputedStyle(document.documentElement),z=n=>v.getPropertyValue(n).trim();tint(z('--bg'),z('--accent-ink'))}};
const load=()=>loading||(loading=need(next=make()).then(()=>{
  vert=[];for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){const p=[W*i/NX,H*j/NY];vert.push({p,w:weigh(p),q:[0,0]})}
  const full=(x0,y0,x1,y1)=>{const d=src[0];for(let y=Math.max(0,y0|0);y<Math.min(d.height,y1);y+=4)for(let x=Math.max(0,x0|0);x<Math.min(d.width,x1);x+=4)if(d.data[(y*d.width+x)*4+3]>40)return true;return false};
  tri=[];for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){if(!full(W*i/NX,H*j/NY,W*(i+1)/NX,H*(j+1)/NY))continue;const a=j*(NX+1)+i;tri.push([a,a+1,a+NX+1],[a+1,a+NX+2,a+NX+1])}
  F=document.createElement('canvas');F.width=640;F.height=FH+200;Fx=F.getContext('2d');api.ok=true}).catch(e=>{loading=null;throw e}));
const rgb=c=>{const t=document.createElement('canvas').getContext('2d',{willReadFrequently:true});t.fillStyle='#000';t.fillStyle=c;t.fillRect(0,0,1,1);return t.getImageData(0,0,1,1).data};
function tint(bg,fg){const same=ink[0]===bg&&ink[1]===fg;if(same&&!src.some((s,k)=>s&&!look[k]))return;if(!same){ink=[bg,fg];look=[]}const b=rgb(bg),f=rgb(fg);
  src.forEach((s,n)=>{if(!s||look[n])return;const c=document.createElement('canvas');c.width=s.width;c.height=s.height;const o=new ImageData(s.width,s.height),d=s.data,e=o.data;for(let i=0;i<d.length;i+=4){const k=d[i]/255;e[i]=b[0]+(f[0]-b[0])*k;e[i+1]=b[1]+(f[1]-b[1])*k;e[i+2]=b[2]+(f[2]-b[2])*k;e[i+3]=d[i+3]}c.getContext('2d').putImageData(o,0,0);look[n]=c});fig=look[0];men=look.slice(1)}
/* where a point of the drawing is at phase f of the stride */
function pose(f,go){
  const A={arm:.17*Math.sin(f+1.3),head:.07*Math.sin(f+2.3),plume:.05*Math.sin(f*2+.6),tail:.3*Math.sin(f+3.1),body:.1*Math.sin(f+2.5),neck:.15*Math.sin(f+.7),fore:.62*Math.sin(f+.2),leg:.5*Math.sin(f+2.5)},R={};for(const k in A)R[k]=[Math.cos(A[k]*go),Math.sin(A[k]*go)];
  const rock=.07*Math.sin(f+.4)*go,rc=Math.cos(rock),rs=Math.sin(rock),up=-46*Math.max(0,Math.sin(f+1))*go;
  return(p,w)=>{let x=p[0],y=p[1];for(const k in BONES){const s=w[k];if(s<.004)continue;const c=BONES[k].at,q=R[k],dx=x-c[0],dy=y-c[1];x+=s*(dx*q[0]-dy*q[1]-dx);y+=s*(dx*q[1]+dy*q[0]-dy)}
    if(w.plume>.01){x+=w.plume*7*Math.sin(f*3+p[1]*.05)*go;y+=w.plume*9*Math.sin(f*3.4+p[0]*.04)*go}if(w.tail>.01)x+=w.tail*10*Math.sin(f*2-p[1]*.02)*go;const dx=x-430,dy=y-820;return[430+dx*rc-dy*rs,820+dx*rs+dy*rc+up]}}
// one frame of the figure, drawn once and then used for all of its after-images
function frame(f,clock){
  const at=pose(f,1),k=FH/H,ox=(F.width-W*k)/2,oy=150;for(const v of vert){const q=at(v.p,v.w);v.q[0]=ox+q[0]*k;v.q[1]=oy+q[1]*k}Fx.setTransform(1,0,0,1,0,0);Fx.clearRect(0,0,F.width,F.height);
  for(const t of tri){const a=vert[t[0]],b=vert[t[1]],c=vert[t[2]],mx=(a.q[0]+b.q[0]+c.q[0])/3,my=(a.q[1]+b.q[1]+c.q[1])/3;Fx.save();Fx.beginPath();for(const v of[a,b,c]){const x=v.q[0]-mx,y=v.q[1]-my,l=1+1/Math.max(6,Math.hypot(x,y));Fx.lineTo(mx+x*l,my+y*l)}Fx.closePath();Fx.clip();
    const x0=a.p[0],y0=a.p[1],x1=b.p[0]-x0,y1=b.p[1]-y0,x2=c.p[0]-x0,y2=c.p[1]-y0,d=x1*y2-x2*y1,u1=b.q[0]-a.q[0],v1=b.q[1]-a.q[1],u2=c.q[0]-a.q[0],v2=c.q[1]-a.q[1],m11=(u1*y2-u2*y1)/d,m21=(u2*x1-u1*x2)/d,m12=(v1*y2-v2*y1)/d,m22=(v2*x1-v1*x2)/d;Fx.setTransform(m11,m12,m21,m22,a.q[0]-m11*x0-m21*y0,a.q[1]-m12*x0-m22*y0);Fx.drawImage(fig,0,0);Fx.restore()}
  Fx.setTransform(1,0,0,1,0,0);Fx.lineCap='round';DIAL.forEach(([x,y,r],i)=>{const q=at([x,y],weigh([x,y])),X=ox+q[0]*k,Y=oy+q[1]*k,R=r*k;Fx.fillStyle=ink[0];Fx.strokeStyle=ink[1];Fx.lineWidth=1.3;Fx.beginPath();Fx.arc(X,Y,R,0,TAU);Fx.fill();Fx.stroke();for(let n=0;n<12;n++){const a=n/12*TAU;Fx.beginPath();Fx.moveTo(X+Math.cos(a)*R*.78,Y+Math.sin(a)*R*.78);Fx.lineTo(X+Math.cos(a)*R*.95,Y+Math.sin(a)*R*.95);Fx.stroke()}for(const[l,s,w]of[[.72,1,1.8],[.46,1/6,2.6]]){const a=clock*s*(i%2?1:1.13)+i;Fx.lineWidth=w;Fx.beginPath();Fx.moveTo(X-Math.cos(a)*R*.15,Y-Math.sin(a)*R*.15);Fx.lineTo(X+Math.cos(a)*R*l,Y+Math.sin(a)*R*l);Fx.stroke()}});
}
const PR=(()=>{const n=110000,x=new Uint8Array(n),l=[];for(let i=2;i<n;i++)if(!x[i]){l.push(i);for(let j=i*i;j<n;j+=i)x[j]=1}return l})();
const cl=x=>Math.max(0,Math.min(1,x)),ease=x=>x*x*(3-2*x),rnd=(a,b)=>a+Math.random()*(b-a),mix=l=>{for(let i=l.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[l[i],l[j]]=[l[j],l[i]]}return l};
/* s: {t, T, dt, W, H, cx, cy, sy, R1, star, bg, fg, acc, fall 0-1 (into the hole), born, put(u,v)->[x,y] on the sheet} */
const st={th:0,ph:0,ck:0,sun:0,co:0,last:-1,go:[]};let P=null;
/* no two runs are the same: where the priest stands and for how long, in what order; where the rider comes in, when, and which way it and
   the sun go */
// which drawings each needs (0 the rider; the others are numbered from 1): 1 arm out, 2 the stare, 3 with the rider, 4 standing, 5 hand to the
// chin, 6 the face from below, 7 the eyes, 8 a page, 9 the rays, 10 the rider from near
const NEED={corner:[1],above:[1],far:[1],orbit:[1],close:[1],many:[1],stare:[2],both:[3],rush:[3],pose:[4],think:[5],face:[6]};
function make(){
  const l=mix([...mix(['stare','both','rush','pose','think','face']).slice(0,4),...mix(['corner','above','far','orbit','close','many']).slice(0,3)]),n=l.length+1,ok=x=>!/far|orbit|rush/.test(x);if(!ok(l[n-2])){const k=l.findIndex(ok);[l[k],l[n-2]]=[l[n-2],l[k]]}l.splice(1+Math.floor(Math.random()*2),0,Math.random()<.5?'panels':'strips');
  let t=0,D=rnd(6.2,7);const shots=l.map(k=>{const comic=k==='panels'||k==='strips',d=comic?2.5:D,o={k,a:t,b:t+=d,side:Math.random()<.5?-1:1,at:rnd(0,1),from:rnd(-1,1),seed:rnd(0,9)};if(!comic)D*=.86;o.pick=k==='panels'?mix([1,7,8]):k==='strips'?[6,9]:null;o.ims=o.pick?o.pick.map(x=>x+1):NEED[k];return o});shots[n-1].b=1e9;
  return{T:t,shots,A:rnd(0,TAU),dir:Math.random()<.5?1:-1,sun:Math.random()<.5?1:-1,ride:rnd(2.2,6)}}
function plan(){P=next||make();next=null;Object.assign(st,{th:0,ph:0,ck:0,sun:rnd(0,2),co:0,last:-1,go:[],gt:0,fr:0});for(const o of P.shots)if(!o.ims.every(k=>src[k])){o.k='corner';o.ims=[1];o.pick=null}return P}
function draw(g,s,side){
  if(!api.ok||!P)return;tint(s.paper,s.ink);const t=s.t,run=t-P.ride,k=1-(s.fall||0);
  if(s.born){if(side==='back'){st.sw=s.om*.5;st.sun+=st.sw*s.dt;sun(g,s,cl(s.t/.5)*(1-cl((s.t-3.2)/1)))}g.globalAlpha=1;return}
  if(side==='back'){ // moves everything on, once a frame
    st.w=run<0?0:Math.min(27,.5*Math.exp(run*4/(P.T*.72)));st.th+=st.w*s.dt;st.ph+=s.dt*Math.min(18,6.4+Math.max(0,run)*.6);st.ck+=s.dt*Math.min(34,2+t*t*.12);st.sw=Math.min(24,.45*Math.exp(t*4/(P.T*.74)));st.sun+=st.sw*s.dt;st.co+=s.dt*Math.min(13,5+t*.4);st.fr=(st.fr||0)-s.dt;if(run>0&&k>.02&&st.fr<=0){st.fr=st.w>18?.06:.031;frame(st.ph,st.ck)}sun(g,s,cl(t/1.2)*k)}
  if(run>0&&k>.02){
    const R=s.R1*(.86-.06*cl(t/P.T)),fast=cl(st.w/27),n=Math.min(14,Math.floor(st.w/1.7)),gap=.085+st.w*.013,D=P.dir,inn=1-ease(cl(run/1.6));
    for(let i=n;i>=0;i--){const th=P.A+D*(st.th-i*gap),u=Math.cos(th)*R*(1+inn*1.1),v=Math.sin(th)*R*(1+inn*.5),[x,y]=s.put(u,v),near=Math.sin(th),front=near>-.12;if(front!==(side==='front'))continue;
      const face=Math.sin(th)*D,sx=(face>=0?1:-1)*(.55+.45*Math.pow(Math.abs(face),.4)),h=s.H*(.44+.24*near)*k,z=h/FH;g.save();g.globalAlpha=(i?Math.pow(.74+.19*fast,i)*.6:1)*(1-inn);g.translate(x,y);g.rotate(near*.03);g.scale(z*sx,z);g.drawImage(F,-F.width/2,-(150+FH*.97));g.restore()}
    const b=cl((st.w-9)/12);if(b>0){g.strokeStyle=s.acc;g.lineWidth=1;for(let i=0;i<16;i+=2){g.globalAlpha=b*(.6-.03*i);g.beginPath();const a0=side==='back'?Math.PI:0;for(let j=0;j<=28;j++){const a=a0+j/28*Math.PI,[x,y]=s.put(Math.cos(a)*R,Math.sin(a)*R);g.lineTo(x,y-s.H*.012*i*(1+.3*Math.sin(a))*k)}g.stroke()}}
  }
  g.globalAlpha=1;
}
// the sun: over the sheet and round again, until it doesn't come and go any more
function sun(g,s,al){
  if(al<=0)return;const X=s.W*.5,Y=s.H*.98,a=s.W*.47,b=s.H*.9,n=Math.min(26,1+Math.floor(st.sw*1.15)),gap=.05+st.sw*.006,r=s.H*.03;g.strokeStyle=g.fillStyle=s.acc;g.lineWidth=1;
  for(let i=n;i>=0;i--){const q=((st.sun-i*gap)%TAU+TAU)%TAU;if(q>Math.PI)continue;const x=X-P.sun*Math.cos(q)*a,y=Y-Math.sin(q)*b,e=al*Math.pow(.9,i)*(i?.55:1);g.globalAlpha=e;g.beginPath();g.arc(x,y,r,0,TAU);g.stroke();if(i<2)for(let k=0;k<20;k++){const c=k/20*TAU+st.sun;g.beginPath();g.moveTo(x+Math.cos(c)*(r+4),y+Math.sin(c)*(r+4));g.lineTo(x+Math.cos(c)*(r+9),y+Math.sin(c)*(r+9));g.stroke()}}
  const k=cl((st.sw-7)/12);if(k>0)for(let i=-7;i<=7;i++){g.globalAlpha=k*al*(.85-.09*Math.abs(i));g.beginPath();g.ellipse(X,Y,a+i*r/7,b+i*r/7,0,Math.PI,TAU);g.stroke()}
}
/* the priest, on a sheet of his own over the blur, so he is always sharp. x, y: the middle of his lower edge; fx -1 mirrored; ro turned;
   cut: how far he is torn sideways, coming or going; gulp: how far into the hole, the nearest strip of him first */
function man1(g,s,q){
  const man=men[q.im||0],w=man.width,h=man.height,z=q.h/h,t=s.t,am=Math.min(t,9)*[1,.22,.45,.7,0,.25,0,0,0,0][q.im||0],co=st.co-(q.lag||0),cs=Math.cos(q.ro||0),sn=Math.sin(q.ro||0),dx=s.cx-q.x,dy=s.sy-q.y,hx=(dx*cs+dy*sn)*q.fx,hy=dy*cs-dx*sn,n=q.gulp?56:am<.01&&Math.abs(q.cut)<.003?1:q.quiet?18:42;g.save();g.translate(q.x,q.y);g.rotate(q.ro||0);g.scale(q.fx,1);
  for(let i=0;i<n;i++){const f=i/n,sy=h*f,b=Math.pow(f,1.7)*(9+am*2)*Math.sin(co-f*6)+f*f*am*2,to=(i%2?1:-1)*q.cut*q.h*(.25+.5*Math.abs(Math.sin(i*12.9)));let X=b*z+to,Y=(f-1)*q.h+Math.sin(t*1.7)*3,k=1;
    if(q.gulp){const mine=cl((q.gulp*1.7-(.7*Math.abs((f-1)*q.h-hy)/(Math.abs(hy)+q.h)))/1),e=mine*mine*mine;X+=(hx-X)*e;Y+=(hy-Y)*e;k=1-e;if(k<.01)continue}
    g.globalAlpha=q.al;g.drawImage(man,0,sy,w,h/n+1,X-w*z*k/2,Y,w*z*k,q.h/n*Math.max(k,.15)+1)}
  g.restore();
}
function place(o,s){ // where he is for a shot
  const H=s.H,W=s.W,R=men.map(m=>m.width/m.height),r=R[0],v=cl((s.t-o.a)/Math.min(5.8,o.b-o.a)),e=1-ease(cl((s.t-o.a)/.9)),L=o.side,fx=L<0?1:-1;
  if(o.k==='stare'){const h=H*(.78+.16*v);return[{im:1,h,x:W*(L<0?.3:.7),y:H+6+e*120,fx,ro:0}]}
  if(o.k==='both'){const h=H*.98;return[1,0].map(i=>({im:2,h,x:(L<0?h*R[2]*.5+20:W-h*R[2]*.5-20)+L*e*160-L*i*46,y:H*1.03+Math.sin(s.t*1.3-i)*7,fx,ro:0,al:i?.25:1,lag:i,quiet:i}))}
  if(o.k==='rush'){const p=i=>Math.pow(cl(v*1.04-i*.045),2.6);return[3,2,1,0].map(i=>{const k=p(i),h=H*(.1+1.75*k);return{im:2,h,x:s.cx+(L*.16*W)*k,y:s.sy+h*(.5+.12*k),fx,ro:L*.05*Math.sin(s.t*3)*k,al:(i?.3-.07*i:1)*(1-cl((k-.8)/.2)*.55),lag:i*.3,quiet:i>0}})}
  if(o.k==='panels'){const D={1:[.92,.6,0],7:[1.06,.61,.02],8:[1.04,.6,0]},m=.6;return o.pick.map((im,i)=>{const[h,y,c]=D[im],j=L<0?i:2-i,p=ease(cl((s.t-o.a-i*.16)/.35)),X=L<0?W*(.085+j*.15):W*(.915-(2-j)*.15),top=H*(.1+.09*i);return{im,h:H*h*m,x:X+c*h*m*H*R[im],y:top+H*m*(y+.42)-12*v,fx:1,ro:0,panel:{x:X,w:W*.135,p,up:i%2,top,h:H*m},quiet:i!==1}})}
  if(o.k==='strips'){const w=W*.56;return o.pick.map((im,i)=>{const p=ease(cl((s.t-o.a-i*.2)/.35)),left=(i===0)===(L<0),cy=H*(i?.86:.17),h=w/R[im],f=im===6?.44:.62;return{im,h,x:(left?w/2:W-w/2)+(left?1:-1)*(v-.5)*W*.04,y:cy+h*(1-f),fx:1,ro:0,strip:{y:cy,h:H*.17,p,d:left?1:-1,w:w*.93},quiet:i!==0}})}
  if(o.k==='pose'){const h=H*1.02;return[2,1,0].map(i=>({im:3,h,x:W*(L<0?.2:.8)-L*i*W*.075+L*e*200,y:H+4,fx,ro:0,al:i?.34-.12*i:1,lag:i*.6,quiet:i>0}))}
  if(o.k==='think'){const h=H*(.84+.08*v);return[{im:4,h,x:L<0?h*R[4]*.46:W-h*R[4]*.46,y:H+4+e*120,fx,ro:0}]}
  if(o.k==='face'){const h=H*(1.02+.16*v);return[{im:5,h,x:W*(.5+L*.2*(1-v*.4)),y:H*.5+h*.5+e*40,fx,ro:.03*L*Math.sin(s.t*.6)}]}
  if(o.k==='corner'){const h=H*.5;return[{h,x:L<0?h*r*.43:W-h*r*.43,y:H+4+e*60,fx,ro:0}]}
  if(o.k==='close'){const h=H*1.02;return[{h,x:(L<0?.26:.74)*W+L*e*140-L*(s.t-o.a)*5,y:H*1.2,fx,ro:0}]}
  if(o.k==='above'){const h=H*.46;return[{h,x:W*(.2+.6*o.at),y:-4-e*h*.5,fx,ro:Math.PI+.06*Math.sin(s.t*.9)}]}
  if(o.k==='far'){const h=s.star*4.6;return[{h,x:s.cx,y:s.sy+s.star*.75+e*h,fx,ro:0,star:true}]}
  if(o.k==='orbit'){const a=o.seed+(s.t-o.a)*.75*P.dir,R=s.R1*.9;return[3,2,1,0].map(i=>{const b=a-i*.13*P.dir,[x,y]=s.put(Math.cos(b)*R,Math.sin(b)*R);return{h:H*(.33+.1*Math.sin(b)),x,y:y+H*.07,fx:Math.sin(b)*P.dir>0?-1:1,ro:0,al:i?.34-.09*i:1,lag:i*.5,quiet:i>0}})}
  const m=5,h=H*.44;return[...Array(m)].map((_,k)=>{const i=m-1-k;return{h,x:(L<0?.14+i*.17:.86-i*.17)*W,y:H+4+e*(60+i*50),fx,ro:0,al:Math.pow(.56,i),lag:i*.7,quiet:i>0}});
}
const W1=s=>s.H*.07; // how far a panel leans
// the sound of him being there: the signs hang in the air round him and shake
function sign(g,s,q){const k=cl(q.t/.25)*(1-cl((q.t-q.d+.5)/.5));if(k<=0)return;const j=Math.floor(s.t*24)+q.n,z=q.z;g.save();g.translate(q.x+Math.sin(j*7.3)*1.6,q.y-q.t*9+Math.sin(j*4.1)*1.6);g.rotate(q.r);g.transform(1,0,-.18,1,0,0);g.lineJoin='miter';g.lineCap='butt';
  for(const[w,c,a]of[[z*.24,s.acc,1],[z*.13,s.bg,1]]){g.globalAlpha=a*k;g.strokeStyle=c;g.lineWidth=w;const x=c===s.bg?z*.035:0;g.beginPath();g.moveTo(-z*.42+x,-z*.3);g.lineTo(z*.3,-z*.3);g.lineTo(z*.24,z*.36);g.moveTo(-z*.46+x,z*.36);g.lineTo(z*.36-x,z*.36);g.moveTo(z*.4,-z*.62+x);g.lineTo(z*.48,-z*.36-x);g.moveTo(z*.6,-z*.7+x);g.lineTo(z*.68,-z*.44-x);g.stroke()}g.restore()}
/* o: the sheet over everything. gulp 0-1: he goes into the hole; dark: nothing is left */
function over(g,s){
  g.clearRect(0,0,s.W,s.H);if(!api.ok||!P||s.born)return;tint(s.paper,s.ink);const t=s.t,c=Math.min(PR.length-1,Math.floor(Math.pow(Math.min(t,P.T+2.4)*1.02,2.36))),num=(n,x,y,px,al)=>{g.globalAlpha=al;g.fillStyle=s.fg;g.font='400 '+Math.round(px)+'px Literata, Georgia, serif';g.fillText(PR[n].toLocaleString('en-AU'),x,y)};
  if(s.dark)return;
  if(s.gulp<1)for(const o of P.shots){const a=t-o.a,b=t-o.b;if(a<0||b>.32)continue;const al=cl(a/.22)*(1-cl(b/.32)),cut=o.from*(Math.pow(1-cl(a/.4),2)+Math.pow(cl(b/.32),2)),l=place(o,s),sh=/panels|strips|far|rush/.test(o.k)?1:1-.24*cl(t/P.T);for(const q of l){if(sh<1){if(o.k==='face')q.y-=q.h*(1-sh)/2;q.h*=sh}q.cut=cut;q.al=al*(q.al==null?1:q.al);q.gulp=s.gulp;g.save();if(q.strip){const b=q.strip,k=s.H*.05*b.d,W=s.W,u=(b.w+9)*b.p,x0=b.d>0?-9:W+9-u,x1=x0+u+9,at=x=>b.y+(x/W-.5)*2*k,fr=()=>{g.beginPath();g.moveTo(x0,at(x0)-b.h/2);g.lineTo(x1,at(x1)-b.h/2);g.lineTo(x1,at(x1)+b.h/2);g.lineTo(x0,at(x0)+b.h/2);g.closePath()};if(b.p<=0){g.restore();continue}fr();g.globalAlpha=al;g.fillStyle=s.bg;g.fill();g.save();g.clip();q.cut=0;man1(g,s,q);g.restore();fr();g.globalAlpha=al;g.strokeStyle=s.acc;g.lineWidth=3;g.stroke()}else if(q.panel){const b=q.panel,k=W1(s)*.55,y0=b.top+(b.up?b.h*(1-b.p):0),y1=b.top+(b.up?b.h:b.h*b.p),mid=b.top+b.h*.4;if(b.p<=0){g.restore();continue}const fr=()=>{g.beginPath();g.moveTo(b.x-b.w/2+k,y0);g.lineTo(b.x+b.w/2+k,y0);g.lineTo(b.x+b.w/2-k,y1);g.lineTo(b.x-b.w/2-k,y1);g.closePath()};fr();g.globalAlpha=al;g.fillStyle=s.bg;g.fill();g.save();g.clip();g.strokeStyle=s.acc;g.lineWidth=1;g.globalAlpha=al*.35;g.beginPath();for(let i=0;i<46;i++){const a=i/46*TAU+(i%3)*.04,c=Math.cos(a),d=Math.sin(a),f=s.H*(.3+.12*Math.abs(Math.sin(i*7.7+s.t*1.6)));g.moveTo(b.x+c*f*.5,mid+d*f*.7);g.lineTo(b.x+c*s.H,mid+d*s.H)}g.stroke();q.cut=0;man1(g,s,q);g.restore();fr();g.globalAlpha=al;g.strokeStyle=s.acc;g.lineWidth=3;g.stroke()}else man1(g,s,q);if(q.star){g.globalAlpha=1;g.globalCompositeOperation='destination-out';g.beginPath();g.arc(s.cx,s.sy,s.star+2.5,0,TAU);g.fill();g.fillRect(s.cx-q.h,s.sy+s.star*.4,q.h*2,s.H)}g.restore()}
    const q=l.find((x,i)=>!x.quiet&&(o.k==='panels'||o.k==='strips'||i===l.length-1))||l[l.length-1],cs=Math.cos(q.ro),sn=Math.sin(q.ro),r=men[q.im||0].width/men[q.im||0].height*q.h,lx=(q.strip?-.42:[.06,.2,.06,.62,-.34,.46,0,-.3,-.3][q.im||0])*r*q.fx,ly=(q.strip?0:[-.9,-.95,-.95,-.93,-.9,-.6,-.9,-.8,-.8][q.im||0])*q.h+(q.strip?q.strip.y-q.y+s.H*.06:0),x=q.x+lx*cs-ly*sn,y=q.y+lx*sn+ly*cs,up=cs>0,right=q.fx*cs>0,px=s.H*.052,al2=q.al*(1-cl(s.gulp*4)),X=Math.max(90,Math.min(s.W-90,x)),Y=Math.max(px*5.2,Math.min(s.H-px,y));g.textAlign=right?'left':'right';num(c,X,Y,px,al2);for(let i=1;i<5&&c-i>=0;i++)num(c-i,X,Y-px*.6-i*px*.64,px*.48,al2*(.62-.13*i));
    if(b<0&&!s.gulp){st.gt-=s.dt;if(st.gt<0){st.gt=rnd(.3,.7);const e=rnd(0,TAU);st.go.push({x:Math.max(50,Math.min(s.W-50,q.x+Math.cos(e)*r*rnd(.45,.75))),y:Math.max(90,Math.min(s.H-50,q.y-q.h*.55*(up?1:-1)+Math.sin(e)*q.h*.5)),z:s.H*rnd(.04,.1),r:rnd(-.25,.25),t:0,d:rnd(1.6,2.8),n:Math.floor(rnd(0,99))})}}}
  st.go=st.go.filter(q=>(q.t+=s.dt)<q.d&&!s.gulp);for(const q of st.go)sign(g,s,q);g.globalAlpha=1;
}
const after=()=>{if(next)return;const q=make();setTimeout(()=>need(q).then(()=>{next=q}).catch(()=>{}),2500)};
const api=self.Heaven={after,ok:false,load,plan,draw,over,sky:()=>({up:Math.sin(st.sun),sw:st.sw||0})};
})();
